// @vitest-environment jsdom
/**
 * Management decision 2026-12-03 (Pro upgrade, Phase 1):
 * - a geophysical (VES/ERT) depth is evidence of the productive formation (Indicative), never a
 *   drilling depth; the drilling-depth target (output B) is "Not yet supplied" on the summary card
 *   and in every export until a documented, reviewed professional target exists (Phase 2 import);
 * - drilling is priced per metre of that target, so no project cost is shown without it;
 * - every technical tab and every full-report section carries one evidence status.
 * Real engine run (network down) with a survey and a pumping test, real export code; every
 * string the PDF writes is recorded by wrapping jsPDF's text().
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.setConfig({ testTimeout: 300000 });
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
import { generatePDFReport, csvReportRows, jsonReportData, drillDepthGuard, isSectionHeading, DRILL_DEPTH_WITHHELD } from '@/external/borehole-ai-engine/src/reportGenerator';
import { governingSummary } from '@/external/borehole-ai-engine/src/governingSummary';
import { displayDepth } from '@/external/borehole-ai-engine/src/displayFigures';
import { evidenceGate, siteEvidenceFrom, evidenceChecklist, DRILL_TARGET_NOT_SUPPLIED } from '@/external/borehole-ai-engine/src/evidenceGate';
import { threeDepths } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { tabStatus, TABS_WITHOUT_FINDINGS } from '@/external/borehole-ai-engine/src/sectionStatus';
import { EVIDENCE_STATUSES } from '@/external/borehole-ai-engine/src/evidenceRegister';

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
const NOW = new Date('2026-11-25T12:00:00Z');
const SURVEY = (validateSurvey as any)({ source: 'TEST Geophysics Ltd', date: '2026-10-01', method: 'Schlumberger array, IPI2Win inversion', reference: 'TEST-VES-01', surveyType: 'VES', aquiferTopM: 45, aquiferBottomM: 80 } as any, NOW).value;
const PUMP = (validatePumpingTest as any)({ source: 'TEST Drillers', date: '2026-11-10', method: 'constant-rate test', reference: 'TEST-PT-07', testType: 'constant-rate', durationHrs: 24, rateM3h: 2, staticLevelM: 18, dynamicLevelM: 41.5, recoveryLevelM: 19.2, recoveryHrs: 12 } as any, NOW).value;

async function run(fd?: any) {
  const an = new BoreholeAnalyzer();
  const det = (an as any).imageDetector;
  det.analyzeImage = vi.fn(async () => JSON.parse(JSON.stringify(NEUTRAL)));
  det.reverseGeocode = vi.fn(async () => ({ source: 'none' }));
  const r: any = await an.analyzeImage(new File([new Uint8Array([1])], '__aquascan-no-photo__.jpg', { type: 'image/jpeg' }), undefined, { latitude: 1.0157, longitude: 35.0062 } as any, fd);
  r.gpsSource = 'manual';
  return r;
}

describe('the gate: a survey is the productive formation; the drilling depth needs the target (B)', () => {
  it('survey + pumping test: full-report mode unchanged, but no drilling-depth target and no cost', () => {
    const g = evidenceGate({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP }) });
    expect(g).toMatchObject({ depth: true, yield: true, drillTarget: false, cost: false });
    expect(displayDepth({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP }), recommendedDepth: 72 }).shown).toBe(false);
    expect(displayDepth({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP }), recommendedDepth: 72 })).toMatchObject({ text: DRILL_TARGET_NOT_SUPPLIED });
    const c = evidenceChecklist({ ...SURVEY, ...PUMP });
    expect(c[0]).toMatchObject({ figure: 'Drilling depth', ok: false });
    expect(c[0].needs.join(' ')).toMatch(/drilling-depth target/);
  });

  it('only a documented target approved by a verified reviewer counts; a customer-set flag or a missing reference does not', () => {
    const target = { drillingDepthM: 90, source: 'TEST Hydro Ltd', reportReference: 'HG-1', date: '2026-11-20', reviewVerified: true };
    expect(evidenceGate({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP, professionalDrillingTarget: target }) })).toMatchObject({ drillTarget: true, cost: true });
    expect(evidenceGate({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP, professionalDrillingTarget: { ...target, reviewVerified: false } }) }).drillTarget).toBe(false);
    expect(evidenceGate({ siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP, professionalDrillingTarget: { ...target, reportReference: ' ' } }) }).drillTarget).toBe(false);
    const t = threeDepths({ fieldData: { ...SURVEY, ...PUMP, professionalDrillingTarget: target }, siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP, professionalDrillingTarget: target }) } as any);
    expect(t[1].slots[1]).toMatchObject({ status: 'Professionally assessed', value: '90 m (drilling-depth target)' });
  });

  it('the survey depth is Indicative evidence of the productive formation, and the drilling-depth target B is "Not yet supplied"', () => {
    const fd = { ...SURVEY, ...PUMP };
    const t = threeDepths({ fieldData: fd, siteEvidence: siteEvidenceFrom(fd) } as any);
    expect(t[2].slots[1].status).toBe('Indicative');
    expect(t[2].slots[1].basis).toMatch(/not a drilling depth/);
    expect(t[1].slots[1].value).toBe('Not yet supplied');
  });

  it('the PDF guard withholds the governing depth figures and the prices, and nothing else', () => {
    const r: any = { siteEvidence: siteEvidenceFrom({ ...SURVEY, ...PUMP }), recommendedDepth: 72, uncertainty: { depthRange: [60, 84] } };
    const g = drillDepthGuard(r)!;
    expect(g('Proceed with drilling at recommended depth of 72m (range: 60-84m).')).toBe(`Proceed with drilling at recommended depth of ${DRILL_DEPTH_WITHHELD} (range: 60-${DRILL_DEPTH_WITHHELD}).`.replace('60-', '60-'));
    expect(g('Static water level 18 m; drawdown 23.5 m; 4.72 m; 172 m')).toBe('Static water level 18 m; drawdown 23.5 m; 4.72 m; 172 m');
    expect(g('Total: $12,400 (KSh 1,600,000)')).not.toMatch(/\$12,400|KSh 1,600,000/);
    expect(isSectionHeading('5.1 Cost Breakdown & ROI Analysis', 16)).toBe(true);
    expect(isSectionHeading('INVESTMENT AT A GLANCE', 11)).toBe(true);
    expect(isSectionHeading('INVESTMENT AT A GLANCE', 8)).toBe(false);
  });
});

describe('survey + pumping test, real engine run: no drilling depth and no price in any full export; every section has a status', () => {
  it('full PDF, Word/Excel/CSV (governing summary) and JSON', async () => {
    const r = await run({ ...SURVEY, ...PUMP });
    expect(evidenceGate(r)).toMatchObject({ depth: true, yield: true, drillTarget: false });
    const d = Math.round(Number(r.recommendedDepth));
    expect(d).toBeGreaterThan(10); // a modelled depth exists, so its absence below is meaningful
    pdfText.length = 0;
    await generatePDFReport(r, 'professional');
    const pdf = pdfText.join('\n');
    expect(pdf).toMatch(/DRILLING-DEPTH TARGET/);
    expect(pdf).toMatch(/Not yet supplied/);
    expect(pdf).not.toMatch(new RegExp(`(?<![\\d.,])\\b${d}(\\.\\d+)?\\s?m\\b(?![³3/])`));
    expect(pdf).not.toMatch(/DRILLING DEPTH \(FIELD SURVEY\)|Proceed with drilling at recommended depth/);
    expect(pdfText.filter((s) => /\$\s?\d{2,}|KSh\s?\d/.test(s))).toEqual([]);
    // Every section heading carries its evidence status: appended to the heading, or (when the
    // heading is too long for the line) drawn as a small label right after it.
    const LABEL = /\[Evidence: (Measured|Professionally assessed|Regional estimate|Indicative|Unknown|mixed, see Evidence classification)\]/;
    const labelled = (h: RegExp) => {
      const i = pdfText.findIndex((s) => h.test(s));
      return i >= 0 && (LABEL.test(pdfText[i]) || LABEL.test(pdfText[i + 1] ?? ''));
    };
    for (const h of [/^1\. Executive Summary/, /^INVESTMENT AT A GLANCE/, /^EVIDENCE CLASSIFICATION/, /^WHAT THIS MEANS FOR YOU/]) {
      expect(pdfText.some((s) => h.test(s)), String(h)).toBe(true);
      expect(labelled(h), String(h)).toBe(true);
    }
    // Numbered section headings drawn in this run carry the label on the heading itself.
    expect(pdfText.filter((s) => LABEL.test(s)).length).toBeGreaterThanOrEqual(10);
    expect(pdfText.some((s) => /^2\. Water Quality Analysis {2}\[Evidence: Indicative\]$/.test(s))).toBe(true);
    expect(pdfText.some((s) => /^27\. Pump Test.*\[Evidence: Measured\]$/.test(s))).toBe(true);

    const gs = governingSummary(r, 'TEST');
    for (const s of gs) expect(s.notes?.[0], s.title).toMatch(/^Evidence status: (Measured|Professionally assessed|Regional estimate|Indicative|Unknown|mixed)/);
    const costs = gs.find((s) => s.title.startsWith('Costs'))!;
    expect(costs.rows.flat().join(' ')).toMatch(/Quotation after survey/);
    expect(costs.rows.flat().join(' ')).not.toMatch(/\$\s?\d|KSh\s?\d/);
    const planned = gs.find((s) => s.title === 'Verdict')!.rows.find((x) => x[0] === 'Planned depth')!;
    expect(planned[1]).toBe(DRILL_TARGET_NOT_SUPPLIED);
    const csv = csvReportRows(r).map((x) => x.join(' | ')).join('\n');
    expect(csv).not.toMatch(new RegExp(`(?<![\\d.,])\\b${d}\\s?m\\b`));

    const j: any = jsonReportData(r);
    expect(j.recommendedDepth).toBeNull();
    expect(j.drillingDepthTarget.status).toBe('Not yet supplied');
    expect(j.fieldEvidence.drillingDepthTarget.status).toBe('Not yet supplied');
    expect(j.fieldEvidence.productiveFormation.source).toMatch(/interpreted aquifer 45-80 m/);
    expect(j.fieldData).toBeTruthy(); // entered evidence kept as entered
  });
});

describe('every result tab carries one status (or is listed as holding no finding)', () => {
  const TABS = ['overview','verification','geolocation','remote-sensing','satellite-rs','gldas-groundwater','realtime-water','subsurface-3d','survey-plan','hybrid-geophysics','advanced-geophysics','aquifer-sim','historical','borehole-records','subsurface','geological','rock-sites','topographic','scenarios','water','costs','solar','roi','strategy','climate','probability','risk','risk-decision','confidence-quality','geophysics-fusion','fracture-ai','aquifer-type','recharge-model','drill-map','micro-siting','calibration-loop','borehole-intelligence','pump-test','lithology','ert-interpretation','source-agreement','drought-analysis','hydrochemistry','data-quality','drilling-prediction','regional-model','site-identity','drill-decision','risk-register','pump-protocol','prediction-table','confidence-breakdown','well-design','data-provenance','methodology','report'];
  it.each([['desktop', {}], ['survey + pumping test', { ...SURVEY, ...PUMP }]] as const)('%s', (_n, fd) => {
    const r: any = { fieldData: fd, siteEvidence: siteEvidenceFrom(fd as any), waterQuality: {} };
    for (const t of TABS) {
      const s = tabStatus(t, r);
      if (TABS_WITHOUT_FINDINGS.has(t)) { expect(s, t).toBeNull(); continue; }
      expect([...EVIDENCE_STATUSES, 'Mixed'], t).toContain(s!.status);
      expect(s!.basis.length, t).toBeGreaterThan(10);
    }
    expect(tabStatus('pump-test', r)!.status).toBe(Object.keys(fd).length ? 'Measured' : 'Unknown');
    expect(tabStatus('costs', r)!.status).toBe('Unknown');
  });
});
