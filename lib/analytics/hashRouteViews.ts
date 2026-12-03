/**
 * GA4 PAGE VIEWS FOR HASH ROUTES (CA-54, 29 Nov 2026).
 *
 * WHO SENDS WHICH page_view, AFTER CA-54
 *   - First load: gtag('config', <GA4 ID>, {send_page_view: true}) in
 *     components/analytics/GoogleTags.tsx. One per GA4 property.
 *   - App Router navigations (the path or query changes): GA4 Enhanced
 *     Measurement, "page changes based on browser history events". One per GA4
 *     property. THIS SITE'S CODE SENDS NONE FOR THEM.
 *   - Hash-route changes inside a tool (the Solar Genius Pro SPA, a HashRouter:
 *     /solar-genius-pro#/quote-check): this module. One per GA4 property.
 *
 * WHY (evidence, gtag containers fetched 29 Nov 2026 from
 * www.googletagmanager.com/gtag/destination?id=<ID>):
 *   1. Both GA4 properties (G-1YQPD7PN51, G-ZHLF2TQH7N) have the
 *      __ogt_auto_events tag with "vtp_enableHistoryEvents":true. So GA4 already
 *      sends a page_view on every pushState / replaceState / popstate that
 *      changes the URL. GoogleTagsRouteChange ALSO sent one on every pathname
 *      change: two per navigation per property. That is CA-54.
 *   2. That listener (__module_ccdEmPageViewListener) does not consult
 *      send_page_view, so "send_page_view:false plus our own page_view" would
 *      NOT remove the duplicate; only the GA4 admin toggle can switch it off,
 *      and that is outside this repository. Our path sender is therefore the
 *      one that goes.
 *   3. The same listener compares URLs with the fragment removed (gtag's URL
 *      helper cuts at '#') and returns when they are equal, and it ignores the
 *      'hashchange' source. A hash-only change is never counted by GA4. That
 *      gap is what this module fills, and only for hash ROUTES ('#/...'): an
 *      in-page anchor (#calculator, #solar-tool-...) is not a page.
 *   4. It waits 1000 ms after the last history change before sending (its
 *      'interval'). The same debounce is used here, so a push followed by a
 *      redirect (replace) counts once, on the final route, and the title has
 *      settled.
 *
 * Fields sent explicitly, because gtag's defaults are wrong for a hash route:
 * the default page_location is protocol + host + path + query (no fragment),
 * which would make every tool page look like /solar-genius-pro, and the default
 * page_referrer is document.referrer, the page before the landing.
 *
 * CONSENT: nothing is sent, or even queued, unless isConsentGranted() is true
 * at the moment of sending (Accept All, and not withdrawn in this tab or any
 * other) AND this tab's own tags were started (tagsStartedInThisTab; an Accept
 * made only in another tab starts nothing here, so nothing is queued here). A stopped page (haltGoogleTransmission) also makes isConsentGranted
 * false, and its window.gtag is a no-op. This module never loads the library,
 * never grants, never writes storage or cookies.
 */

import { GA4_IDS } from '@/lib/analytics/ids';
import { isConsentGranted } from '@/lib/compliance/googleConsent';

/** Matches GA4 Enhanced Measurement's own history-change interval. */
export const HASH_ROUTE_VIEW_DELAY_MS = 1000;

/** The URL without its fragment, as gtag compares URLs. */
export function withoutFragment(href: string): string {
  const i = href.indexOf('#');
  return i < 0 ? href : href.slice(0, i);
}

/** True for a hash ROUTE ('#/quote-check'), false for an in-page anchor or none. */
export function isHashRoute(href: string): boolean {
  const i = href.indexOf('#');
  return i >= 0 && href.charAt(i + 1) === '/';
}

/**
 * CA-54 review N1: true only when THIS tab's own tags were started, i.e. a GA4
 * config is in this page's queue. The inline script in GoogleTags.tsx queues
 * the configs only with consent given in or for this page load (a returning
 * accepted visitor at load, or Accept pressed in this tab), and never on an
 * Accept made in another tab. Without this, a tab where only ANOTHER tab
 * accepted (isConsentGranted() reads the shared stored choice) would push a
 * page_view into its local, never-loaded queue. A withdrawal's stop takes the
 * configs out of a not-yet-read queue and isConsentGranted() is false while
 * stopped; a same-tab re-accept puts them back.
 */
export function tagsStartedInThisTab(): boolean {
  if (typeof window === 'undefined') return false;
  const dl = (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  if (!Array.isArray(dl)) return false;
  return dl.some((item) => {
    const a = item && typeof item === 'object' && 'length' in (item as object) ? Array.from(item as ArrayLike<unknown>) : null;
    return !!a && a[0] === 'config' && GA4_IDS.includes(a[1] as string);
  });
}

export interface VirtualPageView {
  page_location: string;
  page_referrer: string;
  page_title: string;
}

/**
 * Sends one page_view to every GA4 property (not to Google Ads), with the
 * fields given. Returns false and sends nothing without consent.
 */
export function sendGa4PageView(view: VirtualPageView): boolean {
  if (typeof window === 'undefined' || GA4_IDS.length === 0) return false;
  if (!isConsentGranted()) return false;
  if (!tagsStartedInThisTab()) return false;
  const gtag = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  if (typeof gtag !== 'function') return false;
  gtag('event', 'page_view', { send_to: [...GA4_IDS], ...view });
  return true;
}

export interface HashRouteViewTracker {
  /**
   * Call after every route change the hash router reports (and once on mount).
   * replace: the change replaced the history entry (a redirect such as
   * <Navigate replace>). On its own that is not a new page, so it only moves
   * the baseline; right after a push it is part of that one navigation.
   */
  observe(replace?: boolean): void;
  /** Cancels a pending send (unmount). */
  dispose(): void;
}

/**
 * One tracker per mounted hash router. The first observe() records the landing
 * URL and sends nothing (the config page_view, or GA4's own history page_view
 * when the tool was reached by a client-side navigation, already counted it).
 */
export function createHashRouteViewTracker(delayMs: number = HASH_ROUTE_VIEW_DELAY_MS): HashRouteViewTracker {
  let last: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const settle = () => {
    timer = null;
    if (last === null) return;
    const now = window.location.href;
    if (now === last) return;
    const prev = last;
    last = now;
    // Path or query changed too: GA4's history listener counts that one.
    if (withoutFragment(now) !== withoutFragment(prev)) return;
    if (!isHashRoute(now)) return; // in-page anchor or no fragment: not a page
    sendGa4PageView({ page_location: now, page_referrer: prev, page_title: document.title });
  };

  return {
    observe(replace = false) {
      if (typeof window === 'undefined') return;
      if (last === null) { last = window.location.href; return; }
      // A redirect on its own (e.g. a legacy #/smart-home landing that becomes
      // #/dashboard) is the same visit to the same page, not a second view.
      if (replace && timer === null) { last = window.location.href; return; }
      if (timer !== null) clearTimeout(timer);
      if (delayMs <= 0) { settle(); return; }
      timer = setTimeout(settle, delayMs);
    },
    dispose() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    },
  };
}
