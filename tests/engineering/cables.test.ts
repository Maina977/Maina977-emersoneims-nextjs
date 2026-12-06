/**
 * Cable sizing reference (2026-12-06): hand-checked arithmetic, table integrity,
 * route wiring and the rendered page.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PVC_CU_TWO_LOADED, PVC_CU_THREE_LOADED_B1, SIZES_MM2, smallestSizeTwoLoaded, smallestSizeThreeLoadedB1,
  voltageDrop, adiabaticMinMm2, coordinationOk, threePhaseCurrent, CABLE_TYPES,
} from '@/lib/engineering/cables';
import { CABLE_EXAMPLES } from '@/lib/engineering/cableExamples';
import { AMBIENT_AIR_PVC } from '@/lib/solar/cableCorrections';
// Method C table already reviewed in the repo (SolarCalculatorEngine; lib/hub/dcCable reuses it).
const engineSrc = readFileSync(path.join(process.cwd(), 'components/solar-modules/crc/core/calculator/SolarCalculatorEngine.ts'), 'utf8');
const AMPACITY_A: [number, number][] = JSON.parse(/const AMPACITY_A: \[number, number\]\[\] = (\[[\s\S]*?\]);/.exec(engineSrc)![1].replace(/\s+/g, '').replace(/,\]$/, ']'));
import { CABLE_B1_TWO_LOADED, CABLE_B1_THREE_LOADED } from '@/components/solar/acCableSizing';
import CableSizingPage from '@/app/repair-centre/cable-sizing/page';

vi.setConfig({ testTimeout: 60_000 });

describe('tables', () => {
  it('every column has one value per size and rises with size', () => {
    for (const [m, col] of Object.entries(PVC_CU_TWO_LOADED)) {
      expect(col.length, m).toBe(SIZES_MM2.length);
      for (let i = 1; i < col.length; i++) expect(col[i], `${m} ${SIZES_MM2[i]}`).toBeGreaterThan(col[i - 1]);
    }
  });
  it('agrees with the tables already reviewed in the repo (method C, B1 two and three loaded)', () => {
    for (const [mm2, a] of AMPACITY_A) expect(PVC_CU_TWO_LOADED.C[SIZES_MM2.indexOf(mm2 as never)], `C ${mm2}`).toBe(a);
    for (const [mm2, a] of CABLE_B1_TWO_LOADED) expect(PVC_CU_TWO_LOADED.B1[SIZES_MM2.indexOf(mm2 as never)], `B1 ${mm2}`).toBe(a);
    expect(PVC_CU_THREE_LOADED_B1.map((r) => [...r])).toEqual(CABLE_B1_THREE_LOADED);
  });
  it('spot values (BS 7671 4D1A/4D2A = IEC B.52.2/B.52.10)', () => {
    const at = (m: keyof typeof PVC_CU_TWO_LOADED, s: number) => PVC_CU_TWO_LOADED[m][SIZES_MM2.indexOf(s as never)];
    expect(at('A1', 2.5)).toBe(19.5);
    expect(at('B1', 2.5)).toBe(24);
    expect(at('C', 2.5)).toBe(27);
    expect(at('E', 16)).toBe(94);
    expect(at('A2', 10)).toBe(43);
    expect(at('B2', 50)).toBe(133);
  });
});

describe('arithmetic (hand-checked)', () => {
  it('three-phase current: 100 kVA at 400 V = 144.34 A', () => {
    expect(threePhaseCurrent(100)).toBeCloseTo(144.338, 3);
  });
  it('selection with Ca 0.87: 25 A on method C needs 4 mm² (2.5 mm²: 27 × 0.87 = 23.49 A < 25)', () => {
    expect(AMBIENT_AIR_PVC[40]).toBe(0.87);
    const p = smallestSizeTwoLoaded('C', 25, 0.87)!;
    expect(p.mm2).toBe(4);
    expect(p.iz).toBeCloseTo(31.32, 2);
  });
  it('selection three loaded B1: 160 A with Ca 0.87 needs 95 mm² (70: 171 × 0.87 = 148.77 < 160)', () => {
    const p = smallestSizeThreeLoadedB1(160, 0.87)!;
    expect(p.mm2).toBe(95);
    expect(p.iz).toBeCloseTo(180.09, 2);
    expect(smallestSizeThreeLoadedB1(300, 0.87)).toBeUndefined();
  });
  it('voltage drop, single phase: 2 × 0.0225 × 20 / 4 × 21.739 = 4.891 V = 2.127 %', () => {
    const v = voltageDrop({ b: 2, lengthM: 20, mm2: 4, ibA: 5000 / 230, cosPhi: 1, u0: 230 });
    expect(v.volts).toBeCloseTo(4.891, 3);
    expect(v.pct).toBeCloseTo(2.127, 3);
  });
  it('voltage drop, three phase with reactance: (0.0225×50/95×0.8 + 0.00008×50×0.6) × 144.338 = 1.714 V', () => {
    // 0.0225×50/95 = 0.0118421; ×0.8 = 0.0094737; + 0.0024 = 0.0118737; × 144.338 = 1.71382
    const v = voltageDrop({ b: 1, lengthM: 50, mm2: 95, ibA: threePhaseCurrent(100), cosPhi: 0.8, u0: 230 });
    expect(v.volts).toBeCloseTo(1.7138, 3);
    expect(v.pct).toBeCloseTo(0.7451, 3);
  });
  it('adiabatic: √(6000² × 0.1) / 115 = 1897.37 / 115 = 16.50 mm²', () => {
    expect(adiabaticMinMm2(6000, 0.1, 115)).toBeCloseTo(16.499, 2);
  });
  it('coordination Ib ≤ In ≤ Iz', () => {
    expect(coordinationOk(21.7, 25, 31.3)).toBe(true);
    expect(coordinationOk(21.7, 25, 23.5)).toBe(false);
    expect(coordinationOk(30, 25, 40)).toBe(false);
  });
  it('worked examples state the computed results', () => {
    const text = JSON.stringify(CABLE_EXAMPLES);
    expect(text).toMatch(/4 mm² copper: Iz 31\.3 A, drop 2\.13 %/);
    expect(text).toMatch(/95 mm² copper per phase: Iz 180\.1 A, drop 0\.75 %/);
    expect(text).toMatch(/Minimum 16\.5 mm²/);
    expect(text).not.toMatch(/coordination check failed/);
  });
});

describe('cable types', () => {
  it('cover generators, solar, inverters, batteries, UPS, motors and borehole pumps, each with a standard', () => {
    const jobs = CABLE_TYPES.map((r) => r.job).join(' ');
    for (const j of ['Generator', 'Solar', 'inverters', 'Batteries', 'UPS', 'Motors', 'Borehole']) expect(jobs).toMatch(new RegExp(j));
    for (const r of CABLE_TYPES) expect(r.standard.length).toBeGreaterThan(5);
    expect(JSON.stringify(CABLE_TYPES)).toMatch(/EN 50618 \(H1Z2Z2-K\)/);
  });
});

describe('route', () => {
  type MW = (req: NextRequest) => Response;
  let middleware: MW;
  beforeAll(async () => { middleware = (await import('@/middleware')).middleware as unknown as MW; });
  const call = (p: string) => middleware(new NextRequest(`https://www.emersoneims.com${p}`, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'x-forwarded-for': '10.8.0.1', host: 'www.emersoneims.com' },
  }));
  it('passes the page and 404s anything below it', () => {
    expect(call('/repair-centre/cable-sizing').status).toBe(200);
    expect(call('/repair-centre/cable-sizing/extra').status).toBe(404);
  });
  it('is listed in the sitemap source and llms.txt', () => {
    expect(readFileSync(path.join(process.cwd(), 'app/sitemap.ts'), 'utf8')).toMatch(/\/repair-centre\/cable-sizing/);
    expect(readFileSync(path.join(process.cwd(), 'public/llms.txt'), 'utf8')).toMatch(/\/repair-centre\/cable-sizing\)/);
  });
  it('renders the tables and examples into HTML', () => {
    const html = renderToStaticMarkup(CableSizingPage());
    expect(html).toMatch(/<h1[^>]*>Cable Sizing Reference/);
    expect(html).toMatch(/Table G\.52\.1/);
    expect(html).toMatch(/H1Z2Z2-K/);
    expect(html).toMatch(/461/);
  });
});
