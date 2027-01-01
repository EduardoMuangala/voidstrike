import type { Reasoning } from './cases';
import type { Sound } from './sound';

/** What was drawn by lot for this round: names, places, numbers on walls. */
export type Secret = Record<string, string>;
/** What has to be answered: somebody who talks, a name to say, and switches that each move several things at once. */
export type Puzzle =
  | { kind: 'talk'; /** A decision, not a conversation. */ plan?: boolean; title: string; about: string; purse: string; replies: { text: string; tag: string; off: boolean; /** What there is to say about it, below. */ note?: string }[] }
  | { kind: 'word'; title: string; about?: string; words: string[]; keys: string[]; /** Those that are out of the question, and why. */ out?: Record<string, string> }
  | { kind: 'floors'; title: string; about?: string; /** The one he has to go to. */ want: number; floors: { n: number; name: string; /** It is where he stands. */ here?: boolean; /** Why it does not go there. */ why?: string }[] }
  | { kind: 'board'; title: string; about?: string; lamps: string[]; start: number; goal: number; flips: number[]; /** Bit that sets off the bell when it stays on. */ alarm?: number };
export interface Clue { title: string; text: string }

const el = (cls: string, to: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };

/** Writes what has been worked out so far, and whatever has been noted down, the latest first. */
export function pages(to: HTMLElement, clues: Clue[] | null, cases: Reasoning[], none = '') {
  to.replaceChildren();
  // what follows from what: the questions first
  for (const c of cases) {
    const box = el('case' + (c.over ? ' over' : ''), to), h = el('', box, 'h3');
    h.textContent = c.title;
    el('', h, 'small').textContent = c.over ? 'aberto' : c.got === c.all ? 'já tens tudo, é só pensar' : `${c.got} de ${c.all}`;
    const ol = el('', box, 'ol');
    for (const r of c.rows) { const li = el(`${r.ok ? 'ok' : ''} ${r.side ? 'side' : ''}`, ol, 'li'); el('', li, 'b').textContent = r.ask; if (r.text) el('', li, 'span').textContent = r.text; }
  }
  if (!cases.length && none) { el('', to, 'h3').textContent = 'Raciocínio'; el('none', to, 'p').textContent = none; return; }
  if (none) return;
  el('', to, 'h3').textContent = 'Caderno';
  if (!clues?.length) { el('none', to, 'p').textContent = 'Ainda não apontaste nada. Lê placas e papéis de perto, e apanha os mujimbos à tua volta.'; return; }
  const ul = el('', to, 'ul');
  for (const c of [...clues].reverse()) { const li = el('', ul, 'li'); el('', li, 'b').textContent = c.title; el('', li, 'span').textContent = c.text; }
}

/** The panel over the picture in which a lock is worked on, with the notebook beside it. The world does not wait. */
export class Riddle {
  root = document.createElement('div');
  /** The lock in front of the player, or null. */
  now: Puzzle | null = null;
  private lock: HTMLElement;
  private notes: HTMLElement;
  private state = 0;
  private wrong = 0;
  private bell = 0;
  /** Is it worked with fingers? Then everything can be pressed, and digits have keys of their own. */
  finger = false;
  private snd: Sound;
  private done: ((ok: boolean, state: number) => void) | null = null;
  private ring: (() => void) | null = null;

  constructor(to: HTMLElement, snd: Sound) {
    this.snd = snd;
    this.root.className = 'riddle';
    this.root.hidden = true;
    this.lock = el('lock', this.root, 'section');
    this.notes = el('page', el('notes', this.root, 'section'));
    this.notes.addEventListener('scroll', () => this.more(), { passive: true });
    to.append(this.root);
    this.root.addEventListener('click', (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>('[data-code]')?.dataset.code; if (c) this.key(c); });
  }
  /** What can be pressed below a lock: a way out, and whatever the keyboard would have. */
  private foot(L: HTMLElement, html: string, out: string) { el('help', L, 'p').innerHTML = this.finger ? `<button type="button" data-code="KeyX">${out}</button>` : html; }
  get open() { return !!this.now; }
  /** Is there something to read, longer than the page perhaps? */
  get reading() { return !this.root.hidden; }
  /** Moves the page of the notebook. */
  scroll(dy: number) { this.notes.scrollTop += Math.sign(dy) * Math.min(160, Math.abs(dy)); this.more(); }
  /** Says whether something still lies below. */
  private more() { const n = this.notes; n.classList.toggle('more', n.scrollHeight - n.clientHeight - n.scrollTop > 12); }

  /** Puts a lock before the player. `done` hears whether it opened, and for switches where they were left. */
  show(p: Puzzle, clues: Clue[], done: (ok: boolean, state: number) => void, ring?: () => void, cases: Reasoning[] = []) {
    this.now = { ...p };
    this.done = done;
    this.ring = ring ?? null;
    this.wrong = this.bell = 0;
    this.state = p.kind === 'board' ? p.start : 0;
    this.list(clues, cases);
    this.root.classList.toggle('chat', p.kind === 'talk'); this.root.classList.toggle('rise', p.kind === 'floors');
    this.draw();
    this.root.hidden = false;
    this.more();
  }
  close() { this.now = null; this.root.hidden = true; this.root.classList.remove('chat', 'rise'); }
  /** Another line below the title of the lock. */
  remark(t: string) { if (this.now && 'about' in this.now) { this.now.about = t; this.heard = true; this.draw(); } }
  private heard = false;

  private list(clues: Clue[], cases: Reasoning[]) { this.lock.hidden = false; this.heard = false; pages(this.notes, clues, cases.filter((c) => !c.over)); }
  private draw() {
    const p = this.now!, L = this.lock;
    L.replaceChildren();
    if (p.kind === 'talk') {
      L.className = 'lock talk' + (p.plan ? ' choice' : '');
      const h = el('', L, 'h2');
      h.textContent = p.title;
      if (p.purse) el('purse', h, 'i').textContent = p.purse;
      el('about', L, 'p').textContent = p.plan ? p.about : `«${p.about}»`;
      const ol = el('words', L, 'ol');
      p.replies.forEach((r, i) => { const li = el(r.off ? 'off' : '', ol, 'li'); li.dataset.code = `Digit${i + 1}`; el('', li, 'kbd').textContent = String(i + 1); const t = el('', li, 'span'); t.textContent = r.text; if (r.note) el('', t, 'small').textContent = r.note; if (r.tag) el('', li, 'em').textContent = r.tag.replace(/(\d) (?=\d{3})/g, '$1\u00a0').replace(/ Kz/g, '\u00a0Kz'); });
      this.foot(L, `<kbd>1</kbd>–<kbd>${p.replies.length}</kbd> ${p.plan ? 'escolher <kbd>X</kbd> decidir depois' : 'responder <kbd>X</kbd> ir embora'}`, p.plan ? 'Decidir depois' : 'Ir embora');
      return;
    }
    L.className = 'lock ' + p.kind + (this.wrong > 0 ? ' wrong' : '');
    el('', L, 'h2').textContent = p.title;
    if (p.about) el('about' + (this.heard ? ' heard' : ''), L, 'p').textContent = p.about;
    if (p.kind === 'floors') {
      const ol = el('floors', L, 'ol'), w = p.floors.find((f) => f.n === p.want);
      for (const f of p.floors) { const li = el(`${f.here ? 'here' : f.why ? 'off' : ''}${f.n === p.want ? ' want' : ''}`, ol, 'li'); li.dataset.code = 'Floor' + f.n; el('', li, 'kbd').textContent = String(f.n); const t = el('', li, 'span'); el('', t, 'b').textContent = f.name; if (f.here || f.n === p.want) el('', t, 'small').textContent = f.here ? 'Estás aqui' : f.why ?? 'É para aqui que tens de ir'; }
      this.foot(L, `${w && !w.why ? `<kbd>V</kbd> ir para o ${w.n || 'átrio'}${w.n ? '.º' : ''} ` : ''}<kbd>0</kbd>–<kbd>12</kbd> escrever o andar <kbd>X</kbd> sair`, 'Sair');
      return;
    }
    if (p.kind === 'word') {
      const ol = el('words', L, 'ol');
      p.words.forEach((w, i) => { const why = p.out?.[w], li = el(why ? 'struck' : '', ol, 'li'); li.dataset.code = `Digit${i + 1}`; el('', li, 'kbd').textContent = String(i + 1); const t = el('', li, 'span'); el('', t, 'b').textContent = w; if (why) el('', t, 'small').textContent = why; });
      this.foot(L, `<kbd>1</kbd>–<kbd>${p.words.length}</kbd> responder <kbd>X</kbd> ir embora`, 'Ir embora');
    } else {
      const ul = el('lamps', L, 'ul');
      p.lamps.forEach((t, i) => { const on = (this.state >> i) & 1, want = (p.goal >> i) & 1, li = el(`${on ? 'lit' : ''} ${on === want ? 'fine' : ''}`, ul, 'li'); el('', li, 'i'); el('', li, 'b').textContent = t; el('', li, 'span').textContent = on ? 'ligado' : 'desligado'; });
      const row = el('switches', L);
      p.flips.forEach((_, i) => { const k = el('', row, 'kbd'); k.dataset.code = `Digit${i + 1}`; k.textContent = String(i + 1); });
      this.foot(L, `<kbd>1</kbd>–<kbd>${p.flips.length}</kbd> carregar <kbd>X</kbd> sair`, 'Sair');
    }
  }

  /** Returns true when the key belonged to the panel. */
  key(code: string): boolean {
    if (!this.now) return false;
    if (this.now.kind === 'floors' && code !== 'KeyX') return this.floor(this.now, code);
    const p = this.now, d = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
    if (code === 'KeyX' || (code === 'KeyV' && p.kind !== 'talk')) { const f = this.done, s = this.state; this.close(); if (p.kind === 'board' || p.kind === 'talk') f?.(false, s); return true; }
    if (p.kind === 'talk') {
      const i = code === 'KeyV' && p.replies.length === 1 ? 0 : Number(d) - 1, r = p.replies[i];
      if (!r) return true;
      if (r.off) { this.snd.refuse(); return true; }
      const f = this.done;
      this.snd.click(0, 1500, 0.3);
      this.close();
      f?.(true, i);
      return true;
    }
    if (d === undefined) return true;
    if (p.kind === 'word') { const w = p.words[Number(d) - 1]; if (w) this.answer(p.keys.includes(w)); }
    else if (p.kind === 'board' && p.flips[Number(d) - 1] !== undefined) {
      this.state ^= p.flips[Number(d) - 1];
      this.snd.click(0, 900, 0.7);
      if (this.state === p.goal) this.answer(true); else this.draw();
    }
    return true;
  }
  /** The first figure of ten, eleven and twelve waits for the second. */
  private ten = 0;
  private floor(p: Puzzle & { kind: 'floors' }, code: string) {
    const d = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
    let n = code.startsWith('Floor') ? Number(code.slice(5)) : code === 'KeyV' || code === 'Enter' ? p.want : d === undefined ? -1 : Number(d);
    if (n < 0) return true;
    if (d === '1' && !this.ten) { this.ten = 0.9; return true; }
    if (d !== undefined && this.ten) n = 10 + n;
    this.ten = 0;
    const f = p.floors.find((q) => q.n === n);
    if (!f || f.here) return true;
    if (f.why) { this.snd.refuse(); p.about = f.why; this.heard = true; this.wrong = 0.5; this.draw(); return true; }
    const done = this.done; this.snd.click(0, 1500, 0.4); this.close(); done?.(true, n);
    return true;
  }
  private answer(ok: boolean) {
    const f = this.done, s = this.state;
    if (ok) { this.snd.unlock(); this.close(); f?.(true, s); return; }
    this.snd.refuse();
    this.wrong = 0.7;
    this.draw();
    f?.(false, s);
  }
  update(dt: number) {
    if (!this.now) return;
    if (this.wrong > 0 && (this.wrong -= dt) <= 0) this.draw();
    const p = this.now;
    if (p.kind === 'floors' && this.ten && (this.ten -= dt) <= 0) { this.ten = 0; this.floor(p, 'Floor1'); return; }
    if (p.kind !== 'board' || p.alarm === undefined) return;
    if ((this.state >> p.alarm) & 1) { if ((this.bell += dt) > 3) { this.bell = -1e9; this.ring?.(); } } else if (this.bell > 0) this.bell = 0;
  }
}

/** Switches with a way out that takes some thought: every one moves two or three lamps, and three presses are needed at least. */
export function board(r: () => number, lamps: number, start: number, goal: number, keys = 5): number[] {
  for (let t = 0; t < 4000; t++) {
    const f = Array.from({ length: keys }, () => { let m = 0; while (![2, 3].includes(bits(m))) m = Math.floor(r() * (1 << lamps)); return m; });
    if (new Set(f).size < keys) continue;
    let least = 99, ways = 0;
    for (let k = 0; k < 1 << keys; k++) { let s = start; for (let i = 0; i < keys; i++) if ((k >> i) & 1) s ^= f[i]; if (s === goal) { ways++; least = Math.min(least, bits(k)); } }
    if (ways && ways <= 3 && least === 3) return f;
  }
  return [start ^ goal];
}
/** The shortest way out: the numbers of the switches to press. */
export function solve(flips: number[], start: number, goal: number): number[] {
  let best: number[] | null = null;
  for (let k = 0; k < 1 << flips.length; k++) { let s = start; const l: number[] = []; for (let i = 0; i < flips.length; i++) if ((k >> i) & 1) { s ^= flips[i]; l.push(i + 1); } if (s === goal && (!best || l.length < best.length)) best = l; }
  return best ?? [];
}
const bits = (v: number) => { let n = 0; while (v) { n += v & 1; v >>= 1; } return n; };
/** The same list in another order. */
export const mix = <T,>(r: () => number, l: readonly T[]) => l.map((v) => [r(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
