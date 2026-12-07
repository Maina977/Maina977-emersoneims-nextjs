/**
 * Deep Sea Electronics GenComm register map, READ-ONLY subset (Generator Oracle Phase B, 2026-12-08).
 *
 * Source: DSE "GenComm" Modbus specification, SP-228 Rev A (copy published by Winco:
 * wincogen.com/wp-content/uploads/PD/Spec_Sheets/Accessories/SP-228_ DSE7310-GENCOMM.pdf), read 2026-12-08:
 *  - section 8 note 1: register_address = page_number * 256 + register_offset; note 5: addresses start at 0;
 *  - note 15: 32-bit values have the most significant bits in the lower-addressed register;
 *  - note 8 (section 1): RS485 byte format 8 data bits, no parity, 2 stop bits; the 73xx family uses 1 stop bit;
 *  - section 6.1: function 3 reads; sentinel table (unimplemented, over/under range, transducer fault, ...);
 *  - 8.5 Page 3 (status), 8.6 Page 4 (basic instrumentation), 8.9 Page 7 (accumulated), 8.18 Page 17
 *    (J1939 active trouble codes, decoded).
 * J1939 FMI names: SAE J1939-73 Appendix A (cited by GenComm page 17 note 7). SPN names: SAE J1939-71.
 * Other makes (ComAp, SmartGen, Woodward, ...) use their own maps: this file covers GenComm only.
 */

export const gencommAddress = (page: number, offset: number) => page * 256 + offset;

export type Kind = 'u16' | 's16' | 'u32' | 's32';
export interface Field { key: string; label: string; offset: number; kind: Kind; scale: number; unit: string }

/** Sentinel meanings, from the GenComm sentinel table (same order for all four sizes). */
const SENTINELS = ['Unimplemented', 'Over measurable range', 'Under measurable range', 'Transducer fault', 'Bad data', 'High digital input', 'Low digital input', 'Reserved'];
const TOP: Record<Kind, number> = { u16: 0xffff, s16: 0x7fff, u32: 0xffffffff, s32: 0x7fffffff };

export type Reading = { value: number } | { sentinel: string };

/** Raw register words → value (scaled) or the GenComm sentinel meaning. */
export function decode(regs: number[], at: number, kind: Kind, scale: number): Reading {
  const raw = kind === 'u16' || kind === 's16' ? regs[at] : ((regs[at] << 16) >>> 0) + regs[at + 1];
  const top = TOP[kind];
  if (raw <= top && raw >= top - 7) return { sentinel: SENTINELS[top - raw] };
  let v = raw;
  if (kind === 's16' && raw >= 0x8000) v = raw - 0x10000;
  if (kind === 's32' && raw >= 0x80000000) v = raw - 0x100000000;
  return { value: Math.round(v * scale * 1000) / 1000 };
}

/** Page 4, offsets 0-47 (one read of 48 registers). Units as the specification states them. */
export const PAGE4_COUNT = 48;
export const PAGE4: Field[] = [
  { key: 'oilP', label: 'Oil pressure', offset: 0, kind: 'u16', scale: 1, unit: 'kPa' },
  { key: 'coolT', label: 'Coolant temperature', offset: 1, kind: 's16', scale: 1, unit: '°C' },
  { key: 'oilT', label: 'Oil temperature', offset: 2, kind: 's16', scale: 1, unit: '°C' },
  { key: 'fuel', label: 'Fuel level', offset: 3, kind: 'u16', scale: 1, unit: '%' },
  { key: 'chgV', label: 'Charge alternator voltage', offset: 4, kind: 'u16', scale: 0.1, unit: 'V' },
  { key: 'batV', label: 'Engine battery voltage', offset: 5, kind: 'u16', scale: 0.1, unit: 'V' },
  { key: 'rpm', label: 'Engine speed', offset: 6, kind: 'u16', scale: 1, unit: 'RPM' },
  { key: 'genHz', label: 'Generator frequency', offset: 7, kind: 'u16', scale: 0.1, unit: 'Hz' },
  { key: 'v1n', label: 'Generator L1-N voltage', offset: 8, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'v2n', label: 'Generator L2-N voltage', offset: 10, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'v3n', label: 'Generator L3-N voltage', offset: 12, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'v12', label: 'Generator L1-L2 voltage', offset: 14, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'v23', label: 'Generator L2-L3 voltage', offset: 16, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'v31', label: 'Generator L3-L1 voltage', offset: 18, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'i1', label: 'Generator L1 current', offset: 20, kind: 'u32', scale: 0.1, unit: 'A' },
  { key: 'i2', label: 'Generator L2 current', offset: 22, kind: 'u32', scale: 0.1, unit: 'A' },
  { key: 'i3', label: 'Generator L3 current', offset: 24, kind: 'u32', scale: 0.1, unit: 'A' },
  { key: 'iE', label: 'Generator earth current', offset: 26, kind: 'u32', scale: 0.1, unit: 'A' },
  { key: 'w1', label: 'Generator L1 watts', offset: 28, kind: 's32', scale: 1, unit: 'W' },
  { key: 'w2', label: 'Generator L2 watts', offset: 30, kind: 's32', scale: 1, unit: 'W' },
  { key: 'w3', label: 'Generator L3 watts', offset: 32, kind: 's32', scale: 1, unit: 'W' },
  { key: 'mainsHz', label: 'Mains frequency', offset: 35, kind: 'u16', scale: 0.1, unit: 'Hz' },
  { key: 'm1n', label: 'Mains L1-N voltage', offset: 36, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'm2n', label: 'Mains L2-N voltage', offset: 38, kind: 'u32', scale: 0.1, unit: 'V' },
  { key: 'm3n', label: 'Mains L3-N voltage', offset: 40, kind: 'u32', scale: 0.1, unit: 'V' },
];

/** Page 3 offsets 0-6. */
export const PAGE3_COUNT = 7;
export const CONTROL_MODES: Record<number, string> = {
  0: 'Stop mode', 1: 'Auto mode', 2: 'Manual mode', 3: 'Test on load mode',
  4: 'Auto with manual restore mode / Prohibit return', 5: 'User configuration mode', 6: 'Test off load mode', 7: 'Off mode',
  65535: 'Unimplemented',
};
/** Page 3 register 6 flags; GenComm numbers bits from 1 (16/16 = most significant). */
const FLAG_BITS: [number, string][] = [
  [16, 'Control unit not configured'], [14, 'Control unit failure'], [13, 'Shutdown alarm active'],
  [12, 'Electrical trip'], [11, 'Warning alarm active'], [7, 'Controlled shutdown alarm active'],
];
export function decodeStatus(regs: number[]) {
  const flags = FLAG_BITS.filter(([bit]) => (regs[6] >> (bit - 1)) & 1).map(([, name]) => name);
  return {
    manufacturerCode: regs[0],
    modelNumber: regs[1],
    serialNumber: ((regs[2] << 16) >>> 0) + regs[3],
    controlMode: CONTROL_MODES[regs[4]] ?? `Reserved code ${regs[4]}`,
    flags,
  };
}

/** Page 7 offsets 6-7: engine run time, seconds (32-bit). */
export const PAGE7_RUN_TIME_OFFSET = 6;

/** Page 17: register 0 count, 1 lamps, then 5 registers per trouble code. First 10 codes in one read. */
export const PAGE17_CODES_READ = 10;
export const PAGE17_COUNT = 2 + 5 * PAGE17_CODES_READ;
const LAMP = ['Off', 'On', 'Undefined', 'Unimplemented'];
const CODE_TYPES = ['J1939', 'Scania KW2000', 'MTU', 'Cummins Modbus'];

export const FMI_NAMES: Record<number, string> = {
  0: 'Data valid but above normal operational range, most severe level',
  1: 'Data valid but below normal operational range, most severe level',
  2: 'Data erratic, intermittent or incorrect',
  3: 'Voltage above normal, or shorted to high source',
  4: 'Voltage below normal, or shorted to low source',
  5: 'Current below normal or open circuit',
  6: 'Current above normal or grounded circuit',
  7: 'Mechanical system not responding or out of adjustment',
  8: 'Abnormal frequency or pulse width or period',
  9: 'Abnormal update rate',
  10: 'Abnormal rate of change',
  11: 'Root cause not known',
  12: 'Bad intelligent device or component',
  13: 'Out of calibration',
  14: 'Special instructions',
  15: 'Data valid but above normal operating range, least severe level',
  16: 'Data valid but above normal operating range, moderately severe level',
  17: 'Data valid but below normal operating range, least severe level',
  18: 'Data valid but below normal operating range, moderately severe level',
  19: 'Received network data in error',
  20: 'Data drifted high',
  21: 'Data drifted low',
  31: 'Condition exists',
};
export const fmiName = (fmi: number) => FMI_NAMES[fmi] ?? (fmi >= 22 && fmi <= 30 ? 'Reserved for SAE assignment' : 'Unknown');

/** A few common SPNs (SAE J1939-71). Anything else: see the engine maker's SPN list. */
export const SPN_NAMES: Record<number, string> = {
  91: 'Accelerator pedal position 1', 94: 'Engine fuel delivery pressure', 100: 'Engine oil pressure',
  102: 'Engine intake manifold 1 pressure (boost)', 105: 'Engine intake manifold 1 temperature', 110: 'Engine coolant temperature',
  111: 'Engine coolant level', 157: 'Engine injector metering rail 1 pressure', 158: 'Keyswitch battery potential',
  168: 'Battery potential / power input 1', 174: 'Engine fuel temperature 1', 175: 'Engine oil temperature 1', 190: 'Engine speed',
};

export interface TroubleCode { type: string; spn?: number; fmi?: number; oc?: number | null; code?: number; status?: number; occurrences?: number; text: string }
export function decodeTroubleCodes(regs: number[]) {
  const lampReg = regs[1];
  const lamps = {
    malfunction: LAMP[(lampReg >> 14) & 3], redStop: LAMP[(lampReg >> 12) & 3],
    amberWarning: LAMP[(lampReg >> 10) & 3], protect: LAMP[(lampReg >> 8) & 3],
  };
  const active = regs[0] === 0xffff ? 0 : Math.min(regs[0], 63);
  const codes: TroubleCode[] = [];
  for (let i = 0; i < Math.min(active, PAGE17_CODES_READ); i++) {
    const r = regs.slice(2 + 5 * i, 7 + 5 * i);
    const type = r[4];
    const first32 = ((r[0] << 16) >>> 0) + r[1];
    if (type === 0) {
      const spn = first32, fmi = r[2], oc = r[3] === 127 ? null : r[3];
      codes.push({ type: 'J1939', spn, fmi, oc, text: `SPN ${spn}${SPN_NAMES[spn] ? ` (${SPN_NAMES[spn]})` : ''} / FMI ${fmi}: ${fmiName(fmi)}` });
    } else {
      const t = CODE_TYPES[type] ?? `Type ${type}`;
      codes.push({ type: t, code: first32, status: r[2], occurrences: r[3], text: `${t} fault code ${first32} (status ${r[2]}, occurrences ${r[3]}): see the engine maker's fault code list` });
    }
  }
  return { active, lamps, codes, more: active > PAGE17_CODES_READ };
}

/**
 * Page 154 named alarm conditions, 72xx/73xx/61xx/74xx MKII family (SP-228 Rev A section 8.45; page 154 replaces
 * the old page 8 from the 72xx/73xx onwards). Rows: [register offset, nibble (3 = bits 13-16 ... 0 = bits 1-4), name],
 * generated from the specification text, unimplemented/reserved rows removed. Other families have other lists.
 */
export const PAGE154_7X: [number, number, string][] = [
  [1, 3, "Emergency stop"],
  [1, 2, "Low oil pressure"],
  [1, 1, "High coolant temperature"],
  [1, 0, "Low coolant temperature"],
  [2, 3, "Under speed"],
  [2, 2, "Over speed"],
  [2, 1, "Generator Under frequency"],
  [2, 0, "Generator Over frequency"],
  [3, 3, "Generator low voltage"],
  [3, 2, "Generator high voltage"],
  [3, 1, "Battery low voltage"],
  [3, 0, "Battery high voltage"],
  [4, 3, "Charge alternator failure"],
  [4, 2, "Fail to start"],
  [4, 1, "Fail to stop"],
  [4, 0, "Generator fail to close"],
  [5, 3, "Mains fail to close"],
  [5, 2, "Oil pressure sender fault"],
  [5, 1, "Loss of magnetic pick up"],
  [5, 0, "Magnetic pick up open circuit"],
  [6, 3, "Generator high current"],
  [6, 2, "Calibration lost"],
  [6, 1, "Low fuel level"],
  [6, 0, "CAN ECU Warning"],
  [7, 3, "CAN ECU Shutdown"],
  [7, 2, "CAN ECU Data fail"],
  [7, 1, "Low oil level switch"],
  [7, 0, "High temperature switch"],
  [8, 3, "Low fuel level switch"],
  [8, 2, "Expansion unit watchdog alarm"],
  [8, 1, "kW overload alarm"],
  [8, 0, "Negative phase sequence current alarm"],
  [9, 3, "Earth fault trip alarm"],
  [9, 2, "Generator phase rotation alarm"],
  [9, 1, "Auto Voltage Sense Fail"],
  [9, 0, "Maintenance alarm"],
  [10, 3, "Loading frequency alarm"],
  [10, 2, "Loading voltage alarm"],
  [10, 1, "Fuel usage running"],
  [10, 0, "Fuel usage stopped"],
  [11, 3, "Protections disabled"],
  [11, 2, "Protections blocked"],
  [11, 1, "Generator Short Circuit"],
  [11, 0, "Mains High Current"],
  [12, 3, "Mains Earth Fault"],
  [12, 2, "Mains Short Circuit"],
  [12, 1, "ECU protect"],
  [12, 0, "ECU Malfunction"],
  [13, 3, "ECU Information"],
  [13, 2, "ECU Shutdown"],
  [13, 1, "ECU Warning"],
  [13, 0, "ECU Electrical Trip"],
  [14, 3, "ECU After treatment"],
  [14, 2, "ECU Water In Fuel"],
  [14, 1, "Generator Reverse Power"],
  [14, 0, "Generator Positive VAr"],
  [15, 3, "Generator Negative VAr"],
  [15, 2, "LCD Heater Low Voltage"],
  [15, 1, "LCD Heater High Voltage"],
  [15, 0, "DEF Level Low"],
  [16, 3, "SCR Inducement"],
  [16, 2, "MSC Old version"],
  [16, 1, "MSC ID alarm"],
  [16, 0, "MSC failure"],
  [17, 3, "MSC priority Error"],
  [17, 2, "Fuel Sender open circuit"],
  [17, 1, "Over speed runaway"],
  [17, 0, "Over frequency run away"],
  [18, 3, "Coolant sensor open circuit"],
];

export const PAGE154_COUNT = 19; // offsets 0-18
/** Alarm condition codes (SP-228 Rev A, "Alarm condition codes"). */
export const ALARM_CONDITIONS: Record<number, string> = {
  0: 'Disabled', 1: 'Not active', 2: 'Warning', 3: 'Shutdown', 4: 'Electrical trip',
  8: 'Inactive indication', 9: 'Inactive indication', 10: 'Active indication', 15: 'Unimplemented',
};
export interface AlarmState { name: string; code: number; condition: string; active: boolean }
/** Every implemented named alarm with its condition; active = warning, shutdown, electrical trip or active indication. */
export function decodeAlarms154(regs: number[]): AlarmState[] {
  const out: AlarmState[] = [];
  for (const [reg, nib, name] of PAGE154_7X) {
    if (reg >= regs.length) continue;
    const code = (regs[reg] >> (nib * 4)) & 0xf;
    if (code === 15) continue;
    out.push({ name, code, condition: ALARM_CONDITIONS[code] ?? `Reserved code ${code}`, active: code >= 2 && code <= 4 || code === 10 });
  }
  return out;
}
