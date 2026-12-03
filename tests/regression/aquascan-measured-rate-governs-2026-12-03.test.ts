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
import { computeWellDesign } from '@/external/borehole-ai-engine/src/wellDesignEngine';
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

describe('a measured high-rate pumping test governs the design and is not blocked (published Dalem test + survey)', () => {
  let r: any;
  beforeAll(async () => { r = await run({ ...SURVEY, pumpTest: dalemPumpTest() }); });
  const Q = dalem.Q_m3d / 24; // 31.7 m³/h, as pumped

  it('executive yield, drill decision and the pump/well design all use the measured tested rate', () => {
    expect(r.estimatedYield).toBeCloseTo(Q, 1);
    expect(r.drillDecision.expectedYield_m3hr).toBeCloseTo(Q, 1);
    expect(r.wellDesign.drawdown.designPumpingRate_m3hr).toBeCloseTo(Q, 6); // was 19.19 (modelled cap)
    expect(r.wellDesign.pump.designFlow_m3hr).toBeCloseTo(Q, 6);
  });

  it('the design uses T and S analysed from the readings (not the satellite model) and the measured static level', () => {
    const prov = r.wellDesign.dataProvenance as { parameter: string; source: string; note: string }[];
    const T = prov.find((p) => p.parameter === 'Transmissivity')!;
    expect(T.source).toBe('field_measured');
    expect(r.wellDesign.drawdown.reconciledTransmissivity_m2day).toBeCloseTo(r.pumpTestTimeSeries.transmissivity.value_m2d, 2);
    const Y = prov.find((p) => p.parameter === 'Estimated yield')!;
    expect(Y.source).toBe('field_measured');
    expect(Y.note).toMatch(/^Measured: 31\.7\d* m³\/h tested in the field pumping test/);
    expect(Y.note).not.toMatch(/image analysis|satellite/i);
  });

  it('the report auditor passes the cross-engine check, and the full PDF is produced with section 27', async () => {
    expect(cross(r).severity).not.toBe('FAIL');
    pdfText.length = 0;
    await generatePDFReport(r, 'professional'); // threw AuditBlockError before the fix
    const pdf = pdfText.join('\n');
    expect(pdf).toContain('27. Pump Test Analysis (Theis / Cooper-Jacob / Hantush-Jacob leaky)');
    expect(pdf).toContain('Leakage through a confining layer was diagnosed (4 observation wells together)');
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

describe('well-design engine: the measured rate is never capped by a modelled limit', () => {
  const inp = (over: any) => ({
    recommendedDepth_m: 60, estimatedYield_m3hr: 30, staticWaterLevel_m: 20, aquiferType: 'unconfined', primaryRockType: 'sandstone', soilType: 'sand',
    transmissivity_m2day: 5, storativity: 0.05, hasPumpTestData: true, isFieldValidated: true, ...over,
  });
  it('low modelled T: the design keeps the 30 m³/h pumped and says the model gives less', () => {
    const wd = computeWellDesign(inp({ measuredTestedRate_m3hr: 30 }) as any);
    expect(wd.drawdown.designPumpingRate_m3hr).toBe(30);
    expect(wd.designNotes.join(' ')).toMatch(/MEASURED RATE GOVERNS: .* below the 30 m³\/hr actually pumped in the field test/);
    expect(wd.designNotes.join(' ')).not.toMatch(/AQUIFER-LIMITED YIELD/);
  });
  it('no measured rate (desktop): the aquifer-limited cap still applies', () => {
    const wd = computeWellDesign(inp({ hasPumpTestData: false, isFieldValidated: false }) as any);
    expect(wd.drawdown.designPumpingRate_m3hr).toBeLessThan(30);
    expect(wd.designNotes.join(' ')).toMatch(/AQUIFER-LIMITED YIELD/);
  });
});
