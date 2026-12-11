import * as React from 'react';
import Link from 'next/link';
import { HubShell } from '@/components/hub/HubShell';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

/*
 * CONTENT WITHDRAWAL 2026-12-06 (release r10).
 * This route used to mount components/hub/ProductIntelligenceClient.tsx: a catalogue of ~60 SAMPLE
 * products (new Cummins, Kohler, FG Wilson sets, APC/Eaton UPS, inverters, panels, cables) with
 * invented KES prices, stock counts and lead times that read as live, plus "Authorised dealer verified"
 * and "Every SKU passes a 6-step pre-handover authenticity workflow". None of that is owner-confirmed:
 * VOLTKA is the only make we sell new, used sets are inspected stock, prices are quoted per enquiry,
 * and we claim no dealer authorisation. The component file is kept (never delete) but no longer
 * mounted. The URL stays live and indexable with an accurate guide to what we supply, linking to the
 * real pages, so links from the other hub tools still land somewhere useful.
 */
export const metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/hub/product-intelligence' },
  title: 'Products We Supply and Service',
  description:
    'What EmersonEIMS supplies and services in Kenya: new VOLTKA generators, inspected used generators, solar, inverters, UPS, batteries, spare parts and switchgear. Prices on request.',
};

const GROUPS: { title: string; text: string; links: [string, string][] }[] = [
  {
    title: 'Generators',
    text: 'New VOLTKA generators from 10 to 3,000 kVA, open or in an acoustic canopy, are the only make we sell new. We also sell inspected used generators of the major makes, including Perkins, Caterpillar, Volvo Penta and Cummins. Every generator we sell carries a 2-year warranty.',
    links: [['VOLTKA generators and prices', '/voltka'], ['Used generators', '/generators/used'], ['Generator spare parts', '/generators/spare-parts']],
  },
  {
    title: 'Solar, inverters and batteries',
    text: 'We design, supply and install grid-tie, hybrid and off-grid solar systems, with the inverter and battery bank sized to your loads. We also repair inverters of most makes.',
    links: [['Solar power', '/solar'], ['Solar inverters', '/services/solar-inverters'], ['Inverter repair', '/repair-centre/inverters']],
  },
  {
    title: 'UPS systems',
    text: 'Line-interactive and online (double-conversion) UPS systems for offices, server rooms, clinics, schools and factories, single and three phase, with battery replacement and repair.',
    links: [['UPS systems', '/services/ups-systems'], ['UPS repair', '/repair-centre/ups']],
  },
  {
    title: 'Switchgear and controls',
    text: 'Automatic changeover switches, distribution boards, control panels and generator synchronisation equipment, supplied, installed and commissioned by our engineers.',
    links: [['ATS and changeover', '/services/ats-changeover'], ['Distribution boards', '/services/distribution-boards'], ['Generator synchronisation', '/services/generator-synchronisation']],
  },
];

export default function ProductIntelligencePage() {
  return (
    <HubShell
      active="/hub/product-intelligence"
      title="Products We Supply and Service"
      caption="What we supply, install and maintain, and where to find each one."
    >
      <div className="space-y-8">
        <p className="leading-relaxed">
          Equipment prices in Kenya move with exchange rates and supplier stock, so we do not publish a
          price list here. Tell us what you need and we will quote current prices and availability. The one
          exception is the VOLTKA price list, which is published on the VOLTKA page.
        </p>
        {GROUPS.map((g) => (
          <section key={g.title} aria-labelledby={`pi-${g.title}`}>
            <h2 id={`pi-${g.title}`} className="text-xl font-semibold mb-2">{g.title}</h2>
            <p className="leading-relaxed mb-3">{g.text}</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {g.links.map(([label, href]) => (
                <li key={href}><Link href={href} className="text-ink-link underline">{label}</Link></li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="pi-quote">
          <h2 id="pi-quote" className="text-xl font-semibold mb-2">Ask for a quotation</h2>
          <p className="leading-relaxed">
            Call or WhatsApp <a href="tel:+254768860665" className="text-ink-link underline">+254 768 860 665</a>, or use the{' '}
            <Link href="/contact" className="text-ink-link underline">contact page</Link>. Give us the equipment, the rating
            (kVA, kW or amps) and the site location, and we will come back with current prices and availability.
          </p>
        </section>
      </div>
      <PageVisuals panel topic="ups" />
    </HubShell>
  );
}
