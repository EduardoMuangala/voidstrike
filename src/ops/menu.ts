import { barred, CHAPTERS, ORDERED, place, THREAD } from './season';
import { haze } from './haze';
import * as cloud from './cloud';
import * as rank from './rank';
import type { Counts } from './skills';
import { WORD } from './logo';
import { Music } from './music';
import { ANGOLA, CITY, PINS, ROADS, STREETS, TRAIL } from './atlas';
import { FILMS, span as takes } from './films';
import { AIMS } from './aims';
import { PRIMARY, type GunId } from './arsenal';
import { LEVELS, MISSIONS, NIGHTS, spot, type Difficulty, type MissionDef } from './missions';
import type { Result } from './mission';
import { kz, type Keep } from './story';
import { THUMBS, icon as pen, whole, type Feel } from './touch';

/** A game that was put aside: by the player, or by itself whenever something has been achieved. */
export interface Slot { /** When, in milliseconds. */ at: number; auto: boolean; keep: Keep }
/** What the player has been up to, over all games. */
export interface Tally { time: number; runs: number; wins: number; seen: number; shots: number }
/** What the player keeps between visits. */
export interface Save extends Feel { /** Has he chosen a language? */ picked: boolean; /** The camera behind him, and not in his eyes. */ third: boolean; /** Missions of which he has heard the call to the end. */ heard: string[]; /** Arrows on the ground that lead to the next task. */ trail: boolean; /** Fingers get a little help with aiming. */ help: boolean; /** Which kind of save this is. */ v: number; /** What he calls himself. */ name: string; slots: Slot[]; tally: Tally; /** Counters behind the badges. */ counts: Counts; /** For each game that has been kept: how far it had got, how often he went back, and whether it had ended. */ trails: Record<string, { s: number; r: number; over?: boolean }>; /** Language of the voices; empty for none at all. */ tongue: string; q: string; sens: number; /** How much the movement of the mouse is rounded off, 0..1. */ soft: number; aim: number; invert: boolean; raw: boolean; toggle: boolean; /** As many pictures as the screen can show, instead of sixty a second. */ fast: boolean; dot: boolean; /** The keys along the side of the picture. */ bar: boolean; fov: number; gun: GunId; vol: number; /** The music of the hall: how loud, which song, and whether it was turned off. */ music: number; song: number; quiet: boolean; subs: boolean; /** What is to be done stays on the picture. */ pin: boolean; level: string; /** At night, where there is a choice. */ dark: boolean; climbed: boolean; /** Missions whose story has been told to the end. */ films: string[]; /** Where one began again, in games of before there were slots. */ run: Keep | null; best: Record<string, { stars: number; time: number; ending?: string }> }
const KEY = 'palanca.negra', OLD = 'voidstrike.unidade7';
export function load(): Save {
  const s: Save = { v: 0, name: '', slots: [], tally: { time: 0, runs: 0, wins: 0, seen: 0, shots: 0 }, counts: {}, trails: {}, tongue: 'pt', picked: false, q: 'auto', trail: true, third: false, heard: [], sens: 1, soft: 0.5, aim: 0.85, invert: false, raw: true, toggle: false, fast: false, dot: true, bar: true, fov: 86, gun: 'carbine', vol: 0.9, music: 0.6, song: 0, quiet: false, subs: true, pin: true, feel: 1, btn: 1, see: 0.9, lefty: false, buzz: true, names: true, help: true, pad: {}, level: 'medio', dark: false, climbed: false, films: [], run: null, best: {} };
  // settings of the earlier version are kept, its results are not
  try { const now = localStorage.getItem(KEY); Object.assign(s, JSON.parse(now ?? localStorage.getItem(OLD) ?? '{}')); if (!now) { s.best = {}; s.climbed = false; } } catch { /* storage can be off */ }
  // until then there was one language only, so nobody had chosen it
  // Angolan voices are gone; whoever had them hears the ones from Portugal
  if (s.tongue === 'ao' || (!s.v && s.tongue)) s.tongue = 'pt';
  // the parts of the missions have changed since, and nobody wants to wake up in the wrong one
  if (s.v < 2) { s.run = null; s.slots = []; }
  s.v = 2;
  // the medals of before are the first steps of badges now
  const old = (s as { medals?: string[] }).medals;
  if (old) { for (const [a, b] of [['primeiro', 'wins'], ['fantasma', 'unseen'], ['acidente', 'accident'], ['calado', 'silent'], ['cinco', 'five']] as const) if (old.includes(a)) s.counts[b] = Math.max(1, s.counts[b] ?? 0); s.counts.missions ??= Object.keys(s.best); delete (s as { medals?: string[] }).medals; }
  s.level = { recruta: 'medio', facil: 'medio', operacional: 'medio', fantasma: 'dificil' }[s.level] ?? s.level;
  for (const q of s.slots) if (q.keep.level === 'facil') q.keep.level = 'medio';
  if (!LEVELS.some((l) => l.id === s.level)) s.level = 'medio';
  if (s.run) { s.slots.push({ at: Date.now(), auto: true, keep: s.run }); s.run = null; }
  s.slots = s.slots.filter((q) => MISSIONS.find((m) => m.id === q.keep?.id)?.acts?.[q.keep.act]).sort((a, b) => b.at - a.at);
  if (!PRIMARY.includes(s.gun)) s.gun = 'carbine';
  return s;
}
/** Says whether the browser let it be written down. */
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); dispatchEvent(new Event('palanca:guardou')); return true; } catch { return false; } }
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

export type Page = 'inicio' | 'missoes' | 'ranking' | 'conta' | 'missao' | 'abertura' | 'guardados' | 'perfil' | 'treino' | 'definicoes' | 'comandos' | 'pausa' | 'resultado' | 'erro';
export interface Calls {
  /** Loads the place of a mission (or the training floor) and says when it is ready. */
  prepare(m: MissionDef | null): Promise<void>;
  enter(m: MissionDef | null, from?: Keep, story?: boolean): void;
  /** Tells the story of a mission once more. */
  story(m: MissionDef): void;
  /** The last story of the season. */
  finale(m: MissionDef): void;
  resume(): void;
  restart(): void;
  quit(): void;
  options(): void;
  /** Lets the player put the buttons on the glass where he likes them. */
  arrange(): void;
  /** Puts the game aside; says why not, if it cannot be done now. */
  record(): string;
  /** Seconds played since it was last put aside. */
  loose(): number;
}

/** Real places, behind the hall: the mountain first, and another one each time somebody comes back. Their photographers are named wherever they are seen. */
const PLACES: { id: string; name: string; by: string; from: string; terms: string; law: string }[] = [
  { id: 'leba', name: 'Serra da Leba, Huíla', by: 'Tubarones Photography', from: 'https://www.pexels.com/photo/30964860/', terms: 'Pexels', law: 'https://www.pexels.com/license/' },
  { id: 'kalandula', name: 'Quedas de Kalandula, Malanje', by: 'L. Willms', from: 'https://commons.wikimedia.org/wiki/File:Quedas-Kalandula_08_queda_LWS-2011-08_QD19.jpg', terms: 'CC BY-SA 3.0', law: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { id: 'marginal', name: 'Marginal de Luanda', by: 'Iamdelcioborges', from: 'https://commons.wikimedia.org/wiki/File:Marginal_de_Luanda_HD_Dji_Mavic_3_Classic_-_By_D%C3%A9lcio_Geovany_Borges.jpg', terms: 'CC BY 4.0', law: 'https://creativecommons.org/licenses/by/4.0/' },
  { id: 'ilha', name: 'Ilha de Luanda', by: 'Carlos César', from: 'https://www.pexels.com/photo/aerial-photo-of-buildings-near-coast-2767923/', terms: 'Pexels', law: 'https://www.pexels.com/license/' },
  { id: 'baia', name: 'Baía de Luanda', by: 'Dm Photography', from: 'https://www.pexels.com/photo/view-of-a-waterfront-in-a-city-7909269/', terms: 'Pexels', law: 'https://www.pexels.com/license/' },
];
/** A telephone lying on its side, or standing up. */
const LOW = matchMedia('(max-height: 540px)'), NARROW = matchMedia('(max-width: 560px)');
/** Which of the times of a mission goes with a level. */
const rung = (id: string) => LEVELS.find((l) => l.id === id)?.n ?? 1;
const link = (url: string, t: string) => `<a href="${url}" target="_blank" rel="noopener">${t}</a>`;
const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} de 5 estrelas">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
const KEYS: [string, [string, string][]][] = [
  ['Mover', [['W A S D', 'andar'], ['Shift', 'correr (faz barulho)'], ['C', 'agachar'], ['Espaço', 'saltar, passar por cima de um muro ou entrar por uma janela'], ['V numa janela', 'partir o vidro com o cotovelo, sem grande barulho'], ['Q E', 'espreitar para os lados']]],
  ['Distrair', [['Rato', 'olhar'], ['G', 'atirar uma cápsula ou fumo (mantém para ver o arco)'], ['H', 'escolher o que atiras'], ['F', 'lanterna'], ['U', 'visão noturna: vês todos os vigilantes através das paredes, e vês no escuro']]],
  ['Jogo', [['Y', 'ver-te por trás (terceira pessoa), ou voltar aos teus olhos'], ['Esc', 'pausa'], ['P', 'imagens por segundo']]],
  ['Agir', [['V', 'falar, usar, abrir, apanhar, agarrar por trás'], ['X', 'mudar de roupa, empurrar, largar'], ['1 a 9', 'responder numa conversa, escolher um plano'], ['I', 'o que levas contigo: cartões, chaves, roupa, rádio. Roda cada coisa e usa-a dali'], ['N', 'caderno com as pistas e o raciocínio'], ['M', 'mapa: os sítios, os trilhos e o que fazer a seguir; um clique marca um sítio teu'], ['O', 'os teus planos: escolher um caminho, ou mudar de ideias'], ['T', 'pedir uma dica e ver o que há à volta'], ['Tab', 'a missão de hoje, o que precisas e o que já sabes']]],
  ['Lutar', [['Botão esquerdo', 'murro; seguidos, um de cada lado'], ['Botão direito', 'defender'], ['V por trás', 'agarrar até adormecer (mantém a tecla até ao fim)'], ['V num homem tonto', 'agarrar de frente']]],
  ['Só em apertos', [['Z', 'tirar ou guardar a arma (com ela na mão vês sempre pelos teus olhos)'], ['1, 2, 3, 4', 'pistola silenciosa, sniper silenciosa, pistola clássica, revólver (ou a roda do rato). As duas primeiras ninguém ouve; as outras duas ouvem-se ao longe'], ['Roda do rato na mira', 'na sniper: aproximar até 14 vezes. Shift prende a respiração'], ['Botão esquerdo', 'com a pistola na mão: disparar'], ['Botão direito', 'com a pistola na mão: apontar'], ['R', 'carregar'], ['B', 'montar uma bomba (segura até ao fim). Encostada a um cofre ou a uma porta trancada, abre-os'], ['K', 'rebentar a bomba quando quiseres (segura), ou no botão do inventário (I)']]],
  ['Jipe', [['W S', 'acelerar, travar e recuar'], ['A D', 'virar'], ['Espaço', 'travão de mão'], ['H', 'buzina'], ['F', 'faróis'], ['V', 'entrar e sair, com o jipe parado']]],
];

const RANKS: [number, string][] = [[0, 'Candengue'], [3, 'Kamba de confiança'], [8, 'Mano do bairro'], [13, 'Kota de respeito'], [18, 'Palanca Negra']];
/** When something happened, as one would say it. */
const when = (t: number) => {
  const d = new Date(t), now = new Date(), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((day(now) - day(d)) / 864e5), at = `às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${k === 0 ? 'hoje' : k === 1 ? 'ontem' : d.toLocaleDateString('pt', { day: 'numeric', month: 'long', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) })} ${at}`;
};
const span = (s: number) => (s < 30 ? '0 min' : s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** The word with its horns, in gold that catches some light. */
/** Places with a painting of their own; the others show their photograph. */
const ART = ['baia', 'ilha', 'leba', 'maiombe', 'porto'];
const WORDMARK = `<svg viewBox="${WORD.box}" role="img" aria-label="Palanca"><defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c2"/><stop offset=".42" stop-color="#f3b640"/><stop offset="1" stop-color="#b9720f"/></linearGradient></defs>${WORD.svg}</svg>`;
const LOGO = `<svg class="word" viewBox="${WORD.box}" aria-hidden="true">${WORD.svg}</svg>`;
/** Small pictures for the drops that carry them. */
const ICON = {
  play: 'M7.2 4.1c0-1 1.1-1.6 2-1.1l11 6.9c.8.5.8 1.7 0 2.2l-11 6.9c-.9.5-2-.1-2-1.1z', map: 'M9 3 3.7 5A1 1 0 0 0 3 6v13.600c0 .7.7 1.200 1.300.9L9 18.700l6 2.300 5.300-2a1 1 0 0 0 .700-1V4.400c0-.7-.7-1.200-1.300-.9L15 5.300zm.900 2.400 4.200 1.600v11.600L9.900 17z', back: 'M14.800 4.300a1.500 1.500 0 0 1 0 2.100L9.200 12l5.600 5.600a1.500 1.500 0 1 1-2.100 2.100l-6.700-6.600a1.500 1.500 0 0 1 0-2.200l6.700-6.600a1.500 1.500 0 0 1 2.100 0z',
  save: 'M5.500 3h10.300c.5 0 1 .2 1.400.6l3.200 3.200c.4.4.6.900.6 1.400v10.300a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 18.500v-13A2.500 2.500 0 0 1 5.500 3zM8 5v4h7V5zm4 7.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', again: 'M12 4a8 8 0 0 1 6.900 4V5.500a1.300 1.300 0 0 1 2.600 0v5.700c0 .7-.6 1.300-1.300 1.300h-5.700a1.300 1.300 0 0 1 0-2.600h2.200A5.400 5.400 0 1 0 17 14.500a1.300 1.300 0 0 1 2.300 1.100A8 8 0 1 1 12 4z',
  door: 'M6 3h7.500A2.500 2.500 0 0 1 16 5.500V8h-2.600V5.600H6.600v12.800h6.800V16H16v2.500a2.500 2.500 0 0 1-2.500 2.500H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm11.300 5.600 3.200 2.900a.7.7 0 0 1 0 1l-3.200 2.900c-.5.4-1.200.1-1.200-.500v-1.600h-5.300a1.300 1.300 0 0 1 0-2.600h5.300V9.100c0-.6.7-.9 1.200-.500z', star: 'M12 2.600 14.800 8.700l6.600.7-4.900 4.500 1.400 6.500-5.900-3.300-5.900 3.300 1.400-6.500L2.600 9.400l6.600-.7z',
};
const SHARP = new Set<Page>(['inicio', 'missao', 'abertura']);
/** A pin with a red head. The thread goes from one to the next. */
const TACK = '<i class="tack" aria-hidden="true"></i>';
/** Ties the pins in here together, in the order in which they stand: bright as far as the story has come, faint from there on. What changes rows goes behind the pictures. */
function string(box: HTMLElement) {
  box.querySelectorAll(':scope > .cord').forEach((q) => q.remove());
  const o = box.getBoundingClientRect(), l = [...box.querySelectorAll<HTMLElement>('.tack')].map((t) => { const q = t.getBoundingClientRect(); return { x: q.left + q.width / 2 - o.left, y: q.top + q.height / 2 - o.top, on: !!t.closest('.done, .next, .clues') }; });
  const parts = { over: '', under: '' };
  for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], sag = Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * 0.05), d = `<path class="${b.on ? 'on' : ''}" d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2 + sag).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}"/>`; if (b.x < a.x && b.y - a.y > 60) parts.under += d; else parts.over += d; }
  for (const [k, d] of Object.entries(parts)) if (d) box.insertAdjacentHTML('afterbegin', `<svg class="cord ${k}" width="${o.width.toFixed(0)}" height="${o.height.toFixed(0)}" aria-hidden="true">${d}</svg>`);
}
const orb = (k: keyof typeof ICON) => `<span class="orb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></span>`;
/** A circle that is filled as far as something has got. */
const ring = (k: number, text: string | number, small = '') => `<i class="ring" style="--k:${Math.max(0, Math.min(1, k)).toFixed(3)}">${text}${small ? `<small>${small}</small>` : ''}</i>`;

export class Menu {
  /** Languages in which the voices have been recorded, by folder. */
  tongues: Record<string, string> = { pt: 'Português de Portugal' };
  root = h(`<div class="menu"><div class="art" aria-hidden="true"></div><header class="top"><button type="button" class="logo" aria-label="Palanca, início">${LOGO}</button><nav aria-label="Menu"><i class="drop"></i></nav><button type="button" class="who"></button></header><main tabindex="-1"></main><div class="bar"></div><footer><div class="song" role="group" aria-label="Música"><button type="button" class="hush"><i></i><i></i><i></i><i></i></button><span><b></b><small></small></span><button type="button" class="skip" aria-label="Outra música"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.600c0-1 1.100-1.600 2-1.100l9 5.900V5.500a1.500 1.500 0 0 1 3 0v13a1.500 1.500 0 0 1-3 0v-4.900l-9 5.900c-.9.500-2-.100-2-1.100z"/></svg></button></div><span class="warn"></span><span class="by"></span></footer></div>`);
  /** What is heard in the hall. */
  music: Music;
  save: Save;
  page: Page = 'inicio';
  private calls: Calls;
  private base: string;
  private nav: HTMLElement;
  private main: HTMLElement;
  private who: HTMLButtonElement;
  /** The drop that lies under the page one is on. */
  private drop: HTMLElement;
  private tabs = '';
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
    this.drop = this.root.querySelector('.drop')!;
    this.main = this.root.querySelector('main')!;
    this.who = this.root.querySelector('.who')!;
    this.who.onclick = () => this.open('perfil');
    this.music = new Music(base, save, () => store(save));
    const song = this.root.querySelector<HTMLElement>('.song')!, hush = song.querySelector<HTMLButtonElement>('.hush')!;
    this.music.changed = () => {
      const { song: s, playing } = this.music;
      song.classList.toggle('on', playing);
      song.querySelector('b')!.textContent = s.name;
      song.querySelector('small')!.textContent = s.kind;
      hush.setAttribute('aria-label', playing ? 'Parar a música' : 'Tocar a música');
      hush.title = hush.getAttribute('aria-label')!;
    };
    this.music.changed();
    hush.onclick = () => this.music.toggle();
    song.querySelector<HTMLButtonElement>('.skip')!.onclick = () => this.music.next();
    this.root.querySelector<HTMLButtonElement>('.logo')!.onclick = () => { if (!this.inGame && cloud.account()) this.open('inicio'); };
    document.body.append(this.root);
    addEventListener('resize', () => { if (this.visible) this.settle(); });
    // whoever loses his session is asked to come in again, but never in the middle of a mission
    addEventListener('palanca:conta', () => { if (!cloud.account() && this.visible && !this.inGame && this.page !== 'resultado' && this.page !== 'erro') this.open('conta'); });
    this.open(cloud.returned ? 'conta' : 'inicio');
  }
  get visible() { return !this.root.hidden; }
  /** Does a picture of its own cover the whole screen? Then nothing has to be drawn behind it. */
  get covers() { return this.visible && !this.inGame && this.page !== 'erro'; }
  get level(): Difficulty { return LEVELS.find((l) => l.id === this.save.level)!; }
  close() { this.root.hidden = true; this.music.show(false); }
  /** One line about the machine. It stands in the settings, and at the foot of every page when something is wrong. */
  machine(t: string, bad = false) { this.info = t; this.root.querySelector('.warn')!.textContent = bad ? t : ''; const o = this.main.querySelector('output'); if (o) o.textContent = t; }

  /** What has to be finished before this one, if anything. */
  private bar(m: MissionDef) { return barred(MISSIONS, this.save.best, m); }
  private get stars() { return MISSIONS.reduce((n, m) => n + (this.save.best[m.id]?.stars ?? 0), 0); }
  private get rank() { return RANKS.filter(([n]) => this.stars >= n).at(-1)![1]; }
  /** What is behind everything: the place of a mission, or the mountain. Sharp where there is something to see, out of focus where one reads. */
  private art(m: MissionDef | null) { this.scene = m ? (ART.includes(m.map) ? `${this.base}arte/${m.map}.webp` : `${this.base}maps/${m.map}/photo.webp`) : this.place ? `${this.base}fundo/${PLACES[this.place - 1].id}${devicePixelRatio > 1.3 && !this.root.classList.contains('plain') ? '-2' : ''}.webp` : `${this.base}arte/capa.webp`; }
  /** 0 is the picture from the game itself; after that come the photographs of Angola, a different one at every return. */
  private place = -1;
  private scene = '';
  private paint() {
    const a = this.root.querySelector<HTMLElement>('.art')!, u = this.scene, sharp = SHARP.has(this.page), show = (x: string) => { if (this.scene === u) a.style.backgroundImage = `url("${x}")`; };
    if (sharp) show(u); else void haze(u).then((x) => { if (!SHARP.has(this.page)) show(x); }).catch(() => undefined);
  }
  /** Is it played with fingers? Then other settings matter, and there are no keys to explain. */
  private thumbs = false;
  fingers(on: boolean) { if (this.thumbs === on) return; this.thumbs = on; if (this.visible && (this.page === 'definicoes' || this.page === 'comandos')) this.open(this.page); }
  /** Weak computers do without the large pictures. */
  simple(on: boolean) { this.root.classList.toggle('plain', on); }

  open(page: Page, o: { result?: Result; mission?: MissionDef | null; error?: string; keep?: Keep } = {}) {
    if (page === 'pausa') this.inGame = true;
    if (page === 'inicio' || page === 'resultado') this.inGame = false;
    // the door: nobody plays without an account
    const door = !cloud.account() && !this.inGame && page !== 'resultado' && page !== 'erro';
    if (door) page = 'conta';
    this.root.classList.toggle('door', door);
    this.page = page;
    this.root.hidden = false;
    this.root.dataset.page = page;
    this.root.classList.toggle('playing', this.inGame);
    this.music.show(this.covers);
    const items: [string, string][] = this.inGame
      ? [['pausa', 'Pausa'], ['guardados', 'Guardados'], ['definicoes', 'Definições'], ['comandos', 'Comandos']]
      : [['inicio', 'Início'], ['missoes', 'Missões'], ['ranking', 'Ranking'], ['guardados', 'Guardados'], ['definicoes', 'Definições'], ['comandos', 'Comandos']];
    const here = page === 'missao' || page === 'abertura' || page === 'resultado' ? 'missoes' : page === 'conta' ? 'ranking' : page;
    if (this.tabs !== items.join()) {
      this.tabs = items.join();
      this.nav.replaceChildren(this.drop, ...items.map(([id, t]) => { const b = h(`<button type="button" class="tab" data-id="${id}">${t}</button>`) as HTMLButtonElement; b.onclick = () => this.open(id as Page); return b; }));
    }
    for (const b of this.nav.querySelectorAll<HTMLElement>('.tab')) if (b.dataset.id === here) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    this.who.innerHTML = `<span><b>${esc(this.save.name || 'Mano sem nome')}</b><small>${this.rank}</small></span>${ring(this.stars / (MISSIONS.length * 5), this.stars)}`;
    this.who.setAttribute('aria-label', `Perfil. ${this.stars} estrelas`);
    if (page === 'inicio' || this.place < 0) { this.place = (this.place + 1) % (PLACES.length + 1); this.art(null); } else if (o.mission) this.art(o.mission); else if (page === 'resultado') this.art(this.mission);
    if (!this.scene) this.art(null);
    this.paint();
    const at = PLACES[this.place - 1];
    this.root.querySelector('.by')!.innerHTML = page === 'inicio' && at ? `${at.name}. Foto: ${link(at.from, at.by)}, ${link(at.law, at.terms)}` : '';
    const draw: Record<Page, () => HTMLElement[]> = {
      inicio: () => this.home(), missoes: () => this.campaign(), missao: () => this.briefing(o.mission ?? this.mission!), abertura: () => this.opening(o.mission ?? this.mission!, o.keep), guardados: () => this.shelf(), ranking: () => rank.ranking(this.host), conta: () => rank.account(this.host), perfil: () => this.profile(), treino: () => this.training(), definicoes: () => this.settings(), comandos: () => this.controls(),
      pausa: () => this.paused(), resultado: () => this.results(o.result!), erro: () => [h(`<h2>O jogo não abriu</h2>`), h(`<p class="lead">${o.error}</p>`)],
    };
    this.main.replaceChildren(...draw[page]());
    this.main.scrollTop = 0;
    // what leads on from here stays in sight, under whatever there is to read
    // the button that begins a mission is in sight on every screen, however much there is to read
    for (const r of this.main.querySelectorAll(LOW.matches || NARROW.matches ? '.opening + .row, .pair + .row' : '.opening + .row')) r.classList.add('dock');
    this.root.querySelector('.bar')!.replaceChildren(...this.main.querySelectorAll('.dock'));
    this.settle();
  }
  /** Puts the line under the right word, and the red thread from pin to pin. */
  private settle() {
    const b = this.nav.querySelector<HTMLElement>('[aria-current]');
    this.drop.style.opacity = b ? '1' : '0';
    // on a low screen the words stand one below the other
    const tall = getComputedStyle(this.nav).flexDirection === 'column';
    this.drop.style.height = tall && b ? `${b.offsetHeight}px` : '';
    if (b) { this.drop.style.width = `${b.offsetWidth}px`; this.drop.style.translate = `${b.offsetLeft}px ${tall ? b.offsetTop : 0}px`; if (!tall && this.nav.scrollWidth > this.nav.clientWidth + 2) this.nav.scrollLeft = b.offsetLeft - (this.nav.clientWidth - b.offsetWidth) / 2; }
    for (const e of this.main.querySelectorAll<HTMLElement>('.strung')) string(e);
  }
  private button(t: string, kind: 'go' | 'ghost' | 'link', run: () => void, icon?: keyof typeof ICON) { const b = h(`<button type="button" class="${kind}">${icon ? orb(icon) : ''}<span>${t}</span></button>`) as HTMLButtonElement; b.onclick = run; return b; }

  // ---- the hall
  /** The first thing of all: in which language does he want to hear it? */
  ask() {
    if (this.root.querySelector('.ask')) return;
    const say: Record<string, [string, string]> = { ao: ['Vamos então, mô kota!', 'Vozes e legendas'], pt: ['Vamos a isto!', 'Vozes e legendas'], br: ['Bora lá!', 'Vozes e legendas'], en: ['Let\'s go!', 'Voices and subtitles. Menus in Portuguese'] };
    const box = h(`<section class="ask" role="dialog" aria-modal="true" aria-label="Escolhe a língua"><div><h2>Em que língua queres jogar?</h2><p>Só descarregas a que escolheres. Podes mudar depois, nas Definições.</p><div class="langs">${Object.entries(this.tongues).map(([k, n]) => `<button type="button" data-t="${k}" lang="${k === 'en' ? 'en' : 'pt'}"><b>${n}</b><span>${say[k]?.[0] ?? ''}</span><small>${say[k]?.[1] ?? 'Vozes'}</small></button>`).join('')}</div></div></section>`);
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-t]')) b.onclick = () => { this.save.tongue = b.dataset.t!; this.save.picked = true; store(this.save); box.remove(); this.calls.options(); };
    this.root.append(box);
    box.querySelector<HTMLButtonElement>('button')!.focus({ preventScroll: true });
  }
  private home() {
    const last = this.save.slots[0], next = MISSIONS.find((m) => !this.save.best[m.id]) ?? MISSIONS[0], m = last ? MISSIONS.find((q) => q.id === last.keep.id)! : next, now = h('<section class="now"></section>'), list = h('<div class="lobby"></div>');
    const item = (t: string, run: () => void) => { const b = h(`<button type="button">${t}</button>`) as HTMLButtonElement; b.onclick = run; list.append(b); };
    if (last) {
      const k = last.keep, left = m.limit ? m.limit.min[rung(k.level)] * 60 - k.time : null;
      now.append(h(`<p class="kicker">Ficaste aqui, ${when(last.at)}</p>`), h(`<h2>${m.title}</h2>`), h(`<p class="lead">Parte ${k.act + 1}: ${m.acts![k.act].title}.${left !== null ? ` Faltam ${span(Math.max(420, left))}.` : ''}</p>`));
      item('Continuar', () => this.resume(last));
    } else {
      now.append(h(`<p class="kicker">${this.stars ? 'A seguir' : 'Começa por aqui'}. ${spot(m)}</p>`), h(`<h2>${m.title}</h2>`), h(`<p class="lead">${m.brief[0]}</p>`));
      item('Jogar', () => this.open('missao', { mission: m }));
    }
    for (const [id, t] of [['missoes', 'Missões'], ['ranking', 'Ranking'], ['guardados', 'Guardados'], ['definicoes', 'Definições'], ['comandos', 'Comandos']] as [Page, string][]) item(t, () => this.open(id));
    // the whole season in one line: every place is a photograph, and the thread shows how far the story has come
    const ol = h('<ol class="road strung"></ol>');
    for (const q of MISSIONS) {
      const b = this.save.best[q.id], li = h(`<li class="${b ? 'done' : q === next ? 'next' : this.bar(q) ? 'shut' : ''}"><button type="button" class="stop"${this.bar(q) ? ' disabled' : ''} aria-label="Missão ${place(MISSIONS, q)}: ${q.title}, ${spot(q)}">${TACK}<img alt="" width="160" height="90" src="${this.base}maps/${q.map}/photo.webp"><span>${place(MISSIONS, q)}. ${spot(q)}</span></button></li>`);
      li.querySelector('button')!.onclick = () => this.open('missao', { mission: q });
      ol.append(li);
    }
    return [h(`<header class="title">${WORDMARK}<p>O ouro de uma aldeia</p></header>`), list, now, ol];
  }
  private resume(s: Slot) { const m = MISSIONS.find((q) => q.id === s.keep.id)!; this.save.level = s.keep.level; if (NIGHTS.includes(m.id)) this.save.dark = !!s.keep.night; this.inGame = false; this.open('abertura', { mission: m, keep: s.keep }); }

  private campaign() {
    const next = MISSIONS.find((m) => !this.save.best[m.id]) ?? MISSIONS[0], town = MISSIONS.filter((m) => m.id in STREETS), land = MISSIONS.filter((m) => !(m.id in STREETS)), done = (m: MissionDef) => (this.save.best[m.id] ? ' done' : '');
    const two = h('<div class="atlas"><div class="parts strung"></div><div class="map"></div></div>'), parts = two.firstElementChild as HTMLElement;
    const pin = (m: MissionDef, [x, y, left]: readonly [number, number, number?], name: string, long = 26) => `<g class="pin${done(m)}" data-id="${m.id}" transform="translate(${x} ${y})"><path d="M0 0H${left ? -long : long}"/><circle r="11"/><text y="5">${place(MISSIONS, m)}</text><text class="name${left ? ' left' : ''}" x="${left ? -long - 6 : long + 6}" y="6">${name}</text></g>`;
    two.lastElementChild!.innerHTML = `<figure><svg viewBox="36 18 416 330" role="img" aria-label="Mapa de Luanda com as missões da cidade"><path class="land" d="${CITY}"/><path class="roads" d="${ROADS}"/>${town.map((m) => pin(m, STREETS[m.id], spot(m))).join('')}</svg><figcaption>Luanda</figcaption></figure>
      <figure><svg viewBox="-30 -8 534 572" role="img" aria-label="Mapa de Angola, com o caminho da história"><path class="land" d="${ANGOLA}"/><path class="trail" d="${TRAIL}"/><g class="pin town" data-id="${town[0].id}" transform="translate(${PINS.maianga.join(' ')})"><path d="M0 0H34"/><circle r="13"/><text y="5">${town.length > 1 ? `1-${town.length}` : 1}</text><text class="name" x="40" y="6">Luanda</text></g>${land.map((m) => pin(m, PINS[m.id], m.province, m.id === 'maiombe' ? 34 : 26)).join('')}</svg><figcaption>Angola</figcaption></figure>`;
    const light = (id: string | null) => two.querySelectorAll<SVGElement>('.pin').forEach((p) => { const w = id ?? next.id; p.classList.toggle('on', p.dataset.id === w || (p.classList.contains('town') && w in STREETS)); });
    const part = (name: string, about: string, list: MissionDef[]) => {
      const got = list.filter((m) => this.save.best[m.id]).length, box = h(`<section class="part"><header><h3>${name}</h3><p>${about}</p><small>${got} de ${list.length}</small></header><div class="cards"></div></section>`), to = box.lastElementChild!;
      for (const m of list) {
        const b = this.save.best[m.id], n = this.save.slots.filter((q) => q.keep.id === m.id).length, l = m.limit?.min[this.level.n];
        const c = h(`<button type="button" class="poster${this.bar(m) ? ' shut' : b ? ' done' : m === next ? ' next' : ''}"${this.bar(m) ? ` disabled aria-label="${m.title}. Primeiro acaba ${this.bar(m)!.title}"` : ''}>${TACK}<img alt="" loading="lazy" width="640" height="360" src="${this.base}maps/${m.map}/photo.webp"><em>${b ? 'Resolvido' : 'Em aberto'}</em><span class="txt"><small>${place(MISSIONS, m)}. ${spot(m)}</small><b>${m.title}</b><small>${THREAD[m.id].day}</small><span class="foot">${b ? `${stars(b.stars)}<small>${clock(b.time)}</small>` : `<small class="new">${m === next ? (place(MISSIONS, m) > 1 ? 'A seguir' : 'Começa por aqui') : !this.bar(m) ? 'Aberta' : `Abre depois da missão ${place(MISSIONS, m) - 1}`}</small>`}${l ? `<small>Prazo: ${l} min</small>` : ''}${n ? `<small>${n === 1 ? '1 jogo guardado' : `${n} jogos guardados`}</small>` : ''}</span></span></button>`);
        c.onclick = () => this.open('missao', { mission: m });
        c.onpointerenter = c.onfocus = () => light(m.id);
        c.onpointerleave = c.onblur = () => light(null);
        to.append(c);
      }
      return box;
    };
    CHAPTERS.forEach((c, i) => parts.append(part(`${i + 1}. ${c.name}`, c.about, c.list.map((id) => MISSIONS.find((m) => m.id === id)!))));
    two.querySelectorAll<SVGElement>('.pin').forEach((p) => { const m = MISSIONS.find((q) => q.id === p.dataset.id)!; if (this.bar(m)) p.classList.add('shut'); else p.onclick = () => this.open('missao', { mission: m }); p.onpointerenter = () => light(p.dataset.id!); p.onpointerleave = () => light(null); });
    light(null);
    return [h('<p class="kicker">Primeira temporada</p>'), h('<h2>Missões</h2>'), h(`<p class="lead">Uma história só, do princípio ao fim. Começa com uma máquina de costura em Luanda e acaba na aldeia de onde levaram a taça.${ORDERED ? ' Cada missão abre a seguinte.' : ' Por agora estão todas abertas. A história percebe-se melhor pela ordem.'}</p>`), two];
  }

  private pickLevel() {
    const f = h('<fieldset class="pick"><legend>Dificuldade</legend><div class="seg"></div></fieldset>'), box = f.querySelector('div')!;
    for (const l of LEVELS) {
      const r = h(`<label><input type="radio" name="nivel" value="${l.id}"${l.id === this.save.level ? ' checked' : ''}><span>${l.name}</span></label>`);
      r.querySelector('input')!.onchange = () => { this.save.level = l.id; store(this.save); };
      box.append(r);
    }
    return f;
  }

  /** By day or by night: the same mission, with other eyes. */
  private pickHour(m: MissionDef) {
    const f = h('<fieldset class="pick"><legend>A que horas</legend><div class="seg"></div></fieldset>'), box = f.querySelector('div')!;
    for (const [v, name] of [[false, 'De dia, 06:20'], [true, 'De noite, 22:20']] as const) {
      const r = h(`<label><input type="radio" name="hora"${v === this.save.dark ? ' checked' : ''}><span>${name}</span></label>`);
      r.querySelector('input')!.onchange = () => { this.save.dark = v; store(this.save); this.open('missao', { mission: m }); };
      box.append(r);
    }
    const o = h('<div></div>');
    o.append(f, h(`<p class="dim">${this.save.dark ? `Está escuro, e os vigilantes veem menos longe. ${this.thumbs ? 'O botão dos óculos' : '<kbd>U</kbd>'} liga a visão noturna. A lanterna ajuda-te, mas denuncia-te.` : `Vê-se bem, e também te veem. ${this.thumbs ? 'O botão dos óculos' : '<kbd>U</kbd>'} mostra os vigilantes através das paredes.`}</p>`));
    return o;
  }

  private pair() { const d = h('<div class="pair"><div class="panel"></div><div class="panel"></div></div>'); d.firstElementChild!.append(this.pickLevel()); d.lastElementChild!.remove(); return d; }
  /** A button that waits for the place to load. */
  private start(m: MissionDef | null, text: string, from?: Keep) {
    const b = h(`<button type="button" class="go" id="go" disabled>${orb('play')}<span>A carregar…</span></button>`) as HTMLButtonElement, say = (x: string) => { b.lastElementChild!.textContent = x; }, t = ++this.ticket;
    this.waiting = b;
    this.from = [...this.files];
    this.part = 0;
    const bad = h('<p class="falha" role="alert" hidden></p>');
    let failed = false;
    const load = () => {
      failed = false; b.disabled = true; bad.hidden = true; say('A carregar…');
      this.calls.prepare(m).then(() => { if (t !== this.ticket) return; b.disabled = false; say(text); b.focus({ preventScroll: true }); }, (e) => {
        console.error(e);
        if (t !== this.ticket) return;
        failed = true; b.disabled = false; say('Tentar outra vez');
        bad.textContent = `Não deu para carregar: ${e instanceof Error ? e.message : String(e)}`.slice(0, 220); bad.hidden = false;
        b.parentElement?.after(bad);
      });
    };
    load();
    b.onclick = () => (failed ? load() : this.calls.enter(m, from, !from));
    return b;
  }

  /** Called whenever a file arrives. */
  progress(got: number, all: number) {
    this.files = [got, all];
    if (!this.waiting?.disabled) return;
    this.part = Math.max(this.part, Math.min(0.99, (got - this.from[0]) / Math.max(1, all - this.from[1])));
    this.waiting.querySelector('.orb + span')!.textContent = this.part >= 0.99 ? 'A preparar…' : `A carregar ${Math.floor(this.part * 100)}%`;
    this.waiting.style.setProperty('--p', `${this.part * 100}%`);
  }

  private briefing(m: MissionDef) {
    this.mission = m;
    this.art(m);
    // while the player reads, the place is already on its way
    void this.calls.prepare(m).catch(() => undefined);
    const T = m.people.filter((p) => p.role === 'target'), two = h('<div class="brief file"><div class="story"></div><aside></aside></div>'), story = two.firstElementChild!, side = two.lastElementChild!;
    story.append(h(`<p class="aim"><small>A missão de hoje</small>${AIMS[m.id].today}</p>`), h('<h3>Para começar, precisas de</h3>'), this.way(m));
    const ways = (m.acts ?? []).reduce((q, a) => q + (a.plans?.list.length ?? 0), 0);
    story.append(h(`<p class="dim">Como o fazes é contigo.${ways ? ` Há várias maneiras, e descobre-las a falar com as pessoas e a olhar à volta.` : ''}</p>`));
    story.append(this.tale(m.brief, 'O que se passa'));
    // what is pinned up so far: where the thread comes from, the place, and the face at its end
    const from = MISSIONS[MISSIONS.indexOf(m) - 1], wall = h('<div class="clues strung"></div>'), snap = (src: string, name: string, kind: string) => `<figure class="snap ${kind}">${TACK}<img alt="" src="${this.base}${src}"><figcaption>${name}</figcaption></figure>`;
    if (from) wall.append(h(snap(`maps/${from.map}/photo.webp`, `Vens daqui: ${from.title}`, 'from')));
    wall.append(h(snap(`maps/${m.map}/photo.webp`, spot(m), 'spot')));
    for (const t of m.incognito ? [{ ...m.incognito, model: 'incognito' }] : T) wall.append(h(snap(`people/${t.model}.webp`, t.name ?? 'Ninguém sabe quem é', 'face')), h(`<p class="about">${t.brief ?? ''}</p>`));
    side.append(wall);
    if (NIGHTS.includes(m.id)) side.append(this.pickHour(m));
    side.append(this.pickLevel(), h('<p class="dim">Ganhas com informação e com um plano. Levas uma pistola e uma sniper silenciosas, que ninguém ouve, mais duas pistolas barulhentas e bombas por montar. Todas atiram dardos de dormir. São para apertos, e tiram-te pontos.</p>'));
    const row = h('<div class="row dock"></div>'), own = this.save.slots.filter((q) => q.keep.id === m.id && (!NIGHTS.includes(m.id) || !!q.keep.night === this.save.dark))[0];
    if (own) row.append(this.button(`Continuar: ${m.acts![own.keep.act].title}`, 'go', () => this.resume(own), 'play'), this.button('Começar do zero', 'ghost', () => this.open('abertura', { mission: m }), 'again'));
    else row.append(this.button('Começar missão', 'go', () => this.open('abertura', { mission: m }), 'play'));
    if (this.save.films.includes(m.id)) row.append(this.button('Rever a história', 'ghost', () => this.calls.story(m), 'again'));
    row.append(this.button('Voltar às missões', 'link', () => this.open('missoes')));
    return [h(`<p class="kicker">Missão ${place(MISSIONS, m)} de ${MISSIONS.length}. ${m.place}. ${THREAD[m.id].day}.</p>`), h(`<h2>${m.title}</h2>`), two, row];
  }

  /** Before a mission: who wants what, why it falls to the player, by when, and where to start. Or where he left off. */
  private opening(m: MissionDef, k?: Keep) {
    this.mission = m;
    this.art(m);
    const box = h('<article class="opening"><div class="tale"></div><aside class="panel"></aside></article>'), tale = box.firstElementChild!, side = box.lastElementChild!, row = h('<div class="row"></div>'), i = m.intro, min = m.limit?.min[this.level.n];
    const clock_ = (n: number, text: string) => side.append(h(`<p class="limit">${ring(n / (min ?? n), n, 'min')}<span>${text}</span></p>`)), facts = (l: [string, string][]) => side.append(h(`<dl class="why">${l.map(([a, b], k) => `<div${k === l.length - 1 ? ' class="lead"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`));
    if (k) {
      const a = m.acts![k.act], left = m.limit && min ? Math.max(420, min * 60 - k.time) : null, plan = a.plans?.list.find((p) => p.id === k.plans?.[String(k.act)]), note = k.notes.at(-1);
      tale.append(h(`<p class="kicker">Missão ${place(MISSIONS, m)}. ${m.title}. Onde ficaste</p>`), h(`<h2>${a.title}</h2>`), h(`<p>${a.about}</p>`));
      if (plan) tale.append(h(`<p>O teu plano: <b>${plan.name}</b>. ${plan.about}</p>`));
      if (left !== null) clock_(Math.ceil(left / 60), `É o que te sobra no relógio. ${m.limit!.by}.`);
      facts([['No bolso', kz(k.money)], ['Vestido de', m.suits[k.suit]?.name ?? ''], ...(note ? [[`A última coisa que apontaste: ${note.title}`, note.text] as [string, string]] : [])]);
      row.append(this.start(m, 'Bora continuar', k));
    } else {
      const key = (k: string) => `<kbd>${k}</kbd>`;
      tale.append(h(`<p class="kicker">Missão ${place(MISSIONS, m)}. ${m.province}. ${NIGHTS.includes(m.id) && this.save.dark ? '22:20, noite cerrada' : m.when}</p>`), h(`<h2>${m.title}</h2>`), h(`<p class="aim"><small>A missão de hoje</small>${AIMS[m.id].today}</p>`), h('<h3>Para começar, precisas de</h3>'), this.way(m),
        h(`<p class="where"><b>Onde estás.</b> ${i?.lead ?? m.place}</p>`),
        h(`<p class="dim">Como o fazes é contigo. ${this.thumbs ? 'Toca no que aparece escrito para falar ou usar.' : `${key('V')} fala e usa. ${key('T')} mostra-te o caminho, se te perderes.`}</p>`),
        this.tale([THREAD[m.id].before, ...(i ? [...i.story, i.you] : m.brief)]));
      if (min) clock_(min, `É o tempo que tens, e nem mais um minuto. ${m.limit!.why}`);

      const f = FILMS[m.id], known = this.save.films.includes(m.id);
      row.append(this.start(m, f && !known ? 'Ver a história' : 'Começar a missão'));
      if (f) side.append(h(`<p class="limit film-note">${ring(1, Math.round(f.told.reduce((n, q) => n + takes(q.say), 0) / 60), 'min')}<span><b>${f.title}.</b> ${known ? 'A história passa primeiro. Já a viste, por isso podes saltá-la.' : 'Primeiro vês a história, até ao fim: diz-te quem são eles e porque é que tens de ir. A missão começa logo a seguir.'}</span></p>`));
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
      const m = MISSIONS.find((x) => x.id === q.keep.id)!, k = q.keep, a = m.acts![k.act], l = m.limit?.min[rung(k.level)], li = h(`<li><img alt="" width="160" height="90" src="${this.base}maps/${m.map}/photo.webp"><div><b>${m.title}</b><span>Parte ${k.act + 1}: ${a.title}</span><small>${k.night ? 'De noite. ' : ''}Guardado ${when(q.at)}${q.auto ? ', pelo jogo' : ', por ti'}</small></div><dl><div><dt>Jogaste</dt><dd>${span(k.time)}</dd></div>${l ? `<div><dt>Faltam</dt><dd>${span(Math.max(420, l * 60 - k.time))}</dd></div>` : ''}<div><dt>Nível</dt><dd>${LEVELS.find((x) => x.id === k.level)?.name ?? ''}</dd></div></dl><p></p></li>`), box = li.lastElementChild!;
      const del = this.button('Apagar', 'link', () => { if (del.dataset.sure) { this.save.slots = this.save.slots.filter((x) => x !== q); store(this.save); this.open('guardados'); } else { del.dataset.sure = '1'; del.lastElementChild!.textContent = 'Apagar mesmo?'; } });
      box.append(this.button('Carregar', 'ghost', () => this.resume(q), 'play'), del);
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
    box.append(note, this.button('Guardar jogo', 'ghost', () => { const no = this.calls.record(); tell(no ? `<b>Agora não dá.</b> ${no}` : undefined); }, 'save'));
    return box;
  }

  /** What the ranking and the account borrow from the menu. */
  private get host(): rank.Host {
    return { door: this.root.classList.contains('door'), open: (p) => this.open(p), button: (t, k, run, icon) => this.button(t, k, run, icon), name: this.save.name, rename: (n) => { this.save.name = n; store(this.save); } };
  }
  private profile() {
    const s = this.save, t = s.tally, f = h(`<form class="name"><label>Como te chamas?<input name="n" maxlength="18" autocomplete="off" placeholder="Mano sem nome"></label></form>`), n = f.querySelector('input')!;
    n.value = s.name;
    n.oninput = () => { s.name = n.value.trim(); store(s); this.who.querySelector('b')!.textContent = s.name || 'Mano sem nome'; };
    f.onsubmit = (e) => e.preventDefault();
    const next = RANKS.find(([k]) => k > this.stars), fact = (a: string, b: string | number) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const me = cloud.known(), row = h('<div class="row"></div>');
    row.append(this.button(me ? 'O meu lugar no ranking' : cloud.account() ? 'Entrar no ranking' : 'Criar conta para o ranking', 'ghost', () => this.open(me ? 'ranking' : 'conta'), 'star'));
    return [h('<h2>Perfil</h2>'), f, h(`<section class="card panel">${ring(this.stars / (MISSIONS.length * 5), this.stars, 'estrelas')}<div><p class="lead"><b>${this.rank}</b>.${next ? ` Com mais ${next[0] - this.stars} ${next[0] - this.stars === 1 ? 'estrela' : 'estrelas'} passas a ${next[1]}.` : ' Mais alto do que isto não há.'}</p><dl class="facts wide">${fact('Tempo de jogo', span(t.time))}${fact('Missões começadas', t.runs)}${fact('Missões cumpridas', t.wins)}${fact('Vezes que te toparam', t.seen)}${fact('Tiros dados', t.shots)}</dl></div></section>`),
      row, h(`<h3>Badges</h3>`), rank.shelf(me?.counts ?? s.counts)];
  }

  /** What is needed to begin with. The rest he finds out for himself. */
  private way(m: MissionDef) { return h(`<ul class="plain">${(AIMS[m.id]?.needs[0] ?? []).map((q) => `<li>${q.text}</li>`).join('')}</ul>`); }
  /** The longer story, for whoever wants it. */
  private tale(l: string[], name = 'Ler a história') { return h(`<details class="more"><summary>${name}</summary>${l.map((t) => `<p>${t}</p>`).join('')}</details>`); }
  private training() {
    this.mission = null;
    const row = h('<div class="row"></div>');
    row.append(this.start(null, 'Entrar no treino'));
    return [h('<h2>Treino</h2>'), h('<p class="lead">Edifício 9, sem história e sem alvo. Cinco guardas armados que já estão à tua espera. Trata deles e volta à porta por onde entraste.</p>'), this.pair(), row];
  }

  private settings() {
    const s = this.save, f = h(`<form class="set">
      <div><section class="panel"><h3>Imagem</h3><label><span>Qualidade</span><select name="q"><option value="auto">Automática</option><option value="0">Levíssima, para aparelhos fracos</option><option value="1">Baixa</option><option value="2">Média</option><option value="3">Alta</option><option value="4">Máxima</option></select></label>${this.thumbs ? '<p class="note">Alta e Máxima trazem também imagens mais finas, a partir da próxima vez que abrires o jogo. Gastam mais bateria.</p>' : ''}
      <label class="check"><input name="fast" type="checkbox"><span>Mais de 60 imagens por segundo<small>Só faz diferença em ecrãs de 120 Hz ou mais. Aquece mais o aparelho.</small></span></label>
      <output></output></section>
      <section class="panel"><h3>Som e vozes</h3><label><span>Volume do jogo</span><span class="num"><input name="vol" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label><span>Música do menu</span><span class="num"><input name="music" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label><span>Vozes</span><select name="tongue">${Object.entries(this.tongues).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="">Sem vozes, só texto</option></select></label>
      <label class="check"><input name="subs" type="checkbox"><span>Legendas</span></label></section></div>
      <section class="panel"><h3>${this.thumbs ? 'Toque e mira' : 'Rato e mira'}</h3>${this.thumbs ? '<label><span>Sensibilidade a olhar</span><span class="num"><input name="feel" type="range" min="0.4" max="2.4" step="0.05"><b></b></span></label>' : '<label><span>Sensibilidade</span><span class="num"><input name="sens" type="range" min="0.2" max="3" step="0.05"><b></b></span></label>'}
      <label><span>Suavidade ao virar</span><span class="num"><input name="soft" type="range" min="0" max="1" step="0.05"><b></b></span></label>
      <label><span>Sensibilidade a apontar</span><span class="num"><input name="aim" type="range" min="0.3" max="1.6" step="0.05"><b></b></span></label>
      <label><span>Campo de visão</span><span class="num"><input name="fov" type="range" min="70" max="100" step="1"><b></b></span></label>
      ${this.thumbs ? '<label class="check"><input name="help" type="checkbox"><span>Ajuda a apontar<small>A mira abranda em cima de quem te ataca, e segue-o um bocado.</small></span></label>' : '<label class="check"><input name="toggle" type="checkbox"><span>Carregar uma vez para apontar<small>Sem isto, apontas enquanto carregas no botão direito.</small></span></label>'}
      <label class="check"><input name="third" type="checkbox"><span>Ver-me por trás, em terceira pessoa (Y muda no jogo)</span></label>
      <label class="check"><input name="dot" type="checkbox"><span>Ponto de mira no ecrã</span></label>
      ${this.thumbs ? '' : '<label class="check"><input name="bar" type="checkbox"><span>Teclas à vista, do lado direito<small>Inventário, caderno, mapa, visão noturna e as outras. Tira-as quando já as souberes.</small></span></label>'}
      <label class="check"><input name="pin" type="checkbox"><span>Objetivos sempre à vista<small>Em jogo, ${this.thumbs ? 'um toque na lista mostra a missão e o que já sabes.' : 'Tab mostra a missão e o que já sabes.'}</small></span></label>
      <label class="check"><input name="invert" type="checkbox"><span>Inverter o eixo vertical</span></label>
      ${this.thumbs ? '' : '<label class="check"><input name="raw" type="checkbox"><span>Rato direto<small>Ignora a aceleração do sistema. Desliga se usares um painel tátil.</small></span></label>'}</section>
      ${this.thumbs ? `<section class="panel"><h3>Botões no ecrã</h3><label><span>Tamanho</span><span class="num"><input name="btn" type="range" min="0.75" max="1.4" step="0.05"><b></b></span></label>
      <label><span>Nitidez</span><span class="num"><input name="see" type="range" min="0.3" max="1" step="0.05"><b></b></span></label>
      <label class="check"><input name="names" type="checkbox"><span>Nomes nos botões</span></label>
      <label class="check"><input name="lefty" type="checkbox"><span>Trocar os lados<small>Andas com o polegar direito e disparas com o esquerdo.</small></span></label>
      ${'vibrate' in navigator ? '<label class="check"><input name="buzz" type="checkbox"><span>Vibrar ao tocar</span></label>' : ''}
      <p class="row two"></p>${!('requestFullscreen' in document.documentElement) && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ? '<p class="note">Para jogares em ecrã inteiro no iPhone: Partilhar, e depois Adicionar ao ecrã principal. Abre o jogo a partir de lá.</p>' : ''}</section>` : ''}
      <section class="panel credits"><h3>Créditos</h3><p>Lugares, pessoas, objetos e música foram feitos para este jogo. O traçado das ruas da Maianga, do São Paulo e do Rangel e o contorno de Luanda vêm de ${link('https://www.openstreetmap.org/copyright', '© colaboradores do OpenStreetMap')}. As letras são Barlow, de Jeremy Tribby, com licença aberta. As fotografias da entrada são de sítios verdadeiros, com a luz e a cor ajustadas:</p><ul>${PLACES.map((p) => `<li>${link(p.from, p.name)}, de ${p.by}. ${link(p.law, p.terms)}</li>`).join('')}</ul></section></form>`) as HTMLFormElement;
    const q = <T extends HTMLElement>(n: string) => f.querySelector(`[name=${n}]`) as T;
    if (this.thumbs) {
      const two = f.querySelector('.two')!;
      two.append(this.button('Arrumar os botões', 'ghost', () => this.calls.arrange()));
      if ('requestFullscreen' in document.documentElement) two.append(this.button(document.fullscreenElement ? 'Sair do ecrã inteiro' : 'Ecrã inteiro', 'ghost', () => { void (document.fullscreenElement ? document.exitFullscreen() : whole()).then(() => { if (this.page === 'definicoes') this.open('definicoes'); }); }));
    }
    q<HTMLSelectElement>('q').value = s.q;
    q<HTMLSelectElement>('tongue').value = s.tongue in this.tongues ? s.tongue : s.tongue ? 'pt' : '';
    const has = <T extends string>(l: readonly T[]) => l.filter((n) => q(n)), ranges = has(['sens', 'feel', 'soft', 'aim', 'fov', 'vol', 'music', 'btn', 'see'] as const), checks = has(['toggle', 'fast', 'third', 'dot', 'bar', 'pin', 'invert', 'raw', 'subs', 'help', 'names', 'lefty', 'buzz'] as const);
    const label = (n: (typeof ranges)[number]) => { const i = q<HTMLInputElement>(n); i.style.setProperty('--v', `${((s[n] - Number(i.min)) / (Number(i.max) - Number(i.min))) * 100}%`); i.nextElementSibling!.textContent = n === 'fov' ? `${s.fov}°` : n === 'vol' || n === 'music' || n === 'soft' || n === 'btn' || n === 'see' ? `${Math.round(s[n] * 100)}%` : s[n].toFixed(2); };
    for (const n of ranges) { q<HTMLInputElement>(n).value = String(s[n]); label(n); }
    for (const n of checks) q<HTMLInputElement>(n).checked = s[n];
    f.querySelector('output')!.textContent = this.info;
    f.onsubmit = (e) => e.preventDefault();
    f.oninput = () => {
      { const v = q<HTMLSelectElement>('q').value; if (v !== s.q) try { if (localStorage.getItem('mukixi-fino') === 'nao') localStorage.removeItem('mukixi-fino'); } catch { /* it stays as it is */ } s.q = v; }
      s.tongue = q<HTMLSelectElement>('tongue').value;
      for (const n of ranges) { s[n] = Number(q<HTMLInputElement>(n).value); label(n); }
      for (const n of checks) s[n] = q<HTMLInputElement>(n).checked;
      store(s);
      this.music.volume();
      this.calls.options();
    };
    return [h('<h2>Definições</h2>'), f];
  }

  private controls() {
    if (this.thumbs) return [h('<h2>Comandos</h2>'), h(`<div class="keymap thumbs">${THUMBS.map(([t, l]) => `<section class="panel"><h3>${t}</h3><dl>${l.map(([k, d]) => `<dt><i>${pen(k)}</i></dt><dd>${d}</dd>`).join('')}</dl></section>`).join('')}</div>`),
      h('<p class="note">Os botões só aparecem quando servem para alguma coisa. Nas Definições mudas-lhes o tamanho e arrumas cada um onde te der jeito. Também dá para jogar com rato e teclado, se os ligares.</p>')];
    return [h('<h2>Comandos</h2>'), h(`<div class="keymap">${KEYS.map(([t, l]) => `<section class="panel"><h3>${t}</h3><dl>${l.map(([k, d]) => `<dt>${k.split(' ').length > 1 && k.length < 9 ? k.split(' ').map((x) => (x === 'a' ? '<span>a</span>' : `<kbd>${x}</kbd>`)).join('') : `<kbd>${k}</kbd>`}</dt><dd>${d}</dd>`).join('')}</dl></section>`).join('')}</div>`),
      h('<p class="note">No canto do ecrã vês sempre onde estás, o que vestes e se podes estar ali. Com a roupa certa, passas por quase toda a gente. Quem trabalha com essa roupa pode estranhar a tua cara.</p>')];
  }

  private paused() {
    const m = this.mission, out = [h('<h2>Em pausa</h2>')];
    if (m) out.push(h(`<p class="lead">${m.title}, ${m.place}. Dificuldade: ${this.level.name}.</p>`));
    if (m) out.push(this.state());
    const col = h('<div class="col"></div>'), go = this.button('Continuar', 'go', () => this.calls.resume(), 'play');
    go.id = 'go';
    col.append(go, this.button('Recomeçar a missão', 'ghost', () => this.calls.restart(), 'again'), this.button('Sair para o início', 'ghost', () => this.calls.quit(), 'door'));
    return [...out, col];
  }
  /** The mission the pause page talks about. */
  playing(m: MissionDef | null) { this.mission = m; }

  private results(r: Result) {
    const m = this.mission, next = r.won && m ? MISSIONS[MISSIONS.indexOf(m) + 1] : undefined, row = h('<div class="row dock"></div>'), out: HTMLElement[] = [];
    out.push(h(`<p class="kicker">${m ? `${m.province}. ${this.level.name}.` : `Treino. ${this.level.name}.`}</p>`), h(`<h2>${r.title}</h2>`));
    if (r.won && m) out.push(h(`<div class="rank">${stars(r.stars)}<b>${r.rank}</b><span>${clock(r.time)}${r.way ? `. ${r.way}` : ''}</span></div>`));
    const two = h('<div class="brief"><div class="story"></div><aside></aside></div>');
    for (const p of r.text) two.firstElementChild!.append(h(`<p>${p}</p>`));
    if (r.won && m) two.firstElementChild!.append(h(`<p class="thread"><b>${next ? 'O fio continua' : 'Fim da primeira temporada'}.</b> ${THREAD[m.id].after}</p>`));
    const ticks = (l: { text: string; ok: boolean }[]) => `<ul class="checks">${l.map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${c.text}</li>`).join('')}</ul>`;
    if (r.won && r.score) out.push(rank.harvest(r.score, r.badges ?? [], r.sent ?? null, this.host));
    if (r.won && r.checks.length) two.lastElementChild!.append(h(`<div class="tally panel">${ticks(r.checks)}${r.extra?.length ? `<h3>Desafios</h3>${ticks(r.extra)}` : ''}</div>`));
    out.push(two);
    const add = (t: string, main: boolean, run: () => void) => { const b = this.button(t, main ? 'go' : 'link', run, main ? 'play' : undefined); if (main) b.id = 'go'; row.append(b); };
    if (!next && r.won && m && r.ending !== 'ordem') add('Ver como acaba', true, () => this.calls.finale(m));
    if (next) add(`Seguir para ${spot(next)}: ${next.title}`, true, () => this.open('missao', { mission: next }));
    const run = !r.won && m ? this.save.slots.find((q) => q.keep.id === m.id)?.keep : undefined;
    if (run) add(`Tentar outra vez: ${m!.acts![run.act].title}`, true, () => this.calls.enter(m, run));
    add(run ? 'Começar do início' : 'Repetir', !next && !run && r.ending === 'ordem', () => this.calls.restart());
    add('Voltar ao menu', false, () => this.calls.quit());
    return [...out, row];
  }
}
