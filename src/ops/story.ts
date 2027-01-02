import type { Need } from './aims';
import { DEAL, haggle, open } from './hero';
import * as THREE from 'three';
import type { Goal, Mark } from './hud';
import type { Action, Mission, Stage } from './mission';
import type { Line } from './missions';
import { Porter, type Haul } from './porter';
import { LATE, list, many, Service, type Serve } from './service';

/** Something the player can answer. */
export interface Reply {
  text: string;
  /** Kwanzas that change hands. Without them the answer cannot be given. */
  pay?: number;
  /** Nothing to bargain about. */
  fixed?: boolean;
  /** Where the talk goes on; it ends when left out. */
  go?: string | ((m: Mission) => string);
  when?: (m: Mission) => boolean;
  /** Not offered a second time. */
  once?: boolean;
  run?: (m: Mission) => void;
}
/** One thing somebody says. With several versions, the lot of the round decides which. */
/** An answer as it is offered: maybe for less, maybe an attempt to pay less. */
interface Asked extends Reply { of?: Reply; deal?: { id: string; full: number; mid: number; yes: string; nay: string; no: boolean } }
export interface Say { /** Places and people it speaks of: from then on they are marked, until he has been there. */ shows?: string[]; text: string | string[]; /** Heading in the notebook, if it is worth writing down. */ clue?: string; run?: (m: Mission) => void; ask?: Reply[] }
/** Everything one person has to say. */
export interface Talk { who: string; /** Calls out to the player when he walks by, in the words with which the talk begins. */ calls?: boolean; label?: string; reach?: number; when?: (m: Mission) => boolean; start: string | ((m: Mission) => string); nodes: Record<string, Say> }

export type Spot = string | string[] | [number, number] | [number, number, number];
/** Something to be done before the story goes on. */
export interface Task {
  id: string;
  text: string;
  /** What is marked for it: a person, a use, a lock, a thing, a job, a place on the plan, or a point. With several, each until he has been there. Where it depends on what has happened, it is worked out. */
  at?: Spot | ((m: Mission) => Spot | undefined);
  /** Its text as things stand, where that changes on the way. */
  say?: (m: Mission) => string;
  /** How it reads from then on, once this has happened: the work is done, and what was promised for it is still to be had. */
  then?: [string, string];
  done: (m: Mission) => boolean;
  when?: (m: Mission) => boolean;
  /** Said by Imbondeiro when the player gets nowhere, one after the other. */
  hints?: string[];
  /** Not needed, but he said he would do it: marked before everything else until it is done. */
  first?: boolean;
  /** Written beside the mark, instead of the name of the person or place. */
  mark?: string;
  /** Worth doing, not needed. */
  extra?: boolean;
  /** Only for whoever has settled on one of these plans, separated by spaces. */
  plan?: string;
  /** A lock that wants thinking: its open questions stand below the task. */
  lock?: string;
}
/**
 * One way to go about a part of the story. Clues make it known; the player picks one and lives with it: what comes next, what it
 * costs and what can go wrong depend on it. He may think better of it later.
 */
export interface Plan { id: string; name: string; /** What speaks for it and against it. */ about: string; /** Money or time, in two or three words. */ cost: string; known: (m: Mission) => boolean; run?: (m: Mission) => void; /** Which of the ways to the target it is. */ way?: number }
/** Something that is left to the player, and has nothing to do with how he goes about the rest. He may put it off, and until `over` he may think better of it. */
export interface Choice { id: string; title: string; about: string; when: (m: Mission) => boolean; over: (m: Mission) => boolean; list: { id: string; name: string; about: string; cost: string; run?: (m: Mission) => void }[] }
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
  /** A matter of conscience: asked once, and with O whenever he likes. */
  choice?: Choice;
  /** What comes next is a flight: it does not wait until the alarm is over. */
  rush?: boolean;
  /** He has got past all this without asking anybody. */
  skip?: (m: Mission) => boolean;
  /** Looked at four times a second while this part lasts. */
  tick?: (m: Mission) => void;
  /** What can be done with the hands in this part besides the usual, wherever people happen to be. */
  hands?: (m: Mission) => (Action | null)[];
  /** Puts the world as this part of the story needs it; `again` when it is taken up from here. */
  set?: (m: Mission, again: boolean) => void;
}

/** Things that lie about and are wanted. */
export interface Gather { id: string; kind: 'gather'; spots: [number, number][]; n: number; what: string; model: string; size?: number; pay?: number; done?: (m: Mission) => void }
export type Job = Haul | Serve | Gather;

/** Somewhere worth knowing on the plan. */
export interface Place { name: string; at: [number, number]; /** Height of its floor. */ y?: number; icon: 'camiao' | 'bar' | 'loja' | 'oficina' | 'casa' | 'porta' | 'cofre' | 'luz' | 'barco' | 'pessoa' | 'trabalho' | 'escada' | 'roupa'; /** Only once this has been found out. */ after?: string }

/** What is kept at the beginning of each act, so that nobody has to go back further than that. */
export interface Keep { /** Played at night. */ night?: boolean; /** Darts in the gun and beside it, and bombs that are left; and which kit it was. */ kit?: [number, number, number, 2]; /** What is left in the other pistols, and beside them. */ guns?: Record<string, [number, number]>; hung?: [string, number][]; id: string; level: string; act: number; money: number; has: string[]; done: string[]; free: string[]; notes: { title: string; text: string }[]; secret: Record<string, string>; suit: string; worn: string[]; bare: boolean; /** Where, which way he looks, and on what height where floors lie one above the other. */ at: [number, number, number, number?]; time: number; stats: Record<string, number>; said: string[]; /** The plan of each part. */ plans?: Record<string, string>; /** Who will not get up again. */ down?: string[]; /** What only this place has to remember. */ local?: Record<string, number>; /** The run in the ranking, the thread that all saves of one game hang on, how far along it this one is, and how often he has gone back. */ run?: string; trail?: string; steps?: number; rewinds?: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const several = (at: Spot | undefined): at is string[] => Array.isArray(at) && typeof at[0] === 'string';
export const kz = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ')} Kz`;
/** Guests whose drink is wrong, or late. */
/** Said by whoever is asked for one thing more. */
export const MORE = 'Diz lá.';
export const GUESTS = { wrong: ['Xé, não foi isto que eu pedi.'], late: [LATE] };

/** What Imbondeiro says when a part is done, one after the other. */
const PRAISE = ['Boa, Palanca! A primeira parte está feita. Agora foca-te na próxima etapa.', 'Muito bem. Mais uma etapa concluída. Vamos à próxima, com calma.', 'É assim mesmo! Mais uma já está. Continua, que estamos a fechar isto.', 'Bom trabalho. Essa etapa ficou para trás. Olhos na próxima.', 'Boa! Está a correr bem. Não percas o foco, e segue para a próxima.'];
const LAST_PART = 'Boa, Palanca! Falta só a última etapa. Concentra-te, e acabamos esta missão.';
/** Leads through the acts of a mission: talks, jobs, money, what is to be done next and help for whoever is stuck. */
export class Story {
  act = 0;
  money: number;
  /** The job at hand. */
  job: { d: Job; n: number; objs: THREE.Object3D[]; porter?: Porter; service?: Service } | null = null;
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
  /** Who is being talked to, by name. */
  get whom(): string | null { const g = this.now && this.guard(this.now.t.who); return g ? this.m.called(g) : null; }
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
  /** When he is asked again, after having put it off. */
  private again = 0;
  private putoff = 0;
  /** What there is to say about this part once he has answered: first the question, then the rest. */
  private brief: Line[] = [];
  private answered() { this.m.hang(); const l = this.brief; this.brief = []; for (const q of l) this.m.tellMe(q); }
  /** Until when a call about it is under way. */
  private calling = 0;
  /** The plan the player follows in this part. */
  get plan() { return this.picked.get(String(this.act)) ?? ''; }
  /** What he could settle on by now. */
  private get ways() { return (this.chapter?.plans?.list ?? []).filter((p) => p.known(this.m)); }
  /** Is there something to choose, and has he not chosen yet? */
  get torn() { return !this.plan && this.ways.length > 0 && !this.moot && !(this.last && !this.m.target.alive); }
  /** Has he done without a plan what the plans are for? Then there is nothing left to ask, and nothing waits for the answer. */
  private get moot() { const a = this.chapter; return !!a?.plans && !this.plan && a.plans.list.some((w) => { const l = a.tasks.filter((t) => !t.extra && !!t.plan?.split(' ').includes(w.id)); return l.length > 0 && l.every((t) => t.done(this.m)); }); }
  /** The matter that is still open here, if there is one. */
  get open_choice() { const c = this.chapter?.choice; return c && c.when(this.m) && !c.over(this.m) ? c : null; }
  chosen(c: Choice) { return c.list.find((q) => this.m.done.has(`escolha:${c.id}:${q.id}`)) ?? null; }
  /** Knows he enough to be asked? Later on one way will do; at the very beginning there have to be two. */
  private get asks() { const p = this.chapter?.plans, n = this.ways.length; return !!p && !this.plan && !this.moot && n > 0 && (this.act > 0 || n >= Math.min(2, p.list.length)); }
  /** What Imbondeiro says before the question comes up: how many ways there are, and which. */
  private offer(): string {
    const l = this.ways.map((w) => w.name[0].toLowerCase() + w.name.slice(1)), more = this.chapter!.plans!.list.length - l.length;
    if (l.length === 1) return `Para já só tens um caminho: ${l[0]}.${more ? ' Há mais por descobrir.' : ''} Ficas com este?`;
    return `Agora tens ${['duas', 'três', 'quatro', 'cinco'][l.length - 2] ?? l.length} opções: ${l.slice(0, -1).join('; ')}; ou ${l[l.length - 1]}. Qual é que preferes?`;
  }
  /** He rings, says what has to be said, and with his last words the ways to choose from lie before the player. No key has to be known for it. */
  consult(before: string[] = []) {
    const { m } = this, c = this.open_choice, due = c && !this.chosen(c);
    if (!due && !this.torn) return false;
    // not while something carries him: he has his hands full, and would sit there unable to act
    if (m.local?.moving) return false;
    this.calling = m.time + 45;
    const act = this.act;
    m.phone([...before, due ? 'Palanca, há aqui uma coisa que só tu podes decidir.' : this.offer()], undefined, () => { if (act === this.act && !m.over && !(due ? this.decide() : this.choose(true))) this.calling = m.time + 3; });
    return true;
  }
  /** Asks it. Whoever puts it off is taken to his plans, when `on`. */
  decide(on = false) {
    const c = this.open_choice, { m, s } = this;
    if (!c || this.now || s.riddle.open || m.hot > 0 || this.laden || m.local?.moving) return false;
    const was = this.chosen(c);
    m.done.add('perguntou:' + c.id);
    s.riddle.show({ kind: 'talk', plan: true, title: c.title, about: c.about, purse: this.money ? kz(this.money) : '', replies: [...c.list.map((q) => ({ text: `${q === was ? '✓ ' : ''}${q.name}`, note: q.about, tag: q.cost, off: false })), { text: was ? 'Fica como está.' : 'Decido depois.', note: '', tag: '', off: false }] }, [], (ok, i) => {
      const q = ok ? c.list[i] : undefined;
      if (!q || q === was) { if (ok && on) m.later(0.3, () => this.choose(true)); return; }
      if (was) m.done.delete(`escolha:${c.id}:${was.id}`);
      m.flag(`escolha:${c.id}:${q.id}`);
      q.run?.(m);
      s.snd.pencil();
      m.jot({ title: c.title, text: `${q.name}. ${q.about}` }, true);
      s.hud.stamp(q.name);
      m.goals(true);
    });
    return true;
  }
  /** The question of how to go on. What he does not know about he is not told, only that there is more. */
  choose(plans = false) {
    if (!plans && this.open_choice) return this.decide(true);
    const a = this.chapter, { m, s } = this;
    if (m.local?.moving) return false;
    if (!a?.plans || this.now || s.riddle.open || m.hot > 0 || this.laden) return false;
    const list = this.ways, more = a.plans.list.length - list.length;
    if (!list.length) { m.note('Ainda não sabes de caminho nenhum. Puxa conversa com o pessoal e abre bem os olhos.', 5); return false; }
    this.asked = list.length; this.calling = 0; this.again = 1e9;
    s.riddle.show({ kind: 'talk', plan: true, title: this.plan ? 'Mudar de plano?' : 'Qual é o teu plano?', about: a.plans.ask + (more ? ` Há ${more > 1 ? `mais ${more} maneiras` : 'mais uma maneira'} que ainda não descobriste.` : ''), purse: this.money ? kz(this.money) : '', replies: [...list.map((p) => ({ text: `${p.id === this.plan ? '✓ ' : ''}${p.name}`, note: p.about, tag: p.cost, off: false })), { text: this.plan ? 'Fico com o plano que tenho.' : 'Ainda não. Quero saber mais.', note: '', tag: '', off: false }] }, [], (ok, i) => {
      const p = ok ? list[i] : undefined;
      if (!p) { if (!this.plan) { this.again = m.time + (this.chapter.tasks.some((t) => !t.extra && !!t.at && this.mine(t) && !t.done(m)) ? Math.min(300, 75 * 2 ** this.putoff++) : 45); this.answered(); m.note('Está bem. Quando souberes mais, o Imbondeiro volta a ligar. Se já te decidiste, liga-lhe tu (L).', 6); } return; }
      if (p.id === this.plan) return;
      const first = !this.plan;
      this.answered();
      if (!first) m.done.delete('plano:' + this.plan);
      this.picked.set(String(this.act), p.id);
      if (p.way !== undefined) m.follow(p.way);
      m.done.add('plano:' + p.id);
      p.run?.(m);
      s.snd.pencil();
      m.jot({ title: first ? 'O meu plano' : 'Mudei de plano', text: `${p.name}. ${p.about}` }, true);
      m.goals(true);
      { const n = this.next.text; s.hud.feat('Plano escolhido', p.name, n ? `A seguir: ${n}` : '', 0); }
    });
    return true;
  }
  /** What is marked for a task, as things stand. */
  private to(t: Task) { return typeof t.at === 'function' ? t.at(this.m) : t.at; }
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
      const here = this.act >= (p.from ?? 0) && this.act <= (p.until ?? 99) && (p.chosen?.(this.m) ?? true);
      // somebody who is on his way comes in his own time
      if (this.m.coming.has(p.id)) continue;
      if (here === g.away) g.enter(here, this.s.level);
    }
  }
  /** For how long the way has been shown in this part: at the very beginning until he has met somebody, later only for a moment. */
  led = 0;
  private open(again: boolean) {
    const a = this.chapter;
    if (!a) return;
    this.stuck = this.hint = this.asked = this.led = this.calling = this.putoff = 0;
    this.brief = [];
    this.again = 1e9;
    this.ripe = -1;
    this.ticked.clear();
    if (!again && this.act > 0) this.praise();
    else if (this.acts.length > 1) this.s.hud.stamp(`${this.act + 1}. ${a.title}`);
    const call = !again && this.act > 0 && this.asks, own = (l: Line) => call && l.who === 'Imbondeiro';
    if (again) this.m.note(a.about, 7); else for (const l of a.open ?? []) if (!own(l)) this.m.tellMe(l);
    if (call) { this.brief = (a.open ?? []).filter(own); this.consult([PRAISE[(this.act - 1) % PRAISE.length]]); }
    this.s.keep(this.keep());
    this.m.goals(true);
  }
  /** A part is behind him: it is heard, it stands on the screen, and Imbondeiro says what comes now. */
  private praise() {
    const was = this.acts[this.act - 1], a = this.chapter, { hud, snd } = this.s, n = this.act, t = a.tasks.find((q) => !q.extra && this.mine(q) && !q.done(this.m)), left = this.acts.length - n;
    this.cheer = null;
    snd.feat(1);
    hud.feat(`Etapa ${n} de ${this.acts.length} concluída`, was.title, this.asks ? 'A seguir: escolhe como queres avançar. O Imbondeiro está a ligar-te' : t ? `A seguir: ${this.next.text || this.word(t)}` : `A seguir: ${a.title}`, 1);
    if (!this.asks) this.m.tellMe({ who: 'Imbondeiro', text: left === 1 ? LAST_PART : PRAISE[(n - 1) % PRAISE.length] }, false, 2);
  }
  /** A task that was finished in the middle of a conversation is praised when it is over. */
  private cheer: string | null = null;
  keep(): Keep {
    const { m, s } = this, p = s.player;
    return { night: !!s.night, id: m.def.id, level: m.level.id, act: this.act, money: this.money, has: [...m.has], done: [...m.done], free: [...m.free], notes: m.notes.map((n) => ({ ...n })), hung: m.hung.map((q): [string, number] => [q[0], q[1]]), secret: { ...s.secret }, suit: m.suit, worn: [...m.worn], bare: p.bare, kit: [p.stock.pistol.ammo, p.stock.pistol.reserve, m.bombs + m.charges.length, 2], guns: Object.fromEntries((['classica', 'revolver'] as const).map((k) => [k, [p.stock[k].ammo, p.stock[k].reserve]])), at: s.level.storey ? [p.pos.x, p.pos.z, p.yaw, p.pos.y] : [p.pos.x, p.pos.z, p.yaw], time: m.time, stats: { ...m.stats }, run: m.run, trail: m.trail, steps: ++m.steps, rewinds: m.rewinds, said: [...this.once, ...this.met], plans: Object.fromEntries(this.picked), down: s.guards.filter((g) => !g.alive).map((g) => g.id), local: m.local?.save?.() };
  }
  /** What had been said and asked before is not new any more. */
  recall(k: Keep) { for (const x of k.done) if (x.startsWith('sitio:') && !k.done.includes('visto:' + x.slice(6)) && !k.done.includes('foi:' + x.slice(6))) this.pins.set(x.slice(6), -99); for (const x of k.said) { this.once.add(x); this.met.add(x); } for (const a in k.plans ?? {}) this.picked.set(a, k.plans![a]); }

  // ---- money
  pay(n: number) { if (this.money < n) return false; this.money -= n; this.s.snd.coins(false); this.s.hud.purse(kz(this.money), -n); return true; }
  earn(n: number) { this.money += n; this.s.snd.coins(true); this.s.hud.purse(kz(this.money), n); }

  // ---- talks
  /** The same, wherever in a house of many floors he is. */
  private person(id: string) { return this.s.guards.find((g) => g.id === id && g.alive && !g.away && (!g.hidden || g.apart)); }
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
  /** What the other one says next, and in how many seconds. */
  private answer: { t: number; run: () => void } | null = null;
  /** Prices that have been talked about, and where they stand now. */
  private bargain = new Map<string, number>();
  /** With every price comes the chance to talk it down, once. */
  private haggles(list: Asked[], who: string, name: string): Asked[] {
    return list.flatMap((r) => {
      if (r.fixed || !open(r.pay, r.text)) return [r];
      const key = `${who}/${r.text}`, now = this.bargain.get(key);
      if (now !== undefined) return [now < r.pay! ? { ...r, of: r, pay: now, text: DEAL[0] } : r];
      const h = haggle(name, r.pay!), luck = [...`${key}${this.s.secret.vez ?? ''}${this.m.trail}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 4;
      return [r, { text: h.ask[0], deal: { id: key, full: r.pay!, mid: h.mid, yes: h.yes[0], nay: h.no[0], no: luck === 0 } }];
    });
  }
  private say(t: Talk, key: string, aloud: boolean, more = false, instead = '') {
    const n = t.nodes[key], g = this.guard(t.who), { m, s } = this;
    if (!n || !g) return this.hush();
    const text = instead || (more ? MORE : typeof n.text === 'string' ? n.text : n.text[Number(s.secret.vez ?? 0) % n.text.length]);
    if (instead) more = true;
    const heard = s.snd.said([g.name, g.voice], text);
    if (g.chat === null || aloud) g.chat = Math.atan2(s.player.pos.x - g.pos.x, s.player.pos.z - g.pos.z);
    this.now = { t, key };
    if (aloud) { g.saying = 0.8 + text.length * 0.06; m.aloud(g, text, true, true); if (!more) { n.run?.(m); this.point(n.shows ?? []); } if (n.clue && !more) m.jot({ title: n.clue, text: `«${heard}»` }, true); }
    const id = (r: Reply) => `${t.who}/${key}/${r.text}`;
    const open_ = (q: Say, k: string) => (q.ask ?? []).filter((r) => !(r.once && this.once.has(`${t.who}/${k}/${r.text}`)) && !(r.when && !r.when(m)));
    const list: Asked[] = this.haggles(open_(n, key), t.who, g.name);
    // one can always come back to what one wanted to ask in the first place
    const top = typeof t.start === 'string' ? t.start : t.start(m), back: Reply | null = key !== top && t.nodes[top] && open_(t.nodes[top], top).some((r) => r.go && r.go !== key && !list.some((q) => q.go === r.go)) ? { text: 'Já agora, outro mambo.' } : null;
    if (back) list.splice(list.length && !list.at(-1)!.go && !list.at(-1)!.run ? list.length - 1 : list.length, 0, back);
    if (!list.some((r) => r !== back)) list.push({ text: 'Tá bem. Valeu.' });
    s.riddle.show({ kind: 'talk', title: m.called(g), about: heard, purse: this.money ? kz(this.money) : '', replies: list.map((r) => ({ text: s.snd.said(['palanca'], r.text), tag: r.pay ? kz(r.pay) : '', off: !!r.pay && r.pay > this.money })) }, [], (ok, i) => {
      if (!ok) return this.hush();
      const r = list[i];
      // he says it, and the other one waits for the end of it
      const wait = m.speak(r.text), then = (run: () => void) => { if (wait > 0) this.answer = { t: wait, run }; else run(); };
      if (r === back) return then(() => this.say(t, top, true, true));
      if (r.deal) return then(() => { const d = r.deal!; this.bargain.set(d.id, d.no ? d.full : d.mid); this.say(t, key, true, false, d.no ? d.nay : d.yes); });
      if (r.pay && !this.pay(r.pay)) return this.say(t, key, false);
      this.once.add(id(r.of ?? r));
      r.run?.(m);
      const next = typeof r.go === 'function' ? r.go(m) : r.go;
      m.goals();
      if (next) then(() => this.say(t, next, true)); else this.hush();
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
  private hush() {
    const g = this.now && this.guard(this.now.t.who);
    if (g) g.chat = null;
    this.now = this.answer = null;
    this.tellNews();
  }

  // ---- places and people others speak of
  /** Those that are marked, and since when. */
  private pins = new Map<string, number>();
  /** How close he has been to each: once he is well away from there, it is behind him. */
  private close = new Map<string, number>();
  /** Takes away the marks of what is over: places he has left, and, with `all`, everything the last part of the story was about. */
  private behind(all = false) {
    const { m } = this, me = this.s.player.pos;
    for (const [id, since] of this.pins) {
      const q = this.where(id), d = q ? flat(q.p, me) : Infinity;
      const min = Math.min(this.close.get(id) ?? Infinity, d);
      this.close.set(id, min);
      // what he was told a moment ago is about what comes now
      if (!(all ? m.time - since > 40 : !q || (min < 28 && d > 65) || d > min + 90 || (since < 0 && d > 150))) continue;
      this.pins.delete(id);
      this.close.delete(id);
      m.done.add('foi:' + id);
    }
  }
  private news: string[] = [];
  /** Somebody spoke of these: they are marked until he has been there. */
  point(ids: string[]) {
    const { m } = this;
    for (const id of ids) {
      m.done.add('sitio:' + id);
      const w = this.where(id);
      if (!w || flat(w.p, this.s.player.pos) < 6 || (this.pins.has(id) && !this.news.includes(id))) continue;
      m.done.delete('visto:' + id);
      m.done.delete('foi:' + id);
      if (!this.news.includes(id)) this.news.push(id);
    }
  }
  /** Once the talk is over, what has been learnt shows on the screen or, for the hardened, on the map alone. */
  private tellNews() {
    if (!this.news.length) return;
    const { m, s } = this, ids = this.news.splice(0), names = ids.map((id) => this.where(id)?.text).filter(Boolean);
    for (const id of ids) this.pins.set(id, m.time);
    m.later(0.5, () => { s.snd.pencil(); m.note(`Marcado no ${m.level.scan ? 'ecrã e no ' : ''}mapa: ${list(names as string[])}.`, 5); });
  }
  /** He has seen for himself what is there. */
  private arrive() {
    const { m, s } = this, p = s.player, here = (id: string) => { const w = this.where(id); return !w || flat(w.p, p.pos) < (p.seat ? 9 : 4.2); };
    for (const t of this.chapter?.tasks ?? []) { const to = this.to(t); if (several(to) && this.mine(t) && !t.done(m)) for (const id of to) if (!m.done.has('visto:' + id) && here(id)) m.done.add('visto:' + id); }
    this.behind();
    for (const id of this.pins.keys()) if (here(id)) { this.pins.delete(id); m.done.add('visto:' + id); }
  }

  // ---- jobs
  /** The bars on wheels, which stay where they were left. */
  private carts = new Map<string, THREE.Object3D>();
  hire(id: string) {
    const d = this.m.def.jobs?.find((j) => j.id === id);
    if (!d) return;
    if (this.job) { this.m.note('Acaba primeiro o trabalho que tens a meio.', 4); return; }
    const j = (this.job = { d, n: 0, objs: [] } as NonNullable<Story['job']>), y = (p: [number, number]) => this.s.level.ground(...p);
    if (d.kind === 'haul') j.porter = new Porter(this.m, this.s, d);
    if (d.kind === 'serve') { if (d.cart && !this.carts.has(d.id)) this.carts.set(d.id, this.s.thing('carrinho_bar')); j.service = new Service(this.m, this.s, d, this.s.ware, this.carts.get(d.id)); }
    if (d.kind === 'gather') for (const p of d.spots) { const o = this.s.thing(d.model); o.position.set(p[0], y(p), p[1]); o.scale.setScalar(d.size ?? 1); j.objs.push(o); }
    this.m.note(d.kind === 'haul' ? `Leva ${d.n} ${d.what} até ao sítio marcado. ${d.cart ? 'Há ali um carrinho, que leva seis de uma vez.' : (d.arms ?? 2) > 1 ? `Podes levar ${d.arms ?? 2} de cada vez.` : 'Uma de cada vez, com cuidado.'} Com Shift vais mais depressa.` : d.kind === 'serve' ? (d.cart ? `Cada mesa diz o que quer. Enche a bandeja ao balcão, ou leva o carrinho: tem ${list(d.cart.has.map(([n, k]) => `${k} ${many(n)}`))}, e chega para a noite toda.` : 'Cada mesa diz o que quer. Enche a bandeja de uma vez ao balcão, e dá a volta às mesas.') : `Procura: ${d.what}. Precisas de ${d.n}.`, 7);
    this.m.goals(true);
  }
  /** Leaves a job before it is done, and takes what it has been worth so far. */
  quit() {
    const j = this.job;
    if (!j) return;
    const pay = j.service ? j.service.wages(j.d.pay ?? 0) : j.porter ? Math.round(((j.d.pay ?? 0) * j.porter.n) / (j.d as Haul).n / 100) * 100 : 0;
    j.service?.close(); j.porter?.close();
    for (const o of j.objs) o.removeFromParent();
    this.job = null;
    if (pay) this.earn(pay);
    this.m.note(pay ? `Ficas por aqui. Levas ${kz(pay)} pelo que já fizeste.` : 'Ficas por aqui.', 4);
    this.m.goals(true);
  }
  private finish() {
    const j = this.job!, { m } = this;
    this.job = null;
    m.stats.jobs++;
    j.service?.close(); j.porter?.close();
    m.done.add('trabalho:' + j.d.id);
    // the first round is worth the most: after that there is less to do, and everybody has seen the new face
    const part = [1, 0.6, 0.35, 0.2][Math.min(3, m.slip('trabalho:' + j.d.id) - 1)], pay = j.service ? j.service.wages((j.d.pay ?? 0) * part) : Math.round(((j.d.pay ?? 0) * part) / 100) * 100;
    const more = j.porter?.bonus ?? 0, less = Math.min(pay, j.porter?.fine ?? 0), sum = pay + more - less;
    if (sum) { this.earn(sum); m.note(`Salo feito. Ganhaste ${kz(sum)}${more ? `, com ${kz(more)} por seres rápido` : ''}${less ? `. Descontaram ${kz(less)} pela correria` : ''}.`, 5); }
    for (const o of j.objs) o.removeFromParent();
    j.d.done?.(m);
    m.goals(true);
  }
  /** Lets go of what is in the hands. */
  drop() { this.job?.porter?.drop(); this.job?.service?.drop(); }
  /** Are his arms full, so that nothing else can be done? */
  get laden() { return !!this.job?.porter?.busy; }

  actions(): Action[] {
    const { m, s } = this, out: Action[] = [], p = s.player, j = this.job, y = (q: [number, number]) => s.level.ground(...q);
    if (m.hot <= 0) for (const t of m.def.talks ?? []) {
      const g = this.guard(t.who);
      if (!g || !g.calm || (t.when && !t.when(m)) || Math.abs(g.pos.y - p.pos.y) > 1.6 || this.laden) continue;
      const r = t.reach ?? 2.5;
      if (flat(g.pos, p.pos) < r) out.push({ key: 'V', label: t.label ?? `Falar com ${m.called(g)}`, at: g.pos, reach: r, plain: true, last: true, run: () => this.talk(t) });
    }
    if (!j) return out;
    if (j.porter) return [...out, ...j.porter.actions()];
    if (j.service) return [...out, ...j.service.actions()];
    if (j.d.kind === 'gather') for (const [i, q] of j.d.spots.entries()) if (j.objs[i].visible) out.push({ key: 'V', label: `Apanhar: ${j.d.what}`, at: V(q[0], y(q), q[1]), reach: 1.7, hold: 0.2, plain: true, run: () => { j.objs[i].visible = false; j.n++; s.snd.rustle(); m.goals(); if (j.n >= j.d.n) this.finish(); } });
    return out;
  }

  update(dt: number) {
    const { m, s } = this, p = s.player, j = this.job;
    p.talks = !!this.now && !p.seat;
    if (!this.lead) this.led += dt;
    this.hail(dt);
    if (this.answer) {
      const g = this.now && this.guard(this.now.t.who);
      if (!g || !g.calm || m.hot > 0) { this.answer = null; this.hush(); }
      else if ((this.answer.t -= dt) <= 0) { const { run } = this.answer; this.answer = null; run(); }
      return;
    }
    if (this.now) { const g = this.guard(this.now.t.who); if (g && this.turning > 0) { this.turning -= dt; const h = g.head; p.regard(h.setY(h.y - 0.13), dt); } if (!s.riddle.open || !g || !g.calm || m.hot > 0) { if (s.riddle.open) s.riddle.close(); this.hush(); } }
    // ---- whoever has something to say stops when the player walks up
    else if (m.hot <= 0 && !p.seat && !this.laden) for (const t of m.def.talks ?? []) {
      const g = this.guard(t.who);
      if (!g || !g.calm || m.done.has('anda:' + t.who)) continue; // whoever has to be off does not stop for a look
      const x = g.pos.x - p.pos.x, z = g.pos.z - p.pos.z, l = Math.hypot(x, z);
      if (l < 3.4 && Math.abs(g.pos.y - p.pos.y) < 1.6 && (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / (l || 1) > 0.8 && !(g.unaware && g.heed <= 0 && x * Math.sin(g.yaw) + z * Math.cos(g.yaw) > -0.15 * l)) g.heed = 0.5;
    }
    // ---- the job
    if (j) {
      const w = j.porter ?? j.service;
      if (w) { w.update(dt); j.n = j.porter ? j.porter.n : j.service!.served; if (w.over) this.finish(); }
    }
    // ---- what has been done, and what comes next
    if (!this.began || (this.slow -= dt) > 0 || !this.acts.length) return;
    this.slow = 0.25;
    this.arrive();
    this.chapter.tick?.(m);
    if (m.over) return;
    const a = this.chapter, open = a.tasks.filter((t) => this.mine(t)), done = (t: Task) => t.done(m);
    let fresh = false;
    for (const t of open) if (!this.ticked.has(t.id) && done(t)) { this.ticked.set(t.id, m.time); fresh = true; this.cheer = this.word(t); m.later(9, () => m.goals()); }
    if (fresh) { s.snd.pencil(); this.stuck = this.hint = 0; m.goals(true); if (m.hot <= 0) s.keep(this.keep()); }
    // ---- what is left to him, and how he goes on: Imbondeiro calls and asks, as soon as there is a quiet moment
    const quiet = !s.hud.wide && !this.now && !s.riddle.open && m.hot <= 0 && !j && m.time > this.calling;
    { const c = this.open_choice; if (c && !m.done.has('perguntou:' + c.id) && quiet && !s.hud.heard && this.consult()) return; }
    if (this.asks && quiet && (this.act > 0 || this.met.size > 0 || m.time > 150) && (this.ways.length > this.asked || m.time > this.again)) {
      if (this.ripe < 0) this.ripe = 1.2; else if ((this.ripe -= 0.25) <= 0 && !s.hud.heard) { this.ripe = -1; this.consult(); return; }
    }
    const must = open.filter((t) => !t.extra);
    if (!this.last && (a.skip?.(m) || (a.any ? must.some(done) : must.every(done)) && !(a.plans?.must && !this.plan && !this.moot)) && !this.now && !s.riddle.open && (m.hot <= 0 || a.rush)) { this.act++; this.behind(true); this.chapter.set?.(m, false); this.people(); this.open(false); return; }
    if (this.cheer && !this.now && !s.riddle.open && !s.hud.wide) { s.snd.feat(0); { const n = this.asks ? 'o Imbondeiro vai ligar-te para escolheres o caminho' : this.next.text; s.hud.feat('Feito', this.cheer, n && !must.every(done) ? `A seguir: ${n}` : '', 0); } this.cheer = null; }
    // ---- a word from Imbondeiro for whoever gets nowhere
    const t = must.find((q) => !done(q));
    if (!t) return;
    if (this.aim !== t.id) { this.aim = t.id; this.hint = 0; this.stuck = 0; }
    if (m.hot > 0 || this.now || j || s.riddle.open) return;
    this.stuck += 0.25;
    // he calls again when nothing has come of it for a long time, sooner when the player does not even move
    const every = m.level.hint || 210, still = flat(p.pos, this.was) < 3;
    if (!still) { this.was.copy(p.pos); this.idle = 0; } else if (!p.busy && !m.showing) this.idle += 0.25;
    if (this.calls && (this.stuck > every * (1.6 + this.hint * 0.8) || (this.idle > 50 && this.stuck > 40)) && !m.uneasy && !s.hud.speaking && this.calls(this.idle > 50 || !this.near ? 'parado' : 'perto')) { this.idle = 0; this.stuck = Math.min(this.stuck, every * (0.8 + this.hint * 0.8)); }
  }
  private idle = 0;
  private was = new THREE.Vector3(1e6, 0, 0);
  /** Rings the telephone in his pocket; false when that cannot be now. */
  calls: ((kind: 'parado' | 'perto') => boolean) | null = null;
  /** Is what he is looking for within a few steps of him? */
  get near() { const n = this.next.mark; return !!n && flat(n.p, this.s.player.pos) < 11; }
  /** Something came of it after all. */
  moved() { this.stuck = Math.max(0, this.stuck - 45); this.idle = 0; }
  /** What there is to say about the task at hand: where to go, or what to do there, said plainly. Empty when there is nothing left. */
  advice(): string[] {
    const { m } = this, a = this.chapter, l = a?.tasks.find((q) => q.lock && this.mine(q) && !q.done(m)), f = l && this.open_(l.lock!).find((q) => q.where && !m.done.has('ajuda:' + q.id)), t = a?.tasks.find((q) => !q.extra && this.mine(q) && !q.done(m));
    this.stuck = 0;
    // a lock gives way to thinking, but one may ask where to look for the next piece
    if (f && (t === l || !t?.hints?.length || this.hint > 0)) { m.done.add('ajuda:' + f.id); this.hint = 0; m.goals(); return [f.where!]; }
    if (!t?.hints?.length) return [];
    m.stats.hints++;
    return [t.hints[Math.min(this.hint++, t.hints.length - 1)]];
  }
  /** The next hint for the task at hand; false when there is none left. */
  tip() {
    const l = this.advice();
    for (const text of l) this.m.tellMe({ who: 'Imbondeiro', text }, true, 1);
    return l.length > 0;
  }

  /** The ways that are known, how many there are, and the one he has picked. */
  get options() { const p = this.chapter?.plans; return { known: this.ways.map((w) => w.name), all: p?.list.length ?? 0, now: p?.list.find((w) => w.id === this.plan)?.name ?? '' }; }
  /** What this part of the story takes: what, and not how. Only a plan he has picked himself is told step by step. */
  needs(list: Need[]): Goal[] {
    const a = this.chapter, { m } = this, out: Goal[] = [];
    if (!a) return out;
    for (const q of list) {
      const ids = q.by.split(' '), own = a.tasks.filter((t) => this.mine(t) && (ids.includes(t.id) || (ids.includes('*') && !!t.plan))), open = own.filter((t) => !t.done(m) && !t.extra), way = ids.includes('*') && !!a.plans, o = this.options;
      // some things only turn out to be needed later on
      const done = way && !this.plan ? this.moot : own.length > 0 && !open.length && !a.tasks.some((t) => ids.includes(t.id) && !t.done(m) && !own.includes(t) && !t.plan && !own.some((u) => u.done(m)));
      const more = way && !done ? (o.now ? `: ${o.now.toLowerCase()}` : o.known.length ? ` (conheces ${o.known.length} de ${o.all})` : '') : '';
      out.push({ text: q.text + more, done });
      if (way && o.now && !done) for (const t of open.filter((t) => t.plan || ids.includes(t.id)).slice(0, 2)) out.push({ text: this.word(t), done: false, sub: true });
    }
    return out;
  }
  goals(): Goal[] {
    const a = this.chapter, out: Goal[] = [], j = this.job;
    if (!a) return out;
    if (j) out.push(...(j.porter?.goals() ?? j.service?.goals() ?? [{ text: `Procura ${(j.d as Gather).what}: ${j.n} de ${j.d.n}`, done: false }]));
    if (this.torn && (this.act > 0 || this.met.size > 0)) { const more = a.plans!.list.length - this.ways.length; out.push({ text: `Escolhe como queres avançar: liga ao Imbondeiro (tecla L)${more ? `. ${more > 1 ? `Há mais ${more} maneiras` : 'Há mais uma maneira'} por descobrir` : ''}`, done: false }); }
    { const c = this.open_choice; if (c && !this.chosen(c)) out.push({ text: `${c.title}: liga ao Imbondeiro (tecla L)`, done: false, extra: true }); }
    // what is done stays on the list for a moment, and then makes room
    for (const t of a.tasks) if (this.mine(t)) { const done = t.done(this.m); if (done && this.m.time - (this.ticked.get(t.id) ?? -99) > 8) continue; out.push({ text: a.any && !t.extra ? `Ou: ${this.word(t)}` : this.word(t), done, extra: t.extra }); if (t.lock && !done) out.push(...this.open_(t.lock).slice(0, 3).map((f) => ({ text: f.ask, done: false, sub: true }))); }
    if (a.any && out.length) { const i = out.findIndex((g) => g.text.startsWith('Ou: ')); if (i >= 0) out[i].text = out[i].text.slice(4); }
    return out;
  }
  /** Is a lock being worked on in this part of the story? */
  about(lock: string) { return !!this.chapter?.tasks.some((t) => t.lock === lock && this.mine(t) && !t.done(this.m)); }
  /** What a task is called by now. */
  /** What to do, and with whom: nobody is sent to look for somebody he has not been told of. */
  private whole(t: Task, at: string | [number, number] | [number, number, number], text = this.word(t)) {
    if (typeof at !== 'string') return text;
    const g = this.person(at), name = g ? (g.role === 'civil' ? this.m.called(g) : '') : this.m.def.places?.find((p) => p.name === at)?.name ?? '';
    const bare = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), said = bare(text);
    if (!name || bare(name).split(/[^a-z0-9]+/).some((w) => w.length > 2 && !['dona', 'mestre', 'senhor', 'velho', 'casa', 'loja', 'kota', 'dos', 'das', 'bar', 'tia', 'tio', 'mae'].includes(w) && said.includes(w))) return text;
    return `${text}. ${g ? 'Vai ter com' : 'Vai a'}: ${name}`;
  }
  private word(t: Task) { const now = t.say?.(this.m); if (now) return now; return t.then && this.m.done.has(t.then[0]) ? t.then[1] : t.text; }
  /** What is still to be found out about a lock, one question after the other. */
  private open_(id: string) { const l = this.m.def.locks?.find((q) => q.id === id); return l?.case && (!l.case.when || l.case.when(this.m)) ? this.m.asked(l).filter((f) => !f.side && !this.m.knows(f)) : []; }
  /** What is marked for the tasks at hand, and what people have spoken of. With `known` only what he can know of: what he has been told, whom he has met, and what anybody can see from the street. */
  marks(known = false): Mark[] {
    const { m, s } = this, out: Mark[] = [], j = this.job, y = (q: [number, number]) => s.level.ground(...q), at = (q: [number, number], h = 1.3) => V(q[0], y(q) + h, q[1]);
    if (j) {
      if (j.porter) out.push(...j.porter.marks()); else if (j.service) out.push(...j.service.marks());
      else if (j.d.kind === 'gather') {
        // the nearest one is always marked, the others once he is close to them
        const { d } = j, far = (q: [number, number]) => flat({ x: q[0], z: q[1] }, s.player.pos);
        d.spots.filter((_, i) => j.objs[i].visible).sort((a, b) => far(a) - far(b)).forEach((q, i) => { if (!i || far(q) < 16) out.push({ p: at(q, 0.5), text: d.what[0].toUpperCase() + d.what.slice(1), kind: 'task' }); });
      }
      return out;
    }
    const free = (p: THREE.Vector3) => !out.some((q) => flat(q.p, p) < 4.5);
    for (const t of this.chapter?.tasks ?? []) if (t.at && this.mine(t) && !t.done(m)) {
      const to = this.to(t);
      if (to) for (const id of several(to) ? to.filter((q) => !m.done.has('visto:' + q)) : [to]) {
        const q = this.where(id);
        if (q && (!known || q.known) && (!several(to) || free(q.p))) out.push({ p: q.p, text: t.mark ?? (q.text || this.word(t)), kind: 'task', icon: q.icon });
      }
    }
    // whoever has asked for help sees where to look
    for (const t of this.chapter?.tasks ?? []) if (t.lock && this.mine(t) && !t.done(m)) for (const f of this.open_(t.lock)) if (f.at && m.done.has('ajuda:' + f.id)) { const q = this.where(f.at); if (q && free(q.p)) out.push({ p: q.p, text: q.text || f.ask, kind: 'task', icon: q.icon }); }
    // with people after him he has other things to look at
    if (m.hot <= 0) for (const [id, since] of this.pins) { const q = this.where(id); if (q && free(q.p)) out.push({ p: q.p, text: q.text, kind: 'told', icon: q.icon, fresh: m.time - since < 7 }); }
    return out;
  }
  /** The one place or person he has to go to now, and why. Never more than one. */
  get next(): { mark: Mark | null; text: string } {
    const { m } = this, wait = this.torn || (!!this.chapter?.plans?.must && !this.plan && !this.moot) ? 'Escolhe como queres avançar: liga ao Imbondeiro (tecla L)' : '', open = (this.chapter?.tasks ?? []).filter((t) => (!t.extra || t.first) && this.mine(t) && !t.done(m));
    const mark = (id: string | [number, number] | [number, number, number], text: string): Mark | null => { const q = this.where(id); return q ? { p: q.p, text: q.text || text, kind: 'task', icon: q.icon } : null; };
    for (const t of open) {
      if (t.lock) for (const f of this.open_(t.lock)) if (f.at && m.done.has('ajuda:' + f.id)) { const q = mark(f.at, f.ask); if (q) return { mark: q, text: f.where ?? this.word(t) }; }
      // what is still to be found out, one thing after the other, and then the safe
      const l = t.lock ? m.def.locks?.find((q) => q.id === t.lock) : undefined, f = l?.case?.guide && m.level.trail ? this.open_(t.lock!).find((q) => q.at) : undefined;
      if (f) { const q = mark(f.at!, f.mark ?? f.ask); if (q) return { mark: q, text: f.where ?? f.ask }; }
      const to = this.to(t);
      if (!to) continue;
      const one = several(to) ? to.find((id) => !m.done.has('visto:' + id)) ?? to[0] : to, q = mark(one, this.word(t));
      if (q && t.mark) q.text = t.mark;
      if (q) return { mark: q, text: (l?.case?.ready && l.case.facts.every((g) => g.side || m.knows(g)) && l.case.ready) || this.whole(t, one) };
    }
    return { mark: null, text: open[0] ? this.word(open[0]) : wait };
  }
  private where(at: string | [number, number] | [number, number, number]): { p: THREE.Vector3; text: string; icon?: string; known: boolean } | null {
    const l = this.s.level, { m } = this;
    if (typeof at !== 'string') return { p: V(at[0], ((at as number[])[2] ?? l.ground(at[0], at[1])) + 1.3, at[1]), text: '', known: true };
    const told = m.done.has('sitio:' + at), g = this.person(at);
    // whoever has the card is told apart from everybody else
    const holds = !!g && !!m.def.carriers?.some((c) => c.who === at && !m.has.has(c.item) && (!c.when || c.when(m)));
    if (g) return { p: g.pos.clone().setY(g.pos.y + (g.bed ? 0.7 : 1.95)), text: holds ? `${m.called(g)}: tem o cartão` : m.called(g), icon: holds ? 'cartao' : 'fala', known: told || this.spoke(at) || !!m.def.places?.some((q) => (!q.after || m.done.has('sitio:' + q.name)) && flat({ x: q.at[0], z: q.at[1] }, g.pos) < 5) };
    // a guard who has been put to sleep for his clothes still has them on
    const z = this.s.guards.find((q) => q.id === at && q.role === 'guard' && !q.alive && !q.away && !q.hidden && !q.stripped);
    if (z) return { p: z.pos.clone().setY(z.pos.y + 0.7), text: 'A farda dele', icon: 'roupa', known: true };
    const q = m.def.places?.find((p) => p.name === at);
    if (q) return { p: V(q.at[0], (q.y ?? l.base(...q.at)) + 1.6, q.at[1]), text: q.name, icon: q.icon, known: told || !q.after || m.done.has(q.after) || m.has.has(q.after) };
    const s = m.spot(at);
    return s && { ...s, known: told };
  }
}
