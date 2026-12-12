/**
 * CHINESE MACHINE MAKES COMMON IN KENYA: how to diagnose them.
 *
 * The finding that shapes this module: the same Chinese model is sold with
 * different engines by market and year. Published spec sheets for one SANY
 * SY215C name a Cummins QSB6.7 while older catalogues name a Mitsubishi; an
 * SDLG LG958L is listed with a Weichai WD10 in one market and a Deutz in
 * another; a Shantui SD16 with a Weichai, a Shangchai or a Cummins. A table
 * saying "model X has engine Y" would be wrong for some machines in Kenya.
 *
 * So the tool does what a good technician does: read the engine plate first,
 * then use that ENGINE's codes. Engine codes live in engineCodes.ts (by make)
 * and the J1939 decoder; machine-controller codes (hydraulics, monitor,
 * travel) are listed where a source exists and declared missing where not.
 *
 * Engine examples below are taken from published spec sheets and are given as
 * examples, never as a fitment rule. No dealer or supplier is named, by owner
 * instruction (2026-12-12).
 */

export interface EngineExample { model: string; engine: string; note: string; source: string; url: string }

export interface ChineseMake {
  brand: string;
  machines: string[];
  enginesSeen: string[];
  examples: EngineExample[];
  machineCodes: string;
  readCodes: string;
}

export const CHINESE_MAKES: ChineseMake[] = [
  {
    brand: 'XCMG',
    machines: ['Excavators', 'Wheel loaders', 'Motor graders', 'Road rollers', 'Truck and crawler cranes'],
    enginesSeen: ['Isuzu', 'Cummins', 'Weichai', 'Shangchai'],
    examples: [
      { model: 'XE215C excavator', engine: 'Isuzu CC-6BG1TRP, 6.494 L, 128.5 kW at 2,100 rpm', note: 'An older catalogue lists 106.5 kW at 1,950 rpm for an earlier build.', source: 'XCMG XE215C catalogue and published spec listings', url: 'https://www.lectura-specs.com/en/model/construction-machinery/crawler-excavators-xcmg/xe215c-11707131' },
    ],
    machineCodes: 'No complete XCMG machine-controller code list is published. Engine faults are read through the engine make (see the engine codes) or decoded from the SPN/FMI on the monitor.',
    readCodes: 'Fault codes appear on the cab monitor. A code written as two numbers (for example 100-1 or 100 1) is an SPN and FMI: use the SPN/FMI decoder.',
  },
  {
    brand: 'SANY',
    machines: ['Excavators', 'Wheel loaders', 'Truck cranes', 'Concrete pumps', 'Motor graders'],
    enginesSeen: ['Cummins', 'Isuzu', 'Mitsubishi'],
    examples: [
      { model: 'SY215C excavator', engine: 'Cummins QSB6.7, 6.7 L (129 kW at 2,200 rpm for the LC version)', note: 'Older SY205C/SY215C catalogues describe a Mitsubishi engine: read the plate on your machine.', source: 'SANY America SY215C spec sheet', url: 'https://www.sanyamerica.com/wp-content/uploads/2019/02/HEXPS22SY215C001-SY215C-4pg-spec-sheet_lr.pdf' },
    ],
    machineCodes: 'SANY monitor codes (P engine, H hydraulics, E electrical) are in the code search where sourced.',
    readCodes: 'The monitor shows the fault list from the main menu. Note the letter and number together: the letter tells you the system.',
  },
  {
    brand: 'LiuGong',
    machines: ['Excavators', 'Wheel loaders', 'Motor graders', 'Bulldozers', 'Skid steers'],
    enginesSeen: ['Cummins', 'Yuchai', 'Weichai'],
    examples: [
      { model: '922F excavator', engine: 'Cummins B6.7 (QSB6.7), 6.7 L, about 116 kW', note: 'Tier 4 Final build for export markets; other markets may differ.', source: 'LiuGong 922F launch coverage and spec listings', url: 'https://www.equipmentworld.com/construction-equipment/article/15287963/liugong-launches-new-excavators-and-wheel-loaders' },
    ],
    machineCodes: 'Only a few LiuGong machine codes are published. Engine faults are read through the engine make.',
    readCodes: 'Read the code on the monitor; an SPN and FMI pair decodes with the J1939 decoder.',
  },
  {
    brand: 'SDLG',
    machines: ['Wheel loaders', 'Excavators', 'Motor graders', 'Road rollers'],
    enginesSeen: ['Weichai', 'Deutz'],
    examples: [
      { model: 'L958F / LG958L wheel loader', engine: 'Weichai WD10G220E21 in many markets; a Deutz engine in others', note: 'The North American LG958L sheet lists a Deutz 7.1 L Tier 3 engine; the EMEA sheet a Weichai WD10.', source: 'SDLG L958F product page and LG958L datasheets', url: 'https://sdlg.com/product/664' },
    ],
    machineCodes: 'No complete SDLG machine-controller list is published. Deutz-engined machines use the Deutz codes in this tool.',
    readCodes: 'Electronic engines show codes on the dash; mechanical-pump engines store none (see below).',
  },
  {
    brand: 'Shantui',
    machines: ['Bulldozers', 'Excavators', 'Wheel loaders', 'Road rollers', 'Motor graders'],
    enginesSeen: ['Weichai', 'Shangchai', 'Cummins'],
    examples: [
      { model: 'SD16 bulldozer', engine: 'Weichai WD10G178E25, 131 kW at 1,850 rpm (some sheets quote 120 kW)', note: 'Also sold with a Shangchai SC11 engine, and with a Cummins in Europe.', source: 'Shantui SD16 catalogue and spec listings', url: 'https://www.lectura-specs.com/en/model/construction-machinery/bulldozers-shantui/sd16-11706279' },
    ],
    machineCodes: 'No Shantui machine-controller code list is published. Many Shantui dozers in Kenya have mechanically governed engines: diagnose with the engine tests.',
    readCodes: 'Check the dash for an engine fault lamp: if there is none and the engine has a mechanical injection pump, there are no codes to read.',
  },
  {
    brand: 'Zoomlion',
    machines: ['Excavators', 'Truck and crawler cranes', 'Concrete pumps', 'Wheel loaders'],
    enginesSeen: ['Cummins', 'Isuzu'],
    examples: [
      { model: 'ZE215E excavator', engine: 'Cummins is the most often quoted engine; not confirmed from an official sheet', note: 'Treat as unconfirmed: read the plate.', source: 'Published spec listings (no official sheet found)', url: 'https://www.lectura-specs.com/en/model/construction-machinery/crawler-excavators-zoomlion/ze215e-11736772' },
    ],
    machineCodes: 'No Zoomlion machine-controller code list is published.',
    readCodes: 'Read the code on the monitor; an SPN and FMI pair decodes with the J1939 decoder.',
  },
  {
    brand: 'Lonking',
    machines: ['Wheel loaders', 'Excavators', 'Forklifts', 'Road rollers'],
    enginesSeen: ['Weichai', 'Yuchai', 'Cummins'],
    examples: [],
    machineCodes: 'No Lonking machine-controller code list is published.',
    readCodes: 'Read the engine plate and use that engine maker\'s codes or the decoder.',
  },
];

/** The method the tool teaches for any machine, Chinese or not. */
export const PLATE_FIRST_STEPS: string[] = [
  'Find the engine data plate (on the valve cover, the block or the timing case). Write down the maker, model and serial number. This beats any brochure: it is the engine actually in your machine.',
  'Is the engine electronic? Look for an engine controller (ECU) box with a large multi-pin plug, and injectors with wires on them. No ECU and a mechanical injection pump means the engine stores no fault codes: go straight to the engine tests (fuel supply, boost, blow-by, compression, smoke).',
  'Electronic engine: read the code from the cab monitor or the engine fault lamp. Two numbers (SPN and FMI) decode with the J1939 decoder on this page; a maker code (P-code, KWP, DTC) is searched under that engine make.',
  'Machine codes (hydraulic pump control, travel, swing, monitor) come from the machine maker, not the engine maker. Search them under the machine brand.',
  'Whatever the code says, confirm with a measurement before replacing a part: the code tells you where to look, the meter or gauge tells you what failed.',
];

/** Engine makers named in Chinese machines, and where their codes are served in this tool. */
export const CHINESE_ENGINE_ROUTES: { engine: string; route: string }[] = [
  { engine: 'Cummins', route: 'Engine codes by make: Cummins (J1939 SPN/FMI).' },
  { engine: 'Isuzu', route: 'Engine codes by make: Isuzu (SPN/FMI with P-code). Older mechanical Isuzu engines (for example the 6BG1 with an in-line pump) store no codes.' },
  { engine: 'Deutz', route: 'Engine codes by make: Deutz (EMR4, EMR L1, MD1), including the EMR4 blink codes.' },
  { engine: 'Mitsubishi', route: 'Engine codes by make: Mitsubishi 4M50 where that engine is fitted; other models through the decoder.' },
  { engine: 'Weichai', route: 'Most electronic Weichai engines report standard SPN/FMI pairs: use the J1939 decoder. Mechanical-pump versions store no codes.' },
  { engine: 'Yuchai', route: 'Most electronic Yuchai engines report standard SPN/FMI pairs: use the J1939 decoder.' },
  { engine: 'Shangchai', route: 'Most electronic Shangchai engines report standard SPN/FMI pairs: use the J1939 decoder.' },
];
