/**
 * Pure engine-code search and check logic, with NO data import, so the client
 * can run it offline over the saved pack (components/plant-oracle) without
 * bundling the 860 KB data file. engineCodes.ts binds it to the full data set.
 */

export interface EngineCode {
  /** Make, e.g. "Deutz". */
  m: string;
  /** Code set: the controller or engine family the list belongs to. */
  f: string;
  /** Maker's own code (P-code, KWP, DTC), '' if none. */
  c: string;
  /** SPN, or -1. */
  s: number;
  /** FMI, or -1. */
  i: number;
  /** Blink / flash count, '' if none. */
  b: string;
  /** Component (factual name). */
  p: string;
  /** Failure text (SAE FMI wording or short status). */
  x: string;
}

/** SPNs from this value up are manufacturer-assigned (proprietary), not SAE-defined. */
export const PROPRIETARY_SPN_FROM = 516096;

export function isProprietarySpn(spn: number): boolean {
  return spn >= PROPRIETARY_SPN_FROM;
}

/**
 * Parse what a technician types into an SPN/FMI pair if it looks like one:
 * "100-3", "100.03", "100/3", "SPN 100 FMI 3", "spn100 fmi3", "000100.03".
 */
export function parseSpnFmi(q: string): { spn: number; fmi: number } | null {
  const s = q.trim().toLowerCase();
  let m = s.match(/^spn\s*:?\s*(\d{1,6})\D+fmi\s*:?\s*(\d{1,2})$/);
  if (!m) m = s.match(/^(\d{1,6})\s*[-./ ]\s*(\d{1,2})$/);
  if (!m) return null;
  const spn = Number(m[1]);
  const fmi = Number(m[2]);
  if (!Number.isFinite(spn) || !Number.isFinite(fmi) || fmi > 31) return null;
  return { spn, fmi };
}

export interface EngineHit extends EngineCode { matchedOn: 'spn-fmi' | 'code' | 'blink' | 'spn' | 'text' }

/** Search: SPN/FMI pair first, then exact code, blink code, SPN alone, then text. */
export function searchEngineIn(records: readonly EngineCode[], query: string, opts: { make?: string; limit?: number } = {}): EngineHit[] {
  const q = query.trim().toLowerCase();
  const limit = Math.min(Math.max(opts.limit ?? 40, 1), 200);
  const make = opts.make?.toLowerCase();
  if (!q && !make) return [];
  const pool = make ? records.filter((r) => r.m.toLowerCase() === make || r.m.toLowerCase().startsWith(make)) : records;
  if (!q) return pool.slice(0, limit).map((r) => ({ ...r, matchedOn: 'text' as const }));

  const pair = parseSpnFmi(q);
  const out: EngineHit[] = [];
  const add = (r: EngineCode, matchedOn: EngineHit['matchedOn']) => { if (out.length < limit) out.push({ ...r, matchedOn }); };
  const seen = new Set<EngineCode>();
  const pass = (pred: (r: EngineCode) => boolean, why: EngineHit['matchedOn']) => {
    for (const r of pool) { if (out.length >= limit) return; if (!seen.has(r) && pred(r)) { seen.add(r); add(r, why); } }
  };
  if (pair) pass((r) => r.s === pair.spn && r.i === pair.fmi, 'spn-fmi');
  pass((r) => r.c !== '' && r.c.toLowerCase() === q, 'code');
  pass((r) => r.b !== '' && r.b.toLowerCase() === q, 'blink');
  if (/^\d{1,6}$/.test(q)) pass((r) => r.s === Number(q), 'spn');
  if (q.length >= 3) pass((r) => (r.p + ' ' + r.x).toLowerCase().includes(q), 'text');
  return out;
}

export type CheckKind = 'circuit-high' | 'circuit-low' | 'open-current' | 'data-range' | 'erratic' | 'mechanical' | 'calibration' | 'network' | 'controller' | 'other';

/** Which family of checks an FMI calls for. Based on the SAE FMI definitions. */
export function checkKindForFmi(fmi: number): CheckKind {
  if (fmi === 3) return 'circuit-high';
  if (fmi === 4) return 'circuit-low';
  if (fmi === 5 || fmi === 6) return 'open-current';
  if (fmi === 0 || fmi === 1 || (fmi >= 15 && fmi <= 18)) return 'data-range';
  if (fmi === 2 || fmi === 8 || fmi === 10) return 'erratic';
  if (fmi === 7) return 'mechanical';
  if (fmi === 13) return 'calibration';
  if (fmi === 9 || fmi === 19) return 'network';
  if (fmi === 12) return 'controller';
  return 'other';
}

/**
 * Our own step-by-step checks for each failure type. Written for a technician
 * with a multimeter and a gauge and no scan tool. Values that differ between
 * engines (sensor supply, resistance, pressure) are pointed to the manual, not
 * invented; the 5 V reference is stated as the usual design, to be confirmed.
 */
export const CHECKS: Record<CheckKind, { title: string; steps: string[] }> = {
  'circuit-high': {
    title: 'Signal voltage too high (open circuit or short to a positive supply)',
    steps: [
      'Key off. Unplug the sensor or actuator named in the code and look for bent, pushed-back or corroded pins and water in the connector.',
      'Key on, engine off. At the harness plug, measure the supply pin to ground: most engine sensors are fed with a 5 V reference (confirm in the manual).',
      'Measure the ground (return) pin to battery negative: resistance should be close to 0 ohm. An open ground makes the signal read high.',
      'With the sensor unplugged, a signal wire that still shows 5 V or battery voltage is shorted to a supply: trace the harness for chafing where it crosses brackets and the engine block.',
      'If wiring is good, plug back in and back-probe the signal: compare it with the manual\'s table for the current temperature or pressure. A reading at the top of the range with good wiring means a failed sensor.',
    ],
  },
  'circuit-low': {
    title: 'Signal voltage too low (short to ground or lost supply)',
    steps: [
      'Key off. Unplug the component and inspect the plug and pins.',
      'Key on. Measure the supply pin to ground. Close to 0 V means the supply is lost or shorted: unplug other sensors on the same reference one at a time; if the supply returns, the last one unplugged is pulling it down.',
      'With the component unplugged, measure the signal wire to ground with the key off: a low resistance means the wire is shorted to ground through damaged insulation.',
      'If supply and wiring are good, the sensor itself is shorted internally: compare its reading with the manual and replace if it stays at the bottom of the range.',
    ],
  },
  'open-current': {
    title: 'Current too low or too high (actuator, valve or relay circuit)',
    steps: [
      'Key off. Unplug the actuator (injector, valve, relay, heater or solenoid) and measure its coil resistance; compare with the manual. Infinite = open coil, near 0 = shorted coil.',
      'Measure each harness wire from the plug back to the controller connector: it should be close to 0 ohm end to end, and very high to ground.',
      'For FMI 5 (current below normal): look for an open wire, a loose pin or a burnt fuse. For FMI 6 (current above normal): look for a shorted coil or a wire rubbed through to ground.',
      'Clear the code and run the engine: if it returns at once, the fault is still present; if it returns only when hot or under vibration, flex the harness while watching the meter.',
    ],
  },
  'data-range': {
    title: 'The reading is real but outside its normal range (the system, not the wire)',
    steps: [
      'Treat the reading as true until proven false: the circuit is reporting a value the controller believes. Check the actual condition with a mechanical gauge or thermometer (oil pressure, boost, fuel pressure, coolant temperature).',
      'If the mechanical gauge agrees with the controller, repair the system: for example low oil pressure from low level, wrong oil or worn bearings; high coolant temperature from a blocked radiator, slack belt or failed thermostat.',
      'If the mechanical gauge disagrees, the sensor is out of calibration: replace it and re-test.',
      'Severity: FMI 0 and 1 are the most severe (protection may shut down or derate the engine); FMI 15 to 18 are lower levels of the same condition.',
    ],
  },
  'erratic': {
    title: 'Signal erratic, intermittent or implausible',
    steps: [
      'Look for intermittent connections: loose plug latches, green corrosion, broken wires inside the insulation near the plug.',
      'Wiggle-test: engine running or key on, flex the harness and connector while watching live data or a meter on the signal wire. A jump in the reading locates the break.',
      'For speed sensors (crank, cam): check the air gap and the tone wheel for damage or metal debris on the sensor tip.',
      'Compare with a related sensor (two temperature sensors on a cold engine should read about the same): an implausible pair points to the one that disagrees.',
    ],
  },
  'mechanical': {
    title: 'Mechanical system not responding or out of adjustment',
    steps: [
      'The controller commanded a change and did not see it happen. Check the mechanical part: sticking valve, seized actuator, broken linkage, blocked passage.',
      'Operate the part by hand or with the manual\'s actuator test if available, and watch that it moves through its full travel.',
      'Check supply to the actuator (fuel, oil, air or electrical) before condemning it.',
    ],
  },
  'calibration': {
    title: 'Out of calibration',
    steps: [
      'A component needs its calibration or trim values entered (injector trim codes, sensor offsets) after replacement.',
      'Check whether a part was replaced recently. The trim code is usually printed on the part; it is entered with the manufacturer\'s service tool.',
      'Without the tool, record the code and part details for a workshop that has the tool: running uncalibrated can raise smoke and fuel use.',
    ],
  },
  'network': {
    title: 'Data link or message problem (CAN bus)',
    steps: [
      'Key off. Measure resistance across CAN-High and CAN-Low at the diagnostic connector: about 60 ohm means both 120 ohm terminating resistors are present (SAE J1939 design). About 120 ohm means one is missing; close to 0 means the pair is shorted.',
      'Key on. CAN-High to ground about 2.5 to 3.5 V and CAN-Low about 1.5 to 2.5 V is typical; both stuck at the same voltage points to a short between them.',
      'Unplug controllers on the network one at a time: if the fault clears, the last one unplugged is pulling the bus down.',
      'Check power and ground to the controller that is reported missing before suspecting the controller itself.',
    ],
  },
  'controller': {
    title: 'Controller (ECU) internal fault',
    steps: [
      'Check battery voltage at the controller with the engine cranking: low supply voltage causes false internal faults. Clean and tighten battery terminals and the controller ground.',
      'Clear the code and power-cycle the controller (key off, wait for the controller to shut down, key on).',
      'If it returns, the controller may need reprogramming or replacement by a workshop with the manufacturer\'s tool.',
    ],
  },
  other: {
    title: 'Special condition',
    steps: [
      'The code describes a specific condition rather than a circuit fault. Read the part name and failure text, and check that condition directly.',
      'Record the code, SPN, FMI and how often it appears, and check the machine\'s manual for the procedure.',
    ],
  },
};

/** John Deere shows SPN.FMI as six digits, a dot and two digits: SPN 100 FMI 1 = 000100.01. */
export function deereCodeFor(spn: number, fmi: number): string {
  return `${String(spn).padStart(6, '0')}.${String(fmi).padStart(2, '0')}`;
}
export function parseDeereCode(code: string): { spn: number; fmi: number } | null {
  const m = code.match(/^(\d{6})\.(\d{2})$/);
  return m ? { spn: Number(m[1]), fmi: Number(m[2]) } : null;
}

/** Minimal machine-maker record shape for the offline pack. */
export interface OemLite { brand: string; family: string; code: string; description: string }

/** Same ranking as searchOemCodes in oemFaultCodes.ts: exact code, prefix, then text. */
export function searchOemIn(records: readonly OemLite[], query: string, opts: { brand?: string; limit?: number } = {}): OemLite[] {
  const limit = Math.min(Math.max(opts.limit ?? 40, 1), 200);
  const brandFilter = opts.brand?.toLowerCase();
  const q = query.trim().toLowerCase();
  const qBare = q.replace(/[^a-z0-9]/g, '');
  if (!q && !brandFilter) return [];
  // "100-1" also finds John Deere's 000100.01.
  const pair = parseSpnFmi(q);
  const alt = pair ? deereCodeFor(pair.spn, pair.fmi) : '';
  const exact: OemLite[] = [];
  const prefix: OemLite[] = [];
  const text: OemLite[] = [];
  for (const r of records) {
    if (brandFilter && r.brand.toLowerCase() !== brandFilter) continue;
    if (!q) { text.push(r); if (text.length >= limit) break; continue; }
    const code = r.code.toLowerCase();
    const bare = code.replace(/[^a-z0-9]/g, '');
    if (code === q || (qBare && bare === qBare) || (alt && code === alt)) exact.push(r);
    else if (qBare && bare.startsWith(qBare)) prefix.push(r);
    else if (r.description.toLowerCase().includes(q)) text.push(r);
    else if (r.family.toLowerCase().includes(q)) text.push(r);
  }
  return [...exact, ...prefix, ...text].slice(0, limit);
}

/** Machine-maker rows that carry this SPN/FMI pair (John Deere's 000100.01 format), shaped like engine matches. */
export function oemPairMatches(records: readonly OemLite[], spn: number, fmi: number): { m: string; f: string; c: string; b: string; p: string; x: string }[] {
  const want = deereCodeFor(spn, fmi);
  return records.filter((r) => r.code === want).map((r) => ({ m: r.brand, f: r.family, c: r.code, b: '', p: r.description, x: '' }));
}
