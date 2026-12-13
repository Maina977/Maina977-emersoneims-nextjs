/**
 * Ask the Oracle (2026-12-13): the question router must send a technician to the right place,
 * and must never offer a link to a section or 3D model that is not on the page.
 */
import { describe, it, expect } from 'vitest';
import { classify, rank, findMakeModel } from '@/lib/oracle-assistant/route';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { MARINE_SHARED_IDS, GENERATOR_MODEL_IDS } from '@/lib/workshop-manual/viewerModels';
import { ALL_PROCEDURES } from '@/lib/workshop-manual';
import { COMMON_PROBLEMS } from '@/lib/plant-oracle/commonProblems';
import specs from '@/lib/plant-oracle/data/machine-specs.json';

const PLANT = MODEL_ENTRIES.map((m) => m.id);
const MARINE = [...MARINE_ENTRIES.map((m) => m.id), ...MARINE_SHARED_IDS];
const GEN = [...GENERATOR_MODEL_IDS];
const plantRank = (q: string) => rank(q, 'plant', PLANT, { problems: true });

describe('classify', () => {
  it('reads J1939 SPN/FMI in the usual forms', () => {
    expect(classify('SPN 110 FMI 0').spnFmi).toEqual({ spn: 110, fmi: 0 });
    expect(classify('spn: 100 and fmi 1 on the dash').spnFmi).toEqual({ spn: 100, fmi: 1 });
    expect(classify('SPN 110 FMI 0').code).toBeNull();
  });
  it('reads standard powertrain codes and tagged codes', () => {
    expect(classify('P0217 engine hot').code).toBe('P0217');
    expect(classify('alarm 1201 on the screen').code).toBe('1201');
    expect(classify('clutch slipping').code).toBeNull();
  });
  it('spots part-number questions', () => {
    expect(classify('need part number for hitachi zx200 filter').wantsPart).toBe(true);
    expect(classify('where do I get spare parts').wantsPart).toBe(true);
    expect(classify('engine overheats on load').wantsPart).toBe(false);
  });
});

describe('rank', () => {
  it('clutch slipping -> clutch pack overhaul and the clutch-pack 3D', () => {
    const r = plantRank('clutch slipping in 2nd gear');
    expect(r.some((h) => h.kind === 'procedure' && h.id === 'clutch-pack-overhaul')).toBe(true);
    expect(r.some((h) => h.kind === 'model' && h.id === 'clutch-pack')).toBe(true);
  });
  it('combine questions -> combine procedures and the combine 3D', () => {
    const r = plantRank('combine harvester losing grain out the back, cracked grain');
    expect(r.some((h) => h.id === 'combine-grain-loss')).toBe(true);
    expect(r.some((h) => h.kind === 'model' && h.id === 'combine-harvester')).toBe(true);
    expect(plantRank('combine feeder house chain slipping').some((h) => h.id === 'combine-header-feeder')).toBe(true);
  });
  it('cylinder head overhaul -> the cylinder head procedure first', () => {
    expect(plantRank('how do I overhaul the cylinder head')[0].id).toBe('engine-cylinder-head');
  });
  it('overheating -> cooling procedure and the common problem', () => {
    const r = plantRank('engine overheating radiator');
    expect(r.some((h) => h.id === 'cooling-diagnose')).toBe(true);
    expect(r.some((h) => h.kind === 'problem' && h.id === 'engine-overheats')).toBe(true);
  });
  it('generator: insulation and AVR questions -> alternator procedures and 3D', () => {
    const r = rank('alternator no voltage after flooding, megger the windings', 'generator', GEN, { problems: false });
    expect(r.some((h) => h.id === 'alternator-insulation')).toBe(true);
    expect(r.some((h) => h.kind === 'model' && h.id === 'alternator')).toBe(true);
  });
  it('generator page never offers excavator or loader problems', () => {
    const r = rank('hydraulic boom drift slow track', 'generator', GEN, { problems: false });
    const allowed = /\b(engines?|diesel|common-rail|turbocharged|electronically|all machines)\b/i;
    for (const h of r.filter((x) => x.kind === 'problem')) expect(COMMON_PROBLEMS.find((p) => p.id === h.id)!.machines).toMatch(allowed);
  });
  it('marine: shaft alignment -> marine procedure', () => {
    const r = rank('shaft alignment coupling', 'marine', MARINE, { problems: false });
    expect(r.some((h) => h.id === 'marine-shaft-alignment')).toBe(true);
  });
  it('every link points at something on that page (or the plant page for problems)', () => {
    const qs = ['clutch slipping', 'overheat', 'turbo smoke', 'wiring harness repair', 'battery flat', 'hydraulic pump relief', 'alternator avr', 'outboard lower unit', 'shaft alignment', 'differential noise'];
    for (const [fam, models, here] of [['plant', PLANT, true], ['marine', MARINE, false], ['generator', GEN, false]] as const) {
      for (const q of qs) {
        for (const h of rank(q, fam, models, { problems: here })) {
          if (h.kind === 'model') expect(models).toContain(h.id);
          if (h.kind === 'procedure') {
            const p = ALL_PROCEDURES.find((x) => x.id === h.id)!;
            expect(p.families).toContain(fam);
            expect(h.href).toBe(`#wm-${h.id}`);
          }
          if (h.kind === 'problem') {
            expect(fam).not.toBe('marine');
            expect(COMMON_PROBLEMS.some((x) => x.id === h.id)).toBe(true);
            expect(h.href).toBe(here ? `#problem-${h.id}` : `/plant-equipment-oracle#problem-${h.id}`);
          }
        }
      }
    }
  });
  it('naming a machine or boat goes to that machine\'s 3D drawing first among drawings', () => {
    expect(plantRank('excavator boom drifts down').some((h) => h.kind === 'model' && h.id === 'excavator')).toBe(true);
    expect(plantRank('wheel loader will not drive').some((h) => h.kind === 'model' && h.id === 'wheel-loader')).toBe(true);
    expect(plantRank('tractor pto not engaging').some((h) => h.kind === 'model' && h.id === 'tractor')).toBe(true);
    expect(rank('dhow engine overheating', 'marine', MARINE, { problems: false }).some((h) => h.kind === 'model' && h.id === 'dhow')).toBe(true);
    // A machine not drawn on this page is never offered.
    expect(rank('excavator', 'generator', GEN, { problems: false }).some((h) => h.id === 'excavator')).toBe(false);
  });
  it('empty or stop-word-only questions return nothing', () => {
    expect(plantRank('')).toEqual([]);
    expect(plantRank('how do I')).toEqual([]);
  });
});

describe('findMakeModel', () => {
  const makes = [...new Set((specs as { rows: { make: string }[] }).rows.map((r) => r.make))];
  it('finds the make and model token', () => {
    const r = findMakeModel('oil capacity Hitachi ZX200-5G', makes);
    expect(r.make?.toLowerCase()).toBe('hitachi');
    expect(r.model).toBe('ZX200-5G');
  });
  it('no make in the text -> null make', () => {
    expect(findMakeModel('my machine is slow', makes)).toEqual({ make: null, model: null });
  });
});
