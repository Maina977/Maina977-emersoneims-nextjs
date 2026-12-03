/**
 * Server-side OpenStreetMap Overpass client.
 *
 * 2026-11-14: overpass-api.de answers 406 Not Acceptable to requests without an
 * identifying User-Agent, which is what Node's fetch sends. Every server-side
 * Overpass call therefore failed. Five routes then reported "no water within
 * 2 km", "no boreholes nearby" or a default 120 m² roof.
 *
 * This client:
 * - sends an identifying User-Agent;
 * - on overload (429 / 502 / 503 / 504) or a timeout, tries the public
 *   community mirrors;
 * - reports failure as null, never as an empty result.
 *
 * OSM data is © OpenStreetMap contributors, ODbL 1.0. Credit it wherever
 * results are shown.
 */
export const OVERPASS_USER_AGENT = 'EmersonEIMS-website/1.0 (+https://www.emersoneims.com)';
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)';

export const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export interface OverpassResult<E = any> {
  elements: E[];
  endpoint: string;
  /** 'NO MATCH FOUND' = the server answered and nothing is mapped there. */
  status: 'OK' | 'NO MATCH FOUND';
  cached?: boolean;
}

/** The three outcomes callers must keep apart (management directive 2026-11-14). */
export type LookupStatus = 'OK' | 'NO MATCH FOUND' | 'SERVICE UNAVAILABLE';
export const lookupStatus = (r: OverpassResult | null): LookupStatus => (r ? r.status : 'SERVICE UNAVAILABLE');

// Answered queries are cached for an hour (repeat analyses of the same site).
const CACHE_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; elements: unknown[]; endpoint: string }>();
// After every server has failed, later calls answer SERVICE UNAVAILABLE at once
// for two minutes instead of making each visitor wait out the full budget again.
const BREAKER_MS = 2 * 60 * 1000;
let breakerOpenUntil = 0;
export function overpassBreakerOpen() { return Date.now() < breakerOpenUntil; }
export function _resetOverpassForTests() { cache.clear(); breakerOpenUntil = 0; }

/**
 * Runs an Overpass QL query. Returns null when no endpoint answered with valid
 * JSON (SERVICE UNAVAILABLE). An answered query with no matches returns
 * `elements: []` and status 'NO MATCH FOUND'.
 */
export async function overpassQuery<E = any>(
  query: string,
  opts: { timeoutMs?: number; budgetMs?: number; fetchImpl?: typeof fetch; endpoints?: string[]; revalidateS?: number; staggerMs?: number } = {},
): Promise<OverpassResult<E> | null> {
  const hit = cache.get(query);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return { elements: hit.elements as E[], endpoint: hit.endpoint, status: hit.elements.length ? 'OK' : 'NO MATCH FOUND', cached: true };
  }
  if (overpassBreakerOpen()) return null;
  const result = await runQuery<E>(query, opts);
  if (result) {
    if (cache.size >= 300) cache.delete(cache.keys().next().value as string);
    cache.set(query, { at: Date.now(), elements: result.elements, endpoint: result.endpoint });
  } else {
    breakerOpenUntil = Date.now() + BREAKER_MS;
  }
  return result;
}

/** A server that has not answered within this time gets company: the next server is asked too. */
export const OVERPASS_STAGGER_MS = 2500;

async function runQuery<E>(
  query: string,
  opts: { timeoutMs?: number; budgetMs?: number; fetchImpl?: typeof fetch; endpoints?: string[]; revalidateS?: number; staggerMs?: number },
): Promise<OverpassResult<E> | null> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 15000;
  const staggerMs = opts.staggerMs ?? OVERPASS_STAGGER_MS;
  const endpoints = opts.endpoints ?? OVERPASS_ENDPOINTS;
  // Whole-call budget across all servers (2026-11-14 preview: three sequential
  // 15 s attempts during an Overpass-wide overload ran past the ~30 s function
  // limit and the caller got a 504 instead of its INSUFFICIENT EVIDENCE answer).
  const deadline = Date.now() + (opts.budgetMs ?? 18000);
  // 2026-12-03 (r2 preview): asking the servers strictly one after another let a hanging
  // first server use most of the budget, so the working mirrors were never reached and the
  // route answered 503. Now the next server is also asked when one fails, or when it has not
  // answered within `staggerMs`; the first valid answer wins and the others are cancelled.
  // At most one request per server, in the listed order.
  return new Promise<OverpassResult<E> | null>((resolve) => {
    const controllers: AbortController[] = [];
    let next = 0;
    let pending = 0;
    let done = false;
    let stagger: ReturnType<typeof setTimeout> | undefined;
    // Backstop (re-review N4): even a fetch that ignores the abort cannot hold the call past the budget.
    const backstop = setTimeout(() => finish(null), Math.max(0, deadline - Date.now()) + 250);
    const finish = (v: OverpassResult<E> | null) => {
      if (done) return;
      done = true;
      clearTimeout(backstop);
      clearTimeout(stagger);
      for (const c of controllers) c.abort();
      resolve(v);
    };
    const launch = () => {
      if (done) return;
      clearTimeout(stagger);
      const remaining = deadline - Date.now();
      if (next >= endpoints.length || remaining < 1500) {
        if (pending === 0) finish(null);
        return;
      }
      const endpoint = endpoints[next++];
      const ac = new AbortController();
      controllers.push(ac);
      const timer = setTimeout(() => ac.abort(), Math.min(timeoutMs, remaining));
      pending++;
      stagger = setTimeout(launch, staggerMs);
      (async () => {
        try {
          const r = await fetchImpl(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent': OVERPASS_USER_AGENT,
              Accept: 'application/json',
            },
            body: 'data=' + encodeURIComponent(query),
            signal: ac.signal,
            // Next.js data cache for repeat lookups of the same place (optional).
            ...(opts.revalidateS ? { next: { revalidate: opts.revalidateS } } : {}),
          } as RequestInit);
          if (r.ok) { // 406 / 429 / 5xx fall through to the next server
            const j = await r.json();
            // Review of 19aaf6ad (S1): a 200 with a runtime-error remark is a failure, not "no match".
            const remark = typeof j?.remark === 'string' ? j.remark : '';
            if (j && Array.isArray(j.elements) && !/error|timed out|out of memory/i.test(remark)) {
              finish({ elements: j.elements as E[], endpoint, status: j.elements.length ? 'OK' : 'NO MATCH FOUND' });
              return;
            }
          }
        } catch {
          // timeout, cancelled or network: next server
        } finally {
          clearTimeout(timer);
          pending--;
        }
        launch();
      })();
    };
    launch();
  });
}
