/**
 * Rough-terrain mobile crane with a telescopic boom, outriggers and single-engine carrier.
 * Our own simplified layout, not one maker's crane.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on, wheel } from '../kit';

const Y = COL.body;
const PIVOT: V3 = [-1.4, 2.1, 0];
const outrigger = (x: number, z: number): Shape[] => [
  { k: 'box', s: [0.25, 0.25, 1.0], p: [x, 0.9, z * 1.3], c: Y },
  { k: 'rod', a: [x, 0.9, z * 1.8], b: [x, 0.12, z * 1.8], rad: 0.09, c: COL.darkSteel },
  { k: 'cyl', rad: 0.28, h: 0.08, p: [x, 0.06, z * 1.8], c: '#52525b' },
];

export const crane: Model3D = {
  id: 'crane',
  title: 'Mobile crane (rough-terrain, telescopic boom)',
  kind: 'machine',
  intro:
    'The carrier drives on four large wheels; before lifting, the outriggers extend and jack the wheels clear so the crane stands level on the pads. The superstructure slews on the slew ring. The derrick (luffing) cylinder raises the boom, telescoping cylinders and cables extend the sections, and the hoist winch raises the hook. The rated capacity limiter compares the load, radius and boom length with the load chart and stops any movement that would overload the crane. The animation shows slewing, luffing, telescoping and the hoist rope, with the hydraulic and exhaust flows.',
  cam: [11, 7, 10],
  parts: [
    part('carrier', 'Carrier frame', 'structure', 'Carries the axles, outrigger boxes, engine and the slew ring.',
      [{ k: 'box', s: [5.0, 0.7, 1.6], p: [0, 1.05, 0], c: Y }]),
    part('axles', 'Axles (driven and steered)', 'drivetrain', 'Both axles drive and steer on most rough-terrain cranes. The rear axle oscillation is locked during lifting on wheels.',
      [{ k: 'cyl', rad: 0.15, h: 2.0, p: [1.6, 0.75, 0], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.15, h: 2.0, p: [-1.6, 0.75, 0], ax: 'z', c: '#6d28d9' }]),
    part('wheels', 'Wheels and tyres', 'drivetrain', 'Large off-road tyres. Lifting on tyres uses a separate, much smaller load chart.',
      [...wheel([1.6, 0.75, 1.1], 0.75, 0.55), ...wheel([1.6, 0.75, -1.1], 0.75, 0.55), ...wheel([-1.6, 0.75, 1.1], 0.75, 0.55), ...wheel([-1.6, 0.75, -1.1], 0.75, 0.55)]),
    part('outriggers', 'Outriggers, jacks and pads', 'hydraulic', 'Beams slide out and the jacks lift the crane level. Always set them on firm ground or on mats sized for the pad load.',
      [...outrigger(2.3, 1), ...outrigger(2.3, -1), ...outrigger(-2.3, 1), ...outrigger(-2.3, -1)]),
    part('engine', 'Engine', 'engine', 'Single engine in the carrier drives both the travel and the crane hydraulics.',
      [{ k: 'box', s: [1.2, 0.7, 0.8], p: [-1.9, 1.75, -0.35], c: '#475569' }]),
    part('slew-ring', 'Slew ring and slew drive', 'structure', 'Bearing and gear the superstructure turns on. A hydraulic motor and gearbox drive it, with a slew brake.',
      [{ k: 'cyl', rad: 0.8, h: 0.15, p: [0.2, 1.48, 0], c: '#9ca3af' }]),
    part('super', 'Superstructure and counterweight', 'structure', 'Turns on the slew ring and carries the cab, boom, winch and counterweight.',
      [{ k: 'box', s: [2.6, 0.5, 1.6], p: [-0.3, 1.8, 0], c: Y }, { k: 'box', s: [0.6, 0.9, 1.6], p: [-1.9, 2.25, 0.1], c: '#52525b' }],
      { k: 'swing', at: [0.2, 1.5, 0], ax: 'y', amp: 0.6, speed: 0.3 }),
    on('super', part('cab', 'Operator cab', 'operator', 'Joysticks for slew, luff, telescope and hoist, and the rated capacity limiter display.',
      [{ k: 'box', s: [1.4, 1.3, 0.8], p: [0.6, 2.4, 0.95], c: COL.glass, o: 0.45 }])),
    on('super', part('rcl', 'Rated capacity limiter (load moment indicator)', 'electrical', 'Reads load, boom angle and length, compares them with the load chart, and cuts out unsafe movements. Set it to the real outrigger and counterweight set-up.',
      [{ k: 'box', s: [0.2, 0.15, 0.2], p: [1.15, 2.6, 0.7], c: COL.green }])),
    on('super', part('winch', 'Hoist winch, wire rope and brake', 'work', 'Hydraulic motor, planetary gearbox and spring brake. Inspect the rope daily for broken wires, kinks and crushing.',
      [{ k: 'cyl', rad: 0.25, h: 0.8, p: [-1.2, 2.4, 0], ax: 'z', c: '#71717a' }])),
    on('super', part('boom', 'Telescopic boom (base section)', 'work', 'Box-section boom pinned at the rear. Watch for dents and cracks: a damaged boom cannot carry its rated load.',
      [{ k: 'box', s: [5.2, 0.6, 0.6], p: [1.2, 2.45, 0], r: [0, 0, 0.12], c: Y }],
      { k: 'swing', at: PIVOT, ax: 'z', amp: 0.22, speed: 0.4, phase: -Math.PI / 2 })),
    on('boom', part('derrick-cyl', 'Derrick (luffing) cylinder', 'hydraulic', 'Raises and lowers the boom. Its holding valve stops the boom falling if a hose fails.',
      [{ k: 'rod', a: [0.0, 1.9, 0], b: [1.3, 2.4, 0], rad: 0.14, c: COL.darkSteel }])),
    on('boom', part('tele', 'Inner boom sections, telescope cylinder and wear pads', 'work', 'Extended by the telescope cylinder and cables. Keep the wear pads adjusted and the sections greased.',
      [{ k: 'box', s: [4.6, 0.45, 0.45], p: [3.6, 2.75, 0], r: [0, 0, 0.12], c: '#fcd34d' }],
      { k: 'slide', dir: [0.993, 0.12, 0], amp: 0.8, speed: 0.4, offset: 0.8 })),
    on('tele', part('hook', 'Boom head sheaves, hook block and rope', 'work', 'The rope runs from the winch over the head sheaves to the hook. Check the hook safety latch and the sheave grooves.',
      [{ k: 'cyl', rad: 0.25, h: 0.25, p: [5.85, 3.05, 0], ax: 'z', c: '#a1a1aa' }, { k: 'rod', a: [6.0, 3.0, 0], b: [6.0, 1.2, 0], rad: 0.015, c: '#e5e7eb' }, { k: 'box', s: [0.3, 0.4, 0.25], p: [6.0, 1.0, 0], c: COL.yellow }])),
    part('pump', 'Hydraulic pumps and valves', 'hydraulic', 'Pumps on the engine; oil reaches the superstructure through the swivel joint in the slew ring.',
      [{ k: 'cyl', rad: 0.1, h: 0.4, p: [-1.0, 1.4, -0.4], ax: 'x', c: '#c2410c' }]),
    part('tanks', 'Fuel and hydraulic tanks', 'fuel', 'On the carrier sides. Keep the hydraulic tank breather clean and drain water from the fuel tank.',
      [{ k: 'box', s: [0.8, 0.45, 0.25], p: [0.6, 1.05, 0.95], c: '#ca8a04' }, { k: 'box', s: [0.8, 0.45, 0.25], p: [0.6, 1.05, -0.95], c: '#c2410c' }]),
    part('exhaust', 'Exhaust', 'air', 'Stack at the rear of the carrier. Black smoke under load points to air, fuel or turbo faults.',
      [{ k: 'rod', a: [-2.2, 2.1, -0.6], b: [-2.2, 2.7, -0.6], rad: 0.06, c: '#57534e' }]),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pump through the swivel to the derrick cylinder', pts: [[-1.0, 1.4, -0.3], [0.2, 1.3, 0], [0.2, 1.7, 0], [0.0, 1.95, 0]], speed: 1.2 },
    { id: 'outrigger', sys: 'hydraulic', label: 'Pump to the outrigger jacks', pts: [[-1.0, 1.35, -0.4], [-2.3, 0.95, -1.0], [-2.3, 0.9, -1.8]], speed: 1 },
    { id: 'exhaust', sys: 'air', label: 'Engine to exhaust', pts: [[-1.9, 1.95, -0.5], [-2.2, 2.1, -0.6], [-2.2, 2.75, -0.6]], c: '#a8a29e', speed: 1.4 },
  ],
};
