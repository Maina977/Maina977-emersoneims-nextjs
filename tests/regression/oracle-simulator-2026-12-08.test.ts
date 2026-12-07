/**
 * Generator Oracle simulator (2026-12-08): simulated data must decode through the REAL decoders to the simulated
 * state, and each scenario must produce the fault codes / alarms / findings it is meant to teach.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { simState, simJ1939Frames, simGencomm, simRead, simModbusReply, simTestValue, simToUnit, simGaugeTrace, SCENARIOS, type Scenario } from '@/lib/generator-oracle/live/simulator';
import { parseId, PARAMS, decodeDm1, PGN_DM1 } from '@/lib/generator-oracle/j1939/decode';
import { gencommAddress, decode, decodeStatus, decodeTroubleCodes, decodeAlarms154, PAGE4, PAGE4_COUNT, PAGE3_COUNT, PAGE17_COUNT, PAGE154_COUNT } from '@/lib/generator-oracle/modbus/gencomm';
import { parseReadReply } from '@/lib/generator-oracle/modbus/rtu';
import { mpuFindings, steadyBand, cylinderReport } from '@/lib/generator-oracle/live/analysis';
import { partForSpn, partForAlarm } from '@/lib/generator-oracle/live/parts';

function j1939(s: Scenario, t: number) {
  const st = simState(s, t);
  const vals = new Map<number, ReturnType<(typeof PARAMS)[number]['read']>>();
  let dm1 = null as ReturnType<typeof decodeDm1> | null;
  for (const f of simJ1939Frames(st)) {
    const p = parseId(f.id);
    expect(p.sa).toBe(0);
    if (p.pgn === PGN_DM1) dm1 = decodeDm1(f.data);
    for (const prm of PARAMS) if (prm.pgn === p.pgn) vals.set(prm.spn, prm.read(f.data));
  }
  const num = (spn: number) => { const v = vals.get(spn); return v && 'value' in v ? v.value : null; };
  return { st, vals, dm1: dm1!, num };
}

function gencomm(s: Scenario, t: number) {
  const st = simState(s, t), m = simGencomm(st);
  const read = (page: number, off: number, count: number) => {
    const r = parseReadReply(simModbusReply(m, 1, gencommAddress(page, off), count), 1, count);
    if (!r.ok) throw new Error('reply did not parse');
    return r.registers;
  };
  return { st, m, read };
}

describe('J1939 simulator round-trip through the real decoder', () => {
  it('normal running decodes to the simulated values with no fault codes', () => {
    const { st, num, dm1 } = j1939('normal', 3);
    expect(num(190)).toBeCloseTo(st.rpm!, 0);
    expect(num(515)).toBe(1500);
    expect(num(110)).toBe(Math.round(st.coolantC));
    expect(num(100)).toBe(st.oilKpa);
    expect(num(175)).toBeCloseTo(st.oilC, 1);
    expect(num(157)).toBeCloseTo(st.railMpa, 2);
    expect(num(103)).toBe(st.turboRpm);
    expect(num(102)).toBe(160);
    expect(num(107)).toBeCloseTo(1.5, 5);
    expect(num(173)).toBeCloseTo(st.exhaustC, 1);
    expect(num(168)).toBeCloseTo(27.6, 5);
    expect(num(167)).toBeCloseTo(28.2, 5);
    expect(num(247)).toBeCloseTo(1234.5, 5);
    expect(num(183)).toBeCloseTo(st.fuelLph, 2);
    expect(dm1.dtcs).toEqual([]);
    expect(dm1.lamps.redStop).toBe('Off');
  });

  it('overheat raises SPN 110 (FMI 16, then FMI 0 with the red stop lamp) and points at the cooling system', () => {
    const warn = j1939('overheat', 35).dm1; // 84 + 0.6*35 = 105 °C
    expect(warn.dtcs.map((d) => [d.spn, d.fmi])).toEqual([[110, 16]]);
    expect(warn.lamps.amberWarning).toBe('On');
    expect(warn.lamps.redStop).toBe('Off');
    const stop = j1939('overheat', 45).dm1; // 111 °C
    expect(stop.dtcs.map((d) => [d.spn, d.fmi])).toEqual([[110, 0]]);
    expect(stop.lamps.redStop).toBe('On');
    expect(partForSpn(110)).toBe('cooling');
  });

  it('low oil pressure raises SPN 100 and points at lubrication', () => {
    const { dm1, num } = j1939('low-oil-pressure', 40); // 380 - 320 = 60 kPa
    expect(num(100)).toBe(60);
    expect(dm1.dtcs.map((d) => [d.spn, d.fmi])).toEqual([[100, 1]]);
    expect(partForSpn(100)).toBe('lube');
  });

  it('a 19-bit SPN survives the DM1 packing', () => {
    const st = { ...simState('normal', 0), dtcs: [{ spn: 520200, fmi: 31 - 1, oc: 5 }] };
    const f = simJ1939Frames(st).find((x) => parseId(x.id).pgn === PGN_DM1)!;
    expect(decodeDm1(f.data).dtcs[0]).toMatchObject({ spn: 520200, fmi: 30, oc: 5 });
  });

  it('MPU failure: speed reads as an error, SPN 190 FMI 8 is active, and the MPU finding appears', () => {
    const { vals, dm1 } = j1939('mpu-fault', 10);
    expect(vals.get(190)).toEqual({ status: 'error' });
    expect(dm1.dtcs.map((d) => [d.spn, d.fmi])).toEqual([[190, 8]]);
    expect(mpuFindings({ activeAlarmNames: [], dtcSpns: [190], speedStatus: 'error' }).length).toBeGreaterThan(0);
    expect(partForSpn(190)).toBe('mpu');
  });

  it('hunting shows a steady-state band well above normal running at the 2 s sample rate', () => {
    const band = (s: Scenario) => steadyBand(Array.from({ length: 15 }, (_, i) => j1939(s, i * 2).num(190)!), 1500)!.bandPct!;
    expect(band('normal')).toBeLessThan(0.1);
    expect(band('hunting')).toBeGreaterThan(4);
  });
});

describe('GenComm simulator round-trip through the real frame parser and decoder', () => {
  it('page 4 instruments decode to the simulated values', () => {
    const { st, read } = gencomm('normal', 3);
    const p4 = read(4, 0, PAGE4_COUNT);
    const get = (k: string) => { const f = PAGE4.find((x) => x.key === k)!; return decode(p4, f.offset, f.kind, f.scale); };
    expect(get('oilP')).toEqual({ value: st.oilKpa });
    expect(get('coolT')).toEqual({ value: Math.round(st.coolantC) });
    expect(get('genHz')).toEqual({ value: st.hz });
    expect(get('v1n')).toEqual({ value: Math.round((st.voltsLN * 10 - 6)) / 10 });
    expect(get('i1')).toEqual({ value: st.amps });
    expect(get('mainsHz')).toEqual({ sentinel: 'Unimplemented' });
  });

  it('page 3, page 7 and page 17 decode', () => {
    const { read } = gencomm('overheat', 45);
    expect(decodeStatus(read(3, 0, PAGE3_COUNT)).flags).toEqual(expect.arrayContaining(['Shutdown alarm active', 'Warning alarm active']));
    expect(decode(read(7, 6, 2), 0, 'u32', 1)).toEqual({ value: 1234.5 * 3600 });
    const dtc = decodeTroubleCodes(read(17, 0, PAGE17_COUNT));
    expect(dtc.active).toBe(1);
    expect(dtc.codes[0]).toMatchObject({ type: 'J1939', spn: 110, fmi: 0 });
    expect(dtc.lamps.redStop).toBe('On');
  });

  it('page 154: normal has no active alarm; each fault scenario activates the matching named alarm', () => {
    const active = (s: Scenario, t: number) => decodeAlarms154(gencomm(s, t).read(154, 0, PAGE154_COUNT)).filter((a) => a.active).map((a) => `${a.name}:${a.condition}`);
    expect(active('normal', 5)).toEqual([]);
    expect(active('overheat', 45)).toEqual(['High coolant temperature:Shutdown']);
    expect(active('low-oil-pressure', 30)).toEqual(['Low oil pressure:Warning']); // 140 kPa
    expect(active('mpu-fault', 10)).toEqual(['Loss of magnetic pick up:Shutdown']);
    expect(partForAlarm('Loss of magnetic pick up')).toBe('mpu');
    expect(partForAlarm('High coolant temperature')).toBe('cooling');
    expect(partForAlarm('Low oil pressure')).toBe('lube');
  });

  it('MPU failure: controller speed shows a transducer fault while generator frequency stays normal', () => {
    const p4 = gencomm('mpu-fault', 10).read(4, 0, PAGE4_COUNT);
    expect(decode(p4, 6, 'u16', 1)).toEqual({ sentinel: 'Transducer fault' });
    expect(decode(p4, 7, 'u16', 0.1)).toEqual({ value: 50 });
  });

  it('unset registers read 0xFFFF', () => {
    expect(simRead(new Map(), 100, 3)).toEqual([0xffff, 0xffff, 0xffff]);
  });
});

describe('Workshop test simulator', () => {
  it('compression: the chosen weak cylinder is lowest and fails a user-entered minimum', () => {
    const vals = Array.from({ length: 6 }, (_, i) => simTestValue('compression', i + 1, 4));
    const rep = cylinderReport(vals, { min: 24, maxSpreadPct: 10 });
    expect(rep.lowest).toBe(vals[3]);
    expect(rep.results.filter((r) => r.verdict === 'fail').map((r) => r.cylinder)).toEqual([4]);
    expect(rep.spreadVerdict).toBe('fail');
  });

  it('unit conversion: 1 bar = 100 kPa = 0.1 MPa = 14.5038 psi; 1 ml/1000 strokes = 1 mm³/stroke', () => {
    expect(simToUnit(10, 'kPa')).toBe(1000);
    expect(simToUnit(250, 'MPa')).toBe(25);
    expect(simToUnit(10, 'psi')).toBe(145);
    expect(simToUnit(60, 'ml/1000 strokes')).toBe(60);
  });

  it('gauge trace rises to the peak and never exceeds it', () => {
    expect(simGaugeTrace(28, 0)).toBe(0);
    expect(simGaugeTrace(28, 1)).toBeLessThan(28);
    expect(simGaugeTrace(28, 10)).toBeCloseTo(28, 1);
    for (let t = 0; t < 20; t += 0.1) expect(simGaugeTrace(28, t)).toBeLessThanOrEqual(28);
  });
});

describe('Screens label simulated data and keep the simulator off the wire', () => {
  const src = (p: string) => readFileSync(p, 'utf8');
  it('every live screen offers the simulator and shows the SIMULATED banner', () => {
    for (const f of ['EngineEcuPanel', 'LiveControllerPanel']) {
      const s = src(`components/generator-oracle/restored/${f}.tsx`);
      expect(s).toContain('<SimControls');
      expect(s).toContain('<SimBanner');
      expect(s).toContain('<SystemDiagram');
      expect(s).toContain('<Trend');
    }
    expect(src('components/generator-oracle/restored/LiveVisuals.tsx')).toContain('SIMULATED: training data, not a real generator.');
    expect(src('components/generator-oracle/restored/GaugeReader.tsx')).toContain('SIMULATED GAUGE');
    expect(src('components/generator-oracle/restored/CylinderTestRecorder.tsx')).toContain('<CylinderBars');
  });
  it('the simulator never writes to a port', () => {
    const s = src('lib/generator-oracle/live/simulator.ts');
    expect(s).not.toMatch(/getWriter|requestPort|navigator/);
  });
  it('every scenario has a description', () => {
    expect(Object.keys(SCENARIOS)).toEqual(['normal', 'overheat', 'low-oil-pressure', 'hunting', 'mpu-fault']);
  });
});
