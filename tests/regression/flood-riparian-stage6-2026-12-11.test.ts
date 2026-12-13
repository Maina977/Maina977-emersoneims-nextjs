/**
 * Building Suite Pro stage 6 (directive v2, 2026-12-11): flood rating HIGH / MODERATE / LOW MAPPED / UNKNOWN
 * from separate evidence, the Kenyan riparian rules, OSM distances to the nearest point of a line, and the
 * route that joins them. Expected values worked by hand (shown next to each).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { rateFlood, type FloodEvidenceInput } from '@/lib/flood/floodEvidence';
import { riparianFor, RULES, CONFIRM_WITHIN_M, type NearbyWater } from '@/lib/flood/riparianLaw';
import { classify, pointSegmentM, waterFromElements, waterQuery } from '@/lib/flood/nearbyWater';
import type { GlofasPoint } from '@/lib/data-sources/glofasHazard';
import type { GswPoint } from '@/lib/data-sources/globalSurfaceWater';

const dry: GlofasPoint = { status: 'ok', tile: 'N0_E30', depthM: { 20: null, 100: null, 500: null }, permanentWater: false, spurious: false };
const noWater: GswPoint = { status: 'ok', occurrencePct: 0, everWater: false };
const base: FloodEvidenceInput = { modelled: dry, observed: noWater, history: { status: 'checked', events: [] }, groundElevationM: 1600 };
const viirs = { source: 'UNOSAT', event: 'FL20240426KEN', sensor: 'NOAA-VIIRS (375 m)', date: '24-28 Apr 2024' };
const s2 = { source: 'UNOSAT', event: 'FL20240426KEN', sensor: 'Sentinel-2', date: '29 Apr 2024' };

describe('flood rating from separate evidence', () => {
  it('all sources answered, all dry, inland → LOW MAPPED (and it says what is not mapped)', () => {
    const r = rateFlood(base);
    expect(r.rating).toBe('LOW MAPPED');
    expect(r.basis[0]).toMatch(/Small streams, rain-on-ground and drainage flooding are not mapped/);
    expect(r.lines.map((l) => l.key)).toEqual(['modelled', 'observed', 'history', 'coastal', 'pluvial']);
  });
  it('wet in the 1-in-20 → HIGH, with the modelled depth', () => {
    const r = rateFlood({ ...base, modelled: { ...dry, depthM: { 20: 0.529, 100: 0.737, 500: 0.908 } } as GlofasPoint });
    expect(r.rating).toBe('HIGH');
    expect(r.basis[0]).toMatch(/1-in-20-year river flood \(5 % or more chance each year\), about 0\.53 m deep/);
  });
  it('dry in the 1-in-20, wet in the 1-in-100 → MODERATE (1-5 % a year)', () => {
    const r = rateFlood({ ...base, modelled: { ...dry, depthM: { 20: null, 100: 0.31, 500: 0.6 } } as GlofasPoint });
    expect(r.rating).toBe('MODERATE');
    expect(r.basis[0]).toMatch(/roughly 1-5 % chance each year/);
  });
  it('wet only in the 1-in-500 → still LOW MAPPED, with the 0.2-1 % band stated', () => {
    const r = rateFlood({ ...base, modelled: { ...dry, depthM: { 20: null, 100: null, 500: 0.2 } } as GlofasPoint });
    expect(r.rating).toBe('LOW MAPPED');
    expect(r.lines[0].finding).toMatch(/0\.2-1 % chance each year/);
  });
  it('a model area flagged spurious can never be LOW MAPPED', () => {
    const r = rateFlood({ ...base, modelled: { ...dry, spurious: true } as GlofasPoint });
    expect(r.rating).toBe('UNKNOWN');
    expect(r.lines[0].status).toBe('unreliable');
  });
  it('each failed or missing source on its own turns an all-dry result into UNKNOWN, never LOW', () => {
    const variants: Partial<FloodEvidenceInput>[] = [
      { modelled: { status: 'failed', reason: 'HTTP 503' } },
      { modelled: { status: 'no-tile' } },
      { observed: { status: 'failed', reason: 'timeout' } },
      { observed: { status: 'no-data' } },
      { groundElevationM: null },
    ];
    for (const v of variants) {
      const r = rateFlood({ ...base, ...v });
      expect(r.rating, JSON.stringify(v)).toBe('UNKNOWN');
      expect(r.basis[0]).toMatch(/a missing source never counts as "low"/);
      expect(r.missing.length).toBe(1);
    }
  });
  it('the mapped-event layer is positive-only: being outside it, or outside Kenya, does not block LOW MAPPED', () => {
    expect(rateFlood({ ...base, history: { status: 'outside-coverage' } }).rating).toBe('LOW MAPPED');
  });
  it('low coastal land (under 10 m) is UNKNOWN when everything else is dry: sea flooding is not modelled', () => {
    const r = rateFlood({ ...base, groundElevationM: 6 });
    expect(r.rating).toBe('UNKNOWN');
    expect(r.lines.find((l) => l.key === 'coastal')!.status).toBe('not assessed');
    expect(rateFlood({ ...base, groundElevationM: 10 }).rating).toBe('LOW MAPPED'); // 10 m is not "under 10 m"
  });
  it('positive evidence still counts when another source failed (scoped partial result)', () => {
    const r = rateFlood({ ...base, observed: { status: 'failed', reason: 'x' }, modelled: { ...dry, depthM: { 20: 1.2, 100: 1.5, 500: 2 } } as GlofasPoint });
    expect(r.rating).toBe('HIGH');
    expect(r.missing).toEqual(['observed surface water (service did not answer)']);
  });
  it('satellite water on the spot: 1 % or more → HIGH; detected but under 1 % → MODERATE; 90 % or more → open water', () => {
    expect(rateFlood({ ...base, observed: { status: 'ok', occurrencePct: 1, everWater: true } }).rating).toBe('HIGH');
    expect(rateFlood({ ...base, observed: { status: 'ok', occurrencePct: 0, everWater: true } }).rating).toBe('MODERATE');
    const lake = rateFlood({ ...base, observed: { status: 'ok', occurrencePct: 99, everWater: true } });
    expect(lake.openWater).toBe(true);
    expect(lake.basis[0]).toMatch(/lies in open water \(water in 99 %/);
  });
  it('mapped flood events: a Sentinel-2 extent → HIGH; a VIIRS (375 m) extent alone → MODERATE', () => {
    expect(rateFlood({ ...base, history: { status: 'checked', events: [s2] } }).rating).toBe('HIGH');
    const v = rateFlood({ ...base, history: { status: 'checked', events: [viirs] } });
    expect(v.rating).toBe('MODERATE');
    expect(v.basis[0]).toMatch(/375 m pixels/);
    expect(rateFlood({ ...base, history: { status: 'checked', events: [viirs, s2] } }).rating).toBe('HIGH');
  });
  it('HIGH outranks MODERATE when both are present', () => {
    const r = rateFlood({ ...base, history: { status: 'checked', events: [viirs] }, modelled: { ...dry, depthM: { 20: 0.4, 100: 0.6, 500: 0.8 } } as GlofasPoint });
    expect(r.rating).toBe('HIGH');
  });
});

describe('riparian rules (Water (Resources) Regulations 2025, Survey Regulations 1994, planning handbook 2025)', () => {
  const w = (kind: NearbyWater['kind'], distanceM: number, name: string | null = null): NearbyWater => ({ kind, distanceM, name, osmTag: 'test' });
  it('the regulation texts carry the Gazette numbers (hand-checked against L.N. 58/2025 reg. 91)', () => {
    expect(RULES.wrWatercourse.text).toMatch(/minimum of 10 metres, or the full width of the watercourse, up to a maximum of 30 metres/);
    expect(RULES.wrWatercourse.text).toMatch(/top edge of the bank and applies to seasonal and perennial watercourses/);
    expect(RULES.wrLake.text).toMatch(/2 metres vertical height or 30 metres horizontal distance, whichever is less, from the highest recorded water level/);
    expect(RULES.wrSpring.text).toMatch(/radius of 3 to 15 metres/);
    expect(RULES.wrOcean.text).toMatch(/2 metres vertical height or 30 metres horizontal distance from the high-water mark, whichever is less/);
    expect(RULES.surveyCoast.text).toMatch(/not less than 60 metres/);
    expect(RULES.surveyTidal.text).toMatch(/not less than 30 metres/);
    expect(RULES.handbookLake.text).toMatch(/not less than 100 m/);
    expect(RULES.handbookOcean.text).toMatch(/300 m/);
    expect(RULES.emca.text).toMatch(/set no reserve width/);
    expect(RULES.handbookRiver.status).toBe('planning guideline');
  });
  it('screening distances: widest figure for that kind of water + 70 m map allowance', () => {
    expect(CONFIRM_WITHIN_M).toMatchObject({ watercourse: 100, 'lake or reservoir': 170, ocean: 370, spring: 85 });
  });
  it('a river 40 m away → confirm on site, with the watercourse rules and the proscribed activities', () => {
    const r = riparianFor({ status: 'ok', water: [w('watercourse', 40, 'Nairobi River')] }, true);
    expect(r.status).toBe('confirm on site');
    expect(r.headline).toMatch(/Nairobi River \(watercourse\) about 40 m from the point/);
    expect(r.rules.map((x) => x.key)).toEqual(['wrWatercourse', 'handbookRiver', 'emca', 'wrProscribed', 'wrOwnership']);
    expect(r.steps.length).toBe(4);
  });
  it('different kinds of water get different instruments, never one buffer', () => {
    const lake = riparianFor({ status: 'ok', water: [w('lake or reservoir', 150)] }, true);
    expect(lake.status).toBe('confirm on site'); // within 170 m
    expect(lake.rules.map((x) => x.key)).toContain('surveyLake');
    const sea = riparianFor({ status: 'ok', water: [w('ocean', 350)] }, true);
    expect(sea.rules.map((x) => x.key)).toEqual(expect.arrayContaining(['wrOcean', 'surveyCoast', 'handbookOcean']));
    const river101 = riparianFor({ status: 'ok', water: [w('watercourse', 101)] }, true);
    expect(river101.status).toBe('outside screening distance');
  });
  it('lookup failed and nothing mapped are kept apart', () => {
    expect(riparianFor({ status: 'failed' }, true).status).toBe('lookup failed');
    const none = riparianFor({ status: 'ok', water: [] }, true);
    expect(none.status).toBe('none mapped');
    expect(none.headline).toMatch(/seasonal watercourses too/);
  });
  it('outside Kenya no Kenyan rules are listed', () => {
    const r = riparianFor({ status: 'ok', water: [w('watercourse', 20)] }, false);
    expect(r.rules).toEqual([]);
    expect(r.headline).toMatch(/rules listed are Kenyan/);
  });
});

describe('OpenStreetMap water: kinds and distances to the nearest point', () => {
  it('classifies the tags the regulations distinguish', () => {
    expect(classify({ waterway: 'river' })).toBe('watercourse');
    expect(classify({ waterway: 'stream' })).toBe('watercourse');
    expect(classify({ waterway: 'tidal_channel' })).toBe('tidal watercourse');
    expect(classify({ waterway: 'ditch' })).toBe('artificial channel');
    expect(classify({ natural: 'water', water: 'reservoir' })).toBe('lake or reservoir');
    expect(classify({ natural: 'water', water: 'river' })).toBe('watercourse');
    expect(classify({ natural: 'coastline' })).toBe('ocean');
    expect(classify({ natural: 'spring' })).toBe('spring');
    expect(classify({ natural: 'wetland' })).toBe('wetland');
    expect(classify({ highway: 'primary' })).toBeNull();
  });
  it('point-to-segment distance: 0.001 deg of longitude at the equator = 111.32 m', () => {
    expect(pointSegmentM({ lat: 0, lon: 0 }, { lat: -1, lon: 0.001 }, { lat: 1, lon: 0.001 })).toBeCloseTo(111.32, 1);
    expect(pointSegmentM({ lat: 0, lon: 0 }, { lat: 0.001, lon: 0.001 }, { lat: 0.002, lon: 0.001 })).toBeCloseTo(Math.hypot(111.32, 111.32), 1);
  });
  it('a long river is measured at the bank beside the site, not at the middle of the way (the old "out center" error)', () => {
    // A river running north-south 50 m east of the point, from 3 km south to 9 km north: its centre is 3 km away.
    const lon50 = 50 / 111320;
    const river = { type: 'way' as const, tags: { waterway: 'river', name: 'TEST River' }, geometry: [{ lat: -0.027, lon: lon50 }, { lat: 0.081, lon: lon50 }] };
    const [r] = waterFromElements({ lat: 0, lon: 0 }, [river]);
    expect(r.distanceM).toBe(50);
  });
  it('a point inside a closed lake outline is at distance 0; clipped geometry (nulls) is split, not joined', () => {
    const d = 0.001;
    const lake = { type: 'way' as const, tags: { natural: 'water', water: 'lake' }, geometry: [{ lat: -d, lon: -d }, { lat: -d, lon: d }, { lat: d, lon: d }, { lat: d, lon: -d }, { lat: -d, lon: -d }] };
    expect(waterFromElements({ lat: 0, lon: 0 }, [lake])[0].distanceM).toBe(0);
    const clipped = { type: 'way' as const, tags: { waterway: 'stream' }, geometry: [{ lat: 0.01, lon: -0.01 }, null, { lat: 0.01, lon: 0.01 }] };
    // two separate one-point runs, each about 1,574 m away; joining them would have passed 1,113 m away
    expect(waterFromElements({ lat: 0, lon: 0 }, [clipped])[0].distanceM).toBe(1574);
  });
  it('the query asks for clipped geometry (out geom(bbox)) and every kind of water', () => {
    const q = waterQuery(-1.29, 36.82);
    expect(q).toMatch(/out geom\(-1\.30\d+,36\.80\d+,-1\.27\d+,36\.83\d+\);$/);
    for (const k of ['waterway', 'natural"="water', 'coastline', 'spring', 'wetland']) expect(q).toContain(k);
    expect(q).not.toMatch(/out center/);
  });
});

describe('flood route (sources mocked at module level; byte-level reading is covered in flood-sources-2026-12-11)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.doUnmock('@/lib/data-sources/glofasHazard'); vi.doUnmock('@/lib/data-sources/globalSurfaceWater'); vi.doUnmock('@/lib/data-sources/elevation'); vi.doUnmock('@/lib/flood/nearbyWater'); vi.doUnmock('@/lib/data-sources/nasaPower'); });
  async function route(o: { modelled: GlofasPoint; observed: GswPoint; elevation: number | null; water: { status: 'ok'; water: NearbyWater[] } | { status: 'failed' }; rain: boolean }, lat = -1.29, lng = 36.82) {
    vi.resetModules();
    vi.stubEnv('OPEN_METEO_API_KEY', '');
    vi.doMock('@/lib/data-sources/glofasHazard', () => ({ glofasAt: async () => o.modelled }));
    vi.doMock('@/lib/data-sources/globalSurfaceWater', () => ({ surfaceWaterAt: async () => o.observed }));
    vi.doMock('@/lib/data-sources/elevation', () => ({ fetchPointElevation: async () => (o.elevation == null ? null : { elevationM: o.elevation, source: 'Copernicus DEM GLO-30 (TEST)' }) }));
    vi.doMock('@/lib/flood/nearbyWater', () => ({ nearbyWater: async () => o.water }));
    vi.doMock('@/lib/data-sources/nasaPower', () => ({ fetchNasaPowerPrecipitation: async () => (o.rain ? { annual: 900, maxDaily: 61.2, extremeDays: 1, source: 'NASA POWER (TEST)' } : null) }));
    const { GET } = await import('@/app/api/building/flood/route');
    const { NextRequest } = await import('next/server');
    const r = await GET(new NextRequest(`http://x/api/building/flood?lat=${lat}&lng=${lng}`));
    return { status: r.status, cc: r.headers.get('Cache-Control'), j: await r.json() };
  }
  const river = { status: 'ok' as const, water: [{ kind: 'watercourse' as const, distanceM: 35, name: 'TEST stream', osmTag: 'waterway=stream' }] };

  it('Nairobi, all dry, stream 35 m away → LOW MAPPED flood rating AND confirm-on-site riparian result, kept apart', async () => {
    const { status, j } = await route({ modelled: dry, observed: noWater, elevation: 1661, water: river, rain: true });
    expect(status).toBe(200);
    expect(j.data.rating).toBe('LOW MAPPED');
    expect(j.data.riparian.status).toBe('confirm on site');
    expect(j.data.riparian.rules[0].provision).toBe('reg. 91(2)-(4)');
    expect(j.data.rainfall).toMatchObject({ annualMm: 900, role: 'context only; not used in the rating' });
    expect(j.data.dataSourcesCredit).toMatch(/Global river flood hazard maps v2\.1\.2/);
    expect(j.data.dataSourcesCredit).toMatch(/Global Surface Water v1\.5, EC JRC\/Google/);
    expect(j.data.dataSourcesCredit).toMatch(/Kenya Red Cross Society/);
    expect(j.data.dataSourcesCredit).toMatch(/UNOSAT/);
    expect(j.data).not.toHaveProperty('riskScore');
    expect(JSON.stringify(j.data)).not.toMatch(/Zone (AE|A|X)|insurance|Pile foundation|0\.6 ?m/i);
  });
  it('every source down → 200 with UNKNOWN (not a 503, not LOW); rainfall absent does not block a rating', async () => {
    const down = await route({ modelled: { status: 'failed', reason: 'offline' }, observed: { status: 'failed', reason: 'offline' }, elevation: null, water: { status: 'failed' }, rain: false });
    expect(down.status).toBe(200);
    expect(down.j.data.rating).toBe('UNKNOWN');
    expect(down.j.data.riparian.status).toBe('lookup failed');
    expect(down.j.data.missing.length).toBe(3);
    const noRain = await route({ modelled: dry, observed: noWater, elevation: 1661, water: { status: 'ok', water: [] }, rain: false });
    expect(noRain.j.data.rating).toBe('LOW MAPPED');
    expect(noRain.j.data.rainfall).toBeNull();
    expect(noRain.j.data.dataSourcesCredit).not.toMatch(/NASA/);
  });
  it('Mombasa island point lies in the UNOSAT VIIRS Nov 2023 extent → MODERATE even with dry models (real extent file)', async () => {
    const { j } = await route({ modelled: dry, observed: noWater, elevation: 14, water: { status: 'ok', water: [] }, rain: true }, -4.04, 39.67);
    expect(j.data.rating).toBe('MODERATE');
    expect(j.data.basis[0]).toMatch(/UNOSAT FL20231124KEN \(NOAA-VIIRS \(375 m\), 19-23 Nov 2023\)/);
  });
  it('a complete answer may be edge-cached; any missing source makes it no-store (an outage must not be served as the result)', async () => {
    const full = await route({ modelled: dry, observed: noWater, elevation: 1661, water: river, rain: true });
    expect(full.cc).not.toBe('no-store');
    for (const o of [
      { modelled: { status: 'failed', reason: 'timeout' } as GlofasPoint },
      { observed: { status: 'failed', reason: 'timeout' } as GswPoint },
      { water: { status: 'failed' } as const },
      { elevation: null },
      { rain: false },
    ]) {
      const r = await route({ modelled: dry, observed: noWater, elevation: 1661, water: river, rain: true, ...o });
      expect(r.status).toBe(200);
      expect(r.cc).toBe('no-store');
    }
  });
  it('invalid coordinates → 400', async () => {
    const { status } = await route({ modelled: dry, observed: noWater, elevation: 1, water: river, rain: true }, 95, 36);
    expect(status).toBe(400);
  });
});

describe('flood check component', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('shows the rating, the separate evidence, the riparian rules and offers a report download', async () => {
    const data = {
      rating: 'HIGH', basis: ['Modelled as flooded in a 1-in-20-year river flood (5 % or more chance each year), about 0.53 m deep in that flood.'], missing: [],
      evidence: [{ key: 'modelled', title: 'Modelled river flooding', status: 'positive', finding: 'Wet in the 1-in-20-year flood (0.53 m).', source: 'GloFAS' }],
      openWater: false,
      riparian: { headline: 'Mapped water close by: TEST River (watercourse) about 40 m from the point.', status: 'confirm on site', nearest: [{ kind: 'watercourse', distanceM: 40, name: 'TEST River', osmTag: 'waterway=river' }], rules: [{ key: 'wrWatercourse', ...RULES.wrWatercourse }], steps: ['Have a licensed surveyor locate the top edge of the bank.'], version: 'v' },
      ground: { elevationM: 40, source: 'Copernicus DEM' }, rainfall: null, advice: ['Get the local flood history before buying or designing.'], limitations: ['TEST limit'], method: 'TEST method.', version: 'flood-evidence 1.0.0', dataSourcesCredit: 'Data sources: TEST.', credits: [],
    };
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: true, data }))));
    const { default: FloodRiparianCheck } = await import('@/components/building-suite/FloodRiparianCheck');
    render(createElement(FloodRiparianCheck));
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '-2.24585' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '40.114168' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check flood risk' }));
    await waitFor(() => expect(screen.getByText('Flood rating: HIGH')).toBeTruthy());
    expect(screen.getByTestId('riparian-result').textContent).toMatch(/Water \(Resources\) Regulations, 2025 \(L\.N\. 58\/2025\), reg\. 91\(2\)-\(4\)/);
    expect(screen.getByRole('button', { name: /Download the screening report/ })).toBeTruthy();
  });
  it('the report is self-contained HTML with the rating, evidence table, rules and credits, and escapes text', async () => {
    const { floodReportHtml } = await import('@/components/building-suite/FloodRiparianCheck');
    const html = floodReportHtml({
      rating: 'UNKNOWN', basis: ['No rating <script>'], missing: ['modelled river flooding (service did not answer)'], evidence: [], openWater: false,
      riparian: { headline: 'h', status: 'none mapped', nearest: [], rules: [], steps: [], version: 'riparian-law 1.0.0' },
      ground: null, rainfall: null, advice: ['a'], limitations: ['l'], method: 'm', version: 'flood-evidence 1.0.0', dataSourcesCredit: 'Data sources: X.', credits: [],
    }, -1.29, 36.82, new Date('2026-12-11T13:00:00Z'));
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).toMatch(/Flood rating: UNKNOWN/);
    expect(html).toMatch(/Screened 2026-12-11 13:00 UTC/);
    expect(html).toContain('No rating &lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toMatch(/not a flood study or a legal opinion/);
  });
});
