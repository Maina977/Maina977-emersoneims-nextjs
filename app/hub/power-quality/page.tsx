import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import PowerQualityClient from '@/components/hub/PowerQualityClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/power-quality' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Power Quality Analysis — Solar & UPS',
  description:
    'Check your own voltage, frequency, harmonic (THD, TDD) and flicker readings against EN 50160 and IEEE 519-2022 limits, with the method and limits shown.',
};

export default function PowerQualityPage() {
  return (
    <HubShell
      active="/hub/power-quality"
      title="Power Quality"
      caption="Enter your meter or analyser readings; each one is compared with the EN 50160 or IEEE 519-2022 limit. A spot check, not a week-long compliance recording."
    >
      <PowerQualityClient />
      <HubMethodNotes tool="power-quality" />
    </HubShell>
  );
}
