/**
 * Workshop Manual (2026-12-13): calculators against hand-worked answers, and the content rules:
 * every drawing exists, every 3D link and strip-down step names real parts, no outside names,
 * and every number in the text is on the checked list (so an invented figure fails the build).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_PROCEDURES, proceduresFor } from '@/lib/workshop-manual';
import {
  boreCheck, ringGapAfterWear, clearance, journalCheck, pistonProtrusion, linerProtrusion, backlashAtPitch, pitchRadius,
  clutchPackClearance, plateCheck, couplingAngularity, voltageDrop, minCableArea, irTo40C, insulationCheck, phaseImbalance,
  ratiometricExpected, ratiometricRead, pickupHz, generatorHz, canResistance, batteryOcv, batteryLoadMinV, batteryLoadTest,
} from '@/lib/workshop-manual/calc';
import { REBUILD_PLANS } from '@/lib/workshop-manual/rebuild';
import { MARINE_SHARED_IDS, GENERATOR_MODEL_IDS } from '@/lib/workshop-manual/viewerModels';
import { ALL_MODELS } from '@/lib/plant-oracle/three/all';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { MARINE_MODELS } from '@/lib/marine-oracle/three/all';

describe('calculators (hand-worked)', () => {
  it('bore: wear, taper, out of round', () => {
    const r = boreCheck({ top: [100.10, 100.06], mid: [100.05, 100.04], bottom: [100.02, 100.02] }, 100, { wear: 0.15, taper: 0.05 });
    expect(r).toMatchObject({ maxDia: 100.1, wear: 0.1, taper: 0.08, ovality: 0.04, verdict: 'over a limit', over: ['taper'] });
    expect(boreCheck({ top: [1, 1], mid: [1, 1], bottom: [1, 1] }).verdict).toBe('enter the limits');
    expect(() => boreCheck({ top: [NaN, 1], mid: [1, 1], bottom: [1, 1] })).toThrow();
  });
  it('ring gap grows by pi x bore increase', () => {
    expect(ringGapAfterWear(0.40, 0.10)).toBe(0.714);
  });
  it('clearance and journal', () => {
    expect(clearance(80.06, 80.0, 0.03, 0.08)).toEqual({ clearance: 0.06, verdict: 'within limits' });
    expect(clearance(80.02, 80.0, 0.03, 0.08).verdict).toBe('too tight');
    expect(clearance(80.1, 80.0, 0.03, 0.08).verdict).toBe('too loose');
    expect(journalCheck([69.98, 69.96], [69.97, 69.97], 69.965)).toEqual({ ovality: 0.02, taper: 0.01, smallest: 69.96, undersize: true });
  });
  it('piston protrusion picks the grade for the highest piston', () => {
    const r = pistonProtrusion([[0.42, 0.44], [0.50, 0.52], [0.47, 0.47], [0.45, 0.45]], [{ upTo: 0.6, grade: 'B' }, { upTo: 0.5, grade: 'A' }, { upTo: 0.7, grade: 'C' }]);
    expect(r).toEqual({ perCyl: [0.43, 0.51, 0.47, 0.45], highest: 0.51, grade: 'B', outOfTable: false });
    expect(pistonProtrusion([[0.8]], [{ upTo: 0.7, grade: 'C' }]).outOfTable).toBe(true);
  });
  it('liner protrusion steps between neighbours', () => {
    const r = linerProtrusion([[0.05, 0.06, 0.05, 0.06], [0.10, 0.10, 0.10, 0.10]], { maxStepAdjacent: 0.03 });
    expect(r.per[0]).toEqual({ avg: 0.055, spread: 0.01 });
    expect(r.steps).toEqual([0.045]);
    expect(r.faults).toEqual(['step between liners 1 and 2']);
  });
  it('backlash converted to the pitch circle', () => {
    expect(backlashAtPitch(0.10, 50, 100)).toBe(0.2);
    expect(pitchRadius(4, 40)).toBe(80);
  });
  it('clutch pack clearance tells the selective part change', () => {
    expect(clutchPackClearance(0.5, 1.0, 1.4)).toMatchObject({ verdict: 'too tight', change: -0.7 });
    expect(clutchPackClearance(2.0, 1.0, 1.4)).toMatchObject({ verdict: 'too loose', change: 0.8 });
    expect(clutchPackClearance(1.2, 1.0, 1.4).verdict).toBe('within limits');
    expect(plateCheck([2.1, 1.8, 2.2], 2.0, [0.05, 0.2], 0.1)).toEqual({ worn: [2], warped: [2], renewPack: true });
  });
  it('coupling angularity', () => {
    expect(couplingAngularity(0.30, 0.10, 100)).toEqual({ gapDifference: 0.2, mmPerMetre: 2, opensAt: 'top' });
  });
  it('voltage drop: 10 m one way, 20 A, 6 mm2, 12 V', () => {
    // R = 2 x 10 x 0.017241 / 6 = 0.05747 ohm; drop = 1.149 V = 9.58 %
    expect(voltageDrop(10, 20, 6, 12)).toEqual({ dropV: 1.149, pct: 9.58 });
    // area = 2 x 10 x 20 x 0.017241 / (0.03 x 12) = 19.157 mm2 -> fit 25
    expect(minCableArea(10, 20, 12, 3)).toEqual({ minArea: 19.157, fit: 25 });
  });
  it('insulation: correction to 40 C, minimum and PI', () => {
    expect(irTo40C(100, 20)).toEqual({ kt: 0.25, r40: 25 });
    const ok = insulationCheck({ r1: 100, r10: 250, tempC: 20, ratedV: 400, kind: 'random-or-below-1kV', insulationClass: 'H' });
    expect(ok).toMatchObject({ testV: '500 V DC', r40: 25, min: 5, irOk: true, pi: 2.5, piMin: 2, piOk: true });
    expect(insulationCheck({ r1: 3, tempC: 40, ratedV: 400, kind: 'random-or-below-1kV', insulationClass: 'F' }).irOk).toBe(false);
    expect(insulationCheck({ r1: 20, r10: 30, tempC: 40, ratedV: 400, kind: 'random-or-below-1kV', insulationClass: 'F' }).piOk).toBe(false);
    expect(insulationCheck({ r1: 6000, r10: 7000, tempC: 40, ratedV: 400, kind: 'random-or-below-1kV', insulationClass: 'F' }).piIgnored).toBe(true);
    expect(insulationCheck({ r1: 10, tempC: 40, ratedV: 11000, kind: 'older-or-field', insulationClass: 'F' }).min).toBe(12);
    expect(insulationCheck({ r1: 10, tempC: 40, ratedV: 3300, kind: 'form-wound-after-1970', insulationClass: 'F' })).toMatchObject({ min: 100, testV: '1000 to 2500 V DC', irOk: false });
  });
  it('phase balance, sensors, frequency', () => {
    expect(phaseImbalance(1.0, 1.02, 0.98)).toBe(4);
    expect(ratiometricExpected(0, 0, 10)).toBe(0.5);
    expect(ratiometricExpected(5, 0, 10)).toBe(2.5);
    expect(ratiometricExpected(10, 0, 10)).toBe(4.5);
    expect(ratiometricRead(0.05)).toMatch(/FMI 4/);
    expect(ratiometricRead(4.95)).toMatch(/FMI 3/);
    expect(ratiometricRead(2.5)).toMatch(/Inside/);
    expect(pickupHz(120, 1500)).toBe(3000);
    expect(generatorHz(4, 1500)).toBe(50);
  });
  it('CAN and battery', () => {
    expect(canResistance(60)).toMatch(/60 Ω/);
    expect(canResistance(118)).toMatch(/one terminator/);
    expect(canResistance(41)).toMatch(/three terminators/);
    expect(canResistance(0.5)).toMatch(/shorted/);
    expect(canResistance(1e6)).toMatch(/Open/);
    expect(batteryOcv(12.65)).toMatch(/fully/);
    expect(batteryOcv(12.3)).toMatch(/50 %/);
    expect(batteryLoadMinV(21)).toBe(9.6);
    expect(batteryLoadMinV(13)).toBe(9.45);
    expect(batteryLoadMinV(-10)).toBe(9.1);
    expect(batteryLoadTest(600, 9.7, 21)).toEqual({ loadA: 300, seconds: 15, minV: 9.6, pass: true });
    expect(batteryLoadTest(600, 9.5, 21).pass).toBe(false);
  });
});

describe('content rules', () => {
  const ROOT = process.cwd();
  it('ids unique; every procedure complete', () => {
    const ids = ALL_PROCEDURES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of ALL_PROCEDURES) {
      expect(p.families.length, p.id).toBeGreaterThan(0);
      expect(p.stages.length, p.id).toBeGreaterThan(0);
      expect(p.stages.every((s) => s.steps.length > 0), p.id).toBe(true);
      expect(p.mistakes.length, p.id).toBeGreaterThan(0);
      expect(p.tools.length, p.id).toBeGreaterThan(0);
      expect(p.safety.length, p.id).toBeGreaterThan(0);
    }
  });
  it('each Oracle gets the owner-requested topics', () => {
    const has = (fam: 'generator' | 'plant' | 'marine', re: RegExp) => proceduresFor(fam).some((p) => re.test(p.title));
    for (const fam of ['generator', 'plant', 'marine'] as const) {
      expect(has(fam, /strip-down|overhaul/i), fam).toBe(true);
      expect(has(fam, /schematic/i), fam).toBe(true);
      expect(has(fam, /harness/i), fam).toBe(true);
      expect(has(fam, /sensors/i), fam).toBe(true);
      expect(has(fam, /cooling system overhaul/i), fam).toBe(true);
      expect(has(fam, /rebuild/i), fam).toBe(true);
    }
    expect(has('plant', /clutch pack/i) && has('plant', /dry clutch/i) && has('plant', /gearbox/i) && has('plant', /differential/i)).toBe(true);
    expect(has('generator', /alternator/i)).toBe(true);
    expect(has('marine', /shaft alignment/i) && has('marine', /outboard/i)).toBe(true);
  });
  it('every drawing file exists', () => {
    for (const p of ALL_PROCEDURES) for (const d of p.drawings ?? []) expect(existsSync(join(ROOT, 'public', d.src)), d.src).toBe(true);
  });
  it('every 3D link is offered on that Oracle page', () => {
    const offered = {
      plant: new Set(MODEL_ENTRIES.map((m) => m.id)),
      marine: new Set([...MARINE_ENTRIES.map((m) => m.id), ...MARINE_SHARED_IDS]),
      generator: new Set<string>(GENERATOR_MODEL_IDS),
    };
    for (const p of ALL_PROCEDURES) if (p.model3d) for (const f of p.families) expect(offered[f].has(p.model3d), `${p.id} → ${p.model3d} on ${f}`).toBe(true);
    for (const id of [...MARINE_SHARED_IDS, ...GENERATOR_MODEL_IDS]) expect(MODEL_ENTRIES.some((m) => m.id === id), id).toBe(true);
  });
  it('strip-down sequences name real parts, each once', () => {
    const models = [...ALL_MODELS, ...MARINE_MODELS];
    const withStrip = models.filter((m) => m.strip?.length);
    expect(withStrip.map((m) => m.id).sort()).toEqual(['alternator', 'clutch-pack', 'diesel-engine', 'marine-diesel', 'outboard', 'sys-cooling', 'sys-powertrain'].sort());
    for (const m of withStrip) {
      const ids = new Set(m.parts.map((p) => p.id));
      const seen = new Set<string>();
      for (const s of m.strip!) {
        expect(s.text.length, m.id).toBeGreaterThan(20);
        for (const id of s.parts) { expect(ids.has(id), `${m.id}: ${id}`).toBe(true); expect(seen.has(id), `${m.id}: ${id} twice`).toBe(false); seen.add(id); }
      }
    }
  });
  it('no outside companies, publishers or links in the visible text', () => {
    const txt = JSON.stringify({ ALL_PROCEDURES, REBUILD_PLANS, strips: ALL_MODELS.map((m) => m.strip ?? []) });
    for (const bad of [/https?:/i, /IEEE/, /ABYC/, /\bIEC\b/, /\bDIN\b/, /Plastigauge/i, /Caterpillar|Cummins|Perkins|Stamford|Leroy|Bosch|Deutz|Komatsu|Volvo|Kubota|John Deere|Yanmar|Mercury|Yamaha|Honda|Allison|ZF\b|Dana\b|Carraro/i]) {
      expect(bad.test(txt), String(bad)).toBe(false);
    }
  });
  // '230': Kenyan mains, 230 V 50 Hz (r39 boat AC power procedure).
  it('every number in the text is a checked value', () => {
    const txt = JSON.stringify(ALL_PROCEDURES.map((p) => ({ ...p, drawings: undefined }))) + JSON.stringify(ALL_MODELS.map((m) => m.strip ?? [])) + JSON.stringify(MARINE_MODELS.map((m) => m.strip ?? []));
    const ALLOWED = new Set(['(2.0', '(40', '(5', '(500', '(9.6', '(90°', '(G1', '(IR1)', '(IR10).', '(J1939)', '0', '0.85', '0.85\\', '1', '1-minute', '1.5', '10', '1000', '12', '12.6', '120', '15', '1500', '1:', '2', '2.0', '2.5', '21', '230', '24', '2:', '3', '3);', '3.5', '30', '30)', '31', '31)', '4', '4).', '4-pole', '40', '4406', '5', '50', '500', '6', '60', '61', '8', '8)', '85/86', '87', '90', 'E2...)', 'IR1', 'IR10', 'J1939', 'model3d', 'pistons-14', 'pistons-23']);
    const unknown = [...txt.matchAll(/[^\s"]*\d[^\s",]*/g)].map((m) => m[0]).filter((t) => !ALLOWED.has(t));
    expect(unknown).toEqual([]);
  });
  it('drawings are self-contained SVGs with a title and description', () => {
    const files = new Set(ALL_PROCEDURES.flatMap((p) => (p.drawings ?? []).map((d) => d.src)).filter((s) => s.startsWith('/images/workshop-manual/')));
    expect(files.size).toBe(14);
    for (const f of files) {
      const s = readFileSync(join(ROOT, 'public', f), 'utf8');
      expect(s, f).toMatch(/<title id="t">/);
      expect(s, f).toMatch(/<desc id="d">/);
      expect(s, f).not.toMatch(/<script|href="http|xlink:href="http/);
      if (/class="flow"|class="[^"]*flow/.test(s)) expect(s, f).toMatch(/prefers-reduced-motion/);
    }
  });
});
