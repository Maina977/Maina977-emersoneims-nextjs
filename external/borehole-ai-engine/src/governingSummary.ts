/**
 * The governing figures of an analysis, in one place, for the Word, Excel and
 * CSV exports (2026-10-30 audit: those exports printed sub-models hidden from
 * the page as misleading — an InSAR rate with "no coverage", "ROI 500%,
 * payback 1 month", pH 0.00 FAIL from a key typo, "undefined" fields — and
 * had no verdict or costs). Every value here is the one the page and the PDF
 * summary show, with its source.
 */
import type { AnalysisResult } from './types';
import { finalVerdict, salinityFromWaterQuality, chemFromWaterQuality, labSourceLabel, nearbyProvenance } from './verdict';
import { computeCanonicalEconomics } from './reportShared';
import { evidenceGate, provenanceText, COST_NEEDS, DRILL_TARGET_NEEDS } from './evidenceGate';
import { costSourcing, costLineText } from './costSources';
import { locationStatusText, waterCheckStatusText, photoGpsConflictText } from './locationStatus';
import { displayDepth, displayYield } from './displayFigures';
import { waterQualityStatus, corePanelMissing, NOT_ESTABLISHED } from './waterQualityStatus';
import { fmtKES } from './projectPricing';
import { verificationRows } from './preReportVerification';
import { evidenceRegisterRows, threeDepthRows, customerGuidanceLines } from './evidenceRegister';
import { sectionStatus, sectionStatusText } from './sectionStatus';

export type Row = [string, string, string]; // label, value, basis
export interface SummarySection { title: string; rows: Row[]; notes?: string[] }

const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const f = (v: unknown, dp = 0): string => { const x = n(v); return x === null ? '—' : x.toLocaleString('en-KE', { maximumFractionDigits: dp, minimumFractionDigits: dp }); };
const usd = (v: unknown) => { const x = n(v); return x === null ? '—' : `$${Math.round(x).toLocaleString('en-KE')}`; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };

/** "Jul 2024 to Jun 2025": the 12 months ending a record period "YYYY-MM to YYYY-MM"; null if it cannot be read. */
export function last12Months(period: unknown): string | null {
  const end = /(\d{4})-(\d{2})\s*$/.exec(String(period ?? ''));
  if (!end) return null;
  const y = Number(end[1]), m = Number(end[2]);
  if (m < 1 || m > 12) return null;
  const start = `${m === 12 ? y : y - 1}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}`;
  return `${monthName(start)} to ${monthName(`${y}-${end[2]}`)}`;
}

/**
 * S46 (2026-11-26, P1-C §4 "only if calibrated may it later be called a
 * probability"): the success score has not been calibrated against recorded
 * drilling outcomes (the validation framework, validation/metrics.ts, has no
 * calibration result for it), so it is never shown as a probability or a
 * frequency ("about 7 in 10", "62%"). It is a qualitative screening class with
 * its score out of 100 and this note, on screen and in every export.
 */
// The wording lives in successScore.ts (no imports) so the engines can use it too.
import { SCORE_NOT_PROBABILITY, screeningClass, scoreOutOf100, screeningIndicator } from './successScore';
export { SCORE_NOT_PROBABILITY, screeningClass, scoreOutOf100, screeningIndicator };

/** Kept for its callers; since 2026-11-26 it returns the screening indicator, never "about N in 10". */
export function probabilityBand(p: number): string {
  return screeningIndicator(p);
}

export function governingSummary(result: AnalysisResult, locationText: string): SummarySection[] {
  const r: any = result;
  const v = finalVerdict(result);
  const eco = computeCanonicalEconomics(result);
  const sections: SummarySection[] = [];
  const g0 = evidenceGate(result);

  // 1. Verdict
  const depthRange = r.uncertainty?.depthRange;
  const yieldRange = r.uncertainty?.yieldRange;
  sections.push({
    title: 'Verdict',
    rows: [
      ['Site', locationText, `${f(r.site?.latitude, 5)}, ${f(r.site?.longitude, 5)}`],
      // Re-review of f89698e8 (MAJOR): the same location and water-check status as the screen, PDF and JSON.
      ['Location source', locationStatusText(r), 'How the site coordinates were obtained'],
      ['Water-body check', waterCheckStatusText(r), 'Offline lake, reservoir and coastline maps'],
      ...(photoGpsConflictText(r) ? [['Photo GPS', String(photoGpsConflictText(r)), 'The camera position is not used for the site'] as Row] : []),
      ['Verdict', v.verdict, 'Desktop pre-screen: a hydrogeological survey is required before drilling (Kenya Water Resources Regulations)'],
      ['What to do next', v.next, ''],
      ['Modelled success score (uncalibrated)', screeningIndicator(n(r.probability) ?? 0.5), 'A screening indicator from desktop data'],
      // Re-review of f89698e8, BLOCKING 2: depth and yield only through the display accessor.
      ['Planned depth', (() => { const d = displayDepth(r); return d.shown ? `${f(d.value)} m${Array.isArray(depthRange) ? ` (likely ${f(depthRange[0])}-${f(depthRange[1])} m)` : ''}` : d.text; })(), g0.drillTarget ? 'The hydrogeologist\'s drilling-depth target (reviewed)' : g0.citations.depth ? `Not yet supplied: the hydrogeologist sets it. The survey entered locates the productive formation, not the drilling depth: ${g0.citations.depth}` : 'Needs a geophysical survey and the hydrogeologist\'s target'],
      ...(((r.fallbacksUsed ?? r.dataProvenance?.fallbacksUsed ?? []) as string[]).length ? [['Sources that did not answer', ((r.fallbacksUsed ?? r.dataProvenance?.fallbacksUsed) as string[]).join('; '), 'A stored baseline or no value was used for these'] as Row] : []),
      ['Expected yield', (() => { const y = displayYield(r); return y.shown ? `${f(y.value, 1)} m³/h${Array.isArray(yieldRange) ? ` (likely ${f(yieldRange[0], 1)}-${f(yieldRange[1], 1)} m³/h)` : ''}` : y.text; })(), g0.citations.yield ? `Field evidence: ${g0.citations.yield}` : 'Confirmed only by a pump test'],
    ],
  });

  // 1b. The field evidence entered, with its source (2026-11-22).
  const fd = r.fieldData ?? {};
  const evRowsField: Row[] = [];
  if (g0.citations.depth) evRowsField.push(['Depth to productive formation', 'geophysical survey (not a drilling depth)', g0.citations.depth]);
  if (g0.citations.yield) evRowsField.push(['Yield', 'from field evidence', g0.citations.yield]);
  if (fd.labWaterAnalysis) evRowsField.push(['Water quality', 'laboratory', `${labSourceLabel(fd.labWaterAnalysis)} ${provenanceText(fd.labWaterAnalysis.provenance)}`]);
  if (evRowsField.length) sections.push({ title: 'Field evidence entered', rows: evRowsField });
  // 1c. Time-series pumping-test analysis (2026-11-25): the same rows as the Pump Test tab.
  if (r.pumpTestTimeSeries?.rows?.length) sections.push({ title: 'Pumping test analysis (time series)', rows: r.pumpTestTimeSeries.rows as Row[] });

  // 2. Water quality: measured where nearby boreholes were tested, otherwise
  //    a regional estimate; parameters with no basis need a laboratory test.
  const wq = r.waterQuality || {};
  const mq = wq.measuredNearby;
  const wqRows: Row[] = [];
  const tdsLimit = 1000;
  // A laboratory test of this borehole's water governs everything else.
  const lab = r.calibrationResult?.calibratedWaterQuality;
  if (lab) {
    // "Measured: laboratory test (name, sampled date)": never confusable with a modelled class.
    const labBasis = labSourceLabel(lab);
    const params: [string, string, string, string][] = [
      ['pH', 'pH', '', '6.5-8.5'], ['Salinity (TDS)', 'tds', 'mg/L', 'limit 1,000 mg/L'], ['Fluoride', 'fluoride', 'mg/L', 'WHO limit 1.5 mg/L'],
      ['Nitrate', 'nitrate', 'mg/L', 'WHO limit 50 mg/L'], ['Iron', 'iron', 'mg/L', 'acceptability 0.3 mg/L (taste, staining; no WHO health value)'], ['Arsenic', 'arsenic', 'mg/L', 'WHO limit 0.01 mg/L'],
      ['Bacteria (coliform)', 'coliform', 'CFU/100 mL', 'must be 0'], ['Hardness', 'hardness', 'mg/L CaCO3', ''],
    ];
    for (const [label, key, unit, limit] of params) {
      const x = n(lab[key]);
      wqRows.push([label, x === null ? 'not tested' : `${x}${unit ? ' ' + unit : ''}`, x === null ? 'Not in the laboratory report' : `${labBasis}${limit ? '. ' + limit : ''}`]);
    }
    // Re-review S2: "Yes" only with the full core panel, microbiology included.
    wqRows.push(['Safe to drink', lab.isPotable ? (corePanelMissing(r).length ? `${NOT_ESTABLISHED} (not tested: ${corePanelMissing(r).join(', ')})` : 'Yes, on the parameters tested') : 'Not confirmed', (lab.treatmentRequired ?? []).join('; ') || 'Coliform, fluoride, nitrate, arsenic and TDS must all be tested']);
    sections.push({ title: 'Water quality', rows: wqRows, notes: (wq.regionalWarnings ?? []).map(String) });
  } else {
  // 2026-11-21: a modelled salinity is shown as a screening class only, never
  // as a concentration; the measured nearby median keeps its figure and source.
  const sal = salinityFromWaterQuality(wq);
  // Re-review of f89698e8, BLOCKING 3: the potability status as on the screen.
  wqRows.push(['Potability', waterQualityStatus(r).potability, 'A potability or treatment conclusion needs a laboratory result']);
  if (sal.basis === 'nearby') wqRows.push(['Salinity (TDS)', sal.value, `${sal.source}.${mq.ec ? ` ${mq.ec.over1500} of ${mq.ec.n} above EC 1,500 µS/cm.` : ''} Drinking limit ${tdsLimit} mg/L`]);
  else if (sal.basis === 'modelled') wqRows.push(['Salinity (TDS)', sal.value, `${sal.source}. ${sal.sentence}`]);
  else wqRows.push(['Salinity (TDS)', 'laboratory test needed', 'No salinity estimate for this site']);
  // 2026-11-21: fluoride and nitrate follow the salinity rule. The median of 3+
  // measured boreholes keeps its figure and source; otherwise the site value is
  // a risk class only (no mg/L figure, no threshold attached to it). One or two
  // nearby tests are measurements at those boreholes, too few for a site value:
  // they are reported as such beside the class (audit 2026-11-05: Kisumu).
  const fl = chemFromWaterQuality('fluoride', wq);
  if (fl.basis === 'nearby') wqRows.push(['Fluoride', fl.value, `${fl.source}. ${mq.fluoride.over1_5} of ${mq.fluoride.n} above 1.5 mg/L; highest ${f(mq.fluoride.max, 1)} mg/L. WHO guideline 1.5 mg/L`]);
  else if (fl.basis === 'modelled') {
    const fas = wq.fluorideAreaSurvey;
    const tests = fas?.values?.length
      ? ` Measured at ${fas.values.length} borehole${fas.values.length > 1 ? 's' : ''} in ${fas.name} (${fas.sampled}): ${fas.values.map((v: number) => f(v, 1)).join(' and ')} mg/L; too few for a site value.`
      : mq?.fluoride?.n > 0
        ? ` Measured at only ${mq.fluoride.n} borehole${mq.fluoride.n > 1 ? 's' : ''} within ${mq.radius_km} km (highest ${f(mq.fluoride.max, 1)} mg/L${mq.fluoride.over1_5 ? `; ${mq.fluoride.over1_5} above 1.5 mg/L` : ''}) ${nearbyProvenance(mq)}: too few for a site value.`
        : '';
    wqRows.push(['Fluoride', fl.value, `${fl.source}. ${fl.sentence}${tests}`]);
  } else wqRows.push(['Fluoride', 'laboratory test needed', 'No fluoride estimate for this site']);
  const ni = chemFromWaterQuality('nitrate', wq);
  if (ni.basis === 'nearby') wqRows.push(['Nitrate', ni.value, `${ni.source}. WHO guideline 50 mg/L`]);
  else wqRows.push(['Nitrate', 'laboratory test needed', 'Depends on nearby latrines and farming; not predictable from desktop data, so no regional value is given. A laboratory test of the first water decides']);
  for (const p of ['pH', 'Iron', 'Hardness', 'Arsenic', 'Bacteria (E. coli)']) wqRows.push([p, 'laboratory test needed', 'No measurement near the site']);
  sections.push({ title: 'Water quality', rows: wqRows, notes: (wq.regionalWarnings ?? []).map(String) });
  }

  // 3. Costs and payback (one model). 2026-11-22: only lines with a sourced
  //    rate carry a price, with the source beside it; the rest are "by
  //    quotation", and the total is the total of the sourced lines.
  const cs = costSourcing(eco);
  // 2026-11-26 (management decision C): each line with its price state.
  const costRows: Row[] = cs.lines.map((l): Row => { const t = costLineText(l); return l.kes != null ? [l.item, t.usd, `${t.kes}. ${t.basis}`] : [l.item, t.usd, t.basis]; });
  if (eco.salinityUnpriced) costRows.push(['Desalination (reverse osmosis)', 'not priced', 'Salinity has not been measured at this site; a laboratory test of the first water decides whether treatment is needed and its size']);
  if (eco.fluorideUnpriced) costRows.push(['Defluoridation', 'not priced', 'Fluoride has not been measured at this site; a laboratory test of the first water decides whether treatment is needed and its size']);
  costRows.push([cs.contingencyLabel, usd(cs.sourcedContingency), fmtKES(cs.sourcedContingencyKES)]);
  costRows.push([cs.totalLabel, usd(cs.sourcedTotal), `${fmtKES(cs.sourcedTotalKES)}${cs.quotationItems.length ? `. Not included (${cs.lines.find((l) => l.kes == null)?.priceText ?? ''}): ${cs.quotationItems.join(', ')}` : ''}`]);
  // S36: the pump-cost assumption only beside priced pump/cost figures (field evidence).
  if (r.pumpHeadAssumption && g0.cost) costRows.push(['Water level behind the pump cost', 'assumed, not measured', String(r.pumpHeadAssumption)]);
  const paybackYears = n(eco.paybackMonths) !== null && eco.paybackMonths > 0 ? eco.paybackMonths / 12 : null;
  costRows.push(['Payback if water is sold', eco.paybackWithheld ? 'not given: the site screens as unfavourable' : cs.quotationItems.length ? 'not given until a quotation prices every item' : paybackYears !== null ? `about ${f(paybackYears, 1)} years` : 'does not pay back from water sales', `$${eco.waterTariffPerM3}/m³, ${eco.pumpHoursPerDay} h/day, ${eco.operatingDaysPerYear} days/yr${eco.needsRO ? `; only ${Math.round(eco.roRecovery * 100)}% is product water after reverse osmosis, which costs about $${eco.roOpexPerM3}/m³` : ''}`]);
  const ge = evidenceGate(result);
  // 2026-12-03: drilling is priced per metre of the drilling depth, which is the hydrogeologist's
  // target (B). Without it no line is priced (a per-metre line would state a drilling depth).
  if (!ge.cost) {
    sections.push({ title: 'Costs (typical Kenyan prices, not a quotation)', rows: [
      ['Project cost', COST_NEEDS, `Drilling is priced per metre of the drilling-depth target, which is not yet supplied. ${DRILL_TARGET_NEEDS}`],
      ['Payback if water is sold', 'not given until the project is priced', ''],
    ], notes: ['The drilling contractor quotes after the hydrogeologist sets the drilling depth.'] });
  } else {
  sections.push({ title: 'Costs (typical Kenyan prices, not a quotation)', rows: costRows, notes: [
    'Prices are estimates for planning; the drilling contractor and the hydrogeological survey fix the real cost.',
    ...cs.notes,
    `Priced on the hydrogeologist's drilling-depth target and the yield from the field evidence entered: ${[ge.citations.depth, ge.citations.yield].filter(Boolean).join('; ')}.`,
  ] });
  }

  // 4. Rainfall, recharge and groundwater storage
  const w = r.historicalData?.weather;
  const rs = r.rechargeSummary;
  const climRows: Row[] = [];
  if (n(w?.averageAnnualPrecipitation) !== null) climRows.push(['Rainfall', `${f(w.averageAnnualPrecipitation)} mm/yr`, String(w.source ?? 'Reanalysis')]);
  if (rs?.governing_mm != null) climRows.push(['Groundwater recharge (planning figure)', `${f(rs.governing_mm)} mm/yr`, `${Math.round((rs.fraction ?? 0) * 100)}% of rainfall; estimates range ${f(rs.spread_mm?.[0])}-${f(rs.spread_mm?.[1])} mm/yr`]);
  const g = r.graceData;
  if (g?.isSatelliteGravity !== false && g?.groundwater) {
    const gw = g.groundwater;
    const l12 = last12Months(gw.period);
    climRows.push(['Groundwater storage trend (GRACE)', `${gw.trend_cm_per_year > 0 ? '+' : ''}${f(gw.trend_cm_per_year, 2)} cm/yr (± ${f(gw.trendStdErr_cm_per_year, 2)})`, `${gw.period}; regional (~300 km), not the aquifer under the site`]);
    if (l12) climRows.push(['Groundwater, latest 12 months of record', `${gw.anomalyLast12_cm > 0 ? '+' : ''}${f(gw.anomalyLast12_cm, 1)} cm against the record mean`, l12]);
  }
  if (g?.isSatelliteGravity !== false && g?.totalStorage) {
    climRows.push(['Total water storage trend (GRACE-FO, to date)', `${g.totalStorage.trend_cm_per_year > 0 ? '+' : ''}${f(g.totalStorage.trend_cm_per_year, 2)} cm/yr`, String(g.totalStorage.period)]);
  }
  if (climRows.length) sections.push({ title: 'Rainfall, recharge and groundwater storage', rows: climRows, notes: w?.precipitationNote ? [String(w.precipitationNote)] : [] });

  // 5. Evidence near the site
  const nw = r.nearbyWells;
  const evRows: Row[] = [];
  if (nw?.sampleSize) evRows.push(['Water points on record within ' + f(nw.searchRadius_km) + ' km', f(nw.sampleSize), (nw.dataSources ?? []).slice(0, 4).join('; ')]);
  const ds = nw?.densityAnalysis?.depthStats;
  if (ds && (nw.densityAnalysis.wellsWithDepth ?? 0) >= 3) evRows.push(['Drilled depths nearby (median, quartiles)', `${f(ds.median)} m (${f(ds.p25)}-${f(ds.p75)} m)`, `${nw.densityAnalysis.wellsWithDepth} records with a depth`]);
  const od = nw?.openData;
  if (od?.bgsMaps) evRows.push(['Regional groundwater map (BGS)', `Indicative (continental map class, not a site figure): depth to water ${od.bgsMaps.depthToGroundwater ?? '—'}; yield ${od.bgsMaps.productivity ?? '—'}`, 'MacDonald et al. 2012, 5 km grid. Contains data supplied by permission of the Natural Environment Research Council [2023]']);
  if (od?.measured?.restWaterLevel) evRows.push(['Rest water level nearby (median)', `${f(od.measured.restWaterLevel.median, 1)} m`, `${od.measured.restWaterLevel.n} boreholes, measured`]);
  if (evRows.length) sections.push({ title: 'Evidence near the site', rows: evRows });

  // 2026-11-26 (D1): the pre-report verification status, coverage and grade,
  // the same lines as the screen panel, right after the verdict.
  sections.splice(1, 0, { title: 'Pre-report verification', rows: verificationRows(result).map(([k, v]): Row => [k, v, '']) });

  // 2026-12-03 (Pro upgrade, Phase 1): every finding with one evidence status,
  // the three depths kept apart, and the plain-language guidance.
  sections.push({ title: 'Evidence classification', rows: evidenceRegisterRows(result).map(([t, s, v, b]): Row => [t, `${s}: ${v}`, b]) });
  sections.push({ title: 'Three depths (A regional guidance, B professional target, C actual completion)', rows: threeDepthRows(result).map(([d, o, s, v, b]): Row => [`${d}, ${o}`, `${s}: ${v}`, b]) });
  sections.push({ title: 'What this means for you', rows: customerGuidanceLines(result).map(([h, lines]): Row => [h, lines.join(' '), '']) });

  // 2026-12-03: one evidence status per section (sectionStatus.ts), first note of each section.
  for (const s of sections) s.notes = [sectionStatusText(sectionStatus(s.title, result)), ...(s.notes ?? [])];

  // Guard: no "undefined" or "NaN" reaches a customer document.
  for (const s of sections) {
    for (const row of s.rows) for (let i = 0; i < row.length; i++) if (/\bundefined\b|\bNaN\b/.test(row[i])) row[i] = '—';
    if (s.notes) s.notes = s.notes.filter((x) => x && !/\bundefined\b|\bNaN\b/.test(x));
  }
  return sections;
}
