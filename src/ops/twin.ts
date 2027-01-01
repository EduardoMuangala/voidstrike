import * as THREE from 'three';
import type { Level } from './level';
import type { Player } from './player';
import { Body, Rig, rest, type Stance } from './rig';

const UP = new THREE.Vector3(0, 1, 0), near = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** What he is doing with his hands, as others see it. */
export interface Doing { carries: boolean; grabs: boolean; fists: boolean; punch: number; talks: boolean; /** The telephone: 0 in his pocket, 1 in front of him, 2 at his ear. */ phone: number; /** A stick in his right hand. */ staff: boolean }

/** The player as others see him, for whoever would rather look over his shoulder: his body in the clothes he has on, and the camera behind it. */
export class Twin {
  on = false;
  readonly root = new THREE.Group();
  readonly probe = Array.from({ length: 6 }, () => new THREE.Vector3());
  /** What he has on, as the name of a model. */
  worn = '';
  /** Which way his body points, which is where he walks and not where one looks. */
  yaw = 0;
  private body: Body | null = null;
  private man: THREE.Object3D | null = null;
  private hands = rest();
  private st: Stance = { vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0, held: 0, jab: 0, look: 0 };
  private back = 0;
  private side = 0;
  private lit = 0;
  private detail: (d: number) => void = () => undefined;

  /** Other clothes. */
  dress(name: string, man: THREE.Object3D, detail: (d: number) => void, phone: THREE.Object3D, staff?: THREE.Object3D) {
    this.man?.removeFromParent();
    const rig = new Rig(man);
    this.man = rig.root; this.body = new Body(rig); this.body.close = true; this.body.heavy = true; this.body.kit.phone = phone; rig.root.add(phone); if (staff) { this.body.kit.staff = staff; rig.root.add(staff); } this.worn = name; this.detail = detail;
    this.root.add(rig.root);
  }
  strip() { this.man?.removeFromParent(); this.man = this.body = null; this.worn = ''; }

  /** Puts the camera behind him, as far as walls allow. Says whether he is to be seen. */
  follow(p: Player, cam: THREE.PerspectiveCamera, level: Level, dt: number, active: boolean, d: Doing) {
    const show = active && this.on && !!this.body;
    if (!show) { this.root.visible = false; this.back = 0; this.yaw = p.yaw; return false; }
    // ---- his body: it walks where he goes, and turns with the eyes only when they go far round
    const v = Math.hypot(p.vel.x, p.vel.z), still = p.speed < 0.05 || v < 0.05, face = d.fists || d.grabs || d.talks || p.ads > 0.4, off = turn(p.yaw - this.yaw);
    const want = face ? p.yaw : !still ? Math.atan2(p.vel.x, p.vel.z) : Math.abs(off) > 1.25 ? p.yaw - Math.sign(off) * 0.9 : this.yaw;
    this.yaw += turn(want - this.yaw) * (1 - Math.exp(-dt * (still ? 6 : 10)));
    const s = this.st, a = Math.sin(this.yaw), b = Math.cos(this.yaw), h = this.hands;
    s.vz = still ? 0 : p.vel.x * a + p.vel.z * b; s.vx = still ? 0 : p.vel.x * b - p.vel.z * a;
    s.crouch = near(s.crouch, p.low, 14, dt); s.look = near(s.look ?? 0, Math.max(-1.1, Math.min(1.1, turn(p.yaw - this.yaw))), 9, dt); s.nod = -Math.max(-0.5, Math.min(0.5, p.pitch * 0.5)); s.jab = near(s.jab ?? 0, d.punch, 24, dt);
    h.carry = near(h.carry, d.carries ? 1 : 0, 9, dt); h.throat = near(h.throat, d.grabs ? 1 : 0, 12, dt); h.talk = near(h.talk, d.talks ? 1 : 0, 5, dt); h.phone = near(h.phone, d.phone > 1 && !d.carries && !d.grabs ? 1 : 0, 6, dt);
    h.staff = near(h.staff, d.staff ? 1 : 0, 7, dt);
    s.hands = d.fists && d.punch > 0.02 ? undefined : h;
    this.root.position.copy(p.pos); this.root.rotation.y = this.yaw;
    this.body!.tick(s, dt); this.body!.pose(s);
    if ((this.lit -= dt) < 0) { this.lit = 0.1; level.probe(new THREE.Vector3(p.pos.x, p.pos.y + 1.1, p.pos.z), this.probe); }
    // ---- the camera, over his right shoulder
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), r = new THREE.Vector3().crossVectors(f, UP).normalize(), at = p.eye.clone().addScaledVector(UP, 0.10);
    const room = (from: THREE.Vector3, way: THREE.Vector3, far: number) => { const q = level.raycast(from, way, far + 0.22); return q ? Math.max(0, q.t - 0.22) : far; };
    const w = Math.min(0.46, room(at, r, 0.46)); this.side = w < this.side ? w : near(this.side, w, 6, dt);
    at.addScaledVector(r, this.side);
    const l = room(at, f.clone().negate(), 2.05); this.back = l < this.back ? l : near(this.back, l, 7, dt);
    cam.position.copy(at).addScaledVector(f, -this.back);
    const floor = level.floorAt(cam.position.x, cam.position.z, cam.position.y) + 0.18; if (cam.position.y < floor) cam.position.y = floor;
    // in a corner, with the lens at his neck, he is not in the picture at all
    this.root.visible = this.back > 0.55;
    this.detail(this.back);
    this.root.updateMatrixWorld(true);
    return true;
  }
}
