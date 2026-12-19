/**
 * Typical published figures for 50 Hz diesel generating sets, used by the /generators sales desk
 * (owner brief 2026-12-19). One row per maker data sheet read on 2026-12-19: prime rating, fuel at
 * 100 / 75 / 50 % of prime, silent (canopied) set dimensions and dry weight, canopy base tank and DC system.
 * They are typical values for planning: the data sheet of the set quoted governs, and the page says so.
 *
 * Two kinds of gap on the published sheets are handled here, not hidden:
 *  - 1,800 kVA: 139 L/h at 50 % works out at 0.193 L/kWh, far below every neighbour, so the row is left out.
 *  - Rows with no weight on the sheet are kept for fuel only (canopy null).
 */
export interface SetRow {
  /** Prime kVA and kW. */
  kva: number;
  kw: number;
  /** Fuel, litres per hour at 100, 75 and 50 % of prime. */
  lph: readonly [number, number, number];
  /** Silent set: length, width, height mm; dry weight kg; base tank litres. null when the sheet gives no weight. */
  canopy: { l: number; w: number; h: number; kg: number; tankL: number } | null;
  /** Noise of the silent set, dB(A) at 7 m, where the sheet gives it. */
  dba7?: number;
  vdc: 12 | 24;
}
const c = (l: number, w: number, h: number, kg: number, tankL: number) => ({ l, w, h, kg, tankL });

export const SET_ROWS: readonly SetRow[] = [
  { kva: 13, kw: 10.4, lph: [3.67, 2.79, 2.04], canopy: c(1851, 910, 1180, 565, 50), dba7: 66.5, vdc: 12 },
  { kva: 20, kw: 16, lph: [5.3, 4, 2.9], canopy: c(1851, 906, 1149, 615, 38), dba7: 64.8, vdc: 12 },
  { kva: 25, kw: 20, lph: [6, 4.8, 3.5], canopy: null, vdc: 12 },
  { kva: 30, kw: 24, lph: [7.1, 5.4, 3.9], canopy: c(2102, 1026, 1290, 880, 80), dba7: 72.1, vdc: 12 },
  { kva: 35, kw: 28, lph: [8.5, 6.1, 4.3], canopy: null, vdc: 12 },
  { kva: 45, kw: 36, lph: [10.52, 7.98, 5.58], canopy: c(2102, 1026, 1290, 960, 80), dba7: 67.5, vdc: 12 },
  { kva: 60, kw: 48, lph: [14, 11, 7], canopy: c(3105, 1107, 1803, 1320, 240), vdc: 24 },
  { kva: 66, kw: 52.8, lph: [14.8, 11.2, 8], canopy: c(2472, 1006, 1537, 1165, 130), dba7: 66.7, vdc: 12 },
  { kva: 80, kw: 64, lph: [18.7, 14, 9.7], canopy: c(3105, 1107, 1803, 1380, 240), dba7: 64.3, vdc: 12 },
  { kva: 100, kw: 80, lph: [25, 18, 12], canopy: c(3105, 1107, 1803, 1620, 240), dba7: 73, vdc: 12 },
  { kva: 136, kw: 108.8, lph: [35, 27, 18], canopy: c(3915, 1356, 2241, 2275, 470), vdc: 12 },
  { kva: 155, kw: 124, lph: [37, 29, 19], canopy: c(3915, 1356, 2241, 2305, 470), dba7: 71.4, vdc: 12 },
  { kva: 200, kw: 160, lph: [45, 36, 26], canopy: null, vdc: 24 },
  { kva: 250, kw: 200, lph: [56.9, 41.5, 28.1], canopy: c(3915, 1356, 2241, 3180, 470), dba7: 75.3, vdc: 12 },
  { kva: 300, kw: 240, lph: [63, 46, 31], canopy: c(3915, 1356, 2241, 3485, 470), vdc: 24 },
  { kva: 350, kw: 280, lph: [71, 54, 37], canopy: c(4753, 1606, 2500, 4215, 850), dba7: 77.4, vdc: 24 },
  { kva: 400, kw: 320, lph: [81, 62, 42], canopy: c(4753, 1606, 2500, 4260, 850), dba7: 79.2, vdc: 24 },
  { kva: 500, kw: 400, lph: [101, 80, 56], canopy: c(4753, 1606, 2500, 4860, 850), dba7: 76.7, vdc: 24 },
  { kva: 600, kw: 480, lph: [123, 90, 61], canopy: c(5410, 1860, 2650, 5670, 1150), dba7: 80.3, vdc: 24 },
  { kva: 638, kw: 510.4, lph: [140, 104, 73], canopy: c(5251, 1606, 2519, 7030, 1000), dba7: 77.9, vdc: 24 },
  { kva: 750, kw: 600, lph: [161, 119, 84], canopy: c(5251, 1606, 2519, 7640, 1000), vdc: 24 },
  { kva: 800, kw: 640, lph: [161, 121, 85], canopy: c(6500, 2200, 2350, 9100, 1100), dba7: 76.5, vdc: 24 },
  { kva: 1000, kw: 800, lph: [209, 161, 113], canopy: c(7500, 2300, 2548, 12250, 1900), dba7: 77.5, vdc: 24 },
  { kva: 1280, kw: 1024, lph: [261, 199, 139], canopy: c(9000, 2270, 2581, 14000, 1900), dba7: 79.4, vdc: 24 },
  { kva: 1500, kw: 1200, lph: [309, 238, 167], canopy: c(9000, 2270, 2581, 15100, 1900), dba7: 83.3, vdc: 24 },
  { kva: 2045, kw: 1636, lph: [394, 291, 200], canopy: c(9000, 2800, 3457, 21100, 2200), dba7: 84.1, vdc: 24 },
  { kva: 2500, kw: 2000, lph: [497, 404, 285], canopy: c(9000, 2800, 3457, 21500, 2200), vdc: 24 },
  { kva: 2750, kw: 2200, lph: [528, 406, 291], canopy: c(11000, 2800, 3888, 25000, 1200), vdc: 24 },
];

/** Every size the desk offers, 10 to 3,000 kVA prime. Contains every ladder size the sizing engine returns from 10 kVA up. */
export const DESK_SIZES: readonly number[] = [
  10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300, 312, 375, 400, 500, 625, 750, 800, 1000, 1250, 1500, 2000, 2500, 3000,
];

export const RATED_PF = 0.8;
const PCT = [100, 75, 50] as const;

/** Litres per kWh at 100 / 75 / 50 % load for any size: interpolated between the neighbouring published sets. */
export function litresPerKwh(kva: number): [number, number, number] {
  const per = (r: SetRow) => r.lph.map((l, i) => l / (r.kw * (PCT[i] / 100)));
  const hi = SET_ROWS.findIndex((r) => r.kva >= kva);
  if (hi === 0) return per(SET_ROWS[0]) as [number, number, number];
  if (hi < 0) return per(SET_ROWS[SET_ROWS.length - 1]) as [number, number, number];
  const a = SET_ROWS[hi - 1], b = SET_ROWS[hi];
  const t = (kva - a.kva) / (b.kva - a.kva);
  const pa = per(a), pb = per(b);
  return pa.map((v, i) => v + t * (pb[i] - v)) as [number, number, number];
}

/** Litres per hour at 100 / 75 / 50 % of the prime rating. */
export function fuelTable(kva: number): [number, number, number] {
  const kw = kva * RATED_PF;
  return litresPerKwh(kva).map((v, i) => v * kw * (PCT[i] / 100)) as [number, number, number];
}

/**
 * Litres per hour at any load in kW. Between the published points it interpolates; below 50 % it follows the straight
 * line through the 75 % and 50 % points (a diesel set burns fuel just to turn over, so litres per hour do not fall to
 * zero with the load).
 */
export function fuelAtLoad(kva: number, kwLoad: number): number {
  const kw = kva * RATED_PF;
  const [f100, f75, f50] = fuelTable(kva);
  const x = Math.max(0, Math.min(kwLoad, kw)) / kw;
  if (x >= 0.75) return f75 + ((x - 0.75) / 0.25) * (f100 - f75);
  return f50 + ((x - 0.5) / 0.25) * (f75 - f50);
}

/** Dimensions, weight and tank: the smallest published silent set at or above the size (the largest above the range). */
export function canopyFor(kva: number): NonNullable<SetRow['canopy']> & { fromKva: number } {
  const rows = SET_ROWS.filter((r) => r.canopy);
  const r = rows.find((x) => x.kva >= kva) ?? rows[rows.length - 1];
  return { ...(r.canopy as NonNullable<SetRow['canopy']>), fromKva: r.kva };
}

/** DC system of the nearest published set at or above the size, for the control cable. */
export function controlVolts(kva: number): 12 | 24 {
  return (SET_ROWS.find((r) => r.kva >= kva) ?? SET_ROWS[SET_ROWS.length - 1]).vdc;
}
