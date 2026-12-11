/**
 * DXF reader (Building Suite Pro stage 2). Hand-built DXF files with known geometry; every expected value is worked
 * by hand in the comment beside it.
 */
import { describe, it, expect } from 'vitest';
import { parseDxf, decodeDxf, polygonArea, cleanDxfText, DxfError, DWG_HELP } from '@/lib/qs/dxf';

/** Build an ASCII DXF from [code, value] pairs per section. */
function dxf(opts: { insunits?: number; blocks?: Array<[number, string | number]>; entities: Array<[number, string | number]> }): string {
  const out: Array<[number, string | number]> = [];
  if (opts.insunits !== undefined) out.push([0, 'SECTION'], [2, 'HEADER'], [9, '$INSUNITS'], [70, opts.insunits], [0, 'ENDSEC']);
  if (opts.blocks) out.push([0, 'SECTION'], [2, 'BLOCKS'], ...opts.blocks, [0, 'ENDSEC']);
  out.push([0, 'SECTION'], [2, 'ENTITIES'], ...opts.entities, [0, 'ENDSEC'], [0, 'EOF']);
  return out.map(([c, v]) => `${String(c).padStart(3)}\r\n${v}`).join('\r\n') + '\r\n';
}

const rect = (layer: string, x0: number, y0: number, w: number, h: number): Array<[number, string | number]> => [
  [0, 'LWPOLYLINE'], [8, layer], [90, 4], [70, 1], [10, x0], [20, y0], [10, x0 + w], [20, y0], [10, x0 + w], [20, y0 + h], [10, x0], [20, y0 + h],
];
const len = (s: { a: { x: number; y: number }; b: { x: number; y: number } }) => Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);

describe('DXF reader', () => {
  it('reads units, a closed slab outline and its area: 10,000 × 5,000 mm = 50 m²', () => {
    const d = parseDxf(dxf({ insunits: 4, entities: rect('A-SLAB', 0, 0, 10000, 5000) }));
    expect(d.units).toEqual({ code: 4, name: 'millimetres', metresPerUnit: 0.001 });
    expect(d.segments).toHaveLength(4); // closed: four edges
    expect(d.closed).toHaveLength(1);
    expect(polygonArea(d.closed[0].pts) * 0.001 ** 2).toBeCloseTo(50, 9);
    expect(d.segments.reduce((s, x) => s + len(x), 0)).toBeCloseTo(30000, 9); // perimeter 2 × (10,000 + 5,000)
    expect(d.extents).toEqual({ min: { x: 0, y: 0 }, max: { x: 10000, y: 5000 } });
    expect(d.layers).toEqual(['A-SLAB']);
    expect(d.warnings).toEqual([]);
  });

  it('a LINE keeps its length and layer', () => {
    const d = parseDxf(dxf({ insunits: 6, entities: [[0, 'LINE'], [8, 'WALL'], [10, 1], [20, 2], [11, 4], [21, 6]] }));
    expect(d.segments).toHaveLength(1);
    expect(len(d.segments[0])).toBeCloseTo(5, 12); // 3-4-5 triangle
    expect(d.segments[0].layer).toBe('WALL');
  });

  it('a bulge of 1 is a semicircle: 0→2000 mm gives an arc of π × 1000 mm, below the chord', () => {
    const d = parseDxf(dxf({ insunits: 4, entities: [[0, 'LWPOLYLINE'], [8, '0'], [90, 2], [70, 0], [10, 0], [20, 0], [42, 1], [10, 2000], [20, 0]] }));
    const total = d.segments.reduce((s, x) => s + len(x), 0);
    // 48 chords per circle → 24 for the half; chord length 2r·sin(π/48): total = 24 × 2000 × sin(π/48)
    expect(total).toBeCloseTo(24 * 2000 * Math.sin(Math.PI / 48), 6);
    expect(Math.abs(total - Math.PI * 1000) / (Math.PI * 1000)).toBeLessThan(0.001); // within 0.1 % of π r
    const minY = Math.min(...d.segments.flatMap((s) => [s.a.y, s.b.y]));
    expect(minY).toBeCloseTo(-1000, 6); // counter-clockwise from (0,0) to (2000,0) passes (1000, −1000)
    expect(d.curvesApproximated).toBe(1);
  });

  it('circles are kept for counting (piles, columns) with their radius', () => {
    const d = parseDxf(dxf({ insunits: 4, entities: [[0, 'CIRCLE'], [8, 'S-PILE'], [10, 500], [20, 500], [40, 300], [0, 'CIRCLE'], [8, 'S-PILE'], [10, 3500], [20, 500], [40, 300]] }));
    expect(d.circles).toHaveLength(2);
    expect(d.circles[0]).toEqual({ c: { x: 500, y: 500 }, r: 300, layer: 'S-PILE' });
  });

  it('expands an INSERT with base point, scale and 90° rotation', () => {
    // Block: a 1,000 mm line from (100,0) to (1100,0), base point (100,0). Inserted at (5000,5000), scale 2, rotated 90°.
    // Local (0,0)→(1000,0); scaled (0,0)→(2000,0); rotated 90° → (0,0)→(0,2000); moved → (5000,5000)→(5000,7000).
    const blocks: Array<[number, string | number]> = [[0, 'BLOCK'], [8, '0'], [2, 'DOOR'], [10, 100], [20, 0], [0, 'LINE'], [8, '0'], [10, 100], [20, 0], [11, 1100], [21, 0], [0, 'ENDBLK']];
    const d = parseDxf(dxf({ insunits: 4, blocks, entities: [[0, 'INSERT'], [8, 'A-DOOR'], [2, 'DOOR'], [10, 5000], [20, 5000], [41, 2], [42, 2], [50, 90]] }));
    expect(d.segments).toHaveLength(1);
    const s = d.segments[0];
    expect(s.a.x).toBeCloseTo(5000, 9); expect(s.a.y).toBeCloseTo(5000, 9);
    expect(s.b.x).toBeCloseTo(5000, 9); expect(s.b.y).toBeCloseTo(7000, 9);
    expect(s.layer).toBe('A-DOOR'); // layer-0 entities take the insert's layer
    // Stage 3 (2026-12-11): the insertion itself is kept by name, at its insertion point, for symbol counts.
    expect(d.inserts).toEqual([{ name: 'DOOR', at: { x: 5000, y: 5000 }, layer: 'A-DOOR' }]);
  });

  it('reads text, cleaning DXF control codes', () => {
    expect(cleanDxfText('Y12%%c @ 200')).toBe('Y12Ø @ 200');
    expect(cleanDxfText('\\A1;{\\fArial|b0;GROUND FLOOR}\\PPLAN')).toBe('GROUND FLOOR PLAN');
    const d = parseDxf(dxf({ insunits: 4, entities: [[0, 'TEXT'], [8, 'A-ANNO'], [10, 10], [20, 20], [40, 250], [1, 'SCALE 1:100']] }));
    expect(d.texts).toEqual([{ at: { x: 10, y: 20 }, text: 'SCALE 1:100', layer: 'A-ANNO', height: 250 }]);
  });

  it('warns when no units are declared, never assuming one', () => {
    const d = parseDxf(dxf({ entities: [[0, 'LINE'], [8, '0'], [10, 0], [20, 0], [11, 1], [21, 0]] }));
    expect(d.units.metresPerUnit).toBeNull();
    expect(d.warnings.join(' ')).toMatch(/does not declare its drawing units/);
  });

  it('refuses DWG and binary DXF with instructions, and a non-DXF text', () => {
    expect(() => decodeDxf(new TextEncoder().encode('AC1032\0\0\0garbage'))).toThrow(DWG_HELP);
    expect(() => decodeDxf(new TextEncoder().encode('AutoCAD Binary DXF\r\n\u001a\0'))).toThrow(/binary DXF/);
    expect(() => parseDxf('hello\nworld\n')).toThrow(DxfError);
    expect(() => parseDxf(dxf({ entities: [] }).replace('ENTITIES', 'OBJECTS'))).toThrow(/no ENTITIES section/);
  });
});

import { dxfView, unitsCalibration } from '@/lib/qs/dxfSheet';
import { quantify } from '@/lib/qs/takeoff';

describe('DXF sheet', () => {
  const d = parseDxf(dxf({ insunits: 4, entities: rect('A-SLAB', 0, 0, 10000, 5000) }));
  it('view transform round-trips and flips y', () => {
    const v = dxfView(d, 2400, 4000);
    // Span 10,000 + 2 × 2 % margin (200 each side) = 10,400 units across 2,400 px.
    expect(v.pxPerUnit).toBeCloseTo(2400 / 10400, 12);
    const p = { x: 2500, y: 1250 };
    const q = v.toSheet(v.toDisplay(p).x, v.toDisplay(p).y);
    expect(q.x).toBeCloseTo(2500, 9); expect(q.y).toBeCloseTo(1250, 9);
    expect(v.toDisplay({ x: 0, y: 5000 }).y).toBeLessThan(v.toDisplay({ x: 0, y: 0 }).y); // higher y is nearer the top
  });
  it('units calibration measures the slab as 50 m² and a 10 m edge as 10 m', () => {
    const c = unitsCalibration('dxf:x', d)!;
    expect(c.metresPerUnit).toBeCloseTo(0.001, 15);
    expect(c.mismatchPct).toBe(0);
    const base = { sheetId: 'dxf:x', metresPerUnit: c.metresPerUnit, user: 't', at: '2026-12-11T00:00:00Z', revision: 'A', label: 'slab' };
    expect(quantify({ ...base, id: 'a', kind: 'area', points: d.closed[0].pts }).net).toBeCloseTo(50, 9);
    expect(quantify({ ...base, id: 'l', kind: 'linear', points: [{ x: 0, y: 0 }, { x: 10000, y: 0 }] }).net).toBeCloseTo(10, 9);
  });
  it('no units declared: no calibration offered', () => {
    expect(unitsCalibration('dxf:y', parseDxf(dxf({ entities: rect('0', 0, 0, 1, 1) })))).toBeNull();
  });
});
