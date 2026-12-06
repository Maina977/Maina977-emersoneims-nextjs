import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

/*
 * Site truth audit 2026-12-06: withdrawn. This was an internal roadmap page served publicly (HTTP 200, noindex)
 * from the 2026-07-24 "phase-4" batch (commits 31803e36, 54571676). It described a YouTube channel, a podcast,
 * a certification programme, performance guarantees and market-leadership positions that do not exist, and a
 * visitor reaching it by URL could read them as fact. Nothing on the site links here. The original is kept,
 * unmounted, in ./RoadmapWithdrawn.tsx.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Phase7Withdrawn() {
  notFound();
}
