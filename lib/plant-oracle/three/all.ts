/**
 * Every Plant Oracle 3D model, for the server-rendered parts lists and the tests.
 * The browser never imports this file: it loads one model at a time through loaders.ts.
 */
import type { Model3D } from './types';
import { forklift } from './models/forklift';
import { forkliftElectric } from './models/forklift-electric';
import { tractor } from './models/tractor';
import { combine } from './models/combine';
import { excavator } from './models/excavator';
import { wheelLoader } from './models/wheel-loader';
import { backhoeLoader } from './models/backhoe';
import { dozer } from './models/dozer';
import { grader } from './models/grader';
import { roller } from './models/roller';
import { skidSteer } from './models/skid-steer';
import { telehandler } from './models/telehandler';
import { dumpTruck } from './models/dump-truck';
import { crane } from './models/crane';
import { compressor } from './models/compressor';
import { drillRig } from './models/drill-rig';
import { dieselEngine } from './models/engine';
import { sysFuel } from './models/sys-fuel';
import { sysCooling } from './models/sys-cooling';
import { sysLubrication } from './models/sys-lubrication';
import { sysAir } from './models/sys-air';
import { sysHydraulic } from './models/sys-hydraulic';
import { sysElectrical } from './models/sys-electrical';
import { sysPowertrain } from './models/sys-powertrain';
import { clutchPack } from './models/clutch-pack';
import { alternator } from './models/alternator';

export const ALL_MODELS: readonly Model3D[] = [
  forklift, forkliftElectric, tractor, combine, excavator, wheelLoader, backhoeLoader, dozer, grader,
  roller, skidSteer, telehandler, dumpTruck, crane, compressor, drillRig,
  dieselEngine, sysFuel, sysCooling, sysLubrication, sysAir, sysHydraulic, sysElectrical, sysPowertrain, clutchPack, alternator,
];
