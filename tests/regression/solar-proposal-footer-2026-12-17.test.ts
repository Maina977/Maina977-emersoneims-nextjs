// Owner 2026-12-17: the Solar proposal PDF footer (versions · revision · page k of n) ran past the
// right edge of portrait pages and was cut off. It must wrap inside the 14 mm margins on every page.
import { describe, it, expect, beforeAll } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildProposal } from '@/lib/solar/design/proposal';
import { formToProposalInput, WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_BOM, WORKED_EXAMPLE_PRODUCTION } from '@/lib/solar/design/proposalForm';
import { proposalToPdf } from '@/lib/solar/design/proposalExport';

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let pdfjs: Pdfjs;
beforeAll(async () => {
  pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
});

const MM = 72 / 25.4;

describe('Solar proposal PDF footer', () => {
  it('stays inside the page margins on every page and still carries versions, revision and page number', async () => {
    const r = formToProposalInput(WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_BOM, WORKED_EXAMPLE_PRODUCTION, null);
    if (!r.input) throw new Error(r.errors.join('; '));
    const p = buildProposal(r.input, null);
    const doc = await pdfjs.getDocument({ data: proposalToPdf(p).slice() }).promise;
    expect(doc.numPages).toBeGreaterThan(1);
    for (let k = 1; k <= doc.numPages; k++) {
      const page = await doc.getPage(k);
      const { width, height } = page.getViewport({ scale: 1 });
      const items = (await page.getTextContent()).items.filter((i) => 'str' in i && i.str.trim()) as Array<{ str: string; transform: number[]; width: number }>;
      // Footer = 7 pt text in the bottom 14 mm.
      const footer = items.filter((i) => Math.abs(i.transform[0] - 7) < 0.6 && i.transform[5] < 14 * MM);
      expect(footer.length, `page ${k} has a footer`).toBeGreaterThan(0);
      for (const i of footer) {
        expect(i.transform[4], `page ${k} footer starts inside the left margin`).toBeGreaterThanOrEqual(14 * MM - 0.5);
        expect(i.transform[4] + i.width, `page ${k} footer "${i.str.slice(0, 30)}…" ends inside the right margin`).toBeLessThanOrEqual(width - 14 * MM + 0.5);
        expect(i.transform[5]).toBeGreaterThan(0);
        expect(i.transform[5]).toBeLessThan(height);
      }
      const text = footer.sort((a, b) => b.transform[5] - a.transform[5]).map((i) => i.str).join(' ');
      expect(text).toContain(p.versions[0].split(' ')[0]);
      expect(text).toContain(`revision ${p.revisionHash.slice(0, 16)}`);
      expect(text).toContain(`page ${k} of ${doc.numPages}`);
    }
  });
});
