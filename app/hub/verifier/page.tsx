import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import VerifierClient from '@/components/hub/VerifierClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/verifier' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Combination Verifier',
  description:
    'Check whether a solar or backup quote will power your appliances: inverter kW and surge, battery voltage and BMS, night-time energy, solar output and the cost over time from your own prices.',
};

export default function VerifierPage() {
  return (
    <HubShell
      active="/hub/verifier"
      title="Combination Verifier"
      caption="Enter your appliances and the quote you received. Get a verdict with the reasons, the sizes your loads need, and the cost over time from your own prices."
    >
      <VerifierClient />
      <HubMethodNotes tool="verifier" />
    </HubShell>
  );
}
