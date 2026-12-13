/**
 * Browser-side loaders: each model is its own small chunk, fetched only when chosen.
 * The ids and titles here must match the models (a test checks this against all.ts).
 */
import type { Model3D } from './types';

export interface ModelEntry { id: string; title: string; kind: 'machine' | 'system'; load: () => Promise<Model3D> }

export const MODEL_ENTRIES: readonly ModelEntry[] = [
  { id: 'forklift', title: 'Counterbalance forklift (diesel or LPG)', kind: 'machine', load: () => import('./models/forklift').then((m) => m.forklift) },
  { id: 'forklift-electric', title: 'Counterbalance forklift, battery-electric', kind: 'machine', load: () => import('./models/forklift-electric').then((m) => m.forkliftElectric) },
  { id: 'tractor', title: 'Farm tractor', kind: 'machine', load: () => import('./models/tractor').then((m) => m.tractor) },
  { id: 'combine-harvester', title: 'Combine harvester', kind: 'machine', load: () => import('./models/combine').then((m) => m.combine) },
  { id: 'excavator', title: 'Crawler excavator', kind: 'machine', load: () => import('./models/excavator').then((m) => m.excavator) },
  { id: 'wheel-loader', title: 'Wheel loader', kind: 'machine', load: () => import('./models/wheel-loader').then((m) => m.wheelLoader) },
  { id: 'backhoe-loader', title: 'Backhoe loader', kind: 'machine', load: () => import('./models/backhoe').then((m) => m.backhoeLoader) },
  { id: 'dozer', title: 'Crawler dozer', kind: 'machine', load: () => import('./models/dozer').then((m) => m.dozer) },
  { id: 'grader', title: 'Motor grader', kind: 'machine', load: () => import('./models/grader').then((m) => m.grader) },
  { id: 'roller', title: 'Vibratory roller', kind: 'machine', load: () => import('./models/roller').then((m) => m.roller) },
  { id: 'skid-steer', title: 'Skid-steer loader', kind: 'machine', load: () => import('./models/skid-steer').then((m) => m.skidSteer) },
  { id: 'telehandler', title: 'Telehandler', kind: 'machine', load: () => import('./models/telehandler').then((m) => m.telehandler) },
  { id: 'dump-truck', title: 'Tipper (dump) truck', kind: 'machine', load: () => import('./models/dump-truck').then((m) => m.dumpTruck) },
  { id: 'crane', title: 'Mobile crane', kind: 'machine', load: () => import('./models/crane').then((m) => m.crane) },
  { id: 'compressor', title: 'Portable screw compressor', kind: 'machine', load: () => import('./models/compressor').then((m) => m.compressor) },
  { id: 'drill-rig', title: 'Drill rig (DTH)', kind: 'machine', load: () => import('./models/drill-rig').then((m) => m.drillRig) },
  { id: 'diesel-engine', title: 'Diesel engine (cutaway)', kind: 'system', load: () => import('./models/engine').then((m) => m.dieselEngine) },
  { id: 'sys-fuel', title: 'Fuel system', kind: 'system', load: () => import('./models/sys-fuel').then((m) => m.sysFuel) },
  { id: 'sys-cooling', title: 'Cooling system', kind: 'system', load: () => import('./models/sys-cooling').then((m) => m.sysCooling) },
  { id: 'sys-lubrication', title: 'Lubrication system', kind: 'system', load: () => import('./models/sys-lubrication').then((m) => m.sysLubrication) },
  { id: 'sys-air', title: 'Air intake, turbo and exhaust', kind: 'system', load: () => import('./models/sys-air').then((m) => m.sysAir) },
  { id: 'sys-hydraulic', title: 'Hydraulic system', kind: 'system', load: () => import('./models/sys-hydraulic').then((m) => m.sysHydraulic) },
  { id: 'sys-electrical', title: 'Electrical system', kind: 'system', load: () => import('./models/sys-electrical').then((m) => m.sysElectrical) },
  { id: 'sys-powertrain', title: 'Powertrain', kind: 'system', load: () => import('./models/sys-powertrain').then((m) => m.sysPowertrain) },
  { id: 'clutch-pack', title: 'Wet multi-plate clutch pack', kind: 'system', load: () => import('./models/clutch-pack').then((m) => m.clutchPack) },
  { id: 'alternator', title: 'Generator alternator (brushless)', kind: 'system', load: () => import('./models/alternator').then((m) => m.alternator) },
];
