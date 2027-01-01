import * as THREE from 'three';
import type { Level } from './level';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const near = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (k: number) => k * k * (3 - 2 * k);

/** The joints of the sculpture (class Ox in tools/forge/props.py), as height and length along the body: where a leg hangs, its knee or hock, its fetlock, and the middle of the hoof. */
const FRONT = { x: 0.150, hip: [1.06, 0.40], knee: [0.525, 0.445], ankle: [0.145, 0.425], toe: 0.465, bend: 1 }, HIND = { x: 0.158, hip: [1.02, -0.56], knee: [0.585, -0.775], ankle: [0.145, -0.735], toe: -0.690, bend: -1 };
/** Left and right before, left and right behind; and when in a round each of them is set down at a walk and at a trot. */
const LEGS = [{ ...FRONT, s: 1 }, { ...FRONT, s: -1 }, { ...HIND, s: 1 }, { ...HIND, s: -1 }], WALK = [0.25, 0.75, 0, 0.5], TROT = [0.5, 1, 0, 0.5];

/** Bends the one piece that an ox is made of at all its joints, from the far end inwards. Used for what is seen and for its shadow. */
const BONES = /* glsl */ `
  uniform vec4 uLeg[4]; uniform vec4 uNeck; uniform vec4 uHead; uniform vec4 uTail;
  varying vec3 vOx;
  void oxTurn( inout vec3 p, inout vec3 n, vec2 at, float a ) { float c = cos( a ), s = sin( a ); vec2 q = p.yz - at; p.yz = at + vec2( c * q.x - s * q.y, s * q.x + c * q.y ); n.yz = vec2( c * n.y - s * n.z, s * n.y + c * n.z ); }
  void oxLook( inout vec3 p, inout vec3 n, float z, float a ) { float c = cos( a ), s = sin( a ); vec2 q = vec2( p.x, p.z - z ); p.x = c * q.x + s * q.y; p.z = z - s * q.x + c * q.y; n.xz = vec2( c * n.x + s * n.z, - s * n.x + c * n.z ); }
  void oxBones( inout vec3 p, inout vec3 n ) {
    vec3 r = p; float ax = abs( r.x );
    // ---- breath, and the jaw that grinds
    float rib = exp( - pow( ( r.z + .02 ) / .30, 2. ) - pow( ( r.y - 1. ) / .26, 2. ) ); p.x *= 1. + uTail.z * rib; p.y -= uTail.z * .35 * rib * step( r.y, 1. );
    float jaw = smoothstep( 1.02, 1.20, r.z ) * smoothstep( .0, .05, 1.285 - r.y + ( 1.20 - r.z ) * .55 ); p.x += uHead.w * jaw; p.y -= abs( uHead.w ) * .7 * jaw;
    // ---- ears
    float ear = smoothstep( .105, .17, ax ) * smoothstep( 1.34, 1.38, r.y ) * ( 1. - smoothstep( 1.56, 1.58, r.y ) ) * step( .9, r.z ) * step( r.z, 1.12 );
    if ( ear > 0. ) { float e = r.x > 0. ? uHead.y : uHead.z, c = cos( e * ear ), s = sin( e * ear ); vec2 q = vec2( ax - .105, p.z - 1.03 ); p.x = sign( r.x ) * ( .105 + c * q.x - s * q.y ); p.z = 1.03 + s * q.x + c * q.y; p.y -= abs( e ) * ear * q.x * .35; }
    // ---- head, and a neck that bends in two places
    float poll = max( smoothstep( .98, 1.13, r.z - ( r.y - 1.40 ) * .25 ), step( 1.57, r.y ) ); poll = max( poll, ear );
    float mid = max( poll, smoothstep( .64, .98, r.z + ( r.y - 1.2 ) * .30 ) * smoothstep( .80, .98, r.y ) ), low = max( mid, smoothstep( .40, .80, r.z + ( r.y - 1.1 ) * .30 ) * smoothstep( .78, 1.0, r.y ) );
    oxTurn( p, n, vec2( 1.420, 1.050 ), uNeck.z * poll ); oxLook( p, n, 1.03, uNeck.w * .45 * poll );
    oxTurn( p, n, vec2( 1.270, .840 ), uNeck.y * mid ); oxLook( p, n, .84, uNeck.w * .35 * mid );
    oxTurn( p, n, vec2( 1.100, .540 ), uNeck.x * low ); oxLook( p, n, .54, uNeck.w * .25 * low );
    // ---- tail
    float tail = step( r.z, -.855 ) * ( 1. - smoothstep( .05, .07, ax ) ) * smoothstep( 1.24, 1.05, r.y );
    if ( tail > 0. ) { float d = 1.24 - r.y; p.x += ( uTail.x * d + uTail.y * d * d ) * tail; p.z -= .25 * abs( uTail.y ) * d * d * tail; p.y += .35 * ( uTail.x * uTail.x + uTail.y * uTail.y ) * d * d * tail; }
    // ---- legs: fetlock, knee or hock, and the whole from the shoulder blade or the hip
    bool fore = r.z > - .15; float zz = fore ? abs( r.z - .43 ) : abs( r.z + .69 );
    float on = ( 1. - smoothstep( .60, .68, r.y ) ) + smoothstep( .60, .68, r.y ) * smoothstep( .035, .115, ax ) * ( 1. - smoothstep( .10, .27, zz ) );
    on *= 1. - tail; if ( r.y > 1.15 ) on = 0.;
    if ( on > 0. ) {
      vec4 a = uLeg[ ( fore ? 0 : 2 ) + ( r.x > 0. ? 0 : 1 ) ]; vec2 H = fore ? vec2( 1.06, .40 ) : vec2( 1.02, -.56 ), K = fore ? vec2( .525, .445 ) : vec2( .585, -.775 ), F = fore ? vec2( .145, .425 ) : vec2( .145, -.735 );
      vec3 q = p, m = n; oxTurn( q, m, F, a.z * smoothstep( .175, .115, r.y ) ); oxTurn( q, m, K, a.y * smoothstep( K.x + .075, K.x - .075, r.y ) ); float h = smoothstep( fore ? 1.12 : 1.10, fore ? .76 : .74, r.y ); oxTurn( q, m, H, a.x * h );
      float l = a.w * h, X = r.x > 0. ? .15 : - .15, c = cos( l ), s = sin( l ); vec2 t = vec2( q.x - X, q.y - H.x ); q.x = X + c * t.x - s * t.y; q.y = H.x + s * t.x + c * t.y; m.xy = vec2( c * m.x - s * m.y, s * m.x + c * m.y );
      p = mix( p, q, on ); n = normalize( mix( n, m, on ) );
    }
  }`;
/** A coat of its own for every one of them: patches, speckles, and a darker face and legs, painted where the sculpture is that one red-brown. */
const COAT = /* glsl */ `
  { vec3 k = diffuseColor.rgb; float hide = smoothstep( .48, .66, ( k.r - k.b ) / ( k.r + .002 ) ), lum = k.r / .30;
    if ( hide > 0. ) {
      vec3 q = vOx + uSeed; float a = oxNoise( q * vec3( 2.6, 2.3, 2.1 ) ) * .62 + oxNoise( q * 5.3 ) * .26 + oxNoise( q * 17. ) * .12, side = abs( vOx.x );
      float under = smoothstep( .86, .70, vOx.y ) * step( -.55, vOx.z ) * step( vOx.z, .40 ) * ( 1. - smoothstep( .1, .25, abs( vOx.z + .1 ) - .25 ) ), blaze = smoothstep( .045, .025, side ) * smoothstep( 1.12, 1.2, vOx.z );
      float white = smoothstep( -.018, .018, a - uCut.x + under * uCut.y + blaze * uCut.z ); float fleck = smoothstep( .60, .64, oxNoise( q * 34. ) ) * uCut.w; white = clamp( white + fleck * ( 1. - 2. * white ), 0., 1. );
      float dark = max( smoothstep( .55, .25, vOx.y ), smoothstep( 1.15, 1.45, vOx.z ) ) * .45 + smoothstep( .72, 1.0, vOx.y ) * smoothstep( .3, .7, vOx.z ) * .18;
      vec3 coat = mix( uHide * ( 1. - dark ), uPale * mix( vec3( 1. ), vec3( .80, .66, .52 ), smoothstep( .55, .05, vOx.y ) * .7 ), white );
      diffuseColor.rgb = mix( k, coat * clamp( lum, 0., 1.5 ), hide ); } }`;
const NOISE = /* glsl */ `
  varying vec3 vOx; uniform vec3 uSeed, uHide, uPale; uniform vec4 uCut;
  float oxHash( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float oxNoise( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
    return mix( mix( mix( oxHash( i ), oxHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( oxHash( i + vec3( 0, 1, 0 ) ), oxHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( oxHash( i + vec3( 0, 0, 1 ) ), oxHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( oxHash( i + vec3( 0, 1, 1 ) ), oxHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;
/** Hide, patches, and how much of it is white, on the belly, in the face, and speckled. */
const COATS: [number[], number[], number[]][] = [
  [[0.105, 0.030, 0.012], [0.33, 0.29, 0.23], [0.60, 0.30, 0.20, 0]], [[0.020, 0.014, 0.011], [0.31, 0.28, 0.225], [0.56, 0.35, 0.30, 0.0]], [[0.190, 0.115, 0.058], [0.34, 0.30, 0.24], [0.80, 0.25, 0, 0]],
  [[0.085, 0.026, 0.011], [0.33, 0.29, 0.235], [0.44, 0.20, 0.10, 0.9]], [[0.055, 0.029, 0.017], [0.29, 0.25, 0.19], [0.86, 0.22, 0.25, 0]], [[0.150, 0.132, 0.108], [0.33, 0.30, 0.26], [0.66, 0.20, 0, 0.5]],
];

interface Foot { /** Where it stands in the world, and where it is now. */ at: THREE.Vector3; from: THREE.Vector3; /** How far it is in its step, or -1 on the ground. */ t: number; long: number }
/** What an ox is asked to do with its head. */
export type Mood = 'graze' | 'chew' | 'watch' | 'walk' | 'balk';

/** One ox: hooves that stay where they are set down, a head that goes down to the grass and looks round, ears, tail and breath. */
export class Ox {
  readonly o: THREE.Object3D;
  size: number;
  yaw = 0;
  v = 0;
  mood: Mood = 'chew';
  /** What it looks at, if it looks at anything. */
  eye: THREE.Vector3 | null = null;
  readonly u = { uLeg: { value: LEGS.map(() => new THREE.Vector4()) }, uNeck: { value: new THREE.Vector4() }, uHead: { value: new THREE.Vector4() }, uTail: { value: new THREE.Vector4() }, uSeed: { value: V() }, uHide: { value: new THREE.Color() }, uPale: { value: new THREE.Color() }, uCut: { value: new THREE.Vector4() } };
  private level: Level;
  private feet: Foot[] = [];
  private round = Math.random();
  private t = Math.random() * 50;
  private was = V();
  private way = V();
  private sway = V();
  private tilt = 0;
  private swish = 0;
  private flick = [0, 0];
  private next = [1, 2, 3];
  private toss = 0;
  private set = false;

  constructor(o: THREE.Object3D, level: Level, n: number, size = 1) {
    this.o = o; this.level = level; this.size = size; o.scale.setScalar(size); o.rotation.order = 'YXZ';
    const [a, b, c] = COATS[n % COATS.length];
    this.u.uHide.value.setRGB(a[0], a[1], a[2]); this.u.uPale.value.setRGB(b[0], b[1], b[2]); this.u.uCut.value.set(c[0], c[1], c[2], c[3]); this.u.uSeed.value.set(n * 7.31 + 3.1, n * 3.77 + 1.7, n * 5.13 + 9.2);
    for (let i = 0; i < 4; i++) this.feet.push({ at: V(), from: V(), t: -1, long: 0.4 });
    o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; if (m.castShadow) m.customDepthMaterial = this.skin(new THREE.MeshDepthMaterial({ side: THREE.FrontSide }), false); else this.skin(m.material as THREE.Material, true); });
  }
  private skin<T extends THREE.Material>(mat: T, seen: boolean): T {
    const old = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (sh, r) => {
      old.call(mat, sh, r);
      Object.assign(sh.uniforms, this.u);
      const v = sh.vertexShader, both = seen && v.includes('#include <beginnormal_vertex>');
      sh.vertexShader = `${BONES}\n${both ? v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 oxP = position; vOx = position; oxBones( oxP, objectNormal );').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = oxP;') : v.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 oxN = vec3( 0., 1., 0. ); vOx = position; oxBones( transformed, oxN ); }')}`;
      if (seen) sh.fragmentShader = `${NOISE}\n${sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${COAT}`)}`;
    };
    mat.customProgramCacheKey = () => `${key},rês`;
    mat.needsUpdate = true;
    return mat;
  }
  /** Puts it somewhere at once, with all its feet under it. */
  place(x: number, z: number, yaw: number) { this.yaw = yaw; this.o.position.set(x, this.level.ground(x, z), z); this.was.copy(this.o.position); this.set = false; this.update(0); }
  /** It has been struck, or has had a fright. */
  start() { this.toss = 1; this.swish = 1.3; this.flick[0] = this.flick[1] = 1; }
  private spot(i: number, out: THREE.Vector3) { const l = LEGS[i], a = Math.sin(this.yaw), b = Math.cos(this.yaw), x = l.x * l.s * this.size, z = l.toe * this.size, p = this.o.position; out.set(p.x + b * x + a * z, 0, p.z - a * x + b * z); return out; }

  /** Moves it to where it has been put (`o.position` and `yaw`), and lets everything else follow. */
  update(dt: number, far = false) {
    const { o, level, size, u } = this, p = o.position, S = this.sway;
    this.t += dt;
    const dx = p.x - this.was.x, dz = p.z - this.was.z;
    this.was.copy(p);
    if (dt > 0) { this.way.set(near(this.way.x, dx / dt, 9, dt), 0, near(this.way.z, dz / dt, 9, dt)); }
    const v = (this.v = Math.hypot(this.way.x, this.way.z)), run = clamp((v - 1.9) / 1.2, 0, 1), moves = v > 0.07, n = V();
    // ---- the ground under it, before and behind
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ga = level.ground(p.x + fx * 0.43 * size, p.z + fz * 0.43 * size), gb = level.ground(p.x - fx * 0.69 * size, p.z - fz * 0.69 * size), slope = Math.atan2(gb - ga, 1.12 * size);
    this.tilt = this.set ? near(this.tilt, slope, 6, dt) : slope;
    const stride = 0.72 + 0.56 * v, duty = 0.64 - 0.20 * run;
    if (moves) this.round = (this.round + (v * dt) / (stride * size)) % 1;
    // ---- feet
    const ph = this.round * Math.PI * 2;
    for (let i = 0; i < 4; i++) {
      const f = this.feet[i], on = (this.round - (WALK[i] + (TROT[i] - WALK[i]) * run) + 2) % 1;
      this.spot(i, n);
      if (!this.set) { f.at.copy(n); f.t = -1; continue; }
      const off = Math.hypot(n.x - f.at.x, n.z - f.at.z);
      if (f.t < 0) {
        const due = moves ? on > duty : off > 0.10 * size && !this.feet.some((q) => q.t >= 0);
        if (due || off > 0.62 * size) { f.t = 0; f.from.copy(f.at); f.long = moves ? Math.max(0.16, ((1 - duty) * stride * size) / Math.max(v, 0.3)) : 0.42; }
      } else {
        f.t = Math.min(1, f.t + dt / f.long);
        const rest = (1 - f.t) * f.long, ahead = (duty * stride * size) / 2, w = Math.max(v, 1e-3), k = ease(f.t);
        if (moves) { n.x += this.way.x * rest + (this.way.x / w) * ahead; n.z += this.way.z * rest + (this.way.z / w) * ahead; }
        f.at.lerpVectors(f.from, n, k);
        if (f.t >= 1) f.t = -1;
      }
    }
    // ---- the body over them: it sinks a little twice in a round, rolls from side to side, and leans into the hill
    const m = Math.min(1, v / 0.8);
    S.set(near(S.x, Math.sin(ph) * 0.016 * m, 20, dt || 1), near(S.y, -0.018 * m - 0.030 * run + Math.cos(ph * 2) * (0.011 + 0.022 * run) * m, 20, dt || 1), near(S.z, Math.sin(ph * 2 + 0.6) * (0.010 + 0.025 * run) * m, 20, dt || 1));
    const low = Math.min(ga, gb), mid = (ga * 0.69 + gb * 0.43) / 1.12;
    o.position.y = (mid + low) / 2 + S.y * size;
    o.rotation.set(this.tilt + S.z, this.yaw, S.x * 0.9);
    o.updateMatrixWorld(true);
    // ---- every leg reaches for its foot
    const inv = o.matrixWorld.clone().invert(), head = this.mood === 'graze' ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      const f = this.feet[i], l = LEGS[i], k = Math.max(0, f.t), up = f.t >= 0 ? Math.sin(Math.PI * k) ** 1.2 * (moves ? 0.085 + 0.09 * run : 0.05) * (l.bend > 0 ? 1.1 : 1) : 0;
      n.set(f.at.x, level.ground(f.at.x, f.at.z) + up * size, f.at.z).applyMatrix4(inv);
      const H = l.hip, K = l.knee, F = l.ankle, L1 = Math.hypot(K[0] - H[0], K[1] - H[1]), L2 = Math.hypot(F[0] - K[0], F[1] - K[1]), ang = (y: number, z: number) => Math.atan2(z, -y);
      // the toe hangs while it is in the air, and stays behind for a moment when the heel already leaves the ground
      const lag = n.z - l.toe, toe = f.t >= 0 ? Math.sin(Math.PI * Math.min(1, k * 1.25)) * 0.75 * (moves ? 1 : 0.6) : lag < -0.16 ? (-lag - 0.16) * 1.9 : 0, c = Math.cos(toe - this.tilt), s = Math.sin(toe - this.tilt), ry = F[0], rz = F[1] - l.toe;
      const ty = n.y + c * ry - s * rz + Math.max(0, toe) * 0.05, tz = n.z + s * ry + c * rz, dy = ty - H[0], dz_ = tz - H[1], D = clamp(Math.hypot(dy, dz_), Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.001), a0 = ang(dy, dz_);
      const q = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), a1 = a0 + l.bend * q, ky = H[0] - Math.cos(a1) * L1, kz = H[1] + Math.sin(a1) * L1, a2 = ang(H[0] - Math.cos(a0) * D - ky, H[1] + Math.sin(a0) * D - kz);
      const hip = ang(K[0] - H[0], K[1] - H[1]) - a1, shin = ang(F[0] - K[0], F[1] - K[1]) - a2;
      u.uLeg.value[i].set(hip, shin - hip, toe - this.tilt - shin, clamp(Math.atan2(n.x - l.x * l.s, Math.max(0.4, H[0] - n.y)), -0.45, 0.45));
    }
    this.set = true;
    if (far) return;
    // ---- neck and head
    const N = u.uNeck.value, E = u.uHead.value, T = u.uTail.value, t = this.t;
    let a = -0.04, b = 0, c = 0.05, look = Math.sin(t * 0.31) * 0.10;
    const bob = Math.sin(ph * 2 + 0.9) * 0.050 * m * (1 - run * 0.4);
    if (head) { const g = Math.sin(t * 0.55) * 0.5 + 0.5; a = 0.92; b = 0.70; c = 0.02 + 0.16 * Math.sin(t * 2.7) * g; look = Math.sin(t * 0.27) * 0.34; }
    else if (this.mood === 'watch') { a = -0.20; b = -0.10; c = 0.16; }
    else if (this.mood === 'balk') { a = 0.12; b = -0.10 + Math.sin(t * 1.3) * 0.05; c = -0.20; }
    else if (this.mood === 'walk') { a = 0.16 - 0.10 * run; b = 0.10; c = -0.04; }
    a += this.tilt * -0.5 + bob; c -= bob * 0.8;
    if (this.eye && !head) look = clamp(turn(Math.atan2(this.eye.x - p.x, this.eye.z - p.z) - this.yaw), -1.25, 1.25) * 0.9;
    if (this.toss > 0) { this.toss = Math.max(0, this.toss - dt * 1.5); const q = Math.sin((1 - this.toss) * Math.PI * 3) * this.toss; b -= 0.28 * q; c -= 0.45 * q; look += 0.35 * q; }
    const quick = head ? 1.6 : this.mood === 'watch' ? 3.2 : 2.2;
    N.set(near(N.x, a, quick, dt || 9), near(N.y, b, quick, dt || 9), near(N.z, c, quick + 1, dt || 9), near(N.w, look, 2.4, dt || 9));
    // ---- ears that flick off flies, a jaw that grinds, a tail
    this.next = this.next.map((q) => q - dt);
    for (const i of [0, 1]) { if (this.next[i] < 0) { this.next[i] = 1.2 + Math.random() * 6; this.flick[i] = 1; } this.flick[i] = Math.max(0, this.flick[i] - dt * 3.2); }
    if (this.next[2] < 0) { this.next[2] = 2 + Math.random() * 7; this.swish = 0.7 + Math.random() * 0.7; }
    this.swish = Math.max(0, this.swish - dt * 0.42);
    const ears = this.mood === 'watch' ? -0.55 : run > 0.3 ? 0.45 : -0.05 + Math.sin(t * 0.7) * 0.10, chew = this.mood === 'chew' || head ? 1 : this.mood === 'balk' ? 0.5 : 0;
    E.set(0, ears + Math.sin(this.flick[0] * 9.4) * 0.55 * this.flick[0], ears + Math.sin(this.flick[1] * 9.4) * 0.55 * this.flick[1], near(E.w, chew * Math.sin(t * 6.1) * 0.013 * (Math.sin(t * 0.43 + 1) > -0.6 ? 1 : 0), 14, dt));
    T.set(Math.sin(t * 1.1) * 0.05 + Math.sin(ph) * 0.10 * m + Math.sin(t * 5.2) * 0.34 * this.swish, Math.sin(t * 5.2 - 0.9) * 0.85 * this.swish + Math.sin(t * 1.1 - 0.8) * 0.06, Math.sin(t * (1.5 + run * 4)) * (0.014 + 0.016 * run), 0);
  }
}
