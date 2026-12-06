// @vitest-environment jsdom
/**
 * 2026-12-06: the free tools sent crawlers almost no text (production, words in <main> before JavaScript):
 * /solutions/building 161, /solutions/building/takeoff 4 (no h1), /solar-design-studio 178, /hub/solar-ups 145,
 * /hub/ups-lab 588, /solar-genius-pro 538, /hub 482. Each page now mounts its unchanged tool beside a
 * server-rendered guide (components/tools/guides). Pins: one h1, enough server text, a link to the matching
 * service, no typed-in KES amounts, no "authorised dealer", no route loading.tsx, tool still mounted.
 */
import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';

// Client tools are stubbed with a marker: only server-rendered text counts, and the marker proves the tool is mounted.
vi.mock('@/app/(building)/pro-building-suite/ProBuildingSuiteClient', () => ({ default: () => <div data-tool="building-suite" /> }));
vi.mock('@/app/solutions/building/takeoff/TakeoffClient', () => ({ default: () => <div data-tool="takeoff"><h2>Take-off workbench</h2></div> }));
vi.mock('@/app/solar-design-studio/SolarDesignStudioClient', () => ({ default: () => <div data-tool="solar-design-studio" /> }));
vi.mock('@/components/solar-modules/SolarGeniusProV2', () => ({ default: () => <div data-tool="solar-genius-pro" /> }));
vi.mock('@/components/solar-modules/SolarGeniusGlobalBand', () => ({ default: () => null }));
vi.mock('@/components/hub/SolarUpsClient', () => ({ default: () => <div data-tool="solar-ups" /> }));
vi.mock('@/components/hub/UpsLabClient', () => ({ default: () => <div data-tool="ups-lab" /> }));
vi.mock('@/components/forms/QuickInquiryForm', () => ({ default: () => <form data-stub="enquiry" /> }));
vi.mock('@/components/charts/LazyLockedChart', () => ({ default: () => null }));
vi.mock('next/navigation', () => ({ usePathname: () => '/solar-genius-pro', useRouter: () => ({ push: () => {} }), useSearchParams: () => new URLSearchParams() }));

import BuildingPage from '@/app/solutions/building/page';
import TakeoffPage from '@/app/solutions/building/takeoff/page';
import SolarDesignStudioPage from '@/app/solar-design-studio/page';
import SolarGeniusLayout from '@/app/solar-genius-pro/layout';
import SolarGeniusPage from '@/app/solar-genius-pro/page';
import HubPage from '@/app/hub/page';
import UpsLabPage from '@/app/hub/ups-lab/page';
import SolarUpsPage from '@/app/hub/solar-ups/page';

const root = process.cwd();
const code = (f: string) => readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const text = (h: string) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  d.querySelectorAll('script,style,svg').forEach((n) => n.remove());
  d.querySelectorAll('td,th,li,p,h1,h2,h3,h4,a,dt,dd,figcaption,strong,span,div').forEach((n) => n.append(' '));
  return (d.textContent ?? '').replace(/\s+/g, ' ').trim();
};
const words = (t: string) => t.split(' ').filter((w) => /[a-z]/i.test(w)).length;

type Page = { route: string; make: () => JSX.Element; min: number; tool: string; links: string[] };
// Measured 2026-12-06 (server text only, tools stubbed; includes the page's existing text such as the hub chrome
// and B2B bands): building 1451, takeoff 880, studio 1277, SolarGenius 1314, hub 1479, ups-lab 946, solar-ups 825.
// Floors sit just below. TOOLS_DEPTH_MEASURE=1 prints the counts.
const PAGES: Page[] = [
  { route: '/solutions/building', make: () => <BuildingPage />, min: 1400, tool: 'building-suite', links: ['/services/distribution-boards', '/services/plumbing', '/fabrication', '/services/borehole-pumps', '/contact'] },
  { route: '/solutions/building/takeoff', make: () => <TakeoffPage />, min: 850, tool: 'takeoff', links: ['/solutions/building', '/contact'] },
  { route: '/solar-design-studio', make: () => <SolarDesignStudioPage />, min: 1230, tool: 'solar-design-studio', links: ['/solar', '/services/solar-inverters', '/services/solar-energy'] },
  { route: '/solar-genius-pro', make: () => <SolarGeniusLayout><SolarGeniusPage /></SolarGeniusLayout>, min: 1270, tool: 'solar-genius-pro', links: ['/solar', '/services/solar-inverters', '/services/solar-energy'] },
  { route: '/hub', make: () => <HubPage />, min: 1430, tool: 'hub', links: ['/services/ups-systems', '/repair-centre/ups', '/hub/ups-lab', '/hub/simulator'] },
  { route: '/hub/ups-lab', make: () => <UpsLabPage />, min: 900, tool: 'ups-lab', links: ['/services/ups-systems', '/repair-centre/ups'] },
  { route: '/hub/solar-ups', make: () => <SolarUpsPage />, min: 790, tool: 'solar-ups', links: ['/solar', '/services/ups-systems', '/repair-centre/ups', '/services/solar-energy'] },
];

const SOURCES = [
  'components/tools/guides/GuideBlocks.tsx',
  'components/tools/guides/BuildingSuiteGuide.tsx',
  'components/tools/guides/TakeoffGuide.tsx',
  'components/tools/guides/SolarDesignStudioGuide.tsx',
  'components/tools/guides/SolarGeniusGuide.tsx',
  'components/tools/guides/HubGuides.tsx',
  'app/solutions/building/page.tsx',
  'app/solutions/building/takeoff/page.tsx',
  'app/solar-design-studio/page.tsx',
  'app/solar-genius-pro/page.tsx',
  'app/hub/ups-lab/page.tsx',
  'app/hub/solar-ups/page.tsx',
];

describe('tools depth: source rules', () => {
  it('the tool route pages are server components', () => {
    for (const f of ['app/solutions/building/page.tsx', 'app/solutions/building/takeoff/page.tsx', 'app/solar-design-studio/page.tsx', 'app/solar-genius-pro/page.tsx', 'app/hub/page.tsx', 'app/hub/ups-lab/page.tsx', 'app/hub/solar-ups/page.tsx']) {
      expect(readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/^\s*['"]use client['"]/m);
    }
  });
  it('no typed-in KES amounts, no dealer or authorisation claims, no other company named', () => {
    for (const f of SOURCES) {
      const s = code(f);
      expect(s, f).not.toMatch(/KES\s?\d|KSh\.?\s?\d|Ksh\.?\s?\d/i);
      expect(s, f).not.toMatch(/authori[sz]ed (dealer|distributor)|official (dealer|distributor)/i);
      expect(s, f).not.toMatch(/Emerson Electric|PSRA/i);
    }
  });
  it('no route-level loading.tsx wraps these tools in a Suspense fallback', () => {
    for (const d of ['app/solutions', 'app/solutions/building', 'app/solutions/building/takeoff', 'app/solar-design-studio', 'app/solar-genius-pro', 'app/hub', 'app/hub/ups-lab', 'app/hub/solar-ups']) {
      expect(existsSync(path.join(root, d, 'loading.tsx')), d).toBe(false);
    }
  });
  it('the take-off workbench keeps its title as an h2 (the page owns the h1)', () => {
    const s = readFileSync(path.join(root, 'components/qs/TakeoffWorkbench.tsx'), 'utf8');
    expect(s).not.toMatch(/<h1[\s>]/);
    expect(s).toMatch(/<h2 className="text-2xl font-bold">Take-off workbench<\/h2>/);
  });
  it('the take-off route stays noindex (content added, indexing unchanged)', () => {
    expect(readFileSync(path.join(root, 'app/solutions/building/takeoff/page.tsx'), 'utf8')).toMatch(/robots: \{ index: false, follow: false \}/);
  });
  it('/hub title and h1 name the same thing and keep "UPS" and "inverter"', () => {
    const s = readFileSync(path.join(root, 'app/hub/page.tsx'), 'utf8');
    expect(s).toMatch(/title: 'Solar, UPS & Inverter Sizing Tools — Free'/);
    expect(s).toMatch(/title="Solar, UPS & Inverter Sizing Tools"/);
  });
  it('llms.txt lists the indexable tools and not the noindex take-off', () => {
    const l = readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
    for (const u of ['/solutions/building)', '/solar-design-studio)', '/solar-genius-pro)', '/solutions/solar-sizing)', '/hub)', '/hub/ups-lab)', '/hub/solar-ups)']) {
      expect(l, u).toContain(`https://www.emersoneims.com${u}`);
    }
    expect(l).not.toContain('/solutions/building/takeoff');
  });
});

describe('tools depth: rendered server HTML', () => {
  for (const p of PAGES) {
    it(`${p.route}: one h1, at least ${p.min} words, service links, tool mounted`, () => {
      const h = renderToStaticMarkup(p.make());
      expect((h.match(/<h1[\s>]/g) ?? []).length, p.route).toBe(1);
      const t = text(h);
      // eslint-disable-next-line no-console
      if (process.env.TOOLS_DEPTH_MEASURE) console.log(p.route, words(t));
      expect(words(t), p.route).toBeGreaterThanOrEqual(p.min);
      expect(t, p.route).not.toMatch(/NaN|undefined|\[object/);
      expect(t, p.route).not.toMatch(/authori[sz]ed (dealer|distributor)/i);
      for (const l of p.links) expect(h, `${p.route} -> ${l}`).toMatch(new RegExp(`href="${l.replace(/[/?]/g, (c) => `\\${c}`)}"`));
      if (p.tool !== 'hub') expect(h, p.route).toContain(`data-tool="${p.tool}"`);
    });
  }
  it('at most one FAQPage per page', () => {
    for (const p of PAGES) {
      const h = renderToStaticMarkup(p.make());
      expect((h.match(/"@type":"FAQPage"/g) ?? []).length, p.route).toBeLessThanOrEqual(1);
    }
  });
});
