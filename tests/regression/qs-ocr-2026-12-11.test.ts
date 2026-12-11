// @vitest-environment node
/**
 * Building Suite Pro Stage 2: OCR on a scanned title block. This runs the real
 * tesseract.js engine with the self-hosted English model (public/ocr/lang).
 * The fixture is rendered by scripts/data/make-ocr-fixtures.py with known TEST
 * words.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ocrImage, wordStatus } from '@/lib/qs/ocr';
import { proposeSheet } from '@/lib/qs/sheetRegister';
import { estimateSkew, rotate } from '@/lib/qs/scanFix';
import { decode, encode } from 'fast-png';

const LANG = join(process.cwd(), 'public', 'ocr', 'lang');
const fixture = (n: string) => new Uint8Array(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'ocr', n)));

describe('word status labels (never percentages)', () => {
  it('bands tesseract confidence into three labels', () => {
    expect([wordStatus(96), wordStatus(90), wordStatus(89.9), wordStatus(70), wordStatus(69)]).toEqual(['read clearly', 'read clearly', 'check', 'check', 'unclear']);
  });
});

describe('OCR of a title block', () => {
  it('reads the drawing title, number, scale and revision, and the register proposes them', async () => {
    const r = await ocrImage(fixture('title-block.png'), { paths: { langPath: LANG } });
    const text = r.lines.join('\n');
    expect(text).toMatch(/GROUND FLOOR PLAN/);
    expect(text).toMatch(/A-101/);
    expect(text).toMatch(/SCALE 1:100/);
    expect(text).toMatch(/REV C/);
    expect(r.words.every((w) => ['read clearly', 'check', 'unclear'].includes(w.status))).toBe(true);
    const p = proposeSheet(r.lines);
    expect(p.scales).toEqual([100]);
    expect(p.type?.value).toBe('Floor plan');
    expect(p.drawingNumber?.value).toBe('A-101');
    expect(p.revision?.value).toBe('C');
    expect(p.discipline?.value).toBe('Architectural');
  }, 120000);

  it('a scan skewed 3° is straightened, then read', async () => {
    const png = decode(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'ocr', 'title-block-skew3.png')));
    const n = png.width * png.height, ch = png.channels, rgba = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { rgba[i * 4 + k] = png.data[i * ch + (ch >= 3 ? k : 0)]; rgba[i * 4 + 3] = 255; }
    const img = { width: png.width, height: png.height, data: rgba };
    const est = estimateSkew(img);
    expect(Math.abs(est - 3)).toBeLessThanOrEqual(0.15);
    const fixed = rotate(img, -est);
    const bytes = encode({ width: fixed.width, height: fixed.height, data: fixed.data, channels: 4 });
    const r = await ocrImage(bytes, { paths: { langPath: LANG } });
    const p = proposeSheet(r.lines);
    expect(p.drawingNumber?.value).toBe('A-101');
    expect(p.scales).toEqual([100]);
    expect(p.revision?.value).toBe('C');
  }, 120000);
});
