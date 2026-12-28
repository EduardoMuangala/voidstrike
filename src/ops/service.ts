import * as THREE from 'three';
import type { Goal, Mark } from './hud';
import type { Level } from './level';
import type { Action, Mission, Stage } from './mission';
import type { Guard } from './guard';
import { shape } from './kit';
import { Trolley } from './porter';
import { smallMaterial } from './surface';

/** Somebody away from the tables who is to get something, and what comes of it. */
export interface Errand { who: string; /** What, and how many of it. */ want: [string, number][]; /** Once so many orders have been served. */ after: number; text: string; run: (m: Mission) => void }
/** A round of tables: a tray is loaded at the counter and taken from one table to the next. */
export interface Serve {
  id: string;
  kind: 'serve';
  drinks: { name: string; at: [number, number]; y?: number }[];
  /** Tables, how many drink there, and whoever speaks for them. */
  seats: { at: [number, number]; who?: string; name?: string; heads?: number; /** How high the table is, where that cannot be felt. */ top?: number }[];
  /** Orders until the shift is over. */
  n: number;
  pay: number;
  /** Seconds a table is willing to wait. */
  wait?: number;
  /** How far one may stand from the drinks. */
  reach?: number;
  /** What fits on the tray. */
  room?: number;
  /** People who stand about and take what is carried past. */
  crowd?: string[];
  /** A bar on wheels, where it stands and what is in it: for a party one takes along what will be drunk. */
  cart?: { at: [number, number, number]; has: [string, number][] };
  errands?: Errand[];
  hear?: { after: number; who: string; voice: string; text: string | string[]; clue: string }[];
  done?: (m: Mission) => void;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const DOWN = V(0, -1, 0);

/** How one asks for several of it, what it is served in, its colour, and how high it stands. */
interface Look { many: string; she?: boolean; in: 'glass' | 'cup' | 'plate'; c: string; h: number; foam?: boolean }
const LOOK: Record<string, Look> = {
  cerveja: { many: 'cervejas', she: true, in: 'glass', c: '#d07f0a', h: 0.9, foam: true }, gasosa: { many: 'gasosas', she: true, in: 'glass', c: '#d9400f', h: 0.92 }, 'café': { many: 'cafés', in: 'cup', c: '#4a2612', h: 0.8 },
  gin: { many: 'gins', in: 'glass', c: '#c3e6ea', h: 0.62 }, sumo: { many: 'sumos', in: 'glass', c: '#eda00a', h: 0.8 },
  funje: { many: 'pratos de funje', in: 'plate', c: '#eadfbe', h: 1 }, 'feijão': { many: 'pratos de feijão', in: 'plate', c: '#8a4320', h: 0.75 }, 'peixe seco': { many: 'pratos de peixe seco', in: 'plate', c: '#c0905a', h: 0.6 },
  'pão': { many: 'pães', in: 'plate', c: '#d39a4a', h: 0.9 }, fruta: { many: 'frutas', she: true, in: 'plate', c: '#efc02f', h: 1 },
};
const look = (n: string): Look => LOOK[n] ?? { many: n + 's', in: 'glass', c: '#d9b36a', h: 0.8 };
/** What several of them are called. */
export const many = (n: string) => look(n).many;
const some = (n: number, name: string) => `${n} ${n === 1 ? name : look(name).many}`;
export const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? '');

/** Glasses, cups and plates by the dozen: a handful of draws, and none at all while nobody waits at tables. */
export class Tableware {
  group = new THREE.Group();
  tray: THREE.Mesh;
  private light = { value: Array.from({ length: 6 }, () => new THREE.Vector3()) };
  private lit = 0;
  private sets: Record<'glass' | 'cup' | 'plate' | 'fill' | 'mound', THREE.InstancedMesh>;
  private m = new THREE.Matrix4();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private c = new THREE.Color();
  constructor() {
    const turned = (l: number[][], n = 18) => new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n), mat = (o: THREE.MeshStandardMaterialParameters) => smallMaterial(new THREE.MeshStandardMaterial(o), this.light), most = 90;
    const china = mat({ color: 0xe9e6df, roughness: 0.28 }), soft = mat({ color: 0xffffff, roughness: 0.3 });
    const make = (g: THREE.BufferGeometry, m: THREE.Material, tint = false) => { const q = new THREE.InstancedMesh(g, m, most); q.count = 0; q.frustumCulled = false; if (tint) q.setColorAt(0, this.c.set('#fff')); this.group.add(q); return q; };
    this.sets = {
      fill: make(new THREE.CylinderGeometry(1, 0.86, 1, 14).translate(0, 0.5, 0), soft, true),
      mound: make(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), soft, true),
      cup: make(turned([[0, 0], [0.024, 0], [0.034, 0.02], [0.039, 0.058], [0.036, 0.058], [0.031, 0.02], [0.022, 0.006], [0, 0.006]]), china),
      plate: make(turned([[0, 0], [0.05, 0], [0.086, 0.013], [0.084, 0.016], [0.05, 0.005], [0, 0.005]], 22), china),
      glass: make(turned([[0, 0.004], [0.027, 0.004], [0.028, 0], [0.036, 0.128], [0.0345, 0.128], [0.027, 0.012]]), mat({ color: 0x5f7478, roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false })),
    };
    this.sets.glass.renderOrder = 2;
    this.tray = new THREE.Mesh(turned([[0, 0], [0.183, 0], [0.198, 0.02], [0.204, 0.018], [0.19, -0.008], [0, -0.008]], 30), mat({ color: 0x5b3a22, roughness: 0.45 }));
    this.tray.frustumCulled = false;
    this.tray.visible = false;
    this.group.add(this.tray);
  }
  begin() { for (const k in this.sets) this.sets[k as 'glass'].count = 0; }
  /** One helping, more or less full. */
  put(name: string, at: THREE.Vector3, full: number, q = this.q.identity()) {
    const l = look(name), up = (d: number) => this.p.set(0, d, 0).applyQuaternion(q).add(at);
    const add = (k: keyof Tableware['sets'], p: THREE.Vector3, x: number, y: number, c?: string) => { const g = this.sets[k]; if (g.count >= 90) return; g.setMatrixAt(g.count, this.m.compose(p, q, this.s.set(x, y, x))); if (c) g.setColorAt(g.count, this.c.set(c)); g.count++; };
    add(l.in, up(0), 1, 1);
    if (full < 0.04) return;
    if (l.in === 'plate') { add('mound', up(0.006), 0.03 + 0.024 * full, 0.036 * l.h * Math.sqrt(full), l.c); return; }
    if (l.in === 'cup') { add('fill', up(0.008 + 0.036 * full), 0.031, 0.006, l.c); return; }
    const h = 0.108 * l.h * full;
    add('fill', up(0.008), 0.0315, h, l.c);
    if (l.foam && full > 0.25) add('fill', up(0.008 + h), 0.0322, 0.013, '#fff6e2');
  }
  end(level: Level, at: THREE.Vector3, dt: number) {
    if ((this.lit -= dt) <= 0) { this.lit = 0.2; level.probe(this.p.copy(at), this.light.value); }
    for (const k in this.sets) { const g = this.sets[k as 'glass']; if (!g.count) continue; g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true; }
  }
  clear() { this.begin(); this.tray.visible = false; }
}

interface Table { /** Whoever sits there. */ folk: Guard[]; at: THREE.Vector3; /** Is there a table top to put anything on? */ top: boolean; name: string; who: string; taste: number[]; want: number[] | null; t: number; most: number; rest: number; fresh: boolean; glasses: { k: number; full: number; pace: number }[] }

/**
 * Waiting at tables. Nobody walks to the counter for one glass: the slips say what every table wants, the tray holds a round for all
 * of them, and who watches the glasses knows who will call next. Running spills, and people who stand about help themselves.
 */
export class Service {
  served = 0;
  tips = 0;
  /** The shift is done, and the tray is back on the counter. */
  over = false;
  /** On the tray: how many of each. */
  tray: number[];
  held = false;
  private m: Mission;
  private s: Stage;
  private d: Serve;
  private ware: Tableware;
  private tables: Table[];
  private taps: { at: THREE.Vector3; shelf: THREE.Vector3 | null }[];
  private people: { id: string; wish: number; t: number }[];
  private errands: { e: Errand; state: 'soon' | 'open' | 'done' }[];
  private room: number;
  private heard = 0;
  private lost = 0;
  /** Tables served since the tray was last loaded. */
  private round = new Set<Table>();
  private cart: Trolley | null = null;
  /** What is left on the cart, and what fits. */
  private stock: number[];
  private brim: number[];
  private tilt = 0;
  private warned = false;
  private lean = new THREE.Vector2();
  private last = 0;
  private bob = 0;

  constructor(m: Mission, s: Stage, d: Serve, ware: Tableware, cart?: THREE.Object3D) {
    this.m = m; this.s = s; this.d = d; this.ware = ware;
    this.brim = d.drinks.map((q) => d.cart?.has.find(([n]) => n === q.name)?.[1] ?? 0);
    this.stock = [...this.brim];
    if (d.cart && cart) this.cart = new Trolley(s, cart, d.cart.at);
    this.room = d.room ?? 10;
    this.tray = d.drinks.map(() => 0);
    const y = (x: number, z: number) => s.level.ground(x, z), top = (x: number, z: number, lo: number, hi: number) => { const g = y(x, z), h = s.level.raycast(V(x, g + 1.75, z), DOWN, 1.7), t = h ? 1.75 - h.t : 0; return t > lo && t < hi ? g + t : null; };
    this.tables = d.seats.map((q, i) => {
      const t = q.top !== undefined ? y(...q.at) + q.top : top(q.at[0], q.at[1], 0.28, 1.3), heads = q.heads ?? 2, usual = Math.floor(Math.random() * d.drinks.length);
      return { folk: s.guards.filter((g) => g.role === 'civil' && !g.hidden && Math.hypot(g.pos.x - q.at[0], g.pos.z - q.at[1]) < 1.2), at: V(q.at[0], t ?? y(...q.at) + 0.9, q.at[1]), top: t !== null, name: q.name ?? `Mesa ${i + 1}`, who: q.who ?? '', taste: Array.from({ length: heads }, (_, k) => (k ? Math.floor(Math.random() * d.drinks.length) : usual)), want: null, t: 0, most: 1, rest: 0.8 + i * 1.7, fresh: true, glasses: [] };
    });
    this.taps = d.drinks.map((q) => {
      const g = q.y ?? y(...q.at) + 1.1;
      let shelf: THREE.Vector3 | null = null;
      for (const [x, z] of [[0, -0.55], [0, 0.55], [-0.55, 0], [0.55, 0], [0, 0]]) { const t = top(q.at[0] + x, q.at[1] + z, 0.7, 1.35); if (t !== null) { shelf = V(q.at[0] + x, t, q.at[1] + z); break; } }
      return { at: V(q.at[0], g, q.at[1]), shelf };
    });
    this.people = (d.crowd ?? []).map((id, i) => ({ id, wish: -1, t: 6 + i * 4 + Math.random() * 10 }));
    this.errands = (d.errands ?? []).filter((e) => !m.done.has('recado:' + e.who)).map((e) => ({ e, state: 'soon' }));
  }
  private get pushing() { return !!this.cart?.pushing; }
  /** What he can hand out where he stands. */
  private get at_hand() { return this.tray.map((k, i) => k + (this.pushing ? this.stock[i] : 0)); }
  private give(n: number[]) { n.forEach((k, i) => { const q = Math.min(k, this.tray[i]); this.tray[i] -= q; this.stock[i] -= k - q; }); }
  private get load() { return this.tray.reduce((a, b) => a + b, 0); }
  private get waiting() { return this.tables.filter((t) => t.want).length; }
  private guest(id: string) { return id ? this.s.guards.find((g) => g.id === id && g.alive && !g.hidden) : undefined; }
  private says(n: number[]) { return list(n.flatMap((k, i) => (k ? [some(k, this.d.drinks[i].name)] : []))); }
  private chips(n: number[]): [string, number][] { return n.flatMap((k, i) => (k ? [[look(this.d.drinks[i].name).c, k] as [string, number]] : [])); }
  private wants(e: Errand) { return this.d.drinks.map((q) => e.want.find(([n]) => n === q.name)?.[1] ?? 0); }
  /** What has been asked for and is not on the tray yet. */
  private get missing() {
    const n = this.tray.map((k) => -k);
    for (const t of this.tables) t.want?.forEach((k, i) => (n[i] += k));
    for (const q of this.errands) if (q.state === 'open') this.wants(q.e).forEach((k, i) => (n[i] += k));
    return n.map((k) => Math.max(0, k));
  }

  /** The slip of one table. */
  private ask(t: Table) {
    if (this.served + this.waiting >= this.d.n) return;
    t.want = this.d.drinks.map(() => 0);
    for (const h of t.taste) t.want[Math.random() < 0.72 ? h : Math.floor(Math.random() * t.want.length)]++;
    // at the start everybody calls at once, and nobody expects a waiter to fly
    t.t = t.most = ((this.d.wait ?? 100) + 5 * t.taste.length + (this.served ? 0 : 30)) * (this.m.level.id === 'dificil' ? 0.75 : 1);
    t.fresh = true;
    this.s.snd.bell();
    this.m.goals(true);
  }
  private lift() { this.held = true; Object.assign(this.s.player, { free: true, tray: true }); }
  private take(i: number, n: number) {
    if (!this.held) this.lift();
    if (this.round.size) this.round.clear();
    this.tray[i] += n;
    this.s.snd.glass();
    this.m.goals();
  }
  private serve(t: Table, has: number[], unasked = false) {
    const { m, d } = this;
    if (t.fresh) { t.glasses = []; t.fresh = false; }
    this.give(has);
    has.forEach((n, i) => { if (t.want) t.want[i] -= n; const slow = look(d.drinks[i].name).in === 'plate' ? 46 : 32; for (let k = 0; k < n; k++) t.glasses.push({ k: i, full: 1, pace: 1 / (slow + Math.random() * 16) }); });
    this.s.snd.glass();
    if (t.want?.some((n) => n > 0)) { t.t = Math.min(t.most, t.t + 25); m.note(`${t.name}: ainda falta ${this.says(t.want)}.`, 3); m.goals(); return; }
    const k = unasked ? 1.25 : t.t / t.most;
    t.want = null;
    t.fresh = true;
    t.rest = 2 + Math.random() * 5;
    this.count(Math.round(k * 4) * 100);
    this.round.add(t);
    // a tray that is well thought out is worth more than quick feet
    const r = this.round.size, all = Math.min(3, this.tables.length);
    if (r === 2 && all > 2) this.tips += 200;
    if (r === all) { this.round.clear(); this.tips += all > 2 ? 300 : 200; m.note(`${all > 2 ? 'As mesas todas' : 'Duas mesas'} numa viagem só. Mais ${all > 2 ? 500 : 200} Kz de gorjeta.`, 4); } else if (unasked) m.note('Nem precisaram de chamar. Boa gorjeta.', 3);
  }
  private count(tip: number) {
    const { m, d } = this;
    this.served++;
    this.tips += tip;
    const h = d.hear?.[this.heard];
    if (h && this.served >= h.after) { this.heard++; const text = typeof h.text === 'string' ? h.text : h.text[Number(this.s.secret.vez ?? 0) % h.text.length]; m.later(1.4, () => { m.overhear(h.who, text, h.voice); m.jot({ title: h.clue, text: `«${text}»` }); }); }
    for (const q of this.errands) if (q.state === 'soon' && this.served >= q.e.after && this.served < d.n && this.guest(q.e.who)?.calm) { q.state = 'open'; m.later(2.2, () => m.note(q.e.text, 7)); break; }
    if (this.served >= d.n) { for (const t of this.tables) t.want = null; m.note('Está tudo servido. Leva a bandeja ao balcão e recebe.', 6); }
    m.goals(true);
  }
  private spill(n: number) {
    let k = 0;
    while (k < n && this.load) { const l = this.tray.flatMap((q, i) => Array<number>(q).fill(i)); this.tray[l[Math.floor(Math.random() * l.length)]]--; k++; }
    this.tips = Math.max(0, this.tips - 100 * k);
    this.s.snd.shatter();
    this.s.noise(this.s.player.pos, 7, false);
    this.m.note(`Entornaste ${k > 1 ? `${k} de uma vez` : 'um'}. Com a bandeja cheia não se corre.`, 4);
    this.m.goals();
  }
  /** Everything falls: there is a fight, or somebody shoots. */
  drop() {
    if (this.pushing) this.cart!.leave();
    if (!this.held) return;
    if (this.load) this.s.snd.shatter();
    this.tray.fill(0);
    this.release();
  }
  private release() { const p = this.s.player; this.held = false; p.free = p.tray = false; p.reach = null; this.ware.tray.visible = false; }
  /** The end of it, however it came. */
  close() { this.cart?.leave(); this.release(); this.ware.clear(); this.s.hud.tray(null); }
  /** What it is worth: the wages for what was done, less what had to be given up, and the tips. */
  wages(full: number) { return Math.max(0, Math.round(((full * Math.min(1, this.served / this.d.n)) / 100) * 1) * 100 - Math.min(this.lost, 4) * 500) + this.tips; }

  actions(): Action[] {
    const out: Action[] = [], { d, s, cart } = this, push = this.pushing, free = this.room - this.load, miss = this.missing, reach = (d.reach ?? 1.25) + (push ? 0.9 : 0), done = this.served >= d.n, hand = this.at_hand, by = push ? 2.7 : 1.75;
    if (cart && !push) {
      const at = cart.o.position, kinds = this.stock.map((k, i) => (k ? i : -1)).filter((i) => i >= 0), n = this.stock.map((k, i) => Math.min(k, miss[i]));
      let left = free;
      for (let i = 0; i < n.length; i++) { n[i] = Math.min(n[i], left); left -= n[i]; }
      // nobody has asked for anything he lacks: then a bit of each, for whoever is thirsty next
      if (!n.some(Boolean)) for (let i = 0; left > 0 && kinds.length && i < 40; i++) { const k = kinds[i % kinds.length]; if (n[k] < this.stock[k]) { n[k]++; left--; } }
      if (n.some(Boolean) && !done) out.push({ key: 'V', label: `${miss.some((k, i) => k && this.stock[i]) ? 'Pegar nos pedidos' : 'Encher a bandeja'}: ${this.says(n)}`, at, reach: 1.7, plain: true, run: () => { n.forEach((k, i) => { if (k) { this.stock[i] -= k; this.take(i, k); } }); } });
      out.push({ key: 'X', label: 'Levar o carrinho', at, reach: 1.7, plain: true, run: () => { cart.take(); this.m.goals(); } });
    }
    // whoever stands behind the counter has it all ready: the whole order goes on the tray at once, and if nobody waits a bit of each
    const all = miss.map(() => 0);
    let room = free;
    for (let i = 0; i < all.length; i++) { all[i] = Math.min(miss[i], room); room -= all[i]; }
    const asked = all.some(Boolean);
    if (!asked) for (; room > 0; room--) { const sum = all.map((k, i) => k + this.tray[i]); all[sum.indexOf(Math.min(...sum))]++; }
    d.drinks.forEach((q, i) => {
      const at = this.taps[i].at, l = look(q.name);
      if (done) { out.push({ key: 'V', label: 'Entregar a bandeja e receber', at, reach: reach + 0.5, plain: true, run: () => { this.over = true; } }); return; }
      if (push) { if (this.stock.some((k, j) => k < this.brim[j])) out.push({ key: 'V', label: 'Encher o carrinho', at, reach, plain: true, run: () => { this.stock = [...this.brim]; s.snd.thud(at); this.m.goals(); } }); return; }
      if (free > 0) out.push({ key: 'V', label: `${asked ? 'Pegar nos pedidos' : 'Encher a bandeja'}: ${this.says(all)}`, at, reach, plain: true, run: () => all.forEach((k, j) => { if (k) this.take(j, k); }) });
      if (free > 0) out.push({ key: 'X', label: `Mais ${l.she ? 'uma' : 'um'} ${q.name}`, at, reach, plain: true, again: 0.2, run: () => this.take(i, 1) });
      else if (this.tray[i]) out.push({ key: 'X', label: `Bandeja cheia. Devolver ${some(this.tray[i], q.name)}`, at, reach, plain: true, run: () => { this.tray[i] = 0; s.snd.glass(); } });
    });
    if (push) out.push({ key: 'X', label: 'Largar o carrinho', at: s.player.pos, plain: true, run: () => { cart!.leave(); if (this.held) this.lift(); this.m.goals(); } });
    if (done) return out;
    for (const t of this.tables) {
      const at = V(t.at.x, s.level.ground(t.at.x, t.at.z), t.at.z), has = t.want?.map((n, i) => Math.min(n, hand[i]));
      if (has?.some(Boolean)) out.push({ key: 'V', label: `Servir: ${this.says(has)}`, at, reach: by, plain: true, run: () => this.serve(t, has) });
      else if (!t.want && t.glasses.length && t.glasses.every((g) => g.full < 0.4) && this.served + this.waiting < d.n) {
        const usual = d.drinks.map((_, i) => t.taste.filter((k) => k === i).length);
        if (usual.every((n, i) => n <= hand[i])) out.push({ key: 'V', label: `Outra rodada: ${this.says(usual)}`, at, reach: by, plain: true, run: () => this.serve(t, usual, true) });
      }
    }
    for (const w of this.people) {
      const g = w.wish >= 0 ? this.guest(w.id) : undefined;
      if (g?.calm && hand[w.wish]) out.push({ key: 'V', label: `Oferecer: ${some(1, d.drinks[w.wish].name)}`, at: g.pos, reach: by, plain: true, run: () => { this.give(hand.map((_, i) => Number(i === w.wish))); w.wish = -1; w.t = 45 + Math.random() * 50; s.snd.glass(); this.count(100 + Math.floor(Math.random() * 3) * 100); } });
    }
    for (const q of this.errands) {
      const g = q.state === 'open' ? this.guest(q.e.who) : undefined, n = this.wants(q.e);
      if (g?.calm && n.every((k, i) => k <= hand[i])) out.push({ key: 'V', label: `Entregar: ${this.says(n)}`, at: g.pos, reach: 2.7, plain: true, run: () => { this.give(n); q.state = 'done'; this.tips += 300; this.m.done.add('recado:' + q.e.who); s.snd.glass(); q.e.run(this.m); this.m.goals(true); } });
    }
    return out;
  }

  private t = 0;
  update(dt: number) {
    const { m, s, d } = this, p = s.player;
    this.t += dt;
    if (m.hot > 0) { this.drop(); this.draw(dt); return; }
    for (const t of this.tables) {
      // everybody drinks at his own pace, and calls when there is nothing left
      let dry = true;
      for (const g of t.glasses) { g.full = Math.max(0, g.full - dt * g.pace); if (g.full > 0.05) dry = false; }
      const g = this.guest(t.who);
      // whoever has something in front of him takes it up now and then, and drinks what he was given
      t.folk.forEach((q, i) => {
        const mine = t.glasses.find((x, j) => j % t.folk.length === i && x.full > 0.05), l = mine && look(this.d.drinks[mine.k].name), up = !!l && l.in !== 'plate' && Math.floor(this.t / 5.2 + i * 0.53 + t.at.x) % 2 === 1;
        q.stop.also = up ? 'drink' : 'talk';
        const o = q.body.kit.drink as THREE.Mesh | undefined;
        if (o && l && (q.doing?.drink ?? 0) < 0.05) o.geometry = l.in === 'cup' ? shape('chavena') : shape('copo', l.c);
      });
      if (t.want) {
        if ((t.t -= dt) > 0) continue;
        t.want = null;
        t.fresh = true;
        t.rest = 24 + Math.random() * 14;
        this.lost++;
        if (g) m.aloud(g, LATE, true, true);
        m.note(`${t.name} desistiu de esperar. Descontam-te 500 Kz.`, 4);
        m.goals(true);
      } else if (dry && (t.rest -= dt) <= 0) this.ask(t);
    }
    for (const w of this.people) if (w.wish < 0 && (w.t -= dt) <= 0 && this.served + this.waiting < d.n) w.wish = Math.floor(Math.random() * d.drinks.length);
    // ---- the tray: it leans with every turn, and who runs with it loses some
    this.cart?.update(dt);
    const n = this.load, v = Math.hypot(p.vel.x, p.vel.z), turn = Math.atan2(Math.sin(p.yaw - this.last), Math.cos(p.yaw - this.last)) / Math.max(dt, 1e-3);
    this.last = p.yaw;
    this.tilt = Math.max(0, Math.min(1.2, this.tilt + dt * (this.held && !this.pushing && n > 2 && v > 3 ? 0.35 + n * 0.05 : -0.9)));
    if (this.tilt > 0.4 && !this.warned) { this.warned = true; m.note('Calma! Com a bandeja cheia, quem corre entorna.', 3); }
    if (this.tilt >= 1) { this.tilt = 0.35; this.spill(1 + Math.floor(Math.random() * Math.min(3, n / 3))); }
    const k = Math.min(1, dt * 7);
    this.lean.x += (Math.max(-0.16, Math.min(0.16, turn * 0.045)) - this.lean.x) * k;
    this.lean.y += ((v > 0.5 ? Math.min(0.1, v * 0.022) : 0) + this.tilt * 0.12 - this.lean.y) * k;
    this.bob += v * dt * 4;
    this.draw(dt);
    const what = (l: number[]) => d.drinks.flatMap((q, i) => (l[i] ? [[look(q.name).c, l[i], l[i] === 1 ? q.name : look(q.name).many] as [string, number, string]] : []));
    s.hud.tray(this.held || this.pushing ? { list: what(this.tray), n, room: this.held ? this.room : 0, risk: this.tilt, cart: this.cart && (this.pushing || flat(this.cart.o.position, p.pos) < 2.6) ? what(this.stock) : undefined } : null);
  }
  private draw(dt: number) {
    const { ware: w, s, d } = this, p = s.player;
    w.begin();
    d.drinks.forEach((q, i) => { const at = this.taps[i].shelf; if (at) for (let k = 0; k < 3; k++) w.put(q.name, V(at.x + (k - 1) * 0.1 * (at.z === this.taps[i].at.z ? 0 : 1), at.y, at.z + (k - 1) * 0.1 * (at.z === this.taps[i].at.z ? 1 : 0)), 1); });
    for (const t of this.tables) if (t.top) t.glasses.forEach((g, i) => {
      const own = t.folk[i % (t.folk.length || 1)];
      if (own && i < t.folk.length && (own.doing?.drink ?? 0) > 0.35 && own.body.kit.drink?.visible) return;
      // each stands before whoever drinks it
      const a = own ? Math.atan2(own.pos.z - t.at.z, own.pos.x - t.at.x) + Math.floor(i / t.folk.length) * 0.7 : (i / Math.max(3, t.glasses.length)) * Math.PI * 2 + t.at.x; w.put(d.drinks[g.k].name, V(t.at.x + Math.cos(a) * 0.19, t.at.y, t.at.z + Math.sin(a) * 0.19), g.full); });
    if (this.held && this.pushing) {
      // it rides on top of the ice
      const o = this.cart!.o, c = V(0, 0.93, 0.05).applyMatrix4(o.matrixWorld);
      w.tray.visible = true; w.tray.position.copy(c); w.tray.quaternion.copy(o.quaternion);
      this.lay(c, o.quaternion);
    } else if (this.held) {
      const f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), l = V(f.z, 0, -f.x), c = p.eye.clone().addScaledVector(f, 0.47).addScaledVector(l, 0.21).add(V(0, -0.45 - Math.max(0, p.pitch) * 0.08 + Math.sin(this.bob) * 0.006, 0));
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.lean.y + Math.sin(this.bob * 0.5) * 0.01, p.yaw, this.lean.x, 'YXZ'));
      w.tray.visible = true;
      w.tray.position.copy(c);
      w.tray.quaternion.copy(q);
      this.lay(c, q);
      const n = this.load;
      // one hand under it, the other at the rim while he stands, or at his side
      const still = Math.hypot(p.vel.x, p.vel.z) < 0.6 && n > 4;
      p.reach = { L: c.clone().add(V(0, -0.012, 0)), R: still ? c.clone().addScaledVector(l, -0.2).add(V(0, -0.01, 0)) : p.eye.clone().addScaledVector(l, -0.27).addScaledVector(f, 0.12).add(V(0, -0.66, 0)), how: ['tray', still ? 'rim' : 'easy'] };
    }
    w.end(s.level, this.held ? w.tray.position : this.tables[0]?.at ?? p.eye, dt);
  }

  /** The glasses on the tray: some in the middle, the others around them. */
  private lay(c: THREE.Vector3, q: THREE.Quaternion) {
    let i = 0;
    const n = this.load, all = this.tray.flatMap((k, j) => Array<number>(k).fill(j));
    for (const j of all) { const inner = n > 6 && i < 3, a = inner ? i * 2.094 + 0.5 : ((i - (n > 6 ? 3 : 0)) / Math.max(1, n > 6 ? n - 3 : n)) * Math.PI * 2, r = n === 1 ? 0 : inner ? 0.055 : 0.132; this.ware.put(this.d.drinks[j].name, V(Math.cos(a) * r, 0.002, Math.sin(a) * r).applyQuaternion(q).add(c), 1, q); i++; }
  }

  goals(): Goal[] {
    const out: Goal[] = [{ text: this.served >= this.d.n ? 'Leva a bandeja ao balcão e recebe' : `Serve os pedidos: ${this.served} de ${this.d.n}`, done: false }];
    if (this.served >= this.d.n) return out;
    for (const t of this.tables) if (t.want) out.push({ text: `${t.name}: ${this.says(t.want)}`, done: false, extra: true });
    for (const q of this.errands) if (q.state === 'open') { const g = this.guest(q.e.who); if (g) out.push({ text: `Recado: ${this.says(this.wants(q.e))} para ${this.m.called(g)}`, done: false, extra: true }); }
    return out;
  }
  marks(): Mark[] {
    const out: Mark[] = [], { d } = this, miss = this.missing, free = this.room - this.load;
    if (this.served >= d.n) { const q = this.taps[Math.floor(this.taps.length / 2)].at; return [{ p: q.clone().setY(q.y + 0.4), text: 'Entrega a bandeja', kind: 'task', icon: 'bar' }]; }
    for (const t of this.tables) if (t.want) out.push({ p: V(t.at.x, t.at.y + 1.0, t.at.z), text: t.name, kind: 'order', list: this.chips(t.want), k: t.t / t.most });
    if (this.cart && !this.pushing && flat(this.cart.o.position, this.s.player.pos) > 1.2) out.push({ p: this.cart.o.position.clone().add(V(0, 1.4, 0)), text: 'Carrinho', kind: 'tap', list: this.chips(this.stock) });
    d.drinks.forEach((q, i) => { const at = this.taps[i].at; if (miss[i] && this.stock[i] >= miss[i]) return; if (miss[i] && free) out.push({ p: at.clone().setY(at.y + 0.42), text: q.name, kind: 'tap', list: [[look(q.name).c, miss[i]]] }); else if (!this.load) out.push({ p: at.clone().setY(at.y + 0.42), text: q.name, kind: 'tap', list: [[look(q.name).c, 0]] }); });
    if (this.held) for (const w of this.people) { const g = w.wish >= 0 ? this.guest(w.id) : undefined; if (g && flat(g.pos, this.s.player.pos) < 14) out.push({ p: g.head.add(V(0, 0.42, 0)), text: '', kind: 'order', list: [[look(d.drinks[w.wish].name).c, 1]] }); }
    for (const q of this.errands) if (q.state === 'open') { const g = this.guest(q.e.who); if (g) out.push({ p: g.pos.clone().setY(g.pos.y + 1.95), text: this.m.called(g), kind: 'told', icon: 'bar' }); }
    return out;
  }
}
/** Guests whose drink is late. */
export const LATE = 'Já me passou a sede. Esquece.';
