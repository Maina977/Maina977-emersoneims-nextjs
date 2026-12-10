// @vitest-environment jsdom
/**
 * CA-54 (29 Nov 2026): exactly one GA4 page_view per navigation per property.
 *
 * Root cause: both GA4 properties have Enhanced Measurement history tracking on
 * (live gtag containers: "vtp_enableHistoryEvents":true), so GA4 itself sends a
 * page_view on every pushState/popstate that changes the URL; and
 * GoogleTagsRouteChange ALSO sent gtag('event','page_view') on every pathname
 * change. Two per navigation per property.
 *
 * These tests count the page_view commands THIS SITE'S CODE issues:
 *   - first load: one config per GA4 property with send_page_view:true, and
 *     no explicit page_view event;
 *   - App Router navigations: zero (GA4's history tracking sends the one);
 *   - hash-route changes (/solar-genius-pro#/quote-check): exactly one, sent to
 *     the GA4 properties only, with page_location / page_referrer / page_title;
 *   - without consent, or after a withdrawal: zero, and nothing queued.
 * The network-level count (per tid, real gtag.js) is the Playwright capture in
 * EmersonEIMS-proposals/analytics-ca54-2026-11-29/.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { render } from '@testing-library/react';
import GoogleTagsRouteChange from '@/components/analytics/GoogleTagsRouteChange';
import { GA4_IDS, GOOGLE_ADS_ID } from '@/lib/analytics/ids';
import { CONSENT_CHANNEL_NAME, applyConsentChoice, installCrossTabConsentSync } from '@/lib/compliance/googleConsent';
import {
  HASH_ROUTE_VIEW_DELAY_MS,
  createHashRouteViewTracker,
  isHashRoute,
  sendGa4PageView,
  tagsStartedInThisTab,
  withoutFragment,
} from '@/lib/analytics/hashRouteViews';
import { TITLE_HOLD_INTERVAL_MS, TITLE_HOLD_MAX_MS, holdGa4PageViewForTitle } from '@/lib/analytics/pageTitleHold';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname, useSearchParams: () => new URLSearchParams() }));

type W = Window & Record<string, unknown> & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
const w = window as unknown as W;
const IDS = [...GA4_IDS, GOOGLE_ADS_ID].filter(Boolean);
const root = path.resolve(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

async function initScript(): Promise<string> {
  const { default: GoogleTags } = await import('@/components/analytics/GoogleTags');
  const html = renderToStaticMarkup(<GoogleTags />);
  const m = html.match(/<script id="gtag-init">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('gtag-init script not rendered');
  return m[1].replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

const storageListeners: EventListenerOrEventListenerObject[] = [];
const realAdd = window.addEventListener.bind(window);
async function runInline() {
  const src = await initScript();
  const spy = vi.spyOn(window, 'addEventListener').mockImplementation(((type: string, fn: EventListenerOrEventListenerObject, opts?: unknown) => {
    if (type === 'storage') storageListeners.push(fn);
    realAdd(type, fn, opts as AddEventListenerOptions);
  }) as typeof window.addEventListener);
  try { new Function(src)(); } finally { spy.mockRestore(); }
}

const queue = () => (w.dataLayer || []).map((a) => Array.from(a as ArrayLike<unknown>));
const pageViewEvents = () => queue().filter((a) => a[0] === 'event' && a[1] === 'page_view');
const configs = () => queue().filter((a) => a[0] === 'config');

function resetWindow() {
  document.head.innerHTML = '';
  for (const fn of storageListeners.splice(0)) window.removeEventListener('storage', fn);
  for (const k of ['dataLayer', 'gtag', '__eimsLoadGtag', '__eimsGtagBlocked', '__eimsOpenCookieSettings', '__eimsEngineeringBusy', '__eimsCrossTabStop', 'google_tag_data', 'google_tag_manager', '__eimsPageChoice', '__eimsPageChoiceStored']) delete w[k];
  if (w.__eimsGtagHalt) {
    (w.__eimsGtagHalt as { restore: Array<() => void> }).restore.reverse().forEach((u) => u());
    delete w.__eimsGtagHalt;
  }
  for (const id of IDS) delete w[`ga-disable-${id}`];
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  document.title = 'EmersonEIMS';
}

beforeEach(() => { resetWindow(); pathname = '/'; });
afterEach(() => { vi.useRealTimers(); resetWindow(); });

/** First load + 3 App Router navigations, as the browser runs them. */
function threeAppRouterNavigations() {
  const { rerender } = render(<GoogleTagsRouteChange />);
  for (const p of ['/generators', '/solar', '/contact']) {
    window.history.pushState(null, '', p);
    pathname = p;
    rerender(<GoogleTagsRouteChange />);
  }
}

describe('first load: one page_view per GA4 property, from config', () => {
  it('returning accepted visitor: one config per GA4 ID with send_page_view:true, no explicit page_view event', async () => {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    const ga4Configs = configs().filter((a) => GA4_IDS.includes(a[1] as string));
    expect(ga4Configs.map((a) => a[1])).toEqual(GA4_IDS);
    for (const c of ga4Configs) expect(c[2]).toEqual({ send_page_view: true });
    expect(configs().filter((a) => a[1] === GOOGLE_ADS_ID)).toHaveLength(GOOGLE_ADS_ID ? 1 : 0);
    expect(pageViewEvents()).toHaveLength(0);
    // The config is queued once even if the loader is asked again.
    (w.__eimsLoadGtag as (now?: boolean) => void)(true);
    expect(configs().filter((a) => a[1] === GA4_IDS[0])).toHaveLength(1);
  });

  it('first-time visitor who presses Accept: still one config per GA4 ID', async () => {
    await runInline();
    // 2026-12-10: an undecided visitor is configured cookieless at load (all denied).
    expect(configs().filter((a) => GA4_IDS.includes(a[1] as string)).map((a) => a[1])).toEqual(GA4_IDS);
    applyConsentChoice('accepted');
    expect(configs().filter((a) => GA4_IDS.includes(a[1] as string)).map((a) => a[1])).toEqual(GA4_IDS);
    expect(pageViewEvents()).toHaveLength(0);
  });
});

describe('App Router navigations: the site sends NO page_view of its own (GA4 history tracking sends one)', () => {
  it('accepted, 3 navigations: 0 page_view commands from this code', async () => {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    (w.__eimsLoadGtag as (now?: boolean) => void)(true);
    const calls: unknown[][] = [];
    const q = w.gtag!;
    w.gtag = (...a: unknown[]) => { calls.push(a); q(...a); };
    threeAppRouterNavigations();
    expect(calls.filter((a) => a[1] === 'page_view')).toHaveLength(0);
    expect(pageViewEvents()).toHaveLength(0);
  });

  it('the route-change component contains no page_view sender (source)', () => {
    const src = read('components/analytics/GoogleTagsRouteChange.tsx').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(src).not.toMatch(/page_view|gtag\(/);
    expect(src).toMatch(/installCrossTabConsentSync\(\)/);
  });
});

describe('hash-route changes: exactly one page_view per change, GA4 properties only', () => {
  const o = () => window.location.origin;

  function accepted() {
    window.localStorage.setItem('cookie-consent', 'accepted');
    // This tab's tags were started (what the inline script queues with consent).
    w.dataLayer = [['config', GA4_IDS[0], { send_page_view: true }]];
    const calls: unknown[][] = [];
    w.gtag = (...a: unknown[]) => { calls.push(a); };
    return calls;
  }

  it('one per change, with page_location (fragment kept), page_referrer and page_title; Ads not addressed', () => {
    const calls = accepted();
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker(0);
    t.observe(); // landing: counted by config, not here
    expect(calls).toHaveLength(0);
    document.title = 'Quote Checker | Solar Genius Pro';
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check');
    t.observe();
    expect(calls).toEqual([['event', 'page_view', {
      send_to: [...GA4_IDS],
      page_location: `${o()}/solar-genius-pro#/quote-check`,
      page_referrer: `${o()}/solar-genius-pro#/calculator`,
      page_title: 'Quote Checker | Solar Genius Pro',
    }]]);
    expect((calls[0][2] as { send_to: string[] }).send_to).not.toContain(GOOGLE_ADS_ID);
    // The same route observed again (re-render, StrictMode) is not a new view.
    t.observe();
    expect(calls).toHaveLength(1);
  });

  it('debounced like GA4 (1000 ms): a push then a redirect counts once, on the final route', () => {
    vi.useFakeTimers();
    const calls = accepted();
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker();
    t.observe();
    window.history.pushState(null, '', '/solar-genius-pro#/unknown'); t.observe();
    window.history.replaceState(null, '', '/solar-genius-pro#/'); t.observe();
    vi.advanceTimersByTime(HASH_ROUTE_VIEW_DELAY_MS - 1);
    expect(calls).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(calls).toHaveLength(1);
    expect((calls[0][2] as { page_location: string }).page_location).toBe(`${o()}/solar-genius-pro#/`);
  });

  it('a redirect on its own (landing on a legacy route) is not a second view; the next push is', () => {
    const calls = accepted();
    window.history.replaceState(null, '', '/solar-genius-pro#/smart-home');
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.replaceState(null, '', '/solar-genius-pro#/dashboard'); t.observe(true);
    expect(calls).toHaveLength(0);
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check'); t.observe(false);
    expect(calls).toHaveLength(1);
    expect((calls[0][2] as { page_referrer: string }).page_referrer).toBe(`${o()}/solar-genius-pro#/dashboard`);
  });

  it('in-page anchors and path changes send nothing here (anchors are not pages; GA4 counts path changes)', () => {
    const calls = accepted();
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.pushState(null, '', '/solar-genius-pro#calculator'); t.observe();
    window.history.pushState(null, '', '/solar-genius-pro'); t.observe();
    window.history.pushState(null, '', '/solar#/quote-check'); t.observe(); // path changed: GA4's one
    expect(calls).toHaveLength(0);
    // Back to a route after an anchor: one, referrer is where the visitor was.
    window.history.pushState(null, '', '/solar#/report'); t.observe();
    expect(calls).toHaveLength(1);
    expect((calls[0][2] as { page_referrer: string }).page_referrer).toBe(`${o()}/solar#/quote-check`);
  });

  it('dispose cancels a pending send', () => {
    vi.useFakeTimers();
    const calls = accepted();
    const t = createHashRouteViewTracker();
    t.observe();
    window.history.pushState(null, '', '/#/quote-check'); t.observe();
    t.dispose();
    vi.advanceTimersByTime(5000);
    expect(calls).toHaveLength(0);
  });

  it('helpers', () => {
    expect(withoutFragment('https://x/a?b=1#/c')).toBe('https://x/a?b=1');
    expect(withoutFragment('https://x/a')).toBe('https://x/a');
    expect(isHashRoute('https://x/a#/quote-check')).toBe(true);
    expect(isHashRoute('https://x/a#calculator')).toBe(false);
    expect(isHashRoute('https://x/a')).toBe(false);
  });

  it('the Solar Genius Pro router reports every location change to one tracker (source)', () => {
    const app = read('components/solar-modules/crc/src/App.tsx');
    expect(app).toMatch(/useState\(\(\) => createHashRouteViewTracker\(\)\)/);
    expect(app).toMatch(/hashViews\.observe\(navigationType === 'REPLACE'\); \}, \[hashViews, location\.pathname, location\.search\]\)/);
    expect(app).toMatch(/const navigationType = useNavigationType\(\);/);
    expect(app).toMatch(/hashViews\.dispose\(\)/);
  });
});

describe('consent: the hash-route sender is inert without it (CA-53 semantics unchanged)', () => {
  it('no choice: nothing sent, nothing queued, no library requested', async () => {
    await runInline();
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check'); t.observe();
    expect(sendGa4PageView({ page_location: 'x', page_referrer: 'y', page_title: 'z' })).toBe(false);
    expect(pageViewEvents()).toHaveLength(0);
    expect(document.querySelectorAll('script[src]')).toHaveLength(0);
  });

  it.each(['essential', 'rejected'] as const)('%s: nothing sent', async (choice) => {
    await runInline();
    applyConsentChoice(choice);
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.pushState(null, '', '/#/quote-check'); t.observe();
    expect(pageViewEvents()).toHaveLength(0);
  });

  it('withdrawal after an Accept: the next hash-route change sends nothing; a same-tab re-accept sends again', async () => {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    (w.__eimsLoadGtag as (now?: boolean) => void)(true);
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check'); t.observe();
    expect(pageViewEvents()).toHaveLength(1);
    applyConsentChoice('withdrawn');
    const n = (w.dataLayer || []).length;
    window.history.pushState(null, '', '/solar-genius-pro#/report'); t.observe();
    expect((w.dataLayer || []).length).toBe(n);
    applyConsentChoice('accepted');
    window.history.pushState(null, '', '/solar-genius-pro#/pro'); t.observe();
    expect(pageViewEvents().at(-1)![2]).toMatchObject({ page_location: `${window.location.origin}/solar-genius-pro#/pro` });
  });

  it('another tab withdraws: the next hash-route change sends nothing', async () => {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    render(<GoogleTagsRouteChange />); // installs the cross-tab sync
    const calls: unknown[][] = [];
    const q = w.gtag!;
    w.gtag = (...a: unknown[]) => { calls.push(a); q(...a); };
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.localStorage.setItem('cookie-consent', 'withdrawn');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cookie-consent', newValue: 'withdrawn', oldValue: 'accepted', storageArea: window.localStorage }));
    window.history.pushState(null, '', '/#/quote-check'); t.observe();
    expect(calls.filter((a) => a[1] === 'page_view')).toHaveLength(0);
  });
});

/*
 * CA-54 review S1: a hash-route change is pending (the 1000 ms debounce) when
 * the visitor withdraws, here or in another tab. When the timer fires, nothing
 * is sent to the running library and nothing is queued. Guards against the
 * consent check ever moving from send time to observe time.
 */
describe('review S1: withdrawal while a hash-route page_view is pending', () => {
  type Way = 'same tab' | 'another tab: storage event' | 'another tab: BroadcastChannel';
  let other: BroadcastChannel | null = null;
  afterEach(() => { other?.close(); other = null; });

  async function measuringWithPendingView() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    installCrossTabConsentSync();
    (w.__eimsLoadGtag as (now?: boolean) => void)(true);
    expect(tagsStartedInThisTab()).toBe(true);
    // Stand-in for the running library's gtag, to see what it is told.
    const calls: unknown[][] = [];
    const queueGtag = w.gtag!;
    w.gtag = (...a: unknown[]) => { calls.push(a); queueGtag(...a); };
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker();
    t.observe();
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check');
    t.observe();
    vi.advanceTimersByTime(HASH_ROUTE_VIEW_DELAY_MS - 500);
    expect(calls.filter((a) => a[1] === 'page_view')).toHaveLength(0); // still pending
    return calls;
  }

  it.each<Way>(['same tab', 'another tab: storage event', 'another tab: BroadcastChannel'])('%s: withdraw within 999 ms, timer fires: nothing sent or queued', async (way) => {
    const calls = await measuringWithPendingView();
    if (way === 'same tab') applyConsentChoice('withdrawn');
    else if (way === 'another tab: storage event') {
      window.localStorage.setItem('cookie-consent', 'withdrawn');
      window.dispatchEvent(new StorageEvent('storage', { key: 'cookie-consent', newValue: 'withdrawn', oldValue: 'accepted', storageArea: window.localStorage }));
    } else {
      other = new BroadcastChannel(CONSENT_CHANNEL_NAME);
      window.localStorage.setItem('cookie-consent', 'withdrawn');
      other.postMessage({ type: 'eims-consent', choice: 'withdrawn' });
      // Delivered on a real macrotask (setImmediate is not faked here).
      for (let i = 0; i < 500 && !w.__eimsGtagHalt; i++) await new Promise((r) => setImmediate(r));
    }
    expect(w.__eimsGtagHalt).toBeDefined();
    const queued = (w.dataLayer || []).length;
    vi.advanceTimersByTime(5000);
    expect(calls.filter((a) => a[1] === 'page_view')).toHaveLength(0);
    expect(pageViewEvents()).toHaveLength(0);
    expect((w.dataLayer || []).length).toBe(queued);
  });

  it('control: without the withdrawal the same pending view is sent once when the timer fires', async () => {
    const calls = await measuringWithPendingView();
    vi.advanceTimersByTime(500);
    expect(calls.filter((a) => a[1] === 'page_view')).toHaveLength(1);
  });
});

/*
 * CA-54 review N1: Accept recorded only in ANOTHER tab. isConsentGranted()
 * reads the shared stored choice, but this tab's tags were never started (by
 * design an Accept elsewhere starts nothing here), so a hash-route change must
 * not put a page_view into this tab's local queue either.
 */
describe('review N1: a tab where only another tab accepted queues nothing', () => {
  it('hash-route change after another tab accepts: no page_view queued, no library; Accept in this tab then sends', async () => {
    // 2026-12-10: an undecided tab now runs cookieless, so this case starts from a tab whose
    // visitor chose Essential Only (no tags), which an Accept elsewhere must still not start.
    window.localStorage.setItem('cookie-consent', 'essential');
    await runInline();
    installCrossTabConsentSync();
    window.localStorage.setItem('cookie-consent', 'accepted');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cookie-consent', newValue: 'accepted', oldValue: null, storageArea: window.localStorage }));
    expect(tagsStartedInThisTab()).toBe(false);
    window.history.replaceState(null, '', '/solar-genius-pro#/calculator');
    const t = createHashRouteViewTracker(0);
    t.observe();
    const n = (w.dataLayer || []).length;
    window.history.pushState(null, '', '/solar-genius-pro#/quote-check'); t.observe();
    expect(sendGa4PageView({ page_location: 'x', page_referrer: 'y', page_title: 'z' })).toBe(false);
    expect((w.dataLayer || []).length).toBe(n);
    expect(pageViewEvents()).toHaveLength(0);
    expect(document.querySelectorAll('script[src]')).toHaveLength(0);
    // Positive control: Accept pressed in THIS tab starts its tags; the next change is sent.
    applyConsentChoice('accepted');
    expect(tagsStartedInThisTab()).toBe(true);
    window.history.pushState(null, '', '/solar-genius-pro#/report'); t.observe();
    expect(pageViewEvents()).toHaveLength(1);
    expect(pageViewEvents()[0][2]).toMatchObject({ page_location: `${window.location.origin}/solar-genius-pro#/report` });
  });

  it('returning accepted visitor: tags started at load, so hash views are sent', async () => {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    expect(tagsStartedInThisTab()).toBe(true);
    const t = createHashRouteViewTracker(0);
    t.observe();
    window.history.pushState(null, '', '/#/quote-check'); t.observe();
    expect(pageViewEvents()).toHaveLength(1);
  });
});

/*
 * CA-54 preview fault 2 (3 Dec): a client navigation to /solar sent GA4's
 * history page_view with an empty / previous page title. Next pushes the URL
 * before the new page and its streamed <title> commit; GA4 reads document.title
 * 1000 ms after the last history event. The hold restarts that wait with
 * same-URL replaceState calls until the new title is in place. These tests
 * count those restarts; the real-gtag proof is the offline harness and the
 * preview capture.
 */
describe('preview fault 2: GA4 history page_view waits for the new page title', () => {
  let replace: ReturnType<typeof vi.spyOn>;
  const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

  async function startedAndAccepted() {
    window.localStorage.setItem('cookie-consent', 'accepted');
    await runInline();
    expect(tagsStartedInThisTab()).toBe(true);
  }
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    replace = vi.spyOn(window.history, 'replaceState');
  });
  afterEach(() => { replace.mockRestore(); });

  it('restarts every 400 ms while the old title is still showing or the title is blank; one last restart when the new title lands; URL, state and history length unchanged; nothing sent', async () => {
    await startedAndAccepted();
    document.title = 'VOLTKA Cummins Generators';
    window.history.pushState({ __NA: true }, '', '/solar'); // Next pushes the URL first
    replace.mockClear();
    const len = window.history.length;
    const n = (w.dataLayer || []).length;
    const stop = holdGa4PageViewForTitle('VOLTKA Cummins Generators');
    expect(replace).toHaveBeenCalledTimes(1); // immediately
    expect(replace.mock.calls[0].length).toBe(2); // (state, '') - no URL argument
    expect(replace.mock.calls[0][0]).toEqual({ __NA: true });
    vi.advanceTimersByTime(1200);
    expect(replace).toHaveBeenCalledTimes(4); // still the previous page's title
    document.title = ''; await flush(); // the new page committed without a title
    vi.advanceTimersByTime(400);
    expect(replace).toHaveBeenCalledTimes(5);
    document.title = 'Solar Installation & Free Sizing Tools'; await flush();
    vi.advanceTimersByTime(400);
    expect(replace).toHaveBeenCalledTimes(6); // final restart: GA4 sends 1000 ms after this, with the new title
    vi.advanceTimersByTime(5000);
    expect(replace).toHaveBeenCalledTimes(6); // stopped
    expect(window.location.pathname).toBe('/solar');
    expect(window.history.length).toBe(len);
    expect((w.dataLayer || []).length).toBe(n);
    expect(pageViewEvents()).toHaveLength(0);
    stop();
  });

  it('a new page with the SAME title as the previous one settles once its <title> is replaced', async () => {
    await startedAndAccepted();
    document.title = 'EmersonEIMS';
    replace.mockClear();
    holdGa4PageViewForTitle('EmersonEIMS');
    document.head.querySelector('title')!.remove();
    const t = document.createElement('title'); t.textContent = 'EmersonEIMS'; document.head.appendChild(t);
    await flush();
    vi.advanceTimersByTime(400);
    const calls = replace.mock.calls.length;
    vi.advanceTimersByTime(4000);
    expect(replace.mock.calls.length).toBe(calls);
  });

  it('cached navigation (title already new): a single restart, no hold', async () => {
    await startedAndAccepted();
    document.title = 'New page';
    replace.mockClear();
    holdGa4PageViewForTitle('Old page');
    vi.advanceTimersByTime(3000);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('a page that never gets a title: the hold ends at the 6 s ceiling, so the page_view is never lost', async () => {
    await startedAndAccepted();
    document.title = '';
    replace.mockClear();
    holdGa4PageViewForTitle('Old page');
    vi.advanceTimersByTime(TITLE_HOLD_MAX_MS + 2000);
    const n = replace.mock.calls.length;
    expect(n).toBeGreaterThan(10);
    expect(n).toBeLessThanOrEqual(Math.ceil(TITLE_HOLD_MAX_MS / TITLE_HOLD_INTERVAL_MS) + 1);
    vi.advanceTimersByTime(5000);
    expect(replace.mock.calls.length).toBe(n);
  });

  it('stops when the URL changes again (next navigation or a hash route) and when consent is withdrawn', async () => {
    await startedAndAccepted();
    document.title = 'Old';
    replace.mockClear();
    holdGa4PageViewForTitle('Old');
    window.history.pushState(null, '', '/elsewhere');
    vi.advanceTimersByTime(2000);
    expect(replace).toHaveBeenCalledTimes(1);
    replace.mockClear();
    holdGa4PageViewForTitle('Old');
    applyConsentChoice('withdrawn');
    vi.advanceTimersByTime(2000);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('consent-neutral: no choice, Essential Only, or Accept only in another tab: no history calls at all', async () => {
    await runInline();
    document.title = 'Old';
    replace.mockClear();
    holdGa4PageViewForTitle('Old');
    applyConsentChoice('essential');
    holdGa4PageViewForTitle('Old');
    window.localStorage.setItem('cookie-consent', 'accepted'); // another tab accepted; tags not started here
    holdGa4PageViewForTitle('Old');
    vi.advanceTimersByTime(3000);
    expect(replace).not.toHaveBeenCalled();
  });

  it('GoogleTagsRouteChange holds after a pathname change (not on first render) using the left page title', async () => {
    await startedAndAccepted();
    window.history.replaceState(null, '', '/generators');
    document.title = 'VOLTKA Cummins Generators';
    pathname = '/generators';
    const { rerender, unmount } = render(<GoogleTagsRouteChange />);
    await flush();
    replace.mockClear();
    vi.advanceTimersByTime(2000);
    expect(replace).not.toHaveBeenCalled(); // first render: no hold
    window.history.pushState({ __NA: true }, '', '/solar');
    pathname = '/solar';
    rerender(<GoogleTagsRouteChange />);
    vi.advanceTimersByTime(1200);
    expect(replace.mock.calls.length).toBeGreaterThanOrEqual(3); // old title still showing
    document.title = 'Solar Installation & Free Sizing Tools'; await flush();
    vi.advanceTimersByTime(400);
    const n = replace.mock.calls.length;
    vi.advanceTimersByTime(3000);
    expect(replace.mock.calls.length).toBe(n);
    expect(pageViewEvents()).toHaveLength(0);
    unmount();
  });
});
