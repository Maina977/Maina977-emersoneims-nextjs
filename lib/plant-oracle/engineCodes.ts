import data from '@/lib/plant-oracle/data/engine-codes.json';

/**
 * ENGINE FAULT CODES BY MAKE: the engines fitted to plant and machinery.
 *
 * WHAT THIS REPLACES
 * The older engine set (lib/data/verifiedFaultCodes.ts) was suspended on
 * 2026-10-19 because a comma-split CSV had cross-wired causes and remedies.
 * On inspection the raw file was also partly invented (rows such as a Generac
 * code ending "Contact Deutz service"), so it cannot be repaired. This set is
 * built fresh, only from publications that name the code, the SPN/FMI pair or
 * the blink count for a specific engine controller:
 *
 *   DEUTZ   the manufacturer's own code lists for the EMR4, EMR L1 and MD1
 *           controllers (serdia.deutz.com), with KWP / DTC code, SPN, FMI and
 *           the EMR4 blink code.
 *   Cummins, Daimler (MCM), Hino, Mitsubishi 4M50, Isuzu, Kubota, Yanmar
 *           the public engine error-code pages a machine manufacturer
 *           publishes for the engines in its own cranes and excavators.
 *
 * Parsing scripts kept the rows whole (word positions for the PDFs, table
 * cells for the pages) and the results were spot-checked against the SAE
 * J1939 meanings: SPN 100 oil pressure, 110 coolant temperature, 190 engine
 * speed, 94 fuel delivery pressure, 157 rail pressure, 97 water in fuel and
 * 168 battery voltage all agree across makers.
 *
 * WHAT IS STORED. Code numbers, SPN/FMI pairs and blink counts are identifiers
 * (facts). The part name is the short factual name of the component. The
 * failure text is the SAE FMI wording or a short status phrase. No manual
 * prose, causes or remedies are copied: the "what to check" steps below are
 * our own, written per failure TYPE, and they say plainly that the machine's
 * manual gives the values.
 *
 * Not affiliated with or endorsed by any manufacturer. Trademarks belong to
 * their owners.
 */
import {
  searchEngineIn,
  type EngineCode,
  type EngineHit,
} from './engineSearch';

export {
  PROPRIETARY_SPN_FROM,
  isProprietarySpn,
  parseSpnFmi,
  checkKindForFmi,
  CHECKS,
  searchEngineIn,
  oemPairMatches,
  deereCodeFor,
  parseDeereCode,
  type EngineCode,
  type EngineHit,
  type CheckKind,
} from './engineSearch';

import { OEM_FAULT_CODES } from './oemFaultCodes';

/**
 * Engine code families that live in the machine-maker list (oemFaultCodes.ts)
 * rather than in engine-codes.json: John Deere PowerTech (SPN.FMI in Deere's
 * 000100.01 format) and Kubota V-series common rail (P-codes). Shown with the
 * engine makes so a technician finds them by engine; counted once, in the
 * machine-maker total, never twice.
 */
export const ENGINE_FAMILIES_IN_MACHINE_LISTS: readonly { brand: string; family: string }[] = [
  { brand: 'John Deere', family: 'PowerTech / Tier 3-4' },
  { brand: 'Kubota', family: 'V-series CR / Tier 4' },
];

/** Engine makes with every engine code family the tool holds, from both lists. */
export function allEngineMakes(): { make: string; codes: number; sets: { label: string; codes: number }[] }[] {
  const base = engineMakes().map((m) => ({ ...m, sets: [...m.sets] }));
  for (const fam of ENGINE_FAMILIES_IN_MACHINE_LISTS) {
    const n = OEM_FAULT_CODES.filter((r) => r.brand === fam.brand && r.family === fam.family).length;
    if (!n) continue;
    const set = { label: `${fam.brand} ${fam.family} (machine-maker list)`, codes: n };
    const row = base.find((m) => m.make === fam.brand);
    if (row) { row.sets.push(set); row.codes += n; } else base.push({ make: fam.brand, codes: n, sets: [set] });
  }
  return base.sort((a, b) => b.codes - a.codes);
}

export interface EngineSource { title: string; url: string; publisher: string }

const DB = data as unknown as { sources: Record<string, EngineSource>; records: EngineCode[] };

export const ENGINE_CODES: readonly EngineCode[] = DB.records;
export const ENGINE_SOURCES: Readonly<Record<string, EngineSource>> = DB.sources;

/** Makes in the set, largest first, with their code sets. */
export function engineMakes(): { make: string; codes: number; sets: { label: string; codes: number }[] }[] {
  const m = new Map<string, Map<string, number>>();
  for (const r of ENGINE_CODES) {
    const sets = m.get(r.m) ?? new Map<string, number>();
    sets.set(r.f, (sets.get(r.f) ?? 0) + 1);
    m.set(r.m, sets);
  }
  return [...m.entries()]
    .map(([make, sets]) => ({
      make,
      codes: [...sets.values()].reduce((a, b) => a + b, 0),
      sets: [...sets.entries()].map(([label, codes]) => ({ label, codes })).sort((a, b) => b.codes - a.codes),
    }))
    .sort((a, b) => b.codes - a.codes);
}

/** URL-safe slug for a code set label. */
export function setSlug(label: string): string {
  return label.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function codesInSet(label: string): EngineCode[] {
  return ENGINE_CODES.filter((r) => r.f === label);
}
/** Search: SPN/FMI pair first, then exact code, blink code, SPN alone, then text. */
export function searchEngineCodes(query: string, opts: { make?: string; limit?: number } = {}): EngineHit[] {
  return searchEngineIn(ENGINE_CODES, query, opts);
}

/** What each maker calls an SPN: lets the decoder name SPNs outside our core table. */
export function spnNamesByMake(spn: number): { make: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const r of ENGINE_CODES) {
    if (r.s !== spn || !r.p) continue;
    if (!seen.has(r.m)) seen.set(r.m, r.p);
  }
  return [...seen.entries()].map(([make, name]) => ({ make, name }));
}

export function engineStats() {
  const makes = new Set(ENGINE_CODES.map((r) => r.m));
  const sets = new Set(ENGINE_CODES.map((r) => r.f));
  return {
    codes: ENGINE_CODES.length,
    makes: makes.size,
    sets: sets.size,
    withSpn: ENGINE_CODES.filter((r) => r.s >= 0).length,
    withBlink: ENGINE_CODES.filter((r) => r.b !== '').length,
  };
}
