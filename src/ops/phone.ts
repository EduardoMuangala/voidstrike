import { AIMS } from './aims';
import { call, type Told } from './calls';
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
    this.root.className = 'call'; this.root.hidden = true; this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Chamada do Controlo');
    document.body.append(this.root);
  }
  /** It rings. `free`: he has heard all this before, and may hang up. */
  ring(id: string, free: boolean, then: () => void) {
    this.list = call(id);
    if (!this.list.length) return then();
    this.id = id; this.free = free; this.done = then; this.at = -1; this.bell = 0; this.open = true; this.root.hidden = false; this.root.className = 'call rings';
    this.root.innerHTML = `<div class="cell"><i class="face">${icon}</i><small>Chamada</small><h2>Controlo</h2><p>está a ligar para ti</p><button type="button" class="take">${icon}<span>Atender</span><kbd>V</kbd></button></div>`;
    this.root.querySelector<HTMLElement>('.take')!.onclick = () => this.take();
  }
  /** He takes the call. */
  take() {
    if (!this.open || this.at >= 0) return;
    try { navigator.vibrate?.(0); } catch { /* no motor */ }
    this.snd.click(0, 1500, 0.4);
    const a = AIMS[this.id], r = this.root;
    r.className = 'call talks';
    r.innerHTML = `<div class="cell"><i class="face">${icon}</i><small>Em chamada</small><h2>Controlo</h2><div class="wave" aria-hidden="true">${'<i></i>'.repeat(9)}</div><p class="said" role="status"></p><div class="dots">${'<i></i>'.repeat(this.list.length)}</div></div>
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
