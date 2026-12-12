/**
 * Crawler down-the-hole (DTH) drill rig with a tilting mast, used for quarry blast holes and
 * water boreholes. Our own simplified layout, not one maker's rig.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part, on } from '../kit';

const Y = COL.body;
const MAST_FOOT: V3 = [1.6, 0.9, 0];
const tracks = (z: number): Shape[] => [{ k: 'box', s: [3.0, 0.5, 0.45], p: [0, 0.3, z], c: '#27272a' }];

export const drillRig: Model3D = {
  id: 'drill-rig',
  title: 'Drill rig (crawler, down-the-hole hammer)',
  kind: 'machine',
  intro:
    'The rotary head at the top of the drill string turns the pipes and pushes them down the mast feed. Compressed air travels down the pipes to the hammer at the bottom, which strikes the bit many times a second while the head turns it; the same air blows the cuttings up out of the hole. Jacks level the rig and the mast tilts to the hole angle. The animation shows the rotary head turning and feeding down, with the air flow to the hammer and the hydraulic and exhaust flows.',
  cam: [11, 6.5, 11],
  parts: [
    part('tracks', 'Crawler tracks', 'drivetrain', 'Hydrostatic tracks with oscillating frames for rough quarry benches. Check track tension and the travel motor gear oil.',
      [...tracks(0.85), ...tracks(-0.85)]),
    part('frame', 'Main frame', 'structure', 'Carries the power pack, compressor, cab and the mast boom.',
      [{ k: 'box', s: [3.0, 0.5, 1.5], p: [-0.2, 0.8, 0], c: Y }]),
    part('jacks', 'Levelling jacks', 'hydraulic', 'Lift and level the rig before drilling so the hole stays straight. Never drill with the rig on its tracks only.',
      [{ k: 'rod', a: [-1.6, 0.8, 0.7], b: [-1.6, 0.05, 0.7], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [-1.6, 0.8, -0.7], b: [-1.6, 0.05, -0.7], rad: 0.07, c: COL.darkSteel }, { k: 'rod', a: [1.4, 0.75, 0], b: [1.4, 0.05, 0], rad: 0.07, c: COL.darkSteel }]),
    part('engine', 'Engine', 'engine', 'Diesel driving the compressor and the hydraulic pumps.',
      [{ k: 'box', s: [1.0, 0.7, 0.8], p: [-1.2, 1.4, -0.2], c: '#475569' }]),
    part('compressor', 'On-board screw compressor', 'air', 'Supplies the air for the hammer and for flushing the hole. Air pressure and volume set how fast the hammer drills and how well the hole is cleaned.',
      [{ k: 'box', s: [0.8, 0.6, 0.7], p: [-0.3, 1.35, -0.25], c: '#64748b' }]),
    part('coolers', 'Radiator and compressor oil cooler', 'cooling', 'Quarry dust blocks them quickly: clean every shift.',
      [{ k: 'box', s: [0.1, 0.8, 1.0], p: [-1.8, 1.45, 0], c: '#0ea5e9' }]),
    part('pumps', 'Hydraulic pumps and control valves', 'hydraulic', 'Supply the rotation motor, feed, tracks, mast tilt and rod changer.',
      [{ k: 'cyl', rad: 0.1, h: 0.4, p: [-0.65, 1.05, 0.45], ax: 'x', c: '#c2410c' }, { k: 'box', s: [0.4, 0.3, 0.3], p: [0.5, 1.2, 0.5], c: COL.darkSteel }]),
    part('cab', 'Cab or control panel', 'operator', 'Feed pressure, rotation speed, air pressure and the anti-jamming controls.',
      [{ k: 'box', s: [1.0, 1.4, 0.8], p: [0.5, 1.75, -0.35], c: COL.glass, o: 0.45 }]),
    part('dust', 'Dust collector and suction hood', 'air', 'Draws the dust from the hole collar and filters it. Keep the filters and the hood seal in good order: drilling dust causes lung disease.',
      [{ k: 'cyl', rad: 0.2, h: 0.6, p: [-0.4, 1.4, 0.55], c: '#a3a3a3' }, { k: 'cyl', rad: 0.25, h: 0.15, p: [2.0, 0.12, 0], c: '#a3a3a3' }]),
    part('tanks', 'Fuel and hydraulic tanks', 'fuel', 'On the frame sides. Fill the hydraulic tank through its filter only; dirt wears pumps fast.',
      [{ k: 'box', s: [0.8, 0.4, 0.25], p: [-0.9, 0.95, 0.75], c: '#ca8a04' }, { k: 'box', s: [0.8, 0.4, 0.25], p: [-0.9, 0.95, -0.75], c: '#c2410c' }]),
    part('mast', 'Mast (feed beam)', 'work', 'Guides the rotary head. Tilts on the boom to drill angled holes; the foot rests on the ground while drilling.',
      [{ k: 'box', s: [0.25, 6.0, 0.3], p: [1.95, 3.9, 0], c: Y }],
      { k: 'swing', at: MAST_FOOT, ax: 'z', amp: 0.04, speed: 0.3 }),
    on('mast', part('tilt', 'Mast tilt and dump cylinders', 'hydraulic', 'Set the hole angle and fold the mast down for travel.',
      [{ k: 'rod', a: [0.8, 1.1, 0.3], b: [1.85, 2.5, 0.25], rad: 0.07, c: COL.darkSteel }])),
    on('mast', part('feed', 'Feed motor, chain and cylinder', 'hydraulic', 'Pulls the rotary head down (feed) and up (retract). Too much feed force stalls the hammer; too little lets it bounce.',
      [{ k: 'box', s: [0.06, 5.8, 0.08], p: [2.12, 3.9, 0.12], c: '#9ca3af' }, { k: 'cyl', rad: 0.12, h: 0.3, p: [1.95, 6.95, 0], ax: 'z', c: '#6d28d9' }])),
    on('mast', part('head', 'Rotary head', 'work', 'Hydraulic motor and gearbox turning the drill string. Thread lubricant on every joint stops the pipes seizing.',
      [{ k: 'box', s: [0.45, 0.5, 0.45], p: [2.2, 5.6, 0], c: COL.red }],
      { k: 'slide', dir: [0, 1, 0], amp: 1.6, speed: 0.4, offset: -1.6 })),
    on('mast', part('pipe', 'Drill pipe', 'work', 'Hollow steel pipe carrying the air down to the hammer. Check the threads; a cracked pipe loses the hammer down the hole.',
      [{ k: 'cyl', rad: 0.05, h: 5.0, p: [2.2, 2.85, 0], c: '#d4d4d8' }],
      { k: 'spin', at: [2.2, 2.85, 0], ax: 'y', speed: 4 })),
    on('mast', part('hammer', 'DTH hammer and bit', 'work', 'The piston in the hammer strikes the bit at the bottom of the hole. Regrind button bits before the buttons flatten; a worn gauge makes the hole narrow.',
      [{ k: 'cyl', rad: 0.07, h: 0.6, p: [2.2, 0.55, 0], c: '#52525b' }, { k: 'cyl', rad: 0.085, rad2: 0.085, h: 0.1, p: [2.2, 0.2, 0], c: COL.yellow }])),
    on('mast', part('rod-changer', 'Rod changer (carousel) and breakout wrench', 'work', 'Holds spare pipes and feeds them to the head; the breakout wrench at the mast foot holds the string while joints are undone.',
      [{ k: 'cyl', rad: 0.2, h: 3.0, p: [1.75, 3.6, 0.35], c: '#71717a', o: 0.7 }, { k: 'box', s: [0.3, 0.15, 0.4], p: [2.15, 1.0, 0], c: COL.darkSteel }])),
    part('battery', 'Batteries', 'electrical', 'Two 12 V in series for 24 V, with an isolator. Keep terminals tight and clean.',
      [{ k: 'box', s: [0.4, 0.22, 0.3], p: [-1.4, 1.0, 0.45], c: COL.black }]),
  ],
  flows: [
    { id: 'drill-air', sys: 'air', label: 'Air from the compressor down the pipe to the hammer', pts: [[-0.3, 1.6, -0.25], [0.8, 2.5, -0.2], [2.0, 6.2, 0], [2.2, 5.9, 0], [2.2, 0.6, 0]], c: '#f8fafc', speed: 1.6 },
    { id: 'cuttings', sys: 'air', label: 'Cuttings blown out of the hole to the dust hood', pts: [[2.3, 0.0, 0.05], [2.3, 0.15, 0.1], [2.0, 0.2, 0.25], [-0.4, 1.3, 0.55]], c: '#a8a29e', speed: 1.2 },
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to valves to rotary head motor', pts: [[-0.65, 1.05, 0.35], [0.5, 1.2, 0.4], [1.7, 2.0, 0.3], [2.1, 4.0, 0.25]], speed: 1.2 },
  ],
};
