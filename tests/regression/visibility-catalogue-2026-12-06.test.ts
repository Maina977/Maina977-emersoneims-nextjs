/**
 * 2026-12-06 owner: "we have so many products and services that are never mentioned". The machine-readable
 * catalogue (Organization OfferCatalog) and llms.txt named only part of the business, and /warranty, linked
 * from llms.txt, contradicted the owner's warranty terms. Every catalogue entry must be an existing page.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');
// Resolves a URL to an app route, allowing one dynamic [param] folder per segment.
const pageExists = (route: string): boolean => {
  let dirs = [path.join(root, 'app')];
  for (const seg of route.split('/').filter(Boolean)) {
    dirs = dirs.flatMap((d) => {
      const out = existsSync(path.join(d, seg)) ? [path.join(d, seg)] : [];
      try {
        for (const e of readdirSync(d)) if (/^\[[^.]+\]$/.test(e)) out.push(path.join(d, e));
      } catch { /* not a folder */ }
      return out;
    });
  }
  return dirs.some((d) => existsSync(path.join(d, 'page.tsx')));
};

describe('service catalogue', () => {
  const layout = read('app/layout.tsx');
  const more = layout.match(/const MORE_OFFERS[\s\S]*?\];/)?.[0] ?? '';
  const routes = [...more.matchAll(/\['[^']+', '(\/[^']*)'\]/g)].map((m) => m[1]);

  it('lists the offerings beyond the 13 registry services', () => {
    expect(routes.length).toBeGreaterThanOrEqual(16);
    for (const r of ['/voltka', '/generators/used', '/generators/rental', '/generators/spare-parts', '/services/security-systems', '/solutions/high-voltage', '/repair-centre']) {
      expect(routes).toContain(r);
    }
  });
  it('every catalogue entry is an existing page', async () => {
    // /repair-centre/<hub> entries are served by app/repair-centre/[hub]; they must be a real hub slug.
    const { REPAIR_HUBS } = await import('@/lib/repair-centre');
    const hubs = new Set(REPAIR_HUBS.map((h) => `/repair-centre/${h.slug}`));
    for (const r of routes) {
      const ok = existsSync(path.join(root, 'app', r, 'page.tsx')) || hubs.has(r);
      expect(ok, r).toBe(true);
    }
  });
  it('is merged into the OfferCatalog', () => expect(layout).toMatch(/\.\.\.MORE_OFFERS\.map/));
});

describe('llms.txt', () => {
  const llms = read('public/llms.txt');
  const urls = [...new Set([...llms.matchAll(/https:\/\/www\.emersoneims\.com(\/[a-z0-9/-]*)/g)].map((m) => m[1]))];
  it('names every service page', () => {
    for (const r of ['/services/generator-repairs', '/services/motor-rewinding', '/services/ats-changeover', '/services/distribution-boards',
      '/services/borehole-drilling', '/services/borehole-pumps', '/services/plumbing', '/services/hospital-incinerators', '/services/air-conditioning',
      '/services/ac-installation', '/services/solar-inverters', '/services/solar-energy', '/services/electric-fencing', '/services/cctv-installation',
      '/generators/used', '/generators/rental', '/generators/leasing', '/generators/spare-parts', '/generators/installation', '/generators/maintenance']) {
      expect(urls, r).toContain(r);
    }
  });
  it('every link resolves to a page in the app', () => {
    for (const r of urls) expect(pageExists(r), r).toBe(true);
  });
});

describe('/warranty states the owner-confirmed terms', () => {
  const src = read('app/warranty/page.tsx').replace(/\/\*[\s\S]*?\*\//g, '');
  it('2 years on generators sold and 6 months on repairs', () => {
    expect(src).toMatch(/Used generator sets[\s\S]{0,80}2 years/);
    expect(src).toMatch(/Motor rewinding', period: '6 months'/);
    expect(src).toMatch(/All other repairs and services', period: '6 months'/);
  });
  it('no invented prices, durations or addresses', () => {
    expect(src).not.toMatch(/KES|Ksh/);
    expect(src).not.toMatch(/6-12|1 Year|12 months|support@/);
    expect(src).toMatch(/Generator installation workmanship', period: '6 months'/);
  });
  it('is listed in the sitemap', () => expect(read('app/sitemap.ts')).toMatch(/\/warranty`/));
});
