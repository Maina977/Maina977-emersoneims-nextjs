import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier "real numbers" were not derived from anything and
// contradicted each other: a "5 kWh/day" office (about 150 kWh a month) shown with a KES 15-25K bill and a KES 1M
// system; system-cost and payback bands; "KPLC raises rates 5-8% a year"; inverter/battery replacement prices;
// "dust reduces efficiency 15-25%"; a 10-15 year "useful life" for panels with 25-year warranties. The rewrite
// gives the yield and payback method with a worked example. The tariff is the one SolarGenius uses
// (lib/solar-genius/kplc-tariff-2023.json): SC3 energy 20.18 + fuel 3.54 + forex 1.0031 + WRA 0.013606 + EPRA 0.03
// + REP 5% of energy + VAT 16% on energy, fuel and forex = KES 29.73 per kWh.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/solar-roi-kenya-real-numbers' },
  title: 'Solar ROI in Kenya: Real Numbers, Not Hype',
  description: 'How to work out solar payback in Kenya: yield from sun hours, the value of a kWh on your KPLC bill, self-use versus export, and the costs over the system life. Worked example included.',
};

export default function SolarROIBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-emerald-400 hover:text-emerald-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">Solar ROI in Kenya: Real Numbers, Not Hype</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 8 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Solar payback is arithmetic: how many kWh the system produces, what each kWh is worth on your bill, and what the
            system costs over its life. Generic payback figures hide all three, so this article shows the calculation.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Step 1: What the System Produces</h2>

          <div className="bg-slate-800/50 border border-emerald-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-mono text-emerald-300 mb-3">kWh per year = kWp × peak sun hours × 365 × performance ratio</p>
            <p>
              Peak sun hours (PSH) are the daily solar energy in kWh/m² at your location; SolarGenius reads them from NASA
              data for your coordinates. The performance ratio (PR) covers heat, dust, cable and inverter losses; 0.75–0.80
              is a common design value for a clean, well-installed system.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Step 2: What Each kWh Is Worth</h2>

          <p>
            A kWh you do not buy from KPLC saves the full price on your bill at your band, including the pass-through charges.
            For a small commercial customer in the top band (SC3, over 100 kWh a month) that is:
          </p>

          <div className="bg-slate-800/50 border border-emerald-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <div className="flex justify-between"><span>Energy charge (2023 Schedule of Tariffs, as reported)</span><span>20.18</span></div>
            <div className="flex justify-between"><span>Fuel energy cost (EPRA, 20 Nov 2026)</span><span>3.54</span></div>
            <div className="flex justify-between"><span>Forex adjustment</span><span>1.0031</span></div>
            <div className="flex justify-between"><span>REP levy (5% of energy) + WRA + EPRA levies</span><span>1.009 + 0.0136 + 0.03</span></div>
            <div className="flex justify-between"><span>VAT 16% on energy, fuel and forex</span><span>3.956</span></div>
            <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Total per kWh (KES)</span><span>29.73</span></div>
            <p className="mt-2 text-gray-400">Pass-through charges change monthly; use the figures on your latest bill.</p>
          </div>

          <p>
            Solar you <strong>use on site</strong> earns this full value. Solar you <strong>export</strong> is credited only
            under a net-metering agreement (Energy (Net-Metering) Regulations, 2024), on the terms of the regulations and the
            tariff, so a system sized to your daytime use usually pays back faster than one sized to export.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Step 3: Worked Example</h2>

          <div className="bg-slate-800/50 border border-emerald-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <p className="font-bold text-emerald-400 mb-2">3 kWp grid-tied system, all output used on site (inputs are examples)</p>
            <div className="flex justify-between"><span>Yield: 3 × 5.0 PSH × 365 × 0.78</span><span>4,270 kWh/year</span></div>
            <div className="flex justify-between"><span>Value: 4,270 × KES 29.73</span><span>KES 126,970/year</span></div>
            <div className="flex justify-between"><span>Simple payback = installed cost ÷ yearly value</span><span>e.g. KES 500,000 ÷ 126,970 = 3.9 years</span></div>
            <p className="mt-2 text-gray-400">
              KES 500,000 is an example input, not our price; your installed cost is quoted for your roof and equipment.
              If only 70% of the output is used on site and the rest is not credited, the yearly value falls to KES 88,880
              and the payback rises to 5.6 years.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Step 4: Costs Over the Life of the System</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Panels:</strong> performance warranties of 25 years or more are common (typically 80% or more of rated output at 25 years); check the data sheet.</li>
            <li><strong>Inverter:</strong> usually has a shorter warranty than the panels; plan for at least one replacement over the panel life.</li>
            <li><strong>Batteries (if any):</strong> life depends on chemistry, depth of discharge and temperature; compare on cost per kWh delivered over the rated cycles, and budget for replacement.</li>
            <li><strong>Cleaning and inspection:</strong> dust losses depend on the site and rainfall; monitor output and clean when it drops.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Grid-Tied, Hybrid or Off-Grid?</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Grid-tied:</strong> lowest cost per kWh saved; most grid-tied inverters shut down in a power cut, so there is no backup.</li>
            <li><strong>Hybrid (with battery):</strong> gives backup and can shift solar to the evening, but the battery adds cost and has a shorter life, so payback is longer.</li>
            <li><strong>Off-grid:</strong> sized for the worst weather with no grid to fall back on; justified mainly where there is no grid or a connection would cost more.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">What We Recommend</h2>

          <ol className="list-decimal list-inside space-y-2 mt-3 ml-2">
            <li>Collect 12 months of bills and note your band and the share of use in daylight.</li>
            <li>Check the roof: area, condition, shade and structure.</li>
            <li>Run the yield and payback for your site in SolarGenius, then ask for a written quotation.</li>
            <li>Budget for the inverter and any battery replacement over the system life.</li>
          </ol>

          <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-6 mt-8">
            <p className="text-emerald-300 mb-4">
              <strong>Want your own solar payback?</strong> SolarGenius Pro works it out from your location and bill; our
              quotation then fixes the installed cost.
            </p>
            <Link href="/solar-genius-pro" className="inline-block px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all">
              Try Solar Genius Pro
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['solar-installation', 'solar-inverters']} />
    </article>
    </div>
  );
}
