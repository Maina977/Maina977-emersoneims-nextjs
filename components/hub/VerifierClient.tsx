'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import { NumField, TextField, SelectField, FindingList, Readout, MethodList } from '@/components/hub/HubForm';
import { statusPalette } from '@/components/charts/dataviz';
import {
  verify, ASSUMED_DOD, ASSUMED_LIFE_YEARS, CHEMISTRY_LABEL,
  type Appliance, type QuoteLine, type Category, type Chemistry, type BmsAnswer,
} from '@/lib/hub/verifier';
import { PERFORMANCE_RATIO, DISCHARGE_PATH_EFFICIENCY } from '@/lib/solar/sizing';
import { parseNumber, show, kes } from '@/lib/hub/num';

/**
 * Combination Verifier (rewritten 2026-12-06, audit C1–C4 and the Verifier minors).
 *
 * The customer enters their loads and the lines of the quote they were given; the engine in
 * lib/hub/verifier.ts checks whether the combination works (inverter power and surge, battery
 * voltage, BMS, night energy, critical-load backup, PV energy), shows what a right-sized system
 * needs, and costs the quote over the analysis period from the customer's own prices.
 *
 * Withdrawn from the previous version (it stays in git history), with reasons:
 *  - the ~50-item named-brand KES catalogue and the brand pickers: no source or date was held for
 *    any price, risk or authenticity note in it (C4). Price checks now use only the sourced,
 *    dated, indicative market reference rows (lib/hub/marketCheck.ts).
 *  - the "cheaper" and "premium" alternative packages and their 10-year totals: they were built
 *    from that catalogue, so they were invented offers (C4). The Verifier now states required
 *    sizes only; it does not sell or price a substitute.
 *  - kW and kVA summed into one "kVA" and derated twice (C1); battery replacements priced at the
 *    sum of every catalogue battery (C2); "has a BMS" decided by a product id (C3).
 */

type Raw = Record<string, string>;
interface AppRow { id: string; label: string; watts: string; qty: string; hours: string; startMult: string; critical: boolean }
interface LineRow {
  id: string; category: Category; description: string; qty: string; price: string;
  rating: string; ratingUnit: 'kW' | 'kVA'; dcV: string; surgeKw: string; inverterType: NonNullable<QuoteLine['inverterType']>;
  unitV: string; unitAh: string; chemistry: Chemistry; bms: BmsAnswer; lifeYears: string; panelW: string;
}

/**
 * Typical appliance figures to start from: assumptions for illustration, labelled as such on
 * screen. The nameplate watts and the customer's own hours replace them.
 */
const TYPICAL_APPLIANCES: Array<Omit<AppRow, 'id'>> = [
  { label: 'LED lighting (whole house)', watts: '120', qty: '1', hours: '6', startMult: '1', critical: true },
  { label: 'Refrigerator', watts: '150', qty: '1', hours: '24', startMult: '1', critical: true },
  { label: 'Router + fibre terminal', watts: '25', qty: '1', hours: '24', startMult: '1', critical: true },
  { label: 'TV', watts: '120', qty: '1', hours: '5', startMult: '1', critical: false },
  { label: 'Laptop', watts: '60', qty: '1', hours: '8', startMult: '1', critical: false },
  { label: 'CCTV + alarm', watts: '80', qty: '1', hours: '24', startMult: '1', critical: true },
  { label: 'Clothes iron', watts: '1200', qty: '1', hours: '0.3', startMult: '1', critical: false },
  { label: 'Kettle', watts: '2200', qty: '1', hours: '0.2', startMult: '1', critical: false },
  { label: 'Microwave', watts: '1100', qty: '1', hours: '0.3', startMult: '1', critical: false },
  { label: 'Borehole pump (enter nameplate W and start ratio)', watts: '750', qty: '1', hours: '2', startMult: '', critical: true },
];

const CATEGORY_OPTIONS = [
  ['inverter', 'Inverter'], ['battery', 'Battery'], ['panel', 'Solar panel'], ['ups', 'UPS'], ['generator', 'Generator'], ['other', 'Other item'],
] as const;
const CHEM_OPTIONS = (Object.keys(CHEMISTRY_LABEL) as Chemistry[]).map((c) => [c, CHEMISTRY_LABEL[c]] as const);
const BMS_OPTIONS = [['unknown', 'Not stated'], ['integrated', 'Built-in BMS'], ['external', 'Separate BMS'], ['none', 'No BMS']] as const;
const INV_TYPE_OPTIONS = [['unknown', 'Not stated'], ['hybrid', 'Hybrid'], ['off-grid', 'Off-grid'], ['grid-tie', 'Grid-tie']] as const;

let seq = 0;
const nid = (p: string) => `${p}-${++seq}`;

function blankLine(category: Category): LineRow {
  return {
    id: nid('line'), category, description: '', qty: '1', price: '', rating: '', ratingUnit: 'kW', dcV: '', surgeKw: '',
    inverterType: 'unknown', unitV: '', unitAh: '', chemistry: 'lfp', bms: 'unknown', lifeYears: '', panelW: '',
  };
}

function toAppliance(r: AppRow): Appliance {
  return {
    id: r.id, label: r.label, watts: parseNumber(r.watts) ?? 0, qty: parseNumber(r.qty) ?? 0,
    hoursPerDay: parseNumber(r.hours) ?? 0, startMult: parseNumber(r.startMult) ?? 1, critical: r.critical,
  };
}

function toLine(r: LineRow): QuoteLine {
  return {
    id: r.id, category: r.category, description: r.description, qty: parseNumber(r.qty) ?? 0, unitPriceKes: parseNumber(r.price),
    rating: parseNumber(r.rating), ratingUnit: r.ratingUnit, dcV: parseNumber(r.dcV), surgeKw: parseNumber(r.surgeKw), inverterType: r.inverterType,
    unitV: parseNumber(r.unitV), unitAh: parseNumber(r.unitAh), chemistry: r.chemistry, bms: r.bms, lifeYears: parseNumber(r.lifeYears), panelW: parseNumber(r.panelW),
  };
}

const VERDICT = {
  'will-not-work': { key: 'danger' as const, title: 'This combination will not work as quoted', sub: 'At least one problem below must be fixed before you pay.' },
  caveats: { key: 'warning' as const, title: 'Works only if the points below are settled', sub: 'Get the supplier’s written answer to each check.' },
  'no-problems-found': { key: 'success' as const, title: 'No problems found in what you entered', sub: 'This checks the figures entered, not the installation. A site survey and the data sheets still decide.' },
};

export default function VerifierClient() {
  const [apps, setApps] = React.useState<AppRow[]>(() => TYPICAL_APPLIANCES.slice(0, 4).map((a) => ({ ...a, id: nid('app') })));
  const [lines, setLines] = React.useState<LineRow[]>([]);
  const [settings, setSettings] = React.useState<Raw>({ pf: '0.8', psh: '5', night: '50', years: '10', tariff: '', budget: '' });
  const [preset, setPreset] = React.useState('');

  const result = React.useMemo(() => verify(apps.map(toAppliance), lines.map(toLine), {
    pf: parseNumber(settings.pf) ?? 0.8,
    psh: parseNumber(settings.psh) ?? 5,
    nightShare: (parseNumber(settings.night) ?? 50) / 100,
    analysisYears: parseNumber(settings.years) ?? 10,
    tariffKesPerKwh: parseNumber(settings.tariff),
    budgetKes: parseNumber(settings.budget),
  }), [apps, lines, settings]);

  const setApp = (id: string, patch: Partial<AppRow>) => setApps((p) => p.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const setLine = (id: string, patch: Partial<LineRow>) => setLines((p) => p.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const v = VERDICT[result.verdict];
  const vp = statusPalette(v.key);
  const lc = result.lifecycle;
  const hasInput = result.apps.runningW > 0 || lines.length > 0;

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="Your loads"
          caption="Enter each appliance’s nameplate watts, how many, hours a day, and whether it must stay on in a power cut. For motors (pumps, compressors) enter the starting ÷ running ratio from the data sheet; 1 for everything else."
        />
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <SampleBadge label="Typical figures, replace with nameplate values" />
          <select
            aria-label="Add a typical appliance"
            value={preset}
            onChange={(e) => {
              const t = TYPICAL_APPLIANCES.find((a) => a.label === e.target.value);
              if (t) setApps((p) => [...p, { ...t, id: nid('app') }]);
              setPreset('');
            }}
            className="rounded-md border bg-surface-base px-2 py-1.5"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <option value="">+ Add a typical appliance…</option>
            {TYPICAL_APPLIANCES.map((a) => <option key={a.label} value={a.label}>{a.label}</option>)}
          </select>
          <button type="button" className="rounded-md border px-2 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }}
            onClick={() => setApps((p) => [...p, { id: nid('app'), label: '', watts: '', qty: '1', hours: '', startMult: '1', critical: false }])}>
            + Blank row
          </button>
        </div>
        <div className="space-y-2">
          {apps.map((a) => (
            <div key={a.id} className="grid grid-cols-2 items-end gap-2 rounded-md border p-2 md:grid-cols-[2fr_1fr_0.7fr_0.8fr_0.9fr_auto_auto]" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <TextField label="Appliance" value={a.label} onChange={(x) => setApp(a.id, { label: x })} />
              <NumField label="Power" unit="W" value={a.watts} onChange={(x) => setApp(a.id, { watts: x })} />
              <NumField label="Qty" value={a.qty} onChange={(x) => setApp(a.id, { qty: x })} />
              <NumField label="Use" unit="h/day" value={a.hours} onChange={(x) => setApp(a.id, { hours: x })} />
              <NumField label="Start ratio" unit="×" value={a.startMult} onChange={(x) => setApp(a.id, { startMult: x })} hint="1" />
              <label className="flex items-center gap-1 pb-2 text-xs">
                <input type="checkbox" checked={a.critical} onChange={(e) => setApp(a.id, { critical: e.target.checked })} /> Keep on in a cut
              </label>
              <button type="button" className="pb-2 text-xs text-ink-link" onClick={() => setApps((p) => p.filter((x) => x.id !== a.id))}>Remove</button>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Readout label="Running together" value={show(result.apps.runningW / 1000, 2, 'kW')} />
          <Readout label="While largest motor starts" value={show(result.apps.startW / 1000, 2, 'kW')} />
          <Readout label="Critical loads" value={show(result.apps.criticalW / 1000, 2, 'kW')} />
          <Readout label="Daily energy" value={show(result.apps.dailyKwh, 2, 'kWh/day')} />
        </div>
      </Card>

      <Card>
        <SectionHeading
          eyebrow="Step 2"
          title="The quote you were given"
          caption="One line per item, as written on the quote. Enter ratings from the quote or the data sheet. Leave the price blank if the quote does not give one."
        />
        <div className="mb-3 flex flex-wrap gap-2 text-xs">
          {CATEGORY_OPTIONS.map(([c, l]) => (
            <button key={c} type="button" className="rounded-md border px-2 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }} onClick={() => setLines((p) => [...p, blankLine(c)])}>
              + {l}
            </button>
          ))}
        </div>
        {lines.length === 0 ? <p className="text-sm text-ink-muted">No quote lines yet. Add the inverter, batteries, panels and any UPS from your quote.</p> : null}
        <div className="space-y-3">
          {lines.map((l) => (
            <fieldset key={l.id} className="rounded-md border p-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_2fr_0.6fr_1fr_auto]">
                <SelectField label="Item" value={l.category} onChange={(x) => setLine(l.id, { category: x })} options={CATEGORY_OPTIONS} />
                <TextField label="Description on the quote" value={l.description} onChange={(x) => setLine(l.id, { description: x })} />
                <NumField label="Qty" value={l.qty} onChange={(x) => setLine(l.id, { qty: x })} />
                <NumField label="Price each" unit="KES" value={l.price} onChange={(x) => setLine(l.id, { price: x })} />
                <button type="button" className="self-end pb-2 text-xs text-ink-link" onClick={() => setLines((p) => p.filter((x) => x.id !== l.id))}>Remove</button>
              </div>
              {(l.category === 'inverter' || l.category === 'ups') && (
                <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">
                  <NumField label="Continuous rating" value={l.rating} onChange={(x) => setLine(l.id, { rating: x })} />
                  <SelectField label="Rating unit" value={l.ratingUnit} onChange={(x) => setLine(l.id, { ratingUnit: x })} options={[['kW', 'kW'], ['kVA', 'kVA']]} />
                  {l.category === 'inverter' && (
                    <>
                      <NumField label="Battery (DC) voltage" unit="V" value={l.dcV} onChange={(x) => setLine(l.id, { dcV: x })} />
                      <NumField label="Surge rating" unit="kW" value={l.surgeKw} onChange={(x) => setLine(l.id, { surgeKw: x })} hint="data sheet" />
                      <SelectField label="Type" value={l.inverterType} onChange={(x) => setLine(l.id, { inverterType: x })} options={INV_TYPE_OPTIONS} />
                    </>
                  )}
                </div>
              )}
              {l.category === 'battery' && (
                <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">
                  <SelectField label="Chemistry" value={l.chemistry} onChange={(x) => setLine(l.id, { chemistry: x })} options={CHEM_OPTIONS} />
                  <NumField label="Unit voltage" unit="V" value={l.unitV} onChange={(x) => setLine(l.id, { unitV: x })} />
                  <NumField label="Unit capacity" unit="Ah" value={l.unitAh} onChange={(x) => setLine(l.id, { unitAh: x })} />
                  <SelectField label="Battery management" value={l.bms} onChange={(x) => setLine(l.id, { bms: x })} options={BMS_OPTIONS} />
                  <NumField label="Expected life" unit="years" value={l.lifeYears} onChange={(x) => setLine(l.id, { lifeYears: x })} hint={`assumed ${ASSUMED_LIFE_YEARS[l.chemistry]}`} />
                </div>
              )}
              {l.category === 'panel' && (
                <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">
                  <NumField label="Module rating" unit="W" value={l.panelW} onChange={(x) => setLine(l.id, { panelW: x })} />
                </div>
              )}
              {result.prices.filter((p) => p.lineId === l.id).map((p) => (
                <p key={p.check.refId} className="mt-2 text-xs text-ink-muted">{p.check.text}</p>
              ))}
            </fieldset>
          ))}
        </div>
      </Card>

      <Card>
        <SectionHeading eyebrow="Step 3" title="Settings" caption="Defaults are stated assumptions; change any of them." />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
          <NumField label="Power factor for kVA ratings" value={settings.pf} onChange={(x) => setSettings((p) => ({ ...p, pf: x }))} hint="0.8" />
          <NumField label="Peak sun hours" unit="h/day" value={settings.psh} onChange={(x) => setSettings((p) => ({ ...p, psh: x }))} />
          <NumField label="Energy used after dark" unit="%" value={settings.night} onChange={(x) => setSettings((p) => ({ ...p, night: x }))} />
          <NumField label="Analysis period" unit="years" value={settings.years} onChange={(x) => setSettings((p) => ({ ...p, years: x }))} />
          <NumField label="Your grid tariff" unit="KES/kWh" value={settings.tariff} onChange={(x) => setSettings((p) => ({ ...p, tariff: x }))} hint="bill total ÷ kWh" />
          <NumField label="Your budget" unit="KES" value={settings.budget} onChange={(x) => setSettings((p) => ({ ...p, budget: x }))} />
        </div>
      </Card>

      <Card>
        <SectionHeading eyebrow="Result" title="Does the combination work?" />
        {!hasInput ? (
          <p className="text-sm text-ink-secondary">Enter your loads and the quote lines to see the result.</p>
        ) : (
          <>
            <div className="mb-4 rounded-md border p-3" style={{ borderColor: vp.border, background: vp.bg }}>
              <div className="font-semibold" style={{ color: vp.fg }}>{v.title}</div>
              <div className="text-sm text-ink-secondary">{v.sub}</div>
            </div>
            <div className="mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Readout label="Inverter continuous" value={show(result.inverterContW / 1000, 2, 'kW')} note="kVA × your pf" />
              <Readout label="Inverter surge" value={result.inverterSurgeW === null ? '—' : show(result.inverterSurgeW / 1000, 2, 'kW')} />
              <Readout label="UPS continuous" value={show(result.upsContW / 1000, 2, 'kW')} />
              <Readout label="Battery nominal" value={show(result.batteryKwh, 2, 'kWh')} note={`usable ${show(result.usableBatteryKwh, 2, 'kWh')}`} />
              <Readout label="Night-time energy" value={show(result.nightKwh, 2, 'kWh')} />
              <Readout label="Solar array" value={show(result.pvKwp, 2, 'kWp')} note={`≈ ${show(result.pvDailyKwh, 1, 'kWh/day')}`} />
            </div>
            <FindingList items={result.findings} />
          </>
        )}
      </Card>

      {hasInput && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <SectionHeading eyebrow="Right-sized" title="What your loads need" caption="Minimum sizes from your loads. Add design margin and check data sheets; no product or price is suggested." />
            <ul className="space-y-1 text-sm">
              <li>Inverter continuous output: <strong>{show(result.required.inverterKw, 2, 'kW')}</strong> or more</li>
              <li>Inverter surge capability: <strong>{show(result.required.surgeKw, 2, 'kW')}</strong> or more</li>
              <li>Battery (lithium, nominal) for the night share: <strong>{show(result.required.batteryNominalKwh, 2, 'kWh')}</strong></li>
              <li>Solar array for the full daily energy: <strong>{show(result.required.pvKwp, 2, 'kWp')}</strong></li>
            </ul>
          </Card>
          <Card>
            <SectionHeading eyebrow="Cost over time" title={`${lc.years}-year cost of this quote`} caption="From your own prices and tariff only. Not discounted." />
            <ul className="space-y-1 text-sm">
              <li>Quoted total: <strong>{kes(lc.capexKes)}</strong>{result.unpricedLines > 0 ? ` (${result.unpricedLines} line(s) unpriced)` : ''}</li>
              <li>
                Battery replacements in {lc.years} years: <strong>{lc.batteryReplacements}</strong>
                {lc.batteryLifeYears !== null ? ` (life ${lc.batteryLifeYears} years${lc.batteryLifeAssumed ? ', assumed' : ''})` : ''}
                {lc.batteryReplacements > 0 ? <> · cost <strong>{kes(lc.batteryReplacementKes)}</strong></> : null}
              </li>
              <li>Grid energy still bought: <strong>{lc.gridKesPerYear === null ? '—' : `${kes(lc.gridKesPerYear)} a year`}</strong></li>
              <li>Total over {lc.years} years: <strong>{kes(lc.totalKes)}</strong></li>
            </ul>
            {lc.notes.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-ink-muted">{lc.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          </Card>
        </div>
      )}

      <Card>
        <SectionHeading eyebrow="Method" title="How the checks are made" />
        <MethodList lines={[
          'Inverter and UPS continuous power: kW ratings as written; kVA ratings × the power factor you set (default 0.8, an assumption). The rating is already the AC output, so no efficiency is subtracted.',
          'Starting demand: all running loads plus the largest motor’s extra starting power (watts × (start ratio − 1)). Compared with the surge rating you enter from the data sheet.',
          `Battery energy: unit V × Ah × quantity. Usable share by chemistry (assumed): ${(Object.keys(ASSUMED_DOD) as Chemistry[]).map((c) => `${CHEMISTRY_LABEL[c]} ${Math.round(ASSUMED_DOD[c] * 100)} %`).join(', ')}; × ${DISCHARGE_PATH_EFFICIENCY} discharge efficiency. Replace with the data-sheet depth of discharge.`,
          'Battery voltage: units must make whole series strings at the inverter’s DC voltage (within 8 %, so 51.2 V lithium modules suit 48 V inverters).',
          'Battery management: lithium (LFP, NMC) must have a BMS; lead-acid is judged on depth of discharge and life.',
          `Solar energy: kWp × peak sun hours × ${PERFORMANCE_RATIO} performance ratio (assumption).`,
          'Battery replacements: whole replacements needed within the period, ceil(period ÷ life) − 1, each at your quoted battery price. Assumed life unless you enter the maker’s figure: lithium 8 years, lead-acid 3 years. Use the cycle life on the battery data sheet where you have it.',
          'Price notes appear only where an item matches a sourced, dated market reference (panels 550–620 W, LiFePO₄ 48/51.2 V, 5 kW 48 V and 3 kW 24 V hybrid inverters). They are indicative ranges, not a verdict on the supplier.',
        ]} />
        <p className="mt-3 text-xs text-ink-muted">
          Size a system from scratch in the <Link href="/hub/simulator" className="text-ink-link">Smart Sizing Simulator</Link>, check the whole written quote (cables, breakers, scope) in the{' '}
          <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>, or use the battery, inverter, cable and runtime calculators on the{' '}
          <Link href="/hub/solar-ups" className="text-ink-link">Solar &amp; UPS page</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/verifier" />
    </div>
  );
}
