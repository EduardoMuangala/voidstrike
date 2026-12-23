import * as THREE from 'three';
import type { Flora } from './flora';
import type { Fx } from './fx';
import type { Level } from './level';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Heavy things that come down, and whom they hit. */
export interface Yard { level: Level; snd: Sound; fx: Fx; light(p: THREE.Vector3): THREE.Color; crush(near: (p: THREE.Vector3) => boolean): void; noise(p: THREE.Vector3, r: number): void }

/** Trunks held by two wedges. Once those are gone they roll down the slope. */
export class Logs {
  group = new THREE.Group();
  going = false;
  settled = false;
  private logs: { o: THREE.Object3D; s: number; v: number; h: number; wait: number; to: number }[] = [];
  private from: THREE.Vector2;
  private dir: THREE.Vector2;
  private yaw: number;
  private len = 3.4;
  private r = 0.46;
  private y: Yard;
  private t = 0;
  constructor(y: Yard, model: () => THREE.Object3D, at: [number, number], to: [number, number]) {
    this.y = y;
    this.from = new THREE.Vector2(...at);
    this.dir = new THREE.Vector2(to[0] - at[0], to[1] - at[1]);
    const L = this.dir.length();
    this.dir.divideScalar(L);
    this.yaw = Math.atan2(this.dir.x, this.dir.y);
    [[0.5, 0, 0, L], [-0.45, 0, 0.35, L - 1.6], [0.02, 0.80, 0.1, L - 3.1]].forEach(([s, h, wait, stop]) => { const o = model(); this.group.add(o); this.logs.push({ o, s, v: 0, h, wait, to: stop }); });
    this.pose(0);
  }
  private spot(s: number) { return V(this.from.x + this.dir.x * s, 0, this.from.y + this.dir.y * s); }
  private pose(roll: number) {
    for (const l of this.logs) { const p = this.spot(l.s); l.o.position.set(p.x, this.y.level.land(p.x, p.z) + this.r + l.h, p.z); l.o.rotation.set(0, this.yaw, 0, 'YXZ'); l.o.rotateX(l.s / this.r + roll); }
  }
  release() { if (this.going) return; this.going = true; this.y.snd.crash(this.spot(0)); this.y.noise(this.spot(0), 26); }
  update(dt: number) {
    if (!this.going || this.settled) return;
    this.t += dt;
    let moving = false;
    for (const l of this.logs) {
      if (this.t < l.wait || l.s >= l.to) continue;
      moving = true;
      const a = this.spot(l.s), b = this.spot(l.s + 0.5), slope = this.y.level.land(a.x, a.z) - this.y.level.land(b.x, b.z);
      l.v = Math.min(8.5, Math.max(1.2, l.v + (1.8 + slope * 11) * dt));
      if (l.to - l.s < 2.5) l.v = Math.min(l.v, 1.2 + (l.to - l.s) * 2.4);
      l.h = Math.max(0, l.h - dt * 2.2);
      l.s = Math.min(l.to, l.s + l.v * dt);
      const p = this.spot(l.s), side = V(-this.dir.y, 0, this.dir.x);
      if (l.v > 2) this.y.crush((q) => { const x = q.x - p.x, z = q.z - p.z; return Math.abs(x * side.x + z * side.z) < this.len + 0.2 && Math.abs(x * this.dir.x + z * this.dir.y) < 0.85; });
      if (Math.random() < dt * 14) this.y.fx.puff(p.clone().setY(this.y.level.land(p.x, p.z) + 0.1).addScaledVector(side, (Math.random() - 0.5) * 6), V((Math.random() - 0.5) * 1.5, 0.8, (Math.random() - 0.5) * 1.5), 1.6, 0.2, 1.1, this.y.light(p).multiply(new THREE.Color(0.55, 0.32, 0.2)), 0.5);
      if (Math.random() < dt * 5) this.y.snd.thud(p);
    }
    this.pose(0);
    if (!moving && this.t > 1) {
      this.settled = true;
      for (const l of this.logs) { const p = this.spot(l.s); this.y.level.add({ x: p.x, y: l.o.position.y, z: p.z, hx: this.len, hy: this.r, hz: this.r * 0.9, c: Math.cos(this.yaw), s: Math.sin(this.yaw), mat: 'wood', round: false, off: false, q: 0 }); }
      this.y.level.refit(this.spot(10), 14);
    }
  }
}

/** The giant tree. It tilts slowly, then nothing holds it. */
export class Tree {
  going = false;
  settled = false;
  private a = 0;
  private v = 0;
  private y: Yard;
  private base: THREE.Vector3;
  private dir: THREE.Vector2;
  private axis: THREE.Vector3;
  private set: (q: THREE.Matrix3) => void;
  private creak = 0;
  constructor(y: Yard, flora: Flora, at: [number, number], to: [number, number]) {
    this.y = y;
    this.dir = new THREE.Vector2(to[0] - at[0], to[1] - at[1]).normalize();
    this.base = V(at[0], y.level.land(at[0], at[1]), at[1]);
    this.axis = V(this.dir.y, 0, -this.dir.x);
    this.set = flora.pluck(this.base);
  }
  release() { if (this.going) return; this.going = true; this.v = 0.05; this.y.snd.creak(this.base, 1); this.y.noise(this.base, 30); }
  update(dt: number) {
    if (!this.going || this.settled) return;
    const end = 1.52;
    this.v += Math.sin(Math.max(0.05, this.a)) * 0.62 * dt + 0.03 * dt;
    this.a = Math.min(end, this.a + this.v * dt);
    if ((this.creak -= dt) < 0 && this.a < 0.9) { this.creak = 0.5 + Math.random() * 0.5; this.y.snd.creak(this.base, 0.4 + this.a); }
    const m = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationAxis(this.axis, this.a));
    this.set(m);
    if (this.a < end) return;
    this.settled = true;
    const L = 38, mid = this.base.clone().add(V(this.dir.x * L * 0.5, 0, this.dir.y * L * 0.5)), yaw = Math.atan2(this.dir.x, this.dir.y), lvl = this.y.level;
    this.y.snd.crash(mid);
    this.y.snd.blast(mid, 16);
    this.y.noise(mid, 70);
    this.y.crush((p) => { const x = p.x - this.base.x, z = p.z - this.base.z, u = x * this.dir.x + z * this.dir.y, w = Math.abs(x * this.dir.y - z * this.dir.x); return u > 1 && w < (u > 20 ? 4.6 : 1.7) && u < L; });
    for (let i = 0; i < 46; i++) { const u = 2 + Math.random() * 34, w = (Math.random() - 0.5) * (u > 20 ? 14 : 4), p = V(this.base.x + this.dir.x * u + this.dir.y * w, 0, this.base.z + this.dir.y * u - this.dir.x * w); p.y = lvl.land(p.x, p.z) + 0.3; this.y.fx.puff(p, V((Math.random() - 0.5) * 5, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 5), 2.4 + Math.random() * 2, 0.4, 2.2, this.y.light(p).multiply(new THREE.Color(0.6, 0.42, 0.28)), 0.6, -0.05); }
    for (let u = 3; u < 34; u += 6) { const p = V(this.base.x + this.dir.x * u, 0, this.base.z + this.dir.y * u); lvl.add({ x: p.x, y: lvl.land(p.x, p.z) + 0.7, z: p.z, hx: 0.75, hy: 0.9, hz: 3.1, c: Math.cos(yaw), s: Math.sin(yaw), mat: 'wood', round: false, off: false, q: 0 }); }
    lvl.refit(mid, 24);
    lvl.sun.shadow.needsUpdate = true; // the shade it gave is gone, and a new hole lets the sun in
  }
}

/** A crate on a hook. */
export class Load {
  going = false;
  settled = false;
  private v = 0;
  private y: Yard;
  private load: THREE.Object3D;
  private cable: THREE.Object3D;
  constructor(y: Yard, load: THREE.Object3D, cable: THREE.Object3D, over: [number, number], high: number) {
    this.y = y;
    this.load = load;
    this.cable = cable;
    load.position.set(over[0], high, over[1]);
    load.rotation.set(0, 0, 0);
    cable.position.set(over[0], high + 1.7, over[1]);
    cable.visible = true;
  }
  release() { if (this.going) return; this.going = true; this.cable.visible = false; this.y.snd.locker(); }
  update(dt: number) {
    if (!this.going || this.settled) return;
    const o = this.load, f = this.y.level.ground(o.position.x, o.position.z) + 0.02;
    this.v += 9.8 * dt;
    o.position.y -= this.v * dt;
    if (o.position.y > f) return;
    o.position.y = f;
    o.rotation.set(0.05, 0.5, 0.09);
    this.settled = true;
    this.y.snd.crash(o.position);
    this.y.crush((p) => Math.hypot(p.x - o.position.x, p.z - o.position.z) < 1.2);
    this.y.noise(o.position, 24);
  }
}

/** Grey parrots with red tails: quiet in their cages, then gone over the trees. */
export class Birds {
  mesh: THREE.InstancedMesh;
  free = false;
  private b: { p: THREE.Vector3; v: THREE.Vector3; t: number; wait: number }[] = [];
  private phase: THREE.InstancedBufferAttribute;
  private snd: Sound;
  private cry = 2;
  constructor(cages: [number, number, number][], snd: Sound) {
    this.snd = snd;
    const P: number[] = [], C: number[] = [], K: number[] = [], tri = (a: number[], b: number[], c: number[], col: number[], w = 0) => { for (const p of [a, b, c]) { P.push(...p); C.push(...col); K.push(w); } };
    const grey = [0.16, 0.165, 0.175], light = [0.26, 0.27, 0.28], red = [0.42, 0.02, 0.015], dark = [0.03, 0.03, 0.035];
    // body, head with a hooked beak, tail, and two wings that beat in the shader
    const ring = (z: number, r: number, y = 0) => Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * 6.283) * r, Math.sin((i / 6) * 6.283) * r + y, z]), tube = (a: number[][], b: number[][], col: number[]) => a.forEach((p, i) => { const j = (i + 1) % a.length; tri(p, a[j], b[j], col); tri(p, b[j], b[i], col); });
    const r = [ring(-0.10, 0.020), ring(-0.03, 0.045), ring(0.05, 0.048), ring(0.095, 0.030, 0.012), ring(0.125, 0.034, 0.024), ring(0.155, 0.022, 0.024)];
    for (let i = 0; i < r.length - 1; i++) tube(r[i], r[i + 1], i < 3 ? grey : light);
    tube(r[5], ring(0.172, 0.002, 0.008), dark);
    tri([-0.018, 0, -0.09], [0.018, 0, -0.09], [0.032, -0.004, -0.21], red); tri([-0.018, 0, -0.09], [0.032, -0.004, -0.21], [-0.032, -0.004, -0.21], red);
    for (const s of [-1, 1]) { tri([s * 0.03, 0.02, 0.06], [s * 0.03, 0.02, -0.05], [s * 0.17, 0.02, -0.03], grey, 0.6); tri([s * 0.03, 0.02, 0.06], [s * 0.17, 0.02, -0.03], [s * 0.17, 0.02, 0.055], grey, 0.6); tri([s * 0.17, 0.02, 0.055], [s * 0.17, 0.02, -0.03], [s * 0.31, 0.02, -0.02], dark, 1); }
    const g = new THREE.BufferGeometry(), n = cages.length * 5;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aWing', new THREE.Float32BufferAttribute(K, 1));
    g.computeVertexNormals();
    this.phase = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
    this.phase.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aFlap', this.phase);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, vertexColors: true,
      vertexShader: 'attribute float aWing; attribute vec2 aFlap; varying vec3 c; void main(){ vec3 p = position; float s = sign( p.x ), a = aWing * ( sin( aFlap.x ) * .95 * aFlap.y - 1.25 * ( 1. - aFlap.y ) ), r = abs( p.x ) - .03; if ( aWing > 0. ) { p.x = s * ( .03 + r * cos( a ) * mix( .25, 1., aFlap.y ) ); p.y += r * sin( a ); } vec3 n = normalize( mat3( instanceMatrix ) * normal ); c = color * ( .55 + .75 * abs( n.y ) ) * 1.3; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4( p, 1. ); }',
      fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4( c, 1. ); }',
    }), n);
    this.mesh.frustumCulled = false;
    for (const [x, y, z] of cages) for (let i = 0; i < 5; i++) this.b.push({ p: V(x + (Math.random() - 0.5) * 0.85, y + (i % 2) * 0.42, z + (Math.random() - 0.5) * 0.6), v: V(Math.random() - 0.5, 0, Math.random() - 0.5), t: Math.random() * 9, wait: i * 0.13 + Math.random() * 0.4 + 0.2 });
    this.update(0, V());
  }
  release() { this.free = true; if (this.b[0]) this.snd.parrots(this.b[0].p, true); }
  update(dt: number, eye: THREE.Vector3) {
    if ((this.cry -= dt) < 0 && !this.free && this.b[0]) { this.cry = 4 + Math.random() * 8; if (this.b[0].p.distanceTo(eye) < 45) this.snd.parrots(this.b[Math.floor(Math.random() * this.b.length)].p, false); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    this.b.forEach((b, i) => {
      b.t += dt;
      let fly = 0;
      if (this.free && (b.wait -= dt) < 0) {
        fly = 1;
        if (b.wait > -0.3) b.v.set((Math.random() - 0.5) * 3, 3.4, -4 - Math.random() * 2);
        else { b.v.x += Math.sin(b.t * 1.3 + i) * 3.2 * dt + b.p.x * 0.004 * dt; b.v.z += Math.cos(b.t * 1.1 + i * 2) * 3.2 * dt; b.v.y += (b.p.y < 24 ? 1.5 : -0.4) * dt; b.v.clampLength(5, 9); }
        b.p.addScaledVector(b.v, dt);
      }
      this.phase.setXY(i, b.t * 27 + i, fly);
      q.setFromEuler(new THREE.Euler(fly ? -Math.asin(Math.max(-0.9, Math.min(0.9, b.v.y / (b.v.length() || 1)))) : -0.85, Math.atan2(b.v.x, b.v.z) + (fly ? 0 : Math.sin(b.t * 0.6 + i) * 0.5), 0, 'YXZ'));
      this.mesh.setMatrixAt(i, m.compose(b.p, q, V(1.25, 1.25, 1.25)));
    });
    this.mesh.instanceMatrix.needsUpdate = this.phase.needsUpdate = true;
    if (this.free && this.b.every((b) => b.wait < -26)) this.mesh.visible = false;
  }
}
