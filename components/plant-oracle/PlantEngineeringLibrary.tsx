/**
 * Plant Oracle engineering library (2026-12-12), server-rendered.
 *
 * Everything here is in the HTML so it reads without JavaScript and without a
 * signal once the page is cached: drawings, engine code sets by make, Chinese
 * machine makes, diagnosis without a scanner, worked formulas and part
 * identification. Drawings are <img> files (lazy) to keep the HTML small.
 *
 * Worked-example numbers are COMPUTED from lib/plant-oracle/hydraulics.ts at
 * build time, and hand-checked in __tests__/plant-oracle-library.test.ts.
 * No dealer or supplier is named anywhere in this file (owner, 2026-12-12).
 */
import { DRAWINGS, DRAWING_GROUPS, drawingSrc } from '@/lib/plant-oracle/drawings';
import { allEngineMakes, ENGINE_SOURCES, engineStats, ENGINE_FAMILIES_IN_MACHINE_LISTS } from '@/lib/plant-oracle/engineCodes';
import { OEM_FAULT_CODES } from '@/lib/plant-oracle/oemFaultCodes';
import { SPN_TABLE, FMI_TABLE } from '@/lib/plant-oracle/j1939';
import { CHINESE_MAKES, PLATE_FIRST_STEPS, CHINESE_ENGINE_ROUTES } from '@/lib/plant-oracle/chineseMakes';
import { WORKED_EXAMPLES, PART_ID_RULES, NO_PUBLIC_LIST_MAKES } from '@/lib/plant-oracle/learning';

function fmt(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const H2 = 'text-2xl md:text-3xl font-bold mb-4';
const CARD = 'rounded-lg border border-white/10 p-4';

export default function PlantEngineeringLibrary() {
  const makes = allEngineMakes();
  const familyCodes = OEM_FAULT_CODES.filter((r) => ENGINE_FAMILIES_IN_MACHINE_LISTS.some((f) => f.brand === r.brand && f.family === r.family)).length;
  const st = engineStats();
  const sources = Object.entries(ENGINE_SOURCES);

  return (
    <div className="text-gray-300">
      {/* ---------- drawings ---------- */}
      <section id="engineering-drawings" className="mb-16" aria-labelledby="drawings-heading">
        <h2 id="drawings-heading" className={H2}>Engineering drawings: engines, hydraulics, gears, greasing and repair stages</h2>
        <p className="max-w-3xl mb-6">
          {DRAWINGS.length} original drawings, simplified and not to scale. They teach how each system works, where it is tested and in
          what order a job is done. Values that differ between machines (pressures, torques, intervals, clearances) always come from the
          manual for that machine, and the drawings say so where it matters.
        </p>
        {DRAWING_GROUPS.map((g, gi) => {
          const items = DRAWINGS.filter((d) => d.group === g.id);
          return (
            <details key={g.id} className="mb-4 rounded-xl border border-white/10 bg-white/5" open={gi === 0}>
              <summary className="cursor-pointer select-none px-4 py-3 text-lg font-semibold text-white">
                {g.title} <span className="text-sm font-normal text-gray-400">({items.length})</span>
              </summary>
              <div className="px-4 pb-4">
                <p className="mb-4 text-sm text-gray-400">{g.intro}</p>
                <div className="space-y-6">
                  {items.map((d) => (
                    <figure key={d.file} id={`drawing-${d.file}`}>
                      <a href={drawingSrc(d)} target="_blank" rel="noopener" title="Open full size">
                        <img src={drawingSrc(d)} alt={d.alt} width={d.width} height={d.height} loading="lazy" decoding="async" className="w-full h-auto rounded-lg" />
                      </a>
                      <figcaption className="mt-2 text-sm"><strong className="text-white">{d.title}.</strong> {d.alt}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </details>
          );
        })}
      </section>

      {/* ---------- engine codes by make ---------- */}
      <section id="engine-makes" className="mb-16" aria-labelledby="engine-makes-heading">
        <h2 id="engine-makes-heading" className={H2}>Engine fault codes by make</h2>
        <p className="max-w-3xl mb-4">
          {fmt(st.codes)} engine fault codes in {st.sets} code sets from {st.makes} engine makes, each row taken from a list the engine
          maker or a machine maker has published (sources below). {fmt(st.withSpn)} carry an SPN and FMI, and {fmt(st.withBlink)} carry a
          blink (flash) code, so they can be read from the warning lamp without a scanner. Type the code, the SPN and FMI, or the blink
          number into the search at the top of the page.
        </p>
        <p className="max-w-3xl mb-4">
          On top of these, the machine-maker list holds {fmt(familyCodes)} more engine codes: John Deere PowerTech (shown by Deere as
          SPN.FMI, for example 000100.01 = SPN 100, FMI 1, which the search and decoder also read when you type 100-1) and Kubota V-series
          common-rail P-codes. They are listed with their engine make below.
        </p>
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/15 text-gray-500 uppercase tracking-wider">
                <th className="py-2 pr-4">Engine make</th>
                <th className="py-2 pr-4 text-right">Codes</th>
                <th className="py-2">Code sets (controller or engine family)</th>
              </tr>
            </thead>
            <tbody>
              {makes.map((m) => (
                <tr key={m.make} className="border-b border-white/5">
                  <td className="py-2 pr-4 font-semibold text-white whitespace-nowrap">{m.make}</td>
                  <td className="py-2 pr-4 text-right font-mono text-amber-300">{fmt(m.codes)}</td>
                  <td className="py-2 text-gray-400">{m.sets.map((s) => `${s.label} (${fmt(s.codes)})`).join('; ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={`${CARD} mb-6`}>
          <h3 className="font-semibold text-white mb-2">Makes with no public code list: still decoded</h3>
          <ul className="list-disc pl-5 space-y-2 text-sm">
            {NO_PUBLIC_LIST_MAKES.map((n) => (
              <li key={n.make}><strong className="text-white">{n.make}:</strong> {n.how}</li>
            ))}
          </ul>
        </div>
        <h3 className="font-semibold text-white mb-2">Sources for the engine code lists</h3>
        <ul className="text-sm space-y-1 mb-2">
          {sources.map(([label, s]) => (
            <li key={label}>
              <span className="text-white">{label}:</span>{' '}
              <a href={s.url} className="text-amber-300 underline break-all" target="_blank" rel="noopener noreferrer">{s.title}</a>{' '}
              <span className="text-gray-500">({s.publisher})</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-gray-500 max-w-3xl">
          Code numbers, SPNs and FMIs are identifiers and are reproduced as published. Failure wording follows the SAE J1939 FMI meanings;
          the &ldquo;what to check&rdquo; steps are our own, written per failure type. Not affiliated with or endorsed by any manufacturer.
        </p>
      </section>

      {/* ---------- Chinese makes ---------- */}
      <section id="chinese-makes" className="mb-16" aria-labelledby="chinese-heading">
        <h2 id="chinese-heading" className={H2}>Chinese machines common in Kenya: XCMG, SANY, LiuGong, SDLG, Shantui, Zoomlion, Lonking</h2>
        <p className="max-w-3xl mb-4">
          The same Chinese model is built with different engines for different markets and years, so a table saying &ldquo;this model has
          that engine&rdquo; would be wrong for some machines here. The method that is always right:
        </p>
        <ol className="list-decimal pl-5 space-y-2 max-w-3xl mb-6">
          {PLATE_FIRST_STEPS.map((s) => <li key={s}>{s}</li>)}
        </ol>
        <div className="grid gap-4 md:grid-cols-2 mb-6">
          {CHINESE_MAKES.map((c) => (
            <div key={c.brand} className={CARD}>
              <h3 className="text-lg font-semibold text-white mb-1">{c.brand}</h3>
              <p className="text-sm text-gray-400 mb-2">{c.machines.join(', ')}</p>
              <p className="text-sm mb-2"><span className="text-white">Engines found in these machines:</span> {c.enginesSeen.join(', ')}.</p>
              {c.examples.map((e) => (
                <p key={e.model} className="text-sm mb-2">
                  <span className="text-white">Example, {e.model}:</span> {e.engine}. {e.note}{' '}
                  <a href={e.url} className="text-amber-300 underline" target="_blank" rel="noopener noreferrer">Source: {e.source}</a>
                </p>
              ))}
              <p className="text-sm mb-1"><span className="text-white">Machine codes:</span> {c.machineCodes}</p>
              <p className="text-sm"><span className="text-white">Reading the code:</span> {c.readCodes}</p>
            </div>
          ))}
        </div>
        <h3 className="font-semibold text-white mb-2">Where each engine&apos;s codes are in this tool</h3>
        <ul className="list-disc pl-5 space-y-1 text-sm max-w-3xl">
          {CHINESE_ENGINE_ROUTES.map((r) => <li key={r.engine}><strong className="text-white">{r.engine}:</strong> {r.route}</li>)}
        </ul>
      </section>

      {/* ---------- no scanner ---------- */}
      <section id="no-scanner" className="mb-16" aria-labelledby="noscan-heading">
        <h2 id="noscan-heading" className={H2}>No diagnostic scanner? Diagnose with a lamp, a meter and gauges</h2>
        <p className="max-w-3xl mb-4">
          A technician on a remote site with no scanner is not stuck. This page saves itself on your phone the first time it loads, so the
          code search, the decoder, the console and these drawings keep working with no signal.
        </p>
        <div className="grid gap-4 md:grid-cols-3 text-sm">
          <div className={CARD}>
            <h3 className="font-semibold text-white mb-2">1. Read the warning lamp</h3>
            <p>Many engines flash their stored codes on the engine warning or diagnostic lamp. Deutz EMR4, Hino common-rail and Mitsubishi 4M50 flash codes are in the search: count the flashes and type the number. How the digits are flashed (and how to start the flashing, often a diagnostic switch or connector) is shown in the operator&apos;s manual for the engine.</p>
          </div>
          <div className={CARD}>
            <h3 className="font-semibold text-white mb-2">2. Test the sensor with a meter</h3>
            <p>A code names the circuit. With a multimeter, check the 5 V reference, the signal and the ground at the sensor plug, and the wiring back to the controller, as drawn in <a href="#engineering-drawings" className="text-amber-300 underline">Testing engine sensors with a multimeter</a> (engine systems drawings). The &ldquo;what to check&rdquo; steps on every code result follow the same order.</p>
          </div>
          <div className={CARD}>
            <h3 className="font-semibold text-white mb-2">3. Measure the machine</h3>
            <p>Mechanical faults store no code at all. The <a href="#diagnostic-console" className="text-amber-300 underline">diagnostic console</a> takes gauge readings (pump and relief pressure, cycle times, drift, boost, fuel supply, battery) and ranks the likely causes, then downloads a report you can send.</p>
          </div>
        </div>
      </section>

      {/* ---------- learning ---------- */}
      <section id="learn" className="mb-16" aria-labelledby="learn-heading">
        <h2 id="learn-heading" className={H2}>For students and lecturers: the formulas behind the tests, worked</h2>
        <p className="max-w-3xl mb-4">
          Each example is computed by the same code that runs the hydraulic simulator on this page, so the numbers here and the tool always
          agree. Units are the ones used on Kenyan sites and in most manuals: bar, L/min, mm, kW.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {WORKED_EXAMPLES.map((w) => (
            <div key={w.id} className={CARD} id={`learn-${w.id}`}>
              <h3 className="font-semibold text-white mb-1">{w.title}</h3>
              <p className="font-mono text-amber-300 text-sm mb-2">{w.formula}</p>
              <p className="text-sm mb-1">{w.given}</p>
              <p className="font-mono text-sm text-gray-200 mb-1">{w.working}</p>
              <p className="text-sm text-gray-400">{w.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- parts ---------- */}
      <section id="parts" className="mb-16" aria-labelledby="parts-heading">
        <h2 id="parts-heading" className={H2}>Parts and part numbers: identifying the right part</h2>
        <p className="max-w-3xl mb-4">
          A maker&apos;s part number belongs to one machine serial range, and the same part on two machines of one model can differ. So
          this tool does not print maker part numbers it cannot prove. It shows how to get the right number and how to read the numbers that
          are standard across all makers:
        </p>
        <ol className="list-decimal pl-5 space-y-2 max-w-3xl mb-6 text-sm">
          <li>Read the machine serial number (frame plate) and the engine serial number (engine plate). Parts books are arranged by serial range.</li>
          <li>Look on the old part: most filters, hoses, seals kits, bearings and electrical parts carry a printed or stamped number.</li>
          <li>Find the part in the parts book for that serial number (the exploded drawing gives the item number, the list gives the part number).</li>
          <li>For standard parts, the code itself tells you the size, as below. Measure the old part to confirm before you order.</li>
        </ol>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          {PART_ID_RULES.map((r) => (
            <div key={r.title} className={CARD}>
              <h3 className="font-semibold text-white mb-1">{r.title}</h3>
              <p className="mb-1">{r.rule}</p>
              <p className="text-gray-400">{r.example}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- common codes reference (on this page, not thin separate pages) ---------- */}
      <section id="common-codes" className="mb-16" aria-labelledby="common-codes-heading">
        <h2 id="common-codes-heading" className={H2}>Common engine codes: SPN and FMI reference</h2>
        <p className="mb-4 max-w-3xl text-gray-300">
          Most engine codes on modern plant follow SAE J1939: the SPN says what is measured, the FMI says what is wrong with it. Read the two
          tables together (for example SPN 100 FMI 1 = engine oil pressure, genuinely far too low). The decoder at the top of the page does
          this for any pair; a code shown only by its maker&apos;s own number is in the search.
        </p>
        <div className="grid gap-6 lg:grid-cols-2 text-sm">
          <div className={CARD}>
            <table className="w-full">
              <caption className="mb-2 text-left font-semibold text-white">Common SPNs (what is measured)</caption>
              <thead><tr className="text-left text-xs text-gray-400"><th scope="col">SPN</th><th scope="col">Parameter</th></tr></thead>
              <tbody>{[...SPN_TABLE].sort((a, b) => a.spn - b.spn).map((r) => <tr key={r.spn} className="border-t border-white/10"><td className="pr-3 font-mono">{r.spn}</td><td>{r.name}</td></tr>)}</tbody>
            </table>
          </div>
          <div className={CARD}>
            <table className="w-full">
              <caption className="mb-2 text-left font-semibold text-white">FMI (what is wrong with it)</caption>
              <thead><tr className="text-left text-xs text-gray-400"><th scope="col">FMI</th><th scope="col">Meaning</th></tr></thead>
              <tbody>{FMI_TABLE.map((r) => <tr key={r.fmi} className="border-t border-white/10 align-top"><td className="pr-3 font-mono">{r.fmi}</td><td><span className="text-white">{r.meaning}.</span> <span className="text-gray-400">{r.plain}</span></td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
