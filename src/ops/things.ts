import * as THREE from 'three';
import type { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CAST, MOVING, SHADE, type Collider, type DoorData, type Level, type PropData } from './level';
import { aim, sight, still } from './sight';
import { actorMaterial, propMaterial, varnished } from './surface';

type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const meshOf = (g: GLTF) => g.scene.getObjectByProperty('isMesh', true) as Mesh;
const cube = () => Array.from({ length: 6 }, () => new THREE.Vector3());
const dull = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });
/** Numbers for each thing in a list: where it stands and the light around it. */
const WIDTH = 25;

/** Sizes away at which a thing changes to its lighter versions, and beyond which it is a few pixels nobody misses. */
const NEAR = 2.2, MID_WAY = 10, GONE = 260;
/**
 * Furniture, machines and other things that stand still. All of one kind and version are drawn together, but only those that
 * the picture shows: what is behind the player, or too far away to be made out, is not in the list.
 */
class Herd {
  /** One mesh for each version, best first. */
  readonly meshes: THREE.InstancedMesh[];
  readonly mat: THREE.MeshStandardMaterial;
  name = '';
  /** Not there at all, for the time being. */
  off = false;
  /** What throws their shadows. */
  shade: THREE.InstancedMesh;
  private at: THREE.Matrix4[];
  private p: THREE.Vector3[];
  private r: number[];
  private amb: Float32Array[];
  /** What was drawn of each last time: its version and the views that need it. */
  private lod: Int8Array;
  private was: Uint8Array;
  private now: Uint8Array;
  private data: THREE.InstancedInterleavedBuffer[];
  private first: number;
  constructor(level: Level, src: Mesh, list: PropData[], parent: THREE.Object3D, lighter: THREE.BufferAttribute[], first: number, coat = false) {
    this.first = first;
    const g = src.geometry, n = list.length, m = src.material.clone(), box = cube();
    g.computeBoundingSphere();
    m.metalness = 1;
    m.envMap = level.env[level.reflects(list[0].p[0], list[0].p[2])] ?? null;
    this.at = list.map((d) => new THREE.Matrix4().compose(new THREE.Vector3(...d.p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.r), new THREE.Vector3().setScalar(d.s ?? 1)));
    this.p = this.at.map((q) => g.boundingSphere!.center.clone().applyMatrix4(q));
    this.r = list.map((d) => g.boundingSphere!.radius * (d.s ?? 1));
    // the light from above, from the sides and from below
    this.amb = list.map((d) => {
      level.probe(new THREE.Vector3(d.p[0], d.p[1] + Math.min(1.2, g.boundingSphere!.center.y * (d.s ?? 1) + 0.15), d.p[2]), box);
      return Float32Array.of(...box[2].toArray(), ...box[0].clone().add(box[1]).add(box[4]).add(box[5]).multiplyScalar(0.25).toArray(), ...box[3].toArray());
    });
    this.lod = new Int8Array(n).fill(-1);
    this.was = new Uint8Array(n);
    this.now = new Uint8Array(n);
    this.data = [];
    this.mat = propMaterial(m, coat) as THREE.MeshStandardMaterial;
    this.meshes = [g.index!, ...lighter].map((ix) => {
      const q = new THREE.BufferGeometry(), data = new THREE.InstancedInterleavedBuffer(new Float32Array(n * WIDTH), WIDTH);
      data.setUsage(THREE.DynamicDrawUsage);
      this.data.push(data);
      for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
      q.setIndex(ix);
      ['aUp', 'aMid', 'aLow'].forEach((k, i) => q.setAttribute(k, new THREE.InterleavedBufferAttribute(data, 3, 16 + i * 3)));
      const o = new THREE.InstancedMesh(q, this.mat, 0);
      // letting go of the mesh also asks its places to let go of what is theirs, and these share theirs with the light
      o.instanceMatrix = Object.assign(new THREE.InterleavedBufferAttribute(data, 16, 0), { dispose() {} }) as unknown as THREE.InstancedBufferAttribute;
      o.receiveShadow = true;
      o.renderOrder = 0;
      o.frustumCulled = false;
      o.visible = false;
      return o;
    });
    const last = this.meshes.at(-1)!.geometry, shade = new THREE.InstancedMesh(lighter.length > 1 ? this.meshes[1].geometry : last, dull, n);
    this.at.forEach((q, i) => shade.setMatrixAt(i, q));
    shade.castShadow = true;
    shade.frustumCulled = false;
    shade.layers.set(SHADE);
    this.shade = shade;
    parent.add(...this.meshes, shade);
  }
  /** Chooses what the picture needs: each in the version that its distance asks for. */
  show() {
    const { p, r, lod, was, now } = this, k = 1 / sight.near;
    let fresh = 0;
    for (let i = 0; i < p.length; i++) {
      const c = p[i], need = this.off ? 0 : sight.need(c.x, c.y, c.z, r[i], r[i] * GONE);
      let l = lod[i];
      if (need) {
        const d = (sight.away(c.x, c.y, c.z) * k) / r[i], old = l;
        l = Math.min(d < NEAR ? this.first : d < MID_WAY ? 1 : 2, this.meshes.length - 1);
        // no going back and forth at the border
        if (old >= 0 && l === old + 1 && d < (old ? MID_WAY : NEAR) * 1.15) l = old;
        lod[i] = l;
      }
      const s = need ? 1 + l * 4 + need : 0;
      now[i] = s;
      if (s !== was[i]) { if (s) fresh |= 1 << l; if (was[i]) fresh |= 1 << ((was[i] - 2) >> 2); was[i] = s; }
    }
    if (fresh) this.meshes.forEach((m, l) => { if (fresh & (1 << l)) this.fill(m, l); });
  }
  /** All of them at once, for pictures in all directions, or back to choosing. */
  all(on: boolean) { this.now.fill(0).fill(on ? 1 + 4 * Math.min(1, this.meshes.length - 1) + 3 : 0); this.meshes.forEach((m, l) => this.fill(m, l)); this.was.set(this.now); }
  private fill(m: THREE.InstancedMesh, l: number) {
    const { now, data: { [l]: buf } } = this, a = buf.array as Float32Array, base = 1 + l * 4;
    let n = 0;
    // those in the middle of the picture, those in both views, and those at the rim: each view then draws one stretch or little more
    const count = [0, 0, 0];
    [1, 3, 2].forEach((need, k) => { for (let i = 0; i < now.length; i++) if (now[i] === base + need) { this.at[i].toArray(a, n * WIDTH); a.set(this.amb[i], n * WIDTH + 16); n++; count[k]++; } });
    m.count = n;
    aim(m, (count[0] + count[1] ? 1 : 0) | (count[1] + count[2] ? 2 : 0));
    const middle = count[0] + count[1];
    m.onBeforeRender = (_r, _s, cam) => { m.count = cam === sight.a ? middle : n; };
    if (!n) return;
    buf.clearUpdateRanges();
    buf.addUpdateRange(0, n * WIDTH);
    buf.needsUpdate = true;
  }
  /** Where the first of them stands. */
  get place() { return new THREE.Vector3().setFromMatrixPosition(this.at[0]); }
}

/** A door on its hinge. */
export class Door {
  root = new THREE.Group();
  data: DoorData;
  /** Left open by the player, not by someone who has the key. */
  mine = false;
  locked: boolean;
  /** 0 closed, 1 wide open. */
  k = 0;
  want = 0;
  /** Seconds until someone who opened it lets it close again; never for the player. */
  hold = -1;
  mid: THREE.Vector3;
  probe = cube();
  private wall: Collider;
  private leaf: Mesh;
  private cast: THREE.Mesh;
  private cuts: THREE.BufferGeometry[];
  constructor(d: DoorData, src: GLTF, level: Level, parent: THREE.Object3D, cuts: THREE.BufferGeometry[]) {
    this.data = d;
    this.locked = !!d.lock;
    const c = Math.cos(d.a), s = Math.sin(d.a);
    this.mid = new THREE.Vector3(d.p[0] + (c * d.w) / 2, d.p[1], d.p[2] - (s * d.w) / 2);
    const m = meshOf(src).material.clone();
    m.metalness = 1;
    m.envMap = level.env[0];
    this.cuts = cuts;
    const leaf = (this.leaf = new THREE.Mesh(cuts[0], actorMaterial(m, { probe: { value: this.probe } })) as Mesh), cast = (this.cast = new THREE.Mesh(cuts.at(-1)!, dull));
    leaf.frustumCulled = cast.frustumCulled = false;
    leaf.receiveShadow = true;
    cast.castShadow = true;
    cast.layers.set(MOVING);
    for (const o of [leaf, cast]) o.scale.set(d.w, d.h / 2.05, 1);
    this.root.add(leaf, cast);
    this.root.position.set(...d.p);
    parent.add(this.root);
    this.wall = level.add({ x: this.mid.x, y: d.p[1] + d.h / 2, z: this.mid.z, hx: d.w / 2, hy: d.h / 2, hz: 0.035, c, s, mat: d.kind === 'ferro' || d.kind === 'vidro' ? 'metal' : 'wood', round: false, off: false, q: 0, door: true });
    still(this.root);
    this.reset();
    level.probe(this.mid.clone().setY(d.p[1] + 1.1), this.probe);
  }
  reset() { this.locked = !!this.data.lock; this.k = this.want = this.data.open ? 1 : 0; this.hold = -1; this.pose(); }
  get open() { return this.k > 0.5; }
  private pose() {
    const e = this.k * this.k * (3 - 2 * this.k);
    this.root.rotation.y = this.data.a + this.data.side * e * 1.78;
    this.root.updateMatrixWorld(true);
    this.wall.off = this.k > 0.12;
  }
  /** Which version is drawn, and in which views. */
  show(eye: THREE.Vector3) {
    const d = this.mid.distanceTo(eye);
    this.leaf.geometry = this.cuts[Math.min(this.cuts.length - 1, d < 4 ? 0 : d < 20 ? 1 : 2)];
    aim(this.leaf, sight.need(this.mid.x, this.mid.y + this.data.h / 2, this.mid.z, this.data.h / 2 + this.data.w, 150));
    this.cast.visible = d < CAST;
  }
  update(dt: number) {
    if (this.hold >= 0 && (this.hold -= dt) < 0) this.want = 0;
    if (this.k === this.want) return false;
    this.k = this.want > this.k ? Math.min(1, this.k + dt * 2.6) : Math.max(0, this.k - dt * 2.0);
    this.pose();
    return true;
  }
}

/** All the loose things of one place. */
/** What stands on the plan of a place but lives: it is brought by whoever moves it. */
export const LIVING = new Set(['boi', 'boi2']);
export class Things {
  group = new THREE.Group();
  doors: Door[] = [];
  onDoor?: (d: Door, opens: boolean) => void;
  private herds: Herd[] = [];
  private level: Level;
  constructor(level: Level) { this.level = level; }
  async load(fetchModel: (path: string) => Promise<GLTF>, lighter: (name: string) => THREE.BufferAttribute[], first = 0) {
    const D = this.level.data, props = (D.props ?? []).filter((p) => !LIVING.has(p.m)), doors = D.doors ?? [], names = [...new Set(props.map((p) => p.m))], kinds = [...new Set(doors.map((d) => d.kind))];
    const [a, b] = await Promise.all([Promise.all(names.map((n) => fetchModel('props/' + n))), Promise.all(kinds.map((k) => fetchModel('props/porta_' + k)))]);
    return () => {
      names.forEach((n, i) => this.herds.push(Object.assign(new Herd(this.level, meshOf(a[i]), props.filter((p) => p.m === n), this.group, lighter('props/' + n), first, varnished(n)), { name: n })));
      const cuts = kinds.map((k, i) => { const g = meshOf(b[i]).geometry; return [g, ...lighter('props/porta_' + k).map((ix) => { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(ix); return q; })]; });
      for (const d of doors) this.doors.push(new Door(d, b[kinds.indexOf(d.kind)], this.level, this.group, cuts[kinds.indexOf(d.kind)]));
      still(this.group);
    };
  }
  /** Once there are reflections to show. */
  shine() {
    const l = this.level;
    for (const h of this.herds) { const e = h.place; h.mat.envMap = l.env[l.reflects(e.x, e.z)]; }
    for (const d of this.doors) ((d.root.children[0] as Mesh).material).envMap = l.env[l.reflects(d.mid.x, d.mid.z)];
  }
  reset() { for (const d of this.doors) d.reset(); }
  /** Leaves out what did not exist yet when a story happened. */
  veil(names: string[] | null) { for (const h of this.herds) h.shade.visible = !(h.off = !!names?.includes(h.name)); }
  update(dt: number) {
    let moved = false;
    for (const d of this.doors) if (d.update(dt)) moved = true;
    return moved;
  }
  /** Everything at once, for the pictures from which the reflections are made. */
  all(on: boolean) { for (const h of this.herds) h.all(on); }
  /** Before every picture, once it is clear what it will show. */
  show(eye: THREE.Vector3) { for (const h of this.herds) h.show(); for (const d of this.doors) d.show(eye); }
  /** Someone walks from a to b: whatever door is in the way opens. */
  pass(a: THREE.Vector3, b: THREE.Vector3) {
    for (const d of this.doors) {
      const x = d.mid.x - a.x, z = d.mid.z - a.z, l = Math.hypot(x, z);
      if (l > 1.5 || Math.abs(d.mid.y - a.y) > 1.2) continue;
      if (d.want < 1) {
        const ux = b.x - a.x, uz = b.z - a.z, u = Math.hypot(ux, uz) || 1;
        if (l > 0.5 && (x * ux + z * uz) / (l * u) < 0.35) continue;
        d.want = 1;
        this.onDoor?.(d, true);
      }
      if (d.hold >= 0 || d.k < 1) d.hold = 1.6;
    }
  }
  toggle(d: Door) { d.want = d.want ? 0 : 1; d.hold = -1; this.onDoor?.(d, !!d.want); }
  dispose() { this.group.traverse((o) => { const m = o as Mesh; if (m.isMesh && m.material !== (dull as unknown)) m.material.dispose(); }); for (const h of this.herds) for (const m of h.meshes) m.dispose(); }
}
export type { GLTFLoader };
