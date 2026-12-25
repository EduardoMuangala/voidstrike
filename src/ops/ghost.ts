import * as THREE from 'three';
import type { Player } from './player';
import { Body, Rig, rest, type Stance } from './rig';

/** What the sun sees of the player: a whole person, though the camera on the chest only shows the hands. Nothing but the moving shadow map draws it. */
export class Ghost {
  readonly root: THREE.Object3D;
  private body: Body;
  private hands = rest();
  private st: Stance = { vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0, held: 0 };
  constructor(man: THREE.Object3D) {
    const rig = new Rig(man), root = (this.root = rig.root);
    this.body = new Body(rig);
    // only posed while it is in the sun
    root.updateMatrixWorld = (force?: boolean) => { if (force) THREE.Object3D.prototype.updateMatrixWorld.call(root, true); };
  }
  show(p: Player, dt: number, on: boolean, turn = p.yaw) {
    this.root.visible = on && !p.seat;
    if (!this.root.visible) return;
    const s = this.st, yaw = turn + Math.PI, a = Math.sin(yaw), b = Math.cos(yaw), still = p.speed < 0.05;
    s.vz = still ? 0 : p.vel.x * a + p.vel.z * b;
    s.vx = still ? 0 : p.vel.x * b - p.vel.z * a;
    s.crouch = p.low;
    s.aim = p.away ? 0 : p.ads;
    s.hands = p.away || p.weapon.id === 'pistol' ? this.hands : undefined;
    this.root.position.copy(p.pos);
    this.root.rotation.y = yaw;
    this.body.tick(s, dt);
    this.body.pose(s);
    this.root.updateMatrixWorld(true);
  }
}
