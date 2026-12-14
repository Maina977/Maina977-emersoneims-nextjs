/**
 * SAE J1939 diagnostic REQUESTS for the two-way machine reader (2026-12-14).
 *
 * The listen-only reader (lib/generator-oracle/j1939) never transmits. This module adds the few frames a
 * diagnostic service tool is allowed to send, and nothing else:
 *  - Address claim (PGN 60928) for source address 249, the J1939 preferred address of
 *    "Off-board diagnostic-service tool #1" (NAME function 129, industry group 0, function instance 0,
 *    ECU instance 0: ISOBUS address registry entry for SA 249).
 *  - Request (PGN 59904, 3 data bytes = requested PGN, little-endian) sent to ONE ECU address for:
 *      DM2  (PGN 65227) previously active (stored / history) DTCs,
 *      DM11 (PGN 65235) clear / reset of ACTIVE DTCs,
 *      DM3  (PGN 65228) clear / reset of PREVIOUSLY ACTIVE DTCs.
 *    J1939-73: an ECU addressed directly answers DM3 / DM11 with an Acknowledgement (PGN 59392).
 *  - Acknowledgement parsing (PGN 59392): byte 1 control (0 ACK, 1 NACK, 2 access denied, 3 cannot respond),
 *    byte 2 group function, bytes 6-8 the acknowledged PGN (layout as in the public J1939 DBC, message ACKM).
 *
 * Frame identifier (J1939-21): priority (3 bits) | EDP | DP | PF (8) | PS (8) | SA (8). Request PF = 0xEA,
 * address claim PF = 0xEE, both PDU1 (PS = destination address).
 */
import { parseId, type CanFrame } from '@/lib/generator-oracle/j1939/decode';
import { BITRATE_CODES } from '@/lib/generator-oracle/j1939/slcan';

export const TOOL_SA = 249;
export const PGN_REQUEST = 59904;
export const PGN_ACK = 59392;
export const PGN_ADDRESS_CLAIM = 60928;
export const PGN_DM2 = 65227;
export const PGN_DM3 = 65228;
export const PGN_DM11 = 65235;
export const GLOBAL = 255;

export function makeId(priority: number, pgn: number, da: number, sa: number): number {
  const dp = (pgn >> 16) & 1;
  const pf = (pgn >> 8) & 0xff;
  const ps = pf < 240 ? da & 0xff : pgn & 0xff;
  return (((priority & 7) << 26) | (dp << 24) | (pf << 16) | (ps << 8) | (sa & 0xff)) >>> 0;
}

/** Request for `pgn`, addressed to `da` (priority 6, as J1939-21 recommends for requests). */
export function buildRequest(pgn: number, da: number, sa = TOOL_SA): CanFrame {
  return { id: makeId(6, PGN_REQUEST, da, sa), data: [pgn & 0xff, (pgn >> 8) & 0xff, (pgn >> 16) & 0xff] };
}

/**
 * 64-bit NAME, little-endian bytes. Bit layout (public J1939 DBC, message ACL): identity 0-20, manufacturer
 * code 21-31, ECU instance 32-34, function instance 35-39, function 40-47, reserved 48, vehicle system 49-55,
 * vehicle system instance 56-59, industry group 60-62, arbitrary address capable 63.
 */
export function buildToolName(identity: number): number[] {
  const id = identity & 0x1fffff; // 21 bits
  const manufacturer = 0; // no SAE-assigned manufacturer code
  const lo = (id | (manufacturer << 21)) >>> 0;
  const ecuInstance = 0, functionInstance = 0, fn = 129, vehicleSystem = 0, vsInstance = 0, industryGroup = 0, aac = 0;
  const hi = ((ecuInstance & 7) | ((functionInstance & 31) << 3) | ((fn & 0xff) << 8) | ((vehicleSystem & 0x7f) << 17) | ((vsInstance & 15) << 24) | ((industryGroup & 7) << 28) | ((aac & 1) << 31)) >>> 0;
  return [lo & 0xff, (lo >>> 8) & 0xff, (lo >>> 16) & 0xff, (lo >>> 24) & 0xff, hi & 0xff, (hi >>> 8) & 0xff, (hi >>> 16) & 0xff, (hi >>> 24) & 0xff];
}

export function buildAddressClaim(identity: number, sa = TOOL_SA): CanFrame {
  return { id: makeId(6, PGN_ADDRESS_CLAIM, GLOBAL, sa), data: buildToolName(identity) };
}

/** NAME as an unsigned 64-bit value for arbitration: the LOWER value has priority. */
export function nameValue(bytes: number[]): bigint {
  let v = BigInt(0);
  for (let i = 7; i >= 0; i--) v = (v << BigInt(8)) | BigInt(bytes[i] & 0xff);
  return v;
}

export type AckControl = 'ACK' | 'NACK' | 'Access denied' | 'Cannot respond' | 'Unknown';
const CONTROL: AckControl[] = ['ACK', 'NACK', 'Access denied', 'Cannot respond'];
export interface Ack { control: AckControl; code: number; pgn: number; from: number; to: number | null }

export function parseAck(f: CanFrame): Ack | null {
  const p = parseId(f.id);
  if (p.pgn !== PGN_ACK || f.data.length < 8) return null;
  const code = f.data[0];
  return { control: CONTROL[code] ?? 'Unknown', code, pgn: f.data[5] | (f.data[6] << 8) | (f.data[7] << 16), from: p.sa, to: p.da };
}

/** What an ACK / NACK to a clear request means for the technician, in plain words. */
export function clearOutcome(ack: Ack | null, what: 'active' | 'stored'): { ok: boolean; text: string } {
  const label = what === 'active' ? 'active fault codes (DM11)' : 'stored / history fault codes (DM3)';
  if (!ack) return { ok: false, text: `No answer from the ECU to the clear request for ${label} within 2 s. Nothing is known to be cleared. Check that the ECU address is right, the ignition is on and the adapter is in two-way mode.` };
  if (ack.control === 'ACK') return { ok: true, text: `The ECU acknowledged: ${label} cleared. Read the codes again: a code that returns at once is still present and must be repaired.` };
  if (ack.control === 'Access denied') return { ok: false, text: `The ECU refused (access denied). This engine only clears ${label} from the maker's licensed service tool with its security access.` };
  if (ack.control === 'Cannot respond') return { ok: false, text: `The ECU cannot clear ${label} now (busy or conditions not met, often the engine must be stopped with the ignition on). Try again with the engine stopped.` };
  return { ok: false, text: `The ECU answered NACK: it does not support clearing ${label} by the standard request. Use the maker's service tool for this engine.` };
}

/** slcan commands to open the adapter in NORMAL mode (acknowledges and can transmit). Used only after the user turns on two-way mode. */
export function twoWayCommands(bitrate: number): string[] {
  const code = BITRATE_CODES[bitrate];
  if (!code) throw new Error('Unsupported bit rate');
  return ['C\r', `${code}\r`, 'O\r'];
}

/** slcan extended-frame transmit line: "T" + 8 hex id + DLC + 2 hex per byte + CR. */
export function slcanTransmit(f: CanFrame): string {
  const hex = (n: number, w: number) => n.toString(16).toUpperCase().padStart(w, '0');
  return `T${hex(f.id & 0x1fffffff, 8)}${f.data.length}${f.data.map((b) => hex(b & 0xff, 2)).join('')}\r`;
}
