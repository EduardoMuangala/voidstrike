import * as THREE from 'three';
import { isPistol, works, type Moving } from './pistols';
import { ARSENAL, type GunId, type Weapon } from './arsenal';
import { MOVING, SHADE, type Level } from './level';
import { Digits, HOLDS, WAYS, type How, type Side } from './hands';
import { GRIP_AT, Rig, TAKE } from './rig';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const E = (x: number, y: number, z = 0) => new THREE.Euler(x, y, z, 'YXZ');
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const half = (deg: number) => Math.tan((deg * Math.PI) / 360);

/** Radians per count of the mouse at sensitivity 1: a full turn takes about 15 cm with an ordinary mouse. */
const COUNT = 0.00105;
/** Fixed kick pattern (yaw, pitch) in milliradians, so it can be learned and countered. */
const RECOIL: [number, number][] = [[1, 9], [2, 11], [-2, 12], [-4, 11], [-5, 9], [-3, 8], [2, 8], [5, 7], [7, 6], [6, 6], [2, 6], [-3, 6], [-7, 5], [-7, 5], [-3, 5], [3, 5], [6, 5], [4, 5]];
const SWAP = 0.62, BREATH = 4.5;
// reflector sight: the dot sits at infinity, so it only shows where the bore points
const PANE = new THREE.PlaneGeometry(0.034, 0.0345);
const GLASS = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec3 w, f; void main(){ vec4 p = modelMatrix * vec4( position, 1. ); w = p.xyz - cameraPosition; f = normalize( mat3( modelMatrix ) * vec3( 0., 0., 1. ) ); gl_Position = projectionMatrix * viewMatrix * p; }',
  // a holographic picture: a dot, a ring round it and four short strokes, always where the bore points
  fragmentShader: `varying vec3 w, f; void main(){ vec3 n = normalize( w ); float a = acos( clamp( dot( n, f ), -1., 1. ) ); vec3 x = normalize( cross( vec3( 0., 1., 0. ), f ) ), y = cross( f, x ); vec2 q = vec2( dot( n, x ), dot( n, y ) ), b = abs( q );
    float ring = 1. - smoothstep( .0006, .0019, abs( a - .022 ) ), tick = step( .0235, a ) * step( a, .031 ) * ( 1. - smoothstep( .0007, .0017, min( b.x, b.y ) ) ), d = min( 1., 1. - smoothstep( .0022, .0036, a ) + .75 * max( ring, tick ) );
    gl_FragColor = vec4( vec3( 16., .7, .18 ) * d + vec3( .004, .008, .012 ), .06 + .94 * d ); }`,
});

export interface Keys { f: number; r: number; lean: number; run: boolean; crouch: boolean; ads: boolean; fire: boolean }
export interface Gear { root: THREE.Object3D; mag: THREE.Object3D | null; /** Parts that move by themselves. */ moving?: Moving }
/** How the player likes to aim. */
export interface Taste { sens: number; aim: number; invert: boolean; fov: number }

/** Turns the screen of a telephone, which looks along -X, towards whoever holds it. */
const FACING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
export class Player {
  pos = V(0, 0, 1.1);
  eye = V();
  /** Where the camera looks: exactly what the mouse says, in the same frame. */
  yaw = 0;
  pitch = 0;
  hp = 100;
  torch = false;
  /** How much more a torch does when it is night. */
  lamp = 1;
  ads = 0;
  noise = 0;
  gunQ = new THREE.Quaternion();
  gun = new THREE.Group();
  rig: Rig;
  probe = Array.from({ length: 6 }, () => V());
  spot = new THREE.SpotLight(0xf1f6ff, 0, 34, 0.40, 0.55, 2);
  /** Carries the torch along with the gun without being a part of it: a light that comes and goes with the gun would have every shader of the place built anew. */
  beacon = new THREE.Group();
  taste: Taste = { sens: 1, aim: 1, invert: false, fov: 86 };
  /** One shot: where it leaves, and where every pellet goes. */
  onFire?: (w: Weapon, muzzle: THREE.Vector3, dirs: THREE.Vector3[]) => void;
  /** Both hands off the gun, which then hangs on its sling. */
  free = false;
  /** Where the free hands go, in the world. */
  reach: { L: THREE.Vector3; R: THREE.Vector3; /** How they take hold of it: both alike, or left and right. */ how?: How | [How, How] } | null = null;
  /** The gun is out of sight, under the shirt or on the back. */
  away = false;
  /** Neither walks nor turns. */
  busy = false;
  /** Pulls a body along. */
  /** How fast he can walk with what he carries, metres per second; 0 when nothing slows him. */
  load = 0;
  /** How much faster that goes in a hurry. */
  haste = 1.5;
  /** One hand is under a tray. That does not keep him from running, though it should. */
  tray = false;
  /** Health that comes back per second. */
  regen = 14;
  /** What he is told when he wants to go where there is nothing. */
  told: string | null = null;
  /** Nobody is after him at the moment. */
  safe = true;
  /** How far he is out of breath, 0..1. */
  puff = 0;
  /** Left arm winds up and throws. */
  toss = 0;
  /** Jolt of the whole picture from shots and blasts. */
  jar = 0;
  weapon: Weapon = ARSENAL.carbine;
  /** What can be drawn, first the main gun. */
  carry: GunId[] = ['carbine', 'pistol'];
  /** Not a gun on them. */
  bare = false;
  zoom = 0;
  /** Seconds of held breath left. */
  breath = BREATH;
  steady = false;
  /** Sits in something that moves: where the eyes are, which way it points, how it leans. */
  seat: { eye: THREE.Vector3; yaw: number; pitch: number; roll: number; q: THREE.Quaternion } | null = null;
  /** How much the mouse moved since the last frame. */
  turned = 0;
  private far: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private winded = 0;
  private gear: Partial<Record<GunId, Gear>>;
  stock: Record<string, { ammo: number; reserve: number }> = {};
  private next: GunId | null = null;
  private swapT = 0;
  private stow = 0;
  /** Recoil still to be handed to the camera, and jolts that wear off by themselves. */
  private push = new THREE.Vector2();
  private jolt = 0;
  vel = V();
  private crouch = 0;
  private lean = 0;
  private stride = 0;
  private cd = 0;
  private burst = 0;
  private sinceShot = 1;
  private kick = 0;
  private kickV = 0;
  /** The gun twists in the hand with every shot, and hangs back when he starts, stops or steps aside. */
  private twist = 0;
  private twistV = 0;
  private drag = new THREE.Vector2();
  private went = new THREE.Vector2();
  private roll = 0;
  /** On something that floats, 0..1. */
  sea = 0;
  private reloadT = 0;
  private wall = 0;
  private hurtT = 9;
  private t = 0;
  private sway = new THREE.Vector2();
  /** How far the gun runs ahead of the camera in a turn. */
  private lead = 0;
  private run = 0;
  private dead = 0;
  private latch = false;
  /** Shots so far, which is how far a cylinder has turned; and whether its empty cases have already dropped in this reload. */
  private spent = 0;
  private empty = 9;
  /** The empty cases of a cylinder fall out. */
  onDump: ((n: number) => void) | null = null;
  private tube = false;
  private drop = 0;
  private settled = false;
  /** Rivers here can be crossed: no bank keeps him out. */
  swims = false;
  /** Seconds until his clothes are dry again. */
  soaked = 0;
  /** Depth of the water one stands in. */
  wading = 0;
  private tossV = 0;
  private fov = 86;
  /** Somebody is being talked to, so the picture closes in on the two. */
  talks = false;
  private near = 0;
  private level: Level;
  private snd: Sound;

  constructor(arms: THREE.Object3D, gear: Partial<Record<GunId, Gear>>, level: Level, snd: Sound) {
    this.level = level;
    this.snd = snd;
    this.rig = new Rig(arms);
    this.digits = new Digits(arms);
    this.gear = gear;
    for (const k in gear) {
      const g = gear[k as GunId]!, w = ARSENAL[k as GunId];
      if (w.pane) { const glass = new THREE.Mesh(PANE, GLASS); glass.position.copy(w.pane.at); glass.scale.setScalar(w.pane.size); (g.moving?.slide ?? g.root).add(glass); }
      this.stock[k] = { ammo: w.size, reserve: w.reserve };
      this.gun.add(g.root);
    }
    this.spot.castShadow = true;
    this.spot.shadow.camera.near = 0.25;
    this.spot.shadow.bias = -0.002;
    this.spot.shadow.autoUpdate = false;
    this.spot.shadow.camera.layers.set(SHADE);
    this.spot.shadow.camera.layers.enable(MOVING);
    this.spot.position.set(0.034, 0.05, 0.42);
    this.spot.target.position.set(0.02, 0.05, 8);
    this.beacon.matrixAutoUpdate = false;
    this.beacon.add(this.spot, this.spot.target);
    this.show();
  }

  get ammo() { return this.stock[this.weapon.id].ammo; }
  set ammo(n: number) { this.stock[this.weapon.id].ammo = n; }
  get reserve() { return this.stock[this.weapon.id].reserve; }
  set reserve(n: number) { this.stock[this.weapon.id].reserve = n; }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  /** How far down he is, 0 upright, 1 crouching. */
  get low() { return this.crouch; }
  /** Looks through the telescope. */
  get scoped() { return this.weapon.scope && this.ads > 0.9 && this.reloadT <= 0 && this.hp > 0; }
  get magnification() { return this.weapon.zoom[Math.min(this.zoom, this.weapon.zoom.length - 1)]; }
  get reloading() { return this.reloadT > 0; }

  /** Takes these guns along, the first one in hand. */
  outfit(ids: GunId[], part: number) {
    this.bare = false;
    this.carry = ids;
    for (const k in this.stock) { const w = ARSENAL[k as GunId]; this.stock[k] = { ammo: w.size, reserve: Math.round((w.reserve * part) / w.size) * w.size }; }
    this.weapon = ARSENAL[ids[0]];
    this.show();
  }
  private show() { for (const k in this.gear) this.gear[k as GunId]!.root.visible = k === this.weapon.id && !(this.away && this.stow > 0.92); }
  /** Puts down everything that shoots, and says what it was. */
  disarm() { const was = { carry: this.carry, stock: structuredClone(this.stock) }; this.bare = this.away = true; this.reloadT = 0; this.next = null; this.carry = []; this.show(); return was; }
  /** Takes up guns again, with what is left in them. */
  arm(carry: GunId[], stock?: Record<string, { ammo: number; reserve: number }>) { this.bare = false; this.carry = carry; if (stock) Object.assign(this.stock, structuredClone(stock)); this.weapon = ARSENAL[carry[0]]; this.next = null; this.show(); }
  /** Hides the gun, or takes it out again. */
  hide(on = !this.away) { if (this.bare || this.free || this.hp <= 0 || on === this.away) return; this.away = on; this.reloadT = 0; if (on) this.snd.rustle(); else this.snd.rack(); }
  /** Draws another gun. */
  draw(id?: GunId) {
    if (this.bare) return;
    const to = id ?? this.carry[(this.carry.indexOf(this.next ?? this.weapon.id) + 1) % this.carry.length];
    if (this.away && !this.free && this.hp > 0) { this.hide(false); if (!to || to === this.weapon.id) return; }
    if (!to || to === (this.next ?? this.weapon.id) || this.free || this.hp <= 0) return;
    this.reloadT = 0;
    this.next = to;
    // changing one's mind while the last gun comes up turns the movement round
    if (this.swapT <= 0) this.swapT = SWAP; else if (this.swapT <= SWAP / 2) this.swapT = SWAP - this.swapT;
    this.snd.rack();
  }
  /** The wheel: enlargement while aiming, otherwise the other gun. */
  wheel(up: boolean, round = false) {
    if (this.ads < 0.5) { this.draw(); return; }
    const n = this.weapon.zoom.length, z = round ? (this.zoom + 1) % n : Math.max(0, Math.min(n - 1, this.zoom + (up ? 1 : -1)));
    if (z !== this.zoom) { this.zoom = z; this.snd.click(0, 3400, 0.25); }
  }

  /** Counts from the mouse. The same movement of the hand covers the same part of the picture at any enlargement. */
  look(dx: number, dy: number) {
    if (this.hp <= 0 || this.busy) return;
    const q = this.taste, k = COUNT * q.sens * (1 + (q.aim - 1) * this.ads) * (half(this.fov) / half(q.fov)), y = dy * k * (q.invert ? -1 : 1);
    this.yaw -= dx * k;
    this.turned += Math.abs(dx) + Math.abs(dy);
    this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch + y));
    this.sway.x += dx * k;
    this.sway.y += y;
  }

  private rungs: { path: THREE.Vector3[]; len: number; at: number; k: number } | null = null;
  /** Hands on a ladder. */
  get climbing() { return !!this.rungs; }
  /** Up or down a ladder: to its foot, along it, and off at the other end. */
  climb(from: THREE.Vector3, to: THREE.Vector3, x: number, z: number) {
    const path = [from.clone(), V(x, from.y, z), V(x, to.y, z), to.clone()];
    this.vel.set(0, 0, 0);
    this.rungs = { path, len: path.slice(1).reduce((l, p, i) => l + p.distanceTo(path[i]), 0), at: 0, k: 0 };
  }
  /** Off the ground: how fast he rises, and where he left it. */
  private air: { v: number; y: number } | null = null;
  /** On his way over something, or through a window. */
  private over: { a: THREE.Vector3; b: THREE.Vector3; top: number; t: number; T: number; edge: THREE.Vector3; side: THREE.Vector3 } | null = null;
  get vaulting() { return !!this.over; }
  get aloft() { return !!this.air; }
  private get nimble() { return this.hp > 0 && !this.busy && !this.load && !this.tray && !this.free && !this.seat && !this.rungs && !this.over && !this.air && !this.talks && this.wading < 0.5 && this.drop < 1; }
  /** Something in front that he can get over, up on or through: where he comes down, and how high it is. */
  ledge(): { to: THREE.Vector3; top: number; d: number } | null {
    if (!this.nimble) return null;
    const l = this.level, y0 = this.pos.y, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), p = V(), at = (d: number) => [this.pos.x + fx * d, this.pos.z + fz * d] as const;
    const free = (d: number, a: number, b: number, r: number) => { const [x, z] = at(d); p.set(x, 0, z); l.resolve(p, r, a, b); return Math.hypot(p.x - x, p.z - z) < 1e-3; };
    let d0 = 0;
    for (const d of [0.3, 0.45, 0.6, 0.75, 0.9]) if (!free(d, y0 + 0.43, y0 + 1.0, 0.2) || l.ground(...at(d)) > y0 + 0.43) { d0 = d; break; }
    if (!d0) return null;
    for (let h = 0.45; h <= 1.46; h += 0.05) {
      if (!free(d0, y0 + h + 0.05, y0 + h + 0.95, 0.16) || l.ground(...at(d0)) > y0 + h + 0.05) continue;
      for (let d = 0.12; d < d0 + 1.95; d += 0.12) {
        const [x, z] = at(d), g = l.ground(x, z);
        if (l.outside(x, z) || l.verge(x, z, 0.3, y0) || !free(d, y0 + h + 0.05, y0 + h + 0.95, 0.16) || g > y0 + h + 0.12) break;
        if (d < d0 + 0.42 || g < y0 - 2.6 || (l.data.water !== undefined && g < l.data.water - 0.35) || !free(d, g + 0.43, g + 1.68, 0.29)) continue;
        if (l.limits) { p.set(x, g, z); l.limits.hold(p, 0.32); if (Math.hypot(p.x - x, p.z - z) > 0.01) break; }
        // and there has to be a way on from there
        { let on = false; for (let i = 0; i < 8 && !on; i++) { on = true; for (const e of [0.35, 0.7, 1.05]) { const u = x + Math.sin(i * 0.785) * e, v = z + Math.cos(i * 0.785) * e; p.set(u, 0, v); l.resolve(p, 0.28, g + 0.43, g + 1.68); if (Math.hypot(p.x - u, p.z - v) > 1e-3 || Math.hypot(u - this.pos.x, v - this.pos.z) < 0.6) { on = false; break; } } } if (!on) continue; }
        // up a step that he could walk is not worth it
        if (g > y0 - 0.1 && g < y0 + 0.43 && h < 0.46 && free(d0, y0 + 0.5, y0 + 1.6, 0.28)) return null;
        return { to: V(x, g, z), top: h, d: d0 };
      }
    }
    return null;
  }
  /** Over what is in front, or simply up in the air. */
  leap(): 'over' | 'up' | null {
    if (!this.nimble) return null;
    const q = this.ledge(), run = this.run;
    if (q) {
      const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), T = (0.58 + q.top * 0.32) * (1 - 0.22 * run);
      this.over = { a: this.pos.clone(), b: q.to, top: this.pos.y + q.top, t: 0, T, edge: this.pos.clone().addScaledVector(f, q.d + 0.12).setY(this.pos.y + q.top + 0.04), side: V(f.z, 0, -f.x) };
      this.vel.set(0, 0, 0);
      this.reloadT = 0;
      this.snd.rustle();
      this.puff = Math.min(1, this.puff + 0.08);
      return 'over';
    }
    this.air = { v: 3.55, y: this.pos.y };
    this.puff = Math.min(1, this.puff + 0.06);
    this.snd.rustle();
    return 'up';
  }
  private vaults(dt: number) {
    const o = this.over!, was = o.t;
    o.t = Math.min(1, o.t + dt / o.T);
    const k = o.t, e = k * k * (3 - 2 * k), S = THREE.MathUtils.smoothstep;
    this.pos.x = o.a.x + (o.b.x - o.a.x) * e;
    this.pos.z = o.a.z + (o.b.z - o.a.z) * e;
    // crouched, his eye passes a good half metre above what he climbs over
    const peak = Math.max(o.top - 0.40, o.a.y, o.b.y), up = o.a.y + (peak - o.a.y) * S(k, 0.02, 0.46);
    this.pos.y = k < 0.56 ? up : peak + (o.b.y - peak) * S(k, 0.56, 1) ;
    this.crouch = damp(this.crouch, k < 0.72 ? 1 : 0, 13, dt);
    this.roll += Math.sin(k * Math.PI) * 0.0035;
    this.noise = 0.5;
    if (was < 0.3 && k >= 0.3) this.snd.step(undefined, 0.8);
    this.reach = k < 0.6 ? { L: o.edge.clone().addScaledVector(o.side, 0.21), R: o.edge.clone().addScaledVector(o.side, -0.21), how: 'easy' } : null;
    if (k >= 1) { this.pos.copy(o.b); this.over = null; this.reach = null; this.settled = false; this.snd.thud(this.pos); this.rock(0.10); }
  }
  private climbs(dt: number) {
    const r = this.rungs!;
    this.noise = 0.2;
    r.at += dt * 1.75;
    if (Math.floor(r.at / 0.36) !== r.k) { r.k = Math.floor(r.at / 0.36); this.snd.click(0, 900 + (r.k % 2) * 160, 0.16); }
    let l = r.at;
    for (let i = 1; i < r.path.length; i++) {
      const a = r.path[i - 1], b = r.path[i], d = a.distanceTo(b);
      if (l <= d || i === r.path.length - 1) { this.pos.copy(a).lerp(b, d > 1e-6 ? Math.min(1, l / d) : 1); break; }
      l -= d;
    }
    if (r.at >= r.len) { this.pos.copy(r.path.at(-1)!); this.rungs = null; this.settled = false; }
  }
  /** Moves to a place and turns, a little every frame. */
  glide(p: THREE.Vector3, yaw: number, dt: number) {
    const k = 1 - Math.exp(-dt * 11);
    this.pos.x += (p.x - this.pos.x) * k;
    this.pos.z += (p.z - this.pos.z) * k;
    this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * k;
    this.pitch += (0.12 - this.pitch) * k;
  }
  /** Turns the eyes gently to a place. */
  regard(p: THREE.Vector3, dt: number) {
    const x = p.x - this.eye.x, z = p.z - this.eye.z, yaw = Math.atan2(x, z), k = 1 - Math.exp(-dt * 6);
    this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * k;
    this.pitch += (Math.max(-0.7, Math.min(0.7, Math.atan2(this.eye.y - p.y, Math.hypot(x, z)))) - this.pitch) * k;
  }

  reload() {
    const w = this.weapon;
    if (this.free || this.away || this.swapT > 0 || this.reloadT > 0 || this.ammo >= w.size + (w.single || w.drum ? 0 : 1) || !this.reserve || this.hp <= 0) return;
    this.reloadT = w.reload;
    if (w.single) this.snd.click(0.12, 1500, 0.7); else if (w.drum) { this.snd.drum(w.reload); this.empty = 0; } else this.snd.reload(w.reload / 2.35);
  }

  hurt(d: number, loud = true) {
    this.hp = Math.max(0, this.hp - d);
    this.hurtT = 0;
    if (!loud) return;
    this.jar = Math.min(1.6, this.jar + 0.9);
    this.roll += (Math.random() - 0.5) * 0.30;
    this.jolt += (Math.random() - 0.5) * 0.12;
    this.snd.hit();
  }
  /** A pressure wave from something that went off. */
  rock(k: number) { this.jar = Math.min(2.4, this.jar + k * 2.4); this.roll += (Math.random() - 0.5) * 0.35 * k; this.jolt += (Math.random() - 0.3) * 0.20 * k; }

  private trail: THREE.Vector3[] = [];
  private wedged = 0;
  /** Nobody is to be lost in a crack between two things: whoever pushes and cannot move to any side is put back where he last walked freely. */
  private wedge(push: boolean, moved: number, dt: number) {
    const last = this.trail[this.trail.length - 1], l = this.level;
    if (moved > 0.01 && (!last || Math.hypot(last.x - this.pos.x, last.z - this.pos.z) > 1) && l.free(this.pos.x, this.pos.z)) { this.trail.push(this.pos.clone()); if (this.trail.length > 8) this.trail.shift(); }
    this.wedged = push && moved < 0.2 * dt ? this.wedged + dt : Math.max(0, this.wedged - dt * 0.5);
    if (this.wedged < 2.2) return;
    this.wedged = 0;
    const h = this.pos.y + 1.1;
    for (let i = 0; i < 12; i++) {
      const q = this.pos.clone(), a = (i * Math.PI) / 6;
      for (let n = 0; n < 8; n++) { const x = q.x, z = q.z; q.x += Math.sin(a) * 0.08; q.z += Math.cos(a) * 0.08; l.resolve(q, 0.28, this.pos.y + 0.42, h, this.swims); l.tread(q, x, z, this.pos.y, !this.swims); }
      if (Math.hypot(q.x - this.pos.x, q.z - this.pos.z) > 0.3) return;
    }
    for (let i = this.trail.length - 1; i >= 0; i--) { const q = this.trail[i], d = Math.hypot(q.x - this.pos.x, q.z - this.pos.z); if (d > 0.5 && d < 9 && Math.abs(q.y - this.pos.y) < 2.5) { this.pos.copy(q); this.vel.set(0, 0, 0); this.trail.length = i; l.climbed(this.pos); return; } }
  }
  update(k: Keys, cam: THREE.PerspectiveCamera, dt: number) {
    const w = this.weapon, alive = this.hp > 0;
    this.t += dt;
    this.grabT = Math.max(0, this.grabT - dt);
    this.hurtT += dt;
    if (alive && this.hurtT > (this.safe ? 3.5 : 8)) this.hp = Math.min(100, this.hp + dt * this.regen * (this.safe ? 1 : 0.35));

    // ---- movement
    this.stow = damp(this.stow, this.free || this.away || this.over ? 1 : 0, this.over ? 16 : 9, dt);
    this.show();
    const aiming = k.ads && alive && !this.free && !this.away && this.reloadT <= 0 && this.swapT <= 0;
    const run = k.run && k.f > 0 && !k.ads && !k.crouch && this.reloadT <= 0 && alive && (!this.free || this.tray || this.load > 0);
    this.run = damp(this.run, run ? 1 : 0, 8, dt);
    // some twelve seconds of running take his breath away, and about as long brings it back
    this.puff = Math.max(0, Math.min(1, this.puff + dt * (run && this.speed > 3 ? 1 / (this.load ? 7 : 12) : this.rungs ? 1 / 14 : -1 / (this.speed > 1 ? 15 : 9))));
    this.crouch = damp(this.crouch, k.crouch ? 1 : 0, 9, dt);
    this.lean = damp(this.lean, alive ? k.lean : 0, 8, dt);
    const h = 1.62 - this.crouch * 0.62, seat = this.seat;
    let v = 0;
    if (this.rungs) this.climbs(dt);
    else if (this.over) this.vaults(dt);
    else if (seat) { this.vel.set(0, 0, 0); this.noise = this.wading = this.drop = 0; this.settled = false; } else {
    const sp = (alive && !this.busy ? (this.load ? this.load * (run ? this.haste : 1) : run ? 4.5 : k.crouch ? 1.25 : k.ads ? 1.5 : 2.45) : 0) * (1 - Math.min(0.55, this.wading * 0.9));
    const go = V(-k.r, 0, k.f), v0 = Math.hypot(this.vel.x, this.vel.z) + 0.3;
    if (go.lengthSq() > 1) go.normalize();
    go.multiplyScalar(sp).applyAxisAngle(V(0, 1), this.yaw);
    // it takes a few steps to get up to speed, and one to stop
    const pick = run && go.length() > v0 ? 4.5 : 10;
    this.vel.x = damp(this.vel.x, go.x, pick, dt);
    this.vel.z = damp(this.vel.z, go.z, pick, dt);
    const ax = this.pos.x, az = this.pos.z;
    this.pos.addScaledVector(this.vel, dt);
    // who crawls fits through where the wall has given way
    this.level.resolve(this.pos, 0.28, this.pos.y + 0.42, this.pos.y + h + 0.1 - 0.24 * this.crouch, this.swims);
    // here the mission ends, whatever lies beyond
    const wall = this.level.limits;
    if (wall) {
      const held = wall.hold(this.pos, 0.32);
      // where the edge of the mission meets a fence, the fence has the last word
      if (held) this.level.resolve(this.pos, 0.28, this.pos.y + 0.42, this.pos.y + h + 0.1 - 0.24 * this.crouch, this.swims);
      this.told = wall.lean(held && go.lengthSq() > 0.5, dt) ?? this.told;
    }
    const floor = this.level.tread(this.pos, ax, az, this.pos.y, !this.swims);
    if (this.air) {
      // no farther than where he could have walked
      const sea = this.level.data.water;
      if (this.level.verge(this.pos.x, this.pos.z, 0.28, this.air.y) || (sea !== undefined && this.level.ground(this.pos.x, this.pos.z) < sea - 0.35 && this.level.ground(ax, az) > sea - 0.35)) { this.pos.x = ax; this.pos.z = az; this.vel.x = this.vel.z = 0; }
      this.air.v -= 9.8 * dt;
      this.pos.y += this.air.v * dt;
      if (this.air.v < 0 && this.pos.y <= floor + 0.01) { const hard = -this.air.v; this.pos.y = floor; this.air = null; this.drop = 0; this.snd.step(undefined, 1.5); this.rock(Math.min(0.4, hard * 0.035)); this.noise = 0.6; }
    }
    // steps are taken softly; from an edge one falls
    else if (floor < this.pos.y - 0.45) { this.drop = Math.min(9, this.drop + 9.8 * dt); this.pos.y = Math.max(floor, this.pos.y - this.drop * dt); }
    else { if (this.drop > 3) { this.rock(Math.min(0.6, this.drop * 0.07)); this.snd.thud(this.pos); } this.drop = 0; this.pos.y = this.settled ? damp(this.pos.y, floor, 14, dt) : floor; }
    this.settled = true;
    if (!this.air) this.wedge(go.lengthSq() > 0.5, Math.hypot(this.pos.x - ax, this.pos.z - az), dt);
    // inside a hull it is dry, though the sea stands higher outside
    this.wading = this.level.under(this.pos.x, this.pos.z, this.pos.y) ? 0 : this.level.wet(this.pos.x, this.pos.z);
    if (this.wading > 0.75) this.soaked = 80; else if (this.soaked > 0) this.soaked = Math.max(0, this.soaked - dt);
    // both arms are needed in deep water, and the gun stays on his back
    if (this.wading > 0.85 && !this.away && !this.bare) this.hide(true);
    v = Math.hypot(this.vel.x, this.vel.z);
    const s0 = Math.floor(this.stride);
    this.stride += (v * dt) / (run ? (this.load ? 1.15 : 1.52) : k.crouch ? 0.80 : 0.98);
    this.noise = this.air ? 0.2 : v > 3 ? 1 : v > 1.7 ? 0.35 : 0;
    if (Math.floor(this.stride) !== s0 && v > 0.4 && !this.air) this.snd.step(undefined, run ? 1.6 : k.crouch ? 0.35 : 1);
    }

    this.ads = damp(this.ads, aiming && this.run < 0.4 ? 1 : 0, w.scope ? 8.5 : w.dart ? (w.drum ? 11 : w.id === 'pistol' ? 14 : 12) : 11, dt);
    if (this.ads < 0.05 && !k.ads) this.zoom = 0;
    // Shift while aiming holds the breath, for as long as there is air
    const hold = k.run && this.ads > 0.7 && this.winded <= 0 && alive;
    if (hold && !this.steady) this.snd.breath(true);
    if (!hold && this.steady) this.snd.breath(false);
    this.steady = hold;
    if (hold) { if ((this.breath -= dt) <= 0) { this.winded = 2.5; this.breath = 0; } } else { this.winded -= dt; if (this.winded <= 0) this.breath = Math.min(BREATH, this.breath + dt * 1.6); }
    const calm = hold ? 0.10 : this.winded > 0 ? 1.8 : 1;

    // the kick reaches the camera over a few frames, so it climbs instead of jumping
    const give = 1 - Math.exp(-dt * 34);
    this.yaw += this.push.x * give;
    this.pitch = Math.max(-1.25, this.pitch - this.push.y * give);
    this.push.multiplyScalar(1 - give);
    this.jolt *= Math.exp(-dt * 5);
    this.jar *= Math.exp(-dt * 10);

    // ---- camera on the chest rig: steps, breath and a loose mount
    const ph = this.stride * Math.PI, mv = Math.min(1, v / 2.4), q = 1 - this.ads * 0.6;
    const br = Math.sin(this.t * 1.55);
    const jit = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 2.17 + o * 3) * 0.4;
    // the mount rattles: fast, uneven and gone in a tenth of a second
    const jr = this.jar * (this.scoped ? 0.35 : 1), rat = (f: number, o: number) => jr * (Math.sin(this.t * f + o) + 0.6 * Math.sin(this.t * f * 1.63 + o * 2.1));
    if (!alive) this.dead = Math.min(1, this.dead + dt * 1.5);
    const fall = this.dead * this.dead * (3 - 2 * this.dead);
    const side = V(-1, 0, 0).applyAxisAngle(V(0, 1), this.yaw);
    const lx = this.lean * 0.36;
    let ox = side.clone().multiplyScalar(lx + Math.sin(ph) * 0.016 * mv * q + rat(83, 1) * 0.004);
    const from = V(this.pos.x, this.pos.y + h * 0.95, this.pos.z), od = ox.length();
    if (od > 0.05) { const b = this.level.raycast(from, ox.clone().normalize(), od + 0.2); if (b) ox = ox.normalize().multiplyScalar(Math.max(0, b.t - 0.2)); }
    this.eye.set(this.pos.x + ox.x, this.pos.y + h - Math.abs(Math.cos(ph)) * (0.021 + 0.012 * this.run) * mv * q - Math.abs(this.lean) * 0.05 + br * 0.004 + rat(97, 2) * 0.005, this.pos.z + ox.z);
    // the water never closes over his head
    if (this.wading > 0.4) this.eye.y = Math.max(this.eye.y, this.pos.y + this.wading + 0.17 + Math.sin(this.stride * 1.6) * 0.02);
    if (seat) this.eye.copy(seat.eye).add(V(rat(83, 1) * 0.006, br * 0.002 + rat(97, 2) * 0.007 - fall * 0.25, 0));
    else this.eye.y += (this.pos.y + 0.20 - this.eye.y) * fall;
    this.roll = damp(this.roll, 0, 6, dt);
    const cr = (seat?.roll ?? 0) + this.sea * (Math.sin(this.t * 0.83) * 0.011 + Math.sin(this.t * 0.37 + 1) * 0.008) + this.roll + this.lean * 0.13 + Math.sin(ph) * (0.0050 + 0.0035 * this.run) * mv * q + jit(1.1, 3) * 0.004 + rat(71, 4) * 0.011 + fall * 1.25;
    const cq = new THREE.Quaternion().setFromEuler(E(
      (this.pitch + this.jolt) * (1 - fall) + (seat?.pitch ?? 0) + Math.abs(Math.sin(ph)) * 0.0065 * mv * q + jit(1.3, 0) * 0.0028 * q + jit(9, 1) * 0.0022 * mv * q - this.kick * 0.13 + rat(89, 0) * 0.0095 - fall * 0.10,
      this.yaw + Math.cos(ph) * 0.0045 * mv * q + jit(0.9, 5) * 0.0028 * q + rat(79, 3) * 0.0085, cr));

    // ---- weapon
    this.cd -= dt;
    this.sinceShot += dt;
    if (this.sinceShot > 0.32) this.burst = 0;
    this.kickV += (-this.kick * 420 - this.kickV * 26) * dt;
    this.kick += this.kickV * dt;
    this.twistV += (-this.twist * 330 - this.twistV * 17) * dt;
    this.twist += this.twistV * dt;
    {
      // in the frame of the eyes: how hard he is being pushed along
      const a = Math.sin(this.yaw), b = Math.cos(this.yaw), f = this.vel.x * a + this.vel.z * b, s = this.vel.x * b - this.vel.z * a, d = Math.max(dt, 1e-3), cap = (n: number) => Math.max(-1, Math.min(1, n / 22));
      this.drag.x = damp(this.drag.x, cap((s - this.went.x) / d), 9, dt);
      this.drag.y = damp(this.drag.y, cap((f - this.went.y) / d), 9, dt);
      this.went.set(s, f);
    }
    this.sway.multiplyScalar(Math.exp(-dt * 11));
    if (this.swapT > 0) {
      const b = this.swapT;
      this.swapT -= dt;
      if (b > SWAP / 2 && this.swapT <= SWAP / 2 && this.next) { this.weapon = ARSENAL[this.next]; this.next = null; this.zoom = 0; this.show(); }
    }
    const sw = this.swapT > 0 ? Math.sin((this.swapT / SWAP) * Math.PI) : 0, low = Math.max(this.stow, sw);
    this.toss = Math.max(0, this.toss - dt);
    this.tossV = damp(this.tossV, this.toss > 0 ? 1 : 0, 16, dt);
    // the gun trails a little in a turn, and never runs into a stop
    const sx = 0.16 * Math.tanh((this.sway.x * 0.55) / 0.16), sy = 0.12 * Math.tanh((this.sway.y * 0.55) / 0.12);
    const R = w.reload, hip = 1 - this.ads, rl = this.reloadT > 0 ? Math.sin(Math.min(1, (R - this.reloadT) / (w.single ? 0.2 : 0.4)) * Math.PI / 2) * (w.single ? 1 : Math.min(1, this.reloadT / 0.35)) : 0;
    const aimF = V(0, 0, 1).applyEuler(E(this.pitch, this.yaw));
    const near = this.level.raycast(this.eye, aimF, 0.95);
    this.wall = damp(this.wall, near && alive ? Math.min(1, (0.95 - near.t) / 0.45) : 0, 12, dt);
    const up = this.wall * (1 - this.stow), rn = this.run, drift = 0.0035 * (1 - this.ads * (w.scope ? 0.45 : 0.75)) * (this.ads > 0.5 ? calm : 1);
    this.lead = sx * hip * 0.8;
    this.gunQ.setFromEuler(E(
      this.pitch + sy * hip * 0.8 - this.kick * (0.8 - this.ads * 0.42) + jit(1.4, 2) * drift + Math.abs(Math.sin(ph)) * 0.010 * mv * hip - up * 1.05 + rn * 0.55 - rl * 0.32 + fall * 0.6 + low * 0.95 - rn * 0.33,
      this.yaw - sx * hip * 0.8 + jit(1.05, 7) * drift + Math.cos(ph) * 0.010 * mv * (hip + (w.scope ? 0.25 : 0)) + rn * 0.45 + up * 0.15 + rl * 0.10,
      cr * 0.6 + this.ads * cr * 0.4 - sx * hip + rl * -0.42 - rn * 0.25 - hip * 0.05 + this.tossV * 0.35 + this.twist + this.drag.x * 0.16 * (0.35 + 0.65 * hip)));
    const g = this.gun;
    g.quaternion.copy(this.gunQ);
    const off = V(-0.105, -0.185, 0.215).add(w.hip).add(V(Math.cos(ph) * 0.010 * mv + sx * 0.10, -Math.abs(Math.sin(ph)) * 0.014 * mv + sy * 0.05 + br * 0.0025, 0)).add(V(0.05, -0.02, -0.06).multiplyScalar(rn)).add(V(0.03, -0.05, -0.12).multiplyScalar(up)).add(V(0.02, 0.055, 0.0).multiplyScalar(rl)).add(V(0.03, -0.36, -0.10).multiplyScalar(low)).add(V(-0.02, -0.03, -0.05).multiplyScalar(this.tossV));
    off.z -= this.kick * 0.60 + this.drag.y * 0.030;
    off.x -= this.drag.x * 0.026;
    off.y -= Math.abs(this.drag.y) * 0.010;
    off.applyQuaternion(new THREE.Quaternion().setFromEuler(E(this.pitch * 0.85, this.yaw, cr))).add(this.eye);
    const line = V(0, 0, 1).applyQuaternion(this.gunQ).multiplyScalar(w.relief - this.kick * 0.45).add(this.eye).sub(w.sight.clone().applyQuaternion(this.gunQ));
    g.position.copy(off).lerp(line, this.ads * this.ads * (3 - 2 * this.ads) * (1 - up));
    if (fall) g.position.y -= fall * 0.25;
    g.updateMatrixWorld(true);

    // through the telescope the picture is what the gun points at
    const tube = this.scoped;
    if (tube !== this.tube) { this.tube = tube; this.gun.traverse((o) => { if (o !== this.gun && (o as THREE.Mesh).isMesh) o.visible = !tube; }); }
    // his hands are always in the picture: on the gun, on what he carries, or open in front of him
    this.rig.root.visible = !tube;
    cam.position.copy(this.eye);
    cam.quaternion.copy(tube ? this.gunQ : cq).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), Math.PI));
    const z = this.magnification, close = (this.near += ((this.talks ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 3.2))), wide = (this.taste.fov + this.run * 2.5) * (1 - 0.42 * close), narrow = (Math.atan(half(this.taste.fov) / (w.scope && !tube ? 1.25 : z)) * 360) / Math.PI, a = this.ads * this.ads * (3 - 2 * this.ads);
    const want = wide + (narrow - wide) * a;
    this.fov = tube || Math.abs(this.fov - want) > 25 ? want : damp(this.fov, want, 22, dt);
    const fov = this.fov + (tube ? 0 : Math.min(1.2, this.jar) * 2.6);
    if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }

    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (w.single && k.fire && this.ammo > 0) this.reloadT = 0;
      else if (this.reloadT <= 0) {
        const need = w.single ? 1 : w.size + (this.ammo > 0 && !w.drum ? 1 : 0) - this.ammo, n = Math.min(need, this.reserve);
        this.ammo += n;
        this.reserve -= n;
        if (w.single && this.ammo < w.size && this.reserve) { this.reloadT = w.reload; this.snd.click(0.12, 1500, 0.7); }
      }
    }
    if (!k.fire) this.latch = false;
    if (k.fire && alive && this.cd <= 0 && this.reloadT <= 0 && this.swapT <= 0 && this.toss <= 0 && this.run < 0.35 && up < 0.6 && this.stow < 0.25 && !(this.latch && !w.auto)) {
      if (this.ammo > 0) { this.latch = true; this.shoot(); }
      else if (!this.latch) { this.latch = true; this.snd.dry_(); this.reload(); }
    }
    this.pose();
    this.level.probe(this.eye, this.probe);
    // the lamp stays in the scene when it is off: removing it would mean other shaders
    const b = this.far, s = this.spot;
    s.intensity = this.torch && alive ? (b ? 360 : 42 * this.lamp) : 0;
    s.distance = b ? 90 : 34;
    s.angle = b ? 0.62 : 0.40;
    s.shadow.intensity = b ? 0 : 1;
    if (b) { s.position.copy(g.worldToLocal(b.at.clone())); s.target.position.copy(g.worldToLocal(b.to.clone())); } else { s.position.set(0.034, 0.05, 0.42); s.target.position.set(0.02, 0.05, 8); }
    s.shadow.needsUpdate = s.intensity > 0 && !b;
    this.beacon.matrix.copy(g.matrixWorld); this.beacon.updateMatrixWorld(true);
    this.turned = 0;
  }

  /** The torch becomes the headlights of a car, or a torch again. */
  beam(b: { at: THREE.Vector3; to: THREE.Vector3 } | null) { this.far = b; }

  private deep = 12;
  /** The same for the eye: things near and far pass by in a turn, and the dot glides from one to the other. */
  aims(dt: number) {
    const f = V(0, 0, 1).applyQuaternion(this.gunQ), o = this.gun.localToWorld(this.weapon.sight.clone()), d = Math.max(this.level.raycast(o, f, 40)?.t ?? 40, 2);
    // as angles, because that is how the eye sees it
    this.deep = 1 / damp(1 / this.deep, 1 / d, 15, dt);
    return o.addScaledVector(f, this.deep);
  }
  /** Where the gun points at right now. */
  target(far = 60) {
    const f = V(0, 0, 1).applyQuaternion(this.gunQ), o = this.gun.localToWorld(this.weapon.sight.clone()), hit = this.level.raycast(o, f, far);
    // the bore is zeroed to the sight, so rounds land on the dot
    return o.addScaledVector(f, Math.max(hit?.t ?? far, 2));
  }

  private shoot() {
    const w = this.weapon;
    this.cd = w.gap;
    this.ammo--;
    const [ry, rp] = w.auto ? RECOIL[Math.min(this.burst, 6 + ((this.burst - 6) % 12 + 12) % 12)] ?? [0, 5] : [(Math.random() - 0.5) * 5, 10];
    const c = (this.ads > 0.5 ? 0.72 : 1) * (1 - this.crouch * 0.22) * w.climb * (this.scoped ? 1 / Math.sqrt(this.magnification) : 1);
    this.push.x += ry * 0.001 * c;
    this.push.y += rp * 0.001 * c;
    this.kickV += w.kick;
    this.twistV += (Math.random() < 0.7 ? 1 : -1) * (1.1 + Math.random() * 1.1) * Math.min(1.4, w.kick / 3);
    this.jar = Math.min(1.9, this.jar + w.shock);
    this.roll += (this.burst % 2 ? 1 : -1) * (0.006 + 0.008 * w.shock);
    this.burst++;
    this.spent++;
    this.sinceShot = 0;
    const m = this.gun.localToWorld(w.muzzle.clone()), at = this.target(), aim = at.sub(m).normalize();
    const X = V(1, 0, 0).applyQuaternion(this.gunQ), Y = V(0, 1, 0).applyQuaternion(this.gunQ), wide = w.cone + w.hipCone * (1 - this.ads);
    const dirs = Array.from({ length: w.pellets }, () => { const r = wide * Math.sqrt(Math.random()), a = Math.random() * 6.283; return aim.clone().addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r).normalize(); });
    this.onFire?.(w, m, dirs);
  }

  /** Something is taken with the hand that is free for it. */
  grab(at: THREE.Vector3) { if (this.busy || this.reach || this.load || this.seat || this.grabT > 0) return; this.grabT = 0.42; this.grabAt.copy(at); }
  private grabT = 0;
  /** What he holds while he telephones, where it is (0 in his pocket, 1 before his eyes, 2 at his ear), and how far the hand has got. */
  phone: THREE.Object3D | null = null;
  held = 0;
  /** A herdsman's stick in his right hand and the hat on his head, if his clothes bring them. */
  staff: THREE.Object3D | null = null;
  hat: THREE.Object3D | null = null;
  herds = false;
  private stick = { k: 0, tip: V(), from: V(), t: -1, far: true, tap: 0 };
  /** Touches something with the end of the stick. */
  tap() { this.stick.tap = 1; }
  get taps() { return this.stick.tap > 0; }
  private tel = 0;
  private ear = 0;
  private stoop = 0;
  private grabAt = V();
  private digits: Digits;
  /** Where an empty hand is, in the world: it hangs beside the thigh and swings with the step. Only a runner bends his elbows, and a swimmer needs them before him. */
  private open(sg: number) {
    const w = this.stride * Math.PI, m = Math.min(1, this.speed / 2.4), rn = this.run, s = Math.sin(w) * sg, t = performance.now() * 0.0013, swim = Math.max(0, Math.min(1, (this.wading - 0.6) / 0.3));
    const low = V(sg * (0.275 - 0.045 * rn), -0.80 + 0.36 * rn + (0.03 * m + 0.10 * rn) * Math.max(0, s) + Math.sin(t + sg) * 0.003, 0.03 + 0.24 * rn + s * (0.17 * m * (1 - rn) + 0.15 * rn)).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 1), this.yaw - this.lead * 0.5));
    if (swim > 0) low.lerp(V(sg * 0.15, -0.195 + s * 0.02, 0.45 + s * 0.04).applyQuaternion(new THREE.Quaternion().setFromEuler(E(Math.max(-0.75, Math.min(0.75, this.pitch)) * 0.9, this.yaw, 0))), swim);
    return low.add(this.eye);
  }
  /** The stick is set down beside him, stays where it stands while he goes past it, and is then carried to the next place. */
  private prop(r: Rig, inv: THREE.Matrix4, bq: THREE.Quaternion, idle: boolean, D: Digits) {
    const { staff, hat, stick: q } = this;
    if (hat) { hat.visible = this.herds && !this.seat; if (hat.visible) { const e = new THREE.Quaternion().setFromEuler(E(this.pitch, this.yaw, 0)); hat.quaternion.copy(e).multiply(new THREE.Quaternion().setFromAxisAngle(V(1), 0.10)); hat.position.copy(this.eye).add(V(0, 0.088, -0.055).applyQuaternion(e)); } }
    if (!staff) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.leant) / 1000); this.leant = now;
    const free = this.herds && idle && !this.reach && !this.load && !this.seat && !this.free && !this.busy && !this.over && !this.rungs && this.wading < 0.5 && this.grabT <= 0 && this.held < 1;
    q.k += ((free ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 8));
    staff.visible = q.k > 0.04;
    if (!staff.visible) { q.far = true; return; }
    const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1), this.yaw), run = Math.min(1, this.speed / 2.4), hand = V(-0.30, 0, 0.40).applyQuaternion(turn).add(this.eye), feet = this.pos.y, next = hand.clone().addScaledVector(this.vel, q.t < 0 ? 0.30 : 0.30 * (1 - q.t)).setY(feet), off = Math.hypot(hand.x - q.tip.x, hand.z - q.tip.z);
    if (q.far || off > 1.1) { q.tip.copy(next); q.t = -1; q.far = false; }
    let lift = 0;
    if (q.t < 0 && off > (this.speed > 0.2 ? 0.40 : 0.16)) { q.t = 0; q.from.copy(q.tip); }
    if (q.t >= 0) { q.t = Math.min(1, q.t + dt / (0.34 - 0.08 * run)); const k = q.t * q.t * (3 - 2 * q.t); q.tip.lerpVectors(q.from, next, k); lift = Math.sin(k * Math.PI) * 0.09; if (q.t >= 1) { q.t = -1; if (run > 0.15) this.snd.tap(q.tip); } }
    q.tip.y += (feet - q.tip.y) * 0.3;
    const tip = q.tip.clone(); tip.y = feet + lift;
    const lx = hand.x - tip.x, lz = hand.z - tip.z; hand.y = tip.y + Math.sqrt(Math.max(0.5, GRIP_AT * GRIP_AT - lx * lx - lz * lz));
    const up = hand.clone().sub(tip).normalize();
    // to touch an ox it is lowered, pushed out, and taken back
    if (q.tap > 0) { q.tap = Math.max(0, q.tap - dt / 0.75); const k = Math.sin(Math.min(1, (1 - q.tap) * 1.05) * Math.PI) ** 0.7, f = V(0, 0, 1).applyQuaternion(turn); up.lerp(V(-0.20, 0.34, -0.92).applyQuaternion(turn), k).normalize(); hand.addScaledVector(f, 0.10 * k).add(V(0, 0.10 * k, 0)); }
    hand.y -= 0.5 * (1 - q.k);
    const sq = new THREE.Quaternion().setFromUnitVectors(V(0, 1), up).multiply(turn), local = bq.clone().invert().multiply(sq), at = hand.clone().addScaledVector(up, -GRIP_AT).applyMatrix4(inv), [w, hq] = r.clasp('R', local, at, TAKE.staff.R!), was = r.rot.handR.clone(), wrist = r.at.handR.clone().lerp(w, q.k);
    r.limb('armR', 'foreR', 'handR', wrist, V(-0.75, -1, -0.15)); r.rot.handR.copy(r.rot.foreR);
    r.turn('R', was.slerp(hq, q.k), 1);
    D.set('R', HOLDS.bar, 0.4);
    const got = hq.clone().invert().premultiply(r.rot.handR), o = at.clone().sub(w).applyQuaternion(got).add(r.at.handR);
    staff.quaternion.copy(r.root.quaternion).multiply(got).multiply(local); staff.position.copy(o).applyMatrix4(r.root.matrixWorld);
  }
  private leant = 0;
  private pose() {
    const r = this.rig, w = this.weapon, mag = this.gear[w.id]?.mag;
    const bq = new THREE.Quaternion().setFromEuler(E(this.pitch * 0.8, this.yaw - this.lead * 0.6 - 0.42 * (w.dart ? 0.35 : 1), 0));
    if (this.seat) bq.copy(this.seat.q);
    r.root.quaternion.copy(bq);
    // whoever carries something leans over it, or his arms would be too short
    { const how = this.reach?.how; this.stoop += ((how && how !== 'wheel' && how !== 'fist' ? 1 : 0) - this.stoop) * 0.18; }
    r.root.position.copy(this.eye).add(V(0.0, -1.63 - 0.05 * this.stoop, -0.13 + 0.15 * this.stoop).applyQuaternion(bq));
    r.root.updateMatrixWorld(true);
    const inv = r.root.matrixWorld.clone().invert(), iq = bq.clone().invert();
    const gq = iq.multiply(this.gunQ), gp = this.gun.position.clone().applyMatrix4(inv);
    r.hand('R', gq, gp);
    // reload: hand drops with the magazine, returns with a fresh one, slaps it home
    let off: THREE.Vector3 | undefined, drop = 0;
    if (this.reloadT > 0) {
      const S = THREE.MathUtils.smoothstep;
      if (w.single) {
        const t = 1 - this.reloadT / w.reload, k = S(t, 0.05, 0.40) * (1 - S(t, 0.62, 0.98));
        off = w.feed.clone().add(V(0.05, -0.16, -0.02).multiplyScalar(k)).applyQuaternion(gq);
      } else {
        const t = ((w.reload - this.reloadT) / w.reload) * 2.35, toMag = S(t, 0.10, 0.42) * (1 - S(t, 1.78, 2.2)), down = S(t, 0.45, 0.85) * (1 - S(t, 0.95, 1.38));
        off = w.feed.clone().multiplyScalar(toMag).add((w.dart ? V(0.10 * down * down, -0.30, -0.062) : V(0.10, -0.30, -0.06)).multiplyScalar(down)).applyQuaternion(gq);
        drop = down;
      }
    }
    const moving = this.gear[w.id]?.moving;
    // out of a grip it first slides straight down, and only then goes aside
    if (mag) { if (moving) mag.position.set(0.10 * drop ** 3, -0.30 * drop, -0.092 * drop + 0.03 * drop ** 3); else mag.position.set(0.10 * drop, -0.30 * drop, -0.06 * drop); }
    if (moving && isPistol(w.id)) {
      const load = this.reloadT > 0 ? 1 - this.reloadT / w.reload : -1;
      works(moving, w.id, this.sinceShot, this.ammo, this.spent, load);
      if (w.drum && load > 0.28 && this.empty === 0) { this.empty = 1; this.onDump?.(w.size - this.ammo); }
    }
    r.hand('L', gq, gp, off, 1, w.left);
    if (this.tossV > 0.02) {
      // back over the shoulder, then through
      const t = Math.max(0, Math.min(1, 1 - this.toss / 0.55)), p = V(0.30, 1.52, 0.02).lerp(V(0.10, 1.72, 0.52), t * t * (3 - 2 * t));
      p.lerp(r.at.handL, 1 - this.tossV);
      r.limb('armL', 'foreL', 'handL', p, V(1, -0.4, -0.3));
      r.rot.handL.copy(r.rot.foreL);
    }
    // the frame of whoever looks ahead: left, up, and where he is going
    const ahead = bq.clone().invert().multiply(this.seat ? this.seat.q : new THREE.Quaternion().setFromAxisAngle(V(0, 1), this.yaw)), D = this.digits, idle = this.stow > 0.5;
    if (this.stow > 0.02) for (const s of ['L', 'R'] as const) {
      const sg = s === 'L' ? 1 : -1, how = this.reach?.how, k = how ? (typeof how === 'string' ? how : how[s === 'L' ? 0 : 1]) : 'easy', way = WAYS[k][s], was = r.rot['hand' + s].clone();
      let p = this.reach ? this.reach[s].clone().applyMatrix4(inv) : this.open(sg).applyMatrix4(inv), q: THREE.Quaternion | null = null;
      if (this.reach && way.f) { const [a, b] = r.clasp(s, ahead, p, { p: V(), f: way.f, t: way.t!, c: way.c }); p = a.clone(); q = b.clone(); }
      p.lerp(r.at['hand' + s], 1 - this.stow);
      r.limb('arm' + s, 'fore' + s, 'hand' + s, p, this.reach ? V(sg * 0.7, -1, -0.25) : V(sg * 0.45, -0.15, -1).applyQuaternion(ahead));
      r.rot['hand' + s].copy(r.rot['fore' + s]);
      if (q) r.turn(s, was.slerp(q, this.stow), 1);
      if (idle) D.set(s, way.hold, 0.3);
    }
    if (!idle) {
      const o = HOLDS.gun, pull = this.sinceShot < 0.09 ? 1 : 0;
      D.set('R', { i: [o.i[0] + 12 * pull, o.i[1] + 26 * pull, o.i[2] + 14 * pull], r: o.r, t: o.t }, 0.5);
      D.set('L', this.tossV > 0.3 ? HOLDS.fist : this.reloadT > 0 ? HOLDS.bar : w.holdL ?? HOLDS.fore, 0.35);
    }
    // the telephone: looked at while it rings, then at the ear, where only the elbow is still in the picture
    if (this.phone) {
      const free = idle && !this.reach && !this.load && !this.seat && this.grabT <= 0, k = (this.tel += ((free && this.held > 0 ? 1 : 0) - this.tel) * 0.14), e = (this.ear += ((this.held > 1 ? 1 : 0) - this.ear) * 0.12);
      this.phone.visible = k > 0.03 && e < 0.9;
      if (k > 0.03) {
        const eye = this.eye.clone().applyMatrix4(inv), look = new THREE.Quaternion().setFromEuler(E(this.pitch, this.yaw, 0)).premultiply(bq.clone().invert()), at = V(0.105 + 0.065 * e, -0.125 + 0.03 * e - 0.30 * (1 - k), 0.40 - 0.34 * e).applyQuaternion(look).add(eye);
        const pq = look.clone().multiply(new THREE.Quaternion().setFromEuler(E(0.38 * (1 - e), -0.16, 0.10))).multiply(FACING), [w_, q_] = r.clasp('L', pq, at, TAKE.phone.L!), was = r.rot.handL.clone(), wrist = r.at.handL.clone().lerp(w_, k);
        r.limb('armL', 'foreL', 'handL', wrist, V(0.55, -1, 0.05)); r.rot.handL.copy(r.rot.foreL);
        r.turn('L', was.slerp(q_, k), 1);
        D.set('L', HOLDS.phone, 0.4);
        const back = q_.clone().invert().premultiply(r.rot.handL), off = at.clone().sub(w_).applyQuaternion(back).add(wrist);
        this.phone.quaternion.copy(r.root.quaternion).multiply(back).multiply(pq); this.phone.position.copy(off).applyMatrix4(r.root.matrixWorld);
      }
    }
    this.prop(r, inv, bq, idle, D);
    // a hand goes out, closes round something, and comes back with it
    if (this.grabT > 0) {
      const s: Side = idle ? 'R' : 'L', sg = s === 'L' ? 1 : -1, t = 1 - this.grabT / 0.42, k = Math.sin(Math.min(1, t * 1.05) * Math.PI) ** 0.8, sh = r.at['arm' + s].clone(), to = this.grabAt.clone().applyMatrix4(inv).sub(sh);
      to.setLength(Math.min(0.60, to.length())).add(sh);
      const p = r.at['hand' + s].clone().lerp(to, k), was = r.rot['hand' + s].clone();
      r.limb('arm' + s, 'fore' + s, 'hand' + s, p, V(sg * 0.7, -1, -0.25));
      r.rot['hand' + s].copy(was.slerp(r.rot['fore' + s], k));
      D.set(s, t < 0.42 ? HOLDS.open : HOLDS.glass, 0.4);
    }
    r.apply();
  }
}
