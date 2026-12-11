import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import DiagnosticsClient, { type AssetType, type GuideRef } from '@/components/hub/DiagnosticsClient';
import { repairGuideLinks } from '@/lib/hub/repairGuides';

/** Which repair-centre hubs hold the fault-finding guides for each asset type (2026-12-06, C6). */
const GUIDE_HUBS: Record<AssetType, string[]> = {
  Generator: ['generators'],
  UPS: ['ups'],
  Inverter: ['inverters'],
  'Solar PV': ['solar'],
  ATS: ['ats-changeover'],
};

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/diagnostics' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Safety & Diagnostics',
  description:
    'Service-due tracker for generators, UPS, solar PV and ATS: enter the last service and the interval in days or run hours and see what is due or overdue, plus fault-finding guides.',
};

export default function DiagnosticsPage() {
  const guides = Object.fromEntries(
    (Object.keys(GUIDE_HUBS) as AssetType[]).map((t) => [t, repairGuideLinks(GUIDE_HUBS[t]).map((g): GuideRef => ({ title: g.title, href: g.href }))]),
  ) as Record<AssetType, GuideRef[]>;
  return (
    <HubShell
      active="/hub/diagnostics"
      title="Safety & Diagnostics"
      caption="Enter your assets, their last service and the service interval (days and/or run hours). The tracker shows what is due or overdue as of today and links the matching fault-finding guides."
    >
      <DiagnosticsClient guides={guides} />
      <HubMethodNotes tool="diagnostics" />
    </HubShell>
  );
}
