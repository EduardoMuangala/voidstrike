import { icon } from './touch';
import * as THREE from 'three';
import { ICONS } from './chart';

export interface Prompt { key: string; label: string; /** 0..1 while the key is held. */ k: number }
export interface Goal { text: string; done: boolean; extra?: boolean; /** A question that belongs to the task above it. */ sub?: boolean }
export interface Mark {
  p: THREE.Vector3;
  text: string;
  /** `told`: somebody spoke of it. `order`: a table wants something. `tap`: where that is to be had. */
  kind: 'target' | 'thing' | 'exit' | 'task' | 'way' | 'told' | 'order' | 'tap' | 'heat';
  /** The picture on the pin, see ICONS in chart.ts. */
  icon?: string;
  /** What is wanted there: colour and how many. */
  list?: [string, number][];
  /** What is left of somebody's patience, 0..1. */
  k?: number;
  /** He has only just heard of it. */
  fresh?: boolean;
}
/** What is on the tray: colour, how many, what it is called; and how close it is to a spill. */
export interface Tray { list: [string, number, string][]; n: number; room: number; risk: number; /** What the cart still holds, while it is at hand. */ cart?: [string, number, string][] }

/** Starts a recording: how many seconds it takes, 0 when there is none, and its words in the language in which it is heard. */
export type Play = () => [number, string];
interface Said_ { who: string; text: string; s: number; play?: Play; keep: number }

const el = (cls: string, to: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };
const set = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
const show = (e: HTMLElement, on: boolean) => { if (e.hidden === on) e.hidden = !on; };

/** What the camera writes over the picture. */
export class Hud {
  root = el('hud', document.body);
  subtitles = true;
  private rec: HTMLElement;
  private now: HTMLElement;
  private tr = el('osd tr', this.root);
  private br = el('osd br', this.root);
  private fps_ = el('osd bl', this.root);
  private msg = el('msg', this.root);
  private who: HTMLElement;
  private line: HTMLElement;
  private keys_ = el('keys', this.root);
  private goals_ = el('goals', this.root);
  private route = el('route', this.root);
  private me_ = el('me', this.root);
  private meT = 0;
  private state = el('state', this.root);
  private eye = el('eye', this.root);
  private marks_ = el('marks', this.root);
  private tray_ = el('tray', this.root);
  private dot_ = el('dot', this.root);
  private bomb = el('bomb', this.root);
  private air = el('air', this.root);
  private stamp_ = el('stamp', this.root);
  private feat_ = el('feat', this.root);
  private dock_ = el('keybar', this.root);
  private dockSig = '';
  private tip_ = el('tip', this.root);
  private badge_ = el('badge', this.root);
  private purse_ = el('purse', this.root);
  private kept_ = el('kept', this.root);
  private keptT = 0;
  private purseT = 0;
  private stampT = 0;
  private featT = 0;
  /** What the new part asks for is shown when the praise for the last one is over. */
  private after = false;
  private badgeSig = '';
  private pool: HTMLElement[] = [];
  private queue: Said_[] = [];
  private toast = el('toast', this.root);
  private left = 0;
  private goalT = 0;
  private osdT = 0;
  private sig = '';

  constructor() {
    const tl = el('osd tl', this.root);
    this.rec = el('rec', tl, 'span');
    tl.append('REC\n');
    this.now = el('', tl, 'span');
    this.msg.setAttribute('role', 'status');
    this.who = el('who', this.msg, 'b');
    this.line = el('', this.msg, 'span');
    el('', this.eye, 'i');
    el('', this.bomb, 'i').textContent = 'GRANADA';
    this.badge_.innerHTML = '<i></i><b></b><span></span><small></small>';
    this.tray_.hidden = this.dot_.hidden = this.bomb.hidden = this.air.hidden = this.tip_.hidden = this.badge_.hidden = true;
    this.fps_.hidden = true;
    this.root.hidden = true;
    addEventListener('resize', () => this.fit());
    this.fit();
  }

  /** Puts what is said about keys into other words, where there are none. */
  words = (t: string) => t;
  /** Queues a line; `play` starts its recording and says how long that is. `now` takes the word from whoever has it. `keep`: worth hearing to the end, so that whoever was
   *  interrupted begins again as soon as nobody is in a conversation any more. */
  say(who: string, text: string, s = 1.4 + text.length * 0.055, now = false, play?: Play, keep = 0) {
    if (!who && !play) return this.note(text, s);
    const q = { who, text: this.words(text), s, play, keep };
    if (!now) { this.queue.push(q); return; }
    const cut = this.live && this.live.keep > 0 && this.left > 1.3 ? { ...this.live, keep: this.live.keep - 1 } : null;
    this.queue = [q, ...(cut ? [cut] : []), ...this.queue.filter((x) => x.keep > 0)];
    this.left = 0; this.live = null;
  }
  /** Nothing more is heard from this one. */
  drop(who: string) { this.queue = this.queue.filter((q) => q.who !== who); if (this.live?.who === who) { this.live = null; this.left = 0; } }
  private gauge_ = el('gauge', this.root);
  private gaugeSig = '';
  /** Something that rises or runs out while he does this: a word for how it stands, how full it is, and whether that is good. Null puts it away. */
  gauge(text: string | null, k = 0, tone: 'ok' | 'warn' | 'bad' = 'ok') {
    const sig = text === null ? '' : text + tone;
    if (sig !== this.gaugeSig) { this.gaugeSig = sig; this.gauge_.className = 'gauge ' + tone + (text === null ? '' : ' on'); if (text !== null) { this.gauge_.replaceChildren(); el('', this.gauge_, 'span').textContent = text; el('', this.gauge_, 'i'); } }
    if (text !== null) this.gauge_.style.setProperty('--k', String(Math.max(0, Math.min(1, k))));
  }
  private leaf_ = Object.assign(el('leaf', this.root), { textContent: 'Entre as folhas: não te veem' });
  /** He is among leaves, where it matters. */
  leaf(on: boolean) { this.leaf_.classList.toggle('on', on); }
  private heat_ = el('heat', this.root);
  /** What the goggles count, or null when they are off. */
  heat(men: number | null, others = 0) {
    const sig = men === null ? '' : men + '/' + others; if (this.heat_.dataset.sig === sig) return;
    this.heat_.dataset.sig = sig; this.heat_.className = 'heat' + (sig ? ' on' : '');
    if (sig) this.heat_.innerHTML = `<b class="g">${men}</b><span>${men === 1 ? 'vigilante' : 'vigilantes'}</span><b class="c">${others}</b><span>${others === 1 ? 'pessoa' : 'pessoas'}</span>`;
  }
  private timer_ = el('timer', this.root);
  private timerSig = '';
  /** A clock that runs down, for something that takes exactly so long. `go`: this is the time to act. */
  timer(text: string | null, left = 0, k = 0, go = false) {
    const s = Math.ceil(left), sig = text === null ? '' : text + s + go;
    if (sig === this.timerSig) return;
    this.timerSig = sig;
    this.timer_.className = 'timer' + (text === null ? '' : ' on') + (go ? ' go' : '') + (go && s <= 30 ? ' late' : '');
    if (text === null) return;
    if (!this.timer_.firstChild) { el('', this.timer_, 'b'); el('', this.timer_, 'span'); el('', this.timer_, 'i'); }
    this.timer_.children[0].textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; this.timer_.children[1].textContent = this.words(text); this.timer_.style.setProperty('--k', k.toFixed(3));
  }
  private live: Said_ | null = null;
  /** Is he in the middle of something, so that what can wait has to wait? */
  busy: () => boolean = () => false;
  private notes: { text: string; s: number; title: string }[] = [];
  private noteT = 0;
  private noteAge = 0;
  /** Something to be read and not to be heard. It has a place of its own, so that it never takes the words from anybody. */
  note(text: string, s = 4, title = '') { if (title) this.notes = this.notes.filter((n) => n.title !== title); this.notes.push({ text: this.words(text), s, title }); if (this.notes.length > 3) this.notes.splice(0, this.notes.length - 3); }
  private loud = false;
  /** Is a voice to be heard, or about to be? Notes on the screen do not count. */
  get heard() { return (this.left > 0 && this.loud) || this.queue.some((q) => q.play); }
  get speaking() { return this.left > 0 || this.queue.length > 0; }
  hush() { this.queue.length = 0; this.left = 0; this.live = null; this.notes.length = 0; this.noteT = 0; }
  toggleFps() { this.fps_.hidden = !this.fps_.hidden; }
  fps(t: string) { set(this.fps_, t); }

  /** The keys that open something or switch it, for whoever has a keyboard: a picture, a word and the key. `call`: the one to try now. */
  dock(list: { key: string; pic: string; name: string; on?: boolean; call?: boolean }[]) {
    const sig = list.map((q) => q.key + q.name + +!!q.on + +!!q.call).join();
    if (sig === this.dockSig) return;
    this.dockSig = sig;
    this.dock_.replaceChildren(...list.map((q) => { const d = document.createElement('div'); d.className = (q.on ? 'on ' : '') + (q.call ? 'nudge' : ''); d.innerHTML = icon(q.pic); el('', d, 'span').textContent = q.name; el('', d, 'kbd').textContent = q.key; return d; }));
  }

  private optic_ = el('optic', this.root);
  /** What the telescope reads off: how close it brings things, how far away they are, and who that is. */
  optic(o: { zoom: number; far: number | null; who: string; foe: boolean; steady: boolean } | null) {
    show(this.optic_, !!o);
    if (!o) return;
    if (!this.optic_.childElementCount) for (const c of ['far', 'zoom', 'who']) el(c, this.optic_, 'b');
    const [far, zoom, who] = this.optic_.children as unknown as HTMLElement[];
    set(far, o.far === null ? '--- m' : `${Math.round(o.far)} m`); set(zoom, `${o.zoom}x`); set(who, o.who);
    this.optic_.classList.toggle('foe', o.foe); this.optic_.classList.toggle('still', o.steady);
  }

  prompts(list: Prompt[]) {
    const sig = list.map((p) => p.key + p.label).join('|');
    if (sig !== this.sig) {
      this.sig = sig;
      this.keys_.replaceChildren(...list.map((p) => { const d = document.createElement('div'), k = document.createElement('kbd'), t = document.createElement('span'); k.textContent = p.key; t.textContent = p.label; d.append(k, t); d.dataset.b = p.key === 'Espaço' ? 'Space' : 'Key' + p.key; return d; }));
    }
    list.forEach((p, i) => (this.keys_.children[i] as HTMLElement).style.setProperty('--k', String(p.k)));
  }

  /** What is to be done stands on the picture all the time. Whoever has it put away sees it again for a moment when it changes. */
  pinned = true;
  private list: Goal[] = [];
  private ray: HTMLElement | null = null;
  /** Is he being shown the way at the moment? */
  guided = false;
  /** What he is doing now, in one sentence. */
  doing = '';
  private wayT = 0;
  private turned = false;
  /** The arrow turns towards the first thing that is marked for the task, wherever one looks. */
  private aim(list: Mark[], cam: THREE.PerspectiveCamera) {
    const r = this.ray;
    if (!r) return;
    const q = list[0]?.kind !== 'way' ? list[0] : undefined;
    show(r, !!q);
    if (!q) return;
    const p = this.v.copy(q.p).applyMatrix4(cam.matrixWorldInverse);
    (r.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(p.x, -p.z).toFixed(2)}rad)`;
    set(r.lastElementChild as HTMLElement, this.doing && q.kind === 'task' ? `${this.doing} (${Math.round(Math.hypot(p.x, p.z))} m)` : `${Math.round(Math.hypot(p.x, p.z))} m${q.text && !this.list.some((g) => g.text === q.text) ? `  ${q.text}` : ''}${q.icon === 'fala' && !this.slim ? '  (V para falar)' : ''}`);
  }
  /** What today is about, and which part of it this is. `more` tells what he has found out so far. */
  course(today: string, short: string, part: number, more: () => { known: string[]; all: number; now: string; notes: string[] }) {
    const fresh = this.today !== today, on = !fresh && part !== this.part;
    this.more = more;
    if (!fresh && !on) return;
    this.today = today; this.short = short; this.part = part; this.goals_.dataset.sig = '';
    this.turned = on;
  }
  private today = '';
  private short = '';
  private part = 0;
  private more: (() => { known: string[]; all: number; now: string; notes: string[] }) | null = null;
  get wide() { return this.wayT > 0; }
  /** The mission on one sheet, for so many seconds; 0 puts it away. */
  way(s: number, first = false) {
    this.wayT = s;
    this.route.classList.toggle('on', s > 0);
    this.root.classList.toggle('routing', s > 0);
    if (s <= 0 || !this.today) return;
    this.route.replaceChildren();
    el('', this.route, 'small').textContent = 'A missão de hoje';
    el('today', this.route, 'p').textContent = this.today;
    el('', this.route, 'h4').textContent = 'Para isso precisas de';
    const ul = el('needs', this.route, 'ul');
    for (const g of this.list.filter((q) => !q.extra)) el(g.done ? 'done' : g.sub ? 'sub' : '', ul, 'li').textContent = this.words(g.text);
    const q = this.more?.();
    if (q && !first) {
      if (q.all) { el('', this.route, 'h4').textContent = 'Maneiras que descobriste'; el('ways', this.route, 'p').textContent = q.known.length ? q.known.map((w) => (w === q.now ? `${w} (é esta)` : w)).join(', ') + (q.known.length < q.all ? `. Há mais ${q.all - q.known.length} por descobrir.` : '.') : 'Ainda nenhuma. Fala com as pessoas e olha à volta.'; }
      if (q.notes.length) { el('', this.route, 'h4').textContent = 'O que já sabes'; el('ways', this.route, 'p').textContent = q.notes.join(', ') + '.'; }
    }
    el('foot', this.route, 'p').textContent = first ? `Como o fazes é contigo. ${this.slim ? 'Toca aqui para começar.' : 'Espaço para começar.'}` : this.slim ? 'Toca na lista para fechar.' : 'Tab fecha. T mostra-te o caminho, se precisares.';
  }
  goals(list: Goal[], flash = false) {
    this.list = list;
    if (this.turned) { this.turned = false; if (this.featT > 0) this.after = true; else this.way(7); }
    const sig = list.map((g) => g.text + g.done).join('|');
    if (this.goals_.dataset.sig !== sig) {
      this.goals_.dataset.sig = sig;
      this.goals_.replaceChildren();
      this.ray = null;
      if (this.today && list.length) el('step', this.goals_, 'b').textContent = this.short;
      let lit = false;
      for (const g of list) {
        const d = el(g.done ? 'done' : g.sub ? 'sub' : g.extra ? 'extra' : '', this.goals_);
        d.textContent = this.words(g.text);
        d.dataset.n = g.done ? '✓' : g.sub ? '›' : g.extra ? '+' : '○';
        if (!g.done && !g.extra) lit = true;
      }
      if (lit) { this.ray = el('ray', this.goals_, 'p'); el('', this.ray, 'i').innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2 20 21 12 16.5 4 21Z"/></svg>'; el('', this.ray, 'span'); this.ray.hidden = true; }
      flash = true;
    }
    if (!flash) return;
    this.goalT = 9;
    // the list lights up once, so that a change is not missed
    this.goals_.classList.remove('new');
    void this.goals_.offsetWidth;
    this.goals_.classList.add('new');
  }
  /** What is in the pocket, for a while after it changed. */
  purse(all: string, by: number) { this.purse_.replaceChildren(); el('', this.purse_, 'b').textContent = all; el(by > 0 ? 'in' : 'out', this.purse_, 'i').textContent = (by > 0 ? '+' : '−') + Math.abs(by); this.purseT = 5; this.purse_.classList.add('on'); }
  /** What he says himself. */
  me(text: string, s: number) { set(this.me_, text); this.meT = this.subtitles ? s : 0; this.me_.classList.toggle('on', this.meT > 0); }
  /** The game has just been put aside. */
  saved() { set(this.kept_, 'Jogo guardado'); this.kept_.classList.add('on'); this.keptT = 2.6; }
  /** Seconds that remain, where somebody waits. */
  remains: number | null = null;
  /** One line in the middle, for the few moments that matter. */
  stamp(text: string) { set(this.stamp_, text); this.stampT = 3.4; this.stamp_.classList.add('on'); }
  /** Something is done: a task (0), a whole part (1) or the mission (2). Large, short, and with what comes next under it. */
  feat(kicker: string, title: string, next: string, size: 0 | 1 | 2) {
    this.feat_.replaceChildren();
    el('seal', this.feat_, 'i').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6 10 17.500 19.500 7"/></svg>';
    el('', this.feat_, 'b').textContent = kicker;
    el('', this.feat_, 'span').textContent = this.words(title);
    if (next) el('', this.feat_, 'p').textContent = this.words(next);
    this.feat_.className = `feat f${size}`;
    void this.feat_.offsetWidth;
    this.feat_.classList.add('on');
    this.featT = size ? 6.5 : 2.8;
    if (size) { this.stampT = 0; this.stamp_.classList.remove('on'); }
  }
  /** The next step of the way the player follows. */
  tip(text: string) { set(this.tip_, text); show(this.tip_, !!text); }
  /** What the player wears, where he is, and what follows from that. */
  badge(b: { suit: string; zone: string; state: 'ok' | 'warn' | 'bad'; text: string } | null) {
    show(this.badge_, !!b);
    const sig = b ? b.suit + b.zone + b.state + b.text : '';
    if (!b || sig === this.badgeSig) return;
    this.badgeSig = sig;
    this.badge_.className = 'badge ' + b.state;
    const [, z, s, t] = this.badge_.children;
    set(z as HTMLElement, b.zone);
    set(s as HTMLElement, b.suit);
    set(t as HTMLElement, b.text);
  }
  private flag_ = el('termo', this.root);
  private flagSig = '';
  /** The thermometer: how much he stands out, what it is that gives him away, and how bad that is, 0..3. */
  flag(k: number | null, why = '', at = 0) {
    const f = this.flag_, sig = k === null ? '' : at + why;
    if (!f.firstChild) f.innerHTML = '<i><u></u></i><b>Bandeira</b><span></span>';
    show(f, k !== null);
    if (k === null) return;
    f.style.setProperty('--k', k.toFixed(2));
    if (sig === this.flagSig) return;
    this.flagSig = sig; f.className = 'termo n' + at + (why ? ' up' : '');
    set(f.children[2] as HTMLElement, why || ['Ninguém repara em ti', 'Já olham para ti', 'Desconfiam de ti', 'Estás quase a perder'][at]);
  }
  status(text: string, hot: boolean) { set(this.state, text); this.state.classList.toggle('hot', hot); show(this.state, !!text); }

  /** Arrow towards whoever is about to notice the player. */
  warn(a: number | null, k = 0) {
    show(this.eye, a !== null);
    if (a === null) return;
    this.eye.style.opacity = String(Math.min(1, 0.25 + k));
    this.eye.style.transform = `rotate(${a}rad)`;
    this.eye.classList.toggle('hot', k > 0.6);
  }

  private em = 14;
  /** Learns again how large the letters are. */
  fit() { this.em = parseFloat(getComputedStyle(this.root).fontSize) || 14; }
  private v = new THREE.Vector3();
  /** Place on the screen (-1..1) with the bend the lens gives the picture, and the distance (0 when behind). */
  private bend(q: THREE.Vector3, cam: THREE.PerspectiveCamera): [number, number, number] {
    const a = cam.aspect, L = Math.hypot(a, 1), p = this.v.copy(q).applyMatrix4(cam.matrixWorldInverse), d = p.z < -0.1 ? p.length() : 0;
    p.applyMatrix4(cam.projectionMatrix);
    const x = p.x * a, y = p.y, r = Math.hypot(x, y) / L, k = r > 1e-4 ? Math.atan(r * Math.tan(0.98)) / 0.98 / r : 1;
    return [(x * k) / a, y * k, d];
  }
  /** Where the gun points when it is not raised to the eye. */
  dot(p: THREE.Vector3 | null, cam: THREE.PerspectiveCamera) {
    show(this.dot_, !!p);
    if (!p) return;
    const [x, y] = this.bend(p, cam);
    this.dot_.style.transform = `translate(${((x + 1) / 2) * innerWidth}px, ${((1 - y) / 2) * innerHeight}px)`;
  }
  /** Which way a live grenade lies. */
  alert(a: number | null) { show(this.bomb, a !== null); if (a !== null) this.bomb.style.transform = `rotate(${a}rad)`; }
  marks(list: Mark[], cam: THREE.PerspectiveCamera) {
    this.aim(list, cam);
    while (this.pool.length < list.length) { const m = el('mark', this.marks_); el('', m, 'i'); el('', m, 'span'); this.pool.push(m); }
    const w = innerWidth, h = innerHeight, em = this.em * 0.82, held: [number, number, number, number][] = [], far: { q: Mark; m: HTMLElement; x: number; y: number; d: number; off: boolean; text: string; wide: number }[] = [];
    // one thing at a time waits at the border of the picture; the others are there for whoever looks that way
    const lead = list.findIndex((q) => q.kind === 'task'), g = this.goals_, box = this.goals_.classList.contains('on') && g.childElementCount ? [g.offsetLeft - 8, g.offsetTop - 8, g.offsetLeft + g.offsetWidth + 8, g.offsetTop + g.offsetHeight + 30] : null;
    const keys_ = this.dock_.childElementCount && this.dock_.offsetLeft ? (2 * (this.dock_.offsetLeft - 24)) / w - 1 : 0;
    this.pool.forEach((m, i) => {
      const q = list[i];
      if (!q) return show(m, false);
      // what is that far away is on the map, not on the picture
      if (q.kind === 'told' && q.p.distanceTo(cam.position) > 130) return show(m, false);
      let [x, y, d] = this.bend(q.p, cam), on = d > 0 && Math.abs(x) < 0.94 && Math.abs(y) < 0.92, off = false;
      // what matters now is never lost: it waits at the border of the picture, on the side one has to turn to
      if (!on && ((q.kind === 'task' && i === lead) || q.kind === 'way' || (q.kind === 'order' && q.text))) {
        const p = this.v.copy(q.p).applyMatrix4(cam.matrixWorldInverse), l = Math.hypot(p.x, p.z) || 1, a = Math.atan2(p.x, -p.z);
        d = p.length(); on = off = true;
        x = Math.max(-0.88, Math.min(0.88, (a / 1.1) * 0.9)); y = Math.max(-0.6, Math.min(0.6, (p.y / l) * 0.8));
        if (Math.abs(x) < (keys_ && x > 0 ? keys_ - 0.01 : 0.88) && Math.abs(y) < 0.6) y = Math.sign(p.y || 1) * 0.6;
        // the column of keys has the right side for itself
        if (keys_ && x > 0) x = Math.min(x, keys_);
        // the list of what is to be done hangs in the corner up there
        if (x < -0.3) y = Math.min(y, -0.02);
        // and under the right thumb lies what can be pressed
        if (this.slim && x > 0.2) y = Math.max(0.46, Math.min(0.62, y));
      }
      // nothing is written over the list of what is needed
      { const X = ((x + 1) / 2) * w, Y = ((1 - y) / 2) * h; if (on && box && X > box[0] - 20 && X < box[2] && Y > box[1] && Y < box[3]) { if (i === lead) y = 1 - (2 * (box[3] + 14)) / h; else on = false; } }
      show(m, on);
      if (!on) return;
      const icon = q.icon ?? (q.kind === 'task' ? 'bandeira' : ''), drink = q.kind === 'order' || q.kind === 'tap', chips = q.list?.map(([c, n]) => `<em style="--c:${c}">${n || ''}</em>`).join('') ?? '', way = drink ? '' : `${Math.round(d)} m`, text = off && !chips && q.text.length > 24 ? way : `${q.text}${way && q.text ? ' ' : ''}${way}`, sig = chips + '|' + text;
      const i_ = m.firstElementChild as HTMLElement, s_ = m.lastElementChild as HTMLElement, name = `mark ${q.kind}${icon ? ' pin' : ''}${off ? ' off' : ''}${off && x > 0 ? ' right' : ''}${q.fresh ? ' fresh' : ''}${q.k !== undefined && q.k < 0.3 ? ' late' : ''}`;
      if (m.className !== name) m.className = name;
      if (m.dataset.icon !== icon) { m.dataset.icon = icon; i_.innerHTML = icon ? `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICONS[icon] ?? ICONS.bandeira}"/></svg>` : ''; }
      if (q.k !== undefined) m.style.setProperty('--k', q.k.toFixed(2));
      if (m.dataset.sig !== sig) { m.dataset.sig = sig; s_.textContent = text; if (chips) s_.insertAdjacentHTML('afterbegin', chips); s_.hidden = sig === '|'; }
      far.push({ q, m, x: ((x + 1) / 2) * w, y: ((1 - y) / 2) * h, d, off, text, wide: text.length * em * 0.61 + (q.list?.length ?? 0) * em * 2.1 + 16 });
    });
    // the nearer one keeps its place, and whatever would lie on top of it moves aside
    far.sort((a, b) => a.d - b.d);
    for (const { q, m, x, y, off, wide } of far) {
      const pin = m.classList.contains('pin'), row = pin ? 31 : 27, side = off && x > w / 2, x0 = pin ? (side ? x - 19 - wide : x - 15) : off ? (side ? x - wide : x) : x - wide / 2, x1 = x0 + wide + (pin ? 34 : 0), y1 = pin ? (off ? y + 14 : y - 10) : off ? y + 12 : y - 4, id = q.kind + q.text;
      let k = 0;
      const way = off && y < h * 0.62 ? 1 : -1, clash = () => held.some((r) => x0 < r[2] && x1 > r[0] && y1 - 28 + k * row * way < r[3] && y1 + k * row * way > r[1]);
      if (pin || q.kind === 'order' || q.kind === 'tap') while (k < 6 && clash()) k++;
      const to = k * row * way, was = this.moved.get(id) ?? to, at = Math.abs(to - was) < 0.5 ? to : was + (to - was) * 0.22;
      this.moved.set(id, at);
      held.push([x0, y1 - 28 + to, x1, y1 + to]);
      m.style.transform = `translate(${x}px, ${y + (off ? at : 0)}px)`;
      m.style.setProperty('--up', `${off ? 0 : Math.round(-at)}px`);
    }
    if (this.moved.size > 60) this.moved.clear();
  }
  /** How far each mark has had to make room for another. */
  private moved = new Map<string, number>();

  /** What the waiter carries, or null for nobody who waits. */
  tray(t: Tray | null) {
    show(this.tray_, !!t);
    if (!t) return;
    const sig = t.list.map((q) => q[1] + q[2]).join() + t.room + (t.cart?.map((q) => q[1]).join() ?? '');
    if (this.tray_.dataset.sig !== sig) {
      this.tray_.dataset.sig = sig;
      const cart = t.cart ? `<b>Carrinho</b><span>${t.cart.map((q) => `<em style="--c:${q[0]}">${q[1]}</em>${t.room ? '' : ` ${q[2]}`}`).join('') || 'vazio'}</span>` : '';
      this.tray_.innerHTML = !t.room ? cart : `<b>Bandeja</b><u>${Array.from({ length: t.room }, (_, i) => { let k = i; const q = t.list.find((l) => (k -= l[1]) < 0); return `<i${q ? ` style="--c:${q[0]}"` : ''}></i>`; }).join('')}</u><span>${t.list.length ? t.list.map((q) => `${q[1]} ${q[2]}`).join(' · ') : 'vazia'}</span>${cart}`;
    }
    this.tray_.classList.toggle('risk', t.risk > 0.35);
  }

  /** On a small glass the numbers of the camera stand in one line. */
  slim = false;
  /** What time it is in the story, instead of in the room where it is played. */
  base: { day: string; s: number } | null = null;
  tick(dt: number, time: number, ammo: string, lux: number, air = -1) {
    show(this.air, air >= 0);
    if (air >= 0) this.air.style.setProperty('--k', String(air));
    if ((this.left -= dt) <= 0) {
      const wait = this.busy(), i = this.queue.findIndex((x) => !(wait && x.keep > 0)), q = i < 0 ? undefined : this.queue.splice(i, 1)[0];
      const [len, words] = q?.play?.() ?? [0, ''];
      this.left = q ? (len ? len + 0.35 : q.s) : 0;
      this.live = q ?? null;
      this.loud = len > 0;
      if (q && this.subtitles) { set(this.who, q.who ? q.who + ': ' : ''); set(this.line, words || q.text); this.msg.classList.add('on'); } else this.msg.classList.remove('on');
    }
    // a hint waits until the banner over it is gone
    const over = this.featT > 0;
    if (!over) this.noteAge += dt;
    if (!over && ((this.noteT -= dt) <= 0 || (this.notes.length && this.noteAge > 1.6))) {
      const n = this.notes.shift();
      if (n) { this.toast.replaceChildren(); if (n.title) el('', this.toast, 'b').textContent = n.title; el('', this.toast, 'span').textContent = n.text; this.noteT = n.s; this.noteAge = 0; this.toast.classList.add('on'); }
      else if (this.noteT <= 0) this.toast.classList.remove('on');
    }
    this.goalT -= dt;
    if (this.meT > 0 && (this.meT -= dt) <= 0) this.me_.classList.remove('on');
    if (this.wayT > 0 && (this.wayT -= dt) <= 0) this.way(0);
    this.goals_.classList.toggle('on', this.pinned || this.goalT > 0);
    if (this.purseT > 0 && (this.purseT -= dt) <= 0) this.purse_.classList.remove('on');
    if (this.stampT > 0 && (this.stampT -= dt) <= 0) this.stamp_.classList.remove('on');
    if (this.featT > 0 && (this.featT -= dt) <= 0) { this.feat_.classList.remove('on'); if (this.after) { this.after = false; this.way(7); } }
    if (this.keptT > 0 && (this.keptT -= dt) <= 0) this.kept_.classList.remove('on');
    if ((this.osdT -= dt) > 0) return;
    this.osdT = 0.1;
    const z = (n: number) => String(n).padStart(2, '0'), d = new Date(), at = this.base && this.base.s + time;
    this.rec.style.opacity = time % 1.2 < 0.7 ? '1' : '0.15';
    set(this.now, at && this.base ? `${this.base.day}  ${z(Math.floor(at / 3600) % 24)}:${z(Math.floor(at / 60) % 60)}:${z(Math.floor(at) % 60)}` : `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}  ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`);
    const left = this.remains, tight = left !== null && left < 300, now = left ?? time;
    set(this.tr, `${this.slim ? '' : 'CÂMARA 03\n'}${left === null ? 'PALANCA ·' : 'FALTAM'} ${z(Math.floor(now / 60))}:${z(Math.floor(now % 60))}${this.slim ? '  ' : '\n'}LUX ${String(Math.min(999, Math.round(lux))).padStart(3, '0')}`);
    this.tr.classList.toggle('tight', tight);
    set(this.br, ammo);
  }
}
