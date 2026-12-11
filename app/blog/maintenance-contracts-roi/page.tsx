import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier "Real Numbers" were invented and inconsistent (a
// 3-year table of KES 1.2M vs KES 1.08M, then "KES 600K/year" for the same contract; downtime losses of KES 50K-2M
// by sector; "break even within 18-24 months"; monthly service at "KES 30-50K"). It also listed "spark plug
// inspection" for a diesel generator (diesels have no spark plugs) and called a starter motor a KES 500K "major
// failure". The rewrite gives the method, a worked example whose inputs are labelled as the reader's own, and the
// NFPA 110 exercise schedule as the published reference.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/maintenance-contracts-roi' },
  title: 'Generator Maintenance Contracts: Real ROI Analysis',
  description: 'How to work out whether a generator maintenance contract pays: expected cost of failure, downtime cost, what a proper service covers, and the NFPA 110 exercise schedule.',
};

export default function MaintenanceContractsROIBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-green-400 hover:text-green-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Generator Maintenance Contracts: Real ROI Analysis</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 7 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            A standby generator is only worth having if it starts and carries the load when the mains fails. Whether a
            maintenance contract pays depends on what a failure would cost you, so this article shows how to work it out
            with your own figures instead of quoting generic savings.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">The Method: Expected Cost of Failure</h2>

          <p>
            Compare the yearly cost of the contract with the yearly cost you expect without it:
          </p>

          <div className="bg-slate-800/50 border border-green-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-mono text-green-300 mb-3">
              Expected yearly cost without a contract = failures per year × (repair cost + downtime hours × cost per hour)
            </p>
            <p>
              A contract pays if it costs less than the reduction it brings in that figure, plus the ad-hoc servicing you would
              have paid for anyway. The two inputs that decide it are your <strong>cost per hour of downtime</strong> and how
              many failures-on-demand regular servicing prevents for your set.
            </p>
          </div>

          <div className="bg-slate-800/50 border border-green-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-bold text-green-400 mb-3">Worked example (replace every input with your own)</p>
            <div className="space-y-1">
              <div className="flex justify-between"><span>Your downtime cost (input)</span><span>KES 40,000 per hour</span></div>
              <div className="flex justify-between"><span>Outage length when the set fails (input)</span><span>6 hours</span></div>
              <div className="flex justify-between"><span>Call-out and repair per failure (input)</span><span>KES 60,000</span></div>
              <div className="flex justify-between"><span>Cost of one failure: 60,000 + 6 × 40,000</span><span>KES 300,000</span></div>
              <div className="flex justify-between"><span>Failures avoided per year (input)</span><span>1</span></div>
              <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Value of the contract per year</span><span>KES 300,000</span></div>
            </div>
            <p className="mt-3">
              If the contract (less the servicing you would buy anyway) costs less than this, it pays. With a downtime cost
              of KES 4,000 an hour instead, one avoided failure is worth KES 84,000, and the answer may change. The inputs are
              illustrations, not our prices; your contract price is quoted for your set and site.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Why Standby Sets Fail When Needed</h2>

          <p>
            Most standby failures are not dramatic engine breakdowns. They are a flat or sulphated starting battery, fuel
            contaminated with water or microbial growth, a clogged fuel filter, low coolant, a controller left in the wrong
            mode, or an automatic transfer switch that has not been tested. Each is cheap to find on a routine visit and
            expensive to find during an outage.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">A Published Reference Schedule</h2>

          <p>
            NFPA 110 (Standard for Emergency and Standby Power Systems), widely used for hospitals and other critical
            sites, requires a weekly inspection and a monthly exercise of diesel sets under load for at least 30 minutes, at
            no less than 30% of the nameplate kW rating or at a load that reaches the manufacturer&apos;s recommended exhaust
            temperature. Sets that run unloaded for long periods suffer wet-stacking. Service intervals for oil, filters and
            coolant come from the engine maker&apos;s manual and depend on hours run.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What a Proper Service Covers</h2>

          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Oil, oil filter, fuel filters and air filter at the maker&apos;s intervals</li>
            <li>Fuel: drain water from the separator, check tank condition, sample if stored long</li>
            <li>Starting batteries: voltage, electrolyte or condition test, terminals, charger output</li>
            <li>Cooling: coolant level and strength, hoses, belts, radiator cleanliness</li>
            <li>Controller: alarms, settings and the event log</li>
            <li>Transfer switch: a real changeover test, and back</li>
            <li>A run under load with voltage, frequency and temperatures recorded</li>
            <li>A written report with readings and anything needing attention, priced before work is done</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">When a Contract Clearly Makes Sense</h2>

          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Downtime is costly or unsafe: hospitals, data rooms, cold chains, continuous production</li>
            <li>The set runs rarely, so faults stay hidden until an outage</li>
            <li>Nobody on site is trained to do the weekly checks</li>
          </ul>

          <p className="mt-3">
            Where outages are rare and the downtime cost is low, scheduled servicing on call may be enough. Run the numbers
            above either way.
          </p>

          <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-6 mt-8">
            <p className="text-green-300 mb-4">
              <strong>Want a maintenance plan for your generator?</strong> We quote the scope and price in writing for your set
              and site; repairs and services carry a 6-month warranty.
            </p>
            <Link href="/contact?type=maintenance" className="inline-block px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all">
              Ask About a Maintenance Contract
            </Link>
          </div>
        </div>
        <PageVisuals topic="maintenance" />
        <ArticleServiceLinks keys={['generator-maintenance', 'generator-repairs']} />
    </article>
    </div>
  );
}
