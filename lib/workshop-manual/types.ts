/**
 * Workshop Manual (2026-12-13): the data shape for repair, overhaul and test procedures shared by
 * the Generator Oracle, the Plant & Equipment Oracle and the Marine Oracle.
 *
 * Rules for the content (owner directives 2026-12-06 and 2026-12-13):
 * - Written for the technician doing the job: what to check, in what order, what to measure, how
 *   to judge it and how to put it back together.
 * - No invented numbers. A figure is either a published standard value (lib/workshop-manual/
 *   standards.ts), plain physics, or "the maker's figure" that the technician reads from the
 *   machine's own manual and enters into the measurement sheet.
 * - No dealer, supplier, publisher or institution names on screen.
 */

export type Family = 'generator' | 'plant' | 'marine';

export type Area =
  | 'engine' | 'cooling' | 'fuel-air' | 'electrical' | 'drivetrain' | 'hydraulic' | 'alternator' | 'marine' | 'rebuild';

export const AREA_LABEL: Record<Area, string> = {
  engine: 'Engine overhaul',
  cooling: 'Cooling system',
  'fuel-air': 'Fuel, air and turbo',
  electrical: 'Electrical, wiring and sensors',
  drivetrain: 'Transmission, clutch and axles',
  hydraulic: 'Hydraulics',
  alternator: 'Generator alternator and AVR',
  marine: 'Marine drive and boat systems',
  rebuild: 'Whole-machine rebuild',
};

export type StageName = 'Diagnose first' | 'Strip down' | 'Inspect and measure' | 'Repair' | 'Assemble' | 'Test and commission';

export interface Stage { name: StageName; steps: string[] }

/** A measurement the technician records; `limit` says where the pass/fail figure comes from. */
export interface Measure { what: string; how: string; limit: string }

/** Calculators shown with a procedure (components/workshop-manual/Calculators.tsx). */
export type CalcId =
  | 'bore' | 'ring-gap' | 'clearance' | 'journal' | 'piston-protrusion' | 'liner-protrusion'
  | 'backlash' | 'clutch-pack' | 'coupling' | 'voltage-drop' | 'insulation' | 'phase-balance'
  | 'ratiometric' | 'pickup' | 'can' | 'battery'
  | 'hyd-cylinder' | 'hyd-pump' | 'hyd-motor';

export interface Procedure {
  id: string;
  title: string;
  area: Area;
  families: Family[];
  /** Symptoms or reasons that bring you to this job. */
  when: string[];
  tools: string[];
  safety: string[];
  stages: Stage[];
  measures?: Measure[];
  calcs?: CalcId[];
  /** Workshop drawings (public paths). */
  drawings?: { src: string; alt: string }[];
  /** 3D model id with a strip-down sequence (lib/plant-oracle/three or lib/marine-oracle/three). */
  model3d?: string;
  /** The mistakes that cause repeat failures. */
  mistakes: string[];
}
