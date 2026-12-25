import * as THREE from 'three';
import type { Guard, GuardWorld } from './guard';
import type { Player } from './player';
import type { Sound } from './sound';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Seconds of a straight punch and of a hook, and when it lands. */
const LONG = 0.34, LAND = 0.11;

/** Bare hands: fists that come up when they are needed, punches left and right, and a guard to hide behind. */
export class Fists {
  /** 0 hands down, 1 fists before the face. */
  up = 0;
  /** Behind the forearms? */
  block = false;
  private hot = 0;
  private t = -1;
  private side = 1;
  private hard = false;
  private landed = false;
  private chain = 0;
  private rest = 0;
  private wait = 0;
  private p: Player;
  private snd: Sound;
  private people: () => Guard[];
  private world: GuardWorld;
  /** Somebody has seen this, or heard it. */
  onPunch?: (at: THREE.Vector3) => void;
  constructor(p: Player, snd: Sound, people: () => Guard[], world: GuardWorld) { this.p = p; this.snd = snd; this.people = people; this.world = world; }

  /** Hands that hold nothing. */
  get free() { const p = this.p; return (p.away || p.bare) && !p.free && !p.seat && !p.load && !p.climbing && p.hp > 0; }
  /** Somebody within arm's reach, in front. */
  private near(r: number, wide = 0.75) {
    const p = this.p, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    let best: Guard | null = null, d = r;
    for (const g of this.people()) {
      if (!g.alive || g.hidden || g.mood === 'held' || Math.abs(g.pos.y - p.pos.y) > 1.2) continue;
      const x = g.pos.x - p.pos.x, z = g.pos.z - p.pos.z, l = Math.hypot(x, z);
      if (l < d && (x * fx + z * fz) / (l || 1) > wide) { d = l; best = g; }
    }
    return best;
  }
  /** Is a click meant as a blow, not as a wish for the gun? */
  get wanted() { return this.free && (this.p.bare || this.hot > 0 || !!this.near(2.2)); }
  /** Is there a fight, or somebody near enough to start one with? */
  get due() { return this.free && (this.hot > 0 || !!this.near(1.9, 0.8)); }
  /** How far out the fist is, 0..1. */
  get swing() { return this.t < 0 ? 0 : Math.sin(Math.min(1, this.t / LONG) * Math.PI); }

  hit() {
    if (!this.free || this.rest > 0 || (this.t >= 0 && this.t < LONG * 0.62)) return;
    this.t = 0;
    this.landed = false;
    this.side = -this.side;
    this.chain = this.wait > 0 ? this.chain + 1 : 0;
    // every third one is a hook with the shoulder behind it
    this.hard = this.chain % 3 === 2;
    this.wait = 0.9;
    this.hot = 5;
    this.snd.swing(this.hard);
  }
  /** Somebody strikes at the player. Returns what is left of the blow. */
  take(dmg: number, from: THREE.Vector3) {
    const p = this.p, a = Math.atan2(from.x - p.pos.x, from.z - p.pos.z), facing = Math.cos(a - p.yaw) > 0.45;
    this.hot = 5;
    if (this.block && this.free && facing) { this.snd.punch(p.eye, false); p.rock(0.12); this.rest = Math.max(this.rest, 0.12); return dmg * 0.18; }
    this.snd.punch(p.eye, true);
    p.rock(0.4);
    return dmg;
  }

  update(dt: number, block: boolean) {
    const p = this.p;
    this.hot -= dt; this.rest -= dt; this.wait -= dt;
    this.block = block && this.free;
    if (this.block) this.hot = Math.max(this.hot, 1.2);
    const want = this.free && this.hot > 0 ? 1 : 0;
    this.up += (want - this.up) * Math.min(1, dt * 11);
    if (!this.free) { this.t = -1; if (this.up < 0.02 && this.mine) { p.reach = null; this.mine = false; } return; }
    if (this.up < 0.02) { if (this.mine) { p.reach = null; this.mine = false; } return; }
    // ---- where the hands are
    const f = V(0, 0, 1).applyEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')), l = V(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), u = V(0, 1, 0), low = (1 - this.up) * 0.5, sway = Math.sin(performance.now() * 0.004) * 0.008;
    const at = (s: number) => {
      const b = this.block ? 1 : 0, c = p.eye.clone().addScaledVector(f, 0.40 - b * 0.06).addScaledVector(l, s * (0.135 - b * 0.055)).addScaledVector(u, -0.215 + b * 0.10 - low + sway * s);
      if (this.t >= 0 && s === this.side) {
        const k = ease(0, LAND, this.t) * (1 - ease(LAND + 0.03, LONG, this.t)), to = p.eye.clone().addScaledVector(f, this.hard ? 0.70 : 0.84).addScaledVector(l, this.hard ? -s * 0.10 : s * 0.015).addScaledVector(u, -0.10);
        // a hook goes round, a straight one straight
        const mid = this.hard ? Math.sin(k * Math.PI) * 0.16 : 0;
        c.lerp(to, k).addScaledVector(l, s * mid);
      }
      return c;
    };
    p.reach = { L: at(1), R: at(-1), how: 'fist' };
    this.mine = true;
    if (this.t < 0) return;
    this.t += dt;
    if (!this.landed && this.t >= LAND) {
      this.landed = true;
      const g = this.near(1.62, 0.6);
      if (g) {
        const from = V(g.pos.x - p.pos.x, 0, g.pos.z - p.pos.z).normalize(), behind = Math.cos(g.yaw - Math.atan2(from.x, from.z)) > 0.3;
        this.snd.punch(g.head, this.hard);
        p.jar = Math.min(1.4, p.jar + 0.25);
        g.strike((this.hard ? 34 : 19) * (behind ? 2.2 : 1), from, this.world);
        this.onPunch?.(g.pos);
      } else { this.rest = 0.10; this.onMiss?.(); }
    }
    if (this.t > LONG) this.t = -1;
  }
  private mine = false;
  /** The fist met nobody: maybe something else is in its way. */
  onMiss?: () => void;
}
