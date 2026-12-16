// Thin-page batch 1 (owner 2026-12-16): generator size pages get worked figures, a size drawing and questions.
// Hand-checked: 100 kVA → 80 kW, 100,000/(√3×415) = 139.1 A, Nairobi 86 kVA / 69 kW, floor 24 kW;
// 10 kVA single-phase → 10,000/240 = 41.7 A; 750 kVA → 1043.4 A.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { sizeNumbers } from '@/components/generators/SizeEngineering';
import { GENERATOR_SIZES, getGeneratorSize } from '@/lib/products/generatorSizes';

describe('generator size engineering numbers', () => {
  it('hand-checked values', () => {
    expect(sizeNumbers(getGeneratorSize('100-kva')!)).toEqual({ kw: 80, amps: 139.1, derate: 0.14, nairobiKva: 86, nairobiKw: 69, minKw: 24 });
    expect(sizeNumbers(getGeneratorSize('10-kva')!).amps).toBe(41.7);
    expect(sizeNumbers(getGeneratorSize('750-kva')!).amps).toBe(1043.4);
  });
  it('every size: the Nairobi figure is below the rating and the floor below the Nairobi figure', () => {
    for (const g of GENERATOR_SIZES) {
      const n = sizeNumbers(g);
      expect(n.nairobiKw).toBeLessThan(n.kw);
      expect(n.minKw).toBeLessThan(n.nairobiKw);
    }
  });
  it('the size template renders the section and the shared drawings', () => {
    const p = readFileSync('app/generators/sizes/[size]/page.tsx', 'utf8');
    expect(p).toMatch(/<SizeEngineering g=\{g\} \/>/);
    expect(p).toMatch(/<PageVisuals topic="backup" panel \/>/);
    expect(readFileSync('components/generators/SizeEngineering.tsx', 'utf8')).toMatch(/role="img"/);
  });
});

describe('generator brand and engine-parts pages carry drawings (thin-page upgrade 2026-12-16)', () => {
  it('used-brand template and engine-parts template render the reference drawings', () => {
    expect(readFileSync('components/generators/sales/UsedBrandPage.tsx', 'utf8')).toContain('<PageVisuals topic="generators" />');
    expect(readFileSync('app/generators/spare-parts/engine/[engine]/page.tsx', 'utf8')).toContain('<PageVisuals topic="maintenance" panel />');
  });
});

describe('maintenance pages carry drawings (thin-page upgrade 2026-12-16)', () => {
  it('maintenance companion and maintenance hub', () => {
    expect(readFileSync('app/generators/maintenance-companion/page.tsx', 'utf8')).toContain('<PageVisuals topic="maintenance" />');
    expect(readFileSync('app/maintenance-hub/page.tsx', 'utf8')).toContain('<PageVisuals topic="safety" />');
  });
});
