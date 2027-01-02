import { hunt, type Hunt } from './acao';
import { left, man } from './ajuda';
import { asleep, awake, wakes } from './recado';
import type { Mission } from '../mission';
import type { MissionDef, Person, Tale } from '../missions';
import { nameBoard } from '../signs';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], suit = 'cliente'): Person => ({ id, role: 'civil', model, suit, voice, safe, size: /convidada|cozinheira|empregada|teresa|ines|sandra/.test(model) ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })] });
/** On his land? */
const farm = (m: Mission) => m.where.x > -42 && m.where.x < 60 && m.where.z > -43.6 && m.where.z < 50;
const past = (m: Mission) => m.where.x < 86;
/** Has he been there? */
const been = (m: Mission, id: string, x: number, z: number, r: number) => { if (Math.hypot(m.where.x - x, m.where.z - z) < r) m.done.add('visto:' + id); return m.done.has('visto:' + id); };
const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
/** Has he read what is written there? */
const read = (m: Mission, title: string) => m.notes.some((n) => n.title === title);
/** Is whatever he has settled on for the VIP in place? */
const ready = (m: Mission) => (plan(m, 'miradouro') ? m.done.has('visto:miradouro') : plan(m, 'piscina') ? m.done.has('bomba') : plan(m, 'cafe') ? m.dosed : plan(m, 'escuta') ? m.done.has('sabe:visita') : false);
/** Does he know who opened the chest: by listening, by the papers the man ran with, or by standing in front of him? */
const truth = (m: Mission) => m.has.has('gravacao') || m.has.has('pasta') || m.done.has('sabe:varela');
/** The VIP is asleep somewhere, and minds nobody any more. */
const down = (m: Mission) => !m.target.alive;
/** In the grounds, and with a reason to be there. */
const inside = (m: Mission) => farm(m) && (['pessoal', 'guarda'].includes(m.suit) || m.free.has('Quinta da Serra'));
const vest = (m: Mission) => m.suit === 'cantoneiro';
/** Did he come up behind the oxen, which are not delivered yet? */
const herds = (m: Mission) => plan(m, 'boiada') || (plan(m, 'gado') && m.done.has('bois:passaram'));
/** The charge from the quarry goes against the wall. Those who stay at their posts are more the harder the game is. */
const charge = (x: number, z: number) => (m: Mission) => {
  const k = m.level.n;
  m.has.delete('carga');
  m.flag('carga:posta');
  m.note('Quarenta segundos no relógio. Baza daqui, e esconde-te perto do portão!', 6);
  m.later(30, () => m.note('Dez segundos.', 3));
  m.later(40, () => { m.blast(m.point(x, z), [95, 75, 55][k], [['corredor'], ['corredor', 'entrada'], ['corredor', 'entrada', 'sala']][k]); m.flag('carga:rebentou'); m.later(3.5, () => m.note('Estão todos a correr para o estrondo. O portão ficou sem ninguém: é agora!', 7)); });
};

/** The mountain: a village with a dry petrol pump, a closed road, a house that wakes up, and a collector with a visitor. */
/** The voice from the telephone has a pair of legs after all. */
const VOICE: Hunt = {
  id: 'varela', who: 'visita', way: [[0.4, 17.4], [0, 8.4], [0, -4], [4, -16], [2, -30], [-1, -42]], go: 'O Imbondeiro ouviu-te à porta! É o Tomás Varela, e foge para o portão com a pasta dos papéis. Apanha-o!',
  got: (m) => { m.give('pasta', 'Tens a pasta do Tomás Varela, com as contas todas assinadas: «Imbondeiro».'); m.note('«Vinte e cinco anos, Palanca. Podíamos ter ficado ricos os dois.» Não respondeste.', 6); },
  lost: (m) => { m.flag('varela:fugiu'); m.note('Chegou ao portão e meteu-se num carro. Mas a gravação ficou contigo, e uma voz não se nega.', 6); man(m, 'visita')?.enter(false, m.s.level); },
};
/** Once he has been found out nobody answers at the other end, and nobody calls. */
function found(m: Mission) { if (!m.done.has('imbondeiro:calado')) { m.flag('imbondeiro:calado'); m.later(9, () => m.note('O telefone do Imbondeiro está desligado. Daqui para a frente decides tu.', 6)); } }
/** Without the talk at the office door there are other ways to know: to stand before him, or to read what he left behind. */
function unmask(m: Mission) {
  if (truth(m)) { found(m); return; }
  const g = man(m, 'visita');
  if (!g || m.over) return;
  if (!g.alive) { m.flag('sabe:varela'); m.note('Conheces esta cara. É o Tomás, o rapaz do golo, que cresceu contigo. Tomás Varela: T. V. E no bolso tem o telefone do Imbondeiro.', 9); return; }
  if (g.away) { if (m.has.has('ordem')) { m.flag('sabe:varela'); m.flag('varela:fugiu'); m.note('A visita fugiu, mas esqueceu-se de um cartão dentro do contrato: «Tomás Varela. Imbondeiro, encomendas.» O Tomás, o rapaz do golo, que cresceu contigo.', 9); } return; }
  // he has nobody left to hide behind
  if (down(m) && !g.hidden && Math.hypot(g.pos.x - m.where.x, g.pos.z - m.where.z) < 5.5 && Math.abs(g.pos.y - m.where.y) < 1.6 && m.s.level.clear(m.s.player.eye, g.head)) { m.flag('sabe:varela'); m.note('Antes de ele falar, já sabes. É o Tomás, o rapaz do golo, que cresceu contigo. Tomás Varela: T. V. E a voz é a do Imbondeiro.', 8); }
}
const since = new WeakMap<Mission, number>();
/** Height of the upper floor, as the map has it. */
const UP = 3.3;
/** What opening the safe or lifting the cup sets off, unless somebody has seen to it in the room of the screens, or the house is dark. */
const quiet = (m: Mission) => m.done.has('alarme') || !m.powered;
const rings = (m: Mission, what: string) => {
  if (quiet(m)) return;
  m.s.snd.siren(m.s.player.eye); m.s.noise(m.s.player.pos, 40, false);
  m.note(`${what} tinha alarme, e a casa inteira ouviu. Sai daí!`, 7);
};
/** The cup has been lifted from its stand. */
const lifted = (m: Mission) => { if (m.has.has('taca') && !m.done.has('taca:levada')) { m.done.add('taca:levada'); rings(m, 'A taça'); } };
/** The gallery, the room of the sale and the room of the screens, with who keeps them. */
function upstairs(d: MissionDef, p: (id: string) => Person) {
  for (const z of d.zones) if (['Escritório do VIP', 'Quarto do VIP', 'Casa do VIP'].includes(z.name)) z.y = [-1, 3.0];
  d.zones.unshift(
    { name: 'Sala de segurança', box: [4, 12.2, 17, 20.6], y: [3.0, 7], suits: ['guarda'], grave: true },
    { name: 'Galeria', box: [1.5, 12.2, 7.9, 17], y: [3.0, 7], suits: ['guarda'], grave: true },
    { name: 'Andar de cima', box: [-13.9, 12.2, 7.7, 24.3], y: [3.0, 7], suits: ['pessoal', 'guarda'], grave: true },
  );
  // out of the way of the stair outside
  p('leste').stops = [f(-24.0, 20.2, { face: E, wait: 7 }), f(-15.6, 10.4, { face: S, wait: 10 }), f(-15.6, 21.8, { face: N, wait: 8 })];
  p('teles').stops[3].z = 14.3;
  const up = (id: string, model: string, voice: string, stops: Person['stops'], hard = false): Person => ({ id, role: 'guard', model, suit: 'guarda', voice, gun: 'ak', y: UP, stops, ...(hard ? { hard } : {}) });
  d.people.push(
    up('galeria', 'guarda2', 'g1', [f(2.7, 9.2, { face: E, wait: 12 }), f(9.6, 12.6, { face: W, act: 'back', wait: 16 }), f(3.0, 15.8, { face: S, wait: 9 }), f(-2.8, 18.5, { face: N, wait: 8 })]),
    up('vigia', 'guarda1', 'g2', [f(8.4, 18.9, { face: S, act: 'back', wait: 46 }), f(0.6, 18.6, { face: E, act: 'phone', wait: 26 }), f(-9.2, 18.4, { face: W, wait: 22 })]),
    up('telhado', 'guarda2', 'g3', [f(-9.4, 15.0, { face: W, wait: 12 }), f(4.0, 22.2, { face: N, wait: 14 }), f(-10.6, 22.6, { face: N, wait: 9 })], true),
  );
  d.cams!.push({ at: [-6.2, UP + 2.62, 17.3], turn: 1.25, sweep: 0.35, reach: 9 }, { at: [11.55, UP + 2.62, 8.5], turn: -0.75, sweep: 0.55, reach: 11 });
  d.hides!.push({ at: [-5.9, 15.6], y: UP, label: 'atrás da copa do leilão' }, { at: [7.6, 20.0], y: UP, label: 'atrás do armário das câmaras' });
  d.items.push({ id: 'taca', model: 'taca', at: [6.9, 11.3], y: UP + 1.06, turn: 0.4, label: 'Levar a Taça da Palanca', goal: 'Leva a Taça da Palanca, da galeria', need: true, name: 'Taça da Palanca', look: 'De ouro, com dois chifres no lugar das asas, e os dois inteiros: a falsa tem um partido. No pé está gravado o nome da tua aldeia.', got: 'A taça verdadeira. Vinte e cinco anos depois, vai voltar para casa.' });
  d.uses.push({ id: 'alarme', at: [4.9, 20.1], y: UP + 1.4, reach: 1.7, label: 'Desligar os alarmes da casa', hold: 2.4, once: true, mark: 'Quadro dos alarmes', run: (m) => m.note('Desligaste os alarmes da galeria e do cofre. As câmaras continuam ligadas.', 6) });
  const safe = d.locks!.find((l) => l.id === 'cofre')!, was = safe.run;
  safe.run = (m, ok) => { was?.(m, ok); if (ok) rings(m, 'O cofre'); };
  d.signs!.push(
    { at: [3.55, UP + 1.55, 17.1], turn: 0, size: [0.44, 0.34], look: 'papel', text: ['GALERIA', 'Peças com alarme.', 'Desliga-se só na', 'sala de segurança.'], note: { title: 'Papel à porta da galeria', text: '«Galeria. Todas as peças têm alarme, e o cofre do escritório também. Desliga-se só na sala de segurança, ao fundo do corredor.»' } },
    { at: [4.9, UP + 2.15, 20.27], turn: Math.PI, size: [0.5, 0.2], look: 'placa', ink: '#9c1c14', text: ['ALARMES'] },
  );
  d.stairs = (m, from, to) => {
    const { level: l, player: q } = m.s, go = (x: number, y: number, z: number, text: string) => ({ at: [x, y, z] as [number, number, number], text });
    if (to >= 2 && from < 2) return l.inTower(q.pos.x, q.pos.z) ? go(11.1, 1.3, 16.0, 'Sobe as escadas da sala') : go(-13.0, 1.3, 13.2, 'Sobe as escadas de fora');
    if (to < 2 && from >= 2) return go(6.0, UP + 1.3, 16.0, 'Desce as escadas');
    return null;
  };
}

export const HUILA: Tale = {
  money: 3000,
  brief: [
    'Ivo Sarmento comprou a Taça da Palanca há vinte e cinco anos, a um homem que nunca disse de quem ela era. A taça está na casa dele, na serra, e hoje vai a leilão.',
    'Começas lá em baixo, numa aldeia, com um jipe sem gasolina. Há quem suba à casa dele todas as semanas, e cada um sobe à sua maneira: com papéis, com um cartão emprestado, atrás dos bois, ou por atalhos. Lá em cima só entra quem parece ser da casa.',
    'Trazes três coisas: a taça, que está na galeria do andar de cima; o contrato assinado, que está no cofre do escritório; e o nome de quem abriu a arca. Esse nome está com a visita que chegou de noite.',
  ],
  intro: {
    story: [
      'Há quinze dias que segues um fio. O Mestre Firmino ensinou-te a ver uma taça falsa. No telemóvel do Dário havia pagamentos em teu nome. O caderno do Moreira dizia que a verdadeira está com o VIP, na serra. E a lista do Pimenta deu um nome ao VIP: Ivo Sarmento.',
      'Hoje ele vende a taça num leilão. O homem que assina «T. V.» nos papéis todos já lá passou a noite. É a única manhã em que a taça, quem a comprou e quem a roubou estão debaixo do mesmo telhado.',
      'De frente não entras: fecharam a estrada, puseram uma barreira, e há mais de dez seguranças na quinta. Mas uma casa daquele tamanho precisa de gente: quem leve a comida, quem lave a roupa, quem entregue os bois do almoço. Entras como um deles.',
    ],
    you: 'O Imbondeiro só quer o Sarmento fora do caminho. Tu queres a taça, e queres saber quem a tirou da arca que o teu avô guardava. Os três sócios já caíram. Nos papéis deles, o nome que vem a seguir é o teu.',
    goal: 'Sobe à casa do VIP e traz três coisas: a Taça da Palanca, da galeria; o contrato assinado, do cofre; e o nome de quem abriu a arca. Depois, baza.',
    lead: 'O jipe ficou seco à entrada da aldeia. Vai ao bar e puxa conversa com o Velho Lucas. O kota já foi sócio do VIP, e sabe quem sobe àquela casa.',
  },
  limit: { min: [85, 70, 55], by: 'Os convidados do leilão já vêm a caminho', why: 'Quando o leilão começar, a casa enche de gente, e o VIP nunca mais fica sozinho.', late: 'Os carros dos convidados encheram a estrada, e a casa encheu com eles. Já ninguém chega perto do VIP.' },
  mercy: { goal: 'Descobre quem abriu a arca', done: truth, seen: 'É ele: Ivo Sarmento, o VIP' },
  herd: { model: 'boi', n: 4, from: [[205, -128.4], [204.2, -123.4], [202.6, -117.4]], road: [958, 1174], side: -1.7, to: [[0.6, -47.6], [-0.2, -43.4], [2.0, -37.6], [9.6, -32.2], [20.4, -30.6]], narrow: [[-0.2, -43.4], [111, -112.5]], stubborn: [60, 38, 26] },
  builds: [{ model: 'paiol', at: [217.0, -126.8], y: -19.85, turn: -Math.PI / 2, solid: [[0, 1.2, 0, 1.62, 1.25, 1.44], [-0.88, 0.95, 1.9, 0.2, 0.95, 0.55]] }],
  goods: {
    cartao_posto: { name: 'Cartão da barreira', look: 'Branco, com uma risca vermelha. «Leilão privado. Serviço.» Abre a barreira e o portão da garganta.' },
    cartao_cofre: { name: 'Cartão do cofre', look: 'Cor de marfim, sem nome nenhum. Só umas iniciais em relevo: I. S.' },
    carga: { name: 'Carga da pedreira', look: 'Uma lata selada, com um relógio colado de lado. Pesa mais do que parece.' },
  },
  life: { out: [-6.4, 18.6] },
  people: [
    { id: 'lucas', role: 'civil', model: 'jardineiro', suit: 'bar', voice: 't1', name: 'Velho Lucas', safe: [286.2, 40.6], stops: [f(284.09, 40.27, { face: 2.871, act: 'work', wait: 30 }), f(285.6, 40.7, { face: 2.871, act: 'work', wait: 12 })] },
    { id: 'marta', role: 'civil', model: 'empregada', suit: 'loja', voice: 'f2', name: 'Dona Marta', size: 0.95, safe: [294.2, 42.0], stops: [f(294.61, 41.94, { face: 2.871, act: 'work', wait: 40 }), f(296.2, 37.6, { face: 2.6, act: 'back', wait: 14 })] },
    { id: 'zeca', role: 'civil', model: 'operario2', suit: 'oficina', voice: 't2', name: 'Mestre Zeca', safe: [296.4, 11.0], stops: [f(295.55, 11.3, { face: 2.871, act: 'work', wait: 26 }), f(295.3, 15.1, { face: -0.27, act: 'back', wait: 18 })] },
    seat('bar_a', 'operario', 't2', 286.87, 37.11, 287.35, 37.49, [282, 39]), seat('bar_b', 'mauro', 't1', 285.53, 36.19, 284.95, 36.41, [282, 39]), seat('bar_c', 'operario2', 't2', 281.47, 35.61, 281.95, 35.99, [282, 39]), seat('bar_d', 'operario2', 't1', 287.93, 37.27, 287.35, 37.49, [282, 39]), seat('bar_e', 'convidada', 'f1', 282.53, 35.77, 281.95, 35.99, [282, 39]),
    { id: 'viz1', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', size: 0.93, safe: [304, 14], stops: [f(292.6, 35.6, { face: E, act: 'work', wait: 26, say: 'A água do poço é boa. A da casa do VIP vem numa camioneta, com segurança e tudo.' }), f(303.7, 17.6, { face: N, act: 'back', wait: 16 })] },
    { id: 'viz2', role: 'civil', model: 'convidada2', suit: 'mercado', voice: 'f3', size: 0.94, safe: [306, 41], stops: [f(306.4, 39.4, { face: S, act: 'cross', wait: 30 }), f(299.0, 37.0, { face: 2.8, act: 'talk', wait: 14 })] },
    { id: 'viz3', role: 'civil', model: 'jardineiro', suit: 'pastor', voice: 't1', name: 'Senhor Martinho', safe: [312, 37], stops: [f(311.6, 36.8, { face: W, act: 'back', wait: 40, say: 'Os meus bois conhecem esta estrada melhor do que os condutores.' }), f(301.6, 33.6, { face: S, act: 'cross', wait: 14 })] },
    { id: 'inacio', role: 'civil', model: 'operario', suit: 'oficina', voice: 't2', name: 'Mestre Inácio', safe: [212, -124], stops: [f(214.5, -127.2, { face: E, act: 'cross', wait: 40 }), f(214.2, -124.6, { face: 0.4, act: 'work', wait: 16 })] },
    // the house, early in the morning
    { id: 'chefe', role: 'civil', model: 'henrique', suit: 'cliente', voice: 't1', name: 'O hóspede', from: 2, safe: [9.6, 25.2], stops: [f(9.4, 27.35, { face: N, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'senhora', role: 'civil', model: 'teresa', suit: 'cliente', voice: 'f3', size: 0.95, from: 2, safe: [-6, 25.0], stops: [f(11.55, 29.3, { face: E, act: 'sit', wait: 999 })] },
    { id: 'secretario', role: 'civil', model: 'mauro', suit: 'escritorio', voice: 't2', from: 2, safe: [-10, 9], stops: [f(-3.8, 12.4, { face: E, act: 'sit', also: 'read', wait: 999 })] },
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    for (const id of ['sarmento', 'teles']) p(id).from = 3;
    p('visita').from = 2;
    Object.assign(p('vendedora'), { name: 'Dona Rita' });
    Object.assign(p('camionista'), { name: 'Armindo' });
    Object.assign(p('cabreiro'), { name: 'O cabreiro' });
    Object.assign(p('empregada'), { name: 'Dona Glória' });
    Object.assign(p('jardineiro'), { name: 'Senhor Tiago' });
    Object.assign(p('lavadeira'), { name: 'Dona Branca' });
    Object.assign(p('portao1'), { name: 'Reis' });
    // out of the way of whoever drives through
    p('posto1').stops = [f(110.6, -116.9, { face: W, act: 'cross', wait: 60 })];
    p('posto2').stops[0].x = 104.6; p('posto2').stops[0].z = -116.8; p('posto2').stops[1].x = 101.8; p('posto2').stops[1].z = -116.8;
    p('posto3').stops[0].x = 110.4; p('posto3').stops[0].z = -107.9;
    p('empregada').stops = [f(-8.6, 13.95, { face: N, act: 'work', wait: 24 }), f(-6.2, 10.4, { face: N, act: 'work', wait: 12 })];
    delete (p('jardineiro').stops[2] as { say?: string }).say;
    d.checks![0].pass = 'guia';
    d.checks![0].warn = 'Barreira à frente: pedem um cartão ou uma guia de entrega, e revistam o jipe. Ou procura outro trilho no mapa (M).';
    d.checks![0].bans = { carga: ['cantoneiro'] };
    d.tank = 'atestado';
    upstairs(d, p);
    d.uses.push(
      { id: 'carga_leste', at: [33.6, -46.8], reach: 2.4, label: 'Montar a carga neste canto do muro', hold: 2.4, needs: 'carga', when: (m) => !m.done.has('carga:posta'), mark: 'Canto do muro, lado da falésia', run: charge(33.6, -46.6) },
      { id: 'carga_oeste', at: [-37.4, -46.4], reach: 2.4, label: 'Montar a carga neste canto do muro', hold: 2.4, needs: 'carga', when: (m) => !m.done.has('carga:posta'), mark: 'Canto do muro, lado do curral', run: charge(-37.4, -46.2) },
    );
    d.signs!.push(
      nameBoard([284.941, -107.88, 34.208], 164.5, 4.4, ['BAR DO VELHO LUCAS', 'café · cerveja · conversa'], '#8c1d12', '#fff3d6', 'bar'),
      nameBoard([296.287, -108.41, 37.401], 164.5, 3.8, ['LOJA DA DONA MARTA', 'pão quente todos os dias'], '#f2c230', '#17406b', 'loja'),
      nameBoard([293.659, -107.8, 16.592], -15.5, 4.4, ['OFICINA DO ZECA', 'pneus · óleo · gasolina'], '#efe9da', '#17406b', 'oficina'),
    );
    d.signs!.push({ at: [215.70, -18.07, -125.72], turn: -Math.PI / 2, size: [0.62, 0.42], look: 'placa', ink: '#9c1c14', text: ['PERIGO', 'EXPLOSIVOS', 'Não fumar'] });
    d.signs!.push(
      { at: [214.34, -18.34, -134.42], turn: 0, size: [0.40, 0.48], look: 'papel', text: ['SÁBADO', 'Passam os bois do Martinho', 'para a casa do VIP.', 'Não revistar: não têm bolsos.', '', 'Reis'], note: { title: 'Papel na casa dos cantoneiros', text: 'No sábado passam os bois do Martinho para a casa do VIP. Ninguém os revista. Assinado: Reis.' } },
      { at: [31.2, 0, -46.9], up: 1.2, stake: true, turn: Math.PI, size: [0.86, 0.52], look: 'placa', ink: '#9c1c14', text: ['ATENÇÃO', 'O muro acaba aqui.', 'A serra também.'], note: { title: 'Placa junto ao muro', text: 'O muro acaba ali à frente, onde começa a falésia. Há quem passe por aquela ponta.' } },
    );
    const mel = d.uses.find((u) => u.id === 'mel')!, honey = mel.run;
    mel.run = (m) => { honey(m); m.flag('sabe:falesia'); };
    d.items.push({ id: 'relogio', model: 'telemovel', at: [-31.4, 28.9], turn: 0.7, y: 0.9, label: 'Ver o relógio de bolso', name: 'Relógio de bolso partido', look: 'Parado há anos. Por dentro: «Ivo e Amélia». Alguém deitou isto fora sem coragem para o perder.', when: (m) => m.story.act >= 2 });
  },
  acts: [
    { title: 'A aldeia', about: 'Precisas de duas coisas antes de subir: gasolina, que é com o Mestre Zeca, e uma maneira de passar a barreira. A Dona Marta, o Armindo, o Senhor Martinho e a Dona Rita sabem cada um a sua.',
      open: [{ who: 'Imbondeiro', text: 'O depósito está seco. Há uma aldeia mesmo à tua frente. Resolve isso.', s: 5 }, { who: 'Imbondeiro', text: 'E hoje ninguém sobe à casa do VIP sem uma razão. Arranja uma.', s: 4.5 }],
      skip: past,
      plans: { must: true, ask: 'Lá em cima há uma barreira: pedem um cartão ou um papel, e revistam toda a gente. Como é que vais passar?', list: [
        { id: 'guia', name: 'Com a guia da Dona Marta', about: 'Sobes como quem leva comida à casa do VIP. O mesmo papel serve no portão da quinta. Revistam-te, mas não tens nada a esconder.', cost: 'Quatro caixas, ou 10 000 Kz', known: (m) => m.done.has('sabe:guia') },
        { id: 'senha', name: 'Com o cartão do Armindo', about: 'O Armindo passa lá duas vezes por dia, e deram-lhe um cartão. Abre-te a barreira e o portão da garganta: no portão da casa estás por tua conta.', cost: 'Um pitéu, ou 3 000 Kz', known: (m) => m.done.has('sabe:palavra') },
        { id: 'gado', name: 'Atrás dos bois do Martinho', about: 'Colete de cantoneiro e quatro bois à frente. Ninguém te revista, abrem-te a barreira e o portão, e ainda te pagam. Mas boi não tem pressa, e tu tens.', cost: 'Tempo. Ganhas 6 000 Kz', known: (m) => m.done.has('sabe:gado') },
        { id: 'atalho', name: 'Por trás, a pé', about: 'Sem papéis e sem conversa. Só que quem te apanhar num atalho não te pede a guia.', cost: 'De graça, com risco', known: (m) => m.done.has('sabe:garganta') || m.done.has('sabe:trilho') },
      ] },
      tasks: [
        { id: 'lucas', text: 'Vai ao bar e puxa conversa com o Velho Lucas', at: 'lucas', done: (m) => m.story.spoke('lucas') || past(m), hints: ['O Velho Lucas está ao balcão do bar da aldeia. Pergunta-lhe quem sobe à casa do VIP, e como.'] },
        { id: 'caminhos', text: 'Pergunta a dois deles como se passa a barreira: Marta, Armindo, Martinho ou Rita', at: (m) => left(m, ['marta', 'sabe:guia'], ['camionista', 'sabe:palavra'], ['viz3', 'sabe:gado'], ['vendedora', 'sabe:garganta', 'sabe:trilho']), when: (m) => m.story.spoke('lucas'), done: (m) => ['guia', 'palavra', 'gado', 'garganta', 'trilho'].filter((w) => m.done.has('sabe:' + w)).length >= 2 || !!m.story.plan, hints: ['A Dona Marta passa guias, o Armindo tem um cartão, o Martinho leva os bois, e a Dona Rita conhece os atalhos. Fala com pelo menos dois.'] },
        { id: 'guia', plan: 'guia', text: 'Saca a guia à Dona Marta: carrega as caixas, ou paga', then: ['trabalho:caixas', 'Pede a guia à Dona Marta, que as caixas já lá estão'], at: 'marta', done: (m) => m.has.has('guia') || past(m), hints: ['A Dona Marta tem a loja da aldeia. Leva-lhe as quatro caixas, ou paga dez mil, e ela dá-te a guia de entrega.'] },
        { id: 'senha', plan: 'senha', text: 'Pede o cartão da barreira ao Armindo', at: 'camionista', done: (m) => m.has.has('cartao_posto') || past(m), hints: ['O Armindo está ao pé do camião, na estrada. Leva-lhe um prato de comida, ou três mil, e ele empresta-te o cartão.'] },
        { id: 'gado', plan: 'gado', text: 'Combina com o Senhor Martinho levar os bois', at: 'viz3', done: (m) => m.done.has('bois:meus') || past(m), hints: ['O Senhor Martinho está ao fundo da aldeia, e os bois dele estão lá em cima, na pedreira. Oferece-te para os levar à casa do VIP.'] },
        { id: 'atalho', plan: 'atalho', text: 'Pergunta à Dona Rita por onde se passa por trás', at: 'vendedora', done: (m) => m.done.has('sabe:garganta') || m.done.has('sabe:trilho') || past(m), hints: ['A Dona Rita vende água à beira da estrada, à saída da aldeia. Compra-lhe uma, e pergunta-lhe por onde se passa sem ir pela barreira.'] },
        { id: 'gasolina', text: 'Arranja gasolina: paga ao Mestre Zeca, ou carrega as latas dele', then: ['trabalho:oleo', 'Pede a gasolina ao Mestre Zeca, que as latas já lá estão'], at: 'zeca', when: (m) => m.story.spoke('lucas'), done: (m) => m.has.has('gasolina') || m.done.has('atestado'), hints: ['O Mestre Zeca, da oficina, vende gasolina. Se não tens dinheiro, carrega-lhe as latas.'] },
        { id: 'atesta', text: 'Atesta o jipe', at: 'jipe', when: (m) => m.has.has('gasolina') || m.done.has('atestado'), done: (m) => m.done.has('atestado'), hints: ['Leva o bidão ao jipe, e deita a gasolina no depósito.'] },
        { id: 'bar', text: 'Faz uns trocos no bar e apanha os mujimbos', extra: true, at: 'lucas', when: (m) => m.story.spoke('lucas'), done: (m) => m.done.has('trabalho:bar') },
      ] },
    { title: 'A subida', about: 'Sobe a serra no jipe e passa a barreira como combinaste. A pedreira fica a meio da subida: é lá que estão os bois, o colete, o paiol e o trilho dos cabritos. Depois, chega à casa do VIP.',
      open: [{ who: 'Imbondeiro', text: 'Sobe com calma. Eles ouvem os motores muito antes de verem os carros.', s: 5 }],
      tick: (m) => { if (m.has.has('cartao_posto')) m.done.add('cartao:atalho'); else m.done.delete('cartao:atalho'); },
      plans: { ask: 'A casa é grande e está cheia de seguranças. Como é que entras?', list: [
        { id: 'frente', name: 'Pela porta, com boa conversa', about: 'O Reis guarda o portão. Com a guia da Marta ou a medalha do Lucas, deixa-te passar. De mãos a abanar, só com gasosa, ou a trabalhar.', cost: 'Guia, medalha, 8 000 Kz ou um salo', known: () => true },
        { id: 'boiada', name: 'Atrás dos bois', about: 'O Reis está à espera dos bois do almoço. Quem os entrega entra com eles, e ninguém lhe pergunta nada enquanto estiver de colete.', cost: 'Tempo. Ganhas 6 000 Kz', known: (m) => m.done.has('sabe:gado') },
        { id: 'estrondo', name: 'Com um estrondo', about: 'Uma carga da pedreira, montada num canto do muro. Os seguranças correm quase todos para lá, e tu entras pelo portão direito ao estendal. Depois disto, ficam mais desconfiados.', cost: '8 000 Kz, ou 5 000 e um salo', known: (m) => m.done.has('sabe:paiol') || m.has.has('carga') },
        { id: 'falesia', name: 'Pela beira do abismo', about: 'O muro acaba onde começa a falésia. Não pagas nada nem falas com ninguém, mas lá dentro és um estranho até arranjares roupa.', cost: 'De graça, com risco', known: (m) => m.done.has('sabe:falesia') || read(m, 'Placa junto ao muro') },
      ] },
      tasks: [
        { id: 'sobe', text: 'Sobe a serra no jipe, até à pedreira', at: [215, -118], done: (m) => m.where.y > -24 || past(m), hints: ['Entra no jipe e sobe a serra. Vai devagar nas curvas, e apaga os faróis antes da barreira.'] },
        { id: 'colete', text: 'Veste o colete na casa dos cantoneiros', at: 'colete', when: (m) => plan(m, 'gado') || plan(m, 'boiada') || plan(m, 'estrondo'), done: (m) => vest(m) || past(m), hints: ['A casa dos cantoneiros fica na pedreira, a meio da subida. Há lá um colete pendurado: veste-o.'] },
        { id: 'paiol', plan: 'estrondo', text: 'Fala com o Mestre Inácio, no paiol, e arranja uma carga', then: ['trabalho:paiol', 'Pede a carga ao Mestre Inácio, que o trabalho está feito'], at: 'inacio', done: (m) => m.has.has('carga') || m.done.has('carga:posta'), hints: ['O Mestre Inácio toma conta do paiol, na pedreira. Compra-lhe uma carga por oito mil, ou trabalha para ele.'] },
        { id: 'bois', text: 'Toca os bois pela estrada acima, devagar e por trás', at: 'bois', when: (m) => plan(m, 'gado') || plan(m, 'boiada'), done: (m) => m.done.has('bois:passaram'), hints: ['Anda por trás dos bois, devagar. Se um deles parar, chega-te a ele e dá-lhe uma palmada.'] },
        { id: 'guarda_guia', text: 'Mostra a guia na barreira', at: [111, -112.5], when: (m) => plan(m, 'guia') && !plan(m, 'boiada'), done: past, hints: ['Pára na barreira, e mostra a guia da Dona Marta ao guarda.'] },
        { id: 'diz_senha', text: 'Mostra o cartão na barreira', at: [111, -112.5], when: (m) => plan(m, 'senha') && !plan(m, 'boiada'), done: past, hints: ['Pára na barreira, e fica quieto. Com o cartão do Armindo no bolso, só te revistam.'] },
        { id: 'volta', text: 'Dá a volta à barreira a pé, pelo trilho dos cabritos', then: ['cartao:atalho', 'Dá a volta à barreira pela garganta: o portão abre com o cartão'], at: (m) => (m.has.has('cartao_posto') ? [199, -128] : [202, -89.4]), when: (m) => plan(m, 'atalho') && !plan(m, 'boiada'), done: past, hints: ['Deixa o jipe na pedreira. O trilho dos cabritos começa ao pé do cabreiro, entre as pedras, e passa por baixo da barreira.', 'Também podes apagar a luz do posto, no quadro ao lado da estrada, e passar às escuras.'] },
        { id: 'chega', text: 'Segue a estrada até à casa do VIP', at: [0, -46], done: (m) => m.where.x < 42 && m.where.z > -60 && m.where.y > -12, hints: ['A casa do VIP fica no fim da estrada. Entra pelo portão, ou dá a volta pelo lado da falésia, onde o muro acaba.'] },
      ] },
    { title: 'A quinta', about: 'O VIP ainda dorme, e a visita está fechada no escritório. Entra, veste a roupa da casa, e serve o mata-bicho: quem serve, ouve. Precisas de saber quem é a visita, a que horas o VIP sai de cada sítio, e quem tem o cartão do cofre. Só depois mandas acordá-lo.',
      set: (m) => asleep(m),
      tick: (m) => { lifted(m); wakes(m); unmask(m); },
      open: [{ who: 'Imbondeiro', text: 'Ele ainda dorme. Entra, faz-te útil, e aprende a casa.', s: 4.5 }],
      plans: { must: true, ask: 'Enquanto o VIP andar pela casa com o Teles atrás, não chegas ao cofre nem à taça. Como é que o tiras do caminho?', list: [
        { id: 'miradouro', way: 0, name: 'No miradouro', about: 'Vai ver a serra sozinho, e falta lá um bocado de grade. O Teles fica uns passos atrás dele.', cost: 'Tens de lá estar primeiro', known: (m) => m.done.has('sabe:miradouro') },
        { id: 'piscina', way: 1, name: 'Na piscina', about: 'Agarra-se ao corrimão molhado, e o fio da bomba passa mesmo ao lado. Parece um acidente, e tu já estás longe.', cost: 'Dois minutos no terraço', known: (m) => m.done.has('sabe:piscina') },
        { id: 'cafe', way: 2, name: 'No café', about: 'Faz o café com as mãos dele e deixa a chávena na bancada. O remédio das roseiras não sabe a nada.', cost: 'Uma ida à garagem', known: (m) => m.done.has('sabe:cafe') || m.has.has('veneno') },
        { id: 'escuta', way: 3, name: 'Ouvir primeiro, decidir depois', about: 'Não lhe tocas. Esperas que ele vá ter com a visita ao escritório, e ouves os dois à porta. Ficas com a voz deles gravada.', cost: 'Paciência, à porta do escritório', known: (m) => m.done.has('sabe:visita') },
      ] },
      tasks: [
        { id: 'canto', text: 'Monta a carga num canto do muro, longe do estendal', at: [33.6, -46.8], when: (m) => plan(m, 'estrondo') && (m.has.has('carga') || m.done.has('carga:posta')), done: (m) => m.done.has('carga:rebentou') || farm(m), hints: ['Monta a carga no canto do muro mais longe do estendal. Depois afasta-te, que rebenta sozinha.'] },
        { id: 'boiada', text: 'Leva os bois até ao Reis, no portão da casa', at: 'portao1', when: herds, done: inside, hints: ['O Reis está no portão, à espera dos bois. Vai atrás deles, devagar, e entras com eles.'] },
        { id: 'corre', text: 'Entra pelo portão, enquanto correm todos para o estrondo', at: 'Portão', when: (m) => !herds(m) && plan(m, 'estrondo') && m.done.has('carga:rebentou'), done: inside, hints: ['O portão ficou sem ninguém. Entra, e vai direito ao estendal, do outro lado da casa.'] },
        { id: 'beira', text: 'Entra pela ponta do muro, onde começa a falésia', at: 'Falésia', when: (m) => !herds(m) && plan(m, 'falesia'), done: inside, hints: ['Pela falésia ninguém te vê entrar. Vai logo ao estendal buscar roupa da casa.'] },
        { id: 'entra', text: 'Mostra a guia ou a medalha ao Reis, no portão', say: (m) => (m.has.has('guia') || m.has.has('medalha') ? '' : 'Convence o Reis, no portão: dá-lhe uma gasosa, ou oferece-te para carregar as caixas'), at: 'portao1', when: (m) => !herds(m) && !plan(m, 'estrondo') && !plan(m, 'falesia'), done: inside, hints: ['Mostra a guia ou a medalha ao Reis, no portão. Sem nada na mão, paga-lhe oito mil, ou oferece-te para levar as caixas à garagem.'] },
        { id: 'farda', text: 'Veste a roupa da casa, que está no estendal', at: 'farda', done: (m) => ['pessoal', 'guarda'].includes(m.suit), hints: ['O estendal fica ao lado da casa, longe da porta. Tira de lá uma farda e veste-a.'] },
        { id: 'quem', text: 'Pergunta à lavadeira quem é a visita que chegou de noite', at: 'lavadeira', when: (m) => ['pessoal', 'guarda'].includes(m.suit), done: (m) => m.done.has('sabe:visita') || truth(m) || !man(m, 'lavadeira')?.alive, hints: ['A lavadeira está ao pé do estendal, e viu chegar a visita. Pergunta-lhe quem é.'] },
        { id: 'mesa', text: 'Serve o mata-bicho com a Dona Glória, e ouve o que dizem do cofre', at: 'empregada', when: (m) => m.suit === 'pessoal' || m.story.job?.d.id === 'mesa', done: (m) => m.done.has('trabalho:mesa'), hints: ['A Dona Glória está na cozinha. Ajuda-a a servir o mata-bicho, e ouve o que os hóspedes dizem.'] },
        { id: 'habitos', text: 'Lê a agenda do VIP, ao pé da porta da cozinha', at: 'agenda', done: (m) => m.done.has('agenda'), hints: ['A agenda do VIP está ao pé da porta da cozinha. Lê-a: tem as horas todas da manhã dele.'] },
        { id: 'sabe', text: 'Pergunta ao jardineiro onde é que o VIP fica sozinho, e escolhe', at: 'jardineiro', done: (m) => !!m.story.plan, hints: ['Fala com o jardineiro. Ele anda à volta da casa, a tratar das roseiras, e sabe onde é que o VIP fica sozinho.'] },
        { id: 'p_mir', plan: 'miradouro', text: 'Vai ver o miradouro de perto, sem que te topem', at: 'Miradouro', done: (m) => been(m, 'miradouro', 44, 14, 6), hints: ['O miradouro fica no fim do jardim. Vê onde falta a grade, e onde é que o Teles costuma parar.'] },
        { id: 'p_pis', plan: 'piscina', text: 'Liga o fio da bomba ao corrimão da piscina', at: 'bomba', done: (m) => m.done.has('bomba') || m.done.has('armadilha'), hints: ['O fio da bomba está ao lado do corrimão da piscina. Liga um ao outro, e afasta-te da água.'] },
        { id: 'p_rem', plan: 'cafe', text: 'Saca o remédio das roseiras, na garagem', at: 'veneno', done: (m) => m.has.has('veneno') || m.dosed, hints: ['O remédio das roseiras está na garagem, numa prateleira. Vai buscá-lo.'] },
        { id: 'p_cop', plan: 'cafe', text: 'Deita-o na chávena do VIP', at: 'copo', when: (m) => m.has.has('veneno') || m.dosed, done: (m) => m.dosed, hints: ['A chávena do VIP está na bancada da cozinha. Deita lá as gotas quando ninguém estiver a olhar.'] },
        { id: 'acorda', text: 'Diz à Dona Glória que pode acordar o VIP', at: 'empregada', when: (m) => m.done.has('trabalho:mesa') && m.done.has('agenda') && ready(m), done: (m) => m.done.has('gloria:vai') || m.done.has('chamado'), hints: ['Está tudo pronto. Diz à Dona Glória, na cozinha, que já pode acordar o VIP.'] },
        { id: 'avisado', text: 'Espera que a Dona Glória acorde o VIP', at: 'empregada', when: (m) => m.done.has('gloria:vai'), done: (m) => m.done.has('chamado'), hints: ['A Dona Glória foi bater à porta do quarto dele. Podes ir atrás dela, ou esperar na cozinha: ele vem cá fazer o café.'] },
      ] },
    { title: 'A taça e a verdade', about: 'O VIP acordou: café, miradouro, piscina, música, escritório, sempre por esta ordem. Faltam três coisas, e vais buscá-las uma a uma: o nome de quem abriu a arca, que está com a visita; o contrato, que está no cofre; e a taça, que está na galeria.',
      set: awake,
      open: [{ who: 'Imbondeiro', text: 'Está acordado. Faz o que tens a fazer, e não fiques a ouvir conversas.', s: 4.5 }],
      tick: (m) => { lifted(m); wakes(m); if (down(m) && !m.done.has('vip:fora')) m.flag('vip:fora'); unmask(m); if (!truth(m) || m.over) return; if (!since.has(m)) since.set(m, m.time); if (m.time - since.get(m)! > 7 && !m.done.has('varela:fugiu')) hunt(m, VOICE); },
      tasks: [
        { id: 'v_mir', text: 'Espera pelo VIP no miradouro, e dá-lhe um empurrão onde falta a grade', at: 'Miradouro', when: (m) => plan(m, 'miradouro') && !truth(m), done: down, hints: ['Depois do café, ele vai ao miradouro. O Teles fica uns passos atrás: chega lá primeiro, e espera que ele se vire para a serra.'] },
        { id: 'v_pis', text: 'Fica longe da água, e espera que o VIP vá à piscina', at: 'Piscina', when: (m) => plan(m, 'piscina') && !truth(m), done: down, hints: ['Depois do miradouro, ele vai à piscina e agarra-se ao corrimão. Não lhe toques tu.'] },
        { id: 'v_caf', text: 'Espera que o VIP beba o café, na cozinha', at: 'Cozinha', when: (m) => plan(m, 'cafe') && !truth(m), done: down, hints: ['Ele faz o café e bebe-o ali mesmo, na cozinha. Fica por perto, mas não fiques a olhar para a chávena.'] },
        { id: 'varela', text: 'Apanha o Imbondeiro, antes que ele chegue ao portão', extra: true, first: true, at: 'visita', when: (m) => truth(m) && !m.done.has('varela:fugiu'), done: (m) => m.has.has('pasta'), hints: [] },
        { id: 'alarme', text: 'Desliga os alarmes do cofre e da taça, na sala de segurança do andar de cima', at: 'alarme', when: (m) => !quiet(m), done: (m) => m.done.has('alarme') || (m.done.has('cofre') && m.has.has('taca')), hints: ['O cofre e a galeria têm alarme. Desliga-se no andar de cima: há uma escada na sala, e outra por fora, do lado da cozinha.', 'Quando o vigia sai para telefonar, a sala das câmaras fica vazia. Também podes cortar a luz da casa, no arrumo do corredor.'] },
        { id: 'voz', text: 'Ouve a conversa do VIP com a visita, à porta do escritório', then: ['vip:fora', 'Vai ao escritório, e vê quem é a visita'], at: [0.3, 20.4, 0], mark: 'Porta do escritório', when: (m) => down(m) || !['miradouro', 'piscina', 'cafe'].some((w) => plan(m, w)), done: truth, hints: [] },
        { id: 'hora', text: 'Arranja o cartão do cofre do Sarmento, e abre-o', say: (m) => (m.has.has('cartao_cofre') ? 'Passa o cartão no cofre do Sarmento, no escritório' : ''), when: truth, lock: 'cofre', at: 'cofre', done: (m) => m.done.has('cofre'), hints: ['O secretário está na copa, a ler, com o cartão no bolso. Chega-te por trás e tira-lho.', 'A Amélia deixou o cartão dela para trás. Procura na mesinha do quarto.'] },
        { id: 'papel', text: 'Tira do cofre o contrato assinado', at: 'ordem', when: (m) => m.done.has('cofre'), done: (m) => m.has.has('ordem'), hints: ['O contrato está dentro do cofre, no escritório. Diz quem assinou, e o que vinha a seguir.'] },
        { id: 'taca', text: 'Leva a Taça da Palanca, que está na galeria do andar de cima', at: 'taca', when: truth, done: (m) => m.has.has('taca'), hints: ['A taça verdadeira está sozinha, no meio da galeria, no andar de cima. É da tua aldeia.'] },
      ] },
  ],
  talks: [
    { who: 'lucas', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'bar' ? 'anda' : m.done.has('trabalho:bar') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Senta-te. A estrada está fechada outra vez, por isso o bar está aberto.', ask: [{ text: 'Xé, kota, e fecharam a estrada porquê?', go: 'fechada', once: true }, { text: 'E quem é que me ajuda a subir?', go: 'caminhos', once: true }, { text: 'Há salo pra mim no balcão?', go: 'trabalho' }, { text: 'Um cafezinho, kota.', pay: 300, go: 'cafe', once: true }, { text: 'Só entrei pra fugir do frio.' }] },
        caminhos: { shows: ['Loja da Dona Marta', 'Camião do Armindo', 'Senhor Martinho', 'Dona Rita'], text: 'Depende do que tens mais, meu filho: kumbu, costas ou paciência. A Marta passa guias. O Armindo tem um cartão, por causa do leite. O Martinho tem uns bois para entregar lá em cima. E a Rita, essa, conhece os atalhos todos.', clue: 'O Velho Lucas, sobre quem sobe à casa', ask: [{ text: 'E salo, há algum lá pra cima?', go: 'paiol', once: true }, { text: 'Tás a ver, kota? Já valeu o café.' }] },
        paiol: { shows: ['Paiol do Mestre Inácio'], text: 'Há, na pedreira velha, a meio da subida. O Mestre Inácio toma conta do paiol e paga a quem lhe carregue as caixas. Aquilo rebenta com meia montanha. Uma vez caiu lá uma, e os seguranças do Ivo correram todos para ver, até o do portão.', clue: 'O Velho Lucas, sobre o paiol da pedreira', run: (m) => m.flag('sabe:paiol'), ask: [{ text: 'Todos? Olha que mambo interessante.' }] },
        cafe: { text: 'Forte, como deve ser. Este bule veio de uma feira de velharias. Andei nisso doze anos, com um sócio que hoje manda fechar estradas.', ask: [{ text: 'O kota conhece o dono da casa grande?', go: 'socio', once: true }, { text: 'Há salo pra mim no balcão?', go: 'trabalho' }, { text: 'Tá a cuiar, este café.' }] },
        fechada: { text: 'Porque o VIP faz hoje um leilão. Só sobem convidados, e gente com cartão. Quem não tem, volta para trás.', clue: 'O Velho Lucas, sobre a estrada', ask: [{ text: 'E quem é que me ajuda a subir?', go: 'caminhos', once: true }, { text: 'O kota conhece o dono da casa grande?', go: 'socio', once: true }, { text: 'Há salo pra mim no balcão?', go: 'trabalho' }, { text: 'Tou a ver a maka.' }] },
        socio: { text: 'O Ivo? Fomos sócios numa banca de velharias. Ele ficou com a arca. Eu fiquei com a banca.', ask: [{ text: 'Que arca, kota?', go: 'arca', once: true }, { text: 'E o madié é como?', go: 'como', once: true }, { text: 'Epá, a vida é mesmo assim.' }] },
        arca: { text: 'Há vinte e cinco anos, um rapaz de óculos vendeu-nos uma arca, à pressa, sem querer recibo. Lá dentro vinha uma taça de ouro, com dois chifres no lugar das asas, e o nome de uma aldeia gravado no pé. Eu disse: isto tem dono. Ele disse: agora tem.', clue: 'O Velho Lucas, sobre a arca', ask: [{ text: 'E o madié é como?', go: 'como', once: true }, { text: 'Essa aldeia é a minha, kota.' }] },
        como: { text: 'De manhã faz tudo pela mesma ordem, como um relógio. Café, sozinho. Depois vai ver a serra, sozinho. Só depois é que deixa as pessoas aproximarem-se.', clue: 'O Velho Lucas, sobre as manhãs do VIP', run: (m) => m.flag('sabe:miradouro'), ask: [{ text: 'Valeu, kota Lucas.' }, { text: 'Há salo pra mim no balcão?', go: 'trabalho' }] },
        trabalho: { text: 'Seis pedidos, seis mil. Os camionistas estão com pressa e não vão a lado nenhum.', ask: [{ text: 'Passa pra cá o avental.', run: (m) => m.story.hire('bar') }, { text: 'Hoje não dá, kota.' }] },
        anda: { text: 'Está no balcão. A cerveja é para quem não conduz. Hoje não conduz ninguém.', ask: [{ text: 'Vou já nessa.' }, { text: 'Fico por aqui. Paga-me só o que já fiz.', run: (m) => m.story.quit() }] },
        depois: { shows: ['Portão'], text: 'Trabalhas bem. Olha, leva isto. Ganhámo-la os dois, numa feira, quando ele ainda se lembrava dos amigos. O Reis, do portão, conhece-a: o pai também lá estava.', run: (m) => { if (!m.has.has('medalha') && !m.done.has('medalha')) m.give('medalha', 'Tens a medalha que o Lucas ganhou com o Sarmento.'); m.flag('medalha'); }, ask: [{ text: 'E o madié é como, hoje em dia?', go: 'como', once: true }, { text: 'E quem é que me ajuda a subir?', go: 'caminhos', once: true }, { text: 'Ainda aguento mais uma volta.', when: (m) => !m.story.job, run: (m) => m.story.hire('bar') }, { text: 'Valeu, kota Lucas.' }] },
      } },
    { who: 'marta', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'caixas' ? 'anda' : m.has.has('guia') ? 'fim' : m.done.has('trabalho:caixas') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Bom dia. Se é pão, ainda está quente. Se é fiado, ainda está cedo.', ask: [{ text: 'É a mãe que manda a comida pra casa do VIP?', go: 'casa' }, { text: 'Pão e peixe seco, pra matar a fome.', pay: 800, go: 'levas', when: (m) => !m.has.has('comida'), run: (m) => m.give('comida') }, { text: 'Tem aí uma gazua, por acaso?', pay: 6000, go: 'levas', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Tou só a ver, mãe.' }] },
        levas: { text: 'Aí tens. Mais alguma coisa?', ask: [{ text: 'É a mãe que manda a comida pra casa do VIP?', go: 'casa' }, { text: 'É só isso mesmo.' }] },
        casa: { text: 'Todos os sábados. Quatro caixas para a cozinha dele. Hoje o meu rapaz ficou de cama, e o camião não espera a manhã toda.', clue: 'A Dona Marta, sobre as entregas', run: (m) => m.flag('sabe:guia'), ask: [{ text: 'Sem maka: eu carrego e eu subo com elas.', go: 'proposta' }, { text: 'As melhoras do candengue.' }] },
        proposta: { text: 'Tu? Carrega-as primeiro. Do passeio para o camião do Armindo. Depois falamos da guia.', ask: [{ text: 'Com o café que lhe levei, faz-me isso por sete, mãe.', pay: 7000, go: 'vende', when: (m) => m.done.has('recado:marta') }, { text: 'Bora. Onde é que elas tão?', run: (m) => m.story.hire('caixas') }, { text: 'Dou-lhe dez paus pela guia, e ficamos assim.', pay: 10000, go: 'vende' }, { text: 'Já venho, mãe.' }] },
        anda: { text: 'Estão ali fora, à porta da loja. O camião é o grande, do outro lado da estrada.' },
        feito: { shows: ['Portão'], text: 'As quatro, e direitas. Toma a guia. Na barreira mostras o papel, no portão falas com o Reis. E não provas nada pelo caminho.', run: (m) => m.give('guia', 'Tens uma guia de entrega para a cozinha do VIP.'), ask: [{ text: 'E aquele cubico, por dentro, é como?', go: 'dentro', once: true }, { text: 'Fica descansada, mãe. Chega lá tudo.' }] },
        vende: { shows: ['Portão'], text: 'Dez mil por um papel. Então as caixas levo-as eu, com esse dinheiro contrato dois rapazes. Toma.', run: (m) => m.give('guia', 'Tens uma guia de entrega para a cozinha do VIP.'), ask: [{ text: 'E aquele cubico, por dentro, é como?', go: 'dentro', once: true }, { text: 'Negócio fechado.' }] },
        dentro: { text: 'Limpa, e triste. Na sala há um relógio parado. Eu disse-lhe que o meu primo arranja relógios. Ele olhou para mim de uma maneira que nunca mais falei nisso.', clue: 'A Dona Marta, sobre o relógio' },
        fim: { text: 'Então, ainda aqui estás? O leite não sobe a serra sozinho.', ask: [{ text: 'E aquele cubico, por dentro, é como?', go: 'dentro', once: true }, { text: 'Já tou a bazar.' }] },
      } },
    { who: 'zeca', start: (m) => (m.story.job?.d.id === 'oleo' ? 'anda' : m.has.has('gasolina') || m.done.has('atestado') ? 'fim' : m.done.has('trabalho:oleo') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Aquele jipe é teu? Bonito. Pena não andar.', ask: [{ text: 'Tou seco, mestre. Preciso de gasolina.', go: 'gasolina' }, { text: 'O mestre costuma subir à casa do VIP?', go: 'casa', once: true }, { text: 'Calma, que ele ainda anda.' }] },
        gasolina: { text: 'Gasolina há pouca, e o homem lá de cima compra-a quase toda. Tenho um bidão. Nove mil. Ou ajudas-me com aquelas latas.', ask: [{ text: 'E com a birra que te levei, mestre? Seis paus.', pay: 6000, go: 'vende', when: (m) => m.done.has('recado:zeca') }, { text: 'Toma lá os nove paus. Tou com pressa.', pay: 9000, go: 'vende' }, { text: 'Nove paus? Mais vale suar. Que latas são?', go: 'latas' }, { text: 'Xé, isso é assalto.' }] },
        latas: { text: 'Cinco latas de óleo, do camião do Armindo para aqui. As minhas costas agradecem, e o bidão é teu.', ask: [{ text: 'Vou já nessa.', run: (m) => m.story.hire('oleo') }, { text: 'Afinal prefiro pagar.', go: 'gasolina' }] },
        anda: { text: 'O camião está do outro lado da estrada. Deixa as latas aqui à entrada.' },
        feito: { text: 'Cinco. Certinho. Toma o bidão, e devolve-mo vazio. Se não voltares, também não faz mal, que é do VIP.', run: (m) => m.give('gasolina', 'Tens um bidão de gasolina. Falta deitá-la no jipe.'), ask: [{ text: 'E a casa do VIP, é como?', go: 'casa', once: true }, { text: 'Valeu, mestre.' }] },
        vende: { text: 'Toma. Vinte litros. Dá para subir. Descer é de graça.', run: (m) => m.give('gasolina', 'Tens um bidão de gasolina. Falta deitá-la no jipe.'), ask: [{ text: 'E a casa do VIP, é como?', go: 'casa', once: true }, { text: 'Valeu, mestre.' }] },
        casa: { text: 'Fui lá arranjar a bomba da piscina. Deixei um fio à vista e disse-lhes que era perigoso. Aposto que ainda lá está.', clue: 'O Mestre Zeca, sobre a bomba da piscina', run: (m) => m.flag('sabe:piscina'), ask: [{ text: 'E a minha gasolina?', go: 'gasolina', when: (m) => !m.has.has('gasolina') && !m.done.has('atestado') }, { text: 'Olha que mambo bom de saber.' }] },
        fim: { text: 'Nas curvas, primeira e segunda. Os travões que rezem.', ask: [{ text: 'E a casa do VIP, é como?', go: 'casa', once: true }, { text: 'Fica bem, mestre.' }] },
      } },
    { who: 'camionista', start: (m) => (m.done.has('sabe:senha') && m.has.has('cartao_posto') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Quatro horas parado. O leite dos outros é que paga.', ask: [{ text: 'E na barreira, lá em cima, pedem o quê?', go: 'posto' }, { text: 'Passas lá bué de vezes?', go: 'vezes', once: true }, { text: 'Força aí, mano.' }] },
        vezes: { text: 'Duas por dia. Um deles conta os carros pelo barulho. Sabe quem vem antes de o ver.', clue: 'O Armindo, sobre os seguranças da barreira', ask: [{ text: 'E pedem-te o quê?', go: 'posto' }, { text: 'Boa viagem, mano.' }] },
        posto: { text: 'Um cartão. Deram-me este por causa do leite. E isto não se empresta a um estranho.', run: (m) => m.flag('sabe:palavra'), ask: [{ text: 'Toma três paus, pra uma gasosa.', pay: 3000, go: 'senha' }, { text: 'Tás fobado? Trouxe pão e peixe seco.', when: (m) => m.has.has('comida'), go: 'come' }, { text: 'Tá certo. Boca é pra guardar.' }] },
        come: { text: 'Meu irmão, há quatro horas que não como. Senta-te aqui.', run: (m) => m.has.delete('comida'), ask: [{ text: 'Come à vontade. E então, emprestas-me o tal cartão?', go: 'senha' }] },
        senha: { text: 'Leva-o lá. Abre-te a barreira, e abre o portão da garganta. Mas amanhã quero-o aqui, inteiro, que o leite não sobe sozinho.', run: (m) => { m.flag('sabe:senha'); m.give('cartao_posto', 'Tens o cartão da barreira, emprestado pelo Armindo.'); }, ask: [{ text: 'Nunca falámos, mano.' }] },
        fim: { text: 'Já te disse mais do que devia. Se te perguntarem, estivemos a falar de pneus.' },
      } },
    { who: 'vendedora', calls: true, start: 'ola',
      nodes: {
        ola: { text: 'Leva água, meu filho. E buzina aos bois, que eles dormem no meio da estrada!', ask: [{ text: 'Uma água fresca, mãe.', pay: 200, go: 'agua', once: true }, { text: 'Não há outro caminho lá pra cima?', go: 'caminho', once: true }, { text: 'Valeu, mãe.' }] },
        agua: { shows: ['Entrada da garganta'], text: 'Fecharam a estrada lá em cima. Mas há quem passe por trás, pela garganta. Entra-se pela pedreira velha, e há um portão que só abre com cartão.', clue: 'A Dona Rita, sobre a garganta', run: (m) => m.flag('sabe:garganta'), ask: [{ text: 'E quem não tem cartão, mãe?', go: 'numeros', once: true }, { text: 'Assim já gosto. Valeu.' }] },
        caminho: { text: 'Há sempre outro caminho. Mas de garganta seca não me lembro.', ask: [{ text: 'Tá bem, tá bem. Uma água, mãe.', pay: 200, go: 'agua', once: true }, { text: 'Fica pra depois.' }] },
        numeros: { shows: ['Cabreiro'], text: 'Quem não tem cartão vai atrás dos cabritos. Há um trilho entre as pedras, mesmo ao lado da pedreira. Fala com o cabreiro, que ele mostra-te onde começa.', clue: 'A Dona Rita, sobre quem não tem cartão', run: (m) => m.flag('sabe:trilho') },
      } },
    { who: 'cabreiro', start: 'ola',
      nodes: {
        ola: { text: 'De jipe até aqui? Os meus cabritos chegaram primeiro.', ask: [{ text: 'E eles sobem por onde, kota?', go: 'trilho' }, { text: 'E lá em cima, na casa grande, também entram?', go: 'muro', once: true }, { text: 'Cabritos de respeito.' }] },
        trilho: { shows: ['Trilho dos cabritos'], text: 'Por aqui, entre as pedras. Vão dar mesmo por baixo do muro da estrada de cima. Os seguranças olham para a estrada, nunca para o chão.', clue: 'O cabreiro, sobre o atalho', run: (m) => m.flag('sabe:trilho'), ask: [{ text: 'E lá em cima, na casa grande, também entram?', go: 'muro', once: true }, { text: 'Valeu, kota.' }] },
        muro: { shows: ['Falésia'], text: 'Entram e saem, e ninguém lhes pede papéis. O muro da casa grande também tem fim: acaba na falésia. Quem não tem medo de olhar para baixo passa por ali.', clue: 'O cabreiro, sobre o muro da casa', run: (m) => m.flag('sabe:falesia') },
      } },
    { who: 'viz3', reach: 3.1, start: (m) => (m.done.has('bois:meus') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Os meus bois conhecem esta estrada melhor do que os condutores.', ask: [{ text: 'E os bois tão onde, kota?', go: 'onde' }, { text: 'Isso acredito.' }] },
        onde: { shows: ['Bois do Martinho'], text: 'Quatro estão lá em cima, na pedreira. Subi-os ontem, torci o pé, e voltei de boleia. O VIP já os pagou, são para o almoço do leilão, e eu aqui sentado a olhar para a estrada.', clue: 'O Senhor Martinho, sobre os bois', run: (m) => m.flag('sabe:gado'), ask: [{ text: 'E os seguranças deixam passar um homem com bois?', go: 'passam', once: true }, { text: 'Deixa comigo, kota. Eu levo-os.', go: 'acordo' }, { text: 'As melhoras desse pé.' }] },
        passam: { shows: ['Casa dos cantoneiros'], text: 'Com bois à frente e colete de cantoneiro nas costas? Até levantam a barreira depressa, para não sujarem as botas. O colete está na casa dos cantoneiros, na pedreira. Está sempre aberta.', clue: 'O Senhor Martinho, sobre a barreira', ask: [{ text: 'Então tá fechado. Eu levo-os.', go: 'acordo' }, { text: 'Vou pensar nesse mambo.' }] },
        acordo: { shows: ['Bois do Martinho', 'Casa dos cantoneiros'], text: 'Boa! Então ouve: vai atrás deles, nem colado, nem a correr. O que fincar os pés leva uma palmada. Entregas ao Reis, no portão da casa, e ele paga-te seis mil. E não os assustes, que boi com medo não sobe, foge.', clue: 'O Senhor Martinho, sobre tocar os bois', run: (m) => m.flag('bois:meus'), ask: [{ text: 'Sem maka, kota. Chegam lá os quatro.' }] },
        fim: { text: 'Então, ainda cá andas? Os bois estão na pedreira, a comer o que não é deles.' },
      } },
    { who: 'inacio', reach: 2.8, start: (m) => (m.story.job?.d.id === 'paiol' ? 'anda' : m.has.has('carga') || m.done.has('carga:posta') ? 'fim' : m.done.has('trabalho:paiol') && !m.done.has('inacio:pago') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Cuidado com os pés. Aqui, quem tropeça só tropeça uma vez.', run: (m) => m.flag('sabe:paiol'), ask: [{ text: 'O mestre tem salo?', go: 'salo', when: (m) => !m.done.has('trabalho:paiol') }, { text: 'E uma carga destas, custa quanto?', go: (m) => (vest(m) ? 'preco' : 'colete') }, { text: 'Já cá não tou.' }] },
        salo: { text: 'Cinco caixas, da porta do paiol até à rocha do fundo. Devagarinho, como quem leva um candengue ao colo. Pago-te cinco mil, e escusas de vir de colete.', ask: [{ text: 'Bora nessa.', run: (m) => m.story.hire('paiol') }, { text: 'Tenho amor à vida, mestre.' }] },
        anda: { text: 'Ainda faltam caixas. E não me arrastes isso no chão, que eu tenho netos.' },
        feito: { text: 'Mãos firmes! Já vi engenheiros a tremer mais do que tu. Diz lá o que é que queres, que eu a ti faço-te um preço de amigo.', run: (m) => m.flag('inacio:pago'), ask: [{ text: 'Quero uma carga dessas.', go: (m) => (vest(m) ? 'amigo' : 'colete') }, { text: 'O kumbu já me chega.' }] },
        colete: { shows: ['Casa dos cantoneiros'], text: 'Vender isto a um tipo de camisa lavada? Nem morto. Só a quem trabalha na estrada. O colete está na casa aqui ao lado. Eu não disse nada, e tu não ouviste nada.', clue: 'O Mestre Inácio, sobre quem pode comprar', ask: [{ text: 'Apanhei a ideia, mestre.' }] },
        preco: { text: 'Oito mil. Tem um relógio: montas, carregas, e tens quarenta segundos para estares longe. Faz mais barulho do que estrago.', ask: [{ text: 'Toma lá os oito paus.', pay: 8000, go: 'vende' }, { text: 'Xé, mestre, isso tá puxado. Não há salo?', go: 'salo', when: (m) => !m.done.has('trabalho:paiol') }, { text: 'E preço de amigo, não há?', go: 'amigo', when: (m) => m.done.has('trabalho:paiol') }, { text: 'Fica pra depois.' }] },
        amigo: { text: 'Carregaste-me as caixas sem uma asneira. Para ti são cinco mil, e não contas a ninguém. Montas, carregas no relógio, e tens quarenta segundos para estares longe.', ask: [{ text: 'Fechado. Cinco paus.', pay: 5000, go: 'vende' }, { text: 'Deixa-me contar o kumbu.' }] },
        vende: { text: 'Toma lá. E um conselho de graça: quem ouve um estrondo corre para ele. Por isso, mete-o bem longe do sítio onde queres estar.', clue: 'O Mestre Inácio, sobre os estrondos', run: (m) => m.give('carga', 'Tens uma carga da pedreira. Só passas a barreira com ela se fores de colete.'), ask: [{ text: 'E na barreira, não me sacam isto?', go: 'barreira', once: true }, { text: 'Valeu, mestre. Nunca nos vimos.' }] },
        barreira: { text: 'De colete vestido, é ferramenta de trabalho. Sem colete, é cadeia.', clue: 'O Mestre Inácio, sobre a barreira' },
        fim: { text: 'Isso não se guarda no bolso para sempre. Usa-a, ou devolve-ma.' },
      } },
    { who: 'portao1', when: (m) => !m.done.has('portao:entrou') && m.where.z < -42, start: (m) => (m.has.has('guia') ? 'guia' : m.has.has('medalha') ? 'medalha' : 'ola'),
      nodes: {
        ola: { text: 'Isto não é um miradouro. O que é que queres?', ask: [{ text: 'Toma lá oito paus de gasosa, e não me viste.', pay: 8000, go: 'paga' }, { text: 'As caixas da Dona Marta tão aí à entrada. Eu levo-as à garagem, e tu deixas-me passar.', go: 'troca' }, { text: 'Desculpa lá, mano, enganei-me no caminho.' }] },
        guia: { text: 'A guia da Marta. Até que enfim. As caixas já subiram, estão aí à entrada. Leva-as para a garagem, e não andes a passear pela casa.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }, ask: [{ text: 'É já, chefe.', run: (m) => m.story.hire('entrega') }] },
        medalha: { text: 'Onde é que arranjaste isso? O meu pai tem uma fotografia com essa medalha. Entra. Mas não te demores, e não digas a ninguém que fui eu.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }, ask: [{ text: 'Tamos juntos, mano. Bico calado.' }] },
        paga: { text: 'Eu não vi nada. Aliás, eu nunca vejo nada, é por isso que ainda cá estou.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); } },
        troca: { text: 'Eu não vi nada. Aliás, eu nunca vejo nada, é por isso que ainda cá estou.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }, ask: [{ text: 'É já, chefe.', run: (m) => m.story.hire('entrega') }] },
      } },
    { who: 'lavadeira', start: 'ola',
      nodes: {
        ola: { text: 'Hoje é dia de lençóis. E de visitas, que é a mesma coisa.', ask: [{ text: 'Mandaram-me ajudar, mas não me deram roupa.', go: 'farda', when: (m) => m.suit === 'campo' || vest(m) }, { text: 'E a tal visita, quem é?', go: 'visita', once: true }, { text: 'Bom salo, mãe.' }] },
        farda: { shows: ['Estendal'], text: 'Mandam-nos sempre sem nada. Tira a que está na ponta do estendal. Ainda está húmida, mas o senhor Sarmento também não abraça ninguém.', clue: 'A lavadeira, sobre a roupa da casa' },
        visita: { text: 'Um senhor da cidade, de óculos. Chegou de noite e não disse o nome. Tem uma voz bonita, dessas da rádio.', clue: 'A lavadeira, sobre a visita', run: (m) => m.flag('sabe:visita') },
      } },
    { who: 'jardineiro', start: 'ola',
      nodes: {
        ola: { text: 'Não pises as roseiras. Custam mais do que eu.', ask: [{ text: 'Xé, e dás-lhes o quê, pra ficarem assim?', go: 'remedio', once: true }, { text: 'O dono gosta assim tanto de rosas?', go: 'amelia', once: true }, { text: 'E o patrão, de manhã, anda por onde?', go: 'manha', once: true }, { text: 'Com licença, kota.' }] },
        remedio: { shows: ['Garagem'], text: 'Um remédio que não cheira a nada e dá um sono dos diabos. Uma vez caiu-me uma gota no chá, e dormi a tarde toda em cima das roseiras. Está na garagem, na bancada.', clue: 'O jardineiro, sobre o remédio das roseiras', run: (m) => m.flag('sabe:cafe') },
        manha: { shows: ['Miradouro', 'Piscina'], text: 'Primeiro o café, que faz ele. Depois vai ao miradouro, que tem lá um bocado sem grade e só uma corda. A seguir mete-se na piscina, agarrado ao corrimão, com os fios da bomba ali ao pé. Um dia ainda há uma desgraça.', clue: 'O Senhor Tiago, sobre as manhãs do VIP', run: (m) => { m.flag('sabe:miradouro'); m.flag('sabe:piscina'); } },
        amelia: { text: 'A senhora Amélia é que gostava. Foi-se embora há nove anos, a meio de uma manhã. Desde esse dia, há um relógio naquela casa que não anda.', clue: 'O jardineiro, sobre a senhora Amélia' },
      } },
    { who: 'empregada', when: (m) => (m.suit === 'pessoal' || m.suit === 'guarda') && (!m.done.has('gloria:vai') || m.done.has('chamado')), start: (m) => (m.done.has('chamado') ? 'fim' : m.story.job?.d.id === 'mesa' ? 'anda' : m.done.has('trabalho:mesa') ? (m.done.has('agenda') && ready(m) ? 'acorda' : 'depois') : 'ola'),
      nodes: {
        ola: { text: 'És o novo? Chegas tarde. O secretário já tocou duas vezes, e os hóspedes estão na varanda sem nada na mão.', ask: [{ text: 'Deixa comigo, eu levo.', run: (m) => m.story.hire('mesa') }, { text: 'E o patrão, onde é que anda?', go: 'dono', once: true }] },
        dono: { text: 'Esse dorme até eu lhe bater à porta. Mais ninguém pode. E o café faz ele, com as mãos dele, que não confia nas nossas.', clue: 'A Dona Glória, sobre o senhor Sarmento', ask: [{ text: 'Tá certo. O resto levo eu.', run: (m) => m.story.hire('mesa') }] },
        anda: { text: 'Está tudo em cima da bancada. Não entornes, e não fiques a ouvir.' },
        depois: { text: 'Muito bem. Agora descansa um bocado, e não mexas na chávena dele.', ask: [{ text: 'E ele aponta as horas onde?', go: 'agenda', once: true }, { text: 'Nem lhe toco, mãe.' }] },
        agenda: { shows: ['agenda'], text: 'Na entrada, em cima do móvel. Até a hora de estar triste ele lá escreve.', clue: 'A Dona Glória, sobre a agenda' },
        acorda: { text: 'Está tudo pronto, e o sol já nasceu. Vou bater-lhe à porta?', ask: [{ text: 'Vai lá, que ele não gosta de esperar.', run: (m) => { m.flag('gloria:vai'); m.note('A Dona Glória vai ao quarto, bater-lhe à porta.', 5); } }, { text: 'Aguenta só mais um bocado.' }] },
        fim: { text: 'Ele está de mau humor. Hoje tudo está de mau humor. Faz o teu trabalho e não olhes para ele.' },
      } },
  ],
  jobs: [
    { id: 'bar', kind: 'serve', n: 6, pay: 6000, wait: 95, room: 10, drinks: [{ name: 'cerveja', at: [286.54, 39.65] }, { name: 'gasosa', at: [284.71, 39.15] }, { name: 'café', at: [282.88, 38.64] }],
      seats: [{ at: [287.35, 37.49], who: 'bar_a', name: 'Mesa dos camionistas', heads: 3 }, { at: [284.95, 36.41], who: 'bar_b', name: 'Mesa da porta', heads: 2 }, { at: [281.95, 35.99], who: 'bar_c', name: 'Mesa do canto', heads: 2 }],
      errands: [
        { who: 'marta', want: [['café', 1]], after: 3, text: 'Recado do Velho Lucas: um café para a Dona Marta, da loja ao lado. Aproveita enquanto as mesas bebem.', run: (m) => m.note('A Dona Marta aqueceu as mãos na chávena. Quando for para falar de preços, vai lembrar-se disso.', 5) },
        { who: 'zeca', want: [['cerveja', 1]], after: 3, text: 'E uma cerveja para o Mestre Zeca, na oficina do outro lado da estrada.', run: (m) => m.note('O Mestre Zeca limpou as mãos só para pegar no copo. A gasolina já não te custa o mesmo.', 5) },
      ],
      hear: [{ after: 2, who: 'Camionista', voice: 't2', text: 'Os homens que arranjam a estrada passam em todo o lado. Ninguém pede cartão a quem traz um colete cor de laranja.', clue: 'Conversa no bar, sobre os cantoneiros' }, { after: 4, who: 'Cliente', voice: 't1', text: 'Uma vez a luz da serra foi-se. Os seguranças ficaram meia hora às aranhas, a gritar uns com os outros.', clue: 'Conversa no bar, sobre a luz da serra' }] },
    { id: 'oleo', kind: 'haul', from: [308.4, 24.2], to: [294.0, 16.4], n: 5, pay: 0, what: 'latas de óleo', model: 'jerrican', pair: true },
    { id: 'caixas', kind: 'haul', from: [297.8, 36.6], to: [308.0, 25.4], n: 4, pay: 2000, what: 'caixas' },
    { id: 'paiol', kind: 'haul', from: [214.6, -125.0], to: [205.8, -133.4], n: 5, pay: 5000, what: 'caixas', arms: 1, care: 'Devagar com isso! Quem corre com uma caixa destas perde 500 Kz, e talvez a sobrancelha.' },
    { id: 'entrega', kind: 'haul', from: [-5.4, -40.6], to: [-24.6, -2.4], n: 4, pay: 3000, what: 'caixas', cart: [-6.8, -39.6, -0.4] },
    { id: 'mesa', kind: 'serve', n: 6, pay: 0, wait: 130, room: 8, reach: 1.5, drinks: [{ name: 'café', at: [-8.3, 11.6] }, { name: 'pão', at: [-7.4, 11.6] }, { name: 'fruta', at: [-6.5, 11.6] }],
      seats: [{ at: [9.4, 29.0], who: 'chefe', name: 'O hóspede, na varanda', heads: 2 }, { at: [11.0, 30.7], who: 'senhora', name: 'A senhora, na varanda', heads: 2 }, { at: [-4.6, 12.9], who: 'secretario', name: 'O secretário, na copa', heads: 2 }],
      hear: [{ after: 2, who: 'O hóspede', voice: 't1', text: 'O miradouro devia ter uma grade nova. Aquela corda não segura nem um cabrito.', clue: 'Conversa na varanda, sobre o miradouro' }, { after: 4, who: 'O secretário', voice: 't2', text: 'O cofre dele só abre com este cartão que trago no bolso. Havia outro, o da mulher. Desde que ela se foi embora, nunca mais ninguém o viu.', clue: 'O secretário, sobre o cofre' }, { after: 5, who: 'A visita', voice: 'controlo', text: 'Sim. O Palanca já está na serra. Quando ele acabar, a taça é minha.', clue: 'Uma voz, por trás da porta do escritório' }] },
  ],
  places: [
    { name: 'Bar do Velho Lucas', at: [284, 35.6], icon: 'bar' }, { name: 'Loja da Dona Marta', at: [296, 38.4], icon: 'loja' }, { name: 'Oficina do Zeca', at: [294, 15.4], icon: 'oficina' }, { name: 'Camião do Armindo', at: [309.6, 22.6], icon: 'camiao' }, { name: 'Dona Rita', at: [276.4, 0.2], icon: 'pessoa' }, { name: 'Senhor Martinho', at: [311.6, 36.8], icon: 'pessoa' }, { name: 'Cabreiro', at: [206.6, -90.4], icon: 'pessoa' }, { name: 'Paiol do Mestre Inácio', at: [214.6, -126.6], icon: 'trabalho', after: 'sabe:paiol' }, { name: 'Bois do Martinho', at: [205, -126], icon: 'pessoa', after: 'sabe:gado' },
    { name: 'Casa dos cantoneiros', at: [212.8, -132.6], icon: 'roupa' }, { name: 'Portão', at: [0, -43], icon: 'porta' }, { name: 'Garagem', at: [-28, -4], icon: 'trabalho' }, { name: 'Estendal', at: [-26, 33.6], icon: 'roupa' }, { name: 'Cozinha', at: [-8, 11.4], icon: 'bar' }, { name: 'Piscina', at: [-3, 29], icon: 'barco', after: 'sabe:piscina' }, { name: 'Miradouro', at: [44, 14], icon: 'pessoa', after: 'sabe:miradouro' }, { name: 'Entrada da garganta', at: [197, -130], icon: 'porta', after: 'sabe:garganta' }, { name: 'Trilho dos cabritos', at: [202, -89.4], icon: 'escada', after: 'sabe:trilho' }, { name: 'Falésia', at: [39, -52], icon: 'escada', after: 'sabe:falesia' },
  ],
};
