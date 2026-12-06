import Link from 'next/link';
import { Metadata } from 'next';

/*
 * CONTENT WITHDRAWAL 2026-12-06 (site truth audit, release r12).
 * This route showed a paid "three-level certification programme" (KES 25,000 / 50,000 / 100,000) added on
 * 2026-07-24 in 31803e36 ("phase-4"), with "Graduate Outcomes (Tracked & Verified)": 500+ technicians,
 * 250+ engineers, 50+ master consultants, 95-98% employment, +30-80% salary, a "750+" alumni network, a job
 * board, verifiable badges, training hubs in Nairobi, Dar es Salaam and Kigali, and recognition "across East
 * Africa". None of it is on record: the navigation itself badged the programme "NEW". The original page is
 * kept, unmounted, in ./CertificationProgrammeWithdrawn.tsx (never delete). The URL stays live with what is
 * true: operator training at handover, and on-site training for client teams on request. If the owner runs
 * a formal programme, restore it with the real fees, venues and dates, and no outcome figures until they exist.
 */

export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/certification' },
  title: 'Operator Training for Generators, Solar and UPS',
  description:
    'Hands-on operator training at handover for every generator, solar and UPS system we install, and on-site training for your maintenance team on request.',
};

const TOPICS: { title: string; items: string[] }[] = [
  {
    title: 'Generators',
    items: ['Daily and weekly checks', 'Manual and automatic start', 'Changeover (ATS) operation', 'Fuel management and water draining', 'Alarm codes and when to call us'],
  },
  {
    title: 'Solar & Inverters',
    items: ['Reading the inverter display', 'Battery state of charge and safe limits', 'Panel cleaning and isolation', 'Common faults and safe resets'],
  },
  {
    title: 'UPS & Batteries',
    items: ['Bypass and maintenance switching', 'Battery runtime and replacement signs', 'Alarm handling', 'Room temperature and ventilation'],
  },
];

export default function CertificationPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">Operator Training</h1>
          <p className="text-xl text-gray-300">
            Every system we install is handed over with hands-on training for the people who will run it. We also train
            client maintenance teams on site, on their own equipment.
          </p>
        </div>
      </section>

      <section className="py-16 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-10 text-center">What the Training Covers</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {TOPICS.map((t) => (
              <div key={t.title} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-amber-500/20 rounded-lg">
                <h3 className="text-xl font-bold text-amber-400 mb-4">{t.title}</h3>
                <ul className="space-y-2 text-gray-300 text-sm">
                  {t.items.map((i) => (
                    <li key={i}>✓ {i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-black">
        <div className="max-w-4xl mx-auto space-y-6 text-gray-300">
          <h2 className="text-3xl font-bold text-white text-center">How It Works</h2>
          <p>
            <strong className="text-amber-400">At handover:</strong> operator training is part of every installation, with a
            written checklist for daily checks and emergency starts.
          </p>
          <p>
            <strong className="text-amber-400">For your team:</strong> we can run on-site sessions for your technicians on the
            equipment they maintain. Scope, dates and price are set out on a written quotation.
          </p>
          <p className="text-sm text-gray-400">
            We do not currently run a public certification course. For safety-critical electrical work, follow the licensing
            rules that apply to electrical contractors and workers in your country.
          </p>
          <p>
            Free reference material is in the{' '}
            <Link href="/repair-centre/measurements" className="text-amber-400 underline">measurement guides</Link>,{' '}
            <Link href="/repair-centre/cable-sizing" className="text-amber-400 underline">cable sizing reference</Link> and{' '}
            <Link href="/repair-centre" className="text-amber-400 underline">repair centre</Link>.
          </p>
        </div>
      </section>

      <section className="py-16 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Arrange Training</h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact"
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-black font-bold rounded-lg hover:scale-105 transition-all"
            >
              Contact Us
            </Link>
            <a
              href="tel:+254768860665"
              className="px-8 py-4 border-2 border-amber-500 text-amber-400 font-bold rounded-lg hover:bg-amber-500/10 transition-all"
            >
              Call: +254 768 860 665
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
