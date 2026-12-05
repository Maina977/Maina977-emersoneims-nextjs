/*
 * Warranty terms, rewritten 2026-12-06 from owner-confirmed terms only.
 *
 * The previous page (client component, kept in git history at f692d75f) contradicted the owner's
 * terms: "1 Year" installation workmanship on generators (owner: 6 months), "6-12 Months" on repairs
 * (owner: 6 months), solar/UPS durations stated as ours when they are manufacturers', maintenance
 * packages priced "From KES 45,000/year" and "From KES 85,000/year" that the owner never set, a 10%
 * parts discount, "free transport", "remote monitoring", a 2-5 day repair time and a support@ address
 * that is not one of the company's inboxes. Sources for every term below:
 *   - 2 years on all generators sold, new and used; 6 months on motor rewinding and all other repairs and
 *     services (owner, 2026-11-06).
 *   - 1 year installation workmanship on solar, UPS, plumbing, AC, borehole pumps, distribution boards and
 *     incinerators (owner, 2026-11-06); generator installation 6 months.
 *   - Free first service on new generator sets (owner, 2026-12-05).
 *   - Electric fencing and CCTV: 6 months workmanship (security division, 2026-12-05).
 * Server component so the terms are in the HTML that crawlers and AI assistants read.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';

type Term = { what: string; period: string; covers: string; note?: ReactNode };

const GROUPS: { title: string; terms: Term[] }[] = [
  {
    title: 'Generators we sell',
    terms: [
      { what: 'New VOLTKA generator sets', period: '2 years', covers: 'Faults in the generator set we supplied.', note: <>Plus a free first service. <Link href="/voltka" className="text-cyan-300 underline">VOLTKA range</Link></> },
      { what: 'Used generator sets (all makes)', period: '2 years', covers: 'Faults in the generator set we supplied; every used set is inspected before sale.', note: <Link href="/generators/used" className="text-cyan-300 underline">Used generators</Link> },
      { what: 'Generator installation workmanship', period: '6 months', covers: 'The installation work we carried out: connections, mounting, exhaust and commissioning.' },
    ],
  },
  {
    title: 'Repairs and services',
    terms: [
      { what: 'Motor rewinding', period: '6 months', covers: 'The rewind and the work done on the motor, pump or alternator.', note: <Link href="/services/motor-rewinding" className="text-cyan-300 underline">Motor rewinding</Link> },
      { what: 'Generator repairs, servicing and overhauls', period: '6 months', covers: 'The repair or service carried out.', note: <Link href="/services/generator-repairs" className="text-cyan-300 underline">Generator repair</Link> },
      { what: 'All other repairs and services', period: '6 months', covers: 'Repairs to UPS, inverters, controllers, pumps, panels and other equipment, and routine services.', note: <Link href="/repair-centre" className="text-cyan-300 underline">Repair centre</Link> },
    ],
  },
  {
    title: 'Installations',
    terms: [
      { what: 'Solar, UPS, borehole pump, plumbing, AC, distribution board and incinerator installations', period: '1 year', covers: 'Our installation workmanship.' },
      { what: 'Electric fencing and CCTV', period: '6 months', covers: 'Our installation workmanship.', note: <Link href="/services/security-systems#warranty" className="text-cyan-300 underline">Security warranty details</Link> },
    ],
  },
];

const EXCLUSIONS = [
  'Damage from misuse, accident, flooding, lightning or fire.',
  'Repairs or modifications by anyone other than EmersonEIMS during the warranty period.',
  'Damage from contaminated or wrong fuel, or from running without the scheduled servicing.',
  'Consumables that wear in normal use: filters, oil, belts and similar items.',
];

export default function WarrantyPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Warranty <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">terms</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-300 max-w-3xl mx-auto">
            Two years on every generator we sell, new or used. Six months on motor rewinding and on every other repair and
            service. Equipment such as solar panels, inverters, batteries and cameras also carries its manufacturer&apos;s
            warranty, which we help you claim.
          </p>
        </div>
      </section>

      {GROUPS.map((g) => (
        <section key={g.title} className="py-12 px-4 border-t border-slate-800">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-8">{g.title}</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {g.terms.map((t) => (
                <div key={t.what} className="p-6 bg-slate-900/60 rounded-lg border border-slate-700">
                  <h3 className="text-lg font-semibold text-cyan-400 mb-2">{t.what}</h3>
                  <p className="text-3xl font-bold mb-3">{t.period}</p>
                  <p className="text-gray-300 text-sm">{t.covers}</p>
                  {t.note && <p className="text-sm mt-3">{t.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="py-12 px-4 border-t border-slate-800">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-3xl font-bold mb-6">Manufacturer warranties</h2>
            <p className="text-gray-300">
              Solar panels, inverters, batteries, UPS units, energisers and cameras come with the manufacturer&apos;s own
              warranty. The period depends on the product and is stated on your quotation and the product documents. If a
              covered part fails, we diagnose it, handle the claim with the supplier and fit the replacement.
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-bold mb-6">What the warranty does not cover</h2>
            <ul className="space-y-2 text-gray-300">
              {EXCLUSIONS.map((e) => (
                <li key={e}>• {e}</li>
              ))}
            </ul>
            <p className="text-gray-400 text-sm mt-4">The written warranty issued with your invoice is the governing document.</p>
          </div>
        </div>
      </section>

      <section className="py-12 px-4 border-t border-slate-800 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold mb-8">How to make a claim</h2>
          <ol className="grid md:grid-cols-3 gap-6">
            {[
              ['Call or WhatsApp', 'Call or WhatsApp +254 768 860 665 (24 hours), or email info@emersoneims.com. Give your invoice number and describe the fault.'],
              ['Diagnosis', 'An engineer checks the fault by phone first, then on site or in the workshop, and confirms whether it is covered.'],
              ['Repair', 'Covered faults are repaired at no charge for parts and labour. If something is not covered, you get a quotation before any work starts.'],
            ].map(([t, d], i) => (
              <li key={t} className="p-6 bg-slate-900/60 rounded-lg border border-slate-700">
                <span className="inline-flex w-10 h-10 items-center justify-center rounded-full bg-cyan-500 text-black font-bold mb-3">{i + 1}</span>
                <h3 className="text-lg font-semibold mb-2">{t}</h3>
                <p className="text-gray-300 text-sm">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 px-4 bg-gradient-to-r from-cyan-900 to-blue-900">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Keep your equipment covered and running</h2>
          <p className="text-lg text-gray-200 mb-8">Scheduled servicing keeps the warranty valid and catches faults early.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/maintenance-hub" className="px-6 py-3 bg-white text-cyan-900 font-bold rounded-lg hover:bg-gray-200 transition">Maintenance contracts</Link>
            <Link href="/contact?type=warranty" className="px-6 py-3 border border-white font-bold rounded-lg hover:bg-white/10 transition">Contact us about a warranty</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
