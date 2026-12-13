/**
 * Oracle gap procedures (owner 2026-12-14): the marine overhaul list and the plant systems list are all
 * in the Workshop Manual, on the right Oracle, complete, with every pass/fail figure left to the maker.
 */
import { describe, it, expect } from 'vitest';
import { ALL_PROCEDURES, proceduresFor } from '@/lib/workshop-manual';
import { MARINE_PROCEDURES } from '@/lib/workshop-manual/procedures/marine';
import { PLANT_SYSTEMS_PROCEDURES } from '@/lib/workshop-manual/procedures/plant-systems';

const MARINE_IDS = ['marine-outboard-powerhead', 'marine-gearcase-shimming', 'marine-sterndrive-bellows-gimbal', 'marine-gearbox-overhaul', 'marine-saildrive-seal', 'marine-hydraulic-steering', 'marine-propeller-sizing', 'marine-engine-mounts'];
const PLANT_IDS = ['plant-dpf-regeneration', 'plant-scr-def', 'plant-travel-final-drive', 'plant-swing-slew', 'plant-control-valve-pilot', 'plant-wet-brakes', 'plant-steering', 'plant-planetary-axle-hub', 'plant-undercarriage-wear', 'plant-pins-bushes-line-boring-welding', 'plant-cab-air-conditioning'];

describe('owner gap list 2026-12-14', () => {
  it('marine procedures in order, marine only', () => {
    expect(MARINE_PROCEDURES.map((p) => p.id)).toEqual(MARINE_IDS);
    const marine = new Set(proceduresFor('marine').map((p) => p.id));
    for (const id of MARINE_IDS) expect(marine.has(id), id).toBe(true);
    for (const p of MARINE_PROCEDURES) expect(p.families).toEqual(['marine']);
  });
  it('plant procedures in order, plant only', () => {
    expect(PLANT_SYSTEMS_PROCEDURES.map((p) => p.id)).toEqual(PLANT_IDS);
    const plant = new Set(proceduresFor('plant').map((p) => p.id));
    for (const id of PLANT_IDS) expect(plant.has(id), id).toBe(true);
    for (const p of PLANT_SYSTEMS_PROCEDURES) expect(p.families).toEqual(['plant']);
  });
  it('the requested topics are covered', () => {
    const t = (re: RegExp, fam: 'plant' | 'marine') => proceduresFor(fam).some((p) => re.test(p.title));
    for (const re of [/powerhead/i, /pinion height.*backlash/i, /bellows, gimbal/i, /gearbox/i, /saildrive.*seal/i, /hydraulic steering/i, /propeller/i, /engine mounts/i]) expect(t(re, 'marine'), String(re)).toBe(true);
    for (const re of [/DPF/, /SCR.*DEF/, /final drive.*travel motor/i, /swing.*slew ring/i, /control valve.*pilot/i, /wet multi-disc.*parking/i, /steering/i, /planetary axle/i, /undercarriage wear/i, /line boring.*crack/i, /air conditioning/i]) expect(t(re, 'plant'), String(re)).toBe(true);
  });
  it('every procedure has diagnosis first, a test stage and measures that defer to the maker', () => {
    for (const p of [...MARINE_PROCEDURES, ...PLANT_SYSTEMS_PROCEDURES]) {
      expect(p.stages[0].name, p.id).toBe('Diagnose first');
      expect(p.stages[p.stages.length - 1].name, p.id).toBe('Test and commission');
      expect((p.measures ?? []).length, p.id).toBeGreaterThan(0);
      expect(p.when.length, p.id).toBeGreaterThan(2);
    }
  });
  it('no trade names for generic parts', () => {
    const txt = JSON.stringify([...MARINE_PROCEDURES, ...PLANT_SYSTEMS_PROCEDURES]);
    expect(txt).not.toMatch(/AdBlue|Orbitrol|Duo-?Cone|Danfoss|Plastigauge|Loctite|Freon/i);
  });
  it('ids stay unique across the whole manual', () => {
    const ids = ALL_PROCEDURES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
