/**
 * JRC / Copernicus EMS GloFAS global river flood hazard maps v2.1.2 at one point (2026-12-11).
 *
 * Source: https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard/ (README.txt, CHANGELOG.txt,
 * copyright.txt read 2026-12-11). Modelled water depth in metres on a 3 arc-second (about 90 m) grid for return
 * periods of 10, 20, 50, 75, 100, 200 and 500 years. Cells that stay dry hold the nodata value -9999.
 * Licence: (c) European Union, 1995-2026, CC BY 4.0 (copyright.txt); the README also lists ODbL 1.0. Both allow
 * reuse with credit.
 *
 * Limits stated by the producers: river flooding only, for rivers draining more than 500 km2 (GloFAS v4
 * onwards; CEMS wiki "CEMS-Flood flood inundation maps"); no pluvial (rain-on-ground) or coastal flooding;
 * "NOT official flood hazard maps". The Spurious_Depths layer marks areas where the model produced
 * unrealistic depths (>10 m in small channels, plus 2 km); depths there are not used. The
 * Permanent_WaterBodies layer (1 = permanent water) is read so a point in a lake or river channel is named as such.
 */
import { readPoint, GeoTiffError, type ReadOptions } from './geotiffPoint';
import { GLOFAS_TILES } from './glofasTiles';
import { glofasKenyaAt } from './glofasKenya';

export const GLOFAS_BASE = 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard';
export const GLOFAS_VERSION = 'GloFAS global river flood hazard maps v2.1.2 (JRC, 2026-01-12)';
export const GLOFAS_RETURN_PERIODS = [10, 20, 50, 75, 100, 200, 500] as const;
export type ReturnPeriod = (typeof GLOFAS_RETURN_PERIODS)[number];
/** The return periods read for a rating (see lib/flood/floodEvidence.ts for why these three). */
export const RATING_RETURN_PERIODS = [20, 100, 500] as const satisfies readonly ReturnPeriod[];

/** The tile containing a point, from the published tile extents (tiles are offset slightly from whole degrees). */
export function glofasTile(lon: number, lat: number): { name: string; id: number } | null {
  for (const [name, [id, w, s, e, n]] of Object.entries(GLOFAS_TILES)) {
    if (lon >= w && lon < e && lat > s && lat <= n) return { name, id };
  }
  return null;
}

export const depthUrl = (t: { name: string; id: number }, rp: ReturnPeriod) => `${GLOFAS_BASE}/RP${rp}/ID${t.id}_${t.name}_RP${rp}_depth.tif`;
export const permanentWaterUrl = (t: { name: string; id: number }) => `${GLOFAS_BASE}/Permanent_WaterBodies/ID${t.id}_${t.name}_permanent_water.tif`;
export const spuriousUrl = (t: { name: string; id: number }) => `${GLOFAS_BASE}/Spurious_Depths/ID${t.id}_${t.name}_spurious_depth_areas.tif`;

export type GlofasPoint =
  | { status: 'ok'; tile: string; depthM: Record<number, number | null>; permanentWater: boolean; spurious: boolean }
  | { status: 'no-tile' }
  | { status: 'failed'; reason: string };

/** Modelled depths at the point for the given return periods (null = dry), plus the two auxiliary flags. */
export async function glofasAt(lon: number, lat: number, rps: readonly ReturnPeriod[] = RATING_RETURN_PERIODS, o: ReadOptions = {}): Promise<GlofasPoint> {
  const tile = glofasTile(lon, lat);
  if (!tile) return { status: 'no-tile' };
  // Inside Kenya: the offline extract of the same cells (2026-12-13; the JRC server was down twice that day).
  // Callers that pass their own fetch (tests) always read the live rasters.
  if (!o.fetchImpl) {
    const off = glofasKenyaAt(lon, lat, tile, rps);
    if (off) return off;
  }
  try {
    const [perm, spur, ...depths] = await Promise.all([
      readPoint(permanentWaterUrl(tile), lon, lat, o),
      readPoint(spuriousUrl(tile), lon, lat, o),
      ...rps.map((rp) => readPoint(depthUrl(tile, rp), lon, lat, o)),
    ]);
    const depthM: Record<number, number | null> = {};
    rps.forEach((rp, i) => {
      const d = depths[i];
      if (d.status === 'outside') throw new GeoTiffError('point outside the tile raster');
      depthM[rp] = d.status === 'value' && d.value > 0 ? d.value : null;
    });
    return {
      status: 'ok', tile: tile.name, depthM,
      permanentWater: perm.status === 'value' && perm.value === 1,
      spurious: spur.status === 'value' && spur.value === 1,
    };
  } catch (e) {
    return { status: 'failed', reason: e instanceof Error ? e.message : String(e) };
  }
}
