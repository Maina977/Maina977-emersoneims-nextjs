/**
 * Evidence classification for every AquaScan finding (Pro upgrade, Phase 1, 2026-12-03).
 *
 * Directive §7: each finding carries exactly one of five statuses, with its
 * source, coverage, date, assumptions and uncertainty. Built on the existing
 * gates, never beside them:
 * - evidenceGate.ts decides what field evidence exists (unchanged);
 * - verdict.ts decides the water-quality basis (lab / nearby / modelled / none);
 * - waterQualityStatus.ts decides potability (lab only);
 * - successScore.ts words the uncalibrated score;
 * - engineerConfidenceEngine.ts DataTier labels map through statusFromDataTier.
 * The regional ranges come from regionalGuidance.ts.
 *
 * The same register drives the screen, the screening exports (PDF, Word,
 * Excel, CSV, JSON) and the full exports.
 */
import type { AnalysisResult } from './types';
import { osmWaterPointsLine, osmSourceText, type OsmWaterPointsRecord } from './evidenceCards';
import { reviewCounts } from './reviewerWorkflow';
import { corePanelMissing, NOT_ESTABLISHED } from './waterQualityStatus';
import { evidenceGate } from './evidenceGate';
import { salinityEvidence, chemEvidence, finalVerdict, nearbyStatus } from './verdict';
import { waterQualityStatus } from './waterQualityStatus';
import { screeningIndicator } from './successScore';
import type { DataTier, DataCategory } from './engineerConfidenceEngine';
import { rangeValueText, rangeBasisText, dryText, NOT_A_DRILLING_INSTRUCTION, REGIONAL_MIN_N, REGIONAL_RADII_KM, type RegionalGuidance, type RegionalRange } from './regionalGuidance';

const REGIONAL_MAX_KM = REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1];

export const EVIDENCE_STATUSES = ['Measured', 'Professionally assessed', 'Regional estimate', 'Indicative', 'Unknown'] as const;
export type EvidenceStatus = typeof EVIDENCE_STATUSES[number];

export const EVIDENCE_STATUS_MEANING: Record<EvidenceStatus, string> = {
  Measured: 'Measured at this site or borehole (field test or laboratory), as entered with its source.',
  'Professionally assessed': 'From a documented survey report approved by a verified professional reviewer (the reviewed import arrives in Phase 2; survey results you enter yourself are Indicative).',
  'Regional estimate': 'A range from sourced records of other boreholes near the site, with the number of records, the search radius and the method. Not a figure for this plot.',
  Indicative: 'From regional maps, satellites or models: context only, not a site value.',
  Unknown: 'Not enough evidence to say. The next investigation is named.',
};

export interface EvidenceFinding {
  topic: string;
  /** The finding in words (a value only where the status allows one). */
  finding: string;
  status: EvidenceStatus;
  source: string;
  coverage: string;
  date: string;
  /** Assumptions, uncertainty and limits. */
  assumptions: string;
  /** For depths: A regional guidance, B professional target, C actual completion. */
  slot?: 'A' | 'B' | 'C';
}

/* ─────────────── mapping of the existing labels ─────────────── */

/** engineerConfidenceEngine DataTier + DataCategory → one of the five statuses. */
export function statusFromDataTier(tier: DataTier | string | undefined, category?: DataCategory | string): EvidenceStatus {
  switch (tier) {
    case 'MEASURED':
      if (category === 'field_measurement' || category === 'laboratory') return 'Measured';
      if (category === 'database') return 'Regional estimate';
      return 'Indicative';
    case 'CALIBRATED': case 'INFERRED': return 'Indicative';
    case 'ESTIMATED': return category === 'database' ? 'Regional estimate' : 'Indicative';
    default: return 'Unknown';
  }
}

/** verdict.ts water-quality basis → status. */
export function statusFromChemBasis(basis: 'lab' | 'nearby' | 'modelled' | 'none' | string | undefined): EvidenceStatus {
  return basis === 'lab' ? 'Measured' : basis === 'nearby' ? 'Regional estimate' : basis === 'modelled' ? 'Indicative' : 'Unknown';
}

/* ─────────────── three depths ─────────────── */

export const NOT_YET_SUPPLIED = 'Not yet supplied';

export interface DepthSlot { slot: 'A' | 'B' | 'C'; title: string; status: EvidenceStatus; value: string; basis: string; range?: RegionalRange }
export interface DepthTriple { quantity: 'Depth to water' | 'Drilling depth' | 'Depth to productive formation'; slots: [DepthSlot, DepthSlot, DepthSlot] }

const SLOT_TITLES = { A: 'A. Regional guidance', B: 'B. Professional target', C: 'C. Actual completion' } as const;
const COMPLETION_NEEDED = 'The verified completion record of the drilled borehole (driller\'s log, WRA completion report).';
/** Same text as completionRecord.COMPLETION_STATUS_LABEL (kept here to avoid an import cycle). */
export const COMPLETION_UNVERIFIED = 'Measured, document not verified';

function slotA(r: RegionalRange | undefined, rg: RegionalGuidance | null | undefined): DepthSlot {
  if (!r) return { slot: 'A', title: SLOT_TITLES.A, status: 'Unknown', value: 'Unknown', basis: rg === undefined || rg === null ? 'The regional record check did not run for this result. Run the assessment again.' : 'No regional record check.' };
  return { slot: 'A', title: SLOT_TITLES.A, status: r.status, value: rangeValueText(r), basis: `${r.status === 'Regional estimate' ? `${NOT_A_DRILLING_INSTRUCTION} ` : ''}${rangeBasisText(r)}`, range: r };
}

const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function threeDepths(result: AnalysisResult | null | undefined): DepthTriple[] {
  const rg = (result as any)?.regionalGuidance as RegionalGuidance | null | undefined;
  const fd = result?.fieldData;
  const g = evidenceGate(result);
  const pt = fd?.pumpTest, sd = fd?.stepDrawdownTest, ert = fd?.ertSurvey, seis = (fd as any)?.seismicSurvey;
  const swl = n(pt?.staticWaterLevelM) ?? n(sd?.staticWaterLevel_m);
  const swlSource = n(pt?.staticWaterLevelM) != null ? 'pumping test' : 'step-drawdown test';
  const notYet = (slot: 'B' | 'C', needs: string): DepthSlot => ({ slot, title: SLOT_TITLES[slot], status: 'Unknown', value: NOT_YET_SUPPLIED, basis: `Needs: ${needs}` });

  // Phase 2 (2026-12-03): the completion record entered by the customer gives slot C,
  // Measured, with "document not verified" until a verification workflow checks it.
  const cr = fd?.completionRecord;
  // Review finding 2: a customer-side "verified" flag never counts until the reviewer workflow exists.
  const crSrc = cr ? `Completion record${cr.referenceNo ? ` ${cr.referenceNo}` : ''} as entered (${reviewCounts(cr.documentVerified) ? 'document verified' : COMPLETION_UNVERIFIED})` : '';
  const crDepth = n(cr?.totalDepthM), crRwl = n(cr?.restWaterLevelM);
  const crStrikes = Array.isArray(cr?.waterStrikesM) ? cr!.waterStrikesM!.filter((x) => n(x) !== null && x > 0) : [];
  const waterC: DepthSlot = swl != null && (pt || sd)
    ? { slot: 'C', title: SLOT_TITLES.C, status: 'Measured', value: `${Math.round(swl * 10) / 10} m (static water level)`, basis: `Measured in the ${swlSource} entered${g.citations.yield ? `: ${g.citations.yield}` : ''}. The verified completion record of the borehole confirms it.` }
    : crRwl != null
      ? { slot: 'C', title: SLOT_TITLES.C, status: 'Measured', value: `${Math.round(crRwl * 10) / 10} m (rest water level on completion)`, basis: `${crSrc}. The level changes with the seasons.` }
      : notYet('C', `the static water level measured in the drilled borehole (pumping test or completion record). ${COMPLETION_NEEDED}`);
  const drillC: DepthSlot = crDepth != null && crDepth > 0
    ? { slot: 'C', title: SLOT_TITLES.C, status: 'Measured', value: `${Math.round(crDepth * 10) / 10} m (drilled)`, basis: `${crSrc}.` }
    : notYet('C', COMPLETION_NEEDED);
  const formationC: DepthSlot = crStrikes.length
    ? { slot: 'C', title: SLOT_TITLES.C, status: 'Measured', value: `${crStrikes.map((x) => `${Math.round(x * 10) / 10} m`).join(', ')} (water strikes)`, basis: `${crSrc}: water strikes logged while drilling.` }
    : notYet('C', `the water strikes logged while drilling. ${COMPLETION_NEEDED}`);

  // Management decision 2026-12-03: a geophysical depth entered by the user is evidence of the
  // productive formation, Indicative. "Professionally assessed" needs a documented survey report
  // approved by a verified reviewer (Phase 2 import).
  const formationB: DepthSlot = g.depth && g.citations.depth
    ? { slot: 'B', title: SLOT_TITLES.B, status: 'Indicative', value: ert?.aquiferDepthM ? `${Math.round(ert.aquiferDepthM)}${n(ert.aquiferThicknessM) ? `-${Math.round(ert.aquiferDepthM + Number(ert.aquiferThicknessM))}` : ''} m (interpreted aquifer)` : seis?.fractureZoneDepthM ? `${Math.round(seis.fractureZoneDepthM)} m (fracture zone)` : 'as cited', basis: `Geophysical survey as entered (not a reviewed professional assessment; not a drilling depth): ${g.citations.depth}` }
    : notYet('B', 'a geophysical survey (VES/ERT) at the drilling point, interpreted by a qualified hydrogeologist.');
  const t = fd?.professionalDrillingTarget;
  // Phase 2 part 2 (management Option A, 2026-12-03): a target from a customer-supplied survey
  // report fills slot B as "Reported drilling target — verification pending", Professionally
  // assessed with the document unverified. It does not open the drilling-depth or cost gates
  // (evidenceGate still needs reviewVerified, which only a reviewer workflow can set).
  const tDepth = n(t?.drillingDepthM);
  const tInterval = n(t?.fromM) != null && n(t?.toM) != null ? `${Math.round(t!.fromM!)}-${Math.round(t!.toM!)} m` : tDepth != null ? `${Math.round(tDepth)} m` : '';
  const drillB: DepthSlot = g.drillTarget && t
    ? { slot: 'B', title: SLOT_TITLES.B, status: 'Professionally assessed', value: `${Math.round(t.drillingDepthM)} m (drilling-depth target)`, basis: `${t.source}, ${t.date}, report ${t.reportReference}; approved by a verified reviewer` }
    : t && tDepth != null && tDepth > 0 && t.reviewVerified !== true
      // Re-review B1: unverified, so Indicative ("Professionally assessed" needs a verified reviewer).
      ? { slot: 'B', title: SLOT_TITLES.B, status: 'Indicative', value: `${tInterval} (Reported drilling target — verification pending)`, basis: `Indicative (document unverified): survey report supplied by the customer, ${t.hydrogeologist || t.source}${t.registrationNo ? ` (registration ${t.registrationNo}, as typed, not checked)` : ''}${t.company ? `, ${t.company}` : ''}, ${t.date || 'date not entered'}, report ${t.reportReference}. UNVERIFIED until checked against the original. Not a guaranteed depth.` }
    : notYet('B', `the hydrogeologist's recommended drilling depth from a documented, reviewed survey report.${g.depth ? ' The survey entered gives the depth to the productive formation, which is not the drilling depth.' : ''}`);

  return [
    { quantity: 'Depth to water', slots: [slotA(rg?.depthToWater, rg), notYet('B', 'the hydrogeologist\'s survey report (expected water level at the chosen point).'), waterC] },
    { quantity: 'Drilling depth', slots: [slotA(rg?.drillingDepth, rg), drillB, drillC] },
    { quantity: 'Depth to productive formation', slots: [slotA(rg?.productiveFormation, rg), formationB, formationC] },
  ];
}

/* ─────────────── the register ─────────────── */

/** A regional range as a finding: source, coverage, dates, method and limits from the range itself. */
function regionalFinding(topic: string, x: RegionalRange): EvidenceFinding {
  const est = x.status === 'Regional estimate';
  return {
    topic, finding: rangeValueText(x), status: x.status, slot: 'A',
    source: x.sources.join('; ') || 'No relevant records',
    coverage: est ? `${x.n} records within ${x.radiusKm} km of the site` : `${x.nWithinMaxRadius} relevant records within ${REGIONAL_MAX_KM} km (minimum ${REGIONAL_MIN_N})`,
    date: x.recordDates,
    assumptions: [
      ...(est ? [NOT_A_DRILLING_INSTRUCTION] : []),
      `Method: ${x.method}`,
      ...(est && x.min != null ? [`Full spread of the records: ${rangeValueText({ ...x, p25: x.min, p75: x.max }).split(' (')[0]}`] : []),
      ...(x.dryOrFailed ? [`${x.dryOrFailed} of the records are recorded dry or failed (0 m³/h)`] : []),
      ...x.excluded, ...x.limitations,
      ...(x.nextInvestigation ? [`Next: ${x.nextInvestigation}`] : []),
    ].join('. ').replace(/\.\./g, '.'),
  };
}

const REGIONAL_NOT_RUN ='The regional record check did not run for this result (for example a report saved before 2026-12-03). Run the assessment again.';

export function evidenceRegister(result: AnalysisResult | null | undefined): EvidenceFinding[] {
  const r: any = result ?? {};
  const rg = r.regionalGuidance as RegionalGuidance | null | undefined;
  const g = evidenceGate(result);
  const fd = r.fieldData ?? {};
  const out: EvidenceFinding[] = [];

  // 1. Groundwater availability.
  if (rg) {
    out.push({
      topic: 'Groundwater availability', finding: rg.availability.statement,
      status: rg.availability.status,
      source: rg.outcomes ? rg.drillingDepth.sources.concat(rg.yield.sources).filter((s, i, a) => a.indexOf(s) === i).join('; ') : 'Shipped borehole records (UNESCO IHP-WINS extracts)',
      coverage: [
        rg.outcomes ? `${rg.outcomes.n} completion records within ${rg.outcomes.radiusKm} km` : `Searched up to ${REGIONAL_MAX_KM} km; ${rg.drillingDepth.nWithinMaxRadius} drilled-depth and ${rg.yield.nWithinMaxRadius} yield records found`,
        ...(rg.unavailableSources.length ? [`not checked (could not be loaded): ${rg.unavailableSources.join('; ')}`] : []),
      ].join('; '),
      date: rg.drillingDepth.recordDates,
      assumptions: `Nearby records show what drilling found there; geology can change within metres. Next: ${rg.availability.nextInvestigation}`,
    });
  } else {
    out.push({ topic: 'Groundwater availability', finding: 'Groundwater availability undetermined', status: 'Unknown', source: '—', coverage: '—', date: '—', assumptions: `${REGIONAL_NOT_RUN} Next: a hydrogeological survey with geophysics (VES/ERT) at the plot.` });
  }

  // 2-4. The three depths, each slot that has something to say.
  for (const t of threeDepths(result)) {
    for (const s of t.slots) {
      if (s.slot !== 'A' && s.value === NOT_YET_SUPPLIED) continue;
      if (s.slot === 'A') {
        out.push(s.range ? regionalFinding(`${t.quantity} (${s.title})`, s.range) : { topic: `${t.quantity} (${s.title})`, finding: 'Unknown', status: 'Unknown', slot: 'A', source: '—', coverage: '—', date: '—', assumptions: s.basis });
        continue;
      }
      out.push({ topic: `${t.quantity} (${s.title})`, finding: s.value, status: s.status, slot: s.slot, source: s.basis, coverage: 'This site', date: 'As entered',
        assumptions: 'As entered by the user; not checked against the original report by EmersonEIMS' });
    }
  }

  // 5. Yield.
  if (fd.pumpTest || fd.stepDrawdownTest?.steps?.length) {
    out.push({ topic: 'Yield (pumping test at this borehole)', finding: g.citations.yield ?? 'pumping test entered', status: 'Measured', source: g.citations.yield ?? 'Pumping test entered', coverage: 'This borehole', date: String(fd.pumpTest?.testDate ?? fd.stepDrawdownTest?.testDate ?? 'as entered'), assumptions: fd.pumpTest ? 'The tested rate for the test duration; a sustainable rate needs a hydrogeologist\'s review of the full test and season.' : 'Step rates only; a constant-rate test confirms the sustainable yield.' });
  }
  if (rg) {
    out.push(regionalFinding('Yield (A. Regional guidance)', rg.yield));
  } else if (!(fd.pumpTest || fd.stepDrawdownTest?.steps?.length)) {
    out.push({ topic: 'Yield', finding: 'Unknown', status: 'Unknown', source: '—', coverage: '—', date: '—', assumptions: `${REGIONAL_NOT_RUN} Only a pumping test gives the yield at the plot.` });
  }

  // 5b. OpenStreetMap water points (2026-12-03): a failed lookup is "not checked", never "none";
  // an empty answer is not evidence about groundwater.
  {
    const osm = r.osmWaterPoints as OsmWaterPointsRecord | undefined;
    out.push({ topic: 'OpenStreetMap water points', finding: osmWaterPointsLine(osm), status: osm?.status === 'found' ? 'Indicative' : 'Unknown',
      source: osmSourceText(osm), coverage: osm && osm.status !== 'unavailable' ? `Within ${osm.radiusKm} km of the site` : 'Not checked', date: 'This run',
      assumptions: 'Volunteer-mapped points: most Kenyan boreholes are not mapped, and tagged depths or yields are not measurements. Neither a mapped point nor its absence says whether there is groundwater at this site.' });
  }

  // 6. BGS map classes: continental context.
  if (rg?.bgs) {
    const b = rg.bgs;
    out.push({ topic: 'Regional groundwater map (BGS)', finding: `Depth to groundwater class ${b.depthToGroundwater ?? '—'}; aquifer productivity class ${b.productivity ?? '—'}; storage ${b.storage ?? '—'}`, status: 'Indicative',
      source: 'BGS / MacDonald et al. (2012), Quantitative maps of groundwater resources in Africa (Open Government Licence)', coverage: `5 km grid cell${b.cellOffset_km ? ` (nearest mapped cell, ${b.cellOffset_km} km away)` : ' containing the site'}`,
      date: 'Productivity and storage 2012; depth to groundwater V2 2023', assumptions: 'Continental-scale classes from geology and expert interpretation: context for the area, not a measurement or a figure for this plot.' });
  }

  // 7. Water quality: the existing basis decides the status.
  const sal = salinityEvidence(result as AnalysisResult);
  // 2026-12-05 (release check rc-0d2a908f): a nearby median is a regional statistic; its n, radius
  // and source go in the finding itself, on every surface. Below the regional minimum it is
  // Indicative, not a Regional estimate (management 2026-12-05).
  const nearbyFinding = (value: string, source: string) => `${value} (${source.replace(/^Measured: /, '')})`;
  out.push({ topic: 'Salinity (TDS)', finding: sal.basis === 'nearby' ? nearbyFinding(sal.value, sal.source) : sal.value, status: sal.basis === 'nearby' ? nearbyStatus(sal.nearbyN ?? 0) : statusFromChemBasis(sal.basis), source: sal.source, coverage: sal.basis === 'lab' ? 'This borehole' : sal.basis === 'nearby' ? 'Boreholes within 25 km' : sal.basis === 'modelled' ? 'Regional model' : '—', date: sal.basis === 'lab' ? 'As entered' : '—', assumptions: sal.sentence });
  for (const p of ['fluoride', 'nitrate'] as const) {
    const c = chemEvidence(result as AnalysisResult, p);
    out.push({ topic: c.name, finding: c.basis === 'nearby' ? nearbyFinding(c.value, c.source) : c.value, status: c.basis === 'nearby' ? nearbyStatus(c.nearbyN ?? 0) : statusFromChemBasis(c.basis), source: c.source, coverage: c.basis === 'lab' ? 'This borehole' : c.basis === 'nearby' ? 'Boreholes within 25 km' : c.basis === 'modelled' ? 'Regional model' : '—', date: c.basis === 'lab' ? 'As entered' : '—', assumptions: c.sentence });
  }
  const wqs = waterQualityStatus(result);
  // Review finding 5 (2026-12-03): a passing result is a finding only with the full core panel,
  // microbiology included; a laboratory failure (treatment required) is a measured finding.
  const missing = corePanelMissing(result);
  const failed = wqs.known && wqs.treatment === 'YES';
  const established = wqs.known && (failed || missing.length === 0);
  out.push({ topic: 'Drinking-water suitability', finding: established ? wqs.potability : NOT_ESTABLISHED, status: established ? 'Measured' : 'Unknown',
    source: wqs.known ? 'Laboratory result entered' : '—', coverage: wqs.known ? 'The parameters the laboratory tested' : '—', date: wqs.known ? String(fd.labWaterAnalysis?.sampleDate ?? 'as entered') : '—',
    assumptions: established
      ? 'Only the parameters tested; untested parameters are not certified. WHO-based guidance, not certification against Kenyan standards.'
      : wqs.known ? `Not tested: ${missing.join(', ')}. The core panel (chemistry and microbiology) is needed before suitability can be stated.` : 'Needs an accredited laboratory analysis of a sample from the borehole (chemistry and bacteria).' });

  // 8. The uncalibrated screening score.
  if (n(r.probability) !== null) {
    out.push({ topic: 'Screening indicator', finding: screeningIndicator(r.probability), status: 'Indicative', source: 'AquaScan desktop model (public terrain, climate, soil, geology and satellite data)', coverage: 'This site, desktop data only', date: 'This run', assumptions: 'Not calibrated against drilled outcomes; not a probability of success.' });
  }
  // 9. Recharge and satellite storage: regional models.
  if (n(r.rechargeSummary?.governing_mm) !== null) {
    out.push({ topic: 'Groundwater recharge (planning figure)', finding: `${Math.round(r.rechargeSummary.governing_mm)} mm/yr`, status: 'Indicative', source: 'Recharge models on public rainfall and soil data', coverage: 'Regional', date: 'This run', assumptions: 'Model estimate; recharge methods disagree widely.' });
  }
  if (r.graceData?.groundwater && r.graceData?.isSatelliteGravity !== false) {
    out.push({ topic: 'Groundwater storage trend (GRACE)', finding: `${r.graceData.groundwater.trend_cm_per_year > 0 ? '+' : ''}${Number(r.graceData.groundwater.trend_cm_per_year).toFixed(2)} cm/yr`, status: 'Indicative', source: 'GRACE / GRACE-FO satellite gravity', coverage: 'About 300 km: a region, not the aquifer under the site', date: String(r.graceData.groundwater.period ?? '—'), assumptions: 'Regional storage change; says nothing about a single borehole.' });
  }
  return out;
}

/** Register rows [topic, status, finding, source; coverage; date; assumptions] for tables. */
export function evidenceRegisterRows(result: AnalysisResult | null | undefined): [string, string, string, string][] {
  return evidenceRegister(result).map((f) => [f.topic, f.status, f.finding, [`Source: ${f.source}`, `Coverage: ${f.coverage}`, `Date: ${f.date}`, f.assumptions].join('. ').replace(/\.\./g, '.')]);
}

/** The three depths as rows [depth, slot, status, value, basis]. */
export function threeDepthRows(result: AnalysisResult | null | undefined): [string, string, string, string, string][] {
  return threeDepths(result).flatMap((t) => t.slots.map((s): [string, string, string, string, string] => [t.quantity, s.title, s.status, s.value, s.basis]));
}

/* ─────────────── what this means for you ─────────────── */

export const SURVEY_BOOKING_URL = '/booking?type=site-survey';
export const QUOTATION_URL = '/contact?type=quote';
export const WHATSAPP_NUMBER = '254768860665';

export interface CustomerGuidance {
  found: string[];
  evidence: string[];
  unknown: string[];
  tryAnotherLocation: string;
  nextSteps: string[];
  request: string;
  links: { label: string; href: string }[];
}

/** WhatsApp link with the coordinates only: no modelled depth, yield or cost travels in the message. */
export function whatsappSurveyLink(lat: number | undefined, lon: number | undefined): string {
  const where = Number.isFinite(lat) && Number.isFinite(lon) ? ` for ${(lat as number).toFixed(4)}, ${(lon as number).toFixed(4)}` : '';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi EmersonEIMS, I ran an AquaScan assessment${where}. I would like to request a hydrogeological survey or a quotation.`)}`;
}

export function customerGuidance(result: AnalysisResult | null | undefined): CustomerGuidance {
  const r: any = result ?? {};
  const rg = r.regionalGuidance as RegionalGuidance | null | undefined;
  const reg = evidenceRegister(result);
  const g = evidenceGate(result);
  const found: string[] = [];
  if (rg) {
    found.push(rg.availability.status === 'Unknown' ? `${rg.availability.statement}` : rg.availability.statement);
    for (const x of [rg.depthToWater, rg.drillingDepth, rg.yield]) {
      // 2026-12-05 (release check rc-0d2a908f): the "Regional estimate" label, n and source in the same sentence as the figures.
      if (x.status === 'Regional estimate') found.push(`${x.label}: Regional estimate from ${x.n} records of other boreholes within ${x.radiusKm} km (source: ${x.sources.join('; ') || 'shipped borehole records'}): they mostly fall between ${rangeValueText(x).split(' (')[0]}${x.quantity === 'yield' && x.dryOrFailed != null ? ` (${dryText(x.dryOrFailed, x.n)}, counted at 0 m³/h)` : ''}. This is the area, not your plot.`);
    }
    if (rg.bgs?.productivity) found.push(`The continental groundwater map (BGS) puts this area in the "${rg.bgs.productivity}" aquifer productivity class: background only.`);
  } else {
    found.push('Groundwater availability undetermined: the regional record check did not run for this result.');
  }
  if (g.citations.depth) found.push(`Your geophysical survey: ${g.citations.depth}.`);
  if (g.citations.yield) found.push(`Your pumping test: ${g.citations.yield}.`);

  const counts = new Map<EvidenceStatus, number>();
  for (const f of reg) counts.set(f.status, (counts.get(f.status) ?? 0) + 1);
  const evidence = EVIDENCE_STATUSES.filter((s) => counts.get(s)).map((s) => `${s}: ${counts.get(s)} finding${counts.get(s) === 1 ? '' : 's'}. ${EVIDENCE_STATUS_MEANING[s]}`);

  const unknown = reg.filter((f) => f.status === 'Unknown').map((f) => (f.finding === 'Unknown' ? `${f.topic}: not known yet` : f.finding.startsWith(f.topic) ? f.finding : `${f.topic}: ${f.finding}`));
  // Review finding 6: a survey gives the productive formation, not the drilling depth.
  if (!g.drillTarget) unknown.push('The depth to drill at your plot: set by a hydrogeologist after a geophysical survey.');
  if (!g.yield) unknown.push('How much water a borehole at your plot will give: known only after drilling and a pumping test.');

  const o = rg?.outcomes;
  const failShare = o && o.successOrModerate + o.failed > 0 ? o.failed / (o.successOrModerate + o.failed) : null;
  // The desktop verdict (verdict.ts) already says when to survey other sites; the same answer here.
  const verdictSaysMove = (() => { try { return /ALTERNATIVE/i.test(finalVerdict(result as AnalysisResult).verdict); } catch { return false; } })();
  const tryAnotherLocation = failShare !== null && failShare >= 0.3
    ? `Consider comparing another location: ${o!.failed} of ${o!.successOrModerate + o!.failed} nearby boreholes with a recorded outcome are recorded failed or dry. A survey can compare candidate points before you pay for drilling.`
    : verdictSaysMove
      ? 'Yes, consider it: the desktop screen is unfavourable here (an uncalibrated indicator, not a measurement). Have the survey look at other points on the property or nearby before drilling.'
    : rg?.availability.status === 'Unknown'
      ? 'The records cannot tell one location from another here. A geophysical survey that covers your candidate locations is the way to choose between them.'
      : 'Nothing in the records points to moving. The survey decides the exact drilling point; you can still add other locations to compare.';

  const nextSteps = [
    ...(rg ? [rg.availability.nextInvestigation] : ['Commission a hydrogeological survey with geophysics (VES/ERT) at the plot.']),
    'Apply to the Water Resources Authority (WRA) for authorisation before drilling; the survey report is part of the application.',
    'After drilling: keep the driller\'s completion record, test-pump the borehole, and have an accredited laboratory test a water sample. Enter the results here to update this assessment.',
  ];
  return {
    found, evidence, unknown, tryAnotherLocation, nextSteps,
    request: 'EmersonEIMS can carry out the hydrogeological survey and quote for drilling. Book a site survey, request a quotation, or message an engineer on WhatsApp.',
    links: [
      { label: 'Book a site survey', href: SURVEY_BOOKING_URL },
      { label: 'Request a quotation', href: QUOTATION_URL },
      { label: 'WhatsApp an engineer', href: whatsappSurveyLink(r.site?.latitude, r.site?.longitude) },
    ],
  };
}

/** "What this means for you" as plain lines, for the reports. */
export function customerGuidanceLines(result: AnalysisResult | null | undefined): [string, string[]][] {
  const c = customerGuidance(result);
  return [
    ['What we found', c.found],
    ['The evidence behind it', c.evidence],
    ['What is still unknown', c.unknown],
    ['Should you try another location?', [c.tryAnotherLocation]],
    ['Next tests and documents', c.nextSteps],
    ['Request an EmersonEIMS survey or quotation', [c.request, ...c.links.filter((l) => l.href.startsWith('/')).map((l) => `${l.label}: https://www.emersoneims.com${l.href}`), 'WhatsApp: +254 768 860 665']],
  ];
}
