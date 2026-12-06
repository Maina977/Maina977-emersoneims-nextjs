'use client';

/**
 * SOLAR BIBLE - THE COMPLETE SOLAR ENERGY SOLUTIONS CENTER
 *
 * a detailed solar resource in Kenya
 * Everything from sales to installation, maintenance to financing
 *
 * Score Target: 95/100 (Matching Generator Bible standards)
 */

import { useState, useEffect } from 'react';
import { estimateInstalledCost, pricesVerified, REQUEST_QUOTATION, PERFORMANCE_RATIO, PANEL_WATT } from '@/lib/solar/sizing';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import QuickInquiryForm from '@/components/forms/QuickInquiryForm';
import { WeatherWidget } from '@/components/ui/AnalogWidgets';
import CinematicImageGallery from '@/components/ui/CinematicImageGallery';
import B2BCommercialBand from '@/components/b2b/B2BCommercialBand';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';
import SolarEngineeringDeepDive from '@/components/solar/SolarEngineeringDeepDive';
import ServiceCTASection from '@/components/cta/ServiceCTASection';
import SolarGeniusProCard from '@/components/solar/SolarGeniusProCard';
import SolarToolTabs, { useHashTab, type SolarTab } from '@/components/solar/SolarToolTabs';
import { TOOL_SLOT, ToolPanelArea, toolPlaceholder } from '@/components/solar/toolReserve';
import { resilient } from '@/lib/loading/ResilientModule';
import { useEngineeringIdle } from '@/lib/loading/resilientImport';

// Strictly-solar rotating gallery (like the landing page ring)
// Deterministic particle layout — fixed values so SSR and client render
// identically (Math.random() in render caused a hydration mismatch).
const SOLAR_HERO_PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: ((i * 37 + 11) % 100),
  top: ((i * 53 + 7) % 100),
  duration: 3 + ((i * 7) % 20) / 10,
  delay: ((i * 13) % 20) / 10,
}));

const SOLAR_RING = [
  { src: '/images/solar power farms.png', title: 'Solar Power Farms', subtitle: 'Utility-scale PV' },
  { src: '/images/solar for flower farms.png', title: 'Solar for Flower Farms', subtitle: 'Irrigation & cold rooms' },
  { src: '/images/solar power for farms.png', title: 'Agricultural Solar', subtitle: 'Dairy, poultry & greenhouse' },
  { src: '/images/solar hotel heaters.png', title: 'Solar Hotel Water Heating', subtitle: 'Hot water from the sun' },
  { src: '/images/solar-water-pumping.png', title: 'Solar Water Pumping', subtitle: 'Borehole & irrigation, no fuel' },
  { src: '/images/solar changeover control.png', title: 'Solar Changeover Control', subtitle: 'Smart grid-tie switching' },
  { src: '/images/desktop/waterheaters/heater-1.png', title: 'Solar Thermal Heating', subtitle: 'Commercial hot-water systems' },
  { src: '/images/desktop/waterheaters/heater-2.png', title: 'Hot-Water Storage', subtitle: 'Insulated tanks & controls' },
  { src: '/images/desktop/waterheaters/heater-3.png', title: 'Heating Installations', subtitle: 'Hotels, hostels & estates' },
];

// ==================== DYNAMIC IMPORTS ====================
// Engineering tools: retry, slow note + Reload, and Try again (lib/loading, 2026-11-21).
// The shop, booking form and gallery stay on next/dynamic (not engineering tools).
// While a tool downloads its tab panel keeps the tool's final height
// (components/solar/toolReserve.tsx), so nothing below moves when it arrives (CLS fix, 2026-11-25).
const SolarBibleEngine = resilient(() => import('@/components/solar/SolarBibleEngine'), { name: 'The sizing calculator', variant: 'panel', subject: 'the sizing calculator', loading: toolPlaceholder('sizing', 'the sizing calculator') });

const SolarProductsShop = dynamic(() => import('@/components/solar/SolarProductsShop'), {
  loading: toolPlaceholder('screen', 'the shop'),
  ssr: false
});

const SolarROICalculator = resilient(() => import('@/components/solar/SolarROICalculator'), {
  name: 'The Savings Calculator', variant: 'panel', subject: 'the Savings Calculator', loading: toolPlaceholder('roi', 'the Savings Calculator'),
  failedBody: 'This is usually a dropped or slow connection. Figures you typed are kept in this tab. Press Try again to download it again.',
});

const SolarInstallationBooking = dynamic(() => import('@/components/solar/SolarInstallationBooking'), {
  loading: toolPlaceholder('screen', 'the booking form'),
  ssr: false
});

const SolarMaintenanceHub = resilient(() => import('@/components/solar/SolarMaintenanceHub'), { name: 'The maintenance hub', variant: 'panel', subject: 'the maintenance hub', loading: toolPlaceholder('screen', 'the maintenance hub') });

const Solar3DDesignStudio = resilient(() => import('@/components/solar/Solar3DDesignStudio'), { name: 'The 3D Design Studio', variant: 'panel', subject: 'the 3D Design Studio', loading: toolPlaceholder('screen', 'the 3D Design Studio') });

const True3DWebGLViewer = resilient(() => import('@/components/solar/True3DWebGLViewer'), { name: 'The 3D viewer', variant: 'panel', subject: 'the 3D viewer', loading: toolPlaceholder('screen', 'the 3D viewer') });





// Below-the-fold rotating WebGL ring gallery — code-split to keep it out of the
// page entry bundle (matches the dynamic pattern used for every section above).
const RingGallery = dynamic(() => import('@/components/home/RingGallery'), {
  loading: () => <div className={GALLERY_PLACEHOLDER_CLASS} />,
  ssr: false
});

// ENGINEERING BEFORE DECORATION (Solar stall root cause, 2026-11-22). On a slow
// link the ring gallery's three.js (187 KB) started downloading the moment a
// visitor scrolled to the tool tabs and clicked one, and shared the connection
// with the calculator they asked for (HARs in phase2-report-a/stall-investigation).
// Now, after the page has loaded and the browser is idle, the two tools most
// often opened are downloaded first (small); the gallery mounts only once they
// have arrived and no engineering module is downloading. Ceiling: 45 s, so the
// gallery always appears. Until then the same placeholder as its loader shows.
const GALLERY_PLACEHOLDER_CLASS = 'bg-black h-[100svh] min-h-[620px]';
function useDecorationAfterEngineering(): boolean {
  const engineeringIdle = useEngineeringIdle();
  const [warm, setWarm] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const warmUp = () => {
      Promise.allSettled([SolarROICalculator.preload(), SolarBibleEngine.preload()]).then(() => { if (!cancelled) setWarm(true); });
    };
    const onLoad = () => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warmUp, { timeout: 3000 });
      else setTimeout(warmUp, 1000);
    };
    if (document.readyState === 'complete') onLoad(); else window.addEventListener('load', onLoad, { once: true });
    const ceiling = setTimeout(() => { if (!cancelled) setReady(true); }, 45_000);
    return () => { cancelled = true; window.removeEventListener('load', onLoad); clearTimeout(ceiling); };
  }, []);
  useEffect(() => { if (warm && engineeringIdle) setReady(true); }, [warm, engineeringIdle]);
  return ready;
}

// Import equipment database and guides
import {
  SOLAR_PANELS_DATABASE,
  INVERTERS_DATABASE,
  BATTERIES_DATABASE,
  CABLE_SPECIFICATIONS,
  TOTAL_EQUIPMENT
} from '@/lib/solar/solarEquipmentDatabase';

import {
  ALL_MAINTENANCE_GUIDES,
  INVERTER_FAULT_CODES
} from '@/lib/solar/solarMaintenanceGuides';

import {
  WIRING_DIAGRAMS,
  COMMON_CONNECTION_PATTERNS
} from '@/lib/solar/solarWiringDiagrams';

// ==================== HERO GALLERY ====================
const heroGalleryImages = [
  {
    src: '/images/1 (1).png',
    alt: 'Solar Panels at Sunset',
    category: 'Solar Arrays',
    title: 'Premium Solar Installation',
    description: 'High-efficiency solar panels with cinematic sunset backdrop',
  },
  {
    src: '/images/solar power farms.png',
    alt: 'Solar Power Farm Kenya',
    category: 'Commercial',
    title: 'Solar Power Farms',
    description: 'Large-scale solar farms powering Kenyan businesses',
  },
  {
    src: '/images/solar for flower farms.png',
    alt: 'Solar for Flower Farms',
    category: 'Agriculture',
    title: 'Agricultural Solar',
    description: 'Solar solutions for Kenya flower farms',
  },
  {
    src: '/images/solar hotel heaters.png',
    alt: 'Solar Hotel Water Heaters',
    category: 'Hospitality',
    title: 'Solar Water Heating',
    description: 'Solar thermal systems for hotels and resorts',
  },
  {
    src: '/images/solar-water-pumping.png',
    alt: 'Solar Water Pumping System',
    category: 'Water Solutions',
    title: 'Solar Water Pumps',
    description: 'Off-grid solar pumping for irrigation',
  },
  {
    src: '/images/solar changeover control.png',
    alt: 'Solar Changeover Control Panel',
    category: 'Controls',
    title: 'Smart Changeover Systems',
    description: 'Automatic solar-grid-generator switching',
  },
];

// ==================== KENYA LOCATIONS ====================
const KENYA_LOCATIONS = [
  'Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret',
  'Malindi', 'Kilifi', 'Karen', 'Embakasi', 'Thika',
  'Nyeri', 'Machakos', 'Garissa', 'Meru', 'Kakamega'
];

// ==================== SOLAR SYSTEM TYPES ====================
const SOLAR_SYSTEMS = [
  { id: 'residential', name: 'Residential Solar', icon: '🏠', capacity: '1-10 kW', description: 'Home solar systems with battery backup for reliable power supply.', components: ['Solar Panels', 'Inverter', 'Battery Bank', 'Charge Controller', 'Distribution Board'], maintenanceTasks: ['Panel cleaning and inspection', 'Battery water level check', 'Connection tightening', 'Inverter ventilation check', 'Performance monitoring'] },
  { id: 'commercial', name: 'Commercial Solar', icon: '🏢', capacity: '10-100 kW', description: 'Medium-scale solar installations for businesses and institutions.', components: ['Solar Array', 'String Inverters', 'Battery Storage', 'Monitoring System', 'Grid Tie'], maintenanceTasks: ['Array inspection and cleaning', 'String voltage verification', 'Inverter performance check', 'Battery state of health', 'Grid synchronization test'] },
  { id: 'industrial', name: 'Industrial Solar', icon: '🏭', capacity: '100+ kW', description: 'Large-scale solar farms and industrial installations.', components: ['Solar Farm', 'Central Inverters', 'SCADA System', 'Transformers', 'Substation'], maintenanceTasks: ['Thermal imaging inspection', 'IV curve tracing', 'Transformer oil analysis', 'SCADA calibration', 'Grid compliance testing'] },
  { id: 'hybrid', name: 'Hybrid Systems', icon: '⚡', capacity: '5-500 kW', description: 'Solar-generator-battery hybrid systems for maximum reliability.', components: ['Solar Array', 'Generator', 'Hybrid Inverter', 'Battery Bank', 'ATS Panel'], maintenanceTasks: ['Solar-generator synchronization', 'Battery cycling test', 'ATS operation check', 'Fuel optimization review', 'System efficiency audit'] },
  { id: 'offgrid', name: 'Off-Grid Systems', icon: '🏕️', capacity: '0.5-50 kW', description: 'Standalone systems for remote locations without grid access.', components: ['Solar Panels', 'MPPT Controller', 'Battery Bank', 'Off-Grid Inverter', 'Load Controller'], maintenanceTasks: ['Battery equalization', 'Charge controller calibration', 'Load priority configuration', 'System autonomy test', 'Backup assessment'] },
  { id: 'solar-pump', name: 'Solar Water Pumps', icon: '💧', capacity: '0.5-50 HP', description: 'Solar-powered water pumping for irrigation and domestic use.', components: ['Solar Array', 'VFD/Controller', 'Submersible Pump', 'Water Tank', 'Level Sensors'], maintenanceTasks: ['Pump efficiency test', 'VFD parameter check', 'Water quality analysis', 'Tank inspection', 'Irrigation schedule optimization'] },
];

// ==================== TRANSPARENT PRICING ====================
// Prices and savings are computed with the calculator's own model
// (lib/solar/sizing.ts) so this table and the calculator never disagree
// (2026-10-20 audit). Savings = what the array produces (5.5 sun-hours, 78%
// performance ratio) × 75-90% used on site × KES 22-28/kWh (industrial
// KES 18/kWh, the ROI calculator's industrial rate; 2026-10-27 audit).
const PKG = (pvKwp: number, invKw: number, batKwh: number, [rateLo, rateHi]: [number, number] = [22, 28]) => {
  // Size and price follow the panels actually listed: 3 kWp needs 6 x 550 W,
  // which is 3.3 kWp (2026-10-25 audit: card said 3 kWp, list said 6 panels).
  const panels = Math.ceil((pvKwp * 1000) / PANEL_WATT);
  const kwp = Math.round(panels * PANEL_WATT / 100) / 10;
  // Price policy (management decision 2026-11-13): prices only when the price
  // basis is verified (lib/solar/sizing.ts PRICE_BASIS), otherwise "Request a
  // quotation". Savings need the customer's own tariff, so the card shows the
  // expected solar output instead (5.5 sun-hours, stated performance ratio).
  const c = pricesVerified() ? estimateInstalledCost(kwp, invKw, batKwh, 'hybrid') : null;
  void rateLo; void rateHi;
  const kwhMonth = kwp * 5.5 * 30.4 * PERFORMANCE_RATIO;
  return {
    capacity: `${kwp} kWp`,
    price: c ? `KES ${c.lowKes.toLocaleString('en-KE')} - ${c.highKes.toLocaleString('en-KE')}` : REQUEST_QUOTATION,
    priceFrom: c ? c.lowKes : null,
    panels,
    output: `about ${(Math.round(kwhMonth / 10) * 10).toLocaleString('en-KE')} kWh/month`,
    inv: invKw, bat: batKwh,
  };
};
const SOLAR_PRICING = [
  { type: 'Residential Basic', ideal: 'Small homes, 3-4 rooms', ...PKG(3, 3, 5) },
  { type: 'Residential Standard', ideal: 'Medium homes, offices', popular: true, ...PKG(5, 5, 10) },
  { type: 'Residential Premium', ideal: 'Large homes, multiple ACs', ...PKG(10, 10, 15) },
  { type: 'Commercial Small', ideal: 'Shops, small factories', ...PKG(20, 20, 20) },
  { type: 'Commercial Medium', ideal: 'Schools, hotels, factories', ...PKG(50, 50, 50) },
  { type: 'Industrial', ideal: 'Large factories, farms', ...PKG(100, 100, 100, [18, 18]) },
].map((p: { popular?: boolean } & ReturnType<typeof PKG> & { type: string; ideal: string }) => ({
  popular: !!p.popular,
  ...p,
  includes: [`${p.panels}× ${PANEL_WATT} W panels`, `${p.inv} kW hybrid inverter`, `${p.bat} kWh lithium (LiFePO4) battery`, 'Installation and commissioning', '1-Year Workmanship Warranty'],
}));

// ==================== SOLAR BRANDS COMPARISON ====================
const SOLAR_BRANDS = [
  {
    name: 'JA Solar',
    origin: 'China',
    efficiency: '21.5%',
    warranty: '25 Years',
    tier: 'Tier 1',
    priceRange: 'Premium',
    bestFor: 'Commercial, Industrial'
  },
  {
    name: 'LONGi',
    origin: 'China',
    efficiency: '22.3%',
    warranty: '25 Years',
    tier: 'Tier 1',
    priceRange: 'Premium',
    bestFor: 'All applications'
  },
  {
    name: 'Jinko Solar',
    origin: 'China',
    efficiency: '21.8%',
    warranty: '25 Years',
    tier: 'Tier 1',
    priceRange: 'Mid-Premium',
    bestFor: 'Residential, Commercial'
  },
  {
    name: 'Trina Solar',
    origin: 'China',
    efficiency: '21.6%',
    warranty: '25 Years',
    tier: 'Tier 1',
    priceRange: 'Mid-Premium',
    bestFor: 'Large-scale projects'
  },
  {
    name: 'Canadian Solar',
    origin: 'Canada',
    efficiency: '21.1%',
    warranty: '25 Years',
    tier: 'Tier 1',
    priceRange: 'Mid-Range',
    bestFor: 'Budget-conscious'
  },
];

// ==================== INVERTER BRANDS ====================
const INVERTER_BRANDS = [
  { name: 'Sungrow', type: 'String/Hybrid', warranty: '10 Years', origin: 'China', priceRange: 'Mid-Premium' },
  { name: 'Deye', type: 'Hybrid', warranty: '5 Years', origin: 'China', priceRange: 'Budget' },
  { name: 'Growatt', type: 'Hybrid', warranty: '5 Years', origin: 'China', priceRange: 'Budget' },
  { name: 'SMA', type: 'String', warranty: '10 Years', origin: 'Germany', priceRange: 'Premium' },
  { name: 'Fronius', type: 'String', warranty: '10 Years', origin: 'Austria', priceRange: 'Premium' },
  { name: 'Victron', type: 'Off-Grid', warranty: '5 Years', origin: 'Netherlands', priceRange: 'Premium' },
];

// Before/after case studies are published only once verified and released by
// the client (data/caseStudies.ts). The draft that was here is not (2026-10-20).

// ==================== FAQ SECTION ====================
const SOLAR_FAQ = [
  {
    question: 'How much does a solar system cost in Kenya?',
    // From the same model as the package cards, so the two never disagree
    // (2026-10-25 audit: "from KES 350,000" sat beside a KES 481,000 card).
    // No price figures without a verified source (price policy 2026-11-13).
    answer: 'The cost depends on your energy use, the panel and battery brands, the battery size, and whether the system is grid-tied, hybrid or off-grid. We do not publish estimated prices: request a quotation and we will price the system for your site after a survey.'
  },
  {
    question: 'How long is the payback period for solar in Kenya?',
    // Range from the package cards' own prices and savings (2026-10-25 audit).
    // No assumed tariffs or prices (price policy 2026-11-13).
    answer: "Payback depends on your quoted price and your own tariff (your bill total divided by its kWh). Systems used mostly in daytime, such as shops and offices, pay back faster than homes that need a battery for the evening. After payback the savings continue for the rest of the panels' 25-year life, less maintenance and a battery replacement after roughly 10-12 years. The ROI calculator on this page works it out from your bill and a quotation."
  },
  {
    question: 'Do solar panels work during cloudy days or at night?',
    answer: 'Solar panels produce less power on cloudy days (about 25-40% of rated output) but still generate electricity. At night, panels don\'t produce power - that\'s where battery storage comes in. A properly sized battery bank stores daytime excess for evening use. Grid-tied systems can also draw from the grid when needed.'
  },
  {
    question: 'What maintenance do solar panels need?',
    answer: 'Solar panels are very low maintenance. Monthly cleaning with water to remove dust is usually sufficient. We recommend quarterly inspections for connections and annual professional checkups. Batteries (especially lead-acid) need more attention - monthly water level checks and equalization charges. Inverters typically need filter cleaning every 6 months.'
  },
  {
    question: 'Can I add a generator to my solar system?',
    answer: 'Absolutely! Hybrid solar-generator systems are very popular in Kenya due to grid unreliability. A hybrid inverter manages solar, battery, and generator inputs automatically. The generator only runs when solar and battery can\'t meet demand, which cuts generator run-hours and fuel use; how much depends on how much of your load falls in daylight. We specialize in these integrated systems.'
  },
  {
    question: 'Do you offer financing for solar installations?',
    answer: 'Payment terms are agreed per project and written into your quotation; a deposit with staged payments is common. Ask us when you request a quote.'
  },
  {
    question: 'What warranty do I get with solar panels?',
    answer: 'Tier-1 solar panels typically carry 25-year performance warranties (usually 80% or more of rated output at 25 years); the exact terms are on each manufacturer\'s datasheet. Inverters typically have 5-10 year warranties. Lithium batteries typically carry 10-year warranties, while lead-acid batteries have 2-3 year warranties. Our own installation workmanship carries a 1-year warranty.'
  },
  {
    question: 'How long does solar installation take?',
    answer: 'Installation time depends on system size and site: as a rough guide, residential systems (1-10kW) usually take a few days, commercial systems (10-50kW) one to two weeks, and industrial installations (100kW+) several weeks; the programme for your site is agreed in the quotation. This includes site preparation, panel mounting, electrical wiring, and commissioning. We work to minimize disruption to your daily activities.'
  },
];

// ==================== SOLAR GUARANTEES ====================
const SOLAR_GUARANTEES = [
  {
    title: '25-Year Panel Warranty',
    description: 'All our Tier-1 solar panels come with manufacturer 25-year performance warranty',
    icon: '🛡️'
  },
  {
    title: 'Written Yield Estimate',
    description: 'Your quotation states the expected yearly kWh from NASA sun-hour data, so the system can be checked against it',
    icon: '💰'
  },
  {
    title: 'Site Survey',
    description: 'Professional assessment of your property with detailed proposal - no obligation',
    icon: '📋'
  },
  {
    title: 'Mobile Workshop',
    description: 'Maintenance visits anywhere in Kenya by our mobile workshop — timing depends on distance',
    icon: '⚡'
  },
  {
    title: 'Engineered Installation',
    description: 'Designed and installed by our registered engineers to IEC standards',
    icon: '✅'
  },
  {
    title: 'Workmanship Guarantee',
    description: 'Installation faults are put right at our cost. Equipment warranties follow the manufacturer terms stated in your quotation',
    icon: '🔙'
  },
];

// ==================== WHY SOLAR IN KENYA ====================
const WHY_SOLAR_KENYA = [
  {
    stat: '5.5',
    label: 'Peak Sun Hours/Day',
    description: 'Kenya has excellent solar irradiation year-round'
  },
  {
    stat: '25+',
    label: 'Years Panel Life',
    description: 'Modern panels last 25-30 years with minimal degradation'
  },
  {
    stat: '2 yrs',
    label: 'Workmanship Warranty',
    description: 'On every installation we carry out'
  },
  {
    // Was a payback range from unsourced prices and assumed tariffs (price policy 2026-11-13).
    stat: '25',
    label: 'Year Panel Life',
    description: 'Payback is worked out from your quotation and your own tariff'
  },
];

// ==================== COMMON SOLAR FAULTS ====================
const SOLAR_FAULTS = [
  { code: 'SOL-001', title: 'Low Solar Production', severity: 'warning', description: 'Solar panels producing below expected output. This could indicate soiling, shading, degradation, or equipment malfunction.', causes: ['Panel soiling', 'Partial shading', 'Panel degradation', 'Faulty connections', 'Inverter issues'], solutions: ['Clean panels with soft brush and water', 'Remove shading obstacles', 'Check all DC connections', 'Verify inverter operation', 'Test individual string voltages'] },
  { code: 'SOL-002', title: 'Battery Overcharge', severity: 'critical', description: 'Battery voltage exceeding safe limits. This dangerous condition can cause battery damage, reduced lifespan, or thermal runaway.', causes: ['Charge controller malfunction', 'Wrong voltage settings', 'Temperature sensor failure', 'Oversized solar array'], solutions: ['Reduce charging current', 'Verify charge controller settings', 'Check temperature sensors', 'Inspect battery ventilation', 'Consider load diversion'] },
  { code: 'SOL-003', title: 'Grid Sync Failure', severity: 'critical', description: 'Inverter unable to synchronize with utility grid. System cannot export power or provide grid-tied operation.', causes: ['Grid voltage out of range', 'Frequency deviation', 'Ground fault detected', 'Anti-islanding trip', 'Communication failure'], solutions: ['Check utility supply quality', 'Verify grid parameters', 'Clear ground faults', 'Reset anti-islanding', 'Update inverter firmware'] },
  { code: 'SOL-004', title: 'MPPT Tracking Error', severity: 'warning', description: 'Maximum Power Point Tracker not optimizing panel output. System losing potential energy harvest.', causes: ['Rapid irradiance changes', 'Partial shading', 'Controller malfunction', 'Wiring issues', 'Panel mismatch'], solutions: ['Check for shading patterns', 'Verify string configuration', 'Update controller firmware', 'Inspect DC wiring', 'Test individual panels'] },
  { code: 'SOL-005', title: 'Battery Low State of Charge', severity: 'warning', description: 'Battery bank below minimum recommended charge level. Continued discharge may damage batteries.', causes: ['Insufficient solar input', 'Excessive load demand', 'Battery degradation', 'Charge controller fault', 'Weather conditions'], solutions: ['Reduce non-essential loads', 'Check solar production', 'Verify charge controller', 'Test battery capacity', 'Consider backup charging'] },
  { code: 'SOL-006', title: 'Inverter Overtemperature', severity: 'critical', description: 'Inverter temperature exceeding safe operating limits. Unit will derate or shut down to prevent damage.', causes: ['Blocked ventilation', 'Fan failure', 'High ambient temperature', 'Overloading', 'Dust accumulation'], solutions: ['Improve ventilation', 'Clean heat sinks', 'Replace cooling fans', 'Reduce load', 'Relocate if needed'] },
];

// ==================== MAINTENANCE SCHEDULE ====================
const MAINTENANCE_SCHEDULE = [
  { task: 'Visual inspection', frequency: 'Weekly', duration: '15 min', priority: 'routine' },
  { task: 'Panel cleaning', frequency: 'Monthly', duration: '1-2 hours', priority: 'routine' },
  { task: 'Battery water check', frequency: 'Monthly', duration: '30 min', priority: 'important' },
  { task: 'Connection tightening', frequency: 'Quarterly', duration: '1 hour', priority: 'important' },
  { task: 'Performance audit', frequency: 'Quarterly', duration: '2-3 hours', priority: 'important' },
  { task: 'Inverter service', frequency: 'Annually', duration: '4-6 hours', priority: 'critical' },
  { task: 'Battery load test', frequency: 'Annually', duration: '4 hours', priority: 'critical' },
  { task: 'Full system inspection', frequency: 'Annually', duration: '1 day', priority: 'critical' },
];

// ==================== EDUCATIONAL CONTENT ====================
const SOLAR_EDUCATION = [
  { title: 'How Solar Panels Work', content: 'Solar panels convert sunlight into electricity through photovoltaic cells. When sunlight hits the silicon cells, it knocks electrons loose, creating an electrical current. This DC power is then converted to AC by an inverter for use in your home or business.', icon: '☀️' },
  { title: 'Battery Storage Basics', content: 'Solar batteries store excess energy produced during the day for use at night or during power outages. Modern lithium batteries offer 10-15 year lifespans with 95% depth of discharge, while lead-acid batteries typically last 3-5 years with 50% DoD.', icon: '🔋' },
  { title: 'Grid-Tied vs Off-Grid', content: 'Grid-tied systems connect to the utility grid and can sell excess power. Off-grid systems are completely independent and require battery storage. Hybrid systems combine both approaches for maximum flexibility and reliability.', icon: '⚡' },
  { title: 'Sizing Your System', content: 'System size depends on your daily energy consumption, available roof space, and budget. In Kenya, expect 5-6 peak sun hours daily. A 5kW system produces about 20-25 kWh/day, suitable for a medium-sized home.', icon: '📐' },
  { title: 'Inverter Types Explained', content: 'String inverters connect multiple panels in series. Microinverters attach to individual panels for better shade tolerance. Hybrid inverters manage solar, battery, and grid connections, offering the most flexibility for Kenya conditions.', icon: '🔌' },
  { title: 'Maintenance Best Practices', content: 'Clean panels monthly during dry season. Check battery water levels (for lead-acid). Inspect connections quarterly. Monitor system performance daily through your inverter app. Schedule professional inspection annually.', icon: '🔧' },
];

// ==================== GUIDES ON REQUEST ====================
// Sent on WhatsApp on request; there is no file to download here, so no file
// size is shown (the sizes were invented; 2026-10-27 audit).
const SOLAR_DOWNLOADS = [
  { title: 'Solar System Sizing Guide', description: 'Complete guide to sizing your solar system for Kenya', type: 'PDF', icon: '📐' },
  { title: 'Solar Product Catalog 2026', description: 'Full catalog with panels, inverters, batteries, and pricing', type: 'PDF', icon: '📚' },
  { title: 'Solar ROI Calculator Spreadsheet', description: 'Excel calculator for solar investment analysis', type: 'XLSX', icon: '📊' },
  { title: 'Solar Maintenance Checklist', description: 'Monthly, quarterly, and annual maintenance tasks', type: 'PDF', icon: '✅' },
  { title: 'Solar Tax Incentives Guide', description: 'Guide to solar tax benefits in Kenya', type: 'PDF', icon: '💰' },
  { title: 'Solar System Wiring Diagrams', description: 'Technical diagrams for common configurations', type: 'PDF', icon: '⚡' },
];

const TAB_IDS = ['overview', 'shop', 'calculator', 'roi', 'booking', 'faults', 'maintenance', 'education', 'equipment', 'wiring', 'repair', 'design3d', 'webgl3d'] as const;
type TabType = typeof TAB_IDS[number];

// ==================== FLOATING WHATSAPP COMPONENT ====================
function FloatingWhatsApp() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <motion.a
      href="https://wa.me/254768860665?text=Hi%20EmersonEIMS,%20I'm%20interested%20in%20solar%20solutions"
      target="_blank"
      rel="noopener noreferrer"
      // The only text ("Chat Now") is hidden until hover, so the link had no name (axe link-name, 2026-11-25).
      aria-label="Chat with us on WhatsApp (opens in a new tab)"
      className="fixed bottom-6 right-6 z-50 bg-green-500 hover:bg-green-700 text-white p-4 rounded-full shadow-2xl flex items-center gap-3 group"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
      </svg>
      <span className="hidden group-hover:block pr-2 font-semibold">Chat Now</span>
    </motion.a>
  );
}

// ==================== URGENCY BANNER COMPONENT ====================
/*
 * FAKE URGENCY REMOVED, 2026-08-31.
 *
 * This rendered "SOLAR SAVINGS WEEK - 15% OFF All Systems!" above a live
 * countdown, and a "Claim Offer" button that opened WhatsApp pre-filled with
 * "I want the 15% Solar Savings Week discount!".
 *
 * The countdown was not counting down to anything. endDate was computed as
 * `new Date()` plus seven days INSIDE the effect, so it was re-derived on
 * every mount: every visitor saw a fresh 6d 23h 59m, the week never ended, and
 * the same "week" had been running for as long as the page had been live. A
 * customer arriving through that button had been told they were owed 15% off
 * by a deadline that did not exist.
 *
 * No start date, end date, eligible-product list, written terms or approved
 * source exists for this discount anywhere in the repository, so per the
 * standing rule it is not advertised at all rather than restated with
 * different numbers.
 *
 * The bar itself is kept, because the WhatsApp route off it is real and
 * converts — it now says what is actually true and offers the same contact.
 * A genuine promotion belongs behind a component that renders only when real
 * dates, terms and eligible products are supplied, and renders nothing
 * otherwise.
 */
function UrgencyBanner() {
  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-gradient-to-r from-amber-600 via-orange-500 to-red-500 text-white py-3 px-4"
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-center gap-4 text-center">
        <span className="font-bold text-lg">
          ☀️ Free solar site survey and system sizing across Kenya
        </span>
        <a
          href="https://wa.me/254768860665?text=I%20would%20like%20a%20solar%20site%20survey%20and%20quotation"
          className="bg-white text-orange-700 px-4 py-2 rounded-full font-bold hover:bg-amber-100 transition-all"
        >
          Talk to a Solar Engineer
        </a>
      </div>
    </motion.div>
  );
}


// ==================== MAIN COMPONENT ====================
export default function SolarBible() {
  const [selectedSystem, setSelectedSystem] = useState(SOLAR_SYSTEMS[0]);
  const [selectedLocation, setSelectedLocation] = useState('nairobi');
  const [activeTab, setActiveTab] = useHashTab<TabType>('overview', TAB_IDS);
  const galleryReady = useDecorationAfterEngineering();
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);

  // ==================== TABS ORGANIZED BY USER JOURNEY ====================
  const tabs: (SolarTab & { id: TabType })[] = [
    // TIER 1: Customer Entry Points (What customers see first)
    { id: 'overview', label: 'Solar Overview', icon: '☀️', badge: 'START' },
    { id: 'calculator', label: 'Size My System', icon: '🧮', badge: 'FREE' },
    { id: 'roi', label: 'Savings Calculator', icon: '💰', badge: 'FREE' },

    // TIER 2: Design tools
    { id: 'design3d', label: '3D Design Studio', icon: '🏗️', badge: 'PRO' },
    { id: 'webgl3d', label: 'True 3D Viewer', icon: '🎮', badge: 'NEW!' },

    // TIER 3: Technical Resources
    { id: 'equipment', label: 'Equipment DB', icon: '🔌', badge: `${TOTAL_EQUIPMENT}` },
    { id: 'wiring', label: 'Wiring Diagrams', icon: '⚡', badge: 'TECH' },
    { id: 'repair', label: 'Repair Guides', icon: '🔧', badge: 'DIY' },
    { id: 'faults', label: 'Fault Codes', icon: '⚠️', badge: 'HELP' },

    // TIER 4: Maintenance
    { id: 'maintenance', label: 'Maintenance', icon: '🗓️' },

    // TIER 5: Action & Education
    { id: 'shop', label: 'Shop Products', icon: '🛒', badge: 'BUY' },
    { id: 'booking', label: 'Book Install', icon: '📅', badge: 'SCHEDULE' },
    { id: 'education', label: 'Solar School', icon: '📚', badge: 'LEARN' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-900 to-black">
      {/* Urgency Banner */}
      <UrgencyBanner />

      {/* ==================== CINEMATIC HERO ==================== */}
      <motion.section
        style={{ opacity: heroOpacity }}
        className="relative min-h-[70vh] flex items-start justify-center overflow-hidden pt-10 md:pt-16"
      >
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-900/30 via-black to-orange-900/20" />
        <div className="absolute inset-0">
          {SOLAR_HERO_PARTICLES.map((p, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-amber-400/30 rounded-full"
              style={{ left: `${p.left}%`, top: `${p.top}%` }}
              animate={{
                y: [-20, 20],
                opacity: [0.3, 0.8, 0.3],
              }}
              transition={{
                duration: p.duration,
                repeat: Infinity,
                delay: p.delay,
              }}
            />
          ))}
        </div>

        {/* Sun rays effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-gradient-radial from-amber-500/20 via-transparent to-transparent rounded-full blur-3xl" />

        <div className="relative z-10 text-center px-6 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-sm mb-8">
              ☀️ A Practical Solar Resource for Kenya
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6"
          >
            <span className="text-white">Solar Power </span>
            <span className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 bg-clip-text text-transparent">in Kenya</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl md:text-2xl text-gray-300 mb-8 max-w-4xl mx-auto"
          >
            Your complete guide to solar energy in Kenya. From sizing calculators to installation,
            maintenance and payback — everything you need to harness the power of the sun.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-wrap justify-center gap-4 mb-12"
          >
            <a
              href="#pricing"
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold rounded-full hover:from-amber-400 hover:to-orange-500 transition-all shadow-lg shadow-amber-500/25"
            >
              View Solar Pricing
            </a>
            <a
              href="https://wa.me/254768860665?text=I%20want%20a%20free%20solar%20site%20survey"
              className="px-8 py-4 bg-white/10 backdrop-blur-md border border-white/30 text-white font-bold rounded-full hover:bg-white/20 transition-all"
            >
              Site Survey
            </a>
            <Link
              href="/solutions/solar-sizing"
              className="px-8 py-4 bg-green-500/20 border border-green-500/50 text-green-400 font-bold rounded-full hover:bg-green-500/30 transition-all"
            >
              Size Your System →
            </Link>
          </motion.div>

          {/* Hero Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6"
          >
            {/* Were "500+ systems installed", "2 MW+", "47 counties" and "98% client
                satisfaction" — none owner-confirmed (2026-10-19 re-audit). These are. */}
            {[
              ['1 year', 'Installation workmanship warranty'],
              ['< 4 h', 'Response in the Nairobi metro'],
              ['ISO 9001', '& KEBS registered'],
              ['Registered', 'Engineers'],
            ].map(([big, small]) => (
              <div key={small} className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <div className="text-2xl md:text-3xl font-bold text-amber-400">{big}</div>
                <p className="text-gray-400 text-sm mt-1">{small}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-8 h-12 rounded-full border-2 border-amber-400/50 flex items-start justify-center p-2">
            <motion.div
              className="w-2 h-2 bg-amber-400 rounded-full"
              animate={{ y: [0, 16, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>
      </motion.section>

      {/* Below the hero so the page h1 is near the top (2026-10-25 audit: h1 at 1,224 px). */}
      <B2BCommercialBand profile={B2B_PROFILES.solar} />

      {/* The free sizing tool — /solutions/solar (where this card was first
          placed) 308s here, so it was never seen (2026-10-19 re-audit). */}
      <SolarGeniusProCard />

      {/* ==================== ROTATING SOLAR GALLERY ==================== */}
      {galleryReady ? (
        <RingGallery
          items={SOLAR_RING}
          eyebrow="Solar Projects Across Kenya"
          heading="Powered by the Sun"
        />
      ) : <div className={GALLERY_PLACEHOLDER_CLASS} aria-hidden="true" />}

      {/* ==================== WHY SOLAR IN KENYA ==================== */}
      <section className="py-16 bg-gradient-to-b from-amber-900/10 to-transparent">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Why Solar Energy in <span className="text-amber-400">Kenya?</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Kenya's location on the equator makes it one of the best places in the world for solar energy
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {WHY_SOLAR_KENYA.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-gradient-to-br from-amber-500/10 to-orange-500/5 rounded-2xl p-6 border border-amber-500/20 text-center"
              >
                <div className="text-5xl font-bold text-amber-400 mb-2">{item.stat}</div>
                <div className="text-lg font-semibold text-white mb-2">{item.label}</div>
                <p className="text-gray-400 text-sm">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== TRANSPARENT PRICING ==================== */}
      <section id="pricing" className="py-20 bg-black/50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 text-sm mb-6">
              💰 Transparent Pricing
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Solar System <span className="text-amber-400">Pricing</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Typical system sizes and their expected output. Prices come with your quotation after a site survey.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOLAR_PRICING.map((pkg, index) => (
              <motion.div
                key={pkg.type}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`relative rounded-2xl p-6 border transition-all hover:scale-[1.02] ${
                  pkg.popular
                    ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/10 border-amber-500'
                    : 'bg-slate-900/50 border-slate-700 hover:border-amber-500/50'
                }`}
              >
                {pkg.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-500 text-black text-xs font-bold rounded-full">
                    MOST POPULAR
                  </span>
                )}
                <h3 className="text-xl font-bold text-white mb-2">{pkg.type}</h3>
                <div className="text-3xl font-bold text-amber-400 mb-1">{pkg.capacity}</div>
                <div className="text-lg text-gray-300 mb-4">
                  {pkg.price}
                </div>
                <p className="text-sm text-gray-400 mb-4">{pkg.ideal}</p>

                <div className="mb-4">
                  <p className="text-xs text-gray-400 uppercase mb-2">Includes:</p>
                  <ul className="space-y-1">
                    {pkg.includes.map(item => (
                      <li key={item} className="text-sm text-gray-300 flex items-center gap-2">
                        <span className="text-green-400">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-green-500/10 rounded-lg p-3 mb-4">
                  <p className="text-sm text-gray-400">Expected solar output:</p>
                  <p className="text-lg font-bold text-green-400">{pkg.output}</p>
                </div>

                <a
                  href={`https://wa.me/254768860665?text=Quote%20Request:%20${pkg.type}%20(${pkg.capacity})`}
                  className="block w-full bg-amber-500 hover:bg-amber-400 text-black text-center py-3 rounded-xl font-bold transition-all"
                >
                  Get Quote
                </a>
              </motion.div>
            ))}
          </div>

          <p className="text-center text-gray-400 text-sm mt-8">
            * Prices vary based on site conditions, battery configuration, and specific requirements.
            Contact us for a detailed quotation.
          </p>
        </div>
      </section>

      {/* ==================== BRAND COMPARISON ==================== */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Solar Panel <span className="text-amber-400">Brand Comparison</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              We only stock Tier-1 panels with proven performance and strong manufacturer warranties
            </p>
          </motion.div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Solar panel brand comparison table">
            <table className="w-full text-white">
              <thead>
                <tr className="border-b border-gray-700 bg-slate-900/50">
                  <th className="text-left p-4 text-amber-400">Brand</th>
                  <th className="text-left p-4 text-gray-400">Origin</th>
                  <th className="text-left p-4 text-gray-400">Efficiency</th>
                  <th className="text-left p-4 text-gray-400">Warranty</th>
                  <th className="text-left p-4 text-gray-400">Tier</th>
                  <th className="text-left p-4 text-gray-400">Price Range</th>
                  <th className="text-left p-4 text-gray-400">Best For</th>
                </tr>
              </thead>
              <tbody>
                {SOLAR_BRANDS.map((brand, index) => (
                  <motion.tr
                    key={brand.name}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="border-b border-gray-800 hover:bg-slate-900/50"
                  >
                    <td className="p-4 font-semibold text-white">{brand.name}</td>
                    <td className="p-4">{brand.origin}</td>
                    <td className="p-4 text-green-400 font-semibold">{brand.efficiency}</td>
                    <td className="p-4">{brand.warranty}</td>
                    <td className="p-4">
                      <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs">{brand.tier}</span>
                    </td>
                    <td className="p-4">{brand.priceRange}</td>
                    <td className="p-4 text-sm">{brand.bestFor}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>


      {/* ==================== FINANCING SECTION ==================== */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 text-sm mb-6">
                  💳 Payment Terms
                </span>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                  Can't Pay <span className="text-green-400">Upfront?</span> Ask About Terms.
                </h2>
                <p className="text-gray-400 mb-6">
                  Solar is an investment. We do not lend or arrange credit; payment terms are agreed
                  for each project and written into the quotation.
                </p>
                <ul className="space-y-4 mb-8">
                  <li className="flex items-center gap-3 text-gray-300">
                    <span className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">✓</span>
                    Payment terms agreed per project and written into your quotation
                  </li>
                  <li className="flex items-center gap-3 text-gray-300">
                    <span className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">✓</span>
                    A deposit, with staged payments tied to delivery and commissioning, is common
                  </li>
                  <li className="flex items-center gap-3 text-gray-300">
                    <span className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">✓</span>
                    Ask us when you request a quote; we will set out what is possible for your project
                  </li>
                </ul>
              </motion.div>
            </div>
            {/*
              SOLAR FINANCING CALCULATOR REMOVED (2026-09-21, owner
              instruction). Same reason as its siblings on the homepage and
              /generators: it published repayment terms for credit EmersonEIMS
              neither provides nor brokers. The solar system pricing on this
              page is unaffected — that is our own figure.
            */}
          </div>
        </div>
      </section>

      {/* ==================== GUARANTEES ==================== */}
      <section className="py-20 bg-gradient-to-b from-green-900/10 to-transparent">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Our <span className="text-green-400">Guarantees</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              What we commit to, in writing
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOLAR_GUARANTEES.map((guarantee, index) => (
              <motion.div
                key={guarantee.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-900/50 rounded-2xl p-6 border border-green-500/20 hover:border-green-500/50 transition-all"
              >
                <span className="text-4xl mb-4 block">{guarantee.icon}</span>
                <h3 className="text-xl font-bold text-white mb-2">{guarantee.title}</h3>
                <p className="text-gray-400 text-sm">{guarantee.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ENGINEERING REFERENCE ==================== */}
      <SolarEngineeringDeepDive />

      {/* ==================== FAQ SECTION ==================== */}
      <section className="py-20 bg-black/50">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Frequently Asked <span className="text-amber-400">Questions</span>
            </h2>
          </motion.div>

          <div className="space-y-4">
            {SOLAR_FAQ.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-slate-900/50 rounded-xl border border-slate-700 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="w-full p-6 text-left flex items-center justify-between hover:bg-slate-800/50 transition-all"
                >
                  <span className="text-white font-semibold pr-4">{faq.question}</span>
                  <span className={`text-amber-400 transition-transform ${expandedFaq === index ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>
                <AnimatePresence>
                  {expandedFaq === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-6 text-gray-400">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== DOWNLOADS SECTION ==================== */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm mb-6">
              📥 Free Resources
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Ask for Our <span className="text-blue-400">Solar Guides</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOLAR_DOWNLOADS.map((download, index) => (
              <motion.div
                key={download.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-900/50 rounded-2xl p-6 border border-slate-700 hover:border-blue-500/50 transition-all group"
              >
                <span className="text-4xl mb-4 block">{download.icon}</span>
                <h3 className="text-lg font-bold text-white mb-2">{download.title}</h3>
                <p className="text-gray-400 text-sm mb-4">{download.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-xs">{download.type}, sent on WhatsApp</span>
                  <a
                    href={`https://wa.me/254768860665?text=Please%20send%20me%20the%20${encodeURIComponent(download.title)}`}
                    className="text-blue-400 hover:text-blue-300 text-sm font-medium group-hover:underline"
                  >
                    Request on WhatsApp →
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== MAIN TABS SECTION ==================== */}
      {/* Rendered at its real height, not skipped (ROI CLS root cause, browser trace 2026-11-25):
          on phones app/globals.css gives every section after the first content-visibility:auto
          with a 500 px placeholder size, so these two sections (really ~1,800 and ~1,300 px)
          were laid out as 500 px each until scrolled near; when a visitor jumped to the tool
          tabs they took their real height and pushed the footer out of view (CLS 0.28).
          Opting out only the tools section and the section between it and the footer keeps the
          optimisation for the rest of the page. */}
      <section className="py-12 bg-gradient-to-b from-slate-900 to-black ![content-visibility:visible]">
        <div className="max-w-7xl mx-auto px-6">
          {/* Location & Weather */}
          <div className="flex items-center gap-4 flex-wrap mb-6">
            {/* A real label: the select had no accessible name (axe select-name, critical, 2026-11-25). */}
            <label htmlFor="solar-location" className="text-slate-300 text-sm">Your Location:</label>
            <select
              id="solar-location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 min-h-[44px] text-white text-sm"
            >
              {KENYA_LOCATIONS.map(loc => (
                <option key={loc} value={loc.toLowerCase().replace(/[^a-z]/g, '')}>{loc}</option>
              ))}
            </select>
            <div className="hidden lg:flex items-center gap-3">
              <WeatherWidget location={selectedLocation} />
            </div>
          </div>

          {/* System Type Selector */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {SOLAR_SYSTEMS.map(system => (
              <motion.button
                key={system.id}
                onClick={() => setSelectedSystem(system)}
                aria-pressed={selectedSystem.id === system.id}
                className={`p-4 rounded-xl border transition-all text-left ${
                  selectedSystem.id === system.id
                    ? 'bg-amber-500/20 border-amber-500 text-white'
                    : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="text-2xl mb-2">{system.icon}</div>
                <div className="font-medium text-sm">{system.name}</div>
                <div className="text-xs text-slate-400">{system.capacity}</div>
              </motion.button>
            ))}
          </div>

          {/* Tab Navigation: native links, so a click before hydration is not lost (2026-11-21). */}
          <SolarToolTabs tabs={tabs} active={activeTab} onSelect={setActiveTab} />

          {/* Tab Content: at least one screen tall in the server HTML, so a tool
              opened before hydration cannot push the footer down (CLS fix, 2026-11-25). */}
          <ToolPanelArea>
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Selected System Details */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                  <div className="flex items-start gap-4">
                    <div className="text-5xl">{selectedSystem.icon}</div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-white mb-2">{selectedSystem.name}</h2>
                      <p className="text-slate-400 mb-4">{selectedSystem.description}</p>
                      <div className="text-amber-400 font-medium">Typical Capacity: {selectedSystem.capacity}</div>
                    </div>
                  </div>
                </div>

                {/* Components & Tasks */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">📦 System Components</h3>
                    <ul className="space-y-2">
                      {selectedSystem.components.map((comp, i) => (
                        <li key={i} className="flex items-center gap-2 text-slate-300">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          {comp}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">🔧 Maintenance Tasks</h3>
                    <ul className="space-y-2">
                      {selectedSystem.maintenanceTasks.map((task, i) => (
                        <li key={i} className="flex items-center gap-2 text-slate-300">
                          <span className="text-green-400">✓</span>
                          {task}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Gallery */}
                <div className="mt-8">
                  <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                    ☀️ Our Solar Installations
                  </h3>
                  <CinematicImageGallery
                    images={heroGalleryImages}
                    layout="carousel"
                    showCaptions={true}
                    enableLightbox={true}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'shop' && (
              <motion.div
                key="shop"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.screen}
              >
                <SolarProductsShop />
              </motion.div>
            )}

            {activeTab === 'calculator' && (
              <motion.div
                key="calculator"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.sizing}
              >
                <SolarBibleEngine />
              </motion.div>
            )}

            {activeTab === 'roi' && (
              <motion.div
                key="roi"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.roi}
              >
                <SolarROICalculator />
              </motion.div>
            )}

            {activeTab === 'booking' && (
              <motion.div
                key="booking"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.screen}
              >
                <SolarInstallationBooking />
              </motion.div>
            )}

            {activeTab === 'faults' && (
              <motion.div
                key="faults"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                <h2 className="text-xl font-bold text-white mb-4">⚠️ Common Solar System Faults</h2>
                {SOLAR_FAULTS.map(fault => (
                  <div key={fault.code} className={`bg-slate-800/50 border rounded-xl p-6 ${
                    fault.severity === 'critical' ? 'border-red-500/50' : 'border-yellow-500/50'
                  }`}>
                    <div className="flex items-start gap-4">
                      <div className={`px-3 py-1 rounded-lg text-sm font-mono ${
                        fault.severity === 'critical' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {fault.code}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-2">{fault.title}</h3>
                        <p className="text-slate-400 mb-4">{fault.description}</p>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="text-sm font-medium text-slate-300 mb-2">Possible Causes:</h4>
                            <ul className="space-y-1">
                              {fault.causes.map((cause, i) => (
                                <li key={i} className="text-sm text-slate-400 flex items-center gap-2">
                                  <span className="text-red-400">•</span> {cause}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium text-slate-300 mb-2">Solutions:</h4>
                            <ul className="space-y-1">
                              {fault.solutions.map((sol, i) => (
                                <li key={i} className="text-sm text-slate-400 flex items-center gap-2">
                                  <span className="text-green-400">✓</span> {sol}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === 'maintenance' && (
              <motion.div
                key="maintenance"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.screen}
              >
                <SolarMaintenanceHub />
              </motion.div>
            )}

            {activeTab === 'education' && (
              <motion.div
                key="education"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                <h2 className="text-xl font-bold text-white mb-4">📚 Solar Education Center</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {SOLAR_EDUCATION.map((topic, i) => (
                    <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:border-amber-500/50 transition-all">
                      <div className="text-3xl mb-3">{topic.icon}</div>
                      <h3 className="text-lg font-bold text-white mb-2">{topic.title}</h3>
                      <p className="text-slate-400 text-sm leading-relaxed">{topic.content}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}


            {/* ==================== EQUIPMENT DATABASE TAB ==================== */}
            {activeTab === 'equipment' && (
              <motion.div
                key="equipment"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-white mb-2">🔋 Solar Equipment Database</h2>
                  <p className="text-amber-400 text-lg">{TOTAL_EQUIPMENT} products with their key specifications</p>
                  <p className="text-gray-400 text-sm mt-2">Prices change often, so none are listed here. Ask us for a current quote, or check a supplier&apos;s quote with the <a href="/solar-genius-pro#/quote-check" className="text-amber-400 underline">Quote Checker</a>.</p>
                </div>

                {/* Solar Panels Database */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
                  <h3 className="text-2xl font-bold text-amber-400 mb-4">☀️ Solar Panels ({SOLAR_PANELS_DATABASE.length} Models)</h3>
                  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Solar panels table">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-left">
                          <th className="p-3 text-amber-400">Brand</th>
                          <th className="p-3 text-amber-400">Model</th>
                          <th className="p-3 text-amber-400">Wattage</th>
                          <th className="p-3 text-amber-400">Efficiency</th>
                          <th className="p-3 text-amber-400">Type</th>
                          <th className="p-3 text-amber-400">Vmp</th>
                          <th className="p-3 text-amber-400">Imp</th>
                          <th className="p-3 text-amber-400">Warranty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SOLAR_PANELS_DATABASE.map((panel, i) => (
                          <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="p-3 text-white font-semibold">{panel.brand}</td>
                            <td className="p-3 text-gray-300">{panel.model}</td>
                            <td className="p-3 text-green-400 font-bold">{panel.wattage}W</td>
                            <td className="p-3 text-blue-400">{panel.efficiency}%</td>
                            <td className="p-3 text-purple-400">{panel.type}</td>
                            <td className="p-3 text-gray-400">{panel.vmp}V</td>
                            <td className="p-3 text-gray-400">{panel.imp}A</td>
                            <td className="p-3 text-gray-400">{panel.warranty.product}yr/{panel.warranty.performance}yr</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Inverters Database */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
                  <h3 className="text-2xl font-bold text-blue-400 mb-4">⚡ Inverters ({INVERTERS_DATABASE.length} Models)</h3>
                  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Inverters table">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-left">
                          <th className="p-3 text-blue-400">Brand</th>
                          <th className="p-3 text-blue-400">Model</th>
                          <th className="p-3 text-blue-400">Capacity</th>
                          <th className="p-3 text-blue-400">Type</th>
                          <th className="p-3 text-blue-400">MPPT</th>
                          <th className="p-3 text-blue-400">Max PV</th>
                          <th className="p-3 text-blue-400">Battery V</th>
                          <th className="p-3 text-blue-400">Efficiency</th>
                        </tr>
                      </thead>
                      <tbody>
                        {INVERTERS_DATABASE.map((inv, i) => (
                          <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="p-3 text-white font-semibold">{inv.brand}</td>
                            <td className="p-3 text-gray-300">{inv.model}</td>
                            <td className="p-3 text-green-400 font-bold">{(inv.ratedPower / 1000).toFixed(1)}kW</td>
                            <td className="p-3 text-purple-400">{inv.type}</td>
                            <td className="p-3 text-amber-400">{inv.mpptChannels}x MPPT</td>
                            <td className="p-3 text-gray-400">{(inv.maxDCPower / 1000).toFixed(1)}kW</td>
                            <td className="p-3 text-gray-400">{inv.batteryVoltage || 'N/A'}V</td>
                            <td className="p-3 text-blue-400">{inv.efficiency}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Batteries Database */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
                  <h3 className="text-2xl font-bold text-green-400 mb-4">🔋 Batteries ({BATTERIES_DATABASE.length} Models)</h3>
                  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Batteries table">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-left">
                          <th className="p-3 text-green-400">Brand</th>
                          <th className="p-3 text-green-400">Model</th>
                          <th className="p-3 text-green-400">Capacity</th>
                          <th className="p-3 text-green-400">Voltage</th>
                          <th className="p-3 text-green-400">Type</th>
                          <th className="p-3 text-green-400">DoD</th>
                          <th className="p-3 text-green-400">Cycles</th>
                          <th className="p-3 text-green-400">Warranty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {BATTERIES_DATABASE.map((bat, i) => (
                          <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="p-3 text-white font-semibold">{bat.brand}</td>
                            <td className="p-3 text-gray-300">{bat.model}</td>
                            <td className="p-3 text-green-400 font-bold">{bat.capacity}Ah</td>
                            <td className="p-3 text-amber-400">{bat.nominalVoltage}V</td>
                            <td className="p-3 text-purple-400">{bat.type}</td>
                            <td className="p-3 text-blue-400">{bat.maxDoD}%</td>
                            <td className="p-3 text-gray-400">{bat.cycleLife.toLocaleString()}</td>
                            <td className="p-3 text-gray-400">{bat.warranty}yr</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Cable Specifications */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
                  <h3 className="text-2xl font-bold text-orange-400 mb-4">🔌 Cable Sizing Guide</h3>
                  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cable sizing guide table">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-left">
                          <th className="p-3 text-orange-400">Size (mm²)</th>
                          <th className="p-3 text-orange-400">Max DC (A)</th>
                          <th className="p-3 text-orange-400">Max AC (A)</th>
                          <th className="p-3 text-orange-400">Resistance (Ω/km)</th>
                          <th className="p-3 text-orange-400">Voltage</th>
                          <th className="p-3 text-orange-400">Application</th>
                        </tr>
                      </thead>
                      <tbody>
                        {CABLE_SPECIFICATIONS.map((cable, i) => (
                          <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="p-3 text-white font-bold">{cable.crossSection} mm²</td>
                            <td className="p-3 text-green-400 font-bold">{cable.maxCurrentDC}A</td>
                            <td className="p-3 text-blue-400">{cable.maxCurrentAC}A</td>
                            <td className="p-3 text-gray-400">{cable.resistancePerKm}</td>
                            <td className="p-3 text-amber-400">{cable.voltageRating}V</td>
                            <td className="p-3 text-purple-400">{cable.application.join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== WIRING DIAGRAMS TAB ==================== */}
            {activeTab === 'wiring' && (
              <motion.div
                key="wiring"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-white mb-2">📐 Solar Wiring Diagrams</h2>
                  <p className="text-amber-400 text-lg">Professional ASCII Diagrams with Cable Sizing</p>
                  <p className="text-gray-400 text-sm mt-2">Complete wiring reference for solar installations</p>
                </div>

                {/* System Wiring Diagrams */}
                {WIRING_DIAGRAMS.map((diagram, i) => (
                  <div key={i} className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6 mb-6">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-3xl">
                        {diagram.systemType === 'Off-Grid' ? '🏠' :
                         diagram.systemType === 'Grid-Tied' ? '⚡' :
                         diagram.systemType === 'Hybrid' ? '🔄' :
                         diagram.systemType === 'Solar Pump' ? '💧' : '🔌'}
                      </span>
                      <div>
                        <h3 className="text-xl font-bold text-amber-400">{diagram.title}</h3>
                        <p className="text-gray-400 text-sm">{diagram.description}</p>
                        <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded mt-1 inline-block">{diagram.systemSize}</span>
                      </div>
                    </div>

                    {/* ASCII Diagram */}
                    <div className="bg-black rounded-xl p-4 mb-4 overflow-x-auto" tabIndex={0} role="region" aria-label={`${diagram.title} wiring diagram`}>
                      <pre className="text-green-400 text-xs font-mono whitespace-pre">{diagram.diagram}</pre>
                    </div>

                    {/* Components */}
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="bg-slate-800/50 rounded-xl p-4">
                        <h4 className="text-white font-bold mb-2">Components Used:</h4>
                        <ul className="space-y-1">
                          {diagram.components.map((comp, j) => (
                            <li key={j} className="text-gray-300 text-sm flex items-start gap-2">
                              <span className="text-green-400">•</span>
                              <span><strong>{comp.quantity}×</strong> {comp.name} - {comp.specifications}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-slate-800/50 rounded-xl p-4">
                        <h4 className="text-white font-bold mb-2">Protection Devices:</h4>
                        <ul className="space-y-1">
                          {diagram.protectionDevices.map((device, j) => (
                            <li key={j} className="text-gray-300 text-sm flex items-center gap-2">
                              <span className="text-amber-400">⚡</span> {device.device}: {device.rating} ({device.location})
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Cable Sizing Table */}
                    <div className="bg-slate-800/50 rounded-xl p-4">
                      <h4 className="text-white font-bold mb-2">Cable Sizing:</h4>
                      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cable sizing table">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-700 text-left">
                              <th className="p-2 text-amber-400">Segment</th>
                              <th className="p-2 text-amber-400">Cable Size</th>
                              <th className="p-2 text-amber-400">Length</th>
                              <th className="p-2 text-amber-400">Color</th>
                            </tr>
                          </thead>
                          <tbody>
                            {diagram.cableSizing.map((cable, j) => (
                              <tr key={j} className="border-b border-slate-800">
                                <td className="p-2 text-white">{cable.segment}</td>
                                <td className="p-2 text-green-400 font-bold">{cable.cableSize}</td>
                                <td className="p-2 text-gray-400">{cable.length}</td>
                                <td className="p-2 text-blue-400">{cable.color}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Common Connection Patterns */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
                  <h3 className="text-2xl font-bold text-blue-400 mb-4">🔗 Common Connection Patterns</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-black rounded-xl p-4">
                      <h4 className="text-amber-400 font-bold mb-2">Series Connection</h4>
                      <pre className="text-green-400 text-xs font-mono whitespace-pre">{COMMON_CONNECTION_PATTERNS.seriesConnection}</pre>
                    </div>
                    <div className="bg-black rounded-xl p-4">
                      <h4 className="text-amber-400 font-bold mb-2">Parallel Connection</h4>
                      <pre className="text-green-400 text-xs font-mono whitespace-pre">{COMMON_CONNECTION_PATTERNS.parallelConnection}</pre>
                    </div>
                    <div className="bg-black rounded-xl p-4">
                      <h4 className="text-amber-400 font-bold mb-2">MC4 Connector Assembly</h4>
                      <pre className="text-green-400 text-xs font-mono whitespace-pre">{COMMON_CONNECTION_PATTERNS.mc4Connection}</pre>
                    </div>
                    <div className="bg-black rounded-xl p-4">
                      <h4 className="text-amber-400 font-bold mb-2">48V Battery Bank (4×12V)</h4>
                      <pre className="text-green-400 text-xs font-mono whitespace-pre">{COMMON_CONNECTION_PATTERNS.batteryBankWiring}</pre>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== REPAIR GUIDES TAB ==================== */}
            {activeTab === 'repair' && (
              <motion.div
                key="repair"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-white mb-2">🔧 Step-by-Step Repair Guides</h2>
                  <p className="text-amber-400 text-lg">Professional Maintenance & Troubleshooting</p>
                  <p className="text-gray-400 text-sm mt-2">{ALL_MAINTENANCE_GUIDES.length} comprehensive guides for panels, inverters, batteries & wiring</p>
                </div>

                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 justify-center mb-6">
                  {['All', 'panel', 'inverter', 'battery', 'wiring', 'system'].map((cat) => (
                    <button
                      key={cat}
                      className="px-4 py-2 rounded-full bg-slate-800 border border-slate-700 text-gray-300 hover:border-amber-500 hover:text-amber-400 transition-all text-sm capitalize"
                    >
                      {cat === 'All' ? `All (${ALL_MAINTENANCE_GUIDES.length})` : cat}
                    </button>
                  ))}
                </div>

                {/* Guides List */}
                <div className="space-y-4">
                  {ALL_MAINTENANCE_GUIDES.map((guide, i) => (
                    <details key={i} className="bg-slate-900/50 border border-slate-700 rounded-2xl overflow-hidden group">
                      <summary className="p-6 cursor-pointer hover:bg-slate-800/50 transition-all flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="text-3xl">
                            {guide.category === 'Panel' ? '☀️' :
                             guide.category === 'Inverter' ? '⚡' :
                             guide.category === 'Battery' ? '🔋' :
                             guide.category === 'Wiring' ? '🔌' :
                             guide.category === 'Controller' ? '🎛️' : '🔧'}
                          </span>
                          <div>
                            <h3 className="text-lg font-bold text-white">{guide.title}</h3>
                            <div className="flex items-center gap-3 mt-1">
                              <span className={`px-2 py-0.5 rounded text-xs ${
                                guide.difficulty === 'Basic' ? 'bg-green-500/20 text-green-400' :
                                guide.difficulty === 'Intermediate' ? 'bg-amber-500/20 text-amber-400' :
                                guide.difficulty === 'Advanced' ? 'bg-orange-500/20 text-orange-400' :
                                'bg-red-500/20 text-red-400'
                              }`}>
                                {guide.difficulty}
                              </span>
                              <span className="text-gray-400 text-sm">⏱ {guide.estimatedTime}</span>
                              <span className="text-purple-400 text-xs px-2 py-0.5 bg-purple-500/20 rounded">{guide.category}</span>
                            </div>
                          </div>
                        </div>
                        <span className="text-amber-400 group-open:rotate-180 transition-transform">▼</span>
                      </summary>

                      <div className="px-6 pb-6 space-y-4">
                        {/* Safety Warnings */}
                        {guide.safetyWarnings && guide.safetyWarnings.length > 0 && (
                          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                            <h4 className="text-red-400 font-bold mb-2">⚠️ Safety Warnings</h4>
                            <ul className="space-y-1">
                              {guide.safetyWarnings.map((warning, j) => (
                                <li key={j} className="text-red-300 text-sm flex items-start gap-2">
                                  <span>•</span> {warning}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Tools Required */}
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                          <h4 className="text-blue-400 font-bold mb-2">🔧 Tools Required</h4>
                          <div className="flex flex-wrap gap-2">
                            {guide.tools.map((tool, j) => (
                              <span key={j} className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">{tool}</span>
                            ))}
                          </div>
                        </div>

                        {/* Step-by-Step Instructions */}
                        <div className="bg-slate-800/50 rounded-xl p-4">
                          <h4 className="text-amber-400 font-bold mb-4">📋 Step-by-Step Instructions</h4>
                          <div className="space-y-3">
                            {guide.steps.map((step, j) => (
                              <div key={j} className="flex gap-4 p-3 bg-black/30 rounded-lg">
                                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400 font-bold shrink-0">
                                  {step.stepNumber}
                                </div>
                                <div className="flex-1">
                                  <p className="text-white font-semibold">{step.title}</p>
                                  <p className="text-gray-400 text-sm mt-1">{step.description}</p>
                                  {step.warnings && step.warnings.length > 0 && step.warnings.map((warning, k) => (
                                    <p key={k} className="text-red-400 text-sm mt-1">⚠️ {warning}</p>
                                  ))}
                                  {step.tips && step.tips.length > 0 && step.tips.map((tip, k) => (
                                    <p key={k} className="text-green-400 text-sm mt-1">💡 {tip}</p>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Troubleshooting */}
                        {guide.troubleshooting && guide.troubleshooting.length > 0 && (
                          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
                            <h4 className="text-purple-400 font-bold mb-2">🔍 Troubleshooting</h4>
                            <div className="space-y-2">
                              {guide.troubleshooting.map((item, j) => (
                                <div key={j} className="bg-black/30 rounded-lg p-3">
                                  <p className="text-red-300 text-sm"><strong>Symptom:</strong> {item.symptom}</p>
                                  <p className="text-amber-300 text-sm mt-1"><strong>Causes:</strong> {item.causes.join(', ')}</p>
                                  <p className="text-green-300 text-sm mt-1"><strong>Solutions:</strong> {item.solutions.join('; ')}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </details>
                  ))}
                </div>

                {/* Inverter Fault Codes Reference */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6 mt-8">
                  <h3 className="text-2xl font-bold text-red-400 mb-4">⚠️ Inverter Fault Code Reference</h3>
                  <p className="text-gray-400 mb-4">Quick reference for common inverter error codes across major brands</p>
                  <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Inverter fault code reference table">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-left">
                          <th className="p-3 text-red-400">Brand</th>
                          <th className="p-3 text-red-400">Code</th>
                          <th className="p-3 text-red-400">Description</th>
                          <th className="p-3 text-red-400">Severity</th>
                          <th className="p-3 text-red-400">Solution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {INVERTER_FAULT_CODES.slice(0, 20).map((fault, i) => (
                          <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="p-3 text-white font-semibold">{fault.brand}</td>
                            <td className="p-3 text-amber-400 font-mono">{fault.code}</td>
                            <td className="p-3 text-gray-300">{fault.description}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-xs ${
                                fault.severity === 'Critical' ? 'bg-red-500/20 text-red-400' :
                                fault.severity === 'Error' ? 'bg-orange-500/20 text-orange-400' :
                                fault.severity === 'Warning' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-blue-500/20 text-blue-400'
                              }`}>
                                {fault.severity}
                              </span>
                            </td>
                            <td className="p-3 text-green-400 text-sm">{fault.solutions.join('; ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== 3D DESIGN STUDIO TAB ==================== */}
            {activeTab === 'design3d' && (
              <motion.div
                key="design3d"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.screen}
              >
                <Solar3DDesignStudio />
              </motion.div>
            )}



            {/* ==================== TRUE 3D WEBGL VIEWER TAB ==================== */}
            {activeTab === 'webgl3d' && (
              <motion.div
                key="webgl3d"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={TOOL_SLOT.screen}
              >
                <True3DWebGLViewer />
              </motion.div>
            )}




          </AnimatePresence>
          </ToolPanelArea>
        </div>
      </section>

      {/* ==================== FINAL CTA ==================== */}
      {/* Not skipped either: it sits between the tools and the footer (see the tools section). */}
      <section className="py-20 bg-gradient-to-r from-amber-600 via-orange-500 to-red-500 ![content-visibility:visible]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
            Ready to Harness the Power of the Sun?
          </h2>
          <p className="text-xl text-amber-100 mb-8">
            Book a site survey with our solar engineers. We design to your roof, load profile and budget.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://wa.me/254768860665?text=I%20want%20a%20free%20solar%20site%20survey"
              className="px-8 py-4 bg-white text-orange-700 font-bold rounded-full hover:bg-amber-100 transition-all shadow-lg"
            >
              📞 Book a Site Survey
            </a>
            <a
              href="tel:+254768860665"
              className="px-8 py-4 bg-white/20 backdrop-blur-md border border-white/30 text-white font-bold rounded-full hover:bg-white/30 transition-all"
            >
              Call +254 768 860 665
            </a>
          </div>
          {/*
            Survey request form, added 2026-08-25.
            This page ran 2,200 lines and closed with WhatsApp and a phone
            number only. Both require the visitor to switch app or speak to
            someone, and a solar buyer researching at 11pm will do neither —
            they leave. The two buttons stay; this gives the quiet majority a
            way to ask without a conversation.
          */}
          <div className="mx-auto mt-10 max-w-xl rounded-2xl bg-black/30 p-6 text-left backdrop-blur-sm">
            <p className="mb-5 text-sm font-semibold uppercase tracking-wider text-amber-100">
              Or have us call you back
            </p>
            <QuickInquiryForm
              service="Solar Installation"
              ctaLabel="Request my site survey"
              source="solar-hub"
            />
          </div>

          <p className="text-amber-200 text-sm mt-6">
            M-Pesa Payment: 0768860665 | Mon-Sat 8AM-6PM
          </p>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-black border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="text-white font-bold mb-4">Solar Solutions</h4>
              <ul className="space-y-2">
                <li><Link href="/solar" className="text-gray-400 hover:text-amber-400">Solar Installation</Link></li>
                <li><Link href="/solutions/solar-sizing" className="text-gray-400 hover:text-amber-400">System Sizing</Link></li>
                <li><Link href="/maintenance-hub/solar" className="text-gray-400 hover:text-amber-400">Solar Maintenance</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Generator Solutions</h4>
              <ul className="space-y-2">
                <li><Link href="/generators" className="text-gray-400 hover:text-amber-400">Generator Bible</Link></li>
                <li><Link href="/generator-oracle" className="text-gray-400 hover:text-amber-400">Generator Oracle</Link></li>
                <li><Link href="/generators/spare-parts" className="text-gray-400 hover:text-amber-400">Spare Parts</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Resources</h4>
              <ul className="space-y-2">
                <li><Link href="/case-studies" className="text-gray-400 hover:text-amber-400">Case Studies</Link></li>
                <li><Link href="/calculators" className="text-gray-400 hover:text-amber-400">Calculators</Link></li>
                <li><Link href="/maintenance-hub" className="text-gray-400 hover:text-amber-400">Maintenance Hub</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Contact</h4>
              <ul className="space-y-2">
                <li className="text-gray-400">📞 +254 768 860 665</li>
                <li className="text-gray-400">📞 +254 768 860 665</li>
                <li className="text-gray-400">📧 info@emersoneims.com</li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-800 text-center">
            <p className="text-slate-400 text-sm">
              © 2026 Emerson Industrial Maintenance Services Limited. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/*
        Inbound link to the Repair Centre. An audit on 2026-07-30 found this page
        — the main commercial solar page — had ZERO links to /repair-centre/solar,
        so the diagnostic guides got no internal authority from the one page most
        likely to send them qualified readers. Only the hub is linked, not the
        individual guides: the hub is enumerated in the registry and guarded in
        middleware, so this link cannot rot when articles are renamed.
      */}
      <section className="bg-slate-950 border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <p className="text-xs uppercase tracking-[0.2em] text-yellow-400 font-semibold mb-2">
            Free diagnostic guides
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight">
            Solar system already installed and underperforming?
          </h2>
          <p className="mt-3 text-slate-300 leading-relaxed max-w-3xl">
            Before you replace anything, work out what the array should be producing for the
            conditions on the day. Our engineers have written the same diagnostic sequence they use
            on site — yield loss, soiling and shading, charge controllers, and DC bus and isolation
            faults.
          </p>
          <Link
            href="/repair-centre/solar"
            className="inline-block mt-6 px-6 py-3 rounded-lg border border-yellow-500/60 text-yellow-300 hover:bg-yellow-500/10 transition-colors font-semibold"
          >
            Solar PV diagnosis &amp; repair guides
          </Link>
        </div>
      </section>

      {/* Solar CTA Section */}
      <ServiceCTASection
        title="Ready for Solar Power?"
        subtitle="From residential rooftop systems to commercial arrays covering hundreds of kW — we design, install, and maintain solar solutions across all 47 Kenya counties."
        primaryService="Solar Consultation"
        primaryLabel="Request Solar Consultation"
        secondaryServices={[
          { label: 'Solar Quote', service: 'Solar Design Quote' },
          { label: 'Hybrid System', service: 'Solar-Generator Hybrid' },
        ]}
        backgroundColor="from-yellow-900/50 to-orange-900/50"
        icon="☀️"
      />

      {/* Floating WhatsApp */}
      <FloatingWhatsApp />
    </div>
  );
}
