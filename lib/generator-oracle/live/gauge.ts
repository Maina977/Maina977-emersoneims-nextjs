/**
 * Digital gauge input over Modbus RTU (Generator Oracle, 2026-12-08): a pressure transmitter with an RS485
 * Modbus output, or a 4-20 mA transmitter through a 4-20 mA-to-Modbus converter, read with the USB-RS485 cable.
 * Used by the test recorder for compression, injector opening pressure and pump pressure.
 *
 * Every transmitter maps its value differently, so the register, function (3 or 4), data type, word order,
 * scale and offset come from its datasheet. value = raw x scale + offset.
 * Float32 is IEEE 754; "ABCD" = high word in the lower register (Modbus convention), "CDAB" = swapped words.
 */

export type GaugeType = 'u16' | 's16' | 'u32' | 's32' | 'f32';
export type WordOrder = 'ABCD' | 'CDAB';
export interface GaugeConfig { slave: number; fn: 3 | 4; register: number; type: GaugeType; order: WordOrder; scale: number; offset: number; unit: string }

export const registersFor = (t: GaugeType) => (t === 'u16' || t === 's16' ? 1 : 2);

export function gaugeValue(regs: number[], c: Pick<GaugeConfig, 'type' | 'order' | 'scale' | 'offset'>): number {
  let raw: number;
  if (c.type === 'u16') raw = regs[0];
  else if (c.type === 's16') raw = regs[0] >= 0x8000 ? regs[0] - 0x10000 : regs[0];
  else {
    const [hi, lo] = c.order === 'ABCD' ? [regs[0], regs[1]] : [regs[1], regs[0]];
    const u = ((hi << 16) >>> 0) + lo;
    if (c.type === 'u32') raw = u;
    else if (c.type === 's32') raw = u >= 0x80000000 ? u - 0x100000000 : u;
    else { const dv = new DataView(new ArrayBuffer(4)); dv.setUint32(0, u); raw = dv.getFloat32(0); }
  }
  return Math.round((raw * c.scale + c.offset) * 10000) / 10000;
}

/** Highest value seen between start and stop (one cylinder's compression, one injector's opening pressure). */
export class PeakCapture {
  private peak: number | null = null;
  private n = 0;
  add(v: number) { if (Number.isFinite(v)) { this.n++; if (this.peak === null || v > this.peak) this.peak = v; } }
  get value() { return this.peak; }
  get samples() { return this.n; }
  reset() { this.peak = null; this.n = 0; }
}
