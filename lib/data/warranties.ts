/**
 * 🛡️ WARRANTY DATABASE
 *
 * Centralized warranty information for all EmersonEIMS products and services
 * Ensures consistent, clear warranty communication across the entire website
 */

export interface Warranty {
  duration: string;
  coverage: string[];
  type: 'product' | 'service' | 'parts';
  highlight?: boolean;
  details?: string;
  claimProcess?: string[];
}

/**
 * GENERATOR WARRANTIES
 */
export const GENERATOR_WARRANTIES: {
  new: Warranty[];
  used: Warranty[];
  rental: Warranty;
} = {
  new: [
    {
      duration: "2 Years",
      coverage: [
        "Engine components and factory defects",
        "Alternator and starter motor coverage",
        "Control panel and electrical wiring",
        "Free first service after commissioning",
        "24/7 emergency breakdown support"
      ],
      type: "product",
      highlight: true,
      details: "2-year warranty on every new generator we sell",
      claimProcess: [
        "Call 0768 860 665 or 0782 914 717",
        "Provide serial number and issue description",
        "Technician dispatch scheduled on confirmation, from our Embakasi workshop",
        "Parts covered under warranty at no cost"
      ]
    },
    {
      /*
       * OWNER-CONFIRMED 2026-09-02: ONE YEAR, not six months.
       *
       * This read "6 Months" while the warranty entry directly above lists
       * "Free service for the first 1 year" in its own coverage. One file,
       * two periods — and the site published BOTH: "1 Year Free Service" on
       * the Cummins pages, "6-Month Service" on /generators. A buyer
       * comparing two pages was told two different things about the same
       * purchase. Nothing distinguished the two entries; they described the
       * same complimentary servicing on the same new sets.
       *
       * SUPERSEDED 2026-12-05 (owner): "the free maintenance is for the first
       * service only". The free servicing is the FIRST SERVICE, not a year.
       */
      duration: "First service",
      coverage: [
        "The first scheduled service after commissioning",
        "Oil and filter change",
        "Inspection",
        "Service interval set out in your written quotation"
      ],
      type: "service",
      details: "Free first service on new generator sets"
    }
  ],
  used: [
    {
      duration: "2 Years",
      coverage: [
        "What is covered is stated for each unit on its own quotation and invoice",
        "Ask for the unit's engine hours, service record and load-test report before you buy"
      ],
      type: "product",
      details: "Every used generator we sell comes with a 2-year warranty; the cover depends on that unit's condition"
    }
  ],
  rental: {
    duration: "Rental Period",
    coverage: [
      "All breakdowns covered at no cost",
      "Free replacement if unit fails",
      "24/7 technical support",
      "Preventive maintenance included"
    ],
    type: "service",
    details: "Complete coverage for the entire rental duration"
  }
};

/**
 * SOLAR SYSTEM WARRANTIES
 */
export const SOLAR_WARRANTIES: Warranty[] = [
  {
    duration: "25 Years",
    coverage: [
      "Solar panel performance guarantee",
      "80% efficiency after 25 years",
      "Minimum 90% efficiency after 10 years",
      "Manufacturer defects coverage"
    ],
    type: "product",
    highlight: true,
    details: "Industry-leading 25-year performance warranty on all solar panels"
  },
  {
    duration: "10 Years",
    coverage: [
      "Inverter replacement if defective",
      "System monitoring equipment",
      "MPPT charge controller coverage",
      "Junction boxes and connectors"
    ],
    type: "product",
    details: "Comprehensive coverage for all solar system electronics"
  },
  {
    duration: "5 Years",
    coverage: [
      "Battery capacity guarantee (lithium-ion)",
      "Installation workmanship",
      "Mounting structure integrity",
      "Cable and wiring coverage"
    ],
    type: "service",
    details: "Installation and battery warranty for peace of mind"
  }
];

/**
 * MOTOR REWINDING WARRANTY
 */
export const MOTOR_REWINDING_WARRANTY: Warranty = {
  duration: "12 Months",
  coverage: [
    "Rewinding workmanship guarantee",
    "Insulation breakdown protection",
    "Performance guarantee (efficiency & torque)",
    "Free re-rewinding if defective within warranty period"
  ],
  type: "service",
  details: "Comprehensive warranty on all motor rewinding services"
};

/**
 * SWITCHGEAR & CONTROLS WARRANTY
 */
export const SWITCHGEAR_WARRANTY: Warranty = {
  duration: "2 Years",
  coverage: [
    "Circuit breakers and contactors",
    "Relays and timers",
    "Distribution boards",
    "Installation workmanship"
  ],
  type: "product",
  details: "Full coverage on all switchgear installations"
};

/**
 * UPS SYSTEMS WARRANTY
 */
export const UPS_WARRANTY: Warranty[] = [
  {
    duration: "2 Years",
    coverage: [
      "UPS unit electronics and inverter",
      "Charging system",
      "Transfer switch",
      "Display and monitoring systems"
    ],
    type: "product",
    highlight: true
  },
  {
    duration: "1 Year",
    coverage: [
      "Battery replacement (if defective)",
      "Capacity guarantee",
      "Installation workmanship"
    ],
    type: "parts"
  }
];

/**
 * HVAC SYSTEMS WARRANTY
 */
export const HVAC_WARRANTY: Warranty = {
  duration: "18 Months",
  coverage: [
    "Compressor and refrigerant system",
    "Electrical components",
    "Installation workmanship",
    "First 3 services included"
  ],
  type: "product",
  details: "Comprehensive coverage for all HVAC installations"
};

/**
 * WATER TREATMENT WARRANTY
 */
export const WATER_TREATMENT_WARRANTY: Warranty = {
  duration: "1 Year",
  coverage: [
    "Pump and motor components",
    "Control systems",
    "Filtration equipment",
    "Installation workmanship"
  ],
  type: "product",
  details: "Full warranty on water treatment and borehole systems"
};

/**
 * FABRICATION WARRANTY
 */
export const FABRICATION_WARRANTY: Warranty = {
  duration: "2 Years",
  coverage: [
    "Structural integrity guarantee",
    "Welding workmanship",
    "Material defects",
    "Corrosion protection (for treated steel)"
  ],
  type: "service",
  details: "Quality guarantee on all steel fabrication work"
};

/**
 * SPARE PARTS WARRANTY
 */
export const SPARE_PARTS_WARRANTY: Warranty = {
  duration: "12 Months",
  coverage: [
    "Genuine OEM parts authenticity guarantee",
    "Manufacturing defects",
    "Performance guarantee",
    "Free replacement if defective"
  ],
  type: "parts",
  details: "All genuine spare parts come with manufacturer's warranty"
};

/**
 * HELPER FUNCTIONS
 */

export function getGeneratorWarranty(type: 'new' | 'used' | 'rental'): Warranty | Warranty[] {
  return GENERATOR_WARRANTIES[type];
}

export function getSolarWarranties(): Warranty[] {
  return SOLAR_WARRANTIES;
}

export function getServiceWarranty(service: string): Warranty | null {
  const warranties: Record<string, Warranty> = {
    'motor-rewinding': MOTOR_REWINDING_WARRANTY,
    'switchgear': SWITCHGEAR_WARRANTY,
    'hvac': HVAC_WARRANTY,
    'water-treatment': WATER_TREATMENT_WARRANTY,
    'fabrication': FABRICATION_WARRANTY,
    'spare-parts': SPARE_PARTS_WARRANTY
  };

  return warranties[service] || null;
}

/**
 * WARRANTY TERMS & CONDITIONS (SUMMARY)
 */
export const WARRANTY_TERMS = {
  general: [
    "Warranty valid from date of installation or purchase",
    "Requires proper installation by EmersonEIMS certified technicians",
    "Regular maintenance as per schedule required to maintain warranty",
    "Excludes damage from improper use, accidents, or natural disasters",
    "Parts and labor covered during warranty period"
  ],
  claims: [
    "Contact EmersonEIMS within 48 hours of issue discovery",
    "Provide serial number, purchase/installation date, and issue description",
    "Do not attempt repairs without authorization (voids warranty)",
    "EmersonEIMS reserves right to repair or replace defective items"
  ],
  support: {
    phone1: "0768 860 665",
    phone2: "0782 914 717",
    email: "info@emersoneims.com",
    hours: "24/7 Emergency Support Available"
  }
};
