/**
 * Single-drum vibratory soil compactor (roller), 10 to 12 tonne class, articulated with
 * hydrostatic drive. Our own simplified layout, not one maker's machine.
 */
import type { Model3D } from '../types';
import { COL, part, wheel } from '../kit';

const Y = COL.body;

export const roller: Model3D = {
  id: 'roller',
  title: 'Vibratory roller (single-drum soil compactor)',
  kind: 'machine',
  intro:
    'A hydrostatic pump on the engine drives a motor in the drum and a motor on the rear axle, giving smooth forward and reverse. Inside the drum an eccentric weight spun by a second hydraulic motor makes the drum vibrate, which settles the soil far deeper than weight alone; high and low amplitude suit different layers. The machine steers at the centre hinge. The animation shows the drum vibrating, the wheels turning, and the hydrostatic, cooling and exhaust flows.',
  cam: [7, 4.5, 7],
  parts: [
    part('drum', 'Drum (smooth or padfoot)', 'work', 'Smooth drums for granular soils and base layers; a padfoot shell for clay. Keep the scraper bars adjusted so material does not build up.',
      [{ k: 'cyl', rad: 0.75, h: 2.1, p: [1.7, 0.75, 0], ax: 'z', c: '#a1a1aa', seg: 40 }],
      { k: 'slide', dir: [0, 1, 0], amp: 0.012, speed: 40 }),
    part('eccentric', 'Eccentric shaft and vibration motor', 'work', 'Weights on a shaft inside the drum, turned by a hydraulic motor. Turning one way gives high amplitude, the other way low. Its bearings run in oil: check the drum oil level.',
      [{ k: 'rod', a: [1.7, 0.75, 1.0], b: [1.7, 0.75, -1.0], rad: 0.05, c: COL.yellow }, { k: 'box', s: [0.2, 0.25, 0.3], p: [1.7, 0.6, 0.4], c: '#ca8a04' }, { k: 'box', s: [0.2, 0.25, 0.3], p: [1.7, 0.6, -0.4], c: '#ca8a04' }],
      { k: 'spin', at: [1.7, 0.75, 0], ax: 'z', speed: 25 }),
    part('drum-frame', 'Drum frame and rubber mounts', 'structure', 'Holds the drum. Rubber isolators keep the vibration out of the rest of the machine; cracked mounts must be replaced.',
      [{ k: 'box', s: [1.9, 0.4, 0.12], p: [1.6, 1.3, 1.15], c: Y }, { k: 'box', s: [1.9, 0.4, 0.12], p: [1.6, 1.3, -1.15], c: Y }, { k: 'box', s: [0.2, 0.3, 2.3], p: [0.65, 1.3, 0], c: Y }]),
    part('drum-motor', 'Drum drive motor', 'drivetrain', 'Hydraulic motor and gearbox turning the drum.',
      [{ k: 'cyl', rad: 0.2, h: 0.25, p: [1.7, 0.75, 1.0], ax: 'z', c: '#6d28d9' }]),
    part('scrapers', 'Scraper bars', 'work', 'Clean the drum as it turns. Set them close to the drum, not touching.',
      [{ k: 'box', s: [0.05, 0.05, 2.1], p: [2.48, 0.85, 0], c: COL.darkSteel }, { k: 'box', s: [0.05, 0.05, 2.1], p: [0.92, 0.85, 0], c: COL.darkSteel }]),
    part('hinge', 'Articulation hinge and steering cylinders', 'steering', 'Centre pivot with an oscillation joint so drum and rear axle follow uneven ground. Fit the frame lock before working in the hinge.',
      [{ k: 'cyl', rad: 0.12, h: 0.6, p: [0.3, 1.1, 0], c: '#d4d4d8' }, { k: 'rod', a: [-0.2, 1.0, 0.45], b: [0.7, 1.15, 0.6], rad: 0.05, c: COL.darkSteel }]),
    part('rear-frame', 'Rear frame and engine enclosure', 'structure', 'Carries the engine, pumps, tanks and cab.',
      [{ k: 'box', s: [2.6, 1.0, 1.7], p: [-1.2, 1.3, 0], c: Y }]),
    part('engine', 'Engine', 'engine', 'Diesel driving the hydrostatic and vibration pumps.',
      [{ k: 'box', s: [1.0, 0.6, 0.8], p: [-1.6, 1.4, 0], c: '#475569' }]),
    part('pumps', 'Hydrostatic drive pump and vibration pump', 'hydraulic', 'A variable pump drives both motors (closed loop); a second pump runs the vibration motor. Charge pressure must be right or the machine creeps or will not move.',
      [{ k: 'cyl', rad: 0.12, h: 0.45, p: [-0.8, 1.2, 0], ax: 'x', c: '#c2410c' }]),
    part('radiator', 'Radiator and hydraulic oil cooler', 'cooling', 'At the rear. The hydrostatic oil runs hot: keep the cooler clean.',
      [{ k: 'box', s: [0.1, 0.8, 1.2], p: [-2.5, 1.4, 0], c: '#0ea5e9' }]),
    part('rear-axle', 'Rear axle with drive motor and brakes', 'drivetrain', 'Driven by its own hydraulic motor, with spring-applied, hydraulically released brakes.',
      [{ k: 'cyl', rad: 0.15, h: 1.8, p: [-1.4, 0.75, 0], ax: 'z', c: '#6d28d9' }]),
    part('rear-wheels', 'Rear wheels', 'drivetrain', 'Wide traction tyres on the rear axle, turned by its hydraulic motor; they push the machine while the drum compacts.',
      [...wheel([-1.4, 0.75, 0.95], 0.75, 0.5), ...wheel([-1.4, 0.75, -0.95], 0.75, 0.5)],
      { k: 'spin', at: [-1.4, 0.75, 0], ax: 'z', speed: -0.8 }),
    part('cab', 'Cab or ROPS canopy', 'operator', 'Drive lever (forward-neutral-reverse and speed), vibration switch and amplitude selector. Never jump off: use the steps.',
      [{ k: 'box', s: [1.2, 1.5, 1.3], p: [-0.5, 2.55, 0], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.25, 0.08, 1.35], p: [-0.5, 3.32, 0], c: Y }]),
    part('tanks', 'Fuel and hydraulic tanks', 'fuel', 'Fill the hydraulic tank only with the oil grade in the manual; hydrostatic pumps are sensitive to dirt.',
      [{ k: 'box', s: [0.6, 0.5, 0.25], p: [-0.6, 1.05, 0.98], c: '#ca8a04' }, { k: 'box', s: [0.6, 0.5, 0.25], p: [-0.6, 1.05, -0.98], c: '#c2410c' }]),
    part('battery', 'Battery', 'electrical', '12 V or 24 V with an isolator. Turn the isolator off when the machine stands for long.',
      [{ k: 'box', s: [0.35, 0.22, 0.25], p: [-2.1, 0.95, 0.6], c: COL.black }]),
    part('exhaust', 'Exhaust and air intake', 'air', 'Stack and air cleaner on the engine hood.',
      [{ k: 'rod', a: [-1.8, 1.8, -0.4], b: [-1.8, 2.4, -0.4], rad: 0.05, c: '#57534e' }]),
  ],
  flows: [
    { id: 'hydrostatic', sys: 'hydraulic', label: 'Hydrostatic loop: pump to drum motor and back', pts: [[-0.6, 1.2, 0.1], [0.3, 1.0, 0.5], [1.2, 1.0, 0.9], [1.7, 0.75, 0.95], [1.2, 0.85, 0.75], [0.2, 0.9, 0.3], [-0.6, 1.15, -0.1]], speed: 1.3, closed: true },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[-1.9, 1.6, 0.2], [-2.45, 1.7, 0.2], [-2.45, 1.1, -0.2], [-1.9, 1.15, -0.2]], speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine to stack', pts: [[-1.7, 1.6, -0.3], [-1.8, 1.8, -0.4], [-1.8, 2.45, -0.4]], c: '#a8a29e', speed: 1.4 },
  ],
};
