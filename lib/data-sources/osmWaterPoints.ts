/**
 * OpenStreetMap water points (wells, boreholes, springs...): the fixed Overpass query and the
 * browser lookup used by AquaScan. OSM data (c) OpenStreetMap contributors, ODbL 1.0.
 *
 * 2026-12-03 (r2 preview): the public Overpass servers refused or dropped every request from
 * the Vercel server region (cpt1 until 2026-12-05, now bom1) while answering ordinary browsers at once, so the server route
 * /api/aquascan/osm-water-points answered 503 and AquaScan lost its mapped water points. Production
 * has always asked Overpass from the visitor's browser, which works. The browser now asks the
 * servers directly (no Vercel function call, so no cost to us); see fetchOsmWaterPoints for the
 * staggered race. The query is always built here from a numeric box and a fixed feature set.
 */
import { circleInsideKenyaExtract } from '@/lib/osm/kenyaCoverage';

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

/** True when an Overpass 200 answer carries a runtime error ("Query timed out", "out of memory"). */
export function overpassErrorRemark(j: unknown): boolean {
  const remark = (j as { remark?: unknown } | null)?.remark;
  return typeof remark === 'string' && /error|timed out|out of memory/i.test(remark);
}

type OsmResult = { elements: OsmElement[]; source: string };

// ── Offline Kenya extract (2026-12-03) ─────────────────────────────────────────
// The public Overpass servers answered 4 of 18 lookups in a check on the evening of 2026-12-03,
// so inside Kenya the lookup reads a static extract built from Geofabrik's Kenya file
// (scripts/osm/build_kenya_water_points.py): no live third-party call and no Vercel function.
export const KENYA_WATER_POINTS_URL = '/data/osm-kenya-water-points-v1.json';
/** Kenya's extent (Geofabrik's extract covers Kenya plus a narrow border buffer). */
export const KENYA_BOX = { south: -4.72, west: 33.89, north: 5.03, east: 41.91 };
const KIND_TAGS: Record<string, Record<string, string>> = {
  water_well: { man_made: 'water_well' },
  borehole: { man_made: 'borehole' },
  monitoring_well: { man_made: 'monitoring_well' },
  pumping_station: { man_made: 'pumping_station' },
  spring: { natural: 'spring' },
  waterway_borehole: { waterway: 'borehole' },
};
const SET_KINDS: Record<OsmWaterPointSet, string[]> = {
  'water-points': Object.keys(KIND_TAGS),
  wells: ['water_well', 'borehole'],
};
type ExtractRow = [number, number, string, Record<string, string> | null, number];
interface KenyaExtract { meta: { sourceLastModified?: string; builtOn?: string; attribution?: string }; rows: ExtractRow[] }
let extractPromise: Promise<KenyaExtract | null> | null = null;
export function _resetKenyaExtract() { extractPromise = null; }

/**
 * True when the whole box lies inside the extract. 2026-12-13: the rectangle alone also took in parts of
 * Uganda, Tanzania, Somalia, Ethiopia and South Sudan, where the extract holds nothing, so "no mapped
 * water points" there was false; now the box's circumscribed circle must lie inside Geofabrik's outline.
 */
export function boxInsideKenya([s, w, n, e]: Bbox): boolean {
  if (!(s >= KENYA_BOX.south && n <= KENYA_BOX.north && w >= KENYA_BOX.west && e <= KENYA_BOX.east)) return false;
  const lat = (s + n) / 2, lon = (w + e) / 2;
  const halfDiagM = Math.hypot(((n - s) / 2) * 111320, ((e - w) / 2) * 111320 * Math.cos((lat * Math.PI) / 180));
  return circleInsideKenyaExtract(lat, lon, halfDiagM);
}

function loadKenyaExtract(f: typeof fetch): Promise<KenyaExtract | null> {
  if (!extractPromise) {
    extractPromise = (async () => {
      try {
        const r = await f(KENYA_WATER_POINTS_URL, { signal: AbortSignal.timeout(20000) });
        if (!r.ok) return null;
        const j = await r.json();
        return j && Array.isArray(j.rows) ? (j as KenyaExtract) : null;
      } catch { return null; }
    })();
    // A failed load may be retried on the next lookup.
    extractPromise.then((v) => { if (!v) extractPromise = null; });
  }
  return extractPromise;
}

/** Water points of the set inside the box, from the Kenya extract; null when the extract is unavailable. */
export async function kenyaExtractWaterPoints(bbox: Bbox, set: OsmWaterPointSet, f: typeof fetch = fetch): Promise<OsmResult | null> {
  const x = await loadKenyaExtract(f);
  if (!x) return null;
  const [s, w, n, e] = bbox;
  const kinds = new Set(SET_KINDS[set]);
  const elements: OsmElement[] = [];
  for (const [lat, lon, kind, tags, id] of x.rows) {
    if (lat < s || lat > n || lon < w || lon > e || !kinds.has(kind)) continue;
    elements.push({ id, lat, lon, tags: { ...(tags ?? {}), ...KIND_TAGS[kind] } });
    if (elements.length >= 5000) break;
  }
  const date = x.meta?.sourceLastModified || x.meta?.builtOn || 'date not stated';
  return { elements, source: `OpenStreetMap Kenya extract via Geofabrik (${date})` };
}
/** Answered lookups for this page visit (repeat analyses of the same site ask no server again). */
const answered = new Map<string, OsmResult>();
export function _resetOsmWaterPointsCache() { answered.clear(); }

/**
 * Mapped water points in the box, or null when no server answered (never an empty list for a failure).
 *
 * 2026-12-03 (owner: "this should be solved"): asking the servers one after another let one hanging
 * server (overpass-api.de and kumi.systems both hung for 20 s in a check the same day while
 * private.coffee answered in under 2 s) use up the time, so the wider 50 km search often failed.
 * Now the servers are raced in a stagger: the next one is asked when the previous one fails, or has
 * not answered within `staggerMs`; the first valid answer wins and the rest are cancelled. A server
 * that fails fast is retried once at the end of the round. Each request stays a simple CORS request.
 * The site's server route is no longer used as a backup: Overpass refuses the Vercel region, so it
 * could only ever answer 503 (and cost a function call).
 */
export async function fetchOsmWaterPoints(
  bbox: Bbox,
  set: OsmWaterPointSet,
  opts: { fetchImpl?: typeof fetch; perServerMs?: number; staggerMs?: number; budgetMs?: number; endpoints?: string[] } = {},
): Promise<OsmResult | null> {
  const f = opts.fetchImpl ?? fetch;
  const query = buildWaterPointQuery(bbox, set);
  const hit = answered.get(query);
  if (hit) return hit;
  // Inside Kenya: the static extract (dependable). Live Overpass only outside Kenya, or if the file fails.
  if (boxInsideKenya(bbox)) {
    const offline = await kenyaExtractWaterPoints(bbox, set, f);
    if (offline) { answered.set(query, offline); return offline; }
  }
  const servers = opts.endpoints ?? BROWSER_OVERPASS_ENDPOINTS;
  // Round 1: every server once, in order; round 2: one retry each for servers that failed fast.
  const queue = [...servers];
  const retried = new Set<string>();
  const perServerMs = opts.perServerMs ?? 12000;
  const staggerMs = opts.staggerMs ?? 1500;
  const deadline = Date.now() + (opts.budgetMs ?? 20000);

  const result = await new Promise<OsmResult | null>((resolve) => {
    const controllers: AbortController[] = [];
    let pending = 0;
    let done = false;
    let stagger: ReturnType<typeof setTimeout> | undefined;
    const finish = (v: OsmResult | null) => {
      if (done) return;
      done = true;
      clearTimeout(stagger);
      clearTimeout(backstop);
      for (const c of controllers) c.abort();
      resolve(v);
    };
    const backstop = setTimeout(() => finish(null), Math.max(0, deadline - Date.now()) + 250);
    const launch = () => {
      if (done) return;
      clearTimeout(stagger);
      const remaining = deadline - Date.now();
      if (!queue.length || remaining < 1000) {
        if (pending === 0) finish(null);
        return;
      }
      const endpoint = queue.shift() as string;
      const ac = new AbortController();
      controllers.push(ac);
      const timer = setTimeout(() => ac.abort(), Math.min(perServerMs, remaining));
      const startedAt = Date.now();
      pending++;
      stagger = setTimeout(launch, staggerMs);
      (async () => {
        try {
          const r = await f(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'data=' + encodeURIComponent(query),
            signal: ac.signal,
          });
          if (r.ok) {
            const j = await r.json();
            // Review of 19aaf6ad (S1): a 200 with a runtime-error remark is a failure, not "nothing mapped".
            if (!overpassErrorRemark(j) && j && Array.isArray(j.elements)) {
              const elements = (j.elements as OsmElement[]).filter((e) => typeof e.lat === 'number' && typeof e.lon === 'number').slice(0, 5000);
              finish({ elements, source: endpoint });
              return;
            }
          }
        } catch { /* timeout, network, cancelled or CORS */ }
        finally {
          clearTimeout(timer);
          pending--;
        }
        // A quick failure (busy / 429 / error remark) gets one retry later in the round.
        if (!done && !retried.has(endpoint) && Date.now() - startedAt < perServerMs / 2) {
          retried.add(endpoint);
          queue.push(endpoint);
        }
        launch();
      })();
    };
    launch();
  });
  if (result) answered.set(query, result);
  return result;
}
