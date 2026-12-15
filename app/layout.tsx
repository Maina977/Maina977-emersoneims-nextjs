import type { Metadata, Viewport } from "next";
// `headers` is deliberately NOT imported. Calling it in this root layout opted
// every page into dynamic rendering — see the note in generateMetadata below.
import PerformanceBoot from "@/components/performance/PerformanceBoot";
import localFont from "next/font/local";
import "./globals.css";
import "@/styles/accessibility.css"; // WCAG 2.1 AAA Accessibility Styles

// ═══════════════════════════════════════════════════════════════════════════════
// PERFORMANCE OPTIMIZED IMPORTS
// Critical components loaded directly, non-critical loaded in client wrapper
// ═══════════════════════════════════════════════════════════════════════════════
import TeslaStyleNavigation from '@/components/navigation/TeslaStyleNavigation';
import PremiumFooter from '@/components/layout/PremiumFooter';
import B2BSiteStrip from '@/components/b2b/B2BSiteStrip';
import { OrganizationSchema, WebSiteSchema } from '@/components/seo/StructuredData';
// AutoBreadcrumb is intentionally not imported — see the note at its former
// mount point below. The component file itself is unchanged.
// FAQSchema is intentionally not imported — see the note where it used to be
// rendered, below. The component file is still there if it is ever wanted on a
// page that actually displays its questions.
import SkipToContent from '@/components/accessibility/SkipToContent';
import { ScreenReaderAnnouncerProvider } from '@/components/accessibility/ScreenReaderAnnouncer';
import { KeyboardShortcutsHelper } from '@/components/accessibility/FocusManagement';
import { AntiScrapingMeta } from '@/components/security/SecurityShield';
import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
// getMessages / getLocale are deliberately NOT imported: both are
// request-scoped and forced every page in the app to render dynamically.
import { defaultLocale } from '@/i18n';
import enMessages from '@/messages/en.json';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import GoogleTags from '@/components/analytics/GoogleTags';
import { BOOT_WATCHDOG_SCRIPT } from '@/lib/loading/bootWatchdog';
import WebVitalsReporter from '@/components/analytics/WebVitalsReporter';
import { ALL_SERVICES } from '@/lib/services/allServices';
import { DEFAULT_OG_IMAGES } from '@/lib/seo/defaultOgImage';

// ═══════════════════════════════════════════════════════════════════════════════
// PERFORMANCE: All non-critical components loaded AFTER page is interactive
// This reduces initial JS bundle by ~500KB and improves FCP by 2-3 seconds
// ═══════════════════════════════════════════════════════════════════════════════

// Client-side only components wrapper (loaded after page is interactive)
import ClientSideComponents from '@/components/layout/ClientSideComponents';

// DEFERRED: All these load 2 seconds AFTER page is interactive
// DeferredComponents is a 'use client' component that handles its own deferred loading
import DeferredComponents from '@/components/layout/DeferredComponents';

// 2026-12-03 (Vercel cost audit): hourly regeneration of every page (~3,400 pages, ~440 KB each) produced
// 3.26 million billed ISR writes in November. Content changes arrive with deployments, so pages are now static until the next deploy;
// pages that need fresher data set their own lower value (or fetch revalidate), which still wins.
export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)

// FONT - self-hosted. Deliberately NOT next/font/google.
//
// next/font/google downloads Inter from fonts.gstatic.com during every build.
// That puts a third-party service on the critical path of a deploy: when the
// request timed out, the build failed outright with "Failed to fetch `Inter`
// from Google Fonts" and nothing shipped. A release must not depend on a
// network call to a host we do not control.
//
// app/fonts/Inter-Variable.woff2 is the latin subset (U+0000-00FF) of Inter
// v20 exactly as Google serves it, 48 KB. It is a VARIABLE font - the one file
// covers the whole 100-900 axis, so the old config's three separate weights
// bought nothing. Inter is SIL Open Font License 1.1, which permits bundling.
//
// adjustFontFallback synthesises a metric-matched Arial face for the moment
// before the webfont paints, so the swap does not shift the page. CLS here was
// measured at 0.62 against a 0.10 "good" threshold; it is not a budget to
// spend carelessly.
const inter = localFont({
  src: './fonts/Inter-Variable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: true,
  variable: '--font-inter',
  adjustFontFallback: 'Arial',
});

// The fallback above is matched to Inter's AVERAGE (mostly lower-case) width.
// The nav bar is set in spaced upper-case semibold, where that fallback runs
// about 8% wide, so the bar shifted when Inter arrived (layout shift fix
// 2026-11-22). The nav uses .nav-caps-font instead: Inter first, then Arial
// scaled to Inter's measured upper-case width (98%, from the nav labels'
// widths in both faces; ascent/descent kept equal to Inter's 0.96875/0.2412).
const INTER_PRIMARY_FAMILY = inter.style.fontFamily.split(',')[0].trim();

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

/*
 * 2026-12-06 (owner: "we have so many products and services that are never mentioned"). The catalogue
 * below listed only the 13 registry services, so search engines were told nothing about generator
 * sales, rental, leasing, used sets, spare parts, overhauls, high-voltage work, fabrication, the repair
 * centre, security, AC, borehole drilling or solar inverters. Each entry is a real service with its own
 * existing page; name and URL only (no descriptions, no prices), and no @id because these pages do not
 * declare a matching Service node.
 */
const MORE_OFFERS: ReadonlyArray<readonly [string, string]> = [
  ['New VOLTKA Generators (10–3000 kVA)', '/voltka'],
  ['Used Generators for Sale', '/generators/used'],
  ['Generator Installation', '/generators/installation'],
  ['Generator Maintenance & Overhaul', '/generators/maintenance'],
  ['Generator Workshop Repairs & Rebuilds', '/generators/workshop-services'],
  ['Generator Rental', '/generators/rental'],
  ['Generator Leasing', '/generators/leasing'],
  ['Generator Spare Parts', '/generators/spare-parts'],
  ['Electric Fencing & CCTV', '/services/security-systems'],
  ['Air Conditioning', '/services/air-conditioning'],
  ['Borehole Drilling', '/services/borehole-drilling'],
  ['Solar Inverters', '/services/solar-inverters'],
  ['High-Voltage Systems (11/33 kV)', '/solutions/high-voltage'],
  ['Steel Fabrication, Canopies & Fuel Tanks', '/fabrication'],
  ['Electronics, Inverter & UPS Repair Centre', '/repair-centre'],
  ['Generator Synchronisation & Paralleling', '/services/generator-synchronisation'],
  ['Generator Load Bank Testing', '/services/load-bank-testing'],
  ['Power Factor Correction', '/services/power-factor-correction'],
  ['Cold Room Installation & Repair', '/services/cold-rooms'],
  ['Water Treatment Systems', '/services/water-treatment'],
  ['PLC & VFD Repair', '/repair-centre/industrial-electronics'],
  ['Inverter Repair', '/repair-centre/inverters'],
  ['UPS Repair', '/repair-centre/ups'],
  ['Maintenance Contracts', '/maintenance-hub'],
];

const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const yandexVerification = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION;
// Bing/MSN ownership verification. Set NEXT_PUBLIC_BING_SITE_VERIFICATION to the
// real token from Bing Webmaster Tools. Until then we emit nothing — a fake
// placeholder token previously shipped here and never verified the site.
const bingSiteVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;

// One viewport tag per page; pinch zoom allowed (WCAG 1.4.4).
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, viewportFit: "cover" };

export async function generateMetadata(): Promise<Metadata> {
  // Self-referential canonical derived from the request path (middleware sets
  // `x-pathname`). Pages that declare their own alternates.canonical override
  // this. Previously the root layout hard-coded the canonical to the site root,
  // so every page canonicalised to the homepage — the root cause of Search
  // Console's "Duplicate without user-selected canonical".
  //
  // The `|| "/"` fallback used to run whenever the header was absent, which is
  // exactly what happens on a STATICALLY PRERENDERED route — headers() has no
  // request to read at build time. /generators/case-studies hit this and
  // shipped canonical=<homepage>, re-creating the very bug described above on
  // that page. An absent header yielded NO canonical rather than a wrong one:
  // Google treating a URL as its own canonical is far less damaging than being
  // told it duplicates the homepage. Any statically prerendered page must
  // declare its own alternates.canonical.
  //
  // THE headers() CALL IS NOW GONE (2026-08-29), and the condition above is
  // satisfied instead: scripts/add-canonicals.mjs gave 117 static routes their
  // own self-referential canonical, joining the 147 that already had one.
  //
  // WHY IT HAD TO GO. Reading headers() in the ROOT layout opts every page on
  // the site into dynamic rendering. The visible cost was the response header
  //     Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
  // on every URL — Next's default for a dynamically rendered route. That tells
  // every visitor's browser never to store a page, so repeat visits
  // re-downloaded the entire document (440KB of HTML on the homepage) instead
  // of revalidating a cached copy, and it silently overrode the policy this
  // project deliberately tuned in vercel.json
  //     public, max-age=0, s-maxage=60, stale-while-revalidate=300
  // which exists so the edge can answer instantly and refresh behind the user.
  //
  // With this removed the site prerenders and `export const revalidate`
  // above governs freshness (static until the next deploy since 2026-12-03).
  //
  // IF YOU ADD A ROUTE: give it its own alternates.canonical. Do not restore
  // headers() here to cover it — that trades one page's canonical for every
  // page's cacheability.
  const canonical: string | undefined = undefined;

  return {
  metadataBase: new URL(siteUrl),
  title: {
    // 57 characters. The previous default was 88 and was cut at "...Partner
    // for Industr", losing healthcare, telecom and Kenya. Leading with the
    // equipment rather than the company name puts the searcher's own words
    // first; the brand still fits.
    default: "Generators, Solar & UPS for Kenyan Industry | EmersonEIMS",
    template: "%s | EmersonEIMS Kenya"
  },
  /*
   * 465 characters became 152.
   *
   * This is the site-wide fallback description \u2014 it appears in search results
   * for any page that does not set its own, so it is the most-served piece of
   * ad copy on the site. It listed nineteen services in one breath. Google
   * renders roughly 155 characters, so everything from "distribution boards"
   * onward was written, shipped and never read by anyone, and the part that
   * WAS visible was a keyword list rather than a reason to click.
   *
   * What replaces it leads with the three things people actually search for,
   * then the two facts that decide a B2B purchase: the price floor and the
   * warranty. 2026-11-05: the "From KES 280,000" price floor was removed; it
   * was not in the owner-confirmed price list (lib/pricing/voltkaConfirmedPrices.ts).
   * The warranty is the owner-confirmed two years.
   */
  description: "Generators, solar and UPS for Kenyan industry \u2014 supplied, installed and serviced in all 47 counties. 2-year warranty on new sets. 24/7 callout.",
  // NOTE: Keywords meta tag removed - Google has ignored this tag since 2009
  // SEO is achieved through quality content, proper H1-H6 structure, and semantic HTML
  authors: [{ name: "EmersonEIMS" }],
  creator: "EmersonEIMS",
  publisher: "EmersonEIMS",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: siteUrl,
    siteName: "EmersonEIMS",
    title: "EmersonEIMS | B2B Power & Engineering Partner for Kenyan Industry",
    description: "Engineering-grade generators, solar, UPS, motors, HVAC, boreholes and incinerators for manufacturing, healthcare, telecom and commercial property in Kenya. SLA maintenance, 24/7 emergency response. Call +254768860665.",
    // Shared with pages that declare their own openGraph (which replaces this
    // object wholesale): see lib/seo/defaultOgImage.ts.
    images: DEFAULT_OG_IMAGES,
    countryName: "Kenya",
    phoneNumbers: ["+254 768 860 665", "+254 782 914 717"],
    emails: [
      "info@emersoneims.com",
      "emersoneimservices@emersoneims.com",
      "generators@emersoneims.com",
      "solar@emersoneims.com",
      "sally@emersoneims.com",
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EmersonEIMS | B2B Power & Engineering Partner Kenya",
    description: "B2B power & engineering for industry, healthcare, telecom & construction in Kenya. Generators, solar, UPS, HVAC, boreholes, incinerators. SLA maintenance + 24/7 emergency. Call +254768860665.",
    images: [`${siteUrl}/og-image.jpg`],
    creator: "@EmersonEIMS",
    site: "@EmersonEIMS",
  },
  ...(process.env.NEXT_PUBLIC_FACEBOOK_APP_ID && {
    facebook: {
      appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID,
    }
  }),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
    ...(yandexVerification ? { yandex: yandexVerification } : {}),
  },
  // Omitted entirely when the path is unknown — see the note above generateMetadata.
  ...(canonical ? { alternates: { canonical } } : {}),
  category: 'technology',
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDev = process.env.NODE_ENV !== 'production';

  /*
   * Locale and messages are supplied as CONSTANTS, not fetched per request.
   *
   * getLocale() and getMessages() are next-intl's request-scoped server APIs.
   * Calling either one marks this render dynamic — and because this is the
   * ROOT layout, that made all ~3,400 pages dynamic, which is what produced
   *     Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
   * on every URL and stopped any browser from ever caching a page.
   *
   * Removing the cookie read from i18n.ts was necessary but not sufficient:
   * these two calls kept the request scope alive on their own. The build route
   * table still showed the homepage as dynamic afterwards.
   *
   * There is nothing left for them to resolve. The switcher that used to set
   * NEXT_LOCALE was removed from the nav on 2026-07-31 and the translation
   * hooks in SciFiHeader are commented out, so every visitor already received
   * the default locale. Passing it directly is what was happening in practice,
   * now stated honestly and cheaply.
   *
   * NextIntlClientProvider still wraps the tree below, so useTranslations()
   * keeps working for any component that wants it. Restoring real multilingual
   * support means locale-prefixed routes (/sw/...) with generateStaticParams,
   * which keeps pages static — not reinstating a request-scoped read here.
   */
  const locale = defaultLocale;
  const messages = enMessages;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    /*
     * THE CANONICAL ENTITY ANCHOR.
     *
     * This node had no @id, which caused two separate problems.
     *
     * 1. A DANGLING REFERENCE. The OfferCatalog below already points its
     *    provider at `${siteUrl}/#organization` — but nothing declared that
     *    @id, so every Offer referenced a company node that did not exist.
     * 2. TWO COMPANIES INSTEAD OF ONE. Page-level Organization nodes (e.g.
     *    app/kenya/page.tsx) also had no @id and used a different name —
     *    "Emerson EiMS Kenya" against this node's "EmersonEIMS". A 400-page
     *    audit found 114 URLs each carrying two unlinked Organization or
     *    LocalBusiness entities, so a crawler had no way to know they were the
     *    same business, and the trust signals split between them.
     *
     * An @id is how schema.org expresses identity. Every other node that
     * describes this company must reuse this exact string so the graph
     * resolves to one entity rather than several.
     */
    "@id": `${siteUrl}/#organization`,
    // NAP consistency with the Google Business Profile matters for local
    // ranking: Google associates a site with a listing partly by matching name,
    // address and phone. The listing is registered as "EMERSON INDUSTRIAL
    // MAINTENANCE SERVICES - GENERATOR SALES AND MAINTENANCE IN KENYA" while this
    // schema declared only "EmersonEIMS", so the two did not corroborate each
    // other. The trading name stays primary; the registered listing name is now
    // carried as alternateName so both match something.
    //
    // 2026-12-06: the Business Profile name is now "EMERSON INDUSTRIAL MAINTENANCE SERVICES LIMITED"
    // (owner screenshot 2026-12-05), so alternateName/legalName follow it. The registered name is
    // stated in full so search engines and AI assistants can identify the company. Owner 2026-12-06:
    // describe who we are (registered in Kenya, founded 2011) and do not mention any other company.
    "name": "EmersonEIMS",
    "legalName": "Emerson Industrial Maintenance Services Limited",
    "alternateName": ["Emerson Industrial Maintenance Services Limited", "Emerson EIMS"],
    "disambiguatingDescription": "Kenyan electrical and power engineering company registered in Kenya, founded in 2011 in Nairobi.",
    "url": siteUrl,
    "logo": `${siteUrl}/images/logo-tagline.png`,
    "image": `${siteUrl}/og-image.jpg`,
    "description": "EmersonEIMS — B2B power & engineering partner in Kenya. Generators, solar, UPS, motors, HVAC, boreholes and incinerators, with SLA-backed maintenance and 24/7 emergency response reaching all 47 counties.",
    "telephone": "+254768860665",
    "email": "info@emersoneims.com",
    "address": {
      "@type": "PostalAddress",
      /*
       * streetAddress and postalCode were MISSING here, so the site-wide
       * LocalBusiness node — the primary one Google reads — published
       * "streetAddress: undefined, postalCode: undefined".
       *
       * That matters beyond tidiness. Google corroborates a Business Profile
       * against the website's address: name, address and phone have to agree
       * across both. An incomplete address on the canonical node weakens that
       * match, which is exactly the signal a local listing depends on.
       *
       * The values are not invented. They are what the site already tells
       * humans on /contact ("Embakasi, off Airport North Road, Nairobi (Near
       * KEMSA Head Office)") and what two other schema blocks already publish
       * identically — app/generators/layout.tsx and components/common/
       * SEOHead.tsx both carry this street and this postcode. This node was
       * the outlier. 00521 is the owner-confirmed postcode; an earlier session
       * once inferred 00519 and split the NAP across three codes, so it is
       * stated here explicitly rather than left to be guessed again.
       */
      "streetAddress": "Embakasi, off Airport North Road",
      "postalCode": "00521",
      "addressCountry": "KE",
      "addressLocality": "Nairobi",
      "addressRegion": "Nairobi County"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": -1.3134,
      "longitude": 36.9189
    },
    /*
     * hasMap and areaServed were both absent. They are two of the signals
     * Google reads when deciding whether a business belongs in a local pack or
     * a Maps result, and their absence is invisible on the page — the site
     * looked complete while telling Google less than it could.
     *
     * hasMap does NOT use a place-ID URL, because a place ID is not something
     * to guess: a wrong one points Google at a different business.
     *
     * It searches by NAME AND ADDRESS rather than by the coordinates above.
     * Those coordinates are rounded to two decimal places, which is about 1.1 km
     * of slack — enough to land in the wrong block, and a coordinate search that
     * lands in the wrong block resolves to somebody else's premises. A name and
     * street query is built from data this site already publishes and points at
     * the business itself.
     *
     * DONE 2026-12-12: hasMap is now the verified Business Profile's own Maps
     * URL (cid read from the managed profile itself, not guessed), and the same
     * URL is in sameAs below. Original note: replace this with the canonical
     * Business Profile URL the moment it is to hand, and add the same URL to sameAs below. That pair is the strongest
     * association Google has between this site and the verified listing, and
     * right now the site does not link to its own Business Profile at all.
     *
     * areaServed states Kenya. The Business Profile currently lists five towns
     * (Ruiru, Nairobi, Mlolongo, Tatu City, Athi River), which under-claims
     * what the owner has confirmed and what this site says throughout — the
     * mobile workshop reaches all 47 counties. The listing's service area
     * should be widened to match; until it is, the two disagree, and this is
     * the side that reflects the business.
     */
    // hasMap and geo: the verified Google Business Profile pin (plus code MWP9+JHQ, near KEMSA, off Airport North Road), 2026-12-12.
    // The old -1.3200, 36.8900 was an area guess ~3 km west, and the old hasMap search could land on a duplicate listing.
    "hasMap": "https://maps.google.com/?cid=17086538953638754114",
    "areaServed": {
      "@type": "Country",
      "name": "Kenya"
    },
    /*
     * HOURS MATCH THE GOOGLE BUSINESS PROFILE EXACTLY (owner-supplied
     * 2026-08-29). They did not before: this schema published Mon–Fri
     * 08:00–18:00 and Sat 09:00–16:00, while the verified listing says
     * Mon–Sat 08:00–17:00 with Sunday closed.
     *
     * Google cross-checks a listing against the site's structured data, and
     * conflicting hours are one of the things that weakens that match — and
     * worse, sends a customer to a closed workshop at 17:30 on a Tuesday
     * because the website told them it was open. If the real hours change,
     * change them in the Business Profile and here in the same sitting.
     */
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        "opens": "08:00",
        "closes": "17:00"
      }
    ],
    "priceRange": "$$$",
    "currenciesAccepted": "KES, USD",
    "paymentAccepted": "Cash, M-Pesa, Bank Transfer, Credit Card",
    // NOTE: AggregateRating intentionally omitted. Google's structured-data
    // policy prohibits self-asserted aggregate ratings without on-page,
    // user-generated reviews. We will reintroduce this only when reviews
    // are sourced from a verifiable third party (Google Business Profile,
    // Trustpilot) and rendered on the page itself.
    /*
     * sameAs is how Google reconciles this business with its other profiles,
     * so every entry has to resolve to a real one. The three that were here
     * did not — checked 2026-08-29:
     *     facebook.com/EmersonEIMS            HTTP 400
     *     linkedin.com/company/emersoneims    HTTP 404
     *     twitter.com/EmersonEIMS             a DIFFERENT handle from the real
     *                                         account, which is @mitumba_s
     * Pointing sameAs at profiles that do not exist gives Google nothing to
     * corroborate and asserts a presence the business does not have.
     *
     * OWNER-CONFIRMED 2026-10-06: the four below are the business's own
     * accounts. X, Instagram and TikTok answered 200 that day; Facebook
     * answers 400 to automated requests, so it rests on the owner's word.
     * Put the same URLs in the Google Business Profile so the two agree.
     */
    "sameAs": [
      // X (@mitumba_s) link removed 2026-12-05 at the owner's request: login lost. Restore when access is regained.
      "https://www.facebook.com/profile.php?id=100090175376280",
      "https://www.instagram.com/emersoneims",
      // Verified Google Business Profile (same URL as hasMap), 2026-12-12.
      "https://maps.google.com/?cid=17086538953638754114"
      // TikTok @emersoneims removed 2026-12-12: tiktok.com answers "Couldn't find this account" (checked in a browser; no archived copy, no other handle found). It was owner-confirmed and live on 2026-10-06, so restore the URL if the account is recovered or re-created.
    ],
    /*
     * From the verified Google Business Profile: opening date 1 March 2011.
     * Publishing it lets Google reconcile the listing with the site instead of
     * inferring an age, and it settles a figure the site could not previously
     * agree on — "12+ years", "15 years", "15+ years" and "18 years" were all
     * in circulation. Fifteen years as of 2026 is the one that is true.
     */
    "foundingDate": "2011-03-01",
    "contactPoint": [
      {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "telephone": "+254768860665",
        "email": "info@emersoneims.com",
        "availableLanguage": ["English", "Swahili"],
        "areaServed": [
          "KE", "TZ", "UG", "RW",
          "Mombasa", "Kwale", "Kilifi", "Tana River", "Lamu", "Taita-Taveta", "Garissa", "Wajir", "Mandera",
          "Marsabit", "Isiolo", "Meru", "Tharaka-Nithi", "Embu", "Kitui", "Machakos", "Makueni", "Nyandarua",
          "Nyeri", "Kirinyaga", "Murang'a", "Kiambu", "Turkana", "West Pokot", "Samburu", "Trans-Nzoia",
          "Uasin Gishu", "Elgeyo-Marakwet", "Nandi", "Baringo", "Laikipia", "Nakuru", "Narok", "Kajiado",
          "Kericho", "Bomet", "Kakamega", "Vihiga", "Bungoma", "Busia", "Siaya", "Kisumu", "Homa Bay",
          "Migori", "Kisii", "Nyamira", "Nairobi City"
        ]
      },
      {
        "@type": "ContactPoint",
        "contactType": "technical support",
        "telephone": "+254768860665",
        "email": "emersoneimservices@emersoneims.com",
        "availableLanguage": ["English", "Swahili"],
        "areaServed": "KE"
      },
      {
        "@type": "ContactPoint",
        "contactType": "sales",
        "telephone": "+254768860665",
        "email": "generators@emersoneims.com",
        "productSupported": "Generators, ATS, Controllers, Diesel Automation",
        "areaServed": "KE"
      },
      {
        "@type": "ContactPoint",
        "contactType": "sales",
        "telephone": "+254768860665",
        "email": "solar@emersoneims.com",
        "productSupported": "Solar PV, Hybrid, UPS, Batteries, Inverters",
        "areaServed": "KE"
      },
      {
        "@type": "ContactPoint",
        "contactType": "account management",
        "telephone": "+254768860665",
        "email": "sally@emersoneims.com",
        "areaServed": "KE"
      },
      {
        "@type": "ContactPoint",
        "contactType": "emergency service",
        "telephone": "+254782914717",
        "availableLanguage": ["English", "Swahili"],
        "hoursAvailable": "24/7"
      }
    ],
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Energy & Engineering Solutions",
      // Built dynamically from the canonical service registry so every
      // service we offer is advertised to search engines via schema.org
      // — each Offer.itemOffered.@id deep-links to its dedicated
      // /services/<slug> page where the per-service Service + FAQPage
      // schema lives. White-hat: no keyword stuffing, just a complete
      // and accurate machine-readable catalog of what we actually do.
      "itemListElement": [...ALL_SERVICES.map((svc) => ({
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "@id": `${siteUrl}/services/${svc.slug}#service`,
          "name": svc.name,
          /*
           * NO description HERE, DELIBERATELY (2026-09-01).
           *
           * This catalogue is emitted on EVERY page, so `svc.description` was
           * carrying each service's full marketing copy site-wide — including
           * "backed by a 2-year warranty" onto /contact, /faults, /kenya and
           * every other page with no generator content on it. A live scan
           * found the warranty text on 25 of 26 pages and this was the source
           * of nearly all of them.
           *
           * The claim itself is fine and is kept: it is scoped to new Cummins
           * generators and is owner-confirmed. What was wrong is WHERE it was
           * asserted. Structured data has to describe the page it is on, and
           * on /contact this was schema-only text that appeared nowhere in the
           * visible content.
           *
           * The catalogue keeps what is true site-wide — the service exists,
           * its name, and the URL where it is described in full. Each
           * /services/<slug> page carries its own Service schema WITH the
           * description, alongside the visible copy that matches it.
           */
          "url": `${siteUrl}/services/${svc.slug}`,
          "provider": {
            "@type": "LocalBusiness",
            "@id": `${siteUrl}/#organization`,
            "name": "EmersonEIMS",
          },
          "areaServed": {
            "@type": "Country",
            "name": "Kenya",
          },
        },
      })), ...MORE_OFFERS.map(([name, path]) => ({
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": name,
          "url": `${siteUrl}${path}`,
          "provider": {
            "@type": "LocalBusiness",
            "@id": `${siteUrl}/#organization`,
            "name": "EmersonEIMS",
          },
          "areaServed": {
            "@type": "Country",
            "name": "Kenya",
          },
        },
      }))],
    }
  };

  return (
    <html lang={locale} className={inter.variable}>
      <head>
        {/* Boot watchdog: first, so it sees framework scripts that fail before React starts (lib/loading/bootWatchdog.ts). */}
        <script id="eims-boot-watchdog" dangerouslySetInnerHTML={{ __html: BOOT_WATCHDOG_SCRIPT }} />
        {/* Structured Data - LocalBusiness Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />

        {/* FAQPage schema is deliberately NOT emitted here any more.
            (Component kept at components/seo/FAQSchema.tsx — nothing deleted;
            restoring it is re-adding this one line.)

            It was mounted in the root layout, so all ~3,400 pages carried the
            same ten Q&As. Three problems, in order of seriousness:

            1. POLICY. Google requires FAQPage content to be visible on the page
               that declares it. This markup was visible on none of them, which
               is the kind of thing that earns a structured-data manual action.
               Since 2023 Google also stopped showing FAQ rich results for
               commercial sites, so the upside being risked for was ~zero.
            2. DUPLICATE ENTITY. /faq builds its own FAQPage from FAQ_DATA and
               renders every question and answer visibly, which is correct and
               compliant. The layout copy put a second, different FAQPage on
               that same URL.
            3. CONTRADICTORY PRICE. One answer read "a 10kVA home backup
               generator installation starts from KES 350,000" while the
               homepage now shows "Generators from KES 280,000" from
               GENERATOR_SIZES. Two starting prices on one page, and the one a
               crawler could quote was the wrong one.

            Same class of defect as the canonical-inheritance trap: a tag set in
            a layout is inherited by every child page, so a layout is the last
            place page-specific structured data belongs. */}
        
        {/* ═══════════════════════════════════════════════════════════════════
            ENTERPRISE SECURITY META TAGS
            © EmersonEIMS - All Rights Reserved
        ════════════════════════════════════════════════════════════════════ */}
        <AntiScrapingMeta />
        
        {/* Theme. The canonical link is emitted per-page via the Metadata API
            (see generateMetadata above) — a hard-coded <link rel="canonical">
            here pointed every page at the homepage and fought the per-page
            canonical, causing "Duplicate without user-selected canonical". */}
        <meta name="theme-color" content="#0EA5E9" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

        {/* Bing & MSN-specific meta tags. Only emit a real verification token. */}
        {bingSiteVerification ? (
          <meta name="msvalidate.01" content={bingSiteVerification} />
        ) : null}
        <meta name="rating" content="general" />
        <meta name="distribution" content="global" />
        <meta name="coverage" content="Worldwide" />
        <meta name="target" content="all" />
        <meta name="audience" content="all" />
        <meta name="page-topic" content="Power Engineering, Energy Solutions, Generators, Solar Energy" />
        <meta name="geo.region" content="KE" />
        <meta name="geo.placename" content="Embakasi, Nairobi, Kenya" />
        <meta name="geo.position" content="-1.3134;36.9189" />
        <meta name="ICBM" content="-1.3134, 36.9189" />

        {/* Additional Open Graph for WhatsApp/Telegram sharing */}
        <meta property="og:phone_number" content="+254768860665" />
        <meta property="og:email" content="info@emersoneims.com" />
        <meta property="og:latitude" content="-1.3134" />
        <meta property="og:longitude" content="36.9189" />
        <meta property="og:street-address" content="Embakasi, off Airport North Road" />
        <meta property="og:locality" content="Embakasi, Nairobi" />
        <meta property="og:region" content="Nairobi County" />
        <meta property="og:postal-code" content="" />
        <meta property="og:country-name" content="Kenya" />

        {/* og:see_also removed 2026-08-29. It pointed every page on the site at
            linkedin.com/company/emersoneims, which returns HTTP 404 — sending
            anyone who followed it, and any crawler resolving it, to nothing.
            This was the last live reference after the sameAs arrays were
            cleaned; a verification pass against the production HTML caught it
            still serving. Restore it when a real LinkedIn page exists, and add
            the same URL to the Google Business Profile at the same time. */}

        {/* Author & Publisher */}
        <meta name="author" content="EmersonEIMS" />
        <meta name="publisher" content="EmersonEIMS" />
        <meta name="copyright" content="© 2026 EmersonEIMS. All rights reserved." />

        {/* Mobile App Meta Tags */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="application-name" content="EmersonEIMS" />
        <meta name="apple-mobile-web-app-title" content="EmersonEIMS" />
        
        {/* ═══════════════════════════════════════════════════════════════════
            🚀 PERFORMANCE-OPTIMISED DELIVERY
            Target: Sub-500ms First Contentful Paint (FCP)
            Target: Sub-100ms Time to First Byte (TTFB)
            Target: 100/100 Lighthouse Score
        ════════════════════════════════════════════════════════════════════ */}

        {/* CRITICAL: Inline Critical CSS for instant render.

            Everything inside the template literal below is shipped verbatim in
            every HTML response, on every one of ~4,900 pages. Comments in it are
            paid for by every visitor, so the reasoning lives out here instead.

            An @font-face used to sit in there declaring a family named "Inter"
            whose only source was local() - whatever copy of Inter happened to be
            installed on the visitor's machine, any version, any metrics. Nothing
            in live source ever asked for that family, so it did nothing but take
            up bytes. The real face is the self-hosted one declared by
            next/font/local at the top of this file.

            --font-sans is read by the chart components (components/charts/
            dataviz/*) but was defined nowhere, so those var() lookups resolved
            to nothing. It is aliased to the font variable below. */}
        <style dangerouslySetInnerHTML={{ __html: `
          /* Critical Above-the-fold CSS - Eliminates render blocking */
          *{box-sizing:border-box;margin:0;padding:0}
          html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
          body{margin:0;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
          /* Skeleton Loading - Instant perceived performance */
          .loading-skeleton{background:linear-gradient(90deg,#1a1a2e 25%,#16213e 50%,#1a1a2e 75%);background-size:200% 100%;animation:shimmer 1.5s infinite}
          @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
          /* Lazy Image Loading - Smooth fade in */
          .lazy-image{opacity:0;transition:opacity .3s ease-in-out}.lazy-image.loaded{opacity:1}
          /* Prevent CLS - Reserve space for images and media */
          img,video,iframe{height:auto;max-width:100%;display:block}
          /* Font family alias */
          :root{--font-sans:var(--font-inter)}
          @font-face{font-family:'Inter Caps Fallback';src:local('Arial');ascent-override:98.85%;descent-override:24.62%;line-gap-override:0%;size-adjust:98%}
          .nav-caps-font{font-family:${INTER_PRIMARY_FAMILY},'Inter Caps Fallback',Arial,sans-serif}
          /* Navigation skeleton for instant render */
          nav#main-navigation{min-height:64px}
          /* Hero opt-in: pages add the hero-full class to first section to fill viewport */
          main#main-content>section.hero-full:first-child{min-height:100vh}
          /* Compensate fixed navbar so non-hero pages do not sit under it */
          /* min-height reserves the page. Without it the whole site's
             Cumulative Layout Shift was 0.62 — against a 0.10 "good"
             threshold — from ONE shift, measured on the live homepage under
             Lighthouse conditions (4x CPU, slow 4G):
                 FOOTER  y 310 -> 0   h 534 -> 0   at 4957ms
             The cause is streaming SSR. The layout shell (nav and footer)
             flushes to the browser before the page's children stream in, so
             the footer paints 310px down a nearly empty viewport and is then
             shoved below the fold when the content arrives. Reserving a
             viewport of height means the footer starts off-screen, so the
             later reflow moves something the user was never shown and costs
             no CLS. 100svh (not vh) so mobile browser chrome does not make
             the reservation taller than the actual visible area. */
          main#main-content{padding-top:64px;min-height:100svh}
          @media(min-width:1024px){nav#main-navigation{min-height:72px}main#main-content{padding-top:72px}}
          /* Pages that own a full-viewport hero opt out of the offset */
          main#main-content:has(>section.hero-full:first-child){padding-top:0}
          /* Skip-navigation links must not reserve layout space */
          nav.skip-navigation{min-height:0}
          /* Button focus states for accessibility */
          button:focus-visible,a:focus-visible{outline:2px solid #0EA5E9;outline-offset:2px}
          /* Reduce motion for users who prefer it */
          @media(prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;transition-duration:0.01ms!important}}
          /* GPU acceleration for animations */
          .animate{will-change:transform,opacity;transform:translateZ(0)}
          /* Hide content until JS loads */
          .js-loading{visibility:hidden}.js-loaded{visibility:visible}
        ` }} />

        {/* CRITICAL: DNS Prefetch - Resolve domains 100ms+ faster */}
        {/* Google Analytics / Tag Manager dns-prefetch hints removed (privacy
            correction 2026-11-27): those hosts are contacted only after Accept All. */}
        <link rel="dns-prefetch" href="https://vitals.vercel-insights.com" />
        <link rel="dns-prefetch" href="https://cdn.vercel-insights.com" />
        <link rel="dns-prefetch" href="https://vercel.live" />
        {/*
          api.anthropic.com dns-prefetch removed 2026-09-29. No browser code
          calls Anthropic: every AI feature goes through our own /api/ai/*
          routes, where ANTHROPIC_API_KEY stays server-side. The hint cost a
          DNS lookup on every page load for a host the browser never opens,
          and named a vendor to anyone reading the HTML for no return.
        */}

        {/* CRITICAL: Preconnect - Establish TCP/TLS 200ms+ faster.

            The two Google Fonts preconnects here were removed with the move to
            a self-hosted font. Nothing on this site fetches anything from
            fonts.googleapis.com or fonts.gstatic.com any more - verified
            against the built HTML, CSS and JS - so both were opening a
            connection that was never used. A crossorigin preconnect is a full
            DNS + TCP + TLS negotiation held open for ten seconds; spending two
            of them on origins we never call costs real latency on a mobile
            connection and is exactly what Chrome reports as "A preconnect
            <link> was found but not used by the browser".

            A preconnect is only worth issuing for an origin the page is
            definitely about to call. The three below qualify. */}
        <link rel="preconnect" href="https://vitals.vercel-insights.com" crossOrigin="anonymous" />
        {/* Privacy correction 2026-11-27: the preconnect to www.google-analytics.com
            was removed. It opened a TCP/TLS connection to Google (revealing the
            visitor's IP address) on every page load, before any consent choice,
            and Google tags now load only after Accept All. */}

        {/* HIGHEST PRIORITY: Preload critical resources */}
        {/* The logo preload was removed (2026-08-29), and so was a second,
            duplicate one in the middleware Link header.

            Both fetched the RAW /images/logo-tagline.png at fetchPriority
            high. The navbar renders that logo through next/image, which
            requests an optimised /_next/image URL instead — so the preload
            never matched what the page actually used, and every visitor
            downloaded the file TWICE: once as a high-priority preload nothing
            consumed, once optimised for display.

            The raw file was 98KB — the largest single asset on the homepage,
            seven times the hero photograph — for a logo displayed 44px tall.
            It was competing for bandwidth with the LCP image on exactly the
            connection where that matters.

            The source is now 13KB at 360x240, which is still 2x the rendered
            height, and next/image handles delivery. */}

        {/* PERF: removed blanket <link rel="prefetch"> for /generators, /generator-oracle,
            /contact and /solar. They were forcing every user to download four extra HTML
            documents on every page load (heavy on mobile data). next/link prefetch on
            hover already covers in-app navigation. */}

        {/* Viewport: from the `viewport` export (a hand-written tag here plus
            Next.js's default gave every page two; 2026-10-30 audit). */}

        {/* Mobile Performance Hints */}
        <meta name="format-detection" content="telephone=yes" />
        <meta name="HandheldFriendly" content="true" />
        <meta name="MobileOptimized" content="width" />
        <meta httpEquiv="x-ua-compatible" content="ie=edge" />
        
        {/* Apple Touch Icons */}
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        {/* Manifest is generated by app/manifest.ts and served at
            /manifest.webmanifest (Next.js convention). The static
            public/manifest.json was deleted to avoid two competing manifests. */}
        <link rel="manifest" href="/manifest.webmanifest" />
        
        {/* Microsoft Tiles */}
        <meta name="msapplication-TileColor" content="#0EA5E9" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        {/* NO HREFLANG (removed 2026-12-05, website audit section 1).
            Thirteen <link rel="alternate" hreflang> tags stood here on every
            page. They pointed at the homepage and at /sw, /fr, /de, /es, /pt,
            /zh, /nl, /am, /so and /ar, none of which is a translated page:
            the locale prefixes serve the same English content canonicalised
            to the English URL. So /contact told crawlers its French version
            was the homepage. The site is English-only; each page's own
            canonical is the only alternate signal it needs. Do not restore
            hreflang unless real, human-maintained translations exist. */}
      </head>
      <body className={`${inter.className} antialiased`} suppressHydrationWarning lang={locale}>
        {/*
          NO-JS SAFETY NET.

          framer-motion writes its `initial` state into the server-rendered
          markup, so any element with initial={{ opacity: 0 }} ships as
          style="opacity:0" and stays invisible until hydration. On /generators
          alone that was 127 elements out of 1,380 — if the bundle fails to load
          on a poor connection, most of the page is blank with no error and no
          clue why.

          This costs nothing when JavaScript works (a <noscript> block is inert)
          and turns a blank page into a readable one when it does not. It is a
          floor, not a fix: the real remedy is fewer elements starting hidden,
          which is why the hero and the banner directly beneath it no longer
          animate opacity at all.
        */}
        <noscript>
          <style>{`[style*="opacity:0"],[style*="opacity: 0"]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {/* World-class font and resource preloading (client-only) */}
        <PerformanceBoot />
        <ScreenReaderAnnouncerProvider>
        <NextIntlClientProvider locale={locale} messages={messages}>
        
        {/*
          GA4 and Google Ads. Renders nothing until NEXT_PUBLIC_GA_ID or
          NEXT_PUBLIC_GOOGLE_ADS_ID is set, so this is inert until those are
          configured in the host environment.

          Mounted HERE rather than through PerformanceProvider, which is where
          the previous GoogleAnalytics component lived: that chain runs through
          ClientLayout, which nothing mounts, so it never rendered. Measured on
          the live site 2026-09-21 — zero occurrences of gtag or dataLayer.
        */}
        <GoogleTags />

        {/* Real-time Analytics Tracker */}
        <AnalyticsTracker />
        {/* Real-user Core Web Vitals -> /api/analytics/collect (type='vitals').
            Mounted HERE, next to the tracker that actually runs, because the
            repo's two pre-existing web-vitals implementations were both dead
            (never imported / never-mounted parent). See the component header. */}
        <WebVitalsReporter />
        
        {/* ═══════════════════════════════════════════════════════════════════
            WCAG 2.1 AAA ACCESSIBILITY - Screen Reader Support
        ════════════════════════════════════════════════════════════════════ */}
        
        {/* WCAG 2.1 AAA: Multiple Skip Links */}
        <SkipToContent />
        
        {/*
          KeyboardShortcutsHelper MOVED TO THE END OF THE DOCUMENT (2026-08-26).

          It renders an sr-only <h2>Keyboard Shortcuts</h2>. Mounted here, at
          the top of <body>, that was the FIRST heading in the document on every
          page — before the H1. A design audit picked it up on both / and
          /generators as heading number one.

          Two costs, both real. Google reads sr-only text: the first topic it
          saw on every page was a list of keyboard keys. And screen-reader users
          navigating by heading landed on shortcuts before they reached what the
          page is about.

          It is NOT removed — it is genuinely useful and it stays exactly as
          written. It now mounts after the footer, where a help reference
          belongs, so the H1 is the first heading and the note is still
          reachable by heading navigation and by its role="note" landmark.
        */}
        
        {/* Global Structured Data for SEO - Rich Snippets */}
        <OrganizationSchema />
        <WebSiteSchema />
        {/* The Generator Oracle SoftwareApplication schema lives on /generator-oracle only (GeneratorOracleSEO); it was on every page (2026-10-20). */}
        {/* AutoBreadcrumb IS NOT MOUNTED (2026-08-29). The component file is
            untouched at components/seo/AutoBreadcrumb.tsx — only this mount is
            removed — but it must not be restored as written, because it was
            costing the entire site and delivering nothing.

            IT PRODUCED NO BREADCRUMBS. Its intent was a BreadcrumbList JSON-LD
            on every deep page, to replace the long URL in search results with
            a Home > Section > Page trail. It returns that schema inside a
            next/script <Script> tag, which injects client-side, so a crawler
            never sees it. Verified against the live site as Googlebot on
            /repair-centre/ups/ups-bypass-fault and /generators/sizes/100-kva:
            no BreadcrumbList on either — the exact "JSON-LD via next/script is
            invisible" trap this project has hit before.

            AND IT FORCED THE WHOLE SITE DYNAMIC. It reads the path via
            headers(), and a request API called from the ROOT layout opts every
            page into dynamic rendering. That is what produced
                Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
            on all ~3,400 URLs, so no visitor's browser ever cached a page and
            repeat visits re-downloaded 440KB of HTML. This mount was the last
            of three such triggers, after i18n.ts's cookies() read and the
            layout's own getLocale()/getMessages().

            TO BRING BREADCRUMBS BACK PROPERLY: render the JSON-LD as a plain
            <script type="application/ld+json"> so it is in the server HTML,
            and pass the path in from each route rather than reading headers()
            here — otherwise the schema costs every page its cacheability. */}

        <nav id="main-navigation" aria-label="Main navigation">
          <TeslaStyleNavigation />
        </nav>
        {/* Site-wide B2B positioning strip — single source of truth.
            Mounted here so EVERY page in the site carries the B2B message.
            See components/b2b/B2BSiteStrip.tsx and tests/regression/site-invariants.test.ts. */}
        <B2BSiteStrip />
        <main id="main-content" role="main" aria-label="Main content">
          {children}
        </main>
        {/* PremiumFooter renders its own semantic <footer>; we wrap it in a
            <div> (not <footer>) to avoid nested-footer markup while keeping
            the #contact-section anchor target stable. The B2B strip is mounted
            ONCE near the top (after TeslaStyleNavigation); a second mount
            here would render the strip twice on every page. */}
        <div id="contact-section">
          <PremiumFooter />
        </div>

        {/* Keyboard shortcuts reference for screen readers — see the note where
            this used to mount, at the top of <body>. Placed after the content so
            it is not the document's first heading. */}
        <KeyboardShortcutsHelper />
        
        {/* ═══════════════════════════════════════════════════════════════════
            NON-CRITICAL: Client-side components loaded after page is interactive
        ════════════════════════════════════════════════════════════════════ */}
        <ClientSideComponents />

        {/* ═══════════════════════════════════════════════════════════════════
            DEFERRED COMPONENTS - Load 2 seconds AFTER page is interactive
            Includes: AI Assistant, Conversion tools, SEO, Performance monitoring
            This reduces initial bundle by ~500KB for faster FCP
        ════════════════════════════════════════════════════════════════════ */}
        <DeferredComponents />

        {/* ═══════════════════════════════════════════════════════════════════
            DEFERRED SCRIPTS - Load after page is interactive
        ════════════════════════════════════════════════════════════════════ */}
        
        {/* PERF: removed blanket cache-clearing script. The previous version called
            caches.delete() on EVERY page load, which destroyed the browser cache
            and forced full re-download of every asset. Cache invalidation is now
            handled by Next.js content hashing on the asset URLs. */}
        
        {/* Accessibility Keyboard Shortcut - Deferred */}
        <Script
          id="accessibility-shortcut"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              document.addEventListener('keydown', (e) => {
                if (e.altKey && e.key === 'a') {
                  e.preventDefault();
                  const panel = document.querySelector('[aria-label="Open accessibility settings"]');
                  if (panel) panel.click();
                }
              });
            `,
          }}
        />

        {/* PERF: Performance Monitoring — only attached in dev. Production users
            should not pay the cost of three PerformanceObservers and a load-time
            handler that exist only to log to the console. */}
        {isDev && (
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                // Ultra Performance Tracking
                const TARGETS = { FCP: 500, LCP: 1000, FID: 50, CLS: 0.1, TTFB: 100 };

                // Track Core Web Vitals
                if ('PerformanceObserver' in window) {
                  // First Contentful Paint & Largest Contentful Paint
                  new PerformanceObserver((entryList) => {
                    for (const entry of entryList.getEntries()) {
                      const value = entry.startTime;
                      ${isDev ? `
                      const target = entry.name === 'first-contentful-paint' ? TARGETS.FCP : TARGETS.LCP;
                      const status = value <= target ? '✅' : '⚠️';
                      console.log(status + ' ' + entry.name + ': ' + value.toFixed(0) + 'ms (target: ' + target + 'ms)');
                      ` : ''}
                    }
                  }).observe({ entryTypes: ['paint', 'largest-contentful-paint'] });

                  // First Input Delay
                  new PerformanceObserver((entryList) => {
                    for (const entry of entryList.getEntries()) {
                      const value = entry.processingStart - entry.startTime;
                      ${isDev ? `
                      const status = value <= TARGETS.FID ? '✅' : '⚠️';
                      console.log(status + ' FID: ' + value.toFixed(0) + 'ms (target: ' + TARGETS.FID + 'ms)');
                      ` : ''}
                    }
                  }).observe({ entryTypes: ['first-input'] });

                  // Cumulative Layout Shift
                  let clsValue = 0;
                  new PerformanceObserver((entryList) => {
                    for (const entry of entryList.getEntries()) {
                      if (!entry.hadRecentInput) clsValue += entry.value;
                    }
                    ${isDev ? `
                    const status = clsValue <= TARGETS.CLS ? '✅' : '⚠️';
                    console.log(status + ' CLS: ' + clsValue.toFixed(3) + ' (target: ' + TARGETS.CLS + ')');
                    ` : ''}
                  }).observe({ entryTypes: ['layout-shift'] });
                }

                // Time to First Byte
                window.addEventListener('load', () => {
                  const navEntry = performance.getEntriesByType('navigation')[0];
                  if (navEntry) {
                    const ttfb = navEntry.responseStart - navEntry.requestStart;
                    ${isDev ? `
                    const status = ttfb <= TARGETS.TTFB ? '✅' : '⚠️';
                    console.log(status + ' TTFB: ' + ttfb.toFixed(0) + 'ms (target: ' + TARGETS.TTFB + 'ms)');
                    console.log('%c⚡ EmersonEIMS - World\\'s #1 Fastest Website', 'background: linear-gradient(135deg, #FFD166, #06B6D4); color: #000; padding: 12px 24px; font-size: 16px; font-weight: bold; border-radius: 8px;');
                    ` : ''}
                  }
                });
              }
            `,
          }}
        />
        )}
        </NextIntlClientProvider>
        </ScreenReaderAnnouncerProvider>
      </body>
    </html>
  );
}
