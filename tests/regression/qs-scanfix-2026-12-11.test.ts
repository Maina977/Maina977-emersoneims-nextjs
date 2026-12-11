// @vitest-environment node
/**
 * Stage 2 scan correction (2026-12-11): deskew, rotate, crop, perspective, op records.
 * Hand checks:
 * - A horizontal line rotated +3° (counter-clockwise, as PIL) must be estimated at +3° ± 0.1,
 *   and rotating by −3° must bring its dark rows back to a band about one line thick.
 * - The PIL fixture title-block-skew3.png was rotated 3° CCW, so the estimate is about +3°.
 * - A homography that maps the unit square to itself is the identity; a known quad maps exactly.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { decode } from 'fast-png';
import { describe, expect, it } from 'vitest';
import {
  applyH, applyOps, autoCropBox, crop, decodeOps, encodeOps, enhance, estimateSkew, homography, otsu, perspective, rotate, splitSheetId, type Raster,
} from '@/lib/qs/scanFix';

function blank(w: number, h: number): Raster { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(255) }; }
function ink(r: Raster, x: number, y: number) { const i = (y * r.width + x) * 4; r.data[i] = r.data[i + 1] = r.data[i + 2] = 0; }
function darkRows(r: Raster): number[] {
  const rows: number[] = [];
  for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { const i = (y * r.width + x) * 4; if (r.data[i] < 128) { rows.push(y); break; } }
  return rows;
}
function loadPng(file: string): Raster {
  const p = decode(readFileSync(path.join(process.cwd(), 'tests/fixtures/ocr', file)));
  const n = p.width * p.height, ch = p.channels, out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const g = p.data[i * ch];
    out[i * 4] = g; out[i * 4 + 1] = ch >= 3 ? p.data[i * ch + 1] : g; out[i * 4 + 2] = ch >= 3 ? p.data[i * ch + 2] : g; out[i * 4 + 3] = 255;
  }
  return { width: p.width, height: p.height, data: out };
}

/** Three thick horizontal lines, like a drawing's borders and text rows. */
function lines(): Raster {
  const r = blank(400, 200);
  for (const y0 of [40, 100, 160]) for (let y = y0; y < y0 + 3; y++) for (let x = 20; x < 380; x++) ink(r, x, y);
  return r;
}

describe('estimateSkew and rotate share one sign convention', () => {
  it('a straight image is 0°', () => { expect(estimateSkew(lines())).toBeCloseTo(0, 1); });
  it('rotate(+3) is counter-clockwise: the right end of a line goes up', () => {
    const r = rotate(lines(), 3);
    const rowAt = (x: number) => { for (let y = 0; y < r.height; y++) { if (r.data[(y * r.width + x) * 4] < 128) return y; } return -1; };
    expect(rowAt(Math.round(r.width * 0.8))).toBeLessThan(rowAt(Math.round(r.width * 0.2)));
  });
  for (const deg of [3, -2.5, 7]) {
    it(`estimates a ${deg}° skew and rotate(−estimate) straightens it`, () => {
      const skewed = rotate(lines(), deg);
      const est = estimateSkew(skewed);
      expect(Math.abs(est - deg)).toBeLessThanOrEqual(0.1);
      const fixed = rotate(skewed, -est);
      expect(Math.abs(estimateSkew(fixed))).toBeLessThanOrEqual(0.1);
      // Each 3-px line spreads over 360·tan(3°) ≈ 19 rows when skewed; straightened, the three lines take ≤ 3×6 rows.
      expect(darkRows(fixed).length).toBeLessThanOrEqual(18);
      expect(darkRows(skewed).length).toBeGreaterThan(30);
    });
  }
  it('a blank image gives 0 (too little ink to tell)', () => { expect(estimateSkew(blank(100, 100))).toBe(0); });
  it('the rotated canvas grows so nothing is cut off', () => {
    const r = rotate(blank(400, 200), 90);
    expect(r.width).toBe(200); expect(r.height).toBe(400);
  });
});

describe('PIL fixture rotated 3° counter-clockwise', () => {
  it('estimates about +3°', () => {
    const img = loadPng('title-block-skew3.png');
    expect(Math.abs(estimateSkew(img) - 3)).toBeLessThanOrEqual(0.15);
  });
  it('the straight fixture estimates about 0°', () => {
    expect(Math.abs(estimateSkew(loadPng('title-block.png')))).toBeLessThanOrEqual(0.15);
  });
});

describe('autoCropBox and crop', () => {
  it('finds the ink with the margin', () => {
    const r = blank(100, 80);
    for (let y = 20; y < 30; y++) for (let x = 30; x < 60; x++) ink(r, x, y);
    expect(autoCropBox(r, 200, 5)).toEqual({ x: 25, y: 15, w: 40, h: 20 });
    const c = crop(r, { x: 25, y: 15, w: 40, h: 20 });
    expect(c.width).toBe(40); expect(c.height).toBe(20);
    expect(c.data[(5 * 40 + 5) * 4]).toBe(0); expect(c.data[0]).toBe(255);
  });
  it('blank → null; a box outside the image is refused', () => {
    expect(autoCropBox(blank(10, 10))).toBeNull();
    expect(() => crop(blank(10, 10), { x: 5, y: 5, w: 10, h: 2 })).toThrow(/outside/);
  });
});

describe('homography and perspective', () => {
  it('maps four points exactly', () => {
    const src = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }];
    const dst = [{ x: 10, y: 5 }, { x: 120, y: 15 }, { x: 110, y: 70 }, { x: 5, y: 60 }];
    const H = homography(src, dst);
    src.forEach((p, i) => { const q = applyH(H, p); expect(q.x).toBeCloseTo(dst[i].x, 6); expect(q.y).toBeCloseTo(dst[i].y, 6); });
  });
  it('identity for the same square', () => {
    const sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    const H = homography(sq, sq);
    [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => expect(H[i]).toBeCloseTo(v, 9));
  });
  it('three corners in a line are refused', () => {
    const bad = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
    expect(() => homography(bad, bad)).toThrow(/degenerate/);
  });
  it('undoes a keystone warp: the marked dot lands where it belongs', () => {
    // A 200×100 sheet with a dot at (150, 25), warped into a trapezoid.
    const quad = [{ x: 40, y: 20 }, { x: 260, y: 10 }, { x: 280, y: 150 }, { x: 20, y: 140 }] as [any, any, any, any];
    const Hfwd = homography([{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 100 }, { x: 0, y: 100 }], quad);
    const warped = blank(300, 170);
    // Draw the dot through the forward map so the warp is exact.
    for (let y = 20; y <= 30; y++) for (let x = 145; x <= 155; x++) { const p = applyH(Hfwd, { x: x + 0.5, y: y + 0.5 }); ink(warped, Math.floor(p.x), Math.floor(p.y)); }
    const out = perspective(warped, quad);
    const box = autoCropBox(out, 128, 0)!;
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    // Output size = mean edge lengths, so scale back to the 200×100 sheet.
    expect((cx * 200) / out.width).toBeCloseTo(150, -0.5);
    expect((cy * 100) / out.height).toBeCloseTo(25, -0.5);
  });
});

describe('op records in the sheet id', () => {
  it('round-trips', () => {
    const ops = [{ op: 'rotate', deg: -2.75 }, { op: 'crop', x: 10, y: 12, w: 900, h: 600 }, { op: 'perspective', corners: [{ x: 1, y: 2 }, { x: 3.5, y: 4 }, { x: 5, y: 6 }, { x: 7, y: 8.25 }] }] as const;
    const s = encodeOps(ops as any);
    expect(s).toBe('r=-2.75;c=10,12,900,600;p=1,2,3.5,4,5,6,7,8.25');
    expect(decodeOps(s)).toEqual(ops);
    expect(splitSheetId('pdf:plan.pdf#3~fix:' + s)).toEqual({ base: 'pdf:plan.pdf#3', ops });
    expect(splitSheetId('img:a.png')).toEqual({ base: 'img:a.png', ops: [] });
  });
  it('refuses anything else', () => {
    for (const bad of ['', 'r=', 'r=1e9', 'x=1', 'r=50', 'c=1,2,3', 'r=1;;r=2', 'r=1;r=1;r=1;r=1;r=1;r=1;r=1;r=1;r=1', 'p=1,2,3,4,5,6,7']) {
      expect(() => decodeOps(bad), bad).toThrow();
    }
    expect(() => splitSheetId('a~fix:<script>')).toThrow();
  });
  it('applyOps replays rotate then crop', () => {
    const r = applyOps(lines(), [{ op: 'rotate', deg: 90 }, { op: 'crop', x: 0, y: 0, w: 50, h: 60 }]);
    expect([r.width, r.height]).toEqual([50, 60]);
  });
});

describe('enhance: lighting-corrected black and white (2026-12-11)', () => {
  it('Otsu, hand-checked: 60 pixels at 40 and 40 at 200 → threshold 40 (between-class variance 0.6·0.4·160² = 6,144 per pixel is the maximum)', () => {
    const h = new Array(256).fill(0); h[40] = 60; h[200] = 40;
    expect(otsu(h)).toBe(40);
    // Three levels 20/100/220 in equal parts: t = 20 gives (1/3)(2/3)(140)² = 4,355.6; t = 100 gives (2/3)(1/3)(160)² = 5,688.9 → 100.
    const g = new Array(256).fill(0); g[20] = 10; g[100] = 10; g[220] = 10;
    expect(otsu(g)).toBe(100);
  });
  it('a sheet with a strong shadow: every line pixel becomes black and all paper white, in light and shadow alike', () => {
    // Paper falls from 240 (left) to 90 (right); lines are 40 % of the local paper value. A global threshold fails here:
    // ink on the bright side (96) is lighter than paper on the dark side (90).
    const w = 600, h = 200, r: Raster = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    const isLine = (x: number, y: number) => (y % 40 >= 18 && y % 40 < 21) || (x % 100 >= 48 && x % 100 < 51);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const paper = 240 - (150 * x) / (w - 1), v = Math.round(isLine(x, y) ? 0.4 * paper : paper), i = (y * w + x) * 4;
      r.data[i] = r.data[i + 1] = r.data[i + 2] = v; r.data[i + 3] = 255;
    }
    const e = enhance(r);
    expect([e.width, e.height]).toEqual([w, h]); // pixel positions do not move
    let wrong = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((e.data[(y * w + x) * 4] === 0) !== isLine(x, y)) wrong++;
    expect(wrong).toBe(0);
  });
  it('is recorded as e=1, replays, and is refused in any other form', () => {
    const ops = [{ op: 'rotate', deg: 1.5 }, { op: 'enhance' }] as const;
    expect(encodeOps(ops as any)).toBe('r=1.5;e=1');
    expect(decodeOps('r=1.5;e=1')).toEqual(ops);
    for (const bad of ['e=2', 'e=', 'e=1,1']) expect(() => decodeOps(bad), bad).toThrow();
    const out = applyOps(lines(), [{ op: 'enhance' }]);
    expect(darkRows(out)).toEqual(darkRows(lines()));
  });
  it('real scan (HABS, public domain): output is pure black and white and the ink share stays plausible', () => {
    const p = decode(readFileSync(path.join(process.cwd(), 'tests/fixtures/scan/habs-dc-geo-33-6-first-floor-half.png')));
    const n = p.width * p.height, ch = p.channels, d = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) { const g = p.data[i * ch]; d[i * 4] = g; d[i * 4 + 1] = ch >= 3 ? p.data[i * ch + 1] : g; d[i * 4 + 2] = ch >= 3 ? p.data[i * ch + 2] : g; d[i * 4 + 3] = 255; }
    const e = enhance({ width: p.width, height: p.height, data: d });
    let ink = 0, other = 0;
    for (let i = 0; i < n; i++) { const v = e.data[i * 4]; if (v === 0) ink++; else if (v !== 255) other++; }
    expect(other).toBe(0);
    expect(ink / n).toBeGreaterThan(0.01);
    expect(ink / n).toBeLessThan(0.3);
  });
});
