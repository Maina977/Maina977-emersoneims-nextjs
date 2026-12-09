/**
 * ATS / changeover and distribution-board references (2026-12-09). Every expected number below was worked by hand:
 * I = S / (sqrt(3) x 400), sqrt(3) x 400 = 692.820 V.
 *   20 kVA  -> 28.87 A  -> 40 A       30 kVA  -> 43.30 A  -> 63 A       60 kVA  -> 86.60 A  -> 100 A
 *   100 kVA -> 144.34 A -> 160 A      150 kVA -> 216.51 A -> 250 A      250 kVA -> 360.84 A -> 400 A
 *   350 kVA -> 505.18 A -> 630 A      500 kVA -> 721.69 A -> 800 A      750 kVA -> 1082.53 A -> 1250 A
 *   1000 kVA -> 1443.38 A -> 1600 A
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { atsRow, nextAtsRating } from '@/lib/repair-centre/powerCalcs';
import { AtsReference, AtsServiceVisuals, AtsPricingVisuals, DbReference, ATS_SIZE_ROWS } from '@/components/repair-centre/reference/SwitchingReference';

const HAND: [number, number, number][] = [
  [20, 28.87, 40], [30, 43.3, 63], [60, 86.6, 100], [100, 144.34, 160], [150, 216.51, 250],
  [250, 360.84, 400], [350, 505.18, 630], [500, 721.69, 800], [750, 1082.53, 1250], [1000, 1443.38, 1600],
];

describe('ATS sizing (hand-checked)', () => {
  for (const [kva, amps, frame] of HAND) {
    it(`${kva} kVA at 400 V -> ${amps} A -> ${frame} A`, () => {
      const r = atsRow(kva);
      expect(r.amps).toBeCloseTo(amps, 2);
      expect(r.frame).toBe(frame);
    });
  }
  it('the page rows are exactly the hand-checked set', () => {
    expect(ATS_SIZE_ROWS.map((r) => [r.kva, r.frame])).toEqual(HAND.map(([k, , f]) => [k, f]));
  });
  it('rating lookup edges', () => {
    expect(nextAtsRating(160)).toBe(160);
    expect(nextAtsRating(160.01)).toBe(200);
    expect(nextAtsRating(5000)).toBeNull();
  });
});

const html = (el: JSX.Element) => renderToStaticMarkup(el);
const figs = (h: string) => (h.match(/<figure/g) || []).length;
const titled = (h: string) => (h.match(/<svg[^>]*role="img"[^>]*>\s*<title/g) || []).length;

describe('rendered references', () => {
  it('hub reference: 9 titled figures, worked example and no prices', () => {
    const h = html(<AtsReference />);
    expect(figs(h)).toBe(9);
    expect(titled(h)).toBe(9);
    expect(h).toContain('144.34 A');
    expect(h).toContain('next rating up in a typical range is 160 A');
    expect(h).not.toMatch(/KES ?\d/);
    for (const a of ['ats-not-changing-over', 'ats-will-not-return-to-mains', 'ats-contactor-interlock-faults', 'ats-position-indication-auxiliary-contacts']) {
      expect(h).toContain(`/repair-centre/ats-changeover/${a}`);
    }
  });
  it('contents anchors all resolve to headings', () => {
    for (const h of [html(<AtsReference />), html(<DbReference />)]) {
      const anchors = [...h.matchAll(/href="#([a-z-]+)"/g)].map((m) => m[1]);
      expect(anchors.length).toBeGreaterThan(5);
      for (const a of anchors) expect(h).toContain(`id="${a}"`);
    }
  });
  it('service and pricing subsets', () => {
    expect(figs(html(<AtsServiceVisuals />))).toBe(5);
    const p = html(<AtsPricingVisuals />);
    expect(figs(p)).toBe(2);
    expect(p).not.toMatch(/KES ?\d/);
  });
  it('distribution boards: 4 figures and the IEC 60898-1 bands', () => {
    const h = html(<DbReference />);
    expect(figs(h)).toBe(4);
    expect(h).toContain('3 – 5 × In');
    expect(h).toContain('5 – 10 × In');
    expect(h).toContain('10 – 20 × In');
    expect(h).toContain('30 mA');
  });
  it('figure ids are unique across one page', () => {
    const h = html(<AtsReference />);
    const ids = [...h.matchAll(/<figure[^>]*id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
