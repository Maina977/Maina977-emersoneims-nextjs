import type { PriceItem } from './types';
import { VOLTKA_CONFIRMED_PRICES, VOLTKA_PRICES_AS_OF } from '@/lib/pricing/voltkaConfirmedPrices';
import { SOLAR_PANELS, INVERTERS, BATTERIES } from '@/lib/solar-data';
import { PUMP_PRICING } from '@/lib/data/pumpPricing';
import { priced, marketPriceNote, rowCoversBrand, MARKET_ACCESS_DATE } from '@/lib/pricing/marketReference';

// Parse 'KES 500,000' → 500000
const toKes = (s: string): number => Number(String(s).replace(/[^\d]/g, '')) || 0;
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// VOLTKA generators: owner-confirmed prices only (2026-11-05; new, prime,
// ex-warehouse, excl. VAT), from lib/pricing/voltkaConfirmedPrices.ts.
// priceFromKes is the open-frame set where one exists, priceToKes the silent
// set. Sizes not listed are "Request current price" and have no entry.
const VOLTKA_GENERATORS: PriceItem[] = VOLTKA_CONFIRMED_PRICES.map((p) => {
  const from = p.openKes ?? p.silentKes;
  const to = p.openKes && p.silentKes ? p.silentKes : undefined;
  return {
    id: `voltka-${p.kva}kva`,
    category: 'generator-new' as const,
    brand: 'VOLTKA',
    name: `VOLTKA ${p.kva} kVA diesel generator (prime, ex-warehouse, excl. VAT)`,
    spec: p.openKes ? `${p.kva} kVA, open frame to silent` : `${p.kva} kVA, silent`,
    priceFromKes: from,
    ...(to ? { priceToKes: to } : {}),
    unit: 'each' as const,
    indicative: false,
    asOf: VOLTKA_PRICES_AS_OF.slice(0, 7),
    source: 'repo-seed' as const,
  };
});

// ═══════════════════════════════════════════════════════════════════════════════
// SEED / FALLBACK PRICE CATALOG
//
// This is the local source-of-truth used when the ERP price feed is not
// configured or is unreachable. Numbers are consolidated from values already in
// the site. New VOLTKA generators use the owner-confirmed list (2026-11-05);
// the other entries are marked `indicative` and the binding figure is always
// the quotation.
//
// To make the site show LIVE ERP prices, set ERP_PRICE_ENDPOINT (see source.ts
// and docs/PRICING-AND-ERP.md). ERP items override seed items with the same id.
// ═══════════════════════════════════════════════════════════════════════════════

const ASOF = '2026-06';

// ── Market re-basing of equipment (owner decision 2026-11-29) ──────────────────
// Where the Kenya market reference has a COMPARABLE row and the company figure
// lies outside its range, the item shows the market range (row × the item's own
// rating) with the indicative label. Comparable classes, exactly as the
// reference defines them:
//   C1 mono PV module 550–620 W (17–30 KES per W)
//   C2 hybrid inverter 5 kW single-phase 48 V (65,000–125,000 each)
//   C4 LiFePO4 48/51.2 V about 5 kWh, taken as 4.8–5.12 kWh (17,000–30,000 per kWh)
// Not comparable, company figure kept: modules under 550 W (incl. 545 W, just
// below the reference class); 3 kW inverters (C3 has a single typical figure,
// no range); grid-tie and 8–12 kW inverters (not priced); batteries of other
// sizes and lead-acid; submersible pumps (B13 is budget marketplace 1.5 HP
// listings and the reference itself notes branded pumps run KES 50,000–200,000,
// so it is not comparable with the branded ranges in lib/data/pumpPricing.ts).
// Brand rule (review S2, 2026-12-03): a branded item is re-based only when the
// reference row's own sources name that brand (row.brands). A brand the
// reference does not cover (e.g. Victron, BYD, Freedom Won, Risen) keeps the
// company price: a generic budget/mid-market class range says nothing about it.
// The source data (lib/solar-data.ts) is not changed: it feeds the solar tools'
// equipment library, which is gated by lib/solar/sizing.ts pricesVerified().
type Rebase = { refId: string; qty: number } | null;
function rebased(item: PriceItem, price: number, r: Rebase): PriceItem {
  if (!r) return item;
  const row = priced(r.refId);
  if (!item.brand || !rowCoversBrand(row, item.brand)) return item;
  const lo = Math.round((row.lowKes as number) * r.qty), hi = Math.round((row.highKes as number) * r.qty);
  if (price >= lo && price <= hi) return item; // inside the market range: company figure stands
  return { ...item, priceFromKes: lo, priceToKes: hi, asOf: MARKET_ACCESS_DATE.slice(0, 7), marketRef: r.refId, note: marketPriceNote(row) };
}
export const panelRebase = (watts: number): Rebase => (watts >= 550 && watts <= 620 ? { refId: 'C1', qty: watts } : null);
export const inverterRebase = (i: { power: number; type: string; voltage: number }): Rebase =>
  (i.power === 5000 && i.type === 'Hybrid' && i.voltage === 48 ? { refId: 'C2', qty: 1 } : null);
export const batteryRebase = (b: { capacity: number; chemistry: string }): Rebase =>
  (b.chemistry === 'LiFePO4' && b.capacity >= 4.8 && b.capacity <= 5.12 ? { refId: 'C4', qty: b.capacity } : null);

// ── Solar panels / inverters / batteries — from lib/solar-data.ts (real data) ──
const SOLAR_PANEL_ITEMS: PriceItem[] = SOLAR_PANELS.map((p) => rebased({
  id: `panel-${slug(p.brand)}-${slug(p.model)}`,
  category: 'solar', brand: p.brand, name: `${p.brand} ${p.model} ${p.watts}W solar panel`,
  spec: `${p.watts}W`, priceFromKes: p.price, unit: 'each', indicative: true, asOf: ASOF, source: 'repo-seed',
}, p.price, panelRebase(p.watts)));

const INVERTER_ITEMS: PriceItem[] = INVERTERS.map((i) => rebased({
  id: `inverter-${slug(i.brand)}-${slug(i.model)}`,
  category: 'inverter', brand: i.brand, name: `${i.brand} ${i.model} ${(i.power / 1000)}kW ${i.type} inverter`,
  spec: `${(i.power / 1000)}kW`, priceFromKes: i.price, unit: 'each', indicative: true, asOf: ASOF, source: 'repo-seed',
}, i.price, inverterRebase(i)));

const BATTERY_ITEMS: PriceItem[] = BATTERIES.map((b) => rebased({
  id: `battery-${slug(b.brand)}-${slug(b.model)}`,
  category: 'battery', brand: b.brand, name: `${b.brand} ${b.model} ${b.capacity}kWh ${b.chemistry}`,
  spec: `${b.capacity}kWh`, priceFromKes: b.price, unit: 'each', indicative: true, asOf: ASOF, source: 'repo-seed',
}, b.price, batteryRebase(b)));

// ── Borehole pumps — from lib/data/pumpPricing.ts (real indicative ranges) ─────
const PUMP_ITEMS: PriceItem[] = PUMP_PRICING.map((row) => {
  const m = row.pumpPrice.match(/[\d,]+/g) || [];
  const from = toKes(m[0] || '');
  const to = toKes(m[1] || m[0] || '');
  return {
    id: `pump-${slug(row.size)}`,
    category: 'pump' as const, name: `Submersible pump ${row.size}`, spec: row.size,
    priceFromKes: from, priceToKes: to, unit: 'each' as const, indicative: true, asOf: ASOF, source: 'repo-seed' as const,
  };
});

// ── Generator and motor services — Kenya market price reference, Nov 2026 ──────
// Owner decision 2026-11-29: current market prices, labelled indicative, from
// data/pricing/market-reference-2026-11.json rows E1–E5. Items the reference
// could not price (alternator rewinding, emergency call-out, commissioning and
// load-bank testing, 100 A ATS) have no entry: "Request a quotation".
const marketItem = (id: string, refId: string, category: PriceItem['category'], name: string, unit: PriceItem['unit']): PriceItem => {
  const r = priced(refId);
  const from = r.lowKes ?? r.typicalKes ?? undefined;
  const to = r.highKes ?? undefined;
  return {
    id, category, name, spec: r.label,
    ...(from != null ? { priceFromKes: from } : {}),
    ...(to != null && to !== from ? { priceToKes: to } : {}),
    unit, indicative: true, asOf: MARKET_ACCESS_DATE.slice(0, 7), source: 'repo-seed',
    marketRef: refId, note: marketPriceNote(r),
  };
};
export const MARKET_SERVICE_ITEMS: PriceItem[] = [
  marketItem('service-generator-50-100kva', 'E1', 'service', 'Generator routine service, 50–100 kVA (labour; parts extra)', 'per visit'),
  marketItem('service-generator-over-100kva', 'E2', 'service', 'Generator routine service, above 100 kVA (labour; parts extra)', 'per visit'),
  marketItem('service-generator-annual-60-100kva', 'E3', 'service', 'Annual generator service contract, 60–100 kVA, 4 visits', 'per year'),
  marketItem('service-motor-rewind-5-10hp', 'E4', 'service', 'Motor rewinding, 5–10 HP', 'each'),
  marketItem('ats-3phase-125-200a', 'E5', 'spare-part', 'Automatic transfer switch, 3-phase, 125–200 A (switch unit only)', 'each'),
];

export const SEED_CATALOG: PriceItem[] = [
  // ── New generators — VOLTKA, owner-confirmed sizes only ─────────────────────
  ...VOLTKA_GENERATORS,

  // ── Used / pre-owned generators (owner: from KES 200,000) ─────────────────────
  { id: 'used-generator-entry', category: 'generator-used', name: 'Used / refurbished generator', spec: 'from 20 kVA', priceFromKes: 200_000, unit: 'each', indicative: true, asOf: ASOF, source: 'repo-seed' },

  // ── Solar, inverters, batteries, pumps — all from the site's real data ────────
  // Generator and motor services, ATS: market reference E1-E5 (2026-11-29)
  ...MARKET_SERVICE_ITEMS,

  ...SOLAR_PANEL_ITEMS,
  ...INVERTER_ITEMS,
  ...BATTERY_ITEMS,
  ...PUMP_ITEMS,
];

export function seedById(): Map<string, PriceItem> {
  return new Map(SEED_CATALOG.map((i) => [i.id, i]));
}
