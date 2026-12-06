import type { InstrumentGuide } from '../types';
import { fx } from '../format';

/** Fluke emissivity chart for common materials (values as printed). */
export const EMISSIVITY: { material: string; e: number }[] = [
  { material: 'Copper, polished', e: 0.01 },
  { material: 'Copper, commercial burnished', e: 0.07 },
  { material: 'Copper, oxidised', e: 0.65 },
  { material: 'Copper, oxidised to black', e: 0.88 },
  { material: 'Aluminium, polished', e: 0.05 },
  { material: 'Aluminium, strongly oxidised', e: 0.25 },
  { material: 'Black plastic electrical tape', e: 0.95 },
  { material: 'Oil paint (average)', e: 0.94 },
  { material: 'Rubber', e: 0.93 },
];

const ds = 12;
const spotAt600 = 600 / ds;

export const THERMAL_IMAGING: InstrumentGuide = {
  slug: 'infrared-thermometer-and-thermal-camera',
  name: 'Infrared thermometer and thermal camera',
  short: 'IR / thermal camera',
  metaTitle: 'Thermal Imaging of Electrical Connections: Method',
  metaDescription:
    'Finding loose and overloaded connections with an infrared thermometer or thermal camera: emissivity, distance-to-spot ratio, load during the survey, and NETA temperature-difference severity criteria.',
  summary:
    'An infrared thermometer or thermal camera measures the infrared radiation from a surface and converts it to temperature using an emissivity you set. On bare, shiny metal the result can be wrong by tens of degrees. Used with care, and with the equipment carrying its normal load, it finds failing connections before they burn.',
  measures: ['Surface temperature at a spot (infrared thermometer)', 'Temperature image of an area (thermal camera)', 'Temperature differences between similar components'],
  systems: ['supply', 'generator', 'solar-pv', 'batteries', 'ups-inverter', 'motors-pumps'],
  instrumentStandard: [
    'No electrical connection, but surveys inside live panels are live work: the approach distance and PPE are those of the panel, not of the instrument.',
    'For an infrared thermometer, the distance-to-spot ratio printed on it. For a camera, its resolution and field of view; small targets far away need a narrow lens.',
  ],
  illustrations: [
    {
      key: 'ir-spot-size',
      title: 'Distance-to-spot ratio: the spot must be smaller than the target',
      description:
        'A thermometer with a 12:1 distance-to-spot ratio. At 300 mm the measured spot is 25 mm across and fits inside a cable lug; at 1 200 mm the spot is 100 mm across and takes in the lug, the busbar and the air around it, so the reading is an average.',
    },
    {
      key: 'thermal-hotspot',
      title: 'Comparing three similar connections under the same load',
      description:
        'A thermal image sketch of three phase connections on a breaker. L1 and L3 terminals are at similar temperatures; the L2 terminal is much hotter. The temperature difference between similar components is marked ΔT.',
    },
    {
      key: 'emissivity-tape',
      title: 'Emissivity: shiny metal reads cold, tape reads true',
      description:
        'A polished copper busbar with a piece of black electrical tape on it. The thermometer reads much lower on bare polished copper than on the tape, though both are at the same temperature, because shiny copper emits very little and reflects its surroundings.',
    },
  ],
  principles: [
    {
      heading: 'Emissivity',
      body: [
        'Every surface emits infrared in proportion to its temperature and its emissivity (0 to 1). The instrument assumes the emissivity you set, often 0.95 by default.',
        'Fluke’s emissivity chart: polished copper 0.01, burnished copper 0.07, oxidised copper 0.65, polished aluminium 0.05, black electrical tape 0.95, oil paint 0.94, rubber 0.93. At 0.01 to 0.07, bare shiny metal mostly reflects the surroundings, so the reading tells you about the room, not the joint.',
        'Measure on a high-emissivity surface in good thermal contact with the joint: cable insulation next to the lug, paint, or a piece of electrical tape applied with the equipment dead.',
      ],
    },
    {
      heading: 'Distance-to-spot ratio',
      body: [
        `A ${ds}:1 ratio means the measured spot is one unit across at ${ds} units distance (Fluke: a 1-inch spot from 12 inches). At 600 mm the spot is ${fx(spotAt600, 0)} mm across.`,
        'If the spot is bigger than the target, the reading averages the target with whatever is around it, and a hot lug reads cooler than it is.',
      ],
    },
    {
      heading: 'Load during the survey',
      body: [
        'Heating at a bad connection rises with current. A survey at light load can miss a joint that overheats at full load.',
        'NFPA 70B-2023 calls for surveys under normal loading, and allows not less than 40 % of nominal loading where normal loading is not possible (as summarised by IRISS and EC&M; we did not read the NFPA text itself). NETA says to survey during periods of maximum possible loading.',
        'Record the load current at the time of the image, so the next survey can be compared fairly.',
      ],
    },
    {
      heading: 'Judging severity',
      body: [
        'Compare similar components carrying similar current: the three phases of one breaker, the two ends of one fuse. A difference between similar components is more reliable than an absolute temperature.',
        'NETA Table 100.18 gives suggested actions by temperature difference; it is reproduced in the table below.',
      ],
    },
  ],
  procedures: [
    {
      system: 'supply',
      title: 'Distribution board survey',
      setup: 'Camera or thermometer, emissivity set for the surface you will measure. Panel at normal load. Opening live panel covers only by competent persons with the panel’s PPE.',
      steps: [
        'Record the load current on each phase with a clamp.',
        'Scan all connections: incoming, busbars, breaker terminals, neutral bar.',
        'Compare each terminal with its similar neighbours. Note the ΔT and the ambient temperature.',
        'Photograph the visible-light view of every hot spot so it can be found again.',
        'Classify by the NETA table; plan repair with the circuit isolated.',
      ],
    },
    {
      system: 'generator',
      title: 'Generator output and alternator terminals',
      setup: 'Set at stable load (load bank or site). Survey from outside guards; cameras see through openings, hands stay out.',
      steps: [
        'Scan the output breaker terminals, cable lugs and the alternator terminal box (where it can be viewed safely).',
        'Compare the three phases at each point.',
        'Scan the AVR and controller for components hotter than their neighbours, and the battery charger.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV modules and combiner boxes',
      setup: 'Stable sun. IEC 62446-1 includes an infrared camera inspection in its Category 2 tests, to IEC TS 62446-3.',
      steps: [
        'Scan modules from the front, with the camera at an angle that avoids reflecting the sky or the sun.',
        'Hot cells or hot bypass-diode junction boxes point to cracked cells, shading or failed diodes.',
        'Scan combiner fuse holders and connectors under load; a hot connector is a high-resistance joint.',
      ],
    },
    {
      system: 'batteries',
      title: 'Battery bank connections',
      setup: 'During discharge or charge at significant current.',
      steps: [
        'Scan every inter-block connection. A hot strap or post is a loose or corroded connection.',
        'A block hotter overall than its neighbours points to the block itself; confirm with internal resistance.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motors and starters',
      setup: 'Motor at normal load.',
      steps: [
        'Scan starter and terminal box connections; compare phases.',
        'Scan bearing housings: one end much hotter than the other points to the bearing or alignment.',
        'A motor frame hotter than usual for its load points to overload, voltage imbalance, blocked cooling or a winding fault.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'UPS and inverter connections',
      setup: 'Unit at normal load; covers remain on unless the maker allows otherwise.',
      steps: [
        'Scan the input, output and battery terminals and cables.',
        'Compare the unit’s reported internal temperatures with the external survey; a disagreement is a reason to check the unit’s sensors.',
      ],
    },
  ],
  readings: [
    {
      system: 'supply',
      quantity: 'ΔT between similar components 1 to 3 °C, or over ambient 1 to 10 °C',
      expected: 'Possible deficiency',
      tolerance: 'Warrants investigation',
      source: 'NETA MTS/ATS Table 100.18 (as reproduced by Fluke).',
      sourceIds: ['neta-fluke'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'ΔT between similar components 4 to 15 °C, or over ambient 11 to 20 °C',
      expected: 'Probable deficiency',
      tolerance: 'Repair as time permits',
      source: 'NETA MTS/ATS Table 100.18.',
      sourceIds: ['neta-fluke'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'ΔT over ambient 21 to 40 °C',
      expected: 'Over-ambient band only; the table gives no similar-component figure for this row',
      tolerance: 'Monitor until corrective measures can be accomplished',
      source: 'NETA MTS/ATS Table 100.18.',
      sourceIds: ['neta-fluke'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'ΔT between similar components > 15 °C, or over ambient > 40 °C',
      expected: 'Major discrepancy',
      tolerance: 'Repair immediately',
      source: 'NETA MTS/ATS Table 100.18.',
      sourceIds: ['neta-fluke'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Emissivity of polished copper / oxidised copper / black electrical tape',
      expected: '0.01 / 0.65 / 0.95',
      tolerance: 'Set the instrument for the surface measured; avoid bare shiny metal',
      source: 'Fluke emissivity chart for common materials.',
      sourceIds: ['fluke-emissivity'],
      basis: 'manufacturer',
    },
    {
      system: 'supply',
      quantity: `Spot size with a ${ds}:1 thermometer at 600 mm`,
      expected: `${fx(spotAt600, 0)} mm diameter`,
      tolerance: 'Target must be larger than the spot',
      source: 'Fluke, infrared thermometer distance-to-spot ratio.',
      sourceIds: ['fluke-ds'],
      basis: 'manufacturer',
    },
    {
      system: 'supply',
      quantity: 'Load during survey',
      expected: 'Normal load',
      tolerance: 'Not less than 40 % of nominal loading where normal loading is not possible (NFPA 70B-2023, via secondary summaries)',
      source: 'NFPA 70B-2023 as summarised by IRISS and EC&M (NFPA text not read); NETA: maximum possible loading.',
      sourceIds: ['iriss-70b', 'ecm-thermo', 'neta-fluke'],
      basis: 'standard',
    },
  ],
  meter: {
    checks: [
      'Check against a contact thermometer on a matt, high-emissivity surface at a stable temperature (a painted surface or a taped spot), with the emissivity set to that surface.',
      'Check near 0 °C and near a higher temperature where the maker gives a method; blackbody calibrators are used by calibration laboratories.',
      'Clean the lens; a dirty lens reads low.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Emissivity set wrong, or measuring bare shiny metal', effect: 'Tens of degrees error; a hot joint can read near ambient', control: 'Measure tape, paint or insulation; set the emissivity' },
      { cause: 'Spot larger than the target', effect: 'Reads an average with cooler surroundings', control: 'Move closer (safely) or use a camera with a narrow lens' },
      { cause: 'Reflections (sun, lamps, other hot equipment)', effect: 'Hot spots that are not there', control: 'Change angle; a real hot spot stays put when you move' },
      { cause: 'Light load during survey', effect: 'Faulty joints look normal', control: 'Survey at normal load and record the current' },
      { cause: 'Measuring through glass or plastic windows not made for infrared', effect: 'Reads the window, not the target', control: 'Use infrared windows rated for the camera, or open covers safely' },
    ],
    uncertainty: {
      quantity: 'Surface temperature of a taped cable lug',
      unit: '°C',
      reading: 65.0,
      decimals: 1,
      spec: { form: 'pct-or-abs', pctOfReading: 1.0, absolute: 1.0 },
      conclusion:
        'With a specification of ±1.0 % of reading or ±1.0 °C, whichever is greater, the 65.0 °C reading has a limit of ±1.0 °C (1 % of 65 is only 0.65), giving about 63.8 to 66.2 °C at 95 % confidence. That holds only with the emissivity set correctly for the tape. A wrong emissivity on bare copper adds an error many times larger than the instrument specification.',
    },
  },
  mistakes: [
    'Pointing a thermometer at a shiny busbar and recording “ambient”.',
    'Surveying at night or at weekends when the site is lightly loaded.',
    'Measuring from across the room with a 12:1 thermometer.',
    'Reporting absolute temperatures without the load current and ambient.',
  ],
  safety: [
    'Opening covers on a live panel to survey it is live work. Competent persons, PPE for the panel, and a second person.',
    'Never apply tape or emissivity markers to a live conductor; do it with the equipment dead.',
    'Infrared thermometers with a laser pointer: do not point at eyes.',
  ],
  related: [
    { href: '/repair-centre/inverters/inverter-overheating-diagnosis', label: 'Inverter overheating diagnosis' },
    { href: '/repair-centre/generators/generator-overheating', label: 'Generator overheating' },
    { href: '/repair-centre/motors/motor-bearing-failure-diagnosis', label: 'Motor bearing failure diagnosis' },
    { href: '/repair-centre/solar/solar-module-degradation-bypass-diodes', label: 'Module degradation and bypass diodes' },
  ],
  citedIn: ['fluke-emissivity', 'fluke-ds', 'neta-fluke', 'iriss-70b', 'ecm-thermo', 'iec62446-1', 'ilac-g24'],
};
