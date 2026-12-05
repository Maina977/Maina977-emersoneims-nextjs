'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { onIdleAfterInteraction } from '@/lib/loading/idleInteraction';

/** The accessibility toolbar's button (rendered by AccessibilityWidget). */
const A11Y_BUTTON = '[aria-label="Open accessibility settings"]';

// ═══════════════════════════════════════════════════════════════════════════════
// PERFORMANCE OPTIMIZED: Dynamic imports with staggered loading
// Reduces initial JS bundle and prevents main thread blocking
// ═══════════════════════════════════════════════════════════════════════════════
const ContentProtection = dynamic(() => import('@/components/security/ContentProtection'), { ssr: false });
const DMCAProtection = dynamic(() => import('@/components/security/DMCAProtection'), { ssr: false });
const CookieConsent = dynamic(() => import('@/components/compliance/CookieConsent'), { ssr: false });
const ClientWhatsApp = dynamic(() => import('@/components/chat/ClientWhatsApp'), { ssr: false });
const PWAInstallPrompt = dynamic(() => import('@/components/pwa/PWAInstallPrompt'), { ssr: false });
// Accessibility toolbar (font size / contrast / spacing / cursor / link highlight).
// Mounted site-wide so the visually-impaired support we advertise is REAL: the
// Alt+A shortcut and the "Accessibility" skip link both target the button this
// renders (aria-label="Open accessibility settings", id="accessibility-settings").
const AccessibilityWidget = dynamic(() => import('@/components/AccessibilityWidget'), { ssr: false });
// Service worker registration — makes the offline/PWA capability REAL. Deferred
// to tier-2 so it never competes with first paint. sw.js uses network-first for
// HTML (always fresh when online) so it cannot serve stale chunks.
const ServiceWorkerRegistration = dynamic(() => import('@/components/pwa/ServiceWorkerRegistration'), { ssr: false });

export default function ClientSideComponents() {
  const pathname = usePathname() || '';
  // The Solar & UPS Intelligence Hub is a focused engineering workspace.
  // Suppress the global WhatsApp/PWA floating widgets on /hub/* so they
  // never overlap simulator inputs, KPI cards, or the governance strip.
  const isHub = pathname === '/hub' || pathname.startsWith('/hub/');
  // The Generator Oracle has its own "send to an engineer" WhatsApp links on
  // every result; the floating bubble covered its search button (2026-10-20).
  // The Building Suite and its console are full-screen calculators with their
  // own WhatsApp contact; on phones the bubble covered results (2026-10-29 audit).
  const isBuildingSuite = pathname === '/pro-building-suite' || pathname.startsWith('/pro-building-suite/') ||
    pathname === '/solutions/building' || pathname === '/console';
  // SolarGenius Pro's calculators carry their own WhatsApp contact; at 390 px
  // the bubble and the accessibility button covered fields (2026-10-29 audit).
  const isSolarGeniusPro = pathname === '/solar-genius-pro' || pathname.startsWith('/solar-genius-pro/') || pathname.startsWith('/solar-genius-pro-');
  // AquaScan Pro: the bubble covered result tables at 390 px (2026-10-30 audit).
  const isAquaScan = pathname === '/aquascan-pro-v3' || pathname.startsWith('/aquascan-pro-v3/');
  const hideWhatsApp = isHub || isBuildingSuite || isSolarGeniusPro || isAquaScan || pathname === '/generator-oracle' || pathname.startsWith('/generator-oracle/');

  const [tier1, setTier1] = useState(false); // Essential (1s)
  const [tier2, setTier2] = useState(false); // Nice-to-have (3s)
  // Tier 3 (speed 2026-12-05): ContentProtection, DMCAProtection,
  // PWAInstallPrompt and the AccessibilityWidget load only after the first
  // interaction (scroll / tap / key) or a 12 s fallback, AND once the page has
  // loaded and the main thread is idle. See lib/loading/idleInteraction.ts.
  const [tier3, setTier3] = useState(false);
  // A visitor who has SAVED accessibility settings (large text, contrast …)
  // gets the widget at tier 1 exactly as before, so their settings are applied
  // without waiting for an interaction.
  const [a11ySaved, setA11ySaved] = useState(false);
  // Alt+A pressed before the widget has loaded: open it as soon as it mounts.
  const pendingA11yOpen = useRef(false);

  // Non-blocking idle callback wrapper
  const scheduleIdle = useCallback((fn: () => void, delay: number) => {
    return setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, options?: { timeout: number }) => void })
          .requestIdleCallback(fn, { timeout: 2000 });
      } else {
        fn();
      }
    }, delay);
  }, []);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Tier 1: Essential (1 second) - Cookie consent required by law
    timers.push(scheduleIdle(() => setTier1(true), 1000));

    // Tier 2: (3 seconds) - service worker registration (protection and the
    // PWA prompt moved to tier 3 on 2026-12-05)
    timers.push(scheduleIdle(() => setTier2(true), 3000));

    return () => timers.forEach(clearTimeout);
  }, [scheduleIdle]);

  // Tier 3: after first interaction (or 12 s) + page loaded + idle.
  useEffect(() => {
    try {
      setA11ySaved(window.localStorage.getItem('accessibility-settings') !== null);
    } catch { /* storage blocked: treat as no saved settings */ }

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'a' || e.key === 'A') && !document.querySelector(A11Y_BUTTON)) {
        pendingA11yOpen.current = true;
      }
    };
    window.addEventListener('keydown', onKey, true);
    const cancel = onIdleAfterInteraction(() => setTier3(true));
    return () => {
      cancel();
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);

  // Honour an Alt+A that arrived before the widget existed (the layout's
  // shortcut script finds no button then): click it once it has rendered.
  useEffect(() => {
    if (!tier3 || !pendingA11yOpen.current) return;
    let tries = 0;
    const t = window.setInterval(() => {
      const btn = document.querySelector<HTMLElement>(A11Y_BUTTON);
      if (btn || ++tries > 100) {
        window.clearInterval(t);
        if (btn && pendingA11yOpen.current) btn.click();
        pendingA11yOpen.current = false;
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [tier3]);

  const showA11y = (tier1 && a11ySaved) || tier3;

  return (
    <>
      {/* TIER 1: Essential - Cookie Consent (GDPR required) + WhatsApp. */}
      {tier1 && (
        <>
          <CookieConsent />
          {!hideWhatsApp && <ClientWhatsApp />}
        </>
      )}

      {/* Accessibility toolbar: mounted on EVERY page (including /hub) so
          visually-impaired users always have it; it sits bottom-left and does
          not overlap the bottom-right hub widgets. Tier 1 when settings are
          saved, otherwise tier 3 (first interaction; Tab or Alt+A counts). */}
      {showA11y && <AccessibilityWidget />}

      {/* TIER 3: Nice-to-have - Protection layers (suppressed on /hub
          engineering workspace so right-click, Ctrl+C and selection remain
          available to operators copying values out of the simulator). */}
      {tier3 && !isHub && (
        <>
          {/* Layer 1: Basic Content Protection (keyboard, right-click, drag) */}
          <ContentProtection />

          {/* Layer 2: DMCA Protection (watermark, clipboard, advanced) */}
          <DMCAProtection
            enableWatermark={false}
            enableRightClickProtection={true}
            enableCopyProtection={true}
            enableDevToolsProtection={false}
            enablePrintProtection={false}
            enableScreenshotDetection={false}
            showWarnings={false}
          />

          <PWAInstallPrompt />
        </>
      )}

      {/* Service worker — registered on every page (tier 2) so offline support
          works site-wide, not just where the protection layers are active. */}
      {tier2 && <ServiceWorkerRegistration />}
    </>
  );
}