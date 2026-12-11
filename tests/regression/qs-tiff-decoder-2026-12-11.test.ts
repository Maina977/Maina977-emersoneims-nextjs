/**
 * TIFF decoder (Building Suite Pro stage 2). The fixtures in tests/fixtures/tiff were written by libtiff (Pillow 13
 * with libtiff) in every supported compression; expected.json holds Pillow's own decoding as an 8-bit grey SHA-256
 * per page. The decoder must match it pixel for pixel.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { decodeTiff, isTiff, TiffError } from '@/lib/qs/tiff';

const DIR = join(process.cwd(), 'tests/fixtures/tiff');
const expected = JSON.parse(readFileSync(join(DIR, 'expected.json'), 'utf8')) as Record<string, Array<{ w: number; h: number; sha: string }>>;

/** Pillow's RGB → L: (R·19595 + G·38470 + B·7471 + 0x8000) >> 16 (ITU-R 601-2 luma, fixed point). */
function grey(rgba: Uint8ClampedArray): Uint8Array {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = (rgba[4 * i] * 19595 + rgba[4 * i + 1] * 38470 + rgba[4 * i + 2] * 7471 + 0x8000) >> 16;
  return out;
}

describe('TIFF decoder', () => {
  for (const [name, pages] of Object.entries(expected)) {
    it(`${name}: ${pages.length} page(s) identical to libtiff`, async () => {
      const bytes = new Uint8Array(readFileSync(join(DIR, name)));
      expect(isTiff(bytes)).toBe(true);
      const got = await decodeTiff(bytes);
      expect(got).toHaveLength(pages.length);
      got.forEach((p, i) => {
        expect([p.width, p.height]).toEqual([pages[i].w, pages[i].h]);
        expect(createHash('sha256').update(grey(p.rgba)).digest('hex')).toBe(pages[i].sha);
      });
    });
  }

  it('reads the scan resolution (300 dpi bilevel, 200 dpi grey)', async () => {
    expect((await decodeTiff(new Uint8Array(readFileSync(join(DIR, 'bilevel-group4.tif')))))[0].dpi).toBeCloseTo(300, 6);
    expect((await decodeTiff(new Uint8Array(readFileSync(join(DIR, 'gray-lzw.tif')))))[0].dpi).toBeCloseTo(200, 6);
  });

  it('refuses non-TIFF bytes and BigTIFF with a message', async () => {
    await expect(decodeTiff(new TextEncoder().encode('%PDF-1.7 not a tiff'))).rejects.toThrow(TiffError);
    await expect(decodeTiff(new Uint8Array([0x49, 0x49, 43, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).rejects.toThrow(/BigTIFF/);
  });
});
