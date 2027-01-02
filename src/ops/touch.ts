/**
 * The game under two thumbs, on a telephone or a tablet lying on its side. The left thumb walks, or steers; the right one looks, and presses
 * whatever makes sense at the moment. Nothing is shown that could not be used just now: no trigger without a gun, no pedals on foot. Everything
 * else that the keyboard can do lies in one drawer, with its name beside it.
 */

/** Pictures on a field of 24 by 24, drawn with a pen. */
const PEN: Record<string, string> = {
  bala: 'M9 21h6M9 17.500h6M9 17.500V9.500C9 6 12 3 12 3s3 3 3 6.500v8',
  punho: 'M7.500 12V7.800a1.600 1.600 0 0 1 3.200 0V10M10.700 7a1.600 1.600 0 0 1 3.200 0v3M13.900 7.500a1.600 1.600 0 0 1 3.200 0V10M17.100 9a1.500 1.500 0 0 1 3 0v5c0 4-2.600 6.500-6.300 6.500h-1.600C8.500 20.500 6.500 18 5 14.500c-.6-1.500 1-2.600 2.200-1.600L9.500 15',
  mira: 'M12 5.500a6.500 6.500 0 1 0 .01 0zM12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5',
  escudo: 'M12 3 5 5.800v5.400c0 4.800 3 8 7 9.800 4-1.800 7-5 7-9.800V5.800z',
  recarregar: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4.300h-4.300',
  pulo: 'M14 3.500a2 2 0 1 0 .01 0zM12.500 9 8 11.500l-2-2.500M12.500 9l3.500 2.500 3-2M12.500 9l-.500 5 3.500 1.500-.500 4M12 14l-4 1.500L6 13M4 21h16',
  agachar: 'M13.500 3.500a2 2 0 1 0 .01 0zM12 9.500 7.500 13l5 2.800-1 5M12 9.500l3.500 3.300 4-.5M7.500 13 6 20.500',
  levantar: 'M12 3a2 2 0 1 0 .01 0zM12 9v6M12 9 8 12.500M12 9l4 3.500M12 15l-2.500 6M12 15l2.500 6',
  atirar: 'M8.500 10h7l1.500 3v3.500a4.500 4.500 0 0 1-4.500 4.500h-1A4.500 4.500 0 0 1 7 16.500V13zM10 10V6h4v4M14 6.500h3.500l1.500 4',
  trocar: 'M4 8.500h14.500L15 5M20 15.500H5.500L9 19',
  lanterna: 'M7 3h10v3.500L14.800 10v10a1 1 0 0 1-1 1h-3.600a1 1 0 0 1-1-1V10L7 6.500zM12 13v2.500',
  oculos: 'M3 9.500h18v4.500a3 3 0 0 1-3 3h-2.500L13.500 14h-3l-2 3H6a3 3 0 0 1-3-3zM5.500 9.500V7h3v2.500M15.500 9.500V7h3v2.500',
  comando: 'M8 9.500h8V21H8zM12 9.500V3M12 14.500a1.800 1.800 0 1 0 .01 0zM7 5.500a6 6 0 0 1 2-3M17 5.500a6 6 0 0 0-2-3',
  bomba: 'M4 10.500h16V20H4zM4 14h16M12 10.500a3.200 3.200 0 1 0-.01 0zM12 5.500v2h1.500M15 6.500c2.500-3 5-1.500 4 4',
  arma: 'M3 6.500h18V11h-8.500l-.8 2.500H9L7.500 19.500H4L5.500 11H3zM11.700 13.500V11',
  vista: 'M12 4a3 3 0 1 0 .01 0M6.500 20v-3a5.500 5.500 0 0 1 11 0v3M3 9V5h4M21 9V5h-4', pausa: 'M9 5.500v13M15 5.500v13', mapa: 'M9 4 3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20', caderno: 'M7 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 3v18M12 8h4M12 12h4',
  telefone: 'M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z',
  mais: 'M5 12h.01M12 12h.01M19 12h.01', dica: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.200 1 2V16h5v-.1c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z', planos: 'M6 21v-7a5 5 0 0 1 5-5h8M15.500 5.500 19 9l-3.500 3.500M6 14V3', saco: 'M5 9h14l1.200 11.500H3.800zM9 11V7a3 3 0 0 1 6 0v4',
  lista: 'M4 6l1.500 1.500L8 5M11.500 6.500H20M4 12.300l1.500 1.500L8 11.300M11.500 12.800H20M4 18.600l1.500 1.500L8 17.600M11.500 19H20', folego: 'M4 8.500c2.700-2.700 5.300 2.700 8 0s5.300-2.700 8 0M4 15.500c2.700-2.700 5.300 2.700 8 0s5.300-2.700 8 0', ampliar: 'M10.500 4a6.500 6.500 0 1 0 .01 0zM15.300 15.300 20.500 20.500M10.500 7.700v5.600M7.700 10.500h5.600',
  gas: 'M12 20V5M5.500 11 12 4.500l6.500 6.500', travar: 'M12 4v15M5.500 13l6.500 6.500 6.500-6.500', mao: 'M12 5.500a6.500 6.500 0 1 0 .01 0zM10.500 15V9h2a1.800 1.800 0 0 1 0 3.700h-2M4 5.500a10.500 10.500 0 0 0 0 13M20 5.500a10.500 10.500 0 0 1 0 13',
  buzina: 'M4 9.800v4.400h3.500L14 18.500v-13L7.500 9.800zM17 9a4.300 4.300 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11', farois: 'M12.500 5.500C7.500 5.500 4 8.300 4 12s3.500 6.500 8.500 6.500zM16 7.500h5M16 12h5M16 16.500h5', esq: 'M16 20.500c0-7-1-10.500-8.500-13.500M12.500 5.500 7 6.800l1.800 5.400', dir: 'M8 20.500c0-7 1-10.500 8.500-13.500M11.500 5.500 17 6.800l-1.800 5.400',
  olho: 'M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 0 .01 0z',
  manche: 'M12 3.5a8.5 8.5 0 1 0 .01 0zM12 8.5a3.5 3.5 0 1 0 .01 0z', fechar: 'M6.500 6.500l11 11M17.500 6.500l-11 11', aqui: 'M12 8a4 4 0 1 0 .01 0zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3', usar: 'M9 12.500V5.300a1.500 1.500 0 0 1 3 0V11m0-1.500a1.500 1.500 0 0 1 3 0V12m0-1a1.500 1.500 0 0 1 3 0v4c0 3.500-2.300 6-5.800 6-3 0-4.500-1.500-6-4l-2-3.300c-.8-1.400.9-2.700 2.100-1.600L9 14.500', saltar: 'M5 5l8 7-8 7zM18.500 5v14',
};
export const icon = (n: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PEN[n] ?? ''}"/></svg>`;

/** What the pad has to know about the moment, to show what can be done in it. */
export interface Now {
  /** On foot, at a wheel, or with something else on the screen. */
  mode: 'pe' | 'carro' | '';
  /** Carried by something he does not steer. */
  idle: boolean;
  /** A gun is in his hands; or on his back; or he has bare hands and somebody within reach. */
  gun: boolean; away: boolean; fists: boolean;
  /** Its name and what is left in it. */
  arm: string; left: string; dry: boolean; two: boolean;
  aiming: boolean; scoped: boolean; low: boolean; torch: boolean; goggles: boolean; run: boolean;
  /** What would be thrown, how many of them, and whether there is a choice. */
  toss: string; tosses: number; kinds: boolean;
  /** Has he a bomb to put together, a plan to make? */
  bomb: boolean; /** Does one lie there and wait for his button? */ armed: boolean; plans: boolean;
}
/** What the fingers are connected to. */
export interface Wires {
  press(code: string): void;
  lift(code: string): void;
  fire(on: boolean): void;
  /** On, off, or the other way round. */
  aim(on?: boolean): void;
  swap(): void;
  zoom(): void;
  look(t: number, dx: number, dy: number): void;
  pause(): void;
}
/** How somebody likes it. */
export interface Feel {
  /** How far the eyes turn for the same way of the thumb. */ feel: number;
  /** Size of the buttons and how well one sees them. */ btn: number; see: number;
  lefty: boolean; buzz: boolean; names: boolean;
  /** Buttons that have been put somewhere else: from the edges, and how large. */ pad: Record<string, [number, number, number]>;
}

/** What a button is called where nothing is written on it. */
const CALLED: Record<string, string> = { trocar: 'Trocar de arma', ampliar: 'Ampliar a mira', esq: 'Espreitar para a esquerda', dir: 'Espreitar para a direita' };
interface Button {
  id: string; pic: string; name: string;
  /** Millimetres mean nothing here, but these pixels are the same size on every telephone: from the side, from below, across. */
  at: [number, number, number];
  /** Belongs to the thumb that walks. */
  left?: boolean;
  /** A key that goes down and up with the finger. */
  key?: string;
  /** In which of the two situations it can be there at all. */
  mode: 'pe' | 'carro';
  on(n: Now): boolean;
}
const BUTTONS: Button[] = [
  { id: 'fogo', pic: 'bala', name: 'Disparar', at: [86, 94, 80], mode: 'pe', on: (n) => n.gun || n.fists },
  { id: 'mira', pic: 'mira', name: 'Mira', at: [44, 178, 56], mode: 'pe', on: (n) => n.gun || n.fists },
  { id: 'agachar', pic: 'agachar', name: 'Agachar', at: [172, 46, 54], key: 'KeyC', mode: 'pe', on: () => true },
  { id: 'saltar', pic: 'pulo', name: 'Saltar', at: [34, 246, 50], key: 'Space', mode: 'pe', on: () => true },
  { id: 'atirar', pic: 'atirar', name: 'Atirar', at: [180, 114, 54], key: 'KeyG', mode: 'pe', on: (n) => n.tosses > 0 },
  { id: 'recarregar', pic: 'recarregar', name: 'Carregar', at: [116, 180, 50], key: 'KeyR', mode: 'pe', on: (n) => n.gun && n.dry },
  { id: 'arma', pic: 'arma', name: 'Arma', at: [230, 38, 48], key: 'KeyZ', mode: 'pe', on: (n) => n.gun || n.away },
  { id: 'bomba', pic: 'bomba', name: 'Bomba', at: [314, 38, 46], key: 'KeyB', mode: 'pe', on: (n) => n.bomb },
  { id: 'rebentar', pic: 'comando', name: 'Rebentar', at: [314, 96, 50], key: 'KeyK', mode: 'pe', on: (n) => n.armed },
  { id: 'trocar', pic: 'trocar', name: '', at: [244, 98, 44], mode: 'pe', on: (n) => n.gun && n.two && !n.scoped },
  { id: 'ampliar', pic: 'ampliar', name: '', at: [310, 38, 44], mode: 'pe', on: (n) => n.scoped },
  { id: 'folego', pic: 'folego', name: 'Fôlego', at: [150, 236, 48], key: 'ShiftLeft', left: true, mode: 'pe', on: (n) => n.scoped },
  { id: 'lanterna', pic: 'lanterna', name: 'Lanterna', at: [28, 28, 46], key: 'KeyF', mode: 'pe', on: () => true },
  { id: 'oculos', pic: 'oculos', name: 'Noturna', at: [84, 26, 46], key: 'KeyU', mode: 'pe', on: () => true },
  { id: 'esq', pic: 'esq', name: '', at: [200, 38, 46], key: 'KeyQ', left: true, mode: 'pe', on: (n) => n.gun || n.low },
  { id: 'dir', pic: 'dir', name: '', at: [254, 38, 46], key: 'KeyE', left: true, mode: 'pe', on: (n) => n.gun || n.low },
  { id: 'gas', pic: 'gas', name: 'Gás', at: [70, 104, 88], key: 'KeyW', mode: 'carro', on: () => true },
  { id: 'travar', pic: 'travar', name: 'Travar', at: [168, 70, 72], key: 'KeyS', mode: 'carro', on: () => true },
  { id: 'mao', pic: 'mao', name: 'De mão', at: [246, 46, 52], key: 'Space', mode: 'carro', on: () => true },
  { id: 'buzina', pic: 'buzina', name: 'Buzina', at: [170, 150, 50], key: 'KeyH', mode: 'carro', on: () => true },
  { id: 'farois', pic: 'farois', name: 'Faróis', at: [28, 28, 46], key: 'KeyF', mode: 'carro', on: () => true },
];
/** What lies in the drawer. */
const DRAWER: { id: string; pic: string; name: string; key: string; on(n: Now): boolean }[] = [
  { id: 'vista', pic: 'vista', name: 'Ver-me por trás, ou pelos meus olhos', key: 'KeyY', on: () => true },
  { id: 'planos', pic: 'planos', name: 'Os meus planos', key: 'KeyO', on: (n) => n.plans },
  { id: 'ligar', pic: 'telefone', name: 'Ligar ao Imbondeiro', key: 'KeyL', on: () => true },
  { id: 'dica', pic: 'dica', name: 'Mostra-me o caminho', key: 'KeyT', on: () => true },
  { id: 'outro', pic: 'trocar', name: 'Mudar o que atiras', key: 'KeyH', on: (n) => n.kinds },
  { id: 'lista', pic: 'lista', name: 'A missão, e o que já sabes', key: 'Tab', on: () => true },
];

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
/** How far the thumb can push the stick, and how far beyond that he starts to run. */
const REACH = 54, RUN = 1.3;
type Finger = { as: 'stick' | 'look' | 'button'; b?: string; x: number; y: number; t: number; x0: number; y0: number; el?: HTMLElement; list?: boolean };

export class Touch {
  /** Are fingers in charge, and not a mouse? */
  on = false;
  /** Where the stick stands: to the right, forwards. */
  x = 0;
  y = 0;
  run = false;
  readonly root = h('<div class="pad" hidden><div class="glass"></div><i class="stick"><b></b><u></u></i><div class="tops"></div><div class="drawer" hidden></div></div>');
  private stick: HTMLElement;
  private knob: HTMLElement;
  private drawer: HTMLElement;
  private feel: Feel;
  /** Where the pad belongs when it is not lent out. */
  private home: [HTMLElement, HTMLElement];
  private wires: Wires;
  private at = new Map<string, HTMLElement>();
  private fingers = new Map<number, Finger>();
  private last = 0;
  private sig = '';
  private mode = '';
  private now: Now | null = null;
  /** Called when fingers take over from a mouse, or the other way round. */
  changed: () => void = () => undefined;

  constructor(hud: HTMLElement, before: HTMLElement, feel: Feel, wires: Wires) {
    this.feel = feel;
    this.wires = wires;
    this.stick = this.root.querySelector('.stick')!;
    this.knob = this.stick.querySelector('b')!;
    this.drawer = this.root.querySelector('.drawer')!;
    const tops = this.root.querySelector('.tops')!;
    for (const [id, pic, name] of [['mais', 'mais', 'Mais'], ['mochila', 'saco', 'O que levas'], ['caderno', 'caderno', 'Caderno'], ['mapa', 'mapa', 'Mapa'], ['pausa', 'pausa', 'Pausa']]) tops.append(h(`<div class="b" role="button" data-b="${id}" aria-label="${name}">${icon(pic)}</div>`));
    for (const b of BUTTONS) { const e = h(`<div class="b" role="button" data-b="${b.id}" aria-label="${CALLED[b.id] ?? b.name}" hidden>${icon(b.pic)}${b.name ? `<span>${b.name}</span>` : ''}</div>`); this.at.set(b.id, e); this.root.append(e); }
    for (const d of DRAWER) { const e = h(`<div class="d" role="button" data-b="${d.id}">${icon(d.pic)}<span>${d.name}</span></div>`); this.at.set(d.id, e); this.drawer.append(e); }
    this.teach();
    hud.insertBefore(this.root, before);
    this.home = [hud, before];
    // a phone starts with fingers; anything else as soon as it is touched
    this.set(matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches);
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') { this.last = e.timeStamp; this.set(true); } }, { capture: true });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && this.on && !this.fingers.size && e.timeStamp - this.last > 1500 && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.set(false); }, { capture: true });
    hud.addEventListener('pointerdown', (e) => this.start(e));
    addEventListener('pointermove', (e) => this.move(e));
    for (const k of ['pointerup', 'pointercancel'] as const) addEventListener(k, (e) => this.end(e));
    // no magnifier, no second click made up by the browser
    hud.addEventListener('touchstart', (e) => { if (this.on && !(e.target as HTMLElement).closest('.riddle, .plan')) e.preventDefault(); }, { passive: false });
    this.lay();
    addEventListener('resize', () => this.lay());
  }
  /** Said the first time only: which thumb does what. Each goes as soon as its thumb has done it. */
  private lessons = new Map<'stick' | 'look', { e: HTMLElement; left: number }>();
  private teach() {
    try { if (localStorage.getItem('mukixi-dedos')) return; } catch { return; }
    for (const [k, t] of [['stick', 'Arrasta aqui para andar'], ['look', 'Arrasta aqui para olhar']] as const) { const e = h(`<p class="lesson" data-l="${k}">${icon(k === 'stick' ? 'manche' : 'olho')}<span>${t}</span></p>`); this.root.append(e); this.lessons.set(k, { e, left: 170 }); }
  }
  private learn(k: 'stick' | 'look', way: number) {
    const l = this.lessons.get(k);
    if (!l || (l.left -= way) > 0) return;
    l.e.remove();
    this.lessons.delete(k);
    if (!this.lessons.size) try { localStorage.setItem('mukixi-dedos', '1'); } catch { /* told again next time */ }
  }
  private set(on: boolean) {
    if (this.on === on) return;
    this.on = on;
    document.documentElement.classList.toggle('touch', on);
    if (!on) this.drop();
    this.changed();
  }

  // ---- where everything is
  /** A tablet is held further up, with hands that have more room. */
  private get tablet() { return Math.min(innerWidth, innerHeight) >= 600; }
  private get size() { return this.feel.btn * (this.tablet ? 1.22 : 1); }
  private get up() { return this.tablet ? Math.round(Math.min(innerHeight, innerWidth) * 0.07) : 0; }
  /** Puts every button in its place. */
  lay() {
    const { see, lefty, names, pad } = this.feel, btn = this.size, up = this.up, r = this.root;
    r.style.setProperty('--k', String(btn));
    r.style.setProperty('--see', String(see));
    this.home[0].style.setProperty('--k_', String(btn));
    this.home[0].style.setProperty('--up', `${up}px`);
    document.documentElement.classList.toggle('tablet', this.tablet);
    r.classList.toggle('lefty', lefty);
    r.classList.toggle('bare', !names);
    document.documentElement.classList.toggle('lefty', lefty);
    for (const b of BUTTONS) {
      const e = this.at.get(b.id)!, [x, y, s] = pad[b.id] ?? [b.at[0], b.at[1] + up / btn, 1], k = pad[b.id] ? 1 : btn, d = b.at[2] * btn * s;
      e.style.setProperty('--s', `${d.toFixed(1)}px`);
      const side = (b.left ?? false) !== lefty ? 'left' : 'right';
      e.style.left = e.style.right = 'auto';
      e.style[side] = `calc(env(safe-area-inset-${side}, 0px) + ${(x * k - d / 2).toFixed(1)}px)`;
      e.style.bottom = `calc(env(safe-area-inset-bottom, 0px) * .5 + ${(y * k - d / 2).toFixed(1)}px)`;
    }
  }

  /** Shows what makes sense now, and nothing else. */
  show(n: Now) {
    this.now = n;
    if (this.arranging) return;
    const off = !this.on || !n.mode;
    if (this.root.hidden !== off) { this.root.hidden = off; if (off) this.drop(); }
    if (off) return;
    if (this.mode !== n.mode) { this.mode = n.mode; this.root.dataset.mode = n.mode; this.drop(); }
    const sig = [n.gun, n.away, n.fists, n.arm, n.left, n.dry, n.two, n.aiming, n.scoped, n.low, n.torch, n.goggles, n.toss, n.tosses, n.kinds, n.bomb, n.armed, n.plans, n.mode, n.idle].join();
    if (this.sig === sig) return;
    this.sig = sig;
    // without a trigger, what can be done here moves down to where the thumb is
    this.root.classList.toggle('idle', n.idle);
    this.home[0].classList.toggle('calm', !n.gun && !n.fists && n.mode === 'pe');
    this.home[0].classList.toggle('full', n.mode === 'pe' && (n.gun || n.low));
    for (const b of BUTTONS) {
      const e = this.at.get(b.id)!, there = b.mode === n.mode && !(n.idle && n.mode === 'carro') && b.on(n);
      if (e.hidden === there) { e.hidden = !there; if (!there) this.lose(b.id); }
    }
    for (const d of DRAWER) this.at.get(d.id)!.hidden = !d.on(n);
    const say = (id: string, name: string, pic: string) => { const e = this.at.get(id)!, s = name + pic; if (e.dataset.sig === s) return; e.dataset.sig = s; e.innerHTML = `${icon(pic)}<span>${name}</span>`; e.setAttribute('aria-label', name); }, lit = (id: string, on: boolean) => this.at.get(id)!.classList.toggle('lit', on);
    if (n.gun) { say('fogo', 'Disparar', 'bala'); say('mira', 'Mira', 'mira'); } else { say('fogo', 'Murro', 'punho'); say('mira', 'Defender', 'escudo'); }
    say('agachar', n.low ? 'Levantar' : 'Agachar', n.low ? 'levantar' : 'agachar');
    say('arma', n.gun ? n.left : 'Tirar arma', 'arma');
    say('atirar', n.toss, 'atirar');
    this.at.get('atirar')!.dataset.n = String(n.tosses);
    lit('mira', n.aiming); lit('agachar', n.low); lit('lanterna', n.torch); lit('oculos', n.goggles); lit('arma', n.gun); lit('farois', n.torch);
  }

  // ---- fingers
  private zone(e: PointerEvent): 'stick' | 'look' { const x = e.clientX / innerWidth; return (this.feel.lefty ? x > 0.58 : x < 0.42) && e.clientY > innerHeight * 0.18 ? 'stick' : 'look'; }
  private start(e: PointerEvent) {
    if (!this.on || e.pointerType === 'mouse' || this.root.hidden) return;
    const t = e.target as HTMLElement;
    if (this.arranging) return this.grab(e);
    if (t.closest('.riddle, .plan')) return;
    const b = t.closest<HTMLElement>('[data-b]'), f: Finger = { as: 'look', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp };
    if (!b?.closest('.drawer') && b?.dataset.b !== 'mais') this.open(false);
    if (b) { f.as = 'button'; f.b = b.dataset.b!; f.el = b; b.classList.add('down'); this.buzz(8); this.fingers.set(e.pointerId, f); this.press(f.b, true); return; }
    f.as = this.zone(e);
    f.list = !!t.closest('.goals, .route');
    if ([...this.fingers.values()].some((q) => q.as === f.as)) return;
    this.fingers.set(e.pointerId, f);
    if (f.as === 'stick') { this.stick.classList.add('held'); this.place(f.x0, f.y0); this.push(f); }
  }
  private move(e: PointerEvent) {
    if (this.held) return this.carry(e);
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    if (f.as === 'stick') { this.learn('stick', Math.hypot(e.clientX - f.x, e.clientY - f.y) + 2); f.x = e.clientX; f.y = e.clientY; f.t = e.timeStamp; this.push(f); return; }
    if (f.as === 'button' && f.b !== 'fogo' && f.b !== 'mira') return;
    // the thumb on the trigger can still turn the eyes
    const list = e.getCoalescedEvents?.() ?? [];
    for (const q of list.length ? list : [e]) {
      const dx = q.clientX - f.x, dy = q.clientY - f.y, ms = Math.max(4, q.timeStamp - f.t);
      f.x = q.clientX; f.y = q.clientY; f.t = q.timeStamp;
      if (!dx && !dy) continue;
      this.learn('look', Math.hypot(dx, dy));
      // slow for aiming, quicker for turning round
      const v = Math.hypot(dx, dy) / ms, k = 6.4 * this.feel.feel * (0.78 + 0.62 * Math.min(1, v / 1.5));
      this.wires.look(q.timeStamp, dx * k, dy * k * 0.8);
    }
  }
  private end(e: PointerEvent) {
    if (this.held && e.pointerId === this.held.id) { this.held = null; return; }
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (f.as === 'button') { f.el?.classList.remove('down'); this.press(f.b!, false); return; }
    if (f.as === 'stick') this.rest();
    // a tap on the list shows the whole mission, another puts it away, a longer way across it is just walking
    if (f.list && e.type === 'pointerup' && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 9) { this.wires.press('Tab'); this.wires.lift('Tab'); }
  }
  /** A button that is no longer there lets go of what it held. */
  private lose(id: string) { for (const [k, f] of this.fingers) if (f.b === id) { this.fingers.delete(k); f.el?.classList.remove('down'); this.press(id, false); } }
  /** All fingers off. */
  drop() { for (const f of this.fingers.values()) if (f.as === 'button') { f.el?.classList.remove('down'); this.press(f.b!, false); } this.fingers.clear(); this.rest(); this.open(false); }

  private press(id: string, on: boolean) {
    const w = this.wires, key = /^Key[VX]$/.test(id) ? id : BUTTONS.find((b) => b.id === id)?.key;
    if (key) { if (on) w.press(key); else w.lift(key); return; }
    if (id === 'fogo') return w.fire(on);
    if (id === 'mira') { if (this.now?.gun) { if (on) w.aim(); } else w.aim(on); return; }
    if (!on) return;
    if (id === 'trocar') w.swap();
    else if (id === 'ampliar') w.zoom();
    else if (id === 'pausa') w.pause();
    else if (id === 'mais') this.open(!!this.drawer.hidden);
    else { const k = id === 'mapa' ? 'KeyM' : id === 'mochila' ? 'KeyI' : id === 'caderno' ? 'KeyN' : id === 'ligar' ? 'KeyL' : DRAWER.find((d) => d.id === id)?.key; if (k) { this.open(false); w.press(k); w.lift(k); } }
  }
  private open(on: boolean) { if (this.drawer.hidden === on) { this.drawer.hidden = !on; this.home[0].classList.toggle('pulled', on); this.root.querySelector('[data-b=mais]')!.classList.toggle('lit', on); } }
  buzz(ms: number) { if (this.feel.buzz && this.on) navigator.vibrate?.(ms); }

  // ---- the stick
  private place(x: number, y: number) { this.stick.style.translate = `${x}px ${y}px`; }
  private push(f: Finger) {
    const R = REACH * this.size, car = this.mode === 'carro';
    let dx = f.x - f.x0, dy = f.y - f.y0, d = Math.hypot(dx, dy);
    // the stick comes along when the thumb wanders off
    if (d > R * 1.9) { const k = (d - R * 1.9) / d; f.x0 += dx * k; f.y0 += dy * k; dx = f.x - f.x0; dy = f.y - f.y0; d = Math.hypot(dx, dy); this.place(f.x0, f.y0); }
    const v = Math.max(0, Math.min(1, (d / R - 0.14) / 0.72)), l = d || 1;
    if (car) { this.x = Math.sign(dx) * Math.max(0, Math.min(1, (Math.abs(dx) / R - 0.1) / 0.85)) ** 1.35; this.y = 0; this.run = false; } else { this.x = (dx / l) * v; this.y = (-dy / l) * v; this.run = d > R * RUN && -dy / l > 0.55; }
    const k = Math.min(1, R / l);
    this.knob.style.translate = car ? `${Math.max(-R, Math.min(R, dx))}px 0` : `${dx * k}px ${dy * k}px`;
    this.stick.classList.toggle('run', this.run);
  }
  private rest() { this.x = this.y = 0; this.run = false; this.stick.classList.remove('held', 'run'); this.stick.style.translate = this.knob.style.translate = ''; }

  // ---- putting the buttons where one likes them
  arranging: (() => void) | null = null;
  private held: { id: number; b: Button; x: number; y: number; dx: number; dy: number } | null = null;
  private chosen: Button | null = null;
  /** Lets every button be moved. `done` is called when that is over. */
  arrange(done: () => void) {
    const r = this.root, bar = h(`<div class="arrange"><p>Arrasta cada botão para onde te dá jeito.</p><label><span>Tamanho</span><input type="range" min="0.7" max="1.6" step="0.05" disabled></label><button type="button" class="again">Repor tudo</button><button type="button" class="ok">Pronto</button></div>`), size = bar.querySelector('input')!;
    document.body.append(r);
    r.hidden = false;
    r.classList.add('arranging');
    r.dataset.mode = 'pe';
    this.sig = '';
    for (const b of BUTTONS) this.at.get(b.id)!.hidden = b.mode !== 'pe' || b.id === 'ampliar';
    r.append(bar);
    size.oninput = () => { const b = this.chosen; if (!b) return; const p = this.feel.pad[b.id] ??= [b.at[0] * this.size, b.at[1] * this.size + this.up, 1]; p[2] = Number(size.value); this.lay(); };
    bar.querySelector<HTMLElement>('.again')!.onclick = () => { this.feel.pad = {}; this.lay(); };
    const start = (e: PointerEvent) => this.grab(e), [hud, before] = this.home;
    r.addEventListener('pointerdown', start);
    this.arranging = () => { r.removeEventListener('pointerdown', start); bar.remove(); r.classList.remove('arranging'); r.hidden = true; for (const e of r.querySelectorAll('.pick')) e.classList.remove('pick'); hud.insertBefore(r, before); this.arranging = this.held = this.chosen = null; this.sig = ''; done(); };
    bar.querySelector<HTMLElement>('.ok')!.onclick = () => this.arranging?.();
  }
  private grab(e: PointerEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.pad > .b'), b = el && BUTTONS.find((q) => q.id === el.dataset.b);
    if (!b) return;
    e.preventDefault();
    for (const q of this.root.querySelectorAll('.pick')) q.classList.remove('pick');
    el.classList.add('pick');
    this.chosen = b;
    const p = this.feel.pad[b.id] ??= [b.at[0] * this.size, b.at[1] * this.size + this.up, 1], size = this.root.querySelector<HTMLInputElement>('.arrange input')!;
    size.disabled = false;
    size.value = String(p[2]);
    this.held = { id: e.pointerId, b, x: e.clientX, y: e.clientY, dx: p[0], dy: p[1] };
  }
  private carry(e: PointerEvent) {
    const q = this.held!;
    if (e.pointerId !== q.id) return;
    const side = (q.b.left ?? false) !== this.feel.lefty ? 1 : -1, r = (q.b.at[2] * this.size * this.feel.pad[q.b.id][2]) / 2;
    this.feel.pad[q.b.id][0] = Math.max(r, Math.min(innerWidth - r, q.dx + (e.clientX - q.x) * side));
    this.feel.pad[q.b.id][1] = Math.max(r, Math.min(innerHeight - r, q.dy - (e.clientY - q.y)));
    this.lay();
  }
}

/** The same as the list of keys, for those who have none: a picture and what it does. */
export const THUMBS: [string, [string, string][]][] = [
  ['Andar e olhar', [['manche', 'Polegar esquerdo: arrasta para andar. Até à seta, corres'], ['mira', 'Polegar direito: arrasta em qualquer sítio livre para olhar à volta'], ['agachar', 'agachar e levantar'], ['pulo', 'saltar, passar por cima de um muro ou entrar por uma janela'], ['esq', 'espreitar para os lados, enquanto carregas'], ['lanterna', 'lanterna']]],
  ['Agir', [['usar', 'O que podes fazer aparece escrito. Toca, ou mantém o dedo até encher'], ['trocar', 'a segunda ação, quando há duas: mudar de roupa, empurrar, largar'], ['atirar', 'mantém para ver o arco, larga para atirar']]],
  ['Lutar', [['punho', 'murro, quando há alguém à tua frente'], ['escudo', 'defender, enquanto carregas'], ['usar', 'por trás de alguém: agarrar até adormecer, mantendo o dedo até ao fim']]],
  ['Em cima', [['mapa', 'mapa: um dedo arrasta, dois aproximam, um toque põe a tua marca'], ['saco', 'o que levas contigo: roda cada coisa com o dedo, e usa-a dali'], ['caderno', 'caderno: as pistas e o raciocínio'], ['mais', 'os teus planos, pedir uma dica, esconder as armas, mudar o que atiras'], ['pausa', 'pausa, guardar o jogo e definições'], ['lista', 'um toque nos objetivos encolhe a lista, outro abre-a']]],
  ['Jipe', [['manche', 'Polegar esquerdo: para os lados, vira'], ['gas', 'acelerar'], ['travar', 'travar e recuar'], ['mao', 'travão de mão'], ['buzina', 'buzina'], ['farois', 'faróis']]],
];

// ---- the page around it
/** Asks to lay the telephone on its side. The button leads out, for those who cannot. */
export function turn(out: () => void) {
  const e = h(`<div class="turn" role="alert"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM11 18.300h2"/></svg><b>Deita o telemóvel</b><p>O jogo é na horizontal, para teres um polegar de cada lado. Se o ecrã não virar, desliga o bloqueio de rotação.</p><button type="button">Voltar ao menu</button></div>`);
  e.querySelector('button')!.onclick = out;
  document.body.append(e);
}
type Lockable = ScreenOrientation & { lock?(o: string): Promise<void> };
/** Standing up, there is no room for two thumbs. */
export const upright = () => matchMedia('(orientation: portrait)').matches;
/** Whole screen and lying down, where the browser can do that. Has to be asked for by a finger. */
export async function whole() {
  const d = document.documentElement;
  try { if (!document.fullscreenElement) await d.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* not on this one */ }
  try { await (screen.orientation as Lockable | undefined)?.lock?.('landscape'); } catch { /* the player turns it himself */ }
}
/** Keeps the screen lit while nobody touches it, as during a story. */
export class Awake {
  private lock: { release(): Promise<void> } | null = null;
  private want = false;
  constructor() { document.addEventListener('visibilitychange', () => { if (this.want && !document.hidden) void this.take(); }); }
  private async take() { try { this.lock = (await (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen')) ?? null; } catch { /* the battery is low */ } }
  set(on: boolean) { if (on === this.want) return; this.want = on; if (on) void this.take(); else { void this.lock?.release().catch(() => undefined); this.lock = null; } }
}
/** There are no keys on a telephone: the same advice, in terms of what is on the glass. */
const WORDS: [RegExp, string][] = [
  [/ \(tecla O\)/g, ' (botão ⋯)'], [/ \(tecla L\)/g, ' (botão ⋯, depois o telefone)'], [/com T pedes uma pista/g, 'no botão ⋯ pedes uma pista'], [/ \([MNFVXTZOIL]\)/g, ''], [/sconde-as com B/g, 'sconde-as no botão ⋯'], [/A lanterna é a tecla F\./g, 'A lanterna está do lado esquerdo do ecrã.'], [/Não largues a tecla a meio/g, 'Não largues o botão a meio'],
];
export const spoken = (t: string) => WORDS.reduce((s, [a, b]) => s.replace(a, b), t);
