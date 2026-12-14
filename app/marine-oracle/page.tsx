import type { Metadata } from 'next';
import Link from 'next/link';
import MarineDiagrams from '@/components/marine-oracle/MarineDiagrams';
import Marine3D from '@/components/marine-oracle/Marine3D';
import { MARINE_SHARED_IDS } from '@/lib/workshop-manual/viewerModels';
import WorkshopManual from '@/components/workshop-manual/WorkshopManual';
import OracleAssistant from '@/components/oracle-assistant/OracleAssistant';
import MarineTools from '@/components/marine-oracle/MarineTools';
import MarineTroubleshooter from '@/components/marine-oracle/MarineTroubleshooter';
import MarineFaultLookup from '@/components/marine-oracle/MarineFaultLookup';
import MachineDiagnosticReader from '@/components/diagnostics/MachineDiagnosticReader';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { drawingById } from '@/lib/workshop-manual/drawings';
import {
  VESSEL_TYPES, ENGINE_MAKES, MAKES_NOTE, ENGINE_FAMILIES, ELECTRICAL_TOPICS, OPERATIONS, TROUBLES, PROCEDURES, FAQ,
} from '@/lib/marine-oracle/knowledge';

/**
 * Marine Oracle (owner request 2026-12-13): boats and yachts in Kenya, their engines, electrical
 * and power systems. Same pattern as the Plant Oracle: everything a reader needs is server-rendered
 * (check lists, procedures, answers, diagrams); the calculators and the step-by-step fault finder
 * are small client islands; the 3D drawings have their own page so this one stays light.
 * No dealer, supplier or outside source is shown (owner rules 2026-12-12 and 2026-12-13).
 */
/** Labelled workshop drawings (lib/workshop-manual/drawings.ts) for each engine family and electrical topic. */
const ENGINE_SHEETS: Record<string, string[]> = {
  'outboard-4s': ['outboard-motor-cutaway', 'outboard-gearcase-exploded'],
  'outboard-2s': ['outboard-gearcase-exploded'],
  'inboard-diesel': ['marine-inboard-installation', 'raw-water-pump-exploded'],
  saildrive: ['saildrive-section'],
  sterndrive: ['sterndrive-section'],
};
const TOPIC_SHEETS: Record<string, string[]> = {
  wiring: ['boat-electrical-system'],
  inverter: ['inverter-charger-internals'],
  generators: ['variable-speed-dc-generator'],
  pmg: ['pmg-section'],
};

function Sheets({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <p className="mt-2 text-sm" data-sheets>
      {ids.map((id, i) => {
        const d = drawingById(id);
        return (
          <span key={id}>{i > 0 && ' · '}<a href={d.src} target="_blank" rel="noopener" className={A}>Labelled drawing {d.no}: {d.title}</a></span>
        );
      })}
    </p>
  );
}

export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/marine-oracle' },
  title: 'Boat Engines, Electrics and Faults: Marine Guide',
  description:
    'Free marine guide for boats and yachts in Kenya: outboard and inboard diesel faults, battery banks, wiring, inverters, generators, solar, diagrams, calculators and 3D drawings.',
  robots: { index: true, follow: true },
  category: 'engineering',
};

export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)

const AREA_LABEL: Record<string, string> = {
  outboard: 'Outboards', engine: 'Inboard diesels', electrical: 'Batteries and charging', power: 'Inverters, shore power, generators and solar', hull: 'Hull, bilge and anodes',
};

const H2 = 'text-2xl md:text-3xl font-bold mb-3';
const LEAD = 'text-gray-300 max-w-3xl mb-6';
const A = 'text-sky-300 underline';

export default function MarineOraclePage() {
  const boats = MARINE_ENTRIES.filter((m) => m.kind === 'machine');
  const systems = MARINE_ENTRIES.filter((m) => m.kind === 'system');
  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <div className="eims-shell py-0">
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li>/</li>
            <li><Link href="/ai-tools" className="hover:text-white">Tools</Link></li>
            <li>/</li>
            <li className="text-white">Marine Oracle</li>
          </ol>
        </nav>

        <div className="mb-12">
          <div className="inline-block px-4 py-1 rounded-full bg-sky-400/10 text-sky-300 text-sm mb-4">Free &middot; no signup</div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-sky-200 to-sky-400 bg-clip-text text-transparent">
            Marine Oracle: boat engines, electrics and faults
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mb-4">
            For owners, skippers, crews and engineers of yachts, catamarans, sport-fishing boats, open boats and dhows on the Kenya coast and lakes.
          </p>
          <p className="text-gray-300 max-w-3xl">
            The <a href="#boats" className={A}>boat types</a> and the <a href="#makes" className={A}>engine makes</a> found here; how
            <a href="#engines" className={A}> outboards, inboard diesels, saildrives and sterndrives</a> work and what to check;
            <a href="#electrical" className={A}> batteries, wiring, shore power, inverters, generators, PMGs, solar and anodes</a>;
            <a href="#operations" className={A}> everyday operations</a> from pre-departure checks to shore power and refuelling;
            animated <a href="#diagrams" className={A}>schematic diagrams</a>; <a href="#calculators" className={A}>calculators and a battery simulator</a>;
            <a href="#fault-codes" className={A}>fault codes and alarms</a> with an engine code search and decoder; a <a href="#fault-finder" className={A}>step-by-step fault finder</a> with full <a href="#troubleshooting" className={A}>check lists</a>;
            <a href="#overhauls" className={A}> service and overhaul procedures</a>; <a href="#faq" className={A}>answers to the most-asked questions</a>; and
            <a href="/marine-oracle/3d-drawings" className={A}> 3D drawings</a> of every boat type and system that turn through 360 degrees with every part named.
          </p>
        </div>

        {/* ---------- Marine engine diagnostic reader (2026-12-14, owner directive): J1939 engine network or the
             boat's NMEA 2000 backbone through a USB-CAN adapter; live data, alarms, codes recognised, clear codes. ---------- */}
        <div className="mb-16" id="engine-reader">
          <MachineDiagnosticReader context="marine" />
        </div>

        {/* ---------- Ask the Oracle (2026-12-13): one box for fault codes, symptoms, machine plates, parts and repair
             questions; answers from the checked library and links straight to the section, drawing and 3D. ---------- */}
        <section className="mb-16" id="ask-oracle" aria-labelledby="ask-oracle-heading">
          <h2 id="ask-oracle-heading" className="text-2xl md:text-3xl font-bold mb-3">Ask the Oracle: diagnostic assistant</h2>
          <p className="mb-4 text-gray-300">Write your issue: a fault code, a symptom, a machine model or plate, a part you need, or a repair or overhaul job. It takes you to the right procedure, drawing, 3D strip-down and capacities.</p>
          <OracleAssistant family="marine" models={[...MARINE_ENTRIES.map((m) => m.id), ...MARINE_SHARED_IDS]} here={{ problems: false, codeSearch: false, plateReader: false }} />
        </section>

        {/* ---------- 3D drawings, live on this page (2026-12-13: owner could not find them when they were only
             a link to the sub-page). The viewer loads three.js and one model only when it scrolls into view. ---------- */}
        <section className="mb-16 rounded-lg border border-sky-400/30 bg-sky-400/5 p-4 md:p-6" id="drawings-3d" aria-labelledby="drawings-3d-heading">
          <h2 id="drawings-3d-heading" className={H2}>3D drawings: every boat type and system, every part named</h2>
          <p className={LEAD}>
            {boats.length} boats and {systems.length} engines and systems. Turn each one through 360 degrees, pull it apart, show one
            system at a time and watch it work: propellers, rudders and booms move, and fuel, sea water, coolant, exhaust and current
            flow through their circuits. The shared diesel engine, wet clutch pack, generator alternator and engine-system drawings are in the same menu, and the engine, outboard, clutch pack and alternator come apart step by step in workshop order. Choose a boat or system below and click any part to see what it does.
          </p>
          <nav aria-label="Jump to" className="mb-4 flex flex-wrap gap-2 text-sm">
            {[['#workshop-manual', 'Workshop manual: overhauls, wiring, alignment'], ['#diagrams', 'Animated schematic diagrams'], ['#electrical', 'Batteries, inverters, PMG, solar'], ['#calculators', 'Calculators and battery simulator'], ['#fault-finder', 'Fault finder'], ['#overhauls', 'Overhauls'], ['#faq', 'Most-asked questions']].map(([h, t]) => (
              <a key={h} href={h} className="rounded-full border border-sky-400/40 px-3 py-1 text-sky-200 hover:bg-sky-400/10">{t}</a>
            ))}
          </nav>
          <Marine3D />
          <p className="mt-4 text-sm text-gray-400">
            The full parts list of every drawing is on the <a href="/marine-oracle/3d-drawings" className={A}>3D drawings page</a>.
          </p>
        </section>

        {/* ---------- Workshop manual (2026-12-13, owner: "these tools are supposed to help the technician to repair the
             machines"): overhaul, transmission and clutch, wiring and sensors, cooling, hydraulics, rebuild planner. ---------- */}
        <section className="mb-16 rounded-lg border border-white/10 bg-slate-900/40 p-4 md:p-6" id="workshop-manual" aria-labelledby="workshop-manual-heading">
          <h2 id="workshop-manual-heading" className="text-2xl md:text-3xl font-bold mb-3">Workshop manual: diagnose, strip down, measure, repair, assemble and test</h2>
          <WorkshopManual family="marine" models={[...MARINE_ENTRIES.map((m) => m.id), ...MARINE_SHARED_IDS]} />
        </section>

        {/* ---------- boat types ---------- */}
        <section className="mb-16" id="boats" aria-labelledby="boats-heading">
          <h2 id="boats-heading" className={H2}>Boat types in Kenya and what powers them</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {VESSEL_TYPES.map((v) => (
              <article key={v.id} className="rounded-lg border border-white/10 p-4">
                <h3 className="font-semibold text-white">{v.name}</h3>
                <p className="mt-1 text-sm text-gray-400">{v.where}</p>
                <p className="mt-2 text-sm text-gray-300"><span className="text-white">Power:</span> {v.power}</p>
                <ul className="mt-2 list-disc pl-5 text-sm text-gray-300">{v.systems.map((s) => <li key={s}>{s}</li>)}</ul>
                {v.drawing && <p className="mt-2 text-sm"><a href={`/marine-oracle/3d-drawings#view-${v.drawing}`} className={A}>See it in 3D</a></p>}
              </article>
            ))}
          </div>
        </section>

        {/* ---------- makes ---------- */}
        <section className="mb-16" id="makes" aria-labelledby="makes-heading">
          <h2 id="makes-heading" className={H2}>Engine makes found on Kenyan boats</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-gray-400"><tr><th className="py-2 pr-4">Make</th><th className="py-2 pr-4">Type</th><th className="py-2">Notes</th></tr></thead>
              <tbody className="text-gray-300">
                {ENGINE_MAKES.map((m) => (
                  <tr key={m.make} className="border-t border-white/10">
                    <td className="py-2 pr-4 text-white">{m.make}</td>
                    <td className="py-2 pr-4">{m.kind === 'outboard' ? 'Outboard' : 'Inboard diesel'}</td>
                    <td className="py-2">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-gray-400 max-w-3xl">{MAKES_NOTE}</p>
        </section>

        {/* ---------- engine families ---------- */}
        <section className="mb-16" id="engines" aria-labelledby="engines-heading">
          <h2 id="engines-heading" className={H2}>Engines and drives: how they work, daily checks, servicing</h2>
          <div className="space-y-4">
            {ENGINE_FAMILIES.map((e) => (
              <article key={e.id} id={`engine-${e.id}`} className="rounded-lg border border-white/10 p-4">
                <h3 className="text-lg font-semibold text-white">{e.name}</h3>
                <p className="mt-2 text-sm text-gray-300 max-w-4xl">{e.how}</p>
                <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
                  <div><h4 className="text-white font-medium">Before and after each trip</h4><ul className="mt-1 list-disc pl-5 text-gray-300">{e.daily.map((d) => <li key={d}>{d}</li>)}</ul></div>
                  <div><h4 className="text-white font-medium">Servicing</h4><ul className="mt-1 list-disc pl-5 text-gray-300">{e.service.map((d) => <li key={d}>{d}</li>)}</ul></div>
                </div>
                <p className="mt-3 text-sm text-amber-200">{e.watch}</p>
                {e.drawing && <p className="mt-2 text-sm"><a href={`/marine-oracle/3d-drawings#view-${e.drawing}`} className={A}>See it in 3D</a></p>}
                <Sheets ids={ENGINE_SHEETS[e.id]} />
              </article>
            ))}
          </div>
        </section>

        {/* ---------- electrical ---------- */}
        <section className="mb-16" id="electrical" aria-labelledby="electrical-heading">
          <h2 id="electrical-heading" className={H2}>Electrical and power: batteries, wiring, shore power, inverters, generators, solar</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {ELECTRICAL_TOPICS.map((t) => (
              <article key={t.id} id={`topic-${t.id}`} className="rounded-lg border border-white/10 p-4">
                <h3 className="font-semibold text-white">{t.title}</h3>
                <ul className="mt-2 space-y-2 text-sm text-gray-300">{t.body.map((b) => <li key={b}>{b}</li>)}</ul>
                <Sheets ids={TOPIC_SHEETS[t.id]} />
              </article>
            ))}
          </div>
        </section>

        {/* ---------- operations ---------- */}
        <section className="mb-16" id="operations" aria-labelledby="operations-heading">
          <h2 id="operations-heading" className={H2}>Operations: everyday procedures on board</h2>
          <p className={LEAD}>The routines that prevent most breakdowns and accidents. Your boat&apos;s and engine&apos;s manuals give the details for your equipment.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {OPERATIONS.map((o) => (
              <article key={o.id} id={`op-${o.id}`} className="rounded-lg border border-white/10 p-4">
                <h3 className="font-semibold text-white">{o.title}</h3>
                <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm text-gray-300">{o.steps.map((st) => <li key={st}>{st}</li>)}</ol>
                {o.note && <p className="mt-2 text-sm text-amber-200">{o.note}</p>}
              </article>
            ))}
          </div>
        </section>

        {/* ---------- diagrams ---------- */}
        <section className="mb-16" id="diagrams" aria-labelledby="diagrams-heading">
          <h2 id="diagrams-heading" className={H2}>Schematic diagrams</h2>
          <p className={LEAD}>Battery arrangements, charging, DC distribution, shore power, solar, engine cooling, wet exhaust, generators and fuel, drawn as working schematics; the moving dashes show the direction of flow.</p>
          <MarineDiagrams />
        </section>

        {/* ---------- calculators ---------- */}
        <section className="mb-16" id="calculators" aria-labelledby="calculators-heading">
          <h2 id="calculators-heading" className={H2}>Calculators and simulator</h2>
          <p className={LEAD}>Battery bank size, a series and parallel battery simulator, cable size for voltage drop, solar and inverter sizing, propeller slip and hull speed, fuel range, battery charge from voltage, and the hull number reader. Each shows its working.</p>
          <MarineTools />
        </section>

        {/* ---------- fault codes and alarms ---------- */}
        <section className="mb-16" id="fault-codes" aria-labelledby="fault-codes-heading">
          <h2 id="fault-codes-heading" className={H2}>Fault codes and alarms</h2>
          <p className={LEAD}>What the display alarm or warning lamp means and what to check, for inboard diesels and outboards. Electronic marine diesel codes and SPN/FMI pairs are searched in the same checked engine-code set as the Plant Oracle.</p>
          <MarineFaultLookup />
        </section>

        {/* ---------- fault finder + server-rendered check lists ---------- */}
        <section className="mb-16" id="fault-finder" aria-labelledby="fault-heading">
          <h2 id="fault-heading" className={H2}>Step-by-step fault finder</h2>
          <p className={LEAD}>Choose the symptom and work through the checks in order, the most likely and quickest first.</p>
          <MarineTroubleshooter />
        </section>

        <section className="mb-16" id="troubleshooting" aria-labelledby="troubles-heading">
          <h2 id="troubles-heading" className={H2}>Troubleshooting check lists</h2>
          {Object.entries(AREA_LABEL).map(([area, label]) => (
            <div key={area} className="mb-6">
              <h3 className="text-lg font-semibold text-white mb-2">{label}</h3>
              <div className="space-y-2">
                {TROUBLES.filter((t) => t.area === area).map((t) => (
                  <details key={t.id} id={`fault-${t.id}`} className="rounded-lg border border-white/10 p-3">
                    <summary className="cursor-pointer text-white">{t.title}</summary>
                    <ol className="mt-2 list-decimal pl-6 space-y-1 text-sm text-gray-300">
                      {t.checks.map((c) => <li key={c.check}><span className="text-white">{c.check}:</span> {c.how}</li>)}
                    </ol>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* ---------- procedures ---------- */}
        <section className="mb-16" id="overhauls" aria-labelledby="overhauls-heading">
          <h2 id="overhauls-heading" className={H2}>Service and overhaul procedures</h2>
          <p className={LEAD}>Outlines of the jobs owners and engineers do most. The engine&apos;s own manual gives the torques, clearances, quantities and intervals.</p>
          <div className="space-y-2">
            {PROCEDURES.map((p) => (
              <details key={p.id} id={`job-${p.id}`} className="rounded-lg border border-white/10 p-3">
                <summary className="cursor-pointer text-white">{p.title}</summary>
                <p className="mt-2 text-sm text-gray-400"><span className="text-white">When:</span> {p.when}</p>
                <ol className="mt-2 list-decimal pl-6 space-y-1 text-sm text-gray-300">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="mb-16" id="faq" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className={H2}>Most-asked questions</h2>
          <div className="space-y-4">
            {FAQ.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold text-white">{f.q}</h3>
                <p className="mt-1 text-sm text-gray-300 max-w-3xl">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mb-8 text-sm text-gray-500 max-w-3xl border-t border-white/10 pt-4">
          This guide gives general checks and typical figures. The manuals for your engine, drive, batteries and equipment set the exact
          values; follow them where they differ. Work on fuel, high-current DC and 230 V systems only if you are competent to do so.
        </p>

        {/* ---------- CTA ---------- */}
        <section className="mb-8">
          <div className="rounded-2xl border border-sky-500/20 bg-white/5 p-6 md:p-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">Fault found, still stuck?</h2>
            <p className="text-gray-400 max-w-2xl mb-6">
              Our engineers repair diesel engines, generators, alternators, inverters, battery and solar systems. Send the engine plate
              details and the fault, and we confirm the cost and turnaround before any work starts.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/contact" className="inline-block bg-sky-500 text-black px-8 py-4 rounded-full font-bold hover:bg-sky-400 transition-colors">Contact our engineers</Link>
              <a href="tel:+254768860665" className="inline-block bg-white/10 text-white px-8 py-4 rounded-full font-bold hover:bg-white/20 transition-colors border border-white/20">Call +254 768 860 665</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
