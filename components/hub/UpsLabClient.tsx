'use client';

/**
 * UPS Lab — interactive cockpit edition (simulated from the user's choices; nothing is measured).
 *
 * Purpose: a live, add-and-see UPS engineering console. The user picks a UPS
 * model, drops in loads, and the cockpit shows in real time:
 *   • input power coming in (mains)
 *   • output power being delivered to the connected loads
 *   • UPS conversion losses, headroom, runtime on battery
 *   • alarms (overload / mismatch / low autonomy / no UPS / no loads)
 *   • status lights, blinkers, alarm beeper (browser-safe AlarmController)
 *   • topology-style "what's powering what" board
 *
 * This file deliberately mirrors the cockpit family used in
 * `/hub/simulator` — same primitives (CockpitFrame, CockpitPanel, StatusLight,
 * DigitalReadout, AlarmController) and the same dark instrument palette.
 *
 * The grading and risk language is neutral; no manufacturer is accused of
 * any wrongdoing. Sample/demo numbers are labelled with SampleBadge.
 */

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import { formatValue } from '@/components/charts/dataviz';
import { CockpitFrame, CockpitPanel, CockpitDivider } from '@/components/hub/cockpit/CockpitPanel';
import { StatusLight, LampBar } from '@/components/hub/cockpit/StatusLight';
import { DigitalReadout } from '@/components/hub/cockpit/DigitalReadout';
import { AlarmController, type AlarmSignal } from '@/components/hub/cockpit/AlarmController';
import { UpsTopologyBoard, type UpsTopologyState } from '@/components/hub/cockpit/UpsTopologyBoard';
import { SimpleUpsBoard } from '@/components/hub/cockpit/SimpleUpsBoard';
import { upsRuntimeMinutes, surgeWatts, UPS_RUNTIME_DOD } from '@/lib/hub/upsMath';
import { parseNumber } from '@/lib/hub/num';

type UpsViewMode = 'simple' | 'engineering';

/* ────────── Catalogue: UPS models ────────── */

type Topology = 'Online double-conversion' | 'Line-interactive' | 'Modular online';

interface UpsModel {
  id: string;
  /** Generic description of the example class. NOT a product (2026-12-06 audit M7). */
  name: string;
  ratingKva: number;
  pf: number; // output power factor: real-power rating = kVA × pf
  efficiency: number; // online efficiency at 50–75 % load (example)
  topology: Topology;
  batteryWh: number; // battery energy at full charge (example value; enter yours with the custom unit)
  transferMs: number; // 0 for online; 4–10 for line-interactive
  note: string;
}

/**
 * 2026-12-06 audit (M7): this list named eight branded models with A–G "grades" that came from no
 * source, and one entry carried a wrong rating (a 1550 VA unit whose data sheet gives 1,100 W was
 * coded as 1,395 W, so a 1,260 W load showed under 85 % instead of a 115 % overload). The entries are
 * now generic EXAMPLE classes, labelled as such on screen; a real unit is entered as "Your UPS"
 * from its own data sheet (VA and W separately), which is what a purchase decision must use.
 */
export const UPS_MODELS: UpsModel[] = [
  { id: 'online-6kva',      name: 'Example online UPS, 6 kVA / 5.4 kW',            ratingKva: 6,    pf: 0.9, efficiency: 0.94, topology: 'Online double-conversion', batteryWh: 1_400, transferMs: 0, note: 'Server rack / small data room' },
  { id: 'online-10kva',     name: 'Example online UPS, 10 kVA / 9 kW',             ratingKva: 10,   pf: 0.9, efficiency: 0.94, topology: 'Online double-conversion', batteryWh: 2_100, transferMs: 0, note: 'Critical IT, small server room' },
  { id: 'modular-20kva',    name: 'Example modular online UPS, 20 kVA / 19 kW',    ratingKva: 20,   pf: 0.95, efficiency: 0.96, topology: 'Modular online',          batteryWh: 4_200, transferMs: 0, note: 'Modular frame — module redundancy possible' },
  { id: 'online-15kva',     name: 'Example online UPS, 15 kVA / 13.5 kW',          ratingKva: 15,   pf: 0.9, efficiency: 0.94, topology: 'Online double-conversion', batteryWh: 3_200, transferMs: 0, note: 'Industrial / commercial' },
  { id: 'online-3kva',      name: 'Example online UPS, 3 kVA / 2.7 kW',            ratingKva: 3,    pf: 0.9, efficiency: 0.92, topology: 'Online double-conversion', batteryWh: 720,   transferMs: 0, note: 'Workstation / network cabinet' },
  { id: 'li-2200va',        name: 'Example line-interactive UPS, 2.2 kVA / 1.98 kW', ratingKva: 2.2, pf: 0.9, efficiency: 0.95, topology: 'Line-interactive',        batteryWh: 480,   transferMs: 6, note: 'Office IT cabinet, light duty' },
  { id: 'li-1500va-pf07',   name: 'Example line-interactive UPS, 1.5 kVA / 1.05 kW', ratingKva: 1.5, pf: 0.7, efficiency: 0.95, topology: 'Line-interactive',        batteryWh: 320,   transferMs: 4, note: 'Desktop; note the W rating is well below the VA' },
  { id: 'li-2000va-pf07',   name: 'Example line-interactive UPS, 2 kVA / 1.4 kW',  ratingKva: 2,    pf: 0.7, efficiency: 0.88, topology: 'Line-interactive',         batteryWh: 240,   transferMs: 8, note: 'Light desktop only' },
];

/** The id of the user's own unit, entered from its data sheet. */
export const CUSTOM_UPS_ID = 'custom';

/** A UPS entered from its data sheet: VA and W are separate ratings (e.g. 1,550 VA / 1,100 W). */
export interface CustomUps {
  ratingVa: number;
  ratingW: number;
  /** 0–1 */
  efficiency: number;
  batteryWh: number;
  topology: Topology;
}

export const DEFAULT_CUSTOM_UPS: CustomUps = { ratingVa: 1550, ratingW: 1100, efficiency: 0.95, batteryWh: 0, topology: 'Line-interactive' };

/** Resolve a row to a model; the custom row is built from the user's data-sheet values, cleaned. */
function resolveModel(id: string, custom: CustomUps | undefined): UpsModel | undefined {
  if (id !== CUSTOM_UPS_ID) return UPS_MODELS.find((m) => m.id === id);
  if (!custom) return undefined;
  const fin = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);
  const va = fin(custom.ratingVa);
  const w = Math.min(fin(custom.ratingW), va || Infinity);
  if (!(va > 0) || !(w > 0)) return undefined;
  const eff = Number.isFinite(custom.efficiency) && custom.efficiency > 0 && custom.efficiency <= 1 ? custom.efficiency : 0.9;
  return { id: CUSTOM_UPS_ID, name: 'Your UPS (data sheet)', ratingKva: va / 1000, pf: w / va, efficiency: eff, topology: custom.topology, batteryWh: fin(custom.batteryWh), transferMs: custom.topology === 'Line-interactive' ? 4 : 0, note: 'Entered from the data sheet' };
}

/* ────────── Catalogue: Loads (add-and-see) ────────── */

type LoadKind =
  | 'computer' | 'server' | 'switch' | 'monitor'
  | 'fridge' | 'tv' | 'led-bulb' | 'cooker'
  | 'washing-machine' | 'heater' | 'air-conditioner' | 'pump';

interface LoadType {
  id: LoadKind;
  label: string;
  category: 'IT' | 'Appliance' | 'Motor' | 'Heat' | 'Lighting';
  watts: number;       // continuous draw
  startMult: number;   // surge multiplier (motors)
  pf: number;          // load PF
  upsAdvised: boolean; // is putting this on a UPS sensible?
  emoji: string;
}

const LOAD_TYPES: LoadType[] = [
  { id: 'computer',        label: 'Computer (desktop)', category: 'IT',        watts: 250,   startMult: 1.2, pf: 0.95, upsAdvised: true,  emoji: '🖥️' },
  { id: 'server',          label: 'Rack server',         category: 'IT',        watts: 600,   startMult: 1.3, pf: 0.95, upsAdvised: true,  emoji: '🗄️' },
  { id: 'switch',          label: 'Network switch',      category: 'IT',        watts: 60,    startMult: 1.1, pf: 0.95, upsAdvised: true,  emoji: '🌐' },
  { id: 'monitor',         label: 'Monitor 27"',         category: 'IT',        watts: 45,    startMult: 1.1, pf: 0.95, upsAdvised: true,  emoji: '🖼️' },
  { id: 'fridge',          label: 'Fridge / freezer',    category: 'Appliance', watts: 200,   startMult: 4.0, pf: 0.75, upsAdvised: true,  emoji: '🧊' },
  { id: 'tv',              label: 'TV (LED)',            category: 'Appliance', watts: 110,   startMult: 1.1, pf: 0.9,  upsAdvised: true,  emoji: '📺' },
  { id: 'led-bulb',        label: 'LED bulb',            category: 'Lighting',  watts: 9,     startMult: 1.0, pf: 0.9,  upsAdvised: true,  emoji: '💡' },
  { id: 'cooker',          label: 'Electric cooker',     category: 'Heat',      watts: 2_400, startMult: 1.0, pf: 1.0,  upsAdvised: false, emoji: '🍳' },
  { id: 'washing-machine', label: 'Washing machine',     category: 'Motor',     watts: 800,   startMult: 3.5, pf: 0.7,  upsAdvised: false, emoji: '🧺' },
  { id: 'heater',          label: 'Room heater',         category: 'Heat',      watts: 2_000, startMult: 1.0, pf: 1.0,  upsAdvised: false, emoji: '🔥' },
  { id: 'air-conditioner', label: 'Air conditioner 1.5HP',category: 'Motor',    watts: 1_500, startMult: 4.0, pf: 0.85, upsAdvised: false, emoji: '❄️' },
  { id: 'pump',            label: 'Borehole pump 1HP',   category: 'Motor',     watts: 750,   startMult: 4.0, pf: 0.85, upsAdvised: false, emoji: '⛽' },
];

/* ────────── State + math ────────── */

/**
 * Short-term surge the Lab allows above the rated W: 105 %. An ASSUMPTION
 * (the catalogue holds no manufacturer overload curve), stated on screen.
 */
export const UPS_SURGE_ALLOWANCE = 1.05;

/**
 * What the overload check covers, shown on screen (review 2026-11-26): the
 * catalogue gives rating, output pf and efficiency only, so the manufacturer's
 * overload-versus-time curve, ambient and altitude derating are NOT checked
 * and must be confirmed on the model's datasheet. No compliance is assumed.
 */
/**
 * What the Lab may say when nothing trips (review 2026-11-26, N1): it checks
 * kW, kVA and surge only, so a clear result is NOT a green "All systems
 * nominal"; the datasheet items in UPS_LIMITS_NOTE are not verified.
 */
export const UPS_CLEAR_TEXT = 'Within the checked limits (kW, kVA, surge); datasheet items not verified';

export const UPS_LIMITS_NOTE =
  'Checked: continuous load ≤ 100 % of rated kW and of rated kVA (exactly 100 % passes, above faults), and the starting surge ≤ 105 % of rated kW (an assumed short-term allowance). ' +
  'Not in this catalogue, so NOT checked: the manufacturer’s overload-versus-time curve, ambient-temperature and altitude derating. Confirm those on the model’s datasheet before relying on a pass.';

interface UpsRow { modelId: string; qty: number }
interface LoadRow { kind: LoadKind; qty: number }

export interface Composition {
  ups: UpsRow[];
  loads: LoadRow[];
  mainsPresent: boolean;
  /** The user's own unit (row modelId CUSTOM_UPS_ID), from its data sheet. */
  custom?: CustomUps;
}

const DEFAULT_COMPOSITION: Composition = {
  ups: [{ modelId: 'online-6kva', qty: 1 }],
  loads: [
    { kind: 'server', qty: 2 },
    { kind: 'switch', qty: 2 },
    { kind: 'monitor', qty: 2 },
  ],
  mainsPresent: true,
  custom: DEFAULT_CUSTOM_UPS,
};

interface LiveResult {
  upsCapacityW: number;     // sum of model.kVA × pf × 1000
  upsBatteryWh: number;     // sum of model.batteryWh
  upsAvgEff: number;
  /** Quantity-weighted output power factor of the UPS units. */
  upsAvgPf: number;
  loadContinuousW: number;
  loadStartingW: number;
  /** Surge if every load group started at the same instant (cold start / return from bypass). */
  loadSimultaneousStartW: number;
  /** Apparent power of the loads, Σ W ÷ load pf. */
  loadVa: number;
  /** Σ UPS kVA rating × 1000. */
  upsCapacityVa: number;
  /** Which limit tripped, when overloaded. */
  overloadReasons: string[];
  loadAdvisedW: number;     // load actually appropriate for UPS
  inputW: number;           // mains input the UPS pulls (load + losses) when mains present
  outputW: number;          // delivered to load
  headroomPct: number;      // (capacity - load) / capacity
  runtimeMin: number;       // battery runtime in minutes
  isOverloaded: boolean;
  isMismatched: boolean;    // motor/heat loads on UPS
  hasNoUps: boolean;
  hasNoLoad: boolean;
  signals: AlarmSignal[];
  topology: Topology[];
}

export function compute(c: Composition): LiveResult {
  const ups = c.ups
    .map((r) => ({ row: { ...r, qty: Number.isFinite(r.qty) ? Math.max(0, Math.floor(r.qty)) : 0 }, model: resolveModel(r.modelId, c.custom) as UpsModel }))
    .filter((x) => x.model && x.row.qty > 0);
  const loads = c.loads.map((r) => ({ row: r, type: LOAD_TYPES.find((t) => t.id === r.kind)! })).filter((x) => x.type);

  const upsCapacityW = ups.reduce((a, x) => a + x.model.ratingKva * 1000 * x.model.pf * x.row.qty, 0);
  const upsBatteryWh = ups.reduce((a, x) => a + x.model.batteryWh * x.row.qty, 0);
  const upsAvgEff = ups.length === 0
    ? 0.94
    : ups.reduce((a, x) => a + x.model.efficiency * x.row.qty, 0) / Math.max(1, ups.reduce((a, x) => a + x.row.qty, 0));

  const upsQty = ups.reduce((a, x) => a + x.row.qty, 0);
  const upsAvgPf = upsQty === 0 ? 0 : ups.reduce((a, x) => a + x.model.pf * x.row.qty, 0) / upsQty;

  const loadContinuousW = loads.reduce((a, x) => a + x.type.watts * x.row.qty, 0);
  // Everything running plus the largest group's inrush (audit 2026-11-26: the
  // running loads were left out of the surge, so an overload went unflagged).
  const loadStartingW = surgeWatts(loads.map((x) => ({ watts: x.type.watts, qty: x.row.qty, startMult: x.type.startMult })));
  const loadAdvisedW = loads
    .filter((x) => x.type.upsAdvised)
    .reduce((a, x) => a + x.type.watts * x.row.qty, 0);

  const loadSimultaneousStartW = loads.reduce((a, x) => a + x.type.watts * x.row.qty * Math.max(1, x.type.startMult), 0);
  const upsCapacityVa = ups.reduce((a, x) => a + x.model.ratingKva * 1000 * x.row.qty, 0);
  const loadVa = loads.reduce((a, x) => a + (x.type.watts * x.row.qty) / Math.max(0.1, x.type.pf), 0);
  // A UPS has two continuous limits, kW and kVA, and a short surge allowance
  // (here 105 %). Review 2026-11-26 (R1, R2): only the surge was checked, so
  // 100-105 % continuous W gave a warning, and the kVA limit was never
  // checked (Vertiv APM 20 kVA with pf 0.9 loads reached 111 % VA unflagged).
  // Exactly 100 % of a rating is at the limit and passes; anything above faults.
  const overloadReasons: string[] = [];
  if (upsCapacityW > 0 && loadStartingW > upsCapacityW * UPS_SURGE_ALLOWANCE) overloadReasons.push(`surge ${formatValue(loadStartingW / 1000, { unit: 'kW', decimals: 2 })} > 105 % of ${formatValue(upsCapacityW / 1000, { unit: 'kW', decimals: 2 })}`);
  if (upsCapacityW > 0 && loadContinuousW > upsCapacityW) overloadReasons.push(`continuous ${formatValue(loadContinuousW / 1000, { unit: 'kW', decimals: 2 })} > rated ${formatValue(upsCapacityW / 1000, { unit: 'kW', decimals: 2 })}`);
  if (upsCapacityVa > 0 && loadVa > upsCapacityVa) overloadReasons.push(`apparent power ${formatValue(loadVa / 1000, { unit: 'kVA', decimals: 2 })} > rated ${formatValue(upsCapacityVa / 1000, { unit: 'kVA', decimals: 2 })}`);
  const isOverloaded = overloadReasons.length > 0;
  const hasNoUps = ups.length === 0 || upsCapacityW === 0;
  const hasNoLoad = loads.length === 0 || loadContinuousW === 0;

  const motorOrHeatOnUps = loads.some((x) => !x.type.upsAdvised && x.row.qty > 0);

  const outputW = c.mainsPresent || upsBatteryWh > 0 ? Math.min(loadContinuousW, upsCapacityW || loadContinuousW) : 0;
  const inputW = c.mainsPresent ? outputW / Math.max(0.5, upsAvgEff) : 0;

  const headroomPct = upsCapacityW > 0 ? Math.max(-100, ((upsCapacityW - loadContinuousW) / upsCapacityW) * 100) : 0;

  // Battery runtime — usable energy at avg efficiency, 90 % DoD, sample heuristic.
  const runtimeMin = upsRuntimeMinutes(upsBatteryWh, loadContinuousW, upsAvgEff, UPS_RUNTIME_DOD);

  const signals: AlarmSignal[] = [];
  if (hasNoUps && !hasNoLoad) signals.push({ id: 'no-ups',   severity: 'fault', label: 'No UPS in the system',          detail: 'Add a UPS to support the connected loads.' });
  if (isOverloaded)            signals.push({ id: 'overload', severity: 'fault', label: 'UPS overload', detail: `${overloadReasons.join('; ')}.` });
  // High load on EITHER rating, kW or kVA (review 2026-11-26, N3: kW only).
  if (!isOverloaded && ((upsCapacityW > 0 && loadContinuousW > upsCapacityW * 0.85) || (upsCapacityVa > 0 && loadVa > upsCapacityVa * 0.85))) signals.push({ id: 'high-load', severity: 'warn', label: 'Continuous load > 85 % of the UPS kW or kVA rating', detail: `${formatValue(loadContinuousW / 1000, { unit: 'kW', decimals: 2 })} of ${formatValue(upsCapacityW / 1000, { unit: 'kW', decimals: 2 })}; ${formatValue(loadVa / 1000, { unit: 'kVA', decimals: 2 })} of ${formatValue(upsCapacityVa / 1000, { unit: 'kVA', decimals: 2 })}. Reduces battery life and runtime margin.` });
  // The surge model staggers starts; a cold start or a return from bypass can
  // start everything at once (review 2026-11-26, N2: shown but not checked).
  if (!isOverloaded && upsCapacityW > 0 && loadSimultaneousStartW > upsCapacityW * UPS_SURGE_ALLOWANCE) signals.push({ id: 'simultaneous-start', severity: 'warn', label: 'All-at-once start exceeds the surge allowance', detail: `If every load starts together (cold start, return from bypass) the surge is ${formatValue(loadSimultaneousStartW / 1000, { unit: 'kW', decimals: 2 })} > 105 % of ${formatValue(upsCapacityW / 1000, { unit: 'kW', decimals: 2 })}: stagger the starts or add capacity.` });
  if (motorOrHeatOnUps)        signals.push({ id: 'mismatch', severity: 'warn',  label: 'Motor / heating load on UPS',   detail: 'Motors and resistive heaters are not advised on UPS — move to mains/genset and keep UPS for IT/critical only.' });
  if (!hasNoUps && upsBatteryWh > 0 && loadContinuousW > 0 && runtimeMin < 5) signals.push({ id: 'short-runtime', severity: 'warn', label: 'Battery runtime < 5 min', detail: 'Increase UPS rating, add EBM modules or extend battery autonomy.' });
  if (!c.mainsPresent && upsBatteryWh === 0) signals.push({ id: 'no-power', severity: 'fault', label: 'Mains down and no battery available', detail: 'Output is zero — the system cannot support the load.' });

  const topology = Array.from(new Set(ups.map((x) => x.model.topology)));
  return {
    upsCapacityW, upsBatteryWh, upsAvgEff, upsAvgPf,
    loadContinuousW, loadStartingW, loadAdvisedW, loadSimultaneousStartW, loadVa, upsCapacityVa, overloadReasons,
    inputW, outputW, headroomPct, runtimeMin,
    isOverloaded, isMismatched: motorOrHeatOnUps, hasNoUps, hasNoLoad,
    signals, topology,
  };
}

/*
 * 2026-12-06 audit (M7): a ±2 % "shimmer" moved the input, load and output readouts every 1.5 s so
 * the cockpit "felt alive", under a "Live" label. Nothing here is measured; the readouts now show
 * exactly the computed values, and the wording says "simulated".
 */

/* ────────── UI ────────── */

export default function UpsLabClient() {
  const [comp, setComp] = React.useState<Composition>(DEFAULT_COMPOSITION);
  const result = React.useMemo(() => compute(comp), [comp]);
  /** Same simple/engineering toggle as the solar simulator — both views
   *  read the same composition state so the picture stays coherent. */
  const [viewMode, setViewMode] = React.useState<UpsViewMode>('engineering');

  function setUpsQty(modelId: string, qty: number) {
    setComp((c) => {
      const exists = c.ups.find((r) => r.modelId === modelId);
      if (qty <= 0) return { ...c, ups: c.ups.filter((r) => r.modelId !== modelId) };
      if (exists) return { ...c, ups: c.ups.map((r) => (r.modelId === modelId ? { ...r, qty } : r)) };
      return { ...c, ups: [...c.ups, { modelId, qty }] };
    });
  }

  function setLoadQty(kind: LoadKind, qty: number) {
    setComp((c) => {
      const exists = c.loads.find((r) => r.kind === kind);
      if (qty <= 0) return { ...c, loads: c.loads.filter((r) => r.kind !== kind) };
      if (exists) return { ...c, loads: c.loads.map((r) => (r.kind === kind ? { ...r, qty } : r)) };
      return { ...c, loads: [...c.loads, { kind, qty }] };
    });
  }

  // 'info', never a green 'ok': only kW, kVA and surge are checked (N1).
  const overallLamp: 'info' | 'warn' | 'fault' =
    result.signals.some((s) => s.severity === 'fault') ? 'fault'
    : result.signals.length > 0 ? 'warn' : 'info';

  return (
    <div className="space-y-6">
      {/* ───── Live cockpit ───── */}
      <CockpitFrame className="p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--cockpit-ink-muted)' }}>
              UPS cockpit · simulated from the units and loads you pick
            </div>
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight" style={{ color: 'var(--cockpit-ink)' }}>
              Mains → UPS → Connected loads
            </h2>
          </div>
          <LampBar
            items={[
              { state: comp.mainsPresent ? 'info' : 'off', label: 'Mains' },
              { state: result.hasNoUps ? 'off' : 'ok', label: 'UPS' },
              { state: result.hasNoLoad ? 'off' : 'ok', label: 'Load' },
              { state: overallLamp, label: 'System' },
            ]}
          />
        </div>

        {/* Instrument cluster: input / through / output */}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <DigitalReadout
            label="Input from mains"
            value={result.inputW / 1000}
            unit="kW"
            decimals={2}
            status={comp.mainsPresent ? 'info' : 'fault'}
            caption={comp.mainsPresent ? 'Simulated · drawing from utility' : 'Simulated mains failure · running on battery'}
            size="lg"
          />
          <DigitalReadout
            label="UPS capacity"
            value={result.upsCapacityW / 1000}
            unit="kW"
            decimals={2}
            status={result.hasNoUps ? 'fault' : 'ok'}
            caption={`Σ rating · pf ${result.upsAvgPf.toFixed(2)} eff ${(result.upsAvgEff*100).toFixed(0)} %`}
            size="lg"
          />
          <DigitalReadout
            label="Load demand"
            value={result.loadContinuousW / 1000}
            unit="kW"
            decimals={2}
            status={result.isOverloaded ? 'fault' : (result.headroomPct < 15 ? 'warn' : 'ok')}
            caption={`Surge ${(result.loadStartingW/1000).toFixed(2)} kW, assuming load groups start one at a time; all at once: ${(result.loadSimultaneousStartW/1000).toFixed(2)} kW · ${(result.loadVa/1000).toFixed(2)} kVA`}
            size="lg"
          />
          <DigitalReadout
            label="Output to loads"
            value={result.outputW / 1000}
            unit="kW"
            decimals={2}
            status={result.outputW === 0 ? 'fault' : 'ok'}
            caption={`Headroom ${result.headroomPct.toFixed(0)} % · runtime ${Number.isFinite(result.runtimeMin) ? result.runtimeMin.toFixed(1) + ' min' : '—'}`}
            size="lg"
          />
        </div>

        <CockpitDivider />

        {/* Live one-line schematic — dynamic SVG that reflects mains/battery,
            UPS count, capacity, load, and overload state in real time. */}
        <CockpitPanel
          eyebrow="System schematic"
          title="One-line diagram (simulated)"
          right={
            <div className="flex items-center gap-2">
              <UpsViewModeToggle value={viewMode} onChange={setViewMode} />
              <SampleBadge />
            </div>
          }
        >
          {viewMode === 'simple' ? (
            <SimpleUpsBoard
              state={(() => {
                const s = toUpsTopologyState(comp, result);
                return {
                  mainsPresent: s.mainsPresent,
                  upsCount: s.upsCount,
                  upsCapacityKw: s.upsCapacityKw,
                  loadKw: s.loadKw,
                  inputKw: s.inputKw,
                  outputKw: s.outputKw,
                  batteryKwh: s.batteryKwh,
                  runtimeMin: s.runtimeMin,
                  overloaded: s.overloaded,
                  highLoad: s.highLoad,
                  topologyLabel: s.topologyLabel,
                };
              })()}
            />
          ) : (
            <UpsTopologyBoard state={toUpsTopologyState(comp, result)} />
          )}
          <p className="mt-2 text-xs" style={{ color: 'var(--cockpit-ink-muted)' }}>
            Mains, rectifier, DC bus, battery branch, inverter, static bypass and output bus update as you add UPS units, change loads, or drop the mains.
            Annotations show the computed kW on the input/output traces and remaining battery runtime when running on battery.
          </p>
        </CockpitPanel>

        <CockpitDivider />

        {/* Power-flow board */}
        <PowerFlowBoard comp={comp} result={result} />

        <CockpitDivider />

        {/* Alarms + status lights */}
        <div className="grid gap-3 md:grid-cols-[1.1fr_1fr]">
          <CockpitPanel eyebrow="Annunciator" title="Alarms (computed)" right={<SampleBadge />}>
            <AlarmController signals={result.signals} clearState="info" clearDescription={UPS_CLEAR_TEXT} />
            <ul className="mt-3 space-y-1.5">
              {result.signals.length === 0 && (
                <li className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--cockpit-ink-muted)' }}>
                  <StatusLight state="info" label={UPS_CLEAR_TEXT} />
                </li>
              )}
              {result.signals.map((s) => (
                <li key={s.id} className="rounded-md border px-3 py-2" style={{ borderColor: 'var(--cockpit-rail)' }}>
                  <div className="flex items-center gap-2">
                    <StatusLight state={s.severity === 'fault' ? 'fault' : 'warn'} label={s.label} pulse />
                  </div>
                  {s.detail ? <div className="mt-1 text-xs" style={{ color: 'var(--cockpit-ink-muted)' }}>{s.detail}</div> : null}
                </li>
              ))}
            </ul>
          </CockpitPanel>

          <CockpitPanel eyebrow="Mode" title="Source of supply">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setComp((c) => ({ ...c, mainsPresent: !c.mainsPresent }))}
                className="flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm transition-all"
                style={{
                  borderColor: comp.mainsPresent ? 'var(--lamp-info)' : 'var(--cockpit-rail)',
                  background: comp.mainsPresent ? 'rgba(76,210,238,0.08)' : 'var(--cockpit-panel-raised)',
                  color: 'var(--cockpit-ink)',
                }}
              >
                <span className="flex items-center gap-2">
                  <StatusLight state={comp.mainsPresent ? 'info' : 'off'} label={comp.mainsPresent ? 'Mains live' : 'Mains down — simulate'} />
                </span>
                <span className="text-xs" style={{ color: 'var(--cockpit-ink-muted)' }}>{comp.mainsPresent ? 'click to drop' : 'click to restore'}</span>
              </button>
              <div className="rounded-md border p-2 text-xs" style={{ borderColor: 'var(--cockpit-rail)', color: 'var(--cockpit-ink-muted)' }}>
                Drop the mains to see how runtime, alarms and output respond. The UPS keeps delivering output from its battery for as long as autonomy allows.
              </div>
              <div className="rounded-md border p-2 text-xs" style={{ borderColor: 'var(--cockpit-rail)', color: 'var(--cockpit-ink-muted)' }} data-testid="ups-limits-note">
                {UPS_LIMITS_NOTE}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {/* Energy, not autonomy: autonomy is the runtime beside it (audit 2026-11-26). */}
                <DigitalReadout label="Battery energy" value={result.upsBatteryWh / 1000} unit="kWh" decimals={2} status="info" />
                <DigitalReadout
                  label="Runtime @ load"
                  value={Number.isFinite(result.runtimeMin) ? result.runtimeMin : null}
                  unit="min"
                  decimals={1}
                  status={result.runtimeMin < 5 ? 'warn' : 'ok'}
                  caption={`Assumed: battery Wh × ${Math.round(UPS_RUNTIME_DOD * 100)} % usable × UPS efficiency ÷ load; real runtime at high load is shorter.`}
                />
              </div>
              <div className="rounded-md border px-2 py-1.5 text-xs" style={{ borderColor: 'var(--cockpit-rail)', color: 'var(--cockpit-ink-muted)' }}>
                Topology in cluster: {result.topology.length === 0 ? '—' : result.topology.join(' · ')}
              </div>
            </div>
          </CockpitPanel>
        </div>
      </CockpitFrame>

      {/* ───── Composition workspace ───── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card tone="panel">
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading eyebrow="Step 1" title="Pick UPS units" caption="Enter your own UPS from its data sheet, or stack the example classes. Capacity, efficiency and runtime are recomputed as you change anything." />
            <SampleBadge />
          </div>
          <UpsPicker comp={comp} onSet={setUpsQty} onCustom={(custom) => setComp((c) => ({ ...c, custom }))} />
        </Card>

        <Card tone="panel">
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading eyebrow="Step 2" title="Add loads" caption="Tap to add. The cockpit shows continuous draw, surge, headroom and any mismatch (e.g. cooker on UPS)." />
            <SampleBadge />
          </div>
          <LoadPicker comp={comp} onSet={setLoadQty} />
        </Card>
      </div>

      {/* ───── Connected workflow ───── */}
      <Card tone="panel">
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Take the UPS configuration into the{' '}
          <Link href="/hub/simulator" className="text-ink-link">Smart Sizing Simulator</Link> for a full system view, audit pricing through{' '}
          <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>, walk the install in{' '}
          <Link href="/hub/installation" className="text-ink-link">Installation Visualizer</Link>, and validate with{' '}
          <Link href="/hub/diagnostics" className="text-ink-link">Diagnostics</Link>,{' '}
          <Link href="/hub/maintenance" className="text-ink-link">Maintenance Planner</Link> and{' '}
          <Link href="/hub/power-quality" className="text-ink-link">Power Quality</Link>. Cross-check models in{' '}
          <Link href="/hub/product-intelligence" className="text-ink-link">Product Intelligence</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/ups-lab" />
    </div>
  );
}

/* ────────── Topology bridge ────────── */

function toUpsTopologyState(c: Composition, r: LiveResult): UpsTopologyState {
  const upsCount = c.ups.reduce((a, u) => a + u.qty, 0);
  return {
    mainsPresent: c.mainsPresent,
    upsCount,
    upsCapacityKw: r.upsCapacityW / 1000,
    loadKw: r.loadContinuousW / 1000,
    inputKw: r.inputW / 1000,
    outputKw: r.outputW / 1000,
    batteryKwh: r.upsBatteryWh / 1000,
    runtimeMin: r.runtimeMin,
    overloaded: r.isOverloaded,
    highLoad: r.upsCapacityW > 0 && r.loadContinuousW > r.upsCapacityW * 0.85,
    topologyLabel: r.topology[0],
  };
}

/* ────────── Sub-components ────────── */

function PowerFlowBoard({ comp, result }: { comp: Composition; result: LiveResult }) {
  const flowing = comp.mainsPresent ? 'mains' : 'battery';
  const tile = (label: string, sub: string, lamp: 'ok'|'warn'|'fault'|'info'|'off', emphasis = false) => (
    <div
      className="relative flex min-w-0 flex-col items-stretch gap-1.5 rounded-md border px-3 py-2"
      style={{
        borderColor: 'var(--cockpit-rail)',
        background: emphasis ? 'rgba(0,113,227,0.08)' : 'var(--cockpit-panel-raised)',
        boxShadow: emphasis ? 'inset 0 0 0 1px rgba(76,210,238,0.25)' : undefined,
      }}
    >
      <StatusLight state={lamp} label={label} pulse={lamp !== 'off' && lamp !== 'ok'} />
      <div className="text-[10px]" style={{ color: 'var(--cockpit-ink-muted)' }}>{sub}</div>
    </div>
  );
  const arrow = (active: boolean) => (
    <div
      aria-hidden
      className={`hidden h-px flex-1 self-center md:block ${active ? 'cockpit-flow-line' : ''}`}
      style={{
        background: active
          ? 'linear-gradient(90deg, rgba(76,210,238,0.05), rgba(76,210,238,0.85), rgba(76,210,238,0.05))'
          : 'rgba(140,170,220,0.2)',
      }}
    />
  );

  return (
    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_24px_minmax(0,1fr)_24px_minmax(0,1fr)_24px_minmax(0,1fr)]">
      {tile('⚡ Mains input', `${(result.inputW/1000).toFixed(2)} kW`, comp.mainsPresent ? 'info' : 'fault')}
      {arrow(comp.mainsPresent)}
      {tile('🔋 UPS battery', `${(result.upsBatteryWh/1000).toFixed(2)} kWh stored`, result.upsBatteryWh > 0 ? (flowing === 'battery' ? 'info' : 'ok') : 'off')}
      {arrow(!result.hasNoUps)}
      {tile('🔌 UPS output', `${(result.outputW/1000).toFixed(2)} kW · ${result.headroomPct.toFixed(0)} % headroom`, result.isOverloaded ? 'fault' : result.hasNoUps ? 'off' : 'ok', true)}
      {arrow(!result.hasNoLoad && !result.isOverloaded)}
      {tile('🖥️ Connected loads', `${(result.loadContinuousW/1000).toFixed(2)} kW continuous`, result.hasNoLoad ? 'off' : result.isMismatched ? 'warn' : 'ok')}
    </div>
  );
}

function UpsPicker({ comp, onSet, onCustom }: { comp: Composition; onSet: (id: string, qty: number) => void; onCustom: (c: CustomUps) => void }) {
  const custom = comp.custom ?? DEFAULT_CUSTOM_UPS;
  const customQty = comp.ups.find((r) => r.modelId === CUSTOM_UPS_ID)?.qty ?? 0;
  const num = (v: string) => { const n = parseNumber(v); return n == null ? 0 : n; };
  const customValid = resolveModel(CUSTOM_UPS_ID, custom) !== undefined;
  return (
    <div className="space-y-2">
      <div className="rounded-md border p-2.5" style={{ borderColor: customQty > 0 ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)' }} data-testid="custom-ups">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold tracking-tight">Your UPS (from its data sheet)</div>
          <Stepper qty={customQty} onChange={(v) => onSet(CUSTOM_UPS_ID, v)} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs md:grid-cols-5">
          <label className="grid gap-0.5"><span className="text-ink-muted">Rating, VA</span>
            <input aria-label="Your UPS rating in VA" type="number" min={0} value={custom.ratingVa} onChange={(e) => onCustom({ ...custom, ratingVa: num(e.target.value) })} className="rounded border px-1.5 py-1 tabular-nums" style={{ borderColor: 'var(--color-border-subtle)' }} /></label>
          <label className="grid gap-0.5"><span className="text-ink-muted">Rating, W</span>
            <input aria-label="Your UPS rating in W" type="number" min={0} value={custom.ratingW} onChange={(e) => onCustom({ ...custom, ratingW: num(e.target.value) })} className="rounded border px-1.5 py-1 tabular-nums" style={{ borderColor: 'var(--color-border-subtle)' }} /></label>
          <label className="grid gap-0.5"><span className="text-ink-muted">Efficiency, %</span>
            <input aria-label="Your UPS efficiency in percent" type="number" min={1} max={100} value={Math.round(custom.efficiency * 1000) / 10} onChange={(e) => onCustom({ ...custom, efficiency: num(e.target.value) / 100 })} className="rounded border px-1.5 py-1 tabular-nums" style={{ borderColor: 'var(--color-border-subtle)' }} /></label>
          <label className="grid gap-0.5"><span className="text-ink-muted">Battery, Wh (V × Ah)</span>
            <input aria-label="Your UPS battery energy in Wh" type="number" min={0} value={custom.batteryWh} onChange={(e) => onCustom({ ...custom, batteryWh: num(e.target.value) })} className="rounded border px-1.5 py-1 tabular-nums" style={{ borderColor: 'var(--color-border-subtle)' }} /></label>
          <label className="grid gap-0.5"><span className="text-ink-muted">Type</span>
            <select aria-label="Your UPS type" value={custom.topology} onChange={(e) => onCustom({ ...custom, topology: e.target.value as Topology })} className="rounded border px-1.5 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <option>Online double-conversion</option><option>Line-interactive</option><option>Modular online</option>
            </select></label>
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">
          Enter both ratings: many units are rated in VA with a lower W figure (for example 1,550 VA / 1,100 W). The load is checked against each separately.
          {!customValid && ' Enter a VA and a W rating above zero to use this unit.'}
        </p>
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Examples (typical classes, not products)</div>
      <div className="grid gap-2">
        {UPS_MODELS.map((m) => {
          const row = comp.ups.find((r) => r.modelId === m.id);
          const qty = row?.qty ?? 0;
          const active = qty > 0;
          return (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2.5 transition-all"
              style={{
                borderColor: active ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
                background: active ? 'rgba(0,113,227,0.04)' : 'var(--color-surface-base)',
              }}
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold tracking-tight">{m.name}</div>
                <div className="text-xs text-ink-muted">
                  {m.ratingKva} kVA · pf {m.pf} · {m.topology} · example battery {(m.batteryWh/1000).toFixed(2)} kWh · transfer {m.transferMs} ms
                </div>
                <div className="text-xs text-ink-secondary">{m.note}</div>
              </div>
              <Stepper qty={qty} onChange={(v) => onSet(m.id, v)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LoadPicker({ comp, onSet }: { comp: Composition; onSet: (kind: LoadKind, qty: number) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {LOAD_TYPES.map((l) => {
        const row = comp.loads.find((r) => r.kind === l.id);
        const qty = row?.qty ?? 0;
        const active = qty > 0;
        return (
          <div
            key={l.id}
            className="flex items-center justify-between gap-2 rounded-md border p-2.5 transition-all"
            style={{
              borderColor: active ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
              background: active ? 'rgba(0,113,227,0.04)' : 'var(--color-surface-base)',
            }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <span aria-hidden className="text-base">{l.emoji}</span>
                <span>{l.label}</span>
                {!l.upsAdvised && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">⚠ not advised on UPS</span>}
              </div>
              <div className="text-xs text-ink-muted">
                {l.watts} W · pf {l.pf} · surge ×{l.startMult.toFixed(1)} · {l.category}
              </div>
            </div>
            <Stepper qty={qty} onChange={(v) => onSet(l.id, v)} />
          </div>
        );
      })}
    </div>
  );
}

function Stepper({ qty, onChange }: { qty: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, qty - 1))}
        disabled={qty <= 0}
        aria-label="Remove one"
        className="grid h-8 w-8 place-items-center rounded-md border text-base font-bold transition-all hover:bg-surface-sunken/60 disabled:opacity-40"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >−</button>
      <span className="min-w-[2rem] text-center text-sm font-semibold tabular-nums">{qty}</span>
      <button
        type="button"
        onClick={() => onChange(qty + 1)}
        aria-label="Add one"
        className="grid h-8 w-8 place-items-center rounded-md border text-base font-bold text-white transition-all"
        style={{
          background: 'linear-gradient(135deg,#0071e3 0%,#003a73 100%)',
          borderColor: 'transparent',
          boxShadow: '0 6px 14px -8px rgba(0,113,227,0.65)',
        }}
      >+</button>
    </div>
  );
}

function UpsViewModeToggle({ value, onChange }: { value: UpsViewMode; onChange: (v: UpsViewMode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="UPS diagram view mode"
      className="inline-flex items-center rounded-md border text-xs font-semibold"
      style={{ borderColor: 'var(--color-border-subtle, rgba(140,170,220,0.25))' }}
    >
      {(['simple', 'engineering'] as const).map((m) => {
        const active = value === m;
        return (
          <button
            key={m}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(m)}
            className="px-2.5 py-1 uppercase tracking-[0.16em] focus:outline-none"
            style={{
              background: active ? 'var(--cockpit-trace-active, #4cd2ee)' : 'transparent',
              color: active ? '#0b1220' : 'var(--cockpit-ink-muted, #8a9bb8)',
            }}
          >
            {m === 'simple' ? 'Simple' : 'Engineering'}
          </button>
        );
      })}
    </div>
  );
}
