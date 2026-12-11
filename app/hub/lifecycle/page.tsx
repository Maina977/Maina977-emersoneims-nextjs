import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import LifecycleClient from '@/components/hub/LifecycleClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/lifecycle' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Lifecycle Cost Calculator',
  description:
    'Discounted cost of grid-only, grid + diesel and solar hybrid supply from your own tariff, fuel price and costs, including battery and inverter replacements and PV degradation. NPV, payback and IRR.',
};

export default function LifecyclePage() {
  return (
    <HubShell
      active="/hub/lifecycle"
      title="Lifecycle Cost Calculator"
      caption="Capital cost, tariff, diesel, O&M and battery/inverter replacements, escalated and discounted over your chosen horizon. Enter your own tariff and prices."
    >
      <LifecycleClient />
      <HubMethodNotes tool="lifecycle" />
    </HubShell>
  );
}
