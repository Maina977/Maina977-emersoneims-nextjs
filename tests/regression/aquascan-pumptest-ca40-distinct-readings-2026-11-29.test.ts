/**
 * CA-40 (register 2026-11-26; fixed 2026-11-29): analyzePumpTest counted ROWS, so six copies
 * of one reading passed MIN_PUMP_READINGS_FOR_PARAMETERS and produced T and a yield. Not
 * reachable from the page (the review confirmed it), fixed at the root: the guard counts
 * distinct time points and requires the drawdown to change between them.
 * SYNTHETIC inputs only.
 */
import { describe, it, expect } from 'vitest';
import {
  analyzePumpTest, InsufficientPumpTestData, MIN_PUMP_READINGS_FOR_PARAMETERS, pumpReadingEvidence,
} from '@/external/borehole-ai-engine/src/pumpTestAnalyzer';
import { validateTimeSeries } from '@/external/borehole-ai-engine/src/pumpTestTimeSeries';

const base = { pumpingRate_m3hr: 5, staticWaterLevel_m: 20 };

describe('CA-40: the guard counts distinct time points, not rows', () => {
  it('six copies of one reading: refused (1 distinct time point), no T, no yield', () => {
    const readings = Array.from({ length: 6 }, () => ({ time_min: 60, drawdown_m: 4 }));
    expect(pumpReadingEvidence(readings)).toEqual({ distinctTimes: 1, drawdownChanges: false });
    let err: unknown;
    try { analyzePumpTest({ ...base, readings }); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(InsufficientPumpTestData);
    expect((err as InsufficientPumpTestData).pumpingReadings).toBe(1);
    expect((err as Error).message).toMatch(/1 distinct pumping time point/);
    expect((err as Error).message).toMatch(/Readings repeated at the same time count once/);
  });

  it('twelve rows over five distinct times (duplicated, different drawdowns): still refused', () => {
    const readings = [10, 20, 30, 40, 50].flatMap((t, i) => [{ time_min: t, drawdown_m: 1 + i * 0.3 }, { time_min: t, drawdown_m: 1.05 + i * 0.3 }]);
    readings.push({ time_min: 50, drawdown_m: 2.3 }, { time_min: 10, drawdown_m: 1.02 });
    expect(readings.length).toBe(12);
    expect(pumpReadingEvidence(readings).distinctTimes).toBe(5);
    expect(() => analyzePumpTest({ ...base, readings })).toThrow(InsufficientPumpTestData);
  });

  it('six distinct times with one drawdown value: refused (no time-drawdown curve)', () => {
    const readings = [1, 5, 10, 30, 60, 120].map((t) => ({ time_min: t, drawdown_m: 3 }));
    expect(() => analyzePumpTest({ ...base, readings })).toThrow(/drawdown is the same at every reading/);
  });

  it(`exactly ${MIN_PUMP_READINGS_FOR_PARAMETERS} distinct times with a changing drawdown: analysed`, () => {
    const readings = [1, 5, 10, 30, 60, 120].map((t) => ({ time_min: t, drawdown_m: 1 + 0.5 * Math.log10(t) }));
    const r = analyzePumpTest({ ...base, readings });
    expect(Number.isFinite(r.transmissivity_m2day)).toBe(true);
  });

  it('recovery rows and non-positive times are not counted as pumping time points', () => {
    const readings = [
      ...[1, 5, 10, 30, 60].map((t) => ({ time_min: t, drawdown_m: 1 + 0.5 * Math.log10(t) })),
      { time_min: 0, drawdown_m: 0 },
      { time_min: 5, drawdown_m: 0.5, recovery: true },
    ];
    expect(pumpReadingEvidence(readings).distinctTimes).toBe(5);
    expect(() => analyzePumpTest({ ...base, readings })).toThrow(InsufficientPumpTestData);
  });

  it('time-series entry: a constant drawdown at every reading is refused with a reason', () => {
    const v = validateTimeSeries({
      rate_m3h: 5, rateChanges: [], pumpingStopped_min: null, recovery: [],
      readings: [1, 5, 10, 30, 60, 120].map((t) => ({ t_min: t, s_m: 2 })),
      observationDistance_m: null, pumpIntakeDepth_m: null, staticWaterLevel_m: 10,
    });
    expect(v.ok).toBe(false);
    expect(v.errors.join(' ')).toMatch(/drawdown does not change with time/);
  });
});
