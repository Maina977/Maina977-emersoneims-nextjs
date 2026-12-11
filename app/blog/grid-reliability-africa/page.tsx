import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';
import { seoTitle } from '@/lib/seo/pageTitle';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier text cited a "World Bank 2024 Infrastructure
// Report" (no such report found) for "65-75% grid reliability" and "6-9 hours of outages a week", listed ICASA (South
// Africa's telecom regulator) as a source for Kenya, gave invented downtime costs by sector (mining KES 0.5-2M/h,
// telecom KES 50-100K/h, manufacturing KES 100-500K/h), "payback within 6-18 months", "50-70% fuel cost reduction",
// a "free facility assessment" (site visits carry a fee) and three "Coming Soon" related articles linking to "#".
// The rewrite uses the World Bank Enterprise Survey for Kenya (2018), quoting the unweighted sample counts the
// survey codebook publishes, and gives the method for the reader's own downtime cost.

export const metadata: Metadata = {
  title: seoTitle('Grid Reliability Across Africa: Hidden Cost of Downtime'),
  description: 'What the World Bank Enterprise Survey says about power outages for Kenyan firms, how to put a number on your own downtime cost, and how to choose backup power from it.',
  alternates: {
    canonical: 'https://www.emersoneims.com/blog/grid-reliability-africa',
  },
};

export default function GridReliabilityPost() {
  return (
    <article className="min-h-screen bg-black text-white">
      <header className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog" className="text-cyan-400 hover:text-cyan-300 mb-4 inline-block">← Back to Blog</Link>
          <h1 className="text-5xl font-bold mb-4">
            Grid Reliability Across Africa: The Hidden Cost of Downtime
          </h1>
          <div className="flex gap-3 text-sm text-gray-400">
            <span>Updated December 6, 2026</span>
            <span>•</span>
            <span>6 min read</span>
            <span>•</span>
            <span>Infrastructure</span>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-12 prose prose-invert space-y-6 text-gray-300">
        <h2 className="text-3xl font-bold text-white">What the Data Says for Kenya</h2>

        <p>
          The World Bank&apos;s Enterprise Survey of Kenya (2018) interviewed 1,001 firms. In the survey&apos;s published
          codebook, 885 of them said they had power outages in the previous year, and 248 (24.8%) described electricity
          as a major or very severe obstacle to their operations. These are counts from the sample, not weighted national
          estimates, but they show how common outages are for businesses.
        </p>

        <p>
          Outages vary greatly by location, feeder and season, so the best data for your decision is your own: a log of
          every outage, its time and how long it lasted, kept for a few months.
        </p>

        <h2 className="text-3xl font-bold text-white">Putting a Number on Your Downtime</h2>

        <div className="bg-slate-800/50 border border-cyan-500/20 rounded-lg p-6 my-6 text-sm">
          <p className="font-mono text-cyan-300 mb-3">Yearly outage cost = outage hours per year × cost per hour of downtime</p>
          <p>
            Cost per hour of downtime includes lost output or sales, wages paid while idle, spoiled stock or product, restart
            time, and penalties under service agreements. Add the cost of equipment damaged by sudden loss of power or by
            voltage problems when supply returns.
          </p>
          <p className="mt-3">
            Example (inputs are examples): 10 outage hours a month × 12 = 120 hours a year; at KES 20,000 per hour that is
            KES 2.4M a year at risk.
          </p>
        </div>

        <h2 className="text-3xl font-bold text-white">Choosing Backup Power From the Numbers</h2>

        <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
          <li><strong>Short, frequent interruptions and sensitive electronics:</strong> a UPS for the critical loads.</li>
          <li><strong>Outages of hours:</strong> a generator with an automatic transfer switch, with a UPS for loads that cannot tolerate the few seconds of changeover.</li>
          <li><strong>Long generator hours and daytime loads:</strong> consider solar with batteries to cut generator running hours.</li>
          <li><strong>Voltage problems when power returns:</strong> surge protection and over/under-voltage relays.</li>
        </ul>

        <p className="mt-3">
          Compare the yearly cost of the solution (capital spread over its life, fuel, maintenance) with the yearly outage
          cost it removes. Our guides on <Link href="/blog/ups-vs-generator-which-is-right" className="text-cyan-400 underline">UPS and generators</Link>,{' '}
          <Link href="/blog/maintenance-contracts-roi" className="text-cyan-400 underline">maintenance contracts</Link> and{' '}
          <Link href="/blog/solar-generator-hybrid-integration" className="text-cyan-400 underline">hybrid systems</Link> show
          the calculations.
        </p>

        <hr className="border-slate-700 my-12" />

        <p className="text-sm text-gray-400">
          <strong>Source:</strong> World Bank, Enterprise Survey Kenya 2018, survey codebook (variables on outages in the last
          fiscal year and electricity as an obstacle), World Bank Microdata Library.
        </p>
      </div>

      <section className="py-16 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold mb-6">Your Facility&apos;s Power Reliability</h2>
          <p className="text-gray-300 mb-6">
            We measure your loads and review your outage log, then propose and quote the backup that fits. The cost of the
            site visit is confirmed before we come.
          </p>
          <Link
            href="/contact?type=power-assessment"
            className="inline-block px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-lg hover:shadow-lg hover:shadow-cyan-500/30 transition-all"
          >
            Request an Assessment
          </Link>
        </div>
      </section>
      <PageVisuals topic="backup" />
      <ArticleServiceLinks keys={['generators', 'ups-systems', 'solar-installation']} />
    </article>
  );
}
