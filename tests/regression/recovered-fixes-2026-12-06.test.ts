/**
 * Fixes that sat on unmerged branches and never reached production (found 2026-12-06 by
 * `git cherry origin/main <branch>` over every local branch):
 * - 382ebc96 (fix/tool-reliability): the 404 page's search box posted to /search, which does not exist.
 * - 58fd4e80 (fix/tool-reliability): accessible names for form controls axe flagged critical.
 * - 8fbba4c5 (Change Set D): size pages link to the used stock; D's "warranty per unit" wording dropped
 *   because every generator sold carries 2 years (owner).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('recovered fixes 2026-12-06', () => {
  it('404 page has no search form to a missing /search route, and its tool links are live landing pages', () => {
    const s = read('app/not-found.tsx');
    expect(s).not.toMatch(/action="\/search"/);
    expect(s).toMatch(/href: '\/solutions\/building'/);
  });
  it('hub verifier and solar fault codes controls have accessible names', () => {
    const v = read('components/hub/VerifierClient.tsx');
    expect(v).toMatch(/aria-label=\{`Quote line \$\{idx \+ 1\}: product`\}/);
    expect(read('components/solar-modules/crc/components/decision/FaultCodesAI.tsx')).toMatch(/aria-label="Filter by inverter brand"/);
  });
  it('size pages link to used generators without a per-unit warranty caveat', () => {
    const s = read('app/generators/sizes/[size]/page.tsx');
    expect(s).toMatch(/href="\/generators\/used"[\s\S]{0,120}Used generators →/);
    expect(s).not.toMatch(/warranty terms for each unit are on its quotation/);
  });
});
