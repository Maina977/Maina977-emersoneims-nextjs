import { ToolAppShell } from '@/components/tools/ToolAppShell';
import FaultCodeReference from '@/components/solar/FaultCodeReference';
import FaultCodesTool from './FaultCodesTool';

// Server component (2026-12-16): the search tool is a client island; the reference (how to read,
// clear and fix codes, drawings, verified code tables) is server-rendered so every reader and
// search engine gets it without running the tool.
export default function SolarFaultCodesPage() {
  return (
    <ToolAppShell label="solar-genius-pro-fault-codes">
      <FaultCodesTool />
      <FaultCodeReference />
    </ToolAppShell>
  );
}
