import type { Metadata } from 'next';
import { ToolAppShell } from '@/components/tools/ToolAppShell';
import MustInverterGuide from '@/components/solar/MustInverterGuide';

// MUST inverter fault codes (2026-12-16, owner request). Server component with its own canonical: the parent
// fault-codes layout sets the fault-codes canonical, which this page must not inherit.
export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/solar-genius-pro/fault-codes/must-inverter' },
  // Root layout appends " | EmersonEIMS Kenya" — keep this <= 45 characters.
  title: 'MUST Inverter Fault Codes: Fix and Clear',
  description:
    'Every MUST inverter fault and warning code (PV18, PV1800, PH1800, PV1900, EP2000, PV3300) from the manuals: meaning, fix, how to clear it, settings and a simulator.',
};

export default function MustInverterPage() {
  return (
    <ToolAppShell label="solar-genius-pro-fault-codes-must">
      <MustInverterGuide />
    </ToolAppShell>
  );
}
