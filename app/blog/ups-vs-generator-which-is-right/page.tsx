import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';
import { seoTitle } from '@/lib/seo/pageTitle';

// Site truth audit 2026-12-06 (batch 10): rewritten. Removed: unsourced cost bands (UPS KES 100K-500K, generator
// KES 500K-3M+, ATS KES 100-300K, battery KES 200K-500K, maintenance KES 100-300K), "80-90 dB", "zero downtime /
// zero patient risk", and a "20 kW critical load" office served by a 5 kW UPS. Corrected: the UPS sits downstream of
// the transfer switch and carries the load until the generator is on line (the old timeline had it "stop
// discharging" at 3 s); online double-conversion UPSs have no transfer time, line-interactive and offline types a few
// milliseconds. Changeover references: IEC 60364-7-710 (0.5 s / 15 s classes in medical locations).

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/ups-vs-generator-which-is-right' },
  title: seoTitle('UPS vs Generator: Which Backup Power Is Right for You?'),
  description: 'How a UPS and a generator differ, how they work together through the transfer switch, how to size UPS runtime, and which loads need which.',
};

export default function UPSVsGeneratorBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-amber-400 hover:text-amber-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">UPS vs Generator: Which Backup Power Is Right for You?</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 7 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            A UPS and a generator solve different problems. A UPS gives power with no break, for minutes to a few hours,
            from batteries. A generator gives power for as long as there is fuel, but only after it has started and the
            transfer switch has changed over. Most critical sites need both.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Quick Comparison</h2>

          <div className="overflow-x-auto bg-slate-800/50 border border-amber-500/20 rounded-lg p-4 my-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-amber-500/20">
                  <th className="text-left py-2 text-amber-400">Feature</th>
                  <th className="text-left py-2 text-amber-400">UPS</th>
                  <th className="text-left py-2 text-amber-400">Generator</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="py-2">Break on mains failure</td><td>None (online double-conversion) or a few ms (line-interactive, offline)</td><td>Seconds: start, reach speed, then transfer</td></tr>
                <tr><td className="py-2">Runtime</td><td>Set by battery kWh and load</td><td>As long as there is fuel</td></tr>
                <tr><td className="py-2">Main upkeep</td><td>Battery condition and replacement; fans and capacitors</td><td>Service at the maker&apos;s intervals, fuel quality, monthly load run</td></tr>
                <tr><td className="py-2">Noise</td><td>Fans only</td><td>Engine; a silent canopy reduces it (typically about 65–75 dB(A) at 7 m)</td></tr>
                <tr><td className="py-2">Best at</td><td>Bridging the gap and keeping electronics clean</td><td>Carrying large loads through long outages</td></tr>
              </tbody>
            </table>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">How They Work Together</h2>

          <p>
            The mains and the generator both feed an automatic transfer switch (ATS). The UPS sits after the ATS and feeds
            only the critical loads. When the mains fails:
          </p>

          <ol className="list-decimal list-inside space-y-2 mt-3 ml-2">
            <li>The UPS carries the critical loads from its batteries at once.</li>
            <li>The generator controller sees the failure, starts the engine and waits for stable voltage and frequency.</li>
            <li>The ATS transfers the supply to the generator; the UPS then recharges from it while still feeding the loads.</li>
            <li>When the mains returns and is stable, the ATS transfers back and the generator runs a cool-down before stopping.</li>
          </ol>

          <p className="mt-3">
            The UPS must last longer than the generator takes to come on line, with a margin for a failed first start. Non-critical
            loads (air conditioning, water heaters) go on the generator only, never on the UPS.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Which Loads Need What</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Servers, network and control systems:</strong> UPS for no break, generator for duration.</li>
            <li><strong>Medical locations:</strong> IEC 60364-7-710 classes safety supplies by changeover time: 0.5 s for operating-theatre luminaires and similar, 15 s for other safety services. The short class needs a UPS or battery source; a generator alone cannot meet it.</li>
            <li><strong>Motors, pumps, air conditioning, cold rooms:</strong> generator; a short break is acceptable and these loads would need a very large UPS.</li>
            <li><strong>Small office equipment:</strong> a small UPS may be enough if outages are short; for long outages add a generator or a solar-battery system.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Sizing UPS Runtime</h2>

          <div className="bg-slate-800/50 border border-amber-500/20 rounded-lg p-6 my-6 text-sm">
            <p className="font-mono text-amber-300 mb-3">Runtime (h) ≈ usable battery kWh × inverter efficiency ÷ load kW</p>
            <p>
              Example: 4.8 kWh usable, 92% efficiency, 3 kW load: 4.8 × 0.92 ÷ 3 = 1.47 h, about 88 minutes. Lead-acid
              capacity falls at high discharge rates, so use the battery maker&apos;s discharge tables for short runtimes.
              Size the UPS kVA for the critical load plus growth, and check the generator can supply the UPS input including
              battery recharge.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Maintenance</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>UPS:</strong> battery life depends on type and temperature; test runtime under load each year and replace batteries before they fail. Check fans, alarms and bypass operation.</li>
            <li><strong>Generator:</strong> service at the maker&apos;s intervals; run it on load monthly (NFPA 110 asks for at least 30 minutes at 30% or more of nameplate kW); test the ATS changeover.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Decision Guide</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>UPS alone:</strong> loads are small and outages are short.</li>
            <li><strong>Generator alone:</strong> a few seconds&apos; break is acceptable and the loads are large or outages long.</li>
            <li><strong>Both:</strong> some loads cannot tolerate any break and outages can last hours.</li>
          </ul>

          <div className="bg-amber-900/20 border border-amber-500/30 rounded-lg p-6 mt-8">
            <p className="text-amber-300 mb-4">
              <strong>Need a backup power design?</strong> We size the UPS, generator and transfer switch from your loads and
              outage pattern and quote them in writing.
            </p>
            <Link href="/contact" className="inline-block px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-all">
              Request a Power Assessment
            </Link>
          </div>
        </div>
        <PageVisuals topic="backup" />
        <ArticleServiceLinks keys={['ups-systems', 'generators']} />
    </article>
    </div>
  );
}
