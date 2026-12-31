import * as THREE from 'three';
import { SHOUTS, type Shout } from './calls';
import type { Crowd, One } from './crowd';
import type { Level } from './level';
import { smallMaterial } from './surface';

/** A place where taxis and buses stop: the shelter, and which way it looks, which is towards the road. */
export interface StopDef { at: [number, number]; turn: number; n?: number; /** Nothing is built there. */ bare?: boolean; /** A taxi rank: people stand one behind the other and move up. */ rank?: boolean }
/** A street along x: where it lies, where people cross it, and where they wait for a taxi. */
export interface StreetDef {
  /** The kerbs: where traffic goes towards +x, and on the other side. */
  kerb?: [number, number];
  /** Zebras with lights, by their x. */
  cross?: number[];
  stops: StopDef[];
}
/** What the taxi and the bus are made of, for the street. */
export const DOORS: Record<string, [number, number][]> = { candongueiro: [[-0.95, -0.45]], autocarro: [[-1.35, -0.68], [-1.35, 3.32]] };
const GREEN = 15, AMBER = 2.6, RED = 12.5, ROUND = GREEN + AMBER + RED;
type Mood = 'wait' | 'board' | 'aboard' | 'alight' | 'off' | 'back' | 'cross';
interface Person { q: One; mood: Mood; t: number; slot: [number, number, number]; side: number; ride?: THREE.Object3D; door: [number, number] }
/** Fills the taxis: he comes up to whoever passes, talks to him all the way, and gives up. */
interface Tout { q: One; home: [number, number]; mood: 'idle' | 'after' | 'back'; t: number; say: number; rest: number }
interface Stop { d: StopDef; /** Who stands in the queue, the first first. */ line?: Person[]; tout?: Tout; folk: Person[]; busy: number; f: [number, number]; r: [number, number] }
interface Cross { x: number; t: number; folk: Person[]; lamps: THREE.Mesh[][] }

/** The door in the side of a taxi: out a hand's breadth, and back along the car. A bus has two that go forward. */
export class SideDoor {
  k = 0;
  want = 0;
  private car: THREE.Object3D;
  private leaf: THREE.Object3D;
  private bus: boolean;
  /** Says when it begins to move. */
  constructor(car: THREE.Object3D, leaf: THREE.Object3D, bus = false) { this.car = car; this.leaf = leaf; this.bus = bus; }
  get shut() { return this.k < 0.04; }
  update(dt: number, open: boolean, slide: (p: THREE.Vector3, opens: boolean) => void) {
    const w = open ? 1 : 0;
    if (w !== this.want) { this.want = w; slide(this.car.position.clone().setY(this.car.position.y + 1), open); }
    this.k = Math.max(0, Math.min(1, this.k + (w ? dt : -dt) * 1.9));
    const e = this.k * this.k * (3 - 2 * this.k), out = -Math.min(1, this.k * 5) * (this.bus ? 0.11 : 0.085), along = e * (this.bus ? 0.94 : -1.10), l = this.leaf, c = this.car;
    l.visible = c.visible; l.rotation.copy(c.rotation); l.scale.copy(c.scale); l.position.set(out, 0, along).applyEuler(c.rotation).add(c.position);
  }
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SHINE = [0xff2010, 0xff9a10, 0x20ff60].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(5) })), DISC = new THREE.CircleGeometry(0.098, 14);

/** Everything between two kerbs that is not a car: people who wait, get on, get off and cross, and the lights that tell them when. */
export class Street {
  readonly group = new THREE.Group();
  readonly def: StreetDef;
  private stops: Stop[] = [];
  private crosses: Cross[] = [];
  private level: Level;
  private crowd: Crowd | null = null;
  private crew: { q: One; t: number }[] = [];
  /** Somebody shouts this from there. Says whether it was heard. */
  voice: (who: string, text: string, p: THREE.Vector3) => boolean = () => false;
  /** Whom the touts go after; null while he has other things on his mind. */
  client: { pos: THREE.Vector3 } | null = null;

  constructor(def: StreetDef, level: Level, thing: (n: string) => THREE.Object3D) {
    this.def = def; this.level = level;
    const wall = (x: number, z: number, hx: number, hy: number, hz: number, a: number) => level.add({ x, y: level.ground(x, z) + hy, z, hx, hy, hz, c: Math.cos(a), s: Math.sin(a), mat: 'metal', round: false, off: false, q: 0 });
    for (const d of def.stops) {
      const [x, z] = d.at, f: [number, number] = [Math.sin(d.turn), Math.cos(d.turn)], r: [number, number] = [Math.cos(d.turn), -Math.sin(d.turn)];
      if (!d.bare) {
        const o = thing('paragem');
        o.position.set(x, level.ground(x, z), z); o.rotation.y = d.turn;
        wall(x - f[0] * 0.54, z - f[1] * 0.54, 1.66, 1.2, 0.05, d.turn); wall(x - f[0] * 0.3, z - f[1] * 0.3, 1.3, 0.25, 0.18, d.turn); wall(x + r[0] * 2.12 + f[0] * 0.55, z + r[1] * 2.12 + f[1] * 0.55, 0.05, 1.4, 0.05, d.turn);
        level.refit(V(x, 0, z), 3.4);
      }
      this.stops.push({ d, folk: [], busy: 0, f, r });
    }
    const [a, b] = def.kerb ?? [0, 0];
    (def.cross ?? []).forEach((x, i) => {
      const lamps: THREE.Mesh[][] = [];
      for (const [px, pz, turn] of [[x - 2.3, a + 0.45, -Math.PI / 2], [x + 2.3, b - 0.45, Math.PI / 2]]) {
        const o = thing('semaforo'), y = level.ground(px, pz);
        o.position.set(px, y, pz); o.rotation.y = turn;
        wall(px, pz, 0.08, 1.6, 0.08, 0); level.refit(V(px, 0, pz), 1);
        lamps.push([3.02, 2.72, 2.42].map((h, k) => { const l = new THREE.Mesh(DISC, SHINE[k]); l.position.set(px + Math.sin(turn) * 0.252, y + h, pz); l.rotation.y = turn; this.group.add(l); return l; }));
      }
      this.paint(x, a, b);
      this.crosses.push({ x, t: (i * 11) % ROUND, folk: [], lamps });
    });
  }
  /** White bars on the tar, and the line at which one stops. Worn where the wheels go. */
  private paint(x: number, a: number, b: number) {
    const P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [], { level } = this;
    const quad = (x0: number, x1: number, z0: number, z1: number) => { const n = Math.max(1, Math.round((x1 - x0) / 0.5)); for (let i = 0; i < n; i++) { const o = P.length / 3, u = x0 + ((x1 - x0) * i) / n, w = x0 + ((x1 - x0) * (i + 1)) / n; for (const [p, q] of [[u, z0], [u, z1], [w, z1], [w, z0]]) { P.push(p, level.ground(p, q) + 0.012, q); N.push(0, 1, 0); const k = 0.34 + 0.2 * Math.abs(Math.sin(p * 12.9 + q * 7.3)); C.push(k, k, k * 0.95); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    const lo = Math.min(a, b) + 0.35, hi = Math.max(a, b) - 0.35, mid = (a + b) / 2;
    for (let z = lo; z + 0.45 <= hi; z += 0.95) quad(x - 1.5, x + 1.5, z, z + 0.45);
    quad(x - 2.75, x - 2.45, mid + 0.1, Math.max(a, b) - 0.2); quad(x + 2.45, x + 2.75, Math.min(a, b) + 0.2, mid - 0.1);
    const g = new THREE.BufferGeometry(), probe = Array.from({ length: 6 }, () => V());
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    level.probe(V(x, 0.8, mid), probe);
    const m = new THREE.Mesh(g, smallMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { value: probe }));
    m.receiveShadow = true;
    this.group.add(m);
  }
  /** How many people it takes, so that the crowd keeps room for them. */
  static need(d: StreetDef | undefined, taxis: number) { return d ? d.stops.reduce((n, s) => n + (s.n ?? (s.rank ? 9 : 5)) + 1, 0) + (d.cross?.length ?? 0) * 3 + taxis : 0; }

  /** They come, wait and go. */
  fill(crowd: Crowd) {
    this.crowd = crowd;
    for (const s of this.stops) if (s.d.rank) this.queue(s, crowd);
    for (const s of this.stops) if (!s.d.rank) for (let i = 0; i < (s.d.n ?? 5); i++) {
      // in front of the bench and beside the shelter, one next to the other
      const along = [-0.9, 0.5, -2.5, 1.3, -3.4, -0.2][i % 6], out = [0.35, 0.15, 0.5, 0.75, 0.2, 1.0][i % 6], [x, z] = this.to(s, along, out), q = crowd.hire(x, z, s.d.turn + (Math.random() - 0.5) * 0.8), away = i >= 3;
      s.folk.push({ q, mood: away ? 'aboard' : 'wait', t: 0, slot: [x, z, q.yaw], side: i % 2 ? 1 : -1, door: [0, 0] });
      q.gone = away;
      q.bag = (['mala', undefined, 'mochila', 'saco', 'bacia'] as const)[(i + this.stops.indexOf(s) * 2) % 5];
      if (!q.bag) q.idle = 'phone';
    }
    for (const s of this.stops) { const [x, z] = this.to(s, 2.9, 0.9), q = crowd.hire(x, z, s.d.turn); q.idle = 'talk'; s.tout = { q, home: [x, z], mood: 'idle', t: 0, say: 0, rest: 4 }; }
    const [a, b] = this.def.kerb ?? [0, 0];
    for (const c of this.crosses) for (let i = 0; i < 3; i++) {
      const side = i % 2 ? 1 : -1, z = side > 0 ? a + 0.55 : b - 0.55, x = c.x + (i - 1) * 0.75, q = crowd.hire(x, z, side > 0 ? Math.PI : 0);
      c.folk.push({ q, mood: 'wait', t: i * 4, slot: [x, z, q.yaw], side, door: [0, 0] });
    }
  }
  /** The queue of a rank: as at every taxi rank of the town, one behind the other along the kerb. */
  private queue(s: Stop, crowd: Crowd) {
    s.line = [];
    for (let i = 0; i < (s.d.n ?? 9); i++) {
      const [x, z] = this.to(s, ...this.spot(i)), q = crowd.hire(x, z, this.facing(s, i)), away = i >= 7;
      q.bag = (['mochila', undefined, 'mala', undefined, 'saco', 'bacia'] as const)[i % 6]; if (!q.bag) q.idle = i % 4 === 1 ? 'phone' : 'wait'; q.gone = away;
      const p: Person = { q, mood: away ? 'aboard' : 'wait', t: 0, slot: [x, z, q.yaw], side: i % 2 ? 1 : -1, door: [0, 0] }; s.folk.push(p); if (!away) s.line.push(p);
    }
  }
  private spot(i: number): [number, number] { return [-2.6 - i * 0.72, 0.62 + ((i * 7) % 5 - 2) * 0.055]; }
  private facing(s: Stop, i: number) { return Math.atan2(s.r[0], s.r[1]) + ((i * 13) % 7 - 3) * 0.13; }
  /** Everybody moves up to the place that is his now, one after the other. */
  private shuffle(s: Stop) {
    s.line = s.line!.filter((p) => p.mood === 'wait' || p.mood === 'back');
    // whoever has gone comes again as somebody else, on foot along the pavement, from where nobody is looking closely
    const next = s.line.length < 7 && s.folk.find((p) => p.mood === 'aboard' && p.q.gone && p.t <= 0);
    if (next) for (const u of [-24, -19, 17, 23]) {
      const [x, z] = this.to(s, u, 0.9), me = this.client?.pos;
      if (!this.level.free(x, z) || (me && Math.hypot(me.x - x, me.z - z) < 13)) continue;
      const { q } = next; [q.x, q.z] = [x, z]; q.y = this.level.ground(x, z); q.gone = false; q.yaw = Math.atan2(-Math.sign(u) * s.r[0], -Math.sign(u) * s.r[1]); next.mood = 'back'; next.slot = [x, z, q.yaw]; q.way.length = 0; q.i = 0;
      for (const p of s.folk) if (p.mood === 'aboard') p.t = Math.max(p.t, 5 + Math.random() * 7); break;
    }
    for (const p of s.folk) if (p.mood === 'back' && !s.line.includes(p)) s.line.push(p);
    s.line.forEach((p, i) => {
      const [x, z] = this.to(s, ...this.spot(i));
      if (Math.abs(p.slot[0] - x) + Math.abs(p.slot[1] - z) < 0.05) return;
      p.slot = [x, z, this.facing(s, i)]; p.mood = 'back'; p.q.way = [V(x, 0, z)]; p.q.i = 0;
    });
  }
  private to(s: Stop, along: number, out: number): [number, number] { return [s.d.at[0] + s.r[0] * along + s.f[0] * out, s.d.at[1] + s.r[1] * along + s.f[1] * out]; }

  /** The one who takes the money, half out of the window of his taxi. */
  hand(o: THREE.Object3D) { if (!this.crowd) return; const q = this.crowd.hire(0, 0, 0); q.seat = o; q.idle = 'talk'; this.crew.push({ q, t: 2 + Math.random() * 6 }); }
  private shout(kind: Shout, p: THREE.Vector3) { const l = SHOUTS[kind], n = (this.said[kind] = ((this.said[kind] ?? Math.floor(Math.random() * l.length)) + 1) % l.length); return this.voice(kind === 'lota' || kind === 'deixa' ? 'lotador' : 'cobrador', l[n][0], p); }
  private said: Partial<Record<Shout, number>> = {};
  /** What the one at the window has to say about it. */
  call(o: THREE.Object3D, kind: Shout) { if (this.crew.some((c) => c.q.seat === o)) this.shout(kind, o.position.clone().setY(o.position.y + 1.6)); }

  /** Which stop is on this side of the road, near this place? */
  stopAt(x: number, z: number, a: number) { return this.stops.findIndex((s) => Math.abs(s.d.at[0] - x) + Math.abs(s.d.at[1] - z) < 9 && Math.sin(a - Math.PI / 2) * s.f[0] + Math.cos(a - Math.PI / 2) * s.f[1] < -0.6); }
  get places() { return this.stops.map((s) => s.d.at); }
  /** Somebody has stopped there with open doors. Says how long that takes. */
  arrive(k: number, o: THREE.Object3D, model: string) {
    const s = this.stops[k], doors = DOORS[model];
    if (!s || !doors) return 4;
    let n = 0;
    for (const p of s.folk.filter((q) => q.mood === 'aboard').slice(0, doors.length + 1)) { p.mood = 'alight'; p.ride = o; p.door = doors[n % doors.length]; p.t = 1.1 + 1.3 * n++; }
    this.call(o, 'para');
    let m = 0;
    for (const p of (s.line ?? s.folk).filter((q) => q.mood === 'wait').slice(0, s.line ? 4 : 2)) { p.mood = 'board'; p.ride = o; p.door = doors[m % doors.length]; p.t = 1.4 + n * 1.0 + 1.2 * m++; p.q.way.length = 0; }
    return Math.max(4.5, (s.line ? 6.5 : 5.5) + n * 1.0 + m * 1.6);
  }
  /** It drives on: whoever is not in stays behind. */
  leave(o: THREE.Object3D) { for (const s of this.stops) for (const p of s.folk) if (p.ride === o) { if (p.mood === 'board') this.home(p); else if (p.mood === 'alight' && p.q.gone) { p.mood = 'aboard'; } p.ride = undefined; } }
  /** Is somebody still on the step? */
  held(o: THREE.Object3D) { return this.stops.some((s) => s.folk.some((p) => p.ride === o && ((p.mood === 'board' && !p.q.gone && p.t <= 0) || (p.mood === 'alight' && !p.q.gone)))); }
  private home(p: Person) { p.mood = 'back'; p.q.way = [V(p.slot[0], 0, p.slot[1])]; p.q.i = 0; }

  /** Has traffic to stop before this zebra? Only for whoever can still do so. */
  red(k: number, v: number, room: number) { const t = this.crosses[k].t; return t >= GREEN + AMBER || (t >= GREEN && room > (v * v) / 6); }
  get zebras() { return this.crosses.map((c) => c.x); }
  /** People with their feet on the tar. */
  get onRoad() { return this.walkers; }
  private walkers: One[] = [];

  private fetch(t: Tout, s: Stop, me: THREE.Vector3 | undefined, dt: number) {
    const { q } = t, far = me ? Math.hypot(me.x - s.d.at[0], me.z - s.d.at[1]) : 99, gap = me ? Math.hypot(me.x - q.x, me.z - q.z) : 99;
    t.t += dt; t.say -= dt; t.rest -= dt;
    if (t.mood === 'idle') { if (me && far < 9 && t.rest < 0 && this.level.free(me.x, me.z)) { t.mood = 'after'; t.t = t.say = 0; } return; }
    if (t.mood === 'after') {
      if (!me || t.t > 15 || far > 13) { if (me && gap < 9) this.shout('deixa', V(q.x, q.y + 1.6, q.z)); t.mood = 'back'; q.way = [V(t.home[0], 0, t.home[1])]; q.i = 0; return; }
      // beside him rather than before him, and with his face to him
      if (gap > 1.75) { const k = 1 - 1.35 / gap, x = q.x + (me.x - q.x) * k, z = q.z + (me.z - q.z) * k; if (this.level.free(x, z)) { q.way = [V(x, 0, z)]; q.i = 0; } } else { q.way.length = 0; q.i = 0; q.turn = Math.atan2(me.x - q.x, me.z - q.z); }
      if (t.say <= 0 && gap < 6) t.say = this.shout('lota', V(q.x, q.y + 1.6, q.z)) ? 4.6 : 0.8;
    } else if (q.i >= q.way.length) { t.mood = 'idle'; t.rest = 50 + Math.random() * 30; q.turn = s.d.turn; }
  }
  private door(p: Person, out: number) { const o = p.ride!, a = o.rotation.y, x = p.door[0] - out, z = p.door[1]; return [o.position.x + Math.cos(a) * x + Math.sin(a) * z, o.position.z - Math.sin(a) * x + Math.cos(a) * z] as [number, number]; }
  update(dt: number) {
    const [a, b] = this.def.kerb ?? [0, 0];
    this.walkers.length = 0;
    const me = this.client?.pos;
    // from the windows, to whoever stands at the kerb
    for (const c of this.crew) if ((c.t -= dt) < 0 && c.q.seat) { const p = c.q.seat.position; c.t = me && c.q.seat.visible && Math.hypot(p.x - me.x, p.z - me.z) < 24 && this.shout('passa', p.clone().setY(p.y + 1.6)) ? 9 + Math.random() * 8 : 1.5; }
    for (const s of this.stops) if (s.tout) this.fetch(s.tout, s, me, dt);
    for (const s of this.stops) if (s.line) this.shuffle(s);
    for (const s of this.stops) for (const p of s.folk) {
      const { q } = p, there = q.i >= q.way.length;
      p.t -= dt;
      if (p.mood === 'alight' && p.t <= 0) {
        if (q.gone) {
          // down from the step, and off along the pavement
          const [x, z] = this.door(p, 0.25), [kx, kz] = this.door(p, 1.0); [q.x, q.z] = [x, z]; q.gone = false; q.yaw = Math.atan2(kx - x, kz - z); q.i = 0;
          const u = p.side * (7 + Math.random() * 9); q.way = [V(kx, 0, kz)];
          const [wx, wz] = this.to(s, p.side * 2.9, 1.1), [ex, ez] = this.to(s, u, 1.0); if (this.level.free(wx, wz)) q.way.push(V(wx, 0, wz)); if (this.level.free(ex, ez)) q.way.push(V(ex, 0, ez));
        } else if (q.i > 0) { p.mood = 'off'; p.t = 14 + Math.random() * 14; p.ride = undefined; }
      } else if (p.mood === 'off' && there && p.t <= 0) this.home(p);
      else if (p.mood === 'back' && there) { p.mood = 'wait'; q.turn = p.slot[2]; }
      else if (p.mood === 'board' && p.t <= 0 && p.ride) {
        if (!q.way.length || there) { const [x, z] = this.door(p, 0.7), [ix, iz] = this.door(p, -0.1); q.way = [V(x, 0, z), V(ix, 0, iz)]; q.i = 0; }
        const [ix, iz] = this.door(p, 0.12); if (Math.hypot(q.x - ix, q.z - iz) < 0.4) { q.gone = true; q.way.length = 0; q.i = 0; p.mood = 'aboard'; p.t = 6 + Math.random() * 10; p.ride = undefined; }
      }
      if (!q.gone && q.way.length && !there) this.walkers.push(q);
    }
    for (const c of this.crosses) {
      c.t = (c.t + dt) % ROUND;
      const on = c.t >= GREEN + AMBER ? 0 : c.t >= GREEN ? 1 : 2, go = c.t - GREEN - AMBER, w = Math.abs(a - b) / 1.25;
      for (const l of c.lamps) l.forEach((m, k) => { m.visible = k === on; });
      for (const p of c.folk) {
        const { q } = p;
        p.t -= dt;
        // over they go, but only with time enough to reach the other side
        if (p.mood === 'wait' && p.t <= 0 && go > 0.9 && go < RED - w - 0.6) { p.mood = 'cross'; p.side = -p.side; q.way = [V(p.slot[0], 0, p.side > 0 ? a + 0.6 : b - 0.6)]; q.i = 0; }
        else if (p.mood === 'cross') { if (q.i >= q.way.length) { p.mood = 'wait'; p.t = 9 + Math.random() * 30; q.turn = p.side > 0 ? Math.PI : 0; } else this.walkers.push(q); }
      }
    }
  }
}
