import type { Metadata } from "next";

export const metadata: Metadata = {
  // See app/generators/cummins/layout.tsx for why every client page under
  // /generators needs its own server layout: without one it inherits the
  // section canonical and de-indexes itself.
  alternates: { canonical: 'https://www.emersoneims.com/generators/caterpillar' },
  title: "Used Caterpillar & Olympian Generators",
  description:
    "Used Caterpillar and Olympian generators in Kenya, inspected and sold unit by unit with a 2-year warranty, plus Cat servicing, fault-code help and parts.",
  openGraph: {
    title: "Used Caterpillar & Olympian Generators in Kenya",
    description:
      "Cat-family sets sold used, inspected, with a 2-year warranty; servicing, repairs and parts across Kenya.",
    type: "website",
    locale: "en_KE",
  },
};

export default function CaterpillarGeneratorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
