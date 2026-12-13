'use client';

/**
 * Marine Oracle simulators and calculators (2026-12-13). All maths lives in lib/marine-oracle/calc.ts
 * (hand-checked in tests); this file is only the inputs and the results.
 */
import { useMemo, useState } from 'react';
import {
  dailyAh, bankAh, cableMm2, solarWp, inverterSize, propSlip, hullSpeedKn, fuelLph, rangeNm,
  bankArrangement, rechargeHours, leadSoc, readHin, type Load,
} from '@/lib/marine-oracle/calc';

const inp = 'w-full rounded border border-white/15 bg-slate-900 px-2 py-1.5 text-white';
const card = 'rounded-lg border border-white/10 p-4';
const out = 'mt-3 rounded bg-sky-400/10 p-3 text-sm text-sky-100';
/** Deterministic number format (same on server and browser): rounded, trailing zeros dropped, thousands commas. */
const f1 = (n: number, d = 1) => {
  if (!Number.isFinite(n)) return '—';
  const [i, f] = (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).split('.');
  const frac = (f ?? '').replace(/0+$/, '');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? `.${frac}` : '');
};

function Num({ label, value, set, step = 1, min = 0 }: { label: string; value: number; set: (n: number) => void; step?: number; min?: number }) {
  return (
    <label className="block text-sm text-gray-300">
      <span className="block mb-1">{label}</span>
      <input type="number" inputMode="decimal" className={inp} value={Number.isFinite(value) ? value : ''} step={step} min={min}
        onChange={(e) => set(e.target.value === '' ? NaN : Number(e.target.value))} />
    </label>
  );
}

const START_LOADS: Load[] = [
  { name: 'Fridge (compressor)', watts: 45, hoursPerDay: 12 },
  { name: 'LED cabin lights', watts: 20, hoursPerDay: 4 },
  { name: 'Navigation lights', watts: 25, hoursPerDay: 10 },
  { name: 'Chart plotter and instruments', watts: 30, hoursPerDay: 8 },
  { name: 'Laptop (through inverter)', watts: 60, hoursPerDay: 3, ac: true },
];

function BankSizer() {
  const [volts, setVolts] = useState<12 | 24>(12);
  const [loads, setLoads] = useState<Load[]>(START_LOADS);
  const [days, setDays] = useState(2);
  const [chem, setChem] = useState<'lead' | 'lithium'>('lead');
  const ah = dailyAh(loads.filter((l) => Number.isFinite(l.watts) && Number.isFinite(l.hoursPerDay)), volts);
  const need = bankAh(ah, days, chem === 'lead' ? 0.5 : 0.8);
  const wh = ah * volts;
  const set = (i: number, k: keyof Load, v: string | number | boolean) => setLoads(loads.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Battery bank size from your loads</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-gray-300"><span className="block mb-1">Bank voltage</span>
          <select className={inp} value={volts} onChange={(e) => setVolts(Number(e.target.value) as 12 | 24)}><option value={12}>12 V</option><option value={24}>24 V</option></select></label>
        <Num label="Days between full charges" value={days} set={setDays} />
        <label className="text-sm text-gray-300"><span className="block mb-1">Battery type</span>
          <select className={inp} value={chem} onChange={(e) => setChem(e.target.value as 'lead' | 'lithium')}><option value="lead">Lead-acid (use 50 %)</option><option value="lithium">Lithium LiFePO4 (use 80 %)</option></select></label>
      </div>
      <table className="mt-3 w-full text-sm text-gray-300">
        <thead><tr className="text-left text-gray-400"><th className="py-1">Load</th><th>Watts</th><th>Hours a day</th><th>230 V AC</th><th /></tr></thead>
        <tbody>
          {loads.map((l, i) => (
            <tr key={i}>
              <td className="pr-2 py-1"><input className={inp} value={l.name} onChange={(e) => set(i, 'name', e.target.value)} aria-label="Load name" /></td>
              <td className="pr-2"><input className={inp} type="number" value={Number.isFinite(l.watts) ? l.watts : ''} onChange={(e) => set(i, 'watts', e.target.value === '' ? NaN : Number(e.target.value))} aria-label="Watts" /></td>
              <td className="pr-2"><input className={inp} type="number" value={Number.isFinite(l.hoursPerDay) ? l.hoursPerDay : ''} step={0.5} onChange={(e) => set(i, 'hoursPerDay', e.target.value === '' ? NaN : Number(e.target.value))} aria-label="Hours a day" /></td>
              <td className="text-center"><input type="checkbox" checked={!!l.ac} onChange={(e) => set(i, 'ac', e.target.checked)} aria-label="Runs on 230 V through the inverter" /></td>
              <td><button type="button" className="text-xs text-red-300 underline" onClick={() => setLoads(loads.filter((_, j) => j !== i))}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="mt-2 text-sm text-amber-300 underline" onClick={() => setLoads([...loads, { name: 'New load', watts: 10, hoursPerDay: 1 }])}>Add a load</button>
      <div className={out}>
        Daily use: <b>{f1(wh, 0)} Wh</b> = <b>{f1(ah)} Ah</b> at {volts} V (230 V loads include 90 % inverter efficiency).<br />
        Bank needed: <b>{f1(need, 0)} Ah</b> at {volts} V. Putting back {f1(days, 0)} day{days === 1 ? '' : 's'} of use with a 40 A charger takes about {f1(rechargeHours(ah * days, 40, chem), 1)} h{chem === 'lead' ? ', plus the slow absorption finish' : ''}.
      </div>
    </div>
  );
}

function BankBuilder() {
  const [v, setV] = useState(12);
  const [ah, setAh] = useState(100);
  const [ser, setSer] = useState(1);
  const [str, setStr] = useState(2);
  const r = bankArrangement(v, ah, Math.max(1, Math.round(ser)), Math.max(1, Math.round(str)));
  const S = Math.min(Math.max(1, Math.round(ser)), 6), P = Math.min(Math.max(1, Math.round(str)), 4);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Battery arrangement simulator</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <Num label="Each battery: volts" value={v} set={setV} />
        <Num label="Each battery: Ah" value={ah} set={setAh} />
        <Num label="In series (per string)" value={ser} set={setSer} min={1} />
        <Num label="Strings in parallel" value={str} set={setStr} min={1} />
      </div>
      <svg viewBox={`0 0 ${40 + S * 70} ${30 + P * 50}`} className="mt-3 w-full max-w-xl h-auto rounded bg-[#0b1220]" role="img" aria-label={`${r.count} batteries: ${Math.round(ser)} in series, ${Math.round(str)} strings in parallel`}>
        {Array.from({ length: P }).map((_, p) => (
          <g key={p}>
            {Array.from({ length: S }).map((__, s) => (
              <g key={s}>
                <rect x={20 + s * 70} y={15 + p * 50} width={55} height={30} rx={4} fill="#111827" stroke="#64748b" />
                <text x={47 + s * 70} y={35 + p * 50} textAnchor="middle" fontSize={11} fill="#e5e7eb">{v} V</text>
                {s < S - 1 && <line x1={75 + s * 70} y1={30 + p * 50} x2={90 + s * 70} y2={30 + p * 50} stroke="#94a3b8" strokeWidth={2} />}
              </g>
            ))}
            <line x1={12} y1={30 + p * 50} x2={20} y2={30 + p * 50} stroke="#ef4444" strokeWidth={2} />
            <line x1={75 + (S - 1) * 70} y1={30 + p * 50} x2={83 + (S - 1) * 70} y2={30 + p * 50} stroke="#94a3b8" strokeWidth={2} />
          </g>
        ))}
        <line x1={12} y1={30} x2={12} y2={30 + (P - 1) * 50} stroke="#ef4444" strokeWidth={2} />
        <line x1={83 + (S - 1) * 70} y1={30} x2={83 + (S - 1) * 70} y2={30 + (P - 1) * 50} stroke="#94a3b8" strokeWidth={2} />
      </svg>
      <div className={out}>{r.count} batteries: <b>{f1(r.volts)} V</b>, <b>{f1(r.ah, 0)} Ah</b>, <b>{f1(r.wh / 1000, 2)} kWh</b>. Use identical batteries of the same age; a mixed bank wears out at the rate of its weakest battery.{(S !== Math.round(ser) || P !== Math.round(str)) && ' The drawing shows up to 6 in series and 4 strings; the figures use your numbers.'}</div>
    </div>
  );
}

function CableTool() {
  const [a, setA] = useState(20); const [l, setL] = useState(5); const [v, setV] = useState(12); const [d, setD] = useState(3);
  const r = cableMm2(a, l, v, d / 100);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">DC cable size for voltage drop</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <Num label="Current (A)" value={a} set={setA} />
        <Num label="One-way length (m)" value={l} set={setL} step={0.5} />
        <Num label="System voltage (V)" value={v} set={setV} />
        <Num label="Allowed drop (%)" value={d} set={setD} step={0.5} />
      </div>
      <div className={out}>
        Minimum cross-section: <b>{f1(r.exact, 2)} mm²</b>. {r.size ? <>Use <b>{r.size} mm²</b> (drop {f1(r.dropV, 2)} V).</> : 'Over 120 mm²: shorten the run, raise the voltage or run two cables.'}<br />
        3 % for navigation lights, bilge pumps and electronics; up to 10 % for lighting and less important loads. Also check the cable&apos;s current rating where it is bundled or hot, and fuse it to protect the cable.
      </div>
    </div>
  );
}

function SolarInverter() {
  const [wh, setWh] = useState(1280); const [sun, setSun] = useState(5);
  const [w, setW] = useState(1500); const [v, setV] = useState(12);
  const inv = inverterSize(w, v);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Solar array and inverter</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <Num label="Daily use (Wh)" value={wh} set={setWh} step={10} />
        <Num label="Full-sun hours a day" value={sun} set={setSun} step={0.5} />
        <Num label="Largest AC load at once (W)" value={w} set={setW} step={50} />
        <Num label="Bank voltage (V)" value={v} set={setV} />
      </div>
      <div className={out}>
        Solar: about <b>{f1(solarWp(wh, sun), 0)} W</b> of panels (planning factor 0.75 for heat, flat mounting and rig shadow).<br />
        Inverter: at least <b>{f1(inv.ratingW, 0)} W</b> continuous, pure sine. It draws about <b>{f1(inv.dcAmps, 0)} A</b> from the bank at that load: size and fuse the DC cable for it.
      </div>
    </div>
  );
}

function PropHull() {
  const [p, setP] = useState(21); const [rpm, setRpm] = useState(5000); const [g, setG] = useState(2); const [kn, setKn] = useState(35);
  const [lwl, setLwl] = useState(10);
  const s = propSlip(p, rpm, g, kn);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Propeller slip and hull speed</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-5">
        <Num label="Prop pitch (in)" value={p} set={setP} />
        <Num label="Engine rpm" value={rpm} set={setRpm} step={100} />
        <Num label="Gear ratio (x:1)" value={g} set={setG} step={0.01} />
        <Num label="Measured speed (kn)" value={kn} set={setKn} step={0.5} />
        <Num label="Waterline length (m)" value={lwl} set={setLwl} step={0.1} />
      </div>
      <div className={out}>
        Theoretical speed with no slip: <b>{f1(s.theoreticalKn)} kn</b>; slip <b>{f1(s.slip * 100, 0)} %</b>.{s.slip < 0 && ' The measured speed is above the theoretical: check the pitch, rpm, gear ratio and speed reading.'}<br />
        Displacement hull speed: <b>{f1(hullSpeedKn(lwl))} kn</b> (1.34 × √ waterline in feet). Planing hulls go beyond it.
      </div>
    </div>
  );
}

function FuelRange() {
  const [tank, setTank] = useState(400); const [kw, setKw] = useState(100); const [fuel, setFuel] = useState<'diesel' | 'petrol'>('diesel'); const [kn, setKn] = useState(8);
  const lph = fuelLph(kw, fuel);
  const r = rangeNm(tank, lph, kn);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Fuel burn and range (rule of thirds)</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <Num label="Tank (litres)" value={tank} set={setTank} step={10} />
        <Num label="Engine output used (kW)" value={kw} set={setKw} />
        <label className="text-sm text-gray-300"><span className="block mb-1">Fuel</span>
          <select className={inp} value={fuel} onChange={(e) => setFuel(e.target.value as 'diesel' | 'petrol')}><option value="diesel">Diesel</option><option value="petrol">Petrol</option></select></label>
        <Num label="Speed (kn)" value={kn} set={setKn} step={0.5} />
      </div>
      <div className={out}>
        Burn about <b>{f1(lph)} L/h</b> (rough guide: diesel 0.25, petrol 0.41 litres per kWh produced; your boat&apos;s own log is better).<br />
        Using two-thirds of the tank: <b>{f1(r.hours)} h</b>, <b>{f1(r.nm, 0)} nm</b> of running, so about <b>{f1(r.radiusNm, 0)} nm</b> out and back.
      </div>
    </div>
  );
}

function SocHin() {
  const [v, setV] = useState(12.4); const [bv, setBv] = useState<12 | 24>(12);
  const [hin, setHin] = useState('ABC45678C424');
  const h = useMemo(() => readHin(hin), [hin]);
  return (
    <div className={card}>
      <h3 className="font-semibold text-white">Battery charge from voltage, and the hull number reader</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Num label="Rested battery voltage (V)" value={v} set={setV} step={0.05} />
        <label className="text-sm text-gray-300"><span className="block mb-1">Bank</span>
          <select className={inp} value={bv} onChange={(e) => setBv(Number(e.target.value) as 12 | 24)}><option value={12}>12 V lead-acid</option><option value={24}>24 V lead-acid</option></select></label>
        <label className="text-sm text-gray-300"><span className="block mb-1">Hull identification number (HIN)</span>
          <input className={inp} value={hin} onChange={(e) => setHin(e.target.value)} spellCheck={false} /></label>
      </div>
      <div className={out}>
        Lead-acid state of charge: about <b>{f1(leadSoc(v, bv), 0)} %</b> (rested a few hours, no load or charge). Lithium batteries cannot be read this way: use the battery monitor.<br />
        {h.valid
          ? <>HIN: maker code <b>{h.maker}</b>, serial <b>{h.serial}</b>, built <b>{h.month} {h.yearBuilt}</b>, model year <b>{h.modelYear}</b>{h.country ? <>, country code <b>{h.country}</b></> : null}.</>
          : <>HIN not read.</>}
        {h.notes.map((n) => <span key={n} className="block text-amber-200">{n}</span>)}
      </div>
    </div>
  );
}

export default function MarineTools() {
  return (
    <div className="grid gap-4">
      <BankSizer />
      <BankBuilder />
      <div className="grid gap-4 lg:grid-cols-2"><CableTool /><SolarInverter /></div>
      <div className="grid gap-4 lg:grid-cols-2"><PropHull /><FuelRange /></div>
      <SocHin />
    </div>
  );
}
