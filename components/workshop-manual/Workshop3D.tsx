'use client';

/**
 * 3D viewer for the Generator Oracle Workshop Manual (2026-12-13): the engine, alternator and
 * engine-system models from the shared 3D library, each with its strip-down sequence where it has one.
 */
import Viewer3D from '@/components/three/Viewer3D';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import { GENERATOR_MODEL_IDS } from '@/lib/workshop-manual/viewerModels';
const ENTRIES = GENERATOR_MODEL_IDS.map((id) => MODEL_ENTRIES.find((m) => m.id === id)!);
const GROUPS = { machine: 'Machines', system: 'Engine, alternator and systems', menu: 'Engine, alternator or system' };

export default function Workshop3D({ initial = 'diesel-engine' }: { initial?: string }) {
  return <Viewer3D entries={ENTRIES} initial={initial} groups={GROUPS} />;
}
