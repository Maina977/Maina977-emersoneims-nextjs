/**
 * REPAIR SERVICE SECTIONS FOR THE INVERTER AND UPS HUBS — added 2026-12-06.
 *
 * Search Console (last 3 months) shows the site already appearing, far down,
 * for "emergency ups repair", "repair my ups system", "ups inverter repair",
 * "ups repair" and "latronics inverter repair", and /repair-centre/ups earning
 * impressions at position 69 with no clicks. The two hubs were diagnosis
 * indexes: ~300-360 words that explained the guides but never said plainly that
 * we do the repair, how it works, or how to book it. This map adds that, for
 * these two hubs only; every other hub renders exactly as before.
 *
 * CLAIM RULES APPLIED TO EVERY LINE BELOW
 *   - No brand authorisation of any kind: we work on most makes and assess any.
 *   - No prices and no turnaround figure. The owner confirmed (2026-12-06) that
 *     the repair cost and a standard turnaround are agreed with the customer
 *     before work starts; no number of days was given, so none is stated.
 *   - Warranty: 6 months on repairs (owner-confirmed 2026-11-06).
 *   - What we repair matches what the published guides in each hub cover.
 */

export interface HubService {
  /** Absolute <title>, already including the brand. */
  title: string;
  metaDescription: string;
  /** Schema.org Service name and types. */
  serviceName: string;
  serviceTypes: string[];
  heading: string;
  lead: string;
  weRepair: string[];
  steps: ReadonlyArray<readonly [string, string]>;
  tellUs: string[];
  limits: string;
  safety: string;
  warranty: string;
  whatsappMessage: string;
}

const STEPS_COMMON = (unit: string): ReadonlyArray<readonly [string, string]> => [
  ['You call or WhatsApp us', `Tell us what the ${unit} is doing and what it is connected to. Many faults can be narrowed down on that first call, and some turn out to be a setting, a tripped breaker or a battery problem rather than a failed unit.`],
  ['Diagnosis', `An engineer tests the ${unit} on site, or it comes to us in Nairobi for bench testing. We check the input, the batteries, the output stage and the control electronics separately, so the fault is found rather than guessed.`],
  ['We explain the fault and the options', 'You are told what has failed, what the repair involves and what the alternatives are, including replacement where that makes more sense. We confirm the repair cost and turnaround time with you before any work starts, and nothing is repaired until you decide.'],
  ['Repair', 'Failed parts are replaced and the cause is dealt with as well: a cooling fan, a loose battery link or an undersized cable that would only kill the new part too.'],
  ['Load test', `The ${unit} is run on load, through a mains failure and back where it applies, and its output, charging and alarms are checked before it is handed back.`],
  ['Return and reinstallation', 'The unit is returned and reconnected, and you are shown what was found and what was done.'],
];

const TELL_US_COMMON = [
  'Make and model (from the rating plate on the side or back)',
  'Rating in kVA or kW, and whether it is single phase or three phase',
  'Battery bank voltage (12, 24, 48 V or higher) and the battery type and age',
  'What it is doing: no output, beeping, switching off under load, not charging, running on battery with mains present',
  'Any error code or alarm on the display, exactly as shown',
  'What it supplies, and whether a generator or solar array is connected to it',
];

export const HUB_SERVICE: Record<string, HubService> = {
  inverters: {
    title: 'Inverter Repair in Nairobi & Kenya | EmersonEIMS',
    metaDescription:
      'Inverter repair in Nairobi and across Kenya: off-grid, hybrid and grid-tie inverters, single and three phase, on site or in our workshop. 6-month repair warranty. Call +254 768 860 665.',
    serviceName: 'Inverter repair',
    serviceTypes: ['Inverter repair', 'Hybrid inverter repair', 'Solar inverter repair', 'Off-grid inverter repair'],
    heading: 'Inverter repair: we fix it for you',
    lead:
      'The guides below are written so a technician can find an inverter fault. If you would rather we found and fixed it, that is our repair service. Our engineers repair the inverters used in homes, businesses, farms and institutions, in Nairobi and across Kenya. We work on most makes and will assess any make you bring us.',
    weRepair: [
      'Off-grid inverters and inverter-chargers running from a battery bank',
      'Hybrid inverters that combine solar, batteries, mains and a generator',
      'Grid-tie solar inverters, including DC bus and insulation faults',
      'Single-phase and three-phase units',
      'Output stages: failed IGBTs and MOSFETs, gate drivers and the faults that destroyed them',
      'Battery chargers and charging faults, and battery banks: testing, balancing and replacement',
      'Control boards, display and communication faults, and overheating and fan faults',
    ],
    steps: STEPS_COMMON('inverter'),
    tellUs: TELL_US_COMMON,
    limits:
      'Some inverters cannot be repaired economically. A control board can be damaged beyond repair, and for some models the parts are simply not available in Kenya or anywhere. When that is the case we say so before you pay for a repair, and we give you the replacement option instead, sized to your load and batteries.',
    safety:
      'Please do not open an inverter yourself. The DC bus capacitors inside can hold a dangerous charge for some time after the unit is switched off and the batteries are disconnected, and a battery bank can deliver very high currents into a short circuit. Switch the unit off, isolate it if you can do so safely, and call us.',
    warranty:
      'Our repairs carry a 6-month warranty on the work we do.',
    whatsappMessage: 'Hello, I need an inverter repaired.',
  },

  ups: {
    title: 'UPS Repair in Nairobi & Kenya | EmersonEIMS',
    metaDescription:
      'UPS repair in Nairobi and across Kenya: line-interactive and online double-conversion UPS, single and three phase, batteries, bypass and inverter faults. 6-month repair warranty. Call +254 768 860 665.',
    serviceName: 'UPS repair',
    serviceTypes: ['UPS repair', 'UPS battery replacement', 'Emergency UPS repair', 'Online UPS repair'],
    heading: 'UPS repair: we fix it for you',
    lead:
      'The guides below explain how UPS faults are diagnosed. If you need the UPS working again, that is our repair service. Our engineers repair the UPS systems used in offices, server rooms, clinics, schools and factories, in Nairobi and across Kenya, including the emergency case where the UPS has dropped the load. We work on most makes and will assess any make.',
    weRepair: [
      'Line-interactive UPS units for offices, tills and network equipment',
      'Online double-conversion UPS systems for server rooms, medical equipment and industrial control',
      'Single-phase and three-phase UPS',
      'Battery banks: testing, autonomy checks and replacement of failed strings',
      'Rectifier, charger and inverter faults, including failed IGBT output stages',
      'Static and maintenance bypass faults',
      'Control boards and alarms, and UPS problems caused by running on a generator',
    ],
    steps: STEPS_COMMON('UPS'),
    tellUs: TELL_US_COMMON,
    limits:
      'Not every UPS is worth repairing. A control board can be damaged beyond repair, and parts for some models are no longer made. When that is the case we tell you before you pay for a repair, and we give you the replacement option, sized to the load it has to carry and the runtime you need.',
    safety:
      'Please do not open a UPS yourself. The DC bus capacitors can hold a dangerous charge after the unit is switched off, and the battery string inside a larger UPS stays live even with the mains disconnected. If the UPS has failed, put the load on bypass only if the unit has a bypass switch you have been shown how to use, and call us.',
    warranty:
      'Our repairs carry a 6-month warranty on the work we do.',
    whatsappMessage: 'Hello, I need a UPS repaired.',
  },

  // 2026-12-15 (owner-confirmed service): PLC and VFD repair. The hub's guides cover drives; PLC repair is
  // added on the owner's confirmation that we do it. Makes are named as equipment we work on, never as
  // authorisation (owner 2026-12-15: makes of parts we supply may be named).
  'industrial-electronics': {
    title: 'PLC & VFD Repair in Nairobi & Kenya | EmersonEIMS',
    metaDescription:
      'PLC and VFD repair in Nairobi and across Kenya: variable speed drives, soft starters, PLC power supplies and I/O, HMI and control panels, on site or in our workshop. 6-month repair warranty. Call +254 768 860 665.',
    serviceName: 'PLC and VFD repair',
    serviceTypes: ['VFD repair', 'Variable speed drive repair', 'PLC repair', 'Soft starter repair', 'Industrial electronics repair', 'Control panel repair'],
    heading: 'PLC and VFD repair: we fix it for you',
    lead:
      'The guides below explain how drive faults are found. If you need the machine running again, that is our repair service. Our engineers repair variable speed drives (VFDs), soft starters, PLCs and the control panels around them for factories, water and borehole pumping, HVAC plant, flower farms and processing lines, in Nairobi and across Kenya. We work on most makes, including ABB, Siemens, Schneider Electric, Danfoss, Delta and Mitsubishi drives and controllers, and will assess any make.',
    weRepair: [
      'Variable speed drives (VFDs), single and three phase: overcurrent, overvoltage, undervoltage, earth fault and overheating trips',
      'Drive power stages: failed IGBT modules, rectifiers, DC bus capacitors, pre-charge circuits and gate drivers, and the cause that destroyed them',
      'Cooling faults: blocked heatsinks, failed fans and drives derating in hot panels',
      'Soft starters: failed thyristors, bypass contactors and starting faults',
      'PLCs: power supply, input and output module and communication faults, battery and memory problems, and replacement of failed modules',
      'HMI panels, control wiring and control panels: faults found, rewired, labelled and documented',
      'Motor cables, screening and earth-leakage problems that keep tripping drives',
    ],
    steps: STEPS_COMMON('drive or controller'),
    tellUs: [
      'Make and model of the drive, soft starter or PLC (from its label)',
      'Rating in kW and the supply voltage, and the motor it runs',
      'The fault code or alarm on the display, exactly as shown',
      'When it trips: at start, while accelerating, at speed, when stopping',
      'What the machine does: pump, fan, conveyor, compressor, mixer',
      'For a PLC: which lights are on, and whether the program is backed up',
    ],
    limits:
      'Some drives and controllers cannot be repaired economically, and parts for older models are no longer made. A PLC that has lost its program can only be restored from a backup. When repair is not the right answer we say so before you pay for it, and we give you the replacement option, matched to the motor and the machine.',
    safety:
      'Please do not open a drive yourself. Its DC bus capacitors hold a dangerous charge for several minutes after the supply is switched off, and the motor terminals can be live even when the motor is stopped. Isolate the supply, wait for the discharge time on the drive label, and call us.',
    warranty:
      'Our repairs carry a 6-month warranty on the work we do.',
    whatsappMessage: 'Hello, I need a drive or PLC repaired.',
  },
};

export function getHubService(slug: string): HubService | undefined {
  return HUB_SERVICE[slug];
}
