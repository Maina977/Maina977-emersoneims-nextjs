/**
 * Stage 8 acceptance A with a REAL multi-page residential set (2026-12-11): the 1826 builder's draft ground and
 * second floor plans of the Samuel Effinger House (HABS OHIO,23-LANC,1-8 and 1-9, public domain), as a two-page
 * scanned PDF (tests/fixtures/scan/README.txt).
 *
 * Inner wall faces read off page 1 (1920 × 1329 px) by pixel profiles: the room written "12 by 24" runs from x 303 to
 * 772 (469 px) and y 128 to 1088 (960 px). 12 ft over 469 px and 24 ft over 960 px disagree by 2.32 %, so the sheet is
 * refused for measurement: a hand sketch is not drawn to scale within 1 %.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { analysePage, sha256Hex, type PdfPageLike } from '@/lib/qs/pdfSheet';
import { missingForBill, proposeSheet } from '@/lib/qs/sheetRegister';
import { calibrate } from '@/lib/qs/takeoff';

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let pdfjs: Pdfjs;
beforeAll(async () => {
  pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
});
const FT = 0.3048;
const bytes = new Uint8Array(readFileSync(path.join(process.cwd(), 'tests', 'fixtures', 'scan', 'habs-ohio-23-lanc-1-8-9-two-floor-plans.pdf')));

describe('A: a real multi-page residential set', { timeout: 60_000 }, () => {
  it('opens both pages as scanned sheets with no text to read', async () => {
    const doc = await pdfjs.getDocument({ data: bytes.slice(), useSystemFonts: false }).promise;
    expect(doc.numPages).toBe(2);
    const sha = await sha256Hex(bytes);
    for (let n = 1; n <= 2; n++) {
      const page = await doc.getPage(n);
      const info = await analysePage(pdfjs, page as unknown as PdfPageLike, { name: 'effinger.pdf', sha256: sha, pageCount: 2 });
      expect(info.kind).toBe('raster');
      expect(info.rasterDpi).toBeCloseTo(150, 0);
      const tc = await page.getTextContent();
      expect(proposeSheet((tc.items as Array<{ str?: string }>).map((i) => i.str ?? '')).drawingNumber).toBeNull();
    }
  });
  it('confirmed as two architectural floor plans with no scale, the register flags everything a bill still needs', () => {
    const sheets = [1, 2].map((n) => ({ sheetId: `p${n}`, label: `page ${n}`, discipline: 'Architectural' as const, type: 'Floor plan' as const, scale: null }));
    const m = missingForBill(sheets).join('\n');
    expect(m).toMatch(/No structural drawings/);
    expect(m).toMatch(/No sections/);
    expect(m).toMatch(/No elevations/);
    expect(m).toMatch(/No electrical layout/);
    expect(m).toMatch(/No plumbing or drainage layout/);
    expect(m).toMatch(/no confirmed scale/);
  });
  it('the hand sketch is refused for measurement: its written sizes disagree by 2.32 % (limit 1 %)', () => {
    expect(() => calibrate('p1', [
      { a: { x: 303, y: 1000 }, b: { x: 772, y: 1000 }, knownM: 12 * FT },
      { a: { x: 500, y: 128 }, b: { x: 500, y: 1088 }, knownM: 24 * FT },
    ])).toThrow(/disagree by 2\.3\d %/);
  });
});
