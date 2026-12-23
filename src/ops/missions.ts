import type { CheckDef } from './checks';
import type { RideDef } from './drive';
import type { Skill, Stop } from './guard';
import type { Goods, Mission } from './mission';
import { board, mix, pick, two, type Puzzle, type Secret } from './riddle';
import { HUILA } from './tales/huila';
import { LUANDA } from './tales/luanda';
import { MAIOMBE } from './tales/maiombe';
import { PORTO } from './tales/porto';
import type { Sign } from './signs';
import type { LifeDef } from './life';
import type { Act, Job, Place, Talk } from './story';
import type { CamDef } from './watch';
import type { Miss } from './wits';

/** Everything that makes one contract: the place, who works there and why, what can be used, and the story. */
export interface Suit { name: string; /** May carry a gun in the open. */ armed?: boolean; /** Colour of the sleeves. */ sleeve: [number, number, number] }
export interface Zone { /** Under a floor, not on it. */ low?: boolean; name: string; box: [number, number, number, number]; /** Who belongs here; everybody when left out. */ suits?: string[]; /** Strangers are shot at instead of warned. */ grave?: boolean }
export interface Person {
  id: string; role: 'target' | 'chief' | 'guard' | 'civil'; model: string; suit: string; voice: string; name?: string; stops: Stop[];
  /** The acts in which this person is there; always, when left out. */
  from?: number; until?: number;
  /** Height of the floor, in a room under another. */
  y?: number;
  /** Where to hide when it gets bad. */
  safe?: [number, number];
  gun?: 'ak' | 'pistola';
  /** Keeps to the side of this person. */
  ward?: string;
  size?: number; range?: number;
  /** Only on the hardest level. */
  hard?: boolean;
  /** For the file on the desk. */
  brief?: string;
}
export interface Spot { at: [number, number]; y?: number; label: string }
/** Something to pick up. */
export interface Item extends Spot { /** Lies in the safe of this name. */ inside?: string; id: string; model: string; turn?: number; goal?: string; need?: boolean; say?: string; /** Shown once it is in the pocket. */ got?: string;
  /** What it is called in the pocket, and what one sees on it when looking closely: never what it is for. */
  name?: string; look?: string | ((s: Secret) => string);
  /** Doors with a lock of this name open with it. */
  opens?: string; when?: (m: Mission) => boolean;
  /** Three keys on a ring. */
  ring?: boolean }
/** Something to do somewhere. */
export interface Use extends Spot {
  id: string; hold?: number; reach?: number; key?: 'V' | 'X';
  /** An item it takes, or a condition. */
  needs?: string; when?: (m: Mission) => boolean;
  once?: boolean;
  /** Looks harmless to others. */
  plain?: boolean;
  /** Name on the marker. */
  mark?: string;
  run: (m: Mission) => void;
}
/** One thought-out way to do it, shown step by step to those who want help. */
/** Something shut that wants thinking, not strength. */
export interface Lock extends Spot {
  id: string;
  /** What stands there: a safe with a door that swings open, keys on a wall, or nothing new. */
  model?: 'cofre' | 'teclado';
  turn?: number;
  reach?: number;
  plain?: boolean;
  mark?: string;
  when?: (m: Mission) => boolean;
  /** Can be worked on once more after the lights are back. */
  again?: boolean;
  puzzle: (s: Secret, time: number) => Puzzle;
  /** Doors with a lock of this name open with it. */
  opens?: string;
  run?: (m: Mission, ok: boolean) => void;
  ring?: (m: Mission) => void;
}
export interface Way { title: string; about: string; steps: { text: string; done: (m: Mission) => boolean; at?: string }[] }
export interface Line { who: string; text: string; s?: number }
export interface MissionDef {
  id: string; map: string; n: number; province: string; title: string; place: string; when: string;
  brief: string[];
  suits: Record<string, Suit>;
  /** What the player arrives in. */
  own: string;
  zones: Zone[];
  people: Person[];
  start: [number, number, number];
  /** The story in parts, what people have to say, work to be had, and what is worth knowing on the plan. */
  acts?: Act[]; talks?: Talk[]; jobs?: Job[]; places?: Place[];
  /** Traffic, boats, cranes, and poles across a road. */
  life?: LifeDef;
  /** What the target looks for at his places. */
  misses?: Miss[];
  /** Things that only turn up in this story, with what one sees on them. */
  goods?: Record<string, Goods>;
  /** Kwanzas in the pocket at the start. */
  money?: number;
  /** Rooms under a floor, and the ladders that lead there. */
  cellars?: number[][];
  climbs?: { at: [number, number]; top: [number, number, number]; foot: [number, number, number]; down: string; up: string }[];
  /** Arrives with the gun hidden. */
  quiet?: boolean;
  /** People who work here do not care who walks by. */
  aloof?: boolean;
  exits: (Spot & { needs?: string; /** Moves to where the car was left. */ car?: boolean; /** Past people who look at faces: shut while there is an alarm, and to whoever is known. */ watched?: string })[];
  /** A floor that never quite stands still. */
  sway?: { box: [number, number, number, number]; y: number };
  /** The road that is driven before the place itself; and what has to be done before the car goes anywhere. */
  ride?: RideDef;
  tank?: string;
  flee: [number, number];
  hides: Spot[];
  power: Spot & { on: string; off: string };
  items: Item[];
  uses: Use[];
  /** Drawn by lot when a round begins: codes, names, the numbers on the walls. */
  secrets?: (r: () => number) => Secret;
  locks?: Lock[];
  signs?: Sign[];
  cams?: CamDef[];
  /** Where everybody is searched. */
  checks?: CheckDef[];
  /** Bags that somebody has left behind. */
  bags?: { at: [number, number]; turn: number }[];
  /** Footpaths that few people know, for the plan. */
  trails?: { name: string; path: [number, number][] }[];
  ways: Way[];
  /** The drink that can be poisoned, and the stop at which it is drunk. */
  cup: { at: [number, number, number]; model: string; label: string; tag: string };
  /** Water, or a drop, to push someone into. */
  edges?: { tag: string; label: string; fate: 'drowned' | 'fell'; /** Bodies can be thrown in here. */ box?: [number, number, number, number] }[];
  /** Something rigged that kills him a few seconds after he reaches a place. */
  trap?: { tag: string; needs: string; after: number; fate: 'burnt' };
  drop?: { over: [number, number]; high: number; model: string; /** Metres of cable. */ cable?: number };
  /** Rolls down the line once its brake is off. */
  wagon?: { at: [number, number]; to: [number, number] };
  logs?: { at: [number, number]; to: [number, number] };
  tree?: { at: [number, number]; to: [number, number] };
  birds?: [number, number, number][];
  extra?: { id: string; text: string; done: (m: Mission) => boolean }[];
  rain?: boolean;
  open: Line[];
  talk?: { tag: string; near: number; lines: Line[]; proof?: string };
  after: Line[];
  won: string[];
  /** Lines said by nobody in particular, so that they get recorded too. */
  lines?: { voice: string; text: string; mood?: string }[];
}
/** What turns a contract into a longer story. */
export interface Tale {
  money: number; quiet?: boolean; brief?: string[]; acts: Act[]; talks: Talk[]; jobs: Job[]; places: Place[]; people: Person[];
  cellars?: MissionDef['cellars']; sway?: MissionDef['sway']; climbs?: MissionDef['climbs']; life?: LifeDef; misses?: Miss[]; goods?: MissionDef['goods'];
  /** These come before those that are there already, because the first that fits counts. */
  zones?: Zone[];
  /** Whatever else has to be different. */
  edit?: (d: MissionDef) => void;
}
function told(d: MissionDef, t: Tale): MissionDef {
  const { people, zones, edit, brief, ...rest } = t;
  Object.assign(d, rest);
  if (brief) d.brief = brief;
  d.people.push(...people);
  d.zones.unshift(...(zones ?? []));
  edit?.(d);
  return d;
}
const f = (x: number, z: number, o: Partial<Stop> = {}): Stop => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;

/** Whose guests may sit in the raised corner, and what its guard answers. */
const DONAS = ['Helena', 'Beatriz', 'Lurdes', 'Teresa'], VIP = ['Vens com ela? Então faz favor.', 'Não conheço ninguém com esse nome. Vai dançar.'];
const luanda: MissionDef = {
  id: 'luanda', map: 'ilha', n: 1, province: 'Luanda', title: 'Noite na Ilha', place: 'Clube Maré Alta, Ilha de Luanda', when: 'Sexta-feira, 22:40',
  brief: [
    'Há uma máscara de ouro com dois chifres compridos: a Máscara da Palanca. Toda a gente julga que já a viu. Quase todos viram uma cópia.',
    'Dário Fontes vende essas cópias no clube dele, na Ilha. Esta noite há festa e a casa está cheia. Os clientes e o pessoal não têm culpa de nada.',
    'À porta revistam toda a gente: com armas não passas da entrada. Há quem entre pelo beco de serviço e pela praia. O Dário não pode acabar a noite. Traz o telemóvel das contas, que ele fecha no cofre do escritório.',
  ],
  suits: {
    festa: { name: 'Roupa de festa', sleeve: [0.55, 1.1, 1.7] },
    empregado: { name: 'Empregado de mesa', sleeve: [3.6, 3.5, 3.3] },
    seguranca: { name: 'Segurança', sleeve: [0.16, 0.16, 0.18] },
  },
  own: 'festa', quiet: true,
  zones: [
    { name: 'Entrada', box: [-3.4, 3.4, -28.0, -24.6], suits: ['empregado', 'seguranca'] },
    { name: 'Escritório do Dário', box: [-27, -18.6, 8, 19], suits: [], grave: true },
    { name: 'Antecâmara', box: [-18.6, -14, 8, 19], suits: ['seguranca'] },
    { name: 'Zona VIP', box: [7.4, 24.3, 9, 18.2], suits: ['empregado', 'seguranca'] },
    { name: 'Só pessoal', box: [-9, -5, -26, -13], suits: ['empregado', 'seguranca'] },
    { name: 'Cozinha', box: [-27, -9, -26, -13], suits: ['empregado', 'cozinha', 'seguranca'] },
    { name: 'Atrás do balcão', box: [-25, -15, 0.7, 3.1], suits: ['empregado'] },
    { name: 'Palco', box: [-10.8, -0.6, 10.1, 16.4], suits: ['empregado', 'seguranca'] },
    { name: 'Beco de serviço', box: [-52, -27, -26, 20], suits: ['empregado', 'seguranca'] },
    { name: 'Pontão privado', box: [12.4, 18.6, 33, 63], suits: ['seguranca'] },
    { name: 'Clube Maré Alta', box: [-27, 27, -26, 20.2] },
    { name: 'Praia', box: [-52, 52, 20.2, 70] },
    { name: 'Avenida', box: [-80, 80, -80, 80] },
  ],
  people: [
    { id: 'dario', role: 'target', model: 'dario', suit: 'dono', voice: 'dario', name: 'Dário Fontes', safe: [-25.4, 17.4], brief: 'Fato branco, cabelo rapado, fio de ouro. Bebe no VIP, fala ao microfone no palco e faz as chamadas sérias na ponta do pontão.',
      stops: [
        f(22.95, 14.4, { face: E, act: 'sit', also: 'drink', wait: 26, tag: 'copo', say: 'Mais uma garrafa para esta mesa. A casa é nossa!' }),
        f(-2.7, 10.85, { face: S, act: 'talk', wait: 21, tag: 'palco', say: 'Boa noite, Ilha! Hoje a primeira rodada é por minha conta!' }),
        f(-21.75, 13.6, { face: E, act: 'sit', also: 'read', wait: 30, tag: 'contas', say: 'Quarenta máscaras num mês. E cada um julga que tem a única.' }),
        f(14, 59.7, { face: N, act: 'phone', wait: 25, tag: 'pontao', say: 'Moreira, preciso de mais cinco até sexta. E que o ouro não saia com o suor!' }),
      ] },
    { id: 'teixeira', role: 'chief', model: 'seguranca', suit: 'seguranca', voice: 'g3', name: 'Teixeira', gun: 'pistola', size: 1.05, ward: 'dario', stops: [f(19.0, 10.7, { face: N, act: 'back' }), f(-10.8, 8.6, { face: S, act: 'cross' }), f(-15.6, 13.6, { face: W, act: 'back' }), f(12.0, 32.2, { face: S, act: 'cross' })] },
    { id: 'porta1', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g1', gun: 'pistola', size: 1.04, stops: [f(-2.7, -27.2, { face: S, act: 'cross', wait: 60, say: 'Boa noite, chefe. Primeiro a revista, depois a festa.' })] },
    { id: 'porta2', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g2', gun: 'pistola', stops: [f(2.7, -27.2, { face: S, act: 'back', wait: 40 }), f(3.4, -31.2, { face: S, act: 'phone', wait: 12 })] },
    { id: 'vip', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g1', gun: 'pistola', stops: [f(6.7, 15.6, { face: S, act: 'cross', wait: 26, say: 'O VIP é só para quem vem com alguém. Diz-me com quem, e logo se vê.' }), f(6.9, 11.2, { face: E, act: 'back', wait: 14 })] },
    { id: 'escritorio', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g2', gun: 'pistola', stops: [f(-15.3, 10.6, { face: 0.4, act: 'back', wait: 30, say: 'O cartão suplente está no quadro da cozinha. Um dia roubam-no.' }), f(-16.2, 17.2, { face: 2.6, act: 'phone', wait: 14 }), f(-12.6, 14.6, { face: W, act: 'cross', wait: 12 })] },
    { id: 'praia', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g3', gun: 'pistola', stops: [f(3.6, 23.8, { face: N, wait: 8 }), f(23.4, 24.8, { face: 0.4, wait: 6 }), f(31.2, 31.4, { face: N, wait: 7 }), f(5.8, 31.6, { face: N, wait: 6, say: 'Quando ele telefona no pontão, nem o Teixeira pode chegar perto.' }), f(-17.4, 24.6, { face: 0.3, wait: 7 })] },
    { id: 'servico', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g1', gun: 'pistola', stops: [f(-29.4, -9.4, { face: E, act: 'phone', wait: 14 }), f(-36.2, -17.6, { face: 2.6, wait: 7 }), f(-34.2, 4.4, { face: N, wait: 8 })] },
    { id: 'atrio', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g2', gun: 'pistola', hard: true, stops: [f(-3.4, -15.2, { face: W, act: 'cross', wait: 16 }), f(2.6, -10.4, { face: N, act: 'back', wait: 12 })] },
    { id: 'pista', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g3', gun: 'pistola', hard: true, stops: [f(-13.6, 6.0, { face: W, act: 'cross', wait: 14 }), f(-12.8, -3.6, { face: 0.6, act: 'back', wait: 10 }), f(2.8, 2.6, { face: E, wait: 9 })] },
    { id: 'barman', role: 'civil', model: 'empregado', suit: 'empregado', voice: 't1', safe: [-23.6, 2.0], stops: [f(-20.6, 2.1, { face: N, act: 'work', wait: 16 }), f(-17.2, 2.1, { face: N, act: 'work', wait: 12 }), f(-21.8, 1.9, { face: S, act: 'work', wait: 9 })] },
    { id: 'mesa1', role: 'civil', model: 'empregado', suit: 'empregado', voice: 't2', safe: [-11.4, -15.4], stops: [f(-17.4, -16.9, { face: S, act: 'work', wait: 9 }), f(-15.0, 5.0, { face: 2.4, act: 'carry', wait: 7 }), f(18.9, 13.4, { face: W, act: 'carry', wait: 9, say: 'O senhor Dário só bebe do copo dele. É aquele, na mesa do canto.' }), f(-6.8, -15.4, { face: W, act: 'back', wait: 8 })] },
    { id: 'mesa2', role: 'civil', model: 'empregado', suit: 'empregado', voice: 't1', safe: [-11.4, -18.0], stops: [f(-14.6, -16.6, { face: N, act: 'work', wait: 8 }), f(11.0, -17.6, { face: W, act: 'carry', wait: 8 }), f(20.6, -20.8, { face: 1.2, act: 'carry', wait: 8 })] },
    { id: 'cozinheira', role: 'civil', model: 'cozinheira', suit: 'cozinha', voice: 'f1', size: 0.93, safe: [-12.4, -20.6], stops: [f(-14.0, -24.45, { face: S, act: 'work', wait: 26 }), f(-18.2, -19.6, { face: N, act: 'work', wait: 18, say: 'Raticida ao pé das grades de cerveja. Eu já disse que isso é um perigo.' })] },
    { id: 'dj', role: 'civil', model: 'convidado', suit: 'festa', voice: 't2', safe: [-3.4, 16.4], stops: [f(-5, 12.5, { face: S, act: 'work', wait: 90 })] },
    { id: 'zungueira', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', size: 0.92, safe: [22, -47.4], stops: [f(6.2, -47.25, { face: N, act: 'work', wait: 40, say: 'Peixe fresco, meu filho! Leva um, que lá dentro cobram o dobro.' })] },
    { id: 'motorista', role: 'civil', model: 'operario2', suit: 'candongueiro', voice: 't2', safe: [27, -46.6], stops: [f(14.6, -45.2, { face: 0.4, act: 'phone', wait: 40, say: 'Centro, praia, aeroporto! Ainda tem lugar!' })] },
    ...([['convidada', -7.4, 1.4, 0.9], ['convidado', -6.1, 2.4, -2.2], ['convidada2', -3.0, 4.6, -1.2], ['convidado', -4.5, 5.2, 1.9], ['convidada', -8.2, 6.2, 2.6], ['convidada2', -1.2, 0.8, -0.6]] as [string, number, number, number][]).map(([model, x, z, face], i): Person => ({ id: 'danca' + i, role: 'civil', model, suit: 'cliente', voice: model === 'convidado' ? 't1' : 'f1', size: model === 'convidado' ? 1 : 0.94, safe: [2.4 + (i % 3), -15 - i], stops: [f(x, z, { face, act: 'dance', wait: 999 })] })),
    { id: 'bar1', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't2', safe: [3.4, -22], stops: [f(-21.6, 5.15, { face: S, act: 'drink', wait: 50, say: 'O Dário vende qualquer coisa a qualquer pessoa. Até a mesma coisa, duas vezes.' }), f(-11.6, -6.0, { face: 1.6, act: 'talk', wait: 20 })] },
    { id: 'bar2', role: 'civil', model: 'convidada2', suit: 'cliente', voice: 'f1', size: 0.94, safe: [2.6, -23], stops: [f(-18.4, 5.2, { face: 2.6, act: 'talk', wait: 45, clue: 'Conversa ao balcão, sobre o VIP', say: DONAS.map((n) => `Quem manda no VIP hoje é a ${n}. Basta dizer que vens com ela.`) }), f(3.4, -4.8, { face: W, act: 'phone', wait: 18 })] },
    { id: 'vip1', role: 'civil', model: 'convidada', suit: 'cliente', voice: 'f1', size: 0.94, safe: [20.4, 16.4], stops: [f(20.4, 16.75, { face: S, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'vip2', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't1', safe: [12.4, 15.4], stops: [f(16.5, 16.75, { face: S, act: 'sit', also: 'drink', wait: 999 })] },
    { id: 'fogueira1', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't2', safe: [-22, 24], stops: [f(-10.35, 31.45, { face: -2.1, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'fogueira2', role: 'civil', model: 'convidada2', suit: 'cliente', voice: 'f1', size: 0.94, safe: [-24, 25], stops: [f(-14.05, 31.45, { face: 2.1, act: 'sit', wait: 999 })] },
  ],
  start: [11.4, -40.4, 0.35], flee: [8, -36.6],
  exits: [{ at: [17.4, -43.6], label: 'Apanhar o táxi', watched: 'O táxi não pára com esta confusão. Procura outra saída, ou espera que acalmem.' }, { at: [15.0, 54.6], label: 'Fugir na lancha' }, { at: [-47.6, 28], label: 'Ir embora pela praia' }],
  hides: [{ at: [-22.6, -24.4], label: 'na arca frigorífica' }, { at: [-38.0, -11.2], label: 'no contentor do lixo' }, { at: [-7.9, -24.5], label: 'no cacifo' }, { at: [37.6, 34.6], label: 'na canoa' }, { at: [-15.4, 21.5], label: 'nos arbustos' }, { at: [-26.2, 14], label: 'atrás das estantes' }, { at: [10.2, -28.9], label: 'nos canteiros da entrada' }],
  power: { at: [-39.7, -3.2], y: 1.3, label: 'o quadro da luz', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'telemovel', model: 'telemovel', inside: 'cofre', at: [-26.3, 18.3], turn: 0.6, label: 'Levar o telemóvel das contas', goal: 'Leva o telemóvel das contas, do cofre do escritório', need: true, say: '«Moreira, o do filme: 12 cópias. Pimenta, transporte: 9 caixas. Palanca: 3 pagamentos.» Palanca és tu. Nunca recebeste nada disto.' },
    { id: 'cartao', model: 'cartao', at: [-9.35, -15.75], y: 1.32, turn: 1.57, label: 'Levar o cartão do escritório', got: 'Abre o escritório e a porta que dá para a praia.' },
    { id: 'veneno', model: 'vial', at: [-28.2, -14.55], y: 0.80, label: 'Levar o raticida', got: 'O copo dele fica no VIP. De empregado, ninguém te pergunta nada.' },
  ],
  uses: [
    { id: 'farda', at: [-5.9, -24.2], y: 1.3, label: 'Vestir a roupa de empregado', key: 'X', hold: 1.8, once: true, mark: 'Roupa de empregado', run: (m) => m.wear('empregado') },
    { id: 'cabo', at: [-9.9, 15.1], y: 0.9, reach: 1.7, label: 'Descarnar o cabo do microfone', hold: 1.8, once: true, mark: 'Amplificador', run: (m) => m.note('O próximo que pegar naquele microfone apanha com a corrente toda.') },
    { id: 'peixe', at: [6.2, -45.9], y: 0.95, reach: 1.7, label: 'Comprar peixe grelhado', hold: 0.5, plain: true, once: true, run: (m) => m.read('Vendedora', '«O patrão da casa? Todas as noites vai sozinho à ponta do pontão, falar ao telefone. Fica lá um bom bocado.»') },
    { id: 'quadro', at: [-9.3, -14.6], y: 1.6, reach: 1.7, label: 'Ler o quadro da cozinha', hold: 0.3, plain: true, mark: 'Quadro da cozinha', run: (m) => m.read('Quadro', '«Sr. Dário: gin no VIP, copo dele, NÃO trocar. Discurso no palco. Escritório: não incomodar. Cartão suplente: aqui, no gancho. Cofre, código novo: os anos da casa lidos ao contrário, depois a mesa dele a dobrar. Quem escrever isto por extenso vai para a rua.»') },
  ],
  secrets: (r) => { const anos = pick(r, [12, 13, 14, 15, 16, 17, 18, 19, 21, 23, 24]), mesa = 3 + Math.floor(r() * 7); return { vez: String(Math.floor(r() * 4)), anos: String(anos), mesa: String(mesa), cofre: String(anos).split('').reverse().join('') + two(mesa * 2), nomes: mix(r, [...DONAS, 'Matilde']).join() }; },
  locks: [
    { id: 'cofre', model: 'cofre', at: [-26.3, 18.3], turn: 2.36, label: 'Abrir o cofre', mark: 'Cofre do Dário', puzzle: (s) => ({ kind: 'code', title: 'Cofre do Dário', about: 'Quatro algarismos.', keys: [s.cofre] }) },
    { id: 'convite', at: [6.8, 13.4], reach: 2.4, plain: true, label: 'Dizer com quem vens', mark: 'Segurança do VIP', when: (m) => m.suit === 'festa' && !m.free.has('Zona VIP') && !!m.near('vip', 4.5), puzzle: (s) => ({ kind: 'word', title: 'Com quem vens?', about: 'O segurança do VIP olha-te de cima a baixo.', words: s.nomes.split(','), keys: [DONAS[Number(s.vez)]] }), run: (m, ok) => { if (ok) { m.free.add('Zona VIP'); m.tellAs('vip', VIP[0]); } else { m.tellAs('vip', VIP[1]); if (m.slip('convite') >= 2) m.near('vip', 6)?.warn(m.where, m.world); } } },
  ],
  signs: [
    { at: [4.6, 1.75, -26.18], turn: Math.PI, size: [1.0, 1.42], look: 'cartaz', text: (s) => [`${s.anos} ANOS`, 'CLUBE MARÉ ALTA', 'Hoje, noite de aniversário', 'Entrada com revista'], note: (s) => ({ title: 'Cartaz à entrada do clube', text: `O clube faz ${s.anos} anos.` }) },
    { at: [21.3, 1.31, 14.55], turn: -2.5, size: [0.24, 0.15], look: 'placa', tilt: 0.25, text: (s) => [`MESA ${s.mesa}`, 'Reservada: D. Fontes'], note: (s) => ({ title: 'Mesa do Dário, no VIP', text: `É a mesa ${s.mesa}.` }), reach: 3.0 },
  ],
  cams: [{ at: [-14.25, 2.62, 18.6], turn: -2.75, sweep: 0.45, reach: 10 }, { at: [-27.35, 2.55, -8.8], turn: -Math.PI / 2, sweep: 0.95, reach: 13 }],
  checks: [{ id: 'porta', at: [0, -28.6], r: 3.4, from: [0, -1], men: ['porta1', 'porta2'], opens: ['Entrada'], known: ['seguranca', 'empregado'], warn: 'À porta do clube revistam toda a gente. Com armas não entras: esconde-as com B, ou procura outra entrada no mapa (M).' }],
  trails: [{ name: 'Pelo beco e pela areia', path: [[-26, -36], [-33, -32], [-33, -20.4], [-33, -6.8], [-31, 6.8], [-30.9, 18], [-27.2, 21.5], [-14, 22.5], [-1, 21], [-1, 16]] }],
  lines: VIP.map((text) => ({ voice: 'g1', text })),
  cup: { at: [21.45, 1.235, 14.85], model: 'copo', label: 'o gin do Dário', tag: 'copo' },
  edges: [{ tag: 'pontao', label: 'Empurrar para o mar', fate: 'drowned', box: [12.6, 15.4, 44, 61] }],
  trap: { tag: 'palco', needs: 'cabo', after: 6, fate: 'burnt' },
  ways: [
    { title: 'Última rodada', about: 'Ele só bebe do copo dele, no VIP. O empregado passa sem perguntas.', steps: [{ text: 'Veste-te de empregado no vestiário do pessoal', done: (m) => m.suit === 'empregado', at: 'farda' }, { text: 'Apanha o raticida no beco de serviço', done: (m) => m.has.has('veneno'), at: 'veneno' }, { text: 'Deita-o no copo do VIP', done: (m) => m.dosed || m.drunk, at: 'copo' }, { text: 'Espera que ele se sente a beber', done: (m) => m.drunk }] },
    { title: 'Som e luz', about: 'Todas as noites pega no microfone. O amplificador está atrás do palco.', steps: [{ text: 'Descarna o cabo atrás do palco', done: (m) => m.done.has('cabo') || m.done.has('armadilha'), at: 'cabo' }, { text: 'Espera pelo discurso', done: (m) => m.done.has('armadilha') }] },
    { title: 'Chamada privada', about: 'Na ponta do pontão está sempre sozinho.', steps: [{ text: 'Vai pela areia e espera que ele telefone', done: (m) => m.at('pontao') }, { text: 'Empurra-o para o mar', done: (m) => m.killed('drowned') }] },
    { title: 'Hora das contas', about: 'No escritório fica de costas para a porta.', steps: [{ text: 'Leva o cartão do quadro da cozinha', done: (m) => m.has.has('cartao'), at: 'cartao' }, { text: 'Entra pela porta da praia quando ele fizer contas', done: (m) => m.at('contas') }, { text: 'Trata dele por trás', done: (m) => m.killed('strangled') }] },
  ],
  open: [
    { who: 'Controlo', text: 'Palanca, chegaste à Ilha. Guarda a arma e entra como toda a gente.', s: 5 },
    { who: 'Controlo', text: 'O alvo é o de fato branco. O telemóvel é para mim, sem o abrires.', s: 5 },
  ],
  after: [{ who: 'Controlo', text: 'Acabou-se a festa. Sai com calma, como quem vai apanhar ar.', s: 4 }],
  won: [
    'A música só parou às quatro da manhã. No dia seguinte o clube abriu na mesma, com outro nome à porta.',
    'O telemóvel não tinha palavra-passe. As cópias vêm todas do mesmo sítio: um filme que está a ser rodado há três anos na floresta do Maiombe, e que ninguém viu.',
    'E lá no meio, três pagamentos a «Palanca». Tu nunca recebeste nada. Alguém anda a usar o teu nome.',
  ],
};

const benguela: MissionDef = {
  id: 'benguela', map: 'porto', n: 3, province: 'Benguela', title: 'Porto', place: 'Cais comercial', when: 'Quinta-feira, 17:15',
  brief: [
    'Duarte Pimenta é transportador no Porto. As cópias da máscara viajam com ele, em caixas que dizem «cenários de cinema». Ninguém as abre, porque ninguém quer ver cenários.',
    'O navio Estrela do Sul larga hoje. O Pimenta anda de um lado para o outro para ver a carga subir: o escritório cor-de-rosa, o armazém, a grua, o navio e a linha do comboio.',
    'No porto toda a gente traz colete e capacete. Sem isso não passas da cancela, e com uma arma também não: revistam quem entra. O navio não pode levar o Pimenta. Traz a lista de carga que ele fecha no cofre: ali diz quem encomendou tudo.',
  ],
  suits: {
    rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] },
    estivador: { name: 'Estivador', sleeve: [0.35, 0.62, 1.1] },
    portuario: { name: 'Segurança do porto', armed: true, sleeve: [1.4, 2.1, 3.0] },
    marinheiro: { name: 'Marinheiro', sleeve: [3.6, 3.5, 3.2] },
  },
  own: 'rua', quiet: true,
  zones: [
    { name: 'Gabinete do Pimenta', box: [-28.6, -21, 0, 6.7], suits: [], grave: true },
    { name: 'Varanda do despacho', box: [-44.2, -20.8, 6.7, 10.4], suits: ['portuario'] },
    { name: 'Despacho do Pimenta', box: [-44.2, -20.8, -7.6, 6.7], suits: ['estivador', 'portuario'] },
    { name: 'Armazém 3', box: [10.8, 43.2, -29.2, 5.2], suits: ['estivador', 'portuario'] },
    { name: 'Navio Estrela do Sul', box: [-32, 34.5, 41.6, 56], suits: ['estivador', 'marinheiro', 'portuario'] },
    { name: 'Cabine elétrica', box: [51.2, 55.8, 7, 11.8], suits: ['portuario'] },
    { name: 'Porto', box: [-58, 66, -36, 41.6], suits: ['estivador', 'marinheiro', 'portuario'] },
    { name: 'Praia dos pescadores', box: [-70, -58, -36, 56] },
    { name: 'Avenida do porto', box: [-90, 90, -90, 90] },
  ],
  people: [
    { id: 'pimenta', role: 'target', model: 'duarte', suit: 'patrao', voice: 'duarte', name: 'Duarte Pimenta', safe: [-22.4, 5.6], brief: 'Careca, barba curta, óculos, camisa azul-clara. Bebe café na varanda do escritório e fala ao telefone no meio da linha, onde ninguém o ouve.',
      stops: [
        f(-28.6, 8.0, { face: N, act: 'sit', also: 'drink', wait: 25, tag: 'cafe', say: 'Café a esta hora, eu sei. Mas hoje ninguém dorme até o navio largar.' }),
        f(-24.4, 3.4, { face: W, act: 'sit', also: 'read', wait: 26, tag: 'papeis', say: 'Cenários, cenários, cenários. Ninguém lê isto até ao fim.' }),
        f(38.6, -13.2, { face: S, act: 'back', wait: 18, tag: 'caixas', say: 'Estas caixas não passam na balança. Vão direitas para o porão.' }),
        f(24.0, 21.4, { face: E, act: 'phone', wait: 25, tag: 'linha', say: 'Senhor Sarmento, hoje segue tudo. Pode dormir descansado, lá em cima na serra.' }),
        f(-20.0, 36.3, { face: N, act: 'back', wait: 20, tag: 'grua', say: 'Devagar com isso! Aquela caixa vale mais do que a grua!' }),
        f(2.9, 44.35, { face: N, act: 'back', wait: 21, tag: 'porao', say: 'Cabe mais uma fila ali em baixo. Cabe sempre mais uma.' }),
      ] },
    { id: 'valadas', role: 'chief', model: 'seguranca', suit: 'guarda-costas', voice: 'g3', name: 'Valadas', gun: 'pistola', size: 1.04, ward: 'pimenta', stops: [f(-34.0, 8.2, { face: N, act: 'cross' }), f(-30.0, 3.0, { face: E, act: 'back' }), f(33.4, -9.4, { face: 2.6, act: 'cross' }), f(17.4, 10.0, { face: N, act: 'back' }), f(-24.6, 30.0, { face: -0.6, act: 'back' }), f(-5.9, 43.2, { face: 1.2, act: 'cross' })] },
    { id: 'cancela1', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g1', gun: 'pistola', stops: [f(1.3, -33.6, { face: -2.8, act: 'back', wait: 40, say: 'Colete e capacete, ou não entras. Ordem do Pimenta.' })] },
    { id: 'cancela2', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g2', gun: 'pistola', stops: [f(-4.2, -32.8, { face: 2.3, act: 'cross', wait: 26 }), f(-4.8, -24.0, { face: W, act: 'read', wait: 14, say: 'Camião leve, com cinquenta troncos em cima. Deviam pesar o triplo. Adiante.' })] },
    { id: 'patio', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g3', gun: 'pistola', stops: [f(-33.2, -14.8, { face: S, wait: 7 }), f(-50.6, -14.6, { face: 2.6, wait: 6 }), f(-56.0, 12.4, { face: N, wait: 7, say: 'O muro caiu do lado da praia. Já pedi que o tapassem três vezes.' }), f(-49.2, 0.4, { face: W, wait: 5 })] },
    { id: 'despacho', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g1', gun: 'pistola', stops: [f(-30.2, -8.8, { face: S, act: 'back', wait: 26 }), f(-19.2, -1.6, { face: W, wait: 9 }), f(-19.4, 9.2, { face: N, act: 'phone', wait: 12, say: 'O doutor tranca o gabinete, mas a chave está sempre na gaveta da secretária.' })] },
    { id: 'armazem', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g2', gun: 'pistola', stops: [f(9.4, -9.6, { face: W, act: 'cross', wait: 18 }), f(22.8, -8.6, { face: 2.2, wait: 9 }), f(35.2, -16.8, { face: W, act: 'back', wait: 14, say: 'Não me perguntes o que está nas caixas do fundo. Eu também não pergunto.' })] },
    { id: 'linha', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g3', gun: 'pistola', stops: [f(46.4, 11.2, { face: 0.4, wait: 8 }), f(55.6, 26.2, { face: S, wait: 7, say: 'Aquele vagão só está preso pelo travão. A linha desce até ao cruzamento.' }), f(36.6, 27.0, { face: N, wait: 6 }), f(47.2, -8.0, { face: S, wait: 6 })] },
    { id: 'cais', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g1', gun: 'pistola', stops: [f(5.8, 30.6, { face: N, act: 'cross', wait: 12 }), f(-13.4, 27.0, { face: E, wait: 8, say: 'O quadro da grua está avariado. Se carregam no botão errado, larga a carga.' }), f(-38.6, 36.4, { face: N, wait: 8 })] },
    { id: 'portalo', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g2', gun: 'pistola', stops: [f(-12.0, 43.4, { face: S, act: 'back', wait: 24, say: 'Nem passageiros nem visitas. Só tripulação e estiva.' }), f(12.0, 43.3, { face: W, wait: 9 })] },
    { id: 'cais2', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g3', gun: 'pistola', hard: true, stops: [f(20.4, 37.4, { face: E, act: 'cross', wait: 14 }), f(36.2, 36.8, { face: N, wait: 8 }), f(18.6, 27.4, { face: S, wait: 8 })] },
    { id: 'patio2', role: 'guard', model: 'portuario', suit: 'portuario', voice: 'g2', gun: 'pistola', hard: true, stops: [f(-46.6, -24.8, { face: W, wait: 10 }), f(-16.4, -14.8, { face: N, wait: 9 }), f(-33.2, -34.0, { face: N, wait: 7 })] },
    { id: 'conferente', role: 'civil', model: 'conferente', suit: 'escrita', voice: 'f1', size: 0.95, safe: [40.8, -26.6], stops: [f(13.2, -8.4, { face: E, act: 'read', wait: 20 }), f(38.2, -24.2, { face: W, act: 'read', wait: 16 }), f(24.4, 7.6, { face: N, act: 'read', wait: 18, say: 'Faltam quatro caixas na minha lista. Ele diz que não faltam. Eu sei contar.' })] },
    { id: 'estiva1', role: 'civil', model: 'estivador', suit: 'estivador', voice: 't1', safe: [15.0, 2.4], stops: [f(23.6, -10.4, { face: 0.9, act: 'carry', wait: 6 }), f(8.0, -13.2, { face: E, act: 'carry', wait: 5 }), f(-27.4, 31.4, { face: 1.2, act: 'work', wait: 14 }), f(3.4, 8.6, { face: S, act: 'back', wait: 5 })] },
    { id: 'estiva2', role: 'civil', model: 'estivador2', suit: 'estivador', voice: 't2', safe: [16.6, -26.6], stops: [f(28.4, -8.6, { face: 2.8, act: 'work', wait: 18 }), f(24.6, 3.6, { face: N, act: 'carry', wait: 6 }), f(13.6, 31.0, { face: N, act: 'work', wait: 16, say: 'O salário vem no fim do mês. Que mês é que ele não diz.' })] },
    { id: 'estiva3', role: 'civil', model: 'estivador', suit: 'estivador', voice: 't2', safe: [-15.6, 5.4], stops: [f(-12.15, 3.0, { face: E, act: 'sit', wait: 60, say: 'Os marinheiros já nem descem. Comem, dormem e jogam às cartas lá em cima.' })] },
    { id: 'estiva4', role: 'civil', model: 'estivador2', suit: 'estivador', voice: 't1', safe: [-15.8, -2.6], stops: [f(-13.85, -0.8, { face: W, act: 'sit', wait: 44 }), f(-28.4, -16.0, { face: 0.4, act: 'work', wait: 22 })] },
    { id: 'gruista', role: 'civil', model: 'estivador', suit: 'estivador', voice: 't1', safe: [-44.0, 28.0], stops: [f(-15.2, 31.0, { face: W, act: 'cross', wait: 22 }), f(-13.4, 35.6, { face: W, act: 'back', wait: 18 })] },
    { id: 'dona', role: 'civil', model: 'cozinheira', suit: 'cozinha', voice: 'f1', size: 0.93, safe: [-15.9, 0.6], stops: [f(-11.1, 4.35, { face: N, act: 'work', wait: 40, say: 'O doutor manda cá buscar o café todos os dias à mesma hora. Nem agradece.' }), f(-15.7, 1.4, { face: W, act: 'back', wait: 9 })] },
    { id: 'escriturario', role: 'civil', model: 'convidado', suit: 'escritorio', voice: 't2', safe: [-40.8, 2.0], stops: [f(-24.6, -3.35, { face: S, act: 'sit', also: 'read', wait: 50 }), f(-32.4, -0.4, { face: S, act: 'back', wait: 20 }), f(-39.0, -4.6, { face: E, act: 'work', wait: 15 })] },
    { id: 'marujo1', role: 'civil', model: 'marinheiro', suit: 'marinheiro', voice: 't1', safe: [27.0, 47.0], stops: [f(18.0, 49.4, { face: N, act: 'sit', wait: 46 }), f(12.4, 52.2, { face: S, act: 'phone', wait: 18 })] },
    { id: 'marujo2', role: 'civil', model: 'marinheiro', suit: 'marinheiro', voice: 't2', safe: [26.0, 50.6], stops: [f(-9.2, 53.4, { face: N, act: 'back', wait: 18 }), f(-28.2, 45.2, { face: N, act: 'work', wait: 16 }), f(6.4, 53.6, { face: S, act: 'cross', wait: 16 })] },
    { id: 'camionista', role: 'civil', model: 'operario2', suit: 'camionista', voice: 't2', safe: [30, -38.4], stops: [f(7.0, -40.3, { face: S, act: 'phone', wait: 40, say: 'O meu ajudante faltou. O colete dele ficou ali no camião, à espera.' })] },
    { id: 'quitandeira', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', size: 0.92, safe: [-30, -39], stops: [f(-17.3, -37.2, { face: S, act: 'work', wait: 40, say: 'Água fresca, manga, banana! Hoje o porto não pára.' })] },
    { id: 'pescador', role: 'civil', model: 'estivador2', suit: 'pescador', voice: 't1', safe: [-61.6, -20], stops: [f(-60.2, 30.4, { face: E, act: 'work', wait: 30, say: 'Por ali? O muro está partido. Os miúdos entram para ir ver os barcos.' }), f(-61.4, 24.0, { face: N, act: 'back', wait: 20 })] },
  ],
  start: [-24.5, -39.2, -0.35], flee: [0, -39],
  exits: [{ at: [0.4, -37.4], label: 'Sair pelo portão', watched: 'O portão está fechado para ti. Procura outra saída no mapa, ou espera que acalmem.' }, { at: [60.6, 18.9], label: 'Saltar para o comboio das seis' }, { at: [50.6, 39.0], label: 'Fugir na lancha' }, { at: [-60.6, 31.2], label: 'Sair na canoa' }],
  hides: [{ at: [-37.6, -20.9], label: 'no contentor aberto' }, { at: [-42.4, -6.2], label: 'atrás do arquivo' }, { at: [41.4, 1.8], label: 'atrás dos bidões' }, { at: [27.4, 51.6], label: 'no beliche' }, { at: [41.0, 27.0], label: 'entre os contentores' }, { at: [54.6, 8.0], label: 'atrás do transformador' }, { at: [12.6, -40.6], label: 'debaixo do camião' }],
  power: { at: [55.1, 9.4], y: 1.2, label: 'o quadro do porto', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'manifesto', model: 'folder', inside: 'cofre', at: [-28.05, 5.95], turn: 1.4, label: 'Levar a lista de carga', goal: 'Leva a lista de carga, do cofre do Pimenta', need: true, say: '«Comprador: Ivo Sarmento, Serra da Leba. Vinte caixas de cenários. Visto: T. V.» Quem é T. V.?' },
    { id: 'chave', model: 'chave', at: [-24.15, -4.35], y: 0.862, turn: 0.7, label: 'Levar a chave do gabinete', got: 'Abre o gabinete do Pimenta.' },
    { id: 'veneno', model: 'vial', at: [41.75, 3.55], y: 0.92, label: 'Levar o solvente', got: 'Uma tampa disto no café e ninguém pergunta nada.' },
  ],
  uses: [
    { id: 'colete', at: [9.6, -41.9], y: 1.5, reach: 1.9, label: 'Vestir o colete e o capacete', key: 'X', hold: 1.8, once: true, mark: 'Colete no camião', run: (m) => m.wear('estivador') },
    { id: 'gancho', at: [-16.4, 27.9], y: 1.35, reach: 1.6, label: 'Soltar a carga da grua', hold: 1.2, once: true, mark: 'Quadro da grua', when: (m) => m.done.has('grua'), run: (m) => m.loosen('load') },
    { id: 'travao', at: [52.6, 23.2], y: 1.1, reach: 2.0, label: 'Tirar o travão do vagão', hold: 1.6, once: true, mark: 'Travão do vagão', run: (m) => m.loosen('wagon') },
    { id: 'mascaras', at: [38.6, -14.0], y: 1.0, reach: 1.8, label: 'Filmar as máscaras', hold: 1.6, plain: true, once: true, mark: 'Caixas do fundo', run: (m) => m.note('Ficou gravado: máscaras iguais, de ouro falso, em caixas de cenário com o carimbo do Pimenta.') },
    { id: 'quadro', at: [-15.8, 1.8], y: 1.6, reach: 1.8, label: 'Ler o quadro do refeitório', hold: 0.3, plain: true, mark: 'Quadro do refeitório', run: (m) => m.read('Quadro', '«Dr. Pimenta: café na varanda, papéis, armazém, linha, grua, porão. NÃO passar debaixo da carga. Falta a corrente na escotilha do porão. O vagão da linha 2 só tem o travão de mão.»') },
  ],
  secrets: (r) => { const n: number[] = []; while (n.length < 6) { const v = 1000 + Math.floor(r() * 9000); if (!n.includes(v)) n.push(v); } const k = Math.floor(r() * 6); return { caixas: n.join(), cofre: String(n[k]), lista: mix(r, n.filter((_, i) => i !== k)).join(), grua: board(r, 4, 0b0110, 0b0011).join() }; },
  locks: [
    { id: 'cofre', model: 'cofre', at: [-28.05, 5.95], turn: 2.36, label: 'Abrir o cofre', mark: 'Cofre do Pimenta', puzzle: (s) => ({ kind: 'code', title: 'Cofre do Pimenta', about: 'Quatro algarismos.', keys: [s.cofre] }) },
    { id: 'grua', at: [-16.4, 27.9], y: 1.35, reach: 1.6, label: 'Mexer no quadro da grua', mark: 'Quadro da grua', puzzle: (s) => ({ kind: 'board', title: 'Quadro da grua', about: 'Liga o motor e o gancho, desliga o travão, e não deixes a sirene acesa. Cada botão mexe em mais do que uma coisa.', lamps: ['Motor', 'Gancho', 'Travão', 'Sirene'], start: 0b0110, goal: 0b0011, alarm: 3, flips: s.grua.split(',').map(Number) }), run: (m, ok) => { if (ok) m.note('A grua está pronta. Quando quiseres, solta a carga.'); } },
  ],
  signs: [
    ...([[-46.8, -27.36, 0], [-40, -27.36, 0], [-26.6, -27.36, 0], [-19.8, -27.36, 0], [-46.8, -22.24, Math.PI], [-26.6, -22.24, Math.PI]] as [number, number, number][]).map(([x, z, turn], i): Sign => ({ at: [x + (turn ? 1.3 : -1.3), 0, z], up: 1.78, turn, size: [2.6, 0.80], look: 'pintado', reach: 6.5, text: (s) => [s.caixas.split(',')[i]], note: (s) => ({ title: 'Contentor no pátio', text: `Número ${s.caixas.split(',')[i]}.` }) })),
    { at: [42.84, 1.66, -25.3], turn: -Math.PI / 2, size: [1.0, 0.78], look: 'quadro', text: (s) => ['SAEM HOJE', ...s.lista.split(',').map((n, i) => `${n}   ${['17:30', '17:40', '17:50', '18:00', '18:10'][i]}`)], note: (s) => ({ title: 'Quadro do armazém: contentores que saem hoje', text: s.lista.split(',').join(', ') + '.' }) },
    { at: [-23.66, 1.45, -4.92], turn: 0, size: [0.34, 0.44], look: 'papel', text: ['Dr. Pimenta', 'O cofre leva o número', 'do contentor que nunca', 'sai do pátio.', 'Não me volte a perguntar.'], note: { title: 'Bilhete na secretária da entrada', text: 'O cofre leva o número do contentor que nunca sai do pátio.' } },
  ],
  cams: [{ at: [3.5, 3.1, -30.2], turn: 0.05, sweep: 0.75, reach: 17 }, { at: [11.15, 4.2, -11.0], turn: Math.PI / 2, sweep: 0.7, reach: 15 }, { at: [-20.95, 2.75, 1.4], turn: -Math.PI / 2, sweep: 0.3, reach: 11 }],
  checks: [{ id: 'cancela', at: [0, -34.6], r: 4.6, from: [0, -1], men: ['cancela1', 'cancela2'], opens: ['Porto'], known: ['portuario'], need: ['estivador', 'marinheiro'], warn: 'Na cancela do porto revistam quem entra, e só com colete. Com armas não passas: esconde-as com B, ou procura outro caminho no mapa (M).' }],
  trails: [{ name: 'Muro partido', path: [[-24, -38.4], [-52.7, -36.8], [-58.4, -36], [-58.6, -7], [-58.8, 21], [-61, 28], [-57.4, 28], [-50, 20]] }],
  cup: { at: [-29.7, 0.722, 8.0], model: 'cup', label: 'o café do Pimenta', tag: 'cafe' },
  edges: [{ tag: 'porao', label: 'Empurrar para o porão', fate: 'fell', box: [1.2, 4.6, 43.6, 45.1] }],
  drop: { over: [-20.0, 36.3], high: 6.4, model: 'load', cable: 6.8 },
  wagon: { at: [48.4, 21.4], to: [13.2, 21.4] },
  extra: [{ id: 'mascaras', text: 'Filma as máscaras escondidas no armazém', done: (m) => m.done.has('mascaras') }],
  ways: [
    { title: 'Carga suspensa', about: 'Ele vai ver a carga debaixo da grua. O quadro da grua larga tudo.', steps: [{ text: 'Veste o colete que está no camião, na avenida', done: (m) => m.suit !== 'rua', at: 'colete' }, { text: 'Espera que ele pare debaixo da grua', done: (m) => m.at('grua') }, { text: 'Solta a carga', done: (m) => m.done.has('gancho'), at: 'gancho' }] },
    { title: 'Linha dois', about: 'Fala ao telefone no meio da linha. O vagão lá em cima só tem o travão.', steps: [{ text: 'Vai para junto do vagão, a oeste', done: (m) => m.at('linha') }, { text: 'Tira o travão quando ele estiver na linha', done: (m) => m.done.has('travao'), at: 'travao' }] },
    { title: 'Sem corrente', about: 'Na escotilha do porão falta a corrente.', steps: [{ text: 'Entra no navio como estivador', done: (m) => m.suit !== 'rua', at: 'colete' }, { text: 'Espera por ele à beira do porão', done: (m) => m.at('porao') }, { text: 'Empurra-o', done: (m) => m.killed('fell') }] },
    { title: 'Café das cinco', about: 'Bebe sempre na varanda, virado para o navio.', steps: [{ text: 'Apanha o solvente no fundo do armazém', done: (m) => m.has.has('veneno'), at: 'veneno' }, { text: 'Deita-o no café da varanda', done: (m) => m.dosed || m.drunk, at: 'copo' }, { text: 'Espera que ele se sente a beber', done: (m) => m.drunk }] },
  ],
  open: [
    { who: 'Controlo', text: 'Palanca, estás no porto. Sem colete não passas da cancela.', s: 4.5 },
    { who: 'Controlo', text: 'A lista é para queimar. Não percas tempo a ler.', s: 4.5 },
  ],
  after: [{ who: 'Controlo', text: 'Um a menos. Só falta quem manda. Sai daí.', s: 4 }],
  won: [
    'O Estrela do Sul não largou. De manhã alguém abriu as caixas no cais: quarenta máscaras iguais, e cada uma dizia ser a única.',
    'A lista diz quem compra tudo: Ivo Sarmento, um VIP que ninguém vê, com casa na Serra da Leba. E diz que o transporte foi pago pela Casa, a mesma que te dá os contratos. As iniciais: T. V.',
    'O VIP faz hoje um leilão privado, e recebe uma visita ao nascer do sol. Controlo quer o VIP fora do caminho. Tu queres saber quem é a visita.',
  ],
};

/** Today's word at the barrier, and what kind of thing it is. */
const SENHAS: [string, string][] = [['uma árvore', 'Mangueira'], ['um pássaro', 'Andorinha'], ['uma flor', 'Girassol'], ['um peixe', 'Sardinha']];
/** Who stands watch on the mountain, and from when to when. */
const shifts = (s: Secret) => [21, 1, 5].map((h) => { const a = (h + Number(s.turno)) % 24; return [a, (a + 4) % 24]; });
/** The shift that is on at this moment of the mission, which begins at 05:40. */
const turn_ = (s: Secret, time: number) => { const h = 5 + 40 / 60 + time / 3600, k = shifts(s).find(([a, b]) => (a < b ? h >= a && h < b : h >= a || h < b)) ?? shifts(s)[2]; return two(k[0]) + two(k[1]); };
const huila: MissionDef = {
  id: 'huila', map: 'leba', n: 4, province: 'Huíla', title: 'Serra da Leba', place: 'Casa do VIP, Serra da Leba', when: 'Sábado, 05:40, antes do sol',
  brief: [
    'Ivo Sarmento é o VIP de quem todos falam e que ninguém vê. Colecionador, vive na maior casa da serra, à beira de um abismo de trezentos metros. A Máscara da Palanca, a verdadeira, está com ele.',
    'Começas lá em baixo com um jipe. Sobe como entenderes: a guiar até ao portão, ou a pé por onde ninguém olha. Na última perna da estrada há um posto com homens, uma barreira e uma senha que muda todos os dias.',
    'No cofre do escritório está o contrato que juntou o Dário, o Moreira e o Pimenta na mesma lista. Traz esse contrato. E se ouvires o VIP com a visita da cidade, ficas a saber quem o assinou. Depois disso, a decisão é tua.',
  ],
  suits: {
    campo: { name: 'Roupa de caminhada', sleeve: [0.95, 0.85, 0.62] },
    pessoal: { name: 'Pessoal da casa', sleeve: [0.9, 1.35, 1.9] },
    guarda: { name: 'Segurança da casa', armed: true, sleeve: [0.75, 0.85, 0.45] },
    cantoneiro: { name: 'Cantoneiro', sleeve: [2.8, 1.15, 0.22] },
  },
  own: 'campo', quiet: true,
  zones: [
    { name: 'Casa dos cantoneiros', box: [210.3, 215.3, -134.5, -130.7], suits: ['cantoneiro', 'guarda'] },
    { name: 'Garganta', box: [52, 197, -152, -124.5], suits: ['guarda'], grave: true },
    { name: 'Barreira do leilão', box: [88, 121, -126, -103], suits: ['guarda', 'cantoneiro'] },
    { name: 'Pedreira velha', box: [193, 219, -139, -116.5] },
    { name: 'Escritório do VIP', box: [1.2, 12.2, 17, 24.1], suits: [], grave: true },
    { name: 'Quarto do VIP', box: [-12.2, -4.5, 15, 24.1], suits: ['pessoal'], grave: true },
    { name: 'Casa do VIP', box: [-12.2, 12.2, 7.9, 24.1], suits: ['pessoal', 'guarda'], grave: true },
    { name: 'Terraço', box: [-14.2, 14.2, 24.1, 35.4], suits: ['pessoal', 'guarda'] },
    { name: 'Miradouro', box: [37.6, 49, 10.4, 17.6], suits: ['guarda'] },
    { name: 'Garagem', box: [-37, -21, -8, 0], suits: ['pessoal', 'guarda'] },
    { name: 'Casa do pessoal', box: [-39.2, -28.8, 23.6, 30.4], suits: ['pessoal', 'guarda'] },
    { name: 'Quinta da Serra', box: [-42, 60, -44, 50], suits: ['pessoal', 'guarda'] },
    { name: 'Estrada da Leba', box: [-90, 340, -170, 90] },
  ],
  people: [
    { id: 'sarmento', role: 'target', model: 'vip', suit: 'dono', voice: 'vip', name: 'Ivo Sarmento', size: 1.03, safe: [-3.6, 17.0], brief: 'O VIP. Fato de linho claro, cabelo e bigode brancos. Faz o próprio café, vai ao miradouro ver a estrada e molha os pés na piscina antes de falar com a visita.',
      stops: [
        f(-10.9, 13.85, { face: N, act: 'drink', wait: 20, tag: 'cafe', say: 'O café é a única coisa que ainda faço com as minhas mãos.' }),
        f(48.0, 14.0, { face: W, act: 'back', wait: 24, tag: 'miradouro', say: 'Trezentos metros de silêncio. Nenhum quadro vale isto.' }),
        f(2.35, 28.8, { face: E, act: 'back', wait: 22, tag: 'piscina', say: 'Água fria logo de manhã. É assim que se chega a velho.' }),
        f(3.6, 9.7, { face: S, act: 'back', wait: 14, tag: 'musica', say: 'Silêncio. Esta parte é a melhor do disco.' }),
        f(7.3, 22.3, { face: W, act: 'back', wait: 28, tag: 'escritorio' }),
      ] },
    { id: 'visita', role: 'target', model: 'varela', suit: 'fato', voice: 'controlo', name: 'A visita', safe: [11.2, 17.9], brief: 'Fato escuro, gravata, óculos. Ninguém sabe o nome. Não sai do escritório.',
      stops: [f(10.9, 19.9, { face: W, act: 'phone', wait: 40 }), f(10.6, 22.4, { face: W, act: 'back', wait: 30 }), f(6.0, 18.4, { face: S, act: 'read', wait: 26 }), f(9.0, 22.3, { face: E, act: 'back', wait: 60 })] },
    { id: 'teles', role: 'chief', model: 'guarda1', suit: 'guarda', voice: 'g3', name: 'Teles', gun: 'ak', size: 1.04, ward: 'sarmento', stops: [f(-4.6, 11.0, { face: W }), f(33.2, 15.6, { face: W, act: 'back' }), f(8.4, 26.0, { face: N }), f(6.0, 15.0, { face: S }), f(0.0, 18.4, { face: N, act: 'back' })] },
    { id: 'portao1', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-2.0, -45.2, { face: S, act: 'cross', wait: 30, say: 'A visita chegou de noite, sem escolta. Esquisito.' }), f(0.4, -42.0, { face: S, act: 'back', wait: 16 })] },
    { id: 'portao2', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(5.6, -40.7, { face: S, act: 'sit', wait: 30 }), f(2.0, -37.4, { face: N, wait: 9 })] },
    { id: 'entrada', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(2.2, 6.3, { face: S, act: 'back', wait: 30, say: 'O quadro da luz é no arrumo do corredor. Se isto vai abaixo outra vez, vou eu lá.' }), f(-8.6, 4.2, { face: S, wait: 8 })] },
    { id: 'terraco', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(11.6, 32.4, { face: N, wait: 14 }), f(-10.6, 32.6, { face: N, wait: 9, say: 'Ele agarra-se sempre àquele corrimão da piscina. O fio da bomba está mesmo ali.' }), f(-13.0, 25.4, { face: E, wait: 7 })] },
    { id: 'corredor', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(0.0, 22.6, { face: S, act: 'back', wait: 24, say: 'Quando ele está com a visita, ninguém entra no escritório.' }), f(0.0, 14.2, { face: N, wait: 8 })] },
    { id: 'falesia', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(33.0, -30.0, { face: S, wait: 7 }), f(36.0, -8.0, { face: W, wait: 7, say: 'No miradouro falta um bocado de corrimão. Puseram lá uma corda e está feito.' }), f(34.4, 25.6, { face: W, wait: 7 }), f(28.0, 44.0, { face: N, wait: 6 }), f(22.0, 2.0, { wait: 4 })] },
    { id: 'garagem', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-19.4, -1.0, { face: W, wait: 10 }), f(-19.4, 13.0, { face: 0.6, wait: 8 }), f(-39.6, 13.4, { face: E, wait: 6 })] },
    { id: 'traseiras', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(-14.8, 44.0, { face: N, wait: 8 }), f(-18.4, 33.0, { face: S, wait: 6 }), f(4.0, 41.6, { face: N, wait: 8 })] },
    { id: 'sala', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g3', gun: 'ak', hard: true, stops: [f(9.9, 10.6, { face: W, wait: 12 }), f(5.6, 14.6, { face: N, wait: 8 })] },
    { id: 'leste', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', hard: true, stops: [f(-13.0, 10.4, { face: S, wait: 10 }), f(-13.0, 21.8, { face: N, wait: 8 }), f(-24.0, 20.2, { face: E, wait: 7 })] },
    { id: 'empregada', role: 'civil', model: 'empregada', suit: 'pessoal', voice: 'f1', size: 0.94, safe: [-2.9, 21.7], stops: [f(-8.6, 13.95, { face: N, act: 'work', wait: 18 }), f(-4.6, 14.3, { face: S, act: 'work', wait: 9, say: 'O senhor Sarmento não quer ninguém na cozinha quando faz o café. Deixa a chávena e vai-se embora.' }), f(-7.6, 20.0, { face: E, act: 'work', wait: 20 })] },
    { id: 'lavadeira', role: 'civil', model: 'empregada', suit: 'pessoal', voice: 'f1', size: 0.92, safe: [-32.0, 26.0], stops: [f(-25.4, 33.0, { face: N, act: 'work', wait: 34, say: 'A roupa da casa ainda está molhada. Leva a que está na ponta.' }), f(-31.2, 28.6, { face: S, act: 'work', wait: 16 })] },
    { id: 'jardineiro', role: 'civil', model: 'jardineiro', suit: 'pessoal', voice: 't2', safe: [-33.0, 28.0], stops: [f(-6.0, 5.9, { face: N, act: 'work', wait: 22 }), f(8.0, 5.9, { face: N, act: 'work', wait: 18 }), f(-28.0, 35.4, { face: N, act: 'work', wait: 24, say: 'O remédio das roseiras é veneno puro. Está na garagem, em cima da bancada.' })] },
    { id: 'motorista', role: 'civil', model: 'operario2', suit: 'pessoal', voice: 't1', safe: [-27.0, -5.6], stops: [f(-22.4, 8.3, { face: S, act: 'work', wait: 28 }), f(-24.0, -5.9, { face: S, act: 'work', wait: 16 }), f(2.6, 1.6, { face: W, act: 'back', wait: 14, say: 'Aquele carro veio de Luanda a noite toda. O homem nem quis tomar café.' })] },
    { id: 'doceira', role: 'civil', model: 'cozinheira', suit: 'mel', voice: 'f1', size: 0.93, safe: [-34, -51], stops: [f(-16.0, -45.6, { face: S, act: 'work', wait: 40, say: 'Mel da serra, meu filho! O dono da casa só vai ao miradouro quando o sol nasce. Fica lá sozinho com os pensamentos.' })] },
{ id: 'vendedora', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', size: 0.95, stops: [f(276.4, 0.2, { face: 0.14, act: 'work', wait: 60, say: 'Leva água, meu filho. E buzina aos bois, que eles dormem no meio da estrada!' })] },
    { id: 'camionista', role: 'civil', model: 'operario2', suit: 'camionista', voice: 't2', stops: [f(280.4, 3.4, { face: 0.5, act: 'back', wait: 60, clue: 'O camionista, sobre a senha', say: SENHAS.map((_, i) => `Lá em cima pedem a senha. Ontem foi ${SENHAS[(i + 3) % 4][0]}, hoje é ${SENHAS[i][0]}.`) })] },
    { id: 'cabreiro', role: 'civil', model: 'jardineiro', suit: 'pastor', voice: 't1', size: 0.97, stops: [f(206.6, -90.4, { face: 0.3, act: 'back', wait: 60, clue: 'O cabreiro, sobre o atalho', say: 'Os meus cabritos sobem por aqui, entre as pedras. Vão dar mesmo por baixo do muro da estrada de cima.' })] },
    { id: 'posto1', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(110.6, -114.4, { face: W, act: 'cross', wait: 60 })] },
    { id: 'posto2', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(104.8, -115.0, { face: 2.5, act: 'back', wait: 38, say: 'Frio destes, e o VIP a dormir no quentinho. Nesta fogueira ninguém mexe.' }), f(102.0, -110.6, { face: E, wait: 9 })] },
    { id: 'posto3', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(113.4, -110.6, { face: W, wait: 14 }), f(154.0, -113.0, { face: W, wait: 6 }), f(199.6, -116.6, { face: 2.4, wait: 9, say: 'A escala está na casa dos cantoneiros. Se alguém se atrasa, sou eu que ouço.' }), f(150.0, -116.4, { face: E, wait: 5 })] },
    { id: 'posto4', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g2', gun: 'ak', hard: true, stops: [f(90.0, -110.0, { face: E, wait: 12 }), f(126.0, -116.8, { face: W, wait: 10 })] },
    { id: 'garganta', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(141.6, -137.2, { face: 2.6, act: 'back', wait: 30, say: 'Quadros, estátuas, máscaras. E a mim pagam-me em bolachas.' }), f(153.4, -141.6, { face: W, wait: 12 }), f(127.0, -137.6, { face: E, wait: 9 })] },
    { id: 'garganta2', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', hard: true, stops: [f(100.0, -141.6, { face: W, wait: 12 }), f(74.0, -133.6, { face: E, wait: 10 })] },
    { id: 'pastor', role: 'civil', model: 'jardineiro', suit: 'pastor', voice: 't2', safe: [-60, -48], stops: [f(-46.0, -46.2, { face: 2.6, act: 'back', wait: 30, say: 'O muro acaba na falésia. Os cabritos passam por ali todos os dias.' }), f(-53.0, -43.6, { face: N, act: 'back', wait: 18 })] },
  ],
  start: [281.4, 9.4, -0.62], flee: [5.4, -51.0],
  exits: [{ at: [-18, -49.4], label: 'Voltar ao jipe', car: true }, { at: [-30.4, -49.4], label: 'Apanhar o táxi', watched: 'O táxi arrancou quando ouviu o alarme. Procura outra saída, ou espera que acalmem.' }, { at: [-22.6, 5.2], label: 'Fugir num jipe da casa' }],
  ride: {
    car: 'jipe', from: 44, to: 1214, trucks: [330, 610, 870], top: 884, oxen: { at: 668 }, gate: 1043.2,
    lines: [
      { at: 62, who: 'Controlo', text: 'Último contrato, Palanca. Fato de linho, bigode branco. Mais ninguém interessa, ouviste?' },
      { at: 200, who: 'Controlo', text: 'Fecharam a estrada por causa do leilão. Há uma barreira na última perna, com seguranças.' },
      { at: 330, who: 'Controlo', text: 'Revistam as pessoas e os carros. Com armas não passas. Deixa-as pelo caminho, ou arranja outro trilho.' },
      { at: 470, who: 'Controlo', text: 'Com os faróis acesos veem-te da serra toda. Apagados, não vês tu. Escolhe.' },
      { at: 720, who: 'Controlo', text: 'Hoje vou estar com pouca rede. Faz isto depressa.' },
      { at: 896, who: 'Controlo', text: 'À tua direita há uma pedreira velha. É o último sítio onde cabe um jipe sem se ver.' },
      { at: 1110, who: 'Controlo', text: 'Já ouvi o teu jipe. Deixa-o na estrada, antes do portão.' },
      { at: 1150, who: 'Controlo', text: 'Não me chames mais. Falamos quando estiver feito.' },
    ],
  },
  secrets: (r) => {
    const h = 3 + Math.floor(r() * 9), m = pick(r, [5, 10, 20, 25, 35, 40, 50, 55]), n = Math.floor(r() * 4), t = Math.floor(r() * 3);
    return { vez: String(n), palavra: SENHAS[n][1], palavras: mix(r, [...SENHAS.map((x) => x[1]), 'Martelo', 'Trovoada']).join(), turno: String(t), hora: `${h}:${two(m)}`, quadro: board(r, 4, 0b0111, 0).join() };
  },
  hides: [{ at: [-8.2, 16.1], label: 'no roupeiro' }, { at: [-2.85, 22.6], label: 'no armário' }, { at: [1.85, 15.5], label: 'no arrumo' }, { at: [-26.6, -6.0], label: 'atrás dos pneus' }, { at: [-29.6, 29.3], label: 'na casa do pessoal' }, { at: [24.0, -20.0], label: 'no mato' }, { at: [211.4, -133.1], label: 'no armário dos cantoneiros' }, { at: [199.6, -122.8], label: 'atrás das rochas da pedreira' }, { at: [279.4, -1.8], label: 'atrás da barraca' }],
  power: { at: [1.95, 14.6], y: 1.2, label: 'o quadro da casa', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'ordem', model: 'folder', inside: 'cofre', at: [1.72, 23.5], turn: 0.9, label: 'Levar o contrato assinado', goal: 'Leva o contrato assinado, do cofre do VIP', need: true, say: '«Calar D. Fontes, B. Moreira e D. Pimenta. Por fim, o Palanca. A máscara fica com T. V.» És o último da lista.' },
    { id: 'veneno', model: 'vial', at: [-23.0, -7.05], y: 0.96, label: 'Levar o remédio das roseiras', got: 'O dono da casa faz o café sozinho e deixa a chávena na bancada.' },
  ],
  locks: [
    { id: 'senha', at: [108, -112], label: '', puzzle: (s) => ({ kind: 'word', title: 'A senha de hoje', about: 'O segurança está à espera.', words: s.palavras.split(','), keys: [s.palavra] }), run: (m, ok) => (m.local as unknown as { answer(ok: boolean): void }).answer(ok) },
    { id: 'portao', model: 'teclado', at: [178.718, -138.621], y: -15.854, turn: 1.276, reach: 2.3, plain: true, label: 'Marcar o código do portão', mark: 'Portão da garganta', opens: 'portao', puzzle: (s, time) => ({ kind: 'code', title: 'Portão da garganta', about: 'Quatro algarismos.', keys: [turn_(s, time)] }) },
    { id: 'quadro_serra', at: [214.98, -133.1], y: -18.5, reach: 1.6, again: true, label: 'Mexer no quadro elétrico da serra', mark: 'Quadro da serra', when: (m) => m.powered, puzzle: (s) => ({ kind: 'board', title: 'Quadro elétrico da serra', about: 'Apaga tudo. Cada botão mexe em mais do que uma coisa, e o alarme só aguenta três segundos ligado.', lamps: ['Estrada', 'Posto', 'Casa do VIP', 'Alarme'], start: 0b0111, goal: 0, alarm: 3, flips: s.quadro.split(',').map(Number) }), run: (m, ok) => { if (ok) { m.power(false, [214.2, -132.6]); m.note('A serra ficou às escuras. Não tarda vem alguém ver o quadro.'); } } },
    { id: 'cofre', model: 'cofre', at: [1.72, 23.5], turn: Math.PI / 2 + 0.6, label: 'Abrir o cofre', mark: 'Cofre do VIP', puzzle: (s) => { const [h, m] = s.hora.split(':').map(Number); return { kind: 'code', title: 'Cofre do VIP', about: 'Quatro algarismos.', keys: [two(h) + two(m), two(h + 12) + two(m)] }; } },
  ],
  signs: [
    { at: [213.7, -18.32, -134.42], turn: 0, size: [0.46, 0.60], look: 'papel', text: (s) => ['ESCALA DA BARREIRA', ...shifts(s).map(([a, b], i) => `${['Lima', 'Reis', 'Matos'][i]}  ${two(a)} às ${two(b)}`), '', 'Atrasos pagam-se.'], note: (s) => ({ title: 'Escala da barreira, na casa dos cantoneiros', text: shifts(s).map(([a, b], i) => `${['Lima', 'Reis', 'Matos'][i]}: das ${two(a)} às ${two(b)}`).join('. ') + '.' }) },
    { at: [179.366, -15.55, -140.891], turn: 1.276, size: [0.62, 0.40], look: 'lata', text: ['ENTRADA PROIBIDA', 'O código é o turno de quem está', 'de serviço: entrada e saída.'], note: { title: 'Chapa no portão da garganta', text: 'O código é o turno de quem está de serviço: a hora a que entra e a hora a que sai.' } },
    { at: [197.6, -18.1, -117.6], turn: 0.5, size: [1.1, 0.62], look: 'placa', text: ['PEDREIRA', 'desativada'] },
    { at: [113.6, -8.75, -117.3], turn: Math.PI / 2, size: [1.0, 0.62], look: 'placa', ink: '#9c1c14', text: ['LEILÃO PRIVADO', 'Senha ou guia'] },
    { at: [5.55, 2.02, 16.86], turn: Math.PI, size: [0.56, 0.56], look: 'relogio', text: (s) => [s.hora], note: (s) => ({ title: 'Relógio da sala', text: `Está parado nas ${s.hora}.` }), reach: 3.4 },
  ],
  checks: [{ id: 'posto', at: [111, -112.5], r: 7.5, from: [1, 0], men: ['posto1', 'posto2', 'posto3'], opens: ['Barreira do leilão'], known: ['guarda'], friends: ['cantoneiro'], word: 'senha', warn: 'Posto à frente: pedem a senha e revistam o jipe. Com armas não passas. Esconde-as com B, ou procura outro trilho no mapa (M).' }],
  trails: [
    { name: 'Por trás da serra', path: [[199, -130], [188, -136], [173, -141], [157, -142], [143, -139], [128, -137.5], [112, -140], [97, -142], [82, -138], [69, -130], [57, -121], [47, -114], [38, -107.5], [27, -101], [18, -84], [10, -58]] },
    { name: 'Trilho dos cabritos', path: [[202, -89.4], [190, -93.2], [176, -97.2], [163, -100.8], [150, -106.4], [140, -106.6], [124, -105.8], [108, -105.0], [92, -104.4], [82, -105.0], [74, -106.0]] },
    { name: 'Falésia', path: [[39, -52], [41, -40], [42, -20], [41, 4]] },
  ],
  cams: [
    { at: [-3.3, 2.45, -43.55], turn: 0.25, sweep: 0.6, reach: 15 },
    { at: [0.0, 2.78, 23.8], turn: Math.PI, sweep: 0.18, reach: 11 },
    { at: [-11.86, 2.75, 24.3], turn: 0.75, sweep: 0.6, reach: 14 },
  ],
  uses: [
    { id: 'colete', at: [212.3, -134.2], y: -18.6, label: 'Vestir o colete de cantoneiro', key: 'X', hold: 1.8, once: true, mark: 'Coletes dos cantoneiros', run: (m) => m.wear('cantoneiro') },
    { id: 'roupa_guarda', at: [145.6, -141.2], y: -10.7, reach: 1.7, label: 'Vestir a roupa de segurança da corda', key: 'X', hold: 1.8, once: true, mark: 'Roupa na corda', run: (m) => m.wear('guarda') },
    { id: 'agua', at: [276.5, 1.3], y: -108.7, reach: 1.9, label: 'Comprar água', hold: 0.5, plain: true, once: true, run: (m) => m.read('Vendedora', '«Fecharam a estrada lá em cima. Mas há quem passe por trás, pela garganta. Entra-se pela pedreira velha, e há um portão com números.»') },
    { id: 'farda', at: [-27.5, 33.5], y: 1.4, label: 'Vestir a roupa da casa, do estendal', key: 'X', hold: 1.8, once: true, mark: 'Roupa da casa', run: (m) => m.wear('pessoal') },
    { id: 'bomba', at: [4.4, 33.0], y: 0.9, reach: 1.8, label: 'Ligar o fio da bomba ao corrimão', hold: 2.0, once: true, mark: 'Bomba da piscina', run: (m) => m.note('O corrimão da piscina está com corrente. Não lhe toques.') },
    { id: 'agenda', at: [-2.0, 11.3], y: 1.1, label: 'Ler a agenda', hold: 0.3, plain: true, mark: 'Agenda do VIP', run: (m) => m.read('Agenda', '«05:50 café. 06:00 miradouro, a sós. 06:05 piscina. 06:10 disco. 06:15 escritório com o Dr. V. O cofre abre à hora em que a Amélia me deixou. Nesse dia parei o relógio da sala.»') },
    { id: 'mel', at: [-16.0, -47.2], y: 1.0, reach: 1.8, label: 'Comprar mel', hold: 0.5, plain: true, once: true, run: (m) => m.read('Vendedora de mel', '«O muro acaba na falésia, para lá das pedras. Os cabritos entram por ali e ninguém os vê.»') },
  ],
  cup: { at: [-10.55, 0.925, 14.5], model: 'cup', label: 'o café do VIP', tag: 'cafe' },
  edges: [{ tag: 'miradouro', label: 'Empurrar do miradouro', fate: 'fell', box: [45.6, 49, 12.8, 15.2] }],
  trap: { tag: 'piscina', needs: 'bomba', after: 6, fate: 'burnt' },
  ways: [
    { title: 'Trezentos metros', about: 'No miradouro falta um bocado de corrimão. O Teles espera cá atrás.', steps: [{ text: 'Entra pela falésia, onde o muro acaba, e espera por ele', done: (m) => m.at('miradouro') }, { text: 'Empurra-o do miradouro', done: (m) => m.killed('fell') }] },
    { title: 'Água fria', about: 'Agarra-se ao corrimão da piscina todas as manhãs.', steps: [{ text: 'Veste a roupa do estendal', done: (m) => m.suit !== 'campo', at: 'farda' }, { text: 'Liga o fio da bomba ao corrimão', done: (m) => m.done.has('bomba') || m.done.has('armadilha'), at: 'bomba' }, { text: 'Espera que ele vá à piscina', done: (m) => m.done.has('armadilha') }] },
    { title: 'Café feito à mão', about: 'Ninguém entra na cozinha quando ele faz o café. A chávena fica lá.', steps: [{ text: 'Apanha o remédio das roseiras na garagem', done: (m) => m.has.has('veneno'), at: 'veneno' }, { text: 'Deita-o na chávena da cozinha', done: (m) => m.dosed || m.drunk, at: 'copo' }, { text: 'Espera que ele beba', done: (m) => m.drunk }] },
    { title: 'A voz de Controlo', about: 'Ouve a conversa no escritório antes de decidires.', steps: [{ text: 'Aproxima-te do escritório quando ele for ter com a visita', done: (m) => m.has.has('gravacao') }, { text: 'Decide: o VIP, Controlo, os dois ou nenhum', done: () => false }] },
  ],
  open: [
    { who: 'Controlo', text: 'Tens um jipe à beira da estrada. Sobe como quiseres, mas chega lá sem barulho.' },
  ],
  talk: {
    tag: 'escritorio', near: 9, proof: 'gravacao',
    lines: [
      { who: 'Sarmento', text: 'O teu homem calou-me o Dário, o Moreira e o Pimenta. Numa semana.', s: 4.5 },
      { who: 'A visita', text: 'Calou-os por nós dois, senhor Sarmento. Sabiam demais sobre a máscara.', s: 4 },
      { who: 'Sarmento', text: 'E o Palanca? Também sabe demais.', s: 3.5 },
      { who: 'A visita', text: 'O Palanca faz o que Controlo lhe diz. E Controlo sou eu.', s: 4.5 },
    ],
  },
  after: [{ who: 'Controlo', text: 'Excelente trabalho. Vai para casa, Palanca.', s: 4 }],
  won: [],
};

const maiombe: MissionDef = {
  id: 'maiombe', map: 'maiombe', n: 2, province: 'Maiombe', title: 'O filme que nunca acaba', place: 'Estúdio na floresta do Maiombe', when: '06:20, com neblina',
  brief: [
    'Baltazar Moreira está há três anos a rodar um filme que ninguém viu. É na oficina de cenários dele que se fazem as cópias da Máscara da Palanca.',
    'O estúdio fica escondido na floresta, depois do rio. A equipa é gente da zona que só quer receber o ordenado: não lhe faças mal.',
    'Entras pelo mato, a sul. Na ponte revistam quem passa; o rio tem outros sítios para atravessar. Traz o caderno das cópias, que o Moreira fecha no cofre de casa.',
  ],
  suits: {
    mato: { name: 'Roupa do mato', sleeve: [1, 1, 1] },
    trabalhador: { name: 'Equipa do filme', sleeve: [2.4, 1.1, 0.5] },
    guarda: { name: 'Segurança do estúdio', armed: true, sleeve: [0.75, 0.85, 0.45] },
  },
  own: 'mato', aloof: true,
  zones: [
    { name: 'Casa do produtor', box: [7.6, 16.4, 37.5, 43], suits: [], grave: true },
    { name: 'Varanda do produtor', box: [7.4, 16.6, 33.6, 37.5], suits: ['guarda'], grave: true },
    { name: 'Aves do filme', box: [27.5, 38.5, 27.5, 35], suits: ['guarda'], grave: true },
    { name: 'Oficina de cenários', box: [-28.5, -11.5, 32, 42], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Cozinha', box: [-0.5, 14.5, 11, 19], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Clareira da cena grande', box: [12, 50, 47, 66], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Estúdio', box: [-40, 30, 1, 52], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Ponte', box: [-39, -33, -27, -5], suits: ['guarda', 'trabalhador'] },
    { name: 'Cancela', box: [-62, -46, -64, -49], suits: ['guarda', 'trabalhador'] },
    { name: 'Mato', box: [-80, 80, -80, 80], suits: ['guarda', 'trabalhador'] },
  ],
  people: [
    { id: 'moreira', role: 'target', model: 'baltazar', suit: 'patrao', voice: 'moreira', name: 'Baltazar Moreira', size: 1.02, safe: [9.2, 41.2], brief: 'Chapéu de palha, barba grisalha, colete. Bebe vinho de palma na varanda e vai sozinho ao pontão telefonar.',
      stops: [
        f(15.5, 36.75, { face: -1.4, act: 'sit', also: 'drink', wait: 24, tag: 'vinho', say: 'Vinho de palma fresco e silêncio. É só isto que eu peço de manhã.' }),
        f(33, 28.9, { face: N, act: 'back', wait: 18, tag: 'jaulas', say: 'Estes papagaios decoram o texto mais depressa do que os atores.' }),
        f(29.4, 55.2, { face: W, act: 'back', wait: 20, tag: 'arvore', say: 'Três meses a construir esta árvore, e vai cair em quatro segundos. Isto é que é cinema.' }),
        f(-28.0, 30.2, { face: 0.6, act: 'talk', wait: 17, tag: 'toros', say: 'Quero dez troncos ocos por dia. Dez! E que pareçam cheios.' }),
        f(24.0, -9.05, { face: S, act: 'phone', wait: 24, tag: 'pontao', say: 'Duarte, os cenários seguem hoje para o porto. As máscaras vão onde tu sabes.' }),
      ] },
    { id: 'rocha', role: 'chief', model: 'guarda1', suit: 'guarda', voice: 'g3', name: 'Rocha', gun: 'ak', ward: 'moreira', stops: [f(8.8, 36.5, { face: S }), f(29.2, 26.2, { face: 0.4 }), f(31.8, 49.4, { face: 0.4 }), f(-22.2, 24.4, { face: -0.8 }), f(20.6, -1.4, { face: 2.6 })] },
    { id: 'cancela1', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-57.6, -57.6, { face: S, wait: 14, say: 'Hoje só entra o camião dos cenários. Mais ninguém.' }), f(-52.6, -53.4, { face: 2.6, wait: 8 })] },
    { id: 'cancela2', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(-51.6, -57.5, { face: S, wait: 16 }), f(-55.2, -50.6, { face: N, wait: 6 })] },
    { id: 'ponte', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-36, -4.6, { face: S, wait: 9 }), f(-36, -16, { face: W, wait: 7, say: 'Há quem passe o rio por cima do tronco caído. Um dia caem.' }), f(-35, -27.2, { face: S, wait: 8 })] },
    { id: 'torre', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g2', gun: 'ak', range: 58, stops: [f(-44, 13, { face: 2.5, wait: 9 }), f(-44, 13.05, { face: 1.6, wait: 8 }), f(-44.05, 13, { face: 0.7, wait: 7 })] },
    { id: 'ronda1', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(1.6, 7.6, { face: S, wait: 6 }), f(16.4, 5.2, { face: S, wait: 5 }), f(27.6, 13.4, { face: W, wait: 5, say: 'O produtor vai ao pontão sozinho. Diz que o telefone é assunto dele.' }), f(28.2, 24.4, { face: 0.6, wait: 5 }), f(5.4, 26.6, { wait: 4 })] },
    { id: 'ronda2', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-27.4, 9.0, { face: S, wait: 6 }), f(-34.4, 22.4, { face: E, wait: 6, say: 'Os calços daqueles troncos estão podres. Eu não passo ali por baixo.' }), f(-30.2, 41.4, { face: N, wait: 6 }), f(-6.4, 43.4, { face: N, wait: 5 }), f(-7.4, 31.6, { face: S, wait: 4 })] },
    { id: 'jaulas', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(38.4, 27.6, { face: W, wait: 12, say: 'As aves do filme não se calam a noite inteira. E são as únicas que sabem o texto.' }), f(28.6, 36.2, { face: 0.3, wait: 8 }), f(37.2, 38.4, { face: 0.8, wait: 8 })] },
    { id: 'rio', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g3', gun: 'ak', hard: true, stops: [f(12.6, 4.4, { face: S, wait: 6 }), f(33.2, -2.4, { face: S, wait: 6 }), f(-12, -3.6, { face: S, wait: 6 })] },
    { id: 'crista', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', hard: true, stops: [f(56.4, 21.6, { face: 2.2, wait: 9 }), f(47.6, 30.2, { face: E, wait: 7 }), f(59.6, 5.6, { face: S, wait: 7 })] },
    { id: 'serrador', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't1', safe: [21.8, 21.4], stops: [f(-18.4, 35.95, { face: N, act: 'work', wait: 40, tag: 'serra' }), f(2.0, 14.0, { face: 1.7, act: 'sit', wait: 26, say: 'Se me pagassem o mês passado, eu já estava em casa.' })] },
    { id: 'ajudante', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't2', safe: [22.6, 23.4], stops: [f(-13.0, 38.2, { face: E, act: 'work', wait: 22 }), f(-23.8, 34.6, { face: E, act: 'work', wait: 18 }), f(-10.4, 26.0, { face: E, act: 'talk', wait: 12, say: 'O caderno das cópias está no escritório. É lá que ele guarda as mentiras todas.' })] },
    { id: 'capataz', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't2', safe: [18.4, 11.6], stops: [f(-26.4, 32.2, { face: -2.4, act: 'talk', wait: 26 }), f(-18.4, 17.2, { face: 2.4, act: 'back', wait: 20 }), f(-15.4, 24.6, { face: S, act: 'read', wait: 16 })] },
    { id: 'cozinheira', role: 'civil', model: 'cozinheira', suit: 'cozinha', voice: 'f1', size: 0.93, safe: [20.6, 12.8], stops: [f(10.6, 17.2, { face: S, act: 'work', wait: 34, say: 'A chave das traseiras fica aqui comigo. Quem é que lhe leva o jantar? Sou eu.' }), f(6.9, 16.9, { face: 2.8, act: 'work', wait: 16 }), f(12.7, 17.8, { face: W, act: 'back', wait: 10 })] },
    { id: 'lenhador', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't1', safe: [24.6, 40.4], stops: [f(45.6, 55.6, { face: -0.6, act: 'work', wait: 26, say: 'Já só falta tirar a cunha. Quando ela for, vai com tudo para aquele lado.' }), f(36.4, 49.6, { face: 0.4, act: 'back', wait: 20 }), f(6.9, 14.2, { face: -1.4, act: 'sit', wait: 30 })] },
    { id: 'descanso', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't2', safe: [25.2, 20.4], stops: [f(25.55, 24.0, { face: E, act: 'sit', wait: 60 }), f(24.4, 17.4, { face: S, act: 'back', wait: 14 })] },
  ],
  start: [8, -70, 0], quiet: false, flee: [-54, -73],
  exits: [{ at: [8, -73.6], label: 'Sair pelo trilho do sul' }, { at: [25.4, -8.2], label: 'Descer o rio na canoa' }, { at: [-54, -74], label: 'Sair pela estrada', watched: 'Na estrada já andam à tua procura. Vai pelo mato, ou pelo rio.' }],
  hides: [{ at: [-4.3, 9.6], label: 'atrás dos bidões' }, { at: [18.2, 9.2], label: 'debaixo do beliche' }, { at: [-6.6, 8.6], label: 'no contentor' }, { at: [38.6, 33.2], label: 'na lona' }, { at: [2.4, 49.4], label: 'atrás do gerador' }, { at: [47.6, 61.4], label: 'no buraco da raiz' }, { at: [-31.6, -34.0], label: 'no mato, ao pé da ponte' }],
  power: { at: [-0.35, 46.55], y: 2.6, label: 'o gerador', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'livro', model: 'ledger', inside: 'cofre', at: [8.28, 42.3], turn: 0.4, label: 'Levar o caderno das cópias', goal: 'Leva o caderno das cópias, do cofre do Moreira', need: true, say: '«Cópias 41 a 52, para o Dário. A verdadeira: com o VIP, na serra. Entregue por: Palanca.» Palanca és tu. Nunca entregaste nada.' },
    { id: 'chave', model: 'chave', at: [6.55, 14.75], y: 2.075, turn: 0.7, label: 'Levar a chave das traseiras', got: 'Abre a porta de trás da casa do produtor.' },
    { id: 'veneno', model: 'vial', at: [-1.45, 46.1], y: 1.62, label: 'Levar o verniz dos cenários', got: 'Cheira a amêndoa. No rótulo: «não beber, nem a brincar».' },
  ],
  uses: [
    { id: 'roupa_sul', at: [-12.0, -52.8], y: 0.9, reach: 1.9, label: 'Vestir a roupa deste saco', key: 'X', hold: 1.8, once: true, mark: 'Saco de alguém da equipa', run: (m) => m.wear('trabalhador') },
    { id: 'roupa', at: [17.2, 22.6], label: 'Vestir roupa de trabalho do estendal', key: 'X', hold: 1.8, once: true, mark: 'Roupa de trabalho', run: (m) => m.wear('trabalhador') },
    { id: 'cunha', at: [44.6, 60.6], label: 'Tirar a cunha da árvore', hold: 1.7, once: true, mark: 'Cunha da árvore', run: (m) => m.loosen('tree') },
    { id: 'calcos', at: [-42.4, 29.8], label: 'Soltar os calços dos troncos', hold: 1.4, once: true, mark: 'Calços dos troncos', run: (m) => m.loosen('logs') },
    { id: 'jaulas', at: [32.8, 29.9], reach: 2.4, label: 'Abrir as jaulas', hold: 2.4, once: true, mark: 'Jaulas', run: (m) => m.release() },
    { id: 'quadro', at: [1.4, 12.0], y: 2.6, reach: 1.7, label: 'Ler o plano das filmagens', hold: 0.3, plain: true, mark: 'Plano das filmagens', run: (m) => m.read('Plano', '«O produtor: vinho de palma na varanda, aves, árvore grande, troncos, pontão. AO PONTÃO VAI SOZINHO. Ninguém passa debaixo dos troncos: os calços estão podres. Cofre: as três gigantes com chapa, pela ordem das cenas, só o último algarismo. No fim, quantos papagaios entram no filme.»') },
    { id: 'radio', at: [9.25, 41.2], y: 3.2, label: 'Ligar o rádio', hold: 0.6, plain: true, when: (m) => m.has.has('livro'), once: true, run: (m) => m.read('Rádio', '«Porto chama estúdio. O navio sai quinta-feira. O homem da Casa quer tudo a bordo.»') },
  ],
  secrets: (r) => {
    const d = mix(r, [1, 2, 3, 4, 6, 7, 8, 9]).slice(0, 3), age = mix(r, [90 + d[0], 160 + d[1], 240 + d[2]]), aves = 3 + Math.floor(r() * 3);
    return { a: String(age[0]), b: String(age[1]), c: String(age[2]), aves: String(aves), cofre: [...age].sort((x, y) => x - y).map((v) => v % 10).join('') + aves };
  },
  locks: [{ id: 'cofre', model: 'cofre', at: [8.28, 42.3], turn: 2.36, label: 'Abrir o cofre', mark: 'Cofre do Moreira', puzzle: (s) => ({ kind: 'code', title: 'Cofre do Moreira', about: 'Quatro algarismos.', keys: [s.cofre] }) }],
  signs: ([['a', 'LIMBA', 17, -30, 2.9, Math.PI], ['b', 'TOLA', 52, 14, 2.9, 0.9], ['c', 'MOABI', 44, 58, 3.3, -Math.PI / 2 - 0.35]] as [string, string, number, number, number, number][]).map(([k, name, x, z, r, turn]): Sign => ({ at: [x + Math.sin(turn) * r, 0, z + Math.cos(turn) * r], up: 1.25, stake: true, turn, size: [0.72, 0.44], look: 'placa', reach: 4.2, text: (s) => [name, `CENA ${s[k]}`, 'Local de filmagem'], note: (s) => ({ title: `Chapa numa árvore: ${name.toLowerCase()}`, text: `Está marcada para a cena ${s[k]}.` }) })),
  checks: [{ id: 'ponte', at: [-36, -27.4], r: 4.2, from: [0, -1], men: ['ponte'], opens: ['Ponte'], known: ['guarda'], need: ['trabalhador'], warn: 'Na ponte revistam quem passa, e só deixam passar a equipa do filme. Com armas não vais: esconde-as com B, ou atravessa o rio noutro sítio (M).' }],
  trails: [
    { name: 'Tronco caído', path: [[8, -66], [7.9, -52], [7.9, -36], [5.9, -20], [4.3, -14.9], [5.1, -12.1], [7.1, -6.5], [8.3, -3.7], [9.1, 0]] },
    { name: 'Vau do rio', path: [[8, -56], [9, -45], [14, -41], [28, -37], [42, -32], [51, -28], [57, -24], [60, -20], [62, -10], [62, 0], [60, 8], [57, 20], [56, 32], [53, 42], [47, 52]] },
  ],
  bags: [{ at: [-12.0, -52.8], turn: 0.7 }],
  cup: { at: [14.6, 2.72, 37.02], model: 'cup', label: 'o vinho de palma', tag: 'vinho' },
  edges: [{ tag: 'pontao', label: 'Empurrar para o rio', fate: 'drowned', box: [22.6, 25.4, -10, -7.6] }],
  tree: { at: [44, 58], to: [14, 50.4] },
  logs: { at: [-40.4, 30], to: [-25, 30] },
  birds: [[30.4, 1.95, 32.2], [32.1, 1.95, 32.6], [33.9, 1.95, 32.3], [35.6, 1.95, 32.0], [30.5, 1.95, 29.9]],
  extra: [{ id: 'jaulas', text: 'Solta as aves do filme', done: (m) => m.done.has('jaulas') }],
  ways: [
    { title: 'Vinho de palma amargo', about: 'Ele bebe sempre do mesmo copo, na varanda.', steps: [{ text: 'Apanha o verniz junto ao gerador', done: (m) => m.has.has('veneno'), at: 'veneno' }, { text: 'Deita-o no copo da varanda', done: (m) => m.dosed || m.drunk, at: 'copo' }, { text: 'Espera que ele se sente a beber', done: (m) => m.drunk }] },
    { title: 'A cena grande', about: 'A árvore grande é um cenário de duas toneladas, preso por uma cunha.', steps: [{ text: 'Espera que ele vá ver a árvore', done: (m) => m.at('arvore') }, { text: 'Tira a cunha', done: (m) => m.done.has('cunha'), at: 'cunha' }] },
    { title: 'Troncos soltos', about: 'Os calços dos troncos estão podres.', steps: [{ text: 'Espera que ele pare debaixo dos troncos', done: (m) => m.at('toros') }, { text: 'Solta os calços', done: (m) => m.done.has('calcos'), at: 'calcos' }] },
    { title: 'Assunto dele', about: 'Ao pontão vai sozinho, sem o Rocha.', steps: [{ text: 'Vai ter ao pontão', done: (m) => m.at('pontao') }, { text: 'Empurra-o para o rio', done: (m) => m.killed('drowned') }] },
  ],
  open: [
    { who: 'Controlo', text: 'Palanca, estás no mato. O estúdio fica depois do rio, para norte.', s: 5 },
    { who: 'Controlo', text: 'O caderno é para mim. Não percas tempo a ler.', s: 4 },
  ],
  after: [{ who: 'Controlo', text: 'Menos um. Sai daí antes que contem os homens.', s: 4 }],
  won: [
    'Nessa tarde ninguém gritou «ação». A equipa levou as ferramentas para casa, e o que lhe deviam.',
    'No caderno, todas as cópias fazem a mesma viagem: Duarte Pimenta, transportes, Porto. E ao lado de cada uma, a mesma assinatura: «Palanca».',
    'Alguém anda a usar o teu nome. O próximo carregamento sai de Benguela.',
  ],
};

export const MISSIONS: MissionDef[] = [told(luanda, LUANDA), told(maiombe, MAIOMBE), told(benguela, PORTO), told(huila, HUILA)];

/** How it all ends, by what was done in the last house. */
export const ENDINGS: Record<string, { title: string; text: string[] }> = {
  ordem: { title: 'Contrato cumprido', text: ['O VIP não desceu para o leilão, e a máscara ficou sem dono. Durante uma semana.', 'Tomás Varela ficou com ela, e com as cópias todas. Continuou a assinar «Controlo».', 'Na segunda-feira, outro agente recebeu um contrato. Na fotografia estás tu.'] },
  corte: { title: 'Conta fechada', text: ['O rádio calou-se a meio da serra. Nunca mais ninguém disse «Palanca».', 'A Casa deu Tomás Varela como desaparecido. No leilão, os convidados esperaram duas horas por um dono que não desceu.', 'Ficaste com as contas, o caderno, a lista de carga e a gravação. E com uma máscara de ouro, embrulhada num cobertor, no banco de trás.'] },
  verdade: { title: 'À luz do dia', text: ['Não morreu ninguém nessa manhã. Saíste da serra com o que te faltava: a voz de Controlo a dizer quem é.', 'As contas, o caderno, a lista e a gravação saíram em todos os jornais no mesmo dia. Quarenta colecionadores descobriram que a máscara deles era de lata.', 'No fim da notícia falavam de uma fonte sem nome. Só dois chifres compridos, desenhados à mão.'] },
};

export interface Difficulty { /** Seconds without progress after which Controlo helps; 0 for never. */ hint: number; id: string; name: string; /** What changes, line by line. */ facts: [string, string][]; acuity: number; damage: number; regen: number; escape: number; calm: number; more: boolean; marks: boolean; scan: boolean; ways: boolean; /** Leads through a plan step by step. */ steps: boolean; /** Metres at which people of the same trade notice a strange face. */ faces: number; ammo: number; skill: Skill;
  /** How sharp the other side is: seconds between roll calls, until the target misses his man, and until he knows a face (0: never). */
  wits: { roll: number; alone: number; face: number };
  /** Does Controlo speak up when something is about to go wrong? */
  guide: boolean }
export const LEVELS: Difficulty[] = [
  { id: 'facil', name: 'Fácil', hint: 45, facts: [['Pistas', 'Controlo dá uma pista por minuto e avisa-te antes do perigo. O ecrã marca o sítio seguinte.'], ['Seguranças', 'Demoram a reparar em ti, avisam antes de atirar e acertam pouco. Caem com poucos murros.'], ['Alvo', 'Não desconfia de caras repetidas. Se houver alarme, demora quase dois minutos a sair.'], ['Disfarce', 'Engana toda a gente, menos o chefe.'], ['Saúde', 'Volta depressa.']], acuity: 0.5, damage: 0.5, regen: 20, escape: 110, calm: 22, more: false, marks: true, scan: true, ways: true, steps: true, faces: 0, ammo: 1.35, skill: { react: 1.0, spread: 2.3, hide: 1.6, tactics: 0, turns: 2, frags: 0, run: 2.6, soft: 1.35 }, wits: { roll: 260, alone: 30, face: 0 }, guide: true },
  { id: 'medio', name: 'Médio', hint: 90, facts: [['Pistas', 'Controlo avisa-te antes do perigo. O mapa marca o sítio seguinte, e com T pedes uma pista.'], ['Seguranças', 'Chamam-se uns aos outros pelo rádio, estranham portas abertas, usam cobertura e atiram granadas.'], ['Alvo', 'Repara numa cara que vê vezes de mais, e dá pela falta do que é dele. Se houver alarme, sai em 75 segundos.'], ['Disfarce', 'Quem veste o mesmo estranha a tua cara de perto.'], ['Saúde', 'Volta devagar.']], acuity: 1, damage: 1, regen: 12, escape: 75, calm: 32, more: false, marks: false, scan: true, ways: true, steps: false, faces: 2.2, ammo: 1, skill: { react: 0.5, spread: 1.05, hide: 1.1, tactics: 1, turns: 4, frags: 0.5, run: 3.3, soft: 1 }, wits: { roll: 120, alone: 14, face: 55 }, guide: true },
  { id: 'dificil', name: 'Difícil', hint: 0, facts: [['Pistas', 'Controlo não ajuda nem avisa. Tens o mapa, o caderno, e o que ouvires das pessoas.'], ['Seguranças', 'São mais dois, rápidos e certeiros. A cada minuto alguém pergunta quem falta.'], ['Alvo', 'Conhece-te à segunda vez que te vê. Se houver alarme, sai em 45 segundos.'], ['Disfarce', 'Colegas e chefe reconhecem-te a vários passos.'], ['Saúde', 'Não volta.']], acuity: 1.4, damage: 1.35, regen: 0, escape: 45, calm: 45, more: true, marks: false, scan: false, ways: false, steps: false, faces: 4.5, ammo: 0.7, skill: { react: 0.27, spread: 0.86, hide: 0.75, tactics: 2, turns: 6, frags: 1, run: 3.9, soft: 0.72 }, wits: { roll: 60, alone: 8, face: 28 }, guide: false },
];

/** What guards shout and mutter. Every line is recorded in three voices. */
export const CHATTER = {
  huh: ['Ouviste isto? Vou ver.', 'Quem está aí?', 'Que barulho foi este?', 'Vou espreitar. Fica atento.'],
  who: ['Ó mano, tu aí! De que turno és?', 'Não te conheço. Chega cá.', 'Espera. Quem és tu?'],
  leave: ['Ei! Aqui não podes estar. Dá meia-volta.', 'Isto é zona reservada, mano. Sai daqui.', 'Estás perdido? A saída é para lá.'],
  last: ['Última vez. Sai já daqui!', 'Não vou repetir. Anda!'],
  gone: ['Assim está bem. Não voltes.', 'Vai com calma, mano.'],
  contact: ['Contacto! Contacto!', 'Intruso! Ele está aqui!', 'É ele! Atirem!'],
  calm: ['Não era nada.', 'Falso alarme. Volto ao meu sítio.', 'Foi algum bicho.'],
  reload: ['A recarregar!', 'Cobre-me, vou recarregar!'],
  push: ['Vou avançar, cobre-me!', 'Ele está encurralado! Avancem!'],
  flank: ['Vou dar a volta!', 'Apanha-o pelo outro lado!'],
  frag: ['Granada!', 'Lá vai granada!'],
  blind: ['Não vejo nada!', 'Os meus olhos!'],
  smoke: ['Fumo! Não disparem à toa!'],
  down: ['Homem ao chão!', 'Perdemos um!'],
  lost: ['Perdi-o de vista.', 'Para onde é que ele foi?'],
  body: ['Homem no chão! Está vivo, mas alguém o derrubou!'],
  dead: ['Mataram um dos nossos! Procurem!'],
  heart: ['Chefe? Caiu para o lado… Acho que foi o coração.'],
  accident: ['Meu Deus. Foi um acidente. Ninguém toque em nada.'],
  nothing: ['Nada. Voltem aos vossos lugares, mas de olhos abertos.'],
  power: ['A luz foi-se! Alguém que vá ver.'],
  help: ['Vão ver! Está ali um homem!'],
  sack: ['Um saco com armas! Há aqui alguém!'],
  roll: ['Falta um. Não responde ao rádio. Vou lá ver.', 'Posto, responde. Nada? Vou lá eu.'],
  door: ['Quem é que deixou isto aberto?', 'Esta porta estava fechada.'],
};
export type Bark = keyof typeof CHATTER;
/** What people without a gun shout, by voice. */
export const CRIES: Record<string, string[]> = { m: ['Socorro! Há um homem armado!', 'Aiué! Mataram alguém!'], f: ['Socorro! Alguém ajude!', 'Aiué! Venham depressa!'] };
/** Staff to a stranger in their kitchen, first and last time. */
export const SCOLDS: Record<string, string[]> = { m: ['Ei, amigo! Aqui é só para o pessoal.', 'Vou chamar o segurança.'], f: ['Meu filho, aqui não podes entrar.', 'Vou chamar o segurança, ouviste?'] };
/** Said by the target, whoever it is. */
export const TARGET_LINES = { contact: 'Socorro! Ele está aqui!', poison: 'Isto… O que é que… Ar…', shove: 'Mas o que…', alone: 'Onde é que se meteu o meu homem? Mandem outro!', face: 'Tu outra vez? Já te vi hoje em sítios a mais.', dark: 'Ninguém se mexe até a luz voltar.' };
/** The handler reacts to what happens. */
export const CONTROL_LINES = {
  seen: 'Deram por ti. O alvo vai tentar fugir.',
  running: 'Ele vai sair! Corta-lhe o caminho!',
  empty: 'Piso limpo. Volta à porta de entrada.',
  civil: 'Era um trabalhador, Palanca. Não estamos aqui para isto.',
};
/** What someone without a name is called in the subtitles, by clothes. */
export const TRADE: Record<string, string> = { bar: 'Dona do bar', loja: 'Dono da loja', oficina: 'Mecânico', maquinista: 'Maquinista', empregado: 'Empregado', cozinha: 'Cozinheira', cliente: 'Cliente', gerente: 'Chefe de sala', capataz: 'Recrutador', festa: 'DJ', mercado: 'Vendedora', mel: 'Vendedora de mel', candongueiro: 'Motorista', trabalhador: 'Equipa do filme', estivador: 'Estivador', marinheiro: 'Marinheiro', escrita: 'Conferente', escritorio: 'Escriturário', camionista: 'Camionista', pescador: 'Pescador', pessoal: 'Pessoal da casa', pastor: 'Pastor', seguranca: 'Segurança', portuario: 'Segurança' };
/** Whose voice a name has. */
export const VOICES: Record<string, string> = { Controlo: 'controlo', 'A visita': 'controlo' };
/** The short name used in subtitles. */
export const short = (name: string) => name.split(' ').at(-1)!;
