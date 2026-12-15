// Site truth audit 2026-12-06: 'Our Warranty: 2 Years' was shown on ATS, distribution boards, UPS, borehole, plumbing and
// incinerator services. Our own 2-year cover is for generators sold (lib/commercial/policy.ts); installation work is
// 1 year (owner, 2026-11-06), service work 6 months. Also removed: solar 'Financing: Available' (we are not a lender),
// '5-Year installation' and '10-Year inverter' warranties, 'Turnaround 3-7 Days', '500HP', '300m', '20-300 kg/hr',
// 'Site Survey: Free' (the survey fee policy is in components/trust/SiteSurveyPolicy.tsx) and a parts 'guarantee'.
/**
 * COMPREHENSIVE SERVICES DATA - EMERSON EIMS
 *
 * All 10+ services with conversion-focused content
 * Each service includes: benefits, pricing, FAQs, target customers, CTAs
 *
 * Contact: +254768860665 | WhatsApp: +254768860665
 */

import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

export interface ServiceBenefit {
  title: string;
  description: string;
  icon: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServicePricing {
  name: string;
  price: string;
  description: string;
  features: string[];
  popular?: boolean;
}

export interface ServiceTestimonial {
  name: string;
  company: string;
  location: string;
  quote: string;
  rating: number;
}

export interface RelatedService {
  slug: string;
  name: string;
  description: string;
}

export interface Service {
  // Core Info
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  longDescription: string;

  // Visual
  icon: string;
  heroImage: string;
  images: string[];

  // SEO
  metaTitle: string;
  metaDescription: string;
  keywords: string[];

  // Content
  benefits: ServiceBenefit[];
  features: string[];
  targetCustomers: string[];
  useCases: string[];

  // Pricing
  priceRange: string;
  startingPrice: string;
  pricingTiers: ServicePricing[];

  // FAQs
  faqs: ServiceFAQ[];

  // Social Proof
  testimonials: ServiceTestimonial[];
  stats: { label: string; value: string }[];

  // Trust Signals
  warranties: string[];
  certifications: string[];

  // Related
  relatedServices: string[];

  /**
   * A deeper engineering reference for this service, at its own static route
   * under app/services/.
   *
   * Three such pages exist - air-conditioning, borehole-drilling and
   * solar-inverters - and none is in ALL_SERVICES, so no service page could
   * reach them: relatedServices only resolves slugs from this file. Audited
   * 2026-09-21, two of the three were linked from nowhere in the entire
   * 4,875-page build and appeared in no sitemap.
   *
   * These are not duplicates of the commercial page. The commercial page sells
   * the work; the guide explains the engineering behind it. Linking the pair
   * makes them legible as one topic rather than two pages competing for it.
   */
  technicalGuide?: { href: string; title: string; blurb: string };

  // CTAs
  primaryCTA: string;
  secondaryCTA: string;

  // Category
  category: 'power' | 'renewable' | 'electrical' | 'hvac' | 'water' | 'waste' | 'fabrication' | 'security';
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTACT INFO (for easy reference in templates)
// ═══════════════════════════════════════════════════════════════════════════════

export const BUSINESS_CONTACT = {
  phone: CONTACT.PRIMARY_PHONE,
  phoneIntl: CONTACT.PRIMARY_PHONE_INTL,
  phoneDisplay: '+254 768 860 665',
  whatsapp: CONTACT.PRIMARY_WHATSAPP,
  whatsappUrl: getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, 'Hello, I am interested in your services'),
  email: CONTACT.PRIMARY_EMAIL,
  address: CONTACT.ADDRESS.full,
  hours: CONTACT.HOURS,
};

// ═══════════════════════════════════════════════════════════════════════════════
// ALL SERVICES DATA
// ═══════════════════════════════════════════════════════════════════════════════

export const ALL_SERVICES: Service[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. CUMMINS GENERATORS (2-YEAR WARRANTY)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'cummins-generators',
    slug: 'cummins-generators',
    name: 'Cummins-Powered Generators',
    shortName: 'Cummins-Powered Generators',
    tagline: 'New VOLTKA sets on Cummins engines, used Cummins sets, and service for both',
    // CLAIM POLICY — read before editing this block.
    // THIS IS THE LIVE FILE. lib/building/services/allServices.ts is a dead
    // mirror imported by nothing; fixing that one alone leaves the false claim
    // on the live site, which is exactly what happened on the first pass here.
    // Check the import path before trusting an edit in either file.
    //
    // EmersonEIMS SELLS AND SERVICES these brands but is NOT an authorised
    // dealer, and there is no evidence on file behind any factory-training
    // claim. Both used to appear here, and this block feeds the Service schema
    // rendered on /generators — so it was asserting the claim to Google as
    // structured data. See app/why-emersoneims/page.tsx for the full policy.
    description: 'Cummins-powered generators in Kenya: new VOLTKA sets built on Cummins engines (10-3000 kVA, open or canopied), used and slightly used Cummins sets, and servicing for both. 2-year warranty on every generator we sell, new or used; 6 months on repairs and servicing.',
    longDescription: `EmersonEIMS supplies, installs and maintains Cummins-powered generators across Kenya. We are an independent power engineering firm, not a Cummins dealer, so the set we recommend is the one that fits your load, your fuel budget and your site.

New sets are VOLTKA, our own make built on Cummins engines, from 10 kVA to 3000 kVA, open or in a closed canopy. We also sell used and slightly used Cummins generators, each inspected and load-tested before sale, and we service and repair Cummins sets whoever supplied them. Every generator we sell, new or used, carries a 2-year warranty; repairs and servicing carry 6 months. Terms are set out in your written quotation.

Support does not stop at the gate. Our mobile workshop reaches all 47 counties, so a set in Kisumu, Eldoret or Mombasa is serviced to the same standard as one in Nairobi — and we hold genuine spare parts rather than sourcing them after your set has already stopped.

Why a Cummins engine? Cummins engines are widely used in Kenya, so parts and trained mechanics are easy to find. Maintained properly, a Cummins-powered set runs for many years, and maintenance is what we do.`,

    icon: '⚡',
    heroImage: '/images/tnpl-diesal-generator-1000x1000-1920x1080.webp',
    images: [
      '/images/GEN%202-1920x1080.png',
      '/images/cummins-engine.png',
      '/images/generator-installation.png'
    ],

    metaTitle: 'Cummins-Engine Generators Kenya: New VOLTKA, Used Cummins', // 57 chars: shown whole in search (2026-10-27)
    metaDescription: 'New VOLTKA generators on Cummins engines (10-3000 kVA), used Cummins sets, and Cummins servicing in all 47 counties. 2-year warranty on sets sold. Call +254768860665',
    keywords: [
      'Cummins generators Kenya',
      'used Cummins generator Kenya',
      'Cummins powered generator Nairobi',
      'VOLTKA generator Kenya',
      'industrial generators Kenya',
      'diesel generators for sale Kenya',
      'backup power solutions Kenya',
      'Cummins generator sales and service Kenya'
    ],

    benefits: [
      {
        title: '2-YEAR WARRANTY',
        description: 'Generators we sell carry a 2-year warranty; our repair and service work carries 6 months, on the terms in your quotation.',
        icon: '🛡️'
      },
      {
        title: 'Fuel Efficiency',
        description: 'We size the set to your measured load, so it runs where a diesel engine is most efficient instead of idling oversized.',
        icon: '⛽'
      },
      {
        title: 'Reliable Performance',
        description: 'Cummins engines are common in Kenya, so parts and experienced mechanics are close at hand.',
        icon: '✅'
      },
      {
        title: '24/7 Support',
        description: 'Round-the-clock technical support and emergency service response across Kenya.',
        icon: '📞'
      },
      {
        title: 'Genuine Parts',
        description: 'We source genuine Cummins spare parts and tell you the lead time before ordering.',
        icon: '🔧'
      }
    ],

    features: [
      'Electronic governor for stable frequency',
      'Low fuel consumption technology',
      'Sound attenuated canopy options',
      'Automatic Transfer Switch (ATS) quoted to suit the site',
      'Remote monitoring available as an option',
      'Deep Sea Electronics controllers',
      'Extended fuel tank options',
      'Parallel operation on suitable sets'
    ],

    targetCustomers: [
      'Manufacturing facilities',
      'Hospitals and healthcare centers',
      'Data centers and IT companies',
      'Hotels and hospitality',
      'Shopping malls',
      'Banks and financial institutions',
      'Residential estates',
      'Mining operations',
      'Telecom towers',
      'Government institutions'
    ],

    useCases: [
      'Primary power for off-grid locations',
      'Backup power during outages',
      'Peak shaving to reduce electricity costs',
      'Construction site power',
      'Event and temporary power',
      'Critical facility backup'
    ],

    // 2026-12-06 truth audit: 'from KES 500,000' was never on the owner-confirmed VOLTKA list
    // (lib/pricing/voltkaConfirmedPrices.ts: 100-750 kVA, from KES 2.1M open frame).
    priceRange: 'New VOLTKA 100-750 kVA from KES 2,100,000 (open frame, prime, ex-warehouse, excl. VAT); smaller and used sets priced on request',
    startingPrice: 'Other sizes: request current price',
    pricingTiers: [
      {
        name: 'Small Business',
        price: 'Request current price',
        description: '10kVA - 30kVA generators',
        features: [
          'Perfect for small offices & shops',
          'Single-phase or three-phase options',
          '2-year warranty on sets sold, 6 months on service work',
          'Professional installation',
          'ATS quoted to suit the site'
        ]
      },
      {
        name: 'Medium Enterprise',
        price: '100-200 kVA: KES 2,100,000 - 3,000,000 (VOLTKA list, excl. VAT); 50-80 kVA on request',
        description: '50kVA - 200kVA generators',
        features: [
          'Ideal for factories & hotels',
          'Sound attenuated canopy',
          '2-year warranty on sets sold, 6 months on service work',
          'Automatic Transfer Switch',
          'Remote monitoring option',
          'Extended fuel tank'
        ],
        popular: true
      },
      {
        name: 'Industrial/Critical',
        price: '250-750 kVA: KES 3,100,000 - 9,100,000 (VOLTKA list, excl. VAT); larger sets on request',
        description: '250kVA - 3000kVA generators',
        features: [
          'For hospitals, data centers, large industries',
          'Premium sound attenuation',
          '2-year warranty on sets sold, 6 months on service work',
          'Fully automatic operation',
          'Remote monitoring & control',
          'Parallel operation ready',
          'Extended service contract options'
        ]
      }
    ],

    faqs: [
      {
        question: 'Do you sell new Cummins generators?',
        answer: 'Our new sets are VOLTKA, our own make built on Cummins engines, from 10 kVA to 3000 kVA. We also sell used and slightly used Cummins generators, and we service Cummins sets whoever supplied them. We are not a Cummins dealer. Generators we sell carry a 2-year warranty and our repair and service work 6 months, on the terms in your quotation.'
      },
      {
        question: 'What size Cummins generator do I need?',
        answer: 'Generator sizing depends on your total load and startup requirements. As a guide: Small office (10-20kVA), Medium business (30-100kVA), Hotel/Factory (150-500kVA), Hospital/Data Center (500-3000kVA). We provide site surveys to calculate your exact requirements.'
      },
      {
        question: 'What is included in the 2-Year Warranty?',
        answer: 'Every generator we sell, new or used, carries a 2-year warranty. Repairs, servicing and other work we do carry a 6-month warranty on workmanship. The terms are written into your quotation before you pay.'
      },
      {
        question: 'How long does generator installation take?',
        answer: 'Standard installation takes 1-3 days depending on the generator size and site preparation. This includes positioning, fuel connection, electrical wiring, ATS installation, and commissioning with load testing.'
      },
      {
        question: 'Do you offer generator financing?',
        answer: 'Ask us when you request a quotation. Payment terms are agreed per project and written into the quotation.'
      },
      {
        question: 'What maintenance is required for Cummins generators?',
        answer: 'We recommend service every 250 running hours or 6 months, whichever comes first. Maintenance includes oil/filter change, fuel system check, coolant check, battery test, and overall inspection. We offer Annual Maintenance Contracts (AMC) for hassle-free maintenance.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Our Warranty', value: '2 Years' },
      { label: 'Emergency Response', value: 'Available 24/7' },
      { label: 'Service Coverage', value: 'Nationwide Kenya' },
      { label: 'Consultation', value: 'Free' }
    ],

    warranties: [
      '2-Year Comprehensive Warranty',
      'Engine warranty by Cummins',
      'Alternator warranty',
      'Parts supply confirmed on the quotation'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['generator-repairs', 'ats-changeover', 'ups-systems', 'distribution-boards'],

    primaryCTA: 'Get FREE Quote',
    secondaryCTA: 'Download Brochure',

    category: 'power',

  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. GENERATOR REPAIRS & MAINTENANCE
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'generator-repairs',
    slug: 'generator-repairs',
    name: 'Generator Repairs & Maintenance',
    shortName: 'Generator Repairs',
    tagline: '24/7 Emergency Repairs | All Brands Serviced',
    description: 'Generator repair, servicing and maintenance in Nairobi and across Kenya from a generator company based in Nairobi: 24/7 emergency response, scheduled maintenance contracts and annual servicing for all generator brands.',
    longDescription: `Don't let generator problems disrupt your business. EmersonEIMS provides fast, professional generator repair services across Kenya with 24/7 emergency response.

Our technicians service ALL generator brands including Cummins, Perkins, Caterpillar, FG Wilson, SDMO, John Deere, Volvo Penta, and more. From minor adjustments to complete engine overhauls, we have the expertise and genuine parts to get your generator running reliably.

EMERGENCY REPAIRS: Power out? Our emergency team is on standby 24/7 with fully-equipped service vehicles ready to respond anywhere in Kenya within hours.

MAINTENANCE CONTRACTS: Prevention is better than cure. Our Annual Maintenance Contracts (AMC) ensure your generator receives regular professional servicing, reducing breakdowns and extending equipment life.`,

    icon: '🔧',
    heroImage: '/images/FG-WILSON-GENERATOR.webp',
    images: [
      '/images/generator-repair.png',
      '/images/maintenance-team.png',
      '/images/spare-parts.png'
    ],

    // 2026-12-06: Nairobi head office; under 4 h in the Nairobi metro and 24/7 line are owner-confirmed.
    metaTitle: 'Generator Repair & Maintenance Nairobi, Kenya | EmersonEIMS',
    metaDescription: 'Generator repair in Nairobi and across Kenya: 24-hour line, under 4 hours in the Nairobi metro, all makes, 6-month repair warranty. Call +254768860665',
    keywords: [
      'generator repair Kenya',
      'generator service Kenya',
      'generator maintenance Nairobi',
      '24/7 generator repair',
      'emergency generator repair Kenya',
      'Cummins generator repair',
      'Perkins generator repair',
      'CAT generator repair',
      'generator AMC Kenya'
    ],

    benefits: [
      {
        title: '24/7 Emergency Response',
        description: 'Round-the-clock emergency repair service. Under 4 hours in the Nairobi metro; other counties by mobile workshop, time depends on distance.',
        icon: '🚨'
      },
      {
        title: 'All Brands Serviced',
        description: 'Expert repair for Cummins, Perkins, Caterpillar, FG Wilson, SDMO, and all other brands.',
        icon: '🔩'
      },
      {
        title: 'Genuine Parts',
        description: 'We use only genuine OEM parts for repairs, ensuring reliability and warranty compliance.',
        icon: '✅'
      },
      {
        title: 'Experienced Technicians',
        description: 'Technicians with extensive hands-on experience across all major generator types.',
        icon: '👨‍🔧'
      },
      {
        title: 'Transparent Pricing',
        description: 'Clear quotations with no hidden costs. We explain every repair before proceeding.',
        icon: '💰'
      }
    ],

    features: [
      'On-site and workshop repairs',
      'Engine diagnostics and troubleshooting',
      'Controller programming and repair',
      'Alternator testing and rewinding',
      'Fuel system overhaul',
      'Cooling system service',
      'Electrical fault finding',
      'Load bank testing',
      'Emission system repairs',
      'Complete engine overhaul'
    ],

    targetCustomers: [
      'Industrial facilities',
      'Commercial buildings',
      'Hospitals and clinics',
      'Hotels and restaurants',
      'Banks and financial institutions',
      'Telecommunications',
      'Residential customers',
      'Government offices',
      'Schools and universities',
      'Religious institutions'
    ],

    useCases: [
      'Generator won\'t start',
      'Low power output',
      'Excessive fuel consumption',
      'Oil leaks',
      'Overheating issues',
      'Strange noises',
      'Smoke emission',
      'Controller errors',
      'Automatic transfer switch failures',
      'Scheduled preventive maintenance'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted in writing after inspection',
    startingPrice: 'Cost and turnaround confirmed before work starts',
    pricingTiers: [
      {
        name: 'Basic Service',
        price: 'Quoted in writing after inspection',
        description: 'Minor repairs and routine service',
        features: [
          'Oil and filter change',
          'Basic diagnostics',
          'Belt and hose inspection',
          'Battery check',
          'Test run and report'
        ]
      },
      {
        name: 'Major Service',
        price: 'Quoted in writing after inspection',
        description: 'Comprehensive service and repairs',
        features: [
          'All fluids and filters replaced',
          'Fuel system service',
          'Cooling system service',
          'Electrical system check',
          'Controller diagnostics',
          'Load bank test'
        ],
        popular: true
      },
      {
        name: 'Engine Overhaul',
        price: 'Quoted in writing after inspection',
        description: 'Complete engine rebuild',
        features: [
          'Full engine teardown',
          'Piston and ring replacement',
          'Bearing replacement',
          'Cylinder head rebuild',
          'Injector reconditioning',
          'Turbo rebuild if needed',
          '6-month warranty on work'
        ]
      },
      {
        name: 'Annual Maintenance Contract',
        price: 'Quoted in writing after inspection',
        description: 'Comprehensive annual coverage',
        features: [
          '4 scheduled service visits',
          'Priority emergency response',
          'Discounted parts pricing',
          '24/7 phone support',
          'Detailed service records',
          'Performance reports'
        ]
      }
    ],

    faqs: [
      {
        question: 'Do you supply generator controllers and spare parts?',
        answer: 'Yes. We supply and fit generator controllers, including Deep Sea controllers, and spare parts for the engines and alternators we service: filters, injectors, starter motors, alternator and AVR parts, radiators and service kits.'
      },
      {
        question: 'How quickly can you respond to emergency generator repairs?',
        answer: 'We maintain 24/7 emergency response capability. In the Nairobi metro we aim to be on site in under 4 hours. Other counties are served by our mobile workshop, so the time depends on distance — call 0768 860 665 and we will tell you how soon we can reach your site.'
      },
      {
        question: 'Do you repair all generator brands?',
        answer: 'Yes, our technicians are trained to repair all major brands including Cummins, Perkins, Caterpillar, FG Wilson, SDMO, John Deere, Volvo Penta, Deutz, and more.'
      },
      {
        question: 'What is included in an Annual Maintenance Contract (AMC)?',
        answer: 'Our AMC includes 4 scheduled service visits per year, oil and filter changes, comprehensive inspections, priority emergency response, discounted parts, 24/7 phone support, and detailed service records.'
      },
      {
        question: 'Do you provide warranty on repair work?',
        answer: 'Yes. All our repair and service work, including engine overhauls, carries a 6-month warranty on workmanship. Genuine parts carry the manufacturer warranty.'
      },
      {
        question: 'Can you repair generator controllers (DeepSea, ComAp)?',
        answer: 'Absolutely. We have specialized equipment for diagnosing and programming DeepSea, ComAp, Cummins PowerCommand, CAT, and other controllers. We can replace faulty modules and update firmware.'
      },
      {
        question: 'Do you offer on-site repairs or do I need to bring the generator to you?',
        answer: 'We offer both options. Most repairs can be done on-site. For major overhauls or specialized repairs, we can transport your generator to our workshop and provide a temporary replacement if needed.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Emergency Response', value: '24/7' },
      { label: 'Service Coverage', value: 'Nationwide' },
      { label: 'AMC Available', value: 'Yes' },
      { label: 'Diagnosis', value: 'On-Site' }
    ],

    warranties: [
      'Repair work warranty',
      'Genuine parts guarantee',
      'Quality workmanship assurance'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['cummins-generators', 'ats-changeover', 'distribution-boards', 'ups-systems'],
    technicalGuide: {
      href: '/services/cummins-generators#bible',
      title: 'The Diesel Genset Bible',
      blurb: 'ISO 8528 duty classes, sizing against real load, the alternator, control and cooling subsystems, and what commissioning has to prove.',
    },

    primaryCTA: 'Request Service',
    secondaryCTA: 'Get AMC Quote',

    category: 'power'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. AUTOMATIC TRANSFER SWITCHES (ATS) & CHANGEOVERS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'ats-changeover',
    slug: 'ats-changeover',
    name: 'Automatic Transfer Switches & Changeovers',
    shortName: 'ATS & Changeovers',
    tagline: 'Seamless Power Transfer | Zero Downtime',
    description: 'Automatic transfer switch (ATS) and generator changeover switch installation in Nairobi and across Kenya: automatic and manual changeovers, ATS repair and replacement, for seamless transfer between mains and generator. All capacities from 40A to 4000A.',
    longDescription: `Never manually switch between mains and generator again. Our Automatic Transfer Switch (ATS) systems provide seamless, hands-free power transfer that protects your equipment and ensures uninterrupted power supply.

EmersonEIMS supplies and installs changeover systems for all applications - from small residential units to large industrial complexes. We work with leading brands including ABB, Schneider Electric, Socomec, and trusted local manufacturers.

AUTOMATIC CHANGEOVER (ATS): Senses mains failure automatically, starts the generator, and transfers load without human intervention. Reverses automatically when mains returns.

MANUAL CHANGEOVER: Cost-effective solution for applications where brief manual intervention is acceptable. Safe, properly interlocked to prevent back-feeding.`,

    icon: '🔌',
    heroImage: '/images/voltka/ats-changeover-panel-4k.webp',
    images: [
      '/images/solar%20changeover%20control.png',
      '/images/ats-panel.png',
      '/images/changeover-installation.png'
    ],

    metaTitle: 'Automatic Transfer Switch (ATS) Kenya | EmersonEIMS',
    metaDescription: 'Automatic transfer switch (ATS) installation in Kenya for seamless generator changeover. Manual and automatic, 40A–4000A. Call +254768860665',
    keywords: [
      'automatic transfer switch Kenya',
      'ATS Kenya',
      'changeover switch Kenya',
      'generator changeover Nairobi',
      'automatic changeover switch',
      'manual changeover switch',
      'power transfer switch Kenya',
      'ABB ATS Kenya',
      'Schneider changeover Kenya'
    ],

    benefits: [
      {
        title: 'Zero Downtime',
        description: 'Automatic transfer in under 10 seconds. Your operations continue without interruption.',
        icon: '⚡'
      },
      {
        title: 'Equipment Protection',
        description: 'Proper voltage and frequency sensing prevents damage to sensitive equipment.',
        icon: '🛡️'
      },
      {
        title: 'Hands-Free Operation',
        description: 'No manual intervention needed. Works automatically 24/7, even when no one is present.',
        icon: '🤖'
      },
      {
        title: 'KPLC Compliant',
        description: 'All installations meet Kenya Power regulations for backup power systems.',
        icon: '✅'
      },
      {
        title: 'Professional Installation',
        description: 'Certified electricians ensure safe, code-compliant installation with proper interlocking.',
        icon: '👨‍🔧'
      }
    ],

    features: [
      'Voltage and frequency monitoring',
      'Adjustable time delays',
      'Under/over voltage protection',
      'Generator start signal interface',
      'Manual override capability',
      'LED status indicators',
      'Test mode for maintenance',
      'Mechanical interlocking',
      'Fire-resistant enclosures',
      'Optional remote monitoring'
    ],

    targetCustomers: [
      'Hospitals and clinics',
      'Data centers',
      'Banks and financial institutions',
      'Manufacturing plants',
      'Hotels and restaurants',
      'Office buildings',
      'Residential homes',
      'Shopping centers',
      'Schools and universities',
      'Telecommunications'
    ],

    useCases: [
      'New generator installations',
      'Upgrading manual to automatic',
      'Adding generator backup to buildings',
      'Solar-grid-generator hybrid systems',
      'Critical facility backup systems',
      'Temporary power setups'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Manual Changeover',
        price: 'Quoted after a site survey',
        description: 'Cost-effective manual switching',
        features: [
          '40A to 400A options',
          'Mechanical interlocking',
          'Clear position indicators',
          'Professional installation',
          'KPLC compliant'
        ]
      },
      {
        name: 'Standard ATS',
        price: 'Quoted after a site survey',
        description: 'Automatic transfer for most applications',
        features: [
          '63A to 630A ratings',
          'Automatic mains sensing',
          'Generator start signal',
          'Adjustable time delays',
          'Manual override option',
          'Status indicators'
        ],
        popular: true
      },
      {
        name: 'Premium ATS',
        price: 'Quoted after a site survey',
        description: 'Advanced systems for critical loads',
        features: [
          '800A to 4000A ratings',
          'Advanced voltage/frequency monitoring',
          'Soft transfer capability',
          'Remote monitoring',
          'Programmable logic',
          'Redundant systems available'
        ]
      }
    ],

    faqs: [
      {
        question: 'Which makes of transfer switch and changeover parts do you supply?',
        answer: 'We supply and fit automatic transfer switches, motorised changeover switches and AMF controllers from established makes, including Socomec and ABB changeover switches and Deep Sea controllers, chosen for the current rating, the number of poles and how the site is supplied.'
      },
      {
        question: 'What is the difference between manual and automatic changeover?',
        answer: 'Manual changeover requires someone to physically switch between mains and generator power - typically takes 1-5 minutes. Automatic changeover (ATS) does this automatically within 5-10 seconds without any human intervention.'
      },
      {
        question: 'How long does ATS installation take?',
        answer: 'Standard ATS installation takes 4-8 hours for residential/small commercial. Large industrial installations may take 1-2 days. We schedule installations to minimize disruption to your operations.'
      },
      {
        question: 'Can you upgrade my manual changeover to automatic?',
        answer: 'Yes, we frequently upgrade manual systems to automatic. We assess your current setup and recommend the most cost-effective upgrade path. The existing enclosure can sometimes be reused.'
      },
      {
        question: 'Is ATS installation required by Kenya Power?',
        answer: 'Yes, KPLC requires a properly installed changeover switch for any backup generator connection. This prevents back-feeding into the grid which is dangerous for utility workers.'
      },
      {
        question: 'What brands of ATS do you install?',
        answer: 'We work with premium brands including ABB, Schneider Electric, Socomec, and Eaton. We also install quality local options for budget-conscious clients without compromising safety.'
      },
      {
        question: 'Do I need a neutral changeover?',
        answer: 'Typically yes, for safety and proper grounding. We always install 4-pole changeovers (3 phase + neutral) for three-phase systems. This is required for KPLC compliance.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Transfer Time', value: '< 10 Sec' },
      { label: 'Warranty', value: 'Stated on quotation' },
      { label: 'Installation', value: 'Professional' },
      { label: 'Service', value: 'Nationwide' }
    ],

    warranties: [
      'Manufacturer warranty on the ATS unit',
      'Installation warranty stated on the quotation',
      'Brand manufacturer warranty'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['cummins-generators', 'generator-repairs', 'distribution-boards', 'ups-systems'],
    technicalGuide: {
      href: '/services/cummins-generators#bible',
      title: 'The Diesel Genset Bible',
      blurb: 'ISO 8528 duty classes, sizing against real load, the alternator, control and cooling subsystems, and what commissioning has to prove.',
    },

    primaryCTA: 'Get Installation Quote',
    secondaryCTA: 'Compare Options',

    category: 'electrical'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. DISTRIBUTION BOARDS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'distribution-boards',
    slug: 'distribution-boards',
    name: 'Distribution Boards & Panels',
    shortName: 'Distribution Boards',
    tagline: 'Custom Designed | Professionally Fabricated | KEBS Certified',
    description: 'Electrical contractors in Nairobi for distribution boards across Kenya: design, fabrication and installation of main distribution boards, sub-boards, motor control centers and custom panels.',
    longDescription: `EmersonEIMS specializes in the design, fabrication, and installation of electrical distribution boards and control panels for commercial and industrial applications across Kenya.

Our in-house fabrication facility produces high-quality panels that meet international standards. From simple residential distribution boards to complex industrial motor control centers, we deliver solutions tailored to your specific requirements.

SERVICES INCLUDE:
- Custom panel design and engineering
- Fabrication using quality components (ABB, Schneider, Hager, Legrand)
- Professional installation and commissioning
- Existing panel upgrades and modifications
- Panel maintenance and repairs`,

    icon: '⚡',
    heroImage: '/images/switchgear-panel.png',
    images: [
      '/images/distribution-board.png',
      '/images/mcc-panel.png',
      '/images/panel-fabrication.png'
    ],

    metaTitle: 'Distribution Boards & Panel Fabrication Kenya | EmersonEIMS',
    metaDescription: 'Distribution board design, fabrication & installation in Kenya. Main DB, sub-boards, motor control centers. KEBS certified. Quality components. Call +254768860665',
    keywords: [
      'distribution board Kenya',
      'electrical panel Kenya',
      'MCC panel Kenya',
      'motor control center Kenya',
      'panel fabrication Nairobi',
      'main distribution board',
      'sub distribution board',
      'electrical panel installation Kenya'
    ],

    benefits: [
      {
        title: 'Custom Design',
        description: 'Panels designed specifically for your load requirements and site conditions.',
        icon: '📐'
      },
      {
        title: 'Quality Components',
        description: 'We use premium brands - ABB, Schneider, Hager, Legrand for reliability.',
        icon: '✅'
      },
      {
        title: 'In-House Fabrication',
        description: 'Our workshop produces consistent, high-quality panels with fast turnaround.',
        icon: '🏭'
      },
      {
        title: 'KEBS Certified',
        description: 'All panels meet Kenya Bureau of Standards requirements.',
        icon: '📋'
      },
      {
        title: 'Complete Service',
        description: 'From design through installation to commissioning - one provider.',
        icon: '🔧'
      }
    ],

    features: [
      'Sheet metal enclosures (powder coated)',
      'IP54/IP65 rating options',
      'Type-tested assemblies',
      'Proper busbar sizing',
      'Cable management solutions',
      'Clear circuit labeling',
      'Documentation and drawings',
      'Compliance certificates',
      'Future expansion provision',
      'Surge protection integration'
    ],

    targetCustomers: [
      'Commercial buildings',
      'Industrial facilities',
      'Residential developers',
      'Hospitals',
      'Hotels',
      'Data centers',
      'Manufacturing plants',
      'Educational institutions',
      'Retail chains',
      'Infrastructure projects'
    ],

    useCases: [
      'New building construction',
      'Factory setup and expansion',
      'Panel upgrades and modernization',
      'Generator changeover panels',
      'Motor control systems',
      'Process control panels',
      'Lighting control panels',
      'Metering panels'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Residential Boards',
        price: 'Quoted after a site survey',
        description: 'Home distribution boards',
        features: [
          '4 to 24 ways',
          'Quality MCBs and RCCBOs',
          'Proper busbar sizing',
          'Clear labeling',
          'Professional installation'
        ]
      },
      {
        name: 'Commercial Boards',
        price: 'Quoted after a site survey',
        description: 'Office and retail panels',
        features: [
          'Main and sub distribution',
          'MCCB protection',
          'Metering provision',
          'Surge protection',
          'Floor-standing or wall-mount',
          'IP54 rating'
        ],
        popular: true
      },
      {
        name: 'Industrial MCC',
        price: 'Quoted after a site survey',
        description: 'Motor control centers',
        features: [
          'Custom engineered',
          'Type-tested design',
          'VFD integration',
          'PLC control ready',
          'Remote monitoring',
          'Form 4 segregation',
          'Full documentation'
        ]
      }
    ],

    faqs: [
      {
        question: 'How long does panel fabrication take?',
        answer: 'Standard distribution boards take 1-2 weeks. Complex MCC panels may take 3-6 weeks depending on design complexity and component availability. Rush orders can be accommodated.'
      },
      {
        question: 'What components do you use?',
        answer: 'We primarily use ABB, Schneider Electric, Hager, and Legrand components. For budget-sensitive projects, we can recommend quality alternatives while maintaining safety standards.'
      },
      {
        question: 'Do you provide engineering drawings?',
        answer: 'Yes, all panels come with complete documentation including single line diagrams, schematic drawings, wiring diagrams, and component schedules.'
      },
      {
        question: 'Can you upgrade our existing distribution board?',
        answer: 'Absolutely. We frequently upgrade outdated panels to meet current standards, add capacity, or incorporate new protection devices. We assess your current setup and recommend the best approach.'
      },
      {
        question: 'Are your panels KPLC approved?',
        answer: 'Yes, our panels meet KPLC requirements for metering and connection. We can coordinate the KPLC inspection process for new installations.'
      },
      {
        question: 'Do you offer panel maintenance services?',
        answer: 'Yes, we provide regular maintenance including thermal imaging, connection tightening, cleaning, and component testing. This prevents failures and extends panel life.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Lead Time', value: '1-6 Weeks' },
      { label: 'Installation Warranty', value: '1 Year' },
      { label: 'Custom Design', value: 'Available' },
      { label: 'Installation', value: 'Included' }
    ],

    warranties: [
      'Fabrication warranty stated on the quotation',
      'Component manufacturer warranties',
      '1-year warranty on installation'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['ats-changeover', 'motor-rewinding', 'cummins-generators', 'ups-systems'],

    primaryCTA: 'Request Custom Quote',
    secondaryCTA: 'View Portfolio',

    category: 'electrical'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. SOLAR ENERGY SOLUTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'solar-energy',
    slug: 'solar-energy',
    name: 'Solar Energy Solutions',
    shortName: 'Solar Energy',
    tagline: 'Cut Electricity Bills by 80% | Free Written Quotation',
    description: 'Solar installation in Kenya from a solar company based in Nairobi: residential, commercial and industrial solar, hybrid and off-grid systems, battery storage and net metering. Free written quotation.',
    longDescription: `Harness Kenya's abundant sunshine to power your home or business. EmersonEIMS provides complete solar energy solutions - from small residential systems to large commercial installations.

With Kenya's high electricity costs and unreliable grid, solar power makes excellent economic sense. Our solar systems can reduce your electricity bills by up to 80%, provide energy independence, and contribute to a cleaner environment.

WE OFFER:
- Grid-tied solar systems (reduce your KPLC bill)
- Off-grid solar systems (complete energy independence)
- Hybrid solar-generator systems
- Battery storage solutions (Lithium & Lead-acid)
- Solar water heating
- Solar pumping systems

SITE SURVEY: Our solar experts will analyze your energy consumption, roof space, and requirements to design the optimal system for your needs.`,

    icon: '☀️',
    heroImage: '/images/solar%20power%20farms.png',
    images: [
      '/images/solar%20power%20farms.png',
      '/images/residential-solar.png',
      '/images/solar-panels.png'
    ],

    metaTitle: 'Solar Installation Kenya | Panels & Systems | EmersonEIMS',
    metaDescription: 'Solar installation in Kenya. Residential & commercial solar panels. Grid-tied, off-grid, hybrid systems. Free written quotation. Cut bills by 80%. Call +254768860665',
    keywords: [
      'solar installation Kenya',
      'solar panels Kenya',
      'solar companies Kenya',
      'solar companies Nairobi',
      'solar system price Kenya',
      'residential solar Kenya',
      'commercial solar Kenya',
      'solar battery Kenya',
      'solar inverter Kenya'
    ],

    benefits: [
      {
        title: 'Cut Bills by 80%',
        description: 'Dramatically reduce your electricity costs with solar power. Typical payback period of 3-5 years.',
        icon: '💰'
      },
      {
        title: 'Energy Independence',
        description: 'Reduce dependence on unreliable grid power. Generate your own clean electricity.',
        icon: '⚡'
      },
      {
        title: '25-Year Panel Warranty',
        description: 'Premium solar panels with long-term performance warranty for peace of mind.',
        icon: '🛡️'
      },
      {
        title: 'Free Written Quotation',
        description: 'Our experts analyze your needs and design the optimal system at no cost.',
        icon: '📋'
      },
      {
        title: 'Net Metering Ready',
        description: 'Sell excess power back to KPLC and further reduce your bills.',
        icon: '🔄'
      }
    ],

    features: [
      'Tier 1 solar panels (Jinko, JA Solar, Canadian Solar)',
      'Quality inverters (SMA, Fronius, Growatt, Victron)',
      'Lithium battery storage (Pylontech, BYD)',
      'Professional mounting systems',
      'Monitoring apps for real-time tracking',
      'KPLC net metering support',
      'Hybrid system integration',
      'Extended warranties available',
      'Financing options',
      'Maintenance packages'
    ],

    targetCustomers: [
      'Homeowners',
      'Residential estates',
      'Commercial buildings',
      'Industrial facilities',
      'Hotels and lodges',
      'Schools and universities',
      'Hospitals',
      'Agricultural operations',
      'Remote facilities',
      'Telecom towers'
    ],

    useCases: [
      'Reducing electricity bills',
      'Backup power during outages',
      'Off-grid power for remote areas',
      'Net metering income',
      'Green business certification',
      'Electric vehicle charging',
      'Agricultural irrigation'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Home Starter',
        price: 'Quoted after a site survey',
        description: '1.5kW - 3kW residential system',
        features: [
          'Lights, TV, fridge, small appliances',
          '4-8 solar panels',
          'Grid-tied or hybrid option',
          'Battery backup available',
          '25-year panel warranty'
        ]
      },
      {
        name: 'Home Premium',
        price: 'Quoted after a site survey',
        description: '5kW - 10kW residential system',
        features: [
          'Full home power including AC',
          '12-25 solar panels',
          'Lithium battery storage',
          'Smart monitoring app',
          'Net metering ready'
        ],
        popular: true
      },
      {
        name: 'Commercial',
        price: 'Quoted after a site survey',
        description: '20kW - 500kW+ systems',
        features: [
          'Large-scale installations',
          'Professional project management',
          'Custom engineering',
          'Net metering implementation',
          'O&M contracts available',
          'Financing options'
        ]
      }
    ],

    faqs: [
      {
        question: 'Which inverter makes do you supply?',
        answer: 'We supply and install hybrid and off-grid inverters from established makes, including Deye and Victron, with lithium batteries matched to the inverter, and we repair and service most other makes.'
      },
      {
        question: 'How much can I save with solar in Kenya?',
        answer: 'Most clients save 50-80% on their electricity bills. A typical home system pays for itself in 3-5 years, then provides nearly free electricity for 20+ more years.'
      },
      {
        question: 'What size solar system do I need?',
        answer: 'This depends on your electricity consumption and goals. Bring us your recent KPLC bills, and we\'ll design a system that meets your needs. Our site assessment is FREE.'
      },
      {
        question: 'Do solar panels work during cloudy days?',
        answer: 'Yes, solar panels still generate electricity on cloudy days - typically 10-25% of their rated output. Kenya\'s generally sunny climate means excellent year-round production.'
      },
      {
        question: 'What is net metering in Kenya?',
        answer: 'Net metering allows you to export excess solar power to KPLC and receive credit on your bill. This maximizes your savings and can even earn you money if your system produces more than you use.'
      },
      {
        question: 'How long do solar panels last?',
        answer: 'Quality solar panels last 25-30+ years with minimal degradation. Most manufacturers guarantee at least 80% output after 25 years. Inverters typically last 10-15 years.'
      },
      {
        question: 'Do you offer financing for solar systems?',
        answer: 'Yes, we partner with banks and asset financiers to offer flexible payment options. Pay over 12-48 months while your solar system saves you money from day one.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Panel Warranty', value: '25 Years' },
      { label: 'Inverter Warranty', value: 'Per manufacturer' },
      { label: 'Phone & WhatsApp Advice', value: 'Free' },
      { label: 'Installation Warranty', value: '1 Year' }
    ],

    warranties: [
      '25-Year panel performance warranty',
      'Inverter warranty per manufacturer (commonly 5-10 years)',
      '1-year EmersonEIMS warranty on installation; 6 months on service work',
      'Battery warranties (5-10 years)'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['cummins-generators', 'ups-systems', 'borehole-pumps', 'plumbing', 'ats-changeover'],
    technicalGuide: {
      href: '/services/solar-inverters',
      title: 'Solar Inverters: Complete Technical Reference',
      blurb: 'MPPT algorithms, temperature derating, grid-tie against hybrid topologies, common inverter fault categories and maintenance schedules.',
    },

    primaryCTA: 'Get a Free Quote',
    secondaryCTA: 'Calculate Savings',

    category: 'renewable',

  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. MOTOR REWINDING
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'motor-rewinding',
    slug: 'motor-rewinding',
    name: 'Motor Rewinding & Repair',
    shortName: 'Motor Rewinding',
    tagline: 'All Motor Types | Fast Turnaround | Quality Testing',
    description: 'Motor rewinding and electric motor repair in Nairobi and across Kenya: all motor sizes from 0.5HP to 500HP, single-phase, three-phase and DC motors, pump motors and bearing replacement. Every motor tested before return.',
    longDescription: `Don't replace your motor - rewind it! EmersonEIMS provides professional motor rewinding and repair services that restore your motor to original performance at a fraction of replacement cost.

Our motor workshop handles all types of electric motors:
- Single-phase induction motors
- Three-phase induction motors
- DC motors
- Submersible pump motors
- Compressor motors
- Generator alternators
- Specialty motors

QUALITY ASSURANCE: Every rewound motor undergoes comprehensive testing including insulation resistance, winding resistance, no-load current test, and vibration analysis before delivery.`,

    icon: '⚙️',
    heroImage: '/images/motor-rewinding-workshop.png',
    images: [
      '/images/motor-rewinding.png',
      '/images/motor-workshop.png',
      '/images/motor-testing.png'
    ],

    // 2026-12-06: workshop in Embakasi, Nairobi; mobile workshops in all 47 counties; 6-month warranty (owner).
    metaTitle: 'Motor Rewinding Nairobi & Kenya | EmersonEIMS',
    metaDescription: 'Motor rewinding in Nairobi: single-phase, three-phase and DC motors, pumps and alternators, tested before return. 6-month warranty. Call +254768860665',
    keywords: [
      'motor rewinding Kenya',
      'motor rewinding Nairobi',
      'electric motor repair Kenya',
      'three phase motor rewinding',
      'single phase motor repair',
      'pump motor rewinding',
      'motor winding Kenya',
      'motor repair near me'
    ],

    benefits: [
      {
        title: 'Cost Effective',
        description: 'Rewinding costs 30-50% of a new motor price while restoring original performance.',
        icon: '💰'
      },
      {
        title: 'Cost and Time Agreed First',
        description: 'We confirm the repair cost and turnaround time with you before any work starts. Emergency service available.',
        icon: '⏱️'
      },
      {
        title: 'All Motor Types',
        description: 'We handle any motor from small single-phase to large industrial three-phase.',
        icon: '🔧'
      },
      {
        title: 'Quality Testing',
        description: 'Comprehensive testing ensures your motor performs like new.',
        icon: '✅'
      },
      {
        title: 'Warranty Included',
        description: '6-month warranty on all rewinding work.',
        icon: '🛡️'
      }
    ],

    features: [
      'Computer-aided winding design',
      'Class F and H insulation materials',
      'Vacuum Pressure Impregnation (VPI)',
      'Dynamic balancing',
      'Bearing replacement',
      'Shaft repair and machining',
      'Insulation resistance testing',
      'No-load and load testing',
      'Vibration analysis',
      'Thermal imaging'
    ],

    targetCustomers: [
      'Manufacturing plants',
      'Water companies',
      'Agricultural operations',
      'Construction companies',
      'Mining operations',
      'Food processing',
      'Hotels and commercial buildings',
      'Hospitals',
      'Pump service companies',
      'General industry'
    ],

    useCases: [
      'Burned out windings',
      'Insulation breakdown',
      'Bearing failure',
      'Shaft wear',
      'Low insulation resistance',
      'Overheating motors',
      'Poor performance',
      'Preventive reconditioning'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted in writing after inspection',
    startingPrice: 'Cost and turnaround confirmed before work starts',
    pricingTiers: [
      {
        name: 'Small Motors',
        price: 'Quoted in writing after inspection',
        description: '0.5HP - 5HP motors',
        features: [
          'Single-phase or three-phase',
          'Quality rewinding',
          'New bearings if needed',
          'Testing included',
          '6-month warranty'
        ]
      },
      {
        name: 'Medium Motors',
        price: 'Quoted in writing after inspection',
        description: '7.5HP - 50HP motors',
        features: [
          'Industrial quality materials',
          'VPI treatment',
          'Bearing replacement',
          'Full testing protocol',
          '6-month warranty'
        ],
        popular: true
      },
      {
        name: 'Large Motors',
        price: 'Quoted in writing after inspection',
        description: '75HP - 500HP motors',
        features: [
          'Class H insulation',
          'VPI treatment',
          'Dynamic balancing',
          'Comprehensive testing',
          'Vibration analysis',
          'Full documentation'
        ]
      }
    ],

    faqs: [
      {
        question: 'How long does motor rewinding take?',
        answer: 'It depends on the motor size, its condition and parts. We confirm the repair cost and turnaround time with you before any work starts. Emergency service is available.'
      },
      {
        question: 'Is rewinding as good as a new motor?',
        answer: 'When done properly, rewinding restores motor efficiency to original specifications. We use quality materials and follow best practices to ensure optimal performance.'
      },
      {
        question: 'What causes motor winding failure?',
        answer: 'Common causes include: overheating (often from overload), voltage problems, moisture ingress, age/wear, contamination, and mechanical issues affecting windings.'
      },
      {
        question: 'Do you repair submersible pump motors?',
        answer: 'Yes, we specialize in submersible motor rewinding. These require special techniques and sealing to prevent water ingress. We test all submersible motors for seal integrity.'
      },
      {
        question: 'Can you upgrade motor insulation class?',
        answer: 'Yes, we can upgrade from Class B to Class F or H insulation for higher temperature tolerance. This is recommended for motors in hot environments or with frequent starts.'
      },
      {
        question: 'Do you provide pickup and delivery?',
        answer: 'Yes, we offer motor pickup and delivery within Nairobi and surrounding areas. For upcountry clients, we can arrange courier service.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Motor Size', value: 'Send nameplate details' },
      /*
       * SIX MONTHS IS CORRECT AND OWNER-CONFIRMED (2026-09-29). Settled.
       *
       * This was the one warranty figure left open when the rest of the site
       * was standardised on the two-year cover. It was flagged rather than
       * changed because it is stated consistently in five places here and
       * describes OUR workmanship — raising it on inference would have
       * quadrupled the liability on every rewind sold. The owner has now
       * confirmed it: rewinding carries six months, deliberately, and it is
       * not an oversight to be 'fixed' later.
       *
       * Label aligned to 'Our Warranty' to match the other services, because
       * this is our cover, not a manufacturer term.
       */
      { label: 'Our Warranty', value: '6 Months' },
      { label: 'Pickup Service', value: 'Available' },
      { label: 'Cost & Turnaround', value: 'Confirmed before work starts' }
    ],

    warranties: [
      '6-Month rewinding warranty',
      'New bearings warranty',
      'Workmanship guarantee'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['borehole-pumps', 'generator-repairs', 'distribution-boards', 'ac-installation'],

    primaryCTA: 'Get Repair Quote',
    secondaryCTA: 'Request Pickup',

    category: 'electrical'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. AC INSTALLATION & REPAIR
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'ac-installation',
    slug: 'ac-installation',
    name: 'AC Installation & Repair',
    shortName: 'AC Services',
    tagline: 'Beat the Heat | Professional HVAC Solutions',
    description: 'Air conditioning installation, AC repair and maintenance in Nairobi and across Kenya: split, cassette, ducted and VRF systems for homes, offices and industry. All major brands serviced.',
    longDescription: `Stay cool with professional air conditioning services from EmersonEIMS. We install, repair, and maintain all types of AC systems for homes, offices, and commercial buildings.

OUR AC SERVICES:
- New AC installation (split, cassette, ducted, VRF)
- AC repair and troubleshooting
- Regular maintenance and servicing
- Gas top-up and leak repair
- AC replacement and upgrades
- Commercial HVAC solutions

We work with all major brands including Daikin, LG, Samsung, Mitsubishi, Carrier, and Midea. Our technicians are experienced and use proper equipment for quality installations.`,

    icon: '❄️',
    heroImage: '/images/hvac-air-conditioning-unit.png',
    images: [
      '/images/ac-installation.png',
      '/images/ac-service.png',
      '/images/commercial-hvac.png'
    ],

    metaTitle: 'AC Installation & Repair Nairobi & Kenya | EmersonEIMS',
    // 2026-10-16: was 164 chars (cut off in results) and omitted what the page
    // offers and people search for — gas refill, VRF, the Nairobi base. 2026-12-06 truth audit:
    // the unsourced 'From KES 3,500' was replaced by the written-quote policy; the Nairobi base (StructuredData addressLocality). 151 chars.
    metaDescription: 'AC installation, repair and gas refill in Nairobi and across Kenya: split, cassette, ducted and VRF, all brands. Written quote after a site survey. Call +254 768 860 665.',
    keywords: [
      'AC installation Kenya',
      'air conditioning Kenya',
      'AC repair Nairobi',
      'split AC installation',
      'AC service Kenya',
      'HVAC Kenya',
      'AC maintenance Kenya',
      'commercial AC Kenya'
    ],

    benefits: [
      {
        title: 'Expert Installation',
        description: 'Proper installation ensures efficiency, longevity, and warranty validity.',
        icon: '👨‍🔧'
      },
      {
        title: 'All Brands Serviced',
        description: 'We work with Daikin, LG, Samsung, Mitsubishi, Carrier, Midea, and more.',
        icon: '🔧'
      },
      {
        title: 'Fast Response',
        description: 'Same-day service available for repairs in Nairobi area.',
        icon: '⚡'
      },
      {
        title: 'Energy Efficiency',
        description: 'We recommend and install inverter ACs for lower running costs.',
        icon: '💰'
      },
      {
        title: 'Maintenance Plans',
        description: 'Regular servicing extends AC life and maintains efficiency.',
        icon: '📋'
      }
    ],

    features: [
      'Split AC systems',
      'Cassette units',
      'Ducted systems',
      'VRF/VRV systems',
      'Window units',
      'Portable AC',
      'Cold room systems',
      'Chiller systems',
      'Air handling units',
      'Fresh air systems'
    ],

    targetCustomers: [
      'Homeowners',
      'Offices and businesses',
      'Hotels',
      'Restaurants',
      'Retail stores',
      'Hospitals and clinics',
      'Schools',
      'Data centers',
      'Industrial facilities',
      'Religious institutions'
    ],

    useCases: [
      'New AC installation',
      'AC not cooling',
      'AC making noise',
      'Water leaking from AC',
      'AC gas refill',
      'Regular maintenance',
      'AC replacement',
      'Commercial HVAC projects'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'AC Service',
        price: 'Quoted after a site survey',
        description: 'Regular maintenance',
        features: [
          'Filter cleaning',
          'Coil cleaning',
          'Gas pressure check',
          'Drainage check',
          'Performance test'
        ]
      },
      {
        name: 'AC Installation',
        price: 'Quoted after a site survey',
        description: 'Per unit installation',
        features: [
          'Professional mounting',
          'Copper piping (standard length)',
          'Proper drainage setup',
          'Electrical connection',
          'Test and commission'
        ],
        popular: true
      },
      {
        name: 'AC Repair',
        price: 'Quoted after a site survey',
        description: 'Fault diagnosis and repair',
        features: [
          'Diagnosis fee waived if repaired',
          'Genuine spare parts',
          'Gas refill if needed',
          'Component replacement',
          'Warranty on repairs'
        ]
      },
      {
        name: 'Commercial HVAC',
        price: 'Custom Quote',
        description: 'Large-scale projects',
        features: [
          'System design',
          'Equipment supply',
          'Professional installation',
          'Commissioning',
          'Maintenance contracts'
        ]
      }
    ],

    faqs: [
      {
        question: 'How often should AC be serviced?',
        answer: 'We recommend servicing every 3-4 months for optimal performance. At minimum, service twice a year. Regular maintenance extends AC life and keeps electricity consumption low.'
      },
      {
        question: 'Why is my AC not cooling properly?',
        answer: 'Common causes include: dirty filters, low gas, dirty coils, faulty compressor, or incorrect sizing. Our technicians can diagnose and fix the issue quickly.'
      },
      {
        question: 'How long does AC installation take?',
        answer: 'Standard split AC installation takes 2-4 hours. Multiple units or complex installations may take a full day. We work efficiently to minimize disruption.'
      },
      {
        question: 'Should I choose inverter or non-inverter AC?',
        answer: 'Inverter ACs cost more initially but save 30-50% on electricity. For frequently used ACs, inverter models pay back the extra cost within 2-3 years. We recommend inverter for most applications.'
      },
      {
        question: 'What size AC do I need for my room?',
        answer: 'General guide: 9000 BTU for up to 15 sqm, 12000 BTU for 15-20 sqm, 18000 BTU for 20-30 sqm, 24000 BTU for 30-40 sqm. Factors like sun exposure and occupancy also matter.'
      },
      {
        question: 'Do you offer AC maintenance contracts?',
        answer: 'Yes, our maintenance contracts include 3-4 service visits per year, priority response, and discounted repairs. This keeps your AC running efficiently and catches problems early.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Response Time', value: '<4 h Nairobi metro' },
      { label: 'All Major Brands', value: 'Serviced' },
      { label: 'Installation', value: 'Professional' },
      { label: 'Maintenance Plans', value: 'Available' }
    ],

    warranties: [
      'Installation workmanship warranty',
      'Repair warranty',
      'Parts warranty'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['cummins-generators', 'distribution-boards', 'motor-rewinding', 'plumbing'],
    technicalGuide: {
      href: '/services/air-conditioning',
      title: 'Air Conditioning: Complete Technical Reference',
      blurb: 'Refrigeration cycles, SEER and EER, 45 C climate derating, and 30+ fault codes across split, central and VRF systems.',
    },

    primaryCTA: 'Book Service',
    secondaryCTA: 'Get Installation Quote',

    category: 'hvac'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. UPS SYSTEMS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'ups-systems',
    slug: 'ups-systems',
    name: 'UPS Systems',
    shortName: 'UPS Systems',
    tagline: 'Protect Critical Equipment | Zero Downtime',
    description: 'UPS suppliers in Kenya with UPS installation, repair and maintenance in Nairobi and nationwide: line-interactive, online and modular UPS, battery replacement, all capacities from 600VA to 500kVA.',
    longDescription: `Protect your critical equipment from power problems with Uninterruptible Power Supply (UPS) systems from EmersonEIMS.

Power fluctuations, surges, and outages can damage sensitive equipment and cause data loss. A quality UPS provides:
- Clean, conditioned power to equipment
- Battery backup during outages
- Protection against surges and spikes
- Time to safely shutdown or switch to generator

WE PROVIDE:
- UPS sales and installation
- UPS repair and maintenance
- Battery replacement
- UPS monitoring solutions
- Capacity upgrades`,

    icon: '🔋',
    heroImage: '/images/ups-power-protection-system.png',
    images: [
      '/images/ups-system.png',
      '/images/ups-installation.png',
      '/images/ups-batteries.png'
    ],

    metaTitle: 'UPS Systems & Battery Backup Kenya | EmersonEIMS',
    metaDescription: 'UPS systems in Kenya. Sales, installation, maintenance. APC, Eaton, Vertiv. 600VA to 500kVA. Battery replacement. Protect critical equipment. Call +254768860665',
    keywords: [
      'UPS Kenya',
      'UPS systems Nairobi',
      'APC UPS Kenya',
      'Eaton UPS Kenya',
      'UPS installation Kenya',
      'UPS battery replacement',
      'online UPS Kenya',
      'data center UPS Kenya'
    ],

    benefits: [
      {
        title: 'Equipment Protection',
        description: 'Shield sensitive electronics from power surges, spikes, and fluctuations.',
        icon: '🛡️'
      },
      {
        title: 'Zero Downtime',
        description: 'Seamless switch to battery during outages - no interruption to operations.',
        icon: '⚡'
      },
      {
        title: 'Data Safety',
        description: 'Protect against data loss and corruption from unexpected shutdowns.',
        icon: '💾'
      },
      {
        title: 'Leading Brands',
        description: 'We supply APC, Eaton, Vertiv, Riello, and other quality brands.',
        icon: '✅'
      },
      {
        title: 'Complete Service',
        description: 'From sizing and installation to maintenance and battery replacement.',
        icon: '🔧'
      }
    ],

    features: [
      'Line-interactive UPS',
      'Online double-conversion UPS',
      'Modular scalable UPS',
      'Lithium-ion battery options',
      'Remote monitoring',
      'SNMP network cards',
      'Extended battery cabinets',
      'Automatic bypass',
      'Power management software',
      'Maintenance bypass'
    ],

    targetCustomers: [
      'Data centers',
      'IT companies',
      'Banks and financial institutions',
      'Hospitals',
      'Telecommunications',
      'Manufacturing',
      'Office buildings',
      'Retail (POS systems)',
      'Schools and universities',
      'Government offices'
    ],

    useCases: [
      'Server and network protection',
      'Computer workstation backup',
      'Medical equipment protection',
      'POS system backup',
      'Telecom equipment',
      'Industrial control systems',
      'Security systems',
      'Emergency lighting'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Desktop UPS',
        price: 'Quoted after a site survey',
        description: '600VA - 3kVA',
        features: [
          'Single computer or small workstation',
          'Line-interactive technology',
          'AVR included',
          '5-15 minutes backup',
          'Warranty per manufacturer terms'
        ]
      },
      {
        name: 'Office/Server UPS',
        price: 'Quoted after a site survey',
        description: '3kVA - 20kVA',
        features: [
          'Server rooms and network equipment',
          'Online double-conversion',
          'Extended runtime options',
          'Network management',
          'Hot-swappable batteries'
        ],
        popular: true
      },
      {
        name: 'Data Center UPS',
        price: 'Quoted after a site survey',
        description: '30kVA - 500kVA',
        features: [
          'Critical facility grade',
          'Modular scalable design',
          'N+1 redundancy options',
          'Remote monitoring',
          'Professional installation',
          'Maintenance contracts'
        ]
      }
    ],

    faqs: [
      {
        question: 'Which UPS makes do you supply and support?',
        answer: 'We supply, install and maintain UPS systems from established makes, including APC, sized to the load and the backup time you need, and we service most other makes.'
      },
      {
        question: 'How do I size a UPS for my needs?',
        answer: 'Add up the wattage of all equipment to be protected, then add 20-30% headroom. For example, if your equipment totals 2000W, choose at least a 2500W (3kVA) UPS. We offer free sizing assessments.'
      },
      {
        question: 'What is the difference between line-interactive and online UPS?',
        answer: 'Line-interactive UPS provides basic protection and is suitable for less critical loads. Online double-conversion UPS provides the highest protection with zero transfer time - essential for servers and sensitive equipment.'
      },
      {
        question: 'How long do UPS batteries last?',
        answer: 'Typical UPS batteries last 3-5 years depending on usage and environmental conditions. We recommend proactive replacement before failure. We offer battery testing and replacement services.'
      },
      {
        question: 'Can you replace batteries in my existing UPS?',
        answer: 'Yes, we replace batteries in all major UPS brands. We use quality replacement batteries and test the UPS after installation. Battery replacement typically takes 1-2 hours.'
      },
      {
        question: 'Do you offer UPS maintenance contracts?',
        answer: 'Yes, our UPS maintenance contracts include regular inspections, battery testing, firmware updates, and priority response for issues. This extends equipment life and ensures reliability.'
      },
      {
        question: 'What brands of UPS do you supply?',
        answer: 'We supply APC (Schneider), Eaton, Vertiv (Liebert), Riello, and other quality brands. We can recommend the best option based on your requirements and budget.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Capacity Range', value: '600VA-500kVA' },
      { label: 'Installation Warranty', value: '1 Year' },
      { label: 'Battery Service', value: 'Available' },
      { label: 'Installation', value: 'Professional' }
    ],

    warranties: [
      '1-year EmersonEIMS warranty on installation; 6 months on service work',
      'Manufacturer warranty on the UPS itself (2-5 years, varies by model)',
      'Battery warranty per battery manufacturer'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['distribution-boards', 'cummins-generators', 'ats-changeover', 'solar-energy'],

    primaryCTA: 'Get UPS Quote',
    secondaryCTA: 'Battery Replacement',

    category: 'power'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. BOREHOLE PUMPS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'borehole-pumps',
    slug: 'borehole-pumps',
    name: 'Borehole Pump Services',
    shortName: 'Borehole Pumps',
    tagline: 'Reliable Water Supply | Solar Pump Options',
    description: 'Borehole pump installation, repair and maintenance in Kenya: submersible pumps, solar borehole pumps, pump replacement and borehole rehabilitation, from our Nairobi workshop to all 47 counties.',
    longDescription: `Ensure reliable water supply with professional borehole pump services from EmersonEIMS. We install, repair, and maintain all types of borehole pumping systems.

OUR BOREHOLE SERVICES:
- Submersible pump installation
- Pump replacement and upgrades
- Solar-powered pump systems
- Pump motor rewinding
- Control panel installation
- Borehole rehabilitation
- Water yield testing

We work with leading pump brands including Grundfos, Pedrollo, DAB, Calpeda, and Franklin. Our technicians understand the unique challenges of borehole systems and deliver reliable solutions.`,

    icon: '💧',
    heroImage: '/images/borehole-pump-installation.png',
    images: [
      '/images/borehole-pump.png',
      '/images/solar-pump.png',
      '/images/pump-installation.png'
    ],

    metaTitle: 'Borehole Pump Installation & Repair Kenya | EmersonEIMS',
    metaDescription: 'Borehole pump services in Kenya. Submersible pump installation, repair, solar pumps. Grundfos, Pedrollo, DAB. Professional service. Call +254768860665',
    keywords: [
      'borehole pump Kenya',
      'submersible pump Kenya',
      'borehole pump installation Nairobi',
      'solar borehole pump Kenya',
      'borehole pump repair',
      'Grundfos pump Kenya',
      'borehole rehabilitation Kenya',
      'water pump Kenya'
    ],

    benefits: [
      {
        title: 'Expert Installation',
        description: 'Proper pump sizing and installation for optimal water delivery and long pump life.',
        icon: '👨‍🔧'
      },
      {
        title: 'Solar Pump Options',
        description: 'Reduce running costs with solar-powered borehole pumps - zero electricity bills.',
        icon: '☀️'
      },
      {
        title: 'Quality Pumps',
        description: 'We supply Grundfos, Pedrollo, DAB, Franklin - pumps designed for longevity.',
        icon: '✅'
      },
      {
        title: 'Fast Repairs',
        description: 'Quick response to pump failures - we understand water supply is critical.',
        icon: '⚡'
      },
      {
        title: 'Complete Solutions',
        description: 'From pump to tank to distribution - we handle the entire water system.',
        icon: '🔧'
      }
    ],

    features: [
      'Submersible pump installation',
      'Surface pump systems',
      'Solar pump systems',
      'Pump motor rewinding',
      'Control panel setup',
      'Pressure tank systems',
      'Level sensor installation',
      'VFD for variable flow',
      'Borehole cleaning',
      'Yield testing'
    ],

    targetCustomers: [
      'Residential homes',
      'Residential estates',
      'Farms and agricultural operations',
      'Hotels and lodges',
      'Schools and institutions',
      'Commercial buildings',
      'Industrial facilities',
      'Water companies',
      'Remote camps',
      'Churches and community centers'
    ],

    useCases: [
      'New borehole commissioning',
      'Pump replacement',
      'Pump not working',
      'Low water pressure',
      'Solar pump installation',
      'Borehole rehabilitation',
      'Control system upgrade',
      'Energy cost reduction'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Pump Repair',
        price: 'Quoted after a site survey',
        description: 'Repair existing pump',
        features: [
          'Pump pull-out and inspection',
          'Motor rewinding if needed',
          'Bearing replacement',
          'Seal replacement',
          'Test and reinstall'
        ]
      },
      {
        name: 'New Pump Installation',
        price: 'Quoted after a site survey',
        description: 'New electric pump system',
        features: [
          'Quality submersible pump',
          'Rising main pipes',
          'Control panel',
          'Pressure switch setup',
          'Professional installation',
          '1-year warranty'
        ],
        popular: true
      },
      {
        name: 'Solar Pump System',
        price: 'Quoted after a site survey',
        description: 'Complete solar pumping',
        features: [
          'Solar panels',
          'Solar pump controller',
          'Quality submersible pump',
          'Complete installation',
          'No electricity costs',
          'Low maintenance'
        ]
      }
    ],

    faqs: [
      {
        question: 'How deep can a submersible pump work?',
        answer: 'Submersible pumps can work at depths of 300+ meters depending on the pump model. We select pumps based on your borehole depth, water level, and required flow rate.'
      },
      {
        question: 'What causes borehole pumps to fail?',
        answer: 'Common causes include: running dry (no water), sand/silt in water, power fluctuations, age/wear, and inadequate pump sizing. Proper installation and protection minimizes failures.'
      },
      {
        question: 'Are solar borehole pumps reliable?',
        answer: 'Yes, modern solar pumps are very reliable and can pump significant volumes. They work during daylight hours, pumping water to a storage tank for 24/7 availability. Running costs are essentially zero.'
      },
      {
        question: 'How do I know if my pump needs replacement?',
        answer: 'Signs include: reduced water output, increased power consumption, frequent tripping, running but no water, strange noises from wellhead. We can test your pump to diagnose the issue.'
      },
      {
        question: 'Can you rehabilitate a low-yield borehole?',
        answer: 'Often yes. Boreholes can become clogged with scale or silt over time. We offer borehole cleaning and rehabilitation services that can restore water yield in many cases.'
      },
      {
        question: 'What pump brands do you recommend?',
        answer: 'We primarily install Grundfos, Pedrollo, DAB, and Franklin pumps. These European brands offer excellent reliability and have good parts availability in Kenya.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Pump Setting Depth', value: 'From the borehole test' },
      { label: 'Installation Warranty', value: '1 Year' },
      { label: 'Solar Option', value: 'Available' },
      { label: 'Written Quotation', value: 'Free' }
    ],

    warranties: [
      '1-year EmersonEIMS warranty on installation; 6 months on service work',
      'Manufacturer warranty on the pump itself, per its maker',
      'Motor rewinding warranty per our rewinding terms'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['plumbing', 'solar-energy', 'motor-rewinding', 'distribution-boards', 'cummins-generators'],
    technicalGuide: {
      href: '/services/borehole-drilling',
      title: 'Borehole Drilling: Complete Technical Reference',
      blurb: 'Hydrogeology, transmissivity, aquifer testing, drilling methods, yield assessment and water quality for Kenyan aquifer systems.',
    },

    primaryCTA: 'Request Site Visit',
    secondaryCTA: 'Solar Pump Quote',

    category: 'water'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 10. HOSPITAL INCINERATORS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'plumbing',
    slug: 'plumbing',
    name: 'Plumbing & Water Systems',
    shortName: 'Plumbing',
    tagline: 'Hotels, Homes & Commercial | Hot Water Systems',
    description:
      'Plumbing, water distribution and hot-water systems for hotels, homes, apartments, commercial buildings and institutions across Kenya.',
    longDescription:
      'EmersonEIMS installs, repairs and maintains plumbing and hot-water systems for hotels, resorts, homes, apartments, offices, schools and commercial facilities. The work runs from complete installations on new developments through bathroom and kitchen plumbing, central hot-water systems, water storage and booster pumps, drainage, and emergency repairs — designed, installed, tested and commissioned by the same engineering team that already handles the building\'s power, pumping and electrical systems.',

    icon: '🚿',
    heroImage: '/images/desktop/waterheaters/heater-1.png',
    images: ['/images/desktop/waterheaters/heater-2.png', '/images/desktop/waterheaters/heater-3.png'],

    metaTitle: 'Plumbing Services Kenya | Hotels, Homes & Hot Water',
    metaDescription:
      'Plumbing and hot-water systems across Kenya: hotel and commercial plumbing, bathrooms, kitchens, water pumps, drainage and emergency repairs. 1-year warranty on installations, 6 months on repairs.',
    keywords: [
      'plumbing services Kenya',
      'plumber Nairobi',
      'hotel plumbing Kenya',
      'commercial plumbing contractors Kenya',
      'hot water installation Kenya',
      'bathroom plumbing Kenya',
      'kitchen plumbing Kenya',
      'water pump installation Kenya',
      'booster pump Kenya',
      'drainage services Kenya',
      'blocked drain repair Nairobi',
      'burst pipe repair Kenya',
      'water heater installation Kenya',
      'residential plumbing Kenya',
    ],

    benefits: [
      {
        title: 'One engineering partner',
        description:
          'The team that maintains your generator, pumps and electrical distribution also handles the plumbing, so a hot-water fault traced to a pump or a control does not become two contractors blaming each other.',
        icon: '🔧',
      },
      {
        title: 'Built for occupied buildings',
        description:
          'Hotels and apartments cannot close while pipework is replaced. Work is staged and pressure-tested section by section so occupied floors keep water.',
        icon: '🏨',
      },
      {
        title: 'Hot water that arrives hot',
        description:
          'Central systems are designed with circulation, not just capacity. A guest turning a tap on the top floor should not run it for a minute first.',
        icon: '♨️',
      },
    ],

    features: [
      'Hotel and hospitality plumbing — guest rooms, kitchens, laundries, staff facilities',
      'Central hot-water systems, circulation lines and thermostatic mixing',
      'Water heaters and storage cylinders, including solar hot-water integration',
      'Complete bathroom plumbing: WCs, cisterns, basins, showers, mixers, bathtubs',
      'Kitchen plumbing for homes, restaurants, hotels and institutional kitchens',
      'Water storage tanks, booster pumps, pressure systems and pump controls',
      'Borehole-to-building connections and distribution pipework',
      'Drainage and wastewater: waste pipes, soil pipes, floor drains, sewer connections',
      'Leak detection, burst pipes, blocked drains and low-pressure diagnosis',
      'Scheduled plumbing maintenance for hotels and commercial properties',
    ],

    targetCustomers: [
      'Hotels, resorts and lodges',
      'Apartments and residential developments',
      'Restaurants and commercial kitchens',
      'Schools, colleges and institutions',
      'Hospitals and clinics',
      'Offices and commercial buildings',
      'Homeowners',
    ],

    useCases: [
      'Complete plumbing installation for a new hotel or apartment block',
      'Central hot-water system for a hotel where guests report cold showers',
      'Bathroom renovation with new sanitary ware and concealed pipework',
      'Booster pump and pressure system for a multi-storey building',
      'Emergency burst pipe or blocked drain on an occupied property',
      'Scheduled maintenance contract covering pumps, pipework and hot water',
    ],

    priceRange: 'Quoted per scope after a site assessment',
    startingPrice: 'Site survey fee, deducted from the contract on award',
    pricingTiers: [],

    faqs: [
      {
        question: 'Do you handle both installation and repairs?',
        answer:
          'Yes. The same team installs complete systems on new developments and attends breakdowns on existing ones — burst pipes, blocked drains, failed pumps, hot-water faults and low pressure.',
      },
      {
        question: 'Can you work in an occupied hotel?',
        answer:
          'Yes, and most of our hospitality work is. Pipework is replaced in sections and pressure-tested before the next section is opened, so occupied floors keep water while the work proceeds.',
      },
      {
        question: 'What warranty applies to plumbing work?',
        answer:
          'Installations carry a 1-year warranty on our workmanship and repairs 6 months. Fittings, heaters and pumps carry their own manufacturer warranties, which vary by product and are stated on the quotation.',
      },
      {
        question: 'Do you install solar hot water?',
        answer:
          'Yes, and we integrate it with existing hot-water systems rather than treating it as a separate installation — which matters when a hotel needs guaranteed hot water on a cloudy week.',
      },
      {
        question: 'Which counties do you cover?',
        answer:
          'Plumbing is available nationwide through the same teams that cover our generator and pumping work across all 47 counties.',
      },
    ],

    testimonials: [],

    stats: [
      { label: 'Installation Warranty', value: '1 Year' },
      { label: 'Counties Covered', value: '47' },
      { label: 'Phone & WhatsApp Advice', value: 'Free' },
    ],

    warranties: [
      '1-year warranty on installations, 6 months on repairs',
      'Manufacturer warranty on fittings, heaters and pumps, stated on the quotation',
    ],
    certifications: [],

    relatedServices: ['borehole-pumps', 'ac-installation', 'solar-energy', 'distribution-boards'],
    technicalGuide: {
      href: '/maintenance-hub/plumbing',
      title: 'Plumbing Diagnosis: Procedures and Fault Finding',
      blurb:
        'Seven diagnosis procedures covering low pressure, no hot water, blocked drainage, leaks and pump faults — how the fault is traced before anything is replaced.',
    },

    primaryCTA: 'Request a Site Assessment',
    secondaryCTA: 'Report a Plumbing Fault',

    category: 'water'
  },
  {
    id: 'hospital-incinerators',
    slug: 'hospital-incinerators',
    name: 'Hospital Incinerators',
    shortName: 'Incinerators',
    tagline: 'Safe Medical Waste Disposal | NEMA Licensing Support',
    description: 'Hospital and medical waste incinerators in Kenya: incinerator fabrication, installation, repair and maintenance, with systems designed for NEMA emission limits for safe disposal of infectious and hazardous waste.',
    longDescription: `Ensure safe, compliant disposal of medical waste with professional incinerator solutions from EmersonEIMS. We design, install, and maintain incinerator systems that meet Kenya's environmental regulations.

Medical waste requires specialized handling and destruction to prevent disease spread and environmental contamination. Our incinerators provide complete destruction of:
- Infectious waste
- Sharps (needles, blades)
- Pathological waste
- Pharmaceutical waste
- Cytotoxic waste

WE PROVIDE:
- Incinerator supply and installation
- Commissioning and training
- Regular maintenance
- Emission compliance support
- Capacity upgrades`,

    icon: '🔥',
    heroImage: '/images/medical-waste-incinerator.png',
    images: [
      '/images/incinerator.png',
      '/images/medical-waste.png',
      '/images/incinerator-installation.png'
    ],

    metaTitle: 'Hospital Incinerators Kenya | Medical Waste | EmersonEIMS',
    metaDescription: 'Hospital incinerators in Kenya. Medical waste disposal systems designed for NEMA emission limits. Installation, maintenance, licensing support. Professional service. Call +254768860665',
    keywords: [
      'hospital incinerator Kenya',
      'medical waste incinerator Kenya',
      'incinerator installation Kenya',
      'Incinerator designed to NEMA emission limits',
      'healthcare waste disposal Kenya',
      'infectious waste incinerator',
      'incinerator maintenance Kenya'
    ],

    benefits: [
      {
        title: 'Designed for NEMA Limits',
        description: 'Systems designed to meet Kenya emission standards. The NEMA licence is site-specific; we support the application, monitoring and reporting.',
        icon: '📋'
      },
      {
        title: 'Complete Destruction',
        description: 'High-temperature combustion ensures complete destruction of pathogens and waste.',
        icon: '🔥'
      },
      {
        title: 'Staff Safety',
        description: 'Proper waste disposal protects healthcare workers and the community.',
        icon: '🛡️'
      },
      {
        title: 'Reliable Operation',
        description: 'Quality construction and professional maintenance ensure dependable service.',
        icon: '✅'
      },
      {
        title: 'Compliance Support',
        description: 'We help with NEMA licensing, monitoring, and reporting requirements.',
        icon: '📝'
      }
    ],

    features: [
      'Dual-chamber design for complete combustion',
      'High-temperature primary and secondary chambers',
      'Automatic fuel burner system',
      'Temperature monitoring and control',
      'Emission control systems',
      'Ash removal system',
      'Waste loading systems',
      'Safety interlocks',
      'Digital control panel',
      'Maintenance access points'
    ],

    targetCustomers: [
      'Hospitals',
      'Clinics and health centers',
      'Laboratories',
      'Veterinary facilities',
      'Pharmaceutical companies',
      'Research institutions',
      'Mortuaries',
      'Quarantine facilities',
      'Blood banks',
      'Dental clinics'
    ],

    useCases: [
      'Infectious waste destruction',
      'Sharps disposal',
      'Pharmaceutical waste disposal',
      'Pathological waste disposal',
      'Expired medicine destruction',
      'Confidential document destruction',
      'Animal carcass disposal'
    ],

    // 2026-12-06 truth audit: the KES band here had no source (owner policy: written quote first).
    priceRange: 'Quoted after a site survey',
    startingPrice: 'Request a written quote',
    pricingTiers: [
      {
        name: 'Small Capacity',
        price: 'Quoted after a site survey',
        description: '20-50 kg/hour',
        features: [
          'Clinics and small hospitals',
          'Dual-chamber design',
          'Diesel/gas burner',
          'Temperature control',
          'Installation included'
        ]
      },
      {
        name: 'Medium Capacity',
        price: 'Quoted after a site survey',
        description: '50-100 kg/hour',
        features: [
          'Medium hospitals',
          'Enhanced emission control',
          'Automatic operation',
          'Digital monitoring',
          'NEMA compliance support'
        ],
        popular: true
      },
      {
        name: 'Large Capacity',
        price: 'Quoted after a site survey',
        description: '100-300+ kg/hour',
        features: [
          'Large hospitals, waste management',
          'Advanced emission treatment',
          'Continuous monitoring',
          'Remote diagnostics',
          'Full compliance package'
        ]
      }
    ],

    faqs: [
      {
        question: 'What NEMA requirements apply to medical incinerators?',
        answer: 'NEMA requires environmental impact assessment, proper siting, emission controls, temperature monitoring, and regular reporting. Our systems are designed for compliance and we assist with the licensing process.'
      },
      {
        question: 'What temperature do medical incinerators operate at?',
        answer: 'Primary chamber operates at 800-900°C, secondary chamber at 1000-1200°C. These temperatures ensure complete destruction of pathogens and organic matter.'
      },
      {
        question: 'How much waste can an incinerator process?',
        answer: 'Capacity ranges from 20 kg/hour for small units to 300+ kg/hour for large systems. We size the incinerator based on your waste generation rate and operating schedule.'
      },
      {
        question: 'What maintenance is required?',
        answer: 'Regular maintenance includes: burner service, refractory inspection, control calibration, ash removal system service, and emission system checks. We offer maintenance contracts for hassle-free operation.'
      },
      {
        question: 'How do you handle incinerator emissions?',
        answer: 'Modern incinerators include emission control systems such as afterburners, scrubbers, and filters. We design systems to meet NEMA emission limits for particulates, CO, and other pollutants.'
      },
      {
        question: 'Do you provide operator training?',
        answer: 'Yes, comprehensive operator training is included with every installation. We train staff on safe operation, waste loading, temperature monitoring, and basic maintenance.'
      }
    ],

    // Real customer testimonials will be added here
    testimonials: [],

    stats: [
      { label: 'Capacity', value: 'Sized to your waste stream' },
      { label: 'Operating Temp', value: '800-1200°C' },
      { label: 'Installation Warranty', value: '1 Year' },
      { label: 'Training', value: 'Included' }
    ],

    warranties: [
      '1-year EmersonEIMS warranty on installation; 6 months on service work',
      'One-year manufacturer warranty on the incinerator unit',
      'Refractory warranty per the lining supplier'
    ],

    // Certifications will be added when officially obtained
    certifications: [],

    relatedServices: ['generator-repairs', 'distribution-boards', 'cummins-generators'],

    primaryCTA: 'Request Consultation',
    secondaryCTA: 'Compliance Assessment',

    category: 'waste'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 12. ELECTRIC FENCING (Electronic Security & Perimeter Protection, 2026-12-05)
  //
  // Owner 2026-12-05: new venture. No prices ("Request a quote" only); 6 months
  // workmanship warranty plus the manufacturer's equipment warranty; PSRA
  // registration is being applied for, so NO licence claim is made anywhere.
  // Brands are named as equipment we install, never as a dealership.
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'electric-fencing',
    slug: 'electric-fencing',
    name: 'Electric Fence Installation & Repairs',
    shortName: 'Electric Fencing',
    tagline: 'Perimeter protection designed, installed, powered and maintained by electrical engineers',
    description: 'Electric fence installation in Nairobi and across Kenya, with upgrades, repairs and maintenance: wall-top and free-standing security fences, solar-powered fences, multi-zone alarm monitoring and farm fencing, with backup power and proper earthing.',
    longDescription: `An electric fence is an electrical installation first and a fence second. It only deters and detects when the energiser, the earth system, the insulation and the alarm wiring are right, and it only keeps working through a power cut when its supply is planned. EmersonEIMS installs and maintains electric fences the way we install every other electrical system: designed from a site survey, built to the relevant safety standard, tested, documented and serviced.

WHAT WE DO:
- Site survey: perimeter measurement, wall or post condition, gates, vegetation, neighbours and public frontage, power and earth conditions
- System design: strand count and height, energiser selection, zones, earth system, gate crossings, warning signs and alarm integration
- Wall-top electric fencing on existing perimeter walls, with brackets, insulators and tensioned wire
- Free-standing security fences on their own posts, and combined mesh-plus-electric perimeters
- Agricultural fencing for livestock, crops and wildlife protection
- Solar-powered fences with battery backup for sites without reliable mains
- Multi-zone systems that show which section was cut, shorted or touched
- Alarm and monitoring integration: sirens, strobes, GSM alerts and links to CCTV
- Repairs: fault-finding on low fence voltage, shorts, broken wires, cracked insulators, failed energisers and poor earths
- Upgrades of old or non-compliant fences, and preventive maintenance contracts

WHY AN ELECTRICAL ENGINEERING COMPANY:
Most fence failures we are called to are electrical: a corroded or undersized earth, vegetation shorting the bottom wires, an energiser on an unprotected supply that died in a storm, or a fence that stops at the first power cut. We size the earth system, protect the energiser against surges and lightning, and give the fence the backup power it needs, from a battery and charger to solar or the site generator. One contractor is then responsible for the fence and the power behind it.

SAFETY:
Energisers are installed to the manufacturer's instructions and the IEC 60335-2-76 safety standard for electric fence energisers, with warning signs along the fence. The fence is tested at commissioning and the readings are recorded.`,

    icon: '⚡',
    heroImage: '/og-image.jpg',
    images: [],

    metaTitle: 'Electric Fence Installation & Repairs Kenya | EmersonEIMS',
    metaDescription: 'Electric fence installation, solar electric fences, repairs and maintenance in Kenya. Wall-top, free-standing and farm fences with backup power and alarm zones.',
    keywords: [
      'electric fence installation Kenya',
      'electric fencing Nairobi',
      'electric fence repairs Kenya',
      'solar electric fence Kenya',
      'wall top electric fence',
      'farm electric fencing Kenya',
      'electric fence energiser',
      'electric fence maintenance'
    ],

    benefits: [
      { title: 'Engineered, not just strung', description: 'Strand count, energiser, zones and earth system are designed from a site survey, and the readings are recorded at commissioning.', icon: '📐' },
      { title: 'Works through power cuts', description: 'Battery backup, solar charging or a feed from the site generator, sized for the energiser and alarm load.', icon: '🔋' },
      { title: 'Earthing and surge protection', description: 'Earth systems sized for the soil and lightning protection on the energiser, the two things that decide whether a fence keeps working.', icon: '🌩️' },
      { title: 'Know where the breach is', description: 'Multi-zone energisers and alarm panels report which section was cut, shorted or touched, and can trigger sirens, lights or GSM alerts.', icon: '🚨' },
      { title: 'Repairs on any fence', description: 'We fault-find and repair existing fences, whoever installed them, and give a written report of what was found.', icon: '🔧' }
    ],

    features: [
      'Site survey and perimeter measurement',
      'Wall-top and free-standing installations',
      'Galvanised, aluminium or high-tensile fence wire',
      'UV-stable insulators and wire tensioners',
      'Single and multi-zone energisers',
      'Earth spike systems with measured results',
      'Lightning and surge protection',
      'Battery backup, solar or generator supply',
      'Gate under-runs in insulated HT cable',
      'Gate contacts and zone monitoring',
      'Sirens, strobes and GSM alarm diallers',
      'Warning signs along the fence',
      'Commissioning test record',
      'Preventive maintenance and vegetation control'
    ],

    targetCustomers: [
      'Homes and residential estates',
      'Schools and colleges',
      'Factories and warehouses',
      'Farms and flower farms',
      'Hotels and lodges',
      'Hospitals and clinics',
      'Offices and commercial premises',
      'Utility and telecom sites'
    ],

    useCases: [
      'New wall-top fence on a perimeter wall',
      'Free-standing fence for a large compound or farm',
      'Solar fence at a site without reliable power',
      'Upgrading an old single-zone fence to monitored zones',
      'Fault-finding a fence that reads low or keeps alarming',
      'Adding backup power to a fence that fails in power cuts',
      'Livestock and wildlife fencing',
      'Linking the fence alarm to CCTV and security lighting'
    ],

    priceRange: 'Priced after a site survey',
    startingPrice: 'Request a quote',
    pricingTiers: [
      {
        name: 'Repairs & Fault-Finding',
        price: 'Request a quote',
        description: 'Existing fences that read low, alarm falsely or have failed',
        features: ['Fence voltage and earth tests', 'Short and break location', 'Energiser and alarm checks', 'Insulator and wire repairs', 'Written report of findings']
      },
      {
        name: 'New Installation',
        price: 'Request a quote',
        description: 'Wall-top or free-standing security fence',
        features: ['Site survey and design', 'Energiser, wire, insulators and brackets', 'Earth system and surge protection', 'Zones, gate contacts and siren', 'Commissioning test record'],
        popular: true
      },
      {
        name: 'Maintenance Contract',
        price: 'Request a quote',
        description: 'Scheduled inspection and servicing',
        features: ['Voltage and earth readings each visit', 'Wire tensioning and insulator checks', 'Vegetation clearance check', 'Battery and backup test', 'Priority call-outs']
      }
    ],

    faqs: [
      {
        question: 'How much does an electric fence cost in Kenya?',
        answer: 'It depends on the perimeter length, the number of strands, whether the fence sits on a wall or needs its own posts, the number of gates and zones, and the backup power needed. We price each fence after a site survey, so the quote covers your actual perimeter rather than a per-metre guess. The calculator on this page gives a material estimate you can use for planning.'
      },
      {
        question: 'Will the fence keep working during a power cut?',
        answer: 'Only if it is designed to. We fit a battery and charger as standard where the energiser supports it, and for long outages or sites without mains we size a solar supply or connect the fence to the site generator or UPS.'
      },
      {
        question: 'Why does my electric fence read low or keep alarming?',
        answer: 'The common causes are vegetation touching the lower wires, a broken or loose wire, cracked insulators, a poor or corroded earth system, or a failing energiser. We test the fence and the earth, locate the fault section by section and repair it, whoever installed the fence.'
      },
      {
        question: 'Is an electric fence safe?',
        answer: 'A correctly installed security fence uses an energiser built to the IEC 60335-2-76 safety standard, which limits the energy and timing of each pulse. We install to the manufacturer’s instructions, fit warning signs along the fence and test it at commissioning.'
      },
      {
        question: 'How many strands do I need?',
        answer: 'Wall-top fences commonly use between four and twelve strands, depending on the wall height and the level of security; free-standing security fences use more. We recommend the strand count and spacing after seeing the site.'
      },
      {
        question: 'Can the fence be linked to CCTV and an alarm?',
        answer: 'Yes. Zone alarms can trigger sirens, strobes and security lighting, send a GSM alert and mark the event for the CCTV recorder, so the camera covering that section can be checked immediately.'
      },
      {
        question: 'What warranty do you give?',
        answer: 'Six months’ workmanship warranty on installations and repairs, plus the manufacturer’s warranty on the energiser and other equipment.'
      },
      {
        question: 'Do you maintain fences you did not install?',
        answer: 'Yes. We start with a test visit, record the fence and earth readings, repair what is needed and can then put the fence on a maintenance schedule.'
      }
    ],

    testimonials: [],

    stats: [
      { label: 'Workmanship warranty', value: '6 months' },
      { label: 'Design', value: 'From a site survey' },
      { label: 'Backup power', value: 'Battery, solar or generator' },
      { label: 'Repairs', value: 'Any make of fence' }
    ],

    warranties: [
      '6 months workmanship warranty on installation and repairs',
      'Manufacturer’s warranty on energisers and equipment'
    ],

    certifications: [],

    relatedServices: ['cctv-installation', 'solar-energy', 'ups-systems', 'cummins-generators'],

    primaryCTA: 'Book a Site Survey',
    secondaryCTA: 'Report a Fence Fault',

    category: 'security'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 13. CCTV INSTALLATION (Electronic Security & Perimeter Protection, 2026-12-05)
  // Same owner rules as electric fencing above.
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'cctv-installation',
    slug: 'cctv-installation',
    name: 'CCTV Installation & Maintenance',
    shortName: 'CCTV Installation',
    tagline: 'Surveillance that keeps recording: designed coverage, correct storage and the power to run through outages',
    description: 'CCTV installation in Nairobi and across Kenya, with upgrades, repairs and maintenance: IP and HD analogue cameras, 4K and night-vision cameras, PTZ, solar CCTV, NVR storage, remote viewing and backup power.',
    longDescription: `A CCTV system is judged on the day you need the footage. It has to cover the right places at a usable resolution, record for long enough, keep recording through a power cut and be viewable by the right people. EmersonEIMS designs each system from a site survey and builds the power, network and storage behind the cameras as carefully as the cameras themselves.

WHAT WE DO:
- Site survey and coverage design: what each camera must show (detect, recognise or identify), mounting positions, lighting and lens choice
- IP camera systems on PoE switches and network video recorders (NVR)
- HD analogue (coaxial) systems on digital video recorders (DVR), including upgrades of older systems
- 4K, night-vision (infrared and colour low-light), PTZ and panoramic cameras
- AI-enabled cameras with person and vehicle detection and line-crossing alerts
- Solar-powered CCTV for gates, farms, construction sites and remote assets
- Recording design: storage sized for your retention period, surveillance-grade drives and optional redundancy
- Network and cabling: CAT6, fibre for long runs, outdoor enclosures, poles and surge protection
- Remote viewing on phones and computers, set up with secure passwords and user accounts
- Backup power: UPS, batteries, solar or the site generator, so recording continues in outages
- Repairs, health checks, firmware updates and preventive maintenance contracts

WHY AN ELECTRICAL ENGINEERING COMPANY:
Most CCTV failures are power and infrastructure failures: a recorder that corrupted its drive in a power cut, cameras lost to a lightning surge on a long cable, or a PoE switch loaded beyond its budget. We size the PoE budget, protect long cable runs, earth the poles and give the system the backup power it needs, and one contractor is responsible for the cameras and the power behind them.

DATA PROTECTION:
Footage of people is personal data under Kenya's Data Protection Act, 2019. We set retention periods to match your policy, fit CCTV notices where cameras are in use, lock down remote access, and avoid pointing cameras into neighbouring property. The system owner remains the data controller and may need to register with the Office of the Data Protection Commissioner.`,

    icon: '📹',
    heroImage: '/og-image.jpg',
    images: [],

    metaTitle: 'CCTV Installation & Maintenance Kenya | EmersonEIMS',
    metaDescription: 'CCTV installation, upgrades, repairs and maintenance in Kenya. IP, 4K, night-vision and solar CCTV, NVR storage, remote viewing and backup power, designed from a site survey.',
    keywords: [
      'CCTV installation Kenya',
      'CCTV installation Nairobi',
      'CCTV maintenance Kenya',
      'IP camera installation Kenya',
      'solar CCTV Kenya',
      'CCTV repairs Nairobi',
      'NVR installation',
      'CCTV backup power'
    ],

    benefits: [
      { title: 'Coverage that answers the question', description: 'Each camera is chosen for what it must show at that spot: detect movement, recognise a person or identify a face or number plate.', icon: '🎯' },
      { title: 'Storage sized for your retention', description: 'Recorder and drives sized for the number of cameras, resolution and days of footage you need to keep.', icon: '💾' },
      { title: 'Records through power cuts', description: 'UPS, battery, solar or generator supply so the recorder, switches and cameras keep running.', icon: '🔋' },
      { title: 'Protected against surges', description: 'Surge protection on long cable runs, earthed poles and a protected supply: lightning is a common CCTV killer.', icon: '🌩️' },
      { title: 'Secure remote viewing', description: 'Phone and computer access set up with individual accounts and changed default passwords.', icon: '📱' }
    ],

    features: [
      'Site survey and camera coverage plan',
      'IP (PoE) and HD analogue systems',
      '4K, night-vision and colour low-light cameras',
      'PTZ and panoramic cameras',
      'AI person and vehicle detection',
      'NVR / DVR with surveillance-grade drives',
      'PoE switches sized with power headroom',
      'CAT6 and fibre cabling, outdoor enclosures',
      'Camera poles, brackets and junction boxes',
      'Surge protection and earthing',
      'UPS, battery, solar or generator backup',
      'Remote viewing on phone and computer',
      'Commissioning and handover record',
      'Health checks, repairs and maintenance contracts'
    ],

    targetCustomers: [
      'Homes and residential estates',
      'Shops and supermarkets',
      'Offices and commercial buildings',
      'Factories and warehouses',
      'Schools and hospitals',
      'Hotels and lodges',
      'Farms and construction sites',
      'Fuel stations and depots'
    ],

    useCases: [
      'New CCTV system for a home, shop or office',
      'Warehouse and yard surveillance',
      'Gate and number-plate cameras',
      'Solar CCTV at a site without power',
      'Upgrading an old analogue system to IP or HD',
      'Adding storage for longer retention',
      'Repairing cameras lost to power surges',
      'Linking CCTV to an electric fence and alarm'
    ],

    priceRange: 'Priced after a site survey',
    startingPrice: 'Request a quote',
    pricingTiers: [
      {
        name: 'Repairs & Health Check',
        price: 'Request a quote',
        description: 'Existing systems with offline cameras, lost recording or no remote view',
        features: ['Camera, cable and power tests', 'Recorder and drive health check', 'Remote viewing restored', 'Firmware and password review', 'Written report of findings']
      },
      {
        name: 'New Installation',
        price: 'Request a quote',
        description: 'Cameras, recorder, cabling and backup power',
        features: ['Site survey and coverage plan', 'Cameras, NVR/DVR and drives', 'Cabling, PoE switch and surge protection', 'Backup power for the recorder', 'Remote viewing set up'],
        popular: true
      },
      {
        name: 'Maintenance Contract',
        price: 'Request a quote',
        description: 'Scheduled servicing for one site or many',
        features: ['Camera cleaning and focus check', 'Recording and retention verified', 'Drive and UPS health checks', 'Firmware updates', 'Priority call-outs']
      }
    ],

    faqs: [
      {
        question: 'How much does CCTV installation cost in Kenya?',
        answer: 'It depends on the number and type of cameras, how long footage must be kept, the cable distances, whether poles or solar power are needed, and the backup power. We price after a site survey so the quote matches the coverage you need. The storage calculator on this page shows how many terabytes your retention period needs.'
      },
      {
        question: 'How long will my CCTV keep footage?',
        answer: 'That is set by the recorder’s storage. Retention depends on the number of cameras, resolution, compression (H.265 uses about half the space of H.264), frame rate and whether recording is continuous or on motion. We size the drives for the number of days you need.'
      },
      {
        question: 'Will the cameras keep recording during a power cut?',
        answer: 'Only with backup power. We put the recorder, network switch and cameras on a UPS or battery supply sized for the outage you expect, and can connect it to solar or the site generator.'
      },
      {
        question: 'IP or analogue cameras?',
        answer: 'IP cameras give higher resolution, smart detection and one cable for power and data (PoE), and suit new installations. HD analogue cameras can reuse existing coaxial cable and can be a cost-effective upgrade of an older system. We recommend after seeing what is already on site.'
      },
      {
        question: 'Can I view the cameras on my phone?',
        answer: 'Yes. We set up the manufacturer’s app or a secure connection for each authorised user, change all default passwords and explain who can see what.'
      },
      {
        question: 'Do I need permission to install CCTV?',
        answer: 'CCTV footage of people is personal data under Kenya’s Data Protection Act, 2019. Owners should display CCTV notices, keep footage only as long as needed, avoid covering neighbouring property and may need to register with the Office of the Data Protection Commissioner. We set up the system to support this.'
      },
      {
        question: 'What warranty do you give?',
        answer: 'Six months’ workmanship warranty on installations and repairs, plus the manufacturer’s warranty on cameras, recorders and other equipment.'
      },
      {
        question: 'Do you service CCTV systems installed by others?',
        answer: 'Yes. We start with a health check of the cameras, recorder, drives, power and remote access, give a written report and repair or upgrade what is needed.'
      }
    ],

    testimonials: [],

    stats: [
      { label: 'Workmanship warranty', value: '6 months' },
      { label: 'Design', value: 'From a site survey' },
      { label: 'Backup power', value: 'UPS, solar or generator' },
      { label: 'Repairs', value: 'Any make of system' }
    ],

    warranties: [
      '6 months workmanship warranty on installation and repairs',
      'Manufacturer’s warranty on cameras, recorders and equipment'
    ],

    certifications: [],

    relatedServices: ['electric-fencing', 'ups-systems', 'solar-energy', 'distribution-boards'],

    primaryCTA: 'Book a Site Survey',
    secondaryCTA: 'Report a CCTV Fault',

    category: 'security'
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export function getServiceBySlug(slug: string): Service | undefined {
  return ALL_SERVICES.find(service => service.slug === slug);
}

export function getServiceById(id: string): Service | undefined {
  return ALL_SERVICES.find(service => service.id === id);
}

export function getServicesByCategory(category: Service['category']): Service[] {
  return ALL_SERVICES.filter(service => service.category === category);
}

export function getRelatedServices(serviceSlug: string): Service[] {
  const service = getServiceBySlug(serviceSlug);
  if (!service) return [];
  return service.relatedServices
    .map(slug => getServiceBySlug(slug))
    .filter((s): s is Service => s !== undefined);
}

export function getAllServiceSlugs(): string[] {
  return ALL_SERVICES.map(service => service.slug);
}

// Categories for navigation
export const SERVICE_CATEGORIES = [
  { id: 'power', name: 'Power Generation', icon: '⚡' },
  { id: 'renewable', name: 'Renewable Energy', icon: '☀️' },
  { id: 'electrical', name: 'Electrical Services', icon: '🔌' },
  { id: 'hvac', name: 'HVAC', icon: '❄️' },
  { id: 'water', name: 'Water Systems', icon: '💧' },
  { id: 'waste', name: 'Waste Management', icon: '🔥' },
  // 2026-12-05: Electronic Security & Perimeter Protection (electric fencing, CCTV).
  { id: 'security', name: 'Security Systems', icon: '🛡️' },
] as const;

// Trust badges for display - only verifiable claims
export const TRUST_BADGES = [
  { title: '2-Year Warranty', description: 'Generator warranty available', icon: '🛡️' },
  { title: '24/7 Support', description: 'Round-the-clock emergency service', icon: '📞' },
  { title: 'Nationwide Service', description: 'Serving all of Kenya', icon: '🇰🇪' },
  { title: 'Free Quotation', description: 'Written quote, no obligation', icon: '💬' },
];
