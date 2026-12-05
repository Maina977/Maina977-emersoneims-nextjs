import { describe, it, expect } from 'vitest';
import { cctvStorage, suggestDrives, fenceMaterials, backupPower } from '@/lib/security/calculators';

describe('CCTV storage', () => {
  it('8 cameras × 4 Mbps × 24 h × 30 days = 345.6 GB/day, 10.368 TB raw, 12.44 TB with 20 %', () => {
    const r = cctvStorage({ cameras: 8, bitrateMbps: 4, hoursPerDay: 24, retentionDays: 30, allowancePct: 20 });
    expect(r.combinedMbps).toBe(32);
    expect(r.dailyGB).toBeCloseTo(345.6, 6);
    expect(r.rawTB).toBeCloseTo(10.368, 6);
    expect(r.withAllowanceTB).toBeCloseTo(12.4416, 4);
    expect(r.suggestedDrives).toEqual({ count: 1, sizeTB: 14 });
    expect(r.poeBudgetW).toBeNull();
  });

  it('scales linearly with hours recorded and retention', () => {
    const a = cctvStorage({ cameras: 4, bitrateMbps: 2, hoursPerDay: 12, retentionDays: 14, allowancePct: 0 });
    const b = cctvStorage({ cameras: 4, bitrateMbps: 2, hoursPerDay: 24, retentionDays: 28, allowancePct: 0 });
    expect(b.rawTB).toBeCloseTo(a.rawTB * 4, 9);
  });

  it('PoE budget includes 25 % headroom', () => {
    expect(cctvStorage({ cameras: 8, bitrateMbps: 4, hoursPerDay: 24, retentionDays: 30, allowancePct: 0, poeWattsPerCamera: 6 }).poeBudgetW).toBe(60);
  });

  it('caps hours at 24 and rejects negative input', () => {
    expect(cctvStorage({ cameras: 1, bitrateMbps: 8, hoursPerDay: 30, retentionDays: 1, allowancePct: 0 }).dailyGB).toBeCloseTo(86.4, 6);
    expect(() => cctvStorage({ cameras: -1, bitrateMbps: 4, hoursPerDay: 24, retentionDays: 30, allowancePct: 0 })).toThrow(RangeError);
  });

  it('drive suggestion uses the fewest drives of one common size', () => {
    expect(suggestDrives(0)).toEqual({ count: 0, sizeTB: 0 });
    expect(suggestDrives(3.5)).toEqual({ count: 1, sizeTB: 4 });
    expect(suggestDrives(30)).toEqual({ count: 2, sizeTB: 16 });
  });
});

describe('Electric fence materials', () => {
  it('120 m wall-top, 8 strands, 4 corners, 1 gate, 1 zone', () => {
    const r = fenceMaterials({ perimeterM: 120, strands: 8, type: 'wall-top', corners: 4, gates: 1, zones: 1 });
    expect(r.wireM).toBe(1056); // 120 × 8 × 1.10
    // 3 sections of ≤50 m → 4 section strainers + 4 corners + 2 gate sides = 10
    expect(r.strainSupports).toBe(10);
    // 120 / 3 + 1 = 41 supports in all → 31 intermediate
    expect(r.intermediateSupports).toBe(31);
    expect(r.insulators).toBe(41 * 8);
    expect(r.tensioners).toBe((3 + 4) * 8);
    expect(r.warningSigns).toBe(12);
    expect(r.earthSpikes).toBe(3);
    expect(r.htCableM).toBe(1 * 2 * 8 + 10);
    expect(r.gateContacts).toBe(1);
  });

  it('free-standing uses wider default spacing and each zone adds earth spikes', () => {
    const r = fenceMaterials({ perimeterM: 400, strands: 10, type: 'free-standing', corners: 4, gates: 2, zones: 2 });
    expect(r.intermediateSupports + r.strainSupports).toBe(101); // 400 / 4 + 1
    expect(r.earthSpikes).toBe(6);
  });

  it('a zero-length fence needs no supports or signs', () => {
    const r = fenceMaterials({ perimeterM: 0, strands: 6, type: 'wall-top', corners: 0, gates: 0, zones: 1 });
    expect(r.wireM).toBe(0);
    expect(r.intermediateSupports + r.strainSupports).toBe(0);
    expect(r.warningSigns).toBe(0);
  });
});

describe('Backup power', () => {
  it('120 W for 8 h on 24 V lithium: 1,129 Wh, 59 Ah, 150 W inverter', () => {
    const r = backupPower({ loadW: 120, autonomyH: 8, batteryV: 24, chemistry: 'lithium' });
    expect(r.energyWh).toBe(1129); // 960 / 0.85
    expect(r.batteryAh).toBe(59); // 1129.4 / (24 × 0.8)
    expect(r.inverterW).toBe(150);
    expect(r.solarArrayW).toBeNull();
  });

  it('lead-acid needs more amp-hours than lithium for the same load', () => {
    const la = backupPower({ loadW: 120, autonomyH: 8, batteryV: 24, chemistry: 'lead-acid' });
    expect(la.batteryAh).toBe(95); // 1129.4 / (24 × 0.5)
  });

  it('solar array only when peak sun hours are given', () => {
    expect(backupPower({ loadW: 50, autonomyH: 12, batteryV: 12, chemistry: 'lithium', solarHoursPerDay: 24 }).solarArrayW).toBeNull();
    // 50 × 24 / 0.85 = 1411.8 Wh/day ÷ (5 × 0.75) = 376.5 → 377 W
    expect(backupPower({ loadW: 50, autonomyH: 12, batteryV: 12, chemistry: 'lithium', solarHoursPerDay: 24, peakSunHours: 5 }).solarArrayW).toBe(377);
  });
});
