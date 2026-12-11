/**
 * Page depth batch 5 (2026-12-11). Measured on the local build of 01f205cd: 64 of 452 pages still had
 * under 600 words and no figure. Fault-code, brand, generator-problem, Oracle, knowledge-base and three
 * hub templates now carry the reviewed drawings (PageVisuals), and the FAQ answers are in the HTML.
 * Terms, privacy, careers, booking and warranty stay text-only by design (owner-confirmed legal and
 * administrative text; a drawing there would be filler).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(__dirname, '..', '..', p), 'utf8');

describe('page depth batch 5', () => {
  it.each([
    ['app/faults/[code]/page.tsx', /PageVisuals panel topic=\{\/\^\(SPN\|CUMMINS\|PERKINS\)-\/i\.test\(fault\.code\) \? 'plantcodes' : 'diagnosis'\}/],
    ['app/brands/[brand]/page.tsx', /<PageVisuals topic="maintenance" \/>/],
    ['app/generator-problems/layout.tsx', /<PageVisuals topic="diagnosis" \/>/],
    ['app/generator-oracle/page.tsx', /<PageVisuals topic="diagnosis" \/>/],
    ['app/products/generator-oracle/layout.tsx', /<PageVisuals topic="diagnosis" \/>/],
    ['app/knowledge-base/layout.tsx', /<PageVisuals topic="generators" \/>/],
    ['app/hub/product-intelligence/page.tsx', /<PageVisuals panel topic="ups" \/>/],
    ['app/hub/doc-pack/page.tsx', /<PageVisuals panel topic="solar" \/>/],
    ['app/hub/library/page.tsx', /<PageVisuals panel topic="ups" \/>/],
  ])('%s carries its drawings', (file, re) => {
    expect(read(file)).toMatch(re);
  });
  it('FAQ answers are always in the HTML, hidden when closed, with aria-expanded on the button', () => {
    const s = read('app/faq/page.tsx');
    expect(s).toMatch(/hidden=\{!expandedIds\.includes\(faq\.id\)\}/);
    expect(s).toMatch(/aria-expanded=\{expandedIds\.includes\(faq\.id\)\}/);
    expect(s).not.toMatch(/\{expandedIds\.includes\(faq\.id\) && \(/);
  });
});
