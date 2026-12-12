/**
 * Battery-electric counterbalance forklift: same mast, carriage, forks, axles and steering as the
 * engine truck, with a traction battery, AC motors and an electronic controller in place of the
 * engine, fuel, cooling and exhaust systems. Our own simplified layout, not one maker's truck.
 */
import type { Model3D, Part } from '../types';
import { COL, part } from '../kit';
import { forklift } from './forklift';

const KEEP = new Set(['frame', 'counterweight', 'guard', 'seat', 'steering-wheel', 'valve', 'outer-mast', 'inner-mast', 'sheaves', 'chains', 'carriage', 'backrest', 'forks', 'lift-cyl', 'lift-rod', 'tilt-cyl', 'hyd-tank', 'drive-axle', 'brakes', 'front-wheels', 'steer-axle', 'rear-wheels', 'lights']);
const shared: Part[] = forklift.parts.filter((p) => KEEP.has(p.id));

export const forkliftElectric: Model3D = {
  id: 'forklift-electric',
  title: 'Counterbalance forklift, battery-electric',
  kind: 'machine',
  intro:
    'A large traction battery under the seat (lead-acid or lithium-ion) also acts as part of the counterweight. The controller turns the battery current into variable AC for the drive motor in the front axle and for the pump motor, which runs only when a hydraulic lever is moved. Releasing the accelerator brakes the truck electrically and returns energy to the battery. Mast, forks, axles and steering work as on the engine truck. The animation shows the mast lifting, the wheels turning, and the current and hydraulic flows.',
  cam: [3.6, 2.4, 3.6],
  parts: [
    ...shared,
    part('hood', 'Battery hood and seat deck', 'structure', 'Lifts or slides to reach the battery. Keep it open when charging a lead-acid battery: charging gives off hydrogen.',
      [{ k: 'box', s: [1.2, 0.08, 0.9], p: [-1.05, 1.05, 0], c: COL.body }]),
    part('traction-battery', 'Traction battery (36, 48 or 80 V)', 'electrical', 'Lead-acid cells need topping up with distilled water after charging and a full charge each time; lithium-ion packs are sealed and can be opportunity-charged. Its weight is part of the truck\'s stability: never fit a lighter battery than the data plate states.',
      [{ k: 'box', s: [0.95, 0.55, 0.8], p: [-1.05, 0.73, 0], c: '#0f172a' }, ...[-0.3, -0.1, 0.1, 0.3].map((z) => ({ k: 'cyl' as const, rad: 0.03, h: 0.04, p: [-0.7, 1.02, z] as [number, number, number], c: COL.red }))]),
    part('connector', 'Battery connector and emergency disconnect', 'electrical', 'The battery plug and the red emergency switch cut all power. Pull them before working on the truck; never unplug under load.',
      [{ k: 'box', s: [0.1, 0.1, 0.12], p: [-0.5, 1.15, 0.35], c: COL.red }, { k: 'cyl', rad: 0.04, h: 0.05, p: [-0.4, 1.3, 0.3], c: COL.red }]),
    part('controller', 'Motor controller (inverter)', 'electrical', 'Electronic unit that drives the traction and pump motors and stores the fault codes shown on the display. It needs clean, dry cooling fins.',
      [{ k: 'box', s: [0.3, 0.08, 0.35], p: [-0.35, 0.95, -0.2], c: '#334155' }]),
    part('traction-motor', 'Traction motor (AC)', 'drivetrain', 'Drives the front axle through a reduction gearbox. Two-motor trucks have one per front wheel and steer more tightly.',
      [{ k: 'cyl', rad: 0.15, h: 0.35, p: [-0.3, 0.38, 0], ax: 'x', c: '#7c3aed' }],
      { k: 'spin', at: [-0.3, 0.38, 0], ax: 'x', speed: 12 }),
    part('pump-motor', 'Pump motor and hydraulic pump', 'hydraulic', 'Runs only when lift, tilt or steering needs oil, which saves battery. Its speed rises with the lever travel.',
      [{ k: 'cyl', rad: 0.11, h: 0.3, p: [-0.4, 0.55, -0.25], ax: 'x', c: '#c2410c' }]),
    part('dcdc', 'DC-DC converter and fuses', 'electrical', 'Supplies 12 V or 24 V for lights, horn and the display from the traction battery. Check the main fuses first if nothing powers up.',
      [{ k: 'box', s: [0.16, 0.06, 0.2], p: [-0.3, 1.0, 0.18], c: '#475569' }]),
    part('display', 'Display and key or PIN switch', 'operator', 'Shows battery charge, hours and fault codes. Most trucks cut lifting at low charge to protect the battery.',
      [{ k: 'box', s: [0.12, 0.1, 0.18], p: [-0.42, 1.38, 0.0], c: '#111827' }]),
  ],
  flows: [
    { id: 'current', sys: 'electrical', label: 'Battery to controller to traction motor', pts: [[-0.6, 1.0, 0.2], [-0.35, 1.0, -0.05], [-0.35, 0.95, -0.2], [-0.3, 0.55, -0.1], [-0.3, 0.42, 0]], speed: 1.6 },
    { id: 'pump-current', sys: 'electrical', label: 'Controller to pump motor', pts: [[-0.35, 0.95, -0.3], [-0.4, 0.7, -0.3], [-0.4, 0.62, -0.25]], speed: 1.6 },
    { id: 'hyd', sys: 'hydraulic', label: 'Pump to valve to lift cylinders', pts: [[-0.45, 0.48, -0.45], [-0.4, 0.55, -0.25], [-0.12, 0.8, 0.1], [0.1, 0.4, 0.2], [0.36, 0.22, 0.43]], speed: 1.2 },
  ],
};
