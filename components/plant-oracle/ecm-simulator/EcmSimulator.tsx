'use client';

/**
 * ECM fault simulator (owner brief 19 Dec 2026). Live: the engine, sensors and ECM run in this browser four
 * times a second (lib/plant-oracle/ecmSim.ts). SIMULATE ONLY: nothing here connects to a real machine.
 *
 * Panels: question box; key switch, throttle and load; warning lamps; dial and bar gauges; the machine's
 * display with its keypad (active and stored codes, clear stored codes with a service code, live data, code
 * lookup, lamp test); the service tool (read, clear active, clear stored); faults to introduce and repair;
 * the multimeter on the circuit drawing; the sensor reader (live data with signal volts); the code answer
 * with its drawings; the event log.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SENSORS, FAULTS, FAULT_BY_ID, SENSOR_BY_ID, MACHINE_TYPES, SYSTEM_EFFECT, initialState, step, setKey, inject, repair, startRegen,
  setPlug, clearCodes, measure, probePoints, ecmValue, ecmVolts, lamps, derate, trueValue, fmtT,
  type SimState, type MeterMode, type MachineType, type SystemId,
} from '@/lib/plant-oracle/ecmSim';
import { FMI_TABLE } from '@/lib/plant-oracle/j1939';
import { Dial, Bar, Lamps, MeterFace } from './Gauges';
import { CircuitDrawing } from './SimDrawings';
import { CodeExplainer, spnName } from './CodeExplainer';
import AskSimulator from './AskSimulator';

const btn = 'rounded border border-slate-500 px-3 py-1 text-sm hover:bg-white/10 disabled:opacity-40';
const sel = 'rounded border border-slate-600 bg-slate-950 px-2 py-1 text-sm text-white';
const MODE_LABEL: Record<MeterMode, string> = { dcv: 'DC volts', acv: 'AC volts', ohm: 'Ohms', hz: 'Frequency' };
const SERVICE_CODE = '1234';
const MENU = ['Active codes', 'Stored codes', 'Clear stored codes', 'Live data', 'Code lookup', 'Lamp test'] as const;
type Screen = 'home' | 'menu' | 'active' | 'stored' | 'clear' | 'live' | 'lookup' | 'lamp';
const SCREEN_OF: Screen[] = ['active', 'stored', 'clear', 'live', 'lookup', 'lamp'];

export default function EcmSimulator() {
  const [st, setSt] = useState<SimState>(initialState);
  const [paused, setPaused] = useState(false);
  const [machine, setMachine] = useState<MachineType>('excavator');
  const [pick, setPick] = useState(FAULTS[0].id);
  const [selected, setSelected] = useState<{ spn: number; fmi: number } | null>(null);
  const [toolMsg, setToolMsg] = useState('');
  const [meterSensor, setMeterSensor] = useState('oil-p');
  const [mode, setMode] = useState<MeterMode>('dcv');
  const [red, setRed] = useState('sig');
  const [black, setBlack] = useState('chassis');
  const [reveal, setReveal] = useState(false);
  // display
  const [screen, setScreen] = useState<Screen>('home');
  const [cursor, setCursor] = useState(0);
  const [entry, setEntry] = useState('');
  const [dispMsg, setDispMsg] = useState('');
  const [lampTest, setLampTest] = useState(false);
  const explainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    const h = setInterval(() => setSt((s) => step(s, 0.25)), 250);
    return () => clearInterval(h);
  }, [paused]);

  const lit = lamps(st);
  const shownLamps = lampTest ? { amber: true, red: true, mil: true, protect: true } : lit;
  const dr = derate(st);
  const active = st.dtcs.filter((d) => d.active);
  const stored = st.dtcs.filter((d) => !d.active);
  const v = (id: string) => ecmValue(st, id);
  const meterS = SENSOR_BY_ID[meterSensor];
  const points = useMemo(() => probePoints(meterS.circuit), [meterS.circuit]);
  const reading = measure(st, meterSensor, mode, red, black);
  const meterFault = st.faults.map((id) => FAULT_BY_ID[id]).find((f) => f.sensor === meterSensor || (f.kind === 'supply-short' && meterS.circuit === 'ratiometric'));
  const unplugged = st.unplugged.includes(meterSensor);

  function pickMeter(id: string) {
    setMeterSensor(id);
    const p = probePoints(SENSOR_BY_ID[id].circuit);
    // Black probe on the circuit's ground reference (chassis or battery negative), red on the first test point.
    setRed(p[0].id); setBlack((p.find((x) => x.id === 'chassis' || x.id === 'bat-') ?? p[p.length - 1]).id);
  }
  function show(spn: number, fmi: number) { setSelected({ spn, fmi }); setTimeout(() => explainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }
  function load(faultId: string) {
    setSt((s) => { let n = s.key === 'off' ? setKey(s, 'on') : s; if (n.key === 'on' && !n.shutdownReason) n = setKey(n, 'running'); return inject({ ...n, throttle: Math.max(n.throttle, 60), load: Math.max(n.load, 60) }, faultId); });
    pickMeter(FAULT_BY_ID[faultId].sensor);
    document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth' });
  }
  function tool(which: 'active' | 'stored') { const r = clearCodes(st, which); setSt(r.state); setToolMsg(r.message); }

  // display keypad
  function key(k: string) {
    if (st.key === 'off') { setDispMsg(''); return; }
    if (k === 'MENU') { setScreen('menu'); setCursor(0); setEntry(''); setDispMsg(''); return; }
    if (k === 'ESC') { setScreen(screen === 'menu' ? 'home' : 'menu'); setEntry(''); setDispMsg(''); return; }
    const list = screen === 'active' ? active : screen === 'stored' ? stored : screen === 'live' ? SENSORS : screen === 'menu' ? MENU : [];
    if (k === '▲') { setCursor((c) => Math.max(0, c - 1)); return; }
    if (k === '▼') { setCursor((c) => Math.min(Math.max(0, list.length - 1), c + 1)); return; }
    if (screen === 'menu') {
      const n = Number(k);
      const idx = k === 'OK' ? cursor : n >= 1 && n <= MENU.length ? n - 1 : -1;
      if (idx >= 0) { const sc = SCREEN_OF[idx]; setScreen(sc); setCursor(0); setEntry(''); setDispMsg('');
        if (sc === 'lamp') { setLampTest(true); setTimeout(() => setLampTest(false), 2500); } }
      return;
    }
    if (screen === 'active' || screen === 'stored') {
      if (k === 'OK') { const d = (screen === 'active' ? active : stored)[cursor]; if (d) show(d.spn, d.fmi); }
      return;
    }
    if (screen === 'clear' || screen === 'lookup') {
      if (/^[0-9.]$/.test(k)) { setEntry((e) => (e + k).slice(0, 10)); return; }
      if (k === 'DEL') { setEntry((e) => e.slice(0, -1)); return; }
      if (k === 'OK') {
        if (screen === 'clear') {
          if (entry !== SERVICE_CODE) { setDispMsg('Wrong service code.'); setEntry(''); return; }
          const r = clearCodes(st, 'stored'); setSt(r.state);
          setDispMsg(r.message + (active.length ? ' Active codes stay until their faults are repaired.' : '')); setEntry('');
        } else {
          const m = entry.match(/^(\d{1,6})\.(\d{1,2})$/);
          if (!m) { setDispMsg('Enter SPN . FMI, e.g. 110.3'); return; }
          show(Number(m[1]), Number(m[2])); setDispMsg(`SPN ${Number(m[1])} FMI ${Number(m[2])}: shown below the simulator.`);
        }
      }
    }
  }

  const fmiText = (f: number) => FMI_TABLE.find((x) => x.fmi === f)?.meaning ?? `FMI ${f}`;
  const displayLines = (): string[] => {
    if (st.key === 'off') return [];
    if (lampTest) return ['LAMP TEST', 'All lamps on for 2 seconds.'];
    switch (screen) {
      case 'home': return [`${Math.round(st.key === 'running' ? (v('crank') ?? v('cam') ?? 0) : 0)} rpm   ${v('cool-t') === null ? '--' : Math.round(v('cool-t')!)} °C   ${st.battV.toFixed(1)} V`, active.length ? `${active.length} ACTIVE FAULT(S): press MENU` : 'No active faults', dr.pct < 100 ? `POWER LIMITED ${dr.pct}%` : '', st.shutdownReason ? 'ENGINE STOPPED BY PROTECTION' : ''].filter(Boolean);
      case 'menu': return ['MENU', ...MENU.map((m, i) => `${i === cursor ? '>' : ' '} ${i + 1} ${m}`)];
      case 'active': case 'stored': {
        const list = screen === 'active' ? active : stored;
        return [screen === 'active' ? 'ACTIVE CODES' : 'STORED CODES', ...(list.length ? list.map((d, i) => `${i === cursor ? '>' : ' '} SPN ${d.spn} FMI ${d.fmi}  x${d.oc}`) : ['none']), list.length ? 'OK = explain' : ''];
      }
      case 'clear': return ['CLEAR STORED CODES', `Service code: ${'*'.repeat(entry.length)}_`, 'Digits then OK', dispMsg];
      case 'lookup': return ['CODE LOOKUP', `SPN.FMI: ${entry}_`, 'e.g. 110.3 then OK', dispMsg];
      case 'live': return ['LIVE DATA', ...SENSORS.slice(cursor, cursor + 5).map((s) => { const x = ecmValue(st, s.id); return `${s.spn} ${s.name.slice(0, 18)}: ${x === null ? 'FAULT' : x.toFixed(x < 10 ? 1 : 0)} ${s.unit}`; })];
      default: return [];
    }
  };

  const groups = useMemo(() => {
    const g: Partial<Record<SystemId, typeof FAULTS[number][]>> = {};
    for (const f of FAULTS) (g[SENSOR_BY_ID[f.sensor].system] ??= []).push(f);
    return g;
  }, []);

  return (
    <div className="space-y-8">
      <AskSimulator machine={machine} onLoad={load} />

      <section id="simulator" className="rounded-lg border border-amber-400/30 bg-slate-950/60 p-4 md:p-6 space-y-6" aria-labelledby="sim-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="sim-h" className="text-2xl font-bold">The simulator <span className="ml-2 rounded bg-red-600 px-2 py-0.5 text-xs align-middle">LIVE · SIMULATED</span></h2>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label>Machine <select className={sel} value={machine} onChange={(e) => setMachine(e.target.value as MachineType)}>{Object.entries(MACHINE_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <button className={btn} type="button" onClick={() => setPaused((p) => !p)}>{paused ? 'Resume' : 'Pause'}</button>
            <button className={btn} type="button" onClick={() => { setSt(initialState()); setSelected(null); setToolMsg(''); setScreen('home'); }}>Reset</button>
            <span className="text-slate-400">time {fmtT(st.t)}</span>
          </div>
        </div>

        {/* key, throttle, load, lamps */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-3 rounded border border-slate-700 p-3">
            <p className="text-sm font-semibold">Key switch</p>
            <div className="flex gap-2">{(['off', 'on', 'running'] as const).map((k) => <button key={k} type="button" onClick={() => setSt((s) => setKey(s, k))} className={`${btn} ${st.key === k ? 'bg-amber-500 text-slate-900 border-amber-500' : ''}`}>{k === 'running' ? 'START' : k.toUpperCase()}</button>)}</div>
            <label className="block text-sm">Throttle {st.throttle}%<input type="range" min={0} max={100} value={st.throttle} onChange={(e) => setSt((s) => ({ ...s, throttle: Number(e.target.value) }))} className="w-full" /></label>
            <label className="block text-sm">Load {st.load}%<input type="range" min={0} max={100} value={st.load} onChange={(e) => setSt((s) => ({ ...s, load: Number(e.target.value) }))} className="w-full" /></label>
          </div>
          <div className="space-y-2 rounded border border-slate-700 p-3 lg:col-span-2">
            <Lamps on={shownLamps} />
            {dr.pct < 100 && <p className="text-sm text-sky-300">Power limited to {dr.pct}%: {dr.why}</p>}
            {st.shutdownReason && <p className="text-sm text-red-300 font-semibold">{st.shutdownReason}</p>}
            <p className="text-xs text-slate-400">Check-engine lamps light only while a code is active. Amber = warning, red = stop the engine, MIL = emissions fault, protection = the ECM is limiting power.</p>
            <div className="flex flex-wrap gap-2 text-xs">
              {active.map((d) => <button key={`${d.spn}-${d.fmi}`} type="button" onClick={() => show(d.spn, d.fmi)} className={`rounded px-2 py-1 font-mono ${d.lamp === 'red' ? 'bg-red-600' : d.lamp === 'mil' ? 'bg-orange-600' : 'bg-amber-600'} text-white`}>ACTIVE {d.spn}-{d.fmi} ×{d.oc}</button>)}
              {stored.map((d) => <button key={`s${d.spn}-${d.fmi}`} type="button" onClick={() => show(d.spn, d.fmi)} className="rounded bg-slate-700 px-2 py-1 font-mono text-slate-200">stored {d.spn}-{d.fmi} ×{d.oc}</button>)}
            </div>
          </div>
        </div>

        {/* gauges */}
        <div>
          <h3 className="text-lg font-semibold mb-2">Gauges (what the ECM reads)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <Dial label="Engine speed" unit="rpm" value={st.key === 'off' ? 0 : v('crank') ?? v('cam')} min={0} max={2600} red={[2300, 2600]} />
            <Dial label="Coolant" unit="°C" value={st.key === 'off' ? null : v('cool-t')} min={0} max={130} red={[105, 130]} />
            <Dial label="Oil pressure" unit="kPa" value={st.key === 'off' ? null : v('oil-p')} min={0} max={800} red={[0, 100]} />
            <Dial label="Boost" unit="kPa" value={st.key === 'off' ? null : v('boost-p')} min={0} max={300} />
            <Dial label="Rail pressure" unit="MPa" value={st.key === 'off' ? null : v('rail-p')} min={0} max={200} />
            <Dial label="Battery" unit="V" value={st.battV} min={16} max={32} red={[16, 23]} decimals={1} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 mt-3">
            <Bar label="Fuel delivery pressure" value={st.key === 'off' ? null : v('fuel-p')} max={800} unit="kPa" />
            <Bar label="DPF soot load" value={Math.round(st.soot * 100)} max={120} unit="%" warnAt={85} />
            <Bar label="DEF dosing pressure" value={st.key === 'off' ? null : v('def-p')} max={1000} unit="kPa" />
            <Bar label="Intake temperature" value={st.key === 'off' ? null : v('intake-t')} max={130} unit="°C" />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* display + keypad */}
          <div className="rounded border border-slate-700 p-3">
            <h3 className="text-lg font-semibold mb-2">Machine display and keypad</h3>
            <div className="rounded-lg border-4 border-slate-700 bg-[#0b2a1a] p-3 font-mono text-sm text-emerald-300 min-h-[150px]" aria-live="polite" data-sim-display>
              {st.key === 'off' ? <span className="text-slate-600">display off (key OFF)</span> : displayLines().map((l, i) => <div key={i} className="whitespace-pre">{l}</div>)}
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1 max-w-sm">
              {['1', '2', '3', 'MENU', '▲', '4', '5', '6', 'ESC', '▼', '7', '8', '9', 'DEL', 'OK', '.', '0'].map((k) => <button key={k} type="button" onClick={() => key(k)} className="rounded bg-slate-800 px-2 py-2 text-sm font-semibold hover:bg-slate-700" aria-label={`Display key ${k}`}>{k}</button>)}
            </div>
            <p className="text-xs text-slate-400 mt-2">MENU opens diagnostics. Clearing stored codes asks for a service code: in this simulator it is {SERVICE_CODE}. On a real machine the service menu is opened with a button sequence or a service password given in its service manual or held by the dealer.</p>
          </div>

          {/* service tool */}
          <div className="rounded border border-slate-700 p-3 space-y-2">
            <h3 className="text-lg font-semibold">Service tool (laptop on the diagnostic connector)</h3>
            <div className="flex flex-wrap gap-2">
              <button className={btn} type="button" onClick={() => setToolMsg(st.key === 'off' ? 'No response: key ON first.' : st.faults.includes('can-short') ? 'No response from the engine ECM: CAN bus fault.' : `Read ${active.length} active and ${stored.length} stored code(s).`)}>Read codes</button>
              <button className={btn} type="button" onClick={() => tool('active')}>Clear active codes (DM11)</button>
              <button className={btn} type="button" onClick={() => tool('stored')}>Clear stored codes (DM3)</button>
            </div>
            {toolMsg && <p className="text-sm text-amber-200" data-tool-msg>{toolMsg}</p>}
            <table className="w-full text-xs font-mono">
              <thead><tr className="text-left text-slate-400"><th>State</th><th>SPN</th><th>FMI</th><th>Count</th><th>Meaning</th></tr></thead>
              <tbody>{st.dtcs.map((d) => <tr key={`${d.spn}-${d.fmi}`} className="border-t border-slate-800 cursor-pointer hover:bg-white/5" onClick={() => show(d.spn, d.fmi)}><td className={d.active ? 'text-red-300' : 'text-slate-400'}>{d.active ? 'ACTIVE' : 'stored'}</td><td>{d.spn}</td><td>{d.fmi}</td><td>{d.oc}</td><td className="font-sans">{spnName(d.spn)}: {fmiText(d.fmi)}</td></tr>)}</tbody>
            </table>
            {st.dtcs.length === 0 && <p className="text-xs text-slate-500">No codes in memory.</p>}
          </div>
        </div>

        {/* faults */}
        <div className="rounded border border-slate-700 p-3 space-y-3">
          <h3 className="text-lg font-semibold">Introduce a fault, find it, repair it</h3>
          <div className="flex flex-wrap gap-2 items-center">
            <select className={sel} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Fault to introduce">
              {Object.entries(groups).map(([sys, fs]) => <optgroup key={sys} label={SYSTEM_EFFECT[sys as SystemId].system}>{fs!.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</optgroup>)}
            </select>
            <button type="button" className="rounded bg-amber-500 px-3 py-1 text-sm font-semibold text-slate-900 hover:bg-amber-400" onClick={() => load(pick)}>Introduce</button>
            <button type="button" className={btn} onClick={() => setSt((s) => startRegen(s))}>Parked DPF regeneration</button>
            {st.regen > 0 && <span className="text-xs text-amber-300">Regenerating: {Math.ceil(st.regen)} s left</span>}
          </div>
          {st.faults.length > 0 && <ul className="space-y-1 text-sm">
            {st.faults.map((id) => <li key={id} className="flex flex-wrap items-center gap-2"><span className="text-red-300">●</span><span>{reveal ? FAULT_BY_ID[id].title : `A fault on: ${SENSOR_BY_ID[FAULT_BY_ID[id].sensor].name}`}</span><button type="button" className={btn} onClick={() => setSt((s) => repair(s, id))}>{FAULT_BY_ID[id].repair}</button></li>)}
          </ul>}
          <label className="text-xs text-slate-400 flex items-center gap-2"><input type="checkbox" checked={reveal} onChange={(e) => setReveal(e.target.checked)} /> Show the exact fault (training: leave it off and find it with the meter first)</label>
        </div>

        {/* multimeter */}
        <div className="rounded border border-slate-700 p-3" id="multimeter">
          <h3 className="text-lg font-semibold mb-2">Multimeter on the circuit</h3>
          <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
            <div className="space-y-2">
              <MeterFace text={reading.text} mode={mode} label={MODE_LABEL[mode]} />
              <p className="text-xs text-slate-300" data-meter-note>{reading.note}</p>
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-sm items-center">
                <label>Circuit <select className={sel} value={meterSensor} onChange={(e) => pickMeter(e.target.value)}>{SENSORS.map((s) => <option key={s.id} value={s.id}>{s.name} (SPN {s.spn})</option>)}</select></label>
                <label>Dial <select className={sel} value={mode} onChange={(e) => setMode(e.target.value as MeterMode)}>{(Object.keys(MODE_LABEL) as MeterMode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}</select></label>
              </div>
              <div className="flex flex-wrap gap-2 text-sm items-center">
                <label className="text-red-300">Red probe <select className={sel} value={red} onChange={(e) => setRed(e.target.value)}>{points.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
                <label>Black probe <select className={sel} value={black} onChange={(e) => setBlack(e.target.value)}>{points.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
                {(meterS.circuit === 'ratiometric' || meterS.circuit === 'ntc') && <button type="button" className={btn} onClick={() => setSt((s) => setPlug(s, meterSensor, unplugged))}>{unplugged ? 'Plug the connector back in' : 'Unplug the connector'}</button>}
                <span className="text-xs text-slate-400">Key: {st.key.toUpperCase()}</span>
              </div>
              <CircuitDrawing kind={meterS.circuit} fault={reveal ? meterFault?.kind : undefined} red={red} black={black} unplugged={unplugged} />
              {unplugged && <p className="text-xs text-amber-300">Connector unplugged: the ECM now sees an open circuit and sets its own code. Plug it back in when you finish.</p>}
            </div>
          </div>
        </div>

        {/* sensor reader */}
        <div className="rounded border border-slate-700 p-3 overflow-x-auto" id="sensor-reader">
          <h3 className="text-lg font-semibold mb-2">Sensor reader (live data)</h3>
          <table className="w-full text-xs">
            <thead><tr className="text-left text-slate-400"><th className="pr-2">SPN</th><th className="pr-2">Sensor</th><th className="pr-2">ECM reads</th><th className="pr-2">Signal volts</th><th className="pr-2">Actual (mechanical gauge)</th><th>Status</th></tr></thead>
            <tbody>{SENSORS.filter((s) => s.circuit !== 'can' && s.circuit !== 'solenoid').map((s) => {
              const x = ecmValue(st, s.id), sv = ecmVolts(st, s.id), real = trueValue(st, s.id);
              const codes = active.filter((d) => d.spn === s.spn);
              return (<tr key={s.id} className="border-t border-slate-800">
                <td className="pr-2 font-mono">{s.spn}</td><td className="pr-2">{s.name}</td>
                <td className="pr-2 font-mono">{st.key === 'off' ? '-' : x === null ? <span className="text-red-300">no valid reading</span> : `${x.toFixed(x < 10 ? 2 : 0)} ${s.unit}`}</td>
                <td className="pr-2 font-mono">{sv === null ? '-' : `${sv.toFixed(2)} V`}</td>
                <td className="pr-2 font-mono">{s.id === 'wif' ? (real > 0.5 ? 'water present' : 'dry') : `${real.toFixed(real < 10 ? 2 : 0)} ${s.unit}`}</td>
                <td>{codes.length ? <span className="text-red-300">{codes.map((d) => `FMI ${d.fmi}`).join(', ')}</span> : st.key === 'off' ? '-' : <span className="text-emerald-300">OK</span>}</td>
              </tr>);
            })}</tbody>
          </table>
        </div>

        <div className="rounded border border-slate-700 p-3">
          <h3 className="text-sm font-semibold mb-1">Event log</h3>
          <div className="max-h-40 overflow-y-auto font-mono text-xs text-slate-300" data-sim-log>{[...st.log].reverse().map((l, i) => <div key={i}>{l}</div>)}</div>
        </div>
      </section>

      <div ref={explainRef} id="code-answer">
        {selected ? <CodeExplainer spn={selected.spn} fmi={selected.fmi} machine={machine} onLoad={load} /> : <p className="text-sm text-slate-400">Pick any code in the simulator, on the display (OK) or in the service tool list to see its full answer and drawings here.</p>}
      </div>
    </div>
  );
}
