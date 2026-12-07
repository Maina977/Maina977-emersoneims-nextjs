/**
 * r12 gate 2026-12-07 (rc-6f443312 pass 2, AquaScan repeat, Garissa): the 25-point Copernicus DEM grid behind
 * terrain drainage did not answer in one run. demHydrology stayed undefined with no notice, so the terrain and
 * geological confidence fell 30 and 10 points (hasDEM 25 + hasLineaments 5; hasLineaments 10) between two runs
 * of the same coordinates, and the screen did not say why. Fix: one retry (as for the site elevation), then a
 * "did not answer" notice like every other source.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = readFileSync('external/borehole-ai-engine/src/boreholeAnalyzer.ts', 'utf8');

describe('AquaScan terrain-drainage grid: retried once, then disclosed', () => {
  it('retries the DEM grid once after Step 2, after the single-point elevation retry', () => {
    const retryAt = src.indexOf('demHydrology = (await computeDEMHydrology(effectiveLat, effectiveLon).catch(() => null)) ?? undefined;');
    const elevRetryAt = src.indexOf('const again = await fetchElevation(effectiveLat, effectiveLon)');
    expect(retryAt).toBeGreaterThan(0);
    expect(elevRetryAt).toBeGreaterThan(0);
    expect(retryAt).toBeGreaterThan(elevRetryAt);
    expect(src.slice(retryAt - 400, retryAt)).toMatch(/if \(!demHydrology && effectiveLat != null && effectiveLon != null\)/);
  });

  it('says so when the grid still did not answer, before the confidence is computed', () => {
    const noticeAt = src.indexOf("Terrain drainage (slope, flow and wetness from a 5×5 Copernicus DEM elevation grid): not available (the elevation service did not answer), so terrain and geological confidence are lower for this run");
    expect(noticeAt).toBeGreaterThan(0);
    expect(src.slice(noticeAt - 200, noticeAt)).toMatch(/if \(!demHydrology\) \{\s*fallbacksUsed\.push\(/);
    // The notice must carry "did not answer": the page lists it with the other outages and the repeat check
    // treats a disclosed outage as the tool being honest, not a repeatability fault.
    expect(src.slice(noticeAt, noticeAt + 200)).toMatch(/did not answer/);
    expect(noticeAt).toBeLessThan(src.indexOf('const hasDEM = !!demHydrology;'));
    // It does not claim the step was left out: some sub-models use a default slope when the grid is missing.
    expect(src.slice(noticeAt, noticeAt + 250)).not.toMatch(/left out/);
  });
});
