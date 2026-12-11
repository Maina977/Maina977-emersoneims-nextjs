import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. Corrected: "single-phase = one power wire" (phase and neutral),
// the garbled "1.73x more power at the same voltage; 400 V three-phase = 100 kW, single-phase = 57 kW" (worked
// properly below), "three-phase generators cost the same but you need larger capacity". Removed unsourced figures:
// "6-15 kW typical home", "50-500 kW", "KES 1.2-1.5 vs 2-3 per watt", a 30 kW cost table with "40-50% savings",
// conversion prices and "3-8 weeks". Voltage: Kenya Power specifications give 415/240 V, 50 Hz (one lists 415/230 V).

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/three-phase-power-explained' },
  title: 'Three-Phase Power Explained for Business Owners',
  description: 'What three-phase power is, how much more it delivers than single-phase (worked out), why motors need it, Kenya supply voltages, converting single to three-phase, and generator sizing.',
};

export default function ThreePhasePowerBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-violet-400 hover:text-violet-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">Three-Phase Power Explained for Business Owners</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            When a supplier says your machine &quot;needs three-phase&quot;, they mean it needs a supply with three live
            conductors whose voltages peak one after another. This guide explains what that gives you and how to work out
            what you need.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Single-Phase and Three-Phase in Kenya</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Single-phase:</strong> one phase conductor and a neutral, about 240 V between them. Used for homes, offices and small shops.</li>
            <li><strong>Three-phase:</strong> three phase conductors (and usually a neutral). About 415 V between any two phases and 240 V from each phase to neutral, 50 Hz. Kenya Power&apos;s specifications state 415/240 V (one document gives 415/230 V); appliances rated 230/400 V work within the supply tolerance.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">How Much More Power?</h2>

          <div className="bg-slate-800/50 border border-violet-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <p className="font-bold text-violet-400 mb-2">Same 63 A per conductor</p>
            <div className="flex justify-between"><span>Single-phase: 240 V × 63 A</span><span>15.1 kVA</span></div>
            <div className="flex justify-between"><span>Three-phase: √3 × 415 V × 63 A</span><span>45.3 kVA</span></div>
            <p className="mt-2 text-gray-400">
              Three times the power for the same current per conductor (√3 × 415 ≈ 3 × 240), which is why larger supplies
              are three-phase: the cables and switchgear for 45 kVA single-phase would have to carry about 189 A.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Why Motors Need It</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>Three-phase power flows steadily, so a three-phase motor produces smooth torque and starts on its own without a starting capacitor.</li>
            <li>Single-phase motors are uncommon above a few kW; larger pumps, compressors and machines are built for three-phase.</li>
            <li>A three-phase load shares the current over three conductors, so the supply stays balanced if loads are spread evenly across phases.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">If You Have Single-Phase but Need Three-Phase</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Apply to Kenya Power for a three-phase supply:</strong> cost and time depend on the network near you and are set in Kenya Power&apos;s quotation.</li>
            <li><strong>Variable-speed drive with single-phase input:</strong> runs a small three-phase motor from a single-phase supply; check the drive&apos;s rating and derating for single-phase input.</li>
            <li><strong>Rotary phase converter:</strong> generates a third phase for several machines; it adds losses and needs correct sizing for the largest motor start.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Three-Phase and Backup Power</h2>

          <p>
            A site with three-phase loads needs a three-phase generator. Generators are rated in kVA at a power factor of
            0.8, so a 50 kW load needs at least 50 ÷ 0.8 = 62.5 kVA, before checking the starting current of the largest motor
            and allowing for known growth. Spread single-phase loads across the three phases so no phase is overloaded.
          </p>

          <div className="bg-violet-900/20 border border-violet-500/30 rounded-lg p-6 mt-8">
            <p className="text-violet-300 mb-4">
              <strong>Unsure what supply or generator you need?</strong> We measure your loads and recommend the supply,
              wiring and backup, quoted in writing.
            </p>
            <Link href="/contact?type=power-assessment" className="inline-block px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-lg transition-all">
              Get Power Assessment
            </Link>
          </div>
        </div>
        <PageVisuals topic="threephase" />
        <ArticleServiceLinks keys={['electrical-installation', 'generators']} />
    </article>
    </div>
  );
}
