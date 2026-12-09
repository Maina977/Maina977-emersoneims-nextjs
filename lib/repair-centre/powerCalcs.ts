/**
 * Installation calculations for the UPS and inverter reference sections (2026-12-08).
 * Every worked example on /repair-centre/ups and /repair-centre/inverters is computed here, and every result is
 * hand-checked in tests/regression/power-reference-2026-12-08.test.ts.
 *
 * Constants and their sources:
 *  - Copper resistivity at 20 °C: 1/58 Ω·mm²/m = 0.017241 (IEC 60028, International Annealed Copper Standard).
 *  - Three-phase apparent power: S = √3 × U(line-line) × I.
 *  - 19-inch rack unit: 1U = 1.75 in = 44.45 mm; panel width 19 in = 482.6 mm (EIA-310 / IEC 60297).
 * Design factors that are choices, not laws (inverter efficiency, depth of discharge, headroom) are always passed in
 * and shown on the page as assumptions.
 */
export const COPPER_RESISTIVITY_20C = 1 / 58; // Ω·mm²/m
export const RACK_UNIT_MM = 44.45;
export const RACK_PANEL_WIDTH_MM = 482.6;

const r = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

/** DC current drawn from the battery by an inverter delivering `acWatts` at efficiency `eff` (0-1). */
export const dcCurrent = (acWatts: number, batteryV: number, eff: number) => acWatts / (batteryV * eff);

/** Voltage drop on a two-wire DC (or single-phase AC, resistive) run: ΔV = 2 · L · I · ρ / A. L one-way in m. */
export const voltageDrop2Wire = (oneWayM: number, amps: number, mm2: number, rho = COPPER_RESISTIVITY_20C) => (2 * oneWayM * amps * rho) / mm2;

/** Smallest cross-section (mm²) that keeps a two-wire run within `maxDropPct` of `volts`. */
export const minAreaForDrop = (oneWayM: number, amps: number, volts: number, maxDropPct: number, rho = COPPER_RESISTIVITY_20C) =>
  (2 * oneWayM * amps * rho) / (volts * (maxDropPct / 100));

/** Preferred copper cable sizes (IEC 60228 nominal cross-sections, mm²). */
export const IEC_60228_SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
export const nextCableSize = (mm2: number) => IEC_60228_SIZES.find((s) => s >= mm2) ?? null;

/** Battery capacity (Ah) to supply `loadW` for `hours`: Ah = P · t / (V · η · DoD). */
export const batteryAh = (loadW: number, hours: number, batteryV: number, eff: number, dod: number) => (loadW * hours) / (batteryV * eff * dod);

/** Runtime (h) a bank gives: t = Ah · V · η · DoD / P (linear estimate; real batteries give less at high discharge rates). */
export const runtimeHours = (ah: number, batteryV: number, eff: number, dod: number, loadW: number) => (ah * batteryV * eff * dod) / loadW;

/** UPS rating check: the unit must cover both the real power (W) and the apparent power (VA = W / load power factor). */
export function upsCheck(o: { loadW: number; loadPf: number; upsVa: number; upsPf: number; maxLoadingPct: number }) {
  const loadVa = o.loadW / o.loadPf;
  const upsW = o.upsVa * o.upsPf;
  const wPct = (o.loadW / upsW) * 100;
  const vaPct = (loadVa / o.upsVa) * 100;
  return { loadVa: r(loadVa, 0), upsW: r(upsW, 0), wPct: r(wPct, 1), vaPct: r(vaPct, 1), ok: wPct <= o.maxLoadingPct && vaPct <= o.maxLoadingPct };
}

/** Line current: single phase I = S / U; three phase I = S / (√3 · U_LL). */
export const lineCurrent = (va: number, volts: number, phases: 1 | 3) => (phases === 1 ? va / volts : va / (Math.sqrt(3) * volts));

/** Series/parallel battery bank: n in series × m strings. */
export const bank = (cellV: number, cellAh: number, series: number, strings: number) => ({ volts: cellV * series, ah: cellAh * strings, kwh: r((cellV * series * cellAh * strings) / 1000, 2) });

export const round = r;

/* ATS / changeover sizing (2026-12-09). Typical rated currents in makers' transfer-switch ranges (amps). The page tells
 * the reader to confirm against the actual maker's range, utilisation category and short-circuit rating. */
export const ATS_RATINGS = [40, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200];
export const nextAtsRating = (amps: number) => ATS_RATINGS.find((r) => r >= amps) ?? null;
/** Three-phase ATS row for a generator of `kva` at `volts` line-to-line. */
export const atsRow = (kva: number, volts = 400) => {
  const amps = lineCurrent(kva * 1000, volts, 3);
  return { kva, amps, frame: nextAtsRating(amps) as number };
};

/* Repair-hub references (2026-12-09 batch 2). */
/** Synchronous speed (rpm) n = 120 f / p, p = number of poles. */
export const syncSpeed = (hz: number, poles: number) => (120 * hz) / poles;
/** Hydraulic power (W) P = rho g Q H, Q in m3/h, H in m, water rho = 1000 kg/m3, g = 9.81 m/s2. */
export const hydraulicPowerW = (qM3h: number, headM: number) => 1000 * 9.81 * (qM3h / 3600) * headM;
/** Pump affinity laws for a speed change N1 -> N2: flow x r, head x r^2, power x r^3. */
export const affinity = (q: number, h: number, p: number, n1: number, n2: number) => {
  const r = n2 / n1;
  return { q: q * r, h: h * r * r, p: p * r * r * r };
};
/** Module open-circuit voltage at the coldest cell temperature: Voc x [1 + beta (Tmin - 25)], beta in %/degC (negative). */
export const vocAtTemp = (vocStc: number, betaPctPerC: number, tC: number) => vocStc * (1 + (betaPctPerC / 100) * (tC - 25));
