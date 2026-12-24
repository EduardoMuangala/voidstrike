import { ANGOLA, PINS, SABLE } from './atlas';
import { ARSENAL, PRIMARY, type GunId } from './arsenal';
import { LEVELS, MISSIONS, type Difficulty, type MissionDef } from './missions';
import type { Result } from './mission';
import type { Keep } from './story';

/** What the player keeps between visits. */
export interface Save { /** Which kind of save this is. */ v: number; /** Language of the voices; empty for none at all. */ tongue: string; q: string; sens: number; /** How much the movement of the mouse is rounded off, 0..1. */ soft: number; aim: number; invert: boolean; raw: boolean; toggle: boolean; /** As many pictures as the screen can show, instead of sixty a second. */ fast: boolean; dot: boolean; fov: number; gun: GunId; vol: number; subs: boolean; level: string; /** Has driven up the mountain before. */ climbed: boolean; /** Where a mission was left, at the beginning of an act. */ run: Keep | null; best: Record<string, { stars: number; time: number; ending?: string }> }
const KEY = 'palanca.negra', OLD = 'voidstrike.unidade7';
export function load(): Save {
  const s: Save = { v: 0, tongue: 'ao', q: 'auto', sens: 1, soft: 0.5, aim: 0.85, invert: false, raw: true, toggle: false, fast: false, dot: true, fov: 86, gun: 'carbine', vol: 0.9, subs: true, level: 'medio', climbed: false, run: null, best: {} };
  // settings of the earlier version are kept, its results are not
  try { const now = localStorage.getItem(KEY); Object.assign(s, JSON.parse(now ?? localStorage.getItem(OLD) ?? '{}')); if (!now) { s.best = {}; s.climbed = false; } } catch { /* storage can be off */ }
  // until then there was one language only, so nobody had chosen it
  if (!s.v && s.tongue) s.tongue = 'ao';
  s.v = 1;
  s.level = { recruta: 'facil', operacional: 'medio', fantasma: 'dificil' }[s.level] ?? s.level;
  if (!LEVELS.some((l) => l.id === s.level)) s.level = 'medio';
  if (s.run && !MISSIONS.find((m) => m.id === s.run!.id)?.acts?.[s.run.act]) s.run = null;
  if (!PRIMARY.includes(s.gun)) s.gun = 'carbine';
  return s;
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage can be off */ } }

export type Page = 'campanha' | 'missao' | 'treino' | 'definicoes' | 'comandos' | 'pausa' | 'resultado' | 'erro';
export interface Calls {
  /** Loads the place of a mission (or the training floor) and says when it is ready. */
  prepare(m: MissionDef | null): Promise<void>;
  enter(m: MissionDef | null, from?: Keep): void;
  resume(): void;
  restart(): void;
  quit(): void;
  options(): void;
}

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} de 5 estrelas">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
const KEYS: [string, [string, string][]][] = [
  ['Mover', [['W A S D', 'andar'], ['Shift', 'correr (faz barulho)'], ['C', 'agachar'], ['Q E', 'espreitar para os lados']]],
  ['Arma', [['Rato', 'apontar'], ['Botão esquerdo', 'disparar'], ['Botão direito', 'usar a mira'], ['Roda', 'ampliar a mira, ou trocar de arma'], ['Shift a apontar', 'suster a respiração'], ['1 2', 'arma principal, pistola'], ['R', 'recarregar'], ['G', 'atirar granada (mantém para ver o arco)'], ['H', 'escolher o que atiras'], ['F', 'lanterna']]],
  ['Jogo', [['Esc', 'pausa'], ['P', 'imagens por segundo']]],
  ['Agir', [['V', 'falar, usar, abrir, apanhar, eliminar por trás'], ['X', 'mudar de roupa, empurrar, largar'], ['1 a 9', 'escolher o que dizer numa conversa'], ['Z', 'guardar ou tirar a arma'], ['B', 'esconder o saco das armas'], ['N', 'caderno com as pistas, e o que levas no bolso'], ['M', 'mapa: os sítios, os trilhos e o que fazer a seguir; um clique marca um sítio teu'], ['T', 'pedir uma dica e ver o que há à volta'], ['Tab', 'ver o que falta fazer']]],
  ['Lutar', [['Z', 'guardar a arma, para teres as mãos livres'], ['Botão esquerdo', 'murro; seguidos, um de cada lado'], ['Botão direito', 'defender'], ['V por trás', 'agarrar e enforcar (mantém a tecla até ao fim)'], ['V num homem tonto', 'agarrar de frente']]],
  ['Jipe', [['W S', 'acelerar, travar e recuar'], ['A D', 'virar'], ['Espaço', 'travão de mão'], ['H', 'buzina'], ['F', 'faróis'], ['V', 'entrar e sair, com o jipe parado']]],
];

export class Menu {
  /** Languages in which the voices have been recorded, by folder. */
  tongues: Record<string, string> = { ao: 'Português de Angola' };
  root = h('<div class="menu"><div class="side"><header>' + `<svg viewBox="0 0 120 120" aria-hidden="true">${SABLE}</svg>` + '<h1>Palanca<br>Negra</h1><p>Infiltração em Angola, vista pela câmara do teu peito.</p></header><nav aria-label="Menu"></nav><footer></footer></div><main tabindex="-1"></main></div>');
  save: Save;
  page: Page = 'campanha';
  private calls: Calls;
  private base: string;
  private nav: HTMLElement;
  private main: HTMLElement;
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
    document.body.append(this.root);
    this.open('campanha');
  }
  get visible() { return !this.root.hidden; }
  get level(): Difficulty { return LEVELS.find((l) => l.id === this.save.level)!; }
  close() { this.root.hidden = true; }
  /** One line about the machine, at the foot of the menu. */
  machine(t: string) { this.info = t; this.root.querySelector('footer')!.textContent = t; const o = this.main.querySelector('output'); if (o) o.textContent = t; }

  open(page: Page, o: { result?: Result; mission?: MissionDef | null; error?: string } = {}) {
    this.page = page;
    this.root.hidden = false;
    this.root.dataset.page = page;
    if (page === 'pausa') this.inGame = true;
    if (page === 'campanha' || page === 'resultado') this.inGame = false;
    const items: [string, string][] = this.inGame
      ? [['continuar', 'Continuar'], ['recomecar', 'Recomeçar'], ['definicoes', 'Definições'], ['comandos', 'Comandos'], ['sair', 'Sair para o menu']]
      : [['campanha', 'Campanha'], ['treino', 'Treino'], ['definicoes', 'Definições'], ['comandos', 'Comandos']];
    this.nav.replaceChildren(...items.map(([id, t]) => {
      const b = h(`<button type="button">${t}</button>`) as HTMLButtonElement;
      if (id === page || (id === 'campanha' && (page === 'missao' || page === 'resultado'))) b.setAttribute('aria-current', 'page');
      b.onclick = () => this.go(id);
      return b;
    }));
    const draw: Record<Page, () => HTMLElement[]> = {
      campanha: () => this.campaign(), missao: () => this.briefing(o.mission ?? this.mission!), treino: () => this.training(), definicoes: () => this.settings(), comandos: () => this.controls(),
      pausa: () => this.paused(), resultado: () => this.results(o.result!), erro: () => [h(`<h2>Não foi possível carregar</h2>`), h(`<p class="lead">${o.error}</p>`)],
    };
    this.main.replaceChildren(...draw[page]());
    this.main.scrollTop = 0;
  }
  private go(id: string) {
    if (id === 'continuar') this.calls.resume();
    else if (id === 'recomecar') this.calls.restart();
    else if (id === 'sair') this.calls.quit();
    else this.open(id as Page);
  }

  private campaign() {
    const total = MISSIONS.reduce((n, m) => n + (this.save.best[m.id]?.stars ?? 0), 0), next = MISSIONS.find((m) => !this.save.best[m.id]) ?? MISSIONS[0];
    const two = h('<div class="atlas"><div class="map"></div><div class="cards"></div></div>'), list = two.lastElementChild as HTMLElement;
    const pin = (m: MissionDef) => { const [x, y] = PINS[m.id]; return `<g class="pin${this.save.best[m.id] ? ' done' : ''}" data-id="${m.id}" transform="translate(${x} ${y})"><path d="M0 0H${m.id === 'maiombe' ? 34 : 26}"/><circle r="11"/><text y="5">${m.n}</text><text class="name" x="${m.id === 'maiombe' ? 40 : 32}" y="6">${m.province}</text></g>`; };
    two.firstElementChild!.innerHTML = `<svg viewBox="-8 -8 512 572" role="img" aria-label="Mapa de Angola com as quatro missões: ${MISSIONS.map((m) => m.province).join(', ')}"><path class="land" d="${ANGOLA}"/>${MISSIONS.map(pin).join('')}</svg>`;
    const light = (id: string | null) => two.querySelectorAll<SVGElement>('.pin').forEach((p) => p.classList.toggle('on', p.dataset.id === (id ?? next.id)));
    for (const m of MISSIONS) {
      const b = this.save.best[m.id], c = h(`<button type="button" class="card"><img alt="" width="640" height="360" src="${this.base}maps/${m.map}/photo.webp"><span class="txt"><small>${m.n}. ${m.province}</small><b>${m.title}</b><small>${m.when}.</small>${b ? `<span class="best">${stars(b.stars)}<small>${clock(b.time)}</small></span>` : `<small class="new">${m === next ? 'Começa por aqui' : 'Por jogar'}</small>`}</span></button>`) as HTMLButtonElement;
      c.onclick = () => this.open('missao', { mission: m });
      c.onpointerenter = c.onfocus = () => light(m.id);
      c.onpointerleave = c.onblur = () => light(null);
      list.append(c);
    }
    two.querySelectorAll<SVGElement>('.pin').forEach((p) => { p.onclick = () => this.open('missao', { mission: MISSIONS.find((m) => m.id === p.dataset.id)! }); p.onpointerenter = () => light(p.dataset.id!); p.onpointerleave = () => light(null); });
    light(null);
    return [h('<h2>A Máscara da Palanca</h2>'), h('<p class="lead">Há uma máscara de ouro que toda a gente julga ter visto e ninguém sabe onde está. Quatro sócios enriquecem a vender cópias perfeitas dela. Cada contrato leva-te ao seguinte, e a voz que te dá as ordens sabe mais do que diz.</p>'), two, h(`<p class="note">${total ? `Tens ${total} de ${MISSIONS.length * 5} estrelas.` : 'Joga por ordem para perceberes a história.'}</p>`)];
  }

  private pickLevel() {
    const f = h('<fieldset class="levels"><legend>Dificuldade</legend><div></div><dl></dl></fieldset>'), box = f.querySelector('div')!, dl = f.querySelector('dl')!;
    const tell = () => { dl.innerHTML = this.level.facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); };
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
    this.calls.prepare(m).then(() => { if (t !== this.ticket) return; b.disabled = false; b.textContent = text; }, (e) => { console.error(e); if (t === this.ticket) b.textContent = 'Não foi possível carregar'; });
    b.onclick = () => this.calls.enter(m, from);
    return b;
  }

  /** Called whenever a file arrives. */
  progress(got: number, all: number) {
    this.files = [got, all];
    if (!this.waiting?.disabled) return;
    this.part = Math.max(this.part, Math.min(0.99, (got - this.from[0]) / Math.max(1, all - this.from[1])));
    this.waiting.textContent = this.part >= 0.99 ? 'A preparar…' : `A carregar ${Math.floor(this.part * 100)}%`;
  }

  private briefing(m: MissionDef) {
    this.mission = m;
    const T = m.people.filter((p) => p.role === 'target'), two = h('<div class="brief file"><div class="story"></div><aside></aside></div>'), story = two.firstElementChild!, side = two.lastElementChild!;
    for (const p of m.brief) story.append(h(`<p>${p}</p>`));
    story.append(h(`<h3>Objetivos</h3>`), h(`<ul class="goals-list"><li>Elimina ${T[0].name}</li>${m.items.filter((i) => i.goal).map((i) => `<li>${i.goal}</li>`).join('')}${(m.extra ?? []).map((e) => `<li class="opt">${e.text}</li>`).join('')}${m.talk ? '<li class="opt">Ouve a conversa no escritório</li>' : ''}<li>Sai sem dar nas vistas</li></ul>`), ...(m.acts ? [h(`<h3>${m.acts.length} partes, 30 a 40 minutos</h3>`), h(`<ol class="acts">${m.acts.map((a, i) => `<li><b>${a.title}</b><span>${i <= (this.save.run?.id === m.id ? this.save.run.act : 0) ? a.about : ''}</span></li>`).join('')}</ol>`)] : []), h('<h3>Quatro maneiras de acabar, para descobrires</h3>'), h(`<p class="ways">${m.ways.map((w) => `«${w.title}»`).join(', ')}.</p>`));
    for (const t of T) side.append(h(`<figure><img alt="" width="360" height="450" src="${this.base}people/${t.model}.webp"><figcaption><b>${t.name}</b>${t.brief}</figcaption></figure>`));
    side.append(this.pickLevel(), this.pickGun());
    const back = h('<button type="button" class="link">Voltar ao mapa</button>');
    back.onclick = () => this.open('campanha');
    const row = h('<div class="row"></div>');
    const run = this.save.run?.id === m.id && this.save.run.act > 0 ? this.save.run : null;
    if (run) {
      const go = this.start(m, `Continuar: ${run.act + 1}. ${m.acts![run.act].title}`, run), anew = h('<button type="button" class="link">Começar do início</button>') as HTMLButtonElement;
      anew.onclick = () => { if (!go.disabled) this.calls.enter(m); };
      row.append(go, anew, back);
    } else row.append(this.start(m, 'Entrar'), back);
    return [h(`<p class="kicker">${m.province}. ${m.place}. ${m.when}.</p>`), h(`<h2>${m.title}</h2>`), two, row];
  }

  private training() {
    const row = h('<div class="row"></div>');
    row.append(this.start(null, 'Entrar no treino'));
    return [h('<h2>Treino</h2>'), h('<p class="lead">Edifício 9, sem história e sem alvo. Cinco guardas armados que já esperam por ti. Neutraliza-os e volta à porta por onde entraste.</p>'), this.pair(), row];
  }

  private settings() {
    const s = this.save, f = h(`<form class="set">
      <h3>Imagem</h3><label>Qualidade<select name="q"><option value="auto">Automática</option><option value="0">Levíssima, para PCs fracos</option><option value="1">Baixa</option><option value="2">Média</option><option value="3">Alta</option><option value="4">Máxima</option></select></label>
      <label class="check"><input name="fast" type="checkbox">Mais de 60 imagens por segundo<small>Só faz diferença em ecrãs de 120 Hz ou mais. Aquece mais o computador.</small></label>
      <h3>Rato e mira</h3><label>Sensibilidade<span class="num"><input name="sens" type="range" min="0.2" max="3" step="0.05"><b></b></span></label>
      <label>Suavidade ao virar<span class="num"><input name="soft" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label>Sensibilidade a apontar<span class="num"><input name="aim" type="range" min="0.3" max="1.6" step="0.05"><b></b></span></label>
      <label>Campo de visão<span class="num"><input name="fov" type="range" min="70" max="100" step="1"><b></b></span></label>
      <label class="check"><input name="toggle" type="checkbox">Carregar uma vez para apontar<small>Sem isto, apontas enquanto carregas no botão direito.</small></label>
      <label class="check"><input name="dot" type="checkbox">Ponto de mira no ecrã</label>
      <label class="check"><input name="invert" type="checkbox">Inverter o eixo vertical</label>
      <label class="check"><input name="raw" type="checkbox">Rato direto<small>Ignora a aceleração do sistema. Desliga se usares um painel tátil.</small></label>
      <h3>Som</h3><label>Volume<span class="num"><input name="vol" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label>Vozes<select name="tongue">${Object.entries(this.tongues).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="">Sem vozes, só texto</option></select></label>
      <label class="check"><input name="subs" type="checkbox">Legendas</label><output></output></form>`) as HTMLFormElement;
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
    const b = h('<button type="button" class="go" id="go">Continuar</button>') as HTMLButtonElement;
    b.onclick = () => this.calls.resume();
    const out = [h('<h2>Em pausa</h2>')];
    if (this.mission) out.push(h(`<p class="lead">${this.mission.title}, ${this.mission.place}. Dificuldade: ${this.level.name}.</p>`));
    return [...out, b];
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
    const run = !r.won && m && this.save.run?.id === m.id && this.save.run.act > 0 ? this.save.run : null;
    if (run) add(`Tentar outra vez: ${run.act + 1}. ${m!.acts![run.act].title}`, true, () => this.calls.enter(m, run));
    add(run ? 'Começar do início' : 'Repetir', !next && !run, () => this.calls.restart());
    add('Voltar ao menu', false, () => this.calls.quit());
    return [...out, row];
  }
}
