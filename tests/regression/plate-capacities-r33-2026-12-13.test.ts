/**
 * Plate reader capacities beyond Caterpillar and Komatsu (owner audit 2026-12-13: "once a plate is sent, give the
 * oil, coolant and hydraulic quantities"). Every figure below was read by hand from the maker's own document
 * (copies kept in EmersonEIMS-proposals/plant-capacities-r33/): Hitachi ZX200-5G brochure (service refill
 * capacities), Volvo CE EC210D Tier 3 brochure (service refill), SANY global SY215C product page. Where a maker
 * publishes only some capacities (SANY: no engine oil), only those are listed and the note says so.
 */
import { describe, it, expect } from 'vitest';
import specs from '@/lib/plant-oracle/data/machine-specs.json';
import { findMachine, sortedCapacities, type SpecTable } from '@/lib/plant-oracle/machineSpecs';

const T = specs as SpecTable;
const caps = (make: string, model: string) => {
  const r = findMachine(make, model, T.rows).exact;
  expect(r, `${make} ${model}`).toHaveLength(1);
  return Object.fromEntries(sortedCapacities(r[0].capacities).map((c) => [c.kind, c.litres]));
};

describe('maker-published capacities', () => {
  it('Hitachi ZX200-5G and ZX210LC-5G: 400 fuel, 23 coolant, 25 oil, 135 tank, 240 system, swing 6.2, travel 6.8 each', () => {
    for (const m of ['ZX200-5G', 'ZX210LC-5G']) {
      expect(caps('Hitachi', m)).toEqual({ fuel: 400, coolant: 23, 'engine-oil': 25, 'hydraulic-tank': 135, 'hydraulic-system': 240, 'swing-drive': 6.2, 'final-drive': 6.8 });
    }
  });
  it('Volvo CE EC210D and EC210DL: 375 fuel, 300 system, 160 tank, 17 oil, 15 coolant, slew 8.6, travel 5.8 each', () => {
    for (const m of ['EC210D', 'EC210DL']) {
      expect(caps('Volvo CE', m)).toEqual({ fuel: 375, 'hydraulic-system': 300, 'hydraulic-tank': 160, 'engine-oil': 17, coolant: 15, 'swing-drive': 8.6, 'final-drive': 5.8 });
    }
  });
  it('SANY SY215C: only what SANY publishes (340 fuel, 239 hydraulic tank, 29 radiator); no engine oil invented', () => {
    expect(caps('SANY', 'SY215C')).toEqual({ fuel: 340, 'hydraulic-tank': 239, coolant: 29 });
    const r = findMachine('SANY', 'SY215C', T.rows).exact[0];
    expect(r.note).toMatch(/engine oil/);
  });
  it('a plate read from a photo finds the machine (O read for 0) and the engine', () => {
    expect(findMachine('Hitachi', 'ZX2OO-5G', T.rows).exact[0]?.engine).toBe('Isuzu CC-6BG1T');
    expect(findMachine('Volvo CE', 'EC 210 D', T.rows).exact[0]?.engine).toBe('Volvo D5E');
  });
  it('an older generation is never given these numbers as its own (ZX200-3 is only "similar")', () => {
    const r = findMachine('Hitachi', 'ZX200-3', T.rows);
    expect(r.exact).toHaveLength(0);
  });
  it('the Caterpillar and Komatsu rows are still all there', () => {
    expect(T.rows.filter((r) => r.make === 'Caterpillar')).toHaveLength(66);
    expect(T.rows.filter((r) => r.make === 'Komatsu')).toHaveLength(82);
  });
});
