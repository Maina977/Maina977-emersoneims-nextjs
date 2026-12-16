import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import { seoTitle } from '@/lib/seo/pageTitle';

// Site truth audit 2026-12-06 (batch 10): rewritten. Removed: invented equipment and fuel costs and the 5-year
// "KES 7.5M vs 5.2M" comparison, battery prices per kWh, system-type price bands, "zero downtime", "Cost: Zero",
// bill thresholds (KES 10K/20-50K/50K+). Corrected: "South-facing preferred" (wrong near the equator: tilt matters
// more than orientation), "Lithium-Ion (Best) vs Lithium Phosphate (Better)" (LiFePO4 is a lithium-ion chemistry),
// "6-10 AM strong solar" (morning output is low), "10 kW = 60-80 sqm" (worked from module efficiency below).

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/solar-generator-hybrid-integration' },
  title: seoTitle('Solar + Generator Hybrid Integration: Best of Both Worlds'),
  description: 'How solar, batteries and a generator work together, how the daily power flow runs near the equator, battery chemistry choices, roof area and how to judge whether a hybrid pays for your site.',
};

export default function SolarGeneratorBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-emerald-400 hover:text-emerald-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Solar + Generator Hybrid Integration: Best of Both Worlds</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 9 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Solar produces only in daylight; a generator costs fuel for every hour it runs. A hybrid system lets solar carry
            the daytime load, a battery cover part of the evening, and the generator start only when both fall short. This
            guide explains how it works and how to judge it for your site.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">How a Hybrid System Works</h2>

          <ol className="list-decimal list-inside space-y-2 mt-3 ml-2">
            <li><strong>Solar array</strong> on the roof or ground produces DC power in daylight.</li>
            <li><strong>Hybrid inverter</strong> supplies the loads, charges the battery and decides when to call the generator.</li>
            <li><strong>Battery bank</strong> stores daytime surplus for the evening.</li>
            <li><strong>Grid connection</strong> (where there is one) supplies or, under a net-metering agreement, receives power.</li>
            <li><strong>Generator</strong> starts automatically when the battery reaches the set level or the load exceeds the inverter.</li>
          </ol>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">A Typical Day in Kenya</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Early morning:</strong> output is low; the battery or grid carries most of the load.</li>
            <li><strong>Mid-morning to mid-afternoon:</strong> peak output; solar supplies the load and charges the battery. Surplus is exported only under a net-metering agreement; otherwise the inverter curtails it.</li>
            <li><strong>Late afternoon:</strong> output falls; the battery starts to supplement.</li>
            <li><strong>Evening and night:</strong> the battery supplies the load until it reaches the set minimum, then the generator (or grid) takes over and can recharge it.</li>
          </ul>

          <p className="mt-3">
            Near the equator the sun rises and sets at about the same times all year, so the daily pattern changes less with
            the seasons than with cloud and rain.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Where the Saving Comes From</h2>

          <p>
            A generator burns a fixed amount of fuel every hour it runs, plus an amount per kWh (see our{' '}
            <Link href="/blog/generator-fuel-efficiency-reduce-costs" className="text-emerald-400 underline">fuel-efficiency guide</Link>).
            A hybrid saves fuel mainly by cutting generator <em>hours</em>: every hour solar or battery carries the load is
            an hour of no-load fuel not burnt, and the hours the set does run are at a higher, more efficient load because it
            is also charging the battery.
          </p>

          <p className="mt-3">
            Whether that pays depends on how many hours the generator runs now, the price of diesel, the size of system needed
            and the replacement cost of batteries over the period. It should be modelled for your load profile; we do this
            in the quotation, and our solar calculators give a first figure.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">System Types</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Solar + battery:</strong> suits sites with mostly daytime load and a good battery budget; an extended cloudy spell can drain the battery.</li>
            <li><strong>Solar + battery + generator:</strong> the generator covers long cloudy spells and heavy night loads; it is the usual choice where supply must not fail.</li>
            <li><strong>Solar + grid (no battery):</strong> lowest capital cost; most grid-tied inverters shut down in a power cut for safety, so it gives no backup.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Battery Chemistry</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Lithium iron phosphate (LiFePO4 / LFP):</strong> a lithium-ion chemistry with good thermal stability and long cycle life; the usual choice for stationary storage. Cycle life and warranty are on the data sheet.</li>
            <li><strong>Other lithium-ion (NMC):</strong> higher energy density, used in vehicles; less common for stationary systems.</li>
            <li><strong>Lead-acid:</strong> lowest purchase cost; shorter cycle life, should not be discharged as deeply, and flooded types need ventilation and topping up.</li>
          </ul>

          <p className="mt-3">
            Compare batteries on cost per kWh delivered over their life (usable kWh × rated cycles), not on purchase price.
            Prices move, so we quote them per project.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Design Considerations</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>
              <strong>Roof area:</strong> a module of about 21% efficiency produces about 210 W per m² at standard test
              conditions, so 10 kW needs about 10,000 / 210 = 48 m² of module area, plus walkways and spacing.
            </li>
            <li>
              <strong>Orientation and tilt:</strong> near the equator the sun is overhead for much of the year, so
              orientation matters little; a tilt of about 10–15° lets rain clean the panels. Avoid shade, which costs more
              than a poor orientation.
            </li>
            <li><strong>Battery room:</strong> cool, ventilated and secure; heat shortens battery life.</li>
            <li><strong>Generator:</strong> sized for the load it must carry plus battery charging, with the inverter set to start it; noise and exhaust kept away from occupied rooms.</li>
            <li><strong>Electrical:</strong> earthing, surge protection and correctly sized DC and AC cables (see our cable sizing reference).</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Is a Hybrid Right for You?</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Strong case:</strong> the generator runs many hours a week, much of the load is in daylight, and outages are frequent or long.</li>
            <li><strong>Weaker case:</strong> the grid is reliable, the generator rarely runs, or most of the load is at night.</li>
            <li><strong>Either way:</strong> measure the load and generator hours for a few weeks before deciding; the design and payback come from those figures.</li>
          </ul>

          <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-6 mt-8">
            <p className="text-emerald-300 mb-4">
              <strong>Want a hybrid design for your facility?</strong> We size the solar, battery and generator from your
              measured load and quote it in writing; installation carries a 1-year workmanship warranty.
            </p>
            <Link href="/contact" className="inline-block px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all">
              Get Hybrid System Design
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['solar-installation', 'solar-inverters', 'generators']} />
    </article>
    {/* Drawings (2026-12-16 thin-page upgrade) */}
    <PageVisuals topic="solar" />
    </div>
  );
}
