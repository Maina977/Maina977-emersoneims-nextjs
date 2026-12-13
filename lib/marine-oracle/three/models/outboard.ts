/**
 * Four-stroke outboard engine, cutaway. Our own simplified layout, not one maker's engine.
 * The boat is to +x; the propeller faces aft (-x).
 */
import type { Model3D, Shape } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, prop } from '../kit';

const RPM = 6;
const pistons: Shape[] = [0.82, 0.66, 0.5].flatMap((y): Shape[] => [
  { k: 'cyl', rad: 0.045, h: 0.07, p: [-0.12, y, 0], ax: 'x', c: '#d1d5db' },
  { k: 'rod', a: [-0.08, y, 0], b: [0.02, y, 0], rad: 0.012, c: '#9ca3af' },
]);

export const outboard: Model3D = {
  id: 'outboard',
  title: 'Outboard engine, four-stroke (cutaway)',
  kind: 'system',
  intro:
    'An outboard is a complete engine, gearbox and propeller in one unit that steers and tilts on the transom. The crankshaft stands upright and turns the driveshaft down the leg; at the bottom, a pinion drives forward and reverse gears on the propeller shaft, chosen by a dog clutch. A rubber impeller pump at the top of the gearcase draws cooling water in through the intake screens and pushes it round the engine; some comes out of the tell-tale so you can see it working. On most engines the exhaust goes down the leg and out through the propeller hub. The animation shows the crankshaft, pistons, driveshaft, water pump and propeller turning, with fuel, cooling water and exhaust flowing.',
  cam: [2.1, 1.0, 2.4],
  strip: [
    { parts: ['cowling'], text: 'Kill cord out, plug leads or battery disconnected. Cowling off.' },
    { parts: ['prop', 'anode'], text: 'Propeller off (check for fishing line on the shaft); anodes checked.' },
    { parts: ['gearcase', 'gears', 'propshaft'], text: 'Drain the gear oil (milky = water past a seal). Pressure and vacuum test the gearcase, then drop it; seals, gears and shims.' },
    { parts: ['pump'], text: 'Water pump: impeller, housing liner and plate.' },
    { parts: ['driveshaft'], text: 'Driveshaft: splines and its seal.' },
    { parts: ['fuel'], text: 'Fuel system: filter, pump, injectors or carburettor.' },
    { parts: ['flywheel'], text: 'Flywheel off with a puller; stator and charging coil tests.' },
    { parts: ['thermostat'], text: 'Thermostat and tell-tale passage cleaned.' },
    { parts: ['pistons', 'crank'], text: 'Powerhead strip: pistons, then crankshaft. Assembly is the reverse; refill gear oil from the bottom.' },
  ],
  parts: [
    part('cowling', 'Top cowling (see-through)', 'structure', 'Keeps spray off the engine. The air intake is at the back of the cowling; a cracked seal lets salt water in onto the electrics.',
      [{ k: 'box', s: [0.55, 0.55, 0.42], p: [0, 0.68, 0], c: MC.black, o: 0.15 }]),
    part('block', 'Cylinder block and head', 'engine', 'Cylinders lie horizontally with the crankshaft upright. Corrosion in the water jackets builds up from salt; flush with fresh water after every trip.',
      [{ k: 'box', s: [0.28, 0.42, 0.2], p: [-0.1, 0.66, 0], c: '#64748b', o: 0.3 }, { k: 'box', s: [0.08, 0.42, 0.22], p: [-0.27, 0.66, 0], c: '#94a3b8', o: 0.4 }]),
    part('pistons', 'Pistons and connecting rods', 'engine', 'Three cylinders shown. Low compression on one cylinder points to worn rings, a burnt valve or a head gasket.',
      pistons, { k: 'slide', dir: [1, 0, 0], amp: 0.03, speed: RPM }),
    part('crank', 'Crankshaft (upright)', 'engine', 'Turns about a vertical axis and drives the driveshaft directly through a spline.',
      [{ k: 'rod', a: [0.04, 0.4, 0], b: [0.04, 0.95, 0], rad: 0.018, c: '#e5e7eb' }], { k: 'spin', at: [0.04, 0, 0], ax: 'y', speed: RPM }),
    part('flywheel', 'Flywheel, stator and charging coil', 'electrical', 'Magnets in the flywheel pass the stator coils to make the charging current, rectified to 12 V for the battery.',
      [{ k: 'cyl', rad: 0.13, h: 0.04, p: [0.04, 0.95, 0], c: '#9ca3af' }], { k: 'spin', at: [0.04, 0, 0], ax: 'y', speed: RPM }),
    part('fuel', 'Fuel system: primer bulb, filter, pump and injectors', 'fuel', 'Squeeze the primer bulb until firm before starting. The water-separating filter, the low-pressure pump, a small float chamber (vapour separator) and the high-pressure pump feed the injectors.',
      [{ k: 'cyl', rad: 0.03, h: 0.1, p: [0.25, 0.55, 0.12], c: '#ef4444' }, { k: 'box', s: [0.08, 0.12, 0.06], p: [0.14, 0.7, 0.14], c: '#ca8a04' }]),
    part('thermostat', 'Thermostat and tell-tale', 'cooling', 'The thermostat keeps the head warm at low speed. A weak tell-tale stream usually means a blocked tell-tale hole or a worn impeller.',
      [{ k: 'cyl', rad: 0.02, h: 0.04, p: [-0.25, 0.85, 0.08], c: '#22c55e' }, { k: 'cyl', rad: 0.01, h: 0.06, p: [-0.2, 0.42, 0.1], ax: 'x', c: '#22c55e' }]),
    part('mount', 'Clamp bracket, swivel and steering', 'steering', 'Holds the engine on the transom. The steering arm turns the whole engine; the swivel tube needs grease.',
      [{ k: 'box', s: [0.1, 0.35, 0.3], p: [0.3, 0.3, 0], c: '#475569' }]),
    part('trim', 'Power trim and tilt', 'hydraulic', 'Electric pump and rams. Tilting up to clear the water, or trim to change the boat\'s running angle.',
      [{ k: 'rod', a: [0.32, 0.12, 0.08], b: [0.22, 0.35, 0.08], rad: 0.025, c: MC.steel }]),
    part('midsection', 'Midsection and exhaust tube', 'air', 'Carries the driveshaft, cooling water tubes and the exhaust down to the gearcase.',
      [{ k: 'box', s: [0.2, 0.55, 0.14], p: [0, 0.1, 0], c: MC.black, o: 0.25 }]),
    part('driveshaft', 'Driveshaft', 'drivetrain', 'Runs from the crankshaft to the pinion in the gearcase.',
      [{ k: 'rod', a: [0.04, -0.5, 0], b: [0.04, 0.42, 0], rad: 0.012, c: '#e5e7eb' }], { k: 'spin', at: [0.04, 0, 0], ax: 'y', speed: RPM }),
    part('pump', 'Water pump and impeller', 'cooling', 'Rubber impeller on the driveshaft. Replace it routinely at the interval in the manual, and sooner after running dry or in sandy water.',
      [{ k: 'cyl', rad: 0.05, h: 0.04, p: [0.04, -0.2, 0], c: '#0ea5e9' }], { k: 'spin', at: [0.04, 0, 0], ax: 'y', speed: RPM }),
    part('gearcase', 'Gearcase (lower unit, see-through)', 'drivetrain', 'Holds the pinion, forward and reverse gears and the clutch in oil. Milky oil means water past a seal; metal on the drain magnet means gear or bearing wear.',
      [{ k: 'box', s: [0.32, 0.32, 0.12], p: [0, -0.48, 0], c: MC.black, o: 0.2 }, { k: 'cyl', rad: 0.06, h: 0.4, p: [-0.02, -0.58, 0], ax: 'x', c: MC.black, o: 0.25 }]),
    part('gears', 'Pinion, forward and reverse gears', 'drivetrain', 'The dog clutch slides between the two gears to choose ahead or astern. Shift firmly at idle only.',
      [{ k: 'cyl', rad: 0.03, h: 0.03, p: [0.04, -0.54, 0], c: '#cbd5e1' }, { k: 'cyl', rad: 0.045, h: 0.02, p: [0.09, -0.58, 0], ax: 'x', c: '#cbd5e1' }, { k: 'cyl', rad: 0.045, h: 0.02, p: [-0.01, -0.58, 0], ax: 'x', c: '#cbd5e1' }],
      { k: 'spin', at: [0, -0.58, 0], ax: 'x', speed: RPM }),
    part('propshaft', 'Propeller shaft and seals', 'drivetrain', 'Fishing line wraps behind the propeller and cuts these seals: check there after every trip in fishing areas.',
      [{ k: 'rod', a: [0.1, -0.58, 0], b: [-0.3, -0.58, 0], rad: 0.012, c: '#e5e7eb' }], { k: 'spin', at: [0, -0.58, 0], ax: 'x', speed: RPM }),
    part('prop', 'Propeller (exhaust through the hub)', 'drivetrain', 'On most engines the exhaust leaves through the hub. A rubber or plastic hub insert protects the gears when the propeller hits something; if it slips, the engine revs but the boat slows.',
      prop([-0.3, -0.58, 0], 0.17), { k: 'spin', at: [-0.3, -0.58, 0], ax: 'x', speed: RPM }),
    part('anode', 'Sacrificial anodes and trim tab', 'structure', 'Zinc or aluminium blocks that corrode instead of the engine. Replace when about half gone; never paint them.',
      [{ k: 'box', s: [0.08, 0.03, 0.06], p: [-0.12, -0.36, 0], c: '#a3a3a3' }]),
  ],
  flows: [
    { id: 'raw', sys: 'cooling', label: 'Cooling water: intake screens, pump, engine, tell-tale', pts: [[0.05, -0.48, 0.07], [0.05, -0.2, 0.07], [0.05, 0.3, 0.07], [-0.2, 0.6, 0.1], [-0.25, 0.85, 0.1], [-0.2, 0.42, 0.12]], speed: 0.6 },
    { id: 'exh', sys: 'air', label: 'Exhaust down the leg and out through the propeller hub', pts: [[-0.27, 0.6, -0.08], [-0.05, 0.3, -0.05], [-0.05, -0.3, -0.03], [-0.15, -0.58, 0], [-0.4, -0.58, 0]], speed: 0.8 },
    { id: 'fuel', sys: 'fuel', label: 'Fuel: primer bulb, filter, pumps, injectors', pts: [[0.6, 0.4, 0.12], [0.25, 0.55, 0.12], [0.14, 0.7, 0.14], [-0.15, 0.75, 0.12]], speed: 0.5 },
  ],
};
