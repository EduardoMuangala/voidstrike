import * as THREE from 'three';
import type { Collider, Level } from './level';
import type { Action, Mission } from './mission';
import { smallMaterial } from './surface';

/**
 * A wire fence around a place that does not want to be visited: posts, chain link and barbed wire, with gates in it. One sees and shoots through
 * it, and nobody gets through but by a gate, or through a hole that he has cut. Holes are found by whoever walks by.
 */
export interface FenceDef {
  /** Corners, in order; it closes by itself. Between the ends of a gate there is no wire. */
  line: [number, number][];
  gates: { id: string; name: string; a: [number, number]; b: [number, number]; /** Has he been let in here? */ free: (m: Mission) => boolean; /** Said to whoever has not. */ shut: string; /** Hangs on a padlock that a tool opens. */ padlock?: boolean }[];
}
const HIGH = 2.3, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The studio in the forest. The same line as FENCE in tools/forge/maiombe.py, where nothing grows on it. */
export const CERCA: Record<string, FenceDef> = {
  maiombe: {
    line: [[-36.2, -0.9], [-37.6, 1.8], [-46.5, 4], [-48.6, 13], [-47.6, 22], [-46.4, 34], [-46.2, 46], [-41, 52], [-24, 53.4], [-8, 53.6], [3, 55.2], [9, 63.5], [18, 66.8], [34, 67.2], [46, 66.4], [51, 61], [51.4, 50], [50.4, 38], [48.8, 29], [45, 21], [44.6, 9], [40.6, 1], [37, -4.6], [31, -4.4], [24.8, -2.3], [23.3, -2.15], [14, 1.2], [9.6, 2.6], [3, 0.2], [-8, -4.6], [-15, -6.2], [-23, -5.4], [-27.6, -3.4], [-31.4, -4]],
    gates: [
      { id: 'portao', name: 'Portão do estúdio', a: [-31.4, -4], b: [-36.2, -0.9], free: (m) => m.checks.passed('ponte') || m.suit === 'guarda' || m.done.has('cancela:passou'), shut: 'O portão só abre a quem passou pela revista da ponte, ou vem de farda. Ou procura outro sítio na cerca.' },
      { id: 'pontao', name: 'Porta do pontão', a: [24.8, -2.3], b: [23.3, -2.15], free: (m) => m.suit === 'guarda', shut: 'Está fechada com um cadeado, por dentro. Um alicate de corte ou uma gazua resolvem isto.', padlock: true },
    ],
  },
};

interface Panel { a: [number, number]; b: [number, number]; wall: Collider; cut: boolean; seen: boolean; chunk: number }
interface Gate { d: FenceDef['gates'][number]; o: THREE.Group; k: number; wall: Collider; open: boolean; dir: THREE.Vector3; len: number; mid: THREE.Vector3; told: number }

let wire: THREE.CanvasTexture | null = null;
/** Woven wire, seen from the front: diamonds five centimetres wide. */
function mesh() {
  if (wire) return wire;
  const c = document.createElement('canvas'), n = (c.width = c.height = 128), g = c.getContext('2d')!;
  g.fillStyle = 'rgba(150,154,152,0)'; g.fillRect(0, 0, n, n);
  for (const [w, col] of [[7, '#5c605e'], [3.4, '#c9cdca']] as [number, string][]) {
    g.lineWidth = w; g.strokeStyle = col;
    for (let i = -2; i < 4; i++) for (const s of [1, -1]) { g.beginPath(); g.moveTo(s > 0 ? i * 64 : 128 - i * 64, -4); g.lineTo(s > 0 ? i * 64 + 136 : 128 - i * 64 - 136, 132); g.stroke(); }
  }
  wire = new THREE.CanvasTexture(c);
  wire.wrapS = wire.wrapT = THREE.RepeatWrapping; wire.anisotropy = 8; wire.colorSpace = THREE.SRGBColorSpace;
  return wire;
}

/** Collects quads for one drawing. */
class Quads {
  P: number[] = []; N: number[] = []; U: number[] = []; C: number[] = []; I: number[] = [];
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, uv = [0, 0, 0, 0], col = 1) {
    const o = this.P.length / 3, n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const q of [a, b, c, d]) { this.P.push(q.x, q.y, q.z); this.N.push(n.x, n.y, n.z); this.C.push(col, col, col); }
    const [u0, v0, u1, v1] = uv;
    this.U.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** A round bar with few sides. */
  bar(a: THREE.Vector3, b: THREE.Vector3, r: number, n = 5, col = 1) {
    const d = b.clone().sub(a).normalize(), u = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), s = u.clone().cross(d).normalize(), t = d.clone().cross(s), at = (p: THREE.Vector3, i: number) => p.clone().addScaledVector(s, Math.cos((i / n) * 6.2832) * r).addScaledVector(t, Math.sin((i / n) * 6.2832) * r);
    for (let i = 0; i < n; i++) this.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), undefined, col);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I);
    g.computeBoundingSphere();
    return g;
  }
}
const SCALE = 10; // diamonds to the metre, two to a picture

export class Cerca {
  readonly group = new THREE.Group();
  private panels: Panel[] = [];
  private gates: Gate[] = [];
  private chunks: { net: THREE.Mesh; iron: THREE.Mesh; c: THREE.Vector3; r: number; list: number[] }[] = [];
  private level: Level;
  readonly def: FenceDef;
  private poly: [number, number][];
  /** Everything on wheels, for which the gates open too. */
  cars: () => THREE.Vector3[] = () => [];
  constructor(level: Level, def: FenceDef) {
    this.level = level; this.def = def; this.poly = def.line;
    const L = def.line, gate = (p: [number, number], q: [number, number]) => def.gates.some((g) => (same(g.a, p) && same(g.b, q)) || (same(g.a, q) && same(g.b, p)));
    for (let i = 0; i < L.length; i++) {
      const p = L[i], q = L[(i + 1) % L.length];
      if (gate(p, q)) continue;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 2.4)), at = (k: number): [number, number] => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      for (let k = 0; k < n; k++) {
        const a = at(k), b = at(k + 1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), y0 = Math.min(level.land(...a), level.land(...b), level.land(x, z)), y1 = Math.max(level.land(...a), level.land(...b));
        const wall = level.add({ x, y: (y0 + y1 + HIGH + 0.4) / 2, z, hx: l / 2, hy: (y1 - y0 + HIGH + 0.6) / 2, hz: 0.05, c: dx / l, s: -dz / l, mat: 'edge', wire: true, round: false, off: false, q: 0 });
        this.panels.push({ a, b, wall, cut: false, seen: false, chunk: 0 });
      }
    }
    for (let i = 0; i < this.panels.length; i += 7) {
      const list = this.panels.slice(i, i + 7).map((p, k) => { p.chunk = this.chunks.length; return i + k; }), m = this.panels[list[list.length >> 1]], c = V(m.wall.x, level.land(m.wall.x, m.wall.z) + 1.2, m.wall.z), probe = cube();
      level.probe(c.clone(), probe);
      const net = new THREE.Mesh(new THREE.BufferGeometry(), smallMaterial(new THREE.MeshStandardMaterial({ map: mesh(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.55, metalness: 0, vertexColors: true }), { value: probe })), iron = new THREE.Mesh(new THREE.BufferGeometry(), smallMaterial(new THREE.MeshStandardMaterial({ color: 0x8a8d88, roughness: 0.6, metalness: 0, vertexColors: true }), { value: probe }));
      iron.receiveShadow = true;
      for (const o of [net, iron]) { o.matrixAutoUpdate = false; this.group.add(o); }
      this.chunks.push({ net, iron, c, r: 11, list });
      this.draw(this.chunks.length - 1);
    }
    for (const d of def.gates) this.gate(d);
    for (const p of this.panels) level.refit(V(p.wall.x, 0, p.wall.z), 1.7);
  }
  private draw(i: number) {
    const c = this.chunks[i], net = new Quads(), iron = new Quads(), { level } = this;
    for (const k of c.list) {
      const p = this.panels[k], ya = level.land(...p.a) - 0.03, yb = level.land(...p.b) - 0.03, at = (u: number, h: number, out = 0) => { const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], l = Math.hypot(dx, dz); return V(p.a[0] + dx * u + (dz / l) * out, ya + (yb - ya) * u + h, p.a[1] + dz * u - (dx / l) * out); };
      const l = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), net_ = (u0: number, u1: number, h0: number, h1: number) => net.quad(at(u0, h0), at(u1, h0), at(u1, h1), at(u0, h1), [(u0 * l * SCALE) / 2, (h0 * SCALE) / 2, (u1 * l * SCALE) / 2, (h1 * SCALE) / 2]);
      if (p.cut) {
        // cut along the foot and up one side, and bent back
        const u0 = 0.5 - 0.52 / l, u1 = 0.5 + 0.52 / l, h = 1.55;
        net_(0, u0, 0, HIGH); net_(u1, 1, 0, HIGH); net_(u0, u1, h, HIGH);
        net.quad(at(u0, 0.05), at(u0 + 0.06, 0.02, 0.86), at(u0 + 0.05, h - 0.2, 0.94), at(u0, h), [0, 0, 5, (h * SCALE) / 2]);
      } else net_(0, 1, 0, HIGH);
      // a post, the arm that leans out at its top, and three strands of barbed wire
      iron.bar(at(0, -0.3), at(0, HIGH), 0.032, 6);
      iron.bar(at(0, HIGH), at(0, HIGH + 0.34, -0.24), 0.018, 4);
      for (const h of [0.10, HIGH - 0.02]) iron.bar(at(0, h), at(1, h), 0.006, 3, 0.9);
      for (const q of [0.33, 0.66, 1]) { const w = (u: number) => at(u, HIGH + 0.34 * q - 0.05 * u * (1 - u) * 4 * q, -0.24 * q); iron.bar(w(0), w(0.5), 0.004, 3, 0.75); iron.bar(w(0.5), w(1), 0.004, 3, 0.75); for (let n = 1; n < 9; n++) { const o = w(n / 9); iron.bar(o.clone().add(V(-0.02, -0.022, 0.012)), o.clone().add(V(0.02, 0.022, -0.012)), 0.0035, 3, 0.7); } }
    }
    for (const [o, q] of [[c.net, net], [c.iron, iron]] as const) { o.geometry.dispose(); o.geometry = q.geometry(); }
    c.c.copy(c.iron.geometry.boundingSphere!.center); c.r = c.iron.geometry.boundingSphere!.radius;
  }
  /** Two metres of the same wire in a frame, that slides aside. */
  private gate(d: FenceDef['gates'][number]) {
    const { level } = this, a = V(d.a[0], level.land(...d.a), d.a[1]), b = V(d.b[0], level.land(...d.b), d.b[1]), dir = b.clone().sub(a).setY(0), len = dir.length(), mid = a.clone().add(b).multiplyScalar(0.5);
    dir.normalize();
    mid.y = level.ground(mid.x, mid.z);
    const y0 = Math.max(a.y, b.y, mid.y) + 0.05, net = new Quads(), iron = new Quads(), at = (u: number, h: number) => V(dir.x * u, h, dir.z * u), h = HIGH - 0.15;
    net.quad(at(0, 0), at(len, 0), at(len, h), at(0, h), [0, 0, (len * SCALE) / 2, (h * SCALE) / 2]);
    for (const v of [0.02, h / 2, h]) iron.bar(at(0, v), at(len, v), 0.026, 6);
    for (let u = 0, n = Math.max(1, Math.round(len / 1.6)); u <= n; u++) iron.bar(at((len * u) / n, 0), at((len * u) / n, h), 0.026, 6);
    const probe = cube(), o = new THREE.Group();
    level.probe(mid.clone().setY(y0 + 1.2), probe);
    o.add(new THREE.Mesh(iron.geometry(), smallMaterial(new THREE.MeshStandardMaterial({ color: 0x5f6f66, roughness: 0.6, metalness: 0, vertexColors: true }), { value: probe })), new THREE.Mesh(net.geometry(), smallMaterial(new THREE.MeshStandardMaterial({ map: mesh(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.55, metalness: 0, vertexColors: true }), { value: probe })));
    o.position.set(a.x, y0, a.z);
    this.group.add(o);
    const posts = new Quads();
    for (const p of [a, b]) posts.bar(p.clone().setY(p.y - 0.3), p.clone().setY(y0 + HIGH + 0.35), 0.07, 8);
    this.group.add(new THREE.Mesh(posts.geometry(), (o.children[0] as THREE.Mesh).material as THREE.Material));
    const wall = level.add({ x: mid.x, y: y0 + HIGH / 2, z: mid.z, hx: len / 2, hy: HIGH / 2 + 0.7, hz: 0.06, c: dir.x, s: -dir.z, mat: 'edge', wire: true, round: false, off: false, q: 0, door: true });
    this.gates.push({ d, o, k: 0, wall, open: false, dir, len, mid, told: 0 });
  }

  /** Is a place inside of it? */
  inside(x: number, z: number) { return within(this.poly, x, z); }
  private nearest(p: THREE.Vector3, r: number) { let best: Panel | null = null, d = r; for (const q of this.panels) { const l = away(q, p); if (l < d) { d = l; best = q; } } return best; }
  private open(q: Panel) { if (q.cut) return; q.cut = true; q.wall.off = true; this.level.refit(V(q.wall.x, 0, q.wall.z), 1.7); this.draw(q.chunk); }
  /** An explosion opens what is beside it. */
  blow(p: THREE.Vector3, m: Mission) { this.panels.forEach((q, i) => { if (!q.cut && away(q, p) < 1.9) { this.open(q); q.seen = true; m.done.add('rede:' + i); } }); for (const g of this.gates) if (!g.open && flat(g.mid, p) < 3.6) { g.open = true; m.done.add('rede:' + g.d.id); } }
  load(done: Set<string>) { this.panels.forEach((q, i) => { if (done.has('rede:' + i)) { this.open(q); q.seen = true; } }); for (const g of this.gates) if (done.has('rede:' + g.d.id)) g.open = true; }

  actions(m: Mission): Action[] {
    const p = m.s.player, out: Action[] = [], tool = m.has.has('alicate'), pick = m.has.has('gazua'), q = this.nearest(p.pos, 1.15), y = p.pos.y + 1;
    const g = this.gates.find((e) => e.d.padlock && !e.open && flat(e.mid, p.pos) < 1.9 && !this.lets(e, m, p.pos));
    const nip = () => { m.s.snd.click(0.12, 1700, 0.5); };
    if (g && (tool || pick)) return [{ key: 'X', label: tool ? 'Cortar o cadeado' : 'Abrir o cadeado com a gazua', at: g.mid.clone().setY(y), reach: 2, hold: tool ? 1.6 : 3.2, run: () => { nip(); g.open = true; m.done.add('rede:' + g.d.id); m.note('Está aberta. Encosta-a depois de passares, e afasta-te daqui.', 4); } }];
    if (q && tool && !q.cut) out.push({ key: 'X', label: 'Cortar a rede da cerca', at: V(q.wall.x, y, q.wall.z), reach: 1.7, hold: 3.4, run: () => { this.open(q); m.done.add('rede:' + this.panels.indexOf(q)); m.flag('cortou:rede'); nip(); m.s.noise(p.pos, 6, false); m.note('Há um buraco na cerca, do tamanho de uma pessoa. Quem passar por aqui vai vê-lo: não fiques parado.', 6); } });
    return out;
  }
  /** Does it open for him by itself, from where he stands? */
  private lets(g: Gate, m: Mission, p: THREE.Vector3) { return g.open || g.d.free(m) || this.inside(p.x, p.z); }
  private lean = 0; private watch = 0;
  /** Whoever comes by a hole on his round goes and looks, and calls the next one. Nobody has been seen yet, so there is no alarm. */
  private notice(m: Mission) {
    for (const q of this.panels) if (q.cut && !q.seen) {
      const at = V(q.wall.x, this.level.land(q.wall.x, q.wall.z) + 1, q.wall.z), g = m.s.guards.find((e) => e.alive && !e.hidden && e.calm && (e.role === 'guard' || e.role === 'chief') && flat(e.pos, at) < 9 && Math.cos(Math.atan2(at.x - e.pos.x, at.z - e.pos.z) - e.yaw) > 0.4 && this.level.clear(e.head, at));
      if (!g) continue;
      q.seen = true;
      m.look(g, at);
      m.note('Um segurança viu o buraco na cerca. Vão procurar aqui à volta, mas ainda não sabem quem foi.', 6);
      return;
    }
  }
  update(dt: number, m: Mission) {
    const p = m.s.player.pos, cars = this.cars();
    if ((this.watch -= dt) <= 0) { this.watch = 0.4; if (m.hot <= 0) this.notice(m); }
    for (const g of this.gates) {
      g.told -= dt;
      const d = flat(g.mid, p), mine = d < g.len / 2 + 1.7 && Math.abs(p.y - g.mid.y) < 3, lets = this.lets(g, m, p);
      const want = g.open || (mine && lets) || cars.some((c) => flat(c, g.mid) < 9) || m.s.guards.some((q) => q.alive && !q.hidden && !q.away && flat(q.pos, g.mid) < g.len / 2 + 1.4 && (q.vel.x * (g.mid.x - q.pos.x) + q.vel.z * (g.mid.z - q.pos.z) > 0.2 || flat(q.pos, g.mid) < 1.3)), was = g.k;
      g.k = Math.max(0, Math.min(1, g.k + (want ? dt * 1.5 : -dt * 1.1)));
      if (g.k !== was) {
        if (was === 0 && d < 30) m.s.snd.slide(g.mid, true);
        const e = g.k * g.k * (3 - 2 * g.k);
        g.o.position.x += (this.def.line.find((q) => same(q, g.d.a))![0] + g.dir.x * e * (g.len - 0.35) - g.o.position.x);
        g.o.position.z += (this.def.line.find((q) => same(q, g.d.a))![1] + g.dir.z * e * (g.len - 0.35) - g.o.position.z);
        g.wall.off = g.k > 0.55;
      }
      if (mine && !lets && d < 2.6 && g.told <= 0 && !m.s.riddle.open) { g.told = 25; m.note(g.d.shut, 6); }
    }
    // whoever stands before the wire with empty hands is told what it takes
    const q = !m.has.has('alicate') && !this.inside(p.x, p.z) && m.hot <= 0 ? this.nearest(p, 0.75) : null;
    this.lean = q && !q.cut ? this.lean + dt : Math.max(-60, this.lean - dt);
    if (this.lean > 1.6) { this.lean = -90; m.note('A cerca é de aço, com arame farpado em cima. Com um alicate de corte abre-se um buraco. O Senhor Arlindo, na aldeia, vende ferramentas.', 8); m.flag('viu:cerca'); }
  }
  /** Only what is near enough to be seen is drawn. */
  show(eye: THREE.Vector3) { for (const c of this.chunks) { const d = c.c.distanceTo(eye) - c.r; c.iron.visible = d < 70; c.net.visible = d < 48; } }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.geometry.dispose(); (q.material as THREE.Material).dispose(); } }); }
}
/** Is a place inside of a closed line? */
export function within(L: [number, number][], x: number, z: number) {
  let on = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i][1] > z !== L[j][1] > z && x < ((L[j][0] - L[i][0]) * (z - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) on = !on;
  return on;
}
const cube = () => Array.from({ length: 6 }, () => V());
const same = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];
/** Metres from a place to a stretch of wire. */
function away(q: Panel, p: THREE.Vector3) { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((p.x - q.a[0]) * dx + (p.z - q.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - q.a[0] - dx * t, p.z - q.a[1] - dz * t); }
