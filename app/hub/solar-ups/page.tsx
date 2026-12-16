import * as React from 'react';
import { HubShell } from '@/components/hub/HubShell';
import SolarUpsClient from '@/components/hub/SolarUpsClient';
import { SolarUpsGuide } from '@/components/tools/guides/HubGuides';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/solar-ups' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  // 2026-12-06: was 'Solar & UPS System Comparison'. The page compares nothing: it explains the
  // readings of one sample solar site and one sample UPS, and the UPS types.
  title: 'Solar PV & UPS Readings Explained',
  description:
    'Solar PV and UPS on one sample site: performance ratio, insulation checks, UPS load, battery runtime and how to choose between UPS types.',
};

export default function SolarUpsPage() {
  return (
    <HubShell
      active="/hub/solar-ups"
      title="Solar & UPS"
      caption="Two sections, one toolkit. Generation profile, isolation gauges, autonomy and topology guidance."
    >
      <SolarUpsClient />
      {/* Server-rendered guide (2026-12-06): every value above is a sample site; this explains them. */}
      <SolarUpsGuide />
      <PageVisuals topic="ups" panel />
    </HubShell>
  );
}
