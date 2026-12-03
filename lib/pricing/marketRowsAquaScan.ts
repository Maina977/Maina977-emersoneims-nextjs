/**
 * GENERATED row subset of data/pricing/market-reference-2026-11.json for AquaScan (external/borehole-ai-engine/src/costSources.ts)
 * (review N8, 2026-12-03): the client bundle carries only these rows, not the
 * full file. Rows are copied verbatim; tests/regression/market-prices-2026-11-29.test.ts
 * fails if any differs from the full file. Regenerate from the JSON, never edit by hand.
 */
import { marketLookup, type MarketRow } from './marketCore';

export const AQUASCAN_MARKET_ROWS: readonly MarketRow[] = [
  {
    "id": "A2",
    "kind": "statutory",
    "label": "WRA water-use permit, Category B (typical private/commercial borehole): assessment / issuance / renewal",
    "unit": "per application",
    "lowKes": null,
    "typicalKes": null,
    "highKes": null,
    "schedule": {
      "assessment": 20000,
      "issuance": 25000,
      "renewal": 45000
    },
    "vat": "no VAT (statutory fee)",
    "sources": [
      "https://new.kenyalaw.org/akn/ke/act/ln/2025/58/eng@2025-03-07"
    ],
    "publisher": "Government of Kenya: LN 58 of 2025, Second Schedule; LN 170 of 2021",
    "publicationDate": "2025-03-07",
    "confidence": "high",
    "officialRef": "LN 58 of 2025, Second Schedule"
  },
  {
    "id": "A7",
    "kind": "statutory",
    "label": "NEMA EIA licence processing fee",
    "unit": "% of certified BQ project cost",
    "lowKes": null,
    "typicalKes": null,
    "highKes": null,
    "schedule": {
      "percentOfProjectCost": 0.1,
      "minimumKes": 10000
    },
    "vat": "no VAT (statutory fee)",
    "sources": [
      "https://nema.go.ke/services/environmental-licensing/",
      "https://bowmanslaw.com/insights/kenya-reinstatement-of-environmental-impact-assessment-and-related-fees/"
    ],
    "publisher": "NEMA: EIA & Audit Regulations 2003, Fifth Schedule, revised by Gazette Notice 13211 of 2013; reinstated June 2022",
    "publicationDate": "2022-06",
    "confidence": "medium",
    "officialRef": "EIA & Audit Regulations 2003, Fifth Schedule (Gazette Notice 13211 of 2013)",
    "note": "Conflicts: one NEMA page says 0.05%; a secondary guide claims 2025 minimums of 20,000 / 50,000 / 100,000 by risk level; the 2025 gazette was not found."
  },
  {
    "id": "B1",
    "kind": "market",
    "label": "Hydrogeological + geophysical (VES) survey and siting report",
    "unit": "per site",
    "lowKes": 35000,
    "typicalKes": 60000,
    "highKes": 120000,
    "vat": "not stated",
    "sources": [
      "https://www.kisima-welldrillers.com/blog/articles/borehole-wra-permits-kenya.html",
      "https://thekenyatimes.com/explainers/borehole-drilling-nema/",
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Drillers / press (Kisima, Kenya Times, Nanohydron)",
    "publicationDate": "2026-06",
    "confidence": "medium",
    "note": "High end is a seismic survey."
  },
  {
    "id": "B2",
    "kind": "market",
    "label": "Mobilisation of rig (within about 100 km of Nairobi)",
    "unit": "per trip",
    "lowKes": 30000,
    "typicalKes": 50000,
    "highKes": 120000,
    "vat": "not stated",
    "sources": [
      "https://thekenyatimes.com/explainers/borehole-drilling-nema/",
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Kenya Times (Jun 2026); Nanohydron (Feb 2026)",
    "publicationDate": "2026-06",
    "confidence": "medium"
  },
  {
    "id": "B3",
    "kind": "market",
    "label": "Drilling, 6-inch, soft/sedimentary formation",
    "unit": "per metre",
    "lowKes": 4500,
    "typicalKes": 6500,
    "highKes": 9500,
    "vat": "not stated",
    "sources": [
      "https://www.pigiame.co.ke/listings/borehole-drilling-services-in-kenya-5661784",
      "https://bestcareservices.co.ke/affordable-expedited-borehole-drilling-services/",
      "https://achisystems.co.ke/?p=29625",
      "https://menengaidrilling.co.ke/borehole-drilling-cost-in-kenya"
    ],
    "publisher": "Drillers / press",
    "publicationDate": "2026-06",
    "confidence": "medium"
  },
  {
    "id": "B4",
    "kind": "market",
    "label": "Drilling, 6-inch, hard rock",
    "unit": "per metre",
    "lowKes": 7500,
    "typicalKes": 9500,
    "highKes": 11000,
    "vat": "not stated",
    "sources": [
      "https://menengaidrilling.co.ke/borehole-drilling-cost-in-kenya",
      "https://innercoregeoconsultants.co.ke/borehole-drilling-prices-per-metre/"
    ],
    "publisher": "Drillers (Menengai, IGSL)",
    "publicationDate": "2026",
    "confidence": "low",
    "note": "High end 11,000+."
  },
  {
    "id": "B6",
    "kind": "market",
    "label": "Steel casing 6-inch, supplied and installed",
    "unit": "per metre",
    "lowKes": 2500,
    "typicalKes": 6000,
    "highKes": 9000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html",
      "https://bestcareservices.co.ke/borehole-casing-service-in-kenya"
    ],
    "publisher": "Drillers",
    "publicationDate": "2026-02-28",
    "confidence": "low",
    "note": "Sources disagree two- to three-fold."
  },
  {
    "id": "B7",
    "kind": "market",
    "label": "Well screen, stainless steel",
    "unit": "per metre",
    "lowKes": 6000,
    "typicalKes": 10000,
    "highKes": 15000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Nanohydron (single source)",
    "publicationDate": "2026-02-28",
    "confidence": "low"
  },
  {
    "id": "B9",
    "kind": "market",
    "label": "Test pumping, constant-rate 24-72 h",
    "unit": "per test",
    "lowKes": 35000,
    "typicalKes": 60000,
    "highKes": 80000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html",
      "https://crazykanairofarming.com/borehole-drilling-cost-kenya-guide/"
    ],
    "publisher": "Driller / blog",
    "publicationDate": "2026",
    "confidence": "medium"
  },
  {
    "id": "B11",
    "kind": "market",
    "label": "Private laboratory water test, full potability (KEBS/WHO parameters)",
    "unit": "per sample",
    "lowKes": 40000,
    "typicalKes": 60000,
    "highKes": 80000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Nanohydron",
    "publicationDate": "2026-02-28",
    "confidence": "low"
  },
  {
    "id": "B12a",
    "kind": "market",
    "label": "Wellhead cap",
    "unit": "each",
    "lowKes": 8000,
    "typicalKes": 14000,
    "highKes": 20000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Nanohydron (single source)",
    "publicationDate": "2026-02-28",
    "confidence": "low",
    "note": "Reference row B12, first value."
  },
  {
    "id": "B12b",
    "kind": "market",
    "label": "Sanitary grout seal",
    "unit": "per borehole",
    "lowKes": 15000,
    "typicalKes": 25000,
    "highKes": 35000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Nanohydron (single source)",
    "publicationDate": "2026-02-28",
    "confidence": "low",
    "note": "Reference row B12, second value."
  },
  {
    "id": "B13",
    "kind": "market",
    "label": "Submersible AC pump, 1.5 HP (1.1 kW), 4-inch",
    "unit": "each",
    "lowKes": 14000,
    "typicalKes": 26500,
    "highKes": 45000,
    "vat": "listing price (taken as VAT inclusive)",
    "sources": [
      "https://jiji.co.ke/nairobi-central/plumbing-and-water-supply/dayliff-dsd-3-18-1-5hp-submersible-borehole-pump-1s0Ssh5dy0OohaEqlxmqJkxP.html"
    ],
    "publisher": "Marketplace listings (Jiji; BeyondForest)",
    "publicationDate": "undated",
    "confidence": "low",
    "note": "Brand spread is large (Pedrollo 50,000-150,000; Grundfos SP 90,000-200,000)."
  },
  {
    "id": "B14",
    "kind": "market",
    "label": "Pump installation labour (excluding rising main)",
    "unit": "per borehole",
    "lowKes": 20000,
    "typicalKes": 40000,
    "highKes": 60000,
    "vat": "not stated",
    "sources": [
      "https://nanohydron.com/blog/boreholes/estimated-costs-of-borehole-drilling-associated-services.html"
    ],
    "publisher": "Nanohydron (single source)",
    "publicationDate": "2026-02-28",
    "confidence": "low"
  }
] as MarketRow[];

const L = marketLookup(AQUASCAN_MARKET_ROWS);
export const marketRow = L.marketRow;
export const priced = L.priced;
export const statutoryGuidance = L.statutoryGuidance;
