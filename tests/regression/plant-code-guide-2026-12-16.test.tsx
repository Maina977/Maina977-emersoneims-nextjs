/**
 * Plant fault-code pages: read, clear and troubleshoot guide (2026-12-16, owner: thin fault-code pages must teach
 * reading and clearing codes, their meaning and how to go about them, with drawings).
 *
 * Every meaning the guide gives a code ending is checked here against the descriptions of the codes that carry
 * that ending, so the explanation cannot drift from the list it explains.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { BRAND_GROUPS } from '@/lib/plant-oracle/brandGroups';
import { codeFormatFor, FAILURE_TYPE_BYTE, BOBCAT_LAST_TWO, P0_SYSTEM } from '@/lib/plant-oracle/codeFormats';
import PlantCodeGuide from '@/components/plant/PlantCodeGuide';

const group = (p: string) => BRAND_GROUPS.find((g) => g.slug.startsWith(p))!;
const share = (descs: string[], re: RegExp) => descs.filter((d) => re.test(d)).length / descs.length;

describe('plant code guide', () => {
  it('no placeholder test records in the published lists', () => {
    for (const g of BRAND_GROUPS) for (const c of g.codes) expect(c.description, `${g.slug} ${c.code}`).not.toMatch(/^test/i);
  });

  it('covers all seven brand pages with an example taken from the page’s own list', () => {
    expect(BRAND_GROUPS).toHaveLength(7);
    for (const g of BRAND_GROUPS) {
      const f = codeFormatFor(g);
      expect(g.codes.some((c) => c.code === f.example.code), g.slug).toBe(true);
      expect(f.parts.length).toBeGreaterThanOrEqual(2);
      expect(f.endings?.length ?? 0, g.slug).toBeGreaterThan(0);
      for (const r of f.endings ?? []) expect(g.codes.some((c) => c.code === r.example), `${g.slug} ${r.example}`).toBe(true);
    }
  });

  it('J1939 suffixes (John Deere SPN.FMI, Volvo CE -NN) match the descriptions', () => {
    const checks: [string, RegExp, string, RegExp][] = [
      ['john-deere', /\./, '03', /high|shorted to power/i], ['john-deere', /\./, '04', /low|shorted to ground/i], ['john-deere', /\./, '06', /short/i],
      ['volvo', /-/, '03', /high/i], ['volvo', /-/, '04', /low/i], ['volvo', /-/, '05', /open/i], ['volvo', /-/, '12', /faulty/i], ['volvo', /-/, '11', /other/i],
    ];
    for (const [p, sep, fmi, re] of checks) {
      const d = group(p).codes.filter((c) => c.code.split(sep)[1] === fmi).map((c) => c.description);
      expect(d.length, `${p} ${fmi}`).toBeGreaterThan(0);
      expect(share(d, re), `${p} ${fmi}`).toBe(1);
    }
    // FMI 5 (current below normal or open circuit): six of the eight are open injector circuits.
    const fmi5 = group('john-deere').codes.filter((c) => c.code.endsWith('.05')).map((c) => c.description);
    expect(share(fmi5, /open|low/i)).toBeGreaterThanOrEqual(0.85);
    const deere = codeFormatFor(group('john-deere'));
    expect(deere.example.code).toBe('000100.01');
    expect(deere.example.description).toMatch(/oil pressure extremely low/i);
  });

  it('Bobcat failure-type endings match the descriptions that carry them', () => {
    const want: Record<string, RegExp> = {
      // Switched outputs and relays word -11/-14 as "Error Off" and -12/-15 as "Error On"; the page says so.
      '11': /ground|error off/i, '12': /supply|battery|error on/i, '13': /open|not connected/i, '14': /ground|open|error off/i, '15': /supply|open|error on/i,
      '16': /below|low|error off/i, '17': /above|high|error on/i, '19': /current/i, '31': /no signal|not connected/i, '77': /not reach|reduced performance/i,
      '92': /performance|incorrect/i, '94': /unexpected/i, '96': /internal/i,
    };
    const b = group('bobcat');
    for (const [k, re] of Object.entries(want)) {
      expect(FAILURE_TYPE_BYTE[k]).toBeDefined();
      const d = b.codes.filter((c) => c.code.endsWith(`-${k}`) && /^[A-Z]/.test(c.code)).map((c) => c.description);
      expect(d.length, k).toBeGreaterThan(0);
      expect(share(d, re), k).toBeGreaterThanOrEqual(0.9);
    }
    // -54: three of four say calibration; the fourth (B1080-54, armrest no signal) is one of the exceptions the page warns of.
    const c54 = b.codes.filter((c) => c.code.endsWith('-54')).map((c) => c.description);
    expect(share(c54, /calibrat/i)).toBeGreaterThanOrEqual(0.75);
    // Every named byte is checked above.
    expect(Object.keys(FAILURE_TYPE_BYTE).sort()).toEqual(['00', '11', '12', '13', '14', '15', '16', '17', '19', '31', '54', '77', '92', '94', '96']);
    for (const [k, { word }] of Object.entries(BOBCAT_LAST_TWO)) {
      const d = b.codes.filter((c) => /^[A-Z]\d{4}$/.test(c.code) && c.code.endsWith(k)).map((c) => c.description);
      expect(share(d, word), k).toBeGreaterThanOrEqual(0.85);
    }
    // The same battery-voltage-high fault on three controllers, as the page says.
    for (const c of ['A0321', 'D0321', 'H0321']) expect(b.codes.find((x) => x.code === c)?.description).toMatch(/battery voltage out of range high/i);
    expect(b.codes.filter((c) => /^\d{4}-\d{2}$/.test(c.code))).toHaveLength(5);
    // The exception the page names really is in the list.
    expect(b.codes.find((c) => c.code === 'B1072-16')?.description).toMatch(/out of range High/);
  });

  it('P-code systems, JCB flashing codes, Komatsu and SANY groups match the lists', () => {
    for (const p of ['kubota', 'jcb']) {
      for (const c of group(p).codes.filter((x) => /^P0/.test(x.code))) expect(P0_SYSTEM[c.code[2]], c.code).toBeDefined();
    }
    const jcb = group('jcb');
    expect(jcb.codes.find((c) => c.code === 'P0112')?.description).toMatch(/flashing code 22\)/);
    expect(jcb.codes.find((c) => c.code === 'P0113')?.description).toMatch(/flashing code 22\)/);
    expect(jcb.codes.every((c) => /^P0/.test(c.code))).toBe(true);
    const ko = codeFormatFor(group('komatsu'));
    expect(ko.endings!.reduce((n, r) => n + r.count, 0)).toBe(group('komatsu').codes.length);
    expect(group('komatsu').codes.some((c) => c.code === 'B@BAZG')).toBe(true);
    const sany = group('sany');
    expect(new Set(sany.codes.map((c) => c.code[0]))).toEqual(new Set(['E', 'H', 'P']));
    for (const c of ['E001', 'E002', 'E003', 'P100', 'P103']) expect(sany.codes.find((x) => x.code === c)?.description).toMatch(/voltage|communication/i);
  });

  it('renders the guide with drawings and tables on every brand page', () => {
    for (const g of BRAND_GROUPS) {
      const html = renderToStaticMarkup(<PlantCodeGuide g={g} />);
      for (const id of ['read-code', 'read-clear', 'troubleshoot', 'questions']) expect(html, `${g.slug} ${id}`).toContain(`id="${id}"`);
      expect((html.match(/role="img"/g) ?? []).length).toBe(2);
      expect(html).toContain('Multimeter checks at the sensor connector');
      expect(html).toContain('<details');
    }
    const page = readFileSync('app/faults/plant/[brand]/page.tsx', 'utf8');
    expect(page).toMatch(/<PlantCodeGuide g=\{g\} \/>/);
    expect(page).toMatch(/<PageVisuals topic="plantcodes" \/>/);
    expect(page).toMatch(/<section id="codes"/);
  });
});
