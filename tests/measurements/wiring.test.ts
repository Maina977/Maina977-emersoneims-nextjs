/**
 * The new routes are reachable: the middleware allow-list (guard 0f) passes
 * them, unknown instruments 404, and the sitemap and llms.txt list them.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { INSTRUMENT_SLUGS } from '@/lib/measurements';
import { instrumentLinksFor } from '@/lib/measurements/instrumentLinks';
import { REPAIR_ARTICLES } from '@/lib/repair-centre';

vi.setConfig({ testTimeout: 60_000 });

const ROUTES = ['/repair-centre/measurements', ...INSTRUMENT_SLUGS.map((s) => `/repair-centre/measurements/${s}`)];
type MW = (req: NextRequest) => Response;
let middleware: MW;
let ip = 0;
function call(p: string, ua: string): Response {
  ip++;
  return middleware(new NextRequest(`https://www.emersoneims.com${p}`, {
    headers: { 'user-agent': ua, 'x-forwarded-for': `10.9.${(ip >> 8) & 255}.${ip & 255}`, host: 'www.emersoneims.com' },
  }));
}
const UAS = {
  browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
};

beforeAll(async () => {
  middleware = (await import('@/middleware')).middleware as unknown as MW;
});

describe('middleware guard 0f', () => {
  it('passes every measurement route for a browser and for Googlebot', () => {
    for (const p of ROUTES) {
      for (const [who, ua] of Object.entries(UAS)) {
        const r = call(p, ua);
        expect(r.status, `${who} ${p}`).toBe(200);
        expect(r.headers.get('x-middleware-next'), `${who} ${p}`).toBe('1');
      }
    }
  });
  it('404s an unknown instrument and anything deeper', () => {
    for (const p of ['/repair-centre/measurements/not-an-instrument', '/repair-centre/measurements/clamp-meter/extra']) {
      expect(call(p, UAS.browser).status, p).toBe(404);
    }
  });
  it('still 404s unknown hubs and a real article under the wrong hub', () => {
    expect(call('/repair-centre/nonsense-hub', UAS.browser).status).toBe(404);
    expect(call('/repair-centre/measurements/generator-unstable-voltage', UAS.browser).status).toBe(404);
  });
  it('the inline allow-list equals the registry', () => {
    const src = readFileSync(path.join(process.cwd(), 'middleware.ts'), 'utf8');
    const m = /const OK_MEASUREMENT_INSTRUMENTS = new Set\(\[([\s\S]*?)\]\)/.exec(src)!;
    const listed = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
    expect(listed).toEqual([...INSTRUMENT_SLUGS].sort());
  });
});

describe('sitemap and llms.txt', () => {
  it('sitemap lists every measurement route once', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const urls = (await sitemap()).map((e) => new URL(e.url).pathname);
    for (const p of ROUTES) expect(urls.filter((u) => u === p).length, p).toBe(1);
  });
  it('llms.txt links every measurement route', () => {
    const llms = readFileSync(path.join(process.cwd(), 'public/llms.txt'), 'utf8');
    for (const p of ROUTES) expect(llms, p).toContain(`(https://www.emersoneims.com${p})`);
  });
});

describe('instrument-name mapping for repair-guide steps', () => {
  const slugs = (s: string) => instrumentLinksFor(s).map((l) => l.slug);
  it('maps the common instrument names', () => {
    expect(slugs('True-RMS multimeter')).toEqual(['digital-multimeter']);
    expect(slugs('DC clamp meter, with irradiance recorded')).toEqual(['clamp-meter', 'pv-tester']);
    expect(slugs('Two-pole voltage indicator and proving unit')).toEqual(['two-pole-voltage-tester']);
    expect(slugs('Insulation resistance tester at the voltage the motor manufacturer specifies')).toEqual(['insulation-resistance-tester']);
    expect(slugs('Infrared thermometer or thermal camera')).toEqual(['infrared-thermometer-and-thermal-camera']);
    expect(slugs('True-RMS multimeter and phase rotation tester')).toEqual(['digital-multimeter', 'power-quality-analyser']);
    expect(slugs('Battery load tester or impedance analyser')).toEqual(['battery-tester']);
    expect(slugs('Tachometer or power quality meter')).toEqual(['power-quality-analyser', 'frequency-meter-and-tachometer']);
    expect(slugs('Low-impedance mode, or a two-pole voltage indicator')).toEqual(['two-pole-voltage-tester', 'digital-multimeter']);
  });
  it('does not map the known traps', () => {
    expect(slugs('RCD or earth-leakage tester')).toEqual([]);
    expect(slugs('Refractometer or hydrometer')).toEqual([]); // coolant, in the overheating guide
    expect(slugs('Low-resistance ohmmeter')).toEqual([]);
    expect(slugs('Power quality meter or recorder')).toEqual(['power-quality-analyser']);
    expect(slugs('Inspection light')).toEqual([]);
  });
  it('builds hrefs under /repair-centre/measurements', () => {
    expect(instrumentLinksFor('Clamp meter')[0].href).toBe('/repair-centre/measurements/clamp-meter');
  });
  it('every link produced from every published guide step is a real page', () => {
    let n = 0;
    for (const a of REPAIR_ARTICLES) {
      for (const s of a.diagnosis) {
        for (const l of instrumentLinksFor(s.instrument)) {
          expect(INSTRUMENT_SLUGS, `${a.slug} step ${s.step}`).toContain(l.slug);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(50);
  });
});
