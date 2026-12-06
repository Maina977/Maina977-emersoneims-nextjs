import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Manufacturing Power Solutions',
  description: 'Reliable industrial power for factories and manufacturing plants across Kenya. Generator sizing, load analysis, preventive maintenance, emergency backup.',
  /*
   * CONSOLIDATED 2026-09-21. This page is one of THREE covering the same
   * subject, all indexable, all self-canonical, two of them carrying the
   * identical <title>. Google picks a winner arbitrarily in that situation,
   * which is the "Duplicate without user-selected canonical" pattern.
   *
   * /industries/manufacturing-industries
   * is now the declared canonical for the set. It is the longest of the three at 1,363 words.
   *
   * The page still serves in full; only the ranking signal is pooled. To undo
   * this, restore the self-referential canonical and decide which page should
   * carry the topic instead.
   */
  alternates: {
    canonical: 'https://www.emersoneims.com/industries/manufacturing-industries',
  },
};

export default function ManufacturingIndustriesPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Manufacturing Power</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
              Zero Downtime Production
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Factories depend on uninterrupted power. We design systems that don't just backup — they optimize your energy efficiency,
            reduce costs by 40-60%, and keep production running 24/7/365.
          </p>
        </div>
      </section>

      {/* Core Challenge */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">The Manufacturing Power Challenge</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-red-900/20 border border-red-500/30 rounded-lg">
              <h3 className="text-2xl font-bold text-red-400 mb-4">❌ The Problem</h3>
              <ul className="space-y-3">
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Grid power is unreliable (20+ outages/month typical)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Each 1-hour outage = KES 100K-500K production loss
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Oversized generators waste fuel (50-70% inefficient)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Generic "backup" doesn't optimize energy costs
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Reactive maintenance = surprise failures + downtime
                </li>
              </ul>
            </div>

            <div className="p-8 bg-green-900/20 border border-green-500/30 rounded-lg">
              <h3 className="text-2xl font-bold text-green-400 mb-4">✓ The EmersonEIMS Solution</h3>
              <ul className="space-y-3">
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Right-sized generators (AI load analysis prevents overspending)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Smart load management (fuel saving modelled for your plant)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Solar + battery hybrid (reduce grid dependency)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Predictive maintenance (catch issues before failure)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> 99.5% uptime guarantee, written into the service contract
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Solutions by Factory Type */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Power Solutions by Production Type</h2>

          <div className="space-y-6">
            {[
              {
                name: 'Light Manufacturing (Textiles, Electronics Assembly)',
                power: '50-150 kVA',
                features: '2-phase generator + ATS + preventive maintenance SLA',
                cost: 'KES 400K - 1.2M',
                savings: 'Saving modelled for your site before you commit',
                timeline: '1-2 weeks',
              },
              {
                name: 'Heavy Manufacturing (Steel, Metalworking)',
                power: '200-500 kVA',
                features: '3-phase industrial generator + load sharing + harmonic filtering',
                cost: 'KES 2M - 6M',
                savings: 'Saving modelled for your site before you commit',
                timeline: '3-4 weeks',
              },
              {
                name: 'Process Industries (Beverage, Chemicals, Pharmaceuticals)',
                power: '300-1000 kVA',
                features: 'Redundant generators + UPS for sensitive processes + real-time monitoring',
                cost: 'KES 4M - 12M',
                savings: 'Saving modelled for your site before you commit',
                timeline: '4-6 weeks',
              },
              {
                name: 'Food & Beverage Production',
                power: '150-400 kVA',
                features: 'Temperature-controlled refrigeration UPS + backup power + cold-chain monitoring',
                cost: 'KES 1.5M - 4M',
                savings: 'Equipment preservation = KES 500K-2M per incident prevented',
                timeline: '2-3 weeks',
              },
            ].map((type, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-yellow-500/20 rounded-lg">
                <div className="grid md:grid-cols-3 gap-6">
                  <div>
                    <h3 className="text-xl font-bold text-yellow-400 mb-4">{type.name}</h3>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-gray-400">Power Range</p>
                        <p className="font-bold text-white">{type.power}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Features</p>
                        <p className="text-sm text-gray-300">{type.features}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-400">Typical Investment</p>
                      <p className="text-lg font-bold text-yellow-400">{type.cost}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Implementation</p>
                      <p className="text-sm text-gray-300">{type.timeline}</p>
                    </div>
                  </div>

                  <div className="bg-green-900/20 border border-green-500/30 rounded p-4">
                    <p className="text-xs text-green-400 font-bold mb-2">TYPICAL SAVINGS</p>
                    <p className="text-lg font-bold text-green-300">{type.savings}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Site truth audit 2026-12-06: this section showed unnamed "case studies" with uptime, savings and
          outcome figures (added 2026-07-24) that are not in data/caseStudies.ts and have no evidence behind
          them. Removed; the verified, client-named projects are on /case-studies. */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Verified projects</h2>
          <p className="text-gray-300">
            Our published project records name the client and show what was installed. Read them on the{' '}
            <Link href="/case-studies" className="text-amber-400 underline">case studies page</Link>.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Keep Your Factory Running</h2>
          <p className="text-lg text-gray-300 mb-10">
            Every hour of downtime is money lost. Schedule a free load analysis to see how much you could save with optimized power infrastructure.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact?type=manufacturing"
              className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-600 text-black font-bold rounded-lg hover:scale-105 transition-all"
            >
              Get Factory Power Assessment
            </Link>
            <a
              href="tel:+254768860665"
              className="px-8 py-4 border-2 border-yellow-500 text-yellow-400 font-bold rounded-lg hover:bg-yellow-500/10 transition-all"
            >
              Call: +254 768 860 665
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
