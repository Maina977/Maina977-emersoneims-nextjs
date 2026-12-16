import type { Metadata } from 'next';
import Link from 'next/link';
import { seoTitle } from '@/lib/seo/pageTitle';
import {
  CABLE_EXAMPLES, CABLE_SIZING_URL, CABLE_SIZING_TITLE, CABLE_SIZING_DESCRIPTION,
} from '@/lib/engineering/cableExamples';
import {
  METHOD_LABEL, SIZES_MM2, PVC_CU_TWO_LOADED, PVC_CU_THREE_LOADED_B1, VOLTAGE_DROP_LIMITS,
  K_COPPER, CABLE_TYPES, RHO1_CU, type Method,
} from '@/lib/engineering/cables';
import { AMBIENT_AIR_PVC, GROUPING_AIR } from '@/lib/solar/cableCorrections';
import CableSheet from '@/components/reference/CableSheet';

export const metadata: Metadata = {
  title: seoTitle(CABLE_SIZING_TITLE),
  description: CABLE_SIZING_DESCRIPTION,
  alternates: { canonical: CABLE_SIZING_URL },
  openGraph: { title: CABLE_SIZING_TITLE, description: CABLE_SIZING_DESCRIPTION, url: CABLE_SIZING_URL, type: 'article' },
};

const METHODS: Method[] = ['A1', 'A2', 'B1', 'B2', 'C', 'E'];

function H2({ id, children }: { id: string; children: string }) {
  return <h2 id={id} className="text-2xl font-bold text-white mt-14 mb-4 scroll-mt-24">{children}</h2>;
}

const th = 'px-3 py-2 text-left text-cyan-300 font-semibold border-b border-slate-700';
const td = 'px-3 py-2 text-slate-300 border-b border-slate-800 align-top';

export default function CableSizingPage() {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${CABLE_SIZING_URL}#article`,
        headline: CABLE_SIZING_TITLE,
        description: CABLE_SIZING_DESCRIPTION,
        url: CABLE_SIZING_URL,
        inLanguage: 'en',
        publisher: { '@type': 'Organization', name: 'EmersonEIMS', url: 'https://www.emersoneims.com' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Repair Centre', item: 'https://www.emersoneims.com/repair-centre' },
          { '@type': 'ListItem', position: 2, name: 'Cable sizing', item: CABLE_SIZING_URL },
        ],
      },
    ],
  };

  return (
    <>
      <script id="cable-sizing-ld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="min-h-screen bg-slate-950">
        <section className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
            <nav aria-label="Breadcrumb" className="text-sm text-slate-400 mb-4">
              <Link href="/repair-centre" className="hover:text-cyan-300">Repair Centre</Link>
            </nav>
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-400 font-semibold mb-3">Engineering reference</p>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">{CABLE_SIZING_TITLE}</h1>
            <p className="mt-5 text-lg text-slate-300 max-w-3xl leading-relaxed">{CABLE_SIZING_DESCRIPTION}</p>
            <p className="mt-4 text-slate-400 max-w-3xl">
              Every value here is taken from a named standard and checked against at least two independent copies; where we could not
              confirm a value, it is left out and the cable maker’s datasheet is named instead. This page teaches the method. A cable for a real
              installation is selected and certified by a qualified electrician for the actual route, protective device and fault level.
            </p>
            <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2 text-sm">
              {[['method', 'The method'], ['types', 'Cable type by job'], ['ratings', 'Current ratings'], ['corrections', 'Correction factors'], ['vdrop', 'Voltage drop'], ['fault', 'Fault withstand'], ['examples', 'Worked examples']].map(([id, label]) => (
                <a key={id} href={`#${id}`} className="px-3 py-1 rounded-full border border-slate-700 text-slate-300 hover:border-cyan-500 hover:text-cyan-300">{label}</a>
              ))}
            </nav>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
          <H2 id="method">The method, in five checks</H2>
          <ol className="list-decimal pl-6 space-y-3 text-slate-300">
            <li><strong className="text-white">Design current Ib</strong> from the load: I = P / (V × pf) single phase; I = S / (√3 × V<sub>LL</sub>) three phase; the nameplate or maker’s maximum for inverters, UPS and chargers.</li>
            <li><strong className="text-white">Protective device In ≥ Ib</strong>, the next standard rating.</li>
            <li><strong className="text-white">Cable Iz ≥ In</strong>, where Iz = tabulated rating × Ca (ambient) × Cg (grouping). For IEC 60898 MCBs and IEC 60947-2 MCCBs this also meets I2 ≤ 1.45 × Iz (IEC 60364-4-43, 433.1).</li>
            <li><strong className="text-white">Voltage drop</strong> within the limits of IEC 60364-5-52 Table G.52.1.</li>
            <li><strong className="text-white">Fault withstand</strong>: the conductor survives the fault until the device clears it, S ≥ √(I²t) / k (IEC 60364-4-43, 434.5.2).</li>
          </ol>

          <H2 id="types">Recommended cable type by job</H2>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>Job</th><th className={th}>Run</th><th className={th}>Cable type</th><th className={th}>Made to</th><th className={th}>Notes</th></tr></thead>
              <tbody>
                {CABLE_TYPES.map((r) => (
                  <tr key={r.job + r.run}><td className={`${td} text-white font-medium`}>{r.job}</td><td className={td}>{r.run}</td><td className={td}>{r.type}</td><td className={td}>{r.standard}</td><td className={td}>{r.notes}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <H2 id="ratings">Current ratings: copper, PVC insulation (70 °C), 30 °C ambient air</H2>
          <p className="text-slate-300 mb-4">Two loaded conductors (single phase or DC), amperes. IEC 60364-5-52 Table B.52.2 (methods A1 to C) and Table B.52.10 (method E); the same values appear in BS 7671 Tables 4D1A and 4D2A.</p>
          <ul className="text-sm text-slate-400 mb-4 space-y-1">{METHODS.map((m) => <li key={m}>{METHOD_LABEL[m]}</li>)}</ul>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>mm²</th>{METHODS.map((m) => <th key={m} className={th}>{m}</th>)}</tr></thead>
              <tbody>
                {SIZES_MM2.map((s, i) => (
                  <tr key={s}><td className={`${td} text-white font-medium`}>{s}</td>{METHODS.map((m) => <td key={m} className={td}>{PVC_CU_TWO_LOADED[m][i]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-slate-300 mt-6 mb-3">Three loaded conductors (three phase), method B1, amperes (IEC 60364-5-52 Table B.52.4; BS 7671 Table 4D1A).</p>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>mm²</th>{PVC_CU_THREE_LOADED_B1.map(([s]) => <th key={s} className={th}>{s}</th>)}</tr></thead>
              <tbody><tr><td className={`${td} text-white`}>A</td>{PVC_CU_THREE_LOADED_B1.map(([s, a]) => <td key={s} className={td}>{a}</td>)}</tr></tbody>
            </table>
          </div>
          <p className="text-sm text-slate-400 mt-3">XLPE (90 °C) cables, aluminium, buried cables (methods D1 and D2) and other methods: take the rating from the cable maker’s datasheet or the standard itself. We have not reproduced those tables because the copies we could check disagree with each other.</p>

          <H2 id="corrections">Correction factors</H2>
          <p className="text-slate-300 mb-3">Ambient air temperature, PVC insulation, Ca (IEC 60364-5-52 Table B.52.14). Nairobi plant rooms, roof spaces and generator enclosures often run well above 30 °C; 40 °C is a common design value.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-800 mb-6">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>°C</th>{Object.keys(AMBIENT_AIR_PVC).map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead>
              <tbody><tr><td className={`${td} text-white`}>Ca</td>{Object.values(AMBIENT_AIR_PVC).map((v, i) => <td key={i} className={td}>{v.toFixed(2)}</td>)}</tr></tbody>
            </table>
          </div>
          <p className="text-slate-300 mb-3">Grouping, bunched in air, on a surface, embedded or enclosed, Cg (IEC 60364-5-52 Table B.52.17, row 1), by number of circuits or multicore cables.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>Circuits</th>{Object.keys(GROUPING_AIR).map((n) => <th key={n} className={th}>{n}</th>)}</tr></thead>
              <tbody><tr><td className={`${td} text-white`}>Cg</td>{Object.values(GROUPING_AIR).map((v, i) => <td key={i} className={td}>{v.toFixed(2)}</td>)}</tr></tbody>
            </table>
          </div>

          <H2 id="vdrop">Voltage drop</H2>
          <p className="text-slate-300 mb-3">IEC 60364-5-52 Annex G: u = b × (ρ1 × L / S × cos φ + λ × L × sin φ) × Ib, with b = 2 for single phase or DC and b = 1 for three phase (drop to neutral), ρ1 = {RHO1_CU} Ω·mm²/m for copper in service, λ = 0.08 mΩ/m. The percentage is 100 × u / U0.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900"><tr><th className={th}>Supply (Table G.52.1)</th><th className={th}>Lighting</th><th className={th}>Other uses</th></tr></thead>
              <tbody>{VOLTAGE_DROP_LIMITS.map((r) => <tr key={r.supply}><td className={td}>{r.supply}</td><td className={td}>{r.lightingPct} %</td><td className={td}>{r.otherPct} %</td></tr>)}</tbody>
            </table>
          </div>
          <p className="text-sm text-slate-400 mt-3">Motors may need a smaller drop during starting; inverters and chargers may trip on the voltage at their terminals. Use the equipment maker’s limit where it is tighter.</p>

          <H2 id="fault">Fault withstand</H2>
          <p className="text-slate-300 mb-3">S ≥ √(I² × t) / k, with I the fault current (A), t the disconnection time (s) and k from IEC 60364-4-43 Table 43A:</p>
          <ul className="list-disc pl-6 text-slate-300 space-y-1">{K_COPPER.map((r) => <li key={r.insulation}>Copper, {r.insulation}: k = {r.k}</li>)}</ul>
          <p className="text-sm text-slate-400 mt-3">For current-limiting MCBs and fuses use the maker’s let-through I²t instead of I² × t; it is far smaller than the prospective value.</p>

          <H2 id="examples">Worked examples</H2>
          <div className="space-y-6">
            {CABLE_EXAMPLES.map((e) => (
              <article key={e.title} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <h3 className="text-lg font-semibold text-white">{e.title}</h3>
                <p className="text-sm text-slate-400 mt-1">{e.given}</p>
                <ol className="list-decimal pl-6 mt-3 space-y-1 text-slate-300">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <p className="mt-3 text-emerald-300">{e.result}</p>
              </article>
            ))}
          </div>

          <CableSheet />

          <div className="mt-14 rounded-xl border border-slate-800 p-5 text-slate-300">
            <p>Related: <Link href="/repair-centre/measurements" className="text-cyan-300 hover:underline">measuring correctly with test instruments</Link> (insulation resistance and voltage checks after installation).</p>
          </div>
        </div>
      </div>
    </>
  );
}
