import * as THREE from 'three';
import type { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MOVING, SHADE, type Collider, type DoorData, type Level, type PropData } from './level';
import { aim, sight, still } from './sight';
import { actorMaterial, propMaterial } from './surface';

type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const meshOf = (g: GLTF) => g.scene.getObjectByProperty('isMesh', true) as Mesh;
const cube = () => Array.from({ length: 6 }, () => new THREE.Vector3());
const dull = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });

/** Sizes away at which a thing changes to its lighter versions, and beyond which it is less than a pixel. */
const NEAR = 3.5, MID_WAY = 22, GONE = 1000;
/** Furniture, machines and other things that stand still. All of one kind and version are drawn together, however far away they are. */
class Herd {
  /** One mesh for each version, best first. */
  readonly meshes: THREE.InstancedMesh[];
  readonly mat: THREE.MeshStandardMaterial;
  private at: THREE.Matrix4[];
  private p: THREE.Vector3[];
  private amb: Float32Array[];
  private lod: Int8Array;
  private r: number;
  private c = new THREE.Vector3();
  constructor(level: Level, src: Mesh, list: PropData[], parent: THREE.Object3D, lighter: THREE.BufferAttribute[]) {
    const g = src.geometry, n = list.length, m = src.material.clone(), box = cube();
    g.computeBoundingSphere();
    m.metalness = 1;
    m.envMap = level.env[level.reflects(list[0].p[0], list[0].p[2])] ?? null;
    this.amb = [0, 1, 2].map(() => new Float32Array(n * 3));
    this.at = list.map((d) => new THREE.Matrix4().compose(new THREE.Vector3(...d.p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.r), new THREE.Vector3().setScalar(d.s ?? 1)));
    this.p = this.at.map((q) => g.boundingSphere!.center.clone().applyMatrix4(q));
    this.r = g.boundingSphere!.radius * Math.max(...list.map((d) => d.s ?? 1));
    list.forEach((d, i) => {
      level.probe(new THREE.Vector3(d.p[0], d.p[1] + Math.min(1.2, g.boundingSphere!.center.y * (d.s ?? 1) + 0.15), d.p[2]), box);
      box[2].toArray(this.amb[0], i * 3);
      box[0].clone().add(box[1]).add(box[4]).add(box[5]).multiplyScalar(0.25).toArray(this.amb[1], i * 3);
      box[3].toArray(this.amb[2], i * 3);
    });
    this.lod = new Int8Array(n).fill(-2);
    this.mat = propMaterial(m) as THREE.MeshStandardMaterial;
    this.meshes = [g.index!, ...lighter].map((ix) => {
      const q = new THREE.BufferGeometry();
      for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
      q.setIndex(ix);
      ['aUp', 'aMid', 'aLow'].forEach((k) => q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)));
      const o = new THREE.InstancedMesh(q, this.mat, n);
      // until somebody is far enough away for this version there is nothing to draw, least of all in the middle of the map
      o.count = 0;
      o.receiveShadow = true;
      o.renderOrder = 0;
      o.frustumCulled = false;
      o.boundingSphere = new THREE.Sphere();
      return o;
    });
    const last = this.meshes.at(-1)!.geometry, shade = new THREE.InstancedMesh(lighter.length > 1 ? this.meshes[1].geometry : last, dull, n);
    this.at.forEach((q, i) => shade.setMatrixAt(i, q));
    shade.castShadow = true;
    shade.frustumCulled = false;
    shade.layers.set(SHADE);
    parent.add(...this.meshes, shade);
    this.sort(new THREE.Vector3(...list[0].p));
  }
  /** Gives everyone the version that their distance asks for. Hardly ever anything changes. */
  sort(eye: THREE.Vector3) {
    let fresh = 0;
    for (let i = 0; i < this.p.length; i++) {
      const d = this.p[i].distanceTo(eye) / this.r, was = this.lod[i];
      let l = d < NEAR ? 0 : d < MID_WAY ? 1 : d < GONE ? 2 : -1;
      l = Math.min(l, this.meshes.length - 1);
      // no going back and forth at the border
      if (was >= 0 && l === was + 1 && d < (was ? MID_WAY : NEAR) * 1.15) l = was;
      if (l !== was) { fresh |= (1 << (l + 1)) | (1 << (Math.max(-1, was) + 1)); this.lod[i] = l; }
    }
    if (!fresh) return;
    this.meshes.forEach((m, l) => {
      if (!(fresh & (1 << (l + 1)))) return;
      const g = m.geometry, s = m.boundingSphere!;
      let n = 0;
      s.makeEmpty();
      this.c.set(0, 0, 0);
      for (let i = 0; i < this.p.length; i++) if (this.lod[i] === l) {
        m.setMatrixAt(n, this.at[i]);
        ['aUp', 'aMid', 'aLow'].forEach((k, a) => (g.attributes[k].array as Float32Array).set(this.amb[a].subarray(i * 3, i * 3 + 3), n * 3));
        this.c.add(this.p[i]);
        n++;
      }
      m.count = n;
      if (!n) return;
      s.center.copy(this.c.divideScalar(n));
      s.radius = 0;
      for (let i = 0; i < this.p.length; i++) if (this.lod[i] === l) s.radius = Math.max(s.radius, s.center.distanceTo(this.p[i]) + this.r);
      m.instanceMatrix.needsUpdate = true;
      for (const k of ['aUp', 'aMid', 'aLow']) g.attributes[k].needsUpdate = true;
    });
  }
  /** Where the first of them stands. */
  get place() { return new THREE.Vector3().setFromMatrixPosition(this.at[0]); }
  /** Only the views that can see something of it draw it. */
  show() { for (const m of this.meshes) { const s = m.boundingSphere!; aim(m, m.count ? sight.need(s.center.x, s.center.y, s.center.z, s.radius) : 0); } }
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
    const leaf = (this.leaf = new THREE.Mesh(cuts[0], actorMaterial(m, { probe: { value: this.probe } })) as Mesh), cast = new THREE.Mesh(cuts.at(-1)!, dull);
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
    aim(this.leaf, sight.need(this.mid.x, this.mid.y + this.data.h / 2, this.mid.z, this.data.h / 2 + this.data.w));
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
export class Things {
  group = new THREE.Group();
  doors: Door[] = [];
  onDoor?: (d: Door, opens: boolean) => void;
  private herds: Herd[] = [];
  private seen = new THREE.Vector3(1e9, 0, 0);
  private level: Level;
  constructor(level: Level) { this.level = level; }
  async load(fetchModel: (path: string) => Promise<GLTF>, lighter: (name: string) => THREE.BufferAttribute[]) {
    const D = this.level.data, props = D.props ?? [], doors = D.doors ?? [], names = [...new Set(props.map((p) => p.m))], kinds = [...new Set(doors.map((d) => d.kind))];
    const [a, b] = await Promise.all([Promise.all(names.map((n) => fetchModel('props/' + n))), Promise.all(kinds.map((k) => fetchModel('props/porta_' + k)))]);
    return () => {
      names.forEach((n, i) => this.herds.push(new Herd(this.level, meshOf(a[i]), props.filter((p) => p.m === n), this.group, lighter('props/' + n))));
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
  update(dt: number, eye: THREE.Vector3) {
    let moved = false;
    for (const d of this.doors) if (d.update(dt)) moved = true;
    if (this.seen.distanceTo(eye) > 0.8) { this.seen.copy(eye); for (const h of this.herds) h.sort(eye); }
    return moved;
  }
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
