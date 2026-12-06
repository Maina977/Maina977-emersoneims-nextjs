'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading } from '@/components/hub/HubShell';
import { NumField, TextField, SelectField, Readout, MethodList } from '@/components/hub/HubForm';
import { sizeDcBatteryCable, DEVICE_MARGIN, DEFAULT_INVERTER_EFFICIENCY, CUTOFF_V, ARRANGEMENT_LABEL, type CableArrangement } from '@/lib/hub/dcCable';
import { batteryBank, inverterSizing, batteryRuntime, hybridFuelSaving } from '@/lib/hub/calculators';
import { DIESEL_CO2_KG_PER_L, PERFORMANCE_RATIO } from '@/lib/solar/sizing';
import { parseNumber, show, kes } from '@/lib/hub/num';

/**
 * Engineering calculators for the Solar & UPS hub (added 2026-12-06, owner directive): battery bank,
 * inverter with surge, battery-to-inverter DC cable and fuse, battery / UPS runtime with Peukert,
 * and generator + solar fuel saving. The maths is in lib/hub/calculators.ts and lib/hub/dcCable.ts
 * (tested with hand-worked values in tests/regression/hub-tools-2026-12-06). Every default below is
 * an assumption shown in its field; blank or invalid input gives a message, never NaN.
 */

type Raw = Record<string, string>;
const n = (r: Raw, k: string) => parseNumber(r[k]);
const pct = (r: Raw, k: string) => { const v = parseNumber(r[k]); return v === null ? NaN : v / 100; };

function Errors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return <ul className="mt-3 space-y-0.5 text-sm text-ink-secondary">{errors.map((e) => <li key={e}>• {e}</li>)}</ul>;
}

function useRaw(initial: Raw) {
  const [raw, setRaw] = React.useState<Raw>(initial);
  const field = (k: string, label: string, unit?: string, hint?: string) => (
    <NumField key={k} label={label} unit={unit} value={raw[k] ?? ''} hint={hint} onChange={(v) => setRaw((p) => ({ ...p, [k]: v }))} />
  );
  return { raw, setRaw, field };
}

/* ───────────────────────── DC battery cable ───────────────────────── */

export type DcBatteryType = 'lfp' | 'lead-acid' | 'other';
export interface DcCablePreset { inverterKw: string; batteryType: DcBatteryType; inverters: string; oneWayM?: string }

const BATTERY_TYPE_OPTIONS = [
  ['lfp', 'LiFePO₄, 48 V class'],
  ['lead-acid', 'Lead-acid, 48 V (24 cells)'],
  ['other', 'Other: enter the cut-off voltage'],
] as const;

export function DcCableCalculator({ preset, title = 'Battery-to-inverter cable and fuse' }: { preset?: DcCablePreset; title?: string }) {
  const type0: DcBatteryType = preset?.batteryType ?? 'lfp';
  const { raw, setRaw, field } = useRaw({
    inverterKw: preset?.inverterKw ?? '5', batteryType: type0, batteryV: type0 === 'other' ? '' : String(CUTOFF_V[type0].v48),
    inverters: preset?.inverters ?? '1', pairs: '', arrangement: 'bunched',
    eff: String(DEFAULT_INVERTER_EFFICIENCY * 100), oneWayM: preset?.oneWayM ?? '3', drop: '1', surgeKw: '', ambient: '',
  });
  const batteryType = raw.batteryType as DcBatteryType;
  const arrangement = raw.arrangement as CableArrangement;
  const r = sizeDcBatteryCable({
    inverterKw: n(raw, 'inverterKw') ?? NaN, batteryV: n(raw, 'batteryV') ?? NaN, efficiency: pct(raw, 'eff'),
    oneWayM: n(raw, 'oneWayM') ?? NaN, maxDropPct: n(raw, 'drop') ?? NaN, surgeKw: n(raw, 'surgeKw') ?? undefined,
    inverters: n(raw, 'inverters') ?? NaN, ambientC: n(raw, 'ambient') ?? undefined,
    circuits: n(raw, 'pairs') ?? undefined, arrangement,
  });
  return (
    <Card>
      <SectionHeading eyebrow="DC cable" title={title} caption="Per inverter, each with its own cable pair to the battery. The current is worked out at the battery’s low-voltage cut-off (the worst case); the nominal voltage gives a smaller, less safe answer." />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {field('inverterKw', 'Inverter continuous output', 'kW')}
        <SelectField
          label="Battery"
          value={batteryType}
          options={BATTERY_TYPE_OPTIONS}
          onChange={(t) => setRaw((p) => ({ ...p, batteryType: t, batteryV: t === 'other' ? p.batteryV : String(CUTOFF_V[t].v48) }))}
        />
        {field('batteryV', 'Battery voltage at cut-off', 'V', 'inverter’s low-voltage cut-off')}
        {field('inverters', 'Number of inverters')}
        {field('pairs', 'Cable pairs run together', '', `= inverters (${raw.inverters || '1'})`)}
        <SelectField
          label="How they run"
          value={arrangement}
          options={[['bunched', ARRANGEMENT_LABEL.bunched], ['wall', ARRANGEMENT_LABEL.wall]]}
          onChange={(a) => setRaw((p) => ({ ...p, arrangement: a }))}
        />
        {field('eff', 'Inverter efficiency', '%', 'data sheet')}
        {field('oneWayM', 'Cable length, one way', 'm')}
        {field('drop', 'Voltage-drop limit', '%')}
        {field('surgeKw', 'Inverter surge', 'kW', 'data sheet')}
        {field('ambient', 'Ambient temperature', '°C', '40 assumed')}
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        {batteryType === 'other' ? 'Enter the battery voltage at your inverter’s low-voltage cut-off.' : `Pre-filled cut-off: ${CUTOFF_V[batteryType].text}.`}
      </p>
      {r.ok ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Readout label="Design current" value={show(r.designA, 1, 'A')} note={r.totalDesignA !== r.designA ? `${show(r.totalDesignA, 0, 'A')} all inverters` : undefined} />
          <Readout label="Fuse / breaker" value={show(r.deviceA, 0, 'A')} note={`next rating ≥ ${DEVICE_MARGIN} × design current (design margin)`} />
          <Readout label="Copper cable" value={`${r.runs && r.runs > 1 ? `${r.runs} × ` : ''}${show(r.mm2, 0, 'mm²')}`} note={`per pole · Cg ${show(r.cg, 2)} for ${r.groupedCircuits} pair${r.groupedCircuits === 1 ? '' : 's'} · ${show(r.dropPct, 2, '%')} drop`} />
          <Readout label="Surge current" value={r.surgeA === null ? '—' : show(r.surgeA, 0, 'A')} note="choose a device that rides through it" />
        </div>
      ) : <Errors errors={r.errors} />}
      {r.method.length > 0 && <div className="mt-3"><MethodList lines={[...r.method, 'The fuse or breaker must be DC-rated, and its breaking capacity must exceed the battery’s short-circuit current from the battery data sheet. Fit it at the battery end.']} /></div>}
    </Card>
  );
}

/* ───────────────────────── battery bank ───────────────────────── */

export function BatteryBankCalculator() {
  const { raw, field } = useRaw({ daily: '', autonomy: '1', dod: '90', eff: '90', temp: '100', aging: '1', systemV: '51.2', unitV: '12.8', unitAh: '100' });
  const r = batteryBank({
    dailyKwh: n(raw, 'daily') ?? NaN, autonomyDays: n(raw, 'autonomy') ?? NaN, dod: pct(raw, 'dod'), dischargeEff: pct(raw, 'eff'),
    tempFactor: pct(raw, 'temp'), agingFactor: n(raw, 'aging') ?? NaN, systemV: n(raw, 'systemV') ?? NaN, unitV: n(raw, 'unitV') ?? NaN, unitAh: n(raw, 'unitAh') ?? NaN,
  });
  return (
    <Card>
      <SectionHeading eyebrow="Battery bank" title="Battery bank size and layout" caption="Energy the battery must supply (for example the night-time share of the day’s use), and the units you plan to buy. Depth of discharge and the temperature factor come from the battery data sheet." />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {field('daily', 'Energy from the battery per day', 'kWh')}
        {field('autonomy', 'Days of autonomy', 'days')}
        {field('dod', 'Usable depth of discharge', '%', 'LFP ~90, lead-acid ~50')}
        {field('eff', 'Battery-to-load efficiency', '%')}
        {field('temp', 'Capacity at lowest temperature', '% of rated')}
        {field('aging', 'Ageing factor', '×', '1.25 = still enough at 80 %')}
        {field('systemV', 'Bank nominal voltage', 'V', '48 V-class lithium = 51.2')}
        {field('unitV', 'One unit: voltage', 'V')}
        {field('unitAh', 'One unit: capacity', 'Ah')}
      </div>
      {r.errors.length === 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Readout label="Nominal capacity needed" value={show(r.nominalKwh, 2, 'kWh')} note={`${show(r.requiredAh, 0, 'Ah')} at the system voltage`} />
          <Readout label="Layout" value={`${r.series} S × ${r.parallel} P`} note={`${r.units} units`} />
          <Readout label="Installed" value={show(r.installedKwh, 2, 'kWh')} />
          <Readout label="Usable at the load" value={show(r.usableAcKwh, 2, 'kWh')} note="after DoD, efficiency, temperature, ageing" />
        </div>
      ) : <Errors errors={r.errors} />}
      <div className="mt-3"><MethodList lines={[
        'Nominal capacity = energy per day × days ÷ (depth of discharge × efficiency) × ageing factor ÷ temperature factor.',
        'Series units = system voltage ÷ unit voltage (must be whole); parallel strings = capacity needed in Ah ÷ unit Ah, rounded up.',
        'Mixing old and new units, or different makes, in one bank is not covered: use identical units.',
      ]} /></div>
    </Card>
  );
}

/* ───────────────────────── inverter sizing ───────────────────────── */

interface LoadRow { id: number; label: string; watts: string; qty: string; start: string }

export function InverterSizingCalculator() {
  const [loads, setLoads] = React.useState<LoadRow[]>([
    { id: 1, label: 'Lights and sockets', watts: '', qty: '1', start: '1' },
    { id: 2, label: 'Motor load (pump, fridge compressor)', watts: '', qty: '1', start: '' },
  ]);
  const { raw, field } = useRaw({ pf: '0.8', margin: '25', surge: '2' });
  const r = inverterSizing({
    loads: loads.map((l) => ({ label: l.label, watts: parseNumber(l.watts) ?? NaN, qty: parseNumber(l.qty) ?? NaN, startMult: parseNumber(l.start) ?? 1 })),
    loadPf: n(raw, 'pf') ?? NaN, marginPct: n(raw, 'margin') ?? NaN, surgeRatio: n(raw, 'surge') ?? NaN,
  });
  const set = (id: number, p: Partial<LoadRow>) => setLoads((x) => x.map((l) => (l.id === id ? { ...l, ...p } : l)));
  return (
    <Card>
      <SectionHeading eyebrow="Inverter" title="Inverter size with motor starting" caption="Running watts from the nameplate; start ratio = starting ÷ running power from the motor or appliance data sheet (1 for non-motor loads)." />
      <div className="space-y-2">
        {loads.map((l) => (
          <div key={l.id} className="grid grid-cols-2 items-end gap-2 md:grid-cols-[2fr_1fr_0.7fr_0.9fr_auto]">
            <TextField label="Load" value={l.label} onChange={(v) => set(l.id, { label: v })} />
            <NumField label="Running" unit="W" value={l.watts} onChange={(v) => set(l.id, { watts: v })} />
            <NumField label="Qty" value={l.qty} onChange={(v) => set(l.id, { qty: v })} />
            <NumField label="Start ratio" unit="×" value={l.start} onChange={(v) => set(l.id, { start: v })} hint="data sheet" />
            <button type="button" className="pb-2 text-xs text-ink-link" onClick={() => setLoads((x) => x.filter((y) => y.id !== l.id))}>Remove</button>
          </div>
        ))}
        <button type="button" className="rounded-md border px-2 py-1.5 text-xs" style={{ borderColor: 'var(--color-border-subtle)' }}
          onClick={() => setLoads((x) => [...x, { id: Math.max(0, ...x.map((y) => y.id)) + 1, label: '', watts: '', qty: '1', start: '1' }])}>+ Load</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {field('pf', 'Load power factor', '', '0.8')}
        {field('margin', 'Design margin', '%')}
        {field('surge', 'Inverter surge ÷ continuous', '×', 'data sheet')}
      </div>
      {r.errors.length === 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Readout label="Running load" value={show(r.runningW / 1000, 2, 'kW')} />
          <Readout label="While largest motor starts" value={show(r.surgeW / 1000, 2, 'kW')} />
          <Readout label="Inverter needed" value={show(r.recommendedKw, 2, 'kW')} note={`${show(r.requiredKva, 2, 'kVA')} at pf ${raw.pf} · set by ${r.governedBy === 'surge' ? 'motor starting' : 'running load'}`} />
          <Readout label="From surge alone" value={show(r.surgeLimitedKw, 2, 'kW')} note="starting kW ÷ surge ratio" />
        </div>
      ) : <Errors errors={r.errors} />}
      <div className="mt-3"><MethodList lines={[
        'Continuous: running watts × (1 + margin) ÷ 1000 = kW; kVA = kW ÷ load power factor.',
        'Starting: all running loads plus the largest single motor group’s extra starting power (watts × qty × (start ratio − 1)); the inverter must give that for the motor’s start time, so kW ≥ starting kW ÷ the surge ratio on its data sheet.',
      ]} /></div>
    </Card>
  );
}

/* ───────────────────────── runtime ───────────────────────── */

export function RuntimeCalculator() {
  const { raw, field } = useRaw({ load: '', v: '48', ah: '100', hours: '20', k: '1.0', dod: '90', eff: '90' });
  const r = batteryRuntime({
    loadW: n(raw, 'load') ?? NaN, batteryV: n(raw, 'v') ?? NaN, ah: n(raw, 'ah') ?? NaN, ratedHours: n(raw, 'hours') ?? NaN,
    peukert: n(raw, 'k') ?? NaN, dod: pct(raw, 'dod'), efficiency: pct(raw, 'eff'),
  });
  return (
    <Card>
      <SectionHeading eyebrow="Runtime" title="Battery or UPS runtime" caption="For a lead-acid bank enter its Peukert exponent from the data sheet; lithium is close to 1.0. The rated hours are the hours the Ah figure is quoted at (20 for C20)." />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {field('load', 'Load', 'W')}
        {field('v', 'Bank voltage', 'V')}
        {field('ah', 'Bank capacity', 'Ah')}
        {field('hours', 'Rated at', 'h', '20 for C20')}
        {field('k', 'Peukert exponent', '', '1.0 lithium')}
        {field('dod', 'Usable depth of discharge', '%')}
        {field('eff', 'Inverter / UPS efficiency', '%')}
      </div>
      {r.errors.length === 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Readout label="Battery current" value={show(r.batteryCurrentA, 1, 'A')} />
          <Readout label="Runtime, simple" value={show(r.simpleMin, 1, 'min')} note="kWh × DoD × efficiency ÷ load" />
          <Readout label="Runtime with Peukert" value={show(r.peukertMin, 1, 'min')} note="use this one" />
        </div>
      ) : <Errors errors={r.errors} />}
      <div className="mt-3"><MethodList lines={[
        'Battery current I = load ÷ (efficiency × bank voltage).',
        'Peukert: hours to empty = H × (C ÷ (I × H))^k; × depth of discharge. Never shown longer than the simple figure, because below the rated current the law predicts a gain the battery does not give.',
        'Old batteries and cold rooms give less. Test the real runtime at commissioning and every year.',
      ]} /></div>
    </Card>
  );
}

/* ───────────────────────── fuel saving ───────────────────────── */

export function FuelSavingCalculator() {
  const { raw, field } = useRaw({ hours: '', load: '', lph: '', kwp: '', psh: '5', pr: String(PERFORMANCE_RATIO), price: '' });
  const r = hybridFuelSaving({
    genHoursPerDay: n(raw, 'hours') ?? NaN, avgLoadKw: n(raw, 'load') ?? NaN, fuelLph: n(raw, 'lph') ?? NaN,
    pvKwp: n(raw, 'kwp') ?? NaN, psh: n(raw, 'psh') ?? NaN, pr: n(raw, 'pr') ?? NaN, dieselKesPerL: n(raw, 'price'),
  });
  return (
    <Card>
      <SectionHeading eyebrow="Generator + solar" title="Fuel saved by adding solar" caption="Use your own records: hours the generator runs, the average load while it runs, and litres per hour (litres bought ÷ hours run). Peak sun hours for your site are in the SolarGenius site lookup." />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {field('hours', 'Generator run time', 'h/day')}
        {field('load', 'Average load while running', 'kW')}
        {field('lph', 'Fuel use at that load', 'L/h')}
        {field('kwp', 'Solar array', 'kWp')}
        {field('psh', 'Peak sun hours', 'h/day')}
        {field('pr', 'Performance ratio', '', String(PERFORMANCE_RATIO))}
        {field('price', 'Diesel price', 'KES/L', 'today’s pump price')}
      </div>
      {r.errors.length === 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Readout label="Solar share of generator energy" value={show(r.displacedFraction * 100, 0, '%')} note={`${show(r.solarKwhPerDay, 1, 'kWh')} of ${show(r.genKwhPerDay, 1, 'kWh')} a day`} />
          <Readout label="Run hours saved" value={show(r.hoursSavedPerDay, 1, 'h/day')} />
          <Readout label="Diesel saved" value={show(r.litresPerYear, 0, 'L/year')} note={r.kesPerYear === null ? 'enter the diesel price for KES' : `${kes(r.kesPerYear)} a year`} />
          <Readout label="CO₂ avoided" value={show(r.co2KgPerYear / 1000, 1, 't/year')} note={`${DIESEL_CO2_KG_PER_L} kg per litre`} />
        </div>
      ) : <Errors errors={r.errors} />}
      <div className="mt-3"><MethodList lines={[
        `Solar energy = kWp × peak sun hours × performance ratio. Share displaced = solar ÷ generator energy, at most 100 %.`,
        'Hours saved = generator hours × share; litres saved = hours saved × L/h × 365. This assumes the solar energy is used while the generator would otherwise run (daytime running, or a battery that stores it). Generator fuel use is not proportional to load at low load, so measure L/h at your real load.',
        `CO₂ = litres × ${DIESEL_CO2_KG_PER_L} kg/L (diesel combustion factor).`,
      ]} /></div>
    </Card>
  );
}

/** All five calculators, as shown on the Solar & UPS page. */
export default function EngineeringCalculators() {
  return (
    <div className="space-y-6">
      <BatteryBankCalculator />
      <InverterSizingCalculator />
      <DcCableCalculator />
      <RuntimeCalculator />
      <FuelSavingCalculator />
      <p className="text-xs text-ink-muted">
        Guidance from the figures you enter, not a design. For a full system size use the{' '}
        <Link href="/hub/simulator" className="text-ink-link">Smart Sizing Simulator</Link>; to check a quote you were given use the{' '}
        <Link href="/hub/verifier" className="text-ink-link">Combination Verifier</Link> and the{' '}
        <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>.
      </p>
    </div>
  );
}
