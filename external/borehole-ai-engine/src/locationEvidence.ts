/**
 * Groundwater evidence for each candidate location, and the side-by-side comparison of
 * locations (Pro upgrade, Phase 2, 2026-12-03; directive section 6, steps 6 and 7).
 *
 * - Each location's evidence is looked up for THAT location's own coordinates (Phase 1
 *   regional guidance, from the shipped record files on this site's own server: the
 *   coordinates never leave the browser). It is stored on the location with the
 *   coordinates it was computed for; if the coordinates change, it is stale and not used.
 * - Photo observations come only from that location's photos and checklist (siteProperty.assess).
 * - Nothing here says or ranks whether a location "has water". The observable ranking stays
 *   siteConstraints.compareLocations (access and hazards only); the groundwater evidence is
 *   shown beside it, with its status, and never re-orders it.
 * - Flags: which locations need investigation before they are chosen, and why.
 */
import { regionalGuidanceFor, rangeValueText, REGIONAL_GUIDANCE_VERSION, NOT_A_DRILLING_INSTRUCTION, type RegionalGuidance } from './regionalGuidance';
import { distanceM } from './sitePhotoChecks';
import type { LocationAssessment } from './siteConstraints';

export interface LocationEvidence {
  for: { latitude: number; longitude: number };
  at: string;
  version: string;
  /** false: the record check could not run (files not loaded); nothing is assumed. */
  checked: boolean;
  availabilityStatus: 'Regional estimate' | 'Unknown';
  availability: string;
  nextInvestigation: string;
  ranges: { label: string; status: 'Regional estimate' | 'Unknown'; value: string; radiusKm: number | null }[];
  /** Largest search radius used by any range (km): locations closer than this share records. */
  radiusKm: number | null;
  outcomes: { radiusKm: number; n: number; successOrModerate: number; failed: number; notRecorded: number } | null;
  bgs: string | null;
  unavailableSources: string[];
}

export const EVIDENCE_NOT_FROM_PHOTOS = 'Groundwater evidence comes from records of other boreholes near this location\'s coordinates, never from the photos.';
export const NOT_A_WATER_RANKING = 'No location is ranked by groundwater. Records of other boreholes describe the area, not the ground under any one location; only a hydrogeological survey with geophysics, then drilling and a pumping test, can show water at a location.';

export function summariseGuidance(g: RegionalGuidance | null, pos: { latitude: number; longitude: number }, at: Date): LocationEvidence {
  if (!g) {
    return {
      for: pos, at: at.toISOString(), version: REGIONAL_GUIDANCE_VERSION, checked: false, availabilityStatus: 'Unknown',
      availability: 'Groundwater availability undetermined: the borehole-record check could not run (the record files could not be loaded). Nothing is assumed about this location; try again later.',
      nextInvestigation: 'Commission a hydrogeological survey with geophysics (VES/ERT) at this location.',
      ranges: [], radiusKm: null, outcomes: null, bgs: null, unavailableSources: ['borehole record files'],
    };
  }
  const rs = [g.depthToWater, g.drillingDepth, g.productiveFormation, g.yield];
  const radii = rs.map((r) => r.radiusKm).filter((r): r is number => r !== null);
  return {
    for: pos, at: at.toISOString(), version: g.version, checked: true,
    availabilityStatus: g.availability.status, availability: g.availability.statement, nextInvestigation: g.availability.nextInvestigation,
    ranges: rs.map((r) => ({ label: r.label, status: r.status, value: rangeValueText(r), radiusKm: r.radiusKm })),
    radiusKm: radii.length ? Math.max(...radii) : null,
    outcomes: g.outcomes ? { ...g.outcomes } : null,
    bgs: g.bgs?.productivity ? `BGS aquifer productivity class "${g.bgs.productivity}" (Indicative, continental map)` : null,
    unavailableSources: [...g.unavailableSources],
  };
}

export async function lookupLocationEvidence(pos: { latitude: number; longitude: number }, now: Date, fetcher: (lat: number, lon: number) => Promise<RegionalGuidance | null> = regionalGuidanceFor): Promise<LocationEvidence> {
  let g: RegionalGuidance | null = null;
  try { g = await fetcher(pos.latitude, pos.longitude); } catch { g = null; }
  return summariseGuidance(g, pos, now);
}

/** Evidence counts only for the coordinates it was computed for. */
export function currentEvidence(gps: { latitude: number; longitude: number } | null, ev: LocationEvidence | null | undefined): LocationEvidence | null {
  if (!gps || !ev) return null;
  return Math.abs(ev.for.latitude - gps.latitude) < 1e-7 && Math.abs(ev.for.longitude - gps.longitude) < 1e-7 ? ev : null;
}

/** Evidence as rows [item, value, basis], with the status in front of each basis. */
export function evidenceRows(ev: LocationEvidence | null, gps: { latitude: number; longitude: number } | null): [string, string, string][] {
  if (!gps) return [['Groundwater evidence', 'Unknown', '[Unknown] This location has no coordinates of its own. Enter them and check the records.']];
  if (!ev) return [['Groundwater evidence', 'Unknown', '[Unknown] Records not checked yet for these coordinates.']];
  const rows: [string, string, string][] = [['Groundwater availability', ev.availabilityStatus === 'Unknown' ? 'Groundwater availability undetermined' : 'Regional estimate', `[${ev.availabilityStatus}] ${ev.availability} ${EVIDENCE_NOT_FROM_PHOTOS}`]];
  for (const r of ev.ranges) rows.push([r.label, r.value, `[${r.status}] ${r.status === 'Regional estimate' ? NOT_A_DRILLING_INSTRUCTION : 'Too few relevant records near this location.'}`]);
  if (ev.bgs) rows.push(['Regional groundwater map', ev.bgs, '[Indicative] Context for the area only.']);
  if (ev.unavailableSources.length) rows.push(['Not checked', ev.unavailableSources.join('; '), '[Unknown] These records could not be loaded; their absence is not evidence of anything.']);
  rows.push(['Next investigation', ev.nextInvestigation, `Records checked ${ev.at.slice(0, 10)} for ${ev.for.latitude.toFixed(5)}, ${ev.for.longitude.toFixed(5)} (${ev.version}).`]);
  return rows;
}

/* ───────────────────────── investigation flags ───────────────────────── */

export type FlagLevel = 'INVESTIGATE BEFORE CHOOSING' | 'SURVEY CANDIDATE';
export interface InvestigationFlag { level: FlagLevel; reasons: string[] }

export const SURVEY_STILL_REQUIRED = 'A hydrogeological survey is still required before drilling at any location.';

/** Why a location needs investigation before it is chosen. Never a statement that it has water. */
export function investigationFlag(a: LocationAssessment, gps: { latitude: number; longitude: number } | null, ev: LocationEvidence | null): InvestigationFlag {
  const reasons: string[] = [];
  if (a.outcome === 'INSUFFICIENT PHOTO EVIDENCE') reasons.push('Photos or checklist not sufficient: retake the photos or visit the site.');
  for (const f of a.findings.filter((x) => x.severity === 'constraint')) {
    reasons.push(f.id.startsWith('contamination-') || f.id === 'flooding' ? `${f.title}: the separation and protection must be checked by a professional.` : `${f.title}: the driller must confirm the spot can be used safely.`);
  }
  if (!gps) reasons.push('No coordinates for this location: its groundwater records cannot be checked.');
  else if (!ev) reasons.push('Groundwater records not checked for these coordinates.');
  else {
    if (!ev.checked) reasons.push('The borehole-record check could not run: groundwater availability undetermined.');
    else if (ev.availabilityStatus === 'Unknown') reasons.push('Groundwater availability undetermined (too few borehole records nearby): a geophysical survey is the next investigation.');
    const o = ev.outcomes;
    if (o && o.successOrModerate + o.failed > 0 && o.failed / (o.successOrModerate + o.failed) >= 0.3) reasons.push(`${o.failed} of ${o.successOrModerate + o.failed} nearby boreholes with a recorded outcome are recorded failed or dry: survey before choosing.`);
  }
  return reasons.length ? { level: 'INVESTIGATE BEFORE CHOOSING', reasons } : { level: 'SURVEY CANDIDATE', reasons: ['No blocking issue observed and records were checked. ' + SURVEY_STILL_REQUIRED] };
}

/* ───────────────────────── shared-records note ───────────────────────── */

/** Pairs of locations closer together than the record search radius: the records cannot tell them apart. */
export function sharedRecordNotes(locs: { label: string; gps: { latitude: number; longitude: number } | null; ev: LocationEvidence | null }[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < locs.length; i++) for (let j = i + 1; j < locs.length; j++) {
    const a = locs[i], b = locs[j];
    if (!a.gps || !b.gps || !a.ev || !b.ev || !a.ev.checked || !b.ev.checked) continue;
    const d = distanceM(a.gps, b.gps);
    const R = Math.max(a.ev.radiusKm ?? 0, b.ev.radiusKm ?? 0);
    if (R > 0 && d < R * 1000) out.push(`${a.label} and ${b.label} are ${d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`} apart, well inside the ${R} km record search: the borehole records cannot tell them apart. A geophysical survey covering both is how to choose between them.`);
  }
  return out;
}
