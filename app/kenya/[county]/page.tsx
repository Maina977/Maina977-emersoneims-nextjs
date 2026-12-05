import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { KENYA_LOCATIONS, getCountyBySlug } from '@/lib/data/kenya-locations';
import { commercialCentre } from '@/lib/seo/countyCentres';
import CountyPowerContent from '@/components/seo/CountyPowerContent';
import CountySiteConditions from '@/components/seo/CountySiteConditions';
import LocationEnquiry from '@/components/seo/LocationEnquiry';
import LocationProof from '@/components/seo/LocationProof';
import { SEO_SERVICES } from '@/lib/data/seo-services';
import { DEFAULT_OG_IMAGES } from '@/lib/seo/defaultOgImage';
import { CORE_SERVICE_SLUGS, COUNTY_SERVICE_SLUGS } from '@/lib/seo/kenyaIndexable';
import { RESPONSE_KENYA_WINDOW } from '@/lib/business/responseTime';
import {
  COMMAND_CENTRE_DISPLAY,
  COMMAND_CENTRE_TEL,
  serviceRegionForCounty,
} from '@/lib/business/serviceNetwork';

type Props = {
  params: Promise<{ county: string }>;
};

/*
 * THE TEN HEADLINE SERVICES, kept as the prominent grid at the top.
 *
 * The comment that stood here said "only these services have indexable
 * /kenya/<county>/<service> pages". That stopped being true on 2026-09-03,
 * when four whole trades — air conditioning, boreholes, automation and
 * incinerators — were restored to the county tier because narrowing it had
 * 308'd them away entirely. getIndexableKenyaParams() has built the wider
 * COUNTY_SERVICE_SLUGS set ever since, with its own reasoning recorded there:
 * "AC repair in Nairobi is not a near-duplicate of generator repair in
 * Nairobi. Different trade, different buyer, different search."
 *
 * The links here were never widened to match. Measured on the build of
 * 2026-09-21: 41 service pages are built for every county and 10 were linked,
 * so 1,457 pages across the 47 counties were indexable, in no sitemap, and
 * reachable from nowhere on the site. A page that nothing links and nothing
 * advertises can only be found by guessing its URL.
 */
/*
 * PLUMBING IS PROMOTED INTO THE HEADLINE GRID WITHOUT JOINING CORE.
 *
 * CORE_SERVICE_SLUGS does two jobs at once: it decides what this grid shows,
 * and it decides what pages get BUILT — county+service for all 47, and
 * constituency+service for every priority constituency. Adding plumbing to it
 * would have promoted the links and simultaneously generated a constituency
 * page for plumbing in every priority constituency, which is precisely the
 * "thousands of small pages" expansion we were asked not to do.
 *
 * The two jobs are separated here instead. The 94 county plumbing pages
 * already exist (lib/seo/countyServices.json, restored.plumbing), and they were
 * reachable only from the "more services" list below the fold — so a reader on
 * /kenya/kisumu saw ten trades, none of them plumbing, for a business line that
 * now has a division of its own. This adds the links and builds nothing new.
 */
const FEATURED_EXTRA_SLUGS = ['plumbing-installation', 'plumbing-repairs'];

const CORE_SERVICES = SEO_SERVICES.filter(
  (s) =>
    CORE_SERVICE_SLUGS.includes(s.slug) ||
    (FEATURED_EXTRA_SLUGS.includes(s.slug) && COUNTY_SERVICE_SLUGS.includes(s.slug))
);

/**
 * Every other service the route builds for this county. Listed below the main
 * grid so the ten headline trades keep their prominence, but listed — because
 * the route builds these pages and something has to reach them.
 */
const MORE_SERVICES = SEO_SERVICES.filter(
  (s) =>
    COUNTY_SERVICE_SLUGS.includes(s.slug) &&
    !CORE_SERVICE_SLUGS.includes(s.slug) &&
    !FEATURED_EXTRA_SLUGS.includes(s.slug),
);

// Generate static params for all counties
export async function generateStaticParams() {
  return KENYA_LOCATIONS.map((county) => ({
    county: county.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const county = getCountyBySlug(resolvedParams.county);

  if (!county) {
    return { title: 'County Not Found' };
  }

  /*
   * WRITTEN TO FIT A SEARCH RESULT, not to fill a field.
   *
   * Measured on the live site 2026-08-26: the previous title ran 72 characters
   * and the description 239. Google renders roughly 60 and 158. On /kenya/nairobi
   * the part that fell off the end was "Call +254768860665" — the phone number
   * was written into every one of these 990 pages and displayed on none of them.
   * The constituency list and population count were also past the cut, so they
   * cost bytes on 990 URLs and were never read.
   *
   * The title now leaves room for the "| EmersonEIMS Kenya" the root layout
   * appends (20 characters), which is what pushed it over in the first place.
   */
  /*
   * LEAD WITH THE TOWN PEOPLE ACTUALLY SEARCH.
   *
   * Sixteen of the 47 counties are known commercially by their principal town,
   * not by the county: Uasin Gishu is Eldoret, Trans Nzoia is Kitale, Laikipia
   * is Nanyuki. Buyers type the town. Until 2026-09-03 the title of the page
   * serving Kenya's fifth-largest city read "Generators & Solar in Uasin Gishu
   * County" and did not contain the word Eldoret anywhere.
   *
   * Naming both keeps the county term (which some people do use, and which
   * matches the H1 and breadcrumb) while putting the searched word first. The
   * longest result is "Generators & Solar in Kapenguria, West Pokot" at 44
   * characters, which still leaves room for the 20 the root layout appends.
   */
  const centre = commercialCentre(county.slug, county.name);

  const title = centre
    ? `Generators & Solar in ${centre}, ${county.name}`
    : `Generators & Solar in ${county.name} County`;

  const description = centre
    ? `Generator installation, repair and maintenance in ${centre} and across ${county.name} County. Solar, UPS and boreholes too. 24/7 emergency response — call +254768860665.`
    : `Generator installation, repair and maintenance in ${county.name} County. Solar, UPS and boreholes too. 24/7 emergency response — call +254768860665.`;

  return {
    title,
    description,
    keywords: [
      `generators ${county.name}`,
      `generator companies ${county.name}`,
      `generator repair ${county.name}`,
      `generator maintenance ${county.name}`,
      `generator rental ${county.name}`,
      `diesel generators ${county.name}`,
      `power solutions ${county.name}`,
      `solar installation ${county.name}`,
      `${county.name} county generators`,
      ...county.constituencies.slice(0, 5).map(c => `generators ${c.name}`),
    ].join(', '),
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'en_KE',
      url: `https://www.emersoneims.com/kenya/${county.slug}`,
      siteName: 'EmersonEIMS',
      // A page-level openGraph replaces the root one, images included.
      images: DEFAULT_OG_IMAGES,
    },
    alternates: {
      canonical: `https://www.emersoneims.com/kenya/${county.slug}`,
    },
  };
}

export default async function CountyPage({ params }: Props) {
  const resolvedParams = await params;
  const county = getCountyBySlug(resolvedParams.county);

  if (!county) {
    notFound();
  }

  const serviceRegion = serviceRegionForCounty(county.slug);

  // Get neighboring counties (same region)
  const neighboringCounties = KENYA_LOCATIONS
    .filter(c => c.region === county.region && c.slug !== county.slug)
    .slice(0, 4);

  // Constituency names render as plain text for every county. Until
  // 2026-12-04 the priority counties linked them; /kenya/<county>/<anything>
  // now answers 410 Gone (middleware guard 0-T, SEO recovery plan step 2), so
  // nothing on this page links into that tier any more. The service grids and
  // the OfferCatalog service URLs were unlinked for the same reason.

  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      {/* Schema.org JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: `EmersonEIMS - ${county.name} County`,
            description: `Generator services in ${county.name} County, Kenya`,
            url: `https://www.emersoneims.com/kenya/${county.slug}`,
            telephone: '+254768860665',
            email: 'info@emersoneims.com',
            areaServed: {
              '@type': 'AdministrativeArea',
              name: `${county.name} County`,
              containedInPlace: { '@type': 'Country', name: 'Kenya' }
            },
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Generator Services',
              itemListElement: CORE_SERVICES.map((service, i) => ({
                '@type': 'Offer',
                itemOffered: {
                  '@type': 'Service',
                  name: `${service.name} in ${county.name}`
                },
                position: i + 1
              }))
            }
          })
        }}
      />

      <div className="eims-shell py-0">
        {/* Breadcrumb */}
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li>/</li>
            <li><Link href="/kenya" className="hover:text-white">Kenya</Link></li>
            <li>/</li>
            <li className="text-white">{county.name} County</li>
          </ol>
        </nav>

        {/* Hero Section */}
        <div className="mb-16 text-center">
          <div className="inline-block px-4 py-1 rounded-full bg-amber-400/10 text-amber-400 text-sm mb-4">
            {county.region} Region
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent">
            Generator Services in {county.name} County
          </h1>
          <p className="text-xl text-gray-400 max-w-4xl mx-auto mb-4">
            Professional generator installation, repair, maintenance, and rental services
            across all <span className="text-cyan-400 font-bold">{county.constituencies.length} constituencies</span> in {county.name} County.
          </p>
          <p className="text-gray-400 mb-8">
            Serving {county.population.toLocaleString()}+ residents with 24/7 emergency support
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact"
              className="inline-block bg-amber-500 text-black px-8 py-4 rounded-full font-bold hover:bg-amber-400 transition-colors"
            >
              Get a Free Quote in {county.name}
            </Link>
            <a
              href="tel:+254768860665"
              className="inline-block bg-white/10 text-white px-8 py-4 rounded-full font-bold hover:bg-white/20 transition-colors border border-white/20"
            >
              Call +254 768 860 665
            </a>
          </div>
        </div>

        {/*
          COVERAGE LINE (owner-confirmed 2026-12-04, approved 2026-12-05).
          One sentence, deliberately: it is the same on 47 sibling pages, so
          it must stay small enough not to raise their overlap (compliance
          gate rule 2; measured in tests/regression/county-coverage-overlap-
          2026-12-05.test.tsx). The detail lives once, on /service-network.
          Partner workshop names are not published.
        */}
        {serviceRegion && (
          <aside
            data-coverage-line=""
            className="mb-12 max-w-3xl mx-auto text-center text-sm text-gray-300 rounded-xl bg-white/5 border border-white/10 px-4 py-3"
          >
            Served by our {serviceRegion} mobile workshop · partner workshop in {county.name} County
            · {RESPONSE_KENYA_WINDOW} · 24-hour command centre{' '}
            <a href={`tel:${COMMAND_CENTRE_TEL}`} className="text-amber-400 hover:underline">
              {COMMAND_CENTRE_DISPLAY}
            </a>
            .{' '}
            <Link href="/service-network" className="text-amber-400 hover:underline">
              How our service network works
            </Link>
          </aside>
        )}

        {/*
          Per-county engineering. This is the section that makes the 47 county
          pages genuinely different from one another rather than the same page
          with a place name swapped in — measured at 98% identical vocabulary
          before this was added, which is why Google was consolidating
          unrelated counties onto a single canonical.

          Every figure comes from a sourced elevation (see
          lib/data/kenya-county-conditions.ts). Renders nothing for a county
          with no sourced record.
        */}
        <CountySiteConditions
          countySlug={county.slug}
          countyName={county.name}
          region={county.region}
          population={county.population}
        />

        {/*
          On-page enquiry. Before this, every /kenya/* page rendered zero forms
          — a visitor ready to buy had to leave for /contact first.
        */}
        {/* Named client proof BEFORE the form — trust, then the ask. */}
        <LocationProof countySlug={county.slug} locationName={`${county.name} County`} />

        <LocationEnquiry
          locationName={`${county.name} County`}
          source={`kenya-${county.slug}`}
        />

        {/* Services Grid */}
        <div className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
            Our Services in {county.name} County
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {CORE_SERVICES.map((service) => (
              <div
                key={service.id}
                className="p-4 rounded-xl bg-white/5 border border-white/10"
              >
                <h3 className="text-white font-medium text-center">
                  {service.shortName}
                </h3>
              </div>
            ))}
          </div>

          {/* The remaining trades this county has pages for. Plain links, no
              generated prose: this exists so every page the route builds is
              reachable from the county it belongs to. */}
          {MORE_SERVICES.length > 0 && (
            <div className="mt-10">
              <h3 className="text-lg font-semibold text-white/90 mb-4 text-center">
                More trades we cover in {county.name}
              </h3>
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                {MORE_SERVICES.map((service) => (
                  <li key={service.id}>
                    <span className="text-sm text-gray-400">
                      {service.shortName}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Constituencies */}
        <div className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
            Service Areas in {county.name} County
          </h2>
          <p className="text-gray-400 text-center mb-8">
            We provide generator services in all {county.constituencies.length} constituencies
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {county.constituencies.map((constituency) => (
              <div
                key={constituency.slug}
                className="p-3 rounded-lg bg-white/5 border border-white/10 text-center"
              >
                <span className="text-white text-sm">{constituency.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/*
          REMOVED 2026-09-29 — "Popular Generator Services in {county}".

          It mapped CORE_SERVICES.slice(0, 6) to the same
          /kenya/<county>/<service> URLs the grid above already links, with the
          same anchor text, on the same page. Six duplicate links and seven
          further repetitions of the county name, carrying no destination a
          reader could not already reach.

          Measured on the live /kenya/nairobi before this change: "Nairobi"
          appeared 94 times in 1,267 words — 7.4% density, 68 of them inside
          anchor text. That is the shape Google's keyword-stuffing and
          doorway-page guidance describes, and this site has already been
          demoted once for scaled location content. Nothing here was hidden or
          deceptive, but a second block of identical links exists for a crawler,
          not for a visitor, and the standing rule on this project is that we do
          not ship those.

          The links themselves are not lost: all 44 county+service pages remain
          linked once each from the grid and the "more trades" list above.
        */}

        {/* Why Choose Us */}
        <div className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
            Why Choose EmersonEIMS in {county.name}?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
              <div className="text-4xl font-bold text-amber-400 mb-2">24/7</div>
              <div className="text-gray-400">Emergency Support</div>
              <p className="text-xs text-gray-400 mt-2">Available across {county.name}</p>
            </div>
            <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
              {/*
                Was "15+ Years Experience". EmersonEIMS has operated in Kenya
                since 2011 (owner-confirmed 2026-11-06) — so "15+" was not
                true, and any hard-coded countdown goes stale the moment it is
                written. The founding year states more, cannot drift, and needs
                no maintenance. (A computed `new Date()` was rejected: the
                hydration guard blocks non-deterministic server renders.)
              */}
              <div className="text-4xl font-bold text-cyan-400 mb-2">2011</div>
              <div className="text-gray-400">Operating in Kenya since</div>
              <p className="text-xs text-gray-400 mt-2">Engineering-led, owner-run</p>
            </div>
            <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
              <div className="text-4xl font-bold text-purple-400 mb-2">{county.constituencies.length}</div>
              <div className="text-gray-400">Areas Covered</div>
              <p className="text-xs text-gray-400 mt-2">In {county.name} County</p>
            </div>
            <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
              <div className="text-4xl font-bold text-green-400 mb-2">1000+</div>
              <div className="text-gray-400">Happy Clients</div>
              <p className="text-xs text-gray-400 mt-2">Nationwide</p>
            </div>
          </div>
        </div>

        {/* Nearby Counties */}
        {neighboringCounties.length > 0 && (
          <div className="mb-16">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
              Generator Services in Nearby Counties
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {neighboringCounties.map((nearbyCounty) => (
                <Link
                  key={nearbyCounty.slug}
                  href={`/kenya/${nearbyCounty.slug}`}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-400/50 hover:bg-white/10 transition-all text-center"
                >
                  <div className="text-white font-medium">{nearbyCounty.name}</div>
                  <div className="text-xs text-gray-400">{nearbyCounty.constituencies.length} constituencies</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* UNIQUE PER-COUNTY ENGINEERING CONTENT (region/altitude/towns-driven) */}
        <CountyPowerContent county={county} />

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-amber-500/20 to-cyan-500/20 p-8 md:p-12 rounded-3xl border border-white/10">
          <h2 className="text-3xl font-bold mb-4">
            Need Generator Services in {county.name}?
          </h2>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
            Contact our team for professional generator installation, repair, and maintenance
            anywhere in {county.name} County. Technician site surveys and competitive quotes (survey fee deducted from the contract when work is awarded).
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact"
              className="inline-block bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-gray-200 transition-colors"
            >
              Request a Quote
            </Link>
            <a
              href="https://wa.me/254768860665?text=Hello%20EmersonEIMS%2C%20I%20would%20like%20to%20ask%20about%20your%20services."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-green-700 text-white px-8 py-4 rounded-full font-bold hover:bg-green-800 transition-colors"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)
