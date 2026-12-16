/*
 * /generators/used: server component (2026-12-06).
 *
 * Measured on the r8 preview, this page sent 549 words to a crawler: the stock cards and three checks.
 * The animated part (hero, slide gallery, per-unit photo galleries) moved unchanged to
 * components/generators/used/UsedGeneratorsClient.tsx; this file reads the stock list on the server and
 * adds the buyer's guide below it as server HTML.
 *
 * Every statement is from an owner-confirmed source: used makes are sold used and inspected; two-year
 * warranty on every generator sold, cover per unit on its quotation (lib/inventory/usedGeneratorStock.ts);
 * six months on later repairs and services; VOLTKA is the only make sold new. Nothing here states a price,
 * an hour figure or a test result for any unit; those come only from the stock list.
 */
import Link from 'next/link';
import SheetSection from '@/components/reference/SheetSection';
import UsedGeneratorsClient from '@/components/generators/used/UsedGeneratorsClient';
import { publishableStock, USED_WARRANTY_TERM } from '@/lib/inventory/usedGeneratorStock';
import { confirmedSpan, kesMillions } from '@/lib/pricing/voltkaConfirmedPrices';
import { AFTER_SALES_FACTS, CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';
import { UsedProcessDiagram } from '@/components/generators/sales/SalesDiagrams';

const SPAN = confirmedSpan();

const COMPARE: [string, string, string][] = [
  ['Make', 'VOLTKA, on a Cummins engine', 'Cummins, Perkins, Caterpillar, Volvo Penta and other makes, as stock allows'],
  ['Sizes', '10 to 3000 kVA, to order', 'Whatever is in stock that week; ask for the current list'],
  ['Price', `Published for ${SPAN.minKva}–${SPAN.maxKva} kVA (${kesMillions(SPAN.lowKes)} to ${kesMillions(SPAN.highKes)}, excl. VAT); other sizes quoted`, 'Per unit, on request'],
  ['History', 'None: a new set', 'Hour-meter reading and the records that came with the unit'],
  ['Warranty', '2 years, plus a free first service', `${USED_WARRANTY_TERM}, with the cover for that unit written on its quotation`],
  ['Best for', 'Long service life, a known start, a size we may not have used', 'A tighter budget, or a set needed from stock'],
];

const CHECKS: { title: string; text: string; tag: string }[] = [
  { tag: 'Engine', title: 'Hours and records', text: 'The hour-meter reading means most when the service record agrees with it. A set with high hours and a full record is often a better buy than one with low hours and no history at all.' },
  { tag: 'Engine', title: 'Signs of wear', text: 'Blow-by from the crankcase breather, blue or white smoke once warm, oil in the coolant or coolant in the oil, and fresh paint over an engine that should show its age.' },
  { tag: 'Alternator', title: 'Insulation and output', text: 'An insulation-resistance (megger) reading on the windings, a steady voltage under load and an AVR that holds it. Damp windings can often be dried or rewound; ask which applies.' },
  { tag: 'Controls', title: 'Controller and protection', text: 'The controller should start, stop and shut the set down on its protections: low oil pressure, high temperature, overspeed. The output breaker must suit the cable and the load.' },
  { tag: 'Plate', title: 'Rating plate', text: 'Prime and standby kVA, voltage, phase, frequency and year. A set with no plate, or a plate that does not match the engine and alternator inside, is a question to ask before anything else.' },
  { tag: 'Enclosure', title: 'Canopy, tank and base', text: 'Rust at the base frame and the fuel tank, the state of the acoustic lining, door seals and louvres. These are cheap to judge on sight and expensive to fix later.' },
];

const MAKES: { name: string; href: string; text: string }[] = [
  { name: 'Cummins', href: '/generators/cummins', text: 'The same engine family as VOLTKA, so parts and know-how carry straight across.' },
  { name: 'Perkins and FG Wilson', href: '/generators/perkins', text: 'Perkins engines power many FG Wilson and other assembled sets found in Kenya.' },
  { name: 'Caterpillar and Olympian', href: '/generators/caterpillar', text: 'Olympian sets from the Caterpillar family, such as the GEP models on our stock list.' },
  { name: 'Volvo Penta', href: '/generators/volvo-penta', text: 'Electronically governed engines in sets from several assemblers.' },
];

const FAQS: Faq[] = [
  { q: 'Do used generators come with a warranty?', a: 'Yes. Every generator we sell, new or used, carries a two-year warranty. On a used set, what it covers depends on the condition of that machine, so the cover is written on the quotation and invoice for that unit.' },
  { q: 'Can I see the set before I buy it?', a: 'Yes. Ask for the unit by its stock number and arrange a visit to our Nairobi warehouse. We can also send more photographs, the hour-meter reading with the date it was read and, where a test has been run, the load-test report.' },
  { q: 'Why are used prices not published?', a: 'Used stock changes from week to week and every unit is priced on its own condition, so a published list would be out of date. Ask for the current list and every unit on it comes with its price.' },
  { q: 'Do you sell new Perkins, Caterpillar or Volvo Penta generators?', a: 'No. VOLTKA, on a Cummins engine, is the only make we sell new. Other makes we sell used, after inspection, and we service and repair every make.' },
  { q: 'Can you deliver and install a used set?', a: 'Yes. Delivery, installation, cabling and the automatic transfer switch are quoted per unit and per site, anywhere in Kenya, on the same written quotation.' },
  { q: 'What if the used set I want is the wrong size?', a: 'Say what must run and we will tell you whether a unit in stock fits. If none does, we will say so and quote a VOLTKA set of the right size instead.' },
];

export default function UsedGeneratorsPage() {
  const stock = publishableStock();
  return (
    <>
      <UsedGeneratorsClient stock={stock} />

      <div className="bg-gradient-to-b from-black via-gray-950 to-black">
        <SalesSection
          id="new-or-used"
          eyebrow="Before you choose"
          title="New VOLTKA or a used set?"
          lead="Both carry the same two-year warranty from us. The difference is what you know about the machine on day one, and what is available in the size you need."
        >
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[620px] text-left text-gray-200">
              <caption className="sr-only">Comparison of a new VOLTKA generator and a used generator from EmersonEIMS</caption>
              <thead className="bg-white/5 text-sm uppercase tracking-wider text-gray-400">
                <tr>
                  <th scope="col" className="px-5 py-3"> </th>
                  <th scope="col" className="px-5 py-3">New VOLTKA</th>
                  <th scope="col" className="px-5 py-3">Used set</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([k, a, b]) => (
                  <tr key={k} className="border-t border-white/5 align-top">
                    <th scope="row" className="px-5 py-3 font-semibold text-white">{k}</th>
                    <td className="px-5 py-3">{a}</td>
                    <td className="px-5 py-3">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-gray-400">
            See the <Link href="/voltka" className="text-amber-400 underline">VOLTKA range and prices</Link>.
          </p>
        </SalesSection>

        <SalesSection
          id="process"
          eyebrow="How we sell used"
          title="From intake to handover, one machine at a time"
          tone="raised"
          lead="A used set is only as good as what is known about it. Each unit we sell has its own stock number, and everything we know about it is written down before it is offered."
        >
          <UsedProcessDiagram />
          <div className="mt-8 grid gap-6 md:grid-cols-2 text-gray-300">
            <p>
              Every used set is inspected before sale: engine, alternator, controls, cooling and fuel system. What the inspection finds is
              serviced or repaired in our own workshop, where we also carry out{' '}
              <Link href="/generators/workshop-services" className="text-amber-400 underline">engine and alternator rebuilds</Link> and{' '}
              <Link href="/services/motor-rewinding" className="text-amber-400 underline">rewinding</Link>.
            </p>
            <p>
              Where a load test has been run on a unit, the report goes with it: the load applied, how long, and the voltage, frequency and
              temperatures recorded. Where none has been run yet, ask for one before you decide. The quotation then states the rating,
              the hours, the price and what the two-year warranty covers on that unit.
            </p>
          </div>
        </SalesSection>

        <SalesSection
          id="checks"
          eyebrow="Buyer's guide"
          title="How to judge any used generator"
          lead="From us or from anyone else. These are the things our engineers look at first, and the questions worth asking about any unit you are offered."
        >
          <CardGrid items={CHECKS} />
        </SalesSection>

        <SalesSection id="makes" eyebrow="Makes" title="Used sets by make" tone="raised">
          <div className="grid gap-5 md:grid-cols-2">
            {MAKES.map((m) => (
              <Link key={m.name} href={m.href} className="rounded-2xl border border-white/10 bg-gray-950/70 p-6 transition hover:border-amber-400/50">
                <h3 className="mb-2 text-lg font-semibold text-white">Used {m.name} generators</h3>
                <p className="text-gray-400">{m.text}</p>
              </Link>
            ))}
          </div>
        </SalesSection>

        <SalesSection
          id="install"
          eyebrow="Getting it running"
          title="Sizing, delivery, installation and changeover"
          lead="A used set has to be sized as carefully as a new one: on what must run together and on the starting surge of the largest motor."
        >
          <div className="grid gap-6 md:grid-cols-3 text-gray-300">
            <p>
              <strong className="text-white">Sizing.</strong> The method is the same for new and used; it is set out step by step on the{' '}
              <Link href="/voltka#sizing" className="text-amber-400 underline">VOLTKA sizing guide</Link>, and the{' '}
              <Link href="/calculators" className="text-amber-400 underline">calculators</Link> give a first figure.
            </p>
            <p>
              <strong className="text-white">Delivery and installation.</strong> Quoted per unit and site, in any county. See{' '}
              <Link href="/generators/installation" className="text-amber-400 underline">generator installation</Link>.
            </p>
            <p>
              <strong className="text-white">Changeover.</strong> An{' '}
              <Link href="/services/ats-changeover" className="text-amber-400 underline">automatic transfer switch</Link> starts the set and
              takes the load when the mains fail, sized to your main switchboard.
            </p>
          </div>
        </SalesSection>

        <SalesSection id="after-sales" eyebrow="After you buy" title="Warranty and support" tone="raised">
          <ul className="grid gap-4 md:grid-cols-2">
            {[AFTER_SALES_FACTS.warranty, AFTER_SALES_FACTS.repairs, AFTER_SALES_FACTS.network, AFTER_SALES_FACTS.response].map((f) => (
              <li key={f} className="flex gap-3 rounded-xl border border-white/10 bg-gray-950/70 p-5 text-gray-300">
                <span className="text-amber-400" aria-hidden="true">✓</span>
                {f}.
              </li>
            ))}
          </ul>
          <p className="mt-6 text-gray-400">
            Parts for the makes we sell are in the <Link href="/generators/spare-parts" className="text-amber-400 underline">spare parts catalogue</Link>.
            Full terms: <Link href="/warranty" className="text-amber-400 underline">warranty</Link>.
          </p>
        </SalesSection>

        <SheetSection id="used-installation" title="What goes around a used set when it is installed"
          intro="A used generator is only as reliable as its installation: a canopy that keeps it cool and within the noise limits, a changeover panel that brings it on when the mains fails, and a fuel day tank that keeps it running. Each drawing comes with the formula and a worked example."
          sheets={['canopy', 'ats', 'daytank']} />

        <FaqBlock id="faq" title="Used generator questions, answered" faqs={FAQS} withSchema />

        <SalesCta
          title="Ask for this week's used stock list"
          text="Every unit on the list comes with its make, rating, hours, price and the warranty cover for that machine."
          message="Hello EmersonEIMS, please send your current used-generator stock list."
          quoteHref="/contact?type=used-stock-list"
        />
      </div>
    </>
  );
}
