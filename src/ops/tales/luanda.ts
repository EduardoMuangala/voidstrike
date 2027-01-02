import { hunt, pick, type Hunt } from './acao';
import { left, man } from './ajuda';
import { rings } from './recado';
import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';
import { nameBoard } from '../signs';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe, size: /convidada|teresa|ines|sandra/.test(model) ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })], ...o });
const passer = (id: string, model: string, voice: string, z: number, a: number, b: number): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, size: /convidada|teresa|ines|sandra/.test(model) ? 0.94 : 1, safe: [a, z], stops: [f(a, z, { wait: 3 }), f((a + b) / 2, z, { wait: 0.1 }), f(b, z, { wait: 6, act: 'phone' }), f((a + b) / 2 + 3, z, { wait: 0.1 })] });
const staff = (m: Mission) => m.suit === 'empregado';
/** Asked twice and wrong twice: the man from the launch smells a rat, and runs with the case under his arm. */
const RUNS: Hunt = {
  id: 'estafeta', who: 'estafeta', way: [[14, 46], [14, 33], [2, 29.4], [-14, 28.2], [-30, 27.4], [-46, 29]], go: 'O homem da lancha desconfiou, e fugiu com a mala pela praia! Apanha-o!',
  got: (m) => { m.give('mala', 'Tens a mala do homem da lancha.'); m.flag('lancha:zangado'); m.note('«Leva, leva! Eu só faço entregas!» E desapareceu na areia.', 5); m.later(2.5, () => { const g = man(m, 'estafeta'); g?.set_off([{ at: [-46, 29] }], 3); m.later(12, () => g?.enter(false, m.s.level)); }); },
  lost: (m) => { m.flag('lancha:zangado'); man(m, 'estafeta')?.enter(false, m.s.level); m.note('Atirou a mala para trás das costas e sumiu-se no escuro. Ficou caída no pontão, onde ele estava.', 6); },
};
const hasCase = (m: Mission) => m.has.has('mala') || m.has.has('mala_chao');
/** The third song on the record, by lot. It is also what somebody in a boat wants to hear. */
const FAIXAS = ['Maré cheia', 'Lua nova', 'Vento sul', 'Areia quente'];
const song = (m: Mission) => FAIXAS[Number(m.s.secret.vez)];
const been = (m: Mission, id: string, x: number, z: number, r: number) => { if (Math.hypot(m.where.x - x, m.where.z - z) < r) m.done.add('visto:' + id); return m.done.has('visto:' + id); };
const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
/** Has he read what is written there? */
const read = (m: Mission, title: string) => m.notes.some((n) => n.title === title);
/** Is what he has settled on waiting for the owner: in his glass, on his stage, at the end of his pier, or behind his door? */
const ready = (m: Mission) => (plan(m, 'copo') ? m.has.has('veneno') || m.dosed : plan(m, 'palco') ? m.done.has('cabo') : plan(m, 'pontao') ? m.done.has('visto:pontao') || hasCase(m) : plan(m, 'contas') ? m.has.has('cartao') : false);

/** The island: get hired, serve the house, open the office, and only then send for its owner. */
export const LUANDA: Tale = {
  money: 2000,
  brief: [
    'O Mestre Firmino contou-te: obrigaram-no a marcar uma cópia da Taça da Palanca, e ele partiu-lhe um chifre de propósito. Um homem de óculos levou-a ao Dário Fontes, numa mala castanha.',
    'O Dário anda a vender as cópias no clube dele, na Ilha, a gente com bué de kumbu que paga para guardar segredo. Hoje a casa faz anos, mas ele só aparece quando a pista está cheia. Tens até lá para seres da casa.',
    'À porta revistam toda a gente. Pelo beco entra o pessoal, e hoje faltam empregados. No escritório dele, a taça marcada está à vista, em cima do cofre. O telemóvel das contas está lá dentro.',
  ],
  intro: {
    story: [
      'Tiraste o Mestre Firmino do Mussulo, e ele contou-te o resto. Obrigaram-no a marcar uma cópia da Taça da Palanca, para enganar ao perto. Marcou-a com um chifre partido. Quem souber ler, sabe que é falsa. Levou-a um homem de óculos, para esta casa.',
      'O dono é o Dário Fontes, do clube Maré Alta, na Ilha. É ele quem vende as cópias em Luanda. Cada cliente paga bué de kumbu e jura segredo, porque acha que a dele é a única. Hoje o clube faz anos, e a casa vai rebentar.',
      'O Dário só aparece quando a pista está cheia. À porta revistam até a alma. Mas a gerente despediu dois empregados ontem, e quem anda de bandeja na mão passa por todo o lado.',
    ],
    you: 'O Imbondeiro quer o telemóvel das contas, sem o abrires. Tu queres mais: a taça do chifre partido, que é a prova de que as outras são falsas, e um nome. Alguém as manda fazer.',
    goal: 'Entra para o pessoal do clube, leva do escritório a taça do chifre partido, que está em cima do cofre, e o telemóvel das contas, que está lá dentro, e faz com que o Dário não acabe a noite.',
    lead: 'Estás na avenida, em frente ao clube. A Tia Guida tem o quiosque, e é lá que o pessoal do clube bebe o café. Vai falar com ela.',
  },
  limit: { min: [80, 65, 50], by: 'A festa está quase a acabar', why: 'Depois do bolo, o Dário mete-se na lancha com o kumbu da noite, e só volta para o mês que vem.', late: 'A música parou, os convidados foram para o cubico, e o Dário já vai longe, na lancha.' },
  life: {
    lanes: [
      { model: 'candongueiro', path: [[186, -39.6], [-186, -39.6]], speed: 9, n: 2, lamps: true }, { model: 'jipe', path: [[186, -39.6], [-186, -39.6]], speed: 12, n: 1, lamps: true }, { model: 'autocarro', path: [[-186, -36.8], [186, -36.8]], speed: 8, n: 1, lamps: true },
      { model: 'candongueiro', path: [[-186, -36.95], [186, -36.95]], speed: 8.5, n: 2, lamps: true }, { model: 'jipe', path: [[-186, -36.95], [186, -36.95]], speed: 10.5, n: 1, lamps: true },
      { model: 'mota_gente', path: [[186, -39.8], [-186, -39.8]], speed: 11, n: 2, lamps: true }, { model: 'mota_gente', path: [[-186, -36.7], [186, -36.7]], speed: 10, n: 1, lamps: true }, { model: 'turismo', path: [[186, -39.6], [-186, -39.6]], speed: 10, n: 1, lamps: true },
      { model: 'lancha', path: [[-180, 118], [-40, 96], [90, 102], [180, 124]], speed: 8, n: 1, y: -1.55, boat: true }, { model: 'canoa', path: [[160, 74], [40, 70], [-60, 76], [-160, 72]], speed: 1, n: 2, y: -1.2, boat: true },
    ],
    ride: { model: 'jipe', path: [[150, -39.35], [24, -39.35], [10, -38.6], [2.4, -35.2]], out: [0.6, -32.2] },
  },
  goods: {
    disco: { name: 'Disco do DJ Fernando', look: (s) => `Na capa, a lápis: «1. Areal. 2. Farol velho. 3. ${FAIXAS[Number(s.vez)]}, a dele».` },
    escutas: { name: 'Três escutas', look: 'Do tamanho de um botão. Coladas por baixo de uma mesa, ninguém as vê.' },
    cartao_cofre: { name: 'Cartão do cofre', look: 'Preto, com uma onda dourada. «Clube Maré Alta. Escritório: cofre.» É só passá-lo.' },
    mala: { name: 'Mala do homem da lancha', look: 'Notas novas, e uma folha: «Moreira, Maiombe. Doze.» Doze quê, não diz.' },
  },
  misses: [{ tag: 'contas', item: 'telemovel', say: 'O cofre! Quem é que esteve aqui dentro?' }],
  people: [
    { id: 'guida', role: 'civil', model: 'empregada', suit: 'bar', voice: 'f2', name: 'Tia Guida', size: 0.95, safe: [-20.4, -47.8], stops: [f(-20.6, -47.0, { face: N, act: 'work', wait: 26 }), f(-19.9, -47.3, { face: W, act: 'work', wait: 12 })] },
    { id: 'quim', role: 'civil', model: 'jardineiro', suit: 'loja', voice: 't1', name: 'Mestre Joaquim', safe: [-40.4, -47.6], stops: [f(-38.1, -47.45, { face: W, act: 'sit', also: 'work', wait: 70 })] },
    { id: 'adao', role: 'civil', model: 'convidado', suit: 'loja', voice: 't2', name: 'Adão', safe: [34.4, -47.4], stops: [f(33.6, -45.7, { face: N, act: 'cross', wait: 30 }), f(32.6, -46.6, { face: S, act: 'work', wait: 9 })] },
    { id: 'alda', role: 'civil', model: 'conferente', suit: 'gerente', voice: 'f2', name: 'Dona Alda', size: 0.97, safe: [-12.0, -17.0], stops: [f(-29.0, -28.4, { face: S, act: 'phone', wait: 40 }), f(-26.4, -28.8, { face: 2.6, act: 'back', wait: 14 })] },
    seat('quiosque1', 'henrique', 't1', -16.40, -45.36, -16.9, -45.7, [-30, -46]), seat('quiosque2', 'operario2', 't2', -15.01, -46.12, -14.5, -45.8, [-30, -46]), seat('quiosque3', 'convidada2', 'f1', -23.80, -45.36, -24.3, -45.7, [-30, -46]), seat('quiosque4', 'convidada', 'f1', -17.41, -46.03, -16.9, -45.7, [-30, -46]), seat('quiosque5', 'convidado', 't1', -24.81, -46.03, -24.3, -45.7, [-30, -46]),
    seat('sala1', 'convidado', 't2', 14.09, -19.48, 13.4, -19.0, [24, -22]), seat('sala2', 'teresa', 'f1', 12.92, -19.69, 13.4, -19.0, [24, -22]), seat('sala3', 'convidada2', 'f1', 9.03, -19.75, 8.2, -19.6, [24, -22]), seat('sala4', 'convidado', 't1', 19.02, -20.13, 18.6, -19.4, [24, -22]),
    { id: 'pe1', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't1', safe: [2.4, -21], stops: [f(2.5, -7.0, { face: -2.2, act: 'drink', wait: 60 }), f(4.2, -10.6, { face: S, act: 'phone', wait: 16 })] },
    { id: 'pe2', role: 'civil', model: 'convidada', suit: 'cliente', voice: 'f1', size: 0.94, safe: [2.4, -22], stops: [f(-10.6, -6.6, { face: 2.2, act: 'drink', wait: 999 })] },
    { id: 'chega1', role: 'civil', model: 'convidada2', suit: 'cliente', voice: 'f1', size: 0.94, safe: [6, -31], stops: [f(7.4, -31.4, { face: E, act: 'phone', wait: 12 }), f(1.1, -20.2, { face: N, act: 'back', wait: 6 }), f(2.2, -11.2, { face: N, act: 'talk', wait: 26 }), f(0.6, -21.4, { wait: 0.2 })] },
    { id: 'estafeta', role: 'civil', model: 'operario2', suit: 'pescador', voice: 't2', name: 'Homem da lancha', from: 3, until: 3, safe: [14, 60], stops: [f(14.0, 59.0, { face: S, act: 'back', wait: 999 })] },
    passer('rua1', 'teresa', 'f1', -31.4, 40, -22), passer('rua2', 'bruno', 't1', -30.4, -20, 38), passer('rua3', 'operario', 't2', -44.7, 28, -12),
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    d.start = [9.4, -44.8, 0.5];
    d.scene = 'farol';
    for (const id of ['dario', 'teixeira']) p(id).from = 4;
    Object.assign(p('zungueira'), { name: 'Dona Fátima' });
    Object.assign(p('motorista'), { name: 'Nelo' });
    Object.assign(p('barman'), { name: 'Abílio' });
    Object.assign(p('dj'), { name: 'DJ Fernando' });
    Object.assign(p('servico'), { name: 'Januário' });
    d.items.push({ id: 'taca_falsa', model: 'taca', at: [-26.3, 18.3], y: 0.66, turn: 2.36, need: true, goal: 'Leva a taça do chifre partido, de cima do cofre do escritório', label: 'Levar a taça do chifre partido', name: 'Taça do chifre partido', look: 'Brilha como ouro, e pesa como lata. Um dos chifres está partido na ponta, de propósito: é a assinatura do Mestre Firmino. Com ela provas que as outras são falsas.', got: 'É a taça que o Mestre Firmino marcou.' });
    d.items.push({ id: 'mala_chao', model: 'saco', at: [13.3, 59.9], y: 0.2, label: 'Levar a mala', name: 'Mala do homem da lancha', look: 'Notas novas, e uma folha: «Moreira, Maiombe. Doze.» Doze quê, não diz.', when: (m) => m.story.act === 3 && m.done.has('lancha:zangado') && !m.near('estafeta', 30) });
    d.items.push({ id: 'cartao_cofre', model: 'cartao', at: [21.2, 14.35], y: 1.245, turn: 0.9, label: 'Levar o cartão do cofre', got: 'Tens o suplente do cofre. Estava ao lado do copo dele, à vista de toda a gente.' });
    const act = (n: number) => (m: Mission) => m.story.act >= n && m.has.has('escutas');
    d.uses.push(
      { id: 'escuta1', at: [21.9, 13.9], y: 1.7, reach: 1.9, label: 'Colar uma escuta debaixo da mesa', hold: 1.4, plain: true, once: true, mark: 'Mesa do Dário', when: act(1), run: (m) => m.note('A mesa dele já tem ouvidos.', 3) },
      { id: 'escuta2', at: [-8.4, 11.2], y: 1.2, reach: 1.8, label: 'Colar uma escuta atrás da coluna de som', hold: 1.4, plain: true, once: true, mark: 'Coluna do palco', when: act(1), run: (m) => m.note('O palco já tem ouvidos.', 3) },
      { id: 'escuta3', at: [-24.2, 3.5], y: 1.1, reach: 1.8, label: 'Colar uma escuta debaixo do balcão', hold: 1.4, plain: true, once: true, mark: 'Ponta do balcão', when: act(1), run: (m) => m.note('O balcão já tem ouvidos.', 3) },
      { id: 'agenda', at: [-22.0, 13.6], y: 0.95, reach: 1.9, label: 'Ler a agenda do Dário', hold: 0.4, plain: true, mark: 'Agenda do Dário', run: (m) => m.read('Agenda do Dário', '«Lancha, uma e um quarto, no pontão. Ele pergunta-me pela maré. Eu respondo com a minha faixa. Quem não souber qual é, não é da casa.»') },
    );
    d.signs!.push(
      nameBoard([-20.5, 0.72, -45.81], 0, 3.1, ['QUIOSQUE DA TIA GUIDA'], '#17406b', '#ffe08a', 'bar'),
      nameBoard([-39.0, 3.14, -44.73], 0, 3.2, ['ALFAIATE JOAQUIM', 'camisas por medida'], '#efe9da', '#17406b', 'roupa'),
      nameBoard([33.6, 3.14, -44.73], 0, 3.0, ['LOJA DO ADÃO', 'aberto até tarde'], '#17406b', '#ffe08a', 'loja'),
    );
    d.signs!.push({ at: [-14.4, 1.62, -26.18], turn: Math.PI, size: [0.62, 0.80], look: 'papel', text: ['PRECISA-SE', 'Empregado de mesa', '', 'Camisa branca', 'e quem fale por ti.', 'Falar com a D. Alda', 'na esquina do beco.'], note: { title: 'Anúncio na parede do clube', text: 'Precisam de um empregado de mesa. Camisa branca, e alguém que fale por ti. É com a Dona Alda, na esquina do beco.' } });
    const u = d.uses;
    u.splice(u.findIndex((q) => q.id === 'peixe'), 1);
  },
  acts: [
    { title: 'A avenida', about: 'O Dário ainda não chegou. À porta revistam, e pelo beco só entra quem trabalha. Descobre como é que se arranja um salo no clube, esta noite.',
      open: [{ who: 'Imbondeiro', text: 'O Dário só aparece quando a casa está cheia. Até lá, tens de ser da casa.', s: 5 }, { who: 'Imbondeiro', text: 'Há duas portas. Numa revistam-te. Na outra só entra quem trabalha.', s: 5 }],
      skip: staff,
      plans: { must: true, ask: 'Só há uma maneira de andar à vontade lá dentro: ser do pessoal. Como é que lá chegas?', list: [
        { id: 'referencias', name: 'Com camisa branca e boa fama', about: 'Uma camisa do Mestre Joaquim e um bilhete da Tia Guida. A Dona Alda contrata-te na hora, e ninguém estranha a tua cara. Vais ter de suar.', cost: 'Dois salos, e o kumbu fica contigo', known: (m) => m.done.has('sabe:vaga') || read(m, 'Anúncio na parede do clube') },
        { id: 'gasosa', name: 'Com uma gasosa à Dona Alda', about: 'Sem referências, mas com dez paus na mão. Mesmo assim precisas da camisa. Rápido, e ficas liso.', cost: '10 000 Kz, e a camisa', known: (m) => m.done.has('sabe:alda') },
        { id: 'vestiario', name: 'Pelo beco, sem pedir licença', about: 'No vestiário do pessoal há roupa pendurada. Não deves nada a ninguém, mas se te toparem no beco sem farda, há maka.', cost: 'De graça, com risco', known: (m) => m.done.has('sabe:beco') },
      ] },
      tasks: [
        { id: 'guida', text: 'Vai ao quiosque e puxa conversa com a Tia Guida', at: 'guida', done: (m) => m.story.spoke('guida') || staff(m), hints: ['A Tia Guida serve café no quiosque da avenida, e conhece os empregados todos do clube. Pergunta-lhe como se arranja lá trabalho.'] },
        { id: 'pistas', text: 'Pergunta como se entra no clube: à Tia Guida, ao Mestre Joaquim, ao Adão ou à Dona Fátima', at: (m) => left(m, ['guida', 'sabe:vaga'], ['zungueira', 'sabe:beco'], ['quim', 'sabe:vaga'], ['adao', 'sabe:beco']), when: (m) => m.story.spoke('guida'), done: (m) => ['vaga', 'alda', 'beco'].filter((w) => m.done.has('sabe:' + w) || (w === 'vaga' && read(m, 'Anúncio na parede do clube'))).length >= 2 || !!m.story.plan || staff(m), hints: ['Fala com a Tia Guida, com o Mestre Joaquim, o alfaiate, e com o Adão, que vende na rua. Cada um conhece uma maneira de entrar.'] },
        { id: 'camisa', plan: 'referencias gasosa', text: 'Arranja a camisa: paga ao Mestre Joaquim, ou carrega os rolos dele', then: ['trabalho:tecido', 'Pede a camisa ao Mestre Joaquim, que os rolos já lá estão'], at: 'quim', done: (m) => m.has.has('camisa') || staff(m), hints: ['O Mestre Joaquim, o alfaiate, tem uma camisa branca do teu tamanho. Custa nove mil, ou quatro rolos de pano que estão ao pé do candongueiro vermelho.'] },
        { id: 'bilhete', plan: 'referencias', text: 'Mostra à Tia Guida que sabes servir, e ganha o bilhete dela', then: ['trabalho:quiosque', 'Pede o bilhete à Tia Guida'], at: 'guida', done: (m) => m.has.has('bilhete') || staff(m), hints: ['Serve os pedidos da Tia Guida, no quiosque, sem trocar nenhum. No fim ela dá-te um bilhete para a Dona Alda.'] },
        { id: 'emprego', plan: 'referencias', text: 'Leva a camisa e o bilhete à Dona Alda', at: 'alda', done: staff, hints: ['A Dona Alda está à esquina do clube, ao telefone. Vai ter com ela com a camisa branca e com o bilhete da Tia Guida.'] },
        { id: 'pagar', plan: 'gasosa', text: 'Junta dez paus e dá uma gasosa à Dona Alda', at: 'alda', done: staff, hints: ['A Dona Alda aceita-te sem referências se lhe deres dez mil. Mas tens de levar a camisa branca.'] },
        { id: 'roupa', plan: 'vestiario', text: 'Entra pelo beco e veste a roupa do vestiário', at: 'farda', done: staff, hints: ['Entra pelo beco de serviço, ao lado do clube, e veste a farda que está pendurada no vestiário do pessoal.'] },
      ] },
    { title: 'Pessoal da casa', about: 'Trabalha como os outros, ouve tudo, e descobre como é que se entra no escritório.',
      set: (m, again) => { if (!again) m.give('escutas', 'Tens três escutas no bolso, do tamanho de um botão.'); m.moves('alda', [f(-11.6, -16.2, { face: 2.4, act: 'read', wait: 40 }), f(-20.6, -17.0, { face: S, act: 'cross', wait: 16 }), f(-15.8, -10.8, { face: N, act: 'back', wait: 12 })]); },
      open: [{ who: 'Imbondeiro', text: 'Agora trabalha, sorri e ouve. Quero saber o que ele guarda no escritório.', s: 5 }, { who: 'Imbondeiro', text: 'Levas três escutas. Deixa-as onde ele costuma falar.', s: 4.5 }],
      tasks: [
        { id: 'gelo', text: 'Faz o que a Dona Alda mandar', at: 'alda', done: (m) => m.done.has('trabalho:gelo'), hints: ['A Dona Alda está na cozinha. Leva as quatro caixas de gelo do beco para a arca, ao fundo.'] },
        { id: 'sala', text: 'Serve a sala e apanha os mujimbos', at: 'barman', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('trabalho:sala'), hints: ['Fala com o Abílio, ao balcão, e pega na bandeja. Serve as mesas que chamam: enquanto serves, ouves o que dizem.'] },
        { id: 'escuta1', text: 'Cola uma escuta na mesa do Dário', at: 'escuta1', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta1'), hints: ['A mesa do Dário é a do canto, na zona VIP. De bandeja na mão deixam-te passar: cola a escuta por baixo da mesa.'] },
        { id: 'escuta2', text: 'Cola uma escuta no palco', at: 'escuta2', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta2'), hints: ['Vai ao palco, e cola a escuta atrás da coluna de som.'] },
        { id: 'escuta3', text: 'Cola uma escuta no balcão', at: 'escuta3', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta3'), hints: ['Cola a escuta na ponta do balcão mais longe das bebidas. É lá que se contam os segredos.'] },
        { id: 'escritorio', text: 'Descobre como é que se entra no escritório', at: 'quadro', done: (m) => m.done.has('quadro') || m.has.has('cartao'), hints: ['Lê o quadro que está na parede da cozinha: diz onde está o cartão da porta, e quem anda com o cartão do cofre.', 'O segurança que está à porta do escritório fala sozinho. Passa ao pé dele, e ouve onde está o cartão.'] },
        { id: 'disco', text: 'O DJ anda à procura de um disco. Saca-lho', extra: true, at: 'dj', done: (m) => m.done.has('musica'), hints: ['O disco do Dário está com o Nelo, do candongueiro. Custa mil kwanzas, ou pede-lho em nome do DJ Fernando.'] },
      ] },
    { title: 'Antes de ele chegar', about: 'A casa está a encher. Abre o cofre, escolhe onde é que o Dário vai cair, e deixa tudo preparado.',
      open: [{ who: 'Imbondeiro', text: 'O escritório está vazio até ele chegar. Aproveita.', s: 4 }, { who: 'Imbondeiro', text: 'E deixa-lhe uma surpresa. Ele repete sempre os mesmos sítios.', s: 4.5 }],
      plans: { must: true, ask: 'O Dário faz todas as noites a mesma volta: VIP, palco, escritório, pontão. Onde é que lhe deixas a surpresa?', list: [
        { id: 'copo', way: 0, name: 'No copo dele', about: 'Só bebe do copo dele, no VIP. De bandeja na mão, ninguém te pergunta nada. As gotas para dormir estão no beco, ao pé das grades.', cost: 'Uma ida ao beco', known: (m) => m.done.has('sabe:copo') || m.has.has('veneno') },
        { id: 'palco', way: 1, name: 'No microfone', about: 'Todas as noites faz discurso. O amplificador está atrás do palco, à mão de quem lá passa. Se tiveres o disco dele, até escolhes a hora.', cost: 'Um minuto atrás do palco', known: (m) => m.done.has('sabe:disco') || m.done.has('quadro') },
        { id: 'pontao', way: 2, name: 'Na ponta do pontão', about: 'Telefona lá sozinho, de costas para a terra. Nem o Teixeira chega perto. Basta um empurrão, e saber esperar.', cost: 'Sangue-frio', known: (m) => m.done.has('sabe:pontao') },
        { id: 'contas', way: 3, name: 'No escritório, a fazer contas', about: 'Quando faz contas fica de costas para a porta da praia. Com o cartão entras por trás dele, sem passar por ninguém.', cost: 'O cartão do escritório', known: (m) => m.has.has('cartao') || m.done.has('quadro') },
      ] },
      hands: (m) => [pick(m, { who: 'escritorio', flag: 'bolso:cartao', label: 'Tirar-lhe o cartão do bolso', when: (m) => !m.has.has('cartao'), run: (m) => m.give('cartao', 'Tens o cartão do escritório. Ele ainda não deu por nada.') })],
      tasks: [
        { id: 'cartao', text: 'Arranja maneira de abrir o escritório', at: 'cartao', done: (m) => m.has.has('cartao') || m.zone.name === 'Escritório do Dário' || m.done.has('cofre'), hints: ['O cartão do escritório está pendurado no quadro da cozinha. Se preferires, tira o do bolso do segurança que está à porta.'] },
        { id: 'cofre', text: 'Abre o cofre do escritório', at: 'cofre', lock: 'cofre', done: (m) => m.done.has('cofre'), hints: ['O cofre abre com um cartão, e quem anda com ele é a Dona Alda. Quando ela estiver a ler, chega-te por trás e tira-lho do bolso.', 'Há um cartão suplente na mesa do Dário, no VIP, ao lado do copo. De bandeja na mão, ninguém te pára.'] },
        { id: 'agenda', text: 'Lê a agenda do Dário', at: 'agenda', done: (m) => m.done.has('agenda'), hints: ['A agenda do Dário está no escritório, na secretária. Lê-a: tem a pergunta que o homem da lancha vai fazer.'] },
        { id: 'prepara', text: 'Descobre onde é que o Dário fica a jeito', at: 'barman', done: (m) => !!m.story.plan, hints: ['O Dário fica sozinho em quatro sítios: no VIP com o copo, no palco com o microfone, no pontão ao telefone, e no escritório a fazer contas. Abre os teus planos e escolhe um.'] },
        { id: 'p_copo', plan: 'copo', text: 'Saca as gotas para dormir, que estão no beco', at: 'veneno', done: (m) => m.has.has('veneno') || m.dosed, hints: ['As gotas para dormir estão no beco de serviço, ao pé das grades. Vai buscá-las.'] },
        { id: 'p_palco', plan: 'palco', text: 'Descarna o cabo atrás do palco', at: 'cabo', done: (m) => m.done.has('cabo') || m.done.has('armadilha'), hints: ['O amplificador está atrás do palco. Descarna-lhe o cabo, e o próximo a pegar no microfone apanha um choque.'] },
        { id: 'p_pontao', plan: 'pontao', text: 'Vai pela areia e vê o pontão de perto', at: [10.4, 31.4], done: (m) => been(m, 'pontao', 13.6, 33, 9), hints: ['Vai pela praia até ao pontão, e vê onde é que ele fica de costas para a terra.'] },
        { id: 'p_contas', plan: 'contas', text: 'Fica com o cartão no bolso', at: 'cartao', done: (m) => m.has.has('cartao'), hints: ['Guarda o cartão do escritório. Com ele entras pela porta da praia, por trás do Dário.'] },
      ] },
    { title: 'O homem da lancha', about: 'A meio da noite encosta uma lancha ao pontão, com uma mala para o Dário. Recebe-a tu, no lugar dele. Depois manda-o chamar.',
      open: [{ who: 'Imbondeiro', text: 'As escutas apanharam uma coisa. Vem aí uma lancha, com uma mala para o Dário.', s: 5 }, { who: 'Imbondeiro', text: 'O homem nunca viu a cara dele. Vai buscar essa mala.', s: 4.5 }],
      plans: { ask: 'O homem da lancha faz uma pergunta, e só dá a mala a quem souber a resposta. Como é que lha sacas?', list: [
        { id: 'resposta', name: 'Com a resposta certa', about: 'A pergunta está na agenda. A resposta é o nome da terceira faixa do disco do Dário, e o DJ sabe-a de cor. Se acertares, ele ainda te trata por senhor.', cost: 'Uma conversa com o DJ', known: (m) => m.done.has('agenda') },
        { id: 'calada', name: 'Pela calada', about: 'Dás a volta por trás e pões o homem a dormir. A mala fica no chão. Mas se alguém ouvir, acabou-se a noite calma.', cost: 'Risco', known: () => true },
      ] },
      tick: (m) => { rings(m); if (m.done.has('lancha:foge') && !m.done.has('lancha:zangado')) hunt(m, RUNS); },
      tasks: [
        { id: 'faixa', plan: 'resposta', text: 'Pergunta ao DJ como se chama a terceira faixa', at: 'dj', done: (m) => m.done.has('sabe:faixa') || hasCase(m), hints: ['Fala com o DJ Fernando, no palco, e pergunta-lhe como se chama a terceira faixa do disco. É essa a resposta.'] },
        { id: 'pontao', text: 'Arranja uma razão para ir ao pontão', at: 'alda', done: (m) => m.free.has('Pontão privado') || m.zone.name === 'Pontão privado' || hasCase(m), hints: ['A Dona Alda manda-te ao pontão com um copo de água, se lhe perguntares. Fala com ela.', 'Se preferires, vai pela praia: o segurança da areia anda sempre pelo mesmo caminho.'] },
        { id: 'sinal', text: 'Chama a lancha com a lanterna, na ponta do pontão: um sinal comprido e depois um curto', at: [14, 59.2], mark: 'Ponta do pontão', done: (m) => m.done.has('lancha:chegou') || hasCase(m), hints: ['«Uma e um quarto» não é só a hora: é o sinal. Na ponta do pontão, faz um comprido e depois um curto.'] },
        { id: 'mala', text: 'Fala com o homem da lancha, acerta na senha, e fica com a mala', at: 'estafeta', done: (m) => hasCase(m), hints: ['O homem da lancha pergunta como está a maré. Responde com o nome da terceira faixa do disco do Dário.', 'Se te enganares duas vezes, ele foge com a mala pela praia. Nessa altura, corre atrás dele.'] },
        { id: 'chama', text: 'Convence a Dona Alda a ligar ao Dário', at: 'alda', when: (m) => hasCase(m) && ready(m), done: (m) => m.done.has('alda:liga') || m.done.has('chamado'), hints: ['Diz à Dona Alda que a casa está cheia e que já perguntam pelo Dário. Ela liga-lhe logo.'] },
        { id: 'avisado', text: 'Espera que a Dona Alda fale com o Dário', at: 'alda', when: (m) => m.done.has('alda:liga'), done: (m) => m.done.has('chamado'), hints: ['Ela está ao telefone com ele. Fica por perto, e ouve o que ela diz.'] },
      ] },
    { title: 'O dono da casa', about: 'O Dário vem a caminho com o Teixeira. Repete sempre a mesma volta: VIP, palco, escritório, pontão. Só tens de estar onde escolheste.',
      set: (m, again) => m.comes(['dario', 'teixeira'], again),
      open: [{ who: 'Imbondeiro', text: 'Vem aí. Fato branco, e o Teixeira colado às costas.', s: 4 }, { who: 'Imbondeiro', text: 'Já o ouvimos nas escutas. Diz que hoje telefona do pontão, e que não quer ninguém por perto.', s: 5 }],
      tasks: [
        { id: 'chega', text: 'Espera que o Dário entre', at: (m) => (plan(m, 'copo') ? [21.4, 13.2] : plan(m, 'palco') ? [-9.9, 15.1] : plan(m, 'pontao') ? 'Pontão' : plan(m, 'contas') ? [-26.4, 19.8] : 'Balcão'), done: (m) => m.done.has('chegou') || !m.target.alive, hints: ['O Dário vem a caminho. Vai para o sítio que escolheste, e espera por ele com calma.'] },
        { id: 'lure', text: 'Pede a música dele ao DJ', extra: true, when: (m) => m.done.has('musica'), at: 'dj', done: (m) => m.done.has('tocou') },
      ] },
  ],
  talks: [
    { who: 'guida', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'quiosque' ? 'anda' : m.done.has('trabalho:quiosque') && !m.has.has('bilhete') ? 'depois' : m.has.has('bilhete') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Boa noite, meu bem. Café, gasosa, ou uma cerveja antes da festa?', ask: [{ text: 'A tia conhece alguém lá dentro do clube?', go: 'alda', once: true }, { text: 'Uma gasosa bem gelada.', pay: 500, go: 'bebida', once: true }, { text: 'Há salo pra mim nas mesas?', go: 'trabalho' }, { text: 'Tava só a passar, tia.' }] },
        bebida: { text: 'Toma. Aqui custa quinhentos. Ali dentro, por quinhentos só te deixam cheirar.', ask: [{ text: 'E a tia conhece alguém lá dentro?', go: 'alda', once: true }, { text: 'Há salo pra mim nas mesas?', go: 'trabalho' }, { text: 'Valeu, Tia Guida.' }] },
        alda: { shows: ['Dona Alda'], text: 'A Alda, que manda no pessoal, bebe aqui o café todos os dias. Ontem despediu dois. Hoje está ali à esquina, a ligar a meio mundo.', clue: 'A Tia Guida, sobre a Dona Alda', ask: [{ text: 'E achas que ela me contratava?', go: 'recomenda' }, { text: 'Bom saber, tia.' }] },
        recomenda: { text: 'De camisa branca, e se alguém de confiança falar por ti. Eu sou de confiança. Mas a ti, nunca te vi com uma bandeja na mão.', clue: 'A Tia Guida, sobre a vaga', run: (m) => m.flag('sabe:vaga'), ask: [{ text: 'Então aprecia só o meu serviço.', go: 'trabalho' }, { text: 'E há mais quem me ajude, nesta rua?', go: 'rua', once: true }, { text: 'Já apanhei o esquema.' }] },
        rua: { shows: ['Peixe da Dona Fátima', 'Alfaiate', 'Dona Alda'], text: 'A Dona Fátima, do peixe, vê tudo o que entra e sai daquela casa. O Mestre Joaquim faz-lhes as camisas. E a Alda, com esta falta de gente, hoje até fecha os olhos, se lhe puseres dez mil à frente.', clue: 'A Tia Guida, sobre quem ajuda', run: (m) => m.flag('sabe:alda'), ask: [{ text: 'Tia, vales ouro.' }] },
        trabalho: { text: 'Sete pedidos, sete mil. Vês a mesa que chama, e não trocas as bebidas. Se correr bem, logo falamos da Alda.', ask: [{ text: 'Passa pra cá o avental, tia.', run: (m) => m.story.hire('quiosque') }, { text: 'Já venho.' }] },
        anda: { text: 'As bebidas estão no balcão, do lado da rua. E sorri, que a gente aqui vem para esquecer.', ask: [{ text: 'Vou já nessa.' }, { text: 'Fico por aqui. Paga-me só o que já fiz.', run: (m) => m.story.quit() }] },
        depois: { shows: ['Dona Alda'], text: 'Nem um copo partido! Olha, leva este bilhete à Alda. Ela conhece a minha letra.', run: (m) => m.give('bilhete', 'Tens um bilhete da Tia Guida para a Dona Alda.'), ask: [{ text: 'Fico a dever-te uma, tia.' }, { text: 'E o dono do clube, é como?', go: 'dario', once: true }] },
        dario: { text: 'O Dário? Dá gorjetas grandes e nunca olha para quem serve. Sempre a mesma mesa, sempre o mesmo copo. Um homem assim é fácil de adivinhar.', clue: 'A Tia Guida, sobre o Dário', run: (m) => m.flag('sabe:copo') },
        fim: { text: 'Então, já falaste com a Alda? Não a faças esperar, que ela não é como eu.', ask: [{ text: 'E o dono do clube, é como?', go: 'dario', once: true }, { text: 'Tou já a bazar.' }, { text: 'Ainda aguento mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('quiosque') }] },
      } },
    { who: 'quim', start: (m) => (m.story.job?.d.id === 'tecido' ? 'anda' : m.has.has('camisa') ? 'fim' : m.done.has('trabalho:tecido') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Já fechei há três horas. Mas a máquina não sabe.', ask: [{ text: 'Mestre, preciso de uma camisa branca, e é pra já.', go: 'camisa' }, { text: 'O mestre trabalha pro clube?', go: 'clube', once: true }, { text: 'Boa noite, kota.' }] },
        clube: { text: 'Faço-lhes as camisas todas. Quinze por mês. E o Dário manda-me os fatos brancos de volta, sempre com uma nódoa de gin no punho direito.', clue: 'O alfaiate, sobre o Dário', ask: [{ text: 'E uma camisa pra mim, não se arranja?', go: 'camisa' }, { text: 'Olha que mambo.' }] },
        camisa: { text: 'Tenho uma, do teu tamanho. O empregado que a encomendou já lá não trabalha. Nove mil.', run: (m) => m.flag('sabe:vaga'), ask: [{ text: 'E com o café que te levei, kota? Seis paus.', pay: 6000, go: 'leva', when: (m) => m.done.has('recado:quim') }, { text: 'Toma lá os nove paus.', pay: 9000, go: 'leva' }, { text: 'Tou liso, kota. Não dá pra trocar por salo?', go: 'favor' }, { text: 'Vou pensar nesse mambo.' }] },
        favor: { text: 'O meu tecido veio no candongueiro vermelho, ali ao fundo do passeio, e as minhas costas já não são o que eram. Quatro rolos. Traz-mos, e a camisa é tua.', ask: [{ text: 'Quatro rolos? Vou já nessa.', run: (m) => m.story.hire('tecido') }, { text: 'Afinal prefiro pagar.', go: 'camisa' }] },
        anda: { text: 'Os rolos estão ao pé do candongueiro, encostados ao passeio. Cuidado com o branco.' },
        feito: { text: 'Quatro, e nem um sujo. Toma a camisa. Aperta o último botão, que lá dentro reparam nisso.', run: (m) => m.give('camisa', 'Tens uma camisa branca de empregado.'), ask: [{ text: 'Valeu, mestre.' }] },
        leva: { text: 'Fica-te bem. Aperta o último botão, que lá dentro reparam nisso.', run: (m) => m.give('camisa', 'Tens uma camisa branca de empregado.'), ask: [{ text: 'Valeu, mestre.' }] },
        fim: { text: 'Uma boa camisa abre mais portas do que uma chave.', ask: [{ text: 'O mestre trabalha pro clube?', go: 'clube', once: true }, { text: 'Boa noite, kota.' }] },
      } },
    { who: 'adao', reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Pilhas, rebuçados, cigarros. E conselhos, que são de graça.', ask: [{ text: 'Um maço de cigarros, mano.', pay: 1500, go: 'levas', when: (m) => !m.has.has('cigarros'), run: (m) => m.give('cigarros') }, { text: 'E gazua, tens aí?', pay: 6000, go: 'gazua', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Então solta lá um conselho.', go: 'conselho', once: true }, { text: 'Tou só a ver as montras.' }] },
        levas: { shows: ['Beco de serviço'], text: 'O Januário, que guarda o beco do clube, também fuma destes. Quando os tem.', clue: 'O Adão, sobre o guarda do beco', run: (m) => m.flag('sabe:beco'), ask: [{ text: 'E tens mais quê?', go: 'ola' }, { text: 'É só isso, mano.' }] },
        gazua: { text: 'Isto não abre portas modernas. As do Dário são de cartão, e o cartão anda sempre perdido na cozinha.', clue: 'O Adão, sobre as portas do clube', ask: [{ text: 'E tens mais quê?', go: 'ola' }, { text: 'É só isso, mano.' }] },
        conselho: { text: 'Quando a luz do clube falha, o Dário tranca-se no escritório até ela voltar. Tem medo do escuro, aquele tamanho todo.', clue: 'O Adão, sobre o medo do Dário', ask: [{ text: 'Esse conselho cuiou.' }, { text: 'E vendes o quê?', go: 'ola' }] },
      } },
    { who: 'zungueira', calls: true, start: 'ola',
      nodes: {
        ola: { text: 'Peixe fresco, meu filho! Leva um, que lá dentro cobram o dobro.', ask: [{ text: 'Tou fobado. Um peixe, mãe.', pay: 1000, go: 'peixe', once: true }, { text: 'A mãe topa quem entra e quem sai?', go: 've', once: true }, { text: 'Fica pra depois.' }] },
        ve: { text: 'Eu vejo tudo, e ninguém me vê a mim. Um peixe solta a língua.', ask: [{ text: 'E a gasosa que te levei, mãe? Também solta.', go: 'peixe', once: true, when: (m) => m.done.has('recado:zungueira') }, { text: 'Então venha de lá esse peixe.', pay: 1000, go: 'peixe', once: true }, { text: 'Fica pra depois.' }] },
        peixe: { shows: ['Pontão'], text: 'Ai, obrigada. Olha, o patrão daquela casa vai todas as noites à ponta do pontão, falar ao telefone. Sozinho. Nem o guarda-costas deixa chegar perto.', clue: 'A Dona Fátima, sobre o pontão', run: (m) => m.flag('sabe:pontao'), ask: [{ text: 'E ali, entra-se por onde?', go: 'entra', once: true }, { text: 'Este peixe tava a cuiar bué.' }] },
        entra: { shows: ['Beco de serviço'], text: 'Pela frente entra quem paga. Pelo beco entra quem trabalha. E pela praia, quem não quer ser visto.', clue: 'A Dona Fátima, sobre as entradas', run: (m) => m.flag('sabe:beco') },
      } },
    { who: 'motorista', calls: true, start: (m) => (m.done.has('sabe:disco') && !m.has.has('disco') && !m.done.has('musica') ? 'disco' : 'ola'),
      nodes: {
        ola: { text: 'Centro, praia, aeroporto! Ainda tem lugar! Vais ou ficas?', ask: [{ text: 'Fico. Levas bué de gente do clube?', go: 'gente', once: true }, { text: 'E que mambo é esse que levas aí atrás?', go: 'carga', once: true }, { text: 'Hoje não, mano.' }] },
        gente: { text: 'Levo os empregados para casa, às cinco da manhã. Contam-me tudo. O patrão deles vende uma coisa a cada convidado, e a todos diz que é a única.', clue: 'O Nelo, sobre o Dário', ask: [{ text: 'E que mambo é esse que levas aí atrás?', go: 'carga', once: true }, { text: 'Boa viagem, mano.' }] },
        carga: { text: 'Tecidos do Mestre Joaquim, no outro carro. E uns discos que me emprestaram. Neste carro nunca falta música.', ask: [{ text: 'Boa viagem, mano.' }] },
        disco: { text: 'O disco do Fernando? É meu há dois anos! Bom. Mil kwanzas, pela saudade.', ask: [{ text: 'Toma lá um pau, e não se fala mais nisso.', pay: 1000, go: 'leva' }, { text: 'Xé, o Fernando tá à espera dele há dois anos, e tu sabes.', go: 'vergonha' }, { text: 'Já venho.' }] },
        leva: { shows: ['Palco'], text: 'Trata-o bem. A terceira faixa faz chorar um homem.', run: (m) => m.give('disco', 'Tens o disco do DJ.') },
        vergonha: { shows: ['Palco'], text: 'Pronto, pronto. Leva-o. E diz-lhe que eu ia devolver.', run: (m) => m.give('disco', 'Tens o disco do DJ.') },
      } },
    { who: 'alda', when: (m) => !m.done.has('alda:liga') || m.done.has('chamado'), start: (m) => {
        if (m.done.has('chamado')) return 'chamado';
        if (m.story.act === 0) return m.has.has('camisa') && m.has.has('bilhete') ? 'contrata' : m.story.spoke('alda') ? 'volta' : 'ola';
        if (m.story.job?.d.id === 'gelo') return 'anda';
        if (!m.done.has('trabalho:gelo')) return 'gelo';
        if (m.story.act === 3) return !m.free.has('Pontão privado') && !hasCase(m) ? 'lancha' : hasCase(m) && ready(m) ? 'cheia' : 'ocupada';
        return 'ocupada';
      },
      nodes: {
        ola: { text: 'Estou ao telefone. Se vens pela vaga, preciso de alguém com camisa branca e com referências. Tu não tens nem uma coisa nem outra.', clue: 'A Dona Alda, sobre a vaga', run: (m) => { m.flag('sabe:vaga'); m.flag('sabe:alda'); }, ask: [{ text: 'E se eu voltar com as duas?', go: 'volta2' }, { text: 'E se eu deixar aqui dez paus, a chefe fecha os olhos?', pay: 10000, go: 'paga', when: (m) => m.has.has('camisa') }, { text: 'Desculpa lá, chefe.' }] },
        volta2: { text: 'Se voltares com as duas, começas hoje. A casa está a encher.' },
        volta: { text: 'Outra vez? Camisa branca, e alguém que fale por ti. Não é assim tão difícil.', ask: [{ text: 'E se eu deixar aqui dez paus, a chefe fecha os olhos?', pay: 10000, go: 'paga', when: (m) => m.has.has('camisa') }, { text: 'Tou a tratar disso, chefe.' }] },
        paga: { shows: ['Beco de serviço'], text: 'Hoje até aceitava o diabo, se trouxesse bandeja. Entra pelo beco, e não me faças arrepender.', run: (m) => m.wear('empregado'), ask: [{ text: 'Sem maka, chefe. Vai cuiar.' }] },
        contrata: { shows: ['Beco de serviço'], text: 'Letra da Guida, camisa do Joaquim. Chega-me. Entra pelo beco e vem ter comigo à cozinha. Lá dentro, não ouves, não vês, e não falas.', run: (m) => { m.wear('empregado'); }, ask: [{ text: 'Boca fechada, chefe.' }] },
        gelo: { text: 'Já não era sem tempo. O gelo está no beco, a derreter. Quatro caixas para a arca, ao fundo da cozinha. Depois vais para a sala.', ask: [{ text: 'É já, chefe.', run: (m) => m.story.hire('gelo') }, { text: 'E o boss, chega a que horas?', go: 'patrao', once: true }] },
        patrao: { text: 'O senhor Dário vem quando eu lhe disser que a casa está cheia. E o gelo não anda sozinho.', clue: 'A Dona Alda, sobre a hora do Dário', ask: [{ text: 'Vou já ao gelo.', run: (m) => m.story.hire('gelo') }] },
        anda: { text: 'As caixas estão à porta de serviço, no beco. A arca é a porta de ferro, ao fundo.' },
        ocupada: { shows: ['Balcão'], text: 'Agora não. O Abílio, ao balcão, diz-te o que há para levar.', ask: [{ text: 'E o boss, vem mesmo hoje?', go: 'vem', once: true }, { text: 'Tá bem, chefe.' }] },
        vem: { text: 'Vem quando a casa estiver cheia e tudo no sítio. O gin dele, o copo dele, a mesa dele. Se faltar alguma coisa, sobra para mim.', clue: 'A Dona Alda, sobre os hábitos do Dário', run: (m) => m.flag('sabe:copo') },
        lancha: { shows: ['Pontão'], text: 'Tu, chega cá. Vem um senhor ao pontão, de lancha. Leva-lhe um copo de água, e não lhe faças perguntas. Ele é que as faz.', clue: 'A Dona Alda, sobre o homem da lancha', run: (m) => { m.free.add('Pontão privado'); m.goals(); }, ask: [{ text: 'É já, chefe.' }] },
        cheia: { text: 'A casa está a rebentar, e ele nada. O que é que achas, ligo-lhe?', ask: [{ text: 'Liga lá, chefe. A malta já perguntou por ele.', run: (m) => { m.flag('alda:liga'); m.note('A Dona Alda pegou no telefone.', 4); } }, { text: 'Aguenta só mais um bocado.' }] },
        chamado: { text: 'Ele já cá está, ou quase. Sorri, e não fales se ele não falar.' },
      } },
    { who: 'barman', when: staff, start: (m) => (m.story.job?.d.id === 'sala' ? 'anda' : !m.done.has('trabalho:gelo') ? 'cedo' : m.done.has('trabalho:sala') ? 'depois' : 'ola'),
      nodes: {
        cedo: { text: 'És o novo? Fala primeiro com a Alda. Se ela te vê parado, despede-nos aos dois.' },
        ola: { text: 'Até que enfim, um par de mãos. Oito pedidos para a sala e para a pista. O que te derem de gorjeta é teu.', ask: [{ text: 'Passa pra cá a bandeja.', run: (m) => m.story.hire('sala') }, { text: 'E o copo do boss, é qual?', go: 'copo', once: true }, { text: 'Já venho, mano.' }] },
        copo: { text: 'Está sempre no VIP, à espera dele. Se alguém o lava com o detergente errado, há gritos. Não lhe toques.', clue: 'O Abílio, sobre o copo do Dário', run: (m) => m.flag('sabe:copo'), ask: [{ text: 'Passa pra cá a bandeja.', run: (m) => m.story.hire('sala') }, { text: 'Nem lhe chego perto.' }] },
        anda: { text: 'As bebidas estão nesta ponta do balcão. Vai, que a sala já está a olhar para nós.' },
        depois: { text: 'Bom trabalho. Se quiseres mais, há sempre copos para levar.', ask: [{ text: 'E o copo do boss, é qual?', go: 'copo', once: true }, { text: 'Dá-me mais uma volta, mano.', when: (m) => !m.story.job, run: (m) => m.story.hire('sala') }, { text: 'E no escritório, há o quê?', go: 'escritorio', once: true }, { text: 'Agora vou tchilar um bocado.' }] },
        escritorio: { text: 'Papéis e um cofre. O cartão anda no bolso da Alda, e ela só o larga para dormir. E há outro na mesa dele, no VIP, que ninguém lhe mexe.', clue: 'O Abílio, sobre o cofre' },
      } },
    { who: 'dj', start: (m) => (m.has.has('disco') ? 'entrega' : m.done.has('musica') ? 'pronto' : 'ola'),
      nodes: {
        ola: { text: 'Pedidos só à meia-noite. A não ser que tragas o disco do patrão.', ask: [{ text: 'Que disco é esse, DJ?', go: 'disco' }, { text: 'E a música do boss, chama-se como?', go: 'faixa', once: true, when: (m) => m.done.has('agenda') }, { text: 'Fica pra próxima.' }] },
        disco: { shows: ['Táxi do Nelo'], text: 'O dele. Quando toca a terceira faixa, ele larga tudo e vem ao microfone fazer discurso. Emprestei-o ao Nelo, do táxi. Há dois anos.', clue: 'O DJ, sobre a música do Dário', run: (m) => m.flag('sabe:disco'), ask: [{ text: 'Deixa comigo, que eu saco-lho.' }] },
        entrega: { text: 'Não acredito! Meu irmão, quando quiseres que ele suba a este palco, é só dizeres.', run: (m) => { m.has.delete('disco'); m.flag('musica'); }, ask: [{ text: 'Tá fixe. Eu dou-te o sinal.' }] },
        faixa: { text: ['A terceira? «Maré cheia». Toda a gente pensa que é sobre o mar. É sobre uma dívida.', 'A terceira? «Lua nova». Ele chora sempre no refrão. Depois despede alguém.', 'A terceira? «Vento sul». Foi o pai dele que a escreveu. Ou foi o que ele me disse.', 'A terceira? «Areia quente». Dançou-a no casamento. Num dos três.'], clue: 'O DJ, sobre a terceira faixa', run: (m) => m.flag('sabe:faixa') },
        pronto: { text: 'O disco está no prato. É só dizeres.', ask: [{ text: 'E a terceira faixa, chama-se como?', go: 'faixa', once: true, when: (m) => m.done.has('agenda') }, { text: 'É agora, DJ. Mete a música dele.', when: (m) => m.story.last && m.target.alive && m.done.has('chegou'), go: 'toca' }, { text: 'Ainda não, mano.' }] },
        toca: { text: 'Senhoras e senhores, a faixa três!', run: (m) => { m.flag('tocou'); m.lure('palco'); } },
      } },
    { who: 'estafeta', when: (m) => !m.done.has('lancha:zangado') && !m.done.has('lancha:foge'), start: (m) => (hasCase(m) ? 'fim' : m.done.has('lancha:erro') ? 'outra' : 'ola'),
      nodes: {
        ola: { text: 'Boa noite. Como é que está a maré?', ask: FAIXAS.map((t) => ({ text: `${t}.`, go: (m: Mission) => (song(m) === t ? 'certo' : 'errado') })) },
        outra: { text: 'Vou perguntar mais uma vez. Como é que está a maré?', ask: FAIXAS.map((t) => ({ text: `${t}.`, go: (m: Mission) => (song(m) === t ? 'certo' : 'errado') })) },
        certo: { text: 'Assim gosto. Pensei que era mais velho, senhor Dário. Aqui está. O Moreira manda dizer que para a próxima vai o dobro. E que o ouro desta vez não larga tinta.', clue: 'O homem da lancha, sobre o Moreira', run: (m) => m.give('mala', 'Tens a mala do homem da lancha.'), ask: [{ text: 'Diz-lhe que tá entregue.' }] },
        errado: { text: 'Não era isso que eu estava à espera de ouvir.', run: (m) => { if (m.done.has('lancha:erro')) m.flag('lancha:foge'); else m.flag('lancha:erro'); }, ask: [{ text: 'Calma, deixa-me puxar pela cabeça.' }] },
        fim: { text: 'Já cá não estou. E o senhor nunca me viu.' },
      } },
    { who: 'servico', start: 'ola', when: (m) => m.welcome,
      nodes: {
        ola: { text: 'Aqui no beco só pára quem fuma ou quem descarrega. Tu fazes o quê?', ask: [{ text: 'Trouxe-te uns cigarritos, mano.', when: (m) => m.has.has('cigarros'), go: 'fuma' }, { text: 'Toma cinco paus de gasosa, e vai ver o mar.', pay: 5000, go: 'mar' }, { text: 'Tou a descarregar, chefe.' }] },
        fuma: { text: 'És um amigo. Vou fumar ali para a praia, que aqui a Alda vê tudo. Se perguntarem, fui à casa de banho.', run: (m) => { m.has.delete('cigarros'); m.goesOut('servico'); } },
        mar: { text: 'O mar está bonito a esta hora, não está? Volto quando o dinheiro acabar.', run: (m) => m.goesOut('servico') },
      } },
  ],
  jobs: [
    { id: 'quiosque', kind: 'serve', n: 7, pay: 7000, wait: 95, room: 10, reach: 1.6, drinks: [{ name: 'cerveja', at: [-21.4, -46.0] }, { name: 'gasosa', at: [-20.3, -46.0] }, { name: 'café', at: [-19.2, -46.0] }],
      seats: [{ at: [-16.9, -45.7], who: 'quiosque1', name: 'Mesa do meio', heads: 3 }, { at: [-14.5, -45.8], who: 'quiosque2', name: 'Mesa do clube', heads: 2 }, { at: [-24.3, -45.7], who: 'quiosque3', name: 'Mesa da paragem', heads: 2 }],
      errands: [
        { who: 'quim', want: [['café', 1]], after: 3, text: 'Recado da Tia Guida: um café para o Mestre Joaquim, o alfaiate do lado. Aproveita enquanto as mesas bebem.', run: (m) => m.note('O Mestre Joaquim provou e sorriu. A camisa branca já te sai mais barata.', 5) },
        { who: 'zungueira', want: [['gasosa', 1]], after: 3, text: 'E uma gasosa para a Dona Fátima, que vende peixe ao fundo do passeio.', run: (m) => m.note('A Dona Fátima agradeceu. Uma gasosa também solta a língua.', 5) },
      ],
      hear: [{ after: 3, who: 'Cliente', voice: 't1', text: 'A Alda despediu dois de uma vez. Um partiu um copo, e o outro riu-se.', clue: 'Conversa no quiosque, sobre a Dona Alda' }, { after: 5, who: 'Cliente', voice: 't2', text: 'Dizem que o cofre do Dário só abre com um cartão. E quem anda com ele no bolso não é o Dário, é a Dona Alda.', clue: 'Conversa no quiosque, sobre o cofre' }] },
    { id: 'tecido', kind: 'haul', from: [-33.6, -44.7], to: [-39.4, -46.0], n: 4, pay: 0, what: 'rolos', model: 'rolo', arms: 4 },
    { id: 'gelo', kind: 'haul', from: [-29.2, -20.4], to: [-22.8, -23.3], n: 4, pay: 2000, what: 'caixas', model: 'geleira' },
    { id: 'sala', kind: 'serve', n: 8, pay: 6000, wait: 130, room: 12, cart: { at: [-13.6, 4.2, 1.9], has: [['cerveja', 30], ['sumo', 20], ['gin', 10]] }, reach: 1.75, drinks: [{ name: 'gin', at: [-17.9, 3.4] }, { name: 'sumo', at: [-16.9, 3.4] }, { name: 'cerveja', at: [-15.9, 3.4] }],
      seats: [{ at: [1.6, -7.6], top: 1.06, who: 'pe1', name: 'Mesa alta da entrada', heads: 2 }, { at: [-9.8, -7.2], top: 1.06, who: 'pe2', name: 'Mesa alta da pista', heads: 2 }, { at: [8.2, -19.6], top: 0.74, who: 'sala3', name: 'Mesa pequena do restaurante', heads: 2 }, { at: [13.4, -19.0], top: 0.74, who: 'sala1', name: 'Mesa grande do restaurante', heads: 3 }],
      crowd: ['danca0', 'danca2', 'danca3', 'danca5'],
      hear: [{ after: 2, who: 'Convidada', voice: 'f1', text: 'A casa faz anos hoje. Quantos? Está à porta, em letras maiores do que eu.', clue: 'Conversa na sala, sobre o aniversário' }, { after: 5, who: 'Convidado', voice: 't2', text: 'Aquela mesa do canto tem uma placa com o nome dele. Ninguém se senta lá, nem quando ele não vem.', clue: 'Conversa na sala, sobre a mesa do Dário' }, { after: 7, who: 'Convidado', voice: 't1', text: 'No ano passado ficou sem luz a meio do discurso. Foi a correr para o escritório e só saiu de manhã.', clue: 'Conversa na pista, sobre o Dário e a luz' }] },
  ],
  places: [
    { name: 'Quiosque da Tia Guida', at: [-19.5, -45.4], icon: 'bar' }, { name: 'Alfaiate', at: [-39, -45.4], icon: 'roupa' }, { name: 'Loja do Adão', at: [33.6, -45.2], icon: 'loja' }, { name: 'Peixe da Dona Fátima', at: [6.2, -46.4], icon: 'pessoa' }, { name: 'Táxi do Nelo', at: [17.5, -43], icon: 'camiao' }, { name: 'Dona Alda', at: [-28.4, -28.4], icon: 'pessoa' },
    { name: 'Balcão', at: [-20, 3.4], icon: 'bar' }, { name: 'Palco', at: [-5, 12], icon: 'pessoa' }, { name: 'Arca da cozinha', at: [-23, -23.4], icon: 'porta' }, { name: 'Vestiário', at: [-6.9, -23.4], icon: 'roupa' }, { name: 'Pontão', at: [14, 47], icon: 'barco', after: 'sabe:pontao' }, { name: 'Beco de serviço', at: [-31, -29], icon: 'porta', after: 'sitio:Beco de serviço' },
  ],
};
