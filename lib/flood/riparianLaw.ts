/**
 * Kenyan riparian law for a site near water (Building Suite Pro stage 6, 2026-12-11).
 *
 * Directive v2: "apply Kenyan riparian law from authoritative sources, never one buffer distance". Each rule
 * below is the instrument's own wording, read from the primary text on 2026-12-11:
 *  - The Water (Resources) Regulations, 2025, Legal Notice 58 of 2025 (Kenya Gazette Supplement No. 34,
 *    7 March 2025; FAOLEX copy ken235847.pdf): regulations 91-93 and the Fifth Schedule, Part 1. Regulation
 *    138 revokes the Water Resources Regulations, 2021.
 *  - The Survey Regulations, 1994 (L.N. 168/1994, Cap. 299; Rev. 2010 text, FAOLEX ken106547.pdf):
 *    regulations 110-112. The 2024 amendment (L.N. 71/2024) changes fees only.
 *  - The Environmental Management and Co-ordination (Wetlands, River Banks, Lake Shores and Sea Shore
 *    Management) Regulations, 2009 (L.N. 19/2009, Rev. 2012, FAOLEX ken101313.pdf): they define "river bank"
 *    but set NO reserve width; the "6-30 m" often attributed to them is not in the text.
 *  - Physical and Land Use Planning Handbook (State Department for Lands and Physical Planning, final
 *    December 2025), section 5.3.1: planning guidelines, not regulations.
 */

export const RIPARIAN_LAW_VERSION = 'riparian-law 1.0.0 (read 2026-12-11)';

export type WaterKind = 'watercourse' | 'tidal watercourse' | 'artificial channel' | 'lake or reservoir' | 'ocean' | 'spring' | 'wetland';

export interface LegalRule { instrument: string; provision: string; text: string; status: 'regulation' | 'planning guideline' }

const WR = 'Water (Resources) Regulations, 2025 (L.N. 58/2025)';
const SURVEY = 'Survey Regulations, 1994 (Cap. 299)';
const HANDBOOK = 'Physical and Land Use Planning Handbook, December 2025';
const EMCA = 'EMCA (Wetlands, River Banks, Lake Shores and Sea Shore Management) Regulations, 2009';

export const RULES = {
  wrWatercourse: { instrument: WR, provision: 'reg. 91(2)-(4)', status: 'regulation', text: 'Unless an inspector determines otherwise, the riparian reserve on each side of a watercourse is a minimum of 10 metres, or the full width of the watercourse, up to a maximum of 30 metres on either side. The width of the watercourse is the distance between the top edges of its banks; the reserve is measured from the top edge of the bank and applies to seasonal and perennial watercourses.' },
  wrLake: { instrument: WR, provision: 'reg. 91(6)', status: 'regulation', text: 'Unless an inspector determines otherwise, the riparian reserve next to a lake, reservoir or stagnant body of water is a minimum of 2 metres vertical height or 30 metres horizontal distance, whichever is less, from the highest recorded water level.' },
  wrSpring: { instrument: WR, provision: 'reg. 91(6) (second sub-regulation so numbered)', status: 'regulation', text: 'Unless an inspector determines otherwise, the riparian reserve around the eye of a spring is a radius of 3 to 15 metres, measured from the edge of the spring.' },
  wrOcean: { instrument: WR, provision: 'reg. 91(7)', status: 'regulation', text: 'Unless an inspector determines otherwise, the riparian reserve next to the ocean is a minimum of 2 metres vertical height or 30 metres horizontal distance from the high-water mark, whichever is less.' },
  wrOwnership: { instrument: WR, provision: 'reg. 91(1), 91(5), 92', status: 'regulation', text: 'A riparian reserve does not change ownership; it imposes management controls on land use. The management obligations rest with the landholder under the Water Resources Authority\'s supervision. The landholder may demarcate the riparian boundary with visible, permanent beacons at their own cost.' },
  wrProscribed: { instrument: WR, provision: 'reg. 93 and Fifth Schedule, Part 1', status: 'regulation', text: 'Without authorisation by the Water Resources Authority, no one may on a riparian reserve: till or cultivate; clear indigenous trees or vegetation; build permanent structures; dispose of any waste; excavate soil or quarry; plant exotic species that may harm the water resource; or reclaim land. Where county development permission is also needed, the Authority\'s approval comes first. Doing a proscribed activity without approval is an offence (reg. 93(7)).' },
  surveyCoast: { instrument: SURVEY, provision: 'reg. 110', status: 'regulation', text: 'Where unalienated Government land fronting the coast is surveyed for alienation, a strip not less than 60 metres wide is normally reserved above the high-water mark (Mean High Water Mark of Spring Tides) for Government purposes; the Minister may direct a smaller width in special cases.' },
  surveyTidal: { instrument: SURVEY, provision: 'reg. 111', status: 'regulation', text: 'On all tidal rivers a reservation of not less than 30 metres in width above the high-water mark is made for Government purposes; the Minister may direct a smaller width in special cases.' },
  surveyLake: { instrument: SURVEY, provision: 'reg. 112', status: 'regulation', text: 'For boundaries fronting on lakes, a reservation of not less than 30 metres in width from the water edge at ordinary high water is made for Government purposes; the Minister may direct a smaller width in special cases.' },
  handbookRiver: { instrument: HANDBOOK, provision: 'section 5.3.1(e)', status: 'planning guideline', text: 'Rivers: maintain a riparian reserve of 30 m from the highest watermark on either side of the river.' },
  handbookLake: { instrument: HANDBOOK, provision: 'section 5.3.1(b)', status: 'planning guideline', text: 'Lakes: maintain a riparian reserve of not less than 100 m from the highest watermark for all lakes; for Lake Naivasha the reserve is kept at the 6,210 ft contour.' },
  handbookOcean: { instrument: HANDBOOK, provision: 'section 5.3.1(a)', status: 'planning guideline', text: 'Oceans: delineate a riparian reserve of 300 m from the highest watermark and regulate permissible developments within it.' },
  emca: { instrument: EMCA, provision: 'reg. 2, 17(b), 21', status: 'regulation', text: 'A "river bank" is the rising ground from the highest normal water mark and, in flood plains, includes the point where the water surface touches the land. These regulations set no reserve width; an environmental impact assessment is mandatory for all major activities on river banks, lake shores and the seashore.' },
} as const satisfies Record<string, LegalRule>;

const RULES_FOR: Record<WaterKind, (keyof typeof RULES)[]> = {
  'watercourse': ['wrWatercourse', 'handbookRiver', 'emca', 'wrProscribed', 'wrOwnership'],
  'tidal watercourse': ['wrWatercourse', 'surveyTidal', 'handbookRiver', 'emca', 'wrProscribed', 'wrOwnership'],
  'artificial channel': ['wrWatercourse', 'wrProscribed'],
  'lake or reservoir': ['wrLake', 'surveyLake', 'handbookLake', 'emca', 'wrProscribed', 'wrOwnership'],
  'ocean': ['wrOcean', 'surveyCoast', 'handbookOcean', 'emca', 'wrProscribed', 'wrOwnership'],
  'spring': ['wrSpring', 'wrProscribed', 'wrOwnership'],
  'wetland': ['emca', 'wrProscribed'],
};

/**
 * Screening distance from the MAPPED water line within which the reserve must be fixed on the ground before
 * buying or building: the widest figure in the rules for that kind of water plus 70 m. The 70 m is this
 * tool's allowance, not law: OpenStreetMap draws most rivers as a centre line (the bank is half the river's
 * width away) and mapped lines can be tens of metres out.
 */
export const MAP_ALLOWANCE_M = 70;
export const CONFIRM_WITHIN_M: Record<WaterKind, number> = {
  'watercourse': 30 + MAP_ALLOWANCE_M,
  'tidal watercourse': 30 + MAP_ALLOWANCE_M,
  'artificial channel': 30 + MAP_ALLOWANCE_M,
  'lake or reservoir': 100 + MAP_ALLOWANCE_M,
  'ocean': 300 + MAP_ALLOWANCE_M,
  'spring': 15 + MAP_ALLOWANCE_M,
  'wetland': 30 + MAP_ALLOWANCE_M,
};

export interface NearbyWater { kind: WaterKind; distanceM: number; name: string | null; osmTag: string }

export interface RiparianResult {
  headline: string;
  status: 'confirm on site' | 'outside screening distance' | 'none mapped' | 'lookup failed';
  nearest: NearbyWater[];
  rules: (LegalRule & { key: string })[];
  steps: string[];
  version: string;
}

const STEPS_CONFIRM = [
  'Have a licensed surveyor locate the top edge of the bank (rivers) or the highest recorded water level (lakes) or the high-water mark (sea) on the ground and show the reserve on the survey plan.',
  'Ask the Water Resources Authority (regional office) to confirm the reserve; an inspector may set a width different from the default in the regulations.',
  'Check the title deed and survey plan for an existing reservation along the water, and ask the county physical planning office about flood-prone areas.',
  'Do not build permanent structures, cultivate or excavate inside the reserve without the Authority\'s written authorisation.',
];

/** Kenya only: the regulations quoted are Kenyan. */
export function riparianFor(lookup: { status: 'ok'; water: NearbyWater[] } | { status: 'failed' }, inKenya: boolean): RiparianResult {
  if (lookup.status === 'failed') {
    return { headline: 'The mapped-water lookup did not answer, so nearby rivers, lakes and the coast could not be checked. Try again later; meanwhile walk the site and look for watercourses, including seasonal ones.', status: 'lookup failed', nearest: [], rules: [], steps: [], version: RIPARIAN_LAW_VERSION };
  }
  const nearest = [...lookup.water].sort((a, b) => a.distanceM - b.distanceM);
  const byKind = new Map<WaterKind, NearbyWater>();
  for (const w of nearest) if (!byKind.has(w.kind)) byKind.set(w.kind, w);
  const close = [...byKind.values()].filter((w) => w.distanceM <= CONFIRM_WITHIN_M[w.kind]);
  const ruleKeys = new Set<keyof typeof RULES>();
  for (const w of (close.length ? close : [...byKind.values()])) for (const k of RULES_FOR[w.kind]) ruleKeys.add(k);
  const rules = inKenya ? [...ruleKeys].map((k) => ({ key: k, ...RULES[k] })) : [];
  const where = (w: NearbyWater) => `${w.name ? `${w.name} (${w.kind})` : `an unnamed ${w.kind}`} about ${Math.round(w.distanceM)} m from the point`;
  if (!nearest.length) {
    return { headline: 'No river, lake, spring, wetland or coastline is mapped within 2 km in OpenStreetMap. Small and seasonal streams are often not mapped, and the reserve applies to seasonal watercourses too: walk the site.', status: 'none mapped', nearest: [], rules: [], steps: [], version: RIPARIAN_LAW_VERSION };
  }
  if (close.length) {
    return {
      headline: `Mapped water close by: ${close.map(where).join('; ')}. Part of the land may be in a riparian reserve. Fix the reserve on the ground before you buy or build.${inKenya ? '' : ' The rules listed are Kenyan; outside Kenya, ask the national water authority.'}`,
      status: 'confirm on site', nearest, rules, steps: STEPS_CONFIRM, version: RIPARIAN_LAW_VERSION,
    };
  }
  return {
    headline: `Nearest mapped water: ${where(nearest[0])}, beyond this tool's screening distance for that kind of water. Unmapped and seasonal streams still count: walk the site and check the survey plan.`,
    status: 'outside screening distance', nearest, rules, steps: STEPS_CONFIRM.slice(2), version: RIPARIAN_LAW_VERSION,
  };
}
