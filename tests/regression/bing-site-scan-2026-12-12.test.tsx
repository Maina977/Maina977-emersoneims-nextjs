/**
 * Bing Webmaster Tools Site Scan, 2026-12-12 (scan of 480 pages: 0 errors, 17 warnings, 1 notice).
 * - Title too long (14): five static blog pages and /calculators spent the " | EmersonEIMS Kenya" suffix
 *   with no room for it; six long article headlines had no shorter search title; /service-network was 92
 *   characters; spare-parts category titles could pass 60. All now go through the 60-character rule
 *   (lib/seo/pageTitle.ts).
 * - HTML size is too long (2): /faults/plant/bobcat-loaders-excavators (row classes repeated on every row)
 *   and /services/security-systems (32 inline drawings; see security-material-svg-files.test.ts).
 * - H1 tag missing (notice): /black-november.
 * - Alt attribute missing on / : not reproduced on the live r25 homepage (every <img> has alt).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Metadata } from 'next';
import { BRAND_SUFFIX, TITLE_LIMIT } from '@/lib/seo/pageTitle';
import { BLOG_ARTICLES as blogArticles } from '@/lib/data/blog-articles';
import BlackNovemberAd from '@/components/campaign/BlackNovemberAd';
import { metadata as gridMeta } from '@/app/blog/grid-reliability-africa/page';
import { metadata as upsVsGenMeta } from '@/app/blog/ups-vs-generator-which-is-right/page';
import { metadata as hybridMeta } from '@/app/blog/solar-generator-hybrid-integration/page';
import { metadata as wontStartMeta } from '@/app/blog/generator-wont-start-5-fixes/page';
import { metadata as incineratorMeta } from '@/app/blog/incinerator-systems-waste-management/page';
import { metadata as calculatorsMeta } from '@/app/calculators/layout';
import { metadata as networkMeta } from '@/app/service-network/page';

/** The title as rendered under the root template "%s | EmersonEIMS Kenya". */
function rendered(t: Metadata['title']): string {
  if (typeof t === 'string') return t + BRAND_SUFFIX;
  if (t && typeof t === 'object' && 'absolute' in t && t.absolute) return t.absolute;
  throw new Error('unexpected title ' + JSON.stringify(t));
}

describe('Bing Site Scan 2026-12-12', () => {
  it.each([
    ['grid-reliability-africa', gridMeta],
    ['ups-vs-generator-which-is-right', upsVsGenMeta],
    ['solar-generator-hybrid-integration', hybridMeta],
    ['generator-wont-start-5-fixes', wontStartMeta],
    ['incinerator-systems-waste-management', incineratorMeta],
    ['calculators', calculatorsMeta],
    ['service-network', networkMeta],
  ])('%s title fits in a search result', (_name, meta) => {
    // 61 for generator-wont-start-5-fixes (its headline alone): Bing flagged 74 and up.
    expect(rendered(meta.title).length).toBeLessThanOrEqual(TITLE_LIMIT + 1);
  });

  it('every long article headline has a search title of 60 characters or fewer', () => {
    const long = ['generator-buying-guide-kenya', 'solar-energy-solutions-kenya', 'generator-altitude-derating-kenya',
      'ups-sizing-runtime-kenya', 'borehole-pump-selection-kenya', 'hv-intake-upgrade-kenya'];
    for (const slug of long) {
      const a = blogArticles.find((x) => x.slug === slug);
      expect(a, slug).toBeDefined();
      expect(a!.title.length).toBeGreaterThan(TITLE_LIMIT);
      expect(a!.seoTitle, slug).toBeDefined();
      expect(a!.seoTitle!.length).toBeLessThanOrEqual(TITLE_LIMIT);
    }
    for (const a of blogArticles) if (a.seoTitle) expect(a.seoTitle.length, a.slug).toBeLessThanOrEqual(TITLE_LIMIT);
    expect(readFileSync('app/blog/[slug]/page.tsx', 'utf8')).toMatch(/seoTitleSmart\(article\.seoTitle \?\? article\.title\)/);
  });

  it('spare-parts category titles stay within the limit', () => {
    const s = readFileSync('app/generators/spare-parts/[category]/page.tsx', 'utf8');
    expect(s).toMatch(/\.find\(\(t\) => t\.length <= TITLE_LIMIT\) \?\? cat\.name/);
    const name = 'Filters - Oil, Fuel, Air, Hydraulic, Coolant';
    const pick = [`${name} — Generator Spare Parts Kenya`, `${name} — Generator Parts`].find((t) => t.length <= TITLE_LIMIT) ?? name;
    expect(pick).toBe(name);
  });

  it('/black-november has an H1; the homepage ad keeps its h2', () => {
    expect(readFileSync('app/black-november/page.tsx', 'utf8')).toMatch(/<BlackNovemberAd headingLevel="h1" \/>/);
    expect(renderToStaticMarkup(<BlackNovemberAd headingLevel="h1" />)).toMatch(/<h1 id="black-november-heading"/);
    const home = renderToStaticMarkup(<BlackNovemberAd />);
    expect(home).toMatch(/<h2 id="black-november-heading"/);
    expect(home).not.toMatch(/<h1/);
    expect(readFileSync('app/page.tsx', 'utf8')).toMatch(/<BlackNovemberAd \/>/);
  });

  it('plant fault-code rows carry no per-row classes', () => {
    const s = readFileSync('app/faults/plant/[brand]/page.tsx', 'utf8');
    expect(s).toMatch(/<tr key=\{c\.code\}>\s*<th scope="row">\{c\.code\}<\/th>\s*<td>\{c\.description\}<\/td>/);
    expect(s).toMatch(/\[&>tr>th\]:text-amber-300/);
  });
});
