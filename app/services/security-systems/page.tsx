/**
 * Electronic Security & Perimeter Protection: division hub (2026-12-05).
 *
 * Owner 2026-12-05: new venture offering electric fencing and CCTV. Rules applied here:
 *   - No prices (quote after a site survey).
 *   - Warranty: 6 months workmanship + manufacturer's equipment warranty.
 *   - PSRA registration is being applied for: no licence or registration claim on this page.
 *   - Only the two services actually offered are sold; nothing is advertised that is not.
 * Server component: all text is in the HTML; only the calculators and the form run in the browser.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import SecurityCalculators from '@/components/security/SecurityCalculators';
import QuickInquiryForm from '@/components/forms/QuickInquiryForm';
import { BUSINESS_CONTACT } from '@/lib/services/allServices';

const URL = 'https://www.emersoneims.com/services/security-systems';

export const metadata: Metadata = {
  title: 'Electric Fencing & CCTV Installation Kenya | EmersonEIMS',
  description:
    'Electric fencing and CCTV installation, repairs and maintenance in Kenya, designed by electrical engineers with the backup power, earthing and surge protection that keep security systems running.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'Electronic Security & Perimeter Protection | EmersonEIMS',
    description: 'Electric fencing and CCTV, installed with the power behind them: battery, solar and generator backup, earthing and surge protection.',
    type: 'website',
    url: URL,
    images: [{ url: 'https://www.emersoneims.com/og-image.jpg', width: 1200, height: 630, alt: 'EmersonEIMS electronic security' }],
  },
};

const SERVICES = [
  {
    href: '/services/electric-fencing',
    title: 'Electric fencing',
    text: 'Wall-top and free-standing security fences, solar fences, farm fencing, multi-zone alarm monitoring, repairs and maintenance.',
  },
  {
    href: '/services/cctv-installation',
    title: 'CCTV installation',
    text: 'IP and HD analogue systems, 4K and night-vision cameras, PTZ, solar CCTV, recorder storage, remote viewing, repairs and maintenance.',
  },
];

const STEPS = [
  ['Site survey', 'We walk the perimeter and buildings, measure, note gates, lighting, vegetation, power and earth conditions, and agree what each part of the system must do.'],
  ['Design', 'Fence strands, zones and energiser; camera positions, lenses and recording; the network, cabling and the backup power for all of it.'],
  ['Written quotation', 'An itemised scope and price for your site, not a per-metre or per-camera guess.'],
  ['Installation', 'Installed by our own technicians, with surge protection, earthing and tidy, labelled cabling.'],
  ['Commissioning and handover', 'Fence voltage and earth readings, camera views and recording checked and recorded; users shown how to operate the system and view footage.'],
  ['Maintenance', 'Scheduled inspections, battery and drive checks, cleaning, firmware updates and priority call-outs.'],
] as const;

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': `${URL}#service`,
      name: 'Electronic security and perimeter protection',
      serviceType: ['Electric fence installation', 'CCTV installation'],
      description: 'Electric fencing and CCTV installation, repairs and maintenance, with backup power, earthing and surge protection.',
      provider: { '@id': 'https://www.emersoneims.com/#organization' },
      areaServed: { '@type': 'Country', name: 'Kenya' },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.emersoneims.com' },
        { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://www.emersoneims.com/services' },
        { '@type': 'ListItem', position: 3, name: 'Security Systems', item: URL },
      ],
    },
  ],
};

export default function SecuritySystemsPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="border-b border-amber-600/30 bg-gradient-to-r from-amber-900/30 to-slate-900 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-amber-300">New division</p>
          <h1 className="mb-6 text-4xl font-bold md:text-6xl">Electronic Security &amp; Perimeter Protection</h1>
          <p className="max-w-3xl text-xl text-slate-200">
            Electric fencing and CCTV, installed by an electrical engineering company, with the battery, solar or generator
            backup, earthing and surge protection that keep them working when the power fails.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#quote" className="rounded-lg bg-amber-700 px-5 py-3 font-semibold text-white hover:bg-amber-800">Book a site survey</a>
            <a href={`tel:${BUSINESS_CONTACT.phoneIntl}`} className="rounded-lg border border-amber-500/60 px-5 py-3 font-semibold text-amber-200 hover:bg-amber-500/10">
              Call {BUSINESS_CONTACT.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-20 px-6 py-16">
        <section>
          <h2 className="mb-6 text-3xl font-bold text-amber-400">What we install and maintain</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {SERVICES.map((s) => (
              <Link key={s.href} href={s.href} className="block rounded-2xl border border-slate-700 bg-slate-900/60 p-6 hover:border-amber-500/60">
                <h3 className="mb-2 text-2xl font-bold text-white">{s.title}</h3>
                <p className="text-slate-300">{s.text}</p>
                <span className="mt-4 inline-block text-amber-300">Scope, FAQs and calculator →</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-3xl font-bold text-amber-400">Why security belongs with the power engineers</h2>
          <div className="grid gap-6 text-slate-300 md:grid-cols-2">
            <p>
              Most security systems that fail do so for electrical reasons: a fence energiser or CCTV recorder on an
              unprotected supply that dies in a storm, a corroded fence earth, cameras lost to a surge on a long cable, or a
              system that simply stops at the first power cut. The cameras and wire are rarely the weak point.
            </p>
            <p>
              We design the power behind the security system as part of the job: a dedicated protected circuit, surge and
              lightning protection, a measured earth, and backup from batteries, a{' '}
              <Link href="/services/ups-systems" className="text-amber-300 hover:underline">UPS</Link>,{' '}
              <Link href="/services/solar-energy" className="text-amber-300 hover:underline">solar</Link> or the site{' '}
              <Link href="/generators" className="text-amber-300 hover:underline">generator</Link>. One contractor is then
              responsible for the security system and the power it runs on, under one maintenance contract.
            </p>
          </div>
        </section>

        <section>
          <h2 className="mb-6 text-3xl font-bold text-amber-400">How a project runs</h2>
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-xl border border-slate-700 bg-slate-900/60 p-5">
                <p className="text-sm font-semibold text-amber-300">Step {i + 1}</p>
                <h3 className="mb-2 text-lg font-bold text-white">{title}</h3>
                <p className="text-sm text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="mb-4 text-3xl font-bold text-amber-400">Who we work for</h2>
          <p className="max-w-3xl text-slate-300">
            Homes and residential estates, schools, hospitals, hotels and lodges, offices, shops, factories and warehouses,
            farms and flower farms, and remote sites such as telecom, water and construction sites. Customers who already use
            our generator, solar or electrical services can have their security systems on the same maintenance visit.
          </p>
        </section>

        <section>
          <h2 className="mb-4 text-3xl font-bold text-amber-400">Safety and data protection</h2>
          <ul className="max-w-3xl list-disc space-y-2 pl-6 text-slate-300">
            <li>
              Electric fence energisers are installed to the manufacturer’s instructions and the IEC 60335-2-76 safety
              standard, with warning signs along the fence, and tested at commissioning.
            </li>
            <li>
              CCTV footage of people is personal data under Kenya’s Data Protection Act, 2019. We set retention to your
              policy, fit CCTV notices, secure remote access and avoid covering neighbouring property. The system owner is
              the data controller and may need to register with the Office of the Data Protection Commissioner.
            </li>
            <li>Workmanship warranty of six months on installations and repairs, plus the manufacturer’s equipment warranty.</li>
          </ul>
        </section>

        <section id="calculators" className="scroll-mt-28">
          <h2 className="mb-3 text-3xl font-bold text-amber-400">Planning calculators</h2>
          <p className="mb-8 max-w-3xl text-slate-300">
            Estimate CCTV storage and network load, electric fence materials, and the battery or solar supply for your
            security equipment. Use the results to plan and to brief us; the site survey confirms the design.
          </p>
          <SecurityCalculators />
        </section>

        <section id="quote" className="scroll-mt-28">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 text-3xl font-bold text-amber-400">Book a site survey</h2>
              <p className="mb-4 text-slate-300">
                Tell us where the site is and what you want to protect. We come back to arrange a survey and then send a
                written scope and quotation.
              </p>
              <p className="text-slate-300">
                Prefer to talk?{' '}
                <a href={`tel:${BUSINESS_CONTACT.phoneIntl}`} className="text-amber-300 hover:underline">{BUSINESS_CONTACT.phoneDisplay}</a>
                {' · '}
                <a
                  href={`https://wa.me/${BUSINESS_CONTACT.whatsapp}?text=${encodeURIComponent('Hello EmersonEIMS, I would like a site survey for electric fencing / CCTV.')}`}
                  className="text-amber-300 hover:underline"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  WhatsApp
                </a>
              </p>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-black/60 p-6 md:p-8">
              <QuickInquiryForm service="Electric fencing / CCTV" ctaLabel="Request a Site Survey" source="service-security-systems" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
