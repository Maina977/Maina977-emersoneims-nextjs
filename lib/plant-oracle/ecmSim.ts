/**
 * ECM fault simulator (owner brief 19 Dec 2026): a training simulator of a diesel engine controller (ECM)
 * on a machine. SIMULATE ONLY (owner decision 19 Dec): nothing here talks to a real machine. The real reader
 * is components/diagnostics/MachineDiagnosticReader.
 *
 * What it models, in one pure module so every behaviour is tested:
 *  - an engine (speed, load, warm-up) and its sensors, each with its real circuit type: 3-wire 5 V ratiometric
 *    pressure sensors, 2-wire NTC temperature sensors on a pull-up, magnetic speed pick-ups, solenoid injectors,
 *    the shared 5 V sensor supply, battery and charging, the CAN bus;
 *  - faults injected into those circuits or into the machine itself (a blocked filter, a worn pump);
 *  - the ECM's own diagnosis: signal voltage out of the electrical window gives FMI 3 / FMI 4, a genuine
 *    reading out of the operating window gives FMI 0 / 1 / 15 to 18, actuator current faults FMI 5 / 6,
 *    speed-signal faults FMI 2 / 8, data link FMI 9; lamps, derate and shutdown follow;
 *  - the fault memory: active codes, previously active (stored) codes, occurrence counts, and the two clear
 *    commands a service tool sends (clear active codes, clear stored codes), with the real rule that an
 *    active code returns at once if the fault is still there;
 *  - a multimeter on the circuit: DC volts, AC volts, ohms and frequency between any two points, with the
 *    key on or off and the connector plugged or unplugged.
 *
 * Every SPN/FMI the simulator can raise is one that appears in the engine makers' lists we hold
 * (lib/plant-oracle/data/engine-codes.json); the regression test enforces it.
 *
 * Thresholds, sensor curves, resistances and times are ILLUSTRATIVE TRAINING VALUES, labelled as such on the
 * page. Each engine's real values are in its own manual. Time runs faster than real time (warm-up, soot).
 */

export type Circuit = 'ratiometric' | 'ntc' | 'magnetic' | 'solenoid' | 'supply' | 'battery' | 'can';
export type SystemId = 'lubrication' | 'cooling' | 'fuel' | 'air' | 'speed' | 'electrical' | 'aftertreatment' | 'network' | 'operator' | 'hydraulics' | 'transmission' | 'machine';
export type KeyState = 'off' | 'on' | 'running';
export type Lamp = 'amber' | 'red' | 'mil' | 'protect';

export interface SimSensor {
  id: string;
  spn: number;
  name: string;
  unit: string;
  circuit: Circuit;
  system: SystemId;
  /** Gauge range. */
  min: number;
  max: number;
  /** Ratiometric: physical value at 0.5 V and at 4.5 V. */
  span?: [number, number];
}

/** The simulated engine's sensors and actuators. */
export const SENSORS: readonly SimSensor[] = [
  { id: 'oil-p', spn: 100, name: 'Engine oil pressure', unit: 'kPa', circuit: 'ratiometric', system: 'lubrication', min: 0, max: 800, span: [0, 1000] },
  { id: 'cool-t', spn: 110, name: 'Engine coolant temperature', unit: '°C', circuit: 'ntc', system: 'cooling', min: 0, max: 130 },
  { id: 'boost-p', spn: 102, name: 'Intake manifold (boost) pressure', unit: 'kPa', circuit: 'ratiometric', system: 'air', min: 0, max: 300, span: [0, 400] },
  { id: 'intake-t', spn: 105, name: 'Intake manifold temperature', unit: '°C', circuit: 'ntc', system: 'air', min: 0, max: 130 },
  { id: 'rail-p', spn: 157, name: 'Common-rail fuel pressure', unit: 'MPa', circuit: 'ratiometric', system: 'fuel', min: 0, max: 200, span: [0, 200] },
  { id: 'fuel-p', spn: 94, name: 'Fuel delivery (low) pressure', unit: 'kPa', circuit: 'ratiometric', system: 'fuel', min: 0, max: 800, span: [0, 1000] },
  { id: 'fuel-t', spn: 174, name: 'Fuel temperature', unit: '°C', circuit: 'ntc', system: 'fuel', min: 0, max: 130 },
  { id: 'wif', spn: 97, name: 'Water-in-fuel sensor', unit: '', circuit: 'ratiometric', system: 'fuel', min: 0, max: 1, span: [0, 1] },
  { id: 'pedal', spn: 91, name: 'Throttle (accelerator) position', unit: '%', circuit: 'ratiometric', system: 'operator', min: 0, max: 100, span: [0, 100] },
  { id: 'dpf-dp', spn: 3251, name: 'DPF differential pressure', unit: 'kPa', circuit: 'ratiometric', system: 'aftertreatment', min: 0, max: 40, span: [0, 50] },
  { id: 'def-p', spn: 4334, name: 'DEF dosing pressure', unit: 'kPa', circuit: 'ratiometric', system: 'aftertreatment', min: 0, max: 1000, span: [0, 1000] },
  { id: 'crank', spn: 190, name: 'Crankshaft speed sensor (engine speed)', unit: 'rpm', circuit: 'magnetic', system: 'speed', min: 0, max: 2600 },
  { id: 'cam', spn: 723, name: 'Camshaft speed sensor (backup speed)', unit: 'rpm', circuit: 'magnetic', system: 'speed', min: 0, max: 2600 },
  { id: 'inj1', spn: 651, name: 'Injector, cylinder 1', unit: '', circuit: 'solenoid', system: 'fuel', min: 0, max: 1 },
  { id: 'supply5', spn: 3509, name: '5 V sensor supply 1', unit: 'V', circuit: 'supply', system: 'electrical', min: 0, max: 6 },
  { id: 'batt', spn: 168, name: 'Battery voltage', unit: 'V', circuit: 'battery', system: 'electrical', min: 16, max: 32 },
  { id: 'can', spn: 639, name: 'J1939 data link (CAN bus)', unit: '', circuit: 'can', system: 'network', min: 0, max: 1 },
];

/** Sensors fed from the shared 5 V supply 1 (a short on one pulls them all down). */
export const ON_SUPPLY_1 = ['oil-p', 'boost-p', 'rail-p', 'fuel-p', 'pedal'] as const;

export const SENSOR_BY_ID: Record<string, SimSensor> = Object.fromEntries(SENSORS.map((s) => [s.id, s]));

export type FaultKind =
  | 'open-signal' | 'short-ground' | 'short-supply' | 'open-supply' | 'open-return' | 'sensor-stuck-high'
  | 'intermittent' | 'open-coil' | 'short-coil' | 'air-gap' | 'supply-short' | 'can-short'
  | 'real-low' | 'real-high' | 'soot' | 'water' | 'alternator' | 'def-filter';

export interface SimFault {
  id: string;
  title: string;
  sensor: string;
  kind: FaultKind;
  /** What the technician does to repair it in the simulator. */
  repair: string;
  /** The codes the simulated ECM raises for it (checked by test against the simulation and the held lists). */
  expect: { spn: number; fmi: number }[];
  /** Words a technician might type for this fault. */
  words: string[];
}

export const FAULTS: readonly SimFault[] = [
  { id: 'oil-real-low', title: 'Low oil pressure: worn oil pump / low oil level', sensor: 'oil-p', kind: 'real-low', repair: 'Top up the oil to the mark and repair the pump', expect: [{ spn: 100, fmi: 18 }, { spn: 100, fmi: 1 }], words: ['oil pressure', 'low oil', 'oil pump', 'bearing'] },
  { id: 'oil-open-signal', title: 'Oil pressure sensor: signal wire broken', sensor: 'oil-p', kind: 'open-signal', repair: 'Repair the broken signal wire', expect: [{ spn: 100, fmi: 4 }], words: ['oil pressure sensor', 'oil sensor wire', 'oil pressure gauge zero'] },
  { id: 'oil-short-supply', title: 'Oil pressure sensor: signal shorted to the 5 V supply', sensor: 'oil-p', kind: 'short-supply', repair: 'Separate and insulate the chafed wires', expect: [{ spn: 100, fmi: 3 }], words: ['oil pressure sensor', 'oil gauge maximum'] },
  { id: 'oil-open-return', title: 'Oil pressure sensor: return (ground) wire open', sensor: 'oil-p', kind: 'open-return', repair: 'Repair the open return wire', expect: [{ spn: 100, fmi: 3 }], words: ['sensor ground', 'return wire'] },
  { id: 'cool-real-high', title: 'Overheating: blocked radiator / slack fan belt', sensor: 'cool-t', kind: 'real-high', repair: 'Clean the radiator and tension the fan belt', expect: [{ spn: 110, fmi: 16 }, { spn: 110, fmi: 0 }], words: ['overheat', 'overheating', 'hot', 'coolant temperature high', 'radiator', 'fan belt', 'thermostat'] },
  { id: 'cool-open', title: 'Coolant temperature sensor: connector unplugged / wire open', sensor: 'cool-t', kind: 'open-signal', repair: 'Reconnect and lock the connector', expect: [{ spn: 110, fmi: 3 }], words: ['coolant sensor', 'temperature sensor', 'temperature gauge'] },
  { id: 'cool-short', title: 'Coolant temperature sensor: signal shorted to ground', sensor: 'cool-t', kind: 'short-ground', repair: 'Repair the chafed signal wire', expect: [{ spn: 110, fmi: 4 }], words: ['coolant sensor', 'temperature sensor short'] },
  { id: 'boost-leak', title: 'Low boost: split charge-air hose', sensor: 'boost-p', kind: 'real-low', repair: 'Replace the split hose and tighten the clamps', expect: [{ spn: 102, fmi: 18 }], words: ['boost', 'turbo', 'charge air', 'black smoke', 'low power', 'intercooler hose'] },
  { id: 'fuel-filter', title: 'Blocked fuel filter: low fuel delivery and rail pressure', sensor: 'fuel-p', kind: 'real-low', repair: 'Change the fuel filters and bleed the system', expect: [{ spn: 94, fmi: 18 }, { spn: 157, fmi: 18 }], words: ['fuel filter', 'fuel pressure', 'rail pressure', 'loses power', 'stalls', 'hard start'] },
  { id: 'rail-short', title: 'Rail pressure sensor: signal shorted to ground', sensor: 'rail-p', kind: 'short-ground', repair: 'Repair the chafed signal wire', expect: [{ spn: 157, fmi: 4 }], words: ['rail pressure sensor', 'common rail'] },
  { id: 'rail-stuck', title: 'Rail pressure sensor failed internally (output stuck high)', sensor: 'rail-p', kind: 'sensor-stuck-high', repair: 'Replace the rail pressure sensor', expect: [{ spn: 157, fmi: 3 }], words: ['rail pressure sensor', 'bad sensor'] },
  { id: 'boost-intermittent', title: 'Boost sensor: loose connector pin (intermittent)', sensor: 'boost-p', kind: 'intermittent', repair: 'Re-pin and lock the connector', expect: [{ spn: 102, fmi: 2 }], words: ['intermittent', 'erratic', 'comes and goes', 'loose connector'] },
  { id: 'wif', title: 'Water in the fuel separator bowl', sensor: 'wif', kind: 'water', repair: 'Drain the water separator', expect: [{ spn: 97, fmi: 16 }], words: ['water in fuel', 'water separator', 'wif'] },
  { id: 'pedal-open', title: 'Throttle sensor: signal shorted to ground', sensor: 'pedal', kind: 'short-ground', repair: 'Repair the throttle harness', expect: [{ spn: 91, fmi: 4 }], words: ['throttle', 'accelerator', 'pedal', 'stuck at idle', 'no throttle', 'rpm will not rise'] },
  { id: 'dpf-soot', title: 'DPF loaded with soot (regeneration needed)', sensor: 'dpf-dp', kind: 'soot', repair: 'Run a parked regeneration', expect: [{ spn: 3251, fmi: 16 }, { spn: 3251, fmi: 0 }], words: ['dpf', 'soot', 'regeneration', 'regen', 'particulate filter'] },
  { id: 'def-filter', title: 'DEF (diesel exhaust fluid) pump filter blocked: low dosing pressure', sensor: 'def-p', kind: 'def-filter', repair: 'Replace the DEF pump filter', expect: [{ spn: 4334, fmi: 18 }, { spn: 5246, fmi: 15 }, { spn: 5246, fmi: 16 }], words: ['def', 'scr', 'urea', 'dosing', 'inducement', 'derate', 'emissions'] },
  { id: 'crank-gap', title: 'Crank speed sensor: air gap too large / metal on the tip', sensor: 'crank', kind: 'air-gap', repair: 'Clean the sensor tip and set the air gap', expect: [{ spn: 190, fmi: 2 }], words: ['crank sensor', 'speed sensor', 'misfire', 'cuts out', 'rpm jumps'] },
  { id: 'crank-open', title: 'Crank speed sensor: coil open (no signal)', sensor: 'crank', kind: 'open-coil', repair: 'Replace the crank speed sensor', expect: [{ spn: 190, fmi: 8 }], words: ['crank sensor', 'no rpm', 'long crank', 'hard start'] },
  { id: 'cam-open', title: 'Cam speed sensor: coil open (no signal)', sensor: 'cam', kind: 'open-coil', repair: 'Replace the cam speed sensor', expect: [{ spn: 723, fmi: 8 }], words: ['cam sensor', 'camshaft sensor'] },
  { id: 'inj1-open', title: 'Injector 1: coil or wire open', sensor: 'inj1', kind: 'open-coil', repair: 'Repair the injector wire / replace the injector', expect: [{ spn: 651, fmi: 5 }], words: ['injector', 'misfire', 'rough running', 'cylinder 1'] },
  { id: 'inj1-short', title: 'Injector 1: coil shorted', sensor: 'inj1', kind: 'short-coil', repair: 'Replace the injector', expect: [{ spn: 651, fmi: 6 }], words: ['injector short', 'injector'] },
  { id: 'supply-short', title: '5 V sensor supply shorted to ground (chafed harness)', sensor: 'supply5', kind: 'supply-short', repair: 'Repair the chafed supply wire', expect: [{ spn: 3509, fmi: 4 }, { spn: 100, fmi: 4 }, { spn: 157, fmi: 4 }], words: ['many codes', 'several sensors', 'sensor supply', '5v', 'reference voltage', 'all sensors'] },
  { id: 'alternator', title: 'Alternator not charging (broken belt or failed regulator)', sensor: 'batt', kind: 'alternator', repair: 'Replace the belt / repair the alternator', expect: [{ spn: 168, fmi: 18 }], words: ['battery', 'alternator', 'charging', 'low voltage', 'flat battery'] },
  { id: 'can-short', title: 'CAN-High shorted to CAN-Low (display loses the engine)', sensor: 'can', kind: 'can-short', repair: 'Repair the shorted CAN pair', expect: [{ spn: 639, fmi: 9 }], words: ['can bus', 'no communication', 'display blank', 'data link', 'network'] },
];

export const FAULT_BY_ID: Record<string, SimFault> = Object.fromEntries(FAULTS.map((f) => [f.id, f]));

/* ---------------- sensor physics (illustrative) ---------------- */

/** NTC thermistor: 2,252 ohm at 25 °C, beta 3,950 K, on a 1,000 ohm pull-up to 5 V inside the ECM. */
export const NTC = { r25: 2252, beta: 3950, pullUp: 1000, vRef: 5 };
export function ntcOhms(tempC: number): number {
  return NTC.r25 * Math.exp(NTC.beta * (1 / (tempC + 273.15) - 1 / 298.15));
}
export function ntcVolts(tempC: number): number {
  const r = ntcOhms(tempC);
  return (NTC.vRef * r) / (r + NTC.pullUp);
}
/** Inverse of ntcVolts: what temperature the ECM reads from a signal voltage. */
export function ntcTempFromVolts(v: number): number {
  const vv = Math.min(Math.max(v, 0.001), NTC.vRef - 0.001);
  const r = (NTC.pullUp * vv) / (NTC.vRef - vv);
  return 1 / (Math.log(r / NTC.r25) / NTC.beta + 1 / 298.15) - 273.15;
}
/** Ratiometric 3-wire sensor: 0.5 V at the bottom of its span, 4.5 V at the top. */
export function ratioVolts(s: SimSensor, value: number): number {
  const [lo, hi] = s.span ?? [0, 1];
  return 0.5 + (4 * (value - lo)) / (hi - lo);
}
export function ratioValue(s: SimSensor, v: number): number {
  const [lo, hi] = s.span ?? [0, 1];
  return lo + ((v - 0.5) * (hi - lo)) / 4;
}
/** ECM electrical window for analogue inputs: below 0.25 V = FMI 4, above 4.75 V = FMI 3. */
export const WINDOW = { low: 0.25, high: 4.75 };
/** Coil resistances (ohm): magnetic pick-up, solenoid injector. */
export const COIL = { magnetic: 950, injector: 0.5 };
/** Teeth on the simulated crank and cam wheels. Frequency = teeth × rpm / 60. */
export const TEETH = { crank: 60, cam: 30 };
export const IDLE_RPM = 800;
export const RATED_RPM = 2200;

/* ---------------- state ---------------- */

export interface Dtc {
  spn: number;
  fmi: number;
  active: boolean;
  /** Occurrence count (how many times it has gone active). */
  oc: number;
  lamp: Lamp;
  /** Simulator seconds when it last went active. */
  at: number;
}

export interface SimState {
  t: number;
  key: KeyState;
  /** Operator throttle demand 0-100. */
  throttle: number;
  /** Load on the engine 0-100. */
  load: number;
  rpm: number;
  coolantC: number;
  soot: number; // DPF soot 0..1.2 (1 = full)
  waterInBowl: boolean;
  battV: number;
  defFault: number; // seconds the DEF fault has been active
  /** Fault ids injected and not yet repaired. */
  faults: string[];
  dtcs: Dtc[];
  /** Plugged state of each sensor connector. */
  unplugged: string[];
  shutdownReason: string;
  /** Seconds the current over-limit condition has lasted, by code key. */
  timers: Record<string, number>;
  regen: number; // seconds left of a parked regeneration
  log: string[];
}

export function initialState(): SimState {
  return {
    t: 0, key: 'off', throttle: 0, load: 0, rpm: 0, coolantC: 30, soot: 0.2, waterInBowl: false, battV: 25.2,
    defFault: 0, faults: [], dtcs: [], unplugged: [], shutdownReason: '', timers: {}, regen: 0, log: [],
  };
}

const has = (st: SimState, kind: FaultKind, sensor?: string) => st.faults.some((id) => { const f = FAULT_BY_ID[id]; return f && f.kind === kind && (!sensor || f.sensor === sensor); });
const faultOn = (st: SimState, sensor: string) => st.faults.map((id) => FAULT_BY_ID[id]).filter((f) => f && f.sensor === sensor);

/** The true physical value at the sensor (what a mechanical gauge would show). */
export function trueValue(st: SimState, id: string): number {
  const run = st.key === 'running';
  const r = st.rpm;
  const k = (r - IDLE_RPM) / (RATED_RPM - IDLE_RPM); // 0 at idle, 1 at rated
  switch (id) {
    case 'oil-p': {
      if (!run) return 0;
      let p = 200 + 250 * Math.max(0, k) - Math.max(0, st.coolantC - 90) * 2;
      if (has(st, 'real-low', 'oil-p')) p *= Math.max(0.2, 0.55 - 0.01 * (st.t - (st.timers['f:oil-real-low'] ?? st.t))); // oil level falling
      return Math.max(0, p);
    }
    case 'cool-t': return st.coolantC;
    case 'boost-p': {
      if (!run) return 0;
      let b = 10 + 180 * Math.max(0, k) * (0.4 + 0.6 * st.load / 100);
      if (has(st, 'real-low', 'boost-p')) b *= 0.45;
      return b;
    }
    case 'intake-t': return run ? 35 + 15 * st.load / 100 : Math.min(st.coolantC, 30);
    case 'fuel-p': {
      if (!run) return st.key === 'on' ? 50 : 0;
      return has(st, 'real-low', 'fuel-p') ? 140 : 450;
    }
    case 'rail-p': {
      if (!run) return 0;
      const demand = railDemand(st);
      return has(st, 'real-low', 'fuel-p') ? demand * 0.6 : demand;
    }
    case 'fuel-t': return run ? 38 : 28;
    case 'wif': return st.waterInBowl ? 1 : 0.05;
    case 'pedal': return st.throttle;
    case 'dpf-dp': return run ? (2 + 18 * st.soot) * (0.3 + 0.7 * Math.max(0, k)) : 0;
    case 'def-p': return run ? (has(st, 'def-filter') ? 250 : 900) : 0;
    case 'crank': case 'cam': return r;
    case 'supply5': return st.key === 'off' ? 0 : has(st, 'supply-short') ? 0 : 5.0;
    case 'batt': return st.battV;
    default: return 0;
  }
}

export function railDemand(st: SimState): number {
  const k = Math.max(0, (st.rpm - IDLE_RPM) / (RATED_RPM - IDLE_RPM));
  return 45 + 115 * k * (0.5 + 0.5 * st.load / 100);
}

/** Signal voltage the ECM sees on an analogue input (ratiometric or NTC). Null for other circuits. */
export function ecmVolts(st: SimState, id: string): number | null {
  const s = SENSOR_BY_ID[id];
  if (!s || (s.circuit !== 'ratiometric' && s.circuit !== 'ntc')) return null;
  if (st.key === 'off') return 0;
  const fs = faultOn(st, id).map((f) => f.kind);
  const unplugged = st.unplugged.includes(id);
  if (s.circuit === 'ntc') {
    // Pull-up to 5 V inside the ECM: open circuit reads 5 V, short to ground reads 0 V.
    if (fs.includes('short-ground')) return 0;
    if (fs.includes('open-signal') || unplugged) return NTC.vRef;
    return ntcVolts(trueValue(st, id));
  }
  // Ratiometric, with a pull-down inside the ECM on the signal input.
  if (fs.includes('short-ground')) return 0;
  if (fs.includes('short-supply')) return supplyVolts(st);
  if (fs.includes('open-signal') || unplugged || fs.includes('open-supply')) return 0;
  if ((ON_SUPPLY_1 as readonly string[]).includes(id) && has(st, 'supply-short')) return 0;
  if (fs.includes('open-return')) return 4.95;
  if (fs.includes('sensor-stuck-high')) return 4.92;
  let v = ratioVolts(s, trueValue(st, id));
  if (fs.includes('intermittent') && st.key === 'running') v = Math.sin(st.t * 7.3) > 0.55 ? 0.6 : v; // drops in bursts with vibration
  return Math.min(Math.max(v, 0.5), 4.5);
}

function supplyVolts(st: SimState): number {
  return st.key === 'off' || has(st, 'supply-short') ? 0 : 5.0;
}

/** What the ECM believes the value is (substitutes a default when the circuit has failed). Null = no valid reading. */
export function ecmValue(st: SimState, id: string): number | null {
  const s = SENSOR_BY_ID[id];
  if (!s) return null;
  if (s.circuit === 'ratiometric' || s.circuit === 'ntc') {
    const v = ecmVolts(st, id)!;
    if (st.key === 'off') return null;
    if (v < WINDOW.low || v > WINDOW.high) return null;
    return s.circuit === 'ntc' ? ntcTempFromVolts(v) : ratioValue(s, v);
  }
  if (s.circuit === 'magnetic') {
    if (st.key !== 'running') return st.key === 'off' ? null : 0;
    if (faultOn(st, id).some((f) => f.kind === 'open-coil')) return null;
    if (faultOn(st, id).some((f) => f.kind === 'air-gap')) return st.rpm + (Math.sin(st.t * 5.1) > 0.7 ? -st.rpm * 0.6 : 0);
    return st.rpm;
  }
  if (s.circuit === 'supply') return trueValue(st, id);
  if (s.circuit === 'battery') return st.battV;
  return null;
}

/* ---------------- ECM diagnosis ---------------- */

const LAMP_FOR: Record<number, Lamp> = { 0: 'red', 1: 'red', 3: 'amber', 4: 'amber', 2: 'amber', 5: 'amber', 6: 'amber', 8: 'amber', 9: 'amber', 15: 'amber', 16: 'amber', 17: 'amber', 18: 'amber' };

/** The codes the ECM detects at this moment (conditions present now). */
export function detect(st: SimState): { spn: number; fmi: number; lamp: Lamp }[] {
  const out: { spn: number; fmi: number; lamp: Lamp }[] = [];
  const add = (spn: number, fmi: number, lamp?: Lamp) => { if (!out.some((d) => d.spn === spn && d.fmi === fmi)) out.push({ spn, fmi, lamp: lamp ?? LAMP_FOR[fmi] ?? 'amber' }); };
  if (st.key === 'off') return out;
  const run = st.key === 'running';
  // Shared 5 V supply first.
  if (has(st, 'supply-short')) add(3509, 4);
  for (const s of SENSORS) {
    if (s.circuit === 'ratiometric' || s.circuit === 'ntc') {
      const v = ecmVolts(st, s.id)!;
      const emissions = s.system === 'aftertreatment';
      const needsRun = ['oil-p', 'fuel-p', 'rail-p', 'boost-p', 'dpf-dp', 'def-p'].includes(s.id);
      // A pressure sensor at 0 bar with the engine stopped still reads 0.5 V, so FMI 4 is real even key-on.
      if (v < WINDOW.low) { add(s.spn, 4, emissions ? 'mil' : 'amber'); continue; }
      if (v > WINDOW.high) { add(s.spn, 3, emissions ? 'mil' : 'amber'); continue; }
      if (faultOn(st, s.id).some((f) => f.kind === 'intermittent') && run) { add(s.spn, 2); continue; }
      if (needsRun && !run) continue;
      const x = trueValue(st, s.id);
      if (s.id === 'oil-p' && st.t - (st.timers['run-since'] ?? st.t) >= 3) {
        const warn = st.rpm < 1000 ? 70 : 150, stop = st.rpm < 1000 ? 50 : 100;
        if (x < stop) add(100, 1, 'red'); else if (x < warn) add(100, 18);
      }
      if (s.id === 'cool-t') { if (x > 110) add(110, 0, 'red'); else if (x > 105) add(110, 16); }
      if (s.id === 'boost-p' && st.load >= 50 && st.rpm > 1500 && x < 0.6 * (10 + 180 * ((st.rpm - IDLE_RPM) / (RATED_RPM - IDLE_RPM)) * (0.4 + 0.6 * st.load / 100))) add(102, 18);
      if (s.id === 'fuel-p' && x < 200) add(94, 18);
      if (s.id === 'rail-p' && x < 0.75 * railDemand(st)) add(157, 18);
      if (s.id === 'wif' && x > 0.5) add(97, 16);
      if (s.id === 'dpf-dp') { if (st.soot >= 1.1) add(3251, 0, 'mil'); else if (st.soot >= 0.85) add(3251, 16, 'mil'); }
      if (s.id === 'def-p' && x < 500) add(4334, 18, 'mil');
    }
  }
  if (run) {
    for (const id of ['crank', 'cam'] as const) {
      const s = SENSOR_BY_ID[id];
      if (faultOn(st, id).some((f) => f.kind === 'open-coil')) add(s.spn, 8);
      if (faultOn(st, id).some((f) => f.kind === 'air-gap')) add(s.spn, 2);
    }
    if (has(st, 'open-coil', 'inj1')) add(651, 5);
    if (has(st, 'short-coil', 'inj1')) add(651, 6);
    if (st.battV < 24.0) add(168, 18);
  }
  if (has(st, 'def-filter') && run) {
    if (st.defFault > 90) add(5246, 16, 'mil'); else if (st.defFault > 30) add(5246, 15, 'mil');
  }
  if (has(st, 'can-short')) add(639, 9);
  return out;
}

/** Codes whose check only runs with the engine running (the 'monitor'). While it cannot run, the code keeps its state. */
const RUN_ONLY: readonly [number, number[] | null][] = [[100, [1, 18]], [102, [18]], [94, [18]], [157, [18]], [3251, null], [4334, [18]], [5246, null], [190, null], [723, null], [651, null], [168, [18]]];
export function monitored(st: SimState, spn: number, fmi: number): boolean {
  if (st.key === 'off') return false;
  const r = RUN_ONLY.find(([s, f]) => s === spn && (!f || f.includes(fmi)));
  return r ? st.key === 'running' : true;
}

/** Engine power limit the ECM applies, in % of full (100 = no derate), and why. */
export function derate(st: SimState): { pct: number; why: string } {
  const a = st.dtcs.filter((d) => d.active);
  const is = (spn: number, fmi?: number) => a.some((d) => d.spn === spn && (fmi === undefined || d.fmi === fmi));
  if (is(5246, 16)) return { pct: 50, why: 'Emissions inducement: DEF fault ignored, power limited' };
  if (is(110, 16) || is(110, 0)) return { pct: 60, why: 'Engine protection: coolant temperature high' };
  if (is(100, 18)) return { pct: 60, why: 'Engine protection: oil pressure low' };
  if (is(3251, 0)) return { pct: 60, why: 'DPF overloaded: regeneration needed' };
  if (is(157) || is(94, 18)) return { pct: 70, why: 'Rail pressure fault: fuel limited' };
  if (is(102)) return { pct: 75, why: 'Boost reading not trusted: smoke limiter' };
  if (is(5246, 15)) return { pct: 85, why: 'Emissions inducement: first stage' };
  if (is(651)) return { pct: 83, why: 'Injector 1 disabled: engine runs on the other cylinders' };
  if (is(3509)) return { pct: 50, why: '5 V supply lost: several sensors unreadable' };
  return { pct: 100, why: '' };
}

/** Lamps lit now (only active codes light lamps). */
export function lamps(st: SimState): Record<Lamp, boolean> {
  const a = st.dtcs.filter((d) => d.active);
  return { amber: a.some((d) => d.lamp === 'amber'), red: a.some((d) => d.lamp === 'red'), mil: a.some((d) => d.lamp === 'mil'), protect: derate(st).pct < 100 };
}

/* ---------------- time step ---------------- */

/** Advance the simulation by dt seconds (pure: returns a new state). */
export function step(prev: SimState, dt: number): SimState {
  const st: SimState = { ...prev, t: prev.t + dt, dtcs: prev.dtcs.map((d) => ({ ...d })), timers: { ...prev.timers }, log: prev.log.slice(-40) };
  const run = st.key === 'running';
  // Speed: idle + throttle, limited by derate; lost if no valid speed signal at all.
  const lim = derate(st).pct / 100;
  const pedal = ecmValue(st, 'pedal');
  const throttle = pedal === null ? 0 : pedal; // pedal fault: limp home at idle
  const target = run ? IDLE_RPM + (RATED_RPM - IDLE_RPM) * Math.min(throttle / 100, lim) - (has(st, 'open-coil', 'inj1') || has(st, 'short-coil', 'inj1') ? 40 : 0) : 0;
  st.rpm = run ? st.rpm + (target - st.rpm) * Math.min(1, dt * 2) : Math.max(0, st.rpm - 1500 * dt);
  if (run && (has(st, 'open-coil', 'inj1') || has(st, 'short-coil', 'inj1'))) st.rpm += Math.sin(st.t * 9) * 25; // rough running
  // Coolant: warms to thermostat 85 °C; overheating fault climbs past it. Time compressed.
  const goal = !run ? 30 : has(st, 'real-high', 'cool-t') ? 118 : 85 + 3 * st.load / 100;
  st.coolantC += (goal - st.coolantC) * Math.min(1, dt / (run ? 25 : 120));
  // Soot builds with load; regeneration burns it.
  if (st.regen > 0) { st.regen = Math.max(0, st.regen - dt); st.soot = Math.max(0.1, st.soot - dt * 0.03); }
  else if (run) st.soot = Math.min(1.2, st.soot + dt * (has(st, 'soot') ? 0.02 : 0.0004) * (0.3 + st.load / 100));
  st.waterInBowl = has(st, 'water');
  // Battery: charges to 28.0 V running; falls when the alternator fails.
  const charging = run && !has(st, 'alternator');
  const vGoal = charging ? 28.0 : run ? 22.5 : st.key === 'on' ? 24.6 : 25.2;
  st.battV += (vGoal - st.battV) * Math.min(1, dt / (charging ? 3 : 40));
  st.defFault = has(st, 'def-filter') && run ? st.defFault + dt : 0;
  if (run && st.timers['run-since'] === undefined) st.timers['run-since'] = st.t;
  if (!run) delete st.timers['run-since'];

  // Fault memory: detected now -> active (new occurrence if it was not active); not detected -> stored.
  const now = detect(st);
  for (const d of now) {
    const ex = st.dtcs.find((x) => x.spn === d.spn && x.fmi === d.fmi);
    if (!ex) { st.dtcs.push({ spn: d.spn, fmi: d.fmi, active: true, oc: 1, lamp: d.lamp, at: st.t }); st.log.push(`${fmtT(st.t)} ACTIVE SPN ${d.spn} FMI ${d.fmi}`); }
    else if (!ex.active) { ex.active = true; ex.oc += 1; ex.at = st.t; st.log.push(`${fmtT(st.t)} ACTIVE again SPN ${d.spn} FMI ${d.fmi} (count ${ex.oc})`); }
  }
  if (st.key !== 'off') {
    for (const d of st.dtcs) {
      if (d.active && monitored(st, d.spn, d.fmi) && !now.some((x) => x.spn === d.spn && x.fmi === d.fmi)) { d.active = false; st.log.push(`${fmtT(st.t)} now STORED (inactive) SPN ${d.spn} FMI ${d.fmi}`); }
    }
  }
  // Protection shutdown: red-lamp oil or coolant condition held for a few seconds.
  for (const [k, spn, fmi, secs, why] of [['oil', 100, 1, 4, 'Engine protection shut down the engine: oil pressure critically low'], ['cool', 110, 0, 8, 'Engine protection shut down the engine: coolant temperature critical']] as const) {
    const act = st.dtcs.some((d) => d.active && d.spn === spn && d.fmi === fmi);
    st.timers[k] = act && run ? (st.timers[k] ?? 0) + dt : 0;
    if (run && st.timers[k] >= secs) { st.key = 'on'; st.shutdownReason = why; st.log.push(`${fmtT(st.t)} SHUTDOWN: ${why}`); }
  }
  // Both speed signals lost: the engine cannot be fuelled and stops.
  if (run && has(st, 'open-coil', 'crank') && has(st, 'open-coil', 'cam')) { st.key = 'on'; st.shutdownReason = 'Engine stopped: no crank and no cam speed signal, the ECM cannot time injection'; st.log.push(`${fmtT(st.t)} SHUTDOWN: no speed signal`); }
  return st;
}

export const fmtT = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* ---------------- operator and technician actions ---------------- */

export function setKey(st: SimState, key: KeyState): SimState {
  if (key === 'running') {
    if (st.key === 'off') return { ...st, log: [...st.log, 'Turn the key to ON first (the ECM powers up and checks its circuits).'] };
    if (has(st, 'open-coil', 'crank') && has(st, 'open-coil', 'cam')) return { ...st, log: [...st.log, `${fmtT(st.t)} Cranks but will not start: no speed signal.`] };
    if (st.dtcs.some((d) => d.active && d.lamp === 'red' && d.spn === 110)) return { ...st, log: [...st.log, `${fmtT(st.t)} Start blocked while the coolant is critically hot.`] };
    return { ...st, key: 'running', rpm: IDLE_RPM * 0.6, shutdownReason: '', log: [...st.log, `${fmtT(st.t)} Engine started.`] };
  }
  const next: SimState = { ...st, key, throttle: key === 'off' ? 0 : st.throttle, log: [...st.log, `${fmtT(st.t)} Key ${key.toUpperCase()}.`] };
  if (key === 'off') next.rpm = 0;
  return next;
}

export function inject(st: SimState, faultId: string): SimState {
  if (!FAULT_BY_ID[faultId] || st.faults.includes(faultId)) return st;
  return { ...st, faults: [...st.faults, faultId], timers: { ...st.timers, [`f:${faultId}`]: st.t }, soot: faultId === 'dpf-soot' ? Math.max(st.soot, 0.8) : st.soot, log: [...st.log, `${fmtT(st.t)} Fault introduced: ${FAULT_BY_ID[faultId].title}`] };
}

export function repair(st: SimState, faultId: string): SimState {
  const f = FAULT_BY_ID[faultId];
  if (!f || !st.faults.includes(faultId)) return st;
  if (f.kind === 'soot') return { ...st, log: [...st.log, `${fmtT(st.t)} Soot cannot be wiped off: start a parked regeneration.`] };
  return { ...st, faults: st.faults.filter((x) => x !== faultId), log: [...st.log, `${fmtT(st.t)} Repaired: ${f.repair}.`] };
}

/** Parked regeneration: needs the engine running and warm (illustrative 70 °C). */
export function startRegen(st: SimState): SimState {
  if (st.key !== 'running') return { ...st, log: [...st.log, `${fmtT(st.t)} Regeneration needs the engine running.`] };
  if (st.coolantC < 70) return { ...st, log: [...st.log, `${fmtT(st.t)} Regeneration refused: engine not warm yet (needs 70 °C in this simulator).`] };
  return { ...st, regen: 30, faults: st.faults.filter((x) => x !== 'dpf-soot'), log: [...st.log, `${fmtT(st.t)} Parked regeneration started: keep the machine parked and the throttle at idle.`] };
}

export function setPlug(st: SimState, sensorId: string, plugged: boolean): SimState {
  const u = st.unplugged.filter((x) => x !== sensorId);
  if (!plugged) u.push(sensorId);
  return { ...st, unplugged: u };
}

/**
 * Clear commands, as a service tool or the display's service menu sends them.
 * 'active'  clears the active list; any code whose condition is still present goes active again at once.
 * 'stored'  clears the previously active (stored) list.
 * Codes can only be cleared with the key on (the ECM must be awake).
 */
export function clearCodes(st: SimState, which: 'active' | 'stored'): { state: SimState; message: string } {
  if (st.key === 'off') return { state: st, message: 'No response: the ECM is asleep. Turn the key to ON.' };
  if (has(st, 'can-short')) return { state: st, message: 'No response from the engine ECM: the CAN bus is shorted, so the clear command cannot reach it.' };
  const present = detect(st);
  if (which === 'stored') {
    const n = st.dtcs.filter((d) => !d.active).length;
    const next = { ...st, dtcs: st.dtcs.filter((d) => d.active) };
    return { state: { ...next, log: [...st.log, `${fmtT(st.t)} Stored codes cleared (${n}).`] }, message: n ? `${n} stored code(s) cleared.` : 'There were no stored codes.' };
  }
  const kept = st.dtcs.filter((d) => !d.active);
  const back = present.map((d) => ({ spn: d.spn, fmi: d.fmi, active: true, oc: (st.dtcs.find((x) => x.spn === d.spn && x.fmi === d.fmi)?.oc ?? 0) + 1, lamp: d.lamp, at: st.t }));
  const removed = st.dtcs.filter((d) => d.active && !present.some((p) => p.spn === d.spn && p.fmi === d.fmi)).length;
  const next: SimState = { ...st, dtcs: [...kept.filter((d) => !back.some((b) => b.spn === d.spn && b.fmi === d.fmi)), ...back], shutdownReason: '' };
  const msg = back.length
    ? `Cleared, but ${back.length} code(s) came straight back: ${back.map((b) => `SPN ${b.spn} FMI ${b.fmi}`).join(', ')}. The fault is still there: repair it first.`
    : removed ? `${removed} active code(s) cleared and not returned.` : 'There were no active codes.';
  const waiting = st.key !== 'running' && st.faults.length > 0 && !back.length ? ' Some checks only run with the engine running: start it to see whether a code returns.' : '';
  return { state: { ...next, log: [...st.log, `${fmtT(st.t)} Clear active codes: ${msg}${waiting}`] }, message: msg + waiting };
}

/* ---------------- multimeter ---------------- */

export type MeterMode = 'dcv' | 'acv' | 'ohm' | 'hz';
export interface ProbePoint { id: string; label: string }

/** Test points on each circuit type, as on the circuit drawing. */
export function probePoints(circuit: Circuit): ProbePoint[] {
  switch (circuit) {
    case 'ratiometric': return [
      { id: 'sup', label: 'A: 5 V supply pin (harness side)' }, { id: 'sig', label: 'B: signal pin (harness side)' }, { id: 'ret', label: 'C: return pin (harness side)' },
      { id: 'ecm-sig', label: 'ECM connector: signal pin' }, { id: 'ecm-ret', label: 'ECM connector: return pin' }, { id: 'chassis', label: 'Chassis / battery negative' },
    ];
    case 'ntc': return [
      { id: 'sig', label: 'A: signal pin (harness side)' }, { id: 'ret', label: 'B: return pin (harness side)' }, { id: 's-sig', label: 'Sensor pin A (unplugged)' }, { id: 's-ret', label: 'Sensor pin B (unplugged)' },
      { id: 'ecm-sig', label: 'ECM connector: signal pin' }, { id: 'chassis', label: 'Chassis / battery negative' },
    ];
    case 'magnetic': return [{ id: 's-a', label: 'Sensor pin A' }, { id: 's-b', label: 'Sensor pin B' }, { id: 'chassis', label: 'Chassis / battery negative' }];
    case 'solenoid': return [{ id: 's-a', label: 'Injector terminal 1' }, { id: 's-b', label: 'Injector terminal 2' }, { id: 'chassis', label: 'Chassis / battery negative' }];
    case 'supply': return [{ id: 'sup', label: '5 V supply at a sensor (harness side)' }, { id: 'chassis', label: 'Chassis / battery negative' }];
    case 'battery': return [{ id: 'bat+', label: 'Battery positive post' }, { id: 'bat-', label: 'Battery negative post' }, { id: 'alt', label: 'Alternator B+ terminal' }];
    case 'can': return [{ id: 'can-h', label: 'Diagnostic connector: CAN-High' }, { id: 'can-l', label: 'Diagnostic connector: CAN-Low' }, { id: 'chassis', label: 'Chassis / battery negative' }];
  }
}

export interface MeterReading { text: string; value: number | null; note: string }
const OL: MeterReading = { text: 'OL', value: null, note: 'Over limit: open circuit (no connection).' };
const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Multimeter reading between the red and the black probe.
 * Ohms needs the key OFF and the connector UNPLUGGED (an ohmmeter on a powered or connected circuit reads nonsense).
 */
export function measure(st: SimState, sensorId: string, mode: MeterMode, red: string, black: string): MeterReading {
  const s = SENSOR_BY_ID[sensorId];
  if (!s) return { text: '----', value: null, note: '' };
  if (red === black) return { text: mode === 'ohm' ? '0.0 Ω' : '0.00', value: 0, note: 'Both probes on the same point.' };
  const fs = faultOn(st, sensorId).map((f) => f.kind);
  const unplugged = st.unplugged.includes(sensorId);
  const run = st.key === 'running';

  if (mode === 'ohm') {
    if (st.key !== 'off' && s.circuit !== 'battery') return { text: '----', value: null, note: 'Turn the key OFF before measuring resistance: an ohmmeter must never be used on a powered circuit.' };
    if (s.circuit === 'battery') return { text: '----', value: null, note: 'Resistance is not measured on a battery: use DC volts, or a battery tester for capacity.' };
    if (s.circuit === 'can') {
      const pair = new Set([red, black]);
      if (pair.has('can-h') && pair.has('can-l')) {
        if (fs.includes('can-short')) return { text: '0.3 Ω', value: 0.3, note: 'Close to 0 Ω: CAN-High and CAN-Low are shorted together.' };
        return { text: '60.2 Ω', value: 60.2, note: 'About 60 Ω: both 120 Ω terminating resistors are in place (they are in parallel).' };
      }
      return { text: 'OL', value: null, note: 'Very high to chassis: no CAN wire is shorted to ground.' };
    }
    if (!unplugged && (s.circuit === 'ratiometric' || s.circuit === 'ntc')) return { text: '----', value: null, note: 'Unplug the sensor connector first, then measure the harness and the sensor separately.' };
    const pair = (a: string, b: string) => (red === a && black === b) || (red === b && black === a);
    if (s.circuit === 'ntc') {
      if (pair('s-sig', 's-ret')) { const r = ntcOhms(trueValue(st, sensorId)); return { text: r >= 1000 ? `${r2(r / 1000)} kΩ` : `${Math.round(r)} Ω`, value: r, note: `Sensor resistance at ${Math.round(trueValue(st, sensorId))} °C. An NTC sensor's resistance falls as it gets hotter: compare with the manual's table.` }; }
      if (pair('sig', 'ecm-sig')) return fs.includes('open-signal') ? { ...OL, note: 'Open: the signal wire is broken between the sensor plug and the ECM.' } : { text: '0.3 Ω', value: 0.3, note: 'Wire good end to end.' };
      if (pair('sig', 'chassis')) return fs.includes('short-ground') ? { text: '0.4 Ω', value: 0.4, note: 'Close to 0 Ω to chassis: the signal wire is shorted to ground.' } : { ...OL, note: 'Very high to chassis: no short to ground.' };
      if (pair('ret', 'chassis')) return { text: 'OL', value: null, note: 'The return goes to the ECM, not to the chassis: measure it end to end to the ECM instead.' };
      return { text: 'OL', value: null, note: 'No connection between these points.' };
    }
    if (s.circuit === 'ratiometric') {
      if (pair('sig', 'ecm-sig')) return fs.includes('open-signal') ? { ...OL, note: 'Open: the signal wire is broken between the sensor plug and the ECM.' } : { text: '0.3 Ω', value: 0.3, note: 'Signal wire good end to end.' };
      if (pair('ret', 'ecm-ret')) return fs.includes('open-return') ? { ...OL, note: 'Open: the return (ground) wire is broken.' } : { text: '0.3 Ω', value: 0.3, note: 'Return wire good end to end.' };
      if (pair('sig', 'chassis')) return fs.includes('short-ground') ? { text: '0.4 Ω', value: 0.4, note: 'Close to 0 Ω: the signal wire is shorted to ground.' } : { ...OL, note: 'Very high to chassis: no short to ground.' };
      if (pair('sig', 'sup')) return fs.includes('short-supply') ? { text: '0.3 Ω', value: 0.3, note: 'Close to 0 Ω: the signal wire is shorted to the 5 V supply wire.' } : { ...OL, note: 'No short between signal and supply.' };
      if (pair('sup', 'chassis')) return has(st, 'supply-short') && (ON_SUPPLY_1 as readonly string[]).includes(sensorId) ? { text: '0.5 Ω', value: 0.5, note: 'Close to 0 Ω: the 5 V supply wire is shorted to ground.' } : { ...OL, note: 'No short to ground on the supply wire.' };
      return { text: 'OL', value: null, note: 'No connection between these points.' };
    }
    if (s.circuit === 'magnetic' || s.circuit === 'solenoid') {
      const nominal = s.circuit === 'magnetic' ? COIL.magnetic : COIL.injector;
      if (pair('s-a', 's-b')) {
        if (fs.includes('open-coil')) return { ...OL, note: 'Open coil: the sensor or injector winding (or its wire) is broken.' };
        if (fs.includes('short-coil')) return { text: '0.0 Ω', value: 0.02, note: 'Shorted coil: far below the manual value.' };
        return { text: nominal >= 10 ? `${nominal} Ω` : `${nominal.toFixed(2)} Ω`, value: nominal, note: 'Coil resistance: compare with the manual value for this part.' };
      }
      return { ...OL, note: 'Very high to chassis: the coil is not shorted to ground.' };
    }
    return { text: '----', value: null, note: '' };
  }

  // Volts and frequency.
  const nodeV = (p: string): number => {
    if (p === 'chassis' || p === 'bat-') return 0;
    if (st.key === 'off' && s.circuit !== 'battery') return 0;
    if (s.circuit === 'battery') return p === 'alt' ? (run && !has(st, 'alternator') ? st.battV + 0.2 : st.battV) : st.battV;
    if (s.circuit === 'supply') return p === 'sup' ? supplyVolts(st) : 0;
    if (s.circuit === 'can') {
      if (fs.includes('can-short')) return 2.5;
      return p === 'can-h' ? 2.7 : p === 'can-l' ? 2.3 : 0;
    }
    if (s.circuit === 'ratiometric') {
      const supplyOk = !has(st, 'supply-short') || !(ON_SUPPLY_1 as readonly string[]).includes(sensorId);
      if (p === 'sup') return fs.includes('open-supply') || !supplyOk ? 0 : 5.0;
      if (p === 'ret' || p === 'ecm-ret') return fs.includes('open-return') && p === 'ret' && !unplugged ? 4.9 : 0.02;
      if (p === 'ecm-sig') return ecmVolts(st, sensorId) ?? 0;
      if (p === 'sig') {
        if (fs.includes('open-signal') && !unplugged) { const sensorOut = ratioVolts(s, trueValue(st, sensorId)); return supplyOk ? Math.min(Math.max(sensorOut, 0.5), 4.5) : 0; }
        return ecmVolts(st, sensorId) ?? 0;
      }
    }
    if (s.circuit === 'ntc') {
      if (p === 'ecm-sig') return ecmVolts(st, sensorId) ?? 0;
      if (p === 'sig') return fs.includes('open-signal') ? 0 : ecmVolts(st, sensorId) ?? 0; // sensor end of a broken wire sits at ground through the NTC
      if (p === 'ret') return 0.02;
      return 0;
    }
    return 0;
  };

  if (mode === 'dcv') {
    if (s.circuit === 'magnetic' || s.circuit === 'solenoid') return { text: '0.00 V', value: 0, note: s.circuit === 'magnetic' ? 'A magnetic pick-up makes AC: switch to AC volts or Hz with the engine cranking or running.' : 'The injector is pulsed for about a millisecond per stroke: a multimeter cannot show it. Check the coil resistance and the wires; an oscilloscope shows the pulse.' };
    const v = r2(nodeV(red) - nodeV(black));
    return { text: `${v.toFixed(2)} V`, value: v, note: dcNote(st, s, red, black, v) };
  }
  if (s.circuit !== 'magnetic') return { text: '0.00', value: 0, note: mode === 'hz' ? 'No frequency signal on this circuit.' : 'No AC signal on this circuit.' };
  const pair = (red === 's-a' && black === 's-b') || (red === 's-b' && black === 's-a');
  if (!pair) return { text: '0.00', value: 0, note: 'Measure across the two sensor pins.' };
  if (!run || fs.includes('open-coil')) return { text: mode === 'hz' ? '0 Hz' : '0.00 V~', value: 0, note: fs.includes('open-coil') && run ? 'No signal with the engine turning: the coil is open.' : 'The engine must be turning to make a signal.' };
  const teeth = sensorId === 'crank' ? TEETH.crank : TEETH.cam;
  const gap = fs.includes('air-gap') ? 0.25 : 1;
  if (mode === 'hz') { const hz = Math.round((teeth * st.rpm) / 60); return { text: `${hz} Hz`, value: hz, note: `${teeth} teeth × ${Math.round(st.rpm)} rpm ÷ 60 = ${hz} Hz.` }; }
  const vac = r2((st.rpm / 1000) * 3.2 * gap);
  return { text: `${vac.toFixed(2)} V~`, value: vac, note: gap < 1 ? 'Weak AC signal: air gap too large or metal on the tip. The ECM loses count when it drops too low.' : 'AC signal rises with speed: a healthy pick-up.' };
}

function dcNote(st: SimState, s: SimSensor, red: string, black: string, v: number): string {
  if (st.key === 'off' && s.circuit !== 'battery') return 'Key OFF: the ECM is not supplying the circuit. Turn the key ON to measure volts.';
  if (s.circuit === 'battery') {
    if (st.key === 'running') {
      if (v >= 27.5) return 'Charging normally (24 V system: about 27.5 to 28.5 V running).';
      if (v >= 25.8 && !has(st, 'alternator')) return 'Charging: the voltage is still rising towards the regulated value (24 V system: about 27.5 to 28.5 V running).';
      return 'Not charging: running voltage should be well above the battery resting voltage (about 25 V).';
    }
    return 'Battery resting voltage (24 V system, about 25 V when charged).';
  }
  if (s.circuit === 'can') return 'With traffic, CAN-High sits a little above 2.5 V and CAN-Low a little below. Both at the same voltage: the pair is shorted together.';
  if (black !== 'chassis' && black !== 'ret' && black !== 'ecm-ret') return 'Volts between two signal points.';
  if (red === 'sup') return v > 4.8 ? '5 V supply present.' : 'Supply missing: the 5 V reference is lost (open wire, or shorted by this or another sensor on the same supply).';
  if (red === 'sig' || red === 'ecm-sig') {
    if (v > WINDOW.high) return 'At or near 5 V: open circuit on a pulled-up input, or a short to the supply. The ECM sets FMI 3.';
    if (v < WINDOW.low) return 'Near 0 V: short to ground, lost supply, or open wire on a pulled-down input. The ECM sets FMI 4.';
    return 'Signal inside the normal 0.5 to 4.5 V window: compare it with the manual table for the actual pressure or temperature.';
  }
  if (red === 'ret') return v > 0.2 ? 'The return is not at ground potential: the return wire is open.' : 'Return at ground potential: good.';
  return '';
}

/* ---------------- what a code means for the whole machine ---------------- */

export type MachineType = 'excavator' | 'wheel-loader' | 'generator' | 'tractor' | 'truck';
export const MACHINE_TYPES: Record<MachineType, string> = { excavator: 'Excavator', 'wheel-loader': 'Wheel loader', generator: 'Generator set', tractor: 'Tractor', truck: 'Truck / tipper' };

/** How an engine power limit shows on each machine. */
export const DERATE_ON_MACHINE: Record<MachineType, string> = {
  excavator: 'The pump controller limits pump power to what the engine can give, so every hydraulic function is slower and digging force drops.',
  'wheel-loader': 'Less tractive force and slower bucket and boom: the machine struggles into the pile and up ramps.',
  generator: 'The set cannot carry its full load: frequency falls when load is applied and the controller may shed load or shut down.',
  tractor: 'Less drawbar and PTO power: implements slow down and the engine lugs under load.',
  truck: 'Lower top speed and poor hill climbing, especially loaded.',
};

/** What a fault in each engine system means for the machine (our own engineering summary). */
export const SYSTEM_EFFECT: Record<SystemId, { system: string; meaning: string; risk: string }> = {
  lubrication: { system: 'Lubrication', meaning: 'Oil pressure keeps a film between the crankshaft, bearings, camshaft and turbo shaft.', risk: 'A genuine low-pressure reading means the bearings are running without a full oil film: within minutes this can seize the engine and the turbo. Stop the engine and check the level before restarting. A sensor-circuit code means the ECM is blind to oil pressure, so the engine is unprotected until it is repaired.' },
  cooling: { system: 'Cooling', meaning: 'The coolant temperature tells the ECM how hot the engine is, for protection, fuelling and cold-start.', risk: 'Genuine overheating warps cylinder heads, blows head gaskets and scuffs pistons. Most engines derate first, then shut down. A sensor-circuit code makes the ECM assume a default temperature: cold-start, fan control and protection are affected.' },
  fuel: { system: 'Fuel', meaning: 'Low-pressure supply, the high-pressure pump, the common rail and the injectors deliver and meter the fuel.', risk: 'Low supply or rail pressure means lost power, hard starting and stalling under load. Water in the fuel destroys high-pressure pumps and injectors quickly. An injector fault drops a cylinder: rough running, smoke and, if ignored, damage from fuel wash.' },
  air: { system: 'Air and boost', meaning: 'Boost pressure and intake temperature tell the ECM how much air is in the cylinders.', risk: 'Low boost from a leak gives black smoke and low power, and the ECM limits fuel to control smoke. An unreadable boost sensor makes the ECM fuel on a safe default: the machine feels weak.' },
  speed: { system: 'Engine speed and timing', meaning: 'The crank and cam signals tell the ECM engine speed and which cylinder is where, to time each injection.', risk: 'With one signal lost most engines run on the other (often with a longer crank and a derate). With both lost the ECM cannot time injection: the engine stops and will not start.' },
  electrical: { system: 'Electrical supply', meaning: 'The battery and the ECM\'s own 5 V sensor supply power every sensor and actuator.', risk: 'Low battery voltage causes false codes, ECM resets and starting failure. A shorted 5 V supply takes several sensors down at once, which is why many unrelated codes can appear together.' },
  aftertreatment: { system: 'Exhaust aftertreatment (DPF / SCR)', meaning: 'The particulate filter traps soot; the SCR system doses DEF to reduce NOx.', risk: 'An overloaded DPF must be regenerated (clearing the code does not remove the soot); left too long it may need removal for cleaning. Unrepaired SCR faults trigger the emissions inducement: warnings, then power and speed limits that cannot be cleared until the fault is fixed.' },
  network: { system: 'Data network (CAN bus)', meaning: 'The CAN bus carries data between the ECM, the display, the transmission and the hydraulic controllers.', risk: 'A shorted or open bus cuts the controllers off from each other: the display goes blank or shows communication errors, gauges stop and machine functions that need engine data may lock out. The engine may keep running on its own.' },
  hydraulics: { system: 'Hydraulics', meaning: 'Pump control, pilot pressure, valves and the hydraulic oil itself drive every working function.', risk: 'Pump-control or pilot faults make functions slow, weak or dead; some controllers fall back to a fixed, reduced pump setting. High oil temperature thins the oil and wears pumps and motors: stop and find the cause before working on.' },
  transmission: { system: 'Transmission and drive', meaning: 'Clutch pressures, speed sensors and shift solenoids let the transmission controller select gears.', risk: 'Transmission controllers protect themselves by holding one gear (limp mode), refusing to shift or going to neutral. Driving on slipping clutches burns them: check the oil level and clutch pressures first.' },
  machine: { system: 'Machine controller', meaning: 'The fault is in a machine function (cab, monitor, attachment or body controller) rather than the engine.', risk: 'Read the description and check that circuit with the same methods: supply, ground, signal. The engine itself is usually unaffected, but the function it serves may be locked out.' },
  operator: { system: 'Operator controls', meaning: 'The throttle sensor tells the ECM how much speed or power the operator wants.', risk: 'With the throttle signal unreadable the ECM ignores it and holds idle (limp mode): the machine can be moved slowly but cannot work.' },
};

/* ---------------- how to clear codes on a real machine ---------------- */

export const CLEAR_RULES: readonly string[] = [
  'Read and write down every code first: SPN, FMI, occurrence count and whether it is active or stored. Clearing destroys the evidence.',
  'Repair the cause first. An active code cannot be cleared for good: while the condition is there the ECM sets it again within seconds, and this simulator does the same.',
  'Once the fault is repaired, an active code becomes inactive (stored) by itself, usually on the next check or key cycle, and its lamp goes out. Stored codes stay in the ECM\'s memory as history until they are cleared.',
  'Clear with the key ON and the engine stopped, unless the procedure says otherwise. Then start the engine and run it under the condition that set the code, to prove the repair.',
  'Disconnecting the battery does not clear the fault memory on most modern ECMs (it is kept in permanent memory) and can lose other settings. Do not use it to clear codes.',
  'Emissions (DPF / SCR) inducement codes and some protection codes can only be cleared after the repair, and on many machines only with the maker\'s service tool.',
];

export const CLEAR_METHODS: readonly { method: string; steps: string[] }[] = [
  {
    method: 'From the machine\'s display (service or diagnostic menu)',
    steps: [
      'Key ON, engine stopped.',
      'Open the menu and find the diagnostics or fault-code page. On many machines the clear function is in a service menu opened with a button sequence or a service password; the operator\'s or service manual gives it.',
      'Choose stored (logged) codes, then clear. Active codes cannot be cleared there while the fault is present.',
      'Key OFF, wait until the display and ECM shut down fully, key ON, and check the list again.',
    ],
  },
  {
    method: 'With a service tool on the diagnostic connector',
    steps: [
      'Key OFF. Connect the adapter to the machine\'s diagnostic connector and to the laptop, then key ON.',
      'Connect to the engine ECM and read the active and stored codes. Save or print the list.',
      'After the repair, use "clear active codes" and "clear stored codes" (on J1939 these are the DM11 and DM3 commands).',
      'Run the engine and read the codes again. A code that returns means the fault is still there.',
    ],
  },
  {
    method: 'When the fault clears itself',
    steps: [
      'Many codes go inactive by themselves once the fault is gone: the lamp goes out, but the code stays as history.',
      'Some ECMs remove such history after a number of fault-free starts; most keep it until it is cleared with a tool.',
      'A code that keeps coming back as inactive with a rising count is an intermittent fault: look for loose pins and chafed wires.',
    ],
  },
];

/* ---------------- check-kind for an FMI (same families as the code search) ---------------- */

export type DrawKind = 'ratiometric' | 'ntc' | 'magnetic' | 'solenoid' | 'can' | 'battery' | 'supply' | 'system';

/** Which circuit drawing best explains a code: from the simulator's own sensor if it is one, else from the FMI. */
export function drawKindFor(spn: number, fmi: number): DrawKind {
  const s = SENSORS.find((x) => x.spn === spn);
  if (s) return s.circuit === 'ratiometric' && [0, 1, 15, 16, 17, 18].includes(fmi) ? 'system' : s.circuit;
  if ([5, 6, 7].includes(fmi)) return 'solenoid';
  if ([8].includes(fmi)) return 'magnetic';
  if ([9, 19].includes(fmi)) return 'can';
  if ([3, 4, 2].includes(fmi)) return 'ratiometric';
  return 'system';
}

/** Simulator faults that raise this exact SPN/FMI (so a searched code can be loaded into the simulator). */
export function faultsForCode(spn: number, fmi: number): SimFault[] {
  return FAULTS.filter((f) => f.expect.some((e) => e.spn === spn && e.fmi === fmi));
}

/* ---------------- the simulator's own question search ---------------- */

const STOP = new Set(['the', 'a', 'an', 'is', 'my', 'and', 'or', 'to', 'of', 'on', 'in', 'it', 'why', 'what', 'how', 'do', 'does', 'i', 'when', 'with', 'for', 'at', 'from', 'machine', 'engine', 'code', 'codes', 'error', 'fault', 'keeps', 'will', 'not', 'can', 'this', 'that', 'there', 'after', 'be', 'me']);
export function tokens(q: string): string[] {
  return q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

export type Intent = 'clear' | 'meter' | 'none';
/** Does the question ask how to clear/erase codes, or how to use a meter? */
export function intentOf(q: string): Intent {
  const s = q.toLowerCase();
  if (/\b(clear|erase|delete|reset|remove|wipe)\b/.test(s)) return 'clear';
  if (/\b(multimeter|meter|measure|volts?|ohms?|resistance|probe|continuity)\b/.test(s)) return 'meter';
  return 'none';
}

/** Simulator faults ranked for a typed question. */
export function matchFaults(q: string, limit = 4): SimFault[] {
  const t = tokens(q);
  const s = q.toLowerCase();
  if (!t.length) return [];
  const scored = FAULTS.map((f) => {
    let score = 0;
    for (const w of f.words) if (s.includes(w)) score += 3 * w.split(' ').length;
    const hay = (f.title + ' ' + SENSOR_BY_ID[f.sensor].name).toLowerCase();
    for (const w of t) if (hay.includes(w)) score += 1;
    return { f, score };
  }).filter((x) => x.score >= 2).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.f);
}

/** System for a code known only by its words (maker codes with no SPN). */
export function systemForText(text: string): SystemId {
  const t = text.toLowerCase();
  const rules: [RegExp, SystemId][] = [
    [/\b(dpf|def|scr|nox|urea|doser|dosing|regen|particulate|aftertreatment|inducement|doc)\b/, 'aftertreatment'],
    [/\b(can|j1939|communication|datalink|data link|network|timeout|time out)\b/, 'network'],
    [/\b(oil pressure|oil level|lubricat)/, 'lubrication'],
    [/\b(coolant|radiator|overheat|water temp)/, 'cooling'],
    [/\b(transmission|clutch|gear|shift|torque converter|travel speed|axle)\b/, 'transmission'],
    [/\b(hydraulic|pump|pilot|boom|arm|bucket|swing|implement|epc|proportional valve)\b/, 'hydraulics'],
    [/\b(fuel|rail|injector|metering|water in fuel|lift pump)\b/, 'fuel'],
    [/\b(boost|turbo|intake|charge air|manifold|air filter|egr)\b/, 'air'],
    [/\b(crank|cam|speed sensor|engine speed|rotation speed|timing)\b/, 'speed'],
    [/\b(pedal|throttle|accelerator|dial)\b/, 'operator'],
    [/\b(battery|voltage|supply|alternator|charging|ecu|ecm|controller|power)\b/, 'electrical'],
  ];
  for (const [re, id] of rules) if (re.test(t)) return id;
  return 'machine';
}

/** Circuit drawing for a code known only by its words. */
export function drawKindForText(text: string): DrawKind {
  const t = text.toLowerCase();
  if (/\b(can|communication|datalink|data link|network|timeout)\b/.test(t)) return 'can';
  if (/\b(injector|solenoid|valve|relay|heater|actuator|coil)\b/.test(t)) return 'solenoid';
  if (/\b(speed sensor|crank|cam|rotation speed|pick ?up)\b/.test(t)) return 'magnetic';
  if (/\b(temperature|temp)\b/.test(t) && /\b(sensor|circuit|short|open|voltage)\b/.test(t)) return 'ntc';
  if (/\b(battery|alternator|charging)\b/.test(t)) return 'battery';
  if (/\b(sensor supply|reference voltage|5 ?v)\b/.test(t)) return 'supply';
  if (/\b(short|open|voltage|circuit|sensor)\b/.test(t)) return 'ratiometric';
  return 'system';
}
