/**
 * Where the offline Kenya OpenStreetMap extracts are complete (2026-12-13).
 *
 * The extracts are clipped by Geofabrik to the outline in
 * https://download.geofabrik.de/africa/kenya/kenya.poly (134 points, lon/lat).
 * A rectangle around Kenya (the old test) also covers parts of Uganda,
 * Tanzania, Somalia, Ethiopia and South Sudan, where the extract holds nothing,
 * so "nothing mapped" there would have been false. An offline answer is used
 * only when the whole search circle lies inside this outline.
 */
// lon, lat pairs, closed ring (first = last).
const RING = [40.01893,-4.81628,39.30991,-4.80982,39.18247,-4.66628,37.80575,-3.69749,37.73255,-3.54436,37.67749,-3.51459,37.60113,-3.52685,37.59481,-3.50489,37.61706,-3.46631,37.58902,-3.46601,37.58274,-3.43582,37.70528,-3.29483,37.65588,-3.06135,37.47617,-2.94505,34.13159,-1.05932,34.08105,-1.03356,34.03811,-1.05576,33.86790,-1.05264,33.90122,0.11084,34.02950,0.28061,34.04848,0.33007,34.09846,0.37337,34.07850,0.45743,34.10812,0.48831,34.12999,0.58855,34.19639,0.63516,34.26845,0.64988,34.26970,0.68372,34.30047,0.70198,34.30672,0.76744,34.40110,0.81364,34.40641,0.84524,34.43685,0.86898,34.44091,0.90320,34.46965,0.94205,34.48957,1.06512,34.51489,1.10903,34.56531,1.11056,34.57216,1.15703,34.64262,1.18751,34.66525,1.21709,34.79757,1.23802,34.81980,1.30323,34.77732,1.36310,34.79603,1.38725,34.78459,1.41735,34.83587,1.46379,34.85691,1.53531,34.93614,1.58367,34.98153,1.66714,34.99030,1.75914,34.99021,1.95922,34.97489,1.98261,34.90444,2.40157,34.90765,2.42905,34.90388,2.51247,34.86788,2.56059,34.84478,2.57685,34.76625,2.69387,34.77365,2.75311,34.64837,2.85864,34.59020,2.91999,34.48942,3.13295,34.44641,3.17861,34.43765,3.28054,34.41993,3.33868,34.39087,3.36834,34.40706,3.44697,34.37898,3.49143,34.44171,3.52127,34.39903,3.68465,34.36312,3.72516,34.30393,3.70222,34.24124,3.77261,34.16462,3.75991,34.14857,3.79140,34.08041,3.85531,34.08194,3.88836,34.05110,4.00505,34.04998,4.03234,34.03994,4.11828,33.97803,4.23179,34.38182,4.61823,35.93478,4.62993,35.95347,4.62297,35.96528,4.53859,36.04455,4.45719,36.84761,4.45683,37.00668,4.38677,37.05432,4.38129,37.13302,4.30200,37.92514,3.77933,38.01457,3.73455,38.13043,3.61947,38.19129,3.62986,38.44727,3.61201,38.50862,3.65514,38.54018,3.66418,38.69054,3.63323,38.72350,3.57958,38.90843,3.52216,38.96855,3.54105,39.05256,3.53097,39.08943,3.54908,39.19904,3.48686,39.32809,3.51005,39.49843,3.47360,39.58162,3.49150,39.76499,3.67080,39.86359,3.88274,40.18868,4.05337,40.38423,4.11536,40.77223,4.29155,40.84972,4.25453,40.89030,4.21894,40.91231,4.16160,40.97195,4.13933,41.11009,3.99738,41.17520,3.95141,41.23587,3.96887,41.54413,3.99209,41.71928,4.00237,41.89197,3.99131,41.90774,3.98322,41.86827,3.90665,41.32019,3.13542,40.99919,2.82416,41.00874,-0.22133,40.99651,-0.50196,41.01146,-0.82705,41.56696,-1.59264,41.97685,-2.03817,40.02914,-4.80609,40.01893,-4.81628];

export function insideKenyaExtract(lat: number, lon: number): boolean {
  let inside = false;
  for (let i = 0, j = RING.length - 2; i < RING.length; j = i, i += 2) {
    const xi = RING[i], yi = RING[i + 1], xj = RING[j], yj = RING[j + 1];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Metres from the point to the nearest edge of the outline (flat projection, fine at these distances). */
export function metresToExtractEdge(lat: number, lon: number): number {
  const k = Math.cos((lat * Math.PI) / 180) * 111320;
  let best = Infinity;
  for (let i = 0; i + 3 < RING.length; i += 2) {
    const ax = (RING[i] - lon) * k, ay = (RING[i + 1] - lat) * 111320;
    const bx = (RING[i + 2] - lon) * k, by = (RING[i + 3] - lat) * 111320;
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** True when a circle of radiusM around the point lies wholly inside the extract. */
export function circleInsideKenyaExtract(lat: number, lon: number, radiusM: number): boolean {
  return insideKenyaExtract(lat, lon) && metresToExtractEdge(lat, lon) > radiusM;
}
