/**
 * Engine lubrication system: pressure-fed bearings, piston cooling and turbo feed.
 * Our own simplified layout.
 */
import type { Model3D, Shape } from '../types';
import { COL, part } from '../kit';

const MAINS = [-0.5, -0.25, 0, 0.25, 0.5];

export const sysLubrication: Model3D = {
  id: 'sys-lubrication',
  title: 'Lubrication system (engine oil)',
  kind: 'system',
  intro:
    'The oil pump draws oil from the sump through the pick-up strainer and pushes it through the cooler and the full-flow filter into the main gallery. From there drillings feed the main bearings, then through the crankshaft to the connecting-rod bearings, and on to the camshaft, valve gear, turbocharger and the jets that cool the pistons. Oil drains back to the sump. Pressure is the sign that the oil is getting through: low pressure means stop the engine. The animation shows oil under pressure (amber) and draining back (brown).',
  cam: [2.8, 2.2, 3.0],
  parts: [
    part('sump', 'Sump and dipstick', 'lubrication', 'Holds the oil. Read the dipstick on level ground a few minutes after stopping; keep between the marks.',
      [{ k: 'box', s: [1.3, 0.25, 0.5], p: [0, 0.12, 0], c: COL.black, o: 0.35 }, { k: 'rod', a: [0.55, 0.15, 0.22], b: [0.6, 1.0, 0.3], rad: 0.012, c: COL.yellow }]),
    part('pickup', 'Pick-up pipe and strainer', 'lubrication', 'Coarse screen at the bottom of the sump. A blocked strainer (sludge, gasket sealant) starves the pump.',
      [{ k: 'tube', pts: [[0.3, 0.08, 0], [0.35, 0.2, 0], [0.4, 0.35, 0]], rad: 0.025, c: '#b45309' }, { k: 'cyl', rad: 0.07, h: 0.03, p: [0.3, 0.06, 0], c: '#a3a3a3' }]),
    part('pump', 'Oil pump and pressure relief valve', 'lubrication', 'Gear or rotor pump driven from the crankshaft. Its relief valve limits pressure when the oil is cold and thick.',
      [{ k: 'cyl', rad: 0.08, h: 0.12, p: [0.4, 0.4, 0], ax: 'z', c: '#b45309' }],
      { k: 'spin', at: [0.4, 0.4, 0], ax: 'z', speed: 8 }),
    part('cooler', 'Oil cooler', 'cooling', 'Coolant-cooled plate cooler. Its bypass opens when the oil is cold.',
      [{ k: 'box', s: [0.35, 0.2, 0.06], p: [0.3, 0.55, 0.3], c: '#78716c' }]),
    part('filter', 'Full-flow oil filter with bypass valve', 'lubrication', 'All the oil passes through it. If it blocks, the bypass opens and unfiltered oil reaches the bearings: change it at every oil change.',
      [{ k: 'cyl', rad: 0.08, h: 0.2, p: [-0.1, 0.55, 0.35], ax: 'z', c: '#ea580c' }]),
    part('gallery', 'Main oil gallery', 'lubrication', 'Drilled passage running the length of the block, feeding every bearing.',
      [{ k: 'rod', a: [-0.6, 0.6, 0.15], b: [0.6, 0.6, 0.15], rad: 0.02, c: COL.yellow }]),
    part('crank', 'Crankshaft, main and big-end bearings', 'engine', 'Shell bearings run on a film of oil. Knocking under load, low pressure and metal in the filter mean worn bearings.',
      [{ k: 'rod', a: [-0.65, 0.45, 0], b: [0.65, 0.45, 0], rad: 0.035, c: '#e5e7eb' }, ...MAINS.map((x): Shape => ({ k: 'cyl', rad: 0.06, h: 0.05, p: [x, 0.45, 0], ax: 'x', c: '#fcd34d' }))],
      { k: 'spin', at: [0, 0.45, 0], ax: 'x', speed: 6 }),
    part('jets', 'Piston cooling jets', 'lubrication', 'Spray oil under each piston crown. A blocked or bent jet burns a piston.',
      [-0.375, -0.125, 0.125, 0.375].map((x): Shape => ({ k: 'rod', a: [x, 0.6, 0.15], b: [x, 0.75, 0.05], rad: 0.008, c: COL.yellow }))),
    part('pistons', 'Pistons (see-through)', 'engine', 'Cooled from underneath by the jets; their rings scrape the oil back down the bores.',
      [-0.375, -0.125, 0.125, 0.375].map((x): Shape => ({ k: 'cyl', rad: 0.08, h: 0.1, p: [x, 0.85, 0], c: '#d1d5db', o: 0.6 }))),
    part('camshaft', 'Camshaft and valve gear', 'engine', 'Fed from the gallery; oil then runs back down through the head to the sump.',
      [{ k: 'rod', a: [-0.6, 1.1, 0.1], b: [0.6, 1.1, 0.1], rad: 0.02, c: '#e5e7eb' }],
      { k: 'spin', at: [0, 1.1, 0.1], ax: 'x', speed: 3 }),
    part('turbo', 'Turbocharger bearings (feed and drain)', 'air', 'Turbo bearings need a full oil supply from the moment the engine starts: idle a minute before shutdown so the turbo is not starved while hot.',
      [{ k: 'sph', rad: 0.09, p: [-0.4, 1.2, -0.4], c: '#a8a29e' }]),
    part('sensor', 'Oil pressure sensor or switch', 'electrical', 'Triggers the low-oil-pressure warning. Check the real pressure with a mechanical gauge before condemning the engine.',
      [{ k: 'cyl', rad: 0.02, h: 0.08, p: [-0.6, 0.65, 0.2], c: COL.green }]),
    part('breather', 'Crankcase breather', 'lubrication', 'Vents blow-by gases. Heavy oil mist from the breather means worn rings or a turbo leaking into the crankcase.',
      [{ k: 'cyl', rad: 0.05, h: 0.15, p: [0.4, 1.3, -0.1], c: COL.black }]),
  ],
  flows: [
    { id: 'feed', sys: 'lubrication', label: 'Sump to pump, cooler, filter and gallery', pts: [[0.3, 0.08, 0], [0.4, 0.4, 0], [0.3, 0.55, 0.28], [-0.1, 0.55, 0.33], [-0.5, 0.6, 0.15], [0.55, 0.6, 0.15]], c: '#f59e0b', speed: 1 },
    { id: 'bearings', sys: 'lubrication', label: 'Gallery to main bearings and crankshaft', pts: [[0.25, 0.6, 0.15], [0.25, 0.48, 0.05], [0, 0.48, 0.0]], c: '#f59e0b', speed: 1 },
    { id: 'top', sys: 'lubrication', label: 'Gallery up to the camshaft and turbo', pts: [[-0.55, 0.6, 0.15], [-0.6, 0.95, 0.1], [-0.4, 1.1, 0.1], [-0.4, 1.15, -0.3]], c: '#f59e0b', speed: 1 },
    { id: 'drain', sys: 'lubrication', label: 'Oil draining back to the sump', pts: [[0.5, 1.05, -0.15], [0.62, 0.7, -0.2], [0.55, 0.25, -0.15], [0.4, 0.12, -0.1]], c: '#92400e', speed: 0.8 },
  ],
};
