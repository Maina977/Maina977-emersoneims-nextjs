/**
 * Indicative market price check for quoted solar components (audit 2026-12-06, C4).
 *
 * The Verifier and the Quotation Audit used a ~50-item catalogue of named-brand KES prices with no
 * source or date, and called a quote "far above benchmark" against it. That catalogue is
 * withdrawn. The only prices the hub now compares against are the owner-approved, sourced and
 * dated rows of the Kenya market price reference (lib/pricing/marketRowsSolar.ts: C1 panels per W,
 * C2 5 kW 48 V hybrid inverter, C3 3 kW 24 V hybrid inverter, C4 LiFePO4 48/51.2 V per kWh), and only
 * for a line that matches the row's description. Everything else: no comparison ("Request a
 * quotation" is our own position; the customer's quote is theirs). The result is labelled
 * indicative and never a verdict of dishonesty.
 */
import { priced } from '@/lib/pricing/marketRowsSolar';
import { MARKET_PRICE_LABEL_SHORT, citation, type MarketRow } from '@/lib/pricing/marketCore';

export interface PriceCheckLine {
  category: string;
  unitPriceKes: number | null;
  /** Panel: module watts. */
  panelW?: number | null;
  /** Battery: chemistry and nominal unit voltage / Ah. */
  chemistry?: string | null;
  unitV?: number | null;
  unitAh?: number | null;
  /** Inverter: continuous rating in kW, type and DC voltage. */
  inverterKw?: number | null;
  inverterType?: string | null;
  dcV?: number | null;
}

export interface PriceCheck {
  refId: string;
  rowLabel: string;
  lowKes: number | null;
  typicalKes: number | null;
  highKes: number | null;
  /** Where the quoted unit price sits, when the row has both a low and a high figure. */
  position: 'below' | 'within' | 'above' | null;
  text: string;
}

const pos = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;

function scale(row: MarketRow, q: number) {
  const s = (v: number | null) => (v == null ? null : Math.round(v * q));
  return { lowKes: s(row.lowKes), typicalKes: s(row.typicalKes), highKes: s(row.highKes) };
}

/** The sourced row that applies to this line, scaled to one unit, or null. */
export function marketRowFor(l: PriceCheckLine): { row: MarketRow; qty: number; basis: string } | null {
  if (l.category === 'panel' && pos(l.panelW) && l.panelW >= 550 && l.panelW <= 620) {
    return { row: priced('C1'), qty: l.panelW, basis: `${l.panelW} W × the per-watt range` };
  }
  if (l.category === 'battery' && l.chemistry === 'lfp' && pos(l.unitV) && pos(l.unitAh) && l.unitV >= 48 && l.unitV <= 51.2) {
    const kwh = (l.unitV * l.unitAh) / 1000;
    return { row: priced('C4'), qty: kwh, basis: `${kwh.toFixed(2)} kWh × the per-kWh range` };
  }
  if (l.category === 'inverter' && l.inverterType === 'hybrid' && l.inverterKw === 5 && l.dcV === 48) return { row: priced('C2'), qty: 1, basis: 'one unit' };
  if (l.category === 'inverter' && l.inverterType === 'hybrid' && l.inverterKw === 3 && l.dcV === 24) return { row: priced('C3'), qty: 1, basis: 'one unit' };
  return null;
}

export function priceCheck(l: PriceCheckLine): PriceCheck | null {
  const m = marketRowFor(l);
  if (!m) return null;
  const s = scale(m.row, m.qty);
  let position: PriceCheck['position'] = null;
  if (pos(l.unitPriceKes) && s.lowKes != null && s.highKes != null) {
    position = l.unitPriceKes < s.lowKes ? 'below' : l.unitPriceKes > s.highKes ? 'above' : 'within';
  }
  const range = s.lowKes != null && s.highKes != null
    ? `KES ${s.lowKes.toLocaleString('en-KE')} – ${s.highKes.toLocaleString('en-KE')}`
    : s.typicalKes != null ? `about KES ${s.typicalKes.toLocaleString('en-KE')} (one source only, no range)` : 'no figure';
  const text = `${m.row.label} (market reference ${m.row.id}, ${m.basis}): ${range} per unit. ${MARKET_PRICE_LABEL_SHORT}. Source: ${citation(m.row)}.`;
  return { refId: m.row.id, rowLabel: m.row.label, ...s, position, text };
}
