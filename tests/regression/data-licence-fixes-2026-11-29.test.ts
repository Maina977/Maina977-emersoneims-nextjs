/**
 * FREE-DATA-SOURCES-2026-11-29.md items 4-8: Generator Oracle static map,
 * AquaScan Overpass via the server, IGRAC per-record licences, iron wording,
 * and the shared "Data sources" credit line. Network mocked throughout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { getStaticMapUrl, getOsmMapLink } from '@/lib/generator-oracle/locationService';
import { _resetOverpassForTests, OVERPASS_USER_AGENT } from '@/lib/data-sources/overpass';
import { parseIgracLicence, licencePermitsCommercialUse, _resetIgracLicenceCacheForTests } from '@/lib/data-sources/igracLicence';
import { dataSourcesLine, dataSources, SOURCE_CREDITS } from '@/lib/data-sources/attribution';
import { AQUASCAN_DATA_SOURCES_LINE } from '@/external/borehole-ai-engine/src/dataSourcesCredit';
import { computeWaterChemistry } from '@/external/borehole-ai-engine/src/engineeringCalcs';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
/** Source text without comment lines (comments may explain what was removed). */
const code = (file: string) => readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
let ipN = 0;
const post = (url: string, body: unknown) => new NextRequest(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.19.0.${++ipN}` }, body: JSON.stringify(body) });

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('item 4: Generator Oracle no longer uses the discontinued staticmap.openstreetmap.de', () => {
  it('getStaticMapUrl degrades to null; getOsmMapLink opens openstreetmap.org', () => {
    expect(getStaticMapUrl(-1.2921, 36.8219)).toBeNull();
    expect(getOsmMapLink(-1.2921, 36.8219)).toBe('https://www.openstreetmap.org/?mlat=-1.29210&mlon=36.82190#map=15/-1.29210/36.82190');
    expect(code('lib/generator-oracle/locationService.ts')).not.toMatch(/staticmap\.openstreetmap\.de/);
  });
  it('the Nominatim address in LocationCapture carries the OSM credit', () => {
    const src = readFileSync('components/generator-oracle/LocationCapture.tsx', 'utf8');
    expect(src).toMatch(/SOURCE_CREDITS\.osm\.text/);
    expect(src).toMatch(/SOURCE_CREDITS\.osm\.url/);
    expect(SOURCE_CREDITS.osm.url).toBe('https://www.openstreetmap.org/copyright');
  });
});

describe('item 5: AquaScan Overpass calls go through the server client', () => {
  beforeEach(() => _resetOverpassForTests());
  // 2026-12-03: Overpass refused the Vercel server region, so the engine now uses the shared browser
  // lookup (fixed query, browser first, this route as backup): osm-water-points-browser-2026-12-03.test.ts.
  it('the engine builds no Overpass query itself; both lookups use the shared fixed-query helper', () => {
    const src = code('external/borehole-ai-engine/src/advancedHydroEngine.ts');
    expect(src).not.toMatch(/overpass-api\.de|\/api\/interpreter|\[out:json\]/);
    expect(src.match(/fetchOsmWaterPoints\(\[/g)?.length).toBe(2);
  });
  it('route: builds the query itself, sends the identifying User-Agent, returns elements + OSM credit', async () => {
    const spy = vi.fn(async () => json({ elements: [{ type: 'node', id: 7, lat: -1.3, lon: 36.8, tags: { man_made: 'water_well', depth: '120' } }, { type: 'way', id: 9 }] }));
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/aquascan/osm-water-points/route');
    const res = await POST(post('https://site.test/api/aquascan/osm-water-points', { bbox: [-1.75, 36.37, -0.85, 37.27], set: 'water-points' }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.elements).toEqual([{ id: 7, lat: -1.3, lon: 36.8, tags: { man_made: 'water_well', depth: '120' } }]);
    expect(j.attribution).toMatch(/© OpenStreetMap contributors/);
    const [, init] = spy.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['User-Agent']).toBe(OVERPASS_USER_AGENT);
    const q = decodeURIComponent(String(init.body).replace(/^data=/, ''));
    expect(q).toContain('node["natural"="spring"](-1.7500,36.3700,-0.8500,37.2700);');
  });
  it('route: rejects Overpass QL, oversized or malformed boxes and unknown sets before any request', async () => {
    const spy = vi.fn();
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/aquascan/osm-water-points/route');
    for (const bad of [
      { bbox: [-1.75, 36.37, -0.85] },
      { bbox: [-3, 36, 0, 37] },
      { bbox: [-0.85, 36.37, -1.75, 37.27] },
      { bbox: ['-1);node(1);out;(', 36, -1, 37] },
      { bbox: [-1.75, 36.37, -0.85, 37.27], set: 'everything' },
    ]) expect((await POST(post('https://site.test/x', bad))).status, JSON.stringify(bad)).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });
  it('route: no Overpass server answers → 503 SERVICE UNAVAILABLE, not an empty list', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 504 })));
    const { POST } = await import('@/app/api/aquascan/osm-water-points/route');
    const res = await POST(post('https://site.test/x', { bbox: [-1.75, 36.37, -0.85, 37.27] }));
    expect(res.status).toBe(503);
    expect((await res.json()).status).toBe('SERVICE UNAVAILABLE');
  });
});

describe('item 6: IGRAC GGIS records carry their licence; unlicensed ones are dropped', () => {
  const page = (sel: string) => `<tr><td>License </td><td><div class="input"><select name="license" disabled id="id_license"> <option value="">---------</option> ${sel} </select></div></td></tr>`;
  beforeEach(() => _resetIgracLicenceCacheForTests());
  it('reads the selected licence from a GGIS record page; the placeholder means none stated', () => {
    expect(parseIgracLicence(page('<option value="7" selected>Attribution 4.0 International (CC BY 4.0)</option> <option value="5">Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)</option>'))).toBe('Attribution 4.0 International (CC BY 4.0)');
    expect(parseIgracLicence(page('<option value="7">Attribution 4.0 International (CC BY 4.0)</option>'))).toBeNull();
    expect(parseIgracLicence('<html>no licence field</html>')).toBeNull();
    expect(licencePermitsCommercialUse('Attribution 4.0 International (CC BY 4.0)')).toBe(true);
    expect(licencePermitsCommercialUse('Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)')).toBe(false);
  });
  it('fetchIgracWells: shows the licence per record, drops none-stated, unreadable and non-commercial records', async () => {
    const wfs = { features: [1, 2, 3, 4].map((id) => ({ geometry: { coordinates: [36.82 + id * 0.01, -1.29] }, properties: { id: 1000 + id, ggis_uid: `uid-${id}`, name: `BH-${id}`, groundwater_level_data: 1 } })) };
    const licencePages: Record<number, string> = {
      1001: page('<option value="7" selected>Attribution 4.0 International (CC BY 4.0)</option>'),
      1002: page('<option value="7">Attribution 4.0 International (CC BY 4.0)</option>'),
      1003: page('<option value="4" selected>Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)</option>'),
    };
    const routeCalls: unknown[] = [];
    const { POST } = await import('@/app/api/aquascan/igrac-licences/route');
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = String(u);
      if (url.startsWith('https://ggis.un-igrac.org/geoserver/')) return json(wfs);
      if (url === '/api/aquascan/igrac-licences') { routeCalls.push(JSON.parse(String(init?.body))); return POST(post('https://site.test/api/aquascan/igrac-licences', JSON.parse(String(init?.body)))); }
      const m = /\/groundwater\/record\/(\d+)\/$/.exec(url);
      if (m) return licencePages[+m[1]] ? new Response(licencePages[+m[1]], { status: 200 }) : new Response('', { status: 502 });
      return new Response('', { status: 599 });
    }));
    const { fetchIgracWells, igracLicenceSummary } = await import('@/external/borehole-ai-engine/src/openGroundwaterData');
    const wells = await fetchIgracWells(-1.29, 36.82, 50);
    expect(routeCalls).toEqual([{ ids: [1001, 1002, 1003, 1004] }]);
    expect(wells?.map((w) => [w.name, w.licence])).toEqual([['BH-1', 'Attribution 4.0 International (CC BY 4.0)']]);
    expect(igracLicenceSummary(wells!)).toBe('CC BY 4.0 (1)');
  });
  it('route validates ids', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const { POST } = await import('@/app/api/aquascan/igrac-licences/route');
    for (const bad of [{}, { ids: [] }, { ids: [1.5] }, { ids: Array.from({ length: 26 }, (_, i) => i + 1) }, { ids: ['../x'] }]) {
      expect((await POST(post('https://site.test/x', bad))).status).toBe(400);
    }
  });
});

describe('item 7: 0.3 mg/L iron is an acceptability threshold, not a WHO guideline', () => {
  it('engine wording', () => {
    for (const f of ['boreholeAnalyzer.ts', 'engineeringCalcs.ts', 'governingSummary.ts', 'waterQualityAnalyzer.ts']) {
      const src = readFileSync(`external/borehole-ai-engine/src/${f}`, 'utf8');
      expect(src, f).not.toMatch(/WHO guideline \(0\.3|0\.3 mg\/L WHO|Iron', 'iron', 'mg\/L', 'limit 0\.3/);
    }
    const r = computeWaterChemistry({ pH: 7, temperature_C: 25, tds_mgL: 400, iron_mgL: 0.5, dissolvedOxygen_mgL: 5 });
    const iron = r.treatmentRequired.find((t) => /Iron treatment/.test(t));
    expect(iron).toMatch(/acceptability threshold: taste and staining; not a health limit/);
    expect(iron).not.toMatch(/WHO guideline/);
  });
});

describe('item 8: one consistent "Data sources" credit line', () => {
  it('fixed order, each source once, licence-required wording', () => {
    expect(dataSourcesLine(['osm', 'nasaPower', 'osm'])).toBe('Data sources: Data from the NASA POWER Project, NASA Langley Research Center (no NASA endorsement implied); © OpenStreetMap contributors.');
    expect(dataSourcesLine([])).toBe('');
    expect(dataSources(['metNorway']).credits[0]).toMatchObject({ key: 'metNorway', licence: 'CC BY 4.0 / NLOD 2.0' });
  });
  it('the AquaScan report/page line covers every credited open dataset it queries', () => {
    for (const t of ['NASA POWER', 'Copernicus WorldDEM-30', 'do not incur any liability', '© OpenStreetMap contributors', 'SoilGrids 2.0', 'WPdx', 'IGRAC', 'Macrostrat', 'Natural Environment Research Council', 'G3P', 'ORNL DAAC']) {
      expect(AQUASCAN_DATA_SOURCES_LINE, t).toContain(t);
    }
    expect(readFileSync('external/borehole-ai-engine/src/reportGenerator.ts', 'utf8')).toMatch(/doc\.splitTextToSize\(AQUASCAN_DATA_SOURCES_LINE, pw\)/);
    expect(readFileSync('external/borehole-ai-engine/src/index.tsx', 'utf8')).toMatch(/\{AQUASCAN_DATA_SOURCES_LINE\}/);
  });
});
