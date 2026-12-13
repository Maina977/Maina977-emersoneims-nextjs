/**
 * Per-machine electrical drawings (2026-12-14): for every machine type on this Oracle, the electrical
 * schematic and the harness and sensor location drawing as PNG (shown) and vector SVG (for zoom and print),
 * plus links to that machine's general arrangement and section drawings. Server-rendered, lazy images.
 */
import { drawingById } from '@/lib/workshop-manual/drawings';
import { machineDrawingsFor, type MachineSheet } from '@/lib/workshop-manual/machineDrawings';
import type { Family } from '@/lib/workshop-manual/types';

function Sheet({ s, kind }: { s: MachineSheet; kind: string }) {
  return (
    <figure data-machine-sheet={s.no} className="flex flex-col rounded-lg border border-white/10 bg-white p-2">
      <a href={s.png} target="_blank" rel="noopener" title={`Open the ${kind} full size`} className="block">
        <img src={s.png} alt={s.alt} loading="lazy" decoding="async" className="h-auto w-full" />
      </a>
      <figcaption className="mt-2 text-sm text-slate-800">
        <span className="font-semibold">{kind}</span> <span className="text-slate-500">({s.no})</span>
        <span className="mt-0.5 block text-xs text-slate-600">{s.alt}.</span>
        <span className="mt-1 flex flex-wrap gap-3 text-xs font-semibold">
          <a href={s.png} target="_blank" rel="noopener" className="text-blue-700 underline">Open PNG full size</a>
          <a href={s.svg} target="_blank" rel="noopener" className="text-blue-700 underline">Vector SVG (zoom and print)</a>
        </span>
      </figcaption>
    </figure>
  );
}

export default function MachineDrawings({ family }: { family: Family }) {
  const list = machineDrawingsFor(family);
  if (!list.length) return null;
  return (
    <div className="space-y-3" data-machine-drawings={family}>
      {list.map((m, i) => (
        <details key={m.id} data-machine={m.id} open={i === 0} className="rounded-lg border border-white/10 bg-slate-900/60 p-3">
          <summary className="cursor-pointer text-base font-semibold text-white">
            {m.title} <span className="text-sm font-normal text-gray-400">({m.volts}): electrical schematic, harness and sensor locations</span>
          </summary>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <Sheet s={m.schematic} kind="Electrical schematic" />
            <Sheet s={m.harness} kind="Harness and sensor locations" />
          </div>
          {m.related.length > 0 && (
            <p className="mt-2 text-sm text-gray-300">
              Also for this machine:{' '}
              {m.related.map((id, k) => {
                const d = drawingById(id);
                return (
                  <span key={id}>
                    {k > 0 && ', '}
                    <a href={d.src} target="_blank" rel="noopener" className="text-amber-300 underline">{d.title}</a> ({d.no})
                  </span>
                );
              })}
            </p>
          )}
        </details>
      ))}
    </div>
  );
}
