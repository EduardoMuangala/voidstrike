import * as THREE from 'three';
import { SHADOW } from './surface';
import type { Level } from './level';

/**
 * A trial, seen only with ?prova in the address: one corner of the forest camp built as densely as a strong computer allows.
 * Every leaf, twig, stone, blade and board is a thing of its own, and the corner has a shadow map to itself, fine enough for a leaf.
 */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/** Middle of the corner and how far it reaches; the path runs along x to the shed. */
const X = -25, Z = 19.4, RX = 10.5, RZ = 9;
const HUT = { x: -31.6, z: 19.6, hx: 1.7, hz: 2.5, h: 2.35 };
function dice(seed: number) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const cloud = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 in the middle of the path, 1 where nobody walks. */
const wild = (x: number, z: number) => step(0.55, 1.9, Math.abs(z - (Z + 0.2 + Math.sin(x * 0.45) * 0.45)) + (cloud(x * 0.9, z * 0.9) - 0.5) * 1.1);
/** 1 inside the corner, 0 at its border. */
const inside = (x: number, z: number) => 1 - step(0.72, 1, Math.hypot((x - X) / RX, (z - Z) / RZ) + (cloud(x * 0.6 + 9, z * 0.6) - 0.5) * 0.3);

/** Triangles with a colour and, in `k`, how dark (x), how much the wind moves them (y), and two numbers for the surface (z, w). */
class Shape {
  P: number[] = []; N: number[] = []; C: number[] = []; K: number[] = []; U: number[] = []; I: number[] = [];
  v(p: THREE.Vector3, n: THREE.Vector3, c: number[], k: number[], u = 0, w = 0) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.C.push(c[0], c[1], c[2]); this.K.push(k[0], k[1], k[2] ?? 0, k[3] ?? 0); this.U.push(u, w); return this.P.length / 3 - 1; }
  tube(pts: THREE.Vector3[], r0: number, r1: number, sides: number, c: number[], bend = 0, seed = 0) {
    const n = pts.length, base = this.P.length / 3; let u = V(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const d = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); if (Math.abs(u.dot(d)) > 0.95) u = V(1, 0, 0);
      const a = u.clone().cross(d).normalize(), b = d.clone().cross(a), t = i / (n - 1), r = r0 + (r1 - r0) * t; u = b;
      for (let j = 0; j <= sides; j++) { const q = (j / sides) * TAU, m = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); this.v(pts[i].clone().addScaledVector(m, r * (0.88 + 0.24 * hash(j % sides + seed, i))), m, c, [1, bend * pts[i].y * pts[i].y], j / sides, t); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const o = base + i * (sides + 1) + j; this.I.push(o, o + 1, o + sides + 2, o, o + sides + 2, o + sides + 1); }
  }
  /** A leaf from `o` along `d`: rows of three points, curled along and across. */
  leaf(o: THREE.Vector3, d: THREE.Vector3, up: THREE.Vector3, len: number, wide: number, curl: number, cup: number, rows: number, c: number[], k: number[], shape = 0, r = Math.random) {
    const side = d.clone().cross(up).normalize(), n0 = side.clone().cross(d).normalize(), base = this.P.length / 3; let p = o.clone(), a = 0;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, w = shape === 1 ? Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8) * 0.97 + 0.04), 0.8) * 0.55 : shape === 2 ? Math.sin(Math.PI * Math.pow(t, 0.55) * 0.98 + 0.03) * (0.75 + 0.4 * Math.abs(Math.sin(t * 8))) : Math.pow(Math.sin(Math.PI * Math.pow(t, 0.65) * 0.98 + 0.03), 0.85);
      const e = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(n0, Math.sin(a)), n = n0.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, -Math.sin(a));
      for (const s of [-1, 0, 1]) { const q = (s * wide * w) / 2, x = p.clone().addScaledVector(side, q * (1 - 0.3 * Math.abs(cup))).addScaledVector(n, Math.abs(q) * cup * (0.8 + r() * 0.5)); this.v(x, n.clone().addScaledVector(side, -s * cup * 0.8).normalize(), c, k, s * 0.5 + 0.5, t); }
      a += (curl / rows) * (0.6 + r() * 0.8); p = p.clone().addScaledVector(e, len / rows);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const q = base + i * 3 + j; this.I.push(q, q + 1, q + 4, q, q + 4, q + 3); }
  }
  /** A board: length along x, split into pieces so that it can warp, its ends broken. */
  board(m: THREE.Matrix4, L: number, H: number, T: number, c: number[], kind: number, r: () => number, broken = 0.02) {
    const n = Math.max(2, Math.round(L / 0.4)), warp = (r() - 0.5) * 0.03, twist = (r() - 0.5) * 0.12, id = r(), e = [r(), r(), r(), r()], nm = new THREE.Matrix3().setFromMatrix4(m), b = Math.min(0.006, T * 0.2);
    const ring = (t: number) => { const x = (t - 0.5) * L, w = Math.sin(t * Math.PI) * warp, tw = (t - 0.5) * twist, h = H / 2, z = T / 2, wear = (y: number) => (noise(x * 5 + id * 50, y * 9) - 0.5) * 0.010;
      return [[-h + b, -z], [h - b, -z], [h, -z + b], [h, z - b], [h - b, z], [-h + b, z], [-h, z - b], [-h, -z + b]].map(([y, q]) => { const yy = y + (Math.abs(y) > h * 0.9 ? wear(y) : 0), end = t < 0.001 ? -e[y > 0 ? 0 : 1] * broken : t > 0.999 ? e[y > 0 ? 2 : 3] * broken : 0; return V(x + end, yy * Math.cos(tw) - q * Math.sin(tw), q * Math.cos(tw) + yy * Math.sin(tw) + w); }); };
    const faces: [number, number, THREE.Vector3][] = [[0, 1, V(0, 0, -1)], [1, 2, V(0, 0.7, -0.7)], [2, 3, V(0, 1, 0)], [3, 4, V(0, 0.7, 0.7)], [4, 5, V(0, 0, 1)], [5, 6, V(0, -0.7, 0.7)], [6, 7, V(0, -1, 0)], [7, 0, V(0, -0.7, -0.7)]], rows = Array.from({ length: n + 1 }, (_, i) => ring(i / n));
    for (const [a, q, nn] of faces) { const N = nn.clone().applyMatrix3(nm).normalize(); let last: number[] | null = null; for (let i = 0; i <= n; i++) { const now = [a, q].map((o) => { const p = rows[i][o]; return this.v(p.clone().applyMatrix4(m), N, c, [1, 0, kind, id], p.x + id * 13, p.y + (Math.abs(nn.y) > 0.5 ? p.z : 0) + id * 7); }); if (last) this.I.push(last[0], now[1], now[0], last[0], last[1], now[1]); last = now; } }
    for (const end of [0, n]) { const N = V(end ? 1 : -1, 0, 0).applyMatrix3(nm).normalize(), f = rows[end].map((p) => this.v(p.clone().applyMatrix4(m), N, c, [0.8, 0, kind + 0.5, id], p.z * 3 + id * 5, p.y * 3)); for (let i = 1; i < 7; i++) this.I.push(f[0], end ? f[i + 1] : f[i], end ? f[i] : f[i + 1]); }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); return g; }
}

const TOOLS = `
  float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1., 0. ) ), f.x ), mix( h1( i + vec2( 0., 1. ) ), h1( i + 1. ), f.x ), f.y ); }
  float fb( vec2 p ) { return vn( p ) * .5 + vn( p * 2.03 + 5. ) * .27 + vn( p * 4.1 + 11. ) * .15 + vn( p * 8.3 + 3. ) * .08; }`;
/** Turns the slope of a height, measured between neighbouring pixels, into a bump. */
const BUMP = 'vec3 bump( vec3 n, vec3 p, float h ) { vec3 a = dFdx( p ), b = dFdy( p ), r1 = cross( b, n ), r2 = cross( n, a ); float d = dot( a, r1 ); vec3 g = sign( d ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ); return normalize( abs( d ) * n - g ); }';

type Kind = 'leaf' | 'stick' | 'stone' | 'wood' | 'wall' | 'zinc' | 'soil';
const SKIN: Record<Kind, string> = {
  // veins, burnt edges and rotten spots
  leaf: `float x = abs( vU.x - .5 ) * 2., m = smoothstep( .10, .0, x ), s = abs( fract( vU.y * 7. - x * 1.6 ) - .5 ), vein = smoothstep( .10, .02, s ) * .5; float spot = smoothstep( .58, .72, vn( vU * 9. + vR * 40. ) ), far = clamp( length( fwidth( vU ) ) * 9., 0., 1. ); col *= mix( 1. + .30 * m + .16 * vein - .5 * spot - .35 * smoothstep( .7, 1., x + vU.y * .2 ), .93, far ); n = normalize( n + dFdx( vP ) * 0. ); rough = .62; through = vK.z;`,
  stick: 'float g = vn( vec2( vU.x * 9., vP.y * 60. + vP.x * 45. + vP.z * 45. ) ); col *= .65 + .7 * g; rough = .9;',
  stone: 'float g = fb( vP.xz * 24. + vP.y * 31. ); col *= .55 + .9 * g; n = bump( n, vP, g * .010 ); rough = .86;',
  // grain that runs along the board, knots, cracks, grey where the weather gets to it, green and dark near the ground
  wood: `{ vec2 q = vU; float kn = 0.; { vec2 c = vec2( floor( q.x * 1.1 ) + .5, .0 ); float r = h1( c + vK.w * 91. ); vec2 e = ( vec2( fract( q.x * 1.1 ) - .3 - .4 * r, ( q.y - vK.w * 7. ) * 1.6 - ( r - .5 ) * .16 ) ) * vec2( 3.4, 11. ); kn = r > .45 ? exp( -dot( e, e ) * 2.6 ) : 0.; }
    if ( fract( vK.z ) > .25 ) { float r = length( q * vec2( 1., 1. ) - vec2( vK.w * 5., vK.w * 21. ) ); float g = vn( vec2( r * 90., 0. ) ); col *= .5 + .5 * g; rough = .95; }
    else { float w = fb( vec2( q.x * 1.3, q.y * 16. ) ) , y = q.y + kn * .05 + ( w - .5 ) * .02, g = vn( vec2( q.x * 2.2, y * 170. ) ) * .6 + vn( vec2( q.x * 6., y * 420. ) ) * .4, crack = smoothstep( .70, .80, vn( vec2( q.x * 1.1 + 40., y * 62. ) ) ) * smoothstep( .35, .6, vn( q * vec2( 2., 9. ) + 60. ) );
      float ft = clamp( length( fwidth( vU ) ) * 120., 0., 1. ); g = mix( g, .5, ft * .8 );
      vec3 grey = vec3( dot( col, vec3( .34 ) ) ) * vec3( 1.10, 1.04, .95 ); col = mix( col, grey, smoothstep( .25, .7, w + .2 ) * .85 ); col *= ( .50 + .85 * g ) * ( 1. - .75 * crack ) * ( 1. - .55 * kn ); n = bump( n, vP, ( g * .0016 - crack * .006 ) * ( 1. - ft ) );
      float damp = smoothstep( .75, .0, vP.y - uFloor + ( fb( vP.xz * 3. + vP.y * 2. ) - .5 ) * .9 ); col = mix( col, col * vec3( .42, .44, .30 ), damp * .85 ); float nail = smoothstep( .006, .004, length( vec2( abs( fract( q.x * .8 ) - .5 ) * 1.25 , abs( q.y - vK.w * 7. ) - .035 ) ) ); col = mix( col, vec3( .05, .025, .015 ), nail ); rough = .88; } }`,
  // mud plaster that has come off in sheets and shows the clay blocks behind it
  wall: `{ vec2 q = vU; float a = fb( q * 1.5 + 3. ), b = fb( q * 6. ), w0 = fb( q * 21. ), e = a * .68 + b * .22 + w0 * .10 + ( .55 - ( vP.y - uFloor ) * .16 ) * .20, fw = max( fwidth( e ), .004 ), off = smoothstep( .575 - fw, .575 + fw, e ), rim = smoothstep( .545, .572, e ) * ( 1. - off );
    vec2 qb = q + ( vec2( vn( q * 7. ), vn( q * 7. + 30. ) ) - .5 ) * .022, br = vec2( qb.x / .24 + .5 * mod( floor( qb.y / .098 ), 2. ) + .23 * h1( vec2( floor( qb.y / .098 ), 3. ) ), qb.y / .098 ), f = ( .5 - abs( fract( br ) - .5 ) ) * vec2( .24, .098 ); float joint = 1. - smoothstep( .003, .011, min( f.x, f.y ) + ( vn( q * 60. ) - .5 ) * .006 ), id = h1( floor( br ) ), grit = vn( q * 130. ) * .6 + vn( q * 320. ) * .4;
    float net = abs( vn( q * 3.1 + 20. ) - .5 ) + abs( vn( q * 9. + 9. ) - .5 ) * .25, crack = smoothstep( .022, .006, net );
    vec3 plaster = mix( vec3( .235, .198, .148 ), vec3( .130, .106, .078 ), smoothstep( .35, .7, fb( q * vec2( 2.2, .8 ) + 31. ) ) ) * ( .74 + .42 * grit ) * ( 1. - .7 * crack ), clay = mix( vec3( .150, .068, .036 ), vec3( .200, .108, .062 ), id ) * ( .55 + .7 * grit ); clay = mix( clay, vec3( .085, .070, .052 ) * ( .7 + .5 * grit ), joint ); clay = mix( clay, vec3( .115, .092, .066 ) * ( .6 + .7 * grit ), smoothstep( .42, .66, fb( q * 4.3 + 50. ) ) * .75 );
    float run = smoothstep( .55, .8, vn( vec2( q.x * 7., q.y * .5 ) ) ) * smoothstep( .8, 2.3, vP.y - uFloor ); plaster *= 1. - .5 * run; col = mix( plaster * ( 1. + .22 * rim ), clay * .8, off );
    float damp = smoothstep( .8, .0, vP.y - uFloor + ( b - .5 ) * 1.1 ); col = mix( col, col * vec3( .46, .42, .32 ), damp * .8 ); { float fd_ = clamp( length( fwidth( q ) ) * 90., 0., 1. ); n = bump( n, vP, ( ( 1. - smoothstep( .565, .59, e ) ) * .010 + b * .010 + ( grit * .0016 - joint * off * .005 - crack * .003 ) * ( 1. - fd_ ) ) ); col *= 1. - .45 * smoothstep( .0, .03, e - .575 ) * ( 1. - smoothstep( .03, .06, e - .575 ) ); } rough = .93; }`,
  zinc: `{ n = normalize( mix( n, vec3( 0., n.y < 0. ? -1. : 1., 0. ), smoothstep( .012, .035, fwidth( vU.x ) ) ) ); if ( v.y < 0. ) n = normalize( vec3( n.x, -abs( n.y ) - .6, n.z ) ); float a = fb( vP.xz * 2.1 + 4. ), b = vn( vU * vec2( 3., 60. ) ), r = smoothstep( .40, .62, a * .7 + b * .3 ); vec3 rust = mix( vec3( .20, .075, .030 ), vec3( .33, .16, .075 ), vn( vP.xz * 40. ) ); col = mix( vec3( .20, .205, .205 ) * ( .7 + .4 * b ), rust, r ); rough = mix( .42, .9, r ); metal = 1. - r; }`,
  soil: `{ float w = vK.x, dry = vK.z; vec2 q = vP.xz; vec4 s = texture( uCol, vec3( q / 1.9, 13. ) ), m = texture( uCol, vec3( q.yx / 1.7, 10. ) ), l = texture( uCol, vec3( q / 2.1 + .3, 6. ) ); vec3 ns = texture( uNrm, vec3( q / 1.9, 13. ) ).rgb, nl = texture( uNrm, vec3( q / 2.1 + .3, 6. ) ).rgb, nm = texture( uNrm, vec3( q.yx / 1.7, 10. ) ).rgb;
    float a = fb( q * 2.3 ), k = smoothstep( .35, .65, w + ( a - .5 ) * .8 ), g = fb( q * 34. ), peb = vn( q * 85. ); vec3 path = mix( vec3( .165, .118, .080 ), vec3( .105, .070, .046 ), smoothstep( .35, .7, a ) ) * ( .45 + 2.6 * dot( mix( s.rgb, m.rgb, .5 ), vec3( .333 ) ) / max( .35, 1. ) ) * ( .72 + .55 * g ), bed = mix( vec3( .060, .041, .027 ), l.rgb * vec3( .55, .48, .40 ), .55 ) * ( .7 + .6 * g );
    col = mix( path, bed, k ); vec2 b = mix( mix( ns.xy, nm.xy, .5 ), nl.xy, k ) * 2. - 1.; n = normalize( n + vec3( b.x, 0., -b.y ) * .9 ); { // the slope of the clods, measured in metres and not in pixels, so that it stays smooth close by
      float e = max( .004, length( fwidth( q ) ) * .7 ), h0 = g * .020 + smoothstep( .55, .9, peb ) * .004, hx = fb( ( q + vec2( e, 0. ) ) * 34. ) * .020 + smoothstep( .55, .9, vn( ( q + vec2( e, 0. ) ) * 85. ) ) * .004, hz = fb( ( q + vec2( 0., e ) ) * 34. ) * .020 + smoothstep( .55, .9, vn( ( q + vec2( 0., e ) ) * 85. ) ) * .004;
      n = normalize( n - vec3( hx - h0, 0., hz - h0 ) / e * .8 ); } rough = .94;
    if ( vK.w < h1( gl_FragCoord.xy + 3. ) ) discard; }`,
};

export class Prova {
  group = new THREE.Group();
  /** How many triangles stand in the corner. */
  triangles = 0;
  parts: [number, number][] = [];
  private map: THREE.WebGLRenderTarget;
  private own: Record<string, THREE.IUniform>;
  private r: THREE.WebGLRenderer;

  constructor(r: THREE.WebGLRenderer, level: Level) {
    this.r = r;
    const y = level.land(HUT.x, HUT.z), size = 4096, mat = new THREE.Matrix4();
    const depth = new THREE.DepthTexture(size, size, THREE.FloatType);
    depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.map = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, format: THREE.RedFormat });
    this.own = { ...level.flora!.light, uFine: { value: depth }, uFineM: { value: mat }, uFloor: { value: y }, uHut: { value: new THREE.Vector4(HUT.x, HUT.z, HUT.hx, HUT.hz) }, uMoveT: { value: null }, uMoveM: { value: level.movers.shadow.matrix } };
    level.flora!.clear((x, z) => inside(x, z) > 0.35);
    this.soil(level); this.litter(level); this.brush(level); this.shed(level, y); this.junk(level, y);
    this.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isMesh) { this.parts.push([Math.round(m.geometry.index!.count / 3), m.isInstancedMesh ? m.count : 1]); this.triangles += (m.geometry.index!.count / 3) * (m.isInstancedMesh ? m.count : 1); m.frustumCulled = false; m.matrixAutoUpdate = false; } });
    // the corner's own shadows, drawn once
    const c = new THREE.OrthographicCamera(-12, 12, 12, -12, 1, 60), mid = V(X, y + 0.8, Z), stage = new THREE.Scene(), was = r.getRenderTarget();
    c.position.copy(mid).addScaledVector(level.sunDir, 30); c.lookAt(mid); c.updateMatrixWorld();
    mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    stage.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); stage.add(this.group);
    this.own.uFine.value = null;
    r.setRenderTarget(this.map); r.clear(); r.render(stage, c); r.setRenderTarget(was);
    this.own.uFine.value = depth; stage.remove(this.group);
  }
  private coat(kind: Kind, instanced: boolean, both = false) {
    return new THREE.ShaderMaterial({
      uniforms: this.own, side: both ? THREE.DoubleSide : THREE.FrontSide, defines: instanced ? { MANY: '' } : {},
      vertexShader: `attribute vec3 aC; attribute vec4 aK; attribute vec4 aI; uniform mat4 uSunM, uFineM, uMoveM; uniform float uTime; uniform vec3 uGrid0, uGrid1, uDim; uniform vec4 uYs; uniform highp sampler3D uAmb;
        varying vec3 vP, vN, vC, vS, vF, vM, vUp, vDn; varying vec4 vK; varying vec2 vU; varying float vR;
        vec3 air( vec3 w, float side ) { vec3 g = vec3( ( w.xz - uGrid0.xy ) / uGrid1.xy, .4 ); return textureLod( uAmb, vec3( ( g.x + .5 ) / uDim.x, ( g.y + .5 ) / uDim.y, ( g.z + .5 + side * 4. ) / 8. ), 0. ).rgb; }
        void main(){ vec4 w = vec4( position, 1. ); vec3 n = normal; vC = aC; vK = aK; vU = uv; vR = 0.;
          #ifdef MANY
            w = instanceMatrix * w; n = normalize( mat3( instanceMatrix ) * n ); vC *= aI.rgb; vR = aI.w;
            float t = uTime * 1.5 + instanceMatrix[ 3 ].x * .9 + aI.w * 5.; w.xyz += vec3( sin( t ) + .4 * sin( t * 2.9 ), 0., .7 * cos( t * .8 ) ) * aK.y;
          #endif
          w = modelMatrix * w; vP = w.xyz; vN = n; vS = ( uSunM * w ).xyz; vF = ( uFineM * w ).xyz; vM = ( uMoveM * w ).xyz; vUp = air( w.xyz, 0. ); vDn = air( w.xyz, 1. ); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${SHADOW.read}
        uniform highp sampler2DShadow uSunT, uFine, uMoveT; uniform vec3 uSunC, uSunD, uSoft; uniform vec4 uFlash, uHut; uniform float uFloor; uniform mediump sampler2DArray uCol, uNrm;
        varying vec3 vP, vN, vC, vS, vF, vM, vUp, vDn; varying vec4 vK; varying vec2 vU; varying float vR;
        ${TOOLS} ${BUMP}
        float sun() { float f = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); mat2 t = mat2( cos( f ), sin( f ), -sin( f ), cos( f ) ); vec3 q = vS; q.z += uSoft.z; float a = uSoft.y, b = 1., c = 1.;
          if ( all( greaterThan( q, vec3( 0. ) ) ) && all( lessThan( q, vec3( 1. ) ) ) ) { a = 0.; for ( int i = 0; i < 4; i++ ) { float o = float( i ); a += .25 * shadowAt( uSunT, vec3( q.xy + t * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 4. ) * uSoft.x, q.z ) ); } }
          if ( a > 0. ) { b = 0.; for ( int i = 0; i < 6; i++ ) { float o = float( i ); b += shadowAt( uFine, vec3( vF.xy + t * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 6. ) * .00042, vF.z - .00022 ) ) / 6.; }
            if ( all( greaterThan( vM, vec3( 0. ) ) ) && all( lessThan( vM, vec3( 1. ) ) ) ) c = shadowAt( uMoveT, vec3( vM.xy, vM.z - .0006 ) ); }
          return a * b * c; }
        void main(){ vec3 col = vC, n = normalize( vN ), v = normalize( cameraPosition - vP ); float rough = .8, metal = 0., through = 0., ao = vK.x;${kind === 'soil' ? ' ao = 1.;' : ''}
          ${both ? 'if ( ! gl_FrontFacing ) n = -n;' : ''} ${SKIN[kind]}
          // little of the sky gets under a roof, and only near the opening
          vec2 q = abs( vP.xz - uHut.xy ) - uHut.zw; float in_ = smoothstep( .10, -.35, max( q.x, q.y ) ) * step( vP.y, uFloor + 2.75 ), door = exp( -length( vec2( vP.x - uHut.x - uHut.z, vP.z - uHut.y - .55 ) ) * .85 ); ao *= mix( 1., .07 + .42 * door, in_ );
          float wallside = smoothstep( .9, .0, max( q.x, q.y ) ) * smoothstep( .7, .0, vP.y - uFloor ) * ( 1. - in_ ); ao *= 1. - .45 * wallside;
          float nl = dot( n, uSunD ), sh = uSunC.r > 0. ? sun() : 0.; vec3 L = uSunC * sh, amb = mix( vDn, vUp, n.y * .5 + .5 ) * ao, h = normalize( v + uSunD ); float nh = max( dot( n, h ), 0. ), a2 = rough * rough * rough * rough, d = nh * nh * ( a2 - 1. ) + 1., nv = max( dot( n, v ), .05 ), b0 = mix( .04, .6, metal ), fr = b0 + ( 1. - b0 ) * pow( 1. - max( dot( v, h ), 0. ), 5. ), fa = ( b0 + max( 1. - rough - b0, 0. ) * pow( 1. - nv, 5. ) ) * ( 1. - rough * .75 );
          vec3 f0 = mix( vec3( 1. ), col, metal ), o = col * ( 1. - metal * .85 ) * ( amb + L * max( nl, 0. ) ) + f0 * L * max( nl, 0. ) * min( a2 / ( d * d ) * fr * .25, 6. ) + f0 * vUp * ao * fa;
          o += col * vec3( 1.25, 1., .6 ) * through * ( L * max( -nl, 0. ) * .8 + vUp * ao * .18 );
          vec3 fd = uFlash.xyz - vP; o += col * vec3( 1., .69, .4 ) * uFlash.w * max( dot( n, normalize( fd ) ), .1 ) / ( 1. + dot( fd, fd ) ); gl_FragColor = vec4( o * .3183, 1. ); }`,
    });
  }
  private many(g: THREE.BufferGeometry, kind: Kind, list: { m: THREE.Matrix4; c: number[] }[], both = false) {
    const q = new THREE.InstancedMesh(g, this.coat(kind, true, both), list.length), a = new Float32Array(list.length * 4), r = dice(list.length + 5);
    list.forEach((e, i) => { q.setMatrixAt(i, e.m); a.set([e.c[0], e.c[1], e.c[2], r()], i * 4); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4));
    this.group.add(q);
  }
  /** Height of the new soil: the old one with ruts, clods and heaps. */
  private y(level: Level, x: number, z: number) { const w = wild(x, z), i = inside(x, z); return level.land(x, z) + (0.018 + w * 0.05 * cloud(x * 1.3, z * 1.3) + (cloud(x * 3.7, z * 3.7) - 0.5) * 0.045 + (noise(x * 15, z * 15) - 0.5) * 0.010) * i - (1 - i) * 0.012 + 0.004; }
  private soil(level: Level) {
    const s = new Shape(), e = 0.09, nx = Math.round((RX * 2.2) / e), nz = Math.round((RZ * 2.2) / e), x0 = X - RX * 1.1, z0 = Z - RZ * 1.1, id = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * e, z = z0 + j * e, k = inside(x, z); if (k <= 0) continue; const h = this.y(level, x, z), n = V(this.y(level, x - e, z) - this.y(level, x + e, z), 2 * e, this.y(level, x, z - e) - this.y(level, x, z + e)).normalize(); id[j * (nx + 1) + i] = s.v(V(x, h, z), n, [1, 1, 1], [wild(x, z), 0, 0, Math.min(1, k * 1.8)]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = id[j * (nx + 1) + i], b = id[j * (nx + 1) + i + 1], c = id[(j + 1) * (nx + 1) + i], d = id[(j + 1) * (nx + 1) + i + 1]; if (Math.min(a, b, c, d) >= 0) s.I.push(a, c, d, a, d, b); }
    this.group.add(new THREE.Mesh(s.geometry(), this.coat('soil', false)));
  }
  /** Is there room for something here? Not in the walls. */
  private free(x: number, z: number, m = 0) { const a = Math.abs(x - HUT.x) - HUT.hx, b = Math.abs(z - HUT.z) - HUT.hz; return Math.max(a, b) > m || Math.max(a, b) < -0.12 - m; }
  private litter(level: Level) {
    const r = dice(3), lie = (x: number, z: number, up: number, size: number, tilt: number, lift = 0) => { const e = 0.06, n = V(this.y(level, x - e, z) - this.y(level, x + e, z), 2 * e, this.y(level, x, z - e) - this.y(level, x, z + e)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * tilt, r() * TAU, (r() - 0.5) * tilt, 'YXZ'))); return new THREE.Matrix4().compose(V(x, this.y(level, x, z) + up + lift, z), q, V(size, size, size)); };
    const spot = (want: (w: number, x: number, z: number) => number): [number, number, number] | null => { const x = X + (r() * 2 - 1) * RX, z = Z + (r() * 2 - 1) * RZ, k = inside(x, z), w = wild(x, z); return r() < k * want(w, x, z) && this.free(x, z) ? [x, z, w] : null; };
    // dead leaves: pale and grey on top, dark and flat underneath; the wind has heaped them where nobody walks
    const DRY = [[0.42, 0.30, 0.18], [0.34, 0.22, 0.125], [0.27, 0.165, 0.09], [0.46, 0.36, 0.24], [0.36, 0.30, 0.22], [0.22, 0.13, 0.075], [0.40, 0.25, 0.10], [0.24, 0.22, 0.10]];
    for (let v = 0; v < 7; v++) {
      const s = new Shape(), q = dice(20 + v), curl = [0.5, 1.6, -0.7, 2.3, 0.9, -1.4, 0.2][v];
      s.leaf(V(-0.5, 0.02 + Math.max(0, -curl) * 0.16, 0), V(1, -Math.max(0, curl) * 0.05, 0).normalize(), V(0, 1, 0), 1, [0.52, 0.45, 0.62, 0.5, 0.36, 0.55, 0.6][v], curl, [0.25, 0.6, -0.3, 0.8, 0.35, 0.5, 0.12][v], 4, [1, 1, 1], [1, 0, 0.55], [0, 0, 2, 1, 1, 0, 2][v], q);
      if (v < 3) s.tube([V(-0.72, 0.03, 0.02), V(-0.5, 0.02 + Math.max(0, -curl) * 0.16, 0)], 0.008, 0.012, 3, [0.7, 0.6, 0.5]);
      const list: { m: THREE.Matrix4; c: number[] }[] = [];
      for (let i = 0; i < 26000 && list.length < 7000; i++) { const p = spot((w, x, z) => (0.10 + 0.90 * w) * (0.25 + 0.95 * step(0.36, 0.62, cloud(x * 0.8 + 3, z * 0.8)))); if (!p) continue; const up = r() * r() * 0.045 * p[2], c = DRY[Math.floor(r() * DRY.length)], k = (0.42 + 0.58 * step(0, 0.03, up + 0.006)) * (0.42 + r() * 0.42); list.push({ m: lie(p[0], p[1], up + 0.003, 0.055 + r() * r() * 0.10, 0.35 + p[2] * 0.7), c: c.map((a) => a * k) }); }
      this.many(s.geometry(), 'leaf', list, true);
    }
    // twigs
    for (let v = 0; v < 5; v++) {
      const s = new Shape(), q = dice(40 + v), pts = [V(-0.5, 0, 0)]; for (let i = 1; i < 6; i++) pts.push(V(-0.5 + i * 0.2, (q() - 0.3) * 0.05, pts[i - 1].z + (q() - 0.5) * 0.11));
      s.tube(pts, 0.014, 0.006, 5, [1, 1, 1], 0, v);
      for (let b = 0; b < 3; b++) { const o = pts[1 + b], d = V(0.12 + q() * 0.14, 0.02 + q() * 0.07, (q() - 0.5) * 0.4); s.tube([o, o.clone().addScaledVector(d, 0.5).add(V(0, 0.01, 0.01)), o.clone().add(d)], 0.007, 0.003, 4, [0.95, 0.95, 0.95]); }
      const list: { m: THREE.Matrix4; c: number[] }[] = []; for (let i = 0; i < 9000 && list.length < 620; i++) { const p = spot((w) => 0.12 + 0.88 * w); if (!p) continue; const k = 0.6 + r() * 0.7; list.push({ m: lie(p[0], p[1], 0.012 + r() * 0.03, 0.14 + r() * r() * 0.85, 0.3), c: [0.15 * k, 0.115 * k, 0.083 * k] }); }
      this.many(s.geometry(), 'stick', list);
    }
    for (let v = 0; v < 4; v++) {
      const g = new THREE.IcosahedronGeometry(0.5, v ? 0 : 1), s = new Shape(), P = g.attributes.position, q = V(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const n = q.clone().normalize(), d = Math.min(0.92, 0.62 + 0.75 * noise(n.x * 2.6 + v * 9 + 5, n.y * 2.6 + n.z * 2.1 + 5)); s.I.push(s.v(V(n.x * d * 0.55, n.y * d * 0.36, n.z * d * 0.45), n, [1, 1, 1], [1, 0])); }
      const geo = s.geometry(), list: { m: THREE.Matrix4; c: number[] }[] = []; if (!v) geo.computeVertexNormals();
      for (let i = 0; i < 9000 && list.length < 1100; i++) { const p = spot((w) => 1 - 0.6 * w); if (!p) continue; const k = 0.7 + r() * 0.6, e = r(); list.push({ m: lie(p[0], p[1], 0.001, 0.010 + Math.pow(r(), 9) * 0.10, 0.9), c: [0.135 * k, (0.108 - e * 0.015) * k, (0.083 - e * 0.02) * k] }); }
      this.many(geo, 'stone', list);
    }
  }
  private brush(level: Level) {
    const r = dice(9), at = (x: number, z: number, s: number, sy = s) => new THREE.Matrix4().compose(V(x, this.y(level, x, z) - 0.01, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.2)), V(s, sy, s));
    const scatter = (n: number, tries: number, want: (w: number, x: number, z: number) => number, f: (x: number, z: number) => { m: THREE.Matrix4; c: number[] }, room = 0.15) => { const list: { m: THREE.Matrix4; c: number[] }[] = []; for (let i = 0; i < tries && list.length < n; i++) { const x = X + (r() * 2 - 1) * RX, z = Z + (r() * 2 - 1) * RZ; if (r() < inside(x, z) * want(wild(x, z), x, z) && Math.max(Math.abs(x - HUT.x) - HUT.hx, Math.abs(z - HUT.z) - HUT.hz) > room) list.push(f(x, z)); } return list; };
    const clump = (x: number, z: number) => step(0.44, 0.64, cloud(x * 0.55 + 20, z * 0.55 + 4));
    // dry grass: thin blades that bow and break
    for (let v = 0; v < 4; v++) {
      const s = new Shape(), q = dice(60 + v);
      for (let i = 0; i < 46; i++) { const a = q() * TAU, l = 0.35 + q() * 0.75, lean = 0.12 + q() * q() * 1.0, w = 0.0035 + q() * 0.004, o = V(Math.sin(a) * q() * 0.07, 0, Math.cos(a) * q() * 0.07), side = V(Math.cos(a), 0, -Math.sin(a)), base = s.P.length / 3, n = 3, tone = 0.75 + q() * 0.5; let p = o.clone(), e = lean * 0.3; for (let k = 0; k <= n; k++) { const t = k / n, nn = V(-Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); for (const d of [-1, 1]) s.v(p.clone().addScaledVector(side, d * w * (1 - t * 0.85)), nn, [tone, tone, tone * 0.95], [0.10 + 0.9 * Math.min(1, t * 1.3), 0.020 * t * t * l, 0.7], (d + 1) / 2, t); e += (lean / n) * 1.6; p.add(V(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)).multiplyScalar(l / n)); } for (let k = 0; k < n; k++) { const b = base + k * 2; s.I.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
      this.many(s.geometry(), 'leaf', scatter(190, 12000, (w, x, z) => w * w * (0.02 + 0.98 * clump(x, z) ** 2), (x, z) => { const k = 0.75 + r() * 0.5, g = r() < 0.16 ? 1 : 0; return { m: at(x, z, 0.7 + r() * 0.6, 0.35 + r() * 0.6), c: g ? [0.085 * k, 0.095 * k, 0.034 * k] : [0.205 * k, 0.140 * k, 0.070 * k] }; }, 0.05), true);
    }
    // bushes that branch and branch again; some have kept their leaves
    for (let v = 0; v < 5; v++) {
      const s = new Shape(), leaves = new Shape(), q = dice(80 + v), green = v > 2;
      const grow = (o: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, depth: number) => {
        const pts = [o], n = depth > 1 ? 3 : 2; let e = d.clone(); for (let i = 0; i < n; i++) { e = e.add(V((q() - 0.5) * 0.5, (q() - 0.35) * 0.3, (q() - 0.5) * 0.5)).normalize(); pts.push(pts[i].clone().addScaledVector(e, len / n)); }
        s.tube(pts, rad, rad * 0.55, depth > 1 ? 5 : 3, [1, 1, 1], 0.010, q() * 9);
        if (depth <= 1) for (let i = 0; i < (green ? 5 : 1); i++) { if (!green && q() > 0.35) continue; const b = pts[1 + Math.floor(q() * n)], a = q() * TAU, f = V(Math.sin(a), 0.1 + q() * 0.5, Math.cos(a)).normalize(); leaves.leaf(b, f, V(0, 1, 0), 0.055 + q() * 0.06, 0.032 + q() * 0.028, -0.4 - q() * 0.7, 0.3, 3, [0.7 + q() * 0.6, 0.75 + q() * 0.5, 0.7 + q() * 0.4], [0.35 + 0.65 * Math.min(1, b.y / 0.9), 0.012 * b.y, 0.6], 0, q); }
        if (depth > 0) for (let i = 0, m = depth > 2 ? 4 : 3; i < m; i++) { const b = pts[1 + Math.floor(q() * n)], a = q() * TAU, f = e.clone().multiplyScalar(0.7).add(V(Math.sin(a) * 0.8, 0.15 + q() * 0.4, Math.cos(a) * 0.8)).normalize(); grow(b, f, len * (0.55 + q() * 0.25), rad * 0.55, depth - 1); }
      };
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + q(); grow(V(Math.sin(a) * 0.04, -0.02, Math.cos(a) * 0.04), V(Math.sin(a) * (0.35 + q() * 0.6), 1, Math.cos(a) * (0.35 + q() * 0.6)).normalize(), 0.40 + q() * 0.25, 0.008, 3); }
      const list = scatter(green ? 13 : 24, 4000, (w, x, z) => (w > 0.95 ? 1 : 0) * (0.1 + 0.9 * clump(x + 5, z)), (x, z) => ({ m: at(x, z, 0.75 + r() * 0.75), c: [1, 1, 1] }), 0.35), wood = list.map((e) => ({ m: e.m, c: green ? [0.085, 0.064, 0.045] : [0.175, 0.135, 0.098] })), leaf = list.map((e) => ({ m: e.m, c: green ? [0.060, 0.082, 0.026] : [0.19, 0.105, 0.045] }));
      this.many(s.geometry(), 'stick', wood); this.many(leaves.geometry(), 'leaf', leaf, true);
    }
  }
  private shed(level: Level, y: number) {
    const r = dice(77), s = new Shape(), w = new Shape(), t = new Shape(), { x, z, hx, hz, h } = HUT, wood = () => { const k = 0.7 + r() * 0.6; return [0.165 * k, 0.110 * k, 0.070 * k]; };
    const board = (cx: number, cy: number, cz: number, L: number, H: number, T: number, ry: number, rz = 0, rx = 0) => s.board(new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)), L, H, T, wood(), 0, r, 0.05);
    const post = (px: number, pz: number, H: number, q = 0.11) => board(px, y + H / 2 - 0.15, pz, H + 0.3, q, q, 0, Math.PI / 2 + (r() - 0.5) * 0.03);
    // posts and beams; the roof falls towards the back
    for (const [a, b] of [[1, -1], [1, 1], [-1, -1], [-1, 1], [1, 0.03], [1, 0.42]]) post(x + a * hx, z + b * hz, a > 0 ? h + 0.25 : h - 0.1);
    board(x + hx, y + h + 0.12, z, hz * 2 + 0.5, 0.12, 0.09, Math.PI / 2, 0.012); board(x - hx, y + h - 0.22, z, hz * 2 + 0.5, 0.12, 0.09, Math.PI / 2);
    for (let i = 0; i < 5; i++) board(x, y + h + 0.03, z - hz + (i / 4) * hz * 2, hx * 2 + 0.9, 0.10, 0.05, 0, 0.10);
    // boards with gaps on the sunny side and round the front; some are gone or hang by one nail
    for (const side of [-1, 1]) for (let i = 0, a = 0.12; a < h - 0.1; i++) { const H = 0.13 + r() * 0.06; if (!(side < 0 && (i === 6 || i === 10)) && r() > 0.05) board(x + (r() - 0.5) * 0.03, y + a + H / 2, z + side * (hz + 0.065), hx * 2 + 0.16 + r() * 0.12, H, 0.024, 0, (r() - 0.5) * 0.016 + (side < 0 && i === 4 ? 0.09 : 0)); a += H + 0.012 + r() * (side < 0 ? 0.035 : 0.012); }
    for (let i = 0, a = 0.10; a < h; i++) { const H = 0.13 + r() * 0.06; if (i !== 8) board(x + hx + 0.07, y + a + H / 2, z + (hz + 0.42 * hz) / 2 + 0.03, hz * 0.58 + 0.08 + r() * 0.1, H, 0.024, Math.PI / 2, (r() - 0.5) * 0.02 + (i === 9 ? -0.16 : 0)); a += H + 0.010 + r() * 0.022; }
    for (let i = 0, a = 0.1; a < h - 0.2; i++) { const H = 0.14 + r() * 0.05; board(x - hx - 0.07, y + a + H / 2, z, hz * 2 + 0.1, H, 0.024, Math.PI / 2, (r() - 0.5) * 0.01); a += H + 0.008 + r() * 0.02; }
    for (const b of [0.03, 0.42]) board(x + hx + 0.075, y + 1.05, z + b * hz, 2.1, 0.09, 0.03, 0, Math.PI / 2); board(x + hx + 0.08, y + 2.1, z + 0.225 * hz, 1.2, 0.11, 0.03, Math.PI / 2, 0.02);
    // the door has come off its upper hinge
    { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.03, 0.55, 0.075, 'YXZ')).setPosition(x + hx + 0.48, y + 0.98, z + 0.03 * hz - 0.28); for (let i = 0; i < 5; i++) s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(-0.36 + i * 0.18, 0, 0)), 1.85 + r() * 0.06, 0.172, 0.026, wood(), 0, r, 0.07); for (const a of [-0.6, 0.6]) s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(a < 0 ? 0.02 : -0.03).setPosition(0, a, 0.03)), 0.86, 0.11, 0.028, wood(), 0, r); s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(0.95).setPosition(0, 0, 0.03)), 1.32, 0.09, 0.026, wood(), 0, r); }
    // the rest of the front is mud on clay, uneven and thicker at its foot
    { const a0 = z - hz - 0.06, a1 = z + 0.03 * hz - 0.05, n = 60, m = 60; for (const side of [1, -1]) { const base = w.P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const pz = a0 + ((a1 - a0) * i) / n, py = (j / m) * (h + 0.02), d = 0.07 + 0.07 * Math.exp(-py * 2.4) + (cloud(pz * 1.4 + side * 9, py * 1.4) - 0.5) * 0.09; w.v(V(x + hx + side * d + 0.02, y - 0.06 + py, pz), V(side, 0, 0), [1, 1, 1], [1, 0], pz + side * 7, py); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = base + j * (n + 1) + i; if (side > 0) w.I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); else w.I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } }
    // corrugated sheets, bent and slipped, one of them gone
    for (let i = 0; i < 6; i++) { if (i === 1) continue; const W = 0.98, L = hx * 2 + 1.0 + (i === 3 ? 0.35 : 0), nx = 96, nl = 10, base = t.P.length / 3, z0 = z - hz - 0.35 + i * 0.94, dy = r() * 0.03 + (i % 2) * 0.014, turn = (r() - 0.5) * 0.05, slip = i === 3 ? 0.3 : (r() - 0.5) * 0.14; for (let j = 0; j <= nl; j++) for (let k = 0; k <= nx; k++) { const a = j / nl, u = k / nx, px = (a - 0.5) * L, q = u * W, ph = q * TAU / 0.076, bend = (a > 0.9 ? (a - 0.9) * (i === 4 ? 1.8 : -0.5) : 0) * (u - 0.3), yy = 0.011 * Math.sin(ph) + bend + (cloud(px * 1.2 + i * 7, q * 2) - 0.5) * 0.04, sl = 0.011 * Math.cos(ph) * (TAU / 0.076); t.v(V(x + px + slip, y + h + 0.13 + dy + yy + px * 0.10, z0 + q + px * turn), V(-0.1, 1, -sl).normalize(), [1, 1, 1], [1, 0], q, a * L); } for (let j = 0; j < nl; j++) for (let k = 0; k < nx; k++) { const q = base + j * (nx + 1) + k; t.I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    const wall = w.geometry(); wall.computeVertexNormals();
    this.group.add(new THREE.Mesh(s.geometry(), this.coat('wood', false, true)), new THREE.Mesh(wall, this.coat('wall', false, true)), new THREE.Mesh(t.geometry(), this.coat('zinc', false, true)));
    const box = (cx: number, cz: number, ax: number, az: number) => level.add({ x: cx, y: y + 1.2, z: cz, hx: ax, hy: 1.4, hz: az, c: 1, s: 0, mat: 'oldwood', round: false, off: false, q: 0 });
    box(x, z - hz, hx + 0.1, 0.1); box(x, z + hz, hx + 0.1, 0.1); box(x - hx, z, 0.1, hz); box(x + hx, z - hz * 0.49, 0.15, hz * 0.5); box(x + hx, z + hz * 0.71, 0.1, hz * 0.3); level.refit(V(x, y, z), 4);
  }
  /** What has been left lying about: boards, a pallet against the wall, a crate, a log. */
  private junk(level: Level, y: number) {
    const r = dice(55), s = new Shape(), wood = (k = 0.7 + r() * 0.6) => [0.165 * k, 0.118 * k, 0.080 * k], put = (m: THREE.Matrix4, L: number, H: number, T: number, k?: number) => s.board(m, L, H, T, wood(k), 0, r, 0.09), M = (px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(px, py, pz);
    for (const [a, b, ry, up] of [[-28.4, 17.3, 0.5, 0.05], [-28.2, 17.6, 0.32, 0.08], [-28.5, 17.1, 0.9, 0.11], [-27.0, 21.9, 2.4, 0.05], [-26.7, 22.3, 2.7, 0.08], [-22.6, 17.0, 1.2, 0.05], [-29.1, 22.4, 0.2, 0.06]] as const) put(M(a, this.y(level, a, b) + up, b, Math.PI / 2 + (r() - 0.5) * 0.12, ry, (r() - 0.5) * 0.06), 1.0 + r() * 1.3, 0.13 + r() * 0.05, 0.024);
    const pallet = (m: THREE.Matrix4) => { for (let i = 0; i < 6; i++) if (i !== 3) put(m.clone().multiply(M(0, -0.5 + i * 0.2, 0.06)), 1.15, 0.12, 0.02); for (const a of [-0.52, 0, 0.52]) put(m.clone().multiply(M(a, 0, 0, 0, 0, Math.PI / 2)), 1.12, 0.09, 0.09); for (const a of [-0.45, 0, 0.45]) put(m.clone().multiply(M(0, a, -0.055)), 1.15, 0.11, 0.02); };
    pallet(M(HUT.x + HUT.hx + 0.42, y + 0.56, HUT.z - 1.45, -0.26, Math.PI / 2, 0.03)); pallet(M(-27.4, this.y(level, -27.4, 16.0) + 0.12, 16.0, -Math.PI / 2, 0.4, 0));
    { const m = M(-28.6, y + 0.27, 21.5, 0, 0.5, 0.02); for (const [px, pz, ry] of [[0, 0.3, 0], [0, -0.3, 0], [0.4, 0, Math.PI / 2], [-0.4, 0, Math.PI / 2]] as const) for (let i = 0; i < 3; i++) put(m.clone().multiply(M(px, -0.17 + i * 0.17, pz, 0, ry, (r() - 0.5) * 0.02)), ry ? 0.6 : 0.82, 0.15, 0.018); for (let i = 0; i < 3; i++) put(m.clone().multiply(M(0, 0.27 + (i === 2 ? 0.03 : 0), -0.2 + i * 0.2, Math.PI / 2, i === 2 ? 0.2 : 0, 0)), 0.86, 0.18, 0.018); }
    this.group.add(new THREE.Mesh(s.geometry(), this.coat('wood', false, true)));
    const log = new Shape(), pts = Array.from({ length: 9 }, (_, i) => { const a = -24.6 + i * 0.32, b = 15.1 + i * 0.13 + Math.sin(i) * 0.03; return V(a, this.y(level, a, b) + 0.12, b); }); log.tube(pts, 0.17, 0.12, 14, [0.10, 0.076, 0.055], 0, 4); this.group.add(new THREE.Mesh(log.geometry(), this.coat('stone', false, true)));
  }
  update(level: Level) { this.own.uMoveT.value = level.movers.shadow.map?.depthTexture ?? null; }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.map.dispose(); this.map.depthTexture?.dispose(); void this.r; }
}
