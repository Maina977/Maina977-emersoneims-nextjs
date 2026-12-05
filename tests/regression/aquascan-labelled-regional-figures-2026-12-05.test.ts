/**
 * Release check rc-0d2a908f (2026-12-05), approved policy: a figure in screening output is allowed
 * only as a labelled regional statistic of real sourced records ("Regional estimate" plus n or
 * source in the same row or sentence); modelled values show a class only; no drilling depth
 * without a reported target, in any export. Synthetic records only.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { computeRegionalGuidance } from '@/external/borehole-ai-engine/src/regionalGuidance';
import { customerGuidance, evidenceRegister } from '@/external/borehole-ai-engine/src/evidenceRegister';
import { finalVerdict } from '@/external/borehole-ai-engine/src/verdict';
import { redactDrillingFigures } from '@/external/borehole-ai-engine/src/reportGenerator';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

const engine = (f: string) => fs.readFileSync(path.join(process.cwd(), 'external', 'borehole-ai-engine', 'src', f), 'utf8');
const SITE = { lat: -0.4532, lon: 39.6461 }; // Garissa area (synthetic records)
const near = (i: number) => ({ lat: SITE.lat + 0.004 * (i % 6), lon: SITE.lon + 0.005 * Math.floor(i / 6) });
/** Every figure in a sentence must be labelled: "Regional estimate" + n or source, or "Indicative" + n. */
const unlabelled = (s: string) => s.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((x) => /\d\s?m(³|3)\/h|\b\d{2,3}\s?m\b|\d[\d,]*\s?mg\/L/.test(x)
  && !((/Regional estimate/.test(x) && /\b\d+\s+(nearby\s+)?(records?|boreholes?)\b|source/i.test(x)) || (/Indicative/.test(x) && /\b\d+\s+(nearby\s+)?(records?|boreholes?)\b/.test(x))));

describe('customer guidance ("What we found"): every regional figure is labelled with n and source', () => {
  const wra = Array.from({ length: 14 }, (_, i) => ({ ...near(i), source: 'TEST completion records', depth_m: 150 + 8 * i, yield_m3h: 5 + i, outcome: 'Success' }));
  const g = computeRegionalGuidance(SITE.lat, SITE.lon, { wra, gov: { wells: [] }, measured: { records: [], sources: [] } });
  const found = customerGuidance({ site: { latitude: SITE.lat, longitude: SITE.lon }, regionalGuidance: g } as unknown as AnalysisResult).found;
  it('drilling depth and yield sentences carry "Regional estimate", n and the source', () => {
    const d = found.find((x) => x.startsWith('Drilling depth'))!;
    expect(d).toMatch(/^Drilling depth \(drilled depth of completed boreholes\): Regional estimate from 14 records of other boreholes within 10 km \(source: TEST completion records \(14\)\): they mostly fall between \d+-\d+ m\. This is the area, not your plot\.$/);
    expect(found.find((x) => x.startsWith('Yield'))).toMatch(/Regional estimate from 14 records .* \(source: TEST completion records/);
    for (const x of found) expect(unlabelled(x)).toEqual([]);
  });
});

describe('salinity from measured boreholes nearby: labelled everywhere; Indicative below the regional minimum', () => {
  const wq = (n: number, tds: { n: number; fromEc: number } | undefined) => ({ site: { latitude: SITE.lat, longitude: SITE.lon }, probability: 0.3, risk: { overallRisk: 0.7 }, waterQuality: { tds: 8495, measuredNearby: { radius_km: 25, ec: { n, median: 13069 }, tdsMedian_mgL: 8495, ...(tds ? { tds } : {}), sources: ['TEST measured dataset'] } } }) as unknown as AnalysisResult;
  it('3 boreholes (all EC-converted): Indicative with n, radius, source and the conversion, in verdict and register', () => {
    const r = wq(3, { n: 3, fromEc: 3 });
    const v = finalVerdict(r);
    expect(v.next).toMatch(/measured salinity nearby is high \(TDS 8,495 mg\/L, Indicative: measured at 3 boreholes within 25 km \(TDS from EC × 0\.65 for 3 of 3\) \(sources: TEST measured dataset; sample dates not given per borehole\), median; too few records for a regional estimate/);
    const row = evidenceRegister(r).find((f) => f.topic === 'Salinity (TDS)')!;
    expect(row.status).toBe('Indicative');
    expect(row.finding).toMatch(/^8,495 mg\/L \(Indicative: measured at 3 boreholes within 25 km/);
    expect(JSON.stringify(row)).not.toMatch(/Regional estimate:/);
  });
  it('12 measured TDS values: Regional estimate, and n is the TDS count, not the EC count', () => {
    const r = wq(20, { n: 12, fromEc: 0 });
    const row = evidenceRegister(r).find((f) => f.topic === 'Salinity (TDS)')!;
    expect(row.status).toBe('Regional estimate');
    expect(row.finding).toMatch(/^8,495 mg\/L \(Regional estimate: median of 12 boreholes within 25 km \(sources:/);
    expect(row.finding).not.toMatch(/EC × 0\.65/);
  });
  it('measuredGroundwaterNear records the TDS count and how many were converted from EC', () => {
    const src = engine('openGroundwaterData.ts');
    expect(src).toMatch(/tds: tdsAll\.length \? \{ n: tdsAll\.length, fromEc: tds\.length >= 3 \? 0 : tdsAll\.length \} : null/);
  });
});

describe('full JSON without a target: no modelled drilling depth anywhere, text included', () => {
  it('prediction table, verification messages and summaries are withheld; regional records and the register are kept', () => {
    const data = {
      predictionTable: [{ metric: 'Final drilling depth', predicted: '63m', actual: '---' }, { metric: 'Main aquifer depth (modelled)', predicted: '44m', actual: '---' }],
      verificationReport: { checks: [{ message: 'Recommended depth 63m consistent with regional avg 120m' }, { message: 'Recommended depth 63m is below water table 10.0m' }] },
      advancedGeophysics: { technicalSummary: 'desktop prediction: 63m depth, 2 m³/hr yield' },
      recommendedDepth: 63,
      regionalGuidance: { drillingDepth: { p25: 150, p75: 251 } },
      evidenceRegister: [{ topic: 'Drilling depth (A. Regional guidance)', finding: '150-251 m (median 200 m; 14 records within 50 km)' }],
    };
    const out: any = redactDrillingFigures(data);
    const s = JSON.stringify(out);
    expect(out.predictionTable[0].predicted).toMatch(/withheld/);
    expect(out.verificationReport.checks[0].message).toBe('Recommended depth [withheld: drilling-depth target not yet supplied] consistent with regional avg 120m');
    expect(out.advancedGeophysics.technicalSummary).toMatch(/^desktop prediction: \[withheld: drilling-depth target not yet supplied\] depth/);
    expect(out.recommendedDepth).toBeNull();
    expect(s).not.toMatch(/63\s?m/);
    expect(out.regionalGuidance.drillingDepth.p75).toBe(251);
    expect(out.evidenceRegister[0].finding).toMatch(/150-251 m/);
  });
  it('the nearby-records summary is a labelled regional statistic, not a drilling depth', () => {
    const src = engine('advancedHydroEngine.ts');
    expect(src).not.toMatch(/Typical drilling depth:/);
    // Review of 8f5b2f75, S2: the label follows the regional minimum (Indicative below 10) and the source is named.
    expect(src).toMatch(/\$\{nearbyLbl\(validDepths\.length\)\} within \$\{searchRadius\} km \(source: \$\{nearbySources\}\): drilled depths of other boreholes/);
  });
});
