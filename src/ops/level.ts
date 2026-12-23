import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRIME, grime, levelMaterial, plain, stack, type LevelMaps } from './surface';

/** Oriented box: centre, half size, yaw. */
interface Collider { x: number; y: number; z: number; hx: number; hy: number; hz: number; c: number; s: number; mat: string }
interface LevelData {
  sun: number[]; sunE: number[]; sky: number[]; scale: number; height: number;
  /** The strong light is a lamp, so it goes out with the others. */
  flood: boolean;
  /** 0 town, 1 harbour at night, 2 hills at sunrise. */
  backdrop: number;
  /** Exposure key, most gain, thickness of the air and strength of the sun shafts. */
  look: number[];
  /** What the shadow maps cover: centre, half width, half height. */
  shadow: number[];
  /** Rooms: x0, x1, z0, z1 and which reflection they use. The first match counts. */
  zones: number[][];
  /** Where each reflection is captured from. */
  eyes: number[][];
  inside: number[];
  /** Rooms with a roof, where it does not rain. */
  roofs?: number[][];
  /** A demanding view: x, y, z and turn. */
  heavy: number[];
  tiles: string[];
  /** Tile (-1 plain), metalness, roughness, kind, then tint or emitted light. */
  materials: Record<string, number[]>;
  colliders: [number, number, number, number, number, number, number, string][];
  probes: { origin: number[]; step: number[]; dim: number[]; lit: string; dark: string };
}
export interface RayHit { t: number; n: THREE.Vector3; mat: string }

/** Layers that only the shadow maps see: the building, and what moves in it. */
export const SHADE = 2, MOVING = 3;
const CELL = 0.25;
const unpack = (t: string) => Float32Array.from(new Uint16Array(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer), (v) => v / 500);

export class Level {
  group = new THREE.Group();
  sunDir = new THREE.Vector3();
  sun = new THREE.DirectionalLight();
  /** Adds no light, only the shadows of what moves. The building's own never change. */
  movers = new THREE.DirectionalLight(0, 0);
  env: THREE.Texture[] = [];
  weave!: THREE.Texture;
  private data!: LevelData;
  private cols: Collider[] = [];
  private gx = 0;
  private gz = 0;
  private gw = 0;
  private gh = 0;
  private grid!: Uint8Array;
  /** Double precision: rounded costs would look like improvements and start the search all over. */
  private cost?: Float64Array;
  private done?: Uint8Array;
  private from?: Int32Array;
  private lit!: Uint8Array;
  /** Is the electricity on? */
  powered = true;
  private bulbs = { value: 1 };
  private clock = { value: 0 };
  private maps2!: { on: THREE.Texture; off: THREE.Texture };
  private amb!: { on: Float32Array; off: Float32Array };
  /** Ground lower than the floor: x0, x1, z0, z1, height. */
  pits: number[][] = [];
  private mesh!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private envs = { value: [] as THREE.Texture[] };
  private maps!: LevelMaps;

  async load(gltf: GLTFLoader, r: THREE.WebGLRenderer, base: string, name: string) {
    const im = new THREE.ImageLoader(), tl = new THREE.TextureLoader(), dir = `${base}maps/${name}/`;
    const data = await fetch(dir + 'level.json').then((q) => q.json() as Promise<LevelData>);
    const T = data.tiles;
    const [g, on, off, ...tiles] = await Promise.all([
      gltf.loadAsync(dir + 'level.glb'), tl.loadAsync(dir + 'light.webp'), tl.loadAsync(dir + 'dark.webp'),
      ...['c', 'n'].flatMap((k) => T.map((n) => im.loadAsync(`${base}tex/${n}_${k}.webp`))),
    ]);
    this.data = data;
    for (const t of [on, off]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;
      t.channel = 1;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      r.initTexture(t);
    }
    this.maps2 = { on, off };
    this.amb = { on: unpack(data.probes.lit), off: unpack(data.probes.dark) };
    this.weave = new THREE.Texture(tiles[T.length + T.indexOf('fabric')]);
    this.weave.wrapS = this.weave.wrapT = THREE.RepeatWrapping;
    this.weave.needsUpdate = true;
    const mat = levelMaterial(on, data.scale, this.maps = {
      color: stack(r, [...tiles.slice(0, T.length), plain('#fff')], true),
      bump: stack(r, [...tiles.slice(T.length), plain('rgb(128,128,255)')], false),
      grime: grime(r), env: this.envs, power: this.bulbs, time: this.clock,
    });
    mat.shadowSide = THREE.FrontSide;

    const src: { m: THREE.Mesh; name: string }[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) src.push({ m, name: (m.material as THREE.Material).name }); });
    this.merge(src, mat);

    for (const [x, y, z, hx, hy, hz, r, mat] of data.colliders) this.cols.push({ x, y, z, hx, hy, hz, c: Math.cos(r), s: Math.sin(r), mat });
    const [x0, x1, z0, z1] = data.inside;
    this.gx = Math.floor(x0) - 0.5;
    this.gz = Math.floor(z0) - 0.5;
    const GW = this.gw = Math.ceil((x1 + 0.5 - this.gx) / CELL), GH = this.gh = Math.ceil((z1 + 0.5 - this.gz) / CELL), GX = this.gx, GZ = this.gz;
    this.grid = new Uint8Array(GW * GH);
    this.lit = new Uint8Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) this.grid[j * GW + i] = this.blocked(GX + (i + 0.5) * CELL, GZ + (j + 0.5) * CELL, 0.3) ? 1 : 0;

    this.sunDir.fromArray(data.sun);
    const e = new THREE.Color().fromArray(data.sunE);
    this.sun.intensity = e.r;
    this.sun.color.setRGB(1, e.g / e.r, e.b / e.r);
    for (const [l, w, layer] of [[this.sun, 4096, SHADE], [this.movers, 2048, MOVING]] as [THREE.DirectionalLight, number, number][]) {
      const [cx, cy, cz, sw, sh] = data.shadow;
      l.position.set(cx, cy, cz).addScaledVector(this.sunDir, 45);
      l.target.position.set(cx, cy, cz);
      l.castShadow = true;
      const s = l.shadow, c = s.camera;
      c.left = -sw; c.right = sw; c.top = sh; c.bottom = -sh; c.near = 5; c.far = 90;
      c.layers.set(layer);
      s.mapSize.set(w, w / 2 * (sh / sw > 0.6 ? 2 : 1));
      s.bias = -0.0006;
      s.normalBias = 0.02;
      s.radius = (w / 1600) * (13 / sw); // about 2 cm of soft edge, as from a real window
      s.autoUpdate = false;
      s.needsUpdate = true;
      this.group.add(l, l.target);
    }
    // where someone standing would touch the sun
    const o = new THREE.Vector3();
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) for (let y = 0.15; y < 1.9; y += 0.35) {
      o.set(GX + (i + 0.5) * CELL, y, GZ + (j + 0.5) * CELL);
      if (this.lit[j * GW + i] || this.outside(o.x, o.z)) continue;
      if (this.raycast(o, this.sunDir, 60)) continue;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = (j + b) * GW + i + a; if (k >= 0 && k < this.lit.length) this.lit[k] = 1; }
    }
    this.group.add(this.sky());
  }

  /** The whole building becomes one mesh, plus a bare copy for depth and shadows. */
  private merge(src: { m: THREE.Mesh; name: string }[], mat: THREE.MeshStandardMaterial) {
    // a corner shared by two rooms is doubled, so that every triangle reflects only its own
    const parts = src.map(({ m, name }) => {
      const g = m.geometry, P = g.attributes.position, I = g.index!, from: number[] = [], seen = new Map<number, number>(), tri: number[] = [];
      for (let i = 0; i < I.count; i += 3) {
        const q = [I.getX(i), I.getX(i + 1), I.getX(i + 2)];
        const zone = this.reflects((P.getX(q[0]) + P.getX(q[1]) + P.getX(q[2])) / 3, (P.getZ(q[0]) + P.getZ(q[1]) + P.getZ(q[2])) / 3);
        for (const v of q) { const k = v * 8 + zone; if (!seen.has(k)) seen.set(k, from.push(k) - 1); tri.push(seen.get(k)!); }
      }
      return { g, name, from, tri };
    });
    const n = parts.reduce((k, { from }) => k + from.length, 0), f = (k: number) => new Float32Array(n * k);
    const pos = f(3), nor = f(3), uv = f(2), uv1 = f(2), tan = f(3), bit = f(3), gr = f(2), am = f(4), col = f(4);
    const all: number[] = [], cast: number[] = [];
    const A = new THREE.Vector3(), B = new THREE.Vector3();
    let at = 0;
    for (const { g, name, from, tri } of parts) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = g.attributes.uv1;
      const [k, metal, rough, kind, cr, cg, cb] = this.data.materials[name];
      for (let e = 0; e < from.length; e++) {
        const i = from[e] >> 3, j = at + e, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
        pos.set([x, y, z], j * 3);
        nor.set([N.getX(i), N.getY(i), N.getZ(i)], j * 3);
        uv.set([U.getX(i), -U.getY(i)], j * 2); // the tiles are stored top row first
        uv1.set([L.getX(i), L.getY(i)], j * 2);
        const [u, v, w] = nx >= ny && nx >= nz ? [z, y, x] : nz >= ny ? [x, y, z] : [x, z, y];
        gr.set([u / GRIME + Math.round(w * 8) * 0.377, v / GRIME], j * 2);
        am.set([k < 0 ? this.data.tiles.length : k, metal, rough, kind], j * 4);
        col.set([cr, cg, cb, from[e] & 7], j * 4);
      }
      for (let i = 0; i < tri.length; i += 3) {
        const e = tri.slice(i, i + 3), t = e.map((v) => v + at), q = e.map((v) => from[v] >> 3);
        all.push(...t);
        if (name !== 'paper' && kind !== 3) cast.push(...t);
        // directions in which the tile's axes run over the surface
        A.fromBufferAttribute(P, q[1]).sub(B.fromBufferAttribute(P, q[0]));
        const e1 = A.clone(), e2 = A.fromBufferAttribute(P, q[2]).sub(B).clone();
        const u1 = U.getX(q[1]) - U.getX(q[0]), v1 = U.getY(q[1]) - U.getY(q[0]), u2 = U.getX(q[2]) - U.getX(q[0]), v2 = U.getY(q[2]) - U.getY(q[0]), d = Math.sign(u1 * v2 - u2 * v1) || 1;
        const T = e1.clone().multiplyScalar(v2 * d).addScaledVector(e2, -v1 * d).normalize(), S = e2.clone().multiplyScalar(u1 * d).addScaledVector(e1, -u2 * d).normalize();
        for (const j of t) for (let a = 0; a < 3; a++) { tan[j * 3 + a] += T.getComponent(a); bit[j * 3 + a] += S.getComponent(a); }
      }
      at += from.length;
    }
    for (const a of [tan, bit]) for (let i = 0; i < a.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1; a[i] /= l; a[i + 1] /= l; a[i + 2] /= l; }
    const attr: Record<string, THREE.BufferAttribute> = {};
    for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['uv1', uv1, 2], ['aTan', tan, 3], ['aBit', bit, 3], ['aGr', gr, 2], ['aMat', am, 4], ['aCol', col, 4]] as [string, Float32Array, number][]) attr[k] = new THREE.BufferAttribute(a, s);
    const geo = (ix: number[], names = Object.keys(attr)) => { const q = new THREE.BufferGeometry(); for (const k of names) q.setAttribute(k, attr[k]); q.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return q; };
    const bare = geo(cast, ['position']);
    this.mesh = new THREE.Mesh(geo(all), mat);
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1;
    // only its depth, first of all: whatever a wall hides is then never shaded
    const depth = new THREE.Mesh(bare, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    depth.renderOrder = -4;
    const shade = new THREE.Mesh(bare, new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide }));
    shade.castShadow = true;
    shade.layers.set(SHADE);
    for (const o of [this.mesh, depth, shade]) { o.frustumCulled = false; o.matrixAutoUpdate = false; this.group.add(o); }
  }

  /** Room of a point, and the reflection it uses. */
  zoneOf(x: number, z: number) { return this.data.zones.findIndex((b) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]); }
  reflects(x: number, z: number) { const i = this.zoneOf(x, z); return i < 0 ? 0 : this.data.zones[i][4]; }
  private outside(x: number, z: number) { const b = this.data.inside; return x < b[0] || x > b[1] || z < b[2] || z > b[3] || this.zoneOf(x, z) < 0; }
  /** Height of the ground, which is lower in water. */
  ground(x: number, z: number) { for (const p of this.pits) if (x > p[0] && x < p[1] && z > p[2] && z < p[3]) return p[4]; return 0; }

  /** Switches the electricity. */
  power(on: boolean) {
    this.powered = on;
    this.bulbs.value = on ? 1 : 0;
    this.mesh.material.lightMap = on ? this.maps2.on : this.maps2.off;
    if (this.data.flood) this.sun.intensity = on ? this.data.sunE[0] : 0;
  }
  tick(t: number) { this.clock.value = t % 1000; }

  get look() { return this.data.look; }
  get eyes() { return this.data.eyes; }
  get roofs() { return this.data.roofs ?? []; }
  get heavy() { return this.data.heavy; }
  indoors(x: number, z: number) { return this.roofs.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]); }
  /** Gives back the graphics memory. */
  dispose() {
    for (const t of [this.maps2.on, this.maps2.off, this.maps.color, this.maps.bump, this.maps.grime, this.weave, ...this.env]) t.dispose();
    this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    for (const l of [this.sun, this.movers]) l.dispose();
  }
  /** The textures seen at a slant. */
  get tiles() { return [this.maps.color, this.maps.bump]; }

  /** Can sunlight touch someone standing at p? */
  sunny(p: THREE.Vector3) { return this.sun.intensity > 0 && this.lit[Math.floor((p.z - this.gz) / CELL) * this.gw + Math.floor((p.x - this.gx) / CELL)] === 1; }

  private sky() {
    const s = this.data.sky;
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { c: { value: new THREE.Vector3(s[0], s[1], s[2]) }, d: { value: this.sunDir } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform vec3 c, d; varying vec3 v;
        float h( float x ) { return fract( sin( x * 91.7 ) * 4375.5 ); }
        float n( float x ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( h( i ), h( i + 1. ), f ); }
        void main(){ vec3 q = normalize( v ), k; float a = atan( q.x, q.z ), y = q.y;
        ` + [`
          a *= 14.; float i = floor( a ), top = .03 + .13 * h( i ); k = c * ( 1.9 - y ) * .75 + vec3( 1., .8, .5 ) * pow( max( dot( q, d ), 0. ), 24. ) * 6.;
          float w = step( .35, fract( a * 5. ) ) * step( .4, fract( y * 95. ) );
          k = mix( k, c * mix( .55, .34, w ) * ( .8 + .4 * h( i + 3. ) ), 1. - smoothstep( top - .003, top + .003, y ) );`, `
          // low clouds over a lit town, and its lights across the water
          float g = exp( -max( y, 0. ) * 7. ); k = c * ( .7 + .5 * n( a * 6. + y * 9. ) ) + vec3( .11, .060, .030 ) * g * ( .5 + .8 * n( a * 3. ) );
          float hill = .012 + .030 * n( a * 5. ) + .014 * n( a * 17. ); if ( y < hill ) { k = vec3( .006, .008, .012 );
            vec2 u = vec2( a * 150., y * 420. ); float r = h( floor( u.x ) + 57. * floor( u.y ) ); vec2 e = fract( u ) - .5; k += step( .82, r ) * exp( -dot( e, e ) * 22. ) * mix( vec3( 1.6, .75, .22 ), vec3( .9, 1.1, 1.4 ), step( .95, r ) ) * smoothstep( -.02, .004, y ); }`, `
          // sunrise behind ridges, paler with distance
          float s = max( dot( q, d ), 0. ), g = exp( -max( y, 0. ) * 3.4 ); vec2 f = normalize( d.xz ); float t = dot( normalize( q.xz + 1e-5 ), f ) * .5 + .5;
          k = mix( c * vec3( .62, .80, 1.12 ), mix( c * vec3( 1.05, .95, .95 ), vec3( 3.1, 1.55, .72 ), t * t ), g ) + vec3( 1., .62, .30 ) * ( pow( s, 420. ) * 60. + pow( s, 12. ) * 1.5 );
          for ( int i = 0; i < 4; i++ ) { float o = float( i ), r = .135 - o * .040 + ( .060 - o * .006 ) * ( n( a * ( 3. + o * 2.3 ) + o * 7. ) + .4 * n( a * ( 11. + o * 5. ) + o ) ) - .035; k = mix( k, mix( vec3( .85, .72, .74 ), vec3( .075, .095, .070 ), o / 3. ) * ( .7 + .6 * t ), 1. - smoothstep( r - .0025, r + .0025, y ) ); }`][this.data.backdrop] + `
          gl_FragColor = vec4( k, 1. ); }`,
    });
    const o = new THREE.Mesh(new THREE.SphereGeometry(110, 48, 32), m);
    o.position.set(0, 1.5, 12);
    o.renderOrder = 10; // last, so only what the windows show is painted
    return o;
  }

  /** Capture reflections once per room. */
  capture(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(renderer);
    this.env = this.data.eyes.map((p) => {
      const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
      const cam = new THREE.CubeCamera(0.05, 150, rt);
      cam.position.set(p[0], p[1], p[2]);
      cam.update(renderer, scene);
      const t = pm.fromCubemap(rt.texture).texture;
      rt.dispose();
      return t;
    });
    pm.dispose();
    this.envs.value = this.env;
    this.mesh.material.envMap = this.env[0];
    this.mesh.material.needsUpdate = true;
  }

  /** Trilinear lookup of the baked ambient cube. */
  probe(p: THREE.Vector3, out: THREE.Vector3[]) {
    const { origin: o, step: s, dim: d } = this.data.probes, data = this.powered ? this.amb.on : this.amb.off;
    const f = [(p.x - o[0]) / s[0], (p.y - o[1]) / s[1], (p.z - o[2]) / s[2]].map((v, i) => Math.min(Math.max(v, 0), d[i] - 1.001));
    const b = f.map(Math.floor);
    for (const v of out) v.set(0, 0, 0);
    for (let k = 0; k < 8; k++) {
      const ix = b[0] + (k & 1), iy = b[1] + ((k >> 1) & 1), iz = b[2] + (k >> 2);
      const w = (k & 1 ? f[0] - b[0] : 1 - f[0] + b[0]) * ((k >> 1) & 1 ? f[1] - b[1] : 1 - f[1] + b[1]) * (k >> 2 ? f[2] - b[2] : 1 - f[2] + b[2]);
      const q = ((iy * d[2] + iz) * d[0] + ix) * 18;
      for (let i = 0; i < 6; i++) {
        out[i].x += data[q + i * 3] * w;
        out[i].y += data[q + i * 3 + 1] * w;
        out[i].z += data[q + i * 3 + 2] * w;
      }
    }
  }

  raycast(o: THREE.Vector3, d: THREE.Vector3, max: number): RayHit | null {
    let best = max, ax = -1, sg = 0, hit: Collider | null = null;
    if (d.y < 0 && -o.y / d.y > 0 && -o.y / d.y < best) { best = -o.y / d.y; ax = 3; }
    const iy = 1 / (d.y || 1e-9);
    for (const c of this.cols) {
      if (c.mat === 'edge') continue; // keeps feet out of the water, nothing else
      const px = o.x - c.x, pz = o.z - c.z;
      const ix = 1 / (c.c * d.x - c.s * d.z || 1e-9), iz = 1 / (c.s * d.x + c.c * d.z || 1e-9);
      const x = -(c.c * px - c.s * pz) * ix, y = (c.y - o.y) * iy, z = -(c.s * px + c.c * pz) * iz;
      const rx = c.hx * Math.abs(ix), ry = c.hy * Math.abs(iy), rz = c.hz * Math.abs(iz);
      const t0 = Math.max(x - rx, y - ry, z - rz);
      if (t0 <= 0 || t0 >= best || t0 > Math.min(x + rx, y + ry, z + rz)) continue;
      best = t0;
      hit = c;
      ax = t0 === x - rx ? 0 : t0 === y - ry ? 1 : 2;
      sg = -Math.sign(ax === 0 ? ix : ax === 1 ? iy : iz);
    }
    if (ax < 0) return null;
    if (!hit) return { t: best, n: new THREE.Vector3(0, 1, 0), mat: 'floor' };
    const nx = ax === 0 ? sg : 0, nz = ax === 2 ? sg : 0;
    return { t: best, n: new THREE.Vector3(hit.c * nx + hit.s * nz, ax === 1 ? sg : 0, -hit.s * nx + hit.c * nz), mat: hit.mat };
  }

  clear(a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a);
    const l = d.length();
    return !this.raycast(a, d.divideScalar(l), l - 0.05);
  }

  /** Push a vertical cylinder out of everything between y0 and y1. */
  resolve(p: THREE.Vector3, r: number, y0: number, y1: number, limp = false) {
    for (let it = 0; it < 2; it++) for (const c of this.cols) {
      if (c.y + c.hy < y0 || c.y - c.hy > y1 || (limp && c.mat === 'edge')) continue;
      const px = p.x - c.x, pz = p.z - c.z;
      const lx = c.c * px - c.s * pz, lz = c.s * px + c.c * pz;
      const qx = Math.min(Math.max(lx, -c.hx), c.hx), qz = Math.min(Math.max(lz, -c.hz), c.hz);
      let dx = lx - qx, dz = lz - qz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2), k = (r - d) / d;
        dx *= k; dz *= k;
      } else {
        const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz);
        dx = ex < ez ? Math.sign(lx) * (ex + r) : 0;
        dz = ex < ez ? 0 : Math.sign(lz) * (ez + r);
      }
      p.x += c.c * dx + c.s * dz;
      p.z += -c.s * dx + c.c * dz;
    }
  }

  private blocked(x: number, z: number, r: number) {
    if (this.outside(x, z)) return true;
    const p = new THREE.Vector3(x, 0, z);
    this.resolve(p, r, 0.3, 1.7);
    return Math.hypot(p.x - x, p.z - z) > 1e-4;
  }

  free(x: number, z: number) {
    const i = Math.floor((x - this.gx) / CELL), j = Math.floor((z - this.gz) / CELL);
    return i >= 0 && j >= 0 && i < this.gw && j < this.gh && !this.grid[j * this.gw + i];
  }
  /**
   * A place near `from` that hides someone from `threat`, and the step aside from which they can see it.
   * Low cover hides only a crouching man, so there the look is over the top.
   */
  cover(from: THREE.Vector3, threat: THREE.Vector3, taken: THREE.Vector3[], reach = 8): { at: THREE.Vector3; peek: THREE.Vector3; low: boolean } | null {
    let best: { at: THREE.Vector3; peek: THREE.Vector3; low: boolean } | null = null, score = Infinity, good = 0;
    const a0 = Math.random() * 6.3, p = new THREE.Vector3(), q = new THREE.Vector3();
    for (let n = 0; n < 84 && good < 7; n++) {
      const r = 0.6 + (n / 84) * reach, a = a0 + n * 2.4, x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r, dx = x - threat.x, dz = z - threat.z, d = Math.hypot(dx, dz);
      if (d < 3.2 || !this.free(x, z) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < 1.6)) continue;
      if (this.clear(threat, p.set(x, 0.95, z))) continue;
      const low = this.clear(threat, p.set(x, 1.55, z));
      let peek: THREE.Vector3 | null = low ? new THREE.Vector3(x, 0, z) : null;
      if (!peek) for (const s of [0.65, -0.65, 1.0, -1.0]) {
        const X = x - (dz / d) * s, Z = z + (dx / d) * s;
        if (this.free(X, Z) && this.clear(threat, q.set(X, 1.5, Z))) { peek = new THREE.Vector3(X, 0, Z); break; }
      }
      if (!peek) continue;
      good++;
      const k = r + Math.abs(d - 8) * 0.35 + Math.random() * 1.5;
      if (k < score) { score = k; best = { at: new THREE.Vector3(x, 0, z), peek, low }; }
    }
    return best;
  }

  /** A* on a 25 cm grid, then pulled straight where there is room. */
  path(a: THREE.Vector3, b: THREE.Vector3, toll?: (x: number, z: number) => number): THREE.Vector3[] {
    const { gx: GX, gz: GZ, gw: GW, gh: GH } = this;
    const cell = (v: THREE.Vector3) => {
      const i = Math.floor((v.x - GX) / CELL), j = Math.floor((v.z - GZ) / CELL);
      for (let r = 0; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const x = i + di, y = j + dj;
        if (x >= 0 && y >= 0 && x < GW && y < GH && !this.grid[y * GW + x]) return y * GW + x;
      }
      return -1;
    };
    const s = cell(a), g = cell(b);
    if (s < 0 || g < 0) return [];
    const cost = (this.cost ??= new Float64Array(GW * GH)).fill(Infinity), from = (this.from ??= new Int32Array(GW * GH)).fill(-1);
    // a detour does not have to be the best one, so its search leans towards the goal and ends sooner
    const gi = g % GW, gj = (g / GW) | 0, eager = toll ? 1.7 : 1.04;
    const h = (n: number) => { const x = (n % GW) - gi, y = ((n / GW) | 0) - gj; return Math.sqrt(x * x + y * y) * eager; };
    const key: number[] = [], val: number[] = [];
    const push = (k: number, v: number) => {
      let i = key.length;
      while (i > 0) { const p = (i - 1) >> 1; if (key[p] <= k) break; key[i] = key[p]; val[i] = val[p]; i = p; }
      key[i] = k; val[i] = v;
    };
    const pop = () => {
      const v = val[0], k = key.pop()!, w = val.pop()!, n = key.length;
      if (n) {
        let i = 0;
        for (let c = 1; c < n; c = 2 * i + 1) { if (c + 1 < n && key[c + 1] < key[c]) c++; if (key[c] >= k) break; key[i] = key[c]; val[i] = val[c]; i = c; }
        key[i] = k; val[i] = w;
      }
      return v;
    };
    const done = (this.done ??= new Uint8Array(GW * GH)).fill(0);
    push(h(s), s);
    cost[s] = 0;
    while (key.length) {
      const n = pop();
      if (n === g) break;
      if (done[n]) continue;
      done[n] = 1;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const k = n + dj * GW + di;
        if (k < 0 || k >= GW * GH || k === n || done[k] || this.grid[k] || this.grid[n + di] || this.grid[n + dj * GW]) continue;
        const c = cost[n] + (di && dj ? 1.414 : 1) + (toll ? toll(GX + ((k % GW) + 0.5) * CELL, GZ + (((k / GW) | 0) + 0.5) * CELL) : 0);
        if (c < cost[k]) { cost[k] = c; from[k] = n; push(c + h(k), k); }
      }
    }
    if (from[g] < 0) return [];
    const pts: number[] = [];
    for (let n = g; n >= 0; n = from[n]) pts.push(n);
    pts.reverse();
    const free = (p: number, q: number) => {
      const x0 = p % GW, y0 = (p / GW) | 0, x1 = q % GW, y1 = (q / GW) | 0;
      const k = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
      for (let i = 0; i <= k; i++) if (this.grid[Math.round(y0 + ((y1 - y0) * i) / k) * GW + Math.round(x0 + ((x1 - x0) * i) / k)]) return false;
      return true;
    };
    const out: THREE.Vector3[] = [];
    let i = 0;
    while (i < pts.length - 1) {
      let j = Math.min(pts.length - 1, i + 40);
      while (j > i + 1 && !free(pts[i], pts[j])) j--;
      i = j;
      out.push(new THREE.Vector3(GX + ((pts[i] % GW) + 0.5) * CELL, 0, GZ + (((pts[i] / GW) | 0) + 0.5) * CELL));
    }
    return out;
  }
}

