/**
 * Machine diagnostic reader (2026-12-14): two-way J1939 requests, machine parameters, NMEA 2000, and the
 * shared reader in the Plant, Marine and Generator Oracles. Expected values are worked by hand from the
 * published layouts (public J1939 DBC v2.2.1; canboat.json 2.9.0); see the comment above each.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import {
  makeId, buildRequest, buildAddressClaim, buildToolName, parseAck, clearOutcome, slcanTransmit, twoWayCommands, nameValue,
  PGN_DM11, PGN_DM3, PGN_DM2, TOOL_SA,
} from '@/lib/diagnostics-bus/j1939Tx';
import { MACHINE_PARAMS, ALL_PARAMS } from '@/lib/diagnostics-bus/machineParams';
import { FastPacketAssembler, decodeN2k } from '@/lib/diagnostics-bus/nmea2000';
import { parseId } from '@/lib/generator-oracle/j1939/decode';
import MachineDiagnosticReader from '@/components/diagnostics/MachineDiagnosticReader';

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const P = (spn: number) => MACHINE_PARAMS.find((p) => p.spn === spn)!;
const val = (v: { value: number } | { status: string }) => ('value' in v ? v.value : v.status);

describe('J1939 requests from the diagnostic tool (address 249)', () => {
  it('request to ECU 0: priority 6, PF 0xEA, DA 0, SA 0xF9 -> 0x18EA00F9; data = PGN little-endian', () => {
    const r = buildRequest(PGN_DM11, 0);
    expect(r.id).toBe(0x18ea00f9);
    expect(r.data).toEqual([0xd3, 0xfe, 0x00]); // 65235 = 0x00FED3
    expect(buildRequest(PGN_DM3, 0).data).toEqual([0xcc, 0xfe, 0x00]); // 65228 = 0xFECC
    expect(buildRequest(PGN_DM2, 3).id).toBe(0x18ea03f9);
    expect(buildRequest(PGN_DM2, 3).data).toEqual([0xcb, 0xfe, 0x00]); // 65227 = 0xFECB
    const p = parseId(r.id);
    expect(p).toEqual({ priority: 6, pgn: 59904, sa: 249, da: 0 });
  });
  it('PDU2 identifiers keep the group extension (DM1 65226 from SA 0, priority 6 = 0x18FECA00)', () => {
    expect(makeId(6, 65226, 255, 0)).toBe(0x18feca00);
  });
  it('address claim: 0x18EEFFF9, NAME function 129 in byte 6, industry group 0, not arbitrary-address capable', () => {
    const c = buildAddressClaim(0x12345);
    expect(c.id).toBe(0x18eefff9);
    expect(c.data).toEqual([0x45, 0x23, 0x01, 0x00, 0x00, 0x81, 0x00, 0x00]);
    expect(buildToolName(0x1fffff).slice(0, 3)).toEqual([0xff, 0xff, 0x1f]);
    expect(nameValue([1, 0, 0, 0, 0, 0, 0, 0]) < nameValue([2, 0, 0, 0, 0, 0, 0, 0])).toBe(true);
  });
  it('acknowledgement: control byte 0..3, PGN in bytes 6-8; from the ECU, to the tool', () => {
    const id = 0x18e8f900; // PGN 59392, DA 249, SA 0
    expect(parseAck({ id, data: [0, 0xff, 0xff, 0xff, 0xf9, 0xd3, 0xfe, 0x00] })).toEqual({ control: 'ACK', code: 0, pgn: 65235, from: 0, to: 249 });
    expect(parseAck({ id, data: [1, 0xff, 0xff, 0xff, 0xf9, 0xcc, 0xfe, 0x00] })?.control).toBe('NACK');
    expect(parseAck({ id, data: [2, 0xff, 0xff, 0xff, 0xf9, 0xd3, 0xfe, 0x00] })?.control).toBe('Access denied');
    expect(parseAck({ id, data: [3, 0xff, 0xff, 0xff, 0xf9, 0xd3, 0xfe, 0x00] })?.control).toBe('Cannot respond');
    expect(parseAck({ id: 0x18feca00, data: [0, 0, 0, 0, 0, 0, 0, 0] })).toBeNull();
  });
  it('a clear is reported as done ONLY on an ACK', () => {
    expect(clearOutcome(null, 'active').ok).toBe(false);
    expect(clearOutcome(null, 'active').text).toMatch(/Nothing is known to be cleared/);
    const base = { code: 0, pgn: PGN_DM11, from: 0, to: TOOL_SA };
    expect(clearOutcome({ ...base, control: 'ACK' }, 'active').ok).toBe(true);
    for (const c of ['NACK', 'Access denied', 'Cannot respond'] as const) expect(clearOutcome({ ...base, control: c }, 'stored').ok).toBe(false);
  });
  it('slcan: two-way opens with O (normal), transmit line is T + 8 hex id + DLC + data', () => {
    expect(twoWayCommands(250000)).toEqual(['C\r', 'S5\r', 'O\r']);
    expect(slcanTransmit(buildRequest(PGN_DM11, 0))).toBe('T18EA00F93D3FE00\r');
  });
});

describe('machine parameters (bytes and scaling from the public J1939 DBC)', () => {
  it('TRF1 65272: clutch 10x16=160 kPa, level 250x0.4=100 %, filter dp 20x2=40 kPa, oil 25x16=400 kPa, temp 0x2C20x0.03125-273=80 °C', () => {
    const d = [10, 250, 20, 25, 0x20, 0x2c, 0xff, 0xff];
    expect(val(P(123).read(d))).toBe(160);
    expect(val(P(124).read(d))).toBe(100);
    expect(val(P(126).read(d))).toBe(40);
    expect(val(P(127).read(d))).toBe(400);
    expect(val(P(177).read(d))).toBe(80);
  });
  it('VF 65128: hydraulic temp 130-40=90 °C, level 200x0.4=80 %; DD 65276: fuel 125x0.4=50 %, fuel filter dp 30x2=60 kPa, oil filter dp 40x0.5=20 kPa', () => {
    expect(val(P(1638).read([130, 0xff, 200, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(90);
    expect(val(P(2602).read([130, 0xff, 200, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(80);
    const dd = [0xff, 125, 30, 40, 0xff, 0xff, 0xff, 0xff];
    expect(val(P(96).read(dd))).toBe(50);
    expect(val(P(95).read(dd))).toBe(60);
    expect(val(P(99).read(dd))).toBe(20);
  });
  it('CCVS 65265 speed 0x0A00/256 = 10 km/h; ATS1 soot 45 %; TI1 DEF 100x0.4 = 40 %, 65-40 = 25 °C; LFC 2000x0.5 = 1000 L; IO 2000x0.05 = 100 h', () => {
    expect(val(P(84).read([0xff, 0x00, 0x0a, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(10);
    expect(val(P(3719).read([45, 3, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(45);
    expect(val(P(3720).read([45, 3, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(3);
    expect(val(P(1761).read([100, 65, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(40);
    expect(val(P(3031).read([100, 65, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]))).toBe(25);
    expect(val(P(250).read([0xff, 0xff, 0xff, 0xff, 0xd0, 0x07, 0, 0]))).toBe(1000);
    expect(val(P(235).read([0xff, 0xff, 0xff, 0xff, 0xd0, 0x07, 0, 0]))).toBe(100);
  });
  it('not-available and error codes are never shown as numbers', () => {
    expect(P(1638).read(new Array(8).fill(0xff))).toEqual({ status: 'not available' });
    expect(P(1638).read([0xfe, 0, 0, 0, 0, 0, 0, 0])).toEqual({ status: 'error' });
    expect(P(177).read([0, 0, 0, 0, 0x00, 0xfe, 0, 0])).toEqual({ status: 'error' });
  });
  it('no SPN is defined twice across the engine and machine sets', () => {
    const spns = ALL_PARAMS.map((p) => p.spn);
    expect(new Set(spns).size).toBe(spns.length);
  });
});

describe('NMEA 2000 (canboat field layouts)', () => {
  const ID_DYN = ((2 << 26) | (1 << 24) | (0xf2 << 16) | (0x01 << 8) | 0x10) >>> 0; // PGN 127489 from SA 0x10
  // Engine 0: oil 4000x0.1 = 400 kPa; oil temp 3632x0.1-273.15 = 90.05 °C; coolant 35815x0.01-273.15 = 85 °C;
  // alternator 1420x0.01 = 14.2 V; fuel 125x0.1 = 12.5 L/h; hours 3,600,000 s = 1000 h; coolant p 1000x0.1 = 100 kPa;
  // fuel p 300 kPa; status1 bit 2 (low oil pressure) + bit 8 (water in fuel); status2 bit 2 (power reduction); load 75 %.
  const msg = [0, 0xa0, 0x0f, 0x30, 0x0e, 0xe7, 0x8b, 0x8c, 0x05, 0x7d, 0x00, 0x80, 0xee, 0x36, 0x00, 0xe8, 0x03, 0x2c, 0x01, 0xff, 0x04, 0x01, 0x04, 0x00, 75, 0x7f];
  const frames = () => {
    const f = [{ id: ID_DYN, data: [0x40, 26, ...msg.slice(0, 6)] }];
    for (let n = 1, i = 6; i < 26; n++, i += 7) f.push({ id: ID_DYN, data: [0x40 | n, ...msg.slice(i, i + 7)] });
    return f;
  };
  it('fast packet reassembles 26 bytes from 4 frames and decodes PGN 127489', () => {
    const a = new FastPacketAssembler();
    const outs = frames().map((f) => a.push(f));
    expect(outs.slice(0, 3).every((o) => o === null)).toBe(true);
    const m = outs[3]!;
    expect(m.pgn).toBe(127489);
    expect(m.data).toEqual(msg);
    const r = decodeN2k(m.pgn, m.data)!;
    const get = (l: string) => val(r.readings.find((x) => x.label === l)!.value);
    expect(get('Oil pressure')).toBe(400);
    expect(get('Oil temperature')).toBe(90.05);
    expect(get('Engine (coolant) temperature')).toBe(85);
    expect(get('Alternator potential')).toBe(14.2);
    expect(get('Fuel rate')).toBe(12.5);
    expect(get('Total engine hours')).toBe(1000);
    expect(get('Coolant pressure')).toBe(100);
    expect(get('Fuel pressure')).toBe(300);
    expect(get('Engine load')).toBe(75);
    expect(get('Engine torque')).toBe('not available');
    expect(r.alarms).toEqual({ instance: 0, active: ['Low oil pressure', 'Water in fuel', 'Power reduction'] });
  });
  it('a lost frame drops the message instead of decoding garbage', () => {
    const a = new FastPacketAssembler();
    const f = frames();
    expect([f[0], f[2], f[3]].map((x) => a.push(x)).every((o) => o === null)).toBe(true);
  });
  it('127488 rpm 6000x0.25 = 1500; 127505 fuel tank 1 at 12500x0.004 = 50 %; 127508 12.8 V, -5.0 A', () => {
    const rapid = decodeN2k(127488, [1, 0x70, 0x17, 0xff, 0xff, 0x7f, 0xff, 0xff])!;
    expect(val(rapid.readings[0].value)).toBe(1500);
    expect(rapid.readings[0].group).toMatch(/Engine 1/);
    const tank = decodeN2k(127505, [0x01, 0xd4, 0x30, 0xe8, 0x03, 0, 0, 0xff])!;
    expect(tank.readings[0].label).toBe('Fuel tank 1 level');
    expect(val(tank.readings[0].value)).toBe(50);
    expect(val(tank.readings[1].value)).toBe(100); // 1000 x 0.1 L
    const bat = decodeN2k(127508, [0, 0x00, 0x05, 0xce, 0xff, 0xff, 0xff, 0])!;
    expect(val(bat.readings[0].value)).toBe(12.8);
    expect(val(bat.readings[1].value)).toBe(-5);
  });
});

describe('the reader on the three Oracles', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('is mounted on the Plant and Marine pages and as a Generator Oracle tab', () => {
    expect(src('app/plant-equipment-oracle/page.tsx')).toMatch(/<MachineDiagnosticReader context="plant" \/>/);
    expect(src('app/marine-oracle/page.tsx')).toMatch(/<MachineDiagnosticReader context="marine" \/>/);
    expect(src('components/generator-oracle/restored/ProWorkshopScreen.tsx')).toMatch(/<MachineDiagnosticReader context="generator" \/>/);
  });
  it('defaults to listen-only; two-way only when the user ticks it before connecting', () => {
    const s = src('components/diagnostics/MachineDiagnosticReader.tsx');
    expect(s).toMatch(/useState\(false\);\r?\n\s+const \[connected/);
    expect(s).toMatch(/twoWay \? twoWayCommands\(bitrate\) : listenOnlyCommands\(bitrate\)/);
  });
  it('simulator: shows the active code with its recognition, clears it only behind the confirmation checklist', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ decoded: { ok: true, reading: 'Engine Oil Pressure — data valid but below normal operational range.' }, checks: { title: 'Reading out of range', steps: ['Confirm with a mechanical gauge.'] } }) }));
    vi.stubGlobal('fetch', fetchMock);
    render(<MachineDiagnosticReader context="plant" />);
    fireEvent.click(screen.getByRole('button', { name: 'Start simulator' }));
    expect(screen.getByTestId('reader-sim-banner').textContent).toMatch(/not a real machine/);
    // Low-oil scenario: oil = 380 - 8 t kPa, the ECU raises SPN 100 at <= 150 kPa (t >= 28.75 s).
    await act(async () => { await vi.advanceTimersByTimeAsync(31000); });
    expect(screen.getByTestId('reader-active-codes').textContent).toMatch(/SPN 100 \/ FMI 18/);
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByTestId('reader-active-codes').textContent).toMatch(/below normal operational range/);
    expect(fetchMock).toHaveBeenCalledWith('/api/plant-oracle/search?spn=100&fmi=18');
    fireEvent.click(screen.getByRole('button', { name: 'Clear active codes (DM11)' }));
    const send = screen.getByRole('button', { name: 'Send clear request' }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    for (const cb of screen.getByRole('dialog').querySelectorAll('input[type=checkbox]')) fireEvent.click(cb);
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    expect(screen.getByTestId('reader-result').textContent).toMatch(/SIMULATED ECU: The ECU acknowledged/);
    expect(screen.getByTestId('reader-result').textContent).toMatch(/the code returns/);
    fireEvent.click(screen.getByRole('button', { name: 'Stop simulator' }));
    vi.useRealTimers();
  });
});
