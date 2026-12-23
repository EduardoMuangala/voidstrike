import * as THREE from 'three';
import type { Fx } from './fx';
import type { Fate, Guard, GuardWorld, Stop } from './guard';
import type { Goal, Hud, Mark, Prompt } from './hud';
import type { Level } from './level';
import { CONTROL_LINES, ENDINGS, TARGET_LINES, VOICES, reel, type Bark, type Difficulty, type Line, type MissionDef } from './missions';
import type { Player } from './player';
import type { Sound } from './sound';

/** What a mission needs from the game around it. */
export interface Stage {
  level: Level; player: Player; guards: Guard[]; targets: Guard[]; world: GuardWorld; snd: Sound; hud: Hud; fx: Fx;
  props: Record<string, THREE.Object3D>;
  noise(p: THREE.Vector3, r: number, loud: boolean): void;
  /** The sleeves turn into the guards'. */
  dress(on: boolean): void;
  finish(r: Result): void;
  /** Somebody of the other side says one of the usual lines. */
  bark(g: Guard, kind: Bark, now?: boolean): void;
}
export interface Result { won: boolean; title: string; text: string[]; stars: number; rank: string; checks: { text: string; ok: boolean }[]; time: number; ending?: string }

interface Action { key: 'V' | 'X'; label: string; at: THREE.Vector3; reach?: number; hold?: number; run(): void }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
const ACCIDENT: Fate[] = ['poison', 'crushed', 'drowned'];

export class Mission {
  def: MissionDef;
  level: Difficulty;
  time = 0;
  disguised = false;
  /** Seconds of alarm left, and until the target leaves (-1 when he is not leaving). */
  hot = 0;
  leaving = -1;
  has = new Set<string>();
  stats = { kills: 0, ko: 0, found: 0, seen: 0, shots: 0, alarms: 0 };
  over = false;
  dark = 0;
  private s: Stage;
  private grab: { g: Guard; t: number; len: number; how: Fate } | null = null;
  private load: Guard | null = null;
  private poison = false;
  private dosed = false;
  private sip = 0;
  private fall = { on: false, v: 0, done: false };
  private hold = { id: '', t: 0 };
  private down = { V: false, X: false };
  private shotT = 9;
  private scanT = 0;
  private scanWait = 0;
  private fixer: Guard | null = null;
  private fixT = 0;
  private hides: number[];
  private said = new Set<string>();
  private lineT = 0;
  private confirmed = false;
  private confirmT = 0;
  private talkT = -1;
  private talked = 0;
  private scrapeT = 0;
  private sunk = new Map<Guard, number>();
  private vial: { at: THREE.Vector3; label: string };

  constructor(def: MissionDef, level: Difficulty, s: Stage) {
    this.def = def;
    this.level = level;
    this.s = s;
    this.hides = def.hides.map(() => 0);
    const [at, label] = def.poison.split('|'), [x, z, y] = at.split(',').map(Number);
    this.vial = { at: V(x, y, z), label };
    const P = s.props;
    for (const i of def.items) { P[i.model].position.set(i.at[0], i.y ?? 0, i.at[1]); P[i.model].rotation.y = i.turn ?? 0; }
    P.vial.position.copy(this.vial.at);
    P[def.cup.model].position.set(...def.cup.at);
    if (def.drop) this.hang(def.drop.high);
    s.level.pits = def.edge ? [def.edge.pit] : [];
    for (const l of def.open) this.radio(l);
    this.goals(true);
  }

  private radio(l: Line, now = false) { this.s.hud.say(l.who, l.text, l.s, now, () => this.s.snd.line(reel(VOICES[l.who], l.text), { radio: true })); }
  private control(k: keyof typeof CONTROL_LINES, now = false) { this.radio({ who: 'Controlo', text: CONTROL_LINES[k] }, now); }
  /** What a target says out loud. */
  private aloud(g: Guard, text: string, now = false) {
    const n = this.def.targets[this.s.targets.indexOf(g)].name, last = n.split(' ').at(-1)!, v = VOICES[last] ?? VOICES[n];
    this.s.hud.say(VOICES[last] ? last : n, text, undefined, now, () => this.s.snd.line(reel(v, text), { p: g.head, wall: !this.s.level.clear(this.s.player.eye, g.head) }));
  }
  private hang(y: number) { const d = this.def.drop!; this.s.props.load.position.set(d.over[0], y, d.over[1]); this.s.props.cable.position.set(d.over[0], 0, d.over[1]); }

  /** Main targets still standing. */
  private get todo() { return this.s.targets[0]; }
  private get needs() { return this.def.items.filter((i) => i.need && !this.has.has(i.id)); }
  /** May the player leave? */
  private get done() { return this.needs.length === 0 && (!this.todo.alive || this.has.has('gravacao')); }

  goals(flash = false) {
    const d = this.def, g: Goal[] = [{ text: `Elimina ${d.targets[0].name}`, done: !this.todo.alive }];
    for (const i of d.items) g.push({ text: i.label, done: this.has.has(i.id) });
    if (d.talk) {
      g.push({ text: 'Ouve a conversa no escritório', done: this.has.has('gravacao'), extra: true });
      if (this.has.has('gravacao')) g.push({ text: 'T. V. é Controlo. A decisão é tua', done: !this.s.targets[1].alive, extra: true });
    }
    if (this.done) g.push({ text: 'Sai sem dar nas vistas', done: false });
    this.s.hud.goals(g, flash);
  }

  // ---- what others see of the player

  /** Doing something no guard would do. */
  private get odd() { return !!this.grab || !!this.load || this.shotT < 2.5 || this.s.player.ads > 0.6 || this.hold.t > 0.15; }
  cover(g: Guard, dist: number) {
    if (!this.disguised || this.odd) return 1;
    const hard = this.level.id === 'fantasma';
    if (g.role === 'chief') return dist < 6.5 ? 0.8 : 0;
    if (g.role === 'target') return dist < 2.2 ? 0.4 : 0;
    return dist < (hard ? 3 : 1.4) ? 0.35 : 0;
  }
  shot() { this.shotT = 0; this.stats.shots++; }

  call(g: Guard, kind: Bark) {
    const { hud, player } = this.s;
    if (g.role !== 'target') this.s.bark(g, kind, kind === 'contact');
    else if (kind === 'contact' && flat(g.pos, player.pos) < 20) this.aloud(g, TARGET_LINES.contact, true);
    if (kind === 'contact') {
      this.stats.seen++;
      if (this.disguised) { this.disguised = false; this.s.dress(false); hud.say('', 'O disfarce já não serve.'); }
      this.alarm(player.pos);
    }
  }

  private alarm(p: THREE.Vector3) {
    const { guards, targets, world } = this.s, first = this.hot <= 0;
    this.hot = this.level.calm;
    if (!first) return;
    this.stats.alarms++;
    for (const g of guards) if (g.role !== 'target' && flat(g.pos, p) < 45) g.warn(p, world);
    if (targets[0].alive) {
      for (const t of targets) t.warn(p, world);
      if (this.leaving < 0) { this.leaving = this.level.escape; this.control('seen'); }
    }
  }

  found(g: Guard, b: Guard) {
    if (b.found) return;
    b.found = true;
    if (ACCIDENT.includes(b.fate)) { this.s.bark(g, b.fate === 'poison' ? 'heart' : 'accident', true); return; }
    this.stats.found++;
    this.s.bark(g, b.fate === 'ko' ? 'body' : 'dead', true);
    this.alarm(b.chest);
  }

  arrive(g: Guard, s: Stop) {
    const { player, hud, snd, level } = this.s;
    if (!s.say || this.said.has(s.say)) return;
    const d = flat(g.pos, player.pos), t = s.say;
    if (d > (g.role === 'target' ? 13 : 10) || this.hot > 0) return;
    this.said.add(t);
    if (g.role === 'target') this.aloud(g, t);
    else hud.say('Guarda', t, undefined, false, () => snd.line(reel(g.voice, t), { p: g.head, wall: !level.clear(player.eye, g.head) }));
  }

  fell(g: Guard, fate: Fate) {
    const { snd, targets } = this.s, at = g.pos.clone();
    if (fate !== 'drowned') setTimeout(() => snd.thud(at), 480);
    if (g.role !== 'target') { if (fate === 'ko') this.stats.ko++; else this.stats.kills++; return; }
    this.leaving = -1;
    if (g === targets[0]) for (const l of this.def.after) this.radio(l);
    else this.s.hud.say('', 'O rádio ficou calado. Controlo já não responde.', 5);
    this.goals(true);
  }

  // ---- what the player can do here

  private actions(): Action[] {
    const { player, guards, level, props, hud, snd, world } = this.s, d = this.def, out: Action[] = [];
    if (this.grab || player.hp <= 0) return out;
    if (this.load) {
      const g = this.load;
      d.hides.forEach((h, i) => { if (this.hides[i] < 2) out.push({ key: 'V', label: `Esconder ${h.label}`, at: V(h.at[0], 0, h.at[1]), reach: 1.7, hold: 0.9, run: () => { this.hides[i]++; this.drop(); g.hide(); snd.locker(); } }); });
      if (d.edge?.z && player.pos.z > d.edge.z - 0.9) out.push({ key: 'V', label: 'Atirar à água', at: player.pos, hold: 0.8, run: () => { this.drop(); g.hide(); snd.splash(player.pos); } });
      out.push({ key: 'X', label: 'Largar o corpo', at: player.pos, run: () => this.drop() });
      return out;
    }
    const fwd = V(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    for (const g of guards) {
      if (g.hidden) continue;
      if (g.alive) {
        if (!g.calm && !(g.mood === 'suspect' && !g.sees) && g.mood !== 'panic') continue;
        const to = player.pos.clone().sub(g.pos), l = Math.hypot(to.x, to.z), back = (to.x * Math.sin(g.yaw) + to.z * Math.cos(g.yaw)) / (l || 1);
        if (l > 1.45 || back > -0.15 && g.mood !== 'panic') continue;
        const target = g.role === 'target', e = d.edge, st = g.stop;
        const wet = target && e && g.there && st.tag === e.tag;
        if (wet) out.push({ key: 'X', label: e.label, at: g.pos, reach: 1.6, run: () => this.take(g, 'drowned', 0.55) });
        out.push({ key: 'V', label: target ? 'Eliminar em silêncio' : 'Pôr a dormir', at: g.pos, reach: 1.6, run: () => this.take(g, target ? 'strangled' : 'ko', target ? 2.3 : 1.8) });
      } else if (!this.sunk.has(g)) {
        const at = g.chest;
        out.push({ key: 'V', label: 'Arrastar o corpo', at, reach: 1.5, run: () => { this.load = g; player.free = player.load = true; snd.rustle(); } });
        if (g.role !== 'target' && !g.stripped && !this.disguised) out.push({ key: 'X', label: 'Vestir o uniforme', at, reach: 1.5, hold: 1.8, run: () => { g.stripped = true; this.disguised = true; this.s.dress(true); snd.rustle(); hud.say('', 'Disfarçado. O chefe da segurança conhece todas as caras.', 4); } });
      }
    }
    for (const i of d.items) if (!this.has.has(i.id)) out.push({ key: 'V', label: i.label, at: V(i.at[0], i.y ?? 0, i.at[1]), hold: 0.5, run: () => { this.has.add(i.id); props[i.model].visible = false; snd.paper(); if (i.say) hud.say('Leste', i.say, 6); this.goals(true); } });
    if (!this.poison && !this.dosed) out.push({ key: 'V', label: `Levar: ${this.vial.label}`, at: this.vial.at, hold: 0.4, run: () => { this.poison = true; props.vial.visible = false; snd.click(0, 2400, 0.4); hud.say('', `Agora podes estragar ${d.cup.label}.`); } });
    if (this.poison) out.push({ key: 'V', label: `Envenenar ${d.cup.label}`, at: V(...d.cup.at), reach: 1.6, hold: 1.1, run: () => { this.poison = false; this.dosed = true; snd.click(0, 3000, 0.3); hud.say('', 'Está feito. Agora é esperar que ele beba.'); } });
    if (d.drop && !this.fall.on && !this.fall.done) { const c = d.drop.control; out.push({ key: 'V', label: c.label, at: V(c.at[0], c.y, c.at[1]), hold: 0.6, run: () => { this.fall.on = true; props.cable.visible = false; snd.locker(); } }); }
    out.push({ key: 'V', label: (level.powered ? 'Desligar ' : 'Ligar ') + d.power.label, at: V(d.power.at[0], d.power.y, d.power.at[1]), hold: 0.7, run: () => this.power(!level.powered) });
    if (!this.said.has('nota')) out.push({ key: 'V', label: d.note.label, at: V(d.note.at[0], d.note.y, d.note.at[1]), hold: 0.3, run: () => { this.said.add('nota'); snd.paper(); hud.say('Aviso', d.note.text, 9, true); } });
    if (this.done) for (const x of d.exits) out.push({ key: 'V', label: x.label, at: V(x.at[0], 0, x.at[1]), reach: 1.7, hold: 1, run: () => this.leave() });
    void world; void fwd;
    return out;
  }

  private take(g: Guard, how: Fate, len: number) {
    g.seize();
    this.grab = { g, t: 0, len, how };
    const p = this.s.player;
    p.free = p.busy = true;
    if (how === 'drowned') { this.s.snd.rustle(); this.aloud(g, TARGET_LINES.shove, true); } else this.s.snd.choke();
  }
  private drop() { if (!this.load) return; this.load.carry(null); this.load = null; const p = this.s.player; p.free = p.load = false; p.reach = null; }

  power(on: boolean) {
    const { level, snd, guards, player } = this.s;
    if (level.powered === on) return;
    level.power(on);
    snd.power(on);
    this.fixer = null;
    this.dark = on ? 0 : 1;
    this.fixT = 14;
    const near = guards.filter((g) => g.alive && g.role !== 'target').sort((a, b) => flat(a.pos, player.pos) - flat(b.pos, player.pos))[0];
    if (!on && near) this.s.bark(near, 'power');
  }

  /** An explosion cannot be explained away. */
  boom(p: THREE.Vector3) { this.alarm(p); }
  scan() {
    if (!this.level.scan || this.scanWait > 0) return;
    this.scanT = this.level.marks ? 20 : 7;
    this.scanWait = this.scanT + (this.level.marks ? 0 : 16);
    this.s.snd.tick();
    this.goals(true);
  }

  private leave() {
    const T = this.s.targets, id = this.def.id;
    if (id !== 'encosta') return this.end(true, this.def.title, this.def.won);
    const e = T[1].alive ? (T[0].alive ? 'livro' : 'ordem') : 'fio';
    this.end(true, ENDINGS[e].title, ENDINGS[e].text, e);
  }
  end(won: boolean, title: string, text: string[], ending?: string) {
    if (this.over) return;
    this.over = true;
    this.drop();
    const s = this.stats, t = this.todo, natural = won && ACCIDENT.includes(t.fate), spared = won && t.alive;
    const checks = [
      { text: 'Ninguém te identificou', ok: s.seen === 0 },
      { text: 'Só caiu quem tinha de cair', ok: s.kills === 0 },
      { text: 'Nenhum corpo encontrado', ok: s.found === 0 },
      { text: spared ? 'Resolvido sem mortes' : 'Pareceu um acidente', ok: natural || (spared && s.kills === 0) },
    ];
    const stars = won ? 1 + checks.filter((c) => c.ok).length : 0;
    this.s.finish({ won, title, text, stars, rank: won ? ['', 'Carniceiro', 'Barulhento', 'Competente', 'Profissional', 'Fantasma'][stars] : 'Falhaste', checks, time: this.time, ending });
  }

  /** Keys held down this frame. */
  update(dt: number, keys: { V: boolean; X: boolean }, cam: THREE.PerspectiveCamera) {
    const { player, guards, targets, level, props, hud, snd, world } = this.s, d = this.def;
    if (!this.over) this.time += dt;
    this.shotT += dt;
    this.scanT -= dt;
    this.scanWait -= dt;

    // ---- the action closest to where the player looks
    const fwd = V(Math.sin(player.yaw), 0, Math.cos(player.yaw)), best: Partial<Record<'V' | 'X', { a: Action; s: number }>> = {};
    if (!this.over) for (const a of this.actions()) {
      const x = a.at.x - player.pos.x, z = a.at.z - player.pos.z, l = Math.hypot(x, z), dot = l < 0.35 ? 1 : (x * fwd.x + z * fwd.z) / l;
      if (l > (a.reach ?? 1.35) || dot < 0.35) continue;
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
          if (this.hold.id !== held) this.hold = { id: held, t: 0 };
          this.hold.t += dt;
          q = this.hold.t / b.hold;
          if (q >= 1) { this.down[k] = true; held = ''; b.run(); }
        }
      } else if (hit) { this.down[k] = true; b.run(); }
      show.push({ key: k, label: b.label, k: Math.min(1, q) });
      if (now) this.down[k] = true;
    }
    if (!held) this.hold = { id: '', t: 0 };
    player.busy = !!this.grab || this.hold.t > 0;
    hud.prompts(show);

    // ---- an arm around the neck
    if (this.grab) {
      const { g, how, len } = this.grab, f = V(Math.sin(g.yaw), 0, Math.cos(g.yaw)), left = V(f.z, 0, -f.x), t = (this.grab.t += dt);
      const push = how === 'drowned';
      player.glide(g.pos.clone().addScaledVector(f, push ? -0.62 : -0.42), g.yaw, dt);
      const neck = g.joint('neck', 0.03);
      player.reach = push
        ? { L: g.joint('chest', 0.12).addScaledVector(f, -0.12 + t * 0.3).addScaledVector(left, 0.12), R: g.joint('chest', 0.12).addScaledVector(f, -0.12 + t * 0.3).addScaledVector(left, -0.12) }
        : { L: neck.clone().addScaledVector(f, 0.10).addScaledVector(left, -0.13), R: neck.clone().addScaledVector(f, -0.03).addScaledVector(left, -0.10).add(V(0, 0.13, 0)) };
      if (t > len || !g.alive) {
        if (g.alive) g.fall(how, g.head, push ? f.clone().multiplyScalar(5.5).add(V(0, 0.6, 0)) : f.clone().multiplyScalar(-0.35), world);
        if (push) setTimeout(() => snd.splash(g.pos), 420);
        this.grab = null;
        player.free = false;
        player.reach = null;
      }
    }
    // ---- a body being dragged
    if (this.load) {
      const g = this.load, p = player.pos.clone().addScaledVector(fwd, 0.62).setY(0.50);
      if (player.hp <= 0 || flat(g.chest, player.pos) > 2.2) this.drop();
      else {
        g.carry(p);
        player.reach = { L: g.joint('armL'), R: g.joint('armR') };
        const v = player.speed;
        if (v > 0.3 && (this.scrapeT -= dt) < 0) { this.scrapeT = 0.62; snd.scrape(); }
      }
    }
    // ---- bodies in the water sink
    for (const g of guards) if (!g.alive && !g.hidden && (this.sunk.has(g) || g.chest.y < -0.25)) {
      const t = (this.sunk.get(g) ?? 0) + dt;
      this.sunk.set(g, t);
      if (t > 3) g.hide();
    }

    // ---- the cup and what is in it
    const T = targets[0], cup = props[d.cup.model];
    if (T.alive && T.calm && T.there && T.stop.tag === d.cup.tag && T.sick < 0) {
      this.sip += dt;
      const h = T.joint('handR', -0.05), f = V(Math.sin(T.yaw), 0, Math.cos(T.yaw));
      if (this.sip > 0.6) cup.position.copy(h).addScaledVector(f, 0.06).add(V(0, -0.02, 0));
      if (this.dosed && this.sip > 7) { T.sick = 0; this.dosed = false; }
    } else if (this.sip > 0) { this.sip = 0; cup.position.set(...d.cup.at); }
    if (T.sick > 3 && !this.said.has('tosse')) { this.said.add('tosse'); snd.cough(T.head); if (flat(T.pos, player.pos) < 16) this.aloud(T, TARGET_LINES.poison, true); }

    // ---- the load on the crane
    if (this.fall.on && d.drop) {
      const o = props.load;
      this.fall.v += 9.8 * dt;
      o.position.y -= this.fall.v * dt;
      if (o.position.y <= 0.02) {
        o.position.y = 0.02;
        o.rotation.set(0.05, 0.5, 0.09);
        this.fall = { on: false, v: 0, done: true };
        snd.crash(o.position);
        for (const g of guards) if (g.alive && flat(g.pos, o.position) < 1.15) g.fall('crushed', g.head, V(0, -3, 0), world);
        this.s.noise(o.position, 22, false);
      }
    }

    // ---- someone goes to see about the lights
    if (!level.powered) {
      const at = V(d.power.at[0], 0, d.power.at[1]);
      if ((this.fixT -= dt) <= 0) {
        if (!this.fixer?.alive) this.fixer = guards.filter((g) => g.role === 'guard' && g.alive && g.calm).sort((a, b) => flat(a.pos, at) - flat(b.pos, at))[0] ?? null;
        if (this.fixer) {
          if (flat(this.fixer.pos, at) < 1.5) { this.power(true); this.fixT = 0; }
          else { if (this.fixer.calm) this.fixer.hear(at, false, world); this.fixT = 4; }
        } else this.fixT = 10;
      }
    }

    // ---- alarm and flight
    if (this.hot > 0) {
      if (guards.some((g) => g.mood === 'combat')) this.hot = Math.max(this.hot, this.level.calm * 0.7);
      else if ((this.hot -= dt) <= 0) {
        if (!targets[0].fleeing) { this.leaving = -1; for (const g of guards) if (g.mood !== 'combat') g.relax(); if (T.alive) this.s.bark(guards.find((g) => g.alive && g.role !== 'target') ?? T, 'nothing'); }
        else this.hot = 1;
      }
    }
    if (this.leaving > 0 && T.alive && (this.leaving -= dt) <= 0) { this.leaving = 0; for (const t of targets) if (t.alive) { t.warn(t.pos, world); t.fleeing = true; } this.control('running', true); }
    if (!this.over && T.escaped && T.alive) this.end(false, 'O alvo fugiu', [`${d.targets[0].name} chegou ao carro. Amanhã está noutro país e sabe que alguém o procura.`, 'Se fores visto, corta-lhe o caminho antes que o tempo acabe.']);

    // ---- two people talking, if somebody listens
    const talk = d.talk;
    if (talk && !this.has.has(talk.proof!)) {
      const B = targets[1], on = T.alive && B.alive && T.calm && B.calm && T.there && T.stop.tag === talk.tag && flat(T.pos, player.pos) < talk.near;
      if (on && this.talked < talk.lines.length && (this.talkT -= dt) <= 0 && !hud.speaking) {
        const l = talk.lines[this.talked++];
        this.talkT = 0.4;
        const who = l.who === 'Brandt' ? T : B;
        hud.say(l.who, l.text, l.s, false, () => snd.line(reel(VOICES[l.who], l.text), { p: who.head, gain: 1.25, wall: !level.clear(player.eye, who.head) }));
        if (this.talked === talk.lines.length) { this.has.add(talk.proof!); this.goals(true); hud.say('', 'Ficou gravado. T. V. é Tomás Varela, e Tomás Varela é Controlo.', 6); }
      }
    }

    // ---- first look at the target
    if (!this.confirmed && T.alive) {
      const e = T.head, to = e.clone().sub(player.eye), l = to.length(), c = V(0, 0, -1).applyQuaternion(cam.quaternion);
      if (l < 22 && to.divideScalar(l).dot(c) > 0.93 && level.clear(player.eye, e)) this.confirmT += dt; else this.confirmT = 0;
      if (this.confirmT > 0.8) { this.confirmed = true; snd.tick(); hud.say('', `Alvo confirmado: ${d.targets[0].name}.`, 3); }
    }

    // ---- what the camera shows
    const st = this.leaving >= 0 && T.alive ? (T.fleeing ? 'O ALVO ESTÁ A FUGIR' : `O ALVO SAI EM ${Math.ceil(this.leaving)} S`) : this.hot > 0 ? 'ALARME' : this.disguised ? (this.odd ? 'DISFARCE EM RISCO' : 'DISFARCE: GUARDA') : '';
    hud.status(this.over ? '' : st, this.hot > 0 || (this.disguised && this.odd));
    const m: Mark[] = [];
    if (!this.over && (this.level.marks || this.scanT > 0)) {
      const full = this.scanT > 0;
      targets.forEach((t, i) => { if (t.alive && (i === 0 || this.has.has('gravacao'))) m.push({ p: t.head.add(V(0, 0.3, 0)), text: i ? 'Controlo' : 'Alvo', kind: 'target' }); });
      for (const i of this.needs) m.push({ p: V(i.at[0], (i.y ?? 0) + 0.15, i.at[1]), text: i.label.replace(/^Levar o? ?/, ''), kind: 'thing' });
      if (this.done) for (const x of d.exits) m.push({ p: V(x.at[0], 1.5, x.at[1]), text: 'Saída', kind: 'exit' });
      if (this.load) d.hides.forEach((h) => m.push({ p: V(h.at[0], 1.1, h.at[1]), text: 'Esconder ' + h.label, kind: 'thing' }));
      if (this.poison) m.push({ p: V(...d.cup.at), text: d.cup.label, kind: 'thing' });
      if (full) {
        if (!this.poison && !this.dosed && T.alive) m.push({ p: this.vial.at.clone(), text: this.vial.label, kind: 'thing' });
        if (d.drop && !this.fall.done && T.alive) m.push({ p: V(d.drop.control.at[0], 1.4, d.drop.control.at[1]), text: 'Comando da grua', kind: 'thing' });
        m.push({ p: V(d.power.at[0], 1.4, d.power.at[1]), text: 'Quadro da luz', kind: 'thing' });
        if (!this.said.has('nota')) m.push({ p: V(d.note.at[0], d.note.y, d.note.at[1]), text: 'Aviso', kind: 'thing' });
      }
    }
    hud.marks(m, cam);
    this.lineT -= dt;
  }
}
