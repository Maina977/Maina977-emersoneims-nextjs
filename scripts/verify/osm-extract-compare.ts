// Compare the Kenya water-point extract with the live Overpass answers seen on 2026-12-03 (read-only, no network).
// Run: npx tsx scripts/verify/osm-extract-compare.ts
import fs from 'fs';
import { fetchOsmWaterPoints, _resetOsmWaterPointsCache } from '../../lib/data-sources/osmWaterPoints';

const file = fs.readFileSync('public/data/osm-kenya-water-points-v1.json', 'utf8');
const local: typeof fetch = async (u) => (String(u).endsWith('osm-kenya-water-points-v1.json')
  ? new Response(file)
  : (() => { throw new Error('network not allowed in this check'); })());
const cases: Array<[string, number, number, number, 'wells' | 'water-points', string]> = [
  ['Garissa', -0.4532, 39.6461, 10, 'water-points', 'live private.coffee answered 6'],
  ['Kitale', 1.0157, 35.0062, 50, 'wells', 'live kumi and private.coffee answered 55'],
  ['Kitale', 1.0157, 35.0062, 10, 'water-points', 'live kumi answered 0'],
  ['Makuyu', -0.9006, 37.1865, 10, 'water-points', 'no live answer'],
  ['Lodwar', 3.1191, 35.5973, 50, 'wells', 'no live answer'],
];
(async () => {
  for (const [name, lat, lon, km, set, live] of cases) {
    _resetOsmWaterPointsCache();
    const d = km / 111;
    const r = await fetchOsmWaterPoints([lat - d, lon - d, lat + d, lon + d], set, { fetchImpl: local });
    console.log(`${name} ${km} km ${set}: extract ${r ? r.elements.length : 'NULL'} (${r?.source}) | ${live}`);
  }
})();
