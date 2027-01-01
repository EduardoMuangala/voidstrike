import * as THREE from 'three';

/**
 * The wide lens enlarges the middle of the frame and squeezes its border, so drawing both with
 * the same density wastes more than half of the pixels. The scene is drawn as two views side by
 * side: the middle MID of the frame at full density and the whole frame at RIM of it.
 */
export const MID = 0.5, RIM = 0.55, BAND = 0.03;
/** Part of the frame that only the first view shows, and the layer of things that only it has to draw. */
export const HOLE = MID - BAND * 2 - 0.012, MID_ONLY = 4;

/** Four planes of a pyramid from the eye through a part of the picture, inside positive. */
type Planes = Float64Array;
/** 0 outside, 1 across the border, 2 wholly inside. */
export function within(p: Planes, x: number, y: number, z: number, r: number) {
  let all = 2;
  for (let i = 0; i < 16; i += 4) {
    const d = p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3];
    if (d < -r) return 0;
    if (d < r) all = 1;
  }
  return all;
}
/** The same for an upright box: half sizes h and e around its middle. */
export function boxed(p: Planes, x: number, y: number, z: number, h: number, e: number) {
  let all = 2;
  for (let i = 0; i < 16; i += 4) {
    const d = p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3], r = (Math.abs(p[i]) + Math.abs(p[i + 2])) * h + Math.abs(p[i + 1]) * e;
    if (d < -r) return 0;
    if (d < r) all = 1;
  }
  return all;
}
/** Planes through the borders of the middle kx by ky of the picture. */
export function planes(m: THREE.Matrix4, kx: number, out: Planes, ky = kx) {
  const e = m.elements;
  for (let n = 0; n < 4; n++) {
    const i = n >> 1, s = n & 1 ? -1 : 1, k = i ? ky : kx, a = e[3] * k + s * e[i], b = e[7] * k + s * e[i + 4], c = e[11] * k + s * e[i + 8], d = e[15] * k + s * e[i + 12], l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1);
    out[n * 4] = a * l; out[n * 4 + 1] = b * l; out[n * 4 + 2] = c * l; out[n * 4 + 3] = d * l;
  }
}

/**
 * What the two views of the lens can see, worked out once per picture. The middle view shows the
 * centre at full density; the other shows the whole frame, except the hole that the first covers.
 */
export class Sight {
  readonly mid: Planes = new Float64Array(16);
  readonly full: Planes = new Float64Array(16);
  readonly hole: Planes = new Float64Array(16);
  /** The cameras of the two views, so that a mesh knows for which of them it is asked. */
  a: THREE.Camera | null = null;
  b: THREE.Camera | null = null;
  readonly vp = new THREE.Matrix4();
  /** Where the picture is taken from, and how much closer a telescope brings things. */
  readonly eye = new THREE.Vector3();
  near = 1;
  /** A house of many floors: only those round the eye are drawn, and from outside none but the lowest. */
  house: ((eye: THREE.Vector3) => [number, number]) | null = null;
  floors: [number, number] = [0, 99];
  set(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld();
    this.eye.setFromMatrixPosition(cam.matrixWorld);
    this.floors = this.house?.(this.eye) ?? [0, 99];
    this.near = Math.max(1, 0.9 / Math.tan((cam.fov * Math.PI) / 360));
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    planes(this.vp, 1.015, this.full);
    planes(this.vp, MID * 1.015, this.mid);
    planes(this.vp, HOLE * 0.985, this.hole);
  }
  away(x: number, y: number, z: number) { const e = this.eye, a = x - e.x, b = y - e.y, c = z - e.z; return Math.sqrt(a * a + b * b + c * c); }
  /** Which views need a ball that is worth drawing up to `reach` metres: 1 the middle, 2 the rim, 3 both, 0 none. */
  need(x: number, y: number, z: number, r: number, reach = Infinity) {
    if (this.away(x, y, z) > (reach + r) * this.near || !within(this.full, x, y, z, r)) return 0;
    return (within(this.mid, x, y, z, r) ? 1 : 0) | (within(this.hole, x, y, z, r) === 2 ? 0 : 2);
  }
}

export const sight = new Sight();
/** Shows something only in the views that need it. */
export function aim(o: THREE.Object3D, need: number) { o.visible = need > 0; if (need) o.layers.mask = need === 3 ? 1 : need === 2 ? 2 : 1 << MID_ONLY; }

/** Single things that a round puts somewhere or moves about: drawn only in the views that see them, and only while they are more than a few pixels. */
export class Loose {
  private list: { o: THREE.Object3D; skins: THREE.Mesh[]; c: THREE.Vector3; r: number }[] = [];
  /** Call it once the thing is complete. */
  add(o: THREE.Object3D) { this.list.push({ o, skins: [], c: new THREE.Vector3(), r: -1 }); }
  clear() { this.list.length = 0; }
  show() {
    for (const q of this.list) {
      if (!q.o.visible) continue;
      if (q.r < 0) this.measure(q);
      const e = q.o.matrixWorld.elements, { x, y, z } = q.c, s = Math.hypot(e[0], e[1], e[2]), r = q.r * s;
      // where it was in the last picture, so with a little room to have moved since
      const k = sight.need(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], r + 0.7, r * 260 + 6);
      for (const m of q.skins) aim(m, k);
    }
  }
  private measure(q: Loose['list'][number]) {
    const box = new THREE.Box3(), back = new THREE.Matrix4(), m4 = new THREE.Matrix4(), b = new THREE.Box3();
    q.o.updateWorldMatrix(true, true);
    back.copy(q.o.matrixWorld).invert();
    q.o.traverse((c) => {
      const m = c as THREE.Mesh;
      // what only the shadow maps see is none of its business, and lamps are switched by whoever owns them
      if (!m.isMesh || !m.layers.isEnabled(0) || m.userData.own) return;
      m.geometry.computeBoundingBox();
      box.union(b.copy(m.geometry.boundingBox!).applyMatrix4(m4.multiplyMatrices(back, m.matrixWorld)));
      q.skins.push(m);
    });
    box.getCenter(q.c);
    q.r = box.isEmpty() ? 0 : box.getSize(new THREE.Vector3()).length() / 2;
  }
}

/** Parts of a list of triangles, for the one drawing order that comes next. */
interface Cut { counts: Int32Array; offsets: Int32Array; n: number }
let next: Cut | null = null;
const STEPS = 40;
/** Teaches the context to draw several parts of a list with one order. */
export function bundle(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension('WEBGL_multi_draw') as { multiDrawElementsWEBGL(mode: number, c: Int32Array, co: number, type: number, o: Int32Array, oo: number, n: number): void } | null;
  const one = gl.drawElements;
  gl.drawElements = function (mode: number, count: number, type: number, offset: number) {
    const c = next;
    if (c === null) return one.call(gl, mode, count, type, offset);
    next = null;
    if (!c.n) return;
    if (c.n === 1) return one.call(gl, mode, c.counts[0], type, c.offsets[0]);
    if (ext) ext.multiDrawElementsWEBGL(mode, c.counts, 0, type, c.offsets, 0, c.n);
    else for (let i = 0; i < c.n; i++) one.call(gl, mode, c.counts[i], type, c.offsets[i]);
  };
}

/** Numbers that only the card needs: once they are there, the program lets go of its own copy. */
export function lean<T extends THREE.BufferAttribute>(a: T): T { a.onUpload(function (this: THREE.BufferAttribute) { this.array = new (this.array.constructor as Uint8ArrayConstructor)(0); }); return a; }

/** A piece of a place: its triangles, the ball around them, and between which distances it is drawn. */
export interface Piece { list: number[]; ball: THREE.Sphere; from?: number; to?: number; /** The floor it belongs to, if it is inside a house of many. */ floor?: number }
/**
 * Many pieces of a place in one mesh. Each view draws only the pieces in front of it that are near enough to matter, with
 * a single order, which is far less work for the browser than one order for each.
 */
export class Parts {
  readonly mesh: THREE.Mesh;
  private first: Int32Array;
  private size: Int32Array;
  private balls: Float64Array;
  private from: Float64Array;
  private to: Float64Array;
  private n: number;
  private floor: Int8Array;
  private cut: Cut;
  /** The parts in view by how far away they are, a few metres at a time. */
  private near: Int32Array;
  private rank: Int32Array;
  private step = new Int32Array(STEPS + 1);
  /** For any other picture: everything once, in its best version. */
  private whole: Cut;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, pieces: Piece[]) {
    // neighbours on the ground become neighbours in the list, so that what is seen together is one stretch
    const curve = (b: THREE.Sphere) => { let k = 0; const x = Math.round(b.center.x / 6) + 2048, z = Math.round(b.center.z / 6) + 2048; for (let i = 0; i < 12; i++) k += (((x >> i) & 1) + ((z >> i) & 1) * 2) * 4 ** i; return k; };
    const kind = (p: Piece) => (p.from ?? 0) * 1e4 + (p.to ?? 9e4), all_ = pieces.filter((p) => p.list.length).sort((a, b) => kind(b) - kind(a) || curve(a.ball) - curve(b.ball)), lists = all_.map((p) => p.list), balls = all_.map((p) => p.ball);
    this.from = Float64Array.from(all_, (p) => p.from || -1e9);
    this.to = Float64Array.from(all_, (p) => p.to ?? Infinity);
    this.floor = Int8Array.from(all_, (p) => p.floor ?? -1);
    const n = (this.n = lists.length), all = lists.reduce((k, l) => k + l.length, 0), ix = new Uint32Array(all);
    this.first = new Int32Array(n);
    this.size = new Int32Array(n);
    this.balls = new Float64Array(n * 4);
    this.cut = { counts: new Int32Array(n), offsets: new Int32Array(n), n: 0 };
    this.near = new Int32Array(n * 2);
    this.rank = new Int32Array(n);
    let at = 0;
    lists.forEach((l, i) => { ix.set(l, at); this.first[i] = at; this.size[i] = l.length; at += l.length; const b = balls[i]; this.balls.set([b.center.x, b.center.y, b.center.z, b.radius], i * 4); });
    { let k = 0; while (k < n && this.from[k] > 0) k++; const o = k < n ? this.first[k] : all; this.whole = { counts: Int32Array.of(all - o), offsets: Int32Array.of(o * 4), n: 1 }; }
    geo.setIndex(lean(new THREE.BufferAttribute(ix, 1)));
    // the renderer sorts by it, and could not work it out once the numbers are gone
    const all_box = new THREE.Box3(), ball = new THREE.Box3();
    for (const b of balls) all_box.union(b.getBoundingBox(ball));
    geo.boundingSphere = all_box.getBoundingSphere(new THREE.Sphere());
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.onBeforeRender = (_r, _s, cam) => { next = this.choose(cam); };
    this.mesh.onAfterRender = () => { next = null; };
  }
  private choose(cam: THREE.Camera): Cut | null {
    const e = sight, mid = cam === e.a;
    if (!mid && cam !== e.b) return this.whole;
    const { balls, first, size, cut, from, to, floor } = this, [lo, hi] = e.floors, P = mid ? e.mid : e.full, k_ = 1 / e.near;
    const { near, step, rank } = this;
    let m = 0, n = 0, end = -1;
    step.fill(0);
    for (let i = 0; i < this.n; i++) {
      if (floor[i] >= 0 && (floor[i] < lo || floor[i] > hi)) continue;
      const j = i * 4, x = balls[j], y = balls[j + 1], z = balls[j + 2], r = balls[j + 3], d = (e.away(x, y, z) - r) * k_;
      if (d >= to[i] || d < from[i]) continue;
      if (!within(P, x, y, z, r) || (!mid && within(e.hole, x, y, z, r) === 2)) continue;
      // what is near goes first: the card then need not colour what it hides
      const s = Math.min(STEPS - 1, d < 0 ? 0 : 1 + ((d / 9) | 0));
      step[s + 1]++;
      near[m] = s; near[m + this.n] = i;
      m++;
    }
    for (let s = 1; s <= STEPS; s++) step[s] += step[s - 1];
    for (let k = 0; k < m; k++) rank[step[near[k]]++] = near[k + this.n];
    for (let q = 0; q < m; q++) {
      const i = rank[q], k = size[i];
      // neighbours in the list become one longer part
      if (first[i] === end) cut.counts[n - 1] += k;
      else { cut.offsets[n] = first[i] * 4; cut.counts[n] = k; n++; }
      end = first[i] + k;
    }
    cut.n = n;
    return cut;
  }
}

/** Things that never move need not be asked where they are in every picture. */
export function still(o: THREE.Object3D) {
  o.updateMatrixWorld(true);
  o.updateMatrixWorld = (force?: boolean) => { if (force) THREE.Object3D.prototype.updateMatrixWorld.call(o, true); };
}
