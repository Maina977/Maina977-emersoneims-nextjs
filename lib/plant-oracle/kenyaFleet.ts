/**
 * Forklifts, farm tractors and combine harvesters: the makes and models found in
 * Kenya (owner request 2026-12-13), with engines only where the pairing was
 * confirmed. Engine fits change with year and market, so every card also says
 * to read the engine plate.
 *
 * Evidence for each make being in Kenya was checked on 2026-12-13 (local
 * supply, local listings or local reports, at least two angles each) and is
 * kept in the commit notes, not shown: the tool names no dealer, supplier or
 * outside source (owner rules 2026-12-12 and 2026-12-13).
 *
 * Confirmed engine pairings (hand-checked against two or more spec tables):
 *  - Massey Ferguson 240: Perkins AD3.152, 3-cylinder, 2.5 L (2,500 cm3), 46 hp.
 *  - Massey Ferguson 375: Perkins A4.236, 4-cylinder, 3.9 L (236 cu in).
 *  - Ford 6610 (1982 to 1993): Ford 4-cylinder diesel, 4.4 L (268 cu in);
 *    the later 6610S (1994 to 2003) has a 5.0 L.
 *  - John Deere 5E three-cylinder models (5055E, 5075E): PowerTech 2.9 L,
 *    3-cylinder; 5075E 55 kW (75 hp) at 2,100 rpm.
 *  - Toyota 8FD20 to 8FD30: Toyota 1DZ-II diesel, 2,486 cc, or the 1DZ-III
 *    that replaced it.
 *  - Hyster H2.0 to 3.5FT: LPG, PSI 2.4 L (2,351 cc); diesel, Yanmar 4TNE92
 *    (about 2.66 L) on the brochure build.
 *  - New Holland TC5.30 combine: 6-cylinder, 5.9 L, 96 kW (131 hp).
 */

export type FleetKind = 'forklift' | 'tractor' | 'combine';

export interface EngineFit { model: string; engine: string }

export interface FleetMake {
  brand: string;
  kind: FleetKind;
  /** Models and series met in Kenya. */
  models: string[];
  /** Confirmed engine pairings only. */
  engines: EngineFit[];
  /** What a mechanic should know about this make. */
  note: string;
}

export const FLEET_KIND_LABEL: Readonly<Record<FleetKind, string>> = {
  forklift: 'Forklifts',
  tractor: 'Farm tractors',
  combine: 'Combine harvesters',
};

/** The 3D drawing on /plant-equipment-oracle/3d-drawings for each kind. */
export const FLEET_KIND_DRAWINGS: Readonly<Record<FleetKind, { id: string; label: string }[]>> = {
  forklift: [{ id: 'forklift', label: 'Forklift (diesel or LPG) in 3D' }, { id: 'forklift-electric', label: 'Electric forklift in 3D' }],
  tractor: [{ id: 'tractor', label: 'Farm tractor in 3D' }],
  combine: [{ id: 'combine-harvester', label: 'Combine harvester in 3D' }],
};

export const FLEET_MAKES: readonly FleetMake[] = [
  // ---------- forklifts ----------
  {
    brand: 'Toyota', kind: 'forklift',
    models: ['8FD diesel, 1.5 to 3.5 t (8FD15 to 8FD35)', '7FD diesel (earlier series, still common)', '8FG LPG and petrol', 'Battery-electric counterbalance and warehouse trucks, 1.5 to 8 t'],
    engines: [{ model: '8FD20 to 8FD30', engine: 'Toyota 1DZ-II four-cylinder diesel, 2,486 cc, or the 1DZ-III that replaced it' }],
    note: 'Many trucks here are reconditioned Japanese imports. The model code tells you the build: FD diesel, FG gas (LPG or petrol), FB battery; the number is the capacity (25 = 2.5 t).',
  },
  {
    brand: 'Hyster', kind: 'forklift',
    models: ['H2.0 to H3.5FT (2 to 3.5 t)', 'H4.0FTS (4 t)', 'H8.0FT (8 t)', 'J-series battery-electric'],
    engines: [
      { model: 'H2.0 to H3.5FT, LPG', engine: 'PSI 2.4 L (2,351 cc)' },
      { model: 'H2.0 to H3.5FT, diesel', engine: 'Yanmar 4TNE92 (about 2.66 L) on the brochure build; other builds and older trucks differ' },
    ],
    note: 'H is a gas or diesel truck, J is battery-electric, and the number is the capacity in tonnes. Many Hysters here are used imports: the engine varies with year, so read the engine plate before ordering filters.',
  },
  {
    brand: 'Linde', kind: 'forklift',
    models: ['H-series diesel and LPG (for example H25, H35)', 'E-series battery-electric'],
    engines: [],
    note: 'Linde IC trucks drive through a hydrostatic transmission (pump and wheel motors), not a gearbox: keep the hydraulic oil clean and at the right level, because it drives the truck as well as the mast.',
  },
  {
    brand: 'TCM', kind: 'forklift',
    models: ['FD diesel and FG gas trucks, 1.5 to 10 t (for example the 10 t TCM 100)'],
    engines: [],
    note: 'Japanese build, met mostly as used imports. The engine make is on its own plate: read it before ordering parts.',
  },
  {
    brand: 'Komatsu', kind: 'forklift',
    models: ['FD diesel and FG gas trucks, from 1.5 t up to 15 t'],
    engines: [],
    note: 'Same FD/FG naming as the other Japanese makes: FD diesel, FG gas, then the capacity.',
  },
  {
    brand: 'Nissan (UniCarriers)', kind: 'forklift',
    models: ['Diesel and LPG counterbalance trucks, 1.5 to 3.5 t'],
    engines: [],
    note: 'Older trucks carry the Nissan name, later ones UniCarriers. Read the model plate on the frame: the engine type is printed there or on the engine plate.',
  },
  {
    brand: 'Mitsubishi', kind: 'forklift',
    models: ['FD diesel and FG gas counterbalance trucks'],
    engines: [],
    note: 'Usually used Japanese imports. Read the truck plate for the model and the engine plate for the engine.',
  },
  {
    brand: 'Heli', kind: 'forklift',
    models: ['CPCD diesel, CPQD petrol or LPG, CPD battery-electric; 1.5 to 10 t and up'],
    engines: [],
    note: 'Chinese makes name trucks by the national code: CPCD = diesel counterbalance, CPQD = petrol or LPG, CPD = electric, then the capacity in hundreds of kg (CPCD30 = 3 t). The engine make varies by order: read the engine plate.',
  },
  {
    brand: 'Hangcha', kind: 'forklift',
    models: ['CPCD diesel, CPQD petrol or LPG, CPD battery-electric'],
    engines: [],
    note: 'Same national naming as Heli (CPCD30 = 3 t diesel). The engine make varies by order: read the engine plate.',
  },
  {
    brand: 'Doosan', kind: 'forklift',
    models: ['D-series diesel and G-series LPG counterbalance trucks'],
    engines: [],
    note: 'Electronic engines on later trucks give codes on the dash; older trucks are mechanical.',
  },
  // ---------- tractors ----------
  {
    brand: 'Massey Ferguson', kind: 'tractor',
    models: ['MF 35 (launched in Kenya)', 'MF 240', 'MF 260', 'MF 375', 'MF 385 (2WD and 4WD)', 'MF 50'],
    engines: [
      { model: 'MF 240', engine: 'Perkins AD3.152, 3-cylinder diesel, 2.5 L, 46 hp' },
      { model: 'MF 375', engine: 'Perkins A4.236, 4-cylinder diesel, 3.9 L' },
    ],
    note: 'One of the most common tractor makes on Kenyan farms. Older models are fully mechanical (no fault codes): diagnose by checks. On these the gearbox, rear axle and hydraulic lift share one oil: use the tractor transmission oil the manual gives.',
  },
  {
    brand: 'John Deere', kind: 'tractor',
    models: ['5E series utility tractors (5055E, 5075E)', 'Larger tractors on big farms'],
    engines: [{ model: '5055E and 5075E', engine: 'John Deere PowerTech 2.9 L, 3-cylinder; 5075E rated 55 kW (75 hp) at 2,100 rpm' }],
    note: 'Strong on large-scale farms. Quote the engine serial number from the plate on the block when ordering engine parts.',
  },
  {
    brand: 'New Holland', kind: 'tractor',
    models: ['TT75 (4WD)', 'TD5050', 'Other TT and TD series'],
    engines: [],
    note: 'New Holland took over the Ford tractor line, so Ford and New Holland parts often cross over: always quote the serial number.',
  },
  {
    brand: 'Ford', kind: 'tractor',
    models: ['Ford 5000', 'Ford 6600', 'Ford 6610', 'Ford 7610'],
    engines: [{ model: 'Ford 6610 (1982 to 1993)', engine: 'Ford 4-cylinder diesel, 4.4 L; the later 6610S (1994 to 2003) has a 5.0 L' }],
    note: 'Older Fords are still working hard here. They are mechanical: no fault codes. Check the model year on the plate before ordering engine parts, because the engines changed between series.',
  },
  {
    brand: 'SAME', kind: 'tractor',
    models: ['Explorer series (for example Explorer 95)'],
    engines: [],
    note: 'Italian build. The engine model is on its plate on the block: quote it with the tractor serial number.',
  },
  {
    brand: 'Deutz-Fahr', kind: 'tractor',
    models: ['Utility and mid-range tractors'],
    engines: [],
    note: 'Same group as SAME, so many parts are shared. Quote the tractor serial number.',
  },
  {
    brand: 'Kubota', kind: 'tractor',
    models: ['B-series compact (for example B1820)', 'L and M series'],
    engines: [],
    note: 'Popular on small and mid-sized farms. Kubota builds its own engines: the engine model is cast or printed on the block.',
  },
  {
    brand: 'Mahindra', kind: 'tractor',
    models: ['Utility tractors'],
    engines: [],
    note: 'Indian build. Quote the chassis and engine numbers when ordering parts.',
  },
  {
    brand: 'Sonalika', kind: 'tractor',
    models: ['GT26 compact', 'Utility tractors'],
    engines: [],
    note: 'Indian build, common as an economical small-farm tractor. Quote the chassis and engine numbers.',
  },
  {
    brand: 'Case IH', kind: 'tractor',
    models: ['Mid-range tractors'],
    engines: [],
    note: 'Same group as New Holland: engines are often shared across the two. Quote the serial number.',
  },
  // ---------- combines ----------
  {
    brand: 'CLAAS', kind: 'combine',
    models: ['Straw-walker and hybrid combines, older and current'],
    engines: [],
    note: 'Used on large wheat and barley farms. Quote the machine serial number from the model plate, and the engine plate details for engine parts.',
  },
  {
    brand: 'New Holland', kind: 'combine',
    models: ['TC5.30 straw-walker combine', 'Older TC and imported used combines'],
    engines: [{ model: 'TC5.30', engine: '6-cylinder, 5.9 L, 96 kW (131 hp)' }],
    note: 'The TC5.30 was launched for Africa: a five-walker machine for wheat, barley and similar crops.',
  },
  {
    brand: 'Case IH', kind: 'combine',
    models: ['Axial-Flow rotary combines (for example the 4088, tested on Kenyan wheat)'],
    engines: [],
    note: 'Rotary threshing: one long rotor instead of a drum and straw walkers. Rotor and concave wear, and the rotor gearbox oil, are the key checks.',
  },
  {
    brand: 'John Deere', kind: 'combine',
    models: ['W-series and older straw-walker combines, many imported used'],
    engines: [],
    note: 'Many are used European imports. Quote the machine serial number from the model plate for parts.',
  },
  {
    brand: 'Massey Ferguson', kind: 'combine',
    models: ['MF 2168 (used in the Kisumu rice schemes)', 'Larger MF combines on wheat'],
    engines: [],
    note: 'Read the engine plate before ordering filters: the engine differs between models and years.',
  },
  {
    brand: 'Mini rice combines', kind: 'combine',
    models: ['Small tracked rice combines, for example in the Mwea scheme'],
    engines: [],
    note: 'Rubber tracks for soft paddy. Clean the tracks and rollers after every day in mud, and check the cutting and threshing belts often.',
  },
];

/** What to check first on each kind of machine: our own service points. */
export const FLEET_SERVICE: Readonly<Record<FleetKind, string[]>> = {
  forklift: [
    'Forks: take a fork out of service when the heel has worn to 90% of its original thickness (10% wear), or if it is cracked or bent.',
    'Mast chains: check stretch, cracked links and lubrication; replace chains in pairs, never one alone.',
    'Overhead guard, seat belt and load backrest present and sound before every shift.',
    'LPG trucks: check the cylinder O-ring and hose for leaks with soapy water; the vaporiser needs warm coolant to work.',
    'Battery trucks: top up with distilled water after charging, never before; keep cell tops clean and dry.',
    'Diesel trucks: drain the water separator daily; a dirty radiator core is the commonest cause of overheating in dusty stores.',
  ],
  tractor: [
    'Grease every nipple daily in field work: front axle pivots, steering, lift arms, PTO shaft.',
    'Check the transmission and hydraulic oil level with the lift down; milky oil means water has got in.',
    'Older tractors with a shared gearbox and lift oil need the tractor transmission oil the manual gives, not engine oil.',
    'Air cleaner: clean or change it often in dust; a blocked cleaner gives black smoke and low power.',
    'Three-point linkage and PTO guard: check pins, linch pins and the shaft guard before work.',
    'Front tyre toe-in and wheel bearings: check every season; uneven tyre wear shows it.',
  ],
  combine: [
    'Before the season: knife sections and guards, reel tines, belts and chains, concave clearance, sieves.',
    'Blow down chaff and dust daily, especially around the engine and exhaust: combine fires start there.',
    'Set the drum or rotor speed and concave clearance to the crop; cracked grain means too fast or too tight.',
    'Grain losses behind the machine: check the sieves and fan speed before blaming the crop.',
    'Grease and oil daily as the lubrication chart on the machine shows.',
    'Carry a working fire extinguisher on the machine at all times.',
  ],
};

/** How fault codes are read on each kind of machine. */
export const FLEET_CODES: Readonly<Record<FleetKind, string>> = {
  forklift: 'Later trucks show error codes on the dash display: note the code and the hour reading. Trucks with electronic engines also give engine codes as SPN and FMI: use the SPN/FMI decoder. Older trucks are mechanical and have no codes.',
  tractor: 'Mechanical tractors have no fault codes: use the checks. Electronic tractors show codes on the dash; codes written as two numbers are SPN and FMI: use the SPN/FMI decoder.',
  combine: 'Modern combines show alarms and codes on the cab monitor, often with the system named (engine, threshing, cleaning). Engine codes as two numbers are SPN and FMI: use the SPN/FMI decoder.',
};

export function fleetByKind(kind: FleetKind): FleetMake[] {
  return FLEET_MAKES.filter((m) => m.kind === kind);
}
