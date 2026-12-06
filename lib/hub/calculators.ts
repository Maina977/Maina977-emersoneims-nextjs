/**
 * Engineering calculators added to the Solar & UPS hub (owner directive 2026-12-06).
 *
 * Each one reuses an engine that the 2026-12-06 audit checked by hand where one exists:
 *  - battery bank:   lib/solar/sizing.ts nominalBatteryKwh (usable ÷ (DoD × discharge efficiency)),
 *                    the same equation as the SolarGenius battery sizing wizard (IEEE 1561 form);
 *  - inverter:       lib/hub/upsMath.ts surgeWatts (everything running + the largest group's inrush);
 *  - UPS runtime:    lib/hub/upsMath.ts upsRuntimeMinutes for the first-order figure, plus the
 *                    Peukert rate correction for lead-acid at high current;
 *  - hybrid fuel:    hours of generator running displaced by solar energy × the set's measured L/h,
 *                    CO₂ at DIESEL_CO2_KG_PER_L (lib/solar/sizing.ts).
 * Every default is an assumption shown on screen; data-sheet values replace them.
 */
import { nominalBatteryKwh, DIESEL_CO2_KG_PER_L, PERFORMANCE_RATIO } from '@/lib/solar/sizing';
import { surgeWatts, upsRuntimeMinutes } from '@/lib/hub/upsMath';

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/* ───────────────────────── battery bank ───────────────────────── */

export interface BatteryBankInput {
  /** AC energy the battery must deliver per day of autonomy, kWh. */
  dailyKwh: number;
  autonomyDays: number;
  /** Usable depth of discharge, 0–1 (battery data sheet). */
  dod: number;
  /** Battery-to-load efficiency (battery discharge × inverter), 0–1. */
  dischargeEff: number;
  /** Capacity available at the site's lowest battery temperature ÷ rated capacity, 0–1 (data sheet curve). 1 = no correction. */
  tempFactor: number;
  /** End-of-life ageing margin, ≥ 1 (1.25 = sized so the bank still meets the load at 80 % capacity). */
  agingFactor: number;
  systemV: number;
  unitV: number;
  unitAh: number;
}

export interface BatteryBankResult {
  errors: string[];
  nominalKwh: number;
  requiredAh: number;
  series: number;
  parallel: number;
  units: number;
  installedKwh: number;
  usableAcKwh: number;
}

export function batteryBank(i: BatteryBankInput): BatteryBankResult {
  const e: string[] = [];
  if (!(ok(i.dailyKwh) && i.dailyKwh > 0)) e.push('Enter the energy the battery must supply per day (kWh, more than 0).');
  if (!(ok(i.autonomyDays) && i.autonomyDays > 0 && i.autonomyDays <= 10)) e.push('Days of autonomy must be more than 0 and at most 10.');
  if (!(ok(i.dod) && i.dod > 0 && i.dod <= 1)) e.push('Depth of discharge must be between 1 and 100 %.');
  if (!(ok(i.dischargeEff) && i.dischargeEff > 0 && i.dischargeEff <= 1)) e.push('Discharge efficiency must be between 1 and 100 %.');
  if (!(ok(i.tempFactor) && i.tempFactor > 0 && i.tempFactor <= 1.2)) e.push('Temperature capacity factor must be more than 0 and at most 1.2.');
  if (!(ok(i.agingFactor) && i.agingFactor >= 1 && i.agingFactor <= 2)) e.push('Ageing factor must be between 1 and 2.');
  if (!(ok(i.systemV) && i.systemV > 0)) e.push('Enter the system (inverter DC) voltage.');
  if (!(ok(i.unitV) && i.unitV > 0)) e.push('Enter the voltage of one battery unit.');
  if (!(ok(i.unitAh) && i.unitAh > 0)) e.push('Enter the capacity of one battery unit in Ah.');
  const zero: BatteryBankResult = { errors: e, nominalKwh: 0, requiredAh: 0, series: 0, parallel: 0, units: 0, installedKwh: 0, usableAcKwh: 0 };
  if (e.length) return zero;
  const seriesExact = i.systemV / i.unitV;
  const series = Math.round(seriesExact);
  if (Math.abs(seriesExact - series) > 1e-6 || series < 1) {
    return { ...zero, errors: [`${i.systemV} V is not a whole number of ${i.unitV} V units in series (${seriesExact.toFixed(2)}). Choose units whose voltage divides the system voltage.`] };
  }
  const nominalKwh = (nominalBatteryKwh(i.dailyKwh * i.autonomyDays, i.dod, i.dischargeEff) * i.agingFactor) / i.tempFactor;
  const requiredAh = (nominalKwh * 1000) / i.systemV;
  const parallel = Math.max(1, Math.ceil(requiredAh / i.unitAh - 1e-9));
  const units = series * parallel;
  const installedKwh = (units * i.unitV * i.unitAh) / 1000;
  const usableAcKwh = (installedKwh * i.dod * i.dischargeEff * i.tempFactor) / i.agingFactor;
  return { errors: [], nominalKwh, requiredAh, series, parallel, units, installedKwh, usableAcKwh };
}

/* ───────────────────────── inverter sizing ───────────────────────── */

export interface InverterLoad { label: string; watts: number; qty: number; startMult: number }
export interface InverterInput {
  loads: InverterLoad[];
  /** Power factor of the loads as a whole, 0.5–1. */
  loadPf: number;
  /** Design margin on the continuous load, % (headroom for growth and heat). */
  marginPct: number;
  /** Inverter peak ÷ continuous rating for its surge duration, from the data sheet (e.g. 2 for 2 × for 5 s). */
  surgeRatio: number;
}
export interface InverterResult {
  errors: string[];
  runningW: number;
  surgeW: number;
  requiredKw: number;
  requiredKva: number;
  surgeLimitedKw: number;
  recommendedKw: number;
  governedBy: 'continuous' | 'surge' | 'none';
}

export function inverterSizing(i: InverterInput): InverterResult {
  const e: string[] = [];
  const loads = (i.loads ?? []).filter((l) => ok(l.watts) && l.watts > 0 && ok(l.qty) && l.qty > 0).map((l) => ({ ...l, startMult: ok(l.startMult) && l.startMult >= 1 ? l.startMult : 1 }));
  if ((i.loads ?? []).some((l) => ok(l.watts) && l.watts < 0)) e.push('Load watts cannot be negative.');
  if (!(ok(i.loadPf) && i.loadPf >= 0.5 && i.loadPf <= 1)) e.push('Load power factor must be between 0.5 and 1.');
  if (!(ok(i.marginPct) && i.marginPct >= 0 && i.marginPct <= 100)) e.push('Design margin must be 0 to 100 %.');
  if (!(ok(i.surgeRatio) && i.surgeRatio >= 1 && i.surgeRatio <= 5)) e.push('Inverter surge ratio must be between 1 and 5 (from its data sheet).');
  const zero: InverterResult = { errors: e, runningW: 0, surgeW: 0, requiredKw: 0, requiredKva: 0, surgeLimitedKw: 0, recommendedKw: 0, governedBy: 'none' };
  if (e.length) return zero;
  if (loads.length === 0) return { ...zero, errors: ['Add at least one load with watts and quantity.'] };
  const runningW = loads.reduce((a, l) => a + l.watts * l.qty, 0);
  const surgeW = surgeWatts(loads);
  const requiredKw = (runningW * (1 + i.marginPct / 100)) / 1000;
  const requiredKva = requiredKw / i.loadPf;
  const surgeLimitedKw = surgeW / 1000 / i.surgeRatio;
  const recommendedKw = Math.max(requiredKw, surgeLimitedKw);
  return { errors: [], runningW, surgeW, requiredKw, requiredKva, surgeLimitedKw, recommendedKw, governedBy: surgeLimitedKw > requiredKw ? 'surge' : 'continuous' };
}

/* ───────────────────────── UPS / battery runtime ───────────────────────── */

export interface RuntimeInput {
  loadW: number;
  batteryV: number;
  /** Rated capacity at the rated discharge time, Ah. */
  ah: number;
  /** Hours of the rated capacity (20 for C20, 10 for C10). */
  ratedHours: number;
  /** Peukert exponent from the data sheet (1 = no rate effect; lead-acid is typically above 1). */
  peukert: number;
  dod: number;
  efficiency: number;
}
export interface RuntimeResult {
  errors: string[];
  batteryCurrentA: number;
  simpleMin: number;
  peukertMin: number;
}

/**
 * Peukert: time to full discharge t = H × (C ÷ (I × H))^k, I = load ÷ (efficiency × V).
 * The usable share is then t × DoD. Peukert only shortens runtime above the rated current
 * C/H; below it the law extrapolates a gain the battery does not give, so the result is never
 * longer than the first-order (k = 1) figure.
 */
export function batteryRuntime(i: RuntimeInput): RuntimeResult {
  const e: string[] = [];
  if (!(ok(i.loadW) && i.loadW > 0)) e.push('Enter the load in W (more than 0).');
  if (!(ok(i.batteryV) && i.batteryV > 0)) e.push('Enter the battery bank voltage.');
  if (!(ok(i.ah) && i.ah > 0)) e.push('Enter the battery capacity in Ah.');
  if (!(ok(i.ratedHours) && i.ratedHours > 0 && i.ratedHours <= 100)) e.push('Rated discharge time must be between 0 and 100 h (20 for a C20 rating).');
  if (!(ok(i.peukert) && i.peukert >= 1 && i.peukert <= 1.6)) e.push('Peukert exponent must be between 1.0 and 1.6.');
  if (!(ok(i.dod) && i.dod > 0 && i.dod <= 1)) e.push('Depth of discharge must be between 1 and 100 %.');
  if (!(ok(i.efficiency) && i.efficiency > 0 && i.efficiency <= 1)) e.push('Efficiency must be between 1 and 100 %.');
  if (e.length) return { errors: e, batteryCurrentA: 0, simpleMin: 0, peukertMin: 0 };
  const I = i.loadW / (i.efficiency * i.batteryV);
  const simpleMin = upsRuntimeMinutes(i.batteryV * i.ah, i.loadW, i.efficiency, i.dod);
  const fullH = i.ratedHours * Math.pow(i.ah / (I * i.ratedHours), i.peukert);
  const peukertMin = Math.min(simpleMin, fullH * i.dod * 60);
  return { errors: [], batteryCurrentA: I, simpleMin, peukertMin };
}

/* ───────────────────────── generator + solar fuel saving ───────────────────────── */

export interface FuelSavingInput {
  genHoursPerDay: number;
  /** Average load while the generator runs, kW. */
  avgLoadKw: number;
  /** The set's fuel use at that load, L/h: from fuel records (litres bought ÷ hours run) or its data sheet. */
  fuelLph: number;
  pvKwp: number;
  /** Peak sun hours at the site, kWh/m²/day (NASA POWER or the SolarGenius site lookup). */
  psh: number;
  /** Performance ratio; default the calculator's PERFORMANCE_RATIO. */
  pr?: number;
  dieselKesPerL?: number | null;
}
export interface FuelSavingResult {
  errors: string[];
  genKwhPerDay: number;
  solarKwhPerDay: number;
  displacedFraction: number;
  hoursSavedPerDay: number;
  litresPerYear: number;
  kesPerYear: number | null;
  co2KgPerYear: number;
}

export function hybridFuelSaving(i: FuelSavingInput): FuelSavingResult {
  const e: string[] = [];
  const pr = i.pr === undefined ? PERFORMANCE_RATIO : i.pr;
  if (!(ok(i.genHoursPerDay) && i.genHoursPerDay > 0 && i.genHoursPerDay <= 24)) e.push('Generator hours per day must be more than 0 and at most 24.');
  if (!(ok(i.avgLoadKw) && i.avgLoadKw > 0)) e.push('Enter the average load while the generator runs (kW).');
  if (!(ok(i.fuelLph) && i.fuelLph > 0)) e.push('Enter the generator’s fuel use in litres per hour at that load.');
  if (!(ok(i.pvKwp) && i.pvKwp >= 0)) e.push('Enter the solar array size in kWp (0 or more).');
  if (!(ok(i.psh) && i.psh > 0 && i.psh <= 9)) e.push('Peak sun hours must be more than 0 and at most 9.');
  if (!(ok(pr) && pr > 0 && pr <= 1)) e.push('Performance ratio must be between 0 and 1.');
  if (e.length) return { errors: e, genKwhPerDay: 0, solarKwhPerDay: 0, displacedFraction: 0, hoursSavedPerDay: 0, litresPerYear: 0, kesPerYear: null, co2KgPerYear: 0 };
  const genKwhPerDay = i.avgLoadKw * i.genHoursPerDay;
  const solarKwhPerDay = i.pvKwp * i.psh * pr;
  const displacedFraction = Math.min(1, solarKwhPerDay / genKwhPerDay);
  const hoursSavedPerDay = i.genHoursPerDay * displacedFraction;
  const litresPerYear = hoursSavedPerDay * i.fuelLph * 365;
  const price = i.dieselKesPerL;
  const kesPerYear = ok(price) && price > 0 ? litresPerYear * price : null;
  return { errors: [], genKwhPerDay, solarKwhPerDay, displacedFraction, hoursSavedPerDay, litresPerYear, kesPerYear, co2KgPerYear: litresPerYear * DIESEL_CO2_KG_PER_L };
}
