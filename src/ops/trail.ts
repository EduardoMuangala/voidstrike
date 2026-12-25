import * as THREE from 'three';
import type { Level } from './level';

/** Arrows of light on the ground, along the way one can really walk to what has to be done next. */
const GAP = 1.35, MAX = 18;
export class Trail {
  readonly mesh: THREE.InstancedMesh;
  private level: Level;
  private way: THREE.Vector3[] = [];
  private t = 0;
  private k = 0;
  private m = new THREE.Matrix4();
  private to = new THREE.Vector3(1e9, 0, 0);
  constructor(level: Level) {
    this.level = level;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.17, -0.20, 0, -0.09, 0, 0, -0.02, 0, 0, 0.17, 0, 0, -0.02, 0.20, 0, -0.09], 3));
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.92, 0.20), transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MAX);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }
  /** Which way it goes from here, or null. */
  get heading(): number | null { const a = this.way[0]; for (const b of this.way) if (a && Math.hypot(b.x - a.x, b.z - a.z) > 2) return Math.atan2(b.x - a.x, b.z - a.z); return null; }
  hide() { this.k = 0; this.mesh.count = 0; }
  /** `goal`: where it leads, or null for nowhere. */
  update(dt: number, from: THREE.Vector3, goal: THREE.Vector3 | null, light: number) {
    const near = !goal || Math.hypot(goal.x - from.x, goal.z - from.z) < 2.6;
    this.k += ((near ? 0 : 1) - this.k) * Math.min(1, dt * 4);
    if (this.k < 0.03) { this.mesh.count = 0; if (near) return; }
    if (goal && ((this.t -= dt) <= 0 || this.to.distanceToSquared(goal) > 1)) {
      this.t = 0.8;
      this.to.copy(goal);
      const w = this.level.path(from, goal);
      this.way = w.length ? [from.clone(), ...w] : [];
    }
    // the first arrow keeps still on the ground while one walks: each has its place along the way, counted from its end
    let all = 0;
    for (let i = 1; i < this.way.length; i++) all += Math.hypot(this.way[i].x - this.way[i - 1].x, this.way[i].z - this.way[i - 1].z);
    let n = 0, at = 0, next = (all % GAP) + 0.02, time = performance.now() * 0.001;
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 1; i < this.way.length && n < MAX; i++) {
      const a = this.way[i - 1], b = this.way[i], l = Math.hypot(b.x - a.x, b.z - a.z);
      for (; next <= at + l && n < MAX; next += GAP) {
        const u = (next - at) / (l || 1), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, d = Math.hypot(x - from.x, z - from.z);
        if (d < 0.9) continue;
        // a wave runs along them, the way one should go
        const wave = 0.78 + 0.34 * Math.max(0, Math.sin(time * 5 - next * 0.9)), k = this.k * wave * Math.min(1, (MAX * GAP - d) / 4);
        this.mesh.setMatrixAt(n++, this.m.compose(p.set(x, this.level.ground(x, z) + 0.035, z), q.setFromAxisAngle(up, Math.atan2(b.x - a.x, b.z - a.z)), s.setScalar(Math.max(0.01, k * 1.9))));
      }
      at += l;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    const e = 0.45 + 1.5 * Math.min(2.4, light);
    (this.mesh.material as THREE.MeshBasicMaterial).color.setRGB(1.5 * e, 0.92 * e, 0.20 * e);
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
