/**
 * SEO recovery, 2026-12-04: the place-template route families answer 410 Gone
 * (middleware guard 0-T). Plan steps 1-3 of SEO-DIAGNOSIS.md, owner-approved.
 *
 * What this file proves, by running the real middleware:
 *   1. All 433 sitemap URLs pass through exactly as before (200 + next), for a
 *      browser and for Googlebot alike.
 *   2. Every URL of every family, enumerated from the same registries the
 *      routes build from, answers 410 + X-Robots-Tag: noindex, apart from the
 *      fifteen sitemap towns (kept) and eight brand x county URLs with real
 *      Search Console clicks (one 301 hop to a sitemap URL).
 *   3. The 775 template URLs in the 2026-12-04 Search Console Pages export
 *      answer 410 or the single 301 (or are one of the kept sitemap towns).
 *   4. The middleware and scripts/template-410-families.mjs agree.
 *   5. The set of template-family URLs that can serve 200 is a subset of the
 *      sitemap, and no new dynamic route appears without review.
 *   6. The hub pages that used to link into the families no longer do.
 *   7. No page can emit Review / AggregateRating markup (E.5 of the diagnosis).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { NextRequest } from 'next/server';
import {
  classifyTemplatePath,
  isRemovedTemplatePath,
  KEEP_LOCATION_TOWNS,
  BRAND_COUNTY_REDIRECTS,
  EA_COUNTRY_SLUGS,
} from '../../scripts/template-410-families.mjs';
import { readAllowlist } from '../../scripts/kenya-guard.mjs';
import { MAJOR_TOWN_SLUGS } from '@/lib/seo/majorTowns';
import { getAllBrandSlugs } from '@/lib/data/generator-brands';
import { getAllSectorSlugs } from '@/lib/data/target-sectors';
import { getAllCounties } from '@/lib/data/kenya-locations';
import { getAllCountrySlugs, getCitySlugsForCountry } from '@/lib/data/east-africa-locations';

const ROOT = path.resolve(__dirname, '..', '..');
const FIX = path.join(ROOT, 'tests', 'fixtures', 'seo-recovery-2026-12-04');
const readLines = (f: string) => fs.readFileSync(path.join(FIX, f), 'utf8').split(/\r?\n/).filter(Boolean);
const MW_SRC = fs.readFileSync(path.join(ROOT, 'middleware.ts'), 'utf8');

const SITEMAP_PATHS = readLines('sitemap-paths.txt');
const GSC_TEMPLATE_PATHS = readLines('gsc-template-paths.txt');

const UAS = {
  browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
};

type MW = (req: NextRequest) => Response;
let middleware: MW;
let ip = 0;
/** A fresh client IP per request, so the in-memory rate limiter never interferes. */
function call(p: string, ua: string): Response {
  ip++;
  const addr = `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}`;
  return middleware(new NextRequest(`https://www.emersoneims.com${p}`, {
    headers: { 'user-agent': ua, 'x-forwarded-for': addr, host: 'www.emersoneims.com' },
  }));
}

beforeAll(async () => {
  middleware = (await import('@/middleware')).middleware as unknown as MW;
});

function expectGone(p: string) {
  for (const [who, ua] of Object.entries(UAS)) {
    const res = call(p, ua);
    expect(res.status, `${who} ${p}`).toBe(410);
    expect(res.headers.get('X-Robots-Tag'), `${who} ${p}`).toBe('noindex');
    expect(res.headers.get('location'), `${who} ${p}`).toBeNull();
  }
}

/** Every URL each family's route could serve before 2026-12-04. */
function familyUrls() {
  const counties = getAllCounties().map((c) => c.slug);
  const brands = getAllBrandSlugs();
  const sectors = getAllSectorSlugs();
  const sectorCounty = sectors.flatMap((s) => counties.map((c) => `/sectors/${s}/kenya/${c}`));
  const brandCounty = brands.flatMap((b) => counties.map((c) => `/brands/${b}/kenya/${c}`));
  const kenyaSub = [...readAllowlist(MW_SRC).entries].map((k) => `/kenya/${k}`);
  const setFrom = (name: string) => {
    const m = new RegExp(`const ${name} = new Set\\(\\[([^\\]]*)\\]\\)`).exec(MW_SRC);
    if (!m) throw new Error(`${name} not found in middleware.ts`);
    return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  };
  const realLocOne = setFrom('REAL_LOC_ONE');
  const okLoc = setFrom('OK_LOC');
  const okSvc = setFrom('OK_SVC');
  const towns = realLocOne.map((l) => `/locations/${l}`);
  const townService = okLoc.flatMap((l) => okSvc.map((s) => `/locations/${l}/${s}`));
  const eaCity = getAllCountrySlugs().flatMap((c) => getCitySlugsForCountry(c).map((city) => `/${c}/${city}`));
  return { sectorCounty, brandCounty, kenyaSub, towns, townService, eaCity, counties, brands, sectors };
}

describe('sitemap URLs are untouched', () => {
  it('the fixture is the 433-URL live sitemap of 2026-12-04, and app/sitemap.ts still emits exactly it', async () => {
    expect(SITEMAP_PATHS.length).toBe(433);
    const sitemap = (await import('@/app/sitemap')).default;
    const now = sitemap().map((e) => new URL(e.url).pathname.replace(/(.)\/$/, '$1'));
    expect(new Set(now)).toEqual(new Set(SITEMAP_PATHS));
  });

  it('no sitemap URL is in a removed family; the 15 kept towns are exactly the sitemap towns', () => {
    expect(SITEMAP_PATHS.filter(isRemovedTemplatePath)).toEqual([]);
    const kept = SITEMAP_PATHS.filter((p) => classifyTemplatePath(p)?.action === 'keep');
    expect(kept.sort()).toEqual(KEEP_LOCATION_TOWNS.map((t) => `/locations/${t}`).sort());
    expect([...KEEP_LOCATION_TOWNS].sort()).toEqual([...MAJOR_TOWN_SLUGS].sort());
  });

  it('every sitemap URL passes the middleware (200, next) for a browser and for Googlebot alike', () => {
    const bad: string[] = [];
    for (const p of SITEMAP_PATHS) {
      const a = call(p, UAS.browser);
      const b = call(p, UAS.googlebot);
      for (const [who, r] of [['browser', a], ['googlebot', b]] as const) {
        if (r.status !== 200 || r.headers.get('x-middleware-next') !== '1' || r.headers.get('location')) {
          bad.push(`${who} ${p} -> ${r.status} ${r.headers.get('location') ?? ''}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('template families answer 410 Gone (guard 0-T)', () => {
  const fam = familyUrls();

  it('family sizes match the diagnosis (C.1)', () => {
    expect(fam.sectorCounty.length).toBe(1269);
    expect(fam.brandCounty.length).toBe(799);
    expect(fam.kenyaSub.length).toBe(2978);
    expect(fam.towns.length).toBe(567);
    expect(fam.townService.length).toBe(208);
    expect(fam.eaCity.length).toBe(68);
  });

  it('F1 sector x county: all 1,269 answer 410', () => {
    fam.sectorCounty.forEach(expectGone);
  });

  it('F2 brand x county: 791 answer 410, the 8 with clicks 301 once to their brand page', () => {
    const redirects = Object.keys(BRAND_COUNTY_REDIRECTS);
    expect(redirects.length).toBe(8);
    for (const p of fam.brandCounty) {
      if (redirects.includes(p)) continue;
      expectGone(p);
    }
    for (const [from, to] of Object.entries(BRAND_COUNTY_REDIRECTS)) {
      expect(fam.brandCounty).toContain(from);
      expect(SITEMAP_PATHS, `${to} must be a sitemap URL`).toContain(to);
      for (const ua of Object.values(UAS)) {
        const res = call(from, ua);
        expect(res.status, from).toBe(301);
        expect(new URL(res.headers.get('location')!).pathname, from).toBe(to);
        // Single hop: the target itself passes straight through.
        const next = call(to, ua);
        expect(next.status, to).toBe(200);
        expect(next.headers.get('x-middleware-next'), to).toBe('1');
      }
    }
  });

  it('the eight redirects are exactly the brand x county URLs in templateIndexProtected.json', async () => {
    const protectedList = (await import('@/lib/seo/templateIndexProtected.json')).default as string[];
    expect(protectedList.filter((p) => /^\/brands\/[^/]+\/kenya\//.test(p)).sort()).toEqual(Object.keys(BRAND_COUNTY_REDIRECTS).sort());
  });

  it('F3 /kenya/<county>/<...>: all 2,978 formerly allowlisted sub-pages and the deeper tiers answer 410; the 47 hubs pass', () => {
    fam.kenyaSub.forEach(expectGone);
    ['/kenya/kilifi/malindi/pioneer-malindi-beach/ac-gas-refill', '/kenya/nairobi/zzz', '/kenya/nairobi/westlands/generators'].forEach(expectGone);
    for (const c of fam.counties) {
      const r = call(`/kenya/${c}`, UAS.googlebot);
      expect(r.status, c).toBe(200);
    }
  });

  it('F4 /locations: 552 towns and 208 town x service answer 410; the 15 sitemap towns pass', () => {
    const keep = new Set(KEEP_LOCATION_TOWNS.map((t) => `/locations/${t}`));
    let gone = 0;
    for (const p of fam.towns) {
      if (keep.has(p)) continue;
      expectGone(p);
      gone++;
    }
    expect(gone).toBe(552);
    fam.townService.forEach(expectGone);
    for (const t of KEEP_LOCATION_TOWNS) {
      expectGone(`/locations/${t}/generators`);
      for (const ua of Object.values(UAS)) expect(call(`/locations/${t}`, ua).status, t).toBe(200);
    }
  });

  it('F5 East Africa city pages: all 68 answer 410; the /east-africa hubs pass', () => {
    fam.eaCity.forEach(expectGone);
    expect([...getAllCountrySlugs()].sort()).toEqual([...EA_COUNTRY_SLUGS].sort());
    for (const p of ['/east-africa', '/east-africa/tanzania', '/east-africa/uganda', '/east-africa/rwanda']) {
      expect(call(p, UAS.googlebot).status, p).toBe(200);
    }
  });

  it('the hubs of the families keep answering as before', () => {
    for (const p of ['/brands', '/sectors', '/kenya', '/locations', ...fam.brands.map((b) => `/brands/${b}`), ...fam.sectors.map((s) => `/sectors/${s}`)]) {
      expect(call(p, UAS.browser).status, p).toBe(200);
    }
  });

  it('the 775 template URLs in the 2026-12-04 Search Console Pages export: 410, one 301, or a kept sitemap town', () => {
    expect(GSC_TEMPLATE_PATHS.length).toBe(775);
    const tally: Record<string, number> = {};
    for (const p of GSC_TEMPLATE_PATHS) {
      const c = classifyTemplatePath(p)!;
      for (const ua of Object.values(UAS)) {
        const r = call(p, ua);
        if (c.action === 'keep') {
          expect(SITEMAP_PATHS, p).toContain(p);
          expect(r.status, p).toBe(200);
        } else if (c.action === 'redirect') {
          expect(r.status, p).toBe(301);
        } else {
          expect(r.status, p).toBe(410);
        }
      }
      tally[c.action] = (tally[c.action] ?? 0) + 1;
    }
    expect(tally).toEqual({ gone: 762, redirect: 8, keep: 5 });
  });

  it('middleware and scripts/template-410-families.mjs agree on every family URL', () => {
    const all = [...fam.sectorCounty, ...fam.brandCounty, ...fam.kenyaSub, ...fam.towns, ...fam.townService, ...fam.eaCity];
    const disagree: string[] = [];
    for (const p of all) {
      const c = classifyTemplatePath(p);
      const r = call(p, UAS.googlebot);
      const mw = r.status === 410 ? 'gone' : r.status === 301 ? 'redirect' : 'keep';
      if (!c || c.action !== mw) disagree.push(`${p} script=${c?.action} middleware=${mw}`);
    }
    expect(disagree).toEqual([]);
  });

  it('servable template-family URLs are a subset of the sitemap (15 of 5,889)', () => {
    const all = [...fam.sectorCounty, ...fam.brandCounty, ...fam.kenyaSub, ...fam.towns, ...fam.townService, ...fam.eaCity];
    expect(all.length).toBe(5889);
    const servable = all.filter((p) => call(p, UAS.googlebot).status === 200);
    expect(servable.length).toBe(15);
    expect(servable.filter((p) => !SITEMAP_PATHS.includes(p))).toEqual([]);
  });
});

describe('build guard', () => {
  /*
   * A NEW dynamic page route is how a template family comes back. Each route
   * below was reviewed on 2026-12-04; the five families marked are answered
   * 410 by guard 0-T. Adding one means reviewing it against the doorway rules
   * (SEO-DIAGNOSIS.md, "FORBIDDEN") and adding it here on purpose.
   */
  const REVIEWED_DYNAMIC_ROUTES = [
    'app/[country]/[city]/page.tsx', // F5, 410
    'app/blog/[slug]/page.tsx',
    'app/brands/[brand]/kenya/[location]/page.tsx', // F2, 410
    'app/brands/[brand]/page.tsx',
    'app/faults/[code]/page.tsx',
    'app/faults/engine/[brand]/page.tsx',
    'app/faults/plant/[brand]/page.tsx',
    'app/generator-problems/[problem]/page.tsx',
    'app/generators/sizes/[size]/page.tsx',
    'app/generators/spare-parts/[category]/page.tsx',
    'app/generators/spare-parts/engine/[engine]/page.tsx',
    'app/industries/[industry]/page.tsx',
    'app/kenya/[county]/[...slug]/page.tsx', // F3, 410
    'app/kenya/[county]/page.tsx',
    'app/locations/[location]/[service]/page.tsx', // F4, 410
    'app/locations/[location]/page.tsx', // F4, 410 except the 15 sitemap towns
    'app/pricing/[slug]/page.tsx',
    'app/repair-centre/[hub]/[slug]/page.tsx',
    'app/repair-centre/[hub]/page.tsx',
    'app/sectors/[sector]/kenya/[location]/page.tsx', // F1, 410
    'app/sectors/[sector]/page.tsx',
    'app/services/[service]/page.tsx',
    'app/solutions/[slug]/page.tsx',
  ];

  it('no unreviewed dynamic page route exists', () => {
    const found: string[] = [];
    (function walk(d: string) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/^page\.(t|j)sx?$/.test(e.name)) {
          const rel = path.relative(ROOT, p).split(path.sep).join('/');
          if (rel.includes('[')) found.push(rel);
        }
      }
    })(path.join(ROOT, 'app'));
    expect(found.sort()).toEqual([...REVIEWED_DYNAMIC_ROUTES].sort());
  });

  it('guard 0-T runs before every other routing guard and the crawler fast-path', () => {
    const t = MW_SRC.indexOf('// 0-T. TEMPLATE ROUTE FAMILIES');
    expect(t).toBeGreaterThan(0);
    for (const later of ['// 0a-pre.', '// 0b.', '// 0g.', '// 0c.', 'isVerifiedCrawler(userAgent)']) {
      const i = MW_SRC.indexOf(later, t);
      expect(i, later).toBeGreaterThan(t);
    }
    // No user-agent test inside the guard: Googlebot and users get the same answer.
    const block = MW_SRC.slice(t, MW_SRC.indexOf('// 0a-pre.'));
    expect(block).not.toMatch(/userAgent|user-agent|isVerifiedCrawler|clientIP/);
  });

  it('check-duplication.mjs fails the build when guard 0-T is removed', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seo410-'));
    try {
      const script = path.join(ROOT, 'scripts', 'check-duplication.mjs');
      fs.writeFileSync(path.join(tmp, 'middleware.ts'), MW_SRC.replace('// 0-T. TEMPLATE ROUTE FAMILIES', '// removed'));
      const bad = spawnSync(process.execPath, [script], { cwd: tmp, encoding: 'utf8' });
      expect(bad.status).toBe(1);
      expect(bad.stderr).toMatch(/guard 0-T is missing/);
      fs.writeFileSync(path.join(tmp, 'middleware.ts'), MW_SRC.replace(/status: 410,(\s+headers: \{\s+'X-Robots-Tag': 'noindex',\s+'Content-Type': 'text\/html)/, 'status: 200,$1'));
      const weak = spawnSync(process.execPath, [script], { cwd: tmp, encoding: 'utf8' });
      expect(weak.status).toBe(1);
      fs.writeFileSync(path.join(tmp, 'middleware.ts'), MW_SRC);
      const good = spawnSync(process.execPath, [script], { cwd: tmp, encoding: 'utf8' });
      expect(good.status, good.stderr).toBe(0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('no internal link points at a removed URL', () => {
  /** Source files whose links render only on pages that now answer 410. */
  const UNREACHABLE = [
    'app/brands/[brand]/kenya/[location]/page.tsx',
    'app/sectors/[sector]/kenya/[location]/page.tsx',
    'app/kenya/[county]/[...slug]/page.tsx',
    'app/locations/[location]/[service]/page.tsx',
    'app/[country]/[city]/page.tsx',
  ];

  function sourceFiles(): string[] {
    const out: string[] = [];
    for (const top of ['app', 'components']) {
      (function walk(d: string) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) walk(p);
          else if (/\.(tsx|ts)$/.test(e.name)) out.push(path.relative(ROOT, p).split(path.sep).join('/'));
        }
      })(path.join(ROOT, top));
    }
    return out.filter((f) =>
      !UNREACHABLE.includes(f) && !ONLY_USED_BY_UNREACHABLE.includes(f) && !f.startsWith('app/api/') && f !== 'app/sitemap.ts');
  }

  /** Components imported only by the unreachable routes above (asserted below). */
  const ONLY_USED_BY_UNREACHABLE = ['components/seo/LocationServiceSchema.tsx'];

  it('components excluded as unreachable are imported only by 410 routes', () => {
    for (const c of ONLY_USED_BY_UNREACHABLE) {
      const name = path.basename(c).replace(/\.tsx$/, '');
      const importers: string[] = [];
      for (const top of ['app', 'components', 'lib']) {
        (function walk(d: string) {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) { walk(p); continue; }
            if (!/\.(tsx|ts)$/.test(e.name)) continue;
            const rel = path.relative(ROOT, p).split(path.sep).join('/');
            if (rel === c) continue;
            if (fs.readFileSync(p, 'utf8').includes(`/${name}'`)) importers.push(rel);
          }
        })(path.join(ROOT, top));
      }
      expect(importers.length, c).toBeGreaterThan(0);
      expect(importers.every((f) => UNREACHABLE.includes(f)), importers.join(', ')).toBe(true);
    }
  });

  it('no literal href, Link or schema URL names a 410 or redirected template URL', () => {
    const hits: string[] = [];
    for (const f of sourceFiles()) {
      const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
      for (const m of src.matchAll(/["'`](?:https:\/\/www\.emersoneims\.com)?(\/[a-z0-9][a-z0-9\-/]*)["'`]/g)) {
        if (isRemovedTemplatePath(m[1])) hits.push(`${f}: ${m[1]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('no data or lib module (menus, link lists) names a 410 or redirected template URL', () => {
    // The two index-policy lists name template URLs by design; they are data
    // for lib/seo/templateIndexPolicy.ts, never rendered as links.
    const POLICY_LISTS = ['lib/seo/templateIndexProtected.json', 'lib/seo/locationKeepIndexed.json'];
    const hits: string[] = [];
    for (const top of ['lib', 'data', 'hooks', 'config']) {
      const dir = path.join(ROOT, top);
      if (!fs.existsSync(dir)) continue;
      (function walk(d: string) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) { walk(p); continue; }
          if (!/\.(tsx|ts|json|js|mjs)$/.test(e.name)) continue;
          const rel = path.relative(ROOT, p).split(path.sep).join('/');
          if (POLICY_LISTS.includes(rel)) continue;
          const src = fs.readFileSync(p, 'utf8');
          for (const m of src.matchAll(/["'`](?:https:\/\/www\.emersoneims\.com)?(\/[a-z0-9][a-z0-9\-/]*)["'`]/g)) {
            if (isRemovedTemplatePath(m[1])) hits.push(`${rel}: ${m[1]}`);
          }
        }
      })(dir);
    }
    expect(hits).toEqual([]);
  });

  it('no template-literal href builds a URL inside a removed family', () => {
    const PATTERNS: [RegExp, string][] = [
      [/\/brands\/\$\{[^}]+\}\/kenya\//, 'brand x county'],
      [/\/sectors\/\$\{[^}]+\}\/kenya\//, 'sector x county'],
      [/\/kenya\/\$\{[^}]+\}\/\$\{/, 'kenya county sub-page'],
      [/\/kenya\/[a-z-]+\/\$\{/, 'kenya county sub-page'],
      [/\/locations\/\$\{[^}]+\}\/\$\{/, 'town x service'],
      // /<country>/<city> built from two variables (the footer and the site
      // directory both carried East Africa city links this way until 2026-12-04).
      [/href[=:]\s*\{?\s*[`'"]\/\$\{[^}]+\}\/\$\{/, 'root /<a>/<b> link (East Africa city)'],
    ];
    const hits: string[] = [];
    for (const f of sourceFiles()) {
      // Dormant component, rendered nowhere (asserted below).
      if (f === 'components/east-africa/EastAfricaCityLinks.tsx') continue;
      const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
      lines.forEach((line, i) => {
        for (const [re, what] of PATTERNS) if (re.test(line)) hits.push(`${f}:${i + 1} ${what}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it('every remaining /locations/${...} link is limited to the fifteen kept towns', () => {
    const REVIEWED: Record<string, number> = {
      // MAJOR_TOWN_SLUGS.map(town => `/locations/${town}`)
      'app/locations/page.tsx': 1,
      // generateMetadata path and the self-canonical of a kept town (not
      // links), the majorTowns-guarded town link, the majorTowns-guarded
      // "nearby areas" link
      'app/locations/[location]/page.tsx': 4,
    };
    const found: Record<string, number> = {};
    for (const f of sourceFiles()) {
      const n = (fs.readFileSync(path.join(ROOT, f), 'utf8').match(/\/locations\/\$\{/g) || []).length;
      if (n) found[f] = n;
    }
    expect(found).toEqual(REVIEWED);
    const town = fs.readFileSync(path.join(ROOT, 'app/locations/[location]/page.tsx'), 'utf8');
    expect(town.match(/MAJOR_TOWN_SLUGS as readonly string\[\]\)\.includes\(/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('the East Africa city-link grid is rendered nowhere', () => {
    const users = sourceFiles().filter((f) =>
      f !== 'components/east-africa/EastAfricaCityLinks.tsx' &&
      /EastAfricaCityLinks/.test(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')),
    );
    expect(users).toEqual([]);
  });
});

describe('no Review or AggregateRating markup (diagnosis E.5)', () => {
  /*
   * Google treats review markup a business publishes about itself as
   * self-serving and ineligible; invented ratings are structured-data spam.
   * The three builders that could emit it (ReviewSchema,
   * ProductWithReviewsSchema, EnhancedSchemaMarkup ProductSchema) are kept in
   * git but must stay unused. The only review source on the site is the real
   * Google Business Profile reviews API (app/api/reviews/google +
   * components/reviews), which renders visible text and no JSON-LD.
   */
  const DEFINITIONS = ['components/seo/StructuredData.tsx', 'components/seo/EnhancedSchemaMarkup.tsx'];
  const GOOGLE_REVIEWS_SOURCE = /^(app\/api\/reviews\/google\/|components\/reviews\/)/;

  function codeFiles(): string[] {
    const out: string[] = [];
    for (const top of ['app', 'components', 'lib', 'data', 'hooks']) {
      const dir = path.join(ROOT, top);
      if (!fs.existsSync(dir)) continue;
      (function walk(d: string) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) walk(p);
          else if (/\.(tsx|ts|mjs|js|json)$/.test(e.name)) out.push(path.relative(ROOT, p).split(path.sep).join('/'));
        }
      })(dir);
    }
    return out;
  }

  /** Remove comments, so documentation of the removal does not count as markup. */
  const stripComments = (s: string) =>
    s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

  it('no code outside the two dormant builders emits aggregateRating, reviewRating or a Review node', () => {
    const hits: string[] = [];
    for (const f of codeFiles()) {
      if (DEFINITIONS.includes(f) || GOOGLE_REVIEWS_SOURCE.test(f)) continue;
      const src = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'));
      if (/aggregateRating|AggregateRating|reviewRating|["']@type["']\s*:\s*["']Review["']/.test(src)) hits.push(f);
    }
    expect(hits).toEqual([]);
  });

  it('the dormant review builders are imported nowhere', () => {
    const hits: string[] = [];
    for (const f of codeFiles()) {
      if (DEFINITIONS.includes(f) || f.endsWith('.json')) continue;
      const src = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'));
      // Capture only an import clause (names, braces, commas, `* as`, `type`),
      // so the match cannot run on across unrelated statements.
      for (const m of src.matchAll(/\bimport\s+([\w$*{},\s]+?)\s+from\s+['"]([^'"]+)['"]/g)) {
        const [, what, from] = m;
        if (/StructuredData$/.test(from) && /\b(ReviewSchema|ProductWithReviewsSchema)\b|\*\s+as/.test(what)) hits.push(`${f}: ${what.trim()}`);
        if (/EnhancedSchemaMarkup$/.test(from) && /\bProductSchema\b|\*\s+as|^[A-Za-z_]/.test(what.trim())) hits.push(`${f}: ${what.trim()}`);
      }
      // Dynamic imports: the default StructuredData renderer is allowed (the
      // PerformanceProvider lazy-loads it for an Organization node); picking a
      // review builder off the module, or loading EnhancedSchemaMarkup, is not.
      if (/import\(\s*['"][^'"]*EnhancedSchemaMarkup['"]\s*\)/.test(src)) hits.push(`${f}: dynamic import of EnhancedSchemaMarkup`);
      if (/import\(\s*['"][^'"]*StructuredData['"]\s*\)/.test(src) && /\b(ReviewSchema|ProductWithReviewsSchema)\b/.test(src)) {
        hits.push(`${f}: dynamic import of a review builder`);
      }
    }
    expect(hits).toEqual([]);
  });
});
