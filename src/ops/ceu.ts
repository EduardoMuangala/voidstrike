import * as THREE from 'three';
import type { Level } from './level';
import type { Sound } from './sound';

/** What moves over the roofs: airliners on their way in and out, a helicopter along the bay, birds that keep together. Drawn from a few hundred triangles, nothing to download. */
interface Habit { /** Direction in which the planes go. */ way: number; low: number; heli?: [number, number, number, number]; flocks: { at: [number, number, number]; r: number; n: number; pink?: boolean }[] }
const HABITS: Record<string, Habit> = {
  maianga: { way: 0.5, low: 190, flocks: [{ at: [10, 42, -60], r: 60, n: 14 }] },
  saopaulo: { way: -0.4, low: 210, flocks: [{ at: [0, 40, -50], r: 55, n: 12 }] },
  rangel: { way: 0.3, low: 170, flocks: [] },
  baia: { way: 1.35, low: 240, heli: [0, 62, 150, 190], flocks: [{ at: [20, 16, 60], r: 48, n: 16 }, { at: [-60, 34, 110], r: 70, n: 14, pink: true }] },
  luanda: { way: 1.2, low: 230, heli: [0, 66, 160, 200], flocks: [] },
  ilha: { way: 1.2, low: 230, heli: [0, 66, 160, 200], flocks: [] },
  mussulo: { way: 0.9, low: 260, flocks: [] },
  porto: { way: 1.4, low: 230, heli: [0, 70, 170, 190], flocks: [{ at: [10, 24, 90], r: 60, n: 18, pink: true }] },
  leba: { way: 0.7, low: 420, flocks: [{ at: [0, 40, -40], r: 70, n: 9 }] },
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Collects triangles with a colour and a number that says what they do: 1 turns, 2 beats. */
class Mould {
  P: number[] = []; C: number[] = []; K: number[] = [];
  tri(a: number[], b: number[], c: number[], col: number[], k = 0) { this.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.C.push(...col); this.K.push(k); } }
  quad(a: number[], b: number[], c: number[], d: number[], col: number[], k = 0) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); }
  /** A round body along z: radius, height of the middle, and colours by the angle. */
  body(rings: [z: number, r: number, y: number, flat?: number][], paint: (y: number, z: number) => number[], n = 14, x = 0) {
    const at = ([z, r, y, f]: [number, number, number, number?], i: number) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r * (f ?? 1), z];
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = at(rings[j], i), b = at(rings[j], i + 1), c = at(rings[j + 1], i + 1), d = at(rings[j + 1], i); this.quad(a, b, c, d, paint(Math.sin(((i + 0.5) / n) * Math.PI * 2), (rings[j][0] + rings[j + 1][0]) / 2)); }
  }
  /** A wing or a fin: four corners in plan and a thickness. */
  slab(p: number[][], t: number, col: number[], up: number[] = [0, 1, 0]) { const q = p.map((a, i) => a.map((v, k) => v + up[k] * t * (i < 2 ? 1 : 0.4))), o = p.map((a, i) => a.map((v, k) => v - up[k] * t * (i < 2 ? 1 : 0.4))); this.quad(q[0], q[1], q[2], q[3], col); this.quad(o[3], o[2], o[1], o[0], col); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(q[i], o[i], o[j], q[j], col); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 1)); g.computeVertexNormals(); return g; }
}
const WHITE = [0.80, 0.81, 0.82], GREY = [0.42, 0.44, 0.47], DARK = [0.025, 0.03, 0.035], RED = [0.52, 0.035, 0.03], GOLD = [0.80, 0.42, 0.03], BLACK = [0.02, 0.02, 0.022];
/** A twin-engined airliner, 38 metres long, nose along +z, in the colours of a line that does not exist. */
function airliner() {
  const m = new Mould(), hull: [number, number, number][] = [[19, 0.05, -0.5], [18.4, 0.75, -0.42], [17, 1.42, -0.18], [15, 1.86, 0], [12.5, 1.98, 0], [-7, 1.98, 0], [-12, 1.6, 0.42], [-16, 0.85, 1.0], [-19, 0.22, 1.42]];
  // cut lengthwise into short pieces, so that windows and paint have room
  const fine: [number, number, number][] = []; for (let i = 0; i + 1 < hull.length; i++) { const [a, b] = [hull[i], hull[i + 1]], n = Math.max(1, Math.round((a[0] - b[0]) / 1.1)); for (let k = 0; k < n; k++) fine.push(a.map((v, q) => v + ((b[q] - v) * k) / n) as [number, number, number]); } fine.push(hull[hull.length - 1]);
  let odd = 0; m.body(fine, (y, z) => { if (z > 15.6 && z < 17.6 && y > 0.25 && y < 0.8) return DARK; if (z < 14.5 && z > -11 && y > 0.12 && y < 0.36) return (odd++ >> 1) % 2 ? DARK : WHITE; if (y < -0.62) return GREY; if (z < -9 && z > -12.4) return RED; if (z < -12.4 && z > -14.6) return BLACK; if (z <= -14.6) return GOLD; return WHITE; }, 20);
  for (const s of [-1, 1]) {
    m.slab([[s * 1.6, -0.9, 5.2], [s * 17.2, 0.5, -4.6], [s * 17.2, 0.5, -6.0], [s * 1.6, -0.9, -2.2]], 0.22, GREY); m.slab([[s * 17.2, 0.5, -4.7], [s * 17.7, 2.5, -5.9], [s * 17.7, 2.5, -6.5], [s * 17.2, 0.5, -6.0]], 0.08, RED, [1, 0, 0]);
    m.slab([[s * 0.5, 1.5, -14.6], [s * 6.2, 1.9, -17.6], [s * 6.2, 1.9, -18.7], [s * 0.5, 1.5, -17.6]], 0.12, WHITE);
    m.body([[5.6, 0.85, -2.2], [5.2, 1.08, -2.2], [3.4, 1.12, -2.2], [1.2, 0.72, -2.1], [0.4, 0.35, -2.1]], (_, z) => (z > 5.2 ? DARK : z > 3 ? WHITE : GREY), 12, s * 5.7); m.quad([s * 5.7 - 0.8, -3.0, 5.55], [s * 5.7 + 0.8, -3.0, 5.55], [s * 5.7 + 0.8, -1.4, 5.55], [s * 5.7 - 0.8, -1.4, 5.55], DARK);
  }
  m.slab([[0, 1.5, -11.8], [0, 7.6, -17.2], [0, 7.6, -19.2], [0, 1.2, -17.6]], 0.16, RED, [1, 0, 0]);
  // on the fin: a rhomb inside a rhomb, as on the cloth
  for (const s of [-1, 1]) for (const [r, c, o] of [[1.5, BLACK, 0.17], [1.05, GOLD, 0.18], [0.5, RED, 0.19]] as [number, number[], number][]) m.quad([s * o, 4.2 - r, -16.1], [s * o, 4.2, -16.1 + r * 0.9], [s * o, 4.2 + r, -16.1], [s * o, 4.2, -16.1 - r * 0.9], c);
  return m.geometry();
}
function helicopter() {
  const m = new Mould(), paint = (y: number, z: number) => (z > 1.2 && y > -0.35 ? DARK : y < -0.3 ? BLACK : y < 0.05 ? RED : WHITE);
  m.body([[3.1, 0.1, -0.2], [2.7, 0.62, -0.12], [1.8, 1.05, 0.05], [0.4, 1.22, 0.1], [-1.2, 1.05, 0.25], [-2.4, 0.5, 0.55], [-3.2, 0.26, 0.7], [-7.2, 0.12, 0.95]], paint, 12);
  m.slab([[0, 0.8, -6.5], [0, 2.3, -7.4], [0, 2.3, -7.9], [0, 0.8, -7.3]], 0.06, GOLD, [1, 0, 0]); m.slab([[-1.2, 0.9, -6.0], [1.2, 0.9, -6.0], [1.2, 0.9, -6.5], [-1.2, 0.9, -6.5]], 0.03, WHITE); m.slab([[-0.12, 1.2, 0.35], [-0.12, 2.0, 0.2], [-0.12, 2.0, 0], [-0.12, 1.2, -0.15]], 0.2, BLACK, [1, 0, 0]);
  for (const s of [-1, 1]) { m.slab([[s * 1.05, -1.75, 2.4], [s * 1.18, -1.75, 2.4], [s * 1.18, -1.75, -2], [s * 1.05, -1.75, -2]], 0.05, BLACK); for (const z of [1.2, -0.9]) m.slab([[s * 0.7, -0.8, z], [s * 1.12, -1.75, z], [s * 1.12, -1.75, z - 0.1], [s * 0.7, -0.8, z - 0.1]], 0.05, BLACK, [1, 0, 0]); }
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), p = (r: number, w: number) => [c * r - s * w, 2.05, s * r + c * w]; m.quad(p(0.2, -0.12), p(5.4, -0.15), p(5.4, 0.15), p(0.2, 0.12), BLACK, 1); }
  return m.geometry();
}
function bird(pink: boolean) {
  const m = new Mould(), A = pink ? [0.78, 0.36, 0.36] : [0.74, 0.74, 0.72], B = pink ? [0.03, 0.02, 0.02] : [0.60, 0.60, 0.58], L = pink ? [0.62, 0.20, 0.20] : [0.05, 0.05, 0.045], n = pink ? 0.95 : 0.42;
  m.body([[n, 0.012, 0.05], [0.3, 0.03, 0.02], [0.14, 0.09, 0], [-0.12, 0.085, 0], [-0.32, 0.01, 0.02]], () => A, 6); m.quad([-0.014, 0, -0.25], [0.014, 0, -0.25], [0.012, 0, -0.85], [-0.012, 0, -0.85], L);
  for (const s of [-1, 1]) { m.quad([s * 0.04, 0.03, 0.12], [s * 0.42, 0.03, 0.15], [s * 0.42, 0.03, -0.09], [s * 0.04, 0.03, -0.14], A, 2); m.tri([s * 0.42, 0.03, 0.15], [s * 0.88, 0.03, -0.06], [s * 0.42, 0.03, -0.09], B, 2); }
  return m.geometry();
}
const VERT = `attribute vec3 color; attribute float aK; varying vec3 vC, vN; uniform float uT;
  void main() { vec3 p = position, n = normal; vec4 q = vec4( p, 1. );
    #ifdef USE_INSTANCING
      float f = fract( instanceMatrix[ 3 ].x * .13 + instanceMatrix[ 3 ].y * .37 ); f = uT * ( 6. + float( gl_InstanceID % 5 ) * .4 ) + float( gl_InstanceID ) * 1.7; float go = smoothstep( -.55, .1, sin( uT * .35 + float( gl_InstanceID ) ) );
      if ( aK > 1.5 ) { float a = sin( f ) * .62 * go + .12, x = abs( p.x ) - .04; q.y += sin( a ) * x + max( x - .38, 0. ) * sin( f - .9 ) * .35 * go; q.x = sign( p.x ) * ( .04 + cos( a ) * x ); }
      q = instanceMatrix * q; n = mat3( instanceMatrix ) * n;
    #else
      if ( aK > .5 && aK < 1.5 ) { float c = cos( uT * 31. ), s = sin( uT * 31. ); q.xz = vec2( q.x * c - q.z * s, q.x * s + q.z * c ); }
    #endif
    vN = mat3( modelMatrix ) * n; vC = color; gl_Position = projectionMatrix * viewMatrix * modelMatrix * q; }`;
const FRAG = `uniform vec3 uSky, uSun, uSunE; uniform float uNight; varying vec3 vC, vN;
  void main() { vec3 n = normalize( vN ); if ( !gl_FrontFacing ) n = -n; vec3 l = uSky * mix( .55, 1.05, n.y * .5 + .5 ) + uSunE * .3183 * max( dot( n, uSun ), 0. ); vec3 c = vC * l; if ( uNight > .5 && vC.r < .03 && vC.b > .034 ) c = vec3( .9, .75, .5 ); gl_FragColor = vec4( c, 1. ); }`;

export class Ceu {
  readonly group = new THREE.Group();
  private u: Record<string, { value: unknown }>;
  private plane: THREE.Mesh; private lamps: THREE.Points; private trail: THREE.Mesh | null = null;
  readonly heli: THREE.Mesh | null = null; private heliLamps: THREE.Points | null = null;
  private flocks: { m: THREE.InstancedMesh; h: Habit['flocks'][number]; off: THREE.Vector3[]; a: number }[] = [];
  private habit: Habit; private t = 0; private wait: number; private go: { from: THREE.Vector3; dir: THREE.Vector3; s: number; len: number; v: number; climb: number } | null = null;
  private night: boolean; private snd: Sound; private n = 0;
  constructor(map: string, level: Level, snd: Sound, night: boolean) {
    const h = (this.habit = HABITS[map] ?? HABITS.maianga), d = level.data; this.night = night; this.snd = snd;
    this.u = { uSky: { value: V().fromArray(d.sky) }, uSun: { value: level.sunDir }, uSunE: { value: V().fromArray(d.sunE) }, uNight: { value: night ? 1 : 0 }, uT: { value: 0 } };
    const mat = () => new THREE.ShaderMaterial({ uniforms: this.u as never, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
    this.plane = new THREE.Mesh(airliner(), mat()); this.plane.visible = false; this.plane.frustumCulled = false; this.lamps = this.lights([[-17.6, 0.6, -5.4, 6, 0.3, 0.2, 0], [17.6, 0.6, -5.4, 0.3, 5, 0.8, 0], [0, 1.4, -19.2, 5, 5, 5, 1], [0, -2.2, 0, 7, 0.4, 0.3, 2], [-2.4, -0.8, 6, 12, 11, 9, 3], [2.4, -0.8, 6, 12, 11, 9, 3]]); this.plane.add(this.lamps);
    if (!night) {
      // the line that a jet draws on the blue
      const g = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
      this.trail = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSky: this.u.uSky } as never, vertexShader: 'varying vec2 q; void main() { q = vec2( position.x * 2., -position.z ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform vec3 uSky; varying vec2 q; void main() { float w = .12 + q.y * .88, x = abs( abs( q.x ) - .32 * ( 1. - q.y * .5 ) ) / ( w * .62 ); gl_FragColor = vec4( uSky * 1.9, .55 * exp( -x * x * 2.5 ) * smoothstep( 0., .03, q.y ) * pow( 1. - q.y, 1.4 ) ); }' }));
      this.trail.scale.set(9, 1, 420); this.trail.position.z = -19; this.trail.frustumCulled = false; this.plane.add(this.trail);
    }
    this.group.add(this.plane);
    if (h.heli) { this.heli = new THREE.Mesh(helicopter(), mat()); this.heli.frustumCulled = false; this.heliLamps = this.lights([[0, -0.9, 0.5, 7, 0.3, 0.2, 2], [0, 1, -7.4, 5, 5, 5, 1], [0, -0.7, 2.8, 9, 9, 8, 3]]); this.heli.add(this.heliLamps); this.group.add(this.heli); }
    if (!night) for (const f of h.flocks) { const m = new THREE.InstancedMesh(bird(!!f.pink), mat(), f.n); m.frustumCulled = false; this.group.add(m); this.flocks.push({ m, h: f, a: f.at[0], off: Array.from({ length: f.n }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); return V(s * k * 1.5 + Math.sin(i * 7.3) * 0.5, Math.sin(i * 3.1) * 0.7, -k * 1.7 + Math.cos(i * 5.7) * 0.5); }) }); }
    this.wait = 6;
  }
  private lights(list: number[][]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((l) => l.slice(0, 3)), 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(list.flatMap((l) => l.slice(3)), 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u as never, vertexShader: 'attribute vec4 aC; varying vec3 c; uniform float uT, uNight; void main() { vec4 q = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * q; float k = aC.w < .5 ? 1. : aC.w < 1.5 ? step( .92, fract( uT * .9 ) ) * 2. : aC.w < 2.5 ? step( .85, fract( uT * .8 + .4 ) ) * 1.6 : .8; c = aC.rgb * k; gl_PointSize = clamp( ( aC.w > 2.5 ? 1700. : 1100. ) * ( .45 + uNight ) / -q.z, 2., 22. ); }', fragmentShader: 'varying vec3 c; void main() { vec2 e = gl_PointCoord - .5; gl_FragColor = vec4( c * exp( -dot( e, e ) * 24. ), 1. ); }' }));
    p.frustumCulled = false; p.renderOrder = 12; return p;
  }
  /** A plane comes at once, for pictures. */
  now() { this.wait = 0; }
  update(dt: number, ear: THREE.Vector3) {
    dt = Math.min(dt, 0.1); this.t += dt; this.u.uT.value = this.t;
    if (!this.go) {
      if ((this.wait -= dt) <= 0) {
        // one comes in low with its lamps on, the next one is high up and draws a line
        const high = !this.night && this.n % 3 === 1, s = this.n % 2 ? -1 : 1, a = this.habit.way + (s < 0 ? Math.PI : 0) + Math.sin(this.n * 2.4) * 0.25, dir = V(Math.sin(a), 0, Math.cos(a)), y = high ? 620 : this.habit.low, len = high ? 3200 : 1700, side = V(dir.z, 0, -dir.x).multiplyScalar((high ? 420 : 130) * (Math.sin(this.n * 1.7 + 0.6) > 0 ? 1 : -1));
        this.go = { from: V(ear.x, 0, ear.z).add(side).addScaledVector(dir, -len / 2).setY(y), dir, s: 0, len, v: high ? 130 : 78, climb: high ? 0 : s * -0.035 }; this.n++;
        if (this.trail) this.trail.visible = high; this.plane.visible = true; this.plane.rotation.set(high ? 0 : -this.go.climb + (s > 0 ? -0.05 : 0), Math.atan2(dir.x, dir.z), 0, 'YXZ');
      }
    } else {
      const g = this.go; g.s += g.v * dt; this.plane.position.copy(g.from).addScaledVector(g.dir, g.s); this.plane.position.y += g.climb * (g.s - g.len / 2);
      if (g.s > g.len) { this.go = null; this.plane.visible = false; this.wait = 38 + (this.n * 17) % 30; }
    }
    if (this.heli) { const [x, y, z, r] = this.habit.heli!, a = this.t * (24 / r) + 1.1, w = 0.42; this.heli.position.set(x + Math.cos(a) * r, y + Math.sin(a * 2.3) * 5, z + Math.sin(a) * r * w); const dx = -Math.sin(a), dz = Math.cos(a) * w; this.heli.rotation.set(0.10, Math.atan2(dx, dz), 0.08, 'YXZ'); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = V(1, 1, 1), p = V();
    for (const f of this.flocks) {
      f.a += dt * (7.5 / f.h.r); const at = (a: number) => V(f.h.at[0] + Math.cos(a) * f.h.r * 1.5, f.h.at[1] + Math.sin(a * 1.7) * 4, f.h.at[2] + Math.sin(a) * f.h.r);
      const c = at(f.a), n = at(f.a + 0.02), yaw = Math.atan2(n.x - c.x, n.z - c.z); q.setFromEuler(e.set(0, yaw, 0.18)); const k = f.h.pink ? 1.5 : 1.15; one.setScalar(k);
      f.off.forEach((o, i) => { p.copy(o).setY(o.y + Math.sin(this.t * 0.8 + i * 1.9) * 0.35).multiplyScalar(k).applyAxisAngle(V(0, 1, 0), yaw).add(c); f.m.setMatrixAt(i, m.compose(p, q, one)); }); f.m.instanceMatrix.needsUpdate = true;
    }
    this.snd.jet(this.go ? this.plane.position : null, this.heli ? this.heli.position : null);
  }
  dispose() { this.snd.jet(null, null); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.group.removeFromParent(); }
}
