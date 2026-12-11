import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import AbuseClient from '@/components/hub/AbuseClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/abuse' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Abuse / Misuse Predictor',
  description:
    'What happens when batteries are over-discharged, voltage protection is bypassed, motors run on low voltage or PV is left dirty: what breaks, the early warnings, and what to do instead.',
};

export default function AbusePage() {
  return (
    <HubShell
      active="/hub/abuse"
      title="Abuse / Misuse Predictor"
      caption="Pick a scenario to see what actually breaks, the early warnings to watch for and the habit that prevents it. Guidance only: how fast equipment wears depends on the product and site."
    >
      <AbuseClient />
      <HubMethodNotes tool="abuse" />
    </HubShell>
  );
}
