/**
 * Heavy generator services across East Africa (owner 2026-12-14): numbers hand-checked, English and French carry the
 * same facts, no claim of past jobs outside Kenya, low-voltage panels only up to 5,000 A, pages wired into the guard,
 * sitemap and hub.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { COPY, PATHS, FRAMES, SIZES_KVA, fullLoadAmps, frameFor } from '@/lib/east-africa/heavyPower';
import HeavyPowerPage, { heavyPowerMetadata } from '@/components/east-africa/HeavyPowerPage';

const root = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

describe('sizing numbers (hand-checked: I = S / (1.732 x 400))', () => {
  it('full-load currents at 400 V', () => {
    const want: Record<number, number> = { 200: 289, 250: 361, 500: 722, 800: 1155, 1000: 1443, 1250: 1804, 1500: 2165, 2000: 2887, 2500: 3608, 3000: 4330 };
    for (const k of SIZES_KVA) expect(Math.round(fullLoadAmps(k)), String(k)).toBe(want[k]);
    expect(fullLoadAmps(1000, 415)).toBeCloseTo(1391.2, 1);
  });
  it('panel frame is the next standard rating at or above, 5,000 A at most', () => {
    const want: Record<number, number> = { 200: 400, 250: 400, 500: 800, 800: 1250, 1000: 1600, 1250: 2000, 1500: 2500, 2000: 3200, 2500: 4000, 3000: 5000 };
    for (const k of SIZES_KVA) expect(frameFor(fullLoadAmps(k)), String(k)).toBe(want[k]);
    expect(FRAMES[FRAMES.length - 1]).toBe(5000);
    expect(frameFor(5001)).toBeNull();
    expect(frameFor(400)).toBe(400);
  });
});

describe('English and French carry the same facts', () => {
  const en = COPY.en, fr = COPY.fr;
  it('same structure', () => {
    expect(fr.services.map((s) => s.items.length)).toEqual(en.services.map((s) => s.items.length));
    expect(fr.services.map((s) => !!s.intro)).toEqual(en.services.map((s) => !!s.intro));
    for (const k of ['lead', 'sites', 'countries', 'steps', 'send', 'terms', 'related'] as const) expect(fr[k].length, k).toBe(en[k].length);
    expect(fr.related.map(([h]) => h)).toEqual(en.related.map(([h]) => h));
  });
  it('same countries', () => {
    const map: Record<string, string> = { Tanzanie: 'Tanzania', Ouganda: 'Uganda', Rwanda: 'Rwanda', Burundi: 'Burundi', 'RD Congo': 'DR Congo', 'Soudan du Sud': 'South Sudan', 'Éthiopie': 'Ethiopia', Somaliland: 'Somaliland', Djibouti: 'Djibouti', 'Érythrée': 'Eritrea' };
    expect(fr.countries.map((c) => map[c.name]).sort()).toEqual(en.countries.map((c) => c.name).sort());
    for (const n of ['Tanzania', 'Uganda', 'Rwanda', 'Burundi', 'DR Congo', 'South Sudan', 'Ethiopia', 'Somaliland', 'Djibouti', 'Eritrea']) expect(en.lead.join(' ')).toContain(n);
  });
  it('the same numbers appear in both', () => {
    // English: 1,000 and 1.732; French: 1 000 and 1,732. Normalise each to plain digits and a dot decimal.
    const list = (t: string) => [...t.matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]).sort();
    const noPhone = (t: string) => t.split('+254 768 860 665').join('PHONE');
    const enNums = list(noPhone(JSON.stringify(en)).replace(/(\d),(\d{3})/g, '$1$2'));
    const frNums = list(noPhone(JSON.stringify(fr)).replace(/(\d)[   ](\d{3})/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2'));
    expect(frNums).toEqual(enNums);
  });
});

describe('claims (owner 2026-12-14)', () => {
  const all = JSON.stringify(COPY);
  it('Kenya proven, abroad new: no past-job claims outside Kenya', () => {
    expect(COPY.en.basis).toMatch(/new service outside Kenya: we do not list past jobs/);
    expect(COPY.fr.basis).toMatch(/nouveau hors du Kenya : nous n'annonçons pas de chantiers passés/);
    expect(all).not.toMatch(/projects? (completed|delivered) in (Tanzania|Uganda|Rwanda|Burundi|Congo|Sudan|Ethiopia|Somaliland|Djibouti|Eritrea)/i);
    expect(all).not.toMatch(/office in|branch in|bureau à|succursale/i);
  });
  it('low-voltage panels up to 5,000 A only: no medium-voltage switchgear claim', () => {
    expect(COPY.en.services[2].intro).toContain('400 V) panels built up to 5,000 A');
    expect(all).not.toMatch(/11 ?kV|33 ?kV|medium[- ]voltage|moyenne tension/i);
  });
  it('warranty and cost terms match the owner-confirmed policy', () => {
    expect(COPY.en.terms).toContain('Rewinding and repair workmanship: 6 months.');
    expect(COPY.en.terms).toContain('New and used generators we supply: 2 years.');
    expect(COPY.en.terms.join(' ')).toMatch(/confirmed in writing before work starts/);
  });
  it('no outside companies, standards or publishers named', () => {
    expect(all).not.toMatch(/\b(ISO|IEC|IEEE|SAE|DIN|NFPA|BS EN)\b|https?:|Caterpillar|Cummins|Perkins|Stamford|Leroy|Deep Sea|ComAp|Woodward|Schneider|ABB|Siemens/);
  });
  it('50 Hz is stated for every listed country; voltage confirmed at survey', () => {
    expect(COPY.en.countriesIntro).toMatch(/All of these countries run at 50 Hz/);
    expect(COPY.en.countriesIntro).toMatch(/confirm the voltage at the survey/);
  });
});

describe('rendered pages', () => {
  it.each(['en', 'fr'] as const)('%s renders with its language, table and cross-link', (lang) => {
    const html = renderToStaticMarkup(<HeavyPowerPage lang={lang} />);
    expect(html).toContain(`lang="${lang}"`);
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect((html.match(/data-kva="/g) || []).length).toBe(SIZES_KVA.length);
    expect(html).toContain(`href="${PATHS[lang === 'en' ? 'fr' : 'en']}"`);
    expect(html).toContain('href="tel:+254768860665"');
    expect(html).toContain(lang === 'fr' ? '4 330' .replace(' ', ' ') : '4,330');
  });
  it('metadata: canonical self and hreflang alternates', () => {
    for (const lang of ['en', 'fr'] as const) {
      const m = heavyPowerMetadata(lang);
      expect(m.alternates?.canonical).toBe(`https://www.emersoneims.com${PATHS[lang]}`);
      expect(m.alternates?.languages).toEqual({ en: 'https://www.emersoneims.com/east-africa/heavy-generators', fr: 'https://www.emersoneims.com/east-africa/groupes-electrogenes', 'x-default': 'https://www.emersoneims.com/east-africa/heavy-generators' });
      // The full rendered title (with the brand suffix when the template adds it) fits in 60 characters.
      const t = m.title as string | { absolute: string };
      const shown = typeof t === 'string' ? `${t} | EmersonEIMS Kenya` : t.absolute;
      expect(shown.length, shown).toBeLessThanOrEqual(60);
      // Sharing keeps the site image (a page-level openGraph replaces the root one).
      expect((m.openGraph as { images?: unknown })?.images).toBeTruthy();
      expect(String(m.description).length).toBeLessThanOrEqual(320);
    }
  });
});

describe('wiring', () => {
  it('routes exist, guard map, sitemap and hub link', () => {
    expect(fs.existsSync(path.join(root, 'app/east-africa/heavy-generators/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'app/east-africa/groupes-electrogenes/page.tsx'))).toBe(true);
    expect(read('middleware.ts')).toContain("'east-africa':['groupes-electrogenes','heavy-generators','rwanda','tanzania','uganda']");
    const sm = read('app/sitemap.ts');
    expect(sm).toContain('/east-africa/heavy-generators`');
    expect(sm).toContain('/east-africa/groupes-electrogenes`');
    const hub = read('app/east-africa/page.tsx');
    expect(hub).toContain('href="/east-africa/heavy-generators"');
    expect(hub).toContain('href="/east-africa/groupes-electrogenes"');
  });
});
