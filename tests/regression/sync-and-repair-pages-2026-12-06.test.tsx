/**
 * 2026-12-06 owner: customers searching for generator synchronisation and for inverter / UPS repair
 * must find and contact us. This keeps the new /services/generator-synchronisation page and the
 * repair-service sections on /repair-centre/inverters and /repair-centre/ups server-rendered, deep,
 * inside the claim rules (no brand authorisation, no prices, 6-month repair warranty) and wired into
 * the sitemap, llms.txt, the Organization catalogue and the middleware allow-list.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import SyncPage, { metadata as syncMeta } from '@/app/services/generator-synchronisation/page';
import HubPage, { generateMetadata as hubMeta } from '@/app/repair-centre/[hub]/page';
import { HUB_SERVICE } from '@/lib/repair-centre/hubService';
import { CONTROL_SHOTS } from '@/components/generators/RepairSyncShowcase';

const root = process.cwd();
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');

const textOf = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const words = (t: string) => t.split(' ').filter((w) => /[A-Za-z0-9]/.test(w)).length;

const BANNED = /authori[sz]ed (dealer|agent|service|repair|distributor)|official (dealer|agent|partner)|factory[- ]trained|certified (by|partner)/i;
const MONEY = /\bKES\b|\bKsh\b|USD|\$\s?\d/;

async function renderHub(slug: string) {
  const el = (await HubPage({ params: Promise.resolve({ hub: slug }) })) as ReactElement;
  return renderToStaticMarkup(el);
}

describe('/services/generator-synchronisation', () => {
  const html = renderToStaticMarkup(<SyncPage />);
  const text = textOf(html);

  it('is a server component with no route loading file', () => {
    expect(read('app/services/generator-synchronisation/page.tsx')).not.toMatch(/^['"]use client['"]/m);
    expect(existsSync(path.join(root, 'app/services/generator-synchronisation/loading.tsx'))).toBe(false);
  });
  it('has exactly one h1', () => expect(html.match(/<h1[\s>]/g)?.length).toBe(1));
  // Whole-page text, so it includes breadcrumbs, photo captions and the two CTA blocks
  // (about 150 words) on top of the 900-1,500 words of main content.
  it('carries 900-1,700 words of server-rendered text', () => {
    const n = words(text);
    expect(n).toBeGreaterThanOrEqual(900);
    expect(n).toBeLessThanOrEqual(1700);
  });
  it('covers the brief: conditions, protection, commissioning, faults, Kenya Power approval', () => {
    for (const s of ['Phase angle', 'Phase sequence', 'Reverse power', 'dead-bus', 'load bank', 'Hunting', 'Circulating kVAr', 'Kenya Power', 'approval', 'DSE8610 MKII']) {
      expect(text, s).toContain(s);
    }
  });
  it('uses the eight sync photographs, all on disk, with their alt text', () => {
    expect(CONTROL_SHOTS).toHaveLength(8);
    for (const s of CONTROL_SHOTS) {
      expect(existsSync(path.join(root, 'public/images/repairs-sync', s.file)), s.file).toBe(true);
      expect(html).toContain(s.alt.replace(/&/g, '&amp;'));
    }
  });
  it('makes no authorisation claim and states no price', () => {
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(MONEY);
  });
  it('states the 6-month workmanship warranty and the phone number', () => {
    expect(text).toMatch(/workmanship[^.]*6-month warranty/);
    expect(text).toContain('+254 768 860 665');
    expect(html).toContain('href="tel:+254768860665"');
    expect(html).toContain('https://wa.me/254768860665');
    expect(html).toContain('href="/contact"');
  });
  it('has canonical, a title within 60 characters and a sync photograph as og:image', () => {
    expect(syncMeta.alternates?.canonical).toBe('https://www.emersoneims.com/services/generator-synchronisation');
    const t = (syncMeta.title as { absolute: string }).absolute;
    expect(t.length).toBeLessThanOrEqual(60);
    const img = (syncMeta.openGraph?.images as Array<{ url: string }>)[0].url;
    expect(img).toMatch(/\/images\/repairs-sync\/controls-/);
  });
  it('emits Service (provider = Organization @id), FAQPage matching the visible FAQ, and BreadcrumbList', () => {
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const types = ld['@graph'].map((n: { '@type': string }) => n['@type']);
    expect(types).toEqual(['Service', 'FAQPage', 'BreadcrumbList']);
    expect(ld['@graph'][0].provider['@id']).toBe('https://www.emersoneims.com/#organization');
    for (const q of ld['@graph'][1].mainEntity) expect(text).toContain(q.name);
  });
});

describe('inverter and UPS repair hubs', () => {
  for (const slug of ['inverters', 'ups', 'industrial-electronics']) {
    // 2026-12-08 (r17): the owner asked for these two hubs to become full engineering references (installation,
    // sizing, schematics, cables, materials, illustrations), so the 1,100-word cap set for the r10 repair-service
    // version no longer applies. The reference adds about 2,500-3,000 words and 8-9 figures.
    it(`${slug}: repair service section and engineering reference are server-rendered, 3,000-5,000 words, one h1`, async () => {
      const html = await renderHub(slug);
      const text = textOf(html);
      expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
      expect(html).toContain('id="hub-repair-service"');
      const n = words(text);
      // 2026-12-15: industrial-electronics (PLC & VFD repair) carries its hub reference plus the PLC/VFD reference:
      // 2,000+ words (2,171 measured) and 5+ figures rather than the inverter/UPS reference's 3,000 and 8.
      const big = slug !== 'industrial-electronics';
      expect(n, `${slug} words`).toBeGreaterThanOrEqual(big ? 3000 : 2000);
      expect(n, `${slug} words`).toBeLessThanOrEqual(5000);
      expect((html.match(/<figure/g) ?? []).length, `${slug} figures`).toBeGreaterThanOrEqual(big ? 8 : 5);
      expect(text).toContain('+254 768 860 665');
      expect(text).toMatch(/6-month warranty/);
      expect(text).toContain('We confirm the repair cost and turnaround time with you before any work starts');
      expect(text).toMatch(/DC bus capacitors/);
      expect(text).not.toMatch(BANNED);
      expect(text).not.toMatch(MONEY);
      expect(html).toContain(`id="hub-service-ld-${slug}"`);
    });
    it(`${slug}: repair title and canonical`, async () => {
      const m = await hubMeta({ params: Promise.resolve({ hub: slug }) });
      expect((m.title as { absolute: string }).absolute).toBe(HUB_SERVICE[slug].title);
      expect(m.alternates?.canonical).toBe(`https://www.emersoneims.com/repair-centre/${slug}`);
    });
  }
  it('titles are the requested ones', () => {
    expect(HUB_SERVICE.inverters.title).toBe('Inverter Repair in Nairobi & Kenya | EmersonEIMS');
    expect(HUB_SERVICE.ups.title).toBe('UPS Repair in Nairobi & Kenya | EmersonEIMS');
    // 2026-12-15: industrial-electronics became the PLC and VFD repair service (owner-confirmed service).
    expect(HUB_SERVICE['industrial-electronics'].title).toBe('PLC & VFD Repair in Nairobi & Kenya | EmersonEIMS');
    expect(Object.keys(HUB_SERVICE).sort()).toEqual(['industrial-electronics', 'inverters', 'ups']);
  });
  it('other hubs keep their old title and get no service section', async () => {
    const { REPAIR_HUBS } = await import('@/lib/repair-centre');
    const { seoTitleSmart } = await import('@/lib/seo/pageTitle');
    for (const h of REPAIR_HUBS.filter((x) => !HUB_SERVICE[x.slug])) {
      const m = await hubMeta({ params: Promise.resolve({ hub: h.slug }) });
      expect(m.title, h.slug).toEqual(seoTitleSmart(`${h.title} | Repair Centre`));
      expect(m.description, h.slug).toBe(h.intro.slice(0, 300));
    }
    const html = await renderHub('generators');
    expect(html).not.toContain('id="hub-repair-service"');
    expect(html).not.toContain('hub-service-ld-');
  });
});

describe('wire-up', () => {
  it('sitemap, llms.txt, MORE_OFFERS and the middleware allow-list', () => {
    expect(read('app/sitemap.ts')).toMatch(/\/services\/generator-synchronisation`, changeFrequency: 'monthly', priority: 0\.8/);
    const llms = read('public/llms.txt');
    for (const u of ['/services/generator-synchronisation', '/repair-centre/inverters', '/repair-centre/ups']) {
      expect(llms).toContain(`https://www.emersoneims.com${u})`);
    }
    const layout = read('app/layout.tsx');
    expect(layout).toContain("['Generator Synchronisation & Paralleling', '/services/generator-synchronisation']");
    expect(layout).toContain("['Inverter Repair', '/repair-centre/inverters']");
    expect(layout).toContain("['UPS Repair', '/repair-centre/ups']");
    expect(read('middleware.ts')).toMatch(/'generator-synchronisation',/);
  });
  it('the generators showcase and diesel-automation link to the new page', () => {
    expect(read('components/generators/RepairSyncShowcase.tsx')).toContain('href="/services/generator-synchronisation"');
    expect(read('app/solutions/diesel-automation/page.tsx')).toContain('href="/services/generator-synchronisation"');
  });
});
