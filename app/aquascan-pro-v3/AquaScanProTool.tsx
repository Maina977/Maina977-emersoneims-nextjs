'use client';

/**
 * The AquaScan Pro tool loader, split out of page.tsx (speed 2026-12-05) so
 * the page itself can be a SERVER component: the h1, the B2B band and the
 * ToolSeoContent text now render as plain HTML that needs no hydration. Only
 * this loader (and the tool it downloads) runs in the browser.
 *
 * Moved verbatim from page.tsx. THIS import is where every user-facing
 * ChunkLoadError on this page has originated: it pulls the tool's JS + CSS
 * chunks, and a single failed fetch (network blip) used to crash straight to
 * the error boundary. It is now retried with back-off, shows a slow note with
 * Reload after 12 s (a stalled request never fails) and a Try again after 3
 * failures (lib/loading, 2026-11-21).
 */
import { resilient } from '@/lib/loading/ResilientModule';

const AquaScanProV2 = resilient(
  () => import('@/components/aquascan-modules/AquaScanProV2'),
  { name: 'AquaScan Pro' }
);

export default AquaScanProV2;
