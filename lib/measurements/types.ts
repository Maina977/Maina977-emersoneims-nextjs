/**
 * MEASUREMENT REFERENCE: data model
 *
 * Pages under /repair-centre/measurements render only from this data. The rules
 * the data must keep (enforced by tests/measurements/*.test.ts):
 *
 * - Every row of a "what a correct reading looks like" table carries a source.
 *   A row that states a number names at least one entry of SOURCES
 *   (lib/measurements/sources.ts): a standard clause, a regulator document or
 *   a manufacturer document. A value that is set by the maker of the equipment
 *   is written as "from the nameplate/datasheet", never invented.
 * - A rule of thumb is allowed only when it is labelled `rule-of-thumb` and its
 *   basis is stated in `source`.
 * - Arithmetic shown on a page (uncertainty, f = p·n/120, temperature
 *   corrections) is computed by lib/measurements/calc.ts and hand-checked in
 *   tests, never typed in as a literal result.
 */

export type SystemKey =
  | 'generator'
  | 'solar-pv'
  | 'batteries'
  | 'ups-inverter'
  | 'motors-pumps'
  | 'earthing'
  | 'supply';

export type SourceId = string;

export interface Source {
  id: SourceId;
  /** Short citation as it appears on the page, e.g. "IEC 60364-6:2016, Table 6.1". */
  cite: string;
  /** Full title and publisher. */
  title: string;
  url: string;
  /** standard / regulator / manufacturer / guidance / metrology / textbook. */
  kind: 'standard' | 'regulator' | 'manufacturer' | 'guidance' | 'metrology' | 'reference';
  /** What we read and how sure we are. Shown in the source list. */
  note?: string;
}

export type ReadingBasis = 'standard' | 'regulator' | 'manufacturer' | 'nameplate' | 'physics' | 'rule-of-thumb';

export interface ExpectedReading {
  system: SystemKey;
  /** What is measured, e.g. "Phase-to-neutral voltage, urban LV supply". */
  quantity: string;
  expected: string;
  tolerance: string;
  /** Human-readable source with clause; never empty. */
  source: string;
  /** Keys into SOURCES. Required whenever expected or tolerance states a number. */
  sourceIds: SourceId[];
  basis: ReadingBasis;
}

export interface Procedure {
  system: SystemKey;
  title: string;
  /** Instrument setting, before any lead touches the circuit. */
  setup: string;
  steps: string[];
  /** What to record on the test sheet. */
  record?: string;
}

export interface ErrorSource {
  cause: string;
  effect: string;
  control: string;
}

/** Accuracy specification in the two forms meters are sold with. */
export type AccuracySpec =
  | { form: 'pct+digits'; pctOfReading: number; digits: number; resolution: number }
  | { form: 'pct-or-abs'; pctOfReading: number; absolute: number };

export interface UncertaintyExample {
  quantity: string;
  unit: string;
  reading: number;
  /** Decimal places the display shows, for formatting the reading. */
  decimals: number;
  spec: AccuracySpec;
  /** The judgement the example leads to, written after checking the numbers. */
  conclusion: string;
}

export interface Illustration {
  /** Key into components/measurements/illustrations.tsx. */
  key: string;
  title: string;
  description: string;
}

export interface MeterChecks {
  /** How to prove the instrument reads correctly before trusting it. */
  checks: string[];
  errors: ErrorSource[];
  /** Absent for indicators that have no numeric accuracy (voltage detectors). */
  uncertainty?: UncertaintyExample;
  /** Shown when `uncertainty` is absent, saying why. */
  noUncertaintyReason?: string;
}

export interface InstrumentGuide {
  slug: string;
  name: string;
  /** Short label for tables and the picker. */
  short: string;
  /** <title>, unique, without the site suffix. */
  metaTitle: string;
  metaDescription: string;
  /** Two or three sentences shown under the h1. */
  summary: string;
  measures: string[];
  systems: SystemKey[];
  /** Ratings and standards the instrument itself should meet. */
  instrumentStandard: string[];
  illustrations: Illustration[];
  /** Instrument-level principles that apply on every system (true-RMS, LoZ, PI, 62 % rule...). */
  principles: { heading: string; body: string[] }[];
  procedures: Procedure[];
  readings: ExpectedReading[];
  meter: MeterChecks;
  mistakes: string[];
  safety: string[];
  /** Repair-centre guides and hubs this page links to. Paths are validated by test. */
  related: { href: string; label: string }[];
  /** Sources cited in the page body text (principles, safety), in addition to the readings. */
  citedIn: SourceId[];
}
