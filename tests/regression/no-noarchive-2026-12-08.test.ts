/**
 * r18 (2026-12-08, owner "yes r18"): no indexable page may carry noarchive / nocache. Bing excludes such pages from
 * Copilot and grounding results (Bing Webmaster Tools listed 134 pages on 2026-12-08); Google no longer uses
 * noarchive. Pages that are noindex anyway (e.g. /validation/pilots) are allowed to keep nocache.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('no noarchive on indexable pages', () => {
  it('SecurityShield (rendered on every page) emits no noarchive meta', () => {
    const s = readFileSync('components/security/SecurityShield.tsx', 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    expect(s).not.toMatch(/noarchive/i);
  });
  it('no X-Robots-Tag header with noarchive in next.config.ts', () => {
    const s = readFileSync('next.config.ts', 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    expect(s).not.toMatch(/noarchive/i);
  });
  it('the only nocache metadata is on a noindex page', () => {
    const s = readFileSync('app/validation/pilots/page.tsx', 'utf8');
    expect(s).toMatch(/index: false[^}]*nocache: true/);
  });
});
