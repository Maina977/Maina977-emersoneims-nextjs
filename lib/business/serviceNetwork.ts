/**
 * THE NATIONWIDE SERVICE NETWORK — the single source for /service-network and
 * for the one-line coverage note on the 47 /kenya/<county> hub pages.
 *
 * Every fact here was confirmed by the owner on 2026-12-04 (approved for
 * publication 2026-12-05):
 *   - 8 mobile workshops, one per region below, each crewed by an
 *     electrician and a mechanical engineer;
 *   - partner workshops in every county and in major towns (Rift Valley
 *     examples the owner named: Eldoret, Nakuru, Kericho, Baringo);
 *   - on site within 3-12 hours anywhere in Kenya, under 4 hours in the
 *     Nairobi metro (lib/business/responseTime.ts);
 *   - a 24-hour command centre on 0768 860 665 takes every call and
 *     coordinates dispatch.
 *
 * PARTNER NAMES ARE NOT PUBLISHED. The owner has not released them; never add
 * or invent one here or on any page.
 *
 * The county-to-region map follows Kenya's eight former provinces, which is
 * how the owner named the workshop regions (Nairobi, Central, Coast, Eastern,
 * North Eastern, Nyanza, Rift Valley, Western). Keys are the county slugs used
 * by lib/data/kenya-locations.ts. This map is deliberately separate from the
 * `region` field there, which puts some counties in different groupings.
 */
export const COMMAND_CENTRE_DISPLAY = '0768 860 665';
export const COMMAND_CENTRE_TEL = '+254768860665';

export const MOBILE_WORKSHOP_COUNT = 8;

export const SERVICE_REGIONS = [
  'Nairobi',
  'Central',
  'Coast',
  'Eastern',
  'North Eastern',
  'Nyanza',
  'Rift Valley',
  'Western',
] as const;

export type ServiceRegion = (typeof SERVICE_REGIONS)[number];

const REGION_COUNTIES: Record<ServiceRegion, readonly string[]> = {
  Nairobi: ['nairobi'],
  Central: ['kiambu', 'kirinyaga', 'muranga', 'nyandarua', 'nyeri'],
  Coast: ['mombasa', 'kwale', 'kilifi', 'tana-river', 'lamu', 'taita-taveta'],
  Eastern: ['marsabit', 'isiolo', 'meru', 'tharaka-nithi', 'embu', 'kitui', 'machakos', 'makueni'],
  'North Eastern': ['garissa', 'wajir', 'mandera'],
  Nyanza: ['siaya', 'kisumu', 'homa-bay', 'migori', 'kisii', 'nyamira'],
  'Rift Valley': [
    'turkana', 'west-pokot', 'samburu', 'trans-nzoia', 'uasin-gishu', 'elgeyo-marakwet',
    'nandi', 'baringo', 'laikipia', 'nakuru', 'narok', 'kajiado', 'kericho', 'bomet',
  ],
  Western: ['kakamega', 'vihiga', 'bungoma', 'busia'],
};

/** County slug -> the region whose mobile workshop serves it. */
export const COUNTY_SERVICE_REGION: Readonly<Record<string, ServiceRegion>> = Object.freeze(
  Object.fromEntries(
    SERVICE_REGIONS.flatMap((r) => REGION_COUNTIES[r].map((slug) => [slug, r] as const)),
  ),
);

export function countiesInRegion(region: ServiceRegion): readonly string[] {
  return REGION_COUNTIES[region];
}

export function serviceRegionForCounty(slug: string): ServiceRegion | undefined {
  return COUNTY_SERVICE_REGION[slug];
}
