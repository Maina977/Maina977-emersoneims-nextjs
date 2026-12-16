import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import InstallationClient from '@/components/hub/InstallationClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/installation' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Installation Visualizer',
  description:
    'Example single-line diagrams for residential, SME and small data-centre solar and UPS systems, with a battery cable and fuse calculator, earthing and surge-protection guidance.',
};

export default function InstallationPage() {
  return (
    <HubShell
      active="/hub/installation"
      title="Installation Visualizer"
      caption="Pick an example architecture, see its single-line diagram, and calculate the battery cable and fuse for it. Examples, not a design: confirm against the site survey."
    >
      <InstallationClient />
      <HubMethodNotes tool="installation" />
    </HubShell>
  );
}
