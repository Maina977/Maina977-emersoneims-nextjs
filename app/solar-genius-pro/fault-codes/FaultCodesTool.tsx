'use client';

import { resilient } from '@/lib/loading/ResilientModule';

// Retry, slow note + Reload, and Try again (lib/loading, 2026-11-21). Client-only search tool;
// the teaching reference below it is server-rendered (components/solar/FaultCodeReference).
const FaultCodesPage = resilient(
  () => import('@/components/solar-modules/crc/src/pages/FaultCodesPage'),
  { name: 'Solar Fault Codes AI' }
);

export default function FaultCodesTool() {
  return <FaultCodesPage />;
}
