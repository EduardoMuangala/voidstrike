import type { Elevador } from './elevador';
import type { Fact, Reasoning } from './cases';
import { REACH } from './goggles';
import { AIMS } from './aims';
import * as THREE from 'three';
import { Bandeira } from './bandeira';
import { Checks, type CheckDef } from './checks';
import type { Fate, Guard, GuardWorld, Stop } from './guard';
import type { Birds, Load, Logs, Tree, Wagon } from './hazard';
import type { Goal, Hud, Mark, Prompt } from './hud';
import type { Level } from './level';
import { CONTROL_LINES, ENDINGS, SCOLDS, TRADE, VOICES, short, type Bark, type Difficulty, type Line, type Lock, type MissionDef, type Zone } from './missions';
import type { Player } from './player';
import type { Clue, Riddle, Secret } from './riddle';
import type { Sound } from './sound';
import type { Tableware } from './service';
import { Story, type Keep } from './story';
import type { Door, Things } from './things';
import { Guide } from './guide';
import type { Facts, Score } from './skills';
import type { Verdict } from './cloud';
import { Wits } from './wits';
import { pick } from './tales/acao';
import type { Mexe } from './mexe';
import type { Flight } from './voo';

/** What a mission needs from the game around it. */
/** A bomb that lies there: its lamp, and what takes it away. */
export interface Armed { blink(on: boolean): void; gone(): void }
export interface Stage {
  level: Level; player: Player; guards: Guard[]; targets: Guard[]; world: GuardWorld; snd: Sound; hud: Hud; things: Things;
  props: Record<string, THREE.Object3D>;
  lift?: Elevador; tree?: Tree; logs?: Logs; load?: Load; wagon?: Wagon; birds?: Birds;
  noise(p: THREE.Vector3, r: number, loud: boolean): void;
  /** How many passers-by there are within reach of a place. */
  folk?(p: THREE.Vector3, r: number): number;
  /** Fire, dust and a bang; whoever is too close gets hurt. */
  blast(p: THREE.Vector3): void;
  /** The sleeves change with the clothes. */
  dress(sleeve: [number, number, number]): void;
  finish(r: Result): void;
  /** The helicopter: it comes and waits, takes him away, or has brought him. */
  fly(kind: Flight, then?: () => void): void;
  /** Something that is not shown: the picture goes dark, it happens, and it is light again. */
  veil(run: () => void, text: string): void;
  secret: Secret;
  riddle: Riddle;
  /** The door of a safe, and what else moves when a lock gives way. */
  safes: Record<string, { door?: THREE.Object3D; k: number; /** The light on the reader. */ lamp: THREE.MeshBasicMaterial }>;
  /** The bomb he has put together: there it lies, or it is gone. */
  plant(at: THREE.Vector3): Armed;
  /** Fingers on glass, and no keys. */
  touch?(): boolean;
  /** The bag with the guns: lies there, or not. Grenades go with it. */
  sack(at: THREE.Vector3 | null, lost?: boolean): void;
  /** Has the player been here before? */
  known: boolean;
  /** Cars, boats and machines on the move. */
  life?: { clear(model: string, away: boolean): void; stay: boolean; halt(what: string): void; /** A crane, and how far it is in its round. */ hook?(name: string): { d: import('./life').Hook; o: THREE.Object3D; t: number; on: boolean; readonly k: number } | null; bring(ids: string[], then: () => void): boolean };
  /** Are the goggles on that show everybody through the walls? */
  goggles?(): boolean;
  /** Is it played at night? */
  night?: boolean;
  /** Glasses and plates for those who wait at tables. */
  ware: Tableware;
  /** A thing of its own to be moved about, with the light of its place. */
  thing(model: string, shade?: boolean): THREE.Object3D;
  /** Where one begins again after a failure. */
  keep(k: Keep): void;
  /** Somebody of the other side says one of the usual lines. */
  bark(g: Guard, kind: Bark, now?: boolean): void;
  /** Something to jump over in front of him, or a closed window; and the elbow that opens it. */
  ahead(): { glass: boolean; over: boolean };
  elbow(): boolean;
  /** The player says something: seconds until it is said. */
  speak(text: string): number;
}
export interface Result { won: boolean; title: string; text: string[]; stars: number; rank: string; checks: { text: string; ok: boolean }[]; extra?: { text: string; ok: boolean }[]; way?: string; time: number; ending?: string; /** What it is worth, the badges that came with it, and what the ranking has to say. */ score?: Score; badges?: { id: string; tier: number }[]; sent?: Promise<Verdict> | null }

export interface Action { /** Has to be in sight, not behind a wall. */ seen?: boolean; /** Comes after whatever else is at hand. */ last?: boolean; key: 'V' | 'X'; label: string; at: THREE.Vector3; reach?: number; hold?: number; plain?: boolean; /** Goes on while the key is held, every so many seconds. */ again?: number; run(): void }
/** Rules that only one place has. */
export interface Local {
  /** What it brings along, if it is to be seen. */
  readonly group?: THREE.Object3D;
  actions(): Action[];
  update(dt: number): void;
  /** How much reason a guard has to look twice; null leaves it to the usual rules. */
  cover(g: Guard, dist: number): number | null;
  readonly visible: number | null;
  marks?: Mark[];
  /** Where something is that has no fixed place. */
  place?(id: string): THREE.Vector3 | null;
  /** Is what carries the player on the move? */
  readonly moving?: boolean;
  /** He is carried, and has nothing to steer. */
  readonly passenger?: boolean;
  /** How much water comes over the side, 0..1. */
  readonly spray?: number;
  /** Said to somebody whose business can be seen from afar, who is not searched. */
  waves?(d: CheckDef): string | null;
  /** What has to be remembered when the game is put aside, and put back afterwards. */
  save?(): Record<string, number>;
  load?(k: Record<string, number>): void;
  /** Something went off, or somebody fired. */
  loud?(at: THREE.Vector3): void;
  readonly panel?: string;
  /** What has to be done now, while it carries the player. */
  readonly now?: string;
  dispose?(): void;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** What can be bought, earned or found: what it is called, and what one sees when looking closely. */
export interface Goods { name: string; look: string | ((s: Secret) => string) }
export const GOODS: Record<string, Goods> = {
  passe: { name: 'Passe de fornecedora', look: 'A fotografia já desbotou. O carimbo, esse, ainda manda.' },
  estiva: { name: 'Cartão de estiva', look: '«Só a bordo, só hoje.» Assinado à pressa.' },
  cigarros: { name: 'Um maço de cigarros', look: 'Cheio. Num navio parado há três dias, isto vale mais do que kumbu.' },
  vinho: { name: 'Uma garrafa de vinho', look: 'Tinto, do barato. Quem está há muito à espera não olha ao rótulo.' },
  comida: { name: 'Pão e peixe seco', look: 'Dá para dois. Ou para um bem fobado.' },
  gazua: { name: 'Uma gazua', look: 'As fechaduras velhas gostam disto. As novas dão maka.' },
  camisa: { name: 'Camisa branca engomada', look: 'Ainda cheira a ferro. Com isto no corpo, ninguém te olha para a cara.' },
  bilhete: { name: 'Bilhete da Tia Guida', look: '«Alda, este não parte copos. G.»' },
  raizes: { name: 'Raízes amargas', look: 'Cheiram a terra molhada e a hospital.' },
  remedio: { name: 'Remédio da Mãe Zefa', look: 'Um frasco quente, tapado com uma folha.' },
  ficha: { name: 'Crachá da equipa', look: 'Número 27. Por baixo, a caneta: «o produtor deve-me seis meses».' },
  gasolina: { name: 'Um bidão de gasolina', look: 'Vinte litros. Pesa bué, e ainda agora saíste da oficina.' },
  pasta: { name: 'Pasta do Tomás Varela', look: 'Três contratos, uma lista de moradas, e um carimbo: uma árvore de tronco grosso. Por baixo, sempre a mesma palavra: «Imbondeiro».' },
  guia: { name: 'Guia de entrega', look: '«Quatro caixas para a cozinha do senhor Sarmento. Entregar em mão.»' },
  medalha: { name: 'Medalha de uma feira de velharias', look: 'No verso, dois nomes: Sarmento e Lucas. Só um deles ficou cheio de kumbu.' },
};
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Seconds from the last wire to the bang. */
const HOW: Partial<Record<Fate, string>> = { poison: 'Adormeceu, e acorda no hospital', crushed: 'Magoado, mas vivo', drowned: 'Pescado da água, encharcado e vivo', fell: 'Partiu uma perna, e está vivo', burnt: 'Apanhou um choque, e está vivo', ko: 'Adormecido pelas tuas mãos' };


/** Inside a shape with these corners? */
function within(l: [number, number][], x: number, z: number) { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on; } return on; }

export class Mission {
  /** Things of the street that answer. */
  mexe: Mexe | null = null;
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
  /** How he has hung them up in his notebook: which sheet, on which of the three lines, in their order. */
  hung: [string, number][] = [];
  local: Local | null = null;
  /** Wire around the place, with gates in it. */
  fence: import('./cerca').Cerca | null = null;
  checks: Checks;
  /** What the other side notices. */
  private wits: Wits;
  /** Who speaks up in time. */
  guide: Guide;
  /** Acts, talks, jobs and money. */
  story: Story;
  /** Guns that were left somewhere. */
  sack: { at: THREE.Vector3; safe: boolean; was: ReturnType<Player['disarm']>; t: number } | null = null;
  private slips = new Map<string, number>();
  private earT = 1;
  /** Where the power was cut. */
  private breaker: [number, number];
  stats = { filmed: 0, kills: 0, civil: 0, ko: 0, found: 0, seen: 0, bandeira: 0, pico: 0, shots: 0, alarms: 0, hits: 0, heads: 0, hints: 0, codes: 0, wrongs: 0, jobs: 0 };
  /** The run in the ranking this belongs to, how far it had got when it was last kept, and how often he has gone back. */
  run = ''; trail = ''; steps = 0; rewinds = 0;
  over = false;
  zone: Zone;
  s: Stage;
  private grab: { g: Guard; t: number; len: number; how: Fate; /** Held down until it is over. */ key?: 'V' | 'X'; slack: number; age: number } | null = null;
  private carried: Guard | null = null;
  private poison = false;
  private sip = 0;
  private hold = { id: '', t: 0, plain: false };
  /** Seconds until what is held down happens once more. */
  private rep = { V: 0, X: 0 };
  private down = { V: false, X: false };
  private shotT = 9;
  private crimeT = 0;
  private scanT = 0;
  private scanWait = 0;
  private fixer: Guard | null = null;
  private fixT = 0;
  private hides: number[];
  private said = new Set<string>();
  private murmur = -99;
  private confirmed = false;
  private confirmT = 0;
  private talkT = -1;
  private talked = 0;
  private scrapeT = 0;
  private sunk = new Map<Guard, number>();
  private way = -1;
  private shown = '';
  /** Keeps to one of the ways to the target from now on. */
  follow(i: number) { this.way = i; this.scanT = 25; }
  /** A point on the ground. */
  point(x: number, z: number) { return V(x, this.s.level.ground(x, z) + 0.3, z); }
  /** The next step of the way that is followed, in words. */
  get advice() { return this.shown; }
  private trapT = 0;
  /** A place the player has marked on the map. */
  waypoint: { x: number; z: number } | null = null;
  /** What is marked right now, for the plan as well. */
  marks: Mark[] = [];
  /** What he is doing now, in a few words. */
  now = '';
  /** The next step of the way he chose for the last part. */
  private get turn() {
    const d = this.def, own = d.acts?.flatMap((a) => a.plans?.list ?? []).find((w) => w.way !== undefined && this.done.has('plano:' + w.id));
    // whatever he skipped before the last thing he did was not needed after all
    const l = own ? d.ways[own.way!]?.steps ?? [] : [], from = l.reduce((n, q, i) => (q.done(this) ? i + 1 : n), 0);
    return l[from];
  }
  /** What is left once every step of the last part is done: the one it is about, what he still has to carry away, and then the way out. */
  private rest() {
    const d = this.def, s = this.story;
    if (!d.acts || !s.last || s.torn) return '';
    if (!this.settled) {
      if (d.mercy) return d.mercy.goal;
      return this.turn?.text ?? (this.hidden ? '' : `Trata de ${this.target.name}, sem barulho`);
    }
    const i = this.needs[0];
    return i ? i.goal ?? i.label : 'Já tens tudo. Baza daqui';
  }
  /** The one thing to go to next. */
  goal(): Mark | null {
    if (this.over) return null;
    // on the water only the water counts
    if (this.local?.moving && this.local.marks) return this.local.marks[0] ?? null;
    const { d, T } = { d: this.def, T: this.target }, a = this.story.next.mark;
    if (a) return a;
    if (d.acts && !this.story.last) return null;
    if (this.clear) return this.out();
    // where his own plan wants his hands comes before the man it is meant for
    if (!this.settled && T.alive && this.turn?.at) { const q = this.spot(this.turn.at); if (q) return { ...q, kind: 'task' }; }
    if (!this.settled && T.alive && !T.away && !this.hidden) return { p: T.head.add(V(0, 0.3, 0)), text: d.mercy ? T.name : 'Alvo', kind: 'target' };
    for (const i of this.needs) { const q = this.spot(i.id); if (q) return { ...q, kind: 'thing' }; }
    return null;
  }
  private gateT = 0;
  private gate: { door: Door; text: string } | null = null;
  /** What he sees marked first: the next shut door on the way there, as long as he can open it, and what lies behind it. */
  private entry(to: Mark, dt: number): Mark {
    const { player: p, level, things } = this.s;
    if (p.seat || !things.doors.length) return to;
    if ((this.gateT -= dt) <= 0 || (this.gate && this.gate.door.want)) {
      this.gateT = 0.7; this.gate = null;
      let a = p.pos;
      for (const b of level.path(p.pos, to.p)) {
        const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1;
        const hit = things.doors.map((d) => { const u = Math.max(0, Math.min(l, ((d.mid.x - a.x) * x + (d.mid.z - a.z) * z) / l)); return { d, u, off: Math.hypot(a.x + (x / l) * u - d.mid.x, a.z + (z / l) * u - d.mid.z) }; }).filter((q) => q.off < q.d.data.w * 0.6 && q.u > 0.05).sort((q, r) => q.u - r.u).find((q) => !q.d.want && !q.d.open);
        if (hit) {
          const { d } = hit, key = d.data.lock && (this.has.has(d.data.lock) || this.def.items.some((q) => q.opens === d.data.lock && this.has.has(q.id)));
          // one that he cannot open yet would only send him to a wall
          if (!d.locked || key) { const z_ = this.zoneAt(V(d.mid.x + (x / l) * 1.4, d.mid.y, d.mid.z + (z / l) * 1.4)); this.gate = { door: d, text: `${key && d.locked ? 'Abre com a chave' : 'Entra por esta porta'}: ${z_.name}` }; if (z_ === this.zone) this.gate.text = 'Passa por esta porta'; }
          break;
        }
        a = b;
      }
    }
    return this.gate ? { p: this.gate.door.mid.clone().setY(this.gate.door.mid.y + 1.5), text: this.gate.text, kind: 'task', icon: 'porta' } : to;
  }
  /** Is that on another floor than he is, or in the house while he is not? */
  /** What is up a ladder, or down one, is reached by the ladder: that is where the mark goes. */
  private ladder(one: Mark): Mark | null {
    const y = this.s.player.pos.y;
    for (const c of this.def.climbs ?? []) {
      const up = (p: THREE.Vector3) => p.y > c.top[1] - 0.4 && flat(p, { x: c.top[0], z: c.top[2] }) < 9, me = y > c.top[1] - 0.8 && up(this.s.player.pos.clone().setY(y + 1)), it = up(one.p);
      if (it !== me) { const [x, h, z] = me ? c.top : c.foot; return { p: V(x, h + 1.3, z), text: me ? c.down : c.up, kind: 'task', icon: 'escada' }; }
    }
    return null;
  }
  private apart_(p: THREE.Vector3) { const l = this.s.level, a = l.inTower(p.x, p.z), b = l.inTower(this.s.player.pos.x, this.s.player.pos.z); return a !== b || (a && b && l.floorOf(p.y - 0.25) !== l.storey); }
  private told_ = '';
  private busy_ = false;
  private freshT = -99;
  /** As soon as one thing is done he is told what comes next, and its mark drops in anew. */
  private onward(first: Mark | undefined, sea: boolean) {
    const job = !!this.story.job, { hud, riddle } = this.s;
    if (this.over) return;
    if (this.busy_ && !job) this.told_ = ' ';
    this.busy_ = job;
    // while he works, or steers, what he works on says it
    if (job || sea) { this.told_ = this.now; return; }
    if (this.now && this.now !== this.told_ && !riddle.open && !this.story.talking && this.hot <= 0) {
      if (this.told_) { this.freshT = this.time; hud.note(this.now, 6, 'A seguir'); }
      this.told_ = this.now;
    }
    if (first && first.kind !== 'exit' && this.time - this.freshT < 7) first.fresh = true;
  }
  /** The nearest way out that is open. */
  private out(): Mark | null {
    const p = this.s.player.pos, x = this.def.exits.filter((e) => !e.needs || this.has.has(e.needs)).sort((a, b) => Number(this.barred(a)) - Number(this.barred(b)) || Math.hypot(a.at[0] - p.x, a.at[1] - p.z) - Math.hypot(b.at[0] - p.x, b.at[1] - p.z))[0];
    return x ? { p: V(x.at[0], this.s.level.ground(...x.at) + 1.4, x.at[1]), text: this.barred(x) ? 'Saída fechada' : this.def.loot?.(this) ? 'Foge com o dinheiro' : 'Saída', kind: 'exit' } : null;
  }
  private flick = 0;

  /** How much people have begun to look at him. */
  flagged: Bandeira;
  constructor(def: MissionDef, level: Difficulty, s: Stage) {
    this.def = def;
    this.level = level;
    this.s = s;
    this.suit = def.own;
    this.hides = def.hides.map(() => 0);
    this.zone = def.zones.at(-1)!;
    this.breaker = def.power.at;
    const P = s.props;
    for (const i of def.items) { P[i.id].position.set(i.at[0], i.inside && !s.level.inTower(...i.at) ? s.level.ground(...i.at) + (i.y ?? 0.35) : i.y ?? s.level.ground(...i.at), i.at[1]); P[i.id].rotation.y = i.turn ?? 0; P[i.id].visible = !i.when; }
    P.cup.position.set(...def.cup.at);
    this.checks = new Checks(def.checks ?? [], this, s);
    this.wits = new Wits(this, s);
    this.flagged = new Bandeira(this);
    this.guide = new Guide(this, s);
    this.story = new Story(this, s);
  }
  /** Everybody is in place and the player is there: the clock starts. Or it goes on from where an act began. */
  begin(k?: Keep) {
    const { def, level, s } = this;
    if (k) {
      this.has = new Set(k.has);
      this.done = new Set(k.done);
      this.free = new Set(k.free);
      this.worn = new Set(k.worn);
      this.notes = k.notes.map((n) => ({ ...n }));
      this.hung = (k.hung ?? []).map((q): [string, number] => [q[0], q[1]]);
      this.suit = k.suit;
      this.time = k.time;
      Object.assign(this.stats, k.stats);
      this.flagged.recall(this.stats.bandeira, this.stats.pico);
      this.run = k.run ?? '';
      this.trail = k.trail ?? '';
      this.steps = k.steps ?? 0;
      this.rewinds = k.rewinds ?? 0;
      s.dress(def.suits[k.suit].sleeve);
      // what he had left of his kit; games from before he had this one begin with a full one
      if (k.kit?.length === 4) { s.player.stock.pistol = { ammo: k.kit[0], reserve: k.kit[1] }; this.bombs = k.kit[2]; }
      for (const g in k.guns) if (s.player.stock[g]) s.player.stock[g] = { ammo: k.guns[g][0], reserve: k.guns[g][1] };
      // nobody gets up again because somebody looked away
      for (const id of k.down ?? []) { const g = s.guards.find((q) => q.id === id); if (g) { g.enter(false, s.level); g.pos.set(9999, -500, 9999); } }
      // and nobody has to begin again with a clock that has all but run out
      if (def.limit) { const all = def.limit.min[level.n] * 60; this.time = Math.min(this.time, all - 420); for (const m of [15, 8, 3, 1]) if (all - this.time < m * 60) this.rung.add(m); }
      for (const i of def.items) if (this.has.has(i.id)) s.props[i.id].visible = false;
      for (const l of def.locks ?? []) if (this.done.has(l.id) && l.opens) for (const d of s.things.doors) if (d.data.lock === l.opens) d.locked = false;
      for (const c of this.checks.list) if (c.d.opens.every((z) => this.free.has(z))) c.state = 'done';
      this.story.recall(k);
      for (const a of def.acts ?? []) for (const p of a.plans?.list ?? []) if (p.way !== undefined && this.done.has('plano:' + p.id)) this.way = p.way;
    } else for (const l of def.open) this.radio(l);
    this.story.begin(k);
    if (!k) s.hud.say('', level.scan ? document.documentElement.classList.contains('touch') ? 'Toca nos objetivos para veres a missão toda. Nos três pontos pedes uma dica ou ligas ao Imbondeiro.' : 'Tab: a missão e o que já sabes. T: mostra o caminho. U: óculos que veem os vigilantes através das paredes. L: liga ao Imbondeiro.' : 'M abre o mapa. N abre o caderno e o bolso. O mostra os teus planos. L liga ao Imbondeiro.', 6);
    this.goals(true);
  }

  // ---- voices
  /** Imbondeiro says something over the radio. */
  tellMe(l: Line, now = false, keep = now ? 0 : 2) { this.radio(l, now, keep); }
  /** How this person is called on the screen. */
  called(g: Guard) { return g.name || (TRADE[g.suit] ?? 'Guarda'); }
  /** Somebody says something that was not meant for the player: it is heard all the same. */
  overhear(who: string, text: string, voice = '') { this.s.hud.say(who, text, undefined, true, voice ? () => this.s.snd.line([voice], text) : undefined); }
  /** Nobody is at the other end any more: what there is to know he tells himself, in writing. */
  get lone() { return this.mute || this.done.has('imbondeiro:calado'); }
  private radio(l: Line, now = false, keep = 0) {
    if (l.who === 'Imbondeiro' && this.lone) { this.s.hud.say('', l.text, l.s, now, undefined, keep); return; }
    this.s.hud.say(l.who, l.text, l.s, now, () => this.s.snd.line([VOICES[l.who]], l.text, { radio: true }), keep); }
  private control(k: keyof typeof CONTROL_LINES, now = false) { if (!this.lone) this.radio({ who: 'Imbondeiro', text: CONTROL_LINES[k] }, now); }
  /** Words in the subtitles. They are heard as well when they are said to the player. */
  aloud(g: Guard, text: string, now = false, heard = false) { this.s.hud.say(g.name ? (g.role === 'civil' ? g.name : short(g.name)) : TRADE[g.suit] ?? 'Segurança', text, undefined, now, !heard ? undefined : () => this.s.snd.line([g.name, g.voice], text, { p: g.head, wall: !this.s.level.clear(this.s.player.eye, g.head) })); }
  /** The player opens his mouth. Returns how long the other one has to listen. */
  speak(text: string) { return this.s.speak(text); }
  get where() { return this.s.player.pos; }
  get world() { return this.s.world; }
  /** Someone in particular, if he is on his feet, at ease and close by. */
  near(id: string, r: number) { const g = this.s.guards.find((q) => q.id === id); return g?.alive && g.calm && flat(g.pos, this.s.player.pos) < r ? g : null; }
  tellAs(id: string, text: string) { const g = this.near(id, 12); if (g) this.aloud(g, text, true, true); }
  /** Counts a mistake. */
  slip(id: string) { const n = (this.slips.get(id) ?? 0) + 1; this.slips.set(id, n); return n; }
  /** Lamps that only flicker are not out. */
  get powered() { return this.flick > 0 || this.s.level.powered; }
  /** Blows are not something one can explain. */
  violence() { this.crimeT = Math.max(this.crimeT, 1.4); }
  // ---- small things that happen in a story
  flag(id: string) { this.done.add(id); this.goals(); }
  /** Something comes into the pocket. */
  give(id: string, text?: string) { this.has.add(id); this.from.set(id, this.story.whom ?? this.zone.name); this.s.snd.paper(); this.note(text ?? `Guardaste: ${(this.good(id)?.name ?? id).toLowerCase()}.`, text ? 7 : 3); this.goals(); }
  /** Where each thing came from: a place, or somebody. */
  private from = new Map<string, string>();
  private good(id: string): Goods | undefined { return this.def.goods?.[id] ?? GOODS[id]; }
  /** What is in the pockets, and what it looks like up close. */
  get pocket(): (Clue & { id: string; from?: string })[] {
    const out: (Clue & { id: string; from?: string })[] = [], s = this.s.secret;
    for (const id of this.has) {
      const from = this.from.get(id);
      const i = this.def.items.find((q) => q.id === id), g = this.good(id);
      if (i) out.push({ id, from, title: i.name ?? cap(i.label.replace(/^(Levar|Apanhar|Sacar|Ver) (a |o |os |as )?/, '')), text: (typeof i.look === 'function' ? i.look(s) : i.look) ?? i.got ?? i.say ?? '' });
      else if (id === 'gravacao') out.push({ id, from, title: 'Gravação da conversa', text: 'O VIP e a visita, do princípio ao fim. O T. V. dos papéis é o Tomás Varela, e a voz dele tu conheces: é a do Imbondeiro.' });
      else if (g) out.push({ id, from, title: g.name, text: typeof g.look === 'function' ? g.look(s) : g.look });
    }
    return out;
  }
  /** Seconds that are left, or null where nobody waits. Whoever has done everything only has to get away. */
  get left(): number | null { const l = this.def.limit; return l && !this.over ? Math.max(0, l.min[this.level.n] * 60 - this.time) : null; }
  /** What was left on the clock when it was over. */
  get spare() { const l = this.def.limit; return l ? l.min[this.level.n] * 60 - this.time : 0; }
  private rung = new Set<number>();
  private clock(_dt: number) {
    const l = this.def.limit, left = this.left;
    if (!l || left === null) return;
    for (const m of [15, 8, 3, 1]) if (left < m * 60 && !this.rung.has(m)) { this.rung.add(m); if (left > m * 60 - 20) { this.note(m === 1 ? `Falta um minuto. ${l.by}.` : `Faltam ${m} minutos. ${l.by}.`, 6); this.s.snd.bell(); } }
    if (left <= 0 && !this.clear) this.end(false, 'O tempo acabou', [l.late, l.why]);
  }
  private due: { t: number; run: () => void }[] = [];
  /** Something that happens a while later. */
  later(s: number, run: () => void) { this.due.push({ t: s, run }); }
  /** Somebody takes the bag with the guns somewhere else. */
  send(to: [number, number], s: number, text: string) {
    const p = this.s.player;
    if (p.bare) return;
    const was = p.disarm();
    this.s.snd.rustle();
    this.sack = null;
    this.later(s, () => { const at = V(to[0], this.s.level.ground(...to), to[1]); this.sack = { at, safe: true, was, t: 0 }; this.s.sack(at); this.note(text, 7); });
  }
  /** Somebody goes for some air and does not come back so soon. */
  goesOut(id: string) { const g = this.s.guards.find((q) => q.id === id); if (!g) return; g.chat = null; this.later(1.5, () => { this.s.riddle.close(); this.s.snd.rustle(); g.enter(false, this.s.level); }); this.done.add('fora:' + id); }
  /** The winches stand still, the lights flicker, and somebody runs for the telephone. */
  stopShip() { const { snd, player } = this.s; snd.siren(player.eye, 0.5); this.flick = 1.4; this.note('Os guinchos pararam. Lá em cima já anda tudo aos gritos.', 6); this.s.life?.halt('grua'); }
  /** Those who were not there until now: by car, or, when the story is taken up again, simply there. */
  coming = new Set<string>();
  comes(ids: string[], again: boolean) {
    if (!again) for (const id of ids) this.coming.add(id);
    const out = this.def.life?.ride?.out ?? this.def.life?.out;
    const go = () => {
      ids.forEach((id, i) => { const g = this.s.guards.find((q) => q.id === id); if (!g) return; g.enter(true, this.s.level); if (out && !again) g.land([out[0] + i * 0.9, out[1] - i * 0.8]); });
      this.coming.clear();
      this.done.add('chegou'); this.goals(true);
    };
    if (again || !this.s.life?.bring(ids, go)) go();
  }
  /** Somebody goes about something else from now on. */
  moves(id: string, stops: Stop[]) { const g = this.s.guards.find((q) => q.id === id); if (g?.alive) g.reroute(stops); }
  /** Brings the target to one of his places, whatever he is doing. */
  lure(tag: string) { const T = this.target, i = T.stops.findIndex((q) => q.tag === tag); if (i < 0 || !T.calm) return; T.leg = (i + T.stops.length - 1) % T.stops.length; T.next(this.s.level); }
  /** The radio is dead, and with it whoever sat at the other end. */
  private mute = false;
  /** Something to be read. When it is somebody's words, and they have been recorded, they are heard, and only the rest is read. */
  note(text: string, s = 4) {
    const q = this.s.snd.spoken(text), guide = q?.who === 'controlo';
    if (!q || (guide && q.whole && this.lone)) { this.s.hud.say('', text, s); return; }
    this.says(guide ? 'Imbondeiro' : /^[gtf]\d$/.test(q.who) ? '' : q.who, q.who, q.text, guide && q.whole);
    const rest = q.whole ? '' : text.replace(`«${q.text}»`, '').trim();
    if (rest) this.s.hud.say('', rest, s);
  }
  private says(name: string, who: string, text: string, radio = false) { this.s.hud.say(name, text, undefined, !radio, () => this.s.snd.line([who], text, { radio })); }

  // ---- the state the definitions ask about
  get target() { return this.s.targets[0]; }
  /** Nobody knows yet which of them it is. */
  get hidden() { return !!this.def.pick && !this.done.has('sabe:alvo'); }
  private get needs() { return this.def.items.filter((i) => i.need && !this.has.has(i.id)); }
  /** Has what he came for been settled, one way or the other? */
  get settled() { const d = this.def.mercy; return d?.done ? d.done(this) : !this.target.alive || this.has.has('gravacao'); }
  /** May the player leave? */
  get clear() { return this.needs.length === 0 && this.settled; }
  /** Caught without a blow: he puts his gun down, sits on the ground and gives no more trouble. */
  bind(id: string, x: number, z: number, face: number) { const g = this.s.guards.find((q) => q.id === id); if (!g?.alive) return; g.drop(); g.role = 'civil'; g.chat = null; g.relax(); g.reroute([{ x, z, face, act: 'sit', wait: 9999 }]); if (g === this.target) { this.leaving = -1; this.s.hud.stamp(`${g.name}: ${HOW.ko}`); } this.goals(true); }
  /** Is the target standing at one of the stops? */
  at(tag: string) { const T = this.target; return T.alive && T.calm && T.there && T.stop.tag === tag; }
  killed(f: Fate) { return this.target.fate === f; }

  goals(flash = false) {
    const d = this.def, aim = AIMS[d.id], g: Goal[] = aim && !this.story.job ? this.story.needs(aim.needs[this.story.act] ?? []) : this.story.goals();
    if (aim) this.s.hud.course(aim.today, aim.short, this.story.act, () => ({ ...this.story.options, notes: this.notes.slice(-4).map((q) => q.title) }));
    // the contract itself comes last
    if (!d.acts || this.story.last) g.push({ text: d.mercy?.goal ?? `Tira ${this.target.name} do caminho`, done: this.settled });
    else return this.s.hud.goals(g, flash);
    for (const i of d.items) if (i.goal) g.push({ text: i.goal, done: this.has.has(i.id), extra: !i.need });
    for (const e of d.extra ?? []) g.push({ text: e.text, done: e.done(this), extra: true });
    if (d.talk && !d.mercy) {
      g.push({ text: 'Ouve a conversa', done: this.has.has('gravacao'), extra: true });
      if (this.has.has('gravacao')) g.push({ text: 'O Imbondeiro é ele. A decisão é tua', done: !this.s.targets[1].alive, extra: true });
    }
    if (this.clear) g.push({ text: 'Baza sem dar bandeira', done: false });
    this.s.hud.goals(g, flash);
  }

  // ---- what others see of the player
  zoneAt(p: THREE.Vector3) { const on = this.holds(p); return this.def.zones.find(on) ?? this.def.zones.at(-1)!; }
  /** Tells of a zone whether this place is in it. */
  private holds(p: THREE.Vector3) { const low = !!this.s.level.under(p.x, p.z, p.y + 0.1); return (z: Zone) => !!z.low === low && p.x > z.box[0] && p.x < z.box[1] && p.z > z.box[2] && p.z < z.box[3] && (!z.y || (p.y > z.y[0] - 0.4 && p.y < z.y[1])) && (!z.poly || within(z.poly, p.x, p.z)); }
  /** Does someone dressed like this belong there? */
  fits(z: Zone) { return !z.suits || z.suits.includes(this.suit) || this.free.has(z.name); }
  get carrying() { return !!this.carried; }
  /** Is there a gun to be seen that should not be? */
  get showing() { return this.gun; }
  /** Does someone dressed like this belong here? */
  get welcome() { return !this.zone.suits || this.zone.suits.includes(this.suit) || this.free.has(this.zone.name); }
  /** Would a search find anything? What he has on him is hidden too well for that. */
  get armed() { return false; }
  /** Where the arrows on the ground lead: to the first thing marked for the task at hand. Whoever plays the hard way finds it himself. */
  get lead(): THREE.Vector3 | null { if (!this.level.trail || this.over || this.story.talking || (this.scanT <= 0 && this.story.led > 22)) return null; return this.marks[0]?.p ?? null; }
  /** Is the bag with the guns hidden somewhere? */
  get packed() { return !!this.bag; }
  /** Anything about the player that cannot be talked away. */
  /** Has somebody begun to wonder about him? */
  get uneasy() { return this.s.guards.some((g) => g.alive && !g.hidden && (g.mood === 'suspect' || g.mood === 'combat')); }
  /**
   * In the clothes of somebody who works in this very house, or next door, and doing nothing that cannot be explained. Such a man in a room that is not his
   * has taken the wrong door: no alarm goes off, and guards ask him out instead of falling upon him. If he stays, that is another matter.
   */
  get trusted() { if (this.suit === this.def.own || this.shady || this.hot > 0) return false; const p = this.where; return this.def.zones.some((z) => !!z.suits?.includes(this.suit) && p.x > z.box[0] - 6 && p.x < z.box[1] + 6 && p.z > z.box[2] - 6 && p.z < z.box[3] + 6 && (!z.y || (p.y > z.y[0] - 3.8 && p.y < z.y[1] + 3.8))); }
  /** Do the cameras care? Not about the staff of the house, except in a room that is nobody's but its owner's. */
  get filmable() { return this.shady || (!this.welcome && !(this.trusted && this.zone.suits!.length > 0)); }
  /** Caught in the act, if anybody looks. */
  get caught() { return this.crime; }
  get shady() { return this.crime || this.gun || this.burnt.has(this.suit); }
  /** Doing something that cannot be explained. */
  private get crime() { return !!this.grab || !!this.carried || this.crimeT > 0 || this.shotT < 2.5 || (this.hold.t > 0.25 && !this.hold.plain); }
  /** A gun in the hands of someone who should not have one. */
  private get gun() { const p = this.s.player; return !p.away && !p.free && !p.load && !(this.def.suits[this.suit].armed && p.ads < 0.6); }
  cover(g: Guard, dist: number) {
    // nobody shoots at a man with his arms up
    if (this.hot <= 0 && !this.shady && this.checks.busy(g)) return 0;
    const own = this.local?.cover(g, dist);
    if (own !== null && own !== undefined) return own;
    if (this.crime || this.gun || this.burnt.has(this.suit)) return 1;
    if (g.role === 'target') return 0;
    // a man who runs where others stand guard has a reason for it
    if (this.haste > 1.1 && g.role !== 'civil' && dist < (this.welcome ? 13 : 20)) return this.welcome ? Math.min(0.9, 0.35 + this.haste * 0.2) : 1;
    if (this.scene && g.role !== 'civil' && flat(this.scene.at, this.s.player.pos) < 17) return 1;
    // staff know who works with them, and nobody else does
    if (g.role === 'civil') return !this.welcome && !this.trusted && !this.def.aloof && this.zone.suits!.includes(g.suit) ? 0.35 : 0;
    if (!this.welcome) return this.trusted ? (this.zone.suits!.length ? 0.45 : 0.8) : this.zone.grave ? 1 : 0.8;
    // whoever comes dripping out of the bush has not come over the bridge
    if (this.s.player.soaked > 0 && dist < 9 && this.zone.suits) return 0.5;
    // people of the same trade know each other's faces, and their boss knows everybody's
    // nobody looks a man in the face who carries a tray, or a box
    const near = (this.story.job?.service?.held || this.story.laden ? 0.45 : 1) * (g.role === 'chief' ? Math.max(3, this.level.faces * 1.7) : this.def.suits[this.suit].armed && g.suit === this.suit ? this.level.faces : 0);
    if (this.suit !== this.def.own && dist < near) return g.role === 'chief' ? 0.7 : 0.4;
    return 0;
  }
  grave(g: Guard) {
    if (this.crime || this.gun || this.burnt.has(this.suit)) return true;
    if (this.scene && g.role !== 'civil' && flat(this.scene.at, this.s.player.pos) < 17) return true;
    if (g.role === 'civil') return false; // staff send for a guard instead
    // a boss who does not know the face asks first, unless there has been trouble
    return this.welcome ? this.suit !== this.def.own && g.role === 'chief' && this.hot > 0 : (!!this.zone.grave && !this.trusted) || this.hot > 0;
  }
  shot() { this.shotT = 0; this.stats.shots++; }
  /** One of them was hit, and perhaps in the head. */
  struck(head: boolean) { this.stats.hits++; if (head) this.stats.heads++; }
  /** Did he get by without fighting and without putting anybody to sleep? Whom a mission is about to catch does not count. */
  get clean() { const t = this.target; return this.stats.ko === 0 && this.stats.kills === 0 && (!!this.def.mercy || t.alive || t.fate !== 'ko'); }
  /** Everything the ranking and the badges want to know. */
  facts(r: Result): Facts {
    const s = this.stats, x = r.extra ?? [];
    return { won: r.won, seconds: Math.round(this.time), limit: (this.def.limit?.min[this.level.n] ?? 60) * 60, seen: s.seen, alarms: s.alarms, filmed: s.filmed, found: s.found, shots: s.shots, hits: s.hits, heads: s.heads, ko: s.ko, kills: s.kills, civil: s.civil,
      fell: this.settled, accident: r.won && this.clean, clues: this.notes.filter((n) => !n.title.startsWith('O meu plano') && !n.title.startsWith('Mudei de plano')).length, codes: s.codes, wrongs: s.wrongs, hints: s.hints,
      plans: [...this.done].filter((d) => d.startsWith('plano:')).map((d) => d.slice(6)), suits: [...this.worn], jobs: s.jobs, money: Math.max(0, Math.round(this.story.money - (this.def.loot?.(this) ?? 0))), extras: x.filter((e) => e.ok).length, extrasOf: x.length, rewinds: this.rewinds };
  }

  call(g: Guard, kind: Bark) {
    const { hud, player } = this.s;
    if (kind === 'help') return;
    this.flagged.bump(kind === 'contact' ? (this.hot > 0 ? 0.03 : 0.18) : kind === 'last' ? 0.07 : kind === 'leave' ? 0.05 : 0);
    if (g.role === 'civil') { const l = SCOLDS[g.voice[0] === 'f' ? 'f' : 'm']; this.aloud(g, l[kind === 'last' ? 1 : 0], true, true); return; }
    if (g.role !== 'target') this.s.bark(g, kind, kind === 'contact' || kind === 'leave' || kind === 'last');
    if (kind !== 'contact') return;
    if (g.role !== 'target') {
      this.stats.seen++;
      if (!this.burnt.has(this.suit)) { this.burnt.add(this.suit); if (this.suit !== this.def.own) hud.say('', 'Já toparam esta roupa. Troca, senão há maka.'); }
    }
    this.alarm(player.pos);
  }
  /** A worker reached a guard and told him everything. */
  tell(to: Guard, at: THREE.Vector3) { to.warn(at, this.s.world); if (to.alive) this.s.bark(to, 'huh'); if (this.quietly && at.distanceTo(this.quietly) < 1.5) { this.quietly = null; this.look(to, at); return; } this.alarm(at); }
  /** Where somebody lies who was found by one who has seen nobody do it. */
  private quietly: THREE.Vector3 | null = null;
  /** How many have been found asleep. One may have fainted; two have not. */
  private lying = 0;
  /** Something is not as it should be, but nobody has seen why: he goes and looks, with those who are closest. Everybody else stays where he is. */
  look(g: Guard, at: THREE.Vector3) {
    const { guards, world } = this.s, free = (q: Guard) => q.alive && !q.hidden && !q.ward && q.calm && q.range < 40 && (q.role === 'guard' || q.role === 'chief');
    if (g.alive) { g.wary = true; g.warn(at, world); this.s.bark(g, 'huh'); }
    for (const q of guards.filter((e) => e !== g && free(e) && flat(e.pos, at) < 34).sort((a, b) => flat(a.pos, at) - flat(b.pos, at)).slice(0, 2)) { q.wary = true; q.warn(at, world); }
  }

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
    if (!targets[0].alive || targets[0].away || targets[0].role !== 'target') return;
    for (const t of targets) t.warn(p, world);
    if (this.leaving < 0) { this.leaving = this.level.escape; this.control('seen'); }
  }

  found(g: Guard, b: Guard) {
    if (b.found || b.tied) return;
    b.found = true;
    if (['poison', 'crushed', 'drowned', 'fell', 'burnt'].includes(b.fate)) { if (g.role !== 'civil') this.s.bark(g, b.fate === 'poison' ? 'heart' : 'accident', true); return; }
    this.stats.found++;
    this.flagged.bump(0.1);
    const first = b.role !== 'target' && ++this.lying === 1 && this.hot <= 0 && g.role !== 'target';
    if (first) this.note('Deram com um homem a dormir. Ninguém te viu, por isso não há alarme geral: vêm só os que estão perto. Sai daí.', 7);
    if (g.role === 'civil') { if (first) this.quietly = b.chest.clone(); g.fright(b.chest, this.s.world); return; }
    if (g.role !== 'target') this.s.bark(g, b.fate === 'ko' ? 'body' : 'dead', true);
    if (first) { this.look(g, b.chest); return; }
    this.alarm(b.chest);
  }

  arrive(g: Guard, s: Stop) {
    const { player } = this.s;
    const say = typeof s.say === 'string' ? s.say : s.say?.[Number(this.s.secret.vez ?? 0) % s.say.length];
    if (!say || this.said.has(say)) return;
    if (flat(g.pos, player.pos) > (g.role === 'target' ? 16 : 12) || this.hot > 0) return;
    // the town talks all the time; only now and then is it worth a line
    if (!s.clue && this.time - this.murmur < 16) return;
    this.murmur = this.time;
    this.said.add(say);
    this.aloud(g, say, false, true);
    if (s.clue) this.jot({ title: s.clue, text: `«${say}»` });
  }

  fell(g: Guard, fate: Fate) {
    const { snd, targets } = this.s, at = g.pos.clone();
    if (fate !== 'drowned') setTimeout(() => snd.thud(at), 480);
    if (g.role !== 'target') {
      // nobody dies of what he does; but whoever he lays hands on counts against him, and those who only work there count twice
      this.stats.ko++; if (g.role === 'civil') { this.stats.civil++; if (this.stats.civil === 1) this.control('civil'); }
      return;
    }
    this.leaving = -1;
    if (g === targets[0]) { this.s.hud.stamp(`${g.name}: ${HOW[fate] ?? 'fora do caminho'}`); if (!this.lone) for (const l of this.def.after) this.radio(l); }
    else this.mute = true, this.s.hud.say('', 'O rádio ficou mudo. O Imbondeiro já não responde.', 5);
    this.goals(true);
  }

  // ---- what the uses can do
  wear(suit: string) {
    if (this.suit !== suit) this.flagged.fresh();
    this.suit = suit;
    this.worn.add(suit);
    this.s.dress(this.def.suits[suit].sleeve);
    this.s.snd.rustle();
    this.note(this.def.suits[suit].worn ?? `Agora és ${this.def.suits[suit].name.toLowerCase()}.`, this.def.suits[suit].worn ? 6 : undefined);
  }
  /** Puts on clothes he has worn before, out of the bag. Says why, if that cannot be done here. */
  change(suit: string): string | void {
    const { player, guards } = this.s;
    if (this.suit === suit) return;
    if (this.hot > 0) return 'Com esta maka toda não há tempo para isso. Despista-os primeiro.';
    if (player.seat || player.free || player.climbing || this.story.job) return 'Tens as mãos ocupadas.';
    if (guards.some((g) => g.alive && !g.hidden && flat(g.pos, player.pos) < 14 && Math.abs(g.pos.y - player.pos.y) < 2.5 && this.s.level.clear(g.head, player.eye))) return 'Aqui estão a ver-te. Procura um canto onde não passe ninguém.';
    this.wear(suit);
  }
  /** Lets go of something heavy. */
  loosen(k: 'tree' | 'logs' | 'load' | 'wagon') { this.s[k]?.release(); }
  release() { this.s.birds?.release(); this.s.snd.locker(); this.goals(true); }
  read(who: string, text: string) { this.jot({ title: who, text }, true); const q = this.s.snd.spoken(text); if (q && text === `«${q.text}»`) { this.says(who, q.who, q.text); return; } this.s.snd.paper(); this.s.hud.note(text, Math.min(12, 3 + text.length * 0.05), who); }
  /** Is the bag at the player's feet? */
  private get bag() { const { player } = this.s; return !!this.sack && !player.seat && !player.free && flat(this.sack.at, player.pos) < 2; }
  /** Puts the guns into a bag and the bag on the ground, or takes it up again. In a hiding place nobody comes across it. */
  stash() {
    const { player, level, snd, guards } = this.s, p = player.pos;
    if (this.bag) return this.unpack();
    if (player.bare || player.seat || player.free || player.hp <= 0 || this.over || this.s.riddle.open) return;
    if (guards.some((g) => g.mood === 'combat')) return this.note('Agora não dá. Estão a disparar!');
    const h = this.def.hides.find((q) => flat({ x: q.at[0], z: q.at[1] }, p) < 2.6), at = h ? V(h.at[0], level.ground(...h.at), h.at[1]) : p.clone().add(V(Math.sin(player.yaw) * 0.55, 0, Math.cos(player.yaw) * 0.55));
    at.y = level.ground(at.x, at.z);
    this.sack = { at, safe: !!h, was: player.disarm(), t: 0 };
    this.s.sack(at);
    snd.rustle();
    this.crimeT = Math.max(this.crimeT, 0.8);
    this.note(h ? `As armas ficaram ${h.label}. Ali ninguém lhes põe a vista em cima.` : 'As armas ficaram no saco. Mas se alguém passar por aqui, topa-as logo.', 5);
  }
  private unpack() { const { player, snd } = this.s; if (!this.sack) return; const { carry, stock } = this.sack.was; player.arm([...new Set([...carry, ...player.carry])], { ...stock, ...Object.fromEntries(player.carry.filter((k) => !carry.includes(k)).map((k) => [k, player.stock[k]])) }); this.sack = null; this.s.sack(null); snd.rack(); }
  /** Into the notebook. */
  jot(c: Clue, quiet = false) {
    if (this.notes.some((n) => n.title === c.title && n.text === c.text)) return;
    this.notes.push(c);
    this.story?.moved();
    if (quiet) return;
    this.s.snd.pencil();
    this.s.hud.note(`Apontado no caderno (N): ${c.title}.`, 3.4);
  }
  // ---- what he has worked out about the locks that want thinking
  knows(f: Fact) { return f.known ? f.known(this) : !!f.told?.some((t) => this.notes.some((n) => n.title === t)); }
  /** The questions of a lock that have come up so far, in their order. */
  asked(l: Lock) { const c = l.case!, has = new Set(c.facts.filter((f) => this.knows(f)).map((f) => f.id)); return c.facts.filter((f) => has.has(f.id) || (f.after ?? []).every((a) => has.has(a))); }
  /** Every lock he has begun to think about, as it stands in the notebook. */
  get cases(): Reasoning[] {
    const bare = this.level.id === 'dificil', s = this.s.secret;
    return (this.def.locks ?? []).filter((l) => l.case && (!l.case.when || l.case.when(this)) && (this.done.has('caso:' + l.id) || this.story.about(l.id) || l.case.facts.some((f) => !f.side && this.knows(f)))).map((l) => {
      const main = l.case!.facts.filter((f) => !f.side);
      return {
        title: l.case!.title, over: this.done.has(l.id), got: main.filter((f) => this.knows(f)).length, all: main.length,
        rows: this.asked(l).map((f) => { const ok = this.knows(f); return { ask: f.ask, ok, side: !!f.side, text: ok ? f.say(s, this) : bare ? '' : `${typeof f.think === 'function' ? f.think(this) : f.think}${f.where && this.done.has('ajuda:' + f.id) ? ` ${f.where}` : ''}` }; }),
      };
    });
  }
  /** Opens it, for good. */
  private undo(l: Lock) {
    const { things } = this.s;
    if (!this.done.has(l.id)) this.stats.codes++;
    this.done.add(l.id);
    if (l.opens) for (const d of things.doors) if (d.data.lock === l.opens) { d.locked = false; d.mine = true; if (!d.want) things.toggle(d); }
    l.run?.(this, true);
    this.goals(true);
  }
  /** Works on a lock. */
  work(id: string) {
    const l = this.def.locks!.find((q) => q.id === id)!, { riddle, snd, player } = this.s;
    if (l.case) this.done.add('caso:' + l.id);
    if (l.card) {
      if (this.has.has(l.card)) { snd.unlock(); this.undo(l); } else { snd.refuse(); this.note((l.shut ?? 'Só abre com um cartão, e tu não o tens.') + (this.bombs > 0 && !l.frail ? ' Em último caso, rebenta isto com uma bomba.' : ''), 7); this.goals(); }
      return;
    }
    const p = l.puzzle!(this.s.secret, this.time);
    if (p.kind === 'word' && l.case?.struck && this.level.trail) p.out = l.case.struck(this.s.secret, this);
    player.vel.set(0, 0, 0);
    const asks = 'about' in p && p.about ? snd.spoken(p.about) : null;
    if (asks) snd.line([asks.who], asks.text);
    riddle.show(p, this.notes, (ok) => { if (ok) return this.undo(l); l.run?.(this, false); this.stats.wrongs++; }, () => { snd.siren(player.eye); this.s.noise(player.pos, 40, false); this.note('O alarme tocou tempo a mais. Vem aí alguém ver.'); l.ring?.(this); }, this.cases);
  }
  /** The hand has it: whatever somebody carried on him. */
  private rob(who: string) { for (const c of this.def.carriers ?? []) if (c.who === who && !this.has.has(c.item) && !(c.when && !c.when(this))) this.give(c.item, c.got); }
  /** A camera has the player in its picture. */
  filmed(at: THREE.Vector3) {
    const to = this.s.guards.filter((g) => (g.role === 'guard' || g.role === 'chief') && g.alive && g.calm && g.range < 40).sort((a, b) => flat(a.pos, at) - flat(b.pos, at)).slice(0, 2);
    // the siren is for thieves: about somebody of the house a guard only comes to ask
    const mild = this.trusted;
    if (!mild) this.s.snd.siren(at, 0.4);
    this.stats.filmed++;
    this.flagged.bump(mild ? 0.05 : 0.12);
    this.note(mild ? 'A câmara viu-te numa sala que não é tua. Vem aí um guarda perguntar. Sai já, e não há maka.' : 'Uma câmara apanhou-te. Vêm aí ver quem és.');
    if (this.shady) this.alarm(at); else for (const g of mild ? to.slice(0, 1) : to) g.warn(at, this.s.world);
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
    if (this.story.laden) { for (const o of things.doors) if (o.k === o.want && !o.locked && !o.want && Math.abs(o.mid.y - player.pos.y) < 1.3 && flat(o.mid, player.pos) < 1.7) out.push(this.door(o)); return [...out, ...this.story.actions()]; }
    out.push(...this.story.actions());
    if (player.climbing || player.vaulting) return [];
    if (this.s.ahead().glass) out.push({ key: 'V', label: 'Partir o vidro', at: V(player.pos.x + Math.sin(player.yaw) * 1.1, 0, player.pos.z + Math.cos(player.yaw) * 1.1), reach: 1.6, plain: true, last: true, run: () => { this.s.elbow(); } });
    for (const c of d.climbs ?? []) for (const [a, b, label] of [[c.top, c.foot, c.down], [c.foot, c.top, c.up]] as const) if (Math.abs(player.pos.y - a[1]) < 1.2) out.push({ key: 'V', label, at: V(...a), reach: 1.5, plain: true, run: () => player.climb(player.pos.clone(), V(...b), c.at[0], c.at[1]) });
    if (this.local) { out.push(...this.local.actions()); if (player.seat) return out; }
    if (this.fence) out.push(...this.fence.actions(this));
    if (this.mexe && !this.carried) out.push(...this.mexe.actions(this));
    const y = (x: number, z: number) => level.base(x, z);
    if (this.carried) {
      const g = this.carried;
      d.hides.forEach((h, i) => { if (this.hides[i] < 2) out.push({ key: 'V', label: `Esconder ${h.label}`, at: V(h.at[0], h.y ?? 0, h.at[1]), reach: 1.8, hold: 0.55, run: () => { this.hides[i]++; this.drop(); g.hide(); snd.locker(); } }); });
      for (const e of d.edges ?? []) if (e.box && player.pos.x > e.box[0] && player.pos.x < e.box[1] && player.pos.z > e.box[2] && player.pos.z < e.box[3]) out.push({ key: 'V', label: e.fate === 'drowned' ? 'Atirar à água' : 'Atirar daqui abaixo', at: player.pos, hold: 0.8, run: () => { this.drop(); g.hide(); if (e.fate === 'drowned') snd.splash(player.pos); } });
      out.push({ key: 'X', label: 'Largar', at: player.pos, run: () => this.drop() });
      return out;
    }
    for (const g of guards) {
      if (g.hidden || Math.abs(g.pos.y - player.pos.y) > 1.6) continue;
      if (g.alive) {
        if (g.bed) { if (g.slept && !g.tied && d.ties?.some((t) => t.who === g.id && t.when(this)) && flat(g.pos, player.pos) < 1.7) out.push({ key: 'V', label: 'Amarrar', at: V(g.pos.x, g.pos.y + 0.2, g.pos.z), reach: 1.75, hold: 3, run: () => this.tie(g) }); continue; }
        if (!g.calm && !(g.mood === 'suspect' && !g.sees) && g.mood !== 'panic' && g.dizzy <= 0) continue;
        // guests, and whoever one works or talks with, are left in peace
        if (g.role === 'civil' && g.mood !== 'panic' && (g.suit === 'cliente' || this.story.job || d.talks?.some((t) => t.who === g.id && (!t.when || t.when(this))))) continue;
        const to = player.pos.clone().sub(g.pos), l = Math.hypot(to.x, to.z), back = (to.x * Math.sin(g.yaw) + to.z * Math.cos(g.yaw)) / (l || 1);
        if (l > 1.45 || back > -0.15 && g.mood !== 'panic' && g.dizzy <= 0) continue;
        const target = g.role === 'target', e = target && g.there ? d.edges?.find((q) => q.tag === g.stop.tag) : undefined;
        if (e) out.push({ key: 'X', label: e.label, at: g.pos, reach: 1.6, run: () => this.take(g, e.fate, 0.55) });
        out.push({ key: 'V', label: 'Agarrar até adormecer', at: g.pos, reach: 1.6, run: () => this.take(g, 'ko', target ? 2.6 : 2.0, 'V') });
      } else if (!this.sunk.has(g)) {
        const at = g.chest, suit = d.suits[g.suit];
        // whatever he carried stays where it fell: no gun and no knife ever comes into these hands
        out.push({ key: 'V', label: 'Arrastar para um esconderijo', at, reach: 1.5, run: () => { this.carried = g; this.rob(g.id); player.free = true; player.load = 1.8; snd.rustle(); } });
        if (!g.tied && d.ties?.some((t) => t.who === g.id && t.when(this)) && !d.carriers?.some((c) => c.who === g.id && !this.has.has(c.item))) out.push({ key: 'X', label: 'Amarrar', at, reach: 1.5, hold: 2, run: () => this.tie(g) });
        else if (suit && !g.stripped && this.suit !== g.suit) out.push({ key: 'X', label: `Vestir: ${suit.name.toLowerCase()}`, at, reach: 1.5, hold: 1.8, run: () => { g.stripped = true; this.rob(g.id); this.burnt.delete(g.suit); this.wear(g.suit); } });
      }
    }
    for (const i of d.items) if (!this.has.has(i.id) && (!i.inside || this.done.has(i.inside)) && !(i.when && !i.when(this))) out.push({ key: 'V', seen: true, label: i.label, at: V(i.at[0], i.y ?? y(...i.at) + (i.inside ? 0.5 : 0.1), i.at[1]), reach: i.inside ? 1.8 : 1.6, hold: 0.15, plain: !i.need, run: () => { this.has.add(i.id); this.from.set(i.id, this.zone.name); if (i.id === 'veneno') this.poison = true; props[i.id].visible = false; snd.paper(); if (i.say) hud.say('Leste', i.say, 7); if (i.got) this.note(i.got); const look = typeof i.look === 'function' ? i.look(this.s.secret) : i.look; if (look) this.note(look, 3 + look.length * 0.05); this.goals(true); } });
    if (this.poison) out.push({ key: 'V', label: `Pôr as gotas em: ${d.cup.label}`, at: V(...d.cup.at), reach: 1.7, hold: 1.1, run: () => { this.poison = false; this.dosed = true; snd.click(0, 3000, 0.3); this.note('Já está. Agora é tchilar e esperar que ele beba.'); } });
    for (const q of this.charges) if (q.t < 0) out.push({ key: 'X', label: 'Desarmar e guardar a bomba', at: q.at, reach: 1.5, hold: 0.8, plain: true, run: () => { this.charges.splice(this.charges.indexOf(q), 1); q.o.gone(); this.bombs++; snd.rustle(); } });
    for (const u of d.uses) {
      if (u.once && this.done.has(u.id) || u.when && !u.when(this) || u.needs && !this.has.has(u.needs)) continue;
      out.push({ key: u.key ?? 'V', label: u.label, at: V(u.at[0], u.y ?? y(...u.at), u.at[1]), reach: u.reach, hold: u.hold, plain: u.plain, run: () => { this.done.add(u.id); u.run(this); this.goals(); } });
    }
    for (const a of this.story.chapter?.hands?.(this) ?? []) if (a) out.push(a);
    for (const c of d.carriers ?? []) if (!this.has.has(c.item)) {
      const g = guards.find((q) => q.id === c.who);
      if (!g || g.away || g.hidden || (c.when && !c.when(this))) continue;
      if (g.alive) { const a = pick(this, { who: c.who, flag: `bolso:${c.item}:${c.who}`, label: c.label, run: (m) => m.give(c.item, c.got) }); if (a) out.push(a); }
      else if (!this.sunk.has(g) && Math.abs(g.pos.y - player.pos.y) < 1.6) { out.unshift({ key: 'X', label: c.label, at: g.chest, reach: 1.5, hold: 0.6, run: () => this.rob(g.id) }); }
    }
    for (const l of d.locks ?? []) if (!this.done.has(l.id) && !(l.when && !l.when(this)) && l.label) out.push({ key: 'V', seen: l.model === 'cofre', label: l.card && this.has.has(l.card) ? 'Passar o cartão' : l.label, at: V(l.at[0], l.y ?? y(...l.at) + (l.model === 'cofre' ? 0.5 : 0), l.at[1]), reach: l.reach ?? (l.model === 'cofre' ? 1.8 : 1.5), hold: l.card && this.has.has(l.card) ? 0.5 : undefined, plain: l.plain, run: () => this.work(l.id) });
    if (d.power.label) out.push({ key: 'V', label: `${level.powered ? d.power.off : d.power.on} ${d.power.label}`, at: V(d.power.at[0], d.power.y, d.power.at[1]), hold: 0.7, plain: true, run: () => this.power(!level.powered) });
    for (const o of things.doors) if (o.k === o.want && Math.abs(o.mid.y - player.pos.y) < 1.3 && flat(o.mid, player.pos) < 1.7) out.push(this.door(o));
    if (this.clear) for (const x of d.exits) if (!x.needs || this.has.has(x.needs)) out.push({ key: 'V', label: x.label, at: V(x.at[0], 0, x.at[1]), reach: 1.9, hold: 1, plain: true, run: () => (this.barred(x) ? this.note(x.watched!, 5) : this.leave()) });
    return out;
  }
  private door(o: Door): Action {
    const { things, snd } = this.s, key = o.data.lock && (this.has.has(o.data.lock) || this.def.items.some((q) => q.opens === o.data.lock && this.has.has(q.id)));
    // where a card is wanted, nobody picks the lock
    const l = o.locked && this.def.locks?.find((q) => q.opens === o.data.lock);
    if (l) return { key: 'V', label: l.card && this.has.has(l.card) ? 'Passar o cartão' : l.label, at: o.mid, reach: l.reach ?? 1.6, plain: l.plain, run: () => this.work(l.id) };
    if (o.locked) return key
      ? { key: 'V', label: 'Abrir com a chave', at: o.mid, reach: 1.6, hold: 0.6, plain: true, run: () => { o.locked = false; o.mine = true; things.toggle(o); } }
      : { key: 'V', label: this.has.has('gazua') ? 'Abrir com a gazua' : 'Forçar a fechadura', at: o.mid, reach: 1.6, hold: this.has.has('gazua') ? 1.3 : 5, run: () => { o.locked = false; o.mine = true; snd.locker(); things.toggle(o); } };
    return { key: 'V', label: o.want ? 'Fechar a porta' : 'Abrir a porta', at: o.mid, reach: 1.6, plain: true, run: () => { o.mine = !o.want; things.toggle(o); } };
  }

  private take(g: Guard, how: Fate, len: number, key?: 'V' | 'X') {
    g.seize();
    this.grab = { g, t: 0, len, how, key, slack: 0, age: 0 };
    const p = this.s.player;
    p.free = p.busy = true;
    if (how === 'drowned' || how === 'fell') this.s.snd.rustle(); else this.s.snd.choke();
  }
  /** The hand goes to what is taken, opened or handed over; not to people one talks to, nor to a car across the road. */
  private reachFor(b: Action) { const p = this.s.player; if (!b.last && b.at !== p.pos && flat(b.at, p.pos) < 1.9) p.grab(b.at.y > p.pos.y + 0.2 ? b.at : b.at.clone().setY(p.pos.y + 0.9)); }
  /** A rope round arms and chest. Nobody comes to harm, and nobody who finds him has to raise the alarm: he sleeps, or keeps quiet. */
  private tie(g: Guard) {
    g.tied = true; g.slept = false; this.s.snd.rustle(); this.rob(g.id);
    const a = g.joint('chest', 0.04), up = g.joint('chest', 0.2).sub(a).normalize(), bone = g.rig.bones.chest, m = new THREE.MeshLambertMaterial({ color: 0x6d5838 }), ring = new THREE.TorusGeometry(0.22, 0.011, 5, 22), side = g.joint('armL').sub(g.joint('armR')), turned = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side.addScaledVector(up, -side.dot(up)).normalize(), up.clone().cross(side).normalize(), up));
    for (const h of [-0.10, -0.03, 0.04]) { const o = new THREE.Mesh(ring, m); o.name = 'kit'; o.position.copy(a).addScaledVector(up, h); o.quaternion.copy(turned); o.scale.set(1.1, 0.64, 1); this.s.level.group.add(o); o.updateMatrixWorld(true); bone.updateWorldMatrix(true, false); bone.attach(o); }
    this.flag('amarrado:' + g.id);
    this.note(`${g.name || 'O homem'} está amarrado e bem. Só o soltam quando já cá não estiveres.`, 6);
  }
  /** Something that takes exactly so long, with a clock on the screen: seconds of the game, no more and no less. */
  private count: { left: number; all: number; text: string; go: boolean; run: () => void } | null = null;
  countdown(s: number, text: string, run: () => void, go = false) { this.count = { left: s, all: s, text, go, run }; }
  uncount() { this.count = null; this.s.hud.timer(null); }
  /** Seconds that are left on that clock. */
  get counted() { return this.count ? Math.ceil(this.count.left) : 0; }
  /** The telephone goes back into the pocket. */
  hang: () => void = () => {};
  /** Imbondeiro is on the telephone: it rings once or twice, and then he speaks. Without a word, he hangs up. */
  phone: (lines: string[], then?: () => void, last?: () => void) => void = (l, then, last) => { for (const text of l) this.tellMe({ who: 'Imbondeiro', text }, true, 1); then?.(); last?.(); };
  private drop() { if (!this.carried) return; this.carried.carry(null); this.carried = null; const p = this.s.player; p.free = false; p.load = 0; p.reach = null; }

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

  private wet = false;
  private darkT = 0;
  /** Seconds for which the cameras show nothing but dust. */
  dazed = 0;
  /** Where something has just gone off; whoever is found there did it. */
  private scene: { at: THREE.Vector3; t: number } | null = null;
  /**
   * A charge goes off. Nearly everybody who is not looking for the player runs there and stays for a while: that is what it is for.
   * Those in `keep` stay where they are. Returns how many went.
   */
  blast(at: THREE.Vector3, stay: number, keep: string[] = [], lure = false) {
    const { guards, level, targets } = this.s;
    this.s.blast(at);
    this.scene = { at: at.clone(), t: lure ? 9 : 26 };
    this.dazed = 100;
    this.local?.loud?.(at);
    // people who only happened to stand there run for the nearest guard
    for (const g of guards) if (g.role === 'civil' && g.alive && g.calm && flat(g.pos, at) < 20 && Math.abs(g.pos.y - at.y) < 4) this.later(0.6, () => g.fright(at, this.s.world));
    if (!lure && !targets[0].away && targets[0].alive) { this.alarm(at); return 0; }
    const men = guards.filter((g) => (g.role === 'guard' || g.role === 'chief') && g.alive && g.calm && g.range < 40 && flat(g.pos, at) < 95 && !keep.includes(g.id));
    men.forEach((g, i) => this.later(0.5 + i * 0.22, () => {
      if (!g.calm) return;
      if (i === 0 || i === 3) this.s.bark(g, 'huh', true);
      const a = i * 2.4, r = 2.6 + (i % 4) * 1.3, p = V(at.x + Math.cos(a) * r, 0, at.z + Math.sin(a) * r);
      g.rush(level.blocked(p.x, p.z, 0.35) ? at : p, stay + (i % 4) * 3, level);
    }));
    return men.length;
  }
  // ---- the bomb, for when nothing else helps
  /** How many he can still put together; how far he has got with this one; and the one that is ticking. */
  bombs = 10;
  private build = 0;
  /** Those that lie there and wait for his button, and those that are about to go off. */
  charges: { at: THREE.Vector3; o: Armed; /** What it stands beside. */ by: string; t: number }[] = [];
  /** How long he has held the button down. */
  private thumb = 0;
  /** A door that is shut, that no riddle belongs to, and that a bomb would open. */
  private barred_(at: THREE.Vector3, r: number) { return this.s.things.doors.filter((o) => o.locked && !this.def.locks?.some((l) => l.opens && l.opens === o.data.lock) && Math.abs(o.mid.y - at.y - 1) < 2 && flat(o.mid, at) < r); }
  /** Safes and other locks that want a card, and that a bomb opens just as well. */
  private strong_(at: THREE.Vector3, r: number) { return (this.def.locks ?? []).filter((l) => l.card && !l.frail && !this.done.has(l.id) && !(l.when && !l.when(this)) && Math.hypot(l.at[0] - at.x, l.at[1] - at.z) < r && Math.abs((l.y ?? this.s.level.base(...l.at)) - at.y) < 2.4 && this.bare(l, at)); }
  /** No wall between a safe and whoever stands here. */
  private bare(l: { model?: string; at: [number, number] }, at: THREE.Vector3) { const x = l.at[0] - at.x, z = l.at[1] - at.z, n = Math.hypot(x, z); return l.model !== 'cofre' || n < 0.5 || !this.s.level.raycast(V(at.x, at.y + 1.5, at.z), V(x / n, 0, z / n), n - 0.2); }
  /** How far the nearest of them is from him. */
  get gap() { return Math.min(Infinity, ...this.charges.map((q) => q.at.distanceTo(this.s.player.pos))); }
  /** Sends one of them up, or all. */
  detonate(one?: number) {
    let n = 0;
    this.charges.forEach((q, i) => { if ((one === undefined || one === i) && q.t < 0) q.t = 0.5 + 0.45 * n++; });
    if (n) this.s.snd.tick();
  }
  /** One goes off: what is shut beside it stands open, and everybody has heard it. */
  private burst(at: THREE.Vector3) {
    this.fence?.blow(at, this);
    const doors = this.barred_(at, 4.5), locks = this.strong_(at, 2.8);
    this.blast(at.clone().setY(at.y + 0.3), 16, [], true);
    for (const o of doors) { o.locked = false; o.mine = true; if (!o.want) this.s.things.toggle(o); }
    for (const l of locks) { this.done.add(l.id); this.done.add('rebentado:' + l.id); this.stats.alarms++; this.undo(l); }
    const safe = locks.find((l) => l.model === 'cofre');
    this.note(safe ? 'O cofre rebentou e está aberto. Leva o que tem lá dentro, depressa: toda a gente ouviu.' : locks.length ? 'A fechadura foi-se, e está aberto. Despacha-te: toda a gente ouviu.' : doors.length ? 'A porta foi-se. Mas toda a gente ouviu: despacha-te.' : 'Toda a gente ouviu. Vêm todos ver, e o resto fica sem ninguém.', 6);
    this.goals(true);
  }
  /** Holding the key puts it together piece by piece, standing still. Returns what has to be said about it on the screen. */
  private bomb(dt: number, held: boolean): Prompt | null {
    const { player: p, snd, level } = this.s;
    for (const q of [...this.charges]) if (q.t >= 0) {
      const was = Math.floor(q.t / 0.13);
      if ((q.t -= dt) > 0) { if (Math.floor(q.t / 0.13) !== was) snd.tick(); continue; }
      this.charges.splice(this.charges.indexOf(q), 1);
      q.o.gone();
      this.burst(q.at);
    } else q.o.blink(this.time % 1.2 < 0.15);
    const can = this.bombs > 0 && !this.over && !p.seat && !p.free && !p.climbing && !p.load && !p.aloft && p.hp > 0 && !this.grab && !this.carried && !this.story.job && !this.story.talking && !this.s.riddle.open;
    if (!can || !held || p.speed > 0.6) {
      this.build = 0;
      if (!can || this.gap < 3.2) return null;
      const safe = this.strong_(p.pos, 2.4)[0];
      return safe ? { key: 'B', label: safe.model === 'cofre' ? 'Pôr uma bomba no cofre (segura)' : 'Pôr uma bomba na fechadura (segura)', k: 0 } : this.hot > 0 || this.barred_(p.pos, 2.2).length ? { key: 'B', label: 'Montar a bomba (segura)', k: 0 } : null;
    }
    if (this.build < 0) return null;
    const step = Math.floor(this.build);
    this.build += dt;
    this.crimeT = Math.max(this.crimeT, 0.3);
    if (Math.floor(this.build) !== step || this.build === dt) { snd.rustle(); snd.click(0.1, 2400, 0.3); }
    if (this.build < 3) return { key: 'B', label: ['Pôr a caixa no chão', 'Ligar os fios', 'Acertar o comando'][Math.floor(this.build)] + ` (${Math.floor(this.build) + 1} de 3)`, k: this.build % 1 };
    // a finger that stays down does not begin with the next one
    this.build = -1e9;
    this.bombs--;
    const at = p.pos.clone().add(V(Math.sin(p.yaw) * 0.55, 0, Math.cos(p.yaw) * 0.55));
    if (level.blocked(at.x, at.z, 0.12)) at.copy(p.pos);
    at.y = p.pos.y;
    const lock = this.strong_(at, 2.8)[0], door = this.barred_(at, 4.5)[0];
    this.charges.push({ at, o: this.s.plant(at), by: lock ? lock.mark ?? 'Fechadura' : door ? 'Porta trancada' : this.zone.name, t: -1 });
    snd.beep();
    this.note('Bomba armada. Não rebenta sozinha: afasta-te uns 12 metros e rebenta-a quando quiseres, com o botão do inventário' + (this.s.touch?.() ? ' ou com «Rebentar».' : ' ou segurando K.'), 8);
    return null;
  }
  /** The button in his hand: held for a moment, so that nobody leans on it by chance. */
  private button(dt: number, held: boolean): Prompt | null {
    if (!this.charges.some((q) => q.t < 0) || this.over || this.s.riddle.open || this.story.talking || this.s.player.hp <= 0) { this.thumb = 0; return null; }
    this.thumb = held ? this.thumb + dt : 0;
    if (this.thumb >= 0.7) { this.thumb = -1e9; this.detonate(); return null; }
    const d = this.gap;
    return { key: 'K', label: `Rebentar ${this.charges.length > 1 ? `as ${this.charges.length} bombas` : 'a bomba'} (segura)${d < 10 ? `. Estás perto demais: ${Math.round(d)} m` : ''}`, k: Math.max(0, this.thumb) / 0.7 };
  }
  /** An explosion cannot be explained away. */
  boom(p: THREE.Vector3) { this.alarm(p); }
  /** Marks what is around, and moves on to the next way of doing it. */
  scan() {
    if (this.def.acts && !(this.story.last && this.level.ways && this.story.chapter.tasks.every((t) => t.extra || t.done(this)))) { if (!this.level.scan) return this.note('Aqui estás por tua conta, mano. Tens o mapa (M) e o caderno (N).'); this.scanT = this.level.trail ? 20 : 9; if (!this.story.tip()) this.note('Não há mais pistas para este mambo. Vê o caderno (N) e o mapa (M).'); this.goals(true); return; }
    if (this.level.ways && this.target.alive) this.way = (this.way + 1) % this.def.ways.length;
    if (!this.level.scan || this.scanWait > 0) return;
    this.scanT = this.level.trail ? 20 : 9;
    this.scanWait = this.level.marks ? 0 : 12;
    this.s.snd.tick();
    this.goals(true);
  }

  /** Nobody waves a stranger through while the whole place is looking for him. */
  private barred(x: { watched?: string; friend?: string }) { return !!x.watched && !(x.friend && this.done.has(x.friend)) && (this.hot > 0 || this.shady); }
  leave() {
    if (!this.def.talk) return this.end(true, this.def.title, this.def.won);
    // it ends by what he carries away: the man's own papers, his voice, or nothing but a name
    const e = this.has.has('pasta') ? 'corte' : this.has.has('gravacao') ? 'verdade' : 'ordem';
    this.end(true, ENDINGS[e].title, ENDINGS[e].text, e);
  }
  end(won: boolean, title: string, text: string[], ending?: string) {
    if (this.over) return;
    this.over = true;
    this.drop();
    const s = this.stats, t = this.target, mercy = !!this.def.mercy && !this.def.talk;
    const checks = [
      { text: 'Ninguém te topou', ok: s.seen === 0 },
      { text: 'Não puseste as mãos em ninguém', ok: this.clean },
      { text: 'Ninguém encontrado a dormir', ok: s.found === 0 },
      { text: 'Nem um alarme', ok: s.alarms === 0 },
    ];
    const stars = won ? 1 + checks.filter((c) => c.ok).length : 0;
    const extra = [...(this.def.extra ?? []).map((e) => ({ text: e.text, ok: e.done(this) })), { text: 'Sem trocar de roupa', ok: this.worn.size === 0 }];
    if (won) text = [...text, `Bandeira: o máximo que deste foi ${Math.round(this.flagged.top * 100)}%.`, ...(this.def.epilogue ?? []).filter((e) => e.when(this)).map((e) => e.text)];
    this.s.finish({ won, title, text, stars, rank: won ? ['', 'Trapalhão', 'Barulhento', 'Competente', 'Profissional', 'Palanca Negra'][stars] : 'Falhaste', checks, extra: won ? extra : undefined, way: won && !t.alive && !mercy ? HOW[t.fate] : undefined, time: this.time, ending });
  }

  /** Where the marker of a step points. */
  spot(id: string): { p: THREE.Vector3; text: string } | null {
    const d = this.def, y = (x: number, z: number) => this.s.level.base(x, z);
    if (id === 'copo') return { p: V(...d.cup.at), text: d.cup.label };
    const own = this.local?.place?.(id);
    if (own) return { p: own, text: '' };
    const l = d.locks?.find((q) => q.id === id);
    if (l) return this.done.has(id) ? null : { p: V(l.at[0], (l.y ?? y(...l.at)) + 0.5, l.at[1]), text: l.mark ?? l.label };
    const i = d.items.find((q) => q.id === id);
    if (i?.inside && !this.done.has(i.inside)) return this.spot(i.inside);
    if (i) return this.has.has(id) ? null : { p: V(i.at[0], (i.y ?? y(...i.at)) + 0.15, i.at[1]), text: i.label.replace(/^Levar (a |o )?/, '') };
    const u = d.uses.find((q) => q.id === id);
    return u && !(u.once && this.done.has(id)) ? { p: V(u.at[0], (u.y ?? y(...u.at) + 1.1), u.at[1]), text: u.mark ?? u.label } : null;
  }

  /** For how long he has been running before the eyes of guards; it wears off when he walks again. */
  haste = 0;
  private told = -99;
  /** Whoever runs past several guards is looked at, then followed, then stopped. */
  private hurry(dt: number) {
    const { player: p, guards, level, world } = this.s, fast = p.speed > 3.3 && !p.seat && !this.over && p.hp > 0 && !this.story.job;
    if (!fast) { this.haste = Math.max(0, this.haste - dt * 0.55); return; }
    const men = guards.filter((g) => g.alive && !g.hidden && (g.role === 'guard' || g.role === 'chief') && Math.abs(g.pos.y - p.pos.y) < 4 && flat(g.pos, p.pos) < (this.welcome ? 13 : 20)), strict = !this.welcome;
    if (!men.length || (men.length < 2 && !strict)) { this.haste = Math.max(0, this.haste - dt * 0.55); return; }
    const near = men.filter((g) => { const d = flat(g.pos, p.pos); return d < 8 || level.clear(g.head, p.eye); }), was = this.haste;
    if (near.length) this.haste = Math.min(4, this.haste + dt * (0.19 + 0.05 * near.length) * (strict ? 2 : 1));
    // first a word in the ear, if there is somebody to say it
    if (this.haste > 0.45 && this.time - this.told > 40) { this.told = this.time; this.guide.tell('loud'); }
    // then the nearest one wants to know what the hurry is about, even if he has only heard it
    for (const k of [1.4, 2.8]) if (was <= k && this.haste > k) for (const g of near.sort((a, b) => flat(a.pos, p.pos) - flat(b.pos, p.pos)).slice(0, k > 2 ? 3 : 1)) if (g.calm || g.mood === 'suspect') g.hear(p.pos, false, world);
  }
  /** Keys held down this frame. */
  update(dt: number, keys: { V: boolean; X: boolean; B: boolean; K: boolean }, cam: THREE.PerspectiveCamera) {
    const { player, guards, targets, level, props, hud, snd, world } = this.s, d = this.def;
    if (!this.over) this.time += dt;
    this.clock(dt);
    if (this.scene && (this.scene.t -= dt) <= 0) this.scene = null;
    this.dazed -= dt;
    this.flagged.update(dt); this.stats.bandeira = this.flagged.k; this.stats.pico = this.flagged.top;
    // ---- out of the river: whoever drips is looked at twice
    const wet = player.soaked > 0 && player.soaked < 79;
    if (wet !== this.wet) { this.wet = wet; this.note(wet ? 'Estás a pingar. Enquanto a roupa não secar, dás bandeira.' : 'A roupa já secou.', wet ? 6 : 3); if (wet) snd.splash(player.pos); }
    this.shotT += dt;
    this.crimeT -= dt;
    for (const q of [...this.due]) if ((q.t -= dt) <= 0) { this.due.splice(this.due.indexOf(q), 1); q.run(); }
    { const c = this.count; if (c && this.over) this.uncount(); else if (c) { c.left -= dt; if (c.left <= 0) { this.uncount(); c.run(); } else hud.timer(c.text, c.left, c.left / c.all, c.go); } }
    this.scanT -= dt;
    this.scanWait -= dt;
    this.hurry(dt);
    for (const i of d.items) if (i.when) props[i.id].visible = !this.has.has(i.id) && i.when(this);
    this.zone = this.zoneAt(player.pos);

    // ---- the action closest to where the player looks
    const fwd = V(Math.sin(player.yaw), 0, Math.cos(player.yaw)), best: Partial<Record<'V' | 'X', { a: Action; s: number }>> = {};
    const low = level.cellars.length > 0 && !!level.under(player.pos.x, player.pos.z, player.pos.y + 0.1);
    if (!this.over) for (const a of this.actions()) {
      const x = a.at.x - player.pos.x, z = a.at.z - player.pos.z, l = Math.hypot(x, z), dot = l < 0.35 ? 0.6 : (x * fwd.x + z * fwd.z) / l;
      if (l > (a.reach ?? 1.4) || dot < 0.35) continue;
      // nothing reaches through a deck
      if (level.data.torre && (Math.abs(a.at.y - player.pos.y) > 2.7 || (a.seen && a.at.y < player.pos.y - 1)) && (level.storey > 0 || level.inTower(a.at.x, a.at.z))) continue;
      if (low !== (level.cellars.length > 0 && !!level.under(a.at.x, a.at.z, a.at.y))) continue;
      // what is looked at counts for more than what is closest
      const s = l * 0.75 - dot * 2 + (a.last ? 0.7 : 0);
      if (best[a.key] && s >= best[a.key]!.s) continue;
      // and nothing through a wall
      if (a.seen && l > 0.5 && level.raycast(player.eye, V(x / l, 0, z / l), l - 0.2)) continue;
      best[a.key] = { a, s };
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
          if (q >= 1) { this.down[k] = true; held = ''; this.reachFor(b); b.run(); }
        }
      } else if (hit) { this.down[k] = true; this.rep[k] = 0.42; this.reachFor(b); b.run(); } else if (now && b.again && this.rep[k] > 0 && (this.rep[k] -= dt) <= 0) { this.rep[k] = b.again; b.run(); }
      if (!now) this.rep[k] = 0;
      show.push({ key: k, label: b.label, k: Math.min(1, q) });
      if (now) this.down[k] = true;
    }
    if (!held) this.hold = { id: '', t: 0, plain: false };
    player.busy = !!this.grab || this.hold.t > 0 || this.s.riddle.open;
    if (!this.over) { this.checks.update(dt); this.story.update(dt); this.wits.update(dt); this.guide.update(dt); }
    this.local?.update(dt);
    this.fence?.update(dt, this);
    this.mexe?.update(dt);
    // on board nothing is ever quite level
    { const w = d.sway, q = player.pos, on = !!w && q.x > w.box[0] && q.x < w.box[1] && q.z > w.box[2] && q.z < w.box[3] && (q.y > w.y || q.y < -1); player.sea += ((on ? 1 : 0) - player.sea) * Math.min(1, dt * 1.5); }
    if (this.sack && !this.sack.safe && (this.sack.t += dt) > 0.5) {
      this.sack.t = 0;
      const at = this.sack.at, g = guards.find((q) => q.alive && q.role !== 'civil' && q.role !== 'target' && q.mood !== 'combat' && flat(q.pos, at) < 6.5 && Math.abs(q.pos.y - at.y) < 2 && Math.cos(Math.atan2(at.x - q.pos.x, at.z - q.pos.z) - q.yaw) > 0.3 && level.clear(q.head, at.clone().setY(at.y + 0.35)));
      if (g && this.s.world.veil(g.head, at.clone().setY(at.y + 0.3)) > 0.35) { this.s.bark(g, 'sack', true); this.sack = null; this.s.sack(null, true); for (const q of guards) if (q.role === 'guard' && q.calm && flat(q.pos, at) < 34) q.warn(at, world); this.note('Deram com o saco. Ficaste sem as armas.', 5); }
    }
    // whoever has something to say says it when the player comes by, not only on arriving
    if ((this.earT -= dt) < 0) { this.earT = 0.5; if (!hud.speaking && !this.s.riddle.open) for (const g of guards) if (g.alive && g.calm && g.there && g.stop.say && flat(g.pos, player.pos) < (player.seat ? 9 : 6.5) && Math.abs(g.pos.y - player.pos.y) < 2.5) { this.arrive(g, g.stop); break; } }
    for (const id in this.s.safes) { const q = this.s.safes[id]; if (this.done.has(id) && q.k < 1) { const torn = this.done.has('rebentado:' + id); q.k = Math.min(1, q.k + dt * (torn ? 7 : 0.9)); q.lamp.color.setHex(torn ? 0x140504 : 0x35e06a); if (q.door) { q.door.rotation.y = (torn ? -2.35 : -1.9) * q.k * q.k * (3 - 2 * q.k); if (torn) { q.door.rotation.z = -0.13 * q.k; q.door.position.y = 0.012 * q.k; } } } }
    if (this.s.riddle.open && (player.hp <= 0 || guards.some((g) => g.mood === 'combat' && flat(g.pos, player.pos) < 40))) this.s.riddle.close();
    { const q = this.checks.prompt(); if (q) show.unshift(q); }
    for (const q of [this.bomb(dt, keys.B), this.button(dt, keys.K)]) if (q) show.push(q);
    if (this.grab?.key) show.unshift({ key: this.grab.key, label: 'Aguenta, não largues', k: Math.min(1, this.grab.t / this.grab.len) });
    if (this.bag) show.push({ key: 'B', label: 'Apanhar as armas', k: 0 });
    { const a = this.s.ahead(); if (a.over && !player.seat && !this.s.riddle.open && !this.story.talking) show.push({ key: 'Espaço', label: a.glass ? 'Atirar-te pela janela' : 'Saltar por cima', k: 0 }); }
    hud.prompts(show);

    // ---- an arm around the neck
    if (this.grab) {
      const { g, how, len, key } = this.grab, f = V(Math.sin(g.yaw), 0, Math.cos(g.yaw)), left = V(f.z, 0, -f.x), tight = !key || keys[key] || (this.grab.age += dt) < 0.35;
      this.grab.slack = tight ? 0 : this.grab.slack + dt;
      const t = (this.grab.t = Math.max(0, this.grab.t + (tight ? dt : -dt * 0.8)));
      // whoever lets go has a man in front of him who knows everything
      if (key && this.grab.slack > 0.7) {
        this.grab = null;
        player.free = false;
        player.reach = null;
        g.mood = 'patrol';
        g.wind = Math.min(g.wind, 60);
        this.crimeT = 2;
        g.alert(world, 0.7);
        this.note('Soltou-se! Não largues a tecla a meio.');
        return;
      }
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
        player.reach = { L: g.joint('armL'), R: g.joint('armR'), how: 'box' };
        if (player.speed > 0.3 && (this.scrapeT -= dt) < 0) { this.scrapeT = 0.62; snd.scrape(); }
      }
    }
    // ---- bodies in the water sink; and where there is none, whoever fell far below the place where he stood is gone
    for (const g of guards) if (!g.alive && !g.hidden && (this.sunk.has(g) || g.chest.y < (level.data.water ?? (level.big ? g.pos.y - 6 : -0.1)) - 0.15)) {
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
    if (T.sick > 3 && !this.said.has('tosse')) { this.said.add('tosse'); snd.cough(T.head); }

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

    // ---- some things do not go on without light
    if (level.powered) this.darkT = 0; else if (d.dark && this.flick <= 0 && (this.darkT += dt) > d.dark.after) { this.darkT = -1e9; d.dark.run(this); }
    // ---- someone goes to see about the lights
    if (!level.powered && this.flick <= 0 && !d.power.left) {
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
    if (!this.over && T.escaped && T.alive && !(d.talk && this.settled)) this.end(false, 'O alvo fugiu', [`${T.name} chegou ao carro e bazou. Amanhã já está longe, e sabe que andam atrás dele.`, 'Se te toparem, corta-lhe o caminho antes que o tempo acabe.']);

    // ---- two people talking, if somebody listens
    const talk = d.talk;
    if (talk && !this.has.has(talk.proof!)) {
      const B = targets[1], on = T.alive && B.alive && T.calm && B.calm && T.there && T.stop.tag === talk.tag && flat(T.pos, player.pos) < talk.near;
      if (on && this.talked < talk.lines.length && (this.talkT -= dt) <= 0 && !hud.speaking) {
        const l = talk.lines[this.talked++];
        this.talkT = 0.4;
        const who = l.who === 'A visita' ? B : T;
        hud.say(l.who, l.text, l.s, false, () => snd.line([l.who === 'A visita' ? 'controlo' : T.voice], l.text, { p: who.head, gain: 1.25, wall: !level.clear(player.eye, who.head) }));
        if (this.talked === talk.lines.length) { this.has.add(talk.proof!); this.goals(true); hud.say('', 'Ficou tudo gravado. T. V. é o Tomás Varela, e o Tomás Varela é o Imbondeiro.', 6); }
      }
    }

    // ---- first look at the target
    if (!this.confirmed && T.alive && !this.hidden) {
      const e = T.head, to = e.clone().sub(player.eye), l = to.length(), c = V(0, 0, -1).applyQuaternion(cam.quaternion);
      if (l < (player.scoped ? 90 : 30) && to.divideScalar(l).dot(c) > 0.93 && level.clear(player.eye, e) && (this.s.world.veil(player.eye, e) > 0.3)) this.confirmT += dt; else this.confirmT = 0;
      if (this.confirmT > 0.8) { this.confirmed = true; snd.tick(); hud.stamp(d.mercy?.seen ?? (d.mercy ? `É ele: ${T.name}` : `Alvo confirmado: ${T.name}`)); }
    }

    // ---- what the camera shows
    const warned = guards.some((g) => g.mood === 'escort'), look = guards.some((g) => g.alive && g.mood === 'suspect' && g.role !== 'target');
    const st = this.leaving >= 0 && T.alive ? (T.fleeing ? 'O ALVO ESTÁ A FUGIR' : `O ALVO SAI EM ${Math.ceil(this.leaving)} S`) : this.hot > 0 ? 'ALARME' : warned ? 'MANDARAM-TE SAIR' : look ? 'ANDAM À TUA PROCURA' : '';
    hud.status(this.over ? '' : st, this.hot > 0 || warned);
    const bad = this.burnt.has(this.suit) || this.crime || this.gun, calm = this.welcome;
    hud.badge(this.over ? null : { suit: d.suits[this.suit].name, zone: this.zone.name, state: calm && !bad ? 'ok' : !calm && this.zone.grave && !this.trusted || this.burnt.has(this.suit) || this.crime ? 'bad' : 'warn', text: this.burnt.has(this.suit) ? 'Já toparam esta roupa' : this.crime ? 'Se te toparem, atacam' : this.gun ? 'Arma à vista' : calm ? 'Aqui estás à vontade' : this.trusted ? 'Não é a tua zona: se te virem, mandam-te sair' : this.zone.grave ? 'Proibido: atacam à vista' : 'Aqui não és bem-vindo' });
    const way = this.level.ways && this.way >= 0 && T.alive ? d.ways[this.way] : null, step = way?.steps.find((s) => !s.done(this));
    const tip = way && step && this.scanT > -30 ? `${way.title}: ${this.level.steps ? step.text : way.about}` : '';
    if (tip !== this.shown) { this.shown = tip; hud.tip(tip); }
    // one thing at a time: whom he has to see now, or where he has to go. Everything else he finds in his notebook
    const m: Mark[] = [];
    const sea = !this.over && this.local?.moving && this.local.marks ? this.local : null;
    this.now = this.over ? '' : sea?.now ?? (this.story.job ? this.story.goals()[0]?.text ?? '' : this.story.next.text || this.rest());
    { const g = level.data.lift && !this.over && !this.story.job ? this.goal() : null; if (g && level.inTower(g.p.x, g.p.z)) { const n = level.floorOf(g.p.y - 0.25), name = n < 2 ? 'no rés do chão' : `no ${n - 1}.º andar`; if (this.apart_(g.p) && !this.now.includes(name.slice(3))) this.now = `${this.now.replace(/\.$/, '')}: ${name}`; } }
    hud.doing = this.now;
    if (!this.over && !(this.hot > 0 && this.clear)) {
      const one = this.goal();
      if (sea) m.push(...sea.marks!); else if (one && d.stairs && !sea && this.apart_(one.p)) { const w = d.stairs(this, level.storey, level.inTower(one.p.x, one.p.z) ? level.floorOf(one.p.y - 0.25) : -1); m.push(w ? { p: V(...w.at), text: w.text, kind: 'task', icon: 'escada' } : one); } else if (one) m.push(this.ladder(one) ?? (this.level.scan && one.kind === 'task' && !this.story.job ? this.entry(one, dt) : one));
    } else if (!this.over && this.clear) { const x = this.out(); if (x) m.push(x); }
    if (!this.over && this.carried) { const h = d.hides.map((q) => ({ q, l: flat({ x: q.at[0], z: q.at[1] }, player.pos) })).filter((q) => q.l < 30).sort((a, b) => a.l - b.l)[0]?.q; if (h) m.splice(0, 9, { p: V(h.at[0], (h.y ?? level.ground(...h.at)) + 1.1, h.at[1]), text: 'Esconder ' + h.label, kind: 'thing' }); }
    // what a job is about: tables that have ordered, boxes to carry
    if (!this.over && this.story.job) m.splice(0, 9, ...this.story.marks());
    this.marks = m;
    // through the goggles: how far away each of the guards is
    const eyes: Mark[] = [];
    if (!this.over && this.s.goggles?.()) {
      const all = guards.filter((g) => !g.hidden && !g.away && g.role !== 'civil' && flat(g.pos, player.pos) < REACH).sort((a, b) => flat(a.pos, player.pos) - flat(b.pos, player.pos));
      for (const g of all.slice(0, 9)) eyes.push({ p: V(g.pos.x, g.alive ? g.pos.y + 2.05 : g.chest.y + 0.4, g.pos.z), text: g.alive ? (g.role === 'target' ? g.name : '') : 'a dormir', kind: 'heat' });
      hud.heat(all.filter((g) => g.alive && g.role !== 'target').length, guards.filter((g) => !g.hidden && !g.away && g.alive && g.role === 'civil' && flat(g.pos, player.pos) < REACH).length);
    } else hud.heat(null);
    this.onward(m[0], !!sea);
    if (this.waypoint && !this.over) {
      const w = this.waypoint;
      if (flat(w, player.pos) < 2.5) { this.waypoint = null; snd.tick(); } else hud.marks([...m, ...eyes, { p: V(w.x, level.ground(w.x, w.z) + 1.8, w.z), text: 'A tua marca', kind: 'way' }], cam);
    } else hud.marks(eyes.length ? [...m, ...eyes] : m, cam);
  }
}
