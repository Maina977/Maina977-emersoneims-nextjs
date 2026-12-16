import SheetSection from '@/components/reference/SheetSection';
import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Commercial Real Estate Power Solutions',
  description: 'Reliable power infrastructure for office buildings, shopping centers, residential towers, and industrial parks across Kenya. Backup generators, solar integration, energy cost reduction, 24/7 support.',
  alternates: {
    canonical: 'https://www.emersoneims.com/industries/commercial-property',
  },
};

export default function CommercialPropertyIndustriesPage() {
  const solutions = [
    {
      icon: '🏢',
      title: 'Office & Corporate Buildings',
      description: 'Multi-floor office towers requiring uninterrupted power for business continuity',
      power: '200-800 kVA',
      features: [
        '3-phase industrial generator + automatic transfer switch',
        'Rooftop solar (grid saving calculated from roof area and daytime load)',
        'UPS for server rooms and data centers',
        'Smart load shedding (non-critical floors during outages)',
        'Real-time energy monitoring dashboard',
        'Preventive maintenance SLA',
      ],
      applications: 'Office spaces, server rooms, HVAC systems, emergency lighting, elevator backup',
      reliability: '99.5% uptime guarantee, written into the service contract',
      // Site truth audit 2026-12-06: the installed-cost bands sat below the owner's VOLTKA list (200 kVA open = KES 2.8M
      // for the set alone) and the week counts had no source. Prices quote lib/pricing/voltkaConfirmedPrices.ts.
      cost: 'VOLTKA 200 kVA from KES 2,800,000',
      timeline: 'Agreed in the quotation',
      savings: 'Saving modelled for your site before you commit',
    },
    {
      icon: '🛍️',
      title: 'Shopping Centers & Malls',
      description: 'High-footfall retail spaces with critical HVAC, lighting, and security demands',
      power: '300-1200 kVA',
      features: [
        '500-1000 kVA redundant generators',
        'Multi-zone load management (keep retail powered, reduce non-essential zones)',
        'UPS for security systems and access control',
        'Solar + battery storage (reduce grid spikes)',
        'Night-time load optimization (lower fuel consumption)',
        '24/7 monitoring and emergency response',
      ],
      applications: 'Retail shops, food courts, HVAC, security systems, parking lot lighting, elevators',
      reliability: '99.5% uptime guarantee, written into the service contract',
      cost: 'VOLTKA 312 kVA from KES 4,000,000 per set',
      timeline: 'Agreed in the quotation',
      savings: 'Saving modelled for your site before you commit',
    },
    {
      icon: '🏠',
      title: 'Residential Towers & Apartments',
      description: 'Apartment blocks and residential complexes prioritizing tenant comfort and safety',
      power: '150-600 kVA',
      features: [
        '2-3 redundant generators (never leave residents without power)',
        'UPS for emergency lighting, elevators, water pumps',
        'Solar for common areas (balconies, corridors)',
        'Tenant communication system (WhatsApp alerts during outages)',
        'Preventive maintenance (no surprise failures)',
        'Access to backup water tank during power loss',
      ],
      applications: 'Elevators, water pumps, emergency lighting, HVAC, security, common area lighting',
      reliability: '99.5% uptime guarantee, written into the service contract',
      cost: 'VOLTKA 150 kVA from KES 2,300,000',
      timeline: 'Agreed in the quotation',
      savings: 'Saving modelled for your site before you commit',
    },
    {
      icon: '🏭',
      title: 'Industrial Parks & Logistics',
      description: 'Large-footprint industrial estates with manufacturing and warehousing tenants',
      power: '500-2000 kVA',
      features: [
        'Multi-building distribution network (main + secondary backup)',
        'Fuel supply management (bulk storage, delivery schedule)',
        'Tenant billing system (charge by consumption)',
        'Solar canopies on warehouses (saving modelled per site)',
        'Forklift charging stations (powered by hybrid)',
        'Predictive maintenance across all buildings',
      ],
      applications: 'Manufacturing zones, warehousing, office blocks, security, lighting, forklifts',
      reliability: '99.5% uptime guarantee, written into the service contract',
      cost: 'VOLTKA 500 kVA (silent) KES 6,000,000 per set',
      timeline: 'Agreed in the quotation',
      savings: 'Saving modelled for your site before you commit',
    },
  ];


  // Site truth audit 2026-12-06: unevidenced caseStudies array removed (see the note in the page body).

  const benefits = [
    {
      // Site truth audit 2026-12-06: "15-30% of operating costs", "25-50% reduction", "2-3 year ROI" and "20-40% tenant
      // satisfaction improvement" had no source. The 99.5% uptime guarantee is owner-confirmed (2026-10-16) and stays.
      metric: 'Your bills',
      label: 'Energy Cost Review',
      explanation: 'We size solar and load management from 12 months of your bills and the roof area, and show the saving calculation before you commit.',
    },
    {
      metric: '99.5%',
      label: 'Uptime SLA Guarantee',
      explanation: 'Contractual uptime keeps tenants happy, enables premium rent, and protects your reputation.',
    },
    {
      metric: 'Calculated',
      label: 'Payback',
      explanation: 'Simple payback = installed cost ÷ annual saving. We give you both numbers from your own bills, so you can check the result.',
    },
    {
      metric: '24/7',
      label: 'Emergency Support',
      explanation: 'Lifts, water and security restored quickly, with under 4 hours response in the Nairobi metro.',
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            <span className="text-white">Commercial Property Power</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
              Zero Downtime, Maximum ROI
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Office towers, shopping centers, residential complexes, and industrial parks across Kenya depend on reliable power.
            We design energy infrastructure that reduces costs, keeps tenants happy, and protects your investment.
          </p>
        </div>
      </section>

      {/* The Business Case */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Why Property Owners Choose EmersonEIMS</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-red-900/20 border border-red-500/30 rounded-lg">
              <h3 className="text-2xl font-bold text-red-400 mb-4">❌ The Problem</h3>
              <ul className="space-y-3">
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Frequent power cuts = tenant complaints + lease cancellations
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Energy is one of the largest running costs (high bills every month)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Elevator outages, water pump failures damage reputation + vacancy
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> No power optimization = burning money on oversized generators
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-red-400">✗</span> Reactive maintenance = surprise failures during business hours
                </li>
              </ul>
            </div>

            <div className="p-8 bg-green-900/20 border border-green-500/30 rounded-lg">
              <h3 className="text-2xl font-bold text-green-400 mb-4">✓ The EmersonEIMS Solution</h3>
              <ul className="space-y-3">
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Uptime commitment written into the service contract, backed by 24/7 support
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Solar + smart load management, with the saving modelled for your building before you commit
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Redundant systems, so one failure does not leave the building without power
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Preventive maintenance SLA (catch issues before failure)
                </li>
                <li className="flex gap-3 text-gray-300">
                  <span className="text-green-400">✓</span> Tenant satisfaction + premium rent positioning
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Solutions by Property Type */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Power Solutions by Property Type</h2>

          <div className="space-y-8">
            {solutions.map((solution, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-amber-500/20 rounded-lg">
                <div className="flex items-start gap-6 mb-6">
                  <span className="text-4xl">{solution.icon}</span>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-white mb-2">{solution.title}</h3>
                    <p className="text-gray-300">{solution.description}</p>
                  </div>
                  <div className="text-right whitespace-nowrap">
                    <div className="text-sm text-gray-400">Typical Power</div>
                    <div className="text-lg font-bold text-amber-400">{solution.power}</div>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-sm font-bold text-amber-400 mb-2">FEATURES</p>
                    <ul className="space-y-1">
                      {solution.features.map((feature, i) => (
                        <li key={i} className="text-sm text-gray-300 flex gap-2">
                          <span className="text-amber-400">✓</span> {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-400 font-bold mb-1">APPLICATIONS</p>
                        <p className="text-sm text-gray-300">{solution.applications}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold mb-1">UPTIME SLA</p>
                        <p className="text-sm font-bold text-amber-400">{solution.reliability}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-black/40 rounded p-4 space-y-3">
                    <div>
                      <p className="text-xs text-gray-400 font-bold mb-1">Generator price (VOLTKA list, 5 Nov 2026; ex-warehouse, excl. VAT; installation on quotation)</p>
                      <p className="text-lg font-bold text-amber-400">{solution.cost}</p>
                    </div>
                    <div className="border-t border-white/10 pt-3">
                      <p className="text-xs text-gray-400 font-bold mb-1">Timeline</p>
                      <p className="text-sm text-gray-300">{solution.timeline}</p>
                    </div>
                    <div className="border-t border-white/10 pt-3 bg-green-900/20 -mx-4 -mb-4 px-4 py-3 rounded-b">
                      <p className="text-xs text-green-400 font-bold mb-1">TYPICAL SAVINGS</p>
                      <p className="text-sm font-bold text-green-300">{solution.savings}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Business Impact */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">The Financial Impact</h2>

          <div className="grid md:grid-cols-4 gap-6">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-amber-500/20 rounded-lg">
                <div className="text-3xl font-bold text-amber-400 mb-2">{benefit.metric}</div>
                <p className="font-bold text-white mb-3">{benefit.label}</p>
                <p className="text-sm text-gray-300">{benefit.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Site truth audit 2026-12-06: this section showed unnamed "case studies" with uptime, savings and
          outcome figures (added 2026-07-24) that are not in data/caseStudies.ts and have no evidence behind
          them. Removed; the verified, client-named projects are on /case-studies. */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Verified projects</h2>
          <p className="text-gray-300">
            Our published project records name the client and show what was installed. Read them on the{' '}
            <Link href="/case-studies" className="text-amber-400 underline">case studies page</Link>.
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">How We Build Your Power Infrastructure</h2>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              {
                step: '1',
                title: 'Energy Audit',
                details: 'We analyze your building\'s power consumption patterns, peak loads, and historical outages. The load analysis shows where demand can be cut or shifted.',
              },
              {
                step: '2',
                title: 'Design',
                details: 'Custom solution: right-sized generators, solar potential, battery storage, UPS for critical zones. Designed for YOUR building, not generic templates.',
              },
              {
                step: '3',
                title: 'Installation',
                details: 'Professional installation with zero disruption to tenants. Equipment tested. Documentation complete for audits and compliance reviews.',
              },
              {
                step: '4',
                title: 'Maintenance SLA',
                details: 'Preventive maintenance schedule, 24/7 emergency support, predictive alerts, fuel management. We own the uptime risk.',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-amber-500/20 rounded-lg text-center">
                <div className="text-4xl font-bold text-amber-400 mb-3">{item.step}</div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-gray-300">{item.details}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SheetSection id="property-engineering" title="Engineering drawings for property power"
        intro="What sits behind reliable power in an office block, mall or apartment tower: the changeover panel that brings the generator on, surge protection in the boards, the day tank that keeps the set running, and the canopy that keeps it within the noise limits for neighbours. Each drawing comes with the formula and a worked example."
        sheets={['ats', 'spd', 'daytank', 'canopy']} />

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Maximize Your Property's Value</h2>
          <p className="text-lg text-gray-300 mb-10">
            Every day without reliable power costs your business money. Request an energy audit to see how much you could save
            and how much tenant satisfaction you could improve.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact?type=commercial-property"
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-black font-bold rounded-lg hover:scale-105 transition-all"
            >
              Request an Energy Audit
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
