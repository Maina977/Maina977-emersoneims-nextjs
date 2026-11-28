/**
 * CA-56 (2026-12-14): AquaScan keeps Inter for Greek, latin-ext and punctuation
 * glyphs (Ω ρ σ μ Δ λ, Š Ž, † ‡ ‰) by self-hosting the Inter subset files, with
 * no request to any Google font host.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const css = read('app/aquascan-pro-v3/inter-self-hosted.css');
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('CA-56 self-hosted Inter for AquaScan', () => {
  it('every @font-face points at a woff2 file that exists in public/', () => {
    const urls = [...rules.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBe(42);
    for (const u of new Set(urls)) {
      expect(u.startsWith('/fonts/inter-v20/') && u.endsWith('.woff2')).toBe(true);
      const f = join(root, 'public', u);
      expect(existsSync(f)).toBe(true);
      expect(statSync(f).size).toBeGreaterThan(5000);
    }
  });

  it('no Google font host is requested', () => {
    expect(rules).not.toMatch(/googleapis|gstatic|@import/);
    expect(read('external/borehole-ai-engine/src/styles.css')).not.toMatch(/@import[^;]*fonts\.googleapis/);
  });

  it('the Greek subset is covered (U+0370-03FF) and Inter comes first in the engine font stack', () => {
    expect(rules).toMatch(/U\+0370-0377/);
    expect(read('external/borehole-ai-engine/src/styles.css')).toMatch(/--font: 'Inter', var\(--font-inter\)/);
    expect(read('app/aquascan-pro-v3/page.tsx')).toContain("import './inter-self-hosted.css';");
  });

  it('the site CSP allows the fonts from our own domain', () => {
    expect(read('next.config.ts')).toMatch(/font-src 'self'/);
  });
});
