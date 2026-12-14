/**
 * NMEA 2000 decoder for boat engines, LISTEN side (2026-12-14).
 *
 * NMEA 2000 runs on CAN at 250 kbit/s with the same 29-bit identifier as J1939 (parseId works unchanged).
 * Field positions, resolutions and lookup tables were checked on 2026-12-14 against the open canboat
 * database (docs/canboat.json, schema 2.9.0): PGN 127488 Engine Parameters, Rapid Update (single frame),
 * 127489 Engine Parameters, Dynamic (fast packet, 26 bytes), 127493 Transmission Parameters, Dynamic,
 * 127505 Fluid Level, 127508 Battery Status; lookups ENGINE_STATUS_1, ENGINE_STATUS_2, TRANSMISSION_STATUS_1,
 * TANK_TYPE, GEAR_STATUS, ENGINE_INSTANCE.
 *
 * Special values: the top three raw codes of a field are not data (all ones = not available, all ones minus 1
 * = error / out of range, minus 2 = reserved). Fast packet: frame 0 = [seq<<5 | 0, total length, 6 data bytes],
 * frame n = [seq<<5 | n, 7 data bytes].
 */
import { parseId, type CanFrame, type Value } from '@/lib/generator-oracle/j1939/decode';

export const N2K_PGNS = { ENGINE_RAPID: 127488, ENGINE_DYNAMIC: 127489, TRANSMISSION: 127493, FLUID_LEVEL: 127505, BATTERY: 127508 } as const;
const FAST = new Set<number>([N2K_PGNS.ENGINE_DYNAMIC]);

export const ENGINE_STATUS_1 = ['Check engine', 'Over temperature', 'Low oil pressure', 'Low oil level', 'Low fuel pressure', 'Low system voltage', 'Low coolant level', 'Water flow', 'Water in fuel', 'Charge indicator', 'Preheat indicator', 'High boost pressure', 'Rev limit exceeded', 'EGR system', 'Throttle position sensor', 'Emergency stop'];
export const ENGINE_STATUS_2 = ['Warning level 1', 'Warning level 2', 'Power reduction', 'Maintenance needed', 'Engine communication error', 'Sub or secondary throttle', 'Neutral start protect', 'Engine shutting down'];
export const TRANSMISSION_STATUS_1 = ['Check transmission', 'Over temperature', 'Low oil pressure', 'Low oil level', 'Sail drive'];
export const TANK_TYPE = ['Fuel', 'Water', 'Grey water', 'Live well', 'Oil', 'Black water'];
export const GEAR = ['Forward', 'Neutral', 'Reverse'];
export const engineName = (i: number) => (i === 0 ? 'Engine 0 (single, or port of two)' : i === 1 ? 'Engine 1 (starboard of two)' : `Engine ${i}`);

const u16 = (d: number[], i: number) => d[i] | (d[i + 1] << 8);
const i16 = (d: number[], i: number) => { const v = u16(d, i); return v >= 0x8000 ? v - 0x10000 : v; };
const u32 = (d: number[], i: number) => (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)) >>> 0;
const r2 = (n: number) => Math.round(n * 100) / 100;
const nu16 = (raw: number, k: number, off = 0): Value => (raw === 0xffff ? { status: 'not available' } : raw >= 0xfffd ? { status: 'error' } : { value: r2(raw * k + off) });
const ni16 = (raw: number, k: number): Value => (raw === 0x7fff ? { status: 'not available' } : raw >= 0x7ffd ? { status: 'error' } : { value: r2(raw * k) });
const ni8 = (raw: number): Value => { const v = raw >= 0x80 ? raw - 0x100 : raw; return v === 0x7f ? { status: 'not available' } : v >= 0x7d ? { status: 'error' } : { value: v }; };
const nu32 = (raw: number, k: number): Value => (raw === 0xffffffff ? { status: 'not available' } : raw >= 0xfffffffd ? { status: 'error' } : { value: r2(raw * k) });
const K = -273.15;

export interface N2kReading { key: string; label: string; unit: string; value: Value; group: string }
export interface N2kAlarms { instance: number; active: string[] }

/** Reassembles fast-packet PGNs per (source, PGN, sequence). */
export class FastPacketAssembler {
  private s = new Map<string, { size: number; buf: number[]; next: number }>();
  push(f: CanFrame): { pgn: number; sa: number; data: number[] } | null {
    const { pgn, sa } = parseId(f.id);
    if (!FAST.has(pgn)) return f.data.length ? { pgn, sa, data: f.data } : null;
    const seq = f.data[0] >> 5, n = f.data[0] & 0x1f, key = `${sa}:${pgn}:${seq}`;
    if (n === 0) {
      const size = f.data[1];
      const st = { size, buf: f.data.slice(2, 8), next: 1 };
      if (st.buf.length >= size) return { pgn, sa, data: st.buf.slice(0, size) };
      this.s.set(key, st);
      return null;
    }
    const st = this.s.get(key);
    if (!st || n !== st.next) { this.s.delete(key); return null; } // lost frame: drop the message
    st.buf.push(...f.data.slice(1, 8));
    st.next++;
    if (st.buf.length >= st.size) { this.s.delete(key); return { pgn, sa, data: st.buf.slice(0, st.size) }; }
    return null;
  }
}

/** Decodes one complete NMEA 2000 message into readings and (for engines / gearboxes) active alarm names. */
export function decodeN2k(pgn: number, d: number[]): { readings: N2kReading[]; alarms?: N2kAlarms } | null {
  if (pgn === N2K_PGNS.ENGINE_RAPID && d.length >= 6) {
    const e = d[0], g = engineName(e);
    return { readings: [
      { key: `e${e}:rpm`, label: 'Engine speed', unit: 'rpm', value: nu16(u16(d, 1), 0.25), group: g },
      { key: `e${e}:boost`, label: 'Boost pressure', unit: 'kPa', value: nu16(u16(d, 3), 0.1), group: g },
      { key: `e${e}:trim`, label: 'Tilt / trim', unit: '%', value: ni8(d[5]), group: g },
    ] };
  }
  if (pgn === N2K_PGNS.ENGINE_DYNAMIC && d.length >= 26) {
    const e = d[0], g = engineName(e);
    const st1 = u16(d, 20), st2 = u16(d, 22);
    const active = [
      ...ENGINE_STATUS_1.filter((_, b) => st1 !== 0xffff && (st1 >> b) & 1),
      ...ENGINE_STATUS_2.filter((_, b) => st2 !== 0xffff && (st2 >> b) & 1),
    ];
    return {
      readings: [
        { key: `e${e}:oilp`, label: 'Oil pressure', unit: 'kPa', value: nu16(u16(d, 1), 0.1), group: g },
        { key: `e${e}:oilt`, label: 'Oil temperature', unit: '°C', value: nu16(u16(d, 3), 0.1, K), group: g },
        { key: `e${e}:cool`, label: 'Engine (coolant) temperature', unit: '°C', value: nu16(u16(d, 5), 0.01, K), group: g },
        { key: `e${e}:alt`, label: 'Alternator potential', unit: 'V', value: ni16(i16(d, 7), 0.01), group: g },
        { key: `e${e}:fuel`, label: 'Fuel rate', unit: 'L/h', value: ni16(i16(d, 9), 0.1), group: g },
        { key: `e${e}:hours`, label: 'Total engine hours', unit: 'h', value: ((v) => ('value' in v ? { value: r2(v.value / 3600) } : v))(nu32(u32(d, 11), 1)), group: g },
        { key: `e${e}:coolp`, label: 'Coolant pressure', unit: 'kPa', value: nu16(u16(d, 15), 0.1), group: g },
        { key: `e${e}:fuelp`, label: 'Fuel pressure', unit: 'kPa', value: nu16(u16(d, 17), 1), group: g },
        { key: `e${e}:load`, label: 'Engine load', unit: '%', value: ni8(d[24]), group: g },
        { key: `e${e}:torque`, label: 'Engine torque', unit: '%', value: ni8(d[25]), group: g },
      ],
      alarms: { instance: e, active },
    };
  }
  if (pgn === N2K_PGNS.TRANSMISSION && d.length >= 7) {
    const e = d[0], g = `Gearbox ${e}`;
    const gear = d[1] & 3, st = d[6];
    return {
      readings: [
        { key: `t${e}:gear`, label: 'Gear', unit: '', value: gear === 3 ? { status: 'not available' } : { value: gear }, group: g },
        { key: `t${e}:oilp`, label: 'Gearbox oil pressure', unit: 'kPa', value: nu16(u16(d, 2), 0.1), group: g },
        { key: `t${e}:oilt`, label: 'Gearbox oil temperature', unit: '°C', value: nu16(u16(d, 4), 0.1, K), group: g },
      ],
      alarms: { instance: 100 + e, active: st === 0xff ? [] : TRANSMISSION_STATUS_1.filter((_, b) => (st >> b) & 1).map((n) => `Gearbox: ${n}`) },
    };
  }
  if (pgn === N2K_PGNS.FLUID_LEVEL && d.length >= 7) {
    const inst = d[0] & 0x0f, type = d[0] >> 4;
    const name = `${TANK_TYPE[type] ?? `Tank type ${type}`} tank ${inst}`;
    const lvl = i16(d, 1);
    return { readings: [
      { key: `f${type}:${inst}:lvl`, label: `${name} level`, unit: '%', value: lvl === 0x7fff ? { status: 'not available' } : lvl >= 0x7ffd ? { status: 'error' } : { value: r2(lvl * 0.004) }, group: 'Tanks' },
      { key: `f${type}:${inst}:cap`, label: `${name} capacity`, unit: 'L', value: nu32(u32(d, 3), 0.1), group: 'Tanks' },
    ] };
  }
  if (pgn === N2K_PGNS.BATTERY && d.length >= 7) {
    const b = d[0];
    return { readings: [
      { key: `b${b}:v`, label: `Battery ${b} voltage`, unit: 'V', value: ni16(i16(d, 1), 0.01), group: 'Batteries' },
      { key: `b${b}:a`, label: `Battery ${b} current`, unit: 'A', value: ni16(i16(d, 3), 0.1), group: 'Batteries' },
      { key: `b${b}:t`, label: `Battery ${b} temperature`, unit: '°C', value: nu16(u16(d, 5), 0.01, K), group: 'Batteries' },
    ] };
  }
  return null;
}

/** What each NMEA 2000 engine alarm usually points to and what to check first (our own guidance). */
export const N2K_ALARM_CHECKS: Record<string, string> = {
  'Over temperature': 'Check raw-water intake strainer and seacock, impeller (vanes), heat-exchanger tubes, coolant level and thermostat. Stop the engine if the temperature keeps rising.',
  'Low oil pressure': 'Stop the engine. Check the oil level and grade, then confirm with a mechanical gauge before trusting the sender; a low reading on both means a lubrication fault.',
  'Low oil level': 'Check the dipstick on level ground with the engine stopped; look for leaks and oil in the bilge.',
  'Low fuel pressure': 'Check the tank level and pickup, primary filter / water separator, lift pump and air leaks on the suction side.',
  'Low system voltage': 'Measure the battery at rest (about 12.6 V / 25.2 V charged) and charging (13.8-14.4 V / 27.6-28.8 V); check alternator belt, terminals and main cable connections.',
  'Low coolant level': 'With the engine cold, check the header tank and look for leaks at hoses, the pump seal and the heat exchanger.',
  'Water flow': 'Raw-water flow fault: check the seacock is open, the strainer is clear and the impeller is intact; look at the exhaust outlet for water.',
  'Water in fuel': 'Drain the water separator bowl and inspect the tank for water; replace the filter element if contaminated.',
  'Charge indicator': 'Charging fault: check the alternator belt, the D+ / excitation wire, the output terminal and the battery switch.',
  'High boost pressure': 'Check the turbo wastegate / actuator and the boost sensor and its hose; compare with the engine data.',
  'Rev limit exceeded': 'Check the propeller pitch and the hull and running gear, and for a throttle or governor fault.',
  'EGR system': 'Read the engine fault codes with the J1939 tab: the EGR alarm comes with an SPN that names the failed part.',
  'Throttle position sensor': 'Check the throttle sensor connector and supply; read the engine fault codes for the SPN.',
  'Emergency stop': 'An emergency stop is active: check the stop buttons, the lanyard switch and the stop circuit before restarting.',
  'Power reduction': 'The engine has derated itself: read the active fault codes on the J1939 tab to see why.',
  'Engine shutting down': 'The engine is shutting itself down: read the active fault codes on the J1939 tab and do not restart until the cause is found.',
  'Maintenance needed': 'Service is due or a monitored condition needs attention: check the service record and the engine display.',
  'Engine communication error': 'Check the engine network: both 120 ohm terminators (about 60 ohm across CAN-H/CAN-L with power off), power to the backbone and the drop cables.',
};
