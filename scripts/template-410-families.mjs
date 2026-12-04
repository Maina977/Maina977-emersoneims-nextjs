/**
 * The template route families that answer 410 Gone since 2026-12-04, for the
 * build checks and tests. The middleware cannot import this file (a
 * cross-module import has been proven to fail open in its runtime), so guard
 * 0-T in middleware.ts inlines the same lists, and
 * tests/regression/seo-template-410-2026-12-04.test.ts asserts that the two
 * agree on every URL of every family.
 *
 * Source: EmersonEIMS-proposals/seo-recovery-2026-12-04/SEO-DIAGNOSIS.md,
 * plan steps P1-P4 (owner approved steps 1-3 on 2026-12-04).
 *
 *   F1 /sectors/<sector>/kenya/<county>   410
 *   F2 /brands/<brand>/kenya/<county>     410; 8 URLs with real clicks -> 301
 *   F3 /kenya/<county>/<anything...>      410 (county hubs untouched)
 *   F4 /locations/<place>[/<service>]     410, except the 15 sitemap towns
 *   F5 /<east-african-country>/<city>     410
 */

/** lib/seo/majorTowns.ts MAJOR_TOWN_SLUGS: the only /locations pages kept. */
export const KEEP_LOCATION_TOWNS = [
  'thika', 'eldoret', 'malindi', 'kitale', 'naivasha', 'ruiru', 'juja', 'kikuyu',
  'westlands', 'karen', 'ngong', 'ongata-rongai', 'mtwapa', 'nyali', 'diani',
];

/** The eight brand x county URLs with Search Console clicks: one 301 hop each. */
export const BRAND_COUNTY_REDIRECTS = {
  '/brands/caterpillar/kenya/kisii': '/brands/caterpillar',
  '/brands/cummins/kenya/migori': '/brands/cummins',
  '/brands/gesan/kenya/bomet': '/brands/gesan',
  '/brands/himoinsa/kenya/nairobi': '/brands/himoinsa',
  '/brands/honda/kenya/kisumu': '/brands/honda',
  '/brands/perkins/kenya/narok': '/brands/perkins',
  '/brands/weichai/kenya/mombasa': '/brands/weichai',
  '/brands/weichai/kenya/nakuru': '/brands/weichai',
};

/** lib/data/east-africa-locations.ts country slugs (app/[country]/[city]). */
export const EA_COUNTRY_SLUGS = [
  'uganda', 'tanzania', 'rwanda', 'south-sudan', 'drc', 'ethiopia', 'djibouti', 'eritrea', 'somaliland',
];

const KEEP = new Set(KEEP_LOCATION_TOWNS);
const EA = new Set(EA_COUNTRY_SLUGS);

/**
 * Classify a path. Returns null when the path is not in any family, else
 * { family, action: 'gone' | 'redirect' | 'keep', to? }.
 */
export function classifyTemplatePath(pathname) {
  const raw = String(pathname).replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
  const rawSegs = raw.split('/').filter(Boolean);
  if (rawSegs.length < 2) return null;
  const segs = rawSegs.map((s) => {
    try { return decodeURIComponent(s).toLowerCase(); } catch { return s.toLowerCase(); }
  });
  const first = segs[0];
  if ((first === 'brands' || first === 'sectors') && segs.length === 4 && segs[2] === 'kenya') {
    if (first === 'brands') {
      const to = BRAND_COUNTY_REDIRECTS[`/brands/${segs[1]}/kenya/${segs[3]}`];
      if (to) return { family: 'brand-county', action: 'redirect', to };
      return { family: 'brand-county', action: 'gone' };
    }
    return { family: 'sector-county', action: 'gone' };
  }
  if (first === 'kenya' && segs.length >= 3) return { family: 'kenya-county-subpage', action: 'gone' };
  if (first === 'locations' && (segs.length === 2 || segs.length === 3)) {
    if (rawSegs.length === 2 && KEEP.has(rawSegs[1])) return { family: 'location-town', action: 'keep' };
    return { family: segs.length === 2 ? 'location-town' : 'location-town-service', action: 'gone' };
  }
  if (EA.has(first) && segs.length === 2) return { family: 'east-africa-city', action: 'gone' };
  return null;
}

/** True when the path must never answer 200 (410 or the single 301). */
export function isRemovedTemplatePath(pathname) {
  const c = classifyTemplatePath(pathname);
  return !!c && c.action !== 'keep';
}
