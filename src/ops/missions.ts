import type { Skill, Stop } from './guard';
import type { Mission } from './mission';

/** Everything that makes one contract: the place, who works there and why, what can be used, and the story. */
export interface Suit { name: string; /** May carry a gun in the open. */ armed?: boolean; /** Colour of the sleeves. */ sleeve: [number, number, number] }
export interface Zone { name: string; box: [number, number, number, number]; /** Who belongs here; everybody when left out. */ suits?: string[]; /** Strangers are shot at instead of warned. */ grave?: boolean }
export interface Person {
  id: string; role: 'target' | 'chief' | 'guard' | 'civil'; model: string; suit: string; voice: string; name?: string; stops: Stop[];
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
export interface Item extends Spot { id: string; model: string; turn?: number; goal?: string; need?: boolean; say?: string; /** Shown once it is in the pocket. */ got?: string }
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
  /** Arrives with the gun hidden. */
  quiet?: boolean;
  exits: (Spot & { needs?: string })[];
  flee: [number, number];
  hides: Spot[];
  power: Spot & { on: string; off: string };
  items: Item[];
  uses: Use[];
  ways: Way[];
  /** The drink that can be poisoned, and the stop at which it is drunk. */
  cup: { at: [number, number, number]; model: string; label: string; tag: string };
  /** Water, or a drop, to push someone into. */
  edges?: { tag: string; label: string; fate: 'drowned' | 'fell'; /** Bodies can be thrown in here. */ box?: [number, number, number, number] }[];
  drop?: { over: [number, number]; high: number; model: string };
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
const f = (x: number, z: number, o: Partial<Stop> = {}): Stop => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;

const maiombe: MissionDef = {
  id: 'maiombe', map: 'maiombe', n: 2, province: 'Cabinda', title: 'Maiombe', place: 'Floresta do Maiombe', when: '06:20, com neblina',
  brief: [
    'Baltazar Nzau corta árvores com duzentos anos e vende-as como madeira de obra. No meio dos toros seguem marfim e papagaios vivos. É ele que paga ao clube da Ilha.',
    'O acampamento fica escondido depois do rio. Há homens armados na cancela, na ponte, na torre e à volta dele. Os trabalhadores são gente da zona que precisa do dinheiro: não lhes faças mal.',
    'Entras pelo mato, a sul. O Nzau não pode voltar a cortar. Traz o livro das licenças falsas, que ele guarda no escritório.',
  ],
  suits: {
    mato: { name: 'Roupa do mato', sleeve: [1, 1, 1] },
    trabalhador: { name: 'Trabalhador', sleeve: [2.4, 1.1, 0.5] },
    guarda: { name: 'Guarda', armed: true, sleeve: [0.75, 0.85, 0.45] },
  },
  own: 'mato',
  zones: [
    { name: 'Casa do patrão', box: [7.6, 16.4, 37.5, 43], suits: [], grave: true },
    { name: 'Varanda do patrão', box: [7.4, 16.6, 33.6, 37.5], suits: ['guarda'], grave: true },
    { name: 'Jaulas', box: [27.5, 38.5, 27.5, 35], suits: ['guarda'], grave: true },
    { name: 'Serração', box: [-28.5, -11.5, 32, 42], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Cozinha', box: [-0.5, 14.5, 11, 19], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Clareira do abate', box: [12, 50, 47, 66], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Acampamento', box: [-40, 30, 1, 52], suits: ['guarda', 'trabalhador'], grave: true },
    { name: 'Ponte', box: [-39, -33, -27, -5], suits: ['guarda', 'trabalhador'] },
    { name: 'Cancela', box: [-62, -46, -64, -49], suits: ['guarda', 'trabalhador'] },
    { name: 'Mato', box: [-80, 80, -80, 80], suits: ['guarda', 'trabalhador'] },
  ],
  people: [
    { id: 'nzau', role: 'target', model: 'baltazar', suit: 'patrao', voice: 'nzau', name: 'Baltazar Nzau', size: 1.02, safe: [9.2, 41.2], brief: 'Chapéu de palha, barba grisalha, colete. Bebe maruvo na varanda e vai sozinho ao pontão telefonar.',
      stops: [
        f(15.5, 36.75, { face: -1.4, act: 'sit', also: 'drink', wait: 24, tag: 'maruvo', say: 'Maruvo fresco e silêncio. É só isto que eu peço de manhã.' }),
        f(33, 28.9, { face: N, act: 'back', wait: 18, tag: 'jaulas', say: 'Olhem bem para estes papagaios. Cada um vale um mês do vosso salário.' }),
        f(29.4, 55.2, { face: W, act: 'back', wait: 20, tag: 'arvore', say: 'Duzentos anos, esta árvore. Amanhã já vai no camião.' }),
        f(-28.0, 30.2, { face: 0.6, act: 'talk', wait: 17, tag: 'toros', say: 'Quero dez toros por dia. Dez! Isto não é passeio.' }),
        f(24.0, -9.05, { face: S, act: 'phone', wait: 24, tag: 'pontao', say: 'Diz ao Duarte que a madeira sai hoje para o Lobito. E o resto vai dentro dos toros.' }),
      ] },
    { id: 'kiala', role: 'chief', model: 'guarda1', suit: 'guarda', voice: 'g3', name: 'Kiala', gun: 'ak', ward: 'nzau', stops: [f(8.8, 36.5, { face: S }), f(29.2, 26.2, { face: 0.4 }), f(31.8, 49.4, { face: 0.4 }), f(-22.2, 24.4, { face: -0.8 }), f(20.6, -1.4, { face: 2.6 })] },
    { id: 'cancela1', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-57.6, -57.6, { face: S, wait: 14, say: 'Hoje só entra o camião do Lobito. Mais ninguém.' }), f(-52.6, -53.4, { face: 2.6, wait: 8 })] },
    { id: 'cancela2', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(-51.6, -57.5, { face: S, wait: 16 }), f(-55.2, -50.6, { face: N, wait: 6 })] },
    { id: 'ponte', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-36, -4.6, { face: S, wait: 9 }), f(-36, -16, { face: W, wait: 7, say: 'Há quem passe o rio por cima do tronco caído. Um dia caem.' }), f(-35, -27.2, { face: S, wait: 8 })] },
    { id: 'torre', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g2', gun: 'ak', range: 58, stops: [f(-44, 13, { face: 2.5, wait: 9 }), f(-44, 13.05, { face: 1.6, wait: 8 }), f(-44.05, 13, { face: 0.7, wait: 7 })] },
    { id: 'ronda1', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g3', gun: 'ak', stops: [f(1.6, 7.6, { face: S, wait: 6 }), f(16.4, 5.2, { face: S, wait: 5 }), f(27.6, 13.4, { face: W, wait: 5, say: 'O patrão vai ao pontão sozinho. Diz que o telefone é assunto dele.' }), f(28.2, 24.4, { face: 0.6, wait: 5 }), f(5.4, 26.6, { wait: 4 })] },
    { id: 'ronda2', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g1', gun: 'ak', stops: [f(-27.4, 9.0, { face: S, wait: 6 }), f(-34.4, 22.4, { face: E, wait: 6, say: 'Os calços daqueles toros estão podres. Eu não passo ali por baixo.' }), f(-30.2, 41.4, { face: N, wait: 6 }), f(-6.4, 43.4, { face: N, wait: 5 }), f(-7.4, 31.6, { face: S, wait: 4 })] },
    { id: 'jaulas', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g2', gun: 'ak', stops: [f(38.4, 27.6, { face: W, wait: 12, say: 'Coitados dos bichos. Gritam a noite inteira.' }), f(28.6, 36.2, { face: 0.3, wait: 8 }), f(37.2, 38.4, { face: 0.8, wait: 8 })] },
    { id: 'rio', role: 'guard', model: 'guarda2', suit: 'guarda', voice: 'g3', gun: 'ak', hard: true, stops: [f(12.6, 4.4, { face: S, wait: 6 }), f(33.2, -2.4, { face: S, wait: 6 }), f(-12, -3.6, { face: S, wait: 6 })] },
    { id: 'crista', role: 'guard', model: 'guarda1', suit: 'guarda', voice: 'g1', gun: 'ak', hard: true, stops: [f(56.4, 21.6, { face: 2.2, wait: 9 }), f(47.6, 30.2, { face: E, wait: 7 }), f(59.6, 5.6, { face: S, wait: 7 })] },
    { id: 'serrador', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't1', safe: [21.8, 21.4], stops: [f(-18.4, 35.95, { face: N, act: 'work', wait: 40, tag: 'serra' }), f(2.0, 14.0, { face: 1.7, act: 'sit', wait: 26, say: 'Se me pagassem o mês passado, eu já estava em casa.' })] },
    { id: 'ajudante', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't2', safe: [22.6, 23.4], stops: [f(-13.0, 38.2, { face: E, act: 'work', wait: 22 }), f(-23.8, 34.6, { face: E, act: 'work', wait: 18 }), f(-10.4, 26.0, { face: E, act: 'talk', wait: 12, say: 'O livro das licenças está no escritório. É lá que ele guarda as mentiras todas.' })] },
    { id: 'capataz', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't2', safe: [18.4, 11.6], stops: [f(-26.4, 32.2, { face: -2.4, act: 'talk', wait: 26 }), f(-18.4, 17.2, { face: 2.4, act: 'back', wait: 20 }), f(-15.4, 24.6, { face: S, act: 'read', wait: 16 })] },
    { id: 'cozinheira', role: 'civil', model: 'cozinheira', suit: 'cozinha', voice: 'f1', size: 0.93, safe: [20.6, 12.8], stops: [f(10.6, 17.2, { face: S, act: 'work', wait: 34, say: 'A chave das traseiras fica aqui comigo. Quem é que lhe leva o jantar? Sou eu.' }), f(6.9, 16.9, { face: 2.8, act: 'work', wait: 16 }), f(12.7, 17.8, { face: W, act: 'back', wait: 10 })] },
    { id: 'lenhador', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't1', safe: [24.6, 40.4], stops: [f(45.6, 55.6, { face: -0.6, act: 'work', wait: 26, say: 'Já só falta tirar a cunha. Quando ela for, vai com tudo para aquele lado.' }), f(36.4, 49.6, { face: 0.4, act: 'back', wait: 20 }), f(6.9, 14.2, { face: -1.4, act: 'sit', wait: 30 })] },
    { id: 'descanso', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't2', safe: [25.2, 20.4], stops: [f(25.55, 24.0, { face: E, act: 'sit', wait: 60 }), f(24.4, 17.4, { face: S, act: 'back', wait: 14 })] },
  ],
  start: [8, -70, 0], quiet: false, flee: [-54, -73],
  exits: [{ at: [8, -73.6], label: 'Sair pelo trilho do sul' }, { at: [25.4, -8.2], label: 'Descer o rio na canoa' }, { at: [-54, -74], label: 'Sair pela estrada' }],
  hides: [{ at: [-4.3, 9.6], label: 'atrás dos bidões' }, { at: [18.2, 9.2], label: 'debaixo do beliche' }, { at: [-6.6, 8.6], label: 'no contentor' }, { at: [38.6, 33.2], label: 'na lona' }, { at: [2.4, 49.4], label: 'atrás do gerador' }, { at: [47.6, 61.4], label: 'no buraco da raiz' }],
  power: { at: [-0.35, 46.55], y: 2.6, label: 'o gerador', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'livro', model: 'ledger', at: [9.3, 41.45], y: 3.115, turn: 0.4, label: 'Levar o livro das licenças', goal: 'Leva o livro das licenças falsas', need: true, say: '«Autorizado por D. Chimuco, Porto do Lobito. Escolta: Palanca.» Palanca és tu. Nunca escoltaste nada.' },
    { id: 'chave', model: 'chave', at: [6.55, 14.75], y: 2.075, turn: 0.7, label: 'Levar a chave das traseiras', got: 'Abre a porta de trás da casa do patrão.' },
    { id: 'veneno', model: 'vial', at: [-1.45, 46.1], y: 1.62, label: 'Levar o herbicida', got: 'Uma gota disto no maruvo e ninguém pergunta nada.' },
  ],
  uses: [
    { id: 'roupa', at: [17.2, 22.6], label: 'Vestir roupa de trabalho do estendal', key: 'X', hold: 1.8, once: true, mark: 'Roupa de trabalho', run: (m) => m.wear('trabalhador') },
    { id: 'cunha', at: [44.6, 60.6], label: 'Tirar a cunha da árvore', hold: 1.7, once: true, mark: 'Cunha da árvore', run: (m) => m.loosen('tree') },
    { id: 'calcos', at: [-42.4, 29.8], label: 'Soltar os calços dos toros', hold: 1.4, once: true, mark: 'Calços dos toros', run: (m) => m.loosen('logs') },
    { id: 'jaulas', at: [32.8, 29.9], reach: 2.4, label: 'Abrir as jaulas', hold: 2.4, once: true, mark: 'Jaulas', run: (m) => m.release() },
    { id: 'quadro', at: [1.4, 12.0], y: 2.6, reach: 1.7, label: 'Ler o quadro dos turnos', hold: 0.3, plain: true, mark: 'Quadro dos turnos', run: (m) => m.read('Quadro', '«O patrão: maruvo na varanda, jaulas, árvore grande, toros, pontão. AO PONTÃO VAI SOZINHO. Ninguém passa debaixo dos toros: os calços estão podres.»') },
    { id: 'radio', at: [9.25, 41.2], y: 3.2, label: 'Ligar o rádio', hold: 0.6, plain: true, when: (m) => m.has.has('livro'), once: true, run: (m) => m.read('Rádio', '«Lobito chama Maiombe. O navio sai quinta-feira. O homem da agência quer tudo a bordo.»') },
  ],
  cup: { at: [14.6, 2.72, 37.02], model: 'cup', label: 'o maruvo', tag: 'maruvo' },
  edges: [{ tag: 'pontao', label: 'Empurrar para o rio', fate: 'drowned', box: [22.6, 25.4, -10, -7.6] }],
  tree: { at: [44, 58], to: [14, 50.4] },
  logs: { at: [-40.4, 30], to: [-25, 30] },
  birds: [[30.4, 1.95, 32.2], [32.1, 1.95, 32.6], [33.9, 1.95, 32.3], [35.6, 1.95, 32.0], [30.5, 1.95, 29.9]],
  extra: [{ id: 'jaulas', text: 'Abre as jaulas dos animais', done: (m) => m.done.has('jaulas') }],
  ways: [
    { title: 'Maruvo amargo', about: 'Ele bebe sempre do mesmo copo, na varanda.', steps: [{ text: 'Apanha o herbicida junto ao gerador', done: (m) => m.has.has('veneno'), at: 'veneno' }, { text: 'Deita-o no copo da varanda', done: (m) => m.dosed || m.drunk, at: 'copo' }, { text: 'Espera que ele se sente a beber', done: (m) => m.drunk }] },
    { title: 'Duzentos anos', about: 'A árvore grande está presa por uma cunha.', steps: [{ text: 'Espera que ele vá ver a árvore', done: (m) => m.at('arvore') }, { text: 'Tira a cunha', done: (m) => m.done.has('cunha'), at: 'cunha' }] },
    { title: 'Madeira solta', about: 'Os calços dos toros estão podres.', steps: [{ text: 'Espera que ele pare debaixo dos toros', done: (m) => m.at('toros') }, { text: 'Solta os calços', done: (m) => m.done.has('calcos'), at: 'calcos' }] },
    { title: 'Assunto dele', about: 'Ao pontão vai sozinho, sem o Kiala.', steps: [{ text: 'Vai ter ao pontão', done: (m) => m.at('pontao') }, { text: 'Empurra-o para o rio', done: (m) => m.killed('drowned') }] },
  ],
  open: [
    { who: 'Controlo', text: 'Palanca, estás no mato. O acampamento fica depois do rio, para norte.', s: 5 },
    { who: 'Controlo', text: 'O livro é para mim. Não percas tempo a ler.', s: 4 },
  ],
  after: [{ who: 'Controlo', text: 'Menos um. Sai daí antes que contem os homens.', s: 4 }],
  won: [
    'As motosserras calaram-se antes do meio-dia. Os trabalhadores levaram as ferramentas para casa, e o que lhes deviam.',
    'No livro, todas as licenças têm a mesma assinatura: Duarte Chimuco, despachante no Porto do Lobito. E em cada viagem aparece a mesma escolta: «Palanca».',
    'Alguém anda a usar o teu nome. O próximo carregamento sai do Lobito.',
  ],
};

export const MISSIONS: MissionDef[] = [maiombe];

/** How it all ends, by what was done in the last house. */
export const ENDINGS: Record<string, { title: string; text: string[] }> = {
  ordem: { title: 'Ordem cumprida', text: ['O general morreu e a rede ficou sem dono. Durante uma semana.', 'Tomás Varela ficou com a madeira, os navios e as contas. Continuou a assinar «Controlo».', 'Na segunda-feira, outro agente recebeu um contrato. Na fotografia estás tu.'] },
  corte: { title: 'Kilapi pago', text: ['O rádio calou-se a meio da serra. Nunca mais ninguém disse «Palanca».', 'A agência deu Tomás Varela como desaparecido. A família deu o general como doente. Ninguém procurou muito.', 'Ficaste com as contas, o livro, o manifesto e a gravação. Um dia alguém te vai perguntar por eles.'] },
  verdade: { title: 'À luz do dia', text: ['Não morreu ninguém nessa manhã. Saíste da serra com o que te faltava: a voz de Controlo a dizer quem é.', 'As contas, o livro, o manifesto e a gravação saíram em todos os jornais no mesmo dia. O general foi preso de farda. Tomás Varela, no aeroporto.', 'No fim da notícia falavam de uma fonte sem nome. Só dois chifres compridos, desenhados à mão.'] },
};

export interface Difficulty { id: string; name: string; about: string; acuity: number; damage: number; regen: number; escape: number; calm: number; more: boolean; marks: boolean; scan: boolean; ways: boolean; /** Metres at which people of the same trade notice a strange face. */ faces: number; ammo: number; skill: Skill }
export const LEVELS: Difficulty[] = [
  { id: 'recruta', name: 'Recruta', about: 'O ecrã mostra o alvo e guia-te passo a passo. Os guardas demoram a reparar em ti, avisam antes de atirar e acertam pouco. A saúde volta depressa.', acuity: 0.5, damage: 0.5, regen: 20, escape: 110, calm: 22, more: false, marks: true, scan: true, ways: true, faces: 0, ammo: 1.35, skill: { react: 1.0, spread: 2.3, hide: 1.6, tactics: 0, frags: 0, run: 2.6 } },
  { id: 'operacional', name: 'Operacional', about: 'Sem marcas fixas: varres a zona com T. Usam cobertura, dão a volta e atiram granadas. Quem tem o mesmo uniforme estranha a tua cara de perto.', acuity: 1, damage: 1, regen: 12, escape: 75, calm: 32, more: false, marks: false, scan: true, ways: true, faces: 2.2, ammo: 1, skill: { react: 0.5, spread: 1.05, hide: 1.1, tactics: 1, frags: 0.5, run: 3.3 } },
  { id: 'fantasma', name: 'Fantasma', about: 'Mais guardas, rápidos, certeiros e a trabalhar em equipa. Sem ajudas no ecrã, a saúde não volta e o disfarce engana pouco.', acuity: 1.4, damage: 1.35, regen: 0, escape: 45, calm: 45, more: true, marks: false, scan: false, ways: false, faces: 4.5, ammo: 0.7, skill: { react: 0.27, spread: 0.86, hide: 0.75, tactics: 2, frags: 1, run: 3.9 } },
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
};
export type Bark = keyof typeof CHATTER;
/** What people without a gun shout, by voice. */
export const CRIES: Record<string, string[]> = { m: ['Socorro! Há um homem armado!', 'Aiué! Mataram alguém!'], f: ['Socorro! Alguém ajude!', 'Aiué! Venham depressa!'] };
/** Said by the target, whoever it is. */
export const TARGET_LINES = { contact: 'Socorro! Ele está aqui!', poison: 'Isto… O que é que… Ar…', shove: 'Mas o que…' };
/** The handler reacts to what happens. */
export const CONTROL_LINES = {
  seen: 'Deram por ti. O alvo vai tentar fugir.',
  running: 'Ele vai sair! Corta-lhe o caminho!',
  empty: 'Piso limpo. Volta à porta de entrada.',
  civil: 'Era um trabalhador, Palanca. Não estamos aqui para isto.',
};
/** Whose voice a name has. */
export const VOICES: Record<string, string> = { Controlo: 'controlo', 'A visita': 'controlo' };
/** Name of a recording: who says it, and what. */
export const reel = (voice: string, text: string) => `${voice}|${text}`;
/** The short name used in subtitles. */
export const short = (name: string) => name.split(' ').at(-1)!;
