/**
 * How to read the codes on each /faults/plant/<brand> page (2026-12-16, thin-page upgrade).
 *
 * Owner, 16 Dec: fault-code pages must teach reading and clearing codes, what they mean and how to go about them.
 * The brand pages listed the codes only. This module explains each make's code layout, and every statement in it
 * is taken from the code list itself, not asserted: the regression test checks that each "ending" meaning below
 * matches the descriptions of the codes that carry that ending.
 *
 * - SPN.FMI (John Deere) and the -NN suffix on Volvo CE codes are the SAE J1939-73 failure-mode identifier (FMI).
 *   Labels come from J1939_FMI_TEXT, the site's single FMI table.
 * - Bobcat -XX suffixes are a one-byte failure type written in hexadecimal (so 9E and A2 occur), the layout used
 *   for body and chassis trouble codes; F0-FF are manufacturer-defined, so the description is the meaning.
 * - Kubota and JCB use P-codes. P0 and P2 codes keep one meaning on every engine; P1 codes are the engine maker's.
 *
 * No outside sources are named on the page (owner rule for the Oracle pages).
 */
import { J1939_FMI_TEXT } from '@/lib/data/j1939FaultCodes';
import type { BrandGroup } from './brandGroups';

export interface CodePart {
  /** The part of the example code being explained, e.g. "000100" */
  part: string;
  meaning: string;
}

export interface EndingRow {
  ending: string;
  meaning: string;
  count: number;
  example: string;
}

export interface CodeFormat {
  /** One worked example taken from this page's own list. */
  example: { code: string; description: string };
  parts: CodePart[];
  /** Paragraphs explaining how the layout works on this make. */
  notes: string[];
  endingsTitle?: string;
  endings?: EndingRow[];
}

type Code = { code: string; description: string };

const FMI_LABEL = new Map(J1939_FMI_TEXT.map((f) => [f.fmi, f.label]));

/**
 * Failure-type byte names (hexadecimal) for the Bobcat -XX suffix. Only the bytes whose name is fixed by the
 * trouble-code layout are listed; anything else (F0-FF and the rest) is defined by the code's description.
 * -93 and -95 are left out on purpose: in this list their descriptions ("In Error", "Window Sensor Failure") do not
 * bear out the standard names (no operation, incorrect assembly), so the page sends the reader to the description.
 */
export const FAILURE_TYPE_BYTE: Record<string, string> = {
  '00': 'No sub-type: the description is the whole fault',
  '11': 'Circuit short to ground',
  '12': 'Circuit short to supply (battery)',
  '13': 'Circuit open',
  '14': 'Circuit short to ground or open',
  '15': 'Circuit short to supply or open',
  '16': 'Circuit voltage below threshold',
  '17': 'Circuit voltage above threshold',
  '19': 'Circuit current above threshold',
  '31': 'No signal',
  '54': 'Missing calibration',
  '77': 'Commanded position not reachable',
  '92': 'Performance or incorrect operation',
  '94': 'Unexpected operation',
  '96': 'Component internal failure',
};

/** Bobcat letter + four digits: last two digits, where the list uses them consistently. */
export const BOBCAT_LAST_TWO: Record<string, { meaning: string; word: RegExp }> = {
  '05': { meaning: 'Output shorted to supply', word: /supply/i },
  '06': { meaning: 'Output shorted to ground', word: /ground/i },
  '07': { meaning: 'Circuit open', word: /open/i },
  '21': { meaning: 'Signal out of range high', word: /high|above/i },
  '22': { meaning: 'Signal out of range low', word: /low|below/i },
  '32': { meaning: 'Output overcurrent', word: /overcurrent|current/i },
};

/** P0 codes: the third character names the system (same on every engine that uses P-codes). */
export const P0_SYSTEM: Record<string, string> = {
  '0': 'Fuel and air metering, auxiliary emission controls',
  '1': 'Fuel and air metering',
  '2': 'Fuel and air metering: injector circuits, plus over-temperature, overspeed and throttle-position codes',
  '3': 'Ignition system or misfire (on a diesel: crank, cam and knock sensors)',
  '4': 'Auxiliary emission controls',
  '5': 'Vehicle speed, idle control and auxiliary inputs',
  '6': 'Computer and auxiliary outputs',
};

function tally<T extends string>(codes: Code[], keyOf: (c: Code) => T | null): Map<T, Code[]> {
  const m = new Map<T, Code[]>();
  for (const c of codes) {
    const k = keyOf(c);
    if (k === null) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(c);
  }
  return m;
}

function sortedRows(m: Map<string, Code[]>, label: (k: string) => string): EndingRow[] {
  return [...m.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
    .map(([k, l]) => ({ ending: k, meaning: label(k), count: l.length, example: l[0].code }));
}

function fmiRows(codes: Code[], split: RegExp): EndingRow[] {
  const m = tally(codes, (c) => {
    const s = c.code.split(split)[1];
    return s && /^\d{2}$/.test(s) ? s : null;
  });
  return sortedRows(m, (k) => FMI_LABEL.get(Number(k)) ?? 'Defined by the description');
}

function pick(codes: Code[], code: string): Code {
  return codes.find((c) => c.code === code) ?? codes[0];
}

export function codeFormatFor(g: BrandGroup): CodeFormat {
  const codes = g.codes;
  switch (g.brand) {
    case 'John Deere': {
      const ex = pick(codes, '000100.01');
      const [spn, fmi] = ex.code.split('.');
      return {
        example: ex,
        parts: [
          { part: spn, meaning: `SPN ${Number(spn)}: the suspect parameter, i.e. what is being measured. The leading zeros only pad it to six digits.` },
          { part: fmi, meaning: `FMI ${Number(fmi)}: the failure mode, i.e. how it is wrong (${FMI_LABEL.get(Number(fmi))?.toLowerCase()}).` },
        ],
        notes: [
          'These are J1939 codes: the number before the dot names the parameter and the two digits after it say how it failed. The same SPN with a different FMI is a different fault. A sensor signal voltage high (FMI 3) is usually a wiring fault; the reading itself above normal (FMI 0, 15 or 16) is usually a real condition.',
          'Some displays show the same code as SPN 100 FMI 1 or 100-1. It is one code written three ways.',
        ],
        endingsTitle: 'FMI numbers that appear in this list',
        endings: fmiRows(codes, /\./),
      };
    }
    case 'Volvo CE': {
      const ex = pick(codes, 'ER4A-03');
      const [id, fmi] = ex.code.split('-');
      return {
        example: ex,
        parts: [
          { part: id, meaning: 'The component or signal (here the air filter pressure-drop sensor). Look it up in the table below.' },
          { part: fmi, meaning: `The failure mode, numbered as a J1939 FMI: ${fmi} = ${FMI_LABEL.get(Number(fmi))?.toLowerCase()}.` },
        ],
        notes: [
          'The two digits after the hyphen follow the J1939 failure-mode numbering on every code in this list: -03 voltage high, -04 voltage low, -05 circuit open, -12 the unit itself faulty. Codes with the same letters and digits before the hyphen concern the same component, so ER4A-00 (pressure drop excessive, a real blocked filter) and ER4A-04 (sensor voltage low, a wiring or sensor fault) send you to different work.',
        ],
        endingsTitle: 'Failure-mode endings that appear in this list',
        endings: fmiRows(codes, /-/),
      };
    }
    case 'Bobcat': {
      const ex = pick(codes, 'B10A0-14');
      const hex = tally(codes, (c) => {
        const m = /^[A-Z][0-9A-F]{4}-([0-9A-F]{2})$/.exec(c.code);
        return m ? m[1] : null;
      });
      const four = tally(codes, (c) => (/^[A-Z]\d{4}$/.test(c.code) && BOBCAT_LAST_TWO[c.code.slice(3)] ? c.code.slice(3) : null));
      const named = new Map([...hex].filter(([k]) => FAILURE_TYPE_BYTE[k]));
      const other = [...hex].filter(([k]) => !FAILURE_TYPE_BYTE[k]).reduce((n, [, l]) => n + l.length, 0);
      const rows = [
        ...sortedRows(named, (k) => FAILURE_TYPE_BYTE[k]).map((r) => ({ ...r, ending: `-${r.ending}` })),
        ...sortedRows(four, (k) => BOBCAT_LAST_TWO[k].meaning).map((r) => ({ ...r, ending: `…${r.ending} (no hyphen)` })),
      ];
      return {
        example: ex,
        parts: [
          { part: ex.code.slice(0, 5), meaning: 'The function or circuit (here the wiper output). The first letter groups related functions.' },
          { part: ex.code.slice(6), meaning: `The failure type: ${FAILURE_TYPE_BYTE[ex.code.slice(6)].toLowerCase()}.` },
        ],
        notes: [
          'Bobcat machines use two layouts. Codes with a hyphen (B10A0-14) carry a failure type after it, written in hexadecimal, so endings such as 9E or A2 are normal and not typing errors. Endings F0 to FF are defined by Bobcat for that code only. ' +
            `${other} codes in this list have an ending not in the table below; for those the description is the meaning.`,
          'Codes without a hyphen are a letter and four digits (D0321). The letter is the controller that logged the fault and the first two digits the item, so the same battery-voltage-high fault appears as A0321, D0321 and H0321 on different controllers. The last two digits repeat a meaning across items, shown in the table.',
          'The five all-digit codes with a hyphen (3251-03) are engine J1939 codes: SPN, then FMI.',
          'The table gives what each ending means on most codes. A few Bobcat descriptions word it differently: on switched outputs and relays the description says "Error On" or "Error Off", and B1072-16 reads "out of range High" although -16 normally means below threshold. Where the two differ, follow the description on the code.',
        ],
        endingsTitle: 'What the endings mean on most codes in this list',
        endings: rows,
      };
    }
    case 'Kubota':
    case 'JCB': {
      const ex = pick(codes, 'P0087');
      const sys = tally(codes, (c) => (/^P0\d/.test(c.code) ? c.code[2] : null));
      const p1 = codes.filter((c) => /^P1/.test(c.code)).length;
      const p2 = codes.filter((c) => /^P2/.test(c.code)).length;
      const notes = [
        'P-codes are five characters. P is powertrain. A second character of 0 or 2 means the code is defined by the common standard and means the same thing on every engine; 1 means the engine maker defined it. For P0 codes the third character names the system, shown in the table.',
        'In this list: ' +
          ['0', '2', '1', '3']
            .map((d) => [d, codes.filter((c) => c.code.startsWith(`P${d}`)).length] as const)
            .filter(([, n]) => n > 0)
            .map(([d, n]) => `${n} P${d} code${n === 1 ? '' : 's'}`)
            .join(', ') +
          '.' +
          (p1 + p2 === 0 ? ' Every one is a standard code.' : '') +
          (codes.some((c) => c.code.startsWith('P3')) ? ' P3 codes are split between the standard and the engine maker; read the description.' : '') + (codes.some((c) => /^P\d{3}[A-F]$/.test(c.code)) ? ' A few end in a letter (P220E): those are hexadecimal and are still one code.' : ''),
      ];
      if (g.brand === 'JCB') {
        notes.push(
          'Each JCB description also gives a flashing code: the number the warning lamp blinks out on machines without a text display. Count the flashes, then find the number in the descriptions below with your browser’s find (Ctrl+F). Several P-codes share one flashing code (P0112 and P0113 are both 22), so the flashing code tells you the circuit and the P-code tells you whether it read high or low.',
        );
      }
      return {
        example: ex,
        parts: [
          { part: 'P', meaning: 'Powertrain (engine).' },
          { part: '0', meaning: 'Defined by the common standard: the same meaning on every engine.' },
          { part: '0', meaning: `The system: ${P0_SYSTEM['0'].toLowerCase()}.` },
          { part: '87', meaning: `The fault within that system. Here: ${ex.description.replace(/\s*\(flashing code \d+\)/, '').toLowerCase()}.` },
        ],
        notes,
        endingsTitle: 'P0 codes in this list, by system (third character)',
        endings: sortedRows(sys, (k) => P0_SYSTEM[k] ?? 'Defined by the description').map((r) => ({ ...r, ending: `P0${r.ending}xx` })),
      };
    }
    case 'Komatsu': {
      const ex = pick(codes, 'CA122');
      const groups = tally(codes, (c) => {
        if (/^CA\d{3}$/.test(c.code)) return 'CA + 3 digits';
        if (/^E\d{3}$/.test(c.code)) return 'E + 3 digits';
        if (/^E\d{2}$/.test(c.code)) return 'E + 2 digits';
        if (/^B@/.test(c.code)) return 'B@ + 4 letters';
        return 'Other six-character codes';
      });
      const meaning: Record<string, string> = {
        'CA + 3 digits': 'Engine controller and its sensors, actuators and injectors',
        'E + 3 digits': 'Machine monitor and pump controller: monitor memory and buzzer (E1xx), solenoid and sensor circuits (E2xx, E3xx)',
        'E + 2 digits': 'Hydraulic control system: automatic mode, EPC solenoid, swing parking brake, governor motor',
        'B@ + 4 letters': 'Caution items for fluid levels, pressures and temperatures',
        'Other six-character codes': 'Controller lock warnings, air filter and charging',
      };
      return {
        example: ex,
        parts: [
          { part: 'CA', meaning: 'Logged by the engine controller.' },
          { part: '122', meaning: 'The fault number. Here: boost pressure sensor signal high, a sensor-circuit fault rather than real over-boost.' },
        ],
        notes: [
          'Komatsu monitors show the code exactly as listed, and the @ in B@BAZG is part of the code. Enter it as shown. The leading letters tell you which controller raised it, which is the first thing to know before you open a panel.',
          'Codes ending in "signal high" or "signal low" (CA122, CA123) are the sensor circuit reading outside its window. Codes naming a condition (B@BCNS, coolant overheating) are a real condition the operator must act on first.',
        ],
        endingsTitle: 'Code groups in this list',
        endings: [...groups.entries()].map(([k, l]) => ({ ending: k, meaning: meaning[k], count: l.length, example: l[0].code })),
      };
    }
    default: {
      // SANY: a letter and three digits. The letter is the system, read from the descriptions in this list.
      const ex = pick(codes, 'E001');
      const groups = tally(codes, (c) => c.code[0]);
      const meaning: Record<string, string> = {
        E: 'Controller, display and electrical supply',
        H: 'Hydraulic system: pilot and pump pressures, valves, solenoid currents, oil temperature and level',
        P: 'Engine: speed sensors, rail and boost pressure, oil pressure, overheating, ECU supply',
      };
      return {
        example: ex,
        parts: [
          { part: 'E', meaning: 'The system: E controller and electrical, H hydraulic, P engine.' },
          { part: ex.code.slice(1), meaning: `The fault number. Here: ${ex.description.toLowerCase()}.` },
        ],
        notes: [
          'SANY excavator codes are a letter and a three-digit number, shown on the monitor. The number carries no sub-fields, so the description is the meaning. Fix supply-voltage and communication codes (E001 to E003, P100, P103) first: a controller with low supply voltage or no network link reports faults in circuits that are healthy.',
        ],
        endingsTitle: 'Code groups in this list',
        endings: [...groups.entries()].map(([k, l]) => ({ ending: `${k} + 3 digits`, meaning: meaning[k] ?? 'Defined by the description', count: l.length, example: l[0].code })),
      };
    }
  }
}
