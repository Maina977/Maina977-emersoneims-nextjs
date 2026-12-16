// MUST inverter guide (owner 2026-12-16: include the MUST inverter with all fault codes, illustrations, animations,
// a simulator and how to remove the codes). Values hand-checked against MUST's manuals kept in
// EmersonEIMS-proposals/fault-code-research-2026-12-16/raw/must.
import { readFileSync } from 'fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  MUST_FAMILIES,
  MUST_TOTAL_CODES,
  MUST_SETTINGS,
  stringVoc,
  lowDc,
  deratedPct,
  simulateVhm,
  type SimInput,
} from '@/lib/solar/mustInverter';

const read = (p: string) => readFileSync(p, 'utf8');
const fam = (id: 'a' | 'b' | 'c') => MUST_FAMILIES.find((f) => f.id === id)!;
const code = (id: 'a' | 'b' | 'c', c: string) => fam(id).codes.find((x) => x.code === c);
const BASE: SimInput = { battV: 51, loadPct: 40, pvVoc: 200, acV: 0, acHz: 50, tempC: 40, acRange: 'APL' };

describe('MUST code data (from the manuals)', () => {
  it('three series: 44 + 15 + 21 = 80 codes, unique within each series', () => {
    expect(fam('a').codes).toHaveLength(44);
    expect(fam('b').codes).toHaveLength(15);
    expect(fam('c').codes).toHaveLength(21);
    expect(MUST_TOTAL_CODES).toBe(80);
    for (const f of MUST_FAMILIES) expect(new Set(f.codes.map((c) => c.code)).size).toBe(f.codes.length);
  });

  it('family A has the manual fault list 01-58 and warnings 61-77 plus PV1900 90', () => {
    const faults = fam('a').codes.filter((c) => c.kind === 'fault').map((c) => c.code);
    expect(faults).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '11', '21', '22', '23', '24', '25', '26', '27', '31', '32', '33', '41', '42', '43', '44', '51', '52', '53', '55', '56', '57', '58']);
    const warns = fam('a').codes.filter((c) => c.kind === 'warning').map((c) => c.code);
    expect(warns).toEqual(['61', '62', '63', '64', '67', '70', '72', '73', '74', '75', '76', '77', '90']);
  });

  it('meanings match the manuals (hand-checked)', () => {
    expect(code('a', '02')?.meaning).toMatch(/90 °C/);
    expect(code('a', '07')?.meaning).toMatch(/110 %/);
    expect(code('a', '56')?.meaning).toMatch(/battery is not connected well or the fuse is burnt/);
    expect(code('a', '73')?.name).toMatch(/PV voltage high/);
    expect(code('a', '72')?.causes.join(' ')).toMatch(/34 V on 48 V models, 17 V on 24 V/);
    expect(code('a', '90')?.meaning).toMatch(/Lithium battery full/);
    expect(code('b', '45')?.name).toBe('AVR fault');
    expect(code('b', '77')?.action).toMatch(/absorption charge voltage is higher than the float/);
    expect(code('c', '56')?.name).toBe('BMS communication failure');
    expect(code('c', '51')?.meaning).toMatch(/40 A \(1–3 kW\) or 80 A \(4–6 kW\) for 200 ms/);
    expect(code('c', '07')?.meaning).toMatch(/100–110 % for 5 minutes, 110–125 % for 60 s, or above 125 % for 10 s/);
    expect(code('c', '90')?.name).toBe('MPPT controller fan');
  });

  it('settings: defaults from the PV1800 VHM manual', () => {
    const s = (p: string) => MUST_SETTINGS.find((x) => x.program === p)!.options;
    expect(s('02')).toMatch(/APL 90–280 Vac \(default\), UPS 170–280 Vac/);
    expect(s('07')).toMatch(/LtD disable \(default\)/);
    expect(s('08')).toMatch(/ttD disable \(default\)/);
    expect(s('17')).toMatch(/default 56\.4 V/);
    expect(s('19')).toMatch(/default 40\.8 V/);
    expect(s('41')).toMatch(/0 = MUST lithium/);
  });
});

describe('MUST worked examples and simulator', () => {
  it('cold-morning string: 5 × 49.6 × [1 + (−0.0027)(10 − 25)] = 258.0 V; 4 panels 206.4 V', () => {
    expect(stringVoc(5, 49.6, -0.0027, 10)).toBe(258.0);
    expect(stringVoc(4, 49.6, -0.0027, 10)).toBe(206.4);
  });

  it('low DC thresholds by load (48 V VHM) and derating 50 % at 90 V to 100 % at 170 V', () => {
    expect(lowDc(0.1)).toEqual({ warning: 44.0, cutoff: 42.0 });
    expect(lowDc(0.3)).toEqual({ warning: 42.8, cutoff: 40.8 });
    expect(lowDc(0.6)).toEqual({ warning: 40.4, cutoff: 38.4 });
    expect(deratedPct(170)).toBe(100);
    expect(deratedPct(130)).toBe(75);
    expect(deratedPct(150)).toBe(87.5);
    expect(+(38.4 / 24).toFixed(2)).toBe(1.6);
    expect(+(42.0 / 24).toFixed(2)).toBe(1.75);
  });

  it('simulator gives the manual codes', () => {
    expect(simulateVhm({ ...BASE }).codes).toEqual([]);
    expect(simulateVhm({ ...BASE, battV: 38.0, loadPct: 60 })).toMatchObject({ codes: ['04'], state: 'fault' });
    expect(simulateVhm({ ...BASE, battV: 40.0, loadPct: 60 }).codes).toEqual(['64']);
    expect(simulateVhm({ ...BASE, pvVoc: 258 }).codes).toEqual(['73']);
    expect(simulateVhm({ ...BASE, battV: 33, acV: 230 }).codes).toEqual(['72']);
    expect(simulateVhm({ ...BASE, loadPct: 120 })).toMatchObject({ codes: ['07'], state: 'fault' });
    expect(simulateVhm({ ...BASE, loadPct: 120, acV: 230 })).toMatchObject({ codes: ['67'], state: 'line' });
    expect(simulateVhm({ ...BASE, tempC: 95 }).codes).toContain('02');
    expect(simulateVhm({ ...BASE, battV: 60 }).codes).toContain('03');
    expect(simulateVhm({ ...BASE, acV: 150 })).toMatchObject({ codes: ['70'], state: 'line' });
    expect(simulateVhm({ ...BASE, acV: 150, acRange: 'UPS' }).state).toBe('battery');
  });
});

describe('MUST page', () => {
  const guide = read('components/solar/MustInverterGuide.tsx');
  const page = read('app/solar-genius-pro/fault-codes/must-inverter/page.tsx');

  it('server page with its own canonical; simulator is the only client island', () => {
    expect(page).not.toMatch(/^'use client'/m);
    expect(page).toMatch(/canonical: 'https:\/\/www\.emersoneims\.com\/solar-genius-pro\/fault-codes\/must-inverter'/);
    expect(guide).not.toMatch(/^'use client'/m);
    expect(read('components/solar/MustSimulator.tsx')).toMatch(/^'use client'/);
  });

  it('five drawings, animation off for reduced motion, and no "Checked against" (the fault-codes page check counts nine)', () => {
    expect((guide.match(/role="img"/g) || []).length).toBe(5);
    expect(guide).toMatch(/prefers-reduced-motion: reduce/);
    expect(guide).not.toMatch(/Checked against: /);
  });

  it('renders every code row, the worked numbers and the sections', async () => {
    const { default: MustInverterGuide } = await import('@/components/solar/MustInverterGuide');
    const html = renderToStaticMarkup(React.createElement(MustInverterGuide)).replace(/<!-- -->/g, '');
    for (const id of ['must-read', 'must-sim', 'must-system', 'must-clear', 'must-codes-a', 'must-codes-b', 'must-codes-c', 'must-settings', 'must-examples', 'must-problems', 'must-faq']) {
      expect(html.match(new RegExp(`id="${id}"`, 'g'))?.length, id).toBe(1);
    }
    expect((html.match(/<th scope="row"/g) || []).length).toBeGreaterThanOrEqual(80);
    for (const t of ['258.0 V', '206.4 V', '1.60 V per cell', '1.75 V per cell', '0.8 C', '50 A', '120 %', 'hold MENU for 6 seconds']) expect(html).toContain(t);
    expect(html).toContain('href="/repair-centre/inverters"');
  });

  it('the fault-codes reference links to the MUST guide, and the sitemap lists it', () => {
    expect(read('components/solar/FaultCodeReference.tsx')).toMatch(/href="\/solar-genius-pro\/fault-codes\/must-inverter"/);
    expect(read('components/solar/FaultCodeReference.tsx')).toContain('id="fc-must"');
    expect(read('app/sitemap.ts')).toContain('/solar-genius-pro/fault-codes/must-inverter');
  });
});
