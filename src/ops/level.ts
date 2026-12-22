import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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
const CELL = 0.25;
const GX = -9, GZ = -1, GW = 68, GH = 106;

export const zoneOf = (x: number, z: number) => {
  const i = ZONES.findIndex(({ b }) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]);
  return i < 0 ? 0 : i;
};

let noiseTex: THREE.Data3DTexture | null = null;
/** Random lattice in a texture: one lookup instead of eight hashes per sample. */
function noise3() {
  if (noiseTex) return noiseTex;
  const d = new Uint8Array(32 ** 3);
  let r = 1234567;
  for (let i = 0; i < d.length; i++) { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; d[i] = r >> 16; }
  const t = (noiseTex = new THREE.Data3DTexture(d, 32, 32, 32));
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** Shared shader edits. `probe` lights moving objects from the baked probe grid instead of a lightmap. */
export function patch(m: THREE.MeshStandardMaterial, o: { probe?: { value: THREE.Vector3[] }; tint?: { value: THREE.Color[] }; wall?: boolean; weave?: THREE.Texture }) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
        .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
        .replace('radiance += iblRadiance;', `
          float amb = dot( irradiance, vec3( .3, .6, .1 ) );
          radiance += iblRadiance * clamp( amb / uAmbRef, 0.04, 1.6 );`))
      // widen highlights where the bumps change faster than the pixels, or thin joints sparkle
      .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replaceAll('nonPerturbedNormal', 'normal'))
      .replace('#include <common>', '#include <common>\nuniform float uAmbRef;');
    s.uniforms.uAmbRef = { value: o.probe ? 0.30 : 0.42 };
    if (o.probe) {
      s.uniforms.uProbe = o.probe;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uProbe[6];')
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ); vec3 w2 = wn * wn;
            irradiance += 1.7 * ( w2.x * ( wn.x > 0. ? uProbe[0] : uProbe[1] ) + w2.y * ( wn.y > 0. ? uProbe[2] : uProbe[3] ) + w2.z * ( wn.z > 0. ? uProbe[4] : uProbe[5] ) ); }`);
    }
    if (o.probe) // the sensor lifts dark kit out of the murk
      s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.rgb = pow( diffuseColor.rgb, vec3( .84 ) ) * 1.45;\n#include <alphatest_fragment>');
    if (o.tint) {
      s.uniforms.uTint = o.tint;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTint[2];')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float tm = texture2D( metalnessMap, vMetalnessMapUv ).b;
          diffuseColor.rgb *= tm > .75 ? uTint[0] : tm > .25 ? uTint[1] : vec3( 1. );`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness;');
    }
    if (o.weave) {
      // cloth threads that the sculpt's texture is too coarse to hold
      s.uniforms.uWeave = { value: o.weave };
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uWeave;')
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',
          'mapN.xy *= normalScale; mapN.xy += ( texture2D( uWeave, vNormalMapUv * 6. ).xy * 2. - 1. ) * .55 * smoothstep( .6, .85, texture2D( roughnessMap, vRoughnessMapUv ).g );'));
    }
    if (o.wall !== undefined) {
      s.uniforms.uNoise = { value: noise3() };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vW;
          uniform mediump sampler3D uNoise;
          float n3( vec3 p ) { vec3 i = floor( p ), f = p - i; return texture( uNoise, ( i + f * f * ( 3. - 2. * f ) + .5 ) / 32. ).r; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float gr = n3( vW * 1.7 ) * .6 + n3( vW * 5.3 ) * .3 + n3( vW * 17. ) * .1;
          ${o.wall ? `
          float ed = 1.12 + ( n3( vW * 9. ) - .5 ) * .012;
          float dado = 1. - smoothstep( ed - .004, ed + .004, vW.y );
          vec3 paint = diffuseColor.rgb * vec3( .40, .60, .56 );
          diffuseColor.rgb = mix( diffuseColor.rgb, paint, dado * smoothstep( .30, .36, gr ) );
          diffuseColor.rgb *= 1. - .75 * ( 1. - smoothstep( .0, .012, abs( vW.y - 1.13 ) ) ) * step( .34, gr );
          float run = n3( vec3( vW.x * 7., vW.y * .35, vW.z * 7. ) );
          diffuseColor.rgb *= 1. - .35 * smoothstep( .58, .85, run );
          diffuseColor.rgb *= mix( .42, 1., smoothstep( -.05, .55, vW.y + ( gr - .5 ) * .7 ) );` : ''}
          diffuseColor.rgb *= .72 + .5 * gr;`);
    }
  };
  m.customProgramCacheKey = () => [!!o.probe, !!o.tint, o.wall, !!o.weave].join();
}

export class Level {
  group = new THREE.Group();
  sunDir = new THREE.Vector3();
  sun = new THREE.DirectionalLight();
  env: THREE.Texture[] = [];
  weave!: THREE.Texture;
  private data!: LevelData;
  private cols: Collider[] = [];
  private grid = new Uint8Array(GW * GH);
  private statics: { mesh: THREE.Mesh; zone: number }[] = [];

  async load(gltf: GLTFLoader, base: string, aniso: number) {
    const tl = new THREE.TextureLoader();
    const tex = async (u: string, srgb: boolean) => {
      const t = await tl.loadAsync(base + u);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const [g, data, light, ...maps] = await Promise.all([
      gltf.loadAsync(base + 'level.glb'),
      fetch(base + 'level.json').then((r) => r.json() as Promise<LevelData>),
      tex('light.webp', true),
      ...TILED.flatMap((k) => [tex(`tex/${k}_c.webp`, true), tex(`tex/${k}_n.webp`, false)]),
    ]);
    this.data = data;
    light.flipY = false;
    light.channel = 1;
    light.wrapS = light.wrapT = THREE.ClampToEdgeWrapping;
    light.generateMipmaps = false;
    light.minFilter = THREE.LinearFilter;
    this.weave = maps[TILED.indexOf('fabric') * 2 + 1];

    const mats = new Map<string, THREE.MeshStandardMaterial>();
    const flat: Record<string, [number, number]> = { dark: [0x181819, 0.5], paper: [0xc9c6be, 0.9], red: [0x9c1712, 0.35], lamp: [0xffffff, 0.5] };
    const material = (k: string, zone: number) => {
      const id = k + zone;
      let m = mats.get(id);
      if (m) return m;
      m = new THREE.MeshStandardMaterial({ lightMap: light, lightMapIntensity: data.scale, metalness: k === 'metal' ? 0.25 : 0, shadowSide: THREE.FrontSide });
      const i = TILED.indexOf(k);
      if (i >= 0) {
        m.map = maps[i * 2];
        m.normalMap = maps[i * 2 + 1];
        m.roughnessMap = maps[i * 2 + 1];
        m.defines = { ...m.defines, USE_PACKED_NORMALMAP: '' };
      } else {
        m.color.set(flat[k][0]);
        m.roughness = flat[k][1];
      }
      if (k === 'lamp') { m.emissive.setRGB(0.86, 1, 0.92); m.emissiveIntensity = 13; }
      patch(m, { wall: k === 'plaster' });
      // roughness lives in blue next to the packed normal
      if (i >= 0) {
        const f = m.onBeforeCompile;
        m.onBeforeCompile = (s, r) => {
          f.call(m, s, r);
          s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D( roughnessMap, vRoughnessMapUv ).b;');
        };
        m.customProgramCacheKey = () => 'tiled' + (k === 'plaster');
      } else m.customProgramCacheKey = () => 'flat';
      mats.set(id, m);
      return m;
    };
    g.scene.traverse((o) => {
      const src = o as THREE.Mesh;
      if (!src.isMesh) return;
      const name = (src.material as THREE.Material).name;
      const pos = src.geometry.attributes.position, idx = src.geometry.index!;
      const split: number[][] = ZONES.map(() => []);
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
        split[zoneOf((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3)].push(a, b, c);
      }
      split.forEach((ix, zone) => {
        if (!ix.length) return;
        const geo = new THREE.BufferGeometry();
        for (const k in src.geometry.attributes) geo.setAttribute(k, src.geometry.attributes[k]);
        geo.setIndex(ix);
        const mesh = new THREE.Mesh(geo, material(name, zone));
        mesh.castShadow = name !== 'paper';
        mesh.receiveShadow = true;
        // attributes are shared between zones, so bounds must come from the zone itself
        const box = new THREE.Box3();
        const v = new THREE.Vector3();
        for (const i of ix) box.expandByPoint(v.fromBufferAttribute(pos, i));
        geo.boundingBox = box;
        geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        mesh.matrixAutoUpdate = false;
        this.group.add(mesh);
        this.statics.push({ mesh, zone });
      });
    });

    for (const [x, y, z, hx, hy, hz, r, mat] of data.colliders) this.cols.push({ x, y, z, hx, hy, hz, c: Math.cos(r), s: Math.sin(r), mat });
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) this.grid[j * GW + i] = this.blocked(GX + (i + 0.5) * CELL, GZ + (j + 0.5) * CELL, 0.3) ? 1 : 0;

    this.sunDir.fromArray(data.sun);
    const e = new THREE.Color().fromArray(data.sunE);
    this.sun.intensity = e.r;
    this.sun.color.setRGB(1, e.g / e.r, e.b / e.r);
    this.sun.position.set(-1, 1, 12).addScaledVector(this.sunDir, 30);
    this.sun.target.position.set(-1, 1, 12);
    this.sun.castShadow = true;
    const c = this.sun.shadow.camera;
    c.left = -13; c.right = 13; c.top = 7; c.bottom = -7; c.near = 5; c.far = 60;
    this.sun.shadow.mapSize.set(4096, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.group.add(this.sun, this.sun.target);
    this.group.add(this.sky());
  }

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
    for (const { mesh, zone } of this.statics) {
      const m = mesh.material as THREE.MeshStandardMaterial;
      m.envMap = this.env[zone];
      m.needsUpdate = true;
    }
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
    let best = max, hit: RayHit | null = null;
    const test = (t: number, nx: number, ny: number, nz: number, mat: string) => {
      if (t > 0 && t < best) { best = t; hit = { t, n: new THREE.Vector3(nx, ny, nz), mat }; }
    };
    if (d.y < 0) test(-o.y / d.y, 0, 1, 0, 'floor');
    if (d.y > 0) test((this.data.height - o.y) / d.y, 0, -1, 0, 'ceiling');
    for (const c of this.cols) {
      const px = o.x - c.x, py = o.y - c.y, pz = o.z - c.z;
      const lo = [c.c * px - c.s * pz, py, c.s * px + c.c * pz], ld = [c.c * d.x - c.s * d.z, d.y, c.s * d.x + c.c * d.z], h = [c.hx, c.hy, c.hz];
      let t0 = -Infinity, t1 = Infinity, ax = 0, sg = 0;
      for (let i = 0; i < 3; i++) {
        const inv = 1 / (ld[i] || 1e-9);
        const a = (-h[i] - lo[i]) * inv, b = (h[i] - lo[i]) * inv;
        const n = Math.min(a, b);
        if (n > t0) { t0 = n; ax = i; sg = -Math.sign(ld[i]); }
        t1 = Math.min(t1, Math.max(a, b));
      }
      if (t0 > t1 || t0 <= 0 || t0 >= best) continue;
      const nx = ax === 0 ? sg : 0, nz = ax === 2 ? sg : 0;
      test(t0, c.c * nx + c.s * nz, ax === 1 ? sg : 0, -c.s * nx + c.c * nz, c.mat);
    }
    return hit;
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
