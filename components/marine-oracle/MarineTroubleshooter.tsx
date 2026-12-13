'use client';

/**
 * Marine Oracle step-by-step fault finder (2026-12-13): choose the symptom, then work through the
 * checks in order, most likely and quickest first. The full check lists are also server-rendered
 * on the page, so they read without JavaScript.
 */
import { useState } from 'react';
import { TROUBLES } from '@/lib/marine-oracle/knowledge';

const AREA: Record<string, string> = { outboard: 'Outboards', engine: 'Inboard diesels', electrical: 'Batteries and charging', power: 'Inverters, shore power, generators, solar', hull: 'Hull, bilge and anodes' };

export default function MarineTroubleshooter() {
  const [id, setId] = useState(TROUBLES[0].id);
  const [step, setStep] = useState(0);
  const [found, setFound] = useState<number | null>(null);
  const t = TROUBLES.find((x) => x.id === id) ?? TROUBLES[0];
  const done = step >= t.checks.length;
  const choose = (v: string) => { setId(v); setStep(0); setFound(null); };
  return (
    <div className="rounded-lg border border-white/10 p-4">
      <label className="block text-sm text-gray-300">
        <span className="block mb-1">What is the problem?</span>
        <select value={id} onChange={(e) => choose(e.target.value)} className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1.5 text-white">
          {Object.entries(AREA).map(([a, label]) => (
            <optgroup key={a} label={label}>
              {TROUBLES.filter((x) => x.area === a).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <ol className="mt-4 space-y-2">
        {t.checks.map((c, i) => (
          <li key={c.check} className={`rounded border p-3 text-sm ${i === step && found === null ? 'border-amber-400/60 bg-amber-400/5' : found === i ? 'border-green-400/60 bg-green-400/5' : 'border-white/10'} ${i > step && found === null ? 'opacity-40' : ''}`}>
            <p className="font-semibold text-white">{i + 1}. {c.check}</p>
            {(i <= step || found !== null) && <p className="mt-1 text-gray-300">{c.how}</p>}
            {i === step && found === null && (
              <div className="mt-2 flex gap-2">
                <button type="button" className="rounded bg-green-600 px-3 py-1 text-white" onClick={() => setFound(i)}>Found the fault</button>
                <button type="button" className="rounded border border-white/20 px-3 py-1 text-gray-200" onClick={() => setStep(i + 1)}>Checked, not this</button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {found !== null && <p className="mt-3 text-sm text-green-300">Fault found at check {found + 1}. Fix it, then run the engine or system and confirm before leaving the berth.</p>}
      {done && found === null && <p className="mt-3 text-sm text-amber-200">All the usual causes are checked. Note what you measured and send it to our engineers with the engine plate details: we confirm the cost and turnaround before any work starts.</p>}
      {(found !== null || step > 0) && <button type="button" className="mt-2 text-xs text-amber-300 underline" onClick={() => { setStep(0); setFound(null); }}>Start again</button>}
    </div>
  );
}
