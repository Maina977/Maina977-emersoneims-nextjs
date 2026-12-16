import type { Metadata } from "next";
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

export const metadata: Metadata = {
  title: "Incinerator Solutions Kenya",
  description: "Incinerator solutions in Kenya. Medical waste incinerators, installation, maintenance, NEMA emissions compliance. Hospital incinerators, industrial waste disposal. All capacities available. Call +254 768 860 665.",
  keywords: "incinerator Kenya, medical waste incinerator Kenya, hospital incinerator, waste incinerator Nairobi, NEMA compliance incinerator, industrial incinerator Kenya, cremator Kenya, incinerator installation, incinerator maintenance",
  openGraph: {
    title: "Incinerator Solutions Kenya | Medical & Industrial Waste",
    description: "Professional incinerator installation, maintenance, and NEMA compliance services in Kenya.",
    url: "https://www.emersoneims.com/solutions/incinerators",
    siteName: "EmersonEIMS",
    locale: "en_KE",
    type: "website",
  },
  alternates: { canonical: "https://www.emersoneims.com/solutions/incinerators" },
};

// 2026-12-06 truth audit: FAQ price answer had no source; emission limits not confirmable in the
// current Air Quality Regulations (LN 180 of 2024); temperature rule now attributed to EU IED Art. 50.
export default function IncineratorsLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "What temperature should a medical waste incinerator reach?", "acceptedAnswer": { "@type": "Answer", "text": "The widely used benchmark is the EU Industrial Emissions Directive (2010/75/EU, Article 50): combustion gas held at at least 850°C for at least two seconds after the last injection of combustion air, raised to 1100°C where hazardous waste contains more than 1% halogenated organic substances (as chlorine). The operating conditions that bind a Kenyan plant are those on its NEMA licence." } },
          { "@type": "Question", "name": "What NEMA requirements apply to incinerators in Kenya?", "acceptedAnswer": { "@type": "Answer", "text": "Under the Environmental Management and Co-ordination Act: an EIA licence from NEMA before installation; incinerators are controlled facilities under the air quality regulations, so an air emission licence is needed and emissions must stay within the limits in those regulations and the licence conditions; and waste handling, records and ash disposal follow the Waste Management Regulations. We prepare the submissions and design to the limits on your licence." } },
          { "@type": "Question", "name": "How much does a medical waste incinerator cost in Kenya?", "acceptedAnswer": { "@type": "Answer", "text": "It depends on the capacity, the waste stream, the emission controls the licence requires, the stack and the site works. We quote supply, installation, commissioning and operator training in writing after a site survey and a review of your waste volumes." } },
          { "@type": "Question", "name": "How often should an incinerator be serviced?", "acceptedAnswer": { "@type": "Answer", "text": "Daily: Remove ash, check burner. Weekly: Clean air filters, inspect refractory. Monthly: Service burners, calibrate sensors. Annually: Full refractory inspection, burner overhaul, emission stack test, replace worn components." } },
          { "@type": "Question", "name": "What waste can be incinerated?", "acceptedAnswer": { "@type": "Answer", "text": "Suitable: Medical waste, pathological waste, sharps, pharmaceutical waste, confidential documents, general non-recyclable waste. NOT suitable: Heavy metals, radioactive materials, large metal objects, pressurized containers, PVC (without proper scrubbers)." } }
        ]
      },
      { "@type": "Service", "serviceType": "Incinerator Services", "provider": { "@type": "LocalBusiness", "name": "EmersonEIMS", "telephone": "+254768860665" }, "areaServed": { "@type": "Country", "name": "Kenya" } }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {children}
      <div className="bg-black">
        <PageVisuals topic="incinerators" />
      </div>
    </>
  );
}
