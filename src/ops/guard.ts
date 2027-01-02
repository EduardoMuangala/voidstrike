import * as THREE from 'three';
import { CAST, type Level } from './level';
import type { Bark } from './missions';
import { aim, sight } from './sight';
import { Body, Ragdoll, Rig, rest, type Act, type Hands, type Stance } from './rig';

const at_ = new THREE.Vector3(), step_ = new THREE.Vector3(), gaze_ = new THREE.Quaternion();
/** Between suspicion and a fight there is a warning: someone unarmed in the wrong place is told to leave first. */
export type Mood = 'patrol' | 'suspect' | 'escort' | 'combat' | 'panic' | 'held' | 'dead';
export type Role = 'guard' | 'chief' | 'target' | 'civil';
/** How someone went down. Only the first leaves them alive. */
export type Fate = '' | 'ko' | 'shot' | 'strangled' | 'poison' | 'crushed' | 'drowned' | 'fell' | 'burnt';
/** A place on someone's round. */
export interface Stop { x: number; z: number; face?: number; wait?: number; act?: Act; also?: Act; /** With several, the lot of the round decides which. */ say?: string | string[]; /** Worth writing down, under this heading. */ clue?: string; tag?: string }

/** A walk, or a run, with an end to it. */
export interface Trek { way: { at: [number, number]; look?: number; face?: number; act?: Act }[]; speed: number; i: number; hold: number; face: number; on: boolean; done: boolean; act?: Act; tries: number }

/** How well a side fights. */
export interface Skill {
  /** Seconds before the first shot, how wide shots go, and how long someone stays down. */
  react: number; spread: number; hide: number;
  /** 0 stands and shoots, 1 uses cover and goes round, 2 does it fast and together. */
  tactics: number;
  /** How many of them fire at the same time. */
  turns: number;
  frags: number;
  run: number;
  /** How easily he goes down under bare hands. */
  soft: number;
}
/** What the guards tell each other. */
export class Squad {
  spot = new THREE.Vector3();
  /** Seconds since anybody saw the player, and since the player last changed place. */
  spotT = 99;
  still = 0;
  flankers = new Set<Guard>();
  fragT = 6;
  talkT = 0;
  private t = 0;
  /** Who may fire until when; after that the others get their chance. */
  private firing = new Map<Guard, number>();
  private rest = new Map<Guard, number>();
  private was = new THREE.Vector3();
  reset() { this.spotT = 99; this.still = 0; this.fragT = 6; this.flankers.clear(); this.firing.clear(); this.rest.clear(); }
  mayFire(g: Guard, n: number) {
    if ((this.firing.get(g) ?? 0) > this.t) return true;
    for (const [k, until] of this.firing) if (until <= this.t || !k.alive || k.mood !== 'combat') { this.firing.delete(k); this.rest.set(k, this.t + 0.7 + Math.random() * 0.6); }
    if (this.firing.size >= n || (this.rest.get(g) ?? 0) > this.t) return false;
    this.firing.set(g, this.t + 1.3 + Math.random() * 1.6);
    return true;
  }
  update(dt: number, eye: THREE.Vector3) {
    this.t += dt;
    this.spotT += dt;
    this.fragT -= dt;
    this.talkT -= dt;
    if (this.was.distanceTo(eye) > 2.2) { this.was.copy(eye); this.still = 0; } else this.still += dt;
    for (const g of this.flankers) if (!g.alive || g.mood !== 'combat') this.flankers.delete(g);
  }
}

export interface GuardWorld {
  level: Level;
  /** Player eye position. */
  eye: THREE.Vector3;
  alive: boolean;
  /** How loud the voice in the room is at this moment, 0 to 1. */
  murmur(): number;
  /** 0..1: how easy the player is to notice (light, movement, torch, posture). */
  visible: number;
  /** How sharp everybody's senses are. */
  acuity: number;
  /** 1 by day; less in the dark, when they do not see as far. */
  gloom: number;
  people: Guard[];
  /** Nothing in the player's hands. */
  bare: boolean;
  /** Somebody strikes at the player with a fist or the butt of a gun. */
  blow(g: Guard, dmg: number): void;
  skill: Skill;
  squad: Squad;
  /** Smoke between two points. */
  /** Speed of the player. */
  rush: number;
  hazy(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** Something about to explode near p. */
  danger(p: THREE.Vector3): THREE.Vector3 | null;
  lob(g: Guard, to: THREE.Vector3): void;
  /** How much of an intruder this person sees in the player: 0 for someone who belongs there. */
  cover(g: Guard, dist: number): number;
  /** Is what this person sees worth a fight, or only a warning? */
  grave(g: Guard): boolean;
  /** Staff send a guard to look at someone. */
  report(g: Guard, at: THREE.Vector3): void;
  /** Part of the view between two points that plants leave open. */
  veil(a: THREE.Vector3, b: THREE.Vector3): number;
  /** Is the player among leaves? Then nobody sees him who does not all but step on him. */
  leafy: boolean;
  /** Opens whatever door is in the way. */
  pass(a: THREE.Vector3, b: THREE.Vector3): void;
  /** Someone without a gun tells a guard what they saw. */
  tell(who: Guard, to: Guard, at: THREE.Vector3): void;
  shoot(g: Guard, from: THREE.Vector3, dir: THREE.Vector3): void;
  step(p: THREE.Vector3): void;
  call(g: Guard, kind: Bark): void;
  found(g: Guard, body: Guard): void;
  arrive(g: Guard, s: Stop): void;
  fell(g: Guard, fate: Fate): void;
}
const V = () => new THREE.Vector3();
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
interface Move { speed: number; face: number; aim?: number; pitch?: number; crouch?: number; /** Keep facing that way while walking. */ hold?: boolean }
/** How someone is armed, how tall they are and how far they look. */
export interface Build { id?: string; gun?: 'rifle' | 'pistol'; size?: number; range?: number; suit?: string; name?: string }
type Plan = 'engage' | 'cover' | 'hide' | 'peek' | 'flank' | 'hunt' | 'scatter';

export class Guard {
  rig: Rig;
  gun: THREE.Object3D | null;
  body: Body;
  pos = V();
  yaw = 0;
  mood: Mood = 'patrol';
  fate: Fate = '';
  role: Role;
  /** Which of the recorded voices this one has. */
  voice = 'g1';
  /** What they wear, which is what the player can wear afterwards, and what they are called. */
  suit = '';
  name = '';
  id = '';
  /** How far they make somebody out. */
  range = 28;
  small = false;
  /** Has a gun, and has not lost it to the player. */
  looted = false;
  get armed() { return !!this.gun; }
  drop() { if (this.gun) this.gun.visible = false; }
  /** Seconds of patience with someone who should not be here. */
  patience = 0;
  /** Where something terrible happened, and whom to tell. */
  private scare = V();
  private helper: Guard | null = null;
  private told = false;
  private calmT = 0;
  /** The bed he lies in: the middle of it, how high, and which way his feet point. */
  bed: { x: number; y: number; z: number; yaw: number } | null = null;
  /** Fast asleep, and how far down he is already. */
  slept = false;
  private down = 0;
  /** Hands on his back, and quiet: he sees who comes and goes, and can tell nobody. */
  tied = false;
  lay(b: { x: number; y: number; z: number; yaw: number }, now = false) { this.relax(); this.trek = null; this.errand = null; this.chat = null; this.path = []; this.vel.set(0, 0, 0); this.bed = b; this.down = now ? 1 : 0; this.slept = now; }
  /** Out of bed, beside it, on whatever floor there is. */
  rise(l: Level, x: number, z: number) { if (!this.bed) return; this.bed = null; this.slept = false; this.rig.root.rotation.x = 0; this.pos.set(x, l.ground(x, z), z); this.there = false; this.placed = false; this.path = []; this.seat = 0; }
  private rests(dt: number) {
    const b = this.bed!, s = this.st, h = s.hands, r = this.rig.root, k = (this.down = Math.min(1, this.down + dt / 1.4)), e = k * k * (3 - 2 * k);
    this.sees = false; this.notice = 0; this.saying -= dt; this.clock += dt;
    if (h) for (const a in h) h[a as keyof Hands] *= Math.exp(-dt * 6);
    s.vx = s.vz = s.aim = s.crouch = s.pitch = s.yaw = s.flinch = s.held = 0; this.seat = 0;
    const f = turn(this.yaw, b.yaw); this.yaw += f * Math.min(1, dt * 6);
    this.pos.set(this.pos.x + (b.x - this.pos.x) * Math.min(1, dt * 5), b.y, this.pos.z + (b.z - this.pos.z) * Math.min(1, dt * 5));
    // the root of a body is between its feet: it goes to the foot of the bed, and the rest leans back from there
    r.position.set(this.pos.x + Math.sin(this.yaw) * 0.90 * e, b.y - 0.30 * (1 - e) + 0.11 * e, this.pos.z + Math.cos(this.yaw) * 0.90 * e);
    r.rotation.order = 'YXZ'; r.rotation.y = this.yaw; r.rotation.x = -Math.PI / 2 * e;
    this.body.tick(s, dt); this.stale = true; r.updateMatrix(); r.matrixWorld.copy(r.matrix);
  }
  /** Part of the way into a seat. */
  seat = 0;
  hp = 100;
  /** Suspicion, 1 = identified. */
  notice = 0;
  /** Looks at something that has nothing to do with the round. */
  stare: number | null = null;
  /** In a talk with the player, looking this way. */
  chat: number | null = null;
  /** Seconds left of what is being said. */
  saying = 0;
  /** Not here yet, or not any more. */
  away = false;
  enter(here: boolean, l: Level) { this.away = !here; this.hidden = !here; this.rig.root.visible = here; if (here) this.place(l); }
  /** Stands at the first stop of the round, or of another round. */
  place(l: Level, stops?: Stop[]) { this.trek = null; if (stops) this.stops = stops; const s = this.stops[0]; this.leg = 0; this.there = false; this.path = []; this.placed = false; this.pos.set(s.x, this.depth ?? l.ground(s.x, s.z), s.z); this.yaw = s.face ?? this.yaw; this.vel.set(0, 0, 0); }
  /** Gets out of a car there, and walks to the first place. */
  land([x, z]: [number, number]) { this.pos.set(x, this.world_?.ground(x, z) ?? this.pos.y, z); this.reroute(this.stops); }
  /** Takes up another round from wherever this person is. */
  reroute(stops: Stop[]) { this.trek = null; this.stops = stops; this.leg = stops.length - 1; this.there = false; this.path = []; this.wait = 0; this.late = 0.01; this.leg = 0; }
  probe = Array.from({ length: 6 }, V);
  /** Swaps in lighter meshes with distance. */
  detail?: (d: number) => void;
  /** Out of sight for good. */
  hidden = false;
  /** In a house of many floors: which of them he is on, and whether the player is on another. Whoever is on another stands still and is not drawn. */
  home: number | null = null;
  apart = false;
  /** Looked at before every step. */
  part(l: Level) { const on = this.home === null || this.home === l.storey; if (!on) { if (!this.hidden) { this.apart = true; this.hidden = true; this.rig.root.visible = false; if (this.gun) this.gun.visible = false; } const y = l.data.torre?.bases[this.home!]; /* so that whoever asks where he is hears the right floor */ if (y !== undefined && Math.abs(y - this.pos.y) > 0.5) { this.rig.root.position.y += y - this.pos.y; this.pos.y = y; } } else if (this.apart) { this.apart = false; if (!this.away) { this.hidden = false; this.rig.root.visible = true; if (this.gun) this.gun.visible = this.alive; } } return on; }
  found = false;
  /** Did not answer the radio, and somebody has gone to look. */
  missed = false;
  /** Places left out of the round, by name; and somewhere to wait until things are better. */
  skip = new Set<string>();
  refuge: [number, number] | null = null;
  private hiding = false;
  /** Seconds for which the player has this person's attention. */
  heed = 0;
  /** Somebody else wears the uniform now. */
  stripped = false;
  /** Has seen too much to relax again. */
  wary = false;
  /** The person this one protects. */
  ward: Guard | null = null;
  /** Where to hide, and where to run. */
  safe: [number, number] = [0, 0];
  exit: [number, number] = [0, 0];
  fleeing = false;
  escaped = false;
  /** Seconds since the poison. */
  sick = -1;
  leg = 0;
  there = false;
  stops: Stop[];
  sees = false;
  /** How much of the player shows between the leaves. */
  private thin = 1;
  pace = 1.15;
  private bounds = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
  /** What the hands are at, each 0..1. */
  get doing() { return this.st.hands; }
  private st: Stance = { vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0, held: 0 };
  private path: THREE.Vector3[] = [];
  private wait = Math.random() * 2;
  private last = V();
  private seenT = 99;
  private react = 0;
  private burst = 0;
  /** How well the player is in the sights, 0..1. */
  private focus = 0;
  private cd = 0;
  private ammo = 30;
  private think = Math.random() * 0.12;
  private want = V();
  private rag: Ragdoll | null = null;
  private world_: Level | null = null;
  vel = V();
  private gunVel = V();
  private gunSpin = V();
  private stuck = 0;
  private from = V();
  private late = 0;
  /** Seconds without sight after a flash. */
  blind = 0;
  private frags = -1;
  private plan: Plan = 'engage';
  private planT = 0;
  private spotAt: { at: THREE.Vector3; peek: THREE.Vector3; low: boolean } | null = null;
  private peeks = 0;
  private strafe = 0;
  private strafeT = 0;
  private placed = false;

  constructor(scene: THREE.Object3D, gun: THREE.Object3D | null, role: Role, stops: Stop[], parent: THREE.Object3D, o: Build = {}) {
    this.gun = gun;
    this.role = role;
    this.rig = new Rig(scene);
    this.body = new Body(this.rig);
    this.body.heavy = true;
    this.small = o.gun === 'pistol';
    this.id = o.id ?? '';
    this.suit = o.suit ?? '';
    this.name = o.name ?? '';
    this.range = o.range ?? 28;
    if (!gun || this.small) this.st.hands = rest();
    if (this.small) { this.st.draw = 0; gun!.visible = false; }
    this.rig.root.scale.setScalar(o.size ?? 1);
    this.stops = stops;
    this.pos.set(stops[0].x, 0, stops[0].z);
    const n = stops[1 % stops.length];
    this.yaw = stops[0].face ?? Math.atan2(n.x - this.pos.x, n.z - this.pos.z);
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh) { m.frustumCulled = false; m.boundingSphere = this.bounds; }
    });
    this.rig.root.add(this.body.weapon);
    if (gun) this.body.weapon.add(gun);
    parent.add(this.rig.root);
    // whoever is not seen need not be posed, so nobody asks for more than that here
    const root = this.rig.root;
    root.updateMatrixWorld = (force?: boolean) => { if (force) THREE.Object3D.prototype.updateMatrixWorld.call(root, true); };
  }
  /** What the views draw of this person: the body, and the gun. */
  private skins: THREE.Mesh[] | null = null;
  private irons: THREE.Mesh[] = [];
  /** What only the shadow maps see. */
  private shades: THREE.Mesh[] = [];
  /** The joints are not where they should be by now. */
  private stale = true;
  private lost = true;
  private moved = true;
  private bones: THREE.Skeleton | null = null;
  private lit = new THREE.Vector3(1e9, 0, 0);
  /** Puts the joints where they belong at this moment. */
  pose() {
    if (!this.stale || this.mood === 'dead') return;
    this.stale = false;
    this.moved = true;
    this.body.pose(this.st);
    this.rig.root.updateMatrixWorld(true);
    // a case hangs from the hand, and stands on the ground beside whoever sits
    const c = this.load;
    if (c) { const L = this.side === 'L' ? 1 : -1; if (this.stop.act === 'sit' && this.there) c.position.set(L * 0.40, 0.375, 0.10); else this.rig.root.worldToLocal(this.rig.bones[this.side === 'L' ? 'handL' : 'handR'].getWorldPosition(c.position)).add(this.grip.set(0, -0.075, 0)); c.updateMatrixWorld(true); }
  }
  /** What he carries, and in which hand. */
  load: THREE.Object3D | null = null;
  side: 'L' | 'R' = 'R';
  private grip = new THREE.Vector3();
  /** The face, as the material is told: how far the lids are shut, how far the mouth is open, and where the eyes look, sideways and up. */
  face = new THREE.Vector4();
  private clock = Math.random() * 9;
  private felt = 0;
  private blink = 1 + Math.random() * 4;
  private glance = 0;
  private seeks = false;
  private idle = new THREE.Vector2();
  /** Blinks, looks at people and moves the lips. Only who is near enough to show it, since nobody else would notice. */
  private feel(d: number, eye: THREE.Vector3, w: GuardWorld) {
    const f = this.face, s = this.st, t = this.clock, dt = Math.min(0.1, Math.max(0, t - this.felt)), h = s.hands;
    this.felt = t;
    if (d > 13) { f.set(0, 0, 0, 0); s.look = s.nod = 0; return; }
    if (t > this.blink + 0.2) this.blink = t + (Math.random() < 0.12 ? 0.1 : 1.6 + Math.random() * 4.2);
    const b = t - this.blink, shut = b < 0 ? 0 : b < 0.06 ? b / 0.06 : Math.max(0, 1 - (b - 0.06) / 0.13);
    f.x = Math.max(this.slept ? 1 : shut, this.sick > 3 ? 0.4 : this.mood === 'combat' || this.mood === 'suspect' ? 0.16 : 0);
    // the voice moves the lips; words that nobody recorded move them just the same
    const loud = this.saying > 0 ? Math.max(w.murmur(), Math.max(0, 0.42 + 0.5 * Math.sin(t * 29) * Math.sin(t * 7.3 + 1)) * (Math.sin(t * 2.9) > -0.8 ? 0.7 : 0)) : this.mood === 'panic' ? 0.35 + 0.2 * Math.sin(t * 11) : 0;
    f.y += (Math.min(0.8, loud) - f.y) * Math.min(1, dt * 24);
    // where the player's eyes are, seen from this head: first by the body, then by the head as it is turned now
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw), k = 1 / this.rig.root.scale.x, x = (eye.x - this.pos.x) * k, z = (eye.z - this.pos.z) * k, o = this.rig.at.head;
    at_.set(x * c - z * n - o.x, (eye.y - this.pos.y) * k - o.y - 0.09, x * n + z * c - o.z);
    const side = Math.atan2(at_.x, at_.z), up = Math.atan2(at_.y, Math.hypot(at_.x, at_.z)), busy = h ? Math.max(h.read, h.work, h.phone, h.throat, h.dance) : 0;
    if ((this.glance -= dt) <= 0) {
      this.seeks = this.chat !== null ? Math.random() < 0.88 : this.mood !== 'patrol' ? this.mood !== 'dead' && this.sees : d < 5 && Math.abs(side) < 1.3 && busy < 0.5 && Math.random() < 0.4;
      this.glance = this.seeks ? 1.2 + Math.random() * 2.6 : 0.4 + Math.random() * 1.8;
      this.idle.set((Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.16 - 0.02);
    }
    const on = this.seeks && Math.abs(side) < 1.35, turned = on && s.aim < 0.5 && busy < 0.5 ? 1 : 0, r = Math.min(1, dt * 4);
    s.look = (s.look ?? 0) + (Math.max(-0.7, Math.min(0.7, side * 0.8)) * turned - (s.look ?? 0)) * r;
    s.nod = (s.nod ?? 0) + (Math.max(-0.3, Math.min(0.3, up * 0.6)) * turned - (s.nod ?? 0)) * r;
    let gx = this.idle.x, gy = this.idle.y;
    if (on) { at_.applyQuaternion(gaze_.copy(this.rig.rot.head).invert()); gx = Math.atan2(at_.x, at_.z); gy = Math.atan2(at_.y, Math.hypot(at_.x, at_.z)); }
    const q = Math.min(1, dt * 22);
    f.z += (Math.max(-0.3, Math.min(0.3, gx)) - f.z) * q;
    f.w += (Math.max(-0.2, Math.min(0.18, gy)) - f.w) * q;
  }
  /** Before every picture: poses and draws only who can be seen, or whose shadow can. */
  show(eye: THREE.Vector3, shades: boolean, tick: number, w: GuardWorld) {
    if (this.hidden) return;
    const root = this.rig.root, dead = this.mood === 'dead', c = dead ? this.chest : this.pos, y = c.y + (dead ? 0 : 0.95), d = Math.hypot(c.x - eye.x, y - eye.y, c.z - eye.z);
    if (!this.skins) {
      this.skins = [];
      root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name !== 'kit') (o.layers.isEnabled(0) ? this.skins! : this.shades).push(o as THREE.Mesh); });
      // the bones are only sent to the card after they have moved
      for (const m of [...this.skins, ...this.shades]) {
        const k = (m as THREE.SkinnedMesh).skeleton as THREE.Skeleton | undefined;
        if (k && this.bones !== k) { this.bones = k; k.update = () => { if (this.moved || !k.boneTexture) { this.moved = false; THREE.Skeleton.prototype.update.call(k); } }; }
      }
      this.gun?.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.isEnabled(0)) this.irons.push(o as THREE.Mesh); });
    }
    const k = sight.need(c.x, y, c.z, 1.4, 210), cast = shades && d < CAST;
    root.visible = k > 0 || cast;
    for (const m of this.skins) aim(m, k);
    // a gun is a few pixels from there
    if (!dead && k && d > 90 * sight.near) for (const m of this.irons) m.visible = false;
    for (const m of this.shades) m.visible = cast;
    if (dead) { if (this.gun) { const g = this.gun.position, q = sight.need(g.x, g.y, g.z, 0.6); for (const m of this.irons) aim(m, q); } return; }
    if (!root.visible) { this.lost = true; return; }
    // light of the place, wherever it may have changed
    if (this.lit.distanceToSquared(this.pos) > 0.02 || (tick + this.n) % 20 === 0) { this.lit.copy(this.pos); w.level.probe(at_.copy(this.pos).setY(this.pos.y + 1.1), this.probe); }
    if (k > 0) this.feel(d, eye, w);
    this.body.close = k > 0 && d < 15 * sight.near;
    if (this.lost || (tick + this.n) % (d < 16 ? 1 : d < 36 ? 2 : 3) === 0) this.pose();
    this.lost = false;
  }
  private n = Math.floor(Math.random() * 60);
  /** Height of the floor for someone who stays in a room under another. */
  depth: number | null = null;

  get alive() { return this.mood !== 'dead'; }
  /** Does what someone who suspects nothing would do. */
  get calm() { return this.mood === 'patrol' && !this.away; }
  get stop() { return this.stops[this.leg % this.stops.length]; }
  get head() { return this.joint('head', 0.09); }
  /** Where the body lies, or the chest of someone standing. */
  get chest() { return this.rag ? this.rag.chest : this.joint('chest', 0.1); }
  joint(n: string, up = 0) {
    return this.rig.at[n].clone().add(V().set(0, up, 0).applyQuaternion(this.rig.rot[n])).applyMatrix4(this.rig.root.matrixWorld);
  }

  hear(p: THREE.Vector3, loud: boolean, w: GuardWorld) {
    if (this.hidden) return; // whoever is not there yet hears and sees nothing
    if (this.mood !== 'patrol' && this.mood !== 'suspect') return;
    if (this.role === 'civil') { if (loud) this.fright(p, w); return; }
    this.last.copy(p);
    this.seenT = 0;
    this.notice = Math.max(this.notice, loud ? 0.6 : 0.35);
    if (this.mood === 'patrol') w.call(this, 'huh');
    this.mood = 'suspect';
    this.wait = 0.5 + Math.random() * 0.6;
    this.path = [];
    if (this.role !== 'target') this.go(p, w.level);
  }

  /** Seconds to wait after a search that led nowhere, since those are the expensive ones. */
  private dry = 0;
  go(p: THREE.Vector3, l: Level) {
    this.stuck = 0;
    if (this.dry > 0) { this.path = []; return; }
    this.path = l.path(this.pos, p);
    if (!this.path.length) this.dry = 0.6;
  }

  /** Capsule test against the posed skeleton. */
  trace(o: THREE.Vector3, d: THREE.Vector3, max: number): { t: number; part: 'head' | 'body' | 'limb' } | null {
    if (this.mood === 'dead') return null;
    if (at_.copy(this.pos).setY(this.pos.y + 1).sub(o).cross(d).length() > 1.3) return null;
    this.pose();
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

  /** How much more he can take of fists, 100 when fresh; and seconds in which he hardly knows where he is. */
  wind = 100;
  dizzy = 0;
  private swing = -1;
  private lull = 0.6;
  /** Hit with bare hands. */
  strike(k: number, from: THREE.Vector3, w: GuardWorld) {
    if (this.mood === 'dead' || this.mood === 'held') return;
    this.wind -= k * w.skill.soft;
    this.st.flinch = 1;
    this.swing = -1;
    this.vel.addScaledVector(from, 1.5 + k * 0.03);
    this.react = Math.max(this.react, 0.55);
    this.lull = 0.5 + Math.random() * 0.5;
    if (this.wind <= 0) { this.fall('ko', this.head, from.clone().multiplyScalar(2.2).setY(0.3), w); return; }
    if (this.wind < 38) this.dizzy = Math.max(this.dizzy, 2.6);
    if (this.role === 'civil') { this.fright(w.eye, w); return; }
    this.last.copy(w.eye); this.seenT = 0;
    this.alert(w, 0.5);
  }
  /** Face to face with someone who has nothing in his hands: no need for a bullet. Returns null when it is not that kind of fight. */
  private brawl(dt: number, w: GuardWorld, dist: number, face: number): Move | null {
    if (this.dizzy > 0) { this.dizzy -= dt; this.st.daze = Math.min(1, (this.st.daze ?? 0) + dt * 5); this.path = []; return { speed: 0, face, aim: 0.1, crouch: 0.25 }; }
    if (!w.bare || dist > 3.1 || !this.sees || Math.abs(w.eye.y - this.pos.y - 1.6) > 1.1) { this.st.jab = Math.max(0, (this.st.jab ?? 0) - dt * 6); this.swing = -1; return null; }
    this.path = [];
    this.lull -= dt;
    if (this.swing >= 0) {
      const was = this.swing;
      this.swing += dt;
      // he draws back first, so that one can see it coming
      this.st.jab = this.swing < 0.34 ? 0.12 : Math.max(0, 1 - Math.abs(this.swing - 0.46) / 0.14);
      if (was < 0.44 && this.swing >= 0.44 && dist < 1.95) w.blow(this, 13);
      if (this.swing > 0.78) { this.swing = -1; this.lull = (0.55 + Math.random() * 0.9) * w.skill.react * 1.4; }
    } else if (dist < 1.75 && this.lull <= 0) this.swing = 0;
    const want = dist > 1.45 ? 1 : 0;
    if (want) this.path = [V().set(w.eye.x, 0, w.eye.z)];
    return { speed: want ? 2.3 : 0, face, aim: this.small ? 0 : 0.35, hold: true };
  }

  /** Seconds until the dart has done its work, and which way it drove him. */
  private doze = -1;
  private drove = V();
  private hitV = { x: 0, z: 0 };
  /** The upper body gives way in the direction of the blow, and swings back. */
  private thrown(dir: THREE.Vector3, k: number) {
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    this.hitV.x += (dir.x * c - dir.z * n) * k;
    this.hitV.z += (dir.x * n + dir.z * c) * k;
  }
  /** `slow`: a dart that is not in the head takes a moment. */
  hurt(dmg: number, from: THREE.Vector3, at: THREE.Vector3, dir: THREE.Vector3, w: GuardWorld, push = 4.2, slow = false) {
    this.hp -= dmg;
    this.st.flinch = 1;
    this.thrown(dir, 5.5);
    if (this.hp <= 0 && slow && this.doze < 0 && this.mood !== 'held' && this.seat < 0.1) {
      this.doze = 0.75 + Math.random() * 0.5;
      this.drove.copy(dir).setY(0).normalize();
      this.chat = null; this.errand = null;
      this.path = [];
      return true;
    }
    if (this.hp > 0) { this.last.copy(from); this.seenT = 0; this.alert(w, 0.25); return false; }
    // nobody dies: whoever is hit sleeps it off
    this.fall('ko', at, dir.clone().multiplyScalar(push), w);
    return true;
  }

  /** Goes limp. */
  fall(fate: Fate, at: THREE.Vector3, push: THREE.Vector3, w: GuardWorld) {
    if (this.mood === 'dead') return;
    this.pose();
    this.mood = 'dead';
    this.face.set(fate === 'ko' ? 1 : 0.78, 0.3, 0, 0.1);
    this.fate = fate;
    this.path = [];
    this.world_ = w.level;
    // a shove over an edge takes the whole body with it, not only the chest
    const over = fate === 'fell' || fate === 'drowned';
    this.rag = new Ragdoll(this.rig, w.level, over ? push.clone().multiplyScalar(0.72).add(this.vel) : this.vel, at, push);
    const g = this.gun;
    if (g) {
      this.rig.root.parent!.attach(g);
      this.gunVel.copy(this.vel).addScaledVector(push, 0.23).add(V().set((Math.random() - 0.5) * 1.2, 0.6, (Math.random() - 0.5) * 1.2));
      this.gunSpin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);
    }
    w.fell(this, fate);
  }
  /** Holds the body by the shoulders at p, or lets go. */
  carry(p: THREE.Vector3 | null) { if (this.rag) this.rag.hold = p; }
  hide() { this.hidden = true; this.rig.root.visible = false; if (this.gun) this.gun.visible = false; if (this.rag) this.rag.hold = null; }

  /** An arm closes around the neck. */
  seize() { this.doze = -1; this.mood = 'held'; this.path = []; this.vel.set(0, 0, 0); this.notice = 0; }

  alert(w: GuardWorld, delay = 0.45) {
    if (this.hidden) return;
    if (this.mood === 'dead' || this.mood === 'held' || this.doze >= 0 || this.bed) return;
    this.notice = 1;
    this.wary = true;
    if (this.role === 'civil') { this.fright(w.eye, w); return; }
    if (this.role === 'target') { if (this.mood !== 'panic') { this.mood = 'panic'; this.path = []; w.call(this, 'contact'); } return; }
    if (this.mood !== 'combat') { w.call(this, 'contact'); this.react = Math.max(delay, w.skill.react) + Math.random() * 0.3; this.path = []; this.plan = 'engage'; this.planT = 0.4 + Math.random() * 0.8; this.peeks = 0; }
    this.mood = 'combat';
  }
  /** Someone without a gun saw enough: they run to a guard, tell him, and hide. */
  fright(p: THREE.Vector3, w: GuardWorld) {
    if (this.mood === 'dead' || this.mood === 'held' || this.mood === 'panic' || this.bed) return;
    this.mood = 'panic';
    this.scare.copy(p);
    this.path = [];
    this.told = false;
    this.calmT = 0;
    let best = Infinity;
    this.helper = null;
    for (const g of w.people) if (g.alive && !g.hidden && (g.role === 'guard' || g.role === 'chief')) { const d = g.pos.distanceTo(this.pos); if (d < best && d < 60) { best = d; this.helper = g; } }
    w.call(this, 'help');
  }
  private flight(dt: number, w: GuardWorld): Move {
    const h = this.st.hands!, g = this.helper, safe = !this.told && g?.alive ? g.pos : V().set(this.safe[0], 0, this.safe[1]), x = safe.x - this.pos.x, z = safe.z - this.pos.z, d = Math.hypot(x, z), here = d < (this.told || !g ? 0.8 : 3) || (!this.told && !!g?.alive && d < 9 && w.level.clear(this.head, g.head));
    this.calmT += dt;
    for (const k in h) { const a = k as keyof Hands; h[a] += ((a === 'up' && this.told && here ? 1 : 0) - h[a]) * Math.min(1, dt * 5); }
    if (here && !this.told) { this.told = true; if (g?.alive) w.tell(this, g, this.scare); this.path = []; }
    if (here || (this.told && this.calmT > 20)) { if (this.calmT > 45) this.relax(); return { speed: 0, face: Math.atan2(this.scare.x - this.pos.x, this.scare.z - this.pos.z), crouch: 0.75 }; }
    if (!this.path.length) this.go(safe, w.level);
    return { speed: this.path.length ? 3.0 : 0, face: this.yaw };
  }
  /** Walks up to someone who should not be here and tells them to leave. */
  private escort(dt: number, w: GuardWorld, dist: number): Move {
    const face = Math.atan2(w.eye.x - this.pos.x, w.eye.z - this.pos.z), k = this.sees ? w.cover(this, dist) : 0;
    this.patience -= dt;
    if (!w.alive) { this.relax(); return { speed: 0, face }; }
    if (this.sees && w.grave(this)) { this.alert(w); return { speed: 0, face }; }
    if (this.sees && k <= 0) { w.call(this, 'gone'); this.relax(); return { speed: 0, face }; }
    if (!this.sees && this.seenT > 5) { w.call(this, 'gone'); this.relax(); return { speed: 0, face }; }
    if (this.patience < 4.2 && !this.warned) { this.warned = true; w.call(this, 'last'); }
    if (this.patience <= 0 && this.sees) { this.alert(w, 0.2); return { speed: 0, face }; }
    if (this.sees) { this.last.copy(w.eye); this.seenT = 0; }
    if (dist > 2.6 && !this.path.length) this.go(this.last, w.level);
    if (dist < 2.2) this.path = [];
    return { speed: this.path.length ? 1.9 : 0, face, aim: this.small ? 0 : 0.45 };
  }
  private warned = false;
  private told_ = 0;
  /** Staff tell a stranger off once. If he is still there a while later they fetch a guard. */
  private scold(dt: number, w: GuardWorld) {
    if (this.told_ === 0) w.call(this, 'leave');
    const t = (this.told_ += dt);
    if (t > 6 && t - dt <= 6) { w.call(this, 'last'); w.report(this, w.eye); }
  }

  /** A stun grenade went off in this one's face. */
  daze(t: number, w: GuardWorld) {
    if (this.mood === 'dead' || this.mood === 'held') return;
    this.blind = Math.max(this.blind, t);
    this.st.flinch = 1;
    this.path = [];
    this.burst = 0;
    w.call(this, 'blind');
    if (this.role === 'target' || this.mood === 'patrol') this.warn(this.pos, w);
  }
  /** Something is wrong, though nobody has seen who. */
  warn(p: THREE.Vector3, w: GuardWorld) {
    if (this.hidden) return;
    if (this.mood !== 'patrol' && this.mood !== 'suspect') return;
    this.wary = true;
    if (this.role === 'civil') return;
    if (this.role === 'target') { this.mood = 'panic'; this.path = []; return; }
    this.last.set(p.x + (Math.random() - 0.5) * 3, p.y, p.z + (Math.random() - 0.5) * 3);
    this.seenT = 0;
    this.notice = Math.max(this.notice, 0.4);
    this.mood = 'suspect';
    this.wait = 0.4 + Math.random();
    this.go(this.last, w.level);
  }
  /** Back to the round. */
  relax() {
    if (this.mood === 'dead' || this.mood === 'held') return;
    this.mood = 'patrol';
    this.notice = 0;
    this.path = [];
    this.there = false;
    this.fleeing = false;
    this.helper = null;
    this.late = 0.5;
  }

  private sense(dt: number, w: GuardWorld) {
    const s = this.st, eye = this.head, to = w.eye.clone().sub(eye), dist = to.length();
    const bearing = Math.atan2(to.x, to.z), off = Math.abs(turn(this.yaw + s.yaw, bearing));
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.12;
      const l = w.level, cone = this.mood === 'patrol' ? 0.95 : 1.35;
      const far = this.mood === 'combat' ? Math.max(45, this.range) : this.range * w.gloom;
      this.sees = w.alive && this.blind <= 0 && dist < far && (off < cone || dist < 1.1) && (l.clear(eye, w.eye) || l.clear(eye, w.eye.clone().setY(w.eye.y - 0.45))) && !w.hazy(eye, w.eye);
      this.thin = this.sees && dist > 1.6 ? w.veil(eye, w.eye) : 1;
      if (this.thin < 0.25 || (w.leafy && dist > 1.6)) this.sees = false;
      if (this.sees && this.mood === 'combat') { w.squad.spot.copy(w.eye); w.squad.spotT = 0; }
      if (this.mood === 'patrol' || this.mood === 'suspect') for (const b of w.people) {
        if (b.alive || b.hidden || b.found) continue;
        const c = b.chest, x = c.x - eye.x, z = c.z - eye.z, d = Math.hypot(x, z);
        // whoever lies among leaves is found by those who all but step on him
        if (d < 13 && (d < 3 || !l.flora?.nest(c, 0.25)) && Math.abs(turn(this.yaw, Math.atan2(x, z))) < 0.95 && l.clear(eye, c.clone().setY(Math.max(c.y, l.ground(c.x, c.z)) + 0.25))) { w.found(this, b); break; }
      }
    }
    const cover = this.sees ? w.cover(this, dist) : 0;
    if (this.sees && cover > 0) {
      const rate = (w.visible * this.thin * cover * w.acuity * w.gloom * (28 / Math.max(28, this.range) + (this.range > 28 ? 0.6 : 0)) * (this.mood === 'patrol' ? 1 : 1.8) * (this.wary ? 1.35 : 1) * (off < 0.45 ? 1.5 : 0.8) * 7) / (dist + 2.5);
      this.notice = Math.min(1, this.notice + rate * dt);
      if (this.mood !== 'patrol' || this.notice > 0.4) { this.last.copy(w.eye); this.seenT = 0; }
      if (this.notice >= 1 && this.mood !== 'escort') {
        if (w.grave(this)) { if (this.role !== 'civil') { w.squad.spot.copy(w.eye); w.squad.spotT = 0; } this.alert(w); }
        else if (this.role === 'target') this.notice = 0.6;
        else if (this.role === 'civil') this.scold(dt, w);
        else { this.mood = 'escort'; this.patience = 9; this.warned = false; this.path = []; w.call(this, 'leave'); }
      } else if (this.notice > 0.4 && this.mood === 'patrol' && this.role !== 'civil') { this.mood = 'suspect'; this.wait = 1.4; this.path = []; w.call(this, cover < 1 ? 'who' : 'huh'); }
    } else {
      this.seenT += dt;
      if (this.mood !== 'combat' && this.mood !== 'panic') this.notice = Math.max(0, this.notice - dt * 0.10);
      if (this.seenT > 25) this.told_ = 0;
    }
    return dist;
  }

  /** Goes somewhere of his own accord, along these points, and nothing takes his mind off it. `look`: how long he stands there and looks round, back to where he came from. */
  trek: Trek | null = null;
  /** Sets off, at so many metres a second. */
  set_off(way: Trek['way'], speed: number) { this.relax(); this.errand = null; this.heed = 0; this.chat = null; this.late = 0; this.path = []; this.trek = { way, speed, i: 0, hold: 0, face: this.yaw, on: false, done: false, tries: 0 }; }
  /** That is over, and the usual round goes on. */
  settle() { if (!this.trek) return; this.trek = null; this.path = []; this.there = false; this.late = 0.2; }
  private hike(dt: number, w: GuardWorld): Move {
    const t = this.trek!, h = this.st.hands;
    if (h) for (const k in h) { const on = t.act === k && (t.hold > 0 || t.done) ? 1 : 0; h[k as keyof Hands] += (on - h[k as keyof Hands]) * Math.min(1, dt * 5); }
    if (t.done) return { speed: 0, face: t.face };
    if (t.hold > 0) { t.hold -= dt; return { speed: 0, face: t.face + Math.sin(t.hold * 1.9) * 0.55 }; }
    if (!this.path.length) {
      const q = t.way[t.i], near = Math.hypot(q.at[0] - this.pos.x, q.at[1] - this.pos.z) < 0.9;
      if (t.on && !near && t.tries++ < 6) { this.go(V().set(q.at[0], 0, q.at[1]), w.level); return { speed: t.speed, face: this.yaw }; }
      if (t.on) {
        t.on = false; t.act = q.act; t.i++;
        if (t.i >= t.way.length) { t.done = true; t.face = q.face ?? this.yaw; return { speed: 0, face: t.face }; }
        if (q.look) { t.hold = q.look; t.face = q.face ?? this.yaw + Math.PI; return { speed: 0, face: t.face }; }
      }
      const n = t.way[t.i]; t.on = true; t.tries = 0; this.go(V().set(n.at[0], 0, n.at[1]), w.level);
    }
    return { speed: t.speed, face: this.yaw };
  }
  /** Does not notice who comes up behind him. */
  unaware = false;
  /** The usual round, stop by stop. */
  private routine(dt: number, w: GuardWorld): Move {
    const h = this.st.hands, s = this.stop;
    if (this.trek) return this.hike(dt, w);
    // somebody comes up and wants something
    if (this.heed > 0) {
      this.heed -= dt;
      if (!(this.there && s.act === 'sit')) {
        if (h) for (const k in h) h[k as keyof Hands] *= Math.exp(-dt * 5);
        return { speed: 0, face: Math.atan2(w.eye.x - this.pos.x, w.eye.z - this.pos.z) };
      }
    }
    if (this.errand) {
      const e = this.errand, l = Math.hypot(e.p.x - this.pos.x, e.p.z - this.pos.z);
      if (h) for (const k in h) h[k as keyof Hands] *= Math.exp(-dt * 5);
      if (this.path.length && !e.there && l > 1.6) return { speed: 3.1, face: this.yaw };
      if (!e.there) { e.there = true; this.path = []; }
      if ((e.t -= dt) <= 0) { this.errand = null; this.wary = true; this.late = 0.2; }
      return { speed: 0, aim: 0.3, face: Math.atan2(e.p.x - this.pos.x, e.p.z - this.pos.z) + Math.sin(e.t * 0.7) * 0.8 };
    }
    // waits behind a door until the lights are back
    if (!!this.refuge !== this.hiding) { this.hiding = !!this.refuge; this.there = false; const q = this.refuge; if (q) this.go(V().set(q[0], 0, q[1]), w.level); else this.go(V().set(s.x, 0, s.z), w.level); }
    if (this.hiding) { if (h) for (const k in h) h[k as keyof Hands] *= Math.exp(-dt * 4); return { speed: this.path.length ? this.pace * 1.25 : 0, face: this.path.length ? this.yaw : this.yaw + Math.sin(performance.now() * 0.0007) * dt * 0.5 }; }
    if (this.late > 0) { this.late -= dt; if (this.late <= 0) { this.there = false; this.go(V().set(s.x, 0, s.z), w.level); } }
    // a bodyguard goes where his charge goes, a moment later
    else if (this.ward && this.ward.calm && this.ward.leg !== this.leg) { this.leg = this.ward.leg; this.late = 1.1; }
    if (h) for (const k in h) { const a = k as keyof Hands, on = this.there && (s.act === a || s.also === a) ? 1 : 0; h[a] += (on - h[a]) * Math.min(1, dt * 4); }
    if (this.path.length || this.late > 0) return { speed: this.path.length ? this.pace : 0, face: this.yaw };
    if (!this.there) { this.there = true; this.wait = s.wait ?? 1.5 + Math.random() * 3; w.arrive(this, s); }
    this.wait -= dt;
    if (this.wait <= 0 && !this.ward && this.stops.length > 1) this.next(w.level);
    // whoever was pushed aside goes back to the spot
    else if (this.there && !this.seat && s.act !== 'sit' && Math.hypot(s.x - this.pos.x, s.z - this.pos.z) > 1.2 && this.dry <= 0) { this.there = false; this.go(V().set(s.x, 0, s.z), w.level); }
    return { speed: 0, face: this.stare ?? s.face ?? this.yaw };
  }
  /** Drops everything and runs somewhere, stays for a while and then goes back to his round. */
  private errand: { p: THREE.Vector3; t: number; there: boolean } | null = null;
  rush(p: THREE.Vector3, seconds: number, l: Level) { this.trek = null; this.errand = { p: p.clone(), t: seconds, there: false }; this.there = false; this.heed = 0; this.go(p, l); }
  get rushing() { return !!this.errand; }
  next(l: Level) {
    for (let i = 0; i < this.stops.length; i++) { this.leg = (this.leg + 1) % this.stops.length; if (!this.stop.tag || !this.skip.has(this.stop.tag)) break; }
    this.there = false;
    this.go(V().set(this.stop.x, 0, this.stop.z), l);
  }

  private search(dt: number, w: GuardWorld): Move {
    this.wait -= dt;
    const m: Move = { speed: 0, aim: this.role === 'target' ? 0 : 0.55, face: Math.atan2(this.last.x - this.pos.x, this.last.z - this.pos.z) };
    if (this.wait <= 0 && this.role !== 'target') {
      if (this.path.length) m.speed = 1.35;
      else if (this.seenT < 1.5) this.go(this.last, w.level);
      else { this.wait = 1.2; this.want.set(this.last.x + (Math.random() - 0.5) * 5, 0, this.last.z + (Math.random() - 0.5) * 5); this.go(this.want, w.level); }
    }
    if (this.seenT > (this.role === 'target' ? 5 : 14) && this.notice <= 0.05) { this.relax(); w.call(this, 'calm'); }
    return m;
  }

  private set(p: Plan, t = 0) { this.plan = p; this.planT = t; this.path = []; }
  /** Looks for somewhere to hide; without one the fight goes on in the open. */
  private seek(w: GuardWorld) {
    const taken: THREE.Vector3[] = [];
    for (const g of w.people) if (g !== this && g.alive && g.mood === 'combat') taken.push(g.spotAt?.at ?? g.pos);
    this.spotAt = w.level.cover(this.pos, w.squad.spot, taken, this.ward ? 5 : 8);
    if (!this.spotAt) { this.set('engage', 1.2); return; }
    this.set('cover', 6);
    this.go(this.spotAt.at, w.level);
  }
  /** Round the player through other rooms rather than down the line of fire. */
  private circle(w: GuardWorld) {
    const s = w.squad.spot, x = s.x - this.pos.x, z = s.z - this.pos.z, l = Math.hypot(x, z) || 1, a = this.pos.clone();
    for (const k of [4, 2.6, 5.5]) {
      const to = V().set(s.x + (x / l) * k, 0, s.z + (z / l) * k);
      if (!w.level.free(to.x, to.z)) continue;
      const path = w.level.path(this.pos, to, (X, Z) => {
        const t = Math.max(0, Math.min(1, ((X - a.x) * x + (Z - a.z) * z) / (l * l))), h = Math.hypot(X - a.x - x * t, Z - a.z - z * t);
        return h < 2.4 ? 5 : 0;
      });
      if (path.length > 1) { this.set('flank', 14); this.path = path; w.squad.flankers.add(this); w.call(this, 'flank'); return true; }
    }
    return false;
  }

  /** Fires in bursts while the sights are on. Without seeing anybody it keeps heads down. */
  private shootAt(w: GuardWorld, dist: number, face: number, blindly: boolean) {
    const s = this.st;
    if (this.react > 0 || s.reload > 0 || this.cd > 0) return;
    if (this.burst <= 0) this.burst = blindly ? 2 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3) + (dist < 6 ? 3 : 0);
    if (Math.abs(turn(this.yaw, face)) > 0.14 || s.aim < 0.93 || !w.squad.mayFire(this, w.skill.turns)) return;
    this.fire(w, dist, blindly);
    this.burst--;
    this.cd = this.burst > 0 ? (this.small ? 0.24 : 0.095) : (0.42 + Math.random() * 0.6) * [2.1, 1, 0.8][w.skill.tactics];
    if (--this.ammo <= 0) this.refill(w);
  }
  private refill(w: GuardWorld) {
    this.ammo = this.small ? 15 : 30;
    this.st.reload = 1;
    this.burst = 0;
    w.call(this, 'reload');
    if (w.skill.tactics && this.plan !== 'hide') this.seek(w);
  }

  private fight(dt: number, w: GuardWorld, dist: number): Move {
    const s = this.st, k = w.skill, q = w.squad, l = w.level;
    if (this.frags < 0) this.frags = k.frags >= 1 ? Math.round(k.frags) : Math.random() < k.frags ? 1 : 0;
    this.react -= dt;
    this.cd -= dt;
    this.planT -= dt;
    this.focus = Math.max(0, Math.min(1, this.focus + (this.sees ? dt / 2.2 : -dt / 1.5)));
    const aimAt = this.sees ? this.last : q.spot, dx = aimAt.x - this.pos.x, dz = aimAt.z - this.pos.z, face = Math.atan2(dx, dz);
    const m: Move = { speed: 0, face, aim: 1, pitch: -Math.atan2(aimAt.y - 0.18 - 1.45 - this.pos.y, Math.hypot(dx, dz)) };
    if (!w.alive) { this.relax(); return m; }
    if (this.blind > 0) { m.aim = 0; m.crouch = 0.5; m.face = this.yaw + Math.sin(this.blind * 5) * 0.4; return m; }
    { const b = this.brawl(dt, w, dist, face); if (b) return b; }
    // nobody argues with a grenade
    const bomb = this.plan !== 'scatter' && w.danger(this.pos);
    if (bomb) {
      const a = Math.atan2(this.pos.x - bomb.x, this.pos.z - bomb.z);
      this.set('scatter', 2.6);
      for (const o of [0, 0.8, -0.8, 1.6, -1.6]) { const to = V().set(this.pos.x + Math.sin(a + o) * 6.5, 0, this.pos.z + Math.cos(a + o) * 6.5); if (l.free(to.x, to.z)) { this.go(to, l); if (this.path.length) break; } }
    }

    if (this.plan === 'scatter') {
      if (this.planT <= 0 || !this.path.length) this.set('engage', 0.5);
      return { speed: this.path.length ? k.run + 0.4 : 0, face, aim: 0.2, crouch: this.path.length ? 0 : 0.7 };
    }
    if (!k.tactics) {
      // green: stands there, shoots, and now and then takes a few steps
      if (this.sees) {
        this.shootAt(w, dist, face, false);
        if (!this.path.length && Math.random() < dt * 0.45) { const a = Math.random() * 6.3, r = 1 + Math.random() * 1.6; this.want.set(this.pos.x + Math.cos(a) * r, 0, this.pos.z + Math.sin(a) * r); if (l.free(this.want.x, this.want.z) && l.clear(this.want.clone().setY(l.ground(this.want.x, this.want.z) + 1.5), w.eye)) this.go(this.want, l); }
        m.speed = this.path.length ? 1.3 : 0;
        m.hold = true;
        return m;
      }
      return this.hunt(m, w, 1.5);
    }

    if (this.plan === 'engage') {
      if (this.sees) this.shootAt(w, dist, face, false); else if (q.spotT > 1.5) this.set('hunt', 1);
      this.sidestep(m, dt, w, 1.5);
      if (this.planT <= 0 || s.flinch > 0.5) {
        const open = this.ward ? 0 : k.tactics > 1 ? 2 : 1;
        if (q.flankers.size < open && Math.random() < 0.5 && w.people.some((g) => g !== this && g.mood === 'combat') && this.circle(w)) return m;
        this.seek(w);
      }
      return m;
    }
    if (this.plan === 'cover') {
      if (!this.path.length || this.planT <= 0) { this.set('hide', (0.5 + Math.random() * 1.1) * k.hide); return m; }
      return { speed: k.run, face, aim: 0.35, crouch: 0.15 };
    }
    if (this.plan === 'hide') {
      m.aim = 0.5;
      m.crouch = this.spotAt?.low ? 1 : 0.35;
      if (this.ammo < 11 && s.reload <= 0) this.refill(w);
      if (this.frags > 0 && q.fragT <= 0 && q.spotT < 7 && q.still > 3.5 && dist > 5.5 && dist < 17) { this.frags--; q.fragT = 9 + Math.random() * 6; w.call(this, 'frag'); w.lob(this, q.spot.clone()); this.planT = 1.2; }
      // cover that no longer covers
      if (this.sees && this.planT < 0.4 && !this.spotAt?.low) this.planT = 0;
      if (this.planT <= 0 && s.reload <= 0) {
        if (q.spotT > 6) this.set('hunt', 1);
        else if (++this.peeks > 2 + Math.floor(Math.random() * 2)) { this.peeks = 0; if (q.flankers.size < 1 && !this.ward && this.circle(w)) return m; w.call(this, 'push'); this.seek(w); }
        else { this.set('peek', 1.0 + Math.random() * 1.2); if (this.spotAt) this.path = [this.spotAt.peek.clone()]; }
      }
      return m;
    }
    if (this.plan === 'peek') {
      m.speed = this.path.length ? 2.0 : 0;
      m.hold = true;
      m.crouch = 0;
      if (this.sees) this.shootAt(w, dist, face, false);
      else if (!this.path.length && q.spotT < 3.5) this.shootAt(w, dist, face, true);
      if (this.planT <= 0 || s.flinch > 0.5) { this.set('cover', 3); if (this.spotAt) this.path = [this.spotAt.at.clone()]; }
      return m;
    }
    if (this.plan === 'flank') {
      if (this.sees && dist < 11) { q.flankers.delete(this); this.set('engage', 1.6 + Math.random()); return m; }
      if (!this.path.length || this.planT <= 0) { q.flankers.delete(this); this.set('hunt', 1); }
      return { speed: dist < 6 ? 1.9 : k.run, face, aim: dist < 8 ? 0.8 : 0.3 };
    }
    return this.hunt(m, w, k.tactics > 1 ? 2.5 : 1.9);
  }

  /** Out of sight: closes in on where the player was last seen, then looks around there. */
  private hunt(m: Move, w: GuardWorld, speed: number): Move {
    const q = w.squad;
    if (this.sees) { this.plan = 'engage'; this.planT = 0.5 + Math.random() * 0.8; this.path = []; return m; }
    if (!this.path.length) {
      if (q.spotT < 4) this.go(q.spot, w.level);
      else if (q.spotT > 20) { this.mood = 'suspect'; this.wait = 1; this.notice = 0.5; this.last.copy(q.spot); this.seenT = 0; w.call(this, 'lost'); return m; }
      else { const r = 3 + q.spotT * 0.4; this.want.set(q.spot.x + (Math.random() - 0.5) * r * 2, 0, q.spot.z + (Math.random() - 0.5) * r * 2); if (w.level.free(this.want.x, this.want.z)) this.go(this.want, w.level); }
    }
    m.speed = this.path.length ? speed : 0;
    m.aim = 0.85;
    return m;
  }
  /** Never stands still in the open. */
  private sidestep(m: Move, dt: number, w: GuardWorld, speed: number) {
    if ((this.strafeT -= dt) <= 0) { this.strafeT = 0.5 + Math.random() * 0.8; this.strafe = Math.random() < 0.2 ? 0 : Math.random() < 0.5 ? -1 : 1; }
    if (!this.strafe) return;
    const x = this.pos.x + Math.cos(m.face) * this.strafe * 0.7, z = this.pos.z - Math.sin(m.face) * this.strafe * 0.7;
    if (!w.level.free(x, z)) { this.strafe = -this.strafe; return; }
    this.path = [V().set(x, 0, z)];
    m.speed = speed;
    m.hold = true;
  }

  /** The target hides, and in the end makes a run for it. */
  private panic(dt: number, w: GuardWorld): Move {
    const h = this.st.hands!, [x, z] = this.fleeing ? this.exit : this.safe, d = Math.hypot(x - this.pos.x, z - this.pos.z);
    for (const k in h) { const a = k as keyof Hands; h[a] += ((a === 'up' && d < 0.8 && !this.fleeing ? 1 : 0) - h[a]) * Math.min(1, dt * 5); }
    if (d < 0.7) { if (this.fleeing) this.escaped = true; return { speed: 0, face: Math.atan2(w.eye.x - this.pos.x, w.eye.z - this.pos.z), crouch: 0.8 }; }
    if (!this.path.length) this.go(V().set(x, 0, z), w.level);
    return { speed: this.path.length ? (this.fleeing ? 3.1 : 2.6) : 0, face: this.yaw };
  }

  update(dt: number, w: GuardWorld) {
    if (this.hidden) return;
    const dead = this.mood === 'dead';
    if (dead) {
      if (this.rag!.update(dt)) { this.moved = true; this.rig.root.updateMatrixWorld(true); at_.copy(this.chest); w.level.probe(at_.setY(at_.y + 0.25), this.probe); }
      this.bounds.center.copy(this.rig.at.hips);
      if (this.gun) this.dropGun(dt);
      return;
    }
    if (this.bed) { if (this.doze < 0) return this.rests(dt); this.fall('ko', this.head, V(), w); return; }
    const s = this.st;
    let m: Move = { speed: 0, face: this.yaw };
    this.blind = Math.max(0, this.blind - dt);
    this.dry -= dt;
    this.saying -= dt;
    this.clock += dt;
    if (this.doze >= 0) m = this.reel(dt, w);
    else if (this.chat !== null && this.mood === 'patrol') {
      const h = s.hands;
      if (h) for (const k in h) { const a = k as keyof Hands; h[a] += ((a === 'talk' && this.saying > 0 ? 1 : a === 'sit' ? h.sit && this.stop.act === 'sit' ? 1 : 0 : 0) - h[a]) * Math.min(1, dt * 5); }
      m = { speed: 0, face: this.chat };
    } else if (this.mood !== 'held') {
      const dist = this.sense(dt, w);
      if (this.sick >= 0) m = this.dying(dt, w);
      else if (this.blind > 0 && this.mood !== 'combat') m = { speed: 0, face: this.yaw + Math.sin(this.blind * 5) * 0.4, crouch: 0.5 };
      else if (this.mood === 'patrol') m = this.routine(dt, w);
      else if (this.mood === 'suspect') m = this.search(dt, w);
      else if (this.mood === 'escort') m = this.escort(dt, w, dist);
      else if (this.mood === 'panic' && this.role === 'civil') m = this.flight(dt, w);
      else if (this.mood === 'panic') m = this.panic(dt, w);
      else if (this.mood === 'combat') m = this.fight(dt, w, dist);
    }
    if (!this.alive) return;
    this.move(m, dt, w);
    s.reload = Math.max(0, s.reload - dt / 2.4);
    if (this.small) { const want = this.mood === 'combat' ? 1 : 0; s.draw = Math.max(0, Math.min(1, s.draw! + (want ? dt * 3 : -dt * 1.5))); this.gun!.visible = s.draw > 0.5; if (want && s.draw < 1) this.react = Math.max(this.react, 0.12); }
  }

  /** Staggers back, reaches for where it stings, and his legs give way. */
  private reel(dt: number, w: GuardWorld): Move {
    this.doze -= dt;
    const k = 1 - Math.max(0, Math.min(1, this.doze / 1.0)), h = this.st.hands;
    this.st.daze = Math.min(1, (this.st.daze ?? 0) + dt * 2.5);
    if (h) for (const a in h) h[a as keyof Hands] += ((a === 'throat' ? 0.7 : 0) - h[a as keyof Hands]) * Math.min(1, dt * 7);
    if (this.doze <= 0) { this.fall('ko', this.head, this.drove.clone().multiplyScalar(1.7).setY(-0.2), w); return { speed: 0, face: this.yaw }; }
    this.path = [this.pos.clone().addScaledVector(this.drove, 1)];
    return { speed: 1.5 * (1 - k * 0.7), face: this.yaw, crouch: 0.15 + 0.55 * k, hold: true };
  }
  private dying(dt: number, w: GuardWorld): Move {
    const h = this.st.hands!;
    this.sick += dt;
    const k = Math.min(1, Math.max(0, (this.sick - 3) / 1.2));
    for (const a in h) h[a as keyof Hands] += ((a === 'throat' ? k : 0) - h[a as keyof Hands]) * Math.min(1, dt * 6);
    if (this.sick > 6.5) { this.fall('poison', this.head, V().set(Math.sin(this.yaw) * 0.6, 0, Math.cos(this.yaw) * 0.6), w); return { speed: 0, face: this.yaw }; }
    return { speed: 0, face: this.yaw + (this.sick > 3 ? Math.sin(this.sick * 3) * 0.3 * dt * 20 : 0), crouch: k * 0.6 };
  }

  private move(m: Move, dt: number, w: GuardWorld) {
    const s = this.st, aim = m.aim ?? 0;
    let face = m.face;
    // follow the path; keep the gun on the threat while moving
    const mv = step_.set(0, 0, 0), seated = this.mood === 'patrol' && !this.trek && this.there && this.stop.act === 'sit';
    this.seat += ((seated ? 1 : 0) - this.seat) * Math.min(1, dt * 3);
    if (this.seat < 0.02) this.seat = 0;
    if (m.speed > 0 && this.path.length) {
      w.pass(this.pos, this.path[0]);
      mv.copy(this.path[0]).sub(this.pos).setY(0);
      if (mv.length() < 0.18) { this.path.shift(); mv.set(0, 0, 0); }
      else mv.normalize().multiplyScalar(m.speed);
      if (!m.hold && mv.lengthSq() > 0.01) face = Math.atan2(mv.x, mv.z);
      // a colleague in the way must not hold anyone up for ever
      if ((this.stuck += dt) > 1.5) {
        if (this.path.length && this.from.distanceTo(this.pos) < 0.3) { const e = this.path.at(-1)!; this.path.shift(); if (!this.path.length || Math.random() < 0.7) this.go(e, w.level); }
        this.from.copy(this.pos);
        this.stuck = 0;
      }
    }
    this.vel.lerp(mv, Math.min(1, dt * 7));
    const ax = this.pos.x, az = this.pos.z;
    this.pos.addScaledVector(this.vel, dt);
    if (!seated) for (const o of w.people) if (o !== this && o.alive && !o.hidden && o.mood !== 'held') {
      const x = this.pos.x - o.pos.x, z = this.pos.z - o.pos.z;
      if (x > 0.58 || x < -0.58 || z > 0.58 || z < -0.58) continue;
      const d = Math.sqrt(x * x + z * z);
      if (d < 0.58 && d > 1e-3) { const k = ((0.58 - d) / d) * Math.min(1, dt * 6); this.pos.x += x * k + z * k * 0.5; this.pos.z += z * k - x * k * 0.5; }
    }
    if (seated) { this.pos.x += (this.stop.x - this.pos.x) * Math.min(1, dt * 3); this.pos.z += (this.stop.z - this.pos.z) * Math.min(1, dt * 3); }
    else if (this.mood !== 'held') w.level.resolve(this.pos, 0.26, this.pos.y + 0.34, this.pos.y + 1.7);
    const floor = this.depth !== null ? this.depth : seated || !this.placed ? w.level.ground(this.pos.x, this.pos.z) : w.level.tread(this.pos, ax, az, this.pos.y);
    this.pos.y = this.placed ? this.pos.y + (floor - this.pos.y) * Math.min(1, dt * 12) : floor;
    this.placed = true;
    const d = turn(this.yaw, face);
    this.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * (aim > 0.9 ? 6.0 : m.speed > 2 ? 7 : 3.2) * Math.min(1, Math.abs(d) * 2.5 + 0.1));
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    s.vx = this.vel.x * c - this.vel.z * n;
    s.vz = this.vel.x * n + this.vel.z * c;
    const k = Math.min(1, dt * 7), held = this.mood === 'held' ? 1 : 0;
    s.aim += (aim - s.aim) * Math.min(1, dt * 8);
    if (aim === 1 && s.aim > 0.97) s.aim = 1;
    s.pitch += ((m.pitch ?? 0) - s.pitch) * k;
    s.held += (held - s.held) * Math.min(1, dt * 9);
    s.crouch += (((m.crouch ?? 0) + held * 0.45) - s.crouch) * k * (held ? 0.35 : 1);
    s.yaw += ((aim > 0.9 ? Math.max(-0.7, Math.min(0.7, turn(this.yaw, face))) : 0) - s.yaw) * k;
    s.flinch *= Math.exp(-dt * 7);
    if (s.hx || s.hz || this.hitV.x || this.hitV.z) for (let i = 0; i < 2; i++) {
      const q = dt / 2, v = this.hitV;
      v.x += (-(s.hx ?? 0) * 190 - v.x * 13) * q; v.z += (-(s.hz ?? 0) * 190 - v.z * 13) * q;
      s.hx = (s.hx ?? 0) + v.x * q; s.hz = (s.hz ?? 0) + v.z * q;
      if (Math.abs(s.hx) + Math.abs(s.hz) + Math.abs(v.x) + Math.abs(v.z) < 1e-3) { s.hx = s.hz = v.x = v.z = 0; }
    }
    if (this.dizzy <= 0) { if (s.daze) s.daze = Math.max(0, s.daze - dt * 2); if (this.wind < 100) this.wind = Math.min(100, this.wind + dt * 3); }
    s.kick *= Math.exp(-dt * 16);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    this.body.tick(s, dt);
    this.stale = true;
    // where the joints are follows later, if anyone looks; where the person is, now
    const r = this.rig.root;
    r.updateMatrix();
    r.matrixWorld.copy(r.matrix);
    if (this.body.stepped) w.step(this.pos);
  }

  private fire(w: GuardWorld, dist: number, blindly = false) {
    this.pose();
    const m = this.gun!.localToWorld(this.small ? V().set(0, 0.03, 0.17) : V().set(0, 0.045, 0.59)), at = blindly ? w.squad.spot : w.eye;
    const d = at.clone().setY(at.y - 0.22).sub(m).normalize();
    // it takes a moment to get someone into the sights, and longer when they keep moving
    const sp = (0.030 + 0.35 / (dist + 2)) * (2.4 - 1.4 * this.focus) * w.skill.spread * (this.vel.length() > 0.8 ? 1.3 : 1) * (1 + w.rush * 0.16) * (blindly ? 1.6 : 1);
    d.x += (Math.random() - 0.5) * sp * 2; d.y += (Math.random() - 0.5) * sp * 1.6; d.z += (Math.random() - 0.5) * sp * 2;
    this.st.kick = 1;
    w.shoot(this, m, d.normalize());
  }

  private dropGun(dt: number) {
    const g = this.gun!, v = this.gunVel;
    if (v.lengthSq() < 1e-6) return;
    v.y -= 9.8 * dt;
    g.position.addScaledVector(v, dt);
    const l = this.gunSpin.length();
    if (l > 0.01) g.rotateOnWorldAxis(this.gunSpin.clone().divideScalar(l), l * dt);
    const low = this.world_!.ground(g.position.x, g.position.z) + 0.045;
    if (g.position.y < low) {
      g.position.y = low;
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
