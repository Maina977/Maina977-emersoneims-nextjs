/**
 * Site buildings and trees for the solar design tools, asked from the visitor's browser first
 * (2026-12-13; see lib/osm/browserOverpass.ts for why), then from the site's server route.
 * Returns the same shape as /api/site/obstacles and /api/site/buildings: { success, data } or
 * { success: false, error }. A failed lookup is never reported as "no buildings".
 */
import { browserOverpass } from '@/lib/osm/browserOverpass';
import { osmSiteQuery, parseOsmSite, type OsmSite, type OsmSiteElement } from './osmSite';

export type SiteContextResult = { success: true; data: OsmSite } | { success: false; error: string };

export async function fetchSiteContext(
  lat: number,
  lon: number,
  radiusMeters = 80,
  opts: { fetchImpl?: typeof fetch; browser?: typeof browserOverpass } = {},
): Promise<SiteContextResult> {
  let q: { query: string; radius: number };
  try { q = osmSiteQuery(lat, lon, radiusMeters); } catch (e) { return { success: false, error: e instanceof Error ? e.message : 'Invalid coordinates' }; }
  const live = await (opts.browser ?? browserOverpass)<OsmSiteElement>(q.query, { fetchImpl: opts.fetchImpl });
  if (live) return { success: true, data: parseOsmSite(live.elements, lat, lon, q.radius, '© OpenStreetMap contributors (Overpass API, from your browser)') };
  try {
    const r = await (opts.fetchImpl ?? fetch)(`/api/site/obstacles?lat=${lat}&lon=${lon}&radiusMeters=${q.radius}`);
    const j = await r.json().catch(() => null);
    if (r.ok && j?.success && j.data) return { success: true, data: j.data as OsmSite };
    return { success: false, error: j?.error || `SERVICE UNAVAILABLE: OpenStreetMap did not answer (HTTP ${r.status})` };
  } catch {
    return { success: false, error: 'SERVICE UNAVAILABLE: OpenStreetMap did not answer' };
  }
}
