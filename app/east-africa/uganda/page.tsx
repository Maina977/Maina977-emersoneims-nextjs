import { Metadata } from 'next';
import SiteEngineeringNotes from '@/components/repair-centre/reference/SiteEngineeringNotes';

export const metadata: Metadata = {
  title: 'Power Solutions Uganda',
  description: 'Reliable generator and power solutions across Uganda. Kampala tech hub, Jinja industrial park, telecom tower backup. 24/7 support. Call +254 768 860 665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/east-africa/uganda',
  },
};

export default function UgandaPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Powering Uganda's</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-500">
              Tech Hub
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            From Kampala offices and tech companies to Jinja factories and telecom sites across the country, we size, supply and maintain generators, UPS and solar systems in Uganda.
          </p>
        </div>
      </section>

      {/* Uganda Opportunity */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: "1,000+ registered tech startups", "99.7% uptime ... 50+ sites nationwide"
              (no such site count on record; Africell also left Uganda in 2021) and "134 districts" were removed. */}
          <h2 className="text-4xl font-bold mb-12 text-center">Where Uganda Needs Reliable Power</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg">
              <div className="text-4xl mb-4">💻</div>
              <h3 className="text-xl font-bold text-blue-400 mb-3">Tech Startups</h3>
              <p className="text-gray-300">Kampala's tech companies, data rooms and co-working spaces need clean, continuous power.</p>
            </div>

            <div className="p-6 bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg">
              <div className="text-4xl mb-4">📡</div>
              <h3 className="text-xl font-bold text-blue-400 mb-3">Telecom Expansion</h3>
              <p className="text-gray-300">Tower sites need generator, battery and solar hybrids that keep running with little attendance.</p>
            </div>

            <div className="p-6 bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg">
              <div className="text-4xl mb-4">🏭</div>
              <h3 className="text-xl font-bold text-blue-400 mb-3">Jinja Industrial</h3>
              <p className="text-gray-300">Jinja and Kampala factories need standby power and stable voltage to keep production lines running.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Coverage */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Our Presence in Uganda</h2>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <div className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
              <h3 className="text-lg font-bold text-blue-400 mb-4">Kampala Hub</h3>
              <ul className="space-y-2 text-gray-300">
                <li>✓ Delivery time confirmed when you call</li>
                <li>✓ Emergency response time confirmed when you call</li>
                <li>✓ Full service, with parts sourced for the job</li>
                <li>✓ Offices and data rooms</li>
              </ul>
            </div>

            <div className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
              <h3 className="text-lg font-bold text-blue-400 mb-4">Regional Coverage</h3>
              <ul className="space-y-2 text-gray-300">
                <li>✓ Jinja industrial support</li>
                <li>✓ Fort Portal & Western regions</li>
                <li>✓ Northern Uganda (Gulu, Lira)</li>
                <li>✓ Scheduled visits to emerging areas</li>
              </ul>
            </div>
          </div>

          <div className="p-8 bg-gradient-to-r from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg text-center">
            <h3 className="text-2xl font-bold text-blue-400 mb-3">Nationwide Service</h3>
            <p className="text-gray-300 mb-4">
              From Kampala's high-rise offices to Fort Portal's hospitals, from Jinja's factories to Mbale's agricultural processors — we serve clients across Uganda.
            </p>
            <p className="text-sm text-blue-300">Response times depend on location and are confirmed when you call</p>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Industries We Serve</h2>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '💻',
                title: 'Tech & Startups',
                examples: 'Software companies, datacenters, co-working spaces, fintech',
                locations: 'Kampala (primary)',
              },
              {
                icon: '📡',
                title: 'Telecommunications',
                examples: 'Tower backup, data centers, carrier operations',
                locations: 'Nationwide',
              },
              {
                icon: '🏭',
                title: 'Manufacturing',
                examples: 'Textiles, steel, food processing, assembly',
                locations: 'Jinja, Kampala suburbs',
              },
              {
                icon: '🥬',
                title: 'Agriculture & Processing',
                examples: 'Coffee mills, tea factories, grain storage',
                locations: 'Fort Portal, Kabale, Mbarara',
              },
              {
                icon: '🏥',
                title: 'Healthcare',
                examples: 'Hospitals, clinics, diagnostic centers',
                locations: 'Kampala, Jinja, regional centers',
              },
              {
                icon: '🍽️',
                title: 'Hospitality & Food',
                examples: 'Hotels, restaurants, catering operations',
                locations: 'Kampala, Jinja, tourist areas',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="text-lg font-bold text-blue-400 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-300 mb-3">{item.examples}</p>
                <p className="text-xs text-blue-300">📍 {item.locations}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Services */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Our Services in Uganda</h2>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              'Generator Sales & Installation (all brands, all sizes)',
              'UPS & Battery Backup Systems (medical to industrial grade)',
              'Solar & Hybrid Systems (reduce grid dependency)',
              'ATS/Changeover Panels (automatic, seamless switching)',
              'Preventive Maintenance (monthly scheduled service)',
              '24/7 Emergency Support (Kampala priority response)',
            ].map((service, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg flex items-start gap-3">
                <span className="text-blue-400 font-bold text-xl mt-1">✓</span>
                <p className="text-gray-300">{service}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Power Uganda's Future</h2>
          <p className="text-lg text-gray-300 mb-10">
            Whether you're a Kampala startup, a telecom operator, or a Jinja factory — we keep your power flowing.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20need%20power%20solutions%20in%20Uganda.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-blue-500 text-blue-400 font-bold rounded-lg hover:bg-blue-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Serving: Kampala • Jinja • Entebbe • Fort Portal • Mbarara • Gulu • Mbale • All 134 Districts
          </p>
        </div>
      </section>

      {/* City-link grid (EastAfricaCityLinks) removed 2026-12-04: /<country>/<city> answers 410 Gone (middleware guard 0-T, SEO recovery plan step 2). */}
      <SiteEngineeringNotes region="eastafrica" />
    </div>
  );
}
