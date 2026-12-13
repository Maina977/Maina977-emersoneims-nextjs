/**
 * Bilge pumping, seacocks and fresh water. Our own simplified layout. Bow is +x.
 */
import type { Model3D, Shape, V3 } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, hull } from '../kit';

const seacock = (p: V3): Shape[] => [
  { k: 'cyl', rad: 0.06, h: 0.16, p, c: MC.bronze },
  { k: 'box', s: [0.18, 0.025, 0.025], p: [p[0] + 0.08, p[1] + 0.1, p[2]], c: '#ef4444' },
];

export const bilgeSeacocks: Model3D = {
  id: 'bilge-seacocks',
  title: 'Bilge pumps, seacocks and water system',
  kind: 'system',
  intro:
    'Every hole below the waterline has a seacock that can be closed, and every hose on it has double stainless clamps. Water that gets in collects at the lowest point, the bilge, where an electric pump on a float switch pumps it out automatically and a manual pump works if the power fails; a high-water alarm warns early. Fresh water is pumped from the tanks by a pressure pump through the water heater (warmed by the engine or 230 V) to the taps. The animation shows the bilge pumps running and water flowing out, and the fresh-water system.',
  cam: [6, 4, 6],
  parts: [
    part('hull', 'Hull (see-through)', 'structure', 'Limber holes through the frames let water run to the lowest point. Keep them clear of debris.',
      hull({ len: 10, halfBeam: 1.7, bow: 2.8, freeboard: 1.2, o: 0.18 })),
    part('seacocks', 'Seacocks: engine, toilet, sink, deck drains', 'water', 'Quarter-turn ball valves; lever in line with the pipe means open. Close them when leaving the boat. Replace any that are stiff, weeping or showing pink (dezincified) brass.',
      [...seacock([-1.8, -0.75, 0.5]), ...seacock([0.8, -0.85, -0.6]), ...seacock([1.6, -0.8, 0.6]), ...seacock([-3.2, -0.5, -0.6])]),
    part('bilge-elec', 'Electric bilge pump and float switch', 'water', 'At the lowest point. Wired straight to the battery through its own fuse, so it works with the main switch off. Test the float by lifting it.',
      [{ k: 'cyl', rad: 0.07, h: 0.16, p: [-0.5, -0.95, 0], c: '#0ea5e9' }, { k: 'box', s: [0.12, 0.02, 0.03], p: [-0.5, -0.85, 0], c: '#e5e7eb' }],
      { k: 'spin', at: [-0.5, -0.95, 0], ax: 'y', speed: 10 }),
    part('float', 'Float switch', 'electrical', 'Lifts as the water rises and switches the bilge pump on; drops and switches it off. Keep it free of debris so it cannot stick up or down.',
      [{ k: 'box', s: [0.1, 0.03, 0.06], p: [-0.3, -0.98, 0], c: '#facc15' }]),
    part('bilge-hand', 'Manual bilge pump', 'water', 'Operated from the cockpit, with the handle tied nearby. The only pump that works when the batteries are flat or flooded.',
      [{ k: 'cyl', rad: 0.1, h: 0.25, p: [-3.0, 0.9, 0.9], ax: 'z', c: MC.black }, { k: 'rod', a: [-3.0, 0.9, 1.05], b: [-2.5, 1.3, 1.05], rad: 0.02, c: MC.steel }],
      { k: 'swing', at: [-3.0, 0.9, 1.05], ax: 'z', amp: 0.35, speed: 1.2 }),
    part('alarm', 'High-water alarm', 'electrical', 'Second float switch higher up, sounding an alarm (and often a second, bigger pump). A pump running often means a leak to find now.',
      [{ k: 'box', s: [0.08, 0.04, 0.06], p: [-0.5, -0.55, 0.3], c: '#ef4444' }]),
    part('outlets', 'Discharge outlets and anti-siphon loops', 'water', 'Bilge hoses run up in a high loop (or through a non-return valve) to an outlet well above the waterline, so sea water cannot run back in when the boat heels.',
      [{ k: 'tube', pts: [[-0.5, -0.85, 0], [-1.5, 0.9, 1.4], [-2.2, 0.9, 1.65], [-2.4, 0.7, 1.7]], rad: 0.025, c: '#e5e7eb' }]),
    part('fw-tank', 'Fresh-water tanks', 'water', 'Fill only with clean water and add a measured treatment if the source is doubtful. Drain and clean the tanks yearly.',
      [{ k: 'box', s: [1.2, 0.5, 0.8], p: [1.8, -0.3, 0], c: '#60a5fa', o: 0.7 }]),
    part('pump', 'Pressure pump and accumulator', 'water', 'Switches on when a tap is opened. A pump that cycles on and off with the taps closed means a leak or a failed non-return valve.',
      [{ k: 'box', s: [0.25, 0.15, 0.15], p: [1.0, -0.1, 0.6], c: '#1d4ed8' }, { k: 'cyl', rad: 0.08, h: 0.2, p: [0.75, -0.05, 0.6], c: '#93c5fd' }]),
    part('calorifier', 'Water heater (calorifier)', 'water', 'Heated by the engine coolant through a coil, or by a 230 V element on shore or generator power.',
      [{ k: 'cyl', rad: 0.17, h: 0.5, p: [-1.4, -0.2, -0.6], ax: 'x', c: '#e5e7eb' }]),
    part('holding', 'Holding tank', 'water', 'Stores toilet waste for pump-out ashore. Keep the vent filter clear to avoid smell and pressure.',
      [{ k: 'box', s: [0.6, 0.5, 0.5], p: [3.0, -0.2, -0.4], c: '#78716c', o: 0.75 }]),
  ],
  flows: [
    { id: 'bilge', sys: 'water', label: 'Bilge pump: water out through the high loop', pts: [[-0.5, -0.85, 0], [-1.5, 0.9, 1.4], [-2.2, 0.9, 1.65], [-2.5, 0.6, 1.9]], speed: 0.8, c: '#38bdf8' },
    { id: 'fw', sys: 'water', label: 'Fresh water: tank, pump, heater, taps', pts: [[1.8, -0.2, 0.3], [1.0, -0.1, 0.6], [-1.0, 0.0, -0.2], [-1.4, 0.1, -0.6], [-0.6, 1.0, -0.6]], speed: 0.6, c: '#60a5fa' },
  ],
};
