'use client';

/**
 * Digital gauge reader for the test recorder (Generator Oracle, 2026-12-08). Reads one pressure transmitter over
 * Modbus RTU (function 3 or 4 only: read-only) through a USB-RS485 adapter, about 10 readings a second, and captures
 * the peak for each cylinder or injector. Decoding: lib/generator-oracle/live/gauge.ts.
 */
import { useEffect, useRef, useState } from 'react';
import { buildReadRequest, parseReadReply, expectedReplyLength } from '@/lib/generator-oracle/modbus/rtu';
import { gaugeValue, registersFor, PeakCapture, type GaugeConfig, type GaugeType, type WordOrder } from '@/lib/generator-oracle/live/gauge';
import { simGaugeTrace, simModbusReply } from '@/lib/generator-oracle/live/simulator';

type SerialPortLike = {
  open(o: { baudRate: number; dataBits: number; stopBits: number; parity: 'none' | 'even' | 'odd' }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
};
type SerialLike = { requestPort(): Promise<SerialPortLike> };
const serialApi = (): SerialLike | null => (typeof navigator !== 'undefined' && 'serial' in navigator ? (navigator as unknown as { serial: SerialLike }).serial : null);
const BAUDS = [9600, 19200, 38400, 57600, 115200];

/** Simulated transmitter: one 16-bit register holding pressure × 10 at this address (scale 0.1). */
const SIM_REGISTER = 0;
const SIM_CFG: GaugeConfig = { slave: 1, fn: 3, register: SIM_REGISTER, type: 'u16', order: 'ABCD', scale: 0.1, offset: 0, unit: '' };

export default function GaugeReader({ unit, slots, slotLabel, onCapture, simPeak }: {
  unit: string; slots: number; slotLabel: string; onCapture: (index: number, value: number, simulated: boolean) => void;
  /** Peak the simulated gauge rises to for a slot, in `unit`. */ simPeak?: (slot: number) => number;
}) {
  const [simOn, setSimOn] = useState(false);
  const simRef = useRef(false);
  const capT0 = useRef(0);
  const slotRef = useRef(0);
  const [cfg, setCfg] = useState<GaugeConfig>({ slave: 1, fn: 3, register: 0, type: 'u16', order: 'ABCD', scale: 1, offset: 0, unit });
  const [baud, setBaud] = useState(9600);
  const [parity, setParity] = useState<'none' | 'even' | 'odd'>('none');
  const [stopBits, setStopBits] = useState(1);
  const [supported, setSupported] = useState(true);
  const [connected, setConnected] = useState(false);
  const [live, setLive] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [slot, setSlot] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [peakShown, setPeakShown] = useState<number | null>(null);
  const port = useRef<SerialPortLike | null>(null);
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const pending = useRef<number[]>([]);
  const running = useRef(false);
  const peak = useRef(new PeakCapture());
  const capRef = useRef(false);
  const cfgRef = useRef(cfg);
  useEffect(() => { cfgRef.current = { ...cfg, unit }; }, [cfg, unit]);
  useEffect(() => { setSupported(!!serialApi()); return () => { void disconnect(); }; }, []);
  useEffect(() => { slotRef.current = slot; }, [slot]);

  function startSimGauge() { simRef.current = true; setSimOn(true); running.current = true; setConnected(true); setMsg(''); void loop(); }

  async function readOnce(): Promise<number> {
    if (simRef.current) {
      // Simulated transmitter: the reply frame goes through the same frame parser and decoder as a real gauge.
      const p = capRef.current && simPeak ? simGaugeTrace(simPeak(slotRef.current), (Date.now() - capT0.current) / 1000) : 0;
      const frame = simModbusReply(new Map([[SIM_REGISTER, Math.round(p * 10)]]), SIM_CFG.slave, SIM_REGISTER, 1, 3);
      const r = parseReadReply(frame, SIM_CFG.slave, 1, 3);
      if (!r.ok) throw new Error('Simulated reply could not be read');
      return gaugeValue(r.registers, SIM_CFG);
    }
    const c = cfgRef.current, count = registersFor(c.type);
    const w = port.current?.writable?.getWriter();
    if (!w) throw new Error('Not connected');
    pending.current = [];
    try { await w.write(buildReadRequest(c.slave, c.register, count, c.fn)); } finally { w.releaseLock(); }
    const deadline = Date.now() + 500;
    while (Date.now() < deadline) {
      const need = expectedReplyLength(pending.current, count);
      if (need !== null && pending.current.length >= need) break;
      await new Promise((r) => setTimeout(r, 5));
    }
    const r = parseReadReply(pending.current, c.slave, count, c.fn);
    if (!r.ok) throw new Error(r.incomplete ? 'No reply: check the slave ID, baud rate, parity, register and A/B wiring' : r.error);
    return gaugeValue(r.registers, c);
  }

  async function loop() {
    while (running.current) {
      const t0 = Date.now();
      try {
        const v = await readOnce();
        setLive(v); setMsg('');
        if (capRef.current) { peak.current.add(v); setPeakShown(peak.current.value); }
      } catch (e) { setMsg((e as Error).message); await new Promise((r) => setTimeout(r, 500)); }
      await new Promise((r) => setTimeout(r, Math.max(0, 100 - (Date.now() - t0))));
    }
  }

  async function connect() {
    const api = serialApi();
    if (!api) return;
    try {
      const p = await api.requestPort();
      await p.open({ baudRate: baud, dataBits: 8, stopBits, parity });
      port.current = p;
      const rd = p.readable!.getReader();
      reader.current = rd;
      void (async () => { try { for (;;) { const { value, done } = await rd.read(); if (done) break; if (value) pending.current.push(...value); } } catch { /* closed */ } })();
      running.current = true; setConnected(true);
      void loop();
    } catch (e) { setMsg(`Could not open the port: ${(e as Error).message}`); }
  }

  async function disconnect() {
    running.current = false; simRef.current = false; setSimOn(false);
    try { await reader.current?.cancel(); reader.current?.releaseLock(); } catch { /* closed */ }
    try { await port.current?.close(); } catch { /* closed */ }
    reader.current = null; port.current = null; setConnected(false);
  }

  function start() { peak.current.reset(); setPeakShown(null); capT0.current = Date.now(); capRef.current = true; setCapturing(true); }
  function save() {
    capRef.current = false; setCapturing(false);
    const v = peak.current.value;
    if (v == null) { setMsg('No reading was captured: check the gauge connection.'); return; }
    onCapture(slot, v, simRef.current);
    setMsg(`Saved ${simRef.current ? 'SIMULATED ' : ''}${v} ${unit} for ${slotLabel} ${slot + 1} (highest of ${peak.current.samples} readings).`);
    if (slot + 1 < slots) setSlot(slot + 1);
  }

  const num = (k: keyof GaugeConfig) => (e: React.ChangeEvent<HTMLInputElement>) => setCfg((c) => ({ ...c, [k]: Number(e.target.value) }));
  const sel = 'block mt-1 rounded bg-slate-950 border border-slate-600 px-2 py-1';

  return (
    <div className="rounded-lg border border-emerald-600/60 bg-slate-900/60 p-3 space-y-3" data-testid="gauge-reader">
      <p className="font-semibold text-emerald-200">Read from a digital gauge (USB-RS485, Modbus)</p>
      <details className="text-xs text-slate-300">
        <summary className="cursor-pointer">Gauge set-up (from the transmitter&apos;s datasheet)</summary>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>A pressure transmitter with RS485 Modbus output, or a 4-20 mA transmitter through a 4-20 mA-to-Modbus converter. Its range must cover the highest pressure expected (check the maker&apos;s figures for the engine or injector).</li>
          <li>Compression: fit the transmitter on the compression tester hose after the hose&apos;s check valve, so the peak pressure is held while you read it.</li>
          <li>Injector or pump bench: fit it on the tester&apos;s pressure line in place of, or beside, the dial gauge.</li>
          <li>Wiring: A to A, B to B, 0 V to 0 V; power the transmitter as its datasheet says.</li>
        </ul>
      </details>
      <div className="flex flex-wrap gap-2 text-xs items-end">
        <label>Baud<select disabled={connected} value={baud} onChange={(e) => setBaud(Number(e.target.value))} className={sel}>{BAUDS.map((b) => <option key={b}>{b}</option>)}</select></label>
        <label>Parity<select disabled={connected} value={parity} onChange={(e) => setParity(e.target.value as typeof parity)} className={sel}><option value="none">none</option><option value="even">even</option><option value="odd">odd</option></select></label>
        <label>Stop bits<select disabled={connected} value={stopBits} onChange={(e) => setStopBits(Number(e.target.value))} className={sel}><option value={1}>1</option><option value={2}>2</option></select></label>
        <label>Slave ID<input type="number" min={1} max={247} value={cfg.slave} onChange={num('slave')} className={`${sel} w-16`} /></label>
        <label>Function<select value={cfg.fn} onChange={(e) => setCfg((c) => ({ ...c, fn: Number(e.target.value) as 3 | 4 }))} className={sel}><option value={3}>3 holding</option><option value={4}>4 input</option></select></label>
        <label>Register (0-based)<input type="number" min={0} max={65535} value={cfg.register} onChange={num('register')} className={`${sel} w-24`} /></label>
        <label>Data type<select value={cfg.type} onChange={(e) => setCfg((c) => ({ ...c, type: e.target.value as GaugeType }))} className={sel}><option value="u16">16-bit unsigned</option><option value="s16">16-bit signed</option><option value="u32">32-bit unsigned</option><option value="s32">32-bit signed</option><option value="f32">32-bit float</option></select></label>
        <label>Word order<select value={cfg.order} onChange={(e) => setCfg((c) => ({ ...c, order: e.target.value as WordOrder }))} className={sel}><option value="ABCD">high word first</option><option value="CDAB">low word first</option></select></label>
        <label>Scale<input inputMode="decimal" value={cfg.scale} onChange={num('scale')} className={`${sel} w-20`} /></label>
        <label>Offset<input inputMode="decimal" value={cfg.offset} onChange={num('offset')} className={`${sel} w-20`} /></label>
        {!connected
          ? <button type="button" disabled={!supported} onClick={connect} className="rounded bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 disabled:opacity-50">Connect gauge</button>
          : <button type="button" onClick={disconnect} className="rounded bg-slate-700 px-3 py-1.5">{simOn ? 'Stop simulated gauge' : 'Disconnect'}</button>}
        {!connected && simPeak && <button type="button" onClick={startSimGauge} className="rounded bg-fuchsia-500 px-3 py-1.5 font-semibold text-slate-950">Simulated gauge</button>}
      </div>
      {simOn && <p role="status" className="rounded border-2 border-fuchsia-400 bg-fuchsia-950/60 p-2 text-center text-xs font-bold text-fuchsia-100">SIMULATED GAUGE: training readings, not a real measurement. Press Start capture, wait for the reading to settle, then Save peak.</p>}
      {connected && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-lg font-bold">{live == null ? '—' : `${live} ${unit}`}</span>
          <label>{slotLabel}<select value={slot} onChange={(e) => setSlot(Number(e.target.value))} className={sel}>{Array.from({ length: slots }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>
          {!capturing
            ? <button type="button" onClick={start} className="rounded bg-amber-500 px-3 py-1.5 font-semibold text-slate-950">Start capture</button>
            : <button type="button" onClick={save} className="rounded bg-sky-500 px-3 py-1.5 font-semibold text-slate-950">Save peak {peakShown != null ? `(${peakShown} ${unit})` : ''}</button>}
        </div>
      )}
      {!supported && <p className="text-xs text-amber-200">Web Serial needs Chrome or Edge on a computer.</p>}
      {msg && <p className="text-xs text-sky-200" role="status">{msg}</p>}
    </div>
  );
}
