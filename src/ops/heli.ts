import * as THREE from 'three';
import type { Level } from './level';

/**
 * The helicopter that fetches him from the roof in Luanda and sets him down in the Maiombe: eleven metres long, five seats, one door slid open.
 * Drawn from curves while playing, so there is nothing to download. Its nose looks along +z, and its skids stand at y = 0.
 */
type N3 = [number, number, number];
const WHITE: N3 = [0.74, 0.75, 0.75], RED: N3 = [0.42, 0.022, 0.018], BLACK: N3 = [0.016, 0.016, 0.018], GOLD: N3 = [0.62, 0.32, 0.022], GREY: N3 = [0.20, 0.21, 0.22], SEAT: N3 = [0.10, 0.062, 0.036], DARK: N3 = [0.03, 0.031, 0.034];
/** What a corner is: 0 paint, 1 glass, 2 cloth and rubber, 3 bare metal. */
type Kind = 0 | 1 | 2 | 3;
class Cast {
  P: number[] = []; N: number[] = []; C: number[] = []; K: number[] = [];
  tri(p: N3[], n: N3[], c: N3, k: Kind) { for (let i = 0; i < 3; i++) { this.P.push(...p[i]); this.N.push(...n[i]); this.C.push(...c); this.K.push(k); } }
  quad(p: N3[], n: N3[], c: N3, k: Kind) { this.tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], c, k); this.tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], c, k); }
  mesh(g: THREE.BufferGeometry, m: THREE.Matrix4, c: N3, k: Kind) { const q = (g.index ? g.toNonIndexed() : g).applyMatrix4(m), p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(...c); this.K.push(k); } }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: N3, k: Kind = 0, r: N3 = [0, 0, 0]) { this.mesh(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(x, y, z), c, k); }
  rod(a: N3, b: N3, r: number, c: N3, k: Kind = 3, r1 = r, n = 10) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); this.mesh(new THREE.CylinderGeometry(r1, r, l, n), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), c, k); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 1)); return g; }
}
/** Along the hull: z, half the width, bottom, top. */
const HULL: [number, number, number, number][] = [[3.55, 0.03, 1.02, 1.08], [3.42, 0.30, 0.82, 1.32], [3.1, 0.58, 0.66, 1.58], [2.6, 0.82, 0.55, 1.88], [2.0, 0.96, 0.50, 2.18], [1.3, 1.02, 0.48, 2.36], [0.4, 1.03, 0.48, 2.42], [-0.6, 1.02, 0.50, 2.42], [-1.3, 0.94, 0.62, 2.40], [-1.9, 0.72, 0.90, 2.34], [-2.5, 0.44, 1.30, 2.24], [-3.1, 0.27, 1.55, 2.14], [-4.6, 0.21, 1.66, 2.06], [-6.4, 0.15, 1.76, 2.04], [-7.3, 0.11, 1.80, 2.02]];
function hull(c: Cast) {
  const M = 44, near = (z: number) => { let i = 0; while (i < HULL.length - 2 && HULL[i + 1][0] > z) i++; const a = HULL[i], b = HULL[i + 1], k = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0]))), q = k * k * (3 - 2 * k) * 0.35 + k * 0.65; return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * q); };
  const at = (z: number, i: number, s = 1): N3 => { const [w, lo, hi] = near(z), a = (i / M) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), e = z > 2.6 ? 1 : 0.72, f = (v: number) => Math.sign(v) * Math.abs(v) ** e; return [f(x) * w * s, (lo + hi) / 2 + (f(y) * (hi - lo) * s) / 2, z]; };
  const norm = (z: number, i: number): N3 => { const p = at(z, i), u = at(z, i + 0.5), v = at(z - 0.06, i), a = new THREE.Vector3(u[0] - p[0], u[1] - p[1], u[2] - p[2]), b = new THREE.Vector3(v[0] - p[0], v[1] - p[1], v[2] - p[2]); const n = a.cross(b).normalize(); return [n.x, n.y, n.z]; };
  const Z: number[] = []; for (let z = 3.55; z > -2.2; z -= 0.115) Z.push(z); for (let z = -2.2; z > -7.3; z -= 0.42) Z.push(z); Z.push(-7.3);
  for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i < M; i++) {
    const z0 = Z[j], z1 = Z[j + 1], z = (z0 + z1) / 2, p = at(z, i + 0.5), y = p[1], x = p[0], side = Math.abs(x) > 0.42;
    // the door on the left is slid back: there is a hole, and a cabin behind it
    if (x > 0.5 && z < 1.12 && z > -0.42 && y > 0.66 && y < 2.12) continue;
    const post = Math.abs(z - 1.22) < 0.08 || Math.abs(z + 0.5) < 0.07 || Math.abs(x) < 0.035;
    const glass = !post && ((z > 1.25 && z < 3.28 && y > 1.22 + Math.max(0, z - 2.2) * 0.02 && (z > 1.7 || side) && y < 2.26) || (z > 1.6 && z < 2.7 && y < 0.98 && y > 0.66 && side) || (side && z < 1.14 && z > -1.0 && y > 1.38 && y < 2.10));
    // white above, a band in the colours of the cloth, black below
    const t = y - (0.98 + Math.max(0, -z - 0.8) * 0.26), tooth = Math.abs(((z * 2.2) % 1 + 1) % 1 - 0.5) * 0.22;
    const paint: N3 = glass ? DARK : z < -6.7 ? RED : t < -0.02 ? BLACK : t < 0.05 + tooth ? GOLD : t < 0.24 ? RED : t < 0.28 ? BLACK : WHITE;
    c.quad([at(z0, i), at(z1, i), at(z1, i + 1), at(z0, i + 1)].map((v) => v) as N3[], [norm(z0, i), norm(z1, i), norm(z1, i + 1), norm(z0, i + 1)], paint, glass ? 1 : 0);
  }
}
function body() {
  const c = new Cast(); hull(c);
  // the cabin: floor, back wall, seats
  c.box(1.8, 0.05, 2.9, 0, 0.66, 0.8, GREY, 2); c.box(1.8, 1.5, 0.05, 0, 1.4, -0.62, DARK, 2); c.box(1.75, 0.04, 2.6, 0, 2.24, 0.5, GREY, 2);
  for (const x of [-0.56, 0, 0.56]) { c.box(0.5, 0.12, 0.5, x, 0.98, -0.25, SEAT, 2); c.box(0.5, 0.72, 0.12, x, 1.36, -0.52, SEAT, 2, [0.12, 0, 0]); c.box(0.5, 0.26, 0.42, x, 0.80, -0.25, DARK, 2); }
  for (const x of [-0.45, 0.45]) { c.box(0.48, 0.12, 0.5, x, 0.98, 1.55, SEAT, 2); c.box(0.48, 0.8, 0.12, x, 1.40, 1.26, SEAT, 2, [0.12, 0, 0]); c.rod([x, 0.7, 2.02], [x, 1.2, 1.92], 0.02, DARK, 2); }
  c.box(1.1, 0.34, 0.22, 0, 1.12, 2.45, DARK, 2);
  // the one who flies, in his seat on the right: helmet, shoulders, arms
  { const x = -0.45; c.mesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.Matrix4().makeTranslation(x, 1.80, 1.52), WHITE, 0); c.box(0.22, 0.10, 0.06, x, 1.79, 1.65, DARK, 1); c.box(0.42, 0.52, 0.24, x, 1.36, 1.46, [0.03, 0.045, 0.07], 2); for (const s of [-1, 1]) { c.rod([x + s * 0.2, 1.52, 1.5], [x + s * 0.2, 1.24, 1.72], 0.05, [0.03, 0.045, 0.07], 2); c.rod([x + s * 0.2, 1.24, 1.72], [x + s * 0.05, 1.2, 1.94], 0.042, [0.11, 0.06, 0.035], 2); } }
  // the door, slid back along the side
  c.box(0.05, 1.42, 1.44, 1.10, 1.40, -1.15, WHITE, 0); c.box(0.055, 0.62, 1.05, 1.105, 1.72, -1.15, DARK, 1); c.box(0.056, 0.15, 1.44, 1.105, 1.06, -1.15, RED, 0); c.box(0.05, 0.03, 2.3, 1.05, 2.14, -0.6, GREY, 3); c.box(0.03, 0.03, 0.18, 1.15, 1.35, -0.6, GREY, 3);
  // engine and exhaust, mast
  c.mesh(new THREE.SphereGeometry(1, 18, 10), new THREE.Matrix4().compose(new THREE.Vector3(0, 2.38, -0.55), new THREE.Quaternion(), new THREE.Vector3(0.62, 0.42, 1.55)), WHITE, 0);
  for (const s of [-1, 1]) { c.rod([s * 0.32, 2.52, -1.5], [s * 0.42, 2.62, -2.05], 0.12, GREY, 3, 0.14, 12); c.box(0.02, 0.18, 0.5, s * 0.60, 2.50, -0.1, BLACK, 2); }
  c.rod([0, 2.6, -0.1], [0, 3.12, -0.1], 0.09, GREY, 3, 0.07, 12); c.rod([0, 2.9, -0.1], [0, 2.95, -0.1], 0.22, GREY, 3, 0.22, 14);
  // skids
  for (const s of [-1, 1]) {
    c.rod([s * 1.12, 0.05, 2.35], [s * 1.12, 0.05, -1.75], 0.05, GREY, 3); c.rod([s * 1.12, 0.05, 2.35], [s * 1.12, 0.32, 2.85], 0.05, GREY, 3, 0.03);
    for (const z of [1.45, -0.95]) { c.rod([s * 0.62, 0.56, z], [s * 1.12, 0.07, z], 0.045, GREY, 3); }
    c.box(0.22, 0.03, 1.5, s * 1.22, 0.34, 0.35, DARK, 2); c.rod([s * 1.22, 0.34, 0.9], [s * 1.0, 0.62, 0.9], 0.02, GREY, 3); c.rod([s * 1.22, 0.34, -0.2], [s * 1.0, 0.62, -0.2], 0.02, GREY, 3);
    // the small wings of the tail
    c.box(1.05, 0.035, 0.42, s * 0.66, 1.95, -5.95, WHITE, 0); c.box(0.03, 0.55, 0.46, s * 1.18, 1.98, -5.98, RED, 0);
  }
  // fin
  { const f: [number, number][] = [[-6.55, 2.0], [-7.25, 3.05], [-7.72, 3.05], [-7.42, 1.86], [-7.55, 1.18], [-7.25, 1.18], [-6.75, 1.8]], sh = new THREE.Shape(f.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); c.mesh(g, new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.035)), RED, 0); c.rod([0.05, 2.35, -7.32], [0.28, 2.35, -7.32], 0.05, GREY, 3); }
  c.mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.Matrix4().makeTranslation(0, 0.52, 2.3), BLACK, 1);
  return c.geometry();
}
function blades(r: number, n: number, w: number) { const c = new Cast(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, m = new THREE.Matrix4().makeRotationY(a); for (const [r0, r1, col] of [[0.18, 0.7, GREY], [0.7, r * 0.93, BLACK], [r * 0.93, r, GOLD]] as [number, number, N3][]) c.mesh(new THREE.BoxGeometry(r1 - r0, 0.03, r0 < 0.3 ? w * 0.5 : w), m.clone().multiply(new THREE.Matrix4().makeTranslation((r0 + r1) / 2, 0, 0)), col, 2); } c.mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 12), new THREE.Matrix4(), GREY, 3); return c.geometry(); }

const VERT = 'attribute vec3 color; attribute float aK; varying vec3 vC, vN, vE; varying float vK; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vN = mat3( modelMatrix ) * normal; vC = color; vK = aK; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `uniform vec3 uSky, uSun, uSunE; varying vec3 vC, vN, vE; varying float vK;
  vec3 heaven( vec3 r ) { float t = max( dot( r, uSun ), 0. ); vec3 k = mix( uSky * vec3( 1.35, 1.2, 1.05 ), uSky * vec3( .58, .80, 1.10 ), smoothstep( 0., .6, r.y ) ); k = mix( uSky * vec3( .30, .28, .25 ) + uSunE * .02, k, smoothstep( -.08, .05, r.y ) ); return k + uSunE * ( pow( t, 240. ) * 1.6 + pow( t, 18. ) * .05 ); }
  void main() { vec3 n = normalize( vN ), v = normalize( vE ); if ( dot( n, v ) < 0. ) n = -n; float sun = max( dot( n, uSun ), 0. ), f = pow( 1. - max( dot( n, v ), 0. ), 5. );
    vec3 l = uSky * mix( .42, 1.02, n.y * .5 + .5 ) + uSunE * .3183 * sun, c = vC * l; float g = vK < .5 ? .05 + .75 * f : vK < 1.5 ? .12 + .85 * f : vK < 2.5 ? .015 * f : .22 + .5 * f;
    c = c * ( 1. - g ) + heaven( reflect( -v, n ) ) * g; gl_FragColor = vec4( c, 1. ); }`;
const DISC = `uniform vec3 uSky; uniform float uK, uT; varying vec2 q; void main() { float r = length( q ), a = atan( q.y, q.x ); if ( r > 1. || r < .04 ) discard; float s = .5 + .5 * cos( a * 4. + uT * 9. ); gl_FragColor = vec4( mix( vec3( .02 ), vec3( .75, .4, .05 ), smoothstep( .925, .935, r ) * step( r, .995 ) ) * uSky, uK * ( .10 + .22 * pow( s, 6. ) ) * smoothstep( 1., .97, r ) ); }`;

export class Heli {
  readonly group = new THREE.Group();
  /** How fast it turns, 0..1; what it is on its way to. */
  spin = 0; want = 0;
  private main: THREE.Mesh; private tail: THREE.Mesh; private discs: THREE.Mesh[] = []; private u: Record<string, { value: unknown }>; private a = 0; private t = 0; private lamps: THREE.Sprite[] = [];
  constructor(level: Level) {
    const d = level.data;
    this.u = { uSky: { value: new THREE.Vector3().fromArray(d.sky) }, uSun: { value: level.sunDir }, uSunE: { value: new THREE.Vector3().fromArray(d.sunE) }, uK: { value: 0 }, uT: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u as never, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
    this.main = new THREE.Mesh(blades(4.9, 4, 0.27), m); this.main.position.set(0, 3.14, -0.1); this.tail = new THREE.Mesh(blades(0.78, 4, 0.12), m); const hub = new THREE.Group(); hub.position.set(0.28, 2.35, -7.32); hub.rotation.z = Math.PI / 2; hub.add(this.tail);
    this.group.add(new THREE.Mesh(body(), m), this.main, hub);
    for (const [r, p] of [[4.9, this.main], [0.78, this.tail]] as [number, THREE.Mesh][]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u as never, vertexShader: `varying vec2 q; void main() { q = position.xz / ${r.toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`, fragmentShader: DISC }));
      o.renderOrder = 13; if (p === this.main) { o.position.copy(p.position); this.group.add(o); } else hub.add(o); this.discs.push(o);
    }
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!, q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.25, '#fff8'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 32, 32);
    const map = new THREE.CanvasTexture(c);
    for (const [x, y, z, r, gr, b] of [[0, 3.1, -7.5, 6, 6, 6], [0, 0.42, 0.3, 8, 0.5, 0.3], [-1.25, 1.95, -5.95, 6, 0.3, 0.2], [1.25, 1.95, -5.95, 0.3, 5, 0.8]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(r, gr, b) })); s.position.set(x, y, z); s.scale.setScalar(0.5); s.renderOrder = 14; this.lamps.push(s); this.group.add(s); }
    this.group.traverse((o) => { o.frustumCulled = false; });
  }
  update(dt: number) {
    this.t += dt; this.spin += Math.max(-dt * 0.14, Math.min(dt * 0.22, this.want - this.spin));
    this.a += this.spin * 27 * dt; this.main.rotation.y = this.a; this.tail.rotation.y = this.a * 3.1;
    const k = Math.min(1, Math.max(0, (this.spin - 0.35) / 0.5)); this.u.uK.value = k; this.u.uT.value = this.t; for (const d of this.discs) d.visible = k > 0.01; this.main.visible = this.tail.visible = true;
    this.lamps.forEach((l, i) => { l.visible = i > 1 || (this.t * (i ? 0.8 : 1.1)) % 1 < 0.13; });
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Sprite).isSprite) { if (m.isMesh) m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.group.removeFromParent(); }
}
