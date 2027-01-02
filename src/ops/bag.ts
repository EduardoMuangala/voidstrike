import * as THREE from 'three';
import { ARSENAL, THROWS, type GunId, type ThrowId } from './arsenal';
import { snap } from './chifre';
import { FORMS, KINDS, WORN, type Kind } from './goods';
import { Line } from './line';
import type { Mission } from './mission';
import type { Exhibit, Showcase } from './showcase';
import type { Sound } from './sound';
import { kz } from './story';
import { icon } from './touch';

/** Something he has on him, as it is shown when he goes through his things. */
export interface Belonging {
  id: string; form: string; kind: Kind; name: string; look: string;
  /** Under its name on the shelf: how many, or that it is in his hand. */
  tag?: string; lit?: boolean; away?: boolean;
  facts?: [string, string][];
  /** What can be done with it here and now. An act may say why it cannot. */
  acts?: { text: string; run(): string | void }[];
  /** The bag closes once it is done. */
  leaves?: boolean;
}
/** What only the game itself can do. */
export interface Reach { bag: Record<ThrowId, number>; held(): ThrowId; hold(id: ThrowId): void; torch(): void; /** Are the goggles on? */ green(): boolean; see(): void }

const THROWN: Record<ThrowId, string> = {
  capsula: 'Vazias, das tuas. Uma no chão tilinta, e quem a ouve vai ver o que foi.', fumo: 'Tapa a vista a toda a gente durante uns segundos. A ti também.',
  atordoar: 'Um clarão e um estoiro. Quem estiver a olhar fica um bom bocado sem ver nada.', fragmentacao: 'Faz um estrago dos grandes, e a banda inteira fica a saber.',
};
const loud = (n: number) => (n <= 0 ? 'nenhum' : n < 7 ? 'quase nenhum' : n < 15 ? 'pouco' : 'ouve-se ao longe');
/** Bombs that stand too near, and about which he has been warned. */
const dared = new WeakSet<object>();
/** Everything he carries, wears or has hidden. */
export function belongings(m: Mission, x: Reach): Belonging[] {
  const p = m.s.player, out: Belonging[] = [], gun = (id: GunId, s: { ammo: number; reserve: number }, o: Partial<Belonging>): Belonging => { const w = ARSENAL[id]; return { id, form: id, kind: 'arma', name: w.name, look: w.about.replace(' A roda do rato aproxima e afasta.', ''), facts: [['No carregador', `${s.ammo} de ${w.size}`], ['De reserva', String(s.reserve)], ['Barulho', loud(w.noise)]], ...o }; };
  for (const id of p.carry) { const hand = !p.away && !p.free && p.weapon.id === id; out.push(gun(id, p.stock[id], { tag: `${p.stock[id].ammo + p.stock[id].reserve} dardos`, lit: hand, acts: [hand ? { text: 'Guardar a arma', run: () => p.hide(true) } : { text: 'Tirar esta arma', run: () => p.draw(id) }] })); }
  if (m.sack) for (const id of m.sack.was.carry) out.push(gun(id, m.sack.was.stock[id], { id: 'saco:' + id, tag: 'No saco escondido', away: true }));
  for (const t of THROWS) if (x.bag[t.id] > 0) { const on = x.held() === t.id; out.push({ id: t.id, form: t.id, kind: 'arma', name: t.id === 'capsula' ? 'Cápsulas' : t.name, look: THROWN[t.id], tag: `${x.bag[t.id]}`, lit: on, acts: on ? undefined : [{ text: 'Passar a atirar isto', run: () => x.hold(t.id) }] }); }
  if (m.bombs > 0) out.push({ id: 'bomba', form: 'bomba', kind: 'arma', name: m.bombs > 1 ? 'Bombas por montar' : 'Bomba por montar', look: 'Uma caixa, dois fios e um comando. Pára onde a queres e segura B até ficar montada: depois só rebenta quando tu mandares. Abre cofres e portas trancadas, põe a dormir quem estiver ao pé, e chama os guardas todos para lá.', tag: `${m.bombs}`, facts: [['Para montar', '3 segundos'], ['Rebenta', 'quando carregas no botão'], ['Barulho', 'ouve-se ao longe']] });
  // ---- those that lie somewhere and wait, each with its button
  m.charges.forEach((q, i) => {
    const d = q.at.distanceTo(p.pos), sure = (one?: number) => () => { const near = one === undefined ? m.gap : d; if (near < 10 && !dared.has(q)) { dared.add(q); return `Estás a ${Math.round(near)} metros, e levas com ela. Afasta-te, ou carrega outra vez se tens a certeza.`; } m.detonate(one); };
    out.push({ id: 'armada:' + i, form: 'bomba', kind: 'arma', name: 'Bomba armada', look: 'Está montada e à tua espera. Carrega no botão quando quiseres que rebente.', tag: `a ${Math.round(d)} m`, lit: true, leaves: true, facts: [['Onde está', q.by], ['Distância', `${Math.round(d)} m${d < 10 ? ', perto demais' : ', estás a salvo'}`]], acts: [{ text: 'Rebentar agora', run: sure(i) }, ...(m.charges.length > 1 ? [{ text: `Rebentar as ${m.charges.length}`, run: sure() }] : [])] });
  });
  // ---- what belongs to him in every mission
  out.push({ id: 'radio', form: 'radio', kind: 'equipamento', name: 'Rádio do Imbondeiro', look: 'Canal 3. É por aqui que ele te fala ao ouvido, e nunca lhe viste a cara.', tag: 'Ligado', acts: m.level.scan ? [{ text: 'Pedir uma dica', run: () => m.scan() }] : undefined });
  out.push({ id: 'lanterna', form: 'lanterna', kind: 'equipamento', name: 'Lanterna', look: 'Com ela vês, e com ela te veem. De lado, mostra o que os dedos deixaram nas coisas.', tag: p.torch ? 'Acesa' : 'Apagada', lit: p.torch, acts: [{ text: p.torch ? 'Apagar' : 'Acender', run: () => x.torch() }] });
  out.push({ id: 'oculos', form: 'oculos', kind: 'equipamento', name: 'Óculos de visão noturna', look: `Com eles vês no escuro, e vês toda a gente através das paredes.`, facts: [['Vermelho', 'vigilantes'], ['Azul', 'as outras pessoas'], ['Amarelo', 'quem procuras']], tag: x.green() ? 'Postos' : 'Guardados', lit: x.green(), acts: [{ text: x.green() ? 'Tirar os óculos' : 'Pôr os óculos', run: () => x.see() }] });
  out.push({ id: 'camara', form: 'camara', kind: 'equipamento', name: 'Câmara do peito', look: 'Grava tudo o que tens à frente. O que ela apanhar vale por prova.', tag: 'A gravar' });
  // ---- clothes: those on him, and those he has worn
  for (const k of new Set([m.suit, m.def.own, ...m.worn])) {
    const s = m.def.suits[k], on = m.suit === k, known = m.burnt.has(k), own = k === m.def.own, at = m.def.zones.filter((z) => z.suits?.includes(k)).map((z) => z.name);
    out.push({ id: 'roupa:' + k, form: 'roupa:' + (WORN[`${m.def.id}.${k}`] ?? 'palanca'), kind: 'roupa', name: s.name, look: `${own ? 'É tua. Com ela és só mais um na rua.' : `Com isto no corpo passas por ${s.name.toLowerCase()}.`}${s.armed ? ' E podes andar de arma na mão.' : ''}${known ? ' Mas já conhecem esta roupa: ou a mudas, ou não te deixas ver.' : ''}`, tag: on ? 'Vestida' : known ? 'Já a conhecem' : 'No saco', lit: on, facts: [['Onde podes estar', at.length ? [...new Set(at)].slice(0, 6).join(', ') : 'Só onde pode estar toda a gente']], acts: on ? undefined : [{ text: 'Vestir', run: () => m.change(k) }] });
  }
  for (const q of m.pocket) out.push({ id: q.id, form: q.id, kind: FORMS[q.id]?.kind ?? 'coisa', name: q.title, look: q.text, facts: q.from ? [['Veio de', q.from]] : undefined });
  const rank = new Map(KINDS.map(([k], i) => [k, i]));
  return out.sort((a, b) => rank.get(a.kind)! - rank.get(b.kind)!);
}

/** Three keys on a ring of wire, out of one. */
function three(key: THREE.Object3D) {
  const g = new THREE.Group(), one = key.getObjectByProperty('isMesh', true) as THREE.Mesh, r = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0022, 8, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9a9da0', metalness: 0.95, roughness: 0.3 }));
  r.position.y = 0.008;
  [0.5, 1.5, 2.3].forEach((a, i) => { const k = one.clone(); k.rotation.set(0, a, i * 0.05); k.position.set(-Math.cos(a) * 0.045, i * 0.007, Math.sin(a) * 0.045); g.add(k); });
  g.add(r);
  return g;
}
const el = (cls: string, to: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };
const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
export type Tab = 'coisas' | 'notas';

/** Going through his things: a shelf, one thing at a time on a table under good light, and the notebook behind the other tab. The world waits. */
export class Bag {
  open = false;
  tab: Tab = 'coisas';
  /** Fingers, not a mouse. */
  finger = false;
  readonly root = h(`<div class="bag" hidden role="dialog" aria-label="O que levas contigo">
    <header><nav><button type="button" data-tab="coisas">${icon('saco')}<span>O que levas</span></button><button type="button" data-tab="notas">${icon('caderno')}<span>Caderno</span></button></nav><p class="kumbu"></p><button type="button" class="shut" aria-label="Fechar">${icon('fechar')}</button></header>
    <section class="shelf"></section>
    <section class="stage"><button type="button" class="flip">${icon('trocar')}<span>Ver o outro lado</span></button></section>
    <section class="about"><small></small><h2></h2><p></p><dl></dl><div class="acts"></div><p class="no" role="status"></p></section>
    <section class="book"></section>
    <footer></footer></div>`);
  private show: Showcase;
  private line: Line;
  private snd: Sound;
  private load: (path: string, whole?: boolean) => Promise<THREE.Object3D>;
  private x: Reach;
  private m: Mission | null = null;
  private list: Belonging[] = [];
  private at = '';
  private kept = new Map<string, Promise<Exhibit>>();
  private pics = new Map<string, HTMLCanvasElement>();
  private jobs: (() => Promise<void>)[] = [];
  private busy = false;
  private round = 0;
  private words: (t: string) => string;
  /** Called when it is shut. */
  closed: () => void = () => undefined;

  constructor(show: Showcase, snd: Sound, x: Reach, load: (path: string, whole?: boolean) => Promise<THREE.Object3D>, words: (t: string) => string) {
    this.show = show; this.snd = snd; this.x = x; this.load = load; this.words = words;
    document.body.append(this.root);
    this.line = new Line(snd, words);
    this.root.querySelector('.book')!.append(this.line.root);
    const q = <T extends HTMLElement>(s: string) => this.root.querySelector<T>(s)!;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-tab]')) b.onclick = () => { this.snd.paper(); this.turn(b.dataset.tab as Tab); };
    q('.shut').onclick = () => this.close();
    q('.flip').onclick = () => { this.show.flip(); this.snd.click(0, 2100, 0.2); };
    const s = q('.stage'), tips = new Map<number, { x: number; y: number; t: number }>();
    s.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; s.setPointerCapture(e.pointerId); tips.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); this.show.grab(true); s.classList.add('held'); });
    s.addEventListener('pointermove', (e) => {
      const p = tips.get(e.pointerId);
      if (!p) return;
      const o = [...tips.values()].find((t) => t !== p), dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (o) this.show.closer(Math.hypot(e.clientX - o.x, e.clientY - o.y) / Math.max(20, Math.hypot(p.x - o.x, p.y - o.y))); else this.show.turn(dx, dy, e.timeStamp - p.t);
      p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
    });
    for (const k of ['pointerup', 'pointercancel'] as const) s.addEventListener(k, (e) => { tips.delete(e.pointerId); if (!tips.size) { this.show.grab(false); s.classList.remove('held'); } });
    s.addEventListener('dblclick', () => this.show.flip());
    s.addEventListener('wheel', (e) => { e.preventDefault(); this.show.closer(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  }

  /** Opens it for this mission, at one of its two sides. */
  look(m: Mission, tab: Tab) {
    this.m = m;
    this.open = true;
    this.root.hidden = false;
    this.root.classList.toggle('finger', this.finger);
    this.round++;
    this.root.querySelector('.kumbu')!.textContent = kz(m.story.money);
    this.fill();
    this.turn(tab);
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.root.hidden = true;
    this.jobs.length = 0;
    this.show.rest();
    for (const e of this.kept.values()) void e.then((q) => q.dispose(), () => undefined);
    this.kept.clear();
    this.at = '';
    this.closed();
  }
  /** Nothing of this round is left. */
  forget() { this.close(); this.pics.clear(); this.m = null; }

  private turn(tab: Tab) {
    this.tab = tab;
    this.root.dataset.tab = tab;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-tab]')) b.setAttribute('aria-current', String(b.dataset.tab === tab));
    this.root.querySelector('footer')!.textContent = tab === 'notas' ? (this.finger ? 'Toca numa folha para a ler. Puxa-a para cima ou para baixo para a mudares de corda.' : 'Clica numa folha para a ler. Arrasta-a para outra corda, conforme te importa. N ou Esc fecha.') : this.finger ? 'Arrasta para rodar. Dois dedos aproximam.' : 'Arrasta para rodar, a roda aproxima. I mostra o que levas, N o caderno, Esc fecha.';
    if (tab === 'notas') this.line.hang(this.m!);
  }
  /** Puts everything on the shelf. */
  private fill() {
    const shelf = this.root.querySelector<HTMLElement>('.shelf')!, was = this.at;
    this.list = belongings(this.m!, this.x);
    shelf.replaceChildren();
    for (const [k, t] of KINDS) {
      const l = this.list.filter((b) => b.kind === k);
      if (!l.length) continue;
      el('', shelf, 'h3').textContent = t;
      const row = el('row', shelf);
      for (const b of l) {
        const e = el(`tile${b.lit ? ' lit' : ''}${b.away ? ' away' : ''}`, row, 'button') as HTMLButtonElement;
        e.type = 'button';
        e.dataset.id = b.id;
        el('pic', e, 'i');
        el('', e, 'b').textContent = b.name;
        if (b.tag) el('', e, 'small').textContent = b.tag;
        e.onclick = () => { this.snd.click(0, 1900, 0.22); this.pick(b.id); };
        const done = this.pics.get(this.key(b));
        if (done) e.firstElementChild!.append(this.copy(done)); else this.jobs.push(() => this.shoot(b, e));
      }
    }
    this.pick(this.list.some((b) => b.id === was) ? was : (this.list.find((b) => b.lit) ?? this.list[0]).id, true);
    void this.pump();
  }
  private key(b: Belonging) { return b.form + (FORMS[b.form]?.make ? JSON.stringify(this.m!.s.secret) : ''); }
  private copy(c: HTMLCanvasElement) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); return o; }
  private async shoot(b: Belonging, e: HTMLElement) {
    const k = this.key(b), q = await this.make(b), n = Math.round(Math.min(2, devicePixelRatio) * 84);
    if (!this.open) return;
    const c = this.pics.get(k) ?? this.show.photo(q, this.pose(b), n);
    this.pics.set(k, c);
    e.firstElementChild!.replaceChildren(this.copy(c));
  }
  private pose(b: Belonging): [number, number] { return b.form.startsWith('roupa:') ? [18, 3] : FORMS[b.form]?.pose ?? [24, 14]; }
  /** One after the other, so that the shelf fills while one is already looking at something. */
  private async pump() {
    if (this.busy) return;
    this.busy = true;
    while (this.jobs.length && this.open) { const j = this.jobs.shift()!; try { await j(); } catch (e) { console.warn('bag', e); } await new Promise((r) => setTimeout(r, 0)); }
    this.busy = false;
  }
  private make(b: Belonging): Promise<Exhibit> {
    const k = this.key(b);
    let p = this.kept.get(k);
    if (!p) this.kept.set(k, (p = (async () => {
      if (b.form.startsWith('roupa:')) { const [who, white] = b.form.slice(6).split(':'); return this.show.suit(await this.load('people/' + who, true), !!white); }
      const f = FORMS[b.form] ?? { kind: 'coisa', model: 'props/mala' };
      if (f.make) return this.show.thing(f.make(this.m!.s.secret), true);
      const o = await this.load(f.model!);
      return this.show.thing(b.form === 'chaves' ? three(o) : b.form === 'taca_falsa' ? snap(o.clone()) : o);
    })()));
    return p;
  }
  /** Takes one thing off the shelf. */
  private pick(id: string, quiet = false) {
    const b = this.list.find((q) => q.id === id)!, box = this.root.querySelector<HTMLElement>('.about')!, turn = this.round, same = this.at === id && quiet;
    this.at = id;
    for (const e of this.root.querySelectorAll<HTMLElement>('.tile')) e.setAttribute('aria-current', String(e.dataset.id === id));
    box.querySelector('small')!.textContent = KINDS.find(([k]) => k === b.kind)![1];
    box.querySelector('h2')!.textContent = b.name;
    box.querySelector('p')!.textContent = this.words(b.look);
    box.querySelector('dl')!.replaceChildren(...(b.facts ?? []).flatMap(([a, v]) => { const d = document.createElement('dt'), t = document.createElement('dd'); d.textContent = a; t.textContent = v; return [d, t]; }));
    const no = box.querySelector<HTMLElement>('.no')!;
    no.textContent = '';
    box.querySelector('.acts')!.replaceChildren(...(b.acts ?? []).map((a) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = a.text; e.onclick = () => { const why = a.run(); if (why) { no.textContent = why; this.snd.refuse(); return; } this.snd.rustle(); if (b.id === 'radio' || b.leaves) this.close(); else this.fill(); }; return e; }));
    this.root.querySelector('.flip')!.classList.toggle('worth', !!FORMS[b.form]?.back);
    if (same && this.shown === this.key(b)) return;
    void this.make(b).then((e) => { if (this.open && this.at === id && this.round === turn) { this.shown = this.key(b); this.show.put(e, this.pose(b)); } }, () => undefined);
  }
  private shown = '';
  /** Keys while it is open. */
  press(code: string) {
    if (code === 'Escape' && this.tab === 'notas' && this.line.shut()) return;
    if (code === 'Escape' || (code === 'KeyI' && this.tab === 'coisas') || (code === 'KeyN' && this.tab === 'notas')) return this.close();
    if (code === 'KeyI' || code === 'KeyN' || code === 'Tab') return this.turn(code === 'KeyI' ? 'coisas' : code === 'KeyN' ? 'notas' : this.tab === 'notas' ? 'coisas' : 'notas');
    if (this.tab !== 'coisas') return;
    const i = this.list.findIndex((b) => b.id === this.at), d = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[code];
    if (d) { const b = this.list[(i + d + this.list.length) % this.list.length]; this.pick(b.id); this.root.querySelector(`[data-id="${b.id}"]`)?.scrollIntoView({ block: 'nearest' }); } else if (code === 'KeyF' || code === 'Space') this.show.flip(); else if (code === 'Enter') this.root.querySelector<HTMLButtonElement>('.about .acts button')?.click();
  }
  /** A picture of the table, below everything that is written. */
  frame(dt: number) {
    const s = this.root.querySelector('.stage')!.getBoundingClientRect(), low = innerHeight < 541 ? 50 : 0;
    this.show.frame(dt, this.tab === 'coisas' ? { x: s.left / innerWidth, y: 1 - (s.bottom - low) / innerHeight, w: s.width / innerWidth, h: (s.height - low) / innerHeight } : { x: 0, y: 0, w: 1, h: 1 }, this.tab === 'coisas');
  }
}
