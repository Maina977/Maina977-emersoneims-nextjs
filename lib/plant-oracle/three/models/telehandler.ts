/**
 * Telescopic handler (telehandler), 3 to 4 tonne, 13 to 17 metre class, four-wheel drive and
 * four-wheel steer. Our own simplified layout, not one maker's machine.
 */
import type { Model3D, V3 } from '../types';
import { COL, part, on, wheel } from '../kit';

const Y = COL.body;
const BOOM_PIVOT: V3 = [-1.55, 1.75, -0.15];

export const telehandler: Model3D = {
  id: 'telehandler',
  title: 'Telehandler (telescopic handler)',
  kind: 'machine',
  intro:
    'A telescopic boom pivoted at the rear of the frame lifts and reaches forward. The lift cylinder raises the boom, an extension cylinder inside it slides the inner sections out, and a compensation cylinder keeps the forks level as the boom rises. The load moment indicator warns and cuts out boom movements that would tip the machine forward. The engine sits beside the boom and drives all four wheels through a hydrostatic or torque-converter transmission. The animation shows the boom lifting and extending, the wheels turning and the hydraulic, cooling and exhaust flows.',
  cam: [7.5, 5, 7.5],
  parts: [
    part('chassis', 'Chassis', 'structure', 'Low frame between the axles, with the boom pivot at the rear and the engine on one side.',
      [{ k: 'box', s: [3.6, 0.45, 0.9], p: [0, 0.75, 0], c: '#3f3f46' }]),
    part('axles', 'Front and rear axles (driven and steered)', 'drivetrain', 'Both axles drive and steer. Steering modes: front-wheel, four-wheel (tight turns) and crab (sideways).',
      [{ k: 'cyl', rad: 0.14, h: 1.7, p: [1.4, 0.6, 0], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.14, h: 1.7, p: [-1.4, 0.6, 0], ax: 'z', c: '#6d28d9' }]),
    part('wheels', 'Wheels and tyres', 'drivetrain', 'Foam-filled tyres are common on sites with sharp debris.',
      [...wheel([1.4, 0.62, 0.95], 0.62, 0.45), ...wheel([1.4, 0.62, -0.95], 0.62, 0.45), ...wheel([-1.4, 0.62, 0.95], 0.62, 0.45), ...wheel([-1.4, 0.62, -0.95], 0.62, 0.45)],
      { k: 'spin', at: [0, 0.62, 0], ax: 'z', speed: -1 }),
    part('stabilisers', 'Front stabilisers and frame levelling', 'hydraulic', 'Legs at the front for high, long lifts. Frame levelling (sway) sets the boom upright on sloping ground before lifting.',
      [{ k: 'rod', a: [2.0, 0.9, 0.5], b: [2.2, 0.08, 1.0], rad: 0.07, c: Y }, { k: 'rod', a: [2.0, 0.9, -0.5], b: [2.2, 0.08, -1.0], rad: 0.07, c: Y }]),
    part('cab', 'Cab with ROPS and FOPS', 'operator', 'Usually on the left of the boom. Joystick for boom and attachment, and the load chart and load moment indicator display.',
      [{ k: 'box', s: [1.6, 1.6, 0.9], p: [0.0, 1.75, 0.7], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.65, 0.07, 0.95], p: [0.0, 2.58, 0.7], c: Y }]),
    part('lmi', 'Load moment indicator', 'electrical', 'Measures the load on the rear axle (or in the boom) and warns, then stops the boom movements that would tip the machine forward. Never bypass it.',
      [{ k: 'box', s: [0.15, 0.12, 0.2], p: [0.45, 1.9, 0.5], c: '#16a34a' }]),
    part('engine', 'Engine', 'engine', 'Usually beside the boom on the right, behind a side door.',
      [{ k: 'box', s: [1.3, 0.7, 0.6], p: [-0.5, 1.2, -0.8], c: '#475569' }]),
    part('radiator', 'Radiator and coolers', 'cooling', 'At the rear of the engine bay. Keep the grille clear of dust and debris.',
      [{ k: 'box', s: [0.1, 0.65, 0.6], p: [-1.2, 1.2, -0.8], c: '#0ea5e9' }]),
    part('transmission', 'Transmission (hydrostatic or torque converter)', 'drivetrain', 'Drives both axles through propeller shafts.',
      [{ k: 'box', s: [0.6, 0.4, 0.45], p: [0.2, 0.75, 0], c: '#7c3aed' }]),
    part('pump', 'Hydraulic pump and control valve', 'hydraulic', 'Load-sensing pump and the valve block for lift, extend, tilt and auxiliary services. Holding valves on each cylinder stop the boom falling if a hose bursts.',
      [{ k: 'cyl', rad: 0.1, h: 0.35, p: [0.3, 0.95, -0.55], ax: 'x', c: '#c2410c' }, { k: 'box', s: [0.4, 0.25, 0.3], p: [0.8, 1.0, -0.25], c: COL.darkSteel }]),
    part('tanks', 'Fuel and hydraulic tanks', 'fuel', 'Side tanks in the chassis. Keep the hydraulic oil clean and drain water from the fuel.',
      [{ k: 'box', s: [0.7, 0.4, 0.2], p: [0.9, 0.8, 0.6], c: '#ca8a04' }, { k: 'box', s: [0.7, 0.4, 0.2], p: [0.9, 0.8, -0.6], c: '#c2410c' }]),
    part('boom', 'Boom (outer section)', 'work', 'Box-section boom pivoted at the rear. Check for cracks at the pivot and the lift-cylinder mount.',
      [{ k: 'box', s: [4.2, 0.45, 0.4], p: [0.5, 2.05, -0.15], r: [0, 0, 0.12], c: Y }],
      { k: 'swing', at: BOOM_PIVOT, ax: 'z', amp: 0.28, speed: 0.5, phase: -Math.PI / 2 }),
    on('boom', part('inner-boom', 'Inner boom sections and wear pads', 'work', 'Slide out of the outer section on wear pads. Keep the pads adjusted and the sliding faces greased.',
      [{ k: 'box', s: [3.2, 0.34, 0.3], p: [1.9, 2.25, -0.15], r: [0, 0, 0.12], c: '#fcd34d' }],
      { k: 'slide', dir: [0.993, 0.12, 0], amp: 0.6, speed: 0.5, offset: 0.6 })),
    on('inner-boom', part('carriage', 'Carriage, quick hitch and forks', 'work', 'Takes forks, buckets, jibs and work platforms. Only use attachments approved for the machine, with their own load chart.',
      [{ k: 'box', s: [0.1, 0.8, 1.2], p: [3.6, 2.3, -0.15], c: COL.darkSteel }, { k: 'box', s: [1.1, 0.06, 0.12], p: [4.15, 1.95, 0.25], c: COL.black }, { k: 'box', s: [1.1, 0.06, 0.12], p: [4.15, 1.95, -0.55], c: COL.black }])),
    on('boom', part('lift-cyl', 'Lift cylinder', 'hydraulic', 'Raises the boom from a mount on the chassis.',
      [{ k: 'rod', a: [-0.4, 1.0, -0.15], b: [0.4, 2.0, -0.15], rad: 0.1, c: COL.darkSteel }])),
    on('boom', part('ext-cyl', 'Extension cylinder', 'hydraulic', 'Inside the boom, pushes the inner sections out.',
      [{ k: 'rod', a: [-1.0, 1.95, -0.15], b: [1.5, 2.25, -0.15], rad: 0.06, c: '#e5e7eb', o: 0.6 }])),
    on('boom', part('comp-cyl', 'Compensation and tilt cylinders', 'hydraulic', 'The compensation cylinder pushes oil to the tilt cylinder as the boom rises, so the forks stay level automatically.',
      [{ k: 'rod', a: [-1.3, 1.6, 0.15], b: [-0.6, 2.1, 0.15], rad: 0.05, c: COL.darkSteel }])),
    part('battery', 'Battery', 'electrical', '12 V with an isolator in the engine bay. Keep terminals tight and clean.',
      [{ k: 'box', s: [0.3, 0.22, 0.2], p: [-0.9, 0.95, -0.4], c: COL.black }]),
    part('exhaust', 'Exhaust', 'air', 'Exits at the rear or top of the engine bay.',
      [{ k: 'rod', a: [-0.8, 1.55, -1.0], b: [-0.8, 2.05, -1.0], rad: 0.05, c: '#57534e' }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to valve to lift cylinder', pts: [[0.3, 0.95, -0.45], [0.8, 1.05, -0.15], [0.0, 1.1, -0.15], [-0.4, 1.05, -0.15]], speed: 1.2 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[-0.4, 1.45, -0.7], [-1.15, 1.5, -0.7], [-1.15, 0.95, -0.9], [-0.4, 0.95, -0.9]], speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine to exhaust', pts: [[-0.6, 1.3, -1.0], [-0.8, 1.55, -1.0], [-0.8, 2.1, -1.0]], c: '#a8a29e', speed: 1.4 },
  ],
};
