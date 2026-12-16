import SheetSection from '@/components/reference/SheetSection';
import Link from 'next/link';
import { Metadata } from 'next';
import SiteEngineeringNotes from '@/components/repair-centre/reference/SiteEngineeringNotes';

/*
 * Site truth audit 2026-12-06. The version added on 2026-07-24 (0b13e3c3) carried:
 * - a "Safaricom Kenya Case Study" (98.3% -> 99.8% uptime, "KES 23M ROI") with no project or release on record;
 * - "99.7% Network Uptime" as a promise, explained as "less than 9 hours of downtime per year" (99.7% is 26.3 h;
 *   under 9 h is 99.9%);
 * - revenue and penalty figures (KES 100K/hour, KES 50M+/year), package prices, rollout times and an Indian
 *   operator (Jio) on a Kenya page;
 * - grid "voltage regulation (±2%)" (the Kenya Grid Code allows ±6% urban, ±10% rural) and a tower "UPS" where
 *   sites actually run -48 V DC rectifiers and battery strings.
 * Rewritten to the engineering a tower site actually needs; uptime is the owner-confirmed 99.5% on systems we
 * maintain, and prices come on a written quotation.
 */

export const metadata: Metadata = {
  title: 'Telecom Tower Power Solutions',
  description: 'Power for telecom tower sites in Kenya: generators with automatic changeover, -48 V DC rectifier and battery systems, solar hybrids, fuel management and remote alarms. Sized per site, priced on quotation.',
  alternates: {
    canonical: 'https://www.emersoneims.com/industries/telecommunications',
  },
};

const HOURS_PER_YEAR = 8760;
const downtimeHours = (availabilityPct: number) => ((100 - availabilityPct) / 100) * HOURS_PER_YEAR;

export default function TelecomIndustriesPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Telecom Tower Power</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-500">
              Generator, Battery & Solar Hybrids
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            A tower site has to keep transmitting through grid failures, often with nobody on site. We size, install
            and maintain the generators, rectifier and battery systems and solar hybrids that keep it on air.
          </p>
        </div>
      </section>

      {/* Availability */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-6 text-center">What an Uptime Percentage Means</h2>
          <p className="text-gray-300 max-w-3xl mx-auto text-center mb-12">
            Downtime per year = (100% − availability) × 8,760 hours. Small differences in the percentage are large
            differences in hours off air.
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            {[99.5, 99.7, 99.9].map((a) => (
              <div key={a} className="p-8 bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg">
                <h3 className="text-3xl font-bold text-blue-400 mb-4">{a}%</h3>
                <p className="text-gray-300">
                  {downtimeHours(a).toFixed(1)} hours of downtime per year.
                </p>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-400 mt-6 text-center">
            On the systems we maintain we hold 99.5% uptime. Targets for your network are agreed in the contract.
          </p>
        </div>
      </section>

      {/* Architecture */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">How a Tower Site Is Powered</h2>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg p-12">
            <div className="text-center mb-12">
              <h3 className="text-2xl font-bold text-blue-400 mb-4">Three Sources, One DC Bus</h3>
              <p className="text-gray-300 max-w-2xl mx-auto">
                Radio and transmission equipment runs on a nominal -48 V DC supply (the interface is defined in
                ETSI EN 300 132-2). Rectifiers charge the batteries and feed the load; the batteries carry the site the
                instant AC is lost, and the generator or solar takes over the charging.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  layer: 'Grid or Solar',
                  status: 'Primary energy',
                  details: [
                    'Grid supply where available, with surge protection',
                    'Solar array and controller on hybrid sites',
                    'Energy metering and alarms',
                  ],
                },
                {
                  layer: 'Generator',
                  status: 'Starts automatically on grid loss or low battery',
                  details: [
                    'Sized from rectifier input, air conditioning and site loads',
                    'Automatic transfer switch (ATS) and start controller',
                    'Fuel tank sized to the refuelling interval you can support',
                  ],
                },
                {
                  layer: 'Rectifiers & Batteries',
                  status: 'Carries the load with no break',
                  details: [
                    'Modular rectifiers with a spare (N+1) module',
                    'Battery autonomy sized to generator start and refuel risk',
                    'Battery temperature and capacity checks at each visit',
                  ],
                },
              ].map((layer) => (
                <div key={layer.layer} className="p-6 bg-black/50 rounded-lg border border-blue-500/20">
                  <div className="mb-4">
                    <h4 className="text-lg font-bold text-blue-400 mb-1">{layer.layer}</h4>
                    <p className="text-xs text-gray-400">{layer.status}</p>
                  </div>

                  <ul className="space-y-2">
                    {layer.details.map((detail) => (
                      <li key={detail} className="text-sm text-gray-300 flex gap-2">
                        <span className="text-blue-400">✓</span> {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Our Telecom Services</h2>

          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                service: 'Site Survey & Sizing',
                features: [
                  'Load measurement at the DC bus and AC board',
                  'Generator, battery and solar sizing per site',
                  'Fuel use modelled before you commit',
                ],
              },
              {
                service: 'Installation & Commissioning',
                features: [
                  'Generator, ATS and fuel system',
                  'Solar hybrid integration',
                  'Commissioning tests recorded and handed over',
                ],
              },
              {
                service: 'Planned Maintenance',
                features: [
                  'Visit interval set by run hours and site conditions',
                  'Generator service, load test and fuel quality checks',
                  'Battery and rectifier checks',
                ],
              },
              {
                service: 'Emergency Response & Monitoring',
                features: [
                  'Emergency response under 4 hours in the Nairobi metro; elsewhere confirmed when you call',
                  'Fuel level, run hours and alarms sent to your team where the site has a data link',
                  'Response times written into the contract',
                ],
              },
            ].map((service) => (
              <div key={service.service} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-blue-500/20 rounded-lg">
                <h3 className="text-xl font-bold text-blue-400 mb-6">{service.service}</h3>
                <ul className="space-y-1">
                  {service.features.map((feature) => (
                    <li key={feature} className="text-sm text-gray-300 flex gap-2">
                      <span className="text-blue-400">✓</span> {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-400 mt-8 text-center">
            Price, delivery and rollout time are confirmed on a written quotation for your sites.
          </p>
        </div>
      </section>

      <SheetSection id="telecom-engineering" title="Engineering drawings for telecom sites"
        intro="Telecom sites run on 48 V DC batteries, sit on hilltops where lightning is frequent, and often rely on a generator with its own fuel supply. The drawings below show how the battery bank is sized, where surge protection goes and how the day tank keeps the set running between fuel deliveries."
        sheets={['battery', 'spd', 'daytank']} />

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Plan Your Site Power</h2>
          <p className="text-lg text-gray-300 mb-10">
            Send us your site list and loads, and we will size and quote the system.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact?type=telecom"
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Request a Site Survey
            </Link>
            <a
              href="tel:+254768860665"
              className="px-8 py-4 border-2 border-blue-500 text-blue-400 font-bold rounded-lg hover:bg-blue-500/10 transition-all"
            >
              Call: +254 768 860 665
            </a>
          </div>
        </div>
      </section>
      <SiteEngineeringNotes region="kenya" />
    </div>
  );
}
