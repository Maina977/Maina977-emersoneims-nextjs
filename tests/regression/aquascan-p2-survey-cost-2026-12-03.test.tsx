// @vitest-environment jsdom
/**
 * AquaScan Pro Phase 2 part 2 (management Option A, 2026-12-03): survey report (output B),
 * indicative drilling-cost estimate, statutory fees, and the OpenStreetMap water-point wording.
 * Every report, name and figure here is SYNTHETIC test data.
 *
 * Hand checks of the estimate (Kenya market price reference rows, owner-approved 29 Nov 2026):
 *  drilling soft B3 typical 6,500/m, hard B4 typical 9,500/m; 100-120 m with the formation
 *  not stated -> 100 x 6,500 = 650,000 to 120 x 9,500 = 1,140,000. Mobilisation B2 50,000
 *  (within about 100 km of Nairobi). Casing B6 6,000/m x 110 m = 660,000. Pump test B9 60,000;
 *  water-quality test B11 60,000; cap + seal B12a 14,000 + B12b 25,000 = 39,000.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { normaliseSurveyReport, extractSurveyFields, applyExtracted, emptySurveyReport, validateSurveyReport, surveyForFieldData, REPORTED_TARGET_LABEL, type SurveyReportRecord } from '@/external/borehole-ai-engine/src/surveyReport';
import { drillingCostEstimate, estimateRows, REQUEST_EIMS_QUOTATION } from '@/external/borehole-ai-engine/src/drillingCostEstimate';
import { statutoryFeeRows, STATUTORY_VERIFIED_ON, WRA_004_FEE_KES } from '@/external/borehole-ai-engine/src/statutoryFees';
import { PERMIT_GUIDANCE } from '@/external/borehole-ai-engine/src/costSources';
import { REFERENCE_QUOTATION_TEXT } from '@/external/borehole-ai-engine/src/projectPricing';
import { threeDepths, evidenceRegister, evidenceRegisterRows } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { evidenceGate, siteEvidenceFrom } from '@/external/borehole-ai-engine/src/evidenceGate';
import { importProject, exportProject } from '@/external/borehole-ai-engine/src/projectFile';
import { buildProjectReport, reportCsv } from '@/external/borehole-ai-engine/src/projectReport';
import { addLocation, newProperty, updateLocation, type Property } from '@/external/borehole-ai-engine/src/siteProperty';
import { osmWaterPointsLine, parseNearbyWaterPoints, OSM_NOT_CHECKED, OSM_NONE_MAPPED } from '@/external/borehole-ai-engine/src/evidenceCards';
import { SitePhotoWorkflow } from '@/external/borehole-ai-engine/src/SitePhotoWorkflow';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

afterEach(cleanup);
vi.setConfig({ testTimeout: 60000 });
const NOW = new Date('2026-12-03T10:00:00Z');
const engine = (f: string) => fs.readFileSync(path.join(process.cwd(), 'external', 'borehole-ai-engine', 'src', f), 'utf8');
const THIKA = { lat: -1.03326, lon: 37.06933 }; // ~35 km from Nairobi
const LODWAR = { lat: 3.1191, lon: 35.5973 };   // far from Nairobi

const REPORT_TEXT = `HYDROGEOLOGICAL SURVEY REPORT (SYNTHETIC TEST)
Report No: HSR-TEST-0042  Report date: 14/11/2026
Company: Test Hydro Consultants Ltd
Hydrogeologist: Jane Test Wanjiku  Registration No: WRA/HG/TEST-77
Geology: weathered basement overlain by red soils.
Recommendations: Recommended drilling depth 100 - 120 m. Casing: 110 m. Screen: 24 m.`;

const survey = (over: Partial<SurveyReportRecord> = {}): SurveyReportRecord => normaliseSurveyReport({ ...emptySurveyReport('s1', 'loc-A'), hydrogeologist: 'Jane Test Wanjiku', registrationNo: 'WRA/HG/TEST-77', company: 'Test Hydro Consultants Ltd', reportReference: 'HSR-TEST-0042', reportDate: '2026-11-14', targetFromM: 100, targetToM: 120, ...over }, 's1');

describe('survey report: always UNVERIFIED; figures read only as pre-fill', () => {
  it('no path sets "verified": form, import or project file', () => {
    expect(normaliseSurveyReport({ documentStatus: 'VERIFIED', verified: true, reviewVerified: true }, 'x').documentStatus).toBe('UNVERIFIED');
    const p: Property = { ...newProperty(), locations: [], surveyReports: [{ ...survey(), documentStatus: 'VERIFIED' as 'UNVERIFIED' }] };
    const r = importProject(exportProject(p, NOW));
    expect(r.ok && r.property.surveyReports![0].documentStatus).toBe('UNVERIFIED');
    expect(surveyForFieldData(survey())!.reviewVerified).toBe(false);
    // The analysis entry clears reviewVerified (no reviewer workflow on the public page).
    expect(engine('boreholeAnalyzer.ts')).toMatch(/professionalDrillingTarget: \{ \.\.\.fieldData\.professionalDrillingTarget, reviewVerified: false \}/);
  });
  it('reads the interval, names as printed, date, casing and screen; never the formation', () => {
    const ex = extractSurveyFields(REPORT_TEXT);
    const get = (f: string) => ex.find((x) => x.field === f)?.value;
    expect([get('targetFromM'), get('targetToM')]).toEqual([100, 120]);
    expect(get('hydrogeologist')).toBe('Jane Test Wanjiku');
    expect(get('registrationNo')).toBe('WRA/HG/TEST-77');
    expect(get('company')).toBe('Test Hydro Consultants Ltd');
    expect(get('reportReference')).toBe('HSR-TEST-0042');
    expect(get('reportDate')).toBe('2026-11-14');
    expect([get('casingLengthM'), get('screenLengthM')]).toEqual([110, 24]);
    expect(ex.some((x) => x.field === 'formation')).toBe(false);
    const r = applyExtracted(emptySurveyReport('t'), ex);
    expect(r.documentStatus).toBe('UNVERIFIED');
    expect(validateSurveyReport(r)).toEqual([]);
    expect(extractSurveyFields('Nothing useful here.')).toEqual([]);
    expect(extractSurveyFields('The recommended drilling depth is 85 m.').find((x) => x.field === 'targetDepthM')?.value).toBe(85);
  });
  // Re-review B1 (2026-12-03): an unverified customer report is Indicative, not "Professionally assessed".
  it('slot B: "Reported drilling target — verification pending", Indicative, distinct from A and C; cost gate stays closed', () => {
    const fd = { professionalDrillingTarget: surveyForFieldData(survey()) };
    const r = { site: { latitude: THIKA.lat, longitude: THIKA.lon }, fieldData: fd, siteEvidence: siteEvidenceFrom(fd as any) } as unknown as AnalysisResult;
    const drill = threeDepths(r).find((x) => x.quantity === 'Drilling depth')!;
    expect(drill.slots[1]).toMatchObject({ slot: 'B', status: 'Indicative', value: `100-120 m (${REPORTED_TARGET_LABEL})` });
    expect(drill.slots[1].basis).not.toMatch(/Professionally assessed/);
    expect(evidenceRegister(r).filter((f) => f.slot === 'B').every((f) => f.status === 'Indicative')).toBe(true);
    expect(drill.slots[1].basis).toMatch(/document unverified/);
    expect(drill.slots[1].basis).toMatch(/UNVERIFIED until checked against the original\. Not a guaranteed depth\./);
    expect(drill.slots[1].basis).toMatch(/registration WRA\/HG\/TEST-77, as typed, not checked/);
    expect(drill.slots[0].slot).toBe('A');
    expect(drill.slots[2].value).toBe('Not yet supplied');
    expect(evidenceGate(r).drillTarget).toBe(false);
    expect(evidenceGate(r).cost).toBe(false);
  });
});

describe('indicative cost estimate: approved market rows only, quotation lines, never complete', () => {
  it('hand-checked lines near Nairobi; formation not stated spans soft to hard', () => {
    const e = drillingCostEstimate(survey({ casingLengthM: 110 }), THIKA);
    const line = (s: string) => e.lines.find((l) => l.item.startsWith(s))!;
    expect(line('Mobilisation')).toMatchObject({ low: 50000, high: 50000, state: 'indicative' });
    expect(line('Drilling, 6-inch')).toMatchObject({ low: 650000, high: 1140000, state: 'indicative' });
    expect(line('Casing')).toMatchObject({ low: 660000, high: 660000 });
    expect(line('Pumping test')).toMatchObject({ low: 60000 });
    expect(line('Water-quality test')).toMatchObject({ low: 60000 });
    expect(line('Wellhead cap')).toMatchObject({ low: 39000 });
    expect(e.subtotal).toEqual([50000 + 650000 + 660000 + 60000 + 60000 + 39000, 50000 + 1140000 + 660000 + 60000 + 60000 + 39000]);
    for (const l of e.lines.filter((x) => x.state === 'indicative')) {
      expect(l.basis).toMatch(/owner-approved 29 Nov 2026/);
      expect(l.basis).toMatch(/row B\d/);
    }
    expect(line('VAT')).toMatchObject({ state: 'request', detail: REQUEST_EIMS_QUOTATION });
    expect(line('Gravel pack').detail).toBe(REQUEST_EIMS_QUOTATION);
    expect(e.complete).toBe(false);
    expect(e.subtotalLabel).toMatch(/^Indicative subtotal of the priced lines only: .* NOT a complete total: \d+ lines \(including VAT\) need an EmersonEIMS quotation\.$/);
    // The tender rates (approved for government tenders only) are never used here.
    const all = estimateRows(e).map((r) => r.join(' ')).join(' ');
    expect(all).not.toMatch(/10,500|6,800|4,200\/m|Baringo/);
  });
  it('a stated formation uses one rate; a far site and missing lengths ask for a quotation', () => {
    const hard = drillingCostEstimate(survey({ formation: 'hard', targetFromM: null, targetToM: null, targetDepthM: 90 }), LODWAR);
    expect(hard.lines.find((l) => l.item.startsWith('Drilling'))).toMatchObject({ low: 855000, high: 855000 });
    expect(hard.lines.find((l) => l.item.startsWith('Mobilisation'))).toMatchObject({ state: 'request', detail: REQUEST_EIMS_QUOTATION });
    expect(hard.lines.find((l) => l.item.startsWith('Casing'))!.state).toBe('request');
    expect(drillingCostEstimate(emptySurveyReport('n'), null).lines.find((l) => l.item.startsWith('Drilling'))!.state).toBe('request');
  });
  it('statutory fees separate, sourced and dated: WRA 004 Nil; NEMA LN 52/2025 minimums with the tier UNVERIFIED', () => {
    const rows = statutoryFeeRows([1000000, 1500000]);
    expect(WRA_004_FEE_KES).toBe(0);
    expect(rows.find((r) => /WRA 004/.test(r.item))!.amount).toBe('Nil (no fee)');
    const nema = rows.find((r) => /NEMA/.test(r.item))!;
    expect(nema.amount).toMatch(/0\.1 % of the project cost, minimum KSh 20,000 \(low risk\), KSh 50,000 \(medium\) or KSh 100,000 \(high\)/);
    expect(nema.source).toMatch(/Legal Notice No\. 52 of 2025/);
    expect(nema.source).toMatch(/UNVERIFIED/);
    expect(rows.find((r) => /WRA 001/.test(r.item))!.amount).toBe('Category A KSh 2,000; Category B KSh 20,000; Category C KSh 40,000; Category D KSh 80,000');
    expect(rows.find((r) => /WRA 010/.test(r.item))!.amount).toBe('Category A KSh 1,000; Category B KSh 25,000; Category C KSh 50,000; Category D KSh 100,000');
    for (const r of rows) expect(r.verified).toBe(`Verified ${STATUTORY_VERIFIED_ON}`);
    const e = drillingCostEstimate(survey(), THIKA);
    expect(e.lines.some((l) => /^(WRA|NEMA)|permit|licence|authorisation|statutory/i.test(l.item))).toBe(false); // never in the EmersonEIMS lines
  });
  it('the existing permit wording: WRA drill authorisation Nil; the tender 80,000 is not a statutory fee; no 10,000 NEMA minimum', () => {
    const g = PERMIT_GUIDANCE.join(' ');
    expect(g).toMatch(/WRA authorisation to drill \(Form WRA 004\): Nil/);
    expect(g).not.toMatch(/minimum KSh 10,000/);
    expect(g).toMatch(/minimum KSh 20,000 \(low risk\)/);
    expect(REFERENCE_QUOTATION_TEXT).toMatch(/not a statutory fee: the WRA authorisation to drill, Form WRA 004, is Nil/);
    expect(engine('reportShared.ts')).toMatch(/tender permits item "WRA drilling permit" KSh 80,000 \(a tender BOQ line, not a statutory fee/);
  });
  it('comparative report carries slot B, the estimate, quotation lines and statutory fees', () => {
    let p: Property = addLocation({ ...newProperty(), name: 'TEST (synthetic)', gps: { latitude: THIKA.lat, longitude: THIKA.lon } }, NOW);
    p = updateLocation(p, p.locations[0].id, { gps: { latitude: THIKA.lat, longitude: THIKA.lon } }, NOW);
    p = { ...p, surveyReports: [{ ...survey(), locationId: p.locations[0].id }] };
    const csv = reportCsv(buildProjectReport(p, NOW));
    for (const k of [`B. ${REPORTED_TARGET_LABEL}`, 'UNVERIFIED', REQUEST_EIMS_QUOTATION, 'NOT a complete total', 'Nil (no fee)', 'Final Professional Report are disabled']) expect(csv).toContain(k);
    expect(csv).toMatch(/not a guaranteed depth/i);
    expect(csv).not.toMatch(/\b(?<!not a )guaranteed (depth|yield|water)\b/i);
  });
});

describe('OpenStreetMap water points: failure is "not checked", empty is not evidence', () => {
  it('the line for each case', () => {
    expect(osmWaterPointsLine({ status: 'unavailable', count: 0, radiusKm: 25 })).toBe(OSM_NOT_CHECKED);
    expect(OSM_NOT_CHECKED).toBe('OpenStreetMap water points: not checked (source unavailable)');
    expect(osmWaterPointsLine({ status: 'none', count: 0, radiusKm: 25 })).toBe(OSM_NONE_MAPPED);
    expect(OSM_NONE_MAPPED).toBe('No mapped water points in OpenStreetMap near this site. Most Kenyan boreholes are not mapped, so this is not evidence of no groundwater.');
    expect(osmWaterPointsLine({ status: 'found', count: 3, radiusKm: 25 })).toMatch(/3 mapped within 25 km/);
    expect(osmWaterPointsLine(undefined)).toMatch(/not checked/);
  });
  it('the screen card: unavailable and empty answers', () => {
    expect(parseNearbyWaterPoints(false, null).message).toBe(OSM_NOT_CHECKED);
    const none = parseNearbyWaterPoints(true, { success: true, data: { status: 'NO MATCH FOUND', searchRadius: 5, boreholes: [] } });
    expect(none.message.startsWith(OSM_NONE_MAPPED)).toBe(true);
  });
  it('every export (evidence register: screen, screening and full exports): unavailable never reads as none, and neither is evidence', () => {
    const base = { site: { latitude: THIKA.lat, longitude: THIKA.lon } };
    const un = evidenceRegister({ ...base, osmWaterPoints: { status: 'unavailable', count: 0, radiusKm: 25 } } as unknown as AnalysisResult).find((f) => f.topic === 'OpenStreetMap water points')!;
    expect(un).toMatchObject({ finding: OSM_NOT_CHECKED, status: 'Unknown', coverage: 'Not checked' });
    expect(un.finding).not.toMatch(/No mapped|none/i);
    const no = evidenceRegister({ ...base, osmWaterPoints: { status: 'none', count: 0, radiusKm: 25 } } as unknown as AnalysisResult).find((f) => f.topic === 'OpenStreetMap water points')!;
    expect(no).toMatchObject({ finding: OSM_NONE_MAPPED, status: 'Unknown' });
    expect(evidenceRegisterRows({ ...base, osmWaterPoints: { status: 'unavailable', count: 0, radiusKm: 25 } } as unknown as AnalysisResult).some((r) => r[2] === OSM_NOT_CHECKED)).toBe(true);
    // The PDF and the screen use the same line; neither names OSM among the registries that "found nothing".
    expect(engine('reportGenerator.ts')).toMatch(/\(WPDx, UNESCO IHP-WINS, WRA\)\. \$\{osmWaterPointsLine\(\(result as any\)\.osmWaterPoints\)\}/);
    expect(engine('index.tsx')).toMatch(/osmWaterPointsLine\(result\.osmWaterPoints\)/);
    expect(engine('index.tsx')).not.toMatch(/IHP-WINS field records or OpenStreetMap\. This does not mean/);
  });
});

vi.mock('@/lib/data-sources/osmWaterPoints', () => ({ fetchOsmWaterPoints: vi.fn(async () => (globalThis as any).__osmAnswer ?? null) }));
vi.mock('../../lib/data-sources/osmWaterPoints', () => ({ fetchOsmWaterPoints: vi.fn(async () => (globalThis as any).__osmAnswer ?? null) }));

describe('engine: the OpenStreetMap lookup outcome is recorded (null = unavailable, [] = none)', () => {
  it('null and empty answers', async () => {
    const orig = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => { throw new Error('offline (test)'); }) as unknown as typeof fetch;
    try {
      const { fetchNearbyBoreholeData } = await import('@/external/borehole-ai-engine/src/advancedHydroEngine');
      (globalThis as any).__osmAnswer = null;
      const a = { status: 'not queried' as const, count: 0, radiusKm: 0 } as { status: 'found' | 'none' | 'unavailable' | 'not queried'; count: number; radiusKm: number };
      await fetchNearbyBoreholeData(THIKA.lat, THIKA.lon, { osmSink: a }).catch(() => null);
      expect(a.status).toBe('unavailable');
      (globalThis as any).__osmAnswer = { elements: [], source: 'test' };
      const b = { status: 'not queried', count: 0, radiusKm: 0 } as typeof a;
      await fetchNearbyBoreholeData(THIKA.lat, THIKA.lon, { osmSink: b }).catch(() => null);
      expect(b.status).toBe('none');
    } finally { globalThis.fetch = orig; (globalThis as any).__osmAnswer = undefined; }
  });
});

describe('screen: survey report upload → reported target → cost estimate', () => {
  it('text file read in the browser, fields pre-filled, UNVERIFIED, quotation lines, no total shown as complete', async () => {
    const mem: Record<string, string> = {};
    render(<SitePhotoWorkflow storage={{ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }} now={() => NOW} projectStore={null} readPdf={async () => REPORT_TEXT} />);
    fireEvent.change(screen.getByLabelText(/^Property latitude/), { target: { value: String(THIKA.lat) } });
    fireEvent.change(screen.getByLabelText(/^Property longitude/), { target: { value: String(THIKA.lon) } });
    fireEvent.click(screen.getByText('Survey reports (0)'));
    fireEvent.click(screen.getByText('Add a survey report'));
    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])], 'survey.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText(/^Survey 1 report file/), { target: { files: [pdf] } });
    await waitFor(() => expect((screen.getByLabelText(/^Survey 1 hydrogeologist/) as HTMLInputElement).value).toBe('Jane Test Wanjiku'));
    expect((screen.getByLabelText(/^Survey 1 or interval from/) as HTMLInputElement).value).toBe('100');
    const rows = screen.getByTestId('survey-report-0-rows').textContent ?? '';
    expect(rows).toMatch(/B\. Reported drilling target — verification pending100-120 m\[Indicative \(document unverified\)\]/);
    expect(document.body.textContent).not.toMatch(/Professionally assessed \(document unverified\)/);
    expect(rows).toMatch(/SHA-256 [0-9a-f]{64}/);
    expect(rows).toMatch(/Document statusUNVERIFIED/);
    const est = screen.getByTestId('survey-report-0-estimate').textContent ?? '';
    expect(est).toContain(REQUEST_EIMS_QUOTATION);
    expect(est).toMatch(/NOT a complete total/);
    expect(est).toMatch(/WRA authorisation to construct works \(drill\), Form WRA 004Nil \(no fee\)/);
    expect(est).not.toMatch(/Indicative total:/);
    expect(document.body.textContent).toMatch(/Final Professional Report are disabled/);
  });
});
