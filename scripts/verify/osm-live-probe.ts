// Live reliability probe for the browser OSM lookup (real Overpass servers, read-only, small queries).
// Run: npx tsx scripts/verify/osm-live-probe.ts
import { fetchOsmWaterPoints, _resetOsmWaterPointsCache } from '../../lib/data-sources/osmWaterPoints';

const sites: Array<[string, number, number]> = [['Garissa', -0.4532, 39.6461], ['Kitale', 1.0157, 35.0062], ['Makuyu', -0.9006, 37.1865]];
(async () => {
  let ok = 0, fail = 0;
  for (let round = 1; round <= 3; round++) {
    for (const [name, lat, lon] of sites) {
      for (const [label, km, set] of [['10 km water-points', 10, 'water-points'], ['50 km wells', 50, 'wells']] as const) {
        _resetOsmWaterPointsCache();
        const d = km / 111;
        const t0 = Date.now();
        // Node's own User-Agent is stalled by Overpass; send what a browser sends.
        const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
        const browserLike: typeof fetch = (u, i) => fetch(u, { ...i, headers: { ...(i?.headers as Record<string, string>), 'User-Agent': UA, Origin: 'https://www.emersoneims.com', Referer: 'https://www.emersoneims.com/aquascan-pro-v3' } });
        const r = await fetchOsmWaterPoints([lat - d, lon - d, lat + d, lon + d], set, { fetchImpl: browserLike });
        const ms = Date.now() - t0;
        if (r) ok++; else fail++;
        console.log(`round ${round} ${name} ${label}: ${r ? `OK ${r.elements.length} elements via ${new URL(r.source).host}` : 'NO ANSWER'} in ${ms} ms`);
        await new Promise((s) => setTimeout(s, 1500));
      }
    }
  }
  console.log(`SUMMARY answered ${ok} of ${ok + fail}`);
})();
