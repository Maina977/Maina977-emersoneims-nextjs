/**
 * Real site context from OpenStreetMap via the Overpass API (server-side).
 *
 * Replaces the /api/site/buildings and /api/site/obstacles stubs that answered
 * success:true with no data (2026-10-18 tool audit). Every building and tree
 * comes from OSM; where OSM has no height the value is a stated default and
 * `heightSource` says so. Nothing is invented: an unreachable Overpass server
 * is reported as an error, not papered over.
 */

import { overpassQuery } from '@/lib/data-sources/overpass';

const R = 6371000;
const toRad = (d: number) => (d * Math.PI) / 180;

export interface OsmBuilding {
  id: number;
  heightM: number;
  heightSource: string;
  ring: { x: number; y: number }[];
  centerXY: { x: number; y: number };
  tags: { name?: string | null; building?: string };
}

export interface OsmObstacle {
  type: 'building' | 'tree';
  lat: number;
  lon: number;
  heightM: number;
  widthM: number;
  source: string;
}

export interface OsmSite {
  buildings: OsmBuilding[];
  obstacles: OsmObstacle[];
  count: number;
  provenance: { source: string; radiusMeters: number };
}

function parseHeight(tags: Record<string, string>, fallback: number, kind: 'building' | 'tree'): { h: number; src: string } {
  const h = parseFloat(String(tags.height ?? '').replace(/[^0-9.]/g, ''));
  if (Number.isFinite(h) && h > 0 && h < 400) return { h, src: 'OSM height tag' };
  if (kind === 'building') {
    const lv = parseFloat(String(tags['building:levels'] ?? ''));
    if (Number.isFinite(lv) && lv > 0 && lv < 150) return { h: Math.round(lv * 3 * 10) / 10, src: `OSM building:levels (${lv}) × 3 m` };
  }
  return { h: fallback, src: `default ${fallback} m (no height in OSM)` };
}

export type OsmSiteElement = { type: string; id: number; lat?: number; lon?: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[] };

/** Validated radius (10-300 m) and the fixed query; shared by the server and the browser lookup (2026-12-13). */
export function osmSiteQuery(lat: number, lon: number, radiusMeters = 80): { query: string; radius: number } {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Invalid coordinates');
  const radius = Math.max(10, Math.min(300, Math.round(Number.isFinite(radiusMeters) ? radiusMeters : 80)));
  const query = `[out:json][timeout:20];(way["building"](around:${radius},${lat},${lon});node["natural"="tree"](around:${radius},${lat},${lon}););out geom tags;`;
  return { query, radius };
}

export async function fetchOsmSite(lat: number, lon: number, radiusMeters = 80): Promise<OsmSite> {
  const { query, radius } = osmSiteQuery(lat, lon, radiusMeters);
  // Identifying User-Agent + mirror fallback (2026-11-14: Node's default UA got 406).
  const j = await overpassQuery<OsmSiteElement>(query, { timeoutMs: 15000, revalidateS: 60 * 60 * 24 * 7 });
  if (!j) throw new Error('SERVICE UNAVAILABLE: OpenStreetMap (Overpass) did not answer');
  return parseOsmSite(j.elements ?? [], lat, lon, radius, '© OpenStreetMap contributors (Overpass API)');
}

/** Turns Overpass elements into buildings and obstacles in metres around the site. */
export function parseOsmSite(elements: OsmSiteElement[], lat: number, lon: number, radius: number, source: string): OsmSite {
  const local = (pLat: number, pLon: number) => ({
    x: Math.round(toRad(pLon - lon) * R * Math.cos(toRad(lat)) * 100) / 100,
    y: Math.round(toRad(pLat - lat) * R * 100) / 100,
  });

  const buildings: OsmBuilding[] = [];
  const obstacles: OsmObstacle[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    if (el.type === 'way' && el.geometry && el.geometry.length >= 3) {
      const { h, src } = parseHeight(tags, 6, 'building');
      const ring = el.geometry.map((g) => local(g.lat, g.lon));
      const cLat = el.geometry.reduce((s, g) => s + g.lat, 0) / el.geometry.length;
      const cLon = el.geometry.reduce((s, g) => s + g.lon, 0) / el.geometry.length;
      const xs = ring.map((p) => p.x);
      const ys = ring.map((p) => p.y);
      const width = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      buildings.push({ id: el.id, heightM: h, heightSource: src, ring, centerXY: local(cLat, cLon), tags: { name: tags.name ?? null, building: tags.building } });
      obstacles.push({ type: 'building', lat: cLat, lon: cLon, heightM: h, widthM: Math.round(width * 10) / 10 || 8, source: `OSM way ${el.id}; ${src}` });
    } else if (el.type === 'node' && el.lat !== undefined && el.lon !== undefined) {
      const { h, src } = parseHeight(tags, 8, 'tree');
      obstacles.push({ type: 'tree', lat: el.lat, lon: el.lon, heightM: h, widthM: 4, source: `OSM node ${el.id}; ${src}` });
    }
  }
  return {
    buildings,
    obstacles,
    count: buildings.length,
    provenance: { source, radiusMeters: radius },
  };
}
