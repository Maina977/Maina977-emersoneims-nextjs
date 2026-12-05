/**
 * Electronic Security division (owner 2026-12-05): electric fencing + CCTV.
 * Owner answers locked in here:
 *   - prices: "Request a quote" only (no KES figure anywhere on the security pages);
 *   - warranty: 6 months workmanship + manufacturer's equipment warranty;
 *   - PSRA registration is being applied for: no licence / registration / certification claim;
 *   - only fencing and CCTV are sold (no access control, gates or alarms pages yet).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { getServiceBySlug, getAllServiceSlugs, SERVICE_CATEGORIES, getRelatedServices } from '@/lib/services/allServices';
import { SERVICE_DIVISIONS } from '@/lib/services/serviceDivisions';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
const SLUGS = ['electric-fencing', 'cctv-installation'] as const;
const services = SLUGS.map((s) => getServiceBySlug(s)!);
const hub = read('app/services/security-systems/page.tsx');
const allText = (s: (typeof services)[number]) => JSON.stringify(s);

describe('security services exist and are wired', () => {
  it('both services are in the registry, in the security category, and in the sitemap source', () => {
    for (const s of services) {
      expect(s, 'service missing').toBeTruthy();
      expect(s.category).toBe('security');
      expect(getAllServiceSlugs()).toContain(s.slug);
    }
    expect(SERVICE_CATEGORIES.some((c) => c.id === 'security')).toBe(true);
    expect(read('app/sitemap.ts')).toContain('/services/security-systems');
  });

  it('related links resolve and the two services link to each other', () => {
    expect(getRelatedServices('electric-fencing').map((s) => s.slug)).toContain('cctv-installation');
    expect(getRelatedServices('cctv-installation').map((s) => s.slug)).toContain('electric-fencing');
  });

  it('menus, footer and the services index reach all three pages', () => {
    const nav = read('components/navigation/TeslaStyleNavigation.tsx');
    const footer = read('components/layout/PremiumFooter.tsx');
    const div = SERVICE_DIVISIONS.find((d) => d.id === 'security')!;
    for (const href of ['/services/security-systems', '/services/electric-fencing', '/services/cctv-installation']) {
      expect(nav, href).toContain(`'${href}'`);
      expect(footer, href).toContain(`'${href}'`);
      expect([div.hub.href, ...div.items.map((i) => i.href)], href).toContain(href);
    }
  });

  it('the hub page and the calculators exist; service pages mount the calculators', () => {
    expect(existsSync(path.join(process.cwd(), 'components/security/SecurityCalculators.tsx'))).toBe(true);
    expect(hub).toMatch(/<SecurityCalculators \/>/);
    expect(read('app/services/[service]/page.tsx')).toMatch(/service\.category === 'security'[\s\S]*<SecurityCalculators/);
  });
});

describe('owner rules', () => {
  it('no prices: every tier and range is quote-only, and no KES figure appears', () => {
    for (const s of services) {
      expect(s.priceRange).not.toMatch(/\d/);
      expect(s.startingPrice).not.toMatch(/\d/);
      for (const t of s.pricingTiers) expect(t.price, `${s.slug} ${t.name}`).toBe('Request a quote');
      expect(allText(s)).not.toMatch(/KES|Ksh|KSh|\bsh\s?\d/i);
    }
    expect(hub).not.toMatch(/KES|Ksh/);
  });

  it('structured data never publishes a text "price"', () => {
    const page = read('app/services/[service]/page.tsx');
    expect(page).toMatch(/function pricedTiers/);
    expect(page).toMatch(/pricedTiers\(service\)\.length/);
  });

  it('warranty is 6 months workmanship plus the manufacturer’s warranty, never 2 years', () => {
    for (const s of services) {
      expect(s.warranties.join(' ')).toMatch(/6 months workmanship/);
      expect(s.warranties.join(' ')).toMatch(/[Mm]anufacturer/);
      expect(allText(s)).not.toMatch(/2[- ]year|two[- ]year|12 months/i);
    }
    expect(hub).toMatch(/six months on installations and repairs/);
  });

  it('no PSRA / licence / certification / dealership claim', () => {
    const claim = /PSRA|licensed|licenced|registered with|accredited|certified|authori[sz]ed (dealer|distributor|installer)|official (dealer|partner)/i;
    for (const s of services) {
      expect(allText(s)).not.toMatch(claim);
      expect(s.certifications).toEqual([]);
    }
    expect(hub.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(claim);
  });

  it('only fencing and CCTV are offered (no access control, gates or alarm-system pages)', () => {
    for (const slug of ['access-control', 'gate-automation', 'intruder-alarms', 'fire-alarm-systems']) {
      expect(getServiceBySlug(slug)).toBeUndefined();
      expect(existsSync(path.join(process.cwd(), 'app/services', slug))).toBe(false);
    }
  });

  it('no fabricated social proof', () => {
    for (const s of services) expect(s.testimonials).toEqual([]);
  });
});
