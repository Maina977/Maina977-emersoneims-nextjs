/**
 * Air intake, turbocharging and exhaust with after-treatment (EGR, DOC, DPF, SCR).
 * Our own simplified layout.
 */
import type { Model3D } from '../types';
import { COL, part } from '../kit';

export const sysAir: Model3D = {
  id: 'sys-air',
  title: 'Air intake, turbocharger and exhaust after-treatment',
  kind: 'system',
  intro:
    'Air passes the pre-cleaner and the air cleaner, is compressed by the turbocharger, cooled in the charge-air cooler and enters the cylinders. Exhaust spins the turbine and then, on current engines, passes the oxidation catalyst (DOC), the particulate filter (DPF), which traps soot and burns it off during regeneration, and the SCR catalyst, where diesel exhaust fluid (DEF, a urea solution) dosing turns NOx into nitrogen and water. Some engines also return cooled exhaust to the intake (EGR). Machines in Kenya may have none, some or all of these. The animation shows clean air (white), charge air (light blue) and exhaust (grey).',
  cam: [3.8, 2.8, 4.0],
  parts: [
    part('precleaner', 'Pre-cleaner', 'air', 'Spins out heavy dust before the filter. Empty the bowl before it reaches the line.',
      [{ k: 'cyl', rad: 0.12, h: 0.2, p: [-1.8, 1.3, 0], c: '#a3a3a3' }]),
    part('air-cleaner', 'Air cleaner (primary and safety elements)', 'air', 'Change the primary on the restriction indicator, not by guesswork; never tap an element clean on a wheel. The safety element is changed, never cleaned.',
      [{ k: 'cyl', rad: 0.16, h: 0.6, p: [-1.8, 0.9, 0], ax: 'x', c: COL.black }]),
    part('indicator', 'Restriction indicator', 'air', 'Shows red (or lights a lamp) when the element is blocked.',
      [{ k: 'cyl', rad: 0.03, h: 0.08, p: [-1.5, 1.08, 0.1], c: COL.red }]),
    part('turbo', 'Turbocharger (compressor and turbine)', 'air', 'One shaft, turbine on the exhaust side, compressor on the air side. Shaft play, oil in the intake or blue smoke point to turbo bearing wear, usually caused by dirty oil or no cool-down.',
      [{ k: 'cyl', rad: 0.13, h: 0.12, p: [-0.9, 0.95, 0.2], ax: 'z', c: '#d6d3d1' }, { k: 'cyl', rad: 0.13, h: 0.12, p: [-0.9, 0.95, -0.05], ax: 'z', c: '#a8a29e' }],
      { k: 'spin', at: [-0.9, 0.95, 0.07], ax: 'z', speed: 30 }),
    part('wastegate', 'Wastegate or variable vanes', 'air', 'Limits boost by letting exhaust bypass the turbine (or by changing the vane angle). A stuck one gives low power or overboost codes.',
      [{ k: 'cyl', rad: 0.04, h: 0.12, p: [-0.75, 0.75, -0.05], c: '#78716c' }]),
    part('cac', 'Charge-air cooler (intercooler)', 'cooling', 'Cools the compressed air so more fits in the cylinders. A split hose or leaking core gives low boost and black smoke.',
      [{ k: 'box', s: [0.08, 0.6, 0.7], p: [0.0, 1.55, 0.3], c: '#7dd3fc' }]),
    part('intake', 'Intake manifold and boost sensor', 'air', 'Delivers the charge air to each cylinder. The boost and temperature sensor here is the first thing to check for low-power complaints.',
      [{ k: 'box', s: [0.8, 0.1, 0.12], p: [0.3, 0.95, 0.25], c: '#9ca3af' }, { k: 'cyl', rad: 0.02, h: 0.08, p: [0.55, 1.04, 0.25], c: COL.green }]),
    part('engine', 'Cylinders (see-through)', 'engine', 'Air and fuel burn here; the pressure pushes the pistons down and turns the crank.',
      [{ k: 'box', s: [0.9, 0.5, 0.45], p: [0.3, 0.6, 0], c: '#64748b', o: 0.3 }]),
    part('exhaust-manifold', 'Exhaust manifold', 'air', 'Collects exhaust from the cylinders and leads it to the turbo. A cracked manifold ticks and loses boost.',
      [{ k: 'box', s: [0.8, 0.1, 0.12], p: [0.3, 0.75, -0.3], c: '#78716c' }]),
    part('egr', 'EGR valve and cooler (if fitted)', 'air', 'Returns a measured amount of cooled exhaust to the intake to cut NOx. Sooted EGR valves stick and cause smoke and low power.',
      [{ k: 'rod', a: [0.75, 0.75, -0.3], b: [0.75, 0.95, 0.25], rad: 0.03, c: '#57534e' }, { k: 'cyl', rad: 0.05, h: 0.1, p: [0.75, 1.0, 0.0], c: COL.darkSteel }]),
    part('doc', 'Diesel oxidation catalyst (DOC)', 'air', 'Burns hydrocarbons and CO and makes the heat that helps the DPF regenerate.',
      [{ k: 'cyl', rad: 0.16, h: 0.4, p: [0.9, 0.5, -0.7], ax: 'x', c: '#d4d4d8' }]),
    part('dpf', 'Diesel particulate filter (DPF)', 'air', 'Traps soot; it is burnt off in regeneration. Let parked regenerations finish. Repeated blocking points to an engine fault (injector, turbo, EGR), not the DPF.',
      [{ k: 'cyl', rad: 0.18, h: 0.55, p: [1.4, 0.5, -0.7], ax: 'x', c: '#a1a1aa' }, { k: 'cyl', rad: 0.02, h: 0.08, p: [1.4, 0.7, -0.7], c: COL.green }]),
    part('def', 'Diesel exhaust fluid (DEF) tank, pump and dosing injector', 'air', 'Use only clean DEF; it freezes at about −11 °C and spoils in heat and sunlight. Running dry or with bad fluid derates the engine.',
      [{ k: 'box', s: [0.35, 0.35, 0.3], p: [1.4, 0.2, -0.15], c: '#2563eb' }, { k: 'tube', pts: [[1.4, 0.38, -0.15], [1.65, 0.5, -0.4], [1.75, 0.6, -0.65]], rad: 0.012, c: '#60a5fa' }]),
    part('scr', 'SCR catalyst and NOx sensors', 'air', 'Turns NOx into nitrogen and water using the DEF. The NOx sensors before and after it check that it works.',
      [{ k: 'cyl', rad: 0.17, h: 0.5, p: [2.05, 0.5, -0.7], ax: 'x', c: '#e5e7eb' }]),
    part('stack', 'Silencer and stack', 'air', 'Final silencing. Check for cracks and a working rain cap.',
      [{ k: 'rod', a: [2.35, 0.5, -0.7], b: [2.45, 1.6, -0.7], rad: 0.06, c: '#57534e' }]),
  ],
  flows: [
    { id: 'clean', sys: 'air', label: 'Clean air: pre-cleaner, air cleaner, compressor', pts: [[-1.8, 1.45, 0], [-1.8, 1.1, 0], [-1.6, 0.9, 0], [-1.2, 0.95, 0.25], [-0.9, 0.95, 0.27]], c: '#f8fafc', speed: 1.2 },
    { id: 'charge', sys: 'air', label: 'Charge air: compressor, charge-air cooler, intake manifold', pts: [[-0.9, 1.05, 0.3], [-0.5, 1.6, 0.3], [0.0, 1.85, 0.3], [0.05, 1.25, 0.3], [0.3, 1.0, 0.25], [0.7, 0.95, 0.25]], c: '#bae6fd', speed: 1.4 },
    { id: 'exhaust', sys: 'air', label: 'Exhaust: manifold, turbine, DOC, DPF, SCR, stack', pts: [[0.7, 0.75, -0.3], [-0.1, 0.75, -0.3], [-0.9, 0.9, -0.1], [-0.6, 0.5, -0.6], [0.7, 0.5, -0.7], [2.3, 0.5, -0.7], [2.45, 1.65, -0.7]], c: '#a8a29e', speed: 1.5 },
    { id: 'egr', sys: 'air', label: 'EGR flow back to the intake', pts: [[0.75, 0.78, -0.25], [0.75, 0.9, 0.0], [0.7, 0.97, 0.22]], c: '#78716c', speed: 1 },
  ],
};
