import type { Skill, Stop } from './guard';

/** Everything that makes one contract: place, people, rounds, things to use and the story. */
export interface Person { name: string; model: string; stops: Stop[]; safe: [number, number]; brief: string }
export interface Spot { at: [number, number]; y?: number; label: string }
export interface Item extends Spot { id: string; model: string; goal: string; say?: string; need?: boolean; turn?: number }
export interface Line { who: string; text: string; s?: number }
export interface MissionDef {
  id: string;
  map: string;
  n: number;
  title: string;
  place: string;
  when: string;
  /** Shown before the mission, paragraph by paragraph. */
  brief: string[];
  targets: Person[];
  chief: Stop[];
  guards: Stop[][];
  /** Joins only on the hardest level. */
  more: Stop[][];
  uniform: [number, number][];
  start: [number, number, number];
  exits: Spot[];
  flee: [number, number];
  hides: Spot[];
  power: Spot;
  items: Item[];
  /** The cup that can be poisoned, and the stop at which it is drunk. */
  cup: { at: [number, number, number]; model: string; label: string; tag: string };
  poison: string;
  /** A load that can be dropped on whoever stands under it. */
  drop?: { control: Spot; over: [number, number]; high: number; tag: string };
  /** Water to push someone into: the ground there, and what to call it. */
  edge?: { pit: number[]; tag: string; z?: number; label: string };
  note: Spot & { text: string };
  rain?: boolean;
  open: Line[];
  /** Said by the target's people on certain stops. */
  talk?: { tag: string; near: number; lines: Line[]; proof?: string };
  after: Line[];
  won: string[];
}
const f = (x: number, z: number, o: Partial<Stop> = {}): Stop => ({ x, z, ...o });
const E = Math.PI / 2, W = -Math.PI / 2, S = Math.PI, N = 0;

export const MISSIONS: MissionDef[] = [
  {
    id: 'contabilista', map: 'edificio', n: 1, title: 'O Contabilista', place: 'Edifício 9, terceiro piso', when: '17:42, sexta-feira',
    brief: [
      'O Corvo vende armas a quem paga e paga a quem se cala. Quem sabe os números é um só homem: Abel Nery, contabilista.',
      'Está escondido num prédio vazio à espera de um carro que o leva para fora do país. Traz sempre com ele o livro de contas, com o nome de toda a gente que recebeu dinheiro.',
      'Entra, faz com que o Nery não saia dali e traz o livro. Quanto menos gente der por ti, melhor.',
    ],
    targets: [{
      name: 'Abel Nery', model: 'nery', safe: [-7.2, 3.7], brief: 'Sobretudo claro, cachecol vermelho, óculos. Faz o próprio café e não deixa ninguém tocar na chávena.',
      stops: [
        f(-4.75, 4.3, { face: E, act: 'read', wait: 17, tag: 'livro', say: 'Quarenta e três, quarenta e quatro… Isto não bate certo.' }),
        f(-2.4, 12.35, { face: E, act: 'drink', wait: 15, tag: 'cafe', say: 'Esperem lá fora. Ao menos o café bebo sozinho.' }),
        f(0, 23.2, { face: N, act: 'phone', wait: 18, tag: 'janela', say: 'Quero o carro à porta às seis. Não às seis e cinco.' }),
        f(4.7, 8.9, { face: E, act: 'back', wait: 13, tag: 'armazem', say: 'Estas caixas ficam. Só o livro é que vem comigo.' }),
      ],
    }],
    chief: [f(-2.5, 5.0, { face: E }), f(-4.0, 9.3, { face: S }), f(1.2, 18.8, { face: N }), f(0.2, 10.3, { face: S })],
    guards: [
      [f(0, 14.6, { face: N, wait: 9, say: 'Terceira noite aqui. Nem aquecimento há.' }), f(0, 6.6, { face: S, wait: 3 }), f(0.2, 11, { wait: 2 })],
      [f(-7.2, 6.2, { face: W, wait: 9, say: 'O velho anda nervoso. Já foi três vezes à copa.' }), f(-4.6, 7.2, { wait: 2 }), f(-3.4, 11.3, { wait: 5, face: W }), f(-4.6, 7.2, { wait: 1 })],
      [f(2.6, 21.4, { face: N, wait: 6 }), f(-1.4, 21.8, { face: W, wait: 6, say: 'O chefe disse que ninguém entra na sala técnica. O quadro está a fazer faísca.' }), f(1.4, 17.3, { face: S, wait: 4 })],
      [f(3.4, 7.7, { face: E, wait: 7 }), f(2.5, 10.8, { wait: 2 }), f(3.1, 13.5, { face: W, wait: 7, say: 'Veneno para ratos ao lado do café. Isto é que é organização.' }), f(2.5, 10.8, { wait: 1 })],
    ],
    more: [[f(0, 17.0, { face: S, wait: 8 }), f(-3.6, 18.8, { face: E, wait: 5 })], [f(4.1, 15.2, { face: S, wait: 9 }), f(4.2, 17.0, { face: N, wait: 6 })]],
    uniform: [[0xffffff, 0xffffff], [0xb8c4d8, 0x8f959c], [0xe6cfa8, 0xd8d0bd], [0x9a9a9a, 0x707070], [0xc9d8b4, 0xc2c4ae], [0xd8d0c0, 0xa8a090]],
    start: [0, 1.0, 0], flee: [0, 1.1],
    exits: [{ at: [0, 0.7], label: 'Sair pela porta de serviço' }, { at: [4.55, 21.2], label: 'Sair pela saída de emergência' }],
    hides: [{ at: [0.45, 3.2], label: 'no cacifo' }, { at: [-4.1, 15.2], label: 'na despensa' }, { at: [4.1, 22.6], label: 'no armário' }, { at: [5.2, 9.9], label: 'atrás das caixas' }],
    power: { at: [1.95, 14.0], y: 1.2, label: 'o quadro elétrico' },
    items: [{ id: 'livro', model: 'ledger', at: [-4.1, 4.34], y: 0.768, turn: 0.4, label: 'Levar o livro de contas', goal: 'Leva o livro de contas', need: true, say: 'Página 43. «Unidade 7, três pagamentos. Origem: Controlo.» Unidade 7 és tu.' }],
    cup: { at: [-1.76, 0.925, 12.42], model: 'cup', label: 'o café do Nery', tag: 'cafe' },
    poison: '4.62,14.35,1.0|Veneno para ratos',
    note: { at: [-0.75, 9.2], y: 1.5, label: 'Ler o quadro de avisos', text: '«O Sr. Nery bebe o café na copa, sozinho. NINGUÉM mexe na chávena dele. O veneno para ratos fica na sala técnica, longe da comida.»' },
    open: [
      { who: 'Controlo', text: 'Sete, estás dentro. Terceiro piso, seis homens. O nosso é o do sobretudo claro.', s: 5 },
      { who: 'Controlo', text: 'Traz-me o livro. E, Sete… fechado. O que lá está não é para ti.', s: 5 },
    ],
    after: [{ who: 'Controlo', text: 'Está feito. Sai como entraste.', s: 4 }],
    won: [
      'O carro das seis chegou, esperou dez minutos e foi-se embora vazio.',
      'Entregaste o livro. Mas antes leste a página 43: alguém pagou por ti, três vezes, da conta do Corvo. E assinou «Controlo».',
      'Talvez seja um erro. O homem que despacha as armas do Corvo trabalha no Cais 4. Ele deve saber quem assina.',
    ],
  },
  {
    id: 'cais', map: 'cais', n: 2, title: 'Cais 4', place: 'Terminal de contentores', when: '02:15, a chover',
    brief: [
      'Duarte Kessel é o despachante do Corvo. Se uma arma entra ou sai do porto, passa pela secretária dele.',
      'Esta noite embarca o maior carregamento do ano. O navio sai às quatro. O Kessel não larga o cais até ver a última caixa a bordo.',
      'Trata dele e traz o manifesto de carga. É o papel que diz quem encomendou tudo isto.',
    ],
    targets: [{
      name: 'Duarte Kessel', model: 'kessel', safe: [16.2, 16.0], brief: 'Impermeável amarelo, careca. Bebe de um cantil que deixa na secretária e fuma debaixo da grua.',
      stops: [
        f(15.7, 18.3, { face: W, act: 'drink', wait: 16, tag: 'cantil', say: 'Com este frio, só isto é que me aquece.' }),
        f(8.6, 16.5, { face: 0.2, act: 'read', wait: 14, tag: 'caixa', say: 'Fechem-me isso. Parece uma montra.' }),
        f(-1.9, 24.2, { face: N, act: 'drink', wait: 19, tag: 'grua', say: 'Quatro da manhã e nem uma palavra do coronel.' }),
        f(-0.9, 26.25, { face: N, act: 'back', wait: 11, tag: 'borda', say: 'Este navio já devia ter saído.' }),
        f(-7.0, 10.4, { face: W, act: 'phone', wait: 13, tag: 'contentores', say: 'Diga ao senhor da agência que o carregamento dele segue hoje.' }),
      ],
    }],
    chief: [f(9.9, 18.2, { face: W }), f(10.3, 15.4, { face: S }), f(-5.0, 23.0, { face: E }), f(-3.4, 22.6, { face: S }), f(-7.1, 14.4, { face: S })],
    guards: [
      [f(-9.2, 0.6, { face: E, wait: 8, say: 'Chove há três dias. Nem os cães saem.' }), f(-3.2, 2.0, { face: E, wait: 5 }), f(-6.9, 1.4, { face: N, wait: 3 })],
      [f(-11.8, 15.2, { face: N, wait: 5 }), f(-11.8, 3.4, { face: S, wait: 4 }), f(-7.0, 2.8, { wait: 2 }), f(-7.0, 15.0, { wait: 3, say: 'O contentor aberto está vazio. Alguém que o feche.' })],
      [f(1.0, 3.4, { face: S, wait: 6 }), f(0.8, 13.6, { face: W, wait: 6, say: 'O comando da grua está avariado. Se alguém lhe toca, larga a carga.' })],
      [f(5.4, 8.8, { face: W, wait: 6 }), f(12.0, 9.0, { wait: 3 }), f(12.0, 13.6, { face: S, wait: 6 }), f(5.6, 14.6, { wait: 3 })],
      [f(13.6, 24.4, { face: N, wait: 7 }), f(6.4, 23.6, { face: W, wait: 5 }), f(7.6, 19.7, { face: S, wait: 5, say: 'Ele deixa o cantil em cima da secretária. Um dia desconto-lhe aquilo.' })],
    ],
    more: [[f(-12.0, 23.8, { face: E, wait: 9 }), f(-9.0, 21.4, { wait: 4 })], [f(1.9, 20.6, { face: W, wait: 9 }), f(1.6, 15.0, { wait: 4 })]],
    uniform: [[0x6f86b8, 0x8088a0], [0x5a6a90, 0x707078], [0x8496b0, 0x606870], [0x687ca0, 0x8a8a90], [0x7088a8, 0x787c88], [0x6078a0, 0x707680]],
    start: [-11, -2.0, 0], flee: [-11, -1.7],
    exits: [{ at: [-11, -2.3], label: 'Sair pelo portão' }, { at: [12.5, 26.1], label: 'Fugir na lancha' }],
    hides: [{ at: [-9.4, 9.9], label: 'no contentor' }, { at: [-15.6, 16.6], label: 'atrás dos bidões' }, { at: [16.0, 13.6], label: 'atrás da estante' }, { at: [-14.4, 23.2], label: 'na cabine' }],
    power: { at: [-16.2, 24.0], y: 1.2, label: 'o quadro do cais' },
    items: [{ id: 'manifesto', model: 'folder', at: [13.95, 18.1], y: 0.768, turn: 2.9, label: 'Levar o manifesto', goal: 'Leva o manifesto de carga', need: true, say: '«Carga autorizada pela agência. Visto: T. V.» Quem é T. V.?' }],
    cup: { at: [14.95, 0.768, 17.95], model: 'flask', label: 'o cantil do Kessel', tag: 'cantil' },
    poison: '1.4,4.6,0.86|Anticongelante',
    drop: { control: { at: [2.4, 21.15], y: 1.35, label: 'Soltar a carga da grua' }, over: [-1.9, 24.2], high: 6.6, tag: 'grua' },
    edge: { pit: [-17, 17, 27.02, 60, -4], tag: 'borda', z: 26.2, label: 'Empurrar à água' },
    note: { at: [-6.6, -0.55], y: 1.0, label: 'Ler o registo da guarita', text: '«Turno da noite. O comando da grua continua a largar a carga sozinho: NÃO passar por baixo. O Sr. Kessel foi avisado e vai lá fumar na mesma.»' },
    rain: true,
    open: [
      { who: 'Controlo', text: 'Sete, o alvo é o do impermeável amarelo. Com esta chuva ninguém te ouve.', s: 5 },
      { who: 'Controlo', text: 'O manifesto é para queimar. Não percas tempo a ler.', s: 5 },
    ],
    after: [{ who: 'Controlo', text: 'Um a menos. Só falta quem manda. Sai daí.', s: 4 }],
    won: [
      'O navio ficou no porto. De manhã a polícia abriu os contentores com o país inteiro a ver.',
      'O manifesto dizia que a carga foi autorizada pela agência, a mesma que te dá os contratos. As iniciais: T. V.',
      'O coronel Brandt, dono do Corvo, recebe hoje uma visita na Casa da Encosta. Controlo quer o coronel morto antes do nascer do sol. Tu queres saber quem é a visita.',
    ],
  },
  {
    id: 'encosta', map: 'encosta', n: 3, title: 'Casa da Encosta', place: 'Moradia do coronel', when: '06:08, ao nascer do sol',
    brief: [
      'O coronel Ivo Brandt fundou o Corvo com homens que o exército já não queria. Vive no alto da encosta, rodeado por eles.',
      'Esta manhã tem uma visita da cidade. Controlo diz que a visita não interessa, que só o coronel conta.',
      'Tens o livro. Tens o manifesto. Falta-te uma voz. Se os ouvires juntos no escritório, ficas a saber quem é T. V. Depois disso, a decisão é tua.',
    ],
    targets: [{
      name: 'Coronel Ivo Brandt', model: 'brandt', safe: [-3.7, 16.9], brief: 'Farda branca, boina escura. Café na cozinha, depois vê o sol nascer à beira da piscina.',
      stops: [
        f(-10.9, 13.85, { face: N, act: 'drink', wait: 15, tag: 'cafe', say: 'O café é a única coisa que ainda faço com as minhas mãos.' }),
        f(2.15, 29.0, { face: W, act: 'back', wait: 18, tag: 'piscina', say: 'Olhem para isto. Comprei a serra só para ter este sol.' }),
        f(3.6, 9.7, { face: S, act: 'back', wait: 12, tag: 'musica', say: 'Silêncio. Esta parte é a melhor do disco.' }),
        f(7.3, 22.3, { face: E, act: 'back', wait: 24, tag: 'escritorio' }),
      ],
    }, {
      name: 'A visita', model: 'varela', safe: [11.2, 17.9], brief: 'Fato escuro, gravata. Ninguém sabe o nome. Não sai do escritório.',
      stops: [f(10.9, 19.9, { face: E, act: 'phone' }), f(10.6, 22.4, { face: E, act: 'back' }), f(6.0, 18.4, { face: S, act: 'read' }), f(9.0, 22.3, { face: W, act: 'back' })],
    }],
    chief: [f(-4.6, 11.0, { face: E }), f(4.8, 27.0, { face: N }), f(3.4, 12.8, { face: N }), f(0.0, 20.6, { face: N })],
    guards: [
      [f(-9.4, 1.2, { face: E, wait: 7 }), f(-2.0, 7.2, { face: S, wait: 5, say: 'A visita chegou de noite, sem escolta. Esquisito.' }), f(-6.2, 3.9, { wait: 3 })],
      [f(5.6, 1.4, { face: W, wait: 7 }), f(9.0, 3.9, { wait: 5 }), f(3.4, 7.2, { face: S, wait: 4 })],
      [f(-6.0, 9.4, { face: S, wait: 8, say: 'O quadro da luz é no arrumo do corredor. Se isto vai abaixo outra vez, vou eu lá.' }), f(-8.8, 13.0, { wait: 3 }), f(-3.6, 9.4, { face: E, wait: 5 })],
      [f(0, 15.2, { face: N, wait: 5 }), f(0, 22.8, { face: S, wait: 6, say: 'Quando ele está com a visita, ninguém entra no escritório.' })],
      [f(-10.6, 32.2, { face: E, wait: 7 }), f(5.8, 31.8, { face: W, wait: 5 }), f(11.0, 25.4, { face: S, wait: 5 })],
      [f(9.9, 10.6, { face: E, wait: 9 }), f(5.6, 14.6, { face: N, wait: 6 })],
    ],
    more: [[f(-13.0, 10.4, { face: S, wait: 8 }), f(-13.0, 21.8, { face: N, wait: 6 })], [f(-7.0, 17.0, { face: E, wait: 9 }), f(-7.6, 22.6, { face: N, wait: 6 })]],
    uniform: [[0x4a4a4e, 0x55555c], [0x3c3c40, 0x4c4c50], [0x505054, 0x48484c], [0x404046, 0x505058], [0x46464a, 0x4a4a50], [0x3e3e44, 0x58585e], [0x4c4c52, 0x44444a]],
    start: [-13, -1.4, 0], flee: [0, -1.3],
    exits: [{ at: [-13, -1.6], label: 'Sair pela porta de serviço' }, { at: [0, -1.6], label: 'Sair pelo portão' }],
    hides: [{ at: [-8.2, 16.1], label: 'no roupeiro' }, { at: [-2.85, 22.6], label: 'no armário' }, { at: [1.85, 15.5], label: 'no arrumo' }, { at: [-12.9, 28.5], label: 'na sebe' }],
    power: { at: [1.95, 14.6], y: 1.2, label: 'o quadro da casa' },
    items: [],
    cup: { at: [-10.55, 0.925, 14.5], model: 'cup', label: 'o café do coronel', tag: 'cafe' },
    poison: '1.65,16.25,0.55|Produto para a piscina',
    edge: { pit: [-7.7, 1.7, 26.6, 31, -1.3], tag: 'piscina', label: 'Empurrar para a piscina' },
    note: { at: [-2.0, 11.3], y: 1.1, label: 'Ler a agenda', text: '«06:10 café. 06:15 piscina, a sós. 06:20 disco. 06:25 escritório com o Dr. V. Não incomodar.»' },
    open: [
      { who: 'Controlo', text: 'Último contrato, Sete. Farda branca. Mais ninguém interessa, ouviste?', s: 5 },
      { who: 'Controlo', text: 'Hoje vou estar com pouca rede. Faz isto depressa.', s: 5 },
    ],
    talk: {
      tag: 'escritorio', near: 9, proof: 'gravacao',
      lines: [
        { who: 'Brandt', text: 'O teu homem limpou-me o contabilista e o despachante. Em duas noites.', s: 4 },
        { who: 'A visita', text: 'Limpou-nos, coronel. Sabiam demais sobre os dois.', s: 4 },
        { who: 'Brandt', text: 'E o Sete? Também sabe demais.', s: 3.5 },
        { who: 'A visita', text: 'O Sete faz o que Controlo lhe diz. E Controlo sou eu.', s: 4.5 },
      ],
    },
    after: [{ who: 'Controlo', text: 'Excelente trabalho. Vai para casa, Sete.', s: 4 }],
    won: [],
  },
];

/** How it all ends, by what was done in the house. */
export const ENDINGS: Record<string, { title: string; text: string[] }> = {
  ordem: { title: 'Ordem cumprida', text: ['O coronel morreu e o Corvo ficou sem dono. Durante uma semana.', 'Tomás Varela, da agência, ficou com os navios, os homens e as contas. Continuou a assinar «Controlo».', 'Na segunda-feira, a Unidade 8 recebeu um contrato. Na fotografia estás tu.'] },
  fio: { title: 'Fio cortado', text: ['O rádio ficou calado a meio da estrada. Nunca mais ninguém disse «Sete».', 'A agência deu Tomás Varela como desaparecido. O Corvo deu o coronel como doente. Ninguém procurou muito.', 'Ficaste com o livro, o manifesto e a gravação. Um dia alguém te vai perguntar por eles.'] },
  livro: { title: 'Livro aberto', text: ['Não morreu ninguém nessa manhã. Saíste da casa com o que te faltava: a voz de Controlo a dizer quem é.', 'O livro, o manifesto e a gravação saíram em todos os jornais no mesmo dia. O coronel foi preso de farda. Tomás Varela, no aeroporto.', 'No fim da notícia falavam de uma fonte sem nome. Só um número: 7.'] },
};

export interface Difficulty { id: string; name: string; about: string; acuity: number; damage: number; regen: number; escape: number; calm: number; more: boolean; marks: boolean; scan: boolean; ammo: number; skill: Skill }
export const LEVELS: Difficulty[] = [
  { id: 'recruta', name: 'Recruta', about: 'Os guardas demoram a reparar em ti, acertam pouco e ficam parados a disparar. O ecrã mostra objetivos e alvos.', acuity: 0.55, damage: 0.5, regen: 20, escape: 100, calm: 22, more: false, marks: true, scan: true, ammo: 1.35, skill: { react: 1.0, spread: 2.3, hide: 1.6, tactics: 0, frags: 0, run: 2.6 } },
  { id: 'operacional', name: 'Operacional', about: 'Usam cobertura, espreitam, dão a volta e atiram granadas se ficares no mesmo sítio. Podes varrer a zona com T.', acuity: 1, damage: 1, regen: 12, escape: 65, calm: 32, more: false, marks: false, scan: true, ammo: 1, skill: { react: 0.5, spread: 1.05, hide: 1.1, tactics: 1, frags: 0.5, run: 3.3 } },
  { id: 'fantasma', name: 'Fantasma', about: 'Mais guardas, rápidos, certeiros e a trabalhar em equipa. Sem ajudas no ecrã e a saúde não volta.', acuity: 1.4, damage: 1.35, regen: 0, escape: 40, calm: 45, more: true, marks: false, scan: false, ammo: 0.7, skill: { react: 0.27, spread: 0.86, hide: 0.75, tactics: 2, frags: 1, run: 3.9 } },
];

/** What guards shout and mutter. Every line is recorded in three voices. */
export const CHATTER = {
  huh: ['Ouviste isto? Vou ver.', 'Quem está aí?', 'Que barulho foi este?', 'Vou espreitar. Fica atento.'],
  who: ['Tu aí! De que turno és?', 'Não te conheço. Chega cá.', 'Espera. Quem és tu?'],
  contact: ['Contacto! Contacto!', 'Intruso! Ele está aqui!', 'É ele! Atirem!'],
  calm: ['Não era nada.', 'Falso alarme. Volto ao meu sítio.', 'Ratos, outra vez.'],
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
  power: ['A luz foi-se! Alguém que vá ver o quadro.'],
};
export type Bark = keyof typeof CHATTER;
/** Said by the target, whoever it is. */
export const TARGET_LINES = { contact: 'Socorro! Ele está aqui!', poison: 'O café… O que é que… Ar…', shove: 'Mas o que…' };
/** The handler reacts to what happens. */
export const CONTROL_LINES = {
  seen: 'Deram por ti. O alvo vai tentar fugir pela saída principal.',
  running: 'Ele vai sair! Não o deixes chegar à porta!',
  empty: 'Piso limpo. Volta à porta de entrada.',
};
/** Whose voice a name has. Guards share three, by number. */
export const VOICES: Record<string, string> = { Controlo: 'controlo', 'A visita': 'controlo', Nery: 'nery', Kessel: 'kessel', Brandt: 'brandt' };
/** Name of a recording: who says it, and what. */
export const reel = (voice: string, text: string) => `${voice}|${text}`;
