/**
 * /plant-equipment-oracle/3d-drawings is the first child page of the Plant Oracle
 * segment. The local site audit on 2026-12-13 (before any push) found it hard-404ing:
 * guard 0c 404s any two-segment path whose first segment is not in ROUTE_SEGMENTS.
 * The segment is now registered, and guard 0i lets through only its real child.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.setConfig({ testTimeout: 60_000 });

type MW = (req: NextRequest) => Response;
let middleware: MW;
let ip = 0;
function call(p: string, ua: string): Response {
  ip++;
  return middleware(new NextRequest(`https://www.emersoneims.com${p}`, {
    headers: { 'user-agent': ua, 'x-forwarded-for': `10.8.${(ip >> 8) & 255}.${ip & 255}`, host: 'www.emersoneims.com' },
  }));
}
const UAS = {
  browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
};

beforeAll(async () => {
  middleware = (await import('@/middleware')).middleware as unknown as MW;
});

describe('Plant Oracle routes through the middleware', () => {
  for (const [who, ua] of Object.entries(UAS)) {
    it(`serves the Oracle and its 3D drawings page to ${who}`, () => {
      for (const p of ['/plant-equipment-oracle', '/plant-equipment-oracle/3d-drawings', '/plant-equipment-oracle/ecm-simulator']) {
        const r = call(p, ua);
        expect(r.status, `${who} ${p}`).toBe(200);
        expect(r.headers.get('x-middleware-next'), `${who} ${p}`).toBe('1');
      }
    });
  }
  it('an invented child of the segment is a real 404, not a soft 404', () => {
    for (const p of ['/plant-equipment-oracle/nonsense', '/plant-equipment-oracle/forklift']) {
      expect(call(p, UAS.browser).status, p).toBe(404);
    }
  });
});
