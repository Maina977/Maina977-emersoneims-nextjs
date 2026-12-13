/**
 * Coastal dhow (about 14 m) with a lateen sail and an inboard diesel. Our own simplified layout.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, hull, prop, sail } from '../kit';

export const dhow: Model3D = {
  id: 'dhow',
  title: 'Coastal dhow with lateen sail and inboard diesel',
  kind: 'machine',
  intro:
    'Wooden dhows still carry cargo, fishermen and visitors along the Kenya coast. The triangular lateen sail hangs from a long yard hoisted on a mast that leans forward; to change tack the crew carry the yard round the front of the mast. Many working and tourist dhows now also have a small inboard diesel on a shaft, so the same cooling, fuel, battery and bilge checks apply as on any motor boat. The animation shows the propeller turning, the rudder moving, and the fuel, cooling water and exhaust flows.',
  cam: [21, 11, 23],
  parts: [
    part('hull', 'Planked wooden hull (see-through)', 'structure', 'Planks fastened to frames, caulked in the seams. Check for leaking seams, soft or worm-eaten planks and loose fastenings. Haul out regularly to clean and treat the bottom against shipworm and growth.',
      hull({ len: 14, halfBeam: 2.0, bow: 4.0, freeboard: 1.3, c: MC.wood, o: 0.35 })),
    part('stern', 'Raised stern deck', 'structure', 'Where the helmsman stands and the rudder is controlled.',
      [{ k: 'box', s: [2.4, 0.5, 3.8], p: [-3.6, 1.55, 0], c: MC.teak }]),
    part('mast', 'Mast (raked forward)', 'rigging', 'Timber mast leaning towards the bow, held by ropes to the sides. Check its step in the keel and the partners at deck level for rot and splits.',
      [{ k: 'rod', a: [0.5, 0.0, 0], b: [1.8, 10.7, 0], rad: 0.14, c: MC.wood }]),
    part('yard', 'Yard and lateen sail', 'rigging', 'The long yard, often longer than the mast, is slung near the masthead and carries the head of the triangular sail; its forward end is lashed down near the bow and the after end rises high above the stern.',
      [{ k: 'rod', a: [7.0, 1.8, 0.2], b: [-2.45, 18.0, 0.2], rad: 0.1, c: MC.wood },
        ...sail([7.0, 1.8, 0.25], [-2.45, 18.0, 0.25], [-3.5, 1.9, 0.25])]),
    part('rudder', 'Rudder and tiller', 'steering', 'Large rudder hung on the sternpost, moved by a tiller or by ropes to a wheel. Check the pintles, gudgeons and the rope or chain for wear.',
      [{ k: 'box', s: [1.0, 1.8, 0.12], p: [-6.4, -0.6, 0], c: MC.wood }, { k: 'rod', a: [-6.1, 1.0, 0], b: [-4.6, 1.8, 0], rad: 0.05, c: MC.wood }],
      { k: 'swing', at: [-6.0, 0, 0], ax: 'y', amp: 0.25, speed: 0.5 }),
    part('engine', 'Inboard diesel', 'engine', 'Often a small three- or four-cylinder marine diesel, or a marinised land engine. Check its oil, belt, sea-water strainer and impeller daily when working.',
      [{ k: 'box', s: [1.1, 0.7, 0.7], p: [-2.5, 0.1, 0], c: MC.engine }]),
    part('gearbox', 'Gearbox, shaft and stern gland', 'drivetrain', 'The shaft passes through the sternpost in a packed gland that should drip a little when running to keep it cool.',
      [{ k: 'box', s: [0.4, 0.4, 0.4], p: [-3.25, 0.0, 0], c: '#7f1d1d' }, { k: 'rod', a: [-3.45, -0.05, 0], b: [-5.9, -0.9, 0], rad: 0.04, c: MC.steel }]),
    part('prop', 'Propeller', 'drivetrain', 'Sits in an aperture ahead of the rudder. Ropes and fishing nets are the usual cause of a sudden stop.',
      prop([-5.95, -0.92, 0], 0.32), { k: 'spin', at: [-5.95, -0.92, 0], ax: 'x', speed: 10 }),
    part('fuel', 'Fuel tank and filter', 'fuel', 'Drain the filter bowl of water before each trip: water and dirt in fuel stop more dhow engines than anything else.',
      [{ k: 'box', s: [0.8, 0.5, 0.6], p: [-1.2, 0.5, 1.0], c: '#ca8a04', o: 0.8 }]),
    part('battery', 'Starting battery', 'electrical', 'Kept dry and strapped down, with a main switch and fuse. The engine alternator charges it.',
      [{ k: 'box', s: [0.4, 0.3, 0.3], p: [-1.4, 0.5, -1.0], c: MC.black }]),
    part('bilge', 'Bilge pump', 'water', 'Wooden boats take some water through the seams; a hand pump and an electric pump keep the bilge dry. Pumping much more often than usual means a seam or the stern gland is leaking.',
      [{ k: 'cyl', rad: 0.08, h: 0.8, p: [-0.5, 0.2, 0], c: '#0ea5e9' }]),
    part('lights', 'Navigation lights and safety gear', 'electrical', 'Side, stern and masthead lights at night, life jackets for everyone on board, and a working VHF or phone.',
      [{ k: 'sph', rad: 0.08, p: [1.8, 10.85, 0], c: '#fef08a' }]),
  ],
  flows: [
    { id: 'fuel', sys: 'fuel', label: 'Fuel: tank through the filter to the engine', pts: [[-1.2, 0.5, 1.0], [-1.8, 0.4, 0.6], [-2.2, 0.3, 0.3]], speed: 0.6 },
    { id: 'raw', sys: 'cooling', label: 'Sea water through the engine and out with the exhaust', pts: [[-2.2, -0.9, 0.4], [-2.2, 0.0, 0.5], [-2.8, 0.6, 0.6], [-6.4, 1.0, 0.6]], speed: 0.9 },
  ],
};
