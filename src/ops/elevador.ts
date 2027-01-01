import * as THREE from 'three';
import type { Level } from './level';
import type { Player } from './player';
import type { Sound } from './sound';

/**
 * The lift of an office tower. Its car really goes up and down the shaft with whoever stands in it: nobody is put down somewhere else behind a black
 * picture. The back is glass, so the town sinks away. Everything is told in the axes of the tower: u along the front, v towards the avenue.
 */
export const SHAFT = { u: -7.45, half: 1.02, front: -4.40, back: -5.94, wall: -4.25, open: 0.715, tall: 2.145, top: 39.1 };
/** What has to be cut out of the building so that there is a shaft, and a way into it from every floor that is served. */
export const holes = (floors: number[]): number[][] => [
  [SHAFT.u - 1.12, SHAFT.u + 1.12, 0.02, SHAFT.top, -5.98, -4.325], [SHAFT.u - 1.12, SHAFT.u + 1.12, 5.25, SHAFT.top, -6.45, -5.98],
  ...floors.map((y) => [SHAFT.u - SHAFT.open, SHAFT.u + SHAFT.open, y + 0.004, y + SHAFT.tall, -4.34, -4.10]),
];

type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Cuts boxes out of a piece of the building. What is left of a triangle keeps its light and its pattern. */
export function carve(g: THREE.BufferGeometry, frame: { x: number; z: number; r: number }, boxes: number[][]): THREE.BufferGeometry {
  const P = g.attributes.position as Attr, I = g.index!, names = Object.keys(g.attributes), c = Math.cos(frame.r), s = Math.sin(frame.r);
  const U = (i: number) => c * (P.getX(i) - frame.x) - s * (P.getZ(i) - frame.z), W = (i: number) => s * (P.getX(i) - frame.x) + c * (P.getZ(i) - frame.z);
  const b0 = [0, 1, 2].map((a) => Math.min(...boxes.map((b) => b[a * 2]))), b1 = [0, 1, 2].map((a) => Math.max(...boxes.map((b) => b[a * 2 + 1])));
  const sizes = names.map((n) => g.attributes[n].itemSize), full = (i: number) => names.flatMap((n, k) => Array.from({ length: sizes[k] }, (_, q) => (g.attributes[n] as Attr).getComponent(i, q)));
  type Corner = { p: number[]; v: number[]; i: number };
  const keep: number[] = [], more: number[][] = [], n0 = P.count;
  let cut = false;
  const mid = (a: Corner, b: Corner, k: number): Corner => ({ p: a.p.map((v, i) => v + (b.p[i] - v) * k), v: a.v.map((v, i) => v + (b.v[i] - v) * k), i: -1 });
  for (let t = 0; t < I.count; t += 3) {
    const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], x = q.map(U);
    if (Math.max(...x) <= b0[0] || Math.min(...x) >= b1[0]) { keep.push(...q); continue; }
    const z = q.map(W), y = q.map((i) => P.getY(i));
    let polys: Corner[][] = [q.map((i, k) => ({ p: [x[k], y[k], z[k]], v: [], i }))], touched = false;
    for (const b of boxes) {
      const next: Corner[][] = [];
      for (const poly of polys) {
        if ([0, 1, 2].some((a) => Math.max(...poly.map((v) => v.p[a])) <= b[a * 2] + 1e-4 || Math.min(...poly.map((v) => v.p[a])) >= b[a * 2 + 1] - 1e-4)) { next.push(poly); continue; }
        if (!touched) { touched = true; for (const v of poly) v.v = full(v.i); }
        let rest = poly;
        for (let a = 0; a < 3 && rest.length; a++) for (const [edge, way] of [[b[a * 2], 1], [b[a * 2 + 1], -1]]) {
          const d = (v: Corner) => (v.p[a] - edge) * way, inside: Corner[] = [], out: Corner[] = [];
          rest.forEach((v, i) => { const w = rest[(i + 1) % rest.length], e = d(v), f = d(w); (e >= 0 ? inside : out).push(v); if (e >= 0 !== f >= 0) { const m = mid(v, w, e / (e - f)); inside.push(m); out.push(m); } });
          if (out.length > 2) next.push(out);
          rest = inside; if (rest.length < 3) { rest = []; break; }
        }
      }
      polys = next;
    }
    if (!touched) { keep.push(...q); continue; }
    cut = true;
    for (const poly of polys) { const at = poly.map((v) => (v.i >= 0 ? v.i : n0 + more.push(v.v) - 1)); for (let k = 1; k + 1 < at.length; k++) keep.push(at[0], at[k], at[k + 1]); }
  }
  if (!cut) return g;
  const r = new THREE.BufferGeometry(); let o = 0;
  names.forEach((n, k) => {
    const a = g.attributes[n] as Attr, z = sizes[k], d = new Float32Array((n0 + more.length) * z);
    for (let i = 0; i < n0; i++) for (let q = 0; q < z; q++) d[i * z + q] = a.getComponent(i, q);
    more.forEach((v, i) => { for (let q = 0; q < z; q++) d[(n0 + i) * z + q] = v[o + q]; });
    o += z; r.setAttribute(n, new THREE.BufferAttribute(d, z));
  });
  return r.setIndex(keep);
}

const sheet = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Brushed steel, lit from above. */
const steel = (a: string, b: string, grain = 0.07) => sheet(128, 256, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * grain})`; g.fillRect(Math.random() * w, 0, 1, h); }
});

const S_IN = -4.74;
export interface Floor { n: number; y: number }
/** How fast it goes, and how soon. */
const SPEED = 3.1, PUSH = 1.25;

export class Elevador {
  readonly group = new THREE.Group();
  private car = new THREE.Group();
  /** Which of its floors it stands at, or is on its way to. */
  at = 0;
  moving = false;
  /** 0 shut, 1 open. */
  doors = 0;
  private want = 0;
  private t = 0;
  private trip = { from: 0, to: 0, dist: 0, T: 0, top: 0, ramp: 0 };
  private empty = 0;
  private idle = 0;
  private was = false;
  private leaves: { o: THREE.Object3D; x: number; go: number; floor: number }[] = [];
  private face: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture; now: string };
  private level: Level;
  private player: Player;
  private snd: Sound;
  /** Somebody has just walked in. */
  entered: () => void = () => undefined;
  arrived: (n: number) => void = () => undefined;
  /** What the floors are called, and how high each of them is. */
  readonly floors: Floor[];

  constructor(level: Level, player: Player, snd: Sound, floors: Floor[]) {
    this.level = level; this.player = player; this.snd = snd; this.floors = floors;
    const t = level.data.torre!, { group, car } = this, S = SHAFT, mat = (map: THREE.Texture | null, c = 0xffffff, k = 1) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(c).multiplyScalar(k) });
    group.position.set(t.x, 0, t.z); group.rotation.y = t.r; group.add(car); car.position.set(S.u, 0, 0);
    const add = (to: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); to.add(o); return o; };
    const L = 0.30, wall = mat(steel('#c9c4b8', '#6f6a60'), 0xffffff, L), dim = mat(steel('#8f8a80', '#55514a'), 0xffffff, L), door = mat(steel('#b9bdbf', '#6c7072', 0.10), 0xffffff, L), dark = mat(null, 0x14161a, L), brass = mat(steel('#e0bd73', '#8a6830'), 0xffffff, L), lamp = mat(null, 0xfff4de, 1.5);
    const wood = mat(sheet(128, 256, (g, w, h) => { g.fillStyle = '#7a4a28'; g.fillRect(0, 0, w, h); for (let i = 0; i < 190; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,18,6' : '190,126,74'},${Math.random() * 0.16})`; g.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff3'); q.addColorStop(1, '#0007'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), 0xffffff, L);
    const tile = mat(sheet(256, 256, (g, w, h) => { g.fillStyle = '#3c3e41'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 30 + Math.random() * 90; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } const q = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); q.addColorStop(0, '#ffffff38'); q.addColorStop(1, '#0006'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), 0xffffff, L);
    const H = 2.42, w = S.half, D = S.front - S.back, zm = (S.front + S.back) / 2;
    add(car, w * 2, 0.10, D + 0.14, 0, -0.045, zm + 0.07, tile); add(car, w * 2, 0.08, D, 0, H + 0.04, zm, dim);
    for (const s of [-1, 1]) {
      add(car, 0.04, H, D, s * (w + 0.02), H / 2, zm, wood); add(car, 0.012, 0.9, D - 0.16, s * (w - 0.006), 0.50, zm, wall); add(car, 0.016, 0.02, D, s * (w - 0.01), 0.97, zm, brass);
      add(car, 0.035, 0.035, D - 0.3, s * (w - 0.07), 0.92, zm, brass); for (const k of [-0.5, 0.5]) add(car, 0.06, 0.02, 0.02, s * (w - 0.035), 0.92, zm + k, brass);
      add(car, w - S.open + 0.02, H, 0.05, s * (w + S.open) / 2, H / 2, S.front - 0.025, wall);
      add(car, 0.05, H, 0.05, s * (w - 0.025), H / 2, S.back + 0.03, door);
      add(car, 0.20, 0.014, D - 0.35, s * 0.52, H - 0.006, zm, lamp);
    }
    add(car, S.open * 2 + 0.04, H - S.tall, 0.05, 0, (H + S.tall) / 2, S.front - 0.025, wall);
    // the back is glass from the knee up, with a rail to hold on to
    add(car, w * 2, 0.34, 0.05, 0, 0.17, S.back + 0.03, wall); add(car, w * 2, 0.05, 0.05, 0, H - 0.025, S.back + 0.03, door); add(car, w * 2 - 0.1, 0.035, 0.035, 0, 0.95, S.back + 0.10, brass);
    const pane = add(car, w * 2 - 0.1, H - 0.38, 0.01, 0, (H + 0.30) / 2, S.back + 0.02, new THREE.MeshBasicMaterial({ color: 0x9fc4c8, transparent: true, opacity: 0.07, depthWrite: false })); pane.renderOrder = 12;
    // the plate with the buttons, right of the door, and the number above it
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.62), mat(sheet(200, 620, (g) => { const q = g.createLinearGradient(0, 0, 200, 620); q.addColorStop(0, '#e6e2d8'); q.addColorStop(1, '#8d897f'); g.fillStyle = q; g.fillRect(0, 0, 200, 620); g.font = '700 34px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= 12; i++) { const x = i ? 62 + ((i - 1) % 2) * 76 : 100, y = i ? 510 - Math.floor((i - 1) / 2) * 82 : 585; g.fillStyle = '#2a2a2c'; g.beginPath(); g.arc(x, y, 29, 0, 7); g.fill(); g.fillStyle = this.floors.some((f) => f.n === i) ? '#ffd98a' : '#8b8b8b'; g.fillText(String(i), x, y + 2); } }), 0xffffff, L * 1.25));
    plate.position.set(-(w + S.open) / 2, 1.32, S.front - 0.052); plate.rotation.y = Math.PI; car.add(plate);
    const c = document.createElement('canvas'); c.width = 192; c.height = 84; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.face = { g: c.getContext('2d')!, t: tx, now: '' };
    const num = mat(tx, 0xffffff, 1.1), inner = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.15), num); inner.position.set(0, 2.27, S.front - 0.052); inner.rotation.y = Math.PI; car.add(inner);
    // the doors: two leaves on each side, one behind the other, in the car and on every floor
    const leaf = (to: THREE.Object3D, x0: number, y: number, z: number, floor: number) => { for (const s of [-1, 1]) for (const k of [0, 1]) { const o = add(to, 0.362, S.tall + 0.01, 0.022, x0 + s * (0.179 + k * 0.358), y + S.tall / 2, z + k * 0.026 - 0.013, door); this.leaves.push({ o, x: o.position.x, go: s * (k ? 0.358 : 0.716), floor }); add(o, 0.006, S.tall, 0.024, -s * 0.179, 0, 0, dark); } };
    leaf(car, 0, 0, S.front + 0.022, -1);
    floors.forEach((f, i) => {
      leaf(group, S.u, f.y, S.wall, i);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.13), num); o.position.set(S.u, f.y + 2.42, -4.146); group.add(o);
      add(group, 0.11, 0.20, 0.014, S.u + 1.03, f.y + 1.15, -4.168, brass); add(group, 0.045, 0.045, 0.02, S.u + 1.03, f.y + 1.15, -4.16, lamp);
      add(group, S.open * 2, 0.03, 0.34, S.u, f.y - 0.012, -4.24, brass);
    });
    // what goes by outside the glass: a beam for every floor, and the rails it runs on
    for (let y = 5.2; y < S.top; y += 3.4) add(group, 2.3, 0.24, 0.12, S.u, y - 0.14, -6.12, dim);
    for (const s of [-1, 1]) add(group, 0.07, S.top, 0.07, S.u + s * 1.09, S.top / 2, -6.05, dark);
    group.traverse((o) => { o.frustumCulled = (o as THREE.Mesh).isMesh; });
    level.cabin = { u: S.u, half: w, front: S.front - 0.02, back: S.back, y: 0, moving: false };
    this.show('0');
  }
  /** Where something in the axes of the tower is. */
  private uv(p: THREE.Vector3) { const t = this.level.data.torre!, c = Math.cos(t.r), s = Math.sin(t.r), x = p.x - t.x, z = p.z - t.z; return [c * x - s * z, s * x + c * z]; }
  /** Is he in the car? */
  get inside() { const [u, v] = this.uv(this.player.pos); return Math.abs(u - SHAFT.u) < SHAFT.half + 0.1 && v < SHAFT.front + 0.02 && v > SHAFT.back - 0.3 && this.player.pos.y < SHAFT.top; }
  /** Far enough in for the doors to close behind him. */
  private get deep() { return this.uv(this.player.pos)[1] < S_IN; }
  private get sill() { const [u, v] = this.uv(this.player.pos); return Math.abs(u - SHAFT.u) < 1.0 && v > -4.95 && v < -3.75 && Math.abs(this.player.pos.y - this.y) < 1; }
  private get y() { return this.car.position.y; }
  /** The floor it stands at with its doors open, or -1. */
  get here() { return !this.moving && this.doors > 0.6 ? this.at : -1; }
  private show(t: string) {
    const f = this.face; if (f.now === t) return; f.now = t;
    const { g } = f; g.fillStyle = '#080a0a'; g.fillRect(0, 0, 192, 84); g.fillStyle = '#ffb347'; g.font = '700 66px Barlow, "Avenir Next", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 96, 46); f.t.needsUpdate = true;
  }
  /** From outside: it comes, if it is not there already. */
  call(i: number) { this.snd.tick(); if (this.at === i && !this.moving) { this.want = 1; this.idle = 0; return; } if (!this.moving) this.leave(i, false); }
  /** From inside. */
  go(i: number) { if (this.moving || i === this.at) { this.want = 1; return; } this.leave(i, true); }
  private leave(i: number, slow: boolean) {
    const from = this.y, to = this.floors[i].y, dist = Math.abs(to - from), v = Math.min(SPEED, Math.sqrt(dist * PUSH)), ramp = v / PUSH, T = ramp + dist / v;
    this.at = i; this.want = 0; this.moving = true; this.t = slow ? -1.9 : -0.6; this.trip = { from, to, dist, T, top: v, ramp }; this.empty = slow ? 1 : Math.max(1, T / 3.2);
  }
  /** How far along it is after so many seconds, and how fast. */
  private run(t: number): [number, number] {
    const { dist, T, top, ramp } = this.trip; if (t <= 0) return [0, 0]; if (t >= T) return [dist, 0];
    if (t < ramp) return [0.5 * PUSH * t * t, PUSH * t]; if (t > T - ramp) { const r = T - t; return [dist - 0.5 * PUSH * r * r, PUSH * r]; } return [top * (t - ramp / 2), top];
  }
  update(dt: number) {
    const { player: p, level, snd } = this, cab = level.cabin!;
    let within = this.inside;
    // put down inside the shaft by a saved game: then the car is there too
    if (within && !this.moving && Math.abs(p.pos.y - this.y) > 1.2) { const i = this.floors.reduce((b, f, k) => (Math.abs(f.y - p.pos.y) < Math.abs(this.floors[b].y - p.pos.y) ? k : b), 0); this.at = i; this.car.position.y = this.floors[i].y; p.pos.y = this.floors[i].y; this.want = this.doors = 1; this.was = true; }
    if (this.moving) {
      // the doors first, and nobody is caught between them
      if (this.doors > 0.02 && this.sill && !this.deep) { this.want = 1; this.t = -1.9; } else this.want = 0;
      const t0 = this.t; if (this.doors < 0.02 || this.t < -0.1) this.t += dt;
      if (this.doors > 0.02) this.t = Math.min(this.t, -0.05); else if (this.t < 0) { /* a moment before it starts */ } else {
        if (t0 < 0) { cab.moving = within; if (within) { snd.rise(this.trip.T, this.trip.to > this.trip.from); p.rock(0.05); } }
        const [d] = this.run(this.t * this.empty), y = this.trip.from + d * Math.sign(this.trip.to - this.trip.from), dy = y - this.y;
        this.car.position.y = y; if (within) { p.pos.y += dy; p.eye.y += dy; }
        const n = y < 2.6 ? 0 : Math.max(1, Math.round((y - 5.2) / 3.4) + 1); this.show((this.trip.to > this.trip.from ? '▲ ' : '▼ ') + n);
        if (d >= this.trip.dist) {
          this.car.position.y = this.trip.to; this.moving = cab.moving = false; cab.y = this.trip.to; this.want = 1; this.idle = 0; this.show(String(this.floors[this.at].n));
          if (within) { p.pos.y = this.trip.to; p.rock(0.035); level.climbed(p.pos); this.arrived(this.floors[this.at].n); }
          snd.ding(within || p.pos.distanceTo(new THREE.Vector3(level.data.torre!.x, this.y, level.data.torre!.z)) < 14);
        }
      }
    } else if (this.want && !within && !this.sill && (this.idle += dt) > 7) this.want = 0;
    cab.y = this.y;
    const k0 = this.doors, k = (this.doors = Math.min(1, Math.max(0, this.doors + Math.sign(this.want - this.doors) * Math.min(Math.abs(this.want - this.doors), dt / 1.15))));
    if (k !== k0) {
      if ((k0 === 0 || k0 === 1) && p.pos.distanceTo(this.car.getWorldPosition(new THREE.Vector3())) < 14) snd.glide(k0 === 0);
      const e = k * k * (3 - 2 * k); for (const l of this.leaves) if (l.floor < 0 || l.floor === this.at || e === 0) l.o.position.x = l.x + l.go * (l.floor < 0 || l.floor === this.at ? e : 0);
    }
    // the way in is shut for everybody unless the car stands there with its doors open
    level.gate!.off = k > 0.55 && Math.abs(p.pos.y - this.y) < 1.5;
    within = this.inside; if (within && this.deep && !this.was && !this.moving) { this.was = true; this.entered(); } if (!within && !this.sill) this.was = false;
    this.group.visible = level.inTower(p.pos.x, p.pos.z, 14);
  }
  dispose() { this.level.cabin = null; if (this.level.gate) this.level.gate.off = false; this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial; q.map?.dispose(); q.dispose(); } }); this.group.removeFromParent(); }
}
