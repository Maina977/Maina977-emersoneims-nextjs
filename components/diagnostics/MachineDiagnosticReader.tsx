'use client';

/**
 * Machine diagnostic reader (2026-12-14): Plant Oracle, Marine Oracle and Generator Oracle.
 *
 * Browser Web Serial (Chrome / Edge on a computer) → slcan USB-CAN adapter → the machine's CAN bus.
 *  - Reads live sensors (SAE J1939 engine + machine parameters; NMEA 2000 boat engine data) and the active
 *    fault codes (DM1), and recognises each code (meaning, maker rows, step-by-step checks) through
 *    /api/plant-oracle/search.
 *  - Two-way mode (off by default, switched on by the user): claims J1939 address 249 (off-board diagnostic
 *    tool), requests stored codes (DM2) and clears active (DM11) or stored (DM3) codes. The result shown is the
 *    ECU's own acknowledgement; nothing is reported as cleared without an ACK from the ECU.
 * Frames: lib/generator-oracle/j1939 (decode, slcan), lib/diagnostics-bus (requests, machine params, NMEA 2000).
 */
import { useEffect, useRef, useState } from 'react';
import { CLOSE_COMMAND, parseSlcan, listenOnlyCommands, BITRATE_CODES } from '@/lib/generator-oracle/j1939/slcan';
import { parseId, decodeDm1, BamAssembler, PGN_DM1, SOURCE_NAMES, type CanFrame, type Dm1, type Dtc, type Value } from '@/lib/generator-oracle/j1939/decode';
import { ALL_PARAMS, ALL_GROUPS } from '@/lib/diagnostics-bus/machineParams';
import { FastPacketAssembler, decodeN2k, N2K_ALARM_CHECKS, N2K_PGNS, type N2kReading } from '@/lib/diagnostics-bus/nmea2000';
import {
  TOOL_SA, PGN_ACK, PGN_ADDRESS_CLAIM, PGN_DM2, PGN_DM3, PGN_DM11, buildAddressClaim, buildRequest, buildToolName, clearOutcome,
  nameValue, parseAck, slcanTransmit, twoWayCommands, type Ack,
} from '@/lib/diagnostics-bus/j1939Tx';
import { simState, simJ1939Frames, SCENARIOS, type Scenario } from '@/lib/generator-oracle/live/simulator';

type Context = 'plant' | 'marine' | 'generator';
type SerialPortLike = { open(o: { baudRate: number }): Promise<void>; close(): Promise<void>; readable: ReadableStream<Uint8Array> | null; writable: WritableStream<Uint8Array> | null };
type SerialLike = { requestPort(): Promise<SerialPortLike> };
const serialApi = (): SerialLike | null => (typeof navigator !== 'undefined' && 'serial' in navigator ? (navigator as unknown as { serial: SerialLike }).serial : null);
const show = (v: Value | undefined, unit: string) => (!v ? '—' : 'status' in v ? v.status : `${v.value.toLocaleString('en-KE')}${unit ? ` ${unit}` : ''}`);
const N2K_SET = new Set<number>(Object.values(N2K_PGNS));

interface Recognition {
  decoded?: { ok: boolean; reading?: string; note?: string };
  makerNames?: { make: string; name: string }[];
  proprietary?: boolean;
  engineMatches?: { m: string; f: string; c: string; p: string; x: string }[];
  checks?: { title: string; steps: string[] } | null;
}

const COPY: Record<Context, { title: string; intro: string; examples: string }> = {
  plant: {
    title: 'Machine Diagnostic Reader (excavators, loaders, dozers, tractors, trucks)',
    intro: 'Connects to the machine\'s J1939 CAN network and reads live engine, transmission, hydraulic and aftertreatment sensors, the active and stored fault codes, and clears codes after the repair.',
    examples: 'electronic engines and machines from most makers (for example CAT, Komatsu, JCB, John Deere, Volvo, Doosan, Hyundai, Case, New Holland, Massey Ferguson, SANY, XCMG, Liugong and Shantui with electronic engines)',
  },
  marine: {
    title: 'Marine Engine Diagnostic Reader (inboard diesels, outboards, gensets on board)',
    intro: 'Connects to the engine\'s J1939 network or the boat\'s NMEA 2000 backbone and reads live engine and gearbox data, tank levels, batteries, engine alarms and fault codes, and clears codes after the repair.',
    examples: 'electronic marine engines and NMEA 2000 gateways (for example Yanmar, Volvo Penta, Cummins, MAN, MTU, Caterpillar, Suzuki, Yamaha, Mercury, Honda and Tohatsu with an NMEA 2000 interface)',
  },
  generator: {
    title: 'Engine ECU Reader, two-way (read and clear fault codes)',
    intro: 'Reads live engine data and active and stored fault codes from the generator engine\'s ECU, and clears codes after the repair. The listen-only reader in the previous tab never transmits; this one can, when you switch on two-way mode.',
    examples: 'electronic generator engines (for example Perkins, Cummins, CAT, Volvo Penta, Scania, Deutz, Doosan, MTU and John Deere)',
  },
};

function SimNotice({ s }: { s: Scenario }) {
  return <p role="status" data-testid="reader-sim-banner" className="rounded-lg border-2 border-fuchsia-400 bg-fuchsia-950/60 p-3 text-center font-bold text-fuchsia-100">SIMULATED: training data, not a real machine. Scenario: {SCENARIOS[s]}</p>;
}

/** Simulated NMEA 2000 engine-dynamic message (fast packet), so the boat screens can be practised without a boat. */
function simN2kFrames(sc: Scenario, t: number, seq: number): CanFrame[] {
  const st = simState(sc, t);
  const d = new Array(26).fill(0xff);
  const put16 = (i: number, v: number) => { const r = Math.max(0, Math.min(0xfffc, Math.round(v))); d[i] = r & 0xff; d[i + 1] = r >> 8; };
  d[0] = 0;
  put16(1, st.oilKpa * 10);
  put16(3, (st.oilC + 273.15) * 10);
  put16(5, (st.coolantC + 273.15) * 100);
  put16(7, st.batteryV * 100);
  put16(9, st.fuelLph * 10);
  const hrs = Math.round(1234.5 * 3600); d[11] = hrs & 0xff; d[12] = (hrs >> 8) & 0xff; d[13] = (hrs >> 16) & 0xff; d[14] = (hrs >>> 24) & 0xff;
  let s1 = 0; if (st.coolantC >= 100) s1 |= 1 << 1; if (st.oilKpa < 150) s1 |= 1 << 2;
  d[19] = 0xff; d[20] = s1 & 0xff; d[21] = s1 >> 8; d[22] = 0; d[23] = 0; d[24] = Math.round(st.loadPct); d[25] = 0x7f;
  const id = ((2 << 26) | (1 << 24) | (0xf2 << 16) | (0x01 << 8) | 0x00) >>> 0; // PGN 127489 from SA 0
  const out: CanFrame[] = [{ id, data: [(seq << 5) | 0, 26, ...d.slice(0, 6)] }];
  for (let n = 1, i = 6; i < 26; n++, i += 7) out.push({ id, data: [(seq << 5) | n, ...d.slice(i, i + 7), ...new Array(Math.max(0, i + 7 - 26)).fill(0xff)].slice(0, 8) });
  const rapid = ((2 << 26) | (1 << 24) | (0xf2 << 16) | (0x00 << 8) | 0x00) >>> 0; // PGN 127488
  const rpm = st.rpm == null ? 0xfffe : Math.round(st.rpm * 4);
  out.push({ id: rapid, data: [0, rpm & 0xff, rpm >> 8, 0xff, 0xff, 0x7f, 0xff, 0xff] });
  return out;
}

export default function MachineDiagnosticReader({ context }: { context: Context }) {
  const copy = COPY[context];
  const [supported, setSupported] = useState(true);
  const [bitrate, setBitrate] = useState(250000);
  const [twoWay, setTwoWay] = useState(false);
  const [connected, setConnected] = useState(false);
  const [msg, setMsg] = useState('');
  const [sa, setSa] = useState(0);
  const [, setTick] = useState(0);
  const values = useRef(new Map<string, Value>());
  const n2k = useRef(new Map<string, N2kReading>());
  const n2kAlarms = useRef(new Map<number, string[]>());
  const dm1 = useRef(new Map<number, Dm1>());
  const dm2 = useRef(new Map<number, Dm1>());
  const sources = useRef(new Map<number, number>());
  const frames = useRef(0);
  const port = useRef<SerialPortLike | null>(null);
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const simTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const ackWaiters = useRef<((a: Ack) => void)[]>([]);
  const claimLost = useRef(false);
  const myName = useRef<number[]>(buildToolName(Math.floor(Math.random() * 0x1fffff)));
  const [scenario, setScenario] = useState<Scenario>('low-oil-pressure');
  const [simOn, setSimOn] = useState<Scenario | null>(null);
  // Simulated ECU: a cleared ACTIVE code is suppressed for 4 s, then returns while the simulated fault persists (as on a real engine).
  const simCleared = useRef({ activeAt: 0, stored: false });
  const [recog, setRecog] = useState<Record<string, Recognition | 'loading' | 'failed'>>({});
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | 'active' | 'stored'>(null);
  const [checks, setChecks] = useState({ recorded: false, repaired: false, stopped: false });

  useEffect(() => { setSupported(!!serialApi()); return () => { stopSim(); void disconnect(); }; }, []);

  function resetData() {
    values.current = new Map(); n2k.current = new Map(); n2kAlarms.current = new Map(); dm1.current = new Map(); dm2.current = new Map();
    sources.current = new Map(); frames.current = 0; claimLost.current = false; setResult(null);
  }

  function handle(f: CanFrame, bam: BamAssembler, fast: FastPacketAssembler) {
    frames.current++;
    const p = parseId(f.id);
    sources.current.set(p.sa, (sources.current.get(p.sa) ?? 0) + 1);
    if (N2K_SET.has(p.pgn)) {
      const m = fast.push(f);
      if (m) {
        const r = decodeN2k(m.pgn, m.data);
        if (r) { for (const x of r.readings) n2k.current.set(x.key, x); if (r.alarms) n2kAlarms.current.set(r.alarms.instance, r.alarms.active); }
      }
      return;
    }
    if (p.pgn === PGN_ACK) { const a = parseAck(f); if (a && (a.to === TOOL_SA || a.to === 255)) { const w = ackWaiters.current; ackWaiters.current = []; w.forEach((fn) => fn(a)); } return; }
    if (p.pgn === PGN_ADDRESS_CLAIM && p.sa === TOOL_SA && f.data.length === 8 && nameValue(f.data) < nameValue(myName.current)) claimLost.current = true;
    const done = bam.push(f);
    if (done && done.pgn === PGN_DM1) dm1.current.set(done.sa, decodeDm1(done.data));
    if (done && done.pgn === PGN_DM2) dm2.current.set(done.sa, decodeDm1(done.data));
    if (p.pgn === PGN_DM1 && f.data.length === 8) dm1.current.set(p.sa, decodeDm1(f.data));
    if (p.pgn === PGN_DM2 && f.data.length === 8) dm2.current.set(p.sa, decodeDm1(f.data));
    for (const prm of ALL_PARAMS) if (prm.pgn === p.pgn && f.data.length === 8) values.current.set(`${p.sa}:${prm.spn}`, prm.read(f.data));
  }

  function startTicker() { timer.current = setInterval(() => setTick((t) => t + 1), 1000); }

  function startSim(s: Scenario = scenario) {
    stopSim(); resetData(); setSa(0); simCleared.current = { activeAt: 0, stored: false };
    const bam = new BamAssembler(), fast = new FastPacketAssembler();
    const t0 = Date.now(); let seq = 0;
    const feed = () => {
      const st = simState(s, (Date.now() - t0) / 1000);
      for (const f of simJ1939Frames(st)) {
        if (Date.now() - simCleared.current.activeAt < 4000 && parseId(f.id).pgn === PGN_DM1) continue;
        handle(f, bam, fast);
      }
      if (context === 'marine') { seq = (seq + 1) & 7; for (const f of simN2kFrames(s, (Date.now() - t0) / 1000, seq)) handle(f, bam, fast); }
    };
    feed();
    simTimer.current = setInterval(feed, 500);
    startTicker();
    setSimOn(s); setMsg('');
  }
  function stopSim() {
    if (simTimer.current) clearInterval(simTimer.current);
    simTimer.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setSimOn(null);
  }

  async function send(fr: CanFrame) {
    const w = port.current?.writable?.getWriter();
    if (!w) throw new Error('adapter not open');
    try { await w.write(new TextEncoder().encode(slcanTransmit(fr))); } finally { w.releaseLock(); }
  }

  async function connect() {
    setMsg('');
    const api = serialApi();
    if (!api) return;
    try {
      const p = await api.requestPort();
      stopSim(); resetData();
      await p.open({ baudRate: 115200 });
      port.current = p;
      const w = p.writable!.getWriter();
      for (const c of twoWay ? twoWayCommands(bitrate) : listenOnlyCommands(bitrate)) await w.write(new TextEncoder().encode(c));
      w.releaseLock();
      const rd = p.readable!.getReader();
      reader.current = rd;
      const bam = new BamAssembler(), fast = new FastPacketAssembler(), dec = new TextDecoder();
      let text = '';
      void (async () => {
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            if (!value) continue;
            const r = parseSlcan(text + dec.decode(value, { stream: true }));
            text = r.rest.slice(-200);
            for (const f of r.frames) handle(f, bam, fast);
          }
        } catch { /* closed or unplugged */ }
      })();
      startTicker();
      setConnected(true);
      if (twoWay) {
        await send({ id: buildAddressClaim(0).id, data: myName.current });
        await new Promise((r) => setTimeout(r, 250)); // J1939-81: wait 250 ms for a competing claim
        setMsg(claimLost.current
          ? 'Another tool already holds address 249 on this network. Disconnect it, then connect again. Until then only reading works.'
          : `Connected at ${bitrate / 1000} kbit/s in TWO-WAY mode as diagnostic tool address 249. Reading is live; stored codes and clearing are available.`);
      } else {
        setMsg(`Listening at ${bitrate / 1000} kbit/s in listen-only mode. Nothing is transmitted.`);
      }
    } catch (e) {
      setMsg(`Could not open the adapter: ${(e as Error).message}`);
    }
  }

  async function disconnect() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    try { await reader.current?.cancel(); reader.current?.releaseLock(); } catch { /* closed */ }
    try { const w = port.current?.writable?.getWriter(); if (w) { await w.write(new TextEncoder().encode(CLOSE_COMMAND)); w.releaseLock(); } } catch { /* closed */ }
    try { await port.current?.close(); } catch { /* closed */ }
    reader.current = null; port.current = null;
    setConnected(false);
  }

  const canTransmit = (connected && twoWay && !claimLost.current) || simOn !== null;

  async function readStored() {
    setBusy('Reading stored codes…'); setResult(null);
    if (simOn) {
      await new Promise((r) => setTimeout(r, 400));
      const active = dm1.current.get(sa);
      dm2.current.set(sa, simCleared.current.stored ? { lamps: active?.lamps ?? { malfunction: 'Off', redStop: 'Off', amberWarning: 'Off', protect: 'Off' }, dtcs: [] } : { lamps: active?.lamps ?? { malfunction: 'Off', redStop: 'Off', amberWarning: 'Off', protect: 'Off' }, dtcs: [{ spn: 97, fmi: 3, oc: 2, text: 'SPN 97 / FMI 3: Voltage above normal, or shorted to high source' }] });
      setBusy(''); return;
    }
    dm2.current.delete(sa);
    try { await send(buildRequest(PGN_DM2, sa)); } catch (e) { setBusy(''); setResult({ ok: false, text: `Could not send the request: ${(e as Error).message}` }); return; }
    await new Promise((r) => setTimeout(r, 1500));
    setBusy('');
    if (!dm2.current.has(sa)) setResult({ ok: false, text: 'No stored-code (DM2) answer from this ECU within 1.5 s. Some ECUs only give stored codes to the maker\'s tool.' });
  }

  async function clearCodes(what: 'active' | 'stored') {
    setConfirm(null); setChecks({ recorded: false, repaired: false, stopped: false });
    setBusy(what === 'active' ? 'Clearing active codes…' : 'Clearing stored codes…'); setResult(null);
    const pgn = what === 'active' ? PGN_DM11 : PGN_DM3;
    if (simOn) {
      await new Promise((r) => setTimeout(r, 400));
      if (what === 'active') { simCleared.current.activeAt = Date.now(); dm1.current.delete(sa); } else { simCleared.current.stored = true; dm2.current.delete(sa); }
      setBusy('');
      const o = clearOutcome({ control: 'ACK', code: 0, pgn, from: sa, to: TOOL_SA }, what);
      setResult({ ok: o.ok, text: `SIMULATED ECU: ${o.text}${what === 'active' && simOn !== 'normal' ? ' In this scenario the fault is still present, so the code returns within a few seconds.' : ''}` });
      return;
    }
    const got = new Promise<Ack | null>((resolve) => {
      const t = setTimeout(() => resolve(null), 2000);
      ackWaiters.current.push((a) => { if (a.pgn === pgn && a.from === sa) { clearTimeout(t); resolve(a); } });
    });
    try { await send(buildRequest(pgn, sa)); } catch (e) { setBusy(''); setResult({ ok: false, text: `Could not send the request: ${(e as Error).message}` }); return; }
    const ack = await got;
    setBusy('');
    setResult(clearOutcome(ack, what));
    if (ack?.control === 'ACK') { if (what === 'active') dm1.current.delete(sa); else dm2.current.delete(sa); }
  }

  // Recognise every code shown (active + stored), once per SPN/FMI.
  const activeCodes = dm1.current.get(sa)?.dtcs ?? [];
  const storedCodes = dm2.current.get(sa)?.dtcs ?? [];
  const keyOf = (d: Dtc) => `${d.spn}-${d.fmi}`;
  useEffect(() => {
    for (const d of [...activeCodes, ...storedCodes]) {
      const k = keyOf(d);
      if (recog[k]) continue;
      setRecog((r) => ({ ...r, [k]: 'loading' }));
      fetch(`/api/plant-oracle/search?spn=${d.spn}&fmi=${d.fmi}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: Recognition) => setRecog((r) => ({ ...r, [k]: j })))
        .catch(() => setRecog((r) => ({ ...r, [k]: 'failed' })));
    }
  });

  function downloadReport() {
    const lines: string[] = [`${copy.title}: report ${new Date().toISOString()}${simOn ? ' (SIMULATED)' : ''}`, `ECU address ${sa}`, '', 'LIVE READINGS'];
    for (const p of ALL_PARAMS) { const v = values.current.get(`${sa}:${p.spn}`); if (v) lines.push(`${p.label} (SPN ${p.spn}): ${show(v, p.unit)}`); }
    for (const r of n2k.current.values()) lines.push(`${r.group}, ${r.label}: ${show(r.value, r.unit)}`);
    lines.push('', 'ACTIVE FAULT CODES (DM1)', ...(activeCodes.length ? activeCodes.map((d) => `${d.text} (occurred ${d.oc}x)`) : ['none']));
    lines.push('', 'STORED FAULT CODES (DM2)', ...(dm2.current.has(sa) ? (storedCodes.length ? storedCodes.map((d) => `${d.text} (occurred ${d.oc}x)`) : ['none']) : ['not read']));
    const alarms = [...n2kAlarms.current.values()].flat();
    if (alarms.length) lines.push('', 'ENGINE ALARMS (NMEA 2000)', ...alarms);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
    a.download = `diagnostic-report-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const srcList = [...sources.current.entries()].sort((a, b) => b[1] - a[1]);
  const active = connected || simOn !== null;
  const lamps = dm1.current.get(sa)?.lamps;
  const n2kGroups = [...new Set([...n2k.current.values()].map((r) => r.group))];
  const alarmList = [...n2kAlarms.current.entries()].flatMap(([, names]) => names);

  const CodeCard = ({ d }: { d: Dtc }) => {
    const r = recog[keyOf(d)];
    return (
      <li className="rounded-lg border border-slate-700 bg-slate-950/60 p-3" data-testid="reader-code">
        <p className="font-semibold text-white">SPN {d.spn} / FMI {d.fmi} <span className="text-xs text-slate-400">(occurred {d.oc}×)</span></p>
        {r === 'loading' && <p className="text-xs text-slate-400">Recognising the code…</p>}
        {r === 'failed' && <p className="text-xs text-amber-200">{d.text}. The code library could not be reached (no internet?): look it up in the fault code search when back online.</p>}
        {r && typeof r === 'object' && (
          <div className="mt-1 space-y-2 text-sm">
            <p className={r.decoded?.ok ? 'text-emerald-200' : 'text-amber-200'}>{r.decoded?.ok ? r.decoded.reading : (r.decoded?.note ?? d.text)}</p>
            {r.proprietary && <p className="text-xs text-amber-200">Maker-specific SPN: its meaning is defined in the machine maker&apos;s own documents.</p>}
            {!!r.makerNames?.length && <p className="text-xs text-slate-300">Named by: {r.makerNames.slice(0, 6).map((m) => `${m.make}: ${m.name}`).join('; ')}</p>}
            {!!r.engineMatches?.length && (
              <ul className="text-xs text-slate-300 list-disc pl-5">{r.engineMatches.slice(0, 6).map((m, i) => <li key={i}>{m.m}{m.f ? ` (${m.f})` : ''}{m.c ? `, code ${m.c}` : ''}: {m.p}{m.x ? `, ${m.x}` : ''}</li>)}</ul>
            )}
            {r.checks && (
              <details className="rounded bg-slate-900/70 p-2">
                <summary className="cursor-pointer text-sky-200">What to check: {r.checks.title}</summary>
                <ol className="mt-1 list-decimal pl-5 space-y-1 text-slate-200">{r.checks.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              </details>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <section className="space-y-4 rounded-2xl border border-sky-700/50 bg-slate-900/70 p-4 text-slate-200 md:p-6" data-testid="machine-diagnostic-reader" data-context={context}>
      <h2 className="text-xl font-bold text-white md:text-2xl">{copy.title}</h2>
      <p className="text-sm text-slate-300">{copy.intro} Works with {copy.examples}. Mechanical engines and machines without an electronic control unit have nothing to read.</p>
      <details className="rounded-lg bg-slate-950/60 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">What you need and how to connect</summary>
        <ol className="list-decimal pl-6 mt-2 space-y-1">
          <li>A USB-CAN adapter that uses the slcan protocol and a laptop with Chrome or Edge. Phones and Firefox / Safari have no Web Serial.</li>
          <li>Connect CAN-H to CAN-H, CAN-L to CAN-L and ground. Machines bring J1939 out on the 9-pin Deutsch diagnostic socket (CAN-H pin C, CAN-L pin D, ground pin A on the common layout: confirm on the machine&apos;s wiring diagram). Boats: the NMEA 2000 backbone through a drop cable (CAN-H white, CAN-L blue on the standard Micro-C connector) or the engine&apos;s J1939 diagnostic plug.</li>
          <li>The network needs 120 Ω at each end: about 60 Ω between CAN-H and CAN-L with the power off. Do not add a third terminator.</li>
          <li>Bit rate: 250 kbit/s for J1939 and for NMEA 2000; 500 kbit/s only where the machine uses J1939-14. Ignition on.</li>
          <li>Listen-only mode reads everything that is broadcast and sends nothing. Two-way mode is needed to read stored codes and to clear codes.</li>
        </ol>
      </details>
      {!supported && <p role="alert" className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-sm">This browser has no Web Serial. Open this page in Chrome or Edge on a computer to connect. The simulator below works anywhere.</p>}

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label>CAN bit rate
          <select disabled={connected} value={bitrate} onChange={(e) => setBitrate(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-950 border border-slate-600 px-3 py-2">
            {Object.keys(BITRATE_CODES).map(Number).map((b) => <option key={b} value={b}>{b / 1000} kbit/s{b === 250000 ? ' (J1939 / NMEA 2000)' : b === 500000 ? ' (J1939-14)' : ''}</option>)}
          </select>
        </label>
        <label>ECU address
          <select value={sa} onChange={(e) => setSa(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-950 border border-slate-600 px-3 py-2">
            {[0, ...srcList.map(([s]) => s).filter((s) => s !== 0 && s !== TOOL_SA)].map((s) => <option key={s} value={s}>{s}{SOURCE_NAMES[s] ? ` (${SOURCE_NAMES[s]})` : ''}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2">
          <input type="checkbox" disabled={connected} checked={twoWay} onChange={(e) => setTwoWay(e.target.checked)} />
          Two-way mode (read stored codes, clear codes)
        </label>
        {!connected
          ? <button type="button" disabled={!supported} onClick={connect} className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">Connect</button>
          : <button type="button" onClick={disconnect} className="rounded-lg bg-slate-700 px-5 py-2 font-semibold hover:bg-slate-600">Disconnect</button>}
        {active && <button type="button" onClick={downloadReport} className="rounded-lg border border-slate-500 px-4 py-2 hover:bg-slate-800">Download report</button>}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-400">Practise without a machine:</span>
        <select disabled={connected} value={scenario} onChange={(e) => { const s = e.target.value as Scenario; setScenario(s); if (simOn) startSim(s); }} className="rounded-lg bg-slate-950 border border-slate-600 px-3 py-2">
          {(Object.keys(SCENARIOS) as Scenario[]).map((s) => <option key={s} value={s}>{SCENARIOS[s]}</option>)}
        </select>
        {simOn === null
          ? <button type="button" disabled={connected} onClick={() => startSim()} className="rounded-lg border border-fuchsia-400 px-4 py-2 text-fuchsia-100 hover:bg-fuchsia-950 disabled:opacity-50">Start simulator</button>
          : <button type="button" onClick={stopSim} className="rounded-lg border border-fuchsia-400 px-4 py-2 text-fuchsia-100 hover:bg-fuchsia-950">Stop simulator</button>}
      </div>
      {msg && <p className="text-sm text-sky-200" role="status">{msg}</p>}

      {active && (
        <>
          {simOn && <SimNotice s={simOn} />}
          <p className="text-xs text-slate-400">
            Frames received: {frames.current}. Sources heard: {srcList.length ? srcList.map(([s, n]) => `${s} (${n})`).join(', ') : 'none yet'}.
            {connected && frames.current === 0 && ' No frames yet: check the wiring, the bit rate and that the ignition is on.'}
          </p>

          <div className="rounded-lg bg-slate-950/60 p-3" data-testid="reader-active-codes">
            <p className="font-semibold text-white">Active fault codes (DM1), ECU {sa}: {dm1.current.has(sa) ? activeCodes.length : 'no DM1 received yet'}</p>
            {lamps && <p className="text-xs text-slate-400">Lamps: red stop {lamps.redStop}, amber warning {lamps.amberWarning}, malfunction {lamps.malfunction}, protect {lamps.protect}</p>}
            {activeCodes.length > 0 && <ul className="mt-2 space-y-2">{activeCodes.map((d) => <CodeCard key={keyOf(d)} d={d} />)}</ul>}
          </div>

          <div className="rounded-lg bg-slate-950/60 p-3 space-y-2" data-testid="reader-stored-codes">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-white">Stored / history fault codes (DM2)</p>
              <button type="button" disabled={!canTransmit || !!busy} onClick={readStored} className="rounded-lg border border-sky-400 px-3 py-1 text-sm text-sky-100 hover:bg-sky-950 disabled:opacity-40">Read stored codes</button>
            </div>
            {!canTransmit && <p className="text-xs text-slate-400">Needs two-way mode: tick it before connecting.</p>}
            {dm2.current.has(sa) && (storedCodes.length ? <ul className="space-y-2">{storedCodes.map((d) => <CodeCard key={`s-${keyOf(d)}`} d={d} />)}</ul> : <p className="text-sm text-emerald-200">No stored codes.</p>)}
          </div>

          <div className="rounded-lg border border-amber-600/60 bg-amber-950/30 p-3 space-y-2 text-sm" data-testid="reader-clear">
            <p className="font-semibold text-amber-100">Clear fault codes</p>
            <p className="text-amber-100/90">Clear only after the fault is repaired. Clearing does not fix anything: a code that comes straight back means the fault is still there. Some engines only accept clearing from the maker&apos;s licensed tool; the ECU&apos;s own answer is shown below.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!canTransmit || !!busy} onClick={() => setConfirm('active')} className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40">Clear active codes (DM11)</button>
              <button type="button" disabled={!canTransmit || !!busy} onClick={() => setConfirm('stored')} className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40">Clear stored codes (DM3)</button>
            </div>
            {confirm && (
              <div role="dialog" aria-label="Confirm clearing" className="rounded-lg border border-amber-400 bg-slate-950 p-3 space-y-2">
                <p className="font-semibold">Before clearing {confirm === 'active' ? 'active' : 'stored'} codes, confirm:</p>
                <label className="flex gap-2"><input type="checkbox" checked={checks.recorded} onChange={(e) => setChecks({ ...checks, recorded: e.target.checked })} /> The codes are recorded (Download report) for the job card.</label>
                <label className="flex gap-2"><input type="checkbox" checked={checks.repaired} onChange={(e) => setChecks({ ...checks, repaired: e.target.checked })} /> The fault behind each code has been repaired.</label>
                <label className="flex gap-2"><input type="checkbox" checked={checks.stopped} onChange={(e) => setChecks({ ...checks, stopped: e.target.checked })} /> The engine is stopped with the ignition on, and the machine is safe.</label>
                <div className="flex gap-2">
                  <button type="button" disabled={!(checks.recorded && checks.repaired && checks.stopped)} onClick={() => clearCodes(confirm)} className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-slate-950 disabled:opacity-40">Send clear request</button>
                  <button type="button" onClick={() => setConfirm(null)} className="rounded-lg border border-slate-500 px-4 py-2">Cancel</button>
                </div>
              </div>
            )}
            {busy && <p role="status" className="text-sky-200">{busy}</p>}
            {result && <p role="status" data-testid="reader-result" className={result.ok ? 'text-emerald-200' : 'text-amber-200'}>{result.text}</p>}
          </div>

          {alarmList.length > 0 && (
            <div className="rounded-lg border border-red-500/60 bg-red-950/30 p-3 text-sm" data-testid="reader-n2k-alarms">
              <p className="font-semibold text-red-100">Engine alarms (NMEA 2000)</p>
              <ul className="list-disc pl-6 mt-1 space-y-1">{alarmList.map((a, i) => <li key={i}><strong>{a}</strong>{N2K_ALARM_CHECKS[a.replace(/^Gearbox: /, '')] ? `: ${N2K_ALARM_CHECKS[a.replace(/^Gearbox: /, '')]}` : ''}</li>)}</ul>
            </div>
          )}

          {ALL_GROUPS.map((g) => {
            const ps = ALL_PARAMS.filter((p) => p.group === g && values.current.has(`${sa}:${p.spn}`));
            if (!ps.length) return null;
            return (
              <div key={g}>
                <p className="text-sm font-semibold text-sky-200 mb-1">{g}</p>
                <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                  {ps.map((p) => <div key={p.spn} className="rounded-lg bg-slate-950/60 p-2"><dt className="text-slate-400 text-xs">{p.label} <span className="opacity-60">SPN {p.spn}</span></dt><dd className="font-semibold">{show(values.current.get(`${sa}:${p.spn}`), p.unit)}</dd></div>)}
                </dl>
              </div>
            );
          })}
          {n2kGroups.map((g) => (
            <div key={g}>
              <p className="text-sm font-semibold text-sky-200 mb-1">{g} (NMEA 2000)</p>
              <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                {[...n2k.current.values()].filter((r) => r.group === g).map((r) => <div key={r.key} className="rounded-lg bg-slate-950/60 p-2"><dt className="text-slate-400 text-xs">{r.label}</dt><dd className="font-semibold">{r.label === 'Gear' && 'value' in r.value ? ['Forward', 'Neutral', 'Reverse'][r.value.value] : show(r.value, r.unit)}</dd></div>)}
              </dl>
            </div>
          ))}
          <p className="text-xs text-slate-400">Only what this machine broadcasts is shown; machines differ in what they send. Use the readings with the fault code checks: confirm a suspect sensor with a gauge or meter before replacing it.</p>
        </>
      )}
    </section>
  );
}
