import Link from 'next/link';
import { Metadata } from 'next';
import { getPublishedCaseStudies } from '@/data/caseStudies';

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/customer-success' },
  title: 'Customer Success Stories: Published Projects',
  description: 'Published EmersonEIMS projects, each named with the client’s permission and backed by a test report or monitoring record: generators, solar hybrids and cold-chain power in Kenya.',
};

export default function CustomerSuccessPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-5xl font-bold mb-6">Customer Success Stories</h1>
          <p className="text-xl text-gray-300">
            Projects we have completed and published with the client’s permission, each backed by a test report or monitoring record.
          </p>
        </div>
      </section>

      {/* Site truth audit 2026-12-06: these cards were hand-written and contradicted the verified records
          (e.g. Bigot Flowers "300kVA CAT + 100kVA, Naivasha, 99.9% uptime" against the record: 30 kVA
          Caterpillar, Nairobi) and included Sanergy, which is in neither confirmedClients nor caseStudies.
          They now render only from the published, evidenced records in data/caseStudies.ts. */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-12">Published Projects</h2>
          <div className="space-y-8">
            {getPublishedCaseStudies().map((cs) => (
              <div key={cs.id} className="p-8 bg-gradient-to-br from-slate-800/40 to-slate-900/50 border border-emerald-500/20 rounded-lg">
                <h3 className="text-2xl font-bold text-emerald-400 mb-1">{cs.title}</h3>
                <p className="text-sm text-gray-400 mb-4">{cs.location}{cs.completedAt ? ` · completed ${cs.completedAt}` : ''}</p>
                <p className="text-gray-300 mb-4">{cs.solution}</p>
                <div className="flex flex-wrap gap-8 text-sm">
                  {cs.results.slice(0, 3).map((r) => (
                    <div key={r.metric}>
                      <p className="text-emerald-400 font-bold">{r.after}</p>
                      <p className="text-gray-400">{r.metric}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 text-gray-400">
            Full records, with the evidence for each, are on the <Link href="/case-studies" className="text-emerald-400 underline">case studies page</Link>.
          </p>
        </div>
      </section>

      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-12">By the Numbers</h2>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">47</h3>
              <p className="text-gray-300 mb-4"><strong>Counties Served</strong></p>
              <p className="text-gray-400 text-sm">Eight mobile workshops and partner workshops reach every county; response is under 4 hours in the Nairobi metro and under 12 hours elsewhere.</p>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">15</h3>
              <p className="text-gray-300 mb-4"><strong>Services Integrated</strong></p>
              <p className="text-gray-400 text-sm">All backup power solutions under one roof means customers get comprehensive solutions, not fragmented services from multiple vendors.</p>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">500+</h3>
              <p className="text-gray-300 mb-4"><strong>Completed Projects</strong></p>
              <p className="text-gray-400 text-sm">Generator, solar, UPS and electrical projects completed since 2011.</p>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">&lt;4h</h3>
              <p className="text-gray-300 mb-4"><strong>Emergency Response, Nairobi Metro</strong></p>
              <p className="text-gray-400 text-sm">Other counties by mobile workshop; the time depends on distance and is confirmed when you call.</p>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">24/7</h3>
              <p className="text-gray-300 mb-4"><strong>Emergency Line</strong></p>
              <p className="text-gray-400 text-sm">A 24-hour command centre answers on 0768 860 665.</p>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
              <h3 className="text-5xl font-bold text-emerald-400 mb-3">2 yrs</h3>
              <p className="text-gray-300 mb-4"><strong>Warranty on Every Generator Sold</strong></p>
              <p className="text-gray-400 text-sm">New and used, with a free first service on new generators.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-12">Why Customers Choose EmersonEIMS</h2>

          <div className="space-y-6">
            {[
              { title: 'Emergency Response', desc: '24/7 emergency line; under 4 hours in the Nairobi metro and under 12 hours in other counties.' },
              { title: 'One Contractor', desc: 'Generators, solar, UPS, electrical and pumps from one company, so one team answers for the whole system.' },
              { title: 'Price Agreed First', desc: 'We confirm the cost and the timeline with you in writing before any work starts.' },
              { title: 'Written Warranties', desc: '2 years on every generator sold; 6 months on rewinding, repairs and servicing; terms in writing.' },
              { title: 'Long-Term Service', desc: 'Maintenance contracts keep a full service history for each machine, for audits and warranty claims.' },
              { title: 'Published Evidence', desc: 'Every project on this page is published with the client’s permission and a test or monitoring record.' },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700 rounded-lg flex gap-4">
                <div className="text-3xl flex-shrink-0">{idx + 1}</div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Join Our Growing List of Satisfied Customers</h2>
          <p className="text-lg text-gray-300 mb-10">
            From hospitals saving lives to manufacturers eliminating downtime to communities gaining reliable power. See how EmersonEIMS delivers real results across all 15 services and 47 counties.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center flex-wrap">
            <Link href="/case-studies" className="inline-block px-8 py-4 bg-gradient-to-r from-emerald-500 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
              Read All Case Studies
            </Link>
            <Link href="/contact?type=customer-story" className="inline-block px-8 py-4 border-2 border-emerald-500 text-emerald-400 font-bold rounded-lg hover:bg-emerald-500/10 transition-all">
              Share Your Story
            </Link>
            <Link href="/competitive-positioning" className="inline-block px-8 py-4 border-2 border-cyan-500 text-cyan-400 font-bold rounded-lg hover:bg-cyan-500/10 transition-all">
              Why We Lead
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
