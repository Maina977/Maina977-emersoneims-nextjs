/**
 * Browser-side loaders for the Marine Oracle 3D drawings: each model is its own small chunk,
 * fetched only when chosen. Ids and titles must match the models (a test checks this against all.ts).
 */
import type { ModelEntry } from '@/lib/plant-oracle/three/loaders';

export const MARINE_ENTRIES: readonly ModelEntry[] = [
  { id: 'sailing-yacht', title: 'Sailing yacht (monohull) with inboard diesel', kind: 'machine', load: () => import('./models/sailing-yacht').then((m) => m.sailingYacht) },
  { id: 'catamaran', title: 'Sailing catamaran with twin saildrives', kind: 'machine', load: () => import('./models/catamaran').then((m) => m.catamaran) },
  { id: 'sport-fisher', title: 'Sport-fishing boat with twin inboard diesels', kind: 'machine', load: () => import('./models/sport-fisher').then((m) => m.sportFisher) },
  { id: 'centre-console', title: 'Centre-console boat with twin outboards', kind: 'machine', load: () => import('./models/centre-console').then((m) => m.centreConsole) },
  { id: 'motor-yacht', title: 'Motor yacht with twin diesels, generator and bow thruster', kind: 'machine', load: () => import('./models/motor-yacht').then((m) => m.motorYacht) },
  { id: 'dhow', title: 'Coastal dhow with lateen sail and inboard diesel', kind: 'machine', load: () => import('./models/dhow').then((m) => m.dhow) },
  { id: 'outboard', title: 'Outboard engine, four-stroke (cutaway)', kind: 'system', load: () => import('./models/outboard').then((m) => m.outboard) },
  { id: 'marine-diesel', title: 'Inboard marine diesel: cooling, exhaust and drive', kind: 'system', load: () => import('./models/marine-diesel').then((m) => m.marineDiesel) },
  { id: 'saildrive', title: 'Saildrive leg (cutaway)', kind: 'system', load: () => import('./models/saildrive').then((m) => m.saildrive) },
  { id: 'sterndrive', title: 'Sterndrive (inboard-outboard) on the transom (cutaway)', kind: 'system', load: () => import('./models/sterndrive').then((m) => m.sterndrive) },
  { id: 'marine-generator', title: 'Variable-speed generator with permanent-magnet alternator', kind: 'system', load: () => import('./models/marine-generator').then((m) => m.marineGenerator) },
  { id: 'boat-electrical', title: 'Boat electrical system: batteries, charging, inverter and shore power', kind: 'system', load: () => import('./models/boat-electrical').then((m) => m.boatElectrical) },
  { id: 'bilge-seacocks', title: 'Bilge pumps, seacocks and water system', kind: 'system', load: () => import('./models/bilge-seacocks').then((m) => m.bilgeSeacocks) },
];
