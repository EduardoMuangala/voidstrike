import * as THREE from 'three';
import type { Fx } from './fx';
import type { Hud } from './hud';
import type { Collider, Level } from './level';
import type { Player } from './player';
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
  oxen?: { at: number };
  gate: number;
  /** Said over the radio at the wheel. */
  lines: { at: number; who: string; text: string }[];
}
/** What is done with the keys: 1 forward, -1 back; 1 left, -1 right. */
export interface Pedals { gas: number; wheel: number; hand: boolean; horn: boolean }
export interface Parts { car: THREE.Object3D; cover: THREE.Object3D; inside: THREE.Object3D; wheel: THREE.Object3D; truck(): THREE.Object3D; ox(i: number): THREE.Object3D }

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

/** One car on one road. It is steered, it slides when bends are taken too fast, and it scrapes along what stands beside the tar. */
export class Drive {
  state: 'out' | 'in' = 'out';
  /** Are the headlights on, is it under its tarpaulin? */
  lights = false;
  covered = false;
  /** The pole across the road: 0 down, 1 up. */
  gate = { k: 0, want: 0, broken: false };
  /** Somebody broke through the barrier; the driver got out. */
  onRam?: () => void;
  onLeave?: () => void;
  group = new THREE.Group();
  /** Metres along the road and to the left of its middle, heading against the road, speed. */
  s: number;
  d = -3.1;
  psi = 0;
  v = 0;
  pos = V();
  yaw = 0;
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
  private bays: number[][];
  private trucks: { o: THREE.Object3D; s: number; v: number; d: number; stop: number; horn: number }[];
  private oxen: { o: THREE.Object3D; s: number; d: number; to: number; ph: number }[] = [];
  private lamps: THREE.Mesh[] = [];
  /** Help with the steering, 0..1. */
  assist = 0.5;

  constructor(road: number[][], def: RideDef, parts: Parts, on: { player: Player; snd: Sound; hud: Hud; fx: Fx; level: Level }) {
    const n = (this.n = road.length);
    this.def = def;
    this.parts = parts;
    this.p = on.player;
    this.snd = on.snd;
    this.hud = on.hud;
    this.fx = on.fx;
    this.level = on.level;
    this.bays = on.level.data.bays ?? [];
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
    this.trucks = def.trucks.map((s, i) => { const o = parts.truck(); for (const x of [-0.84, 0.84]) { const l = new THREE.Mesh(disc, bulb); l.position.set(x, 1.32, 3.67); o.add(l); this.lamps.push(l); } o.add(under(3.2, 9)); this.group.add(o); return { o, s, v: 7.4 + (i % 3) * 0.9, d: 1.85, stop: 0, horn: 0 }; });
    if (def.oxen) for (let i = 0; i < 3; i++) { const o = parts.ox(i); o.add(under(1.2, 2.9)); this.group.add(o); this.oxen.push({ o, s: def.oxen.at + [0, 2.6, -1.8][i], d: [-2.3, 0.2, 2.2][i], to: [-2.3, 0.2, 2.2][i], ph: i * 2 }); }
    for (const x of [-0.66, 0.66]) { const l = new THREE.Mesh(disc, bulb); l.position.set(x, 0.93, 2.36); parts.car.add(l); this.eyes.push(l); }
    // the pole is painted in red and white and turns on its post
    const g = new THREE.CylinderGeometry(0.055, 0.045, 1, 10).rotateX(-Math.PI / 2), at = this.at(def.gate), n_ = 9, len = 10.3;
    for (let i = 0; i < n_; i++) {
      const c = i % 2 ? [0.62, 0.60, 0.55] : [0.50, 0.035, 0.03], b = g.clone(), col = new Float32Array(b.attributes.position.count * 3);
      for (let k = 0; k < col.length; k += 3) col.set(c, k);
      b.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(b, this.poleMat);
      m.scale.z = len / n_;
      m.position.z = (i + 0.5) * (len / n_);
      this.pole.add(m);
    }
    this.pole.position.set(at.x, at.y + 1.02, at.z - 5.2);
    this.park();
    this.pose();
    this.place();
  }
  /** What people and bullets run into while it stands. */
  private park() { if (this.wall) this.wall.off = true; const r = this.at(this.s); this.yaw = r.h + this.psi; this.pos.set(r.x + Math.cos(r.h) * this.d, r.y + 0.04, r.z - Math.sin(r.h) * this.d); this.wall = this.level.add(this.body); this.level.refit(this.pos, 3); }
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
  private put(o: THREE.Object3D, s: number, d: number, a: number) { const r = this.at(s), h = r.h + a; o.position.set(r.x + Math.cos(r.h) * d, r.y + 0.04, r.z - Math.sin(r.h) * d); o.rotation.set(-Math.atan(r.up) * Math.cos(a), h, 0, 'YXZ'); }

  private pose() {
    const r = this.at(this.s);
    this.yaw = r.h + this.psi;
    this.pos.set(r.x + Math.cos(r.h) * this.d, r.y + 0.04 + this.bump, r.z - Math.sin(r.h) * this.d);
    this.q.setFromEuler(new THREE.Euler(-Math.atan(r.up) * Math.cos(this.psi) + this.dip, this.yaw, this.roll, 'YXZ'));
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
  move(s: number, d = -1.75) { this.s = s; this.d = d; this.psi = this.v = 0; this.pose(); if (this.state === 'out') { this.park(); this.onLeave?.(); } }
  /** Is this place on the road, or where one can pull over? */
  private bay(s: number, d: number) { const r = this.at(s), x = r.x + Math.cos(r.h) * d, z = r.z - Math.sin(r.h) * d; return this.bays.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]) || Math.abs(d) < EDGE; }

  private place() {
    for (const k of this.trucks) this.put(k.o, k.s, k.d, Math.PI);
    for (const x of this.oxen) { this.put(x.o, x.s, x.d, x.to > x.d + 0.05 ? 1.45 : x.to < x.d - 0.05 ? -1.45 : 1.2 + x.ph * 0.35); x.o.position.y += x.to === x.d ? 0 : Math.abs(Math.sin(this.t * 7 + x.ph)) * 0.03; }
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
    for (const c of this.trucks) {
      const ahead = c.s - this.s;
      c.stop = Math.max(0, c.stop - dt);
      // it waits for cattle, for the truck in front, and for whoever blocks its lane
      const wait = c.stop > 0 || (ahead > 0 && ahead < 15 && Math.abs(this.d - c.d) < 2.1) || this.oxen.some((x) => c.s - x.s > 0 && c.s - x.s < 13 && x.d < 4.4) || this.trucks.some((o) => o !== c && c.s - o.s > 0 && c.s - o.s < 14);
      c.v = near(c.v, wait ? 0 : 7.4 / (1 + Math.abs(this.at(c.s).bend) * 9), wait ? 2.6 : 1.4, dt);
      c.s -= c.v * dt;
      // a new one comes round the last bend, but never out of nothing
      if (c.s < 2) { c.s = 1e6; }
      if (c.s > 1e5) { c.o.visible = false; if (Math.abs(this.s - def.top) < 150 || this.trucks.some((o) => o !== c && Math.abs(o.s - def.top) < 60)) continue; c.s = def.top; c.v = 6; }
      c.o.visible = Math.abs(c.s - this.s) < 260;
      c.horn -= dt;
      if (this.state === 'in' && ahead > 6 && ahead < 46 && this.d > 0.1 && c.horn < 0) { c.horn = 3; snd.horn(c.o.position, true); }
      if (this.state === 'in' && Math.abs(ahead) < 6.4 && Math.abs(this.d - c.d) < 2.05 && this.bumpT <= 0) { this.crash(5 + this.v * 0.7, 'Bateste num camião. Mantém-te à direita nas curvas.'); this.v = ahead > 0 ? -2.4 : 3; c.stop = 2.6; this.d = Math.min(this.d, -0.6); }
    }
    for (const x of this.oxen) {
      const gap = x.s - this.s;
      if (this.state === 'in' && gap > -3 && gap < 34 && x.to === x.d && ((k.horn && gap < 30) || (gap < 11 && this.v < 3 && (this.idle += dt) > 3))) { for (const y of this.oxen) if (y.to === y.d) y.to = 5.5 + (y.d + 2.3) * 0.25; snd.moo(x.o.position); }
      if (x.to !== x.d) { const m = Math.sign(x.to - x.d) * 1.25 * dt; x.d = Math.abs(x.to - x.d) < Math.abs(m) ? x.to : x.d + m; }
      if (this.state === 'in' && gap > -2 && gap < 3.4 && Math.abs(this.d - x.d) < 1.35 && this.bumpT <= 0) { this.crash(2.5 + this.v * 0.35, 'Cuidado com os bois! Buzina com H e espera que saiam.'); this.v = -1.6; for (const y of this.oxen) y.to = 5.5 + (y.d + 2.3) * 0.25; }
    }
    this.place();

    this.gate.k += Math.max(-0.7 * dt, Math.min(0.7 * dt, this.gate.want - this.gate.k));
    this.pole.rotation.x = this.gate.broken ? 0.25 : -this.gate.k * 1.32;
    this.pole.rotation.y = this.gate.broken ? 1.1 : 0;
    if (this.state !== 'in') { this.pose(); return; }

    // ---- engine, brakes, slope
    const r = this.at(this.s), going = Math.abs(this.v), dead = p.hp <= 0, was = { s: this.s, d: this.d, psi: this.psi };
    const gas = dead ? 0 : k.gas;
    let a = -9.81 * 0.42 * (r.up / Math.hypot(1, r.up)) - Math.sign(this.v) * (0.35 + going * 0.022);
    if (gas > 0) a += this.v < -0.3 ? 8 : 6.4 * (1 - clamp(this.v / 24, 0, 1) ** 1.5);
    else if (gas < 0) a += this.v > 0.3 ? -9.5 : -3.2 * (1 - clamp(-this.v / 4.5, 0, 1));
    else a -= Math.sign(this.v) * 0.9;
    if (k.hand || dead) a = -Math.sign(this.v) * 7;
    const before = this.v;
    this.v += a * dt;
    if ((gas === 0 || k.hand || dead) && before * this.v < 0) this.v = 0;
    // a parked car does not roll back
    if (gas === 0 && Math.abs(this.v) < 0.25) this.v = 0;
    // ---- steering: the faster, the finer
    const most = Math.min(0.62, Math.atan((8.6 * 2.75) / Math.max(16, this.v * this.v)) + 0.05), hands = dead ? 0 : k.wheel;
    const follow = clamp(Math.atan(2.75 * this.at(this.s + going * 0.35).bend) - this.psi * 0.55 - (this.d + 1.75) * 0.018, -0.5, 0.5) * this.assist;
    const want = hands ? hands * most + follow * 0.35 : follow;
    this.steer += clamp(want - this.steer, -(hands ? 1.5 : 2.2) * dt, (hands ? 1.5 : 2.2) * dt);
    // ---- grip: beyond it the car turns less than the wheels ask, and drifts to the outside
    let w = (this.v * Math.tan(this.steer)) / 2.75;
    const side = this.v * w, grip = k.hand ? 4.6 : 7.4;
    this.slip = near(this.slip, clamp((Math.abs(side) - grip * 0.86) / 3, 0, 1) + (k.hand && going > 3 ? 0.6 : 0) + (gas < 0 && this.v > 9 ? 0.25 : 0), 9, dt);
    if (Math.abs(side) > grip) w = (Math.sign(side) * grip) / Math.max(1, going) * Math.sign(this.v || 1);
    const ds = (this.v * Math.cos(this.psi)) / Math.max(0.35, 1 - r.bend * this.d);
    this.s += ds * dt;
    this.d += this.v * Math.sin(this.psi) * dt;
    this.psi = turn(this.psi + (w - r.bend * ds) * dt);
    if (Math.abs(side) > grip) this.d -= Math.sign(r.bend || side) * (Math.abs(side) - grip) * 0.05 * dt * going * 0.2;
    // ---- what stands beside the road, unless there is room to pull over
    const room = EDGE - 0.96 * Math.abs(Math.cos(this.psi)) - 1.7 * Math.abs(Math.sin(this.psi));
    if (Math.abs(this.d) > room && !(Math.abs(this.d) > EDGE ? this.bay(this.s, this.d) : this.bay(this.s, Math.sign(this.d) * (EDGE + 1.6)))) {
      const hit = Math.abs(this.v * Math.sin(this.psi)) * (Math.sign(this.psi * this.v) === Math.sign(this.d) ? 1 : 0);
      if (Math.abs(this.d) > EDGE + 0.4) { this.s = was.s; this.d = was.d; this.psi = was.psi; if (going > 2) this.crash(going * 0.6); this.v *= -0.2; }
      else {
        this.d = Math.sign(this.d) * room;
        if (hit > 1.1) { this.crash(hit); this.v *= clamp(1 - hit * 0.09, 0.3, 0.92); this.psi *= -0.25; } else if (going > 2) { this.v -= Math.sign(this.v) * 5 * dt; this.psi -= Math.sign(this.d) * Math.sign(this.v) * 0.5 * dt; if (Math.random() < dt * 9) snd.scrape(); }
      }
    }
    // the ends of the road, and the pole across it
    if (this.s < 24) { this.s = 24; this.v = Math.max(0, this.v); }
    if (this.s > def.to) { this.s = def.to; if (this.v > 4) this.crash(this.v * 0.4); this.v = Math.min(0, this.v); }
    const g_ = this.gate, nose = def.gate - 2.5, tail = def.gate + 2.5;
    if (g_.k < 0.75 && !g_.broken) {
      if (was.s <= nose && this.s > nose) { if (this.v > 10.5) { g_.broken = true; this.crash(6, 'Rebentaste com a barreira!'); this.onRam?.(); } else { this.s = nose; if (this.v > 1.5) this.crash(this.v * 0.45); this.v = Math.min(0, -this.v * 0.15); } }
      else if (was.s >= tail && this.s < tail) { this.s = tail; if (this.v < -1.5) this.crash(-this.v * 0.45); this.v = 0; }
    }

    // ---- the body leans, dives and shakes
    this.roll = near(this.roll, clamp(-side * 0.0085, -0.07, 0.07), 5, dt);
    this.dip = near(this.dip, clamp(-(this.v - before) / Math.max(dt, 1e-3) * 0.0034, -0.03, 0.035), 5, dt);
    const rough = Math.min(1, going / 14);
    this.bump = (Math.sin(this.s * 1.9) * 0.6 + Math.sin(this.s * 4.3 + 1) * 0.4) * 0.007 * rough;
    this.pose();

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
    const lead = clamp(this.at(this.s + 7 + going * 0.7).h - r.h - this.psi, -0.55, 0.55) * 0.62 * Math.min(1, going / 5);
    if (Math.abs(p.turned) > 1e-4) this.glance = 1.4;
    this.glance -= dt;
    if (this.glance < 0 && going > 1) { const c = near(rel, lead, 1.9, dt); p.yaw += c - rel; rel = c; p.pitch = near(p.pitch, 0.045, 1.6, dt); }
    rel = clamp(rel, -2.3, 2.3);
    p.yaw = this.yaw + rel;
    p.pitch = clamp(p.pitch, -0.8, 0.75);
    const up = Math.atan(r.up) - this.dip;
    p.seat = { eye, yaw: this.yaw, pitch: -up * Math.cos(rel), roll: this.roll * Math.cos(rel) - up * Math.sin(rel) * 0.6, q: this.q };
    p.pos.copy(this.pos);
    const grip_ = (x: number) => { const f = clamp(this.steer * 4.2, -0.95, 0.95), h = V(x * 0.176, 0.055, -0.012).applyAxisAngle(V(0, 0, 1), -f); return h.applyQuaternion(TILT).add(HUB).applyQuaternion(this.q).add(this.pos); };
    p.reach = { L: grip_(1), R: this.t % 14 > 12.9 && going > 6 ? this.spot(V(0.03, 1.0, 0.09)) : grip_(-1) };
    this.lights = p.torch;
    p.beam(p.torch ? { at: this.spot(V(0, 0.95, 2.35)), to: this.spot(V(0, -0.55, 16)) } : null);

    // ---- words on the way
    def.lines.forEach((l, i) => { if (!this.said.has(i) && this.s > l.at && !hud.speaking) { this.said.add(i); hud.say(l.who, l.text, undefined, false, () => snd.line(`${l.who === 'Controlo' ? 'controlo' : l.who}|${l.text}`, { radio: true })); } });
  }
  /** How deep in the shade of the mountain, 1 to 0. */
  get deep() { return 1 - ease(-34, -3, this.p.pos.y); }
  /** What the corner of the screen says. */
  get panel() { return `JIPE  ${Math.round(Math.abs(this.v) * 3.6)} km/h\nALTITUDE ${Math.round(1845 + this.pos.y).toLocaleString('pt-PT')} m\nFARÓIS ${this.p.torch ? 'LIGADOS' : 'APAGADOS'}  F`; }
  get gearNo() { return this.gear + 1; }
  /** The nearest truck. */
  get truck() { return this.trucks.reduce((a, b) => (Math.abs(b.s - this.s) < Math.abs(a.s - this.s) ? b : a)).o; }
  /** Who the driver should mind, for tests. */
  get traffic() { return this.trucks.map((c) => ({ s: c.s, d: c.d })); }
  dispose() { for (const l of this.lamps) l.geometry.dispose(); }
}
