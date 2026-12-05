/**
 * IDLE + INTERACTION scheduling for non-essential site-wide widgets
 * (speed 2026-12-05, audit fix #5).
 *
 * Lighthouse measured 1.5-7.8 s of Total Blocking Time on phones, and the LCP
 * text waited on main-thread JavaScript. Widgets nobody needs during the first
 * seconds (content protection, the PWA install prompt, the accessibility
 * toolbar for visitors who have not used it) now load only when BOTH:
 *
 *   1. the visitor has interacted (first scroll, tap, click or key press), or
 *      a long fallback timeout has passed with no interaction; and
 *   2. the page has finished loading and the main thread is idle
 *      (requestIdleCallback, with a setTimeout fallback for Safari).
 *
 * Nothing is removed: every widget still mounts on every page it did before.
 */

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/** Events that count as "the visitor has interacted". */
export const INTERACTION_EVENTS = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const;

/** With no interaction at all, the widgets still load after this long. */
export const INTERACTION_FALLBACK_MS = 12_000;

/** Runs `fn` when the main thread is idle (requestIdleCallback, else a short timeout). Returns a cancel function. */
export function whenIdle(fn: () => void, timeout = 2000): () => void {
  if (typeof window === 'undefined') return () => {};
  const w = window as IdleWindow;
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(fn, { timeout });
    return () => w.cancelIdleCallback?.(id);
  }
  const t = window.setTimeout(fn, 1);
  return () => window.clearTimeout(t);
}

/** Runs `fn` once the window `load` event has fired (immediately if it already has). Returns a cancel function. */
function afterLoad(fn: () => void): () => void {
  if (document.readyState === 'complete') {
    fn();
    return () => {};
  }
  const onLoad = () => fn();
  window.addEventListener('load', onLoad, { once: true });
  return () => window.removeEventListener('load', onLoad);
}

/**
 * Calls `fn` once, after the first interaction (or `fallbackMs` without one),
 * and only when the page has loaded and the main thread is idle.
 * Returns a cleanup function that cancels everything still pending.
 */
export function onIdleAfterInteraction(fn: () => void, fallbackMs = INTERACTION_FALLBACK_MS): () => void {
  if (typeof window === 'undefined') return () => {};
  let done = false;
  let cancelLoad: () => void = () => {};
  let cancelIdle: () => void = () => {};
  // trigger is a hoisted function; the timer can only fire after this function returns.
  const fallback = window.setTimeout(trigger, fallbackMs);
  const opts: AddEventListenerOptions = { passive: true, capture: true };

  const removeListeners = () => {
    for (const ev of INTERACTION_EVENTS) window.removeEventListener(ev, trigger, opts);
    window.clearTimeout(fallback);
  };

  function trigger() {
    if (done) return;
    done = true;
    removeListeners();
    cancelLoad = afterLoad(() => {
      cancelIdle = whenIdle(fn);
    });
  }

  for (const ev of INTERACTION_EVENTS) window.addEventListener(ev, trigger, opts);

  return () => {
    done = true;
    removeListeners();
    cancelLoad();
    cancelIdle();
  };
}
