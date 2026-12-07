/**
 * slcan (Lawicel serial-line CAN) ASCII protocol, LISTEN-ONLY use (Generator Oracle Phase B, 2026-12-08).
 * Used by USB-CAN adapters such as CANable / USBtin over a virtual serial port.
 *
 * Commands sent: "C\r" close, "Sn\r" bit rate, "L\r" open in listen-only mode. "O\r" (normal open, which
 * acknowledges and can transmit) and the transmit commands "t"/"T" are never sent by this module.
 * Received extended frame: "T" + 8 hex id + 1 hex DLC + 2 hex per byte [+ 4 hex timestamp] + "\r".
 * Standard frame: "t" + 3 hex id + DLC + data. J1939 uses extended frames only.
 */
import type { CanFrame } from './decode';

/** slcan bit-rate codes. J1939-11/-15: 250 kbit/s; J1939-14: 500 kbit/s. */
export const BITRATE_CODES: Record<number, string> = { 125000: 'S4', 250000: 'S5', 500000: 'S6', 1000000: 'S8' };

/** The exact command sequence to start listening. Nothing here can transmit a CAN frame. */
export function listenOnlyCommands(bitrate: number): string[] {
  const code = BITRATE_CODES[bitrate];
  if (!code) throw new Error('Unsupported bit rate');
  return ['C\r', `${code}\r`, 'L\r'];
}
export const CLOSE_COMMAND = 'C\r';

/** Splits incoming text into complete lines and parses extended frames; returns frames and the unfinished tail. */
export function parseSlcan(buffer: string): { frames: CanFrame[]; rest: string } {
  const frames: CanFrame[] = [];
  const parts = buffer.split('\r');
  const rest = parts.pop() ?? '';
  for (const raw of parts) {
    const line = raw.replace(/^[\x07\n]+/, '');
    if (line[0] !== 'T' || line.length < 10) continue;
    const id = parseInt(line.slice(1, 9), 16);
    const dlc = parseInt(line[9], 16);
    if (!Number.isFinite(id) || !(dlc >= 0 && dlc <= 8) || line.length < 10 + 2 * dlc) continue;
    const data: number[] = [];
    for (let i = 0; i < dlc; i++) data.push(parseInt(line.slice(10 + 2 * i, 12 + 2 * i), 16));
    if (data.some((b) => !Number.isFinite(b))) continue;
    frames.push({ id: id & 0x1fffffff, data });
  }
  return { frames, rest };
}
