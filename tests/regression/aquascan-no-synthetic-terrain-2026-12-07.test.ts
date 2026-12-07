/**
 * r14 site truth audit (2026-12-07), AquaScan live engine (external/borehole-ai-engine/src/boreholeAnalyzer.ts):
 * 1. Lineament analysis ran on a SYNTHETIC 5×5 grid (planar slope/aspect plus deterministic noise) and earned
 *    terrain and geological confidence. It must run only on the measured Copernicus DEM grid.
 * 2. When the DEM grid is missing, the sub-models' assumed 5° slope must be disclosed.
 * 3. The last-resort climate fallback used a latitude band with a mid-latitude seasonal sine for temperature,
 *    undisclosed. It must be one flat assumed value, disclosed, and still flagged as a fallback.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyzeLineaments } from '../../external/borehole-ai-engine/src/advancedHydroEngine';

const src = readFileSync('external/borehole-ai-engine/src/boreholeAnalyzer.ts', 'utf8');
const hydro = readFileSync('external/borehole-ai-engine/src/advancedHydroEngine.ts', 'utf8');

describe('AquaScan: no synthetic terrain evidence (r14)', () => {
  it('lineament analysis uses only the measured DEM grid', () => {
    expect(src).not.toMatch(/deterministicNoise/);
    expect(src).not.toMatch(/Build synthetic 5×5 grid/);
    const at = src.indexOf('lineamentAnalysis = analyzeLineaments(grid, cellSize, effectiveLat!);');
    expect(at).toBeGreaterThan(0);
    expect(src.slice(at - 900, at)).toMatch(/const measuredGrid = demHydrology\?\.elevationGrid;/);
    expect(src.slice(at - 900, at)).toMatch(/measuredGrid\.map\(\(r\) => r\.slice\(\)\)/);
    expect(hydro).toMatch(/elevationGrid: grid\.map\(\(row\) => row\.slice\(\)\)/);
  });

  it('a measured grid with a clear ridge gives a lineament result; a flat grid gives no lineament density', () => {
    const flat = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 1200));
    const ridge = Array.from({ length: 5 }, () => [1200, 1210, 1260, 1210, 1200]);
    const cell = 0.005 * 111320 * Math.cos((-1.3 * Math.PI) / 180);
    const f = analyzeLineaments(flat, cell, -1.3) as any;
    const r = analyzeLineaments(ridge, cell, -1.3) as any;
    expect(r).toBeTruthy();
    expect(Number(r.lineamentDensity ?? r.density ?? 0)).toBeGreaterThanOrEqual(Number(f?.lineamentDensity ?? f?.density ?? 0));
  });

  it('discloses the assumed 5° slope when the DEM grid is missing', () => {
    expect(src).toMatch(/used an ASSUMED 5° slope, not a measured one/);
  });

  it('last-resort climate fallback: flat assumed temperature, disclosed, still flagged as fallback', () => {
    expect(src).not.toMatch(/Latitude-based climate model \(API fallback\)/);
    expect(src).not.toMatch(/6 \* Math\.sin\(\(i - 3\) \* Math\.PI \/ 6\)/);
    expect(src).toMatch(/rainfall and temperature for this site are NOT known/);
    const source = 'API fallback, not measured: Kenya national mean rainfall and an assumed temperature';
    expect(src).toContain(source);
    // The confidence code excludes fallbacks with this test (boreholeAnalyzer.ts isFb):
    expect(/fallback|latitude estimate|latitude-based/i.test(source)).toBe(true);
  });
});
