export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/terms' },
  title: 'Terms of Service',
  description: 'Terms of service for Emerson EiMS digital services.',
};

export default function TermsPage() {
  return (
    <div className="eims-section min-h-screen">
      <div className="eims-shell py-24">
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">Terms of Service</h1>
        <p className="mt-6 text-white/70">
          By using this website, you agree to use it lawfully and not attempt to disrupt, scrape, or misuse our services.
        </p>

        <div className="mt-12 space-y-8 text-white/75">
          <section>
            <h2 className="text-xl font-semibold text-white">Information accuracy</h2>
            <p className="mt-3">
              Site content is provided for general information and may change. Final engineering specifications and pricing
              are confirmed via a formal quotation and site assessment.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Intellectual property</h2>
            <p className="mt-3">
              Unless stated otherwise, content and branding belong to Emerson EiMS and may not be reused without permission.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Limitation of liability</h2>
            <p className="mt-3">
              We are not liable for indirect losses arising from use of the site. Project outcomes depend on site
              conditions, maintenance, and operational factors.
            </p>
          </section>

          {/* Page-depth batch 4 (2026-12-11): owner-confirmed policies only (warranty 2026-11-06, repair cost and
              turnaround 2026-12-06); no new legal terms were added. */}
          <section>
            <h2 className="text-xl font-semibold text-white">Quotations, repairs and turnaround</h2>
            <p className="mt-3">
              Prices on this website are indicative unless a written quotation says otherwise. For every repair, the cost and
              the turnaround are confirmed with you before work starts; nothing is charged for work you have not agreed.
              Supply and installation are priced on a written quotation for the specific site.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Warranty</h2>
            <p className="mt-3">
              Every generator we sell, new or used, carries a 2-year warranty. Motor rewinding and all other repairs and
              services carry a 6-month warranty. The conditions are on the{' '}
              <a className="text-white underline underline-offset-4" href="/warranty">warranty page</a>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Online tools and calculators</h2>
            <p className="mt-3">
              The calculators and engineering tools on this website give guidance from the figures you enter. Their results
              are not a design certificate or an approval: designs that need sign-off are checked and signed by a qualified,
              licensed person, and government and utility processes are followed where they apply.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Your data</h2>
            <p className="mt-3">
              How we handle enquiries, cookies and analytics is set out in our{' '}
              <a className="text-white underline underline-offset-4" href="/privacy">privacy policy</a>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white">Contact</h2>
            <p className="mt-3">
              Questions about these terms: {' '}
              <a className="text-white underline underline-offset-4" href="mailto:info@emersoneims.com">
                info@emersoneims.com
              </a>
              .
            </p>
          </section>
        </div>
        </div>
      </div>
    </div>
  );
}
