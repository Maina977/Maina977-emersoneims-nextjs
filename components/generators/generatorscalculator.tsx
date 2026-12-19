'use client';

/**
 * Fuel calculator: litres and cost for a load in kW. Rewritten 2026-12-19: it used 0.08 litres per kWh, about a
 * quarter of what diesel sets burn, and offered petrol. It now uses the published fuel figures behind the
 * /generators size table (lib/generators/desk/setData), with the set taken at 75% load.
 */
import React, { useId, useState } from 'react';
import { DIESEL_PRICE_SOURCE } from '@/lib/calculators/generatorSizing';
import { litresPerKwh } from '@/lib/generators/desk/setData';

interface GeneratorCalculatorProps {
  className?: string;
}

export default function GeneratorCalculator({ className = '' }: GeneratorCalculatorProps) {
  const [power, setPower] = useState<number>(100);
  const [hours, setHours] = useState<number>(8);
  const [price, setPrice] = useState<number>(DIESEL_PRICE_SOURCE.kesPerL);
  // Labels are tied to their controls so screen readers announce them (audit 2026-12-05).
  const uid = useId();
  const ok = power > 0 && power <= 2400 && hours > 0 && hours <= 24 && price > 0;
  const kva = Math.min(3000, Math.max(10, power / 0.8 / 0.75));
  const litres = ok ? power * hours * litresPerKwh(kva)[1] : 0;
  const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500';
  const label = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <div className={`bg-white p-6 rounded-lg shadow-lg ${className}`}>
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Generator Fuel Calculator</h3>
      <div className="space-y-4">
        <div>
          <label htmlFor={`${uid}-power`} className={label}>Average load (kW)</label>
          <input id={`${uid}-power`} type="number" min={1} max={2400} value={power} onChange={(e) => setPower(Number(e.target.value))} className={input} />
        </div>
        <div>
          <label htmlFor={`${uid}-hours`} className={label}>Hours run per day</label>
          <input id={`${uid}-hours`} type="number" min={0.5} max={24} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} className={input} />
        </div>
        <div>
          <label htmlFor={`${uid}-fuel`} className={label}>Diesel price (KES per litre)</label>
          <input id={`${uid}-fuel`} type="number" min={1} step={0.01} value={price} onChange={(e) => setPrice(Number(e.target.value))} className={input} />
        </div>
        <div className="bg-gray-50 p-4 rounded-md text-gray-700" aria-live="polite">
          {ok ? (
            <>
              <p>About <span className="font-semibold text-lg text-blue-700">{Math.round(litres).toLocaleString('en-KE')} litres a day</span></p>
              <p>About <span className="font-semibold text-lg text-blue-700">KES {Math.round(litres * price).toLocaleString('en-KE')} a day</span></p>
              <p className="mt-2 text-xs text-gray-600">Typical published figures for a {Math.ceil(kva).toLocaleString('en-KE')} kVA set carrying this load at 75% of its rating. A set that runs lightly burns more for each unit of power. {DIESEL_PRICE_SOURCE.label}.</p>
            </>
          ) : <p>Enter a load up to 2,400 kW and up to 24 hours.</p>}
        </div>
      </div>
    </div>
  );
}
