/**
 * Labelled workshop drawings (2026-12-14, owner directive: "we need this kind of drawing in the entire
 * Plant and Equipment Oracle, Marine Oracle and Generator"). Original EmersonEIMS drawings in
 * public/images/drawings: shaded sections with hatched cut faces, exploded views with numbered
 * balloons and parts lists, labelled general arrangements and pictorial circuits. No third-party
 * artwork, names or marks. Shown in the drawings gallery and on the matching procedures.
 */
import type { Family } from './types';

export type WorkshopDrawing = {
  id: string;
  /** Drawing number in the title block. */
  no: string;
  src: string;
  title: string;
  /** What the drawing shows, for alt text and the caption. */
  alt: string;
  families: Family[];
};

const P = (id: string) => `/images/drawings/${id}.svg`;

export const WORKSHOP_DRAWINGS: WorkshopDrawing[] = [
  { id: 'excavator-general-arrangement', no: 'EXC-01', src: P('excavator-general-arrangement'), title: 'Hydraulic excavator: general arrangement', alt: 'Excavator side view with the boom, arm, bucket, cylinders, swing, undercarriage, engine, pumps and control valve named', families: ['plant'] },
  { id: 'wheel-loader-arrangement', no: 'LDR-01', src: P('wheel-loader-arrangement'), title: 'Wheel loader: general arrangement', alt: 'Wheel loader side view with the Z-bar linkage, lift and tilt cylinders, articulation joint, axles and drivetrain named', families: ['plant'] },
  { id: 'backhoe-loader-views', no: 'PLT-BHL-01', src: P('backhoe-loader-views'), title: 'Backhoe loader: side elevation and plan view', alt: 'Backhoe loader side elevation and plan view with 17 numbered parts: loader, backhoe, stabilisers, swing frame and cylinders', families: ['plant'] },
  { id: 'forklift-arrangement', no: 'PLT-FLT-01', src: P('forklift-arrangement'), title: 'Counterbalance forklift: general arrangement', alt: 'Forklift side view with the mast, chains, lift and tilt cylinders, carriage, forks, counterweight and the load-centre balance', families: ['plant'] },
  { id: 'tractor-arrangement', no: 'PLT-TRC-01', src: P('tractor-arrangement'), title: 'Agricultural tractor: general arrangement', alt: 'Tractor side view with the engine, clutch, gearbox and rear axle shown as the frame, the three-point linkage and the PTO named', families: ['plant'] },
  { id: 'combine-harvester-section', no: 'PLT-CMB-01', src: P('combine-harvester-section'), title: 'Combine harvester: crop flow section', alt: 'Combine harvester section showing the crop flow from the header and feeder through the drum, concave, straw walkers, sieves, fan and grain tank', families: ['plant'] },
  { id: 'undercarriage-exploded', no: 'PLT-UC-01', src: P('undercarriage-exploded'), title: 'Crawler undercarriage: assembly and exploded parts', alt: 'Track frame side view and exploded wear parts with 15 numbered items: idler, recoil spring, adjuster, rollers, sprocket, chain, pins, bushes, shoes', families: ['plant'] },
  { id: 'torque-converter-powershift', no: 'PLT-TRN-01', src: P('torque-converter-powershift'), title: 'Torque converter and powershift transmission: half section', alt: 'Half section of a torque converter and countershaft powershift with 17 numbered parts: impeller, turbine, stator, lock-up clutch, clutch packs, pistons and valve', families: ['plant'] },
  { id: 'hydraulic-cylinder-section', no: 'HYD-01', src: P('hydraulic-cylinder-section'), title: 'Hydraulic cylinder: half section', alt: 'Double-acting hydraulic cylinder in half section with the barrel, rod, piston, gland, seals, wear rings and wiper named', families: ['plant'] },
  { id: 'hydraulic-circuit', no: 'HYD-03', src: P('hydraulic-circuit'), title: 'Hydraulic circuit: tank to cylinder and back', alt: 'Pictorial hydraulic circuit: tank, suction strainer, pump, relief valve, control valve spool, double-acting cylinder, oil cooler and return filter', families: ['plant'] },
  { id: 'axial-piston-pump', no: 'HYD-02', src: P('axial-piston-pump'), title: 'Axial piston pump: section', alt: 'Variable axial piston pump in section with the swashplate, pistons, shoes, cylinder block, valve plate and servo piston named', families: ['plant'] },
  { id: 'diesel-engine-exploded', no: 'ENG-01', src: P('diesel-engine-exploded'), title: 'Diesel engine: exploded view', alt: 'Exploded diesel engine with 38 numbered parts and a parts list, from the rocker cover to the oil pan, with the timing marks', families: ['plant', 'generator', 'marine'] },
  { id: 'diesel-fuel-system', no: 'FUEL-01', src: P('diesel-fuel-system'), title: 'Diesel fuel system (common rail): tank to injector', alt: 'Common-rail fuel system: tank, water separator, hand primer, feed pump, filters, high-pressure pump, metering valve, rail, injectors and returns', families: ['plant', 'generator', 'marine'] },
  { id: 'generator-set-arrangement', no: 'GEN-01', src: P('generator-set-arrangement'), title: 'Diesel generator set: general arrangement', alt: 'Generator set side view with the engine, alternator, radiator, base frame, fuel tank, controller and the cooling-air path named', families: ['generator', 'marine'] },
  { id: 'alternator-exploded', no: 'GEN-02', src: P('alternator-exploded'), title: 'Brushless alternator: exploded view', alt: 'Brushless alternator exploded with 16 numbered parts: main stator, rotor, exciter, rotating diodes, AVR, bearings and fan', families: ['generator', 'marine'] },
  { id: 'marine-inboard-installation', no: 'MAR-01', src: P('marine-inboard-installation'), title: 'Marine inboard: shaft installation', alt: 'Inboard diesel installation with the gearbox, shaft coupling, stern gland, P-bracket and cutless bearing, propeller, exhaust water lock and raw-water path named', families: ['marine'] },
  { id: 'outboard-motor-cutaway', no: 'MAR-02', src: P('outboard-motor-cutaway'), title: 'Outboard motor (four-stroke): cutaway', alt: 'Outboard motor cutaway with the powerhead, drive shaft, water pump, gearcase, propeller, trim and tilt unit and anodes named', families: ['marine'] },
  { id: 'saildrive-section', no: 'MAR-03', src: P('saildrive-section'), title: 'Saildrive installation: section', alt: 'Saildrive section with 15 numbered parts: engine, mounts, upper gearbox, hull seal diaphragm, leg, bevel gears, anode and propeller', families: ['marine'] },
  { id: 'boat-electrical-system', no: 'MAR-04', src: P('boat-electrical-system'), title: 'Boat electrical system: AC and DC', alt: 'Boat AC and DC system: shore inlet, galvanic isolator, generator, selector, panels, inverter-charger, batteries, fuses, shunt, busbars and solar', families: ['marine'] },
  { id: 'sterndrive-section', no: 'MAR-05', src: P('sterndrive-section'), title: 'Sterndrive (inboard-outboard): section', alt: 'Sterndrive section with 15 numbered parts: engine, mounts, flywheel coupler, gimbal bearing, transom assembly, gimbal ring, the three bellows, drive unit, trim cylinders, gearcase, anodes and propeller', families: ['marine'] },
  { id: 'variable-speed-dc-generator', no: 'MAR-06', src: P('variable-speed-dc-generator'), title: 'Variable-speed DC generator with battery bank and inverter', alt: 'Variable-speed DC generator arrangement with 15 numbered parts: engine, permanent-magnet generator, cooling and exhaust, rectifier and charge controller, speed command, DC fuse, busbars, battery bank, shunt, inverter and AC panel', families: ['marine'] },
  { id: 'pmg-section', no: 'MAR-07', src: P('pmg-section'), title: 'Permanent-magnet generator (PMG): end and side sections', alt: 'Permanent-magnet generator end section with stator slots, three-phase windings, air gap and an eight-pole magnet rotor, and a side half-section with bearings and terminal box, 11 numbered parts and the frequency rule', families: ['marine'] },
  { id: 'inverter-charger-internals', no: 'MAR-08', src: P('inverter-charger-internals'), title: 'Inverter-charger: inside a typical low-frequency unit', alt: 'Inverter-charger with the cover removed, 12 numbered parts: battery and DC fuse, capacitor bank, power bridge, transformer, transfer relay, earth-neutral relay, control board, fan and remote panel, with the inverting and charging paths', families: ['marine'] },
  { id: 'outboard-gearcase-exploded', no: 'MAR-09', src: P('outboard-gearcase-exploded'), title: 'Outboard gearcase (lower unit): exploded view', alt: 'Outboard gearcase exploded with 17 numbered parts: housing, drive shaft, water pump, pinion, forward gear, clutch dog, shift shaft, propeller shaft, reverse gear, bearing carrier, propeller, drain and vent screws and anode', families: ['marine'] },
  { id: 'raw-water-pump-exploded', no: 'MAR-10', src: P('raw-water-pump-exploded'), title: 'Raw-water pump (flexible impeller): exploded view', alt: 'Flexible-impeller raw-water pump exploded with 11 numbered parts: drive, bearings, shaft, lip seals and weep hole, body, cam, impeller, wear plate, gasket and cover, and an end view of how the cam squeezes the vanes', families: ['marine'] },
];

export function drawingsFor(family: Family): WorkshopDrawing[] {
  return WORKSHOP_DRAWINGS.filter((d) => d.families.includes(family));
}

export function drawingById(id: string): WorkshopDrawing {
  const d = WORKSHOP_DRAWINGS.find((x) => x.id === id);
  if (!d) throw new Error(`unknown workshop drawing ${id}`);
  return d;
}

/** For a procedure's drawings list. */
export const WD = (id: string) => {
  const d = drawingById(id);
  return { src: d.src, alt: `${d.title} (${d.no})` };
};
