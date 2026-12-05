import { describe, it, expect } from 'vitest';
import { planProperty, materialsText, roundUpTo, type PlannerInput } from '@/lib/security/planner';
import { fenceMaterials, cctvStorage, DEFAULT_STRAIN_SPACING_M, WARNING_SIGN_INTERVAL_M, DEFAULT_SPACING_M } from '@/lib/security/calculators';

const base: PlannerInput = {
  shape: { kind: 'rectangle', lengthM: 40, widthM: 30 },
  gates: 1, gateWidthM: 4, mainGateSide: 2,
  fenceType: 'wall-top', strands: 8, zones: 2,
  includeCctv: true, resolution: '4MP', codec: 'h265', retentionDays: 30,
};

const gap = (a: { s: number }, b: { s: number }, P: number) => ((b.s - a.s) % P + P) % P;

describe('planner: rectangle', () => {
  const r = planProperty(base);
  it('perimeter, area, corners, electrified length', () => {
    expect(r.perimeterM).toBe(140);
    expect(r.areaM2).toBe(1200);
    expect(r.corners).toBe(4);
    expect(r.convexCorners).toBe(4);
    expect(r.totalGateWidthM).toBe(4);
    expect(r.electrifiedM).toBe(136);
    expect(r.toScale).toBe(true);
    expect(r.vertices).toEqual([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 30 }, { x: 0, y: 30 }]);
  });
  it('main gate centred on the chosen side', () => {
    expect(r.gates).toHaveLength(1);
    expect(r.gates[0].side).toBe(2);
    expect(r.gates[0].centre.x).toBeCloseTo(20, 9);
    expect(r.gates[0].centre.y).toBeCloseTo(30, 9);
    expect(r.gates[0].main).toBe(true);
  });
  it('uses fenceMaterials with electrified length, corners, gates, zones and strands', () => {
    expect(r.fence).toEqual(fenceMaterials({ perimeterM: 136, strands: 8, type: 'wall-top', corners: 4, gates: 1, zones: 2 }));
  });
  it('uses cctvStorage with one camera per corner + gate, typical bitrate, 24 h, 20 %', () => {
    expect(r.cameras).toHaveLength(5);
    expect(r.cctv?.cameras).toBe(5);
    expect(r.cctv?.storage).toEqual(cctvStorage({ cameras: 5, bitrateMbps: 3, hoursPerDay: 24, retentionDays: 30, allowancePct: 20 }));
    expect(r.cctv?.recorderChannels).toBe(8);
    expect(r.cctv?.switchPorts).toBe(8);
    const cat6 = r.cameras.reduce((a, c) => a + Math.hypot(c.x - r.recorder!.x, c.y - r.recorder!.y) * 1.2 + 5, 0);
    expect(r.cctv?.cat6M).toBe(Math.ceil(cat6));
  });
  it('strain posts at every corner, both gate sides, and no strained section over 50 m', () => {
    for (const v of r.vertices) expect(r.strainPosts.some((p) => Math.hypot(p.x - v.x, p.y - v.y) < 1e-6)).toBe(true);
    for (const gt of r.gates) {
      expect(r.strainPosts.some((p) => Math.abs(p.s - gt.s0) < 0.01)).toBe(true);
      expect(r.strainPosts.some((p) => Math.abs(p.s - gt.s1) < 0.01)).toBe(true);
    }
    for (let i = 0; i < r.strainPosts.length; i++) {
      const g = gap(r.strainPosts[i], r.strainPosts[(i + 1) % r.strainPosts.length], r.perimeterM);
      expect(g).toBeLessThanOrEqual(DEFAULT_STRAIN_SPACING_M + 1e-6);
    }
  });
  it('supports never further apart than the spacing along fenced runs', () => {
    const all = [...r.strainPosts, ...r.supports].sort((a, b) => a.s - b.s);
    for (let i = 0; i < all.length; i++) {
      const a = all[i], b = all[(i + 1) % all.length];
      const mid = (a.s + gap(a, b, r.perimeterM) / 2) % r.perimeterM;
      if (r.gates.some((gt) => mid > gt.s0 && mid < gt.s1)) continue;
      expect(gap(a, b, r.perimeterM)).toBeLessThanOrEqual(DEFAULT_SPACING_M['wall-top'] + 1e-6);
    }
  });
  it('warning signs: same count as the estimate, at most 10 m apart along the fence', () => {
    expect(r.signs).toHaveLength(r.fence.warningSigns);
    expect(r.electrifiedM / r.signs.length).toBeLessThanOrEqual(WARNING_SIGN_INTERVAL_M);
  });
  it('zones split into equal lengths with one split point between zones', () => {
    expect(r.zoneLengthsM).toEqual([68, 68]);
    expect(r.zoneSplits).toHaveLength(1);
    const z0 = r.zoneRuns.filter((z) => z.zone === 0), z1 = r.zoneRuns.filter((z) => z.zone === 1);
    expect(z0.length).toBeGreaterThan(0);
    expect(z1.length).toBeGreaterThan(0);
    const len = (pts: { x: number; y: number }[]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
    expect(z0.reduce((a, z) => a + len(z.points), 0)).toBeCloseTo(68, 6);
    expect(z1.reduce((a, z) => a + len(z.points), 0)).toBeCloseTo(68, 6);
  });
  it('energiser, earth field and recorder are inside the property', () => {
    const inside = (p: { x: number; y: number }) => p.x > 0 && p.x < 40 && p.y > 0 && p.y < 30;
    expect(inside(r.energiser!)).toBe(true);
    expect(inside(r.recorder!)).toBe(true);
    expect(r.earthSpikes).toHaveLength(r.fence.earthSpikes);
    r.earthSpikes.forEach((p) => expect(inside(p)).toBe(true));
  });
  it('corner cameras aim along the fence; gate camera aims out through the gate', () => {
    const corners = r.cameras.filter((c) => c.kind === 'corner');
    expect(corners.map((c) => Math.round(c.aimDeg))).toEqual([0, 90, 180, -90]);
    const gate = r.cameras.find((c) => c.kind === 'gate')!;
    expect(Math.round(gate.aimDeg)).toBe(90); // bottom side: outward is +y
    expect(gate.y).toBeLessThan(30);
  });
  it('bill of quantities has no prices or currency', () => {
    const t = materialsText(r);
    expect(t).toMatch(/Fence wire: \d+ m/);
    expect(t).toMatch(/Cat6 outdoor cable/);
    expect(t).not.toMatch(/\bKES\b|\bKSh\b|\$|\bUSD\b|price:/i);
    expect(t).toMatch(/site survey/);
  });
});

describe('planner: other shapes and edge cases', () => {
  it('L-shape: perimeter as the enclosing rectangle, area minus the cut-out, 6 corners, 5 outside', () => {
    const r = planProperty({ ...base, shape: { kind: 'l-shape', lengthM: 50, widthM: 40, cutLengthM: 20, cutWidthM: 15 }, mainGateSide: 4 });
    expect(r.perimeterM).toBe(180);
    expect(r.areaM2).toBe(50 * 40 - 20 * 15);
    expect(r.corners).toBe(6);
    expect(r.convexCorners).toBe(5);
    expect(r.cameras).toHaveLength(6);
  });
  it('L-shape with an impossible cut-out is adjusted with a warning', () => {
    const r = planProperty({ ...base, shape: { kind: 'l-shape', lengthM: 30, widthM: 20, cutLengthM: 40, cutWidthM: 5 } });
    expect(r.warnings.join(' ')).toMatch(/cut-out/);
    expect(r.perimeterM).toBe(100);
  });
  it('irregular: perimeter = sum of sides, schematic, no area', () => {
    const r = planProperty({ ...base, shape: { kind: 'irregular', sidesM: [30, 25, 40, 20, 35] }, mainGateSide: 0 });
    expect(r.perimeterM).toBe(150);
    expect(r.toScale).toBe(false);
    expect(r.areaM2).toBeNull();
    expect(r.corners).toBe(5);
    expect(r.sides.map((s) => s.lengthM)).toEqual([30, 25, 40, 20, 35]);
    expect(r.assumptions.join(' ')).toMatch(/schematic, not to scale/);
    for (const p of [...r.vertices, ...r.strainPosts, ...r.signs]) { expect(Number.isFinite(p.x)).toBe(true); expect(Number.isFinite(p.y)).toBe(true); }
  });
  it('irregular with fewer than 3 sides gives an empty plan with a warning', () => {
    const r = planProperty({ ...base, shape: { kind: 'irregular', sidesM: [10, 0] } });
    expect(r.perimeterM).toBe(0);
    expect(r.warnings.join(' ')).toMatch(/at least 3/);
  });
  it('gates wider than the perimeter never make the electrified length negative', () => {
    const r = planProperty({ ...base, shape: { kind: 'rectangle', lengthM: 5, widthM: 5 }, gates: 6, gateWidthM: 10 });
    expect(r.electrifiedM).toBeGreaterThanOrEqual(0);
    expect(r.warnings.join(' ')).toMatch(/narrowed/);
  });
  it('multiple gates: round the sides from the main gate; long sides get intermediate strainers', () => {
    const r = planProperty({ ...base, shape: { kind: 'rectangle', lengthM: 220, widthM: 100 }, gates: 3, gateWidthM: 5, mainGateSide: 0 });
    expect(r.gates.map((g) => g.side).sort()).toEqual([0, 1, 2]);
    expect(r.electrifiedM).toBe(640 - 15);
    expect(r.strainPosts.length).toBeGreaterThan(4 + 6);
  });
  it('CCTV off: no cameras, no CCTV lines', () => {
    const r = planProperty({ ...base, includeCctv: false });
    expect(r.cameras).toHaveLength(0);
    expect(r.cctv).toBeNull();
    expect(r.bom.every((b) => b.section === 'Electric fence')).toBe(true);
  });
  it('rounds recorder channels up to 4/8/16/32', () => {
    expect([1, 4, 5, 9, 17, 33].map((n) => roundUpTo([4, 8, 16, 32], n))).toEqual([4, 4, 8, 16, 32, 64]);
    expect(roundUpTo([4, 8], 0)).toBe(0);
  });
});
