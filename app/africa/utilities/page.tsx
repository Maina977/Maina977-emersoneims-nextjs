import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Utilities Power Infrastructure',
  description: 'Government utility power systems across Africa. Water treatment plants, grid substations, renewable energy integration. 99.5% uptime on systems we maintain. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/africa/utilities',
  },
};

export default function UtilitiesPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Powering Africa's</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-500">
              Essential Services
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Water, electricity, wastewater: essential services that millions depend on every day. Utilities require backup power infrastructure that's reliable, scalable, and integrated with renewable energy systems.
          </p>
        </div>
      </section>

      {/* Utility Crisis */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: "600M", "Only 45% ... 24/7 power", "KES 50B+", "KES 1T+", installation and
              substation counts per country, "cost reduction 30-50%" and "30-70% renewable penetration" had no source;
              removed. */}
          <h2 className="text-4xl font-bold mb-12 text-center">Why Utilities Need Standby Power</h2>

          <p className="text-center text-gray-300 text-lg">
            When the grid fails, pumping stops, treatment stops and substation protection runs on its batteries. Standby generators, UPS and solar hybrids keep these services running until the supply returns.
          </p>
        </div>
      </section>

      {/* Utility Types */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Utility Power Systems Across Africa</h2>

          <div className="space-y-8">
            {[
              {
                type: 'Water Treatment Plants',
                importance: 'Critical infrastructure (public health)',
                locations: 'Cities and towns, intake and booster stations',
                powerNeeds: 'Sized from pump motors and treatment loads',
                challenge: 'Grid outages = no clean water = public health crisis, water loss, disease risk',
                solution: 'Generator + UPS for control systems + solar integration for cost reduction',
                impact: 'Water keeps flowing during grid failures; solar saving modelled per site',
              },
              {
                type: 'Electrical Grid Substations',
                importance: 'National infrastructure backbone',
                locations: 'Transmission and distribution substations',
                powerNeeds: 'Auxiliary supplies for control, protection and battery charging',
                challenge: 'Substation power loss = cascading blackouts affecting thousands',
                solution: 'Backup generator + UPS for relay systems + automatic failover',
                impact: 'Protection and control stay powered through long outages',
              },
              {
                type: 'Renewable Energy Integration',
                importance: 'Government sustainability goals',
                locations: 'Solar farms, wind projects, hydroelectric facilities',
                powerNeeds: 'Sized from the plant and storage design',
                challenge: 'Solar/wind variability requires storage + grid backup for stability',
                solution: 'Solar+generator+battery hybrid systems + grid synchronization',
                impact: 'Storage and generator support let more solar run without destabilising the supply',
              },
              {
                type: 'Wastewater Treatment',
                importance: 'Environmental & public health',
                locations: 'Major cities and industrial areas',
                powerNeeds: 'Sized from aerators, pumps and process loads',
                challenge: 'Treatment stops during outages: pollution and disease risk',
                solution: 'Dedicated backup generator + treatment process protection',
                impact: 'Treatment continues through grid outages',
              },
            ].map((util, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xl font-bold text-blue-400 mb-4">{util.type}</h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Importance</p>
                        <p className="text-sm text-red-300 font-semibold">{util.importance}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Locations</p>
                        <p className="text-sm text-gray-300">{util.locations}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Power Requirement</p>
                        <p className="text-sm text-blue-300 font-semibold">{util.powerNeeds}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded">
                      <p className="text-xs text-red-400 font-bold mb-2">RISK IF POWER FAILS</p>
                      <p className="text-sm text-red-300">{util.challenge}</p>
                    </div>
                    <div className="bg-black/40 p-4 rounded">
                      <p className="text-xs text-gray-400 font-bold mb-2">SOLUTION</p>
                      <p className="text-sm text-gray-300">{util.solution}</p>
                    </div>
                    <div className="bg-green-900/20 border border-green-500/30 p-4 rounded">
                      <p className="text-xs text-green-400 font-bold mb-1">IMPACT</p>
                      <p className="text-sm text-green-300">{util.impact}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Government Buyer Services */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Utilities-Specific Solutions</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-blue-400 mb-6">Infrastructure & Integration</h3>
              <ul className="space-y-3">
                {[
                  'Multi-site generator networks with central monitoring',
                  'Grid synchronization for reliable solar/wind integration',
                  'Substation control system backup power',
                  'Water treatment plant emergency protocols',
                  'Renewable energy hybrid systems (solar+battery+generator)',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300 flex gap-3">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-8 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
              <h3 className="text-xl font-bold text-blue-400 mb-6">Government Services</h3>
              <ul className="space-y-3">
                {[
                  'Tender documents prepared to the procuring entity\'s requirements',
                  '99.5% uptime on systems we maintain',
                  'Response times written into the contract',
                  'Project management from survey to handover',
                  'Environmental & regulatory compliance',
                ].map((item, idx) => (
                  <li key={idx} className="text-gray-300 flex gap-3">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Power Africa's Essential Services</h2>
          <p className="text-lg text-gray-300 mb-10">
            Water, electricity, wastewater: tell us the site and its loads and we will size and quote the standby power.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20work%20for%20a%20utility%20and%20need%20power%20infrastructure%20solutions.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-blue-500 text-blue-400 font-bold rounded-lg hover:bg-blue-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Water Treatment • Grid Substations • Renewable Integration • Wastewater • All African Utilities
          </p>
        </div>
      </section>
    </div>
  );
}
