/**
 * Plane frame analysis by the direct stiffness method (2026-12-06: the
 * /api/eng/frame/analyze tile answered 501).
 *
 * Linear elastic, first order, small displacements; Euler-Bernoulli members
 * with axial, shear-free bending stiffness; rigid joints (no hinges or
 * releases); nodal loads and uniformly distributed member loads perpendicular
 * to the member. Units are SI throughout: m, N, N·m, Pa, m², m⁴.
 *
 * Member stiffness in local axes (x along i → j, y 90° anticlockwise):
 *   EA/L, 12EI/L³, 6EI/L², 4EI/L, 2EI/L (any structural analysis text, e.g.
 *   McGuire, Gallagher & Ziemian, Matrix Structural Analysis, 2nd ed., Ch. 4-5),
 * transformed by the direction cosines c = Δx/L, s = Δy/L. A UDL q (N/m, local
 * +y positive) has fixed-end actions on the member of
 *   [0, −qL/2, −qL²/12] at i and [0, −qL/2, +qL²/12] at j,
 * applied to the joints with the opposite sign.
 */
import type { Body, CalcError } from './buildingCalcs';

const MAX_NODES = 200, MAX_MEMBERS = 400;

const fail = (msg: string, field?: string): CalcError => ({ error: msg, ...(field ? { missing: [field] } : {}) });
const num = (v: unknown): number | undefined => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string' && /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v)) return Number(v);
  return undefined;
};
const arr = (v: unknown): Body[] | undefined => {
  if (Array.isArray(v)) return v as Body[];
  if (typeof v === 'string') { try { const p = JSON.parse(v); return Array.isArray(p) ? p : undefined; } catch { return undefined; } }
  if (v === undefined || v === null || v === '') return [];
  return undefined;
};
const rd = (x: number, dp = 3) => { const y = +x.toFixed(dp); return Object.is(y, -0) ? 0 : y; };

/** Solve A·x = b in place (Gaussian elimination, partial pivoting); null if singular. */
function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const scale = Math.max(1e-300, ...A.map((row, i) => Math.abs(row[i])));
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (Math.abs(A[p][k]) < 1e-10 * scale) return null;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let i = k + 1; i < n; i++) {
      const f = A[i][k] / A[k][k];
      if (f === 0) continue;
      for (let j = k; j < n; j++) A[i][j] -= f * A[k][j];
      b[i] -= f * b[k];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}

export function frameAnalyze(b: Body) {
  const nodesIn = arr(b.nodes), membersIn = arr(b.members), supportsIn = arr(b.supports), loadsIn = arr(b.loads), mloadsIn = arr(b.member_loads);
  if (!nodesIn || !nodesIn.length) return fail('Missing or invalid input: nodes (a list of {id, x, y} in metres)', 'nodes');
  if (!membersIn || !membersIn.length) return fail('Missing or invalid input: members (a list of {id, i, j, E, A, I})', 'members');
  if (!supportsIn || !supportsIn.length) return fail('Missing or invalid input: supports (a list of {node, ux, uy, rz}); a frame with no support is a mechanism', 'supports');
  if (!loadsIn) return fail('Invalid input: loads must be a list of {node, Fx, Fy, Mz}', 'loads');
  if (!mloadsIn) return fail('Invalid input: member_loads must be a list of {member, type: "UDL", w}', 'member_loads');
  if (nodesIn.length > MAX_NODES) return fail(`nodes: at most ${MAX_NODES} nodes`, 'nodes');
  if (membersIn.length > MAX_MEMBERS) return fail(`members: at most ${MAX_MEMBERS} members`, 'members');

  const idx = new Map<string, number>();
  const X: number[] = [], Y: number[] = [];
  for (const [k, nd] of nodesIn.entries()) {
    const id = nd?.id === undefined || nd?.id === null ? '' : String(nd.id);
    const x = num(nd?.x), y = num(nd?.y);
    if (!id) return fail(`nodes[${k}] needs an id`, 'nodes');
    if (idx.has(id)) return fail(`nodes[${k}]: id "${id}" is used twice`, 'nodes');
    if (x === undefined || y === undefined) return fail(`nodes[${k}] ("${id}") needs numeric x and y (metres)`, 'nodes');
    if (Math.abs(x) > 1e4 || Math.abs(y) > 1e4) return fail(`nodes[${k}] ("${id}"): coordinates are in metres and must be within ±10,000 m`, 'nodes');
    idx.set(id, k); X.push(x); Y.push(y);
  }
  const nN = X.length, nDof = 3 * nN;

  type Mem = { id: string; i: number; j: number; E: number; A: number; I: number; L: number; c: number; s: number; q: number };
  const mems: Mem[] = [];
  const memIdx = new Map<string, number>();
  const used = new Set<number>();
  for (const [k, m] of membersIn.entries()) {
    const id = m?.id === undefined || m?.id === null ? `M${k + 1}` : String(m.id);
    if (memIdx.has(id)) return fail(`members[${k}]: id "${id}" is used twice`, 'members');
    const i = idx.get(String(m?.i)), j = idx.get(String(m?.j));
    if (i === undefined || j === undefined) return fail(`members[${k}] ("${id}"): i and j must be node ids from the nodes list`, 'members');
    if (i === j) return fail(`members[${k}] ("${id}") joins a node to itself`, 'members');
    const E = num(m?.E), A = num(m?.A), I = num(m?.I);
    if (E === undefined || A === undefined || I === undefined) return fail(`members[${k}] ("${id}") needs numeric E (Pa), A (m²) and I (m⁴)`, 'members');
    if (!(E >= 1e8 && E <= 1e12)) return fail(`members[${k}] ("${id}"): E = ${E} is outside 1e8-1e12 Pa. E is in pascals: about 210e9 for steel, 30e9 for concrete, 10e9 for timber`, 'members');
    if (!(A > 0 && A <= 10)) return fail(`members[${k}] ("${id}"): A must be greater than 0 and at most 10 m² (in m²: 7.55e-3 for a 7,550 mm² section)`, 'members');
    if (!(I > 0 && I <= 10)) return fail(`members[${k}] ("${id}"): I must be greater than 0 and at most 10 m⁴ (in m⁴: 8.36e-5 for 83.6e6 mm⁴)`, 'members');
    const dx = X[j] - X[i], dy = Y[j] - Y[i], L = Math.hypot(dx, dy);
    if (!(L >= 0.01)) return fail(`members[${k}] ("${id}") is shorter than 10 mm: check the node coordinates (metres)`, 'members');
    memIdx.set(id, mems.length); used.add(i); used.add(j);
    mems.push({ id, i, j, E, A, I, L, c: dx / L, s: dy / L, q: 0 });
  }
  for (const [k, nd] of nodesIn.entries()) if (!used.has(k)) return fail(`nodes[${k}] ("${String(nd.id)}") is not connected to any member`, 'nodes');

  const restrained = new Array(nDof).fill(false);
  for (const [k, sp] of supportsIn.entries()) {
    const n = idx.get(String(sp?.node));
    if (n === undefined) return fail(`supports[${k}]: node must be a node id`, 'supports');
    for (const [key, o] of [['ux', 0], ['uy', 1], ['rz', 2]] as const) {
      const v = sp?.[key];
      if (v !== undefined && typeof v !== 'boolean') return fail(`supports[${k}].${key} must be true or false`, 'supports');
      if (v === true) restrained[3 * n + o] = true;
    }
  }
  if (!restrained.some(Boolean)) return fail('supports: no direction is restrained; the frame is a mechanism', 'supports');

  const F = new Array(nDof).fill(0); // applied nodal loads (global)
  for (const [k, ld] of loadsIn.entries()) {
    const n = idx.get(String(ld?.node));
    if (n === undefined) return fail(`loads[${k}]: node must be a node id`, 'loads');
    for (const [key, o] of [['Fx', 0], ['Fy', 1], ['Mz', 2]] as const) {
      const raw = ld?.[key];
      if (raw === undefined || raw === null || raw === '') continue;
      const v = num(raw);
      if (v === undefined || Math.abs(v) > 1e9) return fail(`loads[${k}].${key} must be a number within ±1e9 (N or N·m)`, 'loads');
      F[3 * n + o] += v;
    }
  }
  for (const [k, ml] of mloadsIn.entries()) {
    const m = memIdx.get(String(ml?.member));
    if (m === undefined) return fail(`member_loads[${k}]: member must be a member id`, 'member_loads');
    if (String(ml?.type ?? 'UDL').toUpperCase() !== 'UDL') return fail(`member_loads[${k}]: only type "UDL" (uniform load perpendicular to the member) is supported`, 'member_loads');
    const w = num(ml?.w);
    if (w === undefined || Math.abs(w) > 1e8) return fail(`member_loads[${k}].w must be a number within ±1e8 N/m (local y; negative = downward on a member drawn left to right)`, 'member_loads');
    mems[m].q += w;
  }

  // Assemble.
  const K: number[][] = Array.from({ length: nDof }, () => new Array(nDof).fill(0));
  const Feq = new Array(nDof).fill(0);
  const kLocal = (m: Mem) => {
    const { E, A, I, L } = m;
    const a = (E * A) / L, b1 = (12 * E * I) / L ** 3, b2 = (6 * E * I) / L ** 2, b3 = (4 * E * I) / L, b4 = (2 * E * I) / L;
    return [
      [a, 0, 0, -a, 0, 0],
      [0, b1, b2, 0, -b1, b2],
      [0, b2, b3, 0, -b2, b4],
      [-a, 0, 0, a, 0, 0],
      [0, -b1, -b2, 0, b1, -b2],
      [0, b2, b4, 0, -b2, b3],
    ];
  };
  const T = (m: Mem) => {
    const { c, s } = m;
    const t = Array.from({ length: 6 }, () => new Array(6).fill(0));
    for (const o of [0, 3]) { t[o][o] = c; t[o][o + 1] = s; t[o + 1][o] = -s; t[o + 1][o + 1] = c; t[o + 2][o + 2] = 1; }
    return t;
  };
  const fixedEnd = (m: Mem) => { const { q, L } = m; return [0, -q * L / 2, -q * L * L / 12, 0, -q * L / 2, q * L * L / 12]; };
  const dofs = (m: Mem) => [3 * m.i, 3 * m.i + 1, 3 * m.i + 2, 3 * m.j, 3 * m.j + 1, 3 * m.j + 2];
  for (const m of mems) {
    const k = kLocal(m), t = T(m), d = dofs(m), fe = fixedEnd(m);
    // kg = Tᵀ k T
    const kt = k.map((row) => t[0].map((_, c2) => row.reduce((acc, v, r2) => acc + v * t[r2][c2], 0)));
    for (let p = 0; p < 6; p++) {
      for (let q = 0; q < 6; q++) {
        let s = 0;
        for (let r2 = 0; r2 < 6; r2++) s += t[r2][p] * kt[r2][q];
        K[d[p]][d[q]] += s;
      }
      let g = 0;
      for (let r2 = 0; r2 < 6; r2++) g += t[r2][p] * fe[r2];
      Feq[d[p]] -= g;
    }
  }

  const free = [...Array(nDof).keys()].filter((i) => !restrained[i]);
  const Kff = free.map((i) => free.map((j) => K[i][j]));
  const Pf = free.map((i) => F[i] + Feq[i]);
  const Df = free.length ? solve(Kff, Pf) : [];
  if (!Df) return fail('The frame is unstable (a mechanism) with these supports and members: add restraints or members. Pinned joints and releases are not modelled: every joint is rigid.', 'supports');
  const D = new Array(nDof).fill(0);
  free.forEach((i, k) => { D[i] = Df[k]; });

  // Member end forces (local) and internal actions.
  const memberOut = mems.map((m) => {
    const k = kLocal(m), t = T(m), d = dofs(m), fe = fixedEnd(m);
    const dl = t.map((row) => row.reduce((acc, v, c2) => acc + v * D[d[c2]], 0));
    const f = k.map((row, r2) => row.reduce((acc, v, c2) => acc + v * dl[c2], 0) + fe[r2]);
    // Internal moment, sagging (tension on the local −y face) positive:
    // M(x) = −Mi + Vi·x + q·x²/2, with Vi = f[1], Mi = f[2].
    const Mx = (x: number) => -f[2] + f[1] * x + (m.q * x * x) / 2;
    let Mmax = -Infinity, Mmin = Infinity, xMax = 0, xMin = 0;
    for (let s = 0; s <= 40; s++) {
      const x = (m.L * s) / 40, v = Mx(x);
      if (v > Mmax) { Mmax = v; xMax = x; }
      if (v < Mmin) { Mmin = v; xMin = x; }
    }
    if (m.q !== 0) { const x0 = -f[1] / m.q; if (x0 > 0 && x0 < m.L) { const v = Mx(x0); if (v > Mmax) { Mmax = v; xMax = x0; } if (v < Mmin) { Mmin = v; xMin = x0; } } }
    return {
      member: m.id, length_m: rd(m.L, 3),
      axial_kN_tension_positive: rd(-f[0] / 1000, 3),
      shear_i_kN: rd(f[1] / 1000, 3), moment_i_kNm: rd(-f[2] / 1000, 3),
      shear_j_kN: rd(-f[4] / 1000, 3), moment_j_kNm: rd(f[5] / 1000, 3),
      M_max_sagging_kNm: rd(Mmax / 1000, 3), at_x_m: rd(xMax, 3),
      M_max_hogging_kNm: rd(Mmin / 1000, 3), hogging_at_x_m: rd(xMin, 3),
      _f: f, _m: m,
    };
  });

  // Reactions R = Σ member end forces (global) − applied nodal loads, at restrained DOFs.
  const endGlobal = new Array(nDof).fill(0);
  for (const mo of memberOut) {
    const m = mo._m, t = T(m), d = dofs(m);
    for (let p = 0; p < 6; p++) { let g = 0; for (let r2 = 0; r2 < 6; r2++) g += t[r2][p] * mo._f[r2]; endGlobal[d[p]] += g; }
  }
  const reactions = [] as Array<Record<string, unknown>>;
  for (let n = 0; n < nN; n++) {
    if (!restrained[3 * n] && !restrained[3 * n + 1] && !restrained[3 * n + 2]) continue;
    const R = [0, 1, 2].map((o) => (restrained[3 * n + o] ? endGlobal[3 * n + o] - F[3 * n + o] : null));
    reactions.push({ node: String(nodesIn[n].id), Rx_kN: R[0] === null ? null : rd(R[0] / 1000), Ry_kN: R[1] === null ? null : rd(R[1] / 1000), Mz_kNm: R[2] === null ? null : rd(R[2] / 1000) });
  }

  // Global equilibrium: reactions + nodal loads + member loads = 0.
  let sx = 0, sy = 0, sm = 0, scale = 1;
  for (let n = 0; n < nN; n++) {
    const fx = F[3 * n] + (restrained[3 * n] ? endGlobal[3 * n] - F[3 * n] : 0);
    const fy = F[3 * n + 1] + (restrained[3 * n + 1] ? endGlobal[3 * n + 1] - F[3 * n + 1] : 0);
    const mz = F[3 * n + 2] + (restrained[3 * n + 2] ? endGlobal[3 * n + 2] - F[3 * n + 2] : 0);
    sx += fx; sy += fy; sm += mz + X[n] * fy - Y[n] * fx;
    scale = Math.max(scale, Math.abs(fx), Math.abs(fy));
  }
  for (const m of mems) {
    if (!m.q) continue;
    const W = m.q * m.L, gx = -m.s * W, gy = m.c * W; // local +y = (−s, c)
    const mx = (X[m.i] + X[m.j]) / 2, my = (Y[m.i] + Y[m.j]) / 2;
    sx += gx; sy += gy; sm += mx * gy - my * gx;
    scale = Math.max(scale, Math.abs(W));
  }
  // ΣFx, ΣFy and ΣM about the origin (independent review 2026-12-06: the moment sum was computed but not
  // checked). The moment residual is normalised by scale × the longest member, so all three are fractions.
  const Lmax = Math.max(1, ...mems.map((m) => m.L));
  const resid = Math.max(Math.abs(sx) / scale, Math.abs(sy) / scale, Math.abs(sm) / (scale * Lmax));

  const maxDisp = Math.max(...[...Array(nN).keys()].map((n) => Math.hypot(D[3 * n], D[3 * n + 1])));
  const minL = Math.min(...mems.map((m) => m.L));
  return {
    max_displacement_mm: rd(maxDisp * 1000, 3),
    displacements: [...Array(nN).keys()].map((n) => ({ node: String(nodesIn[n].id), ux_mm: rd(D[3 * n] * 1000, 3), uy_mm: rd(D[3 * n + 1] * 1000, 3), rz_rad: rd(D[3 * n + 2], 6) })),
    reactions,
    members: memberOut.map(({ _f, _m, ...o }) => o),
    equilibrium_check: { residual_fraction: rd(resid, 9), ok: resid < 1e-6 },
    ...(maxDisp > minL / 50 ? { warning: `The largest displacement (${rd(maxDisp * 1000, 1)} mm) is more than 1/50 of the shortest member: a first-order linear analysis is not reliable at that deformation; check the units and the section properties.` } : {}),
    sign_convention: 'Global x to the right, y up, moments anticlockwise positive (loads, reactions, rotations). Member end shears and moments are internal actions in local axes (x from i to j, y 90° anticlockwise): moment positive = sagging, i.e. tension on the local −y face (the underside of a beam drawn left to right).',
    assumptions: [
      'Linear elastic, first-order, small-displacement analysis (no P-Δ, no buckling check)',
      'Rigid joints; no hinges, releases, springs or support settlements',
      'Member loads: uniform loads perpendicular to the member only; self-weight is not added',
      'Results are member forces for a design check, not the design check itself',
    ],
    method: 'Direct stiffness method, plane frame elements (6 DOF per member)',
  };
}
