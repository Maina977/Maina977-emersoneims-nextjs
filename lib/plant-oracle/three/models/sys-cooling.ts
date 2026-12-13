/**
 * Engine cooling system with the machine's other coolers. Our own simplified layout.
 */
import type { Model3D } from '../types';
import { COL, part } from '../kit';

export const sysCooling: Model3D = {
  id: 'sys-cooling',
  title: 'Cooling system',
  kind: 'system',
  intro:
    'The water pump pushes coolant through the engine block and head, where it picks up heat, and through the oil cooler. While the engine is cold the thermostat sends it straight back to the pump; once warm, it opens and sends coolant through the radiator, where the fan draws air through the core. The pressure cap and expansion tank raise the boiling point and take up expansion. The hydraulic, transmission and charge-air coolers usually sit in the same stack. The animation shows hot coolant (red) and cooled coolant (blue), the fan and pump turning, and the air drawn through.',
  cam: [3.2, 2.4, 3.4],
  strip: [
    { parts: ['coolant'], text: 'Pressure test and block test first. Drain the coolant from the radiator AND the block drain.' },
    { parts: ['cap', 'expansion'], text: 'Test the cap on the tester at its stamped pressure; remove the expansion tank.' },
    { parts: ['fan'], text: 'Fan, shroud and fan drive off; check the fan clutch and blades.' },
    { parts: ['radiator', 'top-hose', 'bottom-hose'], text: 'Radiator and hoses out; pressure test the core under water and check for blocked tubes.' },
    { parts: ['other-coolers'], text: 'Hydraulic, transmission and charge-air coolers: pressure test each separately.' },
    { parts: ['thermostat', 'sensor'], text: 'Thermostat: test in hot water for opening temperature and lift. Sensor: resistance against temperature.' },
    { parts: ['pump'], text: 'Water pump: shaft play, seal weep, impeller clearance. Renew or rebuild.' },
    { parts: ['oil-cooler'], text: 'Engine oil cooler: pressure test the oil side. Assembly is the reverse: new hoses and seals, fill slowly, bleed the air.' },
  ],
  parts: [
    part('block', 'Engine block and head water jackets (see-through)', 'engine', 'Passages around the cylinders and in the head. Scale and sludge here cause local overheating and cracked heads.',
      [{ k: 'box', s: [1.0, 0.6, 0.45], p: [-0.6, 0.5, 0], c: '#64748b', o: 0.3 }]),
    part('pump', 'Water pump', 'cooling', 'Belt or gear driven. Coolant dripping from the weep hole means the seal is going.',
      [{ k: 'cyl', rad: 0.09, h: 0.1, p: [-0.03, 0.45, 0], ax: 'x', c: '#0284c7' }],
      { k: 'spin', at: [-0.03, 0.45, 0], ax: 'x', speed: 10 }),
    part('thermostat', 'Thermostat', 'cooling', 'Opens at a set temperature (stamped on it). Never run without one: the engine runs cold, wears faster and may overheat as coolant bypasses the radiator.',
      [{ k: 'cyl', rad: 0.06, h: 0.12, p: [-0.15, 0.88, 0], c: '#0ea5e9' }]),
    part('top-hose', 'Top hose', 'cooling', 'Hot coolant from the thermostat to the radiator. A cold top hose on a hot engine means a stuck thermostat or no flow.',
      [{ k: 'tube', pts: [[-0.15, 0.93, 0], [0.3, 1.0, 0], [0.75, 0.95, 0]], rad: 0.04, c: COL.black }]),
    part('bottom-hose', 'Bottom hose', 'cooling', 'Cooled coolant back to the pump. A collapsing bottom hose at high speed restricts flow.',
      [{ k: 'tube', pts: [[0.75, 0.2, 0], [0.35, 0.2, 0], [0.0, 0.4, 0]], rad: 0.04, c: COL.black }]),
    part('radiator', 'Radiator core and tanks', 'cooling', 'Thin tubes and fins. Clean from the engine side outwards with low-pressure air or water; bent fins block air flow.',
      [{ k: 'box', s: [0.1, 0.85, 0.8], p: [0.8, 0.6, 0], c: '#0ea5e9', o: 0.85 }, { k: 'box', s: [0.14, 0.08, 0.82], p: [0.8, 1.06, 0], c: '#334155' }, { k: 'box', s: [0.14, 0.08, 0.82], p: [0.8, 0.14, 0], c: '#334155' }]),
    part('cap', 'Pressure cap', 'cooling', 'Holds the system under pressure so coolant boils at a higher temperature. Never open it hot. A weak cap causes boiling and coolant loss.',
      [{ k: 'cyl', rad: 0.05, h: 0.05, p: [0.8, 1.13, 0.25], c: '#a3a3a3' }]),
    part('expansion', 'Expansion tank and level sensor', 'cooling', 'Takes the expanded coolant when hot. Check the level cold. Bubbles in it with the engine running point to a head gasket leak.',
      [{ k: 'box', s: [0.25, 0.2, 0.15], p: [0.4, 1.3, 0.35], c: '#e2e8f0', o: 0.7 }]),
    part('fan', 'Fan, shroud and fan drive', 'cooling', 'The shroud makes the fan pull air through the whole core. Viscous or hydraulic fan drives turn the fan faster as the engine gets hotter.',
      [{ k: 'box', s: [0.02, 0.7, 0.08], p: [0.6, 0.6, 0], c: COL.black }, { k: 'box', s: [0.02, 0.08, 0.7], p: [0.6, 0.6, 0], c: COL.black }, { k: 'tor', R: 0.4, rad: 0.02, p: [0.65, 0.6, 0], ax: 'x', c: '#334155' }],
      { k: 'spin', at: [0.6, 0.6, 0], ax: 'x', speed: 14 }),
    part('oil-cooler', 'Engine oil cooler', 'lubrication', 'Coolant takes heat from the oil. Oil in the coolant, or coolant in the oil, means a failed cooler or head gasket.',
      [{ k: 'box', s: [0.35, 0.15, 0.05], p: [-0.6, 0.35, 0.26], c: '#78716c' }]),
    part('other-coolers', 'Hydraulic, transmission and charge-air coolers', 'cooling', 'Stacked in front of the radiator. Dirt packs between the cores: separate or blow through each one.',
      [{ k: 'box', s: [0.06, 0.4, 0.8], p: [0.95, 0.85, 0], c: '#f97316', o: 0.8 }, { k: 'box', s: [0.06, 0.4, 0.8], p: [0.95, 0.38, 0], c: '#a78bfa', o: 0.8 }]),
    part('sensor', 'Coolant temperature sensor', 'electrical', 'Tells the ECU and gauge the coolant temperature; the ECU derates the engine when it runs too hot.',
      [{ k: 'cyl', rad: 0.02, h: 0.08, p: [-0.25, 0.95, 0.06], c: COL.green }]),
    part('coolant', 'Coolant', 'cooling', 'Water and antifreeze (about 50/50) or ready-mixed coolant: it stops boiling, corrosion and scale. Plain water corrodes the engine.',
      [{ k: 'sph', rad: 0.05, p: [0.4, 1.3, 0.35], c: '#38bdf8' }]),
  ],
  flows: [
    { id: 'jacket', sys: 'cooling', label: 'Pump through the block and head to the thermostat', pts: [[-0.03, 0.45, 0], [-0.4, 0.4, -0.15], [-1.0, 0.5, -0.1], [-0.9, 0.75, 0.1], [-0.15, 0.85, 0]], c: '#ef4444', speed: 1 },
    { id: 'radiator', sys: 'cooling', label: 'Top hose, down through the radiator, bottom hose', pts: [[-0.15, 0.95, 0], [0.75, 0.98, 0.1], [0.8, 0.6, 0.2], [0.75, 0.2, 0.1], [0.0, 0.4, 0]], c: '#38bdf8', speed: 1 },
    { id: 'air', sys: 'air', label: 'Cooling air drawn through the coolers', pts: [[1.4, 0.6, 0.1], [0.95, 0.6, 0.1], [0.3, 0.6, 0.1], [-0.1, 0.7, 0.3]], c: '#f8fafc', speed: 2 },
  ],
};
