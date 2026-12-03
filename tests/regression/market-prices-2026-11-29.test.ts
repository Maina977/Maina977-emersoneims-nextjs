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
import { MARKET_BASIS as CORE_BASIS, MARKET_ACCESS_DATE as CORE_ACCESS_DATE } from '@/lib/pricing/marketCore';
import { SOLAR_MARKET_ROWS } from '@/lib/pricing/marketRowsSolar';
import { AQUASCAN_MARKET_ROWS } from '@/lib/pricing/marketRowsAquaScan';
import { PRICE_GUIDES } from '@/lib/pricing/publishedPrices';
import { SEED_CATALOG, MARKET_SERVICE_ITEMS } from '@/lib/pricing/catalog';
import { VOLTKA_CONFIRMED_PRICES, VOLTKA_PRICES_AS_OF } from '@/lib/pricing/voltkaConfirmedPrices';
import {
  PRICE_BASIS, VAT_NOTE, PANEL_KES_PER_W, BATTERY_KES_PER_KWH, INVERTER_HYBRID_BANDS, pricesVerified, sizeSolar,
} from '@/lib/solar/sizing';
import { marketReferenceLines, C7_MIN_KWP } from '@/lib/solar/marketLines';
import { computeCanonicalEconomics } from '@/external/borehole-ai-engine/src/reportShared';
import { costSourcing, privateAssumptionRows, B3_STATUS } from '@/external/borehole-ai-engine/src/costSources';
import { MARKET_ITEM_ROWS, PRICE_STATE, COST_ITEM_LABEL } from '@/external/borehole-ai-engine/src/projectPricing';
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
  // Review N1 (2026-12-03): the table rows are committed as a fixture so this runs everywhere.
  const fixture = 'tests/fixtures/market-reference-2026-11-29-tables.md';
  const md = 'C:/Users/User/Documents/EmersonEIMS-proposals/MARKET-PRICE-REFERENCE-2026-11-29.md';
  const tableRows = (text: string) => text.split(/\r?\n/).filter((l) => /^\| [A-E]\d+ \|/.test(l));
  it.skipIf(!fs.existsSync(md))('the fixture still equals the reference document (where the document is on this machine)', () => {
    expect(tableRows(read(fixture))).toEqual(tableRows(fs.readFileSync(md, 'utf8')));
  });
  it('JSON figures equal the reference tables cell for cell', () => {
    const num = (s: string) => { const m = s.replace(/\*\*/g, '').match(/^\s*([\d,]+(?:\.\d+)?)/); return m ? Number(m[1].replace(/,/g, '')) : null; };
    const lines = tableRows(read(fixture)).filter((l) => /^\| [BCDE]\d+ \|/.test(l));
    expect(tableRows(read(fixture))).toHaveLength(61);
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

describe('N8: the full data file stays server-side; client tools carry only their row subset', () => {
  it('the subsets equal the full file row for row; the core constants equal the file', () => {
    for (const r of [...SOLAR_MARKET_ROWS, ...AQUASCAN_MARKET_ROWS]) expect(r, r.id).toEqual(MARKET_REFERENCE.rows.find((x) => x.id === r.id));
    expect(SOLAR_MARKET_ROWS.map((r) => r.id)).toEqual(['C1', 'C2', 'C3', 'C4', 'C7']);
    expect(CORE_BASIS).toBe(MARKET_REFERENCE.basis);
    expect(CORE_ACCESS_DATE).toBe(MARKET_REFERENCE.accessDate);
  });
  it('no client-reachable module imports the full file or the server module', () => {
    // The Solar Bible ('use client') -> lib/solar/marketLines -> marketCore + marketRowsSolar (+ sizing);
    // AquaScan's client app -> costSources -> marketCore + marketRowsAquaScan.
    const clientGraph = [
      'components/solar/SolarBibleEngine.tsx', 'lib/solar/marketLines.ts', 'lib/solar/sizing.ts',
      'lib/pricing/marketCore.ts', 'lib/pricing/marketRowsSolar.ts', 'lib/pricing/marketRowsAquaScan.ts',
      'external/borehole-ai-engine/src/costSources.ts', 'external/borehole-ai-engine/src/projectPricing.ts',
    ];
    expect(read('components/solar/SolarBibleEngine.tsx')).toMatch(/^'use client'/);
    for (const f of clientGraph) {
      const imports = read(f).split(/\r?\n/).filter((l) => /^\s*import\b|require\(/.test(l)).join('\n');
      expect(imports, f).not.toMatch(/market-reference-2026-11\.json|pricing\/marketReference['"]/);
    }
    // And the subsets are small.
    expect(fs.statSync(path.resolve('lib/pricing/marketRowsSolar.ts')).size).toBeLessThan(6000);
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
    // Review S2 (2026-12-03): only brands the row's sources name are re-based. Felicity is a C4 source brand and
    // its 5.12 kWh LT48100 at 85,000 is below 5.12 x 17,000 = 87,040. Victron, BYD, Freedom Won and Risen are not
    // in any row's sources (company price kept); Felicity is not a C2 source brand (IVP5048 kept).
    expect(rebasedIds).toEqual(['battery-felicity-fl-lt48100']);
    const fel = SEED_CATALOG.find((i) => i.id === 'battery-felicity-fl-lt48100')!;
    expect([fel.priceFromKes, fel.priceToKes]).toEqual([Math.round(5.12 * 17000), Math.round(5.12 * 30000)]);
    expect(fel.note).toContain(MARKET_PRICE_LABEL);
    for (const [id, kes] of [['inverter-victron-multiplus-ii-48-5000-70-50', 185000], ['battery-byd-b-box-premium-hvs-5-1', 185000], ['battery-freedom-won-lite-home-5-4', 175000], ['panel-risen-energy-rsm120-8-590m', 21000], ['inverter-felicity-solar-fl-ivp5048', 55000]] as const) {
      const it = SEED_CATALOG.find((i) => i.id === id)!;
      expect(it.priceFromKes, id).toBe(kes);
      expect(it.marketRef, id).toBeUndefined();
    }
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
    // Review B2: C7 (commercial, derived from a 200 kW example) only from C7_MIN_KWP = 50 kWp.
    expect(C7_MIN_KWP).toBe(50);
    const big = sizeSolar({ monthlyKwh: 30000, pshAnnual: 5.8, systemType: 'grid-tied' });
    expect(big.pvKwp).toBeGreaterThanOrEqual(50);
    const grid = marketReferenceLines(big);
    expect(grid.lines[0].refId).toBe('C7');
    expect(grid.lines[0].lowKes).toBe(Math.round(70000 * grid.lines[0].quantity));
    // A home (5 kWp class): never priced from the commercial row.
    const home = sizeSolar({ monthlyKwh: 450, pshAnnual: 5.8, systemType: 'grid-tied' });
    expect(home.pvKwp).toBeLessThan(50);
    const h = marketReferenceLines(home);
    expect(h.lines.map((l) => l.refId)).toEqual(['C1']);
    expect(h.notPriced[0]).toMatch(/^Installed grid-tied system below 50 kWp/);
    const offGrid = marketReferenceLines(sizeSolar({ monthlyKwh: 300, pshAnnual: 5.8, systemType: 'off-grid' }));
    expect(offGrid.notPriced[0]).toMatch(/^Off-grid inverter/);
  });
  it('S3: a 3 kW hybrid inverter uses C3 (75,000); 5 kW uses C2; other sizes to 10 kW are labelled derived', () => {
    const base = { systemType: 'hybrid' as const, pvKwp: 2.2, panels: 4, panelWatt: 550, batteryKwh: 5 };
    const inv = (kw: number) => marketReferenceLines({ ...base, inverterKw: kw }).lines.find((l) => /inverter/i.test(l.item))!;
    expect(inv(3)).toMatchObject({ refId: 'C3', typicalKes: 75000, lowKes: null, highKes: null });
    expect(inv(5)).toMatchObject({ refId: 'C2', lowKes: 65000, typicalKes: 114000, highKes: 125000 });
    expect(inv(8).item).toMatch(/derived pro rata/);
  });
  it('S1: no VAT is added on market-reference lines in the Solar Genius BOQs', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { pricedBoq } = require('../../lib/solar-genius/server/engineering-extras.js');
    const noVat = pricedBoq({ systemKw: 5, batteryKwh: 10, vatPct: 0 });
    const vat = pricedBoq({ systemKw: 5, batteryKwh: 10, vatPct: 16 });
    const market = vat.lineItems.filter((l: any) => l.marketPrice);
    expect(market.map((l: any) => l.item.split(' ')[0])).toEqual(['Solar', 'Hybrid', 'LiFePO4']);
    const nonMarket = vat.lineItems.filter((l: any) => !l.marketPrice).reduce((s: number, l: any) => s + l.subtotalKes, 0);
    expect(vat.totals.vatKes).toBeCloseTo(nonMarket * 1.05 * 1.18 * 0.16, 0);
    expect(vat.totals.vatKes).toBeLessThan(noVat.totals.sellingPriceExVatKes * 0.16);
    expect(vat.provenance.vatBasis).toMatch(/no VAT is added on them/);
    // A caller-supplied unit price is taken as ex VAT, so VAT applies to it.
    const own = pricedBoq({ systemKw: 5, batteryKwh: 10, vatPct: 16, panelUnitKes: 12000, batteryUnitKesPerKwh: 25000, inverterUnitKes: 100000 });
    expect(own.lineItems.every((l: any) => !l.marketPrice)).toBe(true);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { pricedBoqFx } = require('../../lib/solar-genius/server/engineering-pro.js');
    // pricedBoqFx is async since the data-licence branch (live FX lookup); a supplied rate skips the lookup.
    const fx = await pricedBoqFx({ systemKw: 5, batteryKwh: 10, vatPct: 16, fxKesPerUsd: 130 });
    const fxNonMarket = fx.lineItems.filter((l: any) => !l.marketPrice).reduce((s: number, l: any) => s + l.subtotalKes, 0);
    expect(fx.totals.vatKes).toBeCloseTo(fxNonMarket * 1.05 * 1.18 * 0.16, 0);
    expect(read('components/solar-modules/crc/src/pages/QuoteCheckerPage.tsx')).not.toMatch(/All references are before VAT/);
    expect(VAT_NOTE).toMatch(/VAT-inclusive where VAT applies/);
    expect(VAT_NOTE).not.toMatch(/^Prices are before VAT/);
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

  // Review B1: the PDF's B.3 assumptions table and the cost table agree item for item.
  const agree = (r: any) => {
    const eco = computeCanonicalEconomics(r) as any;
    const cs = costSourcing(eco);
    const b3 = privateAssumptionRows(eco);
    for (const l of cs.lines) {
      if (l.key === 'solar') continue;
      if (l.key === 'permits') {
        const row = b3.find((x) => x[0] === COST_ITEM_LABEL.permits)!;
        expect(row[3]).toBe(B3_STATUS.fee);
        expect(row[1]).toContain(PRICE_STATE.CLIENT_FEE);
        continue;
      }
      if (l.kes != null) {
        const ids = MARKET_ITEM_ROWS[l.key]!.filter((id) => l.source!.includes(`market reference ${id} (`));
        expect(ids.length, l.key).toBeGreaterThan(0);
        const row = b3.find((x) => x[3] === B3_STATUS.market && ids.every((id) => x[1].includes(`${id} `)))!;
        expect(row, l.key).toBeDefined();
        expect(row[1]).toContain(`KSh ${l.kes.toLocaleString('en-KE')} for this design`);
        expect(row[1]).toMatch(/Indicative, Kenyan market prices Nov 2026; final quotation after site assessment/);
        expect(row[1]).toMatch(/VAT/);
      } else {
        const row = b3.find((x) => x[0] === COST_ITEM_LABEL[l.key])!;
        expect(row, l.key).toBeDefined();
        expect(row[3], l.key).toBe(B3_STATUS.request);
      }
    }
    for (const k of ['gravelPack', 'development'] as const) expect(b3.find((x) => x[0] === COST_ITEM_LABEL[k])![3]).toBe(B3_STATUS.request);
    expect(b3.some((x) => /6 inch \(152 mm\)/.test(x[1]))).toBe(true);
    return { cs, b3 };
  };
  it('B.3 rows agree with the cost table (ordinary water)', () => { agree(site); });
  it('B.3 rows agree with the cost table (corrosive water: casing is quoted in both)', () => {
    const corrosive = { ...site, waterDesign: { waterChemistryIndices: { langelierSaturationIndex: -2 } } };
    const { cs, b3 } = agree(corrosive);
    expect(cs.lines.find((l) => l.key === 'casing')!.kes).toBeNull();
    expect(b3.find((x) => x[0] === COST_ITEM_LABEL.casing)![1]).toMatch(/HDPE\/SS316L/);
  });
  it('the PDF builds its private B.3 rows from privateAssumptionRows', () => {
    const src = read('external/borehole-ai-engine/src/reportGenerator.ts');
    expect(src).toContain('...privateAssumptionRows(computeCanonicalEconomics(result) as any)');
    expect(src).not.toMatch(/'Pricing policy 2026-11-26', PRICING_CATEGORY_LABEL\.private/);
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
