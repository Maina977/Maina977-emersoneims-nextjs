import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AC & Air Conditioning Solutions Kenya",
  description: "Complete AC solutions in Kenya. BTU sizing calculator, installation guides, refrigerant types (R410A, R32, R22), maintenance schedules, troubleshooting. Samsung, LG, Daikin, Carrier experts. Call +254 768 860 665.",
  keywords: "AC installation Kenya, air conditioning Kenya, AC repair Nairobi, BTU calculator Kenya, AC sizing Kenya, R410A Kenya, R32 refrigerant, AC maintenance Kenya, split AC Kenya, VRF system Kenya, AC troubleshooting, inverter AC Kenya, Daikin Kenya, Samsung AC Kenya",
  openGraph: {
    title: "AC Solutions Kenya | Installation, BTU Sizing, Repairs",
    description: "Kenya's comprehensive AC resource. BTU sizing guides, refrigerant information, installation procedures, troubleshooting.",
    url: "https://www.emersoneims.com/solutions/ac",
    siteName: "EmersonEIMS",
    locale: "en_KE",
    type: "website",
  },
  alternates: { canonical: "https://www.emersoneims.com/solutions/ac" },
};

export default function ACSolutionsLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "What size AC do I need for my room in Kenya?", "acceptedAnswer": { "@type": "Answer", "text": "As a first guide, a 15-22 m² bedroom usually takes a 12,000 BTU/h (1 ton) unit. Add about 10% for a sunny room, 600 BTU/h per person beyond two and about 4,000 BTU/h for a kitchen; roof exposure, large windows and equipment add more. For offices and anything unusual, size from a heat-load calculation. Nairobi's milder climate needs less than coastal Mombasa." } },
          { "@type": "Question", "name": "What is the difference between R22 and R410A refrigerant?", "acceptedAnswer": { "@type": "Answer", "text": "R22 (Freon) is being phased out due to ozone depletion. R410A does not harm the ozone layer but has a high global warming potential (about 2,090) and runs at higher pressure, needing different tools. R32, now common in new split units, has about a third of R410A's global warming potential." } },
          { "@type": "Question", "name": "Why is my AC not cooling properly?", "acceptedAnswer": { "@type": "Answer", "text": "Common causes: dirty filters (clean monthly), low refrigerant (needs recharge), dirty condenser coils, faulty compressor, wrong BTU sizing, or blocked airflow. Start by cleaning the filters, the simplest and most common fix." } },
          { "@type": "Question", "name": "How often should I service my AC in Kenya?", "acceptedAnswer": { "@type": "Answer", "text": "Clean the filters about monthly, more often in dusty areas. A professional service (coil cleaning, refrigerant and electrical checks) every 3 to 6 months suits most units in regular use; dusty sites and 24/7 operation need the shorter interval. This maintains efficiency and prevents costly repairs." } },
          { "@type": "Question", "name": "How much does AC installation cost in Kenya?", "acceptedAnswer": { "@type": "Answer", "text": "It depends on the unit, the pipe run, the electrical work and access. We quote each installation in writing after a site survey, stating what is included: mounting, piping and insulation, vacuum and leak test, electrical connection and commissioning. Installation workmanship carries a 1-year warranty." } }
        ]
      },
      {
        "@type": "HowTo",
        "name": "How to Calculate AC BTU Size for Your Room",
        "step": [
          { "@type": "HowToStep", "name": "Measure Room", "text": "Calculate the floor area in square metres (length × width)" },
          { "@type": "HowToStep", "name": "Base BTU", "text": "Read the base size for the floor area from the sizing table" },
          { "@type": "HowToStep", "name": "Sun Exposure", "text": "Add 10% if room gets direct afternoon sun" },
          { "@type": "HowToStep", "name": "Occupants", "text": "Add 600 BTU per person beyond 2 people" },
          { "@type": "HowToStep", "name": "Kitchen", "text": "Add 4,000 BTU if it's a kitchen" },
          { "@type": "HowToStep", "name": "Select Unit", "text": "Choose AC with capacity equal to or slightly above calculated BTU" }
        ]
      },
      {
        "@type": "Service",
        "serviceType": "Air Conditioning Services",
        "provider": { "@type": "LocalBusiness", "name": "EmersonEIMS", "telephone": "+254768860665" },
        "areaServed": { "@type": "Country", "name": "Kenya" }
      }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {children}
    </>
  );
}
