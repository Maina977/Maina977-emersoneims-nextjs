import type { Metadata } from "next";

export const metadata: Metadata = {
  // See app/generators/cummins/layout.tsx — why this layout exists (inherited canonical); the page has been server-rendered since 2026-12-06.
  alternates: { canonical: 'https://www.emersoneims.com/generators/perkins' },
  title: "Used Perkins Generators Kenya & Service",
  description:
    "Used Perkins-engined generators in Kenya, including FG Wilson, inspected and sold unit by unit with a 2-year warranty, plus Perkins servicing, fault-code help and parts.",
  openGraph: {
    title: "Used Perkins & FG Wilson Generators in Kenya",
    description:
      "Perkins-engined sets sold used, inspected, with a 2-year warranty; Perkins servicing and parts across Kenya.",
    type: "website",
    locale: "en_KE",
  },
};

export default function PerkinsGeneratorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
