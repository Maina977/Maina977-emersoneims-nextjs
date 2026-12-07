/**
 * Training simulator for the live readers (Generator Oracle, 2026-12-08). Produces SIMULATED data in the exact
 * wire formats the real readers decode, so the whole chain (decode → findings → diagnosis → diagram) runs as it
 * would on a real set:
 *  - J1939 CAN frames (positions as lib/generator-oracle/j1939/decode.ts, checked against j1939.dbc);
 *  - DSE GenComm register maps (pages 3, 4, 7, 17, 154 as lib/generator-oracle/modbus/gencomm.ts);
 *  - gauge pressure traces for compression and injector pop tests.
 * Scenario figures are illustrative training values, not limits for any engine; the screens label them SIMULATED.
 */
import type { CanFrame } from '@/lib/generator-oracle/j1939/decode';
import { gencommAddress, PAGE154_7X } from '@/lib/generator-oracle/modbus/gencomm';
import { crc16 } from '@/lib/generator-oracle/modbus/rtu';

export type Scenario = 'normal' | 'overheat' | 'low-oil-pressure' | 'hunting' | 'mpu-fault';
export const SCENARIOS: Record<Scenario, string> = {
  normal: 'Normal running at steady load',
  overheat: 'Overheating: coolant temperature climbing',
  'low-oil-pressure': 'Low oil pressure',
  hunting: 'Governor hunting: speed swinging',
  'mpu-fault': 'Speed sensor (MPU) failure',
};

export interface SimState {
  rpm: number | null; desiredRpm: number; torquePct: number; loadPct: number;
  coolantC: number; oilKpa: number; oilC: number; fuelKpa: number; railMpa: number; fuelC: number; fuelLph: number;
  boostKpa: number; intakeC: number; turboRpm: number; exhaustC: number; airFilterKpa: number;
  batteryV: number; chargeV: number; hours: number; hz: number | null; voltsLN: number; amps: number;
  dtcs: { spn: number; fmi: number; oc: number }[]; redStop: boolean; amber: boolean;
}

/** Simulated state at time t seconds into the scenario. */
export function simState(s: Scenario, t: number): SimState {
  const w = Math.sin(t * 0.9) * 0.3 + Math.sin(t * 2.3) * 0.2; // small steady-state ripple
  let rpm: number | null = 1500 + w; // speed the MPU reports
  let coolant = 84 + Math.sin(t / 7) * 0.5, oil = 380 + w * 4;
  const dtcs: SimState['dtcs'] = [];
  let red = false, amber = false;
  if (s === 'hunting') rpm = 1500 + Math.sin(t * 1.1) * 45; // about a 6 s swing, visible at the 2 s sample rate
  if (s === 'overheat') {
    coolant = Math.min(112, 84 + t * 0.6);
    if (coolant >= 103) { dtcs.push({ spn: 110, fmi: coolant >= 108 ? 0 : 16, oc: 1 }); amber = true; red = coolant >= 108; }
  }
  if (s === 'low-oil-pressure') {
    oil = Math.max(60, 380 - t * 8);
    if (oil <= 150) { dtcs.push({ spn: 100, fmi: oil <= 100 ? 1 : 18, oc: 1 }); amber = true; red = oil <= 100; }
  }
  if (s === 'mpu-fault' && t > 6) { rpm = null; dtcs.push({ spn: 190, fmi: 8, oc: 2 }); amber = true; }
  const r = s === 'hunting' ? rpm! : 1500 + w; // true speed: an MPU failure loses the reading, not the engine speed
  return {
    rpm, desiredRpm: 1500, torquePct: 62, loadPct: 60,
    coolantC: round(coolant, 1), oilKpa: Math.round(oil / 4) * 4, oilC: round(95 + Math.sin(t / 9), 1),
    fuelKpa: 420, railMpa: round(140 + w * 2, 2), fuelC: 38, fuelLph: Math.round((38 + w) * 20) / 20 /* J1939 resolution 0.05 L/h */,
    boostKpa: 160, intakeC: 45, turboRpm: Math.round((82000 + w * 400) / 4) * 4, exhaustC: round(470 + w * 3, 1), airFilterKpa: 1.5,
    batteryV: 27.6, chargeV: 28.2, hours: 1234.5,
    hz: round((r / 1500) * 50, 1), voltsLN: round(230 + w * 0.6, 1), amps: 180,
    dtcs, redStop: red, amber,
  };
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const id = (pgn: number, sa = 0, prio = 6) => ((prio << 26) | (pgn << 8) | sa) >>> 0;
const ff = () => [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];
const p8 = (d: number[], i: number, v: number) => { d[i] = Math.max(0, Math.min(250, Math.round(v))); };
const p16 = (d: number[], i: number, raw: number) => { const v = Math.max(0, Math.min(0xfaff, Math.round(raw))); d[i] = v & 0xff; d[i + 1] = v >> 8; };
const p32 = (d: number[], i: number, raw: number) => { const v = Math.round(raw) >>> 0; d[i] = v & 0xff; d[i + 1] = (v >>> 8) & 0xff; d[i + 2] = (v >>> 16) & 0xff; d[i + 3] = (v >>> 24) & 0xff; };

/** J1939 frames (source address 0) for one moment of the scenario. */
export function simJ1939Frames(st: SimState): CanFrame[] {
  const eec1 = ff(); p8(eec1, 2, st.torquePct + 125);
  if (st.rpm == null) { eec1[3] = 0x00; eec1[4] = 0xfe; } else p16(eec1, 3, st.rpm / 0.125); // 0xFE00 = error indicator
  const eec2 = ff(); p8(eec2, 1, 60 / 0.4); p8(eec2, 2, st.loadPct);
  const eec3 = ff(); p16(eec3, 1, st.desiredRpm / 0.125);
  const et1 = ff(); p8(et1, 0, st.coolantC + 40); p8(et1, 1, st.fuelC + 40); p16(et1, 2, (st.oilC + 273) / 0.03125);
  const efl1 = ff(); p8(efl1, 0, st.fuelKpa / 4); p8(efl1, 3, st.oilKpa / 4); p8(efl1, 6, 120 / 2); p8(efl1, 7, 100 / 0.4);
  const efl2 = ff(); p16(efl2, 2, st.railMpa * 256);
  const ic1 = ff(); p8(ic1, 1, st.boostKpa / 2); p8(ic1, 2, st.intakeC + 40); p8(ic1, 3, 98 / 2); p8(ic1, 4, st.airFilterKpa / 0.05); p16(ic1, 5, (st.exhaustC + 273) / 0.03125);
  const tc = ff(); p8(tc, 0, 300 / 4); p16(tc, 1, st.turboRpm / 4);
  const vep = ff(); p16(vep, 2, st.chargeV / 0.05); p16(vep, 4, st.batteryV / 0.05);
  const lfe = ff(); p16(lfe, 0, st.fuelLph / 0.05);
  const hours = ff(); p32(hours, 0, st.hours / 0.05);
  const amb = ff(); p8(amb, 0, 84 / 0.5); p16(amb, 3, (24 + 273) / 0.03125); p8(amb, 5, 30 + 40);
  const frames: CanFrame[] = [
    { id: id(61444, 0, 3), data: eec1 }, { id: id(61443, 0, 3), data: eec2 }, { id: id(65247), data: eec3 },
    { id: id(65262), data: et1 }, { id: id(65263), data: efl1 }, { id: id(65243), data: efl2 }, { id: id(65270), data: ic1 },
    { id: id(65245), data: tc }, { id: id(65271), data: vep }, { id: id(65266), data: lfe }, { id: id(65253), data: hours }, { id: id(65269), data: amb },
  ];
  // DM1, single frame (one code) - lamps: bits 6-5 red stop, 4-3 amber warning.
  const dm1 = ff(); dm1[0] = (st.redStop ? 0x10 : 0) | (st.amber ? 0x04 : 0); dm1[1] = 0xff;
  const d = st.dtcs[0];
  if (d) { dm1[2] = d.spn & 0xff; dm1[3] = (d.spn >> 8) & 0xff; dm1[4] = ((d.spn >> 11) & 0xe0) | (d.fmi & 0x1f); dm1[5] = d.oc & 0x7f; }
  else { dm1[2] = 0; dm1[3] = 0; dm1[4] = 0; dm1[5] = 0; }
  frames.push({ id: id(65226), data: dm1 });
  return frames;
}

/** DSE GenComm register map (address → value) for one moment of the scenario. */
export function simGencomm(st: SimState): Map<number, number> {
  const m = new Map<number, number>();
  const put = (page: number, off: number, v: number) => m.set(gencommAddress(page, off), v & 0xffff);
  const put32 = (page: number, off: number, v: number) => { const u = Math.round(v) >>> 0; put(page, off, u >>> 16); put(page, off + 1, u & 0xffff); };
  for (let o = 0; o < 48; o++) put(4, o, 0xffff);
  put(4, 0, st.oilKpa); put(4, 1, Math.round(st.coolantC)); put(4, 2, Math.round(st.oilC)); put(4, 3, 72);
  put(4, 4, Math.round(st.chargeV * 10)); put(4, 5, Math.round(st.batteryV * 10));
  put(4, 6, st.rpm == null ? 0xfffc : Math.round(st.rpm)); // 0xFFFC = transducer fault sentinel
  put(4, 7, st.hz == null ? 0xfffc : Math.round(st.hz * 10));
  for (const o of [8, 10, 12]) put32(4, o, st.voltsLN * 10 + (o - 10) * 3);
  for (const o of [14, 16, 18]) put32(4, o, st.voltsLN * 10 * Math.sqrt(3));
  for (const o of [20, 22, 24]) put32(4, o, st.amps * 10); put32(4, 26, 0);
  for (const o of [28, 30, 32]) put32(4, o, st.voltsLN * st.amps * 0.9);
  put(4, 35, 0xffff);
  put(3, 0, 0); put(3, 1, 0); put32(3, 2, 0); put(3, 4, 1); put(3, 5, 0);
  put(3, 6, (st.redStop ? 1 << 12 : 0) | (st.amber ? 1 << 10 : 0));
  put32(7, 6, st.hours * 3600);
  put(17, 0, st.dtcs.length); put(17, 1, (st.redStop ? 1 : 0) << 12 | (st.amber ? 1 : 0) << 10);
  st.dtcs.slice(0, 10).forEach((d, i) => { put32(17, 2 + 5 * i, d.spn); put(17, 4 + 5 * i, d.fmi); put(17, 5 + 5 * i, d.oc); put(17, 6 + 5 * i, 0); });
  // Page 154: every listed alarm "not active" (1), then the scenario's alarms.
  const regs = new Array(19).fill(0xffff);
  const setNib = (name: string, code: number) => { const r = PAGE154_7X.find((x) => x[2] === name); if (r) regs[r[0]] = (regs[r[0]] & ~(0xf << (r[1] * 4))) | (code << (r[1] * 4)); };
  for (const [, , name] of PAGE154_7X) setNib(name, 1);
  if (st.dtcs.some((d) => d.spn === 110)) setNib('High coolant temperature', st.redStop ? 3 : 2);
  if (st.dtcs.some((d) => d.spn === 100)) setNib('Low oil pressure', st.redStop ? 3 : 2);
  if (st.rpm == null) setNib('Loss of magnetic pick up', 3);
  regs.forEach((v, o) => put(154, o, v));
  return m;
}

/** Reads `count` registers from a simulated map like a function-3 reply (unset registers read 0xFFFF). */
export const simRead = (m: Map<number, number>, address: number, count: number) => Array.from({ length: count }, (_, i) => m.get(address + i) ?? 0xffff);

/** Simulated compression readings (bar): cylinder `weak` about 30 % low. */
export const simCompressionPeak = (cyl: number, weak: number) => round((cyl === weak ? 19 : 28) + Math.sin(cyl * 1.7), 1);
/** Simulated gauge trace during one capture: rises to the peak with the check valve holding it. */
export const simGaugeTrace = (peak: number, t: number) => round(Math.min(peak, peak * (1 - Math.exp(-t * 1.5))), 2);

/** A complete Modbus RTU read reply (slave, function, byte count, data, CRC low/high) for a simulated register map,
 *  so simulated readings pass through the same frame parser as a real cable. */
export function simModbusReply(m: Map<number, number>, slave: number, address: number, count: number, fn: 3 | 4 = 3): number[] {
  const out = [slave, fn, count * 2];
  for (const v of simRead(m, address, count)) out.push((v >> 8) & 0xff, v & 0xff);
  const c = crc16(out);
  return [...out, c & 0xff, (c >> 8) & 0xff];
}

/** Simulated workshop test reading for cylinder/injector/element `n` (1-based), with item `weak` about 12-30 % low.
 *  Base units: bar (compression, injector opening), mm³/stroke (pump delivery). Illustrative values only. */
export function simTestValue(kind: 'compression' | 'injector-opening' | 'pump-delivery', n: number, weak: number): number {
  if (kind === 'compression') return simCompressionPeak(n, weak);
  if (kind === 'injector-opening') return round((n === weak ? 215 : 250) + Math.sin(n * 1.7) * 2, 1);
  return round((n === weak ? 52 : 60) + Math.sin(n * 1.7) * 0.6, 1);
}
/** Converts a simulated base-unit value to the unit chosen on screen (1 bar = 100 kPa = 0.1 MPa = 14.5038 psi). */
export function simToUnit(v: number, unit: string): number {
  const f: Record<string, number> = { bar: 1, kPa: 100, MPa: 0.1, psi: 14.5038, 'mm³/stroke': 1, 'ml/1000 strokes': 1 };
  return round(v * (f[unit] ?? 1), unit === 'MPa' ? 2 : 1);
}
