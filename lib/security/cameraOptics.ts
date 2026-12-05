/**
 * CCTV camera optics for positioning (2026-12-05): field of view, pixel density, DORI ranges,
 * tilt, vertical field of view and blind zone. Pure functions, no I/O.
 *
 * Estimates for planning only: real lenses have distortion and tolerances, sensors differ by
 * model, and every camera position is confirmed on a site survey.
 *
 * Pixel-density thresholds are the DORI values of IEC 62676-4 (video surveillance systems,
 * application guidelines): Detect 25 px/m, Observe 62.5 px/m, Recognise 125 px/m, Identify 250 px/m.
 */

/** Typical horizontal × vertical pixel counts by resolution class (16:9 streams). */
export const RESOLUTIONS: Record<string, { hPx: number; vPx: number; label: string }> = {
  '2MP': { hPx: 1920, vPx: 1080, label: '2 MP (typically 1920 px wide)' },
  '4MP': { hPx: 2560, vPx: 1440, label: '4 MP (typically 2560 px wide)' },
  '5MP': { hPx: 2880, vPx: 1620, label: '5 MP (typically 2880 px wide)' },
  '8MP': { hPx: 3840, vPx: 2160, label: '8 MP / 4K (typically 3840 px wide)' },
};

/** Approximate active sensor width, mm, by optical format. */
export const SENSORS: Record<string, { widthMm: number; label: string }> = {
  '1/3': { widthMm: 4.8, label: '1/3″ (approx. 4.8 mm active width)' },
  '1/2.9': { widthMm: 4.96, label: '1/2.9″ (approx. 4.96 mm active width)' },
  '1/2.8': { widthMm: 5.12, label: '1/2.8″ (approx. 5.12 mm active width)' },
  '1/2.7': { widthMm: 5.37, label: '1/2.7″ (approx. 5.37 mm active width)' },
  '1/1.8': { widthMm: 7.18, label: '1/1.8″ (approx. 7.18 mm active width)' },
};

export type DoriLevel = 'identify' | 'recognise' | 'observe' | 'detect';

/** IEC 62676-4 DORI pixel densities, px/m, highest first. */
export const DORI_PPM: Array<{ level: DoriLevel; ppm: number; label: string; meaning: string }> = [
  { level: 'identify', ppm: 250, label: 'Identify', meaning: 'identify a person beyond reasonable doubt' },
  { level: 'recognise', ppm: 125, label: 'Recognise', meaning: 'recognise a known person' },
  { level: 'observe', ppm: 62.5, label: 'Observe', meaning: 'see what a person is doing' },
  { level: 'detect', ppm: 25, label: 'Detect', meaning: 'tell that a person is there' },
];

/** Face / target height the camera is aimed at, metres. */
export const DEFAULT_TARGET_HEIGHT_M = 1.6;
/** Person height drawn in the side view, metres. */
export const PERSON_HEIGHT_M = 1.7;
/** Common fixed lens focal lengths, mm. */
export const COMMON_LENSES_MM = [2.8, 3.6, 4, 6, 8, 12];

const DEG = Math.PI / 180;

function num(n: number, name: string, min = 0): number {
  if (!Number.isFinite(n) || n < min) throw new RangeError(`${name} must be a number ≥ ${min}`);
  return n;
}

/** Horizontal field of view, degrees, from sensor width and focal length (thin-lens, no distortion). */
export function hfovFromLens(sensorWidthMm: number, focalMm: number): number {
  num(sensorWidthMm, 'sensor width');
  if (!(focalMm > 0)) throw new RangeError('focal length must be greater than 0');
  return (2 * Math.atan(sensorWidthMm / (2 * focalMm))) / DEG;
}

/** Focal length, mm, that gives a horizontal field of view (inverse of hfovFromLens). */
export function focalFromHfov(sensorWidthMm: number, hfovDeg: number): number {
  return sensorWidthMm / (2 * Math.tan((hfovDeg * DEG) / 2));
}

/** Width of the scene covered at a distance, metres. */
export function sceneWidthM(hfovDeg: number, distanceM: number): number {
  return 2 * distanceM * Math.tan((hfovDeg * DEG) / 2);
}

/** Horizontal pixel density at a distance, px/m. */
export function pixelDensity(hPx: number, hfovDeg: number, distanceM: number): number {
  const w = sceneWidthM(hfovDeg, distanceM);
  return w > 0 ? hPx / w : Infinity;
}

/** Furthest distance at which a pixel density is still reached, metres. */
export function maxDistanceForPpm(hPx: number, hfovDeg: number, ppm: number): number {
  return hPx / (ppm * 2 * Math.tan((hfovDeg * DEG) / 2));
}

/** Focal length, mm, needed for a pixel density at a distance: f = w · d · ppm / Hres. */
export function focalForPpm(sensorWidthMm: number, distanceM: number, ppm: number, hPx: number): number {
  return (sensorWidthMm * distanceM * ppm) / hPx;
}

/** Approximate vertical field of view, degrees, for a 16:9 picture. */
export function vfovFromHfov(hfovDeg: number, aspect = 16 / 9): number {
  return (2 * Math.atan(Math.tan((hfovDeg * DEG) / 2) / aspect)) / DEG;
}

/** Downward tilt, degrees below horizontal, that centres a target height at a distance. */
export function tiltDeg(mountHeightM: number, distanceM: number, targetHeightM = DEFAULT_TARGET_HEIGHT_M): number {
  if (distanceM <= 0) return 90;
  return Math.atan((mountHeightM - targetHeightM) / distanceM) / DEG;
}

/**
 * Ground length in front of the mast that the camera cannot see, metres: from the mast foot to
 * where the lower edge of the vertical field of view meets the ground.
 */
export function blindZoneM(mountHeightM: number, tilt: number, vfovDeg: number): number {
  const lower = tilt + vfovDeg / 2; // degrees below horizontal
  if (mountHeightM <= 0) return 0;
  if (lower >= 90) return 0;
  if (lower <= 0) return Infinity; // lower edge at or above horizontal: never meets the ground
  return mountHeightM / Math.tan(lower * DEG);
}

export function doriLevelAt(ppm: number): (typeof DORI_PPM)[number] | null {
  return DORI_PPM.find((d) => ppm >= d.ppm) ?? null;
}

export interface OpticsInput {
  resolution: keyof typeof RESOLUTIONS | string;
  sensor: keyof typeof SENSORS | string;
  /** 'lens' uses focalMm with the sensor width; 'hfov' uses hfovDeg directly. */
  fovMode: 'lens' | 'hfov';
  focalMm?: number;
  hfovDeg?: number;
  mountHeightM: number;
  targetDistanceM: number;
  targetHeightM?: number;
}

export interface OpticsResult {
  hPx: number;
  sensorWidthMm: number;
  hfovDeg: number;
  vfovDeg: number;
  /** Equivalent focal length (given, or derived from the HFOV), mm. */
  focalMm: number;
  sceneWidthM: number;
  ppm: number;
  level: DoriLevel | null;
  dori: Array<{ level: DoriLevel; label: string; ppm: number; maxDistanceM: number }>;
  tiltDeg: number;
  blindZoneM: number;
  /** Focal length needed to identify at the target distance, mm. */
  focalForIdentifyMm: number;
  focalForRecogniseMm: number;
  guidance: string[];
  assumptions: string[];
}

const r1 = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toString() : (Math.round(n * 10) / 10).toString());

/** Lens advice for a needed focal length: smallest common lens at or above it. */
export function lensAdvice(neededMm: number): string {
  if (neededMm <= 2.8) return '2.8 mm or the lens fitted';
  const pick = COMMON_LENSES_MM.find((l) => l >= neededMm);
  if (!pick) return `about ${r1(neededMm)} mm (a varifocal or zoom lens), or move the camera closer`;
  const idx = COMMON_LENSES_MM.indexOf(pick);
  const nextUp = COMMON_LENSES_MM[idx + 1];
  return nextUp ? `${pick}–${nextUp} mm` : `${pick} mm`;
}

export function analyseCamera(i: OpticsInput): OpticsResult {
  const res = RESOLUTIONS[i.resolution] ?? RESOLUTIONS['4MP'];
  const sensor = SENSORS[i.sensor] ?? SENSORS['1/2.8'];
  const h = num(i.mountHeightM, 'mount height');
  const d = Math.max(0.1, num(i.targetDistanceM, 'target distance'));
  const target = i.targetHeightM ?? DEFAULT_TARGET_HEIGHT_M;

  let hfov: number;
  let focal: number;
  if (i.fovMode === 'hfov') {
    hfov = Math.min(170, Math.max(1, num(i.hfovDeg ?? 90, 'HFOV')));
    focal = focalFromHfov(sensor.widthMm, hfov);
  } else {
    focal = Math.max(0.5, num(i.focalMm ?? 2.8, 'focal length'));
    hfov = hfovFromLens(sensor.widthMm, focal);
  }
  const vfov = vfovFromHfov(hfov);
  const ppm = pixelDensity(res.hPx, hfov, d);
  const levelInfo = doriLevelAt(ppm);
  const tilt = tiltDeg(h, d, target);
  const blind = blindZoneM(h, tilt, vfov);
  const fId = focalForPpm(sensor.widthMm, d, 250, res.hPx);
  const fRec = focalForPpm(sensor.widthMm, d, 125, res.hPx);
  const dori = DORI_PPM.map((x) => ({ level: x.level, label: x.label, ppm: x.ppm, maxDistanceM: maxDistanceForPpm(res.hPx, hfov, x.ppm) }));

  const mp = i.resolution in RESOLUTIONS ? String(i.resolution).replace('MP', ' MP') : '4 MP';
  const lensText = i.fovMode === 'hfov' ? `a ${r1(hfov)}° field of view` : `a ${r1(focal)} mm lens`;
  const guidance: string[] = [];
  const can = DORI_PPM.filter((x) => ppm >= x.ppm).map((x) => x.label.toLowerCase());
  if (!levelInfo) {
    guidance.push(`At ${r1(d)} m a ${mp} camera with ${lensText} gives ${r1(ppm)} px/m: below the ${DORI_PPM[3].ppm} px/m needed even to detect a person. Use a longer lens (about ${lensAdvice(focalForPpm(sensor.widthMm, d, 25, res.hPx))} to detect, ${lensAdvice(fId)} to identify) or move closer.`);
  } else if (levelInfo.level === 'identify') {
    guidance.push(`At ${r1(d)} m a ${mp} camera with ${lensText} gives ${r1(ppm)} px/m: enough to identify a face (${DORI_PPM[0].ppm} px/m or more).`);
    if (dori[0].maxDistanceM > d * 2.5) guidance.push(`It still identifies out to about ${r1(dori[0].maxDistanceM)} m, so a wider lens would cover more of the scene if identification is only needed at ${r1(d)} m.`);
  } else {
    const cant = DORI_PPM.filter((x) => ppm < x.ppm).map((x) => x.label.toLowerCase());
    guidance.push(`At ${r1(d)} m a ${mp} camera with ${lensText} gives ${r1(ppm)} px/m: it can ${can.reverse().join(', ')} but not ${cant.reverse().join(' or ')}. To identify a face there, use ${lensAdvice(fId)} or move the camera to within about ${r1(dori[0].maxDistanceM)} m.`);
  }
  guidance.push(`Scene width at ${r1(d)} m is about ${r1(sceneWidthM(hfov, d))} m; aim ${r1(Math.abs(tilt))}° ${tilt >= 0 ? 'down' : 'up'} from horizontal to centre a ${target} m target height.`);
  if (h - target > 0 && Math.atan((h - target) / d) / DEG > 30) {
    guidance.push(`The camera looks down steeply (more than 30°) at the target; faces are seen from above. Mount lower (about 2.5–3 m) or set the camera further back for faces.`);
  }
  if (Number.isFinite(blind) && blind > 0.5) {
    guidance.push(`About ${r1(blind)} m of ground in front of the mast is not seen; cover it with another camera if it matters (for example a gate approach).`);
  } else if (!Number.isFinite(blind)) {
    guidance.push('The lower edge of the picture is at or above the horizon, so the ground near the mast is not seen; tilt the camera down.');
  }

  return {
    hPx: res.hPx,
    sensorWidthMm: sensor.widthMm,
    hfovDeg: hfov,
    vfovDeg: vfov,
    focalMm: focal,
    sceneWidthM: sceneWidthM(hfov, d),
    ppm,
    level: levelInfo?.level ?? null,
    dori,
    tiltDeg: tilt,
    blindZoneM: blind,
    focalForIdentifyMm: fId,
    focalForRecogniseMm: fRec,
    guidance,
    assumptions: [
      'Pixel counts are typical for each resolution class; check the camera data sheet.',
      'Sensor widths are approximate active widths; models differ.',
      'Field of view from a thin-lens formula without lens distortion; real wide lenses vary by a few degrees.',
      'Vertical field of view assumes a 16:9 picture.',
      'DORI pixel densities from IEC 62676-4 (Detect 25, Observe 62.5, Recognise 125, Identify 250 px/m), in good light.',
      'Night (infrared) range, glare and weather reduce what is seen; the site survey confirms each position.',
    ],
  };
}
