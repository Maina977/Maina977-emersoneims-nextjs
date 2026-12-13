/**
 * Rebuild planner data (2026-12-13): the usual strip-down order of major assemblies for each kind
 * of machine. Assembly is the reverse. These are workshop sequences, not one maker's manual: the
 * machine's own manual governs where it differs (e.g. cab off before engine on some machines).
 */
import type { Family } from './types';

export interface RebuildStep { group: string; item: string; record: string }
export interface RebuildPlan { id: string; label: string; family: Family; steps: RebuildStep[] }

const s = (group: string, item: string, record: string): RebuildStep => ({ group, item, record });

const ENGINE_STEPS: RebuildStep[] = [
  s('Engine', 'Ancillaries: starter, alternator, compressor, fan and drive', 'Tag, condition'),
  s('Engine', 'Turbocharger and manifolds', 'Shaft play'),
  s('Engine', 'Fuel injection pump (timing marks noted) and injectors', 'Timing mark position, injector order'),
  s('Engine', 'Rocker gear, pushrods and cylinder head', 'Valve depth, head flatness'),
  s('Engine', 'Sump, oil pick-up and oil pump', 'Pump clearances'),
  s('Engine', 'End float, backlash and rod side float measured', 'Crank end float, gear backlash, side float'),
  s('Engine', 'Pistons and connecting rods', 'Ring gaps, skirt sizes, rod checks'),
  s('Engine', 'Flywheel, housing, front cover and timing gears', 'Gear condition'),
  s('Engine', 'Crankshaft and main bearings', 'Journal sizes, bearing clearance, run-out'),
  s('Engine', 'Camshaft and followers; liners', 'Lobe heights, bore wear, liner protrusion'),
];

export const REBUILD_PLANS: RebuildPlan[] = [
  {
    id: 'genset', label: 'Diesel generator set', family: 'generator',
    steps: [
      s('Set', 'Isolate: battery, fuel, mains and load cables (labelled)', 'Cable labels'),
      s('Set', 'Canopy, control panel and harness to engine and alternator', 'Harness photos, controller settings saved'),
      s('Set', 'Radiator, fan guard and cooling hoses', 'Pressure test result'),
      s('Set', 'Alternator: separated from the engine flywheel (coupling discs or bearing)', 'IR and PI before strip'),
      s('Alternator', 'Exciter, rotating diodes, bearings, main rotor out', 'Winding resistances, diode tests'),
      ...ENGINE_STEPS,
    ],
  },
  {
    id: 'wheeled-plant', label: 'Wheel loader, backhoe or telehandler', family: 'plant',
    steps: [
      s('Machine', 'Attachments lowered, hydraulic pressure released, articulation locked', 'Hours, faults, pressures before strip'),
      s('Machine', 'Oil samples: engine, transmission, axles, hydraulics', 'Sample labels'),
      s('Cab', 'Cab or canopy and its harness and hoses (if the engine must come out upwards)', 'Harness photos'),
      s('Cooling', 'Radiator, charge-air, oil and hydraulic coolers (cooling pack)', 'Pressure tests'),
      s('Hydraulics', 'Pumps, control valve, cylinders', 'Flow, case drain, drift results'),
      s('Driveline', 'Drive shafts, transmission and torque converter', 'Pressure table results, clutch clearances'),
      s('Axles', 'Axles, differentials, wet brakes and planetary hubs', 'Backlash, preload, brake disc thickness'),
      ...ENGINE_STEPS,
    ],
  },
  {
    id: 'excavator', label: 'Tracked excavator', family: 'plant',
    steps: [
      s('Machine', 'Bucket on the ground, pressure released, oil samples taken', 'Hours, faults, cycle times'),
      s('Front', 'Bucket, arm and boom with their cylinders', 'Pin and bush clearances'),
      s('Upper', 'Counterweight, engine hood, cooling pack', 'Pressure tests'),
      s('Hydraulics', 'Main pumps, control valve, swing motor and gearbox, centre (swivel) joint', 'Flow, case drain'),
      s('Undercarriage', 'Tracks, idlers, rollers, sprockets, travel motors and final drives', 'Undercarriage wear readings'),
      ...ENGINE_STEPS,
    ],
  },
  {
    id: 'tractor', label: 'Farm tractor', family: 'plant',
    steps: [
      s('Tractor', 'Implements off, three-point linkage and PTO checked, oil samples', 'Hours, faults'),
      s('Front', 'Front weights, bonnet, radiator and front axle support', 'Pressure tests'),
      s('Split', 'Split engine from gearbox on splitting stands', 'Clutch condition'),
      s('Clutch', 'Clutch (single or dual) and release mechanism', 'Disc thickness, lever heights, flywheel run-out'),
      s('Gearbox', 'Gearbox, range box, PTO and rear axle centre housing', 'Synchro gaps, end floats, backlash'),
      s('Hydraulics', 'Hydraulic pump, lift cover and linkage', 'Pump flow, relief'),
      ...ENGINE_STEPS,
    ],
  },
  {
    id: 'boat-inboard', label: 'Boat inboard engine and drive', family: 'marine',
    steps: [
      s('Boat', 'Seacocks closed, batteries isolated, fuel shut off', 'Engine hours, faults'),
      s('Drive', 'Coupling separated from the shaft (alignment recorded first)', 'Coupling face gaps'),
      s('Cooling', 'Raw-water pump, heat exchanger, exhaust elbow', 'Impeller, tube condition'),
      s('Gearbox', 'Marine gearbox (wet clutches, oil cooler)', 'Clutch clearances, pressures'),
      s('Electrical', 'Engine harness and panel plugs', 'Harness photos'),
      ...ENGINE_STEPS,
    ],
  },
];
