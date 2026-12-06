import { Metadata } from 'next';

/*
 * This route renders a client component, which cannot export metadata. Without
 * this layout the page inherited the site-wide default from app/layout.tsx and
 * published the homepage's title and description as its own.
 */
/*
 * Site truth audit 2026-12-06: NOINDEX, like /marketplace. The terms below (30 days, 15% restocking fee,
 * refunds to M-Pesa within 5-7 business days) have not been confirmed by the owner, and online payment is not
 * live. Restore indexing once the owner approves the written returns terms.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.emersoneims.com/marketplace/returns' },
  title: 'Returns and Refunds',
  description:
    'How to return a spare part bought from EmersonEIMS: the return window, condition requirements, refund method and who pays return carriage.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
