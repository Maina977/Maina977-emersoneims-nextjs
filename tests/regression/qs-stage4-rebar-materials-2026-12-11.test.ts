/**
 * Building Suite Pro Stage 4: reinforcement, mortar, screed, tiling, lintels.
 *
 * Each expected number is worked by hand in the comment beside it. All values
 * are TEST values with TEST sources, not project data.
 * Published references:
 *  - BS 4449 nominal masses (kg/m).
 *  - EN 1992-1-1:2004 Table 8.1N (mandrel 4φ for φ ≤ 16, 7φ above).
 *  - EN 1992-1-1:2004 Figure 8.5 (link hook tail 5φ, at least 50 mm).
 *  - BS 8666 shape 12, A + B − 0.43R − 1.2d, checked against the geometric 90° bend.
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import type { Quantity } from '@/lib/qs/takeoff';
import { TradeError } from '@/lib/qs/trades';
import { massPerMetre, massRuleOfThumb, minRadius, cutLength, rebarSchedule, minLinkTail135, BAR_SIZES, type BarRow } from '@/lib/qs/rebar';
import { mortarPerM2, mixMaterials, mortar, screed, tiling, lintels, tilesPerM2, groutM3PerM2, type MixInput } from '@/lib/qs/materials';
import { calculateTrade, emptyForm, emptyBarRow, type MasonryForm, type RebarForm, type TilingForm, type LintelsForm, type ScreedForm } from '@/lib/qs/tradeForms';
import TradesPanel from '@/components/qs/TradesPanel';

const T = (value: number) => ({ value, source: 'TEST drawing S-101' });
const PF = (value: string) => ({ value, source: 'TEST drawing S-101' });
const area = (id: string, net: number): Quantity => ({ id, kind: 'area', unit: 'm²', gross: net, deductions: 0, net, holes: [] });
const line = (id: string, net: number): Quantity => ({ id, kind: 'linear', unit: 'm', gross: net, deductions: 0, net, holes: [] });

describe('bar mass (BS 4449)', () => {
  const TABLE: Record<number, number> = { 6: 0.222, 8: 0.395, 10: 0.617, 12: 0.888, 16: 1.579, 20: 2.466, 25: 3.854, 32: 6.313, 40: 9.864, 50: 15.413 };
  it('matches the published nominal masses to within 0.001 kg/m for every size', () => {
    for (const d of BAR_SIZES) expect(Math.abs(massPerMetre(d) - TABLE[d])).toBeLessThanOrEqual(0.001);
  });
  it('12 mm: π × 12²/4 × 7850 × 1e-6 = 0.88781 kg/m', () => expect(massPerMetre(12)).toBeCloseTo(0.88781, 5));
  it('the d²/162 rule is within 0.2 % (it is 0.12 % heavier)', () => {
    for (const d of BAR_SIZES) expect(massRuleOfThumb(d) / massPerMetre(d)).toBeGreaterThan(1.001);
    for (const d of BAR_SIZES) expect(massRuleOfThumb(d) / massPerMetre(d)).toBeLessThan(1.002);
  });
});

describe('bend radius and link tails (EN 1992-1-1:2004)', () => {
  it('Table 8.1N: r = 2d up to 16 mm, 3.5d above', () => {
    expect(minRadius(8)).toBe(16); expect(minRadius(12)).toBe(24); expect(minRadius(16)).toBe(32);
    expect(minRadius(20)).toBe(70); expect(minRadius(25)).toBe(87.5);
  });
  it('Figure 8.5: 135° hook tail = max(5φ, 50 mm)', () => {
    expect(minLinkTail135(8)).toBe(50); expect(minLinkTail135(10)).toBe(50); expect(minLinkTail135(12)).toBe(60);
  });
});

describe('developed cut lengths', () => {
  it('L bar 12 mm, A 600, B 300, r 24: 900 − 2×36 + (π/2)×30 = 875.12 mm, and BS 8666 shape 12 gives 875.28', () => {
    const { L } = cutLength('L', 12, 24, 600, 300);
    expect(L).toBeCloseTo(875.124, 3);
    const shape12 = 600 + 300 - 0.43 * 24 - 1.2 * 12;
    expect(Math.abs(L - shape12)).toBeLessThan(1);
    const shape11 = 600 + 300 - 0.5 * 24 - 12; // the rounded form
    expect(Math.abs(L - shape11)).toBeLessThan(1);
  });
  it('U bar 16 mm, 300/1000/300, r 32: 1600 − 4×48 + π×40 = 1533.66 mm', () => {
    expect(cutLength('U', 16, 32, 300, 1000, 300).L).toBeCloseTo(1533.664, 3);
  });
  it('closed link 8 mm, 400 × 250, tail 75, r 16: 1300 − 8×24 + 3π×20 + 150 = 1446.50 mm', () => {
    expect(cutLength('link', 8, 16, 400, 250, 75).L).toBeCloseTo(1446.496, 3);
  });
});

describe('rebar schedule', () => {
  const link: BarRow = { mark: '01', member: 'TEST column C1', size: 8, shape: 'link', A: T(400), B: T(250), C: T(75), members: T(10), perMember: T(20) };
  it('200 links × 1446 mm = 289.2 m × 0.394584 kg/m (π·8²/4 × 0.00785) = 114.11 kg', () => {
    const r = rebarSchedule({ code: 'R1', description: 'TEST columns', rows: [link] });
    expect(r.schedule[0].cutLengthMm).toBe(1446);
    expect(r.schedule[0].number).toBe(200);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].unit).toBe('kg');
    expect(r.lines[0].quantity).toBe(114.11);
    expect(r.lines[0].inputs.join(' ')).toContain('BS 8666');
  });
  it('groups by size and sorts small to large', () => {
    const bar: BarRow = { mark: '02', member: 'TEST beam', size: 16, shape: 'straight', A: T(4000), members: T(2), perMember: T(3) };
    const r = rebarSchedule({ code: 'R1', description: 'TEST', rows: [bar, link] });
    expect(r.lines.map((l) => l.code)).toEqual(['R1.1', 'R1.2']);
    expect(r.lines[0].description).toContain('8 mm');
    // 6 × 4.000 m × 1.578336 kg/m = 37.88 kg
    expect(r.lines[1].quantity).toBe(37.88);
    expect(r.totalKg).toBe(151.99);           // 114.11 + 37.88
  });
  it('a 20 m bar with 12 m stock and a 40d lap needs one lap of 640 mm', () => {
    const long: BarRow = { mark: '03', member: 'TEST', size: 16, shape: 'straight', A: T(20000), members: T(1), perMember: T(1) };
    const r = rebarSchedule({ code: 'R2', description: 'TEST', rows: [long], lap: { stockM: T(12), lapDiameters: T(40) } });
    expect(r.schedule[0].laps).toBe(1);               // ceil((20000 − 12000)/(12000 − 640)) = ceil(0.704) = 1
    expect(r.schedule[0].lengthWithLapsMm).toBe(20640);
  });
  it('wastage multiplies the mass and is traced', () => {
    const r = rebarSchedule({ code: 'R3', description: 'TEST', rows: [link], wastagePct: T(5) });
    expect(r.lines[0].quantity).toBe(119.82);          // 114.1137 × 1.05 = 119.819
    expect(r.lines[0].inputs.join(' ')).toContain('wastage 5 %');
  });
  it('warns when a link tail is below the Figure 8.5 minimum', () => {
    const r = rebarSchedule({ code: 'R4', description: 'TEST', rows: [{ ...link, C: T(40) }] });
    expect(r.schedule[0].warnings[0]).toMatch(/shorter than the EN 1992-1-1 Fig\. 8\.5 minimum/);
    expect(r.lines[0].inputs.some((x) => x.startsWith('WARNING'))).toBe(true);
  });
  it('refuses a bend radius below the Table 8.1N minimum', () => {
    expect(() => rebarSchedule({ code: 'R', description: 'TEST', rows: [{ ...link, radius: T(10) }] })).toThrow(/below the EN 1992-1-1 minimum 16 mm/);
  });
  it('refuses duplicate marks, unsourced dimensions and fractional counts', () => {
    expect(() => rebarSchedule({ code: 'R', description: 'TEST', rows: [link, link] })).toThrow(/appears twice/);
    expect(() => rebarSchedule({ code: 'R', description: 'TEST', rows: [{ ...link, A: { value: 400, source: ' ' } }] })).toThrow(/give its source/);
    expect(() => rebarSchedule({ code: 'R', description: 'TEST', rows: [{ ...link, members: T(2.5) }] })).toThrow(/whole number/);
  });
});

const MIX: MixInput = { sandParts: T(4), dryFactor: T(1.33), cementDensity: T(1440), bagKg: T(50) };

describe('mortar, mixes, screed', () => {
  it('mortar per m² for 390 × 190 blocks, 10 mm joint, 200 mm wall: 0.2 × (1 − 0.0741/0.08) = 0.01475 m³', () => {
    expect(mortarPerM2(0.2, 0.39, 0.19, 0.01)).toBeCloseTo(0.01475, 6);
  });
  it('1.475 m³ of 1:4 mortar: dry 1.96175; cement 564.98 kg = 12 bags; sand 1.569 m³', () => {
    const l = mixMaterials('X', 'TEST', 'TEST', 1.475, MIX, []);
    expect(l[0].quantity).toBe(12);
    expect(l[1].quantity).toBe(1.569);
    expect(l).toHaveLength(2);
  });
  it('a concrete mix adds coarse aggregate: 1 m³ of 1:2:4, factor 1.54 → sand 0.44, aggregate 0.88 m³, cement 316.8 kg = 7 bags', () => {
    const l = mixMaterials('C', 'TEST', 'TEST', 1, { ...MIX, sandParts: T(2), aggregateParts: T(4), dryFactor: T(1.54) }, []);
    expect(l.map((x) => x.quantity)).toEqual([7, 0.44, 0.88]);
  });
  it('mortar() on 100 m² of walling gives 1.475 m³ and its materials', () => {
    const l = mortar({ code: 'M1', description: 'TEST', netWallM2: 100, wallSource: 'TEST', thicknessM: T(0.2), block: { lengthM: T(0.39), heightM: T(0.19), jointM: T(0.01) }, mix: MIX });
    expect(l[0].quantity).toBe(1.475);
    expect(l[0].description).toMatch(/hollow or shell-bedded/);
    expect(l[1].quantity).toBe(12);
  });
  it('screed 50 m² × 50 mm = 2.5 m³; materials only when the mix is given', () => {
    expect(screed({ code: 'S1', description: 'TEST', area: area('A1', 50), thicknessM: T(0.05) }).map((x) => x.quantity)).toEqual([50, 2.5]);
    expect(screed({ code: 'S1', description: 'TEST', area: area('A1', 50), thicknessM: T(0.05), mix: MIX })).toHaveLength(4);
  });
  it('refuses an unsourced dry-volume factor', () => {
    expect(() => mixMaterials('X', 'TEST', 'TEST', 1, { ...MIX, dryFactor: { value: 1.33, source: '' } }, [])).toThrow(/give its source/);
  });
});

describe('tiling', () => {
  it('600 × 600 tiles, 3 mm joints: 1/0.363609 = 2.75021 per m²; 20 m² → 55.004 → 56 tiles; +10 % → 61', () => {
    expect(tilesPerM2(0.6, 0.6, 0.003)).toBeCloseTo(2.75021, 5);
    const base = { code: 'T1', description: 'TEST', area: area('A2', 20), tile: { lengthM: T(0.6), widthM: T(0.6), jointM: T(0.003), thicknessM: T(0.009) } };
    expect(tiling(base)[1].quantity).toBe(56);
    expect(tiling({ ...base, tile: { ...base.tile, wastagePct: T(10) } })[1].quantity).toBe(61);
  });
  it('grout: 0.009 × (1 − 0.36/0.363609) = 8.933e-5 m³/m²; 20 m² × 1600 kg/m³ = 2.9 kg', () => {
    expect(groutM3PerM2(0.6, 0.6, 0.003, 0.009)).toBeCloseTo(8.9329e-5, 8);
    const l = tiling({ code: 'T1', description: 'TEST', area: area('A2', 20), tile: { lengthM: T(0.6), widthM: T(0.6), jointM: T(0.003), thicknessM: T(0.009) }, grout: { kgPerM3: T(1600) }, adhesive: { kgPerM2: T(4), bagKg: T(20) } });
    expect(l.find((x) => x.code === 'T1.4')!.quantity).toBe(2.9);
    expect(l.find((x) => x.code === 'T1.3')!.quantity).toBe(4);   // 20 × 4 / 20 = 4 bags
  });
});

describe('lintels', () => {
  it('4 × 0.9 m + 3 × 1.5 m spans, 150 mm bearings, 200 × 150: 10.2 m, 0.306 m³, formwork 4.68 m²', () => {
    const l = lintels({ code: 'L1', description: 'TEST', rows: [{ mark: 'D1', clearSpanM: T(0.9), count: 4 }, { mark: 'W1', clearSpanM: T(1.5), count: 3 }], bearingM: T(0.15), widthM: T(0.2), depthM: T(0.15) });
    expect(l.map((x) => x.quantity)).toEqual([7, 10.2, 0.306, 4.68]);
  });
  it('refuses a fractional count', () => {
    expect(() => lintels({ code: 'L1', description: 'TEST', rows: [{ mark: 'D1', clearSpanM: T(0.9), count: 1.5 }], bearingM: T(0.15), widthM: T(0.2), depthM: T(0.15) })).toThrow(/whole number/);
  });
});

describe('trade forms', () => {
  it('rebar form → lines, with blank radius meaning the EN 1992-1-1 minimum', () => {
    const f: RebarForm = { ...(emptyForm('rebar') as RebarForm), code: 'R1', description: 'TEST columns', bars: [{ ...emptyBarRow(), mark: '01', size: '8', shape: 'link', a: PF('400'), b: PF('250'), c: PF('75'), members: PF('10'), perMember: PF('20') }] };
    const l = calculateTrade(f, new Map());
    expect(l[0].quantity).toBe(114.11);
  });
  it('rebar form refuses a row with no size', () => {
    const f: RebarForm = { ...(emptyForm('rebar') as RebarForm), code: 'R1', description: 'TEST' };
    expect(() => calculateTrade(f, new Map())).toThrow(TradeError);
  });
  it('masonry with mortar needs the block group, then adds mortar lines', () => {
    const q = new Map([['M1', line('M1', 12)]]);
    const base: MasonryForm = {
      ...(emptyForm('masonry') as MasonryForm), code: 'W', description: 'TEST', wallLengthId: 'M1',
      height: PF('3'), thickness: PF('0.2'), minDeducted: PF('0.5'),
      mortar: { enabled: true, sand: PF('4'), dryFactor: PF('1.33'), cementDensity: PF('1440'), bag: PF('50'), wastage: PF('') },
    };
    base.mortar!.wastage = { value: '', source: '' };
    expect(() => calculateTrade(base, q)).toThrow(/switch on the block group/);
    const withBlock: MasonryForm = { ...base, block: { enabled: true, length: PF('0.39'), height: PF('0.19'), joint: PF('0.01'), wastage: { value: '', source: '' } } };
    const l = calculateTrade(withBlock, q);
    // 36 m² × 0.01475 = 0.531 m³ → dry 0.70623 → cement 0.141246 m³ × 1440 = 203.39 kg → 5 bags; sand 0.565 m³
    expect(l.find((x) => x.code === 'W.m')!.quantity).toBe(0.531);
    expect(l.find((x) => x.code === 'W.m.c')!.quantity).toBe(5);
    expect(l.find((x) => x.code === 'W.m.s')!.quantity).toBe(0.565);
  });
  it('tiling, screed and lintel forms calculate', () => {
    const q = new Map([['A1', area('A1', 20)]]);
    const t: TilingForm = { ...(emptyForm('tiling') as TilingForm), code: 'T', description: 'TEST', areaId: 'A1', length: PF('0.6'), width: PF('0.6'), joint: PF('0.003'), thickness: PF('0.009') };
    expect(calculateTrade(t, q)[1].quantity).toBe(56);
    const s: ScreedForm = { ...(emptyForm('screed') as ScreedForm), code: 'S', description: 'TEST', areaId: 'A1', thickness: PF('0.05') };
    expect(calculateTrade(s, q).map((x) => x.quantity)).toEqual([20, 1]);
    const li: LintelsForm = { ...(emptyForm('lintels') as LintelsForm), code: 'L', description: 'TEST', spans: [{ mark: 'D1', span: PF('0.9'), count: '4' }], bearing: PF('0.15'), width: PF('0.2'), depth: PF('0.15') };
    expect(calculateTrade(li, q)[1].quantity).toBe(4.8);
  });
});

describe('Trades panel', () => {
  it('lists the new trades and shows the rebar fields', () => {
    render(createElement(TradesPanel, { quantities: new Map(), measurements: [], existingCodes: [], onAdd: () => {} }));
    const sel = screen.getByLabelText('Trade') as HTMLSelectElement;
    const opts = [...sel.options].map((o) => o.value);
    for (const k of ['rebar', 'screed', 'tiling', 'lintels']) expect(opts).toContain(k);
    fireEvent.change(sel, { target: { value: 'rebar' } });
    expect(screen.getByLabelText('Bar 1 size')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bar 1 shape'), { target: { value: 'link' } });
    expect(screen.getByLabelText('Bar 1 C (hook tail) value (mm)')).toBeTruthy();
    expect(screen.getByText(/EN 1992-1-1 Table 8.1N minimum/)).toBeTruthy();
  });
});
