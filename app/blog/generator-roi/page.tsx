import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): "KES 500K-5M", "KES 100K-2M per hour", "one outage prevented = ROI" and
// "break even within 6-18 months" had no source; replaced by the payback method with a worked example both ways.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/generator-roi' },
  title: 'Backup Power ROI: When Does It Make Financial Sense?',
  description: 'Calculate your backup power ROI. Real numbers, transparent methodology, honest assessment.',
};

export default function GeneratorRoiPost() {
  return (
    <article className="min-h-screen bg-black text-white">
      <header className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog" className="text-cyan-400 hover:text-cyan-300 mb-4 inline-block">← Back to Blog</Link>
          <h1 className="text-5xl font-bold mb-4">Backup Power ROI: When Does It Make Financial Sense?</h1>
          <div className="flex gap-4 text-sm text-gray-400">
            <span>Updated December 6, 2026</span>
            <span>•</span>
            <span>4 min read</span>
            <span>•</span>
            <span>Finance</span>
          </div>
        </div>
      </header>

      <section className="py-20 px-4 bg-black">
        <div className="max-w-3xl mx-auto prose prose-invert max-w-none">
          <h2>The ROI Question: Is Backup Power Worth the Investment?</h2>

          <p>
            It depends on two numbers only you can measure: how many hours of outage you have a year, and what each hour costs you.
          </p>

          <h2>The Math</h2>
          <ul>
            <li><strong>Yearly outage cost</strong> = outage hours per year × your cost per hour of downtime (lost output, idle wages, spoiled stock, restart time, penalties).</li>
            <li><strong>Yearly cost of backup</strong> = installed cost ÷ years of life + fuel + maintenance.</li>
            <li><strong>Simple payback</strong> = installed cost ÷ (outage cost avoided − yearly fuel and maintenance).</li>
          </ul>
          <p>
            Example (inputs are examples): 120 outage hours a year at KES 20,000 an hour is KES 2.4M at risk. If backup removes
            it for KES 300,000 a year of fuel and maintenance, an installed cost of KES 3M pays back in 3,000,000 ÷ 2,100,000 = 1.4 years.
            With 20 outage hours a year (KES 400,000 at risk) and fuel and maintenance falling to KES 200,000, the same system would take 3,000,000 ÷ 200,000 = 15 years. The answer depends entirely on
            your outage hours and downtime cost, so measure both first.
          </p>

          <h2>Beyond ROI: The Strategic Value</h2>

          <ul>
            <li>Meet delivery deadlines consistently</li>
            <li>Comply with industry regulations and SLAs</li>
            <li>Protect equipment from sudden loss of supply and from voltage problems when power returns</li>
            <li>Improve team productivity and morale</li>
          </ul>

          <h2>The Assessment Step Matters</h2>

          <p>
            Before investing, understand: How often do you lose power? For how long? What's the real financial impact on your operation? A professional assessment answers these questions with data specific to your facility.
          </p>

          <div className="not-prose my-12">
            <Link href="/contact?type=power-assessment" className="inline-block px-8 py-4 bg-cyan-500 text-white font-bold rounded-lg">
              Get Your ROI Assessment
            </Link>
          </div>
        </div>
      </section>
      <ArticleServiceLinks keys={['generators', 'ats-changeover']} />
    </article>
  );
}
