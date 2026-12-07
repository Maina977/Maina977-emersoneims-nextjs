'use client';

/**
 * Engine ECU reader, J1939 LISTEN-ONLY (Generator Oracle Phase B, 2026-12-08).
 * Browser Web Serial (Chrome / Edge on a computer) → slcan USB-CAN adapter → engine J1939 CAN bus.
 * The adapter is opened in listen-only mode ("L"): it does not transmit or acknowledge, so the engine bus is
 * never written to. Decoding: lib/generator-oracle/j1939/decode.ts (J1939-21/-71/-73).
 */
import { useEffect, useRef, useState } from 'react';
import { listenOnlyCommands, CLOSE_COMMAND, parseSlcan, BITRATE_CODES } from '@/lib/generator-oracle/j1939/slcan';
import LiveDiagnosis from './LiveDiagnosis';
import { parseId, PARAMS, PARAM_GROUPS, decodeDm1, BamAssembler, PGN_DM1, SOURCE_NAMES, type Value, type Dm1 } from '@/lib/generator-oracle/j1939/decode';
import { mpuFindings, sensorFindings } from '@/lib/generator-oracle/live/analysis';
import EngineFindings from './EngineFindings';
import { SimBanner, SimControls, SystemDiagram, Trend } from './LiveVisuals';
import { simState, simJ1939Frames, type Scenario } from '@/lib/generator-oracle/live/simulator';
import { partForSpn, type PartId } from '@/lib/generator-oracle/live/parts';

const num = (v: Value | undefined) => (v && 'value' in v ? v.value : null);
const statusOf = (v: Value | undefined) => (v && 'status' in v ? v.status : null);

type SerialPortLike = {
  open(o: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
};
type SerialLike = { requestPort(): Promise<SerialPortLike> };
const serialApi = (): SerialLike | null => (typeof navigator !== 'undefined' && 'serial' in navigator ? (navigator as unknown as { serial: SerialLike }).serial : null);
const show = (v: Value | undefined, unit: string) => (!v ? '—' : 'status' in v ? v.status : `${v.value.toLocaleString('en-KE')} ${unit}`);

export default function EngineEcuPanel() {
  const [supported, setSupported] = useState(true);
  const [bitrate, setBitrate] = useState(250000);
  const [connected, setConnected] = useState(false);
  const [msg, setMsg] = useState('');
  const [sa, setSa] = useState(0);
  const saRef = useRef(0);
  useEffect(() => { saRef.current = sa; }, [sa]);
  const [, setTick] = useState(0);
  const values = useRef(new Map<string, Value>()); // key `${sa}:${spn}`
  const dm1 = useRef(new Map<number, Dm1>());
  const sources = useRef(new Map<number, number>());
  const frames = useRef(0);
  const rate = useRef(0);
  const log = useRef<string[][]>([]);
  const port = useRef<SerialPortLike | null>(null);
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const speedHist = useRef<number[]>([]);
  // Rated speed for the steady-state band: the set's nameplate speed (1500 rpm for a 4-pole 50 Hz set). Editable.
  const [ratedRpm, setRatedRpm] = useState(1500);
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [simOn, setSimOn] = useState<Scenario | null>(null);
  const simTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { setSupported(!!serialApi()); return () => { stopSim(); void disconnect(); }; }, []);

  function resetData() {
    values.current = new Map(); dm1.current = new Map(); sources.current = new Map();
    frames.current = 0; rate.current = 0; log.current = []; speedHist.current = [];
  }

  /** Every 2 s: bus rate, speed history for the governor band, CSV row. Shared by the cable and the simulator. */
  function startTicker() {
    let last = 0;
    timer.current = setInterval(() => {
      rate.current = Math.round((frames.current - last) / 2); last = frames.current;
      const rpm = values.current.get(`${saRef.current}:190`);
      if (rpm && 'value' in rpm) speedHist.current = [...speedHist.current.slice(-29), rpm.value];
      const row = [new Date().toISOString(), ...PARAMS.map((prm) => { const v = values.current.get(`${saRef.current}:${prm.spn}`); return !v ? '' : 'status' in v ? v.status : String(v.value); })];
      if (frames.current) log.current = [...log.current.slice(-3599), row];
      setTick((t) => t + 1);
    }, 2000);
  }

  function startSim(s: Scenario = scenario) {
    stopSim();
    resetData(); setSa(0);
    const bam = new BamAssembler();
    const t0 = Date.now();
    const feed = () => { for (const f of simJ1939Frames(simState(s, (Date.now() - t0) / 1000))) handle(f.id, f.data, bam); };
    feed();
    simTimer.current = setInterval(feed, 500);
    startTicker();
    setSimOn(s);
    setMsg('');
  }

  function stopSim() {
    if (simTimer.current) clearInterval(simTimer.current);
    simTimer.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setSimOn(null);
  }

  function handle(id: number, data: number[], bam: BamAssembler) {
    frames.current++;
    const p = parseId(id);
    sources.current.set(p.sa, (sources.current.get(p.sa) ?? 0) + 1);
    const done = bam.push({ id, data });
    if (done && done.pgn === PGN_DM1) dm1.current.set(done.sa, decodeDm1(done.data));
    if (p.pgn === PGN_DM1 && data.length === 8) dm1.current.set(p.sa, decodeDm1(data));
    for (const prm of PARAMS) if (prm.pgn === p.pgn && data.length === 8) values.current.set(`${p.sa}:${prm.spn}`, prm.read(data));
  }

  async function connect() {
    setMsg('');
    const api = serialApi();
    if (!api) return;
    try {
      const p = await api.requestPort();
      stopSim(); resetData();
      await p.open({ baudRate: 115200 }); // USB virtual serial port; the CAN bit rate is set by the S command
      port.current = p;
      const w = p.writable!.getWriter();
      for (const c of listenOnlyCommands(bitrate)) await w.write(new TextEncoder().encode(c));
      w.releaseLock();
      const rd = p.readable!.getReader();
      reader.current = rd;
      const bam = new BamAssembler();
      const dec = new TextDecoder();
      let text = '';
      void (async () => {
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            if (!value) continue;
            const r = parseSlcan(text + dec.decode(value, { stream: true }));
            text = r.rest.slice(-200);
            for (const f of r.frames) handle(f.id, f.data, bam);
          }
        } catch { /* closed or unplugged */ }
      })();
      startTicker();
      setConnected(true);
      setMsg(`Listening at ${bitrate / 1000} kbit/s in listen-only mode. Nothing is transmitted on the engine bus.`);
    } catch (e) {
      setMsg(`Could not open the adapter: ${(e as Error).message}`);
    }
  }

  async function disconnect() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    try { await reader.current?.cancel(); reader.current?.releaseLock(); } catch { /* closed */ }
    try {
      const w = port.current?.writable?.getWriter();
      if (w) { await w.write(new TextEncoder().encode(CLOSE_COMMAND)); w.releaseLock(); }
    } catch { /* closed */ }
    try { await port.current?.close(); } catch { /* closed */ }
    reader.current = null; port.current = null;
    setConnected(false);
  }

  function downloadCsv() {
    const head = ['time', ...PARAMS.map((p) => `SPN ${p.spn} ${p.label} (${p.unit})`)];
    const csv = [head, ...log.current].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `engine-ecu-log-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const srcList = [...sources.current.entries()].sort((a, b) => b[1] - a[1]);
  const faults = dm1.current.get(sa);
  const active = connected || simOn !== null;
  const rd = (spn: number, unit: string, label = '') => { const v = values.current.get(`${sa}:${spn}`); return v ? `${label}${show(v, unit)}` : undefined; };
  const readings: Partial<Record<PartId, string>> = {
    fuel: rd(94, 'kPa', 'supply '), injection: rd(157, 'MPa', 'rail '), governor: rd(515, 'rpm', 'set '), air: rd(107, 'kPa', 'filter Δp '),
    turbo: rd(103, 'rpm'), exhaust: rd(173, '°C'), cooling: rd(110, '°C'), lube: rd(100, 'kPa'), mpu: rd(190, 'rpm'), battery: rd(168, 'V'),
    alternator: 'read on the controller', avr: 'read on the controller',
  };
  const faulted: Partial<Record<PartId, string[]>> = {};
  const flag = (p: PartId | null, why: string) => { if (p) (faulted[p] ??= []).push(why); };
  for (const d of faults?.dtcs ?? []) flag(partForSpn(d.spn), d.text);
  for (const p of PARAMS) if (statusOf(values.current.get(`${sa}:${p.spn}`)) === 'error') flag(partForSpn(p.spn), `${p.label}: the ECU reports an error for this reading`);

  return (
    <div className="space-y-4 text-slate-200" data-testid="engine-ecu">
      <h3 className="text-xl font-bold text-white">Engine ECU Reader (SAE J1939, listen-only)</h3>
      <p className="text-sm text-slate-300">
        Reads the live data and active fault codes that an electronic engine&apos;s ECU broadcasts on its J1939 CAN bus. J1939 is
        the common standard for electronic diesel generator engines, so the same reader works across makes (for example Perkins,
        Cummins, CAT, Volvo Penta, Scania, Deutz and John Deere electronic engines). Mechanical engines without an ECU have nothing
        to read. Maker-specific functions (calibration, parameter changes, injector codes, software) stay in the maker&apos;s
        licensed tool.
      </p>
      <details className="rounded-lg bg-slate-900/60 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">What you need and how to connect</summary>
        <ol className="list-decimal pl-6 mt-2 space-y-1">
          <li>A USB-CAN adapter that uses the slcan protocol (for example CANable or USBtin). A USB-RS485 cable cannot read CAN; use it with the Live Controller section instead.</li>
          <li>Chrome or Edge on a computer (Web Serial is not available on phones or in Firefox/Safari).</li>
          <li>Connect adapter CAN-H to the engine&apos;s CAN-H, CAN-L to CAN-L, and ground. Most engines bring J1939 out on a 9-pin Deutsch diagnostic socket or on the controller&apos;s ECU terminals: check the pin-out in the engine&apos;s wiring diagram.</li>
          <li>The bus needs 120 Ω at each end (about 60 Ω measured between CAN-H and CAN-L with the power off). Do not add a third terminator.</li>
          <li>Choose the bit rate: 250 kbit/s for most engines, 500 kbit/s where the engine uses J1939-14. Then press Connect and pick the adapter&apos;s port.</li>
        </ol>
      </details>
      {!supported && <p role="alert" className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-sm">This browser has no Web Serial. Open this page in Chrome or Edge on a computer.</p>}

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label>CAN bit rate
          <select disabled={connected} value={bitrate} onChange={(e) => setBitrate(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {Object.keys(BITRATE_CODES).map(Number).map((b) => <option key={b} value={b}>{b / 1000} kbit/s{b === 250000 ? ' (J1939 standard)' : b === 500000 ? ' (J1939-14)' : ''}</option>)}
          </select>
        </label>
        <label>Source (ECU address)
          <select value={sa} onChange={(e) => setSa(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {[0, ...srcList.map(([s]) => s).filter((s) => s !== 0)].map((s) => <option key={s} value={s}>{s}{SOURCE_NAMES[s] ? ` (${SOURCE_NAMES[s]})` : ''}</option>)}
          </select>
        </label>
        {!connected
          ? <button type="button" disabled={!supported} onClick={connect} className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">Connect</button>
          : <button type="button" onClick={disconnect} className="rounded-lg bg-slate-700 px-5 py-2 font-semibold hover:bg-slate-600">Disconnect</button>}
        {log.current.length > 0 && <button type="button" onClick={downloadCsv} className="rounded-lg border border-slate-500 px-4 py-2 hover:bg-slate-800">Download log (CSV)</button>}
      </div>
      <SimControls running={simOn !== null} disabled={connected} scenario={scenario} setScenario={(s) => { setScenario(s); if (simOn) startSim(s); }} onStart={() => startSim()} onStop={stopSim} />
      {msg && <p className="text-sm text-sky-200" role="status">{msg}</p>}

      {active && (
        <>
          {simOn && <SimBanner scenario={simOn} />}
          <p className="text-xs text-slate-400">
            Bus traffic: {rate.current} frames/s. Sources heard: {srcList.length ? srcList.map(([s, n]) => `${s} (${n})`).join(', ') : 'none yet'}.
            {connected && frames.current === 0 && ' No frames yet: check the wiring, the bit rate and that the engine ECU is powered (ignition on).'}
          </p>
          {PARAM_GROUPS.map((g) => {
            const ps = PARAMS.filter((p) => p.group === g && values.current.has(`${sa}:${p.spn}`));
            if (!ps.length) return null;
            return (
              <div key={g}>
                <p className="text-sm font-semibold text-sky-200 mb-1">{g}</p>
                <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                  {ps.map((p) => (
                    <div key={p.spn} className="rounded-lg bg-slate-900/60 p-2"><dt className="text-slate-400 text-xs">{p.label} <span className="opacity-60">SPN {p.spn}</span></dt><dd className="font-semibold">{show(values.current.get(`${sa}:${p.spn}`), p.unit)}</dd></div>
                  ))}
                </dl>
              </div>
            );
          })}
          <p className="text-xs text-slate-400">Only the values this engine broadcasts are shown; engines differ in what they send. {PARAMS.filter((p) => !values.current.has(`${sa}:${p.spn}`)).length} of the {PARAMS.length} parameters the reader knows have not been received from this source.</p>
          <SystemDiagram title={simOn ? 'Engine system (SIMULATED)' : 'Engine system (live)'} readings={readings} faulted={faulted} />
          <div className="grid md:grid-cols-2 gap-3">
            <Trend values={speedHist.current} label="Engine speed" unit="rpm" rated={ratedRpm} />
            <Trend values={log.current.map((r) => r[1 + PARAMS.findIndex((p) => p.spn === 110)]).filter((x) => x !== '' && Number.isFinite(Number(x))).map(Number).slice(-30)} label="Coolant temperature" unit="°C" />
          </div>
          <EngineFindings
            rated={ratedRpm} setRated={setRatedRpm}
            speeds={speedHist.current}
            actual={num(values.current.get(`${sa}:190`))} desired={num(values.current.get(`${sa}:515`))}
            mpu={mpuFindings({ activeAlarmNames: [], dtcSpns: (faults?.dtcs ?? []).map((d) => d.spn), speedStatus: statusOf(values.current.get(`${sa}:190`)) })}
            sensors={sensorFindings({ activeAlarmNames: [], erroredParams: PARAMS.filter((p) => statusOf(values.current.get(`${sa}:${p.spn}`)) === 'error').map((p) => `${p.label} (SPN ${p.spn})`) })}
          />
          <div className="rounded-lg bg-slate-900/60 p-3 text-sm">
            <p className="font-semibold">Active fault codes (DM1) from source {sa}: {faults ? faults.dtcs.length : 'no DM1 received yet'}</p>
            {faults && <p className="text-xs text-slate-400">Lamps: red stop {faults.lamps.redStop}, amber warning {faults.lamps.amberWarning}, malfunction {faults.lamps.malfunction}, protect {faults.lamps.protect}</p>}
            {faults && <ul className="list-disc pl-6 mt-1 space-y-1">{faults.dtcs.map((d) => <li key={`${d.spn}-${d.fmi}`}>{d.text} (occurred {d.oc}×)</li>)}</ul>}
            {faults && <LiveDiagnosis codes={faults.dtcs} shutdown={faults.lamps.redStop === 'On'} source="Engine ECU (live)" />}
            <p className="text-xs text-slate-400 mt-1">Look up each SPN/FMI in the Fault Centre and the engine maker&apos;s service manual before acting. Some makers also use their own SPNs (above 520192) defined only in their documents.</p>
          </div>
        </>
      )}
    </div>
  );
}
