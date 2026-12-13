/**
 * Sailing catamaran (about 14 m) with an engine and saildrive in each hull. Our own simplified layout.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, hull, prop, sail } from '../kit';

export const catamaran: Model3D = {
  id: 'catamaran',
  title: 'Sailing catamaran with twin saildrives',
  kind: 'machine',
  intro:
    'Two slim hulls joined by a bridgedeck give a wide, stable platform that sails flat. Each hull has its own engine, saildrive, fuel tank, rudder and bilge pump, so the boat can turn on the spot with one engine ahead and one astern. The house bank, inverter-charger and solar on the hard top run fridges, a watermaker and lights; larger boats add a generator. The animation shows both propellers turning in opposite directions as the boat spins, the rudders moving, and the fuel, cooling, exhaust and charging flows.',
  cam: [24, 12, 26],
  parts: [
    part('port-hull', 'Port hull (see-through)', 'structure', 'Each hull holds an engine room, tanks and cabins. Check the hull-to-bridgedeck joints and the crash bulkhead at the bow.',
      hull({ len: 14, halfBeam: 0.9, bow: 3, freeboard: 1.5, z: -3.2, o: 0.32 })),
    part('stbd-hull', 'Starboard hull (see-through)', 'structure', 'Mirror of the port hull. Keep weight low and central: heavy gear in the bows makes a catamaran pitch.',
      hull({ len: 14, halfBeam: 0.9, bow: 3, freeboard: 1.5, z: 3.2, o: 0.32 })),
    part('bridgedeck', 'Bridgedeck, saloon and hard top', 'structure', 'Joins the hulls. Clearance under it to the water matters: low clearance gives slamming in waves.',
      [{ k: 'box', s: [8, 0.4, 5.6], p: [-1, 1.8, 0], c: MC.hull, o: 0.6 }, { k: 'box', s: [5, 1.8, 5.2], p: [-1.5, 2.9, 0], c: MC.glass, o: 0.35 }, { k: 'box', s: [6, 0.1, 6.4], p: [-2.5, 3.9, 0], c: MC.hull }]),
    part('mast', 'Mast and rigging', 'rigging', 'Mast stepped on the bridgedeck beam, held by a forestay on the forward crossbeam and shrouds to each hull. Check the mast beam and the chainplates.',
      [{ k: 'cyl', rad: 0.12, h: 17, p: [0.8, 12.3, 0], c: MC.mast }, { k: 'rod', a: [0.8, 20.5, 0], b: [6.8, 1.6, 0], rad: 0.015, c: MC.steel }, { k: 'rod', a: [0.8, 19.5, 0], b: [-0.5, 1.6, 3.2], rad: 0.012, c: MC.steel }, { k: 'rod', a: [0.8, 19.5, 0], b: [-0.5, 1.6, -3.2], rad: 0.012, c: MC.steel }]),
    part('main', 'Mainsail and boom', 'rigging', 'Large, square-topped mainsail on a boom over the hard top; reef early, because a catamaran does not heel to warn you it is overpowered.',
      [{ k: 'rod', a: [0.8, 4.4, 0], b: [-4.5, 4.4, 0], rad: 0.08, c: MC.mast }, ...sail([0.75, 4.5, 0], [0.75, 20.2, 0], [-4.4, 4.5, 0])],
      { k: 'swing', at: [0.8, 4.4, 0], ax: 'y', amp: 0.3, speed: 0.3 }),
    part('jib', 'Self-tacking or furling headsail', 'rigging', 'Rolls on the forestay. A self-tacking jib crosses on its own track when the boat tacks.',
      sail([6.6, 1.8, 0], [1.0, 19.5, 0], [1.6, 2.0, 0.4])),
    part('port-engine', 'Port engine and saildrive', 'engine', 'Diesel driving a saildrive leg through the hull. Saildrive oil, leg anode and the diaphragm seal need regular attention.',
      [{ k: 'box', s: [0.8, 0.55, 0.55], p: [-4.6, 0.2, -3.2], c: MC.engine }, { k: 'box', s: [0.25, 0.9, 0.2], p: [-4.4, -0.6, -3.2], c: '#9ca3af' }]),
    part('stbd-engine', 'Starboard engine and saildrive', 'engine', 'Same as port. Run both engines a similar number of hours so they wear evenly.',
      [{ k: 'box', s: [0.8, 0.55, 0.55], p: [-4.6, 0.2, 3.2], c: MC.engine }, { k: 'box', s: [0.25, 0.9, 0.2], p: [-4.4, -0.6, 3.2], c: '#9ca3af' }]),
    part('port-prop', 'Port propeller', 'drivetrain', 'On the saildrive leg. Turning one propeller ahead and the other astern spins the boat in its own length.',
      prop([-4.75, -0.95, -3.2], 0.24), { k: 'spin', at: [-4.75, -0.95, -3.2], ax: 'x', speed: 10 }),
    part('stbd-prop', 'Starboard propeller', 'drivetrain', 'Shown turning astern while the port propeller turns ahead.',
      prop([-4.75, -0.95, 3.2], 0.24), { k: 'spin', at: [-4.75, -0.95, 3.2], ax: 'x', speed: -10 }),
    part('rudders', 'Twin rudders', 'steering', 'One in each hull, linked by a tie bar. Check the tie bar ends and the rudder bearings.',
      [{ k: 'box', s: [0.7, 1.2, 0.08], p: [-6.2, -0.9, 3.2], c: MC.black }, { k: 'box', s: [0.7, 1.2, 0.08], p: [-6.2, -0.9, -3.2], c: MC.black }],
      { k: 'swing', at: [-6.0, 0, 0], ax: 'y', amp: 0.05, speed: 0.5 }),
    part('house-bank', 'House battery bank', 'electrical', 'Often lithium on newer boats: needs its management system, a battery-to-battery charger from each alternator and a high-interrupt main fuse.',
      [{ k: 'box', s: [1.0, 0.35, 0.6], p: [-1.5, 1.4, 0], c: MC.black }]),
    part('inverter', 'Inverter-charger', 'electrical', 'Supplies 230 V from the batteries, charges them from shore or generator, and switches the AC between sources automatically.',
      [{ k: 'box', s: [0.5, 0.35, 0.25], p: [-0.6, 1.45, 0.5], c: '#1d4ed8' }]),
    part('solar', 'Solar on the hard top', 'electrical', 'The large hard top carries most of the array, mostly clear of the sails\' shadow when at anchor.',
      [{ k: 'box', s: [4.5, 0.05, 5.0], p: [-2.7, 3.98, 0], c: MC.solar }]),
    part('generator', 'Generator', 'engine', 'Diesel generator in one hull for air-conditioning, cooking and the watermaker. Same impeller, filter and oil care as the main engines.',
      [{ k: 'box', s: [0.7, 0.5, 0.5], p: [-3.0, 0.3, -3.2], c: '#b91c1c' }]),
    part('watermaker', 'Watermaker (reverse osmosis)', 'water', 'Pushes sea water at high pressure through membranes to make fresh water. Flush with fresh water after use; pickle the membranes before leaving the boat.',
      [{ k: 'box', s: [0.6, 0.3, 0.3], p: [-2.0, 0.4, 3.2], c: '#0ea5e9' }]),
  ],
  flows: [
    { id: 'raw-p', sys: 'cooling', label: 'Sea water through the port saildrive to the engine and exhaust', pts: [[-4.4, -0.9, -3.2], [-4.4, 0.1, -3.2], [-4.9, 0.4, -3.2], [-6.5, 0.6, -3.2]], speed: 0.9 },
    { id: 'charge', sys: 'electrical', label: 'Solar to the house bank', pts: [[-2.7, 3.9, 0], [-2.0, 2.5, 0], [-1.5, 1.6, 0]], speed: 0.7 },
    { id: 'ac', sys: 'electrical', label: 'Inverter AC out to the saloon', pts: [[-0.6, 1.6, 0.5], [0.5, 2.4, 1.0], [1.5, 2.4, 1.5]], speed: 0.8 },
  ],
};
