import * as THREE from 'three';
import { Heli } from './heli';
import type { Level } from './level';

/** Where the helicopter stands, and which way its nose looks. */
export interface Pad { at: [number, number, number]; yaw: number }
/** It comes and waits for him; it takes him away; it has just set him down. */
export type Flight = 'espera' | 'parte' | 'chega';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), soft = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const COMES = 24, CABIN = 5.2, LEAVES = 13.5, OVER = 5.4, ARRIVES = 10.4;

/** The one helicopter of the season, and the camera while he is on board. */
export class Voo {
  readonly heli: Heli;
  private t = 0; private kind: Flight = 'espera'; private then?: () => void;
  /** Is the picture its own just now, and not that of his eyes? */
  get films() { return this.kind !== 'espera'; }
  /** How dark the picture is, 0..1. */
  dark = 0;
  private pad: Pad;
  constructor(level: Level, pad: Pad) { this.pad = pad; this.heli = new Heli(level); this.heli.spin = this.heli.want = 1; }
  go(kind: Flight, then?: () => void) { this.kind = kind; this.t = 0; this.then = then; }
  /** From here to the end of what is shown. */
  skip() { const end = this.kind === 'parte' ? LEAVES : ARRIVES; if (this.films && this.t > 0.8) this.t = Math.max(this.t, end - 0.5); }
  private way(fwd: number, side: number, up: number) { const { at, yaw } = this.pad, s = Math.sin(yaw), c = Math.cos(yaw); return V(at[0] + s * fwd + c * side, at[1] + up, at[2] + c * fwd - s * side); }
  private set(p: THREE.Vector3, yaw: number, pitch: number, roll: number) { this.heli.group.position.copy(p); this.heli.group.rotation.set(pitch, yaw, roll, 'YXZ'); }
  update(dt: number, cam: THREE.PerspectiveCamera) {
    const { heli, pad } = this, t = (this.t += dt); heli.update(dt);
    if (this.kind === 'espera') {
      // in from over the water, tail low while it slows down
      const k = Math.min(1, t / COMES), far = (1 - k) ** 2.2, near = 1 - soft(0.72, 1, k);
      this.set(this.way(-230 * far, 40 * far, 34 * far + 7 * near), pad.yaw, -0.16 * Math.sin(Math.PI * k) + Math.sin(t * 1.3) * 0.006, Math.sin(t * 0.9) * 0.008); heli.want = k < 1 ? 1 : 0.8;
      return;
    }
    heli.want = 1; const shake = V(Math.sin(t * 41) * 0.004, Math.sin(t * 53) * 0.005, 0);
    if (this.kind === 'parte') {
      const up = soft(1.2, 8.6, t) * 17 + Math.max(0, t - 5) * 1.2, run = Math.max(0, t - 3.4) ** 2 * 1.55, bend = soft(6, 12, t);
      this.set(this.way(run, -bend * run * 0.34, up), pad.yaw + bend * 0.62, soft(3.2, 5.4, t) * 0.17, Math.sin(t * 1.1) * 0.02 + bend * (1 - bend) * 1.1);
      heli.group.updateMatrixWorld();
      if (t < CABIN) {
        // from his seat, through the open door: the roof goes down, and the town comes up behind it
        cam.position.copy(heli.group.localToWorld(V(0.28, 1.72, 0.1).add(shake))); cam.lookAt(heli.group.localToWorld(V(9, 1.2 - soft(1.8, 5, t) * 1.9, 5.4 - soft(1, 5.2, t) * 2.6))); cam.fov = 66;
      } else {
        const q = t - CABIN; cam.position.copy(this.way(run - 17 - q * 1.4, 8 - bend * run * 0.34 - q * 0.8, up + 4.5 + q * 0.5)); cam.lookAt(heli.group.position.clone().add(V(0, 1.2 + q * 0.12, 0))); cam.fov = 42;
      }
      this.dark = Math.max(1 - soft(0, 0.7, t), 1 - Math.abs(t - CABIN) / 0.22, soft(LEAVES - 0.8, LEAVES, t));
      if (t >= LEAVES) this.end();
      return;
    }
    if (t < OVER) {
      const k = t / OVER; this.set(this.way(-120 + 118 * (1 - (1 - k) ** 1.5), 0, 62 - 24 * k * k), pad.yaw, 0.12 - 0.22 * k, Math.sin(t) * 0.03); heli.group.updateMatrixWorld();
      cam.position.copy(this.way(-134 + 104 * k, 15 - 3 * k, 72 - 17 * k)); cam.lookAt(heli.group.position.clone().add(V(0, -1.5, 0))); cam.fov = 46;
    } else {
      const q = t - OVER; this.set(this.way(3 + q * q * 2.2, 3.4, 11 + q * 3.2 + q * q * 0.7), pad.yaw, 0.05 + soft(0.5, 3, q) * 0.16, 0.05); heli.group.updateMatrixWorld();
      cam.position.copy(this.way(-9, 0, 1.6)); cam.lookAt(heli.group.position.clone().add(V(0, 1 - soft(2.6, 4.4, q) * 4, 0))); cam.fov = 58;
    }
    this.dark = Math.max(1 - soft(0, 0.8, t), 1 - Math.abs(t - OVER) / 0.3, soft(ARRIVES - 0.6, ARRIVES, t));
    if (t >= ARRIVES) this.end();
  }
  private end() { const go = this.then; this.then = undefined; this.dark = 0; if (go) go(); }
  dispose() { this.heli.dispose(); }
}
