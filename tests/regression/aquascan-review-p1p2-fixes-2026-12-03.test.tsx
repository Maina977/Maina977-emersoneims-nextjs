// @vitest-environment jsdom
/**
 * Independent review of Phases 1 and 2 part 1 (REVIEW-P1-P2.md, 2026-12-03): one test (or more)
 * per finding. All records, readings and names are SYNTHETIC.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { computeRegionalGuidance, rangeValueText, rangeBasisText } from '@/external/borehole-ai-engine/src/regionalGuidance';
import { evidenceRegister, customerGuidance } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { evidenceGate, siteEvidenceFrom } from '@/external/borehole-ai-engine/src/evidenceGate';
import { compareCardFigures as cmpCard, compareVerdictSentence as cmpVerdict } from '@/external/borehole-ai-engine/src/compareGate';
import { compareCardFigures as photoCard, compareVerdictSentence as photoVerdict } from '@/external/borehole-ai-engine/src/photoOnlyGate';
import { parsePumpTestCsv, interpretPumpTest, emptyPumpTest, PUMP_CSV_HEADER } from '@/external/borehole-ai-engine/src/pumpTestInterpretation';
import { importProject, exportProject, sanitiseStoredProperty, MAX_PROJECT_FILE_BYTES } from '@/external/borehole-ai-engine/src/projectFile';
import { REVIEWER_WORKFLOW_AVAILABLE } from '@/external/borehole-ai-engine/src/reviewerWorkflow';
import { NOT_ESTABLISHED } from '@/external/borehole-ai-engine/src/waterQualityStatus';
import { SitePhotoWorkflow } from '@/external/borehole-ai-engine/src/SitePhotoWorkflow';
import { newProperty, type Property } from '@/external/borehole-ai-engine/src/siteProperty';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

afterEach(cleanup);
vi.setConfig({ testTimeout: 60000 });
const engine = (f: string) => fs.readFileSync(path.join(process.cwd(), 'external', 'borehole-ai-engine', 'src', f), 'utf8');
const SITE = { lat: 2.3333, lon: 37.99 }; // Marsabit area (synthetic records)
const near = (i: number) => ({ lat: SITE.lat + 0.003 * (i % 7), lon: SITE.lon + 0.004 * Math.floor(i / 7) });

describe('finding 1 (B): dry or failed holes with no yield are counted at 0 m³/h and stated', () => {
  const wra = [
    ...[2, 3, 4, 5, 6, 7, 8].map((y, i) => ({ ...near(i), source: 'TEST record', depth_m: 100, yield_m3h: y, outcome: 'Success' })),
    ...[0, 1, 2, 3, 4].map((k) => ({ ...near(7 + k), source: 'TEST record', depth_m: 120, yield_m3h: null, outcome: 'Fail' })),
  ];
  const g = computeRegionalGuidance(SITE.lat, SITE.lon, { wra, gov: { wells: [] }, measured: { records: [], sources: [] } });
  it('the five failed records without a yield are in the range, and the share is on the row', () => {
    expect(g.yield.status).toBe('Regional estimate');
    expect(g.yield.n).toBe(12);
    expect(g.yield.dryOrFailed).toBe(5);
    expect(g.yield.p25).toBe(0);
    expect(rangeValueText(g.yield)).toMatch(/; 5 of 12 recorded dry or failed \(42 %\)\)$/);
    expect(rangeBasisText(g.yield)).toMatch(/Dry or failed holes are counted at 0 m³\/h: 5 of 12 recorded dry or failed \(42 %\)/);
  });
  it('on screen and in every export (the evidence register and the customer guidance)', () => {
    const r = { site: { latitude: SITE.lat, longitude: SITE.lon }, regionalGuidance: g } as unknown as AnalysisResult;
    expect(evidenceRegister(r).find((f) => f.topic === 'Yield (A. Regional guidance)')!.finding).toMatch(/5 of 12 recorded dry or failed \(42 %\)/);
    expect(customerGuidance(r).found.join(' ')).toMatch(/5 of 12 recorded dry or failed \(42 %\), counted at 0 m³\/h/);
  });
});

describe('finding 2 (S): customer-side data never gives a review or verification', () => {
  const forged: Property = {
    ...newProperty(), name: 'TEST forged (synthetic)', locations: [],
    pumpTests: [{ ...emptyPumpTest('pt1'), boreholeName: 'BH-F', boreholeDry: true, recommendation: { rate_m3h: 5, hoursPerDay: null, pumpSetting_m: null, reviewer: 'x', reportReference: 'y', date: '2026-01-01', reviewVerified: true } }],
    completionRecords: [{ id: 'c', locationId: null, boreholeName: '', formReference: 'R', authorisationReference: '', driller: '', drillerLicence: '', dateCompleted: '', totalDepth_m: 50, waterStrikes_m: [], restWaterLevel_m: null, casingDepth_m: null, casingDiameter_mm: null, screens: [], completionYield_m3h: null, yieldMethod: '', outcome: 'not stated', documentVerified: true as false }],
    surveyReports: [{ id: 's', locationId: null, company: '', hydrogeologist: 'x', registrationNo: '', reportReference: '', reportDate: '2026-01-01', targetDepthM: 90, targetFromM: null, targetToM: null, formation: 'not stated', casingLengthM: null, screenLengthM: null, file: null, documentStatus: 'VERIFIED' as 'UNVERIFIED' }],
  };
  it('the reviewer workflow does not exist; a forged flag still gives Indicative', () => {
    expect(REVIEWER_WORKFLOW_AVAILABLE).toBe(false);
    const rec = { ...emptyPumpTest('p'), boreholeName: 'BH', constantRate: null, stepTest: { staticWaterLevel_m: 10, steps: [{ rate_m3h: 2, duration_min: 60, endDrawdown_m: 3 }] }, recommendation: { rate_m3h: 1, hoursPerDay: null, pumpSetting_m: null, reviewer: 'x', reportReference: 'y', date: '2026-01-01', reviewVerified: true } };
    expect(interpretPumpTest(rec).sustainable.status).toBe('Indicative');
  });
  it('browser storage is read through the import sanitiser', () => {
    const p = sanitiseStoredProperty(JSON.parse(JSON.stringify(forged)))!;
    expect(p.pumpTests![0].recommendation!.reviewVerified).toBe(false);
    expect(p.completionRecords![0].documentVerified).toBe(false);
    expect(p.surveyReports![0].documentStatus).toBe('UNVERIFIED');
    expect(sanitiseStoredProperty('not an object')).toBeNull();
  });
  it('the workflow loads a forged IndexedDB record sanitised (no "Professionally assessed")', async () => {
    const store = { kind: 'test', get: vi.fn(async () => JSON.stringify(forged)), set: vi.fn(async () => undefined) };
    render(<SitePhotoWorkflow storage={null} projectStore={store} />);
    await waitFor(() => expect((screen.getByLabelText(/^Property name/) as HTMLInputElement).value).toBe('TEST forged (synthetic)'));
    fireEvent.click(screen.getByText('Pumping tests (1)'));
    const it0 = screen.getByTestId('pump-test-0-interpretation').textContent ?? '';
    expect(it0).not.toMatch(/Professionally assessed/);
    expect(JSON.parse((store.set.mock.calls.at(-1) as unknown as [string])[0]).pumpTests[0].recommendation.reviewVerified).toBe(false);
  });
});

describe('finding 3 (S): the drilling target is the target itself, never the modelled depth', () => {
  const base = { site: { latitude: SITE.lat, longitude: SITE.lon }, recommendedDepth: 300, estimatedYield: 2, probability: 0.5 };
  // siteEvidence as the engine derives it (siteEvidenceFrom); "reviewed" stands for the future reviewer path.
  const fdR = { professionalDrillingTarget: { drillingDepthM: 120, source: 'TEST', reportReference: 'R', date: '2026-01-01', reviewVerified: true } };
  const fdU = { professionalDrillingTarget: { drillingDepthM: 120, fromM: 100, toM: 120, source: 'TEST', reportReference: 'R', date: '2026-01-01', reviewVerified: false } };
  const reviewed = { ...base, fieldData: fdR, siteEvidence: siteEvidenceFrom(fdR as any) } as unknown as AnalysisResult;
  const reported = { ...base, fieldData: fdU, siteEvidence: siteEvidenceFrom(fdU as any) } as unknown as AnalysisResult;
  it('compare cards and sentences (both gates)', () => {
    expect(evidenceGate(reviewed).drillTarget).toBe(true);
    for (const card of [cmpCard, photoCard]) {
      expect(card(reviewed).depth).toBe('120 m');
      expect(card(reported).depth).toBe('100-120 m (Reported drilling target — verification pending)');
    }
    for (const s of [cmpVerdict(reviewed, 'A', 50), photoVerdict(reviewed, 'A', 50), cmpVerdict(reported, 'A', 50)]) expect(s).not.toMatch(/300 m/);
    expect(cmpVerdict(reported, 'A', 50)).toMatch(/verification pending/);
  });
  it('full PDF brief tile, dashboard and borehole column read the target, not recommendedDepth', () => {
    const src = engine('reportGenerator.ts');
    expect(src).not.toMatch(/_briefG\.drillTarget \? `\$\{fmt\(result\.recommendedDepth/);
    expect(src).not.toMatch(/displayDepth\(result\)\.shown \? `\$\{fmt\(result\.recommendedDepth/);
    expect(src).not.toMatch(/displayDepth\(result\)\.shown \? result\.recommendedDepth/);
    expect(src).toMatch(/REPORTED DRILLING TARGET \(VERIFICATION PENDING\)/);
  });
});

describe('finding 4 (S): the pump-test CSV header must match exactly, units included', () => {
  it('seconds, m³/day, hours or a missing column are refused; the exact header imports', () => {
    for (const h of ['phase,time_s,drawdown_m,rate_m3h', 'phase,time_min,drawdown_m,rate_m3d', 'phase,time_h,drawdown_m,rate_m3h', 'phase,time_min,drawdown_ft,rate_m3h', 'phase,time_min,drawdown_m', 'phase,time_min,drawdown_m,rate_ls']) {
      const r = parsePumpTestCsv(`${h}\nconstant,1,1,1`);
      expect(r.errors[0]).toMatch(/must be exactly "phase,time_min,drawdown_m,rate_m3h" \(time in minutes, drawdown in metres, rate in m³\/h\)/);
      expect(r.constant).toBeNull();
    }
    expect(parsePumpTestCsv(`${PUMP_CSV_HEADER}\nconstant,1,1,1`).errors).toEqual([]);
    expect(parsePumpTestCsv(`PHASE,Time_Min,DRAWDOWN_M,rate_m3h\nconstant,1,1,1`).errors).toEqual([]);
  });
});

describe('finding 5 (S): drinking-water suitability needs the full core panel', () => {
  const lab = (over: Record<string, unknown>) => ({ site: { latitude: SITE.lat, longitude: SITE.lon }, waterQuality: { isPotable: true }, fieldData: { labWaterAnalysis: { labName: 'TEST lab', sampleDate: '2026-11-01', ...over } } }) as unknown as AnalysisResult;
  const suit = (r: AnalysisResult) => evidenceRegister(r).find((f) => f.topic === 'Drinking-water suitability')!;
  it('partial results (no microbiology) are not established', () => {
    const f = suit(lab({ pH: 7, tds: 400, fluoride: 0.5, nitrate: 5, arsenic: 0, iron: 0.1, turbidity: 1 }));
    expect(f).toMatchObject({ finding: NOT_ESTABLISHED, status: 'Unknown' });
    expect(f.assumptions).toMatch(/Not tested: coliform bacteria \(microbiology\)/);
  });
  it('the full core panel gives Measured; a failure is a measured finding', () => {
    const full = { pH: 7, tds: 400, fluoride: 0.5, nitrate: 5, arsenic: 0, iron: 0.1, turbidity: 1, coliform: 0 };
    expect(suit(lab(full)).status).toBe('Measured');
    const failed = { ...lab({ pH: 7, tds: 400 }), waterQuality: { isPotable: false } } as unknown as AnalysisResult;
    expect(suit(failed)).toMatchObject({ status: 'Measured', finding: 'Treatment required (laboratory result)' });
  });
});

describe('finding 6 (N): after a survey the drilling depth stays unknown', () => {
  it('a geophysical survey without the target keeps the drilling depth in the unknowns', () => {
    const fd = { ertSurvey: { aquiferDepthM: 60, aquiferThicknessM: 10, surveyDate: '2026-10-01', contractor: 'TEST' } };
    const r = { site: { latitude: SITE.lat, longitude: SITE.lon }, fieldData: fd, siteEvidence: siteEvidenceFrom(fd as any) } as unknown as AnalysisResult;
    expect(evidenceGate(r).depth).toBe(true);
    expect(customerGuidance(r).unknown.join(' ')).toMatch(/The depth to drill at your plot/);
  });
});

describe('finding 7 (N): file size and array caps', () => {
  it('a file over 50 MB is refused; rate changes are capped', () => {
    expect(MAX_PROJECT_FILE_BYTES).toBe(50 * 1024 * 1024);
    const r = importProject('x'.repeat(MAX_PROJECT_FILE_BYTES + 1));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors[0]).toMatch(/larger than 50 MB/);
    const p: Property = { ...newProperty(), locations: [], pumpTests: [{ ...emptyPumpTest('p'), constantRate: { rate_m3h: 1, rateChanges: Array.from({ length: 500 }, (_, i) => ({ t_min: i + 1, rate_m3h: 1 + i })), readings: [], pumpingStopped_min: null, recovery: [], observationDistance_m: null, pumpIntakeDepth_m: null, staticWaterLevel_m: 1 } }] };
    const back = importProject(exportProject(p));
    expect(back.ok && back.property.pumpTests![0].constantRate!.rateChanges.length).toBe(50);
  });
});

describe('finding 8 (N): town-centre (shared) points are left out of the measured records too', () => {
  it('records sharing one point are approximate and not used', () => {
    const records = Array.from({ length: 12 }, () => [SITE.lat, SITE.lon, 0, 0, 0, 0, 0, 0, 25, 40, 0, 0]);
    const g = computeRegionalGuidance(SITE.lat, SITE.lon, { wra: [], gov: { wells: [] }, measured: { records, sources: ['TEST measured'] } });
    expect(g.depthToWater.status).toBe('Unknown');
    expect(g.depthToWater.excluded.join(' ')).toMatch(/12 records left out: location approximate \(geocoded to a town centre\)/);
    expect(g.productiveFormation.status).toBe('Unknown');
  });
});
