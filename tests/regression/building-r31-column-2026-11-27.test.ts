/**
 * Register R-31 (P1-D §6): a column check (there was none; padFooting only
 * took a column size). Superseded 2026-12-06 (audit F3): the concentric N_Rd
 * ignored the minimum eccentricity e0 = max(h/30, 20 mm). The check is now
 * axial force with bending by strain compatibility, slenderness against λlim
 * and, for slender columns, the nominal curvature method; see
 * building-suite-audit-fixes-2026-12-06.test.ts for the full hand workings.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import * as c from '@/lib/wizard-api/buildingCalcs';
import { dispatch } from '@/lib/wizard-api/dispatcher';

type Out = Record<string, any> & { checks: Array<{ check: string; pass: boolean }>; overall: string };
const run = (b: Record<string, unknown>) => c.runCalc(c.rcColumn, b) as Out;
const BASE = { b_mm: 400, h_mm: 400, As_mm2: 1257, d2_mm: 50, fck_MPa: 30, fyk_MPa: 500, M01_kNm: 0, M02_kNm: 0 };

describe('R-31 RC column (axial force with bending, 2026-12-06)', () => {
  it('400 × 400, 4T20 = 1,257 mm², C30, B500, N_Ed 600 kN, l0 2.4 m: short, minimum eccentricity governs, PASS', () => {
    // fcd = 17.0; ω = 1,257·434.78/(160,000·17) = 0.2009; B = √(1.4018) = 1.184; n = 600,000/2,720,000 = 0.2206.
    // λ = 2,400/115.47 = 20.8; λlim = 20·0.7·1.184·0.7/√0.2206 = 11.60/0.4697 = 24.7 → short.
    // ei = 2,400/400 = 6 mm → M02 = 600·0.006 = 3.6 kNm < e0·N = 600·0.020 = 12.0 kNm → M_Ed = 12.0 kNm.
    // N_Rd,max = 17·(160,000 − 1,257) + 400·1,257 = 2,698,631 + 502,800 = 3,201.4 kN.
    const o = run({ ...BASE, NEd_kN: 600, l0_m: 2.4 });
    const p = o.planes[0];
    expect([o.N_Rd_max_kN, p.lambda, p.lambda_lim, p.slender, p.ei_mm, p.M02_kNm, p.M_Ed_kNm]).toEqual([3201.4, 20.8, 24.7, false, 6, 3.6, 12]);
    expect(p.governed_by).toMatch(/minimum eccentricity/);
    expect(o.overall).toMatch(/^PASS/);
    // As,min = max(0.1·600,000/434.78 = 138, 0.002·160,000 = 320) = 320; As,max = 6,400.
    expect([o.As_min_mm2, o.As_max_mm2]).toEqual([320, 6400]);
  });
  it('too little steel fails As,min; missing inputs are named; the route and the Engineering+ form exist', async () => {
    const o = run({ ...BASE, As_mm2: 300, NEd_kN: 600, l0_m: 2.4 });
    expect(o.checks.find((x) => /As,min/.test(x.check))!.pass).toBe(false);
    expect((c.rcColumn({ b_mm: 400 }) as { missing: string[] }).missing).toEqual(['h_mm', 'As_mm2', 'd2_mm', 'fck_MPa', 'fyk_MPa', 'NEd_kN', 'l0_m', 'M01_kNm', 'M02_kNm']);
    const res = await dispatch(new NextRequest('http://localhost/api/rc/column/axial', { method: 'POST', body: JSON.stringify({ ...BASE, NEd_kN: 600, l0_m: 2.4 }), headers: { 'content-type': 'application/json' } }), ['column', 'axial'], 'rc');
    expect((await res.json()).data.N_Rd_max_kN).toBe(3201.4);
    const html = readFileSync(join(__dirname, '..', '..', 'public', 'eims-building-suite-v20261105.html'), 'utf8');
    expect(html).toContain("ep:'/api/rc/column/axial'");
  });
});
