/**
 * Generator sizing for the /diagnostics calculator (AdvancedGeneratorCalculator), as pure functions so every figure
 * is locked by hand-checked test vectors (tests/regression/diagnostics-calculators-2026-12-06.test.ts).
 *
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md):
 *  - O5: the minimum size already carried the safety margin; "Optimal" then added another 20 % and rounded UP to the
 *    next 10 kVA, so two 1 HP pumps and lights (1.6 kW running, 9 kVA minimum) were told to buy 20 kVA, about 10 %
 *    load (wet-stacking risk). The load gauge divided kW by kVA. Now: ONE margin, the next size in a ratings ladder,
 *    a light-load warning below 30 % of the rating, and kVA against kVA.
 *  - O9: the derating table is not from a cited standard: it is kept as a labelled planning assumption and
 *    interpolated (it used to jump to the next row, so Nairobi at ~1,660 m got the 2,000 m figure). Fuel is estimated
 *    at the ACTUAL load on the recommended set, not a user-picked load. The diesel price is the dated EPRA row of the
 *    market reference (data/pricing/market-reference-2026-11.json, A19), labelled; other fuels have no sourced price
 *    and no unit-consistent consumption figure, so they are not offered.
 * Every output is finite: invalid input is replaced by its default or clamped, and that is reported in `notes`.
 */

export interface LoadItem {
  watts: number;
  quantity: number;
  /** Starting (inrush) power as a multiple of running power, 1 for resistive loads. */
  startingMultiplier: number;
  priority?: 'critical' | 'essential' | 'non-essential';
}

export interface SizingSettings {
  powerFactor: number;
  /** One sizing margin, %. */
  safetyMargin: number;
  altitude_m: number;
  ambientTemp_C: number;
  runHoursPerDay: number;
  /** KES per litre of diesel; defaults to the dated EPRA Nairobi maximum pump price. */
  dieselPriceKesPerL?: number;
}

/**
 * Generic derating used for PLANNING ONLY. Not taken from a cited standard: the engine maker's derating curve for
 * the specific set governs (many sets carry no derating up to a stated altitude and temperature).
 */
export const DERATING_ASSUMPTION_LABEL = 'Generic planning assumption, not a manufacturer figure: the engine maker’s derating curve for the chosen set governs.';
export const ALTITUDE_DERATING: ReadonlyArray<{ x: number; f: number }> = [
  { x: 0, f: 1.0 }, { x: 500, f: 0.97 }, { x: 1000, f: 0.94 }, { x: 1500, f: 0.91 }, { x: 2000, f: 0.88 }, { x: 2500, f: 0.85 }, { x: 3000, f: 0.82 },
];
export const TEMPERATURE_DERATING: ReadonlyArray<{ x: number; f: number }> = [
  { x: 25, f: 1.0 }, { x: 30, f: 0.98 }, { x: 35, f: 0.96 }, { x: 40, f: 0.94 }, { x: 45, f: 0.91 }, { x: 50, f: 0.88 },
];

/**
 * Ratings ladder used to round the minimum UP to a size a buyer can find (kVA, prime). A common commercial ladder,
 * not a standard: makers' ranges differ, so the supplier's list governs. 312 and 375 kVA are VOLTKA list sizes.
 */
export const GENSET_KVA_LADDER = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 312, 375, 400, 500, 625, 750, 800, 1000, 1250, 1500, 2000, 2500, 3000];

/** Below this share of the rating a diesel set runs too lightly: wet stacking (unburnt fuel and carbon). */
export const LIGHT_LOAD_PCT = 30;

/**
 * Diesel specific fuel consumption, litres per kWh delivered, by load (planning assumption for a small diesel set;
 * the set's own fuel curve governs). Below 25 % load real consumption per kWh is higher than shown.
 */
export const DIESEL_L_PER_KWH: ReadonlyArray<{ x: number; f: number }> = [
  { x: 25, f: 0.30 }, { x: 50, f: 0.26 }, { x: 75, f: 0.24 }, { x: 100, f: 0.28 },
];
export const FUEL_ASSUMPTION_LABEL = 'Specific fuel consumption is a planning assumption for a small diesel set; the set’s own fuel curve governs.';

/** Copied verbatim from market-reference row A19 (the test checks it against the JSON). */
export const DIESEL_PRICE_SOURCE = {
  id: 'A19',
  kesPerL: 227.76,
  label: 'Diesel, EPRA maximum pump price, Nairobi, 15 Nov to 14 Dec 2026',
  basis: 'EPRA monthly pump price review, 14 Nov 2026 (reported), VAT inclusive. Prices outside Nairobi are higher.',
} as const;

const fin = (v: unknown, dflt: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Linear interpolation in a table sorted by x; clamped to the end rows. */
export function interpolate(table: ReadonlyArray<{ x: number; f: number }>, x: number): number {
  if (!Number.isFinite(x) || x <= table[0].x) return table[0].f;
  for (let i = 1; i < table.length; i++) {
    if (x <= table[i].x) {
      const a = table[i - 1]; const b = table[i];
      return a.f + ((x - a.x) / (b.x - a.x)) * (b.f - a.f);
    }
  }
  return table[table.length - 1].f;
}

/** Smallest ladder size ≥ kva, or null above the ladder. */
export function nextGensetSize(kva: number): number | null {
  if (!Number.isFinite(kva) || kva <= 0) return GENSET_KVA_LADDER[0];
  return GENSET_KVA_LADDER.find((s) => s >= kva - 1e-9) ?? null;
}

export interface SizingResult {
  /** Power factor actually used (input, or 0.8 when the input was outside 0.5 to 1). */
  powerFactorUsed: number;
  /** Safety margin actually used, %. */
  safetyMarginUsed: number;
  runningKW: number;
  runningKVA: number;
  /** Running load plus the largest single starting step (one motor starting while the rest run), kW. */
  peakStartKW: number;
  peakStartKVA: number;
  altitudeFactor: number;
  temperatureFactor: number;
  derating: number;
  /** Minimum rating (kVA) = peak start × (1 + margin) / (PF × derating), rounded up to 1 kVA. */
  minimumKVA: number;
  /** Next ladder size ≥ minimum; null above 3,000 kVA (multiple sets, project quotation). */
  recommendedKVA: number | null;
  /** Running kVA as % of the recommended rating (kVA/kVA). */
  loadPct: number | null;
  /** Peak starting kVA as % of the recommended rating. */
  startPct: number | null;
  lightLoad: boolean;
  fuelLPerKWh: number | null;
  fuelLPerHour: number | null;
  fuelLPerDay: number | null;
  fuelLPerMonth: number | null;
  costKesPerHour: number | null;
  costKesPerDay: number | null;
  costKesPerMonth: number | null;
  priority: { critical: number; essential: number; nonEssential: number };
  warnings: string[];
  notes: string[];
}

export function sizeGenerator(loads: ReadonlyArray<LoadItem>, s: SizingSettings): SizingResult | null {
  const notes: string[] = [];
  const warnings: string[] = [];
  const clean = (loads ?? []).map((l) => ({
    w: Math.max(0, fin(l?.watts, 0)) * Math.max(0, Math.floor(fin(l?.quantity, 0))),
    m: Math.max(1, fin(l?.startingMultiplier, 1)),
    p: l?.priority ?? 'essential',
  })).filter((l) => l.w > 0);
  if (clean.length === 0) return null;

  const pfIn = fin(s?.powerFactor, NaN);
  const pf = Number.isFinite(pfIn) && pfIn >= 0.5 && pfIn <= 1 ? pfIn : 0.8;
  if (pf !== pfIn) notes.push(`Power factor ${Number.isFinite(pfIn) ? pfIn : 'blank'} is outside 0.5 to 1; 0.8 used.`);
  const marginIn = fin(s?.safetyMargin, NaN);
  const margin = Number.isFinite(marginIn) ? clamp(marginIn, 0, 100) : 25;
  if (margin !== marginIn) notes.push(`Safety margin ${Number.isFinite(marginIn) ? marginIn : 'blank'}% is outside 0 to 100%; ${margin}% used.`);
  const alt = clamp(fin(s?.altitude_m, 0), 0, 5000);
  const temp = clamp(fin(s?.ambientTemp_C, 25), -20, 60);
  if (alt > 3000) warnings.push('Altitude above 3,000 m is beyond the planning table: the 3,000 m figure is used. Ask the engine maker.');
  if (temp > 50) warnings.push('Ambient above 50 °C is beyond the planning table: the 50 °C figure is used. Ask the engine maker.');
  const hours = clamp(fin(s?.runHoursPerDay, 0), 0, 24);
  const priceIn = fin(s?.dieselPriceKesPerL, DIESEL_PRICE_SOURCE.kesPerL);
  const price = priceIn > 0 ? priceIn : null;

  const runningW = clean.reduce((a, l) => a + l.w, 0);
  const stepW = Math.max(...clean.map((l) => l.w * (l.m - 1)));
  const runningKW = runningW / 1000;
  const peakStartKW = (runningW + stepW) / 1000;
  const runningKVA = runningKW / pf;
  const peakStartKVA = peakStartKW / pf;

  const altitudeFactor = interpolate(ALTITUDE_DERATING, alt);
  const temperatureFactor = interpolate(TEMPERATURE_DERATING, temp);
  const derating = altitudeFactor * temperatureFactor;
  const minimumKVA = Math.ceil((peakStartKW * (1 + margin / 100)) / (pf * derating) - 1e-9);
  const recommendedKVA = nextGensetSize(minimumKVA);
  if (recommendedKVA == null) warnings.push('Above 3,000 kVA: this needs several sets in parallel or a project design. Request a quotation.');

  const loadPct = recommendedKVA ? (runningKVA / recommendedKVA) * 100 : null;
  const startPct = recommendedKVA ? (peakStartKVA / recommendedKVA) * 100 : null;
  const lightLoad = loadPct != null && loadPct < LIGHT_LOAD_PCT;
  if (lightLoad && loadPct != null) {
    warnings.push(`Light load: the running load is about ${Math.round(loadPct)}% of a ${recommendedKVA} kVA set. A diesel set run below about ${LIGHT_LOAD_PCT}% of its rating for long periods suffers wet stacking (unburnt fuel and carbon in the exhaust). The size here is set by motor starting, not by the running load: a soft starter or variable-speed drive on the largest motor, or starting motors one at a time, can allow a smaller set. Plan regular runs at higher load, or ask our engineers.`);
  }

  let fuelLPerKWh: number | null = null;
  if (loadPct != null) {
    fuelLPerKWh = interpolate(DIESEL_L_PER_KWH, loadPct);
    if (loadPct < 25) notes.push('Below 25% load the fuel per kWh is higher than this planning figure; actual consumption will be higher.');
  }
  const fuelLPerHour = fuelLPerKWh != null ? runningKW * fuelLPerKWh : null;
  const fuelLPerDay = fuelLPerHour != null ? fuelLPerHour * hours : null;
  const fuelLPerMonth = fuelLPerDay != null ? fuelLPerDay * 30 : null;
  const cost = (l: number | null) => (l != null && price != null ? l * price : null);

  const prio = (p: string) => clean.filter((l) => l.p === p).reduce((a, l) => a + l.w, 0) / 1000;

  return {
    powerFactorUsed: pf, safetyMarginUsed: margin,
    runningKW, runningKVA, peakStartKW, peakStartKVA,
    altitudeFactor, temperatureFactor, derating,
    minimumKVA, recommendedKVA, loadPct, startPct, lightLoad,
    fuelLPerKWh, fuelLPerHour, fuelLPerDay, fuelLPerMonth,
    costKesPerHour: cost(fuelLPerHour), costKesPerDay: cost(fuelLPerDay), costKesPerMonth: cost(fuelLPerMonth),
    priority: { critical: prio('critical'), essential: prio('essential'), nonEssential: prio('non-essential') },
    warnings, notes,
  };
}
