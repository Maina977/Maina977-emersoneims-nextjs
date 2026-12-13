/**
 * Centre-console boat (about 8 m) with twin outboards. Our own simplified layout.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part, on } from '@/lib/plant-oracle/three/kit';
import { MC, hull, prop } from '../kit';

export const centreConsole: Model3D = {
  id: 'centre-console',
  title: 'Centre-console boat with twin outboards',
  kind: 'machine',
  intro:
    'An open deep-V boat with the helm in a console in the middle, so people can walk all round to fish or dive. Two outboard engines hang on the transom; each one has its own fuel filter and water separator, and is steered and tilted as a unit. The batteries, fuel tank, bilge pump and live well sit under the deck. The animation shows the propellers turning, the outboards steering and trimming, and the fuel, cooling water and charging flows.',
  cam: [8, 6, 9],
  parts: [
    part('hull', 'Deep-V hull (see-through)', 'structure', 'Planing hull with a deep V for a softer ride in waves. Check the transom around the engine bolts for cracks and soft spots; water in the transom core rots it from inside.',
      hull({ len: 8, halfBeam: 1.3, bow: 2.4, freeboard: 1.0, o: 0.3 })),
    part('console', 'Centre console and helm', 'operator', 'Holds the wheel, throttle and gear levers, engine gauges, plotter and VHF. Fit and use the kill cord: it stops the engines if the driver goes overboard.',
      [{ k: 'box', s: [0.9, 1.0, 0.9], p: [0.2, 1.5, 0], c: MC.hull }, { k: 'box', s: [0.1, 0.5, 0.8], p: [0.6, 2.2, 0], c: MC.glass, o: 0.5 }, { k: 'tor', R: 0.18, rad: 0.02, p: [-0.15, 1.9, 0], ax: 'x', c: MC.black }]),
    part('port-ob', 'Port outboard engine', 'engine', 'Powerhead on top, driveshaft down the leg, gears and propeller in the lower unit. A steady stream from the tell-tale shows the water pump is working.',
      [{ k: 'box', s: [0.55, 0.75, 0.45], p: [-4.3, 1.3, -0.55], c: MC.black }, { k: 'box', s: [0.25, 1.1, 0.14], p: [-4.35, 0.2, -0.55], c: MC.black }],
      { k: 'swing', at: [-4.15, 1.0, -0.55], ax: 'y', amp: 0.15, speed: 0.5 }),
    part('stbd-ob', 'Starboard outboard engine', 'engine', 'Counter-rotating version of the port engine on most twin rigs, so the side forces cancel. Each engine has its own fuel line, filter and battery.',
      [{ k: 'box', s: [0.55, 0.75, 0.45], p: [-4.3, 1.3, 0.55], c: MC.black }, { k: 'box', s: [0.25, 1.1, 0.14], p: [-4.35, 0.2, 0.55], c: MC.black }],
      { k: 'swing', at: [-4.15, 1.0, 0.55], ax: 'y', amp: 0.15, speed: 0.5 }),
    on('port-ob', part('port-prop', 'Port propeller', 'drivetrain', 'Stainless or aluminium. Check for bent or chipped blades and fishing line wound behind it, which cuts the gearcase seal.',
      prop([-4.55, -0.35, -0.55], 0.2), { k: 'spin', at: [-4.55, -0.35, -0.55], ax: 'x', speed: -14 })),
    on('stbd-ob', part('stbd-prop', 'Starboard propeller', 'drivetrain', 'Turns the opposite way to the port propeller.',
      prop([-4.55, -0.35, 0.55], 0.2), { k: 'spin', at: [-4.55, -0.35, 0.55], ax: 'x', speed: 14 })),
    part('trim', 'Power trim and tilt units', 'hydraulic', 'Hydraulic rams on each engine bracket. Trim the bow down to get on the plane, then up a little for speed; tilt fully up when moored to keep the leg out of the water.',
      [{ k: 'rod', a: [-4.05, 0.6, 0.75], b: [-4.15, 1.1, 0.75], rad: 0.04, c: MC.steel }, { k: 'rod', a: [-4.05, 0.6, -0.75], b: [-4.15, 1.1, -0.75], rad: 0.04, c: MC.steel }]),
    part('fuel-tank', 'Fuel tank and water-separating filters', 'fuel', 'Built-in tank under the deck with a vent and an anti-siphon valve. A water-separating filter for each engine catches water before it reaches the injectors.',
      [{ k: 'box', s: [1.4, 0.4, 1.0], p: [-0.8, 0.0, 0], c: '#ca8a04', o: 0.8 }, { k: 'cyl', rad: 0.07, h: 0.25, p: [-3.5, 0.6, 0.4], c: '#ef4444' }, { k: 'cyl', rad: 0.07, h: 0.25, p: [-3.5, 0.6, -0.4], c: '#ef4444' }]),
    part('batteries', 'Batteries and switches', 'electrical', 'One start battery per engine (or a start and a house battery) with a battery switch. Keep them strapped down, terminals greased and away from bilge water.',
      [{ k: 'box', s: [0.5, 0.3, 0.6], p: [-0.2, 0.75, 0], c: MC.black }]),
    part('bilge', 'Bilge pump and float switch', 'water', 'Electric pump at the lowest point, wired to run on its float switch even with the main switch off. Test it every trip; carry a hand bailer as well.',
      [{ k: 'cyl', rad: 0.08, h: 0.2, p: [-3.6, -0.3, 0], c: '#0ea5e9' }]),
    part('livewell', 'Live well and wash-down', 'water', 'Sea water pumped through a well to keep bait alive, and a hose to wash the deck.',
      [{ k: 'box', s: [0.5, 0.4, 0.6], p: [-3.3, 1.2, 0], c: MC.water, o: 0.7 }]),
    part('tbar', 'T-top and lights', 'electrical', 'Shade over the console carrying the navigation and anchor light, antenna and rod holders.',
      [{ k: 'box', s: [1.6, 0.06, 1.6], p: [0, 2.9, 0], c: MC.hull }, { k: 'rod', a: [0.6, 1.0, 0.6], b: [0.6, 2.9, 0.6], rad: 0.03, c: MC.steel }, { k: 'rod', a: [0.6, 1.0, -0.6], b: [0.6, 2.9, -0.6], rad: 0.03, c: MC.steel },
        { k: 'rod', a: [-0.6, 1.0, 0.6], b: [-0.6, 2.9, 0.6], rad: 0.03, c: MC.steel }, { k: 'rod', a: [-0.6, 1.0, -0.6], b: [-0.6, 2.9, -0.6], rad: 0.03, c: MC.steel }]),
  ],
  flows: [
    { id: 'fuel', sys: 'fuel', label: 'Fuel: tank through the filters to both engines', pts: [[-0.8, 0.2, 0], [-2.8, 0.5, 0.3], [-3.5, 0.6, 0.4], [-4.1, 1.1, 0.55]], speed: 0.6 },
    { id: 'raw', sys: 'cooling', label: 'Sea water up the leg, round the engine and out with the exhaust and tell-tale', pts: [[-4.35, -0.2, 0.55], [-4.35, 0.9, 0.55], [-4.3, 1.5, 0.55], [-4.6, 1.1, 0.7]], speed: 1 },
    { id: 'charge', sys: 'electrical', label: 'Engine charging the battery', pts: [[-4.2, 1.5, -0.55], [-2.0, 1.0, -0.3], [-0.2, 0.85, 0]], speed: 0.8 },
  ],
};
