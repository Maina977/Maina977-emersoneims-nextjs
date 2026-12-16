/**
 * Dynamic Service Detail Page
 *
 * Comprehensive, conversion-focused service pages
 * Phone: +254768860665 | WhatsApp: +254768860665
 */

import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  getServiceBySlug,
  getRelatedServices,
  getAllServiceSlugs,
  TRUST_BADGES,
  BUSINESS_CONTACT,
  SERVICE_CATEGORIES
} from '@/lib/services/allServices';
import { getServiceDiagnostics } from '@/lib/services/serviceDiagnostics';
import { getServiceBible } from '@/lib/services/serviceBibles';
import ServiceRepairLinks from '@/components/repair-centre/ServiceRepairLinks';
import RepairFieldPhotos from '@/components/services/RepairFieldPhotos';
import ServiceDeepDive from '@/components/services/ServiceDeepDive';
import UPSVisualPack from '@/components/services/UPSVisualPack';
import { AtsServiceVisuals, DbReference } from '@/components/repair-centre/reference/SwitchingReference';
import PageVisuals, { SERVICE_TOPIC } from '@/components/repair-centre/reference/PageVisuals';
import AtsPanelSheet from '@/components/reference/AtsPanelSheet';
import SpdSheet from '@/components/reference/SpdSheet';
import BatteryBankSheet from '@/components/reference/BatteryBankSheet';
import BatteryConnectionsSheet from '@/components/reference/BatteryConnectionsSheet';
import MotorStarterSheet from '@/components/reference/MotorStarterSheet';
import SecurityCalculators from '@/components/security/SecurityCalculators';

// Import client components
import ServiceDetailClient from './ServiceDetailClient';
// Lead capture for the #quote section below. All ten service pages previously
// shipped ZERO forms while publishing 4,700-7,300 words and 26-42 real prices.
import QuickInquiryForm from '@/components/forms/QuickInquiryForm';
import RfqForm from '@/components/forms/RfqForm';
import type { RfqConfig } from '@/lib/forms/rfqConfigs';

/** Service pages that use a category-specific form instead of the four-question one. */
const RFQ_BY_SLUG: Record<string, RfqConfig['id']> = {
  'generator-repairs': 'service-request',
  'motor-rewinding': 'service-request',
  'ups-systems': 'ups-sizing',
  'borehole-pumps': 'borehole-assessment',
};

interface Props {
  params: Promise<{ service: string }>;
}

// Generate static paths for all services
export async function generateStaticParams() {
  return getAllServiceSlugs().map(slug => ({
    service: slug
  }));
}

// Generate SEO metadata
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service: serviceSlug } = await params;
  const service = getServiceBySlug(serviceSlug);

  if (!service) {
    return { title: 'Service Not Found' };
  }

  return {
    title: service.metaTitle,
    description: service.metaDescription,
    keywords: service.keywords,
    openGraph: {
      title: service.metaTitle,
      description: service.metaDescription,
      type: 'website',
      url: `https://www.emersoneims.com/services/${service.slug}`,
      images: [
        {
          /*
           * FALLBACK CORRECTED 2026-09-21. It pointed at /images/og-default.jpg,
           * which does not exist and returns 404 — so on any service without a
           * heroImage the social preview fell back to nothing at all.
           *
           * It never fired in practice, because every service sets heroImage.
           * That was the worse problem: nine of the ten pointed at filenames
           * that were not in public/images either, so og:image 404d on nine of
           * ten service pages. A share on WhatsApp or LinkedIn showed no
           * preview image, on the pages where a B2B enquiry actually starts.
           *
           * Now falls back to the homepage hero, which is verified present.
           */
          url: service.heroImage || '/images/tnpl-diesal-generator-1000x1000-1920x1080.webp',
          width: 1200,
          height: 630,
          alt: service.name
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: service.metaTitle,
      description: service.metaDescription
    },
    alternates: {
      canonical: `https://www.emersoneims.com/services/${service.slug}`
    }
  };
}

/** Pricing tiers that state an amount (quote-only tiers are left out of structured data). */
function pricedTiers(service: NonNullable<ReturnType<typeof getServiceBySlug>>) {
  return service.pricingTiers.filter((t) => /\d/.test(t.price));
}

// Structured Data for Service
function generateStructuredData(service: NonNullable<ReturnType<typeof getServiceBySlug>>) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `https://www.emersoneims.com/services/${service.slug}#service`,
        name: service.name,
        description: service.description,
        provider: {
          '@type': 'LocalBusiness',
          '@id': 'https://www.emersoneims.com/#organization',
          name: 'Emerson Industrial Maintenance Services',
          telephone: BUSINESS_CONTACT.phoneIntl,
          email: BUSINESS_CONTACT.email,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Nairobi',
            addressCountry: 'KE'
          }
        },
        areaServed: {
          '@type': 'Country',
          name: 'Kenya'
        },
        // 2026-12-05: quote-only services (security) have no price; an Offer whose
        // "price" is the text "Request a quote" is invalid structured data, so the
        // catalogue is emitted only for tiers that carry a figure.
        ...(pricedTiers(service).length
          ? {
              hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: `${service.name} Pricing`,
                itemListElement: pricedTiers(service).map(tier => ({
                  '@type': 'Offer',
                  name: tier.name,
                  description: tier.description,
                  priceSpecification: {
                    '@type': 'PriceSpecification',
                    price: tier.price,
                    priceCurrency: 'KES'
                  }
                }))
              }
            }
          : {})
      },
      {
        '@type': 'FAQPage',
        mainEntity: service.faqs.map(faq => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer
          }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://www.emersoneims.com'
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: 'https://www.emersoneims.com/services'
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: service.name,
            item: `https://www.emersoneims.com/services/${service.slug}`
          }
        ]
      }
    ]
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { service: serviceSlug } = await params;
  const service = getServiceBySlug(serviceSlug);

  if (!service) {
    notFound();
  }

  const relatedServices = getRelatedServices(serviceSlug);
  const category = SERVICE_CATEGORIES.find(c => c.id === service.category);
  const diagnostics = getServiceDiagnostics(service.slug);
  const bible = getServiceBible(service.slug);
  const structuredData = generateStructuredData(service);

  return (
    <>
      {/* A PLAIN <script>, NOT next/script.
          This block was rendered with <Script> from next/script, which injects
          the tag client-side after hydration — so the Service schema never
          reached a crawler. Checked as Googlebot across all ten service pages
          on 2026-08-29: every one emitted LocalBusiness (inherited from the
          root layout, which uses a plain tag) and NOT ONE emitted Service.

          The consequence is that /services/ac-installation read to Google and
          to AI assistants as "a page on a local business's website" rather
          than "air conditioning installation, provided in Kenya" — the
          schema was written, correct, and invisible.

          Same defect as the BreadcrumbList that AutoBreadcrumb emitted through
          next/script and the eight client testimonials locked in a carousel.
          Structured data has to be in the server HTML; next/script cannot put
          it there. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <ServiceDetailClient
        service={service}
        relatedServices={relatedServices}
        category={category}
        trustBadges={
          service.slug === 'cummins-generators'
            ? TRUST_BADGES
            : TRUST_BADGES.filter((b) => !/warranty/i.test(b.title))
        }
        contact={BUSINESS_CONTACT}
        diagnostics={diagnostics}
        bible={bible}
      />

      {/* ENGINEERING REFERENCE — surfaces deep-dives for service slugs whose
          /solutions/* equivalents redirect here (ups, motor-rewinding, ac,
          borehole, ats). Renders nothing for other slugs. */}
      <ServiceDeepDive slug={service.slug} />

      {/* Contextual links into the Repair Centre. Added 2026-07-27 after an SEO
          audit found the Repair Centre had ONE inbound internal link from the
          whole site, leaving 54 routes and ~115,000 words isolated. Renders
          nothing for service slugs with no matching hub. */}
      <ServiceRepairLinks slug={service.slug} />

      {/* The owner’s 2026 repair photographs. Generator repairs only: the other
          service pages have no field photographs of their own yet. */}
      {service.slug === 'generator-repairs' && <RepairFieldPhotos />}

      {/* UPS schematic, curves and diagnostic gauges. Moved here from the
          retired hardcoded route app/services/ups-systems/page.tsx, which was
          shadowing this dynamic route and suppressing the bible, deep-dive,
          diagnostics, pricing, FAQs and structured data for this slug. */}
      {service.slug === 'ups-systems' && <UPSVisualPack />}

      {/* Illustrated engineering sections (2026-12-09, owner: every page modern with drawings and guidance). */}
      {service.slug === 'ats-changeover' && <AtsServiceVisuals />}
      {service.slug === 'distribution-boards' && <DbReference />}
      {/* Equipment drawing sheets (owner 2026-12-16). */}
      {service.slug === 'ats-changeover' && <div className="max-w-5xl mx-auto px-4"><AtsPanelSheet /></div>}
      {service.slug === 'distribution-boards' && <div className="max-w-5xl mx-auto px-4"><SpdSheet /></div>}
      {service.slug === 'ups-systems' && <div className="max-w-5xl mx-auto px-4"><BatteryBankSheet /></div>}
      {service.slug === 'ups-systems' && <div className="max-w-5xl mx-auto px-4"><BatteryConnectionsSheet /></div>}
      {service.slug === 'motor-rewinding' && <div className="max-w-5xl mx-auto px-4"><MotorStarterSheet /></div>}
      <PageVisuals topic={SERVICE_TOPIC[service.slug]} />

      {/* Electronic Security division (2026-12-05): planning calculators and the
          link back to the division hub. The calculators are client-side and
          estimate only; the heading and text here are server-rendered. */}
      {service.category === 'security' && (
        <section id="planning-calculators" className="py-16 bg-black scroll-mt-28">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-3xl md:text-4xl font-display text-brand-gold mb-3">
              {service.slug === 'electric-fencing' ? 'Electric fence planning calculator' : 'CCTV planning calculator'}
            </h2>
            <p className="text-white/80 mb-8 max-w-3xl">
              {service.slug === 'electric-fencing'
                ? 'Estimate the wire, supports, insulators, signs and earth spikes for your perimeter, and the battery or solar supply that keeps the fence live through a power cut.'
                : 'Estimate the recorder storage for the days of footage you need, the PoE switch budget, and the backup power that keeps the cameras recording through an outage.'}
            </p>
            <SecurityCalculators
              initial={service.slug === 'electric-fencing' ? 'fence' : 'cctv'}
              only={service.slug === 'electric-fencing' ? ['fence', 'power'] : ['cctv', 'power']}
            />
            <p className="mt-8 text-white/75">
              Part of our{' '}
              <Link href="/services/security-systems" className="text-brand-gold hover:underline">
                electronic security and perimeter protection
              </Link>{' '}
              division: {service.slug === 'electric-fencing' ? (
                <Link href="/services/cctv-installation" className="text-brand-gold hover:underline">CCTV installation</Link>
              ) : (
                <Link href="/services/electric-fencing" className="text-brand-gold hover:underline">electric fencing</Link>
              )}, backed by our{' '}
              <Link href="/services/ups-systems" className="text-brand-gold hover:underline">UPS</Link>,{' '}
              <Link href="/services/solar-energy" className="text-brand-gold hover:underline">solar</Link> and{' '}
              <Link href="/generators" className="text-brand-gold hover:underline">generator</Link> power services.
            </p>
            {/* 2026-12-05: the full illustrated guide lives once, on the hub; link to its sections. */}
            <nav aria-label="Security guide" className="mt-6 flex flex-wrap gap-2 text-sm">
              {[
                ['materials', 'Illustrated materials guide'],
                ['planner', 'Property planner'],
                ['positioning', service.slug === 'electric-fencing' ? 'Fence positioning' : 'Camera positioning tool'],
                ['power', 'Solar & generator backup'],
                ['troubleshooting', 'Operating & troubleshooting'],
              ].map(([id, label]) => (
                <Link key={id} href={`/services/security-systems#${id}`} className="rounded-full border border-brand-gold/40 px-3 py-1 text-brand-gold hover:bg-brand-gold/10">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </section>
      )}

      {/*
        LEAD CAPTURE — one section, all ten service pages.

        Measured against the market before building this. Every service page
        here carried ZERO forms while publishing 4,700-7,300 words and 26-42
        real prices. Meanwhile:

            Davis & Shirtliff   483 words, no prices, 2-4 forms per page
            Car & General     2,800 words, no prices, 27 forms on one page

        We were writing 6-11x more than the market leader, were the only
        supplier publishing prices at all, and then gave the buyer nowhere to
        leave their name. Best content, no bucket.

        BETTER IS NOT 27 FORMS. Car & General's 27 is one per product tile —
        the same generic box repeated until it becomes wallpaper. This is one
        form that already knows which service the visitor is reading, asks four
        questions instead of ten, states when we reply, and offers a phone and
        WhatsApp route for the many buyers here who will never fill anything in.

        `source` carries the slug through to /api/contact so enquiries can be
        attributed to the page that produced them — otherwise every lead looks
        identical in the inbox and no page can be shown to be earning its keep.
      */}
      <section
        id="quote"
        className="py-16 bg-gradient-to-b from-black via-amber-950/20 to-black scroll-mt-28"
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-start">
            <div>
              <h2 className="text-3xl md:text-4xl font-display text-brand-gold mb-4">
                Get a quote for {service.shortName.toLowerCase()}
              </h2>
              <p className="text-white/80 text-lg leading-relaxed mb-6">
                Tell us the site and what it has to run. We come back with a written
                scope and price — not a brochure range. If a smaller or simpler
                solution does the job, we will say so.
              </p>
              <ul className="space-y-3 text-white/75">
                <li className="flex gap-3">
                  <span className="text-brand-gold font-bold">✓</span>
                  <span>Engineers on site across all 47 counties</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-gold font-bold">✓</span>
                  <span>Genuine spare parts for the equipment we service</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-gold font-bold">✓</span>
                  <span>Independent — we fit the solution to your load, not to a quota</span>
                </li>
              </ul>
              <p className="mt-6 text-white/60 text-sm">
                Prefer to talk?{' '}
                <a
                  href={`tel:${BUSINESS_CONTACT.phoneIntl}`}
                  className="text-brand-gold hover:underline"
                >
                  {BUSINESS_CONTACT.phoneDisplay}
                </a>
                {' · '}
                <a
                  href={`https://wa.me/${BUSINESS_CONTACT.whatsapp}?text=${encodeURIComponent(
                    `Hello EmersonEIMS, I would like a quote for ${service.name}.`,
                  )}`}
                  className="text-brand-gold hover:underline"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  WhatsApp
                </a>
              </p>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-black/60 p-6 md:p-8 backdrop-blur">
              <h3 className="text-xl font-bold text-white mb-1">
                Request a {service.shortName.toLowerCase()} quote
              </h3>
              {/* No reply time: none is owner-confirmed (lib/business/responseTime.ts).
                  Repairs and UPS get their category form (external audit §4). */}
              {RFQ_BY_SLUG[service.slug] ? (
                <div className="mt-4">
                  <RfqForm kind={RFQ_BY_SLUG[service.slug]} source={`service-${service.slug}`} />
                </div>
              ) : (
                <>
                  <p className="text-white/60 text-sm mb-6">
                    Four questions; an engineer comes back to you.
                  </p>
                  <QuickInquiryForm
                    service={service.name}
                    ctaLabel="Get My Quote"
                    source={`service-${service.slug}`}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
