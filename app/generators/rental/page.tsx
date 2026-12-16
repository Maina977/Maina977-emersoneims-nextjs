/*
 * /generators/rental — server page, 2026-12-06.
 *
 * Replaces the former 'use client' page (components/generators/retired-client-pages/RentalPageClient.tsx,
 * moved with git mv). That page published daily, weekly and monthly KSh ranges, a model list with brands,
 * noise, weights and dimensions, and deposit and payment terms, none of which had an owner confirmation or a
 * source; see the README beside it. What stays is what the route's own metadata already states: rental from
 * 7.5 kVA to 2 MVA, in all 47 counties, for events, construction and emergencies, with delivery time
 * confirmed at booking (lib/business/deliveryTime.ts). Rates are quoted when you book.
 * Metadata stays in layout.tsx (pinned by the content-safety snapshot and health-a11y-seo tests).
 */
import Image from 'next/image';
import Link from 'next/link';
import SheetSection from '@/components/reference/SheetSection';
import { RENTAL_DELIVERY } from '@/lib/business/deliveryTime';
import { CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';
import { RentalFlowDiagram, RentLeaseBuyDiagram } from '@/components/generators/guides/GuideDiagrams';

const USES = [
  { title: 'Events and functions', text: 'Weddings, conferences, concerts and church events. A silent set placed away from the guests, with cabling run safely to the stage, kitchen and lighting.' },
  { title: 'Construction sites', text: 'Power for site offices, welding, pumps and small plant before the permanent supply is connected, moved as the site moves.' },
  { title: 'Breakdown cover', text: 'A temporary set while your own generator is repaired or overhauled, so a hospital, factory or school is not left without standby power.' },
  { title: 'Planned outages and tests', text: 'Cover during a mains shutdown, a switchboard upgrade or a load test, connected through a changeover so the building switches cleanly.' },
];

const SIZING = [
  { title: '1. List what must run', text: 'Lights, sockets, fridges, pumps, motors, air conditioners, sound and kitchen equipment. Use the rating plate on each item, in watts or amps.' },
  { title: '2. Add the starting surge', text: 'Motors, compressors and pumps draw several times their running current for a moment when they start. The set must carry that surge, or it stalls or trips.' },
  { title: '3. Check phase and voltage', text: 'Most homes and small venues are single phase. Three-phase motors and large venues need a three-phase set.' },
  { title: '4. Leave headroom', text: 'A set running near its full rating for hours wears faster and has nothing left for a surge. Plan for margin, especially for long events.' },
];

const SAFETY = [
  'The set is connected through a changeover switch or a dedicated distribution board, never by back-feeding a socket.',
  'It stands outdoors or in a ventilated space, with the exhaust pointing away from people, windows and air intakes.',
  'The frame is earthed and the cables are rated for the load, protected where people walk and drive.',
  'Refuelling is done with the set stopped and cool, away from ignition sources.',
];

const FAQS: Faq[] = [
  {
    q: 'What sizes can I rent?',
    a: 'From 7.5 kVA, enough for a home or small office, up to 2 MVA for large sites. If you are not sure which size you need, give us the list of equipment and we size it.',
  },
  {
    q: 'How much does it cost to rent a generator?',
    a: 'It depends on the size, the period, the distance to your site and the hours it will run. We quote a written price when you book, with delivery, connection and collection shown separately.',
  },
  {
    q: 'How quickly can you deliver?',
    a: `${RENTAL_DELIVERY} Call the 24-hour line for breakdown cover.`,
  },
  {
    q: 'Who provides the fuel?',
    a: 'That is set in the rental agreement before delivery. Either way, the fuel level is recorded at delivery and at collection, so use is clear on both sides.',
  },
  {
    q: 'Do you deliver outside Nairobi?',
    a: 'Yes, to all 47 counties. Our mobile workshops and partner workshops also support the set while it is on hire.',
  },
  {
    q: 'What if the rented set develops a fault?',
    a: 'Call the 24-hour line and our engineers attend. How faults on a hired set are handled is set out in the agreement.',
  },
];

export default function GeneratorRentalPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-950 to-black">
      <section className="relative overflow-hidden py-20">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
              7.5 kVA to 2 MVA · all 47 counties · 24-hour line
            </p>
            <h1 className="mb-6 text-4xl font-bold text-white md:text-6xl">Generator Rental Kenya</h1>
            <p className="mb-4 text-lg leading-relaxed text-gray-300">
              Diesel generators for hire for events, construction sites, breakdown cover and planned outages. We size
              the set to what you need to run, deliver it, connect it safely and collect it at the end of the hire.
            </p>
            <p className="mb-8 text-gray-400">{RENTAL_DELIVERY}</p>
            <div className="flex flex-wrap gap-3">
              <a href="#size" className="rounded-lg bg-amber-500 px-6 py-3 font-bold text-black hover:bg-amber-400">Size your rental</a>
              <a href="#quote" className="rounded-lg border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10">Ask for a quotation</a>
            </div>
          </div>
          <figure>
            <Image
              src="/images/work-photos/IMG_20250513_133922.jpg"
              alt="An orange canopied diesel generator on site beside a crane truck, with a technician preparing the lift"
              width={1506}
              height={2000}
              className="mx-auto max-h-[540px] w-auto rounded-2xl border border-white/10 object-cover"
              priority
              sizes="(min-width: 1024px) 40vw, 90vw"
            />
            <figcaption className="mt-2 text-center text-xs text-gray-500">Larger sets are moved and placed by crane truck.</figcaption>
          </figure>
        </div>
      </section>

      <SalesSection id="uses" eyebrow="Who rents" title="When renting is the right answer">
        <CardGrid items={USES} cols={4} />
      </SalesSection>

      <SalesSection
        id="size"
        eyebrow="Sizing"
        title="How to work out the size you need"
        lead="The most common rental mistake is a set that is too small for the starting surge of pumps, compressors and motors. Four steps avoid it."
        tone="raised"
      >
        <CardGrid items={SIZING} cols={4} />
        <p className="mt-6 text-gray-300">
          Prefer to have it done for you? Send the equipment list and we size the set. For a permanent installation, the{' '}
          <Link href="/calculators" className="text-amber-300 underline">sizing calculators</Link> and our{' '}
          <Link href="/voltka" className="text-amber-300 underline">VOLTKA sizing guide</Link> go further.
        </p>
      </SalesSection>

      <SalesSection id="process" eyebrow="How it works" title="From your enquiry to collection">
        <div className="mb-6 rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
          <RentalFlowDiagram />
        </div>
        <CardGrid
          items={[
            { title: 'What the agreement states', text: 'The set, the hire period, delivery and collection, who provides fuel, connection, and what happens if it develops a fault.' },
            { title: 'What we record', text: 'Hour-meter reading and fuel level at delivery and at collection, so use is clear on both sides.' },
            { title: 'Connection', text: 'For buildings, through a changeover switch or distribution board. For events, cabling laid and protected to each load.' },
          ]}
        />
      </SalesSection>

      <SalesSection id="safety" eyebrow="Safety" title="Running a rented set safely" tone="raised">
        <ul className="grid gap-3 md:grid-cols-2">
          {SAFETY.map((s) => (
            <li key={s} className="rounded-xl border border-white/10 bg-gray-950/70 p-4 text-gray-300">{s}</li>
          ))}
        </ul>
      </SalesSection>

      <SalesSection id="compare" eyebrow="Rent, lease or buy" title="Is renting the cheapest option for you?">
        <div className="mb-6 rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
          <RentLeaseBuyDiagram />
        </div>
        <p className="text-gray-300">
          Renting suits needs measured in days or months. For standing power without the capital cost, see{' '}
          <Link href="/generators/leasing" className="text-amber-300 underline">generator leasing</Link>. To own a set, see{' '}
          <Link href="/voltka" className="text-amber-300 underline">new VOLTKA generators</Link> and{' '}
          <Link href="/generators/used" className="text-amber-300 underline">used generators</Link>, both with a two-year warranty.
        </p>
      </SalesSection>

      <div className="mx-auto max-w-5xl">
        <SheetSection id="rental-engineering" title="Rental sets on site: noise, fuel and changeover"
          intro="A rental set has to be quiet enough for the neighbours at the hours it runs, carry enough fuel between deliveries, and connect safely through a changeover panel. The drawings below show how each is checked, with worked examples."
          sheets={['canopy', 'daytank', 'ats']} />
      </div>

      <FaqBlock id="faq" title="Questions about generator rental" faqs={FAQS} withSchema />

      <div id="quote">
        <SalesCta
          title="Tell us what must run, where and for how long"
          text="We size the set and send a written rental quotation with delivery and collection."
          message="Hello EmersonEIMS, I would like to rent a generator. Event or site, dates, location and what must run: "
          quoteHref="/contact?type=generator-rental"
        />
      </div>
    </div>
  );
}
