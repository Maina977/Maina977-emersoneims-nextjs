/**
 * Generator Oracle (2026-12-08): engine health readings and findings. Hand-worked values.
 * J1939 positions checked against the dbcc j1939.dbc; GenComm page 154 from SP-228 Rev A.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PARAMS, PARAM_GROUPS } from '@/lib/generator-oracle/j1939/decode';
import { decodeAlarms154, PAGE154_7X } from '@/lib/generator-oracle/modbus/gencomm';
import { steadyBand, voltageUnbalancePct, governorError, mpuFindings, sensorFindings, cylinderReport } from '@/lib/generator-oracle/live/analysis';

const read = (spn: number, d: number[]) => PARAMS.find((p) => p.spn === spn)!.read(d);
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const FF = [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];
const set = (pairs: [number, number][]) => { const d = [...FF]; for (const [i, v] of pairs) d[i] = v; return d; };

describe('more J1939 parameters (fuel system, turbo, governor, exhaust)', () => {
  it('turbo speed: 100000 rpm = 25000 x 4 (bytes 2-3 = A8 61)', () => expect(read(103, set([[1, 0xa8], [2, 0x61]]))).toEqual({ value: 100000 }));
  it('common-rail pressure: 160 MPa = 40960 / 256 (bytes 3-4 = 00 A0)', () => expect(read(157, set([[2, 0x00], [3, 0xa0]]))).toEqual({ value: 160 }));
  it('exhaust gas temperature: 23136 x 0.03125 - 273 = 450 °C (bytes 6-7)', () => expect(read(173, set([[5, 0x60], [6, 0x5a]]))).toEqual({ value: 450 }));
  it('governor desired speed: 12000 x 0.125 = 1500 rpm (bytes 2-3)', () => expect(read(515, set([[1, 0xe0], [2, 0x2e]]))).toEqual({ value: 1500 }));
  it('air filter differential pressure: 50 x 0.05 = 2.5 kPa; engine load 75 %', () => {
    expect(read(107, set([[4, 50]]))).toEqual({ value: 2.5 });
    expect(read(92, set([[2, 75]]))).toEqual({ value: 75 });
  });
  it('every parameter belongs to a system group', () => {
    expect(PARAMS.every((p) => PARAM_GROUPS.includes(p.group))).toBe(true);
    expect(PARAM_GROUPS).toEqual(expect.arrayContaining(['Fuel system (pump and injection)', 'Air intake and turbo', 'Governor and speed control']));
  });
});

describe('DSE page 154 named alarms', () => {
  it('decodes the 4-bit conditions and skips unimplemented alarms', () => {
    const regs = new Array(19).fill(0xffff);
    regs[0] = 69;
    // register 5: Mains fail to close (nibble 3) = 1 not active, Oil pressure sender fault (2) = 2 warning,
    // Loss of magnetic pick up (1) = 3 shutdown, Magnetic pick up open circuit (0) = 1 not active
    regs[5] = 0x1231;
    const a = decodeAlarms154(regs);
    expect(a.map((x) => [x.name, x.condition])).toEqual([
      ['Mains fail to close', 'Not active'], ['Oil pressure sender fault', 'Warning'],
      ['Loss of magnetic pick up', 'Shutdown'], ['Magnetic pick up open circuit', 'Not active'],
    ]);
    const active = a.filter((x) => x.active).map((x) => x.name);
    expect(mpuFindings({ activeAlarmNames: active, dtcSpns: [] })).toEqual(['Controller alarm: Loss of magnetic pick up.']);
    expect(sensorFindings({ activeAlarmNames: active, erroredParams: [] })).toEqual(['Controller alarm: Oil pressure sender fault.']);
  });
  it('table taken from the specification (72xx/73xx/61xx/74xx MKII family)', () => {
    expect(PAGE154_7X[0]).toEqual([1, 3, 'Emergency stop']);
    expect(PAGE154_7X.find((r) => r[2] === 'Loss of magnetic pick up')).toEqual([5, 1, 'Loss of magnetic pick up']);
    expect(PAGE154_7X.some((r) => /unimplemented|reserved/i.test(r[2]))).toBe(false);
  });
});

describe('analysis (standard definitions, no invented limits)', () => {
  it('steady-state band = (max - min) / rated x 100: 4 / 1500 = 0.27 %', () => {
    expect(steadyBand([1498, 1502, 1500, 1499, 1501], 1500)).toEqual({ samples: 5, mean: 1500, min: 1498, max: 1502, bandPct: 0.27 });
    expect(steadyBand([1500, 1500], 1500)).toBeNull();
  });
  it('NEMA MG 1 unbalance: 230/225/235 V → 5 / 230 = 2.17 %', () => {
    expect(voltageUnbalancePct([230, 225, 235])).toBe(2.17);
    expect(voltageUnbalancePct([230, NaN, 235])).toBeNull();
  });
  it('governor error = actual - desired', () => {
    expect(governorError(1503, 1500)).toBe(3);
    expect(governorError(null, 1500)).toBeNull();
  });
  it('MPU and sensor findings from J1939', () => {
    expect(mpuFindings({ activeAlarmNames: [], dtcSpns: [190], speedStatus: null })).toEqual(['The engine ECU reports a fault code on engine speed (SPN 190).']);
    expect(sensorFindings({ activeAlarmNames: [], erroredParams: ['Oil pressure (SPN 100)'] })).toEqual(['The ECU flags "Oil pressure (SPN 100)" as an error (sensor or circuit fault).']);
  });
  it('compression: 28/27/22/28 bar against min 24 and spread 10 % → cylinder 3 fails, spread 21.43 % fails', () => {
    const r = cylinderReport([28, 27, 22, 28], { min: 24, maxSpreadPct: 10 });
    expect(r.results.map((x) => x.verdict)).toEqual(['pass', 'pass', 'fail', 'pass']);
    expect(r.results[2].note).toBe("below the maker's minimum 24");
    expect(r.spreadPct).toBe(21.43); // (28 - 22) / 28
    expect(r.spreadVerdict).toBe('fail');
    expect(r.lowest).toBe(22);
  });
  it('no maker limit entered → no verdict', () => {
    const r = cylinderReport([200, 210], {});
    expect(r.results.every((x) => x.verdict === 'no limit')).toBe(true);
    expect(r.spreadVerdict).toBe('no limit');
  });
});

describe('wiring', () => {
  it('Pro Workshop offers the test recorder with its own notice; panels show findings', () => {
    const w = src('components/generator-oracle/restored/ProWorkshopScreen.tsx');
    expect(w).toMatch(/kind: 'test', render: \(\) => <CylinderTestRecorder \/>/);
    expect(w).toMatch(/Test recorder\.<\/strong>/);
    expect(src('components/generator-oracle/restored/EngineEcuPanel.tsx')).toMatch(/<EngineFindings/);
    expect(src('components/generator-oracle/restored/LiveControllerPanel.tsx')).toMatch(/gencommAddress\(154, 0\), PAGE154_COUNT/);
    expect(src('components/generator-oracle/restored/LiveControllerPanel.tsx')).toMatch(/<ControllerFindings snap=\{snap\} history=\{log\} \/>/);
  });
});
