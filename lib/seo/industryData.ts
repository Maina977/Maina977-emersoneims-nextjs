/**
 * Industry Data for B2B Landing Pages
 *
 * Comprehensive data for industry-specific landing pages targeting
 * key business sectors in Kenya. Each industry has:
 * - Specific pain points they face with power outages
 * - Tailored solutions we provide
 * - Market statistics for Kenya
 * - SEO keywords and metadata
 * - Realistic testimonials with Kenya names
 *
 * Industries Covered:
 * 1. Hotels & Hospitality
 * 2. Hospitals & Healthcare
 * 3. Schools & Universities
 * 4. Banks & Financial Services
 * 5. Manufacturing & Industries
 * 6. Flower Farms
 * 7. Real Estate & Construction
 * 8. Churches & Religious Organizations
 * 9. Government & NGOs
 */

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface IndustryTestimonial {
  quote: string;
  name: string;
  title: string;
  company: string;
  location: string;
  image?: string;
}

export interface IndustrySolution {
  title: string;
  description: string;
  features: string[];
  price?: string;
}

export interface IndustryPainPoint {
  title: string;
  description: string;
  cost: string; // Cost of not solving this problem
  icon: string; // Emoji icon
}

export interface IndustryFAQ {
  question: string;
  answer: string;
}

export interface Industry {
  slug: string;
  name: string;
  shortName: string;
  heroTitle: string;
  heroSubtitle: string;
  description: string;
  marketSize: string; // a sourced market fact or a plain description; never a count of our own clients
  marketDescription: string;
  painPoints: IndustryPainPoint[];
  solutions: IndustrySolution[];
  testimonials: IndustryTestimonial[];
  faqs: IndustryFAQ[];
  keywords: string[];
  relatedIndustries: string[]; // slugs of related industries
  ctaText: string;
  whatsappMessage: string;
  icon: string; // Emoji icon for the industry
  image?: string; // Hero image URL
  stats: {
    label: string;
    value: string;
  }[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// INDUSTRY DATA
// ═══════════════════════════════════════════════════════════════════════════════

export const INDUSTRIES: Industry[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. HOTELS & HOSPITALITY
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'hotels-hospitality',
    name: 'Hotels & Hospitality',
    shortName: 'Hotels',
    icon: '🏨',
    heroTitle: 'Never Lose a Guest to a Power Outage Again',
    heroSubtitle: 'Automatic generator changeover systems that keep your hotel running 24/7 - even when Kenya Power fails.',
    description: 'Power solutions for hotels, lodges, resorts and hospitality businesses across Kenya. A power cut in front of guests costs reviews and refunds.',
    // Site truth audit 2026-12-06: "16,245+ hotels" matched no source (booking sites list 12,000-17,000 properties
    // depending on date and type); a "Kenya Tourism Board" ranking of power complaints had no source.
    marketSize: 'Hotels, lodges and resorts in all 47 counties',
    marketDescription: 'From budget hotels in Nairobi to safari lodges in the Maasai Mara, guests notice every power cut: lifts, air conditioning, Wi-Fi, kitchens and security all stop.',
    painPoints: [
      {
        title: 'Guest Complaints & Bad Reviews',
        description: 'One power outage during peak hours means guests sweating without AC, no WiFi for business travelers, and dark corridors. Result: 1-star reviews that hurt bookings for months.',
        cost: 'Lost bookings from poor reviews',
        icon: '😤'
      },
      {
        title: 'Food Spoilage in Kitchens',
        description: 'Walk-in freezers and cold rooms hold expensive stock. A long outage can spoil it and create food-safety risk.',
        cost: 'Spoiled stock and food-safety risk',
        icon: '🍖'
      },
      {
        title: 'Security System Failures',
        description: 'CCTV cameras, electronic locks and perimeter alarms go dark unless they are on UPS or generator supply.',
        cost: 'Security exposure during outages',
        icon: '🚨'
      },
      {
        title: 'Conference & Event Cancellations',
        description: 'A corporate event with 200 guests, projectors die, microphones cut out, kitchen can\'t serve lunch. Your reputation takes years to rebuild.',
        cost: 'Refunds and lost repeat business',
        icon: '🎤'
      },
      {
        title: 'Pool & Spa Equipment Damage',
        description: 'Pumps, heaters and filtration systems suffer when power cuts in and out; repeated restarts and voltage swings shorten motor life.',
        cost: 'Motor and controller replacement',
        icon: '🏊'
      }
    ],
    solutions: [
      {
        title: 'Automatic Transfer Switch (ATS) System',
        description: 'Automatic changeover. When Kenya Power fails, the generator starts and takes the load, typically within about 10-15 seconds; a UPS on reception, IT and security bridges that gap with no break.',
        features: [
          'Automatic start and changeover on mains failure',
          'Load shedding protection',
          'UPS on critical circuits for a no-break supply',
          'Alarms sent to your team where a data link exists',
          'Scheduled auto-test function',
          'Price on written quotation'
        ],
        price: 'Request current price'
      },
      {
        title: 'VOLTKA Generator Package',
        description: 'New VOLTKA sets on Cummins engines, sized from your load survey, from small lodges to large resorts. Used sets of other makes are also available.',
        features: [
          'New VOLTKA (Cummins engine), 2-year warranty',
          'Soundproof canopy option',
          'Professional installation',
          'Free first service',
          'Genuine spare parts supply',
          'Emergency breakdown service'
        ],
        price: 'Request current price'
      },
      {
        title: 'Hospitality Maintenance Contract',
        description: '24/7 priority service for hotels. In the Nairobi metro we aim to be on site in under 4 hours; other counties are served by our mobile workshop, with the response time confirmed when you call.',
        features: [
          'Emergency response under 4 hours in the Nairobi metro',
          'Preventive maintenance at the interval your run hours need',
          'What the contract covers, in writing',
          '24/7 hotline - even holidays',
          'Annual ATS testing',
          'Priority over non-contract customers'
        ],
        price: 'Request current price'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'How quickly can you install a generator system for my hotel?',
        answer: 'The installation and commissioning dates, including the ATS and cabling, are set in your written quotation after the site survey. They depend on the set, the cable runs, civil works and access. Tell us if the job is urgent and we will say what date we can commit to.'
      },
      {
        question: 'What size generator do I need for my hotel?',
        answer: 'Hotel generator sizing depends on: number of rooms, kitchen equipment, AC units, elevators, and common areas. Air conditioning, kitchens and lifts usually set the size, and motor starting matters as much as running load. We provide site surveys to calculate exact requirements - we\'ll check every circuit and give you a professional load analysis.'
      },
      {
        question: 'Do you service generators you didn\'t install?',
        answer: 'Yes! We service all brands including Cummins, Perkins, Caterpillar, FG Wilson, Kipor, and others. Many hotels come to us frustrated with their current provider. We\'ll do a full diagnostic and give you honest feedback on your generator\'s condition.'
      },
      {
        question: 'How noisy are your generators?',
        answer: 'Canopied sets are typically quoted at around 65-75 dB(A) at 7 metres, about as loud as a busy street, so placement and distance from guest rooms matter. Each set\'s measured sound level is on its data sheet and quotation; where that is not enough we design extra attenuation or an acoustic enclosure.'
      },
      {
        question: 'What happens if the generator fails during an event?',
        answer: 'With our maintenance contract you get a 24/7/365 emergency line, with response under 4 hours in the Nairobi metro. We also recommend hotels install a small UPS (10-20kVA) for critical systems like security and reception computers. Size its battery runtime for how long those loads must run without the generator.'
      }
    ],
    keywords: [
      'hotel generator Kenya',
      'hospitality power solutions',
      'hotel backup power Nairobi',
      'automatic changeover hotel',
      'resort generator installation',
      'lodge generator Maasai Mara',
      'hotel ATS system',
      'hospitality generator maintenance',
      'safari lodge power solutions',
      'hotel UPS system Kenya'
    ],
    relatedIndustries: ['real-estate-construction', 'churches-religious'],
    ctaText: 'Request a Hotel Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I manage a hotel and need a reliable generator solution. Please contact me for a site survey.',
    stats: [
      { label: 'Projects Completed (all sectors)', value: '500+' },
      { label: 'Response Time', value: '<4 h Nairobi metro' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Warranty', value: '2 Years' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. HOSPITALS & HEALTHCARE
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'hospitals-healthcare',
    name: 'Hospitals & Healthcare',
    shortName: 'Healthcare',
    icon: '🏥',
    heroTitle: 'Lives Depend on Your Power Supply',
    heroSubtitle: 'No-break power for theatres and critical care, and fast generator changeover for the rest of the hospital.',
    description: 'Power solutions for hospitals, clinics, laboratories and healthcare facilities: online UPS where equipment cannot see a break, generators with automatic changeover for the rest, designed to IEC 60364-7-710 for medical locations.',
    // Site truth audit 2026-12-06: "9,458+ hospitals and clinics" was out of date (about 16,000 operational health
    // facilities were reported for 2024-25); "Hospitals Served 150+", "99.99%", "Lives Protected 1M+", a 2-hour
    // response promise, ISO 13485 / IEC 60601 claims for our installations and monthly prices had no basis.
    marketSize: 'Hospitals, clinics and health centres in all 47 counties',
    marketDescription: 'Kenya\'s healthcare sector faces unique challenges: unreliable grid power, remote locations, and equipment that simply cannot tolerate interruptions. From national referral hospitals to rural health centres, every facility needs uninterrupted power.',
    painPoints: [
      {
        title: 'Life Support Equipment Failure',
        description: 'Ventilators, dialysis machines and monitors must ride through an outage. Equipment without its own battery needs a no-break (UPS) supply, not just a generator that takes seconds to start.',
        cost: 'Lives at risk + legal liability',
        icon: '💓'
      },
      {
        title: 'Surgery Interruptions',
        description: 'Mid-surgery power cuts force emergency procedures, increase infection risk, and can result in patient death. Theatre lights, anesthesia equipment, and monitors all need constant power.',
        cost: 'Medical malpractice exposure',
        icon: '🔪'
      },
      {
        title: 'Vaccine & Blood Bank Spoilage',
        description: 'Cold chain failures destroy vaccines and blood products that are hard to replace.',
        cost: 'Lost vaccines and blood stock',
        icon: '💉'
      },
      {
        title: 'Medical Imaging Equipment Damage',
        description: 'CT, MRI and X-ray equipment is sensitive to surges, sags and sudden loss of supply; repairs can take months while parts are imported.',
        cost: 'Costly repairs and downtime',
        icon: '🔬'
      },
      {
        title: 'Patient Data & Records Loss',
        description: 'Hospital management systems, lab results, patient records - all at risk. A corrupted database means restoring from the last backup and re-entering what was lost.',
        cost: 'Compliance violations + operational chaos',
        icon: '💻'
      }
    ],
    solutions: [
      {
        title: 'No-Break UPS + Generator System',
        description: 'An online double-conversion UPS carries critical loads with no break, while the generator starts and takes over for long outages.',
        features: [
          'No transfer break on the UPS output (online double conversion)',
          'Isolation transformers / IT systems for group 2 locations',
          'Redundant battery strings',
          'Generator auto-start backup',
          'Alarms to your facilities team',
          'UPS built to IEC 62040; installation to IEC 60364-7-710'
        ],
        price: 'Request current price'
      },
      {
        title: 'Hospital Generator Package',
        description: 'Standby generators sized for the essential loads, with fuel for the runtime you specify and separate circuits for critical departments.',
        features: [
          'New VOLTKA sets on Cummins engines, 2-year warranty',
          'Fuel tank sized for the runtime you specify',
          'Silent canopy; sound level on the data sheet',
          'Separate ICU/Theatre circuits',
          'Automatic exercising system',
          'Commissioning load test recorded'
        ],
        price: 'VOLTKA 100 kVA from KES 2,100,000 (open frame, ex-warehouse, excl. VAT)'
      },
      {
        title: 'Critical Care Maintenance Contract',
        description: 'Priority emergency response for hospitals, a named technician for your facility and documented inspections.',
        features: [
          'Emergency response under 4 hours in the Nairobi metro',
          'Named technician who knows your system',
          'Monthly documented inspections',
          'Test and maintenance records for inspectors',
          'Fuel level monitoring',
          'Battery replacement program'
        ],
        price: 'Request current price'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'What is the difference between a regular UPS and a medical-grade UPS?',
        answer: 'For medical use choose an online double-conversion UPS: the load always runs from the inverter, so there is no transfer break when the mains fails. Offline and line-interactive UPS switch over in a few milliseconds, which some equipment tolerates and some does not. IEC 60601 is the standard for the medical devices themselves; the UPS is built to IEC 62040, and the installation in medical locations follows IEC 60364-7-710, which also covers isolated (IT) supplies for operating theatres and ICUs.'
      },
      {
        question: 'How do you ensure 24/7 power for an ICU?',
        answer: 'Three layers: (1) an online UPS carries the ICU with no break and conditions the supply, (2) the generator starts and takes over for long outages, (3) a second generator or UPS module covers maintenance and failures. Having one more unit than the load needs is called N+1 redundancy. IEC 60364-7-710 sets changeover classes for medical locations, for example 0.5 s for theatre lights and 15 s for most other safety services.'
      },
      {
        question: 'Do your systems meet Kenyan healthcare regulations?',
        answer: 'We design to IEC 60364-7-710 (electrical installations in medical locations), use UPS built to IEC 62040, and hand over test and maintenance records for your inspectors. Tell us which inspection or licensing body reviews your facility and we will provide the documents it asks for.'
      },
      {
        question: 'Can you help with rural health facilities?',
        answer: 'Absolutely. We specialize in off-grid and hybrid systems for rural clinics. Our solar-generator-battery systems provide reliable power even in areas with no grid connection, sized for the clinic\'s cold chain, lighting and equipment.'
      },
      {
        question: 'What about generator maintenance during operating hours?',
        answer: 'Our maintenance contracts include scheduled maintenance during low-demand periods (typically early morning). For hospitals that operate 24/7, we coordinate with your facilities team and arrange temporary backup during maintenance where there is no second set.'
      }
    ],
    keywords: [
      'hospital generator Kenya',
      'medical UPS system',
      'healthcare power solutions',
      'hospital backup power',
      'ICU power backup',
      'surgery theatre generator',
      'clinic generator Nairobi',
      'medical equipment power protection',
      'vaccine cold chain power',
      'hospital electrical services Kenya'
    ],
    relatedIndustries: ['schools-universities', 'government-ngos'],
    ctaText: 'Request a Hospital Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a hospital/clinic and need critical power solutions. Please contact me for an assessment.',
    stats: [
      { label: 'Projects Completed (all sectors)', value: '500+' },
      { label: 'Emergency Response', value: '<4 h Nairobi metro' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Warranty on Sets Sold', value: '2 Years' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. SCHOOLS & UNIVERSITIES
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'schools-universities',
    name: 'Schools & Universities',
    shortName: 'Education',
    icon: '🎓',
    heroTitle: 'Don\'t Let Power Outages Disrupt Learning',
    heroSubtitle: 'Reliable power for computer labs, exam halls, and boarding facilities. Keep students safe and learning.',
    description: 'Complete power solutions for primary schools, secondary schools, universities, and technical colleges. We size systems to the school\'s real loads and budget.',
    // Site truth audit 2026-12-06: 93,988 is the 2023 count (47,666 pre-primary + 35,570 primary + 10,752
    // secondary). Removed: a named school, "KCPE" (last sat in 2023), unconfirmed payment plans, "over 500 schools",
    // "Exams Protected 100K+", prices and saving percentages.
    marketSize: '93,988 schools in Kenya (2023, pre-primary to secondary)',
    marketDescription: 'From national schools to village primary schools, education in Kenya depends on reliable power. Computer-based exams, e-learning, boarding facilities, and modern labs all require consistent electricity.',
    painPoints: [
      {
        title: 'National Exam Disruptions',
        description: 'Exam printing, storage security and computer-based assessments need stable power. A blackout during national exams disrupts candidates and invigilation.',
        cost: 'Disrupted exams',
        icon: '📝'
      },
      {
        title: 'Computer Lab Downtime',
        description: 'A lab of computers going off suddenly corrupts files, can damage drives and wastes lesson time.',
        cost: 'Damaged equipment and lost lessons',
        icon: '💻'
      },
      {
        title: 'Boarding School Safety',
        description: 'Dormitories go dark, security cameras fail, water pumps stop. Students (especially girls) are vulnerable. Parents lose trust in your institution.',
        cost: 'Safety incidents + enrollment drops',
        icon: '🛏️'
      },
      {
        title: 'Laboratory Equipment Damage',
        description: 'Science labs have refrigerators for chemicals, incubators for biology, and precision instruments. Power fluctuations destroy experiments and equipment.',
        cost: 'Lost experiments and damaged instruments',
        icon: '🔬'
      },
      {
        title: 'Kitchen & Dining Disruptions',
        description: 'Boarding kitchens, cold rooms and water pumps cannot stop mid-meal. Food spoilage and delayed meals affect learning.',
        cost: 'Spoiled food and delayed meals',
        icon: '🍳'
      }
    ],
    solutions: [
      {
        title: 'School Generator Package',
        description: 'Right-sized generators for schools with automatic changeover. Handles computer labs, admin block, and essential lighting. Designed for school budgets.',
        features: [
          'Automatic changeover system',
          'Soundproof for quiet learning',
          'Sized for your specific needs',
          'Free first service',
          'Training for school caretakers',
          '2-year warranty'
        ],
        price: 'Request current price'
      },
      {
        title: 'Computer Lab UPS System',
        description: 'Protect the computers from sudden shutdowns. Battery runtime is sized for a safe shutdown or until the generator takes over.',
        features: [
          'Sized to the number of computers',
          'Automatic shutdown software',
          'Surge protection built-in',
          'Battery monitoring display',
          'Expandable capacity',
          'Silent operation'
        ],
        price: 'Request current price'
      },
      {
        title: 'Solar Power for Schools',
        description: 'Day schools use most of their power in daylight, which suits solar well. The saving is modelled from your KPLC bills before you commit.',
        features: [
          'Saving modelled from your bills',
          'Battery option for evening loads',
          'Grid-tie or hybrid options',
          'Computer lab prioritization',
          '25-year panel warranty',
          'Monitoring dashboard for admin'
        ],
        price: 'Request current price'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'Do you offer payment plans for schools?',
        answer: 'Payment terms are set out on the written quotation. Tell us how your budget is released (for example by term) and we will say which terms we can offer for your project.'
      },
      {
        question: 'What size generator does a typical secondary school need?',
        answer: 'It depends on your facilities: computer labs, kitchens, water pumps and dormitory lighting set the size, and pump motor starting matters as much as running load. We provide site surveys and load calculations - no obligation.'
      },
      {
        question: 'Can solar power a whole school?',
        answer: 'Day schools with little evening use can cover most of their daytime load with solar; boarding schools need batteries or a generator for evenings and nights. The share solar can cover depends on your load profile and roof space, and we calculate it from your bills before you commit.'
      },
      {
        question: 'How do you train our caretakers?',
        answer: 'Every installation includes hands-on training for the staff who will run it: daily checks, emergency start procedures, fuel management, basic troubleshooting, and when to call us, with a written checklist.'
      },
      {
        question: 'What about noise during exams?',
        answer: 'Canopied sets are typically around 65-75 dB(A) at 7 metres; each set\'s measured level is on its data sheet. Distance matters most: sound falls by about 6 dB each time the distance doubles in open ground, so we place the set well away from exam halls and add attenuation where needed.'
      }
    ],
    keywords: [
      'school generator Kenya',
      'university power backup',
      'computer lab UPS',
      'boarding school generator',
      'education power solutions',
      'exam hall backup power',
      'school solar system Kenya',
      'college generator installation',
      'school electrical services',
      'TVET college generator'
    ],
    relatedIndustries: ['hospitals-healthcare', 'churches-religious'],
    ctaText: 'Request a School Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a school/university and need reliable power solutions. Please contact me for a free written quotation.',
    stats: [
      { label: 'Projects Completed (all sectors)', value: '500+' },
      { label: 'Counties Covered', value: '47' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Warranty on Sets Sold', value: '2 Years' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. BANKS & FINANCIAL SERVICES
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'banks-financial',
    name: 'Banks & Financial Services',
    shortName: 'Banking',
    icon: '🏦',
    heroTitle: 'Your ATMs Must Never Sleep',
    heroSubtitle: 'Backup power for bank branches, SACCOs, ATMs and server rooms: UPS for the instant, generator for the long outage.',
    description: 'Enterprise-grade power solutions for banks, microfinance institutions, SACCOs, insurance companies, and fintech startups. We understand that every second of downtime costs money and customer trust.',
    // Site truth audit 2026-12-06: "43 banks" was wrong (CBK Bank Supervision Annual Report / Dec 2024: 39 commercial
    // banks, 1 mortgage finance company, 14 microfinance banks; SASRA: 176 deposit-taking SACCOs). "500+ MFIs",
    // "99.99% uptime demanded" and "CBK regulations require documented backup power" had no source.
    marketSize: '39 commercial banks, 14 microfinance banks and 176 deposit-taking SACCOs (CBK / SASRA, 2024)',
    marketDescription: 'Kenya is a leader in mobile money and digital banking. Branches, ATMs, agents and server rooms all stop when the power stops. CBK expects licensed institutions to have business continuity arrangements; backup power is one part of that, which your own risk and compliance team defines.',
    painPoints: [
      {
        title: 'ATM Downtime Losses',
        description: 'An ATM without power is out of service: customers go elsewhere and complain. Lost revenue per ATM depends on its transaction volume, which your bank knows and we do not.',
        cost: 'Your transactions per hour × fee × hours offline',
        icon: '🏧'
      },
      {
        title: 'Transaction Failures',
        description: 'Mid-transaction power cuts corrupt databases, cause double charges, and result in reconciliation nightmares. Customer disputes take weeks to resolve.',
        cost: 'Reconciliation work + customer disputes',
        icon: '💳'
      },
      {
        title: 'Data Center Outages',
        description: 'Core banking systems, card processing, RTGS connections - all at risk. A data center going dark triggers nationwide service disruption.',
        cost: 'Depends on what runs there; your BCP sets the figure',
        icon: '🖥️'
      },
      {
        title: 'Branch Security Failures',
        description: 'Alarm systems, vault sensors, CCTV, and access control all need power. Criminals time their attacks during outages.',
        cost: 'Security and insurance exposure',
        icon: '🚨'
      },
      {
        title: 'Regulatory Non-Compliance',
        description: 'CBK expects business continuity arrangements. If backup power is part of your plan, you need test and maintenance records to show it works.',
        cost: 'Audit findings',
        icon: '📋'
      }
    ],
    solutions: [
      {
        title: 'Branch Power Protection System',
        description: 'Complete backup power for bank branches - ATMs, teller workstations, vault, and security. UPS provides instant protection, generator provides extended backup.',
        features: [
          'Online UPS for all critical equipment',
          'Automatic generator changeover',
          'Dedicated ATM circuit protection',
          'Security system prioritization',
          'Remote monitoring for FM team',
          'Test and maintenance records for your audits'
        ],
        price: 'On written quotation after a site survey'
      },
      {
        title: 'Data Center Power Infrastructure',
        description: 'Power for server rooms and data centres: redundant UPS, one or more generators, automatic transfer. Redundancy (N+1, 2N) is chosen to suit the availability your own design requires; we do not certify Uptime Institute tiers.',
        features: [
          'N+1 or 2N redundancy options',
          'Modular scalable UPS',
          'Automatic load balancing',
          'Generator synchronization',
          'Remote NOC monitoring',
          'Preventive maintenance program'
        ],
        price: 'On written quotation after a site survey'
      },
      {
        title: 'ATM Power Kit',
        description: 'Dedicated power protection for standalone ATMs. Compact UPS with surge protection and battery backup for graceful shutdown.',
        features: [
          '30-60 minute battery backup',
          'Surge and spike protection',
          'Compact size for ATM cabinets',
          'Remote monitoring option',
          'Hot-swappable batteries',
          'Installation included'
        ],
        price: 'On written quotation'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'What documentation do you provide for audits?',
        answer: 'Your bank owns its business continuity plan and its compliance with CBK guidelines. For the power part of it we provide: (1) system drawings and specifications, (2) commissioning and load-test reports, (3) maintenance records, (4) response times written into the service contract.'
      },
      {
        question: 'Can you handle nationwide branch rollouts?',
        answer: 'Yes. We work in all 47 counties and can plan a multi-branch programme with one specification, one commissioning checklist and one set of records for every branch. Ask for a programme schedule with your quotation.'
      },
      {
        question: 'What about mobile money agents?',
        answer: 'For mobile money agents a small UPS (around 1 kVA) keeps the till phone, router and light running through short outages. Ask for a current price.'
      },
      {
        question: 'How do you handle 24/7 data centers?',
        answer: 'Maintenance without shutting the load down needs redundancy built in: (1) a second UPS or generator that carries the load while one is serviced, (2) maintenance bypass switches, (3) hot-swappable modules. Without redundancy, servicing needs a planned window.'
      },
      {
        question: 'Do you offer SLAs with financial penalties?',
        answer: 'Service contracts state response times (under 4 hours in the Nairobi metro) and the remedies if we miss them. Any uptime figure in a contract is agreed per site, because it depends on the equipment and redundancy installed. Across systems we maintain, uptime has been 99.5%.'
      }
    ],
    keywords: [
      'bank generator Kenya',
      'ATM power backup',
      'financial services UPS',
      'SACCO generator',
      'data center power Kenya',
      'bank branch backup power',
      'bank business continuity power',
      'fintech power solutions',
      'microfinance generator',
      'mobile money power backup'
    ],
    relatedIndustries: ['government-ngos', 'manufacturing-industries'],
    ctaText: 'Get Enterprise Power Assessment',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a bank/SACCO/fintech and need mission-critical power solutions. Please contact me.',
    stats: [
      // Site truth audit 2026-12-06: ATMs 500+, Branches 300+, 99.99% and "CBK Compliant: Yes" had no source.
      { label: 'Projects Completed', value: '500+' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Counties Covered', value: '47' },
      { label: 'Emergency Support', value: '24/7' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. MANUFACTURING & INDUSTRIES
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'manufacturing-industries',
    name: 'Manufacturing & Industries',
    shortName: 'Manufacturing',
    icon: '🏭',
    heroTitle: 'Production Lines Can\'t Afford to Stop',
    heroSubtitle: 'Industrial generators and power systems that keep your factory running through any blackout. Minimize waste. Meet deadlines.',
    description: 'Heavy-duty power solutions for factories, processing plants, and industrial facilities. We understand production schedules, shift operations, and the true cost of downtime.',
    // Site truth audit 2026-12-06: "10% of GDP" was wrong (KNBS Economic Survey 2025: 7.3% in 2024; 2026 survey: 7.1% in 2025).
    // "4,800+ registered manufacturing companies" had no source.
    marketSize: 'About 7% of Kenya\'s GDP (KNBS Economic Survey 2026)',
    marketDescription: 'Manufacturing contributed about 7.1% of Kenya\'s GDP in 2025 (KNBS). From Mombasa Road factories to the Thika industrial area, a power cut stops lines, spoils batches and delays orders.',
    painPoints: [
      {
        title: 'Production Line Stoppages',
        description: 'Modern production lines can\'t restart instantly. Machinery needs recalibration, materials are wasted, and you lose 30-60 minutes even after power returns.',
        cost: 'Your output per hour × hours lost, plus restart time',
        icon: '⚙️'
      },
      {
        title: 'Raw Material Waste',
        description: 'Mid-process materials often can\'t be saved. Plastic hardens in injection moulds, food products spoil, chemical reactions fail.',
        cost: 'Up to the whole batch',
        icon: '🗑️'
      },
      {
        title: 'Delivery Deadline Failures',
        description: 'Export orders have fixed ship dates. Missing a container means expensive air freight or contract penalties. Major buyers blacklist unreliable suppliers.',
        cost: 'Penalties, air freight or lost orders',
        icon: '📦'
      },
      {
        title: 'Equipment Damage from Surges',
        description: 'Industrial motors, PLCs, drives, and CNC machines are damaged by power fluctuations. Repairs take weeks when parts must be imported.',
        cost: 'Repair or replacement, plus lead time for parts',
        icon: '⚡'
      },
      {
        title: 'Worker Safety Issues',
        description: 'Dark factories with moving machinery are dangerous. Emergency lighting and equipment shutdowns must work perfectly to prevent injuries.',
        cost: 'Injuries and DOSH enforcement',
        icon: '⚠️'
      }
    ],
    solutions: [
      {
        title: 'Industrial Generator Systems',
        description: 'Heavy-duty generators from 100kVA to 2000kVA. Designed for factory loads with high starting currents, 24/7 operation capability, and automatic changeover.',
        features: [
          'Cummins/Perkins industrial engines',
          'Handles high inrush current loads',
          'Prime-rated for long running hours',
          'Automatic mains failure detection',
          'Multi-generator synchronization',
          'Extended 1000L fuel tanks'
        ],
        price: 'VOLTKA 100 kVA from KES 2,100,000 (open frame, ex-warehouse, excl. VAT)'
      },
      {
        title: 'Power Factor Correction',
        // Site truth audit 2026-12-06: "15-30% bill reduction", "ROI in 6-12 months" and "extends equipment life" had no source.
        description: 'Commercial and industrial KPLC tariffs bill maximum demand in kVA, and kVA = kW ÷ power factor. Raising power factor from 0.75 to 0.95 cuts the kVA drawn for the same kW by about 21% (1 − 0.75/0.95). Check your bill for a low power factor surcharge too. Savings depend on your bill, so we calculate them from your own bills before quoting.',
        features: [
          'Automatic power factor correction',
          'Lower kVA maximum demand for the same kW',
          'Removes low power factor surcharges where billed',
          'Lower current in cables and transformers',
          'Real-time monitoring',
          'Payback calculated from your own bills'
        ],
        price: 'On written quotation after a bill review'
      },
      {
        title: 'Industrial Maintenance Contract',
        description: 'Keep your generators production-ready with scheduled maintenance, emergency response, and genuine parts. Because unplanned downtime is not an option.',
        features: [
          'Under 4-hour response in the Nairobi metro',
          'Scheduled preventive maintenance',
          'Fuel quality testing',
          'Load bank testing annually',
          'Genuine OEM parts',
          'Dedicated account manager'
        ],
        price: 'On written quotation'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'What size generator does my factory need?',
        answer: 'It depends on your connected load and starting characteristics. A factory with 200kW of motors might need a 400kVA generator due to motor starting currents. We size from a load survey and, where needed, a power logger that records your actual demand over a working period. That avoids oversizing (wasted money and wet-stacking) and undersizing (the set trips on motor starts).'
      },
      {
        question: 'Can you synchronize multiple generators?',
        answer: 'Yes. For large facilities (500kVA+), we often recommend multiple synchronized generators instead of one large unit. Benefits: (1) Redundancy - if one fails, others keep running, (2) Fuel efficiency - run fewer units during low demand, (3) Easier maintenance - service one while others operate. See our generator synchronisation page for how it is done.'
      },
      {
        question: 'How do you handle high starting current motors?',
        answer: 'A motor started direct-on-line typically draws 6-8 times its full-load current. We address this with: (1) a generator and alternator sized for the starting kVA and acceptable voltage dip, (2) soft starters or VFDs to reduce starting current, (3) sequenced starting of large loads, (4) sizing on the worst-case starting step, not just the running load.'
      },
      {
        question: 'What about fuel supply for 24/7 operations?',
        answer: 'We offer extended fuel tanks (500-2000L built-in, external tanks up to 10,000L). For critical operations we fit fuel-level monitoring with low-level alarms, so refuelling is booked before the tank runs low.'
      },
      {
        question: 'Do you handle export factory certifications?',
        answer: 'Food safety and quality audits (ISO, HACCP, buyer audits) often ask how power cuts are handled. We provide system documentation, commissioning and load-test reports and maintenance records for your auditors. Whether you pass is set by your auditor against your own procedures.'
      }
    ],
    keywords: [
      'industrial generator Kenya',
      'factory generator Nairobi',
      'manufacturing power solutions',
      'industrial backup power',
      'factory power factor correction',
      'processing plant generator',
      'industrial UPS Kenya',
      'generator synchronization',
      'production line power backup',
      'Mombasa Road generator company'
    ],
    relatedIndustries: ['flower-farms', 'banks-financial'],
    ctaText: 'Request a Factory Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a manufacturing facility and need industrial power solutions. Please contact me for a site survey.',
    stats: [
      // Site truth audit 2026-12-06: Factories 300+, 50+ MW and "Export Certified: Yes" had no source.
      { label: 'Projects Completed', value: '500+' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Counties Covered', value: '47' },
      { label: 'Generator Warranty', value: '2 years' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. FLOWER FARMS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'flower-farms',
    name: 'Flower Farms',
    shortName: 'Flower Farms',
    icon: '🌹',
    heroTitle: 'Your Roses Can\'t Wait for Kenya Power',
    heroSubtitle: 'Specialized power solutions for cold storage, irrigation, and pack houses. Keep your flowers fresh from Naivasha to Amsterdam.',
    description: 'Tailored power systems for flower farms, greenhouses, and horticultural operations. We understand the unique challenges of cut flower production - tight cold chain requirements and 24/7 operations.',
    // Site truth audit 2026-12-06: "Ksh 150 billion" and "world's 3rd largest" were wrong. Sources disagree on earnings
    // (AFA: Sh72.1 bn in 2024; Business Daily: under Sh100 bn), so no figure is given. Ranking: 4th after the
    // Netherlands, Colombia and Ecuador (KenTrade/ministry trade alert); AFA: flowers = 53% of horticulture export value 2024.
    marketSize: 'Kenya\'s largest horticultural export (about half of horticulture export value, AFA 2024)',
    marketDescription: 'Kenya is among the world\'s four largest cut-flower exporters. The industry centres on Naivasha, Nakuru, Thika and the Mt. Kenya region. Every farm depends on reliable power for irrigation, cold storage and processing.',
    painPoints: [
      {
        title: 'Cold Room Failures',
        description: 'Cut flowers are held cold (typically 1-4°C) from harvest to the airport. Hours without cooling shorten vase life and can lose a day\'s harvest.',
        cost: 'Up to a day\'s harvest',
        icon: '❄️'
      },
      {
        title: 'Irrigation Pump Stoppages',
        description: 'Greenhouses need precise irrigation schedules. Pumps stopping mid-cycle means water stress, reduced flower quality, and smaller head sizes that buyers reject.',
        cost: 'Lower grades, lower prices',
        icon: '💧'
      },
      {
        title: 'Pack House Processing Delays',
        description: 'Flowers must be processed and loaded into cold trucks within hours of harvest. Power cuts mean missed cargo flights and rejected shipments in Amsterdam.',
        cost: 'Missed flight + stems lost',
        icon: '📦'
      },
      {
        title: 'Fertigation System Disruptions',
        description: 'Automated fertilizer dosing requires stable power. Incorrect dosing damages crops and wastes expensive fertilizers. Some chemicals can\'t be stopped mid-application.',
        cost: 'Crop damage + chemical waste',
        icon: '🧪'
      },
      {
        title: 'Borehole Pump Damage',
        description: 'Water is life for flower farms. Submersible borehole pumps are damaged by dry running, phase loss and voltage swings during outages and restoration.',
        cost: 'Pump and motor replacement + lost pumping',
        icon: '🔧'
      }
    ],
    solutions: [
      {
        title: 'Farm-Wide Power System',
        description: 'Backup power for farm operations - greenhouses, pack house, cold rooms and staff facilities. An automatic transfer switch starts the generator and transfers load within seconds; cold rooms ride through that gap.',
        features: [
          'Generator sized for full farm load',
          'Priority circuits for cold rooms',
          'Automatic changeover system',
          'Borehole protection system',
          'Remote monitoring via SMS',
          'Farm-tough weatherproof installation'
        ],
        price: 'VOLTKA 200 kVA from KES 2,800,000 (open frame, ex-warehouse, excl. VAT)'
      },
      {
        title: 'Cold Room Backup Package',
        description: 'Dedicated generator and controls for cold storage. If main power fails, cold rooms keep running. Temperature monitoring alerts you before it\'s too late.',
        features: [
          'Standalone cold room generator',
          'Temperature monitoring system',
          'SMS alerts for anomalies',
          'Quick-connect for portability',
          'Sized for your cooling load',
          'Fuel optimization for 24/7 running'
        ],
        price: 'Request current price'
      },
      {
        title: 'Solar-Hybrid Irrigation System',
        // Site truth audit 2026-12-06: "60-80% diesel reduction", "from Ksh 1,800,000" and "25-year panel warranty" had no source.
        description: 'Solar-powered pumping during the day cuts the diesel or grid energy used for irrigation. The saving depends on pumping hours, head and flow, so we calculate it for your borehole before quoting.',
        features: [
          'Solar-powered borehole pumps',
          'Grid-tie reduces KPLC bills',
          'Battery storage for cloudy days',
          'Generator backup for extended outages',
          'Smart irrigation integration',
          'Panel and inverter warranties as stated by the manufacturer'
        ],
        price: 'On written quotation after a borehole and site survey'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'How do you handle remote farm locations?',
        answer: 'We work in all 47 counties with 24/7 emergency support. For remote farms we offer: (1) response times written into the service contract, (2) critical spares kept on site, (3) caretaker training for basic checks, (4) remote monitoring via GSM modems so faults are seen before we travel.'
      },
      {
        question: 'What about the rainy season and generator maintenance?',
        answer: 'We schedule major maintenance during low-demand periods and always ensure your generator is fully serviced before peak season (Valentine\'s, Mother\'s Day). Our maintenance contracts include weather-resistant covers, battery conditioning, and fuel treatment to handle Kenya\'s varied conditions.'
      },
      {
        question: 'Can solar really work for irrigation?',
        answer: 'Absolutely. Much of Kenya, Naivasha included, receives about 5-6 peak sun hours a day, which suits daytime pumping. As a guide, a 15 HP (11 kW) pump needs roughly 15-17 kWp of panels to run through the middle of the day. For night irrigation we add batteries, grid or generator. Payback is calculated from your current pumping energy cost.'
      },
      {
        question: 'How do you protect our expensive borehole pumps?',
        answer: 'Borehole pumps fail from: (1) Dry running - we install low-water cutoffs, (2) Power surges - we include surge protectors, (3) Voltage fluctuations - we use voltage stabilizers, (4) Phase failures - we install phase monitors. We quote the protection package with the pump, and it costs far less than a replacement pump and motor.'
      },
      {
        question: 'Do you understand flower industry certifications?',
        answer: 'Yes. Many farms need MPS, GlobalGAP, GRASP, or Fairtrade certification. Auditors may ask how cold chain and irrigation are protected during power cuts. We provide maintenance records, load-test reports and system documentation for your audit file.'
      }
    ],
    keywords: [
      'flower farm generator',
      'Naivasha generator company',
      'cold room backup power',
      'horticulture power solutions',
      'irrigation pump generator',
      'pack house power backup',
      'greenhouse power Kenya',
      'flower farm solar system',
      'Nakuru generator company',
      'borehole pump power protection'
    ],
    relatedIndustries: ['manufacturing-industries', 'real-estate-construction'],
    ctaText: 'Request a Farm Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a flower farm and need power solutions for cold storage and irrigation. Please contact me.',
    stats: [
      // Site truth audit 2026-12-06: Farms 50+, 15+ MW, "Naivasha Presence" and 99.9% cold-chain uptime had no source.
      { label: 'Projects Completed', value: '500+' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Counties Covered', value: '47' },
      { label: 'Emergency Support', value: '24/7' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. REAL ESTATE & CONSTRUCTION
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'real-estate-construction',
    name: 'Real Estate & Construction',
    shortName: 'Real Estate',
    icon: '🏗️',
    heroTitle: 'Power Solutions from Foundation to Penthouse',
    heroSubtitle: 'Site generators for construction. Permanent backup systems for completed buildings. Common area power that residents love.',
    description: 'End-to-end power solutions for real estate developers, property managers, and construction companies. From site power during construction to permanent backup for residential and commercial buildings.',
    // Site truth audit 2026-12-06: "Ksh 800+ billion" had no source; rent-to-own 50%, 60-65 dB "super-silent",
    // Buildings 400+, Units 15,000+ and Rental Fleet 50+ had no source either.
    marketSize: 'Developers, property managers and contractors',
    marketDescription: 'From Upperhill office towers to Kileleshwa apartments, tenants expect lifts, water and security to keep working through a power cut. Backup power is part of what makes a unit lettable.',
    painPoints: [
      {
        title: 'Construction Site Delays',
        description: 'Cranes, welding machines, and concrete mixers need power. Waiting for Kenya Power connections delays projects by weeks. Generators let you start building immediately.',
        cost: 'Programme delay + idle crews and plant',
        icon: '🚧'
      },
      {
        title: 'Elevator Failures in Apartments',
        description: 'Residents trapped in elevators during blackouts. Elderly and disabled unable to reach upper floors. Complaints to management company pile up.',
        cost: 'Liability + resident complaints',
        icon: '🛗'
      },
      {
        title: 'Security System Blackouts',
        description: 'Gates don\'t open, intercom fails, CCTV goes dark. Criminals know when compounds are vulnerable. One security incident destroys property value.',
        cost: 'Security incidents + devaluation',
        icon: '🔐'
      },
      {
        title: 'Water Pump Failures',
        description: 'Upper floors without water during outages. Residents can\'t flush toilets, shower, or cook. Fire suppression systems fail. Major liability.',
        cost: 'Fire safety violations + unhappy tenants',
        icon: '🚰'
      },
      {
        title: 'Common Area Darkness',
        description: 'Parking basements, corridors, and lobbies go dark. Accidents happen, cars get vandalized, property looks unmaintained. Rentals suffer.',
        cost: 'Higher vacancy rates + accidents',
        icon: '💡'
      }
    ],
    solutions: [
      {
        title: 'Construction Site Generator Rental',
        description: 'Skip the months-long wait for Kenya Power. Rent reliable generators for your construction site. Daily, weekly, or monthly options.',
        features: [
          'Available from 20kVA to 500kVA',
          'Delivery and installation included',
          'Fuel supply arrangements available',
          'Maintenance included in rental',
          'Upgrade or downgrade as needed',
          'Permanent set quoted separately for the finished building'
        ],
        price: 'Request current price'
      },
      {
        title: 'Residential Building Package',
        description: 'Complete backup power for apartments and gated communities. Covers elevators, water pumps, security, and common area lighting.',
        features: [
          'Automatic changeover system',
          'Silent operation for residential',
          'Sized for your building load',
          'Elevator priority circuit',
          'Water pump protection',
          'Professional installation'
        ],
        price: 'Request current price'
      },
      {
        title: 'Commercial Building Solution',
        description: 'Enterprise-grade backup for office buildings and malls. Multi-tenant power management, individual metering, and premium reliability.',
        features: [
          'Central generator system',
          'Individual tenant metering option',
          'Priority circuits by tenant class',
          'Building management integration',
          'Load shedding capability',
          'Service contract included'
        ],
        price: 'VOLTKA 100 kVA from KES 2,100,000 (open frame, ex-warehouse, excl. VAT)'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'Can we rent during construction and buy the permanent set later?',
        answer: 'Yes. Site power during construction is usually rented; the permanent standby set is sized later from the finished building\'s load schedule. Ask us to quote both together so the changeover panel and cable routes are planned once.'
      },
      {
        question: 'How do you size a generator for an apartment building?',
        answer: 'We calculate based on: elevator motor sizes, water pump requirements, common area lighting, and any tenant backup loads. Lift and pump motor starting usually sets the size, not the running load, so we check the largest starting step against the generator\'s voltage dip. We do the full load calculation during our site survey.'
      },
      {
        question: 'What about noise in residential areas?',
        answer: 'We use silent (canopied) sets, typically about 65-75 dB(A) at 7 m depending on size; check the data sheet of the set quoted. Noise falls about 6 dB each time the distance doubles, so siting matters: away from bedrooms, with barriers or an acoustic enclosure where needed. The Environmental Management and Coordination (Noise and Excessive Vibration Pollution) (Control) Regulations, 2009 set the limits at the receiving property; we design to them and can measure on site after commissioning.'
      },
      {
        question: 'Can tenants be charged for generator usage?',
        answer: 'Yes. For commercial buildings, we can install individual kWh meters per tenant. Generator running costs are billed based on actual consumption. For apartments, we typically include generator costs in service charge with a small reserve for fuel.'
      },
      {
        question: 'How do you handle multiple buildings in a compound?',
        answer: 'We can design: (1) Central generator feeding all buildings via distribution, or (2) Individual generators per building for redundancy. Choice depends on layout, budget, and reliability requirements. Central systems are cheaper; distributed systems are more reliable.'
      }
    ],
    keywords: [
      'construction site generator',
      'apartment building backup power',
      'commercial building generator',
      'real estate power solutions',
      'building generator Kenya',
      'elevator backup power',
      'property management generator',
      'gated community power backup',
      'construction generator rental',
      'residential generator Nairobi'
    ],
    relatedIndustries: ['hotels-hospitality', 'government-ngos'],
    ctaText: 'Request a Property Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m a developer/property manager and need power solutions for my building(s). Please contact me.',
    stats: [
      { label: 'Projects Completed', value: '500+' },
      { label: 'Uptime on Systems We Maintain', value: '99.5%' },
      { label: 'Generator Warranty', value: '2 years' },
      { label: 'Response Time', value: '<4 h Nairobi metro' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. CHURCHES & RELIGIOUS ORGANIZATIONS
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'churches-religious',
    name: 'Churches & Religious Organizations',
    shortName: 'Churches',
    icon: '⛪',
    heroTitle: 'Worship Without Interruption',
    heroSubtitle: 'Affordable backup power for churches, mosques, and temples. Keep services running and sound systems clear.',
    // Site truth audit 2026-12-06: "50,000+ registered religious organizations", payment plans (6-12 months, no interest),
    // "first year maintenance", "no flicker" changeover, "quieter than conversation" and Churches 200+ had no source or were wrong.
    description: 'Budget-friendly power solutions for religious organizations: new VOLTKA sets, quality used units and maintenance contracts sized to what your congregation actually runs.',
    marketSize: 'Churches, mosques and temples in all 47 counties',
    marketDescription: 'Kenya has thousands of churches, mosques and temples, from large auditoriums to small community congregations. Sound, lights and livestreams all stop when the power does.',
    painPoints: [
      {
        title: 'Service Interruptions',
        description: 'Mid-sermon power cuts are embarrassing and disruptive. Congregants lose focus, the spiritual moment is broken, and visitors leave with a poor impression.',
        cost: 'Lost members + poor testimony',
        icon: '🙏'
      },
      {
        title: 'Sound System Failures',
        description: 'Microphones cut out, speakers go silent, worship teams can\'t lead. Large auditoriums become unusable without PA systems. Musicians can\'t perform.',
        cost: 'Worship disruption + equipment damage',
        icon: '🎤'
      },
      {
        title: 'Projection & Media Blackouts',
        description: 'Song lyrics disappear, video announcements stop, livestreams cut off. Modern worship relies heavily on technology that needs stable power.',
        cost: 'Poor experience + lost online viewers',
        icon: '📽️'
      },
      {
        title: 'Event & Function Disruptions',
        description: 'Weddings, funerals, conferences - all ruined by power cuts. Couples remember their wedding blackout forever. Grieving families don\'t forget failed funerals.',
        cost: 'Reputation damage + lost bookings',
        icon: '💒'
      },
      {
        title: 'Security Concerns',
        description: 'Church compounds go dark, gates won\'t open, cameras stop recording. Churches face security threats and need reliable access control.',
        cost: 'Security incidents',
        icon: '🔒'
      }
    ],
    solutions: [
      {
        title: 'Church Starter Package',
        description: 'Affordable backup for small to medium churches. Covers sound system, lighting, and essential equipment. Silent operation won\'t disturb worship.',
        features: [
          'Automatic changeover included',
          'Silent canopy',
          'Sized for your sound system',
          'Free first service',
          'Training for church caretaker',
          '2-year warranty'
        ],
        price: 'Request current price'
      },
      {
        title: 'Mega-Church Solution',
        description: 'Backup for large auditoriums: PA, stage lighting, HVAC and media equipment. The generator takes over within seconds; a UPS carries the sound desk, projectors and stream encoder through that gap.',
        features: [
          'Sized for full auditorium load',
          'UPS for sound and media, so the gap is not heard',
          'Multiple circuit priorities',
          'Load shedding capability',
          'Remote monitoring option',
          'Dedicated account manager'
        ],
        price: 'Request current price'
      },
      {
        title: 'Quality Refurbished Units',
        description: 'Budget-friendly option using professionally refurbished used generators, load-tested before delivery and covered by the same 2-year warranty as new sets.',
        features: [
          'Professionally refurbished',
          'Load-tested before delivery',
          '2-year warranty',
          'New automatic changeover',
          'Installation quoted separately',
          'Unit-by-unit stock list on request'
        ],
        price: 'Request current price'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'How can a church keep the cost down?',
        answer: 'Size for what must run during a service (sound, lights, projection) and keep air conditioning off the generator unless the budget allows. A quality used set with our 2-year warranty costs less than a new one. Payment terms are agreed on the written quotation.'
      },
      {
        question: 'Are refurbished generators reliable?',
        answer: 'Our used units are: (1) established brands such as Perkins, Caterpillar and Volvo Penta, named unit by unit on the stock list, (2) serviced with new filters, oil and coolant, (3) load-tested at our workshop, (4) backed by a 2-year warranty. Ask for the hours and test record of the unit you are offered.'
      },
      {
        question: 'What size generator does a church need?',
        answer: 'Add up what runs at the same time. As a rough guide, a church with a PA system, projector and LED lighting often lands around 10-15 kVA; large auditoriums with stage lighting and air conditioning can need 50-100 kVA or more. We confirm the size from a site survey.'
      },
      {
        question: 'How quiet are your generators?',
        answer: 'Silent canopied sets are typically about 65-75 dB(A) at 7 m depending on size, which is louder than normal conversation (about 60 dB at 1 m). Noise falls about 6 dB each time the distance doubles, and walls cut it further, so a set sited well away from the sanctuary is rarely noticed. Check the data sheet of the set quoted.'
      },
      {
        question: 'Can the generator power air conditioning too?',
        answer: 'Yes, but AC units significantly increase generator size requirements. A church that needs 15kVA for sound/lights might need 40kVA to include AC. We can design systems that prioritize critical loads (sound, lights) and add AC if capacity allows.'
      }
    ],
    keywords: [
      'church generator Kenya',
      'mosque power backup',
      'religious organization generator',
      'church sound system power',
      'worship center backup power',
      'affordable generator church',
      'mega church generator',
      'temple power solutions',
      'church electrical services',
      'religious venue power backup'
    ],
    relatedIndustries: ['schools-universities', 'hotels-hospitality'],
    ctaText: 'Request a Church Power Survey',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a church/religious organization and need affordable backup power. Please contact me.',
    stats: [
      { label: 'Projects Completed', value: '500+' },
      { label: 'Free Service', value: 'First service' },
      { label: 'Used Units', value: 'Stock list on request' },
      { label: 'Warranty', value: '2 Years' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. GOVERNMENT & NGOs
  // ═══════════════════════════════════════════════════════════════════════════
  {
    slug: 'government-ngos',
    name: 'Government & NGOs',
    shortName: 'Government',
    icon: '🏛️',
    heroTitle: 'Reliable Power for Essential Services',
    heroSubtitle: 'Powering government offices, county facilities, and NGO field operations across Kenya\'s 47 counties.',
    description: 'Comprehensive power solutions for national government offices, county governments, parastatals, embassies, and international NGOs. We understand procurement processes, compliance requirements, and the need for documented everything.',
    // Site truth audit 2026-12-06: "12,000+ NGOs", "fully registered under AGPO", NSSF/NHIF (NHIF replaced by SHA in 2024),
    // audits "passed" by the Auditor General/USAID/EU, the donor list, named remote counties, Offices 500+ and NGOs 50+
    // had no source. AGPO is reserved for youth-, women- and PWD-owned firms; we make no AGPO claim.
    marketSize: 'National government, 47 county governments, parastatals and NGOs',
    marketDescription: 'From Harambee House to remote county offices, government services stop when the power does. NGOs often work where grid power is weak or absent.',
    painPoints: [
      {
        title: 'Office Operations Disruptions',
        description: 'Government services stop when power fails. Citizens queue for hours, then leave without service. Huduma centers, lands offices, and revenue collection all need power.',
        cost: 'Lost revenue + citizen complaints',
        icon: '📋'
      },
      {
        title: 'Server Room Vulnerabilities',
        description: 'IFMIS, e-citizen, and county databases require constant power. Outages corrupt data, delay salaries, and disrupt essential services.',
        cost: 'Data loss + service disruption',
        icon: '🖥️'
      },
      {
        title: 'Field Office Challenges',
        description: 'Remote county offices and NGO field stations have unreliable or no grid power. Staff can\'t work, communications fail, and operations stop.',
        cost: 'Reduced effectiveness',
        icon: '🏕️'
      },
      {
        title: 'Procurement Compliance',
        description: 'Public procurement needs a valid tax compliance certificate and complete tender documents. Missing paperwork delays awards and payments.',
        cost: 'Procurement delays + audit issues',
        icon: '📝'
      },
      {
        title: 'Security System Failures',
        description: 'Government facilities face security threats. When power fails, access control, CCTV, and alarm systems go offline. Sensitive areas become vulnerable.',
        cost: 'Security breaches',
        icon: '🔐'
      }
    ],
    solutions: [
      {
        title: 'Government Office Package',
        description: 'Backup power for government offices, with the documentation public procurement and audit need.',
        features: [
          'Tender documents supplied on request',
          'KRA tax compliance certificate',
          'Full documentation package',
          'National coverage - all 47 counties',
          'Warranty and maintenance included',
          'Audit-ready records'
        ],
        price: 'Request current price'
      },
      {
        title: 'County Government Solution',
        description: 'Comprehensive power systems for county headquarters, sub-county offices, and county hospitals. Designed for devolved government needs.',
        features: [
          'Multi-site deployment capability',
          'County-wide maintenance contract',
          'Emergency response in all 47 counties',
          'Training for county technicians',
          'Standardized equipment across sites',
          'Quarterly performance reports'
        ],
        price: 'On written quotation'
      },
      {
        title: 'NGO Field Operations Kit',
        description: 'Portable and permanent solutions for NGO field operations. From refugee camp offices to remote health posts. Designed for challenging environments.',
        features: [
          'Solar-generator hybrid options',
          'Portable/mobile units available',
          'Container-ready for deployment',
          'Off-grid capability',
          'Remote monitoring',
          'Deployment date agreed in writing'
        ],
        price: 'Request current price'
      }
    ],
    // Real testimonials will be added as customers provide feedback
    testimonials: [],
    faqs: [
      {
        question: 'What documents can you provide for a tender?',
        answer: 'We supply the company documents a tender asks for, such as the certificate of incorporation, CR12, KRA PIN and tax compliance certificate, with the bid. Tell us the tender number and we will check the requirements before you shortlist us.'
      },
      {
        question: 'Can you handle multi-county deployments?',
        answer: 'Yes. We work in all 47 counties. A multi-site job gets one specification, one commissioning checklist, a programme schedule and regular progress reports for county officials.'
      },
      {
        question: 'What documentation do you provide for audits?',
        answer: 'We provide delivery notes, installation and commissioning reports, acceptance certificates, warranty documents, maintenance records and payment receipts, filed per site so an auditor can trace each item.'
      },
      {
        question: 'Do you work with international donor-funded projects?',
        answer: 'Yes. Donor-funded projects usually follow the donor\'s own procurement rules (origin, quotations, documentation). Send us the procurement notice and we will quote to its requirements.'
      },
      {
        question: 'Can you support remote field locations?',
        answer: 'Yes. We work in all 47 counties. For remote sites we offer solar-hybrid systems, extended fuel tanks, remote monitoring and scheduled maintenance visits, with 24/7 emergency support.'
      }
    ],
    keywords: [
      'government generator Kenya',
      'county government power solutions',
      'NGO field generator',
      'government tender generator supplier',
      'public sector power backup',
      'parastatal generator',
      'embassy power solutions',
      'UN agency generator Kenya',
      'government office UPS',
      'county headquarters generator'
    ],
    relatedIndustries: ['hospitals-healthcare', 'banks-financial'],
    ctaText: 'Request Formal Quotation',
    whatsappMessage: 'Hi EmersonEIMS, I\'m from a government/county/NGO office and need power solutions. Please contact me for a formal quotation.',
    stats: [
      { label: 'Counties Covered', value: '47' },
      { label: 'Projects Completed', value: '500+' },
      { label: 'Emergency Support', value: '24/7' }
    ]
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get all industries for sitemap and navigation
 */
export function getAllIndustries(): Industry[] {
  return INDUSTRIES;
}

/**
 * Get industry by slug
 */
export function getIndustryBySlug(slug: string): Industry | undefined {
  return INDUSTRIES.find(ind => ind.slug === slug);
}

/**
 * Get related industries for an industry
 */
export function getRelatedIndustries(slug: string): Industry[] {
  const industry = getIndustryBySlug(slug);
  if (!industry) return [];

  return industry.relatedIndustries
    .map(relSlug => getIndustryBySlug(relSlug))
    .filter((ind): ind is Industry => ind !== undefined);
}

/**
 * Generate SEO metadata for industry page
 */
export function generateIndustrySEO(slug: string) {
  const industry = getIndustryBySlug(slug);
  if (!industry) return null;

  return {
    title: `${industry.name} Generator & Power Solutions Kenya`,
    // Site truth audit 2026-12-06: was "Serving ${marketSize}", which presented a market count as our client list.
    description: `${industry.heroSubtitle} ${industry.description.slice(0, 120)}... Call +254768860665.`,
    keywords: industry.keywords,
    openGraph: {
      title: `${industry.name} Power Solutions`,
      description: industry.heroSubtitle,
      type: 'website' as const,
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: `${industry.name} Generator Solutions`,
      description: industry.heroSubtitle,
    }
  };
}

// Statistics for homepage/marketing
// Site truth audit 2026-12-06: '16,245+ hotels' had no source, '9,458+ hospitals' was wrong (Kenya has over 15,000
// health facilities), '50,000+ churches' had no source. Each market figure now carries its source in the label.
export const INDUSTRY_STATS = {
  totalIndustries: INDUSTRIES.length,
  marketStats: [
    { value: '93,988', label: 'Schools in Kenya (KNBS, 2023)' },
    { value: '15,000+', label: 'Health facilities (Ministry of Health registry)' },
    { value: '39', label: 'Commercial banks (CBK, 2024)' },
  ],
  totalCountiesCovered: 47,
};
