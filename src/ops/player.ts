import * as THREE from 'three';
import { MOVING, SHADE, type Level } from './level';
import { Rig } from './rig';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const E = (x: number, y: number, z = 0) => new THREE.Euler(x, y, z, 'YXZ');
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Fixed kick pattern (yaw, pitch) in milliradians, so it can be learned and countered. */
const RECOIL: [number, number][] = [[1, 9], [2, 11], [-2, 12], [-4, 11], [-5, 9], [-3, 8], [2, 8], [5, 7], [7, 6], [6, 6], [2, 6], [-3, 6], [-7, 5], [-7, 5], [-3, 5], [3, 5], [6, 5], [4, 5]];
const SIGHT = V(0, 0.1105, 0.045);
const MAG = 30;
// reflector sight: the dot sits at infinity, so it only shows where the bore points
const PANE = new THREE.PlaneGeometry(0.034, 0.0345);
const GLASS = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec3 w, f; void main(){ vec4 p = modelMatrix * vec4( position, 1. ); w = p.xyz - cameraPosition; f = normalize( mat3( modelMatrix ) * vec3( 0., 0., 1. ) ); gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: 'varying vec3 w, f; void main(){ float a = acos( clamp( dot( normalize( w ), f ), -1., 1. ) ); float d = min( 1., 1. - smoothstep( .0026, .0042, a ) + .6 * ( 1. - smoothstep( .0005, .0018, abs( a - .024 ) ) ) ); gl_FragColor = vec4( vec3( 16., .25, .12 ) * d + vec3( .004, .007, .009 ), .06 + .94 * d ); }',
});

export interface Keys { f: number; r: number; lean: number; run: boolean; crouch: boolean; ads: boolean; fire: boolean }

export class Player {
  pos = V(0, 0, 1.1);
  eye = V();
  /** Where the camera looks: exactly what the mouse says, in the same frame. */
  yaw = 0;
  pitch = 0;
  hp = 100;
  ammo = MAG;
  reserve = 90;
  torch = false;
  ads = 0;
  noise = 0;
  gunQ = new THREE.Quaternion();
  gun = new THREE.Group();
  rig: Rig;
  probe = Array.from({ length: 6 }, () => V());
  spot = new THREE.SpotLight(0xf1f6ff, 0, 34, 0.40, 0.55, 2);
  onFire?: (muzzle: THREE.Vector3, dir: THREE.Vector3) => void;
  private mag: THREE.Object3D;
  /** Recoil still to be handed to the camera, and jolts that wear off by themselves. */
  private push = new THREE.Vector2();
  private jolt = 0;
  private vel = V();
  private crouch = 0;
  private lean = 0;
  private stride = 0;
  private cd = 0;
  private burst = 0;
  private sinceShot = 1;
  private kick = 0;
  private kickV = 0;
  private roll = 0;
  private reloadT = 0;
  private wall = 0;
  private shock = 0;
  private hurtT = 9;
  private t = 0;
  private sway = new THREE.Vector2();
  /** How far the gun runs ahead of the camera in a turn. */
  private lead = 0;
  private run = 0;
  private dead = 0;
  private latch = false;

  private level: Level;
  private snd: Sound;
  constructor(arms: THREE.Object3D, gun: THREE.Object3D, mag: THREE.Object3D, level: Level, snd: Sound) {
    this.level = level;
    this.snd = snd;
    this.rig = new Rig(arms);
    this.mag = mag;
    this.gun.add(gun, mag);
    const glass = new THREE.Mesh(PANE, GLASS);
    glass.position.copy(SIGHT);
    this.gun.add(glass);
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(1024, 1024);
    this.spot.shadow.camera.near = 0.25;
    this.spot.shadow.bias = -0.002;
    this.spot.shadow.autoUpdate = false;
    this.spot.shadow.camera.layers.set(SHADE);
    this.spot.shadow.camera.layers.enable(MOVING);
    this.spot.position.set(0.034, 0.05, 0.42);
    this.spot.target.position.set(0.02, 0.05, 8);
    this.gun.add(this.spot, this.spot.target);
  }

  look(dx: number, dy: number) {
    if (this.hp <= 0) return;
    const k = 1 - this.ads * 0.45;
    this.yaw -= dx * k;
    this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch + dy * k));
    this.sway.x += dx * k;
    this.sway.y += dy * k;
  }

  reload() {
    if (this.reloadT > 0 || this.ammo >= MAG + 1 || !this.reserve || this.hp <= 0) return;
    this.reloadT = 2.35;
    this.snd.reload();
  }

  hurt(d: number) {
    this.hp = Math.max(0, this.hp - d);
    this.hurtT = 0;
    this.shock = 1;
    this.roll += (Math.random() - 0.5) * 0.25;
    this.jolt += (Math.random() - 0.5) * 0.09;
    this.snd.hit();
  }

  update(k: Keys, cam: THREE.PerspectiveCamera, dt: number) {
    this.t += dt;
    const alive = this.hp > 0;
    this.hurtT += dt;
    if (alive && this.hurtT > 5) this.hp = Math.min(100, this.hp + dt * 14);
    this.shock *= Math.exp(-dt * 6);

    // ---- movement
    const run = k.run && k.f > 0 && !k.ads && !k.crouch && this.reloadT <= 0 && alive;
    this.run = damp(this.run, run ? 1 : 0, 8, dt);
    this.crouch = damp(this.crouch, k.crouch ? 1 : 0, 9, dt);
    this.lean = damp(this.lean, alive ? k.lean : 0, 8, dt);
    const sp = alive ? (run ? 4.5 : k.crouch ? 1.25 : k.ads ? 1.5 : 2.45) : 0;
    const w = V(-k.r, 0, k.f);
    if (w.lengthSq() > 1) w.normalize();
    w.multiplyScalar(sp).applyAxisAngle(V(0, 1), this.yaw);
    this.vel.x = damp(this.vel.x, w.x, 10, dt);
    this.vel.z = damp(this.vel.z, w.z, 10, dt);
    this.pos.addScaledVector(this.vel, dt);
    const h = 1.62 - this.crouch * 0.62;
    this.level.resolve(this.pos, 0.28, 0.28, h + 0.1);
    const v = Math.hypot(this.vel.x, this.vel.z);
    const s0 = Math.floor(this.stride);
    this.stride += (v * dt) / (run ? 1.15 : 0.78);
    this.noise = v > 3 ? 1 : v > 1.7 ? 0.35 : 0;
    if (Math.floor(this.stride) !== s0 && v > 0.4) this.snd.step(undefined, run ? 1.6 : k.crouch ? 0.35 : 1);

    this.ads = damp(this.ads, k.ads && alive && this.reloadT <= 0 && this.run < 0.4 ? 1 : 0, 11, dt);
    // the kick reaches the camera over a few frames, so it climbs instead of jumping
    const give = 1 - Math.exp(-dt * 30);
    this.yaw += this.push.x * give;
    this.pitch = Math.max(-1.25, this.pitch - this.push.y * give);
    this.push.multiplyScalar(1 - give);
    this.jolt *= Math.exp(-dt * 5);

    // ---- camera on the chest rig: steps, breath and a loose mount
    const ph = this.stride * Math.PI, mv = Math.min(1, v / 2.4), q = 1 - this.ads * 0.6;
    const br = Math.sin(this.t * 1.55);
    const jit = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 2.17 + o * 3) * 0.4;
    if (!alive) this.dead = Math.min(1, this.dead + dt * 1.5);
    const fall = this.dead * this.dead * (3 - 2 * this.dead);
    const side = V(-1, 0, 0).applyAxisAngle(V(0, 1), this.yaw);
    const lx = this.lean * 0.36;
    let ox = side.clone().multiplyScalar(lx + Math.sin(ph) * 0.022 * mv * q);
    const from = V(this.pos.x, h * 0.95, this.pos.z), od = ox.length();
    if (od > 0.05) { const b = this.level.raycast(from, ox.clone().normalize(), od + 0.2); if (b) ox = ox.normalize().multiplyScalar(Math.max(0, b.t - 0.2)); }
    this.eye.set(this.pos.x + ox.x, h - Math.abs(Math.cos(ph)) * (0.028 + 0.035 * this.run) * mv * q - Math.abs(this.lean) * 0.05 + br * 0.004, this.pos.z + ox.z);
    this.eye.y += (0.20 - this.eye.y) * fall;
    this.roll = damp(this.roll, 0, 6, dt);
    const cr = this.roll + this.lean * 0.13 + Math.sin(ph) * (0.007 + 0.012 * this.run) * mv * q + jit(1.1, 3) * 0.004 + fall * 1.25;
    const cq = new THREE.Quaternion().setFromEuler(E(
      (this.pitch + this.jolt) * (1 - fall) + Math.abs(Math.sin(ph)) * 0.012 * mv * q + jit(1.3, 0) * 0.0028 * q + jit(9, 1) * 0.0022 * mv * q - this.kick * 0.10 - fall * 0.10,
      this.yaw + Math.cos(ph) * 0.007 * mv * q + jit(0.9, 5) * 0.0028 * q, cr));
    cam.position.copy(this.eye);
    cam.quaternion.copy(cq).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), Math.PI));
    const fov = 86 - this.ads * 16 + this.run * 4;
    if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }

    // ---- weapon
    this.cd -= dt;
    this.sinceShot += dt;
    if (this.sinceShot > 0.32) this.burst = 0;
    this.kickV += (-this.kick * 420 - this.kickV * 26) * dt;
    this.kick += this.kickV * dt;
    this.sway.multiplyScalar(Math.exp(-dt * 11));
    const sx = Math.max(-0.16, Math.min(0.16, this.sway.x * 0.35)), sy = Math.max(-0.12, Math.min(0.12, this.sway.y * 0.35));
    const hip = 1 - this.ads, rl = this.reloadT > 0 ? Math.sin(Math.min(1, (2.35 - this.reloadT) / 0.4) * Math.PI / 2) * Math.min(1, this.reloadT / 0.35) : 0;
    const aimF = V(0, 0, 1).applyEuler(E(this.pitch, this.yaw));
    const near = this.level.raycast(this.eye, aimF, 0.95);
    this.wall = damp(this.wall, near && alive ? Math.min(1, (0.95 - near.t) / 0.45) : 0, 12, dt);
    const up = this.wall, rn = this.run;
    this.lead = sx * hip * 0.8;
    this.gunQ.setFromEuler(E(
      this.pitch + sy * hip * 0.8 - this.kick * (0.8 - this.ads * 0.42) + jit(1.4, 2) * 0.0035 * (1 - this.ads * 0.75) + Math.abs(Math.sin(ph)) * 0.010 * mv * hip - up * 1.05 + rn * 0.55 - rl * 0.32 + fall * 0.6,
      this.yaw - sx * hip * 0.8 + jit(1.05, 7) * 0.0035 * (1 - this.ads * 0.75) + Math.cos(ph) * 0.010 * mv * hip + rn * 0.85 + up * 0.15 + rl * 0.10,
      cr * 0.6 + this.ads * cr * 0.4 - sx * hip + rl * -0.42 - rn * 0.25 - hip * 0.05));
    const g = this.gun;
    g.quaternion.copy(this.gunQ);
    const off = V(-0.105, -0.185, 0.215).add(V(Math.cos(ph) * 0.010 * mv + sx * 0.10, -Math.abs(Math.sin(ph)) * 0.014 * mv + sy * 0.05 + br * 0.0025, 0)).add(V(0.05, -0.02, -0.06).multiplyScalar(rn)).add(V(0.03, -0.05, -0.12).multiplyScalar(up)).add(V(0.02, 0.055, 0.0).multiplyScalar(rl));
    off.z -= this.kick * 0.45;
    off.applyQuaternion(new THREE.Quaternion().setFromEuler(E(this.pitch * 0.85, this.yaw, cr))).add(this.eye);
    const line = V(0, 0, 1).applyQuaternion(this.gunQ).multiplyScalar(0.225 - this.kick * 0.35).add(this.eye).sub(SIGHT.clone().applyQuaternion(this.gunQ));
    g.position.copy(off).lerp(line, this.ads * this.ads * (3 - 2 * this.ads) * (1 - up));
    if (fall) g.position.y -= fall * 0.25;
    g.updateMatrixWorld(true);

    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) { const need = MAG + (this.ammo > 0 ? 1 : 0) - this.ammo, n = Math.min(need, this.reserve); this.ammo += n; this.reserve -= n; }
    }
    if (!k.fire) this.latch = false;
    if (k.fire && alive && this.cd <= 0 && this.reloadT <= 0 && this.run < 0.35 && up < 0.6) {
      if (this.ammo > 0) this.shoot();
      else if (!this.latch) { this.latch = true; this.snd.dry_(); this.reload(); }
    }
    this.pose(dt);
    this.level.probe(this.eye, this.probe);
    // the lamp stays in the scene when it is off: removing it would mean other shaders
    this.spot.intensity = this.torch && alive ? 42 : 0;
    this.spot.shadow.needsUpdate = this.spot.intensity > 0;
  }

  private shoot() {
    this.cd = 0.082;
    this.ammo--;
    const [ry, rp] = RECOIL[Math.min(this.burst, 6 + ((this.burst - 6) % 12 + 12) % 12)] ?? [0, 5];
    const c = (this.ads > 0.5 ? 0.62 : 1) * (1 - this.crouch * 0.25);
    this.push.x += ry * 0.001 * c;
    this.push.y += rp * 0.001 * c;
    this.kickV += 1.35;
    this.roll += (this.burst % 2 ? 1 : -1) * 0.006;
    this.burst++;
    this.sinceShot = 0;
    const m = this.gun.localToWorld(V(0, 0.045, 0.59));
    const f = V(0, 0, 1).applyQuaternion(this.gunQ);
    const o = this.gun.localToWorld(SIGHT.clone());
    // the bore is zeroed to the sight, so rounds land on the dot
    const hit = this.level.raycast(o, f, 60);
    const at = o.addScaledVector(f, Math.max(hit?.t ?? 60, 2));
    this.onFire?.(m, at.sub(m).normalize());
  }

  private pose(dt: number) {
    const r = this.rig;
    const bq = new THREE.Quaternion().setFromEuler(E(this.pitch * 0.8, this.yaw - this.lead * 0.6 - 0.42, 0));
    r.root.quaternion.copy(bq);
    r.root.position.copy(this.eye).add(V(0.0, -1.63, -0.13).applyQuaternion(bq));
    r.root.updateMatrixWorld(true);
    const inv = r.root.matrixWorld.clone().invert(), iq = bq.clone().invert();
    const gq = iq.multiply(this.gunQ), gp = this.gun.position.clone().applyMatrix4(inv);
    r.hand('R', gq, gp);
    // reload: hand drops with the magazine, returns with a fresh one, slaps it home
    let off: THREE.Vector3 | undefined, drop = 0;
    if (this.reloadT > 0) {
      const t = 2.35 - this.reloadT, S = THREE.MathUtils.smoothstep;
      const toMag = S(t, 0.10, 0.42) * (1 - S(t, 1.78, 2.2));
      const down = S(t, 0.45, 0.85) * (1 - S(t, 0.95, 1.38));
      off = V(0.005, -0.150, -0.172).multiplyScalar(toMag).add(V(0.10, -0.30, -0.06).multiplyScalar(down));
      drop = down;
      off.applyQuaternion(gq);
    }
    this.mag.position.set(0.10 * drop, -0.30 * drop, -0.06 * drop);
    r.hand('L', gq, gp, off);
    r.apply();
    void dt;
  }
}
