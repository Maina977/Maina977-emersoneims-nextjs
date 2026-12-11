import * as React from 'react';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { HubShell } from '@/components/hub/HubShell';
import QuoteAuditClient from '@/components/hub/QuoteAuditClient';

export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub/quote-audit' },
  /*
   * Dropped the ' — Solar & UPS Intelligence Hub' suffix. It spent ~30
   * characters of every search result repeating branding nobody types —
   * /hub ranked at position 34.7 for exactly that phrase. The root
   * template supplies ' | EmersonEIMS Kenya' instead, which at least
   * names the company. Visible Hub branding on the page is untouched.
   */
  title: 'Quotation Audit',
  description:
    'Paste or enter a supplier quotation and check it line by line: generator, cable and breaker ratings, battery and inverter voltages, missing items and vague wording.',
};

export default function QuoteAuditPage() {
  return (
    <HubShell
      active="/hub/quote-audit"
      title="Quotation Audit"
      caption="Enter the quote you were given and check every line against engineering rules: ratings, cable and breaker sizes, voltages, missing items and wording."
    >
      <QuoteAuditClient />
      <HubMethodNotes tool="quote-audit" />
    </HubShell>
  );
}
