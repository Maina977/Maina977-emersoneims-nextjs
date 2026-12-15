import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

export const metadata: Metadata = {
  // 2026-12-15 (owner: be found for transformer and RMU searches): the page already covers both in depth.
  title: { absolute: 'Transformer & RMU Installation and Maintenance Kenya' },
  description:
    'Transformer installation, testing and maintenance, RMU and MV switchgear, cable termination and substation commissioning in Kenya, by EmersonEIMS HV engineers.',
  alternates: { canonical: `${SITE}/solutions/high-voltage` },
  openGraph: {
    title: 'Transformer & RMU Installation and Maintenance Kenya',
    description: 'Transformer installation, testing and maintenance, RMU, switchgear and substation work in Kenya.',
    url: `${SITE}/solutions/high-voltage`,
    siteName: 'EmersonEIMS',
    type: 'website',
    locale: 'en_KE',
  },
  robots: { index: true, follow: true },
};

export default function HighVoltageLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
