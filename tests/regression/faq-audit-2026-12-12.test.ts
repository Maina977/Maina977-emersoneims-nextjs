/**
 * /faq audit 2026-12-12. Page-depth batch 5 (r25) made every FAQ answer part of the server HTML, and the
 * r25 production check (sales-pages-check, KES figures) then flagged unsourced prices on /faq. A full audit of the
 * 34 answers found these, now corrected from the site's own sources:
 * - Solar cost (sol-1, Jan 2026, never audited): 3/5/10/50 kW prices and a "3-4 year" ROI that contradicted the
 *   published solar guide (lib/pricing/publishedPrices.ts: 5 kWp KES 600,000 – 800,000, 5–6 year payback).
 * - Generator installation (price-1): "published guide KES 150,000 – 500,000 / 500,000 – 2,000,000" had no
 *   source; /pricing deliberately shows installation without a price (lib/pricing/servicePricing.ts).
 * - Fuel use (gen-6): 4-5 / 10-12 / 20-25 / 40-50 L/hr overstated; now the Cummins C22 D5 data sheet (4.1 L/hr)
 *   and the HOMER linear curve (lib/calculators/generatorSizing.ts, blog Diesel Generation).
 * - Warranty (gen-warranty): "1-3 years or 2000 hours", "UPS 2-3 years", "all manufacturer-backed" against the
 *   owner-confirmed terms in lib/commercial/policy.ts (2 years every generator sold, 6 months repairs).
 * - Rentals "20 to 500 kVA ... fuel management" against /generators/rental (5 kVA to 2 MVA, fuel per agreement).
 * - Oracle "works fully offline" / "25+ fault codes" / "confidence scoring": public/sw-oracle.js caches no pages
 *   since 2026-11-25 and lookups call /api/generator-oracle/*.
 * - Unconfirmed: "30-60 day credit", "AMC 3-5% of equipment value", "discounted parts", Tesla Powerwall,
 *   overhaul at "2000-3000 hours", life "15,000 to 25,000+ hours".
 * Also: "Vertiv (formerly Emerson)" in the UPS FAQ (identity rule: the company is not linked to Emerson Electric).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { getPriceGuide } from '@/lib/pricing/publishedPrices';

const read = (p: string) => readFileSync(p, 'utf8');
const faq = () => read('app/faq/page.tsx');

describe('/faq audit 2026-12-12', () => {
  it('solar cost answer quotes the published solar guide, not its own figures', () => {
    const guide = getPriceGuide('solar-installation-cost-kenya');
    expect(guide).toBeDefined();
    const rows = guide!.rows;
    const fiveKw = rows.find((r) => /^5 kWp residential rooftop, no battery$/.test(r.item));
    const overall = rows.find((r) => /overall range/.test(r.item));
    expect(fiveKw?.price).toBe('KES 600,000 – 800,000');
    expect(fiveKw?.note).toMatch(/KES 120,000 a year · 5–6 year payback/);
    expect(overall?.price).toBe('KES 120,000 – 15,000,000+');
    const s = faq();
    expect(s).toContain(fiveKw!.price);
    expect(s).toMatch(/saves about KES 120,000 a year and pays back in 5–6 years/);
    expect(s).toMatch(/from KES 120,000 for small domestic systems to KES 15,000,000 and more/);
    expect(s).not.toMatch(/350,000-450,000|550,000-700,000|1\.1M-1\.4M|5M-6\.5M|ROI is typically 3-4 years/);
  });

  it('generator installation has no unsourced price', () => {
    expect(faq()).not.toMatch(/150,000 – 500,000|500,000 – 2,000,000/);
    expect(faq()).toMatch(/Installation is quoted separately from the generator\. It is quoted after a site survey/);
  });

  it('every KES figure left on /faq comes from the published solar guide', () => {
    const kes = [...faq().matchAll(/KES\s?(\d{1,3}(?:,\d{3})+)/g)].map((m) => m[1]);
    expect(kes.length).toBeGreaterThan(0);
    for (const k of kes) expect(['600,000', '800,000', '120,000', '15,000,000']).toContain(k);
  });

  it('fuel figures follow the Cummins data sheet and the HOMER linear curve', () => {
    // HOMER: F = 0.273 × P + 0.033 × Prated (L/hr, kW). At 75% load and 0.8 PF: F = 0.23775 × 0.8 × kVA.
    const homer = (kva: number) => 0.273 * 0.75 * 0.8 * kva + 0.033 * 0.8 * kva;
    expect(homer(50)).toBeCloseTo(9.51, 2);
    expect(homer(100)).toBeCloseTo(19.02, 2);
    expect(homer(200)).toBeCloseTo(38.04, 2);
    const s = faq();
    expect(s).toMatch(/20 kVA set uses about 4\.1 L\/hr \(Cummins C22 D5 data sheet\)/);
    expect(s).toMatch(/50 kVA set uses about 9\.5 L\/hr, 100 kVA about 19 L\/hr and 200 kVA about 38 L\/hr/);
    expect(s).not.toMatch(/20kVA uses 4-5 L\/hr|40-50 L\/hr/);
  });

  it('warranty answer matches the owner-confirmed terms', () => {
    const s = faq();
    expect(s).toMatch(/Generators we sell, new and used: 2 years from commissioning/);
    expect(s).toMatch(/6 months on our workmanship/);
    expect(s).not.toMatch(/1-3 years or 2000 hours|UPS systems 2-3 years|All warranties are manufacturer-backed/);
  });

  it('rental range matches /generators/rental', () => {
    expect(read('app/generators/rental/page.tsx')).toMatch(/5 kVA to 2 MVA/);
    expect(faq()).toMatch(/from 5 kVA to 2 MVA in all 47 counties/);
    expect(faq()).not.toMatch(/20kVA to 500kVA|fuel management/);
  });

  it('Oracle answers do not promise offline use, a code count or confidence scores', () => {
    expect(read('public/sw-oracle.js')).toMatch(/caches only the two notification icons/);
    const s = faq();
    expect(s).toMatch(/the Generator Oracle needs an internet connection/);
    expect(s).not.toMatch(/works fully offline|25\+ (fault )?codes|confidence scoring/);
  });

  it('unconfirmed commercial claims are gone', () => {
    expect(faq()).not.toMatch(/30-60 day credit|3-5% of equipment value|discounted parts|Tesla Powerwall|2000-3000 hours|15,000 to 25,000/);
  });

  it('no Emerson Electric association in the UPS FAQ', () => {
    expect(read('lib/services/allServices.ts')).not.toMatch(/formerly Emerson/);
  });
});
