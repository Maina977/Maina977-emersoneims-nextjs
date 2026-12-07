'use client';

/**
 * Findings from live DSE controller readings (Generator Oracle Phase B, 2026-12-08): active named alarms (page 154),
 * frequency and voltage stability (governor and AVR), voltage unbalance, speed sensor (MPU) and sensor faults.
 * Measured facts and standard definitions only (lib/generator-oracle/live/analysis.ts).
 */
import { useState } from 'react';
import { steadyBand, voltageUnbalancePct, mpuFindings, sensorFindings } from '@/lib/generator-oracle/live/analysis';
import { PAGE4 } from '@/lib/generator-oracle/modbus/gencomm';
import type { Snapshot } from './LiveControllerPanel';

const val = (s: Snapshot, k: string) => { const r = s.values[k]; return r && 'value' in r ? r.value : null; };

export default function ControllerFindings({ snap, history }: { snap: Snapshot; history: Snapshot[] }) {
  // Starting values only: the user sets the alternator nameplate frequency and phase-neutral voltage.
  const [ratedHz, setRatedHz] = useState(50);
  const [ratedV, setRatedV] = useState(230);
  const recent = history.slice(-30);
  const hz = steadyBand(recent.map((s) => val(s, 'genHz')).filter((x): x is number => x != null), ratedHz);
  const avgV = recent.map((s) => { const v = ['v1n', 'v2n', 'v3n'].map((k) => val(s, k)); return v.every((x) => x != null) ? (v[0]! + v[1]! + v[2]!) / 3 : null; }).filter((x): x is number => x != null);
  const vBand = steadyBand(avgV, ratedV);
  const unb = voltageUnbalancePct(['v1n', 'v2n', 'v3n'].map((k) => val(snap, k) ?? NaN));
  const active = (snap.alarms ?? []).filter((a) => a.active);
  const activeNames = active.map((a) => a.name);
  const rpm = snap.values.rpm;
  const mpu = mpuFindings({ activeAlarmNames: activeNames, dtcSpns: (snap.dtc?.codes ?? []).map((c) => c.spn).filter((x): x is number => x != null), speedStatus: rpm && 'sentinel' in rpm && /fault|bad/i.test(rpm.sentinel) ? 'sentinel' : null });
  const sensors = sensorFindings({ activeAlarmNames: activeNames, erroredParams: PAGE4.filter((f) => { const r = snap.values[f.key]; return r && 'sentinel' in r && /Transducer fault|Bad data/.test(r.sentinel); }).map((f) => f.label) });

  return (
    <div className="rounded-lg border border-sky-700/60 bg-slate-900/60 p-3 text-sm space-y-2" data-testid="controller-findings">
      <p className="font-semibold text-white">Generator health findings</p>
      <div>
        <p className="font-semibold text-sky-200">Controller alarms</p>
        {snap.alarms == null ? <p className="text-slate-400">Named alarms not read (see the message above).</p>
          : active.length ? <ul className="list-disc pl-6">{active.map((a) => <li key={a.name}><strong>{a.condition}:</strong> {a.name}</li>)}</ul>
          : <p>No alarm active ({snap.alarms.length} monitored).</p>}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-slate-400">
        <label>Nameplate frequency <input type="number" value={ratedHz} onChange={(e) => setRatedHz(Number(e.target.value) || 50)} className="w-16 rounded bg-slate-950 border border-slate-600 px-2 py-1" /> Hz</label>
        <label>Nameplate voltage (phase-neutral) <input type="number" value={ratedV} onChange={(e) => setRatedV(Number(e.target.value) || 230)} className="w-20 rounded bg-slate-950 border border-slate-600 px-2 py-1" /> V</label>
      </div>
      <div>
        <p className="font-semibold text-sky-200">Governor (frequency stability)</p>
        <p>{hz ? `Frequency ${hz.min}–${hz.max} Hz over ${hz.samples} readings: band ${hz.bandPct}% of rated.` : 'Collecting (needs 5 readings with the generator running at a steady load).'}</p>
      </div>
      <div>
        <p className="font-semibold text-sky-200">AVR (voltage stability and balance)</p>
        <p>{vBand ? `Average phase voltage ${vBand.min}–${vBand.max} V over ${vBand.samples} readings: band ${vBand.bandPct}% of rated.` : 'Collecting (needs 5 readings with the generator running).'}</p>
        <p>Voltage unbalance now (NEMA MG 1: largest deviation from the average ÷ average): {unb == null ? 'needs all three phase voltages' : `${unb}%`}</p>
        <p className="text-xs text-slate-400">
          Read these at a steady load. ISO 8528-5 defines the steady-state frequency and voltage bands; the limits depend on the
          performance class required and on the alternator and AVR maker&apos;s data. A drifting or hunting voltage at steady
          speed points to the AVR, its sensing wiring or the excitation; unbalance usually comes from unequal phase loading.
        </p>
      </div>
      <div>
        <p className="font-semibold text-sky-200">Speed sensor (MPU)</p>
        {mpu.length ? <ul className="list-disc pl-6">{mpu.map((m) => <li key={m}>{m}</li>)}</ul> : <p>No speed-sensor fault reported.</p>}
      </div>
      <div>
        <p className="font-semibold text-sky-200">Sensors and senders</p>
        {sensors.length ? <ul className="list-disc pl-6">{sensors.map((m) => <li key={m}>{m}</li>)}</ul> : <p>No sensor or sender fault reported.</p>}
      </div>
    </div>
  );
}
