import * as THREE from 'three';
import type { Ox } from './ox';
import type { Fx } from './fx';
import type { Hud } from './hud';
import type { Guard } from './guard';
import type { Collider, Level } from './level';
import type { Player } from './player';
import { SideDoor, type Street } from './street';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const near = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The road of a mission: where the car stands at first, who else is on it, where a barrier crosses it and where one can pull over. */
export interface RideDef {
  car: string;
  /** Metres along the road: where it begins, and beyond which nobody drives. */
  from: number; to: number;
  /** Lorries on their way down, and where they come from. */
  trucks: number[]; top: number;
  /** Everybody else on the road: down like the lorries, or up. A taxi stops at the shelter by `stop`. */
  others?: { model: string; s: number; up?: boolean }[]; stop?: number;
  oxen?: { at: number };
  gate: number;
  /** Said over the radio at the wheel. */
  lines: { at: number; who: string; text: string }[];
}
/** What is done with the keys: 1 forward, -1 back; 1 left, -1 right. */
export interface Pedals { gas: number; wheel: number; hand: boolean; horn: boolean }
export interface Parts { car: THREE.Object3D; cover: THREE.Object3D; inside: THREE.Object3D; wheel: THREE.Object3D; truck(): THREE.Object3D; other(model: string): THREE.Object3D; street?: Street | null; folk?: () => { x: number; z: number; y: number; gone?: boolean; seat?: unknown }[]; ox(i: number): { o: THREE.Object3D; x: Ox } }

const EYE = V(0.38, 1.47, -0.04), HUB = V(0.38, 1.085, 0.40), TILT = new THREE.Quaternion().setFromAxisAngle(V(1), 0.42);
/** Half the tar, minus the car: how far it can be from the middle. */
const EDGE = 4.32;
const GEARS = [5.5, 10, 15.5, 22, 30];

/** The dark patch under something heavy that stands in the shade. */
let blot: THREE.Texture | null = null;
function under(w: number, l: number) {
  if (!blot) {
    const c = document.createElement('canvas'), n = (c.width = c.height = 64), g = c.getContext('2d')!, im = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) im.data[i * 4 + 3] = 215 * (1 - ease(0.42, 1, Math.abs(((i % n) + 0.5) / 32 - 1))) * (1 - ease(0.55, 1, Math.abs((Math.floor(i / n) + 0.5) / 32 - 1)));
    g.putImageData(im, 0, 0);
    blot = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot, color: 0, transparent: true, depthWrite: false }));
  m.position.y = 0.03;
  return m;
}

/**
 * One car, free to go wherever the ground lets it: along the road, into a yard, between houses. Its tyres
 * hold it as far as they can and then slide; walls, posts, cars, cattle and people are in its way for real.
 */
export class Drive {
  state: 'out' | 'in' = 'out';
  /** Are the headlights on, is it under its tarpaulin? */
  lights = false;
  covered = false;
  /** The pole across the road: 0 down, 1 up. */
  gate = { k: 0, want: 0, broken: false };
  /** Somebody broke through the barrier; the driver got out. */
  onRam?: () => void;
  /** Somebody was run into, at this speed. */
  onHit?: (g: Guard, v: number) => void;
  onLeave?: () => void;
  group = new THREE.Group();
  /** Where it is, which way it points, and how it moves over the ground. */
  pos = V();
  yaw = 0;
  vel = V();
  /** The same as seen from the road: metres along it, to the left of its middle, heading against it, and the speed forward. */
  s: number;
  d = -3.1;
  psi = 0;
  v = 0;
  q = new THREE.Quaternion();
  private steer = 0;
  private roll = 0;
  private dip = 0;
  private gear = 0;
  private rpm = 800;
  private slip = 0;
  private bump = 0;
  private bumpT = 0;
  private idle = 0;
  private t = 0;
  private horned = false;
  private said = new Set<number>();
  private glance = 0;
  private wall: Collider | null = null;
  private eyes: THREE.Mesh[] = [];
  private pole = new THREE.Group();
  private poleMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private P: Float64Array;
  private L: Float64Array;
  private H: Float64Array;
  private n: number;
  private def: RideDef;
  private parts: Parts;
  private p: Player;
  private snd: Sound;
  private hud: Hud;
  private fx: Fx;
  private level: Level;
  private people: () => Guard[];
  private trucks: { o: THREE.Object3D; s: number; v: number; d: number; stop: number; horn: number; up: boolean; model: string; half: number; stuck: number; call: number; open: number; /** Seconds it has waited for somebody on foot. */ shy: number; door?: SideDoor }[];
  private oxen: { o: THREE.Object3D; x: Ox; yaw: number; s: number; d: number; to: number; ph: number }[] = [];
  private oxT = 0;
  private lamps: THREE.Mesh[] = [];
  /** Help with the steering, 0..1. */
  assist = 0.5;

  constructor(road: number[][], def: RideDef, parts: Parts, on: { player: Player; snd: Sound; hud: Hud; fx: Fx; level: Level; people: () => Guard[] }) {
    const n = (this.n = road.length);
    this.def = def;
    this.parts = parts;
    this.p = on.player;
    this.snd = on.snd;
    this.hud = on.hud;
    this.fx = on.fx;
    this.level = on.level;
    this.people = on.people;
    this.P = Float64Array.from(road.flat());
    this.L = new Float64Array(n);
    this.H = new Float64Array(n);
    const P = this.P;
    for (let i = 1; i < n; i++) this.L[i] = this.L[i - 1] + Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 2] - P[i * 3 - 1]);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), h = Math.atan2(P[b * 3] - P[a * 3], P[b * 3 + 2] - P[a * 3 + 2]); this.H[i] = i ? this.H[i - 1] + turn(h - this.H[i - 1]) : h; }
    this.s = def.from;
    this.group.add(parts.car, parts.cover, parts.inside, parts.wheel, this.pole);
    parts.car.add(under(2.5, 5.4));
    parts.cover.add(under(2.8, 5.8));
    // headlights of whoever comes down, and the instruments of one's own
    const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.6, 5.4) }), disc = new THREE.CircleGeometry(0.11, 14);
    this.trucks = def.trucks.map((s, i) => { const o = parts.truck(); for (const x of [-0.84, 0.84]) { const l = new THREE.Mesh(disc, bulb); l.position.set(x, 1.32, 3.67); o.add(l); this.lamps.push(l); } o.add(under(3.2, 9)); this.group.add(o); return { o, s, v: 7.4 + (i % 3) * 0.9, d: 1.85, stop: 0, horn: 0, up: false, model: 'camiao', half: 4.4, stuck: 0, call: 0, open: 0, shy: 0 }; });
    for (const q of def.others ?? []) {
      const big = q.model === 'camiao', cab = q.model === 'candongueiro', o = parts.other(cab ? 'taxi' : q.model);
      for (const x of big ? [-0.84, 0.84] : [-0.62, 0.62]) { const l = new THREE.Mesh(disc, bulb); l.position.set(x, big ? 1.32 : 0.85, big ? 3.67 : q.model === 'jipe' ? 2.36 : 2.42); o.add(l); this.lamps.push(l); }
      o.add(under(big ? 3.2 : 2.5, big ? 9 : 5.4)); this.group.add(o);
      this.trucks.push({ o, s: q.s, v: 6, d: q.up ? -1.85 : 1.85, stop: 0, horn: 0, up: !!q.up, model: q.model, door: cab ? new SideDoor(o, parts.other('taxi_porta')) : undefined, half: big ? 4.4 : 2.6, stuck: 0, call: 0, open: 0, shy: 0 });
    }
    if (def.oxen) for (let i = 0; i < 3; i++) { const { o, x } = parts.ox(i); o.add(under(1.2, 2.9)); this.group.add(o); this.oxen.push({ o, x, yaw: 99, s: def.oxen.at + [0, 2.6, -1.8][i], d: [-2.3, 0.2, 2.2][i], to: [-2.3, 0.2, 2.2][i], ph: i * 2 }); }
    for (const x of [-0.66, 0.66]) { const l = new THREE.Mesh(disc, bulb); l.position.set(x, 0.93, 2.36); l.userData.own = true; parts.car.add(l); this.eyes.push(l); }
    // the pole is painted in red and white and turns on its post
    const at = this.at(def.gate), n_ = 9, len = 10.3, g = new THREE.CylinderGeometry(0.055, 0.045, len / n_, 10).rotateX(-Math.PI / 2), p = g.attributes.position, m_ = p.count, P_ = new Float32Array(n_ * m_ * 3), col = new Float32Array(n_ * m_ * 3), I: number[] = [];
    for (let i = 0; i < n_; i++) {
      for (let k = 0; k < m_; k++) { P_.set([p.getX(k), p.getY(k), p.getZ(k) + (i + 0.5) * (len / n_)], (i * m_ + k) * 3); col.set(i % 2 ? [0.62, 0.60, 0.55] : [0.50, 0.035, 0.03], (i * m_ + k) * 3); }
      for (let k = 0; k < g.index!.count; k++) I.push(g.index!.getX(k) + i * m_);
    }
    const bar = new THREE.BufferGeometry();
    bar.setAttribute('position', new THREE.BufferAttribute(P_, 3));
    bar.setAttribute('color', new THREE.BufferAttribute(col, 3));
    bar.setIndex(I);
    this.pole.add(new THREE.Mesh(bar, this.poleMat));
    this.pole.position.set(at.x, at.y + 1.02, at.z - 5.2);
    this.set(this.s, this.d);
    this.park();
    this.pose();
    this.place();
  }
  /** Puts it on the road, s metres along and d to the left. */
  private set(s: number, d: number, psi = 0) { const r = this.at(s); this.s = s; this.d = d; this.psi = psi; this.yaw = r.h + psi; this.pos.set(r.x + Math.cos(r.h) * d, 0, r.z - Math.sin(r.h) * d); this.pos.y = this.under(this.pos.x, this.pos.z); this.vel.set(0, 0, 0); this.v = 0; }
  /** Where on the road it is: the nearest point of the middle, looked for around the last one. */
  private track() {
    let s = this.s;
    for (let i = 0; i < 4; i++) { const r = this.at(s); s = clamp(s + (this.pos.x - r.x) * Math.sin(r.h) + (this.pos.z - r.z) * Math.cos(r.h), 0, this.end); }
    const r = this.at(s);
    this.s = s;
    this.d = (this.pos.x - r.x) * Math.cos(r.h) - (this.pos.z - r.z) * Math.sin(r.h);
    this.psi = turn(this.yaw - r.h);
    return r;
  }
  /** Height of what a wheel stands on there: tar, or the ground beside it. */
  private under(x: number, z: number) {
    let s = this.s, r = this.at(s);
    for (let i = 0; i < 3; i++) { s = clamp(s + (x - r.x) * Math.sin(r.h) + (z - r.z) * Math.cos(r.h), 0, this.end); r = this.at(s); }
    const d = Math.abs((x - r.x) * Math.cos(r.h) - (z - r.z) * Math.sin(r.h)), along = Math.abs((x - r.x) * Math.sin(r.h) + (z - r.z) * Math.cos(r.h));
    return d < 4.6 && along < 1 ? r.y + 0.04 : this.level.ground(x, z) + 0.03;
  }
  /** Is there level ground beside the road, or a parapet with nothing behind it? */
  private verge(side: number) { const r = this.at(this.s), h = (d: number) => this.level.ground(r.x + Math.cos(r.h) * d * side, r.z - Math.sin(r.h) * d * side) - r.y; return Math.abs(h(6.4)) < 0.8 && Math.abs(h(9.5)) < 1.25; }
  /** What people and bullets run into while it stands. */
  private park() { if (this.wall) this.wall.off = true; this.wall = this.level.add(this.body); this.level.refit(this.pos, 3); }
  /** The light that falls on the barrier. */
  shine(c: THREE.Color) { this.poleMat.color.copy(c); }
  get end() { return this.L[this.n - 1]; }
  /** Middle of the road at s: place, heading, bend and climb. */
  at(s: number) {
    const L = this.L, n = this.n, P = this.P;
    let i = clamp(Math.floor((s / L[n - 1]) * (n - 1)), 0, n - 2);
    while (i > 0 && L[i] > s) i--;
    while (i < n - 2 && L[i + 1] < s) i++;
    const w = L[i + 1] - L[i], k = clamp((s - L[i]) / w, 0, 1), m = (a: number, b: number) => a + (b - a) * k, h = m(this.H[i], this.H[i + 1]);
    return { x: m(P[i * 3], P[i * 3 + 3]), y: m(P[i * 3 + 1], P[i * 3 + 4]), z: m(P[i * 3 + 2], P[i * 3 + 5]), h, bend: (this.H[i + 1] - this.H[i]) / w, up: (P[i * 3 + 4] - P[i * 3 + 1]) / w };
  }
  /** A thing on the road at s, d to the left of the middle, turned by a against it. */
  private put(o: THREE.Object3D, s: number, d: number, a: number) { const r = this.at(s), h = r.h + a; if (s < 0) { r.x += Math.sin(r.h) * s; r.z += Math.cos(r.h) * s; r.y += r.up * s; } o.position.set(r.x + Math.cos(r.h) * d, r.y + 0.04, r.z - Math.sin(r.h) * d); o.rotation.set(-Math.atan(r.up) * Math.cos(a), h, 0, 'YXZ'); }

  private pitch = 0;
  private bank = 0;
  private pose(dt = 1) {
    const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), { x, z } = this.pos, h = (a: number, b: number) => this.under(x + f.x * a + f.z * b, z + f.z * a - f.x * b);
    // four wheels on whatever is under them, with springs in between
    const F = (h(1.38, 0.7) + h(1.38, -0.7)) / 2, R = (h(-1.38, 0.7) + h(-1.38, -0.7)) / 2, A = (h(1.38, 0.7) + h(-1.38, 0.7)) / 2, C = (h(1.38, -0.7) + h(-1.38, -0.7)) / 2, k = 1 - Math.exp(-dt * 13);
    this.pitch += (clamp(-Math.atan2(F - R, 2.76), -0.6, 0.6) - this.pitch) * k;
    this.bank += (clamp(Math.atan2(A - C, 1.4), -0.4, 0.4) - this.bank) * k;
    this.pos.y += ((F + R) / 2 + this.bump - this.pos.y) * (dt < 1 ? 1 - Math.exp(-dt * 18) : 1);
    this.q.setFromEuler(new THREE.Euler(this.pitch + this.dip, this.yaw, this.roll + this.bank, 'YXZ'));
    const inn = this.state === 'in';
    this.parts.car.visible = !inn && !this.covered;
    this.parts.cover.visible = !inn && this.covered;
    for (const l of this.eyes) l.visible = this.lights;
    this.parts.inside.visible = this.parts.wheel.visible = inn;
    for (const o of [this.parts.car, this.parts.cover, this.parts.inside]) { o.position.copy(this.pos); o.quaternion.copy(this.q); }
    const w = this.parts.wheel;
    w.position.copy(HUB).applyQuaternion(this.q).add(this.pos);
    w.quaternion.copy(this.q).multiply(TILT).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -this.steer * 4.2));
  }
  /** Is it rolling? */
  get moving() { return Math.hypot(this.vel.x, this.vel.z) > 0.6; }
  /** Point of the car in the world. */
  spot(p: THREE.Vector3) { return p.clone().applyQuaternion(this.q).add(this.pos); }
  /** Beside the driver's door. */
  get beside() { return this.spot(V(1.75, 0, 0.1)); }
  /** What bullets and people run into once it is parked. */
  get body(): Collider { return { x: this.pos.x, y: this.pos.y + 0.9, z: this.pos.z, hx: 0.94, hy: 0.9, hz: 2.3, c: Math.cos(this.yaw), s: Math.sin(this.yaw), mat: 'metal', round: false, off: false, q: 0 }; }

  /** Can someone standing at p reach it? */
  near(p: THREE.Vector3) { const at = p.clone().sub(this.pos).applyQuaternion(this.q.clone().invert()); return Math.max(Math.abs(at.x) - 0.95, Math.abs(at.z) - 2.3) < 1.2 && Math.abs(at.y) < 2; }
  enter() {
    const p = this.p;
    this.state = 'in';
    this.covered = false;
    if (this.wall) this.wall.off = true;
    p.free = p.away = true;
    p.busy = false;
    p.yaw = this.yaw + 0.04;
    p.pitch = 0.05;
    p.torch = this.lights;
    this.snd.door(this.pos, false, true);
    this.snd.engine('start');
    this.snd.music([this.pos.x, this.pos.y, this.pos.z], 0.34);
    this.pose();
  }
  /** Steps out, on the side of the driver if there is room. */
  exit() {
    const p = this.p;
    this.state = 'out';
    this.v = this.steer = this.bump = this.dip = this.roll = 0;
    this.vel.set(0, 0, 0);
    this.lights = p.torch;
    this.pose();
    this.park();
    this.snd.engine('stop');
    this.snd.music(null);
    this.snd.door(this.pos, true, true);
    p.seat = null;
    p.reach = null;
    p.free = p.busy = false;
    p.away = true;
    let at = this.spot(V(1.6, 0, 0.1));
    for (const [x, z] of [[1.6, 0.1], [-1.6, 0.1], [1.6, -1.6], [-1.6, -1.6], [0, -3.1], [0, 3.1]]) { const q = this.spot(V(x, 0, z)), g = this.level.ground(q.x, q.z), w = q.clone(); this.level.resolve(w, 0.28, g + 0.3, g + 1.7); if (Math.abs(g - this.pos.y) < 0.6 && w.distanceTo(q) < 0.05) { at = q.setY(g); break; } }
    p.pos.copy(at);
    p.yaw = this.yaw + 0.5;
    p.pitch = 0;
    p.torch = false;
    p.beam(null);
    this.onLeave?.();
  }
  /** Puts the car somewhere else on the road. */
  move(s: number, d = -1.75) { this.set(s, d); this.pose(); if (this.state === 'out') { this.park(); this.onLeave?.(); } }
  private place() {
    for (const k of this.trucks) this.put(k.o, k.s, k.d, k.up ? 0 : Math.PI);
    for (const x of this.oxen) { this.put(x.o, x.s, x.d, x.to > x.d + 0.05 ? 1.45 : x.to < x.d - 0.05 ? -1.45 : 1.2 + x.ph * 0.35); const h = x.o.rotation.y, dt = Math.min(0.1, this.t - this.oxT), goes = x.to !== x.d;
      if (x.yaw > 90) { x.yaw = h; x.x.place(x.o.position.x, x.o.position.z, h); continue; }
      const a = Math.atan2(Math.sin(h - x.yaw), Math.cos(h - x.yaw)); x.yaw += Math.max(-1.1 * dt, Math.min(1.1 * dt, a)); x.x.yaw = x.yaw;
      const l = Math.hypot(x.o.position.x - this.p.pos.x, x.o.position.z - this.p.pos.z);
      x.x.mood = goes ? 'walk' : l < 26 ? 'watch' : 'chew'; x.x.eye = !goes && l < 26 ? this.p.pos : null; if (dt > 0) x.x.update(dt, l > 90); }
    this.oxT = this.t;
  }
  /** Thrown back, and to the side. */
  private kick(v: number, side = 0) { const h = this.at(this.s).h; this.v = v; this.vel.set(Math.sin(this.yaw) * v, 0, Math.cos(this.yaw) * v); this.pos.x += Math.cos(h) * side; this.pos.z -= Math.sin(h) * side; }
  /** Everything solid around: the car is a row of three discs, and each is pushed out of what it touches. Returns how hard it hit. */
  private bumps() {
    const { pos, vel, level } = this;
    let hard = 0;
    for (const off of [1.5, -1.5, 0]) {
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), q = V(pos.x + fx * off, pos.y, pos.z + fz * off), w = q.clone();
      level.resolve(w, 0.93, pos.y + 0.45, pos.y + 1.5);
      level.limits?.hold(w, 0.95);
      const x = w.x - q.x, z = w.z - q.z, l = Math.hypot(x, z);
      if (l < 1e-4) continue;
      const nx = x / l, nz = z / l, m = Math.min(l, 0.6);
      pos.x += nx * m; pos.z += nz * m;
      // hit at one end, it turns away from the wall
      this.yaw += clamp((off * (fz * nx - fx * nz) * m) / (off * off + 1.9), -0.05, 0.05);
      const into = -(vel.x * nx + vel.z * nz);
      if (into > 0) { hard = Math.max(hard, into); vel.x += nx * into * 1.18; vel.z += nz * into * 1.18; }
    }
    return hard;
  }
  /** Whoever stands in the way: pushed aside at a walk, run over at speed. Others have the sense to jump. */
  private crowd(dt: number) {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), go = Math.abs(this.v), way = Math.sign(this.v || 1);
    for (const g of this.people()) {
      if (!g.alive || g.hidden || Math.abs(g.pos.y - this.pos.y) > 1.6) continue;
      const x = g.pos.x - this.pos.x, z = g.pos.z - this.pos.z, a = x * fx + z * fz, b = x * fz - z * fx;
      if (a * way > 0 && a * way < 4 + go * 1.1 && Math.abs(b) < 1.5 && go > 2.5) { const o = (b >= 0 ? 1 : -1) * dt * 3.4; g.pos.x += fz * o; g.pos.z -= fx * o; }
      if (Math.abs(a) > 2.55 || Math.abs(b) > 1.18) continue;
      if (go > 4.2) { this.onHit?.(g, this.v); this.crash(1.5 + go * 0.2); this.vel.multiplyScalar(0.86); }
      else { const o = (b >= 0 ? 1 : -1) * (1.2 - Math.abs(b)); g.pos.x += fz * o; g.pos.z -= fx * o; }
    }
  }
  private crash(k: number, what = '') {
    const p = this.p;
    if (this.bumpT > 0) return;
    this.bumpT = 0.7;
    p.rock(Math.min(0.9, 0.18 + k * 0.07));
    p.jar = Math.min(2, p.jar + k * 0.16);
    this.snd.crash(this.pos);
    const hurt = Math.max(0, (k - 3.2) * 3.4);
    if (hurt > 1) p.hurt(Math.min(60, hurt));
    for (let i = 0; i < 5; i++) this.fx.puff(this.spot(V(Math.sign(this.d) * 0.95, 0.5, 1.2 - i * 0.5)), V((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2), 0.7, 0.2, 0.8, new THREE.Color(0.32, 0.26, 0.2), 0.5);
    if (what && this.t > 3) this.hud.say('', what, 3, true);
  }

  update(dt: number, k: Pedals) {
    const { p, hud, snd, def } = this;
    this.t += dt;
    this.bumpT -= dt;
    // ---- the others
    const { street, folk } = this.parts;
    // far from any eye the cattle let everybody through; otherwise the whole road would come to stand behind them
    const ox = this.oxen.length ? this.oxen[0].o.position : null, herd = !!ox && Math.hypot(ox.x - p.pos.x, ox.z - p.pos.z) < 280 && Math.abs(this.s - this.oxen[0].s) < 420;
    for (const c of this.trucks) {
      // seen from the one who drives it: which way is on, and how far to whatever is there
      const w = c.up ? 1 : -1, to = (o: number) => (o - c.s) * w, ahead = c.s - this.s, me = to(this.s);
      c.stop = Math.max(0, c.stop - dt);
      const mine = me > 0 && me < c.half + 10.5 && Math.abs(this.d - c.d) < 2.1;
      // it waits for cattle, for whoever drives before it, for whoever blocks its lane, and for people on foot
      let wait = c.stop > 0 || mine || (herd && this.oxen.some((x) => to(x.s) > 0 && to(x.s) < 13 && x.d < 4.4)) || this.trucks.some((o) => o !== c && Math.abs(o.d - c.d) < 1.9 && to(o.s) > 0 && to(o.s) < c.half + o.half + 5);
      const px = c.o.position.x, pz = c.o.position.z, fx = Math.sin(c.o.rotation.y), fz = Math.cos(c.o.rotation.y), foot = (x: number, z: number, y: number) => { const a = (x - px) * fx + (z - pz) * fz; return a > 0 && a < c.half + 5.5 && Math.abs((x - px) * fz - (z - pz) * fx) < 1.75 && Math.abs(y - c.o.position.y) < 3; };
      if (Math.abs(c.s - this.s) < 260 || this.state !== 'in') {
        if (this.state !== 'in' && foot(p.pos.x, p.pos.z, p.pos.y)) { wait = true; if (c.horn < 0) { c.horn = 5; snd.horn(c.o.position, c.model === 'camiao'); } }
        // somebody stands there who will not move: he is passed at a walk
        if (!wait && c.shy < 5) wait = this.people().some((g) => g.alive && !g.hidden && foot(g.pos.x, g.pos.z, g.pos.y)) || !!folk?.().some((q) => !q.gone && !q.seat && foot(q.x, q.z, q.y));
      }
      c.shy = wait && !mine && c.v < 0.3 ? c.shy + dt : Math.max(0, c.shy - dt * 0.6);
      // the shelter in the village
      if (street && def.stop !== undefined && c.up && c.model === 'candongueiro' && !c.call) {
        const gap = def.stop - c.s;
        if (gap > -0.8 && gap < 11) {
          if (gap > 0.6) c.v = Math.min(c.v, Math.sqrt(2 * 2.2 * gap));
          else { wait = true; if (!c.open) c.open = street.arrive(0, c.o, c.model); c.open -= dt; if (c.open < 0.9 && c.open + dt >= 0.9) street.call(c.o, 'fecha'); if (c.open <= -6 || (c.open <= 0 && !street.held(c.o) && (!c.door || c.door.shut))) { street.leave(c.o); c.open = 0; c.call = 1; } }
        }
      }
      // whoever has left his car on the road is driven round, if nobody comes the other way
      c.stuck = mine && this.v < 0.5 && c.up ? c.stuck + dt : Math.max(0, c.stuck - dt * 0.5);
      const parked = Math.abs(me) < 16 && me > -9 && c.up && this.v < 0.5, clear = !this.trucks.some((o) => o.up !== c.up && to(o.s) > -8 && to(o.s) < 70);
      const lane = c.up ? (parked && (c.stuck > 4 || c.d > -1.7) && (clear || c.d > 0) ? Math.min(2.2, this.d + 3.2) : -1.85) : 1.85;
      if (parked && c.stuck > 4 && clear) wait = false;
      c.d += clamp(lane - c.d, -1.3 * dt, 1.3 * dt);
      // up there they wait for one another while somebody is about
      const near_ = Math.abs(this.s - def.top) < 150;
      if (c.up && near_ && c.s < this.s - 60 && c.s > def.top - 170) wait = true;
      const pace = (c.up ? (c.model === 'camiao' ? 6.2 : 8.6) : c.model === 'camiao' ? 7.4 : 8.8) / (1 + Math.abs(this.at(c.s).bend) * 9);
      c.v = near(c.v, wait ? 0 : pace, wait ? 2.6 : 1.4, dt);
      c.s += w * c.v * dt;
      // they come out of the tunnel and go into it; up there a new one comes round the last bend, but never out of nothing
      if (!c.up && c.s < -34) c.s = 1e6;
      if (c.up && c.s > def.top && c.s < 1e5 && Math.abs(c.s - this.s) > 90) c.s = 1e6;
      if (c.s > 1e5) {
        c.o.visible = false;
        const s0 = c.up ? -34 : def.top;
        if ((!c.up && near_) || this.trucks.some((o) => o !== c && Math.abs(o.s - s0) < 60)) continue;
        c.s = s0; c.v = 6; c.d = c.up ? -1.85 : 1.85; c.call = c.stuck = 0;
      }
      c.o.visible = Math.abs(c.s - this.s) < 260 || (this.state !== 'in' && Math.hypot(c.o.position.x - p.pos.x, c.o.position.z - p.pos.z) < 240);
      c.horn -= dt;
      if (this.state === 'in' && !c.up && ahead > 6 && ahead < 46 && this.d > 0.1 && c.horn < 0) { c.horn = 3; snd.horn(c.o.position, c.model === 'camiao'); }
      if (c.up && c.stuck > 3 && c.horn < 0) { c.horn = 6; snd.horn(c.o.position, c.model === 'camiao'); }
      if (this.state === 'in' && Math.abs(ahead) < c.half + 2 && Math.abs(this.d - c.d) < 2.05 && this.bumpT <= 0 && (!c.up || Math.abs(this.v - c.v) > 2.5)) { this.crash(c.up ? 1.5 + Math.abs(this.v - c.v) * 0.5 : 5 + this.v * 0.7, c.up ? 'Xé, bateste em quem ia à tua frente!' : 'Xé, bateste em quem descia! Nas curvas, encosta-te à direita.'); this.kick(ahead > 0 ? (c.up ? Math.max(-1, c.v - 1.5) : -2.4) : 3, c.up ? 0 : Math.min(this.d, -0.6) - this.d); if (!c.up) c.stop = 2.6; }
      else if (this.state === 'in' && c.up && Math.abs(ahead) < c.half + 2.2 && Math.abs(this.d - c.d) < 2.05 && ahead > 0 && this.v > c.v) this.kick(c.v);
    }
    // a lorry that has the cattle before it leans on its horn as well, once there is somebody to see it
    if (this.oxen.length && Math.abs(this.s - this.oxen[0].s) < 90) for (const c of this.trucks) if (c.up && c.v < 0.4 && this.oxen.some((x) => x.to === x.d && x.s - c.s > 0 && x.s - c.s < 16) && c.horn < 0) { c.horn = 4; snd.horn(c.o.position, c.model === 'camiao'); for (const y of this.oxen) if (y.to === y.d) y.to = 5.5 + (y.d + 2.3) * 0.25; }
    for (const x of this.oxen) {
      const gap = x.s - this.s;
      if (this.state === 'in' && gap > -3 && gap < 34 && x.to === x.d && ((k.horn && gap < 30) || (gap < 11 && this.v < 3 && (this.idle += dt) > 3))) { for (const y of this.oxen) if (y.to === y.d) y.to = 5.5 + (y.d + 2.3) * 0.25; snd.moo(x.o.position); }
      if (x.to !== x.d) { const m = Math.sign(x.to - x.d) * 1.25 * dt; x.d = Math.abs(x.to - x.d) < Math.abs(m) ? x.to : x.d + m; }
      if (this.state === 'in' && gap > -2 && gap < 3.4 && Math.abs(this.d - x.d) < 1.35 && this.bumpT <= 0) { this.crash(2.5 + this.v * 0.35, 'Cuidado com os bois! Buzina com H, e espera que saiam da frente.'); this.kick(-1.6); for (const y of this.oxen) y.to = 5.5 + (y.d + 2.3) * 0.25; }
    }
    this.place();

    for (const c of this.trucks) c.door?.update(dt, c.open > 0.9 || (c.open !== 0 && !!street?.held(c.o)), (q, k) => { if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 30) snd.slide(q, k); });
    this.gate.k += Math.max(-0.7 * dt, Math.min(0.7 * dt, this.gate.want - this.gate.k));
    this.pole.rotation.x = this.gate.broken ? 0.25 : -this.gate.k * 1.32;
    this.pole.rotation.y = this.gate.broken ? 1.1 : 0;
    if (this.state !== 'in') { this.pose(); return; }

    // ---- engine, brakes, slope
    const r = this.track(), dead = p.hp <= 0, wasS = this.s;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let long = this.vel.x * fx + this.vel.z * fz, lat = this.vel.x * fz - this.vel.z * fx;
    const going = Math.abs(long), gas = dead ? 0 : k.gas, tar = Math.abs(this.d) < EDGE;
    let a = 9.81 * 0.42 * Math.sin(this.pitch) - Math.sign(long) * (0.35 + going * 0.022 + (tar ? 0 : 0.9));
    if (gas > 0) a += long < -0.3 ? 9 : 6.8 * (1 - clamp(long / (tar ? 25 : 15), 0, 1) ** 1.5);
    else if (gas < 0) a += long > 0.3 ? -10.5 : -3.6 * (1 - clamp(-long / 5.5, 0, 1));
    else a -= Math.sign(long) * 0.9;
    if (k.hand || dead) a = -Math.sign(long) * 6;
    const before = long;
    long += a * dt;
    if ((gas === 0 || k.hand || dead) && before * long < 0) long = 0;
    // a parked car does not roll back
    if (gas === 0 && Math.abs(long) < 0.25) long = 0;
    // ---- steering: the faster, the finer. On the road the wheel helps to follow it
    const most = Math.min(0.62, Math.atan((8.8 * 2.75) / Math.max(16, long * long)) + 0.05), hands = dead ? 0 : k.wheel;
    const along = tar && Math.abs(this.psi) < 1.1 && going > 3;
    const follow = along ? clamp(Math.atan(2.75 * this.at(this.s + going * 0.35).bend) - this.psi * 0.55 - (this.d + 1.75) * 0.018, -0.5, 0.5) * this.assist : 0;
    const want = hands ? hands * most + follow * 0.35 : follow;
    this.steer += clamp(want - this.steer, -(hands ? 1.7 : 2.6) * dt, (hands ? 1.7 : 2.6) * dt);
    // ---- tyres: they turn the car as far as they grip; what is left of the old direction slides
    const grip = (k.hand ? 3.6 : 8.4) * (tar ? 1 : 0.72);
    let w = (long * Math.tan(this.steer)) / 2.75;
    const side = long * w;
    if (Math.abs(side) > grip * 1.1) w *= (grip * 1.1) / Math.abs(side);
    if (k.hand && going > 4 && hands) w += hands * Math.sign(long) * 0.55;
    this.yaw += w * dt;
    lat -= clamp(lat * 10 * dt, -grip * dt, grip * dt);
    this.slip = near(this.slip, clamp((Math.abs(lat) - 0.5) / 2.2, 0, 1) + (k.hand && going > 3 ? 0.6 : 0) + (gas < 0 && long > 9 ? 0.25 : 0), 9, dt);
    { const x = Math.sin(this.yaw), z = Math.cos(this.yaw); this.vel.set(fx * long + fz * lat, 0, fz * long - fx * lat); void x; void z; }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // ---- what stands in the way
    const hit = this.bumps();
    if (hit > 1.3) this.crash(hit); else if (hit > 0.05 && going > 2 && Math.random() < dt * 10) snd.scrape();
    this.crowd(dt);
    // a slope no car climbs, or an edge no driver wants
    { const x = Math.sin(this.yaw) * Math.sign(long || 1), z = Math.cos(this.yaw) * Math.sign(long || 1), h0 = this.under(this.pos.x, this.pos.z), h1 = this.under(this.pos.x + x * 1.9, this.pos.z + z * 1.9); if (Math.abs(h1 - h0) > 1.35 && Math.abs(this.d) > EDGE - 0.5) { this.pos.x -= this.vel.x * dt; this.pos.z -= this.vel.z * dt; if (going > 2.5) this.crash(going * 0.5); this.vel.multiplyScalar(-0.15); } }
    // ---- the parapet, wherever there is nothing behind it
    const n = this.track(), out = Math.sign(this.d), room = EDGE - 0.96 * Math.abs(Math.cos(this.psi)) - 1.7 * Math.abs(Math.sin(this.psi));
    if (Math.abs(this.d) > room && Math.abs(this.d) < EDGE + 2.5 && !this.verge(out)) {
      const lx = Math.cos(n.h) * out, lz = -Math.sin(n.h) * out, over = Math.abs(this.d) - room, into = this.vel.x * lx + this.vel.z * lz;
      this.pos.x -= lx * over; this.pos.z -= lz * over;
      if (into > 0) {
        this.vel.x -= lx * into * 1.15; this.vel.z -= lz * into * 1.15;
        // it scrapes along and straightens up, unless it came in hard
        this.yaw -= clamp(this.psi * 0.6, -0.9, 0.9) * dt * Math.min(3, going * 0.3) * (Math.cos(this.psi) > 0 ? 1 : -1);
        if (into > 1.4) { this.crash(into); this.vel.multiplyScalar(clamp(1 - into * 0.08, 0.35, 0.94)); } else if (going > 2) { this.vel.multiplyScalar(1 - 0.35 * dt); if (Math.random() < dt * 9) snd.scrape(); }
      }
      this.track();
    }
    this.v = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw);
    // the ends of the road, and the pole across it
    const hold = (at: number) => { const q = this.at(at), back = at - this.s; this.pos.x += Math.sin(q.h) * back; this.pos.z += Math.cos(q.h) * back; const f = this.vel.x * Math.sin(q.h) + this.vel.z * Math.cos(q.h); this.vel.x -= Math.sin(q.h) * f; this.vel.z -= Math.cos(q.h) * f; this.s = at; return f; };
    if (this.s < 4 && Math.abs(this.d) < 30) hold(4);
    if (this.s > this.end - 4) hold(this.end - 4);
    const g_ = this.gate, nose = def.gate - 2.5, tail = def.gate + 2.5;
    if (g_.k < 0.75 && !g_.broken && Math.abs(this.d) < 6) {
      if (wasS <= nose && this.s > nose) { if (this.v > 10.5) { g_.broken = true; this.crash(6, 'Rebentaste com a barreira! Agora é que há maka.'); this.onRam?.(); } else { const f = hold(nose); if (f > 1.5) this.crash(f * 0.45); } }
      else if (wasS >= tail && this.s < tail) { const f = hold(tail); if (f < -1.5) this.crash(-f * 0.45); }
    }
    this.v = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw);

    // ---- the body leans, dives and shakes
    this.roll = near(this.roll, clamp(-this.v * w * 0.0085, -0.07, 0.07), 5, dt);
    this.dip = near(this.dip, clamp(-(this.v - before) / Math.max(dt, 1e-3) * 0.0034, -0.03, 0.035), 5, dt);
    const rough = Math.min(1, going / 14);
    { const q = tar ? this.s : this.pos.x + this.pos.z; this.bump = (Math.sin(q * 1.9) * 0.6 + Math.sin(q * 4.3 + 1) * 0.4) * (tar ? 0.007 : 0.02) * rough; }
    this.pose(dt);

    // ---- engine sound: revs climb within each gear
    const g = GEARS.findIndex((x) => going < x), top = GEARS[Math.max(0, g)], low = g > 0 ? GEARS[g - 1] * 0.62 : 0;
    this.gear = g;
    this.rpm = near(this.rpm, 850 + 3300 * clamp((going - low) / (top - low), 0, 1) + (gas > 0 ? 350 : 0), 6, dt);
    snd.engine('run', this.rpm, Math.max(0.15, gas > 0 ? 1 : 0.25), going, this.slip, this.spot(V(0, 1, 1.6)));
    if (k.horn && !this.horned) snd.horn(this.spot(V(0, 0.8, 2)), false);
    this.horned = k.horn;

    // ---- the driver
    const eye = this.spot(EYE).add(V(0, this.bump * 0.8 + Math.sin(this.t * 31) * 0.0009 * rough, 0));
    p.yaw += turn(this.yaw - (p.seat?.yaw ?? this.yaw));
    let rel = turn(p.yaw - this.yaw);
    // the head looks into the bend by itself and comes back to the road when the mouse rests
    const lead = (tar ? clamp(this.at(this.s + 7 + going * 0.7).h - r.h - this.psi, -0.55, 0.55) * 0.62 : this.steer * 0.8 * Math.sign(this.v || 1)) * Math.min(1, going / 5);
    if (Math.abs(p.turned) > 1e-4) this.glance = 1.4;
    this.glance -= dt;
    if (this.glance < 0 && going > 1) { const c = near(rel, lead, 1.9, dt); p.yaw += c - rel; rel = c; p.pitch = near(p.pitch, 0.045, 1.6, dt); }
    rel = clamp(rel, -2.3, 2.3);
    p.yaw = this.yaw + rel;
    p.pitch = clamp(p.pitch, -0.8, 0.75);
    const up = -this.pitch - this.dip, lean = this.roll + this.bank;
    p.seat = { eye, yaw: this.yaw, pitch: -up * Math.cos(rel), roll: lean * Math.cos(rel) - up * Math.sin(rel) * 0.6, q: this.q };
    p.pos.copy(this.pos);
    const grip_ = (x: number) => { const f = clamp(this.steer * 4.2, -0.95, 0.95), h = V(x * 0.176, 0.055, -0.012).applyAxisAngle(V(0, 0, 1), -f); return h.applyQuaternion(TILT).add(HUB).applyQuaternion(this.q).add(this.pos); };
    { const shift = this.t % 14 > 12.9 && going > 6; p.reach = { L: grip_(1), R: shift ? this.spot(V(0.03, 1.0, 0.09)) : grip_(-1), how: ['wheel', shift ? 'bar' : 'wheel'] }; }
    this.lights = p.torch;
    p.beam(p.torch ? { at: this.spot(V(0, 0.95, 2.35)), to: this.spot(V(0, -0.55, 16)) } : null);

    // ---- words on the way
    def.lines.forEach((l, i) => { if (!this.said.has(i) && this.s > l.at && !hud.speaking) { this.said.add(i); hud.say(l.who, l.text, undefined, false, () => snd.line([l.who === 'Imbondeiro' ? 'controlo' : l.who], l.text, { radio: true })); } });
  }
  /** How deep in the shade of the mountain, 1 to 0. */
  get deep() { return 1 - ease(-34, -3, this.p.pos.y); }
  /** What the corner of the screen says. */
  get panel() { return `JIPE  ${Math.round(Math.abs(this.v) * 3.6)} km/h\nALTITUDE ${Math.round(1845 + this.pos.y).toLocaleString('pt-PT')} m\nFARÓIS ${this.p.torch ? 'LIGADOS' : 'APAGADOS'}  F`; }
  get gearNo() { return this.gear + 1; }
  get cars() { return this.trucks.filter((c) => c.s < 1e5).map((c) => c.o.position); }
  get taxis() { return this.trucks.filter((c) => c.model === 'candongueiro').map((c) => c.o); }
  /** The nearest truck. */
  get truck() { return this.trucks.filter((c) => c.model === 'camiao').reduce((a, b) => (Math.abs(b.s - this.s) < Math.abs(a.s - this.s) ? b : a)).o; }
  /** Who the driver should mind, for tests. */
  get traffic() { return this.trucks.map((c) => ({ s: c.s, d: c.d })); }
  dispose() { for (const l of this.lamps) l.geometry.dispose(); }
}
