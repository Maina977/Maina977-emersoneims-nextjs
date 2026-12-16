import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

// Site truth audit 2026-12-06: this article was rewritten. The earlier text stated success rates by county
// (85-95%, 60-80%, 40-60%), "1 in 5 boreholes fail", "a survey prevents dry holes 95% of the time",
// "resistivity accuracy 90%+", "survey predicts yield within ±20%", "dry season yields 30-50% less",
// fixed KES costs and "wider holes capture more water". None of those figures had a source; the diameter
// claim is contradicted by the Thiem equation (see the worked check in the text). The rewrite keeps the
// practical advice and states only what hydrogeology and the Water Act 2016 support.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/borehole-drilling-avoid-dry-holes' },
  title: 'Borehole Drilling: How to Avoid Dry Holes in Kenya',
  description: 'Why boreholes come up dry, what a hydrogeological survey can and cannot tell you, the WRA steps before drilling, and what really controls yield.',
};

export default function BoreholeDrillingBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-blue-400 hover:text-blue-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Borehole Drilling: How to Avoid Dry Holes in Kenya</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 8 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            A dry or low-yield borehole is the most expensive outcome in water supply: the drilling is paid for whether or not
            water is found. No survey method removes that risk completely, but a proper hydrogeological survey reduces it and
            tells you how deep to budget for. This guide explains what controls the result.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Why Dry Holes Happen</h2>

          <p>
            Groundwater is not an underground lake. It sits in the pores and fractures of rock, and how much a borehole yields
            depends on whether it intersects water-bearing zones that are connected over a wide area. In Kenya the main settings are:
          </p>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Basement rocks</strong> (gneiss, granite and schist across much of central, eastern and western Kenya): water is held in the weathered layer and in fractures. Away from fractures the rock is nearly dry, so siting matters most here.</li>
            <li><strong>Volcanic rocks</strong> (Rift Valley, Nairobi, central highlands): water moves along fractures and the weathered or buried soil layers between lava flows. Yields can be good, but depth to water varies over short distances.</li>
            <li><strong>Sedimentary rocks and sands</strong> (coast, north-eastern Kenya): more uniform aquifers, but water can be brackish or saline, so a borehole can find water that is not fit to drink.</li>
          </ul>

          <p className="mt-3">
            Water quality is part of success. Groundwater in parts of the Rift Valley often carries fluoride above the WHO guideline
            value of 1.5 mg/L, especially on the rift floor; coastal and north-eastern boreholes can be saline. A
            borehole is only a success if both the yield and the water quality meet the need.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What a Survey Can and Cannot Tell You</h2>

          <h3 className="text-xl font-bold text-blue-400 mt-6 mb-3">Step 1: Desk study</h3>
          <p>
            Geological maps, records of nearby boreholes (depths, water struck, yields, water quality) and imagery to spot
            fracture lines and drainage. Nearby records are the best single guide, but they do not guarantee the same result
            on your plot.
          </p>

          <h3 className="text-xl font-bold text-blue-400 mt-6 mb-3">Step 2: Site visit</h3>
          <p>
            Topography, rock outcrops, existing wells and boreholes, access for the rig, and distance from pit latrines,
            septic tanks and other pollution sources.
          </p>

          <h3 className="text-xl font-bold text-blue-400 mt-6 mb-3">Step 3: Geophysical survey</h3>
          <p>
            In Kenya this is usually resistivity: vertical electrical sounding (VES) at chosen points, or electrical resistivity
            tomography (ERT) for a two-dimensional section. Resistivity measures how easily the ground conducts electricity,
            not water itself. Wet weathered rock and fractures conduct better than solid rock, but so do clay and saline water.
            The result is an interpretation by the hydrogeologist, which is why the report gives a recommended site and an
            expected depth range, not a guarantee.
          </p>

          <h3 className="text-xl font-bold text-blue-400 mt-6 mb-3">Step 4: Report and permit</h3>
          <p>
            Under the Water Act 2016, drilling needs authorisation from the Water Resources Authority (WRA). WRA reviews the
            hydrogeological survey report before it authorises drilling, and expects a completion record and test-pumping data
            afterwards (Water Resources Regulations, 2021). Some projects also need NEMA environmental approval.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What It Costs</h2>

          <p>
            Cost depends on depth, rock type, casing needed, distance for the rig and the pump chosen, so a single number for
            Kenya would mislead. We quote survey, permits, drilling, test pumping and pump installation separately for each
            site, and the cost is confirmed in writing before work starts. For depth and yield guidance ranges for your area,
            use AquaScan Pro below.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">If the Borehole Comes Up Dry or Weak</h2>

          <p className="mt-3">
            <strong>1. Check the drilling log first.</strong> Look at where water was struck and the rock record. Deepening only
            helps if the log and survey show a water-bearing zone below; drilling deeper into solid rock rarely helps.
          </p>

          <p className="mt-3">
            <strong>2. Consider a second site.</strong> In fractured rock a new site on a different fracture can succeed where the
            first did not. Use the first hole&apos;s log to choose it.
          </p>

          <p className="mt-3">
            <strong>3. Consider an existing borehole.</strong> An old borehole on the property or nearby may be cheaper to
            rehabilitate than drilling again, provided its records and a test show adequate yield and quality.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What Controls Yield</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>The aquifer:</strong> how permeable and how thick the water-bearing zone is. This is the main factor.</li>
            <li><strong>Depth:</strong> deeper only helps if it reaches more water-bearing zones; it is not better by default.</li>
            <li><strong>Borehole diameter:</strong> mainly decides which pump fits. It has little effect on yield (see below).</li>
            <li><strong>Season and pumping by neighbours:</strong> water levels in shallow aquifers rise and fall with recharge, and heavy pumping nearby lowers them. The size of the change depends on the aquifer.</li>
          </ul>

          <div className="bg-slate-800/50 border border-blue-500/20 rounded-lg p-6 my-6">
            <p className="font-bold text-blue-400 mb-3">Worked check: does a wider borehole give more water?</p>
            <p className="text-sm">
              For steady flow to a well in a confined aquifer, the Thiem equation gives Q = 2πT·s / ln(R/r), where T is
              transmissivity, s the drawdown, R the radius of influence and r the borehole radius. With R = 300 m, going from a
              radius of 0.1 m to 0.2 m changes ln(R/r) from ln 3,000 = 8.01 to ln 1,500 = 7.31. Yield at the same drawdown rises
              by 8.01 / 7.31 = 1.10, about 10%, for twice the diameter. Diameter is chosen for the pump, not for the water.
            </p>
          </div>

          <p className="mt-3">
            A survey gives a range; it cannot promise a yield. Only drilling and a test-pumping record (a step test, a
            constant-rate test and the recovery of the water level) show what the borehole can safely deliver, and the pump
            should be sized from that record.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Red Flags to Watch</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>&quot;We don&apos;t need a survey, I can tell by looking.&quot;</li>
            <li>&quot;We guarantee we&apos;ll hit water.&quot; No honest driller or hydrogeologist can.</li>
            <li>&quot;Let&apos;s skip the permit.&quot; Drilling without WRA authorisation breaks the Water Act 2016 and can stop the project.</li>
            <li>&quot;No need for test pumping, just install the pump.&quot; An unsized pump can over-draw the borehole and damage the pump.</li>
            <li>&quot;The neighbour&apos;s borehole worked, so yours will.&quot; Useful evidence, not a promise, especially in fractured rock.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">The Sound Sequence</h2>

          <ol className="list-decimal list-inside space-y-3 mt-3 ml-2">
            <li>Hydrogeological survey and report</li>
            <li>WRA authorisation (and NEMA where required)</li>
            <li>Drilling to the recommended depth range, with a drilling log</li>
            <li>Casing, screen, gravel pack and development</li>
            <li>Test pumping and a water-quality test</li>
            <li>Pump sized from the test-pumping record, then regular maintenance</li>
          </ol>

          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-6 mt-8">
            <p className="text-blue-300 mb-4">
              <strong>Planning a borehole?</strong> Start with the survey. AquaScan Pro gives regional depth and yield guidance
              before you commission one.
            </p>
            <Link href="/aquascan-pro-v3" className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all">
              Get Borehole Guidance with AquaScan Pro
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['borehole-drilling', 'borehole-pumps']} />
    </article>
    {/* Drawings (2026-12-16 thin-page upgrade) */}
    <PageVisuals topic="borehole" />
    </div>
  );
}
