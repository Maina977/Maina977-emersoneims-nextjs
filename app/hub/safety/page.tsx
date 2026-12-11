import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import SafetyClient from '@/components/hub/SafetyClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/safety' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Safety & Fire Prevention',
  description:
    'Battery-room safety screening: thermal-runaway risk by chemistry, ventilation estimate, clearance, smoke alarms, fire separation and the EN 2 fire classes with extinguisher guidance.',
};

export default function SafetyPage() {
  return (
    <HubShell
      active="/hub/safety"
      title="Safety & Fire Prevention"
      caption="Screen the battery room before commissioning. Pick chemistry and dimensions; the page returns a 0–100 screening score (not a compliance certificate), the chemistry profile and the fire classes."
    >
      <SafetyClient />
      <HubMethodNotes tool="safety" />
    </HubShell>
  );
}
