/**
 * Indicative drilling-cost estimate from a reported drilling target (Pro upgrade, Phase 2 part 2,
 * 2026-12-03; management Option A).
 *
 * Rates: ONLY the Kenya market price reference rows that the owner approved on 2026-11-29 as
 * EmersonEIMS indicative prices (EmersonEIMS-proposals/MARKET-PRICE-REFERENCE-2026-11-29.md;
 * data/pricing/market-reference-2026-11.json; the AquaScan subset lib/pricing/marketRowsAquaScan.ts,
 * the same rows costSources.ts uses). Each priced line cites its row, the approval and the source.
 * The signed Baringo tender rates (costModel.EIMS_RATES_KES) are approved for government tender
 * work only, so they are not used for a customer's private estimate.
 *
 * A line without an approved rate, or without the quantity it needs from the report, reads
 * "Request an EmersonEIMS quotation". No figure is invented, and while any line reads that, no
 * total is complete: only an "indicative subtotal of the priced lines" is shown, labelled so.
 * Statutory fees are separate (statutoryFees.ts) and never in the EmersonEIMS subtotal.
 */
import { priced as marketPriced } from '../../../lib/pricing/marketRowsAquaScan';
import { citation, vatText, MARKET_BASIS, type MarketRow } from '../../../lib/pricing/marketCore';
import { targetMetres, type SurveyReportRecord, REPORTED_TARGET_LABEL } from './surveyReport';
import { statutoryFeeRows, STATUTORY_DISCLAIMER, type StatutoryRow } from './statutoryFees';

export const REQUEST_EIMS_QUOTATION = 'Request an EmersonEIMS quotation';
export const RATE_APPROVAL = 'Kenya market price reference, owner-approved 29 Nov 2026 as EmersonEIMS indicative prices (MARKET-PRICE-REFERENCE-2026-11-29.md)';
export const ESTIMATE_LABEL = 'Indicative estimate, not a quotation: market rates of November 2026; the final price is set in a written EmersonEIMS quotation after a site assessment.';
/** Straight-line limit for reference row B2 ("within about 100 km of Nairobi"). */
export const NAIROBI = { lat: -1.2864, lon: 36.8172 };

export interface EstimateLine {
  item: string;
  /** Quantity and rate as used, or why the line is not priced. */
  detail: string;
  low: number | null;
  high: number | null;
  state: 'indicative' | 'request' | 'excluded';
  /** Approval and source of the rate (priced lines), or the reason (other lines). */
  basis: string;
}

export interface CostEstimate {
  target: string;
  lines: EstimateLine[];
  subtotal: [number, number];
  requestCount: number;
  /** Never true while any line reads "Request an EmersonEIMS quotation". */
  complete: boolean;
  subtotalLabel: string;
  statutory: StatutoryRow[];
  notes: string[];
}

const k = (n: number) => `KSh ${Math.round(n).toLocaleString('en-KE')}`;
const range = (a: number, b: number) => (a === b ? k(a) : `${k(a)} - ${k(b)}`);
function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, dLa = ((b.lat - a.lat) * Math.PI) / 180, dLo = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const cite = (rows: MarketRow[]) => `${RATE_APPROVAL}; ${rows.map((r) => `row ${r.id} (${r.label}, ${r.unit}: typical ${k(r.typicalKes as number)}, range ${k(r.lowKes as number)}-${k(r.highKes as number)}; ${citation(r)}; ${vatText(r)})`).join('; ')}`;

export function drillingCostEstimate(survey: SurveyReportRecord, site: { lat: number; lon: number } | null): CostEstimate {
  const m = targetMetres(survey);
  const lines: EstimateLine[] = [];
  const req = (item: string, why: string): EstimateLine => ({ item, detail: REQUEST_EIMS_QUOTATION, low: null, high: null, state: 'request', basis: why });

  lines.push({ item: 'Hydrogeological survey', detail: 'already carried out (report supplied)', low: null, high: null, state: 'excluded', basis: 'Not in this estimate.' });

  // Mobilisation: B2 covers sites within about 100 km of Nairobi only.
  if (site && Number.isFinite(site.lat) && Number.isFinite(site.lon)) {
    const d = haversineKm(site, NAIROBI);
    if (d <= 100) { const r = marketPriced('B2'); lines.push({ item: 'Mobilisation of the drilling rig', detail: `1 trip; site about ${Math.round(d)} km from Nairobi in a straight line (road distance is longer)`, low: r.typicalKes, high: r.typicalKes, state: 'indicative', basis: cite([r]) }); }
    else lines.push(req('Mobilisation of the drilling rig', `The site is about ${Math.round(d)} km from Nairobi in a straight line; the approved market row (B2) covers sites within about 100 km of Nairobi only.`));
  } else lines.push(req('Mobilisation of the drilling rig', 'No site coordinates: the distance cannot be checked against the approved market row (B2, within about 100 km of Nairobi).'));

  // Drilling per metre: B3 soft / B4 hard; formation not stated → the soft-to-hard span, never a guess.
  if (m) {
    const soft = marketPriced('B3'), hard = marketPriced('B4');
    const rows = survey.formation === 'soft' ? [soft] : survey.formation === 'hard' ? [hard] : [soft, hard];
    const lowRate = rows[0].typicalKes as number, highRate = rows[rows.length - 1].typicalKes as number;
    const depthTxt = m[0] === m[1] ? `${m[0]} m` : `${m[0]}-${m[1]} m (the reported interval)`;
    lines.push({
      item: 'Drilling, 6-inch, per metre', detail: `${depthTxt} x ${rows.length === 1 ? `${k(lowRate)}/m (${survey.formation === 'hard' ? 'hard rock' : 'soft formation'}, as stated in the report)` : `${k(lowRate)}/m (soft) to ${k(highRate)}/m (hard rock): the report does not state the formation`}`,
      low: m[0] * lowRate, high: m[1] * highRate, state: 'indicative', basis: `${cite(rows)}. Metres from the ${REPORTED_TARGET_LABEL.toLowerCase()}, not a guaranteed depth.`,
    });
  } else lines.push(req('Drilling, 6-inch, per metre', 'No drilling target entered from the report.'));

  // Casing: B6 x the length the report recommends.
  if (survey.casingLengthM != null && survey.casingLengthM > 0) { const r = marketPriced('B6'); lines.push({ item: 'Casing, 6-inch steel, supplied and installed', detail: `${survey.casingLengthM} m x ${k(r.typicalKes as number)}/m`, low: survey.casingLengthM * (r.typicalKes as number), high: survey.casingLengthM * (r.typicalKes as number), state: 'indicative', basis: cite([r]) }); }
  else lines.push(req('Casing, 6-inch, supplied and installed', 'The casing length is not entered from the report; it is not assumed.'));
  if (survey.screenLengthM != null && survey.screenLengthM > 0) { const r = marketPriced('B7'); lines.push({ item: 'Well screen, stainless steel', detail: `${survey.screenLengthM} m x ${k(r.typicalKes as number)}/m`, low: survey.screenLengthM * (r.typicalKes as number), high: survey.screenLengthM * (r.typicalKes as number), state: 'indicative', basis: cite([r]) }); }
  else lines.push(req('Well screen', 'The screen length is not entered from the report; it is not assumed.'));
  lines.push(req('Gravel pack', 'No approved market rate (the reference row B8 was not adopted).'));
  lines.push(req('Borehole development', 'No approved market rate (no source gives one).'));

  { const r = marketPriced('B9'); lines.push({ item: 'Pumping test (24 h constant rate + 20 h recovery, as WRA requires)', detail: `1 test x ${k(r.typicalKes as number)}`, low: r.typicalKes, high: r.typicalKes, state: 'indicative', basis: cite([r]) }); }
  { const r = marketPriced('B11'); lines.push({ item: 'Water-quality test (private laboratory, full potability)', detail: `1 sample x ${k(r.typicalKes as number)}`, low: r.typicalKes, high: r.typicalKes, state: 'indicative', basis: `${cite([r])}. The WRA's own laboratory fee with the application is statutory (see below).` }); }
  { const a = marketPriced('B12a'), b = marketPriced('B12b'); const v = (a.typicalKes as number) + (b.typicalKes as number); lines.push({ item: 'Wellhead cap and sanitary seal', detail: `${k(a.typicalKes as number)} + ${k(b.typicalKes as number)}`, low: v, high: v, state: 'indicative', basis: cite([a, b]) }); }
  lines.push(req('Supervision by a water sector professional (required by reg. 55 for a motorised borehole)', 'No approved rate.'));
  lines.push(req('VAT', 'The market rates do not state whether they include VAT; VAT is shown on the written quotation.'));
  lines.push(req('Other charges (site access, water for drilling, demobilisation, site restoration)', 'Depend on the site; no approved rate.'));
  lines.push({ item: 'Pump, rising main and installation', detail: 'not part of this drilling estimate', low: null, high: null, state: 'excluded', basis: 'Sized after the pumping test.' });

  const pricedLines = lines.filter((l) => l.state === 'indicative');
  const subtotal: [number, number] = [Math.round(pricedLines.reduce((s, l) => s + (l.low as number), 0)), Math.round(pricedLines.reduce((s, l) => s + (l.high as number), 0))];
  const requestCount = lines.filter((l) => l.state === 'request').length;
  const complete = requestCount === 0;
  return {
    target: m ? (m[0] === m[1] ? `${m[0]} m` : `${m[0]}-${m[1]} m`) : 'not entered',
    lines, subtotal, requestCount, complete,
    subtotalLabel: complete
      ? `Indicative total: ${range(subtotal[0], subtotal[1])}`
      : `Indicative subtotal of the priced lines only: ${range(subtotal[0], subtotal[1])}. NOT a complete total: ${requestCount} line${requestCount === 1 ? '' : 's'} (including VAT) need an EmersonEIMS quotation.`,
    statutory: statutoryFeeRows(pricedLines.length ? subtotal : null),
    notes: [ESTIMATE_LABEL, `Rates: ${MARKET_BASIS}.`, `The metres priced are the ${REPORTED_TARGET_LABEL.toLowerCase()}; the drilled depth can differ, and the survey report is UNVERIFIED.`, STATUTORY_DISCLAIMER],
  };
}

/** Rows [item, detail, amount, basis] for reports. */
export function estimateRows(e: CostEstimate): [string, string, string, string][] {
  const rows: [string, string, string, string][] = e.lines.map((l) => [l.item, l.detail, l.state === 'indicative' ? range(l.low as number, l.high as number) : l.state === 'request' ? REQUEST_EIMS_QUOTATION : 'not included', l.state === 'indicative' ? `[Indicative] ${l.basis}` : l.basis]);
  rows.push(['EmersonEIMS subtotal', '', range(e.subtotal[0], e.subtotal[1]), e.subtotalLabel]);
  for (const s of e.statutory) rows.push([`Statutory fee (client pays the authority): ${s.item}`, '', s.amount, `${s.source} ${s.verified}.`]);
  return rows;
}
