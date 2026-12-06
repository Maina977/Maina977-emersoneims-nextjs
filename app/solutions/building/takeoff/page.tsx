import type { Metadata } from 'next';
import TakeoffClient from './TakeoffClient';
import TakeoffGuide, { TakeoffIntro } from '@/components/tools/guides/TakeoffGuide';

// P1-D measured take-off (2026-11-14). New route: kept out of search until
// management approves it as a public route.
export const metadata: Metadata = {
  title: 'Measured Take-off and BOQ',
  description: 'Measure quantities on a scaled drawing and build a priced bill of quantities with dated rates.',
  robots: { index: false, follow: false },
  // Own canonical: app/solutions/layout.tsx hard-codes one for its children.
  alternates: { canonical: '/solutions/building/takeoff' },
};

export default function TakeoffPage() {
  // 2026-12-06: the workbench is client-only, so the server HTML held 4 words and no h1. The page now
  // owns the h1 and a server-rendered guide; the workbench is mounted unchanged (its own title is an h2).
  return (
    <>
      <TakeoffIntro />
      <TakeoffClient />
      <TakeoffGuide />
    </>
  );
}
