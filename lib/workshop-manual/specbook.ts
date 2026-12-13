/**
 * Spec book and job records (2026-12-13, engineer's review of the three Oracles).
 *
 * The procedures give the method; the figures for a particular machine live in that machine's own
 * workshop manual. Instead of inventing them, the technician enters the maker's figure once per
 * make and model; it is remembered (the spec book) and every later reading on that model is judged
 * pass or fail against it. Each completed measurement sheet can be saved as a job record, sent to
 * the workshop, downloaded as CSV, or backed up and moved to another device as JSON.
 *
 * Everything is kept on the device (localStorage); nothing is uploaded. Pure functions here;
 * storage and UI in components/workshop-manual/MeasureSheet.tsx and JobRecords.tsx.
 */

export interface SpecLimit { min?: number; max?: number; unit?: string; savedAt: string }
/** modelKey -> measureKey -> limit */
export type SpecBook = Record<string, Record<string, SpecLimit>>;

export interface MachineId { make: string; model: string; serial: string; hours: string }

export interface JobLine { what: string; min?: number; max?: number; unit?: string; reading?: number; verdict: Verdict }
export interface JobRecord {
  id: string;
  savedAt: string;
  machine: MachineId;
  procedureId: string;
  procedureTitle: string;
  lines: JobLine[];
  notes: string;
}

export type Verdict = 'pass' | 'fail' | 'no limit' | 'no reading';

export const SPECBOOK_KEY = 'wm-specbook-v1';
export const JOBS_KEY = 'wm-jobs-v1';
export const MACHINE_KEY = 'wm-machine-v1';
export const MAX_JOBS = 200;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The spec book key for a make and model ("CAT", "950 H" -> "cat|950 h"); empty if the model is not given. */
export function modelKey(make: string, model: string): string {
  const mo = norm(model);
  return mo ? `${norm(make)}|${mo}` : '';
}

/** One measurement of one procedure ("clutch-pack-overhaul", "Pack clearance (piston stroke)"). */
export function measureKey(procedureId: string, what: string): string {
  return `${procedureId}::${norm(what)}`;
}

/** Number typed by a technician: accepts a decimal comma; blank or junk -> undefined. */
export function num(s: string | undefined): number | undefined {
  if (s == null) return undefined;
  const t = s.trim().replace(',', '.');
  if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return undefined;
  return Number(t);
}

/**
 * Pass or fail against the maker's figure. Only a minimum, only a maximum, or both may be given.
 * `margin` is how far inside (+) or outside (-) the nearest limit the reading is, in the same unit.
 */
export function judge(reading: number | undefined, min?: number, max?: number): { verdict: Verdict; margin?: number } {
  if (min != null && max != null && min > max) [min, max] = [max, min];
  if (reading == null || !Number.isFinite(reading)) return { verdict: 'no reading' };
  if (min == null && max == null) return { verdict: 'no limit' };
  const fromMin = min != null ? reading - min : Infinity;
  const fromMax = max != null ? max - reading : Infinity;
  const margin = Math.round(Math.min(fromMin, fromMax) * 1e6) / 1e6;
  return { verdict: margin >= 0 ? 'pass' : 'fail', margin };
}

/** Store the maker's figure for this model and measure; blank limits remove the entry. Returns a new book. */
export function remember(book: SpecBook, mk: string, ms: string, lim: { min?: number; max?: number; unit?: string }, now = new Date().toISOString()): SpecBook {
  if (!mk) return book;
  const own = { ...(book[mk] ?? {}) };
  if (lim.min == null && lim.max == null) delete own[ms];
  else own[ms] = { ...(lim.min != null ? { min: lim.min } : {}), ...(lim.max != null ? { max: lim.max } : {}), ...(lim.unit ? { unit: lim.unit } : {}), savedAt: now };
  const out = { ...book };
  if (Object.keys(own).length) out[mk] = own; else delete out[mk];
  return out;
}

/** Combine two spec books (import from another phone or the workshop PC). The newer entry wins. */
export function mergeBooks(a: SpecBook, b: SpecBook): SpecBook {
  const out: SpecBook = {};
  for (const src of [a, b]) {
    for (const [mk, ms] of Object.entries(src)) {
      for (const [k, v] of Object.entries(ms)) {
        const cur = out[mk]?.[k];
        if (!cur || v.savedAt > cur.savedAt) out[mk] = { ...(out[mk] ?? {}), [k]: v };
      }
    }
  }
  return out;
}

const isNum = (x: unknown) => x === undefined || (typeof x === 'number' && Number.isFinite(x));

/** Validate an imported spec book; anything malformed is dropped rather than trusted. */
export function cleanBook(raw: unknown): SpecBook {
  const out: SpecBook = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [mk, ms] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof mk !== 'string' || mk.length > 120 || !ms || typeof ms !== 'object') continue;
    for (const [k, v] of Object.entries(ms as Record<string, unknown>)) {
      const l = v as Partial<SpecLimit>;
      if (k.length > 300 || !l || typeof l !== 'object' || !isNum(l.min) || !isNum(l.max) || (l.min == null && l.max == null)) continue;
      out[mk] = { ...(out[mk] ?? {}), [k]: { ...(l.min != null ? { min: l.min } : {}), ...(l.max != null ? { max: l.max } : {}), ...(typeof l.unit === 'string' && l.unit.length <= 12 ? { unit: l.unit } : {}), savedAt: typeof l.savedAt === 'string' ? l.savedAt.slice(0, 30) : '' } };
    }
  }
  return out;
}

/** Validate imported job records (same rule: malformed entries are dropped). */
export function cleanJobs(raw: unknown): JobRecord[] {
  if (!Array.isArray(raw)) return [];
  const s = (x: unknown, n = 200) => (typeof x === 'string' ? x.slice(0, n) : '');
  return raw.filter((j) => j && typeof j === 'object' && typeof j.id === 'string' && Array.isArray(j.lines)).slice(0, MAX_JOBS).map((j) => ({
    id: s(j.id, 60), savedAt: s(j.savedAt, 30),
    machine: { make: s(j.machine?.make, 60), model: s(j.machine?.model, 60), serial: s(j.machine?.serial, 60), hours: s(j.machine?.hours, 20) },
    procedureId: s(j.procedureId, 80), procedureTitle: s(j.procedureTitle),
    lines: (j.lines as unknown[]).slice(0, 50).map((l) => {
      const x = (l ?? {}) as Record<string, unknown>;
      const nn = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
      const v = judge(nn(x.reading), nn(x.min), nn(x.max)).verdict;
      return { what: s(x.what), min: nn(x.min), max: nn(x.max), unit: s(x.unit, 12) || undefined, reading: nn(x.reading), verdict: v };
    }),
    notes: s(j.notes, 2000),
  }));
}

const fmt = (x?: number) => (x == null ? '' : String(x));
const limitText = (l: { min?: number; max?: number; unit?: string }) =>
  l.min != null && l.max != null ? `${l.min} to ${l.max}` : l.min != null ? `min ${l.min}` : l.max != null ? `max ${l.max}` : 'no limit entered';

/** Plain-text job record for WhatsApp or e-mail. */
export function jobText(j: JobRecord): string {
  const m = j.machine;
  const head = [`Job record: ${j.procedureTitle}`, `Machine: ${[m.make, m.model].filter(Boolean).join(' ') || 'not given'}${m.serial ? `, serial ${m.serial}` : ''}${m.hours ? `, ${m.hours} h` : ''}`, `Date: ${j.savedAt.slice(0, 10)}`];
  const lines = j.lines.map((l) => `- ${l.what}: ${l.reading == null ? 'not measured' : `${l.reading}${l.unit ? ' ' + l.unit : ''}`} (limit ${limitText(l)}${l.unit && (l.min != null || l.max != null) ? ' ' + l.unit : ''}) ${l.verdict.toUpperCase()}`);
  return [...head, ...lines, ...(j.notes ? [`Notes: ${j.notes}`] : [])].join('\n');
}

const csvCell = (v: string) => {
  // Neutralise spreadsheet formulas (a cell starting with = + - @ is run as a formula by spreadsheet programs).
  const safe = /^[=+\-@\t\r]/.test(v) && !/^-?\d/.test(v) ? `'${v}` : v;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV of job records, one row per measurement. */
export function jobsCsv(jobs: JobRecord[]): string {
  const head = ['Date', 'Make', 'Model', 'Serial', 'Hours', 'Procedure', 'Measure', 'Min', 'Max', 'Unit', 'Reading', 'Result', 'Notes'];
  const rows = jobs.flatMap((j) => j.lines.map((l) => [j.savedAt.slice(0, 10), j.machine.make, j.machine.model, j.machine.serial, j.machine.hours, j.procedureTitle, l.what, fmt(l.min), fmt(l.max), l.unit ?? '', fmt(l.reading), l.verdict, j.notes]));
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
