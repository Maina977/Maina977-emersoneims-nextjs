import * as React from 'react';
import { HubShell } from '@/components/hub/HubShell';
import LibraryClient, { type LibraryItem } from '@/components/hub/LibraryClient';
import { repairGuideLinks, SOLAR_UPS_REPAIR_HUBS } from '@/lib/hub/repairGuides';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/library' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   *
   * 2026-12-06 (audit M1): the library listed manuals, training tracks and case studies that
   * could not be opened and did not exist as documents. It now lists the site's published
   * repair and troubleshooting guides for UPS, inverters, solar, safe isolation and test
   * instruments, every one a working link. Title and description say so.
   */
  title: 'Solar, UPS & Inverter Repair Guides Library',
  description:
    'Published troubleshooting guides for UPS, inverters, solar PV, safe isolation and test instruments, searchable in one list, each with its last review date.',
};

export default function LibraryPage() {
  const items: LibraryItem[] = repairGuideLinks(SOLAR_UPS_REPAIR_HUBS).map((g) => ({
    title: g.title,
    href: g.href,
    summary: g.summary,
    tags: [g.hubTitle],
    lastReviewed: g.lastReviewed,
  }));
  return (
    <HubShell
      active="/hub/library"
      title="Repair & Troubleshooting Library"
      caption="Our published guides for UPS, inverters, solar PV, safe isolation and test instruments. Search or filter, then open the guide."
    >
      <LibraryClient items={items} />
      <PageVisuals panel topic="ups" />
    </HubShell>
  );
}
