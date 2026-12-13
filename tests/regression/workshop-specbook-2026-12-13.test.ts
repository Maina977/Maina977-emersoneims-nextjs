/**
 * Spec book, job records and hydraulic calculators (2026-12-13, engineer's review).
 * Expected values worked by hand:
 *  - Cylinder 100 mm bore, 56 mm rod, 200 bar: bore area = π·10²/4 = 78.540 cm²; rod area = π·5.6²/4 = 24.630 cm²;
 *    annulus = 53.909 cm²; push = 200·78.540/100 = 157.08 kN (16.02 t); pull = 200·53.909/100 = 107.82 kN (10.99 t);
 *    ratio = 78.540/53.909 = 1.457.
 *  - 100 L/min on that cylinder: extend = 100/(6·78.540) = 0.212 m/s; retract = 100/(6·53.909) = 0.309 m/s;
 *    stroke 1000 mm -> 4.71 s and 3.23 s.
 *  - Pump 45 cc/rev at 2000 rpm: 90 L/min; measured 76.5 L/min -> 85 %; at 250 bar: 250·76.5/600 = 31.875 kW;
 *    at 85 % overall: 37.5 kW.
 *  - Motor 100 cc/rev, 100 bar: 100·100/(20π) = 159.15 N·m; 50 L/min -> 500 rpm; 159.15·500·2π/60000 = 8.333 kW.
 */
import { describe, expect, it } from 'vitest';
import { cylinderForces, cylinderSpeed, pumpCheck, motorCheck } from '@/lib/workshop-manual/calc';
import { cleanBook, cleanJobs, judge, jobText, jobsCsv, measureKey, mergeBooks, modelKey, num, remember, type JobRecord } from '@/lib/workshop-manual/specbook';
import { ALL_PROCEDURES as PROCEDURES } from '@/lib/workshop-manual';

describe('hydraulic calculators (hand-checked)', () => {
  it('cylinder forces', () => {
    const f = cylinderForces(100, 56, 200);
    expect(f.boreAreaCm2).toBeCloseTo(78.54, 2);
    expect(f.annulusCm2).toBeCloseTo(53.909, 2);
    expect(f.pushKn).toBeCloseTo(157.08, 1);
    expect(f.pullKn).toBeCloseTo(107.82, 1);
    expect(f.pushT).toBeCloseTo(16.02, 1);
    expect(f.pullT).toBeCloseTo(10.99, 1);
    expect(f.ratio).toBeCloseTo(1.457, 2);
  });
  it('cylinder speed and stroke time', () => {
    const v = cylinderSpeed(100, 56, 100, 1000);
    expect(v.extendMs).toBeCloseTo(0.212, 3);
    expect(v.retractMs).toBeCloseTo(0.309, 3);
    expect(v.extendS).toBeCloseTo(4.71, 1);
    expect(v.retractS).toBeCloseTo(3.23, 1);
  });
  it('pump flow, efficiency and power', () => {
    const p = pumpCheck(45, 2000, 76.5, 250, 85);
    expect(p.theoreticalLmin).toBe(90);
    expect(p.volEffPct).toBe(85);
    expect(p.hydKw).toBeCloseTo(31.875, 3);
    expect(p.shaftKw).toBeCloseTo(37.5, 2);
    expect(pumpCheck(45, 2000).hydKw).toBeUndefined();
  });
  it('motor torque, speed and power', () => {
    const m = motorCheck(100, 100, 50);
    expect(m.torqueNm).toBeCloseTo(159.15, 2);
    expect(m.rpm).toBe(500);
    expect(m.kw).toBeCloseTo(8.333, 2);
    expect(motorCheck(100, 100, undefined, 90).torqueNm).toBeCloseTo(143.24, 1);
  });
  it('rejects impossible input', () => {
    expect(() => cylinderForces(50, 60, 100)).toThrow();
    expect(() => pumpCheck(0, 2000)).toThrow();
    expect(() => motorCheck(100, -5)).toThrow();
  });
  it('the hydraulic procedures carry the calculators', () => {
    expect(PROCEDURES.find((p) => p.id === 'hydraulic-cylinder')?.calcs).toContain('hyd-cylinder');
    expect(PROCEDURES.find((p) => p.id === 'hydraulic-pump-relief')?.calcs).toEqual(expect.arrayContaining(['hyd-pump', 'hyd-motor']));
  });
});

describe('spec book', () => {
  it('judges against min, max or both', () => {
    expect(judge(1.2, 1.0, 1.5)).toEqual({ verdict: 'pass', margin: 0.2 });
    expect(judge(1.6, 1.0, 1.5)).toEqual({ verdict: 'fail', margin: -0.1 });
    expect(judge(2.9, 3.0)).toEqual({ verdict: 'fail', margin: -0.1 });
    expect(judge(0.25, undefined, 0.3).verdict).toBe('pass');
    expect(judge(1.5, 1.0, 1.5).verdict).toBe('pass'); // on the limit passes
    expect(judge(1.2, 1.5, 1.0).verdict).toBe('pass'); // limits typed the wrong way round
    expect(judge(undefined, 1, 2).verdict).toBe('no reading');
    expect(judge(3).verdict).toBe('no limit');
  });
  it('reads technician numbers, including a decimal comma', () => {
    expect(num('0,35')).toBe(0.35);
    expect(num(' 12 ')).toBe(12);
    expect(num('')).toBeUndefined();
    expect(num('12mm')).toBeUndefined();
  });
  it('keys a machine by make and model, ignoring case and punctuation', () => {
    expect(modelKey('CAT', '950-H')).toBe(modelKey('cat', '950 h'));
    expect(modelKey('CAT', '')).toBe('');
    expect(measureKey('clutch-pack-overhaul', 'Pack clearance (piston stroke)')).toBe('clutch-pack-overhaul::pack clearance piston stroke');
  });
  it('remembers, updates and removes a figure', () => {
    const k = modelKey('CAT', '950H'); const m = measureKey('p', 'Disc thickness');
    let b = remember({}, k, m, { min: 2.6, unit: 'mm' }, '2026-12-13T20:00:00Z');
    expect(b[k][m]).toEqual({ min: 2.6, unit: 'mm', savedAt: '2026-12-13T20:00:00Z' });
    b = remember(b, k, m, { min: 2.7, unit: 'mm' }, '2026-12-13T21:00:00Z');
    expect(b[k][m].min).toBe(2.7);
    b = remember(b, k, m, {});
    expect(b[k]).toBeUndefined();
    expect(remember({}, '', m, { min: 1 })).toEqual({});
  });
  it('merges two books, the newer figure winning', () => {
    const a = { 'cat|950h': { x: { min: 1, savedAt: '2026-12-01' } } };
    const b = { 'cat|950h': { x: { min: 2, savedAt: '2026-12-05' }, y: { max: 3, savedAt: '2026-12-02' } } };
    const m = mergeBooks(a, b);
    expect(m['cat|950h'].x.min).toBe(2);
    expect(m['cat|950h'].y.max).toBe(3);
    expect(mergeBooks(b, a)['cat|950h'].x.min).toBe(2);
  });
  it('drops malformed imports', () => {
    const c = cleanBook({ 'cat|950h': { ok: { min: 1, savedAt: 'x' }, bad: { min: 'one' }, empty: { unit: 'mm' } }, junk: 5 });
    expect(Object.keys(c['cat|950h'])).toEqual(['ok']);
    expect(cleanBook('nonsense')).toEqual({});
    expect(cleanJobs([{ id: 'a', lines: [{ what: 'w', reading: 5, max: 4 }] }, { nope: 1 }])).toHaveLength(1);
    expect(cleanJobs([{ id: 'a', lines: [{ what: 'w', reading: 5, max: 4, verdict: 'pass' }] }])[0].lines[0].verdict).toBe('fail'); // verdict recomputed, never trusted
  });
});

describe('job records', () => {
  const job: JobRecord = {
    id: 'j1', savedAt: '2026-12-13T21:00:00.000Z',
    machine: { make: 'CAT', model: '950H', serial: 'ABC123', hours: '12000' },
    procedureId: 'clutch-pack-overhaul', procedureTitle: 'Wet multi-plate clutch pack overhaul',
    lines: [
      { what: 'Pack clearance', min: 1.5, max: 2.5, unit: 'mm', reading: 3.1, verdict: 'fail' },
      { what: 'Disc thickness', min: 2.6, unit: 'mm', reading: 2.8, verdict: 'pass' },
    ],
    notes: '=SUM(A1) discs renewed, "new" seals',
  };
  it('text for WhatsApp', () => {
    const t = jobText(job);
    expect(t).toContain('Machine: CAT 950H, serial ABC123, 12000 h');
    expect(t).toContain('- Pack clearance: 3.1 mm (limit 1.5 to 2.5 mm) FAIL');
    expect(t).toContain('- Disc thickness: 2.8 mm (limit min 2.6 mm) PASS');
  });
  it('CSV: one row per measurement, quoted, spreadsheet formulas neutralised', () => {
    const c = jobsCsv([job]).trim().split('\r\n');
    expect(c).toHaveLength(3);
    expect(c[0]).toBe('Date,Make,Model,Serial,Hours,Procedure,Measure,Min,Max,Unit,Reading,Result,Notes');
    expect(c[1]).toBe(`2026-12-13,CAT,950H,ABC123,12000,Wet multi-plate clutch pack overhaul,Pack clearance,1.5,2.5,mm,3.1,fail,"'=SUM(A1) discs renewed, ""new"" seals"`);
    expect(c[2]).toContain(',2.6,,mm,2.8,pass,');
  });
});
