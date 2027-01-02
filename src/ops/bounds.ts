import * as THREE from 'three';
import type { Level } from './level';
import { smallMaterial } from './surface';

/**
 * How far a mission reaches. A place goes on to the horizon, but there is nothing to do there, so each one is closed off along a line: where
 * walls, water or a precipice do that already, nothing is added; everywhere else stands what would stand there anyway, a wire fence of the
 * cattle farmers, thorns, sheets of zinc. Everybody else in the game walks where he likes; this only holds the player, and his jeep.
 */
export type Area = { box: [number, number, number, number] } | { way: [number, number][]; r: number };
export type Edge = 'arame' | 'mato' | 'chapa' | 'cordas' | 'grades' | 'nada';
export interface Bounds {
  areas: Area[];
  /** What stands along the line at a place. */
  edge(x: number, z: number): Edge;
  /** Said to whoever leans against it. */
  say: string[];
  /** The road of the map belongs to it, so many metres to each side; and the paths that the mission knows. */
  road?: number; trails?: number;
}
const box = (x0: number, x1: number, z0: number, z1: number): Area => ({ box: [x0, x1, z0, z1] });
const way = (r: number, ...l: [number, number][]): Area => ({ way: l, r });
export const BOUNDS: Record<string, Bounds> = {
  ilha: {
    areas: [box(-47, 47, -48.6, -25.6), box(-39.6, 46.5, -30, 43.5), box(-49, 47, 20.5, 43.5), box(12.6, 19, 32, 62.5)],
    // nobody closes a road on which cars go by; the pavement beside it, yes
    edge: (_x, z) => (z > 36 || (z > -43.6 && z < -34.8) ? 'nada' : z > 21 ? 'cordas' : z < -30 ? 'grades' : 'chapa'),
    say: ['Por aí já não há festa nenhuma. O que tu queres está no clube.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  baia: {
    areas: [way(28.2, ...Array.from({ length: 23 }, (_, i): [number, number] => { const a = ((-52.6 + i * 4.782) * Math.PI) / 180; return [157.8 * Math.sin(a), 130 - 157.8 * Math.cos(a)]; })), box(-1.7, 1.7, -4, 13)],
    edge: () => 'nada',
    say: ['O ensaio acaba aqui, e a Marginal também. O que procuras ficou para trás.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  maianga: {
    areas: [box(-42.2, 42.2, -34, 17.3)],
    edge: (_x, z) => (z > -17 || (z > -31.2 && z < -22.8) ? 'nada' : 'grades'),
    say: ['Para esse lado já não é a Maianga. O que tu procuras está neste largo.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  mussulo: {
    areas: [box(-38, 40, -220, -186), box(-71, 71, -51, 44), box(-90, 126, -200, -28)],
    edge: () => 'nada',
    say: ['Por aí não há barco nenhum para o Mussulo.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  rangel: {
    areas: [box(-35.3, 35.4, -33.2, 29.6)],
    edge: (_x, z) => (z > -20.4 || (z > -30.6 && z < -23.2) ? 'nada' : 'grades'),
    say: ['Por aí sai-se do Rangel, e a luz que falta é aqui.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  saopaulo: {
    areas: [box(-36.3, 36.2, -33.2, 32), box(14, 36, 31, 39)],
    edge: (x, z) => (z > 31.6 ? (z > 33.2 && z < 38.8 ? 'nada' : 'grades') : z > -21 || (z > -30.2 && z < -21.4) || Math.abs(x) < 35 ? 'nada' : 'grades'),
    say: ['O Nando não saiu daqui. Procura dentro do mercado.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  porto: {
    areas: [box(-62.6, 63.4, -53.4, 41.5), box(-18.2, 11, -61.5, -50), box(-32.5, 36, 38, 56.5), box(-63.4, -56.5, -44, 47)],
    edge: (_x, z) => (z > 36 || (z > -50 && z < -40.5) ? 'nada' : z < -36 ? 'grades' : 'chapa'),
    say: ['Para esse lado não se passa. O porto acaba aí.', 'Daí para a frente não há nada para ti. Volta para trás.'],
  },
  maiombe: {
    areas: [box(14, 50, -77, -46), way(7, [8.5, -75], [8.5, -44]), way(7.5, [8.5, -54], [-10, -53], [-30, -37], [-35, -30]), way(6, [-35, -34], [-35, -1]), way(7.5, [-35, -34], [-53, -50], [-53, -75]), box(-62.5, -43.5, -66, -47.5), box(-49, 34, -1, 54.5), box(-24, 16, -72.5, -52), way(6.5, [-12, -57], [-28, -58], [-42, -66], [-55, -71]), box(-19, -5, -6, 2), box(10, 53, 45, 68), box(28, 51, 14, 46), box(14, 36, -12.5, 3), box(23, 46, -47, -9), way(6, [45, 10], [28, 14])],
    trails: 5, edge: (_x, z) => (z > -27 && z < -2 ? 'nada' : 'mato'),
    say: ['Para aí é mato cerrado. Nem os da equipa lá entram.', 'Sem trilho, na mata, ninguém volta. Procura outro caminho.'],
  },
  leba: {
    areas: [box(270, 312.4, -10, 54), box(86, 128, -128, -101), box(191, 227, -142.5, -111), box(-41, 50.6, -44.4, 51), box(26, 44, -54, -43), way(9, [10, -51], [-64, -51])],
    road: 7.8, trails: 4.6, edge: (x, z) => (x > 305 && z > 23.5 && z < 36 ? 'nada' : 'arame'),
    say: ['A encosta é a pique e a cerca não é de enfeitar. Sobe pela estrada, ou por um trilho.', 'Para aí só há precipício. Volta à estrada.'],
  },
};

/** Metres from a line made of several pieces. */
function along(l: [number, number][], x: number, z: number) {
  let d = 1e9;
  for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], bx = l[i][0] - ax, bz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); }
  return d;
}

export class Limits {
  readonly group = new THREE.Group();
  /** Leaves and thorns to be planted along the line: kind, x, z, turn, size, a random number. */
  readonly hedge: [string, number, number, number, number, number][] = [];
  readonly say: string[];
  private areas: Area[];
  private b: Bounds;
  private chunks: { m: THREE.Mesh; x: number; z: number; r: number }[] = [];
  /** How long somebody has been leaning against the line. */
  private leans = 0;
  constructor(b: Bounds, road: [number, number][], trails: [number, number][][]) {
    this.b = b;
    this.say = b.say;
    this.areas = [...b.areas, ...(b.road && road.length ? pieces(road).map((l): Area => ({ way: l, r: b.road! })) : []), ...(b.trails ? trails.flatMap((t) => pieces(t).map((l): Area => ({ way: l, r: b.trails! }))) : [])];
    // boxes around the lines, so that most of them need not be looked at
    this.near = this.areas.map((a) => { if ('box' in a) return [a.box[0], a.box[1], a.box[2], a.box[3]]; const xs = a.way.map((p) => p[0]), zs = a.way.map((p) => p[1]); return [Math.min(...xs) - a.r, Math.max(...xs) + a.r, Math.min(...zs) - a.r, Math.max(...zs) + a.r]; });
  }
  private near: number[][];
  /** Metres to the line: less than nothing inside. */
  far(x: number, z: number) {
    let d = 1e9;
    for (let i = 0; i < this.areas.length; i++) {
      const a = this.areas[i], n = this.near[i], out = Math.max(n[0] - x, x - n[1], n[2] - z, z - n[3]);
      if (out >= d) continue;
      if ('box' in a) { const [x0, x1, z0, z1] = a.box, dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1); d = Math.min(d, dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)); } else d = Math.min(d, along(a.way, x, z) - a.r);
    }
    return d;
  }
  /** Keeps somebody of this girth on the right side. Says whether that was necessary. */
  hold(p: THREE.Vector3, r: number) {
    let hit = false;
    for (let i = 0; i < 3; i++) {
      const d = this.far(p.x, p.z) + r;
      if (d <= 0) return hit;
      const e = 0.25, gx = this.far(p.x + e, p.z) - this.far(p.x - e, p.z), gz = this.far(p.x, p.z + e) - this.far(p.x, p.z - e), l = Math.hypot(gx, gz);
      if (l < 1e-5) return hit;
      p.x -= (gx / l) * Math.min(d, 1.5); p.z -= (gz / l) * Math.min(d, 1.5);
      hit = true;
    }
    return hit;
  }
  /** Whoever goes on leaning against it is told that there is nothing there. Returns what to say. */
  lean(hit: boolean, dt: number): string | null {
    const was = this.leans;
    this.leans = hit ? this.leans + dt : Math.max(-14, this.leans - dt);
    if (was < 0.9 && this.leans >= 0.9) { this.leans = -14; this.said++; return this.say[this.said % this.say.length]; }
    return null;
  }
  private said = -1;

  // ---- what stands there
  /** Builds it, where nothing else is in the way. */
  build(level: Level, green: string[]) {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const l of this.trace()) {
      // walked along in even steps
      const at = steps(l, 2.0);
      let run: [number, number][] = [], kind: Edge = 'nada';
      const close = () => { if (run.length > 1) { if (kind !== 'nada' && kind !== 'mato') this.fence(level, run, kind, rnd); else if (kind === 'mato') this.thorns(level, run, green, rnd); } run = []; };
      for (const p of at) {
        const e = this.need(level, p[0], p[1]);
        if (e !== kind) { const last = run.at(-1); close(); kind = e; if (last && e !== 'nada') run.push(last); }
        if (e !== 'nada') run.push(p);
      }
      close();
    }
  }
  /** Is there a wall, deep water or a drop already? */
  private need(level: Level, x: number, z: number): Edge {
    if (level.wet(x, z) > 0.35 || level.solid(x, z, 0.45)) return 'nada';
    const e = 0.8, steep = Math.hypot(level.land(x + e, z) - level.land(x - e, z), level.land(x, z + e) - level.land(x, z - e)) / (2 * e);
    if (steep > 1.7) return 'nada';
    return this.b.edge(x, z);
  }
  /** The line itself, as closed curves with a point about every metre. */
  private trace(): [number, number][][] {
    const S = 1, x0 = Math.min(...this.near.map((n) => n[0])) - 2, x1 = Math.max(...this.near.map((n) => n[1])) + 2, z0 = Math.min(...this.near.map((n) => n[2])) - 2, z1 = Math.max(...this.near.map((n) => n[3])) + 2, W = Math.ceil((x1 - x0) / S) + 1, H = Math.ceil((z1 - z0) / S) + 1, v = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) v[j * W + i] = this.far(x0 + i * S, z0 + j * S);
    const next = new Map<number, [number, number, number]>(), key = (i: number, j: number, up: number) => (j * W + i) * 2 + up, cut = (i: number, j: number, up: number): [number, number] => { const a = v[j * W + i], b = up ? v[(j + 1) * W + i] : v[j * W + i + 1], k = a / (a - b); return up ? [x0 + i * S, z0 + (j + k) * S] : [x0 + (i + k) * S, z0 + j * S]; };
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
      const c = (v[j * W + i] < 0 ? 1 : 0) | (v[j * W + i + 1] < 0 ? 2 : 0) | (v[(j + 1) * W + i + 1] < 0 ? 4 : 0) | (v[(j + 1) * W + i] < 0 ? 8 : 0);
      if (!c || c === 15) continue;
      const B = [i, j, 0], R = [i + 1, j, 1], T = [i, j + 1, 0], L = [i, j, 1], join = (a: number[], b: number[]) => next.set(key(a[0], a[1], a[2]), [b[0], b[1], b[2]]);
      // inside always on the same hand, so that the pieces join up
      const t: Record<number, [number[], number[]][]> = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 5: [[L, B], [R, T]], 6: [[B, T]], 7: [[L, T]], 8: [[T, L]], 9: [[T, B]], 10: [[B, R], [T, L]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]] };
      for (const [a, b] of t[c]) join(a, b);
    }
    const out: [number, number][][] = [];
    while (next.size) {
      const [k0] = next.keys(), l: [number, number][] = [];
      let k = k0;
      for (;;) { const n = next.get(k); if (!n) break; next.delete(k); const up = k & 1, q = k >> 1; l.push(cut(q % W, Math.floor(q / W), up)); k = key(n[0], n[1], n[2]); }
      if (l.length > 6) out.push([...l, l[0]]);
    }
    return out;
  }
  private fence(level: Level, l: [number, number][], kind: Edge, rnd: () => number) {
    for (let i = 0; i < l.length - 1; i += 8) {
      const part = l.slice(i, i + 9), P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [], c = new THREE.Color();
      const quad = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, n: THREE.Vector3, col: THREE.Color, k = 1) => { const o = P.length / 3; for (const q of [a, b, d, e]) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); C.push(col.r * k, col.g * k, col.b * k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 2, o + 1, o, o + 3, o + 2, o); };
      const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), post = (x: number, z: number, h: number, w: number, col: string, lean: number) => { const y = level.land(x, z) - 0.15, a = rnd() * 6.28; for (let q = 0; q < 5; q++) { const u = a + (q * Math.PI * 2) / 5, t = u + (Math.PI * 2) / 5, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean; quad(V(x + Math.cos(u) * w, y, z + Math.sin(u) * w), V(x + Math.cos(t) * w, y, z + Math.sin(t) * w), V(x + dx + Math.cos(t) * w * 0.82, y + h, z + dz + Math.sin(t) * w * 0.82), V(x + dx + Math.cos(u) * w * 0.82, y + h, z + dz + Math.sin(u) * w * 0.82), V(Math.cos((u + t) / 2), 0.15, Math.sin((u + t) / 2)), c.set(col), 0.8 + 0.4 * rnd()); } };
      const strand = (a: [number, number], b: [number, number], h: number, w: number, sag: number, col: string) => { const n = V(b[1] - a[1], 0, a[0] - b[0]).normalize(), ya = level.land(...a) + h, yb = level.land(...b) + h; c.set(col); for (let q = 0; q < 2; q++) { const y = (k: number) => ya + (yb - ya) * k - sag * 4 * k * (1 - k), k0 = q / 2, k1 = k0 + 0.5, p = (k: number, d: number) => V(a[0] + (b[0] - a[0]) * k, y(k) + d, a[1] + (b[1] - a[1]) * k); quad(p(k0, -w), p(k1, -w), p(k1, w), p(k0, w), n, c); } };
      for (let q = 0; q < part.length; q++) {
        const [x, z] = part[q], b = part[q + 1];
        if (kind === 'arame') { post(x, z, 1.32 + rnd() * 0.16, 0.046 + rnd() * 0.018, '#5d4a35', 0.05 * rnd()); if (b) for (const h of [0.34, 0.64, 0.93, 1.18]) strand([x, z], b, h, 0.0085, 0.03 + rnd() * 0.03, '#a49d8e'); } else if (kind === 'grades') { if (!b) continue; const ux = (b[0] - x) * 0.96, uz = (b[1] - z) * 0.96, L = Math.hypot(ux, uz), at = (k: number, h: number): [number, number, number] => [x + ux * k, level.land(x + ux * k, z + uz * k) + h, z + uz * k], n = V(uz / L, 0, -ux / L), bar = (k0: number, h0: number, k1: number, h1: number, w: number) => { const p0 = at(k0, h0), p1 = at(k1, h1), e = Math.abs(k1 - k0) < 1e-6 ? V((ux / L) * w, 0, (uz / L) * w) : V(0, w, 0); c.set('#aab0b2'); quad(V(...p0).sub(e), V(...p1).sub(e), V(...p1).add(e), V(...p0).add(e), n, c); }; bar(0, 0.18, 1, 0.18, 0.018); bar(0, 1.08, 1, 1.08, 0.02); for (let k = 0; k <= 14; k++) bar(k / 14, 0.18, k / 14, 1.08, k % 14 ? 0.008 : 0.02); for (const k of [0.12, 0.88]) { const f = at(k, 0.03); quad(V(f[0] - n.x * 0.28, f[1], f[2] - n.z * 0.28), V(f[0] + n.x * 0.28, f[1], f[2] + n.z * 0.28), V(f[0] + n.x * 0.26, f[1] + 0.05, f[2] + n.z * 0.26), V(f[0] - n.x * 0.26, f[1] + 0.05, f[2] - n.z * 0.26), V(ux / L, 0.2, uz / L), c); bar(k, 0.05, k, 0.2, 0.016); } } else if (kind === 'cordas') { post(x, z, 1.05 + rnd() * 0.12, 0.07 + rnd() * 0.02, '#8a7458', 0.04 * rnd()); if (b) for (const h of [0.45, 0.82]) strand([x, z], b, h, 0.018, 0.09, '#b7a681'); } else if (b) {
          // sheets of zinc, each of another age
          const dx = b[0] - x, dz = b[1] - z, len = Math.hypot(dx, dz), n = V(dz / len, 0, -dx / len), tint = ['#8b9296', '#7d868a', '#6f7f86', '#8a7a68', '#55707c', '#7f5f48'][Math.floor(rnd() * 6)], waves = Math.max(8, Math.round(len / 0.048)), bad = rnd() < 0.3 ? 0.3 : 0.08, top = 2.05 + rnd() * 0.22, tilt = (rnd() - 0.5) * 0.05, age = 0.85 + rnd() * 0.3;
          const p = (k: number, y: number) => V(x + dx * k + n.x * (0.011 * (Math.round(k * waves) % 2 ? 1 : -1) + tilt * y), level.land(x + dx * k, z + dz * k) - 0.05 + y, z + dz * k + n.z * (0.011 * (Math.round(k * waves) % 2 ? 1 : -1) + tilt * y));
          for (let w = 0; w < waves; w++) { const s = w % 2 ? 1 : -1, m = V(n.x * 0.94 + (dx / len) * 0.3 * s, 0, n.z * 0.94 + (dz / len) * 0.3 * s).normalize(), rust = c.set(tint).lerp(new THREE.Color('#6b3a1e'), bad * (0.6 + 0.8 * rnd())); quad(p(w / waves, 0), p((w + 1) / waves, 0), p((w + 1) / waves, top), p(w / waves, top), m, rust, age * (0.97 + 0.06 * rnd())); }
          if (q % 2 === 0) post(x - n.x * 0.06, z - n.z * 0.06, top + 0.1, 0.045, '#5a4836', 0);
        }
      }
      const g = new THREE.BufferGeometry(), probe = Array.from({ length: 6 }, () => new THREE.Vector3());
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      g.computeBoundingSphere();
      const o = g.boundingSphere!, m = new THREE.Mesh(g, smallMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'chapa' ? 0.55 : 0.9, metalness: 0 }), { value: probe }));
      level.probe(o.center.clone(), probe);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      this.group.add(m);
      this.chunks.push({ m, x: o.center.x, z: o.center.z, r: o.radius });
    }
  }
  private thorns(level: Level, l: [number, number][], green: string[], rnd: () => number) {
    const tall = green.filter((k) => k === 'arbusto' || k === 'moita'), low = green.filter((k) => k === 'folha' || k === 'feto');
    for (let i = 0; i < l.length - 1; i++) {
      const [ax, az] = l[i], [bx, bz] = l[i + 1], d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d, s = this.far(ax + nx * 0.8, az + nz * 0.8) > this.far(ax - nx * 0.8, az - nz * 0.8) ? 1 : -1;
      for (const [out, k, size, list] of [[0.5, 1.2, 1.5, tall], [1.5, 1.2, 1.9, tall], [0.15, 1.6, 1.25, low], [2.7, 0.8, 2.2, tall]] as [number, number, number, string[]][]) {
        if (!list.length) continue;
        for (let n = rnd() + k * d * 0.5; n > 0.5; n--) { const t = rnd(), o = (out + rnd() * 0.7) * s, x = ax + (bx - ax) * t + nx * o, z = az + (bz - az) * t + nz * o; if (level.wet(x, z) < 0.3 && this.far(x, z) > 0) this.hedge.push([list[Math.floor(rnd() * list.length)], x, z, rnd(), size * (0.8 + rnd() * 0.5), rnd()]); }
      }
    }
  }
  /** Only what is near enough to be seen is drawn. */
  show(eye: THREE.Vector3) { for (const c of this.chunks) c.m.visible = Math.hypot(c.x - eye.x, c.z - eye.z) - c.r < 78; }
  dispose() { for (const c of this.chunks) { c.m.geometry.dispose(); (c.m.material as THREE.Material).dispose(); } }
}
/** A long line in pieces of a few points each, since far fewer of them have to be looked at then. */
function pieces(l: [number, number][]) { const out: [number, number][][] = []; for (let i = 0; i < l.length - 1; i += 6) out.push(l.slice(i, i + 7)); return out; }
/** Points at even distances along a line. */
function steps(l: [number, number][], d: number) {
  const out: [number, number][] = [l[0]];
  let left = d;
  for (let i = 1; i < l.length; i++) { let [ax, az] = l[i - 1]; const [bx, bz] = l[i]; let s = Math.hypot(bx - ax, bz - az); while (s >= left) { const k = left / s; ax += (bx - ax) * k; az += (bz - az) * k; out.push([ax, az]); s -= left; left = d; } left -= s; }
  if (Math.hypot(out.at(-1)![0] - l.at(-1)![0], out.at(-1)![1] - l.at(-1)![1]) > d * 0.4) out.push(l.at(-1)!);
  return out;
}
