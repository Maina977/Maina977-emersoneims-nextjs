/**
 * Data relay for AquaScan's public scientific sources (2026-10-29).
 *
 * Open-Meteo (ECMWF IFS / ERA5 / ERA5-Land), NASA POWER, the ORNL MODIS
 * service, ISRIC SoilGrids and IGRAC GGIS rate-limit bursts of large requests
 * (HTTP 429) and sometimes time out. Called straight from the browser, a source
 * answered on one run and not the next, so the same site gave different
 * results. This relay:
 *   - accepts only the hosts listed below, over https (no open proxy),
 *   - retries 429 / 5xx / timeouts with back-off (honouring Retry-After),
 *   - caches each successful answer for a day, in memory and at the CDN,
 *     so the same request gets the same data every time.
 * It changes no data: the body is passed through exactly as the source sent it.
 */
import { NextRequest, NextResponse } from 'next/server';
import { limiter } from '@/lib/rate-limiter';
import { isOpenMeteoHost, licensedOpenMeteoUrl, OPEN_METEO_DISABLED_MESSAGE } from '@/lib/data-sources/openMeteo';

// One analysis makes about 50 relay calls (measured 2026-10-31): room for an office.
const RELAY_UPSTREAM_PER_MIN = 300;

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_HOSTS = new Set([
  'archive-api.open-meteo.com',
  'api.open-meteo.com',
  'flood-api.open-meteo.com', // relayed so the licence gate applies (was called directly from the browser)
  'power.larc.nasa.gov',
  'modis.ornl.gov',
  'rest.isric.org', // SoilGrids (2026-10-29 audit: aborted on every run, so soil was always Unknown)
  'ggis.un-igrac.org', // IGRAC GGIS groundwater wells (WFS)
  // WPDx water-point registry (Socrata API, CC BY 4.0). 2026-12-14: a 12 s direct call timed
  // out on one Kitale gate run and moved the score 70 -> 78 (r39 gate); relayed for retries and the cache.
  'data.waterpointdata.org',
]);
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 500;
// Memory bounds: 40 MB of cached bodies in all, none over 4 MB cached, and
// nothing over 15 MB relayed (the largest real answer, 20 years of daily
// rainfall from two models, is about 0.5 MB).
const MAX_CACHE_BYTES = 40 * 1024 * 1024;
const MAX_CACHED_BODY = 4 * 1024 * 1024;
const MAX_BODY = 15 * 1024 * 1024;
let cacheBytes = 0;
const cache = new Map<string, { at: number; status: number; type: string; body: string }>();
const inflight = new Map<string, Promise<{ status: number; type: string; body: string }>>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Open-Meteo's free API is for non-commercial use only (2026-11-14 compliance):
// Open-Meteo is called only under a commercial key or a self-hosted instance
// (lib/data-sources/openMeteo.ts); other hosts are passed through unchanged.
function upstreamUrl(u: URL): string | null {
  return licensedOpenMeteoUrl(u.toString());
}

/**
 * A source that says its daily or hourly quota is spent will not recover in a
 * few seconds: retrying only made every analysis wait out its timeouts
 * (audit 2026-11-05: Nairobi did not finish in 5 minutes while Open-Meteo
 * refused). Such a host is answered at once for 10 minutes.
 */
const quotaBlockedUntil = new Map<string, number>();
const QUOTA_MSG = /(daily|hourly|minutely|monthly)?\s*(api\s+)?request\s+limit|limit\s+exceeded|quota/i;

async function fetchWithRetry(url: string): Promise<{ status: number; type: string; body: string }> {
  const host = (() => { try { return new URL(url).hostname; } catch { return ''; } })();
  const blocked = quotaBlockedUntil.get(host);
  if (blocked && blocked > Date.now()) return { status: 429, type: 'application/json', body: '{"error":"source quota spent; try again later"}' };
  const down = hostDownUntil.get(host);
  if (down && down > Date.now()) return { status: 503, type: 'application/json', body: '{"error":"source unavailable; failed in the last 2 minutes"}' };
  const result = await fetchAttempts(url, host);
  // Retries exhausted on a timeout or server error: the source is down. Later
  // requests are answered at once for 2 minutes instead of each waiting out
  // the full 55 s (2026-11-13: SoilGrids made every analysis take ~4 minutes).
  // ("too large to relay" is about one request, not the source.)
  if (result.status >= 500 && !result.body.includes('too large to relay')) hostDownUntil.set(host, Date.now() + HOST_DOWN_MS);
  return result;
}

/**
 * Per-attempt limit for sources that answer fast or not at all. ISRIC
 * (SoilGrids) answers in 2-8 s, but about one connection in three is dropped
 * and hangs (measured 13 Nov 2026: 21 s connect timeouts on its single
 * server). One hung attempt used to spend the whole 55 s budget; now it is cut
 * at 12 s and retried, which usually connects. Slow-but-working sources (ORNL
 * MODIS, 30-60 s) keep the full budget.
 */
// WPDx: a hung attempt is cut at 20 s and retried, inside the 55 s budget (2026-12-14).
const ATTEMPT_MS: Record<string, number> = { 'rest.isric.org': 12_000, 'data.waterpointdata.org': 20_000 };

const hostDownUntil = new Map<string, number>();
const HOST_DOWN_MS = 2 * 60_000;

async function fetchAttempts(url: string, host: string): Promise<{ status: number; type: string; body: string }> {
  let last: { status: number; type: string; body: string } = { status: 502, type: 'application/json', body: '{"error":"source did not answer"}' };
  // All attempts fit inside the function's 60 s limit (ORNL MODIS can take 30-60 s).
  const deadline = Date.now() + 55_000;
  for (let attempt = 0; attempt < 4; attempt++) {
    const left = deadline - Date.now();
    if (left < 3_000) break;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(Math.min(left, ATTEMPT_MS[host] ?? left)), headers: { 'User-Agent': 'EmersonEIMS-AquaScan/1.0 (+https://emersoneims.com)' } });
      const declared = Number(res.headers.get('content-length'));
      if (Number.isFinite(declared) && declared > MAX_BODY) return { status: 502, type: 'application/json', body: '{"error":"source answer too large to relay"}' };
      const body = await res.text();
      if (body.length > MAX_BODY) return { status: 502, type: 'application/json', body: '{"error":"source answer too large to relay"}' };
      last = { status: res.status, type: res.headers.get('content-type') || 'application/json', body };
      if (res.ok) return last;
      // Client errors other than rate limiting are final (a bad request stays bad).
      if (res.status !== 429 && res.status < 500) return last;
      if (res.status === 429 && QUOTA_MSG.test(body)) { quotaBlockedUntil.set(host, Date.now() + 10 * 60_000); return last; }
      const ra = Number(res.headers.get('retry-after'));
      if (!(await backOff(Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 10_000) : 1000 * 2 ** attempt))) break;
    } catch {
      if (!(await backOff(1000 * 2 ** attempt))) break; // timeout or network error
    }
  }
  return last;

  // Waits before the next attempt, unless no attempt could follow it in time
  // (2026-11-13: the wait after the last attempt pushed the answer to ~63 s,
  // past the browser's 65 s limit, so the browser then called the source itself).
  async function backOff(ms: number): Promise<boolean> {
    if (Date.now() + ms > deadline - 3_000) return false;
    await sleep(ms);
    return true;
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('u') || '';
  let target: URL;
  try { target = new URL(raw); } catch { return NextResponse.json({ error: 'u must be a full URL' }, { status: 400 }); }
  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname) || target.username || target.password || target.port) {
    return NextResponse.json({ error: 'Host not allowed' }, { status: 400 });
  }
  // Licence gate: refused before the cache, so nothing is served for Open-Meteo
  // unless a licensed route (commercial key or self-hosted) is configured.
  if (isOpenMeteoHost(target.hostname) && licensedOpenMeteoUrl(target.toString()) === null) {
    return NextResponse.json({ error: OPEN_METEO_DISABLED_MESSAGE, licence: 'open-meteo-not-licensed' }, { status: 451 });
  }
  const key = target.toString();
  const hit = cache.get(key);
  let out = hit && Date.now() - hit.at < DAY_MS ? hit : null;
  if (!out) {
    // Concurrent identical requests share one upstream call.
    let p = inflight.get(key);
    if (!p) {
      // Upstream calls (cache misses) are limited per client, so no one can
      // spend the sources' quotas or the paid key through this relay; one
      // analysis needs a few dozen (2026-10-30 audit).
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
      if (!limiter.check(RELAY_UPSTREAM_PER_MIN, `relay:${ip}`).success) {
        return NextResponse.json({ error: 'Too many requests; try again in a minute' }, { status: 429, headers: { 'Retry-After': '60' } });
      }
      // Licensed Open-Meteo access is spent only on this site's own pages.
      const sameSite = req.headers.get('sec-fetch-site') === 'same-origin' || req.headers.get('sec-fetch-site') === 'same-site';
      if (isOpenMeteoHost(target.hostname) && !sameSite) {
        return NextResponse.json({ error: 'Open-Meteo data is relayed only for this site’s own pages.' }, { status: 403 });
      }
      p = fetchWithRetry(upstreamUrl(target)!);
      inflight.set(key, p);
    }
    try { out = { at: Date.now(), ...(await p) }; } finally { inflight.delete(key); }
    if (out.status === 200 && out.body.length <= MAX_CACHED_BODY) {
      const old = cache.get(key);
      if (old) { cacheBytes -= old.body.length; cache.delete(key); }
      // Oldest entries go first until the new one fits.
      while (cache.size > 0 && (cache.size >= MAX_ENTRIES || cacheBytes + out.body.length > MAX_CACHE_BYTES)) {
        const oldestKey = cache.keys().next().value as string;
        cacheBytes -= cache.get(oldestKey)!.body.length;
        cache.delete(oldestKey);
      }
      cache.set(key, out);
      cacheBytes += out.body.length;
    }
  }
  return new NextResponse(out.body, {
    status: out.status,
    headers: {
      'Content-Type': out.type,
      'Cache-Control': out.status === 200 ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' : 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
