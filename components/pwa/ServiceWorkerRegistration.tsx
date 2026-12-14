'use client';

/**
 * SERVICE WORKER REGISTRATION
 * PWA offline support
 */

import { useEffect } from 'react';

type VisibilityDoc = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;

/**
 * Decides what a page does when a service worker takes control of it.
 *
 * - Page was NOT controlled when it loaded (`hadController` false): the change
 *   is only sw.js's clients.claim() on a FIRST install. The page is already the
 *   current deploy, so it is not reloaded. Reloading was harmful: every other
 *   open tab of the site reloaded too, and a reload re-reads the stored cookie
 *   choice, so an Accept made in one tab started Google tags in a tab whose
 *   visitor never chose (2026-12-14, CA-53 cross-tab check on preview e782cd87).
 * - Page WAS controlled (a real update): reload ONCE so the visitor silently
 *   gets the latest deploy; a background tab waits until it is visible again.
 */
export function createControllerChangeHandler(opts: {
  hadController: boolean;
  reload: () => void;
  doc: VisibilityDoc;
}) {
  let refreshing = false;
  const reloadOnce = () => {
    if (refreshing) return;
    refreshing = true;
    opts.reload();
  };
  const onVisible = () => {
    if (opts.doc.visibilityState !== 'visible') return;
    opts.doc.removeEventListener('visibilitychange', onVisible);
    reloadOnce();
  };
  const onControllerChange = () => {
    if (!opts.hadController || refreshing) return;
    if (opts.doc.visibilityState === 'hidden') {
      opts.doc.addEventListener('visibilitychange', onVisible);
      return;
    }
    reloadOnce();
  };
  const dispose = () => opts.doc.removeEventListener('visibilitychange', onVisible);
  return { onControllerChange, dispose };
}

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    // Never register on localhost dev — the SW caching layer masks code
    // changes and has historically faked hydration/stale-chunk bugs.
    if (
      process.env.NODE_ENV !== 'production' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1'
    ) {
      return;
    }

    // Captured BEFORE register(): was this page already under a service worker?
    const { onControllerChange, dispose } = createControllerChangeHandler({
      hadController: !!navigator.serviceWorker.controller,
      reload: () => window.location.reload(),
      doc: document,
    });
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        // When an updated SW finishes installing alongside an existing one,
        // activate it immediately (no user prompt). sw.js uses network-first
        // for HTML, so there is no stale-content risk in doing this silently.
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch((error) => {
        console.warn('Service Worker registration failed:', error);
      });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      dispose();
    };
  }, []);

  return null;
}
