import type { InstrumentGuide } from '../types';
import { vocAtTemp, iscAt } from '../calc';
import { fx } from '../format';

/** Example module, stated as an example on the page: use the datasheet of the modules installed. */
export const PV_EXAMPLE = {
  vocStc: 49.5,
  betaVocPct: -0.27,
  iscStc: 13.9,
  alphaIscPct: 0.05,
  modules: 10,
  hotCell: 55,
  coldCell: 15,
  irradiance: 820,
};

const vHot = vocAtTemp(PV_EXAMPLE.vocStc, PV_EXAMPLE.betaVocPct, PV_EXAMPLE.hotCell);
const vCold = vocAtTemp(PV_EXAMPLE.vocStc, PV_EXAMPLE.betaVocPct, PV_EXAMPLE.coldCell);
const iHot = iscAt(PV_EXAMPLE.iscStc, PV_EXAMPLE.irradiance, PV_EXAMPLE.alphaIscPct, PV_EXAMPLE.hotCell);

export const PV_TESTER: InstrumentGuide = {
  slug: 'pv-tester',
  name: 'PV tester, I-V curve tracer and irradiance meter',
  short: 'PV tester',
  metaTitle: 'PV String Testing: Voc, Isc, I-V Curve, Irradiance',
  metaDescription:
    'Commissioning and fault-finding tests on solar PV strings to IEC 62446-1: polarity, Voc and Isc against datasheet values corrected for temperature and irradiance, insulation, I-V curves.',
  summary:
    'A PV tester measures string open-circuit voltage, short-circuit current and insulation, and an I-V curve tracer draws the whole current-voltage curve. Neither reading means anything until it is compared with the module datasheet corrected to the irradiance and cell temperature at the moment of the test.',
  measures: ['String open-circuit voltage (Voc) and polarity', 'String short-circuit current (Isc)', 'DC insulation resistance of the array', 'I-V and P-V curves', 'Plane-of-array irradiance and module temperature'],
  systems: ['solar-pv'],
  instrumentStandard: [
    'DC voltage and current ratings above the array’s maximum Voc (at the coldest cell temperature) and maximum Isc.',
    'Isc testing by a tester designed to short-circuit a string and break the current safely. A multimeter on its current jack must never be used to short a PV string.',
    'Irradiance in the plane of the array with a pyranometer or a matched reference cell. IEC 61724-1 accepts either for plane-of-array irradiance, with stricter sensor requirements for its higher accuracy class.',
  ],
  illustrations: [
    {
      key: 'pv-iv-curve',
      title: 'I-V curve of a healthy string and a string with a bypassed module',
      description:
        'Current against voltage. The healthy curve is flat from Isc, bends at the maximum power point and falls to Voc. The faulty curve has a step where a bypass diode has conducted, and reaches a lower Voc.',
    },
    {
      key: 'pv-combiner-voc',
      title: 'Polarity and Voc at the combiner with the string isolated',
      description:
        'A combiner box with the DC isolator open and the string fuses removed. Tester red lead on the string positive, black on the string negative. A positive reading confirms polarity; a negative reading means the string is reversed.',
    },
    {
      key: 'pv-irradiance',
      title: 'Irradiance sensor in the plane of the array and a cell temperature probe',
      description:
        'A module row tilted at the array angle, with the irradiance sensor fixed to the frame at the same tilt and orientation, and a temperature probe taped to the back of a module near the centre of a cell.',
    },
  ],
  principles: [
    {
      heading: 'What IEC 62446-1 asks for',
      body: [
        'Category 1 tests, for every system: continuity of protective earthing and equipotential bonding; polarity; the string combiner box test; string open-circuit voltage; string current (short-circuit or operational); functional tests; and insulation resistance of the DC circuits.',
        'Category 2 tests add I-V curve testing of each string and an infrared camera inspection (to IEC TS 62446-3).',
        'For string current, the 2018 amendment says the measured value should in general be within 10 % of the expected value, and identical strings typically within ±10 % of their average. I-V curves of identical strings are typically within 10 % between maximum and minimum.',
      ],
    },
    {
      heading: 'Correcting the datasheet value to the test conditions',
      body: [
        'Datasheet values are at standard test conditions (STC): 1 000 W/m², 25 °C cell temperature. Cells on a Kenyan roof at midday run far hotter than 25 °C.',
        'Voc falls as the cell heats: Voc(T) = Voc,STC × (1 + βVoc × (T − 25)), with βVoc from the datasheet in %/°C. This is the form used in the Sandia array performance model; PVEducation gives the physical basis for silicon.',
        'Isc scales with irradiance and rises slightly with temperature: Isc ≈ Isc,STC × (G/1000) × (1 + αIsc × (T − 25)). IEC 62446-1 normalises measured current with IEC 60891 methods; the simple form is adequate for a field comparison.',
        `Example module (use your own datasheet): Voc,STC ${fx(PV_EXAMPLE.vocStc, 1)} V, βVoc ${fx(PV_EXAMPLE.betaVocPct, 2)} %/°C, Isc,STC ${fx(PV_EXAMPLE.iscStc, 1)} A, αIsc +${fx(PV_EXAMPLE.alphaIscPct, 2)} %/°C, ${PV_EXAMPLE.modules} modules in series.`,
        `At ${PV_EXAMPLE.hotCell} °C cell temperature: module Voc = ${fx(vHot, 2)} V, string Voc = ${fx(vHot * PV_EXAMPLE.modules, 1)} V. On a cool morning at ${PV_EXAMPLE.coldCell} °C: string Voc = ${fx(vCold * PV_EXAMPLE.modules, 1)} V. The cold value is the one the inverter and the meter must be rated for.`,
        `At ${PV_EXAMPLE.irradiance} W/m² and ${PV_EXAMPLE.hotCell} °C: expected Isc = ${fx(iHot, 2)} A.`,
      ],
    },
    {
      heading: 'Irradiance and timing',
      body: [
        'Measure irradiance in the plane of the array at the same moment as the string current. A cloud edge changes irradiance in seconds.',
        'IEC 62446-1 (as amended, 7.2.3) requires stable irradiance of at least 400 W/m² in the plane of the array for I-V and performance measurements. Seaward notes that IEC 61829 recommends at least 700 W/m² where results are translated to STC.',
        'For Category 1 string current there is no minimum irradiance in the standard, but the conditions must be stable for the comparison to mean anything.',
      ],
    },
  ],
  procedures: [
    {
      system: 'solar-pv',
      title: 'Polarity and open-circuit voltage, string by string',
      setup: 'PV tester or a DC-rated multimeter. Inverter off, DC isolator open, string fuses or connectors opened only with no current flowing.',
      steps: [
        'Confirm the isolator is open and the inverter is off. Opening a fuse holder or connector under load draws a DC arc.',
        'At the combiner, measure each string positive to negative. A positive reading with the red lead on the marked positive confirms polarity.',
        'Record Voc, module temperature and time.',
        'Compare with the expected string Voc at the measured temperature. One module short (or a bypass diode conducting) makes the string low by about one module’s Voc.',
        'Compare strings with each other. Identical strings measured within a few minutes should read nearly the same.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'Short-circuit current with a PV tester',
      setup: 'PV tester with an Isc function. Irradiance sensor in the array plane; temperature probe on a module back.',
      steps: [
        'Connect the tester to the isolated string as its maker instructs. The tester makes and breaks the short circuit internally.',
        'Trigger the Isc test and record Isc, irradiance and module temperature together.',
        'Calculate the expected Isc at that irradiance and temperature from the datasheet.',
        'Accept if within 10 % of expected (IEC 62446-1 6.5.2.1). Identical strings typically within ±10 % of their average.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'Operational string current with a DC clamp',
      setup: 'AC/DC clamp, zeroed. System running.',
      steps: [
        'Clamp each string conductor in turn while irradiance is stable.',
        'Compare strings with each other. Operating current is below Isc and depends on the inverter’s operating point, so compare like with like.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'I-V curve trace',
      setup: 'I-V curve tracer with irradiance and temperature sensors. At least 400 W/m² stable in the array plane.',
      steps: [
        'Connect to the isolated string. Enter the module model so the tracer draws the expected curve.',
        'Trace each string. Compare the measured curve shape and its translated maximum power with the expected curve.',
        'Read the shape: steps point to shading, cracked cells or bypass diodes; a sloping flat section points to shunt losses; a soft knee near Voc points to series resistance (connectors, cables).',
      ],
    },
  ],
  readings: [
    {
      system: 'solar-pv',
      quantity: 'String polarity',
      expected: 'Positive reading with red lead on the marked positive conductor',
      tolerance: 'Any reversed string is corrected before connection',
      source: 'IEC 62446-1:2016, Category 1 polarity test.',
      sourceIds: ['iec62446-1'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'String Voc',
      expected: `Modules in series × module Voc corrected to cell temperature. Example: ${fx(vHot * PV_EXAMPLE.modules, 1)} V at ${PV_EXAMPLE.hotCell} °C`,
      tolerance: 'Compare with expected and with identical strings; a missing module shows as a drop of about one module Voc',
      source: 'Datasheet Voc and βVoc; temperature form per the Sandia array performance model.',
      sourceIds: ['sandia-pvpmc', 'pveducation-temp'],
      basis: 'physics',
    },
    {
      system: 'solar-pv',
      quantity: 'String Isc or operating current',
      expected: `Datasheet Isc normalised to measured irradiance and temperature. Example: ${fx(iHot, 2)} A at ${PV_EXAMPLE.irradiance} W/m², ${PV_EXAMPLE.hotCell} °C`,
      tolerance: 'Within 10 % of expected; identical strings typically within ±10 % of their average',
      source: 'IEC 62446-1:2016+AMD1:2018, 6.5.2.1.',
      sourceIds: ['iec62446-1'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'I-V curves of identical strings',
      expected: 'Same shape, matching the expected curve',
      tolerance: 'Typically within 10 % between maximum and minimum',
      source: 'IEC 62446-1:2016+AMD1:2018, 7.2.4.',
      sourceIds: ['iec62446-1'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'Irradiance for I-V and performance measurements',
      expected: 'Stable, in the plane of the array',
      tolerance: '≥ 400 W/m² (IEC 62446-1); ≥ 700 W/m² recommended for translation to STC (IEC 61829, per Seaward)',
      source: 'IEC 62446-1:2016+AMD1:2018, 7.2.3; Seaward FAQ 107.',
      sourceIds: ['iec62446-1', 'seaward-irr'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'Array DC insulation resistance (500 to 1 000 V system)',
      expected: 'Test at 1 000 V d.c.',
      tolerance: '≥ 1 MΩ (full table on the insulation tester page)',
      source: 'IEC 62446-1:2016+AMD1:2018, Table 2.',
      sourceIds: ['iec62446-1', 'fluke-pv-ir'],
      basis: 'standard',
    },
  ],
  meter: {
    checks: [
      'Voltage: compare the PV tester’s Voc with a calibrated multimeter on the same isolated string, at the same moment.',
      'Irradiance sensor: compare against a second sensor at the same tilt, or check its calibration date; reference cells and pyranometers drift and are calibrated by their makers or accredited laboratories.',
      'Temperature probe: check against a reference thermometer; make sure the probe is pressed to the module back, not hanging in air.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Irradiance sensor not in the array plane', effect: 'Expected Isc calculated for the wrong irradiance', control: 'Mount the sensor on the frame at the array tilt and azimuth' },
      { cause: 'Irradiance changing between strings', effect: 'Strings appear to differ when they do not', control: 'Measure in stable sun; record irradiance with every string' },
      { cause: 'Module back temperature taken as cell temperature', effect: 'Cells run hotter than the back sheet, by an amount that depends on irradiance and module construction', control: 'Use the same method each time; note it on the sheet' },
      { cause: 'Comparing hot-roof Voc with STC Voc', effect: 'Healthy string looks low', control: 'Correct to cell temperature first' },
      { cause: 'Soiling and partial shade', effect: 'Low current that is not a fault in the modules', control: 'Clean and record shade before testing' },
    ],
    uncertainty: {
      quantity: 'String open-circuit voltage',
      unit: 'V',
      reading: 454.9,
      decimals: 1,
      spec: { form: 'pct+digits', pctOfReading: 0.5, digits: 2, resolution: 0.1 },
      conclusion:
        'The true Voc lies between about 452.0 and 457.8 V at 95 % confidence. A string with one module missing or bypassed reads about 45 V low, far outside that interval, so the test detects it. A difference of 2 V between two strings does not show a fault.',
    },
  },
  mistakes: [
    'Comparing a measured Voc at 55 °C with the STC value on the datasheet and condemning a good string.',
    'Using the multimeter current jack to short a PV string.',
    'Pulling an MC4-type connector or a fuse holder under load.',
    'Holding the irradiance meter flat instead of in the array plane.',
    'Testing strings minutes apart under passing cloud and comparing them.',
  ],
  safety: [
    'A PV string is live whenever light falls on it and cannot be switched off at the modules.',
    'DC arcs do not self-extinguish like AC arcs. Never break a string under load.',
    'Roof work: fall protection and a second person.',
    'Check meter and lead ratings against the cold-morning Voc, not the hot-afternoon value.',
  ],
  related: [
    { href: '/repair-centre/solar/solar-string-fault-diagnosis', label: 'Solar string fault diagnosis' },
    { href: '/repair-centre/solar/solar-system-underperforming', label: 'Solar system underperforming' },
    { href: '/repair-centre/solar/solar-module-degradation-bypass-diodes', label: 'Module degradation and bypass diodes' },
    { href: '/repair-centre/inverters/solar-inverter-dc-bus-fault', label: 'Solar inverter DC bus and isolation faults' },
    { href: '/repair-centre/solar', label: 'Solar repair hub' },
  ],
  citedIn: ['iec62446-1', 'sandia-pvpmc', 'pveducation-temp', 'seaward-irr', 'hukseflux-61724', 'fluke-pv-ir', 'ilac-g24'],
};
