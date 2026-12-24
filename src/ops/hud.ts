import * as THREE from 'three';

export interface Prompt { key: string; label: string; /** 0..1 while the key is held. */ k: number }
export interface Goal { text: string; done: boolean; extra?: boolean }
export interface Mark { p: THREE.Vector3; text: string; kind: 'target' | 'thing' | 'exit' | 'task' | 'way' }

/** Starts a recording: how many seconds it takes, 0 when there is none, and its words in the language in which it is heard. */
export type Play = () => [number, string];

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
  private state = el('state', this.root);
  private eye = el('eye', this.root);
  private marks_ = el('marks', this.root);
  private dot_ = el('dot', this.root);
  private bomb = el('bomb', this.root);
  private air = el('air', this.root);
  private stamp_ = el('stamp', this.root);
  private tip_ = el('tip', this.root);
  private badge_ = el('badge', this.root);
  private purse_ = el('purse', this.root);
  private kept_ = el('kept', this.root);
  private keptT = 0;
  private purseT = 0;
  private stampT = 0;
  private badgeSig = '';
  private pool: HTMLElement[] = [];
  private queue: { who: string; text: string; s: number; play?: Play }[] = [];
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
    this.dot_.hidden = this.bomb.hidden = this.air.hidden = this.tip_.hidden = this.badge_.hidden = true;
    this.fps_.hidden = true;
    this.root.hidden = true;
  }

  /** Queues a line; `play` starts its recording and says how long that is. `now` drops whatever was waiting. */
  say(who: string, text: string, s = 1.4 + text.length * 0.055, now = false, play?: Play) {
    if (now) { this.queue.length = 0; this.left = 0; }
    this.queue.push({ who, text, s, play });
  }
  private loud = false;
  /** Is a voice to be heard, or about to be? Notes on the screen do not count. */
  get heard() { return (this.left > 0 && this.loud) || this.queue.some((q) => q.play); }
  get speaking() { return this.left > 0 || this.queue.length > 0; }
  hush() { this.queue.length = 0; this.left = 0; }
  toggleFps() { this.fps_.hidden = !this.fps_.hidden; }
  fps(t: string) { set(this.fps_, t); }

  prompts(list: Prompt[]) {
    const sig = list.map((p) => p.key + p.label).join('|');
    if (sig !== this.sig) {
      this.sig = sig;
      this.keys_.replaceChildren(...list.map((p) => { const d = document.createElement('div'), k = document.createElement('kbd'), t = document.createElement('span'); k.textContent = p.key; t.textContent = p.label; d.append(k, t); return d; }));
    }
    list.forEach((p, i) => (this.keys_.children[i] as HTMLElement).style.setProperty('--k', String(p.k)));
  }

  /** Shows the goals for a while whenever they change. */
  goals(list: Goal[], flash = false) {
    const sig = list.map((g) => g.text + g.done).join('|');
    if (this.goals_.dataset.sig !== sig) {
      this.goals_.dataset.sig = sig;
      this.goals_.replaceChildren(...list.map((g) => { const d = document.createElement('div'); d.textContent = g.text; if (g.done) d.className = 'done'; else if (g.extra) d.className = 'extra'; return d; }));
      flash = true;
    }
    if (flash) this.goalT = 12;
  }
  /** What is in the pocket, for a while after it changed. */
  purse(all: string, by: number) { this.purse_.replaceChildren(); el('', this.purse_, 'b').textContent = all; el(by > 0 ? 'in' : 'out', this.purse_, 'i').textContent = (by > 0 ? '+' : '−') + Math.abs(by); this.purseT = 5; this.purse_.classList.add('on'); }
  /** The game has just been put aside. */
  saved() { set(this.kept_, 'Jogo guardado'); this.kept_.classList.add('on'); this.keptT = 2.6; }
  /** Seconds that remain, where somebody waits. */
  remains: number | null = null;
  /** One line in the middle, for the few moments that matter. */
  stamp(text: string) { set(this.stamp_, text); this.stampT = 3.4; this.stamp_.classList.add('on'); }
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
  status(text: string, hot: boolean) { set(this.state, text); this.state.classList.toggle('hot', hot); show(this.state, !!text); }

  /** Arrow towards whoever is about to notice the player. */
  warn(a: number | null, k = 0) {
    show(this.eye, a !== null);
    if (a === null) return;
    this.eye.style.opacity = String(Math.min(1, 0.25 + k));
    this.eye.style.transform = `rotate(${a}rad)`;
    this.eye.classList.toggle('hot', k > 0.6);
  }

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
    while (this.pool.length < list.length) { const m = el('mark', this.marks_); el('', m, 'i'); el('', m, 'span'); this.pool.push(m); }
    const w = innerWidth, h = innerHeight;
    this.pool.forEach((m, i) => {
      const q = list[i];
      if (!q) return show(m, false);
      let [x, y, d] = this.bend(q.p, cam), on = d > 0 && Math.abs(x) < 0.94 && Math.abs(y) < 0.92, off = false;
      // what matters now is never lost: it waits at the border of the picture, on the side one has to turn to
      if (!on && (q.kind === 'task' || q.kind === 'way')) {
        const p = this.v.copy(q.p).applyMatrix4(cam.matrixWorldInverse), l = Math.hypot(p.x, p.z) || 1, a = Math.atan2(p.x, -p.z);
        d = p.length(); on = off = true;
        x = Math.max(-0.88, Math.min(0.88, (a / 1.1) * 0.9)); y = Math.max(-0.6, Math.min(0.6, (p.y / l) * 0.8));
        if (Math.abs(x) < 0.88 && Math.abs(y) < 0.6) y = Math.sign(p.y || 1) * 0.6;
      }
      show(m, on);
      if (!on) return;
      m.className = 'mark ' + q.kind + (off ? ' off' : '');
      m.style.transform = `translate(${((x + 1) / 2) * w}px, ${((1 - y) / 2) * h}px)`;
      set(m.lastElementChild as HTMLElement, off && x > 0 ? '' : off ? `${Math.round(d)} m` : `${q.text} ${Math.round(d)} m`);
    });
  }

  /** What time it is in the story, instead of in the room where it is played. */
  base: { day: string; s: number } | null = null;
  tick(dt: number, time: number, ammo: string, lux: number, air = -1) {
    show(this.air, air >= 0);
    if (air >= 0) this.air.style.setProperty('--k', String(air));
    if ((this.left -= dt) <= 0) {
      const q = this.queue.shift();
      const [len, words] = q?.play?.() ?? [0, ''];
      this.left = q ? (len ? len + 0.35 : q.s) : 0;
      this.loud = len > 0;
      if (q && this.subtitles) { set(this.who, q.who ? q.who + ': ' : ''); set(this.line, len > 0 ? words : q.text); this.msg.classList.add('on'); } else this.msg.classList.remove('on');
    }
    this.goals_.classList.toggle('on', (this.goalT -= dt) > 0);
    if (this.purseT > 0 && (this.purseT -= dt) <= 0) this.purse_.classList.remove('on');
    if (this.stampT > 0 && (this.stampT -= dt) <= 0) this.stamp_.classList.remove('on');
    if (this.keptT > 0 && (this.keptT -= dt) <= 0) this.kept_.classList.remove('on');
    if ((this.osdT -= dt) > 0) return;
    this.osdT = 0.1;
    const z = (n: number) => String(n).padStart(2, '0'), d = new Date(), at = this.base && this.base.s + time;
    this.rec.style.opacity = time % 1.2 < 0.7 ? '1' : '0.15';
    set(this.now, at && this.base ? `${this.base.day}  ${z(Math.floor(at / 3600) % 24)}:${z(Math.floor(at / 60) % 60)}:${z(Math.floor(at) % 60)}` : `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}  ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`);
    const left = this.remains, tight = left !== null && left < 300, now = left ?? time;
    set(this.tr, `CÂMARA 03\n${left === null ? 'PALANCA ·' : 'FALTAM'} ${z(Math.floor(now / 60))}:${z(Math.floor(now % 60))}\nLUX ${String(Math.min(999, Math.round(lux))).padStart(3, '0')}`);
    this.tr.classList.toggle('tight', tight);
    set(this.br, ammo);
  }
}
