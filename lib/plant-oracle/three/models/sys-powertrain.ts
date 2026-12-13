/**
 * Powertrain of a wheeled machine: torque converter, powershift transmission, shafts, axles,
 * differential, final drives and brakes. Our own simplified layout.
 */
import type { Model3D, V3 } from '../types';
import { COL, part, wheel } from '../kit';

const AX: V3 = [1.3, 0.5, 0];

export const sysPowertrain: Model3D = {
  id: 'sys-powertrain',
  title: 'Powertrain: torque converter, transmission, axles and final drives',
  kind: 'system',
  intro:
    'The engine flywheel drives the torque converter, a fluid coupling whose stator multiplies torque when the machine pushes hard at low speed. The powershift transmission engages gears by hydraulic clutch packs, selected electrically, so the operator can shift under load. Propeller shafts carry the drive to each axle, where the crown wheel and pinion turn it through 90 degrees, the differential shares it between the wheels, and the planetary final drives in the hubs reduce the speed and multiply the torque again. The animation shows each stage turning, with the transmission oil in purple.',
  cam: [3.6, 2.6, 3.8],
  strip: [
    { parts: ['wheels'], text: 'Machine on stands, articulation locked. Drain the axle oil and look for metal and water. Wheels off.' },
    { parts: ['final-drives'], text: 'Planetary hubs: drain, remove the cover, sun gear and planet carrier; check teeth, pins, rollers and thrust washers. Duo-cone seals come out as matched pairs.' },
    { parts: ['brakes'], text: 'Wet brake discs and plates: measure disc thickness against the minimum; check the brake piston seals.' },
    { parts: ['halfshafts'], text: 'Half shafts out; check the splines.' },
    { parts: ['diff'], text: 'Before removing the differential, measure crown wheel backlash and take a contact pattern. Then remove it and check bearings and pinion preload.' },
    { parts: ['prop', 'park'], text: 'Propeller shafts and parking brake off; check universal joints and the brake discs.' },
    { parts: ['tx-valve'], text: 'Pressure-test results in hand. Transmission control valve, pump, filter and cooler lines off; note spring and ball positions in the valve body.' },
    { parts: ['transmission'], text: 'Transmission out; strip the clutch pack that failed the pressure test (see the clutch pack drawing).' },
    { parts: ['converter'], text: 'Torque converter off; after any internal failure it is renewed, not cleaned. Assembly is the reverse: shims and preloads as measured, refill, pressure test.' },
  ],
  parts: [
    part('engine', 'Engine and flywheel', 'engine', 'The power source. Its speed and the converter set how hard the machine can push.',
      [{ k: 'box', s: [0.8, 0.6, 0.6], p: [-1.9, 0.6, 0], c: '#475569' }]),
    part('converter', 'Torque converter (impeller, turbine, stator)', 'drivetrain', 'The impeller (engine side) throws oil at the turbine (transmission side); the stator redirects it to multiply torque. It runs hot when the machine is held stalled: do not stall it for long.',
      [{ k: 'cyl', rad: 0.3, h: 0.25, p: [-1.3, 0.6, 0], ax: 'x', c: '#7c3aed', o: 0.6 }, { k: 'cyl', rad: 0.22, h: 0.06, p: [-1.38, 0.6, 0], ax: 'x', c: '#c4b5fd' }],
      { k: 'spin', at: [-1.3, 0.6, 0], ax: 'x', speed: 8 }),
    part('transmission', 'Powershift transmission and clutch packs', 'drivetrain', 'Wet multi-plate clutches select direction and gear. Slipping, slow engagement or high oil temperature point to low clutch pressure: test it at the ports.',
      [{ k: 'box', s: [0.7, 0.6, 0.6], p: [-0.75, 0.55, 0], c: '#6d28d9', o: 0.55 }, { k: 'cyl', rad: 0.14, h: 0.15, p: [-0.9, 0.6, 0], ax: 'x', c: '#e5e7eb' }, { k: 'cyl', rad: 0.14, h: 0.15, p: [-0.6, 0.6, 0], ax: 'x', c: '#e5e7eb' }],
      { k: 'spin', at: [-0.75, 0.6, 0], ax: 'x', speed: 5 }),
    part('tx-valve', 'Transmission control valve, pump, filter and cooler', 'hydraulic', 'Supplies the converter and the clutches. Check the oil hot, at idle, in neutral; change the filter at the interval in the manual.',
      [{ k: 'box', s: [0.35, 0.15, 0.3], p: [-0.75, 0.95, 0.15], c: COL.darkSteel }, { k: 'cyl', rad: 0.06, h: 0.18, p: [-0.4, 0.9, 0.3], c: '#a78bfa' }]),
    part('prop', 'Propeller shafts and universal joints', 'drivetrain', 'Grease the joints and the slip yoke. Vibration that rises with speed points to a worn joint or bent shaft.',
      [{ k: 'rod', a: [-0.4, 0.5, 0], b: [1.1, 0.5, 0], rad: 0.04, c: '#c4b5fd' }, { k: 'sph', rad: 0.06, p: [-0.35, 0.5, 0], c: '#a78bfa' }, { k: 'sph', rad: 0.06, p: [1.05, 0.5, 0], c: '#a78bfa' }],
      { k: 'spin', at: [0.35, 0.5, 0], ax: 'x', speed: 5 }),
    part('diff', 'Differential, crown wheel and pinion', 'drivetrain', 'Lets the wheels turn at different speeds in a turn. Limited-slip or locking types stop one wheel spinning away the drive.',
      [{ k: 'sph', rad: 0.22, p: AX, c: '#6d28d9', o: 0.6 }, { k: 'cyl', rad: 0.17, h: 0.03, p: [1.3, 0.5, 0.06], ax: 'z', c: '#fcd34d' }],
      { k: 'spin', at: AX, ax: 'z', speed: 1.5 }),
    part('halfshafts', 'Axle housing and half shafts', 'drivetrain', 'Carry the drive from the differential to each hub.',
      [{ k: 'cyl', rad: 0.08, h: 1.4, p: AX, ax: 'z', c: '#5b21b6', o: 0.7 }]),
    part('brakes', 'Wet disc brakes', 'brakes', 'Oil-cooled discs in the axle. Use the right axle oil: the wrong oil makes them chatter or lose grip.',
      [{ k: 'cyl', rad: 0.17, h: 0.06, p: [1.3, 0.5, 0.45], ax: 'z', c: COL.red }, { k: 'cyl', rad: 0.17, h: 0.06, p: [1.3, 0.5, -0.45], ax: 'z', c: COL.red }]),
    part('final-drives', 'Planetary final drives (hub reduction)', 'drivetrain', 'Sun gear, planet gears and ring gear in each hub. Check the oil level with the plug at the line marked on the hub.',
      [{ k: 'cyl', rad: 0.22, h: 0.15, p: [1.3, 0.5, 0.68], ax: 'z', c: '#7c3aed' }, { k: 'cyl', rad: 0.22, h: 0.15, p: [1.3, 0.5, -0.68], ax: 'z', c: '#7c3aed' }]),
    part('wheels', 'Wheels', 'drivetrain', 'The end of the chain: the hub reduction turns them slowly with high torque.',
      [...wheel([1.3, 0.5, 0.95], 0.5, 0.3), ...wheel([1.3, 0.5, -0.95], 0.5, 0.3)],
      { k: 'spin', at: AX, ax: 'z', speed: -0.8 }),
    part('park', 'Parking brake', 'brakes', 'Spring-applied, hydraulically released on the transmission output. Test it on a slope as the manual describes.',
      [{ k: 'cyl', rad: 0.12, h: 0.06, p: [-0.35, 0.5, 0], ax: 'x', c: COL.red }]),
  ],
  flows: [
    { id: 'tx-oil', sys: 'drivetrain', label: 'Transmission oil: pump, valve, converter and clutches', pts: [[-0.75, 0.3, 0.2], [-0.4, 0.85, 0.3], [-0.75, 0.95, 0.2], [-1.3, 0.92, 0.1], [-1.3, 0.35, 0.1], [-0.75, 0.3, 0.2]], c: '#a78bfa', speed: 1, closed: true },
    { id: 'torque', sys: 'drivetrain', label: 'Torque path: engine to wheels', pts: [[-1.9, 0.9, 0], [-1.3, 0.95, 0], [-0.75, 0.9, 0], [0.3, 0.6, 0], [1.3, 0.75, 0], [1.3, 0.75, 0.9]], c: '#fbbf24', speed: 1.2 },
  ],
};
