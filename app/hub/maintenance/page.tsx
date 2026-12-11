import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import MaintenanceClient from '@/components/hub/MaintenanceClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/maintenance' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Maintenance Planner',
  description:
    'Plan maintenance for batteries, inverters, PV, UPS, generators, earthing and SPDs: enter each task’s interval and last-done date (or engine hours) and see what is due or overdue today.',
};

export default function MaintenancePage() {
  return (
    <HubShell
      active="/hub/maintenance"
      title="Maintenance Planner"
      caption="Enter the interval and the date each task was last done (generators: engine hours from the maker's manual). The planner shows what is due or overdue as of today. The rows start as an example schedule."
    >
      <MaintenanceClient />
      <HubMethodNotes tool="maintenance" />
    </HubShell>
  );
}
