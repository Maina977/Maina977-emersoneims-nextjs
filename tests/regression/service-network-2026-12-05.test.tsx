/**
 * /service-network and the county coverage line (owner-approved 2026-12-05).
 *
 * Proves: the page renders the owner-confirmed facts (8 mobile workshops,
 * partner workshops in every county, 3-12 hours, 24-hour command centre on
 * 0768 860 665), names no partner workshop and claims no past job; every one of
 * the 47 counties maps to exactly one of the 8 regions; the sitemap lists the
 * page with a real lastmod; it is self-canonical and passes the middleware;
 * and each county hub carries its own region's line and nothing else does.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';
import ServiceNetworkPage, { metadata } from '@/app/service-network/page';
import CountyPage from '@/app/kenya/[county]/page';
import { getAllCounties } from '@/lib/data/kenya-locations';
import {
  COUNTY_SERVICE_REGION,
  SERVICE_REGIONS,
  countiesInRegion,
  MOBILE_WORKSHOP_COUNT,
} from '@/lib/business/serviceNetwork';
import { visibleText } from '../utils/shingleOverlap';

const ROOT = path.resolve(__dirname, '..', '..');

describe('county to region map', () => {
  it('maps every one of the 47 counties to exactly one of the 8 regions', () => {
    expect(SERVICE_REGIONS).toHaveLength(8);
    expect(MOBILE_WORKSHOP_COUNT).toBe(SERVICE_REGIONS.length);
    const slugs = getAllCounties().map((c) => c.slug);
    expect(slugs).toHaveLength(47);
    const listed = SERVICE_REGIONS.flatMap((r) => countiesInRegion(r));
    expect(listed).toHaveLength(47); // no county in two regions
    expect(new Set(listed)).toEqual(new Set(slugs)); // and none missing or misspelt
    for (const s of slugs) expect(SERVICE_REGIONS, s).toContain(COUNTY_SERVICE_REGION[s]);
  });

  it('uses the former-province groupings the owner confirmed', () => {
    expect(COUNTY_SERVICE_REGION['marsabit']).toBe('Eastern');
    expect(COUNTY_SERVICE_REGION['kajiado']).toBe('Rift Valley');
    expect(COUNTY_SERVICE_REGION['garissa']).toBe('North Eastern');
    expect(COUNTY_SERVICE_REGION['taita-taveta']).toBe('Coast');
  });
});

describe('/service-network page', () => {
  const html = renderToStaticMarkup(<ServiceNetworkPage />);
  const text = visibleText(html).replace(/\s+/g, ' ');

  it('renders the confirmed facts, one h1 and the approved heading', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(text).toContain('Service anywhere in Kenya, coordinated 24 hours a day');
    expect(text).toContain('0768 860 665');
    expect(text).toMatch(/8 mobile workshops/);
    expect(text).toMatch(/electrician and a mechanical engineer/);
    expect(text).toMatch(/partner workshops in every county/);
    expect(text).toMatch(/3 to 12 hours/);
    expect(text).toMatch(/under 4 hours/);
    for (const r of SERVICE_REGIONS) expect(text).toContain(`${r} mobile workshop`);
    expect(html).toContain('href="tel:+254768860665"');
    expect(html).toContain('https://wa.me/254768860665');
  });

  it('names no partner workshop, claims no past job and posts nowhere', () => {
    expect(text).not.toMatch(/partner(ed)? (workshop )?(called|named)|in partnership with|\bLtd\b|Limited|Enterprises/i);
    expect(text).not.toMatch(/\b(we|our team) (fixed|repaired|restored|attended)\b/i);
    expect(html).not.toMatch(/<form|\/api\/contact/);
  });

  it('carries only honest structured data: no rating, review or second business', () => {
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(ld).toHaveLength(1);
    const json = ld[0];
    expect(json).not.toMatch(/Rating|Review|PostalAddress|"LocalBusiness"/);
    const graph = JSON.parse(json)['@graph'];
    const svc = graph.find((n: { '@type': string }) => n['@type'] === 'Service');
    expect(svc.provider).toEqual({ '@id': 'https://www.emersoneims.com/#organization' });
    expect(svc.areaServed).toEqual({ '@type': 'Country', name: 'Kenya' });
  });

  it('is self-canonical with the approved title and description', () => {
    expect(metadata.alternates?.canonical).toBe('https://www.emersoneims.com/service-network');
    expect(metadata.title).toEqual({
      // Shortened 2026-12-12 (Bing Site Scan: title too long, 92 characters); same facts.
      absolute: 'Nationwide Generator, Solar & Electrical Service, Kenya 24h',
    });
    expect(metadata.description).toBe(
      'One number for all 47 counties. Our 24-hour command centre dispatches 8 mobile workshops and partner workshops across Kenya, on site in 3–12 hours.',
    );
  });

  it('uses the three owner work photos and links only to existing pages', () => {
    for (const f of ['IMG-20260111-WA0001.jpg', 'IMG_20250513_133152.jpg', 'IMG_20240517_124515_040.jpg']) {
      // Plain src under the test setup's next/image stub, /_next/image?url= otherwise.
      const src = `/images/work-photos/${f}`;
      expect(html.includes(src) || html.includes(encodeURIComponent(src)), f).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'images', 'work-photos', f)), f).toBe(true);
    }
    const sitemapPaths = fs
      .readFileSync(path.join(ROOT, 'tests', 'fixtures', 'seo-recovery-2026-12-04', 'sitemap-paths.txt'), 'utf8')
      .split(/\r?\n/)
      .filter(Boolean);
    const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(8);
    for (const h of hrefs) expect(sitemapPaths, h).toContain(h);
  });
});

describe('sitemap and middleware', () => {
  it('lists /service-network once, with the recorded lastmod', async () => {
    const sitemap = (await import('@/app/sitemap')).default;
    const hits = sitemap().filter((e) => e.url === 'https://www.emersoneims.com/service-network');
    expect(hits).toHaveLength(1);
    expect((hits[0].lastModified as Date).toISOString().slice(0, 10)).toBe('2026-12-05');
  }, 30_000);

  it('passes through the middleware for a browser and for Googlebot', async () => {
    const { middleware } = await import('@/middleware');
    let ip = 200;
    for (const ua of [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    ]) {
      ip++;
      const res = (middleware as unknown as (r: NextRequest) => Response)(
        new NextRequest('https://www.emersoneims.com/service-network', {
          headers: { 'user-agent': ua, 'x-forwarded-for': `10.9.9.${ip}`, host: 'www.emersoneims.com' },
        }),
      );
      expect(res.status, ua).toBe(200);
      expect(res.headers.get('x-middleware-next'), ua).toBe('1');
    }
  });

  it('the footer links the page', () => {
    const src = fs.readFileSync(path.join(ROOT, 'components', 'layout', 'PremiumFooter.tsx'), 'utf8');
    expect(src).toContain("href: '/service-network'");
  });
});

describe('county coverage line', () => {
  it('each county hub names its own region, county, window and command centre, and links the network page', async () => {
    for (const c of getAllCounties()) {
      const html = renderToStaticMarkup(await CountyPage({ params: Promise.resolve({ county: c.slug }) }));
      const block = /<aside[^>]*data-coverage-line[^>]*>([\s\S]*?)<\/aside>/.exec(html);
      expect(block, c.slug).not.toBeNull();
      const t = visibleText(block![1]).replace(/\s+/g, ' ');
      expect(t, c.slug).toContain(`Served by our ${COUNTY_SERVICE_REGION[c.slug]} mobile workshop`);
      expect(t, c.slug).toContain(`partner workshop in ${c.name} County`);
      expect(t, c.slug).toContain('on site within 3–12 hours');
      expect(t, c.slug).toContain('24-hour command centre 0768 860 665');
      expect(block![1], c.slug).toContain('href="/service-network"');
      expect(t.split(/\s+/).length, `${c.slug}: keep it short`).toBeLessThanOrEqual(40);
    }
  }, 120_000);

  it('is not added to any other page family', { timeout: 30_000 }, () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && fs.readFileSync(p, 'utf8').includes('data-coverage-line')) {
          hits.push(path.relative(ROOT, p).replace(/\\/g, '/'));
        }
      }
    };
    walk(path.join(ROOT, 'app'));
    walk(path.join(ROOT, 'components'));
    expect(hits).toEqual(['app/kenya/[county]/page.tsx']);
  });
});
