import * as THREE from 'three';
import { SHADE_LEAVES, words, type Level } from './level';
import { MID_ONLY, HOLE } from './lens';
import { SHADOW, type LevelMaps } from './surface';

/** Plants as the map lists them: kind, x, z, turn, size and a random number for each. */
export interface FloraData { kinds: string[]; box: number[]; n: number; data: string }
interface Light { o: number[]; s: number[]; ys: number[]; d: number[]; on: Float32Array; off: Float32Array }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Side of the squares in which plants are kept, and how far they are drawn. */
const CELL = 8, FAR = 118;
/** Cells of the leaf picture: column, row, width (in quarters). */
const FERN = [0, 0, 1], LEAF = [1, 0, 0.5], BANANA = [1.5, 0, 0.5], FROND = [2, 0, 1], BUSH = [3, 0, 1], BOUGH = [0, 1, 1], HEART = [1, 1, 1], VINE = [2, 1, 0.5], TUFT = [2.5, 1, 0.5], HERB = [3, 1, 0.5];
type Cell = number[];

/** Always the same plants, whoever plays. */
function dice(seed: number) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** Collects the triangles of one plant. Colour comes from the picture, `ao` darkens the inside, `bend` says how much wind moves a point. */
class Sheet {
  P: number[] = []; N: number[] = []; T: number[] = []; U: number[] = []; K: number[] = []; I: number[] = [];
  vert(p: THREE.Vector3, n: THREE.Vector3, t: THREE.Vector3, u: number, v: number, ao: number, bend: number) {
    this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.T.push(t.x, t.y, t.z); this.U.push(u, v); this.K.push(ao, bend);
    return this.P.length / 3 - 1;
  }
  /**
   * A leaf, frond or bough: a strip that leaves `o` in direction `a`, rises by `up` and droops by `drop`.
   * With `fold` it is creased along the middle like a gutter.
   */
  blade(o: THREE.Vector3, a: number, up: number, drop: number, len: number, wide: number, c: Cell, segs: number, q: { fold?: number; ao0?: number; ao1?: number; bend?: number; puff?: THREE.Vector3; puffy?: number; roll?: number; from?: number } = {}) {
    const { fold = 0, ao0 = 0.45, ao1 = 1, bend = 0.12, puff, puffy = 0, roll = 0, from = 0 } = q, side0 = V(Math.cos(a), 0, -Math.sin(a)), across = fold ? 3 : 2, u0 = c[0] / 4, u1 = (c[0] + c[2]) / 4, v0 = (c[1] + 1) / 2, dv = -0.5;
    let p = o.clone(), first = 0;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, e = up - drop * t, d = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), side = side0.clone().applyAxisAngle(d, roll), n = V().crossVectors(side, d).negate();
      if (n.y < 0 && !roll) n.negate();
      const k = from + (1 - from) * t, ao = ao0 + (ao1 - ao0) * Math.min(1, k * 1.3);
      for (let j = 0; j < across; j++) {
        const w = j / (across - 1) * 2 - 1, x = p.clone().addScaledVector(side, (w * wide) / 2).addScaledVector(n, Math.abs(w) * fold * wide * 0.5), m = n.clone().addScaledVector(side, -w * fold * 1.2).normalize();
        if (puff) m.lerp(x.clone().sub(puff).normalize(), puffy).normalize();
        const id = this.vert(x, m, side, u0 + (u1 - u0) * (w * 0.5 + 0.5), v0 + dv * (from + (1 - from) * t), ao, bend * k * k);
        if (!i && !j) first = id;
      }
      if (i < segs) p.addScaledVector(d, len / segs);
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < across - 1; j++) { const b = first + i * across + j; this.I.push(b, b + 1, b + across + 1, b, b + across + 1, b + across); }
    void (p = o);
    return this;
  }
  geometry() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(this.T, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 2));
    g.setIndex(this.I);
    return g;
  }
}

// ---- the plants, one builder per kind; `lod` 0 is the closest
const TAU = Math.PI * 2;
function fern(s: Sheet, lod: number) {
  const r = dice(7), n = [12, 9, 5][lod];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.4, l = 0.85 + r() * 0.35; s.blade(V(Math.sin(a) * 0.04, 0.02, Math.cos(a) * 0.04), a, 1.15 - r() * 0.30, 1.35 + r() * 0.45, l * 1.12, l * 0.46, FERN, [5, 3, 2][lod], { fold: lod ? 0 : 0.22, bend: 0.10, ao0: 0.30 }); }
}
function leafy(s: Sheet, lod: number) {
  const r = dice(11), n = [15, 10, 6][lod];
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, h = 0.25 + 0.85 * (i / n) + r() * 0.2, l = 0.72 + r() * 0.35, o = V(Math.sin(a) * 0.08 * h, h * 0.75, Math.cos(a) * 0.08 * h); if (lod < 2) s.blade(V(0, 0, 0), a, 1.42, 0.1, h * 0.76, 0.03, [1.24, 0, 0.02], 1, { ao0: 0.3, ao1: 0.5, bend: 0.03 }); s.blade(o, a, 0.95 - r() * 0.45, 1.2 + r() * 0.6, l, l * 0.42, i % 5 ? LEAF : BANANA, [5, 3, 1][lod], { fold: lod ? 0 : 0.25, bend: 0.11, ao0: 0.45 }); }
}
function bush(s: Sheet, lod: number) {
  const r = dice(13), n = [15, 9, 5][lod], c = V(0, 0.55, 0);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), up = 1.35 - (i / n) * 1.25, l = 0.85 + r() * 0.45; s.blade(V(Math.sin(a) * 0.05, 0.05 + 0.30 * r(), Math.cos(a) * 0.05), a, up, 0.45, l, l * 1.02, BUSH, lod ? 1 : 2, { puff: c, puffy: 0.55, bend: 0.10, ao0: 0.35, roll: (r() - 0.5) * 1.0 }); }
}
function tuft(s: Sheet, lod: number) { const r = dice(17), n = [6, 4, 2][lod]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(); s.blade(V(Math.sin(a) * 0.03, -0.02, Math.cos(a) * 0.03), a, 1.45 - r() * 0.3, 0.35, 0.62 + r() * 0.25, 0.46, TUFT, lod ? 1 : 2, { puff: V(0, -1.2, 0), puffy: 0.75, bend: 0.13, ao0: 0.35 }); } }
function herb(s: Sheet, lod: number) { const r = dice(19), n = [5, 3, 2][lod]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(); s.blade(V(0, -0.01, 0), a, 1.05 - r() * 0.4, 0.5, 0.42 + r() * 0.16, 0.34, HERB, lod ? 1 : 2, { puff: V(0, -0.6, 0), puffy: 0.6, bend: 0.05, ao0: 0.40 }); } }
function vine(s: Sheet, lod: number) {
  // creepers hang from high branches, crossing strips of one repeated picture
  for (const a of lod < 2 ? [0.3, 1.87] : [0.9]) for (let i = 0; i < 6; i++) { const sw = (h: number) => V(Math.sin(h * 0.9) * 0.16, 0, Math.cos(h * 0.7) * 0.12), y = 1.5 + i * 1.5; s.blade(V(0, y, 0).add(sw(y)), a, Math.PI / 2, 0, 1.5, 0.75, VINE, 1, { puff: V(0, y + 0.7, 0), puffy: 0.6, ao0: 0.7, ao1: 0.7, bend: 0.03 }); }
}
function palmHead(s: Sheet, lod: number, y: number, n: number, len: number, wide: number, seed: number) {
  const r = dice(seed);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.3, up = 1.25 - (i / n) * 1.35; s.blade(V(Math.sin(a) * 0.12, y, Math.cos(a) * 0.12), a, up, 1.0 + r() * 0.5, len * (0.85 + r() * 0.3), wide, FROND, [6, 4, 2][lod], { fold: lod > 1 ? 0 : 0.42, bend: 0.35, ao0: 0.45 }); }
}
/** Boughs around the branches of a tree, three crossing pictures each, so they look full from every side. */
function crown(s: Sheet, lod: number, seed: number, n: number, lo: number, hi: number, rad: number, size: number, cell: Cell) {
  const r = dice(seed), c = V(0, lo + (hi - lo) * 0.30, 0), m = Math.ceil(n * [1, 0.85, 0.55][lod]), k = [1, 1.08, 1.4][lod];
  for (let i = 0; i < m; i++) {
    const a = i * 2.39996 + r() * 0.6, t = (i + 0.5) / m, h = lo + (hi - lo) * Math.pow(t, 0.85) * 0.94, w = rad * Math.sqrt(Math.max(0.06, 1 - Math.pow(((h - lo) / (hi - lo)) * 1.05 - 0.25, 2))) * Math.pow(r(), 0.45), o = V(Math.sin(a) * w, h, Math.cos(a) * w), q = size * (0.75 + r() * 0.5) * k, ao = 0.55 + 0.45 * Math.min(1, (w / rad) * 0.6 + t * 0.6);
    const one = (dir: number, up: number, roll: number, back: number) => { const d = V(Math.sin(dir) * Math.cos(up), Math.sin(up), Math.cos(dir) * Math.cos(up)); s.blade(o.clone().addScaledVector(d, -q * back), dir, up, 0.35, q, q * (0.95 + r() * 0.25), cell, 1, { puff: c, puffy: 0.72, bend: 0.22, ao0: ao * 0.8, ao1: ao, roll }); };
    one(a + (r() - 0.5) * 0.9, 0.35 - r() * 0.8, (r() - 0.5) * 1.1, 0.35);
    const b = r() * 3.14;
    one(b, 1.25 - r() * 0.5, Math.PI / 2 + (r() - 0.5) * 0.7, 0.45);
    if (lod < 2) one(b + 1.57, 1.25 - r() * 0.5, Math.PI / 2 + (r() - 0.5) * 0.7, 0.45);
  }
}

/** Trunk with roots like walls at its foot, and a few limbs. `uv` in metres around and up. */
class Wood extends Sheet {
  trunk(R: (h: number, a: number) => number, height: number, rings: number, around: number, lean = 0, seed = 1) {
    const r = dice(seed), k1 = r() * 6, k2 = r() * 6, at = (h: number) => V(Math.sin(h * 0.13 + k1) * lean * h * 0.03, h, Math.cos(h * 0.11 + k2) * lean * h * 0.03), base = this.P.length / 3;
    for (let i = 0; i <= rings; i++) {
      const h = Math.pow(i / rings, 1.7) * height, c = at(h);
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * TAU, q = R(h, a), e = 0.04, da = (R(h, a + e) - R(h, a - e)) / (2 * e), dh = (R(h + 0.1, a) - R(Math.max(0, h - 0.1), a)) / (h > 0.1 ? 0.2 : 0.1);
        const rad = V(Math.sin(a), 0, Math.cos(a)), tan = V(Math.cos(a), 0, -Math.sin(a)), n = rad.clone().multiplyScalar(q).addScaledVector(tan, -da).normalize().add(V(0, -dh, 0)).normalize();
        this.vert(c.clone().addScaledVector(rad, q), n, tan, (j / around) * Math.max(1, Math.round((TAU * R(4, 0.3)) / 1.6)) * 1.6, h, Math.min(1, 0.45 + h * 0.22) * (0.75 + 0.25 * Math.min(1, q / (R(h, a + 0.25) + 1e-3))), 0);
      }
    }
    const w = around + 1;
    for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) { const b = base + i * w + j; this.I.push(b, b + 1, b + w + 1, b, b + w + 1, b + w); }
    return at;
  }
  limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, n: number) {
    const d = b.clone().sub(a), L = d.length(), base = this.P.length / 3;
    d.divideScalar(L);
    const u = V(0, 1, 0).cross(d).normalize(), w = V().crossVectors(d, u);
    for (const [e, q] of [[0, r0], [1, r1]]) for (let j = 0; j <= n; j++) { const t = (j / n) * TAU, x = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); this.vert(a.clone().addScaledVector(d, L * e).addScaledVector(x, q), x, w, (j / n) * 1.6, L * e, 0.9, 0); }
    for (let j = 0; j < n; j++) { const k = base + j; this.I.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2); }
  }
}
function giant(s: Wood, lod: number, v: number) {
  const r = dice(31 + v), fins = 5 + v, th = Array.from({ length: fins }, (_, i) => ((i + 0.3 * r()) / fins) * TAU), am = th.map(() => 0.9 + r() * 0.7), H = 36;
  const R = (h: number, a: number) => { let b = 0; for (let i = 0; i < fins; i++) { const d = Math.abs(Math.atan2(Math.sin(a - th[i]), Math.cos(a - th[i]))), k = Math.exp(-h / 1.7) * am[i]; b = Math.max(b, k * Math.exp(-Math.pow(d / (0.085 + 0.05 * h), 1.6))); } return 0.80 * (1 - (h / H) * 0.52) + 0.22 * Math.exp(-h / 3) + b * 1.7 + 0.025 * Math.sin(a * 7 + h * 0.6); };
  const at = s.trunk(R, H, [22, 12, 6][lod], [64, 30, 9][lod], 0.5, 40 + v);
  if (lod < 2) for (let i = 0; i < 6; i++) { const h = 21 + i * 2.2, a = i * 2.4 + v, o = at(h); s.limb(o, o.clone().add(V(Math.sin(a) * 5.5, 3.0 + i * 0.3, Math.cos(a) * 5.5)), 0.34 - i * 0.02, 0.10, lod ? 5 : 8); }
}
function tall(s: Wood, lod: number, v: number) {
  const r = dice(51 + v), k = r() * 6, fl = 3 + v, H = 19;
  const R = (h: number, a: number) => 0.235 * (1 - (h / H) * 0.6) + 0.10 * Math.exp(-h / 0.7) * (1 + 0.8 * Math.max(0, Math.cos(a * fl + k))) + 0.008 * Math.sin(a * 5 + h);
  const at = s.trunk(R, H, [13, 7, 4][lod], [18, 9, 5][lod], 1.1, 60 + v);
  if (lod < 2) for (let i = 0; i < 5; i++) { const h = 11 + i * 1.5, a = i * 2.4 + v * 1.3, o = at(h); s.limb(o, o.clone().add(V(Math.sin(a) * 2.4, 1.6, Math.cos(a) * 2.4)), 0.09, 0.03, 4); }
}

/** Flat-topped tree of the dry plateau: a short trunk that opens into bent limbs. */
function thorn(s: Wood, lod: number, v: number) {
  const r = dice(111 + v), at = s.trunk((h, a) => 0.17 * (1 - h / 9) + 0.07 * Math.exp(-h / 0.35) + 0.012 * Math.sin(a * 5 + h * 2), 2.5, [8, 5, 3][lod], [12, 7, 5][lod], 2.4, 112 + v), n = lod < 2 ? 6 : 3;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.7, o = at(1.7 + (i % 3) * 0.35), k = V(o.x + Math.sin(a) * 0.95, 3.05 + r() * 0.4, o.z + Math.cos(a) * 0.95), e = V(Math.sin(a + 0.25) * (2.1 + r() * 0.7), 4.25 + r() * 0.35, Math.cos(a + 0.25) * (2.1 + r() * 0.7)); s.limb(o, k, 0.10, 0.065, lod ? 4 : 6); s.limb(k, e, 0.065, 0.025, lod ? 3 : 5); }
}

/** How each kind is built, how far each version reaches and how much it hides: radius, height and thickness for scale 1. */
interface Kind { leaves?: (s: Sheet, lod: number, v: number) => void; wood?: (s: Wood, lod: number, v: number) => void; variants: number; reach: number[]; veil: [number, number, number]; gloss: number; through: number; sway: number; /** Colour of its own. */ hue?: [number, number, number] }
const KINDS: Record<string, Kind> = {
  gigante: { variants: 2, reach: [16, 45, FAR], veil: [0, 0, 0], gloss: 0.5, through: 0.7, sway: 1, wood: giant, leaves: (s, l, v) => crown(s, l, 71 + v, 46, 22, 39, 9.5, 5.2, BOUGH) },
  alto: { variants: 3, reach: [12, 38, FAR], veil: [0, 0, 0], gloss: 0.5, through: 0.7, sway: 1, wood: tall, leaves: (s, l, v) => crown(s, l, 81 + v, 25, 10.5, 21.5, 3.7, 2.7, v === 1 ? HEART : BOUGH) },
  fino: { variants: 2, reach: [12, 32, 85], veil: [0, 0, 0], gloss: 0.6, through: 0.8, sway: 1.2, wood: (s, l, v) => s.trunk((h) => 0.058 * (1 - h / 11) + 0.02 * Math.exp(-h / 0.3), 7.4, [7, 4, 2][l], [8, 5, 3][l], 2.2, 90 + v), leaves: (s, l, v) => crown(s, l, 91 + v, 12, 3.1, 8.2, 1.25, 1.25, v ? HEART : BOUGH) },
  dendem: { variants: 1, reach: [15, 42, 100], veil: [0.5, 1.2, 0.4], gloss: 0.9, through: 0.45, sway: 1, wood: (s, l) => s.trunk((h, a) => 0.17 + 0.05 * Math.abs(Math.sin(h * 9 + a * 2)) * Math.min(1, h) + 0.06 * Math.exp(-h / 0.4), 3.5, [16, 7, 3][l], [16, 8, 5][l], 0.8, 95), leaves: (s, l) => palmHead(s, l, 3.4, [20, 15, 9][l], 3.5, 1.25, 97) },
  acacia: { variants: 2, reach: [18, 48, FAR], veil: [0, 0, 0], gloss: 0.35, through: 0.8, sway: 0.9, wood: thorn, leaves: (s, l, v) => crown(s, l, 121 + v, 30, 4.0, 5.3, 3.3, 1.75, BOUGH) },
  capim: { variants: 1, reach: [10, 24, 55], veil: [0.3, 0.62, 0.6], gloss: 0.35, through: 0.9, sway: 1.5, hue: [1.95, 1.35, 0.62], leaves: tuft },
  coqueiro: { variants: 1, reach: [18, 50, 110], veil: [0, 0, 0], gloss: 0.9, through: 0.4, sway: 1.4, wood: (s, l) => s.trunk((h) => 0.125 * (1 - h / 24) + 0.10 * Math.exp(-h / 0.35) + 0.006 * Math.sin(h * 26), 8.2, [22, 9, 4][l], [12, 8, 5][l], 3.0, 99), leaves: (s, l) => palmHead(s, l, 8.15, [22, 16, 9][l], 3.1, 1.0, 101) },
  feto: { variants: 1, reach: [11, 26, 62], veil: [0.62, 0.95, 1.1], gloss: 0.35, through: 0.85, sway: 1, leaves: fern },
  folha: { variants: 1, reach: [11, 26, 70], veil: [0.55, 1.55, 1.3], gloss: 1, through: 0.8, sway: 1, leaves: leafy },
  arbusto: { variants: 1, reach: [12, 28, 80], veil: [0.75, 1.45, 1.5], gloss: 0.8, through: 0.7, sway: 1, leaves: bush },
  moita: { variants: 1, reach: [9, 20, 48], veil: [0.3, 0.7, 0.6], gloss: 0.3, through: 0.8, sway: 1.3, leaves: tuft },
  erva: { variants: 1, reach: [8, 18, 42], veil: [0.2, 0.35, 0.4], gloss: 0.6, through: 0.8, sway: 1, leaves: herb },
  liana: { variants: 1, reach: [15, 40, 80], veil: [0, 0, 0], gloss: 0.6, through: 0.8, sway: 1, leaves: vine },
};

const COMMON = `
  #ifdef FALLS
    uniform mat3 uFall;
  #endif
  uniform mat4 uSunM; uniform float uTime, uSway; uniform vec3 uGrid0, uGrid1, uDim; uniform vec4 uYs; uniform highp sampler3D uAmb;
  attribute vec4 aAt, aHow; attribute vec3 aT; attribute vec2 aK;
  varying vec3 vN, vT, vP, vUp, vDn; varying vec2 vU; varying vec3 vS; varying vec3 vTint;
  vec3 place( vec3 p ) { return vec3( p.x * aHow.x + p.z * aHow.y, p.y, p.z * aHow.x - p.x * aHow.y ); }
  // light in the air, kept at four heights over the ground
  vec3 air( vec3 w, float h, float side ) { float k = h < uYs.y ? ( h - uYs.x ) / ( uYs.y - uYs.x ) : h < uYs.z ? 1. + ( h - uYs.y ) / ( uYs.z - uYs.y ) : 2. + ( h - uYs.z ) / ( uYs.w - uYs.z );
    vec3 g = vec3( ( w.xz - uGrid0.xy ) / uGrid1.xy, clamp( k, 0., 3. ) ); return textureLod( uAmb, vec3( ( g.x + .5 ) / uDim.x, ( g.y + .5 ) / uDim.y, ( g.z + .5 + side * 4. ) / 8. ), 0. ).rgb; }
  void grow( out vec3 w, out float h ) {
    vec3 p = place( position ) * aAt.w; h = p.y; w = aAt.xyz + p;
    #ifndef STILL
      float k = aK.y * uSway * aAt.w, t = uTime * 1.35 + aHow.w * 40.; w += vec3( sin( t + w.x * .7 ) + .45 * sin( t * 2.7 + w.z * 2.1 ), .30 * sin( t * 1.9 + w.x * 1.7 ), cos( t * .83 + w.z * .6 ) ) * k * .42;
    #endif
    #ifdef FALLS
      w = aAt.xyz + uFall * ( w - aAt.xyz );
    #endif
  }`;

/** Lets the sun shine on, and through, everything that grows. */
function leafMaterial(u: Record<string, THREE.IUniform>, wood: boolean, falls = false) {
  return new THREE.ShaderMaterial({
    uniforms: u, defines: falls ? { FALLS: '' } : {}, side: wood ? THREE.FrontSide : THREE.DoubleSide, alphaToCoverage: !wood,
    vertexShader: `${COMMON}
      void main(){ vec3 w; float h; grow( w, h ); vN = place( normal ); vT = place( aT );
        #ifdef FALLS
          vN = uFall * vN; vT = uFall * vT;
        #endif
        vP = w; vU = uv; float a = aK.x;
        vUp = air( w, h, 0. ) * a; vDn = air( w, h, 1. ) * a * .8; vS = ( uSunM * vec4( w, 1. ) ).xyz; vTint = mix( vec3( .82, .86, .70 ), vec3( 1.12, 1.10, .92 ), aHow.z );
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1. ); }`,
    fragmentShader: `${SHADOW.read}
      uniform highp sampler2DShadow uSunT; uniform vec3 uSunC, uSunD; uniform vec4 uFlash; uniform vec2 uSoft; ${wood ? 'uniform mediump sampler2DArray uCol, uNrm; uniform float uLayer; uniform sampler2D uGrime;' : 'uniform sampler2D uC, uN;'} uniform vec2 uLook; uniform vec3 uHue; uniform float uMoss;
      varying vec3 vN, vT, vP, vUp, vDn, vS, vTint; varying vec2 vU;
      float sun( vec3 q ) { q.z -= .00035; if ( any( lessThan( q, vec3( 0. ) ) ) || any( greaterThan( q, vec3( 1. ) ) ) ) return uSoft.y;
        float f = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); vec2 k = vec2( cos( f ), sin( f ) ) * uSoft.x; mat2 t = mat2( k.x, k.y, -k.y, k.x );
        return .25 * ( shadowAt( uSunT, vec3( q.xy + t * vec2( .35, 0. ), q.z ) ) + shadowAt( uSunT, vec3( q.xy + t * vec2( -.45, .5 ), q.z ) ) + shadowAt( uSunT, vec3( q.xy + t * vec2( .1, -.85 ), q.z ) ) + shadowAt( uSunT, vec3( q.xy + t * vec2( .6, .75 ), q.z ) ) ); }
      void main(){
        vec3 n = normalize( vN ), T = normalize( vT ), B = cross( n, T ), v = normalize( cameraPosition - vP );` + (wood ? `
        vec2 q = vU / 1.6; vec3 nr = texture( uNrm, vec3( q, uLayer ) ).rgb, col = texture( uCol, vec3( q, uLayer ) ).rgb * vTint; float gr = texture2D( uGrime, vec2( vU.x, vP.y ) / 5.12 ).r;
        col = mix( col, vec3( .050, .078, .020 ) * ( .6 + gr ), smoothstep( .35, .8, gr + .55 * exp( -vU.y * .35 ) - .28 ) * .85 * uMoss ); vec2 b = nr.xy * 2. - 1.; n = normalize( T * b.x + B * b.y + n * .75 ); const float through = 0.; float gloss = .25;` : `
        vec4 c = texture2D( uC, vU ); vec2 d = vec2( length( dFdx( vU * vec2( 4096., 2048. ) ) ), length( dFdy( vU * vec2( 4096., 2048. ) ) ) );
        // far away a leaf is thinner than a pixel; without help whole trees would fade out
        float al = c.a * ( 1. + max( 0., log2( max( max( d.x, d.y ), 1. ) ) ) * .13 ); al = clamp( ( al - .5 ) / max( fwidth( al ), .02 ) + .5, 0., 1. ); if ( al < .04 ) discard;
        vec3 nr = texture2D( uN, vU ).rgb, col = c.rgb * vTint * uHue; vec2 b = nr.xy * 2. - 1.; float f = gl_FrontFacing ? 1. : -1.; n = normalize( T * b.x * .8 - B * b.y * .8 + n ) * f; float through = uLook.y * ( .35 + .65 * nr.b ), gloss = uLook.x;`) + `
        float nl = dot( n, uSunD ), sh = uSunC.r > 0. ? sun( vS ) : 0.; vec3 L = uSunC * sh, amb = mix( vDn, vUp, n.y * .5 + .5 );
        vec3 o = col * ( amb + L * max( nl, 0. ) ) + col * vec3( 1.5, 1.45, .55 ) * through * ( L * max( -nl, 0. ) * .75 + vUp * .22 );
        // waxy leaves mirror the bright canopy, and glint in the sun
        vec3 r = reflect( -v, n ); float fr = .028 + .16 * pow( 1. - max( dot( n, v ), 0. ), 5. ); o += vUp * fr * gloss * smoothstep( -.1, .8, r.y ) * .8; o += L * pow( max( dot( r, uSunD ), 0. ), 30. ) * gloss * .16 * step( 0., nl );
        vec3 fd = uFlash.xyz - vP; o += col * vec3( 1., .69, .4 ) * uFlash.w * max( dot( n, normalize( fd ) ), 0.15 ) / ( 1. + dot( fd, fd ) );
        gl_FragColor = vec4( o * .3183, ${wood ? '1.' : 'al'} ); }`,
  });
}
function shadeMaterial(u: Record<string, THREE.IUniform>, wood: boolean, falls = false) {
  return new THREE.ShaderMaterial({
    uniforms: u, defines: falls ? { FALLS: '' } : {}, side: THREE.DoubleSide,
    vertexShader: `#define STILL\n${COMMON}\nvoid main(){ vec3 w; float h; grow( w, h ); vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1. ); }`,
    fragmentShader: wood ? 'void main(){ gl_FragColor = vec4( 1. ); }' : 'uniform sampler2D uC; varying vec2 vU; void main(){ if ( texture2D( uC, vU ).a < .42 ) discard; gl_FragColor = vec4( 1. ); }',
  });
}

/** One version of one plant in one of the two views. */
interface Batch { mesh: THREE.Mesh; buf: THREE.InstancedInterleavedBuffer; n: number }
interface Crop { name: string; kind: Kind; v: number; at: Float32Array; all: THREE.InstancedInterleavedBuffer[]; own: Record<string, THREE.IUniform>; start: Uint32Array; n: number; /** by lod, then view, then part */ sets: { batches: Batch[] }[][] }

/** Everything that grows in one place. */
export class Flora {
  group = new THREE.Group();
  private crops: Crop[] = [];
  private u: Record<string, THREE.IUniform>;
  private tex: THREE.Texture[] = [];
  private amb: { on: THREE.Data3DTexture; off: THREE.Data3DTexture };
  private nx: number;
  private nz: number;
  private x0: number;
  private z0: number;
  private low: Float32Array;
  private tall: Float32Array;
  private seen = { p: V(1e9), q: new THREE.Quaternion(), fov: 0, aspect: 0 };
  private everything = false;
  private level: Level;

  constructor(data: FloraData, pics: THREE.Texture[], r: THREE.WebGLRenderer, level: Level, maps: LevelMaps, light: Light) {
    this.level = level;
    const A = words(data.data), [x0, x1, z0, z1] = data.box, nx = (this.nx = Math.ceil((x1 - x0) / CELL)), nz = (this.nz = Math.ceil((z1 - z0) / CELL));
    this.x0 = x0;
    this.z0 = z0;
    this.low = new Float32Array(nx * nz).fill(1e9);
    this.tall = new Float32Array(nx * nz).fill(-1e9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) { const y = level.land(x0 + (i + a) * CELL, z0 + (j + b) * CELL), k = j * nx + i; this.low[k] = Math.min(this.low[k], y); this.tall[k] = Math.max(this.tall[k], y); }
    const list = data.kinds.map(() => [] as number[][]);
    for (let i = 0; i < data.n; i++) {
      const [k, x, z, a, s, t] = A.subarray(i * 6, i * 6 + 6), X = x0 + (x / 65535) * (x1 - x0), Z = z0 + (z / 65535) * (z1 - z0), q = (a / 65535) * TAU;
      list[k].push([Math.min(nz - 1, Math.floor((Z - z0) / CELL)) * nx + Math.min(nx - 1, Math.floor((X - x0) / CELL)), X, level.land(X, Z) - 0.03, Z, (s / 65535) * 4, Math.cos(q), Math.sin(q), t / 65535, (t * 0.61803 + x * 0.013) % 1]);
    }
    const col = merge(r, pics[0], pics[1]), nrm = pics[2];
    nrm.flipY = false;
    nrm.anisotropy = 2;
    this.tex = [col, nrm, pics[0], pics[1]];
    this.amb = { on: air(light, light.on), off: light.off === light.on ? air(light, light.on) : air(light, light.off) };
    const bark = level.data.tiles.indexOf('bark');
    this.u = {
      uC: { value: col }, uN: { value: nrm }, uSunT: { value: null }, uSunM: { value: level.sun.shadow.matrix }, uSunC: { value: V() }, uSunD: { value: level.sunDir }, uSoft: { value: new THREE.Vector2(1.6 / 4096, 0.25) }, uTime: { value: 0 }, uFlash: { value: new THREE.Vector4() },
      uAmb: { value: this.amb.on }, uGrid0: { value: V(light.o[0], light.o[2]) }, uGrid1: { value: V(light.s[0], light.s[2]) }, uDim: { value: V(light.d[0], light.d[2], light.d[1]) }, uYs: { value: new THREE.Vector4(...light.ys) },
      uCol: { value: maps.color }, uNrm: { value: maps.bump }, uGrime: { value: maps.grime }, uLayer: { value: bark },
    };
    data.kinds.forEach((name, k) => {
      const kind = KINDS[name];
      for (let v = 0; v < kind.variants; v++) {
        const mine = list[k].filter((_, i) => i % kind.variants === v).sort((a, b) => a[0] - b[0]);
        if (!mine.length) continue;
        const at = new Float32Array(mine.length * 8), start = new Uint32Array(nx * nz + 1);
        mine.forEach((m, i) => { at.set([m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]], i * 8); start[m[0] + 1]++; });
        for (let i = 0; i < nx * nz; i++) start[i + 1] += start[i];
        const own = { ...this.u, uSway: { value: kind.sway }, uLook: { value: new THREE.Vector2(kind.gloss, kind.through) }, uHue: { value: V(...(kind.hue ?? [1, 1, 1])).multiply(V(...((level.data.green ?? [1, 1, 1]) as [number, number, number]))) }, uMoss: { value: level.data.green ? 0 : 1 } }, mats = [kind.leaves && leafMaterial(own, false), kind.wood && leafMaterial(own, true)];
        const crop: Crop = { name, kind, v, at, all: [], own, start, n: mine.length, sets: [] };
        for (let l = 0; l < 3; l++) {
          const geos = [kind.leaves && build(new Sheet(), kind.leaves, l, v), kind.wood && build(new Wood(), kind.wood, l, v)];
          crop.sets.push([0, 1].map((view) => {
            const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(mine.length * 8), 8, 1);
            buf.setUsage(THREE.DynamicDrawUsage);
            const batches: Batch[] = [];
            geos.forEach((g, part) => {
              if (!g) return;
              const q = view ? share(g) : g;
              q.setAttribute('aAt', new THREE.InterleavedBufferAttribute(buf, 4, 0));
              q.setAttribute('aHow', new THREE.InterleavedBufferAttribute(buf, 4, 4));
              q.instanceCount = 0;
              const m = new THREE.Mesh(q, mats[part]!);
              m.frustumCulled = false;
              m.matrixAutoUpdate = false;
              m.layers.set(view ? 1 : MID_ONLY);
              // near things first, and trunks before leaves: they hide more for less
              m.renderOrder = part ? -3 + l * 0.1 : -2 + l * 0.2;
              this.group.add(m);
              batches.push({ mesh: m, buf, n: 0 });
            });
            return { batches };
          }));
          // the sun sees everything once, in its middle version
          if (l === 1) geos.forEach((g, part) => {
            if (!g) return;
            const q = share(g), all = new THREE.InstancedInterleavedBuffer(at, 8, 1);
            crop.all.push(all);
            q.setAttribute('aAt', new THREE.InterleavedBufferAttribute(all, 4, 0));
            q.setAttribute('aHow', new THREE.InterleavedBufferAttribute(all, 4, 4));
            q.instanceCount = mine.length;
            const m = new THREE.Mesh(q, mats[part]!);
            m.customDepthMaterial = shadeMaterial(own, !!part);
            m.castShadow = true;
            m.frustumCulled = false;
            m.matrixAutoUpdate = false;
            m.layers.set(SHADE_LEAVES);
            this.group.add(m);
          });
        }
        this.crops.push(crop);
      }
    });
  }
  power(on: boolean) { this.u.uAmb.value = on ? this.amb.on : this.amb.off; }
  /** Light of a shot for a moment. */
  flash(p: THREE.Vector3, k: number) { (this.u.uFlash.value as THREE.Vector4).set(p.x, p.y, p.z, k); }

  private planes(m: THREE.Matrix4, k: number) {
    const e = m.elements, row = (i: number) => [e[i], e[i + 4], e[i + 8], e[i + 12]], w = row(3), out: number[][] = [];
    for (const i of [0, 1]) for (const s of [1, -1]) { const r = row(i), p = w.map((v, j) => v * k + s * r[j]), l = Math.hypot(p[0], p[1], p[2]); out.push(p.map((v) => v / l)); }
    return out;
  }
  private vp = new THREE.Matrix4();
  private order: { k: number; d: number; mid: boolean; rim: boolean }[] = [];
  /** Chooses what each of the two views of the lens has to draw. */
  update(cam: THREE.PerspectiveCamera, t: number) {
    const u = this.u, sun = this.level.sun;
    u.uTime.value = t;
    u.uSunT.value = sun.shadow.map?.depthTexture ?? null;
    (u.uSunC.value as THREE.Vector3).set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity);
    if (this.everything) return;
    const s = this.seen, p = cam.position;
    if (s.p.distanceTo(p) < 0.35 && Math.abs(s.q.dot(cam.quaternion)) > 0.99985 && s.fov === cam.fov && s.aspect === cam.aspect) return;
    s.p.copy(p); s.q.copy(cam.quaternion); s.fov = cam.fov; s.aspect = cam.aspect;
    cam.updateMatrixWorld();
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    // a little more than fits, since the lists are kept while the camera moves only slightly
    const full = this.planes(this.vp, 1.06), mid = this.planes(this.vp, 0.55), hole = this.planes(this.vp, HOLE * 0.93);
    this.pick(p, (x, z, lo, hi) => {
      const h = CELL / 2 + 1.5, y = (lo + hi) / 2, e = (hi - lo) / 2, side = (l: number[][]) => { let all = true; for (const q of l) { const d = q[0] * x + q[1] * y + q[2] * z + q[3], r = (Math.abs(q[0]) + Math.abs(q[2])) * h + Math.abs(q[1]) * e; if (d < -r) return 0; if (d < r) all = false; } return all ? 2 : 1; };
      if (!side(full)) return 0;
      return (side(mid) ? 1 : 0) + (side(hole) === 2 ? 0 : 2);
    });
  }
  private pick(p: THREE.Vector3, view: (x: number, z: number, lo: number, hi: number) => number, bias = 0) {
    const { nx, nz, x0, z0, order } = this;
    order.length = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, d = Math.max(0, Math.hypot(x - p.x, z - p.z) - CELL * 0.6);
      if (d > FAR) continue;
      const k = j * nx + i, v = view(x, z, this.low[k] - 0.5, this.tall[k] + 44);
      if (v) order.push({ k, d, mid: (v & 1) > 0, rim: (v & 2) > 0 });
    }
    order.sort((a, b) => a.d - b.d);
    for (const c of this.crops) {
      for (const l of c.sets) for (const v of l) for (const b of v.batches) b.n = 0;
      for (const o of order) {
        const a = c.start[o.k], b = c.start[o.k + 1];
        if (a === b) continue;
        const [r0, r1, r2] = c.kind.reach, l = o.d + bias < r0 ? 0 : o.d + bias < r1 ? 1 : o.d < r2 ? 2 : -1;
        if (l < 0) continue;
        const src = c.at.subarray(a * 8, b * 8);
        for (const v of [0, 1]) if (v ? o.rim : o.mid) { const s = c.sets[l][v].batches; (s[0].buf.array as Float32Array).set(src, s[0].n * 8); for (const q of s) q.n += b - a; }
      }
      for (const l of c.sets) for (const v of l) {
        const f = v.batches[0];
        for (const b of v.batches) { (b.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = b.n; b.mesh.visible = b.n > 0; }
        if (f.n) { f.buf.clearUpdateRanges(); f.buf.addUpdateRange(0, f.n * 8); f.buf.needsUpdate = true; }
      }
    }
  }
  /** For pictures in all directions from one point, or back to normal. */
  around(p: THREE.Vector3 | null) {
    this.everything = !!p;
    this.seen.p.set(1e9, 0, 0);
    for (const c of this.crops) for (const l of c.sets) l[1].batches.forEach((b) => b.mesh.layers.set(p ? 0 : 1));
    if (p) { this.pick(p, () => 2, 40); this.u.uSunT.value = this.level.sun.shadow.map?.depthTexture ?? null; }
  }

  private alone: { group: THREE.Group; crop: Crop; i: number; size: number } | null = null;
  /** Takes the giant next to p out of the crowd, so that it can fall. Returns what turns it. */
  pluck(p: THREE.Vector3) {
    this.replant();
    let best: Crop | null = null, at = 0, d = Infinity;
    for (const c of this.crops) if (c.name === 'gigante') for (let i = 0; i < c.n; i++) { const e = Math.hypot(c.at[i * 8] - p.x, c.at[i * 8 + 2] - p.z); if (e < d) { d = e; best = c; at = i; } }
    const c = best!, own = c.at.slice(at * 8, at * 8 + 8), group = new THREE.Group(), turn = { value: new THREE.Matrix3() }, u = { ...c.own, uFall: turn }, buf = new THREE.InstancedInterleavedBuffer(own, 8, 1);
    [[c.kind.leaves, false], [c.kind.wood, true]].forEach(([make, wood]) => {
      const g = wood ? build(new Wood(), make as Kind['wood'] & object, 0, c.v) : build(new Sheet(), make as Kind['leaves'] & object, 0, c.v);
      g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(buf, 4, 0));
      g.setAttribute('aHow', new THREE.InterleavedBufferAttribute(buf, 4, 4));
      g.instanceCount = 1;
      const m = new THREE.Mesh(g, leafMaterial(u, !!wood, true)), s = new THREE.Mesh(g, m.material);
      s.customDepthMaterial = shadeMaterial(u, !!wood, true);
      s.castShadow = true;
      s.layers.set(SHADE_LEAVES);
      m.renderOrder = -2;
      for (const o of [m, s]) { o.frustumCulled = false; group.add(o); }
    });
    this.alone = { group, crop: c, i: at, size: own[3] };
    c.at[at * 8 + 3] = 0;
    this.fresh(c);
    this.group.add(group);
    return (m: THREE.Matrix3) => { turn.value.copy(m); };
  }
  private fresh(c: Crop) { for (const b of c.all) b.needsUpdate = true; this.seen.p.set(1e9, 0, 0); }
  /** Puts the tree back, for a new round. */
  replant() {
    const a = this.alone;
    if (!a) return;
    a.crop.at[a.i * 8 + 3] = a.size;
    this.fresh(a.crop);
    this.group.remove(a.group);
    a.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.customDepthMaterial?.dispose(); } });
    this.alone = null;
    this.level.sun.shadow.needsUpdate = true;
  }

  /** Share of the view between two points that plants let through. */
  veil(a: THREE.Vector3, b: THREE.Vector3) {
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-6, L = Math.sqrt(L2), done = new Set<number>();
    let thick = 0;
    for (let s = 0; s <= L + CELL * 0.5; s += CELL * 0.5) {
      const X = a.x + (dx / L) * Math.min(s, L), Z = a.z + (dz / L) * Math.min(s, L);
      for (const ox of [-1, 1]) for (const oz of [-1, 1]) {
        const i = Math.floor((X + ox - this.x0) / CELL), j = Math.floor((Z + oz - this.z0) / CELL), k = j * this.nx + i;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz || done.has(k)) continue;
        done.add(k);
        for (const c of this.crops) {
          const [r, h, q] = c.kind.veil;
          if (!r) continue;
          for (let n = c.start[k]; n < c.start[k + 1]; n++) {
            const o = n * 8, sc = c.at[o + 3], px = c.at[o] - a.x, pz = c.at[o + 2] - a.z, t = (px * dx + pz * dz) / L2;
            if (t < 0.02 || t > 1) continue;
            const R = r * sc, d2 = (px - dx * t) ** 2 + (pz - dz * t) ** 2;
            if (d2 > R * R) continue;
            const over = a.y + (b.y - a.y) * t - c.at[o + 1] - h * sc;
            if (over < 0) { thick += q * Math.min(1, Math.sqrt(R * R - d2) * 2) * Math.min(1, -over * 3); if (thick > 5) return 0; }
          }
        }
      }
    }
    return Math.exp(-thick);
  }

  dispose() {
    for (const t of [...this.tex, this.amb.on, this.amb.off]) t.dispose();
    this.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.customDepthMaterial?.dispose(); });
  }
}
function build<S extends Sheet>(s: S, f: (s: S, lod: number, v: number) => void, l: number, v: number) { f(s, l, v); return s.geometry(); }
/** The same triangles, with room for other instances. */
function share(g: THREE.InstancedBufferGeometry) { const q = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aT', 'uv', 'aK']) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); return q; }

/** Colour and outline of the leaves in one picture. They are stored apart, so that no colour is lost under see-through pixels. */
function merge(r: THREE.WebGLRenderer, c: THREE.Texture, a: THREE.Texture) {
  c.flipY = a.flipY = false;
  c.colorSpace = THREE.SRGBColorSpace;
  for (const t of [c, a]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const w = (c.image as HTMLImageElement).width, h = (c.image as HTMLImageElement).height;
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { c: { value: c }, a: { value: a } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'uniform sampler2D c, a; varying vec2 u; void main(){ gl_FragColor = vec4( texture2D( c, u ).rgb, texture2D( a, u ).r ); }' }));
  q.frustumCulled = false;
  const was = r.getRenderTarget();
  r.setRenderTarget(rt);
  r.render(q, new THREE.Camera());
  r.setRenderTarget(was);
  q.material.dispose();
  q.geometry.dispose();
  return rt.texture;
}
/** Light from above in the first four layers, from below in the other four. */
function air(g: Light, a: Float32Array) {
  const [nx, ny, nz] = g.d, d = new Uint16Array(nx * nz * 8 * 4), H = THREE.DataUtils.toHalfFloat;
  for (let s = 0; s < 2; s++) for (let y = 0; y < 4; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const q = ((Math.min(y, ny - 1) * nz + z) * nx + x) * 18, o = (((s * 4 + y) * nz + z) * nx + x) * 4;
    // leaves catch light from the sides as well
    for (let c = 0; c < 3; c++) d[o + c] = H(a[q + (s ? 9 : 6) + c] * 0.7 + (a[q + c] + a[q + 3 + c] + a[q + 12 + c] + a[q + 15 + c]) * 0.09);
    d[o + 3] = H(1);
  }
  const t = new THREE.Data3DTexture(d, nx, nz, 8);
  t.type = THREE.HalfFloatType;
  t.format = THREE.RGBAFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
