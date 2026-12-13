/**
 * OpenStreetMap Overpass lookup made from the visitor's own browser (2026-12-13).
 *
 * The site's servers can no longer use the public Overpass servers: overpass-api.de answers the
 * office IP "permanently banned", the two community mirrors fail with a database error, and the
 * Vercel region was refused before (2026-12-03, see lib/data-sources/osmWaterPoints.ts). Data too
 * large to ship offline (8 million mapped buildings in Kenya) is therefore asked for by each
 * visitor's browser, like any web map: ordinary per-person use, within the servers' usage policy.
 * Callers fall back to the site's server route when this fails, and say so if that fails too.
 *
 * - The query is always built by the caller from validated numbers, never from user text.
 * - One request per server at a time, staggered; a quick failure gets one retry; a 20 s budget.
 * - A 200 answer carrying a runtime-error remark is a failure, never "nothing mapped".
 * - Answers are kept for the page's lifetime, so repeat views do not ask again.
 */
export const BROWSER_OVERPASS_SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export interface BrowserOverpassResult<E = unknown> { elements: E[]; server: string }

const answered = new Map<string, BrowserOverpassResult>();
export function _resetBrowserOverpass() { answered.clear(); }

export async function browserOverpass<E = unknown>(
  query: string,
  opts: { fetchImpl?: typeof fetch; servers?: string[]; perServerMs?: number; staggerMs?: number; budgetMs?: number } = {},
): Promise<BrowserOverpassResult<E> | null> {
  if (typeof window === 'undefined' && !opts.fetchImpl) return null; // browser only
  const hit = answered.get(query);
  if (hit) return hit as BrowserOverpassResult<E>;
  const f = opts.fetchImpl ?? fetch;
  const queue = [...(opts.servers ?? BROWSER_OVERPASS_SERVERS)];
  const retried = new Set<string>();
  const perServerMs = opts.perServerMs ?? 12000;
  const staggerMs = opts.staggerMs ?? 1500;
  const deadline = Date.now() + (opts.budgetMs ?? 20000);

  const result = await new Promise<BrowserOverpassResult<E> | null>((resolve) => {
    const controllers: AbortController[] = [];
    let pending = 0;
    let done = false;
    let stagger: ReturnType<typeof setTimeout> | undefined;
    const finish = (v: BrowserOverpassResult<E> | null) => {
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
      const server = queue.shift() as string;
      const ac = new AbortController();
      controllers.push(ac);
      const timer = setTimeout(() => ac.abort(), Math.min(perServerMs, remaining));
      const startedAt = Date.now();
      pending++;
      stagger = setTimeout(launch, staggerMs);
      (async () => {
        try {
          const r = await f(server, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'data=' + encodeURIComponent(query),
            signal: ac.signal,
          });
          if (r.ok) {
            const j = await r.json();
            const remark = typeof j?.remark === 'string' ? j.remark : '';
            if (j && Array.isArray(j.elements) && !/error|timed out|out of memory/i.test(remark)) {
              finish({ elements: j.elements as E[], server });
              return;
            }
          }
        } catch { /* timeout, network, cancelled or CORS */ }
        finally {
          clearTimeout(timer);
          pending--;
        }
        if (!done && !retried.has(server) && Date.now() - startedAt < perServerMs / 2) {
          retried.add(server);
          queue.push(server);
        }
        launch();
      })();
    };
    launch();
  });
  if (result) answered.set(query, result as BrowserOverpassResult);
  return result;
}
