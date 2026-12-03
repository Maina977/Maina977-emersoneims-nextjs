/**
 * CA-54 (3 Dec 2026): GA4's history page_view must carry the NEW page's title.
 *
 * THE DEFECT (preview ca6f11f3, real gtag.js): a client navigation to /solar
 * sent page_view with an empty page_title (dt) to both GA4 properties.
 *
 * ROOT CAUSE, measured with an in-page recorder on that preview
 * (EmersonEIMS-proposals/analytics-ca54-2026-11-29/title-trace-ca6f11f3/):
 *   - For a route that is not already cached, Next pushes the new URL first
 *     and commits the new page later: /solar was pushed at t, its page
 *     committed at t+1.3 s with NO <title>, and the streamed metadata <title>
 *     arrived at t+2.5 s (CPU x4, consent given).
 *   - GA4 Enhanced Measurement's history listener sends its page_view 1000 ms
 *     after the last history event and reads document.title at that moment.
 *     At t+1000 ms the document still had the previous page's title (or, a
 *     little later, none): wrong or empty page_title.
 * The listener cannot be switched off or delayed by configuration from code
 * (see hashRouteViews.ts for the container evidence).
 *
 * THE FIX: GA4's listener RESTARTS its 1000 ms wait on every history event
 * (gtag's debounce: clearTimeout + setTimeout on each pushState / replaceState
 * / popstate), and when it fires it compares the URL with the one it last
 * reported, so it still sends exactly one page_view, for the new URL, with the
 * old URL as referrer. While the new page's title is not there yet, this module
 * calls history.replaceState(history.state, '') every 400 ms:
 * same URL, same state, no new history entry, nothing for Next to do (its own
 * history entries carry its internal state, which is passed back unchanged).
 * Each call restarts GA4's wait, so the page_view leaves 1000 ms after the
 * title is in place. Verified offline with the real gtag.js containers: without
 * the hold, /solar was reported with the previous title; with it, with the
 * right title, once per property, referrer intact.
 *
 * "In place" means: a <title> element was added, removed or changed after the
 * navigation and document.title is now non-empty, or the title is already
 * different from the previous page's. A ceiling (6 s) stops the hold if a page
 * never gets a title, so the page_view is never lost.
 *
 * CONSENT: it does nothing at all unless consent is granted AND this tab's own
 * tags were started (tagsStartedInThisTab). It sends nothing itself, queues
 * nothing, and writes no storage or cookies.
 */

import { isConsentGranted } from '@/lib/compliance/googleConsent';
import { tagsStartedInThisTab } from '@/lib/analytics/hashRouteViews';

export const TITLE_HOLD_INTERVAL_MS = 400;
export const TITLE_HOLD_MAX_MS = 6000;

/** Restarts GA4's history-change wait without changing the URL or state. */
function restartGa4HistoryWait(): void {
  try {
    // No URL argument: the address is unchanged, and Next's own history wrapper
    // (which re-applies a URL passed to replaceState) has nothing to do.
    window.history.replaceState(window.history.state, '');
  } catch { /* sandboxed or blocked: GA4 then sends on its own schedule */ }
}

/**
 * Call right after a client navigation (pathname or query changed), with the
 * previous page's title. Returns a cancel function (next navigation, unmount).
 */
export function holdGa4PageViewForTitle(prevTitle: string, onDone?: (title: string) => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (!isConsentGranted() || !tagsStartedInThisTab()) return () => {};

  const href = window.location.href;
  const started = Date.now();
  let titleTouched = false;
  let done = false;

  const isTitleNode = (n: Node | null): boolean => {
    for (let x: Node | null = n; x; x = x.parentNode) if (x.nodeName === 'TITLE') return true;
    return false;
  };
  let observer: MutationObserver | null = null;
  try {
    observer = new MutationObserver((records) => {
      for (const r of records) {
        if (isTitleNode(r.target) || Array.from(r.addedNodes).some(isTitleNode) || Array.from(r.removedNodes).some((n) => n.nodeName === 'TITLE')) {
          titleTouched = true;
        }
      }
    });
    observer.observe(document.head, { subtree: true, childList: true, characterData: true }); // React hoists <title> into <head>
  } catch { observer = null; }

  const settled = () => {
    const t = document.title;
    return t !== '' && (t !== prevTitle || titleTouched);
  };

  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (done) return;
    done = true;
    onDone?.(document.title);
    if (timer !== null) clearInterval(timer);
    timer = null;
    observer?.disconnect();
    observer = null;
  };

  const tick = () => {
    if (done) return;
    // Another navigation (or a hash route) took over, or consent was withdrawn: stop.
    if (window.location.href !== href || !isConsentGranted()) { stop(); return; }
    // One more restart either way: GA4 then sends 1000 ms after THIS moment.
    restartGa4HistoryWait();
    if (settled() || Date.now() - started >= TITLE_HOLD_MAX_MS) stop();
  };

  tick();
  if (!done) timer = setInterval(tick, TITLE_HOLD_INTERVAL_MS);
  return stop;
}
