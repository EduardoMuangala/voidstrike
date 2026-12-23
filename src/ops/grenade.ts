import * as THREE from 'three';
import type { ThrowId } from './arsenal';
import type { Fx } from './fx';
import type { Guard } from './guard';
import type { Level } from './level';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DOTS = 26, FUSE: Record<ThrowId, number> = { capsula: 9, fumo: 1.3, atordoar: 1.7, fragmentacao: 3.4 };
interface Live { kind: ThrowId; p: THREE.Vector3; v: THREE.Vector3; t: number; mesh: THREE.Object3D; spin: THREE.Vector3; rest: boolean; by: Guard | null; near: boolean }
export interface Cloud { p: THREE.Vector3; r: number; t: number }
export interface Around {
  level: Level; fx: Fx; snd: Sound;
  light(p: THREE.Vector3): THREE.Color;
  /** Something went off; the game decides who it hurts. */
  burst(kind: ThrowId, p: THREE.Vector3, by: Guard | null): void;
}
const CLOUD = 14;

/** Everything that is thrown, and the smoke it leaves. */
export class Throws {
  group = new THREE.Group();
  live: Live[] = [];
  clouds: Cloud[] = [];
  private a: Around;
  private pool: Partial<Record<ThrowId, THREE.Object3D[]>> = {};
  private dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, depthWrite: false }), DOTS);
  private ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.8, depthWrite: false }));
  private emit = 0;

  constructor(a: Around, models: Partial<Record<ThrowId, THREE.Object3D>>) {
    this.a = a;
    this.dots.frustumCulled = false;
    this.dots.visible = this.ring.visible = false;
    this.group.add(this.dots, this.ring);
    // three of each wait in the scene, so throwing builds nothing
    for (const k in models) this.pool[k as ThrowId] = Array.from({ length: 3 }, () => { const o = models[k as ThrowId]!.clone(); o.visible = false; this.group.add(o); return o; });
  }
  clear() { for (const l of this.live) l.mesh.visible = false; this.live.length = this.clouds.length = 0; this.aim(null); }

  throw(kind: ThrowId, p: THREE.Vector3, v: THREE.Vector3, by: Guard | null, cooked = 0) {
    const mesh = this.pool[kind]?.find((o) => !o.visible);
    if (!mesh) return;
    mesh.visible = true;
    mesh.position.copy(p);
    this.live.push({ kind, p: p.clone(), v: v.clone(), t: Math.max(0.15, FUSE[kind] - cooked), mesh, spin: V(6 + Math.random() * 6, 2, 5), rest: false, by, near: false });
  }

  /** One step of flight against the building. Returns the speed of an impact, or 0. */
  private fly(p: THREE.Vector3, v: THREE.Vector3, dt: number) {
    v.y -= 9.8 * dt;
    const l = v.length() * dt, d = v.clone().normalize(), hit = this.a.level.raycast(p, d, l + 0.05);
    if (!hit) { p.addScaledVector(v, dt); return 0; }
    p.addScaledVector(d, Math.max(0, hit.t - 0.05)).addScaledVector(hit.n, 0.01);
    const into = v.dot(hit.n);
    v.addScaledVector(hit.n, -into * 1.38).multiplyScalar(hit.n.y > 0.7 ? 0.62 : 0.55);
    return -into;
  }

  /** Dotted arc of a throw that is being aimed. */
  aim(from: THREE.Vector3 | null, v?: THREE.Vector3) {
    this.dots.visible = this.ring.visible = !!from;
    if (!from || !v) return;
    const p = from.clone(), w = v.clone(), m = new THREE.Matrix4();
    let landed: THREE.Vector3 | null = null;
    for (let i = 0; i < DOTS; i++) {
      if (!landed) for (let k = 0; k < 3; k++) if (this.fly(p, w, 0.018) > 0 && w.y < 3) { landed = p.clone(); break; }
      this.dots.setMatrixAt(i, landed || i < 2 ? m.makeScale(0, 0, 0) : m.makeTranslation(p.x, p.y, p.z));
    }
    this.dots.instanceMatrix.needsUpdate = true;
    const e = landed ?? p;
    this.ring.position.set(e.x, Math.max(this.a.level.ground(e.x, e.z) + 0.02, e.y), e.z);
  }

  /** Is there smoke between two points? */
  blocks(a: THREE.Vector3, b: THREE.Vector3) {
    if (!this.clouds.length) return false;
    const d = b.clone().sub(a), l = d.length();
    d.divideScalar(l || 1);
    let through = 0;
    for (const c of this.clouds) {
      const o = c.p.clone().sub(a), t = Math.min(l, Math.max(0, o.dot(d))), h2 = o.addScaledVector(d, -t).lengthSq();
      if (h2 < c.r * c.r) through += Math.sqrt(c.r * c.r - h2);
    }
    return through > 0.9;
  }

  update(dt: number) {
    const { fx, snd } = this.a;
    this.live = this.live.filter((g) => {
      if (!g.rest) {
        const s = this.fly(g.p, g.v, dt);
        if (s > 0.8) snd.bounce(g.p);
        if (g.v.length() < 0.35 && s > 0) g.rest = true;
        g.mesh.position.copy(g.p);
        g.mesh.rotation.x += g.spin.x * dt; g.mesh.rotation.z += g.spin.z * dt;
        g.spin.multiplyScalar(s > 0 ? 0.6 : 1);
        if (g.rest) { g.mesh.rotation.set(Math.PI / 2, g.mesh.rotation.y, 0); g.mesh.position.y = Math.max(this.a.level.ground(g.p.x, g.p.z) + 0.03, g.p.y - 0.02); }
      }
      if ((g.t -= dt) > 0) return true;
      if (g.kind === 'fumo') { snd.pop(g.p); this.clouds.push({ p: g.p.clone().setY(g.p.y + 0.9), r: 0.3, t: 0 }); setTimeout(() => { g.mesh.visible = false; }, CLOUD * 1000); }
      else g.mesh.visible = false;
      this.a.burst(g.kind, g.p.clone().setY(g.p.y + 0.12), g.by);
      return false;
    });
    this.clouds = this.clouds.filter((c) => {
      c.t += dt;
      c.r = c.t < 9.5 ? Math.min(2.7, 0.4 + c.t * 1.6) : Math.max(0, 2.7 * (1 - (c.t - 9.5) / (CLOUD - 9.5)));
      return c.t < CLOUD;
    });
    if (this.clouds.length && (this.emit -= dt) < 0) {
      this.emit = 0.075;
      for (const c of this.clouds) if (c.t < 9.5) {
        const a = Math.random() * 6.3, k = Math.sqrt(Math.random()) * c.r * 0.75, l = this.a.light(c.p).multiplyScalar(1.05);
        l.offsetHSL(0, -0.05, 0.015);
        fx.puff(c.p.clone().add(V(Math.cos(a) * k, -0.7 + Math.random() * 1.5, Math.sin(a) * k)), V(Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5), 4.2, 0.7, 1.7 + Math.random() * 0.5, l, 1, -0.05);
      }
    }
  }
}
