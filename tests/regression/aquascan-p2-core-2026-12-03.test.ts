/**
 * AquaScan Pro upgrade, Phase 2 (2026-12-03): pumping-test interpretation, completion record
 * (output C), local-first project file, each location's groundwater evidence, investigation
 * flags and the comparative report. Every reading, record and photo fact here is SYNTHETIC.
 *
 * Hand calculations (checked independently of the engine, formulas from
 * Kruseman & de Ridder 1994, ILRI Publication 47):
 *  - Cooper-Jacob (eq. 3.7): T = 2.30 Q / (4π Δs). With Q = 24 m³/h = 576 m³/day and
 *    T = 100 m²/day, Δs = 2.303 x 576 / (4π x 100) = 1.0556 m per log cycle;
 *    t0 = r² S / (2.25 T) = 50² x 1e-4 / (2.25 x 100) day = 1.111e-3 day = 1.60 min.
 *  - Theis recovery (eq. 3.10): s' = (2.30 Q / 4π T) log10(t / t'): the same Δs' = 1.0556 m per
 *    log cycle of t/t' for T = 100 m²/day.
 *  - Step test (Jacob 1947; Bierschenk 1963; K&dR section 14.1): s = BQ + CQ² with B = 0.5,
 *    C = 0.01 gives s/Q = 0.55, 0.60, 0.65, 0.70 at Q = 5, 10, 15, 20 m³/h; well-loss share at
 *    20 m³/h = CQ²/(BQ+CQ²) = 4/14 = 0.2857.
 */
import { describe, it, expect } from 'vitest';
import { theisDrawdown, cooperJacobT } from '@/external/borehole-ai-engine/src/pumpTestTimeSeries';
import { interpretPumpTest, analyzeSteps, parsePumpTestCsv, permitDuration, importRecommendation, emptyPumpTest, INSUFFICIENT_FOR_PERMIT, type PumpTestRecord } from '@/external/borehole-ai-engine/src/pumpTestInterpretation';
import { normaliseCompletionRecord, parseCompletionCsv, validateCompletionRecord, completionRows, completionForFieldData, COMPLETION_STATUS_LABEL } from '@/external/borehole-ai-engine/src/completionRecord';
import { threeDepths, evidenceRegister, NOT_YET_SUPPLIED } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { exportProject, importProject, encryptProject, decryptProject, isEncryptedProject } from '@/external/borehole-ai-engine/src/projectFile';
import { summariseGuidance, currentEvidence, investigationFlag, sharedRecordNotes, evidenceRows, lookupLocationEvidence } from '@/external/borehole-ai-engine/src/locationEvidence';
import { buildProjectReport, buildPumpTestReport, reportCsv, reportJson, DRILL_TARGET_B } from '@/external/borehole-ai-engine/src/projectReport';
import { reportLines, sitePhotoPdf, sitePhotoXlsx } from '@/external/borehole-ai-engine/src/sitePhotoReport';
import { addLocation, addPhoto, assess, comparison, newProperty, updateLocation, type Property } from '@/external/borehole-ai-engine/src/siteProperty';
import { emptyChecklist, CONTAMINATION_KINDS, CONTAMINATION_HAZARD, type Checklist } from '@/external/borehole-ai-engine/src/siteConstraints';
import { measurePixels, readExif } from '@/external/borehole-ai-engine/src/sitePhotoChecks';
import type { RegionalGuidance, RegionalRange } from '@/external/borehole-ai-engine/src/regionalGuidance';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';
import { sharpImage, jpegWithExif } from './aquascan-site-photo-fixtures';
import ExcelJS from 'exceljs';

const NOW = new Date('2026-12-03T10:00:00Z');
const Qh = 24, Qd = Qh * 24, T = 100, S = 1e-4, R = 50;
const times = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => Math.round(from * (to / from) ** (i / (n - 1)) * 1000) / 1000);
/** Theis readings for an observation well, and Theis-superposition recovery (exact model data). */
function theisTest(pumpMin: number, recMin: number): PumpTestRecord {
  const readings = times(1, pumpMin, 40).map((t) => ({ t_min: t, s_m: Math.round(theisDrawdown(Qd, T, S, R, t) * 10000) / 10000 }));
  const recovery = recMin ? times(1, recMin, 30).map((tp) => ({ tPrime_min: tp, sResidual_m: Math.round((theisDrawdown(Qd, T, S, R, pumpMin + tp) - theisDrawdown(Qd, T, S, R, tp)) * 10000) / 10000 })) : [];
  return { ...emptyPumpTest('t1', 'loc-A'), boreholeName: 'BH-TEST (synthetic)', testDate: '2026-08-14', contractor: 'TEST', constantRate: { rate_m3h: Qh, rateChanges: [], readings, pumpingStopped_min: pumpMin, recovery, observationDistance_m: R, pumpIntakeDepth_m: null, staticWaterLevel_m: 12 }, equipment: { pumpCapacity_m3h: 40, flowMeasurement: 'flow meter', levelMeasurement: 'pressure logger' } };
}

describe('pumping test: worked examples against hand calculations', () => {
  const it24 = interpretPumpTest(theisTest(1440, 1200));
  it('Cooper-Jacob: slope 1.0556 m per log cycle and T = 100 m²/day (hand calculation), S near 1e-4', () => {
    const handSlope = (2.303 * Qd) / (4 * Math.PI * T);
    expect(handSlope).toBeCloseTo(1.0556, 3);
    expect(cooperJacobT(Qd, handSlope)).toBeCloseTo(100, 1);
    const cj = it24.constant!.cooperJacob!;
    expect(cj.usable).toBe(true);
    expect(cj.slopePerLogCycle_m).toBeGreaterThan(handSlope * 0.98);
    expect(cj.slopePerLogCycle_m).toBeLessThan(handSlope * 1.02);
    expect(Math.abs(cj.T_m2d - T) / T).toBeLessThan(0.03);
    expect(Math.abs((cj.S as number) - S) / S).toBeLessThan(0.15);
    const hand = /= ([\d.]+) m²\/day$/.exec(it24.rows.find((r) => r[0] === 'Cooper-Jacob: hand check')![1]);
    expect(Math.abs(Number(hand![1]) - T) / T).toBeLessThan(0.03);
  });
  it('Theis recovery: T within 5 % of 100 m²/day; recovery % from the readings', () => {
    const rec = it24.constant!.recovery!;
    expect(rec.usable).toBe(true);
    expect(Math.abs(rec.T_m2d - T) / T).toBeLessThan(0.05);
    const ts = theisTest(1440, 1200).constantRate!;
    const endS = ts.readings[ts.readings.length - 1].s_m, last = ts.recovery[ts.recovery.length - 1].sResidual_m;
    expect(it24.recoveryPercent).toBeCloseTo(((endS - last) / endS) * 100, 6);
  });
  it('24 h pumping and 20 h recovery meet the WRA rule; the statuses are stated', () => {
    expect(it24.permit.sufficient).toBe(true);
    expect(it24.permit.statement).toMatch(/Legal Notice 58 of 2025/);
    const txt = it24.rows.map((r) => r.join(' | ')).join('\n');
    expect(txt).toMatch(/\[Measured\] Static water level 12 m/);
    expect(txt).toMatch(/Cooper-Jacob straight line: T \| [\d.]+ m²\/day \| \[Indicative\]/);
    expect(txt).toMatch(/Test month: August 2026/);
    expect(txt).toMatch(/Seasonal uncertainty/);
  });
  it('a short test is flagged INSUFFICIENT FOR PERMIT PURPOSES (pumping and recovery)', () => {
    const s = interpretPumpTest(theisTest(360, 120));
    expect(s.permit.sufficient).toBe(false);
    expect(s.permit.statement).toMatch(/^INSUFFICIENT FOR PERMIT PURPOSES: pumping lasted 6 h \(at least 24 h needed\); recovery was read for 2 h \(at least 20 h needed\)/);
    expect(s.rows.find((r) => r[0] === 'Test duration (WRA rule)')![1]).toBe(INSUFFICIENT_FOR_PERMIT);
    const noRec = permitDuration(theisTest(1500, 0).constantRate);
    expect(noRec.sufficient).toBe(false);
    expect(noRec.statement).toMatch(/no recovery readings/);
  });
});

describe('step-drawdown test (Jacob 1947 well-loss fit)', () => {
  const steps = [5, 10, 15, 20].map((q) => ({ rate_m3h: q, duration_min: 100, endDrawdown_m: 0.5 * q + 0.01 * q * q }));
  it('recovers B = 0.5 and C = 0.01 exactly; specific capacity per step; well-loss share 0.2857 at 20 m³/h', () => {
    const a = analyzeSteps({ staticWaterLevel_m: 10, steps });
    expect(a.fit!.valid).toBe(true);
    expect(a.fit!.B).toBeCloseTo(0.5, 9);
    expect(a.fit!.C).toBeCloseTo(0.01, 9);
    expect(a.fit!.wellLossShare[3]).toBeCloseTo(4 / 14, 9);
    expect(a.steps[0].specificCapacity).toBeCloseTo(5 / 2.75, 9);
  });
  it('unequal steps are not interpreted; fewer than 3 steps give no fit', () => {
    const u = analyzeSteps({ staticWaterLevel_m: 10, steps: steps.map((s, i) => ({ ...s, duration_min: 60 + 30 * i })) });
    expect(u.fit!.valid).toBe(false);
    expect(u.fit!.note).toMatch(/unequal length/);
    expect(analyzeSteps({ staticWaterLevel_m: 10, steps: steps.slice(0, 2) }).fit).toBeNull();
  });
});

describe('dry and low-yield boreholes; sustainable yield status', () => {
  it('dry: recorded, no figures, no pump; dry plus readings is refused', () => {
    const d = interpretPumpTest({ ...emptyPumpTest('d', null), boreholeName: 'BH-DRY', boreholeDry: true });
    expect(d.outcome).toBe('dry');
    expect(d.sustainable.value).toBe('None: borehole recorded dry');
    expect(d.rows.map((r) => r.join(' ')).join(' ')).toMatch(/Do not install a pump/);
    expect(d.constant).toBeNull();
    const bad = interpretPumpTest({ ...theisTest(1440, 1200), boreholeDry: true });
    expect(bad.outcome).toBe('invalid');
    expect(bad.errors[0]).toMatch(/recorded dry, but test readings were entered/);
  });
  it('low yield: drawdown reaches the pump intake → flagged; tested rate is not a yield', () => {
    const readings = [1, 2, 5, 10, 20, 40, 60, 120, 240, 480, 960, 1440].map((t, i) => ({ t_min: t, s_m: Math.round((2 + 0.7 * i) * 100) / 100 }));
    const rec: PumpTestRecord = { ...emptyPumpTest('lo', null), boreholeName: 'BH-LOW', testDate: '2026-02-10', constantRate: { rate_m3h: 0.3, rateChanges: [], readings, pumpingStopped_min: 1440, recovery: [], observationDistance_m: null, pumpIntakeDepth_m: 40, staticWaterLevel_m: 30 } };
    const it = interpretPumpTest(rec);
    const used = it.rows.find((r) => r[0] === 'Available drawdown used')!;
    expect(it.availableDrawdownUsedPct!).toBeGreaterThanOrEqual(90);
    expect(used[2]).toMatch(/could barely sustain this rate/);
    expect(it.rows.find((r) => r[0] === 'Constant-rate test')![2]).toMatch(/not a sustainable yield/);
    expect(it.sustainable.status).toBe('Unknown');
    expect(it.permit.sufficient).toBe(false);
  });
  it('sustainable yield: Unknown without a review; Indicative when entered; the customer cannot verify it', () => {
    const base = theisTest(1440, 1200);
    expect(interpretPumpTest(base).sustainable).toMatchObject({ status: 'Unknown', value: 'Not determined' });
    const entered = importRecommendation({ rate_m3h: 6, hoursPerDay: 16, pumpSetting_m: 60, reviewer: 'TEST reviewer', reportReference: 'TEST-1', date: '2026-09-01', reviewVerified: true });
    expect(entered.reviewVerified).toBe(false);
    const ind = interpretPumpTest({ ...base, recommendation: entered });
    expect(ind.sustainable.status).toBe('Indicative');
    expect(ind.sustainable.basis).toMatch(/NOT verified/);
    // Review finding 2 (2026-12-03): until the reviewer workflow exists, even a forged flag (browser storage) stays Indicative.
    expect(interpretPumpTest({ ...base, recommendation: { ...entered, reviewVerified: true } }).sustainable.status).toBe('Indicative');
    expect(interpretPumpTest({ ...base, recommendation: { ...entered, rate_m3h: 30 } }).sustainable.basis).toMatch(/above the tested rate/);
  });
  it('equipment limits: pump at capacity, bucket measurement', () => {
    const r = interpretPumpTest({ ...theisTest(1440, 1200), equipment: { pumpCapacity_m3h: 24, flowMeasurement: 'bucket and stopwatch', levelMeasurement: 'dip meter' } });
    expect(r.equipment.join(' ')).toMatch(/limited by the pump/);
    expect(r.equipment.join(' ')).toMatch(/bucket and stopwatch/);
  });
});

describe('CSV import', () => {
  it('steps, constant rate, stop and recovery; nothing converted', () => {
    const csv = ['phase,time_min,drawdown_m,rate_m3h', 'step,30,1.2,5', 'step,60,1.4,5', 'step,90,3.1,10', 'step,120,3.3,10', 'step,150,5.4,15', 'step,180,5.6,15',
      'constant,1,0.5,8', 'constant,10,1.1,8', 'constant,100,1.8,8', 'stop,1440,,', 'recovery,1,1.5,', 'recovery,10,0.9,', 'recovery,100,0.3,'].join('\n');
    const r = parsePumpTestCsv(csv);
    expect(r.errors).toEqual([]);
    expect(r.steps).toEqual([{ rate_m3h: 5, duration_min: 60, endDrawdown_m: 1.4 }, { rate_m3h: 10, duration_min: 60, endDrawdown_m: 3.3 }, { rate_m3h: 15, duration_min: 60, endDrawdown_m: 5.6 }]);
    expect(r.constant!.readings).toHaveLength(3);
    expect(r.pumpingStopped_min).toBe(1440);
    expect(r.recovery).toHaveLength(3);
  });
  it('refuses other units and orphan recovery', () => {
    expect(parsePumpTestCsv('phase,time_hours,drawdown_m,rate_m3h\nconstant,1,1,1').errors[0]).toMatch(/names other units/);
    expect(parsePumpTestCsv('phase,time_min,drawdown_m,rate_m3h\nrecovery,1,1,').errors.join(' ')).toMatch(/without the constant-rate readings/);
    expect(parsePumpTestCsv('time,drawdown\n1,2').errors[0]).toMatch(/must be exactly "phase,time_min,drawdown_m,rate_m3h"/);
  });
});

describe('completion record (output C): Measured, document not verified', () => {
  const csv = 'field,value\nboreholeName,BH-A (synthetic)\nformReference,WRA-008A-TEST-1\ndriller,TEST Drillers\ndateCompleted,2026-10-01\ntotalDepth_m,84\nwaterStrikes_m,42;61\nrestWaterLevel_m,18.5\nscreen,60-78\noutcome,productive\ndocumentVerified,true';
  const { record } = parseCompletionCsv(csv, 'cr1');
  it('imports, validates and never marks the document verified', () => {
    expect(record.totalDepth_m).toBe(84);
    expect(record.waterStrikes_m).toEqual([42, 61]);
    expect(record.screens).toEqual([{ from_m: 60, to_m: 78 }]);
    expect(record.documentVerified).toBe(false);
    expect(validateCompletionRecord(record)).toEqual([]);
    expect(completionRows(record).every((r) => r[2].startsWith(`[${COMPLETION_STATUS_LABEL}]`))).toBe(true);
    expect(validateCompletionRecord({ ...record, waterStrikes_m: [90] })[0]).toMatch(/outside the drilled depth/);
    expect(validateCompletionRecord({ ...record, outcome: 'dry' }).join(' ')).toMatch(/says dry but lists water strikes/);
  });
  it('feeds slot C of the three depths; B stays Not yet supplied', () => {
    const r = { site: { latitude: -1.2, longitude: 36.8 }, fieldData: { completionRecord: completionForFieldData(record) } } as unknown as AnalysisResult;
    const t = threeDepths(r);
    const drill = t.find((x) => x.quantity === 'Drilling depth')!;
    expect(drill.slots[2]).toMatchObject({ status: 'Measured', value: '84 m (drilled)' });
    expect(drill.slots[2].basis).toMatch(/Measured, document not verified/);
    expect(drill.slots[1].value).toBe(NOT_YET_SUPPLIED);
    expect(t.find((x) => x.quantity === 'Depth to productive formation')!.slots[2].value).toBe('42 m, 61 m (water strikes)');
    expect(t.find((x) => x.quantity === 'Depth to water')!.slots[2].value).toBe('18.5 m (rest water level on completion)');
    expect(evidenceRegister(r).some((f) => f.slot === 'C' && /document not verified/.test(f.source))).toBe(true);
    const none = threeDepths({ site: { latitude: -1.2, longitude: 36.8 } } as unknown as AnalysisResult);
    expect(none.find((x) => x.quantity === 'Drilling depth')!.slots[2].value).toBe(NOT_YET_SUPPLIED);
  });
});

/* ───────────────────────── locations, evidence, comparison ───────────────────────── */

const SITE = { latitude: -1.2921, longitude: 36.8219 }; // Nairobi area (synthetic property)
const good = (over: Partial<Checklist> = {}): Checklist => ({ ...emptyChecklist(), powerLines: { value: 'none' }, structures: { value: 'none' }, contaminationNoneSeen: true, slope: { value: 'flat' }, flooding: { value: 'none' }, access: { value: 'truck-to-spot' }, existingWells: { value: 'none' }, ...over });
const photo = (seed: number, gps: { latitude: number; longitude: number }) => ({ facts: { fileName: `syn-${seed}.jpg`, type: 'image/jpeg', bytes: 2_000_000, width: 4000, height: 3000, metrics: measurePixels(sharpImage(600, 450, seed)), exif: readExif(jpegWithExif({ lat: gps.latitude + seed * 1e-6, lon: gps.longitude, date: '2026:11:30 10:00:00' })) }, dataUrl: null });
const range = (q: RegionalRange['quantity'], label: string, unit: 'm' | 'm³/h', v: [number, number, number] | null, n: number, radius: number | null): RegionalRange => ({ quantity: q, label, unit, status: v ? 'Regional estimate' : 'Unknown', n, radiusKm: radius, p25: v?.[0] ?? null, median: v?.[1] ?? null, p75: v?.[2] ?? null, min: v?.[0] ?? null, max: v?.[2] ?? null, nWithinMaxRadius: n, sources: ['TEST records'], recordDates: 'not stated', method: 'TEST', excluded: [], limitations: [] });
function guidance(lat: number, lon: number, strong: boolean): RegionalGuidance {
  return {
    version: 'TEST', lat, lon,
    depthToWater: range('depthToWater', 'Depth to water (rest water level)', 'm', strong ? [20, 30, 45] : null, strong ? 14 : 3, strong ? 10 : null),
    drillingDepth: range('drillingDepth', 'Drilling depth (drilled depth of completed boreholes)', 'm', strong ? [80, 110, 150] : null, strong ? 40 : 2, strong ? 10 : null),
    productiveFormation: range('productiveFormation', 'Depth to productive formation (first water strike)', 'm', null, 4, null),
    yield: range('yield', 'Yield (recorded borehole yields)', 'm³/h', strong ? [2, 4, 7] : null, strong ? 25 : 1, strong ? 25 : null),
    outcomes: strong ? { radiusKm: 25, n: 25, successOrModerate: 20, failed: 5, notRecorded: 0 } : null, bgs: null,
    availability: strong ? { status: 'Regional estimate', statement: 'Boreholes have been drilled and recorded within 25 km of this site (TEST).', nextInvestigation: 'Survey (TEST).' } : { status: 'Unknown', statement: 'Groundwater availability undetermined: too few records (TEST).', nextInvestigation: 'Survey (TEST).' },
    unavailableSources: [],
  };
}
function twoLocations(): Property {
  let p: Property = addLocation(addLocation({ ...newProperty(), name: 'TEST shamba (synthetic)', county: 'Nairobi', gps: SITE, coordsConfirmedAt: NOW.toISOString() }, NOW), NOW);
  const [A, B] = p.locations;
  const gA = { latitude: SITE.latitude, longitude: SITE.longitude }, gB = { latitude: SITE.latitude + 0.0008, longitude: SITE.longitude + 0.0005 };
  for (const s of [1, 2, 3]) { const r = addPhoto(p, A.id, photo(s, gA), NOW); if (!r.ok) throw new Error(r.reason); p = r.property; }
  for (const s of [4, 5]) { const r = addPhoto(p, B.id, photo(s, gB), NOW); if (!r.ok) throw new Error(r.reason); p = r.property; }
  p = updateLocation(p, A.id, { gps: gA, checklist: good({ contaminationNoneSeen: false, contamination: [{ kind: 'livestock-pen', distanceM: 15 }] }), evidence: summariseGuidance(guidance(gA.latitude, gA.longitude, true), gA, NOW) }, NOW);
  p = updateLocation(p, B.id, { gps: gB, checklist: good(), evidence: summariseGuidance(guidance(gB.latitude, gB.longitude, false), gB, NOW) }, NOW);
  return p;
}

describe('each location: its own observations and its own evidence; flags; no water ranking', () => {
  const p = twoLocations();
  const [A, B] = p.locations;
  it('observations stay separate: A has the livestock pen (hazard explained), B has none', () => {
    const a = assess(p, A).assessment, b = assess(p, B).assessment;
    expect(a.findings.map((f) => f.id)).toEqual(['contamination-livestock-pen']);
    expect(a.findings[0].explanation).toContain(CONTAMINATION_HAZARD['livestock-pen']);
    expect(b.findings).toEqual([]);
    expect(B.photos.map((x) => x.facts.fileName)).toEqual(['syn-4.jpg', 'syn-5.jpg']);
    for (const k of CONTAMINATION_KINDS) expect(CONTAMINATION_HAZARD[k.key]).toMatch(/\w+/);
  });
  it('evidence is per location and only for its own coordinates (stale when they move)', () => {
    expect(currentEvidence(A.gps, A.evidence)!.availabilityStatus).toBe('Regional estimate');
    expect(currentEvidence(B.gps, B.evidence)!.availabilityStatus).toBe('Unknown');
    expect(currentEvidence({ latitude: B.gps!.latitude + 0.01, longitude: B.gps!.longitude }, B.evidence)).toBeNull();
    expect(evidenceRows(null, null)[0][2]).toMatch(/no coordinates of its own/);
  });
  it('the record lookup failing is reported as undetermined, never as "no records"', async () => {
    const ev = await lookupLocationEvidence(SITE, NOW, async () => { throw new Error('offline'); });
    expect(ev.checked).toBe(false);
    expect(ev.availability).toMatch(/^Groundwater availability undetermined: the borehole-record check could not run/);
  });
  it('flags: A (contamination) and B (records undetermined) need investigation; a clean, checked location is a survey candidate', () => {
    const fa = investigationFlag(assess(p, A).assessment, A.gps, currentEvidence(A.gps, A.evidence));
    const fb = investigationFlag(assess(p, B).assessment, B.gps, currentEvidence(B.gps, B.evidence));
    expect(fa.level).toBe('INVESTIGATE BEFORE CHOOSING');
    expect(fa.reasons.join(' ')).toMatch(/Livestock pen or kraal nearby: the separation and protection must be checked/);
    expect(fb.level).toBe('INVESTIGATE BEFORE CHOOSING');
    expect(fb.reasons.join(' ')).toMatch(/Groundwater availability undetermined/);
    const fc = investigationFlag(assess(p, B).assessment, B.gps, summariseGuidance(guidance(0, 0, true), B.gps!, NOW));
    expect(fc.level).toBe('SURVEY CANDIDATE');
    expect(fc.reasons[0]).toMatch(/A hydrogeological survey is still required before drilling/);
  });
  it('locations inside the record radius are said to be indistinguishable by the records', () => {
    const strongB = summariseGuidance(guidance(0, 0, true), B.gps!, NOW);
    const notes = sharedRecordNotes([{ label: 'Location A', gps: A.gps, ev: A.evidence! }, { label: 'Location B', gps: B.gps, ev: strongB }]);
    expect(notes[0]).toMatch(/^Location A and Location B are \d+ m apart, well inside the 25 km record search: the borehole records cannot tell them apart/);
  });
  it('the comparative report: observable ranking unchanged by evidence; never "has water"; B target not supplied', () => {
    const before = comparison(p).order.map((x) => x.label);
    const r = buildProjectReport(p, NOW);
    expect(r.comparison.rows.map((x) => x[1])).toEqual(before);
    expect(before).toEqual(['Location B', 'Location A']);
    const text = [...reportLines(r), ...r.comparison.rows.map((x) => x.join(' | '))].join('\n');
    expect(text).toMatch(/No location is ranked by groundwater/);
    expect(text).toContain(DRILL_TARGET_B);
    expect(text).toMatch(/Report tier: Preliminary/);
    expect(text).toMatch(/\[Regional estimate\] 80-150 m \(median 110 m; 40 records within 10 km\)/);
    for (const bad of [/\bhas water\b/i, /\bwater (is )?(present|found|confirmed)\b/i, /\bbetter for water\b/i, /\bsuitable for (water|drilling)\b/i, /\bguarantee[sd]?\b(?! for this plot)/i, /\b\d{1,3}\s*%\s*(chance|probability)/i]) expect(text).not.toMatch(bad);
    // Each location's section carries only its own evidence and photos.
    const sA = r.sections.find((s) => s.title.startsWith('Location A'))!, sB = r.sections.find((s) => s.title.startsWith('Location B'))!;
    expect(sA.rows.map((x) => x.join(' ')).join(' ')).toMatch(/Regional estimate/);
    expect(sB.rows.map((x) => x.join(' ')).join(' ')).not.toMatch(/80-150 m/);
    expect(sB.photos.map((x) => x.caption).join(' ')).not.toMatch(/syn-1|syn-2|syn-3/);
  });
  it('downloads: PDF, Excel, CSV and JSON carry the same content', async () => {
    const q: Property = { ...p, pumpTests: [{ ...theisTest(360, 120), locationId: p.locations[0].id }], completionRecords: [normaliseCompletionRecord({ boreholeName: 'BH-A', formReference: 'WRA-008A-TEST', totalDepth_m: 84, locationId: p.locations[0].id }, 'cr')] };
    const r = buildProjectReport(q, NOW);
    expect(r.sections.map((s) => s.title)).toEqual(expect.arrayContaining([expect.stringMatching(/^Pumping test: BH-TEST/), expect.stringMatching(/^Completion record: BH-A \(Location A\)/)]));
    const pdf = sitePhotoPdf(r);
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe('%PDF-');
    const csv = reportCsv(r);
    expect(csv).toMatch(/INSUFFICIENT FOR PERMIT PURPOSES/);
    expect(csv).toMatch(/Measured, document not verified/);
    expect(JSON.parse(reportJson(r)).sections.length).toBe(r.sections.length);
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load((await sitePhotoXlsx(r)) as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Comparison', 'Location A', 'Location B', 'Test BH-TEST (synthetic)', 'Record BH-A']);
    const pt = buildPumpTestReport(q, NOW);
    expect(pt.comparison.rows[0]).toEqual(expect.arrayContaining(['BH-TEST (synthetic)', 'Location A', INSUFFICIENT_FOR_PERMIT]));
  });
});

describe('project file: export, import (nothing trusted), encryption', () => {
  const p: Property = { ...twoLocations(), pumpTests: [{ ...theisTest(1440, 1200), recommendation: { ...importRecommendation({ rate_m3h: 6, hoursPerDay: null, pumpSetting_m: null, reviewer: 'x', reportReference: 'y', date: 'z' }), reviewVerified: true } }], completionRecords: [{ ...normaliseCompletionRecord({ formReference: 'R', totalDepth_m: 50 }, 'c'), documentVerified: true as false }] };
  it('round trip keeps photos, checklist and tests; drops evidence; recomputes photo checks; clears verification', () => {
    const tampered = JSON.parse(exportProject(p, NOW));
    tampered.property.locations[0].photos[0].checks = [{ id: 'blur', label: 'x', measured: 'x', threshold: 'x', status: 'ok' }];
    const r = importProject(JSON.stringify(tampered));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.property.locations.map((l) => l.photos.length)).toEqual([3, 2]);
    expect(r.property.locations[0].photos[0].checks.length).toBeGreaterThan(1);
    expect(r.property.locations.every((l) => l.evidence === null)).toBe(true);
    expect(r.property.locations[0].checklist.contamination[0].kind).toBe('livestock-pen');
    expect(r.property.pumpTests![0].recommendation!.reviewVerified).toBe(false);
    expect(r.property.completionRecords![0].documentVerified).toBe(false);
    expect(r.property.pumpTests![0].constantRate!.readings).toHaveLength(40);
  });
  it('refuses non-project files and a fifth photo', () => {
    expect(importProject('{"a":1}').ok).toBe(false);
    expect(importProject('not json').ok).toBe(false);
    const five = JSON.parse(exportProject(p, NOW));
    five.property.locations[0].photos = [...five.property.locations[0].photos, ...five.property.locations[1].photos];
    const r = importProject(JSON.stringify(five));
    expect(r.ok && r.property.locations[0].photos.length).toBe(4);
  });
  it('AES-GCM with a PBKDF2 key: round trip; a wrong passphrase or a changed byte fails', async () => {
    const json = exportProject(p, NOW);
    const enc = await encryptProject(json, 'correct horse battery', 100_000);
    expect(isEncryptedProject(enc)).toBe(true);
    expect(enc).not.toContain('TEST shamba');
    expect(await decryptProject(enc, 'correct horse battery')).toBe(json);
    await expect(decryptProject(enc, 'wrong passphrase!!')).rejects.toThrow(/Wrong passphrase/);
    const o = JSON.parse(enc); o.data = (o.data[0] === 'A' ? 'B' : 'A') + o.data.slice(1);
    await expect(decryptProject(JSON.stringify(o), 'correct horse battery')).rejects.toThrow(/Wrong passphrase, or the file has been changed/);
    await expect(encryptProject(json, 'short')).rejects.toThrow(/at least 10 characters/);
    expect(importProject(enc)).toMatchObject({ ok: false });
  });
});
