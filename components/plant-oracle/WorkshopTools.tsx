'use client';

/**
 * Plant Oracle workshop tools (2026-12-12): symptom finder (English / Kiswahili),
 * service-hour log, bolt torque, ISO 4406 cleanliness, oil analysis, fluids and
 * undercarriage wear. Numbers come from lib/plant-oracle/workshop.ts, where each
 * is sourced or computed with the formula shown here.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  SYMPTOMS, STRESS_AREA_MM2, boltTorqueNm, proofStressMPa, ISO4406, readIso4406, WEAR_METALS, FLUIDS,
  percentWorn, UNDERCARRIAGE_CHECKS, INTERVAL_TEMPLATE,
} from '@/lib/plant-oracle/workshop';
import { DRAWINGS } from '@/lib/plant-oracle/drawings';
import { TESTS } from '@/lib/plant-oracle/diagnostics';

const LOG_KEY = 'eims-plant-oracle-service-log-v1';
type Lang = 'en' | 'sw';

const T = {
  en: { symptoms: 'What is the machine doing?', pick: 'Pick the symptom. The guided procedure opens in the diagnostic console.', open: 'Open the guided procedure', tests: 'Tests that settle it', drawing: 'Drawing' },
  sw: { symptoms: 'Mashine inafanya nini?', pick: 'Chagua dalili. Utaratibu wa hatua kwa hatua utafunguka kwenye kiweko cha uchunguzi.', open: 'Fungua utaratibu wa hatua kwa hatua', tests: 'Vipimo vya kuthibitisha', drawing: 'Mchoro' },
} as const;

function n(v: string): number { return Number(v.replace(',', '.')); }

export default function WorkshopTools() {
  const [lang, setLang] = useState<Lang>('en');
  const t = T[lang];

  // torque
  const [size, setSize] = useState('M12');
  const [cls, setCls] = useState<'8.8' | '10.9' | '12.9'>('8.8');
  const [k, setK] = useState('0.20');
  const torque = boltTorqueNm(size, cls, n(k) || 0.2);

  // ISO 4406
  const [iso, setIso] = useState('18/16/13');
  const isoRead = readIso4406(iso);

  // undercarriage
  const [uNew, setUNew] = useState('');
  const [uLimit, setULimit] = useState('');
  const [uMeas, setUMeas] = useState('');
  const worn = percentWorn(n(uNew), n(uLimit), n(uMeas));

  // service log
  const [hours, setHours] = useState('');
  const [last, setLast] = useState<Record<string, string>>({});
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(LOG_KEY) ?? 'null'); if (s && typeof s === 'object') { setHours(String(s.hours ?? '')); setLast(s.last ?? {}); } } catch { /* storage blocked */ }
    try { const l = localStorage.getItem('eims-plant-oracle-lang'); if (l === 'sw' || l === 'en') setLang(l); } catch { /* storage blocked */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(LOG_KEY, JSON.stringify({ hours, last })); } catch { /* storage full */ } }, [hours, last]);
  const switchLang = (l: Lang) => { setLang(l); try { localStorage.setItem('eims-plant-oracle-lang', l); } catch { /* blocked */ } window.dispatchEvent(new CustomEvent('plant-oracle:lang', { detail: l })); };

  const due = useMemo(() => INTERVAL_TEMPLATE.map((iv) => {
    const h = n(hours); const l = n(last[iv.hours] ?? '');
    if (!Number.isFinite(h) || !hours) return { iv, next: null as number | null, left: null as number | null };
    const base = Number.isFinite(l) && last[iv.hours] ? l : Math.floor(h / iv.hours) * iv.hours;
    const next = base + iv.hours;
    return { iv, next, left: next - h };
  }), [hours, last]);

  const openTree = (tree: string) => {
    window.dispatchEvent(new CustomEvent('plant-oracle:tree', { detail: tree }));
    document.getElementById('diagnostic-console')?.scrollIntoView({ behavior: 'smooth' });
  };

  const box = 'rounded-xl border border-slate-700 bg-slate-900/60 p-4 md:p-6';
  const inp = 'rounded border border-slate-600 bg-slate-950 px-2 py-1';

  return (
    <div className="space-y-8 text-slate-100">
      {/* ---------- symptom finder ---------- */}
      <section id="symptoms" aria-labelledby="symptoms-heading" className={box}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="symptoms-heading" className="text-2xl font-bold">{t.symptoms}</h2>
          <div role="group" aria-label="Language / Lugha" className="text-sm">
            <button type="button" aria-pressed={lang === 'en'} onClick={() => switchLang('en')} className={`rounded-l border px-3 py-1 ${lang === 'en' ? 'bg-amber-500 text-slate-950' : 'border-slate-600'}`}>English</button>
            <button type="button" aria-pressed={lang === 'sw'} onClick={() => switchLang('sw')} className={`rounded-r border px-3 py-1 ${lang === 'sw' ? 'bg-amber-500 text-slate-950' : 'border-slate-600'}`}>Kiswahili</button>
          </div>
        </div>
        <p className="mt-1 text-sm text-slate-300">{t.pick}</p>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {SYMPTOMS.map((s) => {
            const d = s.drawing ? DRAWINGS.find((x) => x.file === s.drawing) : undefined;
            const tests = (s.tests ?? []).map((id) => TESTS.find((x) => x.id === id)?.title).filter(Boolean);
            return (
              <li key={s.id} className="rounded border border-slate-700 p-3 text-sm">
                <p className="font-semibold">{lang === 'sw' ? s.sw : s.en}</p>
                {lang === 'sw' && <p className="text-xs text-slate-400">{s.en}</p>}
                {s.also && <p className="mt-1 text-slate-300">{s.also}</p>}
                {tests.length > 0 && <p className="mt-1 text-xs text-slate-400">{t.tests}: {tests.join('; ')}.</p>}
                {d && <p className="mt-1 text-xs text-slate-400">{t.drawing}: <a href="#engineering-drawings" className="underline">{d.title}</a></p>}
                {s.tree && <button type="button" onClick={() => openTree(s.tree!)} className="mt-2 rounded bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950">{t.open}</button>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- service log ---------- */}
      <section id="service-log" aria-labelledby="service-log-heading" className={box}>
        <h2 id="service-log-heading" className="text-2xl font-bold">Service hours: what is due next</h2>
        <p className="mt-1 text-sm text-slate-300">
          Enter the hour meter, and the hours at which each service was last done. The list shows what is due. It is saved on this phone
          only. The intervals are the pattern many makers use; the machine&apos;s manual sets the real tasks and hours.
        </p>
        <label className="mt-3 block text-sm">Hour meter now <input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} className={`${inp} ml-2 w-28`} /></label>
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-400"><th scope="col">Interval</th><th scope="col">Last done at (h)</th><th scope="col">Next due (h)</th><th scope="col">Hours left</th></tr></thead>
          <tbody>
            {due.map(({ iv, next, left }) => (
              <tr key={iv.hours} className="border-t border-slate-800 align-top">
                <td className="py-1">
                  <details><summary className="cursor-pointer">{iv.label}</summary><ul className="list-disc pl-5 text-xs text-slate-300">{iv.tasks.map((x) => <li key={x}>{x}</li>)}</ul></details>
                </td>
                <td><input inputMode="decimal" aria-label={`Last ${iv.hours} h service at`} value={last[iv.hours] ?? ''} onChange={(e) => setLast({ ...last, [iv.hours]: e.target.value })} className={`${inp} w-24`} /></td>
                <td className="font-mono">{next ?? '–'}</td>
                <td className={`font-mono ${left !== null && left <= 0 ? 'text-red-400' : left !== null && left <= iv.hours * 0.1 ? 'text-amber-300' : ''}`}>{left === null ? '–' : left <= 0 ? `overdue ${-left}` : left}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ---------- bolt torque ---------- */}
      <section id="bolt-torque" aria-labelledby="torque-heading" className={box}>
        <h2 id="torque-heading" className="text-2xl font-bold">Bolt tightening torque (metric coarse thread)</h2>
        <p className="mt-1 text-sm text-slate-300">
          Preload F = 0.75 × proof stress × stress area (proof stress for the bolt grade); torque T = K × F × d. K is the nut factor: about 0.20 for steel
          bolts as received and lightly oiled, about 0.15 lubricated. Friction changes the answer more than anything else, so a torque in the
          machine&apos;s manual always governs; use this where the manual gives none.
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label>Size <select value={size} onChange={(e) => setSize(e.target.value)} className={inp}>{Object.keys(STRESS_AREA_MM2).map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Class <select value={cls} onChange={(e) => setCls(e.target.value as '8.8' | '10.9' | '12.9')} className={inp}><option>8.8</option><option>10.9</option><option>12.9</option></select></label>
          <label>K <input value={k} onChange={(e) => setK(e.target.value)} className={`${inp} w-20`} inputMode="decimal" /></label>
        </div>
        <p className="mt-2 text-lg" role="status">
          {size} class {cls}: preload {torque.preloadKN.toFixed(1)} kN, torque <strong>{Math.round(torque.torqueNm)} N·m</strong>
          <span className="text-sm text-slate-400"> (proof stress {proofStressMPa(cls, STRESS_AREA_MM2[size].d)} MPa, stress area {STRESS_AREA_MM2[size].as} mm²)</span>
        </p>
        <table className="mt-3 w-full text-sm">
          <caption className="text-left text-xs text-slate-400">Torque in N·m at K = 0.20 (dry) and K = 0.15 (lubricated)</caption>
          <thead><tr className="text-left text-xs text-slate-400"><th scope="col">Size</th><th scope="col">8.8 dry</th><th scope="col">8.8 oiled</th><th scope="col">10.9 dry</th><th scope="col">10.9 oiled</th><th scope="col">12.9 dry</th><th scope="col">12.9 oiled</th></tr></thead>
          <tbody>
            {Object.keys(STRESS_AREA_MM2).map((s) => (
              <tr key={s} className="border-t border-slate-800 font-mono">
                <td className="font-sans">{s}</td>
                {(['8.8', '10.9', '12.9'] as const).flatMap((c) => [0.2, 0.15].map((kk) => <td key={`${c}-${kk}`}>{Math.round(boltTorqueNm(s, c, kk).torqueNm)}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ---------- oil cleanliness and analysis ---------- */}
      <section id="oil-analysis" aria-labelledby="oil-heading" className={box}>
        <h2 id="oil-heading" className="text-2xl font-bold">Oil cleanliness (ISO 4406) and oil analysis</h2>
        <p className="mt-1 text-sm text-slate-300">
          A laboratory reports hydraulic oil cleanliness as three numbers, for example 18/16/13: particles per millilitre at 4, 6 and 14
          micrometres and larger. Each step up in a number roughly doubles the particle count. The target for a machine comes from the
          maker of its pumps and valves; tighter (lower) numbers are needed where servo and proportional valves are fitted.
        </p>
        <label className="mt-3 block text-sm">Code <input value={iso} onChange={(e) => setIso(e.target.value)} className={`${inp} ml-2 w-28 font-mono`} /></label>
        {isoRead ? (
          <ul className="mt-2 text-sm" role="status">{isoRead.map((r) => <li key={r.sizes}>{r.sizes}: more than {r.over} and up to {r.upTo} particles per mL (scale number {r.code})</li>)}</ul>
        ) : <p className="mt-2 text-sm text-amber-300" role="status">Enter three scale numbers from 6 to 24, like 18/16/13.</p>}
        <details className="mt-3 text-sm"><summary className="cursor-pointer">ISO 4406 scale numbers 6 to 24</summary>
          <table className="mt-2 w-full"><thead><tr className="text-left text-xs text-slate-400"><th scope="col">Scale number</th><th scope="col">More than (per mL)</th><th scope="col">Up to and including</th></tr></thead>
            <tbody>{ISO4406.map((r) => <tr key={r.code} className="border-t border-slate-800 font-mono"><td>{r.code}</td><td>{r.over}</td><td>{r.upTo}</td></tr>)}</tbody></table>
        </details>
        <h3 className="mt-4 font-semibold">What the metals in an oil report point to</h3>
        <ul className="mt-2 space-y-1 text-sm">{WEAR_METALS.map((w) => <li key={w.element}><strong>{w.element}</strong>: {w.from}</li>)}</ul>
        <p className="mt-2 text-xs text-slate-400">Read the trend, not one sample: take samples from the same point, at the same hours, with the machine warm, and compare each result with the machine&apos;s own history.</p>
      </section>

      {/* ---------- fluids ---------- */}
      <section id="fluids" aria-labelledby="fluids-heading" className={box}>
        <h2 id="fluids-heading" className="text-2xl font-bold">Fluids and lubricants: how they are specified</h2>
        <p className="mt-1 text-sm text-slate-300">How to read the grade on a drum against the manual. The manual for the machine names the grade; this explains what the names mean.</p>
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-400"><th scope="col">Fluid</th><th scope="col">How it is specified</th><th scope="col">Watch out</th></tr></thead>
          <tbody>{FLUIDS.map((x) => <tr key={x.fluid} className="border-t border-slate-800 align-top"><td className="py-1 font-semibold">{x.fluid}</td><td>{x.standard}</td><td className="text-slate-300">{x.note}</td></tr>)}</tbody>
        </table>
      </section>

      {/* ---------- undercarriage ---------- */}
      <section id="undercarriage-wear" aria-labelledby="uc-heading" className={box}>
        <h2 id="uc-heading" className="text-2xl font-bold">Undercarriage wear check</h2>
        <p className="mt-1 text-sm text-slate-300">
          Percent worn = (measured − new) ÷ (wear limit − new) × 100. Take the new size and the wear limit for the part from the
          machine&apos;s undercarriage handbook or the part maker. 100 % means the part has reached its limit; plan the change before it.
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label>New size (mm) <input inputMode="decimal" value={uNew} onChange={(e) => setUNew(e.target.value)} className={`${inp} w-24`} /></label>
          <label>Wear limit (mm) <input inputMode="decimal" value={uLimit} onChange={(e) => setULimit(e.target.value)} className={`${inp} w-24`} /></label>
          <label>Measured (mm) <input inputMode="decimal" value={uMeas} onChange={(e) => setUMeas(e.target.value)} className={`${inp} w-24`} /></label>
        </div>
        <p className="mt-2 text-lg" role="status">{worn === null ? 'Enter the three sizes.' : `${Math.round(worn)} % worn${worn >= 100 ? ': at or past the limit' : worn >= 70 ? ': plan the change' : ''}`}</p>
        <ul className="mt-3 space-y-1 text-sm">{UNDERCARRIAGE_CHECKS.map((c) => <li key={c.part}><strong>{c.part}</strong>: {c.how}</li>)}</ul>
      </section>
    </div>
  );
}
