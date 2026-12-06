/**
 * Building Suite independent audit, 2026-12-06 (tool-audit-2026-12-06/BUILDING-SUITE.md):
 * F2-F11 and the former 501 calculators. Every expected value below is worked by
 * hand in the comment above it; tolerances only cover the tool's own rounding.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import * as c from '@/lib/wizard-api/buildingCalcs';
import { frameAnalyze } from '@/lib/wizard-api/frame2d';
import { dispatch } from '@/lib/wizard-api/dispatcher';
import { bspFeatureHref } from '@/lib/buildingSuitePro/featureRoutes';

type O = Record<string, any>;
const ROOT = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const HTML = read('public/eims-building-suite-v20261105.html');
const run = (fn: (b: c.Body) => unknown, b: O) => c.runCalc(fn, b) as O;

/** Every number anywhere in a result is finite (no NaN or Infinity reaches the UI). */
function allFinite(v: unknown): boolean {
  if (typeof v === 'number') return Number.isFinite(v);
  if (Array.isArray(v)) return v.every(allFinite);
  if (v && typeof v === 'object') return Object.values(v).every(allFinite);
  return true;
}
async function post(path: string, body: O) {
  const [, , prefix, ...rest] = path.split('/');
  const res = await dispatch(new NextRequest(`http://localhost${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }), rest, prefix);
  return { status: res.status, json: (await res.json()) as O };
}

// ─────────────────────────────── F3: RC column ───────────────────────────────
const COL = { b_mm: 400, h_mm: 400, As_mm2: 1810, d2_mm: 50, fck_MPa: 30, fyk_MPa: 500, l0_m: 1.2, M01_kNm: 0, M02_kNm: 0 };

describe('F3 RC column: EN 1992-1-1 axial force with bending', () => {
  it('pure compression: N_Rd,max = fcd·(Ac − As) + 400·As = 3,413.2 kN (the old concentric value, now only the upper bound)', () => {
    // fcd = 0.85·30/1.5 = 17.0 MPa; σs at εc2 = 0.002 is 200,000·0.002 = 400 MPa (< fyd 434.8).
    // 17.0·(160,000 − 1,810) + 400·1,810 = 2,689,230 + 724,000 = 3,413,230 N.
    expect(run(c.rcColumn, { ...COL, NEd_kN: 1000 }).N_Rd_max_kN).toBe(3413.2);
  });

  it('strain compatibility point x = 200 mm (pivot B): N = 1,085.57 kN gives M_Rd = 244.3 kNm', () => {
    // Parabola-rectangle block for εcu2 = 0.0035, εc2 = 0.002: α = 17/21 = 0.80952, centroid 0.41597·x.
    // Fc = 0.80952·17·400·200 = 1,100,952 N at 83.19 mm from the compressed face.
    // Top bars (905 mm² at 50 mm): ε = 0.0035·150/200 = 0.002625 > εyd 0.002174, σ = 434.78 − 17 (displaced concrete) → +378,093 N.
    // Bottom bars (905 mm² at 350 mm): ε = −0.002625 → −434.78·905 = −393,478 N.
    // N = 1,100,952 + 378,093 − 393,478 = 1,085,567 N.
    // M about mid-depth = 1,100,952·(200 − 83.19) + 378,093·150 + 393,478·150 = 128.60 + 56.71 + 59.02 = 244.33 kNm.
    const o = run(c.rcColumn, { ...COL, NEd_kN: 1085.567 });
    expect(Math.abs(o.planes[0].M_Rd_kNm - 244.3)).toBeLessThanOrEqual(0.1);
  });

  it('audit case 400 × 400, 4T24, C30, N_Ed 3,300 kN: FAIL (was "PARTIAL: checks made pass" at a concentric 3,413 kN)', () => {
    // e0 = max(400/30 = 13.3, 20) = 20 mm governs over ei = 1,200/400 = 3 mm.
    // N_Rd at e = 20 mm by strain compatibility = 3,058.4 kN: the same class as BS 8110 Eq. 38,
    // 0.4·37·158,190 + 0.75·1,810·500 = 2,341,212 + 678,750 = 3,020 kN, and about 10% below 3,413.
    const o = run(c.rcColumn, { ...COL, NEd_kN: 3300 });
    expect(o.N_Rd_at_design_e_kN).toBe(3058.4);
    expect(o.N_Rd_at_design_e_kN).toBeLessThan(3413.2 * 0.92);
    expect(o.overall).toMatch(/^FAIL/);
    expect(o.planes[0].governed_by).toMatch(/minimum eccentricity/);
    expect(o.planes[0].e0_mm).toBe(20);
    // The same column at 2,900 kN passes: M_Ed = 2,900·0.020 = 58.0 kNm ≤ M_Rd.
    const p = run(c.rcColumn, { ...COL, NEd_kN: 2900 });
    expect(p.overall).toMatch(/^PASS/);
    expect(p.M_Ed_kNm).toBe(58);
    expect(p.utilisation).toBeCloseTo(2900 / 3058.4, 2);
  });

  it('slender column by nominal curvature (§5.8.8), hand-worked end to end', () => {
    // 300 × 300, As 1,257 (4T20), d2 45, C30, B500, N 1,000 kN, l0 4.0 m, M01 20, M02 40 kNm (single curvature), φef 1.0.
    // n = 1,000,000/(90,000·17) = 0.6536; ω = 1,257·434.78/1,530,000 = 0.3572.
    // λ = 4,000/(300/√12 = 86.60) = 46.2. λlim = 20·A·B·C/√n, A = 1/(1 + 0.2) = 0.8333,
    // B = √(1 + 2·0.3572) = 1.3094, rm = 20/40 = 0.5 → C = 1.2: λlim = 26.19/0.8085 = 32.4 → slender.
    // ei = 4,000/400 = 10 mm: M02 = 40 + 10 = 50, M01 = 20 + 10 = 30 kNm.
    // 1/r0 = (434.78/200,000)/(0.45·255) = 1.8945e-5 /mm; Kr = (1.3572 − 0.6536)/(1.3572 − 0.4) = 0.735;
    // β = 0.35 + 30/200 − 46.19/150 = 0.1921, Kφ = 1.192; e2 = 0.735·1.192·1.8945e-5·4,000²/10 = 26.6 mm → M2 = 26.6 kNm.
    // M0e = max(0.6·50 + 0.4·30 = 42, 0.4·50 = 20) = 42; M_Ed = max(50, 42 + 26.6 = 68.6, 30 + 13.3, e0·N = 20) = 68.6 kNm.
    // M_Rd at N = 1,000 kN (x ≈ 204.8 mm, pivot B): Fc = 0.80952·17·300·204.8 = 845.4 kN at 85.2 mm → 54.8 kNm;
    // top bars yield, (434.78 − 17)·628.5 = 262.6 kN·0.105 = 27.6; bottom σ = 700·(204.8 − 255)/204.8 = −171.8 MPa → 11.3 kNm.
    // M_Rd ≈ 93.7 kNm.
    const o = run(c.rcColumn, { b_mm: 300, h_mm: 300, As_mm2: 1257, d2_mm: 45, fck_MPa: 30, fyk_MPa: 500, NEd_kN: 1000, l0_m: 4, M01_kNm: 20, M02_kNm: 40, phi_ef: 1 });
    const h = o.planes[0];
    expect([h.lambda, h.lambda_lim, h.slender, h.ei_mm, h.M02_kNm, h.M01_kNm, h.M0e_kNm, h.e2_mm, h.M2_kNm, h.Kr, h.Kphi, h.c]).toEqual([46.2, 32.4, true, 10, 50, 30, 42, 26.6, 26.6, 0.735, 1.192, 10]);
    expect(h.M_Ed_kNm).toBe(68.6);
    expect(Math.abs(h.M_Rd_kNm - 93.7)).toBeLessThanOrEqual(0.15);
    // Biaxial (§5.8.9): the b plane is also slender (rm = 1, C = 0.7, λlim = 18.9) and carries M2 = 26.6 kNm,
    // so Eq. 5.38b fails (68.6/26.6 is between 0.2 and 5) and Eq. 5.39 applies with
    // N_Rd = 90,000·17 + 1,257·434.78 = 2,076.5 kN, N/N_Rd = 0.4816 → a = 1 + 0.5·(0.4816 − 0.1)/0.6 = 1.318.
    // (68.6/93.7)^1.318 + (26.6/93.7)^1.318 = 0.662 + 0.190 = 0.852 ≤ 1.
    expect(o.biaxial.required).toBe(true);
    expect(o.biaxial.exponent_a).toBe(1.318);
    expect(Math.abs(o.biaxial.criterion - 0.852)).toBeLessThanOrEqual(0.002);
    expect(o.overall).toMatch(/^PASS: all 5 checks pass/);
  });

  it('refuses rather than guesses: slender without φef, |M01| > |M02|, d2 too large, As in cm², λ > 140, missing fields named', () => {
    const slender = run(c.rcColumn, { ...COL, l0_m: 3, NEd_kN: 1000 });
    expect(slender.missing).toEqual(['phi_ef']);
    expect(run(c.rcColumn, { ...COL, NEd_kN: 1000, M01_kNm: 50, M02_kNm: 20 }).error).toMatch(/\|M02\| ≥ \|M01\|/);
    expect(run(c.rcColumn, { ...COL, NEd_kN: 1000, d2_mm: 200 }).missing).toEqual(['d2_mm']);
    expect(run(c.rcColumn, { ...COL, NEd_kN: 1000, As_mm2: 18100 }).error).toMatch(/8% of the section/);
    expect(run(c.rcColumn, { ...COL, NEd_kN: 1000, l0_m: 20, phi_ef: 1 }).error).toMatch(/λ = 140/);
    expect(run(c.rcColumn, { b_mm: 400 }).missing).toEqual(['h_mm', 'As_mm2', 'd2_mm', 'fck_MPa', 'fyk_MPa', 'NEd_kN', 'l0_m', 'M01_kNm', 'M02_kNm']);
    expect(run(c.rcColumn, { ...COL, NEd_kN: -5 }).error).toMatch(/compressive/);
  });

  it('over-capacity and huge loads give a FAIL with finite numbers, never NaN or Infinity', () => {
    for (const NEd of [3413.2, 5000, 99999]) {
      // High n lowers λlim, so these count as slender: φef = 0 is given for the nominal curvature method.
      const o = run(c.rcColumn, { ...COL, NEd_kN: NEd, phi_ef: 0 });
      expect(o.overall).toMatch(/^FAIL/);
      expect(allFinite(o)).toBe(true);
    }
  });

  it('is live in the suite: PRO_LIVE_EPS lists it and the form sends the new fields', () => {
    expect(HTML).toMatch(/'\/api\/rc\/column\/axial'/);
    const live = /const PRO_LIVE_EPS = new Set\(\[([\s\S]*?)\]\);/.exec(HTML)![1];
    expect(live).toContain("'/api/rc/column/axial'");
    for (const k of ['d2_mm', 'M01_kNm', 'M02_kNm', 'phi_ef', 'l0_b_m']) expect(HTML).toContain(`{k:'${k}'`);
  });
});

// ───────────────────── F2: sound insulation, slab, exchange rates ─────────────────────
describe('F2 working calculators are reachable', () => {
  const live = /const PRO_LIVE_EPS = new Set\(\[([\s\S]*?)\]\);/.exec(HTML)![1];
  it('sound insulation: 200 mm block at 2,000 + two 13 mm plaster coats at 1,300 → Rw 56.9 dB, flanking excluded', () => {
    // m′ = 0.2·2,000 + 2·0.013·1,300 = 400 + 33.8 = 433.8 kg/m²; Rw = 37.5·lg(433.8) − 42 = 37.5·2.6373 − 42 = 56.9 dB.
    const o = run(c.soundInsulation, { layers: [{ thickness_m: 0.2, density_kg_m3: 2000 }, { thickness_m: 0.013, density_kg_m3: 1300 }, { thickness_m: 0.013, density_kg_m3: 1300 }] });
    expect([o.mass_kg_m2, o.Rw_dB]).toEqual([433.8, 56.9]);
    expect(o.not_checked.join(' ')).toMatch(/flanking/);
    expect(run(c.soundInsulation, { layers: [{ thickness_m: 0.1, density_kg_m3: 1000 }] }).error).toMatch(/valid from 150 kg\/m²/);
    expect(live).toContain("'/api/arch/acoustics/airborne'");
  });
  it('slab: 12 × 8 × 0.15 = 14.400 m³; less a 2.4 × 1.2 stair opening (0.432 m³) = 13.968 m³; has a QS+ tile', () => {
    const o = run(c.slabConcrete, { length_m: 12, width_m: 8, thickness_m: 0.15, openings: [{ description: 'stair', length_m: 2.4, width_m: 1.2 }] });
    expect([o.gross_volume_m3, o.deductions_m3, o.net_volume_m3]).toEqual([14.4, 0.432, 13.968]);
    expect(run(c.slabConcrete, { length_m: 12, width_m: 8, thickness_m: 150 }).error).toMatch(/0\.15 = 150 mm/);
    expect(HTML).toMatch(/\{id:'qs_slab', grp:'QS\+'[\s\S]*?ep:'\/api\/qs\/takeoff\/slab'/);
    expect(live).toContain("'/api/qs/takeoff/slab'");
  });
  it('exchange rates: /api/global/* now has a route (it was a 404), and QS+ is no longer hidden', () => {
    expect(existsSync(join(ROOT, 'app', 'api', 'global', '[...path]', 'route.ts'))).toBe(true);
    expect(read('app/api/global/[...path]/route.ts')).toMatch(/dispatch\(req, path, 'global'\)/);
    expect(live).toContain("'/api/global/fx/rates'");
    expect(HTML).not.toMatch(/HIDE_MODES = new Set\(\[[^\]]*'qsPro'/);
  });
});

// ─────────────────────────────── F10: building code ───────────────────────────────
describe('F10 no design codes credited to the NCA', () => {
  it('/api/global/building-code is "not available" (501), with no NCA attribution', async () => {
    const r = await post('/api/global/building-code', { country: 'KE' });
    expect(r.status).toBe(501);
    expect(JSON.stringify(r.json)).not.toMatch(/National Construction Authority|NCA/);
    expect(read('lib/wizard-api/dispatcher.ts')).not.toMatch(/source: 'National Construction Authority/);
  });
});

// ─────────────────────────────── F4: take-off reachable ───────────────────────────────
describe('F4 the measured take-off and BOQ is reachable', () => {
  const cfg = read('next.config.ts');
  it('/qs, /boq and /quantity-surveying redirect to /solutions/building/takeoff', () => {
    for (const s of ['qs', 'boq', 'quantity-surveying']) {
      expect(cfg).toContain(`{ source: '/${s}', destination: '/solutions/building/takeoff', permanent: true }`);
      expect(bspFeatureHref(s)).toBe('/solutions/building/takeoff');
    }
    expect(bspFeatureHref('safety')).toBe('/solutions/building?mode=safety#safety');
  });
  it('linked from the suite (QS+, offline notice, working list) and the guide; its noindex is unchanged', () => {
    expect((HTML.match(/href="\/solutions\/building\/takeoff"/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(read('components/tools/guides/BuildingSuiteGuide.tsx')).toContain("href: '/solutions/building/takeoff'");
    expect(read('app/solutions/building/takeoff/page.tsx')).toMatch(/robots: \{ index: false, follow: false \}/);
  });
});

// ─────────────────────────────── F5, F11 ───────────────────────────────
describe('F5 and F11', () => {
  it('F5: no unsourced "Kenya 20-30 m/s" and no pre-filled 24 m/s basic wind velocity', () => {
    expect(read('lib/wizard-api/buildingCalcs.ts')).not.toMatch(/Kenya is about 20-30/);
    expect(HTML).toMatch(/\{k:'vb_ms',type:'number',def:'',/);
    expect((run(c.windEurocode, { height_m: 10, terrain_category: 'II' }) as O).missing).toEqual(['vb_ms']);
  });
  it('F11: the "working online now" list is generated from PRO_LIVE_EPS, not typed by hand', () => {
    expect(HTML).toMatch(/function proWorkingOnlineNow\(\)\{\s*const live=PRO_CATALOG\.filter\(proIsLive\)/);
    expect(HTML).not.toMatch(/Working online now: daylight factor/);
    // Every live endpoint has a tile, so the generated list names each one.
    const live = [.../const PRO_LIVE_EPS = new Set\(\[([\s\S]*?)\]\);/.exec(HTML)![1].matchAll(/'(\/api\/[^']+)'/g)].map((m) => m[1]);
    for (const ep of live) expect(HTML, ep).toContain(`ep:'${ep}'`);
    for (const ep of ['/api/arch/egress', '/api/arch/ventilation', '/api/arch/accessibility/check']) expect(live).toContain(ep);
  });
});

// ─────────────────────────────── F8: EC7 sliding ───────────────────────────────
describe('F8 EN 1997-1 §6.5.3(10) sliding uses φ′cv, not the peak φ′', () => {
  const base = { condition: 'drained', c_kPa: 0, phi_deg: 34, gamma_kN_m3: 18, B_m: 2, L_m: 2, Df_m: 1, Gk_kN: 500, Qk_kN: 0, H_kN: 100 };
  it('cast in place, φ′cv,k = 28°: C1 R = 500·tan 28° = 265.9 kN; C2 R = 500·(tan 28°/1.25) = 212.7 kN', () => {
    // tan 28° = 0.53171 → C1 (γφ = 1.0): 265.85 kN. C2: tan δd = 0.53171/1.25 = 0.42537 → 212.68 kN.
    // H_Ed = 1.5·100 = 150 (C1), 1.3·100 = 130 (C2).
    const o = run(c.bearingEc7, { ...base, phi_cv_deg: 28 });
    const [c1, c2] = o.combinations;
    expect([c1.sliding_R_d_kN, c1.H_Ed_kN, c1.delta_d_deg]).toEqual([265.9, 150, 28]);
    expect([c2.sliding_R_d_kN, c2.H_Ed_kN]).toEqual([212.7, 130]);
    expect(o.assumptions.join(' ')).toMatch(/φ′cv,d \(cast-in-place base\)/);
  });
  it('smooth precast: δd = ⅔·φ′cv,d → C1 R = 500·tan 18.667° = 168.9 kN', () => {
    // ⅔·28° = 18.667°, tan = 0.33783 → 168.9 kN.
    expect(run(c.bearingEc7, { ...base, phi_cv_deg: 28, base_type: 'precast_smooth' }).combinations[0].sliding_R_d_kN).toBe(168.9);
  });
  it('φ′cv is required with a horizontal load and may not exceed the peak φ′', () => {
    expect(run(c.bearingEc7, base).missing).toEqual(['phi_cv_deg']);
    expect(run(c.bearingEc7, { ...base, phi_cv_deg: 36 }).error).toMatch(/not more than the peak φ′/);
    expect(run(c.bearingEc7, { ...base, phi_cv_deg: 28, base_type: 'steel' }).missing).toEqual(['base_type']);
    // Without H, no φ′cv is needed (bearing only).
    expect(run(c.bearingEc7, { ...base, H_kN: 0 }).error).toBeUndefined();
  });
});

// ─────────────────────────────── 501s now computed ───────────────────────────────
describe('hourly shadow and solstice (NOAA sun position)', () => {
  const NBO = { lat: -1.2921, lng: 36.8219 };
  it('Nairobi, 21 June 2026, 3 m pole: noon altitude 90 − |φ − δ| = 65.26°, shadow 3/tan 65.26° = 1.383 m pointing south', () => {
    // δ ≈ 23.45°: 90 − |−1.29 − 23.45| = 65.26°; tan 65.26° = 2.169 → 3/2.169 = 1.383 m; sun due north → shadow azimuth 180°.
    const o = run(c.shadowHourly, { ...NBO, date: '2026-06-21', utc_offset_hours: 3, pole_height_m: 3 });
    expect(Math.abs(o.solar_noon.altitude_deg - (90 - Math.abs(NBO.lat - o.declination_deg)))).toBeLessThanOrEqual(0.02);
    expect(Math.abs(o.solar_noon.shadow_length_m - 1.383)).toBeLessThanOrEqual(0.01);
    expect(o.solar_noon.shadow_azimuth_deg).toBe(180);
    expect(o.hours).toHaveLength(24);
    expect(o.hours[3].shadow_length_m).toBeNull(); // 03:00, sun below the horizon
    expect(allFinite(o)).toBe(true);
  });
  it('bad inputs are refused by name', () => {
    const b = { ...NBO, date: '2026-06-21', utc_offset_hours: 3, pole_height_m: 3 };
    expect(run(c.shadowHourly, { ...b, date: '2026-02-30' }).missing).toEqual(['date']);
    expect(run(c.shadowHourly, { ...b, utc_offset_hours: 3.1 }).missing).toEqual(['utc_offset_hours']);
    expect(run(c.shadowHourly, { ...b, pole_height_m: 0 }).missing).toEqual(['pole_height_m']);
    expect(run(c.shadowHourly, { ...b, lat: 91 }).error).toMatch(/±90/);
    expect(run(c.shadowHourly, { lat: 1 }).missing).toEqual(['lng']);
  });
  it('solstices: equator day length 12.11-12.12 h; Nairobi December noon shadow 1.220 m pointing north', () => {
    // Day length = 2·acos(cos 90.833°/(cos φ·cos δ) − tan φ·tan δ)/15: φ = 0, δ = 0 → 2·90.833/15 = 12.11 h;
    // δ = 23.44° → acos(−0.014538/0.91747) = 90.908° → 12.12 h.
    const eq = run(c.shadowSolstice, { lat: 0, lng: 0, year: 2026, pole_height_m: 1 });
    expect(eq.events.map((e: O) => e.event)).toEqual(['March equinox', 'June solstice', 'September equinox', 'December solstice']);
    for (const e of eq.events) expect(e.day_length_h).toBeGreaterThanOrEqual(12.1), expect(e.day_length_h).toBeLessThanOrEqual(12.13);
    // Nairobi, December: 90 − |−1.29 − (−23.43)| = 67.86° → 3/tan 67.86° = 3/2.458 = 1.220 m, sun to the south → shadow north (0°).
    const nb = run(c.shadowSolstice, { ...NBO, year: 2026, pole_height_m: 3 });
    const dec = nb.events[3];
    expect(Math.abs(dec.noon_shadow_length_m - 1.22)).toBeLessThanOrEqual(0.01);
    expect(dec.noon_shadow_azimuth_deg).toBe(0);
    expect(run(c.shadowSolstice, { ...NBO, year: 2100, pole_height_m: 3 }).missing).toEqual(['year']);
  });
});

describe('detention storage, modified rational method', () => {
  it('Qi 0.8, Qo 0.3 m³/s, Td = Tc = 30 min: V = 60·(0.8·30 − 0.3·60/2) = 60·(24 − 9) = 900 m³', () => {
    const o = run(c.detentionPond, { allowed_outflow_m3_s: 0.3, tc_min: 30, duration_min: 30, peak_inflow_m3_s: 0.8, depth_m: 1.5 });
    expect([o.storage_m3, o.critical_duration_min, o.plan_area_m2_at_depth]).toEqual([900, 30, 600]);
    expect(o.warning).toMatch(/One storm duration only/);
  });
  it('several storms: the critical one gives the largest storage', () => {
    // 30 min, 0.80: 900 m³; 60 min, 0.55: 60·(33 − 0.3·45) = 60·19.5 = 1,170 m³; 120 min, 0.32: 60·(38.4 − 0.3·75) = 60·15.9 = 954 m³.
    const o = run(c.detentionPond, { allowed_outflow_m3_s: 0.3, tc_min: 30, storms: [{ duration_min: 30, peak_inflow_m3_s: 0.8 }, { duration_min: 60, peak_inflow_m3_s: 0.55 }, { duration_min: 120, peak_inflow_m3_s: 0.32 }] });
    expect(o.storms.map((s: O) => s.storage_m3)).toEqual([900, 1170, 954]);
    expect([o.storage_m3, o.critical_duration_min]).toEqual([1170, 60]);
  });
  it('edge cases: Qo ≥ Qi needs no storage; Td < Tc, negative flows and L/s typed as m³/s are refused', () => {
    expect(run(c.detentionPond, { allowed_outflow_m3_s: 1, tc_min: 30, duration_min: 30, peak_inflow_m3_s: 0.8 }).storage_m3).toBe(0);
    expect(run(c.detentionPond, { allowed_outflow_m3_s: 0.3, tc_min: 30, duration_min: 20, peak_inflow_m3_s: 0.8 }).error).toMatch(/Td ≥ Tc/);
    expect(run(c.detentionPond, { allowed_outflow_m3_s: -1, tc_min: 30, duration_min: 30, peak_inflow_m3_s: 0.8 }).missing).toEqual(['allowed_outflow_m3_s']);
    expect(run(c.detentionPond, { allowed_outflow_m3_s: 0.3, tc_min: 30, duration_min: 30, peak_inflow_m3_s: 800 }).error).toMatch(/1 m³\/s = 1,000 L\/s/);
    expect(run(c.detentionPond, { allowed_outflow_m3_s: 0.3, tc_min: 30 }).missing).toEqual(['duration_min']);
  });
});

describe('2D frame, direct stiffness', () => {
  const EI = { E: 210e9, A: 7.55e-3, I: 8.36e-5 };
  const portal = {
    nodes: [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 0, y: 4 }, { id: 'C', x: 6, y: 4 }, { id: 'D', x: 6, y: 0 }],
    members: [{ id: 'col1', i: 'A', j: 'B', ...EI }, { id: 'beam', i: 'B', j: 'C', ...EI }, { id: 'col2', i: 'C', j: 'D', ...EI }],
    supports: [{ node: 'A', ux: true, uy: true, rz: true }, { node: 'D', ux: true, uy: true, rz: true }],
  };
  const near = (a: number, b: number, rel = 0.01) => expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.abs(b) * rel);

  it('cantilever 3 m, tip load 10 kN: δ = PL³/3EI = 4.5 mm, θ = PL²/2EI = 0.00225, M = PL = 30 kNm', () => {
    // EI = 200e9·1e-4 = 2e7 N·m²: δ = 10,000·27/(3·2e7) = 0.0045 m; θ = 10,000·9/(2·2e7) = 0.00225 rad.
    const o = run(frameAnalyze, { nodes: [{ id: '1', x: 0, y: 0 }, { id: '2', x: 3, y: 0 }], members: [{ id: 'm', i: '1', j: '2', E: 200e9, A: 0.01, I: 1e-4 }], supports: [{ node: '1', ux: true, uy: true, rz: true }], loads: [{ node: '2', Fy: -10000 }] });
    expect(o.displacements[1].uy_mm).toBe(-4.5);
    expect(o.displacements[1].rz_rad).toBe(-0.00225);
    expect(o.reactions[0]).toEqual({ node: '1', Rx_kN: 0, Ry_kN: 10, Mz_kNm: 30 });
    expect(o.members[0].moment_i_kNm).toBe(-30);
  });

  it('fixed-base portal (h 4, L 6, equal EI), 15 kN sway load: base moments 1.2P = 18, top 0.8P = 12 kNm (slope-deflection)', () => {
    // a = EI/4, b = EI/6. Joint: 2a(2θ − 3ψ) + 6bθ = 0 → θ = 0.75ψ. Shear: 4a(3θ − 6ψ)/h = −P → ψ = 1.0667·P/EI.
    // M_base = 2a(θ − 3ψ) = −1.125·EI·ψ = −1.2P = −18 kNm; M_top = 2a(2θ − 3ψ) = −0.8P = −12 kNm; Δ = 4ψ = 4.267·P/EI
    // = 4.267·15,000/(210e9·8.36e-5) = 3.645 mm. (Axial shortening, ignored by hand, moves these by under 1%.)
    const o = run(frameAnalyze, { ...portal, loads: [{ node: 'B', Fx: 15000 }] });
    near(o.reactions[0].Mz_kNm, 18); near(o.reactions[1].Mz_kNm, 18);
    near(o.members[0].moment_j_kNm, 12);
    near(o.displacements[1].ux_mm, 3.645);
    near(o.reactions[0].Rx_kN + o.reactions[1].Rx_kN, -15, 1e-6);
    expect(o.equilibrium_check.ok).toBe(true);
  });

  it('same portal, beam UDL 12 kN/m down: knee 27, base 13.5, midspan 27 kNm, H = 10.125 kN, V = 36 kN', () => {
    // Symmetric, no sway: 4aθ + 2bθ = wL²/12 → θ = wL²/(16EI); M_knee = 4aθ = wL²/16 = 12·36/16 = 27 kNm;
    // M_base = 2aθ = 13.5 kNm; midspan = wL²/8 − 27 = 54 − 27 = 27 kNm; H = (27 + 13.5)/4 = 10.125 kN; V = wL/2 = 36 kN.
    const o = run(frameAnalyze, { ...portal, member_loads: [{ member: 'beam', type: 'UDL', w: -12000 }] });
    const beam = o.members[1];
    near(-beam.moment_i_kNm, 27); near(beam.M_max_sagging_kNm, 27); expect(beam.at_x_m).toBe(3);
    near(Math.abs(o.reactions[0].Mz_kNm), 13.5); near(o.reactions[0].Rx_kN, 10.125);
    expect(o.reactions[0].Ry_kN).toBe(36);
    expect(o.equilibrium_check.ok).toBe(true);
  });

  it('refuses mechanisms, unit mix-ups and broken references by name', () => {
    const r1 = run(frameAnalyze, { ...portal, supports: [{ node: 'A', uy: true }], loads: [{ node: 'B', Fx: 1000 }] });
    expect(r1.error).toMatch(/unstable \(a mechanism\)/);
    expect(run(frameAnalyze, { ...portal, members: [{ ...portal.members[0], E: 210 }, portal.members[1], portal.members[2]] }).error).toMatch(/E is in pascals/);
    expect(run(frameAnalyze, { ...portal, members: [{ ...portal.members[0], j: 'Z' }, portal.members[1], portal.members[2]] }).missing).toEqual(['members']);
    expect(run(frameAnalyze, { ...portal, member_loads: [{ member: 'beam', type: 'point', w: 1 }] }).missing).toEqual(['member_loads']);
    expect(run(frameAnalyze, { ...portal, nodes: [...portal.nodes, { id: 'E', x: 9, y: 9 }] }).error).toMatch(/not connected/);
    expect(run(frameAnalyze, { nodes: portal.nodes }).missing).toEqual(['members']);
  });

  it('the suite default (sway + UDL) equals the superposition of the two hand cases', () => {
    const o = run(frameAnalyze, { ...portal, loads: [{ node: 'B', Fx: 15000 }], member_loads: [{ member: 'beam', type: 'UDL', w: -12000 }] });
    const a = run(frameAnalyze, { ...portal, loads: [{ node: 'B', Fx: 15000 }] }), b = run(frameAnalyze, { ...portal, member_loads: [{ member: 'beam', type: 'UDL', w: -12000 }] });
    near(o.reactions[0].Mz_kNm, a.reactions[0].Mz_kNm + b.reactions[0].Mz_kNm, 1e-3);
    expect(allFinite(o)).toBe(true);
  });
});

describe('QS: earned value and interim valuation', () => {
  it('EVM: BAC 5.0M, PV 2.5M, EV 2.3M, AC 2.4M', () => {
    // CV = −100,000; SV = −200,000; CPI = 2.3/2.4 = 0.958; SPI = 2.3/2.5 = 0.92; EAC = 5.0M/0.95833 = 5,217,391.30;
    // ETC = 2,817,391.30; VAC = −217,391.30; TCPI = (5.0 − 2.3)/(5.0 − 2.4) = 2.7/2.6 = 1.038.
    const o = run(c.earnedValue, { BAC: 5e6, PV: 2.5e6, EV: 2.3e6, AC: 2.4e6 });
    expect([o.CV, o.SV, o.CPI, o.SPI, o.EAC, o.ETC, o.VAC, o.TCPI]).toEqual([-100000, -200000, 0.958, 0.92, 5217391.3, 2817391.3, -217391.3, 1.038]);
    const z = run(c.earnedValue, { BAC: 5e6, PV: 0, EV: 0, AC: 0 });
    expect([z.CPI, z.SPI, z.EAC]).toEqual([null, null, null]);
    expect(allFinite(z)).toBe(true);
    expect(run(c.earnedValue, { BAC: 5e6, PV: 6e6, EV: 1, AC: 1 }).missing).toEqual(['PV']);
  });
  it('valuation: 1,000,000 gross, 5% retention, 400,000 certified, VAT 16% → 638,000 due', () => {
    // Retention 50,000; net 1,000,000 − 50,000 − 400,000 = 550,000; VAT 88,000; due 638,000.
    const o = run(c.interimValuation, { gross_value_to_date: 1e6, previously_certified: 4e5, retention_pct: 0.05, vat_pct: 0.16 });
    expect([o.retention_held, o.amount_due_excl_vat, o.vat, o.amount_due_incl_vat]).toEqual([50000, 550000, 88000, 638000]);
    // Retention limited to 30,000 → 570,000 + 91,200 = 661,200.
    expect(run(c.interimValuation, { gross_value_to_date: 1e6, previously_certified: 4e5, retention_pct: 0.05, vat_pct: 0.16, retention_limit: 30000 }).amount_due_incl_vat).toBe(661200);
    expect(run(c.interimValuation, { gross_value_to_date: 1e6, previously_certified: 4e5, retention_pct: 5, vat_pct: 0.16 }).missing).toEqual(['retention_pct']);
    expect(run(c.interimValuation, { gross_value_to_date: 1e6, previously_certified: 4e5, retention_pct: 0.05 }).missing).toEqual(['vat_pct']);
  });
});

describe('routes answer 200 with results (were 501)', () => {
  it.each([
    ['/api/rc/column/axial', { ...COL, NEd_kN: 2900 }],
    ['/api/arch/shadow/hourly', { lat: -1.29, lng: 36.82, date: '2026-06-21', utc_offset_hours: 3, pole_height_m: 3 }],
    ['/api/arch/shadow/solstice', { lat: -1.29, lng: 36.82, year: 2026, pole_height_m: 3 }],
    ['/api/hydro/pond', { allowed_outflow_m3_s: 0.3, tc_min: 30, duration_min: 30, peak_inflow_m3_s: 0.8 }],
    ['/api/eng/frame/analyze', { nodes: [{ id: '1', x: 0, y: 0 }, { id: '2', x: 3, y: 0 }], members: [{ id: 'm', i: '1', j: '2', E: 200e9, A: 0.01, I: 1e-4 }], supports: [{ node: '1', ux: true, uy: true, rz: true }], loads: [{ node: '2', Fy: -10000 }] }],
    ['/api/qs/evm', { BAC: 5e6, PV: 2.5e6, EV: 2.3e6, AC: 2.4e6 }],
    ['/api/qs/valuation/interim', { gross_value_to_date: 1e6, previously_certified: 4e5, retention_pct: 0.05, vat_pct: 0.16 }],
  ])('%s', async (path, body) => {
    const r = await post(path, body as O);
    expect(r.status).toBe(200);
    expect(r.json.data.disclaimer).toMatch(/Desk check/);
    expect(allFinite(r.json.data)).toBe(true);
    expect(/const PRO_LIVE_EPS = new Set\(\[([\s\S]*?)\]\);/.exec(HTML)![1]).toContain(`'${path}'`);
  });
  it('the remaining QS tiles and the site hazard lookup stay honestly not available (501)', async () => {
    expect((await post('/api/qs/rate-buildup', {})).status).toBe(501);
    expect((await post('/api/site/enrich', { lat: -1.29, lng: 36.82 })).status).toBe(501);
  });
});

describe('guide describes what works, nothing more', () => {
  const g = read('components/tools/guides/BuildingSuiteGuide.tsx');
  it('no longer says the column, frame, pond or hourly shadow are unavailable; does not cite the NCA for codes', () => {
    expect(g).not.toMatch(/column check is (being completed|not offered)/);
    expect(g).not.toMatch(/frame analysis, detention ponds, the hourly shadow study/);
    expect(g).not.toMatch(/\bNCA\b|National Construction Authority/);
    expect(g).toMatch(/nominal curvature method \(§5\.8\.8\)/);
    expect(g).toMatch(/flanking through the junctions is not included/);
  });
});
