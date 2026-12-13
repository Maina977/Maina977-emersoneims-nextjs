'use client';

// Client component (2026-12-14): still rendered into the page HTML on the server, but its content is no longer
// sent a second time in the page's React data, which took the plant page past 1 MB.
/**
 * Most-asked machine problems (2026-12-12): server-rendered so the answers are in
 * the page HTML. Each answer carries its drawings inline (lazy images) so the
 * technician sees the part while reading the steps.
 */
import { COMMON_PROBLEMS, PROBLEM_AREAS } from '@/lib/plant-oracle/commonProblems';
import { DRAWINGS, drawingSrc } from '@/lib/plant-oracle/drawings';
import { TREES } from '@/lib/plant-oracle/diagnostics';

export default function CommonProblems() {
  return (
    <section aria-labelledby="common-problems-heading" className="text-gray-300">
      <h2 id="common-problems-heading" className="text-2xl md:text-3xl font-bold text-white mb-3">The most-asked machine problems, solved step by step</h2>
      <p className="max-w-3xl mb-4">
        The questions technicians and owners ask most, about excavators, loaders, backhoes, dozers and their engines. Each answer explains why
        it happens, how to find the cause with a multimeter, gauges and your eyes, the mistakes that waste time and parts, and the drawing of
        the part. Pressures, limits and times differ by machine: where a number matters, the answer points to the machine&apos;s manual.
      </p>
      <nav aria-label="Problems by area" className="mb-6 grid gap-x-6 gap-y-1 text-sm md:grid-cols-2">
        {PROBLEM_AREAS.map((a) => (
          <div key={a}>
            <span className="font-semibold text-amber-300">{a}:</span>{' '}
            {COMMON_PROBLEMS.filter((p) => p.area === a).map((p, i, arr) => (
              <span key={p.id}><a href={`#problem-${p.id}`} className="underline">{p.q.replace(/\?$/, '')}</a>{i < arr.length - 1 ? '; ' : ''}</span>
            ))}
          </div>
        ))}
      </nav>
      {PROBLEM_AREAS.map((a) => (
        <div key={a} className="mb-6">
          <h3 className="text-xl font-semibold text-white mb-2">{a}</h3>
          <div className="space-y-2">
            {COMMON_PROBLEMS.filter((p) => p.area === a).map((p) => {
              const tree = p.tree ? TREES.find((t) => t.id === p.tree) : undefined;
              const drawings = p.drawings.map((f) => DRAWINGS.find((d) => d.file === f)).filter((d): d is (typeof DRAWINGS)[number] => !!d);
              return (
                <details key={p.id} id={`problem-${p.id}`} className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <summary className="cursor-pointer font-semibold text-white">{p.q}</summary>
                  <div className="mt-3 space-y-3 text-sm">
                    <p><span className="text-gray-400">Most common on:</span> {p.machines}</p>
                    <p><span className="font-semibold text-amber-200">Why it happens.</span> {p.why}</p>
                    <div>
                      <p className="font-semibold text-amber-200">Find the cause, in this order</p>
                      <ol className="list-decimal pl-5 space-y-1">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                    </div>
                    <div>
                      <p className="font-semibold text-red-300">Mistakes that waste time and parts</p>
                      <ul className="list-disc pl-5 space-y-1">{p.mistakes.map((s) => <li key={s}>{s}</li>)}</ul>
                    </div>
                    {tree && <p>Guided procedure in the <a href="#diagnostic-console" className="underline text-amber-300">diagnostic console</a>: &ldquo;{tree.title}&rdquo;.</p>}
                    {drawings.length > 0 && (
                      <div className="grid gap-3 md:grid-cols-2">
                        {drawings.map((d) => (
                          <figure key={d.file}>
                            <img src={drawingSrc(d)} alt={d.alt} width={d.width} height={d.height} loading="lazy" decoding="async" className="w-full h-auto rounded" />
                            <figcaption className="mt-1 text-xs text-gray-400">{d.title}</figcaption>
                          </figure>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
