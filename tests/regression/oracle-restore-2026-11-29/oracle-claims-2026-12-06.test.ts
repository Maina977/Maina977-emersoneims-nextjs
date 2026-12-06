/**
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md): O2 counts, O3 parts/M-Pesa,
 * O4 "likely causes" / "brand-specific", D1 hand-written alarms never presented as verified coverage.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { buildHealthReport } from '@/lib/generator-oracle/server/faultIndex';
import { CITED_COUNTS } from '@/lib/generator-oracle/safety/citedCodes';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';

const read = (p: string) => fs.readFileSync(p, 'utf8');
const stripComments = (s: string) => s.replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('O2/D1: only cited counts are shown', () => {
  it('the health report carries the cited counts (137 SPNs, 23 FMIs, 4 OEM alarms at the time of the audit)', () => {
    const h = buildHealthReport();
    expect(h.totals.citedSpns).toBe(CITED_COUNTS.spn);
    expect(h.totals.citedFmis).toBe(CITED_COUNTS.fmi);
    expect(h.totals.citedControllerAlarms).toBe(CITED_COUNTS.alarms);
    expect(CITED_COUNTS.alarms).toBeLessThan(h.totals.controllerAlarms);
    expect(h.notes.join(' ')).toMatch(/not verified against manufacturer documents, are not served as code meanings/);
  });
  it('the loading screen, status banner and showcase render cited counts, never the hand-written alarm row count', () => {
    for (const f of ['app/generator-oracle/page.tsx', 'components/generator-oracle/LiveBackendStatus.tsx', 'components/sections/GeneratorOracleShowcase.tsx']) {
      const code = stripComments(read(f));
      expect(code, f).not.toMatch(/totals\.controllerAlarms|stats\.controllerAlarms|totals\.j1939Codes|stats\.j1939Codes|totals\.faultCodes\)\} searchable/);
      expect(code, f).toMatch(/cited/i);
    }
  });
});

describe('O3/O4: claims match what is served', () => {
  it('the Parts tab no longer claims live stock or M-Pesa checkout', () => {
    const m = stripComments(read('components/generator-oracle/GeneratorOracleModule.tsx'));
    expect(m).not.toMatch(/live stock, M-Pesa checkout/);
    expect(m).toMatch(/Online checkout is not active/);
  });
  it('the B2B bands do not promise likely causes or brand-specific guidance', () => {
    const t = JSON.stringify([B2B_PROFILES.generatorOracle, B2B_PROFILES.faults]);
    expect(t).not.toMatch(/likely causes|brand-specific/i);
    expect(t).toMatch(/cited/);
  });
  it('the AI-tools copy and the parts copy match', () => {
    const c = read('components/seo/ToolSeoContent.tsx');
    expect(c).not.toMatch(/'Generator Oracle — brand-specific/);
    expect(c).not.toMatch(/M-Pesa Checkout|with M-Pesa payment/);
  });
});
