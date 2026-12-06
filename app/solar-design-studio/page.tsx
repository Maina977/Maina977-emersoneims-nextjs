/**
 * SOLAR DESIGN STUDIO - Interactive Solar Design Platform
 * Interactive solar design and sizing
 *
 * 2026-12-06: a server component. The studio itself is still client-only (dynamic, ssr:false),
 * now mounted through ./SolarDesignStudioClient, unchanged. Crawlers got 178 words; the page now
 * also sends a server-rendered guide to what the studio calculates and its limits.
 */
import B2BCommercialBand from '@/components/b2b/B2BCommercialBand';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';
import SolarDesignStudioGuide from '@/components/tools/guides/SolarDesignStudioGuide';
import SolarDesignStudioClient from './SolarDesignStudioClient';

export default function SolarDesignStudioPage() {
  return (
    <>
      {/*
        SolarDesignStudioPro is dynamically imported with ssr:false, so none of
        it reaches the initial HTML and this page served no <h1> (Googlebot scan,
        2026-07-31). Server-rendered heading, visually hidden because the studio
        renders its own title once loaded.
      */}
      <h1 className="sr-only">Solar Design Studio — PV System Layout &amp; Yield Modelling for Kenya</h1>
      <SolarDesignStudioClient />
      {/* Band below the tool (2026-10-20 audit: the first input sat ~2,050 px down on a phone). */}
      <B2BCommercialBand profile={B2B_PROFILES.solarDesignStudio} />
      <SolarDesignStudioGuide />
    </>
  );
}
