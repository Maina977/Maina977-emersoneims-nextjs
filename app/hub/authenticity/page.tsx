import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import AuthenticityClient from '@/components/hub/AuthenticityClient';
import LabelCheckSheet from '@/components/reference/LabelCheckSheet';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/authenticity' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Authenticity Verification',
  description:
    'Check that the equipment delivered matches the invoice: a generic checklist for inverters, batteries, solar panels and UPS — serials, labels, data sheets, distributor and warranty.',
};

export default function AuthenticityPage() {
  return (
    <HubShell
      active="/hub/authenticity"
      title="Authenticity Verification"
      caption="Pick the equipment type and record each check as passed, failed or not checked. The result follows only what you record; use the manufacturer's official website for serial lookups."
    >
      <AuthenticityClient />
      <HubMethodNotes tool="authenticity" />
      <LabelCheckSheet />
    </HubShell>
  );
}
