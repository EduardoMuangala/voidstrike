import * as THREE from 'three';
import type { Goal, Mark } from './hud';
import type { Action, Mission, Stage } from './mission';
import type { Line } from './missions';

/** Something the player can answer. */
export interface Reply {
  text: string;
  /** Kwanzas that change hands. Without them the answer cannot be given. */
  pay?: number;
  /** Where the talk goes on; it ends when left out. */
  go?: string | ((m: Mission) => string);
  when?: (m: Mission) => boolean;
  /** Not offered a second time. */
  once?: boolean;
  run?: (m: Mission) => void;
}
/** One thing somebody says. With several versions, the lot of the round decides which. */
export interface Say { text: string | string[]; /** Heading in the notebook, if it is worth writing down. */ clue?: string; run?: (m: Mission) => void; ask?: Reply[] }
/** Everything one person has to say. */
export interface Talk { who: string; /** Calls out to the player when he walks by, in the words with which the talk begins. */ calls?: boolean; label?: string; reach?: number; when?: (m: Mission) => boolean; start: string | ((m: Mission) => string); nodes: Record<string, Say> }

/** Something to be done before the story goes on. */
export interface Task {
  id: string;
  text: string;
  /** What is marked for it: a person, a use, a lock, a thing, a job, a place on the plan, or a point. */
  at?: string | [number, number];
  done: (m: Mission) => boolean;
  when?: (m: Mission) => boolean;
  /** Said by Controlo when the player gets nowhere, one after the other. */
  hints?: string[];
  /** Worth doing, not needed. */
  extra?: boolean;
  /** Only for whoever has settled on one of these plans, separated by spaces. */
  plan?: string;
}
/**
 * One way to go about a part of the story. Clues make it known; the player picks one and lives with it: what comes next, what it
 * costs and what can go wrong depend on it. He may think better of it later.
 */
export interface Plan { id: string; name: string; /** What speaks for it and against it. */ about: string; /** Money or time, in two or three words. */ cost: string; known: (m: Mission) => boolean; run?: (m: Mission) => void; /** Which of the ways to the target it is. */ way?: number }
export interface Act {
  title: string;
  /** What it is about, for those who come back to it. */
  about: string;
  open?: Line[];
  tasks: Task[];
  /** Any one of the tasks is enough. */
  any?: boolean;
  /** Ways to choose from, and the question that is asked. */
  plans?: { ask: string; list: Plan[]; /** Nothing goes on until he has settled on one. */ must?: boolean };
  /** He has got past all this without asking anybody. */
  skip?: (m: Mission) => boolean;
  /** Puts the world as this part of the story needs it; `again` when it is taken up from here. */
  set?: (m: Mission, again: boolean) => void;
}

/** Things to carry from one place to another. */
export interface Haul { id: string; kind: 'haul'; from: [number, number]; to: [number, number]; n: number; pay: number; what: string; model?: string; size?: number; done?: (m: Mission) => void }
/** Orders to take to the tables of a bar, each with its drink. */
export interface Serve { id: string; kind: 'serve'; drinks: { name: string; at: [number, number]; y?: number }[]; seats: { at: [number, number]; who?: string }[]; n: number; pay: number; /** Seconds a guest is willing to wait. */ wait?: number; /** How far one may stand from the drinks. */ reach?: number; hear?: { after: number; who: string; voice: string; text: string | string[]; clue: string }[]; done?: (m: Mission) => void }
/** Things that lie about and are wanted. */
export interface Gather { id: string; kind: 'gather'; spots: [number, number][]; n: number; what: string; model: string; size?: number; pay?: number; done?: (m: Mission) => void }
export type Job = Haul | Serve | Gather;

/** Somewhere worth knowing on the plan. */
export interface Place { name: string; at: [number, number]; icon: 'bar' | 'loja' | 'oficina' | 'casa' | 'porta' | 'cofre' | 'luz' | 'barco' | 'pessoa' | 'trabalho' | 'escada' | 'roupa'; /** Only once this has been found out. */ after?: string }

/** What is kept at the beginning of each act, so that nobody has to go back further than that. */
export interface Keep { id: string; level: string; act: number; money: number; has: string[]; done: string[]; free: string[]; notes: { title: string; text: string }[]; secret: Record<string, string>; suit: string; worn: string[]; bare: boolean; at: [number, number, number]; time: number; stats: Record<string, number>; said: string[]; /** The plan of each part. */ plans?: Record<string, string>; /** Who will not get up again. */ down?: string[]; /** What only this place has to remember. */ local?: Record<string, number>; /** The run in the ranking, the thread that all saves of one game hang on, how far along it this one is, and how often he has gone back. */ run?: string; trail?: string; steps?: number; rewinds?: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
export const kz = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ')} Kz`;
/** Guests whose drink is wrong, or late. */
/** Said by whoever is asked for one thing more. */
export const MORE = 'Diz lá.';
export const GUESTS = { wrong: ['Xé, não foi isto que eu pedi.'], late: ['Já me passou a sede. Esquece.'] };

/** Leads through the acts of a mission: talks, jobs, money, what is to be done next and help for whoever is stuck. */
export class Story {
  act = 0;
  money: number;
  /** The job at hand. */
  job: { d: Job; n: number; left: number; hand: string; orders: { seat: number; want: number; t: number }[]; next: number; objs: THREE.Object3D[]; tips: number; heard: number; /** The table that called last, and what for. */ last: [number, number] } | null = null;
  private m: Mission;
  private s: Stage;
  private acts: Act[];
  private once = new Set<string>();
  private met = new Set<string>();
  /** What has been done in this part, and when. */
  private ticked = new Map<string, number>();
  private slow = 0;
  private stuck = 0;
  private hint = 0;
  private now: { t: Talk; key: string } | null = null;
  private began = false;
  /** Which task the help is about. */
  private aim = '';

  constructor(m: Mission, s: Stage) { this.m = m; this.s = s; this.acts = m.def.acts ?? []; this.money = m.def.money ?? 0; }
  get last() { return this.act >= this.acts.length - 1; }
  get chapter() { return this.acts[this.act]; }

  // ---- plans
  private picked = new Map<string, string>();
  /** Seconds until the question comes up by itself, once enough is known. */
  private ripe = -1;
  private asked = 0;
  /** The plan the player follows in this part. */
  get plan() { return this.picked.get(String(this.act)) ?? ''; }
  /** What he could settle on by now. */
  private get ways() { return (this.chapter?.plans?.list ?? []).filter((p) => p.known(this.m)); }
  /** Is there something to choose, and has he not chosen yet? */
  get torn() { return !this.plan && this.ways.length > 0; }
  /** The question of how to go on. What he does not know about he is not told, only that there is more. */
  choose() {
    const a = this.chapter, { m, s } = this;
    if (!a?.plans || this.now || s.riddle.open || m.hot > 0 || this.job?.hand) return false;
    const list = this.ways, more = a.plans.list.length - list.length;
    if (!list.length) { m.note('Ainda não sabes de caminho nenhum. Puxa conversa com o pessoal e abre bem os olhos.', 5); return false; }
    this.asked = list.length;
    s.riddle.show({ kind: 'talk', plan: true, title: this.plan ? 'Mudar de plano?' : 'Qual é o teu plano?', about: a.plans.ask + (more ? ` Há ${more > 1 ? `mais ${more} maneiras` : 'mais uma maneira'} que ainda não descobriste.` : ''), purse: this.money ? kz(this.money) : '', replies: [...list.map((p) => ({ text: `${p.id === this.plan ? '✓ ' : ''}${p.name}`, note: p.about, tag: p.cost, off: false })), { text: this.plan ? 'Fico com o plano que tenho.' : 'Ainda não. Quero saber mais.', note: '', tag: '', off: false }] }, [], (ok, i) => {
      const p = ok ? list[i] : undefined;
      if (!p || p.id === this.plan) return;
      const first = !this.plan;
      if (!first) m.done.delete('plano:' + this.plan);
      this.picked.set(String(this.act), p.id);
      if (p.way !== undefined) m.follow(p.way);
      m.done.add('plano:' + p.id);
      p.run?.(m);
      s.snd.pencil();
      m.jot({ title: first ? 'O meu plano' : 'Mudei de plano', text: `${p.name}. ${p.about}` }, true);
      s.hud.stamp(p.name);
      m.goals(true);
    });
    return true;
  }
  /** Is this task for him, now? */
  private mine(t: Task) { return (!t.plan || t.plan.split(' ').includes(this.plan)) && (!t.when || t.when(this.m)); }
  get talking() { return !!this.now; }

  /** Is he still on his way to the first person he has been sent to? */
  get lead() { const t = this.acts[0]?.tasks[0]; return this.act === 0 && !!t && !t.done(this.m); }
  /** Opens the first act, or takes up a later one. */
  begin(k?: Keep) {
    if (k) {
      this.act = k.act;
      this.money = k.money;
      for (let i = 0; i <= k.act; i++) this.acts[i].set?.(this.m, true);
    } else this.acts[0]?.set?.(this.m, false);
    this.people();
    this.open(!!k);
    this.began = true;
  }
  /** Who is there in this act, and who is not yet or no longer. */
  private people() {
    for (const p of this.m.def.people) {
      if (p.from === undefined && p.until === undefined) continue;
      const g = this.s.guards.find((q) => q.id === p.id);
      if (!g || !g.alive) continue;
      const here = this.act >= (p.from ?? 0) && this.act <= (p.until ?? 99);
      // somebody who is on his way comes in his own time
      if (this.m.coming.has(p.id)) continue;
      if (here === g.away) g.enter(here, this.s.level);
    }
  }
  private open(again: boolean) {
    const a = this.chapter;
    if (!a) return;
    this.stuck = this.hint = this.asked = 0;
    this.ripe = -1;
    this.ticked.clear();
    if (this.acts.length > 1) this.s.hud.stamp(`${this.act + 1}. ${a.title}`);
    if (again) this.m.note(a.about, 7); else for (const l of a.open ?? []) this.m.tellMe(l);
    this.s.keep(this.keep());
    this.m.goals(true);
  }
  keep(): Keep {
    const { m, s } = this, p = s.player;
    return { id: m.def.id, level: m.level.id, act: this.act, money: this.money, has: [...m.has], done: [...m.done], free: [...m.free], notes: m.notes.map((n) => ({ ...n })), secret: { ...s.secret }, suit: m.suit, worn: [...m.worn], bare: p.bare, at: [p.pos.x, p.pos.z, p.yaw], time: m.time, stats: { ...m.stats }, run: m.run, trail: m.trail, steps: ++m.steps, rewinds: m.rewinds, said: [...this.once, ...this.met], plans: Object.fromEntries(this.picked), down: s.guards.filter((g) => !g.alive).map((g) => g.id), local: m.local?.save?.() };
  }
  /** What had been said and asked before is not new any more. */
  recall(k: Keep) { for (const x of k.said) { this.once.add(x); this.met.add(x); } for (const a in k.plans ?? {}) this.picked.set(a, k.plans![a]); }

  // ---- money
  pay(n: number) { if (this.money < n) return false; this.money -= n; this.s.snd.coins(false); this.s.hud.purse(kz(this.money), -n); return true; }
  earn(n: number) { this.money += n; this.s.snd.coins(true); this.s.hud.purse(kz(this.money), n); }

  // ---- talks
  private guard(id: string) { return this.s.guards.find((g) => g.id === id && g.alive && !g.hidden); }
  /** For a moment the player's eyes go to whoever he talks to. After that they are his own again. */
  private turning = 0;
  talk(t: Talk) {
    const g = this.guard(t.who);
    if (!g) return;
    this.s.player.vel.set(0, 0, 0);
    this.turning = 0.8;
    const first = typeof t.start === 'string' ? t.start : t.start(this.m);
    this.met.add('=' + t.who);
    // what was called out a moment ago is not said twice
    const c = this.called.get(t.who), again = !!c && c.key === first && this.m.time - c.at < 90;
    this.say(t, first, true, again);
    if (again) t.nodes[first].run?.(this.m);
  }
  /** Has the player spoken with this person? */
  spoke(who: string) { return this.met.has('=' + who); }
  private say(t: Talk, key: string, aloud: boolean, more = false) {
    const n = t.nodes[key], g = this.guard(t.who), { m, s } = this;
    if (!n || !g) return this.hush();
    const text = more ? MORE : typeof n.text === 'string' ? n.text : n.text[Number(s.secret.vez ?? 0) % n.text.length];
    const heard = s.snd.said([g.name, g.voice], text);
    if (g.chat === null || aloud) g.chat = Math.atan2(s.player.pos.x - g.pos.x, s.player.pos.z - g.pos.z);
    this.now = { t, key };
    if (aloud) { g.saying = 0.8 + text.length * 0.06; m.aloud(g, text, true, true); if (!more) n.run?.(m); if (n.clue && !more) m.jot({ title: n.clue, text: `«${heard}»` }, true); }
    const id = (r: Reply) => `${t.who}/${key}/${r.text}`;
    const open = (q: Say, k: string) => (q.ask ?? []).filter((r) => !(r.once && this.once.has(`${t.who}/${k}/${r.text}`)) && !(r.when && !r.when(m)));
    const list = open(n, key);
    // one can always come back to what one wanted to ask in the first place
    const top = typeof t.start === 'string' ? t.start : t.start(m), back: Reply | null = key !== top && t.nodes[top] && open(t.nodes[top], top).some((r) => r.go && r.go !== key && !list.some((q) => q.go === r.go)) ? { text: 'Já agora, outro mambo.' } : null;
    if (back) list.splice(list.length && !list.at(-1)!.go && !list.at(-1)!.run ? list.length - 1 : list.length, 0, back);
    if (!list.some((r) => r !== back)) list.push({ text: 'Tá bem. Valeu.' });
    s.riddle.show({ kind: 'talk', title: m.called(g), about: heard, purse: this.money ? kz(this.money) : '', replies: list.map((r) => ({ text: r.text, tag: r.pay ? kz(r.pay) : '', off: !!r.pay && r.pay > this.money })) }, [], (ok, i) => {
      if (!ok) return this.hush();
      const r = list[i];
      if (r === back) return this.say(t, top, true, true);
      if (r.pay && !this.pay(r.pay)) return this.say(t, key, false);
      this.once.add(id(r));
      r.run?.(m);
      const next = typeof r.go === 'function' ? r.go(m) : r.go;
      if (next) this.say(t, next, true); else this.hush();
      m.goals();
    });
  }
  /** What the people who sell something have called out, and when. */
  private called = new Map<string, { key: string; at: number }>();
  private hailT = 0;
  private hail(dt: number) {
    const { m, s } = this, p = s.player;
    if ((this.hailT -= dt) > 0) return;
    this.hailT = 0.4;
    if (m.hot > 0 || this.now || s.riddle.open || s.hud.speaking || m.showing) return;
    for (const t of m.def.talks ?? []) {
      if (!t.calls || this.called.has(t.who) || this.met.has('=' + t.who)) continue;
      const g = this.guard(t.who);
      if (!g?.calm || g.away || g.pos.distanceTo(p.pos) > (p.seat ? 13 : 6.5) || !s.level.clear(p.eye, g.head)) continue;
      const key = typeof t.start === 'string' ? t.start : t.start(m), n = t.nodes[key], text = typeof n.text === 'string' ? n.text : n.text[Number(s.secret.vez ?? 0) % n.text.length];
      this.called.set(t.who, { key, at: m.time });
      g.chat = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z);
      g.saying = 0.8 + text.length * 0.06;
      m.later(4.5, () => { if (this.now?.t !== t) g.chat = null; });
      m.aloud(g, text, false, true);
      return;
    }
  }
  private hush() { const g = this.now && this.guard(this.now.t.who); if (g) g.chat = null; this.now = null; }

  // ---- jobs
  hire(id: string) {
    const d = this.m.def.jobs?.find((j) => j.id === id);
    if (!d) return;
    if (this.job) { this.m.note('Acaba primeiro o trabalho que tens a meio.', 4); return; }
    this.job = { d, n: 0, left: d.n, hand: '', orders: [], next: 1.2, objs: [], tips: 0, heard: 0, last: [-1, -1] };
    const y = (p: [number, number]) => this.s.level.ground(...p);
    if (d.kind === 'haul') for (let i = 0; i < d.n; i++) { const o = this.s.thing(d.model ?? 'load'); this.pile(o, d.from, i, d.size ?? 0.42); this.job.objs.push(o); }
    if (d.kind === 'gather') for (const p of d.spots) { const o = this.s.thing(d.model); o.position.set(p[0], y(p), p[1]); o.scale.setScalar(d.size ?? 1); this.job.objs.push(o); }
    this.m.note(d.kind === 'haul' ? `Leva ${d.n} ${d.what} até ao sítio marcado. O kumbu vem no fim.` : d.kind === 'serve' ? 'Vai buscar o pedido certo ao balcão e leva-o à mesa que chamou.' : `Procura: ${d.what}. Precisas de ${d.n}.`, 6);
    this.m.goals(true);
  }
  /** Stacks things two by two. */
  private pile(o: THREE.Object3D, at: [number, number], i: number, size: number) {
    const k = i % 4, x = at[0] + ((k % 2) - 0.5) * size * 1.5, z = at[1] + ((k >> 1) - 0.5) * size * 1.3;
    o.scale.setScalar(size);
    o.position.set(x, this.s.level.ground(...at) + Math.floor(i / 4) * size * 0.95, z);
    o.rotation.set(0, i * 0.7, 0);
    o.updateMatrixWorld(true);
  }
  private finish() {
    const j = this.job!, { m, s } = this;
    this.job = null;
    m.stats.jobs++;
    s.player.load = s.player.free = false;
    s.player.reach = null;
    m.done.add('trabalho:' + j.d.id);
    // the first round is worth the most: after that there is less to do, and everybody has seen the new face
    const pay = Math.round(((j.d.pay ?? 0) * [1, 0.6, 0.35, 0.2][Math.min(3, m.slip('trabalho:' + j.d.id) - 1)]) / 100) * 100 + j.tips;
    if (pay) { this.earn(pay); m.note(`Salo feito. Ganhaste ${kz(pay)}.`, 5); }
    if (j.d.kind !== 'haul') for (const o of j.objs) o.removeFromParent();
    j.d.done?.(m);
    m.goals(true);
  }
  /** Lets go of what is in the hands. */
  drop() {
    const j = this.job, p = this.s.player;
    if (!j?.hand) return;
    if (j.d.kind === 'haul') { const o = j.objs[j.n]; o.position.set(p.pos.x + Math.sin(p.yaw) * 0.6, this.s.level.floorAt(p.pos.x, p.pos.z, p.pos.y), p.pos.z + Math.cos(p.yaw) * 0.6); o.rotation.set(0, p.yaw, 0); o.updateMatrixWorld(true); this.fallen = o.position.clone(); }
    j.hand = '';
    p.load = p.free = false;
    p.reach = null;
  }
  private fallen: THREE.Vector3 | null = null;
  private take(what: string) { const j = this.job!, p = this.s.player; j.hand = what; if (j.d.kind === 'haul') { p.free = p.load = true; } this.s.snd.rustle(); }

  actions(): Action[] {
    const { m, s } = this, out: Action[] = [], p = s.player, j = this.job, y = (q: [number, number]) => s.level.ground(...q);
    if (m.hot <= 0) for (const t of m.def.talks ?? []) {
      const g = this.guard(t.who);
      if (!g || !g.calm || (t.when && !t.when(m)) || Math.abs(g.pos.y - p.pos.y) > 1.6 || (j?.hand && j.d.kind === 'haul')) continue;
      const r = t.reach ?? 2.5;
      if (flat(g.pos, p.pos) < r) out.push({ key: 'V', label: t.label ?? `Falar com ${m.called(g)}`, at: g.pos, reach: r, plain: true, last: true, run: () => this.talk(t) });
    }
    if (!j) return out;
    if (j.d.kind === 'haul') {
      const d = j.d;
      if (!j.hand) { const at = this.fallen ? this.fallen : V(d.from[0], y(d.from), d.from[1]); out.push({ key: 'V', label: `Pegar: ${d.what.replace(/s$/, '')}`, at, reach: 1.9, hold: 0.5, plain: true, run: () => { this.fallen = null; this.take(d.what); } }); }
      else {
        out.push({ key: 'V', label: 'Pousar aqui', at: V(d.to[0], y(d.to), d.to[1]), reach: 2.1, hold: 0.4, plain: true, run: () => { const o = j.objs[j.n]; this.drop(); this.fallen = null; this.pile(o, d.to, j.n, d.size ?? 0.42); j.n++; s.snd.thud(o.position); if (j.n >= d.n) this.finish(); else m.goals(); } });
        out.push({ key: 'X', label: 'Largar', at: p.pos, plain: true, run: () => this.drop() });
      }
    } else if (j.d.kind === 'serve') {
      const d = j.d;
      for (const q of d.drinks) if (j.hand !== q.name) out.push({ key: 'X', label: `Pegar: ${q.name}`, at: V(q.at[0], q.y ?? y(q.at) + 1.1, q.at[1]), reach: d.reach ?? 1.25, plain: true, run: () => { this.take(q.name); s.snd.glass(); } });
      if (j.hand) for (const o of j.orders) { const q = d.seats[o.seat]; out.push({ key: 'V', label: `Servir: ${j.hand}`, at: V(q.at[0], y(q.at), q.at[1]), reach: 1.7, plain: true, run: () => this.serve(o) }); }
    } else for (const [i, q] of j.d.spots.entries()) if (j.objs[i].visible) out.push({ key: 'V', label: `Apanhar: ${j.d.what}`, at: V(q[0], y(q), q[1]), reach: 1.6, hold: 0.7, plain: true, run: () => { j.objs[i].visible = false; j.n++; s.snd.rustle(); m.goals(); if (j.n >= j.d.n) this.finish(); } });
    return out;
  }
  private serve(o: { seat: number; want: number; t: number }) {
    const j = this.job!, d = j.d as Serve, g = d.seats[o.seat].who ? this.guard(d.seats[o.seat].who!) : undefined, right = d.drinks[o.want].name === j.hand;
    j.hand = '';
    this.s.snd.glass();
    if (!right) { if (g) this.m.aloud(g, GUESTS.wrong[0], true); return; }
    j.orders.splice(j.orders.indexOf(o), 1);
    j.n++;
    j.tips += Math.round((o.t / (d.wait ?? 45)) * 4) * 100;
    const h = d.hear?.[j.heard];
    if (h && j.n >= h.after) { j.heard++; const text = typeof h.text === 'string' ? h.text : h.text[Number(this.s.secret.vez ?? 0) % h.text.length]; this.m.overhear(h.who, text); this.m.jot({ title: h.clue, text: `«${text}»` }); }
    if (j.n >= d.n) this.finish(); else this.m.goals();
  }

  update(dt: number) {
    const { m, s } = this, p = s.player, j = this.job;
    p.talks = !!this.now && !p.seat;
    this.hail(dt);
    if (this.now) { const g = this.guard(this.now.t.who); if (g && this.turning > 0) { this.turning -= dt; const h = g.head; p.regard(h.setY(h.y - 0.13), dt); } if (!s.riddle.open || !g || !g.calm || m.hot > 0) { if (s.riddle.open) s.riddle.close(); this.hush(); } }
    // ---- whoever has something to say stops when the player walks up
    else if (m.hot <= 0 && !p.seat && !(j?.hand && j.d.kind === 'haul')) for (const t of m.def.talks ?? []) {
      const g = this.guard(t.who);
      if (!g || !g.calm) continue;
      const x = g.pos.x - p.pos.x, z = g.pos.z - p.pos.z, l = Math.hypot(x, z);
      if (l < 3.4 && Math.abs(g.pos.y - p.pos.y) < 1.6 && (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / (l || 1) > 0.8) g.heed = 0.5;
    }
    // ---- the job
    if (j) {
      if (m.hot > 0 && j.hand) this.drop();
      if (j.hand && j.d.kind === 'haul') {
        // both hands under the crate
        const o = j.objs[j.n], f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), l = V(f.z, 0, -f.x), c = p.eye.clone().addScaledVector(f, 0.52).add(V(0, -0.60 - Math.max(0, p.pitch) * 0.12, 0)), w = (j.d.size ?? 0.42) * 0.55;
        o.position.copy(c).add(V(0, -w * 0.55, 0));
        o.rotation.set(0, p.yaw, 0);
        o.updateMatrixWorld(true);
        p.reach = { L: c.clone().addScaledVector(l, w * 0.95).addScaledVector(f, -0.05).add(V(0, -w * 0.35, 0)), R: c.clone().addScaledVector(l, -w * 0.95).addScaledVector(f, -0.05).add(V(0, -w * 0.35, 0)) };
      }
      if (j.d.kind === 'serve') {
        const d = j.d;
        for (const o of [...j.orders]) if ((o.t -= dt) <= 0) { j.orders.splice(j.orders.indexOf(o), 1); const g = d.seats[o.seat].who ? this.guard(d.seats[o.seat].who!) : undefined; if (g) m.aloud(g, GUESTS.late[0], true); j.next = Math.min(j.next, 1.5); }
        if ((j.next -= dt) <= 0 && j.orders.length < Math.min(3, d.n - j.n)) {
          // never the same table twice in a row, nor the same thing
          const free = d.seats.map((_, i) => i).filter((i) => i !== j.last[0] && !j.orders.some((o) => o.seat === i)), want = d.drinks.map((_, i) => i).filter((i) => i !== j.last[1]);
          if (free.length) { j.last = [free[Math.floor(Math.random() * free.length)], want[Math.floor(Math.random() * want.length)]]; j.orders.push({ seat: j.last[0], want: j.last[1], t: d.wait ?? 45 }); s.snd.bell(); }
          j.next = 6 + Math.random() * 5;
        }
      }
    }
    // ---- what has been done, and what comes next
    if (!this.began || (this.slow -= dt) > 0 || !this.acts.length) return;
    this.slow = 0.25;
    const a = this.chapter, open = a.tasks.filter((t) => this.mine(t)), done = (t: Task) => t.done(m);
    let fresh = false;
    for (const t of open) if (!this.ticked.has(t.id) && done(t)) { this.ticked.set(t.id, m.time); fresh = true; m.later(9, () => m.goals()); }
    if (fresh) { s.snd.pencil(); this.stuck = this.hint = 0; m.goals(true); if (m.hot <= 0) s.keep(this.keep()); }
    // ---- as soon as there is a second way to go about it, somebody has to make up his mind
    if (a.plans && !this.plan && this.ways.length > this.asked && this.ways.length >= Math.min(2, a.plans.list.length) && !this.now && !s.riddle.open && m.hot <= 0 && !j) {
      if (this.ripe < 0) this.ripe = 2.2; else if ((this.ripe -= 0.25) <= 0 && !s.hud.heard) { this.ripe = -1; this.choose(); return; }
    }
    const must = open.filter((t) => !t.extra);
    if (!this.last && (a.skip?.(m) || (a.any ? must.some(done) : must.every(done)) && !(a.plans?.must && !this.plan)) && !this.now && !s.riddle.open && m.hot <= 0) { this.act++; this.chapter.set?.(m, false); this.people(); this.open(false); return; }
    // ---- a word from Controlo for whoever gets nowhere
    const t = must.find((q) => !done(q));
    if (!t) return;
    if (this.aim !== t.id) { this.aim = t.id; this.hint = 0; this.stuck = 0; }
    if (m.hot > 0 || this.now || j || s.riddle.open) return;
    this.stuck += 0.25;
    const every = m.level.hint;
    if (every > 0 && t.hints && this.hint < t.hints.length && this.stuck > every * (1 + this.hint * 0.6) && !s.hud.speaking) this.tip();
  }
  /** The next hint for the task at hand; false when there is none left. */
  tip() {
    const a = this.chapter, t = a?.tasks.find((q) => !q.extra && this.mine(q) && !q.done(this.m));
    if (!t?.hints?.length) return false;
    const h = t.hints[Math.min(this.hint, t.hints.length - 1)];
    this.hint++;
    this.stuck = 0;
    this.m.tellMe({ who: 'Controlo', text: h }, true);
    return true;
  }

  goals(): Goal[] {
    const a = this.chapter, out: Goal[] = [], j = this.job;
    if (!a) return out;
    if (j) out.push({ text: j.d.kind === 'serve' ? `Serve as mesas: ${j.n} de ${j.d.n}` : j.d.kind === 'haul' ? `Leva ${j.d.what}: ${j.n} de ${j.d.n}` : `Procura ${j.d.what}: ${j.n} de ${j.d.n}`, done: false });
    if (this.torn) { const more = a.plans!.list.length - this.ways.length; out.push({ text: `Escolhe o teu plano (tecla O)${more ? `. ${more > 1 ? `Há mais ${more} maneiras` : 'Há mais uma maneira'} por descobrir` : ''}`, done: false }); }
    // what is done stays on the list for a moment, and then makes room
    for (const t of a.tasks) if (this.mine(t)) { const done = t.done(this.m); if (done && this.m.time - (this.ticked.get(t.id) ?? -99) > 8) continue; out.push({ text: a.any && !t.extra ? `Ou: ${t.text}` : t.text, done, extra: t.extra }); }
    if (a.any && out.length) { const i = out.findIndex((g) => g.text.startsWith('Ou: ')); if (i >= 0) out[i].text = out[i].text.slice(4); }
    return out;
  }
  /** What is marked for the tasks at hand. */
  marks(): Mark[] {
    const { m, s } = this, out: Mark[] = [], j = this.job, y = (q: [number, number]) => s.level.ground(...q), at = (q: [number, number], h = 1.3) => V(q[0], y(q) + h, q[1]);
    if (j) {
      if (j.d.kind === 'haul') out.push(j.hand ? { p: at(j.d.to), text: 'Pousar aqui', kind: 'task' } : { p: this.fallen ? this.fallen.clone().setY(this.fallen.y + 0.8) : at(j.d.from), text: j.d.what, kind: 'task' });
      else if (j.d.kind === 'serve') {
        for (const o of j.orders) out.push({ p: at(j.d.seats[o.seat].at, 1.75), text: `${j.d.drinks[o.want].name} · ${Math.ceil(o.t)} s`, kind: 'task' });
        if (!j.hand) for (const q of j.d.drinks) out.push({ p: V(q.at[0], (q.y ?? y(q.at) + 1.1) + 0.25, q.at[1]), text: q.name, kind: 'thing' });
      } else for (const [i, q] of j.d.spots.entries()) if (j.objs[i].visible && flat({ x: q[0], z: q[1] }, s.player.pos) < 16) out.push({ p: at(q, 0.5), text: j.d.what, kind: 'task' });
      return out;
    }
    for (const t of this.chapter?.tasks ?? []) if (t.at && this.mine(t) && !t.done(m)) { const q = this.where(t.at); if (q) out.push({ p: q.p, text: q.text || t.text, kind: 'task' }); }
    return out;
  }
  private where(at: string | [number, number]): { p: THREE.Vector3; text: string } | null {
    const l = this.s.level;
    if (typeof at !== 'string') return { p: V(at[0], l.ground(...at) + 1.3, at[1]), text: '' };
    const g = this.guard(at);
    if (g) return { p: g.pos.clone().setY(g.pos.y + 1.95), text: this.m.called(g) };
    const place = this.m.def.places?.find((q) => q.name === at);
    if (place) return { p: V(place.at[0], l.ground(...place.at) + 1.6, place.at[1]), text: place.name };
    return this.m.spot(at);
  }
}
