'use client';

/**
 * The client-side half of GoogleTags.tsx, mounted on every page.
 *
 * WHY IT IS SEPARATE FROM GoogleTags.tsx
 * That file has to be a server component so its <script> tags land in the HTML
 * before hydration — see the long note there. Only this one small piece needs
 * to be a client component, so only this piece is.
 *
 * WHAT IT DOES NOW: installs the CA-53 cross-tab consent sync (a withdrawal,
 * Reject All or Essential Only in another tab stops Google sends here at once),
 * and, after each App Router navigation, holds GA4's own history page_view
 * until the new page's <title> is in place (CA-54, 3 Dec 2026; see
 * lib/analytics/pageTitleHold.ts). It never sends a page_view itself.
 *
 * WHAT IT NO LONGER DOES (CA-54, 29 Nov 2026): send a page_view on App Router
 * navigations. Until this date it sent gtag('event', 'page_view') on every
 * pathname change, on the assumption that GA4 Enhanced Measurement's history
 * tracking was off. It is on, for both GA4 properties: the live gtag
 * containers carry "vtp_enableHistoryEvents":true (fetched 29 Nov 2026 from
 * www.googletagmanager.com/gtag/destination?id=G-1YQPD7PN51 and
 * ?id=G-ZHLF2TQH7N). Every client-side navigation was therefore counted twice
 * per property. GA4's own history page_view stays (it cannot be switched off
 * from code; send_page_view does not affect it), and this one is withdrawn.
 * Hash-route changes, which GA4 does not count, are sent by
 * lib/analytics/hashRouteViews.ts. Full reasoning there.
 *
 * If the GA4 admin setting "Page changes based on browser history events" is
 * ever switched off, App Router navigations stop being counted: restore an
 * explicit sender here at the same time (and only then).
 */

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { installCrossTabConsentSync } from '@/lib/compliance/googleConsent';
import { holdGa4PageViewForTitle } from '@/lib/analytics/pageTitleHold';

export default function GoogleTagsRouteChange() {
  const pathname = usePathname();
  const prevPath = useRef<string | null>(null);
  /** Last non-empty title seen while each path was current (the page being left). */
  const titles = useRef(new Map<string, string>());

  // CA-53: a withdrawal, Reject All or Essential Only in another tab stops
  // Google sends in this tab at once (idempotent; see googleConsent.ts).
  useEffect(() => { installCrossTabConsentSync(); }, []);

  // Remember each page's title while it is current (local only, never sent).
  useEffect(() => {
    const record = () => {
      if (!document.title) return;
      const m = titles.current;
      m.delete(window.location.pathname);
      m.set(window.location.pathname, document.title);
      if (m.size > 20) m.delete(m.keys().next().value as string);
    };
    record();
    let obs: MutationObserver | null = null;
    try {
      obs = new MutationObserver(record);
      obs.observe(document.head, { subtree: true, childList: true, characterData: true });
    } catch { obs = null; }
    return () => obs?.disconnect();
  }, []);

  // CA-54 (3 Dec): GA4's own history page_view waits until the new page's
  // title is in place (lib/analytics/pageTitleHold.ts). Nothing is sent here.
  useEffect(() => {
    const left = prevPath.current;
    prevPath.current = pathname;
    if (left === null || left === pathname) return;
    return holdGa4PageViewForTitle(titles.current.get(left) ?? '');
  }, [pathname]);

  return null;
}
