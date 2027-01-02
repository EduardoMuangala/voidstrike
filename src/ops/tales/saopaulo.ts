import * as cases from '../cases';
import type { Mission } from '../mission';
import type { MissionDef, Use } from '../missions';
import { nameBoard } from '../signs';
import type { Reply } from '../story';
import { hunt, pick, type Hunt } from './acao';
import { E, N, S, W, f, follow, lot, man, noted, out, plan, scatter, send, type Convoy } from './ajuda';

/**
 * São Paulo, the second of the season. A goldsmith has vanished, his apprentice hides among two hundred stalls and leaves marks on the pillars
 * for whoever can read them. Four men look for him too. Whoever finds him first has to get him out past them.
 */
const FOES = ['norte', 'sul', 'ronda1', 'ronda2', 'gelo', 'candimba'];
/** The pillars: six across, from the gallery to the fish; three deep, from the street to the lorries. */
const COLS = [-18, -10.8, -3.6, 3.6, 10.8, 18], ROWS: Record<string, number> = { A: -4, B: 3, C: 10 };
const pillar = (id: string): [number, number] => [COLS[Number(id[1]) - 1], ROWS[id[0]]];
/** The way of the marks, by lot. At a star the horn is broken, and points the wrong way on purpose. */
const WAYS = [['B1', 'B4', 'A4*', 'A2', 'C2'], ['B1', 'C1', 'C5*', 'B5', 'B6'], ['B1', 'A1*', 'A5', 'C5', 'C4'], ['B1', 'B3*', 'C3', 'C5', 'A5']];
const OF: Record<string, string> = { rua: 'a rua', cais: 'o cais', peixe: 'o peixe', ourives: 'os ourives' }, BACK: Record<string, string> = { rua: 'cais', cais: 'rua', peixe: 'ourives', ourives: 'peixe' };
/** Where he sleeps, by lot: the door, where he stands, what is drawn under the last mark. */
const DENS = [
  { name: 'Armazém da fuba', door: [-21.0, 17.6] as [number, number], at: [-23.6, 24.4] as [number, number], y: 1.2, sign: 'um saco atado', label: 'Bater à porta do armazém da fuba' },
  { name: 'Casa das máquinas', door: [31.6, 3.2] as [number, number], at: [31.2, 6.6] as [number, number], y: 1.2, sign: 'uma pedra de gelo a pingar', label: 'Bater à porta das máquinas' },
  { name: 'Carrinha avariada', door: [-10.8, 30.3] as [number, number], at: [-11.6, 30.6] as [number, number], y: 1.2, sign: 'uma roda furada', label: 'Bater na carrinha avariada' },
  { name: 'Sótão dos panos', door: [-15.1, -6.45] as [number, number], at: [-19.4, -6.4] as [number, number], y: 1.4, sign: 'uma escada e um novelo', label: 'Bater na escada do sótão' },
];
const den = (m: Mission) => DENS[lot(m)];
const GATE: [number, number] = [26, 30.4], SAFE: [number, number] = [23.6, 34.9];
/** How he walks to the gate from each of the places. */
const PATHS: [number, number][][] = [[[-21, 17.4], [-6, 17.2], [8, 22.4], [18.6, 29.6], GATE, SAFE], [[29.6, 3.2], [25.4, 3], [25.6, 15.2], [27.2, 22], GATE, SAFE], [[-7.6, 30.6], [6, 24.6], [17.4, 29.4], GATE, SAFE], [[-16.2, -3], [-20.6, 3], [-24.2, 3], [-24.2, 15.4], [-6, 17.2], [8, 22.4], [18.6, 29.6], GATE, SAFE]];
export const trek = (m: Mission): Convoy => ({ who: 'nando', from: lot(m) === 3 ? [-14.5, -5.4] : undefined, path: PATHS[lot(m)], back: lot(m) === 3 ? [-14.5, -5.4] : den(m).at, foes: FOES, near: m.done.has('foto') ? 5.5 : 8.5, cost: 120, seen: 'Um deles virou a cabeça. O Nando deu meia-volta e sumiu-se entre as bancas. Perdeste dois minutos. Tira esse homem dali primeiro.', safe: free });
/** He has not been found by anybody friendly for three weeks: the first thing he does is run. The round ends where it began. */
const RUNS: [number, number][][] = [[[-12, 17.2], [0, 17.4], [6, 23.4], [-4, 26.4], [-14, 21.6], [-20.4, 18]], [[25.4, 3], [25.6, 12], [16, 12], [3.4, 12], [-2, 16.8], [10, 17], [25, 15.4], [29.2, 3.6]], [[-7, 29], [6, 24.6], [12.4, 20.4], [2, 17], [-8, 17], [-13.4, 22.4], [-8, 28.6]], [[-14.4, -7.2], [0, -7.2], [9.6, -7.2], [16, -10], [4, -13], [-9.6, -12], [-14.6, -8.2]]];
const bolts = (m: Mission): Hunt => ({
  id: 'nando', who: 'nando', way: RUNS[lot(m)], speed: m.level.n > 1 ? 4.0 : 3.6, go: 'O Nando julga que és um deles, e fugiu! Apanha-o, antes que os outros o vejam.',
  got: (m) => { m.flag('achou:nando'); m.note('Agarraste-lhe o braço. Ele treme todo. Fala-lhe baixo.', 5); },
  lost: (m) => { m.flag('achou:nando'); m.note('Deu a volta e voltou ao mesmo sítio, sem fôlego. Desta vez já não consegue fugir.', 6); },
});
/** The photograph they show from stall to stall. Without it they have only heard what he looks like. */
const photo = (m: Mission, who: string) => pick(m, { who, flag: 'foto', label: 'Tirar-lhe a fotografia do bolso', run: (m) => { m.give('foto', 'Tens a fotografia do Nando. Sem ela, os homens do Candimba já só reconhecem o rapaz muito de perto.'); m.read('Fotografia do Nando', 'Um rapaz magro, de camisola verde, com um martelo pequeno na mão. No verso, à caneta: «50 mil. Vivo. C.»'); } });
const free = (m: Mission) => { m.flag('salvo'); scatter(m, FOES, [[34, -21], [-34, -21], [26, 33.4]], 'Os homens do Candimba olharam uns para os outros. Já não há ninguém para procurar.'); };
/** What the last mark says, in one line, so that nobody has to keep it in mind. */
const trail = (m: Mission) => {
  const way = WAYS[lot(m)], got = way.filter((_, i) => m.done.has('marca:' + i)).length;
  return got ? `Última marca, no pilar ${way[got - 1].slice(0, 2)}: ${mark(m, got - 1).replace(/^Dois chifres riscados a prego\. /, '')}` : 'Procura a primeira marca no pilar da fila do meio, o mais perto da galeria';
};
/** Looks at one of the pillars. */
const search = (id: string): Use => ({
  id: 'pilar_' + id, at: pillar(id), y: 1.5, reach: 1.5, label: `Procurar uma marca no pilar ${id}`, hold: 0.6, plain: true, when: (m) => m.story.act === 1 && m.done.has('sabe:marcas') && !m.done.has('achou:sitio'),
  run: (m) => {
    const way = WAYS[lot(m)], bare = way.map((q) => q.slice(0, 2)), i = bare.indexOf(id), got = bare.filter((_, k) => m.done.has('marca:' + k)).length;
    if (i >= 0 && i <= got) { m.flag('marca:' + i); m.read(`Marca no pilar ${id}`, mark(m, i)); if (i === way.length - 1) { m.flag('achou:sitio'); m.story.point([den(m).name]); } return; }
    m.flag('pilar:errado');
    m.note(['Só um cartaz velho e pastilha elástica.', 'Nada. Um coração com duas letras, já gasto.', 'Nada aqui. Relê a última marca.'][m.slip('pilar') % 3], 3.5);
    // whoever goes from pillar to pillar is looked at in the end
    const n = m.slip('pilares'), q = ['ronda1', 'ronda2'].map((k) => man(m, k)).find((g) => g?.alive && g.calm);
    if (n % 4 === 0 && q) { q.hear(m.where.clone(), false, m.world); m.note('Um dos homens já reparou em ti, de pilar em pilar.', 5); }
  },
});
function mark(m: Mission, i: number) {
  const way = WAYS[lot(m)], here = way[i], next = way[i + 1];
  if (!next) return `Dois chifres, metidos num círculo. O círculo quer dizer «é aqui perto». Por baixo, ${den(m).sign}.`;
  const [x0, z0] = pillar(here), [x1, z1] = pillar(next), dx = Math.round((x1 - x0) / 7.2), dz = Math.round((z1 - z0) / 7), to = dx > 0 ? 'peixe' : dx < 0 ? 'ourives' : dz > 0 ? 'cais' : 'rua', broken = here.endsWith('*'), n = Math.abs(dx || dz);
  return `Dois chifres riscados a prego. O comprido aponta para ${OF[broken ? BACK[to] : to]}.${broken ? ' Mas está partido a meio.' : ''} Por baixo, ${['', 'um ponto', 'dois pontos', 'três pontos', 'quatro pontos', 'cinco pontos'][n]}.`;
}
const asks = (more: Reply[]): Reply[] => [...more, { text: 'Um rapaz magro, de camisola verde. Viu-o?', go: 'rapaz', once: true }, { text: 'Bom negócio, mãe.' }];

export const SAOPAULO: MissionDef = {
  id: 'saopaulo', map: 'saopaulo', n: 2, province: 'Luanda', bairro: 'São Paulo', title: 'Dois chifres', place: 'Mercado do São Paulo, Luanda', when: 'Segunda-feira, 07:50',
  brief: [
    'O Mestre Firmino, ourives, tem banca na galeria do mercado do São Paulo há quarenta anos. Há três semanas que está fechada. Diz «Volto já», e tem pó.',
    'O aprendiz dele, o Nando, viu alguma coisa. Desde essa noite dorme no mercado, cada vez num sítio, e não fala com ninguém. Quatro homens andam de banca em banca com a fotografia dele.',
    'Encontra o Nando antes deles, traz o caderno do Mestre, e tira o rapaz dali. Este mercado tem dois portões, e em cada um está um homem.',
  ],
  intro: {
    story: [
      'A caixinha da Dona Luzia tem dois nomes gravados: Firmino e Abel, São Paulo. O Abel morreu. O Mestre Firmino ainda trabalha, na galeria dos ourives do mercado. Ou trabalhava: há três semanas que ninguém o vê.',
      'Ficou o aprendiz, o Nando, de dezanove anos. Viu quem levou o Mestre, e percebeu que também o queriam a ele. Escondeu-se onde se esconde quem não tem para onde ir: no meio de duzentas bancas.',
      'Ele não confia em ninguém. Mas aprendeu com o Mestre a marcar o ouro, e deixa a mesma marca pelos pilares, para quem a souber ler.',
    ],
    you: 'Trazes no bolso o punção do Mestre. É a única coisa neste mercado que prova que vens por bem.',
    goal: 'Encontra o Nando, abre a gaveta do Mestre, e leva o rapaz até ao candongueiro do Nelo, do outro lado do portão de carga.',
    lead: 'Estás em frente ao mercado. A galeria dos ourives é a do lado direito da nave, virada para o sol.',
  },
  limit: { min: [65, 52, 40], by: 'O mercado está quase a abrir', why: 'Às nove abrem os portões todos, entra a cidade inteira, e quem anda à caça do Nando deixa de precisar de ter cuidado.', late: 'Às nove tocou o sino, e o mercado encheu-se. Meia hora depois, os quatro homens saíram pelo portão de carga. Já não eram quatro. Eram cinco.' },
  mercy: { goal: 'Põe o Nando a salvo, com o caderno do Mestre', done: (m) => m.done.has('salvo') && m.has.has('caderno') && m.done.has('nando:contou'), seen: 'É ele: o Candimba' },
  suits: {
    rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] },
    carregador: { name: 'Carregador', sleeve: [0.32, 0.72, 1.25] },
    candimba: { name: 'Homem do Candimba', sleeve: [0.42, 0.43, 0.47] },
  },
  own: 'rua', quiet: true, money: 7000,
  zones: [
    { name: 'Oficina do Mestre', box: [-34.1, -28.7, 0.8, 5.2], suits: [] },
    { name: 'Traseiras da galeria', box: [-36.4, -34.1, -20, 14.4], suits: [] },
    { name: 'Casa do gelo', box: [28, 36.2, -4, 8.1], suits: ['carregador', 'gelo'] },
    { name: 'Armazém da fuba', box: [-26.1, -16, 18.6, 26.7], suits: ['carregador'] },
    { name: 'Cais de carga', box: [-26, 36.2, 14.4, 32], suits: ['carregador', 'candimba'] },
    { name: 'Galeria dos ourives', box: [-34.1, -24.8, -8.3, 14.4] },
    { name: 'Nave do mercado', box: [-22.3, 22.3, -8.3, 14.4] },
    { name: 'Rampa do peixe', box: [22.3, 28, -8.3, 14.4] },
    { name: 'Largo do mercado', box: [-36.4, 36.4, -21.6, -8.2] },
    { name: 'Rua de trás', box: [-60, 60, 32, 42] },
    { name: 'Avenida', box: [-100, 100, -100, 100] },
  ],
  people: [
    { id: 'candimba', role: 'target', model: 'candimba', suit: 'candimba', voice: 'g3', name: 'Candimba', safe: [-26, -17], brief: 'Camisa verde de flores, corrente, barriga de quem espera sentado. Faz as contas da procura à mesa da sopa.',
      stops: [f(-22.9, -12.72, { face: N, act: 'sit', also: 'drink', wait: 48, tag: 'sopa', say: 'Cinquenta mil a quem me disser onde dorme o rapaz. Cinquenta mil, e nem perguntamos o nome.' }), f(-26.6, -15.6, { face: E, act: 'phone', wait: 26, say: 'Ainda não, chefe. Mas daqui ele não sai. Tenho gente nos dois portões.' }), f(-12.6, -9.8, { face: N, act: 'cross', wait: 20 })] },
    { id: 'norte', role: 'guard', model: 'capanga2', suit: 'candimba', voice: 'g2', gun: 'pistola', size: 1.04, stops: [f(24.2, 29.8, { face: S, act: 'cross', wait: 34, say: 'Aqui ninguém passa sem eu ver a cara. Nem dentro de um saco.' }), f(27.6, 27.4, { face: E, act: 'back', wait: 14 })] },
    { id: 'sul', role: 'guard', model: 'capanga', suit: 'candimba', voice: 'g1', gun: 'pistola', stops: [f(0.4, -10.8, { face: N, act: 'cross', wait: 36 }), f(5.4, -12.0, { face: N, act: 'phone', wait: 15 })] },
    { id: 'ronda1', role: 'guard', model: 'capanga', suit: 'candimba', voice: 'g3', gun: 'pistola', size: 0.98, stops: [f(-14.4, -5.9, { face: N, wait: 9 }), f(1.2, -5.9, { face: N, act: 'read', wait: 12, say: 'Ó mãe, viu este rapaz? Tem cara de quem não come há dias.' }), f(16.2, -5.6, { face: 0.4, wait: 8 }), f(15.2, 11.8, { face: S, wait: 9 }), f(-14.6, 11.9, { face: S, act: 'read', wait: 11 })] },
    { id: 'ronda2', role: 'guard', model: 'capanga2', suit: 'candimba', voice: 'g2', gun: 'pistola', stops: [f(-26.4, -5.4, { face: E, act: 'back', wait: 12 }), f(-26.4, 9.8, { face: E, wait: 9, say: 'O chaveiro disse que o ouviu tossir. Eu não ouço nada.' }), f(-8.0, 16.8, { face: N, act: 'back', wait: 10 }), f(5.6, 16.8, { face: N, act: 'phone', wait: 12 })] },
    { id: 'gelo', role: 'guard', model: 'capanga', suit: 'candimba', voice: 'g1', gun: 'pistola', hard: true, stops: [f(25.4, 5.6, { face: E, act: 'cross', wait: 20 }), f(25.6, 17.8, { face: E, act: 'phone', wait: 14 })] },
    { id: 'tobias', role: 'civil', model: 'relojoeiro', suit: 'oficio', voice: 't1', name: 'Tobias', safe: [-32.6, -2.6], stops: [f(-29.9, -2.2, { face: W, act: 'work', wait: 70 })] },
    { id: 'pena', role: 'civil', model: 'prata', suit: 'oficio', voice: 't2', name: 'Senhor Pena', safe: [-28, 12], stops: [f(-28.2, 7.4, { face: W, act: 'cross', wait: 60, say: 'Eu cá não vi nada. Mas por cinquenta mil, até via.' })] },
    { id: 'chica', role: 'civil', model: 'cozinheira', suit: 'banca', voice: 'f1', name: 'Dona Chica', size: 0.94, safe: [3, 5], stops: [f(0.2, 0.62, { face: S, act: 'work', wait: 70 })] },
    { id: 'bela', role: 'civil', model: 'peixeira', suit: 'banca', voice: 'f1', name: 'Dona Bela', size: 0.95, safe: [17, 5], stops: [f(14.6, 0.62, { face: S, act: 'work', wait: 70, say: 'Carapau de Cacuaco! Ainda abre a boca!' })] },
    { id: 'rosa', role: 'civil', model: 'convidada2', suit: 'banca', voice: 'f1', name: 'Dona Rosa', size: 0.94, safe: [-17, 5], stops: [f(-14.2, 0.62, { face: S, act: 'work', wait: 70 })] },
    { id: 'teresa', role: 'civil', model: 'empregada', suit: 'banca', voice: 'f1', name: 'Mãe Teresa', size: 0.94, safe: [-26, -18], stops: [f(-21.1, -15.7, { face: N, act: 'work', wait: 70 })] },
    { id: 'zito', role: 'civil', model: 'engraxador', suit: 'oficio', voice: 't2', name: 'Zito', safe: [26, -16], stops: [f(21.6, -13.7, { face: N, act: 'cross', wait: 70 })] },
    { id: 'amadeu', role: 'civil', model: 'porteiro', suit: 'mercado', voice: 't1', name: 'Senhor Amadeu', safe: [2, 12], stops: [f(4.9, 11.0, { face: S, act: 'back', wait: 50 }), f(3.0, 8.2, { face: S, act: 'cross', wait: 16 })] },
    { id: 'nelo', role: 'civil', model: 'operario2', suit: 'candongueiro', voice: 't2', name: 'Nelo', safe: [14, 36], stops: [f(24.6, 35.6, { face: S, act: 'phone', wait: 70 })] },
    { id: 'nando', role: 'civil', model: 'nando', suit: 'aprendiz', voice: 't2', name: 'Nando', from: 2, size: 0.97, stops: [f(-23.6, 24.4, { face: S, act: 'cross', wait: 9999 })] },
    { id: 'carga1', role: 'civil', model: 'carregador', suit: 'carregador', voice: 't1', safe: [8, 20], stops: [f(18.2, 22.6, { face: W, act: 'work', wait: 10 }), f(1.0, 16.4, { face: S, act: 'carry', wait: 6 }), f(-18.6, 11.6, { face: W, act: 'carry', wait: 7 })] },
    { id: 'carga2', role: 'civil', model: 'carregador', suit: 'carregador', voice: 't2', size: 1.03, safe: [8, 21], stops: [f(6.6, 25.4, { face: 2.6, act: 'back', wait: 16 }), f(17.8, 25.6, { face: W, act: 'work', wait: 10 }), f(23.8, 7.4, { face: S, act: 'carry', wait: 7 })] },
    { id: 'compra1', role: 'civil', model: 'ines', suit: 'cliente', voice: 'f1', size: 0.94, safe: [0, -16], stops: [f(-7.4, -2.0, { face: N, act: 'talk', wait: 20 }), f(7.4, -2.0, { face: N, act: 'talk', wait: 20 }), f(11.4, -11.6, { face: S, wait: 12 })] },
    { id: 'compra2', role: 'civil', model: 'jardineiro', suit: 'cliente', voice: 't1', safe: [4, -16], stops: [f(7.0, 8.1, { face: S, act: 'cross', wait: 22 }), f(-6.6, 8.1, { face: S, act: 'talk', wait: 18 })] },
    { id: 'compra3', role: 'civil', model: 'sandra', suit: 'cliente', voice: 'f1', size: 0.95, safe: [-4, -16], stops: [f(-12.6, -11.8, { face: S, act: 'talk', wait: 22 }), f(-26.0, 1.4, { face: E, wait: 12 }), f(-7.6, -10.6, { face: S, act: 'phone', wait: 14 })] },
    { id: 'compra4', role: 'civil', model: 'bruno', suit: 'cliente', voice: 't2', safe: [8, -17], stops: [f(-22.0, -10.88, { face: S, act: 'sit', also: 'drink', wait: 999 })] },
    { id: 'espera', role: 'civil', model: 'estivador', suit: 'cliente', voice: 't1', safe: [10, -18], stops: [f(9.0, -20.6, { face: S, act: 'phone', wait: 60 })] },
  ],
  start: [-2.4, -18.8, 0.12], flee: [-14, -26],
  exits: [{ at: [23.2, 34.4], label: 'Subir para o candongueiro do Nelo' }],
  hides: [{ at: [30.8, 18.5], label: 'no contentor do lixo' }, { at: [-14.6, 30.4], label: 'atrás das caixas' }, { at: [35.2, -2.6], label: 'atrás das arcas do gelo' }, { at: [-35.4, 8], label: 'nas traseiras da galeria' }],
  power: { at: [35.4, 1.2], y: 1.5, label: 'a máquina do gelo', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'caderno', model: 'ledger', inside: 'gaveta', at: [-31.8, 4.4], y: 0.9, turn: 0.4, need: true, label: 'Levar o caderno do Mestre', name: 'Caderno do Mestre Firmino', look: 'Quarenta anos de encomendas, com uma letra de relojoeiro. A última, sem nome: «Molde em gesso, taça com dois chifres. Recusei.» Por baixo, no dia seguinte: «Voltaram. Recusei outra vez.»', goal: 'Leva o caderno que está na gaveta do Mestre' },
  ],
  goods: {
    puncao: { name: 'Caixinha do punção', look: 'Madeira escura, com dois chifres gravados na tampa. Por baixo, a navalha: «Firmino e Abel, São Paulo».' },
    chave: { name: 'Chave da banca do Mestre', look: 'O Tobias guardava-a dentro de um relógio parado. Abre a grade da frente e a porta de trás.' },
    cartao_gaveta: { name: 'Cartão da gaveta', look: 'Um cartão pequeno, com dois chifres riscados à mão. É só encostá-lo à gaveta do Mestre.' },
    foto: { name: 'Fotografia do Nando', look: 'Um rapaz magro, de camisola verde. No verso: «50 mil. Vivo. C.»' },
    guiafuba: { name: 'Guia da fuba', look: '«Seis sacas de fuba, para o Nelo.» Com o carimbo do mercado, e uma nódoa de dendém.' },
    trouxa: { name: 'Uma trouxa de panos', look: 'Grande que chegue para tapar uma cara. À cabeça, ninguém olha para quem vai por baixo.' },
  },
  uses: [
    { id: 'papel', at: [-28.5, 3.6], y: 1.5, reach: 1.9, label: 'Ver a banca fechada', hold: 0.5, plain: true, mark: 'Banca do Mestre Firmino', run: (m) => m.read('Banca do Mestre Firmino', 'Um papel na grade: «Volto já.» O pó por cima tem três semanas. E no ferro, riscada a prego, uma marca com dois chifres. O comprido aponta para a nave. Por baixo, um ponto.') },
    ...Object.keys(ROWS).flatMap((r) => COLS.map((_, i) => search(r + (i + 1)))),
    ...DENS.map((d, i): Use => ({ id: 'bate' + i, at: d.door, y: d.y, reach: 2, label: d.label, hold: 0.5, plain: true, mark: d.name, when: (m) => m.story.act === 1 && m.done.has('achou:sitio'), run: (m) => { if (lot(m) !== i) { m.note('Ninguém responde. Não era este o desenho.', 4); return; } const g = man(m, 'nando'), at = RUNS[i][0]; g?.enter(true, m.s.level); g?.place(m.s.level, [f((d.door[0] + at[0]) / 2, (d.door[1] + at[1]) / 2)]); m.flag('bateu'); m.s.snd.locker(); } })),
    { id: 'foto_mestre', at: [-32.0, 1.2], y: 1.75, reach: 1.9, label: 'Ver atrás da fotografia', hold: 1.0, plain: true, once: true, mark: 'Fotografia na parede', when: (m) => !m.has.has('cartao_gaveta') && !m.done.has('gaveta'), run: (m) => m.give('cartao_gaveta', 'Atrás da moldura estava um cartão, colado com fita. É o da gaveta do Mestre.') },
    { id: 'farda', at: [-16.9, 24.9], y: 1.4, reach: 1.7, key: 'X', label: 'Vestir o colete de carregador', hold: 1.6, once: true, mark: 'Colete de carregador', when: (m) => m.done.has('sabe:colete') || plan(m, 'sacas'), run: (m) => m.wear('carregador') },
    { id: 'sino', at: [3.6, 8.7], y: 1.7, reach: 1.9, label: 'Tocar o sino, três vezes', hold: 1.1, once: true, mark: 'Sino do fiscal', when: (m) => plan(m, 'fiscal') && m.story.act === 3 && m.done.has('corda'), run: ring },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)) }),
  carriers: [{ who: 'pena', item: 'cartao_gaveta', label: 'Tirar-lhe o cartão do bolso', got: 'Tens o cartão que o Senhor Pena guardou para ele. Quem faz fechaduras fica sempre com uma cópia.', when: (m) => m.done.has('nando:confia') }],
  locks: [
    { id: 'gaveta', at: [-31.6, 4.0], y: 0.9, reach: 1.9, plain: true, label: 'Abrir a gaveta do Mestre', mark: 'Gaveta do Mestre', case: cases.saopaulo, card: 'cartao_gaveta', shut: 'A gaveta só abre com um cartão. O do Mestre há de estar por aqui, escondido.' },
  ],
  signs: [
    { at: [0, 5.2, -8.42], turn: S, size: [7.4, 1.1], look: 'pintado', ink: '#17406b', text: ['MERCADO DO SÃO PAULO'] },
    ...['A', 'B', 'C'].flatMap((r) => COLS.map((x, i) => ({ at: [x, 2.35, ROWS[r] - 0.245] as [number, number, number], turn: S, size: [0.34, 0.26] as [number, number], look: 'pintado' as const, ink: '#17406b', px: 110, text: [`${r}${i + 1}`] }))),
    nameBoard([-28.7, 2.62, -5.8], 90, 3.2, ['SAPATEIRO'], '#efe9da', '#17406b', 'oficina'), nameBoard([-28.7, 2.62, -1.4], 90, 3.2, ['TOBIAS, RELOJOEIRO'], '#17406b', '#ffe08a', 'loja'), nameBoard([-28.7, 2.62, 3.0], 90, 3.2, ['MESTRE FIRMINO, OURIVES'], '#5a2f12', '#ffe08a', 'cofre'), nameBoard([-28.7, 2.62, 7.4], 90, 3.2, ['CHAVES PENA'], '#efe9da', '#7a1f16', 'porta'), nameBoard([-28.7, 2.62, 11.8], 90, 3.2, ['ALFAIATE'], '#2b6b4f', '#fff3da', 'roupa'),
    { at: [-28.74, 1.55, 3.55], turn: W, size: [0.26, 0.20], look: 'papel', text: ['Volto já.'], reach: 0.1 },
    { at: [-28.72, 1.6, 9.85], turn: W, size: [0.62, 0.78], look: 'papel', text: ['OURO DE LEI', '9 quilates ... 375', '14 quilates ... 585', '18 quilates ... 750', '19,2 (português) ... 800'] },
    { at: [-32.0, 1.75, 0.98], turn: N, size: [0.30, 0.24], look: 'quadro', text: (s) => ['A PRIMEIRA E A MELHOR', cases.PECA[Number(s.vez)][0]], note: (s) => ({ title: 'Fotografia na oficina do Mestre', text: `O Mestre, novo, a segurar ${cases.PECA[Number(s.vez)][0]}. Por trás, à mão: «A minha preferida. ${cases.PECA[Number(s.vez)][1]}.»` }) },
    { at: [3.35, 2.35, 9.75], turn: S, size: [0.42, 0.5], look: 'papel', text: ['SINO', '1: abre', '2: fecha', '3: FISCAL'], note: { title: 'Papel ao pé do sino', text: 'Um toque, o mercado abre. Dois, fecha. Três toques querem dizer que vem aí o fiscal, e quem não tem licença pega nas coisas e corre.' } },
  ],
  life: { lanes: [
    { model: 'candongueiro', path: [[92, -58], [86, -27.9], [-4, -27.9], [-9, -26.9], [-17, -26.9], [-22, -27.9], [-86, -27.9], [-92, -58]], speed: 8, n: 2 }, { model: 'jipe', path: [[92, -58], [86, -27.9], [-4, -27.9], [-9, -26.9], [-17, -26.9], [-22, -27.9], [-86, -27.9], [-92, -58]], speed: 10, n: 1 },
    { model: 'candongueiro', path: [[-92, -58], [-86, -24.4], [-4, -24.4], [6, -25.2], [22, -25.2], [86, -24.8], [92, -58]], speed: 7.5, n: 2 }, { model: 'autocarro', path: [[-92, -58], [-86, -24.4], [-4, -24.4], [6, -25.2], [22, -25.2], [86, -24.8], [92, -58]], speed: 7, n: 1 },
    { model: 'mota_gente', path: [[92, -58], [86, -28.1], [-86, -28.1], [-92, -58]], speed: 9.5, n: 2 }, { model: 'turismo', path: [[92, -58], [86, -27.9], [-4, -27.9], [-9, -26.9], [-17, -26.9], [-22, -27.9], [-86, -27.9], [-92, -58]], speed: 9, n: 1 },
    { model: 'mota_gente', path: [[-92, -58], [-86, -24.4], [-4, -24.4], [6, -25.2], [22, -25.2], [86, -24.8], [92, -58]], speed: 9, n: 1 }, { model: 'turismo', path: [[-92, -58], [-86, -24.4], [-4, -24.4], [6, -25.2], [22, -25.2], [86, -24.8], [92, -58]], speed: 8.5, n: 1 },
  ] },
  climbs: [{ at: [-15.2, -6.45], top: [-16.4, 2.94, -6.45], foot: [-14.9, 0.12, -6.45], down: 'Descer do sótão', up: 'Subir ao sótão dos panos' }],
  trails: [{ name: 'Pelas traseiras da galeria', path: [[-35.3, -19], [-35.3, 0], [-35.3, 13]] }],
  places: [
    { name: 'Galeria dos ourives', at: [-26.6, 3], icon: 'cofre' }, { name: 'Banca do Mestre Firmino', at: [-28.2, 3.6], icon: 'cofre', after: 'sitio:Banca do Mestre Firmino' }, { name: 'Sopa da Mãe Teresa', at: [-21.2, -13.4], icon: 'bar' }, { name: 'Engraxador', at: [21.6, -14.4], icon: 'pessoa' }, { name: 'Fuba da Dona Chica', at: [0, -1.8], icon: 'loja' }, { name: 'Panos da Dona Rosa', at: [-14.4, -1.8], icon: 'roupa' }, { name: 'Peixe da Dona Bela', at: [14.4, -1.8], icon: 'loja' }, { name: 'Sino do fiscal', at: [3.6, 8.4], icon: 'trabalho' }, { name: 'Portão de carga', at: [26, 30.8], icon: 'porta' }, { name: 'Candongueiro do Nelo', at: [22.4, 34.6], icon: 'camiao', after: 'sitio:Candongueiro do Nelo' },
    ...DENS.map((d) => ({ name: d.name, at: d.door, icon: 'porta' as const, after: 'sitio:' + d.name })),
  ],
  jobs: [
    { id: 'fuba', kind: 'haul', from: [-21.0, 17.4], to: [-1.8, 0.8], n: 4, pay: 4500, what: 'sacas de fuba', model: 'saca', arms: 1, cart: [-18.8, 16.9, 1.2] },
    ...DENS.map((d, i) => ({ id: 'leva' + i, kind: 'haul' as const, from: (i === 1 ? [29.4, 3.0] : i === 3 ? [-14.4, -7.4] : d.door) as [number, number], to: [21.0, 28.6] as [number, number], n: 6, pay: 0, what: 'sacas', model: 'saca', arms: 1, cart: (i === 1 ? [27.2, 4.4, 0] : i === 3 ? [-12.8, -6.6, 0] : [d.door[0] + 2, d.door[1] - 0.8, 1.2]) as [number, number, number], done: loaded })),
  ],
  acts: [
    { title: 'Volto já', about: 'A banca do Mestre Firmino está fechada há três semanas. Vai à galeria dos ourives, e descobre o que é feito do aprendiz.',
      set: (m, again) => { if (!again) m.has.add('puncao'); },
      open: [{ who: 'Imbondeiro', text: 'São Paulo. O dono dessa caixinha tinha aí uma banca.', s: 4 }, { who: 'Imbondeiro', text: 'Não és o único à procura. Pergunta pouco, e a pouca gente.', s: 4.5 }],
      tasks: [
        { id: 'papel', text: 'Vai à galeria e vê a banca do Mestre Firmino', at: 'papel', done: (m) => m.done.has('papel') || m.done.has('sabe:marcas'), hints: ['A galeria dos ourives fica ao lado da nave, do lado do sol. A banca do Mestre Firmino é a que tem o papel «Volto já» na grade.'] },
        { id: 'tobias', text: 'Mostra a caixinha ao Tobias, o relojoeiro. Ao Senhor Pena, nem uma palavra', at: 'tobias', when: (m) => m.done.has('papel'), done: (m) => m.done.has('sabe:marcas'), hints: ['O Tobias, o relojoeiro, trabalha mesmo ao lado da banca do Mestre. Mostra-lhe a caixinha com os dois chifres, e ele fala.', 'Não digas nada ao Senhor Pena, o das chaves. Esse trabalha para o Candimba.'] },
      ] },
    { title: 'Dois chifres', about: 'O Nando deixa marcas nos pilares. O chifre comprido diz para onde, os pontos dizem quantos pilares, e um chifre partido quer dizer ao contrário. Segue-as.',
      open: [{ who: 'Imbondeiro', text: 'Um rapaz que deixa sinais quer ser encontrado. Mas só por quem os entende.', s: 5 }],
      tasks: [
        { id: 'marcas', text: 'Segue as marcas de pilar em pilar', say: (m) => trail(m), mark: 'Última marca', at: (m) => pillar(WAYS[lot(m)].slice(0, Math.max(1, WAYS[lot(m)].filter((_, i) => m.done.has('marca:' + i)).length)).at(-1)!.slice(0, 2)), done: (m) => m.done.has('achou:sitio'), hints: ['Começa no pilar da fila do meio, o mais perto da galeria. O chifre comprido aponta para onde vais, e cada ponto é um pilar.', 'Cada pilar tem uma letra e um número. As letras vão da rua para o cais, de A a C. Os números vão dos ourives para o peixe, de um a seis.', 'Se o chifre comprido estiver partido, vai para o lado contrário. Os pontos contam-se da mesma maneira.'] },
        { id: 'foto', text: 'Tira a fotografia do bolso de um dos homens da ronda, sem ele dar por isso', at: 'ronda1', extra: true, done: (m) => m.done.has('foto'), hints: ['Um dos homens do Candimba anda na nave com a fotografia do Nando no bolso de trás. Quando ele parar, chega-te por trás e tira-lha.'] },
        { id: 'bate', text: 'Vai ao sítio que a última marca mostra', at: (m) => DENS[lot(m)].door, when: (m) => m.done.has('achou:sitio'), done: (m) => m.done.has('bateu') || m.done.has('achou:nando'), hints: ['O desenho da última marca diz onde ele dorme: o saco é o armazém da fuba, o gelo é a casa das máquinas, a roda é a carrinha avariada, e o novelo é o sótão dos panos.'] },
        { id: 'corre', text: 'Corre atrás do Nando, e agarra-lhe o braço', at: 'nando', when: (m) => m.done.has('bateu'), done: (m) => m.done.has('achou:nando'), hints: ['O Nando assustou-se e fugiu. Corre atrás dele e agarra-lhe o braço. Ele dá a volta e regressa sempre ao mesmo sítio.'] },
      ],
      hands: (m) => [photo(m, 'ronda1'), photo(m, 'ronda2')],
      tick: (m) => { if (m.done.has('bateu')) hunt(m, bolts(m)); } },
    { title: 'O aprendiz', about: 'Encontraste o Nando. Ganha-lhe a confiança, abre a gaveta do Mestre, e escolhe como é que o tiras daqui.',
      set: (m) => { const g = man(m, 'nando'), d = den(m); if (g) { g.enter(true, m.s.level); g.place(m.s.level, [f(d.at[0], d.at[1], { face: Math.atan2(d.door[0] - d.at[0], d.door[1] - d.at[1]), act: 'cross', wait: 9999 })]); } m.free.add('Armazém da fuba'); m.free.add('Casa do gelo'); },
      open: [{ who: 'Imbondeiro', text: 'Encontraste-o? Bem. Agora faz com que ele acredite em ti.', s: 4.5 }],
      plans: { must: true, ask: 'Do outro lado do portão de carga está o candongueiro do Nelo. Entre o Nando e o portão estão os homens do Candimba. Como é que passam?', list: [
        { id: 'sacas', way: 0, name: 'Numa carrada de fuba', about: 'Seis sacas no carrinho, e uma delas respira. Com colete de carregador e uma guia carimbada, o homem do portão nem levanta os olhos.', cost: 'Um colete, uma guia, e boas costas', known: (m) => m.done.has('sabe:guia') },
        { id: 'olhos', way: 1, name: 'Dar-lhes que fazer', about: 'O do portão tem os sapatos sujos, e o da ronda não come desde ontem. O Zito engraxa, a Mãe Teresa serve, e enquanto eles olham para baixo, o Nando passa.', cost: 'Dois favores pagos', known: (m) => m.done.has('sabe:sapatos') && m.done.has('sabe:fome') },
        { id: 'fiscal', way: 2, name: 'Gritar que vem o fiscal', about: 'Três toques no sino, e metade do mercado corre para o portão de carga com a trouxa à cabeça. Ninguém consegue ver trinta caras ao mesmo tempo.', cost: 'Uma trouxa, e a corda do sino', known: (m) => noted(m, 'Papel ao pé do sino') || m.done.has('sabe:sino') },
        { id: 'calada', way: 3, name: 'Limpar o caminho', about: 'O do portão e o da ronda do cais. Um de cada vez, sem ninguém ouvir. Depois o Nando só tem de andar.', cost: 'Sangue-frio', known: () => true },
      ] },
      tasks: [
        { id: 'nando', text: 'Prova ao Nando que vens por bem', at: 'nando', done: (m) => m.done.has('nando:confia'), hints: ['Abre a mochila e vê a caixinha por baixo. É isso que ele te vai perguntar.', 'Por baixo da caixinha está escrito: Firmino e Abel, São Paulo. É essa a resposta.'] },
        { id: 'chave', text: 'Pede ao Tobias a chave da banca do Mestre', at: 'tobias', when: (m) => m.done.has('nando:confia'), done: (m) => m.has.has('chave') || m.has.has('caderno'), hints: ['A chave da banca está com o Tobias, dentro do relógio parado. Diz-lhe que precisas de entrar na banca, e ele dá-ta.'] },
        { id: 'gaveta', text: 'Abre a gaveta do Mestre, na banca dele', then: ['gaveta', 'Leva o caderno do Mestre, que está na gaveta'], at: (m) => (m.done.has('gaveta') ? 'caderno' : 'gaveta'), lock: 'gaveta', when: (m) => m.done.has('nando:confia'), done: (m) => m.has.has('caderno'), hints: ['A chave da banca está com o Tobias, dentro do relógio parado. Pede-lha, e entra pelas traseiras.', 'A gaveta abre com um cartão. O do Mestre está atrás da fotografia, na parede da oficina dele.', 'Se preferires, o Senhor Pena, das chaves, anda com uma cópia no bolso. Tira-lha por trás.'] },
        { id: 'colete', plan: 'sacas', text: 'Arranja um colete de carregador', at: 'farda', done: (m) => m.suit === 'carregador', hints: ['Há um colete de carregador pendurado no armazém da fuba, do lado do cais. Veste-o.'] },
        { id: 'guia', plan: 'sacas', text: 'Pede uma guia de fuba à Dona Chica', then: ['trabalho:fuba', 'Pede a guia à Dona Chica, que a fuba já lá está'], at: 'chica', done: (m) => m.has.has('guiafuba'), hints: ['A Dona Chica, da fuba, passa-te a guia por três mil e quinhentos, ou de graça se lhe levares quatro sacas.'] },
        { id: 'zito', plan: 'olhos', text: 'Combina com o Zito, o engraxador', at: 'zito', done: (m) => m.done.has('conta:zito'), hints: ['O Zito engraxa sapatos no largo do mercado. Por mil e quinhentos, ele entretém o homem do portão de carga.'] },
        { id: 'teresa', plan: 'olhos', text: 'Combina com a Mãe Teresa', at: 'teresa', done: (m) => m.done.has('conta:teresa'), hints: ['A Mãe Teresa vende sopa no largo. Diz-lhe que é pelo Nando, e ela leva uma tigela ao homem que ronda o cais.'] },
        { id: 'trouxa', plan: 'fiscal', text: 'Compra uma trouxa de panos à Dona Rosa', at: 'rosa', done: (m) => m.has.has('trouxa'), hints: ['A Dona Rosa vende panos na nave. Compra-lhe uma trouxa grande, para levares à cabeça.'] },
        { id: 'corda', plan: 'fiscal', text: 'Convence o Senhor Amadeu a largar a corda do sino', at: 'amadeu', done: (m) => m.done.has('corda'), hints: ['O Senhor Amadeu manda no sino e no cais. Diz-lhe que há um camião atravessado, e ele larga a corda.'] },
        { id: 'k_norte', plan: 'calada', text: 'Põe a dormir o homem do portão de carga', mark: 'Homem do portão', at: 'norte', done: (m) => out(m, 'norte'), hints: ['O homem do portão de carga vai de vez em quando até ao camião, e fica de costas. É aí que o apanhas.'] },
        { id: 'k_ronda', plan: 'calada', text: 'Põe a dormir o homem que ronda o cais', mark: 'Homem da ronda', at: 'ronda2', done: (m) => out(m, 'ronda2'), hints: ['O homem da ronda passa sempre pela galeria, onde quase não há ninguém. Espera por ele aí.'] },
      ] },
    { title: 'O portão de carga', about: 'Está tudo pronto. Leva o Nando até ao candongueiro do Nelo, sem que nenhum deles lhe veja a cara.',
      open: [{ who: 'Imbondeiro', text: 'O candongueiro está à espera, com o motor ligado. É agora.', s: 4 }],
      set: (m) => { m.story.point(['Candongueiro do Nelo']); m.free.add('Cais de carga'); },
      tick: (m) => follow(m, trek(m)),
      tasks: [
        { id: 'leva', text: 'Carrega as sacas no carrinho e leva-as ao camião do cais', at: 'nando', when: (m) => plan(m, 'sacas'), done: (m) => m.done.has('salvo'), hints: ['Fala com o Nando e diz-lhe que entre no saco. Depois empurra o carrinho até ao camião do cais, sem correr.'] },
        { id: 'sinal', text: 'Dá o sinal ao Zito e à Mãe Teresa', at: ['zito', 'teresa'], when: (m) => plan(m, 'olhos'), done: (m) => (m.done.has('engraxa') && m.done.has('serve')) || m.done.has('salvo'), hints: ['Diz ao Zito e à Mãe Teresa que é agora. Só depois chamas o Nando.'] },
        { id: 'toca', text: 'Toca o sino do fiscal, três vezes', at: 'sino', when: (m) => plan(m, 'fiscal'), done: (m) => m.done.has('sino') || m.done.has('salvo'), hints: ['Vai ao sino e toca três vezes. Enquanto toda a gente corre, o Nando passa.'] },
        { id: 'vai', text: 'Diz ao Nando que vá, quando o caminho estiver livre', at: 'nando', when: (m) => !plan(m, 'sacas') && (plan(m, 'calada') || (m.done.has('engraxa') && m.done.has('serve')) || m.done.has('sino')), done: (m) => m.done.has('salvo'), hints: ['Vê primeiro onde está cada um dos homens. Quando o do portão e o da ronda estiverem ocupados, diz ao Nando que vá.'] },
        { id: 'fim', text: 'Vai ter com o Nando ao candongueiro', at: 'nando', when: (m) => m.done.has('salvo'), done: (m) => m.done.has('nando:contou'), hints: ['O Nando está no candongueiro do Nelo, do outro lado do portão de carga. Vai lá, e ouve o que ele viu.'] },
      ] },
  ],
  talks: [
    { who: 'tobias', reach: 3, start: (m) => (m.done.has('sabe:marcas') ? 'volta' : m.story.spoke('tobias') ? 'outra' : 'ola'),
      nodes: {
        ola: { text: 'São oito menos dez. Se vem saber do Mestre Firmino, não sei de nada. Nunca soube. Bom dia.', ask: [{ text: 'Trago uma coisa que é dele.', go: 'caixa', when: (m) => m.has.has('puncao') }, { text: 'Há quanto tempo está a banca fechada?', go: 'tempo', once: true }, { text: 'Bom dia, então.' }] },
        outra: { text: 'Ainda por aqui? O relógio não anda para trás.', ask: [{ text: 'Trago uma coisa que é dele.', go: 'caixa', when: (m) => m.has.has('puncao') }, { text: 'Há quanto tempo está a banca fechada?', go: 'tempo', once: true }, { text: 'Já lá vou.' }] },
        tempo: { text: 'Vinte e um dias, quatro horas e uns minutos. Um relojoeiro repara nessas coisas. Os outros, que andam por aí com uma fotografia, também reparam. Mais não digo.', ask: [{ text: 'Trago uma coisa que é dele.', go: 'caixa' }] },
        caixa: { text: 'Guarde isso! Já! O punção do Mestre. Então vem da parte da Luzia. Entre, ponha-se aqui atrás. E ao Pena, das chaves, não diga uma palavra: esse vendia a mãe por um canhão de fechadura.', ask: [{ text: 'O que é que aconteceu ao Mestre?', go: 'mestre' }] },
        mestre: { text: 'Numa noite faltou a luz no Rangel, onde ele mora. Quando voltou, a cama estava vazia. De manhã apareceu aqui o Nando, branco como a cal. E atrás dele, quatro homens. O rapaz nunca mais saiu do mercado. Cada noite dorme num sítio.', clue: 'O Tobias, sobre a noite sem luz', ask: [{ text: 'E como é que eu o encontro?', go: 'marcas' }] },
        marcas: { text: 'Ele deixa a marca do Mestre, dois chifres, riscada a prego. O comprido aponta para onde se vai. Os pontos dizem quantos pilares. E se o comprido estiver partido, é mentira: vai-se para o lado contrário. O Mestre ensinou-lhe isso para marcar as peças. Ele marca-se a si próprio.', clue: 'O Tobias, sobre as marcas', run: (m) => { m.flag('sabe:marcas'); if (!m.done.has('papel')) m.story.point(['Banca do Mestre Firmino']); }, ask: [{ text: 'E onde começa?', go: 'comeca' }, { text: 'Já percebi. Obrigado, mestre.' }] },
        comeca: { text: 'Na grade da banca dele. A primeira aponta para a nave: um ponto, um pilar. O mais perto da galeria, na fila do meio. Cada pilar tem uma letra e um número.', clue: 'O Tobias, sobre a primeira marca', ask: [{ text: 'Obrigado, mestre.' }] },
        volta: { text: 'Fale baixo. O que é que lhe falta?', ask: [{ text: 'Como é que se leem as marcas, outra vez?', go: 'marcas' }, { text: 'Preciso de entrar na banca do Mestre.', go: 'chave', when: (m) => m.done.has('nando:confia') && !m.has.has('chave') }, { text: 'De que peça é que o Mestre mais gosta?', go: 'peca', once: true, when: (m) => noted(m, 'O Nando, sobre a gaveta') }, { text: 'Nada, mestre. O tempo que me puder dar.' }] },
        chave: { text: 'Está dentro daquele relógio parado, atrás de si. Há um relógio parado em todas as casas que têm alguma coisa a esconder. Entre pelas traseiras, que a frente vê-se da nave.', run: (m) => { m.give('chave', 'Tens a chave da banca do Mestre.'); m.free.add('Oficina do Mestre'); m.free.add('Traseiras da galeria'); for (const d of m.s.things.doors) if (d.data.lock === 'ourives') d.locked = false; }, ask: [{ text: 'E de que peça é que ele mais gosta?', go: 'peca', once: true, when: (m) => noted(m, 'O Nando, sobre a gaveta') }, { text: 'Vou pelas traseiras.' }] },
        peca: { text: cases.PECA.map(([a, b]) => `De todas? Sem dúvida, ${a}. Contou-me a história cem vezes. ${b}, dizia ele, como quem diz um nome.`), clue: 'O Tobias, sobre a peça do Mestre' },
      } },
    { who: 'pena', calls: true, reach: 2.8, start: (m) => (m.done.has('pena:chamou') ? 'calado' : 'ola'),
      nodes: {
        ola: { text: 'Procura alguém, amigo? Eu conheço toda a gente nesta galeria. Diga-me quem é, e eu digo-lhe onde está.', ask: [{ text: 'Procuro um rapaz, o Nando.', go: 'nando' }, { text: 'Procuro uma chave para um cadeado.', go: 'nada' }, { text: 'Ninguém, obrigado.' }] },
        nada: { text: 'Chaves? Hoje não faço. Hoje estou a ver quem passa.', clue: 'O Senhor Pena, a ver quem passa' },
        nando: { text: 'O Nando? Ah, o Nando! Espere aqui um bocadinho, sim? Só um bocadinho.', run: (m) => { m.flag('pena:chamou'); m.time += 60; m.later(3, () => { for (const id of ['ronda2', 'ronda1']) { const g = man(m, id); if (g?.calm) g.hear(m.where.clone().set(-27.4, 0, 6.4), false, m.world); } m.note('O Pena assobiou. Dois homens estão a vir para a galeria.', 6); }); } },
        calado: { text: 'Já lhe disse que não sei de nada.' },
      } },
    { who: 'chica', reach: 3.1, start: (m) => (m.story.job?.d.id === 'fuba' ? 'anda' : m.done.has('trabalho:fuba') && !m.done.has('chica:amiga') ? 'feito' : m.story.spoke('chica') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Fuba de milho, fuba de bombó! A fuba está cara, mas a conversa é grátis.', ask: asks([{ text: 'Precisa de braços, mãe?', go: 'salo', once: true }, { text: 'Preciso de uma guia para seis sacas.', go: 'guia', when: (m) => m.story.act === 2 && !m.has.has('guiafuba') }]) },
        volta: { text: 'Diz, meu filho.', ask: asks([{ text: 'Precisa de braços, mãe?', go: 'salo', when: (m) => !m.done.has('trabalho:fuba') && !m.story.job }, { text: 'Preciso de uma guia para seis sacas.', go: 'guia', when: (m) => m.story.act === 2 && !m.has.has('guiafuba') }]) },
        rapaz: { text: 'Todas as noites me falta um pão. E todas as manhãs está o chão varrido. Não me queixo. Quem varre não é ladrão. É alguém com vergonha.', clue: 'A Dona Chica, sobre o pão' },
        salo: { shows: ['Armazém da fuba'], text: 'Quatro sacas, do armazém do cais até aqui. Há lá um carrinho, e um colete de carregador pendurado: veste-o, que sem colete não te deixam entrar no cais. Pago quatro e quinhentos.', clue: 'A Dona Chica, sobre os carregadores', run: (m) => { m.flag('sabe:colete'); m.flag('sabe:guia'); m.free.add('Armazém da fuba'); m.free.add('Cais de carga'); }, ask: [{ text: 'Vou já buscá-las.', run: (m) => m.story.hire('fuba') }, { text: 'Fica para depois, mãe.' }] },
        anda: { text: 'As sacas estão à porta do armazém. Dobra os joelhos, não dobres as costas.' },
        feito: { text: 'Quatro, e nenhuma rota! Já não se fazem homens assim. Se um dia precisares de tirar daqui alguma coisa, eu passo-te a guia.', run: (m) => { m.flag('chica:amiga'); m.flag('sabe:guia'); }, ask: [{ text: 'Por acaso, preciso agora.', go: 'da', when: (m) => m.story.act === 2 }, { text: 'Não me esqueço, mãe.' }] },
        guia: { text: 'Uma guia? Sem comprar nada? São três mil e quinhentos, meu filho. Ou então acarta-me primeiro quatro sacas, e ofereço-ta.', run: (m) => m.flag('sabe:guia'), ask: [{ text: 'Tome lá os três e quinhentos.', pay: 3500, go: 'da' }, { text: 'Eu acarto.', when: (m) => !m.done.has('trabalho:fuba') && !m.story.job, run: (m) => { m.free.add('Cais de carga'); m.story.hire('fuba'); } }, { text: 'Já acartei, mãe.', go: 'da', when: (m) => m.done.has('trabalho:fuba') }, { text: 'Já venho.' }] },
        da: { text: 'Seis sacas, para o Nelo. Está carimbada. E se uma das sacas espirrar, eu não ouvi.', run: (m) => m.give('guiafuba', 'Tens uma guia de fuba, com carimbo.'), ask: [{ text: 'A mãe é um perigo.' }] },
      } },
    { who: 'bela', reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Carapau, corvina, choupa! Fresquinho, meu amor, ainda te pisca o olho.', ask: asks([{ text: 'O homem do portão de carga não come peixe?', go: 'norte', once: true }]) },
        rapaz: { text: 'Aqui só vejo escamas e fiscais. Mas olha que há dias que alguém me tira gelo da casa das máquinas para os pés. Eu deixo.', clue: 'A Dona Bela, sobre o gelo' },
        norte: { shows: ['Engraxador'], text: 'Esse? Pisou-me a água do peixe de manhã, com uns sapatos italianos, e quase chorou. Passa a vida a olhar para eles. Se o Zito lhe pegasse nos pés, não via passar um elefante.', clue: 'A Dona Bela, sobre os sapatos', run: (m) => m.flag('sabe:sapatos') },
      } },
    { who: 'rosa', reach: 3.1, start: (m) => (m.story.act === 2 && plan(m, 'fiscal') && !m.has.has('trouxa') ? 'pede' : 'ola'),
      nodes: {
        ola: { text: 'Samakaka, cetim, pano do Congo! Leva dois metros, que a tua mãe merece.', ask: asks([{ text: 'O que acontece quando toca aquele sino?', go: 'sino', once: true }]) },
        rapaz: { text: 'Um rapaz? Eu guardo os panos lá em cima, no sótão. De manhã estão dobrados de outra maneira. Melhor do que eu dobro.', clue: 'A Dona Rosa, sobre os panos' },
        sino: { shows: ['Sino do fiscal'], text: 'Uma vez, abre. Duas, fecha. Três é o fiscal! E aí, meu amor, é ver-nos correr para o portão de carga com a casa à cabeça. Eu também, que a licença caducou.', clue: 'A Dona Rosa, sobre o sino', run: (m) => m.flag('sabe:sino') },
        pede: { text: 'Hoje tens cara de quem leva muito pano.', ask: [{ text: 'Uma trouxa bem grande, para levar à cabeça.', pay: 2500, go: 'da' }, { text: 'Já cá volto.' }] },
        da: { text: 'Está atada à moda da minha terra: não cai nem a correr. Tapa a cara, tapa o pescoço, tapa a vergonha.', run: (m) => m.give('trouxa', 'Tens uma trouxa de panos, das grandes.') },
      } },
    { who: 'teresa', calls: true, reach: 3.1, start: (m) => (m.done.has('conta:teresa') && m.story.act === 3 && !m.done.has('serve') ? 'sinal' : m.story.act === 2 && plan(m, 'olhos') && !m.done.has('conta:teresa') ? 'pede' : 'ola'),
      nodes: {
        ola: { text: 'Muzongué quente, para quem não dormiu! Senta-te, meu filho, que de pé a sopa não assenta.', ask: [{ text: 'Uma tigela, mãe.', pay: 800, go: 'sopa', once: true }, { text: 'Aquele da camisa de flores vem cá muito?', go: 'candimba', once: true }, { text: 'Fica para depois, mãe.' }] },
        sopa: { text: 'Come. O que anda às voltas na galeria também queria, e o chefe não deixou: «Só comes quando o encontrares.» Desde ontem de manhã, coitado. Até lhe tremem as mãos.', clue: 'A Mãe Teresa, sobre a fome', run: (m) => m.flag('sabe:fome') },
        candimba: { text: 'O Candimba? Três tigelas, e diz que paga no fim. Tem um homem em cada portão, dois a andar, e nenhum comeu. Um general que não dá de comer à tropa perde a guerra.', clue: 'A Mãe Teresa, sobre o Candimba', run: (m) => m.flag('sabe:fome') },
        pede: { text: 'Fala, que tenho a panela ao lume.', ask: [{ text: 'Quando eu fizer sinal, leve uma tigela ao homem que ronda o cais.', go: 'preco' }, { text: 'Já volto, mãe.' }] },
        preco: { text: 'Levar sopa a um homem com fome não é pecado nenhum. Dá-me dois mil pela panela, e faz-me o sinal.', ask: [{ text: 'Aqui estão, mãe.', pay: 2000, run: (m) => m.flag('conta:teresa') }, { text: 'É pelo aprendiz do Mestre Firmino.', once: true, go: 'gratis' }] },
        gratis: { text: 'Do Nando? O Nando come aqui desde os doze anos! Guarda o dinheiro. Faz o sinal, e aquele homem só levanta a cabeça quando lamber a tigela.', run: (m) => m.flag('conta:teresa') },
        sinal: { text: 'É agora?', ask: [{ text: 'É agora, mãe.', run: (m) => { m.flag('serve'); feed(m); } }, { text: 'Ainda não.' }] },
      } },
    { who: 'zito', calls: true, reach: 3, start: (m) => (m.done.has('conta:zito') && m.story.act === 3 && !m.done.has('engraxa') ? 'sinal' : m.story.act === 2 && plan(m, 'olhos') && !m.done.has('conta:zito') ? 'pede' : 'ola'),
      nodes: {
        ola: { text: 'Mano, esses sapatos estão a pedir socorro! Quinhentos, e vês-te neles.', ask: [{ text: 'Vá lá, dá-lhes um trato.', pay: 500, go: 'brilho', once: true }, { text: 'Já engraxaste os da malta do Candimba?', go: 'malta', once: true }, { text: 'Hoje não, wi.' }] },
        brilho: { text: 'Feito! Um homem sentado naquela cadeira não vê nada, mano. Só vê o próprio pé. É a melhor hora para lhe dizeres a verdade.', clue: 'O Zito, sobre quem está na cadeira' },
        malta: { text: 'O do portão de carga tem uns italianos cheios de água de peixe. Ofereci-me, disse que não podia sair do posto. Mas eu também faço ao domicílio!', clue: 'O Zito, sobre os sapatos italianos', run: (m) => m.flag('sabe:sapatos') },
        pede: { text: 'Diz, mano. Estás com cara de negócio.', ask: [{ text: 'Quando eu disser, vais ao portão de carga engraxar os italianos. Demora-te.', pay: 1500, go: 'fechado' }, { text: 'Já venho, wi.' }] },
        fechado: { text: 'Mil e quinhentos para eu fazer o que já queria fazer? Fechado! Dou-lhe brilho até às solas.', run: (m) => m.flag('conta:zito') },
        sinal: { text: 'É agora, mano?', ask: [{ text: 'Vai, e demora-te.', run: (m) => { m.flag('engraxa'); shine(m); } }, { text: 'Ainda não.' }] },
      } },
    { who: 'amadeu', reach: 2.8, start: (m) => (m.done.has('corda') ? 'longe' : m.story.act === 2 && plan(m, 'fiscal') ? 'pede' : 'ola'),
      nodes: {
        ola: { text: 'Trinta e dois anos a tocar este sino, e nunca toquei um segundo antes da hora. Não encoste.', ask: [{ text: 'E três toques, quer dizer o quê?', go: 'tres', once: true }, { text: 'O senhor é que manda aqui.' }] },
        tres: { text: 'Fiscalização. E não é brincadeira nenhuma: da última vez que tocou, foram trinta pessoas pelo portão de carga, em meio minuto.', clue: 'O Senhor Amadeu, sobre os três toques', run: (m) => m.flag('sabe:sino') },
        pede: { text: 'O senhor outra vez à volta do meu sino.', ask: [{ text: 'Há um camião atravessado no cais. Estão todos a perguntar por quem manda.', go: 'camiao' }, { text: 'Deixe-me tocar só uma vez.', go: 'nunca' }, { text: 'Dez mil, e o senhor vai tomar café.', go: 'ofende' }] },
        nunca: { text: 'Nem o diretor tocou neste sino. Era o que faltava.' },
        ofende: { text: 'Guarde lá o dinheiro, que eu não sou o Pena. E saia da minha frente.', run: (m) => { m.time += 60; } },
        camiao: { text: 'Atravessado? Outra vez? E chamaram-me a mim, está claro, que aqui ninguém resolve nada! Fique aí a tomar conta da corda. Não toque em nada!', run: (m) => { m.flag('corda'); m.moves('amadeu', [f(16.6, 21.4, { face: W, act: 'cross', wait: 9999 })]); }, ask: [{ text: 'Vá descansado.' }] },
        longe: { text: 'Este camião não está atravessado. Está mal estacionado! São coisas muito diferentes!' },
      } },
    { who: 'nelo', reach: 3, start: 'ola', nodes: { ola: { text: 'O Tobias disse-me para esperar aqui, com o motor ligado, e não fazer perguntas. Já ando há uma hora sem fazer perguntas, mano. Custa bué.' } } },
    { who: 'nando', reach: 2.6, start: (m) => (m.done.has('salvo') ? (m.done.has('nando:contou') ? 'adeus' : 'fora') : m.story.act === 3 ? (m.done.has('anda:nando') ? 'indo' : plan(m, 'sacas') ? 'saco' : 'pronto') : m.done.has('nando:confia') ? 'espera' : 'ola'),
      nodes: {
        ola: { text: 'Não te chegues! Como é que me encontraste? Quem te ensinou a ler as marcas?', ask: [{ text: 'O Tobias. Trago o punção do teu Mestre.', go: 'prova' }, { text: 'Venho da parte da Dona Luzia.', go: 'prova' }] },
        prova: { text: 'Os outros também dizem que vêm da parte de alguém. Se tens a caixinha, tens de saber: o que é que está escrito por baixo?', ask: [{ text: '«Feito em Luanda, 1974.»', go: 'mentira' }, { text: '«Firmino e Abel, São Paulo.»', go: 'certo' }, { text: 'Por baixo não está nada escrito.', go: 'mentira' }] },
        mentira: { text: 'Mentira. Vai-te embora. Vai-te embora, ou eu grito!', run: (m) => { m.time += 90; m.note('Ele fechou-se. Vê bem a caixinha, na mochila (I), antes de voltares a tentar.', 6); } },
        certo: { text: 'É a navalha do Abel. Desculpa. Há três semanas que não falo com ninguém. O Mestre foi levado por não querer fazer um molde. Foi numa noite sem luz, no Rangel. Eu estava lá. Escondi-me. Não fiz nada.', clue: 'O Nando, sobre aquela noite', run: (m) => m.flag('nando:confia'), ask: [{ text: 'Estás vivo. Isso já é fazer alguma coisa.', go: 'gaveta' }, { text: 'E o que é que eles querem de ti?', go: 'gaveta' }] },
        gaveta: { text: 'O caderno do Mestre, com as encomendas todas. Está na gaveta dele, na banca, e só abre com um cartão. O do Mestre está escondido na oficina, atrás da peça de que ele mais gosta.', clue: 'O Nando, sobre a gaveta', ask: [{ text: 'E de que peça é que ele mais gosta?', go: 'peca' }, { text: 'Eu trago-o. Não saias daqui.' }] },
        peca: { text: 'Está na fotografia que ele tem na parede. E o Pena, das chaves, foi quem fez o fecho. Esse anda com uma cópia no bolso, que eu bem vi.', clue: 'O Nando, sobre os dois cartões', ask: [{ text: 'Não saias daqui.' }] },
        espera: { text: 'Já posso sair?', ask: [{ text: 'Diz-me outra vez, sobre a gaveta.', go: 'gaveta', when: (m) => !m.has.has('caderno') }, { text: 'Falta pouco. Aguenta.' }] },
        saco: { text: 'Dentro de um saco de fuba? A sério?', ask: [{ text: 'A sério. Não espirres.', when: (m) => !m.story.job, run: (m) => { man(m, 'nando')?.enter(false, m.s.level); m.story.hire('leva' + lot(m)); } }, { text: 'Espera só mais um minuto.' }] },
        pronto: { text: 'Estou pronto. Diz-me quando.', ask: [{ text: 'Agora. Vai direito ao portão, sem correr.', run: (m) => send(m, trek(m)) }, { text: 'Ainda não. Espera.' }] },
        indo: { text: 'Não olhes para mim!' },
        fora: { text: 'Conseguimos. Eu já não me lembrava de como era o sol.', ask: [{ text: 'Agora conta-me. O que é que viste naquela noite?', go: 'conta' }] },
        conta: { text: 'A luz do Rangel não faltou. Apagaram-na, de propósito, e voltou vinte minutos depois. Desde essa noite falta sempre à mesma hora. Eu acho que é quando ligam o forno. E um forno desses só serve para derreter metal. Onde houver forno, está o meu Mestre.', clue: 'O Nando, sobre o forno', run: (m) => m.flag('nando:contou'), ask: [{ text: 'Então vou ao Rangel.' }, { text: 'Fica com o Nelo. E come qualquer coisa.' }] },
        adeus: { text: 'Traz-mo. Por favor.' },
      } },
  ],
  cup: { at: [-22.0, 0.86, -11.7], model: 'cup', label: 'a tigela do Candimba', tag: 'nunca' },
  ways: [
    { title: 'Fuba', about: 'Seis sacas, e uma respira.', steps: [{ text: 'Mete o Nando num saco e leva o carrinho ao camião', done: (m) => m.done.has('salvo') }] },
    { title: 'Olhos no chão', about: 'Um a olhar para os sapatos, o outro para a sopa.', steps: [{ text: 'Dá o sinal aos dois', done: (m) => m.done.has('engraxa') && m.done.has('serve') }, { text: 'Manda o Nando', done: (m) => m.done.has('salvo') }] },
    { title: 'Três toques', about: 'Quando vem o fiscal, corre toda a gente.', steps: [{ text: 'Toca o sino', done: (m) => m.done.has('sino'), at: 'sino' }, { text: 'Manda o Nando com a trouxa', done: (m) => m.done.has('salvo') }] },
    { title: 'Caminho limpo', about: 'Dois homens a dormir, e um rapaz a andar.', steps: [{ text: 'Manda o Nando', done: (m) => m.done.has('salvo') }] },
  ],
  extra: [{ id: 'mao', text: 'Fica com a fotografia que eles andam a mostrar', done: (m) => m.done.has('foto') }, { id: 'pena', text: 'Não digas nada ao Pena', done: (m) => !m.done.has('pena:chamou') }, { id: 'marcas', text: 'Segue as marcas sem te enganares no pilar', done: (m) => m.done.has('achou:sitio') && !m.done.has('pilar:errado') }],
  open: [],
  after: [{ who: 'Imbondeiro', text: 'Esse já não atrapalha. O que conta é o rapaz.', s: 3.5 }],
  won: [
    'O Nelo pôs música, e o Nando adormeceu antes da primeira rotunda. Vai ficar em casa da Dona Luzia. Ela já lhe estava a fazer a cama.',
    'O caderno acaba numa encomenda sem nome: um molde em gesso, com dois chifres. O Mestre escreveu ao lado, duas vezes, a mesma palavra: «Recusei.»',
    'A luz do Rangel falta todas as noites, à mesma hora. Alguém precisa de muita força, durante vinte minutos. E no fim da rua há um posto médico que fica às escuras.',
  ],
  epilogue: [
    { when: (m) => m.done.has('chica:amiga'), text: 'A Dona Chica passou a deixar dois pães em cima da banca, à noite. Diz que é por causa dos ratos.' },
    { when: (m) => m.done.has('sino'), text: 'O fiscal verdadeiro chegou às onze. Não encontrou ninguém sem licença. Ainda anda a tentar perceber porquê.' },
  ],
};
/** The sacks are on the lorry, and one of them is glad of it. */
function loaded(m: Mission) {
  if (m.suit !== 'carregador' || !m.has.has('guiafuba')) { m.note('O homem do portão mandou abrir os sacos. Sem colete e sem guia, isto não passa. O Nando fugiu para o esconderijo.', 7); m.time += 120; man(m, 'nando')?.enter(true, m.s.level); return; }
  m.note('O homem leu a guia, contou seis, e abriu o portão. Uma das sacas espirrou. Ele olhou para o céu e disse que vinha aí chuva.', 7);
  const g = man(m, 'nando');
  if (g) { g.enter(true, m.s.level); g.place(m.s.level, [f(SAFE[0], SAFE[1], { face: S, act: 'cross', wait: 9999 })]); }
  free(m);
}
/** The man at the gate looks at nothing but his shoes, the one on his round at nothing but his soup. */
function shine(m: Mission) { m.moves('zito', [f(34.8, 27.4, { face: E, act: 'work', wait: 9999 })]); m.moves('norte', [f(33.8, 27.4, { face: W, act: 'cross', wait: 9999 })]); m.note('O Zito vai a correr para o cais, com a caixa às costas.', 4); }
function feed(m: Mission) { m.moves('teresa', [f(-27.4, -9.2, { face: S, act: 'carry', wait: 9999 })]); for (const id of ['ronda2', 'ronda1']) m.moves(id, [f(id === 'ronda2' ? -27.0 : -26.0, -10.6, { face: S, act: 'drink', wait: 9999 })]); m.moves('gelo', [f(-24.6, -10.8, { face: S, act: 'drink', wait: 9999 })]); m.note('O cheiro do muzongué chega primeiro do que ela. Os homens da ronda já deram por ele.', 5); }
/** Three strokes of the bell, and half the market runs. */
function ring(m: Mission) {
  for (let i = 0; i < 3; i++) m.later(i * 0.6, () => m.s.snd.bell());
  const at: [string, number, number][] = [['rosa', 25.2, 33.6], ['bela', 28, 33.8], ['chica', 22, 33.4], ['compra1', 29.4, 34.4], ['compra3', 19.4, 33.6], ['carga1', 24, 28.4]];
  at.forEach(([id, x, z], i) => m.later(0.8 + i * 0.35, () => m.moves(id, [f(x, z, { face: N, act: 'cross', wait: 9999 })])));
  // the men with the photograph run to where the shouting is
  for (const id of ['sul', 'ronda1', 'candimba']) { const g = man(m, id); if (g?.calm) m.later(1.2, () => g.rush(m.where.clone().set(2.4, 0, 5.4), 115, m.s.level)); }
  for (const [id, x, z] of [['norte', 7.4, 8.8], ['ronda2', -1.6, 8.2], ['gelo', 8.6, 5.2]] as [string, number, number][]) { const g = man(m, id); if (g?.calm) m.later(1.6, () => g.rush(m.where.clone().set(x, 0, z), 115, m.s.level)); }
  m.note('«Fiscal! Fiscal!» Trinta pessoas pegam em tudo ao mesmo tempo e correm para o portão de carga. Os homens do Candimba correm para o lado contrário.', 7);
}
