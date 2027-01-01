import * as THREE from 'three';
import { Digits, HAND, HOLDS, PISTOL_L, type Clasp, type Hold, type Side } from './hands';
import type { Level } from './level';

export type { Clasp, Side };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
/** Values that live for a moment come from a ring, so that a crowd leaves no litter behind. None of them may be kept. */
const ringV = Array.from({ length: 512 }, () => new THREE.Vector3()), ringQ = Array.from({ length: 64 }, () => new THREE.Quaternion()), ringM = Array.from({ length: 8 }, () => new THREE.Matrix4()), euler = new THREE.Euler();
let iv = 0, iq = 0, im = 0;
const T = (x = 0, y = 0, z = 0) => ringV[(iv = (iv + 1) & 511)].set(x, y, z);
const C = (v: THREE.Vector3) => ringV[(iv = (iv + 1) & 511)].copy(v);
const R = () => ringQ[(iq = (iq + 1) & 63)].identity();
const E = (x: number, y: number, z: number, o: THREE.EulerOrder = 'XYZ') => euler.set(x, y, z, o);
/** Where each hand holds the carbine, in weapon space (muzzle +Z). */
const tilt = (17 * Math.PI) / 180, wrap = 0.42;
const GR = V(0, Math.cos(tilt), Math.sin(tilt));
const GF = V(0, -Math.sin(tilt), Math.cos(tilt)).applyAxisAngle(GR, wrap);
export const GRIP: Record<Side, Clasp> = {
  R: { p: V(0, -0.046, -0.034), f: GF, t: GR },
  L: { p: V(0, 0.040, 0.262), f: V(-0.88, -0.47, 0).normalize(), t: V(0, 0, 1) },
};

function basis(a: THREE.Vector3, b: THREE.Vector3, to = new THREE.Matrix4()) {
  const c = T().crossVectors(a, b).normalize();
  const b2 = T().crossVectors(c, a);
  return to.makeBasis(a, b2, c);
}
const handRest: Record<Side, THREE.Matrix4> = {
  L: basis(HAND.L.f, HAND.L.t).transpose(),
  R: basis(HAND.R.f, HAND.R.t).transpose(),
};

/** All bones rest unrotated, so a pose is just "rest direction -> wanted direction". */
export class Rig {
  bones: Record<string, THREE.Bone> = {};
  rest: Record<string, THREE.Vector3> = {};
  /** Rig-space rotation of every bone. */
  rot: Record<string, THREE.Quaternion> = {};
  /** Rig-space position of every joint. */
  at: Record<string, THREE.Vector3> = {};
  private order: string[] = [];
  root = new THREE.Group();

  constructor(scene: THREE.Object3D) {
    this.root.add(scene);
    scene.traverse((o) => {
      // fingers look after themselves, see hands.ts
      if (!(o as THREE.Bone).isBone || o.name.startsWith('f_')) return;
      this.bones[o.name] = o as THREE.Bone;
      this.order.push(o.name);
      const p = o.parent && this.rest[o.parent.name];
      this.rest[o.name] = p ? p.clone().add(o.position) : o.position.clone();
      this.rot[o.name] = Q();
      this.at[o.name] = this.rest[o.name].clone();
    });
  }

  dir(a: string, b: string) { return C(this.rest[b]).sub(this.rest[a]); }

  /** Recompute one joint position from its parent. */
  place(n: string) {
    const p = this.bones[n].parent!.name;
    if (this.rot[p]) this.at[n].copy(this.rest[n]).sub(this.rest[p]).applyQuaternion(this.rot[p]).add(this.at[p]);
    return this.at[n];
  }

  limb(a: string, b: string, c: string, target: THREE.Vector3, pole: THREE.Vector3, up?: THREE.Quaternion) {
    const s = this.place(a);
    const u = this.dir(a, b), l = this.dir(b, c), L1 = u.length(), L2 = l.length();
    const d = C(target).sub(s);
    const D = Math.min(Math.max(d.length(), 0.12), (L1 + L2) * 0.998);
    d.normalize();
    const k = C(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const ca = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const el = C(s).addScaledVector(d, L1 * ca).addScaledVector(k, L1 * sa);
    const end = C(s).addScaledVector(d, D);
    const base = up ?? this.rot[this.bones[a].parent!.name];
    this.aim(a, u, C(el).sub(s), base);
    this.at[b].copy(el);
    this.aim(b, l, C(end).sub(el), this.rot[a]);
    this.at[c].copy(end);
  }

  aim(bone: string, rest: THREE.Vector3, want: THREE.Vector3, base: THREE.Quaternion) {
    const from = C(rest).normalize().applyQuaternion(base);
    this.rot[bone].setFromUnitVectors(from, C(want).normalize()).multiply(base);
  }

  /** Where the wrist is and how the hand is turned when it holds a thing that is at wp and turned by wq. */
  clasp(s: Side, wq: THREE.Quaternion, wp: THREE.Vector3, g: Clasp, off?: THREE.Vector3): [THREE.Vector3, THREE.Quaternion] {
    const h = HAND[s], c = g.c ?? h.c;
    const f = C(g.f).applyQuaternion(wq), t = C(g.t).applyQuaternion(wq);
    const q = R().setFromRotationMatrix(basis(f, t, ringM[(im = (im + 1) & 7)]).multiply(handRest[s]));
    const p = C(g.p).applyQuaternion(wq).add(wp);
    if (off) p.add(off);
    const w = p.sub(T().addScaledVector(h.f, c[0]).addScaledVector(h.t, c[1]).addScaledVector(h.b, c[2]).applyQuaternion(q));
    return [w, q];
  }
  /** Turns the hand, and the forearm a part of the way with it. */
  turn(s: Side, q: THREE.Quaternion, blend = 1) {
    const h = HAND[s];
    // share the wrist's roll with the forearm
    const ax = C(h.f).applyQuaternion(this.rot['fore' + s]);
    const d = R().copy(q).multiply(R().copy(this.rot['fore' + s]).invert());
    let tw = 2 * Math.atan2(d.x * ax.x + d.y * ax.y + d.z * ax.z, d.w);
    if (tw > Math.PI) tw -= 2 * Math.PI;
    if (tw < -Math.PI) tw += 2 * Math.PI;
    this.rot['fore' + s].premultiply(R().setFromAxisAngle(ax, tw * 0.55 * blend));
    this.rot['hand' + s].copy(q);
  }
  hand(s: Side, wq: THREE.Quaternion, wp: THREE.Vector3, off?: THREE.Vector3, blend = 1, g: Clasp = GRIP[s]) {
    const [w, q] = this.clasp(s, wq, wp, g, off), sg = s === 'L' ? 1 : -1;
    this.limb('arm' + s, 'fore' + s, 'hand' + s, w, T(sg * 0.75, -0.9, -0.25));
    this.turn(s, q, blend);
  }

  apply() {
    for (const n of this.order) {
      const b = this.bones[n], p = b.parent!.name;
      if (this.rot[p]) b.quaternion.copy(this.rot[p]).invert().multiply(this.rot[n]);
      else { b.quaternion.copy(this.rot[n]); b.position.copy(this.at[n]); }
    }
  }
}

export interface Stance {
  /** Local velocity, metres per second. */
  vx: number; vz: number;
  aim: number; yaw: number; pitch: number; crouch: number; flinch: number; reload: number; kick: number;
  /** Someone has an arm around the neck. */
  held: number;
  /** What free hands do, each 0..1. People with a rifle never have them free. */
  hands?: Hands;
  /** A pistol comes out only for trouble: 0 hidden, 1 in both hands. */
  draw?: number;
  /** A blow with the fist or the butt of a rifle, 0..1. */
  jab?: number;
  /** Thrown off balance by a hit: how far to the side and forward the upper body has been driven, in radians. */
  hx?: number; hz?: number;
  /** Barely on his feet. */
  daze?: number;
  /** The head alone, turned to the side and lifted, in radians. */
  look?: number; nod?: number;
}
export interface Hands { phone: number; drink: number; read: number; back: number; throat: number; up: number; talk: number; work: number; dance: number; sit: number; cross: number; carry: number; /** On a long stick that goes along with him. */ staff: number }
export type Act = keyof Hands;
export const rest = (): Hands => ({ phone: 0, drink: 0, read: 0, back: 0, throat: 0, up: 0, talk: 0, work: 0, dance: 0, sit: 0, cross: 0, carry: 0, staff: 0 });

/** What people have in their hands, in the space of the thing itself: a glass stands on its bottom, a phone has its screen towards -X and its top at +Y, a board lies with its top away from the reader. */
export type Thing = 'drink' | 'phone' | 'read' | 'staff';
/** Where a herdsman's stick is held, in metres from its end. */
export const GRIP_AT = 1.24;
export const TAKE: Record<Thing, { hold: Hold } & Partial<Record<Side, Clasp>>> = {
  drink: { hold: HOLDS.glass, R: { p: V(0, 0.058, 0), f: V(0.8, 0, 0.6), t: V(0, 1, 0), c: [0.077, 0, -0.050] } },
  phone: { hold: HOLDS.phone, L: { p: V(0, -0.030, 0), f: V(0, 0.80, 0.60), t: V(0, 0.60, -0.80), c: [0.082, 0.004, -0.034] } },
  staff: { hold: HOLDS.bar, R: { p: V(0, GRIP_AT, 0), f: V(0.8, 0.10, 0.6).normalize(), t: V(-0.08, 1, -0.06).normalize(), c: [0.074, 0, -0.036] } },
  read: { hold: HOLDS.edge, L: { p: V(0.105, 0, -0.03), f: V(-1, 0, 0), t: V(0, 0, 1), c: [0.062, 0, -0.024] }, R: { p: V(-0.105, 0, -0.03), f: V(1, 0, 0), t: V(0, 0, 1), c: [0.062, 0, -0.024] } },
};
/** Procedural full-body animation: feet are planted, everything above reacts to them. */
export class Body {
  /** Seconds of music, so that everybody dances to the same beat. */
  static beat = 0;
  phase = Math.random();
  weapon = new THREE.Object3D();
  stepped = false;
  private t = Math.random() * 20;
  private own = Math.random();
  private v = new THREE.Vector2();
  private dir = new THREE.Vector2();
  /** Has weight: leans into a start and against a stop. */
  heavy = false;
  private pull = new THREE.Vector2();
  rig: Rig;
  /** Fingers, for those who have them, and what this person owns to hold in them. */
  digits: Digits;
  kit: Partial<Record<Thing, THREE.Object3D>> = {};
  /** Is anybody close enough to see his hands? */
  close = false;
  /** Hands that somebody else puts somewhere: a point in the space of the rig, how much of the way there, and which way the elbow goes. */
  reach: Partial<Record<Side, { at: THREE.Vector3; k: number; pole?: THREE.Vector3; hold?: Hold }>> = {};
  constructor(rig: Rig) { this.rig = rig; this.digits = new Digits(rig.root); }

  /** Time passes and feet move on, seen or not. */
  tick(s: Stance, dt: number) {
    this.t += dt;
    const k = Math.min(1, dt * 9);
    const ox = this.v.x, oy = this.v.y;
    this.v.x += (s.vx - this.v.x) * k;
    this.v.y += (s.vz - this.v.y) * k;
    if (this.heavy && dt > 0) {
      const q = Math.min(1, dt * 9), cap = (n: number) => Math.max(-0.17, Math.min(0.17, n * 0.034));
      this.pull.x += (cap((this.v.x - ox) / dt) - this.pull.x) * q;
      this.pull.y += (cap((this.v.y - oy) / dt) - this.pull.y) * q;
    }
    const sp = this.v.length(), stride = 0.55 + sp * 0.30; // ground covered by one stance phase, times two
    const before = this.phase;
    this.phase = (this.phase + (sp * dt) / (stride * 2)) % 1;
    this.stepped = sp > 0.3 && Math.floor(before * 2) !== Math.floor(this.phase * 2);
  }
  /** Puts every joint in its place for this moment. */
/** How far into a double step, 0..1. */
  get pace() { return this.phase; }
  pose(s: Stance) {
    const r = this.rig;
    const sp = this.v.length(), mv = Math.min(1, sp / 0.7), stride = 0.55 + sp * 0.30;
    const ph = this.phase * Math.PI * 2, br = Math.sin(this.t * 1.7);
    const run = THREE.MathUtils.smoothstep(sp, 1.8, 3.6);
    const dir = sp > 0.01 ? this.dir.copy(this.v).divideScalar(sp) : this.dir.set(0, 1);

    const H0 = s.hands, small = s.draw ?? 0, h = small > 0.5 ? undefined : H0;
    // two steps to a bar, hips a little ahead of the feet, everybody in their own way
    const sit = H0?.sit ?? 0, dn = (H0?.dance ?? 0) * (1 - mv), bt = Body.beat * Math.PI * 1.66 + (this.own < 0.3 ? Math.PI : 0), sway = Math.sin(bt) * dn, dip = Math.abs(Math.sin(bt)) * dn, big = 0.7 + this.own * 0.6;
    const drop = 0.035 + 0.02 * s.aim + s.crouch * 0.30 + run * 0.04 + dip * 0.045 * big;
    const hips = r.at.hips.set(
      Math.sin(ph) * 0.022 * mv + Math.sin(this.t * 0.5) * 0.008 * (1 - mv) + sway * 0.065 * big,
      (0.97 - drop) * (1 - sit) + 0.53 * sit - Math.cos(ph * 2) * (0.014 + 0.012 * run) * mv + br * 0.002,
      -0.02 * s.aim - s.crouch * 0.08 - sit * 0.10);
    const turn = 0.34 * s.aim; // bladed stance, left foot forward
    const hq = r.rot.hips.setFromEuler(E(0.04 + run * 0.055 + dir.y * mv * 0.03 + s.crouch * 0.15, -turn * 0.6 + Math.sin(ph) * 0.10 * mv + Math.sin(bt * 0.5) * 0.22 * dn, -Math.sin(ph) * 0.035 * mv + sway * 0.13 * big, 'YXZ'));
    if (sit > 0.01) hq.multiply(R().setFromAxisAngle(X, -0.16 * sit));
    const reel = s.daze ?? 0;
    const lean = Math.sin(this.t * 3.1) * 0.16 * reel + 0.05 * s.aim + s.crouch * 0.22 + run * 0.065 + s.flinch * 0.25 - s.held * 0.22 + (h ? h.throat * 0.30 + h.up * 0.12 : 0);
    const hx = (s.hx ?? 0) + this.pull.x, hz = (s.hz ?? 0) + this.pull.y;
    r.place('spine');
    r.rot.spine.setFromEuler(E(0.05 + hz * 0.6 + lean * 0.6 + br * 0.006 + s.pitch * 0.35, -turn * 0.8 + s.yaw * 0.5 - Math.sin(ph) * 0.05 * mv, Math.sin(ph) * 0.02 * mv - sway * 0.06 - hx * 0.6, 'YXZ'));
    r.place('chest');
    r.rot.chest.setFromEuler(E(0.05 + hz + lean + br * 0.012 + s.pitch * 0.7 - s.kick * 0.075, -turn + s.yaw + (s.hx ?? 0) * 0.8 - s.kick * 0.04 - Math.sin(ph) * 0.09 * mv - Math.sin(bt * 0.5) * 0.16 * dn, s.flinch * 0.12 - sway * 0.07 - hx, 'YXZ'));
    r.place('neck');
    const look = s.look ?? 0, nod = s.nod ?? 0;
    r.rot.neck.setFromEuler(E(0.12 * s.aim + s.pitch * 0.8 - nod * 0.4 - hz * 0.7, s.yaw - turn * 0.3 + look * 0.45, -0.06 * s.aim, 'YXZ'));
    r.place('head');
    r.rot.head.setFromEuler(E(0.10 * s.aim + s.pitch - nod - 0.02 + s.reload * 0.3 - s.held * 0.35 + dip * 0.10 + (h ? h.read * 0.42 + h.throat * 0.2 + h.phone * 0.06 + h.work * 0.34 + h.talk * 0.05 * Math.sin(this.t * 2.3) : 0), s.yaw + look + Math.sin(this.t * 0.37) * 0.10 * (1 - s.aim), -0.13 * s.aim, 'YXZ'));

    // weapon: low ready -> shouldered
    const c = r.at.chest, cq = R().setFromEuler(E(0, s.yaw, 0));
    const a = THREE.MathUtils.smoothstep(s.aim, 0, 1);
    const pLow = H0 ? T(-0.03, -0.12, 0.34) : T(-0.10, -0.03, 0.235), pAim = H0 ? T(-0.03, 0.235, 0.455 - s.kick * 0.05) : T(-0.085, 0.205, 0.225 - s.kick * 0.045);
    const bob = T(Math.sin(ph) * 0.012, Math.cos(ph * 2) * 0.012, 0).multiplyScalar(mv * (1 - a * 0.6));
    const p = pLow.lerp(pAim, a).add(bob);
    const jab = s.jab ?? 0;
    if (jab > 0 && !h) p.add(T(0.06, 0.10, 0.30).multiplyScalar(jab));
    p.applyQuaternion(cq).add(T(c.x, c.y, c.z));
    const wq = R().setFromEuler(E(s.pitch * a + (1 - a) * 0.62 - s.kick * 0.07 + s.reload * -0.25, s.yaw + (1 - a) * 0.55 + Math.sin(ph) * 0.02 * mv, (1 - a) * -0.25 + s.reload * -0.35, 'YXZ'));
    if (!h) {
      this.weapon.position.copy(p);
      this.weapon.quaternion.copy(wq);
      r.hand('R', wq, p);
      const rl = Math.sin(Math.min(1, s.reload) * Math.PI);
      r.hand('L', wq, p, rl > 0 ? T(0.10, -0.24, -0.16).multiplyScalar(rl).applyQuaternion(wq) : undefined, 1, H0 ? PISTOL_L : undefined);
      if (this.close && this.digits.any) { this.digits.set('R', HOLDS.gun, 0.4); this.digits.set('L', rl > 0.1 ? HOLDS.bar : H0 ? PISTOL_L.hold : HOLDS.fore, 0.4); }
    }
    if (h || (s.held > 0.01 && !small)) for (const sd of ['L', 'R'] as const) {
      const sg = sd === 'L' ? 1 : -1, H = r.at.head, hr = r.rot.head, C = r.at.chest, cr = r.rot.chest, tr = Math.sin(this.t * 23 + sg) * 0.012;
      // arms hang and swing against the legs
      const at = T(sg * (0.222 + 0.02 * run), -0.47 + 0.17 * run, 0.05 - sg * Math.cos(ph) * (0.15 + 0.09 * run) * mv + 0.11 * run).applyQuaternion(cr).add(C), pole = T(sg * 0.35, -0.2, -1);
      const to = (k: number, x: number, y: number, z: number, q: THREE.Quaternion, o: THREE.Vector3, px: number, py: number, pz: number) => {
        if (k < 0.01) return;
        const e = k * k * (3 - 2 * k);
        at.lerp(T(x, y, z).applyQuaternion(q).add(o), e);
        pole.lerp(T(px, py, pz), e);
      };
      let grasp: { q: THREE.Quaternion; e: number; hold: Hold; o: THREE.Object3D; g: Clasp; oq: THREE.Quaternion } | null = null, hold: Hold = HOLDS.easy;
      // a thing that is really there: the arm goes where the hand has to be to hold it
      const take = (what: Thing, k: number, x: number, y: number, z: number, oq: THREE.Quaternion, q: THREE.Quaternion, o: THREE.Vector3, px: number, py: number, pz: number) => {
        const g = TAKE[what][sd], obj = this.kit[what];
        if (k < 0.01 || !g) return;
        const e = k * k * (3 - 2 * k), [w, hq] = r.clasp(sd, oq, T(x, y, z).applyQuaternion(q).add(o), g);
        at.lerp(w, e);
        pole.lerp(T(px, py, pz), e);
        if (obj) { grasp = { q: hq, e, hold: TAKE[what].hold, o: obj, g, oq }; hold = TAKE[what].hold; }
      };
      if (h) {
        const sip = THREE.MathUtils.smoothstep(Math.sin(this.t * 1.25), 0.25, 0.8);
        to(h.back, sg * 0.05, -0.30, -0.185, cr, C, sg, 0, -0.5);
        if (h.read > 0.01) take('read', h.read, 0, -0.115 + 0.004 * br, 0.315, R().copy(cr).multiply(R().setFromAxisAngle(X, -0.62)), cr, C, sg * 0.7, -1, -0.1);
        if (h.phone > 0.01) take('phone', h.phone, 0.089, 0.040, 0.030, R().copy(hr).multiply(R().setFromEuler(E(-0.62, 0.10, -0.16, 'YXZ'))), hr, H, 0.62, -1.0, 0.42);
        // it is set down once in every round of his own two feet, and swings forward in between
        if (h.staff > 0.01) { const q = Math.cos(ph) * 0.20 * mv; take('staff', h.staff, -0.34, Math.max(0, -Math.sin(ph)) * 0.07 * mv, 0.33 + q * 1.3, R().setFromAxisAngle(X, -q), R().identity(), T(0, 0, 0), -0.8, -0.9, -0.2); }
        if (h.drink > 0.01) take('drink', h.drink, -0.13 + 0.125 * sip, -0.38 + 0.325 * sip, 0.27 - 0.115 * sip, R().copy(hr).multiply(R().setFromAxisAngle(X, -0.95 * sip)), hr, H, -0.9, -0.8, 0.1);
        to(h.up, sg * 0.21, 0.06 + tr, 0.16, hr, H, sg, -0.6, 0.1);
        to(h.throat, sg * 0.045, -0.095 + tr, 0.10, hr, H, sg * 0.8, -0.8, 0.2);
        to(h.sit, sg * 0.15, -0.40, 0.30, cr, C, sg, -0.4, -0.4);
        to(h.cross, -sg * 0.040, -0.030 - sg * 0.024, 0.200 - sg * 0.020, cr, C, sg, -0.80, -0.15);
        to(h.carry, sg * 0.17, -0.20, 0.34, cr, C, sg, -0.8, -0.2);
        // hands that speak: one leads, the other answers
        const g1 = Math.sin(this.t * 2.1 + this.own * 9), g2 = Math.sin(this.t * 3.4 + this.own * 5 + sg);
        to(h.talk * (sd === 'R' ? 0.75 + 0.25 * g1 : Math.max(0, 0.35 + 0.65 * -g1)), sg * (0.17 + 0.05 * g2), -0.13 + 0.07 * g1 * sg, 0.27 + 0.05 * g2, cr, C, sg, -0.8, -0.3);
        // pushing a plane, kneading, wiping: to and fro in front of the belly
        const w = Math.sin(this.t * 5.2);
        to(h.work, sg * 0.11 + 0.03 * Math.sin(this.t * 2.6), -0.23, 0.30 + 0.085 * w * (sd === 'L' ? 0.8 : 1), cr, C, sg, -0.5, -0.5);
        const q1 = Math.sin(bt + (sd === 'L' ? 0 : Math.PI));
        to(h.dance, sg * (0.21 + 0.03 * q1), -0.14 + 0.10 * q1 * big, 0.23 + 0.06 * q1, cr, C, sg, -0.7, -0.45);
      }
      if (jab > 0.01 && h) { to(1, sg * 0.10, -0.10, 0.24, hr, H, sg * 0.7, -0.9, -0.1); if (sd === 'R') to(jab, -0.02, -0.02, 0.56, hr, H, -0.7, -0.6, 0); }
      to(s.held, sg * 0.05, -0.085 + tr, 0.13, hr, H, sg * 0.8, -0.7, 0.3);
      const led = this.reach[sd];
      if (led && led.k > 0) { at.lerp(led.at, led.k); if (led.pole) pole.lerp(led.pole, led.k); if (led.k > 0.5) { grasp = null; hold = led.hold ?? HOLDS.easy; } }
      r.limb('arm' + sd, 'fore' + sd, 'hand' + sd, at, pole);
      r.rot['hand' + sd].copy(r.rot['fore' + sd]);
      const G = grasp as { q: THREE.Quaternion; e: number; o: THREE.Object3D; g: Clasp; oq: THREE.Quaternion } | null;
      if (G) {
        r.turn(sd, R().copy(r.rot['fore' + sd]).slerp(G.q, G.e), G.e);
        // it stays in the hand, wherever the arm has got to
        const hq = r.rot['hand' + sd], c = G.g.c!, F = HAND[sd];
        G.o.quaternion.copy(hq).multiply(R().copy(G.q).invert()).multiply(G.oq);
        G.o.position.copy(r.at['hand' + sd]).add(T().addScaledVector(F.f, c[0]).addScaledVector(F.t, c[1]).addScaledVector(F.b, c[2]).applyQuaternion(hq)).sub(T().copy(G.g.p).applyQuaternion(G.o.quaternion));
      }
      if (this.close && this.digits.any) this.digits.set(sd, G || (led && led.k > 0.5) ? hold : h ? (h.up > 0.4 ? HOLDS.open : h.throat > 0.4 || h.carry > 0.4 ? HOLDS.hook : h.work > 0.4 ? HOLDS.glass : jab > 0.05 ? HOLDS.fist : h.talk > 0.4 ? (Math.sin(this.t * 2.1 + this.own * 9 + sg) > 0 ? HOLDS.open : HOLDS.easy) : HOLDS.easy) : HOLDS.fist, 0.25);
    }
    for (const k in this.kit) { const o = this.kit[k as Thing]!; o.visible = this.close && !!h && h[k as Thing] > 0.3; }

    for (const sd of ['L', 'R'] as const) {
      const sg = sd === 'L' ? 1 : -1;
      const f = (this.phase + (sd === 'L' ? 0 : 0.5)) % 1;
      const duty = 0.60 - run * 0.22;
      let along: number, lift = 0, roll = 0;
      if (f < duty) {
        const k = f / duty;
        along = (0.5 - k) * stride * 2 * duty;
        roll = k > 0.62 ? ((k - 0.62) / 0.38) ** 2 * (0.65 + run * 0.4) : k < 0.12 ? -(1 - k / 0.12) * 0.28 : 0;
      } else {
        const k = (f - duty) / (1 - duty), e = k * k * (3 - 2 * k);
        along = (-0.5 + e) * stride * 2 * duty;
        lift = Math.sin(k * Math.PI) * (0.075 + run * 0.10);
        roll = (1 - k) * (0.65 + run * 0.5) - k * 0.28;
      }
      along *= mv; lift *= mv; roll *= mv;
      const idle = 1 - mv, fx = sg * (0.105 + 0.03 * s.aim * idle + s.crouch * 0.04);
      const fz = (sg * 0.13 * s.aim + s.crouch * sg * 0.12) * idle + 0.0;
      const tap = Math.max(0, Math.sin(bt + (sd === 'L' ? 0 : Math.PI))) * dn;
      const ank = T(fx + dir.x * along + sg * tap * 0.03 + sg * sit * 0.03, 0.10 + lift + Math.max(0, Math.sin(roll)) * 0.13 + tap * 0.06, (fz - 0.02) * (1 - sit) + sit * 0.36 + dir.y * along + tap * 0.05);
      const toe = -turn * (sd === 'R' ? 1.3 : 0.2) * idle + sg * 0.12;
      r.rot['foot' + sd].setFromEuler(E(roll, toe, 0, 'YXZ'));
      r.limb('leg' + sd, 'shin' + sd, 'foot' + sd, ank, T(sg * 0.18 + Math.sin(toe) * 0.4, sit * 0.8, 1), hq);
    }
    hips.y = Math.max(hips.y, 0.3);
    r.apply();
  }
}

/** Verlet body that takes over at the moment of death. */
export class Ragdoll {
  private p: Record<string, THREE.Vector3> = {};
  private o: Record<string, THREE.Vector3> = {};
  private links: [string, string, number, number][] = [];
  /** Where someone holds the body by its shoulders. */
  hold: THREE.Vector3 | null = null;
  private age = 0;
  private rig: Rig;
  private level: Level;
  /** The middle of the body. */
  get chest() { return this.p.chest; }
  constructor(rig: Rig, level: Level, vel: THREE.Vector3, hit: THREE.Vector3, push: THREE.Vector3) {
    this.rig = rig;
    this.level = level;
    rig.root.updateMatrixWorld(true);
    const w = (n: string, off?: THREE.Vector3) => rig.at[n].clone().add((off ?? V()).applyQuaternion(rig.rot[n])).applyMatrix4(rig.root.matrixWorld);
    const P = this.p;
    P.hips = w('hips'); P.chest = w('chest', V(0, 0.16, 0)); P.head = w('head', V(0, 0.10, 0.02));
    for (const s of ['L', 'R']) {
      P['arm' + s] = w('arm' + s); P['fore' + s] = w('fore' + s); P['hand' + s] = w('hand' + s);
      P['leg' + s] = w('leg' + s); P['shin' + s] = w('shin' + s); P['foot' + s] = w('foot' + s);
    }
    P.back = w('chest', V(0, 0.02, -0.16));
    for (const k in P) {
      const i = Math.exp(-P[k].distanceToSquared(hit) / 0.09);
      this.o[k] = P[k].clone().addScaledVector(vel, -1 / 90).addScaledVector(push, -(i + 0.12) / 90);
    }
    const link = (a: string, b: string, lo = 1, hi = 1) => { const d = P[a].distanceTo(P[b]); this.links.push([a, b, d * lo, d * hi]); };
    const core = ['hips', 'chest', 'back', 'armL', 'armR', 'legL', 'legR'];
    for (let i = 0; i < core.length; i++) for (let j = i + 1; j < core.length; j++) {
      const mixed = /arm|chest|back/.test(core[i]) !== /arm|chest|back/.test(core[j]);
      link(core[i], core[j], mixed ? 0.9 : 1, mixed ? 1.04 : 1);
    }
    link('head', 'chest'); link('head', 'armL', 0.8, 1.15); link('head', 'armR', 0.8, 1.15); link('head', 'back', 0.8, 1.05);
    for (const s of ['L', 'R']) {
      link('arm' + s, 'fore' + s); link('fore' + s, 'hand' + s); link('leg' + s, 'shin' + s); link('shin' + s, 'foot' + s);
      this.links.push(['leg' + s, 'foot' + s, 0.42, 9], ['arm' + s, 'hand' + s, 0.24, 9], ['hand' + s, 'chest', 0.2, 9], ['shin' + s, 'chest', 0.45, 9]);
    }
    this.links.push(['shinL', 'shinR', 0.14, 9], ['footL', 'footR', 0.14, 9]);
  }

  /** Tells whether anything moved. */
  update(dt: number) {
    if (this.hold) this.age = 3;
    if (this.age > 5) return false;
    this.age += dt;
    const n = Math.min(4, Math.max(1, Math.round(dt * 90))), P = this.p, O = this.o, L = this.level, sea = L.data.water ?? (L.big ? -Infinity : -0.15);
    for (let s = 0; s < n; s++) {
      for (const k in P) {
        // water slows everything down
        const p = P[k], sinks = p.y < sea && L.ground(p.x, p.z) < sea - 0.35, v = C(p).sub(O[k]).multiplyScalar(sinks ? 0.90 : 0.988);
        O[k].copy(p);
        p.add(v);
        p.y -= (sinks ? 2.2 : 9.8) / 8100;
      }
      if (this.hold) for (const k of ['chest', 'armL', 'armR']) { const p = P[k], d = C(this.hold).sub(P.chest).multiplyScalar(0.35); p.add(d); O[k].add(d); }
      for (let it = 0; it < 7; it++) {
        for (const [a, b, lo, hi] of this.links) {
          const d = C(P[b]).sub(P[a]), l = d.length() || 1e-4;
          const w = l < lo ? lo : l > hi ? hi : l;
          if (w === l) continue;
          d.multiplyScalar(((l - w) / l) * 0.5);
          P[a].add(d);
          P[b].sub(d);
        }
        for (const k in P) {
          const p = P[k], rad = k === 'head' ? 0.13 : k === 'hips' || k === 'chest' || k === 'back' ? 0.13 : 0.075;
          // whoever is already under a floor does not come back up through it
          let low = rad + L.ground(p.x, p.z);
          if (p.y < low - 0.25) low = rad + L.land(p.x, p.z);
          if (p.y < low) {
            p.y = low;
            O[k].y = Math.max(O[k].y, low);
            O[k].x += (p.x - O[k].x) * 0.12;
            O[k].z += (p.z - O[k].z) * 0.12;
          }
        }
      }
      for (const k in P) this.level.resolve(P[k], k === 'head' ? 0.12 : 0.08, P[k].y - 0.05, P[k].y + 0.05, true);
    }
    this.pose();
    return true;
  }

  private pose() {
    const r = this.rig, inv = r.root.matrixWorld.clone().invert(), L: Record<string, THREE.Vector3> = {};
    for (const k in this.p) L[k] = C(this.p[k]).applyMatrix4(inv);
    const frame = (x: THREE.Vector3, y: THREE.Vector3) => {
      x.normalize();
      const z = T().crossVectors(x, y).normalize();
      return R().setFromRotationMatrix(ringM[(im = (im + 1) & 7)].makeBasis(x, T().crossVectors(z, x), z));
    };
    const up = C(L.chest).sub(L.hips);
    r.at.hips.copy(L.hips);
    r.rot.hips.copy(frame(C(L.legL).sub(L.legR), C(up)));
    r.rot.chest.copy(frame(C(L.armL).sub(L.armR), C(up)));
    r.rot.spine.copy(r.rot.hips).slerp(r.rot.chest, 0.5);
    r.place('spine'); r.place('chest'); r.place('neck');
    r.aim('neck', r.dir('neck', 'head'), C(L.head).sub(r.at.neck), r.rot.chest);
    r.place('head');
    r.rot.head.copy(r.rot.neck);
    for (const s of ['L', 'R']) for (const [a, b, c] of [['arm', 'fore', 'hand'], ['leg', 'shin', 'foot']]) {
      const base = a === 'arm' ? r.rot.chest : r.rot.hips;
      r.place(a + s);
      r.aim(a + s, r.dir(a + s, b + s), C(L[b + s]).sub(r.at[a + s]), base);
      r.place(b + s);
      r.aim(b + s, r.dir(b + s, c + s), C(L[c + s]).sub(r.at[b + s]), r.rot[a + s]);
      r.place(c + s);
      r.rot[c + s].copy(r.rot[b + s]);
      if (c === 'foot') r.rot[c + s].multiply(R().setFromAxisAngle(X, 0.45));
    }
    r.apply();
  }
}
export { X, Y, Z };
