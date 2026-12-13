'use client';

// Client component (2026-12-14): still rendered into the page HTML on the server, but its content is no longer
// sent a second time in the page's React data, which took the plant page past 1 MB.
/**
 * Forklifts, farm tractors and combine harvesters found in Kenya: makes, models,
 * confirmed engines, how codes are read and what to check first. Server-rendered.
 */
import { FLEET_KIND_LABEL, FLEET_KIND_DRAWINGS, FLEET_SERVICE, FLEET_CODES, fleetByKind, type FleetKind } from '@/lib/plant-oracle/kenyaFleet';

const KINDS: FleetKind[] = ['forklift', 'tractor', 'combine'];

export default function FleetMakes() {
  return (
    <section aria-labelledby="fleet-heading">
      <h2 id="fleet-heading" className="text-2xl md:text-3xl font-bold mb-3">Forklifts, tractors and combine harvesters in Kenya</h2>
      <p className="text-gray-300 max-w-3xl mb-6">
        The makes and models working in Kenya, with the engine fitted where we have confirmed it. Engines change with year and
        market, so always read the engine plate before ordering parts. Each kind has a full 3D drawing with every part named.
      </p>
      {KINDS.map((kind) => (
        <details key={kind} id={`fleet-${kind}`} className="mb-4 rounded-lg border border-white/10 p-4" open={kind === 'forklift'}>
          <summary className="cursor-pointer text-xl font-semibold text-white">
            {FLEET_KIND_LABEL[kind]} <span className="text-sm font-normal text-gray-400">({fleetByKind(kind).length} makes)</span>
          </summary>
          <p className="mt-3 text-sm">
            {FLEET_KIND_DRAWINGS[kind].map((d, i) => (
              <span key={d.id}>{i > 0 ? ' · ' : ''}<a href={`/plant-equipment-oracle/3d-drawings#view-${d.id}`} className="text-amber-300 underline">{d.label}</a></span>
            ))}
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {fleetByKind(kind).map((m) => (
              <div key={m.brand} className="rounded border border-white/10 p-3 text-sm text-gray-300">
                <h3 className="font-semibold text-white">{m.brand}</h3>
                <ul className="mt-1 list-disc pl-5">
                  {m.models.map((x) => <li key={x}>{x}</li>)}
                </ul>
                {m.engines.length > 0 && (
                  <dl className="mt-2">
                    {m.engines.map((e) => (
                      <div key={e.model}><dt className="inline font-medium text-white">Engine, {e.model}: </dt><dd className="inline">{e.engine}</dd></div>
                    ))}
                  </dl>
                )}
                <p className="mt-2">{m.note}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-gray-300">
            <div>
              <h3 className="font-semibold text-white mb-1">Check first</h3>
              <ul className="list-disc pl-5">{FLEET_SERVICE[kind].map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-1">Reading fault codes</h3>
              <p>{FLEET_CODES[kind]}</p>
            </div>
          </div>
        </details>
      ))}
    </section>
  );
}
