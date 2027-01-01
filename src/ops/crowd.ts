import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Level } from './level';
import { Body, Rig, rest, type Act, type Stance } from './rig';
import { sight } from './sight';
import { crowdMaterial } from './surface';

/**
 * Passers-by. They talk, dance, wait and walk, and nothing in a mission depends on them: they only fill the place. Everybody who matters has a
 * mind and bones of his own; these share both. Each movement is worked out once and kept as a picture of numbers, one line for every moment,
 * and the graphics card bends the bodies by it, so that a hundred of them are a handful of draws.
 */
export interface CrowdDef {
  /** Those who walk about, and the corners they walk between. */
  walk?: { n: number; at: [number, number][] }[];
  /** Knots of people within a box, busy with one thing. */
  spots?: { n: number; box: [number, number, number, number]; act: 'talk' | 'dance' | 'wait' | 'phone'; /** All of them look there. */ face?: [number, number] }[];
  /** Everybody is dressed in white tonight. */
  white?: boolean;
  /** Of these people of the mission; otherwise of all its townsfolk. */
  models?: string[];
  /** People who are in the crowd and nowhere else. */
  mix?: string[];
}
/** White and mixed people. */
export const FAIR = ['teresa', 'bruno', 'sandra', 'henrique', 'ines', 'mauro', 'lourenco'];
/** Seven kinds of passers-by at most, up to three of them white or mixed, as the country is. */
export const mingle = (own: string[], mix: string[] = []) => { const all = [...new Set([...own, ...mix])], some = all.filter((n) => FAIR.includes(n)).slice(0, 3), rest = all.filter((n) => !FAIR.includes(n)); return [...rest.slice(0, 7 - some.length), ...some]; };
const FRAMES = 24, CLIPS = ['walk', 'talk', 'dance', 'wait', 'phone', 'run', 'cower', 'stand'] as const, WIDTH = 32;
type Clip = (typeof CLIPS)[number];
const LONG: Record<Clip, number> = { walk: 1, talk: 4, dance: 2.41, wait: 5, phone: 5, run: 1, cower: 3, stand: 5 };
/** Where the one who takes the money hangs out of his taxi. */
const LEAN = new THREE.Matrix4().makeTranslation(-0.80, 1.20, 0.60).multiply(new THREE.Matrix4().makeRotationZ(0.42)).multiply(new THREE.Matrix4().makeRotationY(-0.85)).multiply(new THREE.Matrix4().makeTranslation(0, -1.0, 0));
const WALK = 1.15, RUN = 3.4;
const CLOTH = [0xb8452e, 0x2f6f8f, 0xd9a13a, 0x3f7a4a, 0x7a3f6b, 0xd8d0bd, 0x34435e, 0xc9713a, 0x8a9a5b, 0xe4dccb, 0x5a2f2a, 0x4a8a86];

/** All movements of one body, as matrices of its bones: one line of the picture for every moment. */
function film(src: GLTF): { pic: THREE.DataTexture; grip: Float32Array } {
  const man = clone(src.scene), rig = new Rig(man), body = new Body(rig), skin = man.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh, n = skin.skeleton.bones.length, data = new Float32Array(n * 12 * FRAMES * CLIPS.length);
  const m = new THREE.Matrix4(), beat = Body.beat, grip = new Float32Array(FRAMES * CLIPS.length * 12), named = (...l: string[]) => skin.skeleton.bones.find((b) => l.some((n) => b.name.replace(/[._]/g, '').toLowerCase() === n))!, held = [named('handr', 'rhand'), named('handl', 'lhand'), named('chest'), named('head')], at = new THREE.Vector3();
  const own = body as unknown as { own: number; t: number };
  own.own = 0.5;
  CLIPS.forEach((c, k) => {
    const v = c === 'walk' ? WALK : c === 'run' ? RUN : 0, h = rest(), s: Stance = { vx: 0, vz: v, aim: 0, yaw: 0, pitch: 0, crouch: c === 'cower' ? 0.9 : 0, flinch: 0, reload: 0, kick: 0, held: 0, hands: h, look: 0, nod: 0 };
    const act: Act | null = c === 'talk' ? 'talk' : c === 'dance' ? 'dance' : c === 'wait' ? 'cross' : c === 'phone' ? 'phone' : c === 'cower' ? 'up' : null;
    if (act) h[act] = 1;
    for (let i = 0; i < 60; i++) body.tick(s, 0.05);
    for (let f = 0; f < FRAMES; f++) {
      const u = f / FRAMES;
      body.phase = u;
      own.t = 3 + u * LONG[c];
      Body.beat = u * LONG.dance;
      s.look = v ? 0 : 0.3 * Math.sin(u * Math.PI * 2);
      body.pose(s);
      man.updateMatrixWorld(true); rig.root.updateMatrixWorld(true);
      held.forEach((b, j) => at.setFromMatrixPosition(b.matrixWorld).toArray(grip, ((k * FRAMES + f) * 4 + j) * 3));
      skin.skeleton.bones.forEach((b, j) => {
        m.multiplyMatrices(b.matrixWorld, skin.skeleton.boneInverses[j]);
        const e = m.elements, o = ((k * FRAMES + f) * n + j) * 12;
        for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) data[o + r * 4 + q] = e[r + q * 4];
      });
    }
  });
  Body.beat = beat;
  skin.skeleton.dispose();
  const t = new THREE.DataTexture(data, n * 3, FRAMES * CLIPS.length, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return { pic: t, grip };
}
/** What people carry about: a case for work, a rucksack, shopping in both hands, a basin on the head. */
export type Load = 'mala' | 'mochila' | 'saco' | 'bacia';
export interface One { bag?: Load; /** Which way he stood at first. */ face?: number; kind: number; x: number; z: number; y: number; yaw: number; clip: Clip; t: number; size: number; tint: THREE.Color; amb: Float32Array; way: THREE.Vector3[]; i: number; at: number; stops: [number, number][]; rest: number; push: [number, number]; home: [number, number]; age: number;
  /** Somebody else says where these go: they follow their way, and then stand, turned like this. */
  hired?: boolean; turn?: number; idle?: Clip;
  /** Not to be seen now: sits in a taxi. */
  gone?: boolean;
  /** Leans out of the window of this taxi. */
  seat?: THREE.Object3D }

/** Small things of a few boxes, lighter above than below. */
function shape(l: [THREE.BufferGeometry, number][]) {
  const P: number[] = [], C: number[] = [], I: number[] = [], c = new THREE.Color();
  for (const [g, col] of l) { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.62 + 0.38 * n.getY(i) + 0.10 * n.getX(i); c.set(col).multiplyScalar(k); C.push(c.r, c.g, c.b); } for (let i = 0; i < g.index!.count; i++) I.push(g.index!.getX(i) + o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), tube = (a: number, b: number, h: number, y: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), ball = (r: number, x: number, y: number, z: number) => new THREE.IcosahedronGeometry(r, 1).toNonIndexed().translate(x, y, z);
const whole = (g: THREE.BufferGeometry) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const LOADS: Record<Load, () => THREE.BufferGeometry> = {
  mala: () => shape([[box(0.085, 0.27, 0.38, 0, -0.17, 0), 0x4a2d1a], [box(0.092, 0.035, 0.385, 0, -0.10, 0), 0x2d1a0e], [box(0.02, 0.045, 0.13, 0, -0.012, 0), 0x2d1a0e], [box(0.096, 0.035, 0.03, 0, -0.10, 0.09), 0xb89a50], [box(0.096, 0.035, 0.03, 0, -0.10, -0.09), 0xb89a50]]),
  mochila: () => shape([[box(0.29, 0.40, 0.15, 0, 0, 0), 0x2c4c6e], [box(0.23, 0.19, 0.06, 0, -0.07, -0.10), 0x24405e], [box(0.24, 0.05, 0.13, 0, 0.215, 0), 0x24405e], [box(0.035, 0.36, 0.02, 0.10, 0.02, 0.085), 0x16293d], [box(0.035, 0.36, 0.02, -0.10, 0.02, 0.085), 0x16293d], [box(0.08, 0.02, 0.02, 0, 0.255, 0.03), 0x16293d]]),
  saco: () => shape([[whole(new THREE.CylinderGeometry(0.075, 0.12, 0.27, 8).scale(0.72, 1, 1).translate(0, -0.21, 0)), 0xd8dde0], [box(0.01, 0.10, 0.07, 0.012, -0.04, 0), 0xc3cace], [box(0.03, 0.12, 0.05, 0, -0.075, 0.05), 0xb8742c], [whole(ball(0.045, 0.01, -0.07, -0.03)), 0x9c2f22]]),
  bacia: () => shape([[tube(0.25, 0.17, 0.12, 0, 16), 0x2f7f9c], [tube(0.262, 0.262, 0.018, 0.062, 16), 0x3f9ab8], [whole(ball(0.08, 0.08, 0.08, 0.05)), 0xc4502a], [whole(ball(0.075, -0.09, 0.08, 0.03)), 0xd98a25], [whole(ball(0.08, 0.0, 0.085, -0.10)), 0x7f9c34], [whole(ball(0.07, 0.0, 0.13, 0.0)), 0xd98a25], [tube(0.09, 0.10, 0.05, -0.085, 12), 0xd8c9a0]]),
};

export class Crowd {
  readonly group = new THREE.Group();
  /** How many of them are within reach of this place. */
  around(p: THREE.Vector3, r: number) { let n = 0; for (const q of this.folk) if (!q.gone && !q.seat && Math.abs(q.x - p.x) < r && Math.abs(q.z - p.z) < r) n++; return n; }
  private kinds: { mid: THREE.InstancedMesh; low: THREE.InstancedMesh; mat: THREE.Material; pic: THREE.DataTexture; grip: Float32Array }[] = [];
  private folk: One[] = [];
  private shades: THREE.InstancedMesh;
  private level: Level;
  private afraid = 0;
  private box = Array.from({ length: 6 }, () => new THREE.Vector3());
  /** `shy`: places where somebody or something stands already. */
  constructor(d: CrowdDef, src: { gltf: GLTF; lists: THREE.BufferAttribute[] }[], level: Level, shy: { x: number; z: number }[], share: number, more = 0) {
    this.level = level;
    const count = Math.round([...(d.walk ?? []), ...(d.spots ?? [])].reduce((a, q) => a + q.n, 0)) + more;
    for (const { gltf, lists } of src) {
      const m = gltf.scene.getObjectByProperty('isMesh', true) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, { pic, grip } = film(gltf), mat = crowdMaterial(m.material.clone(), pic, !!d.white, (gltf.asset.extras as { bainha?: number } | undefined)?.bainha);
      mat.envMap = level.env[0]; mat.metalness = 0;
      const make = (ix: THREE.BufferAttribute | null) => {
        const g = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(a, m.geometry.attributes[a]);
        g.setIndex(ix ?? m.geometry.index);
        const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(count * WIDTH), WIDTH);
        buf.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('aUp', new THREE.InterleavedBufferAttribute(buf, 3, 16)); g.setAttribute('aMid', new THREE.InterleavedBufferAttribute(buf, 3, 19)); g.setAttribute('aLow', new THREE.InterleavedBufferAttribute(buf, 3, 22)); g.setAttribute('aRow', new THREE.InterleavedBufferAttribute(buf, 3, 25)); g.setAttribute('aCloth', new THREE.InterleavedBufferAttribute(buf, 3, 28));
        const o = new THREE.InstancedMesh(g, mat, 0);
        o.instanceMatrix = Object.assign(new THREE.InterleavedBufferAttribute(buf, 16, 0), { dispose() {} }) as unknown as THREE.InstancedBufferAttribute;
        o.frustumCulled = false; o.receiveShadow = true;
        this.group.add(o);
        return o;
      };
      this.kinds.push({ mid: make(lists[1] ?? lists[0] ?? null), low: make(lists.at(-1) ?? null), mat, pic, grip });
    }
    const disc = new THREE.PlaneGeometry(1.0, 1.0).rotateX(-Math.PI / 2), soft = new Uint8Array(32 * 32 * 4);
    for (let i = 0; i < 1024; i++) soft[i * 4 + 3] = 150 * Math.max(0, 1 - Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 15) ** 1.3;
    const blot = new THREE.DataTexture(soft, 32, 32); blot.magFilter = THREE.LinearFilter; blot.needsUpdate = true;
    this.shades = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ map: blot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), count);
    this.shades.frustumCulled = false; this.shades.count = 0;
    this.group.add(this.shades);
    for (const k of Object.keys(LOADS) as Load[]) { const o = new THREE.InstancedMesh(LOADS[k](), new THREE.MeshBasicMaterial({ vertexColors: true }), count * (k === 'saco' ? 2 : 1)); o.frustumCulled = false; o.count = 0; o.setColorAt(0, new THREE.Color()); this.loads[k] = o; this.group.add(o); }
    const near = (x: number, z: number, r: number) => shy.some((q) => Math.hypot(q.x - x, q.z - z) < r) || this.folk.some((q) => Math.hypot(q.home[0] - x, q.home[1] - z) < Math.min(r, 0.72));
    const add = (x: number, z: number, yaw: number, clip: Clip, stops: [number, number][] = []) => {
      const k = this.folk.length, q: One = { kind: k % src.length, x, z, y: level.ground(x, z), yaw, clip, t: Math.random() * 20, size: 0.93 + Math.random() * 0.12, tint: new THREE.Color(CLOTH[(k * 5 + Math.floor(k / src.length)) % CLOTH.length]), amb: new Float32Array(9), way: [], i: 0, at: Math.floor(Math.random() * Math.max(1, stops.length)), stops, rest: Math.random() * 4, push: [0, 0], home: [x, z], age: Math.random() };
      if (stops.length) q.bag = (['mala', undefined, 'mochila', 'bacia', undefined, 'saco', undefined] as const)[k % 7];
      q.face = yaw;
      this.light(q); this.folk.push(q);
    };
    for (const s of d.spots ?? []) {
      const [x0, x1, z0, z1] = s.box; let left = Math.round(s.n * share), tries = 0;
      while (left > 0 && tries++ < 400) {
        const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0);
        if (s.act === 'dance' || s.face || s.act !== 'talk') { if (near(x, z, 0.8) || !level.free(x, z)) continue; add(x, z, s.face ? Math.atan2(s.face[0] - x, s.face[1] - z) + (Math.random() - 0.5) * 0.7 : Math.random() * 6.3, s.act); left--; continue; }
        // two, three or four of them, facing one another
        const n = Math.min(left, 2 + Math.floor(Math.random() * 3)), r = 0.38 + n * 0.11, a0 = Math.random() * 6.3, P = Array.from({ length: Math.max(1, n) }, (_, i) => { const a = a0 + (i / n) * 6.283; return [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI] as const; });
        if (P.some(([a, b]) => near(a, b, 1.1) || !level.free(a, b))) continue;
        P.forEach(([a, b, w], i) => add(a, b, w + (Math.random() - 0.5) * 0.3, i % 3 === 1 ? 'wait' : 'talk')); left -= n;
      }
    }
    for (const w of d.walk ?? []) for (let i = 0; i < Math.round(w.n * share); i++) { const k = Math.floor(Math.random() * w.at.length), a = w.at[k], b = w.at[(k + 1) % w.at.length], u = Math.random(), x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, ok = level.free(x, z); add(ok ? x : a[0], ok ? z : a[1], 0, 'walk', w.at); }
  }
  /** One more, who goes where somebody else says. */
  hire(x: number, z: number, yaw: number) {
    const k = this.folk.length, q: One = { kind: k % this.kinds.length, x, z, y: this.level.ground(x, z), yaw, clip: 'wait', t: Math.random() * 20, size: 0.93 + Math.random() * 0.12, tint: new THREE.Color(CLOTH[(k * 7 + 3) % CLOTH.length]), amb: new Float32Array(9), way: [], i: 0, at: 0, stops: [], rest: 0, push: [0, 0], home: [x, z], age: Math.random(), hired: true };
    this.light(q); this.folk.push(q);
    return q;
  }
  /** Everybody there is. */
  get on() { return this.folk; }
  /** Where one comes out with something in one's hands. */
  shops: [number, number][] = [];
  private loads = {} as Record<Load, THREE.InstancedMesh>;
  get size() { return this.folk.length; }
  private light(q: One) {
    const b = this.box, h = new THREE.Vector3(q.x, q.y + 1.1, q.z); this.level.probe(h, b);
    b[2].toArray(q.amb, 0); h.copy(b[0]).add(b[1]).add(b[4]).add(b[5]).multiplyScalar(0.25).toArray(q.amb, 3); b[3].toArray(q.amb, 6);
  }
  /** A shot, a scream: whoever is on foot runs, the others get down. */
  scare() { this.afraid = 25; }
  private lit = true;
  update(dt: number, me: THREE.Vector3, lit: boolean) {
    if (lit !== this.lit) { this.lit = lit; for (const q of this.folk) this.light(q); }
    this.afraid = Math.max(0, this.afraid - dt);
    const fear = this.afraid > 0;
    for (const q of this.folk) {
      const run = fear && q.stops.length > 0, v = run ? RUN : WALK, dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz);
      if (q.hired) {
        if (q.gone) continue;
        q.clip = q.idle ?? (q.bag ? 'stand' : 'wait');
        if (q.seat) { const o = q.seat; if (!o.visible || d > 120) { q.x = o.position.x; q.z = o.position.z; } else { q.x = o.position.x; q.z = o.position.z; q.y = o.position.y; if ((q.age += dt) > 0.5) { q.age = 0; this.light(q); } } }
        else if (q.i < q.way.length) {
          const w = q.way[q.i], ax = w.x - q.x, az = w.z - q.z, l = Math.hypot(ax, az), ahead = d < 0.95 && -dx * ax - dz * az > 0;
          if (l < 0.12) q.i++;
          else if (!ahead || fear) { const u = fear ? 2.4 : 1.3, s = Math.min(l, u * dt), t = Math.atan2(Math.sin(Math.atan2(ax, az) - q.yaw), Math.cos(Math.atan2(ax, az) - q.yaw)); q.clip = 'walk'; q.x += (ax / l) * s; q.z += (az / l) * s; q.yaw += Math.max(-7 * dt, Math.min(7 * dt, t)); q.y = this.level.ground(q.x, q.z); q.t += s / ((0.55 + WALK * 0.30) * 2); q.turn = undefined; if ((q.age += dt) > 0.6) { q.age = 0; this.light(q); } }
        } else if (q.turn !== undefined) { const t = Math.atan2(Math.sin(q.turn - q.yaw), Math.cos(q.turn - q.yaw)); q.yaw += Math.max(-3 * dt, Math.min(3 * dt, t)); }
      } else if (q.stops.length && d < 90) {
        q.clip = q.rest > 0 && !run ? (q.bag ? 'stand' : 'wait') : run ? 'run' : 'walk';
        // whoever has been in a shop comes out with his shopping, and takes it somewhere
        if (q.rest > 0 && !run) { q.rest -= dt; if (q.rest <= 0 && (!q.bag || q.bag === 'saco') && d > 7) { if (this.shops.some((s) => Math.hypot(s[0] - q.x, s[1] - q.z) < 9)) q.bag = 'saco'; else if (q.bag === 'saco' && Math.random() < 0.5) q.bag = undefined; } }
        else if (q.i >= q.way.length) {
          let k = q.at;
          for (let i = 0; i < 6 && k === q.at; i++) k = Math.floor(Math.random() * q.stops.length);
          const to = q.stops[k], x = to[0] + (Math.random() - 0.5) * 2.4, z = to[1] + (Math.random() - 0.5) * 2.4, ok = this.level.free(x, z);
          q.at = k; q.i = 0; q.way = this.level.path(new THREE.Vector3(q.x, 0, q.z), new THREE.Vector3(ok ? x : to[0], 0, ok ? z : to[1]));
          if (!q.way.length) q.rest = 3; else if (!run && Math.random() < 0.35) q.rest = 2 + Math.random() * 7;
        } else {
          const w = q.way[q.i], ax = w.x - q.x, az = w.z - q.z, l = Math.hypot(ax, az), a = Math.atan2(ax, az), ahead = d < 1.1 && -dx * Math.sin(q.yaw) - dz * Math.cos(q.yaw) > 0;
          if (l < 0.25) q.i++;
          else if (ahead && !run) q.clip = q.bag ? 'stand' : 'wait';
          else { const s = Math.min(l, v * dt); q.x += (ax / l) * s; q.z += (az / l) * s; let t = Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)); t = Math.max(-5 * dt, Math.min(5 * dt, t)); q.yaw += t; { // two who meet step aside, each to his right
              for (const o of this.folk) if (o !== q && !o.gone && !o.seat) { const ex = o.x - q.x, ez = o.z - q.z; if (Math.abs(ex) < 0.8 && Math.abs(ez) < 0.8 && ex * ax + ez * az > 0) { const n = Math.hypot(ex, ez) || 1, k = (0.8 - n) * 1.6 * dt; if (k > 0) { const nx = q.x - (az / l) * k, nz = q.z + (ax / l) * k; if (this.level.free(nx, nz)) { q.x = nx; q.z = nz; } } } } }
            q.y = this.level.ground(q.x, q.z); q.t += (s / ((0.55 + v * 0.30) * 2)); }
          if ((q.age += dt) > 0.6) { q.age = 0; this.light(q); }
        }
      } else if (!q.stops.length) {
        // they make room for whoever comes through
        const ox = q.home[0] - me.x, oz = q.home[1] - me.z, o = Math.hypot(ox, oz) || 1, k = o < 0.75 ? 0.75 - o : 0, f = Math.min(1, dt * 7);
        q.push[0] += ((ox / o) * k - q.push[0]) * f; q.push[1] += ((oz / o) * k - q.push[1]) * f; q.x = q.home[0] + q.push[0]; q.z = q.home[1] + q.push[1];
        // and look at him when he stands before them
        if (q.clip !== 'dance' && q.face !== undefined && o < 6) { const t = o < 1.7 ? Math.atan2(me.x - q.x, me.z - q.z) : q.face, u = Math.atan2(Math.sin(t - q.yaw), Math.cos(t - q.yaw)); q.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, u)); }
      }
      if (q.clip !== 'walk' && q.clip !== 'run') q.t += dt / LONG[q.clip];
    }
  }
  private m = new THREE.Matrix4();
  private full: Partial<Record<Load, number>> = {};
  private at = new THREE.Vector3();
  private lit_ = new THREE.Color();
  private b = new THREE.Matrix4();
  /** Puts what he carries where his hands, his back or his head are at this moment. */
  private hold(what: Load, grip: Float32Array, i: number, m: THREE.Matrix4, q: One) {
    const o = this.loads[what], { at, b } = this, A = q.amb, c = this.lit_.setRGB((A[0] + A[3] * 2) * 0.30, (A[1] + A[4] * 2) * 0.30, (A[2] + A[5] * 2) * 0.30), put = (j: number, x: number, y: number, z: number) => { const n = this.full[what] ?? 0; this.full[what] = n + 1; at.fromArray(grip, i + j * 3); b.makeTranslation(at.x + x, at.y + y, at.z + z).premultiply(m); o.setMatrixAt(n, b); o.setColorAt(n, c); };
    if (what === 'mala') put(0, 0, -0.09, 0); else if (what === 'saco') { put(0, 0, -0.09, 0); put(1, 0, -0.09, 0); } else if (what === 'mochila') put(2, 0, 0.02, -0.19); else put(3, 0, 0.21, 0.01);
  }
  /** Who stands in the way of a story, until the next of its pictures. */
  private out = new Set<One>();
  /** Leaves out whoever `there` says is in the way; once out, he stays out. Without it everybody is back. */
  apart(there: ((x: number, z: number) => boolean) | null, anew = false) {
    if (anew || !there) this.out.clear();
    if (there) for (const q of this.folk) if (!this.out.has(q) && there(q.x, q.z)) this.out.add(q);
  }
  /** Those whom the picture needs. */
  show() {
    const n = this.kinds.map(() => [0, 0]), { m } = this, fear = this.afraid > 0; let c = 0;
    for (const q of this.folk) {
      if (q.gone || (q.seat && !q.seat.visible) || this.out.has(q)) continue;
      if (!sight.need(q.x, q.y + 0.9, q.z, 1.1, 1.1 * 170)) continue;
      const gap = sight.away(q.x, q.y + 1.2, q.z);
      if (gap < 0.55) continue;
      const far = gap / sight.near > 9 ? 1 : 0, k = this.kinds[q.kind], o = far ? k.low : k.mid, i = n[q.kind][far]++, a = (o.instanceMatrix as unknown as THREE.InterleavedBufferAttribute).data.array as Float32Array, e = i * WIDTH;
      const s = Math.sin(q.yaw) * q.size, w = Math.cos(q.yaw) * q.size;
      m.set(w, 0, s, q.x, 0, q.size, 0, q.y, -s, 0, w, q.z, 0, 0, 0, 1);
      // from the hips up, leaning over the sill
      if (q.seat) { q.seat.updateMatrix(); m.copy(q.seat.matrix).multiply(LEAN); }
      m.toArray(a, e);
      a.set(q.amb, e + 16);
      const lean = q.seat ? undefined : q.bag;
      const clip = CLIPS.indexOf(fear && !q.stops.length && !q.hired ? 'cower' : q.clip) * FRAMES, f = q.clip === 'dance' && !fear ? ((Body.beat / LONG.dance ) % 1) * FRAMES : (q.t % 1) * FRAMES, f0 = Math.floor(f);
      a[e + 25] = clip + f0; a[e + 26] = clip + ((f0 + 1) % FRAMES); a[e + 27] = f - f0 + (q.seat ? 2 : 0);
      if (lean && gap / sight.near < 34 && !(fear && q.clip === 'run' && lean === 'bacia')) this.hold(lean, k.grip, (clip + f0) * 12, m, q);
      a[e + 28] = q.tint.r; a[e + 29] = q.tint.g; a[e + 30] = q.tint.b;
      if (!far && !q.seat) { m.makeTranslation(q.x, q.y + 0.02, q.z); this.shades.setMatrixAt(c++, m); }
    }
    this.kinds.forEach((k, i) => [k.mid, k.low].forEach((o, f) => { o.count = n[i][f]; o.visible = o.count > 0; const b = (o.instanceMatrix as unknown as THREE.InterleavedBufferAttribute).data; b.clearUpdateRanges(); b.addUpdateRange(0, o.count * WIDTH); b.needsUpdate = true; }));
    for (const k in this.loads) { const o = this.loads[k as Load]; o.count = this.full[k as Load] ?? 0; o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; this.full[k as Load] = 0; }
    this.shades.count = c; this.shades.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.group.removeFromParent(); for (const o of Object.values(this.loads)) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); o.dispose(); } for (const k of this.kinds) { k.pic.dispose(); k.mat.dispose(); k.mid.dispose(); k.low.dispose(); } this.shades.geometry.dispose(); { const m = this.shades.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); } this.shades.dispose(); }
}
