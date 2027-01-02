import * as THREE from 'three';
import type { Guard } from './guard';
import type { Collider, Level } from './level';
import type { Player } from './player';
import type { Sound } from './sound';
import { DOORS, SideDoor, type Street } from './street';

/** Something that goes along a line of points, over and over: a taxi on the avenue, a boat across the bay. */
export interface Lane {
  model: string;
  path: [number, number][];
  speed: number;
  /** How many there are on this line. */
  n: number;
  /** Height above the ground, or of the water. */
  y?: number;
  /** Rides on water: it bobs, and nobody stands in its way. */
  boat?: boolean;
  lamps?: boolean;
  /** Seconds it stands at the points of these numbers. */
  halts?: Record<number, number>;
  size?: number;
}
/** A crane that takes loads from one place to another. */
export interface Hook { name: string; model: string; from: [number, number, number]; to: [number, number, number]; high: number; size?: number }
/** A pole across a road that opens for cars. */
export interface Bar { at: [number, number]; to: [number, number]; y?: number }
export interface LifeDef { lanes?: Lane[]; hooks?: Hook[]; bars?: Bar[]; /** How those arrive who come later. */ ride?: { model: string; path: [number, number][]; /** Comes over the water, at this height. */ boat?: boolean; y?: number; /** Where they get out. */ out?: [number, number] }; /** Where they come from when nobody drives them. */ out?: [number, number] }

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** A line with its corners rounded, as points a metre apart. */
class Line {
  readonly p: Float32Array;
  readonly n: number;
  constructor(path: [number, number][]) {
    const c = new THREE.CatmullRomCurve3(path.map(([x, z]) => V(x, 0, z)), false, 'catmullrom', 0.25), l = c.getLength(), n = (this.n = Math.max(2, Math.round(l)));
    this.p = new Float32Array((n + 1) * 2);
    for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); this.p[i * 2] = q.x; this.p[i * 2 + 1] = q.z; }
  }
  at(s: number, out: { x: number; z: number; a: number }) {
    const k = Math.max(0, Math.min(this.n - 0.001, s)), i = Math.floor(k), f = k - i, p = this.p, x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[i * 2 + 2], z1 = p[i * 2 + 3];
    out.x = x0 + (x1 - x0) * f; out.z = z0 + (z1 - z0) * f; out.a = Math.atan2(x1 - x0, z1 - z0);
  }
}
interface Car { /** How far a motorcycle leans. */ roll?: number; o: THREE.Object3D; l: Line; d: Lane; s: number; v: number; a: number; wait: number; rest: number; r: number; horn: number; halts: { s: number; t: number }[]; ph: number; /** Where taxis stop, and the lights, as metres along the line. */ calls: { s: number; k: number }[]; reds: { s: number; k: number }[]; open: number; half: number; door?: SideDoor; once?: () => void }

/** Traffic, boats and cranes. Each is one light thing that knows its line and the brakes. */
export class Life {
  group = new THREE.Group();
  private cars: Car[] = [];
  private hooks: { d: Hook; o: THREE.Object3D; t: number; on: boolean; rope: THREE.Mesh }[] = [];
  private bars: { d: Bar; o: THREE.Group; k: number; wall: Collider }[] = [];
  private def: LifeDef;
  private on: { level: Level; player: Player; snd: Sound; guards: () => Guard[]; thing: (n: string) => THREE.Object3D; street?: Street | null };
  private t = 0;
  private q = { x: 0, z: 0, a: 0 };

  constructor(def: LifeDef, on: Life['on']) {
    this.def = def;
    this.on = on;
    for (const d of def.lanes ?? []) { const l = new Line(d.path); for (let i = 0; i < d.n; i++) this.put(d, l, ((i + 0.35) / d.n) * l.n); }
    for (const d of def.bars ?? []) {
      const [x, z] = d.at, dx = d.to[0] - x, dz = d.to[1] - z, len = Math.hypot(dx, dz), y = on.level.ground(x, z) + (d.y ?? 1.0), o = new THREE.Group(), g = new THREE.CylinderGeometry(0.05, 0.042, len / 9, 8).rotateX(Math.PI / 2), col = new Float32Array(g.attributes.position.count * 9 * 3), P = new Float32Array(g.attributes.position.count * 9 * 3), I: number[] = [], n = g.attributes.position.count;
      for (let i = 0; i < 9; i++) for (let k = 0; k < n; k++) { const j = (i * n + k) * 3; P[j] = g.attributes.position.getX(k); P[j + 1] = g.attributes.position.getY(k); P[j + 2] = g.attributes.position.getZ(k) + (i + 0.5) * (len / 9); col.set(i % 2 ? [0.62, 0.60, 0.55] : [0.50, 0.035, 0.03], j); }
      for (let i = 0; i < 9; i++) for (let k = 0; k < g.index!.count; k++) I.push(g.index!.getX(k) + i * n);
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setIndex(I);
      o.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true })));
      o.position.set(x, y, z);
      o.rotation.order = 'YXZ';
      o.rotation.y = Math.atan2(dx, dz);
      this.group.add(o);
      this.bars.push({ d, o, k: 0, wall: on.level.add({ x: x + dx / 2, y, z: z + dz / 2, hx: 0.08, hy: 0.12, hz: len / 2, c: Math.cos(o.rotation.y), s: Math.sin(o.rotation.y), mat: 'metal', round: false, off: false, q: 0 }) });
    }
    for (const d of def.hooks ?? []) {
      const o = on.thing(d.model), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }));
      o.scale.setScalar(d.size ?? 1);
      this.group.add(rope);
      this.hooks.push({ d, o, t: Math.random() * 20, on: true, rope });
    }
  }
  private put(d: Lane, l: Line, s: number, once?: () => void) {
    const cab = d.model === 'candongueiro', bus = d.model === 'autocarro', o = this.on.thing(cab ? 'taxi' : d.model);
    o.scale.setScalar(d.size ?? 1);
    const bike = d.model === 'mota_gente', saloon = d.model === 'turismo';
    if (saloon) paint(o, this.cars.length);
    if (d.lamps) for (const x of bike ? [0] : [-0.62, 0.62]) { const b = new THREE.Mesh(BULB, GLOW); b.position.set(x, bike ? 0.90 : saloon ? 0.70 : 0.85, bike ? 0.55 : saloon ? 2.03 : d.model === 'autocarro' ? 5.05 : d.model === 'camiao' ? 3.7 : d.model === 'jipe' ? 2.36 : 2.42); o.add(b); }
    const c: Car = { o, l, d, s, v: d.speed, a: 0, wait: 0, rest: 0, calls: [], reds: [], open: 0, half: d.model === 'camiao' || d.model === 'autocarro' ? 1.55 : bike ? 0.65 : 1.25, r: d.model === 'autocarro' ? 5.1 : d.model === 'camiao' ? 3.9 : bike ? 1.1 : saloon ? 2.1 : 2.5, horn: 0, halts: Object.entries(d.halts ?? {}).map(([i, t]) => ({ s: Math.min(l.n - 1.4, this.near(l, d.path[Number(i)])), t })), ph: Math.random() * 7, once };
    const { street } = this.on;
    if (street && !d.boat && !once) {
      const q = { x: 0, z: 0, a: 0 }, [ka, kb] = street.def.kerb ?? [1e9, 1e9];
      if (DOORS[d.model]) for (const p of street.places) { const s = this.near(l, p); l.at(s, q); const k = street.stopAt(q.x, q.z, q.a); if (k >= 0) c.calls.push({ s, k }); }
      street.zebras.forEach((x, k) => { for (let i = 0; i < l.n; i++) if (l.p[i * 2 + 1] < Math.max(ka, kb) && l.p[i * 2 + 1] > Math.min(ka, kb) && (l.p[i * 2] - x) * (l.p[i * 2 + 2] - x) <= 0) { c.reds.push({ s: i - 3.1 - c.r, k }); break; } });
    }
    if (cab || bus) c.door = new SideDoor(o, this.on.thing(cab ? 'taxi_porta' : 'autocarro_porta'), bus);
    this.cars.push(c);
    return c;
  }
  private near(l: Line, p: [number, number]) { let b = 0, d = 1e9; for (let i = 0; i <= l.n; i++) { const e = Math.hypot(l.p[i * 2] - p[0], l.p[i * 2 + 1] - p[1]); if (e < d) { d = e; b = i; } } return b; }

  /** Keeps those of one kind off the road, or lets them come again from the start of their line. */
  clear(model: string, away: boolean) { for (const c of this.cars) if (c.d.model === model) { c.s = 0; c.v = 0; c.rest = away ? 1e9 : 6; c.o.visible = false; c.o.position.set(9999, -50, 9999); } }
  /** The poles stay down for him, until somebody has seen his papers. */
  stay = false;
  /** Where all that has wheels is. */
  get wheels() { return this.cars.filter((c) => !c.d.boat && c.rest <= 0).map((c) => c.o.position); }
  /** Stops a crane for good. */
  hook(name: string) { const h = this.hooks.find((q) => q.d.name === name); return h ? Object.defineProperty(h, 'k', { configurable: true, get: () => (h.t % 46) / 46 }) as typeof h & { readonly k: number } : null; }
  halt(what: string) { for (const h of this.hooks) if (h.d.name === what) h.on = false; }
  /** A car brings somebody. Says no when there is no way for it. */
  bring(_ids: string[], then: () => void) {
    const r = this.def.ride;
    if (!r) return false;
    this.put({ model: r.model, path: r.path, speed: r.boat ? 6.5 : 8, n: 1, y: r.y, boat: r.boat, halts: { [r.path.length - 1]: 1e9 } }, new Line(r.path), 0, then);
    return true;
  }
  /** Is a car about to run over this place? People wait at the kerb. */
  coming(p: THREE.Vector3) { return this.cars.some((c) => !c.d.boat && c.v > 1 && flat(c.o.position, p) < 9 && Math.cos(Math.atan2(p.x - c.o.position.x, p.z - c.o.position.z) - c.a) > 0.7); }

  /** All that carry people for money. */
  get taxis() { return this.cars.filter((c) => c.d.model === 'candongueiro').map((c) => c.o); }

  /** When the machine cannot keep up, the saloons and motorcycles leave the road as soon as nobody looks closely. */
  lean = false;
  update(dt: number) {
    const { level, player, snd, street } = this.on, q = this.q;
    street?.update(dt);
    this.t += dt;
    let loud: Car | null = null, far = 40;
    for (const c of this.cars) {
      if (this.lean && c.rest <= 0 && (c.d.model === 'turismo' || c.d.model === 'mota_gente') && c.d.n > 0 && flat(c.o.position, player.pos) > 35) { c.s = 0; c.v = 0; c.rest = 25; c.o.position.set(9999, -50, 9999); }
      c.o.visible = c.rest <= 0;
      c.door?.update(dt, c.open > 0.9 || (c.open !== 0 && !!street?.held(c.o)), (p, k) => { if (flat(p, player.pos) < 30) snd.slide(p, k); });
      if (c.rest > 0) { c.rest -= dt; continue; }
      c.horn -= dt;
      // ---- whoever is in the way: the player, other cars, people who cross
      let room = 1e9;
      if (!c.d.boat) {
        const fx = Math.sin(c.a), fz = Math.cos(c.a), look = (p: { x: number; z: number }, w: number, r: number) => { const x = p.x - c.o.position.x, z = p.z - c.o.position.z, a = x * fx + z * fz, b = Math.abs(x * fz - z * fx); if (a > 0 && b < w) room = Math.min(room, a - c.r - r); };
        look(player.pos, player.seat ? 1.9 : 1.35, player.seat ? 2.4 : 0.5);
        for (const o of this.cars) if (o !== c && !o.d.boat && Math.abs(turn(o.a - c.a)) < 1.2) look(o.o.position, 1.3, o.r);
        for (const g of this.on.guards()) if (g.alive && !g.hidden && Math.abs(g.pos.x - c.o.position.x) < 14 && Math.abs(g.pos.z - c.o.position.z) < 14) look(g.pos, 1.15, 0.4);
        if (street) for (const g of street.onRoad) if (Math.abs(g.x - c.o.position.x) < 14 && Math.abs(g.z - c.o.position.z) < 8) look(g, c.half - 0.1, 0.4);
        if (room < 1.4 && c.v < 0.3 && c.horn < 0 && flat(player.pos, c.o.position) < 9) { c.horn = 5; snd.horn(c.o.position, c.d.model === 'camiao'); }
      }
      const h = c.halts.find((e) => e.s >= c.s - 0.5 && e.s - c.s < 14);
      let want = c.d.speed;
      if (h) want = Math.min(want, Math.sqrt(Math.max(0, 2 * 2.6 * (h.s - c.s - 0.2))));
      const slow = (s: number) => { want = Math.min(want, Math.sqrt(Math.max(0, 2 * 2.4 * (s - c.s - 0.15)))); };
      if (street) {
        for (const e of c.reds) { const gap = e.s - c.s; if (gap > -0.6 && gap < 26 && street.red(e.k, c.v, gap)) slow(e.s); }
        const e = c.calls.find((g) => g.s > c.s - 0.4 && g.s - c.s < 24);
        if (e) {
          slow(e.s);
          if (c.v < 0.12 && e.s - c.s < 0.7) {
            // it waits until the last one is off the step, but not for ever
            if (!c.open) c.open = street.arrive(e.k, c.o, c.d.model);
            c.open -= dt;
            if (c.open < 0.9 && c.open + dt >= 0.9) street.call(c.o, 'fecha');
            if (c.open <= -6 || (c.open <= 0 && !street.held(c.o) && (!c.door || c.door.shut))) { street.leave(c.o); c.open = 0; c.s = e.s + 0.5; } else if (c.open === 0) c.open = -0.01;
          }
        }
      }
      if (room < 16) want = Math.min(want, Math.max(0, Math.sqrt(Math.max(0, 2 * 3.4 * (room - 1.3)))));
      // slower round corners
      c.l.at(c.s + 5, q);
      want /= 1 + Math.abs(turn(q.a - c.a)) * 1.6;
      c.v += Math.max(-7 * dt, Math.min(2.4 * dt, want - c.v));
      if (h && c.v < 0.15 && h.s - c.s < 0.9) { c.wait += dt; if (c.once && c.wait > 1.2) { c.once(); c.once = undefined; } if (c.wait > h.t) { c.wait = 0; c.s = h.s + 0.6; } }
      c.s += Math.max(0, c.v) * dt;
      if (c.s >= c.l.n - 0.5) { if (c.d.halts && c.halts.some((e) => e.t > 1e8)) c.s = c.l.n - 0.6; else { c.s = 0; c.rest = c.d.boat ? 0 : 1 + Math.random() * 9; } }
      c.l.at(c.s, q);
      const lean = Math.min(1, dt * (c.d.boat ? 1.2 : 6)), was = c.a;
      c.a += c.s < 2 ? turn(q.a - c.a) : turn(q.a - c.a) * lean;
      const o = c.o, bob = c.d.boat ? Math.sin(this.t * 0.9 + c.ph) * 0.05 : Math.sin(c.s * 1.7) * 0.006 * Math.min(1, c.v / 5);
      const y = c.d.y ?? level.ground(q.x, q.z);
      o.position.set(q.x, y + bob, q.z);
      let up = 0;
      if (c.d.y === undefined && level.big) { const a = level.ground(q.x + Math.sin(c.a) * 1.4, q.z + Math.cos(c.a) * 1.4), b = level.ground(q.x - Math.sin(c.a) * 1.4, q.z - Math.cos(c.a) * 1.4); up = -Math.atan2(a - b, 2.8); }
      o.rotation.set(c.d.boat ? Math.sin(this.t * 0.7 + c.ph) * 0.015 : up, c.a, c.d.boat ? Math.sin(this.t * 0.8 + c.ph * 2) * 0.03 : c.d.model === 'mota_gente' ? (c.roll = (c.roll ?? 0) + (Math.max(-0.42, Math.min(0.42, (-turn(c.a - was) / Math.max(dt, 1e-3)) * c.v * 0.09)) + Math.sin(this.t * 1.3 + c.ph) * 0.02 * Math.min(1, c.v / 4) + (c.v < 0.4 ? 0.09 : 0) - (c.roll ?? 0)) * Math.min(1, dt * 5)) : 0, 'YXZ');
      const d = flat(player.pos, q);
      if (d < far && c.v > 0.4) { far = d; loud = c; }
      // nobody walks through a car, and a car that rolls hurts
      if (!c.d.boat && !player.seat && d < c.r + 1.6 && Math.abs(player.pos.y - y) < 1.5) {
        const x = player.pos.x - q.x, z = player.pos.z - q.z, a = x * Math.sin(c.a) + z * Math.cos(c.a), b = x * Math.cos(c.a) - z * Math.sin(c.a), w = c.half - Math.abs(b), l = c.r + 0.25 - Math.abs(a);
        if (w > 0 && l > 0) { if (w < l) { player.pos.x += Math.cos(c.a) * Math.sign(b || 1) * w; player.pos.z -= Math.sin(c.a) * Math.sign(b || 1) * w; } else { player.pos.x += Math.sin(c.a) * Math.sign(a) * l; player.pos.z += Math.cos(c.a) * Math.sign(a) * l; if (c.v > 3.5) player.hurt(c.v * 4); } }
      }
    }
    for (const b of this.bars) {
      const m = { x: (b.d.at[0] + b.d.to[0]) / 2, z: (b.d.at[1] + b.d.to[1]) / 2 }, open = this.cars.some((c) => !c.d.boat && flat(c.o.position, m) < 15 && c.s < c.l.n - 1) || (!this.stay && !!player.seat && flat(player.pos, m) < 9);
      b.k = Math.max(0, Math.min(1, b.k + (open ? dt : -dt) * 0.8));
      b.o.rotation.x = -b.k * b.k * (3 - 2 * b.k) * 1.35;
      b.wall.off = b.k > 0.35;
    }
    snd.passing(loud ? loud.o.position : null, loud ? loud.v * (loud.d.model === 'mota_gente' ? 1.9 : 1) : 0, loud?.d.model === 'camiao');
    // ---- cranes: down, up, across, down, up, back
    for (const h of this.hooks) {
      if (h.on) h.t += dt;
      const T = 46, k = (h.t % T) / T, { from: a, to: b, high } = h.d, e = (x: number, y: number) => { const v = Math.max(0, Math.min(1, (k - x) / (y - x))); return v * v * (3 - 2 * v); };
      const across = e(0.22, 0.42) - e(0.72, 0.92), up = k < 0.5 ? e(0.08, 0.22) - e(0.42, 0.50) : e(0.58, 0.72) - e(0.92, 0.99), full = k < 0.54;
      const base = a[1] + (b[1] - a[1]) * across, x = a[0] + (b[0] - a[0]) * across, z = a[2] + (b[2] - a[2]) * across, y = base + (high - base) * up;
      h.o.visible = full;
      h.o.position.set(x, y, z);
      h.o.rotation.y = Math.sin(h.t * 0.4) * 0.12;
      h.rope.position.set(x, y + 0.6 * (h.d.size ?? 1), z);
      h.rope.scale.y = Math.max(0.2, high + 6.5 - y);
    }
  }
  /** The light that falls on what is painted, not lit. */
  shine(at: (p: THREE.Vector3) => THREE.Color) { for (const b of this.bars) ((b.o.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(at(b.o.position)); }
}
/** The colours families drive, on the one model there is: tyres and panes are dark anyway and stay so. */
const COATS = [0xffffff, 0xb8281c, 0x8fa3b8, 0x2c4a78, 0xd8c79a, 0x4a4d50];
function paint(o: THREE.Object3D, i: number) { const c = new THREE.Color(COATS[i % COATS.length]).multiplyScalar(i % COATS.length ? 1.5 : 1.25); o.traverse((m) => { const q = m as THREE.Mesh; if (!q.isMesh) return; const old = q.material as THREE.MeshStandardMaterial, n = old.clone(); n.onBeforeCompile = old.onBeforeCompile; n.customProgramCacheKey = old.customProgramCacheKey; n.color?.copy(c); q.material = n; }); }
const BULB = new THREE.CircleGeometry(0.1, 10), GLOW = new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 6.6, 4.6) });
