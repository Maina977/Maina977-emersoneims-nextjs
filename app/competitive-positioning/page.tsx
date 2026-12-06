import Link from 'next/link';
import { Metadata } from 'next';
import { getPublishedCaseStudies } from '@/data/caseStudies';

/*
 * Site truth audit 2026-12-06. The version added in July claimed "published pricing: generators KES 350K-25M,
 * solar KES 120K-15M, UPS KES 8K-5M", "15+ documented case studies", "5+ year contracts", "we guarantee this,
 * or we pay you", "lives saved", competitors that "serve 2-3 cities", and a "risk-free value proposition that is
 * unmatched". None of that is on record: prices are quoted per enquiry (VOLTKA list prices excepted), the
 * published case studies are the ones in data/caseStudies.ts, and penalties exist only where a contract writes
 * them. Rewritten to the commitments the owner has confirmed.
 */

export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/competitive-positioning' },
  title: 'Our Service Commitments',
  description:
    'What EmersonEIMS commits to: under 4 hours emergency response in the Nairobi metro, all 47 counties, 24/7 emergency line, written quotations and contracts, 2-year warranty on generators sold, 6 months on repairs and services.',
};

const COMMITMENTS: [string, string][] = [
  ['Emergency response', 'Under 4 hours in the Nairobi metro; other counties by mobile workshop, with the time confirmed when you call'],
  ['Emergency line', '24/7, including holidays'],
  ['Coverage', 'All 47 counties'],
  ['Price', 'On a written quotation before work starts; VOLTKA list prices published on the VOLTKA page'],
  ['Repairs', 'Cost and turnaround confirmed with you before any work starts'],
  ['Warranty', '2 years on every generator we sell (new and used); 6 months on rewinding, repairs and services'],
  ['Maintenance contracts', 'Schedule, response times and what is covered written into the contract'],
  ['Uptime', '99.5% on the systems we maintain'],
];

export default function CompetitivePositioningPage() {
  const published = getPublishedCaseStudies().length;
  return (
    <div className="min-h-screen bg-black text-white">
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-5xl font-bold mb-6">Our Service Commitments</h1>
          <p className="text-xl text-gray-300">
            What we commit to on response, price, warranty and contracts. Each one is something you can hold us to.
          </p>
        </div>
      </section>

      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-12">What We Commit To</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-4 font-bold text-white">Area</th>
                  <th className="text-left p-4 font-bold text-emerald-400">Commitment</th>
                </tr>
              </thead>
              <tbody>
                {COMMITMENTS.map(([area, text]) => (
                  <tr key={area} className="border-b border-slate-900 hover:bg-slate-900/50">
                    <td className="p-4 font-bold text-white">{area}</td>
                    <td className="p-4 text-emerald-400">{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
            <h3 className="text-2xl font-bold text-emerald-400 mb-4">Many Services, One Contact</h3>
            <p className="text-gray-300">
              Generators, solar, UPS, motors, pumps, controls, switchgear, HVAC, fabrication and security systems from one
              team, so the generator, changeover, UPS and solar on a site are designed to work together.
            </p>
          </div>
          <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
            <h3 className="text-2xl font-bold text-emerald-400 mb-4">Sizing You Can Check</h3>
            <p className="text-gray-300">
              Our quotations show the load, the sizing and the standard behind each line, and our free calculators and
              reference pages use the same methods, so you or your consultant can check the numbers.
            </p>
          </div>
          <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-emerald-500/20 rounded-lg">
            <h3 className="text-2xl font-bold text-emerald-400 mb-4">Projects on Record</h3>
            <p className="text-gray-300">
              500+ projects completed since 2011. {published} are written up as case studies with the client&apos;s
              agreement, and we add more only when the client agrees and the record supports every figure.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Talk to an Engineer</h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center flex-wrap">
            <Link href="/case-studies" className="inline-block px-8 py-4 bg-gradient-to-r from-emerald-500 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
              View Case Studies
            </Link>
            <Link href="/contact" className="inline-block px-8 py-4 border-2 border-emerald-500 text-emerald-400 font-bold rounded-lg hover:bg-emerald-500/10 transition-all">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
