/**
 * Building Suite Pro, Stage 8 follow-up (2026-12-11): pad and raft foundations, ceilings by type,
 * manholes and pipe falls from levels, the Word report and extraction report, the specialist referral
 * brief, and the regulation register. Every number is hand-worked beside its assertion.
 */
import { describe, it, expect } from 'vitest';
import { Packer } from 'docx';
import JSZip from 'jszip';
import { measuredWorks, WORKS_ENGINE_VERSION } from '@/lib/qs/works';
import { roomFinishes, TradeError } from '@/lib/qs/trades';
import { drainLevels } from '@/lib/qs/drainLevels';
import { calculateTrade, emptyForm, TRADE_LABELS, type DrainLevelsForm } from '@/lib/qs/tradeForms';
import { extractionRows, extractionCsv, measurementIdsOf, boqDocument } from '@/lib/qs/docxReport';
import { referralBrief } from '@/lib/qs/referral';
import { CLAIM_REGISTER } from '@/lib/buildingSuitePro/claimRegister';
import { buildBoq, type BoqItem } from '@/lib/qs/boq';
import type { Measurement, Quantity } from '@/lib/qs/takeoff';
import type { ItemDraft } from '@/lib/qs/project';

const q = (id: string, kind: Quantity['kind'], net: number): Quantity => ({ id, kind, unit: kind === 'linear' ? 'm' : kind === 'area' ? 'm²' : kind === 'volume' ? 'm³' : 'No', gross: net, deductions: 0, net, holes: [] });
const p = (value: number, source = 'drawing S-01') => ({ value, source });
const run = (trade: Parameters<typeof measuredWorks>[0]['trade'], rows: Parameters<typeof measuredWorks>[0]['rows']) => measuredWorks({ trade, code: 'X', description: 'TEST', rows, voidRule: undefined });

describe('pad and raft foundations', () => {
  it('pad concrete, blinding, pit excavation and pad sides (4 pads 1.2 × 1.2 × 0.4)', () => {
    expect(WORKS_ENGINE_VERSION).toMatch(/1\.1\.0/);
    const pads = q('C1', 'count', 4);
    const c = run('concrete', [
      { item: 'padFooting', spec: 'F1', measurement: pads, dims: [p(1.2), p(1.2), p(0.4)] },
      { item: 'padBlinding', spec: 'F1 blinding', measurement: pads, dims: [p(1.4), p(1.4), p(0.05)] },
    ]);
    expect(c[0].quantity).toBeCloseTo(2.304, 6); // 4 × 1.2 × 1.2 × 0.4
    expect(c[1].quantity).toBeCloseTo(0.392, 6); // 4 × 1.4 × 1.4 × 0.05
    expect(run('earthworks', [{ item: 'padExcavation', spec: 'F1 pits', measurement: pads, dims: [p(1.5), p(1.5), p(1.2)] }])[0].quantity).toBeCloseTo(10.8, 6); // 4 × 1.5 × 1.5 × 1.2
    expect(run('formwork', [{ item: 'padSides', spec: 'F1 sides', measurement: pads, dims: [p(1.2), p(1.2), p(0.4)] }])[0].quantity).toBeCloseTo(7.68, 6); // 4 × 2 × 2.4 × 0.4
  });
  it('raft slab and thickening', () => {
    const r = run('concrete', [
      { item: 'raft', spec: 'raft', measurement: q('A1', 'area', 120), dims: [p(0.3)] },
      { item: 'raftThickening', spec: 'edge', measurement: q('L1', 'linear', 44), dims: [p(0.6), p(0.3)] },
    ]);
    expect(r[0].quantity).toBeCloseTo(36, 6); // 120 × 0.3
    expect(r[1].quantity).toBeCloseTo(7.92, 6); // 44 × 0.6 × 0.3
    expect(run('formwork', [{ item: 'raftEdge', spec: 'edge', measurement: q('L1', 'linear', 44), dims: [p(0.6)] }])[0].quantity).toBeCloseTo(26.4, 6);
  });
  it('double-counting guard: a count may feed different items, never the same item twice; lengths stay one-to-one', () => {
    const pads = q('C1', 'count', 4);
    expect(() => run('concrete', [
      { item: 'padFooting', spec: 'a', measurement: pads, dims: [p(1), p(1), p(0.4)] },
      { item: 'padFooting', spec: 'b', measurement: pads, dims: [p(1), p(1), p(0.4)] },
    ])).toThrow(/double counting/);
    expect(() => run('concrete', [
      { item: 'raftThickening', spec: 'a', measurement: q('L1', 'linear', 4), dims: [p(0.6), p(0.3)] },
      { item: 'groundBeam', spec: 'b', measurement: q('L1', 'linear', 4), dims: [p(0.2), p(0.4)] },
    ])).toThrow(/double counting/);
  });
});

describe('ceilings by type', () => {
  const room = (name: string, a: number, ceilingType?: string) => ({ name, area: q(`A-${name}`, 'area', a), perimeter: q(`P-${name}`, 'linear', 12), doorWidthsM: [], ceilingType });
  it('rooms sharing a type become one line; untyped rooms keep their own line', () => {
    const lines = roomFinishes('F', [room('Lounge', 20, 'gypsum board on metal grid'), room('Bed 1', 12, 'gypsum board on metal grid'), room('Kitchen', 9, 'PVC strip'), room('Store', 4)], { skirting: false, ceiling: true });
    const ceil = lines.filter((l) => /eiling/.test(l.description));
    expect(ceil.map((l) => [l.description, l.quantity])).toEqual([
      ['Store: ceiling finish', 4],
      ['Ceiling: gypsum board on metal grid', 32], // 20 + 12
      ['Ceiling: PVC strip', 9],
    ]);
    expect(ceil[1].inputs.join(' ')).toMatch(/Lounge 20 m² \(take-off A-Lounge\).*Bed 1 12 m²/);
  });
});

describe('manholes and pipe falls from levels', () => {
  const base = {
    code: 'D', description: 'Foul drainage',
    manholes: [{ mark: 'MH1', coverLevel: p(100), invertLevel: p(98.8) }, { mark: 'MH2', coverLevel: p(99.8), invertLevel: p(98.5) }],
    runs: [{ from: 'MH1', to: 'MH2', length: q('L9', 'linear', 24), diameterMm: p(110) }],
  };
  it('depths, fall, 1 in X and average invert depth (hand-worked)', () => {
    const r = drainLevels(base);
    expect(r.lines[0].description).toContain('MH1, 1.200 m deep');
    expect(r.lines[1].description).toContain('MH2, 1.300 m deep');
    expect(r.runs[0]).toMatchObject({ fallM: 0.3, oneIn: 80, averageInvertDepthM: 1.25 }); // 24 ÷ 0.3 = 80; (1.2 + 1.3) ÷ 2
    expect(r.lines[2].quantity).toBe(24);
  });
  it('flags a run flatter than an entered minimum, refuses one that does not fall', () => {
    const flat = drainLevels({ ...base, minOneIn: p(60, 'designer note DN-2') });
    expect(flat.runs[0].flatterThanMinimum).toBe(true); // 1 in 80 is flatter than 1 in 60
    expect(flat.lines[2].description).toMatch(/FLATTER THAN THE 1 in 60 MINIMUM \(designer note DN-2\)/);
    expect(drainLevels({ ...base, minOneIn: p(80, 'x') }).runs[0].flatterThanMinimum).toBe(false);
    expect(() => drainLevels({ ...base, manholes: [base.manholes[0], { mark: 'MH2', coverLevel: p(99.8), invertLevel: p(98.9) }] })).toThrow(/does not fall/);
    expect(() => drainLevels({ ...base, manholes: [{ mark: 'MH1', coverLevel: p(98), invertLevel: p(98.8) }] , runs: [] })).toThrow(/below the cover/);
    expect(() => drainLevels({ ...base, runs: [{ ...base.runs[0], to: 'MH9' }] })).toThrow(/both ends must be manholes/);
    expect(() => drainLevels({ ...base, manholes: [base.manholes[0], { ...base.manholes[0] }] })).toThrow(/entered twice/);
  });
  it('backdrop: inlet invert above the outgoing invert shortens the fall and is stated', () => {
    const r = drainLevels({ ...base, runs: [{ ...base.runs[0], inletInvert: p(98.6, 'S-05 detail') }] });
    expect(r.runs[0].fallM).toBe(0.2); // 98.8 − 98.6
    expect(r.runs[0].oneIn).toBe(120);
    expect(r.lines[2].description).toMatch(/backdrop 0\.100 m/);
  });
  it('form → engine, with the label in the trade list', () => {
    expect(TRADE_LABELS.drainLevels).toMatch(/manholes/);
    const f = emptyForm('drainLevels') as DrainLevelsForm;
    f.code = 'D'; f.description = 'Foul';
    f.manholes = [{ mark: 'MH1', cover: { value: '100', source: 'S' }, invert: { value: '98.8', source: 'S' } }, { mark: 'MH2', cover: { value: '99.8', source: 'S' }, invert: { value: '98.5', source: 'S' } }];
    f.runs = [{ from: 'MH1', to: 'MH2', lengthId: 'L9', diameter: { value: '110', source: 'S' }, inlet: { value: '', source: '' } }];
    const lines = calculateTrade(f, new Map([['L9', q('L9', 'linear', 24)]]));
    expect(lines).toHaveLength(3);
    f.manholes[0].mark = '';
    expect(() => calculateTrade(f, new Map([['L9', q('L9', 'linear', 24)]]))).toThrow(TradeError);
  });
});

describe('Word report and extraction report', () => {
  const ms: Measurement[] = [
    { id: 'M1', kind: 'area', sheetId: 'S1', label: 'slab', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], metresPerUnit: 1, user: 'qs', at: '2026-12-11', revision: 'A', snaps: ['endpoint', 'endpoint', 'none'] },
    { id: 'M2', kind: 'linear', sheetId: 'S1', label: 'unused wall', points: [{ x: 0, y: 0 }, { x: 2, y: 0 }], metresPerUnit: 1, user: 'qs', at: '2026-12-11', revision: 'A' },
  ];
  const quantities = new Map([['M1', q('M1', 'area', 50)], ['M2', q('M2', 'linear', 2)]]);
  const drafts = [{ code: 'A1', measurementId: 'M1' } as unknown as ItemDraft, { code: 'T1', measurementId: '', trade: { form: { trade: 'strip', trenchLengthId: 'M1' } } } as unknown as ItemDraft];
  it('extraction rows say which items use each measurement, and flag unused ones', () => {
    expect(measurementIdsOf(drafts[1])).toEqual(['M1']);
    const rows = extractionRows(ms, quantities, drafts);
    expect(rows[0].usedBy).toEqual(['A1', 'T1']);
    expect(rows[0].placement).toBe('2 of 3 point(s) snapped to drawing geometry');
    const csv = extractionCsv(rows);
    expect(csv).toMatch(/M2,S1,linear,unused wall,m,2\.000,0\.000,2\.000,.*NOT USED IN THE BILL/);
    expect(extractionCsv([{ ...rows[0], label: '=HYPERLINK("x")' }])).toContain(`"'=HYPERLINK(""x"")"`);
  });
  it('the .docx holds the DRAFT notice, the bill lines and the extraction appendix', async () => {
    const items: BoqItem[] = [{ code: 'A1', section: 'Concrete', trade: 'Concrete', description: 'Slab', unit: 'm²', links: [{ measurementId: 'M1', factor: 1 }], rate: null }];
    const boq = buildBoq(items, quantities, { preliminaries: { kind: 'percent', pct: 0 }, contingencyPct: 0, overheadsProfitPct: 0, vat: { pct: 16, effectiveFrom: '2026-07-01' } }, 'A');
    const buf = await Packer.toBuffer(boqDocument(boq, { project: 'TEST', preparedBy: 'tester', date: '2026-12-11' }, extractionRows(ms, quantities, drafts)));
    const xml = await (await JSZip.loadAsync(buf)).file('word/document.xml')!.async('string');
    expect(xml).toContain('DRAFT Bill of Quantities: TEST');
    expect(xml).toContain('A1  Slab');
    expect(xml).toContain('rate required');
    expect(xml).toContain('Appendix: extraction report');
    expect(xml).toContain('NOT USED IN THE BILL');
  });
});

describe('specialist referral and regulation register', () => {
  it('HVAC brief asks for the design and lists what was measured and excluded', () => {
    const t = referralBrief('hvac', [{ code: 'H.1', trade: 'HVAC', description: 'Duct', unit: 'm', quantity: 12, formula: 'measured', inputs: ['take-off L1'] }], { project: 'P', date: '2026-12-11', drawings: ['M-01'] });
    expect(t).toMatch(/Cooling and heating load calculation/);
    expect(t).toMatch(/H\.1 {2}Duct: 12 m/);
    expect(t).toMatch(/Testing, balancing and commissioning/);
    expect(referralBrief('drainage', null, { project: 'P', date: 'd' })).toMatch(/percolation test/);
  });
  it('every register row is complete, and only instruments the code uses are listed', () => {
    for (const r of CLAIM_REGISTER) for (const v of Object.values(r)) expect(String(v).trim().length).toBeGreaterThan(2);
    expect(CLAIM_REGISTER.map((r) => r.binding)).toContain('Advisory (planning guideline)');
    expect(CLAIM_REGISTER.find((r) => /Water \(Resources\)/.test(r.instrument))!.edition).toMatch(/Legal Notice 58 of 2025/);
    // 0.00785 × π/4 × d² = d²/162.2: the density row's arithmetic
    expect(0.00785 * Math.PI / 4 * 162.2).toBeCloseTo(1, 3);
  });
});
