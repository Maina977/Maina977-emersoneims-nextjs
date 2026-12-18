import type { Metadata } from 'next';
import { ToolAppShell } from '@/components/tools/ToolAppShell';
import ShaoanPumpInverterGuide from '@/components/solar/ShaoanPumpInverterGuide';

// SHAOAN solar pump inverter fault codes (2026-12-18, owner request). Server component with its own canonical:
// the parent fault-codes layout sets the fault-codes canonical, which this page must not inherit.
export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/solar-genius-pro/fault-codes/shaoan-pump-inverter' },
  // Root layout appends " | EmersonEIMS Kenya" — keep this <= 45 characters.
  title: 'SHAOAN Solar Pump Inverter Fault Codes',
  description:
    'Every SHAOAN solar pump inverter alarm and fault code (A.SLP, A.LLd, Err01-Err42) from the maker\'s manual: meaning, fix, how to erase it, IGBT replacement and a simulator.',
};

export default function ShaoanPumpInverterPage() {
  return (
    <ToolAppShell label="solar-genius-pro-fault-codes-shaoan">
      <ShaoanPumpInverterGuide />
    </ToolAppShell>
  );
}
