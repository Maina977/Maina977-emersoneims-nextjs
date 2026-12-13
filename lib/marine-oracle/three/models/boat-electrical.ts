/**
 * Boat electrical system: battery banks, charging sources, DC distribution, inverter-charger and shore power.
 * Laid out as a 3D board so every connection can be followed. Our own simplified layout.
 */
import type { Model3D, Shape, V3 } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC } from '../kit';

const batt = (p: V3, c: string = MC.black): Shape[] => [
  { k: 'box', s: [0.3, 0.22, 0.18], p, c },
  { k: 'cyl', rad: 0.02, h: 0.04, p: [p[0] - 0.09, p[1] + 0.13, p[2]], c: '#ef4444' },
  { k: 'cyl', rad: 0.02, h: 0.04, p: [p[0] + 0.09, p[1] + 0.13, p[2]], c: MC.black },
];

export const boatElectrical: Model3D = {
  id: 'boat-electrical',
  title: 'Boat electrical system: batteries, charging, inverter and shore power',
  kind: 'system',
  intro:
    'Most boats keep a separate start battery for the engine and a house bank for everything else, so the engine can always be started. The alternator, solar and wind controllers, the battery-to-battery charger and the shore-power charger all feed the batteries; a main fuse and isolator protect each bank; a shunt measures every amp in and out. The DC panel feeds the lights, pumps and electronics through breakers. The inverter-charger makes 230 V from the batteries at anchor and charges them on shore power. The animation shows current flowing from each charging source and out to the loads.',
  cam: [0.4, 1.6, 2.4],
  parts: [
    part('board', 'Mounting board', 'structure', 'Equipment on a dry bulkhead well above the bilge, with room for air to cool the chargers and inverter.',
      [{ k: 'box', s: [2.4, 1.4, 0.04], p: [0, 0.7, -0.15], c: '#d6d3d1', o: 0.5 }]),
    part('start', 'Start battery', 'electrical', 'Lead-acid starting battery for the engine. Kept separate so a flat house bank never stops you starting.',
      batt([-0.9, 0.12, 0.1])),
    part('house', 'House bank (four 6 V batteries: two in series, two strings in parallel)', 'electrical', 'Four 6 V 225 Ah batteries make 12 V 450 Ah. Connect the main positive and negative at opposite corners so every battery shares the load equally.',
      [...batt([-0.3, 0.12, 0.1]), ...batt([0.05, 0.12, 0.1]), ...batt([-0.3, 0.12, 0.4]), ...batt([0.05, 0.12, 0.4])]),
    part('fuses', 'Main battery fuses (class T or ANL)', 'electrical', 'Within about 18 cm of the battery positive (the usual standard). A lithium bank needs a fuse with a high interrupting rating, often class T.',
      [{ k: 'box', s: [0.08, 0.06, 0.04], p: [-0.9, 0.42, 0.1], c: '#f59e0b' }, { k: 'box', s: [0.08, 0.06, 0.04], p: [-0.12, 0.42, 0.25], c: '#f59e0b' }]),
    part('isolators', 'Battery isolator switches', 'electrical', 'Turn off each bank when leaving the boat. Some circuits, such as the bilge pump on its float switch, are wired before the switch so they always work.',
      [{ k: 'cyl', rad: 0.06, h: 0.04, p: [-0.9, 0.8, -0.1], ax: 'z', c: '#ef4444' }, { k: 'cyl', rad: 0.06, h: 0.04, p: [-0.2, 0.8, -0.1], ax: 'z', c: '#ef4444' }]),
    part('shunt', 'Battery monitor shunt', 'electrical', 'Every amp to and from the house bank passes through it on the negative side, so the monitor can count amp-hours and show the true state of charge.',
      [{ k: 'box', s: [0.12, 0.04, 0.05], p: [0.35, 0.3, 0.25], c: '#94a3b8' }]),
    part('alternator', 'Engine alternator', 'engine', 'Charges the start battery directly. The battery-to-battery charger takes its output on to the house bank at the right voltage for the bank\'s chemistry.',
      [{ k: 'cyl', rad: 0.08, h: 0.1, p: [-1.0, 1.15, 0], ax: 'z', c: '#9ca3af' }], { k: 'spin', at: [-1.0, 1.15, 0], ax: 'z', speed: 8 }),
    part('dcdc', 'Battery-to-battery (DC-DC) charger', 'electrical', 'Needed with lithium or a large house bank: it limits the current from the alternator and sets the charging voltage.',
      [{ k: 'box', s: [0.16, 0.2, 0.06], p: [-0.55, 1.1, -0.1], c: '#1d4ed8' }]),
    part('mppt', 'Solar charge controller (MPPT)', 'electrical', 'Takes the higher panel voltage and converts it to battery charging current, following the panel\'s best operating point.',
      [{ k: 'box', s: [0.16, 0.2, 0.06], p: [0.0, 1.1, -0.1], c: '#ca8a04' }]),
    part('solar', 'Solar panel', 'electrical', 'On a frame, hard top or bimini, as far from shadows as possible: even a small shadow cuts output a lot.',
      [{ k: 'box', s: [0.6, 0.03, 0.4], p: [0.0, 1.55, 0.1], r: [0.3, 0, 0], c: MC.solar }]),
    part('inverter', 'Inverter-charger', 'electrical', 'Changes 12 or 24 V DC to 230 V AC at anchor; on shore power it passes the AC through to the sockets and charges the batteries. It draws very high DC current: short, thick cables and its own fuse.',
      [{ k: 'box', s: [0.35, 0.3, 0.12], p: [0.55, 0.75, -0.08], c: '#1e3a8a' }]),
    part('dc-panel', 'DC distribution panel', 'electrical', 'Breakers or fuses for each circuit, sized to protect the wire. Cable sized so that voltage drop is no more than 3 % on important circuits.',
      [{ k: 'box', s: [0.3, 0.4, 0.05], p: [-0.3, 1.1, -0.1], c: MC.black }]),
    part('ac-panel', 'AC panel, RCD and shore inlet', 'electrical', 'Shore power comes in through a 30 mA RCD and the main breaker. A galvanic isolator in the earth lead protects the underwater metals from stray current.',
      [{ k: 'box', s: [0.3, 0.4, 0.05], p: [0.95, 1.1, -0.1], c: '#e5e7eb' }, { k: 'box', s: [0.12, 0.12, 0.06], p: [1.1, 0.4, -0.1], c: MC.black }]),
    part('bus', 'Positive and negative busbars', 'electrical', 'Collect all the cables in one place. Keep every connection tight and crimped with the right tool; a loose lug gets hot.',
      [{ k: 'box', s: [0.6, 0.03, 0.03], p: [0.2, 0.55, -0.1], c: '#ef4444' }, { k: 'box', s: [0.6, 0.03, 0.03], p: [0.2, 0.45, -0.1], c: MC.black }]),
  ],
  flows: [
    { id: 'alt', sys: 'electrical', label: 'Alternator: start battery, then DC-DC charger to the house bank', pts: [[-1.0, 1.1, 0], [-0.9, 0.5, 0.1], [-0.55, 1.0, -0.05], [-0.12, 0.42, 0.25]], speed: 0.8, c: '#f59e0b' },
    { id: 'pv', sys: 'electrical', label: 'Solar through the MPPT controller to the house bank', pts: [[0.0, 1.5, 0.1], [0.0, 1.2, -0.05], [-0.12, 0.42, 0.25]], speed: 0.8, c: '#facc15' },
    { id: 'dc', sys: 'electrical', label: 'House bank to the DC panel and loads', pts: [[-0.12, 0.42, 0.25], [0.2, 0.55, -0.08], [-0.3, 0.9, -0.08], [-0.3, 1.3, -0.08]], speed: 0.8, c: '#ef4444' },
    { id: 'shore', sys: 'electrical', label: 'Shore power to the AC panel and inverter-charger', pts: [[1.1, 0.4, -0.05], [0.95, 0.9, -0.08], [0.55, 0.9, -0.05], [0.2, 0.55, -0.08]], speed: 0.8, c: '#16a34a' },
  ],
};
