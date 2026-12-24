import * as THREE from 'three';
import type { Level } from './level';

/** A camera on a wall: where it hangs, which way it looks, how far it swings to each side, and how far it sees. */
export interface CamDef { at: [number, number, number]; turn: number; sweep: number; reach?: number; every?: number }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

interface Eye { def: CamDef; root: THREE.Object3D; led: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; yaw: number; notice: number; rest: number; dead: boolean; t: number; sees: boolean; think: number }

/** The cameras of a place. They run on the mains, so whoever cuts the power goes unseen. */
export class Watch {
  group = new THREE.Group();
  eyes: Eye[] = [];
  private t = 0;
  set(defs: CamDef[], make: () => THREE.Object3D) {
    this.group.clear();
    this.eyes = defs.map((def, i) => {
      const root = make(), led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2010 }));
      led.position.set(0.026, 0.020, 0.244);
      led.userData.own = true;
      root.add(led);
      root.position.set(...def.at);
      this.group.add(root);
      return { def, root, led, yaw: def.turn, notice: 0, rest: 0, dead: false, t: i * 2.3, sees: false, think: i * 0.05 };
    });
  }
  /** The one that is closest to knowing. */
  get worst(): Eye | null { let b: Eye | null = null; for (const e of this.eyes) if (!e.dead && e.notice > 0.05 && (!b || e.notice > b.notice)) b = e; return b; }
  /** A bullet on its way: does it break one? */
  shot(o: THREE.Vector3, d: THREE.Vector3, max: number): Eye | null {
    for (const e of this.eyes) {
      if (e.dead) continue;
      const c = e.root.position.clone().add(V(Math.sin(e.yaw) * 0.13, 0, Math.cos(e.yaw) * 0.13)).sub(o), t = c.dot(d);
      if (t < 0 || t > max || c.addScaledVector(d, -t).length() > 0.13) continue;
      e.dead = true;
      e.notice = 0;
      e.led.visible = false;
      e.root.rotation.set(0.7, e.yaw, 0.2, 'YXZ');
      return e;
    }
    return null;
  }
  /** `bad` says whether there is anything to report; `seen` 0..1 how well lit the player is. */
  update(dt: number, level: Level, eye: THREE.Vector3, bad: boolean, seen: number, sharp: number, tell: (at: THREE.Vector3) => void) {
    this.t += dt;
    for (const e of this.eyes) {
      if (e.dead) continue;
      const on = level.powered;
      e.led.visible = on && (e.notice > 0.05 ? Math.sin(this.t * 22) > 0 : this.t % 1.6 < 1.3);
      if (!on) { e.notice = 0; continue; }
      e.t += dt;
      // it swings, waits at the ends, and swings back; what it has noticed it follows
      const k = Math.max(-1, Math.min(1, Math.sin((e.t * Math.PI * 2) / (e.def.every ?? 11)) * 1.45)), to = eye.clone().sub(e.root.position), dist = to.length();
      const want = e.notice > 0.25 ? e.def.turn + Math.max(-e.def.sweep - 0.4, Math.min(e.def.sweep + 0.4, Math.atan2(Math.sin(Math.atan2(to.x, to.z) - e.def.turn), Math.cos(Math.atan2(to.x, to.z) - e.def.turn)))) : e.def.turn + k * e.def.sweep;
      e.yaw += Math.max(-0.9 * dt, Math.min(0.9 * dt, want - e.yaw));
      e.root.rotation.set(0.42, e.yaw, 0, 'YXZ');
      e.rest -= dt;
      if ((e.think -= dt) <= 0) {
        e.think = 0.1;
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(to.x, to.z) - e.yaw), Math.cos(Math.atan2(to.x, to.z) - e.yaw))), down = Math.atan2(-to.y, Math.hypot(to.x, to.z));
        e.sees = bad && dist < (e.def.reach ?? 13) && off < 0.46 && down > -0.2 && down < 1.15 && level.clear(e.root.position.clone().add(V(Math.sin(e.yaw) * 0.3, -0.05, Math.cos(e.yaw) * 0.3)), eye);
      }
      if (e.sees) e.notice = Math.min(1, e.notice + dt * sharp * (0.45 + 0.75 * seen) * (1.5 - dist / ((e.def.reach ?? 13) * 1.25)));
      else e.notice = Math.max(0, e.notice - dt * 0.4);
      if (e.notice >= 1 && e.rest <= 0) { e.rest = 9; tell(eye); }
    }
  }
}
