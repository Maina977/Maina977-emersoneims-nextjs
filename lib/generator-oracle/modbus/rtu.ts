/**
 * Modbus RTU framing, READ-ONLY (Generator Oracle Phase B, 2026-12-08).
 *
 * Only function 3 (Read Holding Registers) is built. No write function (5, 6, 15, 16) exists in this
 * module, by design: the Oracle reads a controller, it never changes its settings or sends commands.
 *
 * Sources: Modbus over Serial Line V1.02 (modbus.org): RTU frame, CRC-16 (polynomial 0xA001 reflected,
 * initial 0xFFFF, low byte sent first); Modbus Application Protocol V1.1b3: function 3 limits 1-125
 * registers, exception response = function | 0x80.
 */

export const READ_HOLDING_REGISTERS = 3;
/** Function 4, Read Input Registers: same frame layout as function 3 (used by many pressure transmitters). */
export const READ_INPUT_REGISTERS = 4;
export type ReadFunction = 3 | 4;
export const MAX_READ_REGISTERS = 125;

/** CRC-16/MODBUS over the bytes; returns the 16-bit value (transmit low byte first). */
export function crc16(bytes: ArrayLike<number>): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] & 0xff;
    for (let b = 0; b < 8; b++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
  }
  return crc;
}

/** Function 3 request frame: slave, 3, address hi/lo, count hi/lo, CRC lo/hi. */
export function buildReadRequest(slave: number, address: number, count: number, fn: ReadFunction = 3): Uint8Array {
  if (!Number.isInteger(slave) || slave < 1 || slave > 247) throw new Error('Slave address must be 1 to 247');
  if (!Number.isInteger(address) || address < 0 || address > 0xffff) throw new Error('Register address must be 0 to 65535');
  if (!Number.isInteger(count) || count < 1 || count > MAX_READ_REGISTERS) throw new Error(`Register count must be 1 to ${MAX_READ_REGISTERS}`);
  const f = new Uint8Array(8);
  if (fn !== 3 && fn !== 4) throw new Error('Only read functions 3 and 4 are supported');
  f[0] = slave; f[1] = fn;
  f[2] = address >> 8; f[3] = address & 0xff;
  f[4] = count >> 8; f[5] = count & 0xff;
  const c = crc16(f.subarray(0, 6));
  f[6] = c & 0xff; f[7] = c >> 8;
  return f;
}

export const EXCEPTION_NAMES: Record<number, string> = {
  1: 'Illegal function',
  2: 'Illegal data address (register not available on this controller)',
  3: 'Illegal data value',
  4: 'Slave device failure',
  6: 'Slave device busy',
  10: 'Gateway path unavailable',
  11: 'Gateway target failed to respond',
};

export type ReadResult =
  | { ok: true; registers: number[] }
  | { ok: false; error: string; incomplete?: boolean };

/**
 * How many bytes a function-3 reply needs: 5 for an exception, else 5 + 2 x count.
 * Returns null while fewer than 2 bytes have arrived.
 */
export function expectedReplyLength(buf: ArrayLike<number>, count: number): number | null {
  if (buf.length < 2) return null;
  return buf[1] & 0x80 ? 5 : 5 + 2 * count;
}

/** Checks and decodes a function-3 reply for the given request. */
export function parseReadReply(buf: ArrayLike<number>, slave: number, count: number, fn: ReadFunction = 3): ReadResult {
  const need = expectedReplyLength(buf, count);
  if (need === null || buf.length < need) return { ok: false, error: 'Reply incomplete', incomplete: true };
  const b = Array.from(buf).slice(0, need);
  const c = crc16(b.slice(0, need - 2));
  if (b[need - 2] !== (c & 0xff) || b[need - 1] !== c >> 8) return { ok: false, error: 'CRC error: check the A/B wiring, the termination and the baud rate' };
  if (b[0] !== slave) return { ok: false, error: `Reply from slave ${b[0]}, expected ${slave}` };
  if (b[1] & 0x80) {
    const code = b[2];
    return { ok: false, error: `Modbus exception ${code}: ${EXCEPTION_NAMES[code] ?? 'unknown'}` };
  }
  if (b[1] !== fn) return { ok: false, error: `Unexpected function ${b[1]}` };
  if (b[2] !== 2 * count) return { ok: false, error: `Byte count ${b[2]}, expected ${2 * count}` };
  const registers: number[] = [];
  for (let i = 0; i < count; i++) registers.push((b[3 + 2 * i] << 8) | b[4 + 2 * i]);
  return { ok: true, registers };
}
