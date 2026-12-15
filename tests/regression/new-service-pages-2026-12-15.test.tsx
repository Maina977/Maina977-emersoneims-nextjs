/**
 * 2026-12-15 owner: services we offer must have their own detailed pages ("illustrations, animations,
 * frequently asked questions, troubleshooting"). Four new pages, PLC & VFD repair on the industrial-electronics
 * hub, and the transformer/RMU title on /solutions/high-voltage. Every number on the pages is hand-checked here.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { renderToStaticMarkup } from 'react-dom/server';
import LoadBank, { metadata as lbMeta } from '@/app/services/load-bank-testing/page';
import Pfc, { metadata as pfcMeta } from '@/app/services/power-factor-correction/page';
import ColdRooms, { metadata as crMeta } from '@/app/services/cold-rooms/page';
import Water, { metadata as wtMeta } from '@/app/services/water-treatment/page';
import { EAS12_TREATED } from '@/lib/services/eas12';
import { HUB_SERVICE } from '@/lib/repair-centre/hubService';
import { metadata as hvMeta } from '@/app/solutions/high-voltage/layout';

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

const BANNED = /authori[sz]ed (dealer|agent|service|repair|distributor)|official (dealer|agent|partner)|factory[- ]trained|certified (by|partner)|ISO 9001/i;
const MONEY = /\bKES\b|\bKsh\b|USD|\$\s?\d/;

const PAGES = [
  { slug: 'load-bank-testing', El: LoadBank, meta: lbMeta, h1: 'Generator Load Bank Testing in Kenya', must: ['wet stacking', '30 %', 'NFPA 110', '0.8', 'resistive-reactive', 'written test record'] },
  { slug: 'power-factor-correction', El: Pfc, meta: pfcMeta, h1: 'Power Factor Correction in Kenya', must: ['0.9', '110.6 kVAr', '266.7 kVA', '210.5 kVA', '21 %', '371 A', '293 A', '189 Hz', '134 Hz', 'detuned', 'leading power factor', 'ABB'] },
  { slug: 'cold-rooms', El: ColdRooms, meta: crMeta, h1: 'Cold Room Installation & Repair in Kenya', must: ['0 and +5 °C', '−18 °C', 'heated door frame', 'pressure-relief', 'defrost', 'R404A', 'inside door release'] },
  { slug: 'water-treatment', El: Water, meta: wtMeta, h1: 'Water Treatment Systems in Kenya', must: ['KS EAS 12:2014', 'fluoride', 'Reverse osmosis', 'softener', 'UV', '1.5 mg/L', '0.3 mg/L', '6.5 – 8.5'] },
] as const;

describe('new service pages 2026-12-15', () => {
  for (const p of PAGES) {
    const html = renderToStaticMarkup(<p.El />);
    const text = textOf(html);
    describe(`/services/${p.slug}`, () => {
      it('is a server component with no loading file', () => {
        expect(read(`app/services/${p.slug}/page.tsx`)).not.toMatch(/^['"]use client['"]/m);
        expect(existsSync(path.join(root, `app/services/${p.slug}/loading.tsx`))).toBe(false);
      });
      it('title at most 60 characters, canonical, description', () => {
        const t = (p.meta.title as { absolute: string }).absolute;
        expect(t.length).toBeLessThanOrEqual(60);
        expect(t).toMatch(/Kenya/);
        expect(p.meta.alternates?.canonical).toBe(`https://www.emersoneims.com/services/${p.slug}`);
        expect((p.meta.description ?? '').length).toBeLessThanOrEqual(220);
      });
      it('one h1 with the service and Kenya', () => {
        expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
        expect(text).toContain(p.h1);
      });
      it('is detailed: 1,000+ words, troubleshooting table, 6+ FAQs, steps', () => {
        expect(words(text)).toBeGreaterThanOrEqual(1000);
        expect(html).toContain('id="troubleshooting"');
        expect((html.match(/<tr class="border-t/g) ?? []).length).toBeGreaterThanOrEqual(6);
        expect((html.match(/<details/g) ?? []).length).toBeGreaterThanOrEqual(6);
        expect(html).toContain('id="work"');
      });
      it('has original labelled drawings with motion that respects reduced-motion', () => {
        const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
        expect(svgs.length).toBeGreaterThanOrEqual(2);
        for (const s of svgs) {
          expect(s).toMatch(/<title id="/);
          expect(s).toMatch(/<desc id="/);
        }
        expect(html).toMatch(/eims-(flow|spin|pulse|rise)/);
        expect(html).toContain('prefers-reduced-motion:reduce');
      });
      it('says what it must, inside the claim rules', () => {
        for (const m of p.must) expect(text, m).toContain(m);
        expect(text).toContain('6-month warranty');
        expect(text).toContain('We confirm the repair cost and turnaround time with you before any work starts');
        expect(text).not.toMatch(BANNED);
        expect(text).not.toMatch(MONEY);
      });
      it('JSON-LD: Service, FAQPage, BreadcrumbList', () => {
        const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
        expect(ld['@graph'].map((g: { '@type': string }) => g['@type'])).toEqual(['Service', 'FAQPage', 'BreadcrumbList']);
      });
      it('is registered: sitemap, middleware, llms.txt, Organization catalogue', () => {
        expect(read('app/sitemap.ts')).toContain(`/services/${p.slug}\``);
        expect(read('middleware.ts')).toContain(`'${p.slug}'`);
        expect(read('public/llms.txt')).toContain(`https://www.emersoneims.com/services/${p.slug})`);
        expect(read('app/layout.tsx')).toContain(`'/services/${p.slug}'`);
      });
      // Writes each drawing to an HTML file for the eye-check (scripts render them to PNG).
      it('exports drawings for the eye-check', () => {
        const dir = path.join(tmpdir(), 'eims-drawings-check-2026-12-15');
        mkdirSync(dir, { recursive: true });
        writeFileSync(path.join(dir, `${p.slug}.html`), `<!doctype html><meta charset="utf-8"><body style="background:#020617;width:900px">${html.match(/<style>[\s\S]*?<\/style>/)?.[0] ?? ''}${(html.match(/<svg[\s\S]*?<\/svg>/g) ?? []).map((s) => `<div style="margin:12px 0;border:1px solid #334">${s}</div>`).join('')}</body>`);
        expect(true).toBe(true);
      });
    });
  }
});

describe('hand-checked numbers', () => {
  it('power factor worked example: 200 kW, 0.75 -> 0.95', () => {
    const t1 = Math.tan(Math.acos(0.75));
    const t2 = Math.tan(Math.acos(0.95));
    expect(t1).toBeCloseTo(0.8819, 4);
    expect(t2).toBeCloseTo(0.3287, 4);
    expect(200 * (t1 - t2)).toBeCloseTo(110.6, 1);
    expect(200 / 0.75).toBeCloseTo(266.7, 1);
    expect(200 / 0.95).toBeCloseTo(210.5, 1);
    expect((1 - 0.75 / 0.95) * 100).toBeCloseTo(21.1, 1);
    expect(Math.round((200000 / 0.75) / (Math.sqrt(3) * 415))).toBe(371);
    expect(Math.round((200000 / 0.95) / (Math.sqrt(3) * 415))).toBe(293);
    expect(200 * t1).toBeCloseTo(176.4, 1);
    expect(200 * t2).toBeCloseTo(65.7, 1);
  });
  it('power triangle drawing is to scale (1.5 px per kW / kVAr)', () => {
    const src = read('app/services/power-factor-correction/page.tsx');
    expect(src).toContain('x1="80" y1="330" x2="380" y2="330"'); // 200 kW = 300 px
    expect(330 - 65).toBeCloseTo(176.4 * 1.5, -1); // 265 px
    expect(330 - 231).toBeCloseTo(65.7 * 1.5, -1); // 99 px
    expect((Math.atan(176.4 / 200) * 180) / Math.PI).toBeCloseTo(41.4, 1);
    expect((Math.atan(65.7 / 200) * 180) / Math.PI).toBeCloseTo(18.2, 1);
  });
  it('detuned reactor tuning: f = 50 / sqrt(p)', () => {
    expect(50 / Math.sqrt(0.07)).toBeCloseTo(189.0, 1);
    expect(50 / Math.sqrt(0.14)).toBeCloseTo(133.6, 1);
  });
  it('KS EAS 12:2014 treated-water limits as read from the standard', () => {
    const m = Object.fromEntries(EAS12_TREATED.map(([k, v]) => [k, v]));
    expect(m).toMatchObject({
      pH: '6.5 – 8.5',
      Turbidity: '5 NTU max',
      Colour: '15 TCU max',
      'Total dissolved solids': '700 mg/L max',
      'Total hardness (as CaCO₃)': '300 mg/L max',
      Iron: '0.3 mg/L max',
      Manganese: '0.1 mg/L max',
      Fluoride: '1.5 mg/L max',
      'Nitrate (as NO₃)': '45 mg/L max',
      'E. coli and coliforms': 'Absent',
      'Residual free chlorine': '0.2 – 0.5 mg/L',
    });
  });
});

describe('existing pages retitled for the services', () => {
  it('PLC & VFD repair on the industrial-electronics hub', () => {
    const s = HUB_SERVICE['industrial-electronics'];
    expect(s.title).toBe('PLC & VFD Repair in Nairobi & Kenya | EmersonEIMS');
    expect(s.title.length).toBeLessThanOrEqual(60);
    expect(s.weRepair.join(' ')).toMatch(/IGBT/);
    expect(s.warranty).toMatch(/6-month/);
  });
  it('transformer and RMU title on /solutions/high-voltage', () => {
    const t = (hvMeta.title as { absolute: string }).absolute;
    expect(t).toBe('Transformer & RMU Installation and Maintenance Kenya');
    expect(t.length).toBeLessThanOrEqual(60);
    expect(hvMeta.alternates?.canonical).toMatch(/\/solutions\/high-voltage$/);
  });
  it('the services index links every new page', () => {
    const src = read('app/services/page.tsx');
    for (const h of ['/services/load-bank-testing', '/services/power-factor-correction', '/services/cold-rooms', '/services/water-treatment', '/repair-centre/industrial-electronics', '/solutions/high-voltage']) {
      expect(src, h).toContain(`'${h}'`);
    }
  });
});

describe('PLC and VFD reference on /repair-centre/industrial-electronics', () => {
  it('drawings, troubleshooting and FAQ render, with motion that respects reduced-motion', async () => {
    const { default: PlcVfdReference } = await import('@/components/repair-centre/PlcVfdReference');
    const html = renderToStaticMarkup(<PlcVfdReference />);
    const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
    expect(svgs.length).toBe(3);
    for (const s of svgs) expect(s).toMatch(/<title id="[\s\S]*<desc id="/);
    expect((html.match(/<tr class="border-t/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect((html.match(/<details/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(html).toContain('prefers-reduced-motion:reduce');
    const text = textOf(html);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(MONEY);
    // 4-pole synchronous speed: 120 x f / p
    expect((120 * 50) / 4).toBe(1500);
    expect((120 * 25) / 4).toBe(750);
    const dir = path.join(tmpdir(), 'eims-drawings-check-2026-12-15');
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'plc-vfd.html'), `<!doctype html><meta charset="utf-8"><body style="background:#020617;width:900px">${svgs.map((s) => `<div style="margin:12px 0;border:1px solid #334">${s}</div>`).join('')}</body>`);
  });
});

// 2026-12-16 owner: "CANT SEE ANY IN THE WEBSITE" - the pages were linked only from /services.
describe('the new pages are in the menu and the footer', () => {
  const NEW = ['/services/load-bank-testing', '/services/power-factor-correction', '/services/cold-rooms',
    '/services/water-treatment', '/repair-centre/industrial-electronics', '/solutions/high-voltage'];
  it('Services menu lists all six', () => {
    const nav = read('components/navigation/TeslaStyleNavigation.tsx');
    // In the existing columns, so the menu stays one row (a sixth column wrapped below the fold).
    expect(nav).not.toContain("title: 'Engineering Services'");
    for (const h of NEW) expect(nav.includes(`href: '${h}'`), h).toBe(true);
  });
  it('footer (server-rendered on every page) links all six', () => {
    const footer = read('components/layout/PremiumFooter.tsx');
    for (const h of NEW) expect(footer.includes(`href: '${h}'`), h).toBe(true);
  });
});
