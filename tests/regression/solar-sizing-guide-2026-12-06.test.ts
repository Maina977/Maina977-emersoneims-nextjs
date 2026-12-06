/**
 * /solutions/solar-sizing worked examples (audit 2026-12-06 C8, C9).
 * Every expected value below is worked by hand in the comment beside it.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  pvKwp, moduleCount, batteryAh, batteryBank, autonomyDays, inverterKva,
  GUIDE_EXAMPLES, NAIROBI_PSH, NAIROBI_PSH_CLOUDIEST,
} from '@/lib/solar/sizingGuide';

describe('page worked examples', () => {
  it('panel: 10 kWh/day ÷ (5.82 × 0.78) = 10 ÷ 4.5396 = 2.2028 kWp → 5 × 550 W', () => {
    const kwp = pvKwp(10, NAIROBI_PSH);
    expect(kwp).toBeCloseTo(2.20284, 4);
    // 2202.84 W ÷ 550 = 4.0052 → 5 (4 modules = 2.20 kWp, 0.13 % short)
    expect(moduleCount(kwp, 550)).toBe(5);
    // off-grid: 10 ÷ (4.74 × 0.78) = 10 ÷ 3.6972 = 2.7048 kWp → 2704.8/550 = 4.918 → 5
    const og = pvKwp(10, NAIROBI_PSH_CLOUDIEST);
    expect(og).toBeCloseTo(2.70475, 4);
    expect(moduleCount(og, 550)).toBe(5);
  });

  it('battery: 8 kWh × 2 days × 1000 ÷ (0.5 × 48 × 0.85) = 16000 ÷ 20.4 = 784.31 Ah → 4S × 4P of 12 V 200 Ah', () => {
    const ah = batteryAh(8, 2, 0.5, 48, 0.85);
    expect(ah).toBeCloseTo(784.314, 2);
    const bank = batteryBank(ah, 200, 12, 48)!;
    // 48/12 = 4 series; 784.31/200 = 3.92 → 4 parallel; 16 units; 800 Ah; 800 × 48 = 38.4 kWh
    expect(bank).toEqual({ series: 4, parallel: 4, units: 16, bankAh: 800, bankKwh: 38.4 });
    // Needed nominal energy 784.31 × 48 = 37.65 kWh ≤ 38.4 kWh
    expect(bank.bankKwh).toBeGreaterThanOrEqual((ah * 48) / 1000);
  });

  it('inverter: 4 kW × 1.25 = 5 kVA', () => {
    expect(inverterKva(4)).toBe(5);
  });
});

describe('design examples (DoD 0.8, η 0.95, 48 V, PSH 5.82, PR 0.78)', () => {
  // Denominators: PSH×PR = 4.5396; DoD×V×η = 0.8 × 48 × 0.95 = 36.48
  const rows: Array<[string, number, number, number, number, number, number, number]> = [
    // name, pvKwp, modules, arrayKwp, Ah, bank100 parallel, deliveredDays, inverter kVA
    // Basic: 3/4.5396 = 0.66085; 660.85/450 = 1.47 → 2 → 0.9; 3×1.5×1000/36.48 = 123.355; → 2 × 4.8 = 9.6 kWh; 9.6×0.76/3 = 2.432; 1.5×1.25 = 1.875
    ['Basic Home System', 0.66085, 2, 0.9, 123.355, 2, 2.432, 1.875],
    // Standard: 8/4.5396 = 1.76227; 1762.27/450 = 3.92 → 4 → 1.8; 8000/36.48 = 219.298; → 3 → 14.4 kWh; 14.4×0.76/8 = 1.368; 5
    ['Standard Home System', 1.76227, 4, 1.8, 219.298, 3, 1.368, 5],
    // Premium: 20/4.5396 = 4.40567; 4405.67/550 = 8.01 → 9 → 4.95; 20000/36.48 = 548.246; → 6 → 28.8; 28.8×0.76/20 = 1.0944; 10
    ['Premium Home + AC', 4.40567, 9, 4.95, 548.246, 6, 1.0944, 10],
    // Office: 15/4.5396 = 3.30425; 3304.25/550 = 6.008 → 7 → 3.85; 15000/36.48 = 411.184; → 5 → 24; 24×0.76/15 = 1.216; 6.25
    ['Small Office', 3.30425, 7, 3.85, 411.184, 5, 1.216, 6.25],
    // Warehouse: 100/4.5396 = 22.0284; 22028.4/550 = 40.05 → 41 → 22.55; 100000/36.48 = 2741.23; → 28 → 134.4; 134.4×0.76/100 = 1.02144; 62.5
    ['Commercial (Warehouse)', 22.0284, 41, 22.55, 2741.23, 28, 1.02144, 62.5],
  ];
  for (const [name, kwp, modules, arr, ah, par, days, kva] of rows) {
    it(name, () => {
      const e = GUIDE_EXAMPLES.find((x) => x.name === name)!;
      expect(e).toBeTruthy();
      expect(e.pvKwp).toBeCloseTo(kwp, 3);
      expect(e.modules).toBe(modules);
      expect(e.arrayKwp).toBeCloseTo(arr, 6);
      expect(e.arrayKwp).toBeGreaterThanOrEqual(e.pvKwp);
      expect(e.batteryAh).toBeCloseTo(ah, 2);
      expect(e.bank100Ah!.parallel).toBe(par);
      expect(e.deliveredDays).toBeCloseTo(days, 4);
      expect(e.deliveredDays).toBeGreaterThanOrEqual(e.autonomy);
      expect(e.inverterMinKva).toBeCloseTo(kva, 6);
    });
  }
});

describe('edge cases: no NaN shown as a number, no silent nonsense', () => {
  it('zero, negative, non-finite inputs give NaN / null', () => {
    expect(pvKwp(0, 5.82)).toBeNaN();
    expect(pvKwp(-5, 5.82)).toBeNaN();
    expect(pvKwp(10, 0)).toBeNaN();
    expect(pvKwp(10, 5.82, 1.5)).toBeNaN(); // PR > 1 is impossible
    expect(pvKwp(Infinity, 5.82)).toBeNaN();
    expect(moduleCount(NaN, 550)).toBeNaN();
    expect(moduleCount(2, 0)).toBeNaN();
    expect(batteryAh(8, 2, 50, 48, 0.85)).toBeNaN(); // DoD given as percent, not fraction
    expect(batteryAh(8, 2, 0.5, 48, 85)).toBeNaN();
    expect(batteryAh(8, 0, 0.5, 48, 0.85)).toBeNaN();
    expect(batteryBank(100, 200, 12, 50)).toBeNull(); // 50/12 is not whole
    expect(batteryBank(-1, 200, 12, 48)).toBeNull();
    expect(autonomyDays(10, 0, 0.8, 0.95)).toBeNaN();
    expect(inverterKva(-4)).toBeNaN();
  });
  it('exact multiples do not round up an extra module (floating-point guard)', () => {
    expect(moduleCount(1.1, 550)).toBe(2); // 1100/550 = 2.0000000000000004 in floats
    expect(batteryBank(400, 200, 12, 48)!.parallel).toBe(2);
  });
  it('huge loads stay finite', () => {
    const k = pvKwp(1e6, 5.82);
    expect(Number.isFinite(k)).toBe(true);
    expect(Number.isFinite(moduleCount(k, 550))).toBe(true);
  });
});

describe('page source', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'app/solutions/solar-sizing/page.tsx'), 'utf8');
  it('no hard-coded wrong battery example or unsourced installed prices', () => {
    expect(src).not.toContain('4 × 200Ah batteries in series-parallel');
    expect(src).not.toMatch(/estimatedCost/);
    expect(src).not.toMatch(/KES\s*[\d,]+\s*-\s*[\d,]+/);
    expect(src).not.toContain('Up to 30% more energy');
  });
  it('LiFePO4 price comes from market row C4; others ask for a quotation', () => {
    expect(src).toContain("priced('C4')");
    expect(src).toContain("cost: 'C4'");
    expect(src).toContain('REQUEST_A_QUOTATION');
  });
});
