/**
 * Workshop Manual: every procedure, filtered by Oracle (generator, plant or marine).
 */
import type { Area, Family, Procedure } from './types';
import { ENGINE_PROCEDURES } from './procedures/engine';
import { COOLING_FUEL_PROCEDURES } from './procedures/cooling-fuel';
import { ELECTRICAL_PROCEDURES } from './procedures/electrical';
import { DRIVETRAIN_HYDRAULIC_PROCEDURES } from './procedures/drivetrain-hydraulic';
import { GENERATOR_MARINE_REBUILD_PROCEDURES } from './procedures/generator-marine-rebuild';
import { COMBINE_PROCEDURES } from './procedures/combine';
import { MARINE_PROCEDURES } from './procedures/marine';
import { MARINE_POWER_PROCEDURES } from './procedures/marine-power';
import { PLANT_SYSTEMS_PROCEDURES } from './procedures/plant-systems';
import { TEST_DATA_PROCEDURES } from './procedures/tests-data';

export const ALL_PROCEDURES: readonly Procedure[] = [
  ...ENGINE_PROCEDURES,
  ...COOLING_FUEL_PROCEDURES,
  ...ELECTRICAL_PROCEDURES,
  ...DRIVETRAIN_HYDRAULIC_PROCEDURES,
  ...COMBINE_PROCEDURES,
  ...PLANT_SYSTEMS_PROCEDURES,
  ...TEST_DATA_PROCEDURES,
  ...GENERATOR_MARINE_REBUILD_PROCEDURES,
  ...MARINE_PROCEDURES,
  ...MARINE_POWER_PROCEDURES,
];

export const AREA_ORDER: Area[] = ['rebuild', 'engine', 'cooling', 'fuel-air', 'electrical', 'drivetrain', 'hydraulic', 'alternator', 'marine'];

export function proceduresFor(family: Family): Procedure[] {
  return ALL_PROCEDURES.filter((p) => p.families.includes(family))
    .sort((a, b) => AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area));
}

export * from './types';
