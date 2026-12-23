import * as THREE from 'three';
import { Checks } from './checks';
import type { Fate, Guard, GuardWorld, Stop } from './guard';
import type { Birds, Load, Logs, Tree, Wagon } from './hazard';
import type { Goal, Hud, Mark, Prompt } from './hud';
import type { Level } from './level';
import { CONTROL_LINES, CRIES, ENDINGS, SCOLDS, TARGET_LINES, TRADE, VOICES, reel, short, type Bark, type Difficulty, type Line, type MissionDef, type Zone } from './missions';
import type { Player } from './player';
import type { Clue, Riddle, Secret } from './riddle';
import type { Sound } from './sound';
import type { Door, Things } from './things';

/** What a mission needs from the game around it. */
export interface Stage {
  level: Level; player: Player; guards: Guard[]; targets: Guard[]; world: GuardWorld; snd: Sound; hud: Hud; things: Things;
  props: Record<string, THREE.Object3D>;
  tree?: Tree; logs?: Logs; load?: Load; wagon?: Wagon; birds?: Birds;
  noise(p: THREE.Vector3, r: number, loud: boolean): void;
  /** The sleeves change with the clothes. */
  dress(sleeve: [number, number, number]): void;
  finish(r: Result): void;
  secret: Secret;
  riddle: Riddle;
  /** The door of a safe, and what else moves when a lock gives way. */
  safes: Record<string, { door: THREE.Object3D; k: number }>;
  /** The bag with the guns: lies there, or not. Grenades go with it. */
  sack(at: THREE.Vector3 | null, lost?: boolean): void;
  /** Has the player been here before? */
  known: boolean;
  /** Somebody of the other side says one of the usual lines. */
  bark(g: Guard, kind: Bark, now?: boolean): void;
}
export interface Result { won: boolean; title: string; text: string[]; stars: number; rank: string; checks: { text: string; ok: boolean }[]; extra?: { text: string; ok: boolean }[]; way?: string; time: number; ending?: string }

export interface Action { key: 'V' | 'X'; label: string; at: THREE.Vector3; reach?: number; hold?: number; plain?: boolean; run(): void }
/** Rules that only one place has. */
export interface Local {
  actions(): Action[];
  update(dt: number): void;
  /** How much reason a guard has to look twice; null leaves it to the usual rules. */
  cover(g: Guard, dist: number): number | null;
  readonly visible: number | null;
  marks?: Mark[];
  /** Is what carries the player on the move? */
  readonly moving?: boolean;
  /** Asks for the word of the day; and has waited for it long enough. */
  asks?(g: Guard): void;
  slow?(g: Guard): void;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const ACCIDENT: Fate[] = ['poison', 'crushed', 'drowned', 'fell', 'burnt'];
const HOW: Partial<Record<Fate, string>> = { poison: 'Envenenado', crushed: 'Esmagado', drowned: 'Afogado', fell: 'Caiu', burnt: 'Eletrocutado', strangled: 'Em silêncio, por trás', shot: 'A tiro' };

export class Mission {
  def: MissionDef;
  level: Difficulty;
  time = 0;
  /** What the player wears, and which clothes are known to the guards by now. */
  suit: string;
  burnt = new Set<string>();
  worn = new Set<string>();
  /** Seconds of alarm left, and until the target leaves (-1 when he is not leaving). */
  hot = 0;
  leaving = -1;
  has = new Set<string>();
  done = new Set<string>();
  dosed = false;
  drunk = false;
  /** Zones that somebody has let the player into. */
  free = new Set<string>();
  notes: Clue[] = [];
  local: Local | null = null;
  checks: Checks;
  /** Guns that were left somewhere. */
  sack: { at: THREE.Vector3; safe: boolean; was: ReturnType<Player['disarm']>; t: number } | null = null;
  private slips = new Map<string, number>();
  private earT = 1;
  /** Where the power was cut. */
  private breaker: [number, number];
  stats = { filmed: 0, kills: 0, civil: 0, ko: 0, found: 0, seen: 0, shots: 0, alarms: 0 };
  over = false;
  zone: Zone;
  s: Stage;
  private grab: { g: Guard; t: number; len: number; how: Fate } | null = null;
  private carried: Guard | null = null;
  private poison = false;
  private sip = 0;
  private hold = { id: '', t: 0, plain: false };
  private down = { V: false, X: false };
  private shotT = 9;
  private crimeT = 0;
  private scanT = 0;
  private scanWait = 0;
  private fixer: Guard | null = null;
  private fixT = 0;
  private hides: number[];
  private said = new Set<string>();
  private confirmed = false;
  private confirmT = 0;
  private talkT = -1;
  private talked = 0;
  private scrapeT = 0;
  private sunk = new Map<Guard, number>();
  private way = -1;
  private shown = '';
  /** The next step of the way that is followed, in words. */
  get advice() { return this.shown; }
  private trapT = 0;
  /** What is marked right now, for the plan as well. */
  marks: Mark[] = [];
  private flick = 0;

  constructor(def: MissionDef, level: Difficulty, s: Stage) {
    this.def = def;
    this.level = level;
    this.s = s;
    this.suit = def.own;
    this.hides = def.hides.map(() => 0);
    this.zone = def.zones.at(-1)!;
    this.breaker = def.power.at;
    const P = s.props;
    for (const i of def.items) { P[i.id].position.set(i.at[0], i.inside ? s.level.ground(...i.at) + (i.y ?? 0.35) : i.y ?? s.level.ground(...i.at), i.at[1]); P[i.id].rotation.y = i.turn ?? 0; P[i.id].visible = true; }
    P.cup.position.set(...def.cup.at);
    this.checks = new Checks(def.checks ?? [], this, s);
  }
  /** Everybody is in place and the player is there: the clock starts. */
  begin() {
    const { def, level, s } = this;
    for (const l of def.open) this.radio(l);
    if (level.ways) s.hud.say('', 'T mostra uma maneira de lá chegar. M abre a planta do sítio.', 6);
    this.goals(true);
  }

  // ---- voices
  private radio(l: Line, now = false) { this.s.hud.say(l.who, l.text, l.s, now, () => this.s.snd.line(reel(VOICES[l.who], l.text), { radio: true })); }
  private control(k: keyof typeof CONTROL_LINES, now = false) { this.radio({ who: 'Controlo', text: CONTROL_LINES[k] }, now); }
  aloud(g: Guard, text: string, now = false) { this.s.hud.say(g.name ? short(g.name) : TRADE[g.suit] ?? 'Guarda', text, undefined, now, () => this.s.snd.line(reel(g.voice, text), { p: g.head, wall: !this.s.level.clear(this.s.player.eye, g.head) })); }
  get where() { return this.s.player.pos; }
  get world() { return this.s.world; }
  /** Someone in particular, if he is on his feet, at ease and close by. */
  near(id: string, r: number) { const g = this.s.guards.find((q) => q.id === id); return g?.alive && g.calm && flat(g.pos, this.s.player.pos) < r ? g : null; }
  tellAs(id: string, text: string) { const g = this.near(id, 12); if (g) this.aloud(g, text, true); }
  /** Counts a mistake. */
  slip(id: string) { const n = (this.slips.get(id) ?? 0) + 1; this.slips.set(id, n); return n; }
  get powered() { return this.s.level.powered; }
  note(text: string, s = 4) { this.s.hud.say('', text, s); }

  // ---- the state the definitions ask about
  get target() { return this.s.targets[0]; }
  private get needs() { return this.def.items.filter((i) => i.need && !this.has.has(i.id)); }
  /** May the player leave? */
  get clear() { return this.needs.length === 0 && (!this.target.alive || this.has.has('gravacao')); }
  /** Is the target standing at one of the stops? */
  at(tag: string) { const T = this.target; return T.alive && T.calm && T.there && T.stop.tag === tag; }
  killed(f: Fate) { return this.target.fate === f; }

  goals(flash = false) {
    const d = this.def, g: Goal[] = [{ text: `Elimina ${this.target.name}`, done: !this.target.alive }];
    for (const i of d.items) if (i.goal) g.push({ text: i.goal, done: this.has.has(i.id), extra: !i.need });
    for (const e of d.extra ?? []) g.push({ text: e.text, done: e.done(this), extra: true });
    if (d.talk) {
      g.push({ text: 'Ouve a conversa', done: this.has.has('gravacao'), extra: true });
      if (this.has.has('gravacao')) g.push({ text: 'Controlo é ele. A decisão é tua', done: !this.s.targets[1].alive, extra: true });
    }
    if (this.clear) g.push({ text: 'Sai sem dar nas vistas', done: false });
    this.s.hud.goals(g, flash);
  }

  // ---- what others see of the player
  private zoneAt(p: THREE.Vector3) { return this.def.zones.find((z) => p.x > z.box[0] && p.x < z.box[1] && p.z > z.box[2] && p.z < z.box[3]) ?? this.def.zones.at(-1)!; }
  /** Does someone dressed like this belong here? */
  get welcome() { return !this.zone.suits || this.zone.suits.includes(this.suit) || this.free.has(this.zone.name); }
  /** Would a search find anything? */
  get armed() { return !this.s.player.bare; }
  /** Anything about the player that cannot be talked away. */
  get shady() { return this.crime || this.gun || this.burnt.has(this.suit); }
  /** Doing something that cannot be explained. */
  private get crime() { return !!this.grab || !!this.carried || this.crimeT > 0 || this.shotT < 2.5 || (this.hold.t > 0.25 && !this.hold.plain); }
  /** A gun in the hands of someone who should not have one. */
  private get gun() { const p = this.s.player; return !p.away && !p.load && !(this.def.suits[this.suit].armed && p.ads < 0.6); }
  cover(g: Guard, dist: number) {
    // nobody shoots at a man with his arms up
    if (this.hot <= 0 && !this.shady && this.checks.busy(g)) return 0;
    const own = this.local?.cover(g, dist);
    if (own !== null && own !== undefined) return own;
    if (this.crime || this.gun || this.burnt.has(this.suit)) return 1;
    if (g.role === 'target') return 0;
    // staff know who works with them, and nobody else does
    if (g.role === 'civil') return !this.welcome && !this.def.aloof && this.zone.suits!.includes(g.suit) ? 0.35 : 0;
    if (!this.welcome) return this.zone.grave ? 1 : 0.8;
    // people of the same trade know each other's faces, and their boss knows everybody's
    const near = g.role === 'chief' ? Math.max(3, this.level.faces * 1.7) : this.def.suits[this.suit].armed && g.suit === this.suit ? this.level.faces : 0;
    if (this.suit !== this.def.own && dist < near) return g.role === 'chief' ? 0.7 : 0.4;
    return 0;
  }
  grave(g: Guard) {
    if (this.crime || this.gun || this.burnt.has(this.suit)) return true;
    if (g.role === 'civil') return false; // staff send for a guard instead
    // a boss who does not know the face asks first, unless there has been trouble
    return this.welcome ? this.suit !== this.def.own && g.role === 'chief' && this.hot > 0 : !!this.zone.grave || this.hot > 0;
  }
  shot() { this.shotT = 0; this.stats.shots++; }

  call(g: Guard, kind: Bark) {
    const { hud, player } = this.s;
    if (kind === 'help') { const l = CRIES[g.voice[0] === 'f' ? 'f' : 'm']; if (flat(g.pos, player.pos) < 38) this.aloud(g, l[Math.floor(Math.random() * l.length)], true); return; }
    if (g.role === 'civil') { const l = SCOLDS[g.voice[0] === 'f' ? 'f' : 'm']; this.aloud(g, l[kind === 'last' ? 1 : 0], true); return; }
    if (g.role !== 'target') this.s.bark(g, kind, kind === 'contact' || kind === 'leave' || kind === 'last');
    else if (kind === 'contact' && flat(g.pos, player.pos) < 24) this.aloud(g, TARGET_LINES.contact, true);
    if (kind !== 'contact') return;
    if (g.role !== 'target') {
      this.stats.seen++;
      if (!this.burnt.has(this.suit)) { this.burnt.add(this.suit); if (this.suit !== this.def.own) hud.say('', 'Este disfarce já não serve. Troca de roupa.'); }
    }
    this.alarm(player.pos);
  }
  /** A worker reached a guard and told him everything. */
  tell(to: Guard, at: THREE.Vector3) { to.warn(at, this.s.world); if (to.alive) this.s.bark(to, 'huh'); this.alarm(at); }

  /** Someone of the staff fetches the nearest guard, who comes to see. */
  report(g: Guard, at: THREE.Vector3) {
    const to = this.s.guards.filter((q) => (q.role === 'guard' || q.role === 'chief') && q.alive && q.calm && q.range < 40 && flat(q.pos, g.pos) < 55).sort((a, b) => flat(a.pos, g.pos) - flat(b.pos, g.pos))[0];
    if (to) { to.warn(at, this.s.world); this.s.bark(to, 'huh'); }
  }

  private alarm(p: THREE.Vector3) {
    const { guards, targets, world } = this.s, first = this.hot <= 0;
    this.hot = this.level.calm;
    if (!first) return;
    this.stats.alarms++;
    for (const g of guards) if ((g.role === 'guard' || g.role === 'chief') && flat(g.pos, p) < 48 && g.stops.length > 1 && g.range < 40) g.warn(p, world);
    if (!targets[0].alive) return;
    for (const t of targets) t.warn(p, world);
    if (this.leaving < 0) { this.leaving = this.level.escape; this.control('seen'); }
  }

  found(g: Guard, b: Guard) {
    if (b.found) return;
    b.found = true;
    if (ACCIDENT.includes(b.fate)) { if (g.role !== 'civil') this.s.bark(g, b.fate === 'poison' ? 'heart' : 'accident', true); return; }
    this.stats.found++;
    if (g.role === 'civil') { g.fright(b.chest, this.s.world); return; }
    if (g.role !== 'target') this.s.bark(g, b.fate === 'ko' ? 'body' : 'dead', true);
    this.alarm(b.chest);
  }

  arrive(g: Guard, s: Stop) {
    const { player } = this.s;
    const say = typeof s.say === 'string' ? s.say : s.say?.[Number(this.s.secret.vez ?? 0) % s.say.length];
    if (!say || this.said.has(say)) return;
    if (flat(g.pos, player.pos) > (g.role === 'target' ? 16 : 12) || this.hot > 0) return;
    this.said.add(say);
    this.aloud(g, say);
    if (s.clue) this.jot({ title: s.clue, text: `«${say}»` });
  }

  fell(g: Guard, fate: Fate) {
    const { snd, targets } = this.s, at = g.pos.clone();
    if (fate !== 'drowned') setTimeout(() => snd.thud(at), 480);
    if (g.role !== 'target') {
      if (fate === 'ko') this.stats.ko++; else { this.stats.kills++; if (g.role === 'civil') { this.stats.civil++; this.control('civil'); } }
      return;
    }
    this.leaving = -1;
    if (g === targets[0]) { this.s.hud.stamp(`${g.name}: ${HOW[fate] ?? 'eliminado'}`); for (const l of this.def.after) this.radio(l); }
    else this.s.hud.say('', 'O rádio ficou calado. Controlo já não responde.', 5);
    this.goals(true);
  }

  // ---- what the uses can do
  wear(suit: string) {
    this.suit = suit;
    this.worn.add(suit);
    this.s.dress(this.def.suits[suit].sleeve);
    this.s.snd.rustle();
    this.note(`Agora és ${this.def.suits[suit].name.toLowerCase()}.${this.def.suits[suit].armed ? ' Ninguém estranha a arma na mão.' : ' Guarda a arma com Z.'}`);
  }
  /** Lets go of something heavy. */
  loosen(k: 'tree' | 'logs' | 'load' | 'wagon') { this.s[k]?.release(); }
  release() { this.s.birds?.release(); this.s.snd.locker(); this.goals(true); }
  read(who: string, text: string) { this.jot({ title: who, text }, true); this.s.snd.paper(); this.s.hud.say(who, text, Math.min(12, 3 + text.length * 0.05), true); }
  /** Is the bag at the player's feet? */
  private get bag() { const { player } = this.s; return !!this.sack && !player.seat && !player.free && flat(this.sack.at, player.pos) < 2; }
  /** Puts the guns into a bag and the bag on the ground, or takes it up again. In a hiding place nobody comes across it. */
  stash() {
    const { player, level, snd, guards } = this.s, p = player.pos;
    if (this.bag) return this.unpack();
    if (player.bare || player.seat || player.free || player.hp <= 0 || this.over || this.s.riddle.open) return;
    if (guards.some((g) => g.mood === 'combat')) return this.note('Agora não. Estão a disparar.');
    const h = this.def.hides.find((q) => flat({ x: q.at[0], z: q.at[1] }, p) < 2.6), at = h ? V(h.at[0], level.ground(...h.at), h.at[1]) : p.clone().add(V(Math.sin(player.yaw) * 0.55, 0, Math.cos(player.yaw) * 0.55));
    at.y = level.ground(at.x, at.z);
    this.sack = { at, safe: !!h, was: player.disarm(), t: 0 };
    this.s.sack(at);
    snd.rustle();
    this.crimeT = Math.max(this.crimeT, 0.8);
    this.note(h ? `As armas ficaram ${h.label}. Ali ninguém as encontra.` : 'As armas ficaram no saco. Se alguém passar por aqui, dá com elas.', 5);
  }
  private unpack() { const { player, snd } = this.s; if (!this.sack) return; const { carry, stock } = this.sack.was; player.arm([...new Set([...carry, ...player.carry])], { ...stock, ...Object.fromEntries(player.carry.filter((k) => !carry.includes(k)).map((k) => [k, player.stock[k]])) }); this.sack = null; this.s.sack(null); snd.rack(); }
  /** Into the notebook. */
  jot(c: Clue, quiet = false) {
    if (this.notes.some((n) => n.title === c.title && n.text === c.text)) return;
    this.notes.push(c);
    if (quiet) return;
    this.s.snd.pencil();
    this.s.hud.say('', `Apontado: ${c.title}. N abre o caderno.`, 3.4);
  }
  /** Works on a lock. */
  work(id: string) {
    const l = this.def.locks!.find((q) => q.id === id)!, { riddle, things, snd, player } = this.s, p = l.puzzle(this.s.secret, this.time);
    player.vel.set(0, 0, 0);
    riddle.show(p, this.notes, (ok) => {
      if (ok) {
        this.done.add(l.id);
        if (l.opens) for (const d of things.doors) if (d.data.lock === l.opens) { d.locked = false; if (!d.want) things.toggle(d); }
        l.run?.(this, true);
        this.goals(true);
        return;
      }
      l.run?.(this, false);
      if (p.kind !== 'code') return;
      const n = this.slip(id);
      // three guesses are as good as a shout
      if (n % 3 === 0) { snd.siren(player.eye); this.s.noise(player.pos, 34, false); this.note('Três códigos errados. O alarme do cofre tocou.'); riddle.close(); }
    }, () => { snd.siren(player.eye); this.s.noise(player.pos, 40, false); this.note('O alarme ficou ligado tempo demais. Vem alguém ver.'); l.ring?.(this); });
  }
  /** A camera has the player in its picture. */
  filmed(at: THREE.Vector3) {
    const to = this.s.guards.filter((g) => (g.role === 'guard' || g.role === 'chief') && g.alive && g.calm && g.range < 40).sort((a, b) => flat(a.pos, at) - flat(b.pos, at)).slice(0, 2);
    this.s.snd.siren(at, 0.4);
    this.stats.filmed++;
    this.note('Uma câmara apanhou-te. Vêm ver quem és.');
    if (this.shady) this.alarm(at); else for (const g of to) g.warn(at, this.s.world);
    if (to[0]) this.s.bark(to[0], 'huh');
  }
  /** Something heavy comes down on whoever stands there. */
  crush(near: (p: THREE.Vector3) => boolean) {
    const { guards, player, world } = this.s;
    for (const g of guards) if (g.alive && !g.hidden && near(g.pos)) g.fall('crushed', g.head, V(0, -3, 0), world);
    if (player.hp > 0 && near(player.pos)) player.hurt(400);
  }

  // ---- what the player can do here
  private actions(): Action[] {
    const { player, guards, level, props, hud, snd, things } = this.s, d = this.def, out: Action[] = [];
    if (this.grab || player.hp <= 0 || this.s.riddle.open) return out;
    out.push(...this.checks.actions());
    if (this.local) { out.push(...this.local.actions()); if (player.seat) return out; }
    const y = (x: number, z: number) => level.ground(x, z);
    if (this.carried) {
      const g = this.carried;
      d.hides.forEach((h, i) => { if (this.hides[i] < 2) out.push({ key: 'V', label: `Esconder ${h.label}`, at: V(h.at[0], 0, h.at[1]), reach: 1.8, hold: 0.9, run: () => { this.hides[i]++; this.drop(); g.hide(); snd.locker(); } }); });
      for (const e of d.edges ?? []) if (e.box && player.pos.x > e.box[0] && player.pos.x < e.box[1] && player.pos.z > e.box[2] && player.pos.z < e.box[3]) out.push({ key: 'V', label: e.fate === 'drowned' ? 'Atirar à água' : 'Atirar daqui abaixo', at: player.pos, hold: 0.8, run: () => { this.drop(); g.hide(); if (e.fate === 'drowned') snd.splash(player.pos); } });
      out.push({ key: 'X', label: 'Largar o corpo', at: player.pos, run: () => this.drop() });
      return out;
    }
    for (const g of guards) {
      if (g.hidden || Math.abs(g.pos.y - player.pos.y) > 1.6) continue;
      if (g.alive) {
        if (!g.calm && !(g.mood === 'suspect' && !g.sees) && g.mood !== 'panic') continue;
        const to = player.pos.clone().sub(g.pos), l = Math.hypot(to.x, to.z), back = (to.x * Math.sin(g.yaw) + to.z * Math.cos(g.yaw)) / (l || 1);
        if (l > 1.45 || back > -0.15 && g.mood !== 'panic') continue;
        const target = g.role === 'target', e = target && g.there ? d.edges?.find((q) => q.tag === g.stop.tag) : undefined;
        if (e) out.push({ key: 'X', label: e.label, at: g.pos, reach: 1.6, run: () => this.take(g, e.fate, 0.55) });
        out.push({ key: 'V', label: target ? 'Eliminar em silêncio' : 'Pôr a dormir', at: g.pos, reach: 1.6, run: () => this.take(g, target ? 'strangled' : 'ko', target ? 2.3 : 1.8) });
      } else if (!this.sunk.has(g)) {
        const at = g.chest, suit = d.suits[g.suit];
        if (player.bare && g.armed && !g.looted) out.push({ key: 'V', label: g.small ? 'Levar a pistola dele' : 'Levar a arma dele', at, reach: 1.5, hold: 0.8, run: () => { g.looted = true; g.drop(); player.arm([g.small ? 'pistol' : 'ak'], { [g.small ? 'pistol' : 'ak']: { ammo: g.small ? 9 : 22, reserve: g.small ? 15 : 30 } }); snd.rack(); } });
        else out.push({ key: 'V', label: 'Arrastar o corpo', at, reach: 1.5, run: () => { this.carried = g; player.free = player.load = true; snd.rustle(); } });
        if (suit && !g.stripped && this.suit !== g.suit) out.push({ key: 'X', label: `Vestir: ${suit.name.toLowerCase()}`, at, reach: 1.5, hold: 1.8, run: () => { g.stripped = true; this.burnt.delete(g.suit); this.wear(g.suit); } });
      }
    }
    for (const i of d.items) if (!this.has.has(i.id) && (!i.inside || this.done.has(i.inside))) out.push({ key: 'V', label: i.label, at: V(i.at[0], i.y ?? y(...i.at), i.at[1]), hold: 0.45, plain: !i.need, run: () => { this.has.add(i.id); if (i.id === 'veneno') this.poison = true; props[i.id].visible = false; snd.paper(); if (i.say) hud.say('Leste', i.say, 7); if (i.got) this.note(i.got); this.goals(true); } });
    if (this.poison) out.push({ key: 'V', label: `Envenenar ${d.cup.label}`, at: V(...d.cup.at), reach: 1.7, hold: 1.1, run: () => { this.poison = false; this.dosed = true; snd.click(0, 3000, 0.3); this.note('Está feito. Agora é esperar que ele beba.'); } });
    for (const u of d.uses) {
      if (u.once && this.done.has(u.id) || u.when && !u.when(this) || u.needs && !this.has.has(u.needs)) continue;
      out.push({ key: u.key ?? 'V', label: u.label, at: V(u.at[0], u.y ?? y(...u.at), u.at[1]), reach: u.reach, hold: u.hold, plain: u.plain, run: () => { this.done.add(u.id); u.run(this); this.goals(); } });
    }
    for (const l of d.locks ?? []) if (!this.done.has(l.id) && !(l.when && !l.when(this)) && l.label) out.push({ key: 'V', label: l.label, at: V(l.at[0], l.y ?? y(...l.at), l.at[1]), reach: l.reach ?? 1.5, plain: l.plain, run: () => this.work(l.id) });
    out.push({ key: 'V', label: `${level.powered ? d.power.off : d.power.on} ${d.power.label}`, at: V(d.power.at[0], d.power.y, d.power.at[1]), hold: 0.7, plain: true, run: () => this.power(!level.powered) });
    for (const o of things.doors) if (o.k === o.want && Math.abs(o.mid.y - player.pos.y) < 1.3 && flat(o.mid, player.pos) < 1.7) out.push(this.door(o));
    if (this.clear) for (const x of d.exits) if (!x.needs || this.has.has(x.needs)) out.push({ key: 'V', label: x.label, at: V(x.at[0], 0, x.at[1]), reach: 1.9, hold: 1, plain: true, run: () => this.leave() });
    return out;
  }
  private door(o: Door): Action {
    const { things, snd } = this.s, key = o.data.lock && this.has.has(o.data.lock);
    // where there are keys to press, nobody picks the lock
    const l = o.locked && this.def.locks?.find((q) => q.opens === o.data.lock);
    if (l) return { key: 'V', label: l.label, at: o.mid, reach: l.reach ?? 1.6, plain: l.plain, run: () => this.work(l.id) };
    if (o.locked) return key
      ? { key: 'V', label: 'Abrir com a chave', at: o.mid, reach: 1.6, hold: 0.6, plain: true, run: () => { o.locked = false; things.toggle(o); } }
      : { key: 'V', label: 'Forçar a fechadura', at: o.mid, reach: 1.6, hold: 5, run: () => { o.locked = false; snd.locker(); things.toggle(o); } };
    return { key: 'V', label: o.want ? 'Fechar a porta' : 'Abrir a porta', at: o.mid, reach: 1.6, plain: true, run: () => things.toggle(o) };
  }

  private take(g: Guard, how: Fate, len: number) {
    g.seize();
    this.grab = { g, t: 0, len, how };
    const p = this.s.player;
    p.free = p.busy = true;
    if (how === 'drowned' || how === 'fell') { this.s.snd.rustle(); this.aloud(g, TARGET_LINES.shove, true); } else this.s.snd.choke();
  }
  private drop() { if (!this.carried) return; this.carried.carry(null); this.carried = null; const p = this.s.player; p.free = p.load = false; p.reach = null; }

  power(on: boolean, at = this.def.power.at) {
    const { level, snd, guards, player } = this.s;
    if (level.powered === on) return;
    if (!on) this.breaker = at; else for (const l of this.def.locks ?? []) if (l.again) this.done.delete(l.id);
    level.power(on);
    snd.power(on);
    snd.silence(!on);
    for (const k of ['gerador', 'serra']) snd.toggle(k, on);
    this.fixer = null;
    this.fixT = 14;
    const near = guards.filter((g) => g.alive && (g.role === 'guard' || g.role === 'chief')).sort((a, b) => flat(a.pos, player.pos) - flat(b.pos, player.pos))[0];
    if (!on && near) this.s.bark(near, 'power');
  }

  /** An explosion cannot be explained away. */
  boom(p: THREE.Vector3) { this.alarm(p); }
  /** Marks what is around, and moves on to the next way of doing it. */
  scan() {
    if (this.level.ways && this.target.alive) this.way = (this.way + 1) % this.def.ways.length;
    if (!this.level.scan || this.scanWait > 0) return;
    this.scanT = this.level.marks ? 25 : 9;
    this.scanWait = this.level.marks ? 0 : 12;
    this.s.snd.tick();
    this.goals(true);
  }

  leave() {
    const T = this.s.targets;
    if (!this.def.talk) return this.end(true, this.def.title, this.def.won);
    const e = T[1].alive ? (T[0].alive ? 'verdade' : 'ordem') : 'corte';
    this.end(true, ENDINGS[e].title, ENDINGS[e].text, e);
  }
  end(won: boolean, title: string, text: string[], ending?: string) {
    if (this.over) return;
    this.over = true;
    this.drop();
    const s = this.stats, t = this.target, natural = won && ACCIDENT.includes(t.fate), spared = won && t.alive;
    const checks = [
      { text: 'Ninguém te identificou', ok: s.seen === 0 },
      { text: 'Só caiu quem tinha de cair', ok: s.kills === 0 },
      { text: 'Nenhum corpo encontrado', ok: s.found === 0 },
      { text: spared ? 'Resolvido sem mortes' : 'Pareceu um acidente', ok: natural || (spared && s.kills === 0) },
    ];
    const stars = won ? 1 + checks.filter((c) => c.ok).length : 0;
    const extra = [...(this.def.extra ?? []).map((e) => ({ text: e.text, ok: e.done(this) })), { text: 'Sem trocar de roupa', ok: this.worn.size === 0 }, { text: 'Sem disparar', ok: s.shots === 0 }];
    this.s.finish({ won, title, text, stars, rank: won ? ['', 'Carniceiro', 'Barulhento', 'Competente', 'Profissional', 'Palanca Negra'][stars] : 'Falhaste', checks, extra: won ? extra : undefined, way: won && !t.alive ? HOW[t.fate] : undefined, time: this.time, ending });
  }

  /** Where the marker of a step points. */
  private spot(id: string): { p: THREE.Vector3; text: string } | null {
    const d = this.def, y = (x: number, z: number) => this.s.level.ground(x, z);
    if (id === 'copo') return { p: V(...d.cup.at), text: d.cup.label };
    const l = d.locks?.find((q) => q.id === id);
    if (l) return this.done.has(id) ? null : { p: V(l.at[0], (l.y ?? y(...l.at)) + 0.5, l.at[1]), text: l.mark ?? l.label };
    const i = d.items.find((q) => q.id === id);
    if (i?.inside && !this.done.has(i.inside)) return this.spot(i.inside);
    if (i) return this.has.has(id) ? null : { p: V(i.at[0], (i.y ?? y(...i.at)) + 0.15, i.at[1]), text: i.label.replace(/^Levar (a |o )?/, '') };
    const u = d.uses.find((q) => q.id === id);
    return u && !(u.once && this.done.has(id)) ? { p: V(u.at[0], (u.y ?? y(...u.at) + 1.1), u.at[1]), text: u.mark ?? u.label } : null;
  }

  /** Keys held down this frame. */
  update(dt: number, keys: { V: boolean; X: boolean }, cam: THREE.PerspectiveCamera) {
    const { player, guards, targets, level, props, hud, snd, world } = this.s, d = this.def;
    if (!this.over) this.time += dt;
    this.shotT += dt;
    this.crimeT -= dt;
    this.scanT -= dt;
    this.scanWait -= dt;
    this.zone = this.zoneAt(player.pos);

    // ---- the action closest to where the player looks
    const fwd = V(Math.sin(player.yaw), 0, Math.cos(player.yaw)), best: Partial<Record<'V' | 'X', { a: Action; s: number }>> = {};
    if (!this.over) for (const a of this.actions()) {
      const x = a.at.x - player.pos.x, z = a.at.z - player.pos.z, l = Math.hypot(x, z), dot = l < 0.35 ? 1 : (x * fwd.x + z * fwd.z) / l;
      if (l > (a.reach ?? 1.4) || dot < 0.35) continue;
      const s = l - dot * 1.2;
      if (!best[a.key] || s < best[a.key]!.s) best[a.key] = { a, s };
    }
    const show: Prompt[] = [];
    let held = '';
    for (const k of ['V', 'X'] as const) {
      const b = best[k]?.a, now = keys[k], hit = now && !this.down[k];
      if (!now) this.down[k] = false;
      if (!b) continue;
      let q = 0;
      if (b.hold) {
        if (now && (hit || this.hold.id === k + b.label)) {
          held = k + b.label;
          if (this.hold.id !== held) this.hold = { id: held, t: 0, plain: !!b.plain };
          this.hold.t += dt;
          q = this.hold.t / b.hold;
          if (q >= 1) { this.down[k] = true; held = ''; b.run(); }
        }
      } else if (hit) { this.down[k] = true; b.run(); }
      show.push({ key: k, label: b.label, k: Math.min(1, q) });
      if (now) this.down[k] = true;
    }
    if (!held) this.hold = { id: '', t: 0, plain: false };
    player.busy = !!this.grab || this.hold.t > 0 || this.s.riddle.open;
    if (!this.over) this.checks.update(dt);
    this.local?.update(dt);
    if (this.sack && !this.sack.safe && (this.sack.t += dt) > 0.5) {
      this.sack.t = 0;
      const at = this.sack.at, g = guards.find((q) => q.alive && q.role !== 'civil' && q.role !== 'target' && q.mood !== 'combat' && flat(q.pos, at) < 6.5 && Math.abs(q.pos.y - at.y) < 2 && Math.cos(Math.atan2(at.x - q.pos.x, at.z - q.pos.z) - q.yaw) > 0.3 && level.clear(q.head, at.clone().setY(at.y + 0.35)));
      if (g && this.s.world.veil(g.head, at.clone().setY(at.y + 0.3)) > 0.35) { this.s.bark(g, 'sack', true); this.sack = null; this.s.sack(null, true); for (const q of guards) if (q.role === 'guard' && q.calm && flat(q.pos, at) < 34) q.warn(at, world); this.note('Encontraram o saco. Ficaste sem as armas.', 5); }
    }
    // whoever has something to say says it when the player comes by, not only on arriving
    if ((this.earT -= dt) < 0) { this.earT = 0.5; if (!hud.speaking && !this.s.riddle.open) for (const g of guards) if (g.alive && g.calm && g.there && g.stop.say && flat(g.pos, player.pos) < (player.seat ? 9 : 6.5) && Math.abs(g.pos.y - player.pos.y) < 2.5) { this.arrive(g, g.stop); break; } }
    for (const id in this.s.safes) { const q = this.s.safes[id]; if (this.done.has(id) && q.k < 1) { q.k = Math.min(1, q.k + dt * 0.9); q.door.rotation.y = -1.9 * q.k * q.k * (3 - 2 * q.k); } }
    if (this.s.riddle.open && (player.hp <= 0 || guards.some((g) => g.mood === 'combat' && flat(g.pos, player.pos) < 40))) this.s.riddle.close();
    { const q = this.checks.prompt(); if (q) show.unshift(q); }
    if (this.bag) show.push({ key: 'B', label: 'Apanhar as armas', k: 0 });
    else if (this.armed && !player.seat && !player.free && this.checks.ahead) show.push({ key: 'B', label: 'Esconder as armas aqui', k: 0 });
    hud.prompts(show);

    // ---- an arm around the neck
    if (this.grab) {
      const { g, how, len } = this.grab, f = V(Math.sin(g.yaw), 0, Math.cos(g.yaw)), left = V(f.z, 0, -f.x), t = (this.grab.t += dt);
      const push = how === 'drowned' || how === 'fell';
      player.glide(g.pos.clone().addScaledVector(f, push ? -0.62 : -0.42), g.yaw, dt);
      const neck = g.joint('neck', 0.03);
      player.reach = push
        ? { L: g.joint('chest', 0.12).addScaledVector(f, -0.12 + t * 0.3).addScaledVector(left, 0.12), R: g.joint('chest', 0.12).addScaledVector(f, -0.12 + t * 0.3).addScaledVector(left, -0.12) }
        : { L: neck.clone().addScaledVector(f, 0.10).addScaledVector(left, -0.13), R: neck.clone().addScaledVector(f, -0.03).addScaledVector(left, -0.10).add(V(0, 0.13, 0)) };
      if (t > len || !g.alive) {
        if (g.alive) g.fall(how, g.head, push ? f.clone().multiplyScalar(5.5).add(V(0, 0.6, 0)) : f.clone().multiplyScalar(-0.35), world);
        if (how === 'drowned') setTimeout(() => snd.splash(g.pos), 420);
        this.grab = null;
        this.crimeT = 1;
        player.free = false;
        player.reach = null;
      }
    }
    // ---- a body being dragged
    if (this.carried) {
      const g = this.carried, p = player.pos.clone().addScaledVector(fwd, 0.62).setY(player.pos.y + 0.50);
      if (player.hp <= 0 || flat(g.chest, player.pos) > 2.2) this.drop();
      else {
        g.carry(p);
        player.reach = { L: g.joint('armL'), R: g.joint('armR') };
        if (player.speed > 0.3 && (this.scrapeT -= dt) < 0) { this.scrapeT = 0.62; snd.scrape(); }
      }
    }
    // ---- bodies in the water sink
    for (const g of guards) if (!g.alive && !g.hidden && (this.sunk.has(g) || g.chest.y < (level.data.water ?? (level.big ? -8 : -0.1)) - 0.15)) {
      const t = (this.sunk.get(g) ?? 0) + dt;
      this.sunk.set(g, t);
      if (t > 3) g.hide();
    }

    // ---- the cup and what is in it
    const T = targets[0], cup = props.cup;
    if (T.alive && T.calm && T.there && T.stop.tag === d.cup.tag && T.sick < 0) {
      this.sip += dt;
      const h = T.joint('handR', -0.05), f = V(Math.sin(T.yaw), 0, Math.cos(T.yaw));
      if (this.sip > 0.6) cup.position.copy(h).addScaledVector(f, 0.06).add(V(0, -0.02, 0));
      if (this.dosed && this.sip > 7) { T.sick = 0; this.dosed = false; this.drunk = true; }
    } else if (this.sip > 0) { this.sip = 0; cup.position.set(...d.cup.at); }
    if (T.sick > 3 && !this.said.has('tosse')) { this.said.add('tosse'); snd.cough(T.head); if (flat(T.pos, player.pos) < 16) this.aloud(T, TARGET_LINES.poison, true); }

    // ---- a trap that waits for him at one of his places
    const trap = d.trap;
    if (trap && this.done.has(trap.needs) && this.at(trap.tag)) {
      if ((this.trapT += dt) > trap.after) { this.done.delete(trap.needs); this.done.add('armadilha'); snd.zap(T.head); this.s.world.squad.talkT = 0; T.fall(trap.fate, T.head, V(0, 1.2, 0), world); this.flick = 1.1; }
    } else this.trapT = 0;
    if (this.flick > 0) { this.flick -= dt; const on = this.flick <= 0 || Math.sin(this.flick * 47) > -0.1; if (level.powered !== on) { level.power(on); snd.ambient({ power: on }); } }

    // ---- things that fall, roll or fly
    this.s.tree?.update(dt);
    this.s.logs?.update(dt);
    this.s.load?.update(dt);
    this.s.wagon?.update(dt);
    this.s.birds?.update(dt, player.eye);

    // ---- someone goes to see about the lights
    if (!level.powered && this.flick <= 0) {
      const at = V(this.breaker[0], 0, this.breaker[1]);
      if ((this.fixT -= dt) <= 0) {
        if (!this.fixer?.alive) {
          // whoever has the shortest way, not whoever is nearest through a mountain
          const long = (g: Guard) => { let l = 0, q = g.pos; const w = level.path(g.pos, at); for (const v of w) { l += flat(q, v); q = v; } return w.length ? l : 1e9; };
          this.fixer = guards.filter((g) => g.role === 'guard' && g.alive && g.calm && g.range < 40).sort((a, b) => flat(a.pos, at) - flat(b.pos, at)).slice(0, 4).map((g) => [long(g), g] as const).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
        }
        if (this.fixer) {
          if (flat(this.fixer.pos, at) < 1.9) { this.power(true); this.fixT = 0; }
          else { if (this.fixer.calm) this.fixer.hear(at, false, world); this.fixT = 4; }
        } else this.fixT = 10;
      }
    }

    // ---- alarm and flight
    if (this.hot > 0) {
      if (guards.some((g) => g.mood === 'combat')) this.hot = Math.max(this.hot, this.level.calm * 0.7);
      else if ((this.hot -= dt) <= 0) {
        if (!targets[0].fleeing) { this.leaving = -1; this.burnt.delete(d.own); for (const g of guards) if (g.mood !== 'combat') g.relax(); if (T.alive) this.s.bark(guards.find((g) => g.alive && g.role === 'guard') ?? T, 'nothing'); }
        else this.hot = 1;
      }
    }
    if (this.leaving > 0 && T.alive && (this.leaving -= dt) <= 0) { this.leaving = 0; for (const t of targets) if (t.alive) { t.warn(t.pos, world); t.fleeing = true; } this.control('running', true); }
    if (!this.over && T.escaped && T.alive) this.end(false, 'O alvo fugiu', [`${T.name} chegou ao carro. Amanhã está noutro país e sabe que alguém o procura.`, 'Se fores visto, corta-lhe o caminho antes que o tempo acabe.']);

    // ---- two people talking, if somebody listens
    const talk = d.talk;
    if (talk && !this.has.has(talk.proof!)) {
      const B = targets[1], on = T.alive && B.alive && T.calm && B.calm && T.there && T.stop.tag === talk.tag && flat(T.pos, player.pos) < talk.near;
      if (on && this.talked < talk.lines.length && (this.talkT -= dt) <= 0 && !hud.speaking) {
        const l = talk.lines[this.talked++];
        this.talkT = 0.4;
        const who = l.who === 'A visita' ? B : T;
        hud.say(l.who, l.text, l.s, false, () => snd.line(reel(l.who === 'A visita' ? 'controlo' : T.voice, l.text), { p: who.head, gain: 1.25, wall: !level.clear(player.eye, who.head) }));
        if (this.talked === talk.lines.length) { this.has.add(talk.proof!); this.goals(true); hud.say('', 'Ficou gravado. T. V. é Tomás Varela, e Tomás Varela é Controlo.', 6); }
      }
    }

    // ---- first look at the target
    if (!this.confirmed && T.alive) {
      const e = T.head, to = e.clone().sub(player.eye), l = to.length(), c = V(0, 0, -1).applyQuaternion(cam.quaternion);
      if (l < (player.scoped ? 90 : 30) && to.divideScalar(l).dot(c) > 0.93 && level.clear(player.eye, e) && (this.s.world.veil(player.eye, e) > 0.3)) this.confirmT += dt; else this.confirmT = 0;
      if (this.confirmT > 0.8) { this.confirmed = true; snd.tick(); hud.stamp(`Alvo confirmado: ${T.name}`); }
    }

    // ---- what the camera shows
    const warned = guards.some((g) => g.mood === 'escort'), look = guards.some((g) => g.alive && g.mood === 'suspect' && g.role !== 'target');
    const st = this.leaving >= 0 && T.alive ? (T.fleeing ? 'O ALVO ESTÁ A FUGIR' : `O ALVO SAI EM ${Math.ceil(this.leaving)} S`) : this.hot > 0 ? 'ALARME' : warned ? 'MANDARAM-TE SAIR' : look ? 'ANDAM À TUA PROCURA' : '';
    hud.status(this.over ? '' : st, this.hot > 0 || warned);
    const bad = this.burnt.has(this.suit) || this.crime || this.gun, calm = this.welcome;
    hud.badge(this.over ? null : { suit: d.suits[this.suit].name, zone: this.zone.name, state: calm && !bad ? 'ok' : !calm && this.zone.grave || this.burnt.has(this.suit) || this.crime ? 'bad' : 'warn', text: this.burnt.has(this.suit) ? 'Conhecem esta roupa' : this.crime ? 'Se te virem, atacam' : this.gun ? 'Arma à vista' : calm ? 'Podes estar aqui' : this.zone.grave ? 'Proibido: atacam à vista' : 'Zona reservada' });
    // said once each, to whoever wants help
    const learn = (id: string, text: string) => { if (this.level.ways && !this.over && !this.said.has(id) && !hud.speaking) { this.said.add(id); hud.say('', text, 5); } };
    if (!calm && !this.zone.grave) learn('reservado', 'Com esta roupa não podes estar aqui. Se te virem, mandam-te sair.');
    if (!calm && this.zone.grave) learn('proibido', 'Aqui atacam à vista. Muda de roupa, ou não te deixes ver.');
    if (this.gun && calm && this.time > 4) learn('arma', 'Tens a arma à vista. Guarda-a com Z.');
    const way = this.level.ways && this.way >= 0 && T.alive ? d.ways[this.way] : null, step = way?.steps.find((s) => !s.done(this));
    const tip = way && step && this.scanT > -30 ? `${way.title}: ${this.level.steps ? step.text : way.about}` : '';
    if (tip !== this.shown) { this.shown = tip; hud.tip(tip); }
    const m: Mark[] = [];
    if (!this.over && (this.level.marks || this.scanT > 0)) {
      targets.forEach((t, i) => { if (t.alive && (i === 0 || this.has.has('gravacao'))) m.push({ p: t.head.add(V(0, 0.3, 0)), text: i ? 'Controlo' : 'Alvo', kind: 'target' }); });
      for (const i of this.needs) { const q = this.spot(i.id); if (q) m.push({ ...q, kind: 'thing' }); }
      if (this.clear) for (const x of d.exits) if (!x.needs || this.has.has(x.needs)) m.push({ p: V(x.at[0], level.ground(...x.at) + 1.4, x.at[1]), text: 'Saída', kind: 'exit' });
      if (this.carried) d.hides.forEach((h) => { if (flat({ x: h.at[0], z: h.at[1] }, player.pos) < 30) m.push({ p: V(h.at[0], level.ground(...h.at) + 1.1, h.at[1]), text: 'Esconder ' + h.label, kind: 'thing' }); });
      if (this.sack) m.push({ p: this.sack.at.clone().setY(this.sack.at.y + 0.6), text: 'As tuas armas', kind: 'thing' });
      const q = step?.at && this.level.steps ? this.spot(step.at) : null;
      if (q) m.push({ ...q, kind: 'thing' });
      if (this.scanT > 0) for (const u of d.uses) if (u.mark && !this.done.has(u.id) && step?.at !== u.id && flat({ x: u.at[0], z: u.at[1] }, player.pos) < 26) { const w = this.spot(u.id); if (w) m.push({ ...w, kind: 'thing' }); }
    }
    if (this.local?.marks && this.level.ways) m.push(...this.local.marks);
    this.marks = m;
    hud.marks(m, cam);
  }
}
