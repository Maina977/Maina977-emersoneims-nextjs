'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip, useHubAudience } from '@/components/hub/HubShell';
import { KPICard, StatusBar, statusPalette, type StatusKey } from '@/components/charts/dataviz';

/**
 * Learning Mode — short structured lessons. Audience-aware:
 *  - Client track teaches how to buy and own safely.
 *  - Pro track teaches sizing, commissioning and acceptance.
 *
 * Lesson completion is held in localStorage (key: hub:learn).
 */

interface Lesson {
  id: string;
  track: 'client' | 'pro';
  title: string;
  minutes: number;
  summary: string;
  takeaways: string[];
  hubLink?: { href: string; label: string };
}

/*
 * 2026-12-06 audit (M11): takeaways carried unsourced rules of thumb ("motors need 4× starting
 * headroom", "evening fraction ≈ 55 %", "earth ≤ 2 Ω", "LFP ≠ flammable but still Class D", a branded
 * extinguishing agent, "60-min separation ≥ 10 kWh"). They are now method statements that point to
 * the tool or the data sheet; fire classes follow the EN 2 system used on the Safety page.
 */
const LESSONS: Lesson[] = [
  // Client
  { id: 'c-buy-safe',  track: 'client', title: 'How to read a solar / UPS quote',  minutes:  6,
    summary: 'Five things every line item must show before you sign.',
    takeaways: ['Brand AND model on every line', 'Warranty term + who honours it', 'Battery technology + cycle life', 'Inverter continuous AND surge rating (with its duration)', 'BMS for any lithium'],
    hubLink: { href: '/hub/quote-audit', label: 'Audit your quote' } },
  { id: 'c-loads',     track: 'client', title: 'Sizing your loads in 10 minutes',   minutes: 10,
    summary: 'Walk through the appliance picker the right way.',
    takeaways: ['Watts × hours = daily Wh', 'Mark critical vs non-critical', 'Motors draw several times their running power at start: use the nameplate or the tool’s start multiplier', 'Count the energy used after sunset from your own hours, not a fixed share'],
    hubLink: { href: '/hub/verifier', label: 'Open the Verifier' } },
  { id: 'c-fakes',     track: 'client', title: 'Field verification of hardware authenticity', minutes:  7,
    summary: 'Documentation checks by category and what to demand from the vendor.',
    takeaways: ['Serial lookup on the manufacturer’s official website', 'Seals and labels intact', 'Original carton + manuals', 'Invoice from an authorised distributor'],
    hubLink: { href: '/hub/authenticity', label: 'Run the checklist' } },
  { id: 'c-runtime',   track: 'client', title: 'Why your runtime is shorter than promised', minutes: 5,
    summary: 'Usable kWh, depth of discharge, losses and ageing — explained without jargon.',
    takeaways: ['Only the usable depth of discharge counts (data sheet)', 'The inverter loses a few percent (data-sheet efficiency)', 'High loads drain lead-acid faster than the simple rule', 'Capacity falls with age: re-test once a year'],
    hubLink: { href: '/hub/ups-lab', label: 'Try the UPS Lab' } },

  // Pro
  { id: 'p-sld',       track: 'pro',    title: 'Single-line diagrams that survive review', minutes: 12,
    summary: 'Layered SLD: utility → SPD → ATS → bus → DBs.',
    takeaways: ['Show breaker ratings', 'Mark critical buses', 'Earthing scheme labelled', 'Cable schedule attached'],
    hubLink: { href: '/hub/installation', label: 'Open the visualizer' } },
  { id: 'p-derate',    track: 'pro',    title: 'PV derate factors that actually matter',   minutes:  9,
    summary: 'Temperature, soiling, mismatch, inverter clipping, wiring.',
    takeaways: ['Temperature: the module’s Pmax coefficient (data sheet) × cell temperature rise', 'Soiling: measure yield before and after cleaning on your site', 'Mismatch and wiring: from the string design and cable voltage drop', 'Clipping: compare array kWp with inverter kW'],
    hubLink: { href: '/hub/simulator', label: 'Run the simulator' } },
  { id: 'p-commission',track: 'pro',    title: 'Commissioning acceptance numbers',         minutes: 14,
    summary: 'What to bring back from site so the client can sign off.',
    takeaways: ['Earth resistance measured against the designer’s target', 'String I-V curves against the module data sheet', 'UPS transfer time against the UPS data sheet', 'BMS cell-voltage spread against the battery maker’s limit'],
    hubLink: { href: '/hub/doc-pack', label: 'Print the commissioning pack' } },
  { id: 'p-fire',      track: 'pro',    title: 'Battery-room fire safety',                  minutes:  8,
    summary: 'Chemistry, ventilation, separation, extinguisher type.',
    takeaways: ['LFP is less flammable than NMC, but its electrolyte still burns; Li-ion is not EN 2 class D', 'Lead-acid needs hydrogen ventilation at high level', 'Li-ion: isolate and cool with water per the maker’s emergency guide', 'Separation from sleeping areas and escape routes as the fire authority requires'],
    hubLink: { href: '/hub/safety', label: 'Screen the room' } },
];

const STORAGE_KEY = 'hub:learn';

export default function LearnClient() {
  const { audience } = useHubAudience();
  const track = audience === 'pro' ? 'pro' : 'client';
  const lessons = LESSONS.filter((l) => l.track === track);

  const [done, setDone] = React.useState<Record<string, boolean>>({});
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setDone(JSON.parse(raw));
    } catch {}
  }, []);
  React.useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(done)); } catch {}
  }, [done]);

  const completed = lessons.filter((l) => done[l.id]).length;
  const totalMin  = lessons.reduce((a, l) => a + l.minutes, 0);
  const doneMin   = lessons.filter((l) => done[l.id]).reduce((a, l) => a + l.minutes, 0);
  const pct       = Math.round((completed / Math.max(1, lessons.length)) * 100);
  const sk: StatusKey = pct >= 80 ? 'success' : pct >= 40 ? 'info' : 'warning';

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow={track === 'client' ? 'Buyer track' : 'Engineer track'}
          title={track === 'client' ? 'Buy and own safely' : 'Size, commission and accept'}
          caption={`The header audience toggle (Buyer / Engineer) switches the track. You are currently on the ${track === 'client' ? 'BUYER' : 'ENGINEER'} track.`}
        />
        <div className="grid gap-4 md:grid-cols-3">
          <KPICard label="Lessons completed" value={completed} unit={`/ ${lessons.length}`} status={sk} decimals={0} />
          <KPICard label="Time invested"     value={doneMin}   unit={`/ ${totalMin} min`}   status={sk} decimals={0} />
          <KPICard label="Progress"          value={pct}       unit="%"                     status={sk} decimals={0} />
        </div>
        <div className="mt-4">
          <StatusBar
            label="Track progress"
            value={completed}
            max={lessons.length}
            unit="lessons"
            thresholds={{ danger: 1, warning: lessons.length * 0.5, success: lessons.length }}
          />
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading eyebrow="Lessons" title={track === 'client' ? 'Client lessons' : 'Pro lessons'} caption="Mark each lesson done to update progress." />
          <SampleBadge />
        </div>
        <ol className="space-y-2">
          {lessons.map((l, i) => {
            const isDone = !!done[l.id];
            const p = statusPalette(isDone ? 'success' : 'info');
            return (
              <li key={l.id} className="rounded-md border p-3"
                  style={{ borderColor: p.border, background: isDone ? p.bg : 'transparent' }}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Lesson {i + 1} · {l.minutes} min
                    </div>
                    <div className="text-sm font-semibold tracking-tight">{l.title}</div>
                    <div className="mt-0.5 text-xs text-ink-secondary">{l.summary}</div>
                    <ul className="mt-2 grid gap-1 text-[12px] text-ink-secondary md:grid-cols-2">
                      {l.takeaways.map((t) => (
                        <li key={t} className="flex items-start gap-2">
                          <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 rounded-full"
                                style={{ background: 'var(--color-brand-blue)' }} />
                          {t}
                        </li>
                      ))}
                    </ul>
                    {l.hubLink && (
                      <Link href={l.hubLink.href} className="mt-2 inline-block text-xs text-ink-link">
                        Practice in {l.hubLink.label} →
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDone((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}
                    className="rounded-md border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider"
                    style={{
                      borderColor: isDone ? statusPalette('success').solid : 'var(--color-border-subtle)',
                      background: isDone ? statusPalette('success').solid : 'transparent',
                      color: isDone ? '#fff' : 'var(--color-text-secondary)',
                    }}
                  >
                    {isDone ? 'Done ✓' : 'Mark done'}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Each lesson links into a tool: practise in{' '}
          <Link href="/hub/verifier" className="text-ink-link">Verifier</Link>,{' '}
          <Link href="/hub/simulator" className="text-ink-link">Simulator</Link>,{' '}
          <Link href="/hub/installation" className="text-ink-link">Installation</Link>,{' '}
          <Link href="/hub/safety" className="text-ink-link">Safety</Link> or{' '}
          <Link href="/hub/maintenance" className="text-ink-link">Maintenance</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/learn" />
    </div>
  );
}
