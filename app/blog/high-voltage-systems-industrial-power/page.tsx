import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): prices (transformer KES 2-5M, switchgear KES 1.5-3M, relays KES 0.5-1.5M,
// MV generators KES 15-30M), "saves 5-15% energy", "30-40 year lifespan", "reliability is absolute" and "zero
// downtime" removed; transmission voltages corrected (132/220/400 kV); losses worked from I squared R.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/high-voltage-systems-industrial-power' },
  title: 'High-Voltage Systems: Industrial Power Solutions',
  description: 'High-voltage power (11kV, 33kV). Industrial applications, safety, maintenance. Large facility power distribution.',
};

export default function HighVoltageBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-pink-400 hover:text-pink-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">High-Voltage Systems: Industrial Power Solutions</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Offices and small businesses take their supply at 415/240 V. Large facilities often take it at 11 kV or 33 kV and run their own transformer. High-voltage supply carries large power efficiently, but it is unforgiving: it needs proper protection, maintenance and trained people. Here's what every facility manager should know.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Power Transmission Hierarchy</h2>

          <div className="bg-slate-800/50 border border-pink-500/20 rounded-lg p-6 my-6 text-sm space-y-2">
            <p><strong>Transmission:</strong> 132 kV, 220 kV and 400 kV (66 kV on some older lines)</p>
            <p><strong>Substations:</strong> Step down to 11kV/33kV (distribution)</p>
            <p><strong>Large Industries:</strong> Receive 11kV or 33kV directly</p>
            <p><strong>Transformer:</strong> Steps down to 415/240 V for equipment use</p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Why High-Voltage?</h2>

          <p>
            <strong>1. Efficiency:</strong> For the same power, the current at 11 kV is 11,000 ÷ 415 = 26.5 times smaller than at 415 V. Cable losses go with the square of the current (I²R), so in the same conductor they are about 700 times smaller.
          </p>

          <p className="mt-3">
            <strong>2. Capacity:</strong> One medium-voltage connection can carry power that would need many parallel low-voltage cables.
          </p>

          <p className="mt-3">
            <strong>3. Cost:</strong> Smaller cables, fewer connections = lower installation cost despite equipment expense.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">High-Voltage Equipment</h2>

          <p>
            <strong>Oil-Immersed Transformer (Most Common)</strong>
          </p>
          <p className="text-sm mt-2">
            Converts 11 kV or 33 kV to 415 V. Its life depends mainly on how hot its insulation runs (load and cooling) and on keeping the oil dry and clean.
          </p>

          <p className="mt-4">
            <strong>Switchgear Cabinet</strong>
          </p>
          <p className="text-sm mt-2">
            Controls high-voltage distribution. Contains circuit breakers, isolators, earthing switches and protective relays.
          </p>

          <p className="mt-4">
            <strong>Protection Relay System</strong>
          </p>
          <p className="text-sm mt-2">
            Measures current and voltage and trips the breaker on overcurrent, earth faults and other abnormal conditions, limiting damage and danger.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Maintenance Requirements</h2>

          <p>
            <strong>Monthly:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Visual inspection for damage/leaks</li>
            <li>Oil level check (if oil-immersed transformer)</li>
            <li>Temperature monitoring</li>
          </ul>

          <p className="mt-4">
            <strong>Annually:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Oil quality test (moisture, acid number, dissolved gas)</li>
            <li>Insulation resistance test</li>
            <li>Protection relay function test</li>
            <li>Load test under actual conditions</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Safety Considerations</h2>

          <p>
            <strong>11kV is deadly.</strong> Direct contact = instant fatality. Proper safety procedures are non-negotiable.
          </p>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Only trained technicians work on high-voltage systems</li>
            <li>Lockout/tagout procedures on maintenance</li>
            <li>Grounding all equipment before work</li>
            <li>Arc flash protective equipment for technicians</li>
            <li>No untrained personnel in high-voltage areas</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Common Failures</h2>

          <p>
            <strong>Oil Degradation:</strong> Oil ages, loses insulation properties. Result: transformer overheating, failure. Prevented by annual oil testing.
          </p>

          <p className="mt-3">
            <strong>Winding Short:</strong> Moisture or contamination causes internal short. Result: immediate transformer loss. Prevented by environmental control + oil maintenance.
          </p>

          <p className="mt-3">
            <strong>Protection Relay Failure:</strong> Relay doesn't detect fault. Result: cascading damage. Prevented by annual relay testing.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Integration with Backup Power</h2>

          <p>
            Large critical sites sometimes generate at medium voltage, or step generator output up through a transformer, so backup can feed the main switchgear. More often, low-voltage generators back up the essential boards.
          </p>

          <p className="mt-3">
            <strong>Example:</strong> A hospital or data centre with two independent supplies plus generators and UPS reduces the risk of losing power; it never removes it, which is why testing and maintenance matter.
          </p>

          <div className="bg-pink-900/20 border border-pink-500/30 rounded-lg p-6 mt-8">
            <p className="text-pink-300 mb-4">
              <strong>High-voltage systems need expert oversight.</strong> We provide maintenance, testing, and emergency support for industrial power systems.
            </p>
            <Link href="/contact?type=hv-systems" className="inline-block px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-lg transition-all">
              Schedule HV System Service
            </Link>
          </div>
        </div>
        <PageVisuals topic="hv" />
        <ArticleServiceLinks keys={['high-voltage', 'electrical-installation']} />
    </article>
    </div>
  );
}
