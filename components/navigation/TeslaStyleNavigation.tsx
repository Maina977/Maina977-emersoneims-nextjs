'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEngineeringIdle } from '@/lib/loading/resilientImport';
import Image from 'next/image';
import { SERVICE_ACTIONS } from '@/lib/serviceConnect/actions';
import { MORE_WIDTH, PREDICTED_ITEM_CLASS, PREDICTED_MORE_CLASS, fitNavItems } from './priorityPlus';
// framer-motion removed 2026-09-26 — see the note at the foot of this file.
// Every animation this component performs is now CSS; the keyframes live in
// app/globals.css under "NAVIGATION ANIMATIONS".

// Dynamically import language switcher (client-only)
// LanguageSwitcher import removed 2026-07-31 — the component is no longer
// rendered anywhere in this navigation. The file itself is retained for a
// future, real localisation effort.

interface TeslaStyleNavigationProps {
  activeSection?: string;
}

const HEAVY_APP_ROUTES = new Set<string>([
  '/aquascan-pro-v3',
  '/solar-genius-pro',
  '/solar-genius-pro/solar-dashboard',
  '/solar-genius-pro/design-studio',
  '/solar-genius-pro/fault-codes',
  '/solar-genius-pro/calculator-advanced',
  '/pro-building-suite',
  '/eims-pro',
  '/diagnostics',
]);

function prefetchForHref(href: string) {
  return !HEAVY_APP_ROUTES.has(href);
}

// ─────────────────────────────────────────────────────────────────────────────
// Mega Menu Data — every section trimmed to a single screen, no duplicates
// across menus. Maintenance Hubs live under SERVICES; AI tools under
// AI POWERHOUSE; case studies / coverage under RESOURCES.
// ─────────────────────────────────────────────────────────────────────────────
const MEGA_MENUS = {
  // HOME carries the company pages beneath it (owner decision 2026-07-31).
  // Following the pattern every other menu here uses, the FIRST item is the
  // page the top-level label refers to — so Home is still one click away — and
  // ABOUT and WHY US move off the top-level bar into this menu, which also
  // returns two slots to a bar that had none to spare.
  home: {
    title: 'EmersonEIMS',
    description: 'Who we are, why clients stay, and where we work',
    sections: [
      {
        title: 'The Company',
        items: [
          { href: '/', label: 'Home', icon: '🏠', desc: 'Front page' },
          { href: '/about-us', label: 'About Us', icon: '🏢', desc: 'Who we are and what we do' },
          { href: '/why-emersoneims', label: 'Why EmersonEIMS', icon: '⭐', desc: 'What sets our engineering apart' },
          { href: '/careers', label: 'Careers', icon: '💼', desc: 'Work with our engineers' },
        ],
      },
      {
        title: 'Proof of Work',
        items: [
          { href: '/case-studies', label: 'Case Studies', icon: '📈', desc: 'Projects we have delivered' },
          { href: '/gallery', label: 'Gallery', icon: '📷', desc: 'Site and workshop photography' },
          { href: '/certification', label: 'Operator Training', icon: '🎓', desc: 'Training at handover and on site' },
          { href: '/faq', label: 'FAQ', icon: '❓', desc: 'Common questions answered' },
        ],
      },
    ],
    cta: { href: '/contact', label: 'Talk to an Engineer', phone: '+254 768 860 665' },
  },
  // Every hub in lib/repair-centre/index.ts appears here. If a hub is added
  // there and not here, it is reachable only from /repair-centre itself.
  repairCentre: {
    title: 'Repair Centre',
    description: 'Free fault-diagnosis and repair guides written by our engineers',
    sections: [
      {
        title: 'Power Generation',
        items: [
          { href: '/repair-centre', label: 'All Guides', icon: '🛠️', desc: '15 categories · 39 guides' },
          { href: '/repair-centre/generators', label: 'Generator Repair', icon: '⚡', desc: 'Starting, shutdown & output faults' },
          { href: '/repair-centre/engine-systems', label: 'Engine Mechanical', icon: '⚙️', desc: 'Noise, bearings, oil pressure' },
          { href: '/repair-centre/fuel-systems', label: 'Fuel & Combustion', icon: '⛽', desc: 'Smoke, contamination, wet stacking' },
          { href: '/repair-centre/controllers', label: 'Controller Diagnostics', icon: '🎛️', desc: 'DSE, ComAp, SmartGen & more' },
          { href: '/repair-centre/fault-codes', label: 'Fault Codes', icon: '🔢', desc: 'J1939 SPN & FMI explained' },
        ],
      },
      {
        title: 'Backup & Renewable',
        items: [
          { href: '/repair-centre/inverters', label: 'Inverter Repair', icon: '🔌', desc: 'Output, charging & power stage' },
          { href: '/repair-centre/ups', label: 'UPS Repair', icon: '🔋', desc: 'Bypass, battery & autonomy' },
          { href: '/repair-centre/solar', label: 'Solar PV Diagnosis', icon: '☀️', desc: 'Yield loss, strings & DC bus' },
          { href: '/repair-centre/ats-changeover', label: 'ATS & Changeover', icon: '🔁', desc: 'Transfer and return faults' },
        ],
      },
      {
        title: 'Electrical & Electronics',
        items: [
          { href: '/repair-centre/motors', label: 'Motor Diagnosis', icon: '🌀', desc: 'Windings, single-phasing, overload' },
          { href: '/repair-centre/pumps', label: 'Pump Diagnosis', icon: '💧', desc: 'Borehole delivery & control' },
          { href: '/repair-centre/industrial-electronics', label: 'Drives & Electronics', icon: '📟', desc: 'VFD trips and DC bus' },
          { href: '/repair-centre/pcb-motherboards', label: 'PCB & Board Repair', icon: '🔬', desc: 'Shorted rails, component testing' },
        ],
      },
      {
        title: 'Method & Safety',
        items: [
          { href: '/repair-centre/safety', label: 'Safe Isolation', icon: '🛡️', desc: 'Proving dead, lockout, stored energy' },
          { href: '/repair-centre/testing-tools', label: 'Test Instruments', icon: '📏', desc: 'Measurement errors that mislead' },
        ],
      },
    ],
    cta: { href: '/contact', label: 'Talk to an Engineer', phone: '+254 768 860 665' },
  },
  // PRODUCTS (2026-11-06, external audit P4): what customers buy, in one menu.
  // Replaces the separate GENERATORS and SOLAR menus; their service and tool
  // links moved to SERVICES and ENGINEERING TOOLS.
  products: {
    title: 'Products',
    description: 'Equipment we supply, with published prices where we have them',
    sections: [
      {
        title: 'Generators',
        items: [
          { href: '/generators', label: 'New Generators', icon: '⚡', desc: 'VOLTKA, 10–3000 kVA' },
          { href: '/generators/used', label: 'Used Generators', icon: '♻️', desc: 'Inspected, 2-year warranty' },
          { href: '/generators/spare-parts', label: 'Spare Parts', icon: '🔩', desc: 'Filters, controllers, AVRs' },
          { href: '/brands', label: 'Brands', icon: '🏷️', desc: 'Cummins, Perkins, CAT' },
          { href: '/generators/leasing', label: 'Leasing Programs', icon: '💰', desc: 'Flexible terms' },
          { href: '/generators/rental', label: 'Rental', icon: '📦', desc: 'Short and long term' },
        ],
      },
      {
        title: 'Solar & Power',
        items: [
          { href: '/solar', label: 'Solar Systems', icon: '☀️', desc: 'Home, commercial, hybrid' },
          { href: '/services/solar-inverters', label: 'Solar Inverters', icon: '🔌', desc: 'Hybrid and off-grid' },
          { href: '/services/ups-systems', label: 'UPS Systems', icon: '🔋', desc: 'Sizing and batteries' },
          { href: '/services/ats-changeover', label: 'ATS / Changeover', icon: '🔀', desc: 'Automatic transfer' },
          { href: '/services/distribution-boards', label: 'Distribution Boards', icon: '🗄️', desc: 'Panels and switchgear' },
        ],
      },
      {
        title: 'Water & Waste',
        items: [
          { href: '/services/borehole-pumps', label: 'Borehole Pumps', icon: '💧', desc: 'Submersible and solar' },
          { href: '/services/hospital-incinerators', label: 'Incinerators', icon: '🔥', desc: 'Medical and industrial' },
          { href: '/pricing', label: 'Price Guides', icon: '🏷️', desc: 'What things cost' },
        ],
      },
    ],
    cta: { href: '/contact', label: 'Request a Quote', phone: '+254 768 860 665' },
  },
  aiPowerhouse: {
    title: 'AI Powerhouse',
    description: 'World-class AI tools for engineers and operators',
    sections: [
      {
        title: 'Live Workspaces',
        items: [
          { href: '/solutions/building', label: 'Pro Building Suite™', icon: '📐', desc: 'Wind, structural & daylight calculators', badge: 'FREE' },
          { href: '/diagnostics', label: 'Diagnostics Hub™', icon: '🔧', desc: '9-service Q&A & telemetry', badge: 'HOT' },
        ],
      },
      {
        title: 'Flagship Tools',
        items: [
          { href: '/generator-oracle', label: 'Generator Oracle™', icon: '🔮', desc: 'Fault codes & diagnosis', badge: 'FREE' },
          { href: '/plant-equipment-oracle', label: 'Plant & Equipment Oracle', icon: '🚜', desc: 'Excavator & loader codes', badge: 'NEW' },
          { href: '/marine-oracle', label: 'Marine Oracle', icon: '⚓', desc: 'Boat engines & electrics', badge: 'NEW' },
          { href: '/solar-genius-pro', label: 'Solar Genius Pro™', icon: '☀️', desc: 'Free solar sizing estimate', badge: 'FREE' },
          { href: '/aquascan-pro-v3', label: 'AquaScan Pro™', icon: '💧', desc: 'Borehole pre-screen · public data', badge: 'FREE' },
        ],
      },
      {
        title: 'AquaScan Pro Suite',
        items: [
          { href: '/aquascan-pro-v3', label: 'Borehole Pre-Screen', icon: '🔬', desc: 'Desktop site check before a survey' },
          { href: '/aquascan-pro-v3/methodology', label: 'How It Works', icon: '📄', desc: 'Data sources & limits' },
        ],
      },
      {
        title: 'Solar Genius Pro Suite',
        items: [
          { href: '/solar-genius-pro/design-studio', label: 'AI Design Studio', icon: '🎨', desc: 'Lay out a system' },
          { href: '/solar-genius-pro/solar-dashboard', label: 'Site & System Dashboard', icon: '📊', desc: 'Yield and status' },
          { href: '/solar-genius-pro/calculator-advanced', label: 'Solar System Calculator', icon: '🧮', desc: 'Size panels and batteries' },
          { href: '/solar-genius-pro/fault-codes', label: 'Inverter Fault Codes', icon: '⚠️', desc: 'Look up an inverter alarm' },
          { href: '/solar-genius-pro/fault-codes/must-inverter', label: 'MUST Inverter Codes', icon: '🔧', desc: 'Every MUST code, fixes and simulator' },
          { href: '/solar-genius-pro/fault-codes/shaoan-pump-inverter', label: 'SHAOAN Pump Inverter Codes', icon: '💧', desc: 'Solar pump codes, erase simulator, IGBT' },
          { href: '/solutions/solar-sizing', label: 'System Sizing', icon: '📐', desc: 'How sizing works' },
        ],
      },
      {
        title: 'Maintenance Hubs',
        items: [
          { href: '/maintenance-hub/generators', label: 'Generator Maintenance Hub', icon: '🛠️', desc: 'Schedules and checks' },
          { href: '/maintenance-hub/solar', label: 'Solar Maintenance Hub', icon: '🔆', desc: 'Panels, inverters, batteries' },
          { href: '/generators/maintenance-companion', label: 'Repair Companion', icon: '🧰', desc: 'Step-by-step repair aid' },
          { href: '/generator-problems', label: 'Common Problems', icon: '❓', desc: 'Symptoms and causes' },
        ],
      },
      {
        title: 'Hub & Capabilities',
        items: [
          { href: '/ai-tools', label: 'All AI Tools', icon: '🤖', desc: 'Central hub' },
          { href: '/ai-tools/capabilities', label: 'What Each Tool Does', icon: '📊', desc: 'Can and cannot do' },
          { href: '/troubleshooting', label: 'Troubleshooting Wizard', icon: '🧙', desc: 'Interactive solver' },
          { href: '/faults', label: 'Fault Code Guides', icon: '🧰', desc: 'Common alarms explained' },
        ],
      },
    ],
    cta: { href: '/contact', label: 'Get Started', phone: '+254 768 860 665' },
  },
  services: {
    title: 'Services & Maintenance',
    description: '9 core services — every sub-page lives at /services/<slug>',
    sections: [
      {
        title: 'Generators & Power',
        items: [
          { href: '/services', label: 'All Services', icon: '💡', desc: 'Browse everything' },
          { href: '/services/cummins-generators', label: 'Cummins-Powered Generators', icon: '⚡', desc: 'New VOLTKA · used Cummins · service', badge: '2-YR' },
          { href: '/services/generator-repairs', label: 'Generator Repairs', icon: '🔧', desc: 'Service & overhaul' },
          { href: '/services/ats-changeover', label: 'ATS / Changeover', icon: '🔁', desc: 'Auto transfer switches' },
          // 2026-12-16: r42 pages placed in the existing columns (a sixth column wrapped below the fold on laptops).
          { href: '/services/load-bank-testing', label: 'Load Bank Testing', icon: '📈', desc: 'Prove a generator at full load', badge: 'NEW' },
        ],
      },
      {
        title: 'Generator Service',
        items: [
          { href: '/generators/installation', label: 'Generator Installation', icon: '🔧', desc: 'Eight-stage setup' },
          { href: '/generators/maintenance', label: 'Generator Maintenance', icon: '🛠️', desc: 'Preventive and repair' },
          { href: '/generators/workshop-services', label: 'Workshop Repairs & Fabrication', icon: '🏭', desc: 'Rebuilds and custom steel' },
          { href: '/generators/systems', label: 'Systems Guide', icon: '📘', desc: 'How the parts fit together' },
        ],
      },
      {
        title: 'Renewable & Electrical',
        items: [
          { href: '/services/solar-energy', label: 'Solar Energy', icon: '☀️', desc: 'PV · hybrid · storage' },
          { href: '/services/ups-systems', label: 'UPS Systems', icon: '🔋', desc: 'Backup power' },
          { href: '/services/distribution-boards', label: 'Distribution Boards', icon: '🔌', desc: 'LV/MV switchgear' },
          { href: '/services/motor-rewinding', label: 'Motor Rewinding', icon: '🔄', desc: 'Motor repair' },
          { href: '/services/power-factor-correction', label: 'Power Factor Correction', icon: '⚙️', desc: 'Capacitor banks · lower kVA' },
          { href: '/solutions/high-voltage', label: 'Transformers & RMU', icon: '🏗️', desc: 'Install and maintain' },
          { href: '/repair-centre/industrial-electronics', label: 'PLC & VFD Repair', icon: '🖥️', desc: 'Drives, PLCs, controls' },
        ],
      },
      {
        // 2026-12-05: new Electronic Security & Perimeter Protection division.
        title: 'Security Systems',
        items: [
          { href: '/services/security-systems', label: 'Security Systems', icon: '🛡️', desc: 'Fencing · CCTV · backup power', badge: 'NEW' },
          { href: '/services/electric-fencing', label: 'Electric Fencing', icon: '⚡', desc: 'Install · repair · maintain' },
          { href: '/services/cctv-installation', label: 'CCTV Installation', icon: '📹', desc: 'Cameras · recording · remote view' },
        ],
      },
      {
        title: 'HVAC · Water · Waste',
        items: [
          { href: '/services/ac-installation', label: 'AC Installation', icon: '❄️', desc: 'HVAC & refrigeration' },
          { href: '/services/cold-rooms', label: 'Cold Rooms', icon: '🧊', desc: 'Install · repair · maintain' },
          { href: '/services/borehole-pumps', label: 'Borehole Pumps', icon: '💧', desc: 'Water systems' },
          { href: '/services/water-treatment', label: 'Water Treatment', icon: '🚰', desc: 'Filters · softeners · RO · UV' },
          { href: '/services/hospital-incinerators', label: 'Hospital Incinerators', icon: '🔥', desc: 'Medical waste' },
          { href: '/calculators', label: 'Power Calculators', icon: '🧮', desc: 'Sizing · ROI · load', badge: 'TOOLS' },
        ],
      },
    ],
    cta: { href: '/booking', label: 'Book Now', phone: '+254 782 914 717' },
  },
  resources: {
    title: 'Resources & Insights',
    description: 'Knowledge, stories, and nationwide coverage',
    sections: [
      {
        // Repair Centre — technical fault-diagnosis guides. Added as a
        // first-class Resources section so the articles are reachable through
        // normal navigation rather than only via search or the sitemap.
        title: 'Repair Centre',
        items: [
          { href: '/repair-centre', label: 'Repair Centre', icon: '🛠️', desc: 'Fault diagnosis & repair guides' },
          { href: '/repair-centre/generators', label: 'Generator Repair', icon: '⚡', desc: 'Starting, shutdown & output faults' },
          { href: '/repair-centre/inverters', label: 'Inverter Repair', icon: '🔌', desc: 'Output, charging & thermal faults' },
          { href: '/repair-centre/ups', label: 'UPS Repair', icon: '🔋', desc: 'Bypass, battery & autonomy faults' },
          { href: '/repair-centre/controllers', label: 'Controller Diagnostics', icon: '🎛️', desc: 'DSE, ComAp, SmartGen & more' },
        ],
      },
      {
        // SURFACED: the Solar / UPS Hub workspace was previously orphaned from
        // the navbar (only the Quick Access band on /resources linked it).
        // Hub pages now live as a first-class section in the Resources mega.
        title: 'Solar / UPS Hub',
        items: [
          { href: '/hub', label: 'Solar / UPS Hub', icon: '🔆', desc: 'Workspace overview' },
          { href: '/hub/simulator', label: 'UPS Simulator', icon: '🧪', desc: 'Sizing & runtime' },
          { href: '/hub/ups-lab', label: 'UPS Lab', icon: '🔋', desc: 'Battery + load tests' },
          { href: '/hub/verifier', label: 'Spec Verifier', icon: '✅', desc: 'Verify nameplate vs spec' },
          { href: '/hub/quote-audit', label: 'Quote Audit', icon: '🧾', desc: 'Vendor quote sanity check' },
          { href: '/hub/diagnostics', label: 'Hub Diagnostics', icon: '🔧', desc: 'Diagnostic workspace' },
        ],
      },
      {
        title: 'Knowledge & Learning',
        items: [
          { href: '/blog', label: 'Blog', icon: '📝', desc: 'Latest articles' },
          { href: '/knowledge-base', label: 'Knowledge Base', icon: '📚', desc: 'Guides & how-tos' },
          { href: '/technical-bible', label: 'Technical Bible', icon: '📖', desc: 'Deep reference' },
          { href: '/resources', label: 'Learning Hub', icon: '🎓', desc: 'All resources' },
          { href: '/faq', label: 'FAQ', icon: '❓', desc: 'Quick answers' },
          { href: '/certification', label: 'Operator Training', icon: '🏆', desc: 'Handover and on-site training' },
        ],
      },
      {
        title: 'Media',
        items: [
          // Site truth audit 2026-12-06: the YouTube channel and podcast entries pointed at media that does not exist.
          { href: '/media', label: 'Media & Social', icon: '🎬', desc: 'Facebook and Instagram' },
        ],
      },
      {
        title: 'Showcase',
        items: [
          { href: '/case-studies', label: 'Case Studies', icon: '📊', desc: 'Real outcomes' },
          { href: '/case-studies', label: 'Case Studies', icon: '🏥', desc: 'Verified client projects' },
          { href: '/gallery', label: 'Gallery', icon: '🖼️', desc: 'Project photos' },
          { href: '/innovations', label: 'Innovations', icon: '💡', desc: 'R&D & breakthroughs' },
          { href: '/industries', label: 'Industries', icon: '🏭', desc: 'Sectors served' },
        ],
      },
      {
        title: 'Coverage & Marketplace',
        items: [
          { href: '/kenya', label: '47 Counties', icon: '📍', desc: 'Kenya nationwide' },
          { href: '/locations', label: 'Service Locations', icon: '🗺️', desc: 'Areas we serve' },
          { href: '/marketplace', label: 'Partner Marketplace', icon: '🤝', desc: 'Partner programme' },
          { href: '/kenya', label: 'Kenya Hub', icon: '🇰🇪', desc: 'Country-wide' },
          { href: '/guides/emergency-response', label: 'Emergency Guide', icon: '🚨', desc: '24/7 response' },
        ],
      },
      {
        title: 'Careers',
        items: [
          { href: '/careers', label: 'Careers', icon: '💼', desc: 'Join the team' },
          { href: '/certification', label: 'Operator Training', icon: '📚', desc: 'Training for your team' },
        ],
      },
    ],
    cta: { href: '/contact', label: 'Talk to an Expert', phone: '+254 768 860 665' },
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROFESSIONAL NAVBAR - 8 top-level items
// All AI tools live inside the AI POWERHOUSE mega menu (no duplicates).
// All site pages reachable through one of: GENERATORS, SOLAR, AI POWERHOUSE,
// SERVICES, RESOURCES, ABOUT, CONTACT.
// ═══════════════════════════════════════════════════════════════════════════════
const NAV_ITEMS = [
  // ORDER IS COMMERCIAL PRIORITY, and it is load-bearing.
  //
  // Priority+ collapses from the END of this list, so whatever sits last is what
  // disappears into MORE first. The header container caps at 1440px, so eleven
  // items never all fit on the bar at any realistic laptop width — the question
  // was never whether something collapses, only WHAT.
  //
  // Measured before this reorder: at 1366px the bar was showing ABOUT and WHY US
  // while hiding GENERATORS and SOLAR. Those two are core commercial categories
  // and must never be the ones that go.
  //
  // The items that stay visible at every realistic width are the ones that sell.
  //
  // HOME is first by owner decision (2026-07-31). It was briefly removed on the
  // reasoning that the logo already links to / — that is the usual convention, but
  // the owner wants it explicit and that is the call that stands. It costs roughly
  // one slot on the bar, which Priority+ absorbs into MORE from the bottom of this
  // list rather than by dropping anything.
  // 2026-11-06 (external audit P4): built around what customers buy.
  // PRODUCTS replaces GENERATORS + SOLAR; AI SOLUTIONS is ENGINEERING TOOLS.
  { key: 'home', label: 'HOME', type: 'mega' },
  { key: 'products', label: 'PRODUCTS', type: 'mega' },
  { key: 'services', label: 'SERVICES', type: 'mega' },
  { key: 'repairCentre', label: 'REPAIR CENTRE', type: 'mega', featured: true },
  { key: 'aiPowerhouse', label: 'ENGINEERING TOOLS', type: 'mega', featured: true },
  // INDUSTRIES — direct link to the live B2B sector hub at /industries.
  // (A parallel /solutions/<sector> system was retired to avoid duplicating it.)
  { href: '/industries', label: 'INDUSTRIES', type: 'link' },
  { key: 'resources', label: 'RESOURCES', type: 'mega' },
  // Below here are the items that may fall into MORE. CONTACT is deliberately
  // last: the pinned GET QUOTE button next to it goes to the same conversion
  // path and is never allowed to overflow, so nothing is lost by CONTACT
  // collapsing.
  // ABOUT and WHY US now live inside the HOME menu above.
  // PHASE 4 removed from the bar 2026-07-31. It had TWO visitors in the whole
  // analytics history against 43 for /about-us and 20 for /industries, and its
  // content is an internal roadmap — "Five Pillars", "Strategic Goals",
  // "Establish EmersonEIMS as the market leader". "PHASE 4" means nothing to a
  // technician looking for a generator repair, and it was holding a top-level
  // slot with a NEW badge on a bar where commercial categories were being
  // pushed into MORE. The page still exists at /phase-4.
  { href: '/contact', label: 'CONTACT', type: 'link' },
];

function TeslaStyleNavigationInner({
  activeSection = 'hero',
}: TeslaStyleNavigationProps) {
  // Solar performance (2026-11-25): on Solar pages, menu-link prefetches wait
  // while the tool's code is downloading (or the page hold is active), then run
  // as before. Measured: 3-4 prefetches (/, /contact, /industries) started at the
  // same moment as the workspace download and stalled with it. Other pages: unchanged.
  const pathname = usePathname();
  const engineeringIdle = useEngineeringIdle();
  const holdPrefetch = (pathname?.startsWith('/solar') ?? false) && !engineeringIdle;
  const pf = (href: string) => !holdPrefetch && prefetchForHref(href);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeMega, setActiveMega] = useState<string | null>(null);
  const [mobileSubmenu, setMobileSubmenu] = useState<string | null>(null);
  const megaTimeout = useRef<NodeJS.Timeout | null>(null);

  // ── Priority+ overflow ────────────────────────────────────────────────────
  // Adding REPAIR CENTRE to the bar pushed RESOURCES, PHASE 4 and CONTACT off
  // screen at 1366px — the most common laptop width — and CONTACT is the worst
  // item to lose. A horizontal scrollbar was considered and rejected: users do
  // not discover horizontally-scrolled nav items, so it hides rather than solves,
  // and it reads as an unfinished layout.
  //
  // Instead the bar measures itself and moves whatever does not fit into a MORE
  // menu. Nothing is ever lost at any width, and adding a future nav item cannot
  // silently drop an existing one.
  const navRowRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tailRef = useRef<HTMLDivElement | null>(null);
  const itemWidths = useRef<number[]>([]);
  const [visibleCount, setVisibleCount] = useState(NAV_ITEMS.length);
  // Until the bar has measured itself, the server-rendered breakpoint classes
  // (./priorityPlus) decide what is shown, so hydration does not move the bar.
  const [measured, setMeasured] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);

  useEffect(() => {
    const row = navRowRef.current;
    if (!row) return;

    // Width of every item, including the ones currently collapsed into MORE
    // (2026-11-22). A hidden item reads offsetWidth 0, so it is measured by
    // showing it for the duration of one synchronous read: no frame is painted
    // in between, so nothing flickers. This replaces a cache that kept the FIRST
    // width it saw, which was often taken in the fallback font before Inter had
    // loaded (up to 12 px wider per item) and so kept an item in MORE that fits.
    const widths = itemWidths.current;
    const naturalWidth = (el: HTMLDivElement | null | undefined) => {
      if (!el) return 0;
      if (el.offsetWidth > 0) return el.offsetWidth;
      const prev = el.style.display;
      el.style.display = 'block';
      const w = el.offsetWidth;
      el.style.display = prev;
      return w;
    };

    const measure = () => {
      for (let i = 0; i < NAV_ITEMS.length; i++) {
        const w = naturalWidth(itemRefs.current[i]);
        if (w > 0) widths[i] = w;
      }
      const rowWidth = row.clientWidth;
      const tailWidth = tailRef.current?.offsetWidth ?? 0;

      // THE GAP IS PART OF THE WIDTH. The row is `flex gap-1 xl:gap-2`, so with
      // n items on the bar the browser also lays out (n-1) gaps. Summing only
      // offsetWidth understated the real content width by roughly 80px at
      // eleven items, so one item too many was kept on the bar.
      //
      // That mattered more than it sounds. The row is `justify-end`, and when a
      // flex row overflows with justify-content:flex-end the excess spills out
      // of the START edge — leftwards, straight over the logo. Measured on the
      // live site: at 1440px the HOME button rendered at x=44 while its own
      // parent began at x=122, sitting on top of a logo occupying x=32..98.
      //
      // It also could not be caught by the existing measurement, because
      // leftward overflow does not register in scrollWidth: the row reported
      // scrollWidth === clientWidth while visibly overlapping the logo. Hence
      // this is fixed by counting the gap rather than by watching for overflow.
      const rowStyle = getComputedStyle(row);
      const gap = parseFloat(rowStyle.columnGap || rowStyle.gap || '0') || 0;

      // A width we have not captured yet must NOT be treated as fitting for
      // free — doing so inflated the count until the bar overflowed and pushed
      // MORE itself out of reach. fitNavItems returns null then, and the next
      // frame measures again.
      const fit = fitNavItems(NAV_ITEMS.map((_, i) => widths[i] ?? 0), rowWidth, tailWidth, gap, MORE_WIDTH);
      if (fit === null) return;
      setVisibleCount(prev => (prev === fit ? prev : fit));
      setMeasured(true);
    };

    // Widths are only readable once the row has laid out, and on a slow first
    // paint some are still zero. Keep measuring across a few frames until every
    // item has reported a width, then let ResizeObserver take over.
    let frames = 0;
    const settle = () => {
      measure();
      const allKnown = NAV_ITEMS.every((_, i) => (widths[i] ?? 0) > 0);
      if (!allKnown && frames++ < 30) requestAnimationFrame(settle);
    };
    settle();

    const ro = new ResizeObserver(measure);
    ro.observe(row);
    window.addEventListener('resize', measure);
    // The webfont changes item widths without resizing the row, so measure
    // again once it has loaded.
    let live = true;
    document.fonts?.ready.then(() => { if (live) measure(); }).catch(() => { /* measured already */ });
    return () => {
      live = false;
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  const itemClass = (i: number) => (measured ? (i < visibleCount ? '' : 'hidden') : PREDICTED_ITEM_CLASS[i] ?? '');
  const mobileMenuId = 'tesla-primary-mobile-menu';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
      if (activeMega) setActiveMega(null);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeMega]);

  // Close menu on Escape + prevent background scroll while open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setActiveMega(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen]);

  const handleMegaEnter = (key: string) => {
    if (megaTimeout.current) clearTimeout(megaTimeout.current);
    setActiveMega(key);
  };

  const handleMegaLeave = () => {
    megaTimeout.current = setTimeout(() => setActiveMega(null), 150);
  };

  return (
    <>
      {/* Desktop mega-menu backdrop — dims the rest of the page so dropdown
          contents stay readable instead of bleeding into page content */}
      {activeMega && (
        <div
          key="mega-backdrop"
          aria-hidden="true"
          className="nav-anim-fade fixed inset-0 z-40 bg-black/70 backdrop-blur-sm hidden lg:block"
          onMouseEnter={() => setActiveMega(null)}
        />
      )}

      <nav
        data-active-section={activeSection}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-black/95 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/20'
            : 'bg-gradient-to-b from-black/85 via-black/60 to-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-6 h-16 lg:h-[72px]">
            {/* Logo — slim, professional */}
            <Link
              href="/"
              prefetch={holdPrefetch ? false : undefined}
              aria-label="Emerson EiMS — Reliable Power. Without Limits."
              className="flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md"
            >
              <Image
                src="/images/logo-tagline.png"
                alt="EmersonEIMS — Reliable Power. Without Limits."
                width={240}
                height={60}
                priority
                sizes="(max-width: 640px) 120px, (max-width: 1024px) 150px, 180px"
                className="h-9 sm:h-10 lg:h-11 w-auto object-contain transition-opacity duration-200 hover:opacity-90"
              />
            </Link>

            {/* Desktop Navigation — clean, evenly spaced */}
            {/* min-w-0 is load-bearing. A flex child defaults to min-width:auto, so it
                refuses to shrink below its content and instead overflows its PARENT.
                Measured on the live site at a 1366px viewport this row reported
                clientWidth 1701 — wider than the screen — so the overflow logic
                correctly concluded everything fitted and MORE never appeared.
                With min-w-0 the row shrinks to the width actually available and the
                measurement becomes true. */}
            {/* nav-caps-font (app/layout.tsx): a fallback face matched to Inter's
                upper-case width, so the labels do not move when Inter loads. */}
            <div ref={navRowRef} className="nav-caps-font hidden lg:flex items-center flex-1 min-w-0 justify-end gap-1 xl:gap-2">
              {NAV_ITEMS.map((item) =>
                item.type === 'mega' && item.key ? (
                  <div
                    key={item.key}
                    ref={el => { itemRefs.current[NAV_ITEMS.indexOf(item)] = el; }}
                    className={`relative ${itemClass(NAV_ITEMS.indexOf(item))}`}
                    onMouseEnter={() => handleMegaEnter(item.key!)}
                    onMouseLeave={handleMegaLeave}
                  >
                    <button
                      className={`relative px-3 xl:px-4 py-2 text-xs xl:text-[12px] font-semibold tracking-[0.08em] uppercase transition-colors duration-200 flex items-center gap-1.5 whitespace-nowrap rounded-md ${
                        activeMega === item.key
                          ? 'text-white'
                          : (item as { featured?: boolean }).featured
                            ? 'text-amber-300 hover:text-amber-200'
                            : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {item.label}
                      {(item as { featured?: boolean }).featured && (
                        <span className="ml-0.5 inline-block w-1 h-1 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
                      )}
                      <svg
                        className={`w-3 h-3 transition-transform duration-200 ${activeMega === item.key ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                      </svg>
                      <span
                        className={`absolute left-3 right-3 -bottom-px h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent transition-opacity duration-200 ${
                          activeMega === item.key ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    </button>
                  </div>
                ) : (
                  <div
                    key={item.href}
                    ref={el => { itemRefs.current[NAV_ITEMS.indexOf(item)] = el; }}
                    className={itemClass(NAV_ITEMS.indexOf(item))}
                  >
                  <Link
                    href={item.href!}
                    prefetch={pf(item.href!)}
                    className="px-3 xl:px-4 py-2 text-xs xl:text-[12px] font-semibold tracking-[0.08em] uppercase transition-colors duration-200 whitespace-nowrap rounded-md text-white/75 hover:text-white"
                  >
                    {item.label}
                  </Link>
                  </div>
                )
              )}

              {/* Priority+ overflow. Only appears when the bar genuinely runs out
                  of room, so nothing is ever dropped at any viewport width. */}
              {(!measured || visibleCount < NAV_ITEMS.length) && (
                <div
                  className={measured ? 'relative' : `relative ${PREDICTED_MORE_CLASS}`}
                  onMouseEnter={() => setOverflowOpen(true)}
                  onMouseLeave={() => setOverflowOpen(false)}
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={overflowOpen}
                    onClick={() => setOverflowOpen(v => !v)}
                    className={`relative px-3 xl:px-4 py-2 text-xs xl:text-[12px] font-semibold tracking-[0.08em] uppercase transition-colors duration-200 flex items-center gap-1.5 whitespace-nowrap rounded-md ${overflowOpen ? 'text-white' : 'text-white/75 hover:text-white'}`}
                  >
                    More
                    <svg className={`w-3 h-3 transition-transform duration-200 ${overflowOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    </svg>
                    <span className={`absolute left-3 right-3 -bottom-px h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent transition-opacity duration-200 ${overflowOpen ? 'opacity-100' : 'opacity-0'}`} />
                  </button>

                  {overflowOpen && (
                    <div className="nav-anim-drop-sm absolute right-0 top-full mt-1 min-w-[220px] rounded-xl bg-gray-950 border border-amber-500/20 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.9)] py-2 z-50">
                        {NAV_ITEMS.slice(visibleCount).map(over =>
                          over.type === 'mega' && over.key ? (
                            <button
                              key={over.key}
                              onClick={() => { setOverflowOpen(false); handleMegaEnter(over.key!); }}
                              className="w-full text-left px-4 py-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-white/75 hover:text-white hover:bg-white/5 transition-colors"
                            >
                              {over.label}
                            </button>
                          ) : (
                            <Link
                              key={over.href}
                              href={over.href!}
                              prefetch={pf(over.href!)}
                              onClick={() => setOverflowOpen(false)}
                              className="block px-4 py-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-white/75 hover:text-white hover:bg-white/5 transition-colors"
                            >
                              {over.label}
                            </Link>
                          )
                        )}
                    </div>
                  )}
                </div>
              )}

              {/* Pinned CTA — measured as a reserved tail and never allowed to
                  overflow into MORE.

                  LANGUAGE SWITCHER REMOVED 2026-07-31. It offered eleven languages
                  and delivered none of them. Only nine strings were ever translated
                  — all of them nav labels — and the component that consumed them,
                  SciFiHeader, is not imported by any route. The navigation that is
                  actually rendered site-wide, this file, calls useTranslation zero
                  times. Selecting Kiswahili, French, Arabic, Amharic or Somali
                  changed nothing whatsoever on screen.

                  Advertising a capability the site does not have is worse than not
                  offering it, particularly to the engineers and institutions this
                  site is written for. components/shared/LanguageSwitcher.tsx is left
                  in place so a real localisation effort can use it — but it must not
                  be shown again until the site is genuinely translated.

                  GET QUOTE was href="tel:..." on a DESKTOP-ONLY bar, where a tel:
                  link does nothing useful. A button promising a quote that silently
                  does nothing is the same class of problem. It now goes to /contact,
                  which carries the working enquiry form, WhatsApp and the phone
                  number — a real quote path. */}
              <div ref={tailRef} className="ml-2 pl-3 flex items-center gap-3 border-l border-white/10">
                <Link
                  href="/contact?type=quote"
                  prefetch={pf('/contact')}
                  className="px-4 py-2 text-xs xl:text-[12px] font-bold tracking-[0.08em] uppercase rounded-md bg-amber-500 text-black hover:bg-amber-400 transition-colors duration-200 whitespace-nowrap"
                >
                  Get Quote
                </Link>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              className="lg:hidden relative p-2 text-white/90 hover:text-white transition-colors rounded-md hover:bg-white/10"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              aria-controls={mobileMenuId}
            >
              {/* Hamburger -> X. Same 6px offsets and 45deg rotations the
                  variants used, driven by a class instead of an engine. */}
              <div className="w-6 h-6 flex flex-col justify-center items-center">
                <span
                  className={`w-6 h-0.5 bg-current block mb-1.5 origin-center rounded-full transition-transform duration-200 ${
                    isMenuOpen ? 'translate-y-[6px] rotate-45' : ''
                  }`}
                />
                <span
                  className={`w-6 h-0.5 bg-current block mb-1.5 rounded-full transition-opacity duration-200 ${
                    isMenuOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <span
                  className={`w-6 h-0.5 bg-current block origin-center rounded-full transition-transform duration-200 ${
                    isMenuOpen ? '-translate-y-[6px] -rotate-45' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Mega Menu Dropdowns */}
        {activeMega && MEGA_MENUS[activeMega as keyof typeof MEGA_MENUS] && (
          <div
            className="nav-anim-drop absolute left-0 right-0 bg-gray-950 border-b border-amber-500/20 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.9)] z-50"
            onMouseEnter={() => handleMegaEnter(activeMega)}
            onMouseLeave={handleMegaLeave}
          >
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {(() => {
                  const menu = MEGA_MENUS[activeMega as keyof typeof MEGA_MENUS];
                  // Adaptive column count: one column per section + one for the CTA.
                  // Resources now has 4 sections (added Solar / UPS Hub) so the grid
                  // must scale to 5 columns; Tailwind needs literal class names.
                  const colsClass =
                    menu.sections.length >= 4
                      ? 'grid lg:grid-cols-5 gap-8'
                      : 'grid lg:grid-cols-4 gap-8';
                  return (
                    <div className={colsClass}>
                      {/* Menu Sections */}
                      {menu.sections.map((section) => (
                        <div key={section.title}>
                          <h3 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-4">
                            {section.title}
                          </h3>
                          <ul className="space-y-2">
                            {section.items.map((item) => (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  prefetch={pf(item.href)}
                                  className="group flex items-start gap-3 p-3 rounded-xl hover:bg-white/5 transition-all duration-300"
                                  onClick={() => setActiveMega(null)}
                                >
                                  <span className="text-2xl">{item.icon}</span>
                                  <div>
                                    <div className="font-semibold text-white group-hover:text-amber-400 transition-colors">
                                      {item.label}
                                    </div>
                                    <div className="text-xs text-white/50">{item.desc}</div>
                                  </div>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      
                      {/* CTA Section */}
                      <div className="lg:border-l lg:border-white/10 lg:pl-8">
                        <h3 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-4">
                          Get Started
                        </h3>
                        <div className="bg-gradient-to-br from-amber-500/20 to-amber-600/10 rounded-2xl p-6 border border-amber-500/20">
                          <h4 className="text-lg font-bold text-white mb-2">{menu.title}</h4>
                          <p className="text-sm text-white/70 mb-4">{menu.description}</p>
                          <Link
                            href={menu.cta.href}
                            className="block w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold rounded-xl text-center hover:from-amber-500 hover:to-amber-600 transition-all transform hover:scale-[1.02] shadow-lg shadow-amber-500/30"
                            onClick={() => setActiveMega(null)}
                          >
                            {menu.cta.label}
                          </Link>
                          <a
                            href={`tel:${menu.cta.phone.replace(/\s/g, '')}`}
                            className="block mt-3 text-center text-amber-400 hover:text-amber-300 transition-colors"
                          >
                            📞 {menu.cta.phone}
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
          </div>
        )}
      </nav>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <>
          <div
            className="nav-anim-fade fixed inset-0 bg-black/60 backdrop-blur-sm z-[55] lg:hidden"
            onClick={() => setIsMenuOpen(false)}
          />
          <div
            id={mobileMenuId}
            // z-[60]: above the floating launcher / Emergency pill (z-50), which
            // otherwise sat on top of the open drawer and covered its Service
            // Connect grid (seen in the 2026-10-18 screenshots).
            className="nav-anim-slide fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-gray-900 z-[60] lg:hidden overflow-y-auto"
          >
              <div className="p-6">
                {/* Mobile Header */}
                <div className="flex items-center justify-between mb-8">
                  <span className="text-lg font-bold text-white">Menu</span>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="p-2 text-white/60 hover:text-white rounded-lg hover:bg-white/10"
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Mobile Nav Items */}
                <nav className="space-y-2">
                  {NAV_ITEMS.map((item) =>
                    item.type === 'mega' && item.key ? (
                      <div key={item.key}>
                        <button
                          onClick={() => setMobileSubmenu(mobileSubmenu === item.key ? null : item.key!)}
                          className="w-full flex items-center justify-between px-4 py-3 text-white/80 hover:text-white rounded-xl hover:bg-white/5 transition-all"
                        >
                          <span className="font-semibold">{item.label}</span>
                          <svg
                            className={`w-5 h-5 transition-transform duration-200 ${
                              mobileSubmenu === item.key ? 'rotate-180' : ''
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        
                        {mobileSubmenu === item.key && MEGA_MENUS[item.key as keyof typeof MEGA_MENUS] && (
                          <div className="nav-anim-drop-sm overflow-hidden">
                              <div className="pl-4 py-2 space-y-1">
                                {MEGA_MENUS[item.key as keyof typeof MEGA_MENUS].sections.map((section) =>
                                  section.items.map((subItem) => (
                                    <Link
                                      key={subItem.href}
                                      href={subItem.href}
                                      prefetch={pf(subItem.href)}
                                      onClick={() => setIsMenuOpen(false)}
                                      className="flex items-center gap-3 px-4 py-2.5 text-white/60 hover:text-white rounded-lg hover:bg-white/5 transition-all"
                                    >
                                      <span className="text-lg">{subItem.icon}</span>
                                      <span className="text-sm">{subItem.label}</span>
                                    </Link>
                                  ))
                                )}
                              </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        key={item.href}
                        href={item.href!}
                        prefetch={pf(item.href!)}
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-4 py-3 rounded-xl text-sm font-semibold tracking-wide uppercase text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                      >
                        {item.label}
                      </Link>
                    )
                  )}
                </nav>

                {/* Mobile CTA */}
                <div className="mt-8 p-4 bg-gradient-to-br from-amber-500/20 to-amber-600/10 rounded-2xl border border-amber-500/20">
                  <h4 className="font-bold text-white mb-1">Need Help?</h4>
                  <p className="text-sm text-white/60 mb-3">Service Connect — pick what you need</p>
                  {/* Same six actions as the floating launcher (lib/serviceConnect/actions.ts). */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {SERVICE_ACTIONS.map((a) =>
                      a.external ? (
                        <a
                          key={a.id}
                          href={a.href}
                          {...(a.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          onClick={() => setIsMenuOpen(false)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${a.urgent ? 'bg-red-500/15 border-red-500/30 text-red-200' : 'bg-white/5 border-white/10 text-white'}`}
                        >
                          <span aria-hidden>{a.icon}</span>{a.label}
                        </a>
                      ) : (
                        <Link
                          key={a.id}
                          href={a.href}
                          prefetch={false}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border bg-white/5 border-white/10 text-white"
                        >
                          <span aria-hidden>{a.icon}</span>{a.label}
                        </Link>
                      ),
                    )}
                  </div>
                  <a
                    href="tel:+254768860665"
                    className="block w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold rounded-xl text-center"
                  >
                    📞 +254 768 860 665
                  </a>
                </div>

                {/* Mobile language switcher removed for the same reason as the desktop
                    one — see the note in the desktop tail. It promised eleven
                    languages and delivered none. */}
              </div>
          </div>
        </>
      )}
    </>
  );
}

/*
 * NO ANIMATION LIBRARY — 2026-09-26.
 *
 * THE HISTORY MATTERS, because this is the second trim and the last one.
 *
 * This component originally used `motion.*`, which pulls in framer-motion's
 * whole engine including drag and layout-projection code it never touched:
 * 108 KB, about 2.4 s of main-thread time on a throttled phone, on every page,
 * because the navigation is mounted in the root layout. On 2026-09-11 it moved
 * to `m.*` inside LazyMotion with `domAnimation`, which cut the chunk to 87 KB.
 *
 * Re-measured on 2026-09-26 across four clean Lighthouse runs, that 87 KB was
 * still the largest single script cost on the site: 1,289 ms of CPU, paid by
 * all 4,970 pages before anything else could run. 87 KB is `domAnimation`'s
 * floor. There was no third trim available — only removal.
 *
 * WHAT IT WAS ACTUALLY DOING, in full: two opacity fades, a 10px drop, a 6px
 * drop, a translateX drawer, a 180 degree chevron rotate, and a hamburger made
 * of three spans that rotate 45 degrees and shift 6px. All of it is now CSS,
 * with the keyframes in app/globals.css under "NAVIGATION ANIMATIONS".
 *
 * WHAT WAS GIVEN UP: exit animations. AnimatePresence held elements in the DOM
 * so they could animate out. Reproducing that in CSS means either keeping the
 * entire mobile drawer mounted on every page — which works against the reason
 * for doing this — or hand-rolling a closing-state machine for a 200 ms fade
 * nobody asked for. Menus now close immediately, which is ordinary behaviour.
 *
 * The component keeps its own name and export; there is no longer a wrapper.
 */
export default function TeslaStyleNavigation(props: Parameters<typeof TeslaStyleNavigationInner>[0]) {
  return <TeslaStyleNavigationInner {...props} />;
}
