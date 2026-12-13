/**
 * Labelled workshop drawings gallery (2026-12-14): every drawing for this Oracle, server-rendered,
 * each one a link to the full-size drawing so it can be zoomed or printed on its own.
 */
import { drawingsFor } from '@/lib/workshop-manual/drawings';
import type { Family } from '@/lib/workshop-manual/types';

export default function DrawingsGallery({ family }: { family: Family }) {
  const list = drawingsFor(family);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-drawings-gallery={family}>
      {list.map((d) => (
        <figure key={d.id} data-drawing={d.id} className="flex flex-col rounded-lg border border-white/10 bg-white p-2">
          <a href={d.src} target="_blank" rel="noopener" title={`Open ${d.title} full size`} className="block">
            <img src={d.src} alt={d.alt} loading="lazy" decoding="async" className="h-auto w-full" />
          </a>
          <figcaption className="mt-2 text-sm text-slate-800">
            <span className="font-semibold">{d.title}</span>{' '}
            <span className="text-slate-500">({d.no})</span>
            <span className="mt-0.5 block text-xs text-slate-600">{d.alt}.</span>
            <a href={d.src} target="_blank" rel="noopener" className="mt-1 inline-block text-xs font-semibold text-blue-700 underline">
              Open full size
            </a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
