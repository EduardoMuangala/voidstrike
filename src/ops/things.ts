import * as THREE from 'three';
import type { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MOVING, SHADE, type Collider, type DoorData, type Level, type PropData } from './level';
import { actorMaterial, propMaterial } from './surface';

type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const meshOf = (g: GLTF) => g.scene.getObjectByProperty('isMesh', true) as Mesh;
const cube = () => Array.from({ length: 6 }, () => new THREE.Vector3());
const dull = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });

/** Furniture, machines and other things that stand still. All of one kind are drawn together, and only those close enough to matter. */
class Herd {
  mesh: THREE.InstancedMesh;
  private at: THREE.Matrix4[];
  private p: THREE.Vector3[];
  private far: number;
  constructor(level: Level, src: Mesh, list: PropData[], parent: THREE.Object3D) {
    const g = src.geometry.clone(), n = list.length, m = src.material.clone();
    g.computeBoundingSphere();
    m.metalness = 1;
    m.envMap = level.env[level.reflects(list[0].p[0], list[0].p[2])] ?? null;
    const amb = [0, 1, 2].map(() => new Float32Array(n * 3)), box = cube();
    this.at = list.map((d) => new THREE.Matrix4().compose(new THREE.Vector3(...d.p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.r), new THREE.Vector3().setScalar(d.s ?? 1)));
    this.p = list.map((d) => new THREE.Vector3(...d.p));
    list.forEach((d, i) => {
      level.probe(new THREE.Vector3(d.p[0], d.p[1] + Math.min(1.2, g.boundingSphere!.center.y * (d.s ?? 1) + 0.15), d.p[2]), box);
      box[2].toArray(amb[0], i * 3);
      box[0].clone().add(box[1]).add(box[4]).add(box[5]).multiplyScalar(0.25).toArray(amb[1], i * 3);
      box[3].toArray(amb[2], i * 3);
    });
    ['aUp', 'aMid', 'aLow'].forEach((k, i) => g.setAttribute(k, new THREE.InstancedBufferAttribute(amb[i], 3)));
    this.mesh = new THREE.InstancedMesh(g, propMaterial(m), n);
    this.at.forEach((q, i) => this.mesh.setMatrixAt(i, q));
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 0;
    this.mesh.frustumCulled = n > 0;
    this.mesh.computeBoundingSphere();
    this.far = Math.max(26, g.boundingSphere!.radius * 60);
    const shade = new THREE.InstancedMesh(g, dull, n);
    this.at.forEach((q, i) => shade.setMatrixAt(i, q));
    shade.castShadow = true;
    shade.frustumCulled = false;
    shade.layers.set(SHADE);
    parent.add(this.mesh, shade);
  }
  /** Light changed, or the reflections are ready. */
  near(p: THREE.Vector3) {
    let d = Infinity;
    for (const q of this.p) d = Math.min(d, q.distanceTo(p));
    this.mesh.visible = d < this.far;
  }
}

/** A door on its hinge. */
export class Door {
  root = new THREE.Group();
  data: DoorData;
  locked: boolean;
  /** 0 closed, 1 wide open. */
  k = 0;
  want = 0;
  /** Seconds until someone who opened it lets it close again; never for the player. */
  hold = -1;
  mid: THREE.Vector3;
  probe = cube();
  private wall: Collider;
  constructor(d: DoorData, src: GLTF, level: Level, parent: THREE.Object3D) {
    this.data = d;
    this.locked = !!d.lock;
    const c = Math.cos(d.a), s = Math.sin(d.a);
    this.mid = new THREE.Vector3(d.p[0] + (c * d.w) / 2, d.p[1], d.p[2] - (s * d.w) / 2);
    const m = meshOf(src).material.clone();
    m.metalness = 1;
    m.envMap = level.env[0];
    const leaf = new THREE.Mesh(meshOf(src).geometry, actorMaterial(m, { probe: { value: this.probe } })), cast = new THREE.Mesh(meshOf(src).geometry, dull);
    leaf.receiveShadow = true;
    cast.castShadow = true;
    cast.layers.set(MOVING);
    for (const o of [leaf, cast]) o.scale.set(d.w, d.h / 2.05, 1);
    this.root.add(leaf, cast);
    this.root.position.set(...d.p);
    parent.add(this.root);
    this.wall = level.add({ x: this.mid.x, y: d.p[1] + d.h / 2, z: this.mid.z, hx: d.w / 2, hy: d.h / 2, hz: 0.035, c, s, mat: d.kind === 'ferro' || d.kind === 'vidro' ? 'metal' : 'wood', round: false, off: false, q: 0, door: true });
    this.reset();
    level.probe(this.mid.clone().setY(d.p[1] + 1.1), this.probe);
  }
  reset() { this.locked = !!this.data.lock; this.k = this.want = this.data.open ? 1 : 0; this.hold = -1; this.pose(); }
  get open() { return this.k > 0.5; }
  private pose() {
    const e = this.k * this.k * (3 - 2 * this.k);
    this.root.rotation.y = this.data.a + this.data.side * e * 1.78;
    this.wall.off = this.k > 0.12;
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
  async load(fetchModel: (path: string) => Promise<GLTF>) {
    const D = this.level.data, props = D.props ?? [], doors = D.doors ?? [], names = [...new Set(props.map((p) => p.m))], kinds = [...new Set(doors.map((d) => d.kind))];
    const [a, b] = await Promise.all([Promise.all(names.map((n) => fetchModel('props/' + n))), Promise.all(kinds.map((k) => fetchModel('props/porta_' + k)))]);
    return () => {
      names.forEach((n, i) => this.herds.push(new Herd(this.level, meshOf(a[i]), props.filter((p) => p.m === n), this.group)));
      for (const d of doors) this.doors.push(new Door(d, b[kinds.indexOf(d.kind)], this.level, this.group));
    };
  }
  /** Once there are reflections to show. */
  shine() {
    const l = this.level;
    for (const h of this.herds) { const m = h.mesh.material as THREE.MeshStandardMaterial, e = new THREE.Vector3(); h.mesh.getMatrixAt(0, M4); e.setFromMatrixPosition(M4); m.envMap = l.env[l.reflects(e.x, e.z)]; }
    for (const d of this.doors) ((d.root.children[0] as Mesh).material).envMap = l.env[l.reflects(d.mid.x, d.mid.z)];
  }
  reset() { for (const d of this.doors) d.reset(); }
  update(dt: number, eye: THREE.Vector3) {
    let moved = false;
    for (const d of this.doors) if (d.update(dt)) moved = true;
    if (this.seen.distanceTo(eye) > 3) { this.seen.copy(eye); for (const h of this.herds) h.near(eye); }
    return moved;
  }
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
  dispose() { this.group.traverse((o) => { const m = o as Mesh; if (m.isMesh && m.material !== (dull as unknown)) m.material.dispose(); }); for (const h of this.herds) h.mesh.dispose(); }
}
const M4 = new THREE.Matrix4();
export type { GLTFLoader };
