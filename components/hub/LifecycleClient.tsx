'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, HubConnectStrip } from '@/components/hub/HubShell';
import { KPICard, LockedChart, statusPalette } from '@/components/charts/dataviz';
import { lifecycle, DEFAULT_PV_DEGRADATION_PCT, type LifecycleInputs } from '@/lib/hub/lifecycle';
import { parseNumber, kes, show } from '@/lib/hub/num';

/**
 * Lifecycle cost calculator (rewritten 2026-12-06, audit M4).
 *
 * Withdrawn from the old version, with reasons:
 *  - prefilled tariff 27 KES/kWh, 7 %/yr escalation, diesel KES 195/L and capital costs credited
 *    to "KPLC schedule", "EPRA 12-month average" and "Pylontech / BYD distributor quotes": no
 *    source was held for any of them. The tariff, fuel price and costs are now the user's own;
 *    without a tariff nothing is computed.
 *  - a hybrid NPV with no battery or inverter replacement and no PV degradation (disclosed only
 *    in the hidden Pro methodology), and a solar share that could exceed 100 % (negative grid
 *    bill). The maths is in lib/hub/lifecycle.ts and its assumptions are listed on screen.
 */

type Key = keyof LifecycleInputs;
type Raw = Record<Key, string>;

const INITIAL: Raw = {
  years: '25', discountPct: '', dailyKwh: '', tariffKesPerKwh: '', tariffEscPct: '0',
  fuelKesPerL: '', fuelEscPct: '0', dieselKwhPerL: '', dieselKw: '', dieselHoursPerDay: '', capexDiesel: '', omDieselPctOfCapex: '',
  capexHybrid: '', omHybridPctOfCapex: '', solarSharePct: '', pvDegradationPctPerYr: String(DEFAULT_PV_DEGRADATION_PCT),
  batteryReplacementKes: '', batteryLifeYears: '', inverterReplacementKes: '', inverterLifeYears: '',
};

const GROUPS: Array<{ title: string; fields: Array<[Key, string, string, string?]> }> = [
  { title: 'Site and money', fields: [
    ['dailyKwh', 'Daily energy use', 'kWh/day', 'from your bills: monthly kWh ÷ 30'],
    ['tariffKesPerKwh', 'Grid tariff', 'KES/kWh', 'bill total ÷ kWh on the bill'],
    ['tariffEscPct', 'Tariff escalation', '%/yr', '0 = flat (assumption)'],
    ['discountPct', 'Discount rate', '%/yr', 'your cost of money'],
    ['years', 'Horizon', 'years', '1–50'],
  ] },
  { title: 'Solar hybrid', fields: [
    ['capexHybrid', 'Capital cost (your quote)', 'KES'],
    ['solarSharePct', 'Share of energy from solar', '%', '0–100, from the design'],
    ['pvDegradationPctPerYr', 'PV degradation', '%/yr', 'module warranty figure'],
    ['omHybridPctOfCapex', 'O&M', '% of capex/yr'],
    ['batteryReplacementKes', 'Battery replacement cost', 'KES', 'quote for one bank'],
    ['batteryLifeYears', 'Battery life', 'years', 'warranty / data sheet'],
    ['inverterReplacementKes', 'Inverter replacement cost', 'KES'],
    ['inverterLifeYears', 'Inverter life', 'years', 'warranty / data sheet'],
  ] },
  { title: 'Grid + diesel (optional)', fields: [
    ['dieselKw', 'Generator average output', 'kW'],
    ['dieselHoursPerDay', 'Run hours', 'h/day'],
    ['dieselKwhPerL', 'Energy per litre', 'kWh/L', 'from your fuel and kWh records'],
    ['fuelKesPerL', 'Diesel price', 'KES/L', 'today’s pump price'],
    ['fuelEscPct', 'Diesel escalation', '%/yr', '0 = flat (assumption)'],
    ['capexDiesel', 'Generator capital cost', 'KES'],
    ['omDieselPctOfCapex', 'Generator O&M', '% of capex/yr'],
  ] },
];

function toInputs(r: Raw): LifecycleInputs {
  const n = (k: Key) => parseNumber(r[k]);
  const z = (k: Key) => n(k) ?? 0;
  return {
    years: n('years') ?? 25, discountPct: z('discountPct'), dailyKwh: n('dailyKwh') ?? NaN,
    tariffKesPerKwh: n('tariffKesPerKwh'), tariffEscPct: z('tariffEscPct'),
    fuelKesPerL: n('fuelKesPerL'), fuelEscPct: z('fuelEscPct'), dieselKwhPerL: n('dieselKwhPerL'),
    dieselKw: z('dieselKw'), dieselHoursPerDay: z('dieselHoursPerDay'), capexDiesel: z('capexDiesel'), omDieselPctOfCapex: z('omDieselPctOfCapex'),
    capexHybrid: z('capexHybrid'), omHybridPctOfCapex: z('omHybridPctOfCapex'), solarSharePct: z('solarSharePct'),
    pvDegradationPctPerYr: n('pvDegradationPctPerYr') ?? DEFAULT_PV_DEGRADATION_PCT,
    batteryReplacementKes: z('batteryReplacementKes'), batteryLifeYears: n('batteryLifeYears'),
    inverterReplacementKes: z('inverterReplacementKes'), inverterLifeYears: n('inverterLifeYears'),
  };
}

export default function LifecycleClient() {
  const [raw, setRaw] = React.useState<Raw>(INITIAL);
  const result = React.useMemo(() => lifecycle(toInputs(raw)), [raw]);

  const options = result.ok ? [
    { name: 'Grid only', npv: result.grid.npvKes },
    ...(result.diesel ? [{ name: 'Grid + diesel', npv: result.diesel.npvKes }] : []),
    { name: 'Solar hybrid', npv: result.hybrid.npvKes },
  ] : [];
  const cheapest = options.length ? options.reduce((a, b) => (b.npv < a.npv ? b : a)) : null;
  const labels = result.ok ? Array.from({ length: result.years + 1 }, (_, i) => `Y${i}`) : [];

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="Your figures"
          caption="All amounts in Kenyan shillings. Nothing is prefilled except the horizon, 0 % escalation and the 0.5 %/yr PV degradation, which are assumptions you can change."
        />
        <div className="grid gap-5 lg:grid-cols-3">
          {GROUPS.map((g) => (
            <fieldset key={g.title} className="min-w-0">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{g.title}</legend>
              <div className="grid gap-2 text-sm">
                {g.fields.map(([k, label, unit, hint]) => (
                  <label key={k} className="grid gap-0.5">
                    <span className="text-xs text-ink-secondary">{label} ({unit})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={raw[k]}
                      placeholder={hint ?? ''}
                      onChange={(e) => setRaw((p) => ({ ...p, [k]: e.target.value }))}
                      className="rounded-md border bg-surface-base px-2 py-1.5 tabular-nums"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Card>

      {!result.ok ? (
        <Card>
          <SectionHeading eyebrow="Needed" title="Enter these to see the comparison" />
          <ul className="space-y-1 text-sm text-ink-secondary">
            {result.errors.map((e) => <li key={e}>• {e}</li>)}
          </ul>
        </Card>
      ) : (
        <>
          <div className={`grid gap-4 ${result.diesel ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {options.map((o) => (
              <KPICard key={o.name} label={`Discounted cost · ${o.name}`} value={Math.round(o.npv / 1000)} unit="KES ’000" status={cheapest?.name === o.name ? 'success' : 'neutral'} decimals={0} caption={`${result.years} years at your discount rate`} />
            ))}
          </div>

          <Card>
            <div className="text-xs uppercase tracking-[0.2em] text-ink-muted">Lowest discounted cost over {result.years} years</div>
            <div className="mt-1 text-2xl font-semibold">{cheapest?.name}</div>
            <div className="mt-2 text-sm text-ink-secondary">
              Hybrid against grid only: payback <strong>{result.hybridPaybackYears !== null ? `${result.hybridPaybackYears} years` : 'not within the horizon (or no capital cost entered)'}</strong>
              {' '}· IRR <strong>{result.hybridIrrPct !== null ? `${show(result.hybridIrrPct, 1)} %` : '—'}</strong>
              {' '}· solar energy {show(result.solarKwhFirstYear, 0)} kWh in year 1, {show(result.solarKwhLastYear, 0)} kWh in year {result.years}.
            </div>
          </Card>

          <Card>
            <SectionHeading eyebrow="Cumulative cost" title={`${result.years}-year cumulative cost (not discounted)`} caption="Lower is better. Steps in the hybrid line are battery or inverter replacements." />
            <LockedChart
              type="line"
              title="Cumulative cost"
              unit="KES"
              decimals={0}
              labels={labels}
              series={[
                { label: 'Grid only', data: result.grid.cumulative.map((x) => Math.round(x)) },
                ...(result.diesel ? [{ label: 'Grid + diesel', data: result.diesel.cumulative.map((x) => Math.round(x)) }] : []),
                { label: 'Solar hybrid', data: result.hybrid.cumulative.map((x) => Math.round(x)) },
              ]}
            />
          </Card>

          <Card>
            <SectionHeading eyebrow="Method" title="What this calculation assumes" />
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-secondary">
              {result.assumptions.map((a) => <li key={a}>{a}</li>)}
              <li>Discounted cost = Σ cost in year y ÷ (1 + rate)<sup>y</sup>. Payback is undiscounted. IRR is the rate at which the hybrid&rsquo;s savings against grid-only repay its capital cost.</li>
              <li>Year-1 costs: grid {kes(result.grid.cash[1])}{result.diesel ? `, grid + diesel ${kes(result.diesel.cash[1])}` : ''}, hybrid {kes(result.hybrid.cash[1])}.</li>
            </ul>
            <div className="mt-3 rounded-md border p-2 text-xs" style={{ borderColor: statusPalette('info').border, background: statusPalette('info').bg }}>
              A planning comparison from your own figures, not a quotation. Ask for a site design and written quotation before committing.
            </div>
          </Card>
        </>
      )}

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Check the quoted system against your loads in the{' '}
          <Link href="/hub/verifier" className="text-ink-link">Combination Verifier</Link>, size the backup in the{' '}
          <Link href="/hub/simulator" className="text-ink-link">Smart Sizing Simulator</Link>, and review the written proposal with the{' '}
          <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/lifecycle" />
    </div>
  );
}
