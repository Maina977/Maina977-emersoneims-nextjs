import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DEFAULT_OG_IMAGES } from '@/lib/seo/defaultOgImage';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

export const metadata: Metadata = {
  // Object form, not a bare string: a bare layout title leaves the pages
  // below it with no template, so they ship unbranded. Full reasoning and
  // the sections deliberately left alone: app/ai-tools/layout.tsx.
  title: { default: 'About Us | Power & Engineering in Kenya', template: "%s | EmersonEIMS Kenya" },
  description:
    'EmersonEIMS is a Nairobi-based power and engineering partner: generator sales and maintenance, solar and UPS in all 47 counties, with 24/7 response.',
  alternates: { canonical: `${siteUrl}/about-us` },
  openGraph: {
    title: 'About EmersonEIMS | B2B Generator, Solar & Engineering Partner — Kenya',
    description:
      'Cummins, Perkins & FG Wilson generator specialist. Multi-brand engineering partner for 47 Kenya counties. SLA maintenance, 24/7 support.',
    url: `${siteUrl}/about-us`,
    type: 'website',
    // A page-level openGraph replaces the root one, images included.
    images: DEFAULT_OG_IMAGES,
  },
  robots: { index: true, follow: true },
};

export default function AboutLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
