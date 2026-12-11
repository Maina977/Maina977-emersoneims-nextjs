'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

// FAQ Data - Aggregated from across the site
const FAQ_DATA = [
  // Generator FAQs
  {
    id: 'gen-1',
    category: 'Generators',
    question: 'What size generator do I need for my home or business?',
    answer: 'Generator sizing depends on your total electrical load. For homes, typically 10-25kVA covers most needs. For businesses, calculate your total connected load and add 25% safety margin. Use our free Generator Sizing Calculator for accurate recommendations based on your specific appliances and equipment.',
    tags: ['sizing', 'home', 'business', 'kva']
  },
  {
    id: 'gen-2',
    category: 'Generators',
    question: 'How often should I service my generator?',
    answer: 'Check oil, coolant, fuel, battery and leaks before each run (weekly on a standby set). Most engine makers specify an oil and filter change every 250-500 running hours, or at least once a year on a standby set that runs little; fuel and air filters, belts and coolant follow the maker\'s schedule. When an engine needs an overhaul depends on the engine, its load and how well it has been maintained, so the maker\'s manual and oil analysis decide it, not a fixed hour figure. We set the intervals for your set in the service contract.',
    tags: ['maintenance', 'service', 'oil change']
  },
  {
    id: 'gen-3',
    category: 'Generators',
    question: 'What brands of generators do you supply?',
    answer: 'New generators: our own VOLTKA sets on Cummins engines, 10 to 3000 kVA. We also sell quality used sets of other makes, and we service and supply parts for Cummins, Caterpillar, FG Wilson, Perkins, Kohler, SDMO, MTU, Deutz, Volvo Penta and other makes of every rating.',
    tags: ['brands', 'cummins', 'caterpillar', 'kohler']
  },
  {
    id: 'gen-4',
    category: 'Generators',
    question: 'Do you offer generator rental services?',
    answer: 'Yes. We hire out generators from 5 kVA to 2 MVA in all 47 counties, for events, construction sites, emergencies and cover during maintenance. We size the set, deliver it, connect it safely and collect it at the end of the hire. Who supplies the fuel is set in the rental agreement, and the fuel level is recorded at delivery and at collection. The price is quoted in writing when you book, with delivery, connection and collection shown separately.',
    tags: ['rental', 'hire', 'temporary']
  },
  {
    id: 'gen-5',
    category: 'Generators',
    question: 'What is the difference between standby and prime rated generators?',
    answer: 'The ratings are defined in ISO 8528-1. A standby (ESP) rating is for supply during mains failures only: makers commonly limit standby running to around 200 hours a year at a variable load. A prime (PRP) rating allows unlimited running hours a year at a variable load, within the average load the maker states. Choose standby for occasional backup and prime where the set runs often or is the main supply. The set\'s data sheet gives its own limits.',
    tags: ['standby', 'prime', 'rating', 'continuous']
  },
  {
    id: 'gen-6',
    category: 'Generators',
    question: 'How much fuel does a generator consume?',
    answer: 'It depends on the size of the set and its load. At 75% load: a 20 kVA set uses about 4.1 L/hr (Cummins C22 D5 data sheet); by the HOMER linear fuel curve (0.273 L/hr per kW of output plus 0.033 L/hr per kW of rating, at 0.8 power factor) a 50 kVA set uses about 9.5 L/hr, 100 kVA about 19 L/hr and 200 kVA about 38 L/hr. Your set\'s own data sheet governs. Use our calculator for an estimate based on your load and running hours.',
    tags: ['fuel', 'consumption', 'diesel', 'cost']
  },
  {
    id: 'gen-7',
    category: 'Generators',
    question: 'What causes a generator to fail to start?',
    answer: 'Common causes include: Low/dead battery, fuel problems (empty tank, contaminated fuel, air in lines), faulty starter motor, blocked fuel filter, low oil level triggering safety shutdown, or control panel issues. Our diagnostic suite can help identify the exact cause.',
    tags: ['troubleshooting', 'start', 'battery', 'fuel']
  },
  {
    id: 'gen-8',
    category: 'Generators',
    question: 'Do you provide emergency generator repair services?',
    answer: 'Yes. We offer 24/7 emergency response: under 4 hours in the Nairobi metro; other counties by mobile workshop, with the time depending on distance. Call +254768860665 for immediate assistance.',
    tags: ['emergency', 'repair', '24/7', 'response']
  },

  // Solar FAQs
  {
    id: 'sol-1',
    category: 'Solar Energy',
    question: 'How much does a solar system cost in Kenya?',
    answer: 'It depends on the size, whether you add a battery, and the roof. From our published solar cost guide: a 5 kWp residential rooftop system without a battery is KES 600,000 – 800,000 installed, saves about KES 120,000 a year and pays back in 5–6 years; a battery is typically the largest single line. Supply and installation overall ranges from KES 120,000 for small domestic systems to KES 15,000,000 and more for commercial arrays. The solar installation cost guide on our pricing page gives the payback on each example, and your price is confirmed in a written quotation after a site survey.',
    tags: ['cost', 'price', 'investment', 'roi']
  },
  {
    id: 'sol-2',
    category: 'Solar Energy',
    question: 'What solar panel brands do you install?',
    answer: 'We install Tier-1 panels including JA Solar, Longi, Canadian Solar, Jinko and Trina. The panel maker gives a linear performance warranty, typically 25-30 years depending on the model, alongside a shorter product warranty. Battery storage is specified for each site, and the make, chemistry and warranty are named in your quotation.',
    tags: ['panels', 'brands', 'warranty', 'tesla']
  },
  {
    id: 'sol-3',
    category: 'Solar Energy',
    question: 'Can I connect solar to KPLC grid (net metering)?',
    answer: 'Yes. The Energy (Net-Metering) Regulations, 2024 (Legal Notice 104 of 2024) let customers with renewable systems below 1 MW connect to KPLC under a net-metering agreement; systems above 10 kW need a feasibility report prepared by an engineer. We prepare the application documents and the installation to KPLC requirements; approval is KPLC’s decision. Exported units are credited under the regulations and KPLC’s tariff, so most of the saving comes from solar you use on site. The solar calculators work out the figure for your loads.',
    tags: ['net metering', 'kplc', 'grid', 'export']
  },
  {
    id: 'sol-4',
    category: 'Solar Energy',
    question: 'How long do solar panels last?',
    answer: 'Quality solar panels last 25-30 years with minimal degradation (0.5% per year). Inverters typically last 10-15 years, batteries 5-10 years depending on type. We provide comprehensive warranties and maintenance packages.',
    tags: ['lifespan', 'warranty', 'durability']
  },
  {
    id: 'sol-5',
    category: 'Solar Energy',
    question: 'Do solar panels work during cloudy days or rainy season?',
    answer: 'Yes, but output falls with cloud cover, and under heavy overcast a panel produces only a small fraction of its rating. Over a year Kenya has a strong solar resource: Nairobi averages about 5.5 kWh/m² a day of global horizontal irradiance, and northern Kenya more. Designs are sized on the site\'s monthly figures, including the cloudier months, and battery storage or the grid covers low-production periods.',
    tags: ['cloudy', 'rain', 'efficiency', 'weather']
  },
  {
    id: 'sol-6',
    category: 'Solar Energy',
    question: 'What is the difference between on-grid and off-grid solar?',
    answer: 'On-grid (grid-tied) systems connect to KPLC, allowing net metering and no batteries needed. Off-grid systems are completely independent with battery storage. Hybrid systems combine both - grid connection with battery backup for outages.',
    tags: ['on-grid', 'off-grid', 'hybrid', 'battery']
  },

  // UPS FAQs
  {
    id: 'ups-1',
    category: 'UPS Systems',
    question: 'What size UPS do I need for my computer/server?',
    answer: 'For a single computer: 600VA-1kVA. Home office with multiple devices: 1.5-2kVA. Small server: 3-5kVA. Server room: 10-20kVA. Data center: 50-800kVA. We recommend 30% headroom above your calculated load.',
    tags: ['sizing', 'computer', 'server', 'data center']
  },
  {
    id: 'ups-2',
    category: 'UPS Systems',
    question: 'How long will a UPS provide backup power?',
    answer: 'Backup time depends on UPS capacity and connected load. A 1kVA UPS with 500W load provides ~15-20 minutes. For extended runtime, we can add external battery banks. For critical loads, we recommend UPS + generator combination.',
    tags: ['runtime', 'backup', 'battery', 'duration']
  },
  {
    id: 'ups-3',
    category: 'UPS Systems',
    question: 'What brands of UPS do you supply?',
    answer: 'We supply and service APC (Schneider Electric), Eaton, Vertiv (Liebert), Riello, and other premium brands. All UPS systems come with warranty and we provide battery replacement services.',
    tags: ['brands', 'apc', 'eaton', 'vertiv']
  },
  {
    id: 'ups-4',
    category: 'UPS Systems',
    question: 'How often should UPS batteries be replaced?',
    answer: 'Typical UPS batteries last 3-5 years depending on usage, temperature, and discharge cycles. We recommend annual battery testing and replacement when capacity drops below 80%. We offer battery replacement services for all major brands.',
    tags: ['battery', 'replacement', 'lifespan', 'testing']
  },

  // Service FAQs
  {
    id: 'srv-1',
    category: 'Services',
    question: 'What areas do you cover in Kenya?',
    answer: 'We serve all 47 counties in Kenya with headquarters in Nairobi. Emergency response: under 4 hours in the Nairobi metro; other counties by mobile workshop, with the time depending on distance. We also serve Uganda, Tanzania, Rwanda, and Somalia.',
    tags: ['coverage', 'counties', 'nairobi', 'east africa']
  },
  {
    id: 'srv-2',
    category: 'Services',
    question: 'Do you offer Annual Maintenance Contracts (AMC)?',
    answer: 'Yes. An annual maintenance contract (AMC) sets the preventive maintenance schedule and the price per visit in advance, with a written service report after each visit and our 24/7 line for breakdowns. The price depends on the equipment, its running hours and the site; indicative market ranges for generator service contracts are on our pricing page, and your contract price is confirmed in writing.',
    tags: ['amc', 'maintenance', 'contract', 'support']
  },
  {
    id: 'srv-3',
    category: 'Services',
    question: 'What payment methods do you accept?',
    answer: 'Payment methods and terms, including any deposit and staged payments on larger projects, are set out in your written quotation before work starts. We do not lend: where a buyer finances equipment, that is arranged with their own bank or asset financier.',
    tags: ['payment', 'mpesa', 'credit', 'financing']
  },
  {
    id: 'srv-4',
    category: 'Services',
    question: 'Do you provide installation services?',
    answer: 'Yes. Our technicians install the equipment we supply: site survey, civil and electrical preparation, mounting, connection, testing, commissioning and operator training. Installation is quoted as its own line, after the site survey.',
    tags: ['installation', 'setup', 'commissioning', 'training']
  },
  {
    id: 'srv-5',
    category: 'Services',
    question: 'What warranty do you provide?',
    answer: 'Generators we sell, new and used: 2 years from commissioning, given by EmersonEIMS, and the first service on a new set is free. On a used set, what the warranty covers is written on that unit\'s quotation and invoice. Repairs, motor rewinding and our other services: 6 months on our workmanship, while parts fitted carry their maker\'s warranty. Solar panels, inverters, batteries and UPS units carry their manufacturer\'s warranty, named in your quotation. Cover depends on the equipment being serviced at the stated intervals, with the service record kept.',
    tags: ['warranty', 'guarantee', 'coverage']
  },

  // Technical FAQs
  {
    id: 'tech-1',
    category: 'Technical',
    question: 'What is an Automatic Transfer Switch (ATS)?',
    answer: 'An ATS automatically switches your electrical load between mains power and generator. When KPLC fails, ATS signals the generator to start and transfers load within seconds. When mains returns, it transfers back and shuts down the generator. Essential for seamless backup power.',
    tags: ['ats', 'transfer switch', 'automatic', 'changeover']
  },
  {
    id: 'tech-2',
    category: 'Technical',
    question: 'What is synchronization in generators?',
    answer: 'Synchronization allows multiple generators to run in parallel, sharing load equally. Requires matching voltage, frequency, and phase angle. Essential for large installations needing more power than a single generator can provide, or for N+1 redundancy.',
    tags: ['synchronization', 'parallel', 'load sharing']
  },
  {
    id: 'tech-3',
    category: 'Technical',
    question: 'What does kVA mean and how is it different from kW?',
    answer: 'kVA (kilovolt-amperes) is apparent power, kW (kilowatts) is real power. They\'re related by power factor: kW = kVA × power factor. Generators are rated in kVA. For most loads, assume 0.8 power factor, so a 100kVA generator provides ~80kW of usable power.',
    tags: ['kva', 'kw', 'power factor', 'electrical']
  },
  {
    id: 'tech-4',
    category: 'Technical',
    question: 'What is load banking and why is it needed?',
    answer: 'Load banking tests a generator under controlled load conditions to verify performance, burn off wet stacking (carbon buildup from light loads), and ensure reliability. Recommended annually or after extended light-load operation. We provide mobile load bank testing services.',
    tags: ['load bank', 'testing', 'wet stacking', 'performance']
  },
  {
    id: 'tech-5',
    category: 'Technical',
    question: 'How do I read generator fault codes?',
    answer: 'Generator controllers display fault codes when issues occur. Note the code and the controller make (for example DeepSea, ComAp or PowerWizard) and enter it in our free Generator Oracle, which looks up J1939 SPN/FMI codes and controller alarm text and lists likely causes, checks and step-by-step repair guides. The engine or controller maker\'s manual has the final word for your model.',
    tags: ['fault codes', 'error', 'diagnostic', 'troubleshooting']
  },

  // Diagnostic FAQs
  {
    id: 'diag-1',
    category: 'Diagnostics',
    question: 'What is the EmersonEIMS Diagnostic Suite?',
    answer: 'Our free Generator Oracle looks up J1939 SPN/FMI codes and controller alarm text for the main generator brands, and suggests likely causes for a described symptom. The causes and checks are written by our engineers, and it links to step-by-step repair guides. No login required.',
    tags: ['diagnostic suite', 'error codes', 'ai', 'free']
  },
  {
    id: 'diag-2',
    category: 'Diagnostics',
    question: 'How do I use the AI diagnostic chat?',
    answer: 'Simply describe your generator problem in plain language, e.g., "My Cummins generator won\'t start and shows black smoke." The Generator Oracle\'s expert chat suggests likely causes, checks and safety warnings; if the AI service is unavailable, a rule-based guide answers instead. Treat its answer as guidance and confirm on the machine before starting work, with the set isolated.',
    tags: ['ai', 'chat', 'natural language', 'diagnosis']
  },
  {
    id: 'diag-3',
    category: 'Diagnostics',
    question: 'Does the diagnostic tool work offline?',
    answer: 'No. Code lookups and the expert chat run on our server, so the Generator Oracle needs an internet connection. A page you have already opened may still show from your browser\'s cache if the signal drops, but new lookups will not work until you are back online.',
    tags: ['offline', 'pwa', 'mobile', 'field']
  },

  // Pricing FAQs
  {
    id: 'price-1',
    category: 'Pricing',
    question: 'How much does generator installation cost?',
    answer: 'Installation is quoted separately from the generator. It is quoted after a site survey, because it depends on cable runs, civil works, the fuel arrangement and access. The ATS is priced as its own line. Generator list prices exclude VAT, ATS, delivery, installation and commissioning.',
    tags: ['installation', 'cost', 'price']
  },
  {
    id: 'price-2',
    category: 'Pricing',
    question: 'What is the cost of generator servicing?',
    // Site truth audit 2026-12-06: the KES ranges and "AMC packages offer 15-25% savings" had no source.
    answer: 'It depends on the generator size and what the service includes (oil and filters only, a full service with coolant, belts and load test, or an overhaul). We confirm the cost in writing before any work starts. A maintenance contract fixes the schedule and price per visit in advance.',
    tags: ['service', 'maintenance', 'cost', 'amc']
  },
  {
    id: 'price-3',
    category: 'Pricing',
    question: 'Do you charge for a site survey?',
    answer: 'We charge a modest site survey and diagnostic fee. It covers the technician\u2019s visit, inspection, testing, troubleshooting and fault identification, plus preparation of a clear technical solution and quotation. If you award the work to EmersonEIMS, the full survey fee is deducted from the total contract amount. This protects you from incorrect diagnosis, unnecessary expenditure and inaccurate quotations. Initial phone and WhatsApp consultations remain free.',
    tags: ['site survey', 'diagnostic fee', 'consultation', 'quote']
  }
];

const CATEGORIES = ['All', 'Generators', 'Solar Energy', 'UPS Systems', 'Services', 'Technical', 'Diagnostics', 'Pricing'];

// Schema.org FAQ structured data
function generateFAQSchema(faqs: typeof FAQ_DATA) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  };
}

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const filteredFAQs = useMemo(() => {
    return FAQ_DATA.filter(faq => {
      const matchesCategory = activeCategory === 'All' || faq.category === activeCategory;
      const matchesSearch = searchQuery === '' || 
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, activeCategory]);

  const toggleExpanded = (id: string) => {
    setExpandedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const expandAll = () => setExpandedIds(filteredFAQs.map(f => f.id));
  const collapseAll = () => setExpandedIds([]);

  return (
    <>
      {/* Schema.org JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateFAQSchema(FAQ_DATA))
        }}
      />

      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900">
        {/* Hero Section */}
        <section className="relative py-20 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent" />
          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center max-w-4xl mx-auto"
            >
              <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                Frequently Asked Questions
              </h1>
              <p className="text-xl text-gray-300 mb-8">
                Find answers to common questions about generators, solar systems, UPS, and our services
              </p>

              {/* Search Bar */}
              <div className="relative max-w-2xl mx-auto">
                <input
                  type="text"
                  placeholder="Search FAQs... (e.g., 'generator sizing', 'solar cost', 'maintenance')"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-6 py-4 pl-14 bg-white/10 border border-white/20 rounded-full text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                />
                <svg className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Category Filters */}
        <section className="py-8 border-y border-white/10">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap justify-center gap-3">
              {CATEGORIES.map(category => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-6 py-2 rounded-full font-medium transition-all ${
                    activeCategory === category
                      ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ List */}
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-4xl">
            {/* Results Header */}
            <div className="flex justify-between items-center mb-8">
              <p className="text-gray-400">
                Showing {filteredFAQs.length} of {FAQ_DATA.length} questions
                {searchQuery && <span className="text-blue-400"> for "{searchQuery}"</span>}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={expandAll}
                  className="px-4 py-2 text-sm bg-white/10 text-gray-300 rounded hover:bg-white/20"
                >
                  Expand All
                </button>
                <button
                  onClick={collapseAll}
                  className="px-4 py-2 text-sm bg-white/10 text-gray-300 rounded hover:bg-white/20"
                >
                  Collapse All
                </button>
              </div>
            </div>

            {/* FAQ Items */}
            <div className="space-y-4">
              <AnimatePresence>
                {filteredFAQs.map((faq, index) => (
                  <motion.div
                    key={faq.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-blue-500/30 transition-colors"
                  >
                    <button
                      onClick={() => toggleExpanded(faq.id)}
                      aria-expanded={expandedIds.includes(faq.id)}
                      aria-controls={`faq-answer-${faq.id}`}
                      className="w-full px-6 py-5 flex items-start justify-between text-left"
                    >
                      <div className="flex-1 pr-4">
                        <span className="inline-block px-3 py-1 text-xs font-medium bg-blue-500/20 text-blue-400 rounded-full mb-2">
                          {faq.category}
                        </span>
                        <h3 className="text-lg font-semibold text-white">
                          {faq.question}
                        </h3>
                      </div>
                      <motion.span
                        animate={{ rotate: expandedIds.includes(faq.id) ? 180 : 0 }}
                        className="text-2xl text-blue-400 flex-shrink-0"
                      >
                        ▼
                      </motion.span>
                    </button>
                    
                    {/* Always in the HTML (2026-12-11): answers rendered only when opened were invisible to search engines
                        and to in-page find. Closed answers use the hidden attribute. */}
                    <div id={`faq-answer-${faq.id}`} hidden={!expandedIds.includes(faq.id)}>
                      <div className="px-6 pb-5 border-t border-white/10">
                        <p className="text-gray-300 leading-relaxed pt-4">
                          {faq.answer}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-4">
                          {faq.tags.map(tag => (
                            <button
                              key={tag}
                              onClick={() => setSearchQuery(tag)}
                              className="px-3 py-1 text-xs bg-white/10 text-gray-400 rounded-full hover:bg-white/20 hover:text-white transition-colors"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* No Results */}
            {filteredFAQs.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold text-white mb-2">No FAQs Found</h3>
                <p className="text-gray-400 mb-6">
                  We couldn't find any questions matching "{searchQuery}"
                </p>
                <button
                  onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}
                  className="px-6 py-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
                >
                  Clear Filters
                </button>
              </motion.div>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 border-t border-white/10">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold text-white mb-4">
                Didn't Find Your Answer?
              </h2>
              <p className="text-gray-400 mb-8">
                Our team is ready to help with any questions about generators, solar, UPS, or services
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link
                  href="/contact"
                  className="px-8 py-4 bg-blue-500 text-white font-bold rounded-full hover:bg-blue-600 transition-colors"
                >
                  Contact Us
                </Link>
                <Link
                  href="/diagnostics"
                  className="px-8 py-4 bg-white/10 text-white font-bold rounded-full hover:bg-white/20 transition-colors"
                >
                  🔧 Try Diagnostic Suite
                </Link>
                <a
                  href="https://wa.me/254768860665?text=Hello%20EmersonEIMS%2C%20I%20have%20a%20question%20about%20your%20services."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-8 py-4 bg-green-600 text-white font-bold rounded-full hover:bg-green-700 transition-colors"
                >
                  💬 WhatsApp Us
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Links */}
        <section className="py-16 bg-white/5">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-white text-center mb-8">
              Popular Resources
            </h2>
            <div className="grid md:grid-cols-4 gap-6 max-w-5xl mx-auto">
              <Link href="/calculators" className="p-6 bg-white/5 border border-white/10 rounded-xl hover:border-blue-500/50 transition-colors text-center group">
                <div className="text-4xl mb-3">🧮</div>
                <h3 className="font-semibold text-white group-hover:text-blue-400">Calculators</h3>
                <p className="text-sm text-gray-400">Sizing & ROI tools</p>
              </Link>
              <Link href="/diagnostics" className="p-6 bg-white/5 border border-white/10 rounded-xl hover:border-blue-500/50 transition-colors text-center group">
                <div className="text-4xl mb-3">🔧</div>
                <h3 className="font-semibold text-white group-hover:text-blue-400">Diagnostics</h3>
                <p className="text-sm text-gray-400">Generator error codes</p>
              </Link>
              <Link href="/knowledge-base" className="p-6 bg-white/5 border border-white/10 rounded-xl hover:border-blue-500/50 transition-colors text-center group">
                <div className="text-4xl mb-3">📚</div>
                <h3 className="font-semibold text-white group-hover:text-blue-400">Knowledge Base</h3>
                <p className="text-sm text-gray-400">Technical guides</p>
              </Link>
              <Link href="/booking" className="p-6 bg-white/5 border border-white/10 rounded-xl hover:border-blue-500/50 transition-colors text-center group">
                <div className="text-4xl mb-3">📅</div>
                <h3 className="font-semibold text-white group-hover:text-blue-400">Book Service</h3>
                <p className="text-sm text-gray-400">Schedule online</p>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
