// @vitest-environment jsdom
/**
 * 2026-12-06: the generator sales pages sent 100-549 words to crawlers (r8 preview audit), and the four
 * brand pages implied new sales of makes that are only sold used. Pins: server components only, prices only
 * from the owner list, no "authorised dealer", one h1, "used" on every brand page, and enough real text.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { kes, VOLTKA_CONFIRMED_PRICES } from '@/lib/pricing/voltkaConfirmedPrices';

// The animated client part of /generators/used (about 550 words) is stubbed; only the server text counts here.
// Measured 2026-12-06: /voltka 1750, used (server part) 1025, cummins 784, perkins 717, caterpillar 728, volvo-penta 679.
vi.mock('@/components/generators/used/UsedGeneratorsClient', () => ({ default: () => <h1>Used generators</h1> }));

import VoltkaPage from '@/app/voltka/page';
import UsedPage from '@/app/generators/used/page';
import CumminsPage from '@/app/generators/cummins/page';
import PerkinsPage from '@/app/generators/perkins/page';
import CaterpillarPage from '@/app/generators/caterpillar/page';
import VolvoPentaPage from '@/app/generators/volvo-penta/page';

const root = process.cwd();
const ROUTES = ['app/voltka/page.tsx', 'app/generators/used/page.tsx', 'app/generators/cummins/page.tsx', 'app/generators/perkins/page.tsx', 'app/generators/caterpillar/page.tsx', 'app/generators/volvo-penta/page.tsx'];
const SOURCES = [...ROUTES, 'components/generators/sales/SalesShared.tsx', 'components/generators/sales/SalesDiagrams.tsx', 'components/generators/sales/UsedBrandPage.tsx', 'lib/generators/usedBrandPages.ts'];
const code = (f: string) => readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const html = (el: JSX.Element) => renderToStaticMarkup(el);
const text = (h: string) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  d.querySelectorAll('script,style,svg').forEach((n) => n.remove());
  d.querySelectorAll('td,th,li,p,h1,h2,h3,a,figcaption').forEach((n) => n.append(' '));
  return (d.textContent ?? '').replace(/\s+/g, ' ').trim();
};
const words = (t: string) => t.split(' ').filter((w) => /[a-z]/i.test(w)).length;

const PAGES: [string, () => JSX.Element, number][] = [
  ['/voltka', () => <VoltkaPage />, 1600],
  ['/generators/used', () => <UsedPage />, 950],
  ['/generators/cummins', () => <CumminsPage />, 650],
  ['/generators/perkins', () => <PerkinsPage />, 650],
  ['/generators/caterpillar', () => <CaterpillarPage />, 650],
  ['/generators/volvo-penta', () => <VolvoPentaPage />, 620],
];

describe('generator sales pages: source rules', () => {
  it('route files are server components', () => {
    for (const f of ROUTES) expect(readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/^\s*['"]use client['"]/m);
  });
  it('no typed-in prices: every KES figure comes from the owner list', () => {
    for (const f of SOURCES) {
      const s = code(f);
      expect(s, f).not.toMatch(/KES\s?\d|Ksh\.?\s?\d/i);
      expect(s, f).not.toMatch(/\b\d{1,3}(_\d{3}){2}\b|(?<![#\w])\d{6,}\b/); // colour hex codes excepted
    }
  });
  it('no "authorised dealer" or "official dealer" wording', () => {
    for (const f of SOURCES) expect(code(f), f).not.toMatch(/authori[sz]ed (dealer|distributor)|official (dealer|distributor)/i);
  });
});

describe('generator sales pages: rendered', () => {
  const allowed = new Set(VOLTKA_CONFIRMED_PRICES.flatMap((p) => [p.openKes, p.silentKes]).filter(Boolean).map((n) => kes(n!)));
  for (const [route, make, min] of PAGES) {
    it(`${route}: one h1, at least ${min} words, prices only from the owner list`, () => {
      const h = html(make());
      expect((h.match(/<h1[\s>]/g) ?? []).length, route).toBe(1);
      const t = text(h);
      expect(words(t), route).toBeGreaterThanOrEqual(min);
      for (const f of t.match(/KES [\d,]{5,}/g) ?? []) expect(allowed.has(f), `${route}: ${f}`).toBe(true);
      expect(t).toMatch(/2 years|two-year|Two years/i);
      expect(t).not.toMatch(/NaN|undefined|\[object/);
    });
  }
  it('brand pages say used and never offer that make new', () => {
    for (const [route, make] of PAGES.slice(2)) {
      const t = text(html(make()));
      expect(t, route).toMatch(/Used (Cummins|Perkins|Caterpillar|Volvo Penta)/);
      expect(t, route).toMatch(/only make we sell new|New, we sell VOLTKA only/);
      expect(t, route).not.toMatch(/new (Perkins|Caterpillar|Volvo Penta) (generators|sets) (for sale|from)/i);
      expect(t, route).not.toMatch(/Tier 4 Final|same-day replacement|DGEN/i);
    }
  });
});
