'use client';

/**
 * Live controller connection, READ-ONLY (Generator Oracle Phase B, 2026-12-08; owner uses a USB-RS485 adapter).
 * Browser Web Serial (Chrome / Edge on a computer) → USB-RS485 adapter → controller RS485 port (A/B, 0 V).
 * Modbus RTU function 3 only (lib/generator-oracle/modbus/rtu.ts); register map: DSE GenComm SP-228 Rev A
 * (lib/generator-oracle/modbus/gencomm.ts). Nothing is ever written to the controller or the engine.
 */
import { useEffect, useRef, useState } from 'react';
import LiveDiagnosis from './LiveDiagnosis';
import ControllerFindings from './ControllerFindings';
import { SimBanner, SimControls, SystemDiagram, Trend } from './LiveVisuals';
import { simState, simGencomm, simModbusReply, type Scenario } from '@/lib/generator-oracle/live/simulator';
import { partForAlarm, partForSpn, type PartId } from '@/lib/generator-oracle/live/parts';
import { buildReadRequest, parseReadReply, expectedReplyLength } from '@/lib/generator-oracle/modbus/rtu';
import {
  gencommAddress, decode, decodeStatus, decodeTroubleCodes, PAGE4, PAGE4_COUNT, PAGE3_COUNT, PAGE7_RUN_TIME_OFFSET, PAGE17_COUNT, PAGE154_COUNT, decodeAlarms154,
  type Reading, type AlarmState,
} from '@/lib/generator-oracle/modbus/gencomm';

/* Minimal Web Serial types (not in every TS lib). */
type SerialPortLike = {
  open(o: { baudRate: number; dataBits: number; stopBits: number; parity: 'none' | 'even' | 'odd' }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
};
type SerialLike = { requestPort(): Promise<SerialPortLike> };
const serialApi = (): SerialLike | null => (typeof navigator !== 'undefined' && 'serial' in navigator ? (navigator as unknown as { serial: SerialLike }).serial : null);

const BAUDS = [9600, 19200, 38400, 57600, 115200];
/** Page 4 readings and the diagram part their sender belongs to. */
const KEY_PART: Record<string, PartId> = { oilP: 'lube', oilT: 'lube', coolT: 'cooling', fuel: 'fuel', chgV: 'battery', batV: 'battery', rpm: 'mpu' };
const fmt = (r: Reading | undefined, unit: string) => (!r ? '—' : 'sentinel' in r ? r.sentinel : `${r.value.toLocaleString('en-KE')} ${unit}`);

export type Snapshot = {
  at: string;
  status?: ReturnType<typeof decodeStatus>;
  values: Record<string, Reading>;
  runHours?: Reading;
  dtc?: ReturnType<typeof decodeTroubleCodes>;
  alarms?: AlarmState[];
  errors: string[];
};

export default function LiveControllerPanel() {
  const [supported, setSupported] = useState(true);
  // 19200 bps: the default required by Modbus over Serial Line V1.02. Match the controller's own setting.
  const [baud, setBaud] = useState(19200);
  const [stopBits, setStopBits] = useState(2);
  const [slave, setSlave] = useState(1);
  const [connected, setConnected] = useState(false);
  const busy = useRef(false);
  const [msg, setMsg] = useState('');
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [log, setLog] = useState<Snapshot[]>([]);
  const port = useRef<SerialPortLike | null>(null);
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pending = useRef<number[]>([]);
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [simOn, setSimOn] = useState<Scenario | null>(null);
  const sim = useRef<{ s: Scenario; t0: number; map: Map<number, number> | null } | null>(null);

  useEffect(() => { setSupported(!!serialApi()); return () => { stopSim(); void disconnect(); }; }, []);

  async function transact(address: number, count: number): Promise<number[]> {
    if (sim.current?.map) {
      // Simulator: a complete simulated reply frame goes through the same frame parser as a real one.
      pending.current = simModbusReply(sim.current.map, slave, address, count);
      const r = parseReadReply(pending.current, slave, count);
      if (!r.ok) throw new Error(r.incomplete ? 'Simulated reply incomplete' : r.error);
      return r.registers;
    }
    const w = port.current?.writable?.getWriter();
    if (!w || !reader.current) throw new Error('Not connected');
    pending.current = [];
    try { await w.write(buildReadRequest(slave, address, count)); } finally { w.releaseLock(); }
    // Bytes arrive through the single read loop started in connect() (pump); no read is ever abandoned.
    const deadline = Date.now() + 1000;
    while (Date.now() < deadline) {
      const need = expectedReplyLength(pending.current, count);
      if (need !== null && pending.current.length >= need) break;
      await new Promise((res) => setTimeout(res, 10));
    }
    const r = parseReadReply(pending.current, slave, count);
    if (!r.ok) throw new Error(r.incomplete ? 'No reply within 1 s: check the slave ID, baud rate, stop bits and A/B wiring' : r.error);
    return r.registers;
  }

  async function poll() {
    if (busy.current) return;
    busy.current = true;
    const s: Snapshot = { at: new Date().toLocaleTimeString('en-KE'), values: {}, errors: [] };
    if (sim.current) sim.current.map = simGencomm(simState(sim.current.s, (Date.now() - sim.current.t0) / 1000));
    try {
      const p4 = await transact(gencommAddress(4, 0), PAGE4_COUNT);
      for (const f of PAGE4) s.values[f.key] = decode(p4, f.offset, f.kind, f.scale);
    } catch (e) { s.errors.push(`Instruments (page 4): ${(e as Error).message}`); }
    try { s.status = decodeStatus(await transact(gencommAddress(3, 0), PAGE3_COUNT)); } catch (e) { s.errors.push(`Status (page 3): ${(e as Error).message}`); }
    try {
      const rt = decode(await transact(gencommAddress(7, PAGE7_RUN_TIME_OFFSET), 2), 0, 'u32', 1);
      s.runHours = 'value' in rt ? { value: Math.round((rt.value / 3600) * 10) / 10 } : rt;
    } catch (e) { s.errors.push(`Run time (page 7): ${(e as Error).message}`); }
    try { s.dtc = decodeTroubleCodes(await transact(gencommAddress(17, 0), PAGE17_COUNT)); } catch (e) { s.errors.push(`Engine fault codes (page 17): ${(e as Error).message}`); }
    setSnap(s);
    // Page 154 is the alarm page of the 72xx/73xx/61xx/74xx MKII family; older units answer with an exception.
    try { s.alarms = decodeAlarms154(await transact(gencommAddress(154, 0), PAGE154_COUNT)); } catch (e) { s.errors.push(`Named alarms (page 154, 72xx/73xx/61xx/74xx MKII family): ${(e as Error).message}`); }
    setLog((l) => [...l.slice(-3599), s]);
    busy.current = false;
  }

  function startSim(sc: Scenario = scenario) {
    stopSim();
    sim.current = { s: sc, t0: Date.now(), map: null };
    setSnap(null); setLog([]); setMsg(''); setSimOn(sc);
    timer.current = setInterval(() => { void poll(); }, 2000);
    void poll();
  }

  function stopSim() {
    if (sim.current && timer.current) { clearInterval(timer.current); timer.current = null; }
    sim.current = null; busy.current = false;
    setSimOn(null);
  }

  async function connect() {
    setMsg('');
    const api = serialApi();
    if (!api) return;
    try {
      const p = await api.requestPort();
      stopSim(); setSnap(null); setLog([]);
      await p.open({ baudRate: baud, dataBits: 8, stopBits, parity: 'none' });
      port.current = p;
      const rd = p.readable!.getReader();
      reader.current = rd;
      // pump: one continuous read loop feeding the reply buffer until disconnect cancels the reader.
      void (async () => {
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            if (value) pending.current.push(...value);
          }
        } catch { /* port closed or unplugged */ }
      })();
      setConnected(true);
      setMsg('Connected. Reading every 2 seconds. Nothing is written to the controller.');
      timer.current = setInterval(() => { void poll(); }, 2000);
      void poll();
    } catch (e) {
      setMsg(`Could not open the port: ${(e as Error).message}`);
    }
  }

  async function disconnect() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    try { await reader.current?.cancel(); reader.current?.releaseLock(); } catch { /* already closed */ }
    try { await port.current?.close(); } catch { /* already closed */ }
    reader.current = null; port.current = null;
    setConnected(false);
  }

  function downloadCsv() {
    const keys = PAGE4.map((f) => f.key);
    const head = ['time', ...PAGE4.map((f) => `${f.label} (${f.unit})`), 'Run hours', 'Control mode', 'Alarm flags', 'Engine fault codes'];
    const cell = (r?: Reading) => (!r ? '' : 'sentinel' in r ? r.sentinel : String(r.value));
    const rows = log.map((s) => [s.at, ...keys.map((k) => cell(s.values[k])), cell(s.runHours), s.status?.controlMode ?? '', (s.status?.flags ?? []).join('; '), (s.dtc?.codes ?? []).map((c) => c.text).join('; ')]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `controller-log-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const v = snap?.values ?? {};
  const val = (k: string, unit: string, label = '') => (v[k] ? `${label}${fmt(v[k], unit)}` : undefined);
  const readings: Partial<Record<PartId, string>> = {
    fuel: val('fuel', '%', 'tank '), cooling: val('coolT', '°C'), lube: val('oilP', 'kPa'), mpu: val('rpm', 'RPM'), governor: val('genHz', 'Hz'),
    battery: val('batV', 'V'), alternator: val('i1', 'A', 'L1 '), avr: val('v1n', 'V', 'L1-N '),
    injection: 'read on the engine ECU', air: 'read on the engine ECU', turbo: 'read on the engine ECU', exhaust: 'read on the engine ECU',
  };
  const faulted: Partial<Record<PartId, string[]>> = {};
  const flag = (p: PartId | null, why: string) => { if (p) (faulted[p] ??= []).push(why); };
  for (const a of snap?.alarms ?? []) if (a.active) flag(partForAlarm(a.name), `${a.name}: ${a.condition}`);
  for (const c of snap?.dtc?.codes ?? []) if (c.spn !== undefined) flag(partForSpn(c.spn), c.text);
  for (const f of PAGE4) { const r = v[f.key]; if (r && 'sentinel' in r && r.sentinel === 'Transducer fault' && KEY_PART[f.key]) flag(KEY_PART[f.key], `${f.label}: transducer fault`); }
  const series = (k: string) => log.map((x) => x.values[k]).filter((r): r is { value: number } => !!r && 'value' in r).map((r) => r.value).slice(-30);

  return (
    <div className="space-y-4 text-slate-200" data-testid="live-controller">
      <h3 className="text-xl font-bold text-white">Live Controller Connection (read-only)</h3>
      <p className="text-sm text-slate-300">
        Reads a Deep Sea (DSE) controller over its RS485 port using the DSE GenComm Modbus registers: engine and generator
        instruments, control mode, alarm flags, run hours and the engine&apos;s J1939 fault codes passed on by the controller.
        Other makes (ComAp, SmartGen, Woodward and others) use different register maps and are not read here yet.
      </p>
      <details className="rounded-lg bg-slate-900/60 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">How to connect</summary>
        <ol className="list-decimal pl-6 mt-2 space-y-1">
          <li>Use Chrome or Edge on a computer (Web Serial is not available on phones or in Firefox/Safari).</li>
          <li>Plug the USB-RS485 adapter into the laptop. Wire adapter A to controller RS485 A, B to B, and 0 V/GND to the controller&apos;s RS485 screen/0 V terminal. Check the terminal numbers in your controller&apos;s installation manual.</li>
          <li>A 120 Ω termination resistor is needed at each end of the RS485 line (many adapters and controllers have a switch or link for it).</li>
          <li>Set the baud rate and slave ID below to match the controller&apos;s communications settings (on the controller or in the DSE configuration software). GenComm uses 8 data bits, no parity, 2 stop bits; the DSE 73xx family uses 1 stop bit.</li>
          <li>Press Connect and choose the adapter&apos;s port.</li>
        </ol>
      </details>

      {!supported && <p role="alert" className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-sm">This browser has no Web Serial. Open this page in Chrome or Edge on a Windows, macOS, Linux or ChromeOS computer.</p>}

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label>Baud rate
          <select disabled={connected} value={baud} onChange={(e) => setBaud(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {BAUDS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <label>Stop bits
          <select disabled={connected} value={stopBits} onChange={(e) => setStopBits(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            <option value={2}>2 (GenComm standard)</option><option value={1}>1 (DSE 73xx)</option>
          </select>
        </label>
        <label>Slave ID
          <input disabled={connected} type="number" min={1} max={247} value={slave} onChange={(e) => setSlave(Math.min(247, Math.max(1, Number(e.target.value) || 1)))} className="block mt-1 w-24 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2" />
        </label>
        {!connected
          ? <button type="button" disabled={!supported} onClick={connect} className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">Connect</button>
          : <button type="button" onClick={disconnect} className="rounded-lg bg-slate-700 px-5 py-2 font-semibold hover:bg-slate-600">Disconnect</button>}
        {log.length > 0 && <button type="button" onClick={downloadCsv} className="rounded-lg border border-slate-500 px-4 py-2 hover:bg-slate-800">Download log (CSV, {log.length} readings)</button>}
      </div>
      <SimControls running={simOn !== null} disabled={connected} scenario={scenario} setScenario={(sc) => { setScenario(sc); if (simOn) startSim(sc); }} onStart={() => startSim()} onStop={stopSim} />
      {msg && <p className="text-sm text-sky-200" role="status">{msg}</p>}

      {snap && (
        <div className="space-y-4">
          {simOn && <SimBanner scenario={simOn} />}
          <SystemDiagram title={simOn ? 'Generator set (SIMULATED controller readings)' : 'Generator set (live controller readings)'} readings={readings} faulted={faulted} />
          <div className="grid md:grid-cols-2 gap-3">
            <Trend values={series('rpm')} label="Engine speed" unit="RPM" />
            <Trend values={series('genHz')} label="Generator frequency" unit="Hz" />
          </div>
          <p className="text-xs text-slate-400">Last reading {snap.at}</p>
          {snap.errors.map((e) => <p key={e} role="alert" className="rounded-lg border border-red-500/60 bg-red-950/40 p-2 text-sm text-red-100">{e}</p>)}
          {snap.status && (
            <div className="rounded-lg bg-slate-900/60 p-3 text-sm">
              <p><strong>Control mode:</strong> {snap.status.controlMode}</p>
              <p><strong>Alarm flags:</strong> {snap.status.flags.length ? snap.status.flags.join(', ') : 'None set'}</p>
              <p className="text-xs text-slate-400">Manufacturer code {snap.status.manufacturerCode}, model {snap.status.modelNumber}, serial {snap.status.serialNumber}</p>
            </div>
          )}
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
            {PAGE4.map((f) => (
              <div key={f.key} className="rounded-lg bg-slate-900/60 p-2"><dt className="text-slate-400 text-xs">{f.label}</dt><dd className="font-semibold">{fmt(snap.values[f.key], f.unit)}</dd></div>
            ))}
            <div className="rounded-lg bg-slate-900/60 p-2"><dt className="text-slate-400 text-xs">Engine run time</dt><dd className="font-semibold">{fmt(snap.runHours, 'h')}</dd></div>
          </dl>
          <ControllerFindings snap={snap} history={log} />
          {snap.dtc && (
            <div className="rounded-lg bg-slate-900/60 p-3 text-sm">
              <p className="font-semibold">Engine fault codes (J1939, via the controller): {snap.dtc.active} active</p>
              <p className="text-xs text-slate-400">Lamps: red stop {snap.dtc.lamps.redStop}, amber warning {snap.dtc.lamps.amberWarning}, malfunction {snap.dtc.lamps.malfunction}, protect {snap.dtc.lamps.protect}</p>
              <ul className="list-disc pl-6 mt-1 space-y-1">{snap.dtc.codes.map((c, i) => <li key={i}>{c.text}{c.oc != null ? ` (occurred ${c.oc}×)` : ''}</li>)}</ul>
              {snap.dtc.more && <p className="text-xs text-slate-400">More than 10 codes are active; the first 10 are shown.</p>}
              <LiveDiagnosis codes={snap.dtc.codes.filter((x) => x.spn !== undefined && x.fmi !== undefined).map((x) => ({ spn: x.spn!, fmi: x.fmi! }))} shutdown={snap.dtc.lamps.redStop === 'On' || !!snap.status?.flags.includes('Shutdown alarm active')} source="DSE controller (live)" />
              <p className="text-xs text-slate-400 mt-1">Look up each SPN/FMI in the Fault Centre and the engine maker&apos;s service manual before acting.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
