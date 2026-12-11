/**
 * Building Suite Pro: pricing register (Stage 4, 2026-12-11).
 *
 * The register is a rates file (lib/qs/rateBuildUp, format
 * building-suite-pro/rates v2). Every record carries its source, dates,
 * geography, VAT treatment, delivery assumption, basis, confidence and status.
 * This module adds:
 * - adding or replacing a record through the same strict parser, so a record
 *   that would be refused on import is refused here too;
 * - each record's age from its price date (the publication date, or the
 *   retrieval date when none is stated), flagged against a threshold that the
 *   user enters (never assumed);
 * - which bill items use each record (build-up lines and single rates cite it
 *   as "[code]");
 * - export as a rates file for the next project.
 */
import { parseRatesFile, RATES_FILE_FORMAT, RATES_FILE_VERSION, RatesFileError, type RateRecord, type RatesFile } from './rateBuildUp';
import type { ItemDraft } from './project';

export const PRICING_REGISTER_VERSION = 'qs-pricing-register 1.0.0 (2026-12-11)';

/** The date a record's price applies from: publication, else retrieval. */
export const priceDate = (r: RateRecord) => (r.publicationDate !== 'not stated' ? r.publicationDate : r.retrievalDate);

export function ageDays(r: RateRecord, today: string): number {
  const ms = Date.parse(today) - Date.parse(priceDate(r));
  return Math.floor(ms / 86400000);
}

/** Validates through the import parser: the same rules everywhere. */
function validated(dataset: string, licence: string, records: unknown[]): RatesFile {
  return parseRatesFile(JSON.stringify({ format: RATES_FILE_FORMAT, version: RATES_FILE_VERSION, dataset, licence, records }));
}

/** A new register: a dataset name, a permitted-use statement and its first record. */
export function newRegister(dataset: string, licence: string, first: unknown): RatesFile {
  return validated(dataset, licence, [first]);
}

/** Adds a record, or replaces the one with the same code (`replace` must be true to overwrite). */
export function upsertRecord(file: RatesFile, record: unknown, replace = false): RatesFile {
  const code = (record as { code?: unknown })?.code;
  const exists = file.records.some((r) => r.code === code);
  if (exists && !replace) throw new RatesFileError(`Code ${String(code)} is already in the register: choose "replace" to update it`);
  const records = exists ? file.records.map((r) => (r.code === code ? record : r)) : [...file.records, record];
  return validated(file.dataset, file.licence, records);
}

export function removeRecord(file: RatesFile, code: string): RatesFile | null {
  const records = file.records.filter((r) => r.code !== code);
  return records.length ? validated(file.dataset, file.licence, records) : null;
}

/** Bill items whose build-up lines or single-rate source cite each record. */
export function usage(file: RatesFile, items: ItemDraft[]): Map<string, string[]> {
  const out = new Map<string, string[]>(file.records.map((r) => [r.code, []]));
  for (const it of items) {
    const texts = [it.source, ...(it.buildUp?.resources ?? []).map((x) => x.source)];
    for (const r of file.records) if (texts.some((t) => t.includes(`[${r.code}]`))) out.get(r.code)!.push(it.code);
  }
  return out;
}

export interface RegisterRow { record: RateRecord; date: string; ageDays: number; stale: boolean | null; usedBy: string[] }
/** Rows for display. `staleAfterDays` null = no threshold entered: ages shown, nothing flagged. */
export function registerRows(file: RatesFile, items: ItemDraft[], today: string, staleAfterDays: number | null): RegisterRow[] {
  const used = usage(file, items);
  return file.records.map((record) => {
    const age = ageDays(record, today);
    return { record, date: priceDate(record), ageDays: age, stale: staleAfterDays === null ? null : age > staleAfterDays, usedBy: used.get(record.code) ?? [] };
  });
}

export function exportRegister(file: RatesFile): string {
  return JSON.stringify({ format: RATES_FILE_FORMAT, version: RATES_FILE_VERSION, dataset: file.dataset, licence: file.licence, records: file.records }, null, 2);
}
