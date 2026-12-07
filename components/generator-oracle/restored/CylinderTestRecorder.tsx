'use client';

/**
 * Workshop test recorder (Generator Oracle Phase B, 2026-12-08): compression test, injector nozzle opening
 * pressure and injection pump delivery, per cylinder. These tests are not readable over J1939 or Modbus: they are
 * measured with gauges or on a test bench, or run as maker-specific routines in the maker's service tool. The user
 * enters the readings and the limits from the maker's manual; the comparison is lib/generator-oracle/live/analysis.ts.
 * No limit is assumed and no test procedure is given here: the maker's procedure is followed.
 */
import { useState } from 'react';
import { cylinderReport, type TestKind } from '@/lib/generator-oracle/live/analysis';
import GaugeReader from './GaugeReader';
import { CylinderBars } from './LiveVisuals';
import { simTestValue, simToUnit } from '@/lib/generator-oracle/live/simulator';

const KINDS: Record<TestKind, { label: string; units: string[]; limits: string; note: string }> = {
  compression: {
    label: 'Compression test',
    units: ['bar', 'kPa', 'psi'],
    limits: 'Minimum compression and the largest allowed difference between cylinders, from the engine maker\'s manual for this engine model',
    note: 'Use the maker\'s procedure for the test conditions (engine temperature, cranking speed, fuel shut off, gauge adapter). Readings taken under different conditions cannot be compared.',
  },
  'injector-opening': {
    label: 'Injector nozzle opening pressure (bench test)',
    units: ['bar', 'MPa', 'psi'],
    limits: 'Opening pressure range for this injector part number, from the maker\'s data',
    note: 'Bench testing sprays fuel at very high pressure: it can penetrate the skin. Keep hands away from the spray and use the tester\'s guard. Check the spray pattern and for dribble as the maker describes.',
  },
  'pump-delivery': {
    label: 'Injection pump delivery per element (bench test)',
    units: ['mm³/stroke', 'ml/1000 strokes'],
    limits: 'Delivery range at the test speed and rack position from the pump calibration sheet',
    note: 'Pump calibration needs the pump maker\'s calibration sheet and a test bench; on electronic common-rail systems the ECU\'s rail pressure (SPN 157) is read live in the Engine ECU section instead.',
  },
};

export default function CylinderTestRecorder() {
  const [kind, setKind] = useState<TestKind>('compression');
  const [unit, setUnit] = useState('bar');
  const [n, setN] = useState(6);
  const [vals, setVals] = useState<string[]>(Array(16).fill(''));
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [spread, setSpread] = useState('');
  const k = KINDS[kind];
  // Simulator: which item reads low, and which entries came from simulated data (labelled on screen).
  const [simWeak, setSimWeak] = useState(3);
  const [simSlots, setSimSlots] = useState<boolean[]>(Array(16).fill(false));
  const simPeak = (slot: number) => simToUnit(simTestValue(kind, slot + 1, simWeak), unit);
  function fillSimulated() {
    setVals((vs) => vs.map((x, i) => (i < n ? String(simPeak(i)) : x)));
    setSimSlots((ss) => ss.map((x, i) => (i < n ? true : x)));
  }
  const anySim = simSlots.slice(0, n).some(Boolean);
  const toNum = (s: string) => (s.trim() === '' ? null : Number(s));
  const rep = cylinderReport(vals.slice(0, n).map(toNum), { min: toNum(min), max: toNum(max), maxSpreadPct: toNum(spread) });
  const colour = (v: string) => (v === 'fail' ? 'text-red-300' : v === 'pass' ? 'text-emerald-300' : 'text-slate-400');

  return (
    <div className="space-y-4 text-slate-200 text-sm" data-testid="cylinder-tests">
      <h3 className="text-xl font-bold text-white">Engine Test Recorder: Compression, Injectors, Injection Pump</h3>
      <p className="text-slate-300">
        These tests are measured with a gauge or on a test bench; they are not sent over the engine or controller data link.
        Connect a digital pressure gauge through the USB-RS485 cable to capture each cylinder&apos;s or injector&apos;s peak
        pressure, or type the readings. Enter the maker&apos;s limits: the recorder compares every cylinder and shows the weakest
        one. Nothing is assumed.
      </p>
      <div className="flex flex-wrap gap-3 items-end">
        <label>Test
          <select value={kind} onChange={(e) => { const v = e.target.value as TestKind; setKind(v); setUnit(KINDS[v].units[0]); }} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {(Object.keys(KINDS) as TestKind[]).map((t) => <option key={t} value={t}>{KINDS[t].label}</option>)}
          </select>
        </label>
        <label>Unit
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {k.units.map((u) => <option key={u}>{u}</option>)}
          </select>
        </label>
        <label>Cylinders
          <input type="number" min={1} max={16} value={n} onChange={(e) => setN(Math.min(16, Math.max(1, Number(e.target.value) || 1)))} className="block mt-1 w-20 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2" />
        </label>
      </div>
      <p className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-amber-100">{k.note}</p>
      <fieldset className="rounded-lg border border-slate-700 p-3">
        <legend className="px-1 text-slate-300">Maker&apos;s limits ({k.limits})</legend>
        <div className="flex flex-wrap gap-3">
          <label>Minimum ({unit}) <input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} className="block mt-1 w-28 rounded bg-slate-950 border border-slate-600 px-2 py-1" /></label>
          <label>Maximum ({unit}) <input inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} className="block mt-1 w-28 rounded bg-slate-950 border border-slate-600 px-2 py-1" /></label>
          <label>Largest allowed spread (%) <input inputMode="decimal" value={spread} onChange={(e) => setSpread(e.target.value)} className="block mt-1 w-28 rounded bg-slate-950 border border-slate-600 px-2 py-1" /></label>
        </div>
      </fieldset>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {Array.from({ length: n }, (_, i) => (
          <label key={i} className="text-xs text-slate-400">Cylinder {i + 1}
            <input inputMode="decimal" value={vals[i]} onChange={(e) => { setVals((v) => v.map((x, j) => (j === i ? e.target.value : x))); setSimSlots((ss) => ss.map((x, j) => (j === i ? false : x))); }} className="block mt-1 w-full rounded bg-slate-950 border border-slate-600 px-2 py-1 text-white" />
          </label>
        ))}
      </div>
      {kind !== 'pump-delivery' && (
        <GaugeReader
          unit={unit} slots={n} slotLabel={kind === 'compression' ? 'Cylinder' : 'Injector'}
          onCapture={(i, v, simulated) => { setVals((vs) => vs.map((x, j) => (j === i ? String(v) : x))); setSimSlots((ss) => ss.map((x, j) => (j === i ? simulated : x))); }}
          simPeak={simPeak}
        />
      )}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-fuchsia-500/50 bg-slate-900/60 p-3">
        <label>Simulator: low {kind === 'compression' ? 'cylinder' : kind === 'injector-opening' ? 'injector' : 'element'}
          <select value={simWeak} onChange={(e) => setSimWeak(Number(e.target.value))} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
            {Array.from({ length: n }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <button type="button" onClick={fillSimulated} className="rounded-lg bg-fuchsia-500 px-4 py-2 font-semibold text-slate-950 hover:bg-fuchsia-400">Fill with simulated readings</button>
        <span className="text-xs text-slate-400">Practice without an engine: fills every {kind === 'compression' ? 'cylinder' : 'item'} with training values, one of them low. Use the Simulated gauge below to practise a capture. Enter your own limits to see the pass/fail.</span>
      </div>
      {anySim && <p role="status" className="rounded-lg border-2 border-fuchsia-400 bg-fuchsia-950/60 p-3 text-center font-bold text-fuchsia-100" data-testid="sim-banner">SIMULATED readings in this table (cylinders {simSlots.slice(0, n).map((x, i) => (x ? i + 1 : null)).filter(Boolean).join(', ')}): training data, not a real engine.</p>}
      <CylinderBars values={vals.slice(0, n).map(toNum)} unit={unit} min={toNum(min)} max={toNum(max)} label={k.label} />
      {rep.results.length > 0 && (
        <div className="rounded-lg bg-slate-900/60 p-3 space-y-1">
          {rep.results.map((r) => (
            <p key={r.cylinder}>Cylinder {r.cylinder}: {r.value} {unit} <span className={colour(r.verdict)}>{r.verdict === 'no limit' ? '(enter the maker\'s limit)' : r.verdict.toUpperCase()}</span> {r.note && `: ${r.note}`}{r.value === rep.lowest && rep.results.length > 1 ? ' ← lowest' : ''}</p>
          ))}
          {rep.spreadPct != null && (
            <p>Spread (highest − lowest) ÷ highest: {rep.spreadPct}% <span className={colour(rep.spreadVerdict)}>{rep.spreadVerdict === 'no limit' ? '(enter the maker\'s allowed spread)' : rep.spreadVerdict.toUpperCase()}</span></p>
          )}
          {kind === 'compression' && rep.results.some((r) => r.verdict === 'fail') && (
            <p className="text-xs text-slate-400">A low cylinder is commonly followed up with a wet test (a little engine oil in the cylinder, then re-test) and a leak-down test, as the maker&apos;s manual describes: a reading that rises with oil points to rings, one that does not points to valves or the head gasket.</p>
          )}
        </div>
      )}
    </div>
  );
}
