/**
 * Plant & Equipment Oracle: diagnostic engine (2026-12-11).
 *
 * One module, used by the browser console AND by the server route
 * /api/plant-oracle/diagnose, so both always give the same answer.
 *
 * RULES FOR EVERY LIMIT HERE
 * - A fixed limit is used only where independent published sources agree
 *   (cited in SOURCES, by id, on every finding).
 * - Everything machine-specific (relief pressure, cycle times, pump rating,
 *   engine oil pressure, coolant alarm) is compared with the value the
 *   technician reads from THAT machine's manual. With no manual value, the
 *   status is "check" and the finding says what to look up. Nothing is guessed.
 * - Status labels, never percentages of confidence.
 */
export const PLANT_DIAG_VERSION = 'plant-diag 1.1.0 (2026-12-11)';

export type Status = 'normal' | 'watch' | 'fault' | 'check' | 'invalid';

export interface Source { id: string; title: string; url: string }
export const SOURCES: Source[] = [
  { id: 'ml-overheat', title: 'Machinery Lubrication (B. Casey): Solving Hydraulic System Overheating Problems', url: 'https://www.machinerylubrication.com/Articles/Print/680' },
  { id: 'ml-casedrain', title: 'Machinery Lubrication: Case Drain Leakage From Hydrostatic Transmissions', url: 'https://www.machinerylubrication.com/Articles/Print/636' },
  { id: 'pm-casedrain', title: 'Power & Motion: Case Drain Monitoring, part of a healthy recipe to reduce downtime', url: 'https://www.powermotiontech.com/sensors-software/maintenance/article/21883463/case-drain-monitoring-part-of-a-healthy-recipe-to-reduce-downtime' },
  { id: 'ml-ve', title: 'Machinery Lubrication (B. Casey): Determining Hydraulic Pump Condition Using Volumetric Efficiency', url: 'https://www.machinerylubrication.com/Articles/Print/659' },
  { id: 'bci-load', title: 'Battery load test (BCI method): half the CCA rating for 15 s, minimum voltage by temperature (as published by Motor Age / Tire Review / battery tester makers)', url: 'https://www.tirereview.com/the-ins-and-outs-of-battery-testing-and-service/' },
  { id: 'manual', title: "The machine's own service manual (the value the technician enters)", url: '' },
];

export interface Finding {
  testId: string;
  title: string;
  status: Status;
  /** The result in words, with the numbers used. */
  result: string;
  /** Why this status: the rule applied. */
  basis: string;
  sources: string[];
  /** Likely causes, most likely first, for watch / fault. */
  causes: string[];
  /** What to do or test next. */
  next: string;
}

type Num = number | null | undefined;
const ok = (x: Num): x is number => typeof x === 'number' && Number.isFinite(x);
const r = (x: number, d = 1) => { const v = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d); return v === '-0' || /^-0\.0+$/.test(v) ? v.slice(1) : v; };
/** Comparisons tolerate float noise (4.4 against 4.0 is +10.000000000000009 %). */
const EPS = 1e-9;

// ------------------------------------------------------------------ measurement tests

export interface FieldDef { key: string; label: string; unit: string; required: boolean; hint?: string; choices?: string[] }
export interface TestDef { id: string; title: string; system: 'Hydraulic' | 'Engine' | 'Electrical' | 'Travel'; principle: string; how: string; fields: FieldDef[] }

export const TESTS: TestDef[] = [
  {
    id: 'oil-temp', title: 'Hydraulic oil temperature', system: 'Hydraulic',
    principle: 'All power the hydraulic system does not turn into work becomes heat: P (kW) = pressure (bar) × flow (L/min) ÷ 600 for every flow that drops in pressure without doing work (relief valves, internal leakage). Hot oil thins, leaks faster, and above about 82 °C damages most seal compounds and ages the oil quickly.',
    how: 'After at least 30 minutes of normal work, read the tank temperature with the machine gauge or an infrared thermometer on the tank wall near the oil level.',
    fields: [
      { key: 'tempC', label: 'Oil temperature', unit: '°C', required: true },
      { key: 'manualMaxC', label: "Manual's maximum (if stated)", unit: '°C', required: false },
    ],
  },
  {
    id: 'case-drain', title: 'Pump or motor case drain flow', system: 'Hydraulic',
    principle: 'Piston pumps and motors leak a little oil past pistons and port plate into the case on purpose (lubrication). As parts wear, that leakage grows, and the case drain flow shows it before performance drops.',
    how: 'At normal oil temperature, put a flow meter in the case drain line (no restriction), run the pump at rated speed and working pressure, and read the flow.',
    fields: [
      { key: 'drainLpm', label: 'Case drain flow', unit: 'L/min', required: true },
      { key: 'maxFlowLpm', label: 'Maximum pump flow (rating)', unit: 'L/min', required: true },
      { key: 'type', label: 'Pump type', unit: '', required: true, choices: ['piston', 'vane'] },
    ],
  },
  {
    id: 'pump-ve', title: 'Pump flow test (volumetric efficiency)', system: 'Hydraulic',
    principle: 'Theoretical flow = displacement × speed (L/min = cc/rev × rpm ÷ 1000). Volumetric efficiency = measured flow ÷ theoretical flow. Internal leakage rises with pressure and with thinner (hotter) oil, so the pressure and temperature of the test are stated with the result.',
    how: 'Flow meter on the pump outlet, pump at FULL displacement and rated speed, loaded to working pressure, oil at normal temperature. Read flow, pressure, speed.',
    fields: [
      { key: 'flowLpm', label: 'Measured flow', unit: 'L/min', required: true },
      { key: 'dispCc', label: 'Pump displacement', unit: 'cc/rev', required: true },
      { key: 'rpm', label: 'Pump speed during test', unit: 'rpm', required: true },
      { key: 'pressureBar', label: 'Test pressure', unit: 'bar', required: false },
      { key: 'minVePct', label: "Manufacturer's minimum efficiency (if stated)", unit: '%', required: false },
    ],
  },
  {
    id: 'relief', title: 'Main (or circuit) relief pressure', system: 'Hydraulic',
    principle: 'The relief valve sets the highest pressure, and so the force, the circuit can make. Low pressure means weak digging or lifting; high pressure overloads hoses, pumps and structure.',
    how: 'Gauge at the test port named in the manual, oil at normal temperature, engine at the speed the manual gives; hold the function against its stop (briefly) and read the pressure.',
    fields: [
      { key: 'measuredBar', label: 'Measured pressure', unit: 'bar', required: true },
      { key: 'specBar', label: "Manual's setting", unit: 'bar', required: true },
      { key: 'tolBar', label: "Manual's tolerance (±)", unit: 'bar', required: false },
    ],
  },
  {
    id: 'cycle', title: 'Cycle time of one function', system: 'Hydraulic',
    principle: 'Actuator speed is flow ÷ area, so a slow cycle means less flow reached that actuator. Slow on every function points to the shared supply (engine speed, pump, pilot); slow on one points to that circuit.',
    how: 'Oil at normal temperature, engine at rated speed, empty bucket; time the full stroke as the manual describes (e.g. boom raise from ground to full height). Average three runs.',
    fields: [
      { key: 'function', label: 'Function', unit: '', required: true, hint: 'e.g. boom raise' },
      { key: 'measuredS', label: 'Measured time (average)', unit: 's', required: true },
      { key: 'specS', label: "Manual's time", unit: 's', required: true },
      { key: 'tolPct', label: "Manual's tolerance (+)", unit: '%', required: false },
    ],
  },
  {
    id: 'battery', title: 'Battery load test (each 12 V battery)', system: 'Electrical',
    principle: 'A battery can show a normal voltage at rest and still collapse when the starter draws hundreds of amps. The load test draws half the battery\'s CCA rating for 15 seconds; a good, fully charged battery stays above a minimum voltage that depends on its temperature.',
    how: 'Charge fully first. On a 24 V machine, test each 12 V battery on its own. Load at half the CCA rating for 15 s and read the voltage at the end.',
    fields: [
      { key: 'volts', label: 'Voltage at 15 s', unit: 'V', required: true },
      { key: 'tempC', label: 'Battery temperature', unit: '°C', required: true },
    ],
  },
  {
    id: 'oil-pressure', title: 'Engine oil pressure', system: 'Engine',
    principle: 'Oil pressure is the resistance to the oil pump\'s flow through the bearings. Worn bearings, thin or diluted oil, a weak pump or a stuck relief lower it.',
    how: 'Mechanical gauge at the engine test port (not only the dash gauge), engine hot, at the speed the manual gives (idle and rated).',
    fields: [
      { key: 'measuredBar', label: 'Measured pressure', unit: 'bar', required: true },
      { key: 'minBar', label: "Manual's minimum at that speed", unit: 'bar', required: true },
    ],
  },
  {
    id: 'coolant', title: 'Engine coolant temperature', system: 'Engine',
    principle: 'The thermostat holds the engine at its working temperature; above the alarm limit the radiator, fan, pump or coolant cannot carry the heat away.',
    how: 'Read at the engine outlet (gauge, ECM value or infrared on the thermostat housing) after normal work.',
    fields: [
      { key: 'tempC', label: 'Coolant temperature', unit: '°C', required: true },
      { key: 'alarmC', label: "Manual's high-temperature alarm", unit: '°C', required: true },
    ],
  },
  {
    id: 'boost', title: 'Turbo boost pressure', system: 'Engine',
    principle: 'The turbocharger packs air into the cylinders so more fuel can burn cleanly. Low boost means less air: power falls and the engine smokes black. Boost only builds under load, so it is measured at full load, never at no-load high idle.',
    how: 'Gauge or service-tool reading at the intake manifold, engine hot, at rated speed under full load (for example a stall or a loaded lift, as the manual describes).',
    fields: [
      { key: 'measuredBar', label: 'Measured boost (gauge)', unit: 'bar', required: true },
      { key: 'minBar', label: "Manual's minimum boost at that condition", unit: 'bar', required: true },
      { key: 'maxBar', label: "Manual's maximum boost (if given)", unit: 'bar', required: false },
    ],
  },
  {
    id: 'fuel-supply', title: 'Fuel supply (low-pressure) pressure', system: 'Engine',
    principle: 'The lift or transfer pump must keep the high-pressure pump full. Blocked filters, air leaks or a weak lift pump lower the supply pressure, and the engine loses power under load or stalls.',
    how: 'Gauge in the low-pressure line after the filters (the test port the manual gives), engine at the speed and load the manual states.',
    fields: [
      { key: 'measuredBar', label: 'Measured supply pressure', unit: 'bar', required: true },
      { key: 'minBar', label: "Manual's minimum supply pressure", unit: 'bar', required: true },
    ],
  },
  {
    id: 'blow-by', title: 'Crankcase blow-by', system: 'Engine',
    principle: 'Some combustion gas always leaks past the piston rings into the crankcase. As rings, pistons and liners wear, the leak grows. Blow-by measured the same way on the same engine over time is one of the best wear trends.',
    how: 'Blow-by meter on the breather outlet (or crankcase pressure at the dipstick tube), engine hot, at the speed and load the manual gives.',
    fields: [
      { key: 'measured', label: 'Measured blow-by', unit: 'L/min', required: true },
      { key: 'maxAllowed', label: "Manual's maximum (or the engine's new value × the manual's wear factor)", unit: 'L/min', required: true },
    ],
  },
  {
    id: 'compression', title: 'Cylinder compression', system: 'Engine',
    principle: 'Each cylinder must hold pressure on the compression stroke. One low cylinder points to a valve, ring or head-gasket fault in that cylinder; all low together points to general wear or the wrong cranking speed.',
    how: 'Remove the injectors (or glow plugs) as the manual describes, disable fuel, crank at full battery and read each cylinder on a diesel compression gauge. Enter the readings separated by commas.',
    fields: [
      { key: 'readings', label: 'Readings, cylinder 1 first (bar, comma separated)', unit: '', required: true, hint: 'e.g. 28, 29, 27.5, 28' },
      { key: 'minBar', label: "Manual's minimum", unit: 'bar', required: true },
      { key: 'maxSpreadBar', label: "Manual's largest allowed difference between cylinders (if given)", unit: 'bar', required: false },
    ],
  },
];

/** BCI load-test minimum voltage by battery temperature, rows as published in °F with their usual °C pairs
 *  (70 °F / 21 °C … 0 °F / −18 °C). The next colder row is used, which is the conservative side. */
export const LOAD_TEST_TABLE: Array<{ f: number; c: number; v: number }> = [
  { f: 70, c: 21, v: 9.6 }, { f: 60, c: 16, v: 9.5 }, { f: 50, c: 10, v: 9.4 }, { f: 40, c: 4, v: 9.3 }, { f: 30, c: -1, v: 9.1 }, { f: 20, c: -7, v: 8.9 }, { f: 10, c: -12, v: 8.7 }, { f: 0, c: -18, v: 8.5 },
];
export function loadTestMinimum(tempC: number): { v: number; rowF: number } | null {
  const row = LOAD_TEST_TABLE.find((x) => tempC >= x.c);
  return row ? { v: row.v, rowF: row.f } : null; // null below −18 °C: outside the published table
}

const num = (v: unknown): Num => (v === '' || v === null || v === undefined ? undefined : typeof v === 'number' ? v : Number(String(v).replace(',', '.')));

/** Runs one measurement test. Inputs are strings or numbers keyed by field key. */
export function evaluate(testId: string, input: Record<string, unknown>): Finding {
  const t = TESTS.find((x) => x.id === testId);
  if (!t) return { testId, title: testId, status: 'invalid', result: 'Unknown test.', basis: '', sources: [], causes: [], next: '' };
  const f = (k: string) => num(input[k]);
  const base = { testId, title: t.title };
  const bad = (msg: string): Finding => ({ ...base, status: 'invalid', result: msg, basis: 'The readings cannot be used as entered.', sources: [], causes: [], next: 'Check the readings and units, then run the test again.' });
  for (const fd of t.fields) {
    if (fd.choices) { if (fd.required && !fd.choices.includes(String(input[fd.key] ?? ''))) return bad(`Choose the ${fd.label.toLowerCase()}.`); continue; }
    if (fd.unit === '' ) { if (fd.required && !String(input[fd.key] ?? '').trim()) return bad(`Enter the ${fd.label.toLowerCase()}.`); continue; }
    const v = f(fd.key);
    if (fd.required && !ok(v)) return bad(`Enter the ${fd.label.toLowerCase()} (${fd.unit}).`);
    if (v !== undefined && !ok(v)) return bad(`${fd.label} is not a number.`);
  }

  switch (testId) {
    case 'oil-temp': {
      const tC = f('tempC') as number, man = f('manualMaxC');
      if (tC < -40 || tC > 200) return bad('An oil temperature outside −40…200 °C is not a plausible reading.');
      const limit = ok(man) ? Math.min(man, 82) : 82;
      if (tC >= limit) return { ...base, status: 'fault', result: `${r(tC)} °C, at or above ${r(limit)} °C.`, basis: ok(man) && man < 82 ? "Above the manual's maximum." : 'Above 82 °C, where most seal compounds are damaged and oil ages quickly.', sources: ok(man) ? ['ml-overheat', 'manual'] : ['ml-overheat'],
        causes: ['Cooler blocked by dust or debris, or fan / fan drive slow', 'Oil flowing over a relief valve for long periods (functions held against stops, relief set low)', 'Worn pump or motors leaking internally (heat = pressure × leakage flow)', 'Low oil level, or wrong (too thin) oil'],
        next: 'Follow the guided test "Hydraulic oil overheating"; run the case drain test on the main pump.' };
      return { ...base, status: 'normal', result: `${r(tC)} °C.`, basis: `Below ${r(limit)} °C${ok(man) ? " (the lower of 82 °C and the manual's maximum)" : ''}.`, sources: ok(man) ? ['ml-overheat', 'manual'] : ['ml-overheat'], causes: [], next: 'No action for temperature. If the oil is hot to the touch at idle, check again after work.' };
    }
    case 'case-drain': {
      const d = f('drainLpm') as number, q = f('maxFlowLpm') as number, type = String(input.type);
      if (d < 0 || q <= 0) return bad('Flows must be positive.');
      if (d >= q) return bad('Case drain flow cannot be as large as the pump flow: check the meter and units.');
      const pct = (100 * d) / q, normalMax = type === 'vane' ? 5 : 3;
      const result = `${r(d, 2)} L/min of ${r(q)} L/min = ${r(pct, 1)} % of maximum flow (${type} pump).`;
      const src = ['ml-casedrain', 'pm-casedrain'];
      if (pct >= 10 - EPS) return { ...base, status: 'fault', result, basis: 'At or above 10 % of maximum flow, the point at which the pump is due for replacement.', sources: src,
        causes: ['Worn pistons and bores, slipper pads or port plate', 'Scored valve plate from contaminated oil'], next: 'Confirm with the pump flow test, check oil cleanliness (the wear came from somewhere), and plan an overhaul or replacement.' };
      if (pct > normalMax + EPS) return { ...base, status: 'watch', result, basis: `Above the ${normalMax} % typical of a healthy ${type} pump, below the 10 % replacement point.`, sources: src,
        causes: ['Wear in progress', 'Reading taken with hot oil or a restricted drain line'], next: 'Record it and test again at the next service at the same temperature and pressure; a rising trend means wear.' };
      return { ...base, status: 'normal', result, basis: `Within the ${type === 'vane' ? 'up to 5 %' : '1–3 %'} typical of a healthy ${type} pump.`, sources: src, causes: [], next: 'Keep this reading as the baseline for later tests.' };
    }
    case 'pump-ve': {
      const qm = f('flowLpm') as number, vg = f('dispCc') as number, n = f('rpm') as number, p = f('pressureBar'), min = f('minVePct');
      if (qm <= 0 || vg <= 0 || n <= 0) return bad('Flow, displacement and speed must be positive.');
      const qth = (vg * n) / 1000, ve = (100 * qm) / qth;
      const result = `Theoretical ${r(vg)} cc × ${r(n, 0)} rpm ÷ 1000 = ${r(qth, 1)} L/min; measured ${r(qm, 1)} L/min → volumetric efficiency ${r(ve, 1)} %${ok(p) ? ` at ${r(p, 0)} bar` : ''}.`;
      if (ve > 102) return bad(`${result} Above 100 %: the speed, displacement or flow reading is wrong.`);
      if (!ok(min)) return { ...base, status: 'check', result, basis: 'There is no universal pass mark: it depends on the pump and the test pressure. Compare with the manufacturer\'s figure, or with this pump\'s own earlier test at the same pressure and temperature.', sources: ['ml-ve'], causes: [], next: "Enter the manufacturer's minimum from the pump or machine manual." };
      if (ve >= min - EPS) return { ...base, status: 'normal', result, basis: `At or above the manufacturer's ${r(min)} %.`, sources: ['ml-ve', 'manual'], causes: [], next: 'Pump delivers its flow: look elsewhere (relief, regulator, valves, actuators).' };
      return { ...base, status: 'fault', result, basis: `Below the manufacturer's ${r(min)} %.`, sources: ['ml-ve', 'manual'],
        causes: ['Internal wear (confirm with the case drain test)', 'Test not at full displacement or rated speed (that alone lowers the figure)', 'Hot or wrong-grade oil'], next: 'Repeat at full displacement and rated speed if not already; then run the case drain test before condemning the pump.' };
    }
    case 'relief': {
      const m = f('measuredBar') as number, s = f('specBar') as number, tol = f('tolBar');
      if (m < 0 || s <= 0) return bad('Pressures must be positive.');
      const dev = m - s, result = `${r(m, 0)} bar against ${r(s, 0)} bar set (${dev >= 0 ? '+' : ''}${r(dev, 0)} bar, ${r((100 * dev) / s, 1)} %).`;
      if (!ok(tol)) return { ...base, status: 'check', result, basis: 'The pass band comes from the manual.', sources: ['manual'], causes: [], next: "Enter the manual's tolerance." };
      if (Math.abs(dev) <= tol + EPS) return { ...base, status: 'normal', result, basis: `Within ±${r(tol, 0)} bar.`, sources: ['manual'], causes: [], next: 'Relief is right; if the machine is still weak, run the pump flow test.' };
      if (dev < 0) return { ...base, status: 'fault', result, basis: `More than ${r(tol, 0)} bar low.`, sources: ['manual'],
        causes: ['Relief valve set low, or its seat/poppet leaking', 'Pump unable to build pressure (worn)', 'A leaking circuit relief or spool on the circuit tested'], next: 'Isolate the pump from the valve (flow meter test with its own loading valve): if the pump reaches pressure, the relief or valve is at fault.' };
      return { ...base, status: 'fault', result, basis: `More than ${r(tol, 0)} bar high: overloads hoses, pump and structure.`, sources: ['manual'],
        causes: ['Relief valve set high or stuck'], next: 'Stop using the function at full load; reset the relief to the manual value with the correct procedure.' };
    }
    case 'cycle': {
      const m = f('measuredS') as number, s = f('specS') as number, tol = f('tolPct');
      if (m <= 0 || s <= 0) return bad('Times must be positive.');
      const pct = (100 * (m - s)) / s, name = String(input.function).trim();
      const result = `${name}: ${r(m, 1)} s against ${r(s, 1)} s (${pct >= 0 ? '+' : ''}${r(pct, 1)} %). Flow reaching it is about ${r((100 * s) / m, 0)} % of the specified flow.`;
      if (!ok(tol)) return { ...base, status: 'check', result, basis: 'The allowed difference comes from the manual.', sources: ['manual'], causes: [], next: "Enter the manual's tolerance." };
      if (pct <= tol + EPS) return { ...base, status: 'normal', result, basis: `Within +${r(tol, 0)} %.`, sources: ['manual'], causes: [], next: 'No action for this function.' };
      return { ...base, status: 'fault', result, basis: `Slower than the manual allows (+${r(tol, 0)} %).`, sources: ['manual'],
        causes: ['If every function is slow: engine below rated speed, pump wear, pilot pressure low, pump regulator', 'If only this function: its cylinder or motor leaking, its spool or port relief, a restricted hose'], next: 'Time the other functions. All slow → guided test "All functions slow". One slow → guided test "One function slow or drifting".' };
    }
    case 'battery': {
      const v = f('volts') as number, tC = f('tempC') as number;
      if (v <= 0 || v > 16) return bad('A 12 V battery under load reads between 0 and 16 V; test each 12 V battery on its own.');
      const lim = loadTestMinimum(tC);
      if (!lim) return { ...base, status: 'check', result: `${r(v, 2)} V at ${r(tC)} °C.`, basis: 'Below −18 °C (0 °F) the published table ends.', sources: ['bci-load'], causes: [], next: 'Warm the battery and test again.' };
      const row = LOAD_TEST_TABLE.find((x) => x.f === lim.rowF)!;
      const result = `${r(v, 2)} V after 15 s at half CCA, battery at ${r(tC)} °C (table row ${row.f} °F / ${row.c} °C: minimum ${lim.v.toFixed(1)} V).`;
      if (v >= lim.v - EPS) return { ...base, status: 'normal', result, basis: `At or above ${lim.v} V.`, sources: ['bci-load'], causes: [], next: 'Battery passes. If cranking is still slow, measure the voltage drop on the positive and negative cables while cranking.' };
      return { ...base, status: 'fault', result, basis: `Below ${lim.v} V.`, sources: ['bci-load'],
        causes: ['Battery not fully charged before the test', 'Sulphated or failed cells'], next: 'Charge fully and repeat. A fully charged battery that fails again should be replaced.' };
    }
    case 'oil-pressure': {
      const m = f('measuredBar') as number, min = f('minBar') as number;
      if (m < 0 || min <= 0) return bad('Pressures must be positive.');
      const result = `${r(m, 2)} bar against a minimum of ${r(min, 2)} bar.`;
      if (m >= min) return { ...base, status: 'normal', result, basis: "At or above the manual's minimum.", sources: ['manual'], causes: [], next: 'If the dash shows low pressure but the gauge does not, check the sender and wiring.' };
      return { ...base, status: 'fault', result, basis: "Below the manual's minimum: stop the engine to avoid bearing damage.", sources: ['manual'],
        causes: ['Low oil level, or oil diluted by fuel or coolant (check smell and colour)', 'Blocked oil filter or pickup screen', 'Worn main or rod bearings, worn oil pump, stuck pressure relief'], next: 'Check level and oil condition, take an oil sample, then the mechanical checks the manual lists.' };
    }
    case 'coolant': {
      const tC = f('tempC') as number, a = f('alarmC') as number;
      const result = `${r(tC)} °C against the ${r(a)} °C alarm.`;
      if (tC < a) return { ...base, status: 'normal', result, basis: 'Below the alarm limit.', sources: ['manual'], causes: [], next: 'No action.' };
      return { ...base, status: 'fault', result, basis: 'At or above the alarm limit.', sources: ['manual'],
        causes: ['Radiator core blocked (dust is common on site machines)', 'Fan belt slack or fan drive fault', 'Low coolant or a leak; head gasket leaking gas into coolant', 'Thermostat stuck closed, water pump worn'], next: 'Let it cool before opening anything. Clean the core, check belt, coolant level and thermostat.' };
    }
    case 'boost': {
      const m = f('measuredBar') as number, min = f('minBar') as number, max = f('maxBar');
      if (m < 0 || min <= 0) return bad('Boost readings must be positive (gauge pressure).');
      if (ok(max) && max <= min) return bad('The maximum must be above the minimum.');
      const result = `${r(m, 2)} bar against a minimum of ${r(min, 2)} bar${ok(max) ? ` and a maximum of ${r(max, 2)} bar` : ''}.`;
      if (ok(max) && m > max + EPS) return { ...base, status: 'fault', result, basis: "Above the manual's maximum (overboost).", sources: ['manual'],
        causes: ['Wastegate stuck closed or its actuator line blocked', 'Variable-geometry turbo stuck (check codes)', 'Wrong gauge point or a faulty sensor'], next: 'Check the wastegate or VGT actuator as the manual describes; compare the gauge with the ECM value.' };
      if (m >= min - EPS) return { ...base, status: 'normal', result, basis: "Within the manual's range at that condition.", sources: ['manual'], causes: [], next: 'If power is still low, test the fuel supply and compression.' };
      return { ...base, status: 'fault', result, basis: "Below the manual's minimum: the engine is short of air.", sources: ['manual'],
        causes: ['Blocked air filter or intake (check the restriction indicator)', 'Boost leak: split hose, loose clamp, cracked charge-air cooler', 'Wastegate stuck open', 'Turbo damaged (shaft play, damaged wheels), or an exhaust leak before the turbo', 'Low fuel delivery (less exhaust energy)'],
        next: 'Check the intake first, then pressure-test the charge-air system for leaks, then inspect the turbo.' };
    }
    case 'fuel-supply': {
      const m = f('measuredBar') as number, min = f('minBar') as number;
      if (m < 0 || min <= 0) return bad('Pressures must be positive.');
      const result = `${r(m, 2)} bar against a minimum of ${r(min, 2)} bar.`;
      if (m >= min - EPS) return { ...base, status: 'normal', result, basis: "At or above the manual's minimum.", sources: ['manual'], causes: [], next: 'Supply is fine; if the fault remains, the high-pressure side or injectors need a specialist test.' };
      return { ...base, status: 'fault', result, basis: "Below the manual's minimum: the high-pressure pump is being starved.", sources: ['manual'],
        causes: ['Blocked fuel filters or tank pickup screen', 'Air drawn in at a loose fitting, cracked line or filter seal', 'Weak lift or transfer pump', 'Collapsed suction hose, tank vent blocked'], next: 'Change the filters, check for air (clear line or bubbles at the bleed screw), then test the lift pump.' };
    }
    case 'blow-by': {
      const m = f('measured') as number, max = f('maxAllowed') as number;
      if (m < 0 || max <= 0) return bad('Blow-by must be positive.');
      const pct = (m / max) * 100;
      const result = `${r(m, 1)} L/min, ${r(pct, 0)} % of the ${r(max, 1)} L/min limit.`;
      if (m <= max + EPS) return { ...base, status: 'normal', result, basis: "Within the manual's limit. Record it: the trend over time matters more than one reading.", sources: ['manual'], causes: [], next: 'Repeat at the next service under the same conditions and compare.' };
      return { ...base, status: 'fault', result, basis: "Above the manual's limit: worn rings, pistons or liners.", sources: ['manual'],
        causes: ['Worn or stuck piston rings (dust ingestion is the usual cause on site machines)', 'Glazed or worn liners', 'Turbo seal or compressor leaking into the crankcase', 'Air compressor (if fitted) passing'], next: 'Check the air intake for dust entry, take an oil sample (silicon and wear metals), then a compression test.' };
    }
    case 'compression': {
      const raw = String(input.readings ?? '');
      const vals = raw.split(/[,;\s]+/).filter(Boolean).map((x) => (/^\d+(\.\d+)?$/.test(x) ? Number(x) : NaN));
      if (vals.length < 1 || vals.length > 20 || vals.some((v) => !Number.isFinite(v) || v < 0)) return bad('Enter one reading per cylinder, separated by commas (up to 20).');
      const min = f('minBar') as number, spread = f('maxSpreadBar');
      if (min <= 0) return bad("Enter the manual's minimum.");
      const lo = Math.min(...vals), hi = Math.max(...vals), d = hi - lo;
      const low = vals.map((v, i) => ({ v, c: i + 1 })).filter((x) => x.v < min - EPS);
      const result = `Cylinders ${vals.map((v, i) => `${i + 1}: ${r(v, 1)}`).join(', ')} bar. Lowest ${r(lo, 1)}, highest ${r(hi, 1)}, difference ${r(d, 1)} bar; minimum ${r(min, 1)} bar.`;
      if (low.length === vals.length && vals.length > 1) return { ...base, status: 'fault', result, basis: "Every cylinder is below the manual's minimum.", sources: ['manual'],
        causes: ['Cranking speed too low (weak battery or starter) — check before blaming the engine', 'General ring and liner wear', 'Wrong gauge adapter or a leaking gauge'], next: 'Confirm the cranking speed the manual asks for, then repeat; if still low, measure blow-by.' };
      if (low.length) return { ...base, status: 'fault', result, basis: `Cylinder${low.length > 1 ? 's' : ''} ${low.map((x) => x.c).join(', ')} below the manual's minimum.`, sources: ['manual'],
        causes: ['Burnt or sticking valve, or valve clearance too tight', 'Broken or stuck rings in that cylinder', 'Head gasket leaking (check between two adjacent low cylinders)'], next: 'Add a little engine oil to the low cylinder and re-test: if it rises, rings; if not, valves or gasket. A leak-down test confirms.' };
      if (ok(spread) && d > spread + EPS) return { ...base, status: 'fault', result, basis: `The difference between cylinders (${r(d, 1)} bar) is more than the manual's ${r(spread, 1)} bar.`, sources: ['manual'],
        causes: ['A valve or ring fault starting in the lowest cylinder'], next: 'Re-test the lowest cylinder with a little oil added; check its valve clearance.' };
      if (!ok(spread)) return { ...base, status: 'check', result, basis: "Every cylinder meets the minimum. Without the manual's allowed difference the evenness cannot be judged here.", sources: ['manual'], causes: [], next: "Enter the manual's allowed difference between cylinders to finish the check." };
      return { ...base, status: 'normal', result, basis: "Every cylinder meets the minimum and the difference is within the manual's limit.", sources: ['manual'], causes: [], next: 'No action.' };
    }
  }
  return bad('Unknown test.');
}

// ------------------------------------------------------------------ guided troubleshooting

export interface Conclusion { finding: string; causes: string[]; action: string }
export interface TreeOption { label: string; next?: string; conclusion?: Conclusion }
export interface TreeNode { id: string; ask: string; how: string; testId?: string; options: TreeOption[] }
export interface Tree { id: string; title: string; symptom: string; safety: string; nodes: TreeNode[] }

const SAFE_HYD = 'Lower all attachments to the ground, stop the engine and relieve pressure (operate the controls with the key on, engine off, as the manual describes) before opening any hydraulic line. Hydraulic oil under pressure can penetrate skin.';
const SAFE_ENG = 'Keep clear of the fan and belts. Disable starting before working on the starter circuit. Never open a hot radiator cap.';

export const TREES: Tree[] = [
  {
    id: 'all-slow', title: 'All hydraulic functions slow or weak', symptom: 'Every function is slow, or the machine lacks power digging and lifting.', safety: SAFE_HYD,
    nodes: [
      { id: 'rpm', ask: 'Does the engine reach its rated speed under load?', how: 'Full throttle, stall a function briefly against its stop and read the tacho or ECM speed. Pump flow is proportional to pump speed, so a slow engine makes slow hydraulics.', options: [
        { label: 'No, speed drops below rated', conclusion: { finding: 'Engine problem first, not hydraulics.', causes: ['Fuel restriction (filters, water separator), air in fuel', 'Air intake restriction', 'Engine derate from an active fault code', 'Pump power setting asking more than the engine can give (regulator)'], action: 'Read active fault codes (search them above), then fuel and air checks; re-test the hydraulics after.' } },
        { label: 'Yes, it holds rated speed', next: 'temp' }] },
      { id: 'temp', ask: 'Is the hydraulic oil temperature normal?', how: 'Run the "Hydraulic oil temperature" test.', testId: 'oil-temp', options: [
        { label: 'Hot (fault)', conclusion: { finding: 'Overheated oil thins and leaks: fix the heat first.', causes: ['See the guided test "Hydraulic oil overheating"'], action: 'Run "Hydraulic oil overheating", then repeat this test.' } },
        { label: 'Normal', next: 'oil' }] },
      { id: 'oil', ask: 'Is the oil level correct and the oil clear?', how: 'Machine in the service position the manual gives (often boom and arm positions matter). Look at the sight glass and a sample in a clear jar.', options: [
        { label: 'Level low', conclusion: { finding: 'Low oil starves the pump.', causes: ['External leak'], action: 'Top up with the specified oil and find the leak.' } },
        { label: 'Foamy (air) or milky (water)', conclusion: { finding: 'Aerated or wet oil.', causes: ['Air drawn in on the suction side (loose clamp, cracked suction hose, low level)', 'Water ingress (breather, washing, cooler leak)'], action: 'Fix the suction leak; change the oil if milky and find the water source.' } },
        { label: 'Level and oil look right', next: 'relief' }] },
      { id: 'relief', ask: 'Is the main relief pressure right?', how: 'Run the "Main relief pressure" test with the manual\'s setting.', testId: 'relief', options: [
        { label: 'Low', next: 'pump' },
        { label: 'Right', next: 'pump2' },
        { label: 'High', conclusion: { finding: 'Relief set high: does not explain slow functions but is unsafe.', causes: ['Relief misset or stuck'], action: 'Reset to the manual value, then continue with the pump flow test.' } }] },
      { id: 'pump', ask: 'Does the pump deliver its flow at working pressure?', how: 'Run the "Pump flow test" with a flow meter, isolating the pump from the main valve.', testId: 'pump-ve', options: [
        { label: 'Below the manufacturer\'s figure', conclusion: { finding: 'Pump worn.', causes: ['Internal wear (confirm with the case drain test)'], action: 'Run the case drain test, check oil cleanliness, plan pump overhaul.' } },
        { label: 'Meets it', conclusion: { finding: 'Pump good, pressure low at the valve: the relief valve.', causes: ['Main relief set low or leaking at its seat'], action: 'Clean or replace the relief cartridge and set it to the manual value.' } }] },
      { id: 'pump2', ask: 'Does the pump deliver its flow at working pressure?', how: 'Run the "Pump flow test".', testId: 'pump-ve', options: [
        { label: 'Below the manufacturer\'s figure', conclusion: { finding: 'Pump worn or its regulator holding it at low displacement.', causes: ['Pump wear', 'Regulator / power control or its pressure signals out of adjustment'], action: 'Case drain test for wear; check regulator settings and pilot signals as the manual describes.' } },
        { label: 'Meets it', conclusion: { finding: 'Supply is good: the loss is downstream.', causes: ['Pilot pressure low (pilot-operated valves do not open fully)', 'Main control valve spools sticking'], action: 'Measure pilot pressure against the manual; time each function to find the slow ones.' } }] },
    ],
  },
  {
    id: 'one-slow', title: 'One function slow, weak or drifting', symptom: 'One cylinder or motor is slow, weak, or creeps down with the lever in neutral, while the others work normally.', safety: SAFE_HYD,
    nodes: [
      { id: 'kind', ask: 'What does the function do?', how: 'Because the other functions are normal, the pump and engine are fine: the fault is in this circuit.', options: [
        { label: 'Drifts (creeps) with the lever in neutral', next: 'bypass' },
        { label: 'Slow or weak', next: 'time' }] },
      { id: 'bypass', ask: 'Does the cylinder pass oil across its piston seal (bypass test)?', how: 'Drive the cylinder to the end of its stroke and hold it there. With pressure relieved, disconnect the hose on the side NOT being pressurised and cap the hose (not the cylinder port). Pressurise the other side: oil flowing steadily from the open cylinder port means the piston seal leaks.', options: [
        { label: 'Oil flows from the open port', conclusion: { finding: 'Cylinder piston seal leaking.', causes: ['Worn or damaged piston seal, scored barrel'], action: 'Reseal the cylinder; inspect the barrel and rod.' } },
        { label: 'No flow', conclusion: { finding: 'Cylinder sound: the leak is in the valve.', causes: ['Control valve spool or load-holding check leaking', 'Port (circuit) relief or anti-cavitation valve leaking'], action: 'Swap the port reliefs between sections where the manual allows: if the drift moves, the relief is faulty. Otherwise repair the spool section.' } }] },
      { id: 'time', ask: 'How slow is it compared with the manual?', how: 'Run the "Cycle time" test for this function.', testId: 'cycle', options: [
        { label: 'Slow (fault)', next: 'port' },
        { label: 'Within tolerance', conclusion: { finding: 'Speed is right: if it is weak, check its relief.', causes: ['Port relief set low'], action: 'Measure the circuit relief pressure for this function.' } }] },
      { id: 'port', ask: 'Is this circuit\'s relief pressure right?', how: 'Run the "Main (or circuit) relief pressure" test at this function\'s test point.', testId: 'relief', options: [
        { label: 'Low', conclusion: { finding: 'Circuit relief leaking or set low, or the actuator leaking.', causes: ['Port relief', 'Cylinder or motor internal leakage (bypass test / case drain on motors)'], action: 'Swap or reset the relief; bypass-test the cylinder or case-drain-test the motor.' } },
        { label: 'Right', conclusion: { finding: 'Flow is not reaching this function.', causes: ['Spool not shifting fully (pilot pressure to this section, sticking spool)', 'Restricted or collapsed hose', 'Swivel joint leaking (tracked machines: travel and slew-mounted functions)'], action: 'Check pilot pressure at this section and the hoses; time it again after each fix.' } }] },
    ],
  },
  {
    id: 'overheat', title: 'Hydraulic oil overheating', symptom: 'The oil temperature reaches 82 °C or the manual\'s limit, or the warning light comes on.', safety: SAFE_HYD,
    nodes: [
      { id: 'cooler', ask: 'Is the oil cooler clean and the fan turning at full speed?', how: 'Engine off: look through the cooler core towards a light. Engine running hot: confirm the fan is driven (belt, viscous or hydraulic fan drive).', options: [
        { label: 'Core blocked or fan slow', conclusion: { finding: 'Heat is not being removed.', causes: ['Dust packed in the cooler', 'Fan drive fault, fan reversed or damaged'], action: 'Blow the core out from the clean side; repair the fan drive.' } },
        { label: 'Clean, fan right', next: 'relief' }] },
      { id: 'relief', ask: 'Is oil flowing over a relief valve when it should not?', how: 'Every litre over a relief turns into heat: heat (kW) = bar × L/min ÷ 600. For example 300 bar × 100 L/min over the relief is 50 kW of heat. Check whether functions are held against their stops in normal work, and whether the relief is set low (relief test).', testId: 'relief', options: [
        { label: 'Yes (held against stops, or relief low)', conclusion: { finding: 'Power is dumped as heat over the relief.', causes: ['Operating habit', 'Relief set low or leaking'], action: 'Correct the habit; reset or repair the relief.' } },
        { label: 'No', next: 'leak' }] },
      { id: 'leak', ask: 'Is the pump leaking internally?', how: 'Run the "Case drain flow" test on the main pump (and on travel or swing motors if fitted).', testId: 'case-drain', options: [
        { label: 'High (watch or fault)', conclusion: { finding: 'Internal leakage is turning power into heat.', causes: ['Worn pump or motor'], action: 'Plan the overhaul; check oil cleanliness.' } },
        { label: 'Normal', conclusion: { finding: 'Remaining causes.', causes: ['Low oil level (less time in the tank to cool)', 'Wrong viscosity grade', 'Ambient heat with a cooler sized at its limit'], action: 'Check level and grade against the manual; record temperature against work and ambient.' } }] },
    ],
  },
  {
    id: 'no-crank', title: 'Engine does not crank, or cranks slowly', symptom: 'Nothing happens on the key, or the starter turns the engine slowly.', safety: SAFE_ENG,
    nodes: [
      { id: 'interlock', ask: 'Are the start interlocks satisfied?', how: 'Many machines will not crank unless the hydraulic lock lever is in the locked position, the transmission is in neutral, or the operator is seated. Check the manual and the display for an interlock message.', options: [
        { label: 'No (an interlock is open)', conclusion: { finding: 'Start prevented by a safety interlock.', causes: ['Lever or switch position', 'Faulty interlock switch or wiring'], action: 'Set the controls as required; if still blocked, test the switch named in the manual.' } },
        { label: 'Yes', next: 'battery' }] },
      { id: 'battery', ask: 'Do the batteries pass the load test?', how: 'Run the "Battery load test" on each 12 V battery after charging.', testId: 'battery', options: [
        { label: 'One or more fail', conclusion: { finding: 'Battery fault.', causes: ['Failed battery', 'Charging system not recharging it (check alternator output)'], action: 'Replace the failed battery (on 24 V, replace as a matched pair where the manual says so); check charging.' } },
        { label: 'All pass', next: 'drop' }] },
      { id: 'drop', ask: 'Is there a large voltage drop in the cables while cranking?', how: 'While cranking, measure from the battery positive post to the starter main terminal, and from the battery negative post to the starter body. Each reading is voltage lost in that side; compare with the manual\'s limit.', options: [
        { label: 'Yes', conclusion: { finding: 'Resistance in the cranking circuit.', causes: ['Corroded or loose terminals', 'Damaged cable', 'Poor engine earth strap', 'Isolator switch contacts'], action: 'Clean and tighten; replace the cable or isolator and test again.' } },
        { label: 'No', next: 'solenoid' }] },
      { id: 'solenoid', ask: 'Does the starter solenoid receive its signal?', how: 'With the key in start, measure voltage at the solenoid control terminal.', options: [
        { label: 'No voltage', conclusion: { finding: 'Fault before the starter.', causes: ['Start relay, key switch, fuse, interlock wiring, ECM start permission'], action: 'Trace the start circuit on the wiring diagram.' } },
        { label: 'Voltage present', conclusion: { finding: 'Starter motor or solenoid fault (or a seized engine).', causes: ['Solenoid contacts', 'Starter brushes or armature', 'Engine hydraulically locked or seized'], action: 'Bar the engine over by hand first; if it turns freely, repair or replace the starter.' } }] },
    ],
  },
  {
    id: 'no-start', title: 'Diesel engine cranks but will not start', symptom: 'The starter turns the engine at normal speed but it does not fire.', safety: SAFE_ENG,
    nodes: [
      { id: 'codes', ask: 'Are there active fault codes?', how: 'Read the display or a service tool, then search the code above (or decode its SPN/FMI).', options: [
        { label: 'Yes', conclusion: { finding: 'Follow the code first.', causes: ['The decoded code names the system (fuel pressure, sensor, immobiliser, ECM)'], action: 'Fix what the code names; the engine may be prevented from starting on purpose.' } },
        { label: 'No', next: 'fuel' }] },
      { id: 'fuel', ask: 'Is clean fuel reaching the pump?', how: 'Check the tank level (gauges lie), drain the water separator, and check that the fuel shut-off is energised. After a filter change or running dry, bleed the system exactly as the manual says.', options: [
        { label: 'No fuel, water, or air in the fuel', conclusion: { finding: 'Fuel supply.', causes: ['Empty tank or blocked pickup', 'Water in fuel', 'Air in the system', 'Shut-off solenoid not opening'], action: 'Fix the supply, change contaminated filters, bleed the system.' } },
        { label: 'Fuel is fine', next: 'air' }] },
      { id: 'air', ask: 'Is the air intake and exhaust clear, and is cold-start aid working (if cold)?', how: 'Check the air filter restriction indicator and the intake path; check the exhaust is not blocked; in cold weather check the glow plugs or intake heater.', options: [
        { label: 'Restriction or no cold-start aid', conclusion: { finding: 'Air or cold-start problem.', causes: ['Blocked filter or intake', 'Blocked exhaust', 'Failed glow plugs or heater'], action: 'Clear the restriction; repair the cold-start aid.' } },
        { label: 'All clear', conclusion: { finding: 'Fuel delivery or compression.', causes: ['Low-pressure fuel pump or high-pressure pump fault', 'Injector fault', 'Low compression (worn rings, valves, head gasket)'], action: 'Measure fuel pressures as the manual gives; compression test. These usually need a specialist.' } }] },
    ],
  },
  {
    id: 'travel', title: 'Travel weak, or the machine pulls to one side', symptom: 'A tracked machine travels slowly or will not climb, or does not run straight.', safety: SAFE_HYD,
    nodes: [
      { id: 'which', ask: 'Is one side weak, or both?', how: 'On level ground, time a set number of track rotations on each side (jack the track as the manual describes, or travel a measured distance) and compare.', options: [
        { label: 'Both sides', conclusion: { finding: 'Shared supply.', causes: ['Engine speed, pump flow or travel relief'], action: 'Run the guided test "All hydraulic functions slow".' } },
        { label: 'One side', next: 'tension' }] },
      { id: 'tension', ask: 'Is the track tension right on the weak side?', how: 'Measure track sag against the manual. A too-tight track drags; packed mud tightens it further.', options: [
        { label: 'Too tight or packed', conclusion: { finding: 'Track drag.', causes: ['Over-tensioned track', 'Packed material in the undercarriage'], action: 'Clean and set the tension to the manual.' } },
        { label: 'Correct', next: 'motor' }] },
      { id: 'motor', ask: 'Is the travel motor on the weak side leaking internally?', how: 'Run the "Case drain flow" test on that travel motor (compare with the good side at the same conditions).', testId: 'case-drain', options: [
        { label: 'High', conclusion: { finding: 'Travel motor worn.', causes: ['Internal wear'], action: 'Overhaul the travel motor; check the final drive oil for metal at the same time.' } },
        { label: 'Normal', conclusion: { finding: 'Remaining causes on that side.', causes: ['Travel relief / crossover relief for that motor', 'Centre swivel joint seals leaking', 'Final drive bearing or gear failure', 'Parking brake dragging'], action: 'Swap the travel reliefs between sides where allowed; check final drive oil and brake release pressure.' } }] },
    ],
  },
  {
    id: 'smoke', title: 'Diesel exhaust smoke', symptom: 'The exhaust shows black, white or blue smoke once the engine is warm.', safety: SAFE_ENG,
    nodes: [
      { id: 'colour', ask: 'What colour is the smoke, with the engine warm and working?', how: 'Look at the exhaust in daylight against a plain background. A little white vapour from a cold engine, or on a cold morning, is normal and clears as it warms.', options: [
        { label: 'Black or dark grey (worse under load)', next: 'black' },
        { label: 'White, staying after warm-up', next: 'white' },
        { label: 'Blue or blue-grey', conclusion: { finding: 'Engine oil is burning.', causes: ['Worn rings or liners (glazed bores)', 'Worn valve guides or stem seals (smoke after idling, then clears)', 'Turbo oil seals leaking (oil in the intake or exhaust side of the turbo)', 'Sump overfilled, or a blocked breather'], action: 'Check the oil level and consumption; look for oil in the intake after the turbo; then blow-by and compression tests.' } }] },
      { id: 'black', ask: 'Is the boost pressure at or above the manual\'s minimum under full load?', how: 'Run the "Turbo boost pressure" test. Check the air filter restriction indicator first.', testId: 'boost', options: [
        { label: 'Low boost', conclusion: { finding: 'Short of air.', causes: ['Air filter or intake blocked', 'Boost leak (hose, clamp, charge-air cooler)', 'Turbo damaged or wastegate stuck open'], action: 'Clear the intake, pressure-test the charge-air system, inspect the turbo.' } },
        { label: 'Boost is right', conclusion: { finding: 'Too much fuel for the air, or poor spray.', causes: ['Injector dribbling or poor spray pattern', 'Injection timing (mechanical pumps)', 'Engine being overloaded or lugged below its working speed', 'Exhaust restriction (blocked DPF on newer engines — check codes)'], action: 'Read codes; injectors and timing need a specialist test.' } }] },
      { id: 'white', ask: 'Does the exhaust smell sweet, and is coolant being lost?', how: 'Check the coolant level when cold over several days; look for bubbles in the radiator or expansion tank with the engine running.', options: [
        { label: 'Yes, coolant is being lost', conclusion: { finding: 'Coolant is entering the cylinders.', causes: ['Head gasket failure', 'Cracked head or liner', 'Leaking EGR cooler (on engines that have one)'], action: 'Stop using the machine; pressure-test the cooling system and check the oil for coolant (oil sample). Running it can hydraulic-lock the engine.' } },
        { label: 'No, it smells of diesel', conclusion: { finding: 'Fuel is not burning completely.', causes: ['Low compression in one or more cylinders', 'Injector fault or wrong timing', 'Water in the fuel', 'Cold-start aid not working (white smoke at start)'], action: 'Drain the water separator; run the compression test; then injector checks.' } }] },
    ],
  },
  {
    id: 'low-power', title: 'Engine low on power', symptom: 'The engine labours and the machine is slow under load, though the hydraulics test normal.', safety: SAFE_ENG,
    nodes: [
      { id: 'codes', ask: 'Are there active fault codes or a derate warning?', how: 'Read the display or service tool, then search or decode each code above. Many engines reduce power on purpose to protect themselves.', options: [
        { label: 'Yes', conclusion: { finding: 'Follow the code first.', causes: ['A protection derate (high temperature, low oil pressure, DPF or DEF fault) or a sensor fault'], action: 'Fix what the code names; the power will return once the cause is cleared.' } },
        { label: 'No', next: 'air' }] },
      { id: 'air', ask: 'Is the boost pressure right under full load?', how: 'Check the air filter indicator, then run the "Turbo boost pressure" test.', testId: 'boost', options: [
        { label: 'Low', conclusion: { finding: 'Air supply.', causes: ['Air filter or intake restriction', 'Boost leak', 'Turbo or wastegate'], action: 'Clear the intake, find the leak, inspect the turbo.' } },
        { label: 'Right', next: 'fuel' }] },
      { id: 'fuel', ask: 'Is the low-pressure fuel supply right?', how: 'Run the "Fuel supply pressure" test after the filters.', testId: 'fuel-supply', options: [
        { label: 'Low', conclusion: { finding: 'Fuel supply.', causes: ['Blocked filters', 'Air leak in the suction side', 'Weak lift pump'], action: 'Change filters, find the air leak, test the lift pump.' } },
        { label: 'Right', next: 'wear' }] },
      { id: 'wear', ask: 'Is blow-by within the manual\'s limit?', how: 'Run the "Crankcase blow-by" test.', testId: 'blow-by', options: [
        { label: 'High', conclusion: { finding: 'Engine wear.', causes: ['Worn rings and liners'], action: 'Compression test to find the worst cylinders; plan an overhaul.' } },
        { label: 'Within limit', conclusion: { finding: 'High-pressure fuel side or the load.', causes: ['High-pressure pump or injectors (specialist test)', 'Exhaust restriction', 'The hydraulic pump asking more power than the engine has (pump power setting or a stuck relief)'], action: 'Have the injection system tested; check the pump power setting against the manual.' } }] },
    ],
  },
];

/** Checks the trees reference only real nodes and tests (used by tests and at start-up of the console). */
export function treeProblems(): string[] {
  const out: string[] = [];
  for (const t of TREES) {
    const ids = new Set(t.nodes.map((n) => n.id));
    for (const n of t.nodes) {
      if (n.testId && !TESTS.some((x) => x.id === n.testId)) out.push(`${t.id}/${n.id}: unknown test ${n.testId}`);
      for (const o of n.options) {
        if (!!o.next === !!o.conclusion) out.push(`${t.id}/${n.id}: option "${o.label}" needs exactly one of next / conclusion`);
        if (o.next && !ids.has(o.next)) out.push(`${t.id}/${n.id}: next "${o.next}" is not a node`);
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ session and report

export interface SessionInput {
  machine: { type: string; make: string; model: string; serial: string; hours: string };
  results: Array<{ testId: string; input: Record<string, string> }>;
  path?: { treeId: string; steps: Array<{ nodeId: string; answer: string }> };
}

export const MACHINE_TYPES = ['Excavator', 'Wheel loader', 'Backhoe loader', 'Dozer', 'Grader', 'Roller', 'Telehandler', 'Forklift', 'Farm tractor', 'Combine harvester', 'Compressor', 'Drill rig', 'Crane', 'Other'];

/** Validates a session strictly (the server refuses anything else). */
export function parseSession(raw: unknown): SessionInput {
  const o = raw as Record<string, unknown>;
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Body must be a JSON object');
  const s = (v: unknown, max = 80) => { if (v === undefined) return ''; if (typeof v !== 'string' || v.length > max) throw new Error('Text fields must be short strings'); return v; };
  const m = (o.machine ?? {}) as Record<string, unknown>;
  const machine = { type: s(m.type), make: s(m.make), model: s(m.model), serial: s(m.serial), hours: s(m.hours, 12) };
  if (!Array.isArray(o.results) || o.results.length > 40) throw new Error('results must be a list of at most 40 tests');
  const results = o.results.map((x) => {
    const e = x as Record<string, unknown>;
    if (!TESTS.some((t) => t.id === e.testId)) throw new Error('Unknown test id');
    const inp = (e.input ?? {}) as Record<string, unknown>;
    if (typeof inp !== 'object' || Array.isArray(inp) || Object.keys(inp).length > 10) throw new Error('Bad test input');
    const input: Record<string, string> = {};
    for (const [k, v] of Object.entries(inp)) input[s(k, 20)] = typeof v === 'number' ? String(v) : s(v, 160);
    return { testId: e.testId as string, input };
  });
  return { machine, results };
}

export interface Diagnosis { engine: string; findings: Finding[]; summary: { fault: number; watch: number; check: number; normal: number; invalid: number }; worst: Status | 'none' }

export function diagnose(s: SessionInput): Diagnosis {
  const findings = s.results.map((x) => evaluate(x.testId, x.input));
  const summary = { fault: 0, watch: 0, check: 0, normal: 0, invalid: 0 };
  for (const f of findings) summary[f.status]++;
  const order: Status[] = ['fault', 'watch', 'invalid', 'check', 'normal'];
  const worst = findings.length ? order.find((st) => summary[st] > 0)! : 'none';
  findings.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return { engine: PLANT_DIAG_VERSION, findings, summary, worst };
}

/** Plain-text report for printing or saving (no claims of certification). */
export function reportText(s: SessionInput, d: Diagnosis, when: string): string {
  const L: string[] = [];
  L.push('PLANT & EQUIPMENT ORACLE: DIAGNOSTIC RECORD (guidance, not a certificate of inspection)');
  L.push(`Date: ${when}   Engine: ${d.engine}`);
  const m = s.machine;
  L.push(`Machine: ${[m.type, m.make, m.model].filter(Boolean).join(' ') || 'not stated'}${m.serial ? `   Serial: ${m.serial}` : ''}${m.hours ? `   Hours: ${m.hours}` : ''}`);
  L.push(`Summary: ${d.summary.fault} fault, ${d.summary.watch} watch, ${d.summary.check} need a manual value, ${d.summary.normal} normal${d.summary.invalid ? `, ${d.summary.invalid} unusable reading(s)` : ''}.`);
  L.push('');
  for (const f of d.findings) {
    L.push(`[${f.status.toUpperCase()}] ${f.title}`);
    L.push(`  Result: ${f.result}`);
    if (f.basis) L.push(`  Basis: ${f.basis}`);
    if (f.causes.length) L.push(`  Likely causes: ${f.causes.join('; ')}`);
    if (f.next) L.push(`  Next: ${f.next}`);
    // Outside sources are not printed in the report (owner, 2026-12-13); f.sources stays for our own checking.
    L.push('');
  }
  if (s.path) {
    const t = TREES.find((x) => x.id === s.path!.treeId);
    if (t) {
      L.push(`Guided test: ${t.title}`);
      for (const st of s.path.steps) L.push(`  - ${t.nodes.find((n) => n.id === st.nodeId)?.ask ?? st.nodeId} → ${st.answer}`);
      L.push('');
    }
  }
  L.push('Limits marked "manual" come from the machine\'s own service manual as entered. Always follow the manufacturer\'s procedures and safety instructions.');
  return L.join('\n');
}
