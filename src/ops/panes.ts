import * as THREE from 'three';
import type { Level } from './level';

/** Glass in the windows: x, y, z of the middle, half the width, half the height, which way it runs, and whether it has bars. */
export type PaneData = [number, number, number, number, number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Where the bars of a window are, as parts of its half size. They come out with the glass. */
export const BARS = { thick: 0.045, high: 0.36 };
/** Is this corner of the scenery part of the bars of a window? Then it is drawn here, and not with the wall. */
export function barred(list: PaneData[], x: number, y: number, z: number): number {
  for (let i = 0; i < list.length; i++) {
    const [px, py, pz, w, h, a, b] = list[i], dx = x - px, dz = z - pz;
    if (!b || Math.abs(dx) > w + 0.1 || Math.abs(dz) > w + 0.1 || Math.abs(y - py) > h + 0.01) continue;
    const u = Math.cos(a) * dx - Math.sin(a) * dz, n = Math.sin(a) * dx + Math.cos(a) * dz;
    if (Math.abs(n) < 0.045 && Math.abs(u) < w + 0.01) { if (Math.abs(u) < 0.04) return i * 2 + 1; if (Math.abs(y - py - h * BARS.high) < 0.04) return i * 2 + 2; }
  }
  return 0;
}

let streaks: THREE.Texture | null = null;
/** What one sees of clean glass: a slanting shine, and a little dust in the corners. */
function shine() {
  if (streaks) return streaks;
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 128;
  g.fillStyle = '#555'; g.fillRect(0, 0, 128, 128);
  g.save(); g.rotate(-0.6); g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillRect(-90, 74, 240, 20); g.globalAlpha = 0.4; g.fillRect(-90, 102, 240, 7); g.restore();
  const d = g.createRadialGradient(64, 64, 44, 64, 64, 92); d.addColorStop(0, '#0000'); d.addColorStop(1, '#fff'); g.fillStyle = d; g.globalAlpha = 0.5; g.fillRect(0, 0, 128, 128);
  return (streaks = new THREE.CanvasTexture(c));
}
interface Shard { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; s: number; floor: number; t: number }
export interface Pane { mid: THREE.Vector3; w: number; h: number; along: THREE.Vector3; out: THREE.Vector3; broken: boolean; whole: THREE.Group; rest: THREE.Mesh }

/** All the windows of one place that can be broken. */
export class Panes {
  readonly group = new THREE.Group();
  readonly list: Pane[] = [];
  /** Somebody hears it. */
  onBreak?: (p: Pane, at: THREE.Vector3) => void;
  private level: Level;
  private bits: THREE.InstancedMesh;
  private live: Shard[] = [];
  private glass: THREE.MeshBasicMaterial[] = [];
  private m = new THREE.Matrix4();
  constructor(level: Level) {
    this.level = level;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.6, -0.2, 0, -0.05, 0.6, 0], 3));
    this.bits = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ color: 0x9fb8bd, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), 90);
    this.bits.count = 0;
    this.bits.frustumCulled = false;
    this.bits.renderOrder = 11;
    this.group.add(this.bits);
    for (const [x, y, z, w, h, a, bars] of level.data.panes ?? []) {
      const whole = new THREE.Group(), box = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: shine(), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), wood = new THREE.MeshBasicMaterial({ color: 0x4a3a2c });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 - 0.1, h * 2 - 0.1), mat);
      sheet.renderOrder = 11;
      whole.add(sheet);
      if (bars) { const u = new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 2, 0.06), wood), r = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.06, 0.06), wood); r.position.y = h * BARS.high; whole.add(u, r); }
      // what stays in the frame afterwards
      const P: number[] = [], n = Math.round((w + h) * 9);
      for (let i = 0; i < n; i++) {
        const k = ((i + 0.5) / n) * 4 * (w + h), l = 0.05 + 0.13 * Math.abs(Math.sin(i * 7.3)), b = 0.05 + 0.06 * Math.abs(Math.sin(i * 3.1));
        const [q, X, Y, dx, dy] = k < 2 * w ? [0, k - w, -h, 0, 1] : k < 2 * w + 2 * h ? [1, w, k - 2 * w - h, -1, 0] : k < 4 * w + 2 * h ? [0, k - 3 * w - 2 * h, h, 0, -1] : [1, -w, k - 4 * w - 3 * h, 1, 0];
        P.push(X - (q ? 0 : b), Y - (q ? b : 0), 0, X + (q ? 0 : b), Y + (q ? b : 0), 0, X + dx * l, Y + dy * l, 0);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v, i) => (i % 3 === 2 ? [] : [v * 0.4 + 0.5])), 2));
      const rest = new THREE.Mesh(g, mat);
      rest.visible = false; rest.renderOrder = 11;
      box.add(whole, rest); box.position.set(x, y, z); box.rotation.y = a;
      this.group.add(box);
      this.glass.push(mat);
      this.list.push({ mid: V(x, y, z), w, h, along: V(Math.cos(a), 0, -Math.sin(a)), out: V(Math.sin(a), 0, Math.cos(a)), broken: false, whole, rest });
      // as bright as the room it stands in
      const probe = [V(), V(), V(), V(), V(), V()]; level.probe(V(x, y, z), probe);
      const sum = probe.reduce((q, v) => q.add(v), V()).multiplyScalar(1 / 9);
      mat.color.setRGB(sum.x * 0.8 + 0.01, sum.y * 0.95 + 0.012, sum.z + 0.014); wood.color.setRGB(sum.x * 0.26, sum.y * 0.20, sum.z * 0.15);
    }
  }
  reset() { for (const p of this.list) { p.broken = false; p.whole.visible = true; p.rest.visible = false; } this.live.length = 0; this.bits.count = 0; }
  /** The first glass on the way from a to b, and where it is hit. */
  cross(a: THREE.Vector3, b: THREE.Vector3): { p: Pane; at: THREE.Vector3 } | null {
    let best: { p: Pane; at: THREE.Vector3 } | null = null, near = Infinity;
    for (const p of this.list) {
      if (p.broken) continue;
      const da = a.clone().sub(p.mid).dot(p.out), db = b.clone().sub(p.mid).dot(p.out);
      if (da * db >= 0) continue;
      const k = da / (da - db), at = a.clone().lerp(b, k), q = at.clone().sub(p.mid);
      if (k < near && Math.abs(q.dot(p.along)) < p.w && Math.abs(q.y) < p.h) { near = k; best = { p, at }; }
    }
    return best;
  }
  /** Everything that a shot goes through. */
  pierce(a: THREE.Vector3, b: THREE.Vector3) { for (let i = 0; i < 4; i++) { const h = this.cross(a, b); if (!h) return; this.smash(h.p, h.at, b.clone().sub(a).normalize(), 2.2); } }
  /** The glass one stands before, looking at it. */
  before(pos: THREE.Vector3, yaw: number, reach = 1.5): Pane | null {
    for (const p of this.list) {
      if (p.broken || Math.abs(p.mid.y - pos.y - 1.4) > 1.3) continue;
      const q = p.mid.clone().sub(pos), n = q.dot(p.out), u = q.dot(p.along);
      if (Math.abs(n) < reach && Math.abs(u) < p.w + 0.1 && (p.out.x * Math.sin(yaw) + p.out.z * Math.cos(yaw)) * Math.sign(n) > 0.45) return p;
    }
    return null;
  }
  blast(at: THREE.Vector3, r: number) { for (const p of this.list) if (!p.broken && p.mid.distanceTo(at) < r) this.smash(p, p.mid.clone(), p.mid.clone().sub(at).normalize(), 5); }
  smash(p: Pane, at: THREE.Vector3, dir: THREE.Vector3, force = 1.6) {
    if (p.broken) return;
    p.broken = true;
    p.whole.visible = false;
    p.rest.visible = true;
    const floor = this.level.ground(p.mid.x + dir.x * 0.6, p.mid.z + dir.z * 0.6), n = Math.min(40, Math.round(p.w * p.h * 26) + 10);
    for (let i = 0; i < n; i++) {
      const q = p.mid.clone().addScaledVector(p.along, (Math.random() * 2 - 1) * p.w).add(V(0, (Math.random() * 2 - 1) * p.h, 0)), k = Math.exp(-q.distanceTo(at) * 1.1);
      this.live.push({ p: q, v: dir.clone().multiplyScalar(force * (0.25 + k) * (0.6 + Math.random())).add(V((Math.random() - 0.5) * 0.9, Math.random() * 0.8, (Math.random() - 0.5) * 0.9)), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: V(Math.random() * 14 - 7, Math.random() * 14 - 7, 0), s: 0.05 + Math.random() * 0.15, floor, t: 0 });
    }
    if (this.live.length > 90) this.live.splice(0, this.live.length - 90);
    this.onBreak?.(p, at);
  }
  update(dt: number) {
    if (!this.live.length) return;
    this.live = this.live.filter((s) => (s.t += dt) < 14);
    this.live.forEach((s, i) => {
      if (s.p.y > s.floor + 0.012) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; if (s.p.y <= s.floor + 0.012) { s.p.y = s.floor + 0.012; s.r.set(-Math.PI / 2, 0, s.r.y); } }
      this.bits.setMatrixAt(i, this.m.compose(s.p, new THREE.Quaternion().setFromEuler(s.r), V(s.s, s.s, s.s)));
    });
    this.bits.count = this.live.length;
    this.bits.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.bits.dispose(); }
}
