/**
 * Point ground elevation from the Copernicus DEM GLO-30, read from the public
 * AWS Open Data copy (see ./copernicusDem.ts for the licence and format).
 *
 * 2026-11-29: this module used Open-Elevation with Open Topo Data as the
 * fallback. Neither public API has terms that permit production commercial
 * use (Open Topo Data: "A public API is available for testing"; both cap at
 * 1,000 calls a day or month), so both were replaced
 * (FREE-DATA-SOURCES-2026-11-29.md §6 item 5).
 *
 * Returns null when the DEM cannot be read: callers must then report
 * INSUFFICIENT EVIDENCE, never a regional guess (2026-11-14: the flood route
 * used 1500 m "Kenya highlands" / 50 m coast / 1100 m lake basin by latitude box).
 */
import { copernicusElevation, COPDEM_ATTRIBUTION, COPDEM_SOURCE } from './copernicusDem';

export interface PointElevation {
  elevationM: number;
  source: string;
  attribution: string;
}

export async function fetchPointElevation(
  lat: number,
  lng: number,
  fetchImpl: typeof fetch = fetch,
): Promise<PointElevation | null> {
  const v = await copernicusElevation(lat, lng, { fetchImpl });
  return v === null ? null : { elevationM: v, source: COPDEM_SOURCE, attribution: COPDEM_ATTRIBUTION };
}
