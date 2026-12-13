/**
 * Motor yacht (about 18 m) with twin shaft-drive diesels, generator and bow thruster. Our own simplified layout.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, hull, prop } from '../kit';

export const motorYacht: Model3D = {
  id: 'motor-yacht',
  title: 'Motor yacht with twin diesels, generator and bow thruster',
  kind: 'machine',
  intro:
    'A larger motor yacht is a small ship: two diesels on shafts, one or two generators, a bow thruster for berthing, shore power, an inverter-charger, battery banks for starting, house and thruster loads, fresh-water and black-water tanks, and air-conditioning cooled by sea water. The animation shows both propellers and the bow thruster turning, the rudders moving, and the fuel, cooling water, exhaust and 230 V flows.',
  cam: [17, 12, 18],
  parts: [
    part('hull', 'Hull (see-through)', 'structure', 'Semi-displacement or planing hull with watertight bulkheads between the engine room, cabins and forepeak.',
      hull({ len: 18, halfBeam: 2.6, bow: 4.5, freeboard: 2.0, o: 0.28 })),
    part('super', 'Superstructure and flybridge', 'operator', 'Saloon, lower helm and flybridge helm. Both helms share the engine controls, steering and electronics.',
      [{ k: 'box', s: [9, 2.0, 4.6], p: [0.5, 3.0, 0], c: MC.hull, o: 0.55 }, { k: 'box', s: [5, 0.12, 4.4], p: [-0.5, 4.1, 0], c: MC.hull }, { k: 'box', s: [1.6, 0.8, 2.0], p: [1.0, 4.6, 0], c: MC.glass, o: 0.5 }]),
    part('port-engine', 'Port main engine', 'engine', 'Large turbocharged marine diesel with a heat exchanger and aftercooler cooled by sea water. Keep a log of hours, temperatures and pressures.',
      [{ k: 'box', s: [2.0, 1.1, 1], p: [-3.5, 0.5, -1.2], c: MC.engine }]),
    part('stbd-engine', 'Starboard main engine', 'engine', 'Same as port. Engine-room ventilation fans must run so the engines get cool air and fumes are cleared.',
      [{ k: 'box', s: [2.0, 1.1, 1], p: [-3.5, 0.5, 1.2], c: MC.engine }]),
    part('shafts', 'Gearboxes, shafts and seals', 'drivetrain', 'Each gearbox drives a shaft through a dripless seal or packed gland and out through a bracket with a cutless bearing.',
      [{ k: 'box', s: [0.6, 0.6, 0.6], p: [-4.8, 0.3, 1.2], c: '#7f1d1d' }, { k: 'box', s: [0.6, 0.6, 0.6], p: [-4.8, 0.3, -1.2], c: '#7f1d1d' },
        { k: 'rod', a: [-5.1, 0.2, 1.2], b: [-7.6, -1.2, 1.2], rad: 0.05, c: MC.steel }, { k: 'rod', a: [-5.1, 0.2, -1.2], b: [-7.6, -1.2, -1.2], rad: 0.05, c: MC.steel }]),
    part('port-prop', 'Port propeller', 'drivetrain', 'Turns outwards (anticlockwise seen from astern). A damaged blade shows as vibration that rises with speed.',
      prop([-7.7, -1.25, -1.2], 0.45), { k: 'spin', at: [-7.7, -1.25, -1.2], ax: 'x', speed: -9 }),
    part('stbd-prop', 'Starboard propeller', 'drivetrain', 'Turns outwards (clockwise seen from astern).',
      prop([-7.7, -1.25, 1.2], 0.45), { k: 'spin', at: [-7.7, -1.25, 1.2], ax: 'x', speed: 9 }),
    part('rudders', 'Rudders and steering', 'steering', 'Hydraulic steering from either helm, often with a power pack and an autopilot pump.',
      [{ k: 'box', s: [0.7, 1.0, 0.08], p: [-8.2, -1.1, 1.2], c: MC.steel }, { k: 'box', s: [0.7, 1.0, 0.08], p: [-8.2, -1.1, -1.2], c: MC.steel }],
      { k: 'swing', at: [-8.0, 0, 0], ax: 'y', amp: 0.06, speed: 0.5 }),
    part('thruster', 'Bow thruster', 'drivetrain', 'Electric (or hydraulic) propeller in a tunnel across the bow, pushing the bow sideways when berthing. Has its own battery bank and a fuse sized to its high current; run it only in short bursts.',
      [{ k: 'cyl', rad: 0.25, h: 2.8, p: [5.6, -0.6, 0], ax: 'z', c: '#64748b', o: 0.6 }, { k: 'box', s: [0.4, 0.5, 0.4], p: [5.6, 0.0, 0], c: MC.black }]),
    part('thruster-prop', 'Thruster propeller', 'drivetrain', 'Turns one way or the other to push the bow to port or starboard.',
      prop([5.6, -0.6, 0], 0.2).map((s) => (s.k === 'cyl' ? { ...s, ax: 'z' as const } : s)), { k: 'spin', at: [5.6, -0.6, 0], ax: 'z', speed: 12 }),
    part('generator', 'Generator in sound shield', 'engine', 'Supplies 230 V at 50 Hz for air-conditioning, cooking and charging. Fixed-speed sets turn at 1,500 rpm; check its sea-water strainer and impeller like the main engines.',
      [{ k: 'box', s: [1.2, 0.8, 0.8], p: [-1.8, 0.35, 0], c: '#b91c1c' }]),
    part('electrical', 'Switchboard, inverter-charger and battery banks', 'electrical', 'Shore power and the generator feed the AC panel through a selector so two sources can never be connected together. The inverter-charger runs quiet loads at anchor and charges the banks.',
      [{ k: 'box', s: [0.8, 1.0, 0.2], p: [-0.6, 1.0, 2.0], c: '#1d4ed8' }, { k: 'box', s: [1.2, 0.35, 0.7], p: [-0.6, 0.15, 1.5], c: MC.black }]),
    part('shore', 'Shore-power inlet and galvanic isolator', 'electrical', 'Inlet at the stern. A galvanic isolator or isolation transformer stops small DC currents from the shore earth eating the underwater metals.',
      [{ k: 'box', s: [0.2, 0.25, 0.1], p: [-8.4, 1.5, 1.8], c: MC.black }]),
    part('tanks', 'Fuel, fresh-water and holding tanks', 'fuel', 'Fuel tanks either side of the engine room; fresh water forward; holding tank for toilet waste, pumped out ashore or beyond the legal distance offshore.',
      [{ k: 'box', s: [2.0, 0.8, 0.6], p: [-1.8, 0.2, 1.9], c: '#ca8a04', o: 0.8 }, { k: 'box', s: [2.0, 0.8, 0.6], p: [-1.8, 0.2, -1.9], c: '#ca8a04', o: 0.8 }, { k: 'box', s: [1.4, 0.7, 1.6], p: [2.8, 0.0, 0], c: '#60a5fa', o: 0.7 }]),
    part('windlass', 'Anchor windlass', 'electrical', 'Electric winch that lifts the anchor chain. Runs on heavy cable from the battery with its own breaker; keep the engine running while lifting.',
      [{ k: 'cyl', rad: 0.18, h: 0.3, p: [7.2, 2.1, 0], c: MC.steel }]),
    part('aircon', 'Air-conditioning with sea-water cooling', 'water', 'Each unit rejects heat to sea water pumped from its own seacock and strainer. No water flow from the overboard outlet means a blocked strainer or failed pump.',
      [{ k: 'box', s: [0.5, 0.4, 0.5], p: [1.5, 0.4, 1.4], c: '#0ea5e9' }]),
  ],
  flows: [
    { id: 'fuel', sys: 'fuel', label: 'Fuel: tanks through the filters to the engines', pts: [[-1.8, 0.4, 1.9], [-2.6, 0.6, 1.5], [-3.0, 0.7, 1.2]], speed: 0.6 },
    { id: 'raw', sys: 'cooling', label: 'Sea water through the heat exchanger and out with the exhaust', pts: [[-3.0, -1.0, 1.2], [-3.0, 0.2, 1.7], [-4.0, 0.9, 1.7], [-8.4, 0.8, 1.7]], speed: 0.9 },
    { id: 'shore', sys: 'electrical', label: 'Shore power or generator to the AC panel', pts: [[-8.4, 1.5, 1.8], [-4.0, 1.4, 2.0], [-0.6, 1.2, 2.0]], speed: 0.8 },
    { id: 'gen', sys: 'electrical', label: 'Generator output to the panel', pts: [[-1.8, 0.8, 0], [-1.0, 1.0, 1.2], [-0.6, 1.0, 1.9]], speed: 0.8 },
  ],
};
