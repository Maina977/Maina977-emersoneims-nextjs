import Link from 'next/link';
import type { InstrumentGuide, SourceId } from '@/lib/measurements/types';
import { SOURCE_BY_ID } from '@/lib/measurements/sources';
import { SYSTEM_LABEL, SYSTEM_ORDER, MEASUREMENTS_PATH, INSTRUMENTS } from '@/lib/measurements';
import { uncertaintyFor, sig } from '@/lib/measurements/calc';
import { MeasurementIllustration } from './illustrations';

/** Every source a page cites: readings first, then body text. */
export function sourcesForInstrument(g: InstrumentGuide): SourceId[] {
  const ids = [...g.readings.flatMap((r) => r.sourceIds), ...g.citedIn];
  return [...new Set(ids)].filter((id) => SOURCE_BY_ID[id]);
}

function H2({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-2xl font-bold text-white mt-14 mb-4 scroll-mt-24">
      {children}
    </h2>
  );
}

const BASIS_LABEL: Record<string, string> = {
  standard: 'Standard',
  regulator: 'Regulator',
  manufacturer: 'Manufacturer',
  nameplate: 'Nameplate / design',
  physics: 'Physics',
  'rule-of-thumb': 'Rule of thumb',
};

export function UncertaintyBlock({ g }: { g: InstrumentGuide }) {
  const ex = g.meter.uncertainty;
  if (!ex) {
    return <p className="text-slate-300 leading-relaxed">{g.meter.noUncertaintyReason}</p>;
  }
  const r = uncertaintyFor(ex.reading, ex.spec);
  const d = ex.decimals;
  const specText =
    ex.spec.form === 'pct+digits'
      ? `±(${ex.spec.pctOfReading} % of reading + ${ex.spec.digits} digits), resolution ${ex.spec.resolution} ${ex.unit}`
      : `±(${ex.spec.pctOfReading} % of reading or ${ex.spec.absolute} ${ex.unit}, whichever is greater)`;
  const aText =
    ex.spec.form === 'pct+digits'
      ? `a = ${ex.reading.toFixed(d)} × ${ex.spec.pctOfReading} % + ${ex.spec.digits} × ${ex.spec.resolution} = ${sig(r.a, 3)} ${ex.unit}`
      : `a = greater of ${ex.reading.toFixed(d)} × ${ex.spec.pctOfReading} % and ${ex.spec.absolute} = ${sig(r.a, 3)} ${ex.unit}`;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900/50 p-5">
      <p className="text-slate-300 mb-3">
        {`Worked example: ${ex.quantity}. Displayed reading ${ex.reading.toFixed(d)} ${ex.unit}. Example specification (read yours from the instrument manual): ${specText}.`}
      </p>
      <ol className="list-decimal pl-6 space-y-1 text-slate-300 font-mono text-sm">
        <li>{`Limit: ${aText}`}</li>
        <li>{`Standard uncertainty (GUM 4.3.7, rectangular): u = a / √3 = ${sig(r.u, 3)} ${ex.unit}`}</li>
        <li>{`Expanded uncertainty (GUM 6.3.3, k = 2, about 95 %): U = 2u = ${r.U.toFixed(d)} ${ex.unit}`}</li>
        <li>{`Result: ${ex.reading.toFixed(d)} ± ${r.U.toFixed(d)} ${ex.unit}, i.e. ${r.low.toFixed(d)} to ${r.high.toFixed(d)} ${ex.unit}`}</li>
      </ol>
      <p className="text-slate-300 mt-3">{ex.conclusion}</p>
    </div>
  );
}

export function SourceList({ ids }: { ids: SourceId[] }) {
  return (
    <ol className="space-y-3 text-sm">
      {ids.map((id) => {
        const s = SOURCE_BY_ID[id];
        return (
          <li key={id} id={`src-${id}`} className="text-slate-300">
            <a href={s.url} rel="noopener noreferrer" target="_blank" className="text-cyan-300 hover:underline">
              {s.cite}
            </a>
            <span className="text-slate-400">{` — ${s.title}.`}</span>
            {s.note ? <span className="block text-slate-500">{s.note}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

export default function InstrumentView({ g }: { g: InstrumentGuide }) {
  const systems = SYSTEM_ORDER.filter((s) => g.procedures.some((p) => p.system === s));
  const sourceIds = sourcesForInstrument(g);
  const others = INSTRUMENTS.filter((i) => i.slug !== g.slug);
  return (
    <div className="min-h-screen bg-slate-950">
      <section className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-400 mb-4">
            <Link href="/repair-centre" className="hover:text-cyan-300">Repair Centre</Link>
            <span>{' / '}</span>
            <Link href={MEASUREMENTS_PATH} className="hover:text-cyan-300">Measurements</Link>
          </nav>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-400 font-semibold mb-3">Measurement reference</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">{g.name}</h1>
          <p className="mt-5 text-lg text-slate-300 max-w-3xl leading-relaxed">{g.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {g.systems.map((s) => (
              <li key={s} className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">{SYSTEM_LABEL[s]}</li>
            ))}
          </ul>
        </div>
      </section>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <nav aria-label="On this page" className="mt-8 rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm">
          <ol className="flex flex-wrap gap-x-5 gap-y-1 text-cyan-300">
            <li><a href="#measures">What it measures</a></li>
            <li><a href="#illustrations">Illustrations</a></li>
            <li><a href="#principles">How it works</a></li>
            <li><a href="#procedures">Procedures</a></li>
            <li><a href="#readings">Correct readings</a></li>
            <li><a href="#meter-check">Is your meter right?</a></li>
            <li><a href="#mistakes">Mistakes and safety</a></li>
            <li><a href="#sources">Sources</a></li>
          </ol>
        </nav>

        <H2 id="measures">What it measures</H2>
        <ul className="list-disc pl-6 space-y-1 text-slate-300">
          {g.measures.map((m) => <li key={m}>{m}</li>)}
        </ul>
        <h3 className="text-lg font-semibold text-white mt-6 mb-2">The instrument itself</h3>
        <ul className="list-disc pl-6 space-y-2 text-slate-300">
          {g.instrumentStandard.map((m) => <li key={m}>{m}</li>)}
        </ul>

        <H2 id="illustrations">Illustrations</H2>
        <div className="grid md:grid-cols-2 gap-5">
          {g.illustrations.map((ill, i) => <MeasurementIllustration key={ill.key} ill={ill} n={i + 1} />)}
        </div>

        <H2 id="principles">How it works, and what decides accuracy</H2>
        {g.principles.map((p) => (
          <section key={p.heading} className="mb-6">
            <h3 className="text-lg font-semibold text-white mb-2">{p.heading}</h3>
            {p.body.map((b) => <p key={b} className="text-slate-300 leading-relaxed mb-2">{b}</p>)}
          </section>
        ))}

        <H2 id="procedures">Step-by-step procedures by system</H2>
        {systems.map((sys) => (
          <section key={sys} className="mb-8">
            <h3 className="text-xl font-semibold text-cyan-300 mb-3">{SYSTEM_LABEL[sys]}</h3>
            {g.procedures.filter((p) => p.system === sys).map((p) => (
              <div key={p.title} className="rounded-xl border border-slate-700 bg-slate-900/50 p-5 mb-4">
                <h4 className="text-lg font-bold text-white mb-2">{p.title}</h4>
                <p className="text-sm text-amber-200 mb-3">{`Set-up: ${p.setup}`}</p>
                <ol className="list-decimal pl-6 space-y-1.5 text-slate-300">
                  {p.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                {p.record ? <p className="text-sm text-slate-400 mt-3">{`Record: ${p.record}`}</p> : null}
              </div>
            ))}
          </section>
        ))}

        <H2 id="readings">What a correct reading looks like</H2>
        <p className="text-slate-400 text-sm mb-4">
          Every value names its source. Where the value belongs to the equipment maker, the table says so: read it from the nameplate or data sheet of the unit in front of you.
        </p>
        <div className="overflow-x-auto rounded-xl border border-slate-700">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th scope="col" className="p-3">System</th>
                <th scope="col" className="p-3">Quantity</th>
                <th scope="col" className="p-3">Expected</th>
                <th scope="col" className="p-3">Tolerance / limit</th>
                <th scope="col" className="p-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {g.readings.map((r) => (
                <tr key={`${r.system}-${r.quantity}`} className="border-t border-slate-800 align-top">
                  <td className="p-3 text-slate-400">{SYSTEM_LABEL[r.system]}</td>
                  <td className="p-3 text-slate-200">{r.quantity}</td>
                  <td className="p-3 text-emerald-300">{r.expected}</td>
                  <td className="p-3 text-slate-300">{r.tolerance}</td>
                  <td className="p-3 text-slate-400">
                    {r.source}
                    <span className="block text-xs text-slate-500">{BASIS_LABEL[r.basis]}</span>
                    {r.sourceIds.map((id) => (
                      <a key={id} href={`#src-${id}`} className="block text-xs text-cyan-400 hover:underline">{SOURCE_BY_ID[id]?.cite}</a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H2 id="meter-check">Is your meter reading correctly?</H2>
        <h3 className="text-lg font-semibold text-white mb-2">Checks before you trust it</h3>
        <ul className="list-disc pl-6 space-y-1.5 text-slate-300 mb-6">
          {g.meter.checks.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <h3 className="text-lg font-semibold text-white mb-2">Common error sources</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-700 mb-6">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th scope="col" className="p-3">Cause</th>
                <th scope="col" className="p-3">Effect</th>
                <th scope="col" className="p-3">Control</th>
              </tr>
            </thead>
            <tbody>
              {g.meter.errors.map((e) => (
                <tr key={e.cause} className="border-t border-slate-800 align-top">
                  <td className="p-3 text-slate-200">{e.cause}</td>
                  <td className="p-3 text-slate-300">{e.effect}</td>
                  <td className="p-3 text-slate-300">{e.control}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">From accuracy specification to uncertainty</h3>
        <UncertaintyBlock g={g} />

        <H2 id="mistakes">Common mistakes</H2>
        <ul className="list-disc pl-6 space-y-1.5 text-slate-300">
          {g.mistakes.map((m) => <li key={m}>{m}</li>)}
        </ul>
        <h3 className="text-lg font-semibold text-red-300 mt-6 mb-2">Safety warnings for this instrument</h3>
        <ul className="list-disc pl-6 space-y-1.5 text-red-200">
          {g.safety.map((m) => <li key={m}>{m}</li>)}
        </ul>
        <p className="mt-4 text-sm text-slate-400">
          Work on or near live conductors is for competent persons only. In Kenya, electrical installation work is licensed by EPRA. See the safety section of the{' '}
          <Link href={MEASUREMENTS_PATH} className="text-cyan-300 hover:underline">measurement reference index</Link>.
        </p>

        <H2 id="related">Related repair guides</H2>
        <ul className="grid sm:grid-cols-2 gap-3">
          {g.related.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="block rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-slate-200 hover:border-cyan-500/60">{r.label}</Link>
            </li>
          ))}
        </ul>
        <h3 className="text-lg font-semibold text-white mt-8 mb-2">Other instruments</h3>
        <ul className="flex flex-wrap gap-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`${MEASUREMENTS_PATH}/${o.slug}`} className="text-sm px-3 py-1 rounded-full border border-slate-700 text-slate-300 hover:border-cyan-500">{o.short}</Link>
            </li>
          ))}
        </ul>

        <H2 id="sources">Sources</H2>
        <p className="text-slate-400 text-sm mb-4">Researched December 2026. Where we could not read a standard’s own text, the note says so and names what we read instead.</p>
        <SourceList ids={sourceIds} />
        <p className="mt-8">
          <Link href={MEASUREMENTS_PATH} className="text-cyan-300 hover:underline">← Back to the measurement reference index</Link>
        </p>
      </article>
    </div>
  );
}
