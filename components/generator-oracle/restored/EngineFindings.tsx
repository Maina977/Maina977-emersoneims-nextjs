'use client';

/**
 * Engine health findings from live J1939 readings (Generator Oracle Phase B, 2026-12-08): governor error and
 * speed stability, speed sensor (MPU) and sensor faults. Measured facts and standard definitions only
 * (lib/generator-oracle/live/analysis.ts); the limits come from the maker or the ISO 8528-5 class required.
 */
import { steadyBand, governorError } from '@/lib/generator-oracle/live/analysis';

export default function EngineFindings({ rated, setRated, speeds, actual, desired, mpu, sensors }: {
  rated: number; setRated: (n: number) => void; speeds: number[]; actual: number | null; desired: number | null; mpu: string[]; sensors: string[];
}) {
  const band = steadyBand(speeds, rated);
  const err = governorError(actual, desired);
  return (
    <div className="rounded-lg border border-sky-700/60 bg-slate-900/60 p-3 text-sm space-y-2" data-testid="engine-findings">
      <p className="font-semibold text-white">Engine health findings</p>
      <div>
        <p className="font-semibold text-sky-200">Governor and speed stability</p>
        <label className="text-xs text-slate-400">Rated speed (nameplate)
          <input type="number" min={100} max={4000} value={rated} onChange={(e) => setRated(Math.max(100, Number(e.target.value) || 1500))} className="ml-2 w-24 rounded bg-slate-950 border border-slate-600 px-2 py-1" /> rpm
        </label>
        <p>Governor error (actual − desired speed): {err == null ? 'needs SPN 190 and SPN 515 from the ECU (not every engine sends the desired speed)' : `${err} rpm`}</p>
        <p>
          Speed band over the last {band?.samples ?? 0} readings (2 s apart):{' '}
          {band ? `${band.min}–${band.max} rpm, ${band.bandPct}% of rated` : 'collecting (needs 5 readings at steady load)'}
        </p>
        <p className="text-xs text-slate-400">
          Read the band at a steady load. ISO 8528-5 defines this steady-state band; the limit depends on the performance class the set
          must meet (G1 to G4) and on the maker&apos;s data. A band that swings up and down at constant load points to governor hunting:
          check the governor and actuator settings and linkages with the engine stopped, and the fuel supply.
        </p>
      </div>
      <div>
        <p className="font-semibold text-sky-200">Speed sensor (MPU)</p>
        {mpu.length ? <ul className="list-disc pl-6">{mpu.map((m) => <li key={m}>{m}</li>)}</ul> : <p>No speed-sensor fault reported.</p>}
      </div>
      <div>
        <p className="font-semibold text-sky-200">Sensors</p>
        {sensors.length ? <ul className="list-disc pl-6">{sensors.map((m) => <li key={m}>{m}</li>)}</ul> : <p>No sensor reports an error.</p>}
      </div>
    </div>
  );
}
