/**
 * Generator Oracle Phase B (2026-12-08): J1939 listen-only engine ECU reader.
 * Frames built by hand from J1939-21/-71/-73 definitions; expected values worked by hand.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseId, PARAMS, decodeDm1, BamAssembler } from '@/lib/generator-oracle/j1939/decode';
import { parseSlcan, listenOnlyCommands } from '@/lib/generator-oracle/j1939/slcan';
import { liveQuery, LIVE_DIAGNOSE_MAX } from '@/components/generator-oracle/restored/LiveDiagnosis';
import { lookupCited, parseJ1939All } from '@/lib/generator-oracle/safety/citedCodes';

const read = (spn: number, data: number[]) => PARAMS.find((p) => p.spn === spn)!.read(data);
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('identifier', () => {
  it('PDU2 broadcast: EEC1 0x0CF00400 = priority 3, PGN 61444, source 0', () => {
    expect(parseId(0x0cf00400)).toEqual({ priority: 3, pgn: 61444, sa: 0, da: null });
    expect(parseId(0x18feee00).pgn).toBe(65262);
  });
  it('PDU1 addressed: TP.CM to global 0x1CECFF00 = PGN 60416, destination 255', () => {
    expect(parseId(0x1cecff00)).toEqual({ priority: 7, pgn: 60416, sa: 0, da: 255 });
  });
});

describe('parameters (J1939-71 scaling)', () => {
  it('EEC1: 1500 rpm = 12000 x 0.125 (bytes 4-5 = E0 2E); torque 175 - 125 = 50 %', () => {
    const d = [0xff, 0xff, 175, 0xe0, 0x2e, 0xff, 0xff, 0xff];
    expect(read(190, d)).toEqual({ value: 1500 });
    expect(read(513, d)).toEqual({ value: 50 });
  });
  it('ET1: coolant 125 - 40 = 85 °C; oil 11616 x 0.03125 - 273 = 90 °C', () => {
    const d = [125, 0xff, 0x60, 0x2d, 0xff, 0xff, 0xff, 0xff];
    expect(read(110, d)).toEqual({ value: 85 });
    expect(read(175, d)).toEqual({ value: 90 });
    expect(read(174, d)).toEqual({ status: 'not available' });
  });
  it('EFL/P1: oil pressure 100 x 4 = 400 kPa; coolant level 250 x 0.4 = 100 %', () => {
    const d = [0xff, 0xff, 0xff, 100, 0xff, 0xff, 0xff, 250];
    expect(read(100, d)).toEqual({ value: 400 });
    expect(read(111, d)).toEqual({ value: 100 });
  });
  it('VEP1: battery 490 x 0.05 = 24.5 V; HOURS: 24690 x 0.05 = 1234.5 h; error values', () => {
    expect(read(168, [0xff, 0xff, 0xff, 0xff, 0xea, 0x01, 0xff, 0xff])).toEqual({ value: 24.5 });
    expect(read(247, [0x72, 0x60, 0, 0, 0xff, 0xff, 0xff, 0xff])).toEqual({ value: 1234.5 });
    expect(read(168, [0xff, 0xff, 0xff, 0xff, 0x00, 0xfe, 0xff, 0xff])).toEqual({ status: 'error' });
    expect(read(110, [0xfe, 0, 0, 0, 0, 0, 0, 0])).toEqual({ status: 'error' });
  });
});

describe('DM1 and transport protocol', () => {
  it('single-frame DM1: red stop + amber on, SPN 110 FMI 0 OC 3', () => {
    const r = decodeDm1([0x14, 0xff, 0x6e, 0x00, 0x00, 0x03, 0xff, 0xff]);
    expect(r.lamps).toEqual({ malfunction: 'Off', redStop: 'On', amberWarning: 'On', protect: 'Off' });
    expect(r.dtcs).toEqual([{ spn: 110, fmi: 0, oc: 3, text: 'SPN 110 (Engine coolant temperature) / FMI 0: Data valid but above normal operational range, most severe level' }]);
  });
  it('no active faults: DTC of zeros gives an empty list', () => {
    expect(decodeDm1([0x00, 0xff, 0, 0, 0, 0, 0xff, 0xff]).dtcs).toEqual([]);
  });
  it('19-bit SPN: 520192 (proprietary range) = low 00, mid F0, top 3 bits 111 in byte 5', () => {
    expect(decodeDm1([0, 0xff, 0x00, 0xf0, 0xe0 | 4, 0x01]).dtcs[0]).toMatchObject({ spn: 520192, fmi: 4, oc: 1 });
  });
  it('BAM reassembly of a 10-byte DM1 with two faults', () => {
    const bam = new BamAssembler();
    expect(bam.push({ id: 0x1cecff00, data: [32, 10, 0, 2, 0xff, 0xca, 0xfe, 0x00] })).toBeNull();
    expect(bam.push({ id: 0x1cebff00, data: [1, 0x04, 0xff, 0x6e, 0x00, 0x00, 0x03, 0x64] })).toBeNull();
    const done = bam.push({ id: 0x1cebff00, data: [2, 0x00, 0x01, 0x01, 0xff, 0xff, 0xff, 0xff] });
    expect(done).toEqual({ pgn: 65226, sa: 0, data: [0x04, 0xff, 0x6e, 0, 0, 3, 0x64, 0, 1, 1] });
    expect(decodeDm1(done!.data).dtcs.map((d) => [d.spn, d.fmi, d.oc])).toEqual([[110, 0, 3], [100, 1, 1]]);
  });
  it('BAM with a lost packet is dropped, not mis-assembled', () => {
    const bam = new BamAssembler();
    bam.push({ id: 0x1cecff00, data: [32, 10, 0, 2, 0xff, 0xca, 0xfe, 0x00] });
    expect(bam.push({ id: 0x1cebff00, data: [2, 0, 1, 1, 0xff, 0xff, 0xff, 0xff] })).toBeNull();
  });
});

describe('live diagnosis goes through the reviewed lookup', () => {
  it('six live codes fit the route (120 characters) and all parse as J1939 pairs', () => {
    const codes = [[520192, 31], [110, 0], [100, 1], [175, 0], [190, 2], [168, 4], [94, 1]].map(([spn, fmi]) => ({ spn, fmi }));
    const q = liveQuery(codes);
    expect(q.length).toBeLessThanOrEqual(120);
    expect(parseJ1939All(q).map((p) => [p.spn, p.fmi])).toEqual(codes.slice(0, LIVE_DIAGNOSE_MAX).map((c) => [c.spn, c.fmi]));
    expect(parseJ1939All(q).some((p) => p.assumed)).toBe(false);
  });
  it('high oil temperature read live gives a STOP first, with no running checks', () => {
    const r = lookupCited(liveQuery([{ spn: 175, fmi: 0 }]));
    expect(r.answer.stopActive).toBe(true);
    expect(r.answer.stops.map((s) => s.message).join(' ')).toMatch(/STOP: the engine reports high oil temperature/);
    expect(r.answer.checks).toEqual([]);
  });
  it('a red stop lamp is passed as a shutdown', () => {
    expect(lookupCited(liveQuery([{ spn: 110, fmi: 0 }]), { shutdown: true }).answer.stopActive).toBe(true);
  });
  it('both live panels use the Diagnose block', () => {
    expect(src('components/generator-oracle/restored/EngineEcuPanel.tsx')).toMatch(/<LiveDiagnosis codes=\{faults\.dtcs\} shutdown=\{faults\.lamps\.redStop === 'On'\}/);
    expect(src('components/generator-oracle/restored/LiveControllerPanel.tsx')).toMatch(/<LiveDiagnosis codes=.*Shutdown alarm active/);
  });
});

describe('slcan, listen-only', () => {
  it('parses extended frames and keeps the unfinished tail', () => {
    const r = parseSlcan('T0CF004008FFFFFFE02EFFFFFF\rt1238112233\rT18FEEE0');
    expect(r.frames).toEqual([{ id: 0x0cf00400, data: [0xff, 0xff, 0xff, 0xe0, 0x2e, 0xff, 0xff, 0xff] }]);
    expect(r.rest).toBe('T18FEEE0');
  });
  it('opens in listen-only mode and never sends open-normal or transmit commands', () => {
    expect(listenOnlyCommands(250000)).toEqual(['C\r', 'S5\r', 'L\r']);
    expect(listenOnlyCommands(500000)).toEqual(['C\r', 'S6\r', 'L\r']);
    for (const f of ['lib/generator-oracle/j1939/slcan.ts', 'components/generator-oracle/restored/EngineEcuPanel.tsx']) {
      const s = src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // code only, not comments
      expect(s).not.toMatch(/['"`]O\\r['"`]/);
      expect(s).not.toMatch(/['"`][tT][0-9A-Fa-f]{3,8}/);
    }
    expect(src('components/generator-oracle/restored/EngineEcuPanel.tsx')).toMatch(/listenOnlyCommands\(bitrate\)/);
  });
});
