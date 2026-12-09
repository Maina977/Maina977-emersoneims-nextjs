/**
 * Page-depth batch 3 (2026-12-10): drawings on service, pricing and maintenance-hub pages.
 * Checks every mapped page gets a known topic, every topic renders titled figures with unique ids, and the drawings
 * carry no prices. Stated facts in the new captions are pinned so they cannot drift.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PageVisuals, { SERVICE_TOPIC, PRICING_TOPIC, MAINTENANCE_TOPIC, type VisualTopic } from '@/components/repair-centre/reference/PageVisuals';

const topics = new Set<VisualTopic>([...Object.values(SERVICE_TOPIC), ...Object.values(PRICING_TOPIC), ...Object.values(MAINTENANCE_TOPIC)]);
const html = (t: VisualTopic) => renderToStaticMarkup(<PageVisuals topic={t} />);

describe('page visuals', () => {
  it('maps the thin pages found by the 2026-12-09 inventory', () => {
    for (const s of ['air-conditioning', 'borehole-drilling', 'cctv-installation', 'electric-fencing', 'plumbing', 'solar-inverters', 'generator-repairs', 'motor-rewinding', 'hospital-incinerators']) expect(SERVICE_TOPIC[s]).toBeTruthy();
    expect(Object.keys(PRICING_TOPIC).length).toBe(10);
    expect(Object.keys(MAINTENANCE_TOPIC).length).toBe(11);
  });
  for (const t of topics) {
    it(`${t}: titled figures, unique ids, no prices`, () => {
      const h = html(t);
      const figs = (h.match(/<figure/g) || []).length;
      expect(figs).toBeGreaterThan(0);
      expect((h.match(/<svg[^>]*role="img"/g) || []).length).toBe(figs);
      const ids = [...h.matchAll(/<figure[^>]*id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(h).not.toMatch(/KES ?\d/);
    });
  }
  it('renders nothing for an unmapped page', () => {
    expect(renderToStaticMarkup(<PageVisuals topic={undefined} />)).toBe('');
  });
  it('pins the stated facts in the new captions', () => {
    const cctv = html('cctv');
    expect(cctv).toContain('802.3af supplies up to 15.4 W'); expect(cctv).toContain('802.3at up to 30 W'); expect(cctv).toContain('limited to 100 m');
    const inc = html('incinerators');
    expect(inc).toContain('at least 850 °C for at least two seconds'); expect(inc).toContain('1100 °C'); expect(inc).toContain('2010/75/EU');
    expect(html('fencing')).toContain('IEC 60335-2-76');
    expect(html('borehole')).toContain('Water Resources Authority');
  });
});
