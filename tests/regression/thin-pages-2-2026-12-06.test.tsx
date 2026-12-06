// @vitest-environment jsdom
/**
 * 2026-12-06: six commercial pages sent crawlers 0-317 words (r8 preview audit): /generators/spare-parts 317,
 * /generators/leasing 297, /generators/rental 698, /service-network 274, /generators/systems 105,
 * /generators/maintenance-companion 0. Causes: browser-fetched catalogue, tab-hidden systems, a route
 * loading.tsx Suspense boundary, and client pages full of unsourced rates (withdrawn, see
 * components/generators/retired-client-pages/README.md). Pins: server route files, no typed-in KES rates,
 * no "authorised dealer", one h1, enough real server text, retired files kept (moved, never deleted).
 */
import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { GENERATOR_SYSTEMS } from '@/lib/generators/generatorSystems';

// Client parts are stubbed: only server-rendered text counts. The companion tool keeps its own h1.
vi.mock('@/components/generators/spare-parts/SparePartsCatalogClient', () => ({ default: () => <h2 id="catalogue-h">Search the parts catalogue</h2> }));
vi.mock('@/components/maintenance-companion/MainCompanionModule', () => ({ default: () => <h1>Generator Maintenance Companion</h1> }));

import SparePartsPage from '@/app/generators/spare-parts/page';
import LeasingPage from '@/app/generators/leasing/page';
import RentalPage from '@/app/generators/rental/page';
import ServiceNetworkPage from '@/app/service-network/page';
import SystemsPage from '@/app/generators/systems/page';
import CompanionPage from '@/app/generators/maintenance-companion/page';

const root = process.cwd();
const ROUTES = [
  'app/generators/spare-parts/page.tsx',
  'app/generators/leasing/page.tsx',
  'app/generators/rental/page.tsx',
  'app/service-network/page.tsx',
  'app/generators/systems/page.tsx',
  'app/generators/maintenance-companion/page.tsx',
];
const SOURCES = [...ROUTES, 'components/generators/guides/GuideDiagrams.tsx', 'lib/generators/generatorSystems.ts'];
const code = (f: string) => readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const text = (h: string) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  d.querySelectorAll('script,style,svg').forEach((n) => n.remove());
  d.querySelectorAll('td,th,li,p,h1,h2,h3,h4,a,figcaption,strong,span').forEach((n) => n.append(' '));
  return (d.textContent ?? '').replace(/\s+/g, ' ').trim();
};
const words = (t: string) => t.split(' ').filter((w) => /[a-z]/i.test(w)).length;

// Measured 2026-12-06 (server text only, client parts stubbed); minimums sit just below.
const MIN = { spare: 750, leasing: 700, rental: 740, network: 850, systems: 1850, companion: 620 }; // measured 808, 754, 792, 908, 1945, 666
const PAGES: [string, () => JSX.Element, number][] = [
  ['/generators/spare-parts', () => <SparePartsPage />, MIN.spare],
  ['/generators/leasing', () => <LeasingPage />, MIN.leasing],
  ['/generators/rental', () => <RentalPage />, MIN.rental],
  ['/service-network', () => <ServiceNetworkPage />, MIN.network],
  ['/generators/systems', () => <SystemsPage />, MIN.systems],
  ['/generators/maintenance-companion', () => <CompanionPage />, MIN.companion],
];

describe('thin pages 2: source rules', () => {
  it('route files are server components', () => {
    for (const f of ROUTES) expect(readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/^\s*['"]use client['"]/m);
  });
  it('no typed-in KES or KSh rates', () => {
    for (const f of SOURCES) expect(code(f), f).not.toMatch(/KES\s?\d|KSh\.?\s?\d|Ksh\.?\s?\d/i);
  });
  it('no "authorised dealer" wording, no PSRA claim, no Emerson Electric', () => {
    for (const f of SOURCES) {
      const s = code(f);
      expect(s, f).not.toMatch(/authori[sz]ed (dealer|distributor)|official (dealer|distributor)/i);
      expect(s, f).not.toMatch(/PSRA|Emerson Electric/i);
    }
  });
  it('the retired client pages and loader were moved, not deleted, and the loader is gone from the route', () => {
    for (const f of [
      'components/generators/retired-client-pages/GeneratorSystemsExplorer.tsx',
      'components/generators/retired-client-pages/RentalPageClient.tsx',
      'components/generators/retired-client-pages/LeasingPageClient.tsx',
      'components/generators/retired-client-pages/README.md',
      'components/generators/spare-parts/SparePartsCatalogClient.tsx',
      'components/loading/retired-route-loaders/maintenance-companion-loading.tsx',
    ]) expect(existsSync(path.join(root, f)), f).toBe(true);
    expect(existsSync(path.join(root, 'app/generators/maintenance-companion/loading.tsx'))).toBe(false);
  });
});

describe('thin pages 2: rendered', () => {
  for (const [route, make, min] of PAGES) {
    it(`${route}: one h1 and at least ${min} words`, () => {
      const h = renderToStaticMarkup(make());
      expect((h.match(/<h1[\s>]/g) ?? []).length, route).toBe(1);
      const t = text(h);
      // eslint-disable-next-line no-console
      if (process.env.THIN_PAGES_MEASURE) console.log(route, words(t));
      expect(words(t), route).toBeGreaterThanOrEqual(min);
      expect(t, route).not.toMatch(/NaN|undefined|\[object/);
      expect(t, route).not.toMatch(/KES \d|KSh ?\d|same-day delivery|within 48/i);
    });
  }
  it('/generators/systems renders every system in the HTML, not just the selected one', () => {
    const h = renderToStaticMarkup(<SystemsPage />);
    for (const s of GENERATOR_SYSTEMS) expect(h, s.id).toContain(`id="${s.id}"`);
  });
});
