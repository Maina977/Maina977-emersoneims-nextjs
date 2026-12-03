/**
 * Kenya market price reference, November 2026: the ONE source file for every
 * market-referenced price the site and the tools show.
 *
 * Owner decision 2026-11-29: where company prices disagree with the market, use
 * current market prices; price gaps must not leave the tools incomplete. The
 * figures in data/pricing/market-reference-2026-11.json are copied row for row
 * from EmersonEIMS-proposals/MARKET-PRICE-REFERENCE-2026-11-29.md (sourced and
 * dated). Nothing here is invented; an item the reference could not price stays
 * "Request a quotation".
 *
 * Owner position 2026-11-29: statutory fees (WRA, NEMA, EPRA, county) are the
 * client's dealings with the authority. They are never part of an EmersonEIMS
 * price or total; statutoryGuidance() shows them separately as guidance.
 *
 * VOLTKA owner-confirmed prices (lib/pricing/voltkaConfirmedPrices.ts) are not
 * in this file and are not affected by it.
 *
 * Relative imports only: the AquaScan engine (external/borehole-ai-engine) reads it too.
 */
import data from '../../data/pricing/market-reference-2026-11.json';

export type RowKind = 'market' | 'statutory';
export interface MarketRow {
  id: string;
  kind: RowKind;
  label: string;
  unit: string;
  lowKes: number | null;
  typicalKes: number | null;
  highKes: number | null;
  /** Fixed official amounts of a statutory row (structure varies by schedule). */
  schedule?: Record<string, unknown>;
  vat: string;
  sources: string[];
  publisher: string;
  /** As the reference gives it: YYYY, YYYY-MM, YYYY-MM-DD, "undated" or "not stated". */
  publicationDate: string;
  confidence: 'high' | 'medium' | 'low';
  /** Gazette / notice reference of an official schedule; null when not official. */
  officialRef?: string | null;
  /** Brands named in the row's sources (equipment rows): a brand-specific item may only be re-based to a row that names its brand. */
  brands?: string[];
  note?: string;
}

/** True when the row's sources name this brand (e.g. "Felicity Solar" matches "Felicity", "Must Solar" matches "MUST"). */
export function rowCoversBrand(r: MarketRow, brand: string): boolean {
  const b = brand.trim().toLowerCase();
  return (r.brands ?? []).some((x) => b === x.toLowerCase() || b.startsWith(`${x.toLowerCase()} `));
}

export const MARKET_REFERENCE = data as unknown as {
  format: string; version: number; title: string; compiled: string; accessDate: string;
  referenceFile: string; basis: string; ownerDecision: string; vatRules: string[];
  rows: MarketRow[]; notPriced: string[];
};

/** "market reference, owner-approved 2026-11-29" */
export const MARKET_BASIS = MARKET_REFERENCE.basis;
export const MARKET_ACCESS_DATE = MARKET_REFERENCE.accessDate;

/**
 * The label every market-referenced price carries, in EmersonEIMS's own words.
 * The VAT basis is added per row by marketPriceNote().
 */
export const MARKET_PRICE_LABEL =
  'Indicative guide based on current Kenyan market prices (November 2026). We confirm your final price in a written quotation after a site assessment.';
export const MARKET_PRICE_LABEL_SHORT = 'Indicative, Kenyan market prices Nov 2026; final quotation after site assessment';

export const REQUEST_A_QUOTATION = 'Request a quotation';

const BY_ID = new Map(MARKET_REFERENCE.rows.map((r) => [r.id, r]));

export function marketRow(id: string): MarketRow {
  const r = BY_ID.get(id);
  if (!r) throw new Error(`Market reference row ${id} does not exist`);
  return r;
}

/** True when a row may be shown as a market price: market kind, a figure, a source URL and a date. */
export function isDisplayable(r: MarketRow): boolean {
  return r.kind === 'market'
    && (r.lowKes != null || r.typicalKes != null || r.highKes != null)
    && r.sources.some((u) => /^https:\/\//.test(u))
    && !!(r.publicationDate || MARKET_ACCESS_DATE);
}

/** A market row that may be displayed, or an error naming why not (used at module load, so a bad wiring fails tests). */
export function priced(id: string): MarketRow {
  const r = marketRow(id);
  if (!isDisplayable(r)) throw new Error(`Market reference row ${id} has no displayable market price`);
  return r;
}

const kes = (n: number) => `KES ${n.toLocaleString('en-KE', { maximumFractionDigits: 2 })}`;
const kesShort = (n: number) => n.toLocaleString('en-KE', { maximumFractionDigits: 2 });

/** "KES 15,000 – 30,000", "From KES 35,000", "KES 75,000" or "KES 35,000 – 43,000" from a row's own low/typical/high. */
export function rangeText(r: MarketRow): string {
  const { lowKes: lo, typicalKes: ty, highKes: hi } = r;
  if (lo != null && hi != null) return `KES ${kesShort(lo)} – ${kesShort(hi)}`;
  if (lo != null) return `From ${kes(lo)}`;
  if (ty != null) return kes(ty);
  if (hi != null) return `Up to ${kes(hi)}`;
  throw new Error(`Row ${r.id} has no figure`);
}

/** The VAT basis sentence for a row. */
export function vatText(r: MarketRow): string {
  if (/^ex VAT$/i.test(r.vat)) return 'Excluding VAT.';
  if (/inclusive/i.test(r.vat)) return 'Including VAT (listing price).';
  if (/solar VAT unsettled/i.test(r.vat)) return 'VAT not settled for solar equipment under the Finance Act 2026; we show VAT separately on the quotation.';
  return 'VAT basis not stated by the source; we show VAT separately on the quotation.';
}

/** Label + VAT + reference row, the text that goes with a displayed market price. */
export function marketPriceNote(r: MarketRow): string {
  return `${MARKET_PRICE_LABEL} ${vatText(r)} (Market reference ${r.id}.)`;
}

/** The citation of a row: publisher, date, first source URL. */
export function citation(r: MarketRow): string {
  const date = r.publicationDate && !/undated|not stated/i.test(r.publicationDate) ? r.publicationDate : `undated, accessed ${MARKET_ACCESS_DATE}`;
  return `${r.publisher}, ${date}; ${r.sources[0]}`;
}

/**
 * Guidance for a government fee, in EmersonEIMS's words: paid by the client to
 * the authority, never part of an EmersonEIMS price or total. Only rows with an
 * official reference qualify.
 */
export function statutoryGuidance(id: string, authority: string, amountText: string): string {
  const r = marketRow(id);
  if (r.kind !== 'statutory' || !r.officialRef) throw new Error(`Row ${id} is not an official-schedule row`);
  return `Payable by the client to ${authority}; current official schedule: ${amountText} (${r.officialRef}). Not part of EmersonEIMS prices.`;
}
