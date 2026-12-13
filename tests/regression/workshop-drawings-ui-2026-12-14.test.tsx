// @vitest-environment jsdom
/**
 * Drawings gallery renders one figure per drawing for the Oracle, each with alt text, its drawing
 * number, a full-size link and a PNG link (2026-12-14 PNG copies); procedure drawings are links too.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import DrawingsGallery from '@/components/workshop-manual/DrawingsGallery';
import { drawingsFor } from '@/lib/workshop-manual/drawings';

afterEach(() => cleanup());

describe('DrawingsGallery', () => {
  it.each(['plant', 'generator', 'marine'] as const)('%s: every drawing shown with alt, number and a full-size link', (family) => {
    const { container } = render(<DrawingsGallery family={family} />);
    const list = drawingsFor(family);
    const figs = container.querySelectorAll('[data-drawing]');
    expect(figs.length).toBe(list.length);
    list.forEach((d, i) => {
      const f = figs[i];
      expect(f.getAttribute('data-drawing')).toBe(d.id);
      const img = f.querySelector('img')!;
      expect(img.getAttribute('src')).toBe(d.src);
      expect(img.getAttribute('alt')).toBe(d.alt);
      expect(img.getAttribute('loading')).toBe('lazy');
      const links = [...f.querySelectorAll('a')];
      expect(links.length).toBe(3);
      expect(links.map((a) => a.getAttribute('href'))).toEqual([d.src, d.src, d.src.replace(/\.svg$/, '.png')]);
      for (const a of links) {
        expect(a.getAttribute('target')).toBe('_blank');
        expect(a.getAttribute('rel')).toBe('noopener');
      }
      expect(f.textContent).toContain(`(${d.no})`);
    });
    expect(container.querySelector(`[data-drawings-gallery="${family}"]`)).toBeTruthy();
  });
});
