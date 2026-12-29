import * as cases from '../cases';
import type { Mission } from '../mission';
import type { MissionDef } from '../missions';
import { nameBoard } from '../signs';
import { hunt, pick, tail, type Hunt, type Tail } from './acao';
import type { Guard } from '../guard';
import { f, lot, man, noted, out, plan, sees } from './ajuda';

/**
 * The bay of Luanda, between the Mussulo and the Ilha. Four gentlemen with the same case walk along the promenade in the middle of a rehearsal for
 * Carnival, and only one of the cases is heavy. Which of them has it is drawn by lot. The bay is round, so places are told by their angle, in
 * degrees to the west, and their distance from its middle, just as in the script that built it.
 */
type P2 = [number, number];
const turn = (a: number) => (-a * Math.PI) / 180;
/** `u` metres to the west along the curve and `v` towards the water. */
export const P = (a: number, r: number, u = 0, v = 0): P2 => { const q = (a * Math.PI) / 180, b = -q; return [r * Math.sin(q) + u * Math.cos(b) + v * Math.sin(b), 130 - r * Math.cos(q) - u * Math.sin(b) + v * Math.cos(b)]; };
const at = (a: number, r: number, u: number, v: number, face: number, o = {}) => { const p = P(a, r, u, v); return f(p[0], p[1], { face: turn(a) + (face * Math.PI) / 180, ...o }); };
/** The costume room of the group. */
const [CA, CR] = [-33.2, 169.8], room = (u: number, v: number) => P(CA, CR, u, v), inRoom = (u: number, v: number, face: number, o = {}) => at(CA, CR, u, v, face, o);
const box = (l: P2[]): [number, number, number, number] => [Math.min(...l.map((p) => p[0])), Math.max(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[1]))];
const HOUSE = [room(-5.2, -5), room(5.2, -5), room(5.2, 5), room(-5.2, 5)];

export const { MEN, WAYS } = cases.MALAS;
/** Where each of them stands, and what he does there. */
const POSTS: [number, number, string][] = [[43, 135.0, 'read'], [28.4, 135.2, 'phone'], [6.3, 134.4, 'cross'], [-8.0, 135.6, 'back']];
/** From where he stood, past the drums, over the avenue and round the corner. */
const route = (i: number): Tail['way'] => {
  const way: Tail['way'] = [], a0 = POSTS[i][0]; let k = 0;
  for (let a = a0; a > -23; a -= 7.5) way.push({ at: P(a, a < -5 && a > -23 ? 142.6 : 136.4), ...(k++ % 3 === 1 ? { look: 2.6 } : {}) });
  way.push({ at: P(-25.6, 145.2), look: 2.4 }, { at: P(-26, 153) }, { at: P(-26.4, 162.2) }, { at: P(-29.4, 162.4), look: 2.6 }, { at: room(0, 6.6) });
  return way;
};
const FOLLOW = POSTS.map((_, i): Tail => ({
  id: 'homem', who: 'mala' + i, way: route(i), close: 3.8, far: 25,
  go: 'Ele pegou na mala e pôs-se a andar. Segue-o, e usa as pessoas do ensaio para não dares nas vistas.', seen: 'Ele viu-te, e voltou para o sítio onde estava. Dá-lhe um minuto, e segue-o de mais longe.', lost: 'Perdeste-o no meio do ensaio. Ele volta ao mesmo sítio: espera por ele lá.',
  end: (m) => {
    m.flag('achou:casa'); m.story.point(['Casa do Grupo']);
    m.read('Onde ele deixou a mala', 'Entrou na Casa do Grupo, a sala onde o grupo de Carnaval guarda os fatos, e saiu de mãos vazias. Os outros três fizeram o mesmo. São quatro malas iguais, no meio de coroas de latão. Quem é que ia procurar ouro ali?');
    m.later(1.5, () => { for (let i = 0; i < 4; i++) man(m, 'mala' + i)?.enter(false, m.s.level); });
  },
}));
/** He heard the lock spring open. */
const THIEF: Hunt = {
  id: 'rato', who: 'rato', way: [room(2.9, -6.6), P(-31, 181.6), P(-22, 182), P(-12.4, 181.6), P(-11.4, 172), P(-11.4, 162.4), P(-6, 161.4), P(-3, 153), P(-2.4, 143), P(-0.2, 133), P(0, 127), P(0, 119.6)], speed: 3.55,
  go: 'O Rato agarrou na mala e fugiu pela porta das traseiras! Corre atrás dele, e não o percas de vista!',
  got: (m) => { m.give('mala', 'Tens a mala. Agora tem de voltar ao caminho dela.'); m.note('«Está bem, está bem! Eu nem sabia o que era! Vi quatro homens de fato a guardar uma mala, e pensei: aquilo é meu.»', 7); m.later(3, () => man(m, 'rato')?.settle()); m.later(16, () => man(m, 'rato')?.enter(false, m.s.level)); },
  lost: (m) => { m.flag('mala:caiu'); m.note('No fim do pontão já não havia para onde fugir. Saltou para uma canoa, e a mala ficou cá. Está em cima das tábuas.', 7); m.later(2, () => man(m, 'rato')?.enter(false, m.s.level)); },
};
const hasCase = (m: Mission) => m.has.has('mala') || m.has.has('mala_chao');
const inside = (m: Mission) => m.zone.name === 'Casa do Grupo';
const steps = (m: Mission) => ['mao', 'sapatos', 'pousa'].filter((k) => m.done.has('sabe:' + k)).length;
/** The same question to every witness; what he answers depends on who it was. */
const seen = (k: 0 | 1 | 2, text: string, a: [string, string], when = (_: Mission) => true) => a.map((go, i) => ({ text, go, when: (m: Mission) => when(m) && WAYS[lot(m)][k] === i }));

export const BAIA: MissionDef = {
  id: 'baia', map: 'baia', n: 5, province: 'Luanda', bairro: 'Baía de Luanda', title: 'Quatro malas iguais', place: 'Marginal, Baía de Luanda', when: 'Quinta-feira, 17:00',
  brief: [
    'O Mestre Firmino contou-te como a taça sai de Luanda: quatro homens, quatro malas iguais, a atravessarem a Marginal no meio do ensaio do Carnaval. Três vão vazias.',
    'Se lhe tirares a mala à força, quem a encomendou desaparece. Não queres a taça na mão. Queres saber para quem vai.',
    'Descobre qual dos quatro leva a pesada, segue-o sem que ele te veja, abre a mala, e deixa tudo como estava.',
  ],
  intro: {
    story: [
      'A baía é redonda, e a Marginal dá a volta com ela, da Fortaleza até ao porto. À quinta-feira, no fim da tarde, fecham a avenida aos carros. Os grupos de Carnaval vêm ensaiar, e a cidade inteira vem ver.',
      'É o melhor sítio de Luanda para se passear com uma mala que não se quer que ninguém veja. Quatro homens de fato, cada um para seu lado. Se um for apanhado, os outros três continuam a andar.',
      'O Mestre Firmino marcou a taça com um chifre partido. É a única maneira de a distinguir das outras. Tens de a ver com os teus olhos, uma vez, antes de ela atravessar a água.',
    ],
    you: 'Ontem tiraste um homem do Mussulo. Hoje vais atrás do que lhe obrigaram a fazer.',
    goal: 'Descobre qual das quatro malas leva a taça, abre-a sem ninguém saber, e descobre a quem vai ser entregue.',
    lead: 'Estás do lado da Fortaleza. Vai pela Marginal até ao Senhor Tavares, o fotógrafo do pano pintado. Ele fotografa toda a gente que aqui passa.',
  },
  limit: { min: [70, 55, 42], by: 'O camião do grupo sai para a Ilha', why: 'Às seis e meia acaba o ensaio, e o camião do grupo leva tudo para a Ilha: os tambores, os fatos, e o que lá tiverem escondido.', late: 'O ensaio acabou, e o camião do grupo arrancou para a Ilha. As quatro malas iam lá dentro, no meio dos tambores. Nunca soubeste qual era, nem para quem ia.' },
  mercy: { goal: 'Abre a mala certa, descobre para quem vai a taça, e deixa-a seguir viagem', done: (m) => m.done.has('viu:taca') && m.done.has('devolveu') && m.done.has('fim:januario'), seen: 'É ele: o Faria' },
  suits: { rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] }, grupo: { name: 'Fato do grupo de Carnaval', sleeve: [1.9, 0.75, 0.10] }, fotografo: { name: 'Colete de fotógrafo', sleeve: [0.62, 0.52, 0.36] } },
  own: 'rua', quiet: true, money: 6000,
  zones: [
    { name: 'Casa do Grupo', box: box(HOUSE), poly: HOUSE, suits: ['grupo', 'fotografo'], grave: true },
    { name: 'Pontão dos pescadores', box: [-1.8, 1.8, -0.4, 14] },
    { name: 'Ensaio do grupo', box: box([P(-20, 131), P(-8, 131), P(-20, 145), P(-8, 145)]) },
    { name: 'Baía de Luanda', box: [-200, 200, -200, 200] },
  ],
  people: [
    { id: 'faria', role: 'target', model: 'faria', suit: 'fato', voice: 'g2', name: 'Senhor Faria', safe: P(24, 162), brief: 'Está na esplanada, ao telefone, e não tira os olhos do relógio. Foi ele quem comprou quatro malas iguais.',
      stops: [at(8.2, 162.8, 0, 0, 10, { act: 'phone', wait: 40, tag: 'mesa', say: 'Quatro malas, quatro homens. Se um falhar, há mais três.' }), at(17.4, 162.8, 0, 0, -20, { act: 'back', wait: 16 })] },
    ...POSTS.map(([a, r, act], i) => ({ id: 'mala' + i, role: 'civil' as const, model: 'mala' + (i + 1), suit: 'fato', voice: ['t1', 't2', 't1', 't2'][i], name: MEN[i], until: 1, mala: (WAYS[i][0] === 0 ? 'L' : 'R') as 'L' | 'R', safe: P(a, 143), stops: [at(a, r, 0, 0, 200, { act: act as 'phone', wait: 46 }), at(a - 4.6, r + 1.6, 0, 0, 20, { act: 'back', wait: 20 })] })),
    { id: 'porta', role: 'guard', model: 'capanga2', suit: 'capanga', voice: 'g1', gun: 'pistola', size: 1.04, stops: [inRoom(1.7, 6.2, 0, { act: 'cross', wait: 40, say: 'Isto é só para o pessoal do grupo. Quem não dança, não entra.' }), inRoom(-2.6, 6.3, 10, { act: 'phone', wait: 10 })] },
    { id: 'sala', role: 'guard', model: 'capanga', suit: 'capanga', voice: 'g3', gun: 'pistola', from: 1, stops: [inRoom(1.6, 2.6, 160, { act: 'cross', wait: 26, say: 'Tanta pluma. Isto faz-me espirrar.' }), inRoom(-1.0, 0.4, 90, { act: 'back', wait: 14 })] },
    { id: 'beco', role: 'guard', model: 'capanga', suit: 'capanga', voice: 'g2', gun: 'pistola', size: 0.98, stops: [at(-32.0, 180.6, 0, 0, 0, { act: 'phone', wait: 24 }), at(-39.6, 182, 0, 0, 90, { act: 'back', wait: 12 }), at(-25.4, 182, 0, 0, -90, { wait: 9, say: 'Guardar plumas. Cheguei a isto.' })] },
    { id: 'ronda', role: 'guard', model: 'capanga2', suit: 'capanga', voice: 'g1', gun: 'pistola', hard: true, stops: [at(-20, 162.2, 0, 0, 0, { act: 'cross', wait: 16 }), at(-36, 162.2, 0, 0, 0, { wait: 12 })] },
    { id: 'rato', role: 'civil', model: 'calisto', suit: 'rua', voice: 't2', name: 'Rato', from: 2, safe: P(0, 120), stops: [inRoom(1.9, -2.6, 0, { act: 'back', wait: 9999 })] },
    { id: 'tavares', role: 'civil', model: 'tavares', suit: 'fotografo', voice: 't1', name: 'Senhor Tavares', safe: P(12.5, 143), stops: [at(12.5, 139, 0.95, -2.5, 160, { act: 'work', wait: 60 })] },
    { id: 'bernardo', role: 'civil', model: 'pescador', suit: 'pescador', voice: 't1', name: 'Kota Bernardo', safe: P(0, 132), stops: [at(0, 123.8, 0.35, 3.2, 0, { act: 'back', wait: 60 })] },
    { id: 'graxa', role: 'civil', model: 'engraxador', suit: 'rua', voice: 't2', name: 'Kota Zé Graxa', safe: P(20, 162), stops: [at(20.6, 162.8, 0, 0, 0, { act: 'work', wait: 60 })] },
    { id: 'toy', role: 'civil', model: 'zeca', suit: 'rua', voice: 't2', name: 'Toy', safe: P(39, 143), stops: [at(39, 138, 0, 3.6, 0, { act: 'cross', wait: 30 }), at(39, 138, -1.4, -3.0, 40, { act: 'back', wait: 16 })] },
    { id: 'albertina', role: 'civil', model: 'peixeira', suit: 'mercado', voice: 'f1', name: 'Dona Albertina', size: 0.94, safe: P(25, 144), stops: [at(25, 141.6, 0, -1.05, 0, { act: 'work', wait: 60 })] },
    { id: 'januario', role: 'civil', model: 'jardineiro', suit: 'grupo', voice: 't1', name: 'Mestre Januário', safe: P(-14, 143), stops: [at(-14, 138, 2.4, -1.4, 0, { act: 'cross', wait: 40 }), at(-14, 138, -2.0, -1.2, -20, { act: 'talk', wait: 18, say: 'Outra vez, do princípio! E agora com alegria, que isto não é um enterro!' })] },
    { id: 'zeza', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', name: 'Dona Zeza', size: 0.94, safe: P(-31, 144), stops: [at(-31, 141.4, 0.1, -0.9, 0, { act: 'work', wait: 60, say: 'Peixe na brasa! Quem dança tem fome!' })] },
  ],
  start: [...P(48.5, 141), turn(48.5) - Math.PI / 2] as [number, number, number], flee: P(-46, 162),
  exits: [{ at: P(-44.2, 142.4), label: 'Apanhar o candongueiro' }],
  hides: [{ at: P(-24, 184), label: 'no contentor do lixo' }, { at: P(-2, 178.9), label: 'no contentor do lixo' }, { at: P(36, 178.9), label: 'no contentor do lixo' }, { at: room(-4.6, 0.2), label: 'atrás dos fatos' }],
  power: { at: [-900, -900], y: 0, label: '', on: 'Ligar', off: 'Desligar', left: true },
  items: [
    { id: 'mala_chao', model: 'mala', at: P(0, 119.4), y: 0.0, turn: 0.4, label: 'Levar a mala', name: 'A mala pesada', look: 'Castanha, igual às outras três. Só o braço é que sabe a diferença.', when: (m) => m.done.has('mala:caiu') && !m.done.has('devolveu') },
  ],
  goods: {
    mala: { name: 'A mala pesada', look: 'Castanha, igual às outras três. Só o braço é que sabe a diferença.' },
    cartao_mala: { name: 'Cartão da mala', look: 'Pequeno, castanho como a mala. Não diz nada, e já diz muito.' },
    retrato: { name: 'Fotografia do homem da mala', look: 'De fato, a olhar para o relógio, com a mala bem agarrada.' },
    maquina: { name: 'Máquina do Senhor Tavares', look: 'Mais velha do que tu, e ainda não falhou uma. Quem a leva ao ombro entra em casamentos, batizados e comícios sem ninguém lhe perguntar o nome.' },
    foto_taca: { name: 'Fotografia da taça do chifre partido', look: 'Dourada, com a marca do Mestre Firmino, e um chifre mais curto do que o outro. No papel, ao lado: «D. Fontes, clube Maré Alta. Sexta-feira, em mão.»' },
  },
  uses: [
    ...MEN.map((name, i) => ({ id: 'olha' + i, at: P(POSTS[i][0], POSTS[i][1]) as P2, y: 1.2, reach: 7.5, label: 'Olhar com atenção para ' + name.replace(/^O /, 'o '), hold: 0.8, plain: true, once: true, when: (m: Mission) => m.story.act === 0 && m.story.spoke('tavares'), run: (m: Mission) => m.read(name, cases.MALAS.look(i)) })),
    ...[-3.2, -1.2, 0.8, 2.6].map((u, i) => ({ id: 'pesa' + i, at: room(u, -0.45) as P2, y: 0.4, reach: 1.7, label: `Levantar a ${['primeira', 'segunda', 'terceira', 'quarta'][i]} mala`, hold: 0.7, plain: true, once: true, when: (m: Mission) => m.story.act === 1 && inside(m) && !m.done.has('achou:pesada'), run: (m: Mission) => { if (Number(m.s.secret.sitio) === i) { m.flag('achou:pesada'); m.note('Quase não a levantas do chão. É esta. Tem um fecho que só abre com um cartão.', 5); } else m.note('Leve como uma pena. Lá dentro só há jornais velhos.', 3.5); } })),
    { id: 'cartao_mesa', at: [P(8.2, 162.2)[0], P(8.2, 162.2)[1]], y: 0.8, reach: 1.9, label: 'Levar o cartão que está em cima da mesa', hold: 0.8, once: true, mark: 'Mesa do Faria', when: (m) => m.story.act === 1 && !m.has.has('cartao_mala') && !m.done.has('viu:taca'), run: (m) => {
      const g = man(m, 'faria'), p = m.s.player;
      if (g && g.pos.distanceTo(p.pos) < 5 && sees(m, g, { pos: p.pos, head: p.eye } as unknown as Guard, 5)) { m.done.delete('cartao_mesa'); m.note('O Faria está a olhar para a mesa. Espera que ele se levante, ou que vire as costas.', 5); return; }
      m.give('cartao_mala', 'Tens o cartão do Faria. Ele ainda está ao telefone.');
    } },
    { id: 'pose', at: P(-33.2, 163.4), y: 1.4, reach: 6, label: 'Chamar os dois homens para a fotografia do grupo', hold: 0.8, plain: true, once: true, mark: 'Homem da porta', needs: 'maquina', when: (m) => plan(m, 'foto') && m.story.act === 1 && !inside(m), run: (m) => {
      m.flag('pose'); m.note('«Para o jornal? Com o grupo?» Os dois ajeitam a gola e vão a correr para a Marginal. A Casa do Grupo ficou sozinha.', 6);
      m.moves('porta', [at(-27, 143.5, 0, 0, 0, { act: 'cross', wait: 9999 })]); m.moves('sala', [at(-27, 143.5, 1.3, 0.2, 0, { act: 'cross', wait: 9999 })]);
    } },
    { id: 'devolve', at: P(-46.5, 157.6, 0, 1.9), y: 1.2, reach: 3.2, label: 'Pôr a mala no camião do grupo, com as outras', hold: 1.2, plain: true, once: true, mark: 'Camião do grupo', when: (m) => m.story.act === 2 && hasCase(m), run: (m) => { m.has.delete('mala'); m.has.delete('mala_chao'); m.flag('devolveu'); m.note('Fica entre dois tambores, igual às outras três. Amanhã alguém a vai receber na Ilha, e tu também vais lá estar.', 6); } },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)), sitio: String(Math.floor(r() * 4)) }),
  carriers: [{ who: 'sala', item: 'cartao_mala', label: 'Tirar-lhe o cartão da mala do bolso', got: 'Tens o cartão da mala. Ele continua a sacudir plumas da camisa.' }],
  locks: [
    { id: 'quem', at: P(12.5, 139, 0.95, -2.5), y: 1.1, reach: 2.8, plain: true, label: 'Dizer ao Senhor Tavares qual deles leva a taça', mark: 'Senhor Tavares', case: cases.baia, when: (m) => m.story.act === 0 && steps(m) >= 2 && MEN.filter((n) => noted(m, n)).length >= 2,
      puzzle: (s) => ({ kind: 'word', title: 'Qual deles leva a taça?', about: 'O Senhor Tavares põe quatro fotografias em cima da mesa. «Fotografei os quatro. Diz-me qual é, e eu dou-te a dele.»', words: MEN, keys: [MEN[Number(s.vez)]] }),
      run: (m, ok) => {
        if (ok) { m.flag('sabe:homem'); m.give('retrato', 'Tens a fotografia do homem da mala.'); m.read('Fotografia do homem da mala', 'De fato, a olhar para o relógio, com a mala bem agarrada. No verso, à lupa: «Casa do Grupo, seis horas».'); return m.tellAs('tavares', 'Também me parecia. Toma a fotografia, e agora vai atrás dele, que já está a olhar para o relógio.'); }
        m.tellAs('tavares', 'Não bate certo. Vê outra vez a mão, os sapatos, e como é que ele pousa a mala. Têm de bater as três coisas.'); if (m.slip('quem') >= 2) { m.time += 180; m.note('Perdeste três minutos a seguir o homem errado com os olhos.', 4); }
      } },
    { id: 'cadeado', at: room(-0.3, -0.45), y: 0.6, reach: 3.6, label: 'Abrir a mala pesada', mark: 'Mala pesada', case: cases.mala, card: 'cartao_mala', frail: true, shut: 'A mala só abre com um cartão. Quem a guarda há de ter um.', when: (m) => m.story.act === 1 && inside(m) && m.done.has('achou:pesada'),
      run: (m) => { m.flag('viu:taca'); m.give('foto_taca', 'Fotografaste a taça do chifre partido, e o papel que a acompanha.'); m.read('Dentro da mala', 'A taça, embrulhada num pano azul. Um chifre é mais curto do que o outro, e no fundo está a marca do Mestre Firmino. Ao lado, um cartão: «D. Fontes, clube Maré Alta, Ilha. Sexta-feira, em mão.» Já sabes para quem vai.'); m.later(2.5, () => m.flag('roubo')); } },
  ],
  builds: [-3.2, -1.2, 0.8, 2.6].map((u) => ({ model: 'mala', at: room(u, -0.72), turn: turn(CA) + 0.06 * u, solid: [] })),
  signs: [
    { ...nameBoard([0, 0, 0], 0, 3.0, ['CASA DO GRUPO'], '#7a1f16', '#ffe9b0', 'casa'), at: [...((p) => [p[0], 2.78, p[1]])(room(0, 5.14))] as [number, number, number], turn: turn(CA) },
    { at: ((p) => [p[0], 1.62, p[1]])(room(0.42, -1.1 + 0.05 + 0.16)) as [number, number, number], turn: turn(CA), size: [0.52, 0.40], look: 'papel', text: ['MALAS', 'Abrem com cartão.', 'Um está com quem', 'guarda a sala.', 'O outro, comigo.  F.'], note: { title: 'Papel do Faria, na Casa do Grupo', text: '«As malas abrem com cartão. Um está com quem guarda a sala. O outro fica comigo, na esplanada. F.»' } },
    { at: ((p) => [p[0], 1.55, p[1]])(P(12.5, 139, -2.4, -2.0)) as [number, number, number], turn: turn(12.5), size: [0.7, 0.5], look: 'papel', text: ['FOTOGRAFIA', 'à la minute', 'com o céu incluído'], note: { title: 'Letreiro do fotógrafo', text: 'Fotografia à la minute, com o céu incluído. O Senhor Tavares está aqui há quarenta anos, e guarda uma prova de cada cara.' } },
  ],
  places: [
    { name: 'Fotógrafo', at: P(12.5, 137.4), icon: 'loja' }, { name: 'Pontão dos pescadores', at: P(0, 130.4), icon: 'barco' }, { name: 'Rampas do Toy', at: P(39, 138), icon: 'casa' }, { name: 'Gelados da Dona Albertina', at: P(25, 141), icon: 'bar' }, { name: 'Engraxador', at: P(20.6, 161.6), icon: 'loja' },
    { name: 'Ensaio do grupo', at: P(-14, 137), icon: 'casa' }, { name: 'Camião do grupo', at: P(-46.5, 155), icon: 'camiao' }, { name: 'Casa do Grupo', at: room(0, 6.4), icon: 'porta', after: 'sitio:Casa do Grupo' }, { name: 'Porta das traseiras', at: room(2.9, -6.2), icon: 'porta', after: 'sitio:Casa do Grupo' },
  ] as MissionDef['places'],
  jobs: [{ id: 'tambores', kind: 'haul', from: P(-44.4, 154.6), to: P(-17.2, 140.6), n: 4, pay: 3500, what: 'tambores', model: 'ngoma', arms: 1 }],
  acts: [
    { title: 'Quatro homens de fato', about: 'Quatro homens passeiam na Marginal com malas iguais. Só uma é pesada. Descobre quem a leva, sem lhe tocares.',
      open: [{ who: 'Imbondeiro', text: 'Marginal, cinco da tarde. Quatro homens, quatro malas. Três são para nos enganar.', s: 5 }, { who: 'Imbondeiro', text: 'Não toques em nenhum. Descobre primeiro qual deles é.', s: 4 }],
      tasks: [
        { id: 'tavares', text: 'Fala com o Senhor Tavares, o fotógrafo do pano pintado', at: 'tavares', done: (m) => m.story.spoke('tavares'), hints: ['Segue a Marginal para o lado do porto. O Senhor Tavares está ao pé de um pano pintado com nuvens, com a máquina em cima de três pernas.'] },
        { id: 'pistas', text: 'Pergunta a quem os viu chegar: o pescador, o engraxador e o rapaz das rampas', at: 'bernardo', when: (m) => m.story.spoke('tavares'), done: (m) => steps(m) >= 2, hints: ['O Kota Bernardo, no pontão, viu em que mão ele levava a mala pesada.', 'O Kota Zé Graxa, no passeio do palácio cor-de-rosa, engraxou-lhe os sapatos. E o Toy, nas rampas, viu como ele a pousa.'] },
        { id: 'olha', text: 'Observa os quatro homens das malas', at: 'mala2', when: (m) => m.story.spoke('tavares'), done: (m) => MEN.filter((n) => noted(m, n)).length >= 3, hints: ['Há um ao pé das rampas, outro ao pé dos gelados, outro ao pé do fotógrafo, e outro antes do ensaio. Chega-te a uns metros e olha com atenção.'] },
        { id: 'quem', text: 'Diz ao Senhor Tavares qual deles leva a taça', at: 'tavares', lock: 'quem', when: (m) => steps(m) >= 2, done: (m) => m.done.has('sabe:homem'), hints: ['Compara o que te contaram com o que viste: a mão, os sapatos, e como ele pousa a mala. Só um dos quatro bate certo.'] },
        ...POSTS.map((_, i) => ({ id: 'segue' + i, text: `Segue ${MEN[i].replace(/^O /, 'o ')} sem que ele te veja`, at: 'mala' + i, when: (m: Mission) => m.done.has('sabe:homem') && lot(m) === i, done: (m: Mission) => m.done.has('achou:casa'), hints: ['Fica a uns dez passos dele, e anda no meio das pessoas. Quando ele olhar para trás, pára ou mistura-te com quem dança.'] })),
      ],
      tick: (m) => { if (m.done.has('sabe:homem') && !m.done.has('achou:casa')) tail(m, FOLLOW[lot(m)]); } },
    { title: 'Latão e ouro', about: 'As quatro malas estão na Casa do Grupo, no meio dos fatos de Carnaval. Entra, encontra a pesada, abre-a, e vê para quem vai.',
      open: [{ who: 'Imbondeiro', text: 'Esconder ouro no meio de latão. Isto foi pensado por alguém com juízo.', s: 4.5 }],
      plans: { must: true, ask: 'À porta da Casa do Grupo está um homem, lá dentro está outro, e um terceiro anda no beco das traseiras. Como é que entras?', list: [
        { id: 'grupo', way: 0, name: 'Como se fosses do grupo', about: 'Quem traz o fato do grupo entra e sai dali o dia todo. O Mestre Januário empresta-te um, se lhe levares os tambores do camião até ao palco.', cost: 'Quatro tambores', known: (m) => m.done.has('sabe:fato') },
        { id: 'foto', way: 1, name: 'Com a máquina do fotógrafo', about: 'Ninguém resiste a uma fotografia para o jornal. O Senhor Tavares empresta-te o colete e a máquina. Tu chamas os dois homens, e a sala fica vazia.', cost: 'Três mil kwanzas', known: (m) => m.done.has('sabe:maquina') },
        { id: 'calada', way: 2, name: 'Pelas traseiras', about: 'O homem do beco traz a chave da porta de trás no bolso. Tiras-lha sem ele dar por isso, e entras enquanto o de dentro está de costas.', cost: 'Mãos leves', known: () => true },
      ] },
      hands: (m) => [pick(m, { who: 'beco', flag: 'chave:tras', label: 'Tirar-lhe a chave das traseiras', run: (m) => { for (const d of m.s.things.doors) if (d.data.lock === 'grupo') d.locked = false; m.note('Tens a chave. A porta das traseiras já se abre.', 4); } })],
      tasks: [
        { id: 'januario', text: 'Fala com o Mestre Januário, que manda no ensaio', at: 'januario', done: (m) => m.story.spoke('januario') || !!m.story.plan, hints: ['O Mestre Januário está em cima do estrado dos tambores, no meio do ensaio. Pergunta-lhe pela Casa do Grupo.'] },
        { id: 'k_fato', plan: 'grupo', text: 'Leva os tambores ao Mestre Januário, e veste o fato do grupo', then: ['trabalho:tambores', 'Pede o fato do grupo ao Mestre Januário'], at: 'januario', done: (m) => m.suit === 'grupo' || inside(m), hints: ['Os quatro tambores estão ao pé do camião do grupo, para o lado do porto. Leva-os ao estrado, e volta a falar com o Mestre Januário.'] },
        { id: 'k_maquina', plan: 'foto', text: 'Pede a máquina ao Senhor Tavares', at: 'tavares', done: (m) => m.has.has('maquina'), hints: ['O Senhor Tavares empresta-te a máquina e o colete por três mil. Volta ao pano pintado, e pede-lhos.'] },
        { id: 'k_pose', plan: 'foto', text: 'Chama os homens da Casa do Grupo para a fotografia', at: 'pose', when: (m) => m.has.has('maquina'), done: (m) => m.done.has('pose') || inside(m), hints: ['Vai até à porta da Casa do Grupo com a máquina, e chama-os. Eles vão a correr para a Marginal.'] },
        { id: 'k_chave', plan: 'calada', text: 'Tira a chave do bolso ao homem do beco', at: 'beco', done: (m) => m.done.has('chave:tras') || out(m, 'beco') || inside(m), hints: ['O homem anda no beco, atrás da Casa do Grupo. Quando ele parar ao telefone, chega-te por trás, devagar, e tira-lhe a chave.'] },
        { id: 'entra', text: 'Entra na Casa do Grupo', at: 'Casa do Grupo', done: (m) => inside(m) || m.done.has('achou:pesada'), hints: ['De fato ou de máquina, entra pela porta da frente. Com a chave, entra pela porta das traseiras.'] },
        { id: 'pesada', text: 'Levanta as malas, e descobre qual é a pesada', at: room(-0.3, -0.45), when: inside, done: (m) => m.done.has('achou:pesada'), hints: ['As quatro malas estão no chão, encostadas à parede do meio. Levanta-as uma a uma: só uma pesa.'] },
        { id: 'cadeado', text: 'Arranja o cartão, e abre a mala', at: 'cadeado', lock: 'cadeado', when: (m) => m.done.has('achou:pesada'), done: (m) => m.done.has('viu:taca'), hints: ['O homem que guarda a sala tem o cartão no bolso. Quando ele estiver de costas, chega-te por trás e tira-lho.', 'O Faria deixa o outro em cima da mesa, na esplanada, do outro lado da avenida. Espera que ele se levante.'] },
      ] },
    { title: 'Agarra, que é ladrão!', about: 'Alguém ouviu a mala a abrir. Se a mala desaparecer, quem a espera desaparece com ela. Apanha-a, e põe-na no camião com as outras.',
      open: [{ who: 'Imbondeiro', text: 'Atrás de ti, Palanca! Se essa mala se perde, perdemos o cliente!', s: 4 }],
      set: (m, again) => { if (!m.done.has('apanhou:rato')) man(m, 'rato')?.place(m.s.level, [inRoom(2.9, -6.4, 180)]); for (const d of m.s.things.doors) if (d.data.lock === 'grupo') { d.locked = false; if (!d.want) m.s.things.toggle(d); } if (again && m.done.has('apanhou:rato') && !m.done.has('mala:caiu')) m.has.add('mala'); },
      tick: (m) => hunt(m, THIEF),
      tasks: [
        { id: 'rato', text: 'Apanha o Rato, que fugiu com a mala', at: 'rato', done: (m) => hasCase(m) || m.done.has('devolveu') || m.done.has('mala:caiu'), hints: ['O Rato saiu pelas traseiras, e corre para a Marginal e para o pontão. Corre atrás dele, e agarra-o.'] },
        { id: 'chao', text: 'Apanha a mala que ficou no pontão', at: P(0, 119.4), when: (m) => m.done.has('mala:caiu'), done: (m) => hasCase(m) || m.done.has('devolveu'), hints: ['A mala está no fim do pontão dos pescadores, em cima das tábuas.'] },
        { id: 'devolve', text: 'Põe a mala no camião do grupo, com as outras', at: 'devolve', when: (m) => hasCase(m) || m.done.has('devolveu'), done: (m) => m.done.has('devolveu'), hints: ['O camião do grupo está parado na avenida, do lado do porto. Põe a mala na caixa, no meio dos tambores.'] },
        { id: 'fim', text: 'Pergunta ao Mestre Januário para onde vai o camião', at: 'januario', when: (m) => m.done.has('devolveu'), done: (m) => m.done.has('fim:januario'), hints: ['O Mestre Januário está no estrado dos tambores. Pergunta-lhe onde é que o grupo toca amanhã.'] },
      ] },
  ],
  talks: [
    { who: 'tavares', calls: true, reach: 2.8, start: (m) => (!m.story.spoke('tavares') ? 'ola' : m.story.act === 0 ? 'volta' : m.story.act === 1 ? (m.has.has('maquina') ? 'leva' : 'depois') : 'adeus'),
      nodes: {
        ola: { text: 'Sente-se, sente-se! O céu já lá está pintado, só falta a pessoa. Quarenta anos nesta Marginal, e nunca choveu numa fotografia minha.', ask: [{ text: 'Procuro quatro homens com malas iguais.', go: 'quatro' }] },
        quatro: { shows: ['Pontão dos pescadores', 'Engraxador', 'Rampas do Toy'], text: 'Também reparei. Fatos iguais, malas iguais, e cada um para seu lado a fingir que não conhece os outros. Fotografei os quatro. Se me disser qual é o que lhe interessa, dou-lhe a fotografia dele. O Kota Bernardo, o Zé Graxa e o Toy das rampas viram-nos chegar. Pergunte-lhes.', clue: 'O Senhor Tavares, sobre os quatro homens', ask: [{ text: 'E como é que eu os distingo?', go: 'como' }, { text: 'Vou falar com eles.' }] },
        como: { text: 'Como eu faço há quarenta anos: olhando. Em que mão leva a mala. De que cor são os sapatos. E o que faz com ela quando pára. Quem leva uma coisa de valor, nota-se.', clue: 'O Senhor Tavares, sobre olhar', ask: [{ text: 'Obrigado, mestre.' }] },
        volta: { text: 'Então, já sabe qual deles é? Olhe bem para a mão, para os sapatos, e para a maneira como ele pousa a mala.', ask: [{ text: 'Ainda não. Volto já.' }] },
        depois: { text: 'Então o homem deixou a mala na Casa do Grupo? No meio das coroas de latão? Que bem pensado.', ask: [{ text: 'Os homens que guardam aquilo gostam de fotografias?', go: 'vaidade', once: true }, { text: 'Empreste-me a máquina e o colete.', go: 'preco', when: (m) => plan(m, 'foto') }, { text: 'Até já, mestre.' }] },
        vaidade: { text: 'Toda a gente gosta. Aqueles dois já cá vieram três vezes perguntar quanto custa. Se alguém lhes dissesse que era para o jornal, iam a correr, e deixavam a porta aberta.', clue: 'O Senhor Tavares, sobre os homens da porta', run: (m) => m.flag('sabe:maquina'), ask: [{ text: 'É uma ideia.' }] },
        preco: { text: 'Esta máquina é mais velha do que o senhor. Três mil, e volta para aqui inteira.', ask: [{ text: 'Aqui tem os três mil.', pay: 3000, go: 'da' }, { text: 'Estou sem dinheiro, mestre.', go: 'fiado', when: (m) => m.story.money < 3000 }, { text: 'Deixe-me pensar.' }] },
        fiado: { text: 'Então leve-a, e paga-me com uma história. Quero saber o que está dentro daquela mala.', run: (m) => { m.give('maquina', 'Tens a máquina do Senhor Tavares.'); m.wear('fotografo'); }, ask: [{ text: 'Fica prometido.' }] },
        da: { text: 'Leve o colete também. Um fotógrafo sem colete é só um homem com uma caixa.', run: (m) => { m.give('maquina', 'Tens a máquina do Senhor Tavares.'); m.wear('fotografo'); }, ask: [{ text: 'Obrigado, mestre.' }] },
        leva: { text: 'Ainda aqui está? A luz não espera por ninguém. Vá lá fazer a fotografia.' },
        adeus: { text: 'Se um dia quiser a sua fotografia, já sabe. O céu está incluído.' },
      } },
    { who: 'bernardo', reach: 2.6, start: (m) => (m.done.has('sabe:mao') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Fale baixo, que espanta o peixe. Se bem que hoje, com esta batucada, já nem os caranguejos ficaram.', ask: [...seen(0, 'Viu chegar os homens das malas?', ['esquerda', 'direita'], (m) => m.story.spoke('tavares')), { text: 'Boa pesca, kota.' }] },
        esquerda: { text: 'Vi. Três vinham direitos como um mastro. O outro vinha torto, a puxar para um lado, como quem traz um balde cheio. Levava a mala na mão esquerda.', clue: 'O Kota Bernardo, sobre a mão', run: (m) => m.flag('sabe:mao'), ask: [{ text: 'Na esquerda. Obrigado, kota.' }] },
        direita: { text: 'Vi. Três vinham direitos como um mastro. O outro vinha torto, a puxar para um lado, como quem traz um balde cheio. Levava a mala na mão direita.', clue: 'O Kota Bernardo, sobre a mão', run: (m) => m.flag('sabe:mao'), ask: [{ text: 'Na direita. Obrigado, kota.' }] },
        fim: { text: 'O peso não mente. Nem no mar, nem em terra.' },
      } },
    { who: 'graxa', calls: true, reach: 2.8, start: (m) => (m.done.has('sabe:sapatos') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Graxa, chefe! Sapato que brilha abre portas que o dinheiro não abre!', ask: [...seen(1, 'Engraxou os sapatos a algum dos homens das malas?', ['castanhos', 'pretos'], (m) => m.story.spoke('tavares')), { text: 'Hoje não, kota.' }] },
        castanhos: { text: 'A um. E não largou a mala nem para pôr o pé na caixa! Os outros fizeram troça dele, por andar tão carregado. Sapatos castanhos, sola nova.', clue: 'O Kota Zé Graxa, sobre os sapatos', run: (m) => m.flag('sabe:sapatos'), ask: [{ text: 'Castanhos. Obrigado, kota.' }] },
        pretos: { text: 'A um. E não largou a mala nem para pôr o pé na caixa! Os outros fizeram troça dele, por andar tão carregado. Sapatos pretos, sola nova.', clue: 'O Kota Zé Graxa, sobre os sapatos', run: (m) => m.flag('sabe:sapatos'), ask: [{ text: 'Pretos. Obrigado, kota.' }] },
        fim: { text: 'Quem quer conhecer um homem, começa por baixo.' },
      } },
    { who: 'toy', reach: 2.8, start: (m) => (m.done.has('sabe:pousa') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Cuidado com os pés, mano! Isto não tem travões, e eu também não.', ask: [...seen(2, 'Reparaste em quatro homens com malas?', ['pes', 'larga'], (m) => m.story.spoke('tavares')), { text: 'Boas manobras.' }] },
        pes: { text: 'Reparei num. A mala dele fez um som pesado quando a pousou, tipo tijolo. E apertou-a logo entre os pés, como se alguém lha fosse roubar.', clue: 'O Toy, sobre a maneira de pousar a mala', run: (m) => m.flag('sabe:pousa'), ask: [{ text: 'Entre os pés. Valeu, Toy.' }] },
        larga: { text: 'Reparei num. A mala dele fez um som pesado quando a pousou, tipo tijolo. E depois afastou-se dela dois passos, a fingir que não era nada com ele.', clue: 'O Toy, sobre a maneira de pousar a mala', run: (m) => m.flag('sabe:pousa'), ask: [{ text: 'Dois passos ao lado. Valeu, Toy.' }] },
        fim: { text: 'Se correres atrás de alguém, vai pela rua de trás. É mais curta do que a Marginal.' },
      } },
    { who: 'albertina', calls: true, reach: 2.8, start: 'ola',
      nodes: {
        ola: { text: 'Múcua, maracujá ou tamarindo? Está um calor que até a Fortaleza derrete.', ask: [{ text: 'Um de múcua.', pay: 500, go: 'gelado', once: true }, { text: 'Hoje só estou a ver.', go: 'faria' }] },
        gelado: { text: 'Aqui tem. Coma depressa, e olhe à sua volta: há aí homens de fato que nem lambem o gelado que compram. Quem não lambe um gelado com este calor está a trabalhar.', clue: 'A Dona Albertina, sobre os homens de fato', ask: [{ text: 'E quem é que manda neles?', go: 'faria' }, { text: 'Está muito bom.' }] },
        faria: { text: 'Está a ver a esplanada, ao pé do palácio cor-de-rosa? Aquele senhor ao telefone está ali desde o almoço, com um café frio. De cada vez que um dos homens das malas passa, ele risca uma coisa num papel.', clue: 'A Dona Albertina, sobre o homem da esplanada' },
      } },
    { who: 'januario', reach: 3, start: (m) => (m.done.has('devolveu') ? (m.done.has('fim:januario') ? 'adeus' : 'fim') : m.story.job?.d.id === 'tambores' ? 'anda' : m.done.has('trabalho:tambores') && m.story.act === 1 && m.suit !== 'grupo' ? 'veste' : m.story.spoke('januario') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Se vem para dançar, ponha-se ali atrás. Se vem para ver, bata palmas. Parado é que não se fica!', ask: [{ text: 'A Casa do Grupo é vossa?', go: 'casa' }, { text: 'Bom ensaio, mestre.' }] },
        volta: { text: 'Outra vez por cá? Então já é quase do grupo.', ask: [{ text: 'A Casa do Grupo é vossa?', go: 'casa' }, { text: 'Precisa de braços?', go: 'salo', when: (m) => !m.done.has('trabalho:tambores') && !m.story.job }, { text: 'Bom ensaio, mestre.' }] },
        casa: { text: 'É, desde o meu avô. Mas hoje há lá homens que eu não conheço. Um senhor pagou-nos o camião, a gasolina e a tinta, e só pediu para guardar lá umas malas. Agora nem a mim me deixam entrar sem o fato vestido.', clue: 'O Mestre Januário, sobre a Casa do Grupo', run: (m) => m.flag('sabe:fato'), ask: [{ text: 'Então empreste-me um fato.', go: 'salo', when: (m) => !m.done.has('trabalho:tambores') && !m.story.job }, { text: 'Obrigado, mestre.' }] },
        salo: { shows: ['Camião do grupo'], text: 'Um fato do grupo não se empresta. Ganha-se. Faltam-me quatro tambores, que ainda estão ao pé do camião. Traga-mos para o estrado, e o fato é seu até ao fim do ensaio.', ask: [{ text: 'Vou buscá-los.', run: (m) => m.story.hire('tambores') }, { text: 'Fica para depois.' }] },
        anda: { text: 'Os tambores estão ao pé do camião, para o lado do porto. E não os arraste, que eles sentem.' },
        veste: { text: 'Quatro tambores, e nem um risco. Vista isto. E na Casa do Grupo, se lhe perguntarem, diga que vai buscar as coroas.', run: (m) => m.wear('grupo'), ask: [{ text: 'Vou buscar as coroas.' }] },
        fim: { text: 'O camião? Vai para a Ilha, ainda hoje. Amanhã tocamos no clube Maré Alta, no aniversário do dono. Um tal Dário Fontes. Foi o senhor das malas que tratou de tudo.', clue: 'O Mestre Januário, sobre a festa na Ilha', run: (m) => m.flag('fim:januario'), ask: [{ text: 'Então amanhã vemo-nos lá.' }] },
        adeus: { text: 'Amanhã, na Ilha! E venha sem os pés de chumbo!' },
      } },
    { who: 'zeza', calls: true, reach: 2.8, start: 'ola', nodes: { ola: { text: 'Peixe, banana e feijão de óleo de palma. Dois mil, e fica sem fome até sábado.', ask: [{ text: 'Conhece os homens daquela porta azul?', go: 'homens', once: true }, { text: 'Cheira bem, mãe.' }] }, homens: { text: 'Conheço-lhes o apetite. São três: um à porta, um lá dentro, e um no beco de trás, sempre ao telefone. Esse traz as chaves a dançar no bolso de trás. Um dia caem-lhe.', clue: 'A Dona Zeza, sobre os três homens' } } },
  ],
  cup: { at: [P(8.2, 162.2)[0], 0.76, P(8.2, 162.2)[1]], model: 'cup', label: 'o café do Faria', tag: 'nunca' },
  ways: [
    { title: 'O fato do grupo', about: 'Entras a dançar.', steps: [{ text: 'Entra na Casa do Grupo de fato vestido', done: inside }, { text: 'Abre a mala certa', done: (m) => m.done.has('viu:taca'), at: 'cadeado' }] },
    { title: 'Para o jornal', about: 'Dois homens a sorrir, e uma sala vazia.', steps: [{ text: 'Chama-os para a fotografia', done: (m) => m.done.has('pose') }, { text: 'Abre a mala certa', done: (m) => m.done.has('viu:taca'), at: 'cadeado' }] },
    { title: 'Mãos leves', about: 'Uma chave a menos no bolso de alguém.', steps: [{ text: 'Tira a chave ao homem do beco', done: (m) => m.done.has('chave:tras') }, { text: 'Abre a mala certa', done: (m) => m.done.has('viu:taca'), at: 'cadeado' }] },
  ],
  extra: [{ id: 'corre', text: 'Apanha o Rato antes do fim do pontão', done: (m) => m.has.has('foto_taca') && m.done.has('devolveu') && !m.done.has('mala:caiu') }, { id: 'quem', text: 'Acerta no homem da mala à primeira', done: (m) => m.done.has('sabe:homem') && m.stats.wrongs === 0 }, { id: 'gelado', text: 'Come um gelado de múcua', done: (m) => noted(m, 'A Dona Albertina, sobre os homens de fato') }],
  open: [],
  after: [{ who: 'Imbondeiro', text: 'O Faria já não atende telefones. Acaba o trabalho.', s: 3.5 }],
  won: [
    'O sol caiu atrás da Fortaleza, e a baía ficou da cor da taça. O camião do grupo atravessou para a Ilha com os tambores, os fatos, e quatro malas iguais.',
    'Dentro de uma delas vai a taça do chifre partido. No cartão estava um nome: Dário Fontes, clube Maré Alta. Amanhã faz anos.',
    'O Senhor Tavares mandou-te uma fotografia. És tu, de costas, a correr pela Marginal. Por trás escreveu: «Tremida. Mas é a melhor que fiz este ano.»',
  ],
  epilogue: [
    { when: (m) => m.done.has('trabalho:tambores'), text: 'O Mestre Januário guardou-te um lugar na segunda fila. Diz que danças mal, mas que carregas bem.' },
    { when: (m) => m.done.has('apanhou:rato') && !m.done.has('mala:caiu'), text: 'O Rato arranjou trabalho nas rampas do Toy. Diz que correr, afinal, também serve para outras coisas.' },
  ],
};
