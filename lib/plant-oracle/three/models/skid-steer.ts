/**
 * Skid-steer loader: rigid frame, chain-driven wheels, steering by driving one side faster than
 * the other. Our own simplified layout, not one maker's machine.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on, wheel } from '../kit';

const Y = COL.body;
const PIVOT: V3 = [-0.75, 1.75, 0];
const arm = (z: number): Shape[] => [{ k: 'rod', a: [-0.75, 1.75, z], b: [0.55, 1.7, z], rad: 0.08, c: Y }, { k: 'rod', a: [0.55, 1.7, z], b: [1.05, 0.45, z], rad: 0.08, c: Y }];

export const skidSteer: Model3D = {
  id: 'skid-steer',
  title: 'Skid-steer loader',
  kind: 'machine',
  intro:
    'Two hydrostatic pumps, one for each side, drive a hydraulic motor on each side; chains in the side cases turn both wheels on that side. The machine steers by running one side faster than the other, so it can turn on the spot. The lift arms pivot behind the operator and the quick-attach plate takes buckets, forks, brooms and augers. The animation shows the arms lifting and the bucket tilting, the wheels turning, and the hydraulic, cooling and exhaust flows.',
  cam: [4.2, 3.0, 4.2],
  parts: [
    part('frame', 'Main frame and chain cases', 'structure', 'Each side of the frame is an oil-filled chain case. Check the chain-case oil level and the chain tension at service.',
      [{ k: 'box', s: [2.0, 0.55, 0.3], p: [0, 0.55, 0.55], c: '#3f3f46' }, { k: 'box', s: [2.0, 0.55, 0.3], p: [0, 0.55, -0.55], c: '#3f3f46' }, { k: 'box', s: [2.0, 0.2, 0.8], p: [0, 0.45, 0], c: '#3f3f46' }]),
    part('wheels', 'Wheels and tyres', 'drivetrain', 'Both wheels on a side turn together. Skid steering wears tyres fast on hard ground; swap them round to even the wear.',
      [...wheel([0.55, 0.38, 0.85], 0.38, 0.3), ...wheel([-0.55, 0.38, 0.85], 0.38, 0.3), ...wheel([0.55, 0.38, -0.85], 0.38, 0.3), ...wheel([-0.55, 0.38, -0.85], 0.38, 0.3)]),
    part('drive-motors', 'Drive motors and chains', 'drivetrain', 'A hydraulic motor in each chain case drives a sprocket; chains carry the drive to both axles on that side.',
      [{ k: 'cyl', rad: 0.12, h: 0.2, p: [0, 0.5, 0.42], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.12, h: 0.2, p: [0, 0.5, -0.42], ax: 'z', c: '#6d28d9' }]),
    part('cab', 'Operator cab (ROPS and FOPS) and seat bar', 'operator', 'Lowering the seat bar or sitting on the seat switch unlocks the controls. Never work with the arms up unless the arm support is fitted.',
      [{ k: 'box', s: [1.0, 1.15, 0.8], p: [-0.05, 1.4, 0], c: COL.glass, o: 0.45 }, { k: 'box', s: [1.05, 0.06, 0.85], p: [-0.05, 2.0, 0], c: Y }]),
    part('joysticks', 'Joysticks', 'operator', 'Left stick drives and steers, right stick lifts and tilts (or as selected on machines with switchable patterns).',
      [{ k: 'rod', a: [0.15, 1.0, 0.3], b: [0.25, 1.3, 0.3], rad: 0.02, c: COL.black }, { k: 'rod', a: [0.15, 1.0, -0.3], b: [0.25, 1.3, -0.3], rad: 0.02, c: COL.black }]),
    part('engine', 'Engine', 'engine', 'Mounted across the rear. Open the rear door for daily checks.',
      [{ k: 'box', s: [0.6, 0.55, 0.7], p: [-0.8, 1.0, 0], c: '#475569' }]),
    part('radiator', 'Radiator and oil cooler', 'cooling', 'In the rear door area. Clean the screen often: skid steers work in dust and chaff.',
      [{ k: 'box', s: [0.08, 0.5, 0.7], p: [-1.1, 1.05, 0], c: '#0ea5e9' }]),
    part('pumps', 'Hydrostatic pumps and gear pump', 'hydraulic', 'Tandem drive pumps (one per side) and a gear pump for the loader circuit, all driven by the engine.',
      [{ k: 'cyl', rad: 0.1, h: 0.4, p: [-0.35, 0.85, 0], ax: 'x', c: '#c2410c' }]),
    part('hyd-tank', 'Hydraulic tank and filter', 'hydraulic', 'Read the level with the arms down and the bucket flat.',
      [{ k: 'box', s: [0.35, 0.4, 0.2], p: [-0.85, 1.0, 0.48], c: '#c2410c' }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'In the frame at the rear. Drain water from the bottom and refuel at the end of the day.',
      [{ k: 'box', s: [0.35, 0.4, 0.2], p: [-0.85, 1.0, -0.48], c: '#ca8a04' }]),
    part('battery', 'Battery', 'electrical', '12 V, usually behind the rear door. Keep terminals tight and clean.',
      [{ k: 'box', s: [0.28, 0.2, 0.18], p: [-1.0, 0.65, 0.2], c: COL.black }]),
    part('arms', 'Lift arms', 'work', 'Pivot behind the cab. Vertical-lift arms keep the load closer to the machine at full height; radial-lift arms reach further at mid height.',
      [...arm(0.6), ...arm(-0.6), { k: 'rod', a: [0.2, 1.75, 0.6], b: [0.2, 1.75, -0.6], rad: 0.06, c: Y }],
      { k: 'swing', at: PIVOT, ax: 'z', amp: 0.28, speed: 0.6, phase: -Math.PI / 2 }),
    part('lift-cyl', 'Lift cylinders', 'hydraulic', 'One each side behind the cab, raising the arms.',
      [{ k: 'rod', a: [-0.9, 0.7, 0.6], b: [-0.3, 1.55, 0.6], rad: 0.06, c: COL.darkSteel }, { k: 'rod', a: [-0.9, 0.7, -0.6], b: [-0.3, 1.55, -0.6], rad: 0.06, c: COL.darkSteel }]),
    on('arms', part('attach', 'Quick-attach plate and tilt cylinders', 'hydraulic', 'Tilt cylinders curl the plate; the locking levers or pins must be fully engaged before lifting.',
      [{ k: 'box', s: [0.08, 0.6, 1.4], p: [1.1, 0.6, 0], c: COL.darkSteel }, { k: 'rod', a: [0.6, 1.5, 0.45], b: [1.05, 0.85, 0.45], rad: 0.05, c: COL.darkSteel }, { k: 'rod', a: [0.6, 1.5, -0.45], b: [1.05, 0.85, -0.45], rad: 0.05, c: COL.darkSteel }])),
    on('attach', part('bucket', 'Bucket', 'work', 'General-purpose bucket; forks, brooms, augers and breakers fit the same plate. Auxiliary hydraulic couplers on the arm run powered tools.',
      [{ k: 'box', s: [0.7, 0.55, 1.7], p: [1.45, 0.35, 0], c: '#52525b' }],
      { k: 'swing', at: [1.1, 0.45, 0], ax: 'z', amp: 0.3, speed: 0.6, phase: 0.5 })),
    part('exhaust', 'Exhaust and air intake', 'air', 'Silencer and air cleaner at the rear. Check the air cleaner often on dusty sites.',
      [{ k: 'cyl', rad: 0.07, h: 0.4, p: [-1.0, 1.4, -0.3], ax: 'z', c: '#78716c' }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to loader valve to lift cylinders', pts: [[-0.35, 0.85, 0.1], [-0.2, 0.75, 0.4], [-0.9, 0.7, 0.6]], speed: 1.2 },
    { id: 'drive', sys: 'hydraulic', label: 'Drive pump to right-side drive motor', pts: [[-0.35, 0.85, -0.1], [-0.15, 0.6, -0.3], [0, 0.5, -0.42]], speed: 1.4 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[-0.8, 1.2, 0.2], [-1.08, 1.25, 0.2], [-1.08, 0.85, -0.2], [-0.8, 0.85, -0.2]], speed: 1 },
  ],
};
