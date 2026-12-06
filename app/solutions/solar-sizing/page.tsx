'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CinematicHeroImage from "@/components/hero/CinematicHeroImage";
import UnifiedCTA from "@/components/cta/UnifiedCTA";
import B2BCommercialBand from '@/components/b2b/B2BCommercialBand';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';
import SolarSizingEngineeringDeepDive from '@/components/solutions/SolarSizingEngineeringDeepDive';
import { GUIDE_EXAMPLES, EXAMPLE_SYSTEM_TYPE, EXAMPLE_BASIS_NOTE, NAIROBI_PSH, NAIROBI_PSH_CLOUDIEST, GUIDE_PR, EXAMPLE_DOD, EXAMPLE_EFF, pvKwp, moduleCount, batteryAh, batteryBank } from '@/lib/solar/sizingGuide';
// LiFePO4 price: Kenya market price reference row C4 (owner-approved 2026-11-29),
// client-safe subset. Lead-acid has no sourced row: "Request a quotation".
import { priced } from '@/lib/pricing/marketRowsSolar';
import { rangeText, vatText, citation, MARKET_PRICE_LABEL, REQUEST_A_QUOTATION } from '@/lib/pricing/marketCore';

const C4 = priced('C4');
const C4_TEXT = `${rangeText(C4)} per kWh (${C4.label})`;
const C4_NOTE = `${MARKET_PRICE_LABEL} ${vatText(C4)} Source: ${citation(C4)} (market reference C4).`;

// Worked examples, computed (2026-12-06 audit C8: "784 Ah → 4 × 200 Ah batteries" was 4x too small).
const PANEL_EX = { kwp: pvKwp(10, NAIROBI_PSH), offGridKwp: pvKwp(10, NAIROBI_PSH_CLOUDIEST) };
const PANEL_EX_MODULES = moduleCount(PANEL_EX.kwp, 550);
const PANEL_EX_OFFGRID_MODULES = moduleCount(PANEL_EX.offGridKwp, 550);
const BATT_EX_AH = batteryAh(8, 2, 0.5, 48, 0.85);
const BATT_EX_BANK = batteryBank(BATT_EX_AH, 200, 12, 48)!;

// =====================================================
// COMPREHENSIVE SOLAR SIZING SOLUTIONS HUB
// Load Calculation, System Design & Battery Sizing
// =====================================================

const SIZING_TABS = [
  { id: 'load', label: '📊 Load Analysis', color: 'blue' },
  { id: 'panels', label: '☀️ Panel Sizing', color: 'yellow' },
  { id: 'batteries', label: '🔋 Battery Sizing', color: 'purple' },
  { id: 'inverter', label: '📟 Inverter Selection', color: 'green' },
  { id: 'examples', label: '🏠 Design Examples', color: 'amber' },
];

// COMMON APPLIANCE LOADS
const COMMON_LOADS = [
  { category: 'Lighting', items: [
    { name: 'LED Bulb (9W)', watts: 9, hours: 6 },
    { name: 'LED Bulb (15W)', watts: 15, hours: 6 },
    { name: 'CFL Bulb (20W)', watts: 20, hours: 6 },
    { name: 'Fluorescent Tube (36W)', watts: 36, hours: 8 },
    { name: 'LED Floodlight (50W)', watts: 50, hours: 8 },
    { name: 'Security Light (100W)', watts: 100, hours: 12 },
  ]},
  { category: 'Entertainment', items: [
    { name: 'LED TV 32"', watts: 50, hours: 5 },
    { name: 'LED TV 43"', watts: 80, hours: 5 },
    { name: 'LED TV 55"', watts: 120, hours: 5 },
    { name: 'Satellite Decoder', watts: 25, hours: 8 },
    { name: 'WiFi Router', watts: 10, hours: 24 },
    { name: 'Sound System', watts: 100, hours: 4 },
    { name: 'Gaming Console', watts: 150, hours: 3 },
  ]},
  { category: 'Kitchen', items: [
    { name: 'Refrigerator (Small)', watts: 100, hours: 8 },
    { name: 'Refrigerator (Medium)', watts: 150, hours: 8 },
    { name: 'Refrigerator (Large)', watts: 200, hours: 8 },
    { name: 'Freezer (Chest)', watts: 80, hours: 8 },
    { name: 'Microwave', watts: 1200, hours: 0.3 },
    { name: 'Electric Kettle', watts: 2000, hours: 0.2 },
    { name: 'Blender', watts: 400, hours: 0.1 },
    { name: 'Toaster', watts: 800, hours: 0.1 },
  ]},
  { category: 'Office', items: [
    { name: 'Laptop', watts: 50, hours: 8 },
    { name: 'Desktop Computer', watts: 150, hours: 8 },
    { name: 'Monitor (24")', watts: 30, hours: 8 },
    { name: 'Printer (Inkjet)', watts: 50, hours: 0.5 },
    { name: 'Printer (Laser)', watts: 500, hours: 0.2 },
    { name: 'Phone Charger', watts: 10, hours: 3 },
  ]},
  { category: 'Cooling/Heating', items: [
    { name: 'Ceiling Fan', watts: 75, hours: 8 },
    { name: 'Standing Fan', watts: 50, hours: 8 },
    { name: 'AC (9000 BTU)', watts: 900, hours: 8 },
    { name: 'AC (12000 BTU)', watts: 1200, hours: 8 },
    { name: 'AC (18000 BTU)', watts: 1800, hours: 8 },
    { name: 'AC (24000 BTU)', watts: 2500, hours: 8 },
    { name: 'Water Heater (Instant)', watts: 3500, hours: 0.5 },
  ]},
  { category: 'Other', items: [
    { name: 'Water Pump (0.5HP)', watts: 370, hours: 2 },
    { name: 'Water Pump (1HP)', watts: 750, hours: 2 },
    { name: 'Washing Machine', watts: 500, hours: 1 },
    { name: 'Iron', watts: 1000, hours: 0.5 },
    { name: 'Vacuum Cleaner', watts: 1200, hours: 0.3 },
    { name: 'Security System', watts: 20, hours: 24 },
    { name: 'CCTV System (4 cameras)', watts: 50, hours: 24 },
  ]},
];

// PANEL SPECIFICATIONS
const PANEL_SPECS = [
  {
    type: 'Monocrystalline',
    efficiency: '20-23%',
    tempCoeff: '-0.35%/°C',
    warranty: '25-30 years',
    bestFor: 'Limited space, high efficiency needs',
    priceRange: 'Premium',
    sizes: ['400W', '450W', '500W', '550W'],
    pros: ['Highest efficiency', 'Best low-light performance', 'Longest lifespan'],
    cons: ['Higher cost', 'Performance drops in high heat'],
  },
  {
    type: 'Polycrystalline',
    efficiency: '16-18%',
    tempCoeff: '-0.40%/°C',
    warranty: '20-25 years',
    bestFor: 'Budget installations with adequate space',
    priceRange: 'Mid-range',
    sizes: ['330W', '340W', '350W'],
    pros: ['Lower cost', 'Good efficiency', 'Proven technology'],
    cons: ['Lower efficiency', 'More space needed', 'Heat sensitivity'],
  },
  {
    type: 'Thin Film',
    efficiency: '10-13%',
    tempCoeff: '-0.20%/°C',
    warranty: '10-20 years',
    bestFor: 'Hot climates, flexible mounting',
    priceRange: 'Budget',
    sizes: ['100W', '150W', '200W'],
    pros: ['Best heat tolerance', 'Flexible options', 'Works in low light'],
    cons: ['Lowest efficiency', 'Most space needed', 'Shorter lifespan'],
  },
  {
    type: 'Bifacial',
    efficiency: '20-25%',
    tempCoeff: '-0.35%/°C',
    warranty: '25-30 years',
    bestFor: 'Ground mounts, reflective surfaces',
    priceRange: 'Premium+',
    sizes: ['450W', '500W', '550W', '600W'],
    pros: ['Extra yield from the rear face (gain depends on ground reflectance and mounting height; see the datasheet bifaciality factor)', 'Glass-glass construction on most models'],
    cons: ['Needs proper mounting', 'Higher cost', 'Needs reflective ground'],
  },
];

// BATTERY TYPES
const BATTERY_TYPES = [
  {
    type: 'Lead-Acid (Flooded)',
    dod: '50%',
    cycles: '500-800',
    life: '3-5 years',
    efficiency: '80%',
    maintenance: 'High (water top-up)',
    cost: null,
    pros: ['Lowest upfront cost', 'Easy to source', 'Recyclable'],
    cons: ['Shortest life', 'Heavy', 'Requires maintenance', 'Off-gassing'],
  },
  {
    type: 'Lead-Acid (AGM)',
    dod: '50%',
    cycles: '800-1200',
    life: '4-7 years',
    efficiency: '85%',
    maintenance: 'None',
    cost: null,
    pros: ['Maintenance-free', 'Sealed', 'Better cycle life'],
    cons: ['Higher cost than flooded', 'Still heavy', 'Temperature sensitive'],
  },
  {
    type: 'Lead-Acid (Gel)',
    dod: '60%',
    cycles: '1000-1500',
    life: '5-8 years',
    efficiency: '85%',
    maintenance: 'None',
    cost: null,
    pros: ['Best lead-acid cycle life', 'Temperature tolerant', 'Deep discharge ok'],
    cons: ['Higher cost', 'Slower charging', 'Voltage sensitive'],
  },
  {
    type: 'Lithium (LiFePO4)',
    dod: '80-90%',
    cycles: '3000-6000',
    life: '10-15 years',
    efficiency: '95%',
    maintenance: 'None',
    cost: 'C4',
    pros: ['Longest life', 'Lightest weight', 'Best efficiency', 'Deep discharge'],
    cons: ['Highest upfront cost', 'Needs BMS', 'Cold performance'],
  },
];

// DESIGN EXAMPLES (2026-12-06 audit C9): every design is now computed with the
// page's own formulas in lib/solar/sizingGuide.ts (they were 2-2.5x the formula,
// "1 day" banks held about 0.8 day, and the installed prices had no source).
const DESIGN_EXAMPLES = GUIDE_EXAMPLES;

// KENYA PEAK SUN HOURS BY REGION
// NASA POWER climatology (ALLSKY_SFC_SW_DWN, long-term average), retrieved
// 2026-10-18 for each town's coordinates — the same source the Solar Genius
// Pro calculator uses. The previous hand-typed values (Nairobi 4.5, Nyeri
// 4.3 ...) were 20-30% below NASA's and disagreed with the calculator.
const KENYA_PSH = [
  { region: 'Nairobi', psh: 5.82, note: 'Cloudiest month (June): 4.74' },
  { region: 'Mombasa', psh: 5.69, note: 'Cloudiest month: 4.69' },
  { region: 'Kisumu', psh: 6.03, note: 'Cloudiest month: 5.46' },
  { region: 'Nakuru', psh: 5.68, note: 'Cloudiest month: 4.88' },
  { region: 'Eldoret', psh: 6.0, note: 'Cloudiest month: 5.20' },
  { region: 'Turkana (Lodwar)', psh: 6.31, note: 'Cloudiest month: 5.95' },
  { region: 'Garissa', psh: 5.87, note: 'Cloudiest month: 5.32' },
  { region: 'Nyeri', psh: 5.68, note: 'Cloudiest month: 4.88' },
];

export default function SolarSizingHub() {
  const [activeTab, setActiveTab] = useState('load');
  const [expandedCategory, setExpandedCategory] = useState<string | null>('Lighting');
  const [expandedPanel, setExpandedPanel] = useState<string | null>(null);
  const [expandedBattery, setExpandedBattery] = useState<string | null>(null);

  return (
    <div className="bg-black min-h-screen">
      <B2BCommercialBand profile={B2B_PROFILES.solarSizing} />
      <CinematicHeroImage
        src="/images/3 (1).png"
        alt="Solar System Sizing"
        title="Solar System Sizing Hub"
        subtitle="Professional solar system design tools. Calculate your load, size panels, batteries, and inverters. Get it right the first time with our comprehensive sizing guides."
        colorGrade="hollywood"
        height="h-[50vh]"
      />

      {/* Tab Navigation */}
      <section className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl border-b border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex flex-wrap gap-2 justify-center">
            {SIZING_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-yellow-500 text-black'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-12">
        <AnimatePresence mode="wait">
          {/* LOAD ANALYSIS SECTION */}
          {activeTab === 'load' && (
            <motion.div
              key="load"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-white mb-4">Load Analysis Reference</h2>
                <p className="text-gray-400 max-w-3xl mx-auto">
                  Use this reference to calculate your daily energy consumption. 
                  Daily kWh = Watts × Hours ÷ 1000
                </p>
              </div>

              {/* Load Formula Card */}
              <div className="bg-gradient-to-r from-blue-900/30 to-cyan-900/30 rounded-2xl p-8 border border-blue-500/30">
                <h3 className="text-2xl font-bold text-blue-400 mb-4">📊 Load Calculation Formula</h3>
                <div className="bg-black/30 rounded-lg p-6">
                  <p className="text-white font-mono text-lg mb-4">
                    Daily Energy (kWh) = Σ (Appliance Watts × Hours Used) ÷ 1000
                  </p>
                  <p className="text-gray-400 text-sm">
                    Add a 20-30% design margin (this page's rule of thumb) for losses and future expansion
                  </p>
                </div>
              </div>

              {/* Appliance Categories */}
              {COMMON_LOADS.map((category) => (
                <motion.div
                  key={category.category}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedCategory(expandedCategory === category.category ? null : category.category)}
                    className="w-full text-left p-4 hover:bg-white/5 transition-colors flex items-center justify-between"
                  >
                    <h3 className="text-lg font-bold text-white">{category.category}</h3>
                    <motion.span
                      animate={{ rotate: expandedCategory === category.category ? 180 : 0 }}
                      className="text-gray-400"
                    >
                      ▼
                    </motion.span>
                  </button>

                  <AnimatePresence>
                    {expandedCategory === category.category && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-white/10"
                      >
                        <div className="p-4">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-white/10">
                                <th className="px-3 py-2 text-left text-xs font-medium text-gray-400">Appliance</th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Watts</th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Typical Hours</th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Daily kWh</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {category.items.map((item) => (
                                <tr key={item.name}>
                                  <td className="px-3 py-2 text-white text-sm">{item.name}</td>
                                  <td className="px-3 py-2 text-right text-amber-400 font-mono text-sm">{item.watts}W</td>
                                  <td className="px-3 py-2 text-right text-gray-400 text-sm">{item.hours}h</td>
                                  <td className="px-3 py-2 text-right text-green-400 font-mono text-sm">
                                    {((item.watts * item.hours) / 1000).toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* PANEL SIZING SECTION */}
          {activeTab === 'panels' && (
            <motion.div
              key="panels"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-white mb-4">Solar Panel Sizing</h2>
                <p className="text-gray-400 max-w-3xl mx-auto">
                  Calculate the right panel capacity for your energy needs and location.
                </p>
              </div>

              {/* Sizing Formula */}
              <div className="bg-gradient-to-r from-yellow-900/30 to-orange-900/30 rounded-2xl p-8 border border-yellow-500/30">
                <h3 className="text-2xl font-bold text-yellow-400 mb-4">☀️ Panel Sizing Formula</h3>
                <div className="bg-black/30 rounded-lg p-6 space-y-4">
                  <p className="text-white font-mono text-lg">
                    Panel Capacity (kWp) = Daily Load (kWh) ÷ (Peak Sun Hours × System Efficiency)
                  </p>
                  <div className="grid md:grid-cols-2 gap-6 mt-4">
                    <div>
                      <h4 className="text-white font-bold mb-2">Example:</h4>
                      <ul className="text-gray-300 text-sm space-y-1">
                        <li>• Daily load: 10 kWh</li>
                        <li>• Peak sun hours (Nairobi, NASA POWER): 5.82</li>
                        <li>• System efficiency (performance ratio): 78%</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-white font-bold mb-2">Result:</h4>
                      <p className="text-green-400 font-mono">= 10 ÷ ({NAIROBI_PSH} × {GUIDE_PR}) = 10 ÷ {(NAIROBI_PSH * GUIDE_PR).toFixed(4)}</p>
                      <p className="text-green-400 text-2xl font-bold mt-2">= {PANEL_EX.kwp.toFixed(3)} kWp</p>
                      <p className="text-gray-400 text-sm mt-1">
                        → {(PANEL_EX.kwp * 1000).toFixed(0)} W ÷ 550 W = {((PANEL_EX.kwp * 1000) / 550).toFixed(3)}, rounded up to {PANEL_EX_MODULES} × 550 W = {(PANEL_EX_MODULES * 0.55).toFixed(2)} kWp
                        (4 panels give 2.20 kWp, just short). Off-grid, size on the cloudiest month ({NAIROBI_PSH_CLOUDIEST}):
                        10 ÷ ({NAIROBI_PSH_CLOUDIEST} × {GUIDE_PR}) = {PANEL_EX.offGridKwp.toFixed(2)} kWp → {PANEL_EX_OFFGRID_MODULES} × 550 W.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Kenya PSH Reference */}
              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-yellow-500/30 p-6">
                <h3 className="text-xl font-bold text-yellow-400 mb-4">🇰🇪 Kenya Peak Sun Hours by Region</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {KENYA_PSH.map((region) => (
                    <div key={region.region} className="bg-white/5 rounded-lg p-3 text-center">
                      <p className="text-white font-bold">{region.region}</p>
                      <p className="text-yellow-400 text-2xl font-mono">{region.psh}h</p>
                      <p className="text-gray-500 text-xs">{region.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Panel Types */}
              <div className="grid md:grid-cols-2 gap-6">
                {PANEL_SPECS.map((panel) => (
                  <motion.div
                    key={panel.type}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/20 overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedPanel(expandedPanel === panel.type ? null : panel.type)}
                      className="w-full text-left p-4 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-white">{panel.type}</h3>
                          <p className="text-yellow-400 text-sm">Efficiency: {panel.efficiency}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs ${
                          panel.priceRange === 'Budget' ? 'bg-green-500/20 text-green-400' :
                          panel.priceRange === 'Mid-range' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-purple-500/20 text-purple-400'
                        }`}>
                          {panel.priceRange}
                        </span>
                      </div>
                    </button>

                    <AnimatePresence>
                      {expandedPanel === panel.type && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-white/10 p-4"
                        >
                          <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Temp Coefficient (typical; the datasheet governs):</span>
                              <span className="text-white">{panel.tempCoeff}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Warranty:</span>
                              <span className="text-white">{panel.warranty}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Best For:</span>
                              <span className="text-white text-right">{panel.bestFor}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Available Sizes:</span>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {panel.sizes.map((size) => (
                                  <span key={size} className="px-2 py-1 bg-white/10 rounded text-xs text-white">
                                    {size}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="pt-2 border-t border-white/10">
                              <p className="text-green-400 text-xs mb-1">✓ Pros:</p>
                              {panel.pros.map((pro, idx) => (
                                <p key={idx} className="text-gray-300 text-xs ml-2">• {pro}</p>
                              ))}
                            </div>
                            <div>
                              <p className="text-red-400 text-xs mb-1">✗ Cons:</p>
                              {panel.cons.map((con, idx) => (
                                <p key={idx} className="text-gray-300 text-xs ml-2">• {con}</p>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* BATTERY SIZING SECTION */}
          {activeTab === 'batteries' && (
            <motion.div
              key="batteries"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-white mb-4">Battery Bank Sizing</h2>
                <p className="text-gray-400 max-w-3xl mx-auto">
                  Size your battery bank correctly for reliable backup power and long battery life.
                </p>
              </div>

              {/* Battery Sizing Formula */}
              <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-2xl p-8 border border-purple-500/30">
                <h3 className="text-2xl font-bold text-purple-400 mb-4">🔋 Battery Sizing Formula</h3>
                <div className="bg-black/30 rounded-lg p-6 space-y-4">
                  <p className="text-white font-mono text-lg">
                    Battery (Ah) = (Daily Load kWh × Autonomy Days × 1000) ÷ (DOD × Voltage × Efficiency)
                  </p>
                  <div className="grid md:grid-cols-2 gap-6 mt-4">
                    <div>
                      <h4 className="text-white font-bold mb-2">Example (Lead-Acid):</h4>
                      <ul className="text-gray-300 text-sm space-y-1">
                        <li>• Daily load: 8 kWh</li>
                        <li>• Autonomy: 2 days</li>
                        <li>• DOD: 50%</li>
                        <li>• System voltage: 48V</li>
                        <li>• Efficiency: 85%</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-white font-bold mb-2">Result:</h4>
                      <p className="text-purple-400 font-mono">= (8 × 2 × 1000) ÷ (0.5 × 48 × 0.85)</p>
                      <p className="text-purple-400 text-2xl font-bold mt-2">= {BATT_EX_AH.toFixed(0)} Ah @ 48V</p>
                      <p className="text-gray-400 text-sm mt-1">
                        = 16,000 ÷ 20.4 = {BATT_EX_AH.toFixed(1)} Ah, i.e. {((BATT_EX_AH * 48) / 1000).toFixed(1)} kWh nominal at 48 V.
                        With 12 V 200 Ah batteries: 48 ÷ 12 = {BATT_EX_BANK.series} in series per string, and
                        {' '}{BATT_EX_AH.toFixed(1)} ÷ 200 = {(BATT_EX_AH / 200).toFixed(2)} → {BATT_EX_BANK.parallel} strings in parallel:
                        {' '}<strong className="text-white">{BATT_EX_BANK.units} batteries</strong> ({BATT_EX_BANK.series} series × {BATT_EX_BANK.parallel} parallel = {BATT_EX_BANK.bankAh} Ah, {BATT_EX_BANK.bankKwh.toFixed(1)} kWh).
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Battery Types Comparison */}
              <div className="grid md:grid-cols-2 gap-6">
                {BATTERY_TYPES.map((battery) => (
                  <motion.div
                    key={battery.type}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-purple-500/20 overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedBattery(expandedBattery === battery.type ? null : battery.type)}
                      className="w-full text-left p-4 hover:bg-white/5 transition-colors"
                    >
                      <h3 className="text-lg font-bold text-white">{battery.type}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <span className="text-purple-400">DOD: {battery.dod}</span>
                        <span className="text-green-400">Cycles (typical): {battery.cycles}</span>
                        <span className="text-gray-400">Life: {battery.life}</span>
                      </div>
                    </button>

                    <AnimatePresence>
                      {expandedBattery === battery.type && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-white/10 p-4"
                        >
                          <div className="space-y-3 text-sm">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <span className="text-gray-400 block">Efficiency:</span>
                                <span className="text-white">{battery.efficiency}</span>
                              </div>
                              <div>
                                <span className="text-gray-400 block">Maintenance:</span>
                                <span className="text-white">{battery.maintenance}</span>
                              </div>
                            </div>
                            <div>
                              <span className="text-gray-400 block">Price guide:</span>
                              {battery.cost === 'C4' ? (
                                <>
                                  <span className="text-green-400 font-mono">{C4_TEXT}</span>
                                  <span className="text-gray-500 text-xs block mt-1">{C4_NOTE}</span>
                                </>
                              ) : (
                                <span className="text-gray-300">{REQUEST_A_QUOTATION} (no sourced current market price for this type)</span>
                              )}
                            </div>
                            <div className="pt-2 border-t border-white/10">
                              <p className="text-green-400 text-xs mb-1">✓ Advantages:</p>
                              {battery.pros.map((pro, idx) => (
                                <p key={idx} className="text-gray-300 text-xs ml-2">• {pro}</p>
                              ))}
                            </div>
                            <div>
                              <p className="text-red-400 text-xs mb-1">✗ Disadvantages:</p>
                              {battery.cons.map((con, idx) => (
                                <p key={idx} className="text-gray-300 text-xs ml-2">• {con}</p>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* INVERTER SELECTION SECTION */}
          {activeTab === 'inverter' && (
            <motion.div
              key="inverter"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-white mb-4">Inverter Selection Guide</h2>
                <p className="text-gray-400 max-w-3xl mx-auto">
                  Choose the right inverter type and size for your solar system requirements.
                </p>
              </div>

              {/* Sizing Rules */}
              <div className="bg-gradient-to-r from-green-900/30 to-cyan-900/30 rounded-2xl p-8 border border-green-500/30">
                <h3 className="text-2xl font-bold text-green-400 mb-6">📟 Inverter Sizing Rules</h3>
                <div className="grid md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-white font-bold mb-3">1. Size for Peak Load</h4>
                    <p className="text-gray-300 text-sm">
                      Inverter VA ≥ Peak Load × 1.25<br/>
                      (25% design margin used on this page, not a standard clause; check motor starting surge against the inverter's surge rating)
                    </p>
                    <div className="mt-2 bg-black/30 rounded p-3">
                      <p className="text-green-400 font-mono text-sm">
                        Example: 4kW peak → 5kVA inverter
                      </p>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-white font-bold mb-3">2. Match to Panel Array</h4>
                    <p className="text-gray-300 text-sm">
                      DC/AC ratio typically 1.0 - 1.3<br/>
                      (Slight oversizing of panels is OK)
                    </p>
                    <div className="mt-2 bg-black/30 rounded p-3">
                      <p className="text-green-400 font-mono text-sm">
                        5kW inverter → 5-6.5kWp panels
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Inverter Types */}
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-blue-500/30 p-6">
                  <h3 className="text-xl font-bold text-blue-400 mb-4">Grid-Tie Inverter</h3>
                  <ul className="text-gray-300 text-sm space-y-2">
                    <li>✓ Feeds excess to grid</li>
                    <li>✓ Highest efficiency (97-99%)</li>
                    <li>✓ No batteries needed</li>
                    <li>✗ No backup during outage</li>
                    <li>✗ Requires grid connection</li>
                  </ul>
                  <p className="text-gray-500 text-xs mt-4">Best for: Grid-connected with net metering</p>
                </div>

                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-green-500/30 p-6">
                  <h3 className="text-xl font-bold text-green-400 mb-4">Hybrid Inverter</h3>
                  <ul className="text-gray-300 text-sm space-y-2">
                    <li>✓ Battery + Grid capability</li>
                    <li>✓ Backup power available</li>
                    <li>✓ Flexible operation modes</li>
                    <li>✓ Future expandable</li>
                    <li>✗ More complex setup</li>
                  </ul>
                  <p className="text-gray-500 text-xs mt-4">Best for: Most residential &amp; commercial</p>
                </div>

                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-purple-500/30 p-6">
                  <h3 className="text-xl font-bold text-purple-400 mb-4">Off-Grid Inverter</h3>
                  <ul className="text-gray-300 text-sm space-y-2">
                    <li>✓ Complete independence</li>
                    <li>✓ Works without grid</li>
                    <li>✓ Generator compatible</li>
                    <li>✗ No grid feed-in</li>
                    <li>✗ Requires batteries</li>
                  </ul>
                  <p className="text-gray-500 text-xs mt-4">Best for: Remote locations, no grid</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* DESIGN EXAMPLES SECTION */}
          {activeTab === 'examples' && (
            <motion.div
              key="examples"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-white mb-4">Complete System Design Examples</h2>
                <p className="text-gray-400 max-w-3xl mx-auto">
                  Reference designs for common applications. Use these as starting points for your system planning.
                </p>
                <p className="text-gray-400 max-w-3xl mx-auto mt-3 text-sm">
                  {EXAMPLE_BASIS_NOTE}
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {DESIGN_EXAMPLES.map((example, idx) => (
                  <motion.div
                    key={example.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-amber-500/30 p-6"
                  >
                    <h3 className="text-xl font-bold text-amber-400 mb-2">{example.name}</h3>
                    <p className="text-gray-400 text-sm mb-1">{example.description}</p>
                    <p className="text-gray-500 text-xs mb-4">{EXAMPLE_SYSTEM_TYPE}</p>
                    
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Daily Load:</span>
                        <span className="text-white font-mono">{example.dailyKwh} kWh/day</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Peak Load:</span>
                        <span className="text-white font-mono">{example.peakKw} kW</span>
                      </div>

                      <div className="border-t border-white/10 pt-3 mt-3">
                        <h4 className="text-amber-400 font-medium mb-2">System Design (formulas above):</h4>
                        <div className="space-y-1 text-xs">
                          <p><span className="text-gray-400">Panels:</span> <span className="text-white">{example.dailyKwh} ÷ ({NAIROBI_PSH} × {GUIDE_PR}) = {example.pvKwp.toFixed(2)} kWp → {example.modules} × {example.moduleW} W = {example.arrayKwp.toFixed(2)} kWp</span></p>
                          <p><span className="text-gray-400">Off-grid instead:</span> <span className="text-white">{example.dailyKwh} ÷ ({NAIROBI_PSH_CLOUDIEST} × {GUIDE_PR}) = {example.offGridPvKwp.toFixed(2)} kWp → {example.offGridModules} × {example.moduleW} W = {example.offGridArrayKwp.toFixed(2)} kWp</span></p>
                          <p><span className="text-gray-400">Inverter:</span> <span className="text-white">≥ {example.peakKw} kW × 1.25 = {example.inverterMinKva.toFixed(2)} kVA (next standard size up)</span></p>
                          <p><span className="text-gray-400">Batteries:</span> <span className="text-white">{example.batteryAh.toFixed(0)} Ah at 48 V ({example.batteryKwh.toFixed(1)} kWh, LiFePO4 DoD {EXAMPLE_DOD * 100}%, η {EXAMPLE_EFF * 100}%){example.bank100Ah ? ` → ${example.bank100Ah.parallel} × 48 V 100 Ah = ${example.bank100Ah.bankKwh.toFixed(1)} kWh` : ''}</span></p>
                          <p><span className="text-gray-400">Autonomy:</span> <span className="text-white">{example.autonomy} day{example.autonomy === 1 ? '' : 's'} target; this bank gives {Number.isFinite(example.deliveredDays) ? example.deliveredDays.toFixed(2) : '—'} days</span></p>
                        </div>
                      </div>

                      <div className="bg-green-500/10 rounded-lg p-3 mt-3">
                        <p className="text-green-400 font-bold text-sm">Installed price: {REQUEST_A_QUOTATION}</p>
                        <p className="text-gray-400 text-xs mt-1">{example.notes} Sizes are a first estimate (hybrid on Nairobi&apos;s average sun; off-grid on June); a site survey and the equipment datasheets govern the final design.</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ENGINEERING REFERENCE — step-by-step sizing method */}
      <SolarSizingEngineeringDeepDive />

      {/* CTA Section */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="bg-gradient-to-r from-yellow-900/30 to-amber-900/30 rounded-3xl p-8 md:p-12 border border-yellow-500/30 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Need Professional System Design?</h2>
          <p className="text-gray-400 max-w-2xl mx-auto mb-8">
            Our solar engineers will design a custom system tailored to your specific requirements, 
            budget, and location. Written quotation provided.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <UnifiedCTA action="get-quote" size="lg" label="Get Solar Quote" />
            <UnifiedCTA action="site-survey" variant="secondary" size="lg" label="Request Site Survey" />
          </div>
        </div>
      </section>
    </div>
  );
}
