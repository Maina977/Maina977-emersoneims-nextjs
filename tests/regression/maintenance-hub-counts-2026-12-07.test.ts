/**
 * Site truth audit 2026-12-07 (r14). The /maintenance-hub index cards and the motors/HVAC stat tiles showed counts
 * ("35K+", "28K+", "850+", "200+") that the data does not hold. These tests count what each hub actually holds
 * and check that every card claims no more than that.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import * as motors from '@/lib/maintenance-hub/motors-bible';
import * as hvac from '@/lib/maintenance-hub/hvac-bible';
import * as electrical from '@/lib/maintenance-hub/electrical-bible';
import * as borehole from '@/lib/maintenance-hub/borehole-bible';
import * as welding from '@/lib/maintenance-hub/welding-bible';
import * as incinerators from '@/lib/maintenance-hub/incinerators-bible';
import * as fabrication from '@/lib/maintenance-hub/fabrication-bible';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/** Number of entries in a top-level `const NAME = [ ... ];` array in a page file (counts `code: '` keys). */
function localCodes(file: string, name: string): number {
  const src = read(file);
  const start = src.indexOf(`const ${name} = [`);
  if (start < 0) return 0;
  const end = src.indexOf('\n];', start);
  return (src.slice(start, end).match(/\bcode:\s*['"`]/g) || []).length;
}

function arraysOf(mod: Record<string, unknown>, re: RegExp): number {
  return Object.entries(mod)
    .filter(([k, v]) => re.test(k) && Array.isArray(v))
    .reduce((n, [, v]) => n + (v as unknown[]).length, 0);
}

const counts = {
  motors: arraysOf(motors, /FAULT_CODES$/) + localCodes('app/maintenance-hub/motors/page.tsx', 'MOTOR_FAULT_CODES'),
  hvac: arraysOf(hvac, /FAULT_CODES$/) + localCodes('app/maintenance-hub/hvac/page.tsx', 'HVAC_FAULT_CODES'),
  electrical: localCodes('app/maintenance-hub/electrical/page.tsx', 'ELECTRICAL_FAULT_CODES'),
  borehole: localCodes('app/maintenance-hub/borehole/page.tsx', 'BOREHOLE_FAULT_CODES'),
  welding: localCodes('app/maintenance-hub/welding/page.tsx', 'WELDING_DEFECTS'),
  incinerators: localCodes('app/maintenance-hub/incinerators/page.tsx', 'INCINERATOR_FAULTS'),
  fabrication: localCodes('app/maintenance-hub/fabrication/page.tsx', 'FABRICATION_FAULTS'),
};
// Imported so the hub data modules are type-checked with this test; their counts above come from the same files.
void electrical; void borehole; void incinerators; void welding; void fabrication;

describe('maintenance hub counts are true (r14, 2026-12-07)', () => {
  it('prints the real counts', () => {
    console.log('HUB COUNTS', JSON.stringify(counts));
    expect(counts.motors).toBeGreaterThan(0);
  });

  it('motors and HVAC stat tiles are computed, not hard-coded', () => {
    for (const f of ['app/maintenance-hub/motors/page.tsx', 'app/maintenance-hub/hvac/page.tsx']) {
      const src = read(f);
      expect(src).not.toMatch(/value: '(35K\+|28K\+|850\+)'/);
      expect(src).toMatch(/label: 'Fault Codes', value: String\(ALL_FAULT_CODES\.length\)/);
    }
  });

  it('no index card claims more than its hub holds', () => {
    const src = read('app/maintenance-hub/page.tsx');
    const cards = [...src.matchAll(/href: '\/maintenance-hub\/([a-z-]+)'[\s\S]*?stats: \{ value: '([^']*)'/g)];
    for (const [, hub, value] of cards) {
      const n = Number(value.replace(/[^0-9]/g, ''));
      if (!(hub in counts) || !value) continue;
      expect(n, `${hub} card says ${value}`).toBeLessThanOrEqual(counts[hub as keyof typeof counts]);
    }
  });
});
