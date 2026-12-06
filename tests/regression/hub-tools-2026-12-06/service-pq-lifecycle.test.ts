/**
 * Hub audit 2026-12-06: C6 (Diagnostics), M2 (Maintenance), M4 (Lifecycle), M5 (Power Quality).
 * Expected values are worked by hand in the comments.
 */
import { describe, it, expect } from 'vitest';
import { serviceDue, serviceDueText, isoDaysBefore, parseIsoDate, todayIso } from '@/lib/hub/serviceDue';
import { evaluatePq, ieee519TddLimitPct, parseReadings, shareWithinBand, IEEE519_VOLTAGE } from '@/lib/hub/powerQuality';
import { lifecycle, replacementYears, type LifecycleInputs } from '@/lib/hub/lifecycle';

const TODAY = '2026-12-06';

describe('serviceDue: due date / hours from the user’s own entries', () => {
  it('calendar interval: overdue, ok and due soon', () => {
    // 2026-11-01 + 30 d = 2026-12-01; today 2026-12-06 → 5 days overdue.
    const a = serviceDue({ lastServiceIso: '2026-11-01', intervalDays: 30 }, TODAY);
    expect(a).toMatchObject({ status: 'overdue', dueIso: '2026-12-01', daysLeft: -5, basis: 'date' });
    expect(serviceDueText(a)).toBe('5 days overdue (was due 2026-12-01)');
    // 2026-12-01 + 30 d = 2026-12-31 → 25 days left (> 14) → ok.
    expect(serviceDue({ lastServiceIso: '2026-12-01', intervalDays: 30 }, TODAY)).toMatchObject({ status: 'ok', dueIso: '2026-12-31', daysLeft: 25 });
    // 2026-12-01 + 14 d = 2026-12-15 → 9 days (≤ 14) → due soon.
    expect(serviceDue({ lastServiceIso: '2026-12-01', intervalDays: 14 }, TODAY)).toMatchObject({ status: 'due-soon', daysLeft: 9 });
  });
  it('hours interval: whichever comes first', () => {
    // 1,000 h + 250 h interval; now 1,200 h → 50 h left (> 10 % of 250 = 25) → ok.
    expect(serviceDue({ intervalHours: 250, hoursAtService: 1000, hoursNow: 1200 }, TODAY)).toMatchObject({ status: 'ok', hoursLeft: 50, basis: 'hours' });
    // now 1,230 h → 20 h left (≤ 25) → due soon.
    expect(serviceDue({ intervalHours: 250, hoursAtService: 1000, hoursNow: 1230 }, TODAY).status).toBe('due-soon');
    // now 1,260 h → −10 h → overdue even though the calendar says 25 days left.
    const both = serviceDue({ lastServiceIso: '2026-12-01', intervalDays: 30, intervalHours: 250, hoursAtService: 1000, hoursNow: 1260 }, TODAY);
    expect(both).toMatchObject({ status: 'overdue', daysLeft: 25, hoursLeft: -10, basis: 'date-and-hours' });
    expect(serviceDueText(both)).toBe('due in 25 days (2026-12-31) · 10 h overdue');
  });
  it('bad or missing input never gives a false status', () => {
    const bad = serviceDue({ lastServiceIso: '2026-02-30', intervalDays: 30 }, TODAY);
    expect(bad.status).toBe('incomplete');
    expect(bad.problems.join(' ')).toMatch(/not a valid date/);
    expect(serviceDue({ lastServiceIso: '2027-01-01', intervalDays: 30 }, TODAY).problems.join(' ')).toMatch(/future/);
    expect(serviceDue({ lastServiceIso: '2026-11-01', intervalDays: 0 }, TODAY).problems.join(' ')).toMatch(/more than 0/);
    expect(serviceDue({ lastServiceIso: '2026-11-01', intervalDays: -5 }, TODAY).status).toBe('incomplete');
    expect(serviceDue({ lastServiceIso: '2026-11-01', intervalDays: NaN }, TODAY).status).toBe('incomplete');
    expect(serviceDue({ intervalHours: 250, hoursAtService: 1000, hoursNow: 900 }, TODAY).problems.join(' ')).toMatch(/less than at the last service/);
    expect(serviceDue({}, TODAY)).toMatchObject({ status: 'incomplete', daysLeft: null, hoursLeft: null, basis: 'none' });
    expect(serviceDueText(serviceDue({}, TODAY))).toMatch(/^Enter/);
  });
  it('date helpers', () => {
    // 6 Dec − 40 d: − 6 → 30 Nov, − 30 → 31 Oct, − 4 → 27 Oct.
    expect(isoDaysBefore(TODAY, 40)).toBe('2026-10-27');
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(todayIso(new Date(2026, 11, 6, 23, 59))).toBe('2026-12-06');
  });
});

describe('Power-quality spot check (EN 50160, IEEE 519-2022)', () => {
  const find = (id: string, r: ReturnType<typeof evaluatePq>) => r.find((c) => c.id === id)!;
  it('voltage band ±10 %', () => {
    // 218 V on 230 V: (218 − 230)/230 = −5.22 % → within.
    expect(find('voltage', evaluatePq({ nominalV: 230, measuredV: 218 })).verdict).toBe('within');
    // 253 V = +10.0 % exactly → within; 254 V = +10.43 % → outside.
    expect(find('voltage', evaluatePq({ nominalV: 230, measuredV: 253 })).verdict).toBe('within');
    expect(find('voltage', evaluatePq({ nominalV: 230, measuredV: 254 })).verdict).toBe('outside');
  });
  it('frequency bands', () => {
    expect(find('frequency', evaluatePq({ freqHz: 49.7 })).verdict).toBe('within');
    expect(find('frequency', evaluatePq({ freqHz: 49.4 })).note).toMatch(/inside the 47–52 Hz band/);
    expect(find('frequency', evaluatePq({ freqHz: 46.9 })).note).toMatch(/never happen/);
  });
  it('voltage THD: 8 % at ≤ 1 kV (not 5 %), 5 % at 1–69 kV', () => {
    expect(IEEE519_VOLTAGE.lv).toEqual({ individualPct: 5, thdPct: 8 });
    expect(find('thd-v', evaluatePq({ thdVPct: 6.4 })).verdict).toBe('within');
    expect(find('thd-v', evaluatePq({ thdVPct: 6.4, busClass: 'mv' })).verdict).toBe('outside');
    expect(find('ind-v', evaluatePq({ maxIndividualVPct: 5.5 })).verdict).toBe('outside');
  });
  it('TDD only with Isc, IL and the measured current', () => {
    // Isc/IL = 3,000/100 = 30 → limit 8 %. TDD = 14.5 × 50/100 = 7.25 % → within.
    const ok = find('tdd', evaluatePq({ thdIPct: 14.5, measuredCurrentA: 50, maxDemandCurrentA: 100, iscA: 3000 }));
    expect(ok.verdict).toBe('within');
    expect(ok.value).toContain('7.25 %');
    // At 100 A the TDD is 14.5 % > 8 % → outside.
    expect(find('tdd', evaluatePq({ thdIPct: 14.5, measuredCurrentA: 100, maxDemandCurrentA: 100, iscA: 3000 })).verdict).toBe('outside');
    expect(find('tdd', evaluatePq({ thdIPct: 14.5 })).verdict).toBe('not-evaluated');
    expect([19.99, 20, 49.9, 50, 100, 999, 1000].map(ieee519TddLimitPct)).toEqual([5, 8, 8, 12, 15, 15, 20]);
    expect(ieee519TddLimitPct(0)).toBeNull();
    expect(ieee519TddLimitPct(NaN)).toBeNull();
  });
  it('flicker: the user’s metered Pst and Plt are evaluated (1.2 no longer passes silently)', () => {
    expect(find('pst', evaluatePq({ pst: 1.2 })).verdict).toBe('outside');
    expect(find('plt', evaluatePq({ plt: 0.8 })).verdict).toBe('within');
    expect(find('events', evaluatePq({ sagsCount: 7 })).verdict).toBe('not-evaluated');
  });
  it('blank and nonsense input: nothing evaluated, no NaN on screen', () => {
    const r = evaluatePq({ nominalV: NaN, measuredV: Infinity, freqHz: -1, thdVPct: null });
    expect(r.every((c) => c.verdict === 'not-evaluated')).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/NaN|Infinity/);
  });
  it('pasted readings', () => {
    expect(parseReadings('230\n231, x\n\n229')).toEqual({ values: [230, 231, 229], rejected: 1 });
    // band 207–253 V: 230 and 207 in, 260 and 200 out → 50 %.
    expect(shareWithinBand([230, 260, 200, 207], 230)).toBe(0.5);
    expect(shareWithinBand([], 230)).toBeNull();
  });
});

describe('Lifecycle: replacements, degradation, clamped share, no default tariff', () => {
  const base: LifecycleInputs = {
    years: 2, discountPct: 0, dailyKwh: 10, tariffKesPerKwh: 20, tariffEscPct: 0,
    fuelKesPerL: null, fuelEscPct: 0, dieselKwhPerL: null, dieselKw: 0, dieselHoursPerDay: 0, capexDiesel: 0, omDieselPctOfCapex: 0,
    capexHybrid: 100_000, omHybridPctOfCapex: 0, solarSharePct: 50, pvDegradationPctPerYr: 0,
    batteryReplacementKes: 5_000, batteryLifeYears: 1, inverterReplacementKes: 0, inverterLifeYears: null,
  };
  it('replacement years fall strictly inside the horizon', () => {
    expect(replacementYears(10, 25)).toEqual([10, 20]);
    expect(replacementYears(8, 25)).toEqual([8, 16, 24]);
    expect(replacementYears(25, 25)).toEqual([]);
    expect(replacementYears(12.5, 25)).toEqual([12.5]);
    expect(replacementYears(0, 25)).toEqual([]);
    expect(replacementYears(-3, 25)).toEqual([]);
    expect(replacementYears(null, 25)).toEqual([]);
  });
  it('worked example: grid vs hybrid with a battery replacement', () => {
    // 10 kWh/day × 365 = 3,650 kWh × KES 20 = 73,000/yr → grid [0, 73,000, 73,000], NPV at 0 % = 146,000.
    // Hybrid: half from solar → 1,825 kWh × 20 = 36,500/yr; battery (life 1 y) replaced in year 1 (+5,000).
    // Hybrid cash [100,000, 41,500, 36,500] → NPV 178,000. Savings [−100,000, 31,500, 36,500] → never pays back.
    const r = lifecycle(base);
    expect(r.ok).toBe(true);
    expect(r.grid.cash).toEqual([0, 73_000, 73_000]);
    expect(r.grid.npvKes).toBeCloseTo(146_000, 6);
    expect(r.hybrid.cash).toEqual([100_000, 41_500, 36_500]);
    expect(r.hybrid.npvKes).toBeCloseTo(178_000, 6);
    expect(r.batteryReplacementYears).toEqual([1]);
    expect(r.hybridSavingFlows).toEqual([-100_000, 31_500, 36_500]);
    expect(r.hybridPaybackYears).toBeNull();
  });
  it('payback, degradation, clamping and escalation', () => {
    // Capex 50,000, saving 36,500/yr: after year 1 −13,500; payback 1 + 13,500/36,500 = 1.37 y.
    expect(lifecycle({ ...base, years: 5, capexHybrid: 50_000, batteryLifeYears: null }).hybridPaybackYears).toBeCloseTo(1.37, 2);
    // 100 % share, 10 %/yr degradation: year 3 solar = 3,650 × 0.9² = 2,956.5 kWh; grid 693.5 × 20 = 13,870.
    const d = lifecycle({ ...base, years: 3, solarSharePct: 100, pvDegradationPctPerYr: 10, batteryLifeYears: null });
    expect(d.solarKwhLastYear).toBeCloseTo(2956.5, 6);
    expect(d.hybrid.cash[3]).toBeCloseTo(13_870, 6);
    // Share 150 % is clamped to 100 %: year-1 grid purchase 0, never negative.
    expect(lifecycle({ ...base, solarSharePct: 150, batteryLifeYears: null }).hybrid.cash[1]).toBe(0);
    // 10 %/yr escalation: year 2 tariff 22 → 3,650 × 22 = 80,300.
    expect(lifecycle({ ...base, tariffEscPct: 10 }).grid.cash[2]).toBeCloseTo(80_300, 6);
  });
  it('diesel scenario', () => {
    // 5 kW × 4 h × 365 = 7,300 kWh, capped at the 3,650 kWh load; 3,650 ÷ 3 kWh/L = 1,216.67 L × KES 200 = 243,333.33.
    const r = lifecycle({ ...base, dieselKw: 5, dieselHoursPerDay: 4, dieselKwhPerL: 3, fuelKesPerL: 200 });
    expect(r.diesel!.cash[1]).toBeCloseTo(243_333.33, 2);
    expect(lifecycle({ ...base, dieselKw: 5, dieselHoursPerDay: 4, dieselKwhPerL: 3, fuelKesPerL: null }).errors.join(' ')).toMatch(/diesel price/);
    expect(lifecycle(base).diesel).toBeNull();
  });
  it('no tariff, no result; nonsense never reaches the screen', () => {
    const r = lifecycle({ ...base, tariffKesPerKwh: null });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toMatch(/tariff/);
    expect(lifecycle({ ...base, dailyKwh: -4 }).ok).toBe(false);
    const huge = lifecycle({ ...base, years: 9999, discountPct: NaN, capexHybrid: NaN, solarSharePct: NaN });
    expect(huge.years).toBe(50);
    expect(JSON.stringify(huge)).not.toMatch(/NaN|Infinity|null,null/);
  });
});
