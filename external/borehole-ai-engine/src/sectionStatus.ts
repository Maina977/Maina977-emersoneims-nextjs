/**
 * One evidence status per section (Pro upgrade, Phase 1, 2026-12-03): every technical tab on
 * the screen and every section of the full and screening reports carries one of the five
 * statuses where the whole section shares one basis. Sections that combine findings of several
 * statuses are "mixed" and point to the evidence classification, where each finding is
 * classified on its own (evidenceRegister.ts).
 *
 * The status follows the evidence actually present: a pumping-test section is Measured only
 * when a test was entered, a cost section is Unknown until the drilling-depth target exists,
 * the water-quality sections follow the laboratory / nearby / modelled basis.
 */
import type { AnalysisResult } from './types';
import { evidenceGate } from './evidenceGate';
import { salinityEvidence } from './verdict';
import { statusFromChemBasis, type EvidenceStatus } from './evidenceRegister';

export interface SectionStatus { status: EvidenceStatus | 'Mixed'; basis: string }

const MIXED: SectionStatus = { status: 'Mixed', basis: 'Several findings with different evidence; each is classified in the Evidence classification.' };
const MODEL = (what: string): SectionStatus => ({ status: 'Indicative', basis: `${what}: context, not a site measurement.` });

function pumpStatus(r: any): SectionStatus {
  const fd = r?.fieldData ?? {};
  return fd.pumpTest || fd.stepDrawdownTest?.steps?.length || r?.pumpTestTimeSeries?.rows?.length
    ? { status: 'Measured', basis: 'Pumping-test readings as entered with their source; interpretation methods state their assumptions.' }
    : { status: 'Unknown', basis: 'No pumping test entered: the yield is known only after test-pumping a drilled borehole.' };
}
function costStatus(r: any): SectionStatus {
  return evidenceGate(r).cost
    ? { status: 'Indicative', basis: 'Typical sourced Kenyan rates on the hydrogeologist\'s drilling-depth target: planning prices, not a quotation.' }
    : { status: 'Unknown', basis: 'Drilling is priced per metre of the drilling-depth target, which is not yet supplied: quotation after survey.' };
}
function waterStatus(r: any): SectionStatus {
  const s = statusFromChemBasis(salinityEvidence(r as AnalysisResult).basis);
  const basis = s === 'Measured' ? 'Laboratory result as entered (WHO-based guidance, not certification against Kenyan standards).'
    : s === 'Regional estimate' ? 'Measurements at boreholes within 25 km; the plot needs its own laboratory test.'
    : s === 'Indicative' ? 'Regional screening classes from models; the plot needs a laboratory test.'
    : 'Not measured: needs a laboratory test of a water sample.';
  return { status: s, basis };
}
function recordsStatus(r: any): SectionStatus {
  const rg = r?.regionalGuidance;
  const n = Number(r?.nearbyWells?.sampleSize) || 0;
  if (rg && (rg.drillingDepth?.status === 'Regional estimate' || rg.yield?.status === 'Regional estimate')) return { status: 'Regional estimate', basis: 'Sourced records of other boreholes near the site, with their number and distance; not figures for this plot.' };
  return n > 0
    ? { status: 'Regional estimate', basis: `${n} mapped or recorded water points near the site, listed with their source and distance; too few or too sparse for a range.` }
    : { status: 'Unknown', basis: 'No relevant borehole records near the site.' };
}
function surveyStatus(r: any): SectionStatus {
  return evidenceGate(r).depth
    ? { status: 'Indicative', basis: 'Geophysical survey as entered (not a reviewed professional assessment): evidence of the productive formation, not a drilling depth.' }
    : { status: 'Unknown', basis: 'No geophysical survey entered: needs VES/ERT at the drilling point.' };
}

/** Ordered rules: the first matching title decides. */
const RULES: [RegExp, (r: any) => SectionStatus][] = [
  [/evidence classification|three depths|what this means|executive summary|recommendations|next steps|^verdict|investment at a glance|field evidence/i, () => MIXED],
  [/pump(ing)? test|step.?drawdown|aquifer test/i, pumpStatus],
  [/cost|roi\b|payback|sensitivity|financial|lifecycle|budget|price|investment|solar|scenario|depth options/i, costStatus],
  [/water quality|hydrochem|chemistry|salinity|fluoride|potab/i, waterStatus],
  [/regional learning|regional model/i, () => MODEL('Regional statistical model')],
  [/borehole intelligence|nearby|borehole records|evidence near the site|records/i, recordsStatus],
  [/ert\b|resistivity|geophysic|ves\b/i, surveyStatus],
  [/pre-report verification|verification/i, () => ({ status: 'Indicative', basis: 'Automatic consistency and source checks of this run; not a field verification.' })],
  [/rain|climate|weather|precipitation|drought|recharge|grace|storage|soil moisture|water budget|real-time water|gldas/i, () => MODEL('Reanalysis, satellite and recharge models on public data')],
  [/soil/i, () => MODEL('ISRIC SoilGrids and soil models')],
  [/satellite|remote sensing|vegetation|dem\b|topograph|lineament|fracture|insar/i, () => MODEL('Satellite and elevation data with models')],
  [/subsurface|geolog|aquifer|lithology|stratigraph|rock/i, () => MODEL('Geological maps and models (no drilling log)')],
  [/location|geolocation|site identity|coordinates/i, () => ({ status: 'Indicative', basis: 'Coordinates as entered or geocoded; confirm on the ground.' })],
  [/risk|decision|confidence|bayesian|ensemble|calibration|cross-validation|prediction|success|micro-siting|screening map|drill map|data quality|credibility|source agreement|probability|score/i, () => MODEL('AquaScan desktop models (uncalibrated)')],
  [/environment|permit|abstraction|standard|regulat|wra|compliance/i, () => ({ status: 'Indicative', basis: 'General regulatory guidance; official requirements and fees must be checked with the authority.' })],
  [/drilling plan|strategy|well design|drill/i, () => ({ status: 'Unknown', basis: 'Depth-dependent design follows the hydrogeologist\'s drilling-depth target (not yet supplied).' })],
  [/beneficiar|institution|o&m|sustainab/i, () => MODEL('Planning guidance from regional statistics')],
  [/method|how it works|data sources|provenance|appendix|glossary|references|assumption/i, () => ({ status: 'Mixed', basis: 'Describes the methods and sources; each data item keeps its own tier (MEASURED maps to Measured, database records to Regional estimate, models to Indicative, defaults to Unknown).' })],
];

/** The status of a report section or tab, from its title. */
export function sectionStatus(title: string, result: AnalysisResult | null | undefined): SectionStatus {
  for (const [re, f] of RULES) if (re.test(title)) return f(result ?? {});
  return MODEL('Desktop data and models');
}

export function sectionStatusText(s: SectionStatus): string {
  return s.status === 'Mixed' ? `Evidence status: mixed. ${s.basis}` : `Evidence status: ${s.status}. ${s.basis}`;
}

/** Screen tab ids → the title the rules read (tab ids are short). */
const TAB_TITLES: Record<string, string> = {
  overview: 'executive summary', 'borehole-records': 'nearby borehole records', climate: 'climate', water: 'water quality', costs: 'cost', solar: 'solar cost',
  roi: 'payback', strategy: 'drilling plan', scenarios: 'depth options', risk: 'risk', 'data-provenance': 'data sources', methodology: 'how it works', report: 'report',
  verification: 'verification', geolocation: 'location', 'remote-sensing': 'remote sensing', 'satellite-rs': 'satellite', 'gldas-groundwater': 'gldas',
  'realtime-water': 'real-time water', 'subsurface-3d': 'subsurface', 'survey-plan': 'geophysics survey plan', 'hybrid-geophysics': 'geophysics', 'advanced-geophysics': 'geophysics',
  'aquifer-sim': 'aquifer', historical: 'weather', subsurface: 'subsurface', geological: 'geology', 'rock-sites': 'rock', topographic: 'topographic', probability: 'success score',
  'risk-decision': 'risk decision', 'confidence-quality': 'confidence', 'geophysics-fusion': 'geophysics', 'fracture-ai': 'fracture', 'aquifer-type': 'aquifer',
  'recharge-model': 'recharge', 'drill-map': 'screening map', 'micro-siting': 'micro-siting', 'calibration-loop': 'calibration', 'borehole-intelligence': 'borehole intelligence',
  'pump-test': 'pump test', lithology: 'lithology', 'ert-interpretation': 'ert', 'source-agreement': 'source agreement', 'drought-analysis': 'drought', hydrochemistry: 'hydrochemistry',
  'data-quality': 'data quality', 'drilling-prediction': 'prediction', 'regional-model': 'regional model', 'site-identity': 'site identity', 'drill-decision': 'decision',
  'risk-register': 'risk', 'pump-protocol': 'pump test protocol', 'prediction-table': 'prediction', 'confidence-breakdown': 'confidence', 'well-design': 'well design',
};

/** Tabs that hold no finding (controls only). */
export const TABS_WITHOUT_FINDINGS = new Set(['report']);

export function tabStatus(tab: string, result: AnalysisResult | null | undefined): SectionStatus | null {
  if (TABS_WITHOUT_FINDINGS.has(tab)) return null;
  // The protocol tab is a plan for a test, not a test result.
  if (tab === 'pump-protocol') return { status: 'Indicative', basis: 'A recommended test procedure, not a result.' };
  return sectionStatus(TAB_TITLES[tab] ?? tab.replace(/-/g, ' '), result);
}
