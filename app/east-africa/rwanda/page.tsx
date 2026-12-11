import { Metadata } from 'next';
import SiteEngineeringNotes from '@/components/repair-centre/reference/SiteEngineeringNotes';

export const metadata: Metadata = {
  title: 'Power Solutions Rwanda | Kigali Tech Hub',
  description: 'Reliable generator and power solutions across Rwanda. Kigali data rooms, offices, banks and government facilities. 24/7 support. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/east-africa/rwanda',
  },
};

export default function RwandaPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Powering Africa's</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
              Tech Hub
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Kigali's offices, data rooms, banks and government services need power that keeps running when the grid does not. We size, supply and maintain generators, UPS and solar systems in Rwanda, with site visits arranged from our Kenya team.
          </p>
        </div>
      </section>

      {/* Rwanda Vision 2050 */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Rwanda Vision 2050</h2>

          <div className="p-8 bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-500/30 rounded-lg mb-12">
            <p className="text-lg text-gray-300 mb-6">
              Rwanda's long-term development plan puts digital services at its centre. That depends on:
            </p>
            <ul className="grid md:grid-cols-2 gap-4">
              {[
                '🏭 Uninterrupted power for government datacenters',
                '💻 Continuous power for banks, payment systems and fintech',
                '🌐 Reliable infrastructure for tech companies',
                '📡 5G rollout requiring redundant power systems',
                '🔒 Secure power for cybersecurity operations',
                '♻️ Energy-efficient solutions aligned with climate goals',
              ].map((item, idx) => (
                <li key={idx} className="text-gray-300 flex gap-3">
                  <span className="text-purple-400">{item.split(' ')[0]}</span>
                  <span>{item.substring(item.indexOf(' ') + 1)}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-center text-gray-300">
            Tell us your loads and site and we will size and quote the system.
          </p>
        </div>
      </section>

      {/* Kigali Hub */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: "99.99%" uptime (x3), "BNR-compliant", "ISO 27001 power infrastructure" (an
              information-security certificate we do not hold), "Tier III/IV" (Uptime Institute certifications) and an
              unsourced "50.6% ... Rwanda leads Africa" figure were removed. */}
          <h2 className="text-4xl font-bold mb-12 text-center">Kigali Data Rooms & Offices</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-purple-500/20 rounded-lg">
              <h3 className="text-2xl font-bold text-purple-400 mb-6">Our Kigali Capabilities</h3>
              <ul className="space-y-3">
                {[
                  'Redundant power design for data rooms (N+1, dual feeds)',
                  'N+1 redundant UPS architecture',
                  'Multi-generator synchronization',
                  'Real-time remote monitoring',
                  'Emergency response (time confirmed when you call)',
                  'Test and maintenance records for your auditors',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300 flex gap-3">
                    <span className="text-purple-400 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-purple-500/20 rounded-lg">
              <h3 className="text-2xl font-bold text-purple-400 mb-6">Industries Served</h3>
              <ul className="space-y-3">
                {[
                  '💳 Banking & Financial Services',
                  '🏛️ Government Digital Services',
                  '🌐 Tech Companies & Startups',
                  '📡 Telecom & Mobile Networks',
                  '🏥 Healthcare Systems',
                  '🏫 Education & Universities',
                  '🏢 Commercial Real Estate',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>


      {/* Services in Rwanda */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Our Services in Rwanda</h2>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'Data Room Power Design',
                details: 'N+1 UPS, dual generators, automatic failover, designed around your availability target',
              },
              {
                title: 'Financial Services Power',
                details: 'Redundant power for banks, fintech and payment processors',
              },
              {
                title: 'Government Solutions',
                details: 'Digital services infrastructure, ministry offices, secure facilities',
              },
              {
                title: 'Tech Startup Support',
                details: 'Affordable scalable solutions for companies of all sizes',
              },
              {
                title: '24/7 Emergency Response',
                details: 'Response time confirmed when you call; nationwide support',
              },
              {
                title: 'Remote Monitoring',
                details: 'Alarms sent to your team, planned maintenance',
              },
            ].map((service, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-purple-500/20 rounded-lg">
                <h3 className="text-lg font-bold text-purple-400 mb-2">{service.title}</h3>
                <p className="text-gray-300 text-sm">{service.details}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Rwanda Matters */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Why Reliable Power Matters in Rwanda</h2>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                metric: 'N+1',
                label: 'Redundancy',
                explanation: 'One spare UPS module or generator so a single failure does not drop the load',
              },
              {
                metric: '24/7',
                label: 'Support',
                explanation: 'Emergency response time confirmed when you call',
              },
              {
                metric: 'Vision 2050',
                label: 'Development Goal',
                explanation: 'Tech infrastructure is critical to national development',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-br from-purple-900/20 to-pink-900/20 border border-purple-500/20 rounded-lg text-center">
                <div className="text-4xl font-bold text-purple-400 mb-3">{item.metric}</div>
                <h3 className="text-lg font-bold text-white mb-2">{item.label}</h3>
                <p className="text-gray-300">{item.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Partner with Rwanda's Power Experts</h2>
          <p className="text-lg text-gray-300 mb-10">
            Whether you're a government agency, financial institution, or tech company — we keep Rwanda's digital future running.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20need%20power%20solutions%20in%20Rwanda.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-purple-500 text-purple-400 font-bold rounded-lg hover:bg-purple-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Kigali • All Districts • Emergency Response • Government Compliant • Vision 2050 Ready
          </p>
        </div>
      </section>

      {/* City-link grid (EastAfricaCityLinks) removed 2026-12-04: /<country>/<city> answers 410 Gone (middleware guard 0-T, SEO recovery plan step 2). */}
      <SiteEngineeringNotes region="eastafrica" />
    </div>
  );
}
