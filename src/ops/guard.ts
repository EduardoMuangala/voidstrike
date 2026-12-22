import * as THREE from 'three';
import type { Level } from './level';
import { Body, Ragdoll, Rig, type Stance } from './rig';

export type Mood = 'patrol' | 'suspect' | 'combat' | 'dead';
export interface GuardWorld {
  level: Level;
  /** Player eye position. */
  eye: THREE.Vector3;
  alive: boolean;
  /** 0..1: how easy the player is to notice (movement, torch, posture). */
  visible: number;
  shoot(g: Guard, from: THREE.Vector3, dir: THREE.Vector3): void;
  step(p: THREE.Vector3): void;
  call(g: Guard, kind: 'huh' | 'contact'): void;
}
const V = () => new THREE.Vector3();
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Guard {
  rig: Rig;
  gun: THREE.Object3D;
  body: Body;
  pos = V();
  yaw = 0;
  mood: Mood = 'patrol';
  hp = 100;
  /** Suspicion, 1 = identified. */
  notice = 0;
  probe = Array.from({ length: 6 }, V);
  /** Swaps in lighter meshes with distance. */
  detail?: (d: number) => void;
  private bounds = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
  private st: Stance = { vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0 };
  private route: THREE.Vector3[];
  private leg = 0;
  private path: THREE.Vector3[] = [];
  private wait = Math.random() * 2;
  private last = V();
  private seenT = 99;
  private react = 0;
  private burst = 0;
  private burstN = 0;
  private cd = 0;
  private ammo = 30;
  private think = Math.random();
  private want = V();
  private rag: Ragdoll | null = null;
  private vel = V();
  private gunVel = V();
  private gunSpin = V();
  private sees = false;

  constructor(scene: THREE.Object3D, gun: THREE.Object3D, route: [number, number][], parent: THREE.Object3D) {
    this.gun = gun;
    this.rig = new Rig(scene);
    this.body = new Body(this.rig);
    this.route = route.map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.pos.copy(this.route[0]);
    const n = this.route[1 % this.route.length];
    this.yaw = Math.atan2(n.x - this.pos.x, n.z - this.pos.z);
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh) { m.frustumCulled = true; m.boundingSphere = this.bounds; }
    });
    this.rig.root.add(this.body.weapon);
    this.body.weapon.add(gun);
    parent.add(this.rig.root);
  }

  get head() { return this.joint('head', 0.09); }
  joint(n: string, up = 0) {
    return this.rig.at[n].clone().add(V().set(0, up, 0).applyQuaternion(this.rig.rot[n])).applyMatrix4(this.rig.root.matrixWorld);
  }

  hear(p: THREE.Vector3, loud: boolean, w: GuardWorld) {
    if (this.mood === 'dead' || this.mood === 'combat') return;
    this.last.copy(p);
    this.seenT = 0;
    this.notice = Math.max(this.notice, loud ? 0.6 : 0.35);
    if (this.mood === 'patrol') w.call(this, 'huh');
    this.mood = 'suspect';
    this.wait = 0.5 + Math.random() * 0.6;
    this.path = [];
    this.go(p, w.level);
  }

  private go(p: THREE.Vector3, l: Level) { this.path = l.path(this.pos, p); }

  /** Capsule test against the posed skeleton. */
  trace(o: THREE.Vector3, d: THREE.Vector3, max: number): { t: number; part: 'head' | 'body' | 'limb' } | null {
    if (this.mood === 'dead') return null;
    if (this.pos.clone().setY(1).sub(o).cross(d).length() > 1.3) return null;
    let best: { t: number; part: 'head' | 'body' | 'limb' } | null = null;
    const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number, part: 'head' | 'body' | 'limb') => {
      const u = b.clone().sub(a), w = o.clone().sub(a);
      const B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), den = C - B * B;
      let s = den > 1e-6 ? (E - B * D) / den : 0;
      s = Math.min(1, Math.max(0, s));
      const t = d.dot(a.clone().addScaledVector(u, s).sub(o));
      if (t <= 0 || t > max) return;
      const g = o.clone().addScaledVector(d, t).distanceTo(a.clone().addScaledVector(u, s));
      if (g < r) { const k = t - Math.sqrt(r * r - g * g); if (!best || k < best.t) best = { t: k, part }; }
    };
    const j = (n: string, u = 0) => this.joint(n, u);
    seg(j('head', 0), j('head', 0.12), 0.125, 'head');
    seg(j('hips', 0), j('chest', 0.16), 0.185, 'body');
    for (const s of ['L', 'R']) {
      seg(j('arm' + s), j('fore' + s), 0.07, 'limb'); seg(j('fore' + s), j('hand' + s), 0.055, 'limb');
      seg(j('leg' + s), j('shin' + s), 0.095, 'limb'); seg(j('shin' + s), j('foot' + s), 0.075, 'limb');
    }
    return best;
  }

  hurt(dmg: number, from: THREE.Vector3, at: THREE.Vector3, dir: THREE.Vector3, w: GuardWorld) {
    this.hp -= dmg;
    this.st.flinch = 1;
    if (this.hp > 0) { this.last.copy(from); this.seenT = 0; this.alert(w, 0.25); return false; }
    this.mood = 'dead';
    this.rag = new Ragdoll(this.rig, w.level, this.vel, at, dir.clone().multiplyScalar(3.4));
    const g = this.gun;
    this.rig.root.parent!.attach(g);
    this.gunVel.copy(this.vel).addScaledVector(dir, 0.8).add(V().set((Math.random() - 0.5) * 1.2, 0.6, (Math.random() - 0.5) * 1.2));
    this.gunSpin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);
    return true;
  }

  alert(w: GuardWorld, delay = 0.45) {
    if (this.mood === 'dead') return;
    if (this.mood !== 'combat') { w.call(this, 'contact'); this.react = delay + Math.random() * 0.3; this.path = []; }
    this.mood = 'combat';
    this.notice = 1;
  }

  update(dt: number, w: GuardWorld) {
    w.level.probe(this.pos.clone().setY(this.mood === 'dead' ? 0.4 : 1.1), this.probe);
    if (this.mood === 'dead') {
      this.rag!.update(dt);
      this.bounds.center.copy(this.rig.at.hips);
      this.dropGun(dt);
      return;
    }
    const s = this.st, eye = this.head;
    const to = w.eye.clone().sub(eye), dist = to.length();
    const bearing = Math.atan2(to.x, to.z), off = Math.abs(turn(this.yaw + s.yaw, bearing));
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.12;
      const cone = this.mood === 'patrol' ? 0.95 : 1.35;
      this.sees = w.alive && dist < 24 && (off < cone || dist < 1.3) && (w.level.clear(eye, w.eye) || w.level.clear(eye, w.eye.clone().setY(w.eye.y - 0.45)));
    }
    if (this.sees) {
      const rate = (w.visible * (this.mood === 'patrol' ? 1 : 1.8) * (off < 0.45 ? 1.5 : 0.8) * 7) / (dist + 2.5);
      this.notice = Math.min(1, this.notice + rate * dt);
      this.last.copy(w.eye);
      this.seenT = 0;
      if (this.notice >= 1) this.alert(w);
      else if (this.notice > 0.4 && this.mood === 'patrol') { this.mood = 'suspect'; this.wait = 0.9; this.path = []; w.call(this, 'huh'); }
    } else {
      this.seenT += dt;
      this.notice = Math.max(0, this.notice - dt * (this.mood === 'combat' ? 0 : 0.10));
    }

    let speed = 0, face = this.yaw, aim = 0, crouch = 0, pitch = 0;
    s.reload = Math.max(0, s.reload - dt / 2.4);
    if (this.mood === 'patrol') {
      if (!this.path.length) {
        this.wait -= dt;
        if (this.wait <= 0) { this.leg = (this.leg + 1) % this.route.length; this.go(this.route[this.leg], w.level); this.wait = 1.5 + Math.random() * 3; }
      } else speed = 1.15;
    } else if (this.mood === 'suspect') {
      aim = 0.55;
      this.wait -= dt;
      face = Math.atan2(this.last.x - this.pos.x, this.last.z - this.pos.z);
      if (this.wait <= 0) {
        if (this.path.length) speed = 1.35;
        else if (this.seenT < 1.5) this.go(this.last, w.level);
        else { this.wait = 1.2; this.want.set(this.last.x + (Math.random() - 0.5) * 5, 0, this.last.z + (Math.random() - 0.5) * 5); this.go(this.want, w.level); }
      }
      if (this.seenT > 14 && this.notice <= 0) { this.mood = 'patrol'; this.path = []; this.wait = 0.5; }
    } else {
      aim = 1;
      this.react -= dt;
      face = Math.atan2(this.last.x - this.pos.x, this.last.z - this.pos.z);
      pitch = -Math.atan2(this.last.y - 0.18 - 1.45, Math.hypot(this.last.x - this.pos.x, this.last.z - this.pos.z));
      this.cd -= dt;
      if (this.sees && this.react <= 0 && s.reload <= 0) {
        if (this.burst <= 0 && this.cd <= 0) { this.burst = 2 + Math.floor(Math.random() * 3); this.cd = 0; }
        if (this.burst > 0 && this.cd <= 0 && Math.abs(turn(this.yaw, face)) < 0.12 && this.st.aim > 0.93) {
          this.fire(w, dist);
          this.burst--;
          this.cd = this.burst > 0 ? 0.105 : 0.55 + Math.random() * 0.8;
          if (--this.ammo <= 0) { this.ammo = 30; s.reload = 1; this.burst = 0; }
        }
        if (!this.path.length && Math.random() < dt * 0.35) {
          const a = Math.random() * 6.3, k = 1 + Math.random() * 1.6;
          this.want.set(this.pos.x + Math.cos(a) * k, 0, this.pos.z + Math.sin(a) * k);
          if (w.level.clear(this.want.clone().setY(1.5), w.eye)) this.go(this.want, w.level);
        }
        speed = this.path.length ? 1.3 : 0;
      } else if (!this.sees && this.react <= 0) {
        if (this.seenT > 2.2 && !this.path.length) {
          if (this.seenT < 3.5) this.go(this.last, w.level);
          else if (this.seenT > 16 || !w.alive) { this.mood = 'suspect'; this.wait = 1; this.notice = 0.5; } 
          else { this.want.set(this.last.x + (Math.random() - 0.5) * 7, 0, this.last.z + (Math.random() - 0.5) * 7); this.go(this.want, w.level); this.seenT += 1.5; }
        }
        speed = this.path.length ? 1.5 : 0;
      }
    }

    // follow the path; keep the gun on the threat while moving
    const mv = V();
    if (speed > 0 && this.path.length) {
      mv.copy(this.path[0]).sub(this.pos).setY(0);
      if (mv.length() < 0.18) { this.path.shift(); mv.set(0, 0, 0); }
      else mv.normalize().multiplyScalar(speed);
      if (aim < 1 || this.seenT > 1.2) if (mv.lengthSq() > 0.01) face = Math.atan2(mv.x, mv.z);
    }
    this.vel.lerp(mv, Math.min(1, dt * 7));
    this.pos.addScaledVector(this.vel, dt);
    w.level.resolve(this.pos, 0.26, 0.3, 1.7);
    const d = turn(this.yaw, face);
    this.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * (aim > 0.9 ? 5.2 : 3.2) * Math.min(1, Math.abs(d) * 2.5 + 0.1));
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    s.vx = this.vel.x * c - this.vel.z * n;
    s.vz = this.vel.x * n + this.vel.z * c;
    const k = Math.min(1, dt * 7);
    s.aim += (aim - s.aim) * Math.min(1, dt * 8);
    if (aim === 1 && s.aim > 0.97) s.aim = 1;
    s.pitch += (pitch - s.pitch) * k;
    s.crouch += (crouch - s.crouch) * k;
    s.yaw += ((aim > 0.9 ? Math.max(-0.7, Math.min(0.7, turn(this.yaw, face))) : 0) - s.yaw) * k;
    s.flinch *= Math.exp(-dt * 7);
    s.kick *= Math.exp(-dt * 16);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    this.body.update(s, dt);
    this.rig.root.updateMatrixWorld(true);
    if (this.body.stepped) w.step(this.pos);
  }

  private fire(w: GuardWorld, dist: number) {
    const m = this.gun.localToWorld(V().set(0, 0.045, 0.59));
    const d = w.eye.clone().setY(w.eye.y - 0.22).sub(m).normalize();
    const sp = (0.036 + 0.12 / (dist + 3)) * (this.burstN++ < 5 ? 1.5 : 1);
    d.x += (Math.random() - 0.5) * sp * 2; d.y += (Math.random() - 0.5) * sp * 1.6; d.z += (Math.random() - 0.5) * sp * 2;
    this.st.kick = 1;
    w.shoot(this, m, d.normalize());
  }

  private dropGun(dt: number) {
    const g = this.gun, v = this.gunVel;
    if (v.lengthSq() < 1e-6) return;
    v.y -= 9.8 * dt;
    g.position.addScaledVector(v, dt);
    const l = this.gunSpin.length();
    if (l > 0.01) g.rotateOnWorldAxis(this.gunSpin.clone().divideScalar(l), l * dt);
    if (g.position.y < 0.045) {
      g.position.y = 0.045;
      v.set(v.x * 0.5, Math.abs(v.y) > 1 ? -v.y * 0.2 : 0, v.z * 0.5);
      // settle on its side
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion);
      const q = new THREE.Quaternion().setFromUnitVectors(side, new THREE.Vector3(0, side.y >= 0 ? 1 : -1, 0));
      g.quaternion.premultiply(new THREE.Quaternion().slerp(q, Math.min(1, dt * 14)));
      this.gunSpin.multiplyScalar(0.5);
      if (Math.abs(side.y) > 0.999 && v.length() < 0.05) v.set(0, 0, 0);
    }
  }
}
