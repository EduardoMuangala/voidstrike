import type { Mission } from './mission';
import type { Sound } from './sound';

/** A sheet on the line: what he was told, what he has read, or a lock he is thinking about. */
type Kind = 'missao' | 'enigma' | 'numero' | 'pessoa' | 'sitio' | 'pista';
interface Sheet { key: string; kind: Kind; title: string; text: string; rows?: { ask: string; text: string; ok: boolean }[]; tag?: string }
const KINDS: Record<Kind, string> = { missao: 'Missão', enigma: 'Enigma', numero: 'Número', pessoa: 'Pessoa', sitio: 'Sítio', pista: 'Pista' };
const CORDS = ['Muito importante', 'Pode servir', 'Já usei'];
const el = (cls: string, to: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };

/** His notebook, hung out to dry: three lines, and on them every sheet he has torn out, for him to put in order. */
export class Line {
  readonly root = document.createElement('div');
  private m: Mission | null = null;
  private snd: Sound;
  private sheets: Sheet[] = [];
  private only: Kind | '' = '';
  private words: (t: string) => string;
  private read: HTMLElement | null = null;

  constructor(snd: Sound, words: (t: string) => string) {
    this.snd = snd; this.words = words;
    this.root.className = 'line';
    window.addEventListener('resize', () => this.sag());
  }

  private kind(title: string, text: string): Kind {
    const d = this.m!.def, t = `${title} ${text}`.toLowerCase(), has = (n: string) => n.length > 3 && title.toLowerCase().includes(n.toLowerCase());
    if (/\d{3,}|\d[ ,.-]+\d|código|senha|palavra do dia/.test(t)) return 'numero';
    if (d.people.some((p) => 'name' in p && typeof p.name === 'string' && p.name.split(' ').some(has))) return 'pessoa';
    if ((d.places ?? []).some((p) => has(p.name)) || d.zones.some((z) => has(z.name))) return 'sitio';
    return 'pista';
  }
  /** Takes in what is new, and leaves the rest where he has hung it. */
  hang(m: Mission) {
    if (this.m !== m) this.only = '';
    this.m = m;
    const h = m.hung, next = m.story.next;
    this.sheets = [
      { key: 'missao', kind: 'missao', title: 'O que faço agora', text: this.words(m.now || next.text || 'Falar com as pessoas e olhar à volta.') },
      ...m.cases.map((c): Sheet => ({ key: 'enigma:' + c.title, kind: 'enigma', title: c.title, text: '', rows: c.rows, tag: c.over ? 'aberto' : c.got === c.all ? 'já tens tudo' : `${c.got} de ${c.all}` })),
      ...m.notes.map((n): Sheet => ({ key: n.title + '|' + n.text.slice(0, 24), kind: this.kind(n.title, n.text), title: n.title, text: this.words(n.text) })),
    ];
    // the task and the locks at hand are what matters most; what one has just heard comes first on the second line
    for (const s of this.sheets) if (!h.some((q) => q[0] === s.key)) h.unshift([s.key, s.kind === 'missao' || s.kind === 'enigma' ? 0 : 1]);
    for (const c of m.cases) if (c.over) { const q = h.find((e) => e[0] === 'enigma:' + c.title)!; if (!m.done.has('estendal:' + c.title)) { m.done.add('estendal:' + c.title); q[1] = 2; } }
    this.draw();
  }
  private draw() {
    const { root } = this, h = this.m!.hung, was = [...root.querySelectorAll<HTMLElement>('.cord .run')].map((e) => e.scrollLeft);
    root.replaceChildren(); this.read = null;
    const top = el('sorts', root), kinds = (Object.keys(KINDS) as Kind[]).filter((k) => k !== 'missao' && this.sheets.some((s) => s.kind === k));
    for (const k of ['' as const, ...kinds]) { const b = el(k ? 'k-' + k : '', top, 'button') as HTMLButtonElement; b.type = 'button'; b.textContent = k ? KINDS[k] : 'Tudo'; b.setAttribute('aria-pressed', String(this.only === k)); b.onclick = () => { this.only = k; this.snd.click(0, 1900, 0.2); this.draw(); }; }
    CORDS.forEach((name, i) => {
      const cord = el('cord', root), run = (el('name', cord, 'h3').textContent = name, el('rope', cord), el('run', cord));
      cord.dataset.row = String(i);
      const mine = h.filter((q) => q[1] === i).map((q) => this.sheets.find((s) => s.key === q[0])).filter((s): s is Sheet => !!s && (!this.only || s.kind === this.only || s.kind === 'missao'));
      if (!mine.length) el('none', run, 'p').textContent = i === 2 ? 'Arrasta para aqui o que já não te faz falta.' : i ? 'O que te contarem fica pendurado aqui.' : 'Arrasta para aqui o que mais te importa.';
      for (const s of mine) this.sheet(run, s);
      run.onscroll = () => this.sag();
      run.scrollLeft = was[i] ?? 0;
      run.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { run.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    });
    requestAnimationFrame(() => this.sag());
  }
  private sheet(run: HTMLElement, s: Sheet) {
    const e = el(`sheet k-${s.kind}`, run, 'button') as HTMLButtonElement;
    e.type = 'button'; e.dataset.key = s.key;
    let n = 0; for (const c of s.key) n = (n * 31 + c.charCodeAt(0)) | 0;
    e.style.setProperty('--r', `${((Math.abs(n) % 50) / 10 - 2.5).toFixed(1)}deg`);
    el('peg', e, 'i'); el('', e, 'small').textContent = s.tag ? `${KINDS[s.kind]}, ${s.tag}` : KINDS[s.kind]; el('', e, 'b').textContent = s.title;
    el('', e, 'span').textContent = s.rows ? s.rows.find((r) => !r.ok)?.ask ?? 'Já sabes tudo. É só pensar.' : s.text;
    let from: { x: number; y: number; id: number } | null = null, up = false, ghost: HTMLElement | null = null;
    const end = () => { from = null; ghost?.remove(); ghost = null; e.classList.remove('up'); for (const c of this.root.querySelectorAll('.cord')) c.classList.remove('over'); };
    e.onpointerdown = (v) => { if (v.button) return; from = { x: v.clientX, y: v.clientY, id: v.pointerId }; up = false; };
    e.onpointermove = (v) => {
      if (!from || v.pointerId !== from.id) return;
      const dx = v.clientX - from.x, dy = v.clientY - from.y;
      if (!up) {
        if (Math.hypot(dx, dy) < 7) return;
        up = true; e.setPointerCapture(v.pointerId); this.snd.paper();
        const b = e.getBoundingClientRect();
        ghost = e.cloneNode(true) as HTMLElement; ghost.classList.add('ghost'); Object.assign(ghost.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` }); this.root.append(ghost); e.classList.add('up');
      }
      ghost!.style.transform = `translate(${dx}px, ${dy}px) rotate(3deg)`;
      const c = this.cordAt(v.clientY); for (const q of this.root.querySelectorAll('.cord')) q.classList.toggle('over', q === c);
    };
    e.onpointerup = (v) => { if (up) { const c = this.cordAt(v.clientY), next = c && [...c.querySelectorAll<HTMLElement>('.sheet:not(.up)')].find((q) => { const b = q.getBoundingClientRect(); return v.clientX < b.left + b.width / 2; }); end(); if (c) this.move(s.key, Number(c.dataset.row), next?.dataset.key); } else end(); };
    e.onpointercancel = end;
    e.onclick = () => { if (up) { up = false; return; } this.show(s); };
  }
  private cordAt(y: number) { const all = [...this.root.querySelectorAll<HTMLElement>('.cord')]; return all.find((c) => { const b = c.getBoundingClientRect(); return y < b.bottom; }) ?? all.at(-1); }
  /** Pegs a sheet to another line, before that one, or at its front. */
  private move(key: string, row: number, before?: string) {
    const h = this.m!.hung, i = h.findIndex((q) => q[0] === key), [q] = h.splice(i, 1), j = before ? h.findIndex((e) => e[0] === before) : -1;
    q[1] = row;
    if (before && j >= 0) h.splice(j, 0, q); else h.push(q);
    this.snd.click(0, 1500, 0.3);
    this.draw();
  }
  /** One sheet, close to the eyes. */
  private show(s: Sheet) {
    this.shut(); this.snd.paper();
    const back = (this.read = el('reading', this.root)), p = el(`sheet big k-${s.kind}`, back);
    back.onclick = (e) => { if (e.target === back) this.shut(); };
    el('peg', p, 'i'); el('', p, 'small').textContent = s.tag ? `${KINDS[s.kind]}, ${s.tag}` : KINDS[s.kind]; el('', p, 'h2').textContent = s.title;
    const body = el('body', p);
    if (s.rows) for (const r of s.rows) { const q = el(r.ok ? 'ok' : '', body, 'p'); el('', q, 'b').textContent = r.ask; q.append(' ' + r.text); } else el('', body, 'p').textContent = s.text;
    const row = this.m!.hung.find((q) => q[0] === s.key)![1], acts = el('acts', p);
    CORDS.forEach((n, i) => { const b = el('', acts, 'button') as HTMLButtonElement; b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(i === row)); b.onclick = () => this.move(s.key, i); });
    const x = el('shut', p, 'button') as HTMLButtonElement; x.type = 'button'; x.setAttribute('aria-label', 'Pendurar outra vez'); x.textContent = '×'; x.onclick = () => this.shut();
    x.focus({ preventScroll: true });
  }
  /** Puts the sheet back. Says whether one was being read. */
  shut() { const was = !!this.read; this.read?.remove(); this.read = null; return was; }
  /** The line hangs lower in the middle, and the sheets with it. */
  private sag() {
    for (const c of this.root.querySelectorAll<HTMLElement>('.cord')) {
      const b = c.getBoundingClientRect(); if (!b.width) continue;
      const deep = b.height * 0.09;
      for (const e of c.querySelectorAll<HTMLElement>('.sheet')) { const q = e.offsetLeft - c.querySelector('.run')!.scrollLeft + e.offsetWidth / 2, u = Math.max(0, Math.min(1, q / b.width)); e.style.setProperty('--y', `${(4 * deep * u * (1 - u)).toFixed(1)}px`); }
    }
  }
}
