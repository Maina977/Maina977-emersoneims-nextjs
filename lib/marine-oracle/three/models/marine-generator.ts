/**
 * Variable-speed DC marine generator (permanent-magnet alternator driving a DC bus and inverter). Our own simplified layout.
 */
import type { Model3D, Shape } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC } from '../kit';

const RPM = 6;
const magnets: Shape[] = Array.from({ length: 8 }, (_, i): Shape => {
  const a = (i / 8) * Math.PI * 2;
  return { k: 'box', s: [0.12, 0.05, 0.03], p: [-0.3, 0.4 + Math.sin(a) * 0.12, Math.cos(a) * 0.12], r: [a, 0, 0], c: i % 2 ? '#ef4444' : '#3b82f6' };
});

export const marineGenerator: Model3D = {
  id: 'marine-generator',
  title: 'Variable-speed generator with permanent-magnet alternator',
  kind: 'system',
  intro:
    'A fixed-speed generator must turn at exactly 1,500 rpm (four-pole) for 50 Hz, even at light load. A variable-speed set instead drives a permanent-magnet alternator (PMG) whose output is rectified to DC: the engine speeds up only as much as the load needs, then electronics either charge the battery bank directly or make clean 230 V 50 Hz through an inverter. This saves fuel and noise at part load and lets the generator, batteries and inverter share big loads. The animation shows the engine driving the magnet rotor, with three-phase AC turned to DC and then to the boat\'s supplies.',
  cam: [1.5, 1.0, 1.6],
  parts: [
    part('engine', 'Small diesel engine', 'engine', 'Usually one to four cylinders, sea-water cooled through a heat exchanger like the main engine. Same daily checks: oil, coolant, strainer, belt, exhaust water.',
      [{ k: 'box', s: [0.5, 0.4, 0.34], p: [0.25, 0.4, 0], c: MC.engine, o: 0.6 }]),
    part('shaft', 'Crankshaft to rotor', 'drivetrain', 'The rotor is bolted to the crankshaft end, so there is no belt or gearbox to wear.',
      [{ k: 'rod', a: [-0.45, 0.4, 0], b: [0.1, 0.4, 0], rad: 0.02, c: '#e5e7eb' }], { k: 'spin', at: [0, 0.4, 0], ax: 'x', speed: RPM }),
    part('rotor', 'Permanent-magnet rotor', 'electrical', 'Magnets of alternating poles on the rotor: there are no brushes, slip rings or exciter, so the only wearing parts are the bearings.',
      magnets, { k: 'spin', at: [0, 0.4, 0], ax: 'x', speed: RPM }),
    part('stator', 'Stator windings (see-through)', 'electrical', 'Three-phase copper windings around the rotor. Voltage and frequency rise with engine speed, which is why the output is rectified rather than used directly.',
      [{ k: 'cyl', rad: 0.2, h: 0.18, p: [-0.3, 0.4, 0], ax: 'x', c: '#b87333', o: 0.3 }]),
    part('rectifier', 'Rectifier and DC link', 'electrical', 'Turns the three-phase AC into DC. Feeds either the battery bank (DC generator) or the inverter stage. Keep its cooling fan and heatsink clean.',
      [{ k: 'box', s: [0.2, 0.25, 0.12], p: [-0.3, 0.75, 0.15], c: '#1d4ed8' }]),
    part('inverter', 'Inverter stage: 230 V 50 Hz out', 'electrical', 'Builds a clean sine wave at constant voltage and frequency whatever the engine speed.',
      [{ k: 'box', s: [0.25, 0.25, 0.12], p: [0.0, 0.75, 0.15], c: '#16a34a' }]),
    part('controller', 'Speed controller', 'electrical', 'Measures the load and the battery state and sets the engine speed. A fault here usually shows on its own display or panel code.',
      [{ k: 'box', s: [0.15, 0.12, 0.05], p: [0.3, 0.75, 0.15], c: MC.black }]),
    part('battery', 'Battery bank (DC side)', 'electrical', 'In a DC system the generator runs until the bank reaches its charge target, then stops. Charging limits must match the battery chemistry.',
      [{ k: 'box', s: [0.5, 0.25, 0.3], p: [-0.2, 0.12, 0.6], c: MC.black }]),
    part('enclosure', 'Sound shield (see-through)', 'structure', 'Insulated box that cuts noise and guides cooling air. Keep its air inlets clear.',
      [{ k: 'box', s: [1.2, 0.9, 0.7], p: [-0.05, 0.45, 0], c: '#e5e7eb', o: 0.1 }]),
  ],
  flows: [
    { id: 'ac3', sys: 'electrical', label: 'Variable-frequency three-phase AC from the stator', pts: [[-0.3, 0.6, 0.05], [-0.3, 0.7, 0.12]], speed: 0.8, c: '#f59e0b' },
    { id: 'dc', sys: 'electrical', label: 'DC to the battery bank and inverter', pts: [[-0.3, 0.75, 0.22], [-0.25, 0.4, 0.55], [-0.2, 0.25, 0.6]], speed: 0.8, c: '#ef4444' },
    { id: 'ac', sys: 'electrical', label: '230 V 50 Hz to the boat\'s AC panel', pts: [[0.0, 0.88, 0.15], [0.2, 1.1, 0.3], [0.6, 1.1, 0.3]], speed: 0.8, c: '#16a34a' },
  ],
};
