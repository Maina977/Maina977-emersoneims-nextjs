/**
 * Six-wheel (6x4) tipper truck as used on Kenyan sites and quarries. Our own simplified layout,
 * not one maker's truck.
 */
import type { Model3D, V3 } from '../types';
import { COL, part, wheel } from '../kit';

const HINGE: V3 = [-3.55, 1.35, 0];

export const dumpTruck: Model3D = {
  id: 'dump-truck',
  title: 'Tipper (dump) truck, 6x4',
  kind: 'machine',
  intro:
    'The engine drives through a clutch and gearbox, a propeller shaft and two driven rear axles linked by an inter-axle differential. A PTO on the gearbox drives the tipping pump; the multi-stage tipping cylinder lifts the body about the rear hinge. Air brakes act on all wheels, with spring brakes for parking. The animation shows the body tipping, the wheels turning and the fuel, cooling, air-brake and tipping-hydraulic flows.',
  cam: [9, 5.5, 8.5],
  parts: [
    part('chassis', 'Chassis rails and cross members', 'structure', 'Two steel rails carry everything. Check for cracks near the rear suspension and the tipping hinge.',
      [{ k: 'box', s: [7.2, 0.3, 0.12], p: [-1.0, 0.95, 0.45], c: '#27272a' }, { k: 'box', s: [7.2, 0.3, 0.12], p: [-1.0, 0.95, -0.45], c: '#27272a' }]),
    part('cab', 'Cab', 'operator', 'Tilts forward for engine access. Gear lever, PTO switch, tipping control and the air pressure gauge are here.',
      [{ k: 'box', s: [1.7, 1.9, 2.3], p: [2.0, 2.05, 0], c: '#e5e7eb' }, { k: 'box', s: [0.05, 0.8, 2.0], p: [2.86, 2.5, 0], c: COL.glass }]),
    part('engine', 'Engine', 'engine', 'Six-cylinder turbo diesel under the cab; it drives the gearbox and, through a PTO on the gearbox, the tipping pump.',
      [{ k: 'box', s: [1.3, 0.8, 0.8], p: [2.0, 1.3, 0], c: '#475569' }]),
    part('radiator', 'Radiator and intercooler', 'cooling', 'Behind the front grille. Check the coolant level and that the fan coupling engages when hot.',
      [{ k: 'box', s: [0.1, 0.9, 0.9], p: [2.8, 1.35, 0], c: '#0ea5e9' }]),
    part('gearbox', 'Clutch, gearbox and PTO', 'drivetrain', 'Engage the PTO only with the clutch down and the truck stopped. Never drive with the body raised.',
      [{ k: 'box', s: [0.8, 0.5, 0.5], p: [0.95, 1.05, 0], c: '#7c3aed' }, { k: 'cyl', rad: 0.08, h: 0.2, p: [0.95, 1.05, 0.35], ax: 'z', c: '#c2410c' }]),
    part('prop', 'Propeller shafts and universal joints', 'drivetrain', 'Carry the drive to the rear axles. Grease the joints and slip yokes; play shows as a clunk taking up drive.',
      [{ k: 'rod', a: [0.55, 1.0, 0], b: [-2.8, 0.6, 0], rad: 0.05, c: '#a78bfa' }, { k: 'rod', a: [-2.8, 0.6, 0], b: [-4.1, 0.6, 0], rad: 0.05, c: '#a78bfa' }]),
    part('front-axle', 'Front axle, steering box and springs', 'steering', 'Leaf-sprung steer axle with a power-assisted steering box. Check kingpins and track rod ends for play.',
      [{ k: 'box', s: [0.15, 0.15, 2.0], p: [2.2, 0.55, 0], c: '#374151' }]),
    part('front-wheels', 'Front wheels', 'steering', 'Single tyres. Never fit retreads on a steering axle.',
      [...wheel([2.2, 0.55, 1.0], 0.55, 0.32), ...wheel([2.2, 0.55, -1.0], 0.55, 0.32)],
      { k: 'spin', at: [2.2, 0.55, 0], ax: 'z', speed: -1.5 }),
    part('rear-axles', 'Rear drive axles (tandem), hub reduction and suspension', 'drivetrain', 'Two driven axles with an inter-axle differential. Lock it only on slippery ground at low speed.',
      [{ k: 'cyl', rad: 0.13, h: 1.9, p: [-2.8, 0.55, 0], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.13, h: 1.9, p: [-4.1, 0.55, 0], ax: 'z', c: '#6d28d9' }, { k: 'sph', rad: 0.25, p: [-2.8, 0.55, 0], c: '#6d28d9' }, { k: 'sph', rad: 0.25, p: [-4.1, 0.55, 0], c: '#6d28d9' }]),
    part('rear-wheels', 'Rear wheels (dual)', 'drivetrain', 'Twin tyres on each side of each axle. Check the inner tyres too: a flat inner tyre overloads the outer.',
      [...wheel([-2.8, 0.55, 0.85], 0.55, 0.28), ...wheel([-2.8, 0.55, 1.15], 0.55, 0.28), ...wheel([-2.8, 0.55, -0.85], 0.55, 0.28), ...wheel([-2.8, 0.55, -1.15], 0.55, 0.28),
        ...wheel([-4.1, 0.55, 0.85], 0.55, 0.28), ...wheel([-4.1, 0.55, 1.15], 0.55, 0.28), ...wheel([-4.1, 0.55, -0.85], 0.55, 0.28), ...wheel([-4.1, 0.55, -1.15], 0.55, 0.28)],
      { k: 'spin', at: [-3.45, 0.55, 0], ax: 'z', speed: -1.5 }),
    part('brakes', 'Air brakes: chambers, compressor and tanks', 'brakes', 'The engine compressor fills the air tanks; brake chambers push the shoes. Drain the tanks daily and never move off until the pressure is built up.',
      [{ k: 'cyl', rad: 0.2, h: 0.8, p: [0.2, 0.75, 0.75], ax: 'x', c: '#94a3b8' }, { k: 'cyl', rad: 0.2, h: 0.8, p: [0.2, 0.75, -0.75], ax: 'x', c: '#94a3b8' }, { k: 'cyl', rad: 0.1, h: 0.15, p: [-2.6, 0.55, 0.6], ax: 'z', c: COL.red }, { k: 'cyl', rad: 0.1, h: 0.15, p: [-3.9, 0.55, 0.6], ax: 'z', c: COL.red }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'On the chassis side, with a lockable cap. Drain the water separator.',
      [{ k: 'box', s: [1.1, 0.55, 0.45], p: [0.0, 1.0, -0.8], c: '#ca8a04' }]),
    part('battery', 'Batteries (24 V)', 'electrical', 'In a box on the chassis, with an isolator.',
      [{ k: 'box', s: [0.6, 0.3, 0.4], p: [-0.9, 0.95, 0.8], c: COL.black }]),
    part('tip-pump', 'Tipping pump, tank and control valve', 'hydraulic', 'PTO-driven pump; the cab control lifts, holds and lowers the body. Check the oil level with the body down.',
      [{ k: 'box', s: [0.5, 0.45, 0.3], p: [-0.6, 1.2, -0.75], c: '#c2410c' }]),
    part('body', 'Tipping body', 'work', 'Steel body hinged at the rear. Tip only on firm, level ground with the truck straight, and watch for power lines.',
      [{ k: 'box', s: [4.6, 0.12, 2.3], p: [-1.6, 1.4, 0], c: '#f59e0b' }, { k: 'box', s: [4.6, 1.1, 0.1], p: [-1.6, 1.95, 1.12], c: '#f59e0b' }, { k: 'box', s: [4.6, 1.1, 0.1], p: [-1.6, 1.95, -1.12], c: '#f59e0b' }, { k: 'box', s: [0.1, 1.4, 2.3], p: [0.7, 2.1, 0], c: '#f59e0b' }, { k: 'box', s: [0.1, 1.0, 2.3], p: [-3.9, 1.95, 0], c: '#b45309' }],
      { k: 'swing', at: HINGE, ax: 'z', amp: 0.42, speed: 0.4, phase: -Math.PI / 2 }),
    part('tip-cyl', 'Tipping cylinder (telescopic)', 'hydraulic', 'Multi-stage cylinder at the front of the body. Fit the body prop before working under a raised body.',
      [{ k: 'rod', a: [0.4, 1.0, 0], b: [0.55, 1.5, 0], rad: 0.12, c: COL.darkSteel }]),
    part('exhaust', 'Exhaust and air intake', 'air', 'Vertical stack behind the cab and a raised air intake.',
      [{ k: 'rod', a: [1.05, 1.2, 1.0], b: [1.05, 3.2, 1.0], rad: 0.06, c: '#57534e' }, { k: 'rod', a: [1.05, 1.5, -1.0], b: [1.05, 3.0, -1.0], rad: 0.08, c: COL.black }]),
  ],
  flows: [
    { id: 'tip', sys: 'hydraulic', label: 'PTO pump to tipping cylinder', pts: [[0.95, 1.05, 0.45], [0.0, 1.1, -0.4], [-0.6, 1.2, -0.6], [0.2, 0.95, -0.1], [0.4, 1.0, 0]], speed: 1.2 },
    { id: 'air', sys: 'brakes', label: 'Air tanks to brake chambers', pts: [[0.2, 0.75, 0.55], [-1.4, 0.75, 0.6], [-2.6, 0.6, 0.6], [-3.9, 0.6, 0.6]], speed: 1.5 },
    { id: 'fuel', sys: 'fuel', label: 'Tank to engine', pts: [[0.0, 1.0, -0.6], [1.2, 1.0, -0.4], [1.8, 1.2, -0.3]], speed: 0.8 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[2.3, 1.55, 0.2], [2.75, 1.7, 0.2], [2.75, 1.0, -0.2], [2.3, 1.05, -0.2]], speed: 1 },
  ],
};
