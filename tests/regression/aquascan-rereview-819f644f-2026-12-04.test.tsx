// @vitest-environment jsdom
/**
 * Re-review of 819f644f (REVIEW-P1-P2.md, 2026-12-03): one block per finding. Synthetic data only.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { threeDepths, evidenceRegister } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { siteEvidenceFrom } from '@/external/borehole-ai-engine/src/evidenceGate';
import { surveyForFieldData, surveyReportRows, normaliseSurveyReport, emptySurveyReport, SURVEY_STATUS_LABEL, MAX_SURVEY_FILE_BYTES, pdfTextInBrowser } from '@/external/borehole-ai-engine/src/surveyReport';
import { waterQualityStatus, NOT_ESTABLISHED } from '@/external/borehole-ai-engine/src/waterQualityStatus';
import { governingSummary } from '@/external/borehole-ai-engine/src/governingSummary';
import { osmSourceText } from '@/external/borehole-ai-engine/src/evidenceCards';
import { SitePhotoWorkflow } from '@/external/borehole-ai-engine/src/SitePhotoWorkflow';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

afterEach(cleanup);
vi.setConfig({ testTimeout: 60000 });
const engine = (f: string) => fs.readFileSync(path.join(process.cwd(), 'external', 'borehole-ai-engine', 'src', f), 'utf8');
const SITE = { latitude: -1.0333, longitude: 37.0693 };

describe('B1: an unverified customer survey report is Indicative in slot B', () => {
  const s = normaliseSurveyReport({ ...emptySurveyReport('s'), hydrogeologist: 'TEST', reportReference: 'R', reportDate: '2026-11-14', targetDepthM: 95 }, 's');
  const fd = { professionalDrillingTarget: surveyForFieldData(s) };
  const r = { site: SITE, fieldData: fd, siteEvidence: siteEvidenceFrom(fd as any) } as unknown as AnalysisResult;
  it('status Indicative, label kept, never "Professionally assessed"', () => {
    const b = threeDepths(r).find((t) => t.quantity === 'Drilling depth')!.slots[1];
    expect(b.status).toBe('Indicative');
    expect(b.value).toBe('95 m (Reported drilling target — verification pending)');
    expect(JSON.stringify(evidenceRegister(r).filter((f) => f.slot === 'B'))).not.toMatch(/Professionally assessed/);
    expect(SURVEY_STATUS_LABEL).toBe('Indicative (document unverified)');
    expect(surveyReportRows(s)[0][2].startsWith('[Indicative (document unverified)]')).toBe(true);
  });
});

describe('S2: suitability is not established on any surface without the full core panel', () => {
  const lab = (over: Record<string, unknown>, potable = true) => ({ site: SITE, waterQuality: { isPotable: potable }, fieldData: { labWaterAnalysis: { labName: 'TEST lab', sampleDate: '2026-11-01', ...over } } }) as unknown as AnalysisResult;
  const partial = lab({ pH: 7.1, tds: 420, fluoride: 0.6, nitrate: 4, arsenic: 0.001, iron: 0.1, turbidity: 1 }); // no microbiology
  const full = lab({ pH: 7.1, tds: 420, fluoride: 0.6, nitrate: 4, arsenic: 0.001, iron: 0.1, turbidity: 1, coliform: 0 });
  it('waterQualityStatus (screen potability and treatment cards, full PDF "Safe to drink")', () => {
    const w = waterQualityStatus(partial);
    expect(w.potability).toBe(`${NOT_ESTABLISHED} (not tested: coliform bacteria (microbiology))`);
    expect(w.treatment).toBe('NOT KNOWN');
    expect(w.safeToDrink).not.toMatch(/YES/);
    expect(w.safeToDrink).toMatch(/^DRINKING-WATER SUITABILITY NOT ESTABLISHED/);
    expect(waterQualityStatus(full)).toMatchObject({ treatment: 'NO' });
    expect(waterQualityStatus(full).safeToDrink).toMatch(/^YES on the parameters the laboratory tested \(full core panel/);
    expect(waterQualityStatus(lab({ pH: 7 }, false))).toMatchObject({ treatment: 'YES', potability: 'Treatment required (laboratory result)' });
  });
  it('governing summary (Word, Excel, CSV): Potability row not established', () => {
    const rows = JSON.stringify(governingSummary(partial, 'TEST site'));
    expect(rows).toMatch(/"Potability","Drinking-water suitability not established \(not tested: coliform bacteria \(microbiology\)\)"/);
    expect(rows).not.toMatch(/Meets the guideline values/);
  });
  it('the screen and the full PDF read these values (no separate verdict text)', () => {
    expect(engine('index.tsx')).toMatch(/<span className="rv">\{waterQualityStatus\(result\)\.potability\}<\/span>/);
    expect(engine('reportGenerator.ts')).toMatch(/Safe to drink: \$\{waterQualityStatus\(result\)\.safeToDrink\}/);
    expect(engine('reportGenerator.ts')).toMatch(/const wqOk = wqS\.known && wqS\.treatment === 'NO'/);
  });
});

describe('N3: the OSM attribution names the source actually used', () => {
  it('Geofabrik Kenya extract with its date; Overpass by host; not checked', () => {
    const geo = { status: 'found' as const, count: 3, radiusKm: 25, source: 'OpenStreetMap Kenya extract via Geofabrik (2026-12-02T21:21:00Z)' };
    expect(osmSourceText(geo)).toBe('OpenStreetMap Kenya extract via Geofabrik (2026-12-02T21:21:00Z); OpenStreetMap contributors (ODbL 1.0)');
    const reg = evidenceRegister({ site: SITE, osmWaterPoints: geo } as unknown as AnalysisResult).find((f) => f.topic === 'OpenStreetMap water points')!;
    expect(reg.source).toMatch(/Geofabrik \(2026-12-02/);
    expect(reg.source).not.toMatch(/Overpass/);
    expect(osmSourceText({ status: 'none', count: 0, radiusKm: 25, source: 'https://overpass.kumi.systems/api/interpreter' })).toBe('OpenStreetMap contributors (ODbL 1.0), via the Overpass API (overpass.kumi.systems)');
    expect(osmSourceText({ status: 'unavailable', count: 0, radiusKm: 25 })).toMatch(/not checked/);
    expect(engine('advancedHydroEngine.ts')).toMatch(/source: String\(data\.source \?\? ''\)/);
  });
});

describe('N4: survey files over 50 MB are refused before reading', () => {
  it('the panel refuses without reading; the reader refuses too', async () => {
    expect(MAX_SURVEY_FILE_BYTES).toBe(50 * 1024 * 1024);
    await expect(pdfTextInBrowser(new ArrayBuffer(MAX_SURVEY_FILE_BYTES + 1))).rejects.toThrow(/larger than 50 MB/);
    const readPdf = vi.fn(async () => 'x');
    render(<SitePhotoWorkflow storage={null} projectStore={null} readPdf={readPdf} />);
    fireEvent.click(screen.getByText('Survey reports (0)'));
    fireEvent.click(screen.getByText('Add a survey report'));
    const big = new File([new Uint8Array(8)], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: MAX_SURVEY_FILE_BYTES + 1 });
    fireEvent.change(screen.getByLabelText(/^Survey 1 report file/), { target: { files: [big] } });
    await waitFor(() => expect(screen.getByTestId('survey-report-0').textContent).toMatch(/huge\.pdf is larger than 50 MB and was not read/));
    expect(readPdf).not.toHaveBeenCalled();
  });
});
