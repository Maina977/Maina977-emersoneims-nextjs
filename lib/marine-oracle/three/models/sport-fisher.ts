/**
 * Sport-fishing boat (about 11 m) with twin inboard diesels on shafts. Our own simplified layout.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, hull, prop } from '../kit';

export const sportFisher: Model3D = {
  id: 'sport-fisher',
  title: 'Sport-fishing boat with twin inboard diesels',
  kind: 'machine',
  intro:
    'Two diesels sit under the cockpit sole, each driving its own gearbox, shaft and propeller; the propellers turn in opposite directions so the boat runs straight and turns well under power. A generator runs the air-conditioning, fridges and live-bait pump. The flybridge carries the helm, plotter, fish finder and autopilot controls; the cockpit has the fighting chair, rod holders and the fish box. The animation shows both propellers and the rudders working, with the fuel, cooling water, exhaust and live-bait water flows.',
  cam: [11, 8, 12],
  parts: [
    part('hull', 'Planing hull (see-through)', 'structure', 'Deep-V planing hull. Check the bottom, chines and transom for cracks and blisters when hauled out, and the engine beds for movement.',
      hull({ len: 11, halfBeam: 1.95, bow: 3.0, freeboard: 1.6, o: 0.3 })),
    part('cabin', 'Cabin, saloon and flybridge', 'operator', 'The flybridge helm gives the view to spot fish and birds; most boats have a second helm in the saloon.',
      [{ k: 'box', s: [4.0, 1.4, 3.6], p: [0.6, 2.3, 0], c: MC.hull, o: 0.6 }, { k: 'box', s: [2.6, 0.1, 3.4], p: [0.0, 3.1, 0], c: MC.hull }, { k: 'box', s: [1.2, 0.6, 1.4], p: [0.8, 3.45, 0], c: MC.glass, o: 0.5 }]),
    part('tower', 'Outriggers and tower', 'work', 'Outrigger poles spread the trolling lines; the tower or flybridge top carries the antennas and radar.',
      [{ k: 'rod', a: [0.5, 3.2, 1.6], b: [-2.0, 7.5, 4.5], rad: 0.03, c: MC.mast }, { k: 'rod', a: [0.5, 3.2, -1.6], b: [-2.0, 7.5, -4.5], rad: 0.03, c: MC.mast }]),
    part('port-engine', 'Port diesel engine', 'engine', 'Turbocharged marine diesel. Daily: oil, coolant, belts, raw-water strainer; under way, watch the coolant temperature and the exhaust water.',
      [{ k: 'box', s: [1.4, 0.8, 0.8], p: [-2.3, 0.15, -0.9], c: MC.engine }]),
    part('stbd-engine', 'Starboard diesel engine', 'engine', 'Same as port. Record both engines\' hours, temperatures and pressures in the log so changes stand out.',
      [{ k: 'box', s: [1.4, 0.8, 0.8], p: [-2.3, 0.15, 0.9], c: MC.engine }]),
    part('gearboxes', 'Marine gearboxes', 'drivetrain', 'Forward, neutral and reverse with a reduction. Check the oil level, and shift only at idle.',
      [{ k: 'box', s: [0.45, 0.45, 0.45], p: [-3.2, 0.0, 0.9], c: '#7f1d1d' }, { k: 'box', s: [0.45, 0.45, 0.45], p: [-3.2, 0.0, -0.9], c: '#7f1d1d' }]),
    part('shafts', 'Propeller shafts, glands and struts', 'drivetrain', 'Each shaft runs through a stern gland and a P-bracket (strut) with a water-lubricated cutless bearing. Shaft wobble or vibration points to a worn bearing or bent shaft.',
      [{ k: 'rod', a: [-3.4, -0.05, 0.9], b: [-5.2, -0.9, 0.9], rad: 0.04, c: MC.steel }, { k: 'rod', a: [-3.4, -0.05, -0.9], b: [-5.2, -0.9, -0.9], rad: 0.04, c: MC.steel }]),
    part('port-prop', 'Port propeller (left-handed)', 'drivetrain', 'Turns anticlockwise seen from astern; the two propellers turn outwards so their side forces cancel.',
      prop([-5.25, -0.92, -0.9], 0.3), { k: 'spin', at: [-5.25, -0.92, -0.9], ax: 'x', speed: -12 }),
    part('stbd-prop', 'Starboard propeller (right-handed)', 'drivetrain', 'Turns clockwise seen from astern.',
      prop([-5.25, -0.92, 0.9], 0.3), { k: 'spin', at: [-5.25, -0.92, 0.9], ax: 'x', speed: 12 }),
    part('rudders', 'Rudders and hydraulic steering', 'steering', 'Twin rudders behind the propellers, moved by a hydraulic helm pump and cylinder. Spongy steering means air in the system: bleed it.',
      [{ k: 'box', s: [0.5, 0.7, 0.06], p: [-5.5, -0.85, 0.9], c: MC.steel }, { k: 'box', s: [0.5, 0.7, 0.06], p: [-5.5, -0.85, -0.9], c: MC.steel }],
      { k: 'swing', at: [-5.35, 0, 0], ax: 'y', amp: 0.06, speed: 0.6 }),
    part('generator', 'Generator', 'engine', 'Supplies 230 V for air-conditioning and fridges at sea. Fixed-speed sets run at 1,500 rpm for 50 Hz.',
      [{ k: 'box', s: [0.8, 0.55, 0.55], p: [-1.2, 0.1, 0], c: '#b91c1c' }]),
    part('fuel-tank', 'Fuel tank', 'fuel', 'Large tank amidships so the trim stays level as fuel is used. Fit and drain a water separator for each engine.',
      [{ k: 'box', s: [1.4, 0.6, 2.4], p: [0.4, 0.1, 0], c: '#ca8a04', o: 0.8 }]),
    part('livewell', 'Live-bait well and pump', 'water', 'A pump keeps fresh sea water flowing through the bait well. A blocked intake kills the bait: check the strainer.',
      [{ k: 'box', s: [0.6, 0.5, 0.6], p: [-4.6, 1.3, 0], c: MC.water, o: 0.7 }]),
    part('chair', 'Fighting chair and rod holders', 'work', 'Bolted through a backing plate in the cockpit sole. Check the base bolts and the deck around them for cracks.',
      [{ k: 'cyl', rad: 0.1, h: 0.6, p: [-3.6, 1.9, 0], c: MC.steel }, { k: 'box', s: [0.6, 0.15, 0.6], p: [-3.6, 2.25, 0], c: MC.hull }]),
    part('batteries', 'Start and house batteries', 'electrical', 'One start battery per engine, a house bank, and a selector or relay so either engine can start from the other battery.',
      [{ k: 'box', s: [0.6, 0.3, 1.2], p: [-1.6, -0.15, 1.3], c: MC.black }]),
    part('electronics', 'Plotter, fish finder, radar, autopilot, VHF', 'electrical', 'On their own fused circuits with cable sized for 3 % voltage drop. A transducer through the hull feeds the fish finder.',
      [{ k: 'box', s: [0.4, 0.3, 0.8], p: [0.9, 3.4, 0], c: MC.black }, { k: 'cyl', rad: 0.08, h: 0.1, p: [1.5, -0.6, 0.4], c: MC.black }]),
  ],
  flows: [
    { id: 'fuel', sys: 'fuel', label: 'Fuel: tank to both engines', pts: [[0.4, 0.2, 0], [-1.0, 0.3, 0.6], [-2.0, 0.3, 0.9]], speed: 0.6 },
    { id: 'raw', sys: 'cooling', label: 'Sea water through the engine to the exhaust', pts: [[-2.0, -0.7, 0.9], [-2.0, 0.0, 1.3], [-2.8, 0.4, 1.3], [-5.5, 0.6, 1.3]], speed: 0.9 },
    { id: 'exh', sys: 'air', label: 'Wet exhaust out of the transom', pts: [[-3.0, 0.5, 1.3], [-4.6, 0.7, 1.3], [-5.5, 0.5, 1.3]], speed: 1 },
    { id: 'bait', sys: 'water', label: 'Sea water through the bait well', pts: [[-4.6, -0.7, 0.3], [-4.6, 0.6, 0.3], [-4.6, 1.3, 0.1], [-4.0, 1.1, -0.4]], speed: 0.8 },
  ],
};
