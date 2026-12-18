'use client';

/**
 * Machine families, control units and ECM diagnostics (owner brief 2026-12-18):
 * John Deere and Volvo CE ranges, the controllers on each machine, the ECM
 * procedure and live data, the older MID/PID/SID codes with a decoder, and the
 * engine makes found under each machine make. Client component, server-rendered,
 * so its text is not sent twice in the page data (plant page size budget).
 */
import { useState } from 'react';
import {
  ECM_FAULT_AREAS, LIVE_DATA_CHECKS, ECM_KILLERS, ECM_REPLACE_RULE, ECM_PROCEDURE, ECM_SAFETY, JD_EXAMPLE,
  MACHINE_CONTROLLERS, JOHN_DEERE_RANGES, JOHN_DEERE_ENGINES, JD_COVERAGE_MATRIX, VOLVO_RANGES, VOLVO_CONTROL_UNITS,
  J1587_FORMAT, J1587_MIDS, decodeJ1587, VOLVO_EXAMPLE, MAKE_ENGINE_MAKES, SHARED_FAULTS, SAME_ENGINE_RULE,
  MACHINE_KINDS, DIAG_TOOL_TYPES, CAPABILITY, type MachineRange,
} from '@/lib/plant-oracle/machineFamilies';

const th = 'border-b border-white/20 px-2 py-1 text-left font-semibold text-white';
const td = 'border-b border-white/10 px-2 py-1 align-top';

function Ranges({ rows }: { rows: readonly MachineRange[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {rows.map((r) => (
        <div key={r.kind} className="rounded border border-white/10 p-3 text-sm text-gray-300">
          <h4 className="font-semibold text-white">{r.kind}</h4>
          <p className="mt-1"><span className="text-gray-400">Models: </span>{r.models.join(', ')}</p>
          <p className="mt-1"><span className="text-gray-400">Control systems to check: </span>{r.systems.join(' · ')}</p>
        </div>
      ))}
    </div>
  );
}

function J1587Decoder() {
  const [mid, setMid] = useState('187');
  const [kind, setKind] = useState<'PID' | 'SID'>('PID');
  const [num, setNum] = useState('127');
  const [fmi, setFmi] = useState('1');
  const ok = /^\d{1,3}$/.test(mid) && /^\d{1,3}$/.test(num) && /^\d{1,2}$/.test(fmi);
  const r = ok ? decodeJ1587(Number(mid), kind, Number(num), Number(fmi)) : null;
  const inp = 'w-20 rounded border border-white/20 bg-slate-900 px-2 py-1 text-white';
  return (
    <form className="mt-3 rounded border border-amber-400/30 bg-amber-400/5 p-3 text-sm" aria-label="MID PID SID decoder" onSubmit={(e) => e.preventDefault()} data-j1587-decoder>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col">MID<input className={inp} inputMode="numeric" value={mid} onChange={(e) => setMid(e.target.value.trim())} aria-label="MID" /></label>
        <label className="flex flex-col">PID or SID
          <select className={inp} value={kind} onChange={(e) => setKind(e.target.value as 'PID' | 'SID')} aria-label="PID or SID"><option>PID</option><option>SID</option></select>
        </label>
        <label className="flex flex-col">Number<input className={inp} inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.trim())} aria-label="PID or SID number" /></label>
        <label className="flex flex-col">FMI<input className={inp} inputMode="numeric" value={fmi} onChange={(e) => setFmi(e.target.value.trim())} aria-label="FMI" /></label>
      </div>
      <div className="mt-3 text-gray-200" aria-live="polite" data-j1587-result>
        {r ? (
          <>
            <p><strong>Controller:</strong> {r.mid}</p>
            <p><strong>Item:</strong> {r.item}{r.known ? '' : ' (not in the standard list: use the maker\'s code list)'}</p>
            <p><strong>How it failed:</strong> {r.fmi}</p>
            {r.note && <p className="text-amber-200">{r.note}</p>}
          </>
        ) : <p>Enter numbers only.</p>}
      </div>
    </form>
  );
}

export default function MachineFamilies() {
  return (
    <section aria-labelledby="families-heading">
      <h2 id="families-heading" className="text-2xl md:text-3xl font-bold mb-3">Machine families, control units and ECM diagnostics</h2>
      <p className="text-gray-300 max-w-3xl mb-6">
        A fault code says which controller saw what. This section shows which machines each make builds, which control units each
        machine has, how the engine controller (ECM) is diagnosed, how the older MID/PID/SID codes are read, and which engine makes are
        found under each machine make. The engine plate always decides: the same machine model is built with different engines.
      </p>

      <details id="ecm-diagnostics" className="mb-4 rounded-lg border border-white/10 p-4" open>
        <summary className="cursor-pointer text-xl font-semibold text-white">ECM diagnostics: what the engine controller watches and how to find the real fault</summary>
        <p className="mt-3 text-sm text-amber-200">{ECM_REPLACE_RULE}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Fault area</th><th className={th}>Usual causes</th><th className={th}>What the operator sees</th></tr></thead>
            <tbody>{ECM_FAULT_AREAS.map((f) => <tr key={f.area}><td className={td}>{f.area}</td><td className={td}>{f.causes}</td><td className={td}>{f.symptoms}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="mt-5 font-semibold text-white">Worked reading: John Deere {JD_EXAMPLE.code}</h3>
        <p className="text-sm text-gray-300">{JD_EXAMPLE.spn}. {JD_EXAMPLE.fmi}. Possible causes: {JD_EXAMPLE.causes.join('; ')}. {JD_EXAMPLE.note}</p>
        <h3 className="mt-5 font-semibold text-white">Live data to compare (codes alone are not enough)</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Reading</th><th className={th}>What it tells you</th></tr></thead>
            <tbody>{LIVE_DATA_CHECKS.map((c) => <tr key={c.reading}><td className={td}>{c.reading}</td><td className={td}>{c.why}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="mt-5 font-semibold text-white">What damages an ECM</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">{ECM_KILLERS.map((k) => <li key={k}>{k}</li>)}</ul>
        <h3 className="mt-5 font-semibold text-white">The EmersonEIMS ECM procedure</h3>
        <ol className="mt-1 list-decimal pl-5 text-sm text-gray-300">{ECM_PROCEDURE.map((p) => <li key={p}>{p}</li>)}</ol>
        <div className="mt-3 rounded border border-red-400/40 bg-red-400/5 p-3 text-sm text-red-100">{ECM_SAFETY.map((s) => <p key={s}>{s}</p>)}</div>
        <h3 className="mt-5 font-semibold text-white">Control units on a modern machine</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">{MACHINE_CONTROLLERS.map((c) => <li key={c.unit}><strong className="text-white">{c.unit}:</strong> {c.issues}</li>)}</ul>
      </details>

      <details id="family-john-deere" className="mb-4 rounded-lg border border-white/10 p-4">
        <summary className="cursor-pointer text-xl font-semibold text-white">John Deere: machines, control systems and engines</summary>
        <p className="mt-3 text-sm text-gray-300">The engine codes in this tool apply to every John Deere machine with an electronic engine. Each machine adds its own controllers, listed here.</p>
        <div className="mt-3"><Ranges rows={JOHN_DEERE_RANGES} /></div>
        <h3 className="mt-5 font-semibold text-white">Control systems by machine</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>System</th><th className={th}>Graders</th><th className={th}>Backhoes</th><th className={th}>Tractors</th><th className={th}>Combines</th></tr></thead>
            <tbody>{JD_COVERAGE_MATRIX.map((r) => <tr key={r.system}><td className={td}>{r.system}</td><td className={td}>{r.grader}</td><td className={td}>{r.backhoe}</td><td className={td}>{r.tractor}</td><td className={td}>{r.combine}</td></tr>)}</tbody>
          </table>
          <p className="mt-1 text-xs text-gray-400">Y = yes, S = selected models, - = no. Coverage depends on model, year, options and engine generation.</p>
        </div>
        <h3 className="mt-5 font-semibold text-white">John Deere engine families</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Engine</th><th className={th}>Size</th><th className={th}>Typical use</th><th className={th}>Codes in this tool</th></tr></thead>
            <tbody>{JOHN_DEERE_ENGINES.map((e) => <tr key={e.family}><td className={td}>{e.family}</td><td className={td}>{e.litres}</td><td className={td}>{e.uses}</td><td className={td}>{e.codes}</td></tr>)}</tbody>
          </table>
          <p className="mt-1 text-xs text-gray-400">One engine family is fitted to many machines with different ECM software and wiring: always read the engine plate.</p>
        </div>
      </details>

      <details id="family-volvo" className="mb-4 rounded-lg border border-white/10 p-4">
        <summary className="cursor-pointer text-xl font-semibold text-white">Volvo CE: machines, control units and the older MID/PID/SID codes</summary>
        <div className="mt-3"><Ranges rows={VOLVO_RANGES} /></div>
        <h3 className="mt-5 font-semibold text-white">Volvo control units</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">{VOLVO_CONTROL_UNITS.map((c) => <li key={c.unit}><strong className="text-white">{c.unit}:</strong> {c.issues}</li>)}</ul>
        <p className="mt-2 text-sm text-gray-300">Newer Volvo machines show codes such as ER45-03 (search them under Volvo CE above). Older machines, and older Volvo engines and trucks, report MID/PID/SID codes:</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Part</th><th className={th}>Meaning</th></tr></thead>
            <tbody>{J1587_FORMAT.map((p) => <tr key={p.part}><td className={td}>{p.part}</td><td className={td}>{p.meaning}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="mt-5 font-semibold text-white">MID/PID/SID decoder</h3>
        <p className="text-sm text-gray-300">Decodes the standard numbers. Controllers in the list: {Object.entries(J1587_MIDS).map(([k, v]) => `${k} ${v}`).join('; ')}.</p>
        <J1587Decoder />
        <h3 className="mt-5 font-semibold text-white">Worked reading: {VOLVO_EXAMPLE.code}</h3>
        <p className="text-sm text-gray-300">{VOLVO_EXAMPLE.reading} Possible causes: {VOLVO_EXAMPLE.causes.join('; ')}.</p>
        <p className="mt-1 text-sm text-amber-200">{VOLVO_EXAMPLE.risk}</p>
        <p className="mt-2 text-sm text-gray-300">Before loading software into any Volvo control unit, check the maker&apos;s service information: wrong software can make a controller unusable.</p>
      </details>

      <details id="family-makes" className="mb-4 rounded-lg border border-white/10 p-4">
        <summary className="cursor-pointer text-xl font-semibold text-white">All makes: machine make, engine make, and what is shared</summary>
        <p className="mt-3 text-sm text-gray-300">{SAME_ENGINE_RULE}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Machine make</th><th className={th}>Origin</th><th className={th}>Engine makes found across the range</th></tr></thead>
            <tbody>{MAKE_ENGINE_MAKES.map((m) => <tr key={m.make}><td className={td}>{m.make}</td><td className={td}>{m.origin}</td><td className={td}>{m.engines}</td></tr>)}</tbody>
          </table>
          <p className="mt-1 text-xs text-gray-400">Indicative, not a fitment rule: the same model is built with different engines by market and year. Read the engine plate.</p>
        </div>
        <h3 className="mt-5 font-semibold text-white">Faults every electronic machine shares</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">{SHARED_FAULTS.map((f) => <li key={f.fault}><strong className="text-white">{f.fault}:</strong> {f.where}</li>)}</ul>
        <h3 className="mt-5 font-semibold text-white">Machine kinds and their own controllers</h3>
        <ul className="mt-1 grid list-disc gap-x-6 pl-5 text-sm text-gray-300 md:grid-cols-2">{MACHINE_KINDS.map((k) => <li key={k.kind}><strong className="text-white">{k.kind}:</strong> {k.special}</li>)}</ul>
        <h3 className="mt-5 font-semibold text-white">Diagnostic tools, by type</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">{DIAG_TOOL_TYPES.map((t) => <li key={t.tool}><strong className="text-white">{t.tool}:</strong> {t.use}</li>)}</ul>
        <h3 className="mt-5 font-semibold text-white">What this tool does, and what needs the maker&apos;s own tools</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm text-gray-300">
            <thead><tr><th className={th}>Capability</th><th className={th}>Status</th></tr></thead>
            <tbody>{CAPABILITY.map((c) => <tr key={c.item}><td className={td}>{c.item}</td><td className={td}>{c.status}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
