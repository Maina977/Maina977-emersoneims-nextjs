/**
 * r45 preview (2026-12-16) found id="industry-engineering" twice on industry pages that have both the engineering
 * deep-dive and the r45 drawing sheets. Element ids must be unique on a page; the drawings now use industry-drawings.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

describe('industry page section ids are unique', () => {
  it('deep-dive keeps industry-engineering; the drawing sheets use industry-drawings', () => {
    const page = readFileSync('app/industries/[industry]/page.tsx', 'utf8');
    const deep = readFileSync('components/industries/IndustryDeepDive.tsx', 'utf8');
    expect(deep).toContain('id="industry-engineering"');
    expect(page).toContain('<SheetSection id="industry-drawings"');
    expect(page).not.toContain('id="industry-engineering"');
  });
});
