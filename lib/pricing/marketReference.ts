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
 * SERVER-SIDE (review N8, 2026-12-03): this module loads the full 39 KB data
 * file. Client components must not import it; they use lib/pricing/marketCore.ts
 * plus a row subset (marketRowsSolar.ts, marketRowsAquaScan.ts). The helpers
 * moved to marketCore.ts (same names and behaviour) and are re-exported here.
 */
import data from '../../data/pricing/market-reference-2026-11.json';
import { marketLookup, type MarketRow } from './marketCore';

export * from './marketCore';

export const MARKET_REFERENCE = data as unknown as {
  format: string; version: number; title: string; compiled: string; accessDate: string;
  referenceFile: string; basis: string; ownerDecision: string; vatRules: string[];
  rows: MarketRow[]; notPriced: string[];
};

const ALL = marketLookup(MARKET_REFERENCE.rows);
export const marketRow = ALL.marketRow;
export const priced = ALL.priced;
export const statutoryGuidance = ALL.statutoryGuidance;
