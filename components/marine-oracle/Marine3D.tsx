'use client';
import Viewer3D from '@/components/three/Viewer3D';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import { MARINE_SHARED_IDS } from '@/lib/workshop-manual/viewerModels';

/** Engine-system models shared with the Plant Oracle (2026-12-13, Workshop Manual): the same diesel, wet clutch and alternator work applies on boats. */
const MARINE_VIEWER_ENTRIES = [...MARINE_ENTRIES, ...MARINE_SHARED_IDS.map((id) => MODEL_ENTRIES.find((m) => m.id === id)!)];

const GROUPS = { machine: 'Boats', system: 'Engines and systems', menu: 'Boat or system' };

export default function Marine3D({ initial = 'sailing-yacht' }: { initial?: string }) {
  return <Viewer3D entries={MARINE_VIEWER_ENTRIES} initial={initial} groups={GROUPS} />;
}
