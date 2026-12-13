/**
 * Portable diesel screw compressor on a towed chassis (the site and quarry type). The canopy is
 * drawn see-through. Our own simplified layout, not one maker's compressor.
 */
import type { Model3D } from '../types';
import { COL, part, wheel } from '../kit';

export const compressor: Model3D = {
  id: 'compressor',
  title: 'Portable diesel screw compressor',
  kind: 'machine',
  intro:
    'The engine turns the air-end: two meshing screw rotors that trap air and squeeze it as they turn. Oil is injected into the air-end to seal, cool and lubricate; it leaves with the air and is separated in the receiver tank, then cooled, filtered and sent back. The minimum pressure valve keeps the receiver pressurised so oil keeps flowing, and the inlet (unloader) valve closes when no air is used. The animation shows the rotors turning, with the air path in white and the oil circuit in amber.',
  cam: [4.6, 3.2, 4.6],
  parts: [
    part('chassis', 'Chassis, axle and drawbar', 'structure', 'Towed chassis with an overrun brake on many units. Chock the wheels and lower the jockey wheel before running.',
      [{ k: 'box', s: [3.0, 0.15, 1.2], p: [0, 0.55, 0], c: '#27272a' }, { k: 'rod', a: [1.5, 0.55, 0], b: [2.6, 0.5, 0], rad: 0.05, c: '#27272a' }, { k: 'tor', R: 0.08, rad: 0.02, p: [2.65, 0.5, 0], ax: 'y', c: COL.darkSteel }]),
    part('wheels', 'Wheels', 'drivetrain', 'Check tyres, wheel nuts and the lights before towing.',
      [...wheel([-0.2, 0.35, 0.75], 0.35, 0.2), ...wheel([-0.2, 0.35, -0.75], 0.35, 0.2)]),
    part('canopy', 'Canopy (see-through)', 'structure', 'Sound-proofed enclosure. Keep doors shut when running: the cooling air flow depends on it.',
      [{ k: 'box', s: [2.8, 1.3, 1.25], p: [0, 1.3, 0], c: COL.body, o: 0.18 }]),
    part('engine', 'Engine', 'engine', 'Diesel that drives the air-end directly through a flexible coupling.',
      [{ k: 'box', s: [0.9, 0.65, 0.6], p: [0.65, 1.0, 0], c: '#475569' }]),
    part('coupling', 'Drive coupling', 'drivetrain', 'Flexible coupling between engine and air-end. A worn rubber element causes knocking at start and stop.',
      [{ k: 'cyl', rad: 0.14, h: 0.12, p: [0.12, 1.0, 0], ax: 'x', c: '#7c3aed' }],
      { k: 'spin', at: [0.12, 1.0, 0], ax: 'x', speed: 10 }),
    part('air-end', 'Air-end (screw element)', 'work', 'Male and female rotors in a casing. Never run it without oil; a seized air-end is the most expensive failure on the machine.',
      [{ k: 'box', s: [0.55, 0.4, 0.45], p: [-0.25, 1.0, 0], c: '#64748b', o: 0.45 }]),
    part('rotor-male', 'Male rotor', 'work', 'Usually four lobes, driven by the engine; it meshes with the female rotor to squeeze the air.',
      [{ k: 'cyl', rad: 0.09, h: 0.5, p: [-0.25, 1.0, 0.09], ax: 'x', c: '#e5e7eb', seg: 4 }],
      { k: 'spin', at: [-0.25, 1.0, 0.09], ax: 'x', speed: 10 }),
    part('rotor-female', 'Female rotor', 'work', 'Usually six flutes, turned by the male rotor through the oil film.',
      [{ k: 'cyl', rad: 0.09, h: 0.5, p: [-0.25, 1.0, -0.09], ax: 'x', c: '#cbd5e1', seg: 6 }],
      { k: 'spin', at: [-0.25, 1.0, -0.09], ax: 'x', speed: -6.7 }),
    part('inlet-valve', 'Inlet (unloader) valve and air filter', 'air', 'Closes the inlet when no air is used, so the machine idles unloaded. A blocked air filter cuts air delivery.',
      [{ k: 'cyl', rad: 0.07, h: 0.15, p: [-0.25, 1.28, 0], c: COL.darkSteel }, { k: 'cyl', rad: 0.15, h: 0.4, p: [-0.25, 1.62, 0], c: COL.black }]),
    part('separator', 'Receiver tank and oil separator element', 'work', 'Oil falls out of the air in the tank; the fine separator element catches the mist. Oil carry-over at the outlets means the element is due.',
      [{ k: 'cyl', rad: 0.25, h: 0.9, p: [-0.95, 1.05, 0.2], ax: 'x', c: '#94a3b8' }]),
    part('mpv', 'Minimum pressure valve', 'work', 'Stays shut until the receiver reaches its set pressure, so oil keeps circulating even with the outlets open.',
      [{ k: 'cyl', rad: 0.05, h: 0.12, p: [-1.0, 1.35, 0.2], c: '#a3a3a3' }]),
    part('safety-valve', 'Safety valve and pressure gauge', 'work', 'Opens if the pressure rises above its setting. Test it by hand regularly; never plug or adjust it.',
      [{ k: 'cyl', rad: 0.03, h: 0.12, p: [-1.25, 1.35, 0.2], c: COL.red }]),
    part('outlets', 'Service valves (air outlets)', 'work', 'Ball valves for the air hoses. Open slowly, and whip-check every hose joint.',
      [{ k: 'cyl', rad: 0.04, h: 0.12, p: [-1.45, 1.15, 0.45], ax: 'x', c: COL.yellow }, { k: 'cyl', rad: 0.04, h: 0.12, p: [-1.45, 1.15, 0.25], ax: 'x', c: COL.yellow }]),
    part('coolers', 'Oil cooler, aftercooler and radiator', 'cooling', 'One stack cools the compressor oil, the compressed air and the engine coolant. Blow it clean: a hot shutdown is usually a dirty cooler.',
      [{ k: 'box', s: [0.1, 0.9, 1.0], p: [1.25, 1.3, 0], c: '#0ea5e9' }]),
    part('fan', 'Cooling fan', 'cooling', 'Draws air in through the canopy and pushes it out through the coolers.',
      [{ k: 'box', s: [0.02, 0.75, 0.07], p: [1.15, 1.3, 0], c: COL.black }, { k: 'box', s: [0.02, 0.07, 0.75], p: [1.15, 1.3, 0], c: COL.black }],
      { k: 'spin', at: [1.15, 1.3, 0], ax: 'x', speed: 14 }),
    part('oil-filter', 'Compressor oil filter and thermostatic valve', 'lubrication', 'The thermostatic valve bypasses the cooler until the oil is warm, so water does not condense in the oil.',
      [{ k: 'cyl', rad: 0.06, h: 0.16, p: [-0.6, 0.8, -0.35], c: '#ea580c' }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'In the chassis under the unit. Drain water from the bottom and keep the cap seal good.',
      [{ k: 'box', s: [1.0, 0.2, 0.8], p: [0.3, 0.72, 0], c: '#ca8a04' }]),
    part('panel', 'Control panel and shutdowns', 'electrical', 'Start, load and stop controls with automatic shutdowns for high temperature, low oil pressure and overspeed. Find the cause before restarting.',
      [{ k: 'box', s: [0.05, 0.4, 0.5], p: [-1.4, 1.5, -0.2], c: '#111827' }]),
    part('battery', 'Battery', 'electrical', '12 V starting battery with an isolator. Turn the isolator off when the unit stands for long.',
      [{ k: 'box', s: [0.3, 0.2, 0.18], p: [0.9, 0.75, 0.42], c: COL.black }]),
  ],
  flows: [
    { id: 'air', sys: 'air', label: 'Air: filter, inlet valve, air-end, receiver, minimum pressure valve, outlets', pts: [[-0.25, 1.8, 0], [-0.25, 1.25, 0], [-0.25, 1.0, 0.25], [-0.7, 1.05, 0.2], [-1.0, 1.3, 0.2], [-1.3, 1.2, 0.35], [-1.5, 1.15, 0.45]], c: '#f8fafc', speed: 1.4 },
    { id: 'oil', sys: 'lubrication', label: 'Oil: receiver, cooler, filter, back into the air-end', pts: [[-0.95, 0.85, 0.2], [0.3, 0.9, -0.45], [1.2, 1.0, -0.4], [1.2, 1.6, -0.3], [-0.6, 0.9, -0.35], [-0.25, 0.85, -0.15]], c: '#f59e0b', speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine exhaust', pts: [[0.8, 1.3, -0.25], [0.8, 1.8, -0.4], [0.8, 2.05, -0.4]], c: '#a8a29e', speed: 1.4 },
  ],
};
