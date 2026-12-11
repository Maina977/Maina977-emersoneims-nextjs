/**
 * 2026-12-11: the Organization JSON-LD told Google the sales line was
 * toll-free and that the business works in 11 languages. Neither is true:
 * +254 768 860 665 is an ordinary mobile number, and the site has served
 * English only since the language switcher was removed on 2026-07-31.
 */
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { OrganizationSchema } from '@/components/seo/StructuredData';

const schemaJson = () => {
  const { container } = render(<OrganizationSchema />);
  const s = container.querySelector('script[type="application/ld+json"]');
  expect(s).not.toBeNull();
  return JSON.parse(s!.textContent || '{}');
};

describe('Organization JSON-LD truth', () => {
  it('does not claim a toll-free line', () => {
    const j = schemaJson();
    expect(JSON.stringify(j)).not.toContain('TollFree');
    expect(j.contactPoint[0].telephone).toBe('+254768860665');
  });

  it('declares only English and Swahili', () => {
    const j = schemaJson();
    expect(j.knowsLanguage).toEqual(['en', 'sw']);
    for (const cp of j.contactPoint) expect(cp.availableLanguage).toEqual(['en', 'sw']);
  });
});
