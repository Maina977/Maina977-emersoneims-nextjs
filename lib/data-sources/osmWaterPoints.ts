/**
 * OpenStreetMap water points (wells, boreholes, springs...): the fixed Overpass query and the
 * browser lookup used by AquaScan. OSM data (c) OpenStreetMap contributors, ODbL 1.0.
 *
 * 2026-12-03 (r2 preview): the public Overpass servers refused or dropped every request from
 * the Vercel server region (cpt1) while answering ordinary browsers at once, so the server route
 * /api/aquascan/osm-water-points answered 503 and AquaScan lost its mapped water points. Production
 * has always asked Overpass from the visitor's browser, which works. The browser now asks the
 * servers directly (no Vercel function call, so no cost to us) and uses the server route only as
 * a backup. The query is always built here from a numeric box and a fixed feature set.
 */
export const OSM_WATER_POINT_SETS = {
  'water-points': ['node["man_made"="water_well"]', 'node["man_made"="borehole"]', 'node["man_made"="monitoring_well"]', 'node["man_made"="pumping_station"]', 'node["natural"="spring"]', 'node["waterway"="borehole"]'],
  wells: ['node["man_made"="water_well"]', 'node["man_made"="borehole"]'],
} as const;
export type OsmWaterPointSet = keyof typeof OSM_WATER_POINT_SETS;
export type Bbox = [number, number, number, number]; // south, west, north, east

export function buildWaterPointQuery(bbox: Bbox, set: OsmWaterPointSet): string {
  const bb = bbox.map((v) => v.toFixed(4)).join(',');
  return `[out:json][timeout:15];(${OSM_WATER_POINT_SETS[set].map((s) => `${s}(${bb});`).join('')});out body;`;
}

/** Browser order: the two community servers answered fastest in the 2026-12-03 checks. */
export const BROWSER_OVERPASS_ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];
export const OSM_WATER_POINTS_ROUTE = '/api/aquascan/osm-water-points';

export interface OsmElement { id: number; lat: number; lon: number; tags?: Record<string, string> }

/**
 * Mapped water points in the box, or null when no source answered (never an empty list for a
 * failure). Each Overpass server gets `perServerMs`; then the site's server route is the backup.
 */
export async function fetchOsmWaterPoints(
  bbox: Bbox,
  set: OsmWaterPointSet,
  opts: { fetchImpl?: typeof fetch; perServerMs?: number; routeMs?: number; endpoints?: string[] } = {},
): Promise<{ elements: OsmElement[]; source: string } | null> {
  const f = opts.fetchImpl ?? fetch;
  const query = buildWaterPointQuery(bbox, set);
  for (const endpoint of opts.endpoints ?? BROWSER_OVERPASS_ENDPOINTS) {
    try {
      // A simple CORS request (form body, no custom headers): no preflight needed.
      const r = await f(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
        signal: AbortSignal.timeout(opts.perServerMs ?? 6000),
      });
      if (!r.ok) continue;
      const j = await r.json();
      if (j && Array.isArray(j.elements)) {
        const elements = (j.elements as OsmElement[]).filter((e) => typeof e.lat === 'number' && typeof e.lon === 'number').slice(0, 5000);
        return { elements, source: endpoint };
      }
    } catch { /* timeout, network or CORS: next server */ }
  }
  try {
    const r = await f(OSM_WATER_POINTS_ROUTE, {
      method: 'POST',
      body: JSON.stringify({ bbox, set }),
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(opts.routeMs ?? 22000),
    });
    if (r.ok) {
      const j = await r.json();
      if (j && Array.isArray(j.elements)) return { elements: j.elements as OsmElement[], source: OSM_WATER_POINTS_ROUTE };
    }
  } catch { /* backup failed too */ }
  return null;
}
