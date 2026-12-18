/**
 * MACHINE FAMILIES, CONTROL UNITS AND ECM DIAGNOSTICS (owner brief, 2026-12-18).
 *
 * Organises what a technician needs around the fault codes already in this
 * tool: which machines a make builds, which control units each machine has,
 * how the engine controller (ECM) is diagnosed, how the older MID/PID/SID
 * codes are read, and which engine makes turn up under which machine makes.
 *
 * Checked before adding (2026-12-18), kept here and never shown on the page
 * (owner rule: no outside sources or company names in the tool):
 *  - John Deere model names: the maker's construction fleet sheets and
 *    brochures (graders 620G-872G, backhoes 310SL/410L/710L, loaders 544K-844K
 *    incl. 724K, dozers 650K-1050K and 850L, excavators G-series).
 *  - John Deere engines: maker spec sheets (2.9 L three-cylinder 106 x 110 mm;
 *    JD14 13.6 L; JD18 18.0 L built on the 13.6 L design).
 *  - Volvo CE: maker past-product pages (G930-G990 graders, 2005-2015;
 *    BL60/BL61/BL70/BL71 backhoes, 2002-2011).
 *  - MID/PID/SID/FMI: SAE J1587 (Feb 2002) Tables 5-7 and PID 194, read from
 *    the standard itself (EmersonEIMS-proposals/j1587-2026-12-18/j1587.txt).
 *  - Engine makes per machine make: maker spec sheets and trade reports; where
 *    no maker-level pairing was found the row says so instead of guessing.
 */

// ---------------------------------------------------------------- ECM diagnostics

export interface EcmFault { area: string; causes: string; symptoms: string }

/** The fault areas an engine controller watches, what usually causes them and what the operator sees. */
export const ECM_FAULT_AREAS: readonly EcmFault[] = [
  { area: 'Low fuel supply pressure', causes: 'Blocked filters, failing lift or supply pump, air leak on the suction side, leaking injector return', symptoms: 'Hard starting, loss of power under load, engine stops' },
  { area: 'ECM power supply', causes: 'Weak batteries, failed main relay, loose or corroded ground, blown fuse', symptoms: 'No start, the ECM drops out and the engine stops for no clear reason' },
  { area: 'Wiring harness', causes: 'Chafed or broken wires, corrosion in plugs, vibration, water ingress, short circuits', symptoms: 'Codes that come and go, often when the machine is working or warm' },
  { area: 'Injectors', causes: 'Solenoid open or shorted, wiring to the injector, worn or sticking nozzle', symptoms: 'Misfire, smoke, knocking, high fuel use' },
  { area: 'Crankshaft speed sensor', causes: 'Damaged sensor, wrong air gap, broken wire, damaged timing ring', symptoms: 'Cranks but will not start (no speed signal to the ECM)' },
  { area: 'Camshaft position sensor', causes: 'Damaged sensor or wiring, signal out of step with the crank sensor', symptoms: 'Long cranking, rough running' },
  { area: 'Overheating', causes: 'Blocked radiator, failed thermostat or water pump, low coolant, slipping fan', symptoms: 'Power derate, then protective shutdown' },
  { area: 'Low oil pressure', causes: 'Low oil, wrong grade, worn pump or bearings, blocked pickup, or a failed sender', symptoms: 'Warning, derate or protective shutdown' },
  { area: 'Turbocharger and boost', causes: 'Boost leak, failed actuator or wastegate, damaged turbo, blocked air filter', symptoms: 'Low power, black smoke' },
  { area: 'CAN bus (controller network)', causes: 'Damaged network wiring, missing termination resistor, a failed controller', symptoms: 'Many codes at once from different controllers, dashboard goes blank' },
  { area: 'Water in fuel', causes: 'Contaminated fuel, separator not drained or not working', symptoms: 'Rough running, injector and pump damage' },
  { area: 'EGR system (where fitted)', causes: 'Carbon build-up, stuck valve, failed actuator or cooler', symptoms: 'Low power, smoke' },
  { area: 'DPF (where fitted)', causes: 'Soot overload, regeneration interrupted or not possible', symptoms: 'Derate, regeneration warnings' },
  { area: 'DEF (diesel exhaust fluid) and SCR (where fitted)', causes: 'Contaminated or frozen fluid, failed dosing pump, NOx or quality sensor', symptoms: 'Emission warning, then power restriction' },
  { area: 'ECM internal fault', causes: 'Water or heat damage, voltage spike, wrong or corrupted software', symptoms: 'No communication with a scanner, erratic operation' },
];

export interface LiveCheck { reading: string; why: string }

/** Live data to compare, not only the stored codes. */
export const LIVE_DATA_CHECKS: readonly LiveCheck[] = [
  { reading: 'Engine speed while cranking', why: 'Proves the crank speed signal reaches the ECM. Zero rpm while the starter turns points to the crank sensor or its wiring.' },
  { reading: 'Fuel rail pressure: actual against requested', why: 'Actual well below requested is a supply, pump or leakage problem; a good match rules the fuel system in.' },
  { reading: 'Battery voltage while cranking', why: 'A deep voltage drop while cranking can reset the ECM and stop the start: check the batteries and cables before the engine.' },
  { reading: 'Engine oil pressure', why: 'Compare with a mechanical gauge before blaming the engine: a sender fault shows the same as a real low pressure.' },
  { reading: 'Coolant temperature', why: 'Compare with a contact thermometer on the outlet; tells a sensor fault from real overheating.' },
  { reading: 'Boost pressure: actual against requested', why: 'Low actual boost points to leaks, the actuator or the turbo itself.' },
  { reading: 'Injector correction or balance values (where shown)', why: 'One cylinder far from the others shows the weak or leaking injector.' },
  { reading: 'Crank and cam signals in step', why: 'A sync fault shows a slipped ring, wrong sensor or wiring fault.' },
  { reading: 'Throttle position', why: 'Confirms the pedal or hand throttle signal moves smoothly from idle to full.' },
  { reading: 'Engine load percentage', why: 'Shows whether the machine is simply overloaded.' },
  { reading: 'DPF soot load (where fitted)', why: 'High soot explains a derate and tells you a regeneration is due.' },
  { reading: 'Engine hours', why: 'For service planning and warranty records.' },
  { reading: 'Active and stored codes', why: 'Stored codes show the fault history; repeats point to the root cause.' },
  { reading: 'Derate status', why: 'Shows which fault the ECM is protecting the engine against.' },
];

/** What damages an engine controller. */
export const ECM_KILLERS: readonly string[] = [
  'Water and moisture getting into the controller or its plugs.',
  'Corroded pins in the controller connectors.',
  'Over-voltage, for example from a charging fault or a loose battery terminal while running.',
  'Batteries connected the wrong way round (reverse polarity).',
  'Wrong jump-starting: wrong polarity, or a 24 V machine jumped from a running 24 V source with poor cables.',
  'Welding on the machine without disconnecting the batteries and the controller plugs as the maker instructs.',
  'Damaged power and ground circuits.',
  'Heat and vibration where the controller is mounted.',
  'A shorted injector or solenoid that burns out the driver circuit inside the controller.',
  'Wrong, interrupted or corrupted software loading.',
  'Short circuits in sensors and actuators powered by the controller.',
];

export const ECM_REPLACE_RULE =
  'Do not replace the ECM until its supply voltage, grounds, wiring, 5 V sensor supplies and network have been measured and found good. Most "ECM faults" are a wiring, connector or sensor fault.';

/** The EmersonEIMS procedure, in order. */
export const ECM_PROCEDURE: readonly string[] = [
  'Identify the machine model, serial number (PIN) and the engine model from the plates.',
  'Connect a scanner that supports this machine.',
  'Scan every controller on the machine, not only the engine.',
  'Record (photograph) all active and stored codes before clearing anything.',
  'Measure battery voltage, ECM supply and grounds.',
  'Inspect the harnesses and connectors at the controllers and the sensors named in the codes.',
  'Compare live data (see the table above).',
  'Carry out the maker\'s component tests where the scanner supports them.',
  'Find and fix the root cause.',
  'Clear the codes that are fixed.',
  'Test the machine under load in a controlled way.',
  'Scan again and issue a written diagnostic report.',
];

export const ECM_SAFETY: readonly string[] = [
  'Real low oil pressure, severe overheating or a critical shutdown warning: stop the engine safely and find the cause before running it again.',
  'Never loosen a high-pressure common-rail fuel line while the system is under pressure: wait the time the maker gives after shutdown. A fine diesel jet can pierce skin.',
];

/** Worked reading of one John Deere code (the record itself is in the engine codes). */
export const JD_EXAMPLE = {
  code: '000110.03',
  spn: 'SPN 110: engine coolant temperature',
  fmi: 'FMI 3: voltage above normal (signal high)',
  causes: ['Temperature sensor unplugged', 'Open circuit in the signal or ground wire', 'Damaged harness', 'Failed sensor'],
  note: 'A signal-high temperature code is an electrical fault in the sensor circuit. It does not mean the engine is overheating; an engine that is really hot sets SPN 110 with FMI 15, 16 or 0 (slightly, moderately or extremely high).',
};

// ---------------------------------------------------------------- control units on a machine

export interface Controller { unit: string; issues: string }

/** Besides the engine controller, a modern machine has these. */
export const MACHINE_CONTROLLERS: readonly Controller[] = [
  { unit: 'Engine controller (ECM / ECU)', issues: 'Starting, injection, power loss, derate' },
  { unit: 'Transmission controller', issues: 'Gear shifting, clutch solenoids, calibration after repair' },
  { unit: 'Hydraulic controller', issues: 'Pressure sensors, proportional solenoids, slow or weak functions' },
  { unit: 'Vehicle (machine) controller', issues: 'Machine functions, interlocks, operator inputs' },
  { unit: 'Instrument cluster / monitor', issues: 'Display faults, lost messages from other controllers' },
  { unit: 'Steering controller', issues: 'Steering sensors and electro-hydraulic steering' },
  { unit: 'PTO controller (tractors)', issues: 'PTO engagement and speed' },
  { unit: 'Aftertreatment controller', issues: 'DPF, SCR and DEF faults' },
  { unit: 'CAN bus network', issues: 'Communication between all the controllers above' },
];

// ---------------------------------------------------------------- John Deere

export interface MachineRange { kind: string; models: string[]; systems: string[] }

export const JOHN_DEERE_RANGES: readonly MachineRange[] = [
  { kind: 'Motor graders', models: ['620G', '670G', '672G (six-wheel drive)', '770G', '772G (six-wheel drive)', '872G (six-wheel drive)'], systems: ['Engine controller', 'Transmission', 'Blade control', 'Hydraulics', 'Articulation and steering'] },
  { kind: 'Backhoe loaders', models: ['310K (earlier series)', '310L', '310SL', '310SL HL', '410L', '710L'], systems: ['Fuel injection', 'Transmission solenoids', 'Hydraulic pressure (PCLS)', 'Forward/reverse control', 'Engine sensors'] },
  { kind: 'Farm tractors', models: ['5E', '5M', '6M', '6R', '7R', '8R', '9R series'], systems: ['Engine controller', 'PTO', 'Transmission', 'Electronic hitch', 'Hydraulics and ISOBUS implement communication'] },
  { kind: 'Combine harvesters', models: ['S660', 'S670', 'S680', 'S770', 'S780', 'S790', 'X9 1000', 'X9 1100'], systems: ['Engine controller', 'Header control', 'Threshing (rotor) control', 'Grain loss sensors', 'Rotor speed and unloading'] },
  { kind: 'Excavators', models: ['130G', '210G', '250G', '350G', '470G'], systems: ['Engine management', 'Hydraulic pump control', 'Swing', 'Travel motors', 'Electronic throttle'] },
  { kind: 'Wheel loaders', models: ['544K', '624K', '644K', '724K', '844K'], systems: ['Engine controller', 'Transmission pressure', 'Hydraulic control', 'Bucket positioning', 'Brakes'] },
  { kind: 'Crawler dozers', models: ['650K', '700K', '750K', '850L', '1050K'], systems: ['Engine controller', 'Hydrostatic transmission', 'Track speed sensors', 'Blade control', 'Hydraulic pumps'] },
  { kind: 'Generator sets and industrial engines', models: ['PowerTech 2.9 L, 4.5 L, 6.8 L, 9.0 L and 13.5 L'], systems: ['Fuel injection', 'Speed governing', 'Start and stop', 'Engine protection', 'Communication with the genset controller'] },
];

export interface EngineFamily { family: string; litres: string; uses: string; codes: string }

export const JOHN_DEERE_ENGINES: readonly EngineFamily[] = [
  { family: '3029 (PowerTech 2.9 L)', litres: '2.9 L, three cylinders', uses: 'Compact machines, utility tractors (5E), small gensets', codes: 'Electronic versions report SPN/FMI: use the J1939 decoder' },
  { family: '4045 (PowerTech 4.5 L)', litres: '4.5 L, four cylinders', uses: 'Backhoes, tractors, loaders, gensets', codes: 'In the engine codes (PowerTech E 4.5 L and 6.8 L)' },
  { family: '6068 (PowerTech 6.8 L)', litres: '6.8 L, six cylinders', uses: 'Tractors, graders, loaders, gensets', codes: 'In the engine codes (PowerTech E 4.5 L and 6.8 L)' },
  { family: '6090 (PowerTech 9.0 L)', litres: '9.0 L, six cylinders', uses: 'Large tractors, graders, excavators, combines', codes: 'In the engine codes (PowerTech Plus 9.0 L)' },
  { family: '6135 (PowerTech 13.5 L)', litres: '13.5 L, six cylinders', uses: 'Heavy machines, large tractors, combines, gensets', codes: 'In the engine codes (PowerTech 13.5 L)' },
  { family: 'JD14', litres: '13.6 L, six cylinders', uses: 'Newer high-horsepower tractors, combines and industrial use', codes: 'Reports SPN/FMI: use the J1939 decoder' },
  { family: 'JD18', litres: '18.0 L, built on the 13.6 L design', uses: 'Selected high-horsepower machines', codes: 'Reports SPN/FMI: use the J1939 decoder' },
];

/** Which control systems each machine type has (Y = yes, S = on selected models, - = no). */
export const JD_COVERAGE_MATRIX: { system: string; grader: string; backhoe: string; tractor: string; combine: string }[] = [
  { system: 'Engine controller', grader: 'Y', backhoe: 'Y', tractor: 'Y', combine: 'Y' },
  { system: 'Fuel injection', grader: 'Y', backhoe: 'Y', tractor: 'Y', combine: 'Y' },
  { system: 'CAN bus', grader: 'Y', backhoe: 'Y', tractor: 'Y', combine: 'Y' },
  { system: 'Transmission', grader: 'Y', backhoe: 'Y', tractor: 'Y', combine: 'Y' },
  { system: 'Hydraulics', grader: 'Y', backhoe: 'Y', tractor: 'Y', combine: 'Y' },
  { system: 'Blade control', grader: 'Y', backhoe: '-', tractor: '-', combine: '-' },
  { system: 'Articulation control', grader: 'Y', backhoe: '-', tractor: 'S', combine: '-' },
  { system: 'Backhoe control', grader: '-', backhoe: 'Y', tractor: '-', combine: '-' },
  { system: 'PTO control', grader: '-', backhoe: '-', tractor: 'Y', combine: '-' },
  { system: 'Electronic hitch', grader: '-', backhoe: '-', tractor: 'Y', combine: '-' },
  { system: 'Harvesting, threshing and grain monitoring', grader: '-', backhoe: '-', tractor: '-', combine: 'Y' },
  { system: 'Emission control (DPF/SCR)', grader: 'S', backhoe: 'S', tractor: 'S', combine: 'S' },
];

// ---------------------------------------------------------------- Volvo CE

export const VOLVO_RANGES: readonly MachineRange[] = [
  { kind: 'Excavators', models: ['EC140', 'EC210', 'EC220', 'EC300', 'EC480', 'EC750'], systems: ['Engine (E-ECU)', 'Hydraulic pump control', 'Swing and travel', 'Joystick calibration'] },
  { kind: 'Motor graders (past products, built 2005-2015)', models: ['G930', 'G940', 'G946', 'G960', 'G970', 'G976', 'G990'], systems: ['Engine', 'Transmission', 'Blade and articulation'] },
  { kind: 'Wheel loaders', models: ['L60', 'L90', 'L120', 'L150', 'L180', 'L220', 'L350'], systems: ['Engine', 'Transmission (T-ECU)', 'Hydraulics', 'Brakes'] },
  { kind: 'Articulated haulers', models: ['A25', 'A30', 'A35', 'A40', 'A45', 'A60'], systems: ['Engine', 'Transmission (T-ECU)', 'Brakes', 'Dump body hydraulics'] },
  { kind: 'Backhoe loaders (past products, built 2002-2011)', models: ['BL60', 'BL61', 'BL70', 'BL71'], systems: ['Engine', 'Transmission', 'Hydraulics'] },
  { kind: 'Compactors and pavers', models: ['SD and DD series compactors', 'P-series pavers'], systems: ['Engine', 'Vibration control', 'Screed heating and auger/conveyor control'] },
];

export const VOLVO_CONTROL_UNITS: readonly Controller[] = [
  { unit: 'E-ECU', issues: 'Engine control unit: injection, engine protection, engine sensors' },
  { unit: 'V-ECU', issues: 'Vehicle control unit: machine functions, collects and passes on codes' },
  { unit: 'I-ECU', issues: 'Instrument control unit: display and warnings' },
  { unit: 'T-ECU', issues: 'Transmission control unit: shifting, clutches, transmission sensors' },
  { unit: 'ACM', issues: 'Aftertreatment control module: DPF, SCR, DEF' },
  { unit: 'Hydraulic, brake and telematics units', issues: 'Pump and valve control, electronic brakes, remote monitoring (by model)' },
];

// ---------------------------------------------------------------- SAE J1587 MID / PID / SID codes

/** Message identifiers (which controller sent the code), from SAE J1587 Table 5 (Feb 2002). */
export const J1587_MIDS: Readonly<Record<number, string>> = {
  128: 'Engine #1',
  130: 'Transmission',
  136: 'Brakes, power unit',
  140: 'Instrument cluster',
  142: 'Vehicle management system',
  144: 'Cruise control',
  172: 'Off-board diagnostics #1',
  187: 'Vehicle control head unit / vehicle management system #2',
  232: 'Safety restraint system',
};

/** Parameter identifiers met most in fault codes, from SAE J1587 (Feb 2002). */
export const J1587_PIDS: Readonly<Record<number, string>> = {
  84: 'Road speed',
  100: 'Engine oil pressure',
  102: 'Boost pressure',
  105: 'Intake manifold temperature',
  110: 'Engine coolant temperature',
  111: 'Coolant level',
  127: 'Transmission oil pressure',
  168: 'Battery potential (voltage)',
  177: 'Transmission #1 oil temperature',
  190: 'Engine speed',
};

/** Common subsystem identifiers (SIDs 151-255 are shared by all controllers), from SAE J1587 Table 6. */
export const J1587_COMMON_SIDS: Readonly<Record<number, string>> = {
  151: 'System diagnostic code #1 (maker-defined)',
  152: 'System diagnostic code #2 (maker-defined)',
  153: 'System diagnostic code #3 (maker-defined)',
  154: 'System diagnostic code #4 (maker-defined)',
  155: 'System diagnostic code #5 (maker-defined)',
  207: 'Battery #1 temperature',
  208: 'Battery #2 temperature',
  209: 'Start enable device #2',
  210: 'Oil temperature sensor',
  211: 'Sensor supply voltage #2 (+5 V DC)',
  212: 'Sensor supply voltage #1 (+5 V DC)',
  213: 'PLC data link',
  214: 'ECU backup battery',
  216: 'Other ECUs have reported fault codes affecting operation',
  218: 'ECM main relay',
  219: 'Start signal indicator',
  222: 'Protect lamp',
  226: 'Transmission neutral switch',
  230: 'Idle validation switch',
};

/** J1587 failure mode identifiers 0-15 (Table 7). Note 14 and 15 differ from J1939. */
export const J1587_FMIS: readonly string[] = [
  'Data valid but above normal operational range',
  'Data valid but below normal operational range',
  'Data erratic, intermittent or incorrect',
  'Voltage above normal or shorted high',
  'Voltage below normal or shorted low',
  'Current below normal or open circuit',
  'Current above normal or grounded circuit',
  'Mechanical system not responding properly',
  'Abnormal frequency, pulse width or period',
  'Abnormal update rate',
  'Abnormal rate of change',
  'Failure mode not identifiable',
  'Bad intelligent device or component',
  'Out of calibration',
  'Special instructions (see the maker\'s troubleshooting manual)',
  'Reserved for future assignment',
];

export const J1587_FORMAT: readonly { part: string; meaning: string }[] = [
  { part: 'MID', meaning: 'Message identifier: which controller reports the fault (128 engine, 130 transmission, 140 instrument cluster, 187 vehicle unit).' },
  { part: 'PID', meaning: 'Parameter identifier: a measured value has a fault (100 oil pressure, 110 coolant temperature, 127 transmission oil pressure).' },
  { part: 'SID', meaning: 'Subsystem identifier: a component with no measured value has a fault (an injector, a solenoid, a sensor supply). SIDs 1-150 depend on the MID; SIDs 151-255 are common to every controller.' },
  { part: 'PPID / PSID', meaning: 'Proprietary PID / proprietary SID: numbers defined by the machine maker, not by the standard. Their meaning is only in that maker\'s code list; the same number means different things on different makes.' },
  { part: 'FMI', meaning: 'Failure mode identifier 0-15: how it failed. In the code byte the FMI is bits 4-1; bit 5 says whether the number before it is a SID (1) or a PID (0).' },
  { part: 'SPN / DTC', meaning: 'Newer machines report J1939 SPN + FMI instead. J1939 kept the J1587 PID numbers for its first SPNs, so PID 100 and SPN 100 are both engine oil pressure, and PID 110 and SPN 110 both coolant temperature.' },
];

export interface J1587Decode { mid: string; item: string; fmi: string; known: boolean; note: string }

/** Decode MID + PID/SID + FMI to words. `kind` is 'PID' or 'SID'. */
export function decodeJ1587(mid: number, kind: 'PID' | 'SID', num: number, fmi: number): J1587Decode {
  const m = J1587_MIDS[mid] ?? (mid >= 128 && mid <= 255 ? `MID ${mid} (not in the common list)` : `MID ${mid} (outside the J1587 range 128-255)`);
  let item: string | undefined;
  let note = '';
  if (kind === 'PID') item = J1587_PIDS[num];
  else if (num >= 151) item = J1587_COMMON_SIDS[num];
  else note = 'SIDs 1-150 are assigned per controller: look this one up in the code list for that MID and machine.';
  if (kind === 'SID' && num >= 151 && num <= 155) note = 'A maker-defined system code: the meaning is in the maker\'s troubleshooting manual (usually reported with FMI 14).';
  const f = fmi >= 0 && fmi <= 15 ? `FMI ${fmi}: ${J1587_FMIS[fmi]}` : `FMI ${fmi} is outside 0-15 (J1587 uses 4 bits)`;
  return { mid: m, item: item ? `${kind} ${num}: ${item}` : `${kind} ${num}`, fmi: f, known: !!item, note };
}

/** The example from the brief, decoded by the standard's own tables. */
export const VOLVO_EXAMPLE = {
  code: 'MID 187 PID 127 FMI 1',
  reading: 'Vehicle unit reports transmission oil pressure valid but below the normal operating range.',
  causes: ['Low transmission oil level', 'Wrong oil grade', 'Worn or failing transmission pump', 'Blocked filter or suction strainer', 'Internal leakage (seals, clutch packs)', 'Failed pressure sensor (prove it with a gauge)'],
  risk: 'Running on low transmission oil pressure slips the clutches and damages gears and bearings: stop and check before working on.',
};

// ---------------------------------------------------------------- makes and their engines

export interface MakeEngines { make: string; origin: string; engines: string }

/** Engine makes found across each machine make's range. Indicative only: the engine plate decides. */
export const MAKE_ENGINE_MAKES: readonly MakeEngines[] = [
  { make: 'John Deere', origin: 'USA', engines: 'John Deere PowerTech, JD14, JD18' },
  { make: 'Caterpillar', origin: 'USA', engines: 'Caterpillar; Perkins on smaller machines' },
  { make: 'Komatsu', origin: 'Japan', engines: 'Komatsu; Cummins on some machines' },
  { make: 'Volvo CE', origin: 'Sweden', engines: 'Volvo; Deutz on smaller machines' },
  { make: 'JCB', origin: 'UK', engines: 'JCB, Perkins; Kohler on compact machines' },
  { make: 'New Holland', origin: 'Italy / USA', engines: 'FPT; Shibaura on compact tractors' },
  { make: 'CASE', origin: 'USA', engines: 'FPT; Cummins on some machines' },
  { make: 'Hitachi', origin: 'Japan', engines: 'Isuzu; Yanmar on minis; Cummins on some large machines' },
  { make: 'Kobelco', origin: 'Japan', engines: 'Hino; Yanmar and Isuzu on some markets\' builds' },
  { make: 'Hyundai', origin: 'South Korea', engines: 'Cummins on many excavators' },
  { make: 'Develon (Doosan)', origin: 'South Korea', engines: 'Doosan; Perkins and Scania on some models' },
  { make: 'XCMG', origin: 'China', engines: 'Isuzu, Cummins, Weichai, Shangchai' },
  { make: 'SANY', origin: 'China', engines: 'Cummins, Isuzu, Mitsubishi' },
  { make: 'LiuGong', origin: 'China', engines: 'Cummins, Yuchai, Weichai' },
  { make: 'SDLG', origin: 'China', engines: 'Weichai, Deutz' },
  { make: 'Shantui', origin: 'China', engines: 'Weichai, Shangchai, Cummins' },
  { make: 'Zoomlion', origin: 'China', engines: 'Cummins, Isuzu' },
  { make: 'Lonking', origin: 'China', engines: 'Weichai, Yuchai, Cummins' },
  { make: 'LOVOL', origin: 'China', engines: 'Weichai (parent group), Doosan on some tractors' },
  { make: 'XGMA', origin: 'China', engines: 'No maker-level pairing confirmed: read the engine plate' },
  { make: 'Sunward', origin: 'China', engines: 'No maker-level pairing confirmed: read the engine plate' },
  { make: 'Foton', origin: 'China', engines: 'No maker-level pairing confirmed: read the engine plate' },
];

/** Faults shared by every make with an electronic engine and controllers. */
export const SHARED_FAULTS: readonly { fault: string; where: string }[] = [
  { fault: 'ECM power supply and battery voltage', where: 'All electronic machines' },
  { fault: 'Oil pressure and overheating', where: 'All engines' },
  { fault: 'Fuel pressure', where: 'Electronic fuel systems (common rail, unit injectors)' },
  { fault: 'Injector circuits', where: 'Electronic injection' },
  { fault: 'Crank and cam sensors', where: 'Electronic engines' },
  { fault: 'Boost pressure', where: 'Engines with boost monitoring' },
  { fault: 'CAN bus communication', where: 'Machines with networked controllers' },
  { fault: 'Hydraulic pressure sensors', where: 'Electronically monitored hydraulics' },
  { fault: 'Transmission control', where: 'Electronic transmissions' },
  { fault: 'Joystick faults and calibration', where: 'Electronic joysticks' },
  { fault: 'Derate', where: 'Engines with electronic protection' },
  { fault: 'DPF regeneration', where: 'DPF-equipped engines' },
  { fault: 'DEF (diesel exhaust fluid) dosing', where: 'SCR-equipped engines' },
  { fault: 'Controller software', where: 'Programmable controllers' },
];

export const SAME_ENGINE_RULE =
  'Two different machine makes can carry the same engine. An XCMG and a LiuGong loader with the same Cummins engine read the same engine codes, and the engine maker\'s service tool reads that engine whatever badge is on the machine. It does not read the machine\'s own transmission, hydraulic or body controllers: those need the machine maker\'s codes.';

// ---------------------------------------------------------------- machine kinds and diagnostic tools

/** Machine kinds the Oracle covers, with the controllers peculiar to each. */
export const MACHINE_KINDS: readonly { kind: string; special: string }[] = [
  { kind: 'Motor graders', special: 'Blade control, articulation, tandem drive' },
  { kind: 'Excavators', special: 'Pump control, swing, travel, joysticks' },
  { kind: 'Backhoe loaders', special: 'Backhoe and loader hydraulics, shuttle transmission' },
  { kind: 'Bulldozers', special: 'Hydrostatic or powershift drive, blade control' },
  { kind: 'Wheel loaders', special: 'Transmission, ride control, bucket positioning' },
  { kind: 'Farm tractors', special: 'PTO, hitch, ISOBUS implements' },
  { kind: 'Combine harvesters', special: 'Header, rotor or drum, grain loss, unloading' },
  { kind: 'Forage harvesters', special: 'Cutterhead and kernel processor drives, metal detector, feed rollers' },
  { kind: 'Self-propelled sprayers', special: 'Boom height and section control, application-rate controller' },
  { kind: 'Sugarcane harvesters', special: 'Base cutter height, chopper, extractor fans, elevator' },
  { kind: 'Cotton pickers', special: 'Row units, picking drum drives, module building' },
  { kind: 'Dump trucks and articulated haulers', special: 'Transmission, retarder, body tip' },
  { kind: 'Compactors (rollers)', special: 'Vibration frequency and amplitude, drum drive' },
  { kind: 'Asphalt pavers', special: 'Screed heating, auger and conveyor control, levelling' },
  { kind: 'Forklifts and telehandlers', special: 'Mast or boom, load moment, transmission' },
  { kind: 'Mobile cranes', special: 'Load moment indicator, outriggers, slew' },
  { kind: 'Skid steer loaders', special: 'Hydrostatic drive, seat and bar interlocks' },
  { kind: 'Diesel generators', special: 'Governor, genset controller, protection' },
];

/** Tools by type (no product or company names, by owner rule). */
export const DIAG_TOOL_TYPES: readonly { tool: string; use: string }[] = [
  { tool: 'The machine maker\'s own service software', use: 'Every controller on that make: codes, history, live data, component tests and, with authorisation, software loading.' },
  { tool: 'The engine maker\'s service software', use: 'That engine in any machine: engine codes, live data and engine tests.' },
  { tool: 'Multi-brand off-highway and agricultural scanners', use: 'Many makes in one tool: coverage depends on make, model and year; check before relying on it.' },
  { tool: 'J1939 / J1708 data-link adapter with a laptop', use: 'Standard engine codes and live data on any J1939 or J1587 machine.' },
  { tool: 'Digital multimeter and oscilloscope', use: 'Supply, ground, sensor signal and network wiring checks: what proves the fault.' },
];

/**
 * Maker and multi-brand diagnostic software by name (owner 2026-12-18 23:10: "yes", show the product names; this
 * lifts the no-outside-names rule for this table only). Names checked 18 Dec against the makers' own pages:
 * Perkins EST, Deutz SerDia (serdia.deutz.com), CNH EST (caseih.com / newholland.com self-repair), Isuzu IDSS,
 * Yanmar SMARTASSIST-Direct (diagnosis) vs SMARTASSIST-Remote (telematics), JCB ServiceMaster with the DLA interface,
 * Volvo Penta VODIA, Volvo CE Contronic (operator display), CareTrack and ActiveCare Direct (volvoce.com),
 * Jaltest OHW / AGV (jaltest.com). Komatsu: no product name confirmed (KOMTRAX is remote monitoring), so none given.
 */
export const DIAG_SOFTWARE: readonly { maker: string; software: string; use: string }[] = [
  { maker: 'John Deere', software: 'Service ADVISOR', use: 'Maker diagnostics: every controller, fault history, live data, tests' },
  { maker: 'New Holland / CASE / Case IH', software: 'CNH Electronic Service Tool (EST)', use: 'Maker diagnostics over the machine CAN network, with a protocol adapter' },
  { maker: 'Caterpillar', software: 'Cat Electronic Technician (Cat ET)', use: 'Maker diagnostics for Cat engines and machines' },
  { maker: 'Komatsu', software: 'Komatsu dealer service tools', use: 'Maker diagnostics (KOMTRAX is remote monitoring, not a diagnostic tool)' },
  { maker: 'JCB', software: 'JCB ServiceMaster (with the JCB DLA interface)', use: 'Reads and changes data in the machine controllers' },
  { maker: 'Volvo CE', software: 'Tech Tool; VCADS Pro on older models', use: 'Diagnostics, adjustments and supported software loading' },
  { maker: 'Volvo CE', software: 'PROSIS', use: 'Service information and parts' },
  { maker: 'Volvo CE', software: 'MATRIS', use: 'Machine operating history and use analysis' },
  { maker: 'Volvo CE', software: 'Contronic', use: 'The on-board monitoring display and warnings' },
  { maker: 'Volvo CE', software: 'CareTrack; ActiveCare Direct', use: 'Telematics; remote fault analysis and machine health service' },
  { maker: 'Volvo Penta', software: 'VODIA', use: 'Volvo Penta engine diagnostics' },
  { maker: 'Cummins', software: 'INSITE', use: 'Cummins electronic engines in any machine' },
  { maker: 'Perkins', software: 'Perkins EST (Electronic Service Tool)', use: 'Engine codes and live data through the J1939 connector' },
  { maker: 'Deutz', software: 'SerDia', use: 'Commissioning, diagnosis and maintenance of Deutz engines' },
  { maker: 'Yanmar', software: 'SMARTASSIST-Direct', use: 'On-site diagnosis and engine software updates (SMARTASSIST-Remote is telematics)' },
  { maker: 'Isuzu', software: 'Isuzu IDSS', use: 'Isuzu engine diagnostics, DPF regeneration, injector coding' },
  { maker: 'FPT', software: 'FPT diagnostic tools', use: 'FPT engine diagnostics' },
  { maker: 'Many construction and off-highway makes', software: 'Jaltest OHW', use: 'Multi-brand: coverage by make, model and year' },
  { maker: 'Many agricultural makes', software: 'Jaltest AGV', use: 'Multi-brand agricultural: coverage by make, model and year' },
  { maker: 'Many off-highway makes', software: 'TEXA Off-Highway (OHW)', use: 'Multi-brand: coverage by make, model and year' },
];

export const DIAG_SOFTWARE_NOTE = 'Software coverage, licensing, regional availability and the connection adapter must be confirmed for each machine.';

/** What can be built without paid subscriptions, and what cannot (all 12 rows of the owner brief). */
export const CAPABILITY: readonly { item: string; status: string }[] = [
  { item: 'Fault-code meaning (SPN/FMI, maker codes, MID/PID/SID)', status: 'In the Oracle now' },
  { item: 'Guided symptom troubleshooting and tests', status: 'In the Oracle now' },
  { item: 'Fault-code search', status: 'In the Oracle now' },
  { item: 'Diagnostic reports', status: 'In the Oracle now (job records)' },
  { item: 'Maintenance planning', status: 'In the Oracle now (service hours: what is due next)' },
  { item: 'Offline code reference', status: 'In the Oracle now (keep the code pack on the phone)' },
  { item: 'Live J1939 engine data', status: 'Possible with a compatible adapter (machine diagnostic reader on this page)' },
  { item: 'Recording CAN bus data automatically', status: 'Possible with a compatible adapter and logger' },
  { item: 'Maker-specific controller diagnostics', status: 'Needs the maker\'s protocol and checking on a real machine' },
  { item: 'ECM pin-outs', status: 'Only from verified maker documents; not published here without one' },
  { item: 'Component activation and calibration', status: 'Model by model, with the maker\'s access, and proved on the machine' },
  { item: 'ECM flashing (software loading)', status: 'Needs the maker\'s software, the right file for the machine and the maker\'s authorisation' },
];

// ---------------------------------------------------------------- owner brief, completed 2026-12-18 (second pass)

/**
 * Key John Deere SPNs from the brief. Every SPN here is also in the engine codes
 * (lib/plant-oracle/data/engine-codes.json, make "John Deere"); the test checks it.
 * The full meaning depends on the FMI and the engine family: search the code.
 */
export const JD_KEY_SPNS: readonly { spn: string; area: string; check: string }[] = [
  { spn: '000094', area: 'Fuel delivery (low-pressure) pressure', check: 'Fuel filters, lift and supply pump, suction-side air leaks' },
  { spn: '000097', area: 'Water in fuel', check: 'Drain the water separator; check the fuel for contamination; check the sensor' },
  { spn: '000100', area: 'Engine oil pressure', check: 'Oil level and grade, then a mechanical gauge, then the sender' },
  { spn: '000105', area: 'Intake manifold air temperature', check: 'Charge-air cooler (clean and leak-free), intake sensor' },
  { spn: '000107', area: 'Air filter restriction', check: 'Air cleaner elements and the intake pipework' },
  { spn: '000110', area: 'Engine coolant temperature', check: 'Cooling system; the sensor and its wiring (FMI 3/4 = circuit, FMI 0/15/16 = real heat)' },
  { spn: '000111', area: 'Coolant level', check: 'Leaks, then the level sensor' },
  { spn: '000157', area: 'Fuel rail pressure', check: 'High-pressure pump, rail pressure sensor, pressure relief and injector leak-off' },
  { spn: '000158', area: 'ECU power-down / keyswitch circuit', check: 'Keyswitch, main relay, ECU supply and grounds' },
  { spn: '000174', area: 'Fuel temperature', check: 'Fuel return path, low tank level, fuel cooler, sensor' },
  { spn: '000189', area: 'Engine speed derate', check: 'Not a fault on its own: find the code that caused the derate' },
  { spn: '000412', area: 'EGR temperature', check: 'EGR cooler and valve, the temperature sensor' },
  { spn: '000611', area: 'Injector wiring', check: 'Injector harness: shorts to power or to ground' },
  { spn: '000620', area: 'Sensor supply voltage (5 V)', check: 'The 5 V supply circuit: unplug sensors one at a time to find a shorted one' },
  { spn: '000629', area: 'ECU internal or programming error', check: 'ECU supply and grounds first; then the software' },
  { spn: '000636', area: 'Engine position (camshaft) signal', check: 'Cam sensor, its air gap and wiring' },
  { spn: '000637', area: 'Engine timing (crankshaft) signal', check: 'Crank sensor, timing ring, wiring; crank and cam in step' },
  { spn: '000639', area: 'CAN bus communication', check: 'Network wiring, the two termination resistors (about 60 ohms across the pair with power off), each controller' },
  { spn: '000651 to 000656', area: 'Injector, cylinder 1 to 6', check: 'That cylinder\'s injector coil resistance, wiring and connector' },
  { spn: '001079', area: 'Sensor supply voltage 1', check: 'Sensor reference circuit; a shorted sensor on that supply' },
  { spn: '001569', area: 'Engine derate (protection)', check: 'Find the initiating fault in the other active codes' },
];

/** The two John Deere divisions in the brief. */
export const JD_DIVISIONS: readonly { division: string; machines: string[] }[] = [
  { division: 'Construction and heavy plant', machines: ['Motor graders', 'Backhoe loaders', 'Excavators', 'Wheel loaders', 'Bulldozers', 'Articulated dump trucks', 'Skid steer loaders'] },
  { division: 'Agricultural machinery', machines: ['Tractors', 'Combine harvesters', 'Forage harvesters', 'Self-propelled sprayers', 'Sugarcane harvesters', 'Cotton pickers'] },
];

export const JD_SCOPE_NOTE =
  'The engine codes are engine-level. Each machine category also needs its own controller codes, wiring diagrams, ECM pin-outs, sensor values, hydraulic and transmission checks and step-by-step procedures, built only from verified maker manuals: those are added category by category as the manuals are verified.';

/** Volvo ranges beyond construction equipment (brief: industrial generators and heavy trucks). */
export const VOLVO_OTHER_RANGES: readonly MachineRange[] = [
  { kind: 'Generator sets and industrial engines (Volvo Penta)', models: ['Volvo Penta industrial diesel engines (TAD series)'], systems: ['Engine controller', 'Speed governing', 'Engine protection', 'Communication with the genset controller'] },
  { kind: 'Heavy trucks (Volvo Trucks)', models: ['FM', 'FMX', 'FH', 'FH16'], systems: ['Engine', 'Automated gearbox', 'Electronic brakes', 'Aftertreatment (DPF, SCR)', 'Instrument cluster'] },
];

export const VOLVO_COVERAGE_NOTE = 'Coverage includes older and discontinued Volvo models that are still working, not only current ones.';

/** Common Volvo machine faults (all 16 from the brief). */
export const VOLVO_COMMON_FAULTS: readonly string[] = [
  'Engine cranks but will not start.',
  'Fuel rail pressure too low or unstable.',
  'Injector electrical and mechanical faults.',
  'ECM communication failure.',
  'Hydraulic pump pressure out of range.',
  'Slow excavator movements.',
  'Swing motor and travel control faults.',
  'Transmission slipping or not engaging.',
  'Engine derate and loss of power.',
  'Joystick calibration faults.',
  'Engine overheating.',
  'Turbo boost pressure faults.',
  'Wiring harness and sensor faults.',
  'DPF, SCR and DEF (diesel exhaust fluid) faults.',
  'Electronic brake faults.',
  'Instrument cluster communication failure.',
];

/** The other 18 of the 40 machine makes in the brief (the first 22 are in MAKE_ENGINE_MAKES). */
export const MORE_MAKE_ENGINE_MAKES: readonly MakeEngines[] = [
  { make: 'Kubota', origin: 'Japan', engines: 'Kubota' },
  { make: 'Yanmar', origin: 'Japan', engines: 'Yanmar' },
  { make: 'Hino', origin: 'Japan', engines: 'Hino' },
  { make: 'YTO', origin: 'China', engines: 'YTO\'s own engines on many models; Cummins, Weichai and others on some' },
  { make: 'Liebherr', origin: 'Germany / Switzerland', engines: 'Liebherr\'s own diesel engines on many machines; other makes on some' },
  { make: 'Terex', origin: 'USA / UK', engines: 'By product line: Caterpillar, Scania or Deutz on mobile crushers and screens' },
  { make: 'Bobcat', origin: 'USA', engines: 'Bobcat (Doosan-built) on newer loaders; Kubota on older loaders and some small machines' },
  { make: 'Manitou', origin: 'France', engines: 'Deutz or Perkins, by model' },
  { make: 'Massey Ferguson', origin: 'UK / USA', engines: 'AGCO Power on larger tractors; Perkins on older tractors' },
  { make: 'Fendt', origin: 'Germany', engines: 'AGCO Power; MAN on the 1000 Vario; Deutz on older 700 Vario' },
  { make: 'Valtra', origin: 'Finland', engines: 'AGCO Power' },
  { make: 'Claas', origin: 'Germany', engines: 'Combines: Mercedes-Benz / MTU or MAN (Caterpillar on older North American combines); tractors: FPT, John Deere on older' },
  { make: 'Mahindra', origin: 'India', engines: 'Mahindra\'s own engines on most tractors' },
  { make: 'SAME', origin: 'Italy', engines: 'The maker group\'s own engines' },
  { make: 'BOMAG', origin: 'Germany', engines: 'Deutz or Cummins, by model' },
  { make: 'Dynapac', origin: 'Sweden', engines: 'Cummins on many rollers' },
  { make: 'Wirtgen', origin: 'Germany', engines: 'John Deere on many milling machines; read the plate on others' },
  { make: 'Bell', origin: 'South Africa', engines: 'Mercedes-Benz / MTU on articulated dump trucks' },
];

/** The 16 engine makes in the brief, and what this tool holds for each. */
export const ENGINE_MAKE_COVERAGE: readonly { engine: string; status: string; heldInEngineCodes: boolean }[] = [
  { engine: 'Cummins', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Deutz', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'John Deere PowerTech', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Isuzu', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Yanmar', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Kubota', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Mitsubishi', status: 'Maker codes held (search above)', heldInEngineCodes: true },
  { engine: 'Volvo Penta', status: 'Display alarms in the Marine Oracle; SPN/FMI decoded here', heldInEngineCodes: false },
  { engine: 'Perkins', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'Caterpillar', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'FPT', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'Weichai', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'Yuchai', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'Shangchai', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'Scania', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
  { engine: 'MAN', status: 'SPN/FMI decoded here; the maker\'s own list is not held yet', heldInEngineCodes: false },
];

/** Engine makes in the engine codes beyond the brief's 16. */
export const ENGINE_MAKES_ALSO_HELD = ['Hino', 'Mercedes-Benz / MTU'];

/** The 22 Heavy Plant Oracle features in the brief, and where each one is on this page. */
export const ORACLE_FEATURES: readonly { feature: string; where: string; anchor?: string }[] = [
  { feature: 'Machine make and model identification', where: 'Plate reader', anchor: '#plate-reader' },
  { feature: 'Engine make identification', where: 'Plate reader and "Start at the engine plate"', anchor: '#plate-reader' },
  { feature: 'ECM and ECU fault-code databases', where: 'Engine fault codes by make', anchor: '#engine-makes' },
  { feature: 'SPN/FMI and maker code interpretation', where: 'Common engine codes: SPN and FMI', anchor: '#common-codes' },
  { feature: 'Fault-code cross-referencing', where: 'Code search', anchor: '#code-search' },
  { feature: 'Guided symptom troubleshooting', where: 'Most-asked machine problems; What is the machine doing?', anchor: '#common-problems' },
  { feature: 'ECM pin-out diagrams', where: 'Not published: only from verified maker documents' },
  { feature: 'Wiring schematics', where: 'Machine electrical drawings', anchor: '#machine-electrical-drawings' },
  { feature: 'Hydraulic schematics', where: 'Hydraulic illustrations and simulator', anchor: '#illustrations' },
  { feature: 'CAN bus diagnostics', where: 'Machine diagnostic reader', anchor: '#machine-reader' },
  { feature: 'Injector and fuel system diagnostics', where: 'Common-rail fuel drawing', anchor: '#drawing-common-rail-fuel' },
  { feature: 'Sensor checks (voltage and resistance)', where: 'Sensor circuits drawing', anchor: '#drawing-sensor-circuits' },
  { feature: 'Transmission and solenoid diagnostics', where: 'Workshop manual; loader transmission pressure test', anchor: '#workshop-manual' },
  { feature: 'Mechanical troubleshooting', where: 'Workshop manual', anchor: '#workshop-manual' },
  { feature: 'Component location illustrations', where: '3D drawings', anchor: '#drawings-3d' },
  { feature: 'Spare parts identification', where: 'Parts and part numbers; parts register', anchor: '#parts' },
  { feature: 'Preventive maintenance schedules', where: 'Service hours: what is due next', anchor: '#service-log' },
  { feature: 'Repair quotations and costing', where: 'Request a quotation (cost and turnaround confirmed before work starts)', anchor: '#contact-section' },
  { feature: 'Digital job cards', where: 'Job records', anchor: '#job-records' },
  { feature: 'Technical inspection reports', where: 'Job records', anchor: '#job-records' },
  { feature: 'Machine service history', where: 'Job records and service hours', anchor: '#job-records' },
  { feature: 'Offline diagnostic reference', where: 'Code search: keep the code pack on the phone', anchor: '#code-search' },
];

/** EmersonEIMS heavy plant and ECM diagnostic services (owner brief 2026-12-18). */
export const EIMS_ECM_SERVICES: readonly string[] = [
  'ECM and ECU diagnostics',
  'CAN bus troubleshooting',
  'Engine wiring harness repairs',
  'Fuel injection system diagnostics',
  'Hydraulic electronic diagnostics',
  'Transmission electronic diagnostics',
  'Sensor testing and replacement',
  'Engine derate investigation',
  'ECM programming and calibration, using the maker\'s authorised tools and procedures',
  'Preventive maintenance and machine health assessments',
];

export const EIMS_ECM_SERVICE_MAKES = ['John Deere', 'Caterpillar', 'Komatsu', 'JCB', 'Volvo', 'Cummins', 'Perkins', 'SANY', 'XCMG', 'LiuGong'];

/** Labels of the ECM architecture drawing (kept here so the test can check them). */
export const ECM_ARCH = {
  power: ['Batteries', 'Main relay and fuse', 'Ground'],
  inputs: ['Crankshaft speed sensor', 'Camshaft position sensor', 'Coolant temperature', 'Oil pressure', 'Fuel rail pressure', 'Boost pressure and intake temperature', 'Throttle position', 'Water-in-fuel sensor'],
  outputs: ['Injectors (one per cylinder)', 'Fuel pump metering valve', 'Turbo actuator', 'EGR valve (where fitted)', 'DEF dosing (where fitted)', 'Warning lamps'],
  network: ['Transmission controller', 'Hydraulic controller', 'Instrument cluster', 'Machine controller', 'Aftertreatment controller', 'Diagnostic connector'],
};
