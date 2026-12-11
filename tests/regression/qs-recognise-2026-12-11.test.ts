// @vitest-environment node
/**
 * Stage 3 element recognition (2026-12-11). Hand-built sheets with known geometry;
 * every expected value is worked by hand in the comment beside it.
 * Units: millimetres with metresPerUnit 0.001 (as a DXF in mm), or pixels at 10 mm per pixel.
 */
import { describe, expect, it } from 'vitest';
import { countByName, doorWindowMark, printedArea, recognise, RecogniseError, roomName, type RecogniseInput } from '@/lib/qs/recognise';
import { traceLines } from '@/lib/qs/rasterLines';
import type { Raster } from '@/lib/qs/scanFix';

type Seg = { a: { x: number; y: number }; b: { x: number; y: number } };
const S = (x0: number, y0: number, x1: number, y1: number): Seg => ({ a: { x: x0, y: y0 }, b: { x: x1, y: y1 } });
const rectSegs = (x0: number, y0: number, x1: number, y1: number): Seg[] => [S(x0, y0, x1, y0), S(x1, y0, x1, y1), S(x1, y1, x0, y1), S(x0, y1, x0, y0)];
const MM = 0.001;
const walls = (r: ReturnType<typeof recognise>) => r.elements.filter((e) => e.kind === 'wall');

describe('walls from parallel faces (vector)', () => {
  // Room 4000 × 3000 mm inside, walls 200 mm: inner face rectangle (0,0)-(4000,3000), outer (-200,-200)-(4200,3200).
  // Centreline rectangle (-100,-100)-(4100,3100): sides 4.2 m and 3.2 m, girth 2 × (4.2 + 3.2) = 14.8 m.
  const room: RecogniseInput = { segments: [...rectSegs(0, 0, 4000, 3000), ...rectSegs(-200, -200, 4200, 3200)], texts: [], metresPerUnit: MM };
  it('a closed rectangle gives four walls on the centreline girth', () => {
    const w = walls(recognise(room));
    expect(w).toHaveLength(4);
    expect(w.map((x) => x.lengthM).sort()).toEqual([3.2, 3.2, 4.2, 4.2]);
    expect(w.every((x) => x.thicknessM === 0.2)).toBe(true);
    expect(w.reduce((s, x) => s + x.lengthM!, 0)).toBeCloseTo(14.8, 9);
    expect(w.every((x) => x.status === 'clear match')).toBe(true);
    // The top wall's centreline runs at y = 3100 from x = -100 to 4100.
    const top = w.find((x) => Math.abs(x.line![0].y - 3100) < 1e-6)!;
    expect(Math.min(top.line![0].x, top.line![1].x)).toBeCloseTo(-100, 6);
    expect(Math.max(top.line![0].x, top.line![1].x)).toBeCloseTo(4100, 6);
  });
  it('a 900 mm door gap is measured over and reported as an opening, matched to the D1 mark beside it', () => {
    // Bottom faces broken at x 1000..1900; "D1" printed at (1450, -400), 0.45 m from the gap centre (1450, -100)… 0.3 m.
    const segs = [
      ...rectSegs(0, 0, 4000, 3000).slice(1), S(0, 0, 1000, 0), S(1900, 0, 4000, 0),
      ...rectSegs(-200, -200, 4200, 3200).slice(1), S(-200, -200, 1000, -200), S(1900, -200, 4200, -200),
    ];
    const r = recognise({ segments: segs, texts: [{ at: { x: 1450, y: -400 }, text: 'D1' }], metresPerUnit: MM });
    const w = walls(r);
    expect(w.map((x) => x.lengthM).sort()).toEqual([3.2, 3.2, 4.2, 4.2]); // still 4.2 m over the opening
    const op = r.elements.filter((e) => e.kind === 'opening');
    expect(op).toHaveLength(1);
    expect(op[0].widthM).toBe(0.9);
    expect(op[0].name).toBe('D1');
    expect(op[0].status).toBe('clear match');
  });
  it('an opening with no mark nearby is left as "check"', () => {
    const segs = [...rectSegs(0, 0, 4000, 3000).slice(1), S(0, 0, 1000, 0), S(1900, 0, 4000, 0), ...rectSegs(-200, -200, 4200, 3200).slice(1), S(-200, -200, 1000, -200), S(1900, -200, 4200, -200)];
    const op = recognise({ segments: segs, texts: [], metresPerUnit: MM }).elements.filter((e) => e.kind === 'opening');
    expect(op[0].status).toBe('check');
  });
  it('the 300 mm gap between two walls is not taken for a wall', () => {
    // Faces at y = 0, 200 (wall A) and 500, 700 (wall B), all 3000 long. Lines 200 and 500 are 300 apart (inside the
    // range) but each has a nearer partner at 200, so only the two 200 mm walls are proposed.
    const w = walls(recognise({ segments: [S(0, 0, 3000, 0), S(0, 200, 3000, 200), S(0, 500, 3000, 500), S(0, 700, 3000, 700)], texts: [], metresPerUnit: MM }));
    expect(w.map((x) => x.thicknessM)).toEqual([0.2, 0.2]);
    expect(w.map((x) => x.lengthM)).toEqual([3, 3]); // free ends: no extension
  });
  it('a sloping wall at 30° is found with its true length', () => {
    // Faces 5000 long at 30°, 200 apart (offset along the normal (−sin30, cos30)).
    const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
    const w = walls(recognise({ segments: [S(0, 0, 5000 * c, 5000 * s), S(-200 * s, 200 * c, -200 * s + 5000 * c, 200 * c + 5000 * s)], texts: [], metresPerUnit: MM }));
    expect(w).toHaveLength(1);
    expect(w[0].lengthM).toBeCloseTo(5, 3);
    expect(w[0].thicknessM).toBeCloseTo(0.2, 3);
  });
  it('a thin partition (60 mm) is outside the default range; widening the range finds it, flagged "check"', () => {
    const seg = [S(0, 0, 2000, 0), S(0, 60, 2000, 60)];
    expect(walls(recognise({ segments: seg, texts: [], metresPerUnit: MM }))).toHaveLength(0);
    const w = walls(recognise({ segments: seg, texts: [], metresPerUnit: MM }, { minWallM: 0.05 }));
    expect(w).toHaveLength(1);
    expect(w[0].status).toBe('check'); // below the usual 90 mm
  });
  it('without a calibration nothing is proposed', () => {
    expect(() => recognise({ segments: [], texts: [], metresPerUnit: 0 })).toThrow(RecogniseError);
  });
});

describe('rooms, marks, columns and symbols', () => {
  const inner = [{ x: 0, y: 0 }, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, { x: 0, y: 3000 }]; // 12.00 m²
  it('a room name inside a closed outline gets its area; a printed area that agrees is a clear match', () => {
    const r = recognise({ segments: [], texts: [{ at: { x: 2000, y: 1500 }, text: 'Bedroom 1' }, { at: { x: 2000, y: 1200 }, text: '12.00 m²' }], closed: [{ pts: inner }], metresPerUnit: MM });
    const room = r.elements.find((e) => e.kind === 'room')!;
    expect(room.name).toBe('BEDROOM 1');
    expect(room.areaM2).toBe(12);
    expect(room.printedAreaM2).toBe(12);
    expect(room.status).toBe('clear match');
  });
  it('a printed area that disagrees by more than 2 % is flagged (12.00 against 13 m² is 7.7 %)', () => {
    const r = recognise({ segments: [], texts: [{ at: { x: 2000, y: 1500 }, text: 'KITCHEN' }, { at: { x: 2000, y: 1200 }, text: '13 sqm' }], closed: [{ pts: inner }], metresPerUnit: MM });
    const room = r.elements.find((e) => e.kind === 'room')!;
    expect(room.status).toBe('check');
    expect(room.reason).toMatch(/12 m² but 13 m²/);
  });
  it('a room name without an outline is listed with no area', () => {
    const room = recognise({ segments: [], texts: [{ at: { x: 1, y: 1 }, text: 'LOUNGE' }], metresPerUnit: MM }).elements[0];
    expect(room.kind).toBe('room'); expect(room.areaM2).toBeUndefined(); expect(room.status).toBe('check');
  });
  it('door and window marks are read and counted by mark; OCR status carries through', () => {
    expect([doorWindowMark('d 2'), doorWindowMark('W1a'), doorWindowMark('FD-3'), doorWindowMark('DWG'), doorWindowMark('D1234')]).toEqual(['D2', 'W1A', 'FD3', null, null]);
    const r = recognise({ segments: [], texts: [{ at: { x: 0, y: 0 }, text: 'D1' }, { at: { x: 5, y: 0 }, text: 'D1', status: 'check' }, { at: { x: 9, y: 0 }, text: 'W2', status: 'unclear' }], metresPerUnit: MM });
    expect(countByName(r.elements, 'mark')).toEqual([{ name: 'D1', count: 2 }, { name: 'W2', count: 1 }]);
    expect(r.elements.filter((e) => e.kind === 'mark').map((e) => e.status)).toEqual(['clear match', 'check', 'unclear']);
  });
  it('columns: a Ø300 circle on a column layer, a 300×300 rectangle; a 2 m circle is not a column', () => {
    const sq = [{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 300 }, { x: 0, y: 300 }];
    const r = recognise({ segments: [], texts: [], circles: [{ c: { x: 0, y: 0 }, r: 150, layer: 'S-COLS' }, { c: { x: 9, y: 9 }, r: 1000 }], closed: [{ pts: sq }], metresPerUnit: MM });
    const cols = r.elements.filter((e) => e.kind === 'column');
    expect(cols.map((c) => [c.name, c.status])).toEqual([['Ø300', 'clear match'], ['300×300', 'check']]);
  });
  it('named blocks are counted by name', () => {
    const r = recognise({ segments: [], texts: [], inserts: [{ name: 'SOCKET-13A', at: { x: 0, y: 0 } }, { name: 'SOCKET-13A', at: { x: 1, y: 0 } }, { name: 'LIGHT', at: { x: 2, y: 0 } }], metresPerUnit: MM });
    expect(countByName(r.elements, 'symbol')).toEqual([{ name: 'LIGHT', count: 1 }, { name: 'SOCKET-13A', count: 2 }]);
  });
  it('text helpers', () => {
    expect([roomName('master bedroom'), roomName('BEDROOM'), roomName('BEDROCK'), roomName('W.C.')]).toEqual(['MASTER BEDROOM', 'BEDROOM', null, null]);
    expect([printedArea('A = 14,5 m2'), printedArea('12.00 m²'), printedArea('1:100')]).toEqual([14.5, 12, null]);
  });
});

describe('walls traced from a scan (10 mm per pixel)', () => {
  const blank = (w: number, h: number): Raster => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(255) });
  const fill = (r: Raster, x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * r.width + x) * 4; r.data[i] = r.data[i + 1] = r.data[i + 2] = 0; } };
  const PX = 0.01;
  const opts = { minRunPx: 0.3 / PX, minBandPx: 0.075 / PX, maxBandPx: 0.45 / PX };

  it('a solid-filled ring gives the centreline girth, and a joining wall is measured face to face', () => {
    // Outer ring (10,10)-(450,330) px, 20 px (0.2 m) thick: inside 400 × 280 px = 4.0 × 2.8 m.
    // Centreline: (400 + 20) × (280 + 20) px = 4.2 × 3.0 m, girth 14.4 m.
    // A 20 px partition at x 200..219 from the top wall to the bottom wall: face to face 280 px = 2.8 m.
    const r = blank(470, 350);
    fill(r, 10, 10, 450, 30); fill(r, 10, 310, 450, 330); fill(r, 10, 10, 30, 330); fill(r, 430, 10, 450, 330); fill(r, 200, 30, 220, 310);
    const t = traceLines(r, opts);
    expect(t.bands).toHaveLength(5);
    const w = walls(recognise({ segments: t.segments, bands: t.bands, texts: [], metresPerUnit: PX }));
    expect(w.map((x) => x.lengthM).sort()).toEqual([2.8, 3, 3, 4.2, 4.2]);
    expect(w.every((x) => x.thicknessM === 0.2 && x.status === 'check')).toBe(true); // traced from a scan: always checked
  });
  it('two drawn lines 200 mm apart are paired like vector faces', () => {
    // Lines 2 px thick at rows 100–101 and 120–121, x 50..349: centres 20 px = 0.2 m apart, 300 px = 3.0 m long.
    const r = blank(400, 200);
    fill(r, 50, 100, 350, 102); fill(r, 50, 120, 350, 122);
    const t = traceLines(r, opts);
    expect(t.segments).toHaveLength(2);
    const w = walls(recognise({ segments: t.segments, bands: t.bands, texts: [], metresPerUnit: PX, traced: true }));
    expect(w).toHaveLength(1);
    expect(w[0].lengthM).toBe(3); expect(w[0].thicknessM).toBe(0.2);
    expect(w[0].status).toBe('check'); // traced from a scan: always checked
  });
  it('text-sized marks and short ticks are ignored', () => {
    const r = blank(200, 200);
    fill(r, 20, 20, 40, 22); fill(r, 60, 60, 62, 75); // 20 px and 15 px strokes, under the 30 px minimum run
    const t = traceLines(r, opts);
    expect(t.segments).toHaveLength(0); expect(t.bands).toHaveLength(0);
  });
});
