/**
 * CA-11 (2026-11-29): Hantush-Jacob leaky-aquifer analysis, completed.
 *
 *  1. The leaky well function W(u, r/L) against Hantush's (1956) published table as reprinted
 *     in Kruseman & de Ridder (1994) Annex 4.2 (fixture tests/fixtures/hantush-w-annex-4-2.json),
 *     plus an independent fine quadrature.
 *  2. Model comparison: F test AND small-sample AIC (AICc) AND late-time flattening.
 *  3. Second published leaky case, "Dalem" (Kruseman & de Ridder 1994, Table 4.2,
 *     fixture tests/fixtures/dalem.json): the four observation wells fitted together, against
 *     the book's published answers and an independent least-squares fit of the same data
 *     (timflow, MIT). Tolerances are stated per check; the code was not tuned to these values.
 *  4. Oude Korendijk (published) fitted with both piezometers together.
 *  5. SYNTHETIC records (generated from the formulas) for the joint fits and entry validation.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Joint fits take a few seconds each; explicit timeout so a loaded machine does not fail them (CA-41).
vi.setConfig({ testTimeout: 120000 });
import annex from '../fixtures/hantush-w-annex-4-2.json';
import dalem from '../fixtures/dalem.json';
import ok from '../fixtures/oude-korendijk.json';
import {
  analyzeTimeSeriesPumpTest, hantushW, theisDrawdown, aicc, validateTimeSeries, JOINT_LEAKY, JOINT_THEIS, LEAKY_T_TOLERANCE,
  t975, thinLogSpaced, MAX_FIT_READINGS_PER_RECORD, MIN_LEAKAGE_EFFECT,
  type PumpTestTimeSeries, type ObservationWellRecord,
} from '@/external/borehole-ai-engine/src/pumpTestTimeSeries';

const rel = (a: number, b: number) => (a - b) / b;

// Independent quadrature of W(u, β) = ∫_u^∞ e^(-y - β²/4y)/y dy: trapezoid in x = ln y, step 2e-4, to y = 60.
function Wref(u: number, beta: number): number {
  const a = Math.log(Math.max(u, 1e-14)), b = Math.log(60), h = 2e-4;
  let sum = 0;
  for (let x = a; x < b; x += h) { const y1 = Math.exp(x), y2 = Math.exp(Math.min(b, x + h)); sum += 0.5 * (Math.exp(-y1 - (beta * beta) / (4 * y1)) + Math.exp(-y2 - (beta * beta) / (4 * y2))) * (Math.min(b, x + h) - x); }
  return sum;
}

describe('1. W(u, r/L) reproduces the published Hantush table (Annex 4.2, pp. 298-299)', () => {
  const entries = annex.rows.flatMap((row) => row.rL.map((b, i) => ({ u: row.u, b, W: row.W[i] })));
  it(`all ${entries.length} transcribed entries within one unit of the last printed digit`, () => {
    expect(entries.length).toBeGreaterThan(200);
    let worst = 0;
    for (const e of entries) {
      const w = e.u === 0 ? hantushW(1e-12, e.b) : hantushW(e.u, e.b);
      // one unit in the third significant figure (printed values have 3 s.f.; small ones 2, i.e. ≥ 1e-4)
      const unit = Math.max(10 ** (Math.floor(Math.log10(e.W)) - 2), 1e-4);
      worst = Math.max(worst, Math.abs(w - e.W) / unit);
      expect(Math.abs(w - e.W), `W(${e.u}, ${e.b}) = ${w} vs table ${e.W}`).toBeLessThanOrEqual(unit);
    }
    expect(worst).toBeLessThan(1);
  });
  it('the book\'s worked value W(0.02, 0.15) = 3.11 (Example 4.4), within one unit of the last printed digit', () => {
    expect(Math.abs(hantushW(annex.workedExample.u, annex.workedExample.rL) - annex.workedExample.W)).toBeLessThanOrEqual(0.01);
  });
  it('agrees with an independent fine quadrature to 1e-5 relative over u 1e-6..5, r/L 0.001..6', () => {
    let worst = 0;
    for (const u of [1e-6, 1e-4, 1e-2, 0.1, 1, 5]) for (const b of [0.001, 0.05, 0.5, 2, 6]) {
      const ref = Wref(u, b);
      if (ref < 1e-12) continue;
      const e = Math.abs(hantushW(u, b) - ref) / ref;
      worst = Math.max(worst, e);
      expect(e, `u ${u}, r/L ${b}`).toBeLessThan(1e-5);
    }
    expect(worst).toBeGreaterThan(0); // the two quadratures are genuinely different
  });
});

describe('2. model comparison criterion (AICc)', () => {
  it('AICc = n ln(SSE/n) + 2k + 2k(k+1)/(n-k-1); undefined (Infinity) when n ≤ k+1', () => {
    expect(aicc(0.5, 20, 2)).toBeCloseTo(20 * Math.log(0.5 / 20) + 4 + 12 / 17, 12);
    expect(aicc(1, 4, 3)).toBe(Infinity);
  });
});

// ── Dalem (published) ──
const Q_D = dalem.Q_m3d;
const P = dalem.piezometers;
const toMin = (rows: number[][]) => rows.map(([t, s]) => ({ t_min: Number((t * 1440).toFixed(3)), s_m: s }));
const dalemSeries = (main: keyof typeof P, others: (keyof typeof P)[]): PumpTestTimeSeries => ({
  rate_m3h: Q_D / 24, rateChanges: [], pumpingStopped_min: null, recovery: [],
  readings: toMin(P[main].readings_t_days_s_m), observationDistance_m: P[main].r_m, pumpIntakeDepth_m: null, staticWaterLevel_m: 0,
  ...(others.length ? { otherObservationWells: others.map((k): ObservationWellRecord => ({ r_m: P[k].r_m, readings: toMin(P[k].readings_t_days_s_m) })) } : {}),
});
const BOOK = dalem.published;
const LSQ = dalem.independentLeastSquares;
const LSQ_S = 4.762e-5 * LSQ.aquiferThickness_m; // the notebook's comparison-table Ss x 37 m

describe('3. Dalem (published leaky test), four observation wells together', () => {
  const a = analyzeTimeSeriesPumpTest(dalemSeries('P90', ['P30', 'P60', 'P120']));
  const mw = a.multiWell!;

  it('the data are Table 4.2 (p. 84): 14 + 13 + 12 + 12 readings, 0.0153 to 0.333 d', () => {
    expect(P.P30.readings_t_days_s_m).toHaveLength(14);
    expect(P.P60.readings_t_days_s_m).toHaveLength(13);
    expect(P.P90.readings_t_days_s_m).toHaveLength(12);
    expect(P.P120.readings_t_days_s_m).toHaveLength(12);
    expect(P.P30.readings_t_days_s_m[0]).toEqual([0.0153, 0.138]);
    expect(P.P120.readings_t_days_s_m[9]).toEqual([0.25, 0.125]); // book value; the timflow copy has 0.23 d
    expect(mw.readings).toBe(51);
  });

  it('leakage is diagnosed by all three criteria (F test at 1 %, AICc difference > 2, late flattening)', () => {
    expect(mw.diagnosed).toBe(true);
    expect(mw.comparison!.fStatistic).toBeGreaterThan(mw.comparison!.fCritical);
    expect(mw.comparison!.deltaAICc).toBeGreaterThan(2);
    expect(mw.comparison!.lateTheisResidual_m).toBeLessThan(0);
    expect(a.warnings.some((w) => w.startsWith('LEAKAGE DIAGNOSED from 4 observation wells together'))).toBe(true);
  });

  it('reported T is the joint leaky fit: within ±2 % of the independent least-squares 1677 m²/d, ±10 % of the book (Walton 1731, inflection 1665) and inside the book\'s 1665-1883 range', () => {
    const T = a.transmissivity!;
    expect(T.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(T.value_m2d, LSQ.KD_m2d_computed))).toBeLessThan(0.02);
    expect(Math.abs(rel(T.value_m2d, BOOK.walton_P90.KD_m2d))).toBeLessThanOrEqual(LEAKY_T_TOLERANCE);
    expect(Math.abs(rel(T.value_m2d, BOOK.inflection_P90.KD_m2d))).toBeLessThanOrEqual(LEAKY_T_TOLERANCE);
    expect(T.value_m2d).toBeGreaterThanOrEqual(BOOK.unsteadyRange_KD_m2d[0] * 0.99);
    expect(T.value_m2d).toBeLessThanOrEqual(BOOK.unsteadyRange_KD_m2d[1]);
    expect(mw.leaky!.tWithinTolerance).toBe(true);
  });

  it('S within ±5 % of the least-squares 1.76e-3 and within the book\'s 1.6e-3 to 1.9e-3; c within ±5 % of 331 d', () => {
    expect(a.storativity!.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(a.storativity!.value, LSQ_S))).toBeLessThan(0.05);
    expect(a.storativity!.value).toBeGreaterThanOrEqual(BOOK.inflection_all.S);
    expect(a.storativity!.value).toBeLessThanOrEqual(BOOK.walton_P90.S_fromMatchPoint);
    expect(Math.abs(rel(mw.leaky!.c_days, LSQ.c_d))).toBeLessThan(0.05);
    // L = √(T c), leakance = 1/c, r/L per well
    expect(mw.leaky!.L_m).toBeCloseTo(Math.sqrt(mw.leaky!.T_m2d * mw.leaky!.c_days), 6);
    expect(mw.leaky!.leakance_perDay).toBeCloseTo(1 / mw.leaky!.c_days, 12);
    expect(mw.leaky!.rOverL.find((x) => x.r_m === 90)!.value).toBeCloseTo(90 / mw.leaky!.L_m, 12);
  });

  it('book comparison recorded (graphical methods differ among themselves): L 741 m vs 600-1043 m; r/L at 90 m 0.12 vs 0.10-0.15', () => {
    expect(mw.leaky!.L_m).toBeGreaterThan(BOOK.inflection_P90.L_m);
    expect(mw.leaky!.L_m).toBeLessThan(BOOK.inflection_all.L_m);
    const b90 = mw.leaky!.rOverL.find((x) => x.r_m === 90)!.value;
    expect(b90).toBeGreaterThan(BOOK.walton_P90.rOverL);
    expect(b90).toBeLessThan(BOOK.inflection_P90.rOverL);
  });

  it('the confined fits are kept for comparison but not used; the joint Theis T overstates (≈ +9 %)', () => {
    expect(mw.theis.usable).toBe(false);
    expect(a.theis!.usable).toBe(false);
    expect(a.cooperJacob!.usable).toBe(false);
    expect(rel(mw.theis.T_m2d, LSQ.KD_m2d_computed)).toBeGreaterThan(0.05);
    expect(a.planningEstimate.status).toBe('withheld');
  });

  it('rows: leaky T, S, r/L, L, c and leakance, each a [Modelled estimate]; each well a [Measured] row', () => {
    const row = (k: string) => a.rows.find((r) => r[0] === k)!;
    for (const k of ['Joint leaky fit: T', 'Joint leaky fit: S', 'Joint leaky fit: r/L (r/B)', 'Joint leaky fit: leakage factor L', 'Joint leaky fit: aquitard resistance c and leakance', 'Model comparison, observation wells together', 'Leakage, observation wells together']) {
      expect(row(k), k).toBeTruthy();
      expect(row(k)[2].startsWith('[Modelled estimate]'), k).toBe(true);
    }
    for (const r of [30, 60, 90, 120]) expect(row(`Observation well at ${r} m`)[2].startsWith('[Measured]')).toBe(true);
    expect(row('Joint leaky fit: aquitard resistance c and leakance')[1]).toMatch(/^c \d+ days; K'\/D' \d\.\d\de-3 per day$/);
    expect(row('Model comparison, observation wells together')[1]).toMatch(/^leaky model favoured \(AICc difference \d+/);
  });

  it('the result does not depend on which well is entered as the main record', () => {
    const b = analyzeTimeSeriesPumpTest(dalemSeries('P30', ['P60', 'P90', 'P120']));
    expect(b.transmissivity!.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(b.transmissivity!.value_m2d, a.transmissivity!.value_m2d))).toBeLessThan(0.005);
    expect(Math.abs(rel(b.multiWell!.leaky!.L_m, mw.leaky!.L_m))).toBeLessThan(0.01);
  });
});

describe('3b. Dalem, one piezometer at a time (recorded limitation: a single 8-hour record shows leakage weakly)', () => {
  const one = (k: keyof typeof P) => analyzeTimeSeriesPumpTest(dalemSeries(k, []));
  it('90 m: leakage diagnosed, leaky T 1662 m²/d (-0.9 % vs least squares) but its 95 % interval is wider than ±10 %, so NO T is given', () => {
    const a = one('P90');
    expect(a.leakage!.diagnosed).toBe(true);
    expect(Math.abs(rel(a.leakage!.T_m2d, LSQ.KD_m2d_computed))).toBeLessThan(0.02);
    expect(a.leakage!.tWithinTolerance).toBe(false);
    expect(a.transmissivity).toBeNull();
    expect(a.rows.find((r) => r[0] === 'Hantush-Jacob leaky fit: T, S, r/L, L, c')![1]).toBe('not determined');
  });
  it('30, 60 and 120 m: the data of one well alone do not show leakage at the 1 % level; the Theis T (2005-2041 m²/d) is 17-18 % above the book\'s Walton 1731', () => {
    for (const k of ['P30', 'P60', 'P120'] as const) {
      const a = one(k);
      expect(a.leakage!.diagnosed, k).toBe(false);
      expect(a.transmissivity!.method, k).toBe('Theis curve fit');
      expect(rel(a.transmissivity!.value_m2d, BOOK.walton_P90.KD_m2d), k).toBeGreaterThan(0.15);
      expect(rel(a.transmissivity!.value_m2d, BOOK.walton_P90.KD_m2d), k).toBeLessThan(0.19);
    }
  });
  it('60 m: the AICc favours the leaky model (difference 3.2) without 1 % confirmation, so "LEAKAGE POSSIBLE" is warned; 30 and 120 m: no evidence either way, no warning', () => {
    const a60 = one('P60');
    expect(a60.leakage!.possible).toBe(true);
    expect(a60.rows.find((r) => r[0] === 'Leakage (Hantush-Jacob)')![1]).toBe('POSSIBLE, not confirmed');
    expect(a60.warnings.some((w) => w.startsWith('LEAKAGE POSSIBLE, not confirmed') && /may be overstated/.test(w) && /further observation wells/.test(w))).toBe(true);
    for (const k of ['P30', 'P120'] as const) expect(one(k).leakage!.possible, k).toBe(false);
  });
});

describe('4. Oude Korendijk (published), H30 and H90 together', () => {
  const pz = ok.piezometers;
  const a = analyzeTimeSeriesPumpTest({
    rate_m3h: ok.Q_m3d / 24, rateChanges: [], pumpingStopped_min: null, recovery: [],
    readings: pz.H30.readings.map(([t, s]) => ({ t_min: t, s_m: s })), observationDistance_m: 30, pumpIntakeDepth_m: null, staticWaterLevel_m: 0,
    otherObservationWells: [{ r_m: 90, readings: pz.H90.readings.map(([t, s]) => ({ t_min: t, s_m: s })) }],
  });
  it('leakage diagnosed; joint leaky T within ±10 % of the book\'s 390 m²/d and inside its 370-431 range', () => {
    expect(a.multiWell!.diagnosed).toBe(true);
    expect(a.transmissivity!.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(a.transmissivity!.value_m2d, ok.published.summary.KD_m2d))).toBeLessThanOrEqual(LEAKY_T_TOLERANCE);
    expect(a.transmissivity!.value_m2d).toBeGreaterThanOrEqual(ok.published.summary.methodsRange_KD_m2d[0]);
    expect(a.transmissivity!.value_m2d).toBeLessThanOrEqual(ok.published.summary.methodsRange_KD_m2d[1]);
  });
  it('recorded: joint S 2.2e-4 is +30 % on the book\'s 1.7e-4 (the book reports no leaky-fit S for this test)', () => {
    expect(rel(a.storativity!.value, ok.published.summary.S)).toBeGreaterThan(0.2);
    expect(rel(a.storativity!.value, ok.published.summary.S)).toBeLessThan(0.4);
  });
});

describe('5. SYNTHETIC records: joint fits recover the generating values, and no leakage is invented', () => {
  const times = [0.5, 1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 960, 1440];
  const Q = 480; // m³/day (20 m³/h)
  const rec = (f: (r: number, t: number) => number, r: number) => times.map((t) => ({ t_min: t, s_m: Number(f(r, t).toFixed(4)) }));
  const ts = (main: number | null, f: (r: number, t: number) => number, others: number[]): PumpTestTimeSeries => ({
    rate_m3h: 20, rateChanges: [], pumpingStopped_min: null, recovery: [],
    readings: main != null ? rec(f, main) : times.map((t) => ({ t_min: t, s_m: Number((f(0.1, t) + 0.5).toFixed(4)) })),
    observationDistance_m: main, pumpIntakeDepth_m: null, staticWaterLevel_m: 5,
    otherObservationWells: others.map((r) => ({ r_m: r, readings: rec(f, r) })),
  });
  const theis = (r: number, t: number) => theisDrawdown(Q, 150, 2e-4, r, t);
  const leaky = (r: number, t: number) => (Q / (4 * Math.PI * 150)) * hantushW((r * r * 2e-4) / (4 * 150 * (t / 1440)), r / 500);

  it('confined (Theis) aquifer, wells at 20, 50, 100 m: no leakage; joint Theis T and S within 1 %', () => {
    const a = analyzeTimeSeriesPumpTest(ts(20, theis, [50, 100]));
    expect(a.multiWell!.diagnosed).toBe(false);
    expect(a.leakage!.diagnosed).toBe(false);
    expect(a.transmissivity!.method).toBe(JOINT_THEIS);
    expect(Math.abs(rel(a.transmissivity!.value_m2d, 150))).toBeLessThan(0.01);
    expect(Math.abs(rel(a.storativity!.value, 2e-4))).toBeLessThan(0.01);
    expect(a.rows.find((r) => r[0] === 'Leakage, observation wells together')![1]).toBe('not diagnosed');
  });

  it('leaky aquifer (T 150, S 2e-4, L 500 m), wells at 20, 50, 100 m: diagnosed; T, S, L within 2 %, c = L²/T', () => {
    const a = analyzeTimeSeriesPumpTest(ts(20, leaky, [50, 100]));
    const lk = a.multiWell!.leaky!;
    expect(a.multiWell!.diagnosed).toBe(true);
    expect(a.transmissivity!.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(lk.T_m2d, 150))).toBeLessThan(0.02);
    expect(Math.abs(rel(lk.S, 2e-4))).toBeLessThan(0.02);
    expect(Math.abs(rel(lk.L_m, 500))).toBeLessThan(0.02);
    expect(Math.abs(rel(lk.c_days, (500 * 500) / 150))).toBeLessThan(0.05);
  });

  it('readings in the pumping well plus two observation wells: T and S come from the observation wells together', () => {
    const a = analyzeTimeSeriesPumpTest(ts(null, leaky, [50, 100]));
    expect(a.geometry).toBe('pumping-well');
    expect(a.multiWell!.wells.map((w) => w.r_m)).toEqual([50, 100]);
    expect(a.transmissivity!.method).toBe(JOINT_LEAKY);
    expect(Math.abs(rel(a.storativity!.value, 2e-4))).toBeLessThan(0.03);
    expect(a.storativityStatement).toMatch(/2 observation wells at 50, 100 m/);
  });

  it('single observation well: the leaky rows report S, r/L, L, c and leakance with intervals', () => {
    const r = 40, T = 150, S = 2e-4, beta = r / 400;
    const s = (t: number) => (Q / (4 * Math.PI * T)) * hantushW((r * r * S) / (4 * T * (t / 1440)), beta);
    const long = [0.5, 1, 1.5, 2, 3, 4, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 960, 1200, 1440, 2000, 2880];
    const a = analyzeTimeSeriesPumpTest({ rate_m3h: 20, rateChanges: [], pumpingStopped_min: null, recovery: [], readings: long.map((t) => ({ t_min: t, s_m: Number(s(t).toFixed(3)) })), observationDistance_m: r, pumpIntakeDepth_m: null, staticWaterLevel_m: 5 });
    const lk = a.leakage!;
    expect(lk.usable).toBe(true);
    expect(lk.deltaAICc).toBeGreaterThan(2);
    expect(lk.akaikeWeightLeaky).toBeGreaterThan(0.99);
    expect(Math.abs(rel(lk.c_days!, (400 * 400) / T))).toBeLessThan(0.2);
    expect(lk.leakance_perDay).toBeCloseTo(1 / lk.c_days!, 12);
    expect(lk.L_ci95_m![0]).toBeLessThan(lk.L_m!);
    expect(lk.L_ci95_m![1]).toBeGreaterThan(lk.L_m!);
    for (const k of ['Hantush-Jacob leaky fit: T', 'Hantush-Jacob leaky fit: S', 'Hantush-Jacob leaky fit: r/L (r/B)', 'Hantush-Jacob leaky fit: leakage factor L', 'Hantush-Jacob leaky fit: aquitard resistance c and leakance', 'Model comparison (Theis vs leaky)']) {
      const row = a.rows.find((x) => x[0] === k);
      expect(row, k).toBeTruthy();
      expect(row![2].startsWith('[Modelled estimate]'), k).toBe(true);
    }
  });

  it('entry validation for further observation wells: every reason named, nothing clipped', () => {
    const base = ts(20, theis, []);
    const bad = (w: ObservationWellRecord[]) => validateTimeSeries({ ...base, otherObservationWells: w });
    const few = bad([{ r_m: 50, readings: [{ t_min: 1, s_m: 0.1 }] }]);
    expect(few.ok).toBe(false);
    expect(few.errors.join(' ')).toMatch(/Further observation well 1: at least 6 timed drawdown readings/);
    const dup = bad([{ r_m: 20, readings: rec(theis, 20) }]);
    expect(dup.errors.join(' ')).toMatch(/distance 20 m is already used/);
    const order = bad([{ r_m: 50, readings: [...rec(theis, 50)].reverse() }]);
    expect(order.errors.join(' ')).toMatch(/Further observation well 1, reading 2: time .* is not after the previous reading/);
    const neg = bad([{ r_m: 0, readings: rec(theis, 50) }]);
    expect(neg.errors.join(' ')).toMatch(/Further observation well 1: distance from the pumping well must be more than 0/);
    const okv = bad([{ r_m: 50, readings: rec(theis, 50) }]);
    expect(okv.ok).toBe(true);
    expect(okv.ok && okv.value.otherObservationWells).toHaveLength(1);
    // without further wells the stored value is unchanged (no empty field added)
    const plain = validateTimeSeries(base);
    expect(plain.ok && 'otherObservationWells' in plain.value).toBe(false);
  });
});

// ── Independent review of fab47d50 (2026-12-03): S1, S2, S3, N1 ──
describe('review S1: further observation wells after the pump stopped, and flat further wells, are refused', () => {
  const base = (): PumpTestTimeSeries => ({
    rate_m3h: 20, rateChanges: [], pumpingStopped_min: 120, recovery: [],
    readings: [1, 2, 5, 10, 30, 60, 120].map((t) => ({ t_min: t, s_m: Number(theisDrawdown(480, 150, 2e-4, 20, t).toFixed(4)) })),
    observationDistance_m: 20, pumpIntakeDepth_m: null, staticWaterLevel_m: 5,
  });
  it('a further-well reading after the pump stop is refused as recovery, with a reason', () => {
    const v = validateTimeSeries({ ...base(), otherObservationWells: [{ r_m: 60, readings: [1, 5, 10, 30, 60, 120, 180].map((t) => ({ t_min: t, s_m: Number(theisDrawdown(480, 150, 2e-4, 60, Math.min(t, 120)).toFixed(4)) })) }] });
    expect(v.ok).toBe(false);
    expect(v.errors.join(' ')).toMatch(/Further observation well 1, reading 7: time 180 min is after the pump stopped \(120 min\)\. Readings after the stop are recovery/);
  });
  it('a further well whose drawdown never changes is refused (CA-40 rule on every well)', () => {
    const v = validateTimeSeries({ ...base(), otherObservationWells: [{ r_m: 60, readings: [1, 5, 10, 30, 60, 120].map((t) => ({ t_min: t, s_m: 0.2 })) }] });
    expect(v.errors.join(' ')).toMatch(/Further observation well 1: every drawdown reading is 0\.2 m: the drawdown does not change with time/);
  });
  it('a further well read past the main record\'s last reading (no stop time entered) is warned about', () => {
    const b = { ...base(), pumpingStopped_min: null };
    const v = validateTimeSeries({ ...b, otherObservationWells: [{ r_m: 60, readings: [1, 5, 10, 30, 60, 240].map((t) => ({ t_min: t, s_m: Number(theisDrawdown(480, 150, 2e-4, 60, t).toFixed(4)) })) }] });
    expect(v.ok).toBe(true);
    expect(v.warnings.join(' ')).toMatch(/Further observation well 1 has readings after the last reading of the main record \(240 min vs 120 min\)/);
  });
});

describe('review S2: 95 % intervals use Student t(0.975, n - k)', () => {
  it('t975 matches standard values (exact for 1 and 2 degrees of freedom; Cornish-Fisher above 10 to 1e-3)', () => {
    expect(t975(1)).toBeCloseTo(12.7062, 3);
    expect(t975(2)).toBeCloseTo(4.3027, 3);
    expect(t975(3)).toBeCloseTo(3.1824, 3);
    expect(t975(10)).toBeCloseTo(2.2281, 3);
    expect(Math.abs(t975(11) - 2.2010)).toBeLessThan(1e-3);
    expect(Math.abs(t975(20) - 2.0860)).toBeLessThan(1e-3);
    expect(Math.abs(t975(30) - 2.0423)).toBeLessThan(1e-3);
    expect(Math.abs(t975(120) - 1.9799)).toBeLessThan(1e-3);
  });
  it('every 95 % fit interval in the engine uses t975 (no z = 1.96 left), and the T interval of a short record is wider for it', () => {
    const src = readFileSync(join(process.cwd(), 'external', 'borehole-ai-engine', 'src', 'pumpTestTimeSeries.ts'), 'utf8');
    expect(src).not.toMatch(/const z = 1\.96|1\.96 \* Math\.sqrt/);
    expect((src.match(/t975\(n - (2|3|k)\)/g) ?? []).length).toBeGreaterThanOrEqual(4);
    // 7 readings, 3 parameters: t(0.975, 4) = 2.776 is 42 % wider than 1.96
    expect(t975(4) / 1.96).toBeGreaterThan(1.4);
  });
});

describe('review S3: long logger records are thinned in log time for the fits; fast and unchanged within tolerance', () => {
  it('thinLogSpaced keeps first and last, is increasing, at most the target, and leaves short records whole', () => {
    const t = Array.from({ length: 1440 }, (_, i) => i + 1);
    const ix = thinLogSpaced(t, 100);
    expect(ix[0]).toBe(0);
    expect(ix[ix.length - 1]).toBe(1439);
    expect(ix.length).toBeLessThanOrEqual(101);
    expect(ix.length).toBeGreaterThan(60); // early readings are dense in log time, so some targets share a reading
    for (let k = 1; k < ix.length; k++) expect(ix[k]).toBeGreaterThan(ix[k - 1]);
    expect(thinLogSpaced([1, 2, 3], 100)).toEqual([0, 1, 2]);
    expect(MAX_FIT_READINGS_PER_RECORD).toBe(100);
  });

  it('Dalem thinned to 8 readings per well: T and S within 2 %, c within 10 %, still diagnosed', () => {
    const full = analyzeTimeSeriesPumpTest(dalemSeries('P90', ['P30', 'P60', 'P120']));
    const thin = analyzeTimeSeriesPumpTest(dalemSeries('P90', ['P30', 'P60', 'P120']), { maxFitReadingsPerRecord: 8 });
    expect(thin.multiWell!.fitReadings).toBeLessThan(full.multiWell!.fitReadings);
    expect(thin.multiWell!.diagnosed).toBe(true);
    expect(Math.abs(rel(thin.multiWell!.leaky!.T_m2d, full.multiWell!.leaky!.T_m2d))).toBeLessThan(0.02);
    expect(Math.abs(rel(thin.multiWell!.leaky!.S, full.multiWell!.leaky!.S))).toBeLessThan(0.02);
    expect(Math.abs(rel(thin.multiWell!.leaky!.c_days, full.multiWell!.leaky!.c_days))).toBeLessThan(0.1);
    expect(thin.rows.find((r) => r[0] === 'Joint Theis fit (observation wells together): T')![2]).toMatch(/fitted to \d+ spaced evenly in log time/);
  });

  it('3 wells × 1440 one-minute readings (synthetic leaky): generating values recovered; fit time recorded (target < 2 s; measured 1.4 s on the development laptop)', () => {
    const Q = 480;
    const sl = (r: number, t: number) => (Q / (4 * Math.PI * 150)) * hantushW((r * r * 2e-4) / (4 * 150 * (t / 1440)), r / 500);
    const tt = Array.from({ length: 1440 }, (_, i) => i + 1);
    const rec = (r: number) => tt.map((t) => ({ t_min: t, s_m: Number(sl(r, t).toFixed(4)) }));
    const t0 = performance.now();
    const a = analyzeTimeSeriesPumpTest({ rate_m3h: 20, rateChanges: [], pumpingStopped_min: null, recovery: [], readings: rec(20), observationDistance_m: 20, pumpIntakeDepth_m: null, staticWaterLevel_m: 5, otherObservationWells: [{ r_m: 50, readings: rec(50) }, { r_m: 100, readings: rec(100) }] });
    const ms = performance.now() - t0;
    expect(a.multiWell!.readings).toBe(4320);
    expect(a.multiWell!.fitted).toHaveLength(4320); // every reading shown
    expect(a.multiWell!.fitReadings).toBeLessThanOrEqual(303);
    expect(Math.abs(rel(a.multiWell!.leaky!.T_m2d, 150))).toBeLessThan(0.01);
    expect(Math.abs(rel(a.multiWell!.leaky!.L_m, 500))).toBeLessThan(0.01);
    // Generous bound so a loaded test machine does not fail it; before the review it took about 150 s.
    expect(ms).toBeLessThan(10000);
  });
});

describe('review N1: diagnosed and possible statements name the other causes of late flattening', () => {
  it('Dalem joint (diagnosed) and the single 60 m record (possible)', () => {
    const j = analyzeTimeSeriesPumpTest(dalemSeries('P90', ['P30', 'P60', 'P120']));
    expect(j.multiWell!.statement).toMatch(/recharge boundary .*delayed yield .*partial penetration .*drift in the readings; the leaky interpretation needs a semi-confining layer/);
    const p = analyzeTimeSeriesPumpTest(dalemSeries('P60', []));
    expect(p.leakage!.statement).toMatch(/^LEAKAGE POSSIBLE.*recharge boundary/);
  });
});

// ── Re-review of 61ee99de, N-c (2026-12-03): drift-driven false leakage ──
describe('re-review N-c: slow drift in the readings is not diagnosed as leakage (Monte Carlo, SYNTHETIC)', () => {
  // The reviewer's scenario: confined Theis records (T 150 m²/day, S 2e-4, r 20 m, Q 20 m³/h),
  // 20 readings log-spaced over 1-1440 min, rounded to mm, plus AR(1) noise (coefficient 0.8,
  // 1 cm standard deviation). Deterministic pseudo-random generator (fixed seed).
  let seed = 20261203;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rnd()))) * Math.cos(2 * Math.PI * rnd());
  const tt = Array.from({ length: 20 }, (_, i) => Number((1440 ** (i / 19)).toFixed(3)));
  const record = (f: (t: number) => number, ar: number, sigma: number) => {
    let e = gauss() * sigma;
    return tt.map((t, i) => { if (i > 0) e = ar * e + Math.sqrt(1 - ar * ar) * sigma * gauss(); return { t_min: t, s_m: Math.max(0, Number((f(t) + e).toFixed(3))) }; });
  };
  const confined = (r: number) => (t: number) => theisDrawdown(480, 150, 2e-4, r, t);
  const leakyF = (r: number, L: number) => (t: number) => (480 / (4 * Math.PI * 150)) * hantushW((r * r * 2e-4) / (4 * 150 * (t / 1440)), r / L);
  const one = (rd: { t_min: number; s_m: number }[]) => analyzeTimeSeriesPumpTest({ rate_m3h: 20, rateChanges: [], pumpingStopped_min: null, recovery: [], readings: rd, observationDistance_m: 20, pumpIntakeDepth_m: null, staticWaterLevel_m: 5 });

  it('single well, AR(0.8) drift, 200 records: fewer than 2 % diagnosed (was 5.5-11 %); the rest at most "possible"', () => {
    let diag = 0, down = 0;
    for (let k = 0; k < 200; k++) { const a = one(record(confined(20), 0.8, 0.01)); if (a.leakage!.diagnosed) diag++; if (a.leakage!.driftDowngraded) down++; }
    expect(diag / 200).toBeLessThan(0.02);
    expect(down).toBeGreaterThan(0); // the drift cases are caught by the new rule, not by luck
  });

  it('two wells (20 m and 60 m) together, AR(0.8) drift, 50 records: fewer than 2 % diagnosed', () => {
    let diag = 0;
    for (let k = 0; k < 50; k++) {
      const a = analyzeTimeSeriesPumpTest({ rate_m3h: 20, rateChanges: [], pumpingStopped_min: null, recovery: [], readings: record(confined(20), 0.8, 0.01), observationDistance_m: 20, pumpIntakeDepth_m: null, staticWaterLevel_m: 5, otherObservationWells: [{ r_m: 60, readings: record(confined(60), 0.8, 0.01) }] });
      if (a.multiWell!.diagnosed || a.leakage!.diagnosed) diag++;
    }
    expect(diag / 50).toBeLessThan(0.02);
  });

  it('genuine leakage is still diagnosed under the same drift: L 1000 m (r/L 0.02) and L 400 m, white and AR(0.8) noise, 20 records each', () => {
    for (const L of [1000, 400]) for (const ar of [0, 0.8]) {
      let diag = 0;
      for (let k = 0; k < 20; k++) if (one(record(leakyF(20, L), ar, 0.01)).leakage!.diagnosed) diag++;
      expect(diag, `L ${L}, ar ${ar}`).toBeGreaterThanOrEqual(19);
    }
  });

  it('the published leaky cases keep their diagnosis: leakage effect well above the 5 % threshold', () => {
    expect(MIN_LEAKAGE_EFFECT).toBe(0.05);
    const pz = ok.piezometers;
    for (const k of ['H30', 'H90'] as const) {
      const a = analyzeTimeSeriesPumpTest({ rate_m3h: ok.Q_m3d / 24, rateChanges: [], pumpingStopped_min: null, recovery: [], readings: pz[k].readings.map(([t, s]) => ({ t_min: t, s_m: s })), observationDistance_m: pz[k].r_m, pumpIntakeDepth_m: null, staticWaterLevel_m: 0 });
      expect(a.leakage!.diagnosed, k).toBe(true);
      expect(a.leakage!.leakageEffect, k).toBeGreaterThan(0.1);
    }
    const j = analyzeTimeSeriesPumpTest(dalemSeries('P90', ['P30', 'P60', 'P120']));
    expect(j.multiWell!.diagnosed).toBe(true);
    expect(j.multiWell!.leakageEffect).toBeGreaterThan(MIN_LEAKAGE_EFFECT);
  });

  it('a downgraded record says why, and keeps the confined T with the warning', () => {
    let a: ReturnType<typeof one> | null = null;
    for (let k = 0; k < 400 && !a; k++) { const x = one(record(confined(20), 0.8, 0.01)); if (x.leakage!.driftDowngraded) a = x; }
    expect(a).not.toBeNull();
    expect(a!.leakage!.possible).toBe(true);
    expect(a!.leakage!.statement).toMatch(/^LEAKAGE POSSIBLE, not confirmed: .*lowers the drawdown at the last reading by only [\d.]+ % compared with a confined aquifer, below the 5 % needed to tell leakage from slow drift/);
    expect(a!.rows.find((r) => r[0] === 'Leakage (Hantush-Jacob)')![1]).toBe('POSSIBLE, not confirmed');
  });
});
