/**
 * Independent review of 09d2f3a0 (2026-12-06): citations and code-basis wording.
 * 1. Detention: cite Iowa SUDAS Design Manual §2G-1 Eq. 2G-1.02 (Sd = qpi·td − Qa(td + Tc)/2, seconds;
 *    the tool's 60·[Qi·Td − Qo(Td + Tc)/2] with minutes is the same) and its ≤ 5 acre (about 2 ha) limit.
 * 2. Kenya basis: KS EN Eurocodes under the National Building Code 2024 (LN 47 of 2024); αcc 0.85 and
 *    DA1 are UK National Annex choices, not a confirmed Kenyan value.
 * 3. EC7 §6.5.3(10) is a "may" provision; the National Annex may differ.
 * 4. A column PASS names what is outside the check.
 * 5. The frame equilibrium check includes the moment sum.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as c from '@/lib/wizard-api/buildingCalcs';
import { frameAnalyze } from '@/lib/wizard-api/frame2d';

type O = Record<string, any>;
const ROOT = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const SRC = read('lib/wizard-api/buildingCalcs.ts');
const HTML = read('public/eims-building-suite-v20261105.html');
const GUIDE = read('components/tools/guides/BuildingSuiteGuide.tsx');

describe('citations and code basis', () => {
  it('detention cites Iowa SUDAS §2G-1 Eq. 2G-1.02 and its applicability limit, everywhere it is described', () => {
    for (const s of [SRC, HTML, GUIDE]) expect(s).toMatch(/Iowa SUDAS Design Manual §2G-1, Eq\. 2G-1\.02/);
    expect(SRC).not.toMatch(/catchments up to about 80 ha\): Qi/);
    expect(SRC).toMatch(/5 acres \(about 2 ha\) or less/);
  });

  it('no "UK/Kenya practice": UK National Annex values, with "check the Kenya National Annex"', () => {
    for (const s of [SRC, HTML, GUIDE]) expect(s).not.toMatch(/UK\/Kenya practice/);
    expect((SRC.match(/check the Kenya National Annex/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('guide FAQ states the Kenyan design basis', () => {
    expect(GUIDE).toMatch(/KS EN Eurocodes under the National Building Code 2024 \(Legal Notice 47 of 2024\)/);
    expect(GUIDE).not.toMatch(/does not quote a Kenyan building code/);
  });

  it('EC7 sliding states the "may" provision and the National Annex', () => {
    expect(SRC).toMatch(/§6\.5\.3\(10\), a "may" provision: the National Annex may differ/);
    expect(HTML).toMatch(/Sliding: EN 1997-1 §6\.5\.3\(10\) \("may" provision; the National Annex may differ\)/);
  });

  it('BS 8110 is labelled superseded where it is offered', () => {
    expect(HTML).not.toMatch(/'BS 8110'/);
    expect(HTML).toMatch(/BS 8110 \(superseded for new Kenyan work\)/);
  });
});

describe('column PASS names its scope', () => {
  it('the verdict lists what is outside the check', () => {
    // The slender biaxial PASS case of building-suite-audit-fixes-2026-12-06 (M_Ed 68.6 ≤ M_Rd 93.7 kNm).
    const o = c.runCalc(c.rcColumn, { b_mm: 300, h_mm: 300, As_mm2: 1257, d2_mm: 45, fck_MPa: 30, fyk_MPa: 500, NEd_kN: 1000, l0_m: 4, M01_kNm: 20, M02_kNm: 40, phi_ef: 1 }) as O;
    expect(o.overall).toMatch(/^PASS: all 5 checks pass — outside this check: bar diameter, spacing and links \(§9\.5\.2, §9\.5\.3\); unbraced \(sway\) columns/);
  });
});

describe('frame equilibrium includes moments', () => {
  const EI = { E: 210e9, A: 7.55e-3, I: 8.36e-5 };
  it('the residual formula uses ΣM', () => {
    expect(read('lib/wizard-api/frame2d.ts')).toMatch(/Math\.abs\(sm\) \/ \(scale \* Lmax\)/);
  });
  it('fixed-base portal (h 4, L 6) with a 15 kN sway load and a 12 kN/m beam UDL: forces and moments balance', () => {
    const o = c.runCalc(frameAnalyze as any, {
      nodes: [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 0, y: 4 }, { id: 'C', x: 6, y: 4 }, { id: 'D', x: 6, y: 0 }],
      members: [{ id: 'col1', i: 'A', j: 'B', ...EI }, { id: 'beam', i: 'B', j: 'C', ...EI }, { id: 'col2', i: 'C', j: 'D', ...EI }],
      supports: [{ node: 'A', ux: true, uy: true, rz: true }, { node: 'D', ux: true, uy: true, rz: true }],
      loads: [{ node: 'B', Fx: 15000 }],
      member_loads: [{ member: 'beam', type: 'UDL', w: -12000 }],
    }) as O;
    // Hand check of ΣM about A from the reported reactions: applied 15·4 (sway) and 72 kN at x = 3 (UDL)
    // must be balanced by the reactions; the engine's own residual covers all three sums.
    const [RA, RD] = o.reactions;
    const sumM = RA.Mz_kNm + RD.Mz_kNm + 6 * RD.Ry_kN - 15 * 4 - 72 * 3;
    expect(Math.abs(sumM)).toBeLessThan(0.01);
    expect(o.equilibrium_check.ok).toBe(true);
    expect(o.equilibrium_check.residual_fraction).toBeLessThan(1e-6);
  });
});
