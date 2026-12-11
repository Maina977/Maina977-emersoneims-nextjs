/**
 * The self-hosted OCR files must reach the browser (found by the r25 preview dry-run, 2026-12-11):
 * the two-segment catch-all guard 404'd /ocr/worker.min.js and the tesseract core scripts, so the
 * Building Suite "Read text" could not start. Runs the real middleware.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { NextRequest } from 'next/server';

type MW = (req: NextRequest) => Response;
let middleware: MW;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const call = (p: string) => middleware(new NextRequest(`https://www.emersoneims.com${p}`, { headers: { 'user-agent': UA, 'sec-fetch-dest': 'script', 'x-forwarded-for': '203.0.113.7' } }));

beforeAll(async () => { middleware = (await import('@/middleware')).middleware as unknown as MW; });

describe('OCR assets pass the catch-all guard', () => {
  it.each(['/ocr/worker.min.js', '/ocr/tesseract-core-simd-lstm.wasm.js', '/ocr/tesseract-core-lstm.wasm.js'])('%s is not 404', async (p) => {
    const r = await call(p);
    expect(r.status, p).not.toBe(404);
    expect(r.headers.get('x-loc-guard')).toBeNull();
  });
  it('a made-up /ocr/<word> page is still a hard 404', async () => {
    const r = await call('/ocr/anything');
    expect(r.status).toBe(404);
    expect(r.headers.get('x-loc-guard')).toBe('catchall-404');
  });
});
