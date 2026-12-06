/**
 * r10 (2026-12-06): /hub/product-intelligence no longer mounts the sample catalogue with invented
 * prices, stock and "Authorised dealer verified" wording. The page must stay free of those claims.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const page = fs.readFileSync(path.join(process.cwd(), 'app/hub/product-intelligence/page.tsx'), 'utf8');
const code = page.replace(/\/\*[\s\S]*?\*\//g, '');

describe('product intelligence withdrawal', () => {
  it('does not mount the sample catalogue', () => {
    expect(code).not.toMatch(/ProductIntelligenceClient/);
  });
  it('makes no dealer or authenticity-workflow claim and shows no KES prices', () => {
    expect(code).not.toMatch(/authori[sz]ed dealer|6-step|KES\s?\d/i);
  });
  it('links only to routes that exist', () => {
    const hrefs = [...code.matchAll(/'(\/[a-z0-9\-/]+)'\]/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(8);
    const exists = (r: string) => {
      const p = path.join(process.cwd(), 'app', r, 'page.tsx');
      if (fs.existsSync(p)) return true;
      const svc = r.match(/^\/services\/([a-z0-9-]+)$/);
      if (svc) return fs.readFileSync(path.join(process.cwd(), 'lib/services/allServices.ts'), 'utf8').includes(`slug: '${svc[1]}'`);
      const hub = r.match(/^\/repair-centre\/([a-z0-9-]+)$/);
      if (hub) return fs.readFileSync(path.join(process.cwd(), 'lib/repair-centre/index.ts'), 'utf8').includes(`slug: '${hub[1]}'`);
      return false;
    };
    for (const h of hrefs) expect(exists(h), h).toBe(true);
  });
});
