/**
 * Crawler dozer with a front blade and rear ripper, 15 to 20 tonne class. Our own simplified
 * layout, not one maker's machine.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on } from '../kit';

const Y = COL.body;
const TZ = 0.95;
const trackSide = (z: number): Shape[] => [
  { k: 'box', s: [3.0, 0.11, 0.55], p: [0, 0.8, z], c: '#27272a' },
  { k: 'box', s: [3.0, 0.11, 0.55], p: [0, 0.05, z], c: '#27272a' },
  { k: 'box', s: [2.7, 0.45, 0.25], p: [0, 0.42, z], c: '#3f3f46' },
];
const TRUNNION: V3 = [-0.1, 0.42, 0];
const RIPPER_PIVOT: V3 = [-1.75, 1.0, 0];

export const dozer: Model3D = {
  id: 'dozer',
  title: 'Crawler dozer with blade and ripper',
  kind: 'machine',
  intro:
    'The engine drives the tracks through a torque converter and powershift transmission (or hydrostatic pumps and motors) to the final drives. Steering slows or reverses one track. The blade is pushed by the push arms from the track frames and lifted by the lift cylinders; a tilt cylinder tips one end down. The rear ripper breaks hard ground before dozing. The animation shows the blade lifting, the ripper working, the tracks turning and the cooling, hydraulic and exhaust flows.',
  cam: [7.5, 5, 7.5],
  parts: [
    part('tracks', 'Track chains, shoes and track frames', 'drivetrain', 'Single-grouser shoes for traction. Check track sag and the wear on pins, bushes, links and rollers regularly: undercarriage is the biggest running cost.',
      [...trackSide(TZ), ...trackSide(-TZ)]),
    part('sprockets', 'Sprockets', 'drivetrain', 'Driven by the final drives. Segments bolt on and are replaced when the teeth are hooked.',
      [{ k: 'cyl', rad: 0.42, h: 0.3, p: [-1.5, 0.43, TZ], ax: 'z', c: '#52525b' }, { k: 'cyl', rad: 0.42, h: 0.3, p: [-1.5, 0.43, -TZ], ax: 'z', c: '#52525b' }],
      { k: 'spin', at: [-1.5, 0.43, 0], ax: 'z', speed: -1.2 }),
    part('idlers', 'Front idlers', 'drivetrain', 'Guide the chain at the front. Behind them the recoil spring and grease adjuster set the track tension.',
      [{ k: 'cyl', rad: 0.38, h: 0.28, p: [1.5, 0.43, TZ], ax: 'z', c: '#71717a' }, { k: 'cyl', rad: 0.38, h: 0.28, p: [1.5, 0.43, -TZ], ax: 'z', c: '#71717a' }],
      { k: 'spin', at: [1.5, 0.43, 0], ax: 'z', speed: -1.33 }),
    part('final-drives', 'Final drives', 'drivetrain', 'Planetary or spur reduction at each sprocket. Leaking oil at the duo-cone seal means the seal must be replaced before the bearings fail.',
      [{ k: 'cyl', rad: 0.3, h: 0.3, p: [-1.5, 0.45, TZ - 0.35], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.3, h: 0.3, p: [-1.5, 0.45, -TZ + 0.35], ax: 'z', c: '#6d28d9' }]),
    part('equaliser', 'Equaliser bar', 'structure', 'Cross bar that lets the two track frames rock up and down independently. Its centre pin and end bushes need greasing.',
      [{ k: 'box', s: [0.2, 0.18, 2.0], p: [0.6, 0.82, 0], c: '#52525b' }]),
    part('mainframe', 'Main frame and engine enclosure', 'structure', 'Carries the engine, transmission, cab and the cooling package.',
      [{ k: 'box', s: [3.0, 0.9, 1.2], p: [0.1, 1.3, 0], c: Y }]),
    part('engine', 'Engine', 'engine', 'Diesel at the front of the machine, behind the radiator.',
      [{ k: 'box', s: [1.2, 0.75, 0.85], p: [0.85, 1.35, 0], c: '#475569' }]),
    part('radiator', 'Radiator and coolers', 'cooling', 'Front-mounted cooler package behind a guard. Clean it from the fan side outwards; in dusty work clean it every shift.',
      [{ k: 'box', s: [0.12, 0.9, 1.0], p: [1.62, 1.35, 0], c: '#0ea5e9' }]),
    part('transmission', 'Torque converter, powershift transmission and steering', 'drivetrain', 'Three forward and three reverse speeds on most machines. Steering clutches and brakes, or a differential steering unit, turn the machine.',
      [{ k: 'box', s: [0.9, 0.55, 0.7], p: [-0.65, 1.0, 0], c: '#7c3aed' }]),
    part('cab', 'Cab with ROPS and FOPS', 'operator', 'Decelerator pedal, steering tiller or levers, and the blade and ripper levers.',
      [{ k: 'box', s: [1.3, 1.45, 1.15], p: [-0.65, 2.45, 0], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.35, 0.08, 1.2], p: [-0.65, 3.2, 0], c: Y }]),
    part('push-arms', 'Push arms (C-frame)', 'work', 'Carry the blade from trunnions on the track frames. Worn trunnion bushes let the blade wander.',
      [{ k: 'rod', a: [-0.1, 0.42, 1.25], b: [2.45, 0.42, 1.25], rad: 0.1, c: Y }, { k: 'rod', a: [-0.1, 0.42, -1.25], b: [2.45, 0.42, -1.25], rad: 0.1, c: Y }],
      { k: 'swing', at: TRUNNION, ax: 'z', amp: 0.07, speed: 0.6, phase: Math.PI / 2 }),
    on('push-arms', part('blade', 'Blade, cutting edges and end bits', 'work', 'Reversible cutting edges and replaceable end bits bolt on. Turn the edges before the blade itself wears.',
      [{ k: 'box', s: [0.25, 1.3, 3.3], p: [2.6, 0.75, 0], r: [0, 0, -0.08], c: Y }, { k: 'box', s: [0.12, 0.12, 3.3], p: [2.72, 0.08, 0], c: COL.darkSteel }])),
    on('push-arms', part('tilt-cyl', 'Tilt cylinder and brace', 'hydraulic', 'Tips one end of the blade down to cut a ditch or break a crust. The fixed brace on the other side can be adjusted to set the blade pitch.',
      [{ k: 'rod', a: [1.2, 0.5, 1.25], b: [2.45, 1.2, 1.15], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [1.2, 0.5, -1.25], b: [2.45, 1.2, -1.15], rad: 0.06, c: Y }])),
    part('lift-cyl', 'Blade lift cylinders', 'hydraulic', 'Lift, lower and float the blade. Float lets the blade follow the ground on its own weight.',
      [{ k: 'rod', a: [1.5, 1.85, 0.7], b: [2.45, 1.15, 0.8], rad: 0.08, c: COL.darkSteel }, { k: 'rod', a: [1.5, 1.85, -0.7], b: [2.45, 1.15, -0.8], rad: 0.08, c: COL.darkSteel }]),
    part('ripper', 'Ripper (shank and tip)', 'work', 'Rips hard ground and rock. Replace the tip and protector before the shank wears; rip in a straight line, never while turning.',
      [{ k: 'box', s: [0.25, 0.25, 1.6], p: [-2.2, 0.9, 0], c: Y }, { k: 'box', s: [0.18, 1.0, 0.12], p: [-2.35, 0.35, 0], r: [0, 0, -0.25], c: COL.darkSteel }, { k: 'box', s: [0.25, 0.1, 0.12], p: [-2.2, -0.15, 0], r: [0, 0, -0.5], c: COL.yellow }],
      { k: 'swing', at: RIPPER_PIVOT, ax: 'z', amp: 0.15, speed: 0.6 }),
    part('ripper-cyl', 'Ripper cylinders', 'hydraulic', 'Raise and lower the ripper. Shank pin holes set the ripping depth.',
      [{ k: 'rod', a: [-1.55, 1.5, 0.45], b: [-2.15, 1.05, 0.45], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [-1.55, 1.5, -0.45], b: [-2.15, 1.05, -0.45], rad: 0.07, c: COL.darkSteel }]),
    part('pump', 'Hydraulic pump and control valve', 'hydraulic', 'Implement pump driven from the engine, with the valve for lift, tilt and ripper and their relief valves.',
      [{ k: 'cyl', rad: 0.1, h: 0.35, p: [0.1, 1.0, 0.45], ax: 'x', c: '#c2410c' }, { k: 'box', s: [0.4, 0.25, 0.35], p: [-0.3, 1.85, 0.4], c: COL.darkSteel }]),
    part('hyd-tank', 'Hydraulic tank', 'hydraulic', 'Read the sight glass with the blade and ripper on the ground.',
      [{ k: 'box', s: [0.5, 0.6, 0.4], p: [-1.15, 1.9, 0.45], c: '#c2410c' }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'At the rear, protected by the ripper frame. Drain water from the tank sump.',
      [{ k: 'box', s: [0.5, 0.7, 1.1], p: [-1.65, 1.5, 0], c: '#ca8a04' }]),
    part('battery', 'Batteries (24 V)', 'electrical', 'In a box on the fender, with the isolator switch.',
      [{ k: 'box', s: [0.45, 0.22, 0.35], p: [-1.0, 1.0, -0.85], c: COL.black }]),
    part('exhaust', 'Exhaust and air pre-cleaner', 'air', 'Stack and pre-cleaner on the hood. Empty the pre-cleaner bowl before it reaches the mark.',
      [{ k: 'rod', a: [0.9, 1.75, -0.3], b: [0.9, 2.5, -0.3], rad: 0.06, c: '#57534e' }, { k: 'cyl', rad: 0.12, h: 0.25, p: [0.5, 1.95, 0.3], c: COL.black }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to valve to blade lift cylinders', pts: [[0.1, 1.0, 0.4], [-0.3, 1.85, 0.4], [0.6, 1.9, 0.6], [1.5, 1.85, 0.7]], speed: 1.2 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[1.1, 1.6, 0.2], [1.6, 1.75, 0.2], [1.6, 1.0, -0.2], [1.1, 1.0, -0.2]], speed: 1 },
    { id: 'drive', sys: 'drivetrain', label: 'Transmission to final drives', pts: [[-0.65, 0.8, 0], [-1.2, 0.55, 0.3], [-1.5, 0.45, 0.6]], speed: 1.5 },
    { id: 'exhaust', sys: 'air', label: 'Engine to stack', pts: [[0.9, 1.5, -0.25], [0.9, 1.75, -0.3], [0.9, 2.55, -0.3]], c: '#a8a29e', speed: 1.4 },
  ],
};
