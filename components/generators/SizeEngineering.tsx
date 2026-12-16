// ═══════════════════════════════════════════════════════════════════════════════
// SizeEngineering — the worked engineering numbers for one generator size, with an original
// size-specific drawing (owner 2026-12-16: thin pages need drawings, worked figures and answers).
// Every number is computed from the rating; nothing is a catalogue claim:
//   kW = kVA × 0.8 (rating power factor, same as kwFromKva on the page)
//   full-load current: three-phase I = S / (√3 × 415 V); single-phase I = S / 240 V
//   altitude: about 1% per 100 m above 300 m (the page's own derating rule) → Nairobi 1,700 m ≈ 14%
//   light load: long running below about 30% of rating leads to wet stacking (unburnt fuel and oil in
//   the exhaust); the 30% figure is the usual manufacturer guidance for diesel sets.
// Server component; the bar animation is CSS and stops under prefers-reduced-motion.
// ═══════════════════════════════════════════════════════════════════════════════

import type { GeneratorSize } from '@/lib/products/generatorSizes';
import { kwFromKva } from '@/lib/products/generatorSizes';

export const NAIROBI_ALT_M = 1700;
export const ALT_DERATE_PER_100M = 0.01;
export const ALT_DERATE_START_M = 300;
export const LIGHT_LOAD_FRACTION = 0.3;

export function sizeNumbers(g: Pick<GeneratorSize, 'kva' | 'phase'>) {
  const kw = kwFromKva(g.kva);
  const amps = g.phase === 'three' ? (g.kva * 1000) / (Math.sqrt(3) * 415) : (g.kva * 1000) / 240;
  const derate = ((NAIROBI_ALT_M - ALT_DERATE_START_M) / 100) * ALT_DERATE_PER_100M; // 0.14
  const nairobiKva = Math.round(g.kva * (1 - derate));
  const nairobiKw = Math.round(nairobiKva * 0.8);
  const minKw = Math.round(kw * LIGHT_LOAD_FRACTION);
  return { kw, amps: Math.round(amps * 10) / 10, derate, nairobiKva, nairobiKw, minKw };
}

const CSS = `
@keyframes sz-grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }
.sz-bar { transform-origin: left center; animation: sz-grow 1.6s ease-out both }
@media (prefers-reduced-motion: reduce) { .sz-bar { animation: none } }
`;

function LoadBand({ g }: { g: GeneratorSize }) {
  const n = sizeNumbers(g);
  const W = 520; // bar width in drawing units = rating kW
  const x = (kw: number) => 60 + (kw / n.kw) * W;
  return (
    <svg viewBox="0 0 640 250" role="img" aria-labelledby={`sz-${g.slug}-t`} className="w-full h-auto">
      <title id={`sz-${g.slug}-t`}>{`Usable load band of a ${g.kva} kVA generator: ${n.kw} kW rating, about ${n.nairobiKw} kW at Nairobi altitude, and a ${n.minKw} kW light-load floor`}</title>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <text x="60" y="28" fill="#e2e8f0" fontSize="14" fontWeight="700">{`${g.kva} kVA set — where the load should sit`}</text>
      {/* full rating */}
      <rect x="60" y="50" width={W} height="34" rx="4" fill="#1f2937" stroke="#475569" />
      <rect x="60" y="50" width={W} height="34" rx="4" fill="#f59e0b" opacity=".25" className="sz-bar" />
      <text x={x(n.kw) - 6} y="72" fill="#fde68a" fontSize="12" textAnchor="end">{`${n.kw} kW rating (sea level, 25 °C)`}</text>
      {/* Nairobi */}
      <rect x="60" y="100" width={x(n.nairobiKw) - 60} height="34" rx="4" fill="#22c55e" opacity=".35" className="sz-bar" />
      <text x={x(n.nairobiKw) - 6} y="122" fill="#bbf7d0" fontSize="12" textAnchor="end">{`≈ ${n.nairobiKw} kW at ${NAIROBI_ALT_M.toLocaleString('en-GB')} m`}</text>
      {/* light-load floor */}
      <rect x="60" y="150" width={x(n.minKw) - 60} height="34" rx="4" fill="#ef4444" opacity=".35" className="sz-bar" />
      <text x={x(n.minKw) + 8} y="172" fill="#fecaca" fontSize="12">{`below ≈ ${n.minKw} kW for long periods: wet stacking`}</text>
      {/* sweet spot */}
      <rect x={x(n.minKw)} y="196" width={x(n.nairobiKw * 0.8) - x(n.minKw)} height="10" rx="3" fill="#38bdf8" />
      <text x="60" y="226" fill="#7dd3fc" fontSize="12">{`Aim: ${n.minKw}–${Math.round(n.nairobiKw * 0.8)} kW running load (up to ≈80% of the Nairobi figure, leaving headroom for motor starts)`}</text>
      <line x1="60" y1="44" x2="60" y2="210" stroke="#94a3b8" />
    </svg>
  );
}

export default function SizeEngineering({ g }: { g: GeneratorSize }) {
  const n = sizeNumbers(g);
  const three = g.phase === 'three';
  const pct = Math.round(n.derate * 100);
  const faq: [string, string][] = [
    [`How many kW is a ${g.kva} kVA generator?`, `${n.kw} kW at the 0.8 power factor generator ratings use (${g.kva} × 0.8). Size against kW, not kVA.`],
    [`What current does a ${g.kva} kVA generator deliver?`, three
      ? `About ${n.amps} A per phase at 415 V three-phase (${g.kva},000 ÷ (√3 × 415)). Breakers, cables and the changeover switch are chosen from this figure.`
      : `About ${n.amps} A at 240 V single-phase (${g.kva},000 ÷ 240). Breakers, cables and the changeover switch are chosen from this figure.`],
    [`How much does a ${g.kva} kVA set lose in Nairobi?`, `About ${pct}% at ${NAIROBI_ALT_M.toLocaleString('en-GB')} m (roughly 1% per 100 m above 300 m), so expect about ${n.nairobiKva} kVA (${n.nairobiKw} kW), and more in a hot generator room.`],
    [`Can I run a ${g.kva} kVA generator on a small load?`, `Not for long. Below about 30% of rating (≈ ${n.minKw} kW) a diesel runs cool, fuel and oil pass unburnt into the exhaust (wet stacking) and the engine glazes. If your load is usually that small, a smaller set or a load bank test during service is the fix.`],
    ['What decides the final size?', 'Your measured kW load, the starting surge of the largest motor (pumps, compressors, lifts), the site altitude and room temperature, and whether the load is single- or three-phase. We confirm these on site before quoting.'],
  ];
  return (
    <section aria-labelledby={`sz-eng-${g.slug}`} className="eims-card mt-8 p-7">
      <h2 id={`sz-eng-${g.slug}`} className="text-lg font-semibold text-white">{`${g.kva} kVA in numbers: what an engineer checks`}</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <caption className="sr-only">{`Worked engineering figures for a ${g.kva} kVA generator`}</caption>
          <thead>
            <tr className="text-left text-white/55 border-b border-white/10">
              <th scope="col" className="py-2 pr-4">Figure</th>
              <th scope="col" className="py-2 pr-4">Value</th>
              <th scope="col" className="py-2">How it is worked out</th>
            </tr>
          </thead>
          <tbody className="text-white/75">
            <tr className="border-b border-white/5"><th scope="row" className="py-2 pr-4 text-left font-normal text-white/90">Real power</th><td className="py-2 pr-4 font-semibold text-amber-300">{n.kw} kW</td><td className="py-2">{`${g.kva} kVA × 0.8 power factor`}</td></tr>
            <tr className="border-b border-white/5"><th scope="row" className="py-2 pr-4 text-left font-normal text-white/90">Full-load current</th><td className="py-2 pr-4 font-semibold text-amber-300">{`${n.amps} A`}</td><td className="py-2">{three ? `${g.kva},000 VA ÷ (√3 × 415 V), per phase` : `${g.kva},000 VA ÷ 240 V`}</td></tr>
            <tr className="border-b border-white/5"><th scope="row" className="py-2 pr-4 text-left font-normal text-white/90">Output in Nairobi</th><td className="py-2 pr-4 font-semibold text-amber-300">{`≈ ${n.nairobiKva} kVA / ${n.nairobiKw} kW`}</td><td className="py-2">{`1% per 100 m above 300 m → ${pct}% at ${NAIROBI_ALT_M.toLocaleString('en-GB')} m (before room heat)`}</td></tr>
            <tr><th scope="row" className="py-2 pr-4 text-left font-normal text-white/90">Light-load floor</th><td className="py-2 pr-4 font-semibold text-amber-300">{`≈ ${n.minKw} kW`}</td><td className="py-2">30% of rating — run below this for long and the engine wet-stacks</td></tr>
          </tbody>
        </table>
      </div>
      <figure className="mt-6 rounded-xl border border-white/10 bg-slate-950/70 p-4">
        <LoadBand g={g} />
        <figcaption className="mt-2 text-xs text-white/55">{`Where the running load of a ${g.kva} kVA set should sit. The amber bar is the nameplate rating, green is what the engine delivers at Nairobi's altitude, red is the light-load zone to avoid. The blue band leaves headroom for motor starting surges.`}</figcaption>
      </figure>
      <div className="mt-6 space-y-3">
        <h3 className="text-base font-semibold text-white">{`Questions about ${g.kva} kVA generators`}</h3>
        {faq.map(([q, a]) => (
          <details key={q} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer text-sm font-medium text-white/90">{q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
