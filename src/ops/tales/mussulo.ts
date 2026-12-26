import type { Mission } from '../mission';
import type { MissionDef } from '../missions';
import { pick } from './acao';
import { nameBoard } from '../signs';
import { E, N, S, W, f, follow, lot, man, noted, out, plan, send, type Convoy } from './ajuda';

/**
 * The Mussulo, the fourth of the season. A party that is held every night so that nobody hears a hammer. One gets there by boat, and the boat has
 * a mind of its own. Which of four gentlemen in white is the host is drawn by lot: each of them can be told from the others by three habits.
 */
export const HOSTS = ['Senhor Arménio', 'Senhor Belmiro', 'Senhor Cândido', 'Senhor Delfim'];
/** Which hand holds the glass, what is on his feet, and what is in the glass. No two are alike in all three. */
const HABITS: [string, string, string][] = [['esquerda', 'calçado', 'água'], ['esquerda', 'descalço', 'água'], ['direita', 'calçado', 'água'], ['esquerda', 'calçado', 'gin']];
const look = (i: number) => { const [h, s, d] = HABITS[i]; return `${HOSTS[i]}. Copo na mão ${h}. ${s === 'calçado' ? 'Sapatos calçados, em plena areia' : 'Descalço, com os sapatos na outra mão'}. Bebe ${d === 'água' ? 'água, com uma rodela de limão a fazer de conta' : 'gin, e já não é o primeiro'}.`; };
const WAY: [number, number][] = [[42.4, 7.2], [33, -1], [28, -4], [26.4, -11.4], [12, -13.2], [-9, -13.6], [-17.4, -20.6], [-18.8, -26], [-20, -33], [-20, -44]];
const trek = (m: Mission): Convoy => ({ who: 'firmino', path: WAY, back: [47, 8.4], foes: plan(m, 'gelo') ? ['praia1', 'praia2'] : ['cerca', 'praia1', 'praia2', 'pista', 'ronda'], near: plan(m, 'gelo') ? 4 : plan(m, 'convite') && m.done.has('parabens') ? 2.5 : 6.5, cost: 120, seen: 'Um deles virou a cabeça. O Mestre fingiu-se de convidado perdido e voltou para o barracão. Perdeste dois minutos.', safe: (q) => { q.flag('salvo'); q.note('O Mestre Firmino está no pontão. Tem as mãos queimadas, e está a sorrir.', 6); } });
const suspects = ([['prata', -11.6, -9.4, 0.8], ['convidado', 12.4, -8.8, -0.8], ['duarte', -23.6, 6.4, 1.2], ['vip', 16.2, 6.8, 3.4]] as [string, number, number, number][]).map(([model, x, z, face], i) => ({
  id: 'h' + i, role: 'civil' as const, model, suit: 'convidado', voice: 't1', name: HOSTS[i], white: true, safe: [0, 14] as [number, number],
  stops: [f(x, z, { face, act: 'drink', wait: 46 }), f(x + (x > 0 ? 4 : -4), z + 1.6, { face: face + 1.6, act: 'talk', wait: 22 }), f(x, z + 3.0, { face: face - 1, act: 'cross', wait: 18 })],
}));

export const MUSSULO: MissionDef = {
  id: 'mussulo', map: 'mussulo', n: 4, province: 'Luanda', bairro: 'Mussulo', title: 'Enquanto houver música', place: 'Embarcadouro da Ilha, Luanda', when: 'Quarta-feira, 19:10',
  incognito: { name: 'O Capitão', brief: 'Ninguém lhe viu a cara. Dá uma festa todas as noites, veste branco como toda a gente, e nunca diz que a casa é dele.' },
  pick: (s) => 'h' + s.vez,
  brief: [
    'O Mestre Firmino está no Mussulo, do outro lado da água. Todas as noites há lá uma festa, e a guia que trouxeste do Rangel diz porquê: «Só trabalha enquanto houver música.» A música é para ninguém ouvir um martelo.',
    'O dono da festa é um tal Capitão. Vestem todos de branco, e ele também, por isso ninguém sabe dizer qual é. É ele que tem a chave.',
    'Para lá chegar é preciso um barco, e o único que te emprestam tem um motor com feitio. Ouve bem o dono antes de largares: se te parar no meio da baía, a corrente não espera.',
  ],
  intro: {
    story: ['Há três semanas que o Mestre Firmino não vê a rua. Queriam a assinatura dele numa taça falsa. A guia da fundição diz para onde o levaram: a Casa das Palmeiras, no Mussulo.', 'A festa é todas as noites. Luzes, peixe grelhado, uma pista de dança na areia. Os vizinhos acham que é dinheiro a mais. Nunca se perguntaram porque é que a música não pára entre duas canções.', 'O Capitão recebe toda a gente e não se apresenta a ninguém. Se perceberes quem é, tens a chave. Se te enganares, ele percebe primeiro.'],
    you: 'Trazes no bolso o caderno do Mestre. Foi ele que fez a taça da tua aldeia. Se há alguém que a sabe distinguir das outras, é ele.',
    goal: 'Atravessa a baía, entra na festa, descobre quem é o Capitão, encontra o Mestre Firmino e trá-lo contigo.',
    lead: 'Estás no embarcadouro da Ilha. O Mestre Adão está ao pé do pontão, com uma mão ligada.',
  },
  limit: { min: [80, 65, 50], by: 'A festa está quase a acabar', why: 'Quando a música parar de vez, levam o Mestre para outro lado.', late: 'A última canção acabou. Uma lancha saiu sem luzes, com um velho sentado à proa. De manhã, no barracão, só havia pó de ouro no chão.' },
  mercy: { goal: 'Apanha o Capitão e leva o Mestre Firmino para o barco', done: (m) => m.done.has('salvo') && m.done.has('apanhado') && m.done.has('fugiu'), seen: 'É ele: o Capitão' },
  suits: { rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] }, convidado: { name: 'Convidado, todo de branco', sleeve: [2.6, 2.6, 2.5] }, empregado: { name: 'Ajudante da festa', sleeve: [0.16, 0.17, 0.2] } },
  own: 'rua', quiet: true, money: 6000,
  sail: { start: [4.2, -188.5, 0.9], pier: [0.6, -190.6, 1.2], buoys: [[58, -178], [106, -152], [108, -112], [66, -84], [14, -72]], end: [-16.4, -45], land: [-20, -43, 0], fails: 2, after: 14, rock: [74, -118, 11], walls: [[74, -118, 9], [68, -127, 6], [81, -108, 6], [52, -106, 3], [56, -101, 3], [88, -108, 3], [62, -130, 3], [47, -110, 3], [0, -196, 2.4], [0, -190, 2.4], [-20, -48, 2.6], [-20, -42, 2.6]], box: [-88, 124, -198, -30], bar: [36, -132], home: [4.2, -186.5] },
  zones: [
    { name: 'Barracão dos barcos', box: [43.8, 54.2, 3.4, 10.6], suits: [], grave: true }, { name: 'Traseiras da festa', box: [30.2, 70, -14, 40], suits: ['empregado'] },
    { name: 'Palco', box: [-6, 6, 6, 11.2], suits: ['empregado'] }, { name: 'Atrás do balcão', box: [-23, -19.6, -2.6, 5.4], suits: ['empregado'] },
    { name: 'Festa do Branco', box: [-37, 30.2, -17, 16], suits: ['convidado', 'empregado'] }, { name: 'Praia do Mussulo', box: [-74, 74, -52, 48] }, { name: 'Baía', box: [-300, 300, -188, -52] }, { name: 'Embarcadouro da Ilha', box: [-300, 300, -300, -186] },
  ],
  people: [
    ...suspects,
    { id: 'pontao', role: 'guard', model: 'capanga', suit: 'seguranca', voice: 'g1', gun: 'pistola', stops: [f(-18.2, -29.4, { face: S, act: 'cross', wait: 40, say: 'Branco dos pés à cabeça, ou nada feito.' }), f(-23, -25, { face: W, wait: 10 })] },
    { id: 'praia1', role: 'guard', model: 'capanga2', suit: 'seguranca', voice: 'g3', gun: 'pistola', stops: [f(8, -19.6, { face: S, act: 'back', wait: 18 }), f(24, -18, { face: S, act: 'phone', wait: 12 }), f(-6, -17.6, { face: S, wait: 9 })] },
    { id: 'praia2', role: 'guard', model: 'capanga', suit: 'seguranca', voice: 'g2', gun: 'pistola', size: 0.98, stops: [f(-36, -14, { face: E, act: 'cross', wait: 20 }), f(-42, 2, { face: E, act: 'phone', wait: 14 }), f(-24, -17, { face: S, wait: 8 })] },
    { id: 'pista', role: 'guard', model: 'capanga2', suit: 'seguranca', voice: 'g1', gun: 'pistola', size: 1.03, stops: [f(10.6, 5.8, { face: S, act: 'cross', wait: 34 }), f(-10.6, 5.4, { face: S, act: 'back', wait: 20 })] },
    { id: 'cerca', role: 'guard', model: 'capanga', suit: 'seguranca', voice: 'g2', gun: 'pistola', stops: [f(31.4, -1, { face: E, act: 'cross', wait: 44, say: 'Aqui atrás só há caixas e mosquitos. Volta para a festa.' }), f(33.4, 4, { face: W, act: 'phone', wait: 12 })] },
    { id: 'ronda', role: 'guard', model: 'capanga2', suit: 'seguranca', voice: 'g3', gun: 'pistola', stops: [f(41.6, 4.6, { face: E, act: 'cross', wait: 22 }), f(47, 13.4, { face: S, wait: 8 }), f(57, 8, { face: W, act: 'phone', wait: 14 }), f(48, 0.6, { face: N, wait: 8 })] },
    { id: 'extra', role: 'guard', model: 'capanga', suit: 'seguranca', voice: 'g1', gun: 'pistola', hard: true, stops: [f(42, 14, { face: S, act: 'back', wait: 20 }), f(36, 14, { face: S, act: 'cross', wait: 20 })] },
    { id: 'adao', role: 'civil', model: 'pescador', suit: 'barqueiro', voice: 't1', name: 'Mestre Adão', safe: [-4, -208], stops: [f(2.6, -205.6, { face: S, act: 'cross', wait: 70 })] },
    { id: 'nanda', role: 'civil', model: 'cozinheira', suit: 'bar', voice: 'f1', name: 'Dona Nanda', size: 0.95, safe: [12, -211], stops: [f(11, -210.4, { face: N, act: 'work', wait: 70 })] },
    { id: 'lisete', role: 'civil', model: 'convidada2', suit: 'bilheteira', voice: 'f1', name: 'Lisete', size: 0.94, safe: [-9, -210], stops: [f(-9, -209.7, { face: N, act: 'read', wait: 70 })] },
    { id: 'quim', role: 'civil', model: 'carregador', suit: 'carregador', voice: 't2', name: 'Quim do Gelo', safe: [20, -208], stops: [f(21.6, -208.4, { face: N, act: 'phone', wait: 60 })] },
    { id: 'barman', role: 'civil', model: 'empregado', suit: 'empregado', voice: 't2', name: 'Edmar, do bar', safe: [-21, 1], stops: [f(-20.3, 1.2, { face: E + Math.PI, act: 'work', wait: 60 }), f(-20.3, 3.6, { face: W, act: 'work', wait: 20 })] },
    { id: 'zita', role: 'civil', model: 'peixeira', suit: 'cozinha', voice: 'f1', name: 'Dona Zita', size: 0.95, safe: [22, -4], stops: [f(21.4, -7, { face: E, act: 'work', wait: 80, say: 'Mufete, minha gente! Com feijão e banana!' })] },
    { id: 'dj', role: 'civil', model: 'zeca', suit: 'dj', voice: 't2', name: 'DJ Tarrafa', safe: [0, 12], stops: [f(0, 9.8, { face: S, act: 'work', wait: 90 })] },
    { id: 'rapaz', role: 'civil', model: 'calisto', suit: 'barqueiro', voice: 't2', name: 'Nelinho', safe: [-22, -26], stops: [f(-22.4, -22.4, { face: S, act: 'back', wait: 60, say: 'Mais uma lancha, mais um par de sapatos molhados.' })] },
    { id: 'firmino', role: 'civil', model: 'firmino', suit: 'ourives', voice: 't1', name: 'Mestre Firmino', stops: [f(50.6, 8.0, { face: N, act: 'work', wait: 9999 })] },
    ...([['luzia', -26.6, -7.4, 0.9], ['rececao', -4, -7, 2.2], ['conferente', 14.8, -2.4, 0.4], ['doutora', 4.4, 1.6, -1.2]] as [string, number, number, number][]).map(([model, x, z, face], i) => ({ id: 'c' + i, role: 'civil' as const, model, suit: 'convidado', voice: 'f1', white: true, size: 0.94, safe: [0, 14] as [number, number], stops: [f(x, z, { face, act: i % 2 ? 'dance' as const : 'drink' as const, wait: 60 })] })),
  ],
  start: [-3.4, -212.4, 0], flee: [-20, -44],
  exits: [{ at: [-3.4, -211.6], label: 'Levar o Mestre para o candongueiro' }],
  hides: [{ at: [36.6, 19.4], label: 'atrás das caixas' }, { at: [60, 18], label: 'na cabana dos pescadores' }, { at: [46, 24.4], label: 'atrás dos tambores' }, { at: [-63, 12], label: 'na vegetação' }],
  power: { at: [43.2, 21.2], y: 0.9, label: 'o gerador da festa', on: 'Ligar', off: 'Desligar' },
  items: [{ id: 'chave', model: 'chave', at: [-900, -900], y: 0, label: '', name: 'Chave do barracão', look: 'Pesada, com um cordel branco. O Capitão usava-a ao pescoço, por baixo da camisa.', when: () => false }],
  goods: {
    bidao: { name: 'Bidão de gasolina', look: 'Vinte litros, com a tampa atada por um cordel. Chega para ir, e à justa para voltar.' },
    convite: { name: 'Pulseira da festa', look: 'Fita branca, com um número. Quem a traz é convidado. Quem não a traz nada.' },
    ferramentas: { name: 'Caixa de ferramentas do Mestre Adão', look: 'Duas chaves, um alicate, uma navalha para as redes e um balde. Por dentro da tampa, a lápis: «Grita é rede. Tosse é água. Fumo é a mangueira.»' },
  },
  uses: [
    { id: 'encher', at: [1.0, -189.4], y: 0.8, reach: 2.6, label: 'Encher o depósito do barco', needs: 'bidao', hold: 2.2, plain: true, once: true, mark: 'Barco do Mestre Adão', run: (m) => { m.has.delete('bidao'); m.flag('gasolina'); m.note('Cheira a gasolina e a peixe. O barco está pronto.', 4); } },
    { id: 'som', at: [4.6, 9.4], y: 1.3, reach: 2.6, label: 'Puxar a ficha do som', hold: 1.0, mark: 'Cabos do som', when: (m) => m.story.act >= 2 && !m.done.has('martelo'), run: hush },
    { id: 'parabens', at: [0, 8.0], y: 1.6, reach: 2.6, label: 'Pedir ao DJ que cante os parabéns ao Capitão', hold: 0.6, plain: true, once: true, mark: 'DJ Tarrafa', when: (m) => plan(m, 'convite') && m.story.act === 3 && m.done.has('acordado'), run: (m) => { m.flag('parabens'); m.note('«Silêncio na praia! O dono da casa faz anos!» Cem pessoas viram-se para o palco, e os seguranças com elas.', 7); for (const id of ['pista', 'praia1', 'cerca']) { const g = man(m, id); if (g?.calm) g.reroute([f(id === 'pista' ? -9 : id === 'praia1' ? 0 : 10.6, id === 'cerca' ? -4 : 3.4, { face: N, act: 'cross', wait: 140 }), f(8, -12, { face: S, wait: 30 })]); } } },
    { id: 'livra', at: [48.6, 8.0], y: 1.1, reach: 2.6, label: 'Tirar a corrente ao Mestre Firmino', hold: 1.6, plain: true, once: true, mark: 'Mestre Firmino', when: (m) => m.story.act === 3 && m.zone.name === 'Barracão dos barcos', run: (m) => { m.flag('livre'); m.note('A corrente cai. Ele fica a olhar para o tornozelo, como se não fosse dele.', 5); } },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)), avaria: String(Math.floor(r() * 3)), avaria2: String(Math.floor(r() * 2)) }),
  locks: [{ id: 'quem', at: [21.4, -7], y: 1.1, reach: 2.8, plain: true, label: 'Dizer à Dona Zita quem é o Capitão', mark: 'Dona Zita', when: (m) => m.story.act === 2 && m.done.has('sabe:martelo') && ['copo', 'pes', 'bebida'].filter((k) => m.done.has('sabe:' + k)).length >= 2,
    puzzle: (s) => ({ kind: 'word', title: 'Quem é o Capitão?', about: 'A Dona Zita pousa o garfo do peixe. «Diz-me qual deles é, que eu trato do resto. Mas se me enganas, despeço-me eu e enterras-te tu.»', words: HOSTS, keys: [HOSTS[Number(s.vez)]] }),
    run: (m, ok) => { if (ok) { m.flag('sabe:alvo'); return m.tellAs('zita', 'Esse? Que nunca me deixou gorjeta? Fica descansado. Vai já levar com o molho todo em cima.'); } m.tellAs('zita', 'Esse não pode ser. Vê outra vez: a mão, os pés e o copo. Têm de bater as três.'); if (m.slip('quem') >= 2) { m.time += 240; m.note('Alguém reparou nas perguntas. Tiveste de te sumir quatro minutos.', 5); } } }],
  signs: [
    nameBoard([-9, 2.75, -207.5], 0, 3.6, ['MUSSULO', 'bilhetes'], '#12444c', '#ffe9b0', 'barco'), nameBoard([11, 2.72, -207.6], 0, 4.2, ['BAR DA NANDA'], '#7a3d12', '#ffe9b0', 'bar'),
    { at: [1.55, 1.5, -203.2], turn: W, size: [0.6, 0.5], look: 'papel', text: ['BOIAS DO CANAL', '1  2  3  4  5', 'Fora delas, areia.'], note: { title: 'Papel no pontão', text: 'O canal para o Mussulo tem cinco boias. Fora delas há coroas de areia que mudam de sítio todos os anos, e os destroços de um cargueiro.' } },
    { at: [29.9, 1.3, -6], turn: E, size: [0.7, 0.4], look: 'pintado', worn: true, text: ['PRIVADO', 'barcos em arranjo'], note: { title: 'Tabuleta na cerca', text: '«Privado. Barcos em arranjo.» A tinta é nova. E ninguém arranja barcos às nove da noite.' } },
  ],
  life: { lanes: [{ model: 'candongueiro', path: [[92, -227], [-92, -227]], speed: 8, n: 2, lamps: true }, { model: 'jipe', path: [[-92, -223.4], [92, -223.4]], speed: 9, n: 1, lamps: true }, { model: 'candongueiro', path: [[-92, -223.4], [92, -223.4]], speed: 8, n: 1, lamps: true }, { model: 'lancha', path: [[118, -64], [40, -58], [-40, -60], [-86, -70]], speed: 6, n: 1, y: -1.45, boat: true }] },
  places: [
    { name: 'Mestre Adão', at: [2.6, -205], icon: 'pessoa' }, { name: 'Bar da Nanda', at: [11, -207], icon: 'bar' }, { name: 'Bilheteira', at: [-9, -207], icon: 'loja' }, { name: 'Quim do Gelo', at: [21.6, -207.6], icon: 'trabalho' }, { name: 'Barco do Mestre Adão', at: [0.8, -190], icon: 'barco' },
    { name: 'Pontão do Mussulo', at: [-20, -42], icon: 'barco' }, { name: 'Bar da festa', at: [-17.6, 1.5], icon: 'bar' }, { name: 'Grelha da Dona Zita', at: [22, -8], icon: 'bar' }, { name: 'Palco', at: [0, 5.6], icon: 'trabalho' }, { name: 'Barracão dos barcos', at: [43, 7], icon: 'porta', after: 'sitio:Barracão dos barcos' }, { name: 'Gerador', at: [43.2, 21.2], icon: 'luz' },
  ],
  jobs: [{ id: 'gelo', kind: 'haul', from: [24, -207.8], to: [3.4, -203.2], n: 4, pay: 4000, what: 'caixas de gelo', arms: 1 }],
  acts: [
    { title: 'O embarcadouro', about: 'Só se chega ao Mussulo de barco. Arranja quem te empreste um, gasolina para a viagem, e uma maneira de entrares numa festa onde toda a gente veste de branco.',
      open: [{ who: 'Imbondeiro', text: 'Embarcadouro da Ilha. Aquelas luzes do outro lado são a tua festa.', s: 4.5 }],
      plans: { must: true, ask: 'À festa só entra quem parece ser de lá. Como é que vais?', list: [
        { id: 'convite', way: 0, name: 'Convidado', about: 'Todo de branco, com uma pulseira no pulso. Andas por onde quiseres, menos nas traseiras. A Lisete vende as últimas pulseiras.', cost: '5 000 Kz', known: () => true },
        { id: 'gelo', way: 1, name: 'Ajudante do gelo', about: 'Faltam braços lá do outro lado. De avental preto passas para trás da cerca, e ninguém convida um ajudante para dançar.', cost: 'Quatro caixas de gelo', known: () => true },
        { id: 'calada', way: 2, name: 'Pela sombra', about: 'Nem pulseira, nem avental. Encostas-te às palmeiras, pões a dormir quem for preciso, e só entras na luz quando não houver outro remédio.', cost: 'Sangue-frio', known: () => true },
      ] },
      tasks: [
        { id: 'adao', text: 'Fala com o Mestre Adão, ao pé do pontão', at: 'adao', done: (m) => m.story.spoke('adao'), hints: ['O Mestre Adão está ao pé do pontão, com uma mão ligada. Pede-lhe o barco emprestado.'] },
        { id: 'conselho', text: 'Pergunta-lhe o que faz o motor quando se zanga', at: 'adao', when: (m) => m.story.spoke('adao'), done: (m) => m.done.has('conselho'), hints: ['Pergunta ao Mestre Adão como se arranja o motor. Vai avariar a meio, e só ele conhece os três barulhos que ele faz.'] },
        { id: 'bidao', text: 'Arranja um bidão de gasolina', at: 'nanda', when: (m) => m.story.spoke('adao'), done: (m) => m.has.has('bidao') || m.done.has('gasolina'), hints: ['A Dona Nanda, do bar, vende um bidão de gasolina por mil kwanzas. Diz-lhe que é para o barco do Mestre Adão.'] },
        { id: 'encher', text: 'Enche o depósito do barco', at: 'encher', when: (m) => m.has.has('bidao') || m.done.has('gasolina'), done: (m) => m.done.has('gasolina'), hints: ['O barco do Mestre Adão está ao fundo do pontão. Deita lá a gasolina.'] },
        { id: 'convite', plan: 'convite', text: 'Compra uma pulseira e a roupa branca à Lisete', at: 'lisete', done: (m) => m.suit === 'convidado', hints: ['A Lisete, na bilheteira, vende a pulseira e a roupa branca por cinco mil. Sem isso não entras na festa.'] },
        { id: 'gelo', plan: 'gelo', text: 'Oferece-te ao Quim do Gelo', at: 'quim', done: (m) => m.suit === 'empregado', hints: ['Leva as quatro caixas de gelo do Quim até ao pontão. Depois pede-lhe o avental de ajudante.'] },
      ] },
    { title: 'A travessia', about: 'Cinco boias até ao Mussulo. Segue-as pela ordem, e não confies no motor.',
      open: [{ who: 'Imbondeiro', text: 'Cinco boias. Pela ordem. Fora do canal há areia, e um cargueiro que já lá ficou.', s: 5 }],
      set: (m, again) => { m.flag('barco:pronto'); if (again) { const p = m.s.player; p.pos.set(0.4, m.s.level.ground(0.4, -194), -194); p.yaw = 0; } },
      tasks: [
        { id: 'embarca', text: 'Entra no barco', at: [0.8, -190], done: (m) => m.done.has('embarcou'), hints: ['O barco está no fim do pontão. Entra, e agarra o leme.'] },
        { id: 'boias', text: 'Segue as boias até ao Mussulo', when: (m) => m.done.has('embarcou'), done: (m) => m.done.has('atracou'), hints: ['Segue as boias pela ordem, sempre para a que pisca. Se encalhares na areia, faz marcha atrás.'] },
        { id: 'arranja', text: 'Arranja o motor antes de bateres nos destroços', when: (m) => m.done.has('avariou'), done: (m) => m.done.has('arranjou'), extra: true, hints: ['Se o motor gritou, limpa o hélice. Se tossiu, escoa o filtro e dá à bomba. Se deitou fumo, aperta a mangueira. Primeiro desligas, e no fim puxas a corda.'] },
      ] },
    { title: 'Toda a gente de branco', about: 'O Capitão está nesta festa. Descobre quem é, e onde está o Mestre Firmino.',
      open: [{ who: 'Imbondeiro', text: 'Estás no Mussulo. Um deles é o dono disto tudo. Ouve quem o serve.', s: 4.5 }],
      set: (m, again) => { if (again) { const p = m.s.player; p.pos.set(-20, m.s.level.ground(-20, -40), -40); p.yaw = 0; m.local?.load?.({ chegou: 1 }); } },
      tasks: [
        { id: 'barman', text: 'Descobre o que o Capitão bebe', at: 'barman', done: (m) => m.done.has('sabe:bebida'), hints: ['O Edmar serve no bar da festa, debaixo do telhado de palha. Pergunta-lhe o que bebe o dono da casa.'] },
        { id: 'djs', text: 'Descobre com que mão ele pega nas coisas', at: 'dj', done: (m) => m.done.has('sabe:copo'), hints: ['O DJ Tarrafa está no palco. Ele viu o Capitão a escrever: pergunta-lhe com que mão.'] },
        { id: 'pes', text: 'Descobre o que ele calça', at: 'rapaz', done: (m) => m.done.has('sabe:pes'), hints: ['O Nelinho guarda os sapatos dos convidados, à entrada do pontão. Pergunta-lhe pelos sapatos do Capitão.'] },
        { id: 'martelo', text: 'Descobre o que é que a música esconde', at: 'zita', done: (m) => m.done.has('sabe:martelo'), hints: ['A Dona Zita grelha peixe ao pé da cerca, e leva o jantar a quem está lá atrás. Pergunta-lhe o que é que há no barracão.', 'Se puxares a ficha do som, no palco, a música pára e ouve-se o que ela esconde.'] },
        { id: 'quem', text: 'Vê bem os quatro senhores da festa, e diz à Dona Zita qual deles é', at: 'zita', lock: 'quem', when: (m) => m.done.has('sabe:martelo'), done: (m) => m.done.has('sabe:alvo'), hints: ['São quatro senhores: Arménio, Belmiro, Cândido e Delfim. Chega-te a cada um, e vê com que mão pega no copo, o que calça e o que bebe.', 'O Capitão é o único em que as três coisas batem certo: a mão, os sapatos e a bebida. Diz o nome dele à Dona Zita.'] },
      ] },
    { title: 'O martelo', about: 'O Capitão foi limpar o molho da camisa, sozinho, para o lado das palmeiras. Tem a chave ao pescoço. Depois, o Mestre.',
      open: [{ who: 'Imbondeiro', text: 'Vai sozinho, e vai furioso. Não vais ter outra ocasião destas.', s: 4 }],
      set: (m) => { m.flag('sabe:alvo'); const g = man(m, 'h' + lot(m)); if (g?.alive) g.reroute([f(-60, 15, { face: E, act: 'work', wait: 9999, tag: 'sozinho' })]); m.story.point(['Barracão dos barcos']); },
      hands: (m) => [pick(m, { who: 'h' + lot(m), flag: 'cordel', label: 'Cortar o cordel e tirar-lhe a chave', hold: 1.8, when: (m) => !m.done.has('apanhado'), run: (m) => { opens(m); m.note('Ele continua a esfregar a camisa. Nem deu pela falta.', 5); } })],
      tick: (m) => { const g = man(m, 'h' + lot(m)); if (g && !g.alive && !m.done.has('apanhado')) opens(m); follow(m, trek(m)); },
      tasks: [
        { id: 'apanha', text: 'Apanha o Capitão, sem barulho', at: [-60, 15], done: (m) => m.done.has('apanhado'), hints: ['O Capitão está sozinho, ao pé das palmeiras, do lado do bar, a limpar a camisa. Chega-te por trás: ou lhe tiras a chave sem ele dar por isso, ou o adormeces.'] },
        { id: 'livra', text: 'Abre o barracão e solta o Mestre Firmino', at: 'livra', when: (m) => m.done.has('apanhado'), done: (m) => m.done.has('livre'), hints: ['A porta do barracão fica virada para a festa. Espera que o homem da ronda passe, abre com a chave, e tira a corrente ao Mestre.'] },
        { id: 'fala', text: 'Fala com o Mestre', at: 'firmino', when: (m) => m.done.has('livre'), done: (m) => m.done.has('acordado'), hints: ['O Mestre Firmino está livre. Fala com ele: ele sabe para onde foi a taça.'] },
        { id: 'parabens', text: 'Põe a festa toda a olhar para o palco', at: 'parabens', when: (m) => plan(m, 'convite') && m.done.has('acordado'), done: (m) => m.done.has('parabens'), hints: ['Vai ao palco e pede ao DJ que cante os parabéns ao Capitão. Toda a gente vai olhar para lá, seguranças também.'] },
        { id: 'limpa', text: 'Põe a dormir o homem da cerca', at: 'cerca', when: (m) => plan(m, 'calada') && m.done.has('acordado'), done: (m) => out(m, 'cerca'), hints: ['O homem da cerca fica muito tempo de costas para as palmeiras. Chega-te por trás, agachado, e adormece-o.'] },
        { id: 'limpa2', text: 'Põe a dormir o homem da ronda', at: 'ronda', when: (m) => plan(m, 'calada') && m.done.has('acordado'), done: (m) => out(m, 'ronda'), hints: ['O homem da ronda dá a volta ao barracão. Espera por ele do lado das caixas, e apanha-o pelas costas.'] },
        { id: 'vai', text: 'Diz ao Mestre que vá para o pontão', at: 'firmino', when: (m) => m.done.has('acordado') && (!plan(m, 'convite') || m.done.has('parabens')) && (!plan(m, 'calada') || (out(m, 'cerca') && out(m, 'ronda'))), done: (m) => m.done.has('salvo'), hints: ['Diz ao Mestre que vá pela praia até ao pontão. Escolhe a altura em que os homens da areia estão longe.'] },
      ] },
    { title: 'A fuga', about: 'O Mestre está à espera ao pé do barco, e já deram pela falta dele. A lancha deles é mais rápida do que o teu barco, mas precisa de mais fundo.',
      open: [{ who: 'Imbondeiro', text: 'Já deram pela falta do velho. A lancha deles é rápida, mas encalha onde o teu barco passa. Usa as coroas de areia.', s: 6 }],
      set: (m, again) => { m.flag('salvo'); m.flag('apanhado'); if (again) { const p = m.s.player; p.pos.set(-19, m.s.level.ground(-19, -41), -41); p.yaw = Math.PI; m.local?.load?.({ chegou: 1 }); } },
      tasks: [
        { id: 'larga', text: 'Entra no barco com o Mestre', at: [-17.4, -45], done: (m) => m.done.has('largou'), hints: ['O barco está no pontão, onde o deixaste. Entra e liga o motor.'] },
        { id: 'foge', text: 'Foge pela baía até ao embarcadouro da Ilha', when: (m) => m.done.has('largou'), done: (m) => m.done.has('fugiu'), hints: ['Vai direito à marca da coroa de areia. O teu barco passa por cima dela, e a lancha deles encalha.', 'Depois da coroa, segue as boias até ao embarcadouro, abranda, e atraca.'] },
      ] },
  ],
  talks: [
    { who: 'adao', reach: 3, start: (m) => (m.story.spoke('adao') ? 'volta' : 'ola'), nodes: {
      ola: { text: 'Para o Mussulo? Levava-te eu, se tivesse duas mãos. A corda do motor deu-me uma chicotada, olha para isto. Sabes levar um barco?', ask: [{ text: 'Aprendo depressa, mestre.', go: 'empresta' }, { text: 'Quanto é que quer por ele?', go: 'empresta' }] },
      empresta: { text: 'Leva-o. Não quero dinheiro. Quero que me digas o que é que se passa naquela casa. Eu pesco ali ao lado, e há três semanas que oiço bater, por baixo da música. Só lhe falta gasolina.', clue: 'O Mestre Adão, sobre o barulho', ask: [{ text: 'E o motor, porta-se bem?', go: 'motor' }] },
      motor: { text: 'Tem feitio. Se gritar, apanhou rede: desliga, levanta-o e limpa o hélice. Se tossir, é água na gasolina: desliga, escoa o filtro, dá à bomba. Se deitar fumo, soltou-se a mangueira: desliga e aperta-a. No fim, sempre a corda. E vai despejando a água, que ele mete muita.', clue: 'O Mestre Adão, sobre o motor', run: (m) => { m.flag('conselho'); if (!m.has.has('ferramentas')) m.give('ferramentas', 'Tens a caixa de ferramentas do Mestre Adão.'); }, ask: [{ text: 'E se eu não conseguir?', go: 'corrente' }, { text: 'Desligar, limpar, puxar a corda. Percebi.' }] },
      corrente: { text: 'A corrente leva-te para os destroços do cargueiro. Tens minuto e meio, se tanto. Depois vou eu buscar-te a reboque, e gozo contigo até ao Natal.' },
      volta: { text: 'Segue as boias, uma a uma. Mas guarda isto: a lancha deles precisa de metro e meio de água, e o meu barco passa com um palmo. Se um dia fugires deles, vai pela coroa de areia.', clue: 'O Mestre Adão, sobre a coroa de areia', ask: [{ text: 'Como era o motor, outra vez?', go: 'motor' }, { text: 'Até já, mestre.' }] },
    } },
    { who: 'nanda', reach: 3.4, start: (m) => (m.has.has('bidao') || m.done.has('gasolina') ? 'tem' : 'ola'), nodes: {
      ola: { text: 'Cerveja, cuca, ou conversa? A conversa é de graça.', ask: [{ text: 'Um bidão de gasolina, para o barco do Mestre Adão.', go: 'gas' }, { text: 'Quem é que manda naquela festa?', go: 'festa', once: true }, { text: 'Só conversa.' }] },
      festa: { text: 'O Capitão, dizem. Nunca o vi. As minhas sobrinhas dançam lá todas as semanas, e juram que nunca se apresentou. Já viste um dono de casa que não diz que a casa é dele?', clue: 'A Dona Nanda, sobre o Capitão', ask: [{ text: 'E a gasolina?', go: 'gas' }, { text: 'Nunca vi, não.' }] },
      gas: { text: 'Está atrás do balcão. Mil kwanzas, que é para o Adão. Se fosse para a lancha deles, eram dez mil.', ask: [{ text: 'Aqui tem.', pay: 1000, go: 'da' }] },
      da: { text: 'Leva com jeito. E não acendas nada ao pé.', run: (m) => m.give('bidao', 'Tens um bidão de gasolina.') }, tem: { text: 'Vai, que daqui a bocado fecha-se o canal.' },
    } },
    { who: 'lisete', reach: 3.4, start: (m) => (m.suit === 'convidado' ? 'adeus' : 'ola'), nodes: {
      ola: { text: 'As lanchas para a festa já foram todas. Mas ainda tenho pulseiras.', ask: [{ text: 'Queria uma pulseira, e roupa branca.', go: 'compra', when: (m) => plan(m, 'convite') }, { text: 'Porque é que vai toda a gente de branco?', go: 'branco', once: true }, { text: 'Obrigado.' }] },
      branco: { text: 'Ideia do dono. Ele diz que é bonito. Eu cá acho que é para ninguém o distinguir dos outros.', clue: 'A Lisete, sobre a roupa branca' },
      compra: { text: 'Cinco mil, com camisa e calças. Os sapatos, tira-os na areia. Só há lá um que nunca os tira.', ask: [{ text: 'Fico com isso.', pay: 5000, run: (m) => { m.give('convite', 'Tens a pulseira da festa.'); m.wear('convidado'); } }, { text: 'Estou liso. Volto já.' }] },
      adeus: { text: 'Fica-te bem, o branco. Divirta-se por mim.' },
    } },
    { who: 'quim', reach: 3, start: (m) => (m.story.job ? 'anda' : m.done.has('trabalho:gelo') ? 'feito' : 'ola'), nodes: {
      ola: { text: 'Quatro caixas de gelo para o pontão, e o meu ajudante foi ver a bola! Tens braços?', ask: [{ text: 'Tenho. E se fosse eu a ajudar lá do outro lado?', when: (m) => plan(m, 'gelo'), run: (m) => m.story.hire('gelo') }, { text: 'Tenho. Quanto pagas?', when: (m) => !plan(m, 'gelo'), run: (m) => m.story.hire('gelo') }, { text: 'Hoje não.' }] },
      anda: { text: 'Para o pontão, irmão. O gelo não espera por ninguém.' },
      feito: { text: 'Assim gosto. O barco do gelo já lá foi. Se fores ter com eles, precisas de avental.', ask: [{ text: 'Passa pra cá o avental.', when: (m) => plan(m, 'gelo') && m.suit !== 'empregado', run: (m) => m.wear('empregado') }, { text: 'Fica bem.' }] },
    } },
    { who: 'barman', reach: 3.4, start: (m) => (m.done.has('sabe:bebida') ? 'mais' : 'ola'), nodes: {
      ola: { text: 'Diz, chefe. Rápido, que tenho trinta à espera.', ask: [{ text: 'O dono da casa também bebe?', go: 'dono' }, { text: 'Nada, obrigado.' }] },
      dono: { text: HABITS.map(([, , d]) => (d === 'água' ? 'O Capitão? Água. Com limão, para ninguém perguntar. Diz que quem bebe fala. Deixa o copo no balcão e manda-me pôr mais, sem se virar.' : 'O Capitão? Gin, e do bom. Paga as rondas todas mas nunca brinda com ninguém. Aquele homem bebe como quem está à espera.')), clue: 'O Edmar, sobre o copo do Capitão', run: (m) => m.flag('sabe:bebida') }, mais: { text: 'Já te disse o que ele bebe. Não digas é que fui eu.' },
    } },
    { who: 'dj', reach: 3.6, start: (m) => (m.done.has('sabe:copo') ? 'mais' : 'ola'), nodes: {
      ola: { text: 'Pedidos só ao fim da noite! Tenho ordens para não parar entre duas músicas. Nem um segundo. Já viste isto?', ask: [{ text: 'Quem é que te deu essa ordem?', go: 'quem' }, { text: 'Manda bala, DJ.' }] },
      quem: { text: HABITS.map(([h]) => `Um papel assinado, com o dinheiro dentro. Vi-o de costas, ali naquela mesa, a escrevê-lo. Com a mão ${h}${h === 'esquerda' ? ', todo torto, como fazem os canhotos' : ', muito direitinho, como quem andou no colégio'}.`), clue: 'O DJ Tarrafa, sobre a mão do Capitão', run: (m) => m.flag('sabe:copo') }, mais: { text: 'Já não ouço bem deste ouvido, mano. Mas às vezes, quando mudo de disco, parece que oiço bater.', clue: 'O DJ Tarrafa, sobre o barulho' },
    } },
    { who: 'rapaz', reach: 3, start: (m) => (m.done.has('sabe:pes') ? 'mais' : 'ola'), nodes: {
      ola: { text: 'Eu ajudo-os a sair das lanchas e guardo os sapatos. Tenho ali cento e doze pares.', ask: [{ text: 'E os do Capitão, estão lá?', go: 'pes' }, { text: 'Bom trabalho.' }] },
      pes: { text: HABITS.map(([, p]) => (p === 'calçado' ? 'Esses nunca os vi! É o único que anda calçado na areia. Quem calça sapatos na praia é porque pode ter de correr.' : 'Esse anda descalço, com os sapatos na mão. Não mos dá. Diz que não confia em ninguém que guarde sapatos.')), clue: 'O Nelinho, sobre os sapatos do Capitão', run: (m) => m.flag('sabe:pes') }, mais: { text: 'Cento e doze pares, e todos brancos. Imagina o fim da noite.' },
    } },
    { who: 'zita', reach: 3.2, start: (m) => (m.done.has('sabe:alvo') ? 'molho' : m.done.has('sabe:martelo') ? 'volta' : 'ola'), nodes: {
      ola: { text: 'Mufete, meu filho? Senta-te, que pareces cansado.', ask: [{ text: 'A senhora está ao pé da cerca. O que é que há lá atrás?', go: 'cerca' }, { text: 'Mais logo, mãe.' }] },
      cerca: { shows: ['Barracão dos barcos'], text: 'Há um velho. Levo-lhe o prato todas as noites, e não me deixam falar com ele. Bate, bate, bate, enquanto a música toca. Quando ela falha, ele pára, e do outro lado da cerca há sempre alguém que vem a correr. O dono tem a chave ao pescoço. Diz-me qual deles é o dono, e eu arranjo maneira de o pôr sozinho.', clue: 'A Dona Zita, sobre o velho do barracão', run: (m) => m.flag('sabe:martelo'), ask: [{ text: 'Eu descubro qual é.' }] },
      volta: { text: 'Então? Já sabes qual deles é? A mão, os pés e o copo: têm de bater as três coisas.' }, molho: { text: 'Coitadinho do senhor. Uma travessa inteira de molho de cebola. Foi lavar-se para as palmeiras, a dizer nomes feios.' },
    } },
    ...HOSTS.map((_, i) => ({ who: 'h' + i, reach: 2.8, start: 'ola', nodes: { ola: { text: ['Boa noite. Grande festa, não é? Não, não conheço o dono. Alguém conhece?', 'Bela noite. A areia está morna. Já não tenho idade para isto, mas os pés agradecem.', 'Com licença, estou à espera de uma pessoa. Bonita camisa.', 'Saúde! À saúde de quem paga, seja lá quem for!'][i], clue: look(i), ask: [{ text: 'Boa festa.' }] } } })),
    { who: 'firmino', reach: 2.8, start: (m) => (!m.done.has('livre') ? 'preso' : m.done.has('acordado') ? 'pronto' : 'ola'), nodes: {
      preso: { text: 'Mais uma hora, já disse. O ouro não tem pressa.' },
      ola: { text: 'O meu caderno! Onde é que… Foi o Nando, não foi? Está vivo? Então valeu a pena não ter assinado. E tu, quem és? Tens uns olhos que eu conheço.', ask: [{ text: 'Sou neto do Domingos. Da taça.', go: 'neto' }] },
      neto: { text: 'O Domingos. Veio a pé, com o ouro embrulhado num lenço. Eu não lhe levei nada pelo feitio. Ouve: as outras taças são de pau e enganam ao longe. Queriam uma que enganasse ao perto. Obrigaram-me a marcá-la. Marquei-a com um chifre partido. Quem souber ler, sabe que é falsa.', clue: 'O Mestre Firmino, sobre a taça marcada', ask: [{ text: 'E para onde foi essa taça?', go: 'malas' }] },
      malas: { text: 'Levou-a um senhor de óculos, numa mala castanha. Mandou fazer quatro malas iguais. Amanhã, às cinco da tarde, atravessam as quatro a Marginal, no meio do ensaio do Carnaval, para ninguém saber qual delas leva a taça. Agora tira-me daqui, que já não aguento esta música.', clue: 'O Mestre Firmino, sobre as quatro malas', run: (m) => m.flag('acordado'), ask: [{ text: 'Fique aqui. Eu venho dizer-lhe quando.' }] },
      pronto: { text: 'As pernas ainda andam. Diz quando.', ask: [{ text: 'Agora. Pela praia, até ao pontão.', go: 'vai', when: (m) => (!plan(m, 'convite') || m.done.has('parabens')) && (!plan(m, 'calada') || (out(m, 'cerca') && out(m, 'ronda'))) && !m.done.has('salvo'), run: (m) => send(m, trek(m)) }, { text: 'Ainda não.' }] },
      vai: { text: 'Vou a cambalear, como quem bebeu. Ninguém incomoda um velho que bebeu.' },
    } },
  ],
  cup: { at: [-18.6, 1.16, 3.2], model: 'cup', label: 'um copo esquecido', tag: 'nunca' },
  ways: [
    { title: 'De branco', about: 'Um entre cem.', steps: [{ text: 'Descobre quem é o Capitão', done: (m) => m.done.has('sabe:alvo') }, { text: 'Apanha-o sozinho', done: (m) => m.done.has('apanhado') }] },
    { title: 'O ajudante', about: 'Ninguém olha para quem traz o gelo.', steps: [{ text: 'Descobre quem é o Capitão', done: (m) => m.done.has('sabe:alvo') }, { text: 'Solta o Mestre', done: (m) => m.done.has('livre') }] },
    { title: 'A sombra', about: 'Só te vêem quando já for tarde.', steps: [{ text: 'Descobre quem é o Capitão', done: (m) => m.done.has('sabe:alvo') }, { text: 'Solta o Mestre', done: (m) => m.done.has('livre') }] },
  ],
  extra: [{ id: 'cordel', text: 'Tira a chave ao Capitão sem lhe tocares num cabelo', done: (m) => m.done.has('cordel') }, { id: 'lancha', text: 'Foge sem que a lancha te apanhe', done: (m) => m.done.has('fugiu') && !m.done.has('abordado') }, { id: 'reboque', text: 'Atravessa a baía sem seres rebocado', done: (m) => !m.done.has('reboque') }, { id: 'silencio', text: 'Cala a música, nem que seja uma vez', done: (m) => m.done.has('calou') }],
  open: [], after: [],
  won: ['A meio da baía, o Mestre Firmino pediu para desligares o motor. Só um bocadinho. Ficaram os dois a ouvir a água.', 'A taça que o obrigaram a marcar tem um chifre partido. É a única cópia que engana ao perto, e já foi vendida.', 'Amanhã, às cinco da tarde, quatro homens com malas iguais atravessam a Marginal. Só uma leva a taça. E vão acabar todas no mesmo sítio: a festa de anos de um homem de fato branco, na Ilha.'],
  epilogue: [{ when: (m) => m.done.has('encalhou'), text: 'De manhã, os pescadores foram ver a lancha encalhada na coroa de areia. Ofereceram-se para a tirar. Pediram dez mil por cabeça.' }, { when: (m) => noted(m, 'O Mestre Adão, sobre o barulho'), text: 'O Mestre Adão recebeu o barco de volta, e a história toda. Diz que a história valia mais do que o barco.' }],
};
/** The key of the shed has changed hands. */
function opens(m: Mission) { m.flag('apanhado'); m.give('chave', 'Tens a chave do barracão.'); for (const d of m.s.things.doors) if (d.data.lock === 'barracao') d.locked = false; }
/** The music stops, and for once one can hear what is under it. */
function hush(m: Mission) {
  m.flag('calou'); m.flag('sabe:martelo'); m.s.snd.power(false); m.s.snd.music(null); m.story.point(['Barracão dos barcos']);
  m.read('Quando a música parou', 'Três segundos de silêncio. Alguém riu. E do lado de trás da cerca, muito nítido, um martelo: tac, tac, tac. Depois também ele se calou. Um dos senhores de branco já ia a meio caminho da cerca.');
  for (const id of ['pista']) { const g = man(m, id); if (g?.calm) m.later(3, () => g.hear(m.where.clone(), false, m.world)); }
  m.later(14, () => m.s.snd.music(m.s.level.data.music ?? null));
}
