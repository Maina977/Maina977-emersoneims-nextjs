/**
 * Plant Oracle workshop reference (2026-12-12): bolt torque, oil cleanliness,
 * oil analysis, fluids, undercarriage wear, service intervals and the
 * symptom finder (English and Swahili).
 *
 * Every number is either a published standard value (named beside it) or
 * computed from one with the formula shown. The machine's manual always
 * governs; the page says so wherever a value could be mistaken for a fitting
 * instruction. No dealer or supplier is named (owner, 2026-12-12).
 */

/* ---------- bolt torque (computed, ISO 898-1 values) ---------- */

/** Tensile stress area As, mm² (ISO 898-1, coarse thread). */
export const STRESS_AREA_MM2: Readonly<Record<string, { d: number; as: number }>> = {
  M6: { d: 6, as: 20.1 }, M8: { d: 8, as: 36.6 }, M10: { d: 10, as: 58.0 }, M12: { d: 12, as: 84.3 }, M14: { d: 14, as: 115 },
  M16: { d: 16, as: 157 }, M18: { d: 18, as: 192 }, M20: { d: 20, as: 245 }, M22: { d: 22, as: 303 }, M24: { d: 24, as: 353 },
  M27: { d: 27, as: 459 }, M30: { d: 30, as: 561 },
};

/** Proof stress Sp, MPa (ISO 898-1). Class 8.8 is 580 up to M16 and 600 above. */
export function proofStressMPa(cls: '8.8' | '10.9' | '12.9', d: number): number {
  if (cls === '8.8') return d <= 16 ? 580 : 600;
  return cls === '10.9' ? 830 : 970;
}

/**
 * Tightening torque T = K × F × d, with preload F = 0.75 × Sp × As (the usual
 * guideline for a re-usable joint) and nut factor K = 0.20 (steel, as received,
 * lightly oiled). Returns N·m. Friction varies widely: the manual's value governs.
 */
export function boltTorqueNm(size: string, cls: '8.8' | '10.9' | '12.9', k = 0.2): { preloadKN: number; torqueNm: number } {
  const s = STRESS_AREA_MM2[size];
  const F = 0.75 * proofStressMPa(cls, s.d) * s.as; // N
  return { preloadKN: F / 1000, torqueNm: (k * F * s.d) / 1000 };
}

/* ---------- ISO 4406 cleanliness code ---------- */

/** ISO 4406 scale numbers: particles per millilitre, more than / up to. */
export const ISO4406: readonly { code: number; over: number; upTo: number }[] = [
  { code: 24, over: 80000, upTo: 160000 }, { code: 23, over: 40000, upTo: 80000 }, { code: 22, over: 20000, upTo: 40000 },
  { code: 21, over: 10000, upTo: 20000 }, { code: 20, over: 5000, upTo: 10000 }, { code: 19, over: 2500, upTo: 5000 },
  { code: 18, over: 1300, upTo: 2500 }, { code: 17, over: 640, upTo: 1300 }, { code: 16, over: 320, upTo: 640 },
  { code: 15, over: 160, upTo: 320 }, { code: 14, over: 80, upTo: 160 }, { code: 13, over: 40, upTo: 80 },
  { code: 12, over: 20, upTo: 40 }, { code: 11, over: 10, upTo: 20 }, { code: 10, over: 5, upTo: 10 },
  { code: 9, over: 2.5, upTo: 5 }, { code: 8, over: 1.3, upTo: 2.5 }, { code: 7, over: 0.64, upTo: 1.3 }, { code: 6, over: 0.32, upTo: 0.64 },
];

export function iso4406Range(code: number) {
  return ISO4406.find((r) => r.code === code) ?? null;
}

/** Read "18/16/13": particle counts per mL at ≥4, ≥6 and ≥14 µm(c). */
export function readIso4406(s: string): { sizes: string; over: number; upTo: number; code: number }[] | null {
  const m = s.trim().match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})$/);
  if (!m) return null;
  const sizes = ['4 µm(c) and larger', '6 µm(c) and larger', '14 µm(c) and larger'];
  const out = [m[1], m[2], m[3]].map((c, i) => { const r = iso4406Range(Number(c)); return r ? { sizes: sizes[i], over: r.over, upTo: r.upTo, code: r.code } : null; });
  return out.every(Boolean) ? (out as { sizes: string; over: number; upTo: number; code: number }[]) : null;
}

/* ---------- oil analysis ---------- */

export const WEAR_METALS: readonly { element: string; from: string }[] = [
  { element: 'Iron (Fe)', from: 'Cylinder liners, gears, shafts, pump and motor parts: rising iron means steel parts are wearing.' },
  { element: 'Chromium (Cr)', from: 'Piston rings and some bearings and shafts: rises with ring wear, often together with iron and silicon (dust).' },
  { element: 'Aluminium (Al)', from: 'Pistons, some bearings, pump housings: with silicon it points to dust ingestion.' },
  { element: 'Copper (Cu)', from: 'Bushings, thrust washers, oil coolers: a jump soon after a new oil cooler can be leaching, not wear.' },
  { element: 'Lead (Pb) and tin (Sn)', from: 'Plain bearing overlays: rising together points to bearing wear.' },
  { element: 'Silicon (Si)', from: 'Dust and dirt (or some sealants and additives): the most common root cause; check the air filter, intake hoses and breathers.' },
  { element: 'Sodium (Na), potassium (K)', from: 'Coolant additives: with glycol present, coolant is leaking into the oil (head gasket, liner seals, oil cooler).' },
  { element: 'Zinc, phosphorus, calcium, magnesium, boron', from: 'Oil additives, not wear: used to confirm the right oil is in the machine.' },
];

/* ---------- fluids ---------- */

export const FLUIDS: readonly { fluid: string; standard: string; note: string }[] = [
  { fluid: 'Engine oil', standard: 'Viscosity grade as printed on the container (for example 15W-40) and the diesel performance class the manual asks for (for example CK-4, or an E-series class).', note: 'Engines with a diesel particulate filter need the low-ash class the manual names. Never top up with a lower class than specified.' },
  { fluid: 'Hydraulic oil', standard: 'Viscosity grade VG 32, 46 or 68; anti-wear type HM, or HV for a wide temperature range.', note: 'The manual sets the grade by ambient temperature. Some makers fill engine oil or a bio-oil in the hydraulics: never mix types.' },
  { fluid: 'Coolant', standard: 'Heavy-duty engine coolant (ASTM D6210 type, fully formulated), usually 50/50 with clean demineralised water.', note: 'Do not mix coolant types or colours; flush when changing type. Plain water corrodes and boils sooner.' },
  { fluid: 'Grease', standard: 'Consistency grade by NLGI (NLGI 2 is the common pin grease); usually lithium-complex with extreme-pressure additives.', note: 'Molybdenum (MoS₂) grease for heavily loaded pins only where the manual allows it. Central lube systems often need a softer grade (NLGI 0 to 00).' },
  { fluid: 'Final drive and swing drive oil', standard: 'Gear oil (GL-5 class, often 80W-90) on some makes; a drive-train or transmission oil (TO-4 type) on others.', note: 'Use the oil the manual names. The wrong type damages the friction parts in brakes and clutches.' },
  { fluid: 'Diesel fuel', standard: 'Clean, water-free diesel to the engine maker\'s specification.', note: 'Common-rail injectors are destroyed by water and dirt: drain the water separator daily, store fuel in clean, closed tanks.' },
];

/* ---------- undercarriage wear ---------- */

/**
 * Percent worn = (measured − new) / (limit − new) × 100. Works for pitch (which
 * grows) and, with values entered the other way round, for heights and
 * diameters that shrink: the formula only needs new, limit and measured.
 */
export function percentWorn(newValue: number, limit: number, measured: number): number | null {
  if (![newValue, limit, measured].every(Number.isFinite) || limit === newValue) return null;
  return ((measured - newValue) / (limit - newValue)) * 100;
}

export const UNDERCARRIAGE_CHECKS: readonly { part: string; how: string }[] = [
  { part: 'Track link pitch', how: 'Track tensioned on level ground. Measure over 4 links (5 pins), centre of the first pin to centre of the fifth, and divide by 4. Pitch grows as pins and bushings wear.' },
  { part: 'Link height', how: 'From the rail (top) of the link to the bottom edge, at the most worn place, with a depth gauge.' },
  { part: 'Grouser (shoe bar) height', how: 'From the shoe plate to the top of the grouser bar.' },
  { part: 'Track roller and carrier roller tread', how: 'Tread diameter, or the depth from the flange to the tread, at the wear point. Check for oil leaks and flat spots.' },
  { part: 'Idler tread', how: 'Height from the tread to the centre flange. Check the recoil spring and track adjuster for leaks.' },
  { part: 'Sprocket teeth', how: 'Tooth profile against a gauge or a new tooth: hooked or pointed teeth throw the track and wear bushings fast.' },
];

/* ---------- service intervals ---------- */

/** The interval pattern many makers use. Tasks and hours for a real machine come from its manual. */
export const INTERVAL_TEMPLATE: readonly { hours: number; label: string; tasks: string[] }[] = [
  { hours: 10, label: 'Every 10 hours (daily)', tasks: ['Walk-round: leaks, loose bolts, damaged hoses', 'Engine oil, coolant and hydraulic oil levels', 'Drain the fuel water separator', 'Grease the bucket linkage (or as the manual sets)', 'Air filter restriction indicator', 'Track tension and damage'] },
  { hours: 50, label: 'Every 50 hours (weekly)', tasks: ['Grease all points on the greasing map', 'Battery terminals and electrolyte where serviceable', 'Radiator and cooler fins clean'] },
  { hours: 250, label: 'Every 250 hours', tasks: ['Engine oil and oil filter (some engines 500 h: see the manual)', 'Fan belt condition and tension', 'Final drive and swing drive oil levels'] },
  { hours: 500, label: 'Every 500 hours', tasks: ['Fuel filters (pre-filter and main)', 'Hydraulic return filter and pilot filter (interval varies)', 'Air filter outer element (or by indicator)', 'Cab air filters', 'Oil sample for analysis'] },
  { hours: 1000, label: 'Every 1,000 hours', tasks: ['Final drive and swing drive oil change', 'Hydraulic tank breather', 'Valve clearances (where the manual sets it)'] },
  { hours: 2000, label: 'Every 2,000 hours', tasks: ['Hydraulic oil change (or by oil analysis)', 'Coolant change (or as the coolant type allows)', 'Hydraulic suction strainer clean'] },
];

/* ---------- symptom finder (English and Swahili) ---------- */

export interface Symptom { id: string; en: string; sw: string; tree?: string; tests?: string[]; drawing?: string; also?: string }

export const SYMPTOMS: readonly Symptom[] = [
  { id: 'all-slow', en: 'All hydraulic functions slow or weak', sw: 'Kazi zote za haidroliki ni polepole au dhaifu', tree: 'all-slow', tests: ['relief', 'pump-ve', 'cycle'], drawing: 'control-valve-spool' },
  { id: 'one-slow', en: 'One function slow, weak or drifting down (boom, arm, bucket)', sw: 'Kazi moja ni polepole, dhaifu au inashuka yenyewe (bumu, mkono, ndoo)', tree: 'one-slow', tests: ['cycle', 'relief'], drawing: 'cylinder-cutaway' },
  { id: 'hyd-hot', en: 'Hydraulic oil overheating', sw: 'Mafuta ya haidroliki yanapata joto kupita kiasi', tree: 'overheat', tests: ['oil-temp', 'case-drain'], drawing: 'control-valve-spool' },
  { id: 'travel', en: 'Travel weak, or the machine pulls to one side', sw: 'Mashine inatembea kwa udhaifu au inavuta upande mmoja', tree: 'travel', tests: ['case-drain', 'relief'], drawing: 'planetary-final-drive' },
  { id: 'no-crank', en: 'Engine does not crank, or cranks slowly', sw: 'Injini haizunguki, au inazunguka polepole', tree: 'no-crank', tests: ['battery'], drawing: 'sensor-circuits' },
  { id: 'no-start', en: 'Engine cranks but will not start', sw: 'Injini inazunguka lakini haiwaki', tree: 'no-start', tests: ['fuel-supply'], drawing: 'common-rail-fuel' },
  { id: 'smoke', en: 'Black, white or blue exhaust smoke', sw: 'Moshi mweusi, mweupe au wa bluu kwenye ekzosi', tree: 'smoke', tests: ['boost', 'blow-by', 'compression'], drawing: 'turbo-air-path' },
  { id: 'low-power', en: 'Engine low on power', sw: 'Injini haina nguvu', tree: 'low-power', tests: ['boost', 'fuel-supply'], drawing: 'turbo-air-path' },
  { id: 'eng-hot', en: 'Engine overheating (coolant temperature high)', sw: 'Injini inapata joto kupita kiasi (joto la maji ya kupoza ni juu)', tests: ['coolant'], drawing: 'cooling-circuit', also: 'Check the coolant level cold, the fan belt, the radiator fins and the thermostat.' },
  { id: 'oil-pressure', en: 'Low engine oil pressure warning', sw: 'Onyo la shinikizo la chini la mafuta ya injini', tests: ['oil-pressure'], drawing: 'lubrication-circuit', also: 'Stop the engine. Check the level and the oil grade, then measure with a mechanical gauge before trusting the sender.' },
  { id: 'code', en: 'A fault code or warning lamp is showing', sw: 'Kodi ya hitilafu au taa ya onyo inaonekana', drawing: 'sensor-circuits', also: 'Type the code into the search at the top, or the SPN and FMI into the decoder.' },
  { id: 'track-off', en: 'Track keeps coming off, or is too slack or too tight', sw: 'Mnyororo wa chuma unatoka mara kwa mara, au umelegea au umebana sana', drawing: 'undercarriage', also: 'Measure the track sag, check the adjuster for grease leaks, the idler and the sprocket teeth.' },
  { id: 'grease', en: 'A pin will not take grease, or squeaks', sw: 'Pini haikubali grisi, au inalia', drawing: 'grease-excavator', also: 'Clean and replace the nipple; unload the pin; never skip it or the pin seizes.' },
  { id: 'battery-flat', en: 'Battery goes flat overnight', sw: 'Betri inaisha chaji usiku mzima', tests: ['battery'], drawing: 'sensor-circuits', also: 'Load-test each battery, then measure the drain with everything off (a few tens of milliamps is usual on machines with a computer; check the manual).' },
  { id: 'hose-burst', en: 'Hoses keep bursting or leaking', sw: 'Mipira ya haidroliki inapasuka au kuvuja mara kwa mara', drawing: 'hose-routing-rules', also: 'Check routing, bend radius, twist and rubbing; check the relief pressure is not set too high.' },
];

/* ---------- Swahili for the "what to check" titles ---------- */
export const CHECK_TITLES_SW: Readonly<Record<string, string>> = {
  'circuit-high': 'Volteji ya ishara ni juu mno (waya umekatika au umegusa chanzo cha umeme)',
  'circuit-low': 'Volteji ya ishara ni chini mno (waya umegusa ardhi au umeme wa kulisha umepotea)',
  'open-current': 'Mkondo ni mdogo au mkubwa mno (saketi ya kiendeshaji, vali au relei)',
  'data-range': 'Kipimo ni halisi lakini kiko nje ya kiwango cha kawaida (tatizo la mfumo, si la waya)',
  erratic: 'Ishara inabadilika-badilika, inakatika au haiaminiki',
  mechanical: 'Sehemu ya mitambo haifanyi kazi au haijarekebishwa vizuri',
  calibration: 'Haijapimwa/kurekebishwa (calibration)',
  network: 'Tatizo la mawasiliano ya data (CAN bus)',
  controller: 'Hitilafu ndani ya kompyuta ya injini (ECU)',
  other: 'Hali maalum',
};
