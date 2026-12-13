/**
 * Plant Oracle 3D viewer (2026-12-13). Plain three.js (the site runs React 18, which the
 * installed React Three Fiber 9 does not support), loaded only when a visitor opens a 3D view.
 *
 * Drag to turn the model through 360 degrees, scroll or pinch to zoom, click a part to name it.
 * The model can be exploded, filtered to one system, and animated: moving parts move and every
 * fluid, air or current path carries beads in the direction of flow.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Model3D, Shape, SystemId, Axis, V3 } from './types';
import { SYSTEM_COLOUR } from './types';

export interface ViewerApi {
  setSystem(s: SystemId | 'all'): void;
  select(partId: string | null): void;
  setExplode(f: number): void;
  setPlaying(on: boolean): void;
  setLabels(on: boolean): void;
  setAutoRotate(on: boolean): void;
  /** Strip-down view: parts already removed sit far out and faint; the current step's parts are lifted and highlighted. null = assembled. */
  setStrip(removed: string[] | null, current?: string[]): void;
  resetView(): void;
  dispose(): void;
}

export interface ViewerOptions {
  onSelect?: (partId: string | null) => void;
  reducedMotion?: boolean;
}

const AX: Record<Axis, THREE.Vector3> = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

function geometryFor(s: Shape): { geo: THREE.BufferGeometry; pos: THREE.Vector3; quat: THREE.Quaternion } {
  const q = new THREE.Quaternion();
  switch (s.k) {
    case 'box': {
      if (s.r) q.setFromEuler(new THREE.Euler(s.r[0], s.r[1], s.r[2]));
      return { geo: new THREE.BoxGeometry(s.s[0], s.s[1], s.s[2]), pos: v(s.p), quat: q };
    }
    case 'cyl': {
      const geo = new THREE.CylinderGeometry(s.rad2 ?? s.rad, s.rad, s.h, s.seg ?? 24);
      if (s.ax === 'x') q.setFromAxisAngle(AX.z, -Math.PI / 2);
      else if (s.ax === 'z') q.setFromAxisAngle(AX.x, Math.PI / 2);
      if (s.r) q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(s.r[0], s.r[1], s.r[2])));
      return { geo, pos: v(s.p), quat: q };
    }
    case 'rod': {
      const a = v(s.a), b = v(s.b), d = b.clone().sub(a);
      const geo = new THREE.CylinderGeometry(s.rad, s.rad, Math.max(d.length(), 1e-3), 16);
      q.setFromUnitVectors(AX.y, d.clone().normalize());
      return { geo, pos: a.add(b).multiplyScalar(0.5), quat: q };
    }
    case 'tube': {
      const curve = new THREE.CatmullRomCurve3(s.pts.map(v), false, 'catmullrom', 0.2);
      return { geo: new THREE.TubeGeometry(curve, Math.max(16, s.pts.length * 12), s.rad, 10, false), pos: new THREE.Vector3(), quat: q };
    }
    case 'sph':
      return { geo: new THREE.SphereGeometry(s.rad, 20, 14), pos: v(s.p), quat: q };
    case 'tor': {
      const geo = new THREE.TorusGeometry(s.R, s.rad, 12, 36);
      if (s.ax === 'x') q.setFromAxisAngle(AX.y, Math.PI / 2);
      else if (s.ax === 'y') q.setFromAxisAngle(AX.x, Math.PI / 2);
      return { geo, pos: v(s.p), quat: q };
    }
  }
}

interface PartNode {
  id: string; sys: SystemId; n: number;
  outer: THREE.Group; pivot: THREE.Group; inner: THREE.Group;
  mats: THREE.MeshStandardMaterial[]; baseColours: THREE.Color[];
  dir: THREE.Vector3; label: CSS2DObject; anim?: Model3D['parts'][number]['anim'];
}

export function createViewer(el: HTMLElement, model: Model3D, opts: ViewerOptions = {}): ViewerApi {
  const width = () => Math.max(el.clientWidth, 200);
  const height = () => Math.max(el.clientHeight, 200);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width(), height());
  renderer.setClearColor('#0b1220');
  renderer.domElement.setAttribute('aria-label', `${model.title}: 3D drawing. Drag to turn it, scroll to zoom, click a part to name it.`);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  el.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width(), height());
  Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
  el.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#e2e8f0', '#1e293b', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 1.8);
  sun.position.set(6, 10, 7);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#93c5fd', 0.6);
  fill.position.set(-6, 4, -6);
  scene.add(fill);

  const root = new THREE.Group();
  scene.add(root);

  // ---- parts ----
  const nodes: PartNode[] = [];
  const meshToPart = new Map<THREE.Object3D, PartNode>();
  model.parts.forEach((part, i) => {
    const outer = new THREE.Group();
    const pivot = new THREE.Group();
    const inner = new THREE.Group();
    const at = part.anim && 'at' in part.anim ? v(part.anim.at) : new THREE.Vector3();
    pivot.position.copy(at);
    inner.position.copy(at).multiplyScalar(-1);
    pivot.add(inner);
    outer.add(pivot);
    const mats: THREE.MeshStandardMaterial[] = [];
    for (const s of part.shapes) {
      const { geo, pos, quat } = geometryFor(s);
      const mat = new THREE.MeshStandardMaterial({ color: s.c ?? part.c ?? '#cbd5e1', metalness: 0.25, roughness: 0.6 });
      mat.userData.o = s.o ?? 1;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.quaternion.copy(quat);
      inner.add(mesh);
      mats.push(mat);
    }
    const parent = part.parent ? nodes.find((x) => x.id === part.parent) : undefined;
    if (part.parent && !parent) throw new Error(`${model.id}: part ${part.id} names parent ${part.parent}, which must come earlier`);
    (parent ? parent.inner : root).add(outer);
    const node: PartNode = {
      id: part.id, sys: part.sys, n: i + 1, outer, pivot, inner, mats, baseColours: mats.map((m) => m.color.clone()),
      dir: new THREE.Vector3(), label: new CSS2DObject(document.createElement('div')), anim: part.anim,
    };
    for (const o of inner.children) if ((o as THREE.Mesh).isMesh) meshToPart.set(o, node);
    nodes.push(node);
  });

  // Centre, size and explode directions, measured from the built geometry.
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 0.5);
  for (const node of nodes) {
    // The part's own meshes only: a parent's group also holds its children.
    const b = new THREE.Box3();
    for (const o of node.inner.children) if ((o as THREE.Mesh).isMesh) b.expandByObject(o);
    const c = b.isEmpty() ? centre.clone() : b.getCenter(new THREE.Vector3());
    node.dir = c.clone().sub(centre);
    if (node.dir.lengthSq() < 1e-6) node.dir.set(0, 1, 0);
    node.dir.normalize();
    const div = node.label.element as HTMLDivElement;
    div.textContent = String(node.n);
    div.className = 'po3d-label';
    Object.assign(div.style, {
      font: '600 11px/1 system-ui, sans-serif', color: '#0b1220', background: SYSTEM_COLOUR[node.sys],
      borderRadius: '9px', padding: '3px 5px', minWidth: '18px', textAlign: 'center', boxShadow: '0 0 0 1px #0b1220',
    });
    node.label.position.copy(node.pivot.worldToLocal(c.clone()));
    node.pivot.add(node.label);
  }

  // Floor grid for scale and orientation.
  const grid = new THREE.GridHelper(span * 2.2, 22, '#334155', '#1e293b');
  grid.position.set(centre.x, box.min.y - 0.01, centre.z);
  scene.add(grid);

  // ---- flows ----
  interface FlowNode { sys: SystemId; curve: THREE.Curve<THREE.Vector3>; beads: THREE.Mesh[]; pipe: THREE.Mesh; speed: number; len: number }
  const flows: FlowNode[] = [];
  for (const f of model.flows ?? []) {
    const curve = new THREE.CatmullRomCurve3(f.pts.map(v), !!f.closed, 'catmullrom', 0.2);
    const colour = f.c ?? SYSTEM_COLOUR[f.sys];
    const rad = f.rad ?? span * 0.005;
    const pipe = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.max(24, f.pts.length * 16), rad, 8, !!f.closed),
      new THREE.MeshStandardMaterial({ color: colour, transparent: true, opacity: 0.35, roughness: 0.4 }),
    );
    root.add(pipe);
    const len = curve.getLength();
    const n = f.n ?? Math.max(3, Math.round(len / (span * 0.09)));
    const beadMat = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.7 });
    const beadGeo = new THREE.SphereGeometry(rad * 1.6, 10, 8);
    const beads: THREE.Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(beadGeo, beadMat);
      b.userData.t = i / n;
      root.add(b);
      beads.push(b);
    }
    flows.push({ sys: f.sys, curve, beads, pipe, speed: (f.speed ?? 1) * (span * 0.12) / Math.max(len, 1e-3), len });
  }

  // ---- camera and controls ----
  const camera = new THREE.PerspectiveCamera(40, width() / height(), span / 100, span * 40);
  const home = model.cam ? v(model.cam) : centre.clone().add(new THREE.Vector3(span * 1.1, span * 0.7, span * 1.3));
  camera.position.copy(home);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(centre);
  controls.enableDamping = true;
  controls.minDistance = span * 0.3;
  controls.maxDistance = span * 5;
  controls.autoRotate = !opts.reducedMotion;
  controls.autoRotateSpeed = 1.2;
  controls.update();

  // ---- state ----
  let system: SystemId | 'all' = 'all';
  let selected: string | null = null;
  let explode = 0;
  let playing = !opts.reducedMotion;
  let labelsOn = true;
  let stripOn = false;
  let stripRemoved = new Set<string>();
  let stripCurrent = new Set<string>();

  const paint = () => {
    for (const n of nodes) {
      const inSys = system === 'all' || n.sys === system;
      const gone = stripOn && stripRemoved.has(n.id);
      const isSel = selected === n.id || (stripOn && stripCurrent.has(n.id));
      const dimOthers = selected !== null && !isSel;
      n.mats.forEach((m, i) => {
        const base = m.userData.o as number;
        m.transparent = base < 1 || !inSys || dimOthers || gone;
        m.opacity = base * (!inSys ? 0.07 : gone ? 0.1 : dimOthers ? 0.35 : 1);
        m.depthWrite = !m.transparent;
        m.color.copy(n.baseColours[i]);
        m.emissive.set(isSel ? '#f59e0b' : '#000000');
        m.emissiveIntensity = isSel ? 0.6 : 0;
        m.needsUpdate = true;
      });
      n.label.visible = labelsOn && inSys && !gone && (selected === null || isSel);
      (n.label.element as HTMLElement).style.display = n.label.visible ? '' : 'none';
      (n.label.element as HTMLElement).style.outline = isSel ? '2px solid #f59e0b' : '';
    }
    for (const f of flows) {
      // Flow paths are drawn in the assembled position, so they are hidden while exploded.
      const on = (system === 'all' || f.sys === system) && explode < 0.15 && !stripOn;
      f.pipe.visible = on;
      for (const b of f.beads) b.visible = on;
    }
  };
  paint();

  // ---- picking ----
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let downAt: [number, number] | null = null;
  const onDown = (e: PointerEvent) => { downAt = [e.clientX, e.clientY]; };
  const onUp = (e: PointerEvent) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) { downAt = null; return; }
    downAt = null;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const pickable = nodes.filter((n) => system === 'all' || n.sys === system).flatMap((n) => {
      const ms: THREE.Object3D[] = [];
      for (const o of n.inner.children) if ((o as THREE.Mesh).isMesh) ms.push(o);
      return ms;
    });
    const hit = ray.intersectObjects(pickable, false)[0];
    const node = hit ? meshToPart.get(hit.object) : undefined;
    api.select(node ? (node.id === selected ? null : node.id) : null);
    opts.onSelect?.(selected);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  // ---- loop ----
  const clock = new THREE.Clock();
  let t = 0;
  let raf = 0;
  let visible = true;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    if (playing) t += dt;
    for (const n of nodes) {
      const out = stripOn ? (stripRemoved.has(n.id) ? 0.9 : stripCurrent.has(n.id) ? 0.45 : 0) : explode * 0.35;
      n.outer.position.copy(n.dir).multiplyScalar(out * span);
      const a = n.anim;
      if (!a || !playing) continue;
      if (a.k === 'spin') n.pivot.setRotationFromAxisAngle(AX[a.ax], t * a.speed);
      else if (a.k === 'swing') n.pivot.setRotationFromAxisAngle(AX[a.ax], a.amp * Math.sin(t * a.speed + (a.phase ?? 0)));
      else if (a.k === 'slide') {
        const s = (a.offset ?? 0) + a.amp * Math.sin(t * a.speed + (a.phase ?? 0));
        n.pivot.position.set(a.dir[0] * s, a.dir[1] * s, a.dir[2] * s);
      }
    }
    if (playing) for (const f of flows) for (const b of f.beads) {
      b.userData.t = (b.userData.t + dt * f.speed) % 1;
      b.position.copy(f.curve.getPointAt(b.userData.t));
    }
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  };
  for (const f of flows) for (const b of f.beads) b.position.copy(f.curve.getPointAt(b.userData.t));
  tick();

  const io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); clock.getDelta(); });
  io.observe(el);
  const ro = new ResizeObserver(() => {
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
    renderer.setSize(width(), height());
    labelRenderer.setSize(width(), height());
  });
  ro.observe(el);

  const api: ViewerApi = {
    setSystem(s) { system = s; if (selected && !nodes.some((n) => n.id === selected && (s === 'all' || n.sys === s))) selected = null; paint(); },
    select(id) { selected = id; paint(); },
    setExplode(f) { explode = Math.max(0, Math.min(1, f)); paint(); },
    setPlaying(on) { playing = on; },
    setLabels(on) { labelsOn = on; paint(); },
    setAutoRotate(on) { controls.autoRotate = on; },
    setStrip(removed, current = []) {
      stripOn = removed !== null;
      stripRemoved = new Set(removed ?? []);
      stripCurrent = new Set(stripOn ? current : []);
      paint();
    },
    resetView() { camera.position.copy(home); controls.target.copy(centre); controls.update(); },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }
      });
      renderer.dispose();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
    },
  };
  return api;
}
