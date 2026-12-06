import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mining Power Solutions Africa',
  description: 'Industrial power for African mining operations. Gold, diamonds, cobalt, lithium extraction. Generators, UPS, solar, remote monitoring. 99.5% uptime on systems we maintain. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/africa/mining',
  },
};

export default function MiningPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Mining Power</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-600">
              Power That Keeps Mines Running
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            On a mine, a power failure stops extraction and processing and can put ventilation and pumping at risk. We size, supply and maintain the generators, UPS and solar hybrids that keep the site running, with 99.5% uptime on the systems we maintain.
          </p>
        </div>
      </section>

      {/* The Opportunity */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: "30% of world's minerals", "KES 5T+", "KES 50M-500M per site", outage
              counts, KES loss figures, kVA bands and ROI months ("3-4 month ROI", "zero-loss guarantee") had no
              source; removed. Savings are modelled per site before the client commits. */}
          <h2 className="text-4xl font-bold mb-12 text-center">How a Mine Power System Is Sized</h2>

          <p className="text-center text-gray-300 text-lg">
            We start from your load schedule: crushers, mills, pumps, ventilation, camp and workshop. Large motor starts set the generator size as much as running load does, so we check the voltage dip on every big start before choosing sets.
          </p>
        </div>
      </section>

      {/* Mining Types & Power Needs */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Mining Operations Across Africa</h2>

          <div className="space-y-8">
            {[
              {
                type: 'Gold Mining',
                locations: 'South Africa, Ghana, Mali, Tanzania, Zimbabwe',
                power: 'Prime-rated, 24/7 continuous',
                challenges: 'Weak or absent grid; processing halts when power stops',
                solution: 'Paralleled generator sets + solar hybrid where it pays + remote monitoring',
                roi: 'Fuel saving and payback modelled from your load profile before you commit',
              },
              {
                type: 'Diamond Mining',
                locations: 'Botswana, DRC, South Africa',
                power: 'Variable with shift operations',
                challenges: 'Processing equipment needs stable voltage; surges damage electronics',
                solution: 'UPS + stabilized generator + harmonic filtering',
                roi: 'Fuel saving and payback modelled from your load profile before you commit',
              },
              {
                type: 'Cobalt & Copper',
                locations: 'DRC, Zambia, Zimbabwe',
                power: 'High continuous load for processing',
                challenges: 'Processing and electrowinning need uninterrupted power',
                solution: 'Redundant (N+1) generator plant + solar hybrid + planned maintenance',
                roi: 'Fuel saving and payback modelled from your load profile before you commit',
              },
              {
                type: 'Lithium & Rare Earths',
                locations: 'DRC, Zimbabwe (emerging deposits)',
                power: 'Sized from the plant load',
                challenges: 'Process control equipment is sensitive to voltage fluctuations',
                solution: 'Industrial UPS + generator + remote monitoring',
                roi: 'Fuel saving and payback modelled from your load profile before you commit',
              },
            ].map((mine, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-yellow-500/20 rounded-lg">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xl font-bold text-yellow-400 mb-4">{mine.type}</h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-400 font-bold mb-1">Locations</p>
                        <p className="text-sm text-gray-300">{mine.locations}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold mb-1">Power Requirement</p>
                        <p className="text-sm text-yellow-300 font-semibold">{mine.power}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold mb-1">Challenge</p>
                        <p className="text-sm text-gray-300">{mine.challenges}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-black/40 p-4 rounded">
                      <p className="text-xs text-gray-400 font-bold mb-2">SOLUTION</p>
                      <p className="text-sm text-gray-300">{mine.solution}</p>
                    </div>
                    <div className="bg-green-900/20 border border-green-500/30 p-4 rounded">
                      <p className="text-xs text-green-400 font-bold mb-1">COST CASE</p>
                      <p className="text-sm text-green-300">{mine.roi}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Services for Mining */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Mining-Specific Power Solutions</h2>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                service: 'Heavy-Duty Generators',
                features: 'New VOLTKA sets up to 3000 kVA each, prime-rated for continuous running, paralleled for larger plants',
              },
              {
                service: 'Industrial UPS Systems',
                features: 'Online double-conversion UPS (no transfer break) for control and safety systems',
              },
              {
                service: 'Solar Hybrid Systems',
                features: 'Solar and battery with the generator; fuel saving modelled for your site',
              },
              {
                service: 'Remote Monitoring',
                features: 'Fuel level, run hours, temperatures and alarms sent to your team where the site has a data link',
              },
              {
                service: 'Fuel Logistics',
                features: 'Bulk tank management, consumption tracking and delivery planning',
              },
              {
                service: 'Maintenance & Support',
                features: '24/7 emergency response, 99.5% uptime on systems we maintain, planned maintenance',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-yellow-500/20 rounded-lg">
                <h3 className="text-lg font-bold text-yellow-400 mb-3">{item.service}</h3>
                <p className="text-sm text-gray-300">{item.features}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Power Your Mining Operation</h2>
          <p className="text-lg text-gray-300 mb-10">
            From exploration to processing to export — every stage of mining depends on reliable power. We keep your operation running, profitable, and on schedule.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-600 text-black font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20operate%20a%20mining%20site%20and%20need%20power%20solutions.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-yellow-500 text-yellow-400 font-bold rounded-lg hover:bg-yellow-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Gold • Diamonds • Cobalt • Copper • Lithium • All Mining Operations • All African Countries
          </p>
        </div>
      </section>
    </div>
  );
}
