import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier text told every reader that "Kenya Power charges
// based on peak demand" with a "15-minute" window. Demand charges (KES per kVA of maximum demand) apply to
// commercial and industrial (CI) tariffs; domestic and small-commercial bills are energy-only (2018 and 2023
// Schedules of Tariffs; see lib/solar-genius/kplc-tariff-2023.json). Removed unsourced figures: "25% lower bill",
// "40% more", capacitor banks "10-20%, KES 150-400K, 12-18 months", "old motors use 30-40% more", "LED 75% less",
// "HVAC 30% less", and an invented KES 250K -> 185K example. The rewrite works the kVA arithmetic instead.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/electrical-load-management' },
  title: 'Electrical Load Management: Lower Your Bills',
  description: 'Reduce electricity bills. Load scheduling, demand factor and peak shaving, with the saving worked out from your own bills.',
};

export default function ElectricalLoadManagementBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-yellow-400 hover:text-yellow-300 text-sm inline-block mb-4">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Electrical Load Management: Lower Your Bills</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            How you can cut your electricity bill depends first on how you are billed. This guide explains the two kinds of
            KPLC bill, what each one rewards, and how to work out the saving from your own figures.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">First, Read Your Bill</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>
              <strong>Domestic and small commercial:</strong> you pay per kWh (energy) plus pass-through charges and taxes.
              There is no demand charge, so only using fewer kWh lowers the bill; when you use them does not matter.
            </li>
            <li>
              <strong>Commercial and industrial (CI) tariffs:</strong> larger supplies (for example CI1, at 415 V above a set
              monthly consumption) also pay a <strong>demand charge per kVA</strong> of the month&apos;s maximum demand. Here,
              lowering the peak kVA lowers the bill even if the kWh stay the same.
            </li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Cutting Peak kVA (CI Customers)</h2>

          <p>
            Maximum demand is measured in kVA, and kVA = kW ÷ power factor. Two levers reduce it: a lower simultaneous kW
            peak, and a higher power factor.
          </p>

          <div className="bg-slate-800/50 border border-yellow-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <p className="font-bold text-yellow-400 mb-2">Worked example (inputs are examples)</p>
            <div className="flex justify-between"><span>Peak 80 kW at power factor 0.80</span><span>80 ÷ 0.80 = 100 kVA</span></div>
            <div className="flex justify-between"><span>Power factor corrected to 0.95</span><span>80 ÷ 0.95 = 84.2 kVA</span></div>
            <div className="flex justify-between"><span>Loads staggered to a 55 kW peak, PF 0.95</span><span>55 ÷ 0.95 = 57.9 kVA</span></div>
            <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Reduction in billed demand</span><span>42.1 kVA</span></div>
            <p className="mt-2 text-gray-400">
              Multiply the kVA reduction by the demand rate on your bill (plus VAT) to get the monthly saving. Average kWh
              barely change, so the energy part of the bill stays about the same.
            </p>
          </div>

          <h3 className="text-xl font-bold text-yellow-400 mt-6 mb-3">1. Stagger Large Loads</h3>
          <p>
            Do not start large motors, compressors, kilns, welding sets and air conditioning together. Interlocks, timers or a
            load controller can hold back non-urgent loads while the peak ones run.
          </p>

          <h3 className="text-xl font-bold text-yellow-400 mt-6 mb-3">2. Correct the Power Factor</h3>
          <p>
            Induction motors and fluorescent ballasts draw reactive power, lowering the power factor. A capacitor bank sized
            from a power-quality measurement brings it up; on sites with drives or other harmonic sources, use a detuned
            (reactor-protected) bank to avoid resonance. The required kvar is P × (tan φ1 − tan φ2): for 80 kW from 0.80 to
            0.95, 80 × (0.750 − 0.329) = 33.7 kvar.
          </p>

          <h3 className="text-xl font-bold text-yellow-400 mt-6 mb-3">3. Shave the Peak with Storage or a Generator</h3>
          <p>
            A battery system or a generator can carry part of the load during the peak. It pays only if the demand saving is
            larger than the cost of the storage or fuel, so model it with your demand rate first.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Cutting kWh (Every Customer)</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Lighting:</strong> an incandescent lamp gives about 15 lumens per watt and a good LED 100 or more, so the same light takes about 85% less power (1 − 15 ÷ 100).</li>
            <li><strong>Motors:</strong> on long-running motors, compare the nameplate efficiency of a replacement; see our <Link href="/blog/motor-rewinding-repair-vs-replace" className="text-yellow-400 underline">rewind-or-replace guide</Link> for the calculation.</li>
            <li><strong>Pumps and fans:</strong> a variable-speed drive saves most where flow can be reduced and the system is mostly friction rather than static lift.</li>
            <li><strong>Air conditioning:</strong> set points, shading, door discipline and inverter-type units on long duty.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Measure First</h2>

          <ol className="list-decimal list-inside space-y-2 mt-3 ml-2">
            <li>Take 12 months of bills and note the tariff, kWh, maximum kVA and power factor (CI bills show them).</li>
            <li>Log the load for at least a week with a power-quality analyser to see which equipment makes the peak.</li>
            <li>Price each measure and work out its saving with the formulas above; do the quickest payback first.</li>
          </ol>

          <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-6 mt-8">
            <p className="text-yellow-300 mb-4">
              <strong>Find out what you could save.</strong> We analyse your load profile and bills, then recommend specific
              steps with the saving calculated for each.
            </p>
            <Link href="/contact?type=energy-audit" className="inline-block px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg transition-all">
              Get Energy Audit
            </Link>
          </div>
        </div>
        <PageVisuals topic="loadmgmt" />
        <ArticleServiceLinks keys={['electrical-installation', 'generator-sizing']} />
    </article>
    </div>
  );
}
