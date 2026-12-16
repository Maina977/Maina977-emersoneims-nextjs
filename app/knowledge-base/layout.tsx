import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import SheetSection from '@/components/reference/SheetSection';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

export const metadata: Metadata = {
  title: 'Knowledge Base | Power Systems Engineering Library',
  description:
    'In-depth technical articles for engineers, facility managers and procurement teams: generator commissioning, solar design, UPS topology, motor rewinding, NEMA compliance, fuel polishing and more.',
  alternates: { canonical: `${SITE}/knowledge-base` },
  openGraph: {
    title: 'EmersonEIMS Knowledge Base — Engineering Library',
    description: 'Reference articles on generators, solar, UPS, motors, boreholes and incinerators.',
    url: `${SITE}/knowledge-base`,
    siteName: 'EmersonEIMS',
    type: 'website',
    locale: 'en_KE',
  },
  robots: { index: true, follow: true },
};

export default function KnowledgeBaseLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <PageVisuals topic="generators" />
      <div className="bg-black">
        <SheetSection id="basics-drawings" title="Electrical basics"
          intro="Units, Ohm's law and power in one place: a measured circuit, the formula wheel, the power triangle, single- and three-phase formulas, worked examples and the mistakes most often seen on site."
          sheets={['basics']} />
      </div>
    </>
  );
}
