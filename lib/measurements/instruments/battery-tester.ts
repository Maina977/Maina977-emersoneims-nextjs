import type { InstrumentGuide } from '../types';
import { sgCorrectedTrojan, fToC } from '../calc';
import { fx } from '../format';

/** Trojan Battery User's Guide, Table 7: 12 V flooded, state of charge vs SG and OCV. */
export const TROJAN_FLOODED_TABLE: { soc: number; sg: number; ocv12: number }[] = [
  { soc: 100, sg: 1.277, ocv12: 12.73 },
  { soc: 90, sg: 1.258, ocv12: 12.62 },
  { soc: 80, sg: 1.238, ocv12: 12.5 },
  { soc: 70, sg: 1.217, ocv12: 12.37 },
  { soc: 60, sg: 1.195, ocv12: 12.24 },
  { soc: 50, sg: 1.172, ocv12: 12.1 },
  { soc: 40, sg: 1.148, ocv12: 11.96 },
  { soc: 30, sg: 1.124, ocv12: 11.81 },
  { soc: 20, sg: 1.098, ocv12: 11.66 },
  { soc: 10, sg: 1.073, ocv12: 11.51 },
];

const sgEx = sgCorrectedTrojan(1.25, 100);
const cca = 600;

export const BATTERY_TESTER: InstrumentGuide = {
  slug: 'battery-tester',
  name: 'Battery tester: hydrometer, internal resistance and load test',
  short: 'Battery tester',
  metaTitle: 'Battery Testing: SG, OCV, Internal Resistance, Load',
  metaDescription:
    'Testing lead-acid and LFP batteries in generators, UPS and solar systems: open-circuit voltage, hydrometer specific gravity with temperature correction, internal resistance trending and load tests.',
  summary:
    'No single battery reading tells you the condition of a battery. Open-circuit voltage and specific gravity give state of charge for lead-acid; internal resistance, trended against the battery’s own baseline, shows ageing; a load or capacity test shows what it can actually deliver. For LFP, open-circuit voltage says very little.',
  measures: ['Open-circuit voltage (with a multimeter)', 'Specific gravity of flooded lead-acid electrolyte (hydrometer)', 'Internal resistance, impedance or conductance (battery analyser)', 'Voltage under a defined load (load tester) and capacity (discharge test)'],
  systems: ['batteries', 'generator', 'ups-inverter', 'solar-pv'],
  instrumentStandard: [
    'Battery analysers apply a small AC or DC test signal through four-wire (Kelvin) probes. Readings from different makes and methods are not interchangeable.',
    'Category and voltage rating for the full string voltage: a UPS or solar battery string can be several hundred volts DC.',
  ],
  illustrations: [
    {
      key: 'batt-hydrometer',
      title: 'Reading a hydrometer with a thermometer in the same cell',
      description:
        'A flooded cell with the vent cap removed. A hydrometer draws electrolyte; the float is read at eye level at the liquid surface, reading 1.250. A thermometer in the electrolyte reads 100 °F (37.8 °C).',
    },
    {
      key: 'batt-bank-ir',
      title: 'Internal resistance measured with Kelvin probes on each unit',
      description:
        'A string of four 12 V monoblocs numbered 1 to 4. The analyser’s two Kelvin probes, each with a current and a sense pin, sit on the positive and negative posts of block 2. The reading is logged against the block number.',
    },
    {
      key: 'batt-ocv-curves',
      title: 'Open-circuit voltage against state of charge: lead-acid slopes, LFP is flat',
      description:
        'Two curves. The flooded lead-acid curve plots Trojan’s table, from 11.51 V at 10 % to 12.73 V at 100 %. The LFP curve is drawn as an illustrative shape only: nearly flat over the middle of its range, rising steeply at the top and falling at the bottom.',
    },
    {
      key: 'batt-load-test',
      title: 'Load test of a starting battery',
      description:
        'A carbon-pile load tester across a 12 V starting battery, set to half the CCA rating for 15 seconds, with its voltmeter reading at the end of the 15 seconds.',
    },
  ],
  principles: [
    {
      heading: 'Lead-acid: voltage and specific gravity give state of charge',
      body: [
        'Open-circuit voltage means something only after the battery has rested. Trojan: idle at least 6 hours, preferably up to 24 hours. A battery just off charge reads high.',
        'In a flooded battery, specific gravity of the electrolyte is the more direct measure. Trojan’s table links the two: 100 % is SG 1.277 and 12.73 V; 50 % is SG 1.172 and 12.10 V.',
        'SG must be corrected for temperature. Trojan: add 0.004 for every 10 °F above 80 °F, and subtract 0.004 for every 10 °F below. (10 °F is 5.6 °C; 80 °F is 26.7 °C.)',
        `Example: a reading of 1.250 with electrolyte at 100 °F (${fx(fToC(100), 1)} °C) corrects to ${fx(sgEx, 3)}.`,
        'Trojan recommends an equalising charge when SG varies by more than 0.030 between cells.',
      ],
    },
    {
      heading: 'LFP: voltage is a poor state-of-charge indicator',
      body: [
        'Lithium iron phosphate has a very flat voltage curve. Analog Devices notes that across much of the range a 1 % change in state of charge moves the open-circuit voltage by only a few millivolts, and that hysteresis adds to the difficulty. Texas Instruments describes the same flat curve with a steep rise at the end of charge.',
        'State of charge for LFP comes from the battery management system’s coulomb counting, reset at full charge. A multimeter reading of 3.30 V per cell does not tell you whether the cell is at 30 % or 70 %.',
        'What the meter can show is balance: cells in a series string at very different voltages near full or near empty charge point to imbalance. The acceptable spread is in the BMS and cell maker’s documentation.',
      ],
    },
    {
      heading: 'Internal resistance: a trend, not a pass mark',
      body: [
        'Internal resistance (or impedance, or conductance) rises as a battery ages. The useful number is the change from that battery’s own baseline, measured on the same instrument, by the same method, at the same state (float charge, similar temperature).',
        'Fluke advises attention at an increase of 20 % or more over the baseline or previous reading. A Vertiv paper presented at BATTCON 2013 reports that changes of 30 to 50 % and more indicate ageing and that more than 50 % warrants investigation. Neither gives a standard clause; treat them as practice.',
        'Makers’ published reference values, or readings from a different analyser, are not a valid baseline: different testers use different signals and give different numbers.',
      ],
    },
    {
      heading: 'Load and capacity',
      body: [
        `For 12 V starting batteries, the long-standing load test (East Penn; Discover Battery) is: fully charge the battery, apply a load of half the CCA rating for 15 seconds, and read the voltage at the end. At about 21 °C (70 °F) it should stay at or above 9.6 V. Example: a ${cca} CCA battery is loaded at ${cca / 2} A.`,
        'For UPS and solar batteries the decisive test is a timed capacity (discharge) test at a defined rate to the maker’s end voltage. Internal resistance points to which units to look at; the capacity test shows what the string delivers.',
      ],
    },
  ],
  procedures: [
    {
      system: 'generator',
      title: 'Generator starting battery',
      setup: 'Multimeter on V DC; load tester or analyser. Battery charger off for the OCV reading.',
      steps: [
        'Read the OCV after rest. Below the maker’s full-charge value, charge fully before load testing: a load test on a part-charged battery condemns good batteries.',
        'Load test at half CCA for 15 s, or use the analyser’s starting-battery test with the battery’s CCA rating entered.',
        'During cranking, measure voltage at the starter terminal and at the battery posts. A large difference is cable or connection resistance, not the battery.',
        'Check the charge alternator or battery charger output with the set running or the charger on.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'UPS battery string (VRLA)',
      setup: 'Battery analyser with Kelvin probes; multimeter on V DC. String on float. Insulated tools; the string voltage is lethal.',
      steps: [
        'Number every block. Measure and record each block’s float voltage and internal resistance, in the same order every time.',
        'Record the ambient temperature at the batteries.',
        'Compare each block with its own baseline and with the string average. A single block far from the others is the usual first sign.',
        'Confirm suspect blocks with a capacity test of the string, or of the block on a bench discharge tester.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'Flooded lead-acid solar bank',
      setup: 'Hydrometer and thermometer; multimeter. Goggles and acid-resistant gloves.',
      steps: [
        'Let the bank rest off charge and load where the system allows (Trojan: at least 6 hours).',
        'Measure SG and electrolyte temperature in every cell. Correct each reading to 80 °F (26.7 °C).',
        'Compare cells. More than 0.030 spread calls for an equalising charge (Trojan); a cell that stays low after equalising is failing.',
        'Top up with distilled water only after charging, to the maker’s level.',
      ],
    },
    {
      system: 'batteries',
      title: 'LFP battery bank',
      setup: 'Multimeter on V DC; BMS interface. Do not open a sealed LFP pack.',
      steps: [
        'Read state of charge, cell voltages and cell temperatures from the BMS.',
        'Check the BMS total voltage against a multimeter at the battery terminals.',
        'Compare the highest and lowest cell voltages near full charge, when differences are largest, with the BMS maker’s balance limit.',
        'Do not infer state of charge from a terminal voltage reading.',
      ],
    },
  ],
  readings: [
    {
      system: 'batteries',
      quantity: 'Flooded lead-acid, 100 % state of charge',
      expected: 'SG 1.277; 12.73 V per 12 V battery (2.122 V per cell), rested',
      tolerance: 'Trojan’s values. Other makers publish different full-charge SG; use your battery maker’s table.',
      source: 'Trojan Battery User’s Guide, Table 7.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'Flooded lead-acid, 50 % state of charge',
      expected: 'SG 1.172; 12.10 V per 12 V battery',
      tolerance: 'Trojan’s values',
      source: 'Trojan Battery User’s Guide, Table 7.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'SG temperature correction',
      expected: '±0.004 per 10 °F from 80 °F',
      tolerance: `Example: 1.250 at 100 °F reads ${fx(sgEx, 3)} corrected`,
      source: 'Trojan Battery User’s Guide.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'SG spread between cells',
      expected: 'Cells close together',
      tolerance: 'More than 0.030 spread: equalise (Trojan)',
      source: 'Trojan Battery User’s Guide.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'ups-inverter',
      quantity: 'AGM 12 V, 100 % state of charge, rested',
      expected: '12.84 V',
      tolerance: '50 %: 12.24 V on the same table. Use your battery maker’s table.',
      source: 'Trojan Battery User’s Guide, Table 7.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'LFP cell open-circuit voltage',
      expected: 'Nominal 3.2 V; very flat over the middle of the range',
      tolerance: 'Not a reliable state-of-charge indicator; use the BMS',
      source: 'Analog Devices and Texas Instruments application notes; cell datasheet (example: EVE LF280K).',
      sourceIds: ['adi-lfp', 'ti-lfp', 'eve-lf280k'],
      basis: 'manufacturer',
    },
    {
      system: 'ups-inverter',
      quantity: 'Internal resistance against the battery’s own baseline',
      expected: 'Stable over time',
      tolerance: 'Investigate at ≥ 20 % rise (Fluke); 30 to 50 % and more indicates ageing, > 50 % warrants investigation (Vertiv/BATTCON). Same instrument only.',
      source: 'Fluke recommended battery tests; Vertiv, BATTCON 2013.',
      sourceIds: ['fluke-batt', 'vertiv-battcon'],
      basis: 'manufacturer',
    },
    {
      system: 'generator',
      quantity: '12 V starting battery load test',
      expected: `Load at ½ CCA for 15 s (${cca} CCA: ${cca / 2} A)`,
      tolerance: '≥ 9.6 V at the end, at about 21 °C (70 °F); battery fully charged first',
      source: 'East Penn Manufacturing technical update; Discover Battery.',
      sourceIds: ['eastpenn-load', 'discover-load'],
      basis: 'manufacturer',
    },
  ],
  meter: {
    checks: [
      'Hydrometer: rinse and check the float is undamaged and free. Check it in distilled water, which should read close to 1.000 at the hydrometer’s reference temperature.',
      'Analyser: many analysers come with a check shunt or verification resistor; measure it before each survey and record the reading.',
      'Repeatability: measure the same block three times, lifting the probes between readings. The spread shows the method’s repeatability, which limits the smallest trend you can see.',
      'Load tester: compare its voltmeter with a calibrated multimeter on the battery posts during the test.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'OCV taken without rest', effect: 'Surface charge reads high', control: 'Rest at least 6 h, preferably up to 24 h (Trojan)' },
      { cause: 'Hydrometer read without temperature correction', effect: 'State of charge wrong in hot battery rooms', control: 'Correct to 80 °F (Trojan)' },
      { cause: 'Probe on the strap or bolt instead of the post', effect: 'Strap resistance added to the block reading', control: 'Probe the post itself, same spot each time' },
      { cause: 'Baseline from another analyser or the maker’s table', effect: 'Trend is meaningless', control: 'Baseline on your own instrument at commissioning' },
      { cause: 'Reading LFP state of charge from voltage', effect: 'Large state-of-charge error from a few millivolts of reading error', control: 'Use the BMS' },
    ],
    uncertainty: {
      quantity: 'Internal resistance of a 12 V VRLA block',
      unit: 'mΩ',
      reading: 4.0,
      decimals: 2,
      spec: { form: 'pct+digits', pctOfReading: 1.0, digits: 5, resolution: 0.01 },
      conclusion:
        'The true value lies between about 3.90 and 4.10 mΩ at 95 % confidence. A 20 % rise from a 4.00 mΩ baseline (to 4.80 mΩ) is far outside that, so it is a real change. A rise of 0.05 mΩ is not evidence of anything. Trending on one instrument removes much of the systematic error, but not resolution and repeatability.',
    },
  },
  mistakes: [
    'Condemning a battery on a load test without charging it first.',
    'Reading SG straight after topping up with water, before it has mixed by charging.',
    'Comparing internal resistance from two different makes of analyser.',
    'Estimating LFP state of charge from a multimeter.',
    'Measuring OCV with the charger still connected.',
  ],
  safety: [
    'Lead-acid batteries give off hydrogen on charge. No flames or sparks; ventilate; connect the last clamp away from the vents.',
    'Electrolyte is sulphuric acid: goggles, acid-resistant gloves, water for rinsing at hand.',
    'Battery strings can deliver very high fault currents. Insulated tools; remove rings and watches.',
    'UPS and solar battery strings reach lethal DC voltages. Split the string at its maker’s isolation points before working on blocks.',
  ],
  related: [
    { href: '/repair-centre/generators/generator-battery-not-charging', label: 'Generator battery not charging' },
    { href: '/repair-centre/generators/starter-motor-clicks-but-will-not-crank', label: 'Starter motor clicks but will not crank' },
    { href: '/repair-centre/ups/ups-battery-replacement', label: 'UPS battery replacement' },
    { href: '/repair-centre/inverters/inverter-not-charging-batteries', label: 'Inverter not charging batteries' },
    { href: '/repair-centre/ups', label: 'UPS repair hub' },
  ],
  citedIn: ['trojan-guide', 'adi-lfp', 'ti-lfp', 'eve-lf280k', 'fluke-batt', 'vertiv-battcon', 'eastpenn-load', 'discover-load', 'ilac-g24'],
};
