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
 *   F2 /brands/<brand>/kenya/<county>     410
 *   F3 /kenya/<county>/<anything...>      410 (county hubs untouched)
 *   F4 /locations/<place>[/<service>]     410, except the 15 sitemap towns
 *   F5 /<east-african-country>/<city>     410
 *   F6 /solutions/generators/<city>       410 (18 legacy pages)
 * Any of these with a Search Console click (TEMPLATE_REDIRECTS) -> one 301.
 */

/** lib/seo/majorTowns.ts MAJOR_TOWN_SLUGS: the only /locations pages kept. */
export const KEEP_LOCATION_TOWNS = [
  'thika', 'eldoret', 'malindi', 'kitale', 'naivasha', 'ruiru', 'juja', 'kikuyu',
  'westlands', 'karen', 'ngong', 'ongata-rongai', 'mtwapa', 'nyali', 'diani',
];

/**
 * Every template URL with at least one click in the Search Console Pages
 * export of 2026-12-04: one 301 hop each to the closest 200 sitemap URL.
 * Same literal as TEMPLATE_REDIRECTS in middleware guard 0-T.
 */
export const TEMPLATE_REDIRECTS = {
  '/brands/caterpillar/kenya/kisii': '/brands/caterpillar',
  '/brands/cummins/kenya/migori': '/brands/cummins',
  '/brands/doosan/kenya/nairobi': '/brands/doosan',
  '/brands/gesan/kenya/bomet': '/brands/gesan',
  '/brands/himoinsa/kenya/nairobi': '/brands/himoinsa',
  '/brands/honda/kenya/kisumu': '/brands/honda',
  '/brands/perkins/kenya/narok': '/brands/perkins',
  '/brands/volvo-penta/kenya/mombasa': '/brands/volvo-penta',
  '/brands/weichai/kenya/mombasa': '/brands/weichai',
  '/brands/weichai/kenya/nakuru': '/brands/weichai',
  '/kenya/kakamega/generator-repairs': '/services/generator-repairs',
  '/kenya/kilifi/kilifi-south/kilifi-south-central/ac-repair': '/services/ac-installation',
  '/kenya/kilifi/malindi/pioneer-malindi-beach/ac-gas-refill': '/services/ac-installation',
  '/kenya/kisii/plumbing-installation': '/services/plumbing',
  '/kenya/machakos/machakos-town/machakos-town-central/generator-spare-parts': '/generators/spare-parts',
  '/kenya/machakos/machakos-town/pioneer-machakos-town-trading-centre/generator-spare-parts': '/generators/spare-parts',
  '/kenya/meru/motor-rewinding': '/services/motor-rewinding',
  '/kenya/narok/generator-spare-parts': '/generators/spare-parts',
  '/kenya/wajir/motor-rewinding': '/services/motor-rewinding',
  '/locations/kilifi/motors': '/services/motor-rewinding',
  '/locations/nairobi': '/kenya/nairobi',
  '/locations/nakuru/spare-parts': '/generators/spare-parts',
  '/locations/ruaraka/borehole': '/services/borehole-pumps',
  '/locations/wamba/spare-parts': '/generators/spare-parts',
};

/** The 18 legacy /solutions/generators/<city> pages (F6), slugs as published. */
export const LEGACY_SOLUTIONS_GENERATOR_CITIES = [
  'eldoret', 'kajiado', 'kakamega', 'kericho', 'kiambu', 'kilifi', 'kirinyag', 'kisumu', 'lamu',
  'machakos', 'makueni', 'mombasa', 'murang', 'nairobi', 'nakuru', 'nyeri', 'taita-taveta', 'thika',
];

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
  const key = '/' + segs.join('/');
  const done = (family) => (TEMPLATE_REDIRECTS[key]
    ? { family, action: 'redirect', to: TEMPLATE_REDIRECTS[key] }
    : { family, action: 'gone' });
  if ((first === 'brands' || first === 'sectors') && segs.length === 4 && segs[2] === 'kenya') {
    return done(first === 'brands' ? 'brand-county' : 'sector-county');
  }
  if (first === 'kenya' && segs.length >= 3) return done('kenya-county-subpage');
  if (first === 'locations' && (segs.length === 2 || segs.length === 3)) {
    if (segs.length === 2 && KEEP.has(segs[1])) return { family: 'location-town', action: 'keep' };
    return done(segs.length === 2 ? 'location-town' : 'location-town-service');
  }
  if ((first === 'solutions' || first === 'solution') && segs.length === 3 && segs[1] === 'generators') return done('legacy-solutions-generators-city');
  if (EA.has(first) && segs.length === 2) return done('east-africa-city');
  return null;
}

/** True when the path must never answer 200 (410 or the single 301). */
export function isRemovedTemplatePath(pathname) {
  const c = classifyTemplatePath(pathname);
  return !!c && c.action !== 'keep';
}
