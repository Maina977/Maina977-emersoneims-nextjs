/**
 * Motor grader with articulated frame, tandem rear drive and circle-mounted moldboard.
 * Our own simplified layout, not one maker's machine.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on, wheel } from '../kit';

const Y = COL.body;
const CIRCLE: V3 = [0.9, 0.55, 0];
const tandem = (z: number): Shape[] => [{ k: 'box', s: [2.1, 0.5, 0.25], p: [-2.35, 0.75, z], c: '#3f3f46' }];

export const grader: Model3D = {
  id: 'grader',
  title: 'Motor grader',
  kind: 'machine',
  intro:
    'The engine at the rear drives four wheels in two tandem bogies through a powershift transmission. The moldboard hangs from the circle, which turns to set the blade angle; the drawbar carries the circle from a ball joint at the front. Two lift cylinders raise each end of the blade and a side-shift cylinder moves it out sideways. The front wheels lean to hold the machine against the side load, and the frame articulates for tight turns. The animation shows the circle turning the blade, the wheels turning and the hydraulic, cooling and exhaust flows.',
  cam: [9, 6, 9],
  parts: [
    part('front-frame', 'Front frame (arch)', 'structure', 'Long arched frame from the front axle back to the articulation joint. The drawbar and lift cylinders hang from it.',
      [{ k: 'rod', a: [3.6, 1.0, 0], b: [2.8, 1.75, 0], rad: 0.16, c: Y }, { k: 'rod', a: [2.8, 1.75, 0], b: [-0.4, 1.75, 0], rad: 0.18, c: Y }]),
    part('front-axle', 'Front axle with wheel lean', 'steering', 'Steering axle pivoted at the centre. Lean cylinders tilt the wheels against the side force of the blade.',
      [{ k: 'box', s: [0.2, 0.2, 1.9], p: [3.6, 0.7, 0], c: '#374151' }, { k: 'rod', a: [3.75, 0.95, 0.6], b: [3.75, 0.95, -0.6], rad: 0.04, c: COL.darkSteel }]),
    part('front-wheels', 'Front wheels', 'steering', 'Steer and lean. On all-wheel-drive graders, hydraulic motors in the front hubs also drive them.',
      [...wheel([3.6, 0.7, 1.05], 0.7, 0.4), ...wheel([3.6, 0.7, -1.05], 0.7, 0.4)],
      { k: 'spin', at: [3.6, 0.7, 0], ax: 'z', speed: -1.0 }),
    part('drawbar', 'Drawbar and ball joint', 'work', 'Connects the circle to the front of the frame through a ball joint. Wear in the ball and the circle wear inserts gives a blade that chatters.',
      [{ k: 'rod', a: [3.35, 0.95, 0], b: [1.5, 0.62, 0.65], rad: 0.08, c: Y }, { k: 'rod', a: [3.35, 0.95, 0], b: [1.5, 0.62, -0.65], rad: 0.08, c: Y }, { k: 'sph', rad: 0.12, p: [3.35, 0.95, 0], c: '#d4d4d8' }]),
    part('circle', 'Circle and circle drive', 'work', 'Toothed ring turned by a hydraulic motor and worm gear to set the blade angle. Adjust the circle wear inserts so it turns without play.',
      [{ k: 'tor', R: 0.85, rad: 0.07, p: CIRCLE, ax: 'y', c: '#52525b' }, { k: 'cyl', rad: 0.12, h: 0.3, p: [1.6, 0.75, 0], c: '#6d28d9' }],
      { k: 'swing', at: CIRCLE, ax: 'y', amp: 0.35, speed: 0.45 }),
    on('circle', part('moldboard', 'Moldboard, cutting edges and end bits', 'work', 'Curved blade that rolls the material along. Bolt-on edges and end bits are wear parts; turn or change them before the moldboard wears.',
      [{ k: 'box', s: [0.15, 0.62, 3.7], p: [0.75, 0.38, 0], r: [0, 0.55, -0.15], c: Y }, { k: 'box', s: [0.1, 0.08, 3.7], p: [0.84, 0.06, 0], r: [0, 0.55, 0], c: COL.darkSteel }])),
    part('lift-cyl', 'Blade lift cylinders and side-shift cylinder', 'hydraulic', 'Left and right lift cylinders raise each end of the blade; the side-shift moves the moldboard sideways along its rails.',
      [{ k: 'rod', a: [1.5, 1.7, 0.6], b: [1.2, 0.75, 0.75], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [1.5, 1.7, -0.6], b: [1.2, 0.75, -0.75], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [1.0, 1.0, 0.95], b: [0.6, 0.55, 0.0], rad: 0.05, c: COL.darkSteel }]),
    part('articulation', 'Articulation joint and cylinders', 'steering', 'Bends the frame behind the cab for tight turns and lets the front run offset from the rear (crab steering).',
      [{ k: 'cyl', rad: 0.12, h: 0.5, p: [-0.45, 1.5, 0], c: '#d4d4d8' }, { k: 'rod', a: [-0.9, 1.4, 0.4], b: [0.0, 1.6, 0.3], rad: 0.05, c: COL.darkSteel }, { k: 'rod', a: [-0.9, 1.4, -0.4], b: [0.0, 1.6, -0.3], rad: 0.05, c: COL.darkSteel }]),
    part('cab', 'Cab with ROPS', 'operator', 'Levers or joysticks for each blade movement. The operator watches the blade toe and heel from the cab.',
      [{ k: 'box', s: [1.3, 1.7, 1.4], p: [-0.55, 2.4, 0], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.35, 0.08, 1.45], p: [-0.55, 3.28, 0], c: Y }]),
    part('rear-frame', 'Rear frame and engine enclosure', 'structure', 'Carries the engine, transmission and tandems.',
      [{ k: 'box', s: [3.0, 0.9, 1.3], p: [-2.4, 1.55, 0], c: Y }]),
    part('engine', 'Engine', 'engine', 'Diesel at the rear, behind the cab; it drives the transmission and the hydraulic pump.',
      [{ k: 'box', s: [1.2, 0.7, 0.9], p: [-2.6, 1.6, 0], c: '#475569' }]),
    part('radiator', 'Radiator and coolers', 'cooling', 'At the very rear behind a grille. Clean it often in dusty road work.',
      [{ k: 'box', s: [0.1, 0.8, 1.1], p: [-3.9, 1.6, 0], c: '#0ea5e9' }]),
    part('transmission', 'Powershift transmission and differential', 'drivetrain', 'Many speeds for grading and travel. The differential lock is used in soft ground.',
      [{ k: 'box', s: [0.8, 0.45, 0.6], p: [-1.6, 1.0, 0], c: '#7c3aed' }]),
    part('tandems', 'Tandem drive cases', 'drivetrain', 'Chain or gear cases rocking on the rear axle, each driving two wheels. Check the oil level in each case.',
      [...tandem(1.1), ...tandem(-1.1)]),
    part('rear-wheels', 'Rear wheels (four, in tandem)', 'drivetrain', 'Driving wheels. Matched tyre sizes and pressures keep the tandems from fighting each other.',
      [...wheel([-1.6, 0.7, 1.4], 0.7, 0.4), ...wheel([-3.1, 0.7, 1.4], 0.7, 0.4), ...wheel([-1.6, 0.7, -1.4], 0.7, 0.4), ...wheel([-3.1, 0.7, -1.4], 0.7, 0.4)]),
    part('ripper', 'Rear ripper or scarifier', 'work', 'Shanks behind the tandems to loosen hard road surfaces before grading.',
      [{ k: 'box', s: [0.2, 0.2, 1.6], p: [-4.2, 0.7, 0], c: Y }, ...[-0.6, 0, 0.6].map((z): Shape => ({ k: 'box', s: [0.12, 0.7, 0.08], p: [-4.25, 0.3, z], c: COL.darkSteel }))]),
    part('valves', 'Hydraulic pump and control valve bank', 'hydraulic', 'Load-sensing piston pump and one valve section per blade movement.',
      [{ k: 'cyl', rad: 0.1, h: 0.3, p: [-1.9, 1.15, 0.5], ax: 'x', c: '#c2410c' }, { k: 'box', s: [0.4, 0.3, 0.8], p: [0.3, 1.9, 0], c: COL.darkSteel }]),
    part('tanks', 'Hydraulic and fuel tanks', 'fuel', 'Side tanks on the rear frame. Keep the hydraulic oil clean and drain water from the fuel.',
      [{ k: 'box', s: [0.7, 0.5, 0.25], p: [-1.6, 1.6, 0.78], c: '#c2410c' }, { k: 'box', s: [0.7, 0.5, 0.25], p: [-1.6, 1.6, -0.78], c: '#ca8a04' }]),
    part('battery', 'Batteries (24 V)', 'electrical', 'Two 12 V batteries in series with an isolator. Keep terminals tight and clean.',
      [{ k: 'box', s: [0.45, 0.22, 0.35], p: [-3.3, 1.15, 0.5], c: COL.black }]),
    part('exhaust', 'Exhaust and air intake', 'air', 'Stack and air cleaner on top of the engine enclosure.',
      [{ k: 'rod', a: [-2.7, 2.0, -0.3], b: [-2.7, 2.7, -0.3], rad: 0.06, c: '#57534e' }, { k: 'cyl', rad: 0.12, h: 0.3, p: [-2.2, 2.15, 0.3], c: COL.black }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to valve bank to blade lift cylinders', pts: [[-1.9, 1.15, 0.4], [-1.0, 1.85, 0.2], [0.3, 1.95, 0.2], [1.5, 1.75, 0.6]], speed: 1.2 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[-3.0, 1.85, 0.2], [-3.85, 1.95, 0.2], [-3.85, 1.3, -0.2], [-3.0, 1.3, -0.2]], speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine to stack', pts: [[-2.6, 1.8, -0.25], [-2.7, 2.0, -0.3], [-2.7, 2.75, -0.3]], c: '#a8a29e', speed: 1.4 },
  ],
};
