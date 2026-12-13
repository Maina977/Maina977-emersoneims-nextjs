/**
 * Plant Oracle 3D models (2026-12-13): the data shape. Pure data, no three.js import, so the
 * parts lists can be rendered on the server and the geometry is only shipped when a visitor
 * opens the 3D view. Units are metres; y is up; the front of a machine faces +x.
 *
 * The drawings are our own simplified layouts, drawn to show where each part sits and what it
 * does. They are not to scale and not any one maker's design: the machine's own manual shows the
 * exact arrangement.
 */
export type V3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z';

export type SystemId =
  | 'structure' | 'engine' | 'fuel' | 'air' | 'cooling' | 'lubrication' | 'hydraulic'
  | 'electrical' | 'drivetrain' | 'steering' | 'brakes' | 'work' | 'operator'
  /** Marine Oracle (2026-12-13): sails, mast and rigging; bilge, seacocks and water systems. */
  | 'rigging' | 'water';

export const SYSTEM_LABEL: Record<SystemId, string> = {
  structure: 'Frame and body',
  engine: 'Engine',
  fuel: 'Fuel system',
  air: 'Air intake and exhaust',
  cooling: 'Cooling system',
  lubrication: 'Lubrication',
  hydraulic: 'Hydraulic system',
  electrical: 'Electrical system',
  drivetrain: 'Transmission and drive',
  steering: 'Steering',
  brakes: 'Brakes',
  work: 'Working equipment',
  operator: 'Cab and controls',
  rigging: 'Sails, mast and rigging',
  water: 'Bilge, seacocks and water',
};

/** Colour used for each system's flow animation and its key in the legend. */
export const SYSTEM_COLOUR: Record<SystemId, string> = {
  structure: '#94a3b8', engine: '#cbd5e1', fuel: '#facc15', air: '#e2e8f0', cooling: '#38bdf8',
  lubrication: '#f59e0b', hydraulic: '#f97316', electrical: '#a3e635', drivetrain: '#a78bfa',
  steering: '#2dd4bf', brakes: '#f87171', work: '#fbbf24', operator: '#64748b',
  rigging: '#f5f5f4', water: '#60a5fa',
};

/** o: opacity 0-1 for see-through castings and covers (cutaway drawings). */
export type Shape = ShapeGeo & { o?: number };
export type ShapeGeo =
  | { k: 'box'; s: V3; p: V3; r?: V3; c?: string }
  /** Cylinder (or cone with rad2) centred on p, its length h along ax (default y). */
  | { k: 'cyl'; rad: number; rad2?: number; h: number; p: V3; ax?: Axis; c?: string; seg?: number; r?: V3 }
  /** Round bar from a to b: rods, links, shafts, cylinder barrels. */
  | { k: 'rod'; a: V3; b: V3; rad: number; c?: string }
  /** Pipe or hose through the points. */
  | { k: 'tube'; pts: V3[]; rad: number; c?: string }
  | { k: 'sph'; rad: number; p: V3; c?: string }
  /** Ring (tyre, seal, pulley groove) centred on p, its axis along ax. */
  | { k: 'tor'; R: number; rad: number; p: V3; ax?: Axis; c?: string };

export type Anim =
  /** Turns about an axis through `at` (wheels, fans, pulleys, crankshaft). speed in rad/s. */
  | { k: 'spin'; at: V3; ax: Axis; speed: number }
  /** Moves back and forth along dir by ±amp (pistons, cylinder rods, forks). speed in rad/s of the cycle. */
  | { k: 'slide'; dir: V3; amp: number; speed: number; phase?: number; offset?: number }
  /** Rocks about an axis through `at` by ±amp radians (booms, valves, levers). */
  | { k: 'swing'; at: V3; ax: Axis; amp: number; speed: number; phase?: number };

export interface Part {
  id: string;
  name: string;
  sys: SystemId;
  /** What the part does, in one or two plain sentences. */
  does: string;
  shapes: Shape[];
  anim?: Anim;
  /** Default colour for shapes that do not set their own. */
  c?: string;
  /** Id of an earlier part this one is carried by (arm on boom, boom on upper structure): it follows the parent's motion. */
  parent?: string;
}

/** Fluid, air or current moving along a path, drawn as a pipe with moving beads. */
export interface Flow {
  id: string;
  sys: SystemId;
  label: string;
  pts: V3[];
  c?: string;
  speed?: number;
  n?: number;
  closed?: boolean;
  rad?: number;
}

export interface Model3D {
  id: string;
  title: string;
  kind: 'machine' | 'system';
  /** One paragraph: what the drawing shows and how the machine or system works. */
  intro: string;
  parts: Part[];
  flows?: Flow[];
  /** Camera position; the view always looks at the model's centre. */
  cam?: V3;
  /** Workshop strip-down order (2026-12-13): each step lifts these parts out. Assembly is the reverse. */
  strip?: StripStep[];
}

/** One strip-down step: the parts that come off, and what the technician does and checks. */
export interface StripStep { parts: string[]; text: string }
