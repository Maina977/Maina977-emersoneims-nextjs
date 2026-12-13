'use client';
import Viewer3D from '@/components/three/Viewer3D';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';

const GROUPS = { machine: 'Boats', system: 'Engines and systems', menu: 'Boat or system' };

export default function Marine3D({ initial = 'sailing-yacht' }: { initial?: string }) {
  return <Viewer3D entries={MARINE_ENTRIES} initial={initial} groups={GROUPS} />;
}
