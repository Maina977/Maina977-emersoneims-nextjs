/*
 * Used volvo-penta generator page, server-rendered (2026-12-06). The previous client page made claims that were
 * neither sourced nor true for this business (new sales of this make, unsourced specifications); it is in
 * git history before this commit. Content: lib/generators/usedBrandPages.ts.
 */
import UsedBrandPage from '@/components/generators/sales/UsedBrandPage';
import { USED_BRAND_PAGES } from '@/lib/generators/usedBrandPages';

export default function Page() {
  return <UsedBrandPage data={USED_BRAND_PAGES['volvo-penta']} />;
}
