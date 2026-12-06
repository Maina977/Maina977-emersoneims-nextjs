import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Agro-Industrial Power Solutions',
  description: 'Power solutions for African agricultural processing and export. Coffee mills, cocoa processing, tea factories, grain storage. Sized from your load schedule. Call +254768860665.',
  alternates: {
    canonical: 'https://www.emersoneims.com/africa/agro-industrial',
  },
};

export default function AgroIndustrialPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-white">Agricultural Export</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">
              Power for Processing & Cold Chain
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Coffee, cocoa, tea, flowers, grains: processing plants and cold stores lose product when the power fails. We size, supply and maintain the generators, UPS and solar systems that keep them running.
          </p>
        </div>
      </section>

      {/* The Opportunity */}
      <section className="py-20 px-4 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          {/* Site truth audit 2026-12-06: "KES 200B+", "40M" families, "KES 50M-200M" per facility, export values and
              world rankings per commodity, kVA bands and price-premium / yield percentages had no source; removed. */}
          <h2 className="text-4xl font-bold mb-12 text-center">Why Processing Plants Need Reliable Power</h2>

          <p className="text-center text-gray-300 text-lg">
            Agricultural processing is competitive. Power reliability separates export-grade facilities from local operations.
          </p>
        </div>
      </section>

      {/* Commodities */}
      <section className="py-20 px-4 bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center">Major Agricultural Commodities</h2>

          <div className="space-y-8">
            {[
              {
                commodity: 'Coffee',
                regions: 'Ethiopia, Kenya, Uganda, Rwanda, Cameroon',
                export: 'Wet mills, dry mills, roasters',
                process: 'Pulping, fermentation, drying, roasting, packaging',
                power: 'Sized for harvest-season peak load',
                challenge: 'Seasonal harvest peaks requiring 24/7 operations for 4-6 months',
                solution: 'Generators sized for peak harvest demand, solar for base load, fuel logistics',
                roi: 'Generator and solar running cost modelled for your mill before you commit',
              },
              {
                commodity: 'Cocoa',
                regions: 'Ivory Coast, Ghana, Cameroon, Nigeria',
                export: 'Fermentaries, dryers, processing plants',
                process: 'Fermentation pods, drying, roasting, processing',
                power: 'Continuous; sized from dryer and process loads',
                challenge: 'Fermentation timing critical, temperature control essential',
                solution: 'UPS for temperature monitoring, generator for continuous drying',
                roi: 'Generator and solar running cost modelled for your plant before you commit',
              },
              {
                commodity: 'Tea',
                regions: 'Kenya, Uganda, Tanzania, Malawi, Rwanda',
                export: 'Tea factories',
                process: 'Withering, rolling, fermentation, drying, sorting, packaging',
                power: 'Sized from withering fans, rollers and dryers',
                challenge: 'Withering & rolling highly temperature/time sensitive',
                solution: 'Precise power control + UPS for critical processes + backup generators',
                roi: 'Generator and solar running cost modelled for your factory before you commit',
              },
              {
                commodity: 'Flowers & Horticulture',
                regions: 'Kenya, Uganda, Tanzania, Ethiopia',
                export: 'Farms, pack-houses, cold stores',
                process: 'Greenhouse climate control, refrigeration, packaging',
                power: '24/7 year-round; sized from cold rooms and climate control',
                challenge: 'Cold chain maintenance non-negotiable, climate control precision',
                solution: 'Dedicated cold room generators + solar for daytime loads + UPS',
                roi: 'Generator and solar running cost modelled for your farm before you commit',
              },
              {
                commodity: 'Grains & Pulses',
                regions: 'Ethiopia, Kenya, Uganda, Tanzania, Malawi',
                export: 'Mills, dryers, stores',
                process: 'Milling, drying, sorting, packaging for export',
                power: 'Variable; sized from mill and dryer motors',
                challenge: 'Grain spoilage from moisture, pest infestation during storage',
                solution: 'Drying equipment power + climate control + storage monitoring',
                roi: 'Generator and solar running cost modelled for your store before you commit',
              },
            ].map((commodity, idx) => (
              <div key={idx} className="p-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 border border-green-500/20 rounded-lg">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xl font-bold text-green-400 mb-4">{commodity.commodity}</h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Regions</p>
                        <p className="text-sm text-gray-300">{commodity.regions}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Facilities</p>
                        <p className="text-sm text-green-300 font-semibold">{commodity.export}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold">Processing</p>
                        <p className="text-sm text-gray-300">{commodity.process}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-400 font-bold">Power Requirement</p>
                      <p className="text-sm text-green-300 font-semibold">{commodity.power}</p>
                    </div>
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded">
                      <p className="text-xs text-red-400 font-bold mb-2">Challenge</p>
                      <p className="text-sm text-red-300">{commodity.challenge}</p>
                    </div>
                    <div className="bg-black/40 p-4 rounded">
                      <p className="text-xs text-gray-400 font-bold mb-2">Solution</p>
                      <p className="text-sm text-gray-300">{commodity.solution}</p>
                    </div>
                    <div className="bg-green-900/20 border border-green-500/30 p-3 rounded">
                      <p className="text-xs text-green-400 font-bold mb-1">COST CASE</p>
                      <p className="text-sm text-green-300">{commodity.roi}</p>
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
          <h2 className="text-4xl font-bold mb-6">Power Africa's Agricultural Exports</h2>
          <p className="text-lg text-gray-300 mb-10">
            Coffee, cocoa, tea, flowers, grains: tell us your loads and site and we will size and quote the system.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-lg hover:scale-105 transition-all"
            >
              Call: +254 768 860 665
            </a>
            <a
              href="https://wa.me/254768860665?text=Hi%20EmersonEIMS%2C%20I%20operate%20an%20agricultural%20processing%20facility%20and%20need%20power%20solutions.%20Please%20contact%20me."
              className="px-8 py-4 border-2 border-green-500 text-green-400 font-bold rounded-lg hover:bg-green-500/10 transition-all"
            >
              WhatsApp Us
            </a>
          </div>

          <p className="text-sm text-gray-400 mt-8">
            Coffee • Cocoa • Tea • Flowers • Grains • All Agricultural Commodities • All Processing Facilities
          </p>
        </div>
      </section>
    </div>
  );
}
