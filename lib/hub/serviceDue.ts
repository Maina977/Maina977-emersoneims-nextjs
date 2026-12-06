/**
 * Service-due arithmetic for the hub Diagnostics tracker and the Maintenance Planner
 * (audit 2026-12-06, C6 and M2).
 *
 * Both pages showed fixed sample dates compared with today's date, so every row drifted into
 * "N days overdue" and the page read as a live, failing site. They now compute from what the
 * user enters: the date of the last service and the interval in days, and/or the engine (or
 * run) hours at the last service, the hours now and the interval in hours. The item is due at
 * whichever comes first. No interval is invented here: an interval the user has not entered is
 * simply not used.
 */
import { positiveOrNull, finite } from './num';

const DAY_MS = 86_400_000;

/** Today's calendar date in the browser's own time zone, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Midnight UTC of a YYYY-MM-DD date, or null when it is not a real calendar date. */
export function parseIsoDate(iso: string | null | undefined): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  // Rejects 2026-02-30 and the like (Date.UTC would roll it into March).
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return t;
}

/** YYYY-MM-DD of a UTC-midnight timestamp. */
export function isoOf(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

/** The date `days` days before `fromIso` (used only to build example rows relative to today). */
export function isoDaysBefore(fromIso: string, days: number): string {
  const t = parseIsoDate(fromIso);
  if (t === null) return fromIso;
  return isoOf(t - Math.round(days) * DAY_MS);
}

export interface ServiceItem {
  /** Date of the last service, YYYY-MM-DD. */
  lastServiceIso?: string | null;
  /** Interval between services in days (from the maker's manual or your own policy). */
  intervalDays?: number | null;
  /** Interval between services in run hours. */
  intervalHours?: number | null;
  /** Hour-meter reading at the last service. */
  hoursAtService?: number | null;
  /** Hour-meter reading now. */
  hoursNow?: number | null;
}

export type ServiceStatus = 'overdue' | 'due-soon' | 'ok' | 'incomplete';

export interface ServiceDueResult {
  status: ServiceStatus;
  /** Date the calendar interval runs out, or null when no calendar interval is entered. */
  dueIso: string | null;
  /** Whole days from today to the due date; negative = overdue. */
  daysLeft: number | null;
  /** Run hours left before the hours interval runs out; negative = overdue. */
  hoursLeft: number | null;
  /** What drives the result. */
  basis: 'date' | 'hours' | 'date-and-hours' | 'none';
  /** Input problems, in plain words. Any problem on a basis removes that basis. */
  problems: string[];
}

/** "Due soon" window: within this many days, or within this share of the hours interval. */
export const DUE_SOON_DAYS = 14;
export const DUE_SOON_HOURS_FRACTION = 0.1;

export function serviceDue(item: ServiceItem, today: string): ServiceDueResult {
  const problems: string[] = [];
  const todayT = parseIsoDate(today);
  if (todayT === null) problems.push('Today’s date could not be read.');

  // Calendar basis.
  let dueIso: string | null = null;
  let daysLeft: number | null = null;
  const intervalDays = positiveOrNull(item.intervalDays);
  const lastT = parseIsoDate(item.lastServiceIso ?? null);
  if (item.lastServiceIso && lastT === null) problems.push('The last-service date is not a valid date.');
  if (item.intervalDays != null && finite(item.intervalDays, NaN) <= 0) problems.push('The interval in days must be more than 0.');
  if (lastT !== null && todayT !== null && lastT > todayT) problems.push('The last-service date is in the future.');
  else if (lastT !== null && intervalDays !== null && todayT !== null) {
    const dueT = lastT + Math.round(intervalDays) * DAY_MS;
    dueIso = isoOf(dueT);
    daysLeft = Math.round((dueT - todayT) / DAY_MS);
  }

  // Run-hours basis.
  let hoursLeft: number | null = null;
  const intervalHours = positiveOrNull(item.intervalHours);
  const atService = item.hoursAtService == null ? null : finite(item.hoursAtService, NaN);
  const now = item.hoursNow == null ? null : finite(item.hoursNow, NaN);
  if (item.intervalHours != null && finite(item.intervalHours, NaN) <= 0) problems.push('The interval in hours must be more than 0.');
  if (atService !== null && !(atService >= 0)) problems.push('The hours at last service must be 0 or more.');
  if (now !== null && !(now >= 0)) problems.push('The hours now must be 0 or more.');
  if (atService !== null && now !== null && now >= 0 && atService >= 0 && now < atService) problems.push('The hour meter now reads less than at the last service.');
  else if (intervalHours !== null && atService !== null && now !== null && now >= 0 && atService >= 0) {
    hoursLeft = atService + intervalHours - now;
  }

  const basis: ServiceDueResult['basis'] = daysLeft !== null && hoursLeft !== null ? 'date-and-hours' : daysLeft !== null ? 'date' : hoursLeft !== null ? 'hours' : 'none';
  let status: ServiceStatus = 'incomplete';
  if (basis !== 'none') {
    const overdue = (daysLeft !== null && daysLeft < 0) || (hoursLeft !== null && hoursLeft < 0);
    const soon = (daysLeft !== null && daysLeft <= DUE_SOON_DAYS) || (hoursLeft !== null && intervalHours !== null && hoursLeft <= intervalHours * DUE_SOON_HOURS_FRACTION);
    status = overdue ? 'overdue' : soon ? 'due-soon' : 'ok';
  }
  return { status, dueIso, daysLeft, hoursLeft, basis, problems };
}

/** One line for the screen, e.g. "12 days overdue" / "due in 30 days (2026-12-31)" / "40 h left". */
export function serviceDueText(r: ServiceDueResult): string {
  const parts: string[] = [];
  if (r.daysLeft !== null) parts.push(r.daysLeft < 0 ? `${Math.abs(r.daysLeft)} days overdue (was due ${r.dueIso})` : r.daysLeft === 0 ? `due today (${r.dueIso})` : `due in ${r.daysLeft} days (${r.dueIso})`);
  if (r.hoursLeft !== null) {
    const h = Math.round(r.hoursLeft * 10) / 10;
    parts.push(h < 0 ? `${Math.abs(h)} h overdue` : `${h} h left`);
  }
  if (parts.length === 0) return 'Enter the last service and an interval to see when it is due';
  return parts.join(' · ');
}
