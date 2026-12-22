import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRIME, grime, levelMaterial, plain, stack, type LevelMaps } from './surface';

/** Oriented box: centre, half size, yaw. */
interface Collider { x: number; y: number; z: number; hx: number; hy: number; hz: number; c: number; s: number; mat: string }
interface LevelData {
  sun: number[]; sunE: number[]; sky: number[]; scale: number; height: number;
  colliders: [number, number, number, number, number, number, number, string][];
  probes: { origin: number[]; step: number[]; dim: number[]; data: number[] };
}
export interface RayHit { t: number; n: THREE.Vector3; mat: string }

const TILED = ['plaster', 'floor', 'concrete', 'wood', 'ceiling', 'metal', 'card', 'fabric'];
/** Reflection zones: x0, x1, z0, z1 and the point the reflection is captured from. */
const ZONES = [
  { b: [-1.26, 1.26, -1, 16.05], p: [0, 1.5, 8] },
  { b: [-9, -1.26, 2, 11], p: [-4.6, 1.5, 6.6] },
  { b: [1.26, 7, 5, 13], p: [3.9, 1.5, 9] },
  { b: [-6, 6, 16.05, 26], p: [0, 1.5, 21] },
];
/** Layers that only the shadow maps see: the building, and what moves in it. */
export const SHADE = 2, MOVING = 3;
const CELL = 0.25;
const GX = -9, GZ = -1, GW = 68, GH = 106;

export const zoneOf = (x: number, z: number) => {
  const i = ZONES.findIndex(({ b }) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]);
  return i < 0 ? 0 : i;
};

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
  private grid = new Uint8Array(GW * GH);
  private lit = new Uint8Array(GW * GH);
  private mesh!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private envs = { value: [] as THREE.Texture[] };
  private maps!: LevelMaps;

  async load(gltf: GLTFLoader, r: THREE.WebGLRenderer, base: string) {
    const im = new THREE.ImageLoader();
    const [g, data, light, ...tiles] = await Promise.all([
      gltf.loadAsync(base + 'level.glb'),
      fetch(base + 'level.json').then((q) => q.json() as Promise<LevelData>),
      new THREE.TextureLoader().loadAsync(base + 'light.webp'),
      ...['c', 'n'].flatMap((k) => TILED.map((n) => im.loadAsync(`${base}tex/${n}_${k}.webp`))),
    ]);
    this.data = data;
    light.colorSpace = THREE.SRGBColorSpace;
    light.flipY = false;
    light.channel = 1;
    light.generateMipmaps = false;
    light.minFilter = THREE.LinearFilter;
    this.weave = new THREE.Texture(tiles[TILED.length + TILED.indexOf('fabric')]);
    this.weave.wrapS = this.weave.wrapT = THREE.RepeatWrapping;
    this.weave.needsUpdate = true;
    const mat = levelMaterial(light, data.scale, this.maps = {
      color: stack(r, [...tiles.slice(0, TILED.length), plain('#fff')], true),
      bump: stack(r, [...tiles.slice(TILED.length), plain('rgb(128,128,255)')], false),
      grime: grime(r), env: this.envs,
    });
    mat.shadowSide = THREE.FrontSide;

    const src: { m: THREE.Mesh; name: string }[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) src.push({ m, name: (m.material as THREE.Material).name }); });
    this.merge(src, mat);

    for (const [x, y, z, hx, hy, hz, r, mat] of data.colliders) this.cols.push({ x, y, z, hx, hy, hz, c: Math.cos(r), s: Math.sin(r), mat });
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) this.grid[j * GW + i] = this.blocked(GX + (i + 0.5) * CELL, GZ + (j + 0.5) * CELL, 0.3) ? 1 : 0;

    this.sunDir.fromArray(data.sun);
    const e = new THREE.Color().fromArray(data.sunE);
    this.sun.intensity = e.r;
    this.sun.color.setRGB(1, e.g / e.r, e.b / e.r);
    for (const [l, w, layer] of [[this.sun, 4096, SHADE], [this.movers, 2048, MOVING]] as [THREE.DirectionalLight, number, number][]) {
      l.position.set(-1, 1, 12).addScaledVector(this.sunDir, 30);
      l.target.position.set(-1, 1, 12);
      l.castShadow = true;
      const s = l.shadow, c = s.camera;
      c.left = -13; c.right = 13; c.top = 7; c.bottom = -7; c.near = 5; c.far = 60;
      c.layers.set(layer);
      s.mapSize.set(w, w / 2);
      s.bias = -0.0006;
      s.normalBias = 0.02;
      s.radius = w / 1600; // about 2 cm of soft edge, as from a real window
      s.autoUpdate = false;
      s.needsUpdate = true;
      this.group.add(l, l.target);
    }
    // where someone standing would touch the sun
    const o = new THREE.Vector3();
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) for (let y = 0.15; y < 1.9; y += 0.35) {
      o.set(GX + (i + 0.5) * CELL, y, GZ + (j + 0.5) * CELL);
      if (this.lit[j * GW + i] || zoneOutside(o.x, o.z)) continue;
      const r = this.raycast(o, this.sunDir, 60), d = this.sunDir;
      // the ceiling only counts over the building
      if (r && !(r.mat === 'ceiling' && zoneOutside(o.x + d.x * r.t, o.z + d.z * r.t))) continue;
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
        const zone = zoneOf((P.getX(q[0]) + P.getX(q[1]) + P.getX(q[2])) / 3, (P.getZ(q[0]) + P.getZ(q[1]) + P.getZ(q[2])) / 3);
        for (const v of q) { const k = v * 4 + zone; if (!seen.has(k)) seen.set(k, from.push(k) - 1); tri.push(seen.get(k)!); }
      }
      return { g, name, from, tri };
    });
    const n = parts.reduce((k, { from }) => k + from.length, 0), f = (k: number) => new Float32Array(n * k);
    const pos = f(3), nor = f(3), uv = f(2), uv1 = f(2), tan = f(3), bit = f(3), gr = f(2), am = f(4), col = f(4);
    const all: number[] = [], cast: number[] = [];
    const flat: Record<string, [number, number]> = { dark: [0x181819, 0.5], paper: [0xc9c6be, 0.9], red: [0x9c1712, 0.35], lamp: [0xffffff, 0.5] };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), c = new THREE.Color();
    let at = 0;
    for (const { g, name, from, tri } of parts) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = g.attributes.uv1, k = TILED.indexOf(name);
      c.set(k < 0 ? flat[name][0] : 0xffffff);
      for (let e = 0; e < from.length; e++) {
        const i = from[e] >> 2, j = at + e, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
        pos.set([x, y, z], j * 3);
        nor.set([N.getX(i), N.getY(i), N.getZ(i)], j * 3);
        uv.set([U.getX(i), -U.getY(i)], j * 2); // the tiles are stored top row first
        uv1.set([L.getX(i), L.getY(i)], j * 2);
        const [u, v, w] = nx >= ny && nx >= nz ? [z, y, x] : nz >= ny ? [x, y, z] : [x, z, y];
        gr.set([u / GRIME + Math.round(w * 8) * 0.377, v / GRIME], j * 2);
        am.set([k < 0 ? TILED.length : k, name === 'metal' ? 0.25 : 0, k < 0 ? flat[name][1] : 1, name === 'plaster' ? 1 : name === 'lamp' ? 2 : 0], j * 4);
        col.set([c.r, c.g, c.b, from[e] & 3], j * 4);
      }
      for (let i = 0; i < tri.length; i += 3) {
        const e = tri.slice(i, i + 3), t = e.map((v) => v + at), q = e.map((v) => from[v] >> 2);
        all.push(...t);
        if (name !== 'paper') cast.push(...t);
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
    const geo = (ix: number[], names = Object.keys(attr)) => { const q = new THREE.BufferGeometry(); for (const k of names) q.setAttribute(k, attr[k]); q.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); return q; };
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

  /** The textures seen at a slant. */
  get tiles() { return [this.maps.color, this.maps.bump]; }

  /** Can sunlight touch someone standing at p? */
  sunny(p: THREE.Vector3) { return this.lit[Math.floor((p.z - GZ) / CELL) * GW + Math.floor((p.x - GX) / CELL)] === 1; }

  private sky() {
    const s = this.data.sky;
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { c: { value: new THREE.Vector3(s[0], s[1], s[2]) }, d: { value: this.sunDir } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform vec3 c, d; varying vec3 v;
        float h( float x ) { return fract( sin( x * 91.7 ) * 4375.5 ); }
        void main(){ vec3 n = normalize( v ); float a = atan( n.x, n.z ) * 14.; float i = floor( a );
          float top = .03 + .13 * h( i ) ; vec3 k = c * ( 1.9 - n.y ) * .75 + vec3( 1., .8, .5 ) * pow( max( dot( n, d ), 0. ), 24. ) * 6.;
          float w = step( .35, fract( a * 5. ) ) * step( .4, fract( n.y * 95. ) );
          vec3 b = c * mix( .55, .34, w ) * ( .8 + .4 * h( i + 3. ) );
          gl_FragColor = vec4( mix( k, b, 1. - smoothstep( top - .003, top + .003, n.y ) ), 1. ); }`,
    });
    const o = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), m);
    o.position.set(0, 1.5, 10);
    o.renderOrder = 10; // last, so only what the windows show is painted
    return o;
  }

  /** Capture reflections once per room. */
  capture(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(renderer);
    this.env = ZONES.map(({ p }) => {
      const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
      const cam = new THREE.CubeCamera(0.05, 120, rt);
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
    const { origin: o, step: s, dim: d, data } = this.data.probes;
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
    if (d.y > 0) { const t = (this.data.height - o.y) / d.y; if (t > 0 && t < best) { best = t; ax = 4; } }
    const iy = 1 / (d.y || 1e-9);
    for (const c of this.cols) {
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
    if (!hit) return { t: best, n: new THREE.Vector3(0, ax === 3 ? 1 : -1, 0), mat: ax === 3 ? 'floor' : 'ceiling' };
    const nx = ax === 0 ? sg : 0, nz = ax === 2 ? sg : 0;
    return { t: best, n: new THREE.Vector3(hit.c * nx + hit.s * nz, ax === 1 ? sg : 0, -hit.s * nx + hit.c * nz), mat: hit.mat };
  }

  clear(a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a);
    const l = d.length();
    return !this.raycast(a, d.divideScalar(l), l - 0.05);
  }

  /** Push a vertical cylinder out of everything between y0 and y1. */
  resolve(p: THREE.Vector3, r: number, y0: number, y1: number) {
    for (let it = 0; it < 2; it++) for (const c of this.cols) {
      if (c.y + c.hy < y0 || c.y - c.hy > y1) continue;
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
    if (zoneOutside(x, z)) return true;
    const p = new THREE.Vector3(x, 0, z);
    this.resolve(p, r, 0.3, 1.7);
    return Math.hypot(p.x - x, p.z - z) > 1e-4;
  }

  /** A* on a 25 cm grid, then pulled straight where there is room. */
  path(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3[] {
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
    const cost = new Float32Array(GW * GH).fill(Infinity), from = new Int32Array(GW * GH).fill(-1);
    const h = (n: number) => Math.hypot((n % GW) - (g % GW), ((n / GW) | 0) - ((g / GW) | 0));
    const open: [number, number][] = [[h(s), s]];
    cost[s] = 0;
    while (open.length) {
      let m = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
      const n = open[m][1];
      open[m] = open[open.length - 1];
      open.pop();
      if (n === g) break;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const k = n + dj * GW + di;
        if (k < 0 || k >= GW * GH || k === n || this.grid[k] || this.grid[n + di] || this.grid[n + dj * GW]) continue;
        const c = cost[n] + (di && dj ? 1.414 : 1);
        if (c < cost[k]) { cost[k] = c; from[k] = n; open.push([c + h(k), k]); }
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

function zoneOutside(x: number, z: number) {
  return !ZONES.some(({ b }) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]) || z < 0.1 || z > 24 || x < -8 || x > 6.5;
}
