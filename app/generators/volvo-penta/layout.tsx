import type { Metadata } from "next";

export const metadata: Metadata = {
  // See app/generators/cummins/layout.tsx — why this layout exists (inherited canonical); the page has been server-rendered since 2026-12-06.
  alternates: { canonical: 'https://www.emersoneims.com/generators/volvo-penta' },
  title: "Used Volvo Penta Generators & Overhauls",
  description:
    "Used Volvo Penta-engined generators in Kenya when in stock, inspected and sold with a 2-year warranty, plus Volvo Penta servicing, overhauls and parts.",
  openGraph: {
    title: "Used Volvo Penta Generators & Overhauls in Kenya",
    description:
      "Volvo Penta sets sold used when in stock, with a 2-year warranty; servicing and workshop overhauls across Kenya.",
    type: "website",
    locale: "en_KE",
  },
};

export default function VolvoPentaGeneratorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
