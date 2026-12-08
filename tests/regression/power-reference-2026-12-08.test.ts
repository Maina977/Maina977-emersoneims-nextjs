/**
 * UPS / inverter engineering reference (2026-12-08). Expected values are worked by hand (shown in comments), so a
 * change in powerCalcs.ts that alters any published number fails here.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dcCurrent, voltageDrop2Wire, minAreaForDrop, nextCableSize, batteryAh, runtimeHours, upsCheck, lineCurrent, bank, COPPER_RESISTIVITY_20C, RACK_UNIT_MM, RACK_PANEL_WIDTH_MM } from '@/lib/repair-centre/powerCalcs';

describe('constants', () => {
  it('copper 1/58 Ω·mm²/m, 1U 44.45 mm (1.75 in), 19 in = 482.6 mm', () => {
    expect(COPPER_RESISTIVITY_20C).toBeCloseTo(0.017241, 6);
    expect(RACK_UNIT_MM).toBeCloseTo(1.75 * 25.4, 6);
    expect(RACK_PANEL_WIDTH_MM).toBeCloseTo(19 * 25.4, 6);
  });
});

describe('DC current table (η = 0.9)', () => {
  it.each([
    // P, V, hand: P / (V × 0.9)
    [1000, 12, 92.59], [1000, 24, 46.30], [1000, 48, 23.15],
    [3000, 12, 277.78], [3000, 24, 138.89], [3000, 48, 69.44],
    [5000, 48, 115.74], [10000, 48, 231.48], [10000, 12, 925.93],
  ])('%i W at %i V = %f A', (p, v, a) => expect(dcCurrent(p, v, 0.9)).toBeCloseTo(a, 2));
});

describe('worked example 1: 5 kW at 48 V, 2 m, 1 %', () => {
  const i = dcCurrent(5000, 48, 0.9); // 115.74 A
  it('minimum area 2·2·115.74/58/0.48 = 16.63 mm² → 25 mm²', () => {
    expect(minAreaForDrop(2, i, 48, 1)).toBeCloseTo(16.63, 2);
    expect(nextCableSize(16.63)).toBe(25);
  });
  it('drop on 25 mm² = 2·2·115.74/58/25 = 0.319 V (0.67 %)', () => {
    expect(voltageDrop2Wire(2, i, 25)).toBeCloseTo(0.3193, 3);
  });
  it('fuse 1.25 × 115.74 = 144.68 A → 160 A', () => expect(i * 1.25).toBeCloseTo(144.68, 2));
});

describe('worked example 2: 3 kW at 12 V, 1 m, 1 %', () => {
  it('277.78 A needs 2·1·277.78/58/0.12 = 79.82 mm² → 95 mm²', () => {
    const i = dcCurrent(3000, 12, 0.9);
    expect(minAreaForDrop(1, i, 12, 1)).toBeCloseTo(79.82, 2);
    expect(nextCableSize(79.82)).toBe(95);
  });
});

describe('worked example 3: 1 kW for 5 h at 48 V', () => {
  it('lead-acid 50 % DoD: 5000 / 21.6 = 231.48 Ah; lithium 80 %: 5000 / 34.56 = 144.68 Ah', () => {
    expect(batteryAh(1000, 5, 48, 0.9, 0.5)).toBeCloseTo(231.48, 2);
    expect(batteryAh(1000, 5, 48, 0.9, 0.8)).toBeCloseTo(144.68, 2);
  });
  it('runtime is the inverse of capacity', () => expect(runtimeHours(231.48, 48, 0.9, 0.5, 1000)).toBeCloseTo(5, 3));
  it('4 × 12 V 200 Ah in series = 48 V 200 Ah 9.6 kWh; 2 strings = 400 Ah', () => {
    expect(bank(12, 200, 4, 1)).toEqual({ volts: 48, ah: 200, kwh: 9.6 });
    expect(bank(12, 200, 2, 2)).toEqual({ volts: 24, ah: 400, kwh: 9.6 });
  });
});

describe('worked example 4: 2,400 W at PF 0.9, 80 % design limit', () => {
  it('3 kVA (2,700 W): 88.9 % of W and VA, above the limit', () => {
    expect(upsCheck({ loadW: 2400, loadPf: 0.9, upsVa: 3000, upsPf: 0.9, maxLoadingPct: 80 })).toEqual({ loadVa: 2667, upsW: 2700, wPct: 88.9, vaPct: 88.9, ok: false });
  });
  it('6 kVA (5,400 W): 44.4 %, within the limit', () => {
    expect(upsCheck({ loadW: 2400, loadPf: 0.9, upsVa: 6000, upsPf: 0.9, maxLoadingPct: 80 })).toMatchObject({ upsW: 5400, wPct: 44.4, vaPct: 44.4, ok: true });
  });
});

describe('AC line currents at 230/400 V', () => {
  it('6 kVA 1-ph 26.09 A; 20 kVA 3-ph 28.87 A; 60 kVA 3-ph 86.60 A', () => {
    expect(lineCurrent(6000, 230, 1)).toBeCloseTo(26.09, 2);
    expect(lineCurrent(20000, 400, 3)).toBeCloseTo(28.87, 2);
    expect(lineCurrent(60000, 400, 3)).toBeCloseTo(86.60, 2);
  });
});

describe('page wiring and claim rules', () => {
  const ref = readFileSync('components/repair-centre/reference/PowerReference.tsx', 'utf8');
  const figs = readFileSync('components/repair-centre/reference/Figures.tsx', 'utf8');
  it('mounted on the hub page for ups and inverters only', () => {
    const page = readFileSync('app/repair-centre/[hub]/page.tsx', 'utf8');
    expect(page).toContain('hasPowerReference(hub.slug) && <PowerReference hub={hub.slug} />');
    expect(ref).toContain("slug === 'ups' || slug === 'inverters'");
  });
  it('has the requested illustrations', () => {
    for (const name of ['UpsTopologies', 'InverterTypes', 'TowerAndRack', 'UpsSizes', 'InverterSizes', 'HouseInstallation', 'OfficeInstallation', 'ServerRoomInstallation', 'UpsSingleLine', 'InverterSingleLine', 'BatteryArrangements', 'Positioning', 'UpsRepairBlocks', 'InverterRepairBlocks']) {
      expect(figs).toContain(`export function ${name}(`);
      expect(ref).toContain(`<F.${name} />`);
    }
  });
  it('no unsourced figures: no ventilation coefficient, no licence classes, no prices', () => {
    expect(ref + figs).not.toMatch(/Igas|0\.05 ?×|class T1|T2 technician|KES ?\d/);
  });
  it('every figure has a title and a caption', () => {
    expect((figs.match(/<Fig /g) ?? []).length).toBe(14);
    expect((figs.match(/caption=/g) ?? []).length).toBe(14);
  });
});
