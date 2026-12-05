import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * 2026-12-05, owner-approved. Kenyan visitors enter Vercel at the Mumbai
 * edge (x-vercel-id: bom1::...). On a CDN miss Vercel forwards the request to
 * the function region, where the ISR cache lives. With the region in Cape Town
 * (cpt1), every cold page paid a Mumbai <-> Cape Town round trip: 1.2-3.3 s
 * first visit against 0.33 s warm, measured on 12 pages. The function region
 * is now bom1. That is also cheaper than cpt1 on every Vercel price line, and
 * the Neon database (iad1) is no further away.
 */
describe('Vercel function region', () => {
  it('runs in Mumbai (bom1), where Kenyan traffic enters', () => {
    const v = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8'));
    expect(v.regions).toEqual(['bom1']);
  });
});
