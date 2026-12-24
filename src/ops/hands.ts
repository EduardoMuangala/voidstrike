import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export type Side = 'L' | 'R';
/** Canonical hand frame shared with tools/forge/people.py: along the fingers, towards the thumb, out of the back. */
const FORE = V(0.177, -0.18, 0.027).normalize();
const THUMB_ = V(0, 0, 1).addScaledVector(FORE, -FORE.z).normalize();
const BACK = V().crossVectors(FORE, THUMB_).negate();
export const HAND = {
  L: { f: FORE.clone(), t: THUMB_.clone(), b: BACK.clone(), c: [0.088, 0, -0.038] },
  R: { f: FORE.clone().setX(-FORE.x), t: THUMB_.clone().setX(-THUMB_.x), b: BACK.clone().setX(-BACK.x), c: [0.09, 0, -0.034] },
};
/** Where on a thing a hand is, where its fingers point and on which side its thumb is; `c`: the middle of what it closes round, seen from the wrist, further from the palm for something thick. */
export interface Clasp { p: THREE.Vector3; f: THREE.Vector3; t: THREE.Vector3; c?: number[] }
/**
 * How a hand is closed, in degrees from straight: the three joints of the index finger, those of the other three, and of the thumb how
 * far it comes round to meet them and how much it bends.
 */
export interface Hold { i: [number, number, number]; r: [number, number, number]; t: [number, number] }
/** The hand as it was sculpted (see `palm` in tools/forge/folk.py): what a hand does that has nothing to do. */
const EASY: Hold = { i: [16, 18, 18], r: [20, 22, 20], t: [0, 0] };
export const HOLDS = {
  easy: EASY,
  open: { i: [6, 8, 6], r: [6, 9, 8], t: [-6, 0] } as Hold,
  flat: { i: [0, 3, 3], r: [0, 3, 3], t: [-14, 0] } as Hold,
  fist: { i: [78, 92, 58], r: [80, 94, 58], t: [48, 42] } as Hold,
  /** Round a glass, a bottle, a handle, a bar, a thick handguard. */
  glass: { i: [34, 46, 34], r: [36, 48, 36], t: [38, 18] } as Hold,
  bar: { i: [52, 70, 48], r: [54, 72, 50], t: [46, 34] } as Hold,
  hook: { i: [50, 78, 34], r: [52, 80, 36], t: [14, 10] } as Hold,
  /** The edges of something thin. */
  phone: { i: [26, 40, 26], r: [28, 44, 30], t: [30, 12] } as Hold,
  edge: { i: [4, 6, 6], r: [5, 7, 7], t: [18, 4] } as Hold,
  /** The grip of a gun with the finger along the guard, and the other hand over it or under the barrel. */
  gun: { i: [14, 24, 14], r: [58, 74, 46], t: [40, 22] } as Hold,
  over: { i: [48, 62, 40], r: [50, 64, 42], t: [16, 14] } as Hold,
  fore: { i: [34, 56, 40], r: [36, 58, 42], t: [22, 12] } as Hold,
} satisfies Record<string, Hold>;

// ---- the bones of a hand, in its own frame: along the fingers, towards the thumb, out of the back
const YS = [0.0310, 0.0105, -0.0100, -0.0285], REST = [[16, 34, 52], [20, 42, 62], [24, 48, 70], [28, 54, 78]], SEG = [[0.039, 0.024, 0.019], [0.042, 0.026, 0.020], [0.042, 0.026, 0.020], [0.032, 0.020, 0.017]];
const line = (i: number) => { let p = V(0.088 - Math.abs(i - 1.3) * 0.004, YS[i], -0.005); const out = [p]; SEG[i].forEach((l, k) => { const a = (REST[i][k] * Math.PI) / 180; p = p.clone().add(V(Math.cos(a) * l, 0.0015 * (1.5 - i) * (1 - k * 0.4), -Math.sin(a) * l)); out.push(p); }); return out; };
const FINGERS = [0, 1, 2, 3].map(line), THUMB = [V(0.026, 0.029, -0.013), V(0.057, 0.046, -0.026), V(0.084, 0.050, -0.038)];
const smooth = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How far along a line of joints a point lies (below zero before the first), and how far from it. */
function along(l: THREE.Vector3[], q: THREE.Vector3): [number, number] {
  let best = 1e9, s = 0, sum = 0;
  for (let k = 0; k < l.length - 1; k++) {
    const d = l[k + 1].clone().sub(l[k]), n = d.length(), t = q.clone().sub(l[k]).dot(d) / (n * n), c = Math.max(k ? 0 : -1, Math.min(1, t)), r = q.distanceTo(l[k].clone().addScaledVector(d, c));
    if (r < best) { best = r; s = sum + c * n; }
    sum += n;
  }
  return [s, best];
}

/** Gives a body that has stiff hands fingers of its own. Works on the model as it was loaded, once, before anybody is made from it. */
export function fingers(scene: THREE.Object3D) {
  const skins: THREE.SkinnedMesh[] = [], bones: Record<string, THREE.Bone> = {};
  scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh); if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone; });
  if (!skins.length || !bones.handL || bones.f_L_t0) return;
  scene.updateMatrixWorld(true);
  const made: THREE.Bone[] = [], from: Record<Side, { hand: THREE.Vector3; list: THREE.Bone[] }> = { L: null!, R: null! };
  for (const s of ['L', 'R'] as const) {
    const h = HAND[s], hand = bones['hand' + s], at = V().setFromMatrixPosition(hand.matrixWorld), out = (q: THREE.Vector3) => V().addScaledVector(h.f, q.x).addScaledVector(h.t, q.y).addScaledVector(h.b, q.z), list: THREE.Bone[] = [];
    const chain = (name: string, l: THREE.Vector3[]) => { let up: THREE.Object3D = hand, was = V(); for (let k = 0; k < l.length - 1; k++) { const b = new THREE.Bone(), p = out(l[k]); b.name = `f_${s}_${name}${k}`; b.position.copy(p).sub(was); was = p; up.add(b); up = b; list.push(b); made.push(b); } };
    // the index finger has a will of its own; the other three move together, round the joints of the middle one
    chain('i', FINGERS[0]); chain('r', FINGERS[1]); chain('t', THUMB);
    from[s] = { hand: at, list };
  }
  scene.updateMatrixWorld(true);
  const old = skins[0].skeleton, n0 = old.bones.length, all = [...old.bones, ...made], inv = [...old.boneInverses, ...made.map((b) => b.matrixWorld.clone().invert().multiply(skins[0].matrixWorld))];
  const sk = new THREE.Skeleton(all, inv), done = new Set<THREE.BufferGeometry>(), p = V(), q = V();
  for (const m of skins) {
    const g = m.geometry;
    if (!done.has(g)) {
      done.add(g);
      const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = pos.count, J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), hl = old.bones.indexOf(bones.handL), hr = old.bones.indexOf(bones.handR);
      for (let i = 0; i < n; i++) {
        const j = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)];
        let at = -1;
        for (let k = 0; k < 4; k++) if (w[k] > 0.25 && (j[k] === hl || j[k] === hr)) at = k;
        if (at >= 0) {
          const s: Side = j[at] === hl ? 'L' : 'R', h = HAND[s];
          p.fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix).sub(from[s].hand);
          q.set(p.dot(h.f), p.dot(h.t), p.dot(h.b));
          let best = 1e9, who = -1, along_ = 0;
          FINGERS.forEach((l, k) => { const [a, r0] = along(l, q), r = r0 - (k < 3 ? 0.0098 : 0.0086); if (r < best) { best = r; who = k; along_ = a; } });
          { const [a, r] = along(THUMB, q); if (q.y > 0.012 && r - 0.0118 < best) { best = r; who = 4; along_ = a; } }
          const base = s === 'L' ? 0 : made.length / 2, put: [number, number][] = [];
          if (who === 4) {
            const l0 = THUMB[0].distanceTo(THUMB[1]), a = smooth(0.002, 0.026, along_), b = smooth(l0 - 0.007, l0 + 0.007, along_);
            put.push([base + 6, a - b], [base + 7, b]);
          } else {
            const [l0, l1] = SEG[who], c = who ? 3 : 0, a = smooth(-0.012, 0.005, along_), b = smooth(l0 - 0.006, l0 + 0.006, along_), d = smooth(l0 + l1 - 0.005, l0 + l1 + 0.005, along_);
            put.push([base + c, a - b], [base + c + 1, b - d], [base + c + 2, d]);
          }
          const own = w[at], list: [number, number][] = [[j[at], own * (1 - put.reduce((x, y) => x + y[1], 0))], ...put.map(([k, v]): [number, number] => [n0 + k, own * v]), ...j.map((k, x): [number, number] => [k, x === at ? 0 : w[x]])];
          list.sort((x, y) => y[1] - x[1]);
          for (let k = 0; k < 4; k++) { j[k] = list[k][0]; w[k] = list[k][1]; }
        }
        const sum = w[0] + w[1] + w[2] + w[3] || 1;
        let left = 255;
        for (let k = 3; k >= 0; k--) { const v = k ? Math.min(left, Math.round((w[k] / sum) * 255)) : left; J[i * 4 + k] = j[k]; W[i * 4 + k] = v; left -= v; }
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    }
    m.bind(sk, m.bindMatrix);
  }
}

/** The second hand on a pistol: over the fingers of the first. */
export const PISTOL_L: Clasp & { hold: Hold } = { p: V(0.002, -0.062, -0.016), f: V(-0.84, -0.20, 0.50).normalize(), t: V(0.03, 0.94, 0.34).normalize(), c: [0.078, 0, -0.045], hold: { i: [40, 58, 40], r: [46, 60, 42], t: [4, 6] } };
/** How empty hands take hold of things, seen by whoever has them: left, up, ahead. */
export type How = 'bar' | 'box' | 'bag' | 'tray' | 'rim' | 'wheel' | 'fist' | 'easy';
interface Way { f?: THREE.Vector3; t?: THREE.Vector3; c?: number[]; hold: Hold }
const both = (f: [number, number, number], t: [number, number, number], c: number[], hold: Hold): Record<Side, Way> => ({ L: { f: V(...f).normalize(), t: V(...t).normalize(), c, hold }, R: { f: V(-f[0], f[1], f[2]).normalize(), t: V(-t[0], t[1], t[2]).normalize(), c, hold } });
export const WAYS: Record<How, Record<Side, Way>> = {
  bar: both([0, -0.25, 0.97], [-1, 0, 0], [0.074, 0, -0.034], HOLDS.bar),
  box: both([0, -0.55, 0.835], [0, 0.835, 0.55], [0.080, 0, -0.030], HOLDS.hook),
  bag: both([0, -1, 0], [0, 0, 1], [0.077, 0, -0.030], HOLDS.bar),
  tray: both([-0.5, 0, 0.866], [0.866, 0, 0.5], [0.066, 0, -0.030], { i: [-4, 4, 4], r: [-4, 4, 4], t: [-22, 0] }),
  rim: both([-0.72, -0.30, 0.62], [-0.23, 0.95, 0.19], [0.088, 0, -0.026], HOLDS.edge),
  wheel: both([-0.35, 0, 0.94], [0, 1, 0], [0.073, 0, -0.033], HOLDS.bar),
  fist: { L: { hold: HOLDS.fist }, R: { hold: HOLDS.fist } },
  easy: { L: { hold: HOLDS.easy }, R: { hold: HOLDS.easy } },
};

const D = Math.PI / 180, qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
/** Which way a finger closes, how the thumb comes round, and how it bends; for either hand, in the frame in which bones rest. */
const AXES = (['L', 'R'] as const).reduce((o, s) => {
  const h = HAND[s], palm = h.b.clone().negate(), tip = V().addScaledVector(h.f, THUMB[2].x - THUMB[1].x).addScaledVector(h.t, THUMB[2].y - THUMB[1].y).addScaledVector(h.b, THUMB[2].z - THUMB[1].z).normalize();
  o[s] = { curl: V().crossVectors(h.f, palm).normalize(), round: V().crossVectors(h.t, palm).normalize(), bend: V().crossVectors(tip, h.t.clone().multiplyScalar(-0.75).addScaledVector(palm, 0.66)).normalize() };
  return o;
}, {} as Record<Side, { curl: THREE.Vector3; round: THREE.Vector3; bend: THREE.Vector3 }>);

/** The fingers of one body, which close and open as smoothly as fingers do. */
export class Digits {
  private b: Record<Side, THREE.Bone[]> = { L: [], R: [] };
  private now: Record<Side, number[]> = { L: Array(8).fill(0), R: Array(8).fill(0) };
  private last = 0;
  constructor(root: THREE.Object3D) { root.traverse((o) => { const m = /^f_([LR])_/.exec(o.name); if (m) this.b[m[1] as Side].push(o as THREE.Bone); }); }
  get any() { return this.b.L.length === 8; }
  /** Closes a hand like this. `k` is how much of the way is made in this step. */
  set(s: Side, h: Hold, k = 1) {
    const b = this.b[s], n = this.now[s];
    if (b.length !== 8) return;
    const to = [h.i[0] - EASY.i[0], h.i[1] - EASY.i[1], h.i[2] - EASY.i[2], h.r[0] - EASY.r[0], h.r[1] - EASY.r[1], h.r[2] - EASY.r[2], h.t[0], h.t[1]];
    let moved = false;
    for (let i = 0; i < 8; i++) { const d = to[i] - n[i]; if (Math.abs(d) < 0.2) { if (d) { n[i] = to[i]; moved = true; } continue; } n[i] += d * k; moved = true; }
    if (!moved && this.last) return;
    this.last = 1;
    const a = AXES[s];
    for (let i = 0; i < 6; i++) b[i].quaternion.setFromAxisAngle(a.curl, n[i] * D);
    b[6].quaternion.copy(qa.setFromAxisAngle(a.round, n[6] * D)).multiply(qb.setFromAxisAngle(a.curl, n[6] * 0.25 * D));
    b[7].quaternion.setFromAxisAngle(a.bend, n[7] * D);
  }
}
