import * as THREE from 'three';
import type { Action, Stage } from './mission';
import { Ox } from './ox';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A few oxen that are wanted somewhere else. */
export interface HerdDef {
  model: string; n: number;
  /** Where they graze, and how they get to the road. */
  from: [number, number][];
  /** The stretch of the road they walk along, in metres, and how far from its middle. */
  road: [number, number]; side: number;
  /** How they leave it again, and where they stay. */
  to: [number, number][];
  /** Places where they have to go one behind the other. */
  narrow: [number, number][];
  /** Seconds between two moments in which one of them has had enough, for each of the levels. */
  stubborn: [number, number, number];
}
/** One of the herd, and what it makes of it. */
interface Head { x: Ox; o: THREE.Object3D; /** Metres along the way, metres to the side of it, and where to the side it likes to be. */ u: number; d: number; d0: number; v: number; yaw: number; size: number; /** Will not move for anybody. */ stuck: boolean; fear: number; /** Seconds for which the stick still makes it hurry. */ keen: number; /** Heard something, and looks up. */ alert: number; t: number }

/**
 * Cattle on their way. They follow the way they know as long as somebody walks behind them, not too close and not too fast;
 * run at them and they scatter, leave them alone and they eat.
 */
export class Herd {
  list: Head[] = [];
  /** Is there a stick in his hand? */
  stick = false;
  /** He uses it. */
  onTap?: () => void;
  /** As far as they may go for now. */
  stop = 1e9;
  /** Is somebody there who has any business with them? */
  mine = false;
  onStuck?: () => void;
  private P: THREE.Vector3[] = [];
  private L: number[] = [];
  private d: HerdDef;
  private s: Stage;
  private pest: number;
  private next: number;
  private moo = 6;
  private walked = 0;

  constructor(d: HerdDef, s: Stage, road: (m: number) => { x: number; z: number; h: number }, level: number) {
    this.d = d;
    this.s = s;
    this.pest = d.stubborn[level] ?? d.stubborn[1];
    this.next = this.pest * 0.6;
    const pts: [number, number][] = [...d.from];
    for (let m = d.road[0]; m <= d.road[1]; m += 5) { const r = road(m); pts.push([r.x + Math.cos(r.h) * d.side, r.z - Math.sin(r.h) * d.side]); }
    pts.push(...d.to);
    // a curve through all of it, one point for every metre
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), n = Math.ceil(c.getLength());
    c.arcLengthDivisions = n * 3;
    this.P = c.getSpacedPoints(n);
    this.P.forEach((p, i) => this.L.push(i ? this.L[i - 1] + p.distanceTo(this.P[i - 1]) : 0));
    for (let i = 0; i < d.n; i++) {
      const size = [1, 0.93, 1.04, 0.9][i % 4], o = s.thing(d.model, true), x: Head = { x: new Ox(o, s.level, i, size), o, u: [5.4, 0.2, 2.9, 7.6][i % 4], d: 0, d0: [1.1, -0.9, 1.5, -1.3][i % 4], v: 0, yaw: 0, size, stuck: false, fear: 0, keen: 0, alert: 0, t: i * 2.3 };
      x.d = x.d0 * 1.6;
      this.list.push(x);
      x.yaw = [0.6, 2.4, -1.2, 3.9][i % 4];
      this.put(x, 0);
    }
  }
  /** A point on their way, and the direction it goes there. */
  at(u: number) {
    const i = clamp(Math.floor(u), 0, this.P.length - 2), k = clamp(u - i, 0, 1), a = this.P[i], b = this.P[i + 1], A = this.P[Math.max(0, i - 2)], B = this.P[Math.min(this.P.length - 1, i + 3)];
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: Math.atan2(B.x - A.x, B.z - A.z) };
  }
  get long() { return this.P.length - 1; }
  /** Metres along the way at which it comes closest to a point. */
  along(p: { x: number; z: number }, from = 0, to = this.P.length) { let best = 0, l = 1e9; for (let i = Math.max(0, Math.floor(from)); i < Math.min(this.P.length, to); i++) { const d = flat(this.P[i], p); if (d < l) { l = d; best = i; } } return { u: best, off: l }; }
  private where(x: Head) { const q = this.at(x.u); return { x: q.x + Math.cos(q.h) * x.d, z: q.z - Math.sin(q.h) * x.d }; }
  private put(x: Head, dt: number) { const q = this.where(x); if (!dt) return x.x.place(q.x, q.z, x.yaw); x.o.position.set(q.x, x.o.position.y, q.z); x.x.yaw = x.yaw; x.x.update(dt, flat(q, this.s.player.pos) > 70); }
  /** Puts them all somewhere on their way, for a game that is taken up again. */
  move(u: number) { this.list.forEach((x, i) => { x.u = clamp(u - i * 2.4, 0, this.long - i * 1.6); x.d = x.d0; x.yaw = this.at(x.u).h; this.put(x, 0); }); }
  get lead() { return Math.max(...this.list.map((x) => x.u)); }
  get tail() { return this.list.reduce((a, b) => (b.u < a.u ? b : a)); }
  get stuck() { return this.list.find((x) => x.stuck); }
  /** Have all of them got there? */
  get home() { return this.list.every((x) => x.u > this.long - 9); }
  /** The one nearest to a point, and how far that is. */
  near(p: { x: number; z: number }) { let l = 1e9, x: Head | null = null; for (const q of this.list) { const d = flat(q.o.position, p); if (d < l) { l = d; x = q; } } return { x, l }; }
  scare(p: THREE.Vector3, r: number) { for (const x of this.list) if (flat(x.o.position, p) < r) { x.fear = 2.5 + Math.random(); x.stuck = false; x.x.start(); } this.s.snd.moo(this.tail.o.position); }

  actions(): Action[] {
    const p = this.s.player, out: Action[] = [];
    if (p.seat || !this.mine) return out;
    const far = this.stick ? 3.4 : 2.6, tap = (x: Head) => { this.onTap?.(); x.stuck = false; x.keen = 7; x.v = Math.max(x.v, 0.5); x.x.start(); this.s.snd.rustle(); if (Math.random() < 0.6) this.s.snd.moo(x.o.position); };
    for (const x of this.list) if (x.stuck && flat(x.o.position, p.pos) < far) out.push({ key: 'V', label: this.stick ? 'Tocar o boi teimoso com o cajado' : 'Dar uma palmada no boi', at: x.o.position, reach: far, plain: true, run: () => { tap(x); this.next = this.pest * (0.7 + Math.random() * 0.6); } });
    // the stick also makes the last of them hurry, for a while
    if (this.stick && !out.length && !this.home) { const x = this.tail; if (x.keen <= 0 && x.fear <= 0 && flat(x.o.position, p.pos) < far) out.push({ key: 'V', label: 'Apressar os bois com o cajado', at: x.o.position, reach: far, plain: true, run: () => { tap(x); for (const y of this.list) y.keen = 7; } }); }
    return out;
  }

  update(dt: number) {
    const p = this.s.player, seat = p.seat, me = this.along(p.pos, this.tail.u - 30, this.lead + 30), run = p.speed > 3.4 && !seat;
    if ((this.moo -= dt) < 0) { this.moo = 9 + Math.random() * 16; const x = this.list[Math.floor(Math.random() * this.list.length)]; if (flat(x.o.position, p.pos) < 40) this.s.snd.moo(x.o.position); }
    const low = this.tail.u;
    let moving = false;
    for (const x of this.list) {
      const l = flat(x.o.position, p.pos), behind = x.u - me.u;
      x.keen -= dt; x.alert -= dt;
      // ---- how much he feels like walking
      let want = 0;
      if (x.fear > 0) { x.fear -= dt; want = 3.4; x.d0 += Math.sign(x.d0 || 1) * dt * 0.5; }
      else if (this.mine && !x.stuck && behind > -0.8 && me.off < 9 && l < 13) want = (0.75 + 0.95 * clamp((10 - l) / 7, 0, 1)) * (x.keen > 0 ? 1.3 : 1);
      if (run && l < 4.2 && behind > -1.5 && x.fear <= 0 && this.mine) { x.fear = 1.8; x.x.start(); this.s.snd.moo(x.o.position); }
      // nobody leaves the others behind, nobody walks into the one in front
      if (x.fear <= 0) {
        if (x.u - low > 9) want *= 0.25;
        for (const y of this.list) if (y !== x && y.u > x.u && y.u - x.u < 2.5 * x.size && Math.abs(y.d - x.d) < 1.0) want = Math.min(want, Math.max(0, y.v * 0.92));
      }
      if (x.u > Math.min(this.stop, this.long - this.list.indexOf(x) * 1.5) - 0.4) want = 0;
      x.v += (want - x.v) * Math.min(1, dt * (want > x.v ? 1.6 : 3));
      if (x.v < 0.04) x.v = 0;
      x.u = clamp(x.u + x.v * dt, 0, this.long);
      moving ||= x.v > 0.3;
      // ---- to the side: where he likes it, unless it is narrow or somebody pushes him over
      const q = x.o.position, tight = this.d.narrow.some((n) => flat({ x: n[0], z: n[1] }, q) < 8);
      x.d0 = clamp(x.d0, -2.6, 2.6);
      let d = tight ? clamp(x.d0, -0.7, 0.7) : x.d0;
      if (l < 1.5 && !seat) { const h = this.at(x.u).h, side = (p.pos.x - q.x) * Math.cos(h) - (p.pos.z - q.z) * Math.sin(h); d = x.d - Math.sign(side || 1) * 1.2; }
      if (x.v > 0.1 || l < 1.5) x.d += clamp(d - x.d, -1, 1) * Math.min(1, dt * 0.9);
      // ---- turning, stepping, eating
      const was = x.yaw, h = x.v > 0.12 ? this.at(x.u + 0.6).h + clamp((d - x.d) * 0.25, -0.4, 0.4) : was, a = Math.atan2(Math.sin(h - was), Math.cos(h - was));
      x.yaw = was + clamp(a, -1.6 * dt, 1.6 * dt);
      x.t += dt;
      // whoever comes near is looked at, and then there is grass again
      const eats = Math.sin(x.t * 0.23 + x.size * 30) > -0.35, sees = l < 7 && Math.sin(x.t * 0.19 + x.size * 50) > 0.1;
      x.x.mood = x.v > 0.06 ? 'walk' : x.stuck ? 'balk' : sees || x.fear > 0 ? 'watch' : eats ? 'graze' : 'chew';
      x.x.eye = x.v < 0.06 && (sees || x.stuck) ? p.pos : null;
      this.put(x, Math.max(dt, 1e-4));
      // nobody walks through an ox
      if (!seat && Math.abs(p.pos.y - q.y) < 1.4) {
        const fx = Math.sin(x.yaw), fz = Math.cos(x.yaw), rx = p.pos.x - q.x, rz = p.pos.z - q.z, along = clamp(rx * fx + rz * fz, -0.75, 0.95), ox = rx - fx * along, oz = rz - fz * along, n = Math.hypot(ox, oz), R = 0.68;
        if (n < R && n > 1e-3) { p.pos.x += (ox / n) * (R - n); p.pos.z += (oz / n) * (R - n); }
      }
    }
    // ---- every now and then the last of them has had enough
    if (moving && this.mine && !this.stuck) { this.walked += dt; if ((this.next -= dt) < 0 && this.lead < this.long - 14) { const x = this.tail; x.stuck = true; x.x.start(); this.next = 1e9; this.s.snd.moo(x.o.position); this.onStuck?.(); } }
  }
}

/** Cattle that belong to nobody's errand: they stand about in a field, graze, look up, and walk a few steps to better grass. */
export class Pasture {
  private list: { x: Ox; home: THREE.Vector3; to: THREE.Vector3; t: number; v: number }[] = [];
  private s: Stage;
  constructor(s: Stage, at: { p: number[]; r: number; s?: number }[], model = 'boi') {
    this.s = s;
    at.forEach((q, i) => { const x = new Ox(s.thing(model, true), s.level, i + 4, q.s ?? 1); x.place(q.p[0], q.p[2], q.r); this.list.push({ x, home: V(q.p[0], 0, q.p[2]), to: V(q.p[0], 0, q.p[2]), t: 3 + i * 2.7, v: 0 }); });
  }
  update(dt: number) {
    const p = this.s.player;
    for (const q of this.list) {
      const o = q.x.o.position, l = flat(o, p.pos);
      // nobody sees them from down in the valley
      if (l > 130) continue;
      if ((q.t -= dt) < 0) {
        const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.5, n = V(q.home.x + Math.cos(a) * r, 0, q.home.z + Math.sin(a) * r);
        q.t = 7 + Math.random() * 14;
        if (this.list.every((y) => y === q || flat(y.x.o.position, n) > 2.3 && flat(y.to, n) > 2.3)) q.to.copy(n);
      }
      const d = flat(q.to, o), h = Math.atan2(q.to.x - o.x, q.to.z - o.z), a = Math.atan2(Math.sin(h - q.x.yaw), Math.cos(h - q.x.yaw)), goes = d > 0.25 && l > 1.6;
      if (goes) q.x.yaw += clamp(a, -0.7 * dt, 0.7 * dt);
      q.v += ((goes && Math.abs(a) < 0.5 ? 0.6 : 0) - q.v) * Math.min(1, dt * 2.5);
      if (q.v > 0.02) { o.x += Math.sin(q.x.yaw) * q.v * dt; o.z += Math.cos(q.x.yaw) * q.v * dt; }
      const sees = l < 8 && Math.sin(q.t) > -0.3;
      q.x.mood = q.v > 0.1 ? 'walk' : sees ? 'watch' : q.t % 9 > 2.2 ? 'graze' : 'chew';
      q.x.eye = sees ? p.pos : null;
      q.x.update(Math.max(dt, 1e-4), l > 70);
      if (!p.seat && Math.abs(p.pos.y - o.y) < 1.4) { const fx = Math.sin(q.x.yaw), fz = Math.cos(q.x.yaw), rx = p.pos.x - o.x, rz = p.pos.z - o.z, k = clamp(rx * fx + rz * fz, -0.75, 0.95), ox = rx - fx * k, oz = rz - fz * k, n = Math.hypot(ox, oz); if (n < 0.68 && n > 1e-3) { p.pos.x += (ox / n) * (0.68 - n); p.pos.z += (oz / n) * (0.68 - n); } }
    }
  }
}
