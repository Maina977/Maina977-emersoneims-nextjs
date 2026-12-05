import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KENYA_LOCATIONS } from '@/lib/data/kenya-locations';
import { SERVICE_REGIONS, countiesInRegion, serviceRegionForCounty } from '@/lib/business/serviceNetwork';

/*
 * Owner confirmed the county-to-workshop table on 2026-12-05. The /kenya index
 * must group counties by that table (one source: lib/business/serviceNetwork.ts),
 * so the index and each county page name the same workshop.
 */
const page = readFileSync(join(process.cwd(), 'app/kenya/page.tsx'), 'utf8');

describe('/kenya groups counties by the confirmed mobile-workshop table', () => {
  it('no longer uses the "Nairobi Metropolitan" grouping', () => {
    expect(page).not.toMatch(/'Nairobi Metropolitan'\s*:/);
  });

  it('derives its groups from serviceNetwork', () => {
    expect(page).toMatch(/from '@\/lib\/business\/serviceNetwork'/);
    expect(page).toMatch(/countiesInRegion\(r\)/);
  });

  it('every one of the 47 counties sits in exactly one workshop region', () => {
    const all = SERVICE_REGIONS.flatMap((r) => countiesInRegion(r));
    expect(new Set(all).size).toBe(all.length);
    for (const c of KENYA_LOCATIONS) expect(serviceRegionForCounty(c.slug), c.slug).toBeDefined();
  });

  it('the owner-confirmed edge counties', () => {
    expect(serviceRegionForCounty('kiambu')).toBe('Central');
    expect(serviceRegionForCounty('machakos')).toBe('Eastern');
    expect(serviceRegionForCounty('kajiado')).toBe('Rift Valley');
    expect(serviceRegionForCounty('laikipia')).toBe('Rift Valley');
  });
});
