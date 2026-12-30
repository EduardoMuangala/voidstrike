import { AIMS } from './aims';
import { AGAIN, call, type Again, type Told } from './calls';
import type { Hud } from './hud';
import type { Sound } from './sound';

const el = (cls: string, to: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };
const PIC = { sim: 'M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z' };
const icon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIC.sim}"/></svg>`;

/** Every mission begins with a telephone that rings. He has to take the call and to hear it out; only then does he go. */
export class Phone {
  open = false;
  readonly root = document.createElement('div');
  private snd: Sound;
  private list: Told[] = [];
  private id = '';
  private at = -1;
  private left = 0;
  private bell = 0;
  private free = false;
  private words: (t: string) => string;
  /** The call is over. */
  done: () => void = () => undefined;

  constructor(snd: Sound, words: (t: string) => string) {
    this.snd = snd; this.words = words;
    this.root.className = 'call'; this.root.hidden = true; this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Chamada do Imbondeiro');
    document.body.append(this.root);
  }
  /** It rings. `free`: he has heard all this before, and may hang up. */
  ring(id: string, free: boolean, then: () => void) {
    this.list = call(id);
    if (!this.list.length) return then();
    this.id = id; this.free = free; this.done = then; this.at = -1; this.bell = 0; this.open = true; this.root.hidden = false; this.root.className = 'call rings';
    this.root.innerHTML = `<div class="cell"><i class="face">${icon}</i><small>Chamada</small><h2>Imbondeiro</h2><p>está a ligar para ti</p><button type="button" class="take">${icon}<span>Atender</span><kbd>V</kbd></button></div>`;
    this.root.querySelector<HTMLElement>('.take')!.onclick = () => this.take();
  }
  /** He takes the call. */
  take() {
    if (!this.open || this.at >= 0) return;
    try { navigator.vibrate?.(0); } catch { /* no motor */ }
    this.snd.click(0, 1500, 0.4);
    const a = AIMS[this.id], r = this.root;
    r.className = 'call talks';
    r.innerHTML = `<div class="cell"><i class="face">${icon}</i><small>Em chamada</small><h2>Imbondeiro</h2><div class="wave" aria-hidden="true">${'<i></i>'.repeat(9)}</div><p class="said" role="status"></p><div class="dots">${'<i></i>'.repeat(this.list.length)}</div></div>
      <div class="sheet_"><section data-k="hoje"><small>A missão de hoje</small><p></p></section><section data-k="precisas"><small>Para começar, precisas de</small><ul></ul></section><section data-k="regras"><small>Não te esqueças</small><ul><li>Fala com as pessoas e guarda o que te contarem</li><li>Não dês pistas de quem és</li><li>Cabeça primeiro, pressa nunca</li></ul></section></div>`;
    r.querySelector('[data-k=hoje] p')!.textContent = a?.today ?? '';
    const ul = r.querySelector('[data-k=precisas] ul')!;
    for (const n of a?.needs[0] ?? []) el('', ul as HTMLElement, 'li').textContent = n.text;
    if (this.free) { const b = el('off', r.querySelector<HTMLElement>('.cell')!, 'button') as HTMLButtonElement; b.type = 'button'; b.textContent = 'Já ouvi isto. Desligar'; b.onclick = () => this.end(); }
    this.next();
  }
  private next() {
    const t = this.list[++this.at];
    if (!t) return this.end();
    const [s, w] = this.snd.line(['controlo'], t.say[0], { radio: true });
    this.left = s ? s + 0.45 : 1.2 + w.length * 0.062;
    this.root.querySelector('.said')!.textContent = this.words(w);
    this.root.querySelectorAll('.dots i').forEach((e, i) => e.classList.toggle('on', i <= this.at));
    if (t.sheet) this.root.querySelector(`[data-k=${t.sheet}]`)?.classList.add('on');
  }
  private end() { if (!this.open) return; this.open = false; this.root.hidden = true; this.root.replaceChildren(); this.snd.cut(); this.snd.click(0, 900, 0.4); this.done(); }
  /** Nothing of it is left. */
  drop() { this.open = false; this.root.hidden = true; this.root.replaceChildren(); }
  press(code: string) { if (this.at < 0 && ['KeyV', 'Enter', 'Space'].includes(code)) this.take(); else if (this.free && this.at >= 0 && code === 'Escape') this.end(); }
  update(dt: number) {
    if (!this.open) return;
    if (this.at < 0) { if ((this.bell -= dt) < 0) { this.bell = 3; this.snd.phone(); try { navigator.vibrate?.([420, 180, 420]); } catch { /* no motor */ } } return; }
    if ((this.left -= dt) < 0) this.next();
  }
}

/**
 * The same telephone in the middle of a mission. It rings in his pocket, the street goes on, and he takes the call when he likes: `L`, or a finger on the glass.
 * Whoever lets it ring gets what was to be said in writing. He can call as well.
 */
export class Pocket {
  /** `rings`: somebody wants him. `dials`: he wants somebody. `talks`: they are speaking. */
  state: '' | 'rings' | 'dials' | 'talks' = '';
  readonly root = document.createElement('div');
  /** 0 in the pocket, 1 before his eyes, 2 at his ear. */
  get held() { return this.state === 'talks' ? 2 : this.state ? 1 : 0; }
  private snd: Sound;
  private hud: Hud;
  private t = 0;
  private bell = 0;
  private kind: Again = 'parado';
  private todo: string[] = [];
  private last = 0;
  private turn: Partial<Record<Again, number>> = {};
  /** What he has to say about this moment; the first of it is what matters if nobody answers. */
  advice: () => string[] = () => [];
  /** Is it a bad moment? */
  bad: () => boolean = () => false;
  constructor(snd: Sound, hud: Hud) {
    this.snd = snd; this.hud = hud;
    this.root.className = 'pocket'; this.root.hidden = true; this.root.setAttribute('role', 'status');
    this.root.innerHTML = `<button type="button" data-b="ligar"><i>${icon}</i><span><b>Imbondeiro</b><small></small></span><kbd>L</kbd><em></em></button>`;
    this.root.querySelector('button')!.onclick = () => this.press();
    hud.root.append(this.root);
  }
  private one(k: Again) { const l = AGAIN[k], n = this.turn[k] ?? 0; this.turn[k] = n + 1; return l[n % l.length][0]; }
  private show(text: string, key: boolean) { this.root.hidden = false; this.root.className = 'pocket ' + this.state; this.root.querySelector('small')!.textContent = text; this.root.querySelector('kbd')!.hidden = !key; this.root.querySelector('em')!.textContent = this.state === 'rings' ? 'Atender' : 'Desligar'; }
  /** He calls the player. */
  ring(kind: Again = 'parado') { if (this.state) return false; this.state = 'rings'; this.kind = kind; this.t = this.bell = 0; this.show('está a ligar para ti', true); return true; }
  private own: { lines: string[]; then?: () => void } | null = null;
  /** He has something to say that cannot wait: two rings, and the call is taken. Whoever is busy gets it in writing. */
  urge(lines: string[], then?: () => void, last?: () => void) { this.close = null; this.end(); if (!lines.length) return; if (this.bad()) { this.wrote(lines); then?.(); last?.(); return; } this.close = last ?? null; this.own = { lines, then }; this.state = 'rings'; this.t = this.bell = 0; this.show('está a ligar para ti', true); }
  /** What happens with his last words, or as soon as the player hangs up. */
  private close: (() => void) | null = null;
  private closing() { const f = this.close; this.close = null; f?.(); }
  /** Is there something to settle that he would rather talk about? Then the call goes to that. */
  matter: () => boolean = () => false;
  private wrote(l: string[]) { this.hud.note(l.map((t) => this.snd.said(['controlo'], t)).join(' '), 9, 'Mensagem do Imbondeiro'); }
  /** L: takes the call, hangs up, or calls him. */
  press() {
    if (this.state === 'rings') this.talk();
    else if (this.state) this.end();
    else if (!this.bad() && !this.matter()) { this.state = 'dials'; this.kind = 'liga'; this.t = this.bell = 0; this.snd.click(0, 1500, 0.4); this.show('a chamar…', false); }
  }
  private talk() {
    this.state = 'talks'; this.t = 0;
    this.snd.click(0, 1500, 0.4);
    this.show('em chamada', true);
    const own = this.own; this.own = null;
    const more = own ? [] : this.advice(), list = own ? own.lines : [this.one(this.kind), ...(more.length ? more : [this.one('nada')]), this.one('fim')];
    this.todo = list;
    list.forEach((text, i) => this.hud.say('Imbondeiro', text, undefined, i === 0, () => { this.last = 0; this.todo = list.slice(i + 1); const r = this.snd.line(['controlo'], text, { radio: true }); this.t = 0; this.last = (r[0] || 1.4 + text.length * 0.055) + 0.5; if (own && i === list.length - 1) this.closing(); return r; }, 1));
    own?.then?.();
  }
  /** Back into the pocket. */
  end() { this.own = null; if (!this.state) return; if (this.state === 'talks') { this.hud.drop('Imbondeiro'); this.snd.click(0, 900, 0.4); } this.state = ''; this.todo = []; this.root.hidden = true; this.closing(); }
  /** Without a word: the mission is gone. */
  quiet() { this.close = null; this.end(); }
  update(dt: number) {
    if (!this.state) return;
    this.t += dt;
    if (this.state === 'talks') { if (!this.todo.length && this.t > this.last) this.end(); else if (this.t > 40) this.end(); return; }
    if (this.bad()) { this.miss(); return; }
    if ((this.bell -= dt) < 0) {
      this.bell = this.state === 'rings' ? 2.6 : 1.7;
      if (this.state === 'rings') { this.snd.phone(0.55); try { navigator.vibrate?.([260, 120, 260]); } catch { /* no motor */ } } else this.snd.dial();
    }
    if (this.own && this.t > 1.8) this.talk();
    else if (this.state === 'dials' && this.t > 2.4) this.talk();
    else if (this.state === 'rings' && this.t > 13) this.miss();
  }
  /** Nobody answered. */
  private miss() {
    const was = this.state, own = this.own;
    this.end();
    if (own) { this.own = null; this.wrote(own.lines); own.then?.(); return; }
    if (was !== 'rings') return;
    const l = this.advice();
    if (l.length) this.hud.note(l.map((t) => this.snd.said(['controlo'], t)).join(' '), 9, 'Mensagem do Imbondeiro');
  }
}
