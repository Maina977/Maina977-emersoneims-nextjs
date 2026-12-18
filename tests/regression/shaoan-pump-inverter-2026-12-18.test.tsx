// SHAOAN solar pump inverter guide (owner 2026-12-18: "under inverters we need to add SHAOAN solar pump inverter,
// complete with images, illustrations and animation including trouble shooting, fault codes complete with a
// simulator screen showing how to erase the various codes ... including replacing IGBT"). Values hand-checked
// against the maker's manual kept in EmersonEIMS-proposals/shaoan-2026-12-18 (manual page numbers in comments).
import { readFileSync, existsSync } from 'fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  SHAOAN_ALARMS,
  SHAOAN_FAULTS,
  SHAOAN_ALL,
  SHAOAN_TOTAL_CODES,
  SHAOAN_SETTINGS,
  SHAOAN_LIMITS,
  SHAOAN_MODELS_380,
  checkArray,
  affinityHz,
  dcForAc,
  stringVocCold,
  simulate,
  type SimIn,
} from '@/lib/solar/shaoanPumpInverter';

const by = (c: string) => SHAOAN_ALL.find((x) => x.code === c)!;
const BASE: SimIn = { dcV: 540, solarKw: 6, pumpKw: 7.5, pumpA: 17, wellDry: false, tankFull: false, jammed: false, pe19: 10, pe22: 8, pe25: 19, cls: 't4' };

describe('SHAOAN codes (manual p43-47)', () => {
  it('9 alarms/locks and 32 faults = 41 codes, all unique', () => {
    expect(SHAOAN_ALARMS.map((c) => c.code)).toEqual(['A.SLP', 'A.LFr', 'A.LLd', 'A.OLd', 'A.LPr', 'A.FuL', 'A.Prb', 'Err.98', 'Err.99']);
    expect(SHAOAN_FAULTS.map((c) => c.code)).toEqual(['Err01', 'Err02', 'Err03', 'Err04', 'Err05', 'Err06', 'Err07', 'Err08', 'Err09', 'Err10', 'Err11', 'Err12', 'Err13', 'Err14', 'Err15', 'Err16', 'Err17', 'Err18', 'Err19', 'Err20', 'Err21', 'Err22', 'Err23', 'Err26', 'Err27', 'Err28', 'Err29', 'Err30', 'Err31', 'Err40', 'Err41', 'Err42']);
    expect(SHAOAN_TOTAL_CODES).toBe(41);
    expect(new Set(SHAOAN_ALL.map((c) => c.code)).size).toBe(41);
  });
  it('alarm index codes 81-87, locks 98/99 (p43)', () => {
    expect(SHAOAN_ALARMS.map((c) => c.index)).toEqual([81, 82, 83, 84, 85, 86, 87, 98, 99]);
  });
  it('fault index equals the Err number (fault record list p27)', () => {
    for (const c of SHAOAN_FAULTS) expect(c.index).toBe(+c.code.slice(3));
  });
  it('names match the manual', () => {
    expect(by('A.SLP').name).toBe('Sleep mode');
    expect(by('A.LLd').name).toMatch(/Dry run/);
    expect(by('A.FuL').name).toBe('Water tank full');
    expect(by('Err01').name).toBe('Inverter unit protection');
    expect(by('Err09').name).toBe('Under voltage');
    expect(by('Err12').name).toBe('Input phase loss');
    expect(by('Err13').name).toBe('Output phase loss');
    expect(by('Err14').name).toBe('IGBT module over temperature');
    expect(by('Err23').name).toBe('Short to earth');
    expect(by('Err29').name).toBe('Cumulative power-up time reached');
    expect(by('Err29').note).toMatch(/second "Err26"/);
    expect(by('Err08').note).toMatch(/buffer resistance overload/);
  });
  it('how each clears: alarms restart themselves, trips need STOP/RESET, locks need the distributor', () => {
    for (const c of ['A.SLP', 'A.LFr', 'A.LLd', 'A.OLd', 'A.LPr', 'A.FuL']) expect(by(c).clears).toBe('auto');
    expect(by('Err.98').clears).toBe('dealer');
    expect(by('Err.99').clears).toBe('dealer');
    expect(by('Err14').clearHow).toMatch(/STOP\/RESET/);
    expect(by('Err14').clearHow).toMatch(/DI3/);
    expect(by('Err14').clearHow).toMatch(/P4-02 = 9/);
    expect(by('Err21').clears).toBe('workshop');
    expect(by('Err26').action).toMatch(/PP-01 = 2/);
  });
  it('alarm thresholds and delays are the manual defaults (p38-40)', () => {
    expect(by('A.SLP').clearHow).toMatch(/350 V \/ 250 V/);
    expect(by('A.SLP').clearHow).toMatch(/60 s/);
    expect(by('A.LFr').causes[0]).toMatch(/10 Hz/);
    expect(by('A.LFr').causes[0]).toMatch(/20 s/);
    expect(by('A.LLd').clearHow).toMatch(/PE-24/);
  });
});

describe('SHAOAN settings and limits', () => {
  it('key defaults (p36-41)', () => {
    const s = (c: string) => SHAOAN_SETTINGS.find((x) => x.code === c)!;
    expect(s('PE-00').def).toBe('2');
    expect(s('PE-16').def).toBe('250 V / 150 V');
    expect(s('PE-17').def).toBe('350 V / 250 V');
    expect(s('PE-18').def).toBe('60 s');
    expect(s('P4-02').def).toBe('9');
    expect(s('P9-11').def).toBe('1.0 s');
    expect(s('PP-01').range).toMatch(/2 clear records/);
  });
  it('voltage classes (p3-4, p41)', () => {
    expect(SHAOAN_LIMITS.t4).toMatchObject({ dcMin: 250, dcMax: 800, mpptMin: 486, mpptMax: 750, sleep: 250, wake: 350, underVoltage: 250 });
    expect(SHAOAN_LIMITS.s2).toMatchObject({ dcMin: 150, dcMax: 450, mpptMin: 260, mpptMax: 375, underVoltage: 100 });
  });
  it('model table 380 V (p3): 7.5 kW 17 A, 22 kW 45 A, 110 kW 220 A', () => {
    const a = (kw: number) => SHAOAN_MODELS_380.find((m) => m.kw === kw)!.amps;
    expect(a(7.5)).toBe(17);
    expect(a(22)).toBe(45);
    expect(a(110)).toBe(220);
    expect(SHAOAN_MODELS_380).toHaveLength(17);
  });
});

describe('worked examples (hand-checked)', () => {
  it('A: 19 × 280 W (Voc 38, Vmp 31) × 2 strings for 7.5 kW', () => {
    const r = checkArray({ series: 19, strings: 2, panelW: 280, vmp: 31, voc: 38, beta: -0.003, tMin: 10, pumpKw: 7.5, cls: 't4' });
    expect(r.vmp).toBe(589); // 19 × 31
    expect(r.vocCold).toBe(754.5); // 722 × 1.045 = 754.49
    expect(r.kwp).toBe(10.64); // 38 × 280
    expect(r.ratio).toBe(1.42); // 10.64 / 7.5 = 1.4187
    expect(r.okVmp && r.okVoc && r.okPower).toBe(true);
  });
  it('A: 22 in series would exceed 800 V on a cold morning', () => {
    expect(stringVocCold(22, 38, -0.003, 10)).toBe(873.6); // 836 × 1.045
  });
  it('B: DC for a 380 V pump = 1.41 × 380 = 535.8 → 536 V', () => expect(dcForAc(380)).toBe(536));
  it('C/D: affinity law', () => {
    expect(affinityHz(6, 7.5)).toBe(46.42); // 50 × 0.8^(1/3) = 46.416
    expect(affinityHz(7.5, 7.5)).toBe(50);
    expect(affinityHz(12, 7.5)).toBe(50); // capped at rated
    expect(affinityHz(0, 7.5)).toBe(0);
    expect(Math.round(50 * Math.sqrt(60 / 120) * 10) / 10).toBe(35.4);
  });
});

describe('conditions simulator (manual thresholds)', () => {
  it('normal sun: pumping at 46.42 Hz, no code', () => {
    const r = simulate(BASE);
    expect(r.code).toBeNull();
    expect(r.hz).toBe(46.42);
  });
  it('below 250 V: A.SLP', () => expect(simulate({ ...BASE, dcV: 240 }).code).toBe('A.SLP'));
  it('at 250 V it is awake', () => expect(simulate({ ...BASE, dcV: 250 }).code).toBeNull());
  it('above 800 V: over voltage', () => expect(simulate({ ...BASE, dcV: 820 }).code).toBe('Err07'));
  it('tank full: A.FuL', () => expect(simulate({ ...BASE, tankFull: true }).code).toBe('A.FuL'));
  it('too little power: A.LFr', () => {
    // 50 × (0.0005/7.5)^(1/3) = 2.03 Hz < 10 Hz
    expect(simulate({ ...BASE, solarKw: 0.0005 }).code).toBe('A.LFr');
  });
  it('dry well with PE-22 set: A.LLd; with PE-22 = 0 it keeps running and warns', () => {
    expect(simulate({ ...BASE, wellDry: true }).code).toBe('A.LLd');
    const off = simulate({ ...BASE, wellDry: true, pe22: 0 });
    expect(off.code).toBeNull();
    expect(off.notes.join(' ')).toMatch(/runs dry/);
  });
  it('jammed pump: A.OLd above PE-25, Err10 when PE-25 is off', () => {
    expect(simulate({ ...BASE, jammed: true }).code).toBe('A.OLd'); // 27.2 A > 19 A
    expect(simulate({ ...BASE, jammed: true, pe25: 0 }).code).toBe('Err10');
  });
});

describe('page', () => {
  it('route exists with its own canonical and a short title', () => {
    const p = readFileSync('app/solar-genius-pro/fault-codes/shaoan-pump-inverter/page.tsx', 'utf8');
    expect(p).toContain("canonical: 'https://www.emersoneims.com/solar-genius-pro/fault-codes/shaoan-pump-inverter'");
    const t = /title: '([^']+)'/.exec(p)![1];
    expect(t.length).toBeLessThanOrEqual(45);
  });
  it('server HTML has every code, the erase steps, the IGBT section and all seven drawings', async () => {
    const { default: Guide } = await import('@/components/solar/ShaoanPumpInverterGuide');
    const html = renderToStaticMarkup(<Guide />);
    for (const c of SHAOAN_ALL) expect(html).toContain(c.code);
    for (const id of ['shaoan-keypad-fig', 'shaoan-system-fig', 'shaoan-day-fig', 'shaoan-erase-fig', 'shaoan-power-fig', 'shaoan-diode-fig', 'shaoan-fit-fig']) expect(html).toContain(`id="${id}"`);
    expect((html.match(/<svg/g) || []).length).toBeGreaterThanOrEqual(10);
    expect(html).toContain('STOP/RST');
    expect(html).toContain('Replacing the IGBT module');
    expect(html).toContain('below 10 V DC');
    expect(html).toContain('data-shaoan-erase');
    expect(html).toContain('prefers-reduced-motion');
    expect(html).toContain('754.5 V');
    expect(html).toContain('46.42 Hz');
    expect(html).toContain('35.4 Hz');
  });
  it('linked from the menu, footer, band, guide, solar inverters page, fault-codes guide and sitemap', () => {
    const HREF = '/solar-genius-pro/fault-codes/shaoan-pump-inverter';
    for (const [f, label] of [
      ['components/navigation/TeslaStyleNavigation.tsx', 'SHAOAN Pump Inverter Codes'],
      ['components/layout/PremiumFooter.tsx', 'SHAOAN Solar Pump Inverter Codes'],
      ['components/solar-modules/SolarGeniusGlobalBand.tsx', 'SHAOAN pump inverter codes'],
      ['components/tools/guides/SolarGeniusGuide.tsx', 'SHAOAN solar pump inverter fault codes'],
      ['app/services/solar-inverters/page.tsx', 'SHAOAN solar pump inverter fault codes'],
      ['components/solar/FaultCodeReference.tsx', 'Open the SHAOAN pump inverter guide'],
      ['app/sitemap.ts', ''],
    ] as const) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).toContain(HREF);
      expect(s, f).toContain(label);
    }
    expect(existsSync('components/solar/ShaoanSimulator.tsx')).toBe(true);
  });
});
