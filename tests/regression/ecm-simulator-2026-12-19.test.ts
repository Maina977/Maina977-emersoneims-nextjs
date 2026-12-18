/**
 * ECM fault simulator (owner brief 19 Dec 2026). Every fault is driven through the simulator and must raise
 * exactly the codes it promises; every code it can raise must exist in the engine makers' lists we hold;
 * clearing must follow the real rule (an active code returns while the fault is there); the multimeter must
 * read what the circuit physics says.
 */
import { describe, it, expect } from 'vitest';
import data from '@/lib/plant-oracle/data/engine-codes.json';
import {
  FAULTS, SENSORS, initialState, step, setKey, inject, repair, clearCodes, measure, setPlug, startRegen, detect, lamps, derate,
  ntcOhms, ntcVolts, ntcTempFromVolts, ratioVolts, SENSOR_BY_ID, WINDOW, matchFaults, intentOf, faultsForCode, drawKindFor,
  SYSTEM_EFFECT, DERATE_ON_MACHINE, CLEAR_METHODS, CLEAR_RULES, probePoints, type SimState,
} from '@/lib/plant-oracle/ecmSim';

const RECORDS = (data as { records: { s: number; i: number }[] }).records;
const held = (spn: number, fmi: number) => RECORDS.some((r) => r.s === spn && r.i === fmi);

/** Start, warm up, then run at full throttle and load for `secs` with the fault in. */
function drive(faultId: string, secs = 240): SimState {
  let st = setKey(initialState(), 'on');
  st = setKey(st, 'running');
  for (let i = 0; i < 400; i++) st = step(st, 0.25); // warm-up 100 s
  st = { ...st, throttle: 100, load: 80 };
  st = inject(st, faultId);
  for (let i = 0; i < secs * 4; i++) {
    st = step(st, 0.25);
    if (st.key !== 'running' && !st.shutdownReason) break;
  }
  return st;
}
const seen = (st: SimState) => st.dtcs.map((d) => `${d.spn}-${d.fmi}`);

describe('ECM simulator: faults raise the promised codes', () => {
  it('has at least 24 faults across every circuit type', () => {
    expect(FAULTS.length).toBeGreaterThanOrEqual(24);
    const circuits = new Set(FAULTS.map((f) => SENSOR_BY_ID[f.sensor].circuit));
    for (const c of ['ratiometric', 'ntc', 'magnetic', 'solenoid', 'supply', 'battery', 'can']) expect(circuits).toContain(c);
  });

  it('a healthy engine runs with no codes and no lamps', () => {
    let st = setKey(setKey(initialState(), 'on'), 'running');
    st = { ...st, throttle: 100, load: 80 };
    for (let i = 0; i < 2000; i++) st = step(st, 0.25);
    expect(seen(st)).toEqual([]);
    expect(lamps(st)).toEqual({ amber: false, red: false, mil: false, protect: false });
    expect(st.rpm).toBeGreaterThan(2100);
  });

  for (const f of FAULTS) {
    it(`${f.id}: raises ${f.expect.map((e) => `${e.spn}-${e.fmi}`).join(', ')}`, () => {
      const st = drive(f.id);
      for (const e of f.expect) expect(seen(st), `${f.id} should raise ${e.spn}-${e.fmi}`).toContain(`${e.spn}-${e.fmi}`);
    });
  }

  it('every code the simulator can raise is in the makers\' lists we hold', () => {
    const codes = new Set<string>();
    for (const f of FAULTS) { const st = drive(f.id); for (const d of st.dtcs) codes.add(`${d.spn}-${d.fmi}`); }
    for (const c of codes) { const [s, i] = c.split('-').map(Number); expect(held(s, i), `SPN ${s} FMI ${i} not held`).toBe(true); }
    for (const f of FAULTS) for (const e of f.expect) expect(held(e.spn, e.fmi)).toBe(true);
  });
});

describe('ECM simulator: protection, derate and lamps', () => {
  it('critical oil pressure shuts the engine down with the red lamp', () => {
    const st = drive('oil-real-low');
    expect(st.shutdownReason).toMatch(/oil pressure/);
    expect(st.key).toBe('on');
    expect(st.dtcs.find((d) => d.spn === 100 && d.fmi === 1)?.lamp).toBe('red');
  });
  it('overheating derates then shuts down', () => {
    const st = drive('cool-real-high');
    expect(st.shutdownReason).toMatch(/coolant/);
  });
  it('a throttle sensor fault holds idle (limp mode)', () => {
    const st = drive('pedal-open', 30);
    expect(st.rpm).toBeLessThan(900);
  });
  it('DEF fault left unrepaired reaches the inducement derate', () => {
    const st = drive('def-filter', 120);
    expect(derate(st).pct).toBe(50);
    expect(lamps(st).mil).toBe(true);
  });
  it('both speed signals lost stops the engine and it will not start', () => {
    let st = drive('crank-open', 10);
    st = inject(st, 'cam-open');
    for (let i = 0; i < 8; i++) st = step(st, 0.25);
    expect(st.key).toBe('on');
    st = setKey(st, 'running');
    expect(st.key).toBe('on');
  });
  it('a shorted 5 V supply takes several sensors down at once', () => {
    const st = drive('supply-short', 5);
    const n = st.dtcs.filter((d) => d.fmi === 4).length;
    expect(n).toBeGreaterThanOrEqual(5);
  });
});

describe('ECM simulator: clearing codes follows the real rule', () => {
  it('clearing an active code while the fault is present brings it straight back', () => {
    const st = drive('cool-short', 5);
    const r = clearCodes(st, 'active');
    expect(r.message).toMatch(/came straight back/);
    expect(r.state.dtcs.some((d) => d.spn === 110 && d.fmi === 4 && d.active)).toBe(true);
  });
  it('after the repair the code goes stored by itself, then clear stored removes it', () => {
    let st = drive('cool-short', 5);
    st = repair(st, 'cool-short');
    st = step(st, 0.25);
    const d = st.dtcs.find((x) => x.spn === 110 && x.fmi === 4)!;
    expect(d.active).toBe(false);
    expect(lamps(st).amber).toBe(false);
    const r = clearCodes(st, 'stored');
    expect(r.state.dtcs.length).toBe(0);
  });
  it('the ECM cannot be cleared with the key off or with the CAN bus shorted', () => {
    expect(clearCodes(initialState(), 'stored').message).toMatch(/asleep/);
    const st = drive('can-short', 3);
    expect(clearCodes(st, 'stored').message).toMatch(/CAN bus is shorted/);
  });
  it('soot cannot be repaired by clearing: it needs a regeneration', () => {
    let st = drive('dpf-soot', 60);
    expect(repair(st, 'dpf-soot').faults).toContain('dpf-soot');
    st = startRegen(st);
    for (let i = 0; i < 160; i++) st = step(st, 0.25);
    expect(st.soot).toBeLessThan(0.85);
  });
  it('an intermittent fault counts occurrences', () => {
    let st = drive('boost-intermittent', 4);
    st = repair(st, 'boost-intermittent'); st = step(st, 0.25);
    st = inject(st, 'boost-intermittent'); st = step(st, 0.25);
    expect(st.dtcs.find((d) => d.spn === 102 && d.fmi === 2)?.oc).toBe(2);
  });
  it('gives the clearing rules and three methods', () => {
    expect(CLEAR_RULES.length).toBeGreaterThanOrEqual(6);
    expect(CLEAR_METHODS.map((m) => m.method).join(' ')).toMatch(/display[\s\S]*service tool[\s\S]*itself/);
  });
});

describe('ECM simulator: multimeter physics', () => {
  it('NTC curve: 25 °C = 2,252 ohm; volts and temperature invert', () => {
    expect(Math.round(ntcOhms(25))).toBe(2252);
    for (const t of [0, 40, 85, 110]) expect(ntcTempFromVolts(ntcVolts(t))).toBeCloseTo(t, 6);
    expect(ntcVolts(25)).toBeCloseTo((5 * 2252) / 3252, 6);
  });
  it('ratiometric: 0.5 V at the bottom of the span, 4.5 V at the top', () => {
    const s = SENSOR_BY_ID['oil-p'];
    expect(ratioVolts(s, 0)).toBeCloseTo(0.5); expect(ratioVolts(s, 1000)).toBeCloseTo(4.5); expect(ratioVolts(s, 500)).toBeCloseTo(2.5);
    expect(WINDOW.low).toBeLessThan(0.5); expect(WINDOW.high).toBeGreaterThan(4.5);
  });
  it('open signal wire: sensor end reads a good signal, ECM end reads 0 V', () => {
    const st = drive('oil-open-signal', 3);
    expect(measure(st, 'oil-p', 'dcv', 'sig', 'chassis').value!).toBeGreaterThan(0.5);
    expect(measure(st, 'oil-p', 'dcv', 'ecm-sig', 'chassis').value).toBe(0);
    let off = setKey(st, 'off'); off = setPlug(off, 'oil-p', false);
    expect(measure(off, 'oil-p', 'ohm', 'sig', 'ecm-sig').text).toBe('OL');
  });
  it('ohms refused with the key on or the sensor plugged in', () => {
    const st = drive('cool-short', 2);
    expect(measure(st, 'cool-t', 'ohm', 'sig', 'chassis').note).toMatch(/key OFF/);
    const off = setKey(st, 'off');
    expect(measure(off, 'cool-t', 'ohm', 'sig', 'chassis').note).toMatch(/Unplug/);
    expect(measure(setPlug(off, 'cool-t', false), 'cool-t', 'ohm', 'sig', 'chassis').value).toBeLessThan(1);
  });
  it('unplugged NTC harness reads the 5 V pull-up', () => {
    let st = setKey(initialState(), 'on'); st = setPlug(st, 'cool-t', false);
    expect(measure(st, 'cool-t', 'dcv', 'sig', 'chassis').value).toBe(5);
    expect(detect(st).some((d) => d.spn === 110 && d.fmi === 3)).toBe(true);
  });
  it('CAN: 60 ohm healthy, near 0 shorted', () => {
    const off = setKey(initialState(), 'off');
    expect(measure(off, 'can', 'ohm', 'can-h', 'can-l').value).toBeCloseTo(60.2);
    const st = setKey(drive('can-short', 2), 'off');
    expect(measure(st, 'can', 'ohm', 'can-h', 'can-l').value).toBeLessThan(1);
  });
  it('crank pick-up: frequency = teeth × rpm / 60, open coil = OL', () => {
    let st = setKey(setKey(initialState(), 'on'), 'running');
    for (let i = 0; i < 40; i++) st = step(st, 0.25);
    const r = measure(st, 'crank', 'hz', 's-a', 's-b');
    expect(r.value).toBe(Math.round((60 * st.rpm) / 60));
    const o = setKey(drive('crank-open', 2), 'off');
    expect(measure(o, 'crank', 'ohm', 's-a', 's-b').text).toBe('OL');
  });
  it('charging: about 28 V running, falls with a failed alternator', () => {
    let st = setKey(setKey(initialState(), 'on'), 'running');
    for (let i = 0; i < 200; i++) st = step(st, 0.25);
    expect(measure(st, 'batt', 'dcv', 'bat+', 'bat-').value!).toBeGreaterThan(27.5);
    expect(drive('alternator').battV).toBeLessThan(24);
    expect(measure(st, 'batt', 'dcv', 'bat+', 'bat-').note).toMatch(/Charging normally/);
    const alt = drive('alternator');
    expect(measure(alt, 'batt', 'dcv', 'bat+', 'bat-').note).toMatch(/Not charging/);
  });
  it('every circuit has test points', () => { for (const s of SENSORS) expect(probePoints(s.circuit).length).toBeGreaterThanOrEqual(2); });
});

describe('ECM simulator: answers', () => {
  it('a question finds the matching fault', () => {
    expect(matchFaults('engine overheating and radiator hot')[0].id).toBe('cool-real-high');
    expect(matchFaults('throttle stuck at idle')[0].id).toBe('pedal-open');
    expect(matchFaults('water in fuel light')[0].id).toBe('wif');
    expect(matchFaults('zzzz qqqq')).toEqual([]);
  });
  it('recognises "how do I clear / erase / delete" and meter questions', () => {
    for (const q of ['how to clear codes', 'erase fault code', 'delete error', 'reset the ECM codes']) expect(intentOf(q)).toBe('clear');
    expect(intentOf('how to measure sensor volts with a multimeter')).toBe('meter');
  });
  it('codes map to simulator faults and to a drawing', () => {
    expect(faultsForCode(110, 4).map((f) => f.id)).toContain('cool-short');
    expect(drawKindFor(110, 3)).toBe('ntc');
    expect(drawKindFor(100, 1)).toBe('system');
    expect(drawKindFor(99999, 9)).toBe('can');
  });
  it('every system has a whole-machine meaning; every machine type a derate effect', () => {
    for (const s of SENSORS) expect(SYSTEM_EFFECT[s.system].risk.length).toBeGreaterThan(60);
    expect(Object.keys(DERATE_ON_MACHINE).length).toBe(5);
  });
});
