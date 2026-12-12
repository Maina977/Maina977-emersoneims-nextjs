/**
 * Machine electrical system laid out as a wiring layout: battery, isolator, starter, alternator,
 * key switch, fuses and relays, ECU, sensors, CAN bus, dash and lights. Our own simplified layout.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part } from '../kit';

const sensor = (p: V3): Shape => ({ k: 'cyl', rad: 0.035, h: 0.12, p, c: COL.green });

export const sysElectrical: Model3D = {
  id: 'sys-electrical',
  title: 'Electrical system: starting, charging, controls and CAN bus',
  kind: 'system',
  intro:
    'The battery supplies the starter through the isolator and the starter solenoid; once running, the alternator charges the battery and powers everything. The key switch powers the ECU and relays through the fuse box. Sensors send signals to the ECU, which runs the engine and machine and talks to the dash and other controllers over the two-wire CAN bus. Most electrical faults are a bad earth, a loose or corroded connector, or a blown fuse. The animation shows starting current (red), charging current (green), sensor signals and CAN traffic.',
  cam: [3.4, 2.8, 3.8],
  parts: [
    part('battery', 'Battery (12 V or two in series for 24 V)', 'electrical', 'A charged 12 V battery reads about 12.6 V at rest; below about 12.2 V it is half flat. Load-test it before blaming the starter.',
      [{ k: 'box', s: [0.5, 0.35, 0.3], p: [-1.4, 0.2, 0], c: COL.black }, { k: 'cyl', rad: 0.04, h: 0.06, p: [-1.55, 0.4, 0], c: COL.red }, { k: 'cyl', rad: 0.04, h: 0.06, p: [-1.25, 0.4, 0], c: '#1f2937' }]),
    part('isolator', 'Battery isolator switch', 'electrical', 'Cuts the battery from the machine. Turn it off before welding, before working on wiring and for long parking; wait for the ECU to power down first.',
      [{ k: 'cyl', rad: 0.07, h: 0.08, p: [-0.9, 0.5, 0.2], ax: 'x', c: COL.red }]),
    part('earth', 'Earth (ground) straps', 'electrical', 'Battery negative to frame and engine block. A corroded or loose earth gives slow cranking, flickering lights and false fault codes.',
      [{ k: 'tube', pts: [[-1.25, 0.43, 0], [-1.0, 0.2, -0.3], [-0.6, 0.05, -0.4]], rad: 0.02, c: '#1f2937' }]),
    part('starter', 'Starter motor and solenoid', 'electrical', 'The solenoid closes the heavy contacts and pushes the pinion into the flywheel ring gear. A click with no crank is usually low voltage at the solenoid.',
      [{ k: 'cyl', rad: 0.11, h: 0.4, p: [-0.3, 0.25, 0.3], ax: 'x', c: '#1d4ed8' }, { k: 'cyl', rad: 0.06, h: 0.25, p: [-0.3, 0.4, 0.3], ax: 'x', c: '#94a3b8' }]),
    part('flywheel', 'Flywheel ring gear', 'engine', 'The starter pinion turns it to crank the engine.',
      [{ k: 'cyl', rad: 0.3, h: 0.05, p: [0.05, 0.4, 0.3], ax: 'x', c: '#9ca3af' }],
      { k: 'spin', at: [0.05, 0.4, 0.3], ax: 'x', speed: 6 }),
    part('alternator', 'Alternator and regulator', 'electrical', 'Charges at about 13.8 to 14.4 V (12 V systems) or 27.6 to 28.8 V (24 V). Check the belt and the output at the battery with the engine running.',
      [{ k: 'cyl', rad: 0.11, h: 0.18, p: [0.0, 0.9, -0.4], ax: 'x', c: '#9ca3af' }],
      { k: 'spin', at: [0.0, 0.9, -0.4], ax: 'x', speed: 10 }),
    part('fuses', 'Fuse and relay box', 'electrical', 'Fuses protect each circuit; relays let small switch currents control large loads. Replace a fuse with the same rating only, and find why it blew.',
      [{ k: 'box', s: [0.35, 0.25, 0.1], p: [-0.5, 1.2, 0.4], c: '#334155' }, ...[-0.62, -0.54, -0.46, -0.38].map((x): Shape => ({ k: 'box', s: [0.05, 0.08, 0.03], p: [x, 1.2, 0.46], c: COL.yellow }))]),
    part('key', 'Key switch', 'electrical', 'Off, on (powers the ECU and gauges) and start. Wait for the warning lamps to finish their check before cranking.',
      [{ k: 'cyl', rad: 0.06, h: 0.05, p: [0.4, 1.5, 0.5], ax: 'z', c: '#a3a3a3' }]),
    part('ecu', 'Engine and machine controllers (ECU)', 'electrical', 'Read the sensors, run the engine and functions, and store fault codes. Before replacing a controller, check its power, earth and connectors.',
      [{ k: 'box', s: [0.4, 0.3, 0.08], p: [0.6, 0.9, 0.0], c: '#111827' }, { k: 'box', s: [0.35, 0.25, 0.08], p: [1.1, 0.9, 0.0], c: '#1f2937' }]),
    part('can', 'CAN bus (twisted pair) and terminating resistors', 'electrical', 'Two wires, CAN high and low, carry data between controllers. With power off, about 60 ohms between them means both terminating resistors are in place.',
      [{ k: 'tube', pts: [[0.6, 0.75, 0.05], [0.9, 0.7, 0.1], [1.1, 0.75, 0.05], [1.4, 1.1, 0.3], [1.0, 1.45, 0.5]], rad: 0.012, c: COL.yellow }, { k: 'tube', pts: [[0.6, 0.73, -0.05], [0.9, 0.68, 0.0], [1.1, 0.73, -0.05], [1.42, 1.08, 0.25], [1.0, 1.43, 0.45]], rad: 0.012, c: COL.green }]),
    part('sensors', 'Sensors (pressure, temperature, speed, position)', 'electrical', 'Most have three wires: 5 V supply, signal and earth. Check the supply and the signal voltage at the plug before condemning the sensor.',
      [sensor([0.3, 0.2, -0.5]), sensor([0.6, 0.2, -0.5]), sensor([0.9, 0.2, -0.5]), sensor([1.2, 0.2, -0.5])]),
    part('harness', 'Wiring harness and connectors', 'electrical', 'Chafed harnesses short to the frame; green corrosion in a plug causes intermittent faults. Seal plugs with the right grease and clip harnesses away from heat and edges.',
      [{ k: 'tube', pts: [[0.3, 0.28, -0.5], [0.6, 0.4, -0.35], [0.9, 0.4, -0.35], [1.2, 0.28, -0.5]], rad: 0.03, c: '#27272a' }, { k: 'tube', pts: [[0.75, 0.4, -0.35], [0.7, 0.75, -0.05]], rad: 0.03, c: '#27272a' }]),
    part('dash', 'Dash, gauges and warning lamps', 'operator', 'Shows the warnings and the active fault codes. Red lamps mean stop now; amber means attend soon.',
      [{ k: 'box', s: [0.5, 0.3, 0.06], p: [1.0, 1.5, 0.5], c: '#0f172a' }, { k: 'cyl', rad: 0.03, h: 0.02, p: [0.85, 1.55, 0.54], ax: 'z', c: COL.red }, { k: 'cyl', rad: 0.03, h: 0.02, p: [0.95, 1.55, 0.54], ax: 'z', c: COL.yellow }]),
    part('lights', 'Lights, horn and alarms', 'electrical', 'Work lights, beacon, horn and reversing alarm. Many machines will not move if a safety circuit (seat switch, door, lever lock) is open.',
      [{ k: 'box', s: [0.12, 0.12, 0.08], p: [1.6, 1.0, -0.2], c: COL.yellow }, { k: 'cyl', rad: 0.06, h: 0.1, p: [1.6, 1.25, 0.2], c: '#f97316' }]),
  ],
  flows: [
    { id: 'start', sys: 'electrical', label: 'Starting current: battery, isolator, solenoid, starter', pts: [[-1.55, 0.45, 0], [-1.2, 0.55, 0.15], [-0.9, 0.5, 0.2], [-0.5, 0.45, 0.3], [-0.3, 0.42, 0.3]], c: '#ef4444', speed: 1.6 },
    { id: 'charge', sys: 'electrical', label: 'Charging current: alternator to battery', pts: [[0.0, 0.9, -0.3], [-0.6, 0.7, -0.2], [-1.2, 0.6, -0.1], [-1.55, 0.45, 0]], c: '#22c55e', speed: 1.4 },
    { id: 'key', sys: 'electrical', label: 'Key switch through fuses to the ECU', pts: [[0.4, 1.5, 0.45], [-0.3, 1.25, 0.4], [-0.5, 1.15, 0.35], [0.5, 1.0, 0.05]], c: '#facc15', speed: 1.5 },
    { id: 'signals', sys: 'electrical', label: 'Sensor signals to the ECU', pts: [[0.3, 0.26, -0.5], [0.75, 0.42, -0.35], [0.7, 0.75, -0.05]], c: '#a3e635', speed: 1.6 },
    { id: 'can', sys: 'electrical', label: 'CAN messages between controllers and the dash', pts: [[0.6, 0.75, 0.05], [1.1, 0.75, 0.05], [1.4, 1.1, 0.3], [1.0, 1.45, 0.5]], c: '#fde047', speed: 2 },
  ],
};
