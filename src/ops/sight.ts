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
  set(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld();
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    planes(this.vp, 1.015, this.full);
    planes(this.vp, MID * 1.015, this.mid);
    planes(this.vp, HOLE * 0.985, this.hole);
  }
  /** Which views need a ball: 1 the middle, 2 the rim, 3 both, 0 none. */
  need(x: number, y: number, z: number, r: number) {
    if (!within(this.full, x, y, z, r)) return 0;
    return (within(this.mid, x, y, z, r) ? 1 : 0) | (within(this.hole, x, y, z, r) === 2 ? 0 : 2);
  }
}

export const sight = new Sight();
/** Shows something only in the views that need it. */
export function aim(o: THREE.Object3D, need: number) { o.visible = need > 0; if (need) o.layers.mask = need === 3 ? 1 : need === 2 ? 2 : 1 << MID_ONLY; }

/** Parts of a list of triangles, for the one drawing order that comes next. */
interface Cut { counts: Int32Array; offsets: Int32Array; n: number }
let next: Cut | null = null;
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

/**
 * Many pieces of a place in one mesh. Each view draws the pieces it can see with a single order,
 * which is far less work for the browser than one order for each.
 */
export class Parts {
  readonly mesh: THREE.Mesh;
  private first: Int32Array;
  private size: Int32Array;
  private balls: Float64Array;
  private n: number;
  private cut: Cut;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, pieces: number[][], round: THREE.Sphere[]) {
    // neighbours on the ground become neighbours in the list, so that what is seen together is one stretch
    const curve = (b: THREE.Sphere) => { let k = 0; const x = Math.round(b.center.x / 6) + 2048, z = Math.round(b.center.z / 6) + 2048; for (let i = 0; i < 12; i++) k += (((x >> i) & 1) + ((z >> i) & 1) * 2) * 4 ** i; return k; };
    const order = pieces.map((_, i) => i).sort((a, b) => curve(round[a]) - curve(round[b])), lists = order.map((i) => pieces[i]), balls = order.map((i) => round[i]);
    const n = (this.n = lists.length), all = lists.reduce((k, l) => k + l.length, 0), ix = new Uint32Array(all);
    this.first = new Int32Array(n);
    this.size = new Int32Array(n);
    this.balls = new Float64Array(n * 4);
    this.cut = { counts: new Int32Array(n), offsets: new Int32Array(n), n: 0 };
    let at = 0;
    lists.forEach((l, i) => { ix.set(l, at); this.first[i] = at; this.size[i] = l.length; at += l.length; const b = balls[i]; this.balls.set([b.center.x, b.center.y, b.center.z, b.radius], i * 4); });
    geo.setIndex(new THREE.BufferAttribute(ix, 1));
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.onBeforeRender = (_r, _s, cam) => { next = this.choose(cam); };
    this.mesh.onAfterRender = () => { next = null; };
  }
  private choose(cam: THREE.Camera): Cut | null {
    const e = sight, mid = cam === e.a;
    if (!mid && cam !== e.b) return null; // some other picture: all of it
    const { balls, first, size, cut } = this, P = mid ? e.mid : e.full;
    let n = 0, end = -1;
    for (let i = 0; i < this.n; i++) {
      const k = size[i];
      if (!k) continue;
      const j = i * 4, x = balls[j], y = balls[j + 1], z = balls[j + 2], r = balls[j + 3];
      if (!within(P, x, y, z, r) || (!mid && within(e.hole, x, y, z, r) === 2)) continue;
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
