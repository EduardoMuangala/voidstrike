import * as cases from '../cases';
import type { Stop } from '../guard';
import type { Mission } from '../mission';
import type { MissionDef } from '../missions';
import { nameBoard } from '../signs';
import type { Reply, Say } from '../story';
import { hunt, tail, type Hunt, type Tail } from './acao';

/**
 * Maianga, the first of the season. Twenty women have saved all year, a little every month, and today it is paid out. Somebody has sold the
 * hour. Nobody needs to die for this: whoever finds out who talked knows how they will come, and can be there first.
 */
const f = (x: number, z: number, o: Partial<Stop> = {}): Stop => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
/** Which of the three lookouts he has seen for what they are. */
const eyes = (m: Mission) => ['olho_jornal', 'olho_telhado', 'olho_carro'].filter((k) => m.done.has(k));
const told = (m: Mission) => noted(m, 'O Kota Moisés, sobre as caras novas') || eyes(m).length > 0;
const count = (m: Mission) => m.later(4.2, () => { const left = [['olho_jornal', 'o do jornal'], ['olho_telhado', 'o do telhado'], ['olho_carro', 'o do jipe']].filter(([k]) => !m.done.has(k)).map(([, n]) => n); m.note(left.length ? `Já sabes de ${3 - left.length} dos 3. ${left.length > 1 ? 'Faltam' : 'Falta'} ${left.join(' e ')}.` : 'São os três: jornal, telhado e jipe. Já sabes quem vigia o largo.', 5); });
const GANG = ['jornal', 'telhado', 'motorista', 'marreta', 'patio', 'esquina'];
const man = (m: Mission, id: string) => m.s.guards.find((g) => g.id === id);
const out = (m: Mission, id: string) => { const g = man(m, id); return !g || g.away || !g.alive; };
const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
const noted = (m: Mission, t: string) => m.notes.some((n) => n.title === t);
/** Did this one sell the hour? */
const guilty = (m: Mission, name: string) => m.done.has('falou') && cases.spoke(m.s.secret) === name;
/** Those who are still on their feet have had enough. */
const scatter = (m: Mission) => {
  m.flag('preso');
  const last = man(m, 'marreta');
  if (last?.alive && !last.away) m.later(2.6, () => { last.place(m.s.level, [f(...begin(m.where.x))]); m.flag('foge'); });
  for (const id of GANG) { const g = man(m, id); if (!g?.alive || g.away || g === last) continue; g.relax(); g.reroute([f(g.pos.x > 0 ? 43 : -43, -21.4)]); m.later(11, () => { if (g.alive && !m.over) g.enter(false, m.s.level); }); }
  m.note('Os outros largaram tudo e bazaram, cada um para seu lado.', 5);
};
/** The man with the newspaper gets up at last, and leads to where the others are. */
/** Behind the workshop, where the alley ends: he sees the gate of its yard from there, and nobody walks past. */
const HIDE: [number, number] = [40.4, -18.4];
const PAPER: Tail = {
  id: 'jornal', who: 'jornal', way: [{ at: [-8.6, -11.4] }, { at: [-1.0, -15.4], look: 2.6 }, { at: [8.4, -13.0] }, { at: [13.6, -7.4], look: 3 }, { at: [17.0, -6.2] }, { at: [22.4, -6.2], act: 'phone', face: S }],
  go: 'O homem do jornal levantou-se, e vai-se embora com pressa. Segue-o a uns dez passos, sem que ele te veja.',
  seen: 'Ele topou-te, e voltou para o banco a disfarçar. Afasta-te, deixa-o acalmar, e tenta outra vez com mais distância.', lost: 'Perdeste-o de vista. Ele volta sempre ao mesmo banco: espera lá por perto.',
  end: (m) => { m.free.add('Beco da oficina'); m.s.snd.locker(); m.story.point(['Janela da oficina']); m.read('Onde o homem do jornal foi', 'Bateu três vezes na janela da oficina fechada. Lá dentro, alguém apagou a luz e tornou a acendê-la. É ali que eles estão.'); const g = man(m, 'jornal'); m.later(6, () => g?.settle()); },
};
/** Whoever is left with something in his pocket runs for it, on the side of the square where the player is. */
const runs = (m: Mission): Hunt => {
  const x = m.where.x;
  return {
    id: 'marreta', who: 'marreta', go: 'O Marreta foge com o telemóvel do Faísca! É lá que está o nome de quem pagou. Apanha-o!',
    way: x > 15 ? [[40.4, -19.0], [24, -21.2], [6, -20.6], [0, -10], [-8, 4], [-14, 11.4], [-30, 15], [-41, 15.4]] : x < -15 ? [[-38.6, -13.4], [-40, 0], [-40, 14.8], [-20, 15], [-6, 9.6], [3.4, -1.6], [12, -18], [30, -21.4]] : [[16.4, -4], [10, 9.6], [-2, 13.6], [-14, 11.4], [-14.6, -6], [-11, -18.4], [-30, -21.4]],
    got: (m) => { m.give('fone', 'Tens o telemóvel do Faísca. Lá dentro há um só número gravado: «Fato branco, Ilha».'); m.flag('largou'); m.later(3, () => { const g = man(m, 'marreta'); g?.set_off([{ at: [g.pos.x > 0 ? 43 : -43, -21.4] }], 2.6); m.later(12, () => g?.enter(false, m.s.level)); }); },
    lost: (m) => { const g = man(m, 'marreta'); m.flag('caiu'); g?.enter(false, m.s.level); m.note('O Marreta saltou para um candongueiro em andamento. Mas o telemóvel caiu-lhe do bolso, ao pé do banco do jornal.', 7); },
  };
};
/** Nothing is left to be done but to tell Dona Luzia: he is caught, and whoever ran has been run after. */
const calm = (m: Mission) => (m.done.has('preso') || !m.target.alive) && (m.has.has('fone') || out(m, 'marreta') && !m.done.has('caiu'));
const begin = (x: number): [number, number] => (x > 15 ? [40.2, -8.6] : x < -15 ? [-33.4, -13.2] : [14.2, -15.6]);
/** What whoever talked has to say once he has been found out. */
const confess = (ask: string, why: string, more: Reply[] = []): Record<string, Say> => ({
  culpado: { text: `Fala baixo, por favor! ${why}`, ask: [{ text: 'Conta-me tudo, e ninguém fica a saber.', go: 'plano' }, { text: ask, go: 'plano' }] },
  plano: { shows: ['Oficina fechada', 'Portão do quintal', 'Carro no beco'], clue: 'Quem falou, sobre o assalto', run: (m) => { m.flag('sabe:plano'); m.free.add('Quintal da Dona Luzia'); },
    text: 'É às cinco e meia em ponto. O Faísca e o Marreta saem da oficina fechada, dão a volta pelas traseiras e entram pelo portão do quintal, quando as senhoras estiverem à frente. O carro fica no beco, virado para a avenida. E o Faísca nem quer o kumbu: esse é para os outros. Ele só quer uma caixinha de madeira.',
    ask: [{ text: 'Uma caixinha? Com o quê lá dentro?', go: 'caixa', once: true }, { text: 'Ainda tens maneira de falar com ele?', go: 'liga', once: true }, { text: 'Não saias daqui. E bico calado.' }] },
  caixa: { text: 'Não sei, juro. Alguém lhe pagou só por isso. Um homem que ele trata por senhor.', clue: 'Quem falou, sobre a caixinha', ask: [{ text: 'E ainda tens maneira de falar com ele?', go: 'liga', once: true }, { text: 'Tá bem. Bico calado.' }] },
  liga: { shows: ['Pátio das grades'], text: 'Tenho. Ele atende sempre, e acredita em tudo o que eu disser. Se lhe disser que mudaram o cofre de sítio, ele vai direitinho a esse sítio. Só preciso que me digas qual.', clue: 'Quem falou, sobre o telefone do Faísca', run: (m) => m.flag('sabe:mentira'), ask: [{ text: 'Espera pelo meu sinal.' }] },
  mente: { text: 'Pronto, já lhe liguei. Disse-lhe que o cofre foi para o pátio das grades, atrás da barbearia, por causa das obras. Ele riu-se. Agora põe lá qualquer coisa que se pareça com um cofre, senão ele nem chega a entrar.', run: (m) => m.flag('mentira'), ask: [{ text: 'Agora sim, ficámos quites.' }] },
  calado: { text: 'Já fiz o que pediste. Só quero que isto acabe.', ask: [{ text: 'Liga ao Faísca. Diz-lhe que o cofre está no pátio das grades.', go: 'mente', when: (m) => plan(m, 'mentira') && !m.done.has('mentira') }, { text: 'Ainda tens maneira de falar com ele?', go: 'liga', once: true, when: (m) => !m.done.has('sabe:mentira') }, ...more, { text: 'Falta pouco.' }] },
});
/** Where somebody begins who may or may not have been the one. */
const start = (name: string, usual: (m: Mission) => string) => (m: Mission) => (guilty(m, name) ? (m.done.has('sabe:plano') ? 'calado' : 'culpado') : usual(m));

export const MAIANGA: MissionDef = {
  id: 'maianga', map: 'maianga', n: 1, province: 'Luanda', bairro: 'Maianga', title: 'A hora da kixikila', place: 'Largo da Maianga, Luanda', when: 'Sábado, 16:40',
  brief: [
    'Todos os meses, vinte senhoras da Maianga guardam dinheiro juntas. Chama-se kixikila: hoje guardam todas, amanhã recebe uma, e ninguém fica para trás. O bolo deste ano está no cofre da Dona Luzia, na casa de costura.',
    'Alguém enfiou um bilhete por baixo da porta dela: «Hoje, às cinco e meia, vão-vos assaltar.» São propinas, consultas e chapas de zinco. Adiar não dá, e a ajuda chega sempre tarde.',
    'Descobre quem anda a vigiar o largo, quem é que vendeu a hora, e apanha-os antes que batam à porta. Sem mortos: isto é um bairro, não é uma guerra.',
  ],
  intro: {
    story: [
      'A kixikila é mais velha do que os bancos. Vinte senhoras juntam um bocado do que ganham, todos os meses, e cada uma recebe tudo à sua vez. Só há uma regra: confiança.',
      'Este ano o bolo ficou na casa de costura da Dona Luzia, na Maianga. Hoje entrega-se. Mas de manhã apareceu um bilhete debaixo da porta: «Às cinco e meia vão-vos assaltar.»',
      'A hora só foi combinada na quinta-feira, e só quatro pessoas de fora a ouviram. Uma delas falou.',
    ],
    you: 'Chamam-te Palanca. Chegaste a Luanda sem nada, e ganhaste nome a encontrar o que os outros perdem. Hoje ligou-te um homem que se apresenta como Imbondeiro. Não disse quem é. Disse só onde. Não usas armas: prometeste-o ao teu avô. Usas a cabeça.',
    goal: 'Descobre quem vigia e quem falou, escolhe a tua maneira de os travar, e apanha o Faísca vivo.',
    lead: 'Estás na avenida, à entrada do largo. A casa de costura é a cor-de-rosa, do lado esquerdo.',
  },
  limit: { min: [60, 50, 38], by: 'São quase cinco e meia', why: 'Às cinco e meia as senhoras entram para receber, e eles entram atrás delas.', late: 'Entraram pelas traseiras e saíram em dois minutos. No quarto ficou um cofre aberto, e na sala, vinte senhoras sentadas, sem dizer nada.' },
  mercy: { goal: 'Apanha o Faísca, e ouve a Dona Luzia', done: (m) => (m.done.has('preso') || !m.target.alive) && m.has.has('puncao'), seen: 'É ele: o Faísca' },
  suits: {
    rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] },
    mecanico: { name: 'Mecânico', sleeve: [0.35, 0.45, 0.62] },
    comparsa: { name: 'Homem do Faísca', sleeve: [0.42, 0.43, 0.47] },
  },
  own: 'rua', quiet: true, money: 6500,
  zones: [
    { name: 'Oficina fechada', box: [18, 28.4, -17.2, -7.6], suits: ['comparsa'], grave: true },
    { name: 'Quintal da oficina', box: [28.4, 38, -17.2, -7.6], suits: ['comparsa', 'mecanico'] },
    { name: 'Telhado', box: [18, 26.4, 7, 13], suits: ['comparsa'] },
    { name: 'Quarto do cofre', box: [-28.4, -24.4, -13, -8], suits: [] },
    { name: 'Quintal da Dona Luzia', box: [-38, -24.4, -17.2, -8], suits: [] },
    { name: 'Casa de costura', box: [-28.4, -18, -17.2, -8] },
    { name: 'Bar do Tio Zeca', box: [-24.8, -16.4, -4.8, 5.2] },
    { name: 'Barbearia', box: [18, 24.4, -4.8, 1.2] },
    { name: 'Pátio das grades', box: [24.4, 29.8, -4.8, 13] },
    { name: 'Beco das traseiras', box: [-42.4, -38, -20, 17.4] }, { name: 'Beco das traseiras', box: [38, 42.4, -20, 17.4] }, { name: 'Rua de trás', box: [-42.4, 42.4, 13, 17.4] },
    { name: 'Largo da Maianga', box: [-18, 18, -20, 13] },
    { name: 'Avenida', box: [-90, 90, -90, 90] },
  ],
  people: [
    { id: 'faisca', role: 'target', model: 'faisca', suit: 'comparsa', voice: 'g3', name: 'Faísca', safe: [26.6, -15.4], brief: 'Camisa preta e vermelha, fio de ouro, ténis brancos. Fala pouco e nunca corre. Quem o conhece diz que só trabalha por encomenda.',
      stops: [f(23.9, -12.0, { face: E, act: 'read', wait: 40, tag: 'mesa', say: 'Entramos pelo quintal, com as velhas à frente a contar. O kumbu é vosso. Eu só quero a caixinha.' }), f(26.6, -13.6, { face: S, act: 'phone', wait: 26, say: 'Sim, senhor. Hoje mesmo. Uma caixinha de madeira, com dois chifres na tampa. Eu sei.' }), f(21.2, -10.2, { face: 0.6, act: 'cross', wait: 18 })] },
    { id: 'marreta', role: 'chief', model: 'capanga2', suit: 'comparsa', voice: 'g2', name: 'Marreta', gun: 'pistola', size: 1.06, stops: [f(21.7, -13.2, { face: W, act: 'cross', wait: 30, say: 'E se a velha não abrir? A mão dela abre.' }), f(27.0, -9.4, { face: W, act: 'back', wait: 16 })] },
    { id: 'jornal', role: 'guard', model: 'capanga', suit: 'comparsa', voice: 'g1', gun: 'pistola', stops: [f(-12.2, -7.0, { face: E, act: 'sit', also: 'read', wait: 44, say: 'Já li esta página dez vezes…' }), f(-14.6, -3.6, { face: E, act: 'phone', wait: 14, say: 'Tudo calmo. A velha não saiu.' }), f(-9.4, -10.2, { face: E, act: 'back', wait: 9 })] },
    { id: 'telhado', role: 'guard', model: 'capanga', suit: 'comparsa', voice: 'g3', gun: 'pistola', size: 0.98, stops: [f(19.4, 10.2, { face: E, act: 'phone', wait: 26 }), f(19.6, 8.2, { face: -2.2, wait: 14 }), f(23.6, 11.4, { face: N, act: 'back', wait: 10 })] },
    { id: 'motorista', role: 'guard', model: 'capanga2', suit: 'comparsa', voice: 'g2', gun: 'pistola', stops: [f(-39.0, -18.4, { face: W, act: 'cross', wait: 22, say: 'Cinco e meia, motor ligado. Cinco e trinta e dois, já não me vês.' }), f(-37.0, -21.6, { face: S, act: 'phone', wait: 15 }), f(-39.4, -9.6, { face: N, wait: 8 })] },
    { id: 'patio', role: 'guard', model: 'capanga', suit: 'comparsa', voice: 'g1', gun: 'pistola', hard: true, stops: [f(31.6, -12.2, { face: W, act: 'cross', wait: 22 }), f(35.8, -10.2, { face: W, act: 'phone', wait: 12 })] },
    { id: 'esquina', role: 'guard', model: 'capanga2', suit: 'comparsa', voice: 'g2', gun: 'pistola', hard: true, stops: [f(39.6, 9.4, { face: S, act: 'phone', wait: 18 }), f(28.0, 14.6, { face: W, wait: 8 }), f(39.8, -16.0, { face: N, act: 'back', wait: 12 })] },
    { id: 'luzia', role: 'civil', model: 'luzia', suit: 'bairro', voice: 'f1', name: 'Dona Luzia', size: 0.94, safe: [-25.6, -15.6], stops: [f(-23.3, -14.2, { face: W, act: 'work', wait: 60 }), f(-21.6, -10.6, { face: 0.5, act: 'back', wait: 12 })] },
    { id: 'paulina', role: 'civil', model: 'paulina', suit: 'bairro', voice: 'f1', name: 'Paulina', size: 0.95, safe: [-26, -15], stops: [f(-20.45, -9.7, { face: W, act: 'sit', also: 'work', wait: 90 }), f(-19.6, -14.9, { face: 2.4, act: 'work', wait: 14 })] },
    { id: 'zeca', role: 'civil', model: 'zeca', suit: 'bar', voice: 't1', name: 'Tio Zeca', safe: [-24, 3.6], stops: [f(-23.9, 1.0, { face: W, act: 'work', wait: 40 }), f(-23.9, -1.0, { face: W, act: 'work', wait: 16 })] },
    { id: 'calisto', role: 'civil', model: 'calisto', suit: 'bairro', voice: 't2', name: 'Calisto', safe: [22.6, 0.4], stops: [f(21.3, -2.0, { face: S, act: 'work', wait: 40 }), f(17.4, -0.4, { face: E, act: 'cross', wait: 14 })] },
    { id: 'edson', role: 'civil', model: 'convidado', suit: 'bairro', voice: 't2', name: 'Edson', safe: [22, 5.4], stops: [f(19.5, 4.2, { face: E, act: 'work', wait: 60 })] },
    { id: 'moises', role: 'civil', model: 'jardineiro', suit: 'bairro', voice: 't1', name: 'Kota Moisés', safe: [8, 9], stops: [f(4.98, 1.43, { face: W, act: 'sit', also: 'work', wait: 999 })] },
    { id: 'parceiro', role: 'civil', model: 'operario2', suit: 'bairro', voice: 't2', safe: [9, 10], stops: [f(6.22, 1.37, { face: E, act: 'sit', wait: 999, say: 'Dobro cinco! Ó kota, tás a dormir?' })] },
    { id: 'fina', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', name: 'Dona Fina', size: 0.93, safe: [-6, 11.6], stops: [f(-3.6, 10.3, { face: S, act: 'work', wait: 60 })] },
    { id: 'freguesa', role: 'civil', model: 'sandra', suit: 'bairro', voice: 'f1', size: 0.94, safe: [-9, 12], stops: [f(-3.2, 7.9, { face: N, act: 'talk', wait: 30 }), f(12.6, 1.6, { face: W, act: 'phone', wait: 20 }), f(-18.6, 14.8, { face: S, wait: 8 })] },
    { id: 'cliente1', role: 'civil', model: 'operario', suit: 'bairro', voice: 't2', safe: [-22, 3], stops: [f(-19.6, 3.5, { face: S, act: 'sit', also: 'drink', wait: 999, say: 'A oficina fechou há um ano. E ontem à noite havia lá luz.', clue: 'Conversa no bar, sobre a oficina' })] },
    { id: 'cliente2', role: 'civil', model: 'henrique', suit: 'bairro', voice: 't1', safe: [-22, -3], stops: [f(-19.4, 0.8, { face: 2.6, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'passeio1', role: 'civil', model: 'ines', suit: 'bairro', voice: 'f1', size: 0.94, safe: [8, 14.8], stops: [f(-40, 13.6, { face: S, wait: 4 }), f(2, 15.0, { face: S, act: 'phone', wait: 12 }), f(40, 15.0, { face: S, wait: 5 })] },
    { id: 'passeio2', role: 'civil', model: 'bruno', suit: 'bairro', voice: 't2', safe: [-30, -21.4], stops: [f(-36, -21.4, { face: E, wait: 4 }), f(-8.6, -21.6, { face: S, act: 'phone', wait: 16 }), f(36, -21.4, { face: W, wait: 4 }), f(10, -16.6, { face: N, act: 'cross', wait: 10 })] },
    ...([['cozinheira', -20.4, -12.4, 2.6], ['empregada', -20.9, -13.7, W], ['convidada2', -19.4, -15.4, 0.4]] as [string, number, number, number][]).map(([model, x, z, face], i) => ({ id: 'mae' + i, role: 'civil' as const, model, suit: 'bairro', voice: 'f1', size: 0.94, from: 3, safe: [-22, -11] as [number, number], stops: [f(x, z, { face, act: 'talk' as const, wait: 999 })] })),
  ],
  start: [2.4, -21.6, -0.35], flee: [-37, -25.6],
  exits: [{ at: [-10.2, -21.6], label: 'Apanhar o candongueiro', watched: 'Com esta confusão, o candongueiro não pára. Espera que a poeira baixe.' }],
  hides: [{ at: [-39.6, 6.2], label: 'no contentor do lixo' }, { at: [39.6, 2.6], label: 'no contentor do lixo' }, { at: [-29.6, -9.0], label: 'atrás do tanque' }, { at: [27.4, 11.6], label: 'atrás das grades' }, { at: [29.0, -9.4], label: 'atrás dos pneus' }],
  power: { at: [28.6, -13.2], y: 1.5, label: 'a luz da oficina', on: 'Ligar', off: 'Desligar' },
  items: [
    { id: 'maquina', model: 'arca', at: [-30.2, -15.4], turn: 0.4, label: 'Levar a arca velha', name: 'Arca de uma máquina de costura', look: 'De ferro, com fecho. A máquina morreu há dez anos, a arca é que não. De longe, parece mesmo um cofre.', when: (m) => plan(m, 'mentira') },
  ],
  goods: {
    corrente: { name: 'Corrente e cadeado', look: 'A corrente é da geleira do bar. O cadeado fecha à primeira, e só abre a quem tem a chave. A chave ficou com o Tio Zeca.' },
    vela: { name: 'Cabo de vela', look: 'Um cabo preto, do tamanho de um palmo. Sem ele, um motor é só um peso.' },
    mangas: { name: 'Duas mangas', look: 'Maduras. A Dona Fina escolheu-as pelo cheiro.' },
    fone: { name: 'Telemóvel do Faísca', look: 'Dos baratos, dos que se usam uma vez. Um só número gravado, sem nome: «Fato branco, Ilha».' },
    puncao: { name: 'Caixinha do punção', look: 'Madeira escura, com dois chifres gravados na tampa. Lá dentro, um punção de aço: a marca com que um ourives assina o ouro. Por baixo, a navalha: «Firmino e Abel, São Paulo».' },
  },
  uses: [
    { id: 'olho_jornal', at: [-12.0, -7.8], y: 1.1, reach: 4.6, label: 'Reparar no homem do jornal', hold: 0.9, plain: true, once: true, mark: 'Homem do jornal', when: (m) => !out(m, 'jornal'), run: (m) => { m.read('O homem do jornal', 'O jornal é de quarta-feira. Está há dez minutos na mesma página, e os olhos dele não saem da casa de costura.'); count(m); } },
    { id: 'olho_telhado', at: [15.4, 9.6], y: 2.2, reach: 6, label: 'Reparar no homem do telhado', hold: 0.9, plain: true, once: true, mark: 'Homem do telhado', when: (m) => !out(m, 'telhado'), run: (m) => { m.read('O homem do telhado', 'Finge que arranja uma antena. A antena não tem fio. Dali vê-se o largo inteiro, e a porta da Dona Luzia.'); count(m); } },
    { id: 'olho_carro', at: [-39.0, -17.2], y: 1.1, reach: 5.6, label: 'Reparar no jipe', hold: 0.9, plain: true, once: true, mark: 'Carro no beco', run: (m) => { m.read('O jipe do beco', 'Virado para a avenida, com a chave na ignição. A chapa da matrícula está presa com arame. Ninguém estaciona assim para ir comprar pão.'); count(m); } },
    { id: 'maco', at: [-11.6, -5.6], y: 0.3, reach: 1.9, label: 'Apanhar o maço de cigarros vazio', hold: 0.4, plain: true, once: true, when: (m) => m.story.act >= 1, run: (m) => m.read('Maço de cigarros, debaixo do banco', 'Vazio. Por dentro, um número escrito a caneta. O princípio ficou numa poça de café, mas o fim lê-se bem: acaba em 7.') },
    { id: 'janela', at: [23.6, -7.0], y: 1.5, reach: 1.6, label: 'Encostar o ouvido à janela', hold: 2.2, plain: true, once: true, when: (m) => m.story.act < 3 && (m.done.has('seguiu:jornal') || m.story.act > 0), mark: 'Janela da oficina', run: (m) => { m.flag('sabe:caixinha'); m.read('Escutado à janela da oficina', '«O kumbu é vosso. Eu só quero a caixinha de madeira, a dos dois chifres. O homem paga por ela mais do que há naquele cofre todo.»'); } },
    { id: 'fone', at: [-11.8, -4.6], y: 0.2, reach: 2, label: 'Apanhar o telemóvel do Faísca', hold: 0.4, once: true, mark: 'Telemóvel do Faísca', when: (m) => m.done.has('caiu') && !m.has.has('fone'), run: (m) => m.give('fone', 'Tens o telemóvel do Faísca. Lá dentro há um só número gravado: «Fato branco, Ilha».') },
    { id: 'vela', at: [-40.4, -19.5], y: 0.9, reach: 1.7, label: 'Tirar o cabo da vela ao jipe', hold: 2.4, once: true, mark: 'Motor do jipe', when: (m) => plan(m, 'cercar'), run: (m) => m.give('vela', 'Este jipe já não vai a lado nenhum. E quem dá à chave só descobre isso no fim.') },
    { id: 'botoes', at: [-24.9, -12.5], y: 0.5, reach: 1.8, label: 'Encher o cofre de botões e ferro velho', hold: 2, plain: true, once: true, mark: 'Cofre da Dona Luzia', when: (m) => plan(m, 'trocar') && m.done.has('trabalho:rolos'), run: (m) => m.note('Trinta quilos de botões, moedas velhas e tesouras partidas. Pesa como dinheiro, e soa como dinheiro.', 5) },
    { id: 'isco', at: [26.8, 5.6], reach: 2.2, label: 'Pôr a arca no fundo do pátio', needs: 'maquina', hold: 1.2, plain: true, once: true, mark: 'Fundo do pátio', when: (m) => plan(m, 'mentira'), run: (m) => { m.has.delete('maquina'); m.flag('isco'); m.note('Encostada à parede, meio tapada com um pano. Do portão, juras que é o cofre.', 5); } },
    { id: 'cadeado_oficina', at: [29.0, -15.3], y: 1.1, reach: 2.2, label: 'Passar a corrente na porta da oficina', needs: 'corrente', hold: 1.6, once: true, mark: 'Porta da oficina', when: (m) => plan(m, 'trocar') && m.at('oficina'), run: (m) => { m.has.delete('corrente'); m.bind('faisca', 23.4, -11.4, E); m.s.snd.locker(); scatter(m); m.note('Lá dentro ouve-se um saco a abrir, e botões a cair no chão. Depois, silêncio. Depois, o Faísca aos pontapés à porta.', 7); } },
    { id: 'cadeado_patio', at: [27.0, -5.6], y: 1.1, reach: 2.2, label: 'Fechar o portão e passar a corrente', needs: 'corrente', hold: 1.6, once: true, mark: 'Portão do pátio', when: (m) => plan(m, 'mentira') && m.at('patio'), run: (m) => { m.has.delete('corrente'); m.bind('faisca', 27.0, 7.4, S); m.s.snd.locker(); for (const d of m.s.things.doors) if (d.data.name === 'patio' && d.want) m.s.things.toggle(d); scatter(m); m.note('Quatro paredes, vidro partido por cima, e uma arca vazia. O Faísca sentou-se. Percebeu.', 6); } },
    { id: 'jante', at: [2.9, -5.4], y: 1.7, reach: 2.4, label: 'Bater na jante', hold: 0.8, once: true, plain: true, mark: 'Jante da mulemba', when: (m) => plan(m, 'cercar') && m.done.has('saiu') && !m.done.has('preso') && (m.at('quintal') || m.at('cofre') || m.at('beco')), run: (m) => {
      const T = m.target, at = T.pos.clone(); m.s.snd.bell(); m.later(0.7, () => m.s.snd.bell()); m.later(1.4, () => m.s.snd.bell());
      m.bind('faisca', at.x, at.z, T.yaw);
      ['zeca', 'fina', 'calisto', 'edson', 'passeio1', 'passeio2', 'parceiro'].forEach((id, i) => { const a = i * 0.9 + 0.4, r = 2 + (i % 2) * 0.7, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r; m.moves(id, [f(x, z, { face: Math.atan2(at.x - x, at.z - z), act: 'cross', wait: 999 })]); });
      scatter(m); m.note('Ferro contra ferro, três vezes. As portas abrem-se todas ao mesmo tempo. Panelas, vassouras, uma tesoura de costura. O Faísca olha para trás, e o carro não pega.', 8);
    } },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)) }),
  locks: [
    { id: 'falou', at: [-22.3, -14.2], y: 1.1, reach: 2.6, plain: true, label: 'Dizer à Dona Luzia quem falou', mark: 'Dona Luzia', case: cases.maianga, when: (m) => m.story.act === 1 && !!m.near('luzia', 5) && m.def.locks![0].case!.facts.some((q) => m.knows(q)),
      puzzle: (s) => ({ kind: 'word', title: 'Quem vendeu a hora?', about: 'A Dona Luzia pousa a tesoura. «Diz-me o nome, meu filho. Mas pensa bem, que isto é um bairro pequeno.»', words: [...cases.MAIANGA], keys: [cases.spoke(s)] }),
      run: (m, ok) => { if (ok) return m.tellAs('luzia', 'Eu já desconfiava, e não queria acreditar. Vai lá falar com essa pessoa. Com calma, ouviste?'); m.tellAs('luzia', 'Não. Por esse ponho eu a mão no fogo. Pensa outra vez.'); if (m.slip('falou') >= 2) { m.time += 240; m.note('Andar a acusar gente faz barulho. Perdeste quatro minutos a acalmar o largo.', 6); } } },
  ],
  signs: [
    nameBoard([-17.88, 2.72, -12.6], 90, 4.4, ['FLOR DA MAIANGA', 'costura e arranjos'], '#8e2f4d', '#fff3da', 'roupa'),
    nameBoard([-16.32, 2.62, 0.2], 90, 4.6, ['BAR DO TIO ZECA'], '#17406b', '#ffe08a', 'bar'),
    nameBoard([17.88, 2.66, -1.4], -90, 3.6, ['BARBEARIA CALISTO', 'corte e barba'], '#efe9da', '#17406b', 'pessoa'),
    nameBoard([17.4, 2.62, 4.2], -90, 3.4, ['EDSON TELEMÓVEIS', 'arranjos e recargas'], '#2b6b4f', '#fff3da', 'loja'),
    { at: [17.90, 1.55, -15.4], turn: E, size: [1.5, 0.7], look: 'pintado', worn: true, text: ['OFICINA', 'Irmãos Unidos', 'ENCERRADO'], note: { title: 'Porta da oficina', text: '«Encerrado», diz a tinta, com um ano de sol em cima. Mas o cadeado da frente é novo, e por baixo da porta passa luz.' } },
    { at: [-17.86, 1.62, -8.7], turn: W, size: [0.62, 0.80], look: 'papel', text: ['KIXIKILA', 'Entrega: SÁBADO', '17h30', '', '(não é às 18h)', 'Trazer o cartão.'], note: { title: 'Aviso à porta da casa de costura', text: 'A entrega da kixikila mudou das seis para as cinco e meia. Quem mudou a hora foi a Dona Luzia, na quinta-feira.' } },
    { at: [-18.95, 1.60, -8.12], turn: S, size: [0.46, 0.60], look: 'papel', text: (s) => ['QUINTA-FEIRA', 'Passaram por cá:', ...cases.MAIANGA.filter((q) => q !== cases.spoke(s, 1)), 'Mudei a hora. L.'], note: (s) => ({ title: 'Folha de quinta-feira, na casa de costura', text: `«Passaram por cá: ${cases.MAIANGA.filter((q) => q !== cases.spoke(s, 1)).join(', ')}. Mudei a hora da entrega à frente deles. L.»` }) },
    { at: [17.93, 1.62, 6.35], turn: E, size: [0.44, 0.62], look: 'papel', text: (s) => ['NÚMEROS ÚTEIS', ...cases.MAIANGA.map((n, i) => `${n}: ...${[n === cases.spoke(s) ? 2 : n === cases.spoke(s, 1) ? 4 : 6 + (i % 3), n === cases.spoke(s) || n === cases.spoke(s, 1) ? 7 : [3, 8, 1, 5][i]].join('')}`)], note: (s) => ({ title: 'Números de telefone, na banca do Edson', text: `Os números de quem trabalha no largo. ${cases.MAIANGA.map((n, i) => `${n}: acaba em ${n === cases.spoke(s) || n === cases.spoke(s, 1) ? 7 : [3, 8, 1, 5][i]}`).join('. ')}.` }) },
    { at: [-14.0, 1.7, -19.4], up: 1.7, stake: true, turn: S, size: [1.3, 0.62], look: 'placa', text: ['LARGO DA MAIANGA', 'Luanda'] },
  ],
  life: { lanes: [
    { model: 'candongueiro', path: [[92, -60], [86, -28.2], [-86, -28.2], [-92, -60]], speed: 8, n: 2 }, { model: 'jipe', path: [[92, -60], [86, -28.2], [-86, -28.2], [-92, -60]], speed: 10, n: 1 },
    { model: 'candongueiro', path: [[-92, -60], [-86, -26.1], [86, -26.1], [92, -60]], speed: 7.5, n: 2 }, { model: 'camiao', path: [[-92, -60], [-86, -26.1], [86, -26.1], [92, -60]], speed: 6.5, n: 1 },
    { model: 'mota_gente', path: [[92, -60], [86, -28.4], [-86, -28.4], [-92, -60]], speed: 9.5, n: 2 }, { model: 'turismo', path: [[92, -60], [86, -28.2], [-86, -28.2], [-92, -60]], speed: 9, n: 2 },
    { model: 'mota_gente', path: [[-92, -60], [-86, -25.9], [86, -25.9], [92, -60]], speed: 9, n: 2 }, { model: 'turismo', path: [[-92, -60], [-86, -26.1], [86, -26.1], [92, -60]], speed: 8.5, n: 1 },
  ] },
  climbs: [{ at: [22.2, 13.3], top: [22.2, 3.13, 12.2], foot: [22.2, 0, 13.9], down: 'Descer pela escada', up: 'Subir ao telhado' }],
  trails: [{ name: 'A volta pelas traseiras', path: [[33, -12.6], [40, -12.6], [40, 14.6], [0, 15.0], [-40, 14.6], [-40, -13.4], [-33, -13.4]] }],
  places: [
    { name: 'Casa de costura', at: [-17.4, -12.6], icon: 'roupa' }, { name: 'Bar', at: [-16.4, 0.2], icon: 'bar' }, { name: 'Barbearia', at: [17.2, -2.8], icon: 'pessoa' }, { name: 'Banca do Edson', at: [17.0, 4.2], icon: 'loja' }, { name: 'Mesa do dominó', at: [5.6, 1.4], icon: 'pessoa' }, { name: 'Fruta da Dona Fina', at: [-3.6, 8.4], icon: 'loja' },
    { name: 'Grades de gasosa', at: [-10.4, -21.9], icon: 'trabalho', after: 'sitio:Grades de gasosa' },
    { name: 'Oficina fechada', at: [17.2, -12.4], icon: 'oficina', after: 'sitio:Oficina fechada' }, { name: 'Portão do quintal', at: [-38.6, -13.4], icon: 'porta', after: 'sitio:Portão do quintal' }, { name: 'Carro no beco', at: [-39.4, -17.2], icon: 'camiao', after: 'sitio:Carro no beco' }, { name: 'Pátio das grades', at: [27, -5.4], icon: 'porta', after: 'sitio:Pátio das grades' }, { name: 'Jante da mulemba', at: [2.9, -5.4], icon: 'trabalho', after: 'sitio:Jante da mulemba' },
  ],
  jobs: [
    { id: 'rolos', kind: 'haul', from: [-20.6, -15.6], to: [-22.6, 3.7], n: 3, pay: 0, what: 'rolos de pano', model: 'rolo', arms: 1, care: 'Devagar com isso, que não é só pano!', done: (m) => m.note('Três rolos de samakaka na geleira do Tio Zeca. E, enrolado lá dentro, o ano inteiro de vinte senhoras.', 6) },
    { id: 'grades', kind: 'haul', from: [-10.4, -21.9], to: [-22.4, -3.6], n: 4, pay: 5000, what: 'grades de gasosa', model: 'caixa', arms: 2 },
  ],
  acts: [
    { title: 'O largo', about: 'Um bilhete avisou a Dona Luzia: às cinco e meia vão assaltar a kixikila. Fala com ela, e descobre quem já anda a vigiar a casa.',
      open: [{ who: 'Imbondeiro', text: 'Palanca, bem-vindo à Maianga. É o teu primeiro salo comigo. Se correr bem, há mais.', s: 5 }, { who: 'Imbondeiro', text: 'Uma senhora recebeu um aviso. Fala com ela primeiro. Depois abre os olhos.', s: 5 }],
      tasks: [
        { id: 'luzia', text: 'Fala com a Dona Luzia, na casa de costura', at: 'luzia', done: (m) => m.story.spoke('luzia'), hints: ['A Dona Luzia está na casa cor-de-rosa, à esquerda de quem entra no largo. Entra e fala com ela.'] },
        { id: 'caras', text: 'Pergunta ao Kota Moisés, na mesa do dominó, que caras novas viu hoje', at: 'moises', when: (m) => m.story.spoke('luzia'), done: (m) => noted(m, 'O Kota Moisés, sobre as caras novas') || eyes(m).length > 2, hints: ['O Kota Moisés joga dominó na mesa do meio do largo, e vê toda a gente que chega. Pergunta-lhe que caras novas viu hoje.'] },
        { id: 'olho1', text: 'Aproxima-te do homem do jornal, e repara nele', at: 'olho_jornal', when: told, done: (m) => m.done.has('olho_jornal') || out(m, 'jornal'), hints: ['O homem do jornal está num banco do largo, virado para a casa de costura. Chega-te a ele e repara no jornal.'] },
        { id: 'olho2', text: 'Vai até à banca do Edson, olha para o telhado ao lado, e repara no homem da antena', at: 'olho_telhado', when: told, done: (m) => m.done.has('olho_telhado') || out(m, 'telhado'), hints: ['Vai até à banca do Edson e olha para cima. O homem da antena está no telhado mesmo ao lado.'] },
        { id: 'olho3', text: 'Procura o jipe no beco, atrás da casa de costura, e repara nele', at: 'olho_carro', when: told, done: (m) => m.done.has('olho_carro'), hints: ['O jipe está no beco, atrás da casa de costura, virado para a avenida. Dá a volta à casa e repara nele.'] },
        { id: 'segue', text: 'Segue o homem do jornal, sem que ele te veja', mark: 'Homem do jornal', at: 'jornal', when: (m) => eyes(m).length > 2, done: (m) => m.done.has('seguiu:jornal') || m.done.has('janela'), hints: ['Vai atrás do homem do jornal, a uns dez passos. Quando ele olhar para trás, pára, ou mete-te no meio das pessoas.'] },
        { id: 'janela', text: 'Encosta o ouvido à janela da oficina, no beco ao lado da barbearia', at: 'janela', when: (m) => m.done.has('seguiu:jornal'), done: (m) => m.done.has('janela'), hints: ['A janela da oficina dá para o beco ao lado da barbearia do Calisto. Encosta o ouvido, e escuta até ao fim.'] },
      ],
      tick: (m) => { if (eyes(m).length > 2 && !m.done.has('janela')) tail(m, PAPER); } },
    { title: 'Quem falou', about: 'A hora só mudou na quinta-feira, e só quatro pessoas de fora a ouviram. Uma delas vendeu-a. Descobre qual, e fá-la dizer o resto.',
      open: [{ who: 'Imbondeiro', text: 'Três homens, e sabem a hora certa. Ninguém adivinha uma hora.', s: 4.5 }, { who: 'Imbondeiro', text: 'Alguém do bairro falou. Não acuses ninguém sem teres a certeza.', s: 4.5 }],
      tasks: [
        { id: 'falou', text: 'Descobre quem vendeu a hora, e diz o nome à Dona Luzia', at: 'luzia', lock: 'falou', done: (m) => m.done.has('falou'), hints: ['São quatro nomes. O culpado soube a hora, viu o cofre, e tem um número que acaba em sete. Procura as quatro pistas, uma a uma.', 'Já tens tudo no caderno. Risca quem não esteve lá na quinta-feira, quem não viu o cofre, e quem tem outro número. O nome que sobrar, diz à Dona Luzia.'] },
        ...cases.MAIANGA.map((n, i) => ({ id: 'aperta' + i, text: `Vai falar com ${n.startsWith('Tio') ? 'o ' : n === 'Paulina' ? 'a ' : 'o '}${n}, e ouve tudo até ao fim`, at: ['edson', 'calisto', 'paulina', 'zeca'][i], when: (m: Mission) => guilty(m, n), done: (m: Mission) => m.done.has('sabe:plano'), hints: ['Já sabes quem foi. Vai falar com essa pessoa sem gritar, e ouve até ao fim: ela diz-te por onde é que eles entram.'] })),
      ] },
    { title: 'Antes das cinco e meia', about: 'Já sabes como é que eles vêm. Escolhe a tua maneira de os travar, e deixa tudo pronto.',
      open: [{ who: 'Imbondeiro', text: 'Agora sabes mais do que eles. Usa isso.', s: 3.5 }, { who: 'Imbondeiro', text: 'E traz-me o que está nessa caixinha. Isso interessa-me.', s: 4 }],
      plans: { must: true, ask: 'Eles vêm às cinco e meia, pelas traseiras. Como é que os travas?', list: [
        { id: 'trocar', way: 0, name: 'Trocar o que está no cofre', about: 'O kumbu sai dali dentro dos rolos de pano, à vista de toda a gente. No cofre ficam botões. Eles levam o saco para a oficina, vão contar, e tu fechas-lhes a porta por fora.', cost: 'Três viagens, e uma corrente', known: (m) => m.done.has('sabe:cofre') },
        { id: 'cercar', way: 1, name: 'Chamar o bairro', about: 'Na mulemba há uma jante pendurada. Quando toca, o largo inteiro vem à rua. Falta avisar três pessoas, e tratar do carro, para eles não terem por onde sair.', cost: 'Três favores', known: (m) => m.done.has('sabe:jante') },
        { id: 'calada', way: 2, name: 'Um a um, pela calada', about: 'Primeiro os que vigiam, sem ninguém dar por nada. Depois esperas pelo Faísca no quarto do cofre, atrás da porta.', cost: 'Sangue-frio', known: (m) => ['olho_jornal', 'olho_telhado', 'olho_carro'].every((k) => m.done.has(k)) },
        { id: 'mentira', way: 3, name: 'Dar-lhes uma mentira', about: 'Quem vendeu a hora vende-lhes agora outro sítio: o pátio das grades, que só tem um portão. Lá dentro, uma arca que parece um cofre. Eles entram, tu fechas.', cost: 'Uma chamada, e uma corrente', known: (m) => m.done.has('sabe:mentira') },
      ] },
      tasks: [
        { id: 'abre', plan: 'trocar', text: 'Convence a Dona Luzia a tirar o kumbu do cofre', at: 'luzia', done: (m) => m.done.has('cofre:aberto'), hints: ['Só a Dona Luzia abre o cofre. Fala com ela, e explica-lhe que eles já sabem onde ele está.'] },
        { id: 'rolos', plan: 'trocar', text: 'Leva os rolos de pano para a geleira do Tio Zeca', at: 'luzia', when: (m) => m.done.has('cofre:aberto'), done: (m) => m.done.has('trabalho:rolos'), hints: ['Os rolos de pano estão ao pé da montra da Dona Luzia. Leva os três à geleira do Tio Zeca, sem correr.'] },
        { id: 'botoes', plan: 'trocar', text: 'Enche o cofre de botões', at: 'botoes', when: (m) => m.done.has('trabalho:rolos'), done: (m) => m.done.has('botoes'), hints: ['No quarto de trás há caixas de botões. Enche o cofre com isso, para o saco pesar como dinheiro.'] },
        { id: 'corrente', plan: 'trocar mentira', text: 'Arranja uma corrente e um cadeado', at: 'zeca', done: (m) => m.has.has('corrente'), hints: ['O Tio Zeca tem uma corrente com cadeado na geleira do bar. Ou lhe pagas três mil, ou lhe levas as grades que estão no passeio.'] },
        { id: 'moises', plan: 'cercar', text: 'Pede ajuda ao Kota Moisés', at: 'moises', done: (m) => m.done.has('ajuda:moises'), hints: ['O Kota Moisés só ajuda quem souber responder à pergunta do dominó. Conta as pontas da mesa depois de ele jogar.', 'Quando o kota põe o um-cinco, as pontas ficam seis e cinco. As tuas pedras servem nas duas, e a dele não. Responde que acabas tu.'] },
        { id: 'zeca', plan: 'cercar', text: 'Pede ajuda ao Tio Zeca', then: ['trabalho:grades', 'Fala com o Tio Zeca, que as grades já lá estão'], at: 'zeca', done: (m) => m.done.has('ajuda:zeca'), hints: ['Leva ao Tio Zeca as quatro grades de gasosa que estão no passeio, ao pé do candongueiro. Depois disso, ele ajuda-te.'] },
        { id: 'fina', plan: 'cercar', text: 'Pede ajuda à Dona Fina', at: 'fina', done: (m) => m.done.has('ajuda:fina'), hints: ['A Dona Fina vende fruta ao fundo do largo. Diz-lhe que vão roubar a kixikila: é o dinheiro da escola da neta dela.'] },
        { id: 'vela', plan: 'cercar', text: 'Tira o cabo da vela ao jipe do beco', at: 'vela', done: (m) => m.has.has('vela'), hints: ['O jipe está no beco, atrás da casa de costura. Espera que o homem vá telefonar à esquina, e tira o cabo do motor.'] },
        { id: 'k_jornal', plan: 'calada', text: 'Põe a dormir o homem do jornal', mark: 'Homem do jornal', at: 'jornal', done: (m) => out(m, 'jornal'), hints: ['Quando o homem do jornal se levanta para telefonar, fica de costas. Chega-te por trás, agachado, e adormece-o.'] },
        { id: 'k_telhado', plan: 'calada', text: 'Põe a dormir o homem do telhado', mark: 'Homem do telhado', at: 'telhado', done: (m) => out(m, 'telhado'), hints: ['Há uma escada encostada à casa, do lado da rua de trás. Sobe por lá, e apanha o homem da antena pelas costas.'] },
        { id: 'k_carro', plan: 'calada', text: 'Põe a dormir o homem do jipe', mark: 'Homem do jipe', at: 'motorista', done: (m) => out(m, 'motorista'), hints: ['O homem do jipe vai muitas vezes telefonar à esquina. Espera por ele no beco, onde ninguém passa.'] },
        { id: 'ligar', plan: 'mentira', text: 'Faz quem falou ligar ao Faísca com a mentira', at: (m) => m.s.guards.find((g) => g.name === cases.spoke(m.s.secret))?.id, done: (m) => m.done.has('mentira'), hints: ['Vai ter com quem vendeu a hora, e diz-lhe que ligue ao Faísca: o cofre mudou para o pátio das grades.'] },
        { id: 'isco', plan: 'mentira', text: 'Leva a arca velha do quintal da Dona Luzia para o pátio das grades', at: ['maquina', 'isco'], done: (m) => m.done.has('isco'), hints: ['No quintal da Dona Luzia há uma arca de ferro, velha. Leva-a para o fundo do pátio das grades, atrás da barbearia.'] },
      ] },
    { title: 'Cinco e meia', about: 'O Faísca e o Marreta estão a sair da oficina. Já não há tempo para mais nada. Deixa-os vir, e fecha a armadilha.',
      open: [{ who: 'Imbondeiro', text: 'Porta da oficina a abrir. São dois. Vêm pelas traseiras.', s: 4 }, { who: 'Imbondeiro', text: 'Vivo, Palanca. Um morto não me diz quem lhe pagou.', s: 4 }],
      set: (m, again) => {
        const lie = plan(m, 'mentira'), swap = plan(m, 'trocar');
        if (again) m.done.delete('saiu');
        m.moves('faisca', lie
          ? [f(33.0, -12.4, { face: W, wait: 6, tag: 'saida' }), f(39.8, -6.4, { face: S, act: 'phone', wait: 8, tag: 'beco' }), f(27.0, 4.2, { face: N, act: 'back', wait: 46, tag: 'patio', say: 'Tá ali. Eu não disse? Marreta, tira o pano.' }), f(39.8, -6.4, { face: S, wait: 8, tag: 'fuga' })]
          : [f(33.0, -12.4, { face: W, wait: 6, tag: 'saida' }), f(0, 15.0, { face: W, act: 'phone', wait: 5, tag: 'rua' }), f(-39.8, -3.0, { face: S, act: 'back', wait: 12, tag: 'beco', say: 'Dois minutos. As velhas já entraram todas.' }), f(-33.0, -13.2, { face: W, wait: 12, tag: 'quintal' }), f(-25.4, -11.6, { face: S, act: 'work', wait: 26, tag: 'cofre', say: 'Cadê a caixinha? Eu quero a caixinha!' }), ...(swap ? [f(23.4, -11.4, { face: E, act: 'work', wait: 60, tag: 'oficina', say: 'Despeja o saco em cima da mesa. Vá, conta lá isso.' })] : []), f(-39.2, -15.6, { face: S, wait: 30, tag: 'fuga' })]);
        man(m, 'marreta')?.reroute(lie ? [f(39.2, -4.8, { face: S, act: 'cross', wait: 40 }), f(41, 4, { face: S, wait: 30 })] : [f(39.4, 2, { face: S, act: 'cross', wait: 20 }), f(-39.6, 2, { face: S, act: 'cross', wait: 60 }), f(31.8, -10.2, { face: W, act: 'cross', wait: 60 })]);
      },
      tick: (m) => {
        const T = m.target;
        if (m.done.has('foge') && !m.done.has('caiu') && !m.has.has('fone')) hunt(m, runs(m));
        if (!T.alive && !m.done.has('preso')) scatter(m);
        if (!T.alive || m.done.has('preso')) return;
        if (m.at('saida') || m.at('beco') || m.at('rua')) m.flag('saiu');
        if (m.at('fuga')) m.end(false, plan(m, 'mentira') ? 'Cheiraram a mentira' : 'A kixikila foi-se', plan(m, 'mentira') ? ['O pátio ficou aberto tempo a mais. O Faísca levantou o pano, viu uma arca vazia, e percebeu tudo.', 'Ele tem de entrar e ficar lá dentro. Assim que ele chegar ao fundo do pátio, fecha o portão.'] : ['O Faísca saiu pelo quintal com a caixinha debaixo do braço, e o jipe já ia na avenida.', 'Entre ele entrar e sair passa pouco tempo. Tens de lhe fechar a porta antes.']);
      },
      tasks: [
        { id: 'saiu', text: 'Esconde-te no sítio marcado, e espera que o Faísca saia da oficina', mark: 'Espera aqui, escondido', at: (m) => (plan(m, 'trocar') ? HIDE : plan(m, 'cercar') ? 'Jante da mulemba' : plan(m, 'calada') ? [-25.9, -9.4] : 'Pátio das grades'), done: (m) => m.done.has('saiu'), hints: ['Eles estão a sair da oficina. Esconde-te perto do sítio da armadilha, e não te mostres.'] },
        { id: 'fecha1', text: 'Quando ele voltar para a oficina com o saco, fecha-lhe a porta por fora', say: (m) => (m.at('oficina') ? 'Ele já está lá dentro. Depressa: fecha-lhe a porta por fora!' : 'Fica escondido no beco até ele voltar para a oficina com o saco'), at: (m) => (m.at('oficina') ? 'cadeado_oficina' : HIDE), when: (m) => plan(m, 'trocar'), done: (m) => m.done.has('preso'), hints: ['Espera que o Faísca entre na oficina com o saco. Só depois passas a corrente na porta das traseiras.'] },
        { id: 'fecha2', text: 'Quando ele entrar pelo quintal, bate na jante da mulemba', at: 'Jante da mulemba', when: (m) => plan(m, 'cercar'), done: (m) => m.done.has('preso'), hints: ['Fica ao pé da mulemba, no meio do largo. Quando ele entrar no quintal da Dona Luzia, bate na jante.'] },
        { id: 'fecha3', text: 'Espera por ele no quarto do cofre, e agarra-o por trás', at: [-25.9, -9.4], when: (m) => plan(m, 'calada'), done: (m) => !m.target.alive || m.done.has('preso'), hints: ['Fica no quarto do cofre, atrás da porta, agachado. Quando ele se debruçar sobre o cofre, agarra-o por trás.'] },
        { id: 'fecha4', text: 'Quando ele estiver ao fundo do pátio, fecha o portão com a corrente', at: 'Pátio das grades', when: (m) => plan(m, 'mentira'), done: (m) => m.done.has('preso'), hints: ['Espera que ele chegue ao fundo do pátio e levante o pano. Só nessa altura fechas o portão com a corrente.'] },
        { id: 'foge', text: 'Corre atrás do Marreta, e tira-lhe o telemóvel', at: 'marreta', when: (m) => m.done.has('foge') && !m.done.has('caiu'), done: (m) => m.has.has('fone') || m.done.has('caiu'), hints: ['O Marreta leva o telemóvel do Faísca, e é lá que está o número de quem pagou. Corre atrás dele, e corta caminho pelo largo.'] },
        { id: 'caiu', text: 'Apanha o telemóvel, ao pé do banco do jornal', at: 'fone', when: (m) => m.done.has('caiu'), done: (m) => m.has.has('fone'), hints: ['O telemóvel do Faísca caiu ao pé do banco do jornal, no largo. Vai lá e apanha-o.'] },
        { id: 'fim', text: 'Fala com a Dona Luzia', at: 'luzia', when: calm, done: (m) => m.has.has('puncao'), hints: ['Volta à casa de costura, e fala com a Dona Luzia. Ela tem uma coisa para te dar.'] },
      ] },
  ],
  talks: [
    { who: 'luzia', reach: 2.8, start: (m) => (m.has.has('puncao') ? 'adeus' : m.story.act === 3 ? (calm(m) ? 'fim' : 'agora') : m.story.act === 2 && plan(m, 'trocar') ? (m.done.has('cofre:aberto') ? (m.done.has('trabalho:rolos') ? 'botoes' : 'leva') : 'abrir') : m.story.spoke('luzia') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Se é para bainhas, só segunda-feira. Hoje não tenho cabeça para nada, meu filho.', ask: [{ text: 'Vim por causa do bilhete, mãe.', go: 'bilhete' }, { text: 'Mandaram-me ajudar. Chamam-me Palanca.', go: 'bilhete' }] },
        bilhete: { text: 'Fecha a porta. Vinte senhoras puseram aqui o ano inteiro delas. Às cinco e meia vêm receber. E de manhã, isto, por baixo da porta: «Hoje vão-vos assaltar.» Sem nome, sem nada.', clue: 'A Dona Luzia, sobre o bilhete', ask: [{ text: 'E adiar, mãe? Não dá?', go: 'adiar', once: true }, { text: 'Quem é que sabia da hora?', go: 'hora', once: true }] },
        adiar: { text: 'A Fina paga a escola da neta segunda-feira. A Rosa tem a operação na terça. Uma kixikila que falha uma vez, meu filho, nunca mais se levanta.', ask: [{ text: 'E quem é que sabia da hora?', go: 'hora', once: true }, { text: 'Então vai ser hoje. Deixe comigo.' }] },
        hora: { shows: ['Bar', 'Barbearia', 'Banca do Edson'], text: 'Era às seis. Na quinta-feira mudei para as cinco e meia, aqui mesmo, a falar alto, como sempre. As senhoras não contam a ninguém. Mas nesse dia andou aqui gente de fora: a Paulina, que trabalha comigo, o Tio Zeca, o Calisto, o Edson… Já nem sei quem estava e quem não estava.', clue: 'A Dona Luzia, sobre a hora', run: (m) => m.flag('sabe:hora'), ask: [{ text: 'E o cofre, onde está?', go: 'cofre', once: true }, { text: 'Vou dar uma volta pelo largo.' }] },
        cofre: { text: ['No quarto de trás, ao canto, tapado com um pano. Quem me ajudou a pô-lo lá foram o Edson, o Calisto e o Tio Zeca. A Paulina nem lá entra, que tem medo do escuro.', 'No quarto de trás, ao canto, tapado com um pano. Quem me ajudou a pô-lo lá foram o Edson, o Calisto e a Paulina. O Tio Zeca não pôde, por causa das costas.', 'No quarto de trás, ao canto, tapado com um pano. Quem me ajudou a pô-lo lá foram o Calisto, a Paulina e o Tio Zeca. Ao Edson não mostrei, que ele é curioso demais.', 'No quarto de trás, ao canto, tapado com um pano. Quem me ajudou a pô-lo lá foram o Edson, a Paulina e o Tio Zeca. O Calisto estava a cortar cabelos.'], clue: 'A Dona Luzia, sobre o cofre', run: (m) => { m.flag('sabe:cofre'); m.free.add('Quarto do cofre'); }, ask: [{ text: 'E o que é que há lá dentro, além do kumbu?', go: 'dentro', once: true }, { text: 'Posso ir ver?', go: 'ver', once: true }, { text: 'Não mostre a mais ninguém.' }] },
        dentro: { text: 'Coisas do meu falecido Abel. Era ourives, com um sócio, no São Paulo. Papéis, uma caixinha… Nada que valha um tostão.', clue: 'A Dona Luzia, sobre o Abel', ask: [{ text: 'Posso ir ver?', go: 'ver', once: true }, { text: 'Obrigado, mãe.' }] },
        ver: { text: 'Vai, vai. E o quintal também, se precisares. A partir de agora és da casa.', run: (m) => { m.free.add('Quarto do cofre'); m.free.add('Quintal da Dona Luzia'); }, ask: [{ text: 'Fique descansada.' }] },
        volta: { text: 'Então, meu filho? Diz-me que há novidades.', ask: [{ text: 'Quem é que sabia da hora?', go: 'hora', once: true }, { text: 'Onde é que está o cofre?', go: 'cofre', once: true }, { text: 'E quem a ajudou com o cofre, foi quem, outra vez?', go: 'cofre', when: (m) => m.done.has('sabe:hora') && m.story.act === 1 && !noted(m, 'A Dona Luzia, sobre o cofre') }, { text: 'Ainda não, mãe. Mas já falta pouco.' }] },
        abrir: { text: 'Tirar o kumbu do cofre? E se te enganas, meu filho? É a vida de vinte pessoas.', ask: [{ text: 'Eles já sabem onde está. O que eles não sabem é que nós sabemos.', go: 'aberto' }, { text: 'Fica no bar, à frente de toda a gente. É onde ninguém procura.', go: 'aberto' }] },
        aberto: { text: 'O meu Abel dizia que o ouro se esconde à vista. Está bem. Vai dentro dos rolos, três, como quem entrega pano. Leva-os devagar ao Zeca, e não corras.', run: (m) => m.flag('cofre:aberto'), ask: [{ text: 'Passe cá os rolos.', run: (m) => m.story.hire('rolos') }, { text: 'Já venho buscá-los.' }] },
        leva: { text: 'Os rolos estão ao pé da montra. Devagar, ouviste?', ask: [{ text: 'Vou já levá-los.', when: (m) => !m.story.job, run: (m) => m.story.hire('rolos') }, { text: 'Tou a ir, mãe.' }] },
        botoes: { text: 'Ainda te falta o cofre. Debaixo da mesa há caixas de botões, de quarenta anos. Enche-o com isso.', ask: [{ text: 'Coitado de quem os for contar.' }] },
        agora: { text: 'Já cá estão todas. Ninguém sabe de nada. Vai, meu filho. Vai!' },
        fim: { text: 'Ouvi tudo, atrás da porta. Vinte senhoras, e nem uma gritou. Obrigada, meu filho. Espera. O homem queria isto, não queria?', ask: [{ text: 'A caixinha do seu marido.', go: 'caixa' }, { text: 'O que é que isto vale, mãe?', go: 'caixa' }] },
        caixa: { text: 'É o punção do Abel e do Mestre Firmino, a marca deles. Com isto, qualquer lata passa por ouro deles. Leva-a ao Firmino, ao mercado do São Paulo. Se ele ainda lá estiver: há três semanas que não atende o telefone.', clue: 'A Dona Luzia, sobre o punção', run: (m) => m.give('puncao', 'Tens a caixinha do punção: dois chifres na tampa.'), ask: [{ text: 'Eu encontro-o, mãe.' }] },
        adeus: { text: 'Vai com Deus. E come qualquer coisa, que estás magro.' },
      } },
    { who: 'moises', reach: 2.8, start: (m) => (m.story.act === 2 && plan(m, 'cercar') && !m.done.has('ajuda:moises') ? 'pede' : m.story.spoke('moises') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Senta-te, que em pé tapas-me o sol. Há quarenta anos que jogo nesta mesa, e nunca te vi.', ask: [{ text: 'O kota viu mais caras novas hoje?', go: 'caras', once: true }, { text: 'Quem é que anda pela casa da Dona Luzia?', go: 'quinta', once: true, when: (m) => m.done.has('sabe:hora') }, { text: 'Para que é aquela jante na árvore?', go: 'jante', once: true }, { text: 'Bom jogo, kota.' }] },
        caras: { text: 'Três, desde o meio-dia. Um lê um jornal velho, naquele banco virado para a Luzia. Outro arranja uma antena que não avariou, no telhado ao lado do Edson. E o terceiro está dentro de um jipe, no beco atrás da casa de costura. Nenhum deles me deu boa tarde.', clue: 'O Kota Moisés, sobre as caras novas', ask: [{ text: 'E o que é aquela jante na árvore?', go: 'jante', once: true }, { text: 'O kota vê tudo.' }] },
        jante: { shows: ['Jante da mulemba'], text: 'Aquilo? É o nosso telefone. Quando ardeu a casa do Zeca, bati três vezes, e em dois minutos tinha o largo inteiro com baldes. Hoje ainda vêm. Mas só se confiarem em quem bate.', clue: 'O Kota Moisés, sobre a jante', run: (m) => m.flag('sabe:jante'), ask: [{ text: 'Tá apontado, kota.' }] },
        quinta: { text: ['Na quinta? Vi lá entrar o Edson, a Paulina e o Zeca. O Calisto não, que foi ao dentista.', 'Na quinta? Vi lá entrar o Edson, o Calisto e o Zeca. A Paulina não, que era dia de escola.', 'Na quinta? Vi lá entrar o Edson, o Calisto e a Paulina. O Zeca não, que foi buscar bebidas ao Rocha.', 'Na quinta? Vi lá entrar o Calisto, a Paulina e o Zeca. O Edson não, que tinha a banca fechada.'], clue: 'O Kota Moisés, sobre quinta-feira', ask: [{ text: 'E o cofre, sabe quem o carregou?', go: 'carregou', once: true }, { text: 'Obrigado, kota.' }] },
        carregou: { text: ['Isso foi uma comédia. O Edson, o Calisto e o Zeca, a suar. A Paulina ficou cá fora, a rir.', 'Isso foi uma comédia. O Edson, o Calisto e a Paulina, a suar. O Zeca ficou sentado, com as costas dele.', 'Isso foi uma comédia. O Calisto, a Paulina e o Zeca, a suar. O Edson nem o deixaram entrar.', 'Isso foi uma comédia. O Edson, a Paulina e o Zeca, a suar. O Calisto tinha um cliente a meio da barba.'], clue: 'O Kota Moisés, sobre o cofre', ask: [{ text: 'O kota devia escrever um livro.' }] },
        volta: { text: 'Outra vez tu. Ou jogas, ou falas.', ask: [{ text: 'O kota viu mais caras novas hoje?', go: 'caras', once: true }, { text: 'Quem é que anda pela casa da Dona Luzia?', go: 'quinta', once: true, when: (m) => m.done.has('sabe:hora') }, { text: 'Para que é aquela jante na árvore?', go: 'jante', once: true }, { text: 'Bom jogo, kota.' }] },
        pede: { text: 'Queres que eu chame o largo por ti? Primeiro prova-me que sabes contar. Na mesa há 6-4, 4-4, 4-1. Jogo eu, e só tenho duas pedras: o 1-5 e o 2-2. Tu tens o 6-6 e o 5-6. Quem é que acaba primeiro?', ask: [{ text: 'O kota. Joga o 1-5, e o 2-2 entra logo a seguir.', go: 'errado' }, { text: 'Eu. O kota só pode pôr o 1-5. Depois as duas pontas são minhas, e o 2-2 fica-lhe na mão.', go: 'certo' }, { text: 'Nenhum dos dois. O jogo tranca.', go: 'errado' }] },
        errado: { text: 'Boa tentativa. Mas quem não conta as pedras até ao fim, também não conta os homens. Pensa mais um bocado.' },
        certo: { text: 'Olha, olha! Seis de um lado, seis do outro. Assim sim. Quando bateres na jante, eu levanto esta gente toda. Mas só quando ele estiver lá dentro, senão foge-te.', run: (m) => m.flag('ajuda:moises'), ask: [{ text: 'Espero até ele entrar.' }] },
      } },
    { who: 'zeca', reach: 3.1, start: start('Tio Zeca', (m) => (m.story.job?.d.id === 'grades' ? 'anda' : m.done.has('trabalho:grades') && !m.done.has('zeca:amigo') ? 'feito' : m.story.spoke('zeca') ? 'volta' : 'ola')),
      nodes: {
        ola: { text: 'Boa tarde, jovem! Gasosa fresca, conversa quente. O que vai ser?', ask: [{ text: 'Uma gasosa, tio.', pay: 500, go: 'gasosa', once: true }, { text: 'O tio dá-se bem com a Dona Luzia?', go: 'luzia', once: true }, { text: 'O tio não me empresta aquela corrente da geleira?', go: 'corrente', when: (m) => m.story.act === 2 && !m.has.has('corrente') }, { text: 'Preciso de um favor grande, tio.', go: 'favor', when: (m) => plan(m, 'cercar') && !m.done.has('ajuda:zeca') }, { text: 'Tá tudo, tio.' }] },
        volta: { text: 'Já de volta? Senta-te, que a sombra é de graça.', ask: [{ text: 'Uma gasosa, tio.', pay: 500, go: 'gasosa', once: true }, { text: 'O tio dá-se bem com a Dona Luzia?', go: 'luzia', once: true }, { text: 'O tio não me empresta aquela corrente da geleira?', go: 'corrente', when: (m) => m.story.act === 2 && !m.has.has('corrente') }, { text: 'Preciso de um favor grande, tio.', go: 'favor', when: (m) => plan(m, 'cercar') && !m.done.has('ajuda:zeca') }, { text: 'Tá tudo, tio.' }] },
        gasosa: { text: 'Aquele ali do jornal bebe água da torneira e não paga nada desde o meio-dia. Isso não é cliente. Isso é poste.', clue: 'O Tio Zeca, sobre o homem do jornal' },
        luzia: { text: 'A Luzia fez-me a camisa do casamento. Quem lhe fizer mal tem de passar por cima desta barriga. E olha que não é fácil.', ask: [{ text: 'E há salo para mim, tio?', go: 'salo', once: true }, { text: 'Bom saber.' }] },
        salo: { shows: ['Grades de gasosa'], text: 'Há quatro grades de gasosa no passeio, ao pé do candongueiro. As minhas costas já se reformaram. Cinco mil, se mas puseres cá dentro.', ask: [{ text: 'Vou já nessa.', run: (m) => m.story.hire('grades') }, { text: 'Fica para depois.' }] },
        anda: { text: 'As grades estão no passeio, ao pé do candongueiro branco e azul.' },
        feito: { text: 'Quatro, e nem uma garrafa partida! A partir de hoje, nesta casa, pedes e tens.', run: (m) => m.flag('zeca:amigo'), ask: [{ text: 'Então empreste-me a corrente da geleira.', go: 'da', when: (m) => !m.has.has('corrente') }, { text: 'E se um dia eu precisar do largo inteiro?', go: 'conta', when: (m) => plan(m, 'cercar') && !m.done.has('ajuda:zeca') }, { text: 'Valeu, tio.' }] },
        corrente: { text: 'A corrente? E a geleira fica solta? Ainda ma levam! Só se me deixares três mil de caução, ou se me trouxeres primeiro as grades que estão no passeio.', ask: [{ text: 'Tome lá os três mil.', pay: 3000, go: 'da' }, { text: 'Vou buscar as grades.', when: (m) => !m.done.has('trabalho:grades') && !m.story.job, run: (m) => m.story.hire('grades') }, { text: 'O tio disse que agora era pedir e ter.', go: 'da', when: (m) => m.done.has('zeca:amigo') }, { text: 'Já venho.' }] },
        da: { text: 'Leva. O cadeado fecha sozinho, só com um empurrão. E a chave fica aqui, no meu bolso, para não haver enganos.', run: (m) => m.give('corrente', 'Tens uma corrente e um cadeado.'), ask: [{ text: 'Trago-lha amanhã, tio.' }] },
        favor: { text: 'Um favor grande? Eu a quem não conheço só faço favores pequenos. As minhas grades continuam ao sol, no passeio.', ask: [{ text: 'Eu trago-lhe as grades.', when: (m) => !m.done.has('trabalho:grades') && !m.story.job, run: (m) => m.story.hire('grades') }, { text: 'O tio já me viu trabalhar.', go: 'conta', when: (m) => m.done.has('zeca:amigo') }, { text: 'É pela Dona Luzia.', go: 'pela', once: true }] },
        pela: { text: 'Pela Luzia? Ai é? Então fala, que eu ouço.', ask: [{ text: 'Vão assaltar a kixikila. Quando ouvir a jante, traga gente.', go: 'conta' }, { text: 'Depois explico.' }] },
        conta: { text: 'À Luzia? Aqui? Eu tenho dois braços, três filhos e uma frigideira. Toca essa jante, e vais ver.', run: (m) => m.flag('ajuda:zeca'), ask: [{ text: 'Só depois de ele entrar, tio.' }] },
        ...confess('Porquê, tio? À Luzia?', 'Devo-lhes desde o incêndio. Disseram que me perdoavam a dívida, só por uma hora. Uma hora, jovem! E que ninguém se magoava.', [{ text: 'Passe para cá a corrente da geleira.', go: 'da', when: (m) => m.story.act === 2 && !m.has.has('corrente') }, { text: 'Quando ouvir a jante, traga gente.', go: 'conta', when: (m) => plan(m, 'cercar') && !m.done.has('ajuda:zeca') }]),
      } },
    { who: 'calisto', calls: true, reach: 2.8, start: start('Calisto', (m) => (m.story.spoke('calisto') ? 'volta' : 'ola')),
      nodes: {
        ola: { text: 'Entra, chefe! Com esse cabelo não vais a lado nenhum. Mil e quinhentos, com conversa incluída.', ask: [{ text: 'Só a conversa. O que é que se passa ali na oficina?', go: 'oficina', once: true }, { text: 'Então vá, apare só os lados.', pay: 1500, go: 'corte', once: true }, { text: 'Fica para outro dia.' }] },
        volta: { text: 'Então, chefe? O cabelo não se corta sozinho.', ask: [{ text: 'O que é que se passa ali na oficina?', go: 'oficina', once: true }, { text: 'Apare só os lados.', pay: 1500, go: 'corte', once: true }, { text: 'Hoje não, mano.' }] },
        oficina: { shows: ['Oficina fechada'], text: 'Os Irmãos Unidos? Zangaram-se, e fecharam há um ano. Mas esta semana trocaram o cadeado da frente, e à noite há luz. A janela do lado dá para o meu beco. Eu não ouço nada, chefe. Mas quem encostar lá o ouvido…', clue: 'O Calisto, sobre a oficina', ask: [{ text: 'Essa conversa valeu o preço do corte.' }] },
        corte: { text: 'Assim já pareces gente. Olha, o da antena, no telhado aqui ao lado, também quis cortar. Quando se sentou, vi-lhe a pistola nas costas. Fiz-lhe o corte mais rápido da minha vida.', clue: 'O Calisto, sobre o homem do telhado' },
        ...confess('Vendeste a Dona Luzia por quanto?', 'O filho do meu irmão está preso a eles por causa de uma aposta. Disseram que o soltavam se eu dissesse a hora. Só a hora!'),
      } },
    { who: 'paulina', reach: 2.6, start: start('Paulina', (m) => (m.story.spoke('paulina') ? 'volta' : 'ola')),
      nodes: {
        ola: { text: 'A Dona Luzia está muito nervosa hoje. Já se picou três vezes.', ask: [{ text: 'E tu, há quanto tempo trabalhas aqui?', go: 'tempo', once: true }, { text: 'Viste alguém estranho por aqui?', go: 'estranho', once: true }, { text: 'Trata bem dela.' }] },
        volta: { text: 'Posso continuar a coser enquanto falamos?', ask: [{ text: 'Há quanto tempo trabalhas aqui?', go: 'tempo', once: true }, { text: 'Viste alguém estranho por aqui?', go: 'estranho', once: true }, { text: 'Claro que sim.' }] },
        tempo: { text: 'Dois anos. Ensinou-me tudo. Tudo o que se passa aqui à quinta-feira, ela aponta naquela folha da parede. Diz que a cabeça já não é o que era.', clue: 'A Paulina, sobre a folha da parede' },
        estranho: { text: 'Aquele senhor do jornal. Hoje de manhã deitou um maço fora, para baixo do banco, e ficou a olhar para mim. Não gostei.', clue: 'A Paulina, sobre o homem do jornal' },
        ...confess('Ela tratou-te como uma filha.', 'O meu irmão deve-lhes dinheiro. Disseram que lhe partiam as mãos. As mãos! Ele é pianista. Eu só disse a hora…'),
      } },
    { who: 'edson', reach: 3, start: start('Edson', (m) => (m.story.spoke('edson') ? 'volta' : 'ola')),
      nodes: {
        ola: { text: 'Ecrã partido, bateria morta, ex-namorada bloqueada: aqui resolve-se tudo.', ask: [{ text: 'Tens os números de toda a gente do largo?', go: 'numeros', once: true }, { text: 'E andam a comprar muitos telemóveis, hoje?', go: 'vendas', once: true }, { text: 'O meu ainda funciona, mano.' }] },
        volta: { text: 'Diz lá, mano. O que é que se partiu?', ask: [{ text: 'Tens os números de toda a gente do largo?', go: 'numeros', once: true }, { text: 'Andam a comprar muitos telemóveis, hoje?', go: 'vendas', once: true }, { text: 'Nada, mano.' }] },
        numeros: { text: 'Tão ali na parede, para quem quiser. Aqui ninguém tem segredos. Só dívidas.', clue: 'O Edson, sobre os números' },
        vendas: { text: 'Vendi quatro iguais, ontem, ao mesmo madié. Dos baratos, dos que se usam uma vez. Um de fio de ouro ao pescoço, que nunca corre.', clue: 'O Edson, sobre os quatro telemóveis' },
        ...confess('E o que é que te deram, mano?', 'Cem mil, mano. Cem mil! Eu nem pensei. Só depois é que percebi para que era a hora. O bilhete por baixo da porta fui eu que o pus.'),
      } },
    { who: 'fina', calls: true, reach: 3, start: (m) => (plan(m, 'cercar') && !m.done.has('ajuda:fina') ? 'pede' : m.story.spoke('fina') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Manga doce, meu amor! Manga do Dondo! Prova, que provar não paga.', ask: [{ text: 'Duas, mãe.', pay: 600, go: 'mangas', once: true }, { text: 'A mãe também está na kixikila?', go: 'neta', once: true }, { text: 'Fica para depois, mãe.' }] },
        volta: { text: 'Então, meu amor? A manga não espera por ninguém.', ask: [{ text: 'Duas, mãe.', pay: 600, go: 'mangas', once: true }, { text: 'A mãe também está na kixikila?', go: 'neta', once: true }, { text: 'Já cá venho.' }] },
        mangas: { text: 'Toma, e escolhi das boas. O homem do jipe, lá no beco, comeu quatro, e pagou com uma nota de cinco mil sem pedir troco. Quem não pede troco não tenciona cá voltar.', clue: 'A Dona Fina, sobre o homem do jipe', run: (m) => m.give('mangas') },
        neta: { text: 'Estou, sim. Hoje é a minha vez de receber. A minha neta entra na escola na segunda-feira, com farda nova e tudo. A Luzia já lha coseu.', clue: 'A Dona Fina, sobre a neta' },
        pede: { text: 'Estás com cara de quem não vem por mangas.', ask: [{ text: 'Vão tentar levar a kixikila. Preciso de si.', go: 'conta' }, { text: 'Vim só cumprimentar, mãe.' }] },
        conta: { text: 'A kixikila? A escola da minha neta? Meu filho, eu carrego quarenta quilos à cabeça desde os doze anos. Diz-me só onde é que ele vai estar.', run: (m) => m.flag('ajuda:fina'), ask: [{ text: 'Quando ouvir a jante, vá às traseiras da Dona Luzia.' }] },
      } },
  ],
  cup: { at: [23.0, 0.98, -11.6], model: 'cup', label: 'o copo do Faísca', tag: 'nunca' },
  ways: [
    { title: 'Botões', about: 'Levam um saco cheio de nada, e fecham-se a contá-lo.', steps: [{ text: 'Espera que ele volte à oficina com o saco', done: (m) => m.at('oficina') }, { text: 'Passa a corrente na porta', done: (m) => m.done.has('preso'), at: 'cadeado_oficina' }] },
    { title: 'A jante', about: 'Três pancadas, e o largo inteiro vem à rua.', steps: [{ text: 'Espera que ele entre pelas traseiras', done: (m) => m.at('quintal') || m.at('cofre') }, { text: 'Bate na jante', done: (m) => m.done.has('preso'), at: 'jante' }] },
    { title: 'Atrás da porta', about: 'No quarto do cofre só há uma porta, e tu já lá estás.', steps: [{ text: 'Espera por ele no quarto', done: (m) => m.at('cofre') }, { text: 'Agarra-o por trás', done: (m) => !m.target.alive }] },
    { title: 'O pátio', about: 'Um portão, quatro paredes, e uma arca vazia.', steps: [{ text: 'Espera que ele chegue ao fundo do pátio', done: (m) => m.at('patio') }, { text: 'Fecha o portão com a corrente', done: (m) => m.done.has('preso'), at: 'cadeado_patio' }] },
  ],
  extra: [{ id: 'corre', text: 'Apanha o Marreta antes que ele chegue ao candongueiro', done: (m) => m.has.has('fone') && !m.done.has('caiu') }, { id: 'certeza', text: 'Não acuses nenhum inocente', done: (m) => m.done.has('falou') && m.stats.wrongs === 0 }],
  open: [],
  after: [{ who: 'Imbondeiro', text: 'Bom trabalho. Agora a caixinha, Palanca. Fala com a senhora.', s: 4 }],
  won: [
    'Às seis menos um quarto, vinte senhoras contaram o dinheiro duas vezes, e estava certo. Depois alguém pôs música, e a kixikila acabou como acaba sempre: a dançar.',
    'O Faísca não disse quem lhe pagou. Disse só que era um homem de fato branco, e que nunca o tinha visto suar.',
    'Na caixinha há um punção com dois chifres e dois nomes: Firmino e Abel, São Paulo. O Abel morreu. E o Mestre Firmino não aparece na banca dele há três semanas.',
  ],
  epilogue: [
    { when: (m) => m.done.has('ajuda:moises'), text: 'O Kota Moisés guardou-te um lugar à mesa do dominó. Diz que sabes contar.' },
    { when: (m) => m.has.has('fone'), text: 'No telemóvel do Faísca havia um só número gravado, sem nome: «Fato branco, Ilha». Ligaste. Atendeu uma voz calma, com música ao fundo, e desligou.' },
    { when: (m) => m.done.has('sabe:plano'), text: 'Quem vendeu a hora foi, nessa mesma noite, pedir desculpa à Dona Luzia. Ela não disse nada. Pôs-lhe um prato à frente.' },
  ],
};
