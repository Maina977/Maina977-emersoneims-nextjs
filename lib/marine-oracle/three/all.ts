/**
 * Every Marine Oracle 3D model, for the server-rendered parts lists and the tests.
 * The browser never imports this file: it loads one model at a time through loaders.ts.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { sailingYacht } from './models/sailing-yacht';
import { catamaran } from './models/catamaran';
import { sportFisher } from './models/sport-fisher';
import { centreConsole } from './models/centre-console';
import { motorYacht } from './models/motor-yacht';
import { dhow } from './models/dhow';
import { outboard } from './models/outboard';
import { marineDiesel } from './models/marine-diesel';
import { saildrive } from './models/saildrive';
import { sterndrive } from './models/sterndrive';
import { marineGenerator } from './models/marine-generator';
import { boatElectrical } from './models/boat-electrical';
import { bilgeSeacocks } from './models/bilge-seacocks';

export const MARINE_MODELS: readonly Model3D[] = [
  sailingYacht, catamaran, sportFisher, centreConsole, motorYacht, dhow, outboard, marineDiesel, saildrive, sterndrive, marineGenerator, boatElectrical, bilgeSeacocks,
];
