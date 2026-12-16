/*
 * /generators/spare-parts — server page, 2026-12-06.
 *
 * The route used to be the 'use client' catalogue alone (now components/generators/spare-parts/
 * SparePartsCatalogClient.tsx, moved with git mv). Its parts load in the browser, so the HTML a crawler
 * received held 317 words: a heading, a loading state and the category links the layout adds. This page
 * puts a buyer's guide in the HTML (how to identify the part, what is in the catalogue, ordering, dispatch
 * and fitting) and mounts the same searchable catalogue below it.
 *
 * Facts used: counts are computed from the catalogue files (components/parts/PartsCategoryLinks.tsx and
 * lib/parts/engineIndex.ts); dispatch wording is lib/business/deliveryTime.ts; six-month warranty on
 * repair and service work is owner-confirmed (2026-11-06). No prices are stated here.
 * Metadata stays in layout.tsx (title and canonical are pinned by the content-safety snapshot).
 */
import Image from 'next/image';
import Link from 'next/link';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import SparePartsCatalogClient from '@/components/generators/spare-parts/SparePartsCatalogClient';
import { totalCataloguedParts, totalPartCategories } from '@/components/parts/PartsCategoryLinks';
import { getEngineIndex } from '@/lib/parts/engineIndex';
import { PARTS_DISPATCH } from '@/lib/business/deliveryTime';
import { CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';
import { PartIdentificationDiagram } from '@/components/generators/guides/GuideDiagrams';

const FAQS: Faq[] = [
  {
    q: 'I do not know the part number. Can you still find the part?',
    a: 'Usually, yes. Send a photo of the engine nameplate (model and serial number) and a photo of the old part, including any number printed or stamped on it. We match it against the engine’s parts list before we quote.',
  },
  {
    q: 'Are your parts genuine or aftermarket?',
    a: 'Both exist for most engines, and the catalogue shows the brand and the maker’s part number for every item, so you can see exactly what is offered. If you need the engine maker’s own part, say so when you ask and the quotation will state it.',
  },
  {
    q: 'How fast can a part reach me outside Nairobi?',
    a: `${PARTS_DISPATCH} Tell us your town when you order and we confirm the transport option and timing with the quotation.`,
  },
  {
    q: 'Can you fit the part as well?',
    a: 'Yes. Our engineers fit parts on site or in the Embakasi workshop, test the set afterwards and carry a six-month warranty on the work.',
  },
  {
    q: 'Do you stock parts for engines that are not in the online catalogue?',
    a: 'The online catalogue lists the parts we can show with a maker’s part number and engine fitment. Our stock list is wider. Ask with the engine model and the part you need.',
  },
  {
    q: 'How do I pay?',
    a: 'Orders are confirmed by phone, WhatsApp or email against a written quotation. Online card or M-Pesa checkout is not active on the website.',
  },
];

export default function SparePartsPage() {
  const total = totalCataloguedParts();
  const categories = totalPartCategories();
  const engines = getEngineIndex().filter((e) => !e.duplicateOf);
  const makes = Array.from(new Set(engines.map((e) => e.make).filter(Boolean))) as string[];

  return (
    <div className="min-h-screen bg-black">
      <section className="relative overflow-hidden border-b border-amber-500/20 bg-gradient-to-br from-slate-950 via-black to-amber-950/30 py-20">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
              {total.toLocaleString('en-KE')} parts catalogued in {categories} categories
            </p>
            <h1 className="mb-6 text-4xl font-bold text-white md:text-6xl">Generator spare parts in Kenya</h1>
            <p className="mb-4 text-lg leading-relaxed text-gray-300">
              Filters, injectors, turbochargers, starters, alternator and AVR parts, controllers, and pistons, liners and
              bearings for overhauls, for the diesel engines that power Kenya’s generators. Every part in the catalogue below carries
              the maker’s part number, its brand and the engines it fits.
            </p>
            <p className="mb-8 text-gray-400">
              Not sure which part you need? Send us a photo of the engine nameplate and the old part. We identify it,
              quote it and, if you want, fit it.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#catalogue" className="rounded-lg bg-amber-500 px-6 py-3 font-bold text-black hover:bg-amber-400">Search the catalogue</a>
              <a href="#identify" className="rounded-lg border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10">How to identify a part</a>
            </div>
          </div>
          <figure>
            <Image
              src="/images/workshop/injectors/injectors-1.webp"
              alt="A row of diesel fuel injectors removed from an engine and laid out on the workshop bench for testing"
              width={1400}
              height={700}
              className="w-full rounded-2xl border border-white/10 object-cover"
              priority
              sizes="(min-width: 1024px) 45vw, 90vw"
            />
            <figcaption className="mt-2 text-xs text-gray-500">Injectors out for testing in the Embakasi workshop.</figcaption>
          </figure>
        </div>
      </section>

      <SalesSection
        id="identify"
        eyebrow="Get the right part first time"
        title="How to identify the part you need"
        lead="Most wrong parts come from guessing the engine. Two numbers settle it: the engine model and serial number from its nameplate, and the number on the old part."
      >
        <div className="mb-8 rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
          <PartIdentificationDiagram />
        </div>
        <CardGrid
          items={[
            { title: 'The engine nameplate', text: 'A plate or sticker on the engine block, not the canopy. It gives the engine model (for example 6BTA5.9 or 1104C-44T) and the serial number. Photograph it clearly.' },
            { title: 'The number on the old part', text: 'Filters print it on the canister; injectors, pumps and turbochargers carry a stamped or tagged number. Clean the part before you photograph it.' },
            { title: 'The generator set details', text: 'The set’s own plate gives its kVA rating and the alternator make. Needed for AVRs, controllers, diodes and electrical parts.' },
            { title: 'What failed, and how', text: 'A short description of the symptom helps us check the part is the cause, not a result. A failed turbocharger, for example, often points to an oil or air problem upstream.' },
          ]}
          cols={4}
        />
      </SalesSection>

      <SalesSection id="range" eyebrow="What is in the catalogue" title="Parts listed by engine and by category" tone="raised">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <p className="mb-4 leading-relaxed text-gray-300">
              The catalogue holds {total.toLocaleString('en-KE')} parts in {categories} categories, each with a part
              number and engine fitment. You can browse by category (filters, cooling, fuel injection, electrical,
              engine block and more) from the links on this page, or by engine model:
            </p>
            <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {engines.map((e) => (
                <li key={e.slug}>
                  <Link href={`/generators/spare-parts/engine/${e.slug}`} className="text-amber-300 hover:underline">
                    {e.make ? `${e.make} ` : ''}{e.model}
                  </Link>
                </li>
              ))}
            </ul>
            {makes.length ? (
              <p className="mt-4 text-sm text-gray-500">Engine makes covered by model pages: {makes.join(', ')}.</p>
            ) : null}
          </div>
          <figure>
            <Image
              src="/images/workshop/turbochargers/turbochargers-1.webp"
              alt="Close-up of a diesel turbocharger with oil and soot on the compressor housing, removed for inspection"
              width={1400}
              height={700}
              className="w-full rounded-2xl border border-white/10 object-cover"
              sizes="(min-width: 1024px) 45vw, 90vw"
            />
            <figcaption className="mt-2 text-sm text-gray-400">
              A turbocharger in for inspection. Oil on the housing like this is a reason to check the breather and oil
              feed before fitting a replacement.
            </figcaption>
          </figure>
        </div>
      </SalesSection>

      <SalesSection id="order" eyebrow="Ordering" title="From enquiry to fitted part">
        <CardGrid
          items={[
            { tag: 'Step 1', title: 'Ask', text: 'Call, WhatsApp or use the form at the end of the catalogue with the engine model, serial number and part photo.' },
            { tag: 'Step 2', title: 'We confirm fitment', text: 'We check the part number against the engine’s parts list and tell you the brand of what we will supply.' },
            { tag: 'Step 3', title: 'Written quotation', text: 'Price, brand, availability and transport are stated in writing before you pay.' },
            { tag: 'Step 4', title: 'Dispatch', text: PARTS_DISPATCH },
            { tag: 'Step 5', title: 'Fitting, if you want it', text: 'Our engineers fit and test the part. Repair and service work carries a six-month warranty.' },
            { tag: 'After', title: 'Keep a record', text: 'Note the part number and date on your service log. It makes the next order faster and helps spot a part that keeps failing.' },
          ]}
        />
      </SalesSection>

      <section id="catalogue" aria-labelledby="catalogue-h" className="scroll-mt-20">
        <SparePartsCatalogClient />
      </section>

      <PageVisuals topic="maintenance" />

      <FaqBlock id="faq" title="Questions about generator spare parts" faqs={FAQS} withSchema />

      <SalesCta
        title="Send us the nameplate and the old part"
        text="We identify the part, quote it in writing and can fit it, anywhere in Kenya."
        message="Hello EmersonEIMS, I need a generator spare part. Engine model and serial: "
        quoteHref="/contact?type=spare-parts"
      />
    </div>
  );
}
