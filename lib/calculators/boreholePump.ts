/**
 * Borehole pump sizing for the /diagnostics calculator (AdvancedBoreholePumpCalculator), as pure functions so every
 * figure is locked by hand-checked test vectors (tests/regression/diagnostics-calculators-2026-12-06.test.ts).
 *
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md):
 *  - O6: pumping hours were not capped (100 people at 0.5 m³/h showed "45 h/day"), yield 0 gave "KES Infinity", and a
 *    cleared peak factor gave NaN. Now hours are capped at 24 with "demand cannot be met from this borehole", inputs
 *    are validated, and no output is NaN or Infinity (missing figures are null).
 *  - O7: flat unsourced prices (pump KES 25,000/kW, piping 4 × diameter KES/m, tank KES 2/L, panels KES 15,000) are
 *    gone. A price is shown only where the market reference has a row for that item (indicative, dated, cited);
 *    everything else is "Request a quotation".
 *  - O10: it said Hazen-Williams but used Darcy-Weisbach with a fixed friction factor, and left the riser out. Now
 *    Hazen-Williams on riser + delivery pipe, and solar is sized on daily energy as well as on motor input power.
 */
import { marketRow as aquaRow } from '@/lib/pricing/marketRowsAquaScan';
import { marketRow as solarRow } from '@/lib/pricing/marketRowsSolar';
import { citation, MARKET_PRICE_LABEL_SHORT, REQUEST_A_QUOTATION, type MarketRow } from '@/lib/pricing/marketCore';

export const PUMP_TYPES = [
  { type: 'Submersible (AC)', efficiency: 0.65 },
  { type: 'Submersible (Solar DC)', efficiency: 0.75 },
  { type: 'Surface Jet Pump', efficiency: 0.55 },
  { type: 'Helical Rotor (Solar)', efficiency: 0.8 },
] as const;
export const PUMP_EFFICIENCY_LABEL = 'Pump efficiency is a planning assumption for the pump type; the chosen pump’s curve governs.';

/**
 * Surface (jet / centrifugal) pumps lift by suction, and suction is limited by atmospheric pressure. KSB Centrifugal
 * Pump Lexicon, "Geodetic suction lift": the theoretical maximum under ideal conditions is 10.33 m, depending on
 * atmospheric pressure, water temperature and altitude, and "cavitation will occur earlier at a suction lift of
 * approx. 8 m" (suction-line friction and vapour formation). We stop at 7 m at sea level (KSB's approx. 8 m less a 1 m
 * margin for the pump's own NPSH requirement) and take off the fall in atmospheric head with altitude:
 *   atmospheric head (m water) = 101,325 × (1 − 2.25577e-5 × z)^5.25588 / (1,000 × 9.80665)   (ISA standard atmosphere)
 *   z = 0: 10.332 m; z = 1,700 m: 8.413 m
 *   limit = 7 − (10.332 − head(z)); at 1,700 m: 7 − 1.919 = 5.08 m
 * Review of e1c68a4d: the calculator sized and priced a surface pump for any lift.
 */
export const SURFACE_SUCTION_LIMIT_SEA_LEVEL_M = 7;
export const SURFACE_PUMP_TYPES: ReadonlyArray<string> = ['Surface Jet Pump'];
export function atmosphericHead_m(altitude_m: number): number {
  const z = Number.isFinite(altitude_m) ? Math.min(5000, Math.max(0, altitude_m)) : 0;
  return (101325 * Math.pow(1 - 2.25577e-5 * z, 5.25588)) / (1000 * 9.80665);
}
export function surfaceSuctionLimit_m(altitude_m: number): number {
  return SURFACE_SUCTION_LIMIT_SEA_LEVEL_M - (atmosphericHead_m(0) - atmosphericHead_m(altitude_m));
}

/** Nominal pipe sizes and the internal diameter used (mm). */
export const PIPE_SIZES = [
  { size: '1"', diameter: 25 }, { size: '1.25"', diameter: 32 }, { size: '1.5"', diameter: 40 }, { size: '2"', diameter: 50 },
  { size: '2.5"', diameter: 63 }, { size: '3"', diameter: 75 }, { size: '4"', diameter: 100 },
] as const;

/** Hazen-Williams C for HDPE / uPVC rising main (the same value as the AquaScan well-design engine). */
export const HW_C_PLASTIC = 150;
/** Minor losses (fittings, valves) as a share of pipe friction: planning assumption. */
export const MINOR_LOSS_SHARE = 0.1;
/** Submersible pump set below the pumping water level by this much when no setting depth is given (m). */
export const DEFAULT_SUBMERGENCE_M = 5;

/** IEC 60072-1 motor ratings from the smallest common 4-inch submersible motor (kW). */
export const MOTOR_SIZES_KW = [0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30];
export const MOTOR_SIZING_MARGIN = 1.1;
export const ASSUMED_MOTOR_EFFICIENCY = 0.8;

/** Solar planning assumptions (labelled on screen): module size of market row C1 and a system performance ratio. */
export const PANEL_W = 550;
export const SOLAR_PERFORMANCE_RATIO = 0.75;

export const WATER_USE_L = { person: 150, cattle: 50, goat: 10, per100Birds: 30, dripPerHa: 25000, sprinklerPerHa: 40000, gardenPerM2: 5 } as const;

export interface PumpDemand {
  people: number; cattle: number; goats: number; poultry: number;
  irrigationHectares: number; irrigationType: string; gardenArea: number; otherDaily: number;
  peakFactor: number; storageDays: number;
}
export interface PumpBorehole {
  staticLevel: number; dynamicLevel: number; yield: number; pipeLength: number; pipeSize: string; tankElevation: number;
  /** Depth the pump is set at (m below ground); default pumping level + 5 m. The riser is this long. */
  pumpSettingDepth?: number;
  /** Site altitude, m above sea level (lowers the suction limit of a surface pump); default 0 (sea level). */
  altitude_m?: number;
}
export interface PumpConfig {
  pumpType: string; operatingHours: number;
  /** KES per kWh from the customer's bill; null/blank: no running cost is shown. */
  electricityRate?: number | null;
  /** Peak sun hours per day at the site (solar types); default 5, a planning assumption. */
  peakSunHours?: number;
}

export interface PriceLine { item: string; lowKes: number | null; highKes: number | null; text: string; source: string | null }

export interface PumpResult {
  baseDailyL: number; peakDailyL: number; peakFactorUsed: number;
  requiredFlow_m3h: number;
  yieldValid: boolean;
  /** False when the peak daily demand needs more than 24 h of pumping at the yield. */
  demandMet: boolean;
  /** Hours of pumping per day (≤ 24), null when there is no valid yield. */
  pumpingHours: number | null;
  /** m³/day the borehole can give in 24 h at its yield; null without a valid yield. */
  maxDaily_m3: number | null;
  shortfall_m3: number;
  designFlow_m3h: number | null;
  pumpingLevel_m: number; deliveryHead_m: number;
  riserLength_m: number; pipeTotal_m: number;
  frictionLoss_m: number; minorLoss_m: number; totalDynamicHead_m: number;
  velocity_m_s: number | null;
  hydraulic_kW: number | null; shaft_kW: number | null; motor_kW: number | null; input_kW: number | null;
  dailyEnergy_kWh: number | null; monthlyRunningCostKes: number | null;
  solar: { kWp: number; panels: number; basis: string } | null;
  requiredStorageL: number;
  prices: PriceLine[]; pricedLowKes: number; pricedHighKes: number; quotationItems: string[];
  /** True when a surface pump was chosen and the pumping level is beyond its suction limit (nothing sized). */
  surfacePumpTooDeep: boolean; suctionLimit_m: number;
  messages: string[]; notes: string[];
}

const fin = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const nn = (v: unknown) => Math.max(0, fin(v, 0));

/** Hazen-Williams head loss (m), SI: hf = 10.67 · L · Q^1.852 / (C^1.852 · D^4.87), Q in m³/s, D and L in m. */
export function hazenWilliams_m(Q_m3s: number, D_m: number, L_m: number, C = HW_C_PLASTIC): number {
  if (![Q_m3s, D_m, L_m, C].every(Number.isFinite) || Q_m3s <= 0 || D_m <= 0 || L_m <= 0 || C <= 0) return 0;
  return (10.67 * L_m * Math.pow(Q_m3s, 1.852)) / (Math.pow(C, 1.852) * Math.pow(D_m, 4.87));
}

const priceFrom = (item: string, r: MarketRow, qty = 1): PriceLine => ({
  item,
  lowKes: r.lowKes != null ? r.lowKes * qty : null,
  highKes: r.highKes != null ? r.highKes * qty : null,
  text: `${r.lowKes != null ? `KES ${Math.round(r.lowKes * qty).toLocaleString('en-KE')}` : ''}${r.highKes != null ? ` – ${Math.round(r.highKes * qty).toLocaleString('en-KE')}` : ''} (${MARKET_PRICE_LABEL_SHORT}; market reference ${r.id})`,
  source: citation(r),
});
const quote = (item: string): PriceLine => ({ item, lowKes: null, highKes: null, text: REQUEST_A_QUOTATION, source: null });

export function sizeBoreholePump(d: PumpDemand, b: PumpBorehole, c: PumpConfig): PumpResult {
  const messages: string[] = [];
  const notes: string[] = [];

  const pf = fin(d?.peakFactor, NaN);
  const peakFactorUsed = Number.isFinite(pf) && pf >= 1 && pf <= 5 ? pf : 1.5;
  if (peakFactorUsed !== pf) notes.push('Peak factor missing or outside 1 to 5: 1.5 used.');
  const baseDailyL = nn(d?.people) * WATER_USE_L.person + nn(d?.cattle) * WATER_USE_L.cattle + nn(d?.goats) * WATER_USE_L.goat
    + (nn(d?.poultry) / 100) * WATER_USE_L.per100Birds
    + nn(d?.irrigationHectares) * (d?.irrigationType === 'Sprinkler' ? WATER_USE_L.sprinklerPerHa : WATER_USE_L.dripPerHa)
    + nn(d?.gardenArea) * WATER_USE_L.gardenPerM2 + nn(d?.otherDaily);
  const peakDailyL = baseDailyL * peakFactorUsed;
  const peak_m3 = peakDailyL / 1000;

  const hIn = fin(c?.operatingHours, NaN);
  const hours = Number.isFinite(hIn) && hIn > 0 ? Math.min(24, hIn) : 8;
  if (hours !== hIn) notes.push('Operating hours missing or outside 0 to 24: ' + hours + ' h used.');
  const requiredFlow_m3h = peak_m3 / hours;

  const y = fin(b?.yield, NaN);
  const yieldValid = Number.isFinite(y) && y > 0;
  if (!yieldValid) messages.push('Enter the borehole’s tested yield (m³/h, from the pumping test): without it no pumping hours, pump size or running cost can be worked out.');

  let pumpingHours: number | null = null; let designFlow: number | null = null; let demandMet = true; let maxDaily: number | null = null; let shortfall = 0;
  if (yieldValid) {
    maxDaily = y * 24;
    if (requiredFlow_m3h <= y) { designFlow = requiredFlow_m3h; pumpingHours = peak_m3 > 0 ? hours : 0; }
    else {
      designFlow = y;
      const need = peak_m3 / y;
      if (need > 24) {
        demandMet = false; pumpingHours = 24; shortfall = peak_m3 - maxDaily;
        messages.push(`Demand cannot be met from this borehole: it gives at most ${maxDaily.toFixed(1)} m³/day pumping 24 h at its ${y} m³/h yield, and the peak demand is ${peak_m3.toFixed(1)} m³/day (short by ${shortfall.toFixed(1)} m³/day). Reduce the demand, add storage filled on low-demand days, or add a second source.`);
      } else {
        pumpingHours = Math.round(need * 10) / 10;
        messages.push(`The yield (${y} m³/h) is below the ${requiredFlow_m3h.toFixed(2)} m³/h needed in ${hours} h: pump about ${pumpingHours} h a day at the yield instead.`);
      }
    }
  }

  const sIn = nn(b?.staticLevel); const dIn = nn(b?.dynamicLevel);
  const pumpingLevel = Math.max(sIn, dIn);
  if (dIn < sIn) notes.push('The pumping level cannot be above the static level: the static level is used as the pumping level.');
  const setIn = fin(b?.pumpSettingDepth, NaN);
  const riserLength_m = Number.isFinite(setIn) && setIn > 0 ? setIn : pumpingLevel + DEFAULT_SUBMERGENCE_M;
  const pipeTotal_m = riserLength_m + nn(b?.pipeLength);
  const pipe = PIPE_SIZES.find((p) => p.size === b?.pipeSize) ?? PIPE_SIZES[3];
  const D = pipe.diameter / 1000;
  const Qs = designFlow != null ? designFlow / 3600 : 0;
  const frictionLoss_m = hazenWilliams_m(Qs, D, pipeTotal_m);
  const minorLoss_m = frictionLoss_m * MINOR_LOSS_SHARE;
  const totalDynamicHead_m = pumpingLevel + nn(b?.tankElevation) + frictionLoss_m + minorLoss_m;
  const velocity_m_s = designFlow != null ? Qs / (Math.PI * (D / 2) ** 2) : null;

  const pt = PUMP_TYPES.find((p) => p.type === c?.pumpType) ?? PUMP_TYPES[0];
  const suctionLimit_m = surfaceSuctionLimit_m(fin(b?.altitude_m, 0));
  const surfaceTooDeep = SURFACE_PUMP_TYPES.includes(pt.type) && pumpingLevel > suctionLimit_m;
  if (surfaceTooDeep) {
    messages.push(`A surface pump cannot lift from this depth: use a submersible pump. The pumping water level is ${pumpingLevel} m below ground and a surface pump can draw water up only about ${suctionLimit_m.toFixed(1)} m at this altitude (atmospheric pressure limits suction). No surface pump size or price is given.`);
  }
  let hydraulic_kW: number | null = null; let shaft_kW: number | null = null; let motor_kW: number | null = null; let input_kW: number | null = null;
  if (!surfaceTooDeep && designFlow != null && designFlow > 0 && totalDynamicHead_m > 0) {
    hydraulic_kW = (1000 * 9.81 * Qs * totalDynamicHead_m) / 1000;
    shaft_kW = hydraulic_kW / pt.efficiency;
    motor_kW = MOTOR_SIZES_KW.find((m) => m >= shaft_kW! * MOTOR_SIZING_MARGIN - 1e-9) ?? null;
    if (motor_kW == null) messages.push('The duty needs a motor above 30 kW: a specialist pump selection is needed.');
    input_kW = shaft_kW / ASSUMED_MOTOR_EFFICIENCY;
  }
  const dailyEnergy_kWh = input_kW != null && pumpingHours != null ? input_kW * pumpingHours : null;
  const rate = fin(c?.electricityRate, NaN);
  const monthlyRunningCostKes = dailyEnergy_kWh != null && Number.isFinite(rate) && rate > 0 ? dailyEnergy_kWh * 30 * rate : null;

  let solar: PumpResult['solar'] = null;
  if (/solar/i.test(pt.type) && input_kW != null && dailyEnergy_kWh != null) {
    const pshIn = fin(c?.peakSunHours, 5);
    const psh = pshIn > 0 && pshIn <= 12 ? pshIn : 5;
    const kWpEnergy = dailyEnergy_kWh / (psh * SOLAR_PERFORMANCE_RATIO);
    const kWpPower = input_kW / SOLAR_PERFORMANCE_RATIO;
    const kWpNeed = Math.max(kWpEnergy, kWpPower);
    const panels = Math.max(1, Math.ceil((kWpNeed * 1000) / PANEL_W - 1e-9));
    solar = { kWp: (panels * PANEL_W) / 1000, panels, basis: `Daily pumping energy ${dailyEnergy_kWh.toFixed(2)} kWh ÷ (${psh} peak sun hours × ${SOLAR_PERFORMANCE_RATIO} performance ratio) = ${kWpEnergy.toFixed(2)} kWp; the array must also run the motor at full sun: ${input_kW.toFixed(2)} kW ÷ ${SOLAR_PERFORMANCE_RATIO} = ${kWpPower.toFixed(2)} kWp. The larger, in ${PANEL_W} W modules. Peak sun hours and performance ratio are planning assumptions; use your site's figures.` };
    if (pumpingHours != null && pumpingHours > psh + 3) notes.push(`A solar pump runs in daylight only: ${pumpingHours} h of pumping a day is more than a sunny day gives. Plan storage or a hybrid supply.`);
  }

  const requiredStorageL = peakDailyL * Math.max(0, fin(d?.storageDays, 1));

  // Prices (O7): only items with a market-reference row; the rest is a quotation.
  const prices: PriceLine[] = [];
  if (!surfaceTooDeep) {
    if (motor_kW === 1.1 && pt.type === 'Submersible (AC)') prices.push(priceFrom('Submersible AC pump 1.1 kW, 4-inch', aquaRow('B13')));
    else prices.push(quote(`Pump${motor_kW != null ? ` (${motor_kW} kW ${pt.type})` : ''}`));
    prices.push(priceFrom('Pump installation labour (excluding rising main)', aquaRow('B14')));
    prices.push(quote(`Rising main and delivery pipe (${pipeTotal_m.toFixed(0)} m × ${pipe.size})`));
    prices.push(quote('Storage tank'));
  }
  if (solar) {
    prices.push(priceFrom(`Solar modules (${solar.panels} × ${PANEL_W} W)`, solarRow('C1'), solar.panels * PANEL_W));
    prices.push(quote('Solar pump controller, mounting and wiring'));
  }
  const pricedLowKes = prices.reduce((a, p) => a + (p.lowKes ?? 0), 0);
  const pricedHighKes = prices.reduce((a, p) => a + (p.highKes ?? 0), 0);
  const quotationItems = prices.filter((p) => p.lowKes == null && p.highKes == null).map((p) => p.item);

  return {
    baseDailyL, peakDailyL, peakFactorUsed, requiredFlow_m3h, yieldValid, demandMet, pumpingHours, maxDaily_m3: maxDaily, shortfall_m3: shortfall,
    designFlow_m3h: designFlow, pumpingLevel_m: pumpingLevel, deliveryHead_m: nn(b?.tankElevation), riserLength_m, pipeTotal_m, frictionLoss_m, minorLoss_m, totalDynamicHead_m, velocity_m_s,
    hydraulic_kW, shaft_kW, motor_kW, input_kW, dailyEnergy_kWh, monthlyRunningCostKes, solar, requiredStorageL,
    prices, pricedLowKes, pricedHighKes, quotationItems, surfacePumpTooDeep: surfaceTooDeep, suctionLimit_m: suctionLimit_m, messages, notes,
  };
}
