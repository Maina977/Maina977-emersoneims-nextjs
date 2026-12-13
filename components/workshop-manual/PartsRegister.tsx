'use client';

/**
 * Parts register and request (2026-12-14): the parts we supply and fit, by system, with what to send
 * so the parts desk can find the exact part; tick the parts, add the plate details, send on WhatsApp.
 * Nothing is posted to a server. General reference values are shown separately and labelled.
 */
import { useState } from 'react';
import type { Family } from '@/lib/workshop-manual/types';
import { PART_GROUPS, partsRequestMessage, generalReference, type RequestDetails } from '@/lib/workshop-manual/partsRegister';
import { PARTS_DESK_WHATSAPP } from '@/lib/plant-oracle/machineSpecs';

const inp = 'w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-sm text-white';

export default function PartsRegister({ family }: { family: Family }) {
  const groups = PART_GROUPS[family];
  const [picked, setPicked] = useState<string[]>([]);
  const [d, setD] = useState<RequestDetails>({});
  const toggle = (n: string) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const href = `https://wa.me/${PARTS_DESK_WHATSAPP}?text=${encodeURIComponent(partsRequestMessage(family, picked, d))}`;
  const field = (k: keyof RequestDetails, label: string) => (
    <label className="text-xs text-gray-400">{label}
      <input className={inp} value={d[k] ?? ''} onChange={(e) => setD({ ...d, [k]: e.target.value })} aria-label={label} />
    </label>
  );
  return (
    <div className="space-y-4" data-parts-register={family}>
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map((g) => (
          <details key={g.id} className="rounded-lg border border-white/10 bg-black/20 p-3" data-part-group={g.id}>
            <summary className="cursor-pointer font-semibold text-white">{g.title} ({g.items.length})</summary>
            <ul className="mt-2 space-y-2">
              {g.items.map((it) => (
                <li key={it.name} className="text-sm">
                  <label className="flex gap-2 text-gray-200">
                    <input type="checkbox" checked={picked.includes(it.name)} onChange={() => toggle(it.name)} />
                    <span>{it.name}<span className="block text-xs text-gray-500">Send: {it.send}</span></span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/5 p-4">
        <p className="text-sm text-gray-300 mb-3">Tick the parts, fill in what you can from the plates, and send. The parts desk confirms the part number, price, availability and lead time from the maker&apos;s parts list for your machine.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {field('make', 'Make')}{field('model', 'Model')}{field('serial', 'Serial number or PIN')}
          {field('engine', 'Engine plate (make, model, serial)')}{field('hours', 'Hours')}{field('note', 'Notes')}
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded bg-emerald-500 px-4 py-2 font-semibold text-slate-950" data-parts-request>
          Request {picked.length ? `${picked.length} part${picked.length > 1 ? 's' : ''}` : 'parts'} on WhatsApp
        </a>
      </div>
      <details className="rounded-lg border border-white/10 bg-black/20 p-3" data-general-reference>
        <summary className="cursor-pointer font-semibold text-white">General reference values (not a substitute for the maker&apos;s figure)</summary>
        <table className="mt-2 w-full text-sm text-gray-300">
          <tbody>{generalReference().map((r) => <tr key={r.what} className="border-t border-white/10"><td className="py-1 pr-3">{r.what}</td><td className="py-1">{r.value}</td></tr>)}</tbody>
        </table>
        <p className="mt-2 text-xs text-gray-500">General values that hold across makes. For clearances, torques, pressures, flows and intervals always use the maker&apos;s figure for the machine.</p>
      </details>
    </div>
  );
}
