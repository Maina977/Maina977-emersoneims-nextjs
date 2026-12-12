/**
 * Crawler excavator, 20 tonne class (the most common size on Kenyan sites). The upper structure
 * swings on the slew ring; boom, arm and bucket are linked so each follows the one before.
 * Our own simplified layout, not one maker's machine.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on } from '../kit';

const Y = COL.body;
const TRACK_Z = 1.2;
const trackSide = (z: number): Shape[] => [
  { k: 'box', s: [3.7, 0.12, 0.6], p: [0, 0.86, z], c: '#27272a' },
  { k: 'box', s: [3.7, 0.12, 0.6], p: [0, 0.06, z], c: '#27272a' },
  { k: 'box', s: [3.3, 0.5, 0.25], p: [0, 0.46, z], c: '#3f3f46' },
];
const pin = (p: V3): Shape => ({ k: 'cyl', rad: 0.07, h: 0.5, p, ax: 'z', c: '#d4d4d8' });
const FOOT: V3 = [0.9, 1.65, 0.1];
const TIP: V3 = [5.6, 2.8, 0.1];
const ARM_END: V3 = [6.1, 0.65, 0.1];

export const excavator: Model3D = {
  id: 'excavator',
  title: 'Crawler excavator (20 tonne class)',
  kind: 'machine',
  intro:
    'The diesel engine drives two variable piston pumps. The main control valve, worked by pilot pressure from the joysticks, sends oil to the boom, arm and bucket cylinders, the swing motor and the two travel motors, which reach the tracks through the centre swivel joint. The upper structure turns on the slew ring. The animation shows the swing, the boom, arm and bucket working, and the hydraulic, cooling, fuel and exhaust flows.',
  cam: [9.5, 6.5, 8.5],
  parts: [
    part('tracks', 'Track chains and shoes', 'drivetrain', 'Sealed and lubricated chains with bolted shoes. Track sag is set with the adjuster grease cylinder; too tight wears pins, bushes and sprockets fast.',
      [...trackSide(TRACK_Z), ...trackSide(-TRACK_Z)]),
    part('sprockets', 'Drive sprockets', 'drivetrain', 'Bolted to the final drives at the rear. Hooked or pointed teeth mean the sprocket and the chain bushes are worn together.',
      [{ k: 'cyl', rad: 0.42, h: 0.3, p: [-1.85, 0.46, TRACK_Z], ax: 'z', c: '#52525b' }, { k: 'cyl', rad: 0.42, h: 0.3, p: [-1.85, 0.46, -TRACK_Z], ax: 'z', c: '#52525b' }],
      { k: 'spin', at: [-1.85, 0.46, 0], ax: 'z', speed: -1.2 }),
    part('idlers', 'Front idlers', 'drivetrain', 'Guide the chain at the front and move forward or back to set the track tension. Check the idler flanges and the oil seals.',
      [{ k: 'cyl', rad: 0.4, h: 0.28, p: [1.85, 0.46, TRACK_Z], ax: 'z', c: '#71717a' }, { k: 'cyl', rad: 0.4, h: 0.28, p: [1.85, 0.46, -TRACK_Z], ax: 'z', c: '#71717a' }],
      { k: 'spin', at: [1.85, 0.46, 0], ax: 'z', speed: -1.25 }),
    part('adjusters', 'Track adjusters (recoil spring and grease cylinder)', 'drivetrain', 'Grease pumped into the cylinder pushes the idler forward to tighten the track; releasing grease at the valve slackens it. Never undo the valve more than the turns in the manual, and never take the recoil spring apart without the proper press.',
      [{ k: 'rod', a: [0.55, 0.46, TRACK_Z], b: [1.5, 0.46, TRACK_Z], rad: 0.08, c: COL.yellow }, { k: 'rod', a: [0.55, 0.46, -TRACK_Z], b: [1.5, 0.46, -TRACK_Z], rad: 0.08, c: COL.yellow }]),
    part('rollers', 'Track rollers and carrier rollers', 'drivetrain', 'Bottom rollers carry the machine on the chain; carrier rollers hold the top run. A roller that does not turn wears flat.',
      [...[-1.1, -0.4, 0.3, 1.0].flatMap((x): Shape[] => [{ k: 'cyl', rad: 0.12, h: 0.3, p: [x, 0.2, TRACK_Z], ax: 'z', c: '#a1a1aa' }, { k: 'cyl', rad: 0.12, h: 0.3, p: [x, 0.2, -TRACK_Z], ax: 'z', c: '#a1a1aa' }]),
        { k: 'cyl', rad: 0.09, h: 0.25, p: [-0.4, 0.74, TRACK_Z], ax: 'z', c: '#a1a1aa' }, { k: 'cyl', rad: 0.09, h: 0.25, p: [-0.4, 0.74, -TRACK_Z], ax: 'z', c: '#a1a1aa' }]),
    part('travel-motors', 'Travel motors and final drives', 'drivetrain', 'A hydraulic motor and planetary reduction in each sprocket hub. Check the gear oil level at the plug, with the plug at the right position.',
      [{ k: 'cyl', rad: 0.3, h: 0.35, p: [-1.85, 0.46, TRACK_Z - 0.35], ax: 'z', c: '#6d28d9' }, { k: 'cyl', rad: 0.3, h: 0.35, p: [-1.85, 0.46, -TRACK_Z + 0.35], ax: 'z', c: '#6d28d9' }]),
    part('carbody', 'Car body (lower frame)', 'structure', 'Centre frame joining the two track frames. The slew ring and the centre swivel joint sit on it.',
      [{ k: 'box', s: [1.8, 0.45, 1.9], p: [0, 0.6, 0], c: '#3f3f46' }]),
    part('swivel', 'Centre swivel (rotary) joint', 'hydraulic', 'Lets oil reach the travel motors while the upper structure turns. A leaking seal inside it makes one track weak or creep.',
      [{ k: 'cyl', rad: 0.12, h: 0.4, p: [0, 0.95, 0], c: '#c2410c' }]),
    part('slew-ring', 'Slew ring (swing bearing)', 'structure', 'Large ball bearing with an internal gear. Grease it at the set interval; rocking play is checked with the boom raised and lowered.',
      [{ k: 'cyl', rad: 0.75, h: 0.14, p: [0, 0.9, 0], c: '#9ca3af' }]),
    part('upper', 'Upper structure (revolving frame)', 'structure', 'Carries the engine, pumps, valve, tanks, cab and front attachment, turning on the slew ring.',
      [{ k: 'box', s: [3.8, 0.25, 2.5], p: [-0.6, 1.1, 0], c: '#3f3f46' }, { k: 'box', s: [2.3, 0.9, 1.6], p: [-1.4, 1.65, -0.4], c: Y }],
      { k: 'swing', at: [0, 1, 0], ax: 'y', amp: 0.55, speed: 0.35 }),
    on('upper', part('counterweight', 'Counterweight', 'structure', 'Balances the front attachment and the load. Mind the tail swing: the counterweight passes outside the tracks when slewing.',
      [{ k: 'box', s: [0.6, 1.0, 2.5], p: [-2.75, 1.65, 0], c: '#52525b' }])),
    on('upper', part('cab', 'Cab with ROPS and FOPS', 'operator', 'Protective cab. The left console lifts to lock out the hydraulics (safety lever): always lift it before leaving the seat.',
      [{ k: 'box', s: [1.4, 1.6, 0.95], p: [0.55, 2.0, 0.75], c: COL.glass, o: 0.5 }, { k: 'box', s: [1.45, 0.08, 1.0], p: [0.55, 2.82, 0.75], c: Y }])),
    on('upper', part('joysticks', 'Joysticks and pilot valves', 'hydraulic', 'Low-pressure pilot valves under the joysticks signal the main valve. Most common pattern: left stick swing and arm, right stick boom and bucket; check the pattern decal before operating a machine you do not know.',
      [{ k: 'rod', a: [0.4, 1.55, 1.05], b: [0.45, 1.85, 1.05], rad: 0.025, c: COL.black }, { k: 'rod', a: [0.4, 1.55, 0.45], b: [0.45, 1.85, 0.45], rad: 0.025, c: COL.black }])),
    on('upper', part('engine', 'Engine', 'engine', 'Turbocharged diesel across the rear of the upper structure. Most problems start with air, fuel or cooling: check those before the electronics.',
      [{ k: 'box', s: [1.0, 0.7, 1.2], p: [-1.8, 1.65, -0.35], c: '#475569' }])),
    on('upper', part('radiator', 'Radiator, oil cooler and charge-air cooler', 'cooling', 'Stacked coolers in one package. Blow them out from the fan side outwards; a blocked hydraulic cooler shows as slow, hot hydraulics.',
      [{ k: 'box', s: [0.1, 0.8, 1.1], p: [-1.05, 1.7, -0.35], c: '#0ea5e9' }])),
    on('upper', part('pumps', 'Main hydraulic pumps', 'hydraulic', 'Two variable-displacement piston pumps in tandem, plus a gear pump for the pilot circuit. Power control matches pump output to engine power.',
      [{ k: 'cyl', rad: 0.16, h: 0.6, p: [-1.0, 1.45, 0.45], ax: 'x', c: '#c2410c' }])),
    on('upper', part('valve', 'Main control valve', 'hydraulic', 'Spool valve block sending oil to each function, with the main relief and the port reliefs set to the pressures in the manual.',
      [{ k: 'box', s: [0.7, 0.35, 0.45], p: [-0.25, 1.45, 0.1], c: COL.darkSteel }])),
    on('upper', part('hyd-tank', 'Hydraulic tank, return filter and breather', 'hydraulic', 'Read the sight gauge with the cylinders in the position shown on the tank decal. Change the return filter and breather at the interval in the manual.',
      [{ k: 'box', s: [0.8, 0.9, 0.55], p: [-0.3, 1.7, -0.85], c: '#c2410c' }])),
    on('upper', part('fuel-tank', 'Fuel tank', 'fuel', 'Drain water from the bottom of the tank and the water separator. Fill at the end of the shift.',
      [{ k: 'box', s: [0.8, 0.9, 0.55], p: [0.55, 1.7, -0.85], c: '#ca8a04' }])),
    on('upper', part('swing-motor', 'Swing motor and reduction gear', 'hydraulic', 'Hydraulic motor and planetary gearbox driving a pinion on the slew ring gear. A spring-applied brake holds the upper when stopped.',
      [{ k: 'cyl', rad: 0.17, h: 0.6, p: [0.25, 1.4, -0.35], c: '#6d28d9' }])),
    on('upper', part('battery', 'Batteries (24 V)', 'electrical', 'Two 12 V batteries in series. The isolator switch must be off for welding and long parking.',
      [{ k: 'box', s: [0.5, 0.25, 0.35], p: [-1.2, 1.35, 0.9], c: COL.black }])),
    on('upper', part('air-cleaner', 'Air cleaner', 'air', 'Primary and safety elements. Change the primary when the restriction indicator shows red; change the safety element at every second or third primary.',
      [{ k: 'cyl', rad: 0.14, h: 0.5, p: [-1.8, 2.25, 0.4], ax: 'z', c: COL.black }])),
    on('upper', part('muffler', 'Silencer and exhaust stack', 'air', 'On engines with a diesel particulate filter, regeneration runs from here; do not interrupt a parked regeneration.',
      [{ k: 'cyl', rad: 0.13, h: 0.5, p: [-1.8, 2.2, -0.6], ax: 'x', c: '#78716c' }, { k: 'rod', a: [-1.6, 2.2, -0.6], b: [-1.6, 2.65, -0.6], rad: 0.05, c: '#57534e' }])),
    on('upper', part('boom', 'Boom', 'work', 'Main lifting member, pinned to the upper frame. Check the foot pin and the welds at the foot and the bend for cracks.',
      [{ k: 'rod', a: FOOT, b: [3.6, 3.5, 0.1], rad: 0.22, c: Y }, { k: 'rod', a: [3.6, 3.5, 0.1], b: TIP, rad: 0.2, c: Y }, pin(FOOT)],
      { k: 'swing', at: FOOT, ax: 'z', amp: 0.12, speed: 0.7 })),
    on('boom', part('boom-cyl', 'Boom cylinders', 'hydraulic', 'Two cylinders lift the boom. Boom creep with the engine stopped is usually cylinder seals or the holding valve; test each separately.',
      [{ k: 'rod', a: [1.4, 1.35, 0.45], b: [2.35, 2.45, 0.45], rad: 0.1, c: COL.darkSteel }, { k: 'rod', a: [2.35, 2.45, 0.45], b: [2.9, 3.05, 0.45], rad: 0.05, c: '#e5e7eb' },
        { k: 'rod', a: [1.4, 1.35, -0.25], b: [2.35, 2.45, -0.25], rad: 0.1, c: COL.darkSteel }, { k: 'rod', a: [2.35, 2.45, -0.25], b: [2.9, 3.05, -0.25], rad: 0.05, c: '#e5e7eb' }])),
    on('boom', part('arm-cyl', 'Arm (stick) cylinder', 'hydraulic', 'On top of the boom, pulls the arm in to dig and pushes it out.',
      [{ k: 'rod', a: [3.2, 3.85, 0.1], b: [4.5, 3.75, 0.1], rad: 0.1, c: COL.darkSteel }, { k: 'rod', a: [4.5, 3.75, 0.1], b: [5.35, 3.5, 0.1], rad: 0.05, c: '#e5e7eb' }])),
    on('boom', part('arm', 'Arm (stick)', 'work', 'Carries the bucket. Wear in the arm-to-boom pin and bushes shows as knock when changing direction.',
      [{ k: 'rod', a: [5.35, 3.55, 0.1], b: TIP, rad: 0.15, c: Y }, { k: 'rod', a: TIP, b: ARM_END, rad: 0.15, c: Y }, pin(TIP)],
      { k: 'swing', at: TIP, ax: 'z', amp: 0.3, speed: 0.7, phase: 0.8 })),
    on('arm', part('bucket-cyl', 'Bucket cylinder and linkage', 'hydraulic', 'Curls the bucket through the H-link and side links, which give the bucket its full rotation.',
      [{ k: 'rod', a: [5.45, 3.2, 0.1], b: [5.75, 2.1, 0.1], rad: 0.09, c: COL.darkSteel }, { k: 'rod', a: [5.75, 2.1, 0.1], b: [5.95, 1.35, 0.1], rad: 0.045, c: '#e5e7eb' }, { k: 'rod', a: [5.95, 1.35, 0.1], b: [5.75, 0.95, 0.1], rad: 0.04, c: COL.darkSteel }])),
    on('arm', part('bucket', 'Bucket, teeth and side cutters', 'work', 'Replace teeth before the adapters wear. Check the bucket pins and the O-ring seals on the bucket bosses.',
      [{ k: 'box', s: [0.9, 0.75, 1.1], p: [5.85, 0.35, 0.1], r: [0, 0, 0.5], c: '#52525b' }, ...[-0.35, -0.12, 0.12, 0.35].map((z): Shape => ({ k: 'box', s: [0.25, 0.06, 0.08], p: [5.35, 0.05, 0.1 + z], r: [0, 0, 0.5], c: COL.yellow }))],
      { k: 'swing', at: ARM_END, ax: 'z', amp: 0.5, speed: 0.7, phase: 1.6 })),
  ],
  flows: [
    { id: 'hyd', sys: 'hydraulic', label: 'Pumps to main valve to boom cylinders', pts: [[-0.7, 1.45, 0.45], [-0.25, 1.62, 0.2], [0.6, 1.5, 0.3], [1.4, 1.4, 0.45]], speed: 1.2 },
    { id: 'hyd-travel', sys: 'hydraulic', label: 'Valve through the swivel joint to the travel motors', pts: [[-0.25, 1.3, 0.1], [0, 1.15, 0], [0, 0.75, 0], [-1.0, 0.5, 0.6], [-1.85, 0.46, 0.85]], speed: 1 },
    { id: 'coolant', sys: 'cooling', label: 'Engine to radiator', pts: [[-1.5, 1.9, -0.3], [-1.05, 2.05, -0.3], [-1.05, 1.35, -0.4], [-1.5, 1.4, -0.4]], speed: 1 },
    { id: 'fuel', sys: 'fuel', label: 'Tank to engine', pts: [[0.55, 1.3, -0.85], [-0.6, 1.3, -0.7], [-1.5, 1.5, -0.4]], speed: 0.8 },
    { id: 'exhaust', sys: 'air', label: 'Engine to silencer and stack', pts: [[-1.8, 2.0, -0.4], [-1.8, 2.2, -0.6], [-1.6, 2.7, -0.6]], c: '#a8a29e', speed: 1.4 },
  ],
};
