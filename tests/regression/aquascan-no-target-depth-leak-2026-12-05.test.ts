/**
 * Review of 8f5b2f75, B1 (2026-12-05): with no reviewed drilling target, the REAL engine pipeline
 * (field survey + pumping test entered, no target) must show no metre figure next to drill /
 * target / planned / depth / bore / casing / screen in the screen model or any export (PDF, Word,
 * Excel, CSV, JSON).
 * Allowed, because they are not the site's drilling depth: rows labelled "Regional estimate" or
 * "Indicative" (statistics of other boreholes, map classes), the survey's productive-formation
 * row, and values "Measured" at this site and entered by the customer. Instrument catalogue texts
 * (what a method can reach) are not scanned in the screen model. Network disabled; synthetic inputs.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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
import { generatePDFReport, generateWordReport, generateExcelReport, csvReportRows, jsonReportData } from '@/external/borehole-ai-engine/src/reportGenerator';
import { drillingDepthTargetM } from '@/external/borehole-ai-engine/src/evidenceGate';
import { DRILL_TARGET_PENDING, DEPTH_KEEP, INSTRUMENT_KEYS } from '@/external/borehole-ai-engine/src/drillTargetWithhold';

const NEUTRAL = { metadata: {}, terrainType: 'unknown', vegetationDensity: 0.3, soilColor: 'brown', rockExposure: false, waterBodies: false, classifications: [], pixelAnalysis: {}, vegetationScore: 0.3, waterProbability: 0.3, isReliableTerrainImage: false, locationMethod: 'none', locationContext: {}, gpsSource: 'none', predictions: [] };
const NOW = new Date('2026-12-05T10:00:00Z');
const SURVEY = (validateSurvey as any)({ source: 'TEST Geophysics Ltd', date: '2026-10-01', method: 'Schlumberger array, IPI2Win inversion', reference: 'TEST-VES-01', surveyType: 'VES', aquiferTopM: 45, aquiferBottomM: 80 } as any, NOW).value;
const PUMP = (validatePumpingTest as any)({ source: 'TEST Drillers', date: '2026-11-10', method: 'constant-rate test', reference: 'TEST-PT-07', testType: 'constant-rate', durationHrs: 24, rateM3h: 2, staticLevelM: 18, dynamicLevelM: 41.5, recoveryLevelM: 19.2, recoveryHrs: 12 } as any, NOW).value;

// The scan (independent of the product's own redaction pattern).
const NUM = String.raw`\b\d{1,4}(?:[.,]\d+)?(?:\s?[-–]\s?\d{1,4}(?:[.,]\d+)?)?\s?(?:m|metres|meters)\b(?!\s?(?:³|3|\/|²|bgl\b))`;
const KW = String.raw`(?:drill\w*|target\w*|planned|depth\w*|bore\w*|casing|screen\w*)`;
const RE = new RegExp(`${KW}[^.;\\n"|]{0,30}?${NUM}|${NUM}[^.;\\n"|]{0,12}?${KW}`, 'gi');
const ALLOWED = /Regional estimate|Indicative|productive formation|not a drilling depth|\bMeasured\b|as entered|interpreted aquifer|pumping test|static water level|withheld/i;
function leaks(text: string): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  RE.lastIndex = 0;
  while ((m = RE.exec(text))) {
    const s = text.lastIndexOf('\n', m.index) + 1;
    let e = text.indexOf('\n', m.index); if (e < 0) e = text.length;
    const row = e - s > 600 ? text.slice(Math.max(s, m.index - 250), Math.min(e, m.index + 250)) : text.slice(s, e);
    if (!ALLOWED.test(row)) out.push(text.slice(Math.max(0, m.index - 90), m.index + m[0].length + 40).replace(/\s+/g, ' '));
  }
  return out;
}
/** The screen model: every text field of the result, as the page renders it (entered and labelled blocks skipped). */
function screenStrings(v: any, depth = 0, pathKey = ''): string[] {
  if (depth > 40 || v == null) return [];
  if (typeof v === 'string') return [`${pathKey}: ${v}`];
  if (typeof v !== 'object') return [];
  if (Array.isArray(v)) return v.flatMap((x) => screenStrings(x, depth + 1, pathKey));
  return Object.entries(v).flatMap(([k, x]) => (DEPTH_KEEP.has(k) || INSTRUMENT_KEYS.has(k) ? [] : screenStrings(x, depth + 1, k)));
}

let r: any;
const ex: Record<string, string> = {};

const blobBytes = (b: Blob) => new Promise<Uint8Array>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(new Uint8Array(fr.result as ArrayBuffer)); fr.onerror = rej; fr.readAsArrayBuffer(b); });
const docxText = async (b: Uint8Array) => (await (await JSZip.loadAsync(b)).file('word/document.xml')!.async('string')).replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const xlsxText = async (b: Uint8Array) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(b as unknown as ArrayBuffer); const o: string[] = []; wb.eachSheet((ws) => ws.eachRow((row) => o.push((row.values as unknown[]).slice(1).map((v) => String(v ?? '')).join(' | ')))); return o.join('\n'); };

beforeAll(async () => {
  const fail = async () => { throw new TypeError('network disabled (test)'); };
  (window as any).fetch = fail; (globalThis as any).fetch = fail;
  (URL as any).createObjectURL = () => 'blob:test'; (URL as any).revokeObjectURL = () => {};
  (HTMLCanvasElement.prototype as any).getContext = function () {
    return new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : typeof k === 'string' && ['fillStyle', 'strokeStyle', 'font', 'lineWidth', 'textAlign', 'textBaseline', 'globalAlpha'].includes(k) ? '' : () => {}), set: () => true });
  };
  (HTMLCanvasElement.prototype as any).toDataURL = () => 'data:image/png;base64,AA==';
  void pathToFileURL; void path;
  const an = new BoreholeAnalyzer();
  const det = (an as any).imageDetector;
  det.analyzeImage = vi.fn(async () => JSON.parse(JSON.stringify(NEUTRAL)));
  det.reverseGeocode = vi.fn(async () => ({ source: 'none' }));
  r = await an.analyzeImage(new File([new Uint8Array([1])], '__aquascan-no-photo__.jpg', { type: 'image/jpeg' }), undefined, { latitude: 1.0157, longitude: 35.0062 } as any, { ...SURVEY, ...PUMP });
  r.gpsSource = 'manual';
  r.verificationReport = await runPreReportVerification(r);
  pdfText.length = 0; saved.length = 0;
  await generatePDFReport(r, 'professional');
  ex.PDF = pdfText.join('\n');
  await generateWordReport(r, 'professional');
  ex.Word = await docxText(await blobBytes(saved.find((s) => s.name.endsWith('.docx'))!.blob));
  await generateExcelReport(r, 'professional');
  ex.Excel = await xlsxText(await blobBytes(saved.find((s) => s.name.endsWith('.xlsx'))!.blob));
  ex.CSV = csvReportRows(r).map((x) => x.join(' | ')).join('\n');
  // Instrument catalogue texts (method capability, e.g. "60m depth capability") are not site depths: left out of the scan.
  ex.JSON = JSON.stringify(jsonReportData(r), (k, v) => (INSTRUMENT_KEYS.has(k) ? undefined : v), 1);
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
    expect(Number(r.recommendedDepth)).toBeGreaterThan(0); // a modelled depth exists internally
  });
  it('the driller brief is withheld at the source and in the PDF', () => {
    expect(r.hybridGeophysics?.drillerBrief ?? DRILL_TARGET_PENDING).toBe(DRILL_TARGET_PENDING);
    expect(ex.PDF).not.toMatch(/Target depth:\s*\d/);
  });
  it('screen model: no metre figure next to drill / target / planned / depth / bore / casing / screen', () => {
    const bad = leaks(screenStrings(r).join('\n'));
    expect(bad, bad.slice(0, 8).join('\n')).toEqual([]);
  });
  for (const f of ['PDF', 'Word', 'Excel', 'CSV', 'JSON']) {
    it(`${f}: no unlabelled drilling-depth figure`, () => {
      const bad = leaks(ex[f]);
      expect(bad, bad.slice(0, 8).join('\n')).toEqual([]);
    });
  }
  it(`the modelled depth (${'recommendedDepth'}) appears nowhere as "<n> m" next to those words`, () => {
    const d = Math.round(Number(r.recommendedDepth));
    const re = new RegExp(`${KW}[^.;\\n"|]{0,30}?\\b${d}\\s?(m|metres|meters)\\b|\\b${d}\\s?(m|metres|meters)\\b[^.;\\n"|]{0,12}?${KW}`, 'i');
    for (const f of Object.keys(ex)) expect(re.test(ex[f]), `${f} mentions ${d} m next to a drilling word`).toBe(false);
  });
});
