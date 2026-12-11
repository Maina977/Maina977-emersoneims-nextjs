/**
 * Flood rating from separate evidence (Building Suite Pro stage 6, directive v2, 2026-12-11).
 *
 * Output is HIGH, MODERATE, LOW MAPPED or UNKNOWN. The four kinds of evidence are kept apart and reported
 * one by one: modelled river flooding (JRC GloFAS hazard maps), observed surface water (JRC Global Surface
 * Water, Landsat 1984-2024), mapped flood events (Kenya Red Cross, UNOSAT) and river presence (OpenStreetMap,
 * reported with the riparian law in lib/flood/riparianLaw.ts, never folded into the rating).
 *
 * Bands follow the structure of the England Environment Agency's "Risk of Flooding from Rivers and Sea"
 * categories (High >= 3.3 % a year, Medium 1-3.3 %, Low 0.1-1 %, Very low < 0.1 %), cut at the return
 * periods GloFAS publishes (the annual chance of a T-year flood is 1/T):
 *   HIGH        wet in the 1-in-20-year modelled flood (5 % or more a year), or water seen on the spot by
 *               satellite, or inside a fine-resolution mapped flood event (Sentinel-2, Landsat, Red Cross);
 *   MODERATE    wet in the 1-in-100-year flood but dry in the 1-in-20 (about 1-5 % a year), or water
 *               detected on the spot only in rare passes, or inside a coarse (VIIRS, 375 m) event extent only;
 *   LOW MAPPED  dry in the 1-in-100-year flood AND no water ever seen on the spot AND not a low coastal
 *               site. It describes mapped river flooding only: small streams (catchments under 500 km2),
 *               rain-on-ground (pluvial) and coastal flooding are not in the maps;
 *   UNKNOWN     anything else. A source that failed, or a model flagged as unreliable at the spot, can
 *               never give LOW MAPPED (directive v2 section 6, "fix first").
 */
import type { GlofasPoint } from '@/lib/data-sources/glofasHazard';
import type { GswPoint } from '@/lib/data-sources/globalSurfaceWater';
import type { ObservedFloodResult } from './floodExtents';

export const FLOOD_EVIDENCE_VERSION = 'flood-evidence 1.0.0 (2026-12-11)';
export type FloodRating = 'HIGH' | 'MODERATE' | 'LOW MAPPED' | 'UNKNOWN';

/** Below this ground elevation a site may be in the Low Elevation Coastal Zone (CIESIN LECZ: under 10 m), where sea flooding is not assessed. */
export const COASTAL_ELEVATION_M = 10;
/** Occurrence at or above which the point is treated as open water (a lake or river channel). */
export const OPEN_WATER_PCT = 90;

export interface FloodEvidenceInput {
  modelled: GlofasPoint;
  observed: GswPoint;
  history: ObservedFloodResult;
  groundElevationM: number | null;
}

export type EvidenceStatus = 'positive' | 'negative' | 'not covered' | 'unreliable' | 'unavailable' | 'not assessed';
export interface EvidenceLine { key: 'modelled' | 'observed' | 'history' | 'coastal' | 'pluvial'; title: string; status: EvidenceStatus; finding: string; source: string }

export interface FloodEvidenceResult {
  rating: FloodRating;
  /** One sentence per reason that set the rating. */
  basis: string[];
  /** Sources that did not answer; with HIGH or MODERATE they could only have raised or confirmed the rating. */
  missing: string[];
  lines: EvidenceLine[];
  openWater: boolean;
  version: string;
}

const m = (v: number) => `${v.toFixed(2)} m`;

export function rateFlood(i: FloodEvidenceInput): FloodEvidenceResult {
  const lines: EvidenceLine[] = [];
  const high: string[] = [], moderate: string[] = [], missing: string[] = [];
  let lowOk = true;
  let openWater = false;

  // 1. Modelled river flooding (GloFAS).
  const glofasSrc = 'JRC / Copernicus EMS GloFAS global river flood hazard maps v2.1.2, about 90 m cells';
  const mo = i.modelled;
  if (mo.status === 'ok') {
    if (mo.permanentWater) openWater = true;
    const d20 = mo.depthM[20], d100 = mo.depthM[100], d500 = mo.depthM[500];
    if (mo.spurious) {
      lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'unreliable', source: glofasSrc, finding: 'The model producers flag this area for unrealistic depths (small channels, artificial sinks in the terrain data), so the modelled depths are not used here.' });
      lowOk = false; missing.push('modelled river flooding (flagged unreliable at this spot)');
    } else if (d20 != null) {
      high.push(`Modelled as flooded in a 1-in-20-year river flood (5 % or more chance each year), about ${m(d20)} deep in that flood.`);
      lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'positive', source: glofasSrc, finding: `Wet in the 1-in-20-year flood (${m(d20)})${d100 != null ? `, 1-in-100 (${m(d100)})` : ''}${d500 != null ? ` and 1-in-500 (${m(d500)})` : ''}.` });
    } else if (d100 != null) {
      moderate.push(`Modelled as flooded in a 1-in-100-year river flood (about ${m(d100)} deep) but dry in the 1-in-20: roughly 1-5 % chance each year.`);
      lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'positive', source: glofasSrc, finding: `Dry in the 1-in-20-year flood; wet in the 1-in-100 (${m(d100)})${d500 != null ? ` and 1-in-500 (${m(d500)})` : ''}.` });
    } else {
      lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'negative', source: glofasSrc, finding: d500 != null
        ? `Dry in the 1-in-20 and 1-in-100-year floods; wet in the 1-in-500 (${m(d500)}), so about 0.2-1 % chance each year from mapped rivers.`
        : 'Dry in the 1-in-20, 1-in-100 and 1-in-500-year floods of mapped rivers (catchments over 500 km2).' });
    }
  } else if (mo.status === 'no-tile') {
    lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'not covered', source: glofasSrc, finding: 'The hazard maps have no tile at this point (they cover land only).' });
    lowOk = false; missing.push('modelled river flooding (no map at this point)');
  } else {
    lines.push({ key: 'modelled', title: 'Modelled river flooding', status: 'unavailable', source: glofasSrc, finding: `The hazard maps could not be read just now (${mo.reason}).` });
    lowOk = false; missing.push('modelled river flooding (service did not answer)');
  }

  // 2. Observed surface water (GSW).
  const gswSrc = 'JRC Global Surface Water v1.5, Landsat 1984-2024, about 30 m cells';
  const ob = i.observed;
  if (ob.status === 'ok') {
    if (ob.occurrencePct >= OPEN_WATER_PCT) openWater = true;
    if (ob.occurrencePct >= 1) {
      high.push(openWater ? `The point lies in open water (water in ${ob.occurrencePct} % of satellite observations, 1984-2024).` : `Surface water was seen on this spot in ${ob.occurrencePct} % of satellite observations, 1984-2024.`);
      lines.push({ key: 'observed', title: 'Observed surface water', status: 'positive', source: gswSrc, finding: `Water in ${ob.occurrencePct} % of the months observed.` });
    } else if (ob.everWater) {
      moderate.push('Surface water was detected on this spot in a few satellite passes, 1984-2024 (under 1 % of observations).');
      lines.push({ key: 'observed', title: 'Observed surface water', status: 'positive', source: gswSrc, finding: 'Water detected at least once, but in under 1 % of observations.' });
    } else {
      lines.push({ key: 'observed', title: 'Observed surface water', status: 'negative', source: gswSrc, finding: 'No water detected on this spot in any pass, 1984-2024. Floods between passes, under cloud or under trees are not seen.' });
    }
  } else if (ob.status === 'no-data') {
    lines.push({ key: 'observed', title: 'Observed surface water', status: 'not covered', source: gswSrc, finding: 'No valid satellite observations at this point.' });
    lowOk = false; missing.push('observed surface water (no observations)');
  } else {
    lines.push({ key: 'observed', title: 'Observed surface water', status: 'unavailable', source: gswSrc, finding: `The satellite water record could not be read just now (${ob.reason}).` });
    lowOk = false; missing.push('observed surface water (service did not answer)');
  }

  // 3. Mapped flood events (Kenya). Positive evidence only: absence is not evidence of safety.
  const histSrc = 'Kenya Red Cross Society flood extents 2018, 2019, 2023; UNOSAT FL20231124KEN and FL20240426KEN';
  const hi = i.history;
  if (hi.status === 'checked' && hi.events.length) {
    const name = (e: (typeof hi.events)[number]) => `${e.source} ${e.event} (${e.sensor === 'sensor not stated' ? '' : `${e.sensor}, `}${e.date})`;
    // VIIRS pixels are 375 m: near a creek or shore a hit can mean water beside the spot, not on it. Finer maps
    // (Sentinel-2, Landsat, the Red Cross extents) count as HIGH; a VIIRS-only hit as MODERATE.
    const fine = hi.events.filter((e) => !/VIIRS/.test(e.sensor)), coarse = hi.events.filter((e) => /VIIRS/.test(e.sensor));
    if (fine.length) high.push(`Inside a mapped flood extent: ${fine.map(name).join('; ')}.`);
    else moderate.push(`Inside a coarse satellite flood extent (375 m pixels, so the water may have been beside this spot rather than on it): ${coarse.map(name).join('; ')}.`);
    lines.push({ key: 'history', title: 'Mapped flood events', status: 'positive', source: histSrc, finding: `Inside the mapped flood water of ${hi.events.map(name).join('; ')}.` });
  } else if (hi.status === 'checked') {
    lines.push({ key: 'history', title: 'Mapped flood events', status: 'negative', source: histSrc, finding: 'Not inside any of the mapped event extents. These maps cover a few events and dates; cloud cover and coarse pixels (375 m for VIIRS) hide many floods, so this does not show the site is safe.' });
  } else {
    lines.push({ key: 'history', title: 'Mapped flood events', status: 'not covered', source: histSrc, finding: 'These event maps cover Kenya only.' });
  }

  // 4. Coastal flooding: not modelled. Low coastal sites cannot be LOW MAPPED.
  if (i.groundElevationM == null) {
    lines.push({ key: 'coastal', title: 'Coastal flooding', status: 'unavailable', source: 'Copernicus DEM GLO-30 ground elevation', finding: 'Ground elevation could not be read, so whether the site is low-lying coastal land is unknown.' });
    lowOk = false; missing.push('ground elevation (needed to rule out low coastal land)');
  } else if (i.groundElevationM < COASTAL_ELEVATION_M) {
    lines.push({ key: 'coastal', title: 'Coastal flooding', status: 'not assessed', source: 'Copernicus DEM GLO-30 ground elevation', finding: `Ground about ${Math.round(i.groundElevationM)} m above sea level: below ${COASTAL_ELEVATION_M} m, the Low Elevation Coastal Zone threshold. Sea flooding (storm surge, high tides) is not in these maps.` });
    lowOk = false; missing.push('coastal flooding (not modelled; site under 10 m above sea level)');
  } else {
    lines.push({ key: 'coastal', title: 'Coastal flooding', status: 'negative', source: 'Copernicus DEM GLO-30 ground elevation', finding: `Ground about ${Math.round(i.groundElevationM)} m above sea level, above the ${COASTAL_ELEVATION_M} m Low Elevation Coastal Zone threshold.` });
  }

  lines.push({ key: 'pluvial', title: 'Rain-on-ground (pluvial) and small-stream flooding', status: 'not assessed', source: '-', finding: 'Not in any of these maps. Local low points, blocked drains and streams with catchments under 500 km2 can flood any site: check the ground, drainage and neighbours\' experience.' });

  let rating: FloodRating, basis: string[];
  if (high.length) { rating = 'HIGH'; basis = high; }
  else if (moderate.length) { rating = 'MODERATE'; basis = moderate; }
  else if (lowOk) {
    rating = 'LOW MAPPED';
    basis = ['Dry in the 1-in-100-year flood of mapped rivers, no water ever seen on the spot by satellite since 1984, and not low coastal land. Small streams, rain-on-ground and drainage flooding are not mapped.'];
  } else {
    rating = 'UNKNOWN';
    basis = [`No rating can be given: ${missing.join('; ')}. The sources that answered found no flooding, but a missing source never counts as "low".`];
  }
  return { rating, basis, missing, lines, openWater, version: FLOOD_EVIDENCE_VERSION };
}
