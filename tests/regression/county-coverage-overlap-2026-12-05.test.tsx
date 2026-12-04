/**
 * Compliance gate rule 2 for the county coverage line (2026-12-05).
 *
 * The coverage line ("Served by our {Region} mobile workshop ...") is added to
 * all 47 /kenya/<county> hub pages at once, which is exactly the kind of
 * change the gate says must be measured: a shared block on sibling pages
 * raises their overlap.
 *
 * METHOD. Each county page's server component is awaited and rendered with
 * react-dom/server; scripts (JSON-LD) are dropped, tags stripped, and the
 * visible words compared as sets of 5-word sequences (Jaccard). "Before" is the
 * same render with the coverage block (marked data-coverage-line) cut out, so
 * both numbers come from one build of the code. Site chrome (nav, footer) is
 * not part of the page component, so it does not inflate the figures.
 *
 * Measured 2026-12-05 (the "before" figures also matched a run on the
 * unmodified page, which confirms the cut-out method):
 *     nairobi/mombasa  26.5% -> 26.9%  (+0.40 pp)
 *     kisumu/nakuru    32.4% -> 32.7%  (+0.28 pp)
 *     garissa/kitui    30.3% -> 30.7%  (+0.39 pp)
 *     kiambu/nyeri     50.4% -> 50.8%  (+0.39 pp)
 * The assertion is the gate's threshold: the block may add no more than 2
 * percentage points to any pair.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import CountyPage from '@/app/kenya/[county]/page';
import { jaccard, shingles, visibleText } from '../utils/shingleOverlap';

const PAIRS: Array<[string, string]> = [
  ['nairobi', 'mombasa'],
  ['kisumu', 'nakuru'],
  ['garissa', 'kitui'],
  ['kiambu', 'nyeri'], // same region: the worst case, both name the Central workshop
];

async function render(county: string): Promise<string> {
  const el = await CountyPage({ params: Promise.resolve({ county }) });
  return renderToStaticMarkup(el);
}

const withoutBlock = (html: string) =>
  html.replace(/<(section|aside|div|p)[^>]*data-coverage-line[^>]*>[\s\S]*?<\/\1>/, ' ');

describe('county coverage line: 5-word-shingle overlap before vs after', () => {
  it('adds no more than 2 percentage points to any measured pair', async () => {
    const rows: string[] = [];
    for (const [a, b] of PAIRS) {
      const [ha, hb] = [await render(a), await render(b)];
      const before = jaccard(shingles(visibleText(withoutBlock(ha))), shingles(visibleText(withoutBlock(hb))));
      const after = jaccard(shingles(visibleText(ha)), shingles(visibleText(hb)));
      rows.push(`${a} vs ${b}: before ${(before * 100).toFixed(1)}%  after ${(after * 100).toFixed(1)}%  delta ${((after - before) * 100).toFixed(2)} pp`);
      expect(after - before, `${a} vs ${b}`).toBeLessThanOrEqual(0.02);
    }
    // tests/setup silences console; set OVERLAP_OUT=<file> to keep the figures.
    if (process.env.OVERLAP_OUT) fs.writeFileSync(process.env.OVERLAP_OUT, rows.join('\n') + '\n');
  }, 60_000);
});
