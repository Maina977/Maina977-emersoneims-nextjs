/**
 * JRC Global Surface Water v1.5 (1984-2024) at one point (2026-12-11).
 *
 * Source: https://global-surface-water.appspot.com/download (read 2026-12-11); granules of 10 x 10 degrees at
 * 1 arc-second (about 30 m), named by their top-left corner, e.g. occurrence_30E_0N_v1_5_2024.tif.
 * Data Users Guide v2024 v.5: occurrence = percentage of valid observations with water (0 = not water,
 * 1-100 %, 255 = no data); maximum extent = 1 where water was ever detected, 0 = not water, 255 = no data.
 * Licence: "produced under the Copernicus Programme and provided free of charge, without restriction of use";
 * acknowledgement: Pekel, Cottam, Gorelick and Belward, Nature 540, 418-422 (2016); map credit "Source: EC JRC/Google".
 *
 * Landsat sees water at the time of each pass: water hidden by vegetation, cloud or buildings, and floods that
 * came and went between passes, are missed.
 */
import { readPoint, type ReadOptions } from './geotiffPoint';

export const GSW_BASE = 'https://storage.googleapis.com/water-world/download2024/VER1-5';
export const GSW_VERSION = 'JRC Global Surface Water v1.5 (1984-2024)';

/** Granule name of the 10-degree tile containing the point: top-left corner, e.g. "30E_0N". */
export function gswGranule(lon: number, lat: number): string {
  const x = Math.floor(lon / 10) * 10;
  // Rows run down from the top edge, so a latitude exactly on a whole ten is row 0 of the tile whose top it is.
  const top = Math.ceil(lat / 10) * 10 + 0; // + 0 turns -0 into 0
  return `${Math.abs(x)}${x < 0 ? 'W' : 'E'}_${Math.abs(top)}${top < 0 ? 'S' : 'N'}`;
}

export const gswUrl = (layer: 'occurrence' | 'extent', granule: string) => `${GSW_BASE}/${layer}/${layer}_${granule}_v1_5_2024.tif`;

export type GswPoint =
  | { status: 'ok'; occurrencePct: number; everWater: boolean }
  | { status: 'no-data' }
  | { status: 'failed'; reason: string };

export async function surfaceWaterAt(lon: number, lat: number, o: ReadOptions = {}): Promise<GswPoint> {
  const g = gswGranule(lon, lat);
  try {
    const [occ, ext] = await Promise.all([readPoint(gswUrl('occurrence', g), lon, lat, o), readPoint(gswUrl('extent', g), lon, lat, o)]);
    if (occ.status !== 'value' || ext.status !== 'value' || occ.value === 255 || ext.value === 255) return { status: 'no-data' };
    if (occ.value > 100) return { status: 'failed', reason: `occurrence value ${occ.value} outside 0-100` };
    return { status: 'ok', occurrencePct: occ.value, everWater: ext.value === 1 };
  } catch (e) {
    return { status: 'failed', reason: e instanceof Error ? e.message : String(e) };
  }
}
