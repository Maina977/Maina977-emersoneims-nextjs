import type { Metadata } from "next";

export const metadata: Metadata = {
  /*
   * WHY THIS FILE EXISTS AT ALL.
   * page.tsx was a 'use client' component until 2026-12-06 (now a server page
   * built on components/generators/sales/UsedBrandPage.tsx); a client page cannot
   * export metadata. Without this server layout the page silently inherited
   * app/generators/layout.tsx — including its canonical — so this URL served
   * <link rel="canonical" href=".../generators">, telling Google to drop it
   * and count it as a duplicate of the section root. Verified live as
   * Googlebot on 2026-09-02: title AND canonical were both /generators'.
   * Six commercial pages were doing this. A child layout's metadata overrides
   * the parent's, which is the only fix that keeps the parent canonical
   * (needed so /generators does not depend on the root layout reading
   * headers(), which forces the whole site to render dynamically).
   */
  alternates: { canonical: 'https://www.emersoneims.com/generators/cummins' },
  // 2026-12-06: titles say USED; VOLTKA is the only make sold new. Root layout appends " | EmersonEIMS Kenya" (20 chars) — keep this <= 45.
  title: "Used Cummins Generators Kenya & Parts",
  description:
    "Used Cummins-engined generators in Kenya, inspected and sold unit by unit with a 2-year warranty, plus Cummins servicing, repairs and parts. New sets on Cummins engines: VOLTKA.",
  openGraph: {
    title: "Used Cummins Generators in Kenya — Inspected, 2-Year Warranty",
    description:
      "Used Cummins sets sold unit by unit, Cummins parts and servicing, and new VOLTKA sets on the same engine.",
    type: "website",
    locale: "en_KE",
  },
};

export default function CumminsGeneratorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
