/**
 * Measurement reference data rules: every number sourced, every illustration
 * drawn, every link real, no promotion or claims.
 */
import { describe, it, expect } from 'vitest';
import { INSTRUMENTS, INSTRUMENT_SLUGS } from '@/lib/measurements';
import { SOURCES, SOURCE_BY_ID } from '@/lib/measurements/sources';
import { JOBS, INDEX_SOURCES } from '@/lib/measurements/overview';
import { DRAWINGS } from '@/components/measurements/illustrations';
import { REPAIR_HUBS, REPAIR_ARTICLES } from '@/lib/repair-centre';

const HAS_NUMBER = /\d/;

describe('correct-reading tables', () => {
  for (const g of INSTRUMENTS) {
    it(`${g.slug}: every row has a source; every row with a number names a registered source`, () => {
      expect(g.readings.length).toBeGreaterThanOrEqual(3);
      for (const r of g.readings) {
        const label = `${g.slug} / ${r.quantity}`;
        expect(r.source.trim(), label).not.toBe('');
        if (HAS_NUMBER.test(r.expected) || HAS_NUMBER.test(r.tolerance)) {
          expect(r.sourceIds.length, label).toBeGreaterThan(0);
        }
        for (const id of r.sourceIds) expect(SOURCE_BY_ID[id], `${label}: ${id}`).toBeDefined();
        if (r.basis === 'rule-of-thumb') expect(r.source, label).toMatch(/basis|because|practice/i);
      }
    });
  }
  it('citedIn and index sources all resolve', () => {
    for (const g of INSTRUMENTS) for (const id of g.citedIn) expect(SOURCE_BY_ID[id], `${g.slug}: ${id}`).toBeDefined();
    for (const id of INDEX_SOURCES) expect(SOURCE_BY_ID[id], id).toBeDefined();
  });
  it('sources have unique ids and https URLs', () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
    for (const s of SOURCES) expect(s.url, s.id).toMatch(/^https:\/\//);
  });
});

describe('instrument pages are distinct and complete', () => {
  it('unique slugs, titles (≤ 60 chars) and descriptions (≤ 200 chars)', () => {
    expect(new Set(INSTRUMENT_SLUGS).size).toBe(INSTRUMENTS.length);
    expect(new Set(INSTRUMENTS.map((g) => g.metaTitle)).size).toBe(INSTRUMENTS.length);
    expect(new Set(INSTRUMENTS.map((g) => g.metaDescription)).size).toBe(INSTRUMENTS.length);
    for (const g of INSTRUMENTS) {
      expect(g.metaTitle.length, g.slug).toBeLessThanOrEqual(60);
      expect(g.metaDescription.length, g.slug).toBeLessThanOrEqual(200);
    }
  });
  for (const g of INSTRUMENTS) {
    it(`${g.slug}: ≥ 3 illustrations, all drawn; procedures; checks; mistakes; safety`, () => {
      expect(g.illustrations.length).toBeGreaterThanOrEqual(3);
      for (const ill of g.illustrations) {
        expect(DRAWINGS[ill.key], ill.key).toBeDefined();
        expect(ill.title.length).toBeGreaterThan(10);
        expect(ill.description.length).toBeGreaterThan(40);
      }
      expect(g.procedures.length).toBeGreaterThanOrEqual(2);
      for (const p of g.procedures) expect(g.systems, `${g.slug}: ${p.title}`).toContain(p.system);
      expect(g.meter.checks.length).toBeGreaterThanOrEqual(3);
      expect(g.meter.errors.length).toBeGreaterThanOrEqual(3);
      expect(g.mistakes.length).toBeGreaterThanOrEqual(3);
      expect(g.safety.length).toBeGreaterThanOrEqual(3);
    });
  }
  it('illustration keys are unique across pages', () => {
    const keys = INSTRUMENTS.flatMap((g) => g.illustrations.map((i) => i.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('the measurement slug can never collide with a repair hub', () => {
    expect(REPAIR_HUBS.map((h) => h.slug)).not.toContain('measurements');
  });
});

describe('links', () => {
  const hubs = new Set(REPAIR_HUBS.map((h) => `/repair-centre/${h.slug}`));
  const articles = new Set(REPAIR_ARTICLES.map((a) => `/repair-centre/${a.hub}/${a.slug}`));
  const measures = new Set(INSTRUMENT_SLUGS.map((s) => `/repair-centre/measurements/${s}`));
  it('every related link is a real hub, guide or measurement page', () => {
    for (const g of INSTRUMENTS) {
      expect(g.related.length, g.slug).toBeGreaterThanOrEqual(3);
      for (const r of g.related) expect(hubs.has(r.href) || articles.has(r.href) || measures.has(r.href), `${g.slug}: ${r.href}`).toBe(true);
    }
  });
  it('every job row names real instruments', () => {
    for (const j of JOBS) for (const s of j.instruments) expect(INSTRUMENT_SLUGS, j.job).toContain(s);
  });
});

describe('writing rules', () => {
  const all = JSON.stringify(INSTRUMENTS);
  it('no prices', () => expect(all).not.toMatch(/\bKES\b|\bKsh\b|USD|\$\s?\d/));
  it('no certified / guaranteed claims', () => expect(all).not.toMatch(/\bcertified\b|\bguarantee/i));
  it('no meter model is recommended (models appear only as cited spec examples)', () => {
    expect(all).not.toMatch(/\b(recommend|best|buy)\b[^.]{0,40}\b(Fluke|Megger|Hioki|Chauvin|Seaward|Metrel)\b/i);
  });
});
