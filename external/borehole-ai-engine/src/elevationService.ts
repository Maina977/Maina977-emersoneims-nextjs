/**
 * Terrain elevations for one or more points.
 *
 * 2026-11-29: heights come from the site's own server route
 * /api/terrain/elevation, which reads the Copernicus DEM GLO-30 (30-metre grid) from
 * the public AWS Open Data copy (lib/data-sources/copernicusDem.ts). The two
 * browser calls it replaces could not be used commercially: Open-Meteo's
 * free elevation API is non-commercial (the licence gate answered it 451
 * unless a paid key is set) and Open-Elevation's public API has no terms
 * for production use (FREE-DATA-SOURCES-2026-11-29.md §6 item 5).
 *
 * Before 2026-10-25 a failed lookup became a fixed 500 m or a grid of zeros,
 * and the same site gave different depths on different runs. Returns null
 * when any height could not be read, so callers say so rather than compute
 * terrain from made-up numbers.
 */
export interface ElevationLookup {
  elevations: number[];
  source: string;
}

const ROUTE = '/api/terrain/elevation';
const MAX_PER_REQUEST = 100;

export async function fetchElevations(
  points: { lat: number; lon: number }[],
  timeoutMs = 15000,
): Promise<ElevationLookup | null> {
  if (points.length === 0) return null;
  try {
    const out: number[] = [];
    let source = '';
    for (let i = 0; i < points.length; i += MAX_PER_REQUEST) {
      const chunk = points.slice(i, i + MAX_PER_REQUEST);
      const resp = await fetch(ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: chunk.map((p) => ({ lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5) })) }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const el = data?.elevations;
      if (!Array.isArray(el) || el.length !== chunk.length || !el.every((v) => typeof v === 'number' && isFinite(v))) return null;
      out.push(...(el as number[]));
      source = typeof data.source === 'string' ? data.source : 'Copernicus DEM GLO-30 (30-metre grid)';
    }
    return { elevations: out, source };
  } catch {
    return null;
  }
}
