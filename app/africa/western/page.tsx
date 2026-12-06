import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Power Solutions West Africa',
  description: 'Industrial power across West Africa. Nigeria oil & gas hub, Ghana gold & cocoa, Ivory Coast agro-exports. Generators, UPS and solar hybrids sized for each site. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/africa/western',
  },
};

export default function WesternAfricaPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">West Africa's</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-600">
              Oil, Mining & Agro Power
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Nigeria (oil and gas), Ghana and Mali (gold), Ivory Coast (cocoa), Senegal (ports). Mining, refining and agricultural exports all depend on power that keeps running when the grid does not.
          </p>
        </div>
      </section>

      {/* Regional Opportunity */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: KES sector values per country and industry, "2M+ barrels/day", "500+ tonnes/year"
              (wrong for Ghana), "40% of world's cocoa", kVA bands, "Mega-scale generators (up to 10 MW+)" and an internal
              market-entry strategy ("Entry Approach", "Ready to license local integrators") had no source or were not
              customer information; replaced. */}
          <h2 className="text-4xl font-bold mb-12 text-center">West Africa at a Glance</h2>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              {
                country: '🇳🇬 Nigeria',
                focus: 'Oil & gas',
                value: 'Upstream sites, refineries, industry',
                status: 'Unreliable grid supply',
              },
              {
                country: '🇬🇭 Ghana',
                focus: 'Gold & cocoa',
                value: 'Mines and processing plants',
                status: 'Remote mine sites',
              },
              {
                country: '🇨🇮 Ivory Coast',
                focus: 'Cocoa processing & export',
                value: 'Processing and storage',
                status: 'Seasonal peak loads',
              },
              {
                country: '🇸🇳 Senegal',
                focus: 'Port & infrastructure',
                value: 'Port and logistics sites',
                status: 'Continuous operations',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
                <h3 className="text-lg font-bold text-red-400 mb-3">{item.country}</h3>
                <p className="text-sm text-gray-300 mb-3">{item.focus}</p>
                <p className="text-xs text-red-300 font-semibold mb-2">{item.value}</p>
                <p className="text-xs text-gray-400">{item.status}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-8 bg-gradient-to-r from-red-900/30 to-orange-900/30 border border-red-500/20 rounded-lg">
            <h3 className="text-2xl font-bold text-red-400 mb-4">What Power Has to Do Here</h3>
            <ul className="grid md:grid-cols-2 gap-4">
              {[
                '🛢️ Keep oil and gas sites running far from the grid',
                '⛏️ Start large mine motors without collapsing the site voltage',
                '🌰 Carry processing plants through seasonal peak loads',
                '📦 Keep ports, cold stores and IT running through outages',
                '⚡ Protect control systems with UPS and surge protection',
                '💼 Plan fuel and parts logistics for remote sites',
              ].map((item, idx) => (
                <li key={idx} className="text-gray-300 flex gap-3">
                  <span>{item.split(' ')[0]}</span>
                  <span>{item.substring(item.indexOf(' ') + 1)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Key Industries */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Primary Industries</h2>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '🛢️',
                title: 'Oil & Gas (Nigeria)',
                scale: 'Large multi-set plants',
                priority: '🔴 Critical',
                opportunity: 'Redundant prime power and UPS for control systems',
              },
              {
                icon: '⛏️',
                title: 'Gold Mining (Ghana, Mali)',
                scale: 'Large prime-power plants',
                priority: '🟠 High',
                opportunity: 'Paralleled sets sized for motor starting, solar hybrid where it pays',
              },
              {
                icon: '🌰',
                title: 'Cocoa Processing (Ivory Coast)',
                scale: 'Medium standby and prime sets',
                priority: '🟡 Growing',
                opportunity: 'Sets sized for harvest-season peaks',
              },
              {
                icon: '📦',
                title: 'Ports & Trade',
                scale: 'Large standby plants',
                priority: '🟠 High',
                opportunity: 'Standby power for reefers, IT and lighting',
              },
              {
                icon: '🏭',
                title: 'Manufacturing & Refining',
                scale: 'Industrial standby plants',
                priority: '🟡 Growing',
                opportunity: 'Standby power, power factor and voltage quality',
              },
              {
                icon: '🌾',
                title: 'Agriculture & Export',
                scale: 'Small to medium sets',
                priority: '🟡 Growing',
                opportunity: 'Cold rooms, dryers and pumps on generator or solar',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="text-lg font-bold text-red-400 mb-2">{item.title}</h3>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-300"><span className="font-bold">Scale:</span> {item.scale}</p>
                  <p className="text-gray-300"><span className="font-bold">Priority:</span> {item.priority}</p>
                  <p className="text-yellow-300"><span className="font-bold">Typical system:</span> {item.opportunity}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Market Strategy */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">How We Work in West Africa</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-red-400 mb-6">What We Do</h3>
              <ul className="space-y-4">
                {[
                  'Site survey and load schedule review',
                  'Generator, UPS and solar hybrid sizing',
                  'Supply, installation and commissioning',
                  'Planned maintenance and emergency response',
                  'Price, delivery and response times on a written quotation',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300 flex gap-3">
                    <span className="text-red-400 font-bold">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-red-400 mb-6">Why Work With Us</h3>
              <ul className="space-y-4">
                {[
                  'Engineers based in Kenya, working across East Africa',
                  '24/7 emergency support',
                  'Systems sized to the load, not oversized',
                  'New VOLTKA sets 10 to 3000 kVA; servicing for all major makes',
                  '2-year warranty on every generator we sell',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300 flex gap-3">
                    <span className="text-red-400 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">West Africa Capabilities</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-red-400 mb-6">Equipment</h3>
              <ul className="space-y-3 text-gray-300">
                <li>✓ Synchronised multi-set generator plants</li>
                <li>✓ Oil & gas specialized systems</li>
                <li>✓ Mining industrial power</li>
                <li>✓ Port & export infrastructure</li>
                <li>✓ Remote & mobile solutions</li>
              </ul>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-red-400 mb-6">Services</h3>
              <ul className="space-y-3 text-gray-300">
                <li>✓ Multi-site coordination</li>
                <li>✓ 99.5% uptime on systems we maintain</li>
                <li>✓ 24/7 emergency response</li>
                <li>✓ Fuel & logistics management</li>
                <li>✓ Remote monitoring systems</li>
              </ul>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-red-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-red-400 mb-6">Handover</h3>
              <ul className="space-y-3 text-gray-300">
                <li>✓ Commissioning tests recorded</li>
                <li>✓ Operator training on site</li>
                <li>✓ Drawings and manuals handed over</li>
                <li>✓ Maintenance schedule agreed</li>
                <li>✓ Spare parts list for the site</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Power West Africa's Growth</h2>
          <p className="text-lg text-gray-300 mb-10">
            Oil, gold, cocoa, ports — West Africa's industries need reliable power partners. We're ready to power your operation.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-red-500 to-orange-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20operate%20in%20West%20Africa%20and%20need%20industrial%20power%20solutions.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-red-500 text-red-400 font-bold rounded-lg hover:bg-red-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Nigeria • Ghana • Ivory Coast • Senegal • Mali • Burkina Faso • Guinea • Liberia • Sierra Leone
          </p>
        </div>
      </section>
    </div>
  );
}
