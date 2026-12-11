// @vitest-environment node
/**
 * Stage 8 acceptance B with a REAL scanned plan (2026-12-11): HABS DC,GEO,33-6, a 1968 first-floor plan, public
 * domain (tests/fixtures/scan/README.txt), at half size (1790 × 2500 px).
 *
 * Points are where a user would click, read off the scan by pixel profiles (dark = grey < 128):
 * - Scale bar (north-arrow box, labelled 0 and 10 ft): outer edges at x 292–295 and 533–535 → 293.5 to 534.0, y 2186.
 * - Living room written "13'x27'": inner faces of the side walls at x 823 and 1134 (row 1550); of the end walls at
 *   y 1326 and 1981 (columns 830–1120).
 * Calibration: the scale bar (10 ft = 3.048 m over 240.5 px) and the written 27 ft depth (8.2296 m over 655 px)
 * agree within 0.87 % (the workbench limit is 1 %). The living room width is then an independent check against
 * the written 13 ft: 311 px × 0.0126191 m/px = 3.9245 m = 12.88 ft (−0.9 %; the drawing writes whole feet).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode } from 'fast-png';
import { describe, expect, it } from 'vitest';
import { calibrate, quantify, type Measurement } from '@/lib/qs/takeoff';
import { ocrImage } from '@/lib/qs/ocr';
import { recognise } from '@/lib/qs/recognise';
import { traceLines } from '@/lib/qs/rasterLines';

const FT = 0.3048;
const file = join(process.cwd(), 'tests', 'fixtures', 'scan', 'habs-dc-geo-33-6-first-floor-half.png');
const P = (x: number, y: number) => ({ x, y });

describe('B: a real scanned plan', () => {
  const cal = calibrate('img:habs', [{ a: P(293.5, 2186), b: P(534, 2186), knownM: 10 * FT }, { a: P(1000, 1326), b: P(1000, 1981), knownM: 27 * FT }]);
  it('calibrates on the scale bar and one written dimension (agreement within the 1 % limit)', () => {
    expect(cal.mismatchPct).toBeLessThan(1);
    expect(cal.mismatchPct).toBeCloseTo(0.87, 1);
  });
  it('the living room width measures 12.88 ft against the written 13 ft', () => {
    const m: Measurement = { id: 'M1', kind: 'linear', sheetId: 'img:habs', label: 'living room width', points: [P(823, 1550), P(1134, 1550)], metresPerUnit: cal.metresPerUnit, user: 'test', at: '2026-12-11T00:00:00.000Z', revision: 'A' };
    const ft = quantify(m).net / FT;
    expect(ft).toBeCloseTo(12.88, 1);
    expect(Math.abs(ft - 13)).toBeLessThan(0.5); // within half a foot of the written whole-foot size
  });
  it('the 1 % safeguard refuses this scan calibrated on the box sides alone (240.5 against 238 px: 1.05 %)', () => {
    expect(() => calibrate('img:habs', [{ a: P(293.5, 2186), b: P(534, 2186), knownM: 10 * FT }, { a: P(415.5, 2065.5), b: P(415.5, 2303.5), knownM: 10 * FT }])).toThrow(/disagree by 1\.0[45] %/);
  });
  it('reads the room names on the scan (OCR) and proposes them as rooms', async () => {
    const r = await ocrImage(new Uint8Array(readFileSync(file)), { paths: { langPath: join(process.cwd(), 'public', 'ocr', 'lang') } });
    const words = r.words.map((w) => w.text.toLowerCase().replace(/[^a-z0-9]/g, ''));
    for (const w of ['kitchen', 'dining', 'living', 'hall']) expect(words).toContain(w);
    const texts = r.words.map((w) => ({ at: P((w.bbox.x0 + w.bbox.x1) / 2, (w.bbox.y0 + w.bbox.y1) / 2), text: w.text.replace(/[^A-Za-z0-9.' ]/g, ''), status: w.status }));
    const rooms = recognise({ segments: [], texts, metresPerUnit: cal.metresPerUnit }).elements.filter((e) => e.kind === 'room').map((e) => e.name);
    expect(rooms).toEqual(expect.arrayContaining(['KITCHEN', 'DINING', 'LIVING', 'HALL']));
  }, 180_000);
  it('traces the drawn lines; wall proposals from single-line walls are flagged "check", never passed as clear', () => {
    const png = decode(readFileSync(file));
    const n = png.width * png.height, ch = png.channels, data = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) { const g = png.data[i * ch]; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = g; data[i * 4 + 3] = 255; }
    const mPerPx = cal.metresPerUnit;
    const t = traceLines({ width: png.width, height: png.height, data }, { minRunPx: 0.3 / mPerPx, minBandPx: 0.075 / mPerPx, maxBandPx: 0.45 / mPerPx });
    expect(t.segments.length + t.bands.length).toBeGreaterThan(20);
    const walls = recognise({ segments: t.segments, bands: t.bands, texts: [], metresPerUnit: mPerPx, traced: true }).elements.filter((e) => e.kind === 'wall');
    expect(walls.every((w) => w.status !== 'clear match')).toBe(true);
  });
});
