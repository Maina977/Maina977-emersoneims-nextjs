// @vitest-environment jsdom
/**
 * 2026-12-03 (follow-up to CA-11): a genuine high-rate pumping test was BLOCKED by the report
 * auditor ("cross-engine contradiction"): the measured tested rate (published Dalem test,
 * 761 m³/d = 31.7 m³/h) was compared with a modelled well-design rate (19.19 m³/h) derived
 * from a modelled transmissivity. Measured evidence must govern the modelled design figures.
 * Real engine (network down) and the real PDF code.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.setConfig({ testTimeout: 300000, hookTimeout: 300000 });
const pdfText: string[] = [];
vi.mock('jspdf', async (orig) => {
  const m: any = await orig();
  const J = m.default ?? m.jsPDF;
  class Recording extends J {
    constructor(...a: any[]) {
      super(...a);
      const t = (this as any).text.bind(this);
      (this as any).text = (s: any, ...rest: any[]) => { pdfText.push(Array.isArray(s) ? s.join(' ') : String(s)); return t(s, ...rest); };
      (this as any).save = () => {};
    }
  }
  return { ...m, default: Recording, jsPDF: Recording };
});

import { BoreholeAnalyzer } from '@/external/borehole-ai-engine/src/boreholeAnalyzer';
import { validateSurvey, validatePumpingTest } from '@/external/borehole-ai-engine/src/fieldEvidence';
import { generatePDFReport } from '@/external/borehole-ai-engine/src/reportGenerator';
import { auditCrossEngineReconciliation } from '@/external/borehole-ai-engine/src/reportAuditor';
import { computeWellDesign, MIN_GOVERNING_TEST_HOURS, requiredTestHours } from '@/external/borehole-ai-engine/src/wellDesignEngine';
import dalem from '../fixtures/dalem.json';

const NEUTRAL = { metadata: {}, terrainType: 'unknown', vegetationDensity: 0.3, soilColor: 'brown', rockExposure: false, waterBodies: false, classifications: [], pixelAnalysis: {}, vegetationScore: 0.3, waterProbability: 0.3, isReliableTerrainImage: false, locationMethod: 'none', locationContext: {}, gpsSource: 'none', predictions: [] };
beforeAll(() => {
  const fail = async () => { throw new TypeError('network disabled (test)'); };
  (window as any).fetch = fail; (globalThis as any).fetch = fail;
  (URL as any).createObjectURL = () => 'blob:test'; (URL as any).revokeObjectURL = () => {};
  (HTMLCanvasElement.prototype as any).getContext = function () {
    return new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : typeof k === 'string' && ['fillStyle', 'strokeStyle', 'font', 'lineWidth', 'textAlign', 'textBaseline', 'globalAlpha'].includes(k) ? '' : () => {}), set: () => true });
  };
  (HTMLCanvasElement.prototype as any).toDataURL = () => 'data:image/png;base64,AA==';
});
const NOW = new Date('2026-12-03T12:00:00Z');
const SURVEY = (validateSurvey as any)({ source: 'TEST Geophysics Ltd', date: '2026-10-01', method: 'Schlumberger array, IPI2Win inversion', reference: 'TEST-VES-01', surveyType: 'VES', aquiferTopM: 45, aquiferBottomM: 80 } as any, NOW).value;
async function run(fd?: any) {
  const an = new BoreholeAnalyzer();
  const det = (an as any).imageDetector;
  det.analyzeImage = vi.fn(async () => JSON.parse(JSON.stringify(NEUTRAL)));
  det.reverseGeocode = vi.fn(async () => ({ source: 'none' }));
  const r: any = await an.analyzeImage(new File([new Uint8Array([1])], '__aquascan-no-photo__.jpg', { type: 'image/jpeg' }), undefined, { latitude: 1.0157, longitude: 35.0062 } as any, fd);
  r.gpsSource = 'manual';
  return r;
}

const d = dalem.piezometers;
const day = (rows: number[][]) => rows.map(([t, v]) => ({ tMin: Number((t * 1440).toFixed(3)), value: v }));
function dalemPumpTest() {
  const v = validatePumpingTest({
    source: 'Kruseman & de Ridder (1994), Table 4.2 (published test, not EmersonEIMS data)', date: '1961-01-01', method: 'constant-rate test, corrected drawdowns', reference: 'KdR-1994-T4.2',
    testType: 'time-series', staticLevelM: 0,
    timeSeries: {
      rateM3h: dalem.Q_m3d / 24, valuesAre: 'drawdown', readings: day(d.P90.readings_t_days_s_m), rateChanges: [], pumpingStoppedMin: null, recovery: [],
      observationDistanceM: 90, pumpIntakeDepthM: null,
      otherObservationWells: [d.P30, d.P60, d.P120].map((p) => ({ distanceM: p.r_m, readings: day(p.readings_t_days_s_m) })),
    },
  } as any, NOW);
  if (!v.ok) throw new Error(v.errors.join(' '));
  return v.value.pumpTest;
}

const cross = (r: any) => auditCrossEngineReconciliation(r);

describe('published Dalem test (7.99 h) + survey: not blocked; the tested rate is too short to govern, so the aquifer cap applies and both figures are stated (review B1)', () => {
  let r: any;
  beforeAll(async () => { r = await run({ ...SURVEY, pumpTest: dalemPumpTest() }); });
  const Q = dalem.Q_m3d / 24; // 31.7 m³/h, as pumped for 8 hours

  it('the 8-hour (7.99 h) test does not meet the 24 h criterion (Kruseman & de Ridder 1994, section 2.7): the design is the aquifer-limited rate', () => {
    const gov = r.wellDesign.drawdown.measuredRateGovernance;
    expect(MIN_GOVERNING_TEST_HOURS).toBe(24);
    expect(gov.testedRate_m3hr).toBeCloseTo(Q, 6);
    expect(gov.testDuration_h).toBeCloseTo(8, 0);
    expect(gov.governs).toBe(false);
    expect(gov.reason).toMatch(/less than the 24 h needed/);
    const dr = r.wellDesign.drawdown.designPumpingRate_m3hr;
    // 2026-12-06 (audit A3): with Walton's (1962) well-loss constant in its real units (0.5 min²/m⁵ =
    // 2.41e-7 day²/m⁵) the well loss at 761 m³/d is ~0.1 m, not ~29 m, so the Dalem aquifer (leaky,
    // T in the thousands of m²/d) is not the limit: the modelled limit is at or above the tested rate,
    // the design takes the tested rate, and it is never above what was pumped.
    expect(gov.modelLimit_m3hr).toBeGreaterThanOrEqual(Q * 0.98);
    expect(dr).toBeLessThanOrEqual(Q + 1e-9);
    expect(dr).toBeGreaterThan(19.19); // the measured T now feeds the model (was 19.19 with the satellite T)
    expect(r.wellDesign.pump.designFlow_m3hr).toBe(dr);
    // one governing figure: executive and drill decision follow the design rate
    expect(r.estimatedYield).toBe(dr);
    expect(r.drillDecision.expectedYield_m3hr).toBe(dr);
  });

  it('both figures are stated and labelled: tested rate (measured, short test) and design rate (modelled aquifer limit)', () => {
    expect(r.governingYieldNote).toMatch(/^Tested rate 31\.7\d* m³\/h \(measured, short test, not yet proven long-term\): the test lasted 7\.99 h, less than the 24 h/);
    expect(r.governingYieldNote).toMatch(/modelled aquifer limit \([\d.]+ m³\/h\) is not below it, so the design uses [\d.]+ m³\/h/);
    expect(r.governingYieldNote).toMatch(/constant-rate test of at least 24 hours confirms the long-term rate/);
    expect(r.wellDesign.designNotes.join(' ')).toMatch(/TESTED RATE NOT USED AS THE DESIGN RATE: the test lasted 7\.99 h, less than the 24 h/);
    expect(r.wellDesign.designNotes.join(' ')).toMatch(/Kruseman & de Ridder 1994, section 2\.7/);
  });

  it('the design uses T and S analysed from the readings (not the satellite model); the static level is not taken from the observation well', () => {
    const prov = r.wellDesign.dataProvenance as { parameter: string; source: string; note: string }[];
    expect(prov.find((p) => p.parameter === 'Transmissivity')!.source).toBe('field_measured');
    const Y = prov.find((p) => p.parameter === 'Estimated yield')!;
    expect(Y.source).toBe('field_measured');
    expect(Y.note).toMatch(/^Measured: 31\.7\d* m³\/h tested in the field pumping test .*for 7\.99 h/);
    expect(Y.note).toMatch(/confirm the borehole ID on the test record/);
    expect(Y.note).not.toMatch(/image analysis|satellite/i);
    // the main record is an observation well at 90 m: its level is not the pumped well's
    // (network is off in the test, so the stated half-depth planning assumption is used instead)
    expect(r.pumpHeadAssumption).toMatch(/half the planned depth/);
  });

  it('the auditor passes and the full PDF is produced, with the leaky-results note', async () => {
    expect(cross(r).severity).not.toBe('FAIL');
    pdfText.length = 0;
    await generatePDFReport(r, 'professional'); // threw AuditBlockError before 3c9b75dd
    const pdf = pdfText.join('\n');
    expect(pdf).toContain('27. Pump Test Analysis (Theis / Cooper-Jacob / Hantush-Jacob leaky)');
    expect(pdf).toContain('Leakage through a confining layer was diagnosed (4 observation wells together); the leaky-aquifer results are used');
  });
});

describe('a short high-rate summary test (2 h at 30 m³/h): capped, both figures shown, not blocked', () => {
  let r: any;
  beforeAll(async () => {
    const v = (validatePumpingTest as any)({ source: 'TEST Drillers', date: '2026-11-10', method: 'constant-rate test', reference: 'TEST-PT-SHORT', testType: 'constant-rate', durationHrs: 2, rateM3h: 30, staticLevelM: 18, dynamicLevelM: 30, recoveryLevelM: 19, recoveryHrs: 2 }, NOW);
    if (!v.ok) throw new Error(v.errors.join(' '));
    r = await run({ ...SURVEY, ...v.value });
  });
  it('the tested 30 m³/h does not govern; the governing yield is the design rate and the note gives both', () => {
    const gov = r.wellDesign.drawdown.measuredRateGovernance;
    expect(gov.governs).toBe(false);
    expect(gov.testDuration_h).toBe(2);
    expect(gov.pumpingWellDrawdown_m).toBe(12); // measured in the pumped well (30 - 18)
    const dr = r.wellDesign.drawdown.designPumpingRate_m3hr;
    if (dr < 30) {
      expect(r.estimatedYield).toBe(dr);
      expect(r.governingYieldNote).toMatch(/^Tested rate 30 m³\/h \(measured, short test, not a long-term design rate\): the test lasted 2 h/);
    } else {
      expect(r.wellDesign.designNotes.join(' ')).toMatch(/the tested rate, within the modelled aquifer limit/);
    }
    expect(cross(r).severity).not.toBe('FAIL');
  });
});

describe('S4: the PDF lead note follows what was used ("not determined" and "possible")', () => {
  const one = (k: 'P90' | 'P60') => {
    const v = validatePumpingTest({
      source: 'Kruseman & de Ridder (1994), Table 4.2 (published test, not EmersonEIMS data)', date: '1961-01-01', method: 'constant-rate test, corrected drawdowns', reference: 'KdR-1994-T4.2',
      testType: 'time-series', staticLevelM: 0,
      timeSeries: { rateM3h: dalem.Q_m3d / 24, valuesAre: 'drawdown', readings: day((d as any)[k].readings_t_days_s_m), rateChanges: [], pumpingStoppedMin: null, recovery: [], observationDistanceM: (d as any)[k].r_m, pumpIntakeDepthM: null },
    } as any, NOW);
    if (!v.ok) throw new Error(v.errors.join(' '));
    return v.value.pumpTest;
  };
  it('90 m alone (diagnosed, T not determined): the note says no transmissivity is given', async () => {
    const r = await run({ ...SURVEY, pumpTest: one('P90') });
    expect(r.pumpTestTimeSeries.leakage.diagnosed).toBe(true);
    expect(r.pumpTestTimeSeries.leakage.usable).toBe(false);
    pdfText.length = 0;
    await generatePDFReport(r, 'professional');
    const pdf = pdfText.join('\n');
    expect(pdf).toContain('Leakage through a confining layer was diagnosed (from the main record), but the leaky-aquifer fit does not determine transmissivity within the stated tolerance, so no transmissivity is given');
    expect(pdf).not.toContain('the leaky-aquifer results are used');
  });
  it('60 m alone (possible, not confirmed): the note says so and that the confined values may be overstated', async () => {
    const r = await run({ ...SURVEY, pumpTest: one('P60') });
    expect(r.pumpTestTimeSeries.leakage.possible).toBe(true);
    pdfText.length = 0;
    await generatePDFReport(r, 'professional');
    const pdf = pdfText.join('\n');
    expect(pdf).toContain('Leakage through a confining layer is possible but not confirmed (see the warning below); the confined-model values are reported and may be overstated.');
    expect(pdf).not.toContain('none was diagnosed');
  });
});

describe('genuine contradictions are still blocked', () => {
  const base = (over: any) => ({
    estimatedYield: 10, drillDecision: { expectedYield_m3hr: 10 },
    wellDesign: { drawdown: { designPumpingRate_m3hr: 10 }, dataProvenance: [{ parameter: 'Estimated yield', source: 'estimated', note: 'model' }] },
    ...over,
  });

  it('desktop (no test): an executive yield 1.6× above the aquifer-limited design rate', () => {
    const c = cross(base({ wellDesign: { drawdown: { designPumpingRate_m3hr: 2 }, dataProvenance: [] } }));
    expect(c.severity).toBe('FAIL');
    expect(c.details).toMatch(/aquifer-limited design rate must become the ONE governing yield/);
  });

  it('with a pumping test: a design that does not use the measured rate is blocked, naming the measured rate', () => {
    const c = cross(base({ fieldData: { pumpTest: { sustainableYieldM3Hr: 10 } }, wellDesign: { drawdown: { designPumpingRate_m3hr: 3 }, dataProvenance: [{ parameter: 'Estimated yield', source: 'field_measured', note: 'Measured: 10 m³/h tested' }] } }));
    expect(c.severity).toBe('FAIL');
    expect(c.details).toMatch(/pumping test measured 10 m³\/hr\. The measured tested rate must govern/);
  });

  it('two measured rates that disagree (summary vs its own timed record)', () => {
    const c = cross(base({ fieldData: { pumpTest: { sustainableYieldM3Hr: 10, timeSeries: { rate_m3h: 14 } } } }));
    expect(c.severity).toBe('FAIL');
    expect(c.details).toMatch(/Two measured pumping rates disagree: the test summary says 10 m³\/hr but its timed readings were taken at 14 m³\/hr/);
  });

  it('a modelled yield labelled "field measured" with no test, and a measured yield described as a model estimate', () => {
    const a = cross(base({ wellDesign: { drawdown: { designPumpingRate_m3hr: 10 }, dataProvenance: [{ parameter: 'Estimated yield', source: 'field_measured', note: 'x' }] } }));
    expect(a.severity).toBe('FAIL');
    expect(a.details).toMatch(/no pumping test was entered: a modelled yield may not be presented as measured/);
    const b = cross(base({ fieldData: { pumpTest: { sustainableYieldM3Hr: 10 } }, wellDesign: { drawdown: { designPumpingRate_m3hr: 10 }, dataProvenance: [{ parameter: 'Estimated yield', source: 'field_measured', note: 'image analysis only (no regional borehole data available)' }] } }));
    expect(b.severity).toBe('FAIL');
    expect(b.details).toMatch(/describes it as a model estimate/);
  });

  it('consistent measured case passes', () => {
    const c = cross(base({ fieldData: { pumpTest: { sustainableYieldM3Hr: 10, timeSeries: { rate_m3h: 10 } } }, wellDesign: { drawdown: { designPumpingRate_m3hr: 10 }, dataProvenance: [{ parameter: 'Estimated yield', source: 'field_measured', note: 'Measured: 10 m³/h tested in the field pumping test.' }] } }));
    expect(c.severity).not.toBe('FAIL');
  });
});

describe('well-design engine: a tested rate governs only after a test of at least 24 h with drawdown within the available drawdown (review B1)', () => {
  const inp = (over: any) => ({
    recommendedDepth_m: 60, estimatedYield_m3hr: 30, staticWaterLevel_m: 20, aquiferType: 'basement', primaryRockType: 'granite', soilType: 'clay',
    transmissivity_m2day: 5, storativity: 0.001, hasPumpTestData: true, isFieldValidated: true, measuredTestedRate_m3hr: 30, ...over,
  });
  const notes = (wd: any) => wd.designNotes.join(' ');

  it('Basement, 2 h at 30 m³/h: capped at the modelled aquifer limit, both figures stated', () => {
    const wd: any = computeWellDesign(inp({ measuredTestDuration_h: 2, measuredPumpingWellDrawdown_m: 12 }));
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
    expect(wd.drawdown.measuredRateGovernance.governs).toBe(false);
    expect(notes(wd)).toMatch(/TESTED RATE NOT USED AS THE DESIGN RATE: the test lasted 2 h, less than the 72 h needed .*aquifer type not established by the test evidence/);
    expect(notes(wd)).toMatch(/Tested rate 30 m³\/hr \(measured, short test, not a long-term design rate\); design rate [\d.]+ m³\/hr \(modelled aquifer limit\)/);
    expect(notes(wd)).toMatch(/AQUIFER-LIMITED YIELD/);
  });

  it('unknown duration: does not govern', () => {
    const wd: any = computeWellDesign(inp({ measuredTestDuration_h: null }));
    expect(wd.drawdown.measuredRateGovernance.governs).toBe(false);
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
  });

  it('re-review N-a: required duration by aquifer type (K&dR 1994 section 2.7): confined 24 h, leaky 24 h, unconfined 72 h, not established 72 h', () => {
    expect(requiredTestHours('confined').hours).toBe(24);
    expect(requiredTestHours('leaky').hours).toBe(24);
    expect(requiredTestHours('unconfined').hours).toBe(72);
    expect(requiredTestHours(null).hours).toBe(72);
    expect(requiredTestHours(null).basis).toMatch(/not established by the test evidence, so the conservative 72 h/);
    const g = (o: any) => (computeWellDesign(inp(o)) as any).drawdown.measuredRateGovernance;
    expect(g({ measuredTestDuration_h: 24, measuredPumpingWellDrawdown_m: 20 }).governs).toBe(false); // type unknown: 72 h needed
    expect(g({ measuredTestDuration_h: 24, measuredPumpingWellDrawdown_m: 20 }).requiredHours).toBe(72);
    expect(g({ measuredTestDuration_h: 72, measuredPumpingWellDrawdown_m: 20 }).governs).toBe(true);
    expect(g({ measuredTestDuration_h: 24, measuredPumpingWellDrawdown_m: 20, testAquiferType: 'leaky' }).governs).toBe(true);
    expect(g({ measuredTestDuration_h: 48, measuredPumpingWellDrawdown_m: 20, testAquiferType: 'unconfined' }).governs).toBe(false);
  });

  it('re-review N-b: the available drawdown is described precisely (static level to 5 m above the planned depth)', () => {
    const gov = (computeWellDesign(inp({ measuredTestDuration_h: 72, measuredPumpingWellDrawdown_m: 50 })) as any).drawdown.measuredRateGovernance;
    expect(gov.reason).toMatch(/exceeds the [\d.]+ m available drawdown \(static level to 5 m above the planned depth of 60 m\)/);
    expect(gov.reason).not.toMatch(/pump intake/);
  });

  it('24 h test on a confined aquifer, drawdown within the available drawdown: the measured rate governs and the lower model figure is stated', () => {
    const wd: any = computeWellDesign(inp({ measuredTestDuration_h: 24, measuredPumpingWellDrawdown_m: 20, testAquiferType: 'confined' }));
    expect(wd.drawdown.designPumpingRate_m3hr).toBe(30);
    expect(wd.drawdown.measuredRateGovernance.governs).toBe(true);
    expect(notes(wd)).toMatch(/MEASURED RATE GOVERNS: .* below the 30 m³\/hr actually pumped in the field test/);
    expect(notes(wd)).not.toMatch(/AQUIFER-LIMITED YIELD/);
  });

  it('24 h test but the measured drawdown exceeds the available drawdown: capped', () => {
    const wd: any = computeWellDesign(inp({ measuredTestDuration_h: 48, measuredPumpingWellDrawdown_m: 50, testAquiferType: 'confined' }));
    expect(wd.drawdown.measuredRateGovernance.governs).toBe(false);
    expect(wd.drawdown.measuredRateGovernance.reason).toMatch(/measured end-of-test drawdown in the pumped well \(50 m\) exceeds the [\d.]+ m available drawdown/);
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
  });

  it('independent review 2026-12-06: a long-enough test whose drawdown exceeds the available drawdown is NOT called short; the rate is scaled by the tested specific capacity', () => {
    // Available drawdown = planned depth − 5 m − static level = 60 − 5 − 20 = 35 m (the reason text states it).
    // Specific capacity = 30 / 50 = 0.6 m³/h per m → 0.6 × 35 = 21 m³/h (floored to 2 dp), unless the model is lower.
    const wd: any = computeWellDesign(inp({ measuredTestDuration_h: 48, measuredPumpingWellDrawdown_m: 50, testAquiferType: 'confined' }));
    const avail = Number(/exceeds the ([\d.]+) m available drawdown/.exec(wd.drawdown.measuredRateGovernance.reason)![1]);
    const cap = Math.floor(30 * (avail / 50) * 100) / 100;
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThanOrEqual(cap);
    expect(notes(wd)).toMatch(/TESTED RATE TOO HIGH FOR THIS BOREHOLE: .*Tested rate 30 m³\/hr over 48 h/);
    expect(notes(wd)).toMatch(/tested specific capacity \(0\.600 m³\/hr per m of drawdown\)/);
    expect(notes(wd)).not.toMatch(/short test/);
  });

  it('independent review 2026-12-06: with a high-transmissivity model the drawdown case still cuts the rate (model limit not below the tested rate)', () => {
    // T = 2,000 m²/d: the model alone would allow ≥ 30 m³/h; the field drawdown (50 m > available) must still cut it.
    const wd: any = computeWellDesign(inp({ transmissivity_m2day: 2000, storativity: 0.0005, measuredTestDuration_h: 48, measuredPumpingWellDrawdown_m: 50, testAquiferType: 'confined' }));
    const avail = Number(/exceeds the ([\d.]+) m available drawdown/.exec(wd.drawdown.measuredRateGovernance.reason)![1]);
    expect(wd.drawdown.designPumpingRate_m3hr).toBe(Math.floor(30 * (avail / 50) * 100) / 100);
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
  });

  it('desktop run (no test): the aquifer-limited cap applies, no governance record', () => {
    const wd: any = computeWellDesign(inp({ hasPumpTestData: false, isFieldValidated: false, measuredTestedRate_m3hr: undefined }));
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
    expect(wd.drawdown.measuredRateGovernance).toBeNull();
    expect(notes(wd)).toMatch(/AQUIFER-LIMITED YIELD/);
  });

  it('auditor: a design that lets a short test govern is blocked', () => {
    const c = cross({ estimatedYield: 30, drillDecision: { expectedYield_m3hr: 30 }, fieldData: { pumpTest: { sustainableYieldM3Hr: 30 } },
      wellDesign: { drawdown: { designPumpingRate_m3hr: 30, measuredRateGovernance: { testedRate_m3hr: 30, testDuration_h: 2, governs: true } }, dataProvenance: [{ parameter: 'Estimated yield', source: 'field_measured', note: 'Measured: 30 m³/h tested' }] } });
    expect(c.severity).toBe('FAIL');
    expect(c.details).toMatch(/the test lasted 2 h \(at least 24 h needed\)/);
  });
});
