import { ANGOLA, PINS, SABLE } from './atlas';
import { ARSENAL, PRIMARY, type GunId } from './arsenal';
import { LEVELS, MISSIONS, type Difficulty, type MissionDef } from './missions';
import type { Result } from './mission';
import { kz, type Keep } from './story';

/** A game that was put aside: by the player, or by itself whenever something has been achieved. */
export interface Slot { /** When, in milliseconds. */ at: number; auto: boolean; keep: Keep }
/** What the player has been up to, over all games. */
export interface Tally { time: number; runs: number; wins: number; seen: number; shots: number }
/** What the player keeps between visits. */
export interface Save { /** Which kind of save this is. */ v: number; /** What he calls himself. */ name: string; slots: Slot[]; tally: Tally; medals: string[]; /** Language of the voices; empty for none at all. */ tongue: string; q: string; sens: number; /** How much the movement of the mouse is rounded off, 0..1. */ soft: number; aim: number; invert: boolean; raw: boolean; toggle: boolean; /** As many pictures as the screen can show, instead of sixty a second. */ fast: boolean; dot: boolean; fov: number; gun: GunId; vol: number; subs: boolean; level: string; climbed: boolean; /** Where one began again, in games of before there were slots. */ run: Keep | null; best: Record<string, { stars: number; time: number; ending?: string }> }
const KEY = 'palanca.negra', OLD = 'voidstrike.unidade7';
export function load(): Save {
  const s: Save = { v: 0, name: '', slots: [], tally: { time: 0, runs: 0, wins: 0, seen: 0, shots: 0 }, medals: [], tongue: 'ao', q: 'auto', sens: 1, soft: 0.5, aim: 0.85, invert: false, raw: true, toggle: false, fast: false, dot: true, fov: 86, gun: 'carbine', vol: 0.9, subs: true, level: 'medio', climbed: false, run: null, best: {} };
  // settings of the earlier version are kept, its results are not
  try { const now = localStorage.getItem(KEY); Object.assign(s, JSON.parse(now ?? localStorage.getItem(OLD) ?? '{}')); if (!now) { s.best = {}; s.climbed = false; } } catch { /* storage can be off */ }
  // until then there was one language only, so nobody had chosen it
  if (!s.v && s.tongue) s.tongue = 'ao';
  // the parts of the missions have changed since, and nobody wants to wake up in the wrong one
  if (s.v < 2) { s.run = null; s.slots = []; }
  s.v = 2;
  s.level = { recruta: 'facil', operacional: 'medio', fantasma: 'dificil' }[s.level] ?? s.level;
  if (!LEVELS.some((l) => l.id === s.level)) s.level = 'medio';
  if (s.run) { s.slots.push({ at: Date.now(), auto: true, keep: s.run }); s.run = null; }
  s.slots = s.slots.filter((q) => MISSIONS.find((m) => m.id === q.keep?.id)?.acts?.[q.keep.act]).sort((a, b) => b.at - a.at);
  if (!PRIMARY.includes(s.gun)) s.gun = 'carbine';
  return s;
}
/** Says whether the browser let it be written down. */
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
/** How many games of his own making a player can keep. */
const SLOTS = 12;
/** Puts a game aside. There is one automatic record for each mission, always the latest. */
export function record(s: Save, keep: Keep, auto: boolean) {
  if (auto) s.slots = s.slots.filter((q) => !(q.auto && q.keep.id === keep.id));
  s.slots.unshift({ at: Date.now(), auto, keep });
  const own = s.slots.filter((q) => !q.auto);
  if (own.length > SLOTS) s.slots.splice(s.slots.indexOf(own.at(-1)!), 1);
  return store(s);
}

export type Page = 'inicio' | 'missoes' | 'missao' | 'abertura' | 'guardados' | 'perfil' | 'treino' | 'definicoes' | 'comandos' | 'pausa' | 'resultado' | 'erro';
export interface Calls {
  /** Loads the place of a mission (or the training floor) and says when it is ready. */
  prepare(m: MissionDef | null): Promise<void>;
  enter(m: MissionDef | null, from?: Keep): void;
  resume(): void;
  restart(): void;
  quit(): void;
  options(): void;
  /** Puts the game aside; says why not, if it cannot be done now. */
  record(): string;
  /** Seconds played since it was last put aside. */
  loose(): number;
}

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} de 5 estrelas">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
const KEYS: [string, [string, string][]][] = [
  ['Mover', [['W A S D', 'andar'], ['Shift', 'correr (faz barulho)'], ['C', 'agachar'], ['Q E', 'espreitar para os lados']]],
  ['Arma', [['Rato', 'apontar'], ['Botão esquerdo', 'disparar'], ['Botão direito', 'usar a mira'], ['Roda', 'ampliar a mira, ou trocar de arma'], ['Shift a apontar', 'suster a respiração'], ['1 2', 'arma principal, pistola'], ['R', 'recarregar'], ['G', 'atirar granada (mantém para ver o arco)'], ['H', 'escolher o que atiras'], ['F', 'lanterna']]],
  ['Jogo', [['Esc', 'pausa'], ['P', 'imagens por segundo']]],
  ['Agir', [['V', 'falar, usar, abrir, apanhar, eliminar por trás'], ['X', 'mudar de roupa, empurrar, largar'], ['1 a 9', 'responder numa conversa, escolher um plano'], ['Z', 'guardar ou tirar a arma'], ['B', 'esconder o saco das armas'], ['N', 'caderno com as pistas, e o que levas no bolso'], ['M', 'mapa: os sítios, os trilhos e o que fazer a seguir; um clique marca um sítio teu'], ['O', 'os teus planos: escolher um caminho, ou mudar de ideias'], ['T', 'pedir uma dica e ver o que há à volta'], ['Tab', 'ver o que falta fazer']]],
  ['Lutar', [['Z', 'guardar a arma, para teres as mãos livres'], ['Botão esquerdo', 'murro; seguidos, um de cada lado'], ['Botão direito', 'defender'], ['V por trás', 'agarrar e enforcar (mantém a tecla até ao fim)'], ['V num homem tonto', 'agarrar de frente']]],
  ['Jipe', [['W S', 'acelerar, travar e recuar'], ['A D', 'virar'], ['Espaço', 'travão de mão'], ['H', 'buzina'], ['F', 'faróis'], ['V', 'entrar e sair, com o jipe parado']]],
];

const RANKS: [number, string][] = [[0, 'Candengue'], [3, 'Kamba de confiança'], [8, 'Mano do bairro'], [13, 'Kota de respeito'], [18, 'Palanca Negra']];
const MEDALS: [string, string, string][] = [
  ['primeiro', 'Primeiro salo', 'Acaba uma missão.'], ['fantasma', 'Ninguém te viu', 'Acaba uma missão sem ninguém te topar.'], ['acidente', 'Foi sem querer', 'Faz o mambo parecer um acidente.'],
  ['calado', 'Nem um tiro', 'Acaba uma missão sem disparar.'], ['adiantado', 'Com tempo de sobra', 'Acaba com mais de quinze minutos no relógio.'], ['cinco', 'Cinco estrelas', 'Saca as cinco estrelas numa missão.'], ['volta', 'Volta a Angola', 'Acaba as quatro missões.'],
];
/** When something happened, as one would say it. */
const when = (t: number) => {
  const d = new Date(t), now = new Date(), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((day(now) - day(d)) / 864e5), at = `às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${k === 0 ? 'hoje' : k === 1 ? 'ontem' : d.toLocaleDateString('pt', { day: 'numeric', month: 'long', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) })} ${at}`;
};
const span = (s: number) => (s < 30 ? '0 min' : s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const LOGO = `<svg class="crest" viewBox="0 0 120 120" aria-hidden="true">${SABLE}</svg><span class="word"><b>Palanca</b><b>Negra</b></span>`;

export class Menu {
  /** Languages in which the voices have been recorded, by folder. */
  tongues: Record<string, string> = { ao: 'Português de Angola' };
  root = h(`<div class="menu"><div class="art" aria-hidden="true"></div><header class="top"><button type="button" class="logo" aria-label="Palanca Negra, início">${LOGO}</button><nav aria-label="Menu"></nav><button type="button" class="who"></button></header><main tabindex="-1"></main><footer></footer></div>`);
  save: Save;
  page: Page = 'inicio';
  private calls: Calls;
  private base: string;
  private nav: HTMLElement;
  private main: HTMLElement;
  private who: HTMLButtonElement;
  private inGame = false;
  private ticket = 0;
  private info = '';
  /** Files loaded and asked for: now, and when the current wait began. */
  private files = [0, 0];
  private from = [0, 0];
  private part = 0;
  private waiting: HTMLButtonElement | null = null;
  private mission: MissionDef | null = null;

  constructor(save: Save, base: string, calls: Calls) {
    this.save = save;
    this.base = base;
    this.calls = calls;
    this.nav = this.root.querySelector('nav')!;
    this.main = this.root.querySelector('main')!;
    this.who = this.root.querySelector('.who')!;
    this.who.onclick = () => this.open('perfil');
    this.root.querySelector<HTMLButtonElement>('.logo')!.onclick = () => { if (!this.inGame) this.open('inicio'); };
    document.body.append(this.root);
    this.open('inicio');
  }
  get visible() { return !this.root.hidden; }
  /** Does a picture of its own cover the whole screen? Then nothing has to be drawn behind it. */
  get covers() { return this.visible && !this.inGame && this.page !== 'erro'; }
  get level(): Difficulty { return LEVELS.find((l) => l.id === this.save.level)!; }
  close() { this.root.hidden = true; }
  /** One line about the machine, at the foot of the menu. */
  machine(t: string) { this.info = t; this.root.querySelector('footer')!.textContent = t; const o = this.main.querySelector('output'); if (o) o.textContent = t; }

  private get stars() { return MISSIONS.reduce((n, m) => n + (this.save.best[m.id]?.stars ?? 0), 0); }
  private get rank() { return RANKS.filter(([n]) => this.stars >= n).at(-1)![1]; }
  /** Shows the place of a mission behind everything. */
  private art(m: MissionDef | null) { const a = this.root.querySelector<HTMLElement>('.art')!, u = `url("${this.base}arte/${m?.map ?? 'capa'}.webp")`; if (a.style.backgroundImage !== u) a.style.backgroundImage = u; }

  open(page: Page, o: { result?: Result; mission?: MissionDef | null; error?: string; keep?: Keep } = {}) {
    this.page = page;
    this.root.hidden = false;
    if (page === 'pausa') this.inGame = true;
    if (page === 'inicio' || page === 'resultado') this.inGame = false;
    this.root.dataset.page = page;
    this.root.classList.toggle('playing', this.inGame);
    const items: [string, string][] = this.inGame
      ? [['pausa', 'Pausa'], ['guardados', 'Jogos guardados'], ['definicoes', 'Definições'], ['comandos', 'Comandos']]
      : [['inicio', 'Início'], ['missoes', 'Missões'], ['guardados', 'Jogos guardados'], ['treino', 'Treino'], ['definicoes', 'Definições'], ['comandos', 'Comandos']];
    const here = page === 'missao' || page === 'abertura' || page === 'resultado' ? 'missoes' : page;
    this.nav.replaceChildren(...items.map(([id, t]) => {
      const b = h(`<button type="button">${t}</button>`) as HTMLButtonElement;
      if (id === here) b.setAttribute('aria-current', 'page');
      b.onclick = () => this.open(id as Page);
      return b;
    }));
    this.who.innerHTML = `<span><b>${esc(this.save.name || 'Mano sem nome')}</b><small>${this.rank}</small></span><i>${this.stars}</i>`;
    this.who.setAttribute('aria-label', `Perfil. ${this.stars} estrelas`);
    if (page === 'inicio') this.art(null); else if (o.mission) this.art(o.mission); else if (page === 'resultado') this.art(this.mission);
    const draw: Record<Page, () => HTMLElement[]> = {
      inicio: () => this.home(), missoes: () => this.campaign(), missao: () => this.briefing(o.mission ?? this.mission!), abertura: () => this.opening(o.mission ?? this.mission!, o.keep), guardados: () => this.shelf(), perfil: () => this.profile(), treino: () => this.training(), definicoes: () => this.settings(), comandos: () => this.controls(),
      pausa: () => this.paused(), resultado: () => this.results(o.result!), erro: () => [h(`<h2>O jogo não abriu</h2>`), h(`<p class="lead">${o.error}</p>`)],
    };
    this.main.replaceChildren(...draw[page]());
    this.main.scrollTop = 0;
  }
  private button(t: string, kind: 'go' | 'ghost' | 'link', run: () => void) { const b = h(`<button type="button" class="${kind}">${t}</button>`) as HTMLButtonElement; b.onclick = run; return b; }

  // ---- the hall
  private home() {
    const last = this.save.slots[0], next = MISSIONS.find((m) => !this.save.best[m.id]) ?? MISSIONS[0], m = last ? MISSIONS.find((q) => q.id === last.keep.id)! : next, hero = h('<section class="hero"></section>'), row = h('<div class="row"></div>');
    if (last) {
      const k = last.keep, left = m.limit ? m.limit.min[Math.max(0, LEVELS.findIndex((l) => l.id === k.level))] * 60 - k.time : null;
      hero.append(h(`<p class="kicker">Ficaste aqui, ${when(last.at)}</p>`), h(`<h2>${m.title}</h2>`), h(`<p class="lead">Parte ${k.act + 1}: ${m.acts![k.act].title}. ${m.acts![k.act].about}</p>`), h(`<dl class="facts"><div><dt>Jogaste</dt><dd>${span(k.time)}</dd></div>${left !== null ? `<div><dt>Faltam</dt><dd>${span(Math.max(420, left))}</dd></div>` : ''}<div><dt>Kumbu</dt><dd>${kz(k.money)}</dd></div><div><dt>Nível</dt><dd>${LEVELS.find((l) => l.id === k.level)?.name ?? ''}</dd></div></dl>`));
      row.append(this.button('Continuar', 'go', () => this.resume(last)), this.button('Escolher outra missão', 'ghost', () => this.open('missoes')));
    } else {
      hero.append(h(`<p class="kicker">${this.stars ? 'Missão que se segue' : 'Primeira vez aqui? Começa por esta'}</p>`), h(`<h2>${m.title}</h2>`), h(`<p class="lead">${m.brief[0]}</p>`));
      row.append(this.button('Jogar', 'go', () => this.open('missao', { mission: m })), this.button('Ver todas as missões', 'ghost', () => this.open('missoes')));
    }
    hero.append(row);
    const road = h('<section class="road"><h3>A Máscara da Palanca</h3><ol></ol></section>'), ol = road.lastElementChild!;
    for (const q of MISSIONS) {
      const b = this.save.best[q.id], li = h(`<li class="${b ? 'done' : q === next ? 'next' : ''}"><button type="button"><img alt="" width="160" height="90" src="${this.base}maps/${q.map}/photo.webp"><span><small>${q.n}. ${q.province}</small><b>${q.title}</b>${b ? stars(b.stars) : `<small>${q === next ? 'A seguir' : 'Por jogar'}</small>`}</span></button></li>`);
      li.querySelector('button')!.onclick = () => this.open('missao', { mission: q });
      ol.append(li);
    }
    const t = this.save.tally;
    return [hero, road, h(`<p class="tape"><span><b>${this.stars}</b> de ${MISSIONS.length * 5} estrelas</span><span><b>${this.save.slots.length}</b> ${this.save.slots.length === 1 ? 'jogo guardado' : 'jogos guardados'}</span><span><b>${span(t.time)}</b> de jogo</span><span><b>${this.save.medals.length}</b> de ${MEDALS.length} medalhas</span></p>`)];
  }
  private resume(s: Slot) { const m = MISSIONS.find((q) => q.id === s.keep.id)!; this.save.level = s.keep.level; this.inGame = false; this.open('abertura', { mission: m, keep: s.keep }); }

  private campaign() {
    const next = MISSIONS.find((m) => !this.save.best[m.id]) ?? MISSIONS[0];
    const two = h('<div class="atlas"><div class="cards"></div><div class="map"></div></div>'), list = two.firstElementChild as HTMLElement;
    const pin = (m: MissionDef) => { const [x, y] = PINS[m.id]; return `<g class="pin${this.save.best[m.id] ? ' done' : ''}" data-id="${m.id}" transform="translate(${x} ${y})"><path d="M0 0H${m.id === 'maiombe' ? 34 : 26}"/><circle r="11"/><text y="5">${m.n}</text><text class="name" x="${m.id === 'maiombe' ? 40 : 32}" y="6">${m.province}</text></g>`; };
    two.lastElementChild!.innerHTML = `<svg viewBox="-8 -8 512 572" role="img" aria-label="Mapa de Angola com as quatro missões: ${MISSIONS.map((m) => m.province).join(', ')}"><path class="land" d="${ANGOLA}"/>${MISSIONS.map(pin).join('')}</svg>`;
    const light = (id: string | null) => two.querySelectorAll<SVGElement>('.pin').forEach((p) => p.classList.toggle('on', p.dataset.id === (id ?? next.id)));
    for (const m of MISSIONS) {
      const b = this.save.best[m.id], n = this.save.slots.filter((q) => q.keep.id === m.id).length, l = m.limit?.min[LEVELS.indexOf(this.level)];
      const c = h(`<button type="button" class="poster"><img alt="" width="640" height="360" src="${this.base}maps/${m.map}/photo.webp"><span class="txt"><small>${m.n}. ${m.province}</small><b>${m.title}</b><small>${m.when}</small><span class="foot">${b ? `${stars(b.stars)}<small>${clock(b.time)}</small>` : `<small class="new">${m === next ? 'Começa por aqui' : 'Por jogar'}</small>`}${l ? `<small>Prazo: ${l} min</small>` : ''}${n ? `<small>${n === 1 ? '1 jogo guardado' : `${n} jogos guardados`}</small>` : ''}</span></span></button>`);
      c.onclick = () => this.open('missao', { mission: m });
      c.onpointerenter = c.onfocus = () => light(m.id);
      c.onpointerleave = c.onblur = () => light(null);
      list.append(c);
    }
    two.querySelectorAll<SVGElement>('.pin').forEach((p) => { p.onclick = () => this.open('missao', { mission: MISSIONS.find((m) => m.id === p.dataset.id)! }); p.onpointerenter = () => light(p.dataset.id!); p.onpointerleave = () => light(null); });
    light(null);
    return [h('<h2>Missões</h2>'), h('<p class="lead">Há uma máscara de ouro que toda a gente jura que viu, e ninguém sabe onde está. Quatro sócios estão a facturar bué com cópias perfeitas dela. Cada salo leva-te ao seguinte, e a voz que te dá as ordens sabe mais do que diz.</p>'), two];
  }

  private pickLevel() {
    const f = h('<fieldset class="levels"><legend>Dificuldade</legend><div></div><dl></dl></fieldset>'), box = f.querySelector('div')!, dl = f.querySelector('dl')!;
    const tell = () => { const l = this.mission?.limit?.min[LEVELS.indexOf(this.level)]; dl.innerHTML = [...(l ? [['Prazo', `${l} minutos`]] : []), ...this.level.facts].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); };
    for (const l of LEVELS) {
      const r = h(`<label><input type="radio" name="nivel" value="${l.id}"${l.id === this.save.level ? ' checked' : ''}><span>${l.name}</span></label>`);
      r.querySelector('input')!.onchange = () => { this.save.level = l.id; store(this.save); tell(); };
      box.append(r);
    }
    tell();
    return f;
  }

  private pair() { const d = h('<div class="pair"></div>'); d.append(this.pickLevel(), this.pickGun()); return d; }
  private pickGun() {
    const f = h('<fieldset class="levels"><legend>Arma principal</legend><div></div><p></p></fieldset>'), box = f.querySelector('div')!, p = f.querySelector('p')!;
    for (const id of PRIMARY) {
      const w = ARSENAL[id], r = h(`<label><input type="radio" name="arma" value="${id}"${id === this.save.gun ? ' checked' : ''}><span>${w.name}</span></label>`);
      r.querySelector('input')!.onchange = () => { this.save.gun = id; store(this.save); p.textContent = w.about; };
      box.append(r);
    }
    p.textContent = ARSENAL[this.save.gun].about;
    return f;
  }

  /** A button that waits for the place to load. */
  private start(m: MissionDef | null, text: string, from?: Keep) {
    const b = h('<button type="button" class="go" id="go" disabled>A carregar…</button>') as HTMLButtonElement, t = ++this.ticket;
    this.waiting = b;
    this.from = [...this.files];
    this.part = 0;
    this.calls.prepare(m).then(() => { if (t !== this.ticket) return; b.disabled = false; b.textContent = text; b.focus({ preventScroll: true }); }, (e) => { console.error(e); if (t === this.ticket) b.textContent = 'Não deu para carregar'; });
    b.onclick = () => this.calls.enter(m, from);
    return b;
  }

  /** Called whenever a file arrives. */
  progress(got: number, all: number) {
    this.files = [got, all];
    if (!this.waiting?.disabled) return;
    this.part = Math.max(this.part, Math.min(0.99, (got - this.from[0]) / Math.max(1, all - this.from[1])));
    this.waiting.textContent = this.part >= 0.99 ? 'A preparar…' : `A carregar ${Math.floor(this.part * 100)}%`;
    this.waiting.style.setProperty('--p', `${this.part * 100}%`);
  }

  private briefing(m: MissionDef) {
    this.mission = m;
    this.art(m);
    // while the player reads, the place is already on its way
    void this.calls.prepare(m).catch(() => undefined);
    const T = m.people.filter((p) => p.role === 'target'), two = h('<div class="brief file"><div class="story"></div><aside></aside></div>'), story = two.firstElementChild!, side = two.lastElementChild!;
    for (const p of m.brief) story.append(h(`<p>${p}</p>`));
    story.append(h(`<h3>O que tens de fazer</h3>`), h(`<ul class="goals-list"><li>Elimina ${T[0].name}</li>${m.items.filter((i) => i.goal).map((i) => `<li>${i.goal}</li>`).join('')}${(m.extra ?? []).map((e) => `<li class="opt">${e.text}</li>`).join('')}${m.talk ? '<li class="opt">Ouve a conversa no escritório</li>' : ''}<li>Baza sem dar nas vistas</li></ul>`), ...(m.acts ? [h(`<h3>${m.acts.length} partes</h3>`), h(`<ol class="acts">${m.acts.map((a) => `<li><b>${a.title}</b><span>${a.about}</span></li>`).join('')}</ol>`)] : []));
    for (const t of T) side.append(h(`<figure><img alt="" width="360" height="450" src="${this.base}people/${t.model}.webp"><figcaption><b>${t.name}</b>${t.brief}</figcaption></figure>`));
    side.append(this.pickLevel(), this.pickGun());
    const row = h('<div class="row"></div>'), own = this.save.slots.filter((q) => q.keep.id === m.id)[0];
    if (own) row.append(this.button(`Continuar: ${m.acts![own.keep.act].title}`, 'go', () => this.resume(own)), this.button('Começar do zero', 'ghost', () => this.open('abertura', { mission: m })));
    else row.append(this.button('Ouvir a história', 'go', () => this.open('abertura', { mission: m })));
    row.append(this.button('Voltar às missões', 'link', () => this.open('missoes')));
    return [h(`<p class="kicker">${m.n}. ${m.province}. ${m.place}. ${m.when}.</p>`), h(`<h2>${m.title}</h2>`), two, row];
  }

  /** Before a mission: who wants what, why it falls to the player, by when, and where to start. Or where he left off. */
  private opening(m: MissionDef, k?: Keep) {
    this.mission = m;
    this.art(m);
    const box = h('<article class="opening"><div class="tale"></div><aside></aside></article>'), tale = box.firstElementChild!, side = box.lastElementChild!, row = h('<div class="row"></div>'), i = m.intro, min = m.limit?.min[LEVELS.indexOf(this.level)];
    const clock_ = (n: number, text: string) => side.append(h(`<p class="limit"><b>${n}</b><span>${text}</span></p>`)), facts = (l: [string, string][]) => side.append(h(`<dl class="why">${l.map(([a, b], k) => `<div${k === l.length - 1 ? ' class="lead"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`));
    if (k) {
      const a = m.acts![k.act], left = m.limit && min ? Math.max(420, min * 60 - k.time) : null, plan = a.plans?.list.find((p) => p.id === k.plans?.[String(k.act)]), note = k.notes.at(-1);
      tale.append(h(`<p class="kicker">Missão ${m.n}. ${m.title}. Onde ficaste</p>`), h(`<h2>${a.title}</h2>`), h(`<p>${a.about}</p>`));
      if (plan) tale.append(h(`<p>O teu plano: <b>${plan.name}</b>. ${plan.about}</p>`));
      if (left !== null) clock_(Math.ceil(left / 60), `minutos que te sobram. ${m.limit!.by}.`);
      facts([['No bolso', kz(k.money)], ['Vestido de', m.suits[k.suit]?.name ?? ''], ...(note ? [[`A última coisa que apontaste: ${note.title}`, note.text] as [string, string]] : [])]);
      row.append(this.start(m, 'Bora continuar', k));
    } else {
      tale.append(h(`<p class="kicker">Missão ${m.n}. ${m.province}. ${m.when}</p>`), h(`<h2>${m.title}</h2>`), ...(i?.story ?? m.brief).map((t) => h(`<p>${t}</p>`)));
      if (min) clock_(min, `minutos, e nem mais um. ${m.limit!.why}`);
      if (i) facts([['Porquê tu', i.you], ['O que tens de fazer', i.goal], ['Por onde começar', i.lead]]);
      row.append(this.start(m, 'Começar a missão'));
    }
    row.append(this.button('Voltar', 'link', () => this.open('missao', { mission: m })));
    return [box, row];
  }

  // ---- what has been put aside
  private shelf() {
    const list = h('<ul class="slots"></ul>'), all = this.save.slots, out: HTMLElement[] = [h('<h2>Jogos guardados</h2>')];
    if (this.inGame) out.push(this.state());
    else out.push(h(`<p class="lead">O jogo guarda sozinho sempre que cumpres alguma coisa. Na pausa podes guardar tu, onde quiseres. Fica tudo neste navegador.</p>`));
    for (const q of all) {
      const m = MISSIONS.find((x) => x.id === q.keep.id)!, k = q.keep, a = m.acts![k.act], l = m.limit?.min[Math.max(0, LEVELS.findIndex((x) => x.id === k.level))], li = h(`<li><img alt="" width="160" height="90" src="${this.base}maps/${m.map}/photo.webp"><div><b>${m.title}</b><span>Parte ${k.act + 1}: ${a.title}</span><small>Guardado ${when(q.at)}${q.auto ? ', pelo jogo' : ', por ti'}</small></div><dl><div><dt>Jogaste</dt><dd>${span(k.time)}</dd></div>${l ? `<div><dt>Faltam</dt><dd>${span(Math.max(420, l * 60 - k.time))}</dd></div>` : ''}<div><dt>Nível</dt><dd>${LEVELS.find((x) => x.id === k.level)?.name ?? ''}</dd></div></dl><p></p></li>`), box = li.lastElementChild!;
      const del = this.button('Apagar', 'link', () => { if (del.dataset.sure) { this.save.slots = this.save.slots.filter((x) => x !== q); store(this.save); this.open('guardados'); } else { del.dataset.sure = '1'; del.textContent = 'Apagar mesmo?'; } });
      box.append(this.button('Carregar', 'ghost', () => this.resume(q)), del);
      list.append(li);
    }
    out.push(all.length ? list : h('<p class="note">Ainda não há nenhum jogo guardado. Joga um bocado, e ele aparece aqui.</p>'));
    return out;
  }
  /** Is what has been done safe? */
  private state() {
    const s = this.calls.loose(), last = this.save.slots.find((q) => q.keep.id === this.mission?.id), box = h('<section class="record"></section>'), note = h('<p role="status"></p>');
    const tell = (t?: string) => { const n = this.calls.loose(), l = this.save.slots.find((q) => q.keep.id === this.mission?.id); box.classList.toggle('open', n > 20 || !l); note.innerHTML = t ?? (!l ? '<b>Por guardar.</b> Se saíres agora, perdes tudo o que fizeste.' : n > 20 ? `<b>Por guardar há ${span(n)}.</b> O último registo é de ${when(l.at)}.` : `<b>Está tudo guardado</b>, ${when(l.at)}.`); };
    void s; void last;
    tell();
    box.append(note, this.button('Guardar jogo', 'ghost', () => { const no = this.calls.record(); tell(no ? `<b>Agora não dá.</b> ${no}` : undefined); }));
    return box;
  }

  private profile() {
    const s = this.save, t = s.tally, f = h(`<form class="name"><label>Como te chamas?<input name="n" maxlength="18" autocomplete="off" placeholder="Mano sem nome"></label></form>`), n = f.querySelector('input')!;
    n.value = s.name;
    n.oninput = () => { s.name = n.value.trim(); store(s); this.who.querySelector('b')!.textContent = s.name || 'Mano sem nome'; };
    f.onsubmit = (e) => e.preventDefault();
    const next = RANKS.find(([k]) => k > this.stars), fact = (a: string, b: string | number) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    return [h('<h2>Perfil</h2>'), f, h(`<p class="lead"><b>${this.rank}</b>, com ${this.stars} de ${MISSIONS.length * 5} estrelas.${next ? ` Com mais ${next[0] - this.stars} passas a ${next[1]}.` : ' Mais alto do que isto não há.'}</p>`),
      h(`<dl class="facts wide">${fact('Tempo de jogo', span(t.time))}${fact('Missões começadas', t.runs)}${fact('Missões cumpridas', t.wins)}${fact('Vezes que te toparam', t.seen)}${fact('Tiros dados', t.shots)}</dl>`),
      h('<h3>Medalhas</h3>'), h(`<ul class="medals">${MEDALS.map(([id, a, b]) => `<li class="${s.medals.includes(id) ? 'on' : ''}"><i></i><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`)];
  }

  private training() {
    this.mission = null;
    const row = h('<div class="row"></div>');
    row.append(this.start(null, 'Entrar no treino'));
    return [h('<h2>Treino</h2>'), h('<p class="lead">Edifício 9, sem história e sem alvo. Cinco guardas armados que já estão à tua espera. Trata deles e volta à porta por onde entraste.</p>'), this.pair(), row];
  }

  private settings() {
    const s = this.save, f = h(`<form class="set">
      <section><h3>Imagem</h3><label>Qualidade<select name="q"><option value="auto">Automática</option><option value="0">Levíssima, para PCs fracos</option><option value="1">Baixa</option><option value="2">Média</option><option value="3">Alta</option><option value="4">Máxima</option></select></label>
      <label class="check"><input name="fast" type="checkbox">Mais de 60 imagens por segundo<small>Só faz diferença em ecrãs de 120 Hz ou mais. Aquece mais o computador.</small></label>
      <output></output></section>
      <section><h3>Som e vozes</h3><label>Volume<span class="num"><input name="vol" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label>Vozes<select name="tongue">${Object.entries(this.tongues).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="">Sem vozes, só texto</option></select></label>
      <label class="check"><input name="subs" type="checkbox">Legendas</label></section>
      <section><h3>Rato e mira</h3><label>Sensibilidade<span class="num"><input name="sens" type="range" min="0.2" max="3" step="0.05"><b></b></span></label>
      <label>Suavidade ao virar<span class="num"><input name="soft" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label>Sensibilidade a apontar<span class="num"><input name="aim" type="range" min="0.3" max="1.6" step="0.05"><b></b></span></label>
      <label>Campo de visão<span class="num"><input name="fov" type="range" min="70" max="100" step="1"><b></b></span></label>
      <label class="check"><input name="toggle" type="checkbox">Carregar uma vez para apontar<small>Sem isto, apontas enquanto carregas no botão direito.</small></label>
      <label class="check"><input name="dot" type="checkbox">Ponto de mira no ecrã</label>
      <label class="check"><input name="invert" type="checkbox">Inverter o eixo vertical</label>
      <label class="check"><input name="raw" type="checkbox">Rato direto<small>Ignora a aceleração do sistema. Desliga se usares um painel tátil.</small></label>
      </section></form>`) as HTMLFormElement;
    const q = <T extends HTMLElement>(n: string) => f.querySelector(`[name=${n}]`) as T;
    q<HTMLSelectElement>('q').value = s.q;
    q<HTMLSelectElement>('tongue').value = s.tongue in this.tongues ? s.tongue : s.tongue ? 'ao' : '';
    const ranges = ['sens', 'soft', 'aim', 'fov', 'vol'] as const, checks = ['toggle', 'fast', 'dot', 'invert', 'raw', 'subs'] as const;
    const label = (n: (typeof ranges)[number]) => { const i = q<HTMLInputElement>(n); i.nextElementSibling!.textContent = n === 'fov' ? `${s.fov}°` : n === 'vol' || n === 'soft' ? `${Math.round(s[n] * 100)}%` : s[n].toFixed(2); };
    for (const n of ranges) { q<HTMLInputElement>(n).value = String(s[n]); label(n); }
    for (const n of checks) q<HTMLInputElement>(n).checked = s[n];
    f.querySelector('output')!.textContent = this.info;
    f.onsubmit = (e) => e.preventDefault();
    f.oninput = () => {
s.q = q<HTMLSelectElement>('q').value;
      s.tongue = q<HTMLSelectElement>('tongue').value;
      for (const n of ranges) { s[n] = Number(q<HTMLInputElement>(n).value); label(n); }
      for (const n of checks) s[n] = q<HTMLInputElement>(n).checked;
      store(s);
      this.calls.options();
    };
    return [h('<h2>Definições</h2>'), f];
  }

  private controls() {
    return [h('<h2>Comandos</h2>'), h(`<div class="keymap">${KEYS.map(([t, l]) => `<section><h3>${t}</h3><dl>${l.map(([k, d]) => `<dt>${k.split(' ').length > 1 && k.length < 9 ? k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('') : `<kbd>${k}</kbd>`}</dt><dd>${d}</dd>`).join('')}</dl></section>`).join('')}</div>`),
      h('<p class="note">No canto do ecrã vês sempre onde estás, o que vestes e se podes estar ali. Com a arma guardada e a roupa certa, passas por quase toda a gente. Quem trabalha com essa roupa pode estranhar a tua cara.</p>')];
  }

  private paused() {
    const m = this.mission, out = [h('<h2>Em pausa</h2>')];
    if (m) out.push(h(`<p class="lead">${m.title}, ${m.place}. Dificuldade: ${this.level.name}.</p>`));
    if (m) out.push(this.state());
    const col = h('<div class="col"></div>'), go = this.button('Continuar', 'go', () => this.calls.resume());
    go.id = 'go';
    col.append(go, this.button('Recomeçar a missão', 'ghost', () => this.calls.restart()), this.button('Sair para o início', 'ghost', () => this.calls.quit()));
    return [...out, col];
  }
  /** The mission the pause page talks about. */
  playing(m: MissionDef | null) { this.mission = m; }

  private results(r: Result) {
    const m = this.mission, next = r.won && m ? MISSIONS[MISSIONS.indexOf(m) + 1] : undefined, row = h('<div class="row"></div>'), out: HTMLElement[] = [];
    out.push(h(`<p class="kicker">${m ? `${m.province}. ${this.level.name}.` : `Treino. ${this.level.name}.`}</p>`), h(`<h2>${r.title}</h2>`));
    if (r.won && m) out.push(h(`<div class="rank">${stars(r.stars)}<b>${r.rank}</b><span>${clock(r.time)}${r.way ? `. ${r.way}` : ''}</span></div>`));
    const two = h('<div class="brief"><div class="story"></div><aside></aside></div>');
    for (const p of r.text) two.firstElementChild!.append(h(`<p>${p}</p>`));
    const ticks = (l: { text: string; ok: boolean }[]) => `<ul class="checks">${l.map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${c.text}</li>`).join('')}</ul>`;
    if (r.won && r.checks.length) two.lastElementChild!.append(h(`<div class="tally">${ticks(r.checks)}${r.extra?.length ? `<h3>Desafios</h3>${ticks(r.extra)}` : ''}</div>`));
    out.push(two);
    const add = (t: string, main: boolean, run: () => void) => { const b = h(`<button type="button" class="${main ? 'go' : 'link'}"${main ? ' id="go"' : ''}>${t}</button>`) as HTMLButtonElement; b.onclick = run; row.append(b); };
    if (next) add(`Seguir para ${next.province}: ${next.title}`, true, () => this.open('missao', { mission: next }));
    const run = !r.won && m ? this.save.slots.find((q) => q.keep.id === m.id)?.keep : undefined;
    if (run) add(`Tentar outra vez: ${m!.acts![run.act].title}`, true, () => this.calls.enter(m, run));
    add(run ? 'Começar do início' : 'Repetir', !next && !run, () => this.calls.restart());
    add('Voltar ao menu', false, () => this.calls.quit());
    return [...out, row];
  }
}
