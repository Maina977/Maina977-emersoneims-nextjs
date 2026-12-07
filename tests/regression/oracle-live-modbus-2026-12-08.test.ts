/**
 * Generator Oracle Phase B (2026-12-08): read-only Modbus RTU + DSE GenComm decoding.
 * Expected values worked by hand from the Modbus serial-line spec and DSE GenComm SP-228 Rev A.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import * as rtu from '@/lib/generator-oracle/modbus/rtu';
import { crc16, buildReadRequest, parseReadReply, expectedReplyLength } from '@/lib/generator-oracle/modbus/rtu';
import { gencommAddress, decode, decodeStatus, decodeTroubleCodes, fmiName, PAGE4, PAGE17_COUNT } from '@/lib/generator-oracle/modbus/gencomm';

const withCrc = (b: number[]) => { const c = crc16(b); return [...b, c & 0xff, c >> 8]; };
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('Modbus RTU framing', () => {
  it('CRC matches the published example frames', () => {
    // "01 03 00 00 00 0A C5 CD" and "01 03 00 00 00 01 84 0A"
    expect(Array.from(buildReadRequest(1, 0, 10))).toEqual([0x01, 0x03, 0x00, 0x00, 0x00, 0x0a, 0xc5, 0xcd]);
    expect(Array.from(buildReadRequest(1, 0, 1))).toEqual([0x01, 0x03, 0x00, 0x00, 0x00, 0x01, 0x84, 0x0a]);
  });
  it('GenComm page 4 offset 0 is register 1024 (page x 256 + offset, 0-based)', () => {
    expect(gencommAddress(4, 0)).toBe(1024);
    expect(gencommAddress(17, 0)).toBe(4352);
    const f = buildReadRequest(10, 1024, 48);
    expect(Array.from(f.slice(0, 6))).toEqual([10, 3, 0x04, 0x00, 0x00, 0x30]);
  });
  it('rejects out-of-range requests', () => {
    expect(() => buildReadRequest(0, 0, 1)).toThrow();
    expect(() => buildReadRequest(1, 0, 126)).toThrow();
    expect(() => buildReadRequest(1, 70000, 1)).toThrow();
  });
  it('parses a normal reply, and reports CRC errors, exceptions and incomplete replies', () => {
    const reply = withCrc([10, 3, 4, 0x01, 0x2c, 0x00, 0x5a]); // 300, 90
    expect(expectedReplyLength(reply, 2)).toBe(9);
    expect(parseReadReply(reply, 10, 2)).toEqual({ ok: true, registers: [300, 90] });
    const bad = [...reply]; bad[3] ^= 1;
    expect(parseReadReply(bad, 10, 2)).toMatchObject({ ok: false, error: expect.stringMatching(/CRC error/) });
    expect(parseReadReply(withCrc([10, 0x83, 2]), 10, 2)).toMatchObject({ ok: false, error: expect.stringMatching(/exception 2: Illegal data address/) });
    expect(parseReadReply(reply.slice(0, 5), 10, 2)).toMatchObject({ ok: false, incomplete: true });
    expect(parseReadReply(withCrc([11, 3, 4, 0, 1, 0, 2]), 10, 2)).toMatchObject({ ok: false, error: 'Reply from slave 11, expected 10' });
  });
  it('has no write function at all (read-only by construction)', () => {
    expect(Object.keys(rtu).filter((k) => /write|preset|force/i.test(k))).toEqual([]);
    const panel = src('components/generator-oracle/restored/LiveControllerPanel.tsx');
    expect(panel).not.toMatch(/buildWrite|function code 16|0x10\b/);
    expect(panel.match(/w\.write\(/g)?.length).toBe(1);
    expect(panel).toMatch(/w\.write\(buildReadRequest\(/);
  });
});

describe('GenComm decoding (SP-228 Rev A)', () => {
  it('scales and signs values', () => {
    expect(decode([245], 0, 'u16', 0.1)).toEqual({ value: 24.5 }); // battery 24.5 V
    expect(decode([0xffec], 0, 's16', 1)).toEqual({ value: -20 }); // -20 °C
    expect(decode([0x0000, 0x0898], 0, 'u32', 0.1)).toEqual({ value: 220 }); // 2200 x 0.1 V
    expect(decode([0x0001, 0x0000], 0, 'u32', 1)).toEqual({ value: 65536 }); // high word first
    expect(decode([0xffff, 0xfc18], 0, 's32', 1)).toEqual({ value: -1000 }); // -1000 W
  });
  it('maps sentinels to their meaning', () => {
    expect(decode([0xffff], 0, 'u16', 1)).toEqual({ sentinel: 'Unimplemented' });
    expect(decode([0xfffe], 0, 'u16', 1)).toEqual({ sentinel: 'Over measurable range' });
    expect(decode([0x7ffc], 0, 's16', 1)).toEqual({ sentinel: 'Transducer fault' });
    expect(decode([0xffff, 0xfffb], 0, 'u32', 1)).toEqual({ sentinel: 'Bad data' });
    expect(decode([0x7fff, 0xfff9], 0, 's32', 1)).toEqual({ sentinel: 'Low digital input' });
  });
  it('page 4 map matches the specification table', () => {
    const by = Object.fromEntries(PAGE4.map((f) => [f.key, f]));
    expect(by.oilP).toMatchObject({ offset: 0, kind: 'u16', scale: 1, unit: 'kPa' });
    expect(by.coolT).toMatchObject({ offset: 1, kind: 's16', unit: '°C' });
    expect(by.batV).toMatchObject({ offset: 5, scale: 0.1, unit: 'V' });
    expect(by.rpm).toMatchObject({ offset: 6, kind: 'u16', unit: 'RPM' });
    expect(by.genHz).toMatchObject({ offset: 7, scale: 0.1, unit: 'Hz' });
    expect(by.v1n).toMatchObject({ offset: 8, kind: 'u32', scale: 0.1 });
    expect(by.w1).toMatchObject({ offset: 28, kind: 's32', scale: 1, unit: 'W' });
    expect(by.mainsHz).toMatchObject({ offset: 35, scale: 0.1 });
  });
  it('status: control mode and alarm flags (bits numbered from 1)', () => {
    const s = decodeStatus([1, 7320, 0x0001, 0x0002, 1, 0, 0x1000 | 0x0400]);
    expect(s.serialNumber).toBe(65538);
    expect(s.controlMode).toBe('Auto mode');
    expect(s.flags).toEqual(['Shutdown alarm active', 'Warning alarm active']);
  });
  it('engine fault codes from page 17', () => {
    const regs = new Array(PAGE17_COUNT).fill(0);
    regs[0] = 2; regs[1] = 0x1000; // red stop lamp on (bits 13-14)
    regs.splice(2, 5, 0, 110, 0, 3, 0); // SPN 110 FMI 0 OC 3 J1939
    regs.splice(7, 5, 7, 0xffff, 31, 127, 0); // SPN 524287 FMI 31, no OC
    const d = decodeTroubleCodes(regs);
    expect(d.active).toBe(2);
    expect(d.lamps).toMatchObject({ redStop: 'On', amberWarning: 'Off' });
    expect(d.codes[0]).toMatchObject({ spn: 110, fmi: 0, oc: 3 });
    expect(d.codes[0].text).toBe('SPN 110 (Engine coolant temperature) / FMI 0: Data valid but above normal operational range, most severe level');
    expect(d.codes[1]).toMatchObject({ spn: 524287, fmi: 31, oc: null });
    expect(fmiName(25)).toBe('Reserved for SAE assignment');
  });
});

describe('Pro Workshop wiring', () => {
  it('Live Connection section uses the read-only notice, not the training-figures note', () => {
    const w = src('components/generator-oracle/restored/ProWorkshopScreen.tsx');
    expect(w).toMatch(/kind: 'live', render: \(\) => <LiveControllerPanel \/>/);
    expect(w).toMatch(/Live connection, read-only\./);
    expect(w).toMatch(/kind !== 'live' && kind !== 'test' && \(/);
  });
});
