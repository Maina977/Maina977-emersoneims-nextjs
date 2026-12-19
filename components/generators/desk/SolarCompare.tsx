'use client';

/** Generator against solar for the customer's own outage (owner brief 2026-12-19). Two inputs, both already filled. */
import { useId, useState } from 'react';
import { comparePower, kes } from '@/lib/generators/desk/choices';
import { DIESEL_PRICE_SOURCE } from '@/lib/calculators/generatorSizing';

const n0 = (v: number) => Math.round(v).toLocaleString('en-GB');
const big = (v: number) => (v >= 1e6 ? `KES ${(v / 1e6).toFixed(1)} million` : kes(Math.round(v / 1000) * 1000));
const PICK = { generator: 'A generator fits best', solar: 'Solar with a battery fits best', both: 'Solar and a generator together fit best' } as const;

export default function SolarCompare() {
  const id = useId();
  const [kw, setKw] = useState('20');
  const [h, setH] = useState('4');
  const r = comparePower(Number(kw), Number(h));
  const field = 'w-full rounded-lg border border-white/20 bg-black/60 px-3 py-2.5 text-xl font-bold text-white';
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 md:p-7">
      <h4 className="text-xl font-bold text-white">Compare them for your building</h4>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><label htmlFor={`${id}-k`} className="mb-1 block text-sm text-white/80">Load to keep running (kW)</label><input id={`${id}-k`} type="number" inputMode="decimal" min={1} max={2000} value={kw} onChange={(e) => setKw(e.target.value)} className={field} /></div>
        <div><label htmlFor={`${id}-h`} className="mb-1 block text-sm text-white/80">Hours without KPLC each day</label><input id={`${id}-h`} type="number" inputMode="decimal" min={0.5} max={24} step={0.5} value={h} onChange={(e) => setH(e.target.value)} className={field} /></div>
      </div>
      <div aria-live="polite">
        {!r && <p role="alert" className="mt-4 text-red-200">Enter a load from 1 to 2,000 kW and 0.5 to 24 hours.</p>}
        {r && (
          <>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                <p className="font-bold text-amber-300">Generator: {r.kva.toLocaleString('en-GB')} kVA</p>
                <p className="mt-2 text-2xl font-bold text-white">{r.generatorKes ? big(r.generatorKes) : 'Request current price'}</p>
                <p className="text-sm text-white/60">{r.generatorKes ? 'new VOLTKA silent set, ex-warehouse, excluding VAT' : 'for the set'}</p>
                <p className="mt-3 text-white/85">Fuel: {n0(r.fuelLPerYear)} litres a year, about <strong>{big(r.fuelKesPerYear)} a year</strong>.</p>
              </div>
              <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-4">
                <p className="font-bold text-sky-300">Solar: {n0(r.pvKwp)} kWp with a {n0(r.batteryKwh)} kWh battery</p>
                <p className="mt-2 text-2xl font-bold text-white">about {big(r.solarKes)}</p>
                <p className="text-sm text-white/60">typical market cost of panels, battery and inverter</p>
                <p className="mt-3 text-white/85">No fuel. It costs the same as <strong>{r.yearsToRepay.toFixed(1)} years</strong> of the generator’s fuel.</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-emerald-500/10 p-4 text-emerald-100"><strong>{PICK[r.pick]}.</strong> {r.why}</p>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-white/55">Planning figures. Diesel at KES {DIESEL_PRICE_SOURCE.kesPerL} a litre ({DIESEL_PRICE_SOURCE.label}). Solar at late-2026 market prices with 5 sun-hours a day. Servicing, battery replacement and installation differ by site and are in the written quotation.</p>
    </div>
  );
}
