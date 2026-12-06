'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import { KPICard, statusPalette, type StatusKey } from '@/components/charts/dataviz';
import { serviceDue, serviceDueText, todayIso, isoDaysBefore, type ServiceStatus } from '@/lib/hub/serviceDue';
import { parseNumber } from '@/lib/hub/num';

/**
 * Service-due tracker + fault-finding guides (rewritten 2026-12-06, audit C6).
 *
 * Withdrawn: the "Live · Engineering instruments" cockpit. Its gauges, KPIs, 12-hour trends,
 * tank levels and event log were fixed sample numbers, and its seven assets carried fixed 2026
 * service dates compared with today's date, so the page read as a live site with every asset
 * overdue (ATS-01 "96 d overdue"). Nothing on this page is live telemetry now.
 *
 * Now the user enters each asset's last service and its interval in days and/or run hours, and
 * lib/hub/serviceDue.ts works out what is due as of today (whichever limit comes first). The
 * starting rows are an EXAMPLE with dates relative to today. Fault-finding links come from the
 * server page, built from the repair-centre registry, so each one is a published guide.
 */

export type AssetType = 'Generator' | 'UPS' | 'Inverter' | 'Solar PV' | 'ATS';
export interface GuideRef { title: string; href: string }

interface Asset {
  id: string;
  name: string;
  type: AssetType;
  lastServiceIso: string;
  intervalDays: string;
  intervalHours: string;
  hoursAtService: string;
  hoursNow: string;
}

const TYPES: AssetType[] = ['Generator', 'UPS', 'Inverter', 'Solar PV', 'ATS'];

/** Example rows: dates are days before today; intervals are examples to replace from the manuals. */
const EXAMPLE: Array<Omit<Asset, 'lastServiceIso'> & { daysAgo: number }> = [
  { id: 'ex-gen', name: 'Standby generator', type: 'Generator', daysAgo: 120, intervalDays: '', intervalHours: '', hoursAtService: '', hoursNow: '' },
  { id: 'ex-ups', name: 'Server-room UPS', type: 'UPS', daysAgo: 170, intervalDays: '180', intervalHours: '', hoursAtService: '', hoursNow: '' },
  { id: 'ex-pv', name: 'Rooftop PV array', type: 'Solar PV', daysAgo: 40, intervalDays: '90', intervalHours: '', hoursAtService: '', hoursNow: '' },
  { id: 'ex-ats', name: 'Changeover (ATS)', type: 'ATS', daysAgo: 400, intervalDays: '365', intervalHours: '', hoursAtService: '', hoursNow: '' },
];

const STATUS_KEY: Record<ServiceStatus, StatusKey> = { overdue: 'danger', 'due-soon': 'warning', ok: 'success', incomplete: 'info' };
const STATUS_TEXT: Record<ServiceStatus, string> = { overdue: 'Overdue', 'due-soon': 'Due soon', ok: 'Not yet due', incomplete: 'Needs details' };

const inputCls = 'w-full rounded-md border bg-surface-base px-2 py-1 text-xs tabular-nums';
const inputStyle = { borderColor: 'var(--color-border-subtle)' } as const;

export default function DiagnosticsClient({ guides }: { guides: Partial<Record<AssetType, GuideRef[]>> }) {
  // Seeded after mount: a server-rendered date would be the build date, not today.
  const [today, setToday] = React.useState<string | null>(null);
  const [assets, setAssets] = React.useState<Asset[]>([]);
  const [edited, setEdited] = React.useState(false);
  React.useEffect(() => {
    const t = todayIso();
    setToday(t);
    setAssets(EXAMPLE.map(({ daysAgo, ...a }) => ({ ...a, lastServiceIso: isoDaysBefore(t, daysAgo) })));
  }, []);

  const update = (id: string, patch: Partial<Asset>) => { setEdited(true); setAssets((p) => p.map((a) => (a.id === id ? { ...a, ...patch } : a))); };
  const remove = (id: string) => { setEdited(true); setAssets((p) => p.filter((a) => a.id !== id)); };
  const add = () => { setEdited(true); setAssets((p) => [...p, { id: `a-${Date.now()}`, name: '', type: 'Generator', lastServiceIso: '', intervalDays: '', intervalHours: '', hoursAtService: '', hoursNow: '' }]); };

  const day = today ?? '';
  const rows = assets.map((a) => ({
    a,
    r: serviceDue({
      lastServiceIso: a.lastServiceIso || null,
      intervalDays: parseNumber(a.intervalDays),
      intervalHours: parseNumber(a.intervalHours),
      hoursAtService: parseNumber(a.hoursAtService),
      hoursNow: parseNumber(a.hoursNow),
    }, day),
  }));
  const count = (s: ServiceStatus) => rows.filter((x) => x.r.status === s).length;
  const typesShown = Array.from(new Set(assets.map((a) => a.type)));

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-4">
        <KPICard label="Overdue" value={count('overdue')} unit="assets" status={count('overdue') ? 'danger' : 'success'} decimals={0} caption={edited ? 'From your entries' : 'Example rows'} />
        <KPICard label="Due within 14 days" value={count('due-soon')} unit="assets" status={count('due-soon') ? 'warning' : 'success'} decimals={0} />
        <KPICard label="Not yet due" value={count('ok')} unit="assets" status="success" decimals={0} />
        <KPICard label="Need an interval or date" value={count('incomplete')} unit="assets" status="info" decimals={0} />
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionHeading
            eyebrow="Service due"
            title="Your assets"
            caption="Example — replace with your assets. Enter the last service date and the interval from the maker's manual in days and/or run hours; the asset is due at whichever comes first."
          />
          {!edited && <SampleBadge label="Example" />}
        </div>
        {today === null ? (
          <p className="text-sm text-ink-muted">Reading today&rsquo;s date…</p>
        ) : (
          <ul className="space-y-2">
            {rows.map(({ a, r }) => {
              const sk = STATUS_KEY[r.status];
              const p = statusPalette(sk);
              return (
                <li key={a.id} className="rounded-md border p-3" style={{ borderColor: p.border, background: p.bg }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{a.name || 'Unnamed asset'} <span className="text-xs font-normal text-ink-muted">· {a.type}</span></span>
                    <span className={`status-chip status-chip--${sk}`}>{STATUS_TEXT[r.status]}</span>
                  </div>
                  <div className="mt-0.5 font-mono text-xs tabular-nums" style={{ color: p.fg }}>{serviceDueText(r)}</div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-7">
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Name
                      <input value={a.name} onChange={(e) => update(a.id, { name: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Type
                      <select value={a.type} onChange={(e) => update(a.id, { type: e.target.value as AssetType })} className={inputCls} style={inputStyle}>
                        {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Last service
                      <input type="date" value={a.lastServiceIso} max={day} onChange={(e) => update(a.id, { lastServiceIso: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Interval (days)
                      <input inputMode="numeric" value={a.intervalDays} placeholder="from the manual" onChange={(e) => update(a.id, { intervalDays: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Interval (run h)
                      <input inputMode="decimal" value={a.intervalHours} placeholder="optional" onChange={(e) => update(a.id, { intervalHours: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Hours at service
                      <input inputMode="decimal" value={a.hoursAtService} onChange={(e) => update(a.id, { hoursAtService: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                    <label className="grid gap-0.5 text-[11px] text-ink-muted">Hours now
                      <input inputMode="decimal" value={a.hoursNow} onChange={(e) => update(a.id, { hoursNow: e.target.value })} className={inputCls} style={inputStyle} />
                    </label>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    {r.problems.length > 0 ? <span className="text-xs" style={{ color: statusPalette('danger').fg }}>{r.problems.join(' ')}</span> : <span />}
                    <button type="button" onClick={() => remove(a.id)} className="text-[11px] text-ink-muted underline">Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <button type="button" onClick={add} className="mt-3 rounded-md border px-3 py-1.5 text-xs font-semibold text-ink-secondary" style={inputStyle}>+ Add an asset</button>
        <p className="mt-2 text-xs text-ink-muted">Entries stay in this browser tab only; nothing is sent to us. Due soon = within 14 days, or within 10 % of the hours interval.</p>
      </Card>

      <Card>
        <SectionHeading eyebrow="Fault finding" title="Something already wrong?" caption="Step-by-step guides published on this site, for the asset types in your list. Isolate safely first; live work is for qualified people." />
        <div className="grid gap-4 md:grid-cols-2">
          {(typesShown.length ? typesShown : TYPES).map((t) => (guides[t]?.length ? (
            <div key={t}>
              <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{t}</div>
              <ul className="space-y-1 text-sm">
                {guides[t]!.map((g) => <li key={g.href}><Link href={g.href} className="text-ink-link">{g.title}</Link></li>)}
              </ul>
            </div>
          ) : null))}
        </div>
      </Card>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Plan task-level work in the{' '}
          <Link href="/hub/maintenance" className="text-ink-link">Maintenance Planner</Link>, check the supply in{' '}
          <Link href="/hub/power-quality" className="text-ink-link">Power Quality</Link>, and browse every guide in the{' '}
          <Link href="/hub/library" className="text-ink-link">Library</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/diagnostics" />
    </div>
  );
}
