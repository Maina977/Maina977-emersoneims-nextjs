import type { Metadata } from 'next';
import ToolSeoContent from '@/components/seo/ToolSeoContent';
import SolarProTopHeading from '@/components/solar-modules/SolarProTopHeading';
import type { ReactNode } from 'react';
import FlagshipProductSchema from '@/components/seo/FlagshipProductSchema';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';
const URL = `${SITE}/solar-genius-pro`;

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/solar-genius-pro' },
  /*
   * Job first, product name second. See app/generator-oracle/layout.tsx for the
   * full reasoning and the Search Console evidence behind it.
   *
   * This page ranks at POSITION 3.8 — top four — and drew 12 impressions with
   * zero clicks, because "Solar Genius Pro" is a phrase only someone who already
   * knows the product would type. Meanwhile our own query data shows real people
   * searching "solar system size calculator", "solar system sizing calculator"
   * and "solar panel inverter size calculator" — the exact job this tool does.
   *
   * Product name and page design untouched.
   */
  // Object form, not a bare string: a bare layout title leaves the pages
  // below it with no template, so they ship unbranded. Full reasoning and
  // the sections deliberately left alone: app/ai-tools/layout.tsx.
  title: { default: 'Solar System Size Calculator — Free', template: "%s | EmersonEIMS Kenya" },
  description:
    // Answers the searcher's actual question — how big a system do I need, and
    // what will it cost — instead of describing the product's feature list.
    'Work out what size solar system you need, free. Panel, inverter and battery sizing from NASA sun-hours for your town, with savings and payback from your own tariff and quote.',
  keywords: [
    'commercial solar design Kenya',
    'solar sizing tool',
    'hybrid solar engineering',
    'solar battery sizing Kenya',
    'solar feasibility study',
    'Solar Genius Pro',
    'EmersonEIMS solar',
    'C&I solar Kenya',
  ],
  /*
   * NO canonical here — layout metadata is INHERITED by every child page, so
   * this made each sub-page canonicalise to the section root and forfeit its
   * own indexing while still being listed in the sitemap. The root layout
   * (app/layout.tsx) emits a correct self-referential canonical from the
   * x-pathname header.
   */
  openGraph: {
    title: 'Solar Genius Pro — Free Solar Sizing for Kenya',
    description:
      'Grid-tied, hybrid and off-grid sizing from NASA sun-hours, with savings, payback from your quote and a route to an engineer.',
    url: URL,
    type: 'website',
    siteName: 'EmersonEIMS',
    locale: 'en_KE',
    images: [{ url: `${SITE}/og-image.jpg`, width: 1200, height: 630, alt: 'Solar Genius Pro by EmersonEIMS' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Solar Genius Pro — Free Solar Sizing for Kenya',
    description: 'Free solar sizing from NASA sun-hours, with savings and payback.',
    images: [`${SITE}/og-image.jpg`],
    site: '@EmersonEIMS',
  },
  robots: { index: true, follow: true },
  category: 'engineering',
};

/*
 * TOOL HOLD (Solar performance, 2026-11-25). On the workspace page only, the
 * first HTML marks "engineering busy" so the deferred gtag loader, the
 * first-party pageview and the menu prefetches wait for the workspace code
 * instead of competing with it. lib/loading/resilientImport.ts ends the hold
 * when the first workspace download settles, or after 10 s at most; nothing is
 * dropped (pageview: see components/AnalyticsTracker.tsx). Sub-pages are left
 * unchanged. Plain inline script: executes once while the HTML is parsed.
 */
const TOOL_HOLD = "if(location.pathname==='/solar-genius-pro'){window.__eimsToolHold=1;window.__eimsEngineeringBusy=Math.max(1,window.__eimsEngineeringBusy|0);}";

export default function SolarGeniusProLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script id="eims-tool-hold" dangerouslySetInnerHTML={{ __html: TOOL_HOLD }} />
      <FlagshipProductSchema
        name="Solar Genius Pro"
        url={URL}
        description="Free solar sizing estimate for Kenya: panels, inverter and battery from NASA sun-hours, with savings and payback from your own tariff and quotation."
        category="Solar Engineering"
        applicationCategory="EngineeringApplication"
        keywords={['Solar Sizing', 'Hybrid Solar', 'Off-grid Solar', 'Battery Sizing', 'Solar Payback']}
        industry="EPCs, Facility Managers, C&I Buyers"
        priceKes="Free"
      />
      <SolarProTopHeading />
      {children}
      <ToolSeoContent tool="solar-genius-pro" headingLevel="h2" />
    </>
  );
}
