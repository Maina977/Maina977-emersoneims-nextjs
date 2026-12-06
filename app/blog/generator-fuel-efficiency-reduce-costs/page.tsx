import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 8): rewritten. The earlier text stated savings with no source
// ("generators waste 20-40%", "10-20%", "8-15%", "5-12%", "20-30%", "modern sets use 15-20% less", "hybrid cuts
// 60-80%"), a made-up "Real Savings Example" (KES 80K -> 48K, KES 384K a year), oil changes "every 100-200 hours",
// fuel filters "annually", governor speed "within ±5%" and a "Free Efficiency Audit" (site visits carry a fee). The
// rewrite keeps the advice and replaces every number with one worked from the linear fuel curve in the HOMER
// manual (its own 50 kW example: slope 0.273 L/h per kW output, intercept coefficient 0.033 L/h per kW rated).

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/generator-fuel-efficiency-reduce-costs' },
  title: 'Generator Fuel Efficiency: 5 Ways to Reduce Operating Costs',
  description: 'Where generator fuel goes, worked from the linear fuel curve: sizing, loading, idle running, maintenance and governor checks, and how to measure your own litres per kWh.',
};

export default function GeneratorFuelEfficiencyBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-orange-400 hover:text-orange-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Generator Fuel Efficiency: 5 Ways to Reduce Operating Costs</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 7 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            How much fuel you can save depends on how your generator is sized, loaded and run, so this guide does not quote a
            universal percentage. Instead it shows where the fuel goes and how to work out the figure for your own set.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Where the Fuel Goes: the Linear Fuel Curve</h2>

          <p>
            A diesel generator&apos;s fuel use is close to a straight line: a fixed amount just to keep the engine turning, plus
            an amount for every kilowatt delivered. Energy-modelling tools such as HOMER use exactly this model:
          </p>

          <div className="bg-slate-800/50 border border-orange-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-mono text-orange-300 mb-3">Fuel (L/h) = F0 × rated kW + F1 × output kW</p>
            <p>
              F0 is the no-load coefficient and F1 the slope. The HOMER manual&apos;s worked example, a 50 kW set using
              8.48 L/h at 25 kW and 15.3 L/h at full load, gives F1 = 0.273 L/h per kW of output and F0 = 0.033 L/h per kW
              rated. Check: 0.033 × 50 + 0.273 × 25 = 1.65 + 6.83 = 8.48 L/h. The examples below use these two coefficients
              to show the method; your own set&apos;s data sheet gives its real figures.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Fix #1: Size the Set to the Load</h2>

          <p>
            The no-load term grows with the rated size, so an oversized set burns more fuel for the same output.
          </p>

          <div className="bg-slate-800/50 border border-orange-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-bold text-orange-400 mb-3">Worked example: a 16 kW load</p>
            <div className="space-y-1">
              <div className="flex justify-between"><span>40 kW set: 0.033 × 40 + 0.273 × 16</span><span>1.32 + 4.37 = 5.69 L/h</span></div>
              <div className="flex justify-between"><span>24 kW set: 0.033 × 24 + 0.273 × 16</span><span>0.79 + 4.37 = 5.16 L/h</span></div>
              <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Difference</span><span>0.53 L/h, about 9%</span></div>
            </div>
            <p className="mt-3">
              The saving is real but modest. Light loading matters for another reason too: diesel engines run for long periods
              at low load suffer wet-stacking (unburnt fuel and carbon in the exhaust), which raises maintenance cost. Size from a
              measured load, with the starting current of the largest motor checked, not from a guess.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Fix #2: Stop Idle and Near-Idle Running</h2>

          <p>
            The no-load term is burnt every hour the engine runs, whatever it delivers. With the coefficients above, a 40 kW set
            uses about 1.3 L/h doing nothing (0.033 × 40). Four unnecessary hours a day is about 5.3 L a day. Shut the set down
            when the mains returns (an automatic transfer switch with a sensible cool-down timer does this) and avoid running it
            &quot;just in case&quot;.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Fix #3: Group Loads When the Set Is Running</h2>

          <p>
            Litres per kWh fall as the load rises, because the fixed no-load fuel is spread over more output. At 25% load the
            example set uses (1.65 + 0.273 × 12.5) / 12.5 = 0.41 L/kWh; at 75% load it uses (1.65 + 0.273 × 37.5) / 37.5 =
            0.32 L/kWh. Where you can, run heavy jobs (pumping, welding, cold rooms pulling down) while the set is already
            running, rather than starting it later for a small load.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Fix #4: Maintain to the Manufacturer&apos;s Schedule</h2>

          <p>
            Clogged air filters, worn injectors and contaminated fuel raise consumption and cause black smoke. Change oil and
            filters at the intervals in your engine maker&apos;s operation and maintenance manual (they differ by engine and duty),
            drain water from the fuel separator, and buy diesel from reliable stations. We cannot give a single percentage for
            what maintenance saves; the measurement in the next section shows whether it has.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Fix #5: Check Speed and Frequency Control</h2>

          <p>
            A governor that hunts or holds the wrong speed wastes fuel and upsets equipment. ISO 8528-5 sets performance classes
            for steady-state frequency band and transient response; a technician should check frequency stability under load
            against the class stated for your set and adjust or repair the governor and actuator if it is outside it.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Measure It: Litres per kWh</h2>

          <p>
            The only reliable way to know your saving is to measure before and after:
          </p>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>Fill the tank to a mark, run for a known period, and refill to the same mark to get litres used.</li>
            <li>Read kWh delivered from the controller or a meter over the same period.</li>
            <li>Divide litres by kWh. Compare with the data-sheet figure at that load; a large gap points to a fault, leaks or theft.</li>
            <li>Watch for warning signs: consumption rising without more load, black smoke, hard starting, falling oil pressure.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Longer Term</h2>

          <p className="mt-3">
            If the set runs many hours a day, solar with batteries can take part of the load and cut generator hours. How much
            depends on your load profile and how many hours the generator now runs, so it should be modelled for your site,
            not taken from a rule of thumb.
          </p>

          <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-6 mt-8">
            <p className="text-orange-300 mb-4">
              <strong>Want your generator&apos;s fuel use checked?</strong> We measure load and consumption on site and tell you
              what is worth changing. The visit cost is confirmed before we come.
            </p>
            <Link href="/contact?type=efficiency-audit" className="inline-block px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg transition-all">
              Request an Efficiency Check
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['generator-maintenance', 'generators']} />
    </article>
    </div>
  );
}
