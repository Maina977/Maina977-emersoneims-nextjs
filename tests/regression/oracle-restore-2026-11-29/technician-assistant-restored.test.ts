/** P3 Technician Assistant (withdrawn 2026-11-25): restored as the guarded Diagnostic Assistant; the old panel stays unimported. */
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';

describe('Tools > Assistant', () => {
  const src = fs.readFileSync('components/generator-oracle/GeneratorOracleModule.tsx', 'utf8');
  it('renders the guarded assistant when restored and the management notice when the kill switch is off', () => {
    expect(src).toMatch(/function TechnicianAssistantPanel\(\) \{\s*\n\s*const restoredOn = useRestoredSurfaces\(\);\s*\n\s*if \(restoredOn\) return <DiagnosticAssistantPanel mode="symptoms" \/>;/);
    expect(src).toContain('{TECHNICIAN_ASSISTANT_UNAVAILABLE}');
  });
  it('the old Technician Assistant panel is still not imported', () => {
    expect(src).not.toMatch(/panels\/TechnicianAssistantPanel['"]/);
  });
});
