/**
 * SAE J1939 decoder, LISTEN-ONLY (Generator Oracle Phase B, 2026-12-08).
 *
 * Reads what an engine ECU broadcasts on its CAN bus; nothing is transmitted. Covers any electronic engine
 * whose ECU speaks J1939 (the common standard for electronic diesel generator engines), whatever the make.
 *
 * Definitions:
 *  - J1939-21: 29-bit identifier (priority, EDP, DP, PF, PS, SA); PGN = PF < 240 ? DP:PF:00 : DP:PF:PS;
 *    transport protocol BAM: TP.CM PGN 60416 (control byte 32), TP.DT PGN 60160 (sequence + 7 bytes).
 *  - J1939-71: parameter positions and scaling (SPN 190, 110, 174, 175, 94, 100, 109, 111, 168, 167, 183, 247, 102, 105, 513).
 *  - J1939-73: DM1 (PGN 65226) lamp byte, DTC = SPN (19 bits) + FMI (5) + CM (1) + OC (7), version 4 layout (CM = 0).
 *  - Not-available / error values: 1-byte 0xFE (error) 0xFF (not available); 2-byte 0xFE00-0xFEFF error, 0xFF00-0xFFFF n/a;
 *    4-byte 0xFE000000+ error, 0xFF000000+ n/a.
 */
import { fmiName, SPN_NAMES } from '@/lib/generator-oracle/modbus/gencomm';

export interface CanFrame { id: number; data: number[] }
export interface IdParts { priority: number; pgn: number; sa: number; da: number | null }

export function parseId(id: number): IdParts {
  const priority = (id >>> 26) & 0x7;
  const edp = (id >>> 25) & 1, dp = (id >>> 24) & 1;
  const pf = (id >>> 16) & 0xff, ps = (id >>> 8) & 0xff, sa = id & 0xff;
  const base = (edp << 17) | (dp << 16) | (pf << 8);
  return pf < 240 ? { priority, pgn: base, sa, da: ps } : { priority, pgn: base | ps, sa, da: null };
}

export type Value = { value: number } | { status: 'not available' | 'error' };
const u8 = (d: number[], i: number) => d[i];
const u16 = (d: number[], i: number) => d[i] | (d[i + 1] << 8); // J1939 is little-endian
const u32 = (d: number[], i: number) => (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)) >>> 0;
function scale1(raw: number, res: number, off: number): Value {
  if (raw === 0xff) return { status: 'not available' };
  if (raw === 0xfe) return { status: 'error' };
  return { value: Math.round((raw * res + off) * 1000) / 1000 };
}
function scale2(raw: number, res: number, off: number): Value {
  if (raw >= 0xff00) return { status: 'not available' };
  if (raw >= 0xfe00) return { status: 'error' };
  return { value: Math.round((raw * res + off) * 1000) / 1000 };
}
function scale4(raw: number, res: number, off: number): Value {
  if (raw >= 0xff000000) return { status: 'not available' };
  if (raw >= 0xfe000000) return { status: 'error' };
  return { value: Math.round((raw * res + off) * 1000) / 1000 };
}

export interface Param { spn: number; label: string; unit: string; pgn: number; read: (d: number[]) => Value }
/** Byte positions below are 0-based (J1939-71 numbers bytes from 1). */
export const PARAMS: Param[] = [
  { spn: 190, label: 'Engine speed', unit: 'rpm', pgn: 61444, read: (d) => scale2(u16(d, 3), 0.125, 0) },
  { spn: 513, label: 'Actual engine torque', unit: '%', pgn: 61444, read: (d) => scale1(u8(d, 2), 1, -125) },
  { spn: 110, label: 'Coolant temperature', unit: '°C', pgn: 65262, read: (d) => scale1(u8(d, 0), 1, -40) },
  { spn: 174, label: 'Fuel temperature', unit: '°C', pgn: 65262, read: (d) => scale1(u8(d, 1), 1, -40) },
  { spn: 175, label: 'Oil temperature', unit: '°C', pgn: 65262, read: (d) => scale2(u16(d, 2), 0.03125, -273) },
  { spn: 94, label: 'Fuel delivery pressure', unit: 'kPa', pgn: 65263, read: (d) => scale1(u8(d, 0), 4, 0) },
  { spn: 100, label: 'Oil pressure', unit: 'kPa', pgn: 65263, read: (d) => scale1(u8(d, 3), 4, 0) },
  { spn: 109, label: 'Coolant pressure', unit: 'kPa', pgn: 65263, read: (d) => scale1(u8(d, 6), 2, 0) },
  { spn: 111, label: 'Coolant level', unit: '%', pgn: 65263, read: (d) => scale1(u8(d, 7), 0.4, 0) },
  { spn: 102, label: 'Boost pressure (intake manifold 1)', unit: 'kPa', pgn: 65270, read: (d) => scale1(u8(d, 1), 2, 0) },
  { spn: 105, label: 'Intake manifold 1 temperature', unit: '°C', pgn: 65270, read: (d) => scale1(u8(d, 2), 1, -40) },
  { spn: 167, label: 'Charging system potential', unit: 'V', pgn: 65271, read: (d) => scale2(u16(d, 2), 0.05, 0) },
  { spn: 168, label: 'Battery potential', unit: 'V', pgn: 65271, read: (d) => scale2(u16(d, 4), 0.05, 0) },
  { spn: 183, label: 'Fuel rate', unit: 'L/h', pgn: 65266, read: (d) => scale2(u16(d, 0), 0.05, 0) },
  { spn: 247, label: 'Engine total hours of operation', unit: 'h', pgn: 65253, read: (d) => scale4(u32(d, 0), 0.05, 0) },
];

const LAMP = ['Off', 'On', 'Undefined (10)', 'Not available'];
export interface Dtc { spn: number; fmi: number; oc: number; text: string }
export interface Dm1 { lamps: { malfunction: string; redStop: string; amberWarning: string; protect: string }; dtcs: Dtc[] }

/** DM1 payload (single frame or reassembled). A DTC of all zeros, or SPN 0 / FMI 0 / OC 0, means "no active DTC". */
export function decodeDm1(d: number[]): Dm1 {
  const b = d[0];
  const lamps = { malfunction: LAMP[(b >> 6) & 3], redStop: LAMP[(b >> 4) & 3], amberWarning: LAMP[(b >> 2) & 3], protect: LAMP[b & 3] };
  const dtcs: Dtc[] = [];
  for (let i = 2; i + 3 < d.length; i += 4) {
    const spn = d[i] | (d[i + 1] << 8) | ((d[i + 2] & 0xe0) << 11);
    const fmi = d[i + 2] & 0x1f;
    const oc = d[i + 3] & 0x7f;
    if (spn === 0 && fmi === 0) continue;
    if (spn === 0x7ffff && fmi === 31) continue; // padding / not available
    dtcs.push({ spn, fmi, oc, text: `SPN ${spn}${SPN_NAMES[spn] ? ` (${SPN_NAMES[spn]})` : ''} / FMI ${fmi}: ${fmiName(fmi)}` });
  }
  return { lamps, dtcs };
}

export const PGN_DM1 = 65226;
export const PGN_TP_CM = 60416;
export const PGN_TP_DT = 60160;

/** Reassembles BAM transfers (per source address) and dispatches complete messages. */
export class BamAssembler {
  private s = new Map<number, { pgn: number; size: number; packets: number; buf: number[]; next: number }>();
  /** Returns a complete { pgn, sa, data } when a BAM finishes, else null. */
  push(f: CanFrame): { pgn: number; sa: number; data: number[] } | null {
    const { pgn, sa, da } = parseId(f.id);
    if (pgn === PGN_TP_CM && f.data[0] === 32 && da === 255) {
      this.s.set(sa, { pgn: f.data[5] | (f.data[6] << 8) | (f.data[7] << 16), size: f.data[1] | (f.data[2] << 8), packets: f.data[3], buf: [], next: 1 });
      return null;
    }
    if (pgn === PGN_TP_DT) {
      const st = this.s.get(sa);
      if (!st) return null;
      if (f.data[0] !== st.next) { this.s.delete(sa); return null; } // lost packet: drop the transfer
      st.buf.push(...f.data.slice(1, 8));
      st.next++;
      if (st.next > st.packets) { this.s.delete(sa); return { pgn: st.pgn, sa, data: st.buf.slice(0, st.size) }; }
    }
    return null;
  }
}

/** Common source addresses (J1939 industry group 0 preferred addresses). */
export const SOURCE_NAMES: Record<number, string> = { 0: 'Engine #1', 1: 'Engine #2' };
