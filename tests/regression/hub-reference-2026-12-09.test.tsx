/**
 * Repair-hub references, batch 2 (2026-12-09). Expected numbers worked by hand:
 *  n = 120 f / p: 120 x 50 / 4 = 1500 rpm; 120 x 50 / 2 = 3000 rpm. Slip at 1460 rpm: 40 / 1500 = 2.667 %.
 *  P = 1000 x 9.81 x (10/3600) x 50 = 1362.5 W; / 0.6 = 2270.83 W.
 *  Affinity 2900 -> 2400 (r = 0.827586): Q 8.276 m3/h, H 50 x 0.684899 = 34.245 m, P 2270.83 x 0.566813 = 1287.14 W.
 *  Voc = 49.5 x (1 + (-0.0027)(10 - 25)) = 49.5 x 1.0405 = 51.505 V; x 12 = 618.06 V.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { syncSpeed, hydraulicPowerW, affinity, vocAtTemp } from '@/lib/repair-centre/powerCalcs';
import HubReference, { EX, HUB_REFERENCE_SLUGS, hasHubReference } from '@/components/repair-centre/reference/HubReference';

describe('hub calculations (hand-checked)', () => {
  it('synchronous speed', () => { expect(syncSpeed(50, 4)).toBe(1500); expect(syncSpeed(50, 2)).toBe(3000); expect(syncSpeed(60, 4)).toBe(1800); });
  it('slip', () => expect(EX.slip).toBeCloseTo(2.667, 3));
  it('hydraulic and shaft power', () => { expect(hydraulicPowerW(10, 50)).toBeCloseTo(1362.5, 6); expect(EX.shaft).toBeCloseTo(2270.83, 2); });
  it('affinity laws', () => {
    const a = affinity(10, 50, 2270.8333, 2900, 2400);
    expect(a.q).toBeCloseTo(8.276, 3); expect(a.h).toBeCloseTo(34.245, 3); expect(a.p).toBeCloseTo(1287.14, 1);
  });
  it('cold Voc', () => { expect(vocAtTemp(49.5, -0.27, 10)).toBeCloseTo(51.505, 3); expect(EX.voc * 12).toBeCloseTo(618.06, 2); });
});

const html = (hub: (typeof HUB_REFERENCE_SLUGS)[number]) => renderToStaticMarkup(<HubReference hub={hub} />);
const FIGS: Record<string, number> = { safety: 2, 'testing-tools': 2 };

describe('rendered hub references', () => {
  it('covers the twelve hubs and not the three with their own references', () => {
    expect(HUB_REFERENCE_SLUGS.length).toBe(12);
    for (const s of ['ups', 'inverters', 'ats-changeover']) expect(hasHubReference(s)).toBe(false);
  });
  for (const hub of HUB_REFERENCE_SLUGS) {
    it(`${hub}: figures with titles, anchors resolve, no prices`, () => {
      const h = html(hub);
      const figs = (h.match(/<figure/g) || []).length;
      expect(figs).toBe(FIGS[hub] ?? 3);
      expect((h.match(/role="img"/g) || []).length).toBe(figs);
      const anchors = [...h.matchAll(/href="#([a-z0-9-]+)"/g)].map((m) => m[1]);
      expect(anchors.length).toBeGreaterThan(1);
      for (const a of anchors) expect(h).toContain(`id="${a}"`);
      expect(h).not.toMatch(/KES ?\d/);
      const ids = [...h.matchAll(/<figure[^>]*id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
    });
  }
  it('worked examples print the hand-checked values', () => {
    expect(html('generators')).toContain('1,500 rpm');
    expect(html('motors')).toContain('2.67 %');
    const p = html('pumps');
    expect(p).toContain('1,362.5 W'); expect(p).toContain('2,270.8 W'); expect(p).toContain('8.28 m³/h'); expect(p).toContain('34.24 m'); expect(p).toContain('1,287.1 W');
    const s = html('solar');
    expect(s).toContain('51.5 V'); expect(s).toContain('618.1 V');
  });
  it('J1939 field widths are the standard ones', () => {
    const h = html('fault-codes');
    expect(h).toContain('19 bits'); expect(h).toContain('5 bits'); expect(h).toContain('7 bits'); expect(h).toContain('1 bit<');
  });
});
