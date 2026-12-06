import type { Metadata } from 'next';
import Link from 'next/link';
import { seoTitle } from '@/lib/seo/pageTitle';
import { INSTRUMENTS, SYSTEM_LABEL, SYSTEM_ORDER, MEASUREMENTS_PATH, MEASUREMENTS_URL, instrumentsForSystem, getInstrument } from '@/lib/measurements';
import { CATEGORY_ROWS, CATEGORY_IMPULSE, KENYA_LICENCE_CLASSES, JOBS, INDEX_SOURCES, INDEX_TITLE, INDEX_DESCRIPTION, INDEX_INTRO } from '@/lib/measurements/overview';
import { SourceList } from '@/components/measurements/InstrumentView';
import { MeasurementIllustration } from '@/components/measurements/illustrations';


export const metadata: Metadata = {
  title: seoTitle(INDEX_TITLE),
  description: INDEX_DESCRIPTION,
  alternates: { canonical: MEASUREMENTS_URL },
  openGraph: { title: INDEX_TITLE, description: INDEX_DESCRIPTION, url: MEASUREMENTS_URL, type: 'website' },
};

const INTRO = INDEX_INTRO;

function H2({ id, children }: { id: string; children: string }) {
  return <h2 id={id} className="text-2xl font-bold text-white mt-14 mb-4 scroll-mt-24">{children}</h2>;
}

export default function MeasurementsIndexPage() {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${MEASUREMENTS_URL}#page`,
        name: 'Measuring correctly: a test instrument reference',
        description: INTRO,
        url: MEASUREMENTS_URL,
        hasPart: INSTRUMENTS.map((i) => ({ '@type': 'TechArticle', headline: i.name, url: `${MEASUREMENTS_URL}/${i.slug}` })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Repair Centre', item: 'https://www.emersoneims.com/repair-centre' },
          { '@type': 'ListItem', position: 2, name: 'Measurements', item: MEASUREMENTS_URL },
        ],
      },
    ],
  };

  return (
    <>
      <script id="measurements-ld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="min-h-screen bg-slate-950">
        <section className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
            <nav aria-label="Breadcrumb" className="text-sm text-slate-400 mb-4">
              <Link href="/repair-centre" className="hover:text-cyan-300">Repair Centre</Link>
            </nav>
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-400 font-semibold mb-3">Measurement reference</p>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">Measuring correctly: a test instrument reference</h1>
            <p className="mt-5 text-lg text-slate-300 max-w-3xl leading-relaxed">{INTRO}</p>
            <p className="mt-4 text-slate-400 max-w-3xl">
              Written for technicians, engineers, students and lecturers. Every number on these pages is either sourced to a named standard clause or manufacturer document, or marked as coming from the equipment nameplate. Where we could not read a standard’s own text, the source list says so.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
          <nav aria-label="On this page" className="mt-8 rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm">
            <ol className="flex flex-wrap gap-x-5 gap-y-1 text-cyan-300">
              <li><a href="#safety">Safety first</a></li>
              <li><a href="#categories">Measurement categories</a></li>
              <li><a href="#kenya">Who may do the work in Kenya</a></li>
              <li><a href="#picker">Instrument picker</a></li>
              <li><a href="#jobs">Which meter for which job</a></li>
              <li><a href="#meter-right">Is the meter right?</a></li>
              <li><a href="#sources">Sources</a></li>
            </ol>
          </nav>

          <H2 id="safety">Safety first</H2>
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-red-500/40 bg-red-500/5 p-5">
              <h3 className="text-lg font-bold text-red-200 mb-2">Isolate, lock off, prove dead</h3>
              <ol className="list-decimal pl-6 space-y-1.5 text-slate-200">
                <li>Identify every source: mains, generator, UPS output, PV array, battery bank, and separately fed control or heater supplies.</li>
                <li>Isolate each one and lock it off with your own padlock and tag. Lock a generator controller in off so it cannot auto-start.</li>
                <li>Prove dead at the point of work with a two-pole voltage tester (IEC 61243-3) in the sequence prove, test, prove (HSE GS38, para 20).</li>
                <li>Test every pair: L-N, L-E, N-E on single phase; ten pairs on three-phase with neutral.</li>
                <li>Wait the maker’s stated discharge time for UPS, inverter and drive capacitors before opening them.</li>
              </ol>
              <p className="mt-3 text-sm">
                <Link href={`${MEASUREMENTS_PATH}/two-pole-voltage-tester`} className="text-cyan-300 hover:underline">The full proving-dead method</Link>
                {' · '}
                <Link href="/repair-centre/safety/safe-isolation-and-proving-dead" className="text-cyan-300 hover:underline">Safe isolation guide</Link>
              </p>
            </section>
            <section className="rounded-xl border border-slate-700 bg-slate-900/50 p-5">
              <h3 className="text-lg font-bold text-white mb-2">Before any live measurement</h3>
              <ul className="list-disc pl-6 space-y-1.5 text-slate-300">
                <li>Is a live measurement necessary? Most fault-finding can be done dead. Live work is for competent persons only, with the site’s permit and a second person where the risk assessment calls for one.</li>
                <li>Meter and leads rated for the measurement category and voltage of the point you will touch.</li>
                <li>GS38-type probes: no more than 4 mm of exposed tip, preferably 2 mm or less, or shrouded; finger guards; fused leads on multimeters used on high-energy circuits.</li>
                <li>Prove the instrument on a known source before and after.</li>
                <li>PPE selected by the site’s risk assessment for the point of work: insulating gloves rated for the voltage, eye and face protection, and arc-rated clothing where the arc-flash assessment requires it.</li>
                <li>A non-contact detector never proves dead (GS38, para 13).</li>
              </ul>
            </section>
          </div>

          <H2 id="categories">Measurement categories: CAT II, III and IV</H2>
          <p className="text-slate-300 leading-relaxed mb-4">
            IEC 61010-2-030 (Annex AA) defines measurement categories for test and measuring circuits; IEC 61010-031 covers probe assemblies and IEC 61010-2-032 current clamps. The category is set by where in the installation you measure: the nearer the source, the more energy a transient or fault can deliver into the meter. A higher voltage rating within a category also means a higher transient withstand.
          </p>
          <div className="grid md:grid-cols-2 gap-5 mb-5">
            <MeasurementIllustration n={1} ill={{ key: 'cat-locations', title: 'Measurement category by location in a Kenyan installation', description: 'Four blocks in a row from the supply: the Kenya Power meter and cut-out (CAT IV), the main switch or generator output breaker (CAT IV), sub-boards, ATS panels, sockets and starters (CAT III), and plug-in equipment (CAT II). Arrows run from the source towards the load.' }} />
            <div className="overflow-x-auto rounded-xl border border-slate-700">
              <table className="w-full text-sm text-left">
                <caption className="text-left p-3 text-slate-400">Peak impulse transient withstand (Fluke, ABCs of multimeter safety)</caption>
                <thead className="bg-slate-900 text-slate-300"><tr><th scope="col" className="p-3">Rating</th><th scope="col" className="p-3">Peak impulse</th></tr></thead>
                <tbody>
                  {CATEGORY_IMPULSE.map((r) => (
                    <tr key={r.rating} className="border-t border-slate-800"><td className="p-3 text-slate-200">{r.rating}</td><td className="p-3 text-slate-300">{`${r.impulseV.toLocaleString('en-GB')} V`}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-900 text-slate-300">
                <tr><th scope="col" className="p-3">Category</th><th scope="col" className="p-3">Where (HSE GS38; Hioki)</th><th scope="col" className="p-3">In a Kenyan installation</th></tr>
              </thead>
              <tbody>
                {CATEGORY_ROWS.map((r) => (
                  <tr key={r.cat} className="border-t border-slate-800 align-top">
                    <td className="p-3 font-bold text-white">{r.cat}</td>
                    <td className="p-3 text-slate-300">{r.where}</td>
                    <td className="p-3 text-slate-300">{r.kenya}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-slate-400 mt-3">
            The Kenyan column is our application of the definitions. Note that socket-outlets of the fixed installation are CAT III; CAT II is the equipment side of the plug. PV arrays and battery banks are DC sources outside these mains categories: the meter needs a DC voltage rating above the highest voltage present, which for PV is the open-circuit voltage on the coldest morning.
          </p>

          <H2 id="kenya">Who may do the work in Kenya</H2>
          <p className="text-slate-300 leading-relaxed mb-4">
            Electrical installation work in Kenya is regulated by the Energy and Petroleum Regulatory Authority (EPRA) under the Energy Act, 2019. The gazetted rules we could find are the Electric Power (Electrical Installation Work) Rules, 2006 (Legal Notice No. 115 of 2006), published by EPRA. Rule 5 sets the classes of electrical worker licence:
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-700 mb-4">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-900 text-slate-300"><tr><th scope="col" className="p-3">Class</th><th scope="col" className="p-3">Scope (summary of Rule 5)</th></tr></thead>
              <tbody>
                {KENYA_LICENCE_CLASSES.map((c) => (
                  <tr key={c.cls} className="border-t border-slate-800"><td className="p-3 font-bold text-white">{c.cls}</td><td className="p-3 text-slate-300">{c.scope}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-slate-400 text-sm">
            In April 2025 EPRA consulted on draft Energy (Electricity Supply and Installation Work) Regulations, 2025. We found no gazetted version as of December 2026; check EPRA for the current position before relying on this summary.
          </p>

          <H2 id="picker">Instrument picker</H2>
          <p className="text-slate-300 mb-4">Choose the system you are working on. Each instrument page has a procedure for that system.</p>
          <div className="space-y-5">
            {SYSTEM_ORDER.map((sys) => (
              <section key={sys} className="rounded-xl border border-slate-700 bg-slate-900/40 p-4">
                <h3 className="text-lg font-semibold text-cyan-300 mb-3">{SYSTEM_LABEL[sys]}</h3>
                <ul className="flex flex-wrap gap-2">
                  {instrumentsForSystem(sys).map((i) => (
                    <li key={i.slug}>
                      <Link href={`${MEASUREMENTS_PATH}/${i.slug}`} className="inline-block text-sm px-3 py-1.5 rounded-lg border border-slate-600 text-slate-200 hover:border-cyan-500">{i.name}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {INSTRUMENTS.map((i) => (
              <Link key={i.slug} href={`${MEASUREMENTS_PATH}/${i.slug}`} className="block rounded-xl border border-slate-700 bg-slate-900/50 p-5 hover:border-cyan-500/60">
                <h3 className="text-lg font-bold text-white mb-1">{i.name}</h3>
                <p className="text-sm text-slate-400">{i.measures.join('; ')}</p>
              </Link>
            ))}
          </div>

          <H2 id="jobs">Which meter for which job</H2>
          <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-900 text-slate-300">
                <tr><th scope="col" className="p-3">System</th><th scope="col" className="p-3">Job</th><th scope="col" className="p-3">Instrument</th><th scope="col" className="p-3">Key point</th></tr>
              </thead>
              <tbody>
                {JOBS.map((j) => (
                  <tr key={`${j.system}-${j.job}`} className="border-t border-slate-800 align-top">
                    <td className="p-3 text-slate-400">{SYSTEM_LABEL[j.system]}</td>
                    <td className="p-3 text-slate-200">{j.job}</td>
                    <td className="p-3">
                      {j.instruments.map((slug) => (
                        <Link key={slug} href={`${MEASUREMENTS_PATH}/${slug}`} className="block text-cyan-300 hover:underline">{getInstrument(slug)?.short}</Link>
                      ))}
                    </td>
                    <td className="p-3 text-slate-300">{j.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <H2 id="meter-right">Is the meter itself right?</H2>
          <div className="space-y-3 text-slate-300 leading-relaxed">
            <p>Every instrument page has its own checks. The principles are common:</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Prove it on a known source before and after use. For a voltage tester that is a proving unit; for a multimeter, a known supply or reference; for an insulation tester, open-lead, shorted-lead and known-resistor checks.</li>
              <li>Check the leads: short them on the resistance range and null the lead resistance.</li>
              <li>Replace the battery at the first low-battery indication.</li>
              <li>Compare two instruments on the same stable quantity. A disagreement larger than their two specifications combined means one is wrong.</li>
              <li>Calibrate with traceability to national standards, at a laboratory accredited to ISO/IEC 17025. In Kenya, KENAS (Kenya Accreditation Service) accredits calibration laboratories and is a signatory of the ILAC mutual recognition arrangement for calibration; KEBS operates electrical metrology laboratories. Ask the laboratory whether your instrument type is within its accredited scope.</li>
              <li>There is no universal calibration interval. ILAC-G24 / OIML D10 says there is no single best practice; set an initial interval in your own quality system and adjust it from the instrument’s calibration history.</li>
            </ul>
            <p>
              A specification such as ±(1.0 % of reading + 3 digits) gives the limits of error, not the error. The GUM (JCGM 100:2008, 4.3.7) treats such limits as a rectangular distribution: standard uncertainty u = a/√3. Multiplying by k = 2 gives an interval of about 95 % confidence (6.3.3). Each instrument page works one example with that instrument’s numbers.
            </p>
          </div>

          <H2 id="more">Related</H2>
          <ul className="grid sm:grid-cols-2 gap-3">
            <li><Link href="/repair-centre/testing-tools/test-instruments-and-measurement-errors" className="block rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-slate-200 hover:border-cyan-500/60">Test instruments and measurement errors</Link></li>
            <li><Link href="/repair-centre/testing-tools/insulation-testing-protecting-electronics" className="block rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-slate-200 hover:border-cyan-500/60">Insulation testing without damaging electronics</Link></li>
            <li><Link href="/repair-centre/testing-tools" className="block rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-slate-200 hover:border-cyan-500/60">Testing tools hub</Link></li>
            <li><Link href="/repair-centre" className="block rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-slate-200 hover:border-cyan-500/60">Repair Centre</Link></li>
          </ul>

          <H2 id="sources">Sources for this page</H2>
          <SourceList ids={INDEX_SOURCES} />
        </div>
      </div>
    </>
  );
}
