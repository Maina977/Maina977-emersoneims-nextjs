/**
 * Generator Oracle (2026-12-08): digital gauge input (Modbus RTU, functions 3/4) for compression and injector tests.
 * Hand-worked values.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { buildReadRequest, parseReadReply, crc16 } from '@/lib/generator-oracle/modbus/rtu';
import { gaugeValue, registersFor, PeakCapture } from '@/lib/generator-oracle/live/gauge';

const withCrc = (b: number[]) => { const c = crc16(b); return [...b, c & 0xff, c >> 8]; };
const base = { order: 'ABCD' as const, scale: 1, offset: 0 };

describe('Modbus function 4 (read input registers), still read-only', () => {
  it('builds and parses function 4; refuses anything else', () => {
    expect(Array.from(buildReadRequest(1, 0, 1, 4).slice(0, 6))).toEqual([1, 4, 0, 0, 0, 1]);
    expect(parseReadReply(withCrc([1, 4, 2, 0x09, 0xc4]), 1, 1, 4)).toEqual({ ok: true, registers: [2500] });
    expect(parseReadReply(withCrc([1, 3, 2, 0x09, 0xc4]), 1, 1, 4)).toMatchObject({ ok: false, error: 'Unexpected function 3' });
    expect(() => buildReadRequest(1, 0, 1, 6 as never)).toThrow(/Only read functions/);
  });
});

describe('gauge value = raw x scale + offset', () => {
  it('16-bit: 2500 x 0.01 = 25 bar; signed 0xFF9C = -100', () => {
    expect(gaugeValue([2500], { ...base, type: 'u16', scale: 0.01 })).toBe(25);
    expect(gaugeValue([0xff9c], { ...base, type: 's16' })).toBe(-100);
  });
  it('32-bit unsigned 0x000186A0 = 100000 x 0.001 = 100; word order swapped', () => {
    expect(gaugeValue([0x0001, 0x86a0], { ...base, type: 'u32', scale: 0.001 })).toBe(100);
    expect(gaugeValue([0x86a0, 0x0001], { ...base, type: 'u32', order: 'CDAB', scale: 0.001 })).toBe(100);
  });
  it('IEEE 754 float: 0x41CC0000 = 25.5 in both word orders', () => {
    expect(gaugeValue([0x41cc, 0x0000], { ...base, type: 'f32' })).toBe(25.5);
    expect(gaugeValue([0x0000, 0x41cc], { ...base, type: 'f32', order: 'CDAB' })).toBe(25.5);
  });
  it('scaling: 4-20 mA converter giving 0-1600 counts for 0-400 bar → x 0.25', () => {
    expect(gaugeValue([800], { ...base, type: 'u16', scale: 0.25 })).toBe(200);
    expect(registersFor('f32')).toBe(2);
    expect(registersFor('s16')).toBe(1);
  });
});

describe('peak capture', () => {
  it('keeps the highest reading of the capture', () => {
    const p = new PeakCapture();
    [10, 30, 28, NaN].forEach((v) => p.add(v));
    expect(p.value).toBe(30);
    expect(p.samples).toBe(3);
    p.reset();
    expect(p.value).toBeNull();
  });
  it('recorder offers the gauge for compression and injector tests', () => {
    const s = readFileSync(join(process.cwd(), 'components/generator-oracle/restored/CylinderTestRecorder.tsx'), 'utf8');
    expect(s).toMatch(/kind !== 'pump-delivery' && \(\s*<GaugeReader/);
    expect(readFileSync(join(process.cwd(), 'components/generator-oracle/restored/GaugeReader.tsx'), 'utf8')).toMatch(/buildReadRequest\(c\.slave, c\.register, count, c\.fn\)/);
  });
});
