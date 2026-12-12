/**
 * Backhoe loader: front loader and rear backhoe on a rigid four-wheel-drive frame. Our own
 * simplified layout, not one maker's machine.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on, wheel } from '../kit';

const Y = COL.body;
const KING: V3 = [-2.05, 1.15, 0];
const BOOM_FOOT: V3 = [-2.25, 1.2, 0];
const BOOM_TIP: V3 = [-4.5, 2.8, 0];
const DIP_END: V3 = [-4.75, 0.45, 0];
const loaderArm = (z: number): Shape => ({ k: 'rod', a: [0.6, 2.2, z], b: [2.9, 0.55, z], rad: 0.1, c: Y });
const leg = (z: number): Shape[] => [{ k: 'rod', a: [-2.0, 1.1, z * 0.55], b: [-2.1, 0.15, z], rad: 0.08, c: Y }, { k: 'box', s: [0.4, 0.06, 0.35], p: [-2.1, 0.1, z], c: '#52525b' }];

export const backhoeLoader: Model3D = {
  id: 'backhoe-loader',
  title: 'Backhoe loader',
  kind: 'machine',
  intro:
    'One engine and one hydraulic pump work both ends. The front loader lifts and tilts its bucket; the backhoe at the rear swings on its kingpost and digs with boom, dipper and bucket while the stabiliser legs and the front bucket hold the machine still. Drive goes through a torque converter and shuttle gearbox to both axles. The animation shows the backhoe digging and the stabilisers working, with the hydraulic, cooling and exhaust flows.',
  cam: [8, 5.5, 8],
  parts: [
    part('frame', 'Main frame', 'structure', 'Rigid frame carrying both axles, the engine, the cab and both work ends.',
      [{ k: 'box', s: [4.0, 0.5, 1.0], p: [0.2, 0.95, 0], c: '#3f3f46' }]),
    part('hood', 'Engine hood', 'structure', 'Lifts for daily checks. Keep the grille and radiator clear of grass and dust.',
      [{ k: 'box', s: [1.3, 0.65, 0.95], p: [1.55, 1.55, 0], c: Y }]),
    part('engine', 'Engine', 'engine', 'Four-cylinder diesel under the hood driving the transmission and the hydraulic pump.',
      [{ k: 'box', s: [0.9, 0.55, 0.6], p: [1.45, 1.4, 0], c: '#475569' }]),
    part('radiator', 'Radiator and coolers', 'cooling', 'Engine coolant, hydraulic oil and often transmission oil coolers at the front.',
      [{ k: 'box', s: [0.08, 0.55, 0.8], p: [2.15, 1.5, 0], c: '#0ea5e9' }]),
    part('front-axle', 'Front axle (steering, driven on 4WD)', 'steering', 'Pivots at the centre. Steering cylinder and track rod sit behind it.',
      [{ k: 'cyl', rad: 0.12, h: 1.5, p: [1.1, 0.55, 0], ax: 'z', c: '#374151' }]),
    part('front-wheels', 'Front wheels', 'steering', 'Smaller steering wheels; on 4WD machines they are also driven.',
      [...wheel([1.1, 0.55, 0.9], 0.55, 0.35), ...wheel([1.1, 0.55, -0.9], 0.55, 0.35)]),
    part('rear-axle', 'Rear axle with differential lock and brakes', 'drivetrain', 'Main driving axle with wet brakes. Engage the diff-lock in soft ground, not when turning.',
      [{ k: 'cyl', rad: 0.16, h: 1.6, p: [-1.1, 0.75, 0], ax: 'z', c: '#6d28d9' }, { k: 'sph', rad: 0.26, p: [-1.1, 0.75, 0], c: '#6d28d9' }]),
    part('rear-wheels', 'Rear wheels', 'drivetrain', 'Large driving wheels. Lugs pointing forward at the top.',
      [...wheel([-1.1, 0.75, 1.0], 0.75, 0.45), ...wheel([-1.1, 0.75, -1.0], 0.75, 0.45)]),
    part('transmission', 'Torque converter and shuttle gearbox', 'drivetrain', 'Forward-reverse shuttle with four or more speeds. Check the oil hot, at idle, on level ground.',
      [{ k: 'box', s: [0.7, 0.45, 0.5], p: [0.3, 0.75, 0], c: '#7c3aed' }]),
    part('cab', 'Cab with ROPS and FOPS', 'operator', 'The seat turns round to face the backhoe. Loader controls on the right, backhoe levers or joysticks at the rear.',
      [{ k: 'box', s: [1.5, 1.7, 1.3], p: [-0.35, 2.05, 0], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.55, 0.08, 1.35], p: [-0.35, 2.92, 0], c: Y }]),
    part('loader-arms', 'Loader arms', 'work', 'Raise the front bucket. Use the bucket on the ground as a third stabiliser when digging with the backhoe.',
      [loaderArm(0.85), loaderArm(-0.85), { k: 'rod', a: [1.6, 1.5, 0.85], b: [1.6, 1.5, -0.85], rad: 0.08, c: Y }]),
    part('loader-cyl', 'Loader lift and tilt cylinders', 'hydraulic', 'Lift cylinders raise the arms; the tilt cylinders curl the bucket. A self-levelling linkage keeps the bucket angle as it lifts.',
      [{ k: 'rod', a: [0.9, 1.0, 0.75], b: [1.8, 1.35, 0.75], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [0.9, 1.0, -0.75], b: [1.8, 1.35, -0.75], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [1.2, 2.0, 0.75], b: [2.5, 1.05, 0.75], rad: 0.06, c: COL.darkSteel }, { k: 'rod', a: [1.2, 2.0, -0.75], b: [2.5, 1.05, -0.75], rad: 0.06, c: COL.darkSteel }]),
    part('loader-bucket', 'Loader bucket (general purpose or 4-in-1)', 'work', 'A 4-in-1 bucket opens like a clam to grab, doze and grade. Check its clam cylinders and hoses.',
      [{ k: 'box', s: [0.8, 0.75, 2.2], p: [3.1, 0.45, 0], r: [0, 0, 0.12], c: '#52525b' }]),
    part('kingpost', 'Kingpost (swing casting)', 'work', 'Pivots on two vertical pins at the rear of the frame. Many machines can slide the kingpost sideways (side shift) to dig against a wall.',
      [{ k: 'box', s: [0.35, 0.7, 0.5], p: KING, c: Y }, { k: 'rod', a: [-1.85, 0.85, 0.35], b: [-1.85, 1.45, 0.35], rad: 0.06, c: '#d4d4d8' }],
      { k: 'swing', at: KING, ax: 'y', amp: 0.6, speed: 0.4 }),
    part('swing-cyl', 'Swing cylinders', 'hydraulic', 'Two cylinders turn the kingpost. Cushioning at the end of stroke stops it slamming; worn cushions make it bang.',
      [{ k: 'rod', a: [-1.6, 1.0, 0.45], b: [-2.0, 1.0, 0.25], rad: 0.06, c: COL.darkSteel }, { k: 'rod', a: [-1.6, 1.0, -0.45], b: [-2.0, 1.0, -0.25], rad: 0.06, c: COL.darkSteel }]),
    on('kingpost', part('boom', 'Backhoe boom', 'work', 'Curved boom pinned to the kingpost. A transport lock holds it upright for road travel.',
      [{ k: 'rod', a: BOOM_FOOT, b: [-3.4, 3.0, 0], rad: 0.15, c: Y }, { k: 'rod', a: [-3.4, 3.0, 0], b: BOOM_TIP, rad: 0.14, c: Y }],
      { k: 'swing', at: BOOM_FOOT, ax: 'z', amp: 0.15, speed: 0.7 })),
    on('boom', part('boom-cyl', 'Boom cylinder', 'hydraulic', 'Raises and lowers the boom. Drift with the lever in neutral points to worn piston seals or a leaking valve.',
      [{ k: 'rod', a: [-2.05, 1.0, 0], b: [-2.75, 2.15, 0], rad: 0.09, c: COL.darkSteel }, { k: 'rod', a: [-2.75, 2.15, 0], b: [-3.15, 2.75, 0], rad: 0.045, c: '#e5e7eb' }])),
    on('boom', part('dipper-cyl', 'Dipper (crowd) cylinder', 'hydraulic', 'Pulls the dipper in to dig and pushes it out.',
      [{ k: 'rod', a: [-3.2, 3.25, 0], b: [-4.0, 3.4, 0], rad: 0.08, c: COL.darkSteel }, { k: 'rod', a: [-4.0, 3.4, 0], b: [-4.45, 3.35, 0], rad: 0.04, c: '#e5e7eb' }])),
    on('boom', part('dipper', 'Dipper (stick), with extending dipper if fitted', 'work', 'Carries the bucket. An extending dipper slides out to reach deeper; keep its wear pads adjusted.',
      [{ k: 'rod', a: [-4.45, 3.35, 0], b: DIP_END, rad: 0.11, c: Y }],
      { k: 'swing', at: BOOM_TIP, ax: 'z', amp: 0.3, speed: 0.7, phase: 0.8 })),
    on('dipper', part('bucket-cyl', 'Bucket cylinder and links', 'hydraulic', 'Curls the backhoe bucket through the tipping links.',
      [{ k: 'rod', a: [-4.4, 2.95, 0.12], b: [-4.6, 1.2, 0.12], rad: 0.065, c: COL.darkSteel }])),
    on('dipper', part('backhoe-bucket', 'Backhoe bucket and teeth', 'work', 'Quick-hitch mounted on most machines. Check the hitch locking pin before every lift.',
      [{ k: 'box', s: [0.55, 0.65, 0.6], p: [-4.85, 0.35, 0], r: [0, 0, -0.4], c: '#52525b' }],
      { k: 'swing', at: DIP_END, ax: 'z', amp: 0.5, speed: 0.7, phase: 1.6 })),
    part('stabilisers', 'Stabiliser legs and cylinders', 'hydraulic', 'Lift the rear wheels clear and hold the machine level while digging. Lower them before digging; raise them fully before travelling.',
      [...leg(1.05), ...leg(-1.05)],
      { k: 'slide', dir: [0, 1, 0], amp: 0.05, speed: 0.35 }),
    part('pump', 'Hydraulic pump', 'hydraulic', 'Gear pump (often tandem) or variable piston pump driven from the gearbox, supplying both ends and the steering.',
      [{ k: 'cyl', rad: 0.1, h: 0.35, p: [0.7, 0.85, 0.35], ax: 'x', c: '#c2410c' }]),
    part('valves', 'Loader valve and backhoe valve', 'hydraulic', 'Separate valve blocks for each end, each with its relief valves.',
      [{ k: 'box', s: [0.35, 0.25, 0.35], p: [0.6, 1.35, 0.4], c: COL.darkSteel }, { k: 'box', s: [0.45, 0.3, 0.6], p: [-1.45, 1.45, 0], c: COL.darkSteel }]),
    part('hyd-tank', 'Hydraulic tank', 'hydraulic', 'Read the level with the machine in the position on the decal (usually both buckets on the ground, stabilisers up).',
      [{ k: 'box', s: [0.6, 0.5, 0.3], p: [-0.2, 1.05, 0.68], c: '#c2410c' }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'Side tank. Drain the water separator daily.',
      [{ k: 'box', s: [0.6, 0.5, 0.3], p: [-0.2, 1.05, -0.68], c: '#ca8a04' }]),
    part('battery', 'Battery', 'electrical', 'Under a step or in a side box, with an isolator.',
      [{ k: 'box', s: [0.3, 0.22, 0.2], p: [0.75, 1.3, -0.4], c: COL.black }]),
    part('exhaust', 'Exhaust and air intake', 'air', 'Vertical exhaust and the air cleaner intake on the hood.',
      [{ k: 'rod', a: [1.3, 1.85, -0.3], b: [1.3, 2.6, -0.3], rad: 0.05, c: '#57534e' }, { k: 'cyl', rad: 0.07, h: 0.12, p: [1.7, 1.95, 0.3], c: COL.black }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to backhoe valve to boom cylinder', pts: [[0.7, 0.85, 0.2], [-0.5, 1.2, 0.2], [-1.45, 1.45, 0.1], [-2.0, 1.1, 0.0]], speed: 1.2 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[1.7, 1.6, 0.2], [2.1, 1.7, 0.2], [2.1, 1.3, -0.2], [1.7, 1.25, -0.2]], speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine to exhaust', pts: [[1.45, 1.5, -0.25], [1.3, 1.85, -0.3], [1.3, 2.65, -0.3]], c: '#a8a29e', speed: 1.4 },
  ],
};
