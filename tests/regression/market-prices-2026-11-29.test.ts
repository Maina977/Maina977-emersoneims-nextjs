/**
 * Owner decision 2026-11-29: where company prices disagree with the market, use
 * current market prices, labelled indicative, from ONE sourced and dated file
 * (data/pricing/market-reference-2026-11.json). Items the reference could not
 * price keep "Request a quotation". VOLTKA owner-confirmed prices never change.
 * Owner position 2026-11-29: government fees are never in an EmersonEIMS price.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  MARKET_REFERENCE, MARKET_BASIS, MARKET_PRICE_LABEL, marketRow, priced, isDisplayable, rangeText, REQUEST_A_QUOTATION,
} from '@/lib/pricing/marketReference';
import { PRICING_SERVICES, itemCost } from '@/lib/pricing/servicePricing';
import { PRICE_GUIDES } from '@/lib/pricing/publishedPrices';
import { SEED_CATALOG, MARKET_SERVICE_ITEMS } from '@/lib/pricing/catalog';
import { VOLTKA_CONFIRMED_PRICES, VOLTKA_PRICES_AS_OF } from '@/lib/pricing/voltkaConfirmedPrices';
import {
  PRICE_BASIS, PANEL_KES_PER_W, BATTERY_KES_PER_KWH, INVERTER_HYBRID_BANDS, pricesVerified, sizeSolar,
} from '@/lib/solar/sizing';
import { marketReferenceLines } from '@/lib/solar/marketLines';
import { computeCanonicalEconomics } from '@/external/borehole-ai-engine/src/reportShared';
import { costSourcing } from '@/external/borehole-ai-engine/src/costSources';
import { MARKET_ITEM_ROWS } from '@/external/borehole-ai-engine/src/projectPricing';
import { parseRatesFile } from '@/lib/qs/rateBuildUp';

const read = (f: string) => fs.readFileSync(path.resolve(f), 'utf8');
const hasSourceAndDate = (id: string) => {
  const r = marketRow(id);
  expect(isDisplayable(r), id).toBe(true);
  expect(r.sources.some((u) => u.startsWith('https://')), `${id} source`).toBe(true);
  expect(r.publicationDate || MARKET_REFERENCE.accessDate, `${id} date`).toBeTruthy();
  return r;
};

describe('the one market reference file', () => {
  it('every row carries id, label, unit, VAT basis, sources, publisher, date, confidence; basis is owner-approved 2026-11-29', () => {
    expect(MARKET_BASIS).toBe('market reference, owner-approved 2026-11-29');
    expect(MARKET_REFERENCE.accessDate).toBe('2026-11-29');
    const ids = new Set<string>();
    for (const r of MARKET_REFERENCE.rows) {
      expect(ids.has(r.id), r.id).toBe(false); ids.add(r.id);
      for (const k of ['label', 'unit', 'vat', 'publisher', 'publicationDate'] as const) expect(String(r[k]).length, `${r.id}.${k}`).toBeGreaterThan(0);
      expect(['high', 'medium', 'low']).toContain(r.confidence);
      expect(Array.isArray(r.sources)).toBe(true);
      if (r.lowKes != null && r.highKes != null) expect(r.lowKes, r.id).toBeLessThanOrEqual(r.highKes);
      if (r.typicalKes != null && r.lowKes != null) expect(r.typicalKes, r.id).toBeGreaterThanOrEqual(r.lowKes);
    }
    // 61 reference rows; B12 is held as two rows (cap, seal).
    expect(MARKET_REFERENCE.rows).toHaveLength(62);
  });

  it('statutory rows are never displayable as a price; only official-schedule rows give fee guidance', () => {
    for (const r of MARKET_REFERENCE.rows.filter((x) => x.kind === 'statutory')) expect(isDisplayable(r), r.id).toBe(false);
    expect(marketRow('A12').officialRef).toBeNull(); // secondary source, not an official schedule
    expect(marketRow('B19').officialRef).toBeNull();
  });

  // The figures are copied from the reference document, not invented: compare every
  // numeric low/typical/high cell of sections B-E with the JSON (skipped where the
  // proposals folder is not on this machine).
  const md = 'C:/Users/User/Documents/EmersonEIMS-proposals/MARKET-PRICE-REFERENCE-2026-11-29.md';
  it.skipIf(!fs.existsSync(md))('JSON figures equal the reference document cell for cell', () => {
    const num = (s: string) => { const m = s.replace(/\*\*/g, '').match(/^\s*([\d,]+(?:\.\d+)?)/); return m ? Number(m[1].replace(/,/g, '')) : null; };
    const lines = fs.readFileSync(md, 'utf8').split(/\r?\n/).filter((l) => /^\| [BCDE]\d+ \|/.test(l));
    let compared = 0;
    for (const l of lines) {
      const c = l.split('|').map((x) => x.trim());
      const id = c[1];
      const [lo, ty, hi] = [num(c[4]), num(c[5]), num(c[6])];
      const row = MARKET_REFERENCE.rows.find((r) => r.id === id);
      if (!row || row.kind !== 'market') continue; // B12 split; D10 floor only
      if (/per t/.test(c[3])) continue; // D7: per-tonne figures sit in brackets
      if (row.unit === 'per kWh') continue; // C4: per-kWh figures sit in brackets
      if (lo != null) { expect(row.lowKes, `${id} low`).toBe(lo); compared++; }
      if (ty != null && !/from/i.test(c[5])) { expect(row.typicalKes, `${id} typical`).toBe(ty); compared++; }
      if (hi != null) { expect(row.highKes, `${id} high`).toBe(hi); compared++; }
    }
    expect(compared).toBeGreaterThan(60);
    // Bracketed values, by hand: D7 1,600/1,900/2,500 per t; C4 17,000/22,000/30,000 per kWh; B12 8,000/14,000/20,000 and 15,000/25,000/35,000.
    expect([marketRow('D7').lowKes, marketRow('D7').typicalKes, marketRow('D7').highKes]).toEqual([1600, 1900, 2500]);
    expect([marketRow('C4').lowKes, marketRow('C4').typicalKes, marketRow('C4').highKes]).toEqual([17000, 22000, 30000]);
    expect([marketRow('B12a').lowKes, marketRow('B12a').typicalKes, marketRow('B12a').highKes]).toEqual([8000, 14000, 20000]);
    expect([marketRow('B12b').lowKes, marketRow('B12b').typicalKes, marketRow('B12b').highKes]).toEqual([15000, 25000, 35000]);
  });
});

describe('/pricing: every displayed price maps to a reference row with a source and date', () => {
  it('each item is the market range of its row, or "Request a quotation"', () => {
    let priced = 0;
    for (const s of PRICING_SERVICES) for (const i of s.items) {
      if (i.ref) { const r = hasSourceAndDate(i.ref); expect(itemCost(i).startsWith(rangeText(r)), i.service).toBe(true); priced++; }
      else expect(itemCost(i), i.service).toBe(REQUEST_A_QUOTATION);
    }
    expect(priced).toBe(8); // E1, E2, E3, C7, E5, B13, B14, E4
  });
  it('items the reference could not price read "Request a quotation"', () => {
    const cost = (name: string) => itemCost(PRICING_SERVICES.flatMap((s) => s.items).find((i) => i.service.startsWith(name))!);
    for (const n of ['Emergency repair call-out', 'Installation (10-100 kVA)', 'ATS (Auto Transfer Switch) setup', 'System testing & commissioning', 'Motor rewinding (15-75 HP)', 'Residential solar (3-5 kW)']) expect(cost(n), n).toBe(REQUEST_A_QUOTATION);
  });
  it('the page has no hard-coded KES figure and carries the label; packages are quoted', () => {
    const page = read('app/pricing/page.tsx');
    // Comments aside (one explains why the drilling card does not say "From KES 65,000").
    expect(page.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/KES\s?\d/);
    expect(page).toContain('MARKET_PRICE_LABEL');
    expect(page).toContain('vatText(');
    expect(MARKET_PRICE_LABEL).toMatch(/current Kenyan market prices \(November 2026\).*quotation after a site assessment/);
  });
});

describe('price guides', () => {
  it('every market row in a guide shows its reference range; government fees carry no KES amount as a price', () => {
    for (const g of PRICE_GUIDES) for (const r of g.rows) {
      if (r.marketRef) {
        const m = hasSourceAndDate(r.marketRef);
        const want = r.marketQty
          ? `KES ${Math.round((m.lowKes as number) * r.marketQty).toLocaleString('en-KE')} – ${Math.round((m.highKes as number) * r.marketQty).toLocaleString('en-KE')}`
          : rangeText(m);
        expect(r.price, `${g.slug} ${r.item}`).toBe(want);
      }
      if (r.governmentFee) { expect(r.price).not.toMatch(/\d/); expect(r.note).toMatch(/Not part of EmersonEIMS prices/); }
    }
  });
  it('the guides that restate /pricing carry only market rows, quotations, or VOLTKA', () => {
    for (const slug of ['generator-service-cost-kenya', 'motor-rewinding-cost-kenya', 'incinerator-price-kenya']) {
      const g = PRICE_GUIDES.find((x) => x.slug === slug)!;
      for (const r of g.rows) expect(!!r.marketRef || r.price === REQUEST_A_QUOTATION, `${slug} ${r.item}`).toBe(true);
    }
  });
});

describe('catalog: generator and motor services', () => {
  it('service lines come from E1-E5 with label and VAT basis', () => {
    expect(MARKET_SERVICE_ITEMS.map((i) => i.marketRef)).toEqual(['E1', 'E2', 'E3', 'E4', 'E5']);
    for (const i of MARKET_SERVICE_ITEMS) {
      const r = hasSourceAndDate(i.marketRef!);
      expect(i.priceFromKes).toBe(r.lowKes ?? r.typicalKes);
      if (r.highKes != null) expect(i.priceToKes).toBe(r.highKes);
      expect(i.note).toContain(MARKET_PRICE_LABEL);
      expect(i.note).toMatch(/VAT/);
      expect(SEED_CATALOG).toContainEqual(i);
    }
  });
});

describe('catalog: equipment re-based only where a comparable row exists and the company figure is outside it', () => {
  it('panels 550-620 W (C1), 5 kW 48 V hybrids (C2), ~5 kWh LiFePO4 (C4)', () => {
    const rebasedIds = SEED_CATALOG.filter((i) => i.marketRef && ['C1', 'C2', 'C4'].includes(i.marketRef)).map((i) => i.id).sort();
    // By hand: Risen 590 W at 21,000 = 35.6/W > 30; Victron 5 kW 185,000 > 125,000; Felicity IVP5048 55,000 < 65,000;
    // BYD 5.12 kWh 185,000 > 153,600; Felicity 48100 85,000 < 87,040; Freedom Won 5.0 kWh 175,000 > 150,000.
    expect(rebasedIds).toEqual([
      'battery-byd-b-box-premium-hvs-5-1', 'battery-felicity-fl-lt48100', 'battery-freedom-won-lite-home-5-4',
      'inverter-felicity-solar-fl-ivp5048', 'inverter-victron-multiplus-ii-48-5000-70-50', 'panel-risen-energy-rsm120-8-590m',
    ]);
    const risen = SEED_CATALOG.find((i) => i.id === 'panel-risen-energy-rsm120-8-590m')!;
    expect([risen.priceFromKes, risen.priceToKes]).toEqual([590 * 17, 590 * 30]);
    expect(risen.note).toContain(MARKET_PRICE_LABEL);
    // Inside the range: company figure kept, no market label.
    const deye = SEED_CATALOG.find((i) => i.id === 'inverter-deye-sun-5k-sg03lp1-eu')!;
    expect(deye.priceFromKes).toBe(110000);
    expect(deye.marketRef).toBeUndefined();
    // Pumps are not re-based (B13 not comparable with branded ranges).
    expect(SEED_CATALOG.filter((i) => i.category === 'pump' && i.marketRef)).toHaveLength(0);
  });
});

describe('VOLTKA owner-confirmed prices are unchanged', () => {
  it('the 2026-11-05 list, exactly', () => {
    expect(VOLTKA_PRICES_AS_OF).toBe('2026-11-05');
    expect(VOLTKA_CONFIRMED_PRICES.map((p) => [p.kva, p.openKes ?? null, p.silentKes ?? null])).toEqual([
      [100, 2_100_000, 2_500_000], [125, 2_200_000, 2_600_000], [150, 2_300_000, 2_700_000], [200, 2_800_000, 3_000_000],
      [250, 3_100_000, 3_500_000], [312, 4_000_000, 4_100_000], [375, 4_400_000, 4_800_000], [500, null, 6_000_000], [750, null, 9_100_000],
    ]);
    for (const p of VOLTKA_CONFIRMED_PRICES) {
      const item = SEED_CATALOG.find((i) => i.id === `voltka-${p.kva}kva`)!;
      expect(item.priceFromKes).toBe(p.openKes ?? p.silentKes);
      expect(item.marketRef).toBeUndefined();
    }
  });
});

describe('solar', () => {
  it('the constants with a reference row equal it; PRICE_BASIS is the dated market reference', () => {
    expect(PANEL_KES_PER_W).toBe(priced('C1').typicalKes);
    expect(BATTERY_KES_PER_KWH).toBe(priced('C4').typicalKes);
    expect(INVERTER_HYBRID_BANDS[0]).toEqual([10, (priced('C2').typicalKes as number) / 5]);
    expect(PRICE_BASIS.basis).toBe(MARKET_BASIS);
    expect(PRICE_BASIS.verifiedOn).toBe(MARKET_REFERENCE.accessDate);
    expect(pricesVerified()).toBe(false); // the installed total still uses unsourced rates
  });
  it('component lines map to C1/C2/C4/C7 with the label; unpriced parts are named', () => {
    const hybrid = marketReferenceLines(sizeSolar({ monthlyKwh: 450, pshAnnual: 5.8, systemType: 'hybrid', nightUsePct: 40 }));
    expect(hybrid.label).toBe(MARKET_PRICE_LABEL);
    for (const l of hybrid.lines) hasSourceAndDate(l.refId);
    expect(hybrid.lines.map((l) => l.refId)).toEqual(['C1', 'C2', 'C4']);
    expect(hybrid.notPriced).toContain('Installation labour');
    const grid = marketReferenceLines(sizeSolar({ monthlyKwh: 4500, pshAnnual: 5.8, systemType: 'grid-tied' }));
    expect(grid.lines[0].refId).toBe('C7');
    expect(grid.lines[0].lowKes).toBe(Math.round(70000 * grid.lines[0].quantity));
    const offGrid = marketReferenceLines(sizeSolar({ monthlyKwh: 300, pshAnnual: 5.8, systemType: 'off-grid' }));
    expect(offGrid.notPriced[0]).toMatch(/^Off-grid inverter/);
  });
});

describe('AquaScan private project', () => {
  const site = { recommendedDepth: 100, estimatedYield: 2, site: { latitude: -1.2921, longitude: 36.8219 }, soil: { type: 'unknown', realSoilGrids: false }, waterQuality: { isPotable: true, treatmentRequired: [] } } as any;
  it('every priced line (except the IRENA solar benchmark) cites a market row of its item; permits are outside the total', () => {
    const cs = costSourcing(computeCanonicalEconomics(site));
    for (const l of cs.lines.filter((x) => x.kes != null && x.key !== 'solar')) {
      const ids = MARKET_ITEM_ROWS[l.key]!;
      expect(ids, l.key).toBeDefined();
      expect(ids.some((id) => l.source!.includes(`market reference ${id}`)), l.key).toBe(true);
      for (const id of ids) hasSourceAndDate(id);
    }
    const permits = cs.lines.find((l) => l.key === 'permits')!;
    expect(permits.kes).toBeNull();
    expect(cs.sourcedSubtotalKES).toBe(cs.lines.reduce((s, l) => s + (l.kes ?? 0), 0));
    expect(cs.quotationItems).not.toContain(permits.item);
  });
});

describe('building rates', () => {
  it('gaps filled from D7-D9, PPRA values unchanged, the electrician stays unpriced', () => {
    const f = parseRatesFile(read('data/building/rates/ppra-mprg-2026-06.json'));
    const v = (c: string) => f.records.find((r) => r.code === c)!.value;
    expect(v('GAP-SAND')).toBe(marketRow('D7').typicalKes);
    expect(v('GAP-CONDUIT20')).toBe(marketRow('D8').typicalKes);
    expect(v('GAP-WC')).toBe(marketRow('D9').typicalKes);
    expect(v('GAP-LAB-ELEC')).toBeNull();
    expect([v('PPRA001-51'), v('PPRA001-105'), v('PPRA001-104'), v('PPRA001-103'), v('PPRA012-7'), v('PPRA012-6')])
      .toEqual(['D1', 'D2', 'D3', 'D4', 'D5', 'D6'].map((id) => marketRow(id).typicalKes));
  });
});
