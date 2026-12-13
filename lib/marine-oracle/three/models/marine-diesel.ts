/**
 * Inboard marine diesel with fresh-water (indirect) cooling and wet exhaust. Our own simplified layout.
 * Bow is +x; the gearbox and shaft are aft (-x).
 */
import type { Model3D, Shape } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC } from '../kit';

const RPM = 6;
const X = [0.21, 0.07, -0.07, -0.21];

export const marineDiesel: Model3D = {
  id: 'marine-diesel',
  title: 'Inboard marine diesel: cooling, exhaust and drive',
  kind: 'system',
  intro:
    'A marine diesel works like any diesel, but it is cooled by sea water and has no radiator. Sea water comes in through a seacock and strainer, is pushed by a rubber impeller pump through the heat exchanger, where it takes heat from the engine\'s own closed coolant circuit, and is then injected into the exhaust elbow to cool the gases before they leave the boat through the water-lift muffler. A siphon break above the waterline stops sea water flooding back into the engine when it is stopped. The gearbox gives ahead, neutral and astern and drives the shaft through a coupling. The animation shows the crankshaft, pistons, sea-water pump and shaft turning, with sea water, coolant, fuel and exhaust flowing.',
  cam: [1.8, 1.2, 1.9],
  strip: [
    { parts: ['shaft'], text: 'Boat afloat: record the coupling face gaps (alignment) first. Close the seacock, separate the coupling.' },
    { parts: ['gearbox'], text: 'Marine gearbox off the bell housing; check its oil for water and friction material.' },
    { parts: ['elbow', 'siphon', 'muffler'], text: 'Exhaust mixing elbow, siphon break and muffler hose off; check the elbow for carbon and scale blockage.' },
    { parts: ['rw-pump', 'hx', 'fw-pump'], text: 'Sea-water pump (impeller, cam, wear plate), heat exchanger (rod the tubes, renew the anode) and coolant pump off.' },
    { parts: ['fuel'], text: 'Fuel filters, lift pump and injectors off; cap every port.' },
    { parts: ['alternator'], text: 'Alternator and belt off; label the wires.' },
    { parts: ['mounts'], text: 'Engine lifted on its eyes; check the flexible mounts for cracked rubber and oil soaking.' },
    { parts: ['pistons', 'crank'], text: 'Engine strip as for any diesel: pistons, then crankshaft. Assembly is the reverse; re-align the shaft with the boat afloat.' },
  ],
  parts: [
    part('block', 'Block and head (see-through)', 'engine', 'Same as a land diesel inside. Keep the bilge under it dry so the sump and mounts do not corrode.',
      [{ k: 'box', s: [0.62, 0.42, 0.32], p: [0, 0.4, 0], c: MC.engine, o: 0.2 }, { k: 'box', s: [0.62, 0.12, 0.32], p: [0, 0.67, 0], c: '#94a3b8', o: 0.3 }]),
    part('pistons', 'Pistons and connecting rods', 'engine', 'Firing order 1-3-4-2 on most four-cylinder engines. Pistons 1 and 4 move together.',
      X.flatMap((x, i): Shape[] => [{ k: 'cyl', rad: 0.045, h: 0.07, p: [x, i === 0 || i === 3 ? 0.52 : 0.44, 0], c: '#d1d5db' }])),
    part('crank', 'Crankshaft', 'engine', 'Drives the gearbox at the back and the belt and sea-water pump at the front.',
      [{ k: 'rod', a: [-0.36, 0.28, 0], b: [0.36, 0.28, 0], rad: 0.022, c: '#e5e7eb' }], { k: 'spin', at: [0, 0.28, 0], ax: 'x', speed: RPM }),
    part('seacock', 'Seacock and through-hull', 'water', 'Bronze or approved plastic valve on the hull fitting. Close it before working on the cooling system; exercise it every month so it does not seize.',
      [{ k: 'cyl', rad: 0.04, h: 0.12, p: [0.5, -0.15, 0.25], c: MC.bronze }, { k: 'box', s: [0.12, 0.02, 0.02], p: [0.55, -0.08, 0.25], c: '#ef4444' }]),
    part('strainer', 'Sea-water strainer', 'cooling', 'Catches weed, plastic and shells before the pump. Check it daily and whenever the exhaust water reduces.',
      [{ k: 'cyl', rad: 0.06, h: 0.16, p: [0.5, 0.1, 0.3], c: MC.glass, o: 0.6 }]),
    part('rw-pump', 'Sea-water pump and impeller', 'cooling', 'Rubber-vaned impeller driven by gear or belt. Replace yearly or at the manual\'s hours; find every missing vane after a failure, as pieces block the heat exchanger.',
      [{ k: 'cyl', rad: 0.06, h: 0.05, p: [0.38, 0.32, 0.18], ax: 'x', c: '#0ea5e9' }], { k: 'spin', at: [0.38, 0.32, 0.18], ax: 'x', speed: RPM }),
    part('hx', 'Heat exchanger', 'cooling', 'Tube stack: sea water inside the tubes, engine coolant around them. Clean the tubes and renew its anode as the manual says.',
      [{ k: 'cyl', rad: 0.07, h: 0.55, p: [0, 0.82, 0.12], ax: 'x', c: '#475569' }]),
    part('fw-pump', 'Coolant pump, thermostat and expansion tank', 'cooling', 'Circulates the closed coolant (water and antifreeze/corrosion inhibitor) through the block. Check the level cold, in the header tank.',
      [{ k: 'cyl', rad: 0.05, h: 0.06, p: [0.34, 0.5, -0.08], ax: 'x', c: '#22c55e' }, { k: 'box', s: [0.14, 0.12, 0.14], p: [0.22, 0.86, -0.1], c: '#e5e7eb', o: 0.7 }]),
    part('elbow', 'Exhaust elbow (mixing elbow)', 'air', 'Sea water joins the hot exhaust here. Carbon and salt build up inside and choke it: a rising exhaust back-pressure, smoke and overheating are the signs. Inspect at the interval the manual gives.',
      [{ k: 'tube', pts: [[-0.2, 0.7, -0.18], [-0.35, 0.78, -0.25], [-0.5, 0.65, -0.3]], rad: 0.04, c: '#a8a29e' }]),
    part('siphon', 'Siphon break (anti-siphon valve)', 'water', 'Fitted high in the sea-water line when the exhaust elbow is near or below the waterline. If it sticks, sea water siphons into the exhaust and then into the cylinders.',
      [{ k: 'tube', pts: [[0.38, 0.4, 0.22], [0.38, 1.25, 0.22], [0.0, 1.25, 0.22], [0.0, 0.88, 0.14]], rad: 0.012, c: '#0ea5e9' }, { k: 'cyl', rad: 0.03, h: 0.05, p: [0.2, 1.28, 0.22], c: '#e5e7eb' }]),
    part('muffler', 'Water-lift muffler and exhaust hose', 'air', 'Collects the water and gas; engine pressure lifts them over a high loop and out through the hull. Too much cranking without starting fills it and can flood the engine.',
      [{ k: 'cyl', rad: 0.12, h: 0.28, p: [-0.65, 0.2, -0.3], c: MC.black }, { k: 'tube', pts: [[-0.65, 0.34, -0.3], [-0.9, 1.1, -0.3], [-1.3, 0.6, -0.3]], rad: 0.035, c: MC.black }]),
    part('fuel', 'Fuel filters, lift pump and injectors', 'fuel', 'Primary water-separating filter, then the engine\'s fine filter. Bleed air out from the filters forward to the injectors after changing them.',
      [{ k: 'cyl', rad: 0.05, h: 0.15, p: [0.25, 0.25, -0.3], c: '#ef4444' }, { k: 'cyl', rad: 0.04, h: 0.1, p: [0.1, 0.45, -0.22], c: '#ca8a04' }]),
    part('alternator', 'Alternator and belt', 'electrical', 'Charges the batteries. A larger alternator for a big house bank needs an external regulator and a belt that can carry the load.',
      [{ k: 'cyl', rad: 0.06, h: 0.08, p: [0.36, 0.55, 0.15], ax: 'x', c: '#9ca3af' }]),
    part('gearbox', 'Marine gearbox', 'drivetrain', 'Hydraulic or cone clutches give ahead, neutral and astern with a reduction (commonly about 1.5:1 to 3:1). Check its own oil level; shift at idle.',
      [{ k: 'box', s: [0.22, 0.26, 0.24], p: [-0.43, 0.25, 0], c: '#7f1d1d' }]),
    part('mounts', 'Flexible engine mounts', 'structure', 'Rubber mounts absorb vibration. Sagging or oil-soaked mounts let the engine move and damage the shaft seal and coupling.',
      [{ k: 'box', s: [0.08, 0.06, 0.06], p: [0.25, 0.07, 0.2], c: MC.black }, { k: 'box', s: [0.08, 0.06, 0.06], p: [0.25, 0.07, -0.2], c: MC.black }, { k: 'box', s: [0.08, 0.06, 0.06], p: [-0.4, 0.07, 0.2], c: MC.black }, { k: 'box', s: [0.08, 0.06, 0.06], p: [-0.4, 0.07, -0.2], c: MC.black }]),
    part('shaft', 'Coupling, shaft and stern seal', 'drivetrain', 'Align the engine to the shaft at the coupling (the manual gives the limit) after the boat has been afloat a few days. A dripless seal should not drip; a packed gland drips slowly when running.',
      [{ k: 'rod', a: [-0.55, 0.22, 0], b: [-1.6, -0.1, 0], rad: 0.025, c: MC.steel }, { k: 'cyl', rad: 0.05, h: 0.1, p: [-1.2, 0.02, 0], ax: 'x', c: MC.black }],
      { k: 'spin', at: [-1.0, 0.07, 0], ax: 'x', speed: RPM / 2 }),
  ],
  flows: [
    { id: 'raw', sys: 'cooling', label: 'Sea water: seacock, strainer, pump, heat exchanger, exhaust elbow, overboard', pts: [[0.5, -0.15, 0.25], [0.5, 0.2, 0.3], [0.38, 0.32, 0.18], [0.3, 0.82, 0.12], [-0.28, 0.82, 0.12], [-0.35, 0.78, -0.25], [-0.65, 0.3, -0.3], [-0.9, 1.1, -0.3], [-1.3, 0.6, -0.3]], speed: 0.6, c: '#38bdf8' },
    { id: 'fw', sys: 'cooling', label: 'Engine coolant: pump, block, thermostat, heat exchanger (closed circuit)', pts: [[0.34, 0.5, -0.08], [0.1, 0.4, -0.12], [-0.2, 0.55, -0.12], [-0.25, 0.82, 0.05], [0.25, 0.82, 0.05], [0.34, 0.5, -0.08]], speed: 0.5, closed: true, c: '#22c55e' },
    { id: 'fuel', sys: 'fuel', label: 'Fuel: filters to the injectors', pts: [[0.6, 0.2, -0.4], [0.25, 0.25, -0.3], [0.1, 0.45, -0.22], [0.0, 0.72, -0.12]], speed: 0.5 },
    { id: 'exh', sys: 'air', label: 'Exhaust gas through the elbow and muffler', pts: [[-0.2, 0.7, -0.18], [-0.5, 0.65, -0.3], [-0.65, 0.3, -0.3]], speed: 0.9, c: '#a8a29e' },
  ],
};
