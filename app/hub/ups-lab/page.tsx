import * as React from 'react';
import { HubShell } from '@/components/hub/HubShell';
import UpsLabClient from '@/components/hub/UpsLabClient';
import { UpsLabGuide } from '@/components/tools/guides/HubGuides';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/ups-lab' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  // 2026-12-06 (audit M7, review of the hub fix): "Live" dropped from the name. The lab calculates
  // from the user's inputs; nothing is a live reading, so "UPS Live Lab" misdescribed it.
  title: 'UPS Lab',
  description:
    'Interactive UPS engineering cockpit. Enter your UPS from its data sheet or pick an example class, add loads (servers, computers, fridges, motors), and see input vs output, headroom, runtime and alarms recomputed.',
};

export default function UpsLabPage() {
  return (
    <HubShell
      active="/hub/ups-lab"
      title="UPS Lab"
      caption="Enter your UPS (VA and W from its data sheet) or pick example classes, then add loads. The cockpit simulates input vs output, headroom, runtime, mismatch, overload and alarms from your choices — nothing is measured."
    >
      <UpsLabClient />
      {/* Server-rendered guide (2026-12-06): what the Lab checks, its method and limits. */}
      <UpsLabGuide />
    </HubShell>
  );
}
