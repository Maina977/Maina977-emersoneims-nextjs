/**
 * Plant Oracle — hydraulic simulator (2026-12-11).
 *
 * Every number here comes from the defining physics, not from a table:
 *   force   F = p · A                    (p in bar, A in cm²  →  F[kN] = p · A / 100)
 *   speed   v = Q / A                    (Q in L/min, A in cm² →  v[m/s] = Q / (6 · A))
 *   pump    Q = Vg · n · ηv              (Vg in cm³/rev, n in rev/min → Q[L/min] = Vg · n · ηv / 1000)
 *   power   P = p · Q                    (P[kW] = p[bar] · Q[L/min] / 600; input power divides by ηt)
 *   motor   T = Vg · Δp / (2π) · ηmh     (T[N·m] = Vg[cm³] · Δp[bar] / (20π) · ηmh); n = Q · 1000 · ηv / Vg
 *   rod-side intensification  p_rod = p · A_bore / A_annulus   (rod port blocked while the cap side is pressurised)
 *   leak from drift  q[mL/min] = drift[mm/min] · A[cm²] / 10
 *
 * Unit checks (hand-worked, pinned in tests/regression/plant-oracle-hydraulics-2026-12-11.test.ts):
 *   100 mm bore: A = π · 10² / 4 = 78.54 cm²; at 200 bar F = 157.08 kN (200 × 10⁵ Pa × 7.854 × 10⁻³ m² = 157 080 N).
 *   100 L/min into 78.54 cm²: v = 100 / (6 × 78.54) = 0.2122 m/s (1.6667 × 10⁻³ m³/s ÷ 7.854 × 10⁻³ m²).
 *   100 cm³/rev at 200 bar: T = 20 000 / 62.832 = 318.3 N·m (200 × 10⁵ × 100 × 10⁻⁶ / 2π).
 *   300 bar × 100 L/min across a relief valve = 50 kW of heat.
 *
 * What it is not: it ignores pipe losses, oil compressibility, valve pressure drops and load
 * dynamics. It gives the theoretical figure a technician compares a measurement with.
 */

export const HYD_SIM_VERSION = 'plant-hyd-sim 1.0.0 (2026-12-11)';

export interface HydInput {
  /** System or relief pressure, bar */
  pressureBar: number;
  /** Pump flow delivered to the function, L/min (if pump data are given, this is computed instead) */
  flowLpm?: number;
  /** Cylinder bore and rod diameters, mm */
  boreMm: number;
  rodMm: number;
  /** Cylinder stroke, mm */
  strokeMm: number;
  /** Optional pump data: displacement cm³/rev, speed rev/min, volumetric efficiency 0–1 */
  pumpCc?: number;
  pumpRpm?: number;
  pumpEtaV?: number;
  /** Overall pump efficiency 0–1 for input power (optional) */
  pumpEtaT?: number;
  /** Optional measured drift of a loaded, stationary cylinder, mm/min */
  driftMmPerMin?: number;
}

export interface HydResult {
  ok: boolean;
  error?: string;
  flowLpm: number;
  flowSource: 'pump' | 'entered';
  boreAreaCm2: number;
  rodAreaCm2: number;
  annulusAreaCm2: number;
  ratio: number;
  extendForceKN: number;
  retractForceKN: number;
  extendSpeedMs: number;
  retractSpeedMs: number;
  extendTimeS: number;
  retractTimeS: number;
  /** Regeneration (rod side fed back to cap side): force on the rod area only, faster extend */
  regenForceKN: number;
  regenSpeedMs: number;
  /** Return flow out of the cap end while retracting (sizes return lines and filters) */
  retractReturnFlowLpm: number;
  hydraulicPowerKW: number;
  inputPowerKW: number | null;
  /** Heat generated if all the flow crosses the relief valve at this pressure */
  reliefHeatKW: number;
  /** Rod-side pressure if the rod port is blocked while the cap side is at the system pressure */
  intensifiedBar: number;
  /** Internal leak implied by a drift measurement (cap-end area), mL/min */
  driftLeakMlMin: number | null;
}

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export const areaCm2 = (dMm: number) => (Math.PI * dMm * dMm) / 400;
export const forceKN = (pBar: number, aCm2: number) => (pBar * aCm2) / 100;
export const speedMs = (qLpm: number, aCm2: number) => qLpm / (6 * aCm2);
export const pumpFlowLpm = (cc: number, rpm: number, etaV = 1) => (cc * rpm * etaV) / 1000;
export const hydPowerKW = (pBar: number, qLpm: number) => (pBar * qLpm) / 600;
export const motorTorqueNm = (cc: number, dpBar: number, etaMh = 1) => ((cc * dpBar) / (20 * Math.PI)) * etaMh;
export const motorRpm = (qLpm: number, cc: number, etaV = 1) => (qLpm * 1000 * etaV) / cc;
export const driftLeakMlMin = (driftMmMin: number, aCm2: number) => (driftMmMin * aCm2) / 10;

export function simulate(i: HydInput): HydResult {
  const fail = (error: string): HydResult => ({
    ok: false, error, flowLpm: 0, flowSource: 'entered', boreAreaCm2: 0, rodAreaCm2: 0, annulusAreaCm2: 0, ratio: 0,
    extendForceKN: 0, retractForceKN: 0, extendSpeedMs: 0, retractSpeedMs: 0, extendTimeS: 0, retractTimeS: 0,
    regenForceKN: 0, regenSpeedMs: 0, retractReturnFlowLpm: 0, hydraulicPowerKW: 0, inputPowerKW: null, reliefHeatKW: 0,
    intensifiedBar: 0, driftLeakMlMin: null,
  });
  if (!fin(i.pressureBar) || i.pressureBar <= 0 || i.pressureBar > 700) return fail('Enter a pressure between 0 and 700 bar.');
  if (!fin(i.boreMm) || i.boreMm <= 0 || i.boreMm > 1000) return fail('Enter the bore in mm (0–1000).');
  if (!fin(i.rodMm) || i.rodMm <= 0 || i.rodMm >= i.boreMm) return fail('The rod must be smaller than the bore.');
  if (!fin(i.strokeMm) || i.strokeMm <= 0 || i.strokeMm > 20000) return fail('Enter the stroke in mm.');
  const effOk = (e: unknown) => e === undefined || (fin(e) && e > 0 && e <= 1);
  if (!effOk(i.pumpEtaV) || !effOk(i.pumpEtaT)) return fail('Efficiencies are fractions between 0 and 1 (for example 0.92).');

  let q: number; let src: 'pump' | 'entered';
  if (fin(i.pumpCc) && fin(i.pumpRpm) && i.pumpCc > 0 && i.pumpRpm > 0) {
    q = pumpFlowLpm(i.pumpCc, i.pumpRpm, i.pumpEtaV ?? 1); src = 'pump';
  } else if (fin(i.flowLpm) && i.flowLpm > 0) { q = i.flowLpm; src = 'entered'; }
  else return fail('Enter the flow (L/min), or the pump displacement and speed.');

  const ab = areaCm2(i.boreMm), ar = areaCm2(i.rodMm), aa = ab - ar;
  const ve = speedMs(q, ab), vr = speedMs(q, aa);
  const p = i.pressureBar;
  return {
    ok: true, flowLpm: q, flowSource: src,
    boreAreaCm2: ab, rodAreaCm2: ar, annulusAreaCm2: aa, ratio: ab / aa,
    extendForceKN: forceKN(p, ab), retractForceKN: forceKN(p, aa),
    extendSpeedMs: ve, retractSpeedMs: vr,
    extendTimeS: i.strokeMm / 1000 / ve, retractTimeS: i.strokeMm / 1000 / vr,
    regenForceKN: forceKN(p, ar), regenSpeedMs: speedMs(q, ar),
    retractReturnFlowLpm: q * (ab / aa),
    hydraulicPowerKW: hydPowerKW(p, q),
    inputPowerKW: fin(i.pumpEtaT) ? hydPowerKW(p, q) / i.pumpEtaT : null,
    reliefHeatKW: hydPowerKW(p, q),
    intensifiedBar: p * (ab / aa),
    driftLeakMlMin: fin(i.driftMmPerMin) && i.driftMmPerMin >= 0 ? driftLeakMlMin(i.driftMmPerMin, ab) : null,
  };
}

/** Theoretical cycle time against a measured one: the gap is lost flow (leakage or a pump short of flow). */
export function cycleComparison(theoreticalS: number, measuredS: number): { lostPct: number; text: string } | null {
  if (!fin(theoreticalS) || !fin(measuredS) || theoreticalS <= 0 || measuredS <= 0) return null;
  if (measuredS < theoreticalS * 0.98) return { lostPct: 0, text: 'Measured faster than theory: check the flow, bore and stroke entered (or a regeneration circuit is active).' };
  const lost = (1 - theoreticalS / measuredS) * 100;
  return { lostPct: lost, text: `About ${lost.toFixed(0)} % of the flow is not reaching the cylinder (theory ${theoreticalS.toFixed(1)} s, measured ${measuredS.toFixed(1)} s).` };
}
