import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. Removed: invented price bands (rewind KES 200-400K, new
// KES 500K-1.5M), "rewinding is 50% the cost", "reliability after 90-95%", "saves 10-15% energy", fixed timelines
// ("3-7 days"; owner: turnaround is confirmed before work starts, never a fixed number of days) and a "long-term
// cost" table whose energy figure was about five times too low (15 kW for 6,000 h is about 100,000 kWh of input,
// not KES 450K a year). Corrected: "bearings seized -> don't rewind" (bearings are replaced as part of a rewind).
// The worked example below uses the site's sourced KPLC SC3 rate (KES 29.73/kWh, see the solar ROI article).

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/motor-rewinding-repair-vs-replace' },
  title: 'Motor Rewinding: When to Repair vs Replace',
  description: 'Rewind or replace a failed electric motor? The checks that decide it, how rewinding affects efficiency, and a worked energy-cost comparison you can repeat with your own nameplates.',
};

export default function MotorRewindingBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-indigo-400 hover:text-indigo-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">Motor Rewinding: When to Repair vs Replace</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            When a motor burns out, the choice is to rewind it or replace it. The answer depends on what failed, the condition
            of the core and mechanical parts, how long a replacement takes to arrive, and how many hours a year the motor runs.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What a Proper Rewind Involves</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>Record the original winding data (turns, wire size, connection, pitch) before stripping.</li>
            <li>Strip the old winding without overheating the core: excessive burn-off temperature damages the lamination insulation and raises core losses.</li>
            <li>Test the core (core-loss test) and inspect the shaft, bearing housings and rotor.</li>
            <li>Rewind to the original data with copper of the same or larger section, then varnish and cure.</li>
            <li>Replace the bearings, then test: insulation resistance, winding resistance balance, surge test where available, and a no-load run with current and vibration recorded.</li>
          </ul>

          <p className="mt-3">
            Research by EASA and AEMT on rewound motors found that a rewind done to good practice keeps the motor&apos;s
            original efficiency, while poor practice, especially overheating the core during stripping, lowers it. Ask how
            the old winding is removed and for the test results.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Rewind When</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>The failure is in the winding and the core tests sound</li>
            <li>The motor is large or special (flange, shaft, frame or voltage not stocked locally), so a replacement would take long to arrive</li>
            <li>The motor runs few hours a year, so an efficiency gain would save little</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Replace When</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>The core is damaged (hot spots, fused laminations) or the frame, shaft or rotor is damaged beyond economic repair</li>
            <li>A standard replacement is readily available and costs little more than the rewind</li>
            <li>The motor runs long hours and a higher-efficiency motor pays back (see the worked example)</li>
            <li>It has failed repeatedly; find the cause first (overload, single-phasing, voltage imbalance, contamination, poor cooling), or the new motor will fail too</li>
          </ul>

          <p className="mt-3">
            Seized or noisy bearings alone are not a reason to replace: bearings are changed as part of any rewind or
            overhaul. A bent shaft or worn bearing housings may be repairable; it depends on the cost against a new motor.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Worked Example: Is a More Efficient Motor Worth It?</h2>

          <div className="bg-slate-800/50 border border-indigo-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <p className="font-bold text-indigo-400 mb-2">15 kW motor at full load, 6,000 hours a year (inputs are examples)</p>
            <div className="flex justify-between"><span>Input power at 90.0% efficiency: 15 ÷ 0.900</span><span>16.667 kW</span></div>
            <div className="flex justify-between"><span>Input power at 91.5% efficiency: 15 ÷ 0.915</span><span>16.393 kW</span></div>
            <div className="flex justify-between"><span>Difference × 6,000 h</span><span>0.273 kW × 6,000 = 1,640 kWh/year</span></div>
            <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Value at KES 29.73/kWh</span><span>about KES 48,700/year</span></div>
            <p className="mt-2 text-gray-400">
              For scale, the same motor draws about 100,000 kWh a year (16.667 kW × 6,000 h), roughly KES 2.97M of
              electricity, so the purchase price of the motor is small beside its running cost. Take both efficiencies from
              the nameplates or data sheets (IEC 60034-30-1 efficiency classes), and use your own tariff and hours. A motor
              that runs 500 hours a year would save only about KES 4,100 a year on the same figures.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Downtime Decides Many Cases</h2>

          <p>
            If the motor stops production, the time to get it running again can outweigh everything else. Keep a record of
            each critical motor&apos;s frame, rating, mounting and shaft so you know whether a replacement is available
            locally, and consider holding a spare for motors you cannot do without.
          </p>

          <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-6 mt-8">
            <p className="text-indigo-300 mb-4">
              <strong>Need help deciding?</strong> We test the motor and give you the repair cost and turnaround before any
              work starts; rewinding carries a 6-month warranty.
            </p>
            <Link href="/contact?type=motor-assessment" className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all">
              Get Motor Assessment
            </Link>
          </div>
        </div>
        <PageVisuals topic="motors" />
        <ArticleServiceLinks keys={['motor-rewinding']} />
    </article>
    </div>
  );
}
