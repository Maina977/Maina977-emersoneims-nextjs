/**
 * Combination Verifier engine (audit 2026-12-06, C1–C4 and the Verifier minors).
 *
 * What changed, finding by finding:
 *  C1  kW and kVA were summed into one "kVA" figure and then derated again by 0.8 × 0.92, so a
 *      Deye 5 kW + Victron 5 kVA read "10 kVA" and a 5 kW unit alone was credited 3.68 kW.
 *      Now: continuous W = Σ kW-rated × 1000 + Σ kVA-rated × 1000 × pf, with pf stated and
 *      editable. An inverter's rating is already its AC output, so no efficiency is taken off.
 *  C2  Each battery replacement was priced at the SUM of every catalogue battery ≥ half the
 *      quoted kWh (KES 8.1 M of replacements for an 84,000 bank) and the count was
 *      floor(years/life) − 1 (2 for a 3-year life). Now: replacements = ceil(years/life) − 1 when
 *      the life is shorter than the analysis period, each priced at the customer's OWN quoted
 *      battery cost. No quoted battery price → no replacement cost is shown.
 *  C3  "Has a BMS" was true for any product id without "bud". Now it is decided by the chemistry
 *      and the user's BMS answer: lithium (LFP/NMC) needs a BMS; lead-acid has none and is judged
 *      on depth of discharge and life instead.
 *  C4  The named-brand KES catalogue is withdrawn (see lib/hub/marketCheck.ts). The only price
 *      comparison is the sourced, dated, indicative market reference, per matching line.
 *  Minors: battery voltage is checked against the inverter's DC voltage; with no battery and no
 *  UPS the warning says the quote has no backup for the critical loads (no "0 ms" claim).
 */
import { surgeWatts } from '@/lib/hub/upsMath';
import { PERFORMANCE_RATIO, DISCHARGE_PATH_EFFICIENCY } from '@/lib/solar/sizing';
import { priceCheck, type PriceCheck } from '@/lib/hub/marketCheck';

export type Severity = 'danger' | 'warning' | 'info' | 'success';
export type Category = 'inverter' | 'battery' | 'panel' | 'ups' | 'generator' | 'other';
export type Chemistry = 'lfp' | 'nmc' | 'agm' | 'gel' | 'flooded';
export type BmsAnswer = 'integrated' | 'external' | 'none' | 'unknown';

export const CHEMISTRY_LABEL: Record<Chemistry, string> = { lfp: 'LiFePO₄ (LFP)', nmc: 'Lithium NMC', agm: 'Lead-acid AGM', gel: 'Lead-acid gel', flooded: 'Lead-acid flooded' };
export const isLithium = (c: Chemistry) => c === 'lfp' || c === 'nmc';

/**
 * Usable depth of discharge by chemistry: ASSUMED PRACTICE (the same table as the Smart Sizing
 * simulator's CHEM_DOD; gel as AGM), shown as "assumed" and replaced by the data-sheet value.
 */
export const ASSUMED_DOD: Record<Chemistry, number> = { lfp: 0.9, nmc: 0.85, agm: 0.5, gel: 0.5, flooded: 0.4 };
/**
 * Battery service life in years when the user enters none: ASSUMPTIONS carried from the previous
 * Verifier (lithium 8, lead-acid 3), shown as such. The warranty or the cycle life ÷ cycles per year
 * from the data sheet replaces them.
 */
export const ASSUMED_LIFE_YEARS: Record<Chemistry, number> = { lfp: 8, nmc: 8, agm: 3, gel: 3, flooded: 3 };

export interface Appliance { id: string; label: string; watts: number; hoursPerDay: number; qty: number; critical: boolean; startMult: number }

export interface QuoteLine {
  id: string;
  category: Category;
  description: string;
  qty: number;
  /** Price per unit as quoted, KES; null when the quote gives none. */
  unitPriceKes: number | null;
  /** Inverter / UPS / generator rating per unit, with its unit. */
  rating?: number | null;
  ratingUnit?: 'kW' | 'kVA';
  /** Inverter: DC battery voltage it takes, V; surge rating kW (data sheet); type. */
  dcV?: number | null;
  surgeKw?: number | null;
  inverterType?: 'hybrid' | 'off-grid' | 'grid-tie' | 'unknown';
  /** Battery: per-unit nominal V and Ah, chemistry, BMS answer, expected life (years). */
  unitV?: number | null;
  unitAh?: number | null;
  chemistry?: Chemistry;
  bms?: BmsAnswer;
  lifeYears?: number | null;
  /** Panel: module watts. */
  panelW?: number | null;
}

export interface Settings {
  /** Power factor applied to kVA-rated inverters/UPS to get kW. */
  pf: number;
  /** Peak sun hours, kWh/m²/day. */
  psh: number;
  /** Share of the daily energy used after dark, 0–1. */
  nightShare: number;
  analysisYears: number;
  /** User's grid tariff, KES/kWh; null = not entered (no grid cost shown). */
  tariffKesPerKwh: number | null;
  budgetKes: number | null;
}

export interface Finding { severity: Severity; title: string; detail: string }

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const posq = (x: unknown) => (fin(x) && x > 0 ? x : 0);

export function applianceTotals(apps: Appliance[]) {
  const valid = apps.filter((a) => fin(a.watts) && a.watts > 0 && fin(a.qty) && a.qty > 0);
  const runningW = valid.reduce((s, a) => s + a.watts * a.qty, 0);
  const criticalW = valid.filter((a) => a.critical).reduce((s, a) => s + a.watts * a.qty, 0);
  const dailyKwh = valid.reduce((s, a) => s + (a.watts * a.qty * Math.min(24, Math.max(0, posq(a.hoursPerDay)))) / 1000, 0);
  const startW = surgeWatts(valid.map((a) => ({ watts: a.watts, qty: a.qty, startMult: fin(a.startMult) && a.startMult >= 1 ? a.startMult : 1 })));
  return { runningW, criticalW, dailyKwh, startW };
}

/** Continuous AC watts of rated equipment: kW ratings as they are, kVA ratings × pf (C1). */
export function continuousW(lines: QuoteLine[], category: 'inverter' | 'ups', pf: number): number {
  return lines.filter((l) => l.category === category).reduce((s, l) => {
    const r = posq(l.rating) * posq(l.qty) * 1000;
    return s + (l.ratingUnit === 'kVA' ? r * pf : r);
  }, 0);
}

export const batteryUnitKwh = (l: QuoteLine) => (posq(l.unitV) * posq(l.unitAh)) / 1000;

/** Replacements of a part with `lifeYears` life within `years` (bought new at year 0). 3 y in 10 → 3; 8 → 1; 10 → 0. */
export function replacementCount(years: number, lifeYears: number): number {
  if (!(fin(years) && years > 0 && fin(lifeYears) && lifeYears > 0)) return 0;
  if (lifeYears >= years) return 0;
  return Math.ceil(years / lifeYears - 1e-9) - 1;
}

/**
 * Battery bank voltage against the inverter's DC input: the units must form whole series strings
 * at the inverter voltage. 4 × 12 V on 48 V: 1 string ✓; 3 × 12 V on 48 V: ✗; 1 × 51.2 V on 48 V: ✓
 * (a 48 V-class lithium module is 48–51.2 V nominal).
 */
export function batteryVoltageCheck(dcV: number, unitV: number, qty: number): { ok: boolean; series: number; strings: number; text: string } {
  // Whole units in series whose nominal sum is within 8 % of the bus: lithium modules are
  // 12.8 / 25.6 / 51.2 V on 12 / 24 / 48 V buses (51.2 ÷ 48 = 1.067).
  const series = Math.max(1, Math.round(dcV / unitV));
  if (!(dcV > 0 && unitV > 0) || Math.abs(series * unitV - dcV) / dcV > 0.08) {
    return { ok: false, series: 0, strings: 0, text: `${unitV} V units cannot make ${dcV} V in series (${(dcV / unitV).toFixed(2)} units).` };
  }
  if (qty % series !== 0) {
    return { ok: false, series, strings: Math.floor(qty / series), text: `${qty} units of ${unitV} V do not make whole strings of ${series} for ${dcV} V.` };
  }
  return { ok: true, series, strings: qty / series, text: `${qty / series} string(s) of ${series} × ${unitV} V for ${dcV} V.` };
}

export interface VerifierResult {
  findings: Finding[];
  verdict: 'no-problems-found' | 'caveats' | 'will-not-work';
  apps: ReturnType<typeof applianceTotals>;
  inverterContW: number;
  inverterSurgeW: number | null;
  upsContW: number;
  batteryKwh: number;
  usableBatteryKwh: number;
  nightKwh: number;
  pvKwp: number;
  pvDailyKwh: number;
  quotedKes: number;
  unpricedLines: number;
  prices: Array<{ lineId: string; check: PriceCheck }>;
  required: { inverterKw: number; surgeKw: number; batteryNominalKwh: number; pvKwp: number };
  lifecycle: Lifecycle;
}

export interface Lifecycle {
  years: number;
  capexKes: number | null;
  batteryReplacements: number;
  batteryReplacementKes: number | null;
  batteryLifeYears: number | null;
  batteryLifeAssumed: boolean;
  gridKesPerYear: number | null;
  totalKes: number | null;
  notes: string[];
}

export function verify(apps: Appliance[], lines: QuoteLine[], s: Settings): VerifierResult {
  const f: Finding[] = [];
  // Out-of-range settings fall back to the stated defaults, and a note says which value was used
  // (review 2026-12-06: the replacement used to be silent).
  const pf = fin(s.pf) && s.pf >= 0.5 && s.pf <= 1 ? s.pf : 0.8;
  const psh = fin(s.psh) && s.psh > 0 && s.psh <= 9 ? s.psh : 5;
  const nightShare = fin(s.nightShare) && s.nightShare >= 0 && s.nightShare <= 1 ? s.nightShare : 0.5;
  const years = fin(s.analysisYears) && s.analysisYears >= 1 && s.analysisYears <= 30 ? Math.round(s.analysisYears) : 10;
  if (pf !== s.pf) f.push({ severity: 'info', title: 'Power factor setting not used', detail: `The power factor must be between 0.5 and 1; ${fin(s.pf) ? s.pf : 'blank'} was entered, so ${pf} is used.` });
  if (psh !== s.psh) f.push({ severity: 'info', title: 'Peak sun hours setting not used', detail: `Peak sun hours must be more than 0 and at most 9; ${fin(s.psh) ? s.psh : 'blank'} was entered, so ${psh} is used.` });
  if (nightShare !== s.nightShare) f.push({ severity: 'info', title: 'Night-time share setting not used', detail: `The share of energy used after dark must be 0 to 100 %; ${fin(s.nightShare) ? Math.round(s.nightShare * 100) : 'blank'} % was entered, so ${Math.round(nightShare * 100)} % is used.` });
  if (years !== s.analysisYears) f.push({ severity: 'info', title: 'Analysis period adjusted', detail: `The analysis period must be a whole number of years from 1 to 30; ${fin(s.analysisYears) ? s.analysisYears : 'blank'} was entered, so ${years} years is used.` });
  const a = applianceTotals(apps);
  const ql = lines.filter((l) => fin(l.qty) && l.qty > 0);

  // 1. Inverter power (C1)
  const inverters = ql.filter((l) => l.category === 'inverter');
  const inverterContW = continuousW(ql, 'inverter', pf);
  const upsContW = continuousW(ql, 'ups', pf);
  const allSurge = inverters.length > 0 && inverters.every((l) => posq(l.surgeKw) > 0);
  const inverterSurgeW = allSurge ? inverters.reduce((t, l) => t + posq(l.surgeKw) * l.qty * 1000, 0) : null;
  if (inverters.some((l) => !(posq(l.rating) > 0))) f.push({ severity: 'warning', title: 'Inverter rating missing', detail: 'Enter the continuous rating (kW or kVA) of every inverter line; a line without one counts as 0.' });
  if (inverters.length > 0 && a.runningW > 0 && inverterContW < a.runningW) {
    f.push({ severity: 'danger', title: 'Inverter too small for the running load', detail: `Loads run at ${(a.runningW / 1000).toFixed(2)} kW together; the quoted inverter(s) give ${(inverterContW / 1000).toFixed(2)} kW continuous (kVA ratings × pf ${pf}).` });
  }
  if (inverters.length > 0 && a.startW > a.runningW) {
    if (inverterSurgeW === null) f.push({ severity: 'info', title: 'Starting surge not checked', detail: `The loads need about ${(a.startW / 1000).toFixed(2)} kW while the largest motor starts. Enter the inverter's surge rating (kW, from its data sheet) to check it.` });
    else if (inverterSurgeW < a.startW) f.push({ severity: 'warning', title: 'Motor starting surge above the inverter surge rating', detail: `Starting demand ${(a.startW / 1000).toFixed(2)} kW > inverter surge ${(inverterSurgeW / 1000).toFixed(2)} kW. Expect overload trips when the motor starts.` });
  }

  // 2. Batteries: voltage, BMS, energy (C3 + minor)
  const batteries = ql.filter((l) => l.category === 'battery');
  let batteryKwh = 0;
  let usableBatteryKwh = 0;
  for (const b of batteries) {
    const kwh = batteryUnitKwh(b) * b.qty;
    const chem: Chemistry = b.chemistry ?? 'lfp';
    batteryKwh += kwh;
    usableBatteryKwh += kwh * ASSUMED_DOD[chem];
    if (!(batteryUnitKwh(b) > 0)) f.push({ severity: 'warning', title: 'Battery size missing', detail: `"${b.description || 'Battery line'}": enter the unit voltage and Ah so its energy can be counted.` });
    if (isLithium(chem) && b.bms === 'none') f.push({ severity: 'danger', title: 'Lithium battery without a BMS', detail: `"${b.description || 'Battery line'}" is ${CHEMISTRY_LABEL[chem]} with no battery management system. Lithium cells must have one (over-charge, over-discharge and temperature protection).` });
    if (isLithium(chem) && (b.bms === 'unknown' || b.bms === undefined)) f.push({ severity: 'warning', title: 'BMS not stated for a lithium battery', detail: `Ask the supplier to confirm in writing that "${b.description || 'the battery'}" has a BMS and that it communicates with the quoted inverter.` });
    for (const inv of inverters) {
      if (!(posq(inv.dcV) > 0) || !(posq(b.unitV) > 0)) continue;
      const c = batteryVoltageCheck(inv.dcV as number, b.unitV as number, b.qty);
      if (!c.ok) f.push({ severity: 'danger', title: 'Battery voltage does not match the inverter', detail: c.text });
    }
  }
  if (batteries.length > 0 && inverters.length > 0 && inverters.every((i) => !(posq(i.dcV) > 0))) f.push({ severity: 'info', title: 'Battery voltage not checked', detail: 'Enter the inverter’s DC battery voltage (12, 24, 48 V or the high-voltage range) to check the bank matches it.' });
  const nightKwh = a.dailyKwh * nightShare;
  const deliverable = usableBatteryKwh * DISCHARGE_PATH_EFFICIENCY;
  if (batteryKwh > 0 && nightKwh > 0 && deliverable < nightKwh) {
    f.push({ severity: 'warning', title: 'Battery smaller than the night-time energy', detail: `About ${nightKwh.toFixed(1)} kWh is used after dark (${Math.round(nightShare * 100)} % of the day, your setting); the bank delivers about ${deliverable.toFixed(1)} kWh (usable depth × ${DISCHARGE_PATH_EFFICIENCY} discharge efficiency).` });
  }
  if (a.criticalW > 0 && batteryKwh === 0 && upsContW === 0) {
    f.push({ severity: 'warning', title: 'No backup for the critical loads in this quote', detail: `${(a.criticalW / 1000).toFixed(2)} kW of loads are marked critical, but the quote has no battery and no UPS: they stop when the supply fails.` });
  }
  if (a.criticalW > 0 && upsContW > 0 && upsContW < a.criticalW) {
    f.push({ severity: 'danger', title: 'UPS too small for the critical loads', detail: `Critical loads ${(a.criticalW / 1000).toFixed(2)} kW; UPS ${(upsContW / 1000).toFixed(2)} kW continuous.` });
  }

  // 3. PV
  const pvKwp = ql.filter((l) => l.category === 'panel').reduce((t, l) => t + (posq(l.panelW) * l.qty) / 1000, 0);
  const pvDailyKwh = pvKwp * psh * PERFORMANCE_RATIO;
  if (pvKwp > 0 && a.dailyKwh > 0 && pvDailyKwh < a.dailyKwh) {
    f.push({ severity: 'info', title: 'Solar array below the daily demand', detail: `About ${pvDailyKwh.toFixed(1)} kWh/day (${pvKwp.toFixed(2)} kWp × ${psh} sun hours × ${PERFORMANCE_RATIO} performance ratio) against ${a.dailyKwh.toFixed(1)} kWh/day used: the grid or a generator supplies the rest.` });
  }

  // 4. Prices: only sourced, dated, indicative references (C4)
  const prices: VerifierResult['prices'] = [];
  for (const l of ql) {
    const pc = priceCheck({ category: l.category, unitPriceKes: l.unitPriceKes, panelW: l.panelW, chemistry: l.chemistry, unitV: l.unitV, unitAh: l.unitAh, inverterKw: l.ratingUnit === 'kW' ? l.rating : null, inverterType: l.inverterType, dcV: l.dcV });
    if (pc) prices.push({ lineId: l.id, check: pc });
    if (pc?.position === 'above') f.push({ severity: 'info', title: 'Price above the indicative market range', detail: `"${l.description || l.category}": ${pc.text} Ask the supplier what the extra covers.` });
    if (pc?.position === 'below') f.push({ severity: 'info', title: 'Price below the indicative market range', detail: `"${l.description || l.category}": ${pc.text} Confirm the model, condition and warranty in writing.` });
  }
  const priced = ql.filter((l) => fin(l.unitPriceKes) && (l.unitPriceKes as number) >= 0);
  const quotedKes = priced.reduce((t, l) => t + (l.unitPriceKes as number) * l.qty, 0);
  const unpricedLines = ql.length - priced.length;
  if (fin(s.budgetKes) && s.budgetKes > 0 && quotedKes > s.budgetKes) {
    f.push({ severity: 'warning', title: 'Quote above your budget', detail: `KES ${Math.round(quotedKes).toLocaleString('en-KE')} against your budget of KES ${Math.round(s.budgetKes).toLocaleString('en-KE')}.` });
  }

  // 5. What a right-sized system needs (no prices)
  const required = {
    inverterKw: a.runningW / 1000,
    surgeKw: a.startW / 1000,
    batteryNominalKwh: nightKwh > 0 ? nightKwh / (ASSUMED_DOD.lfp * DISCHARGE_PATH_EFFICIENCY) : 0,
    pvKwp: a.dailyKwh > 0 ? a.dailyKwh / (psh * PERFORMANCE_RATIO) : 0,
  };

  // 6. Lifecycle (C2)
  const notes: string[] = [];
  const batteryCostKes = batteries.every((b) => fin(b.unitPriceKes)) && batteries.length > 0 ? batteries.reduce((t, b) => t + (b.unitPriceKes as number) * b.qty, 0) : null;
  const lifeEntered = batteries.length > 0 && batteries.every((b) => fin(b.lifeYears) && (b.lifeYears as number) > 0);
  const batteryLifeYears = batteries.length === 0 ? null : Math.min(...batteries.map((b) => (fin(b.lifeYears) && (b.lifeYears as number) > 0 ? (b.lifeYears as number) : ASSUMED_LIFE_YEARS[b.chemistry ?? 'lfp'])));
  const batteryReplacements = batteryLifeYears === null ? 0 : replacementCount(years, batteryLifeYears);
  let batteryReplacementKes: number | null = 0;
  if (batteryReplacements > 0) {
    if (batteryCostKes === null) { batteryReplacementKes = null; notes.push('Enter the quoted battery price to cost its replacements.'); }
    else batteryReplacementKes = batteryReplacements * batteryCostKes;
  }
  const annualKwh = a.dailyKwh * 365;
  const gridKesPerYear = fin(s.tariffKesPerKwh) && s.tariffKesPerKwh > 0 ? Math.max(0, annualKwh - pvDailyKwh * 365) * s.tariffKesPerKwh : null;
  if (gridKesPerYear === null) notes.push('Enter your tariff (your bill total ÷ its kWh) to include the energy still bought from the grid.');
  const capexKes = ql.length > 0 && unpricedLines === 0 ? quotedKes : null;
  if (capexKes === null && ql.length > 0) notes.push(`${unpricedLines} quote line(s) have no price, so no total is shown.`);
  const totalKes = capexKes !== null && batteryReplacementKes !== null && gridKesPerYear !== null ? capexKes + batteryReplacementKes + gridKesPerYear * years : null;

  const verdict: VerifierResult['verdict'] = f.some((x) => x.severity === 'danger') ? 'will-not-work' : f.some((x) => x.severity === 'warning') ? 'caveats' : 'no-problems-found';
  const order: Record<Severity, number> = { danger: 0, warning: 1, info: 2, success: 3 };
  f.sort((x, y) => order[x.severity] - order[y.severity]);
  return {
    findings: f, verdict, apps: a, inverterContW, inverterSurgeW, upsContW, batteryKwh, usableBatteryKwh, nightKwh, pvKwp, pvDailyKwh,
    quotedKes, unpricedLines, prices, required,
    lifecycle: { years, capexKes, batteryReplacements, batteryReplacementKes, batteryLifeYears, batteryLifeAssumed: batteries.length > 0 && !lifeEntered, gridKesPerYear, totalKes, notes },
  };
}
