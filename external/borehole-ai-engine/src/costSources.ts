/**
 * Which project-cost lines carry a price, and on what basis (2026-11-22,
 * management priority 6; pricing policy 2026-11-26, management decision C).
 *
 * computeCanonicalEconomics prices every line of a borehole for the planning
 * model. What a customer sees is decided here, one line per separate item:
 *  - "verified project quotation": EmersonEIMS entered a quotation for this
 *    project (amount, reference, date). It applies to this project only.
 *  - "government tender rate": the documented tender rates (TENDER_RATE_SOURCE),
 *    only when the project is priced as a government tender.
 *  - "indicative — not a binding offer": a sourced rate used as a preliminary
 *    figure for a private project (the tender's per-item rates for drilling,
 *    casing, development, testing; the IRENA solar benchmark).
 *  - "Request a quotation" (private) / "Use the applicable tender BOQ" (tender):
 *    no verified or sourced figure. For a private project the survey and the
 *    permits are always here until a verified project quotation is entered:
 *    the tender's survey and permit figures are not a private price.
 * Totals sum only the priced lines (in KSh, to the shilling) and name the rest.
 */
import { EIMS_RATES_KES, KES_PER_USD, drillingCostKES } from './costModel';
import {
  PRICE_STATE, TENDER_RATE_SOURCE, PRICING_CATEGORY_LABEL, COST_ITEM_LABEL, REFERENCE_QUOTATION_TEXT,
  quotationFor, quotationBasis, fmtKES, ENTRY_LABEL, USER_ENTERED_LABEL, type CostItemKey, type PriceState, type PricingCategory, type ProjectPricing,
} from './projectPricing';
// Client-safe (review N8): core helpers + the AquaScan row subset, not the full data file.
import { citation, vatText, MARKET_PRICE_LABEL_SHORT, MARKET_BASIS, type MarketRow } from '../../../lib/pricing/marketCore';
import { priced as marketPriced, statutoryGuidance } from '../../../lib/pricing/marketRowsAquaScan';
import { NEMA_FEE, NEMA_TIER_UNVERIFIED, STATUTORY_VERIFIED_ON } from './statutoryFees';

/**
 * Government fees for a borehole, as guidance only (owner position 2026-11-29):
 * the client pays them to the authority; they are never in an EmersonEIMS price
 * or total. Official-schedule rows only (market reference A2, A7).
 */
export const PERMIT_GUIDANCE: string[] = [
  `WRA water-use permit, Category B (typical private or commercial borehole): ${statutoryGuidance('A2', 'the Water Resources Authority (WRA)', 'assessment KSh 20,000, issuance KSh 25,000, renewal KSh 45,000')}`,
  // 2026-12-03 (permits.json, verified against the gazette): LN 52/2025 replaced the KSh 10,000 minimum.
  `NEMA EIA licence: payable by the client to NEMA; 0.1% of the project cost, minimum KSh ${NEMA_FEE.minimumKES.low.toLocaleString('en-KE')} (low risk), ${NEMA_FEE.minimumKES.medium.toLocaleString('en-KE')} (medium) or ${NEMA_FEE.minimumKES.high.toLocaleString('en-KE')} (high) (Legal Notice No. 52 of 2025, Fourth Schedule; verified ${STATUTORY_VERIFIED_ON}). ${NEMA_TIER_UNVERIFIED} Not part of EmersonEIMS prices.`,
  `WRA authorisation to drill (Form WRA 004): Nil, no fee (Legal Notice 58 of 2025, Second Schedule Part A item 1; verified ${STATUTORY_VERIFIED_ON}). County borehole charges: no single official schedule (UNVERIFIED); the client confirms them with the county.`,
];

/** The cost-model figures costSourcing reads (computeCanonicalEconomics supplies them). */
export interface CostInputs {
  surveyCost: number; permitCost: number; permitNote: string; permitKES: number; needsNema?: boolean;
  depthVal: number; drillMethod: string; drillingCost: number; rockType?: string; isHardRock: boolean; rockTypeUnknown?: boolean;
  mobilisationCost: number; casingCost: number; blindCasingLen: number; screenCost: number; gravelTons: number;
  pumpCost: number; installCost: number; solarCost: number; solarKW: number;
  /** Screen length (m) and pump motor rating (kW), for the market-reference lines. */
  screenLength?: number; pumpKW?: number;
  /** Corrosive water: the design calls for HDPE/SS316L casing (no market row). */
  corrosionResistantCasing?: boolean;
  wqTreatmentCost: number; needsRO: boolean; defluoridationCost: number;
  contingencyRate: number; pricing: ProjectPricing;
}
type Eco = CostInputs;

export interface CostLine {
  key: CostItemKey;
  item: string;
  /** USD of a priced line (KSh / KES_PER_USD, rounded); the model allowance when unpriced (not shown). */
  usd: number;
  /** KSh of a priced line, to the shilling; null when not priced. */
  kes: number | null;
  state: PriceState;
  /** What the price column shows when the line is not priced. */
  priceText: string;
  /** Basis of a priced line (null when not priced). */
  source: string | null;
}

export interface CostSourcing {
  category: PricingCategory;
  lines: CostLine[];
  /** Items with no verified or sourced figure: "Request a quotation" / "Use the applicable tender BOQ". */
  quotationItems: string[];
  sourcedSubtotal: number;
  sourcedContingency: number;
  sourcedTotal: number;
  sourcedSubtotalKES: number;
  sourcedContingencyKES: number;
  sourcedTotalKES: number;
  /** True when any priced line is indicative: the total is then indicative too. */
  indicative: boolean;
  totalLabel: string;
  contingencyLabel: string;
  /** Notes that go with the cost table everywhere it is shown. */
  notes: string[];
}

/** The solar benchmark's own source (not a tender rate), as the PDF's B.3 assumptions table cites it. */
export const SOLAR_SOURCE = 'IRENA Renewable Power Generation Costs (2023), about $1,500/kW installed';

/** Kept for callers that name the unpriced state; the policy wording since 2026-11-26. */
export const QUOTATION_TEXT = PRICE_STATE.REQUEST;

const TENDER = EIMS_RATES_KES.source;

export function costSourcing(eco: Eco): CostSourcing {
  const pricing = eco.pricing;
  const gov = pricing.category === 'government_tender';
  const R = EIMS_RATES_KES;
  const mobFloorUSD = Math.round(R.mobilisation / KES_PER_USD);
  const hard = eco.isHardRock;

  // The tender's own figure for each item it prices (KSh), with its detail.
  // M-2 (review of 56acf032): the hard-rock rate and the beyond-300 m band are not
  // signed-tender lines: costModel.ts says they come from the company's researched
  // pricing draft of the same date (the signed BOQ carried them at zero quantity).
  // M-4: no classified rock type is priced at the conservative hard-rock rate, as
  // a labelled pricing assumption, matching the conservative 25% contingency.
  const hardRate = hard || !!eco.rockTypeUnknown;
  const DRAFT = 'EmersonEIMS researched pricing draft, 16 Oct 2026 (not a signed tender BOQ line: the signed BOQ carried it at zero quantity)';
  const drillSource = hardRate || eco.depthVal > 300 ? DRAFT : TENDER;
  const tenderKES: Partial<Record<CostItemKey, { kes: number; detail: string; source?: string }>> = {
    survey: { kes: R.hydrogeologicalSurvey, detail: `survey ${fmtKES(R.hydrogeologicalSurvey)}` },
    permits: { kes: eco.permitKES, detail: eco.permitNote.replace(/\s*\([^)]*\)\s*$/, '') },
    drilling: {
      kes: drillingCostKES(eco.depthVal, eco.rockType),
      source: drillSource,
      detail: hardRate ? `${eco.depthVal} m x ${fmtKES(R.drillHardRockPerM)}/m (hard-rock rate; ${eco.rockTypeUnknown ? 'pricing assumption: no rock type classified, so the conservative hard-rock rate' : `geological finding: rock classification "${eco.rockType}"`})` : `${eco.depthVal} m at the banded rates ${R.drillSoftBandsPerM.map(([to, r]) => `${fmtKES(r)}/m${Number.isFinite(to) ? ` to ${to} m` : ' beyond'}`).join(', ')}${eco.rockTypeUnknown ? ' (pricing assumption: no rock type classified)' : ` (geological finding: rock classification "${eco.rockType}")`}`,
    },
    ...(eco.mobilisationCost > 0 && eco.mobilisationCost === mobFloorUSD ? { mobilisation: { kes: R.mobilisation, detail: `mobilisation ${fmtKES(R.mobilisation)} (beyond 100 km)` } } : {}),
    casing: { kes: eco.blindCasingLen * R.steelCasing6inPerM, detail: `${eco.blindCasingLen} m x ${fmtKES(R.steelCasing6inPerM)}/m (6-inch steel)` },
    gravelPack: { kes: eco.gravelTons * R.gravelPackPerTon, detail: `${eco.gravelTons} t x ${fmtKES(R.gravelPackPerTon)}/t` },
    development: { kes: R.developmentHours * R.developmentPerHour, detail: `${R.developmentHours} h x ${fmtKES(R.developmentPerHour)}/h` },
    testPumping: { kes: R.testPumpingHours * R.testPumpingPerHour, detail: `${R.testPumpingHours} h x ${fmtKES(R.testPumpingPerHour)}/h` },
    labTest: { kes: R.waterQualityLab, detail: `laboratory water test ${fmtKES(R.waterQualityLab)}` },
    capFinishing: { kes: R.capAndSiteFinishing, detail: `cap and site finishing ${fmtKES(R.capAndSiteFinishing)}` },
  };

  const items: { key: CostItemKey; item: string; usd: number; show: boolean }[] = [
    { key: 'survey', item: COST_ITEM_LABEL.survey, usd: eco.surveyCost, show: true },
    { key: 'permits', item: COST_ITEM_LABEL.permits, usd: eco.permitCost, show: true },
    { key: 'drilling', item: `Drilling (${eco.depthVal} m, ${eco.drillMethod})`, usd: eco.drillingCost, show: true },
    { key: 'mobilisation', item: COST_ITEM_LABEL.mobilisation, usd: eco.mobilisationCost, show: eco.mobilisationCost > 0 },
    { key: 'casing', item: COST_ITEM_LABEL.casing, usd: eco.casingCost, show: true },
    { key: 'screen', item: COST_ITEM_LABEL.screen, usd: eco.screenCost, show: true },
    { key: 'gravelPack', item: COST_ITEM_LABEL.gravelPack, usd: 0, show: true },
    { key: 'development', item: COST_ITEM_LABEL.development, usd: 0, show: true },
    { key: 'testPumping', item: `${COST_ITEM_LABEL.testPumping} (24 h constant-rate)`, usd: 0, show: true },
    { key: 'labTest', item: COST_ITEM_LABEL.labTest, usd: 0, show: true },
    { key: 'capFinishing', item: COST_ITEM_LABEL.capFinishing, usd: 0, show: true },
    { key: 'pump', item: COST_ITEM_LABEL.pump, usd: eco.pumpCost, show: true },
    { key: 'installation', item: COST_ITEM_LABEL.installation, usd: eco.installCost, show: true },
    { key: 'solar', item: `${COST_ITEM_LABEL.solar} (${eco.solarKW} kW)`, usd: eco.solarCost, show: eco.solarCost > 0 },
    { key: 'treatment', item: eco.needsRO ? 'Desalination (reverse osmosis)' : COST_ITEM_LABEL.treatment, usd: eco.wqTreatmentCost, show: eco.wqTreatmentCost > 0 },
    { key: 'defluoridation', item: 'Defluoridation (on measured fluoride)', usd: eco.defluoridationCost, show: eco.defluoridationCost > 0 },
  ];

  const lines: CostLine[] = [];
  for (const it of items) {
    const q = quotationFor(pricing, it.key);
    if (!it.show && !q) continue;
    const unpriced = (): CostLine => ({ key: it.key, item: it.item, usd: it.usd, kes: null, state: 'request', priceText: gov ? PRICE_STATE.TENDER_BOQ : PRICE_STATE.REQUEST, source: null });
    const priced = (kes: number, state: PriceState, source: string): CostLine => ({ key: it.key, item: it.item, usd: Math.round(kes / KES_PER_USD), kes, state, priceText: '', source });
    if (q) { lines.push(priced(q.amountKES, q.label === ENTRY_LABEL.indicative ? 'indicative' : 'verified', quotationBasis(q))); continue; }
    const t = tenderKES[it.key];
    // A private project is never priced at the tender's rates, not even as
    // indicative: it falls through to the market reference (or a quotation).
    if (t && gov) {
      lines.push(priced(t.kes, 'tender', `${PRICE_STATE.TENDER}: ${t.source ?? TENDER}: ${t.detail}`));
      continue;
    }
    if (it.key === 'solar') {
      lines.push(priced(Math.round(eco.solarCost * KES_PER_USD), 'indicative', `${PRICE_STATE.INDICATIVE}: ${SOLAR_SOURCE}`));
      continue;
    }
    // Government fees (owner position 2026-11-29): paid by the client to the
    // authority, never an EmersonEIMS price; guidance in the notes.
    if (it.key === 'permits' && !gov) {
      lines.push({ key: it.key, item: it.item, usd: 0, kes: null, state: 'request', priceText: PRICE_STATE.CLIENT_FEE, source: null });
      continue;
    }
    const m = !gov ? marketLine(it.key, eco) : null;
    if (m) {
      lines.push({ ...priced(m.kes, 'indicative', m.basis), ...(m.item ? { item: m.item } : {}) });
      // (m.refs: the reference rows used; privateAssumptionRows lists the same rows.)
      continue;
    }
    lines.push(unpriced());
  }

  const priced = lines.filter((l) => l.kes != null);
  const sourcedSubtotalKES = priced.reduce((s, l) => s + (l.kes as number), 0);
  const sourcedContingencyKES = Math.round(sourcedSubtotalKES * eco.contingencyRate);
  const sourcedSubtotal = priced.reduce((s, l) => s + l.usd, 0);
  const sourcedContingency = Math.round(sourcedSubtotal * eco.contingencyRate);
  const quotationItems = lines.filter((l) => l.state === 'request' && l.priceText !== PRICE_STATE.CLIENT_FEE).map((l) => l.item);
  const indicative = priced.some((l) => l.state === 'indicative');
  const rate = Math.round(eco.contingencyRate * 100);
  // 2026-11-26 (management): unknown geology stays unknown. A geological finding
  // names its source; the conservative rate for unknown ground is a pricing
  // assumption and is never presented as hard rock.
  const rockNote = eco.isHardRock ? 'hard rock: geological finding' : eco.rockTypeUnknown ? 'pricing assumption: ground conditions unknown' : 'soft ground: geological finding';
  const groundNote = eco.rockTypeUnknown
    ? `${groundConditionsUnknownText(rate)}${gov && !quotationFor(pricing, 'drilling') ? ' The drilling line uses the conservative hard-rock rate on the same assumption.' : ''}`
    : `Ground conditions: ${eco.isHardRock ? 'hard rock' : 'soft ground'} (geological finding: rock classification "${eco.rockType}"). Contingency ${rate}% for ${eco.isHardRock ? 'hard rock' : 'soft ground'}, the same classification as the drilling rate.`;
  const notes = [
    `Pricing category: ${PRICING_CATEGORY_LABEL[pricing.category]}.`,
    ...(gov ? [`Government tender rates: ${TENDER_RATE_SOURCE}.`] : [
      `Private project: no tender rate is used. Priced items are indicative, current Kenyan market prices, November 2026 (${MARKET_BASIS}); your final price is confirmed in our quotation after a site assessment. Items with no market price read "${PRICE_STATE.REQUEST}". You can enter your own indicative rate for this project (${USER_ENTERED_LABEL}). Solar: ${SOLAR_SOURCE}.`,
      `Government fees are not part of our price: ${PERMIT_GUIDANCE.join(' ')}`,
      REFERENCE_QUOTATION_TEXT,
    ]),
    groundNote,
  ];
  return {
    category: pricing.category,
    lines,
    quotationItems,
    sourcedSubtotal,
    sourcedContingency,
    sourcedTotal: sourcedSubtotal + sourcedContingency,
    sourcedSubtotalKES,
    sourcedContingencyKES,
    sourcedTotalKES: sourcedSubtotalKES + sourcedContingencyKES,
    indicative,
    // MINOR (review of ef8f6b2e): with no borehole item priced (solar benchmark only) the total is a quotation too.
    totalLabel: !priced.some((l) => l.key !== 'solar') ? (priced.length ? 'Total: request a quotation (only the solar benchmark is priced)' : 'Total: request a quotation') : `${quotationItems.length ? 'TOTAL of the priced items (the rest: to quote)' : 'TOTAL'}${indicative ? ` (${PRICE_STATE.INDICATIVE})` : ''}`,
    contingencyLabel: `Contingency (${rate}% of the priced items, ${rockNote})`,
    notes,
  };
}

/**
 * A private-project line priced from the Kenya market price reference, Nov 2026
 * (MARKET_ITEM_ROWS): the typical figure times the design quantity, with the
 * row's range, VAT basis and citation in the basis text. null when the reference
 * does not price the item for this design (it then reads "Request a quotation").
 */
export function marketLine(key: CostItemKey, eco: Eco): { kes: number; basis: string; refs: string[]; item?: string } | null {
  const row = (id: string) => marketPriced(id);
  const range = (r: MarketRow) => `range ${fmtKES(r.lowKes ?? r.typicalKes ?? 0)}–${fmtKES(r.highKes ?? r.typicalKes ?? 0)} ${r.unit}`;
  const basis = (rows: MarketRow[], detail: string) =>
    `${PRICE_STATE.INDICATIVE}: ${MARKET_PRICE_LABEL_SHORT}: ${detail}; ${rows.map((r) => `market reference ${r.id} (${r.label}, ${range(r)}; ${vatText(r)} ${citation(r)})`).join('; ')}`;
  const one = (id: string, qty: number, what: string, item?: string) => {
    const r = row(id);
    const kes = Math.round((r.typicalKes as number) * qty);
    return { kes, basis: basis([r], what), refs: [id], ...(item ? { item } : {}) };
  };
  const hardRate = eco.isHardRock || !!eco.rockTypeUnknown;
  switch (key) {
    case 'survey': return one('B1', 1, `survey and siting report ${fmtKES(row('B1').typicalKes as number)} (typical)`);
    case 'mobilisation': {
      // B2 covers sites within about 100 km of Nairobi; beyond that the model's
      // mobilisation is at its >100 km floor and the reference has no figure.
      const floorUSD = Math.round(EIMS_RATES_KES.mobilisation / KES_PER_USD);
      if (!(eco.mobilisationCost > 0 && eco.mobilisationCost < floorUSD)) return null;
      return one('B2', 1, `rig mobilisation within about 100 km of Nairobi ${fmtKES(row('B2').typicalKes as number)} (typical)`);
    }
    case 'drilling': {
      const id = hardRate ? 'B4' : 'B3';
      const r = row(id);
      return one(id, eco.depthVal, `${eco.depthVal} m x ${fmtKES(r.typicalKes as number)}/m, 6-inch, ${hardRate ? (eco.rockTypeUnknown ? 'hard-rock rate (pricing assumption: no rock type classified)' : `hard rock (geological finding: "${eco.rockType}")`) : `soft formation (geological finding: "${eco.rockType}")`}`);
    }
    // The cost model designs a 6-inch (152 mm) hole and casing; the reference
    // prices only 6-inch rows. Corrosive water calls for HDPE/SS316L casing,
    // which the reference does not price: then the casing is quoted.
    case 'casing': return eco.blindCasingLen > 0 && !eco.corrosionResistantCasing ? one('B6', eco.blindCasingLen, `${eco.blindCasingLen} m x ${fmtKES(row('B6').typicalKes as number)}/m, 6-inch steel, supplied and installed`) : null;
    case 'screen': {
      const len = Math.round(eco.screenLength ?? 0);
      return len > 0 ? one('B7', len, `${len} m x ${fmtKES(row('B7').typicalKes as number)}/m stainless steel screen`) : null;
    }
    case 'testPumping': return one('B9', 1, `constant-rate test ${fmtKES(row('B9').typicalKes as number)} (typical)`);
    case 'labTest': return one('B11', 1, `full potability analysis ${fmtKES(row('B11').typicalKes as number)} (typical)`);
    case 'capFinishing': {
      const cap = row('B12a'), seal = row('B12b');
      const kes = (cap.typicalKes as number) + (seal.typicalKes as number);
      return { kes, basis: basis([cap, seal], `wellhead cap ${fmtKES(cap.typicalKes as number)} + sanitary grout seal ${fmtKES(seal.typicalKes as number)}; other site finishing is quoted`), refs: ['B12a', 'B12b'], item: 'Wellhead cap and sanitary seal (site finishing: request a quotation)' };
    }
    case 'pump': {
      // B13 is a 1.5 HP (1.1 kW) 4-inch submersible: used only when the design's motor is that size or smaller.
      const kw = Number(eco.pumpKW);
      return Number.isFinite(kw) && kw > 0 && kw <= 1.1 ? one('B13', 1, `submersible pump, about ${kw.toFixed(2)} kW, priced as a 1.5 HP (1.1 kW) unit`) : null;
    }
    case 'installation': return one('B14', 1, `pump installation labour ${fmtKES(row('B14').typicalKes as number)} (typical); the rising main is quoted`, 'Pump installation labour (rising main: request a quotation)');
    default: return null;
  }
}

/** Status column wording of the PDF's B.3 rows for a private project. */
export const B3_STATUS = { market: 'Indicative market price', request: PRICE_STATE.REQUEST, fee: 'Government fee (client pays)' } as const;

/**
 * The PDF's "B.3 Cost & Financial Assumptions" rows for a PRIVATE project
 * (review B1, 2026-12-03): built from the same marketLine() as the cost table,
 * so the two always agree. Each priced item names its reference rows, the
 * indicative label and the VAT basis; items without a market row read
 * "Request a quotation"; permits are government fees the client pays.
 * Rows: [parameter, value, source, status].
 */
export function privateAssumptionRows(eco: Eco): string[][] {
  const rows: string[][] = [];
  const keys: { key: CostItemKey; show: boolean }[] = [
    { key: 'survey', show: true }, { key: 'mobilisation', show: eco.mobilisationCost > 0 }, { key: 'drilling', show: true },
    { key: 'casing', show: true }, { key: 'screen', show: true }, { key: 'gravelPack', show: true }, { key: 'development', show: true },
    { key: 'testPumping', show: true }, { key: 'labTest', show: true }, { key: 'capFinishing', show: true }, { key: 'pump', show: true },
    { key: 'installation', show: true }, { key: 'treatment', show: eco.wqTreatmentCost > 0 }, { key: 'defluoridation', show: eco.defluoridationCost > 0 },
  ];
  for (const { key, show } of keys) {
    if (!show) continue;
    const m = marketLine(key, eco);
    if (m) {
      const refs = m.refs.map((id) => marketPriced(id));
      const value = `${fmtKES(m.kes)} for this design. ${refs.map((r) => `${r.id} ${r.label}: ${fmtKES(r.lowKes ?? r.typicalKes ?? 0)}–${fmtKES(r.highKes ?? r.typicalKes ?? 0)} ${r.unit}, typical ${fmtKES(r.typicalKes as number)}`).join('; ')}. ${MARKET_PRICE_LABEL_SHORT}. ${[...new Set(refs.map((r) => vatText(r)))].join(' ')}`;
      rows.push([m.item ?? COST_ITEM_LABEL[key], value, refs.map((r) => citation(r)).join('; '), B3_STATUS.market]);
    } else {
      const why = key === 'casing' && eco.corrosionResistantCasing ? 'corrosion-resistant (HDPE/SS316L) casing has no market row'
        : key === 'pump' ? 'the market row covers a 1.5 HP (1.1 kW) pump only'
        : key === 'mobilisation' ? 'the market row covers sites within about 100 km of Nairobi only'
        : 'no market price in the Kenya market price reference, Nov 2026';
      rows.push([COST_ITEM_LABEL[key], `${PRICE_STATE.REQUEST}: ${why}`, 'Kenya market price reference, Nov 2026', B3_STATUS.request]);
    }
  }
  rows.push([COST_ITEM_LABEL.permits, `${PRICE_STATE.CLIENT_FEE}. ${PERMIT_GUIDANCE.join(' ')}`, `LN 58 of 2025, Second Schedule; LN 52 of 2025, Fourth Schedule (verified ${STATUTORY_VERIFIED_ON})`, B3_STATUS.fee]);
  rows.push(['Diameter', 'Drilling and casing are costed at 6 inch (152 mm), the design diameter of this cost model; the market reference prices 6-inch rows only (B3, B4, B5, B6).', 'Kenya market price reference, Nov 2026', 'Design basis']);
  rows.push(['Your own rates', `Any item can carry your own indicative rate for this project (${USER_ENTERED_LABEL}). ${REFERENCE_QUOTATION_TEXT}`, `${MARKET_BASIS}`, PRICING_CATEGORY_LABEL.private]);
  return rows;
}

/** The exact wording when no rock type is classified (management, 2026-11-26). */
export function groundConditionsUnknownText(ratePct: number): string {
  return `Ground conditions: unknown (no geological evidence). Costing uses the conservative hard-rock contingency (${ratePct}%) as a pricing assumption, not a finding.`;
}

/** The display value of a line: the price, or the unpriced state wording. */
export function costLineText(l: CostLine): { usd: string; kes: string; basis: string } {
  if (l.kes == null) {
    if (l.priceText === PRICE_STATE.CLIENT_FEE) return { usd: l.priceText, kes: '—', basis: 'Paid by the client directly to the authority, not part of the EmersonEIMS price: see the government-fee guidance in the notes' };
    return { usd: l.priceText, kes: '—', basis: l.priceText === PRICE_STATE.TENDER_BOQ ? 'The tender rates on file do not price this item: use the applicable tender BOQ' : 'No verified or sourced figure for this project: EmersonEIMS quotes this item' };
  }
  return { usd: `$${l.usd.toLocaleString('en-KE')}`, kes: fmtKES(l.kes), basis: l.source ?? '' };
}
