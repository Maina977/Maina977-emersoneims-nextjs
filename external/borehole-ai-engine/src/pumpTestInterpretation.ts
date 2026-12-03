/**
 * Pumping-test interpretation for an AquaScan project (Pro upgrade, Phase 2, 2026-12-03).
 *
 * Directive section 3. A borehole's tests as imported or entered: a step-drawdown test, a
 * constant-rate test (timed drawdown) and its recovery. Built ON the existing engine:
 *  - validateTimeSeries / analyzeTimeSeriesPumpTest (pumpTestTimeSeries.ts) do the
 *    Theis fit, Cooper-Jacob straight line, Theis recovery and Hantush-Jacob leakage check;
 *    nothing here re-implements or loosens them;
 *  - the single-reading path (pumpTestAnalyzer.buildFieldPumpTestAnalysis) is untouched.
 * Added here: the step-drawdown well-loss fit (Jacob 1947 s = BQ + CQ^2 on end-of-step
 * drawdowns), recovery percentage, test-duration check against the WRA rule, equipment
 * limits, seasonal uncertainty, the sustainable-yield status, a dry-borehole record, CSV
 * import, and the interpretation rows used by the screen and every export.
 *
 * Evidence statuses (directive section 7): readings and what is computed directly from them
 * (drawdown, specific capacity, recovery) are Measured; model parameters are Indicative
 * (they depend on the model's assumptions); a sustainable yield is Indicative until a
 * verified hydrogeologist review exists, then Professionally assessed. A customer can never
 * set that review flag: importRecommendation() always clears it.
 */
import { validateTimeSeries, analyzeTimeSeriesPumpTest, cooperJacobT, TS_REFERENCES, type PumpTestTimeSeries, type TimeSeriesAnalysis, type RateChange, type DrawdownReading, type RecoveryReading } from './pumpTestTimeSeries';
import type { EvidenceStatus } from './evidenceRegister';
import { reviewCounts } from './reviewerWorkflow';

export const PUMP_TEST_INTERPRETATION_VERSION = 'aquascan-pumptest-interpretation 1.0.0 (2026-12-03)';

/** WRA test-pumping rule (management directive 2026-12-03). */
export const WRA_MIN_PUMPING_H = 24;
export const WRA_MIN_RECOVERY_H = 20;
export const WRA_TEST_RULE_SOURCE = 'Water Resources Regulations 2025 (Legal Notice 58 of 2025), test pumping for a groundwater permit: at least 24 h of constant-rate pumping followed by at least 20 h of recovery readings (rule as applied by EmersonEIMS management, 2026-12-03).';
export const INSUFFICIENT_FOR_PERMIT = 'INSUFFICIENT FOR PERMIT PURPOSES';

export const SUSTAINABLE_NOT_DETERMINED = 'Sustainable yield not determined. It needs a registered hydrogeologist\'s review of a full test (at least 24 h pumping and 20 h recovery), the season and the demand.';
export const TESTED_RATE_IS_NOT_YIELD = 'The tested rate is the rate the pump ran at during the test. It is not a sustainable yield.';
export const SEASONAL_NOTE = 'Water levels and yields change with the seasons and between years. A test in or soon after a rainy season can overstate what the borehole gives in a long dry season. Rest-water-level readings through a dry season are the direct evidence; until then the hydrogeologist must allow for it.';

export const STEP_REFERENCES: readonly string[] = [
  'Jacob, C.E. (1947). Drawdown test to determine effective radius of artesian well. Trans. American Society of Civil Engineers 112: 1047-1070 (well-loss equation s = BQ + CQ^2).',
  'Bierschenk, W.H. (1963). Determining well efficiency by multiple step-drawdown tests. International Association of Scientific Hydrology Publication 64: 493-507.',
  'Kruseman, G.P. and de Ridder, N.A. (1994). Analysis and Evaluation of Pumping Test Data, 2nd ed. ILRI Publication 47, section 14.1 (step-drawdown tests, Hantush-Bierschenk method).',
];

export const STEP_ASSUMPTIONS: readonly string[] = [
  'Jacob (1947): drawdown in the pumping well = aquifer loss BQ + well loss CQ^2 (power 2).',
  'Steps of equal length, each read at its end; the drawdown still growing from earlier steps is ignored (Bierschenk 1963 simplification), so B is approximate.',
  'Rates increase from step to step and are constant within each step.',
];

/* ───────────────────────────── types ───────────────────────────── */

export interface StepSummary { rate_m3h: number; duration_min: number; endDrawdown_m: number }

export interface PumpEquipment {
  /** Largest rate the installed test pump can deliver at the test head (m³/h), if known. */
  pumpCapacity_m3h: number | null;
  /** How the rate was measured. */
  flowMeasurement: 'flow meter' | 'bucket and stopwatch' | 'V-notch or orifice' | 'not stated';
  /** How the water level was measured. */
  levelMeasurement: 'dip meter' | 'pressure logger' | 'not stated';
}

export interface HydrogeologistRecommendation {
  rate_m3h: number;
  hoursPerDay: number | null;
  pumpSetting_m: number | null;
  reviewer: string;
  reportReference: string;
  date: string;
  /** Set only by the reviewer workflow (not built yet). importRecommendation() always clears it. */
  reviewVerified: boolean;
}

export interface PumpTestRecord {
  id: string;
  /** Which candidate location / borehole this test belongs to. */
  locationId: string | null;
  boreholeName: string;
  testDate: string;
  contractor: string;
  /** The borehole was recorded dry (no water to pump): no test is possible. */
  boreholeDry: boolean;
  stepTest: { staticWaterLevel_m: number; steps: StepSummary[] } | null;
  constantRate: PumpTestTimeSeries | null;
  equipment: PumpEquipment;
  recommendation: HydrogeologistRecommendation | null;
}

export type InterpRow = [string, string, string];

export interface StepAnalysis {
  steps: (StepSummary & { specificCapacity: number; sOverQ: number })[];
  fit: { B: number; C: number; r2: number; valid: boolean; note: string; wellLossShare: number[] } | null;
}

export interface PumpTestInterpretation {
  version: string;
  id: string; boreholeName: string; locationId: string | null;
  outcome: 'dry' | 'analysed' | 'invalid' | 'no test';
  errors: string[];
  warnings: string[];
  permit: { pumping_h: number | null; recovery_h: number | null; sufficient: boolean; statement: string };
  constant: TimeSeriesAnalysis | null;
  recoveryPercent: number | null;
  maxDrawdown_m: number | null;
  availableDrawdownUsedPct: number | null;
  steps: StepAnalysis | null;
  equipment: string[];
  seasonal: string;
  sustainable: { status: EvidenceStatus; value: string; basis: string };
  rows: InterpRow[];
  references: string[];
}

/* ───────────────────────────── helpers ───────────────────────────── */

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const sig = (x: number, d = 3) => (Number.isFinite(x) ? Number(x.toPrecision(d)).toString() : '-');
const h1 = (min: number) => `${sig(min / 60, 3)} h`;
const tag = (s: EvidenceStatus) => `[${s}] `;

export function emptyPumpTest(id: string, locationId: string | null = null): PumpTestRecord {
  return { id, locationId, boreholeName: '', testDate: '', contractor: '', boreholeDry: false, stepTest: null, constantRate: null, equipment: { pumpCapacity_m3h: null, flowMeasurement: 'not stated', levelMeasurement: 'not stated' }, recommendation: null };
}

/** A recommendation as entered or imported by the customer: never verified. */
export function importRecommendation(r: Omit<HydrogeologistRecommendation, 'reviewVerified'> & { reviewVerified?: unknown }): HydrogeologistRecommendation {
  return { rate_m3h: r.rate_m3h, hoursPerDay: fin(r.hoursPerDay) ? r.hoursPerDay : null, pumpSetting_m: fin(r.pumpSetting_m) ? r.pumpSetting_m : null, reviewer: String(r.reviewer ?? ''), reportReference: String(r.reportReference ?? ''), date: String(r.date ?? ''), reviewVerified: false };
}

/** Least-squares line y = a + b x. */
function line(x: number[], y: number[]): { a: number; b: number; r2: number } {
  const n = x.length, mx = x.reduce((p, v) => p + v, 0) / n, my = y.reduce((p, v) => p + v, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); syy += (y[i] - my) ** 2; }
  const b = sxx > 0 ? sxy / sxx : NaN, a = my - b * mx;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (y[i] - (a + b * x[i])) ** 2;
  return { a, b, r2: syy > 0 ? 1 - ss / syy : 1 };
}

/* ───────────────────────────── step test ───────────────────────────── */

export function validateSteps(st: { staticWaterLevel_m: number; steps: StepSummary[] }): string[] {
  const e: string[] = [];
  if (!fin(st.staticWaterLevel_m) || st.staticWaterLevel_m < 0) e.push('Step test: the static water level (m below ground) is required.');
  if (!st.steps.length) e.push('Step test: no steps entered.');
  st.steps.forEach((s, i) => {
    const n = i + 1;
    if (!fin(s.rate_m3h) || s.rate_m3h <= 0) e.push(`Step ${n}: the rate must be greater than 0 m³/h.`);
    if (!fin(s.duration_min) || s.duration_min <= 0) e.push(`Step ${n}: the duration must be greater than 0 minutes.`);
    if (!fin(s.endDrawdown_m) || s.endDrawdown_m <= 0) e.push(`Step ${n}: the drawdown at the end of the step must be greater than 0 m.`);
    if (i > 0 && fin(s.rate_m3h) && fin(st.steps[i - 1].rate_m3h) && !(s.rate_m3h > st.steps[i - 1].rate_m3h)) e.push(`Step ${n}: rates must increase from step to step.`);
  });
  return e;
}

/**
 * Jacob (1947) well-loss fit on end-of-step drawdowns: s/Q = B + C Q (Bierschenk 1963).
 * Needs 3 or more valid steps of equal length (within 10 %); otherwise per-step figures only.
 */
export function analyzeSteps(st: { staticWaterLevel_m: number; steps: StepSummary[] }): StepAnalysis {
  const steps = st.steps.map((s) => ({ ...s, specificCapacity: s.rate_m3h / s.endDrawdown_m, sOverQ: s.endDrawdown_m / s.rate_m3h }));
  if (steps.length < 3) return { steps, fit: null };
  const d = steps.map((s) => s.duration_min), dMax = Math.max(...d), dMin = Math.min(...d);
  const ln = line(steps.map((s) => s.rate_m3h), steps.map((s) => s.sOverQ));
  const B = ln.a, C = ln.b;
  const equal = dMax <= dMin * 1.1;
  const valid = equal && C > 0 && B > 0 && ln.r2 >= 0.9;
  const note = !equal
    ? `Not valid: steps of unequal length (${sig(dMin)}-${sig(dMax)} min); the method needs equal steps.`
    : !(C > 0) ? 'Not interpreted: s/Q does not rise with the rate (C <= 0), so no well loss is resolved (laminar response, measurement scatter or development during the test).'
    : !(B > 0) ? 'Not interpreted: the fitted aquifer-loss coefficient B is not positive.'
    : ln.r2 < 0.9 ? `Not interpreted: the straight line fits poorly (R² ${ln.r2.toFixed(3)} < 0.9).`
    : `Valid: s/Q = ${sig(B)} + ${sig(C)} Q over ${steps.length} equal steps (R² ${ln.r2.toFixed(3)}).`;
  const wellLossShare = steps.map((s) => (C * s.rate_m3h * s.rate_m3h) / (B * s.rate_m3h + C * s.rate_m3h * s.rate_m3h));
  return { steps, fit: { B, C, r2: ln.r2, valid, note, wellLossShare } };
}

/* ───────────────────────────── CSV import ───────────────────────────── */

export interface CsvImport {
  steps: StepSummary[];
  constant: { rate_m3h: number; rateChanges: RateChange[]; readings: DrawdownReading[] } | null;
  recovery: RecoveryReading[];
  pumpingStopped_min: number | null;
  errors: string[];
}

export const PUMP_CSV_HEADER = 'phase,time_min,drawdown_m,rate_m3h';
export const PUMP_CSV_HELP = 'One reading per line: phase,time_min,drawdown_m,rate_m3h. Phase is "step" (time since the step test started; a new step starts when the rate changes), "constant" (time since constant-rate pumping started), "stop" (the time the pump stopped, in the time column) or "recovery" (time since the pump stopped and the residual drawdown; leave the rate empty). Minutes, metres and m³/h only: convert other units before importing.';

const FOREIGN_UNITS = /\b(ft|feet|sec|secs|seconds?|hrs?|hours?|days?|cm|mm|gpm|lps|l\/s|lpm|l\/min)\b/i;

/** Imports the four-column CSV above. Nothing is converted or defaulted; every problem is listed. */
export function parsePumpTestCsv(text: string): CsvImport {
  const out: CsvImport = { steps: [], constant: null, recovery: [], pumpingStopped_min: null, errors: [] };
  const lines = String(text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) { out.errors.push('The file is empty.'); return out; }
  const sepOf = (l: string) => (l.includes('\t') ? '\t' : l.includes(';') ? ';' : ',');
  const head = lines[0].split(sepOf(lines[0])).map((c) => c.trim().toLowerCase());
  // Review finding 4 (2026-12-03): the whole header must match, units included; a "time_s" or
  // "rate_m3d" column would otherwise import silently with errors of up to 60x or 24x.
  const want = PUMP_CSV_HEADER.split(',');
  if (head.length !== want.length || head.some((c, i) => c !== want[i])) {
    out.errors.push(`The first line must be exactly "${PUMP_CSV_HEADER}" (time in minutes, drawdown in metres, rate in m³/h). Found "${lines[0].slice(0, 120)}".${FOREIGN_UNITS.test(lines[0].replace(/[_()[\]]/g, ' ')) || /_(s|h|hr|d|cm|ft|ls|lps|m3d|lpm)\b/i.test(lines[0]) ? ' It names other units: convert the readings before importing.' : ''} Nothing was imported.`);
    return out;
  }
  const stepRows: { t: number; s: number; q: number }[] = [];
  const constRows: { t: number; s: number; q: number }[] = [];
  lines.slice(1).forEach((l, k) => {
    const sep = sepOf(l);
    const c = l.split(sep).map((x) => x.trim());
    const num = (v: string | undefined) => { if (v == null || v === '') return NaN; const t = sep === ',' ? v : v.replace(',', '.'); return /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN; };
    const phase = (c[0] ?? '').toLowerCase(), t = num(c[1]), s = num(c[2]), q = num(c[3]);
    const where = `Line ${k + 2}`;
    if (phase === 'stop') { if (fin(t) && t > 0) out.pumpingStopped_min = t; else out.errors.push(`${where}: the pump stop time is not a number of minutes.`); return; }
    if (!fin(t) || !fin(s)) { out.errors.push(`${where}: "${l}" needs a time and a drawdown.`); return; }
    if (phase === 'step') { if (!fin(q)) out.errors.push(`${where}: a step reading needs its rate.`); else stepRows.push({ t, s, q }); }
    else if (phase === 'constant') { if (!fin(q)) out.errors.push(`${where}: a constant-rate reading needs its rate.`); else constRows.push({ t, s, q }); }
    else if (phase === 'recovery') out.recovery.push({ tPrime_min: t, sResidual_m: s });
    else out.errors.push(`${where}: unknown phase "${c[0]}" (use step, constant, stop or recovery).`);
  });
  // Steps: consecutive readings at one rate form a step; it starts where the previous step ended.
  let prevEnd = 0;
  for (let i = 0; i < stepRows.length;) {
    let j = i;
    while (j + 1 < stepRows.length && stepRows[j + 1].q === stepRows[i].q) j++;
    const last = stepRows[j];
    out.steps.push({ rate_m3h: stepRows[i].q, duration_min: last.t - prevEnd, endDrawdown_m: last.s });
    prevEnd = last.t;
    i = j + 1;
  }
  if (constRows.length) {
    const rateChanges: RateChange[] = [];
    for (let i = 1; i < constRows.length; i++) if (constRows[i].q !== constRows[i - 1].q) rateChanges.push({ t_min: constRows[i].t, rate_m3h: constRows[i].q });
    out.constant = { rate_m3h: constRows[0].q, rateChanges, readings: constRows.map((r) => ({ t_min: r.t, s_m: r.s })) };
  }
  if (out.recovery.length && !constRows.length) out.errors.push('Recovery readings were found without the constant-rate readings they follow.');
  if (!stepRows.length && !constRows.length && !out.errors.length) out.errors.push('No step or constant-rate readings found.');
  return out;
}

/* ───────────────────────────── interpretation ───────────────────────────── */

export function permitDuration(ts: PumpTestTimeSeries | null): PumpTestInterpretation['permit'] {
  if (!ts || !ts.readings.length) return { pumping_h: null, recovery_h: null, sufficient: false, statement: `${INSUFFICIENT_FOR_PERMIT}: no constant-rate test. ${WRA_TEST_RULE_SOURCE}` };
  const pumpMin = fin(ts.pumpingStopped_min) ? ts.pumpingStopped_min : ts.readings[ts.readings.length - 1].t_min;
  const recMin = ts.recovery.length ? ts.recovery[ts.recovery.length - 1].tPrime_min : 0;
  const shortP = pumpMin < WRA_MIN_PUMPING_H * 60, shortR = recMin < WRA_MIN_RECOVERY_H * 60;
  const sufficient = !shortP && !shortR;
  const why = [shortP ? `pumping lasted ${h1(pumpMin)} (at least ${WRA_MIN_PUMPING_H} h needed)` : '', shortR ? (recMin ? `recovery was read for ${h1(recMin)} (at least ${WRA_MIN_RECOVERY_H} h needed)` : `no recovery readings (at least ${WRA_MIN_RECOVERY_H} h needed)`) : ''].filter(Boolean).join('; ');
  return {
    pumping_h: pumpMin / 60, recovery_h: recMin / 60, sufficient,
    statement: sufficient
      ? `Test duration meets the WRA rule: ${h1(pumpMin)} pumping and ${h1(recMin)} recovery. ${WRA_TEST_RULE_SOURCE}`
      : `${INSUFFICIENT_FOR_PERMIT}: ${why}. The results below describe this test only. ${WRA_TEST_RULE_SOURCE}`,
  };
}

export function seasonalStatement(testDate: string): string {
  const d = /^\d{4}-\d{2}-\d{2}/.test(testDate) ? new Date(`${testDate.slice(0, 10)}T00:00:00Z`) : null;
  const when = d && !Number.isNaN(d.getTime()) ? `Test month: ${d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${d.getUTCFullYear()}. ` : 'Test date not entered. ';
  return `${when}${SEASONAL_NOTE}`;
}

export function interpretPumpTest(rec: PumpTestRecord): PumpTestInterpretation {
  const errors: string[] = [], warnings: string[] = [], rows: InterpRow[] = [];
  const references = [...STEP_REFERENCES, ...TS_REFERENCES, WRA_TEST_RULE_SOURCE];
  const base = { version: PUMP_TEST_INTERPRETATION_VERSION, id: rec.id, boreholeName: rec.boreholeName || 'Borehole (not named)', locationId: rec.locationId, references };
  const seasonal = seasonalStatement(rec.testDate);
  const notDetermined = { status: 'Unknown' as EvidenceStatus, value: 'Not determined', basis: SUSTAINABLE_NOT_DETERMINED };

  rows.push(['Borehole', base.boreholeName, `Test date ${rec.testDate || 'not entered'}; contractor ${rec.contractor || 'not entered'}. As entered by the customer; the test report has not been checked by EmersonEIMS.`]);

  // Dry borehole: recorded, never analysed.
  if (rec.boreholeDry) {
    if (rec.constantRate?.readings.length || rec.stepTest?.steps.length) errors.push('The borehole is recorded dry, but test readings were entered. A dry borehole has no pumping test: remove the readings or clear "dry".');
    const sustainable = { status: 'Measured' as EvidenceStatus, value: 'None: borehole recorded dry', basis: 'Recorded dry as entered (document not verified). Do not install a pump. Ask the hydrogeologist to review the drilling log, and consider another location.' };
    rows.push(['Outcome', 'Borehole recorded dry', `${tag('Measured')}${sustainable.basis}`]);
    rows.push(['Sustainable yield', sustainable.value, `${tag('Measured')}No water was found to pump.`]);
    return { ...base, outcome: errors.length ? 'invalid' : 'dry', errors, warnings, permit: { pumping_h: null, recovery_h: null, sufficient: false, statement: 'No pumping test: the borehole is recorded dry.' }, constant: null, recoveryPercent: null, maxDrawdown_m: null, availableDrawdownUsedPct: null, steps: null, equipment: [], seasonal, sustainable, rows };
  }

  // Step test.
  let steps: StepAnalysis | null = null;
  if (rec.stepTest && rec.stepTest.steps.length) {
    const e = validateSteps(rec.stepTest);
    if (e.length) errors.push(...e);
    else {
      steps = analyzeSteps(rec.stepTest);
      steps.steps.forEach((s, i) => rows.push([`Step ${i + 1}`, `${s.rate_m3h} m³/h for ${sig(s.duration_min)} min: drawdown ${s.endDrawdown_m} m`, `${tag('Measured')}Specific capacity ${sig(s.specificCapacity)} m³/h per m of drawdown at this rate and step length.`]));
      if (steps.fit) {
        const f = steps.fit;
        rows.push(['Step test: well-loss fit (Jacob 1947)', f.valid ? `B = ${sig(f.B)} m per m³/h; C = ${sig(f.C)} m per (m³/h)²` : 'not interpreted', `${tag('Indicative')}${f.note}${f.valid ? ` Share of drawdown from well losses: ${steps.steps.map((s, i) => `${sig(f.wellLossShare[i] * 100, 2)} % at ${s.rate_m3h} m³/h`).join(', ')}.` : ''} Assumptions: ${STEP_ASSUMPTIONS.join(' ')}`]);
      } else rows.push(['Step test: well-loss fit', 'not interpreted', `${tag('Unknown')}At least 3 steps are needed for the well-loss fit (${steps.steps.length} entered).`]);
    }
  }

  // Constant-rate test and recovery: the existing validator and analysis.
  let constant: TimeSeriesAnalysis | null = null;
  let recoveryPercent: number | null = null, maxDrawdown: number | null = null, usedPct: number | null = null;
  const permit = permitDuration(rec.constantRate);
  if (rec.constantRate && rec.constantRate.readings.length) {
    const v = validateTimeSeries(rec.constantRate);
    if (!v.ok) errors.push(...v.errors.map((x) => `Constant-rate test: ${x}`));
    else {
      warnings.push(...v.warnings);
      constant = analyzeTimeSeriesPumpTest(v.value);
      const ts = v.value;
      maxDrawdown = Math.max(...ts.readings.map((r) => r.s_m));
      const endS = ts.readings[ts.readings.length - 1].s_m;
      rows.push(['Constant-rate test', `${ts.rate_m3h} m³/h; ${ts.readings.length} readings over ${h1(ts.readings[ts.readings.length - 1].t_min)}`, `${tag('Measured')}Static water level ${ts.staticWaterLevel_m} m below ground; largest drawdown ${sig(maxDrawdown)} m; drawdown at the end of pumping ${sig(endS)} m. ${TESTED_RATE_IS_NOT_YIELD}`]);
      if (ts.recovery.length && endS > 0) {
        const last = ts.recovery[ts.recovery.length - 1];
        recoveryPercent = Math.max(0, Math.min(100, ((endS - last.sResidual_m) / endS) * 100));
        rows.push(['Recovery', `${sig(recoveryPercent)} % after ${h1(last.tPrime_min)}`, `${tag('Measured')}Residual drawdown ${last.sResidual_m} m after ${h1(last.tPrime_min)}, against ${sig(endS)} m when the pump stopped: recovery = (drawdown at stop - residual) / drawdown at stop.${recoveryPercent < 95 ? ' The water level had not returned to within 5 % of the static level: the borehole may be drawing on storage that refills slowly.' : ''}`]);
      } else rows.push(['Recovery', 'not read', `${tag('Unknown')}No recovery readings: recovery and the Theis recovery method are not available.`]);
      if (fin(ts.pumpIntakeDepth_m)) {
        const avail = ts.pumpIntakeDepth_m - ts.staticWaterLevel_m;
        usedPct = (maxDrawdown / avail) * 100;
        rows.push(['Available drawdown used', `${sig(usedPct)} % (${sig(maxDrawdown)} of ${sig(avail)} m to the pump intake)`, `${tag('Measured')}${usedPct >= 90 ? 'The water level came within 10 % of the pump intake: the borehole could barely sustain this rate during the test. A lower rate, or a deeper pump setting checked by the hydrogeologist, is needed.' : 'Margin left between the pumping level and the pump intake during the test.'}`]);
      }
      // The engine's own rows, unchanged; its "Sustainable yield" row is replaced by the status row below.
      for (const r of constant.rows) if (r[0] !== 'Sustainable yield') rows.push([r[0], r[1], `${/^(Cooper-Jacob|Theis|Hantush|Joint|Transmissivity|Storativity|Leak|Planning|Model comparison)/i.test(r[0]) ? tag('Indicative') : ''}${r[2]}`]);
      if (constant.cooperJacob) rows.push(['Cooper-Jacob: hand check', `T = 2.303 Q / (4π Δs) = 2.303 x ${sig(ts.rate_m3h * 24)} / (4π x ${sig(constant.cooperJacob.slopePerLogCycle_m)}) = ${sig(cooperJacobT(ts.rate_m3h * 24, constant.cooperJacob.slopePerLogCycle_m))} m²/day`, `${tag('Indicative')}Q in m³/day, Δs = drawdown per log cycle of time (Kruseman and de Ridder 1994, eq. 3.7). Valid only when u < 0.01 (see the validity row).`]);
    }
  }
  if (!rec.constantRate?.readings.length && !(rec.stepTest?.steps.length)) errors.push('No test readings entered.');
  rows.push(['Test duration (WRA rule)', permit.sufficient ? 'meets the rule' : INSUFFICIENT_FOR_PERMIT, `${tag(rec.constantRate?.readings.length ? 'Measured' : 'Unknown')}${permit.statement}`]);

  // Equipment limits.
  const equipment: string[] = [];
  const q = rec.constantRate?.rate_m3h ?? (rec.stepTest?.steps.length ? Math.max(...rec.stepTest.steps.map((s) => s.rate_m3h)) : NaN);
  if (fin(rec.equipment.pumpCapacity_m3h) && fin(q)) {
    if (q >= 0.95 * rec.equipment.pumpCapacity_m3h) equipment.push(`The test pump ran at or near its capacity (${q} of ${rec.equipment.pumpCapacity_m3h} m³/h): the rate was limited by the pump, so the borehole's response to higher rates was not tested.`);
    else equipment.push(`The test pump's capacity (${rec.equipment.pumpCapacity_m3h} m³/h) was above the test rate.`);
  } else equipment.push('Test-pump capacity not entered: it cannot be checked whether the pump limited the test rate.');
  equipment.push(rec.equipment.flowMeasurement === 'bucket and stopwatch' ? 'Rate measured with a bucket and stopwatch: the rate is less certain than with a flow meter, and so is everything calculated from it.' : rec.equipment.flowMeasurement === 'not stated' ? 'How the rate was measured is not stated.' : `Rate measured with a ${rec.equipment.flowMeasurement}.`);
  equipment.push(rec.equipment.levelMeasurement === 'not stated' ? 'How the water level was measured is not stated.' : `Water level measured with a ${rec.equipment.levelMeasurement}.`);
  rows.push(['Equipment limits', `${equipment.length} note${equipment.length === 1 ? '' : 's'}`, equipment.join(' ')]);
  rows.push(['Seasonal uncertainty', 'not measured', `${tag('Unknown')}${seasonal}`]);

  // Sustainable yield.
  let sustainable = notDetermined;
  const r = rec.recommendation;
  if (r && fin(r.rate_m3h) && r.rate_m3h >= 0) {
    // Review finding 2: the flag is customer-side data until the reviewer workflow exists.
    const reviewed = reviewCounts(r.reviewVerified);
    const status: EvidenceStatus = reviewed ? 'Professionally assessed' : 'Indicative';
    const extra = [
      fin(r.hoursPerDay) ? `${r.hoursPerDay} h per day` : '', fin(r.pumpSetting_m) ? `pump set at ${r.pumpSetting_m} m` : '',
    ].filter(Boolean).join(', ');
    const above = fin(q) && r.rate_m3h > q ? ` Warning: the recommended rate is above the tested rate (${q} m³/h); this test does not support it.` : '';
    sustainable = {
      status, value: `${r.rate_m3h} m³/h${extra ? ` (${extra})` : ''}`,
      basis: `${reviewed ? 'Hydrogeologist recommendation, reviewed by a verified reviewer' : 'Hydrogeologist recommendation as entered by the customer; NOT verified (Indicative until a verified reviewer approves it)'}: ${r.reviewer || 'reviewer not named'}, report ${r.reportReference || 'not referenced'}, ${r.date || 'date not entered'}.${permit.sufficient ? '' : ` The test is ${INSUFFICIENT_FOR_PERMIT.toLowerCase()}.`}${above}`,
    };
  }
  rows.push(['Sustainable yield', sustainable.value, `${tag(sustainable.status)}${sustainable.basis}`]);
  if (errors.length) rows.push(['Data problems', `${errors.length}`, errors.join(' ')]);

  const outcome: PumpTestInterpretation['outcome'] = errors.length && !constant && !steps ? (rec.constantRate?.readings.length || rec.stepTest?.steps.length ? 'invalid' : 'no test') : 'analysed';
  return { ...base, outcome, errors, warnings, permit, constant, recoveryPercent, maxDrawdown_m: maxDrawdown, availableDrawdownUsedPct: usedPct, steps, equipment, seasonal, sustainable, rows };
}

/** Builds a record's constant-rate series from an import plus the form values. */
export function seriesFromImport(imp: CsvImport, form: { staticWaterLevel_m: number; pumpIntakeDepth_m: number | null; observationDistance_m: number | null }): PumpTestTimeSeries | null {
  if (!imp.constant) return null;
  return { rate_m3h: imp.constant.rate_m3h, rateChanges: imp.constant.rateChanges, readings: imp.constant.readings, pumpingStopped_min: imp.pumpingStopped_min, recovery: imp.recovery, observationDistance_m: form.observationDistance_m, pumpIntakeDepth_m: form.pumpIntakeDepth_m, staticWaterLevel_m: form.staticWaterLevel_m };
}
