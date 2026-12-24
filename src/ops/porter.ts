import * as THREE from 'three';
import type { Goal, Mark } from './hud';
import type { Action, Mission, Stage } from './mission';

/** Things to carry from one place to another. */
export interface Haul {
  id: string;
  kind: 'haul';
  from: [number, number];
  to: [number, number];
  n: number;
  pay: number;
  what: string;
  model?: string;
  size?: number;
  /** How many fit in the arms at once; two, unless they are heavy, or weigh nothing. */
  arms?: number;
  /** One in either hand instead of one on top of the other. */
  pair?: boolean;
  /** Not to be shaken: whoever runs with it is paid less, and this is what he hears of it. */
  care?: string;
  /** Where a trolley stands that takes six, and which way it looks. */
  cart?: [number, number, number];
  done?: (m: Mission) => void;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const one = (what: string) => what.replace(/^(\S+?)s\b/, '$1');
const some = (n: number, what: string) => (n === 1 ? one(what) : `${n} ${what}`);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** What the trolley takes. */
const BED = 6;
/** Metres per second behind the trolley; with something in the arms; with something heavy. In a hurry it is half as much again. */
const ROLL = 2.75, ARMS = 2.3, HEAVY = 1.9;
/** Seconds a thing takes from the pile to the hands. */
const REACH = 0.24;

/** Something on wheels with a bar to push it by. It rolls ahead of him, and stops short of walls. */
export class Trolley {
  readonly o: THREE.Object3D;
  pushing = false;
  private s: Stage;
  private roll = 0;
  /** From where it stood into his hands, 0..1. */
  private ease = 1;
  constructor(s: Stage, o: THREE.Object3D, [x, z, yaw]: [number, number, number]) {
    this.s = s; this.o = o;
    o.position.set(x, s.level.ground(x, z), z);
    o.rotation.set(0, yaw, 0);
    o.updateMatrixWorld(true);
  }
  take() { const p = this.s.player; this.pushing = true; this.ease = 0; p.free = true; p.tray = false; p.load = ROLL; this.s.snd.rustle(); }
  leave() { if (!this.pushing) return; const p = this.s.player; this.pushing = false; p.free = false; p.load = 0; p.reach = null; }
  update(dt: number) {
    if (!this.pushing) return;
    const { s, o } = this, p = s.player, f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), l = V(f.z, 0, -f.x), from = p.pos.clone().setY(p.pos.y + 0.35), v = Math.hypot(p.vel.x, p.vel.z);
    let near = 9;
    for (const q of [-0.27, 0, 0.27]) near = Math.min(near, s.level.raycast(from.clone().addScaledVector(l, q), f, 1.75)?.t ?? 9);
    const at = p.pos.clone().addScaledVector(f, Math.max(0.42, Math.min(0.95, near - 0.6))), k = this.ease >= 1 ? 1 : 1 - Math.exp(-dt * 14);
    this.ease = Math.min(1, this.ease + dt * 2.6);
    at.y = s.level.floorAt(at.x, at.z, p.pos.y + 0.4) + (v > 0.3 ? Math.abs(Math.sin(this.roll * 9)) * 0.004 : 0);
    o.position.lerp(at, k);
    o.rotation.y += Math.atan2(Math.sin(p.yaw - o.rotation.y), Math.cos(p.yaw - o.rotation.y)) * k;
    o.updateMatrixWorld(true);
    const was = Math.floor(this.roll / 0.9);
    this.roll += v * dt;
    if (Math.floor(this.roll / 0.9) !== was) s.snd.rattle();
    const bar = V(0, 0.985, -0.575).applyMatrix4(o.matrixWorld);
    p.reach = { L: bar.clone().addScaledVector(l, 0.13), R: bar.clone().addScaledVector(l, -0.13), how: 'bar' };
  }
}

/** Where a thing comes from while it changes hands. */
interface Move { p: THREE.Vector3; q: THREE.Quaternion; t: number }

/**
 * Carrying for money. Nobody walks there and back for one box: two go in the arms, and six on the trolley where there is one. Who is
 * quick is paid better, and who takes a bend at a run with a high pile picks a box up from the ground.
 */
export class Porter {
  /** How many are where they belong. */
  n = 0;
  over = false;
  /** What he has earned by being quick. */
  bonus = 0;
  /** What has been taken off for running with what must not be shaken. */
  fine = 0;
  private m: Mission;
  private s: Stage;
  private d: Haul;
  private pile: THREE.Object3D[] = [];
  private arms: THREE.Object3D[] = [];
  private bed: THREE.Object3D[] = [];
  /** Put down on the way, or fallen off. */
  private heaps: { o: THREE.Object3D[]; at: THREE.Vector3 }[] = [];
  private cart: Trolley | null = null;
  private box: THREE.Vector3;
  private roll = 0;
  private sway = 0;
  private last = 0;
  private shaken = 0;
  /** Seconds since the first thing was picked up, those in which it should be done, and what that is worth. */
  private t = -1;
  private readonly par: number;
  private readonly prize: number;
  /** The last one still has to come to rest. */
  private ending = 0;
  private moves = new Map<THREE.Object3D, Move>();
  /** Where each thing lies that is in nobody's hands. */
  private rest = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion }>();

  constructor(m: Mission, s: Stage, d: Haul) {
    this.m = m; this.s = s; this.d = d;
    for (let i = 0; i < d.n; i++) { const o = s.thing(d.model ?? 'caixa'); o.scale.setScalar(d.size ?? 1); this.pile.push(o); }
    this.box = new THREE.Box3().setFromObject(this.pile[0]).getSize(V());
    this.pile.forEach((o, i) => this.stack(o, V(d.from[0], s.level.ground(...d.from), d.from[1]), i));
    if (d.cart) this.cart = new Trolley(s, s.thing('carrinho'), d.cart);
    const way = Math.hypot(d.from[0] - d.to[0], d.from[1] - d.to[1]) * 1.2, trips = Math.ceil(d.n / (d.cart ? BED : this.limit));
    this.par = Math.round((8 + d.n * 1.2 + (trips * way) / (d.cart ? ROLL : this.pace) + ((trips - 1) * way) / 3.4) * ({ facil: 1.6, dificil: 1 }[m.level.id] ?? 1.25));
    this.prize = Math.max(500, Math.round((d.pay * 0.25) / 500) * 500);
  }
  private get pushing() { return !!this.cart?.pushing; }
  /** Is anything in his hands? */
  get busy() { return this.pushing || this.arms.length > 0; }
  private get limit() { return this.d.arms ?? 2; }
  private get pace() { return this.limit === 1 ? HEAVY : ARMS; }

  // ---- things, and the way they take from one place to the next
  private lay(o: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion) {
    const m = this.moves.get(o);
    if (!m) { o.position.copy(p); o.quaternion.copy(q); o.updateMatrixWorld(true); return; }
    const u = Math.max(0, Math.min(1, m.t / REACH)), k = u * u * (3 - 2 * u);
    o.position.lerpVectors(m.p, p, k);
    o.position.y += Math.sin(k * Math.PI) * 0.16;
    o.quaternion.slerpQuaternions(m.q, q, k);
    o.updateMatrixWorld(true);
    if (u >= 1) this.moves.delete(o);
  }
  /** From here on it goes to its next place instead of being there. */
  private send(o: THREE.Object3D, i: number) { this.rest.delete(o); this.moves.set(o, { p: o.position.clone(), q: o.quaternion.clone(), t: -i * 0.055 }); }
  /** Two by two, one layer on the other. */
  private stack(o: THREE.Object3D, at: THREE.Vector3, i: number) {
    const b = this.box, k = i % 4, wide = b.x > b.z * 1.8;
    const p = V(at.x + (wide ? 0 : ((k % 2) - 0.5) * (b.x + 0.05)), at.y + Math.floor(i / 4) * (b.y + 0.003), at.z + (wide ? (k - 1.5) * (b.z + 0.03) : ((k >> 1) - 0.5) * (b.z + 0.05))), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(i * 7.3) * 0.07, 0));
    this.rest.set(o, { p, q });
    if (!this.moves.has(o)) this.lay(o, p, q);
  }
  /** What lies on the trolley goes where it goes. */
  private ride() {
    if (!this.cart) return;
    const c = this.cart.o, b = this.box, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, this.sway * Math.sin(this.roll * 6) * 0.05)).premultiply(c.quaternion);
    this.bed.forEach((o, i) => this.lay(o, V(0, 0.182 + (i >> 1) * (b.y + 0.003), ((i % 2) - 0.5) * (b.z + 0.03) - 0.02).applyMatrix4(c.matrixWorld), q));
  }
  private hold(pace: number) { const p = this.s.player; p.free = pace > 0; p.load = pace; if (!pace) p.reach = null; }
  private begin() { if (this.t < 0) { this.t = 0; this.m.goals(); } }
  /** Things from the ground, those on top first. */
  private from(src: THREE.Object3D[], n: number) { this.begin(); const l = src.splice(-n).reverse(); l.forEach((o, i) => this.send(o, i)); this.heaps = this.heaps.filter((h) => h.o.length); return l; }
  private pick(src: THREE.Object3D[], n: number) { this.arms = this.from(src, n); this.hold(this.pace); this.s.snd.lift(); this.m.goals(); }
  private down(list: THREE.Object3D[], at: THREE.Vector3) {
    let h = this.heaps.find((q) => flat(q.at, at) < 1.6);
    if (!h) { h = { o: [], at }; this.heaps.push(h); }
    const to = h;
    list.forEach((o, i) => { this.send(o, i); to.o.push(o); this.stack(o, to.at, to.o.length - 1); });
    this.s.snd.thud(at);
  }
  private get before() { const p = this.s.player, at = V(p.pos.x + Math.sin(p.yaw) * 0.75, 0, p.pos.z + Math.cos(p.yaw) * 0.75); return at.setY(this.s.level.floorAt(at.x, at.z, p.pos.y + 0.4)); }
  /** Whatever is in the hands goes to the ground. */
  drop() {
    if (this.pushing) { this.cart!.leave(); return; }
    if (!this.arms.length) return;
    this.down(this.arms, this.before);
    this.arms = [];
    this.hold(0);
  }
  close() { this.cart?.leave(); if (this.arms.length) { this.arms = []; this.hold(0); } for (const [o, r] of this.rest) { this.moves.delete(o); this.lay(o, r.p, r.q); } }
  private land(list: THREE.Object3D[]) {
    const { d, s } = this, at = V(d.to[0], s.level.ground(...d.to), d.to[1]);
    list.forEach((o, i) => { this.send(o, i); this.stack(o, at, this.n++); });
    s.snd.thud(at);
    if (this.n >= d.n) this.ending = 0.5; else this.m.goals();
  }

  actions(): Action[] {
    if (this.ending) return [];
    const out: Action[] = [], { d, s } = this, p = s.player, y = (q: [number, number]) => s.level.ground(...q), from = V(d.from[0], y(d.from), d.from[1]), to = V(d.to[0], y(d.to), d.to[1]);
    const lots = [{ o: this.pile, at: from }, ...this.heaps].filter((q) => q.o.length);
    if (this.pushing) {
      const room = BED - this.bed.length;
      if (room) for (const { o, at } of lots) {
        const n = Math.min(room, o.length);
        out.push({ key: 'V', label: `Carregar o carrinho: ${some(n, d.what)}`, at, reach: 2.8, hold: 0.12 + n * 0.05, plain: true, run: () => { this.bed.push(...this.from(o, n)); s.snd.thud(at); this.m.goals(); } });
      }
      if (this.bed.length) out.push({ key: 'V', label: this.bed.length > 1 ? 'Descarregar tudo' : 'Descarregar', at: to, reach: 3, hold: 0.12 + this.bed.length * 0.05, plain: true, run: () => this.land(this.bed.splice(0)) });
      out.push({ key: 'X', label: 'Largar o carrinho', at: p.pos, plain: true, run: () => this.drop() });
      return out;
    }
    if (this.arms.length) {
      out.push({ key: 'V', label: 'Pousar aqui', at: to, reach: 2.4, hold: 0.1, plain: true, run: () => { const a = this.arms; this.arms = []; this.hold(0); this.land(a); } });
      if (this.cart && this.bed.length + this.arms.length <= BED) out.push({ key: 'V', label: 'Pôr no carrinho', at: this.cart.o.position, reach: 1.9, hold: 0.1, plain: true, run: () => { this.arms.forEach((o, i) => this.send(o, i)); this.bed.push(...this.arms); this.arms = []; this.hold(0); s.snd.thud(p.pos); this.m.goals(); } });
      out.push({ key: 'X', label: 'Largar', at: p.pos, plain: true, run: () => this.drop() });
      return out;
    }
    for (const { o, at } of lots) { const n = Math.min(this.limit, o.length); out.push({ key: 'V', label: `Pegar: ${some(n, d.what)}`, at, reach: 1.9, hold: 0.12, plain: true, run: () => this.pick(o, n) }); }
    if (this.cart) out.push({ key: 'V', label: this.bed.length ? `Levar o carrinho com ${some(this.bed.length, d.what)}` : 'Levar o carrinho', at: this.cart.o.position, reach: 1.9, hold: 0.12, plain: true, run: () => { this.cart!.take(); this.m.goals(); } });
    return out;
  }

  update(dt: number) {
    const { s, d, m } = this, p = s.player;
    if (m.hot > 0 && this.busy) this.drop();
    if (this.t >= 0 && !this.ending) { const was = Math.ceil(this.par - this.t); this.t += dt; if (this.t < this.par + 1 && Math.ceil(this.par - this.t) !== was) m.goals(); }
    for (const q of this.moves.values()) q.t += dt;
    for (const [o, r] of this.rest) if (this.moves.has(o)) this.lay(o, r.p, r.q);
    const f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), l = V(f.z, 0, -f.x), v = Math.hypot(p.vel.x, p.vel.z), turn = Math.abs(Math.atan2(Math.sin(p.yaw - this.last), Math.cos(p.yaw - this.last))) / Math.max(dt, 1e-3);
    this.last = p.yaw;
    if (this.busy) this.roll += v * dt;
    if (this.pushing) {
      this.cart!.update(dt);
      // a high pile does not like a bend at a run
      this.sway = Math.max(0, Math.min(1.2, this.sway + dt * (this.bed.length > 4 && v > 3 && turn > 0.9 ? 0.9 : -0.8)));
      if (this.sway >= 1) { this.sway = 0.2; const at = this.cart!.o.position.clone().addScaledVector(l, Math.random() < 0.5 ? 0.75 : -0.75); at.y = s.level.floorAt(at.x, at.z, p.pos.y + 0.4); this.down([this.bed.pop()!], at); m.note('Caiu uma! Com a pilha alta, trava nas curvas.', 4); m.goals(); }
    } else if (this.arms.length) {
      const b = this.box, n = this.arms.length, low = Math.max(0, p.pitch) * 0.12, c = p.eye.clone().addScaledVector(f, 0.32 + b.z * 0.5), wide = b.x > b.z * 1.8, rows = wide && n > 2 ? 2 : 1, tall = Math.ceil(n / rows) * (b.y + 0.004), up = new THREE.Quaternion().setFromAxisAngle(V(0, 1), p.yaw);
      if (d.care && v > 2.6) { if ((this.shaken += dt) > 0.7) { this.shaken = -2.5; if (this.fine < 1500) this.fine += 500; m.note(d.care, 4); } } else if (this.shaken > 0) this.shaken = Math.max(0, this.shaken - dt);
      if (d.pair) {
        // one hanging from either hand
        const hand = [1, -1].map((q) => p.eye.clone().addScaledVector(l, q * 0.33).addScaledVector(f, 0.26).add(V(0, -0.78, 0)));
        this.arms.forEach((o, i) => { const h = hand[i % 2]; this.lay(o, V(h.x, h.y - b.y * 0.94, h.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.yaw + Math.PI / 2, Math.sin(this.roll * 5 + i) * 0.03, 'YXZ'))); });
        p.reach = { L: hand[0], R: hand[1], how: 'bag' };
      } else {
        // as high as one can carry it and still see where one goes
        const base = c.y - 0.33 + Math.min(0.13, Math.max(0, tall - 0.4) * 0.36) - tall - low + Math.sin(this.roll * 4) * 0.008;
        this.arms.forEach((o, i) => this.lay(o, V(c.x, base + Math.floor(i / rows) * (b.y + 0.004), c.z).addScaledVector(f, rows > 1 ? ((i % 2) - 0.5) * b.z : 0), up));
        const w = Math.min(0.3, b.x * 0.5 + 0.01), y = base + b.y * 0.32;
        p.reach = { L: V(c.x, y, c.z).addScaledVector(l, w).addScaledVector(f, -0.05), R: V(c.x, y, c.z).addScaledVector(l, -w).addScaledVector(f, -0.05), how: 'box' };
      }
    }
    this.ride();
    if (this.ending && (this.ending -= dt) <= 0) { this.ending = 0; this.over = true; if (this.t <= this.par) this.bonus = this.prize; }
  }

  goals(): Goal[] {
    const { d } = this, on = this.bed.length ? `, ${this.bed.length} no carrinho` : '', out: Goal[] = [{ text: `Leva ${d.what}: ${this.n} de ${d.n}${on}`, done: false }];
    if (this.t >= 0 && this.t < this.par) out.push({ text: `Depressa: mais ${String(this.prize).replace(/\B(?=(\d{3})+$)/g, ' ')} Kz se acabares em ${clock(Math.ceil(this.par - this.t))}`, done: false, extra: true });
    return out;
  }
  marks(): Mark[] {
    const { d, s } = this, out: Mark[] = [], at = (q: [number, number]) => V(q[0], s.level.ground(...q) + 1.3, q[1]), name = d.what[0].toUpperCase() + d.what.slice(1), left = this.pile.length + this.heaps.reduce((a, h) => a + h.o.length, 0);
    const full = this.arms.length > 0 || (this.pushing && this.bed.length > 0 && (this.bed.length === BED || !left));
    if (full || (this.pushing && this.bed.length)) out.push({ p: at(d.to), text: 'Pousar aqui', kind: 'task', icon: 'caixa' });
    if (!full) {
      if (this.pile.length) out.push({ p: at(d.from), text: name, kind: 'task', icon: 'caixa' });
      if (this.cart && !this.pushing && flat(this.cart.o.position, s.player.pos) > 1) out.push({ p: this.cart.o.position.clone().add(V(0, 1.35, 0)), text: this.bed.length ? `Carrinho: ${this.bed.length}` : 'Carrinho', kind: 'told', icon: 'carro' });
    }
    if (!this.arms.length) for (const h of this.heaps) out.push({ p: h.at.clone().add(V(0, 0.9, 0)), text: name, kind: 'task', icon: 'caixa' });
    return out;
  }
}
