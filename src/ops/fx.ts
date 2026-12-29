import * as THREE from 'three';
import type { Level } from './level';
import { plainMaterial } from './surface';

const PUFFS = 320, HOLES = 120, SHELLS = 28, SCARS = 10;
interface Puff { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; r0: number; r1: number; c: THREE.Color; a: number; g: number }
interface Shell { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; rest: boolean; t: number; thrown: boolean }

const canvas = (n: number, f: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export class Fx {
  group = new THREE.Group();
  light = new THREE.PointLight(0xffb066, 0, 14, 2);
  onShell?: (p: THREE.Vector3, thrown: boolean) => void;
  private puffs: Puff[] = [];
  private pt: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private holes: THREE.InstancedMesh;
  private hi = 0;
  private shells: Shell[] = [];
  private scars: THREE.InstancedMesh;
  private ci = 0;
  private si = 0;
  private sm: THREE.InstancedMesh;
  private flashes: { m: THREE.Mesh; t: number }[] = [];
  private tracers: { m: THREE.Mesh; t: number }[] = [];
  private flashMat: THREE.MeshBasicMaterial;

  level: Level;
  constructor(level: Level, shellMat: THREE.MeshStandardMaterial) {
    this.level = level;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.PlaneGeometry(2, 2).attributes.position);
    g.setIndex([0, 2, 1, 2, 3, 1]);
    for (const [n, k] of [['at', 3], ['col', 4], ['sz', 2]] as [string, number][]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
    g.instanceCount = 0;
    this.pt = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: puffs() } },
      vertexShader: 'attribute vec3 at; attribute vec4 col; attribute vec2 sz; varying vec4 c; varying vec2 u; varying vec4 k; void main(){ c = col; u = position.xy * .5 + .5; k = vec4( equal( ivec4( int( sz.y * 4. ) ), ivec4( 0, 1, 2, 3 ) ) ); vec4 p = modelViewMatrix * vec4( at, 1. ); p.xy += position.xy * min( sz.x, max( -p.z, .02 ) ); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform sampler2D t; varying vec4 c; varying vec2 u; varying vec4 k; void main(){ gl_FragColor = vec4( c.rgb, c.a * dot( texture2D( t, u ), k ) ); }',
    }));
    this.pt.frustumCulled = false;
    const hole = canvas(64, (c) => {
      c.clearRect(0, 0, 64, 64);
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, r = 8 + Math.random() * 15; c.fillStyle = `rgba(${150 + Math.random() * 50},${142 + Math.random() * 40},${125 + Math.random() * 30},.5)`; c.beginPath(); c.arc(32 + Math.cos(a) * r * 0.6, 32 + Math.sin(a) * r * 0.6, 3 + Math.random() * 6, 0, 7); c.fill(); }
      const d = c.createRadialGradient(32, 32, 2, 32, 32, 13);
      d.addColorStop(0, 'rgba(5,5,5,1)'); d.addColorStop(0.5, 'rgba(12,11,10,.95)'); d.addColorStop(1, 'rgba(30,28,25,0)');
      c.fillStyle = d; c.fillRect(0, 0, 64, 64);
    });
    this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.075), plainMaterial(new THREE.MeshStandardMaterial({ map: hole, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, emissive: 0xffffff, emissiveMap: hole, emissiveIntensity: 0.25 })), HOLES);
    this.holes.receiveShadow = true;
    const scar = canvas(128, (c) => {
      const d = c.createRadialGradient(64, 64, 4, 64, 64, 62);
      d.addColorStop(0, 'rgba(8,7,6,.95)'); d.addColorStop(0.35, 'rgba(14,12,10,.8)'); d.addColorStop(1, 'rgba(20,18,15,0)');
      c.fillStyle = d; c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = 20 + Math.random() * 40; c.strokeStyle = `rgba(10,9,8,${0.15 + Math.random() * 0.4})`; c.lineWidth = 0.6 + Math.random() * 2; c.beginPath(); c.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); c.stroke(); }
    });
    this.scars = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: scar, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), SCARS);
    this.scars.frustumCulled = false;
    this.group.add(this.scars);
    this.sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0036, 0.0040, 0.030, 8), plainMaterial(shellMat), SHELLS);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < HOLES; i++) this.holes.setMatrixAt(i, zero);
    for (let i = 0; i < SHELLS; i++) this.sm.setMatrixAt(i, zero);
    for (let i = 0; i < SCARS; i++) this.scars.setMatrixAt(i, zero);
    this.holes.frustumCulled = this.sm.frustumCulled = false;
    const fl = canvas(128, (c) => {
      c.translate(64, 64);
      for (let i = 0; i < 9; i++) { c.rotate((Math.PI * 2) / 9 + Math.random() * 0.4); const l = 28 + Math.random() * 34; const d = c.createLinearGradient(0, 0, l, 0); d.addColorStop(0, 'rgba(255,235,190,.9)'); d.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = d; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(l * 0.6, -5, l, 0); c.quadraticCurveTo(l * 0.6, 5, 0, 7); c.fill(); }
      const d = c.createRadialGradient(0, 0, 0, 0, 0, 30); d.addColorStop(0, 'rgba(255,250,235,1)'); d.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = d; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill();
    });
    this.flashMat = new THREE.MeshBasicMaterial({ map: fl, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    this.flashMat.color.setScalar(22);
    this.group.add(this.pt, this.holes, this.sm, this.light);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.flashMat);
      m.visible = false;
      this.group.add(m);
      this.flashes.push({ m, t: 0 });
      const mt = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      mt.color.setRGB(26, 14, 5);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.002, 1, 5).rotateX(Math.PI / 2), mt);
      tr.visible = false;
      this.group.add(tr);
      this.tracers.push({ m: tr, t: 0 });
    }
  }

  puff(p: THREE.Vector3, v: THREE.Vector3, life: number, r0: number, r1: number, c: THREE.Color, a: number, g = 0) {
    if (this.puffs.length >= PUFFS) this.puffs.shift();
    this.puffs.push({ p: p.clone(), v: v.clone(), t: 0, life, r0, r1, c, a, g });
  }

  flash(p: THREE.Vector3, cam: THREE.Vector3, size: number, power: number) {
    const f = this.flashes.reduce((a, b) => (a.t < b.t ? a : b));
    f.t = 0.035;
    f.m.position.copy(p);
    f.m.lookAt(cam);
    f.m.rotateZ(Math.random() * 6.3);
    f.m.scale.setScalar(size * (0.8 + Math.random() * 0.4));
    f.m.visible = true;
    this.light.position.copy(p);
    this.light.intensity = power;
  }

  tracer(a: THREE.Vector3, b: THREE.Vector3) {
    const t = this.tracers.reduce((x, y) => (x.t < y.t ? x : y));
    t.t = 0.04;
    t.m.position.copy(a).lerp(b, 0.5);
    t.m.lookAt(b);
    t.m.scale.set(1, 1, a.distanceTo(b));
    t.m.visible = true;
  }

  /** A bullet hits something. `k` is how hard. */
  impact(p: THREE.Vector3, n: THREE.Vector3, mat: string, amb: THREE.Color, k = 1, mark = true) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 6.3));
    const s = (mat === 'metal' ? 0.55 : mat === 'fabric' || mat === 'card' ? 0.5 : 0.8 + Math.random() * 0.5) * (0.7 + 0.35 * k);
    if (mark) {
    this.holes.setMatrixAt(this.hi, new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.002), q, new THREE.Vector3(s, s, s)));
    this.holes.instanceMatrix.needsUpdate = true;
    this.holes.count = Math.max(this.holes.count, this.hi + 1);
    this.hi = (this.hi + 1) % HOLES;
    }
    const tint: Record<string, [number, number, number]> = { wood: [0.35, 0.22, 0.13], card: [0.5, 0.36, 0.2], fabric: [0.3, 0.3, 0.32], metal: [0.35, 0.35, 0.35], leaves: [0.10, 0.16, 0.05] };
    const c = amb.clone().multiply(new THREE.Color(...(tint[mat] ?? [0.75, 0.72, 0.66])));
    // a jet of dust straight out, then a cloud that hangs
    for (let i = 0; i < 3 + 2 * k; i++) this.puff(p, n.clone().multiplyScalar(1.5 + Math.random() * 3.2 * k).add(this.rnd(0.5)), 0.35 + Math.random() * 0.4, 0.03, 0.22 + Math.random() * 0.22 * k, c, 0.5);
    for (let i = 0; i < 2 + k; i++) this.puff(p, n.clone().multiplyScalar(0.4 + Math.random() * 0.8).add(this.rnd(0.35)), 1.1 + Math.random() * 1.4, 0.05, 0.34 + Math.random() * 0.36 * k, c, 0.30);
    for (let i = 0; i < 6 + 5 * k; i++) this.puff(p, n.clone().multiplyScalar(1 + Math.random() * 4.5 * k).add(this.rnd(2)), 0.65, 0.010 + Math.random() * 0.010, 0.008, c.clone().multiplyScalar(0.7), 1, 9);
    if (mat === 'metal') for (let i = 0; i < 12; i++) this.puff(p, n.clone().multiplyScalar(2 + Math.random() * 6).add(this.rnd(3.6)), 0.16 + Math.random() * 0.22, 0.010, 0.004, new THREE.Color(46, 22, 6), 1, 9);
  }

  blood(p: THREE.Vector3, d: THREE.Vector3, amb: THREE.Color) {
    const c = amb.clone().multiply(new THREE.Color(0.20, 0.012, 0.010));
    for (let i = 0; i < 8; i++) this.puff(p, d.clone().multiplyScalar(0.6 + Math.random() * 2.6).add(this.rnd(0.6)), 0.28 + Math.random() * 0.25, 0.03, 0.14 + Math.random() * 0.14, c, 0.55, 2);
    for (let i = 0; i < 8; i++) this.puff(p, d.clone().multiplyScalar(1 + Math.random() * 4).add(this.rnd(1.2)), 0.6, 0.010, 0.007, c, 1, 9);
  }

  smoke(p: THREE.Vector3, d: THREE.Vector3, amb: THREE.Color, k = 1) {
    this.puff(p, d.clone().multiplyScalar(0.9).add(this.rnd(0.12)), 0.8, 0.02, 0.24, amb.clone().multiplyScalar(0.55), 0.13, -0.3);
    for (let i = 0; i < 2 * k; i++) this.puff(p, d.clone().multiplyScalar(2 + Math.random() * 4).add(this.rnd(0.35)), 0.30 + Math.random() * 0.5, 0.03, 0.16 + 0.16 * k * Math.random(), amb.clone().multiplyScalar(0.7), 0.16, -0.2);
  }

  /** Pressure, fire, dirt and a black mark. */
  blast(p: THREE.Vector3, amb: THREE.Color, floor: number) {
    const up = new THREE.Vector3(0, 1, 0), dust = amb.clone().multiply(new THREE.Color(0.55, 0.50, 0.44)), dark = amb.clone().multiplyScalar(0.12);
    for (let i = 0; i < 4; i++) this.puff(p, this.rnd(1.4).add(up), 0.10 + Math.random() * 0.07, 0.25, 0.9 + Math.random() * 0.5, new THREE.Color(34, 16, 5), 0.9);
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3, s = 3 + Math.random() * 6; this.puff(p, new THREE.Vector3(Math.cos(a) * s, 0.6 + Math.random() * 3, Math.sin(a) * s), 1.4 + Math.random() * 1.8, 0.18, 0.9 + Math.random() * 0.8, Math.random() < 0.35 ? dark : dust, 0.55, -0.1); }
    for (let i = 0; i < 46; i++) this.puff(p, this.rnd(6).setY(1.5 + Math.random() * 7), 1.1, 0.014 + Math.random() * 0.02, 0.012, dark, 1, 9);
    for (let i = 0; i < 26; i++) this.puff(p, this.rnd(8).setY(Math.random() * 6), 0.25 + Math.random() * 0.35, 0.014, 0.004, new THREE.Color(60, 26, 6), 1, 9);
    this.light.position.copy(p).setY(p.y + 0.4);
    this.light.intensity = 420;
    if (p.y - floor < 0.7) {
      this.scars.setMatrixAt(this.ci, new THREE.Matrix4().compose(new THREE.Vector3(p.x, floor + 0.004, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.random() * 6.3)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + Math.random() * 0.4)));
      this.scars.instanceMatrix.needsUpdate = true;
      this.scars.count = Math.max(this.scars.count, this.ci + 1);
      this.ci = (this.ci + 1) % SCARS;
    }
  }

  shell(p: THREE.Vector3, v: THREE.Vector3, q: THREE.Quaternion, thrown = false) {
    this.shells[this.si] = { p: p.clone(), v: v.clone(), q: q.clone(), w: this.rnd(30), rest: false, t: 0, thrown };
    this.si = (this.si + 1) % SHELLS;
  }

  /** Nothing of the last round stays behind. */
  clear() {
    this.puffs.length = this.shells.length = this.hi = this.si = this.ci = this.holes.count = this.scars.count = 0;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < HOLES; i++) this.holes.setMatrixAt(i, zero);
    for (let i = 0; i < SHELLS; i++) this.sm.setMatrixAt(i, zero);
    for (let i = 0; i < SCARS; i++) this.scars.setMatrixAt(i, zero);
    this.holes.instanceMatrix.needsUpdate = this.sm.instanceMatrix.needsUpdate = this.scars.instanceMatrix.needsUpdate = true;
  }
  reflect(env: THREE.Texture) { (this.sm.material as THREE.MeshStandardMaterial).envMap = env; }

  private rnd(k: number) { return new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k * 2); }

  private drops: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> | null = null;
  /** Streaks around the camera, everywhere but under the given roofs. */
  rain(roofs: number[][] | null) {
    if (roofs && !this.drops) {
      const N = 700, g = new THREE.InstancedBufferGeometry(), at = new Float32Array(N * 4);
      for (let i = 0; i < at.length; i++) at[i] = Math.random();
      g.setAttribute('position', new THREE.PlaneGeometry(1, 1).attributes.position);
      g.setIndex([0, 2, 1, 2, 3, 1]);
      g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
      g.instanceCount = N;
      this.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { eye: { value: new THREE.Vector3() }, time: { value: 0 }, roof: { value: Array.from({ length: 4 }, () => new THREE.Vector4(1e4, 1e4, 1e4, 1e4)) }, lit: { value: 1 } },
        vertexShader: `attribute vec4 at; uniform vec3 eye; uniform float time; uniform vec4 roof[ 4 ]; varying float a; varying float v;
          void main(){ vec3 B = vec3( 15., 8., 15. ), w = vec3( -.9, -10.5 - 3. * at.w, .5 );
            vec3 p = mod( at.xyz * B + w * time - eye, B ) - B * .5 + eye; p.y += .6; float k = step( 0., p.y );
            for ( int i = 0; i < 4; i++ ) if ( p.x > roof[ i ].x && p.x < roof[ i ].y && p.z > roof[ i ].z && p.z < roof[ i ].w ) k = 0.;
            vec3 d = normalize( w ), to = p - eye; float l = length( to ); vec3 s = normalize( cross( d, to ) );
            a = k * smoothstep( .5, 1.6, l ) * smoothstep( 7.5, 4., l ); v = position.y + .5;
            gl_Position = projectionMatrix * viewMatrix * vec4( p + s * position.x * ( .0022 + .0010 * l ) + d * position.y * .34, 1. ); }`,
        fragmentShader: 'uniform float lit; varying float a, v; void main(){ gl_FragColor = vec4( vec3( .30, .34, .40 ) * lit, a * .30 * sin( v * 3.14 ) ); }',
      }));
      this.drops.frustumCulled = false;
      this.drops.renderOrder = 20;
      this.group.add(this.drops);
    }
    if (!this.drops) return;
    this.drops.visible = !!roofs;
    roofs?.forEach((r, i) => this.drops!.material.uniforms.roof.value[i].set(r[0], r[1], r[2], r[3]));
  }

  update(dt: number, eye: THREE.Vector3) {
    if (this.drops?.visible) { const u = this.drops.material.uniforms; u.time.value = (u.time.value + dt) % 600; u.eye.value.copy(eye); u.lit.value = this.level.powered ? 1 : 0.25; }
    const g = this.pt.geometry, { at: P, col: C, sz: S } = g.attributes;
    this.puffs = this.puffs.filter((q) => (q.t += dt) < q.life);
    this.puffs.forEach((q, i) => {
      const k = q.t / q.life;
      q.v.multiplyScalar(Math.exp(-dt * (q.g > 5 ? 0.6 : 3.4)));
      q.v.y -= q.g * dt;
      q.p.addScaledVector(q.v, dt);
      if (q.v.y < 0) { const f = this.level.ground(q.p.x, q.p.z) + 0.01; if (q.p.y < f) { q.p.y = f; q.v.set(0, 0, 0); } }
      P.setXYZ(i, q.p.x, q.p.y, q.p.z);
      // thick smoke holds together until its last moments
      C.setXYZW(i, q.c.r, q.c.g, q.c.b, q.a * (q.a > 0.99 && q.r1 > 1 ? 1 - k * k * k : 1 - k) * Math.min(1, k * 14));
      S.setXY(i, q.r0 + (q.r1 - q.r0) * Math.sqrt(k), (q.r1 * 91.7) % 1);
    });
    g.instanceCount = this.puffs.length;
    if (this.puffs.length) P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
    this.light.intensity *= Math.exp(-dt * 45);
    if (this.light.intensity < 0.05) this.light.intensity = 0;
    for (const f of [...this.flashes, ...this.tracers]) if (f.m.visible && (f.t -= dt) <= 0) f.m.visible = false;
    let dirty = false;
    this.shells.forEach((s, i) => {
      if (s.rest) return;
      dirty = true;
      s.t += dt;
      s.v.y -= 9.8 * dt;
      s.p.addScaledVector(s.v, dt);
      const l = s.w.length();
      s.q.premultiply(new THREE.Quaternion().setFromAxisAngle(s.w.clone().divideScalar(l || 1), l * dt));
      const before = s.p.clone();
      this.level.resolve(s.p, 0.02, s.p.y, s.p.y + 0.02);
      if (before.distanceToSquared(s.p) > 1e-6) { s.v.x *= -0.3; s.v.z *= -0.3; }
      const low = this.level.ground(s.p.x, s.p.z) + 0.006;
      if (s.p.y < low) {
        s.p.y = low;
        if (Math.abs(s.v.y) > 1) this.onShell?.(s.p, s.thrown);
        s.thrown = false; // only the first bounce makes people look
        s.v.set(s.v.x * 0.55, -s.v.y * 0.35, s.v.z * 0.55);
        s.w.multiplyScalar(0.5);
        if (s.v.length() < 0.25) { s.rest = true; const up = new THREE.Vector3(0, 1, 0).applyQuaternion(s.q); s.q.premultiply(new THREE.Quaternion().setFromUnitVectors(up, up.clone().setY(0).normalize())); }
      }
      this.sm.setMatrixAt(i, new THREE.Matrix4().compose(s.p, s.q, new THREE.Vector3(1, 1, 1)));
    });
    if (dirty) this.sm.instanceMatrix.needsUpdate = true;
    // nothing to show, nothing to ask the card for
    this.sm.count = this.shells.length;
    for (const m of [this.sm, this.holes, this.scars]) m.visible = m.count > 0;
    this.pt.visible = this.puffs.length > 0;
  }
}

/** Four torn puffs, one per channel, drawn once instead of from noise at every pixel. */
function puffs() {
  const n = 128, d = new Uint8Array(n * n * 4);
  const h = (x: number, y: number, s: number) => { const v = Math.sin(x * 12.9 + y * 78.2 + s * 37.7) * 43758.5; return v - Math.floor(v); };
  const v = (x: number, y: number, s: number) => {
    const i = Math.floor(x), j = Math.floor(y), S = (t: number) => t * t * (3 - 2 * t), a = S(x - i), b = S(y - j);
    return (h(i, j, s) * (1 - a) + h(i + 1, j, s) * a) * (1 - b) + (h(i, j + 1, s) * (1 - a) + h(i + 1, j + 1, s) * a) * b;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const p = (x / (n - 1)) * 2 - 1, q = (y / (n - 1)) * 2 - 1, k = v(p * 2.4 + 9, q * 2.4 + 9, c) * 0.65 + v(p * 5 + 20, q * 5 + 20, c + 5) * 0.35;
    const r = Math.hypot(p, q);
    d[(y * n + x) * 4 + c] = 255 * (1 - THREE.MathUtils.smoothstep(r + (k - 0.5) * 0.9, 0.15, 1)) * (1 - THREE.MathUtils.smoothstep(r, 0.8, 1));
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
