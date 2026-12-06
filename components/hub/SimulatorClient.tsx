'use client';

import * as React from 'react';
import { SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import { Gauge, formatValue } from '@/components/charts/dataviz';
import {
  CockpitFrame,
  CockpitPanel,
} from '@/components/hub/cockpit/CockpitPanel';
import { StatusLight, LampBar } from '@/components/hub/cockpit/StatusLight';
import { DigitalReadout } from '@/components/hub/cockpit/DigitalReadout';
import { AlarmController, type AlarmSignal } from '@/components/hub/cockpit/AlarmController';
/*
 * 2026-12-06 audit (M8): the HarmonicsPanel (components/hub/cockpit/HarmonicsPanel.tsx, kept) was fed
 * made-up THD / frequency / voltage figures derived from the panel and inverter COUNTS (removing the
 * inverter raised THD by 4 %). Power quality cannot be simulated from a sizing input, so the panel is
 * no longer rendered here; measured readings go into /hub/power-quality.
 */
import {
  TopologyBoard,
  TOPOLOGY_DEFAULTS,
  type TopologyComposition,
} from '@/components/hub/cockpit/TopologyBoard';
import { SimpleSolarBoard } from '@/components/hub/cockpit/SimpleSolarBoard';

/**
 * Smart Sizing Simulator — cockpit edition.
 *
 * Sizing model (deratePercent / sizeGenerator / sizeFuel / sizeUps) is
 * preserved verbatim from the previous implementation. Composition counts
 * (panels, batteries, inverters, ups, generators, grid) are layered on top
 * and feed back into the model so the schematic and instruments stay
 * coherent with the user's selections.
 *
 * NOTE: derating, load factor, and PQ heuristics are conservative defaults;
 * replace with the company's authoritative sizing tables before relying on
 * the output. SampleBadge is rendered everywhere synthetic estimates are
 * surfaced.
 */

type ViewMode = 'simple' | 'engineering';
type ControllerKind = 'MPPT' | 'PWM';
type InverterKind = 'off-grid' | 'hybrid' | 'grid-tied';
type BatteryChemistry = 'LFP' | 'NMC' | 'AGM' | 'Flooded';
type PanelArrangement = 'series' | 'parallel' | 'mixed';

export interface Inputs {
  baseLoadKw: number;
  peakLoadKw: number;
  startingKva: number;
  altitudeM: number;
  ambientC: number;
  powerFactor: number;
  hoursPerDay: number;
  redundancy: 'N' | 'N+1';
  fuelTankL: number;
  upsAutonomyMin: number;
  supportMarginPct: number;
  priorityLoadKw: number;
  nonPriorityLoadKw: number;
  criticalLoadKw: number;
  nonCriticalLoadKw: number;
  batteryBankKwh: number;
  chargeCRate: number;
  /* ── new engineering inputs ── */
  panelWattage: number;
  panelArrangement: PanelArrangement;
  controllerKind: ControllerKind;
  controllerRatingA: number;
  inverterKind: InverterKind;
  batteryChemistry: BatteryChemistry;
  /** The UPS battery's own chemistry: it can differ from the main bank (register SH-08). */
  upsBatteryChemistry: BatteryChemistry;
  /* protection toggles (true = present) */
  hasDcBreaker: boolean;
  hasAcBreaker: boolean;
  hasIsolator: boolean;
  hasCombiner: boolean;
  /** Continuous AC rating of ONE inverter, kW, from its data sheet (2026-12-06: was a hidden fixed 8 kW). */
  inverterUnitKw: number;
  /** Battery state of charge when the outage starts, % (2026-12-06: was an invented 78 % / 43 %). */
  socPct: number;
}

export const DEFAULTS: Inputs = {
  baseLoadKw: 80,
  peakLoadKw: 160,
  startingKva: 90,
  altitudeM: 1700,
  ambientC: 28,
  powerFactor: 0.85,
  hoursPerDay: 8,
  redundancy: 'N+1',
  fuelTankL: 500,
  upsAutonomyMin: 15,
  supportMarginPct: 15,
  priorityLoadKw: 60,
  nonPriorityLoadKw: 100,
  criticalLoadKw: 25,
  nonCriticalLoadKw: 35,
  batteryBankKwh: 30,
  chargeCRate: 0.2,
  panelWattage: 550,
  panelArrangement: 'mixed',
  controllerKind: 'MPPT',
  controllerRatingA: 80,
  inverterKind: 'hybrid',
  batteryChemistry: 'LFP',
  upsBatteryChemistry: 'LFP',
  hasDcBreaker: true,
  hasAcBreaker: true,
  hasIsolator: true,
  hasCombiner: true,
  inverterUnitKw: 8,
  socPct: 100,
};

/* ────────── sizing model (transparent + conservative) ────────── */

export function deratePercent(altitudeM: number, ambientC: number) {
  const altDerate = Math.max(0, (altitudeM - 1000) / 300) * 3;
  const tempDerate = Math.max(0, (ambientC - 25) / 5) * 2;
  return Math.min(35, altDerate + tempDerate);
}

/** Generator sets are rated in kVA at 0.8 power factor (ISO 8528-1): kW rating = kVA × 0.8. */
export const GEN_RATED_PF = 0.8;
/** The overload alarm trips above 90 % of the site kW capacity. */
export const GEN_OVERLOAD_FRACTION = 0.9;

/**
 * ASSUMPTION, shown on screen (2026-12-06 audit M8): the set is sized at least 1.6 × the kVA drawn
 * while the largest motor starts, to keep the voltage dip moderate. It is not from a standard: the
 * alternator maker's motor-starting (SkVA versus voltage-dip) curve decides it for a real set.
 */
export const GEN_MOTOR_START_FACTOR = 1.6;

/**
 * kVA the set carries while the largest motor starts (2026-12-06 audit M8: the motor start was
 * checked on its own, as if nothing else were running). Start case = base load kVA (base kW ÷ PF,
 * still running) + the motor's STARTING kVA (running kVA × start multiplier; direct-on-line starting
 * is typically 3–6× — use the motor's nameplate locked-rotor data where known).
 */
export function startCaseKva(baseLoadKw: number, powerFactor: number, motorStartingKva: number): number {
  const pf = Math.max(0.6, Math.min(1, Number.isFinite(powerFactor) ? powerFactor : 0.8));
  const base = Number.isFinite(baseLoadKw) ? Math.max(0, baseLoadKw) : 0;
  const motor = Number.isFinite(motorStartingKva) ? Math.max(0, motorStartingKva) : 0;
  return base / pf + motor;
}

export function sizeGenerator(i: Inputs) {
  const derate = deratePercent(i.altitudeM, i.ambientC);
  const chargeDrawKw = i.batteryBankKwh * Math.max(0, Math.min(0.5, i.chargeCRate));
  const effectivePeakKw = (i.peakLoadKw + chargeDrawKw) * (1 + i.supportMarginPct / 100);
  const peakKva = effectivePeakKw / Math.max(0.6, Math.min(1, i.powerFactor));
  const startingKva = startCaseKva(i.baseLoadKw, i.powerFactor, i.startingKva);
  // Both limits of the set: kVA (current) and kW (engine), the kW one being
  // kVA × 0.8. Audit 2026-11-26 follow-up: only kVA was checked, so a load at
  // PF above 0.8 could get a set loaded to 100 % of its kW rating (160 kW at
  // PF 1.0 got 200 kVA = 160 kW).
  const requiredKva = Math.max(Math.max(peakKva, effectivePeakKw / GEN_RATED_PF) * 1.25, startingKva * GEN_MOTOR_START_FACTOR);
  const ratedKva = requiredKva / (1 - derate / 100);
  const standards = [40, 60, 80, 100, 125, 150, 200, 250, 300, 400, 500, 625, 800, 1000];
  const rated = standards.find((s) => s >= ratedKva) ?? Math.ceil(ratedKva / 50) * 50;
  return { derate, peakKva, requiredKva, ratedKva: rated, chargeDrawKw, effectivePeakKw, startCaseKva: startingKva };
}

/**
 * Peak kW (load + battery charging) against the set's kW capacity AT THIS
 * SITE: kVA × 0.8 × (1 − derate). Audit 2026-11-26 follow-up: the alarm
 * compared kW with 0.9 × kVA (unlike units, ignoring derate).
 */
export function generatorOverloaded(peakKw: number, ratedKva: number, deratePct: number) {
  const siteKw = ratedKva * GEN_RATED_PF * (1 - deratePct / 100);
  return { siteKw, overloaded: peakKw > siteKw * GEN_OVERLOAD_FRACTION };
}

/**
 * ASSUMED specific fuel consumption of a diesel set at 75 % load, L per kWh
 * generated. No datasheet is cited, so it is shown on screen as an
 * assumption (review 2026-11-26, R7). It is lower than the solar
 * calculator's DIESEL_L_PER_KWH (0.35, lib/solar/sizing.ts) on purpose: that
 * figure is for a SMALL set at PART load, where consumption per kWh is
 * higher; this one is for a set sized for the site at 75 % load. Replace
 * with the chosen set's datasheet curve.
 */
export const GEN_SFC_L_PER_KWH_AT_75 = 0.27;

/**
 * Fuel at 75 % load (GEN_SFC_L_PER_KWH_AT_75, an assumption) and, from
 * the "Runtime/day" input, litres per day and days per tank. Audit
 * 2026-11-26 follow-up: Runtime/day was an input nothing read.
 */
export function sizeFuel(i: Pick<Inputs, 'fuelTankL' | 'hoursPerDay'>, ratedKva: number) {
  const kwAt75 = ratedKva * GEN_RATED_PF * 0.75;
  const lph = kwAt75 * GEN_SFC_L_PER_KWH_AT_75;
  const runtimeH = i.fuelTankL / Math.max(lph, 0.1);
  const hours = Math.max(0, Math.min(24, i.hoursPerDay));
  const litresPerDay = lph * hours;
  const tankDays = hours > 0 ? runtimeH / hours : Infinity;
  return { lph, runtimeH, litresPerDay, tankDays };
}

/** UPS loaded to at most 80 % of its rating (common sizing practice; the UPS Lab warns above 85 %). */
export const UPS_MAX_LOADING = 0.8;
/** Battery-to-load (discharge + inverter) efficiency assumed for the UPS battery. */
export const UPS_DISCHARGE_EFFICIENCY = 0.9;

/**
 * UPS for the CRITICAL (0 ms) load the user enters (audit 2026-11-26: it was
 * sized on 40 % of the base load, so the "Critical" input changed nothing,
 * and its battery converted kVA back to W with 0.7 instead of the power factor).
 *   kVA = critical kW ÷ PF ÷ 0.8 loading
 *   battery Wh = critical W × autonomy h ÷ (discharge efficiency × usable DoD)
 */
export function sizeUps(i: Pick<Inputs, 'criticalLoadKw' | 'powerFactor' | 'upsAutonomyMin' | 'batteryChemistry'> & { upsBatteryChemistry?: BatteryChemistry }) {
  // SH-08 (review advisory): the UPS battery used the main bank's DoD; it now
  // uses its own chemistry when given (the screen always gives it).
  const chem = i.upsBatteryChemistry ?? i.batteryChemistry;
  const pf = Math.max(0.7, Math.min(1, i.powerFactor));
  const loadKw = Math.max(0, i.criticalLoadKw);
  const kva = loadKw / pf / UPS_MAX_LOADING;
  const wh = (loadKw * 1000 * (Math.max(0, i.upsAutonomyMin) / 60)) / (UPS_DISCHARGE_EFFICIENCY * CHEM_DOD[chem]);
  return { kva, wh };
}

/* ────────── composition synthesis (panels/batteries → kW/kWh) ────────── */

const KWH_PER_BATTERY = 5;
/** Default panel wattage when the user hasn't set one yet (in kW). */
const DEFAULT_KW_PER_PANEL = 0.55;

function syntheticBankKwh(c: TopologyComposition) {
  return c.batteries * KWH_PER_BATTERY;
}
function syntheticSolarKwPeak(c: TopologyComposition, panelWattageW = DEFAULT_KW_PER_PANEL * 1000) {
  return (c.solarPanels * panelWattageW) / 1000;
}

/* ────────── battery chemistry → usable depth-of-discharge ────────── */
/*
 * ASSUMED PRACTICE, not a cited source (REQ review advisory, 2026-11-27):
 * typical usable depth of discharge by chemistry, used until the battery's
 * own datasheet value is known. The screen labels every use "assumed".
 * The Proposal tool takes the datasheet DoD instead (lib/solar/design).
 */

export const CHEM_DOD: Record<BatteryChemistry, number> = {
  LFP:     0.9,
  NMC:     0.85,
  AGM:     0.5,
  Flooded: 0.4,
};

/* ────────── controller adequacy heuristic ────────── */
/**
 * Rough-cut: required charge current ≈ array peak / 48 V system bus.
 * If user-rated controller (A) < required by > 10 %, we flag undersized.
 * MPPT can harvest ~25 % more than PWM at the same array, so PWM users
 * with a high-V array hit the warn threshold sooner.
 */
export function controllerUndersized(arrayKw: number, ratingA: number, kind: ControllerKind): boolean {
  if (arrayKw <= 0 || ratingA <= 0) return false;
  const sysV = 48;
  // An MPPT controller delivers the array's power at battery voltage, so its
  // output current is array W ÷ 48 V (Victron / Morningstar sizing). Audit
  // 2026-11-26: this was divided by 1.25 for MPPT, so a controller 20 % too
  // small passed. A PWM controller passes the array's own current, which on a
  // matched 48 V array is about the same figure, so one rule serves both.
  void kind;
  const requiredA = (arrayKw * 1000) / sysV;
  return ratingA < requiredA * 0.9;
}

/**
 * Battery runtime at the live load: only the charge above the chemistry's
 * cut-off (SoC − (1 − DoD)) is usable, delivered through the inverter at
 * UPS_DISCHARGE_EFFICIENCY. Audit 2026-11-26: the whole state of charge was
 * counted and the "Usable DoD" shown beside it was never used, so an AGM
 * bank (50 % usable) showed about 2.8x its runtime.
 */
export function bankRuntimeMin(bankKwh: number, socPct: number, dod: number, loadKw: number): number {
  if (!(bankKwh > 0)) return 0;
  const usableKwh = bankKwh * Math.max(0, socPct / 100 - (1 - dod)) * UPS_DISCHARGE_EFFICIENCY;
  return (usableKwh / Math.max(loadKw, 0.001)) * 60;
}

/**
 * Headroom of the generator at THIS site: its rating derated for altitude and
 * ambient, as a share of the derated capacity, on whichever limit binds,
 * kVA or kW (kVA × 0.8). Audit 2026-11-26: the margin used the nameplate kVA,
 * overstating headroom at altitude. Review 2026-11-26: it compared kVA only
 * and the caller left out the battery-charging draw, so at PF 1.0 160 kW on
 * 250 kVA showed 36 % while the kW headroom is 20 %. Pass the peak INCLUDING
 * charging.
 */
export function supportMarginPct(ratedKva: number, deratePct: number, peakLoadKw: number, powerFactor: number): number {
  const availableKva = ratedKva * (1 - deratePct / 100);
  const availableKw = availableKva * GEN_RATED_PF;
  const peakKva = peakLoadKw / Math.max(0.6, Math.min(1, powerFactor));
  const kvaMargin = (availableKva - peakKva) / Math.max(availableKva, 1);
  const kwMargin = (availableKw - peakLoadKw) / Math.max(availableKw, 1);
  return Math.min(kvaMargin, kwMargin) * 100;
}

/** Charge C-rate above which a lead-acid bank is flagged (the screen's existing rule; check the battery data sheet). */
export const LEAD_ACID_MAX_CHARGE_C = 0.2;

export interface EquipmentCheckInput {
  solarKw: number;
  controllerRatingA: number;
  controllerKind: ControllerKind;
  peakLoadKw: number;
  inverters: number;
  inverterUnitKw: number;
  batteries: number;
  batteryChemistry: BatteryChemistry;
  chargeCRate: number;
  solarPanels: number;
  hasDcBreaker: boolean;
  hasAcBreaker: boolean;
  hasIsolator: boolean;
  hasCombiner: boolean;
}

/**
 * Equipment checks that must reach the alarm list and the verdict (2026-12-06 audit M8: the
 * default showed "Adequate. No fault conditions" while the controller (137.5 A needed, 80 A fitted)
 * and the inverter (160 kW peak, one 8 kW unit) were undersized; those flags only coloured the diagram).
 */
export function equipmentAlarms(c: EquipmentCheckInput): AlarmSignal[] {
  const out: AlarmSignal[] = [];
  const fin = (x: number) => (Number.isFinite(x) ? x : 0);
  const solarKw = Math.max(0, fin(c.solarKw));
  if (controllerUndersized(solarKw, fin(c.controllerRatingA), c.controllerKind)) {
    const needA = (solarKw * 1000) / 48;
    out.push({ id: 'ctrl-undersized', severity: 'fault', label: 'Charge controller undersized', detail: `Array ${formatValue(solarKw, { unit: 'kW', decimals: 2 })} needs ≈ ${formatValue(needA, { unit: 'A', decimals: 1 })} at 48 V; ${formatValue(fin(c.controllerRatingA), { unit: 'A', decimals: 0 })} entered.` });
  }
  const inverters = Math.max(0, Math.floor(fin(c.inverters)));
  const unitKw = Math.max(0, fin(c.inverterUnitKw));
  const invKw = inverters * unitKw;
  if (inverters > 0 && fin(c.peakLoadKw) > invKw) {
    out.push({ id: 'inv-undersized', severity: 'fault', label: 'Inverter undersized', detail: `Peak ${formatValue(fin(c.peakLoadKw), { unit: 'kW', decimals: 1 })} > ${inverters} × ${formatValue(unitKw, { unit: 'kW', decimals: 1 })} = ${formatValue(invKw, { unit: 'kW', decimals: 1 })} continuous (enter the inverter's data-sheet rating).` });
  }
  if (c.batteries > 0 && (c.batteryChemistry === 'AGM' || c.batteryChemistry === 'Flooded') && fin(c.chargeCRate) > LEAD_ACID_MAX_CHARGE_C) {
    out.push({ id: 'batt-charge', severity: 'warn', label: 'Charge rate high for lead-acid', detail: `${fin(c.chargeCRate)} C entered; lead-acid banks are usually charged at or below ${LEAD_ACID_MAX_CHARGE_C} C — check the battery data sheet.` });
  }
  const missing: string[] = [];
  if (!c.hasDcBreaker && (c.solarPanels > 0 || c.batteries > 0)) missing.push('DC breaker');
  if (!c.hasAcBreaker && inverters > 0) missing.push('AC breaker');
  if (!c.hasIsolator && (c.solarPanels > 0 || c.batteries > 0)) missing.push('isolator');
  if (!c.hasCombiner && c.solarPanels >= 6) missing.push('combiner');
  if (missing.length) out.push({ id: 'protection', severity: 'fault', label: 'Protection missing', detail: missing.join(', ') });
  return out;
}

/** Verdict text: never a green "Adequate" — the model checks the listed limits only. */
export function verdictLabel(state: 'info' | 'warn' | 'fault'): string {
  return state === 'fault' ? 'Not adequate' : state === 'warn' ? 'Caution' : 'Within the checked limits';
}

/* ────────── component ────────── */

export default function SimulatorClient() {
  const [inputs, setInputs] = React.useState<Inputs>(DEFAULTS);
  const [comp, setComp] = React.useState<TopologyComposition>(TOPOLOGY_DEFAULTS);
  /**
   * View mode: 'simple' = customer-friendly diagram (panels → MPPT →
   * battery → inverter → load); 'engineering' = full topology cockpit
   * with multi-source bus + power-quality. Both views read the SAME state
   * so toggling never produces an inconsistent picture.
   */
  const [viewMode, setViewMode] = React.useState<ViewMode>('engineering');

  const effectiveInputs: Inputs = React.useMemo(
    () => ({
      ...inputs,
      batteryBankKwh: syntheticBankKwh(comp),
      redundancy: comp.generators >= 2 ? 'N+1' : 'N',
    }),
    [inputs, comp],
  );

  const set = <K extends keyof Inputs>(k: K) => (v: Inputs[K]) =>
    setInputs((prev) => ({ ...prev, [k]: v }));

  const gen = sizeGenerator(effectiveInputs);
  const fuel = sizeFuel(effectiveInputs, gen.ratedKva);
  const ups = sizeUps(effectiveInputs);

  /* operating state computed from the inputs (nothing here is measured) */
  const solarKw = syntheticSolarKwPeak(comp, inputs.panelWattage);
  /* equipment flags driven by the engineering inputs; they also reach the alarms and verdict (M8) */
  const ctrlUndersized = controllerUndersized(solarKw, inputs.controllerRatingA, inputs.controllerKind);
  const invUndersized = comp.inverters > 0 && inputs.peakLoadKw > comp.inverters * Math.max(0, inputs.inverterUnitKw);
  const battMismatch = comp.batteries > 0 && (
    (inputs.batteryChemistry === 'AGM' || inputs.batteryChemistry === 'Flooded') &&
    inputs.chargeCRate > LEAD_ACID_MAX_CHARGE_C
  );
  const missingProtections: string[] = [];
  if (!inputs.hasDcBreaker && (comp.solarPanels > 0 || comp.batteries > 0)) missingProtections.push('DC breaker');
  if (!inputs.hasAcBreaker && comp.inverters > 0) missingProtections.push('AC breaker');
  if (!inputs.hasIsolator && (comp.solarPanels > 0 || comp.batteries > 0)) missingProtections.push('isolator');
  if (!inputs.hasCombiner && comp.solarPanels >= 6) missingProtections.push('combiner');
  const sourceMode: 'grid' | 'generator' | 'battery' = comp.gridConnected
    ? 'grid'
    : comp.generators > 0
    ? 'generator'
    : 'battery';
  const genLoad = generatorOverloaded(effectiveInputs.peakLoadKw + gen.chargeDrawKw, gen.ratedKva, gen.derate);
  const overload = genLoad.overloaded;
  const lowBattery = comp.batteries === 0 || syntheticBankKwh(comp) < ups.wh / 1000;
  const inverterMissing = comp.inverters === 0 && (comp.solarPanels > 0 || comp.batteries > 0);
  const upsMissing = comp.ups === 0 && inputs.criticalLoadKw > 0;

  // 2026-12-06 (M8): the diagram's load and runtime use the BASE load the user entered (it was a
  // made-up blend of base and peak), and the state of charge is an input (it was an invented 78 %).
  const runLoadKw = Math.max(0, Number.isFinite(inputs.baseLoadKw) ? inputs.baseLoadKw : 0);
  const loadKva = runLoadKw / Math.max(0.6, Math.min(1, inputs.powerFactor));
  const lineV = 415;
  const lineI = (loadKva * 1000) / (Math.sqrt(3) * lineV);
  const socPct = comp.batteries === 0 ? 0 : Math.max(0, Math.min(100, Number.isFinite(inputs.socPct) ? inputs.socPct : 100));
  const runtimeMin = bankRuntimeMin(syntheticBankKwh(comp), socPct, CHEM_DOD[inputs.batteryChemistry], runLoadKw);
  const supportMargin = supportMarginPct(gen.ratedKva, gen.derate, effectiveInputs.peakLoadKw + gen.chargeDrawKw, inputs.powerFactor);

  const alarms: AlarmSignal[] = [];
  if (overload)
    alarms.push({
      id: 'overload',
      severity: 'fault',
      label: 'Generator overload',
      detail: `Peak ${formatValue(effectiveInputs.peakLoadKw + gen.chargeDrawKw, { unit: 'kW', decimals: 0 })} > 90 % of ${formatValue(genLoad.siteKw, { unit: 'kW', decimals: 0 })} (${gen.ratedKva} kVA × 0.8 PF, site-derated)`,
    });
  if (lowBattery && comp.batteries > 0)
    alarms.push({
      id: 'low-batt',
      severity: 'warn',
      label: 'Battery undersized',
      detail: 'Bank capacity below UPS autonomy target',
    });
  if (inverterMissing)
    alarms.push({
      id: 'no-inv',
      severity: 'fault',
      label: 'Inverter missing',
      detail: 'PV / battery present but no inverter selected',
    });
  if (upsMissing)
    alarms.push({
      id: 'no-ups',
      severity: 'warn',
      label: 'No UPS for critical loads',
      detail: `${inputs.criticalLoadKw} kW critical load without 0 ms transfer`,
    });
  if (inputs.criticalLoadKw > inputs.priorityLoadKw)
    alarms.push({
      id: 'crit-mismatch',
      severity: 'warn',
      label: 'Critical exceeds priority',
      detail: 'Reclassify or split UPS feed',
    });
  // Controller, inverter, lead-acid charge rate and protections (M8). The made-up THD and
  // frequency alarms are gone with the synthetic power-quality figures.
  alarms.push(...equipmentAlarms({
    solarKw,
    controllerRatingA: inputs.controllerRatingA,
    controllerKind: inputs.controllerKind,
    peakLoadKw: inputs.peakLoadKw,
    inverters: comp.inverters,
    inverterUnitKw: inputs.inverterUnitKw,
    batteries: comp.batteries,
    batteryChemistry: inputs.batteryChemistry,
    chargeCRate: inputs.chargeCRate,
    solarPanels: comp.solarPanels,
    hasDcBreaker: inputs.hasDcBreaker,
    hasAcBreaker: inputs.hasAcBreaker,
    hasIsolator: inputs.hasIsolator,
    hasCombiner: inputs.hasCombiner,
  }));

  // 'info', never a green 'ok': only the listed limits are modelled (M8).
  const verdictState: 'info' | 'warn' | 'fault' = alarms.some((a) => a.severity === 'fault')
    ? 'fault'
    : alarms.length > 0
    ? 'warn'
    : 'info';

  /*
   * 2026-12-06 (M8): the "24 h forecast / Synthetic load profile" chart is withdrawn. It drew an
   * invented daily shape from the base and peak inputs and called it a prediction; no load profile
   * is entered, so none can be forecast.
   */

  return (
    <CockpitFrame className="overflow-hidden min-h-[calc(100vh-180px)] bg-[color:var(--color-surface-raised)]">
      {/* HEADER: Premium, compact, engineering focus */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 shadow-sm bg-[color:var(--color-surface-base)]/95 backdrop-blur-md" style={{ borderColor: 'var(--color-border-subtle)' }}>
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg text-xs font-bold tracking-tight shadow" style={{ background: 'linear-gradient(135deg, var(--color-brand-blue) 0%, var(--color-brand-blue-deep) 100%)', color: 'var(--color-text-inverse)' }} aria-hidden>SU</span>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-text-muted)]">Sizing cockpit · computed from your inputs · {comp.gridConnected ? 'grid-connected' : 'islanded'}</div>
            <div className="text-[13px] font-semibold text-[color:var(--color-text-primary)]">{effectiveInputs.redundancy} redundancy · <SampleBadge /></div>
          </div>
        </div>
        <LampBar items={[
          { state: comp.gridConnected ? 'ok' : 'off', label: 'Grid' },
          { state: comp.generators > 0 ? (sourceMode === 'generator' ? 'ok' : 'info') : 'off', label: 'Gen' },
          { state: comp.solarPanels > 0 ? 'info' : 'off', label: 'Solar' },
          { state: comp.ups > 0 ? 'ok' : 'warn', label: 'UPS' },
          { state: lowBattery ? 'warn' : comp.batteries > 0 ? 'ok' : 'off', label: 'Battery' },
          { state: overload ? 'fault' : 'ok', label: 'Load' },
        ]} />
        <AlarmController signals={alarms} />
      </header>

      {/* MAIN PANEL: Simulator focus, premium grouping */}
      <div className="grid gap-6 px-6 py-6 lg:grid-cols-[1.2fr_0.9fr] xl:grid-cols-[1.2fr_0.7fr]">
        {/* Left: Topology + Inputs + Harmonics */}
        <section className="space-y-6">
          <CockpitPanel
            eyebrow="System schematic"
            title="One-line diagram (from your inputs)"
            right={
              <div className="flex items-center gap-2">
                <ViewModeToggle value={viewMode} onChange={setViewMode} />
                <SampleBadge />
              </div>
            }
            className="shadow-md rounded-xl bg-[color:var(--color-surface-base)]/95"
          >
            {viewMode === 'simple' ? (
              <SimpleSolarBoard
                state={{
                  panels: comp.solarPanels,
                  batteries: comp.batteries,
                  inverters: comp.inverters,
                  controllerKind: inputs.controllerKind,
                  inverterKind: inputs.inverterKind,
                  gridConnected: comp.gridConnected,
                  solarKwp: solarKw,
                  bankKwh: syntheticBankKwh(comp),
                  socPct,
                  loadKw: runLoadKw,
                  runtimeMin,
                  overload,
                  inverterUndersized: invUndersized,
                  controllerUndersized: ctrlUndersized,
                  batteryMismatch: battMismatch,
                  missingProtections,
                }}
              />
            ) : (
              <TopologyBoard
                composition={comp}
                onChange={setComp}
                flow={{ sourceMode, overload, lowBattery, solarActive: comp.solarPanels > 0 }}
                liveAnnotations={{
                  loadKw: runLoadKw,
                  lineA: lineI,
                  lineV: lineV,
                  socPct: socPct,
                  runtimeMin: runtimeMin,
                  solarKw: solarKw,
                }}
              />
            )}
          </CockpitPanel>

          <CockpitPanel variant="raised" eyebrow="Configuration" title="Site, loads, system, redundancy" right={<SampleBadge />} className="shadow rounded-xl bg-[color:var(--color-surface-base)]/95">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-2">
              <FieldGroup title="Site">
                <NumberField label="Altitude" value={inputs.altitudeM} unit="m" step={50} onChange={set('altitudeM')} />
                <NumberField label="Ambient" value={inputs.ambientC} unit="°C" step={1} onChange={set('ambientC')} />
                <NumberField label="Power factor" value={inputs.powerFactor} unit="" step={0.05} min={0.6} max={1} onChange={set('powerFactor')} />
                <NumberField label="Generator runtime/day" value={inputs.hoursPerDay} unit="h" step={1} min={0} max={24} onChange={set('hoursPerDay')} />
              </FieldGroup>
              <FieldGroup title="Loads">
                <NumberField label="Base load" value={inputs.baseLoadKw} unit="kW" step={5} onChange={set('baseLoadKw')} />
                <NumberField label="Peak load" value={inputs.peakLoadKw} unit="kW" step={5} onChange={set('peakLoadKw')} />
                <NumberField label="Largest motor starting kVA" value={inputs.startingKva} unit="kVA" step={5} min={0} onChange={set('startingKva')}
                  hint="Starting kVA = the motor's running kVA × its start multiplier (direct-on-line typically 3–6×; use the nameplate locked-rotor data where known). The set is sized for this start on top of the base load." />
                <NumberField label="Priority" value={inputs.priorityLoadKw} unit="kW" step={5} min={0} onChange={set('priorityLoadKw')} />
                <NumberField label="Non-priority" value={inputs.nonPriorityLoadKw} unit="kW" step={5} min={0} onChange={set('nonPriorityLoadKw')} />
                <NumberField label="Critical (0 ms)" value={inputs.criticalLoadKw} unit="kW" step={1} min={0} onChange={set('criticalLoadKw')} />
                <NumberField label="Non-critical" value={inputs.nonCriticalLoadKw} unit="kW" step={1} min={0} onChange={set('nonCriticalLoadKw')} />
              </FieldGroup>
              <FieldGroup title="System">
                <NumberField label="Support margin" value={inputs.supportMarginPct} unit="%" step={1} min={0} max={50} onChange={set('supportMarginPct')} />
                <NumberField label="Fuel tank" value={inputs.fuelTankL} unit="L" step={50} onChange={set('fuelTankL')} />
                <ReadOnlyField label="Battery bank (composed)" value={syntheticBankKwh(comp)} unit="kWh" />
                <ReadOnlyField label="Solar peak (composed)" value={syntheticSolarKwPeak(comp, inputs.panelWattage)} unit="kW" />
              </FieldGroup>
              <FieldGroup title="UPS / Backup / Redundancy">
                <NumberField label="UPS autonomy" value={inputs.upsAutonomyMin} unit="min" step={5} onChange={set('upsAutonomyMin')} />
                <SelectField
                  label="UPS battery chemistry"
                  value={inputs.upsBatteryChemistry}
                  options={[
                    { value: 'LFP', label: 'LFP (LiFePO₄)' },
                    { value: 'NMC', label: 'NMC' },
                    { value: 'AGM', label: 'AGM (VRLA)' },
                    { value: 'Flooded', label: 'Flooded' },
                  ]}
                  onChange={set('upsBatteryChemistry')}
                />
                <NumberField label="Charge C-rate" value={inputs.chargeCRate} unit="C" step={0.05} min={0} max={0.5} onChange={set('chargeCRate')} />
                <NumberField label="Battery state of charge at outage" value={inputs.socPct} unit="%" step={5} min={0} max={100} onChange={set('socPct')}
                  hint="Used for the runtime shown on the diagram, at the base load." />
                <ReadOnlyField label="Redundancy (composed)" value={effectiveInputs.redundancy} unit="" />
              </FieldGroup>
              <FieldGroup title="PV array">
                <NumberField label="Panel wattage" value={inputs.panelWattage} unit="W" step={5} min={50} max={1000} onChange={set('panelWattage')} />
                <SelectField
                  label="Arrangement"
                  value={inputs.panelArrangement}
                  options={[
                    { value: 'series', label: 'Series' },
                    { value: 'parallel', label: 'Parallel' },
                    { value: 'mixed', label: 'Mixed' },
                  ]}
                  onChange={set('panelArrangement')}
                />
                <ReadOnlyField label="Array peak (computed)" value={solarKw} unit="kW" />
              </FieldGroup>
              <FieldGroup title="Charge controller">
                <SelectField
                  label="Type"
                  value={inputs.controllerKind}
                  options={[
                    { value: 'MPPT', label: 'MPPT' },
                    { value: 'PWM', label: 'PWM' },
                  ]}
                  onChange={set('controllerKind')}
                />
                <NumberField label="Controller rating" value={inputs.controllerRatingA} unit="A" step={5} min={5} max={400} onChange={set('controllerRatingA')} />
              </FieldGroup>
              <FieldGroup title="Inverter & battery">
                <SelectField
                  label="Inverter type"
                  value={inputs.inverterKind}
                  options={[
                    { value: 'off-grid', label: 'Off-grid' },
                    { value: 'hybrid', label: 'Hybrid' },
                    { value: 'grid-tied', label: 'Grid-tied' },
                  ]}
                  onChange={set('inverterKind')}
                />
                <NumberField label="Inverter rating, each" value={inputs.inverterUnitKw} unit="kW" step={0.5} min={0} onChange={set('inverterUnitKw')}
                  hint="Continuous AC output from the inverter's data sheet; the peak load is checked against units × this rating." />
                <SelectField
                  label="Battery chemistry"
                  value={inputs.batteryChemistry}
                  options={[
                    { value: 'LFP', label: 'LFP (LiFePO₄)' },
                    { value: 'NMC', label: 'NMC' },
                    { value: 'AGM', label: 'AGM' },
                    { value: 'Flooded', label: 'Flooded' },
                  ]}
                  onChange={set('batteryChemistry')}
                />
                <ReadOnlyField label="Usable DoD (assumed practice; use the datasheet)" value={Math.round(CHEM_DOD[inputs.batteryChemistry] * 100)} unit="%" />
              </FieldGroup>
              <FieldGroup title="Protections (present)">
                <CheckboxField label="DC breaker" checked={inputs.hasDcBreaker} onChange={set('hasDcBreaker')} />
                <CheckboxField label="AC breaker" checked={inputs.hasAcBreaker} onChange={set('hasAcBreaker')} />
                <CheckboxField label="Isolator"   checked={inputs.hasIsolator}  onChange={set('hasIsolator')} />
                <CheckboxField label="Combiner box" checked={inputs.hasCombiner} onChange={set('hasCombiner')} />
              </FieldGroup>
            </div>
          </CockpitPanel>

          <CockpitPanel eyebrow="Power quality" title="Not simulated" className="shadow rounded-xl bg-[color:var(--color-surface-base)]/95">
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Harmonic distortion, frequency and voltage cannot be predicted from equipment counts, so this cockpit shows none.
              Measure them with a power-quality analyser and check the readings in the{' '}
              <a href="/hub/power-quality" className="underline">Power Quality tool</a>.
            </p>
          </CockpitPanel>
        </section>

        {/* Right: Premium verdict, KPIs, gauges, chart */}
        <section className="space-y-6">
          <CockpitPanel variant="verdict" eyebrow="Sizing verdict" title="Recommendation" right={<SampleBadge />} className="shadow-lg rounded-xl bg-[color:var(--color-surface-base)]/95 border border-[color:var(--color-border-subtle)]">
            <div className="flex flex-col items-center justify-center gap-4 py-2">
              <div className="flex items-end gap-4">
                <span className="font-semibold tabular-nums drop-shadow-lg" style={{ color: '#0a2540', fontFamily: 'ui-monospace, "JetBrains Mono", monospace', fontSize: 'clamp(56px, 8vw, 96px)', lineHeight: 1, letterSpacing: '-0.02em' }}>{formatValue(gen.ratedKva, { decimals: 0 })}</span>
                <span className="font-bold text-2xl" style={{ color: 'var(--color-brand-blue)' }}>kVA</span>
              </div>
              <StatusLight state={verdictState} label={verdictLabel(verdictState)} size="md" />
              <ul className="mt-2 space-y-1.5">
                {alarms.map((a) => (
                  <li key={a.id} className="flex items-start gap-2 text-[13px]">
                    <StatusLight state={a.severity === 'fault' ? 'fault' : 'warn'} label="" size="sm" />
                    <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{a.label}</span>
                    {a.detail ? <span style={{ color: 'var(--color-text-muted)' }}>— {a.detail}</span> : null}
                  </li>
                ))}
                {alarms.length === 0 && <li className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>No flags on the checked limits: generator kW/kVA with site derate, motor start, UPS and battery autonomy, controller and inverter ratings, protections. Data-sheet items (overload curves, alternator motor-starting curve) are not checked.</li>}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <DigitalReadout label="Required (pre-derate)" value={gen.requiredKva} unit="kVA" decimals={0} status="info"
                caption={`Larger of 1.25 × running peak and ${GEN_MOTOR_START_FACTOR} × motor-start case (${formatValue(gen.startCaseKva, { unit: 'kVA', decimals: 0 })} = base load + motor starting kVA; ${GEN_MOTOR_START_FACTOR} is an assumption — use the alternator's motor-starting curve)`} />
              <DigitalReadout label="Fuel burn @ 75 %" value={fuel.lph} unit="L/h" decimals={1} status="info"
                caption={`Assumed ${GEN_SFC_L_PER_KWH_AT_75} L/kWh at 75 % of the ${formatValue(gen.ratedKva * GEN_RATED_PF, { unit: 'kW', decimals: 0 })} rating (no datasheet cited; use the set's fuel curve)`} />
              <DigitalReadout label="Tank runtime" value={fuel.runtimeH} unit="h" decimals={1} status={fuel.runtimeH < 12 ? 'warn' : 'ok'}
                caption={Number.isFinite(fuel.tankDays) ? `${formatValue(fuel.litresPerDay, { unit: 'L/day', decimals: 0 })} at ${inputs.hoursPerDay} h/day · ≈ ${fuel.tankDays.toFixed(1)} days per tank` : 'Set Runtime/day for litres per day'} />
              <DigitalReadout label="UPS rating" value={ups.kva} unit="kVA" decimals={1} status="info" caption={`Critical load ÷ PF at ${Math.round(UPS_MAX_LOADING * 100)} % loading`} />
              <DigitalReadout label="UPS battery" value={ups.wh / 1000} unit="kWh" decimals={2} status="info" caption={`${inputs.upsBatteryChemistry}: ${Math.round(CHEM_DOD[inputs.upsBatteryChemistry] * 100)} % usable (assumed practice), ${Math.round(UPS_DISCHARGE_EFFICIENCY * 100)} % efficiency (assumed)`} />
              <DigitalReadout label="Support margin" value={Math.max(0, supportMargin)} unit="%" decimals={1} status={supportMargin < 10 ? 'fault' : supportMargin < 20 ? 'warn' : 'ok'} caption="Of the site-derated rating, kVA or kW (× 0.8), whichever is tighter; peak includes battery charging" />
            </div>
          </CockpitPanel>

          <CockpitPanel eyebrow="Site derate" title="Combined altitude + ambient" right={<SampleBadge />} className="shadow rounded-xl bg-[color:var(--color-surface-base)]/95">
            <div className="flex flex-col items-center gap-2">
              <Gauge label="Derate" value={gen.derate} min={0} max={35} unit="%" decimals={1} thresholds={{ warning: 12, danger: 22, invert: true }} size={120} className="drop-shadow" />
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Altitude {formatValue(inputs.altitudeM, { unit: 'm' })} · ambient {formatValue(inputs.ambientC, { unit: '°C' })}.</p>
            </div>
          </CockpitPanel>

          <CockpitPanel eyebrow="Runtime" title="Battery bank at the base load" className="shadow rounded-xl bg-[color:var(--color-surface-base)]/95">
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {comp.batteries === 0
                ? 'No battery in the composition.'
                : `${formatValue(syntheticBankKwh(comp), { unit: 'kWh', decimals: 1 })} at ${formatValue(socPct, { unit: '%', decimals: 0 })} state of charge, ${inputs.batteryChemistry} usable to ${Math.round(CHEM_DOD[inputs.batteryChemistry] * 100)} % depth (assumed practice), ${Math.round(UPS_DISCHARGE_EFFICIENCY * 100)} % discharge efficiency (assumed): ≈ ${Number.isFinite(runtimeMin) && runLoadKw > 0 ? formatValue(runtimeMin, { unit: 'min', decimals: 0 }) : '—'} at the ${formatValue(runLoadKw, { unit: 'kW', decimals: 1 })} base load.`}
            </p>
          </CockpitPanel>
        </section>
      </div>
      <div className="px-6 pb-6">
        <HubConnectStrip active="/hub/simulator" />
      </div>
    </CockpitFrame>
  );
}

/* ──────────────────────────── form primitives ──────────────────────────── */

function FieldGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <div
        className="mb-2 flex items-center gap-2 border-b pb-1.5"
        style={{ borderColor: 'var(--cockpit-rail)' }}
      >
        <span className="h-[2px] w-3" style={{ background: 'var(--cockpit-accent)' }} />
        <legend
          className="text-[10px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: 'var(--cockpit-ink-muted)' }}
        >
          {title}
        </legend>
      </div>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  );
}

function NumberField({
  label,
  value,
  unit,
  step = 1,
  min,
  max,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  /** Explanation shown under the field (2026-12-06: e.g. what "starting kVA" means). */
  hint?: string;
}) {
  return (
    <label className="block">
      <span
        className="mb-1 flex items-baseline justify-between text-xs font-medium"
        style={{ color: 'var(--cockpit-ink-muted)' }}
      >
        <span>{label}</span>
        <span style={{ color: 'var(--cockpit-ink-unit)' }}>{unit || '—'}</span>
      </span>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(n);
        }}
        className="w-full rounded-md border px-2.5 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2"
        style={{
          borderColor: 'var(--cockpit-rail)',
          background: 'var(--cockpit-field-bg)',
          color: 'var(--cockpit-ink)',
          fontFamily: 'ui-monospace, monospace',
          // @ts-expect-error custom prop fallback
          '--tw-ring-color': 'var(--cockpit-trace-active)',
        }}
      />
      {hint ? <span className="mt-1 block text-[11px]" style={{ color: 'var(--cockpit-ink-muted)' }}>{hint}</span> : null}
    </label>
  );
}

function ReadOnlyField({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | string;
  unit: string;
}) {
  return (
    <div>
      <div
        className="mb-1 flex items-baseline justify-between text-xs font-medium"
        style={{ color: 'var(--cockpit-ink-muted)' }}
      >
        <span>{label}</span>
        <span style={{ color: 'var(--cockpit-ink-unit)' }}>{unit || '—'}</span>
      </div>
      <div
        className="rounded-md border px-2.5 py-1.5 text-sm tabular-nums"
        style={{
          borderColor: 'var(--cockpit-rail)',
          background: 'var(--cockpit-field-bg-readonly)',
          color: 'var(--cockpit-ink)',
          fontFamily: 'ui-monospace, monospace',
        }}
      >
        {typeof value === 'number'
          ? value.toLocaleString('en-US', { maximumFractionDigits: 1 })
          : value}
      </div>
    </div>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="block">
      <span
        className="mb-1 flex items-baseline justify-between text-xs font-medium"
        style={{ color: 'var(--cockpit-ink-muted)' }}
      >
        <span>{label}</span>
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-md border px-2.5 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2"
        style={{
          borderColor: 'var(--cockpit-rail)',
          background: 'var(--cockpit-field-bg)',
          color: 'var(--cockpit-ink)',
          fontFamily: 'ui-monospace, monospace',
          // @ts-expect-error custom prop fallback
          '--tw-ring-color': 'var(--cockpit-trace-active)',
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-[12px] font-medium" style={{ color: 'var(--cockpit-ink)' }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border"
        style={{ borderColor: 'var(--cockpit-rail)', accentColor: 'var(--cockpit-trace-active, #4cd2ee)' }}
      />
      <span>{label}</span>
    </label>
  );
}

function ViewModeToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Diagram view mode"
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
