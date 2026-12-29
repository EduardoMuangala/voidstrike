import * as THREE from 'three';

/** Tools to build small things densely: shapes with their own colours, and the skins that are worked out per pixel instead of read from pictures. */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export function dice(seed: number) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
export const cloud = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;
export const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Triangles with a colour and, in `k`, how dark (x), how much the wind moves them (y), and two numbers for the surface (z, w). */
export class Shape {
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

export const TOOLS = `
  float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1., 0. ) ), f.x ), mix( h1( i + vec2( 0., 1. ) ), h1( i + 1. ), f.x ), f.y ); }
  float fb( vec2 p ) { return vn( p ) * .5 + vn( p * 2.03 + 5. ) * .27 + vn( p * 4.1 + 11. ) * .15 + vn( p * 8.3 + 3. ) * .08; }`;
/** Turns the slope of a height, measured between neighbouring pixels, into a bump. */
export const BUMP = 'vec3 bump( vec3 n, vec3 p, float h ) { vec3 a = dFdx( p ), b = dFdy( p ), r1 = cross( b, n ), r2 = cross( n, a ); float d = dot( a, r1 ); vec3 g = sign( d ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ); return normalize( abs( d ) * n - g ); }';

export type Kind = 'leaf' | 'stick' | 'stone' | 'wood' | 'wall' | 'zinc';
export const SKIN: Record<Kind, string> = {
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
};

