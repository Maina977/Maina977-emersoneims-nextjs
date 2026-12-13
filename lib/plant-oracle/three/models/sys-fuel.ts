/**
 * Diesel fuel system, common rail, from tank to injectors and back. Our own simplified layout.
 */
import type { Model3D, Shape } from '../types';
import { COL, part } from '../kit';

const INJ = [-0.45, -0.15, 0.15, 0.45];

export const sysFuel: Model3D = {
  id: 'sys-fuel',
  title: 'Fuel system (diesel, common rail)',
  kind: 'system',
  intro:
    'Fuel is drawn from the tank through the water separator by the feed pump, cleaned by the main filter and raised to rail pressure by the high-pressure pump. The rail holds it for all the injectors, which the ECU opens electrically. Fuel not used, and fuel from the injector leak-off, returns to the tank. Air, water and dirt are the enemies: a loose fitting on the suction side lets air in, water ruins the high-pressure parts, and dirt wears them. The animation shows low-pressure fuel (yellow), high-pressure fuel (bright yellow) and return fuel (amber).',
  cam: [3.2, 2.4, 3.4],
  parts: [
    part('tank', 'Fuel tank, breather and sender', 'fuel', 'Fill at the end of the shift to cut condensation; drain the water from the tank sump. Keep the breather clean.',
      [{ k: 'box', s: [0.8, 0.5, 0.6], p: [-1.5, 0.3, 0], c: '#ca8a04', o: 0.7 }, { k: 'cyl', rad: 0.05, h: 0.1, p: [-1.3, 0.6, 0.2], c: COL.black }]),
    part('separator', 'Water separator (pre-filter) with drain and sensor', 'fuel', 'Catches water and large dirt. Drain it daily; the water-in-fuel sensor lights a lamp when it is full.',
      [{ k: 'cyl', rad: 0.07, h: 0.25, p: [-0.85, 0.35, 0.3], c: '#eab308' }, { k: 'cyl', rad: 0.072, h: 0.06, p: [-0.85, 0.2, 0.3], c: COL.glass }]),
    part('primer', 'Hand primer', 'fuel', 'Pumps fuel through the filters to push the air out after a filter change or running dry. Pump until firm, then crank.',
      [{ k: 'cyl', rad: 0.035, h: 0.1, p: [-0.6, 0.55, 0.3], c: COL.black }]),
    part('feed-pump', 'Feed (lift) pump', 'fuel', 'Gear pump or electric pump that supplies the high-pressure pump. Low feed pressure gives power loss under load.',
      [{ k: 'cyl', rad: 0.06, h: 0.15, p: [-0.4, 0.35, 0.3], ax: 'x', c: '#a16207' }],
      { k: 'spin', at: [-0.4, 0.35, 0.3], ax: 'x', speed: 8 }),
    part('main-filter', 'Main (fine) fuel filter', 'fuel', 'Protects the pump and injectors from particles smaller than you can see. Fill new filters with clean fuel from the clean side only, or prime them.',
      [{ k: 'cyl', rad: 0.07, h: 0.25, p: [-0.15, 0.55, 0.3], c: '#facc15' }]),
    part('hp-pump', 'High-pressure pump and metering valve', 'fuel', 'Raises the fuel to rail pressure; the metering valve, worked by the ECU, sets how much it pumps.',
      [{ k: 'cyl', rad: 0.09, h: 0.25, p: [0.2, 0.35, 0], ax: 'x', c: '#a16207' }],
      { k: 'spin', at: [0.2, 0.35, 0], ax: 'x', speed: 8 }),
    part('rail', 'Common rail, pressure sensor and pressure limiter', 'fuel', 'Holds fuel at injection pressure. The sensor reports the pressure to the ECU; the limiter opens if it goes too high.',
      [{ k: 'rod', a: [-0.6, 0.9, 0], b: [0.65, 0.9, 0], rad: 0.035, c: '#fde047' }, { k: 'cyl', rad: 0.02, h: 0.08, p: [0.7, 0.9, 0], ax: 'x', c: COL.green }, { k: 'cyl', rad: 0.02, h: 0.08, p: [-0.65, 0.9, 0], ax: 'x', c: COL.red }]),
    part('hp-lines', 'High-pressure lines', 'fuel', 'Steel pipes from the pump to the rail and from the rail to each injector. Never loosen them with the engine running: a fine jet can pierce skin.',
      [{ k: 'tube', pts: [[0.3, 0.4, 0], [0.5, 0.65, 0], [0.55, 0.88, 0]], rad: 0.012, c: '#d4d4d8' }, ...INJ.map((x): Shape => ({ k: 'rod', a: [x, 0.88, 0], b: [x, 0.78, -0.12], rad: 0.01, c: '#d4d4d8' }))]),
    part('injectors', 'Injectors', 'fuel', 'Open several times per combustion cycle on the ECU signal. Leak-off tests and balance rates from the diagnostic tool find a bad one.',
      INJ.map((x): Shape => ({ k: 'rod', a: [x, 0.78, -0.12], b: [x, 0.55, -0.12], rad: 0.025, c: '#facc15' })),
      { k: 'slide', dir: [0, 1, 0], amp: 0.006, speed: 20 }),
    part('cylinders', 'Cylinders (see-through head)', 'engine', 'Where the fuel burns. Each injector sprays into its own cylinder.',
      [{ k: 'box', s: [1.3, 0.3, 0.4], p: [0, 0.42, -0.12], c: '#64748b', o: 0.25 }]),
    part('return', 'Return and leak-off lines', 'fuel', 'Carry unused fuel back to the tank, often through a cooler. A high leak-off from one injector means it is worn.',
      [{ k: 'tube', pts: [[-0.45, 0.62, -0.2], [0.45, 0.62, -0.2], [0.8, 0.5, -0.35], [-0.6, 0.15, -0.4], [-1.3, 0.55, -0.2]], rad: 0.012, c: '#78716c' }]),
    part('ecu', 'ECU', 'electrical', 'Sets rail pressure and the timing and amount of each injection from the throttle, speed, boost and temperature sensors.',
      [{ k: 'box', s: [0.35, 0.25, 0.08], p: [0.6, 1.25, 0.3], c: '#111827' }]),
  ],
  flows: [
    { id: 'lp', sys: 'fuel', label: 'Low pressure: tank, separator, feed pump, filter', pts: [[-1.5, 0.15, 0.2], [-0.95, 0.15, 0.3], [-0.85, 0.48, 0.3], [-0.4, 0.42, 0.35], [-0.15, 0.7, 0.3], [0.15, 0.45, 0.1]], c: '#facc15', speed: 0.9 },
    { id: 'hp', sys: 'fuel', label: 'High pressure: pump to rail to injectors', pts: [[0.3, 0.4, 0], [0.5, 0.65, 0], [0.55, 0.9, 0], [-0.6, 0.9, 0]], c: '#fef08a', speed: 1.8 },
    { id: 'ret', sys: 'fuel', label: 'Return to tank', pts: [[0.45, 0.62, -0.2], [0.8, 0.5, -0.35], [-0.6, 0.15, -0.4], [-1.3, 0.55, -0.2]], c: '#f59e0b', speed: 0.9 },
    { id: 'signal', sys: 'electrical', label: 'ECU signals to the injectors and metering valve', pts: [[0.6, 1.15, 0.3], [0.2, 1.05, 0.0], [-0.45, 0.85, -0.12]], speed: 1.8 },
  ],
};
