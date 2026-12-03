/**
 * GENERATED row subset of data/pricing/market-reference-2026-11.json for the solar tools (lib/solar/marketLines.ts, Solar Bible)
 * (review N8, 2026-12-03): the client bundle carries only these rows, not the
 * full file. Rows are copied verbatim; tests/regression/market-prices-2026-11-29.test.ts
 * fails if any differs from the full file. Regenerate from the JSON, never edit by hand.
 */
import { marketLookup, type MarketRow } from './marketCore';

export const SOLAR_MARKET_ROWS: readonly MarketRow[] = [
  {
    "id": "C1",
    "kind": "market",
    "label": "Mono PV module, 550-620 W",
    "unit": "per watt",
    "lowKes": 17,
    "typicalKes": 21,
    "highKes": 30,
    "vat": "solar VAT unsettled (Finance Act 2026)",
    "sources": [
      "https://jiji.co.ke/272-solar-panels/jinkosolar",
      "https://www.jumia.co.ke/jinko-solar-panel-585-watts-326506642.html"
    ],
    "publisher": "Marketplace (Jiji, Jumia)",
    "publicationDate": "undated",
    "confidence": "medium",
    "brands": [
      "Phoenix",
      "Jinko",
      "Felicity",
      "Canadian"
    ]
  },
  {
    "id": "C2",
    "kind": "market",
    "label": "Hybrid inverter, 5 kW single-phase, 48 V",
    "unit": "each",
    "lowKes": 65000,
    "typicalKes": 114000,
    "highKes": 125000,
    "vat": "high (125,000) is ex VAT; others not stated",
    "sources": [
      "https://solarshop.co.ke/solar-inverters/single-phase-inverters/deye-5kw-48v-single-phase-hybrid-ongrid-solar-inverter-duo-mppt",
      "https://tdk.co.ke/product/growatt-spf5000tl-hvm-p-1-5kw-hybrid-residential-solar-inverter",
      "https://solar-company-kenya.pages.dev/solar-inverters-kenya"
    ],
    "publisher": "Retailers (SolarShop Africa, TDK, Solar Company Kenya, Jiji)",
    "publicationDate": "2026-06",
    "confidence": "medium",
    "brands": [
      "Deye",
      "Growatt",
      "MUST"
    ]
  },
  {
    "id": "C3",
    "kind": "market",
    "label": "Hybrid inverter, 3 kW, 24 V",
    "unit": "each",
    "lowKes": null,
    "typicalKes": 75000,
    "highKes": null,
    "vat": "not stated",
    "sources": [
      "https://solar-company-kenya.pages.dev/solar-inverters-kenya"
    ],
    "publisher": "Solar Company Kenya (single vendor)",
    "publicationDate": "2026-06",
    "confidence": "low"
  },
  {
    "id": "C4",
    "kind": "market",
    "label": "LiFePO4 battery, 48/51.2 V 100 Ah (about 5 kWh)",
    "unit": "per kWh",
    "lowKes": 17000,
    "typicalKes": 22000,
    "highKes": 30000,
    "vat": "solar VAT unsettled (Finance Act 2026)",
    "sources": [
      "https://www.jumia.co.ke/felicity-solar-lithium-iron-phosphate-battery-5kwh-100ah-48v-es-326687529.html",
      "https://solarshop.co.ke/buy-solar-batteries-in-kenya/taico-tkpw-s5000-5kwh-lithium-battery"
    ],
    "publisher": "Retail / marketplace (Jiji, Jumia, SolarShop)",
    "publicationDate": "2026",
    "confidence": "medium",
    "brands": [
      "MUST",
      "Felicity",
      "YACHU",
      "Taico"
    ],
    "note": "Per unit 87,000 / 112,000 / 150,000."
  },
  {
    "id": "C7",
    "kind": "market",
    "label": "Commercial grid-tied PV, installed (no battery)",
    "unit": "per kWp",
    "lowKes": 70000,
    "typicalKes": 80000,
    "highKes": 90000,
    "vat": "not stated",
    "sources": [
      "https://www.surgepv.com/solar-compliance/kenya/guides/ci-solar-kenya"
    ],
    "publisher": "SurgePV vendor guide (derived from KSh 14-18 M for a 200 kW example)",
    "publicationDate": "2026-04",
    "confidence": "low"
  }
] as MarketRow[];

const L = marketLookup(SOLAR_MARKET_ROWS);
export const marketRow = L.marketRow;
export const priced = L.priced;
export const statutoryGuidance = L.statutoryGuidance;
