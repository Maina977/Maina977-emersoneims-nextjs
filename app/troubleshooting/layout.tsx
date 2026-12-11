import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

export const metadata: Metadata = {
  title: 'Generator Troubleshooting Wizard Kenya',
  description:
    'Free interactive generator troubleshooting wizard. Diagnose starting failures, alarms, AVR, ATS, fuel, charging and load faults in minutes. Backed by EmersonEIMS field engineers — call +254 768 860 665 for on-site repair across Kenya.',
  alternates: { canonical: `${SITE}/troubleshooting` },
  openGraph: {
    title: 'Generator Troubleshooting Wizard',
    description: 'Step-by-step generator fault diagnosis. Free interactive tool by EmersonEIMS Kenya.',
    url: `${SITE}/troubleshooting`,
    siteName: 'EmersonEIMS',
    type: 'website',
    locale: 'en_KE',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Generator Troubleshooting Wizard',
    description: 'Free step-by-step diagnostic tool for generators. Kenya-wide field support.',
  },
  robots: { index: true, follow: true },
};

export default function TroubleshootingLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Generator Troubleshooting Wizard',
        applicationCategory: 'UtilityApplication',
        operatingSystem: 'Any',
        url: `${SITE}/troubleshooting`,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KES' },
        provider: { '@type': 'Organization', name: 'EmersonEIMS', url: SITE },
      },
      {
        '@type': 'Service',
        serviceType: 'Generator Repair & Emergency Diagnostics',
        provider: {
          '@type': 'LocalBusiness',
          name: 'EmersonEIMS',
          telephone: '+254768860665',
          areaServed: { '@type': 'Country', name: 'Kenya' },
        },
        areaServed: { '@type': 'Country', name: 'Kenya' },
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {children}
      {/* Page-depth batch 4 (2026-12-11): the wizard is a client component, so the method it follows is also given
          here in the server HTML, with the drawings, for readers and for search engines that do not run scripts. */}
      <div className="bg-black text-white">
        <section className="max-w-5xl mx-auto px-4 pt-10" aria-labelledby="troubleshooting-method">
          <h2 id="troubleshooting-method" className="text-2xl font-bold">How the wizard narrows a fault</h2>
          <p className="mt-3 text-slate-300">
            Pick the equipment (generator, solar system, UPS, air conditioning, motor or borehole pump), then answer one
            question at a time. Each answer rules out part of the possible causes; on a generator, for example: does the
            engine crank, does it fire, does it stop on an alarm, is the voltage or frequency wrong, does it fail only on
            load. When one system is left, the wizard shows the likely causes, the checks to make and whether the fix is
            safe to do yourself.
          </p>
          <p className="mt-3 text-slate-300">
            The checks run from the simplest and safest to the more involved: the controller&apos;s alarm text and event log,
            the mode switch and emergency stops, then the starting battery, fuel, coolant and oil, and only then electrical
            measurements inside the panel or alternator, which are made with the set locked off and proved dead, because a
            standby set can start by itself. Repair cost and turnaround are confirmed with you before any work starts.
          </p>
        </section>
        <PageVisuals topic="diagnosis" />
      </div>
    </>
  );
}
