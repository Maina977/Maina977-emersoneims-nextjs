import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

/*
 * Site truth audit 2026-12-06: withdrawn. An internal roadmap page from the "phase-4" batch (commit 94ac509f),
 * served publicly (HTTP 200, noindex). It described a field-technician app and an operations dashboard with
 * "Target launch Q4 2026"; neither exists, and that date is now. Nothing on the site links here. The original
 * is kept, unmounted, in ./RoadmapWithdrawn.tsx.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function MobileStrategyWithdrawn() {
  notFound();
}
