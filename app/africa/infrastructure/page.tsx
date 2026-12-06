import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Infrastructure Power Solutions',
  description: 'Construction site generators, infrastructure project power systems. Roads, dams, ports, airports, railways, telecom towers. Temporary to permanent solutions. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/africa/infrastructure',
  },
};

export default function InfrastructurePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Infrastructure Power</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
              From Construction to Operation
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Africa's infrastructure boom demands power solutions at every stage: from construction cranes to operational facilities. Roads, dams, ports, airports, railways, telecom towers — every megaproject depends on reliable power.
          </p>
        </div>
      </section>

      {/* The Boom */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: three headline boxes ("KES 1T+" annual investment, "100+" projects,
              "KES 200M-2B" per project) had no source and were removed. Each project is sized from its own load schedule. */}
          <h2 className="text-4xl font-bold mb-12 text-center">Two Power Phases on Every Project</h2>

          <p className="text-center text-gray-300 text-lg">
            Every infrastructure project has 2 power phases: temporary (construction) and permanent (operations). We handle both.
          </p>
        </div>
      </section>

      {/* Project Types */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Infrastructure Projects Across Africa</h2>

          <div className="space-y-8">
            {[
              {
                project: 'Roads & Highways',
                examples: 'Lane expansion, bridge construction, toll infrastructure',
                locations: 'Pan-Africa (Chinese-funded, bilateral, local)',
                phases: {
                  construction: 'Mobile sets for camps, batching plants and site lighting',
                  operation: 'Standby power for toll plazas and traffic systems',
                },
                challenge: 'Construction sites move; toll and traffic systems cannot stop when the grid fails',
                solution: 'Mobile generators for construction phase, permanent UPS+generator for operations',
                roi: 'Rating, run hours and fuel cost worked out from your load schedule before you commit',
              },
              {
                project: 'Hydroelectric Dams',
                examples: 'Mega-dam projects (Grand Renaissance, Kariba expansion)',
                locations: 'Ethiopia, Zimbabwe, Congo, Kenya, Tanzania',
                phases: {
                  construction: 'Site power for crushers, pumps, workshops and camps',
                  operation: 'Standby and black-start support for station auxiliaries',
                },
                challenge: 'Remote locations, large motor loads, construction timeline pressure',
                solution: 'Multi-site generator network, remote monitoring, fuel logistics',
                roi: 'Rating, run hours and fuel cost worked out from your load schedule before you commit',
              },
              {
                project: 'Ports & Harbors',
                examples: 'Port facility expansion, container terminal automation',
                locations: 'Djibouti, Mombasa, Dar es Salaam, Lagos, Port Louis',
                phases: {
                  construction: 'Site power during berth and terminal works',
                  operation: 'Standby power for reefers, cranes auxiliaries, IT and lighting',
                },
                challenge: 'Shipping schedules are unforgiving; reefer containers and terminal IT cannot lose power',
                solution: 'Enterprise backup power + automation systems + emergency protocols',
                roi: 'Rating, run hours and fuel cost worked out from your load schedule before you commit',
              },
              {
                project: 'Airports & Air Transport',
                examples: 'Terminal expansion, runway extension, aviation infrastructure',
                locations: 'Major African hubs (Addis Ababa, Cairo, Lagos, Johannesburg)',
                phases: {
                  construction: 'Site power during terminal and runway works',
                  operation: 'Standby power for terminal, IT and airfield systems',
                },
                challenge: 'Airfield lighting and navigation systems have short changeover limits set by the aviation authority',
                solution: 'Redundant generator and UPS arrangements designed to the changeover times your aviation authority sets',
                roi: 'Rating, run hours and fuel cost worked out from your load schedule before you commit',
              },
              {
                project: 'Railways & Transit',
                examples: 'Rail line construction, station infrastructure, signal systems',
                locations: 'Standard Gauge Railway networks (Kenya, Uganda, Tanzania)',
                phases: {
                  construction: 'Site power along the line and at station works',
                  operation: 'Standby power for stations, control centres and signalling',
                },
                challenge: 'Railway operations sensitive to power fluctuations, safety-critical',
                solution: 'Signaling system UPS + generator + automated failover',
                roi: 'Rating, run hours and fuel cost worked out from your load schedule before you commit',
              },
              {
                project: 'Telecom Tower Networks',
                examples: '5G rollout, tower densification, backhaul infrastructure',
                locations: 'Nationwide (every country)',
                phases: {
                  construction: 'Small mobile sets during tower build',
                  operation: 'Generator, battery and solar hybrids per site',
                },
                challenge: 'Rapid deployment, operator uptime targets, many sites',
                solution: 'Standardized generator kits, bulk deployment, centralized monitoring',
                roi: 'Fuel and battery cost per site modelled before you commit',
              },
            ].map((proj, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-indigo-500/20 rounded-lg">
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-indigo-400 mb-2">{proj.project}</h3>
                  <p className="text-sm text-gray-300">{proj.examples}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-400 font-bold">Locations</p>
                      <p className="text-sm text-gray-300">{proj.locations}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400 font-bold mb-2">Power Phases</p>
                      <div className="space-y-1 text-sm">
                        <p className="text-gray-300"><span className="text-indigo-400 font-bold">Construction:</span> {proj.phases.construction}</p>
                        <p className="text-gray-300"><span className="text-indigo-400 font-bold">Operation:</span> {proj.phases.operation}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400 font-bold mb-1">Challenge</p>
                      <p className="text-sm text-gray-300">{proj.challenge}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-black/40 p-4 rounded">
                      <p className="text-xs text-gray-400 font-bold mb-2">SOLUTION</p>
                      <p className="text-sm text-gray-300">{proj.solution}</p>
                    </div>
                    <div className="bg-green-900/20 border border-green-500/30 p-4 rounded">
                      <p className="text-xs text-green-400 font-bold mb-1">COST CASE</p>
                      <p className="text-sm text-green-300">{proj.roi}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Contact */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Power Africa's Infrastructure Boom</h2>
          <p className="text-lg text-gray-300 mb-10">
            From construction site to operational facility — every infrastructure project needs reliable power at every stage.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20work%20on%20an%20infrastructure%20project%20and%20need%20power%20solutions.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-indigo-500 text-indigo-400 font-bold rounded-lg hover:bg-indigo-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Construction • Dams • Ports • Airports • Railways • Telecom Networks • All Megaprojects
          </p>
        </div>
      </section>
    </div>
  );
}
