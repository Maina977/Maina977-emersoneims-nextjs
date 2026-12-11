/**
 * /service-network — how a call from anywhere in Kenya becomes an engineer on
 * site. Owner-approved 2026-12-05 (draft: EmersonEIMS-proposals/seo-recovery-
 * 2026-12-04/DRAFT-nationwide-service-network.md); every fact owner-confirmed
 * 2026-12-04 and held in lib/business/serviceNetwork.ts.
 *
 * ONE REAL PAGE. It exists because a customer in Garissa or Kakamega needs to
 * know who comes and how fast, not to rank for place names: there are no
 * per-town or per-county copies of it, and the 47 county hubs carry one short
 * line pointing here instead (app/kenya/[county]/page.tsx).
 *
 * What it must never do:
 *   - name a partner workshop (the owner has not released the names);
 *   - present an example location as a past job (no such jobs supplied yet);
 *   - declare a second business entity or a regional address. The structured
 *     data references the site-wide LocalBusiness (@id #organization, the real
 *     Embakasi address in app/layout.tsx) and adds no rating or review.
 */
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getWhatsAppUrl } from '@/lib/constants/contact';
import { getCountyBySlug } from '@/lib/data/kenya-locations';
import {
  COMMAND_CENTRE_DISPLAY,
  COMMAND_CENTRE_TEL,
  MOBILE_WORKSHOP_COUNT,
  SERVICE_REGIONS,
  countiesInRegion,
} from '@/lib/business/serviceNetwork';
import { FaqBlock, type Faq } from '@/components/generators/sales/SalesShared';
import { DispatchFlowDiagram } from '@/components/generators/guides/GuideDiagrams';

const SITE = 'https://www.emersoneims.com';
const URL_PATH = '/service-network';
// 60 characters, same facts as the approved 92-character title ("Nationwide Generator, Solar & Electrical
// Service in Kenya | 24h Command Centre | EmersonEIMS"), which was cut off in results and flagged by
// Bing Site Scan (2026-12-12).
const TITLE = 'Nationwide Generator, Solar & Electrical Service, Kenya 24h';
const DESCRIPTION =
  'One number for all 47 counties. Our 24-hour command centre dispatches 8 mobile workshops and partner workshops across Kenya, on site in 3–12 hours.';
const HERO_IMAGE = '/images/work-photos/IMG-20260111-WA0001.jpg';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE}${URL_PATH}` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    locale: 'en_KE',
    url: `${SITE}${URL_PATH}`,
    siteName: 'EmersonEIMS',
    images: [{ url: HERO_IMAGE, width: 1600, height: 1204, alt: 'A new VOLTKA generator loaded on a truck at night for dispatch' }],
  },
};

/** The existing service pages, all sitemap URLs. */
const SERVICES: Array<{ href: string; label: string }> = [
  { href: '/services/generator-repairs', label: 'Generator repair and servicing' },
  { href: '/generators/installation', label: 'Generator installation' },
  { href: '/services/motor-rewinding', label: 'Motor rewinding' },
  { href: '/services/solar-energy', label: 'Solar installation and repair' },
  { href: '/services/ups-systems', label: 'UPS and inverters' },
  { href: '/services/borehole-pumps', label: 'Borehole pumps' },
  { href: '/services/distribution-boards', label: 'Electrical and distribution boards' },
  { href: '/services/ac-installation', label: 'Air conditioning' },
  { href: '/services/hospital-incinerators', label: 'Incinerators' },
  { href: '/services/ats-changeover', label: 'Changeover and transfer switches' },
  { href: '/services/borehole-drilling', label: 'Borehole drilling' },
  { href: '/solutions/high-voltage', label: 'High-voltage and transformer work' },
  { href: '/generators/rental', label: 'Generator rental and breakdown cover' },
  { href: '/generators/spare-parts', label: 'Generator spare parts' },
  { href: '/maintenance-hub/generators', label: 'Generator maintenance contracts' },
];

/** What speeds up the first call: plain advice, no promises beyond the confirmed response times. */
const HAVE_READY: Array<{ title: string; body: string }> = [
  { title: 'Where you are', body: 'The town, the nearest landmark and a pin on WhatsApp if you can. Say if the road is rough or the site has a gate that must be opened.' },
  { title: 'What the equipment is', body: 'The make and model, and the size: kVA for a generator, kW or HP for a pump or motor, the number of panels and the inverter for solar.' },
  { title: 'What happened', body: 'What you saw, heard or smelt, any alarm or code on the controller, and what was running at the time. A short video helps.' },
  { title: 'Whether it is safe', body: 'If there is smoke, a leak or a burning smell, switch the equipment off at the isolator first and keep people away.' },
];

const FAQS: Faq[] = [
  {
    q: 'Do you really cover remote counties?',
    a: `Yes. Every county falls under one of our ${MOBILE_WORKSHOP_COUNT} regional mobile workshops, and we have partner workshops in every county for the first response. The time on site depends on distance and road access, from 3 to 12 hours.`,
  },
  {
    q: 'Who comes to my site?',
    a: 'For a full repair, the regional mobile workshop, crewed by an electrician and a mechanical engineer. For immediate help nearby, the partner workshop closest to you, coordinated by the command centre.',
  },
  {
    q: 'Is the line open at night and at weekends?',
    a: `Yes. ${COMMAND_CENTRE_DISPLAY} is answered 24 hours a day, every day. The same number works on WhatsApp.`,
  },
  {
    q: 'Can I book scheduled servicing outside Nairobi?',
    a: 'Yes. Planned servicing is booked through the same command centre and carried out by the regional mobile workshop on an agreed date. Maintenance contracts are available for generators, solar and pumps.',
  },
  {
    q: 'How is the cost of a call-out worked out?',
    a: 'It depends on the distance, the work and the parts. You are told before work starts, and larger repairs get a written quotation.',
  },
  {
    q: 'What equipment can the crews handle?',
    a: 'Generators of all makes, solar systems and inverters, UPS, borehole pumps, motors, changeovers and distribution boards, air conditioning and incinerators. Repair and service work carries a six-month warranty.',
  },
];

const STEPS: Array<{ title: string; body: string }> = [
  {
    title: 'You call the command centre',
    body: `on ${COMMAND_CENTRE_DISPLAY}, day or night. We record the fault, the equipment and your location.`,
  },
  {
    title: 'The nearest partner workshop is alerted',
    body: 'for immediate on-site help. We have partner workshops in every county and in major towns, for example Eldoret, Nakuru, Kericho and Baringo in the Rift Valley.',
  },
  {
    title: 'The regional mobile workshop is dispatched',
    body: 'for full diagnosis and repair. Each one carries an electrician and a mechanical engineer.',
  },
  {
    title: 'We are on site within 3 to 12 hours',
    body: 'depending on distance and road access. In the Nairobi metro it is usually under 4 hours.',
  },
];

const WHATSAPP = getWhatsAppUrl(undefined, 'Hello EmersonEIMS, I need service at my site. My location is: ');

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': `${SITE}${URL_PATH}#service`,
      name: 'Nationwide generator, solar and electrical service',
      serviceType: 'Emergency and scheduled equipment service',
      description:
        'A 24-hour command centre coordinates eight regional mobile workshops, each crewed by an electrician and a mechanical engineer, and partner workshops in every county. On site within 3 to 12 hours anywhere in Kenya.',
      url: `${SITE}${URL_PATH}`,
      provider: { '@id': `${SITE}/#organization` },
      areaServed: { '@type': 'Country', name: 'Kenya' },
      availableChannel: {
        '@type': 'ServiceChannel',
        servicePhone: { '@type': 'ContactPoint', telephone: COMMAND_CENTRE_TEL, contactType: 'emergency', areaServed: 'KE' },
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Service network', item: `${SITE}${URL_PATH}` },
      ],
    },
  ],
};

export default function ServiceNetworkPage() {
  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      <div className="eims-shell py-0">
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-white" aria-current="page">Service network</li>
          </ol>
        </nav>

        {/* Hero */}
        <header className="grid gap-8 lg:grid-cols-2 items-center mb-16">
          <div>
            <h1 className="text-3xl md:text-5xl font-bold mb-6 text-white">
              Service anywhere in Kenya, coordinated 24 hours a day
            </h1>
            <p className="text-xl text-amber-300 font-semibold mb-3">
              One number, any hour, anywhere in Kenya:{' '}
              <a href={`tel:${COMMAND_CENTRE_TEL}`} className="underline decoration-amber-400/50 hover:decoration-amber-300">
                {COMMAND_CENTRE_DISPLAY}
              </a>
              .
            </p>
            <p className="text-lg text-gray-300 mb-8">
              Our command centre answers calls around the clock from every county, town and village. It
              coordinates the response until your equipment is working again.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href={`tel:${COMMAND_CENTRE_TEL}`}
                className="inline-block bg-amber-500 text-black px-6 py-3 rounded-full font-bold hover:bg-amber-400 transition-colors"
              >
                Call {COMMAND_CENTRE_DISPLAY}
              </a>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-green-600 text-white px-6 py-3 rounded-full font-bold hover:bg-green-500 transition-colors"
              >
                WhatsApp us
              </a>
            </div>
          </div>
          <figure>
            <Image
              src={HERO_IMAGE}
              alt="A new VOLTKA VKS 44 super-silent generator loaded on a truck bed at night, ready for dispatch"
              width={1600}
              height={1204}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="w-full h-auto rounded-2xl border border-white/10"
            />
            <figcaption className="mt-2 text-xs text-gray-500">Loaded for an evening dispatch.</figcaption>
          </figure>
        </header>

        {/* How we respond */}
        <section className="mb-16" aria-labelledby="how-we-respond">
          <h2 id="how-we-respond" className="text-2xl md:text-3xl font-bold mb-8">How we respond</h2>
          <ol className="grid gap-4 md:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="p-5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-amber-400 font-bold mr-2">{i + 1}.</span>
                <strong className="text-white">{s.title}</strong>{' '}
                <span className="text-gray-300">{s.body}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* The dispatch chain, drawn */}
        <section className="mb-16" aria-labelledby="dispatch-chain">
          <h2 id="dispatch-chain" className="text-2xl md:text-3xl font-bold mb-4">From your call to a crew on site</h2>
          <p className="text-gray-300 mb-6 max-w-3xl">
            The command centre stays with the job from the first call to the end of the repair: it alerts the
            nearest partner workshop for immediate help, sends the regional mobile workshop for the full diagnosis
            and repair, and keeps you updated in between.
          </p>
          <div className="rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
            <DispatchFlowDiagram />
          </div>
        </section>

        {/* Mobile workshops */}
        <section className="mb-16" aria-labelledby="mobile-workshops">
          <h2 id="mobile-workshops" className="text-2xl md:text-3xl font-bold mb-4">Our mobile workshops</h2>
          <p className="text-gray-300 mb-6">
            We run {MOBILE_WORKSHOP_COUNT} mobile workshops, each crewed by an
            electrician and a mechanical engineer. The counties each one covers follow Kenya&apos;s former provinces.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/20 text-gray-400">
                  <th scope="col" className="py-2 pr-4">Region</th>
                  <th scope="col" className="py-2 pr-4">Covered by</th>
                  <th scope="col" className="py-2">Counties</th>
                </tr>
              </thead>
              <tbody>
                {SERVICE_REGIONS.map((r) => (
                  <tr key={r} className="border-b border-white/10 align-top">
                    <th scope="row" className="py-3 pr-4 text-white font-medium whitespace-nowrap">
                      {r === 'Coast' ? 'Coast (Mombasa)' : r}
                    </th>
                    <td className="py-3 pr-4 text-gray-300">{r} mobile workshop</td>
                    <td className="py-3 text-gray-400">
                      {countiesInRegion(r).map((slug) => getCountyBySlug(slug)?.name ?? slug).join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Before you call */}
        <section className="mb-16" aria-labelledby="have-ready">
          <h2 id="have-ready" className="text-2xl md:text-3xl font-bold mb-4">What to have ready when you call</h2>
          <p className="text-gray-300 mb-6 max-w-3xl">
            Four details let the command centre send the right crew with the right parts the first time.
          </p>
          <ul className="grid gap-4 md:grid-cols-2">
            {HAVE_READY.map((h) => (
              <li key={h.title} className="p-5 rounded-xl bg-white/5 border border-white/10">
                <strong className="text-white">{h.title}.</strong> <span className="text-gray-300">{h.body}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Emergency vs scheduled */}
        <section className="mb-16" aria-labelledby="emergency-or-planned">
          <h2 id="emergency-or-planned" className="text-2xl md:text-3xl font-bold mb-6">Breakdowns and planned work</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/30">
              <h3 className="text-xl font-semibold text-white mb-3">When something has stopped</h3>
              <p className="text-gray-300">
                Call rather than email. The nearest partner workshop is alerted first so someone can make the site
                safe and start checks, and the mobile workshop follows with the tools and parts for the repair. For
                a generator, the <Link href="/generator-problems" className="text-amber-400 hover:underline">generator problems</Link>{' '}
                guide and the <Link href="/faults" className="text-amber-400 hover:underline">fault code reference</Link>{' '}
                help you describe the fault while you wait.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
              <h3 className="text-xl font-semibold text-white mb-3">When you are planning ahead</h3>
              <p className="text-gray-300">
                Servicing, inspections, installations and upgrades are booked for a date that suits your site, so a
                hospital, school or factory can plan around the shutdown. Regular servicing is the cheapest way to
                avoid the 2 a.m. call; see{' '}
                <Link href="/maintenance-hub/generators" className="text-amber-400 hover:underline">maintenance contracts</Link>{' '}
                and <Link href="/generators/maintenance" className="text-amber-400 hover:underline">overhauls</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* Photos: owner's own work photographs */}
        <section className="mb-16 grid gap-6 md:grid-cols-2" aria-label="Our crews at work">
          <figure>
            <Image
              src="/images/work-photos/IMG_20250513_133152.jpg"
              alt="A crane truck parked beside an orange canopied generator while technicians work at the set"
              width={2000}
              height={1506}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="w-full h-auto rounded-2xl border border-white/10"
            />
            <figcaption className="mt-2 text-xs text-gray-500">Crane truck on site for a canopied generator.</figcaption>
          </figure>
          <figure>
            <Image
              src="/images/work-photos/IMG_20240517_124515_040.jpg"
              alt="Technicians loading a stripped diesel engine block and crankshaft onto a pickup for an overhaul"
              width={1500}
              height={2000}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="w-full h-auto max-h-[36rem] object-cover rounded-2xl border border-white/10"
            />
            <figcaption className="mt-2 text-xs text-gray-500">An engine on its way to overhaul.</figcaption>
          </figure>
        </section>

        {/* Services */}
        <section className="mb-16" aria-labelledby="what-we-handle">
          <h2 id="what-we-handle" className="text-2xl md:text-3xl font-bold mb-6">What we handle across the country</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="block p-4 rounded-xl bg-white/5 border border-white/10 text-white hover:border-amber-400/50 hover:bg-white/10 transition-colors"
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Why it matters: example locations, not past jobs */}
        <section className="mb-16" aria-labelledby="why-it-matters">
          <h2 id="why-it-matters" className="text-2xl md:text-3xl font-bold mb-4">Why it matters</h2>
          <p className="text-gray-300 max-w-3xl">
            A generator that stops at 2 a.m., a borehole pump that will not start, a hospital incinerator that
            needs attention: you get the same command centre and the same standard of work wherever you are, for
            example Garissa, Kitui or Kakamega. County pages are listed on{' '}
            <Link href="/kenya" className="text-amber-400 hover:underline">our Kenya page</Link>.
          </p>
        </section>

        <div className="-mx-4 mb-16">
          <FaqBlock id="faq" title="Questions about the service network" faqs={FAQS} />
        </div>

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-amber-500/20 to-cyan-500/20 p-8 md:p-12 rounded-3xl border border-white/10">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Call the command centre</h2>
          <p className="text-gray-300 mb-8">Any hour, any county.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href={`tel:${COMMAND_CENTRE_TEL}`}
              className="inline-block bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-gray-200 transition-colors"
            >
              Call {COMMAND_CENTRE_DISPLAY}
            </a>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-green-600 text-white px-8 py-4 rounded-full font-bold hover:bg-green-500 transition-colors"
            >
              WhatsApp us
            </a>
            <Link
              href="/contact"
              className="inline-block bg-white/10 text-white px-8 py-4 rounded-full font-bold hover:bg-white/20 transition-colors border border-white/20"
            >
              Request service
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)
