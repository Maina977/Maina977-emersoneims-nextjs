/**
 * r39 gate, 14 Dec 2026: AquaScan gave Kitale (1.0000, 35.0000) a screening
 * score of 70/100 on one run and 78/100 on the next, with data-source
 * agreement "weak" then "strong" and data confidence 69% then 77%. Every
 * visible source line was identical.
 *
 * Measured root cause: the WPDx water-point registry (data.waterpointdata.org)
 * was called straight from the browser with a 12 s limit. When it timed out,
 * its ~250 water points dropped out of the nearby-wells evidence and the
 * score moved, with nothing on screen to say so. Blocking only that host in a
 * local run reproduced 78 / strong / 77% exactly; three normal runs gave 70.
 *
 * Fix: (1) the registry goes through the site's data relay (retries with
 * back-off, one-day cache, so repeat runs see the same records); (2) an
 * outage is reported in plain words instead of passing silently.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const WPDX = 'https://data.waterpointdata.org/resource/jfkt-jmqa.json?$where=within_circle(geocoded_column,1,35,50000)&$limit=250';

describe('WPDx goes through the data relay', () => {
  let realFetch: typeof globalThis.fetch;
  beforeEach(() => { vi.resetModules(); realFetch = globalThis.fetch; });
  afterEach(() => { globalThis.fetch = realFetch; window.fetch = realFetch; });

  it('the relay accepts the WPDx host and passes the answer through unchanged', async () => {
    let upstream = 0;
    globalThis.fetch = (async () => { upstream++; return new Response('[{"row_id":"1"}]', { status: 200, headers: { 'content-type': 'application/json' } }); }) as typeof fetch;
    const { GET } = await import('@/app/api/borehole/data-relay/route');
    const req = () => new NextRequest(`http://localhost/api/borehole/data-relay?u=${encodeURIComponent(WPDX)}`, { headers: { 'x-forwarded-for': '10.0.0.9' } });
    const a = await GET(req());
    expect(a.status).toBe(200);
    expect(await a.text()).toBe('[{"row_id":"1"}]');
    // Cached: the same request is answered without a second upstream call.
    const b = await GET(req());
    expect(await b.text()).toBe('[{"row_id":"1"}]');
    expect(upstream).toBe(1);
  });

  it('the browser layer sends WPDx requests to the relay, not to the host', async () => {
    const calls: string[] = [];
    window.fetch = (async (input: RequestInfo | URL) => {
      calls.push(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
      return new Response('[]', { status: 200 });
    }) as typeof window.fetch;
    const mod = await import('@/external/borehole-ai-engine/src/reliableFetch');
    mod.installReliableFetch();
    await window.fetch(WPDX);
    expect(calls).toHaveLength(1);
    expect(calls[0].startsWith('/api/borehole/data-relay?u=')).toBe(true);
    expect(decodeURIComponent(calls[0].slice('/api/borehole/data-relay?u='.length))).toBe(WPDX);
  });
});

describe('WPDx outcome is reported, never silent', () => {
  let realFetch: typeof globalThis.fetch;
  beforeEach(() => { vi.resetModules(); realFetch = globalThis.fetch; });
  afterEach(() => { globalThis.fetch = realFetch; });

  // Everything except WPDx answers "not found"; WPDx behaves as given.
  function stub(wpdx: () => Response | Promise<Response>) {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const u = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (u.includes('data.waterpointdata.org')) return wpdx();
      return new Response('[]', { status: 404 });
    }) as typeof fetch;
  }

  it('marks the registry unavailable when it does not answer', async () => {
    stub(() => { throw new Error('timed out'); });
    const { fetchNearbyBoreholeData } = await import('@/external/borehole-ai-engine/src/advancedHydroEngine');
    const wpdxSink = { status: 'not queried' as 'answered' | 'unavailable' | 'not queried' };
    await fetchNearbyBoreholeData(1, 35, { wpdxSink });
    expect(wpdxSink.status).toBe('unavailable');
  });

  it('marks the registry unavailable on a server error', async () => {
    stub(() => new Response('down', { status: 503 }));
    const { fetchNearbyBoreholeData } = await import('@/external/borehole-ai-engine/src/advancedHydroEngine');
    const wpdxSink = { status: 'not queried' as 'answered' | 'unavailable' | 'not queried' };
    await fetchNearbyBoreholeData(1, 35, { wpdxSink });
    expect(wpdxSink.status).toBe('unavailable');
  });

  it('marks it answered when it answers, even with no water points', async () => {
    stub(() => new Response('[]', { status: 200 }));
    const { fetchNearbyBoreholeData } = await import('@/external/borehole-ai-engine/src/advancedHydroEngine');
    const wpdxSink = { status: 'not queried' as 'answered' | 'unavailable' | 'not queried' };
    await fetchNearbyBoreholeData(1, 35, { wpdxSink });
    expect(wpdxSink.status).toBe('answered');
  });

  it('local-only mode does not claim an outage', async () => {
    stub(() => new Response('[]', { status: 200 }));
    const { fetchNearbyBoreholeData } = await import('@/external/borehole-ai-engine/src/advancedHydroEngine');
    const wpdxSink = { status: 'not queried' as 'answered' | 'unavailable' | 'not queried' };
    await fetchNearbyBoreholeData(1, 35, { localOnly: true, wpdxSink });
    expect(wpdxSink.status).toBe('not queried');
  });

  it('the analyser passes the sink and says so when the registry did not answer', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'external/borehole-ai-engine/src/boreholeAnalyzer.ts'), 'utf8');
    expect(src).toContain('fetchNearbyBoreholeData(effectiveLat!, effectiveLon!, { osmSink, wpdxSink })');
    expect(src).toMatch(/if \(nearbyWells && wpdxSink\.status !== 'answered'\) \{\s*fallbacksUsed\.push\('WPDx water-point registry: not available \(the service did not answer\)/);
  });
});
