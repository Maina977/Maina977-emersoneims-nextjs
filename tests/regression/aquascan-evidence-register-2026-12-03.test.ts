/**
 * AquaScan Pro upgrade, Phase 1 (2026-12-03): evidence classification, regional
 * depth and yield guidance, three separate depths, and "What this means for you".
 *
 * The regional ranges are computed from the real shipped files in public/data
 * and checked against an independent recomputation here (n, radius, quartiles).
 * Sites, with the coordinates the existing tests use:
 * - Lodwar (3.12, 35.6): strong record evidence (Turkana completion records);
 * - Garissa (-0.45, 39.65): weak (few records, several geocoded to the town centre);
 * - Makuyu, Murang'a (-0.900584, 37.186523) and Kitale (1.0157, 35.0062): no relevant records.
 * No network: the files are read from disk; fetch is stubbed where the loader is tested.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import {
  computeRegionalGuidance, regionalGuidanceFor, quantile, REGIONAL_MIN_N, REGIONAL_RADII_KM, type RegionalGuidance,
} from '@/external/borehole-ai-engine/src/regionalGuidance';
import {
  evidenceRegister, threeDepths, customerGuidance, statusFromDataTier, statusFromChemBasis, EVIDENCE_STATUSES, NOT_YET_SUPPLIED,
  whatsappSurveyLink,
} from '@/external/borehole-ai-engine/src/evidenceRegister';
import { generateScreeningPdf, generateScreeningDocx, generateScreeningXlsx, screeningRows } from '@/external/borehole-ai-engine/src/screeningReport';
import { csvReportRows, jsonReportData } from '@/external/borehole-ai-engine/src/reportGenerator';
import { governingSummary } from '@/external/borehole-ai-engine/src/governingSummary';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

const DATA = path.resolve(__dirname, '../../public/data');
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const WRA = read('wra-boreholes.json');
const GOV = read('gov-wells-kenya.json');
const MEAS = read('kenya-gw-measured.json');
const inputs = { wra: WRA, gov: GOV, measured: MEAS, bgs: null };

const LODWAR: [number, number] = [3.12, 35.6];
const GARISSA: [number, number] = [-0.45, 39.65];
const MAKUYU: [number, number] = [-0.900584, 37.186523];
const KITALE: [number, number] = [1.0157, 35.0062];

const hv = (a: number, b: number, c: number, d: number) => {
  const R = 6371, dLa = ((c - a) * Math.PI) / 180, dLo = ((d - b) * Math.PI) / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos((a * Math.PI) / 180) * Math.cos((c * Math.PI) / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

/** Independent recomputation of the rest-water-level range (kenya-gw-measured.json column 8). */
function expectedSwl(lat: number, lon: number) {
  for (const R of REGIONAL_RADII_KM) {
    const v = (MEAS.records as any[]).filter((r) => typeof r[8] === 'number' && r[8] >= 0 && r[8] <= 300 && hv(lat, lon, r[0], r[1]) <= R).map((r) => r[8]).sort((a, b) => a - b);
    if (v.length >= REGIONAL_MIN_N) return { R, n: v.length, p25: Math.round(quantile(v, 0.25)!), p75: Math.round(quantile(v, 0.75)!), median: Math.round(quantile(v, 0.5)!) };
  }
  return null;
}

const STATUS_SET = new Set<string>(EVIDENCE_STATUSES);

describe('Regional guidance from shipped records', () => {
  it('quantile is linear interpolation (R type 7)', () => {
    expect(quantile([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75);
    expect(quantile([10], 0.75)).toBe(10);
    expect(quantile([], 0.5)).toBeNull();
  });

  it('Lodwar (strong evidence): every range is a Regional estimate with real n, radius, sources and method', () => {
    const g = computeRegionalGuidance(...LODWAR, inputs);
    for (const k of ['depthToWater', 'drillingDepth', 'productiveFormation', 'yield'] as const) {
      const r = g[k];
      expect(r.status, k).toBe('Regional estimate');
      expect(r.n, k).toBeGreaterThanOrEqual(REGIONAL_MIN_N);
      expect(REGIONAL_RADII_KM as readonly number[]).toContain(r.radiusKm);
      expect(r.sources.join(' '), k).toMatch(/IHP-WINS/);
      expect(r.method).toMatch(/interquartile range/);
      expect(r.recordDates).toMatch(/not stated/);
      expect(r.p25!).toBeLessThanOrEqual(r.median!);
      expect(r.median!).toBeLessThanOrEqual(r.p75!);
    }
    // n, radius and quartiles match an independent recomputation from the file.
    const e = expectedSwl(...LODWAR)!;
    expect(g.depthToWater).toMatchObject({ radiusKm: e.R, n: e.n, p25: e.p25, p75: e.p75, median: e.median });
    expect(g.availability.status).toBe('Regional estimate');
    expect(g.availability.statement).toMatch(/does not establish groundwater at your plot/);
    expect(g.outcomes!.n).toBeGreaterThan(0);
    expect(g.unavailableSources).toEqual([]);
  });

  it('Garissa (weak evidence): town-centre records are left out and counted; thin quantities are Unknown with the next investigation', () => {
    const g = computeRegionalGuidance(...GARISSA, inputs);
    expect(g.drillingDepth.excluded.join(' ')).toMatch(/location approximate/);
    // No rest-water-level or water-strike record within 50 km of Garissa in the shipped files.
    expect(g.depthToWater.status).toBe('Unknown');
    expect(g.depthToWater.radiusKm).toBeNull();
    expect(g.depthToWater.nextInvestigation).toMatch(/Water Resources Authority/);
    expect(g.productiveFormation.status).toBe('Unknown');
    // Whatever the status, it follows the rule: a range only with >= 10 relevant records.
    for (const r of [g.drillingDepth, g.yield]) {
      if (r.status === 'Regional estimate') expect(r.n).toBeGreaterThanOrEqual(REGIONAL_MIN_N);
      else { expect(r.n).toBeLessThan(REGIONAL_MIN_N); expect(r.p25).toBeNull(); }
    }
  });

  it.each([['Makuyu, Murang\'a', MAKUYU], ['Kitale', KITALE]] as const)('%s (no relevant records): Unknown, "Groundwater availability undetermined" and the next investigation', (_n, site) => {
    const g = computeRegionalGuidance(...site, inputs);
    for (const k of ['depthToWater', 'drillingDepth', 'productiveFormation', 'yield'] as const) {
      expect(g[k].status).toBe('Unknown');
      expect(g[k].p25).toBeNull();
      expect(g[k].nextInvestigation).toBeTruthy();
    }
    expect(g.availability.status).toBe('Unknown');
    expect(g.availability.statement).toMatch(/^Groundwater availability undetermined/);
    expect(g.availability.nextInvestigation).toMatch(/VES\/ERT/);
  });

  it('a data file that did not load is named as not checked, never reported as "no records"', () => {
    const g = computeRegionalGuidance(...LODWAR, { wra: null, gov: null, measured: null, bgs: null });
    expect(g.unavailableSources).toHaveLength(3);
    expect(g.availability.status).toBe('Unknown');
    expect(g.availability.statement).toMatch(/could not be loaded/);
    expect(g.drillingDepth.limitations[0]).toMatch(/could not be loaded/);
    expect(g.drillingDepth.limitations[0]).not.toMatch(/No relevant records/);
    const a = evidenceRegister({ siteEvidence: { depth: false, yield: false, methods: [] }, site: { latitude: 3.12, longitude: 35.6 }, waterQuality: {}, regionalGuidance: g } as unknown as AnalysisResult)[0];
    expect(a.coverage).toMatch(/not checked \(could not be loaded\)/);
  });

  it('malformed bodies (e.g. a geocoder answer served for a data URL) do not crash and give Unknown', () => {
    const junk = [{ lat: '-0.9', lon: '37.1', display_name: 'Makuyu' }];
    const g = computeRegionalGuidance(...LODWAR, { wra: junk, gov: junk, measured: junk, bgs: null });
    expect(g.availability.status).toBe('Unknown');
  });

  it('the loader reads the shipped files through fetch (stubbed from disk; no network) and adds the BGS class as Indicative', async () => {
    const MAPS = read('kenya-gw-maps.json');
    const files: Record<string, unknown> = { '/data/wra-boreholes.json': WRA, '/data/gov-wells-kenya.json': GOV, '/data/kenya-gw-measured.json': MEAS, '/data/kenya-gw-maps.json': MAPS };
    const f = vi.fn(async (u: string) => (u in files ? new Response(JSON.stringify(files[u]), { status: 200 }) : new Response('no', { status: 404 })));
    vi.stubGlobal('fetch', f);
    try {
      const g = (await regionalGuidanceFor(...LODWAR))!;
      expect(g.drillingDepth.status).toBe('Regional estimate');
      expect(g.bgs?.status).toBe('Indicative');
      expect(g.bgs?.source).toMatch(/MacDonald/);
      for (const c of f.mock.calls) expect(String(c[0])).toMatch(/^\/data\//);
    } finally { vi.unstubAllGlobals(); }
  });
});

/* ─────────────── register, depths, guidance, exports ─────────────── */

// A desktop screen (no field evidence) with modelled figures the screen must never show.
const MODELLED_DEPTH = 333, MODELLED_YIELD = 77.7;
const screeningResult = (rg: RegionalGuidance | null, extra: Record<string, unknown> = {}) => ({
  siteEvidence: { depth: false, yield: false, methods: [] },
  site: { latitude: rg?.lat ?? MAKUYU[0], longitude: rg?.lon ?? MAKUYU[1] },
  recommendedDepth: MODELLED_DEPTH, estimatedYield: MODELLED_YIELD, probability: 0.62,
  dataSources: ['NASA POWER (TEST)'],
  waterQuality: { tds: 8495, fluoride: 6.37, nitrate: 87.4 },
  regionalGuidance: rg,
  ...extra,
}) as unknown as AnalysisResult;

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let pdfjs: Pdfjs;
beforeAll(async () => {
  pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
});
const pdfText = async (b: Uint8Array) => {
  const doc = await pdfjs.getDocument({ data: b.slice() }).promise;
  let t = '';
  for (let p = 1; p <= doc.numPages; p++) t += (await (await doc.getPage(p)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ') + '\n';
  return t.replace(/\s+/g, ' ');
};
const docxText = async (b: Uint8Array) => {
  const xml = await (await JSZip.loadAsync(b)).file('word/document.xml')!.async('string');
  return xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"');
};
const xlsxText = async (b: Uint8Array) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(b as unknown as ArrayBuffer);
  const out: string[] = [];
  wb.eachSheet((ws) => ws.eachRow((row) => out.push((row.values as unknown[]).slice(1).map((v) => String(v ?? '')).join(' | '))));
  return out.join('\n');
};
async function allScreeningTexts(r: AnalysisResult): Promise<Record<string, string>> {
  return {
    pdf: await pdfText(generateScreeningPdf(r, false)),
    docx: await docxText(await generateScreeningDocx(r, false)),
    xlsx: await xlsxText(await generateScreeningXlsx(r, false)),
    csv: screeningRows(r).map((x) => x.join(' | ')).join('\n'),
    csvExport: csvReportRows(r).map((x) => x.join(' | ')).join('\n'),
    json: JSON.stringify(jsonReportData(r)),
  };
}

/** Every number shown in metres or m³/h, as numbers. */
function shownFigures(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)(?:\s?-\s?(\d+(?:\.\d+)?))?\s?(m³\/h|m3\/h|m\b)/g)) {
    out.push(Number(m[1])); if (m[2]) out.push(Number(m[2]));
  }
  return out;
}

describe('Evidence register: one status per finding, with source, coverage, date and assumptions', () => {
  it('maps the existing labels into the five statuses', () => {
    expect(statusFromDataTier('MEASURED', 'field_measurement')).toBe('Measured');
    expect(statusFromDataTier('MEASURED', 'laboratory')).toBe('Measured');
    expect(statusFromDataTier('MEASURED', 'database')).toBe('Regional estimate');
    expect(statusFromDataTier('ESTIMATED', 'database')).toBe('Regional estimate');
    expect(statusFromDataTier('ESTIMATED', 'model_derived')).toBe('Indicative');
    expect(statusFromDataTier('CALIBRATED', 'satellite')).toBe('Indicative');
    expect(statusFromDataTier('INFERRED')).toBe('Indicative');
    expect(statusFromDataTier('DEFAULT')).toBe('Unknown');
    expect([statusFromChemBasis('lab'), statusFromChemBasis('nearby'), statusFromChemBasis('modelled'), statusFromChemBasis('none')]).toEqual(['Measured', 'Regional estimate', 'Indicative', 'Unknown']);
  });

  it.each([['Lodwar', LODWAR], ['Garissa', GARISSA], ['Makuyu', MAKUYU]] as const)('%s: every finding has exactly one of the five statuses and its basis', (_n, site) => {
    const reg = evidenceRegister(screeningResult(computeRegionalGuidance(...site, inputs)));
    expect(reg.length).toBeGreaterThan(5);
    for (const f of reg) {
      expect(STATUS_SET.has(f.status), f.topic).toBe(true);
      for (const k of ['finding', 'source', 'coverage', 'date', 'assumptions'] as const) expect(String(f[k]).trim(), `${f.topic}.${k}`).not.toBe('');
      expect(JSON.stringify(f)).not.toMatch(/undefined|NaN/);
    }
    // No guaranteed outcome anywhere.
    expect(JSON.stringify(reg)).not.toMatch(/\bguaranteed? (success|water|yield)\b|\bwill (find|strike|get) water\b/i);
    // Drinking water is never certified without a laboratory result.
    expect(reg.find((f) => f.topic === 'Drinking-water suitability')).toMatchObject({ status: 'Unknown', finding: 'Drinking-water suitability not established' });
  });

  it('a site with no records: availability Unknown, "Groundwater availability undetermined" and the next investigation', () => {
    const reg = evidenceRegister(screeningResult(computeRegionalGuidance(...MAKUYU, inputs)));
    const a = reg.find((f) => f.topic === 'Groundwater availability')!;
    expect(a.status).toBe('Unknown');
    expect(a.finding).toMatch(/^Groundwater availability undetermined/);
    expect(a.assumptions).toMatch(/Next: Commission a hydrogeological survey/);
  });

  it('a saved result without the regional check: Unknown, never a figure', () => {
    const reg = evidenceRegister(screeningResult(null));
    expect(reg.find((f) => f.topic === 'Groundwater availability')!.finding).toBe('Groundwater availability undetermined');
    expect(reg.filter((f) => f.slot === 'A').every((f) => f.status === 'Unknown')).toBe(true);
  });
});

describe('Three depths stay separate (A regional, B professional target, C actual completion)', () => {
  it('without field evidence: B and C are "Not yet supplied"; A is the regional range or Unknown', () => {
    const t = threeDepths(screeningResult(computeRegionalGuidance(...LODWAR, inputs)));
    expect(t.map((x) => x.quantity)).toEqual(['Depth to water', 'Drilling depth', 'Depth to productive formation']);
    for (const d of t) {
      expect(d.slots.map((s) => s.slot)).toEqual(['A', 'B', 'C']);
      expect(d.slots[0].status).toBe('Regional estimate');
      expect(d.slots[1].value).toBe(NOT_YET_SUPPLIED);
      expect(d.slots[2].value).toBe(NOT_YET_SUPPLIED);
    }
    // Three different record sets: rest water level, drilled depth, first water strike.
    const [w, dd, pf] = t.map((d) => d.slots[0].basis);
    expect(w).toMatch(/Rest water levels/); expect(dd).toMatch(/Drilled depths/); expect(pf).toMatch(/First water strike/);
  });

  it('a geophysical survey fills B for the productive formation only; a pumping test fills C for depth to water only', () => {
    const fieldData = {
      ertSurvey: { aquiferDepthM: 42, aquiferThicknessM: 18, surveyDate: '2026-10-01', contractor: 'Test Geophysics Ltd', method: 'Schlumberger VES', provenance: { source: 'Test Geophysics Ltd', date: '2026-10-01', method: 'Schlumberger VES', reference: 'R-12' } },
      pumpTest: { sustainableYieldM3Hr: 3.1, drawdownM: 6.2, testDurationHrs: 24, testDate: '2026-11-01', staticWaterLevelM: 14.5, provenance: { source: 'Test Pumping Co', date: '2026-11-01', method: 'constant-rate', reference: 'PT-7' } },
    };
    const t = threeDepths({ ...screeningResult(null), fieldData, siteEvidence: { depth: true, yield: true, methods: ['x'], citations: { depth: 'Schlumberger VES survey (Test Geophysics Ltd, 2026-10-01): interpreted aquifer 42-60 m', yield: 'pumping test' } } } as unknown as AnalysisResult);
    const by = Object.fromEntries(t.map((d) => [d.quantity, d.slots]));
    // Management decision 2026-12-03: a survey entered by the user is Indicative evidence of the
    // productive formation; "Professionally assessed" needs a reviewed import (Phase 2).
    expect(by['Depth to productive formation'][1]).toMatchObject({ status: 'Indicative', value: '42-60 m (interpreted aquifer)' });
    expect(by['Drilling depth'][1].value).toBe(NOT_YET_SUPPLIED);
    expect(by['Drilling depth'][1].basis).toMatch(/not the drilling depth/);
    expect(by['Depth to water'][2]).toMatchObject({ status: 'Measured', value: '14.5 m (static water level)' });
    expect(by['Drilling depth'][2].value).toBe(NOT_YET_SUPPLIED);
  });
});

describe('What this means for you', () => {
  it('covers found / evidence / unknown / another location / next steps / how to request a survey or quotation', () => {
    const c = customerGuidance(screeningResult(computeRegionalGuidance(...MAKUYU, inputs)));
    expect(c.found[0]).toMatch(/^Groundwater availability undetermined/);
    expect(c.evidence.join(' ')).toMatch(/Unknown: \d+ finding/);
    expect(c.unknown.join(' ')).toMatch(/depth to drill/);
    // probability 0.62 with these chemistry risks screens unfavourable: the verdict's own advice.
    expect(c.tryAnotherLocation).toMatch(/^Yes, consider it: the desktop screen is unfavourable/);
    const c2 = customerGuidance({ ...screeningResult(computeRegionalGuidance(...MAKUYU, inputs)), probability: 0.9, waterQuality: {} } as unknown as AnalysisResult);
    expect(c2.tryAnotherLocation).toMatch(/geophysical survey that covers your candidate locations/);
    expect(c.nextSteps.join(' ')).toMatch(/WRA/);
    expect(c.links.map((l) => l.href)).toEqual(expect.arrayContaining(['/booking?type=site-survey', '/contact?type=quote']));
    expect(JSON.stringify(c)).not.toMatch(/\/api\/contact/);
  });

  it('the WhatsApp message carries the coordinates only, never a modelled depth or yield', () => {
    const u = decodeURIComponent(whatsappSurveyLink(-0.9006, 37.1865));
    expect(u).toMatch(/-0\.9006, 37\.1865/);
    expect(u).not.toMatch(/\d\s?m\b|m³|m3\/h/);
  });
});

describe('Screening-only rule holds in every export, with the regional guidance labelled', () => {
  it('no records (Makuyu): no depth, yield or cost figure in PDF, Word, Excel, CSV or JSON; Unknown and the next step are there', async () => {
    const t = await allScreeningTexts(screeningResult(computeRegionalGuidance(...MAKUYU, inputs)));
    for (const [fmt, text] of Object.entries(t)) {
      if (fmt !== 'json') {
        expect(text, fmt).toMatch(/Groundwater availability undetermined/);
        expect(text, fmt).toMatch(/Drinking-water suitability not established/);
        expect(text, fmt).toMatch(/What this means for you/);
        expect(text, fmt).toMatch(/Evidence classification/);
        expect(text, fmt).toMatch(/Not yet supplied/);
        expect(text, fmt).not.toMatch(/\b\d{2,3}\s?m\b(?! ?(³|3)\/)/);
        expect(text, fmt).not.toMatch(/\d\s?m(³|3)\/h/);
      }
      expect(text, fmt).not.toMatch(/\$\s?\d|KSh\s?\d|KES\s?\d/);
      expect(text, fmt).not.toMatch(new RegExp(`\\b${MODELLED_DEPTH}\\b|\\b${MODELLED_YIELD}\\b`));
    }
  });

  it('strong records (Lodwar): every metre and m³/h figure shown is one of the regional record statistics, labelled "Regional estimate" with n and radius', async () => {
    const rg = computeRegionalGuidance(...LODWAR, inputs);
    const allowed = new Set<number>();
    for (const r of [rg.depthToWater, rg.drillingDepth, rg.productiveFormation, rg.yield]) for (const v of [r.p25, r.median, r.p75, r.min, r.max]) if (v != null) allowed.add(v);
    allowed.add(0); // "0 m³/h" for recorded dry holes
    const t = await allScreeningTexts(screeningResult(rg));
    for (const [fmt, text] of Object.entries(t)) {
      if (fmt === 'json') continue;
      expect(text, fmt).toMatch(/Regional estimate/);
      expect(text, fmt).toMatch(new RegExp(`${rg.drillingDepth.n} records within ${rg.drillingDepth.radiusKm} km`));
      expect(text, fmt).toMatch(/not a drilling depth, yield or guarantee for this plot/);
      for (const v of shownFigures(text)) expect(allowed.has(v), `${fmt}: ${v} is not a regional record statistic`).toBe(true);
      expect(text, fmt).not.toMatch(new RegExp(`\\b${MODELLED_DEPTH}\\b|\\b${MODELLED_YIELD}\\b`));
    }
    const j = jsonReportData(screeningResult(rg)) as any;
    expect(j.regionalGuidance.drillingDepth.n).toBe(rg.drillingDepth.n);
    expect(j.evidenceRegister.length).toBeGreaterThan(5);
    expect(JSON.stringify(j)).not.toMatch(new RegExp(`\\b${MODELLED_DEPTH}\\b|\\b${MODELLED_YIELD}\\b`));
  });

  it('the full exports (Word, Excel, CSV via the governing summary) carry the same sections', () => {
    const titles = governingSummary(screeningResult(computeRegionalGuidance(...GARISSA, inputs)), 'Garissa').map((s) => s.title);
    expect(titles).toEqual(expect.arrayContaining(['Evidence classification', 'Three depths (A regional guidance, B professional target, C actual completion)', 'What this means for you']));
  });
});
