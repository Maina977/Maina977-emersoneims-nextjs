/*
 * /generators/leasing — server page, 2026-12-06.
 *
 * Replaces the former 'use client' page (components/generators/retired-client-pages/LeasingPageClient.tsx,
 * moved with git mv). That page showed "monthly from" KES figures and "available" unit counts per size band,
 * plan discounts of 5–20% and a tax-benefit card, none owner-confirmed; see the README beside it. What stays
 * is what the route's own metadata states: terms from 3 months up to lease-to-own, maintenance included.
 * Lease payments are quoted per set and term. Installation timing follows lib/business/deliveryTime.ts.
 * Metadata stays in layout.tsx (pinned by the content-safety snapshot).
 */
import Image from 'next/image';
import Link from 'next/link';
import { INSTALL_SCHEDULE } from '@/lib/business/deliveryTime';
import { AFTER_SALES_FACTS, CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';
import { RentLeaseBuyDiagram } from '@/components/generators/guides/GuideDiagrams';

const FITS = [
  { title: 'Businesses protecting cash flow', text: 'A factory, hotel, clinic or school that needs reliable standby power but would rather keep its capital for its own work.' },
  { title: 'Fixed-term operations', text: 'A project, a seasonal operation or a leased building where the need for power has an end date.' },
  { title: 'Growing sites', text: 'A site whose load will change. A lease can be reviewed as you grow, instead of buying a set you outgrow.' },
  { title: 'Owners who want to own later', text: 'Lease-to-own spreads the cost of a set over the term and ends with the set being yours.' },
];

const TERMS = [
  { tag: 'From 3 months', title: 'Short lease', text: 'For a project or a defined period, longer than a rental and with the set installed properly, not just parked on site.' },
  { tag: 'Around a year', title: 'Standard lease', text: 'For standing power while you decide on a permanent solution, or for a fixed-term operation.' },
  { tag: 'Longer terms', title: 'Long lease', text: 'For established sites that want predictable payments for standby power with maintenance included.' },
  { tag: 'Ends in ownership', title: 'Lease-to-own', text: 'Payments over the term, with ownership of the set at the end. Terms and the end-of-lease transfer are written into the agreement.' },
];

const FAQS: Faq[] = [
  {
    q: 'How much does it cost to lease a generator?',
    a: 'It depends on the set’s size, whether it is new or used, the term and the site. We quote the monthly payment in writing for your set and term, with installation shown separately.',
  },
  {
    q: 'What is the shortest lease?',
    a: 'Three months. For shorter needs, generator rental is the better fit.',
  },
  {
    q: 'Is maintenance included?',
    a: 'Yes. Scheduled maintenance by our engineers is part of the lease, and the agreement lists what is covered.',
  },
  {
    q: 'What is the difference between leasing and renting?',
    a: 'A rental is short and the set is usually connected temporarily. A lease runs for months or years, the set is installed properly with its changeover, and maintenance is part of the agreement. Lease-to-own can also end with you owning the set.',
  },
  {
    q: 'Can I lease a VOLTKA generator?',
    a: 'Ask us. Lease terms depend on the set, so tell us the size you need and we tell you which new or used sets are available on a lease.',
  },
  {
    q: 'What happens at the end of the lease?',
    a: 'You return the set, extend the lease, or, on a lease-to-own agreement, the set becomes yours as the agreement sets out.',
  },
];

export default function GeneratorLeasingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-950 to-black">
      <section className="relative overflow-hidden py-20">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-300">
              From 3 months to lease-to-own · maintenance included
            </p>
            <h1 className="mb-6 text-4xl font-bold text-white md:text-6xl">Generator leasing in Kenya</h1>
            <p className="mb-4 text-lg leading-relaxed text-gray-300">
              Standby power without buying the generator. You pay monthly for a set we install and maintain, for a term
              that suits your operation, from three months up to lease-to-own.
            </p>
            <p className="mb-8 text-gray-400">
              Leasing sits between renting and buying. It suits businesses that need reliable power now and would
              rather keep their capital for their own work.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#terms" className="rounded-lg bg-emerald-500 px-6 py-3 font-bold text-black hover:bg-emerald-400">See lease terms</a>
              <a href="#quote" className="rounded-lg border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10">Ask for a lease quotation</a>
            </div>
          </div>
          <figure>
            <Image
              src="/images/desktop/installations/onsite-service-1.jpg"
              alt="An EmersonEIMS technician in overalls servicing a canopied Perkins-engined generator on site, with the canopy door open and the engine exposed"
              width={1280}
              height={963}
              className="w-full rounded-2xl border border-white/10 object-cover"
              priority
              sizes="(min-width: 1024px) 45vw, 90vw"
            />
            <figcaption className="mt-2 text-xs text-gray-500">Scheduled maintenance on site: on a lease, it is part of the agreement.</figcaption>
          </figure>
        </div>
      </section>

      <SalesSection id="fit" eyebrow="Who leases" title="When leasing makes sense">
        <CardGrid items={FITS} cols={4} />
      </SalesSection>

      <SalesSection id="compare" eyebrow="Rent, lease or buy" title="How leasing compares" tone="raised">
        <div className="mb-6 rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
          <RentLeaseBuyDiagram />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/20 text-gray-400">
                <th scope="col" className="py-2 pr-4"> </th>
                <th scope="col" className="py-2 pr-4">Rent</th>
                <th scope="col" className="py-2 pr-4">Lease</th>
                <th scope="col" className="py-2">Buy</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              {[
                ['Upfront cost', 'Hire charge for the period', 'Installation, then monthly payments', 'The set and its installation'],
                ['Typical term', 'Days to months', 'From 3 months to lease-to-own', 'The life of the set'],
                ['Installation', 'Temporary connection', 'Installed with its changeover', 'Installed with its changeover'],
                ['Maintenance', 'Set out in the rental agreement', 'Included in the lease', 'Yours to arrange (free first service on new VOLTKA)'],
                ['Ownership', 'No', 'No, or yes at the end of lease-to-own', 'Yes, with a two-year warranty'],
              ].map(([k, ...v]) => (
                <tr key={k} className="border-b border-white/10 align-top">
                  <th scope="row" className="py-3 pr-4 font-semibold text-white">{k}</th>
                  {v.map((x) => (
                    <td key={x} className="py-3 pr-4">{x}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SalesSection>

      <SalesSection id="terms" eyebrow="Terms" title="Lease terms">
        <CardGrid items={TERMS} cols={4} />
        <p className="mt-6 text-gray-400">Monthly payments are quoted for your set and term in a written quotation.</p>
      </SalesSection>

      <SalesSection id="process" eyebrow="How it works" title="From first call to standing power" tone="raised">
        <CardGrid
          items={[
            { tag: 'Step 1', title: 'Your load and site', text: 'What must run, for how long, and where the set will stand. We size it.' },
            { tag: 'Step 2', title: 'Site survey', text: 'Position, foundations, exhaust, cable route and the changeover point.' },
            { tag: 'Step 3', title: 'Written quotation', text: 'The set, the term, the monthly payment, installation and what maintenance covers.' },
            { tag: 'Step 4', title: 'Installation', text: INSTALL_SCHEDULE },
            { tag: 'Step 5', title: 'Maintenance', text: 'Our engineers service the set on schedule for the whole term.' },
            { tag: 'Any time', title: '24-hour support', text: AFTER_SALES_FACTS.response + '.' },
          ]}
        />
      </SalesSection>

      <SalesSection id="related" eyebrow="Other ways to get power" title="Not sure leasing is right?">
        <p className="text-gray-300">
          For days or weeks, see <Link href="/generators/rental" className="text-amber-300 underline">generator rental</Link>.
          To buy, see <Link href="/voltka" className="text-amber-300 underline">new VOLTKA generators</Link> (published prices,
          10–3000 kVA) and <Link href="/generators/used" className="text-amber-300 underline">used generators</Link>. To keep a
          set you already own in shape, see <Link href="/maintenance-hub/generators" className="text-amber-300 underline">maintenance contracts</Link>.
        </p>
      </SalesSection>

      <FaqBlock id="faq" title="Questions about generator leasing" faqs={FAQS} withSchema />

      <div id="quote">
        <SalesCta
          title="Ask for a lease quotation"
          text="Tell us the load, the site and the term you have in mind. We send a written quotation with the monthly payment."
          message="Hello EmersonEIMS, I would like to lease a generator. Site, load and term: "
          quoteHref="/contact?type=generator-leasing"
        />
      </div>
    </div>
  );
}
