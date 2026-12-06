'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip, ProOnly } from '@/components/hub/HubShell';
import { KPICard, statusPalette, type StatusKey } from '@/components/charts/dataviz';
import { serviceDue, serviceDueText, todayIso, isoDaysBefore, type ServiceStatus } from '@/lib/hub/serviceDue';
import { parseNumber } from '@/lib/hub/num';

/**
 * Maintenance Planner (rewritten 2026-12-06, audit M2).
 *
 * The planner showed fixed "days since last done" numbers with no input, so its red "Overdue
 * tasks" KPI described a site that does not exist, and a 12-month battery health chart put an
 * AGM bank at 46 % state of health after a year with no source (withdrawn). Pro-side acceptance
 * numbers with no source (cell Δ < 30 mV, heatsink Δθ < 25 K, earth ≤ 5 / 2 Ω) are replaced by
 * "the manufacturer's / designer's value".
 *
 * Now every row is editable: the interval and the date it was last done (or, for the generator,
 * the engine-hour interval, hours at the last service and hours now). Status is computed against
 * today's date by lib/hub/serviceDue.ts. The starting rows are an EXAMPLE schedule with dates
 * relative to today; their intervals are examples, to be replaced from each maker's manual.
 */

interface Task {
  id: string;
  asset: string;
  task: string;
  consumable?: string;
  pro: boolean;
  mode: 'days' | 'hours';
  intervalDays: string;
  lastDoneIso: string;
  intervalHours: string;
  hoursAtService: string;
  hoursNow: string;
}

/** Shown wherever a genset interval would be until the user enters one. Never an invented figure. */
export const PER_OEM_INTERVAL = 'engine hours — per OEM manual (enter from the manual)';

type Seed = Omit<Task, 'lastDoneIso' | 'intervalHours' | 'hoursAtService' | 'hoursNow'> & { daysAgo?: number };
const SEED: Seed[] = [
  { id: 'bat-soc', asset: 'Lithium battery', task: 'Check SOC + cell balance via the BMS app', pro: false, mode: 'days', intervalDays: '30', daysAgo: 18 },
  { id: 'bat-torque', asset: 'Lithium battery', task: 'Re-torque DC terminals to the maker’s value', consumable: 'lugs if damaged', pro: true, mode: 'days', intervalDays: '365', daysAgo: 300 },
  { id: 'inv-fan', asset: 'Inverter', task: 'Clean cooling fans + inlet filters', consumable: 'filter mat', pro: false, mode: 'days', intervalDays: '90', daysAgo: 35 },
  { id: 'inv-fw', asset: 'Inverter', task: 'Check for and apply firmware updates', pro: true, mode: 'days', intervalDays: '180', daysAgo: 120 },
  { id: 'pv-wash', asset: 'PV array', task: 'Module cleaning (from the ground or with fall protection)', consumable: 'clean water', pro: false, mode: 'days', intervalDays: '90', daysAgo: 74 },
  { id: 'pv-ir', asset: 'PV array', task: 'Infrared (thermal) inspection', pro: true, mode: 'days', intervalDays: '365', daysAgo: 290 },
  { id: 'pv-iv', asset: 'PV array', task: 'String I-V curve test', pro: true, mode: 'days', intervalDays: '365', daysAgo: 200 },
  { id: 'ups-trans', asset: 'UPS', task: 'Transfer test: remove mains, confirm the load stays up', pro: false, mode: 'days', intervalDays: '90', daysAgo: 60 },
  { id: 'ups-runtime', asset: 'UPS', task: 'Battery runtime test at a known load', pro: true, mode: 'days', intervalDays: '365', daysAgo: 250 },
  // Genset service items (D5, 2026-11-26): due by ENGINE HOURS from the engine's OEM manual. No
  // figure is held here, so the interval is blank until the user enters it.
  { id: 'gen-oil', asset: 'Genset', task: 'Oil + oil filter change', consumable: 'oil + oil filter', pro: true, mode: 'hours', intervalDays: '' },
  { id: 'gen-fuel', asset: 'Genset', task: 'Fuel filter change', consumable: 'fuel filter', pro: true, mode: 'hours', intervalDays: '' },
  { id: 'gen-air', asset: 'Genset', task: 'Air filter check / change', consumable: 'air filter', pro: true, mode: 'hours', intervalDays: '' },
  { id: 'gen-coolant', asset: 'Genset', task: 'Coolant check / change', consumable: 'coolant', pro: true, mode: 'hours', intervalDays: '' },
  { id: 'gen-load', asset: 'Genset', task: 'Load test', pro: true, mode: 'days', intervalDays: '365', daysAgo: 150 },
  { id: 'earth', asset: 'Earthing', task: 'Earth-electrode resistance test', pro: true, mode: 'days', intervalDays: '365', daysAgo: 200 },
  { id: 'spd', asset: 'SPD', task: 'Inspect SPD status indicators; replace any that show end of life', pro: false, mode: 'days', intervalDays: '90', daysAgo: 60 },
];

function seedTasks(today: string): Task[] {
  return SEED.map(({ daysAgo, ...s }) => ({
    ...s,
    lastDoneIso: daysAgo == null ? '' : isoDaysBefore(today, daysAgo),
    intervalHours: '', hoursAtService: '', hoursNow: '',
  }));
}

const STATUS_KEY: Record<ServiceStatus, StatusKey> = { overdue: 'danger', 'due-soon': 'warning', ok: 'success', incomplete: 'info' };
const ORDER: Record<ServiceStatus, number> = { overdue: 0, 'due-soon': 1, incomplete: 2, ok: 3 };

function evaluateTask(t: Task, today: string) {
  return t.mode === 'hours'
    ? serviceDue({ intervalHours: parseNumber(t.intervalHours), hoursAtService: parseNumber(t.hoursAtService), hoursNow: parseNumber(t.hoursNow) }, today)
    : serviceDue({ lastServiceIso: t.lastDoneIso || null, intervalDays: parseNumber(t.intervalDays) }, today);
}

const inputCls = 'w-full rounded-md border bg-surface-base px-2 py-1 text-xs tabular-nums';
const inputStyle = { borderColor: 'var(--color-border-subtle)' } as const;

export default function MaintenanceClient() {
  // Today is read in the browser (not at build time), so example dates and statuses are current.
  const [today, setToday] = React.useState<string | null>(null);
  // Seeded after mount: a server-rendered date would be the build date, not today.
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [edited, setEdited] = React.useState(false);
  const [filter, setFilter] = React.useState<string>('all');
  React.useEffect(() => {
    const t = todayIso();
    setToday(t);
    setTasks((prev) => (edited ? prev : seedTasks(t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (id: string, patch: Partial<Task>) => {
    setEdited(true);
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };
  const remove = (id: string) => { setEdited(true); setTasks((prev) => prev.filter((t) => t.id !== id)); };
  const add = () => {
    setEdited(true);
    setTasks((prev) => [...prev, { id: `custom-${Date.now()}`, asset: 'My asset', task: 'New task', pro: false, mode: 'days', intervalDays: '', lastDoneIso: '', intervalHours: '', hoursAtService: '', hoursNow: '' }]);
  };

  const day = today ?? todayIso();
  const rows = tasks.map((t) => ({ t, r: evaluateTask(t, day) }));
  const assets = Array.from(new Set(tasks.map((t) => t.asset)));
  const list = (filter === 'all' ? rows : rows.filter((x) => x.t.asset === filter)).slice().sort((a, b) => ORDER[a.r.status] - ORDER[b.r.status]);
  const count = (s: ServiceStatus) => rows.filter((x) => x.r.status === s).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <KPICard label="Overdue" value={count('overdue')} unit="tasks" status={count('overdue') ? 'danger' : 'success'} decimals={0} caption={edited ? 'From your entries' : 'Example schedule'} />
        <KPICard label="Due within 14 days" value={count('due-soon')} unit="tasks" status={count('due-soon') ? 'warning' : 'success'} decimals={0} />
        <KPICard label="Not yet due" value={count('ok')} unit="tasks" status="success" decimals={0} />
        <KPICard label="Need an interval or date" value={count('incomplete')} unit="tasks" status="info" decimals={0} />
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionHeading
            eyebrow="Schedule"
            title="Task list"
            caption="Example schedule — replace with your own. Enter each task's interval (from the maker's manual) and when it was last done; generator service items run on engine hours. Status is worked out against today's date."
          />
          {!edited && <SampleBadge label="Example schedule" />}
        </div>
        <div className="mb-3 flex flex-wrap gap-1">
          {(['all', ...assets]).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setFilter(a)}
              className="rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider"
              style={{
                borderColor: filter === a ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
                background: filter === a ? 'var(--color-brand-blue)' : 'transparent',
                color: filter === a ? '#fff' : 'var(--color-text-secondary)',
              }}
            >
              {a}
            </button>
          ))}
        </div>
        {today === null && (
          <ul className="space-y-1 text-sm text-ink-secondary">
            {SEED.map((x) => <li key={x.id}>{x.asset}: {x.task}</li>)}
          </ul>
        )}
        <ul className="space-y-2">
          {list.map(({ t, r }) => {
            const sk = STATUS_KEY[r.status];
            const p = statusPalette(sk);
            return (
              <li key={t.id} className="rounded-md border p-3" style={{ borderColor: p.border, background: p.bg }}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      {t.asset}{t.pro ? ' · technician task' : ' · owner can do'}
                    </div>
                    {t.id.startsWith('custom-') ? (
                      <div className="mt-1 grid gap-1 sm:grid-cols-2">
                        <input aria-label="Asset" value={t.asset} onChange={(e) => update(t.id, { asset: e.target.value })} className={inputCls} style={inputStyle} />
                        <input aria-label="Task" value={t.task} onChange={(e) => update(t.id, { task: e.target.value })} className={inputCls} style={inputStyle} />
                      </div>
                    ) : (
                      <div className="text-sm font-semibold tracking-tight">{t.task}</div>
                    )}
                    {t.consumable && <div className="mt-0.5 text-xs text-ink-muted">Consumable: {t.consumable}</div>}
                  </div>
                  <div className="text-right text-xs">
                    <div className="font-mono tabular-nums" style={{ color: p.fg }}>{serviceDueText(r)}</div>
                    <div className="text-xs text-ink-muted">
                      {t.mode === 'hours'
                        ? (parseNumber(t.intervalHours) ? `interval: ${parseNumber(t.intervalHours)} engine hours (your entry)` : <>interval: {PER_OEM_INTERVAL}</>)
                        : (parseNumber(t.intervalDays) ? `interval: ${parseNumber(t.intervalDays)} days${edited ? '' : ' (example)'}` : 'interval: enter in days')}
                    </div>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  <label className="grid gap-0.5 text-[11px] text-ink-muted">
                    Due by
                    <select value={t.mode} onChange={(e) => update(t.id, { mode: e.target.value as Task['mode'] })} className={inputCls} style={inputStyle}>
                      <option value="days">calendar days</option>
                      <option value="hours">run hours</option>
                    </select>
                  </label>
                  {t.mode === 'days' ? (
                    <>
                      <label className="grid gap-0.5 text-[11px] text-ink-muted">Interval (days)
                        <input inputMode="numeric" value={t.intervalDays} onChange={(e) => update(t.id, { intervalDays: e.target.value })} className={inputCls} style={inputStyle} />
                      </label>
                      <label className="grid gap-0.5 text-[11px] text-ink-muted">Last done
                        <input type="date" value={t.lastDoneIso} max={day} onChange={(e) => update(t.id, { lastDoneIso: e.target.value })} className={inputCls} style={inputStyle} />
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="grid gap-0.5 text-[11px] text-ink-muted">Interval (h, manual)
                        <input inputMode="decimal" value={t.intervalHours} onChange={(e) => update(t.id, { intervalHours: e.target.value })} className={inputCls} style={inputStyle} />
                      </label>
                      <label className="grid gap-0.5 text-[11px] text-ink-muted">Hours at last service
                        <input inputMode="decimal" value={t.hoursAtService} onChange={(e) => update(t.id, { hoursAtService: e.target.value })} className={inputCls} style={inputStyle} />
                      </label>
                      <label className="grid gap-0.5 text-[11px] text-ink-muted">Hours now
                        <input inputMode="decimal" value={t.hoursNow} onChange={(e) => update(t.id, { hoursNow: e.target.value })} className={inputCls} style={inputStyle} />
                      </label>
                    </>
                  )}
                  <div className="flex items-end justify-end">
                    <button type="button" onClick={() => remove(t.id)} className="text-[11px] text-ink-muted underline">Remove</button>
                  </div>
                </div>
                {r.problems.length > 0 && <div className="mt-1 text-xs" style={{ color: statusPalette('danger').fg }}>{r.problems.join(' ')}</div>}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={add} className="mt-3 rounded-md border px-3 py-1.5 text-xs font-semibold text-ink-secondary" style={inputStyle}>+ Add a task</button>
        <p className="mt-2 text-xs text-ink-muted">Entries stay in this browser tab only; nothing is sent to us. Due soon = within 14 days, or within 10 % of the hours interval.</p>
      </Card>

      <ProOnly note="What a technician should record — switch to Pro mode to view.">
        <Card>
          <SectionHeading eyebrow="Pro · records" title="Numbers a technician should bring back" caption="Each compared with the manufacturer's or the designer's value, not a generic figure." />
          <ul className="grid gap-2 text-xs md:grid-cols-2">
            <li className="rounded border px-2 py-1" style={inputStyle}>Battery cell / module voltage spread, against the BMS maker&rsquo;s limit</li>
            <li className="rounded border px-2 py-1" style={inputStyle}>Inverter internal temperatures, against the data sheet&rsquo;s operating range</li>
            <li className="rounded border px-2 py-1" style={inputStyle}>String I-V curves, compared with the module data sheet (IEC 62446-1 describes the test)</li>
            <li className="rounded border px-2 py-1" style={inputStyle}>UPS transfer test result and measured runtime at a recorded load</li>
            <li className="rounded border px-2 py-1" style={inputStyle}>Earth-electrode resistance, against the design value for the earthing system</li>
            <li className="rounded border px-2 py-1" style={inputStyle}>Genset oil pressure and coolant temperature within the maker&rsquo;s band</li>
          </ul>
        </Card>
      </ProOnly>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Track whole assets in{' '}
          <Link href="/hub/diagnostics" className="text-ink-link">Diagnostics</Link>, check the battery room in{' '}
          <Link href="/hub/safety" className="text-ink-link">Safety &amp; Fire</Link> and read{' '}
          <Link href="/hub/abuse" className="text-ink-link">what shortens equipment life</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/maintenance" />
    </div>
  );
}
