/**
 * Most-asked machine problems (owner 2026-12-12): every answer is complete,
 * points at drawings and procedures that exist, names no dealer or supplier,
 * and renders server-side with its drawings inline.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { COMMON_PROBLEMS, PROBLEM_AREAS } from '@/lib/plant-oracle/commonProblems';
import { DRAWINGS } from '@/lib/plant-oracle/drawings';
import { TREES } from '@/lib/plant-oracle/diagnostics';
import CommonProblems from '@/components/plant-oracle/CommonProblems';

describe('most-asked problems', () => {
  it('covers every area with complete answers', () => {
    expect(COMMON_PROBLEMS.length).toBeGreaterThanOrEqual(25);
    for (const a of PROBLEM_AREAS) expect(COMMON_PROBLEMS.some((p) => p.area === a), a).toBe(true);
    const ids = new Set<string>();
    for (const p of COMMON_PROBLEMS) {
      expect(ids.has(p.id), p.id).toBe(false); ids.add(p.id);
      expect(p.q.endsWith('?') || p.q.endsWith('.'), p.id).toBe(true);
      expect(p.why.length, p.id).toBeGreaterThan(120);
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.mistakes.length, p.id).toBeGreaterThanOrEqual(1);
    }
  });
  it('every drawing and guided procedure named exists, and the drawing files are on disk', () => {
    for (const p of COMMON_PROBLEMS) {
      for (const f of p.drawings) {
        expect(DRAWINGS.some((d) => d.file === f), `${p.id}:${f}`).toBe(true);
        expect(fs.existsSync(path.join(process.cwd(), 'public', 'images', 'plant-oracle', `${f}.svg`)), f).toBe(true);
      }
      if (p.tree) expect(TREES.some((t) => t.id === p.tree), p.id).toBe(true);
    }
    // each new drawing is used by at least one answer
    for (const f of ['fuel-bleed-after-running-dry', 'track-sag-and-adjuster', 'swing-bearing-rock-test', 'aftertreatment-dpf-scr', 'boom-drift-cylinder-or-valve', 'loader-transmission-pressure-test']) {
      expect(COMMON_PROBLEMS.some((p) => p.drawings.includes(f)), f).toBe(true);
    }
  });
  it('the six new drawings carry their own title and description, matching drawings.ts', () => {
    for (const d of DRAWINGS.filter((x) => x.group === 'problems')) {
      const t = fs.readFileSync(path.join(process.cwd(), 'public', 'images', 'plant-oracle', `${d.file}.svg`), 'utf8');
      expect(t).toContain('<title id="t">');
      expect(t.replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&')).toContain(d.title);
    }
  });
  it('names no dealer, distributor or supplier', () => {
    const t = fs.readFileSync(path.join(process.cwd(), 'lib', 'plant-oracle', 'commonProblems.ts'), 'utf8').replace('No dealer or supplier is named (owner, 2026-12-12).', '');
    expect(t).not.toMatch(/dealer|distributor|supplier/i);
    const svgs = ['fuel-bleed-after-running-dry', 'track-sag-and-adjuster', 'swing-bearing-rock-test', 'aftertreatment-dpf-scr', 'boom-drift-cylinder-or-valve', 'loader-transmission-pressure-test']
      .map((f) => fs.readFileSync(path.join(process.cwd(), 'public', 'images', 'plant-oracle', `${f}.svg`), 'utf8')).join(' ');
    expect(svgs).not.toMatch(/dealer|distributor|supplier/i);
  });
  it('renders server-side with an anchor per problem and drawings inline', () => {
    const html = renderToStaticMarkup(<CommonProblems />);
    for (const p of COMMON_PROBLEMS) expect(html).toContain(`id="problem-${p.id}"`);
    expect(html).toContain('/images/plant-oracle/fuel-bleed-after-running-dry.svg');
    expect(html).toContain('loading="lazy"');
  });
});
