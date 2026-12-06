'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, HubConnectStrip } from '@/components/hub/HubShell';
import { LockedChart, statusPalette, type StatusKey } from '@/components/charts/dataviz';
import {
  evaluatePq, parseReadings, shareWithinBand, BUS_CLASS_LABEL, SPOT_CHECK_NOTE,
  type BusClass, type PqInput, type PqVerdict,
} from '@/lib/hub/powerQuality';
import { parseNumber } from '@/lib/hub/num';

/**
 * Power Quality spot check (rewritten 2026-12-06, audit M5).
 *
 * Withdrawn: the 24-hour "Measured" voltage curve. It was drawn from ONE typed reading plus a
 * sine wiggle, so a made-up series was labelled as a measurement. The chart now shows only
 * readings the user pastes, labelled "Your readings". Also withdrawn: the "IEEE 519: V-THD ≤ 5 %"
 * reference (IEEE 519 gives 8 % total at ≤ 1 kV; 5 % is the individual-harmonic limit) and the
 * silent pass of flicker. Every limit and its source is in lib/hub/powerQuality.ts.
 */

type Field = keyof Omit<PqInput, 'busClass'>;

const FIELDS: Array<{ k: Field; label: string; unit: string; hint?: string }> = [
  { k: 'nominalV', label: 'Nominal voltage', unit: 'V', hint: 'e.g. 230 (phase–neutral) or 400 (phase–phase)' },
  { k: 'measuredV', label: 'Measured voltage', unit: 'V' },
  { k: 'freqHz', label: 'Frequency', unit: 'Hz' },
  { k: 'thdVPct', label: 'Voltage THD', unit: '%' },
  { k: 'maxIndividualVPct', label: 'Largest single V harmonic', unit: '%' },
  { k: 'thdIPct', label: 'Current THD', unit: '%' },
  { k: 'measuredCurrentA', label: 'Current when THD-I read', unit: 'A' },
  { k: 'maxDemandCurrentA', label: 'Max demand current IL', unit: 'A', hint: 'from 12 months of demand records' },
  { k: 'iscA', label: 'Short-circuit current Isc', unit: 'A', hint: 'at the point of common coupling; ask the utility' },
  { k: 'pst', label: 'Flicker Pst', unit: '', hint: 'from the analyser’s flickermeter' },
  { k: 'plt', label: 'Flicker Plt', unit: '' },
  { k: 'sagsCount', label: 'Sags recorded', unit: 'events' },
  { k: 'swellsCount', label: 'Swells recorded', unit: 'events' },
];

const VERDICT_STATUS: Record<PqVerdict, StatusKey> = { within: 'success', outside: 'danger', 'not-evaluated': 'neutral' };
const VERDICT_TEXT: Record<PqVerdict, string> = { within: 'Within limit', outside: 'Outside limit', 'not-evaluated': 'Not evaluated' };

const ADVICE: Record<string, string> = {
  voltage: 'Persistent high or low voltage: log it for a week and raise it with the utility; protect sensitive equipment with an AVR or an online UPS meanwhile.',
  frequency: 'On a generator, have the governor checked; on the grid, record the events and report them.',
  'thd-v': 'Look for large non-linear loads (drives without filters, rectifiers) on the same supply; a harmonic study sizes any filter.',
  'ind-v': 'A single dominant harmonic (often the 5th) usually points to one large drive or rectifier load.',
  tdd: 'Reduce harmonic current at the source: line reactors, active or passive filters, or multi-pulse drives.',
  pst: 'Find the fluctuating load (welders, large motor starts, arc furnaces) on the same supply.',
  plt: 'Find the fluctuating load (welders, large motor starts, arc furnaces) on the same supply.',
};

export default function PowerQualityClient() {
  const [raw, setRaw] = React.useState<Record<Field, string>>(() => Object.fromEntries(FIELDS.map((f) => [f.k, ''])) as Record<Field, string>);
  const [bus, setBus] = React.useState<BusClass>('lv');
  const [pasted, setPasted] = React.useState('');

  const input: PqInput = React.useMemo(() => {
    const o: PqInput = { busClass: bus };
    for (const f of FIELDS) (o as Record<string, number | null>)[f.k] = parseNumber(raw[f.k]);
    return o;
  }, [raw, bus]);
  const checks = React.useMemo(() => evaluatePq(input), [input]);
  const readings = React.useMemo(() => parseReadings(pasted), [pasted]);
  const nominal = input.nominalV ?? null;
  const share = nominal ? shareWithinBand(readings.values, nominal) : null;

  const outside = checks.filter((c) => c.verdict === 'outside');

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="Your readings"
          caption="Enter what your meter or power-quality analyser shows. Leave a field blank if you did not measure it: blank fields are not evaluated, never assumed."
        />
        <div className="grid gap-3 text-sm md:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Bus voltage at the point of common coupling</span>
            <select value={bus} onChange={(e) => setBus(e.target.value as BusClass)} className="rounded-md border bg-surface-base px-2 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }}>
              {(Object.keys(BUS_CLASS_LABEL) as BusClass[]).map((b) => <option key={b} value={b}>{BUS_CLASS_LABEL[b]}</option>)}
            </select>
          </label>
          {FIELDS.map((f) => (
            <label key={f.k} className="grid gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{f.label}{f.unit ? ` (${f.unit})` : ''}</span>
              <input
                type="text"
                inputMode="decimal"
                value={raw[f.k]}
                placeholder={f.hint ?? 'not measured'}
                onChange={(e) => setRaw((p) => ({ ...p, [f.k]: e.target.value }))}
                className="rounded-md border bg-surface-base px-2 py-1.5 tabular-nums"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              />
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <SectionHeading eyebrow="Result" title="Readings against the published limits" caption={SPOT_CHECK_NOTE} />
        <ul className="space-y-2">
          {checks.map((c) => {
            const sk = VERDICT_STATUS[c.verdict];
            const p = statusPalette(sk);
            return (
              <li key={c.id} className="rounded-md border p-3" style={{ borderColor: p.border, background: c.verdict === 'not-evaluated' ? 'transparent' : p.bg }}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{c.label}: <span className="tabular-nums">{c.value}</span></span>
                  <span className={`status-chip status-chip--${sk}`}>{VERDICT_TEXT[c.verdict]}</span>
                </div>
                <div className="mt-0.5 text-xs text-ink-secondary">Limit: {c.limit}</div>
                <div className="text-xs text-ink-muted">{c.note}</div>
                {c.verdict === 'outside' && ADVICE[c.id] ? <div className="mt-1 text-xs text-ink-secondary">What usually helps: {ADVICE[c.id]}</div> : null}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-ink-muted">
          {outside.length === 0
            ? 'Nothing you entered is outside its limit. That is a spot check, not a certificate: record for a week before concluding the supply is good.'
            : `${outside.length} reading${outside.length > 1 ? 's are' : ' is'} outside the limit. Confirm with a recording before spending on mitigation.`}
        </p>
      </Card>

      <Card>
        <SectionHeading
          eyebrow="Optional"
          title="Paste a voltage series"
          caption="One reading per line (or separated by commas), e.g. 10-minute means exported from your analyser. Only your own numbers are charted."
        />
        <textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          rows={4}
          placeholder={'231.2\n229.8\n226.4'}
          className="w-full rounded-md border bg-surface-base px-2 py-1.5 font-mono text-sm"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        />
        <p className="mt-2 text-xs text-ink-muted">
          {readings.values.length} reading{readings.values.length === 1 ? '' : 's'} read{readings.rejected ? `, ${readings.rejected} entr${readings.rejected === 1 ? 'y' : 'ies'} ignored (not a number)` : ''}.
          {share !== null ? ` ${Math.round(share * 1000) / 10} % of them are within ±10 % of ${nominal} V (EN 50160 asks for at least 95 % of a week’s 10-minute means).` : readings.values.length ? ' Enter the nominal voltage above to test them against the ±10 % band.' : ''}
        </p>
        {readings.values.length >= 2 && (
          <div className="mt-3">
            <LockedChart
              type="line"
              title="Your readings"
              caption="Values you pasted, in order"
              unit="V"
              decimals={1}
              labels={readings.values.map((_, i) => String(i + 1))}
              series={[
                { label: 'Your readings', data: readings.values },
                ...(nominal ? [
                  { label: '+10 %', data: readings.values.map(() => Math.round(nominal * 1.1 * 10) / 10) },
                  { label: '−10 %', data: readings.values.map(() => Math.round(nominal * 0.9 * 10) / 10) },
                ] : []),
              ]}
            />
          </div>
        )}
      </Card>

      <Card>
        <SectionHeading eyebrow="Method" title="Limits used and where they come from" />
        <ul className="grid gap-2 text-xs text-ink-secondary md:grid-cols-2">
          <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>EN 50160 (public LV supply): voltage ±10 % of nominal for 95 % of a week&rsquo;s 10-minute means; frequency 50 Hz ±1 % for 99.5 % of a year, 47–52 Hz always; voltage THD ≤ 8 %; Plt ≤ 1 for 95 % of the week; no limit on sag or swell counts.</li>
          <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>IEEE 519-2022 voltage distortion: ≤ 1 kV bus 5 % individual / 8 % total; 1–69 kV 3 % / 5 %; 69–161 kV 1.5 % / 2.5 %; above 161 kV 1 % / 1.5 %.</li>
          <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>IEEE 519-2022 current distortion (120 V–69 kV): TDD ≤ 5 / 8 / 12 / 15 / 20 % for Isc/IL below 20, 20–50, 50–100, 100–1000 and above 1000. TDD = THD-I × current at the reading ÷ maximum demand current.</li>
          <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Flicker: Pst and Plt are read from a flickermeter built to IEC 61000-4-15; Pst = 1 is its irritability threshold. This tool does not estimate flicker.</li>
        </ul>
      </Card>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          If sags drop your equipment out, size ride-through in the{' '}
          <Link href="/hub/ups-lab" className="text-ink-link">UPS Lab</Link>. When failures keep recurring, record them in{' '}
          <Link href="/hub/diagnostics" className="text-ink-link">Diagnostics</Link>{' '}and read{' '}
          <Link href="/hub/abuse" className="text-ink-link">what shortens equipment life</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/power-quality" />
    </div>
  );
}
