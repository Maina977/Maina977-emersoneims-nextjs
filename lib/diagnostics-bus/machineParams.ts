/**
 * Extra J1939 parameters for plant, tractors and boats (2026-12-14), on top of the engine set in
 * lib/generator-oracle/j1939/decode.ts (PARAMS).
 *
 * Every SPN number, byte position and scaling below was checked on 2026-12-14 against the public J1939 DBC
 * shipped with the dbcc crate (examples/j1939.dbc, v2.2.1): signal start bit / length / factor / offset and the
 * BA_ "SPN" attribute for each signal. Messages: TRF1 (PGN 65272), DD (65276), CCVS (65265), VF (65128),
 * TI1 (65110), ATS1 (64891), LFC (65257), IO (65244), VEP1 (65271).
 */
import { PARAMS, type Param, type Value } from '@/lib/generator-oracle/j1939/decode';

const u8 = (d: number[], i: number) => d[i];
const u16 = (d: number[], i: number) => d[i] | (d[i + 1] << 8);
const u32 = (d: number[], i: number) => (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)) >>> 0;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
function s1(raw: number, res: number, off: number): Value {
  if (raw === 0xff) return { status: 'not available' };
  if (raw === 0xfe) return { status: 'error' };
  return { value: r3(raw * res + off) };
}
function s2(raw: number, res: number, off: number): Value {
  if (raw >= 0xff00) return { status: 'not available' };
  if (raw >= 0xfe00) return { status: 'error' };
  return { value: r3(raw * res + off) };
}
function s4(raw: number, res: number, off: number): Value {
  if (raw >= 0xff000000) return { status: 'not available' };
  if (raw >= 0xfe000000) return { status: 'error' };
  return { value: r3(raw * res + off) };
}

export const MACHINE_PARAMS: Param[] = [
  // TRF1, PGN 65272
  { spn: 177, label: 'Transmission oil temperature', unit: '°C', pgn: 65272, group: 'Transmission', read: (d) => s2(u16(d, 4), 0.03125, -273) },
  { spn: 127, label: 'Transmission oil pressure', unit: 'kPa', pgn: 65272, group: 'Transmission', read: (d) => s1(u8(d, 3), 16, 0) },
  { spn: 124, label: 'Transmission oil level', unit: '%', pgn: 65272, group: 'Transmission', read: (d) => s1(u8(d, 1), 0.4, 0) },
  { spn: 126, label: 'Transmission filter differential pressure', unit: 'kPa', pgn: 65272, group: 'Transmission', read: (d) => s1(u8(d, 2), 2, 0) },
  { spn: 123, label: 'Clutch pressure', unit: 'kPa', pgn: 65272, group: 'Transmission', read: (d) => s1(u8(d, 0), 16, 0) },
  // VF, PGN 65128
  { spn: 1638, label: 'Hydraulic oil temperature', unit: '°C', pgn: 65128, group: 'Hydraulics', read: (d) => s1(u8(d, 0), 1, -40) },
  { spn: 2602, label: 'Hydraulic oil level', unit: '%', pgn: 65128, group: 'Hydraulics', read: (d) => s1(u8(d, 2), 0.4, 0) },
  // DD, PGN 65276
  { spn: 96, label: 'Fuel level', unit: '%', pgn: 65276, group: 'Fuel system (pump and injection)', read: (d) => s1(u8(d, 1), 0.4, 0) },
  { spn: 95, label: 'Fuel filter differential pressure', unit: 'kPa', pgn: 65276, group: 'Fuel system (pump and injection)', read: (d) => s1(u8(d, 2), 2, 0) },
  { spn: 99, label: 'Oil filter differential pressure', unit: 'kPa', pgn: 65276, group: 'Lubrication', read: (d) => s1(u8(d, 3), 0.5, 0) },
  // LFC, PGN 65257 and IO, PGN 65244
  { spn: 250, label: 'Engine total fuel used', unit: 'L', pgn: 65257, group: 'Engine operation', read: (d) => s4(u32(d, 4), 0.5, 0) },
  { spn: 235, label: 'Engine total idle hours', unit: 'h', pgn: 65244, group: 'Engine operation', read: (d) => s4(u32(d, 4), 0.05, 0) },
  // CCVS, PGN 65265
  { spn: 84, label: 'Wheel-based (travel) speed', unit: 'km/h', pgn: 65265, group: 'Travel', read: (d) => s2(u16(d, 1), 0.00390625, 0) },
  // TI1, PGN 65110 (DEF = diesel exhaust fluid tank)
  { spn: 1761, label: 'DEF (diesel exhaust fluid) tank level', unit: '%', pgn: 65110, group: 'Exhaust aftertreatment (DPF / SCR)', read: (d) => s1(u8(d, 0), 0.4, 0) },
  { spn: 3031, label: 'DEF (diesel exhaust fluid) tank temperature', unit: '°C', pgn: 65110, group: 'Exhaust aftertreatment (DPF / SCR)', read: (d) => s1(u8(d, 1), 1, -40) },
  // ATS1, PGN 64891
  { spn: 3719, label: 'DPF soot load', unit: '%', pgn: 64891, group: 'Exhaust aftertreatment (DPF / SCR)', read: (d) => s1(u8(d, 0), 1, 0) },
  { spn: 3720, label: 'DPF ash load', unit: '%', pgn: 64891, group: 'Exhaust aftertreatment (DPF / SCR)', read: (d) => s1(u8(d, 1), 1, 0) },
  // VEP1, PGN 65271
  { spn: 115, label: 'Alternator current', unit: 'A', pgn: 65271, group: 'Electrical (engine)', read: (d) => s1(u8(d, 1), 1, 0) },
];

/** Engine set + machine set: everything the two-way reader decodes. */
export const ALL_PARAMS: Param[] = [...PARAMS, ...MACHINE_PARAMS];
export const ALL_GROUPS = [...new Set(ALL_PARAMS.map((p) => p.group))];
