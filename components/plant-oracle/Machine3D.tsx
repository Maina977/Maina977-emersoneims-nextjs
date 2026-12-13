'use client';

/**
 * Plant Oracle 3D drawings: the shared viewer with the plant machine and system models.
 */
import Viewer3D from '@/components/three/Viewer3D';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';

export default function Machine3D({ initial = 'forklift' }: { initial?: string }) {
  return <Viewer3D entries={MODEL_ENTRIES} initial={initial} />;
}
