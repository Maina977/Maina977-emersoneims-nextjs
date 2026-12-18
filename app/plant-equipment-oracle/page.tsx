import Link from 'next/link';
import PlantOracleSearch from '@/components/plant-oracle/PlantOracleSearch';
import PlantDiagnosticMachine from '@/components/plant-oracle/PlantDiagnosticMachine';
import HydraulicSimulator from '@/components/plant-oracle/HydraulicSimulator';
import HydraulicIllustrations from '@/components/plant-oracle/HydraulicIllustrations';
import PlantEngineeringLibrary from '@/components/plant-oracle/PlantEngineeringLibrary';
import MachineIdentifier from '@/components/plant-oracle/MachineIdentifier';
import WorkshopTools from '@/components/plant-oracle/WorkshopTools';
import CommonProblems from '@/components/plant-oracle/CommonProblems';
import FleetMakes from '@/components/plant-oracle/FleetMakes';
import MachineFamilies from '@/components/plant-oracle/MachineFamilies';
import { TESTS, TREES } from '@/lib/plant-oracle/diagnostics';
import { getCoverage, getStats, DECLARED_GAPS } from '@/lib/plant-oracle/coverage';
import { getJ1939Stats } from '@/lib/plant-oracle/j1939';
import { getSpaceCoverage, CODE_SPACES } from '@/lib/plant-oracle/codeSpaces';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import Machine3D from '@/components/plant-oracle/Machine3D';
import WorkshopManual from '@/components/workshop-manual/WorkshopManual';
import OracleAssistant from '@/components/oracle-assistant/OracleAssistant';
import MachineDiagnosticReader from '@/components/diagnostics/MachineDiagnosticReader';

/**
 * Plant & Equipment Oracle.
 *
 * A sibling to Generator Oracle rather than an extension of it: the same
 * verified data serves both, but a buyer searching "excavator fault code" and
 * one searching "generator fault code" are different people, and one page
 * cannot rank well for both.
 *
 * SERVER-RENDERED ON PURPOSE. The coverage table, the engine-plate guidance
 * and the brand list are in the HTML, so a crawler sees real content and a
 * technician on a poor connection can read the page before the search island
 * hydrates. The AI tools on this site were previously indexed but unrankable
 * for exactly this reason — client apps with no body text.
 */

export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)

/** Deterministic thousands separator — never toLocaleString(). */
function fmt(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function PlantEquipmentOraclePage() {
  const coverage = getCoverage();
  const stats = getStats();
  const brands = coverage.map((c) => c.brand);
  const j = getJ1939Stats();
  const sp = getSpaceCoverage();

  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <div className="eims-shell py-0">

        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li>/</li>
            <li><Link href="/ai-tools" className="hover:text-white">Tools</Link></li>
            <li>/</li>
            <li className="text-white">Plant &amp; Equipment Oracle</li>
          </ol>
        </nav>

        <div className="mb-12">
          <div className="inline-block px-4 py-1 rounded-full bg-amber-400/10 text-amber-400 text-sm mb-4">
            Free &middot; no signup
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent">
            Plant &amp; machinery diagnostics
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mb-4">
            Diesel engine fault codes for excavators, loaders, rollers,
            telehandlers, compressors and drill rigs — the same engines that
            power them power gensets, and the codes are the same. Forklifts,
            tractors and combine harvesters too, with <a href="#drawings-3d" className="text-amber-300 underline">3D drawings</a> of
            every machine and system just below.
          </p>
          <p className="text-gray-500 max-w-3xl">
            {fmt(stats.codes)} curated codes across {stats.brands} brands —
            {fmt(stats.engineCodes)} engine-brand and {fmt(stats.oemCodes)}{' '}
            machine-maker.
            Every one is checked. Plus a J1939 decoder — {j.spns} verified
            SPNs and all {j.fmis} defined FMIs — so a machine we hold no table for still
            decodes from the standard. We publish no invented codes and no
            invented fixes.
          </p>
          <p className="text-gray-300 max-w-3xl mt-4">
            Below the code search is the <a href="#diagnostic-console" className="text-amber-300 underline">diagnostic console</a>:
            record hydraulic, engine and battery readings against the machine&apos;s
            own manual values, follow a guided procedure from the symptom, and
            download the diagnosis as a report. Then the <a href="#hydraulic-simulator" className="text-amber-300 underline">hydraulic simulator</a> works
            out the force, speed, cycle time, power and heat a cylinder should give, and the <a href="#illustrations" className="text-amber-300 underline">illustrations</a> show
            the circuits, pumps and tests.
          </p>
          <p className="text-gray-300 max-w-3xl mt-4">
            The engineering library adds <a href="#engineering-drawings" className="text-amber-300 underline">drawings</a> of
            engines, hoses, cylinders, valves, gears, final drives and undercarriage, greasing maps and repair stages
            (bucket, track chain, breaker chisel, auger, teeth, filters, hoses), attachments, a troubleshooting flow and an exploded parts view; <a href="#engine-makes" className="text-amber-300 underline">engine codes by make</a> including
            Deutz, John Deere, Kubota, Cummins, Mercedes-Benz/MTU, Yanmar, Isuzu, Hino and Mitsubishi; the <a href="#chinese-makes" className="text-amber-300 underline">Chinese machines</a> common
            in Kenya; how to <a href="#no-scanner" className="text-amber-300 underline">diagnose without a scanner</a>; <a href="#learn" className="text-amber-300 underline">worked formulas</a> for
            students and lecturers; and how to <a href="#parts" className="text-amber-300 underline">identify parts and part numbers</a>.
            The <a href="#common-problems" className="text-amber-300 underline">most-asked machine problems</a> are answered step by step with drawings.
            The <a href="#plate-reader" className="text-amber-300 underline">plate reader</a> reads a machine plate, PIN, serial or
            engine number from a photo and shows the maker&apos;s published oil, coolant and hydraulic quantities and the service filters;
            the workshop tools add a <a href="#symptoms" className="text-amber-300 underline">symptom finder in English and Kiswahili</a>,
            a <a href="#service-log" className="text-amber-300 underline">service-hour log</a>, <a href="#bolt-torque" className="text-amber-300 underline">bolt torque</a>,{' '}
            <a href="#oil-analysis" className="text-amber-300 underline">oil cleanliness and oil analysis</a>, <a href="#fluids" className="text-amber-300 underline">fluid grades</a> and an{' '}
            <a href="#undercarriage-wear" className="text-amber-300 underline">undercarriage wear check</a>.
          </p>
        </div>

        {/* ---------- ECM fault simulator (2026-12-19, owner brief): its own page. ---------- */}
        <section className="mb-16 rounded-lg border border-amber-400/40 bg-amber-400/5 p-4 md:p-6" id="ecm-simulator" aria-labelledby="ecm-sim-heading">
          <h2 id="ecm-sim-heading" className="text-2xl md:text-3xl font-bold mb-3">ECM fault simulator: live engine, codes, clearing and multimeter</h2>
          <p className="text-gray-300 max-w-3xl mb-3">
            Introduce a fault into a live simulated engine and watch the gauges, check-engine lamps, derate and shutdown. Find it with the
            multimeter and sensor reader, repair it, and clear the active and stored codes from the display keypad or a service tool. Type any
            fault code or question for an answer with drawings: the circuit, what it means for the whole machine and how to erase it.
          </p>
          <a href="/plant-equipment-oracle/ecm-simulator" className="inline-block rounded bg-amber-500 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-400">Open the ECM fault simulator</a>
        </section>

        {/* ---------- Machine diagnostic reader (2026-12-14, owner directive): connects to the machine's J1939
             network with a USB-CAN adapter; live sensors, active + stored codes recognised, clear codes. ---------- */}
        <div className="mb-16" id="machine-reader">
          <MachineDiagnosticReader context="plant" />
        </div>

        {/* ---------- Ask the Oracle (2026-12-13): one box for fault codes, symptoms, machine plates, parts and repair
             questions; answers from the checked library and links straight to the section, drawing and 3D. ---------- */}
        <section className="mb-16" id="ask-oracle" aria-labelledby="ask-oracle-heading">
          <h2 id="ask-oracle-heading" className="text-2xl md:text-3xl font-bold mb-3">Ask the Oracle: diagnostic assistant</h2>
          <p className="mb-4 text-gray-300">Write your issue: a fault code, a symptom, a machine model or plate, a part you need, or a repair or overhaul job. It takes you to the right procedure, drawing, 3D strip-down and capacities.</p>
          <OracleAssistant family="plant" models={MODEL_ENTRIES.map((m) => m.id)} here={{ problems: true, codeSearch: true, plateReader: true }} />
        </section>

        {/* ---------- 3D drawings, live on this page (2026-12-13: owner could not find them when they were only
             a link to the sub-page). The viewer loads three.js and one model only when it scrolls into view. ---------- */}
        <section className="mb-16 rounded-lg border border-amber-400/30 bg-amber-400/5 p-4 md:p-6" id="drawings-3d" aria-labelledby="drawings-3d-heading">
          <h2 id="drawings-3d-heading" className="text-2xl md:text-3xl font-bold mb-3">3D drawings: every machine and system, every part named</h2>
          <p className="text-gray-300 max-w-3xl mb-4">
            {MODEL_ENTRIES.length} drawings: forklifts, the farm tractor, the combine harvester, excavators, loaders, dozers, graders,
            rollers, cranes, compressors and drill rigs, plus the engine, fuel, cooling, lubrication, air, hydraulic and electrical
            systems. Turn each one through 360 degrees, pull it apart, show one system at a time and watch it work: oil, fuel,
            coolant, air and current flow through the circuits and the moving parts move. Choose a machine or system below and click
            any part to see what it does.
          </p>
          <nav aria-label="Jump to" className="mb-4 flex flex-wrap gap-2 text-sm">
            {[['#workshop-manual', 'Workshop manual: overhauls, transmissions, clutches, wiring, sensors'], ['#fleet', 'Forklifts, tractors and combines'], ['#machine-families', 'Machine families, control units, ECM diagnostics, MID/PID/SID decoder'], ['#engineering-drawings', 'Animated engine and hydraulic drawings'], ['#hydraulic-simulator', 'Hydraulic simulator'], ['#illustrations', 'Hydraulic illustrations'], ['#diagnostic-console', 'Diagnostic console'], ['#plate-reader', 'Plate reader']].map(([h, t]) => (
              <a key={h} href={h} className="rounded-full border border-amber-400/40 px-3 py-1 text-amber-200 hover:bg-amber-400/10">{t}</a>
            ))}
          </nav>
          <Machine3D />
          <p className="mt-4 text-sm text-gray-400">
            The full parts list of every drawing is on the <a href="/plant-equipment-oracle/3d-drawings" className="text-amber-300 underline">3D drawings page</a>.
          </p>
        </section>

        {/* ---------- Workshop manual (2026-12-13, owner: "these tools are supposed to help the technician to repair the
             machines"): overhaul, transmission and clutch, wiring and sensors, cooling, hydraulics, rebuild planner. ---------- */}
        <section className="mb-16 rounded-lg border border-white/10 bg-slate-900/40 p-4 md:p-6" id="workshop-manual" aria-labelledby="workshop-manual-heading">
          <h2 id="workshop-manual-heading" className="text-2xl md:text-3xl font-bold mb-3">Workshop manual: diagnose, strip down, measure, repair, assemble and test</h2>
          <WorkshopManual family="plant" models={MODEL_ENTRIES.map((m) => m.id)} />
        </section>

        <div className="mb-16" id="code-search">
          <PlantOracleSearch brands={brands} totalCodes={stats.codes} totalBrands={stats.brands} />
        </div>

        <div className="mb-16" id="plate-reader">
          <MachineIdentifier />
        </div>

        <div className="mb-16" id="common-problems">
          <CommonProblems />
        </div>

        <div className="mb-16" id="diagnostic-console">
          <PlantDiagnosticMachine />
        </div>

        <div className="mb-16" id="hydraulic-simulator">
          <HydraulicSimulator />
        </div>

        <div className="mb-16" id="illustrations">
          <HydraulicIllustrations />
        </div>

        <div className="mb-16" id="fleet">
          <FleetMakes />
        </div>

        <div className="mb-16" id="machine-families">
          <MachineFamilies />
        </div>

        <div className="mb-16" id="engineering-library">
          <PlantEngineeringLibrary />
        </div>

        <div className="mb-16" id="workshop">
          <WorkshopTools />
        </div>

        {/* ---------- how the diagnostic machine works (server-rendered) ---------- */}
        <section className="mb-16" aria-labelledby="works-heading">
          <h2 id="works-heading" className="text-2xl md:text-3xl font-bold mb-4">How the diagnostic machine works</h2>
          <div className="grid gap-4 md:grid-cols-3 text-sm text-gray-300">
            <div className="rounded-lg border border-white/10 p-4">
              <h3 className="font-semibold text-white mb-2">Front end: the console</h3>
              <p>Enter the machine, record measurements at the numbered test points on the circuit diagram, or follow a guided procedure from the symptom. Each result shows its status at once: normal, watch, fault, or needs a value from the manual.</p>
            </div>
            <div className="rounded-lg border border-white/10 p-4">
              <h3 className="font-semibold text-white mb-2">Back end: the diagnostic engine</h3>
              <p>“Run diagnosis” sends the readings to this site&apos;s diagnostic service, which applies {TESTS.length} measurement tests and ranks the findings, worst first, with likely causes and the next test. The same engine is built into the page, so the console still works when the signal drops. Nothing is stored.</p>
            </div>
            <div className="rounded-lg border border-white/10 p-4">
              <h3 className="font-semibold text-white mb-2">Data: codes and checks</h3>
              <p>{fmt(stats.codes)} checked fault codes, the J1939 decoder, {TREES.length} guided procedures, and fixed limits used only where they hold across machines. Machine-specific limits always come from that machine&apos;s manual.</p>
            </div>
          </div>
          <h3 className="mt-8 text-xl font-semibold">Working principles behind the tests</h3>
          <dl className="mt-3 space-y-3 max-w-4xl text-sm text-gray-300">
            {TESTS.map((t) => (
              <div key={t.id}>
                <dt className="font-semibold text-white">{t.title} <span className="text-xs text-gray-500">({t.system})</span></dt>
                <dd>{t.principle}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-gray-500">Guided procedures: {TREES.map((t) => t.title).join('; ')}.</p>
        </section>

        {/* ---------- engine plate guidance ---------- */}
        <section className="mb-16" aria-labelledby="plate-heading">
          <h2 id="plate-heading" className="text-2xl md:text-3xl font-bold mb-4">
            Start at the engine plate, not the machine badge
          </h2>
          <div className="max-w-3xl space-y-4 text-gray-300">
            <p>
              A fault code comes from the engine ECM, so it belongs to the
              <strong> engine</strong>, not to the paint on the bodywork. The same
              Perkins 1104 sits in machines wearing several different badges, and
              two machines from one manufacturer can carry completely different
              engines depending on year and market.
            </p>
            <p>
              So we do not ask what the machine is. Find the engine data plate —
              usually on the rocker cover, the block above the starter, or the
              timing case — and read the make and model from it. Search that,
              plus the number on the display. It is the answer that is always
              right for the machine in front of you.
            </p>
            <p className="text-sm text-gray-500 border-t border-white/10 pt-4">
              Fault code numbers, SPNs, FMIs and component names are identifiers,
              reproduced as the engine or machine maker published them.
              Explanations and checks are written in our own words — no
              manufacturer service-manual prose is copied. This tool is not
              affiliated with or endorsed by any manufacturer, and all brand and
              model names are the property of their owners. For official
              documentation, always use the manufacturer&apos;s manual for the
              specific engine.
            </p>
          </div>
        </section>

        {/* ---------- coverage ---------- */}
        <section className="mb-16" aria-labelledby="coverage-heading">
          <h2 id="coverage-heading" className="text-2xl md:text-3xl font-bold mb-4">
            Exactly what we cover
          </h2>
          <p className="text-gray-400 max-w-3xl mb-6">
            Most fault-code sites imply they cover everything and return nothing.
            Here is the real list, with counts — and where to read the name you
            should search. Engine-brand codes are found from the data plate on
            the engine; machine-maker codes are found from the badge on the
            bodywork.
          </p>

          <div className="overflow-x-auto mb-8">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/15">
                  <th className="py-2 pr-4 text-sm uppercase tracking-wider text-gray-500 font-semibold">Brand</th>
                  <th className="py-2 pr-4 text-sm uppercase tracking-wider text-gray-500 font-semibold">Look it up by</th>
                  <th className="py-2 pr-4 text-sm uppercase tracking-wider text-gray-500 font-semibold text-right">Codes</th>
                  <th className="py-2 text-sm uppercase tracking-wider text-gray-500 font-semibold">Families covered</th>
                </tr>
              </thead>
              <tbody>
                {coverage.map((c) => (
                  <tr key={c.brand} className="border-b border-white/5">
                    <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">{c.brand}</td>
                    <td className="py-3 pr-4 text-sm whitespace-nowrap">
                      <span
                        className={
                          c.kind === 'engine'
                            ? 'text-cyan-300/90'
                            : 'text-amber-300/90'
                        }
                      >
                        {c.kind === 'engine' ? 'Engine plate' : 'Machine badge'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-amber-300">{c.codes}</td>
                    <td className="py-3 text-sm text-gray-400">{c.families.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">
              No manufacturer table for these — but they still decode
            </h3>
            <p className="text-gray-400 mb-3">
              We hold no maker-specific fault table for:
            </p>
            <p className="text-gray-300 mb-4">{DECLARED_GAPS.join(' · ')}</p>
            <p className="text-gray-300 mb-3">
              That does not always leave you stuck. Where the machine has an
              electronically controlled engine, it will almost certainly speak{' '}
              <strong>J1939</strong>, in which a fault is an SPN saying which
              parameter is at fault and an FMI saying how it failed — and both
              mean the same thing on a John Deere as on a Cummins. Smaller and
              older machines from these makers are often mechanically governed
              with no diagnostic bus at all, and will show no code to decode.
              We hold{' '}
              {j.spns} verified SPNs and all {j.fmis} defined FMIs, so the
              decoder above reads those machines from the standard rather than
              guessing at them.
            </p>
            <p className="text-sm text-gray-500">
              Two honest limits. Manufacturer-proprietary SPNs sit outside the
              standard ranges, differ between makers, and are not included — the
              decoder says so rather than offering a near match. And many of
              these machines run electronically controlled engines (Perkins, Cummins,
              Deutz, Weichai) that report engine faults as standard SPN/FMI pairs,
              so read the engine plate and decode the engine code above. If you have the
              workshop manual for anything on this list, send it and we will add
              it properly.
            </p>
          </div>
        </section>

        {/* ---------- published code spaces ---------- */}
        <section className="mb-16" aria-labelledby="spaces-heading">
          <h2 id="spaces-heading" className="text-2xl md:text-3xl font-bold mb-4">
            Codes we do not hold, that we can still read
          </h2>
          <div className="max-w-3xl space-y-4 text-gray-300 mb-6">
            <p>
              A curated entry is the best answer, but it is not the only useful
              one. Fault codes are not random — they sit in published,
              structured spaces, and the shape of a code tells you which system
              raised it and often what kind of fault it is.
            </p>
            <p>
              Type a code we hold no record for and the tool will still say what
              it recognises. <strong>P0217</strong> is not in our Kubota table,
              but it is a standard powertrain code in the fuel-and-air-metering
              group, and that is published fact rather than guesswork.
            </p>
          </div>

          <div className="overflow-x-auto mb-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/15">
                  <th className="py-2 pr-4 text-sm uppercase tracking-wider text-gray-500 font-semibold">Code space</th>
                  <th className="py-2 pr-4 text-sm uppercase tracking-wider text-gray-500 font-semibold">Used by</th>
                  <th className="py-2 text-sm uppercase tracking-wider text-gray-500 font-semibold text-right">Numbers</th>
                </tr>
              </thead>
              <tbody>
                {CODE_SPACES.map((c) => (
                  <tr key={c.label} className="border-b border-white/5">
                    <td className="py-3 pr-4 font-semibold text-white">{c.label}</td>
                    <td className="py-3 pr-4 text-sm text-gray-400">{c.brands.join(', ')}</td>
                    <td className="py-3 text-right font-mono text-amber-300">
                      {c.size === null ? 'unbounded' : fmt(c.size)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm text-gray-500 max-w-3xl">
            {fmt(sp.numbersCovered)} code numbers sit inside the{' '}
            {sp.boundedSpaces} spaces whose bounds are published.{' '}
            <strong className="text-gray-400">
              This is structural coverage, not a count of faults we hold
            </strong>{' '}
            — nothing is pre-generated into records, and a classification is
            always shown separately from a verified answer. The other{' '}
            {sp.unboundedSpaces} spaces have no published bound, so no number is
            claimed for them rather than one being estimated.
          </p>
        </section>

        {/* ---------- CTA ---------- */}
        <section className="mb-8">
          <div className="rounded-2xl border border-amber-500/20 bg-white/5 p-6 md:p-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              Code found, machine still down?
            </h2>
            <p className="text-gray-400 max-w-2xl mb-6">
              A code tells you what the ECM detected, not always what failed. Our
              mobile workshop covers all 47 counties and carries diagnostic
              equipment for engine, ECU and hydraulic faults.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/contact"
                className="inline-block bg-amber-500 text-black px-8 py-4 rounded-full font-bold hover:bg-amber-400 transition-colors"
              >
                Request a diagnostic visit
              </Link>
              <a
                href="tel:+254768860665"
                className="inline-block bg-white/10 text-white px-8 py-4 rounded-full font-bold hover:bg-white/20 transition-colors border border-white/20"
              >
                Call +254 768 860 665
              </a>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
