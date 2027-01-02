import { carve, holes, SHAFT } from './elevador';
import { cleared, CLOSED } from './escadas';
import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BOUNDS, Limits } from './bounds';
import { Flora, scans, type FloraData } from './flora';
import { forget, type Press } from './press';
import { Parts, lean, sight, still, type Piece } from './sight';
import { GRIME, depthOnly, grime, landMaterial, levelMaterial, plain, stack, type LevelMaps } from './surface';
import { barred, type PaneData } from './panes';
import { picture } from './fetching';
import { Cidade } from './cidade';

/** Oriented box: centre, half size, yaw. With `round` it is an upright cylinder of radius hx. */
export interface Collider { x: number; y: number; z: number; hx: number; hy: number; hz: number; c: number; s: number; mat: string; round: boolean; /** A fence: whoever swims is held by it too. */ wire?: boolean; off: boolean; q: number; /** Paths go through it, because people open it. */ door?: boolean }
/** Floor above the ground, climbing along its own x. */
interface Deck { x: number; z: number; hx: number; hz: number; c: number; s: number; y0: number; y1: number; /** In a house of many floors: which of them it belongs to. */ f?: number }
export interface DoorData { p: [number, number, number]; a: number; w: number; h: number; kind: string; side: number; lock?: string; name?: string; open?: boolean }
export interface PropData { m: string; p: [number, number, number]; r: number; s?: number }
interface ProbeData { origin: number[]; step: number[]; ys?: number[]; dim: number[]; lit: string; dark: string; /** Measured from this height, on one floor of a house, and good for that floor only. */ base?: number }
interface Probes { o: number[]; s: number[]; ys: number[]; d: number[]; on: Float32Array; off: Float32Array; base?: number }
interface GroundData { x: number; z: number; step: number; nx: number; nz: number; low: number; unit: number; layers: number[]; data: string; night: boolean }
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
  probes: ProbeData | ProbeData[];
  ground?: GroundData;
  flora?: FloraData;
  decks?: number[][];
  /** Windows with glass in them, see panes.ts. */
  panes?: PaneData[];
  doors?: DoorData[];
  props?: PropData[];
  /** Size of a step when looking for paths, in metres. */
  cell?: number;
  /** Colour of the mist, and how much of it there is per metre. How far the sun shafts are followed. */
  fog?: number[];
  reach?: number;
  water?: number;
  tints?: number[][];
  /** No puddles. */
  dry?: boolean;
  /** Colour cast of everything that grows; also says that nothing is mossy. */
  green?: number[];
  /** A house whose floors lie one above the other: its middle, half its sides, how it is turned, the height of every floor, and what its rooms reflect. */
  torre?: { x: number; z: number; hx: number; hz: number; r: number; bases: number[]; /** -1: an open house; those outside go on with their day while the player is upstairs, and every room reflects what its own zone says. */ eye: number };
  /** Buildings of the far town, drawn while playing. */
  /** Heights of the floors that a lift serves, in the tower. */
  lift?: number[];
  torres?: number[][];
  /** Front doors one can knock at: where, and which way they look. */
  batentes?: number[][];
  /** Stalls where one can buy something. */
  bancas?: [number, number, number, string][];
  /** Where the music comes from. */
  music?: [number, number, number];
  /** Stage lights that sweep the floor: where they hang. */
  beams?: [number, number, number][];
  sources?: { kind: string; at: [number, number, number]; r: number }[];
  /** Middle of the road that is driven on, point by point. */
  road?: number[][];
  /** Beside the road: places to pull over, as x, z and radius. */
  bays?: number[][];
  /** Where people can walk, if not everywhere inside: x0, x1, z0, z1. */
  walk?: number[][];
  /** Sunlight beyond the shadow maps, 0..1. */
  beyond?: number;
  /** A meadow after the rains. */
  lush?: boolean;
}
const NONE: Collider[] = [];
export interface RayHit { t: number; n: THREE.Vector3; mat: string }

/** Layers that only the shadow maps see: the building, and what moves in it. */
export const SHADE = 2, MOVING = 3;
/** Metres from the player within which whatever moves throws a shadow. */
export const CAST = 17;
/** Leaves only shade; nothing but the sun's own shadow map draws them there. */
export const SHADE_LEAVES = 5;
/** Whatever only the sun may see: the player, as others see him. */
export const GHOST = 6;
/** Side of the squares into which colliders are sorted, and of the pieces a big place is drawn in. */
const BUCKET = 2, CHUNK = 18;
/** Kinds of things by their size: the radius up to which one is of that kind, and how far away it can still be told from nothing. */
const SIZES = [[0.16, 40], [0.5, 110], [1.6, 240], [Infinity, Infinity]];
/** For every triangle the radius of the thing it belongs to: all that hangs together. */
function bulk(P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, I: THREE.BufferAttribute) {
  const n = P.count, up = new Int32Array(n), seen = new Map<number, number>(), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  // corners at the same place are the same corner, whatever their colour or direction
  for (let i = 0; i < n; i++) { const k = Math.imul(Math.round(P.getX(i) * 50), 73856093) ^ Math.imul(Math.round(P.getY(i) * 50), 19349663) ^ Math.imul(Math.round(P.getZ(i) * 50), 83492791), was = seen.get(k); up[i] = was ?? i; if (was === undefined) seen.set(k, i); }
  for (let i = 0; i < I.count; i += 3) { const a = root(I.getX(i)); up[root(I.getX(i + 1))] = a; up[root(I.getX(i + 2))] = a; }
  const lo = new Float32Array(n * 3).fill(1e9), hi = new Float32Array(n * 3).fill(-1e9), out = new Float32Array(I.count / 3);
  for (let i = 0; i < n; i++) { const r = root(i) * 3; for (let a = 0; a < 3; a++) { const v = a === 0 ? P.getX(i) : a === 1 ? P.getY(i) : P.getZ(i); if (v < lo[r + a]) lo[r + a] = v; if (v > hi[r + a]) hi[r + a] = v; } }
  for (let t = 0; t < out.length; t++) { const r = root(I.getX(t * 3)) * 3; out[t] = Math.hypot(hi[r] - lo[r], hi[r + 1] - lo[r + 1], hi[r + 2] - lo[r + 2]) / 2; }
  return out;
}
export const words = (t: string) => new Uint16Array(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer);
const unpack = (t: string) => Float32Array.from(words(t), (v) => v / 500);

export class Level {
  group = new THREE.Group();
  sunDir = new THREE.Vector3();
  sun = new THREE.DirectionalLight();
  /** Adds no light, only the shadows of what moves. The building's own never change. */
  movers = new THREE.DirectionalLight(0, 0);
  env: THREE.Texture[] = [];
  weave!: THREE.Texture;
  data!: LevelData;
  flora: Flora | null = null;
  private cols: Collider[] = [];
  private cell = 0.25;
  /** Colliders and floors by square. */
  private bx = 0;
  private bz = 0;
  private bw = 0;
  private bh = 0;
  private buckets: (Collider[] | undefined)[] = [];
  private floors: (Deck[] | undefined)[] = [];
  private stamp = 0;
  private high: Float32Array | null = null;
  private rise: Float32Array | null = null;
  /** 1 next to a drop: the sides of a ramp, a pier, a bank. People keep away from it. */
  private brink: Uint8Array | null = null;
  private gx = 0;
  private gz = 0;
  private gw = 0;
  private gh = 0;
  private grid!: Uint8Array;
  /** Double precision: rounded costs would look like improvements and start the search all over. */
  private cost?: Float64Array;
  private done?: Uint32Array;
  private met?: Uint32Array;
  private search = 0;
  /** Which stretch of connected ground a square belongs to, from 1. */
  private lands: Uint16Array | null = null;
  /** Something has been put somewhere, or taken away, since that was found out. */
  private moved = false;
  private from?: Int32Array;
  private lit!: Uint8Array;
  /** Is the electricity on? */
  powered = true;
  private town: Cidade | null = null;
  private bulbs = { value: 1 };
  private clock = { value: 0 };
  /** Beats of the music so far. */
  beat = { value: 0 };
  private maps2!: { on: THREE.Texture; off: THREE.Texture };
  private probes: Probes[] = [];
  private grounds: { on: THREE.Texture; off: THREE.Texture; splat: THREE.Texture } | null = null;
  private land_: THREE.MeshStandardMaterial | null = null;
  /** Rooms under a floor: x0, x1, z0, z1, height of their own floor, and below which height one is down there. */
  cellars: number[][] = [];
  /** The room under the floor that a point is in, if it is. */
  under(x: number, z: number, y: number) { for (const c of this.cellars) if (y < c[5] && x > c[0] && x < c[1] && z > c[2] && z < c[3]) return c; return null; }
  /** What lies under one's feet at this height. */
  floorAt(x: number, z: number, y: number) { return this.under(x, z, y)?.[4] ?? this.lifted(x, z) ?? this.ground(x, z); }
  /** Ground lower than the floor: x0, x1, z0, z1, height. */
  pits: number[][] = [];
  private mat!: THREE.MeshStandardMaterial;
  private envs = { value: [] as THREE.Texture[] };
  private maps!: LevelMaps;

  /** How far the player gets, where that has been settled. */
  limits: Limits | null = null;
  async load(gltf: GLTFLoader, r: THREE.WebGLRenderer, press: Press, base: string, name: string, trails: [number, number][][] = [], folder = name) {
    const im = new THREE.ImageLoader(), tl = new THREE.TextureLoader(), dir = `${base}maps/${folder}/`;
    const data = await fetch(dir + 'level.json').then((q) => q.json() as Promise<LevelData>);
    const T = data.tiles;
    const G = data.ground;
    const [real, g, on, off, land, leaves, ...tiles] = await Promise.all([
      data.flora ? scans(data.flora.kinds, data.flora.data, data.flora.n) : new Map(),
      gltf.loadAsync(dir + 'level.glb'), picture(tl, dir + 'light.webp'), picture(tl, dir + 'dark.webp'),
      G ? Promise.all(['ground', ...(G.night ? ['groundoff'] : []), 'splat'].map((n) => picture(tl, `${dir}${n}.webp`))) : [],
      data.flora ? Promise.all(['c', 'a', 'n'].map((n) => picture(tl, `${base}tex/flora_${n}.webp`))) : [],
      ...['c', 'n'].flatMap((k) => T.map((n) => picture(im, `${base}tex/${n}_${k}.webp`))),
    ]);
    this.data = data;
    this.cell = data.cell ?? 0.25;
    if (G) {
      this.high = Float32Array.from(words(G.data), (v) => G.low + v * G.unit);
      // the plan on paper is drawn from the picture itself, so that one stays
      this.paper = land.at(-1)!.image as CanvasImageSource;
      const pack = land.map((t, i) => { t.flipY = false; t.channel = 1; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (i < land.length - 1) t.colorSpace = THREE.SRGBColorSpace; return press.texture(t, 2048); });
      this.grounds = { on: pack[0], off: G.night ? pack[1] : pack[0], splat: pack.at(-1)! };
    }
    const [lit, dark] = [on, off].map((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;
      t.channel = 1;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      const q = press.texture(t, 4096);
      forget(t);
      return q;
    });
    this.maps2 = { on: lit, off: dark };
    this.probes = [data.probes].flat().map((p) => { const on = unpack(p.lit); return { o: p.origin, s: p.step, d: p.dim, ys: p.ys ?? Array.from({ length: p.dim[1] }, (_, i) => p.origin[1] + i * p.step[1]), on, off: p.dark ? unpack(p.dark) : on, base: p.base }; });
    const cloth = new THREE.Texture(tiles[T.length + T.indexOf('fabric')]);
    cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
    this.weave = press.texture(cloth, 512);
    const mat = levelMaterial(lit, data.scale, this.maps = {
      color: stack(r, press, [...tiles.slice(0, T.length), plain('#fff')], true, press.fine ? 1024 : 512),
      bump: stack(r, press, [...tiles.slice(T.length), plain('rgb(128,128,255)')], false, press.fine ? 1024 : 512),
      grime: grime(r), env: this.envs, power: this.bulbs, time: this.clock, beat: this.beat,
    });
    for (const im of tiles) im.src = '';
    mat.shadowSide = THREE.FrontSide;

    const src: { m: THREE.Mesh; name: string }[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) src.push({ m, name: (m.material as THREE.Material).name }); });
    this.mat = mat;
    if (data.lift && data.torre) { const h = holes(data.lift); for (const q of src) q.m.geometry = carve(q.m.geometry, data.torre, [...h, ...cleared(q.name)]); }
    this.merge(src, mat);

    const [x0, x1, z0, z1] = data.inside, CELL = this.cell;
    this.bx = Math.floor(x0) - 6;
    this.bz = Math.floor(z0) - 6;
    this.bw = Math.ceil((x1 + 6 - this.bx) / BUCKET);
    this.bh = Math.ceil((z1 + 6 - this.bz) / BUCKET);
    for (const [x, y, z, hx, hy, hz, r, mat] of data.colliders) if (!this.shaft(x, y, z, hx, hy, hz, r, mat)) this.add({ x, y, z, hx, hy, hz: hz < 0 ? hx : hz, c: Math.cos(r), s: Math.sin(r), mat, round: hz < 0, off: false, q: 0 });
    if (data.lift && data.torre) {
      const S = SHAFT, y = S.top / 2, z = (S.front + S.back) / 2, d = (S.front - S.back) / 2 + 0.1;
      for (const s of [-1, 1]) this.add(this.stood(S.u + s * (S.half + 0.06), y, z, 0.06, y, d, 'steel'));
      this.add(this.stood(S.u, y, S.back - 0.02, S.half + 0.1, y, 0.06, 'steel'));
      { const k = CLOSED; this.add(this.stood((k.u0 + k.u1) / 2, (k.y0 + k.y1) / 2, k.v, (k.u1 - k.u0) / 2, (k.y1 - k.y0) / 2, 0.05, 'steel')); }
      this.gate = this.add(this.stood(S.u, y, S.wall - 0.06, S.open, y, 0.12, 'steel'));
    }
    for (const [x, z, hx, hz, r, y0, y1] of data.decks ?? []) {
      const d: Deck = { x, z, hx, hz, c: Math.cos(r), s: Math.sin(r), y0, y1 };
      if (data.torre && this.inTower(x, z)) d.f = this.floorOf(Math.min(y0, y1));
      this.spread(x, z, hx, hz, d.c, d.s, (k) => (this.floors[k] ??= []).push(d));
    }
    this.gx = Math.floor(x0) - 0.5;
    this.gz = Math.floor(z0) - 0.5;
    const GW = this.gw = Math.ceil((x1 + 0.5 - this.gx) / CELL), GH = this.gh = Math.ceil((z1 + 0.5 - this.gz) / CELL), GX = this.gx, GZ = this.gz;
    this.grid = new Uint8Array(GW * GH);
    if (G || data.decks?.length) { const h = (this.rise = new Float32Array(GW * GH)); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) h[j * GW + i] = this.ground(GX + (i + 0.5) * CELL, GZ + (j + 0.5) * CELL); }
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) this.grid[j * GW + i] = this.blocked(GX + (i + 0.5) * CELL, GZ + (j + 0.5) * CELL, 0.3) ? 1 : 0;
    if (this.rise) {
      const h = this.rise, b = (this.brink = new Uint8Array(GW * GH)), top = CELL * 1.05 + 0.06;
      for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const n = j * GW + i; for (const k of [n - 1, n + 1, n - GW, n + GW, n - GW - 1, n - GW + 1, n + GW - 1, n + GW + 1]) if (Math.abs(h[k] - h[n]) > top) { b[n] = 1; break; } }
    }

    this.sunDir.fromArray(data.sun);
    const e = new THREE.Color().fromArray(data.sunE);
    this.sun.intensity = e.r;
    this.sun.color.setRGB(1, e.g / e.r, e.b / e.r);
    if (G) this.terrain(G);
    const [cx, cy, cz, sw, sh] = data.shadow, deep = Math.max(90, Math.hypot(sw, sh) * 1.25 + 50);
    // the more memory there is, the finer the edges of the shade
    const fine = press.fine ? 3072 : 2048;
    this.setShadow(r, this.sun, fine, sh / sw > 0.6 ? fine : fine / 2, sw, sh, deep, SHADE);
    this.sun.shadow.camera.layers.enable(SHADE_LEAVES);
    this.sun.target.position.set(cx, cy, cz);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, deep / 2);
    const m = this.big ? [15, 11] : [Math.min(sw, 22), Math.min(sh, 14)];
    this.setShadow(r, this.movers, 1024, 1024, m[0], m[1], 90, MOVING);
    this.movers.shadow.camera.layers.enable(GHOST);
    this.follow(this.sun.target.position);
    if (BOUNDS[name]) { this.limits = new Limits(BOUNDS[name], (data.road ?? []).map((q) => [q[0], q[2]]), trails); this.limits.build(this, data.flora?.kinds ?? []); this.group.add(this.limits.group); }
    if (data.flora) this.flora = new Flora(data.flora, leaves, r, press, this, this.maps, this.probes[0], real, this.limits?.hedge);
    press.finish();
    if (this.flora) this.group.add(this.flora.group);
    // where someone standing would touch the sun; out in the open that is nearly everywhere
    this.lit = new Uint8Array(this.big ? 0 : GW * GH);
    const o = new THREE.Vector3();
    if (!this.big) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) for (let y = 0.15; y < 1.9; y += 0.35) {
      o.set(GX + (i + 0.5) * CELL, y, GZ + (j + 0.5) * CELL);
      if (this.lit[j * GW + i] || this.outside(o.x, o.z)) continue;
      if (this.raycast(o, this.sunDir, 60)) continue;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = (j + b) * GW + i + a; if (k >= 0 && k < this.lit.length) this.lit[k] = 1; }
    }
    const far = Cidade.of(name, data.torres), late = data.sunE[0] < 2;
    if (far.length) { this.town = new Cidade(far, { sky: data.sky, sun: this.sunDir, sunE: data.sunE, night: late, lit: late ? 0.46 : data.backdrop === 8 || data.backdrop === 5 ? 0.16 : 0.05 }); this.group.add(this.town.group); }
    this.group.add(this.sky());
    still(this.group);
  }
  /** Too large to draw or to search as one piece. */
  get big() { return !!this.data.ground; }
  private setShadow(r: THREE.WebGLRenderer, l: THREE.DirectionalLight, w: number, h: number, sw: number, sh: number, deep: number, layer: number) {
    l.castShadow = true;
    const s = l.shadow, c = s.camera;
    c.left = -sw; c.right = sw; c.top = sh; c.bottom = -sh; c.near = 1; c.far = deep;
    c.layers.set(layer);
    depthOnly(r, s, w, h);
    // as much as the ground falls away under one pixel of the map while the sun is low
    s.bias = -Math.max(0.051, (1.8 * 2 * sw) / w) / deep;
    s.normalBias = 0.02;
    s.radius = this.big && l === this.sun ? 1.7 : (w / 1600) * (13 / sw); // about 2 cm of soft edge, as from a real window
    s.autoUpdate = false;
    s.needsUpdate = true;
    this.group.add(l, l.target);
  }
  private snap = new THREE.Matrix4();
  /** Keeps the shadows of people around the player. They move by whole pixels, so their edges stay still. */
  follow(p: THREE.Vector3) {
    const l = this.movers, c = l.shadow.camera, u = (c.right - c.left) / l.shadow.mapSize.x, v = (c.top - c.bottom) / l.shadow.mapSize.y;
    this.snap.lookAt(this.sunDir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0));
    const q = p.clone().applyMatrix4(this.snap.clone().invert());
    q.set(Math.round(q.x / u) * u, Math.round(q.y / v) * v, q.z).applyMatrix4(this.snap);
    l.target.position.copy(q);
    l.position.copy(q).addScaledVector(this.sunDir, c.far / 2);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
  }

  /** Calls f with every square that an oriented rectangle touches. */
  private spread(x: number, z: number, hx: number, hz: number, c: number, s: number, f: (k: number) => void) {
    const ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz, m = BUCKET * 0.71;
    const i0 = Math.max(0, Math.floor((x - ex - this.bx) / BUCKET)), i1 = Math.min(this.bw - 1, Math.floor((x + ex - this.bx) / BUCKET)), j0 = Math.max(0, Math.floor((z - ez - this.bz) / BUCKET)), j1 = Math.min(this.bh - 1, Math.floor((z + ez - this.bz) / BUCKET));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = this.bx + (i + 0.5) * BUCKET - x, pz = this.bz + (j + 0.5) * BUCKET - z;
      if (Math.abs(c * px - s * pz) < hx + m && Math.abs(s * px + c * pz) < hz + m) f(j * this.bw + i);
    }
  }
  /** Adds something to bump into. Doors switch theirs off while they are open. */
  add(c: Collider) {
    this.cols.push(c);
    this.spread(c.x, c.z, c.hx, c.hz, c.c, c.s, (k) => (this.buckets[k] ??= []).push(c));
    return c;
  }

  /**
   * The bare ground of a big place, in square pieces. Each has coarser versions for when it is far away. They never lie higher
   * than the real ground, so that no road drowns in them, and their borders hang down, so that no gap shows between two pieces.
   */
  /** The colours laid over the pictures of the ground. In a town, moss is short grass that has seen no rain for months. */
  private get tones() { const t = (this.data.tints ?? []).map((q) => [...q]), G = this.data.ground!; if (!this.data.lush && t[2] && this.data.tiles[G.layers[2]] === 'moss' && this.data.tiles[G.layers[0]] !== 'litter') t[2] = [2.1, 1.28, 1.15]; if (this.data.lush) for (const q of t) if (q[1] > q[2] * 1.3) { q[0] *= 0.94; q[1] *= 0.84; q[2] *= 1.05; } return t; }
  private terrain(G: GroundData) {
    const g = this.grounds!, X = (G.nx - 1) * G.step, Z = (G.nz - 1) * G.step, H = this.high!, steep = !!this.data.road, e = G.step, n = Math.round(CHUNK / e);
    const mat = (this.land_ = landMaterial(g.on, this.data.scale, this.maps, g.splat, G.layers, this.tones, this.data.dry, steep, this.data.lush));
    const h = (i: number, j: number) => H[Math.min(G.nz - 1, Math.max(0, j)) * G.nx + Math.min(G.nx - 1, Math.max(0, i))];
    const P: number[] = [], N: number[] = [], U: number[] = [], Z0: number[] = [], pieces: Piece[] = [], v = new THREE.Vector3(), box = new THREE.Box3();
    const put = (i: number, j: number, y: number, s: number) => {
      const x = G.x + i * e, z = G.z + j * e;
      P.push(x, y, z);
      v.set(h(i - s, j) - h(i + s, j), 2 * s * e, h(i, j - s) - h(i, j + s)).normalize();
      N.push(v.x, v.y, v.z);
      U.push((x - G.x) / X, (z - G.z) / Z);
      Z0.push(this.reflects(x, z));
      return P.length / 3 - 1;
    };
    for (let cj = 0; cj < G.nz - 1; cj += n) for (let ci = 0; ci < G.nx - 1; ci += n) {
      const w = Math.min(n, G.nx - 1 - ci), d = Math.min(n, G.nz - 1 - cj), made: { list: number[]; from: number }[] = [];
      box.makeEmpty();
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) box.expandByPoint(v.set(G.x + (ci + i) * e, h(ci + i, cj + j), G.z + (cj + j) * e));
      for (const s of [1, 2, 4]) {
        const lines = (k: number) => { const q: number[] = []; for (let i = 0; i < k; i += s) q.push(i); q.push(k); return q; }, A = lines(w), B = lines(d), low = B.map((b) => A.map((a) => h(ci + a, cj + b)));
        let off = 0;
        const err: number[] = [];
        // how far this version lies above the ground anywhere, so that it can be sunk by as much
        if (s > 1) {
          const y = low.map((r) => r.slice());
          for (let b = 0; b < B.length - 1; b++) for (let a = 0; a < A.length - 1; a++) {
            let over = 0;
            for (let j = B[b]; j <= B[b + 1]; j++) for (let i = A[a]; i <= A[a + 1]; i++) {
              const p = (i - A[a]) / (A[a + 1] - A[a]), q = (j - B[b]) / (B[b + 1] - B[b]), k = q > p ? y[b][a] + (y[b + 1][a] - y[b][a]) * q + (y[b + 1][a + 1] - y[b + 1][a]) * p : y[b][a] + (y[b][a + 1] - y[b][a]) * p + (y[b + 1][a + 1] - y[b][a + 1]) * q, f = k - h(ci + i, cj + j);
              over = Math.max(over, f);
            }
            for (const [c, r] of [[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]]) low[r][c] = Math.min(low[r][c], y[r][c] - over);
          }
          // the error that is left once it has been sunk
          off = 0;
          for (let b = 0; b < B.length - 1; b++) for (let a = 0; a < A.length - 1; a++) for (let j = B[b]; j <= B[b + 1]; j++) for (let i = A[a]; i <= A[a + 1]; i++) {
            const p = (i - A[a]) / (A[a + 1] - A[a]), q = (j - B[b]) / (B[b + 1] - B[b]), k = q > p ? low[b][a] + (low[b + 1][a] - low[b][a]) * q + (low[b + 1][a + 1] - low[b + 1][a]) * p : low[b][a] + (low[b][a + 1] - low[b][a]) * p + (low[b + 1][a + 1] - low[b][a + 1]) * q;
            err.push(h(ci + i, cj + j) - k);
          }
          // a single sharp stone does not count
          err.sort((x, y) => x - y);
          off = err[Math.floor(err.length * 0.97)];
        }
        const list: number[] = [], id = B.map((b, r) => A.map((a, c) => put(ci + a, cj + b, low[r][c], s)));
        for (let r = 0; r < B.length - 1; r++) for (let c = 0; c < A.length - 1; c++) { const a = id[r][c], b = id[r + 1][c], f = id[r + 1][c + 1]; list.push(a, b, f, a, f, id[r][c + 1]); }
        const rim = (line: [number, number][]) => { let was: [number, number] | null = null; for (const [r, c] of line) { const top = id[r][c], foot = put(ci + A[c], cj + B[r], low[r][c] - 0.25 - s * 0.3, s); if (was) list.push(was[0], was[1], foot, was[0], foot, top); was = [top, foot]; } }, R = B.length - 1, C = A.length - 1;
        rim(A.map((_, c) => [R, c])); rim(A.map((_, c) => [0, C - c])); rim(B.map((_, r) => [r, 0])); rim(B.map((_, r) => [R - r, C]));
        // good enough once its error is two or three pixels, or anyway where the haze begins
        const from = s > 1 ? [35, 50, 75, 110, 165, 250].find((k) => k >= off * 180 && k >= s * 17) ?? s * 125 : 0;
        if (made.length && from <= made.at(-1)!.from) made.pop();
        made.push({ list, from });
      }
      const ball = box.getBoundingSphere(new THREE.Sphere());
      made.forEach((q, k) => pieces.push({ ...q, to: made[k + 1]?.from, ball }));
    }
    if (steep) {
      // the edge hangs down a little, so that no light shows where other land begins
      const I: number[] = [];
      box.makeEmpty();
      const rim = (list: [number, number][]) => list.forEach(([i, j], k) => {
        const x = G.x + i * e, z = G.z + j * e, y = h(i, j), at = P.length / 3;
        for (const d of [0, 5]) { P.push(x, y - d, z); box.expandByPoint(v.set(x, y - d, z)); N.push(0, 1, 0); U.push((x - G.x) / X, (z - G.z) / Z); Z0.push(0); }
        if (k) I.push(at - 2, at - 1, at, at, at - 1, at + 1, at - 2, at, at - 1, at, at + 1, at - 1);
      });
      for (const j of [0, G.nz - 1]) rim(Array.from({ length: G.nx }, (_, i) => [i, j]));
      for (const i of [0, G.nx - 1]) rim(Array.from({ length: G.nz }, (_, j) => [i, j]));
      pieces.push({ list: I, ball: box.getBoundingSphere(new THREE.Sphere()) });
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', lean(new THREE.Float32BufferAttribute(P, 3)));
    q.setAttribute('normal', lean(new THREE.BufferAttribute(Int8Array.from({ length: (N.length / 3) * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(N[(i >> 2) * 3 + (i % 4)] * 127))), 4, true)));
    q.setAttribute('uv1', lean(new THREE.BufferAttribute(Uint16Array.from(U, (v) => v * 65535 + 0.5), 2, true)));
    q.setAttribute('aZone', lean(new THREE.BufferAttribute(Uint8Array.from({ length: Z0.length * 4 }, (_, i) => (i % 4 ? 0 : Z0[i >> 2])), 4)));
    const m = new Parts(q, mat, pieces).mesh;
    m.receiveShadow = true;
    m.renderOrder = 2;
    this.group.add(m);
  }

  /** The whole building becomes one mesh, plus a bare copy for depth and shadows. */
  private merge(src: { m: THREE.Mesh; name: string }[], mat: THREE.MeshStandardMaterial) {
    sight.house = this.data.torre ? (e) => { const n = this.inTower(e.x, e.z, 0.3) ? this.floorOf(e.y - 0.5) : 0; return [n - 2, n + 2]; } : null;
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
    const n = parts.reduce((k, { from }) => k + from.length, 0), f = (k: number) => new Float32Array(n * k), half = THREE.DataUtils.toHalfFloat;
    // only as many bits as each number deserves: this goes past the card for every picture
    const pos = f(3), nor = new Int8Array(n * 4), uv = f(2), uv1 = new Uint16Array(n * 2), tan = f(3), bit = f(3), gr = f(2), am = new Uint8Array(n * 4), col = new Uint16Array(n * 4);
    // a piece for every square of the place and every size of thing in it: what is small need only be drawn from near by
    const all: number[][] = [], cast: number[][] = [], bare_: number[][] = [], reach: number[] = [], storeys: number[] = [], keys = new Map<string, number>();
    // the view beyond the edge of the place comes in larger squares, and throws no shadow on it
    const [ex0, ex1, ez0, ez1] = this.data.inside, near_ = this.data.walk ?? [[ex0, ex1, ez0, ez1]], away = (x: number, z: number) => this.big && !near_.some((w) => x > w[0] - 9 && x < w[1] + 9 && z > w[2] - 9 && z < w[3] + 9);
    const piece = (x: number, z: number, size: number, floor = -1) => {
      const f = away(x, z), o = Math.hypot(x - (ex0 + ex1) / 2, z - (ez0 + ez1) / 2), c = !f ? CHUNK : o < 420 ? 48 : o < 1500 ? 300 : 4000, k = this.big ? `${+f}${size} ${c} ${Math.floor(x / c)},${Math.floor(z / c)} ${floor}` : '';
      if (!keys.has(k)) { keys.set(k, all.length); all.push([]); cast.push([]); bare_.push([]); storeys.push(floor); reach.push(this.big ? (size < 3 && !f && this.indoors(x, z) ? 0.6 : 1) * SIZES[size][1] : Infinity); }
      return keys.get(k)!;
    };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), glazed = this.data.panes ?? [];
    let at = 0;
    for (const { g, name, from, tri } of parts) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = g.attributes.uv1;
      const [k, metal, rough, kind, cr, cg, cb] = this.data.materials[name], sizes = this.big ? bulk(P, g.index!) : null;
      for (let e = 0; e < from.length; e++) {
        const i = from[e] >> 3, j = at + e, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
        pos.set([x, y, z], j * 3);
        nor.set([N.getX(i) * 127, N.getY(i) * 127, N.getZ(i) * 127], j * 4);
        uv.set([U.getX(i), -U.getY(i)], j * 2); // the tiles are stored top row first
        uv1.set([L.getX(i) * 65535 + 0.5, L.getY(i) * 65535 + 0.5], j * 2);
        const [u, v, w] = nx >= ny && nx >= nz ? [z, y, x] : nz >= ny ? [x, y, z] : [x, z, y];
        // land has no sides to unfold it from, so it is seen along a slanted line
        if (kind === 5) gr.set([(x + y * 0.5) / GRIME, (z + y * 0.8) / GRIME], j * 2);
        else gr.set([u / GRIME + Math.round(w * 8) * 0.377, v / GRIME], j * 2);
        am.set([k < 0 ? this.data.tiles.length : k, metal * 255 + 0.5, rough * 255 + 0.5, kind], j * 4);
        col.set([half(cr), half(cg), half(cb), half(from[e] & 7)], j * 4);
      }
      for (let i = 0; i < tri.length; i += 3) {
        const e = tri.slice(i, i + 3), t = e.map((v) => v + at), q = e.map((v) => from[v] >> 3);
        // the bars of a window go with its glass
        if (glazed.length) { const b = barred(glazed, P.getX(q[0]), P.getY(q[0]), P.getZ(q[0])); if (b && b === barred(glazed, P.getX(q[1]), P.getY(q[1]), P.getZ(q[1])) && b === barred(glazed, P.getX(q[2]), P.getY(q[2]), P.getZ(q[2]))) continue; }
        const cx = (P.getX(q[0]) + P.getX(q[1]) + P.getX(q[2])) / 3, cz = (P.getZ(q[0]) + P.getZ(q[1]) + P.getZ(q[2])) / 3, r = sizes ? sizes[i / 3] : 9, c = piece(cx, cz, kind === 2 || kind > 5.5 ? 3 : SIZES.findIndex((z) => r <= z[0]), this.within(cx, cz, P.getY(q[0]), P.getY(q[1]), P.getY(q[2])));
        all[c].push(...t);
        if (name !== 'paper' && kind !== 3 && !away(cx, cz)) cast[c].push(...t);
        if (kind !== 3) bare_[c].push(...t);
        // directions in which the tile's axes run over the surface
        A.fromBufferAttribute(P, q[1]).sub(B.fromBufferAttribute(P, q[0]));
        const e1 = A.clone(), e2 = A.fromBufferAttribute(P, q[2]).sub(B).clone();
        const u1 = U.getX(q[1]) - U.getX(q[0]), v1 = U.getY(q[1]) - U.getY(q[0]), u2 = U.getX(q[2]) - U.getX(q[0]), v2 = U.getY(q[2]) - U.getY(q[0]), d = Math.sign(u1 * v2 - u2 * v1) || 1;
        const T = e1.clone().multiplyScalar(v2 * d).addScaledVector(e2, -v1 * d).normalize(), S = e2.clone().multiplyScalar(u1 * d).addScaledVector(e1, -u2 * d).normalize();
        for (const j of t) for (let a = 0; a < 3; a++) { tan[j * 3 + a] += T.getComponent(a); bit[j * 3 + a] += S.getComponent(a); }
      }
      at += from.length;
    }
    const [tan8, bit8] = [tan, bit].map((a) => { const q = new Int8Array(n * 4); for (let i = 0, o = 0; i < a.length; i += 3, o += 4) { const l = 127 / (Math.hypot(a[i], a[i + 1], a[i + 2]) || 1); q[o] = Math.round(a[i] * l); q[o + 1] = Math.round(a[i + 1] * l); q[o + 2] = Math.round(a[i + 2] * l); } return q; });
    const attr: Record<string, THREE.BufferAttribute> = { position: lean(new THREE.BufferAttribute(pos, 3)), normal: lean(new THREE.BufferAttribute(nor, 4, true)), uv: lean(new THREE.BufferAttribute(uv, 2)), uv1: lean(new THREE.BufferAttribute(uv1, 2, true)), aTan: lean(new THREE.BufferAttribute(tan8, 4, true)), aBit: lean(new THREE.BufferAttribute(bit8, 4, true)), aGr: lean(new THREE.BufferAttribute(gr, 2)), aMat: lean(new THREE.BufferAttribute(am, 4)), aCol: lean(new THREE.Float16BufferAttribute(col, 4)) };
    const thin = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), dull = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });
    const bounds = pos, box = new THREE.Box3(), balls = all.map((list) => { box.makeEmpty(); for (const k of list) box.expandByPoint(A.set(bounds[k * 3], bounds[k * 3 + 1], bounds[k * 3 + 2])); return box.getBoundingSphere(new THREE.Sphere()); });
    const geo = (names = Object.keys(attr)) => { const q = new THREE.BufferGeometry(); for (const k of names) q.setAttribute(k, attr[k]); return q; };
    const parts_ = (lists: number[][], to: (i: number) => number): Piece[] => lists.map((list, i) => ({ list, ball: balls[i], to: to(i), floor: storeys[i] }));
    const mesh = new Parts(geo(), mat, parts_(all, (i) => reach[i])).mesh;
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    // only the depth of what is large and near, first of all: whatever a wall hides is then never shaded
    const depth = new Parts(geo(['position']), thin, parts_(bare_.map((l, i) => (reach[i] === Infinity ? l : [])), () => (this.big ? 75 : Infinity))).mesh;
    depth.renderOrder = -4;
    const shade = new Parts(geo(['position']), dull, parts_(cast, () => Infinity)).mesh;
    shade.castShadow = true;
    shade.layers.set(SHADE);
    this.group.add(mesh, depth, shade);
    this.built = mesh;
  }

  private built: THREE.Mesh | null = null;
  private lid: { w: number; h: number; k: number; x: number; z: number; on: Uint8Array } | null = null;
  private paint: { w: number; h: number; d: Uint8ClampedArray } | null = null;
  private wood: { w: number; h: number; x: number; z: number; k: Float32Array } | null = null;
  /** Looks at the place from above once, to learn where the bare ground is covered by roads, floors and roofs, where trees stand, and what the ground is made of. */
  chart(r: THREE.WebGLRenderer) {
    if (this.lid || !this.built || !this.data.ground) return;
    const [x0, x1, z0, z1] = this.data.inside, m = 6, X = x0 - m, Z = z0 - m, W = x1 - x0 + 2 * m, D = z1 - z0 + 2 * m, k = Math.max(0.09, Math.max(W, D) / 2048), w = Math.ceil(W / k), h = Math.ceil(D / k), lo = this.data.ground.low - 1, span = 200;
    const cam = new THREE.OrthographicCamera(0, w * k, 0, -h * k, 1, 700), t = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), own = this.built.material, was = r.getRenderTarget(), tone = r.getClearColor(new THREE.Color()), a = r.getClearAlpha();
    cam.position.set(X, lo + 500, Z); cam.up.set(0, 0, -1); cam.lookAt(X, lo, Z); cam.updateMatrixWorld();
    const see = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { lo: { value: lo }, span: { value: span } }, vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform float lo, span; varying float y; void main(){ float e = clamp( ( y - lo ) / span, 0., .99999 ) * 255.; gl_FragColor = vec4( floor( e ) / 255., fract( e ), 0., 1. ); }' });
    this.built.material = see;
    r.setClearColor(0, 0); r.setRenderTarget(t); r.clear(); r.render(this.built as unknown as THREE.Scene, cam);
    const px = new Uint8Array(w * h * 4), on = new Uint8Array(w * h);
    r.readRenderTargetPixels(t, 0, 0, w, h, px);
    r.setRenderTarget(was); r.setClearColor(tone, a); this.built.material = own; see.dispose(); t.dispose();
    // rows of a picture run from the bottom up
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((h - 1 - j) * w + i) * 4; if (px[o + 3]) { const y = lo + ((px[o] + px[o + 1] / 255) / 255) * span; if (y > this.land(X + (i + 0.5) * k, Z + (j + 0.5) * k) + 0.006) on[j * w + i] = 1; } }
    this.lid = { w, h, k, x: X, z: Z, on };
    const im = this.paper as HTMLImageElement, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0);
    this.paint = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
    c.width = 0;
    const tw = Math.ceil(W / 2), th = Math.ceil(D / 2), q = new Float32Array(tw * th);
    for (const [x, z, reach] of this.flora?.trunks() ?? []) for (let j = Math.max(0, Math.floor((z - reach - Z) / 2)); j <= Math.min(th - 1, (z + reach - Z) / 2); j++) for (let i = Math.max(0, Math.floor((x - reach - X) / 2)); i <= Math.min(tw - 1, (x + reach - X) / 2); i++) { const d = Math.hypot(X + (i + 0.5) * 2 - x, Z + (j + 0.5) * 2 - z); q[j * tw + i] = Math.max(q[j * tw + i], 1 - d / (reach + 1)); }
    this.wood = { w: tw, h: th, x: X, z: Z, k: q };
  }
  /** Is there a road, a floor or a roof over the bare ground? Outside the place there is always something. */
  covered(x: number, z: number) { const l = this.lid; if (!l) return true; const i = Math.floor((x - l.x) / l.k), j = Math.floor((z - l.z) / l.k); return i < 0 || j < 0 || i >= l.w || j >= l.h || l.on[j * l.w + i] > 0; }
  /** How close something built is: 1 right beside it, 0 from about a metre on. */
  edge(x: number, z: number) { const c = (d: number) => { const e = d * 0.71; return this.covered(x + d, z) || this.covered(x - d, z) || this.covered(x, z + d) || this.covered(x, z - d) || this.covered(x + e, z + e) || this.covered(x - e, z - e); }; return c(0.22) ? 1 : c(0.5) ? 0.65 : c(0.95) ? 0.25 : 0; }
  /** Earth and green in the picture of the ground, 0..1. */
  splat(x: number, z: number): [number, number] { const p = this.paint, G = this.data.ground!; if (!p) return [0, 0]; const i = Math.min(p.w - 1, Math.max(0, Math.floor(((x - G.x) / ((G.nx - 1) * G.step)) * p.w))), j = Math.min(p.h - 1, Math.max(0, Math.floor(((z - G.z) / ((G.nz - 1) * G.step)) * p.h))), o = (j * p.w + i) * 4; return [p.d[o] / 255, p.d[o + 1] / 255]; }
  /** How much a tree spreads over this spot. */
  shadeOf(x: number, z: number) { const q = this.wood; if (!q) return 0; const i = Math.floor((x - q.x) / 2), j = Math.floor((z - q.z) / 2); return i < 0 || j < 0 || i >= q.w || j >= q.h ? 0 : q.k[j * q.w + i]; }
  /** The same soil once more, for what is laid over it close by; it also takes the shadows in the map `fine`. */
  soil(tex: THREE.IUniform, mat: THREE.IUniform, on: THREE.IUniform) {
    const g = this.grounds!, G = this.data.ground!;
    this.near = landMaterial(this.powered ? g.on : g.off, this.data.scale, this.maps, g.splat, G.layers, this.tones, this.data.dry, !!this.data.road, this.data.lush, { tex, mat, on });
    this.near.envMap = this.env[0];
    return this.near;
  }
  private near: THREE.MeshStandardMaterial | null = null;

  /** Room of a point, and the reflection it uses. */
  zoneOf(x: number, z: number) { return this.data.zones.findIndex((b) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]); }
  reflects(x: number, z: number) { if (this.data.torre && this.data.torre.eye >= 0 && this.inTower(x, z)) return this.data.torre.eye; const i = this.zoneOf(x, z); return i < 0 ? 0 : this.data.zones[i][4]; }
  outside(x: number, z: number) { const b = this.data.inside; if (this.data.walk && !this.data.walk.some((w) => x > w[0] && x < w[1] && z > w[2] && z < w[3])) return true; return x < b[0] || x > b[1] || z < b[2] || z > b[3] || this.zoneOf(x, z) < 0; }
  /** Height of the bare ground. */
  land(x: number, z: number) {
    const G = this.data.ground, H = this.high;
    if (!G || !H) return 0;
    const u = Math.min(Math.max((x - G.x) / G.step, 0), G.nx - 1.001), v = Math.min(Math.max((z - G.z) / G.step, 0), G.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i;
    // the same two triangles as in the picture
    return b > a ? H[k] + (H[k + G.nx] - H[k]) * b + (H[k + G.nx + 1] - H[k + G.nx]) * a : H[k] + (H[k + 1] - H[k]) * a + (H[k + G.nx + 1] - H[k + 1]) * b;
  }
  // ---- a house with floors one above the other: everything that knows a place only by its plan knows the floor the player is on
  /** Which floor of it that is; 0 is the street. */
  storey = 0;
  /** The car of the lift, in the axes of the tower: whoever stands in it goes where it goes. */
  cabin: { u: number; half: number; front: number; back: number; y: number; moving: boolean } | null = null;
  /** What stands in the doorway of the lift while it is shut. */
  gate: Collider | null = null;
  private stood(u: number, y: number, v: number, hx: number, hy: number, hz: number, mat: string): Collider { const t = this.data.torre!, c = Math.cos(t.r), s = Math.sin(t.r); return { x: t.x + u * c + v * s, y, z: t.z - u * s + v * c, hx, hy, hz, c, s, mat, round: false, off: false, q: 0 }; }
  /** The wall that the lift stands behind is two walls, with a doorway between them. */
  private shaft(x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number, mat: string) {
    const t = this.data.torre; if (!this.data.lift || !t || Math.abs(r - t.r) > 0.01) return false;
    const c = Math.cos(t.r), s = Math.sin(t.r), u = c * (x - t.x) - s * (z - t.z), v = s * (x - t.x) + c * (z - t.z), S = SHAFT;
    if (Math.abs(v - S.wall) > 0.05 || hz > 0.1 || u - hx > S.u - S.open || u + hx < S.u + S.open || !this.data.lift.some((f) => Math.abs(y - hy - f) < 0.3)) return false;
    const a = S.u - S.open - (u - hx), b = u + hx - S.u - S.open;
    this.add(this.stood(u - hx + a / 2, y, v, a / 2, hy, hz, mat)); this.add(this.stood(u + hx - b / 2, y, v, b / 2, hy, hz, mat));
    return true;
  }
  /** The floor of the car, for whoever stands in it. */
  private lifted(x: number, z: number) { const q = this.cabin, t = this.data.torre; if (!q || !t) return null; const c = Math.cos(t.r), s = Math.sin(t.r), u = c * (x - t.x) - s * (z - t.z), v = s * (x - t.x) + c * (z - t.z); return Math.abs(u - q.u) < q.half + 0.1 && v < q.front && v > q.back - 0.3 ? q.y : null; }
  inTower(x: number, z: number, pad = 0) { const t = this.data.torre; if (!t) return false; const c = Math.cos(t.r), s = Math.sin(t.r), px = x - t.x, pz = z - t.z; return Math.abs(c * px - s * pz) < t.hx + pad && Math.abs(s * px + c * pz) < t.hz + pad; }
  /** The floor that somebody at this height stands on. */
  floorOf(y: number) { const b = this.data.torre!.bases; let i = 0; while (i + 1 < b.length && b[i + 1] <= y + 0.3) i++; return i; }
  private plans = new Map<number, { rise: Float32Array; grid: Uint8Array; brink: Uint8Array }>();
  /** The floor of the tower that something stands on, if it is wholly inside it and does not reach up to the next; or -1. */
  private within(x: number, z: number, ...y: number[]) { if (!this.data.torre || !this.inTower(x, z, -0.45)) return -1; const lo = Math.min(...y), hi = Math.max(...y), i = this.floorOf(lo), top = this.data.torre.bases[i + 1]; return i > 1 && top !== undefined && hi < top + 0.05 ? i : -1; }
  /** Called whenever the player has moved. */
  climbed(p: THREE.Vector3) {
    if (!this.data.torre || this.cabin?.moving) return;
    const n = this.inTower(p.x, p.z, 0.4) ? this.floorOf(p.y) : 0;
    if (n === this.storey) return;
    this.storey = n;
    this.known.clear(); this.lands = null;
    const t = this.data.torre, C = this.cell, R = Math.hypot(t.hx, t.hz) + 1, i0 = Math.max(1, Math.floor((t.x - R - this.gx) / C)), j0 = Math.max(1, Math.floor((t.z - R - this.gz) / C)), w = Math.min(this.gw - 2, Math.ceil((t.x + R - this.gx) / C)) - i0, h = Math.min(this.gh - 2, Math.ceil((t.z + R - this.gz) / C)) - j0, W = this.gw;
    let q = this.plans.get(n);
    if (!q) {
      this.plans.set(n, (q = { rise: new Float32Array(w * h), grid: new Uint8Array(w * h), brink: new Uint8Array(w * h) }));
      const at = (i: number, j: number): [number, number] => [this.gx + (i0 + i + 0.5) * C, this.gz + (j0 + j + 0.5) * C];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [x, z] = at(i, j), inside = this.inTower(x, z); q.rise[j * w + i] = this.ground(x, z); q.grid[j * w + i] = (n > 0 && !inside && t.eye >= 0) || this.blocked(x, z, 0.3) ? 1 : 0; }
      const top = C * 1.05 + 0.06;
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; for (const o of [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1]) if (Math.abs(q.rise[k + o] - q.rise[k]) > top) { q.brink[k] = 1; break; } }
    }
    for (let j = 0; j < h; j++) { const a = (j0 + j) * W + i0; this.grid.set(q.grid.subarray(j * w, j * w + w), a); this.rise?.set(q.rise.subarray(j * w, j * w + w), a); this.brink?.set(q.brink.subarray(j * w, j * w + w), a); }
  }
  /** Height someone stands at: water, a floor or the ground. */
  ground(x: number, z: number) {
    for (const p of this.pits) if (x > p[0] && x < p[1] && z > p[2] && z < p[3]) return p[4];
    const f = this.floors[Math.floor((z - this.bz) / BUCKET) * this.bw + Math.floor((x - this.bx) / BUCKET)];
    let y = -Infinity;
    if (f) for (const d of f) {
      if (d.f !== undefined && d.f !== this.storey) continue;
      const px = x - d.x, pz = z - d.z, u = d.c * px - d.s * pz, w = d.s * px + d.c * pz;
      if (Math.abs(u) <= d.hx && Math.abs(w) <= d.hz) y = Math.max(y, d.y0 + ((d.y1 - d.y0) * (u + d.hx)) / (2 * d.hx));
    }
    return y > -Infinity ? y : this.storey && this.inTower(x, z) ? this.data.torre!.bases[this.storey] : this.land(x, z);
  }
  /** Height of a thing whose floor is not said: in a house with floors that is the lowest, wherever the player happens to be. */
  base(x: number, z: number) { const on = this.storey; if (!on || !this.inTower(x, z)) return this.ground(x, z); this.storey = 0; const y = this.ground(x, z); this.storey = on; return y; }
  /** The highest slope or floor here that is not above `top`. */
  private stair(x: number, z: number, top: number) {
    const f = this.floors[Math.floor((z - this.bz) / BUCKET) * this.bw + Math.floor((x - this.bx) / BUCKET)];
    let y = -Infinity;
    if (f) for (const d of f) {
      const px = x - d.x, pz = z - d.z, u = d.c * px - d.s * pz, w = d.s * px + d.c * pz;
      if (Math.abs(u) <= d.hx && Math.abs(w) <= d.hz) { const h = d.y0 + ((d.y1 - d.y0) * (u + d.hx)) / (2 * d.hx); if (h <= top) y = Math.max(y, h); }
    }
    return y;
  }
  /** Depth of the water over the ground here, 0 on dry land. */
  wet(x: number, z: number) { return this.data.water === undefined ? 0 : Math.max(0, this.data.water - this.ground(x, z)); }

  /** Switches the electricity. */
  power(on: boolean) {
    this.powered = on;
    this.bulbs.value = on ? 1 : 0;
    this.mat.lightMap = on ? this.maps2.on : this.maps2.off;
    if (this.land_ && this.grounds) this.land_.lightMap = on ? this.grounds.on : this.grounds.off;
    if (this.near && this.grounds) this.near.lightMap = on ? this.grounds.on : this.grounds.off;
    this.flora?.power(on);
    if (this.data.flood) this.sun.intensity = on ? this.data.sunE[0] : 0;
  }
  tick(t: number, cam?: THREE.PerspectiveCamera) { this.clock.value = t % 1000; this.town?.tick(t % 1000, this.powered ? 1 : 0); if (cam) this.flora?.update(cam, t); }

  get look() { return this.data.look; }
  get eyes() { return this.data.eyes; }
  get roofs() { return this.data.roofs ?? []; }
  /** The picture that says what covers the ground. */
  get mapped() { return this.paper ?? undefined; }
  private paper: CanvasImageSource | null = null;
  get heavy() { return this.data.heavy; }
  get fog() { return this.data.fog ?? [0, 0, 0, 0]; }
  get reach() { return this.data.reach ?? 16; }
  indoors(x: number, z: number) { if (this.data.torre && this.inTower(x, z)) return this.storey < this.data.torre.bases.length - 1; return this.roofs.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]); }
  /** Gives back the graphics memory. */
  dispose() {
    for (const t of [this.maps2.on, this.maps2.off, this.maps.color, this.maps.bump, this.maps.grime, this.weave, ...this.env, ...(this.grounds ? [this.grounds.on, this.grounds.off, this.grounds.splat] : [])]) t.dispose();
    this.flora?.dispose();
    this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    for (const l of [this.sun, this.movers]) l.dispose();
  }
  /** The textures seen at a slant. */
  get tiles() { return [this.maps.color, this.maps.bump]; }

  /** Can sunlight touch someone standing at p? */
  sunny(p: THREE.Vector3) { return this.sun.intensity > 0 && (this.big || this.lit[Math.floor((p.z - this.gz) / this.cell) * this.gw + Math.floor((p.x - this.gx) / this.cell)] === 1); }

  private sky() {
    const s = this.data.sky;
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { c: { value: new THREE.Vector3(s[0], s[1], s[2]) }, d: { value: this.sunDir }, mist: { value: new THREE.Vector3(...this.fog) } },
      vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position = vec4( p.xy, p.w * .9999999, p.w ); }',
      fragmentShader: `uniform vec3 c, d, mist; varying vec3 v;
        float h( float x ) { return fract( sin( x * 91.7 ) * 4375.5 ); }
        float n( float x ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( h( i ), h( i + 1. ), f ); }
        float m( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); float o = i.x + i.y * 57.; return mix( mix( h( o ), h( o + 1. ), f.x ), mix( h( o + 57. ), h( o + 58. ), f.x ), f.y ); }
        // clouds lie on a ceiling: they get smaller and closer towards the horizon
        float clouds( vec3 q ) { vec2 u = q.xz / ( max( q.y, 0. ) + .22 ) + 40.; u += .6 * m( u * 1.3 ); return ( m( u * vec2( 1.1, 1.7 ) ) * .54 + m( u * vec2( 2.9, 4.3 ) ) * .27 + m( u * 9.3 ) * .13 + m( u * 21. ) * .06 - .5 ) * 1.45 + .5; }
        void main(){ vec3 q = normalize( v ), k; float a = atan( q.x, q.z ), y = q.y, e_ = q.x * 1.9 + q.z * 1.2; // e_ goes round without a seam
        ` + [`
          a *= 14.; float i = floor( a ), top = .03 + .13 * h( i ); k = c * ( 1.9 - y ) * .75 + vec3( 1., .8, .5 ) * pow( max( dot( q, d ), 0. ), 24. ) * 6.;
          float w = step( .35, fract( a * 5. ) ) * step( .4, fract( y * 95. ) );
          k = mix( k, c * mix( .55, .34, w ) * ( .8 + .4 * h( i + 3. ) ), 1. - smoothstep( top - .003, top + .003, y ) );`, `
          // low clouds over a lit town, and its lights across the water
          float g = exp( -max( y, 0. ) * 7. ); k = c * ( .7 + .5 * clouds( q ) ) + vec3( .11, .060, .030 ) * g * ( .5 + .8 * n( e_ * 3. ) );
          float hill = .012 + .030 * n( a * 5. ) + .014 * n( a * 17. ); if ( y < hill ) { k = vec3( .006, .008, .012 );
            vec2 u = vec2( a * 150., y * 420. ); float r = h( floor( u.x ) + 57. * floor( u.y ) ); vec2 e = fract( u ) - .5; k += step( .82, r ) * exp( -dot( e, e ) * 22. ) * mix( vec3( 1.6, .75, .22 ), vec3( .9, 1.1, 1.4 ), step( .95, r ) ) * smoothstep( -.02, .004, y ); }`, `
          // sunrise behind ridges, paler with distance
          float s = max( dot( q, d ), 0. ), g = exp( -max( y, 0. ) * 3.4 ); vec2 f = normalize( d.xz ); float t = dot( normalize( q.xz + 1e-5 ), f ) * .5 + .5;
          k = mix( c * vec3( .62, .80, 1.12 ), mix( c * vec3( 1.05, .95, .95 ), vec3( 3.1, 1.55, .72 ), t * t ), g ) + vec3( 1., .62, .30 ) * ( pow( s, 420. ) * 60. + pow( s, 12. ) * 1.5 );
          for ( int i = 0; i < 4; i++ ) { float o = float( i ), r = .135 - o * .040 + ( .060 - o * .006 ) * ( n( a * ( 3. + o * 2.3 ) + o * 7. ) + .4 * n( a * ( 11. + o * 5. ) + o ) ) - .035; k = mix( k, mix( vec3( .85, .72, .74 ), vec3( .075, .095, .070 ), o / 3. ) * ( .7 + .6 * t ), 1. - smoothstep( r - .0025, r + .0025, y ) ); }`, `
          // pale morning over the forest, drowned in mist near the horizon
          float s = max( dot( q, d ), 0. ); k = c * mix( vec3( 1.5, 1.45, 1.25 ), vec3( .62, .86, 1.15 ), smoothstep( .1, .9, y ) ) * ( .82 + .36 * clouds( q ) * smoothstep( 0., .4, y ) ); k += vec3( 1., .80, .50 ) * ( pow( s, 900. ) * 90. + pow( s, 24. ) * 3. + pow( s, 5. ) * .5 ); k = mix( mist * 1.15, k, smoothstep( .02, .45, y ) );`, `
          // the bay at night: the towers of the city on one side, the dark sea with its ships on the other
          float land_ = smoothstep( -.05, -.35, q.z ), up = max( y, 0. ), glow = exp( -up * 5.5 ); k = c * ( .8 + .5 * clouds( q ) ) + vec3( .075, .046, .030 ) * glow * land_ * ( .7 + .6 * n( e_ * 4. ) ); vec2 st = floor( vec2( a * 260., y * 260. ) ); k += step( .9985, h( st.x + st.y * 91. ) ) * vec3( .5, .55, .7 ) * smoothstep( .1, .5, y );
          k += vec3( .8, .86, 1. ) * ( smoothstep( .99965, .99985, dot( q, d ) ) * 5. + pow( max( dot( q, d ), 0. ), 90. ) * .10 );
          if ( land_ > 0. ) { for ( int r = 0; r < 2; r++ ) { float w = a * ( r == 0 ? 46. : 27. ), i = floor( w ), t = ( r == 0 ? .022 + .060 * h( i ) * h( i + 5. ) : .018 + .125 * pow( h( i + 9. ), 3. ) ) * land_, x = fract( w ); if ( y < t && x > .06 && x < .94 && y > -.02 ) { vec2 u = vec2( x * ( r == 0 ? 7. : 9. ), y * 330. ); float o = h( floor( u.x ) + 17. * floor( u.y ) + i * 3.1 ); vec2 e = abs( fract( u ) - .5 ); float on = step( .52, o ) * step( max( e.x, e.y ), .33 ); vec3 tone = o > .93 ? vec3( .7, .95, 1.2 ) : o > .7 ? vec3( 1.25, .95, .55 ) : vec3( 1.1, .72, .32 ); k = vec3( .010, .011, .016 ) * ( r == 0 ? 1.5 : 1. ) + on * tone * ( .25 + .75 * h( o * 77. ) ) * .75; if ( y > t - .004 && t > .07 ) k += vec3( 1.4, .06, .04 ) * step( .5, fract( i * .37 ) ); } } }
          else { float s = floor( a * 38. ), sx = fract( a * 38. ) - .5; k += step( .88, h( s ) ) * vec3( 1.3, 1.05, .7 ) * exp( -( sx * sx * 260. + ( y - .006 ) * ( y - .006 ) * 260000. ) ); }`, `
          // a hot afternoon on the coast: bare hills above the town on one side, the open sea on the other
          float s = max( dot( q, d ), 0. ), up = max( y, 0. ), land_ = smoothstep( .12, -.12, q.z ); k = mix( c * vec3( 1.55, 1.42, 1.18 ), c * vec3( .62, .86, 1.12 ), smoothstep( 0., .55, up ) ); k += vec3( 1., .72, .40 ) * ( pow( s, 1400. ) * 160. + pow( s, 40. ) * 2.2 + pow( s, 5. ) * .55 );
          float cl = clouds( q ); k = mix( k, c * vec3( 1.75, 1.5, 1.28 ), smoothstep( .52, .85, cl ) * smoothstep( .06, .16, y ) * smoothstep( .62, .25, y ) * .55 );
          for ( int i = 0; i < 2; i++ ) { float o = float( i ), r = ( .058 - o * .030 + ( .055 - o * .024 ) * ( n( a * ( 3.1 + o * 2.7 ) + o * 4. ) + .28 * n( a * ( 13. + o * 9. ) ) ) - .02 ) * land_; vec3 e = mix( vec3( .74, .60, .46 ), vec3( .50, .36, .23 ), o ) * c * ( .82 + .30 * n( a * 60. + y * 160. ) ); k = mix( k, e, ( 1. - smoothstep( r - .0016, r + .0016, y ) ) * land_ ); }`, `
          // first sun over the plateau: fire behind the trees, and on the other side the shadow of the earth sinking into the haze of the plain
          float s = max( dot( q, d ), 0. ), up = max( y, 0. ); vec2 f = normalize( d.xz ); float t = dot( normalize( q.xz + 1e-5 ), f ) * .5 + .5; k = c * mix( vec3( .95, .98, 1.12 ), vec3( .50, .74, 1.12 ), smoothstep( .05, .8, up ) );
          vec3 low = mix( mix( c * vec3( .72, .78, 1.02 ), c * vec3( 1.25, .92, .98 ), smoothstep( .015, .12, y ) ), vec3( 2.7, 1.42, .66 ), pow( t, 3. ) ); k = mix( k, low, exp( -up * mix( 6.5, 4., t ) ) ); k += vec3( 1., .62, .30 ) * ( pow( s, 1200. ) * 120. + pow( s, 60. ) * 2.6 + pow( s, 7. ) * .7 );
          float cl = clouds( q ); k = mix( k, mix( c * vec3( 1.35, .98, 1.0 ), vec3( 3.0, 1.55, .80 ), t * t ), smoothstep( .50, .80, cl ) * smoothstep( .05, .14, y ) * smoothstep( .55, .2, y ) * .6 );
          if ( t > .3 ) { float r = .012 + .022 * n( a * 7. ) + .008 * n( a * 41. ); k = mix( k, vec3( .16, .12, .10 ), ( 1. - smoothstep( r - .002, r + .002, y ) ) * smoothstep( .3, .55, t ) ); }
          k = mix( k, mist * vec3( .92, .96, 1.08 ), smoothstep( .012, -.03, y ) * smoothstep( .75, .45, t ) );`, `
          // the city by day: towers and blocks of flats standing in the haze, one row behind the other
          float s = max( dot( q, d ), 0. ), up = max( y, 0. ); k = mix( c * vec3( 1.50, 1.38, 1.18 ), c * vec3( .60, .84, 1.12 ), smoothstep( 0., .55, up ) ); k += vec3( 1., .74, .44 ) * ( pow( s, 1400. ) * 160. + pow( s, 40. ) * 2. + pow( s, 5. ) * .5 );
          float cl = clouds( q ); k = mix( k, c * vec3( 1.75, 1.55, 1.36 ), smoothstep( .54, .86, cl ) * smoothstep( .06, .16, y ) * smoothstep( .62, .25, y ) * .5 );
          for ( int r = 0; r < 3; r++ ) { float o = float( r ), w = a * ( 15. + o * 9. ) + o * 3.7, i = floor( w ), x = fract( w ), t = ( .15 - o * .040 ) * pow( h( i + o * 31. ), 2.4 ) + .030 - o * .004 + .012 * h( i * 3.1 );
            vec3 e = mix( c * vec3( 1.02, .98, .96 ), c * vec3( .62, .56, .50 ), o * .5 ) * ( .80 + .34 * h( i + 7. ) ); float win = step( .32, fract( x * ( 5. + floor( 4. * h( i ) ) ) ) ) * step( .35, fract( y * 190. ) );
            k = mix( k, e * mix( 1., .95, win ), ( 1. - smoothstep( t - .001, t + .001, y ) ) * step( .04, x ) * step( x, .96 ) ); }`, `
          // the bay before sunset: gold over the water in the west, the towers of the town behind whoever looks at it
          float s = max( dot( q, d ), 0. ), up = max( y, 0. ), t = dot( normalize( q.xz + 1e-5 ), normalize( d.xz ) ) * .5 + .5, land_ = smoothstep( .05, -.12, q.z ); k = c * mix( mix( vec3( 1.02, .98, 1.06 ), vec3( 2.5, 1.45, .74 ), t * t * t ), vec3( .52, .72, 1.04 ), smoothstep( -.02, .62, up ) ); k += vec3( 1., .62, .28 ) * ( pow( s, 1300. ) * 130. + pow( s, 50. ) * 2.4 + pow( s, 6. ) * .6 );
          float cl = clouds( q ); k = mix( k, c * mix( vec3( 1.25, 1.02, 1.05 ), vec3( 3.1, 1.75, .92 ), t * t ), smoothstep( .50, .82, cl ) * smoothstep( .05, .15, y ) * smoothstep( .66, .22, y ) * .62 );
          for ( int r = 0; r < 2; r++ ) { float o = float( r ), w = a * ( 17. + o * 11. ) + o * 3.7, i = floor( w ), x = fract( w ), e = ( ( .13 - o * .045 ) * pow( h( i + o * 31. ), 2.6 ) + .026 ) * land_; vec3 f = c * mix( vec3( 1.02, .90, .84 ), vec3( .70, .60, .54 ), o ) * ( .8 + .3 * h( i + 7. ) ); k = mix( k, f, ( 1. - smoothstep( e - .001, e + .001, y ) ) * step( .04, x ) * step( x, .96 ) * land_ ); }
          k = mix( k, mix( c * vec3( 1.05, .95, .95 ), vec3( 2.1, 1.25, .70 ), t * t * t ), exp( -abs( y ) * 38. ) * .55 );`, `
          // the forest at night: a thin moon behind broken cloud, stars, and the black edge of the trees
          float s = max( dot( q, d ), 0. ), cl = smoothstep( .42, .80, clouds( q ) ); k = c * mix( 1.5, .75, smoothstep( 0., .7, y ) );
          vec2 u = vec2( a * 90. * max( cos( y * 1.4 ), .1 ), y * 110. ), g = floor( u ), f = fract( u ) - .5; float r = h( g.x + g.y * 91. ); f -= ( vec2( h( r * 77. ), h( r * 131. ) ) - .5 ) * .6; k += step( .955, r ) * exp( -dot( f, f ) * 150. ) * mix( vec3( .85, .90, 1.2 ), vec3( 1.2, .95, .75 ), h( r * 19. ) ) * ( .10 + .75 * pow( h( r * 53. ), 4. ) ) * smoothstep( .10, .40, y ) * ( 1. - cl );
          k = mix( k, c * 2.1 + vec3( .10, .13, .17 ) * pow( s, 14. ), cl * smoothstep( .05, .3, y ) * .8 ); k += vec3( .80, .90, 1. ) * ( smoothstep( .99955, .99972, dot( q, d ) ) * 3.2 * ( 1. - cl * .5 ) + pow( s, 160. ) * .14 + pow( s, 16. ) * .018 );
          float t = .10 + .055 * n( a * 9. ) + .030 * n( a * 37. ) + .012 * n( a * 140. ); k = mix( k, mist * .55, 1. - smoothstep( t - .004, t + .004, y ) );`][this.data.backdrop] + `
          gl_FragColor = vec4( k, 1. ); }`,
    });
    const o = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 10), m);
    o.frustumCulled = false;
    o.renderOrder = 10; // last, so only what the windows show is painted
    return o;
  }

  /** Capture reflections once per room. */
  capture(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(renderer);
    const quick = import.meta.env.DEV && location.search.includes('rapido');
    this.env = this.data.eyes.slice(0, quick ? 1 : 6).map((p) => {
      this.flora?.around(new THREE.Vector3(p[0], p[1], p[2]));
      const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
      const cam = new THREE.CubeCamera(0.05, 480, rt);
      cam.position.set(p[0], p[1], p[2]);
      cam.update(renderer, scene);
      const t = pm.fromCubemap(rt.texture).texture;
      rt.dispose();
      return t;
    });
    pm.dispose();
    this.flora?.around(null);
    while (this.env.length < 6) this.env.push(this.env[0]);
    this.envs.value = this.env;
    for (const m of [this.mat, this.land_]) if (m) { m.envMap = this.env[0]; m.needsUpdate = true; }
  }

  /** Trilinear lookup of the baked ambient cube. */
  probe(p: THREE.Vector3, out: THREE.Vector3[]) {
    let g = this.probes[0];
    // small rooms have a finer grid of their own
    for (let i = 1; i < this.probes.length; i++) { const q = this.probes[i]; if (p.x > q.o[0] - q.s[0] * 0.6 && p.x < q.o[0] + q.s[0] * (q.d[0] - 0.4) && p.z > q.o[2] - q.s[2] * 0.6 && p.z < q.o[2] + q.s[2] * (q.d[2] - 0.4) && (q.base === undefined || (p.y > q.base - 0.5 && p.y < q.base + 3.3))) { g = q; break; } }
    const { o, s, d, ys } = g, data = this.powered ? g.on : g.off, y = p.y - (g.base ?? (this.big ? this.ground(p.x, p.z) : 0));
    let iy_ = 0;
    while (iy_ < ys.length - 2 && y > ys[iy_ + 1]) iy_++;
    const f = [(p.x - o[0]) / s[0], iy_ + (y - ys[iy_]) / (ys[iy_ + 1] - ys[iy_]), (p.z - o[2]) / s[2]].map((v, i) => Math.min(Math.max(v, 0), d[i] - 1.001));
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

  /** Where a ray meets the bare ground. */
  private down(o: THREE.Vector3, d: THREE.Vector3, max: number) {
    if (!this.high) return d.y < 0 && -o.y / d.y > 0 ? -o.y / d.y : Infinity;
    if (d.y > 0.75) return Infinity;
    let t = 0, h = o.y - this.land(o.x, o.z), was = 0;
    if (h <= 0) return Infinity;
    // no slope is steeper than about 45 degrees, so a share of the height is always a safe step
    while (t < max) {
      was = t;
      t += Math.max(0.22, h * 0.6);
      const k = o.y + d.y * t - this.land(o.x + d.x * t, o.z + d.z * t);
      if (k <= 0) { const u = was + ((t - was) * h) / (h - k); return u; }
      h = k;
    }
    return Infinity;
  }
  raycast(o: THREE.Vector3, d: THREE.Vector3, max: number): RayHit | null {
    let best = max, ax = -1, sg = 0, hit: Collider | null = null, rx_ = 0, rz_ = 0;
    const g = this.down(o, d, max);
    if (g < best) { best = g; ax = 3; }
    const iy = 1 / (d.y || 1e-9), stamp = ++this.stamp, { bw, bh, bx, bz } = this;
    const test = (c: Collider) => {
      if (c.off || c.mat === 'edge') return; // keeps feet out of the water, nothing else
      const px = o.x - c.x, pz = o.z - c.z;
      if (c.round) {
        const a = d.x * d.x + d.z * d.z, b = px * d.x + pz * d.z, k = px * px + pz * pz - c.hx * c.hx, q = b * b - a * k;
        if (q < 0 || k < 0 || a < 1e-9) return;
        const t = (-b - Math.sqrt(q)) / a, y = o.y + d.y * t;
        if (t <= 0 || t >= best) return;
        if (Math.abs(y - c.y) <= c.hy) { best = t; hit = c; ax = 4; rx_ = (px + d.x * t) / c.hx; rz_ = (pz + d.z * t) / c.hx; return; }
        const u = (c.y + c.hy - o.y) * iy, x = px + d.x * u, z = pz + d.z * u;
        if (d.y < 0 && u > 0 && u < best && x * x + z * z < c.hx * c.hx) { best = u; hit = c; ax = 1; sg = 1; }
        return;
      }
      const ix = 1 / (c.c * d.x - c.s * d.z || 1e-9), iz = 1 / (c.s * d.x + c.c * d.z || 1e-9);
      const x = -(c.c * px - c.s * pz) * ix, y = (c.y - o.y) * iy, z = -(c.s * px + c.c * pz) * iz;
      const rx = c.hx * Math.abs(ix), ry = c.hy * Math.abs(iy), rz = c.hz * Math.abs(iz);
      const t0 = Math.max(x - rx, y - ry, z - rz);
      if (t0 <= 0 || t0 >= best || t0 > Math.min(x + rx, y + ry, z + rz)) return;
      best = t0;
      hit = c;
      ax = t0 === x - rx ? 0 : t0 === y - ry ? 1 : 2;
      sg = -Math.sign(ax === 0 ? ix : ax === 1 ? iy : iz);
    };
    // square by square along the ray, until nothing nearer can follow
    let i = Math.floor((o.x - bx) / BUCKET), j = Math.floor((o.z - bz) / BUCKET), t = 0;
    const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, dx = Math.abs(BUCKET / (d.x || 1e-12)), dz = Math.abs(BUCKET / (d.z || 1e-12));
    let tx = ((i + (si > 0 ? 1 : 0)) * BUCKET + bx - o.x) / (d.x || 1e-12 * si), tz = ((j + (sj > 0 ? 1 : 0)) * BUCKET + bz - o.z) / (d.z || 1e-12 * sj);
    while (t <= best) {
      if (i >= 0 && j >= 0 && i < bw && j < bh) { const l = this.buckets[j * bw + i]; if (l) for (const c of l) if (c.q !== stamp) { c.q = stamp; test(c); } }
      else if ((i < 0 && si < 0) || (j < 0 && sj < 0) || (i >= bw && si > 0) || (j >= bh && sj > 0)) break;
      if (tx < tz) { t = tx; tx += dx; i += si; } else { t = tz; tz += dz; j += sj; }
    }
    if (ax < 0) return null;
    const c = hit as Collider | null;
    if (!c) {
      const x = o.x + d.x * best, z = o.z + d.z * best, e = 0.25;
      return { t: best, n: this.high ? new THREE.Vector3(this.land(x - e, z) - this.land(x + e, z), 2 * e, this.land(x, z - e) - this.land(x, z + e)).normalize() : new THREE.Vector3(0, 1, 0), mat: this.high ? 'earth' : 'floor' };
    }
    if (ax === 4) return { t: best, n: new THREE.Vector3(rx_, 0, rz_), mat: c.mat };
    const nx = ax === 0 ? sg : 0, nz = ax === 2 ? sg : 0;
    return { t: best, n: new THREE.Vector3(c.c * nx + c.s * nz, ax === 1 ? sg : 0, -c.s * nx + c.c * nz), mat: c.mat };
  }

  clear(a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a);
    const l = d.length();
    return !this.raycast(a, d.divideScalar(l), l - 0.05);
  }

  /** Push a vertical cylinder out of everything between y0 and y1. */
  resolve(p: THREE.Vector3, r: number, y0: number, y1: number, limp = false, plan = false) {
    // on its way up the car passes through every floor: only its own walls count
    if (this.cabin?.moving && !plan && this.lifted(p.x, p.z) !== null) {
      const t = this.data.torre!, q = this.cabin, c = Math.cos(t.r), s = Math.sin(t.r), x = p.x - t.x, z = p.z - t.z, h = q.half - r, u = Math.max(q.u - h, Math.min(q.u + h, c * x - s * z)), v = Math.max(q.back + r, Math.min(q.front - r, s * x + c * z));
      p.x = t.x + u * c + v * s; p.z = t.z - u * s + v * c; return;
    }
    for (let it = 0; it < 2; it++) {
      const stamp = ++this.stamp, i0 = Math.max(0, Math.floor((p.x - r - this.bx) / BUCKET)), i1 = Math.min(this.bw - 1, Math.floor((p.x + r - this.bx) / BUCKET)), j0 = Math.max(0, Math.floor((p.z - r - this.bz) / BUCKET)), j1 = Math.min(this.bh - 1, Math.floor((p.z + r - this.bz) / BUCKET));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const c of this.buckets[j * this.bw + i] ?? NONE) {
        if (c.q === stamp) continue;
        c.q = stamp;
        if (c.off || c.y + c.hy < y0 || c.y - c.hy > y1 || (limp && c.mat === 'edge' && !c.wire) || (plan && c.door)) continue;
        const px = p.x - c.x, pz = p.z - c.z;
        if (c.round) {
          const d = Math.hypot(px, pz), k = r + c.hx;
          if (d < k) { if (d > 1e-5) { p.x = c.x + (px / d) * k; p.z = c.z + (pz / d) * k; } else p.x += k; }
          continue;
        }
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
          dx = ex < ez ? (lx < 0 ? -1 : 1) * (ex + r) : 0;
          dz = ex < ez ? 0 : (lz < 0 ? -1 : 1) * (ez + r);
        }
        p.x += c.c * dx + c.s * dz;
        p.z += -c.s * dx + c.c * dz;
      }
    }
  }
  /** Is there the edge of a drop or of deep water within this radius, for somebody who left the ground at height y? */
  verge(x: number, z: number, r: number, y: number) {
    const i = Math.floor((x - this.bx) / BUCKET), j = Math.floor((z - this.bz) / BUCKET);
    for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) for (const c of this.buckets[v * this.bw + u] ?? NONE) {
      if (c.mat !== 'edge' || c.off || c.y + c.hy < y - 0.6 || c.y - c.hy > y + 1.8) continue;
      const px = x - c.x, pz = z - c.z, lx = Math.abs(c.c * px - c.s * pz) - c.hx, lz = Math.abs(c.s * px + c.c * pz) - (c.round ? c.hx : c.hz);
      if (lx < r && lz < r) return true;
    }
    return false;
  }
  /** Moves someone from `a` to p unless that is a climb no one makes in one step. Returns the height of the ground there. */
  tread(p: THREE.Vector3, ax: number, az: number, y: number, dry = false) {
    { const c = this.lifted(p.x, p.z); if (c !== null && Math.abs(c - y) < 1) return c; }
    if (this.cellars.length && this.under(ax, az, y)) {
      const c = this.under(p.x, p.z, y) ?? this.under(p.x, az, y) ?? this.under(ax, p.z, y) ?? this.under(ax, az, y)!;
      if (!this.under(p.x, p.z, y)) { if (this.under(p.x, az, y)) p.z = az; else { p.x = ax; if (!this.under(ax, p.z, y)) p.z = az; } }
      // a stair that comes down into it is walked like any other
      return Math.max(c[4], this.stair(p.x, p.z, y + 0.42));
    }
    if (this.data.torre && this.inTower(p.x, p.z)) { const s = this.stair(p.x, p.z, y + 0.42); if (s > -Infinity) return s; }
    // whoever cannot swim stops where the water would close over him, and does not walk off a pier
    if (dry && this.data.water !== undefined) {
      const w = this.data.water - 1.05, deep = (x: number, z: number) => this.ground(x, z) < w;
      if (deep(p.x, p.z) && !deep(ax, az)) { if (!deep(p.x, az)) p.z = az; else if (!deep(ax, p.z)) p.x = ax; else { p.x = ax; p.z = az; } }
    }
    let g = this.ground(p.x, p.z);
    // on a mountain nobody walks straight up a cliff, or over the edge of one: feet follow the slope instead
    if (this.data.road && Math.abs(g - this.land(p.x, p.z)) < 0.02) {
      const e = 0.45, sx = (this.land(p.x + e, p.z) - this.land(p.x - e, p.z)) / (2 * e), sz = (this.land(p.x, p.z + e) - this.land(p.x, p.z - e)) / (2 * e), k = Math.hypot(sx, sz);
      if (k > 1.02) {
        const ux = sx / k, uz = sz / k, up = (p.x - ax) * ux + (p.z - az) * uz;
        if (up > 0 || k > 1.42) { const m = up > 0 ? up : k > 1.42 && up < 0 ? up * Math.min(1, (k - 1.42) * 5) : 0; p.x -= ux * m; p.z -= uz * m; g = this.ground(p.x, p.z); }
      }
    }
    if (g > y + 0.42) {
      // slide along the edge if one of the two directions is free
      const u = this.ground(p.x, az), w = this.ground(ax, p.z);
      if (u <= y + 0.42) { p.z = az; g = u; } else if (w <= y + 0.42) { p.x = ax; g = w; } else { p.x = ax; p.z = az; g = this.ground(ax, az); }
    }
    return g;
  }

  /** Is there something solid within this radius? */
  blocked(x: number, z: number, r: number) {
    if (this.outside(x, z)) return true;
    const p = new THREE.Vector3(x, 0, z), y = this.ground(x, z);
    if (this.data.water !== undefined && y < this.data.water - 0.7) return true;
    this.resolve(p, r, y + 0.34, y + 1.7, false, true);
    return Math.hypot(p.x - x, p.z - z) > 1e-4;
  }

  /** Is there something one can see that is in the way? */
  solid(x: number, z: number, r: number) { const y = this.ground(x, z), p = new THREE.Vector3(x, 0, z); this.resolve(p, r, y + 0.34, y + 1.7, true, true); return Math.hypot(p.x - x, p.z - z) > 1e-4; }
  /** Works out again where one can walk, after something heavy came down near p. */
  refit(p: THREE.Vector3, r: number) {
    if (this.data.torre) this.plans.clear();
    this.known.clear();
    this.moved = true;
    const c = this.cell, i0 = Math.max(0, Math.floor((p.x - r - this.gx) / c)), i1 = Math.min(this.gw - 1, Math.floor((p.x + r - this.gx) / c)), j0 = Math.max(0, Math.floor((p.z - r - this.gz) / c)), j1 = Math.min(this.gh - 1, Math.floor((p.z + r - this.gz) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.grid[j * this.gw + i] = this.blocked(this.gx + (i + 0.5) * c, this.gz + (j + 0.5) * c, 0.3) ? 1 : 0;
  }
  /** Takes back whatever was added after `n`, for a new round. */
  strip(n: number) {
    if (this.cols.length <= n) return;
    const gone = new Set(this.cols.splice(n));
    for (const k in this.buckets) { const b = this.buckets[k]; if (b?.some((c) => gone.has(c))) this.buckets[k] = b.filter((c) => !gone.has(c)); }
    for (const c of gone) this.refit(new THREE.Vector3(c.x, 0, c.z), Math.max(c.hx, c.hz) + 1);
  }
  get size() { return this.cols.length; }
  free(x: number, z: number) {
    const i = Math.floor((x - this.gx) / this.cell), j = Math.floor((z - this.gz) / this.cell);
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
      const y = this.ground(x, z);
      if (Math.abs(y - from.y) > 2 || this.clear(threat, p.set(x, y + 0.95, z))) continue;
      const low = this.clear(threat, p.set(x, y + 1.55, z));
      let peek: THREE.Vector3 | null = low ? new THREE.Vector3(x, 0, z) : null;
      if (!peek) for (const s of [0.65, -0.65, 1.0, -1.0]) {
        const X = x - (dz / d) * s, Z = z + (dx / d) * s;
        if (this.free(X, Z) && this.clear(threat, q.set(X, this.ground(X, Z) + 1.5, Z))) { peek = new THREE.Vector3(X, 0, Z); break; }
      }
      if (!peek) continue;
      good++;
      const k = r + Math.abs(d - 8) * 0.35 + Math.random() * 1.5;
      if (k < score) { score = k; best = { at: new THREE.Vector3(x, 0, z), peek, low }; }
    }
    return best;
  }

  /** A* on a fine grid, then pulled straight where there is room. */
  path(a: THREE.Vector3, b: THREE.Vector3, toll?: (x: number, z: number) => number): THREE.Vector3[] {
    // rounds repeat, so the same way is asked for again and again
    const key_ = toll ? '' : [a.x, a.z, b.x, b.z].map((v) => Math.floor(v / this.cell)).join(), known = key_ ? this.known.get(key_) : undefined;
    if (known) return known.map((v) => v.clone());
    const way = this.seek(a, b, toll);
    if (key_ && way.length) { if (this.known.size > 400) this.known.clear(); this.known.set(key_, way.map((v) => v.clone())); }
    return way;
  }
  private known = new Map<string, THREE.Vector3[]>();
  /** Finds out which places can be reached from which. */
  private survey() {
    const { gw: GW, gh: GH, rise: Y, grid } = this, climb = this.cell * 1.05 + 0.06, land = new Uint16Array(GW * GH), list = new Int32Array(GW * GH);
    let id = 0;
    for (let at = 0; at < land.length; at++) {
      if (grid[at] || land[at]) continue;
      id = Math.min(65535, id + 1);
      let n = 0, m = 0;
      list[m++] = at;
      land[at] = id;
      while (n < m) {
        const k = list[n++], x = k % GW, y = (k / GW) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if ((!di && !dj) || x + di < 0 || y + dj < 0 || x + di >= GW || y + dj >= GH) continue;
          const q = k + dj * GW + di;
          if (land[q] || grid[q] || grid[k + di] || grid[k + dj * GW] || (Y && Math.abs(Y[q] - Y[k]) > climb)) continue;
          land[q] = id;
          list[m++] = q;
        }
      }
    }
    return land;
  }
  private seek(a: THREE.Vector3, b: THREE.Vector3, toll?: (x: number, z: number) => number): THREE.Vector3[] {
    const { gx: GX, gz: GZ, gw: GW, gh: GH, cell: CELL, rise: Y, brink: B } = this, climb = CELL * 1.05 + 0.06;
    const cell = (v: THREE.Vector3, land = 0) => {
      const i = Math.floor((v.x - GX) / CELL), j = Math.floor((v.z - GZ) / CELL);
      for (let r = 0; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const x = i + di, y = j + dj;
        if (x >= 0 && y >= 0 && x < GW && y < GH && !this.grid[y * GW + x] && (!land || this.lands![y * GW + x] === land)) return y * GW + x;
      }
      return -1;
    };
    // whoever cannot be reached is not looked for all over the map: that took longer than everything else together
    this.lands ??= this.survey();
    const s = cell(a);
    if (s < 0) return [];
    const g = cell(b, this.lands[s]), again = () => { this.moved = false; this.lands = this.survey(); return this.seek(a, b, toll); };
    if (g < 0) return this.moved ? again() : [];
    // marks of earlier searches are recognised by their number, so nothing has to be wiped first
    const now = ++this.search, met = (this.met ??= new Uint32Array(GW * GH)), cost = (this.cost ??= new Float64Array(GW * GH)), from = (this.from ??= new Int32Array(GW * GH));
    // a detour does not have to be the best one, so its search leans towards the goal and ends sooner
    const gi = g % GW, gj = (g / GW) | 0, eager = toll ? 1.7 : this.big ? 1.25 : 1.04;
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
    const done = (this.done ??= new Uint32Array(GW * GH));
    push(h(s), s);
    cost[s] = 0;
    from[s] = -1;
    met[s] = now;
    let found = false;
    while (key.length) {
      const n = pop();
      if (n === g) { found = true; break; }
      if (done[n] === now) continue;
      done[n] = now;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const k = n + dj * GW + di;
        if (k < 0 || k >= GW * GH || k === n || done[k] === now || this.grid[k] || this.grid[n + di] || this.grid[n + dj * GW]) continue;
        if (Y && Math.abs(Y[k] - Y[n]) > climb) continue;
        const c = cost[n] + (di && dj ? 1.414 : 1) + (B?.[k] ? 3 : 0) + (toll ? toll(GX + ((k % GW) + 0.5) * CELL, GZ + (((k / GW) | 0) + 0.5) * CELL) : 0);
        if (met[k] !== now || c < cost[k]) { met[k] = now; cost[k] = c; from[k] = n; push(c + h(k), k); }
      }
    }
    if (!found && this.moved) return again();
    if (!found || g === s) return [];
    const pts: number[] = [];
    for (let n = g; n >= 0; n = from[n]) pts.push(n);
    pts.reverse();
    const free = (p: number, q: number) => {
      const x0 = p % GW, y0 = (p / GW) | 0, x1 = q % GW, y1 = (q / GW) | 0;
      const k = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
      let was = p;
      for (let i = 0; i <= k; i++) {
        const c = Math.round(y0 + ((y1 - y0) * i) / k) * GW + Math.round(x0 + ((x1 - x0) * i) / k);
        if (this.grid[c] || (Y && Math.abs(Y[c] - Y[was]) > climb)) return false;
        // along an edge only for the last steps, when the place itself is on one
        if (B?.[c] && !(B[p] && i < 12) && !(B[q] && k - i < 12)) return false;
        was = c;
      }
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

