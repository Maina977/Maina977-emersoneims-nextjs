import { describe, it, expect } from 'vitest';
import {
  RESOLUTIONS, SENSORS, DORI_PPM, hfovFromLens, focalFromHfov, sceneWidthM, pixelDensity, maxDistanceForPpm,
  focalForPpm, vfovFromHfov, tiltDeg, blindZoneM, doriLevelAt, lensAdvice, analyseCamera,
} from '@/lib/security/cameraOptics';

describe('camera optics: constants', () => {
  it('typical horizontal pixels and approximate sensor widths', () => {
    expect([RESOLUTIONS['2MP'].hPx, RESOLUTIONS['4MP'].hPx, RESOLUTIONS['5MP'].hPx, RESOLUTIONS['8MP'].hPx]).toEqual([1920, 2560, 2880, 3840]);
    expect(SENSORS['1/3'].widthMm).toBe(4.8);
    expect(SENSORS['1/1.8'].widthMm).toBe(7.18);
    expect(DORI_PPM.map((d) => d.ppm)).toEqual([250, 125, 62.5, 25]);
  });
});

describe('camera optics: geometry', () => {
  it('HFOV = 2·atan(w/2f): 4.8 mm sensor, 2.4 mm lens → 90°', () => {
    expect(hfovFromLens(4.8, 2.4)).toBeCloseTo(90, 9);
    expect(focalFromHfov(4.8, 90)).toBeCloseTo(2.4, 9);
  });
  it('scene width and pixel density: 90° at 10 m is 20 m wide; 2560 px → 128 px/m', () => {
    expect(sceneWidthM(90, 10)).toBeCloseTo(20, 9);
    expect(pixelDensity(2560, 90, 10)).toBeCloseTo(128, 9);
    expect(doriLevelAt(128)?.level).toBe('recognise');
    expect(doriLevelAt(10)).toBeNull();
  });
  it('max DORI distance is the inverse of pixel density', () => {
    const d = maxDistanceForPpm(2560, 90, 250);
    expect(d).toBeCloseTo(5.12, 9);
    expect(pixelDensity(2560, 90, d)).toBeCloseTo(250, 9);
  });
  it('focal for a density: f = w·d·ppm/Hres, consistent with the HFOV formula', () => {
    const f = focalForPpm(5.12, 12, 250, 2560);
    expect(f).toBeCloseTo(6, 9);
    expect(pixelDensity(2560, hfovFromLens(5.12, f), 12)).toBeCloseTo(250, 9);
  });
  it('VFOV for 16:9 and tilt to a 1.6 m target', () => {
    expect(vfovFromHfov(90)).toBeCloseTo(2 * Math.atan(9 / 16) * 180 / Math.PI, 9);
    expect(tiltDeg(4.6, 3)).toBeCloseTo(45, 9);
    expect(tiltDeg(1.6, 10)).toBe(0);
  });
  it('blind zone: 3 m mast, lower edge 45° below horizontal → 3 m', () => {
    expect(blindZoneM(3, 30, 30)).toBeCloseTo(3, 9);
    expect(blindZoneM(3, 80, 30)).toBe(0);
    expect(blindZoneM(3, -20, 30)).toBe(Infinity);
  });
  it('lens advice picks the next common lens', () => {
    expect(lensAdvice(6)).toBe('6–8 mm');
    expect(lensAdvice(2)).toMatch(/2\.8/);
    expect(lensAdvice(20)).toMatch(/varifocal/);
  });
});

describe('camera optics: analyseCamera', () => {
  it('4 MP, 1/2.8", 2.8 mm at 12 m observes but cannot identify; recommends 6–8 mm', () => {
    const r = analyseCamera({ resolution: '4MP', sensor: '1/2.8', fovMode: 'lens', focalMm: 2.8, mountHeightM: 3, targetDistanceM: 12 });
    expect(r.hfovDeg).toBeCloseTo(84.9, 1);
    expect(r.ppm).toBeGreaterThan(62.5);
    expect(r.ppm).toBeLessThan(125);
    expect(r.level).toBe('observe');
    expect(r.focalForIdentifyMm).toBeCloseTo(6, 6);
    expect(r.guidance[0]).toMatch(/At 12 m a 4 MP camera with a 2\.8 mm lens/);
    expect(r.guidance[0]).toMatch(/not recognise or identify/);
    expect(r.guidance[0]).toMatch(/6–8 mm/);
    expect(r.tiltDeg).toBeCloseTo(Math.atan(1.4 / 12) * 180 / Math.PI, 9);
    expect(r.dori.map((d) => d.label)).toEqual(['Identify', 'Recognise', 'Observe', 'Detect']);
    expect(r.dori[0].maxDistanceM).toBeLessThan(r.dori[3].maxDistanceM);
  });
  it('HFOV mode uses the entered angle', () => {
    const r = analyseCamera({ resolution: '8MP', sensor: '1/1.8', fovMode: 'hfov', hfovDeg: 30, mountHeightM: 2.8, targetDistanceM: 5 });
    expect(r.hfovDeg).toBe(30);
    expect(r.level).toBe('identify');
    expect(r.guidance[0]).toMatch(/identify a face/);
  });
  it('every number is finite for ordinary inputs (blind zone may be infinite only when aimed upwards)', () => {
    const r = analyseCamera({ resolution: '2MP', sensor: '1/3', fovMode: 'lens', focalMm: 4, mountHeightM: 3, targetDistanceM: 8 });
    for (const k of ['hfovDeg', 'vfovDeg', 'focalMm', 'sceneWidthM', 'ppm', 'tiltDeg', 'blindZoneM', 'focalForIdentifyMm'] as const) {
      expect(Number.isFinite(r[k]), k).toBe(true);
    }
  });
  it('rejects negative inputs', () => {
    expect(() => analyseCamera({ resolution: '4MP', sensor: '1/3', fovMode: 'lens', focalMm: 4, mountHeightM: -1, targetDistanceM: 8 })).toThrow(RangeError);
  });
});
