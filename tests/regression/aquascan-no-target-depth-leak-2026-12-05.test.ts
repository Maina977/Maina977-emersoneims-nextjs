/**
 * Review of 8f5b2f75, B1 and re-review of 94be91dc (2026-12-05): with no reviewed drilling target,
 * the REAL engine pipeline (field survey + pumping test entered, no target) must show no modelled
 * drilling or target depth in the screen model or any export (PDF, Word, Excel, CSV, JSON).
 *
 * The scan (independent of the product's own redaction):
 *  - TEXT: a metre figure next to drill / target / planned / depth / bore / casing / screen fails
 *    unless a label ("Regional estimate", "Indicative", "Measured", ...) sits in the SAME clause
 *    (same cell or sentence), not merely somewhere in the row. PDF table cells are also scanned
 *    joined across line breaks, so a label cell and its value cell are read together.
 *  - NUMBERS (JSON): any number equal to the modelled depth (within 1 m) under a key path that
 *    mentions depth, target, drill or bore fails, unless it sits inside a labelled-statistic or
 *    customer-entered subtree of the export.
 *  - Instrument catalogue texts (what a method can reach, not a site depth) are skipped in the
 *    screen model only at exact, listed paths.
 *  - The PDF county sentence "This report's recommended depth (N m)" is exercised with mocked
 *    county data and must be withheld.
 * Network disabled; synthetic inputs.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';
import path from 'node:path';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';

vi.setConfig({ testTimeout: 600000, hookTimeout: 600000 });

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
const saved: { blob: Blob; name: string }[] = [];
vi.mock('file-saver', () => ({ saveAs: (blob: Blob, name: string) => { saved.push({ blob, name }); } }));

import { BoreholeAnalyzer } from '@/external/borehole-ai-engine/src/boreholeAnalyzer';
import { validateSurvey, validatePumpingTest } from '@/external/borehole-ai-engine/src/fieldEvidence';
import { runPreReportVerification } from '@/external/borehole-ai-engine/src/preReportVerification';
import { generatePDFReport, generateWordReport, generateExcelReport, csvReportRows, jsonReportData, redactDrillingFigures, JSON_TARGET_PLACEHOLDER } from '@/external/borehole-ai-engine/src/reportGenerator';
import { drillingDepthTargetM } from '@/external/borehole-ai-engine/src/evidenceGate';
import { DRILL_TARGET_PENDING, DEPTH_KEEP } from '@/external/borehole-ai-engine/src/drillTargetWithhold';

const NEUTRAL = { metadata: {}, terrainType: 'unknown', vegetationDensity: 0.3, soilColor: 'brown', rockExposure: false, waterBodies: false, classifications: [], pixelAnalysis: {}, vegetationScore: 0.3, waterProbability: 0.3, isReliableTerrainImage: false, locationMethod: 'none', locationContext: {}, gpsSource: 'none', predictions: [] };
const NOW = new Date('2026-12-05T10:00:00Z');
const SURVEY = (validateSurvey as any)({ source: 'TEST Geophysics Ltd', date: '2026-10-01', method: 'Schlumberger array, IPI2Win inversion', reference: 'TEST-VES-01', surveyType: 'VES', aquiferTopM: 45, aquiferBottomM: 80 } as any, NOW).value;
const PUMP = (validatePumpingTest as any)({ source: 'TEST Drillers', date: '2026-11-10', method: 'constant-rate test', reference: 'TEST-PT-07', testType: 'constant-rate', durationHrs: 24, rateM3h: 2, staticLevelM: 18, dynamicLevelM: 41.5, recoveryLevelM: 19.2, recoveryHrs: 12 } as any, NOW).value;
/** Mocked county profile (offline the county lookup answers nothing); its band holds the modelled depth. */
const COUNTY = { county: 'Testcounty', estimatedBoreholes: 420, successRate: 0.7, avgDepth_m: 110, depthRange: [20, 260], avgYield_m3h: 3.1, yieldRange: [0.5, 9], primaryGeology: 'Basement gneiss', source: 'TEST county drilling statistics' };

// The scan (independent of the product's own redaction pattern).
const NUM = String.raw`\b\d{1,4}(?:[.,]\d+)?(?:\s?[-–]\s?\d{1,4}(?:[.,]\d+)?)?\s?(?:m|metres|meters)\b(?!\s?(?:³|3|\/|²|bgl\b))`;
const KW = String.raw`(?:drill\w*|target\w*|planned|depth\w*|bore\w*|casing|screen\w*)`;
const RE = new RegExp(`${KW}[^.;\\n"|]{0,30}?${NUM}|${NUM}[^.;\\n"|]{0,12}?${KW}`, 'gi');
/** Labels that make a figure a statistic of other boreholes, the entered survey, or a measurement at this site. */
const LABEL = /Regional estimate|Indicative|productive formation|not a drilling depth|\bMeasured\b|as entered|interpreted aquifer|pumping test|static water level|withheld/i;
/** The clause holding the match: from the previous cell / sentence boundary to the next one. */
function clauseOf(text: string, start: number, end: number): string {
  // A boundary is ; | or a line break, or a full stop that is not a decimal point.
  const isB = (i: number) => /[;|\n]/.test(text[i]) || (text[i] === '.' && !(/\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '')));
  let s = start; while (s > 0 && !isB(s - 1)) s--;
  let e = end; while (e < text.length && !isB(e)) e++;
  return text.slice(s, e);
}
function leaks(text: string): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(RE.source, 'gi');
  while ((m = re.exec(text))) {
    if (!LABEL.test(clauseOf(text, m.index, m.index + m[0].length))) out.push(text.slice(Math.max(0, m.index - 90), m.index + m[0].length + 40).replace(/\s+/g, ' '));
  }
  return out;
}
/** The modelled depth (or within 1 m) as "<n> m" next to a drilling word, labelled or not. */
function modelledDepthHits(text: string, d: number): string[] {
  const vals = [d - 1, d, d + 1].join('|');
  const re = new RegExp(`${KW}[^.;\\n"|]{0,30}?\\b(?:${vals})(?:[.,]\\d+)?\\s?(?:m|metres|meters)\\b|\\b(?:${vals})(?:[.,]\\d+)?\\s?(?:m|metres|meters)\\b[^.;\\n"|]{0,12}?${KW}`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const c = clauseOf(text, m.index, m.index + m[0].length);
    if (!/Regional estimate|Indicative|\bMeasured\b|as entered|productive formation/i.test(c)) out.push(text.slice(Math.max(0, m.index - 90), m.index + m[0].length + 40).replace(/\s+/g, ' '));
  }
  return out;
}

/**
 * Instrument catalogue texts in the screen model, at their exact paths (what a method can reach,
 * not a depth at this site). Matched as the full dotted path with array indices removed.
 */
const INSTRUMENT_PATHS = new Set<string>([
  'surfaceGeophysics30.methods.depthCapability',
  'surfaceGeophysics30.methods.limitations',
  ...['essentialMethods', 'recommendedMethods', 'optionalMethods'].flatMap((g) => [`surfaceGeophysics30.surveyPlan.${g}.depthCapability`, `surfaceGeophysics30.surveyPlan.${g}.limitations`]),
  'advancedGeophysics.availableMethods.limitations',
  'advancedGeophysics.equipmentCatalog.advantage',
]);
/** The screen model: every text field of the result with its path (entered and labelled top-level blocks skipped). */
function screenStrings(v: any, depth = 0, p = ''): string[] {
  if (depth > 40 || v == null) return [];
  if (typeof v === 'string') return INSTRUMENT_PATHS.has(p) ? [] : [`${p}: ${v}`];
  if (typeof v !== 'object') return [];
  if (Array.isArray(v)) return v.flatMap((x) => screenStrings(x, depth + 1, p));
  return Object.entries(v).flatMap(([k, x]) => (depth === 0 && DEPTH_KEEP.has(k) ? [] : screenStrings(x, depth + 1, p ? `${p}.${k}` : k)));
}

/** Subtrees of the no-target JSON where a depth figure is a labelled statistic or customer-entered. */
const JSON_ALLOWED_SUBTREES = ['regionalGuidance', 'nearbyRecords', 'countyProfile', 'fieldEvidence', 'fieldData', 'pumpTestTimeSeries'];
const DEPTHY = /depth|target|drill|bore/i;
/** Numbers equal to the modelled depth (±1) under a depth / target / drill / bore key, outside the allowed subtrees. */
function numericHits(v: any, d: number, p: string[] = []): string[] {
  if (v == null) return [];
  if (typeof v === 'number') {
    const allowed = JSON_ALLOWED_SUBTREES.includes(p[0]);
    return !allowed && Math.abs(v - d) <= 1 && p.some((k) => DEPTHY.test(k)) ? [`${p.join('.')} = ${v}`] : [];
  }
  if (typeof v !== 'object') return [];
  if (Array.isArray(v)) return v.flatMap((x, i) => numericHits(x, d, [...p, String(i)]));
  return Object.entries(v).flatMap(([k, x]) => numericHits(x, d, [...p, k]));
}
/** Text fields of the JSON with their path (allowed subtrees skipped). */
function jsonStrings(v: any, p: string[] = []): string[] {
  if (v == null) return [];
  if (typeof v === 'string') return JSON_ALLOWED_SUBTREES.includes(p[0]) ? [] : [`${p.join('.')}: ${v}`];
  if (typeof v !== 'object') return [];
  if (Array.isArray(v)) return v.flatMap((x, i) => jsonStrings(x, [...p, String(i)]));
  return Object.entries(v).flatMap(([k, x]) => jsonStrings(x, [...p, k]));
}

let r: any;
let d = 0;
let json: any;
const ex: Record<string, string> = {};

const blobBytes = (b: Blob) => new Promise<Uint8Array>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(new Uint8Array(fr.result as ArrayBuffer)); fr.onerror = rej; fr.readAsArrayBuffer(b); });
const docxText = async (b: Uint8Array) => (await (await JSZip.loadAsync(b)).file('word/document.xml')!.async('string')).replace(/<\/w:tc>/g, ' | ').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const xlsxText = async (b: Uint8Array) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(b as unknown as ArrayBuffer); const o: string[] = []; wb.eachSheet((ws) => ws.eachRow((row) => o.push((row.values as unknown[]).slice(1).map((v) => String(v ?? '')).join(' | ')))); return o.join('\n'); };

beforeAll(async () => {
  const fail = async () => { throw new TypeError('network disabled (test)'); };
  (window as any).fetch = fail; (globalThis as any).fetch = fail;
  (URL as any).createObjectURL = () => 'blob:test'; (URL as any).revokeObjectURL = () => {};
  (HTMLCanvasElement.prototype as any).getContext = function () {
    return new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : typeof k === 'string' && ['fillStyle', 'strokeStyle', 'font', 'lineWidth', 'textAlign', 'textBaseline', 'globalAlpha'].includes(k) ? '' : () => {}), set: () => true });
  };
  (HTMLCanvasElement.prototype as any).toDataURL = () => 'data:image/png;base64,AA==';
  const an = new BoreholeAnalyzer();
  const det = (an as any).imageDetector;
  det.analyzeImage = vi.fn(async () => JSON.parse(JSON.stringify(NEUTRAL)));
  det.reverseGeocode = vi.fn(async () => ({ source: 'none' }));
  r = await an.analyzeImage(new File([new Uint8Array([1])], '__aquascan-no-photo__.jpg', { type: 'image/jpeg' }), undefined, { latitude: 1.0157, longitude: 35.0062 } as any, { ...SURVEY, ...PUMP });
  r.gpsSource = 'manual';
  r.verificationReport = await runPreReportVerification(r);
  // Mocked county data, so the PDF county sentence is reached.
  r.boreholeRecords = { ...(r.boreholeRecords ?? {}), countyIntelligence: COUNTY };
  d = Math.round(Number(r.recommendedDepth));
  pdfText.length = 0; saved.length = 0;
  await generatePDFReport(r, 'professional');
  ex.PDF = pdfText.join('\n');
  // Table cells and wrapped lines are separate text calls: the same text, joined across line breaks.
  ex['PDF (joined)'] = pdfText.join(' ');
  await generateWordReport(r, 'professional');
  ex.Word = await docxText(await blobBytes(saved.find((s) => s.name.endsWith('.docx'))!.blob));
  await generateExcelReport(r, 'professional');
  ex.Excel = await xlsxText(await blobBytes(saved.find((s) => s.name.endsWith('.xlsx'))!.blob));
  ex.CSV = csvReportRows(r).map((x) => x.join(' | ')).join('\n');
  json = jsonReportData(r);
  ex.JSON = JSON.stringify(json, null, 1);
  if (process.env.AQ_LEAK_DUMP) {
    const fs = await import('node:fs');
    for (const [k, v] of Object.entries(ex)) fs.writeFileSync(path.join(process.env.AQ_LEAK_DUMP, `${k.replace(/\W+/g, '_')}.txt`), v);
    fs.writeFileSync(path.join(process.env.AQ_LEAK_DUMP, 'screen.txt'), screenStrings(r).join('\n'));
  }
});

describe('each phrase the review found, on a no-target result', () => {
  it('driller brief, ERT, well-design, survey and auditor texts', async () => {
    const { withholdDrillingDepths, redactDepthFigures } = await import('@/external/borehole-ai-engine/src/drillTargetWithhold');
    const res: any = {
      siteEvidence: { depth: true, yield: true, drillTarget: false }, fieldData: { ertSurvey: { aquiferDepthM: 45 } },
      hybridGeophysics: { drillerBrief: 'Expected geology: gneiss. Target depth: 63m (governing). Expected aquifer: Fractured basement at 19m.' },
      ertIntelligence: { wellDesign: { rationale: 'Drill to 63m (5m below aquifer base at 58m). Solid casing to 40m, screen 40–58m.' } },
      ertInterpretation: { recommendations: ['Drill to 63m targeting weathered gneiss at 40–58m', 'Expected yield: 2.0 m³/hr'] },
      wellDesign: { note: '12.0 m available drawdown (static level to 5 m above the planned depth of 63 m)' },
      surface: { expectedOutcome: 'Map bedrock depth and weathered zone thickness at target depth ~63m.' },
      audit: { details: 'Primary point: 1.0157, 35.0062. Depth: 63m. Yield: 2 m3/hr.' },
      other: { text: 'Design drilling to 63 metres with a 6-inch bore.' },
      regionalGuidance: { drillingDepth: { label: 'Drilling depth 150-251 m' } },
    };
    withholdDrillingDepths(res);
    expect(res.hybridGeophysics.drillerBrief).toBe(DRILL_TARGET_PENDING);
    expect(res.ertIntelligence.wellDesign.rationale).toBe(DRILL_TARGET_PENDING);
    expect(res.ertInterpretation.recommendations[0]).toBe(DRILL_TARGET_PENDING);
    for (const s of [res.wellDesign.note, res.surface.expectedOutcome, res.audit.details, res.other.text]) expect(leaks(s), s).toEqual([]);
    expect(res.regionalGuidance.drillingDepth.label).toBe('Drilling depth 150-251 m'); // labelled statistics of other boreholes are kept
    expect(redactDepthFigures('Drill to 63m')).not.toMatch(/63/);
    // With a reviewed target nothing is withheld.
    const withTarget: any = { siteEvidence: { drillTarget: true, depth: true, yield: true }, fieldData: { professionalDrillingTarget: { drillingDepthM: 90, source: 'T', reportReference: 'R', date: 'd', reviewVerified: true } }, hybridGeophysics: { drillerBrief: 'Target depth: 90m.' } };
    withholdDrillingDepths(withTarget);
    expect(withTarget.hybridGeophysics.drillerBrief).toBe('Target depth: 90m.');
  });
  it('the scan itself: a label elsewhere in the row no longer passes, a label in the clause does', () => {
    expect(leaks('Regional estimate of other boreholes: 120 m | Drilling depth 63 m')).toHaveLength(1);
    expect(leaks('Drilling depth: Regional estimate, median 120 m (n = 14, within 20 km)')).toEqual([]);
    expect(modelledDepthHits(`Drilling depth ${d || 63} m`, d || 63)).toHaveLength(1);
    expect(numericHits({ engine: { estimatedDepthM: 63 } }, 63)).toHaveLength(1);
    expect(numericHits({ nearbyRecords: { averageDepth_m: 63 } }, 63)).toEqual([]);
  });
  it('S2: the nearby-records summary and the screen range rows carry their label (Indicative below 10), n and source', async () => {
    const fs = await import('node:fs');
    const src = (f: string) => fs.readFileSync(path.join(process.cwd(), 'external', 'borehole-ai-engine', 'src', f), 'utf8');
    expect(src('advancedHydroEngine.ts')).toMatch(/const nearbyLbl = \(n: number\) => \(n >= REGIONAL_MIN_N \? `Regional estimate from \$\{n\} nearby records` : `Indicative \(too few records for a regional estimate\): \$\{n\} nearby records`\)/);
    expect(src('advancedHydroEngine.ts')).toMatch(/\(source: \$\{nearbySources\}\): drilled depths of other boreholes/);
    expect(src('index.tsx')).toMatch(/Depth range of other boreholes \(\{nearbyLabelText\(/);
    expect(src('index.tsx')).toMatch(/Yield range of other boreholes \(\{nearbyLabelText\(/);
  });
});

describe('real pipeline, survey + pumping test, no drilling target', () => {
  it('the run is a full (not screening) result with no target', () => {
    expect(r.siteEvidence?.depth && r.siteEvidence?.yield).toBe(true);
    expect(drillingDepthTargetM(r)).toBeNull();
    expect(d).toBeGreaterThan(0); // a modelled depth exists internally
  });
  it('the driller brief is withheld at the source and in the PDF', () => {
    expect(r.hybridGeophysics?.drillerBrief ?? DRILL_TARGET_PENDING).toBe(DRILL_TARGET_PENDING);
    expect(ex.PDF).not.toMatch(/Target depth:\s*\d/);
  });
  it('PDF county sentence (mocked county data): the county band is shown, this report\'s depth is withheld', () => {
    expect(ex['PDF (joined)']).toContain('Testcounty county profile');
    expect(ex['PDF (joined)']).not.toMatch(/report'?s recommended depth/i);
    expect(ex['PDF (joined)']).not.toMatch(/recommended depth \(\d/i);
  });
  it('screen model: no metre figure next to drill / target / planned / depth / bore / casing / screen', () => {
    const bad = leaks(screenStrings(r).join('\n'));
    expect(bad, bad.slice(0, 8).join('\n')).toEqual([]);
  });
  for (const f of ['PDF', 'PDF (joined)', 'Word', 'Excel', 'CSV', 'JSON']) {
    it(`${f}: no unlabelled drilling-depth figure`, () => {
      const bad = leaks(ex[f]);
      expect(bad, bad.slice(0, 8).join('\n')).toEqual([]);
    });
  }
  it('the modelled depth (±1 m) appears in no export as "<n> m" next to a drilling word', () => {
    for (const f of Object.keys(ex)) { const bad = modelledDepthHits(ex[f], d); expect(bad, `${f}: ${bad.slice(0, 5).join('\n')}`).toEqual([]); }
  });
});

describe('the no-target full JSON is an allow-list projection', () => {
  it('scan sensitivity: the old export (raw result + redaction only) is caught by the numeric scan', () => {
    const old = redactDrillingFigures({ ...r });
    expect(numericHits(old, d).length).toBeGreaterThan(0);
  });
  it('no NUMBER equal to the modelled depth (±1) under a depth / target / drill / bore key outside the labelled or entered subtrees', () => {
    const bad = numericHits(json, d);
    expect(bad, bad.slice(0, 10).join('\n')).toEqual([]);
  });
  it('no text field quotes the modelled depth as a metre figure', () => {
    const re = new RegExp(`\\b(?:${d - 1}|${d}|${d + 1})(?:[.,]\\d+)?\\s?(?:m|metres|meters)\\b(?!\\s?(?:³|3|\\/|²))`, 'i');
    const bad = jsonStrings(json).filter((s) => re.test(s));
    expect(bad, bad.slice(0, 10).join('\n')).toEqual([]);
  });
  it('the raw engine blocks are absent and each excluded block carries the placeholder', () => {
    for (const k of ['hybridGeophysics', 'calibrationResult', 'boreholeIntelligence', 'confidenceWeighted', 'engineerConfidence', 'uncertainty', 'wellDesign', 'ertSpec', 'aiPredictions', 'wellDevelopment', 'abandonment', 'aquiferClassification', 'verificationReport', 'waterQuality'])
      expect(json[k], k).toBeUndefined();
    expect(json.drillingTarget).toBe(JSON_TARGET_PLACEHOLDER);
    expect(json.recommendedDepth).toBeNull();
    for (const k of ['recommendedDepth', 'geophysicsDrillPoints', 'ertTargetSpec', 'calibratedDepth', 'confidenceWeightedDepth', 'uncertaintyDepth', 'wellDesign', 'developmentAndAbandonmentPlans']) expect(json.excludedBlocks[k], k).toBe(JSON_TARGET_PLACEHOLDER);
  });
  it('keeps the allowed blocks: site, evidence, statuses, regional and nearby statistics, entered data, fees, estimate lines, disclaimers, sources, guidance', () => {
    expect(json.site.latitude).toBeCloseTo(1.0157, 4);
    expect(Array.isArray(json.evidenceRegister) && json.evidenceRegister.length).toBeTruthy();
    expect(json.sectionStatuses.length).toBeGreaterThan(5);
    expect('regionalGuidance' in json).toBe(true);
    if (json.nearbyRecords) expect(json.nearbyRecords.label).toMatch(/Regional estimate|Indicative/);
    expect(json.countyProfile.label).toMatch(/Indicative/);
    expect(json.fieldData).toBeTruthy();
    // The interpretation of the measured pumping test is kept, with its status (and still scanned above).
    expect(json.pumpTestInterpretation.evidence.status).toBe('Measured');
    if (r.pumpTestAnalysis) expect(json.pumpTestInterpretation.analysis).toBeTruthy();
    if (r.pumpTestObservation) expect(json.pumpTestInterpretation.observation).toBeTruthy();
    expect(json.pumpTestInterpretation.analysis || json.pumpTestInterpretation.observation).toBeTruthy();
    expect(json.fieldEvidence.drillingDepthTarget.status).toBe('Not yet supplied');
    expect(json.statutoryFees.rows.length).toBeGreaterThan(5);
    expect(json.costEstimate.lines.some((l: any) => l.price === 'Request an EmersonEIMS quotation' && /Drilling/.test(l.item))).toBe(true);
    expect(json.costEstimate.lines.some((l: any) => l.state === 'indicative' && l.low_kes > 0)).toBe(true);
    expect(json.disclaimers.length).toBeGreaterThan(2);
    expect(json.dataSources.credit).toMatch(/\w/);
    expect(json.whatThisMeansForYou).toBeTruthy();
  });
});
