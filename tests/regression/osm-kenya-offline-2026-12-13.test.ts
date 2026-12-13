/**
 * Offline Kenya OpenStreetMap indexes (2026-12-13). overpass-api.de answered the office IP
 * "permanently banned" and both public mirrors failed with a database error, so the flood and
 * riparian check, site analysis (amenities, roads, taps, poles, manholes) and AquaScan's
 * water points now read extracts built from Geofabrik's Kenya file. No service is called.
 *
 * Fixture values are hand-made so every expected number can be checked by hand:
 * at the equator 1e-3 degree of latitude = 111.32 m.
 */
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { insideKenyaExtract, metresToExtractEdge, circleInsideKenyaExtract } from '@/lib/osm/kenyaCoverage';
import { decodeLine, lineDistanceM, tileFeatures, _resetKenyaTiles, type TileFeature } from '@/lib/osm/kenyaTiles';
import { waterFromTile, nearbyWaterOffline } from '@/lib/flood/nearbyWater';
import { boxInsideKenya } from '@/lib/data-sources/osmWaterPoints';

// lat, lon pairs -> delta-encoded 1e-6 degree (the builder's format).
const enc = (pts: [number, number][]) => {
  const out: number[] = []; let pl = 0, po = 0;
  pts.forEach(([la, lo], i) => { const a = Math.round(la * 1e6), b = Math.round(lo * 1e6); out.push(i ? a - pl : a, i ? b - po : b); pl = a; po = b; });
  return out;
};

describe('Kenya extract outline (Geofabrik kenya.poly) replaces the rectangle', () => {
  it('Kenyan towns are inside', () => {
    for (const [lat, lon] of [[-1.2921, 36.8219], [-4.0435, 39.6682], [-0.0917, 34.768], [3.1167, 35.6], [-0.4532, 39.6461]]) expect(insideKenyaExtract(lat, lon)).toBe(true);
  });
  it('places inside the old rectangle but in neighbouring countries are outside', () => {
    expect(insideKenyaExtract(-3.3869, 36.683)).toBe(false); // Arusha, Tanzania
    expect(insideKenyaExtract(1.08, 34.175)).toBe(false); // Mbale, Uganda (35 km outside the outline)
    expect(insideKenyaExtract(4.75, 35.5)).toBe(false); // beyond the outline's northern limit, 4.63 N
    expect(insideKenyaExtract(-3.35, 37.34)).toBe(false); // Moshi, Tanzania
  });
  it('a circle must lie wholly inside: Nairobi with 10 km yes; Namanga (1.3 km from the outline) with 2 km no', () => {
    expect(metresToExtractEdge(-1.2921, 36.8219)).toBeGreaterThan(100000);
    expect(circleInsideKenyaExtract(-1.2921, 36.8219, 10000)).toBe(true);
    expect(circleInsideKenyaExtract(-2.545, 36.79, 2000)).toBe(false);
  });
  it('AquaScan water-point boxes: Nairobi box inside; a box over Arusha (inside the old rectangle) is not', () => {
    expect(boxInsideKenya([-1.30, 36.81, -1.28, 36.83])).toBe(true);
    expect(boxInsideKenya([-3.40, 36.67, -3.37, 36.70])).toBe(false);
  });
});

describe('tile decoding and distances', () => {
  it('delta decoding restores the points', () => {
    expect(decodeLine(enc([[-1.2, 36.8], [-1.201, 36.8015]]))).toEqual([{ lat: -1.2, lon: 36.8 }, { lat: -1.201, lon: 36.8015 }]);
  });
  it('distance to a line is to its nearest point, not its middle: 0.001 deg east at the equator = 111.32 m', () => {
    const line = decodeLine(enc([[-0.05, 0.001], [0.05, 0.001]]));
    expect(lineDistanceM({ lat: 0, lon: 0 }, [line])).toBeCloseTo(111.32, 1);
    expect(lineDistanceM({ lat: 0, lon: 0 }, [[{ lat: 0.001, lon: 0 }]])).toBeCloseTo(111.32, 1); // one-point line (a spring)
  });
});

describe('water from a tile: cut edges are never shores', () => {
  // A lake cut by the tile edge at lon 0.003: its real shore is only the west side at lon -0.002.
  const lake: TileFeature = {
    t: { natural: 'water', water: 'lake', name: 'TEST Lake' },
    l: [enc([[-0.01, -0.002], [0.01, -0.002]])],
    r: [enc([[-0.01, -0.002], [-0.01, 0.003], [0.01, 0.003], [0.01, -0.002], [-0.01, -0.002]])],
  };
  const river: TileFeature = { t: { waterway: 'river', name: 'TEST River' }, l: [enc([[-0.01, -0.01], [0.01, -0.01]])] };
  it('a point inside the cut lake is at 0 m (inside), the north-south river at lon -0.01 is 0.011 deg = 1,225 m away', () => {
    const w = waterFromTile({ lat: 0, lon: 0.001 }, [lake, river]);
    expect(w[0]).toMatchObject({ kind: 'lake or reservoir', distanceM: 0, name: 'TEST Lake' });
    expect(w[1]).toMatchObject({ kind: 'watercourse', distanceM: 1225, name: 'TEST River' }); // 0.011 x 111,320 = 1,224.5
  });
  it('a point 0.002 deg east of the cut edge is outside the lake; its distance is to the real shore (0.007 deg = 779 m), not the cut (223 m)', () => {
    const w = waterFromTile({ lat: 0, lon: 0.003 + 0.002 + 0.000001 }, [lake]);
    expect(w[0].distanceM).toBe(Math.round(0.007 * 111320));
  });
  it('tags it does not recognise (a road) are ignored', () => {
    expect(waterFromTile({ lat: 0, lon: 0 }, [{ t: { highway: 'primary' }, l: [enc([[0, 0], [0, 0.001]])] }])).toEqual([]);
  });
});

describe('offline lookup end to end on a fixture tile set (Nairobi CBD tile)', () => {
  afterEach(() => _resetKenyaTiles());
  const lat = -1.2864, lon = 36.8172;
  function fixture(features: TileFeature[] | null) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-'));
    fs.mkdirSync(path.join(dir, 'tiles'));
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ dataset: 'test', builtOn: '2026-12-13', tileDeg: 0.2, marginDeg: 0.025, tiles: 1, attribution: '© OpenStreetMap contributors', licence: 'ODbL', sourceMd5: 'x' }));
    if (features) fs.writeFileSync(path.join(dir, 'tiles', `${Math.floor(lat / 0.2)}_${Math.floor(lon / 0.2)}.json.gz`), zlib.gzipSync(JSON.stringify(features)));
    return dir;
  }
  it('a river 0.002 deg north (222.6 m) is found; one 0.03 deg away (beyond 2 km) is not', () => {
    const near: TileFeature = { t: { waterway: 'river', name: 'TEST Nairobi River' }, l: [enc([[lat + 0.002, lon - 0.01], [lat + 0.002, lon + 0.01]])] };
    const far: TileFeature = { t: { waterway: 'stream' }, l: [enc([[lat + 0.03, lon - 0.01], [lat + 0.03, lon + 0.01]])] };
    const r = nearbyWaterOffline(lat, lon, fixture([near, far]))!;
    expect(r.status).toBe('ok');
    expect(r.water).toHaveLength(1);
    expect(r.water[0]).toMatchObject({ kind: 'watercourse', distanceM: 223, name: 'TEST Nairobi River' });
    expect(r.offline.builtOn).toBe('2026-12-13');
  });
  it('no tile file in a complete set = nothing mapped (empty list, not a failure)', () => {
    expect(nearbyWaterOffline(lat, lon, fixture(null))).toMatchObject({ status: 'ok', water: [] });
  });
  it('a missing set, or a point outside Kenya, gives null (the caller then tries Overpass, and says so if that fails)', () => {
    expect(nearbyWaterOffline(lat, lon, path.join(os.tmpdir(), 'no-such-kw'))).toBeNull();
    expect(nearbyWaterOffline(-3.3869, 36.683, fixture([]))).toBeNull(); // Arusha
  });
  it('a damaged tile gives null, not an empty list', () => {
    const dir = fixture([]);
    fs.writeFileSync(path.join(dir, 'tiles', `${Math.floor(lat / 0.2)}_${Math.floor(lon / 0.2)}.json.gz`), Buffer.from('not gzip'));
    expect(tileFeatures(dir, lat, lon)).toBeNull();
  });
});
