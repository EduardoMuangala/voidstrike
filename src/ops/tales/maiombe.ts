import { hunt, tail, type Hunt, type Tail } from './acao';
import { nearest, f as at_, man } from './ajuda';
import { routine, whereabouts, type Routine } from './rotina';
import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';
import { nameBoard } from '../signs';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], suit = 'cliente'): Person => ({ id, role: 'civil', model, suit, voice, safe, size: /convidada|teresa|ines|sandra/.test(model) || model === 'cozinheira' ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })] });
/** The middle of the river, from west to east. */
const RIVER = [[-90, 3], [-62, -5], [-36, -16], [-12, -13], [12, -7], [34, -12], [56, -24], [92, -31]];
/** On the bank where the studio is? */
const over = (m: Mission) => { const { x, z } = m.where, i = Math.max(0, Math.min(RIVER.length - 2, RIVER.findIndex((p) => p[0] > x) - 1)), [a, b] = [RIVER[i], RIVER[i + 1]], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return z > a[1] + (b[1] - a[1]) * k + 5.5; };
const worker = (m: Mission) => m.suit !== 'mato';
const been = (m: Mission, id: string, x: number, z: number, r: number) => { if (Math.hypot(m.where.x - x, m.where.z - z) < r) m.done.add('visto:' + id); return m.done.has('visto:' + id); };
const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
/** Has he read what is written there? */
const read = (m: Mission, title: string) => m.notes.some((n) => n.title === title);
/** Does he know the place he has settled on well enough? */
const ready = (m: Mission) => (plan(m, 'vinho') ? m.has.has('veneno') || m.dosed : plan(m, 'arvore') ? m.done.has('visto:cunha') : plan(m, 'troncos') ? m.done.has('visto:calcos') : plan(m, 'pontao') ? m.done.has('visto:pontao') : false);
const inHouse = (m: Mission) => m.zone.name === 'Casa do produtor' || m.done.has('cofre');
/** Three months for twenty people. */
const WAGES = 1800000;
const keeps = (m: Mission) => m.done.has('escolha:dinheiro:fica') && !friends(m);
const gives = (m: Mission) => m.done.has('escolha:dinheiro:devolve') && !friends(m);
/** The money is handed over, out of the envelope or out of his own pocket. */
const paid = (m: Mission) => { m.has.delete('envelope'); m.flag('equipa:contigo'); m.note('Entregaste o dinheiro. A equipa está contigo.', 5); };
/** The wages are back with those who earned them. */
const friends = (m: Mission) => m.done.has('equipa:contigo');

/** The forest: a village that needs help, a river to get across, a day of work on a film that never ends, and a man who comes when the big scene is ready. */
/** Dona Lina takes him his breakfast by the back stairs, and hangs up the key on her way home. */
const SUPPER: Tail = {
  id: 'jantar', who: 'cozinheira', way: [{ at: [12.8, 20.4] }, { at: [17.4, 25.4], look: 2.4 }, { at: [18.6, 31.4] }, { at: [18.4, 36.6], look: 2.6 }, { at: [16.4, 41.2], act: 'carry' }], close: 3.4, far: 24,
  go: 'A Dona Lina saiu da cantina com o pequeno-almoço do produtor. Segue-a, sem que ela te veja.', seen: 'Ela deu por ti, e voltou para trás a resmungar. Dá-lhe um minuto, e segue-a de mais longe.', lost: 'Perdeste-a no meio do acampamento. Ela sai sempre da cantina: espera por ela lá.',
  end: (m) => { m.flag('sabe:chave'); m.flag('sabe:gerador'); m.read('O caminho da Dona Lina', 'Foi pelas traseiras da casa, e abriu a porta da cozinha com uma chave que traz ao pescoço. Quando não precisa dela, pendura-a numa trave da cantina. Ao lado da escada está o gerador, e ninguém olha para ele.'); const g = man(m, 'cozinheira'); m.later(6, () => g?.settle()); },
};
/** Somebody has seen the light in the safe, and thinks of the reward. */
const TELLS: Hunt = {
  id: 'ajudante', who: 'ajudante', way: [[-4, 34.4], [-11, 30.2], [-19.6, 29.6], [-21, 21], [-30, 15], [-38, 13.4]], go: 'O Evaristo viu-te sair com os papéis, e corre para a torre a dar o alarme! Apanha-o!',
  got: (m) => { m.flag('calou:ajudante'); m.note('«Eu não vi nada! Também a mim me devem três meses!» Ficou calado, e do teu lado.', 6); m.later(3, () => man(m, 'ajudante')?.settle()); },
  lost: (m) => { m.flag('deu:alarme'); m.note('Chegou à torre e deu o alarme. Vêm dois homens ver a casa. Sai daí, e mistura-te com a equipa.', 7); for (const id of ['ronda1', 'ronda2']) man(m, id)?.hear(m.where.clone(), false, m.world); m.later(5, () => man(m, 'ajudante')?.settle()); },
};
/** Evaristo has the card on him, and eats and sleeps in the hut by the kitchen. */
const NAP: Routine = {
  who: 'ajudante', card: 'cartao_cofre', room: 'Quarto do Evaristo', box: [17.7, 22.4, 8.6, 15.4],
  eat: { x: 20.95, z: 11.8, face: W, act: 'sit', wait: 9999 }, bed: { x: 21.6, y: 1.91, z: 14.25, yaw: S }, up: [20.4, 13.2],
  over: (m) => m.has.has('cartao_cofre') || m.done.has('cofre'),
};
const CARD = ['A Dona Lina, sobre o cofre', 'Plano das filmagens', 'O Paulino, sobre o cartão'];
/** Asleep or tied: nobody who could run to the tower. */
const quiet = (m: Mission) => { const g = man(m, 'ajudante'); return !g || !g.alive || g.tied || !!g.bed; };
export const MAIOMBE: Tale = {
  ties: [{ who: 'ajudante', when: (m) => { const g = man(m, 'ajudante')!, p = g.alive ? g.pos : g.chest, [a, b, c, d] = NAP.box; return p.x > a && p.x < b && p.z > c && p.z < d; } }],
  money: 2500,
  quiet: true,
  goods: { cartao_cofre: { name: 'Cartão do cofre', look: 'Verde, riscado por bicos de papagaio. «Produção: B. Moreira.» É só passá-lo no cofre.' } },
  brief: [
    'O Baltazar Moreira anda há três anos a rodar um filme que ninguém viu. O filme é jajão: na oficina de cenários fazem-se as cópias da Taça da Palanca, que saem da mata dentro de troncos ocos.',
    'O estúdio fica do outro lado do rio, e só lá entra quem tem crachá da equipa, ou quem não tem medo de se molhar. O Moreira vai e vem pela água, e só aparece quando há cena grande para filmar.',
    'Antes do rio há uma aldeia que o conhece bem demais. Ajuda quem lá vive, passa para o outro lado, trabalha um dia nas filmagens e descobre o que ele esconde. O caderno das cópias está no cofre de casa dele, e o kumbu da equipa também.',
  ],
  intro: {
    story: [
      'O telemóvel do Dário abriu-te o caminho: as cópias da taça nascem todas no mesmo sítio, no meio da floresta do Maiombe.',
      'O Baltazar Moreira montou lá um estúdio, e há três anos que anda a rodar um filme que ninguém viu. É jajão. O que sai dali são taças de ouro falso, escondidas dentro de troncos ocos. Quem as faz é malta da aldeia, que trabalha no duro e há três meses não cheira kumbu.',
      'Hoje sai mais um camião. Se ele arrancar, são mais doze cópias à solta, o Moreira some-se com elas, e a equipa fica a chuchar no dedo.',
    ],
    you: 'No telemóvel do Dário havia três pagamentos a «Palanca». Palanca és tu, e nunca viste esse dinheiro. Alguém anda a usar o teu nome, e o caderno do Moreira diz quem.',
    goal: 'Passa o rio, entra para a equipa, abre o cofre do Moreira, saca o caderno das cópias, e não o deixes sair da floresta.',
    lead: 'Estás à entrada da aldeia, antes do rio. A Dona Bia tem a cantina e sabe a vida de toda a gente. Senta-te lá e puxa conversa com ela.',
  },
  limit: { min: [90, 75, 58], by: 'O camião das cópias está quase a sair', why: 'Quando o camião arrancar, o Moreira vai com ele, e o rasto das taças perde-se na estrada.', late: 'O camião arrancou com as cópias todas, e o Moreira foi sentado ao lado do condutor. Na aldeia ninguém recebeu nada.' },
  loot: (m) => (keeps(m) ? WAGES : 0),
  epilogue: [
    { when: friends, text: 'A equipa recebeu os três meses em atraso. O Mestre Rui jura a pés juntos que nunca te viu, e nessa noite houve boda na aldeia.' },
    { when: keeps, text: 'Fugiste com o dinheiro da equipa: um milhão e oitocentos mil. Na aldeia ninguém sabe quem o levou, mas vinte famílias ficaram três meses sem nada.' },
    { when: (m) => m.has.has('envelope') && !friends(m) && !keeps(m), text: 'O envelope dos ordenados foi contigo. Na aldeia ninguém sabe quem o levou, mas toda a gente sabe que faltou.' },
    { when: (m) => m.done.has('pneus'), text: 'O camião das cópias ficou na clareira, com os pneus no chão. Ainda lá deve estar.' },
    { when: (m) => !m.done.has('pneus'), text: 'O camião das cópias arrancou à hora marcada. São mais doze à solta.' },
  ],
  life: {
    lanes: [
      { model: 'jipe', path: [[-61, -84], [-57, -58], [-48, -38], [-38.4, -25], [-37, -16], [-35, -6], [-28, 4], [-16, 9.6], [-7, 12.4], [-4.6, 18], [-10, 21.6], [-20, 20.4], [-28.6, 15], [-31, 7], [-34, -2], [-35, -8], [-35, -24], [-46, -37.4], [-54.6, -58], [-58.6, -84]], speed: 5, n: 1, halts: { 9: 16 } },
      { model: 'canoa', path: [[118, -34], [92, -31], [58, -23.6], [36, -13.4], [27.6, -11.6], [36, -13.8], [58, -25], [92, -32], [118, -35.4]], speed: 0.9, n: 1, y: -1.85, boat: true },
    ],
    bars: [{ at: [-52.1, -56], to: [-57.6, -56] }],
    ride: { model: 'lancha', path: [[116, -34], [92, -31], [56, -24], [36, -13.2], [27.4, -10.4]], boat: true, y: -2.15, out: [24, -6.6] },
  },
  misses: [{ tag: 'vinho', item: 'livro', say: 'O cofre está aberto! Quem é que subiu a minha escada?' }],
  people: [
    { id: 'bia', role: 'civil', model: 'empregada', suit: 'bar', voice: 'f2', name: 'Dona Bia', size: 0.95, safe: [33.6, -72.4], stops: [f(30.2, -72.75, { face: N, act: 'work', wait: 26 }), f(28.6, -72.7, { face: N, act: 'work', wait: 12 })] },
    { id: 'arlindo', role: 'civil', model: 'henrique', suit: 'loja', voice: 't2', name: 'Senhor Arlindo', safe: [20.6, -71.4], stops: [f(21.63, -71.15, { face: 0.244, act: 'cross', wait: 40 })] },
    { id: 'zefa', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', name: 'Mãe Zefa', size: 0.93, safe: [43.2, -66.2], stops: [f(41.1, -63.6, { face: -0.9, act: 'work', wait: 34 }), f(39.2, -64.8, { face: -1.4, act: 'work', wait: 16 })] },
    { id: 'simao', role: 'civil', model: 'jardineiro', suit: 'pescador', voice: 't1', name: 'Velho Simão', safe: [41, -56.4], stops: [f(38.7, -57.9, { face: -2.06, act: 'back', wait: 40 }), f(37.4, -56.0, { face: -1.2, act: 'work', wait: 18 })] },
    { id: 'joana', role: 'civil', model: 'convidada2', suit: 'mercado', voice: 'f3', name: 'Joana', size: 0.94, safe: [33.4, -52.6], stops: [f(33.0, -56.1, { face: S, act: 'cross', wait: 30 }), f(27.6, -65.4, { face: 2.8, act: 'work', wait: 20 })] },
    { ...seat('firmino', 'operario', 't2', 28.37, -68.96, 27.8, -69.2, [27, -70], 'capataz'), name: 'Firmino' },
    seat('cantina1', 'mauro', 't1', 29.90, -68.43, 30.4, -68.8, [33, -71]), seat('cantina2', 'jardineiro', 't2', 33.97, -68.96, 33.4, -69.2, [33, -71]), seat('cantina3', 'operario2', 't1', 27.30, -68.83, 27.8, -69.2, [27, -71]), seat('cantina4', 'operario', 't2', 32.90, -68.83, 33.4, -69.2, [33, -71]),
    { id: 'fruteira', role: 'civil', model: 'empregada', suit: 'mercado', voice: 'f3', size: 0.92, safe: [24, -62], stops: [f(23.8, -59.9, { face: 0.17, act: 'work', wait: 70, say: 'Os papagaios já não acordam a aldeia. Foram todos para o filme, do outro lado do rio.' })] },
    { id: 'fogo1', role: 'civil', model: 'jardineiro', suit: 'cliente', voice: 't1', safe: [36, -62], stops: [f(35.4, -58.7, { face: -2.2, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'aldeia1', role: 'civil', model: 'cozinheira', suit: 'cliente', voice: 'f1', size: 0.93, safe: [20, -64], stops: [f(18.6, -63.6, { wait: 4 }), f(30.0, -62.4, { face: N, act: 'back', wait: 12 }), f(38.6, -61.8, { face: W, act: 'talk', wait: 14 }), f(25.6, -64.6, { wait: 3 })] },
    { id: 'come1', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't1', safe: [18.4, 11.0], stops: [f(1.9, 14.6, { face: W, act: 'sit', wait: 999 })] },
    { id: 'come2', role: 'civil', model: 'mauro', suit: 'trabalhador', voice: 't2', safe: [18.4, 12.0], stops: [f(7.1, 14.4, { face: E, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'carrega1', role: 'civil', model: 'lourenco', suit: 'trabalhador', voice: 't2', safe: [20.6, 11.4], stops: [f(-12.4, 11.4, { face: S, act: 'carry', wait: 6 }), f(-24.6, 31.2, { face: 0.6, act: 'work', wait: 16 }), f(-9.0, 23.8, { face: 2.8, act: 'back', wait: 6 })] },
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    for (const id of ['moreira', 'rocha']) p(id).from = 5;
    Object.assign(p('capataz'), { name: 'Mestre Rui' });
    Object.assign(p('cozinheira'), { name: 'Dona Lina' });
    Object.assign(p('lenhador'), { name: 'Bernardo' });
    Object.assign(p('serrador'), { name: 'Paulino' });
    p('capataz').stops = [f(-24.0, 29.6, { face: 2.6, act: 'read', wait: 40 }), f(-18.4, 17.2, { face: 2.4, act: 'back', wait: 14 })];
    p('lenhador').stops = [f(45.6, 55.6, { face: -0.6, act: 'work', wait: 40 }), f(36.4, 49.6, { face: 0.4, act: 'back', wait: 20 })];
    delete (p('cozinheira').stops[0] as { say?: string }).say;
    d.checks![0].card = 'ficha';
    d.checks![0].warn = 'Na ponte pedem o crachá da equipa e revistam quem passa. Ou atravessa noutro sítio (M).';
    d.items.push({ id: 'pena', model: 'chave', at: [20.4, 5.2], turn: 0.4, label: 'Apanhar o que brilha no chão', name: 'Anilha de uma ave', look: 'Uma anilha de metal, com umas letras: «Papagaio 1, cena final». Quantos serão os outros?' });
    d.items.push({ id: 'envelope', model: 'folder', inside: 'cofre', at: [8.28, 42.3], y: 0.10, turn: 0.4, label: 'Levar o envelope dos ordenados', name: 'Envelope dos ordenados', look: 'Três meses de trabalho de vinte pessoas, em notas pequenas. Por fora, a lápis: «Para o fim do filme».' });
    d.signs!.push(
      nameBoard([31.0, 3.52, -65.32], 0, 3.4, ['CANTINA DA DONA BIA'], '#1d5a36', '#fff3d6', 'bar'),
      nameBoard([22.655, 3.52, -65.37], 14, 2.9, ['LOJA DO ARLINDO', 'compro · vendo · penhoro'], '#efe9da', '#a3241a', 'loja'),
    );
    d.signs!.push({ at: [30.4, 0, -34.6], up: 1.2, stake: true, turn: Math.PI, size: [0.92, 0.58], look: 'placa', ink: '#9c1c14', text: ['PROIBIDO', 'passar o rio a nado', 'A Direção do Filme'], note: { title: 'Placa à beira do rio', text: 'É proibido passar o rio a nado. Se proíbem, é porque dá.' } });
    d.uses.push({ id: 'pneus', at: [-25.3, 11.3], reach: 3.1, label: 'Esvaziar os pneus do camião', key: 'X', hold: 2.8, once: true, mark: 'Pneus do camião', when: (m) => m.done.has('oco'), run: (m) => m.note('Este camião hoje já não vai a lado nenhum, e as cópias também não.') });
    d.extra!.push({ id: 'ordenados', text: 'Devolve os ordenados à equipa', done: friends }, { id: 'camiao', text: 'Impede o camião das cópias de sair', done: (m) => m.done.has('pneus') });
    d.exits.find((x) => x.watched)!.friend = 'equipa:contigo';
    d.uses.push({ id: 'oco', at: [-25.3, 11.3], y: 2.7, reach: 2.4, label: 'Filmar o tronco oco', hold: 1.8, plain: true, once: true, mark: 'Camião carregado', run: (m) => m.note('Lá dentro, deitada em palha, uma taça de ouro. Falso. Um tronco que não pesa o que devia.') });
    d.uses.push({ id: 'chamar', at: [9.25, 41.2], y: 3.2, label: 'Chamar o Moreira pelo rádio', hold: 1, plain: true, once: true, mark: 'Rádio do Moreira', when: (m) => m.done.has('cofre') && ready(m) && !m.done.has('chamado'), run: (m) => { m.flag('chamado'); m.read('Rádio', '«A cena grande está pronta? Não toquem em nada! Quem diz «ação» sou eu. Estou aí num instante.»'); } });
    for (const w of d.ways) if (w.title === 'A cena grande') w.steps.unshift({ text: 'Fala com quem montou a árvore grande', done: (m) => m.done.has('sabe:cunha'), at: 'lenhador' });
  },
  acts: [
    { title: 'A aldeia', about: 'O estúdio fica do outro lado do rio, e a ponte só abre a quem é da equipa. Na aldeia há quem precise de ajuda, e quem tenha um crachá a mais. Escolhe como é que passas.',
      open: [{ who: 'Imbondeiro', text: 'O Moreira não está no estúdio. Vai e vem pelo rio, quando lhe convém.', s: 5 }, { who: 'Imbondeiro', text: 'Antes do rio há uma aldeia. Sem crachá da equipa, a ponte está fechada para ti.', s: 5 }],
      skip: over,
      plans: { must: true, ask: 'O estúdio está do outro lado do rio. Como é que passas?', list: [
        { id: 'joana', name: 'Com o crachá do marido da Joana', about: 'Ela não o vende por dinheiro nenhum. Mas tem a mãe a arder em febre, e a Mãe Zefa precisa de quem vá ao mato por ela. Entras pela ponte, já de roupa da equipa.', cost: 'Cinco raízes, nem um kwanza', known: (m) => m.done.has('sabe:joana') },
        { id: 'compra', name: 'Com um crachá comprado', about: 'O Firmino arranja-te um na hora, e o Senhor Arlindo tem outro no penhor. Sem favores e sem perguntas, mas ficas liso.', cost: '12 000 ou 14 000 Kz', known: (m) => m.done.has('sabe:compra') },
        { id: 'nado', name: 'A nado, longe da ponte', about: 'O rio passa-se a nado, e sobe-se do outro lado. Ninguém te revista, mas chegas a pingar e sem roupa da equipa, com os guardas ali ao pé.', cost: 'De graça, com risco', known: (m) => m.done.has('sabe:rio') || read(m, 'Placa à beira do rio') },
        { id: 'tronco', name: 'Por cima da árvore caída', about: 'Uma gigante caiu por cima do rio, a direito. Passas seco e depressa, só que a ronda também sabe dela.', cost: 'De graça, com risco', known: (m) => m.done.has('sabe:rio') },
      ] },
      tasks: [
        { id: 'bia', text: 'Senta-te na cantina e puxa conversa com a Dona Bia', at: 'bia', done: (m) => m.story.spoke('bia') || over(m), hints: ['A Dona Bia tem a cantina da aldeia, e sabe os nomes de toda a gente. Senta-te e pergunta-lhe pelo estúdio do outro lado do rio.'] },
        { id: 'pistas', text: 'Descobre pelo menos duas maneiras de passar o rio', at: ['Casa do Simão', 'Loja do Arlindo', 'firmino'], when: (m) => m.story.spoke('bia'), done: (m) => ['joana', 'compra', 'rio'].filter((w) => m.done.has('sabe:' + w) || (w === 'rio' && read(m, 'Placa à beira do rio'))).length >= 2 || !!m.story.plan || over(m), hints: ['A Joana, que está sempre à porta de casa, tem o crachá do marido.', 'O Firmino, na cantina, e o Senhor Arlindo, na loja, vendem crachás. E o Velho Simão sabe onde se passa o rio.'] },
        { id: 'pede', plan: 'joana', text: 'Vai ter com a Joana e ouve o que ela tem a dizer', at: 'joana', done: (m) => m.done.has('joana:pede') || m.has.has('ficha') || over(m), hints: ['A Joana está à porta de casa, virada para o rio. Pergunta-lhe o que lhe faz falta: ela não quer dinheiro.'] },
        { id: 'remedio', plan: 'joana', text: 'Vai ao mato pelas raízes da Mãe Zefa, e traz o remédio', then: ['trabalho:raizes', 'Leva as raízes à Mãe Zefa'], at: 'zefa', when: (m) => m.done.has('joana:pede'), done: (m) => m.has.has('remedio') || m.done.has('joana:curado') || m.has.has('ficha') || over(m), hints: ['A Mãe Zefa precisa de cinco raízes. Crescem à beira dos trilhos, para os lados do rio. Leva-lhas, e ela faz o remédio.'] },
        { id: 'cura', plan: 'joana', text: 'Leva o remédio à Joana, enquanto está quente', at: 'joana', when: (m) => m.has.has('remedio') || m.done.has('joana:curado'), done: (m) => m.has.has('ficha') || over(m), hints: ['Leva o remédio a casa da Joana. Em troca, ela dá-te o crachá e a roupa do marido.'] },
        { id: 'cracha', plan: 'compra', text: 'Junta kumbu e compra um crachá ao Firmino, ou ao Senhor Arlindo', at: 'firmino', done: (m) => m.has.has('ficha') || over(m), hints: ['O Firmino, na cantina, vende um crachá por doze mil. O Senhor Arlindo, na loja, tem outro por catorze mil.'] },
        { id: 'cantina', text: 'Faz uns trocos na cantina e apanha os mujimbos', extra: true, at: 'bia', when: (m) => m.story.spoke('bia'), done: (m) => m.done.has('trabalho:cantina') },
      ] },
    { title: 'O rio', about: 'Do outro lado é o estúdio. Passa como escolheste, e lembra-te: quem chega a pingar, ou sem roupa da equipa, dá logo nas vistas.',
      skip: over,
      tasks: [
        { id: 'armas', text: 'Manda as armas à frente, na canoa do Velho Simão', extra: true, at: 'simao', when: (m) => (m.armed && (plan(m, 'joana') || plan(m, 'compra'))) || m.done.has('saco:enviado'), done: (m) => m.done.has('saco:enviado') },
        { id: 'ponte', text: 'Passa a ponte de crachá na mão', at: [-36, -27.4], when: (m) => plan(m, 'joana') || plan(m, 'compra'), done: over, hints: ['Vai para a ponte com a roupa da equipa vestida e o crachá. Não leves nada que não devas: eles revistam os bolsos.'] },
        { id: 'nado', text: 'Atravessa o rio a nado, longe da ponte e da torre', at: [35, -20], when: (m) => plan(m, 'nado'), done: over, hints: ['Entra na água longe da ponte e da torre, onde o rio é mais estreito. Do outro lado, veste logo roupa seca.'] },
        { id: 'tronco', text: 'Atravessa por cima da árvore caída', at: [5.9, -20], when: (m) => plan(m, 'tronco'), done: over, hints: ['A árvore caída fica rio acima, a direito. Passa por cima dela quando a ronda estiver de costas.'] },
      ] },
    { title: 'Silêncio, vamos filmar', about: 'Trabalha, come com a equipa, e descobre o que é que traz o Moreira ao estúdio.',
      open: [{ who: 'Imbondeiro', text: 'Estás do lado de lá. Não olhes para as armas dos seguranças. Trabalha, como os outros.', s: 5 }],
      tasks: [
        { id: 'roupa', text: 'Tira roupa de trabalho do estendal, antes que te topem', at: 'roupa', when: (m) => !worker(m) || m.done.has('roupa'), done: worker, hints: ['Há roupa de trabalho no estendal, ao lado das camaratas. Veste-a antes que um guarda te veja.'] },
        { id: 'nome', text: 'Dá o nome ao Mestre Rui, que manda na equipa', at: 'capataz', done: (m) => m.done.has('trabalho:latas'), hints: ['O Mestre Rui anda na oficina de cenários, com um papel na mão. Dá-lhe o nome, e faz o trabalho que ele mandar.'] },
        { id: 'almoco', text: 'Ajuda a Dona Lina a dar de pitar à malta', at: 'cozinheira', when: (m) => m.done.has('trabalho:latas'), done: (m) => m.done.has('trabalho:almoco'), hints: ['A Dona Lina está na cantina. Ajuda-a a servir o almoço, e ouve o que a equipa diz do Moreira.'] },
        { id: 'sabe', text: 'Descobre o que é que traz o Moreira ao estúdio', at: 'lenhador', done: (m) => m.done.has('sabe:arvore'), hints: ['O Bernardo está sozinho na clareira, ao pé da árvore grande. Pergunta-lhe o que é que traz o Moreira ao estúdio.'] },
      ] },
    { title: 'Três meses sem kumbu', about: 'A equipa trabalha e não recebe. O dinheiro dela, o caderno das cópias e a verdade estão todos no mesmo cofre, em casa do Moreira.',
      open: [{ who: 'Imbondeiro', text: 'Há mais do que cenários naquele camião. Filma-o de perto.', s: 4.5 }, { who: 'Imbondeiro', text: 'E na casa dele há um rádio. Serve para falar, e serve para chamar.', s: 4.5 }, { who: 'Imbondeiro', text: 'O que queremos está no cofre do Moreira. Descobre quem é que anda com o cartão.', s: 5 }],
      plans: { must: true, ask: 'A casa do Moreira está em cima de estacas, com guardas à volta e tudo trancado. Como é que entras?', list: [
        { id: 'chave', name: 'Pela porta da cozinha', about: 'A Dona Lina leva-lhe a comida pelas traseiras, e pendura a chave numa trave. Sacas a chave sem ela dar por isso, e sobes pela escada de trás.', cost: 'Mãos leves', known: (m) => m.done.has('sabe:chave') || m.has.has('chave') },
        { id: 'luz', name: 'Às escuras', about: 'O gerador está mesmo atrás da casa. Quando se cala, os guardas correm para lá, e tu entras pela frente enquanto eles procuram o botão.', cost: 'Tens meio minuto', known: (m) => m.done.has('sabe:gerador') },
        { id: 'farda', name: 'Vestido de segurança', about: 'A farda deles abre-te a varanda. Mas primeiro tens de a sacar a alguém, e o Rocha conhece as caras todas.', cost: 'Um guarda a dormir', known: () => true },
      ] },
      tasks: [
        { id: 'queixa', text: 'Pergunta ao Mestre Rui pelos ordenados da equipa', at: 'capataz', done: (m) => m.done.has('sabe:ordenados') || m.done.has('cofre'), hints: ['Fala com o Mestre Rui, na oficina. Pergunta-lhe há quanto tempo a equipa não recebe.'] },
        { id: 'casa_como', text: 'Segue a Dona Lina, quando ela levar o pequeno-almoço a casa do produtor', at: 'cozinheira', done: (m) => !!m.story.plan || inHouse(m) || m.done.has('seguiu:jantar'), hints: ['A Dona Lina sai da cantina com o pequeno-almoço do produtor. Segue-a a uns dez passos: ela mostra-te a porta das traseiras e onde guarda a chave.'] },
        { id: 'prova', text: 'Filma o que levam dentro dos troncos', at: 'oco', done: (m) => m.done.has('oco'), hints: ['O camião dos troncos está ao pé da serração. Espreita para dentro de um tronco e filma o que lá está.'] },
        { id: 'segredo', text: 'Descobre quem tem o cartão do cofre do Moreira', at: 'cozinheira', done: (m) => m.has.has('cartao_cofre') || m.done.has('cofre') || CARD.some((t) => read(m, t)), hints: ['Fala com a Dona Lina, na cantina: ela sabe quem entra e sai de casa do Moreira.', 'O plano das filmagens, na parede da cantina, tem um recado do Moreira. Lê-o.'] },
        { id: 'cartao', text: 'Tira o cartão do cofre ao Evaristo, quando ele estiver a dormir no quarto', at: (m) => whereabouts(m, NAP), when: (m) => m.has.has('cartao_cofre') || m.done.has('cofre') || CARD.some((t) => read(m, t)), done: (m) => m.has.has('cartao_cofre') || m.done.has('cofre'), hints: ['O Evaristo fez o turno da noite: come e dorme sozinho no quarto, ao lado da cozinha. Eu ligo-te quando ele adormecer: entra devagar, tira-lhe o cartão e sai antes de o relógio chegar a zero.', 'Se tiveres pressa, chega-te por trás dele, no trabalho ou à mesa, quando ninguém estiver a olhar. No quarto também o podes agarrar até adormecer, e amarrá-lo.', 'O suplente está na jaula dos papagaios. Tira-lo num instante, mas eles gritam: sai logo dali.'] },
        { id: 'p_chave', plan: 'chave', text: 'Saca a chave que a Dona Lina pendura na trave', at: 'chave', done: (m) => m.has.has('chave') || inHouse(m), hints: ['A Dona Lina pendura a chave numa trave da cantina, por cima do fogão. Tira-a quando ela estiver de costas.'] },
        { id: 'p_luz', plan: 'luz', text: 'Desliga o gerador, atrás da casa', at: [-0.35, 46.55], done: (m) => m.done.has('visto:escuro') || (!m.powered && !!m.done.add('visto:escuro')) || inHouse(m), hints: ['O gerador está atrás da casa do Moreira. Desliga-o, e entra pela frente enquanto os guardas o vão ver.'] },
        { id: 'p_farda', plan: 'farda', text: 'Adormece um segurança e veste a farda dele', at: (m) => nearest(m), done: (m) => m.suit === 'guarda' || inHouse(m), hints: ['Espera que um segurança fique sozinho, adormece-o por trás, e veste a farda dele.'] },
        { id: 'casa', text: 'Entra na casa do Moreira', at: [14.8, 44.0], done: inHouse, hints: ['Entra pelas traseiras com a chave, pela frente às escuras, ou de farda pela varanda. Sobe até à sala do cofre.'] },
        { id: 'cofre', text: 'Abre o cofre do Moreira', at: 'cofre', lock: 'cofre', done: (m) => m.done.has('cofre'), hints: ['O cofre está na sala, em casa do Moreira. Passa-lhe o cartão que tiraste ao Evaristo, ou o da jaula dos papagaios.'] },
        { id: 'envelope', text: 'Tira do cofre o envelope dos ordenados', at: 'envelope', when: (m) => m.done.has('cofre'), done: (m) => m.has.has('envelope') || friends(m), hints: ['O envelope dos ordenados está dentro do cofre, ao lado do caderno das cópias. Leva os dois.'] },
        { id: 'cala', text: 'Apanha o Evaristo, antes que ele dê o alarme', at: 'ajudante', when: (m) => m.done.has('viu:papeis') && !friends(m), done: (m) => m.done.has('apanhou:ajudante'), hints: ['O Evaristo corre para a torre, do outro lado do acampamento. Corta caminho pela oficina, e agarra-o antes que lá chegue.'] },
      ],
      tick: (m) => {
        if (!inHouse(m) && !m.story.plan) tail(m, SUPPER);
        if (CARD.some((t) => read(m, t))) routine(m, NAP);
        if (!m.has.has('envelope') || friends(m) || m.done.has('apanhou:ajudante')) return;
        if (!m.done.has('viu:papeis') && quiet(m)) { m.flag('apanhou:ajudante'); m.note('O Evaristo não viu nada. Ninguém vai dar o alarme.', 5); return; }
        if (!m.done.has('viu:papeis')) { m.flag('viu:papeis'); m.later(3, () => { man(m, 'ajudante')?.place(m.s.level, [at_(2.4, 36.4)]); m.flag('corre:ajudante'); }); }
        if (m.done.has('corre:ajudante')) hunt(m, TELLS);
      } },
    { title: 'Por conta da equipa', about: 'Tens o kumbu da equipa no bolso, e és tu quem decide: ou o entregas ao Mestre Rui, ou foges com ele. Depois prepara a queda do Moreira, e chama-o pelo rádio.',
      choice: { id: 'dinheiro', title: 'O dinheiro da equipa', about: 'Tens contigo os ordenados de vinte pessoas: três meses de trabalho. O que é que fazes?', when: (m) => m.has.has('envelope'), over: friends, list: [
        { id: 'devolve', name: 'Entregar ao Mestre Rui', about: 'Ele está na oficina, e fica marcado no mapa. A equipa passa a proteger-te, e o Bernardo ajuda-te de graça.', cost: 'Opcional' },
        { id: 'fica', name: 'Fugir com o dinheiro', about: 'Fica tudo para ti. Mas ninguém da equipa te ajuda, cada favor é pago, e ainda tens de tratar do Moreira antes de saíres.', cost: '+ 1 800 000 Kz', run: (m) => { m.has.delete('envelope'); m.story.earn(WAGES); } },
      ] },
      plans: { must: true, ask: 'O Moreira dá sempre a mesma volta: varanda, aves, árvore, troncos, pontão. Onde é que o apanhas?', list: [
        { id: 'vinho', way: 0, name: 'No vinho de palma', about: 'Bebe sozinho, na varanda, sempre do mesmo copo. As gotas para dormir, do médico das filmagens, estão ao pé do gerador.', cost: 'Subir à varanda dele', known: (m) => m.done.has('sabe:vinho') || m.has.has('veneno') },
        { id: 'arvore', way: 1, name: 'Na cena grande', about: 'Põe-se mesmo à frente da árvore, para a fotografia. São duas toneladas presas por uma cunha. Tiras tu a cunha, ou pedes ao Bernardo.', cost: 'De graça se a equipa for contigo, senão 10 000 Kz', known: (m) => m.done.has('sabe:cunha') },
        { id: 'troncos', way: 2, name: 'Debaixo dos troncos', about: 'Os calços estão podres, e ele pára lá a dar ordens. Um empurrão nos calços, e parece desleixo.', cost: 'Acertar na hora', known: (m) => m.done.has('sabe:calcos') },
        { id: 'pontao', way: 3, name: 'Na ponta do pontão', about: 'Telefona sozinho, virado para o rio, e nem o Rocha pode ouvir. E tu já sabes por onde se sai da água.', cost: 'Sangue-frio', known: (m) => m.done.has('sabe:pontao') },
      ] },
      tasks: [
        { id: 'devolve', text: 'Entrega o dinheiro ao Mestre Rui, na oficina (opcional)', extra: true, first: true, mark: 'Mestre Rui: entrega o dinheiro', at: 'capataz', when: (m) => gives(m) || friends(m), done: friends },
        { id: 'camiao', text: 'Esvazia os pneus do camião, para as cópias não saírem', extra: true, at: 'pneus', done: (m) => m.done.has('pneus') },
        { id: 'plano', text: 'Descobre um sítio onde o Moreira fique a jeito', at: 'lenhador', done: (m) => !!m.story.plan, hints: ['O Bernardo sabe onde o Moreira pára sempre: na árvore grande, nos troncos e no pontão. Fala com ele, e escolhe um plano.'] },
        { id: 'p_vinho', plan: 'vinho', text: 'Saca as gotas para dormir, ao pé do gerador', at: 'veneno', done: (m) => m.has.has('veneno') || m.dosed, hints: ['As gotas para dormir estão ao pé do gerador. Mete-as no copo que o Moreira deixa na varanda.'] },
        { id: 'p_arvore', plan: 'arvore', text: 'Vai ver a cunha da árvore de perto', at: 'cunha', done: (m) => been(m, 'cunha', 44.6, 60.6, 4.5), hints: ['A cunha está no pé da árvore grande, na clareira. Vê onde é que o Moreira se põe para a fotografia.'] },
        { id: 'p_troncos', plan: 'troncos', text: 'Vai ver os calços dos troncos de perto', at: 'calcos', done: (m) => been(m, 'calcos', -42.4, 29.8, 4.5), hints: ['Os troncos estão empilhados à beira do caminho, presos por calços podres. Vê de que lado eles caem.'] },
        { id: 'p_pontao', plan: 'pontao', text: 'Vai ver o pontão de perto', at: [24, -6.4], done: (m) => been(m, 'pontao', 24, -6.4, 5), hints: ['Vai até ao pontão e vê onde é que ele fica, de costas para terra.'] },
        { id: 'chama', text: 'Chama o Moreira pelo rádio da casa dele', at: 'chamar', when: ready, done: (m) => m.done.has('chamado'), hints: ['O rádio está na casa do Moreira. Diz-lhe que a cena grande está pronta para filmar, e ele vem logo.'] },
      ] },
    { title: 'Ação', about: 'O Moreira vem de lancha com o Rocha. Varanda, aves, árvore, troncos, pontão: ele dá sempre a mesma volta. Quando estiver feito, baza com o caderno.',
      set: (m, again) => m.comes(['moreira', 'rocha'], again),
      open: [{ who: 'Imbondeiro', text: 'Já ouço o motor no rio. Chapéu de palha, e o Rocha atrás dele.', s: 4.5 }, { who: 'Imbondeiro', text: 'Deixa-o fazer a volta do costume. Só tens de estar num dos sítios antes dele.', s: 4.5 }],
      tasks: [
        { id: 'chega', text: 'Espera que o Moreira desembarque', at: (m) => (plan(m, 'vinho') ? [14.6, 37.0] : plan(m, 'arvore') ? [44.6, 60.6] : plan(m, 'troncos') ? [-42.4, 29.8] : [24, -6.4]), done: (m) => m.done.has('chegou'), hints: ['O Moreira vem de lancha com o Rocha. Vai já para o sítio que escolheste, e espera.'] },
        { id: 'sinal', text: 'Dá o sinal ao Bernardo, quando o Moreira estiver à frente da árvore', extra: true, at: 'lenhador', when: (m) => plan(m, 'arvore') && (friends(m) || m.done.has('bernardo:pago')), done: (m) => m.done.has('cunha') },
      ] },
  ],
  talks: [
    { who: 'bia', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'cantina' ? 'anda' : m.done.has('trabalho:cantina') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Entra, entra. Caras novas pagam o mesmo que as velhas.', ask: [{ text: 'Mãe Bia, ando à procura de salo no filme.', go: 'camp', once: true }, { text: 'E aqui, não há salo pra mim?', go: 'trabalho' }, { text: 'Uma birra bem gelada.', pay: 400, go: 'cerveja', once: true }, { text: 'Vim só ver quem anda por cá.' }] },
        cerveja: { text: 'Fresquinha não está. Gerador, aqui, só do outro lado do rio.', ask: [{ text: 'E do outro lado, há salo?', go: 'camp', once: true }, { text: 'E aqui, não há salo pra mim?', go: 'trabalho' }, { text: 'Valeu, mãe.' }] },
        camp: { shows: ['firmino', 'Casa da Joana'], text: 'Para esses, só com crachá. O Firmino, naquela mesa, é quem os distribui. E a Joana guarda o do marido, que se zangou com o produtor e foi para a cidade.', clue: 'A Dona Bia, sobre os crachás', run: (m) => m.flag('sabe:joana'), ask: [{ text: 'E o marido, que maka é que teve?', go: 'marido', once: true }, { text: 'E sem crachá, não há mesmo outra maneira?', go: 'agua', once: true }, { text: 'E aqui, não há salo pra mim?', go: 'trabalho' }, { text: 'Vou bater um papo com eles.' }] },
        agua: { shows: ['Casa do Simão'], text: 'Há quem passe pelo rio, a nado ou por cima da árvore que caiu. O Velho Simão sabe por onde. Mas olha que a água é mexeriqueira: quem chega a pingar ao outro lado não engana ninguém.', clue: 'A Dona Bia, sobre o rio', run: (m) => m.flag('sabe:rio'), ask: [{ text: 'Tá apontado, mãe.' }] },
        marido: { text: 'Trabalhou seis meses, e o produtor pagou-lhe com um autógrafo. Agora a mãe dela está com febre, e ela não sai daquela porta.', ask: [{ text: 'E ninguém lhe dá uma mão?', go: 'zefa' }, { text: 'Aiué, que maka.' }] },
        zefa: { shows: ['Mãe Zefa'], text: 'A Mãe Zefa ajudava, se ainda pudesse ir ao mato buscar as raízes. Sozinha já não vai.', clue: 'A Dona Bia, sobre a Mãe Zefa' },
        trabalho: { text: 'Preciso sempre. Sete pedidos, seis mil, e o que os clientes deixarem é teu.', ask: [{ text: 'Bora nessa.', run: (m) => m.story.hire('cantina') }, { text: 'Hoje não dá, mãe.' }] },
        anda: { text: 'Está tudo no balcão. Vê bem qual é a mesa, que o Firmino não gosta de esperar.', ask: [{ text: 'Vou já nessa.' }, { text: 'Fico por aqui. Paga-me só o que já fiz.', run: (m) => m.story.quit() }] },
        depois: { text: 'Tens boas mãos. Se fores ao outro lado, cuidado com o que comes. A Lina cozinha bem, mas o produtor não come da panela dos outros.', clue: 'A Dona Bia, sobre a cozinha do estúdio', ask: [{ text: 'E o madié bebe o quê?', go: 'vinho', once: true }, { text: 'Ainda aguento mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('cantina') }, { text: 'Fica bem, Mãe Bia.' }] },
        vinho: { text: 'Vinho de palma, do meu. Vai um garrafão por semana. Senta-se na varanda e bebe sozinho, a ensaiar o discurso para quando ganhar um prémio.', clue: 'A Dona Bia, sobre o vinho do Moreira', run: (m) => m.flag('sabe:vinho') },
      } },
    { who: 'firmino', start: (m) => (m.has.has('ficha') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Eu é que escolho quem atravessa a ponte. Tu, assim de repente, não me lembras ninguém.', ask: [{ text: 'E com doze paus na mão, já te lembro alguém?', pay: 12000, go: 'compra' }, { text: 'E então, é preciso o quê?', go: 'precisa' }, { text: 'Esquece lá isso, mano.' }] },
        precisa: { text: 'Um crachá com número, e alguém que responda por ti. Ou doze mil, que respondem por toda a gente.', clue: 'O Firmino, sobre a entrada no estúdio', run: (m) => m.flag('sabe:compra') },
        compra: { shows: ['Ponte'], text: 'Agora já me lembro! És o meu primo, o dos figurinos. Toma lá o crachá, primo. A roupa está aí nesse saco.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa de alguém da equipa.'); m.wear('trabalhador'); }, ask: [{ text: 'Um kandando à família, primo.' }] },
        fim: { text: 'Na ponte mostras o crachá e ficas calado. No cinema mudo é que se está bem.' },
      } },
    { who: 'joana', start: (m) => (m.done.has('joana:curado') ? 'fim' : m.has.has('remedio') ? 'remedio' : m.done.has('joana:pede') ? 'espera' : 'ola'),
      nodes: {
        ola: { text: 'Se vens por causa do crachá do meu marido, já cá vieram dois. Não o vendo.', ask: [{ text: 'E se eu não vier pra comprar nada?', go: 'febre' }, { text: 'Dou-te dez paus por ele.', go: 'recusa', once: true }, { text: 'Desculpa lá, mana.' }] },
        recusa: { text: 'Guarda o teu dinheiro. O produtor também me quis dar um autógrafo.', ask: [{ text: 'Então diz-me o que é que te faz falta.', go: 'febre' }, { text: 'Desculpa lá, mana.' }] },
        febre: { shows: ['Mãe Zefa'], text: 'A minha mãe está a arder em febre há três noites. A Mãe Zefa conhece a raiz que cura isto, mas as pernas dela já não vão ao mato. Se lha fores buscar, o crachá é teu.', clue: 'A Joana, sobre a mãe', run: (m) => m.flag('joana:pede'), ask: [{ text: 'Vou eu. Aguenta firme, mana.' }] },
        espera: { shows: ['Mãe Zefa'], text: 'Ela ainda não se levantou hoje. Falaste com a Mãe Zefa? Mora na casa das ervas, ao fundo da aldeia.', ask: [{ text: 'Tou a tratar disso, mana.' }] },
        remedio: { text: 'É isto? Deixa ver. Cheira ao que a minha avó fazia. Espera aqui.', run: (m) => { m.has.delete('remedio'); m.flag('joana:curado'); }, ask: [{ text: 'Vai lá, eu fico aqui.', go: 'chapa' }] },
        chapa: { shows: ['Ponte'], text: 'Já bebeu. Já abriu os olhos. Toma o crachá do meu marido, e a roupa dele. Se vires o produtor, diz-lhe que o autógrafo está a servir de base para o tacho.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa do marido da Joana.'); m.wear('trabalhador'); }, ask: [{ text: 'Esse recado dou eu com gosto.' }, { text: 'E lá dentro, quem é que manda?', go: 'manda', once: true }] },
        manda: { shows: ['Oficina de cenários'], text: 'O Rui manda na equipa. No produtor, só manda o filme. Larga tudo quando lhe dizem que a cena grande está pronta.', clue: 'A Joana, sobre o Moreira', run: (m) => m.flag('sabe:arvore') },
        fim: { text: 'Ela pediu comida! Há três dias que não a ouvia pedir nada. Vai com cuidado.', ask: [{ text: 'E lá dentro, quem é que manda?', go: 'manda', once: true }, { text: 'Assim é que é. Kota forte!' }] },
      } },
    { who: 'zefa', start: (m) => (m.story.job?.d.id === 'raizes' ? 'anda' : m.done.has('trabalho:raizes') && !m.done.has('zefa:feito') ? 'faz' : m.done.has('zefa:feito') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não estás doente. Tens é pressa. Para isso não faço remédio.', ask: [{ text: 'É pra mãe da Joana.', go: 'raiz' }, { text: 'E nesses frascos, há o quê?', go: 'frascos', once: true }, { text: 'Tá certa, mãe.' }] },
        frascos: { text: 'O que cura, à direita. O que não cura, à esquerda. O produtor do outro lado do rio só me compra do lado esquerdo.', clue: 'A Mãe Zefa, sobre o Moreira', ask: [{ text: 'E pra febre da mãe da Joana?', go: 'raiz' }, { text: 'Vou andando, mãe.' }] },
        raiz: { text: 'Cinco raízes amargas. Crescem à beira dos trilhos, para os lados do rio, onde a terra foi remexida. Traz-mas inteiras.', ask: [{ text: 'Vou já nessa, mãe.', run: (m) => m.story.hire('raizes') }, { text: 'Agora não dá.' }] },
        anda: { text: 'Segue os trilhos, meu filho. A raiz boa está sempre onde alguém já passou.' },
        faz: { shows: ['Casa da Joana'], text: 'São estas. Água, fogo, e três palavras que não te digo. Pronto. Leva-lho quente.', run: (m) => { m.flag('zefa:feito'); m.give('remedio', 'Tens o remédio para a mãe da Joana.'); }, ask: [{ text: 'Bênção, Mãe Zefa.' }] },
        fim: { text: 'Quem ajuda esta aldeia nunca anda sozinho no mato. Lembra-te disso.', ask: [{ text: 'E nesses frascos, há o quê?', go: 'frascos', once: true }, { text: 'Bênção, Mãe Zefa.' }] },
      } },
    { who: 'arlindo', calls: true, reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Compro, vendo e penhoro. Hoje há mais do que penhorei do que do que comprei.', ask: [{ text: 'Não tens aí um crachá do filme, por acaso?', go: 'chapa', when: (m) => !m.has.has('ficha') }, { text: 'Uma garrafa de vinho, kota.', pay: 2500, go: 'levas', when: (m) => !m.has.has('vinho'), run: (m) => m.give('vinho') }, { text: 'E gazua, tens?', pay: 6000, go: 'levas', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Tou só a ver as montras.' }] },
        levas: { text: 'Bom negócio. Mais alguma coisa?', ask: [{ text: 'Mostra lá o resto, kota.', go: 'ola' }, { text: 'É só isso.' }] },
        chapa: { text: 'Um rapaz perdeu o dele ao jogo. Catorze mil. É caro porque não faço perguntas.', run: (m) => m.flag('sabe:compra'), ask: [{ text: 'Olha a birra que te levei, kota. Onze, e fica feito.', pay: 11000, go: 'vendida', when: (m) => m.done.has('recado:arlindo') }, { text: 'Fechado. Dá cá isso.', pay: 14000, go: 'vendida' }, { text: 'Xé, kota, isso é bué.' }] },
        vendida: { shows: ['Ponte'], text: 'E ofereço a roupa, que ficou aqui com ele. O número é o vinte e sete. Decora-o, que lá dentro perguntam.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa de alguém da equipa.'); m.wear('trabalhador'); }, ask: [{ text: 'Vinte e sete. Tá na cabeça.' }] },
      } },
    { who: 'simao', start: (m) => (m.done.has('saco:enviado') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Pesquei quarenta anos neste rio. Agora só se ouve gritar «corta».', ask: [{ text: 'Mais velho, há outro caminho pro lado de lá?', go: 'caminho', once: true }, { text: 'Preciso de passar um saco pro lado de lá, na calada.', go: 'saco', when: (m) => m.armed }, { text: 'E do Moreira, o kota sabe o quê?', go: 'moreira', once: true }, { text: 'Bom dia, mais velho.' }] },
        caminho: { shows: ['Tronco caído', 'Vau do rio'], text: 'Uma gigante caiu em cima do rio, a direito daqui para norte. Os macacos passam por ela. E mais para poente, com a água pelo joelho, passa um homem.', clue: 'O Velho Simão, sobre o rio', run: (m) => m.flag('sabe:rio'), ask: [{ text: 'E a nado, passa-se?', go: 'nado', once: true }, { text: 'Preciso de passar um saco pro lado de lá, na calada.', go: 'saco', when: (m) => m.armed }, { text: 'Valeu, mais velho.' }] },
        nado: { text: 'Passa-se, que a corrente é mansa. Entras longe da ponte, onde a torre não vê, e sobes onde o barro faz degrau. Mas deixa a roupa secar antes de te chegares a alguém.', clue: 'O Velho Simão, sobre passar a nado' },
        moreira: { shows: ['Pontão'], text: 'Aquele homem tem medo de uma coisa: de que alguém lhe ouça as conversas. Por isso telefona sempre sozinho, na ponta do pontão. Nem o Rocha pode ouvir.', clue: 'O Velho Simão, sobre o pontão', run: (m) => m.flag('sabe:pontao'), ask: [{ text: 'E há outro caminho pro lado de lá?', go: 'caminho', once: true }, { text: 'Olha que bom saber.' }] },
        saco: { text: 'A mim ninguém me revista, sou velho demais para ser perigoso. Quatro mil, ou uma garrafa de vinho, e a canoa leva-o.', ask: [{ text: 'E com o café que te levei, kota? Dois paus.', pay: 2000, go: 'leva', when: (m) => m.done.has('recado:simao'), run: (m) => m.send([21.6, 1.2], 90, 'O saco com as armas está do outro lado, ao cimo do pontão.') }, { text: 'Toma lá quatro paus.', pay: 4000, go: 'leva', run: (m) => m.send([21.6, 1.2], 90, 'O saco com as armas está do outro lado, ao cimo do pontão.') }, { text: 'Fica com o vinho, kota.', when: (m) => m.has.has('vinho'), go: 'leva', run: (m) => { m.has.delete('vinho'); m.send([21.6, 1.2], 90, 'O saco com as armas está do outro lado, ao cimo do pontão.'); } }, { text: 'Vou pensar nesse mambo.' }] },
        leva: { text: 'Fica ao cimo do pontão, atrás do mato. E eu, se alguém perguntar, fui aos peixes.', run: (m) => m.flag('saco:enviado') },
        fim: { text: 'Está feito. Quando ouvires os papagaios calarem-se, baixa-te.' },
      } },
    { who: 'capataz', when: (m) => worker(m) || m.has.has('envelope'), start: (m) => (m.story.job?.d.id === 'latas' ? 'anda' : m.has.has('envelope') || keeps(m) ? 'dinheiro' : m.done.has('trabalho:latas') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Número?', ask: [{ text: 'Vinte e sete, chefe.', go: 'morto' }, { text: 'Epá, varreu-se-me.', go: 'esquece' }] },
        esquece: { text: 'Esqueceste-te. Lindo. Aqui todos se esquecem do número, menos no dia do pagamento.', ask: [{ text: 'E então, qual é o salo?', go: 'trabalho' }] },
        morto: { text: 'Vinte e sete? Esse não se tinha ido embora zangado? Bom. Mãos são mãos.', ask: [{ text: 'E então, qual é o salo?', go: 'trabalho' }] },
        trabalho: { shows: ['Troncos soltos'], text: 'As latas de tinta dourada, do contentor azul para a oficina de cenários. Cinco. E passa longe daqueles troncos lá de cima. Os calços estão podres, e o seguro não cobre.', clue: 'O Mestre Rui, sobre os troncos', run: (m) => m.flag('sabe:calcos'), ask: [{ text: 'Cinco latas? É já, chefe.', run: (m) => m.story.hire('latas') }] },
        anda: { text: 'As latas estão ao lado do contentor azul. Deixa-as aqui, à entrada da oficina.' },
        depois: { shows: ['Cozinha'], text: 'Trabalhas melhor do que falas. Vai comer. A Lina precisa sempre de quem leve os pratos.', ask: [{ text: 'E o kumbu, tem caído?', go: 'ordenados', once: true, when: (m) => !friends(m) }, { text: 'E o produtor, aparece quando?', go: 'patrao', once: true }, { text: 'Tou a ir, chefe.' }] },
        dinheiro: { text: 'Diz lá. Mas depressa, que eu tenho vinte pessoas à espera de ordenado.', ask: [
          { text: 'Mestre, trouxe os ordenados da equipa. Estavam no cofre.', go: 'envelope', when: (m) => m.has.has('envelope') },
          { text: 'Mestre, fiquei com os ordenados da equipa. Estão aqui.', pay: WAGES, fixed: true, go: 'envelope', when: keeps },
          { text: 'E o produtor, aparece quando?', go: 'patrao', once: true }, { text: 'Nada, chefe.' }] },
        ordenados: { text: 'Que kumbu? Há três meses que ninguém aqui cheira um kwanza. O produtor diz que está tudo num envelope, no cofre dele, à espera do fim do filme. E este filme não tem fim.', clue: 'O Mestre Rui, sobre os ordenados', run: (m) => m.flag('sabe:ordenados'), ask: [{ text: 'Isso não se faz à malta.' }] },
        envelope: { shows: ['Árvore grande'], text: 'Espera lá. Isto é... Isto são os nossos três meses! Olha, eu não sei quem tu és, nem quero saber. A partir de agora, ninguém desta equipa te viu. E se precisares de mãos, fala com o Bernardo, que ele não te leva nada.', clue: 'O Mestre Rui, sobre a equipa', run: paid, ask: [{ text: 'Tamos juntos, mestre.' }, { text: 'E o produtor, aparece quando?', go: 'patrao', once: true }] },
        patrao: { text: 'Quando lhe apetece. Ou quando há espetáculo.', ask: [{ text: 'Espetáculo? Tou a ver.' }] },
      } },
    { who: 'cozinheira', when: worker, start: (m) => (m.story.job?.d.id === 'almoco' ? 'anda' : m.done.has('trabalho:almoco') ? 'depois' : m.done.has('trabalho:latas') ? 'ola' : 'cedo'),
      nodes: {
        cedo: { shows: ['Oficina de cenários'], text: 'Comida só para quem trabalhou. Já falaste com o Rui, da oficina?' },
        ola: { text: 'Mais uma boca! Olha, tu tens pernas. Leva-me estes pratos, que a equipa não vem cá abaixo enquanto houver luz para filmar.', ask: [{ text: 'Passa pra cá, mãe.', run: (m) => m.story.hire('almoco') }, { text: 'Já venho.' }] },
        anda: { text: 'Funje para um, peixe para outro. Se trocares, comem na mesma, mas falam mal de mim.' },
        depois: { text: 'Obrigada, que o produtor nunca agradece. Senta-te, homem.', ask: [{ text: 'É a mãe que lhe leva o jantar?', go: 'jantar', once: true }, { text: 'E o que é que ele guarda lá em cima, de tão especial?', go: 'cofre', once: true }, { text: 'Este funje tava a cuiar bué.' }] },
        jantar: { shows: ['chave'], text: 'Todas as noites. Pela porta de trás, que a da frente é para as visitas. Penduro a chave ali na trave, para não me esquecer dela.', clue: 'A Dona Lina, sobre a casa do Moreira', run: (m) => m.flag('sabe:chave'), ask: [{ text: 'E o que é que ele guarda lá em cima, de tão especial?', go: 'cofre', once: true }, { text: 'Tá certo, mãe.' }] },
        cofre: { text: 'Um cofre, que só abre com um cartão. Quem anda com ele é o Evaristo, o ajudante, no bolso de trás. Come e dorme sozinho, aqui no quarto ao lado. O outro, escondeu-o na jaula dos papagaios, onde ninguém mete a mão. Homem rico é homem triste.', clue: 'A Dona Lina, sobre o cofre' },
      } },
    { who: 'lenhador', when: worker, start: (m) => (m.done.has('sabe:cunha') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não fales alto. Ela ouve.', ask: [{ text: 'Ela quem, mano?', go: 'arvore' }, { text: 'Foi mal.' }] },
        arvore: { text: 'Esta. Três meses de trabalho, duas toneladas de madeira oca e arame. Só falta tirar a cunha. Estou à espera que chamem o produtor pelo rádio, que ele não perde esta cena por nada.', clue: 'O Bernardo, sobre a árvore grande', run: (m) => { m.flag('sabe:arvore'); m.flag('sabe:cunha'); }, ask: [{ text: 'E ele fica onde, a ver?', go: 'onde' }, { text: 'Xé, parece mesmo a sério.' }] },
        onde: { text: 'Mesmo à frente, para a fotografia. Já lhe disse que é perigoso. Ele riu-se.', clue: 'O Bernardo, sobre o sítio do Moreira' },
        fim: { text: 'Quando a cunha sair, vai com tudo para aquele lado. Reza para não estares lá.', ask: [
          { text: 'É agora, mano. Larga a árvore!', go: 'larga', when: (m) => m.story.last && !m.done.has('cunha') && (friends(m) || m.done.has('bernardo:pago')) },
          { text: 'Dez paus, e largas tu a cunha quando eu disser.', pay: 10000, go: 'pago', when: (m) => m.story.act >= 4 && !friends(m) && !m.done.has('bernardo:pago') },
          { text: 'E ele fica onde, a ver?', go: 'onde', once: true }, { text: 'Fica bem, mano.' }] },
        pago: { text: 'Por dez mil até lhe canto uma canção de embalar. Dá-me o sinal, e eu trato do resto.', run: (m) => m.flag('bernardo:pago') },
        larga: { text: 'Saiam da frente! Árvore!', run: (m) => { m.done.add('cunha'); m.loosen('tree'); m.goals(); } },
      } },
    { who: 'serrador', when: worker, start: 'ola',
      nodes: {
        ola: { text: 'Fala alto, que a serra come-me os ouvidos há seis anos.', ask: [{ text: 'E de noite, faz-se aqui o quê?', go: 'noite', once: true }, { text: 'E o gerador, tá onde?', go: 'gerador', once: true }, { text: 'E o cartão do cofre do produtor, quem é que o tem?', go: 'cartao', once: true }, { text: 'Nada, nada, kota.' }] },
        cartao: { text: 'O Evaristo, o ajudante dele, mano. No bolso de trás. E aquele fez o turno da noite: come qualquer coisa e dorme no quarto que nem uma pedra.', clue: 'O Paulino, sobre o cartão' },
        gerador: { shows: ['Gerador'], text: 'Atrás da casa do produtor. Quando aquilo se cala, os guardas correm para lá feitos galinhas. Têm medo de que ele acorde às escuras.', clue: 'O Paulino, sobre o gerador', run: (m) => m.flag('sabe:gerador') },
        noite: { text: 'De noite não se corta, enche-se. Há troncos que saem daqui ocos e chegam ao camião cheios. A mim dizem-me que é para a acústica.', clue: 'O Paulino, sobre os troncos ocos' },
      } },
  ],
  jobs: [
    { id: 'cantina', kind: 'serve', n: 7, pay: 6000, wait: 95, room: 10, drinks: [{ name: 'cerveja', at: [28.0, -71.5] }, { name: 'gasosa', at: [29.9, -71.5] }, { name: 'café', at: [31.8, -71.5] }],
      seats: [{ at: [27.8, -69.2], who: 'firmino', name: 'Mesa do Firmino', heads: 2 }, { at: [30.4, -68.8], who: 'cantina1', name: 'Mesa da porta', heads: 2 }, { at: [33.4, -69.2], who: 'cantina2', name: 'Mesa do canto', heads: 3 }],
      errands: [
        { who: 'arlindo', want: [['cerveja', 1]], after: 3, text: 'Recado da Dona Bia: uma cerveja para o Senhor Arlindo, da loja ao lado. Aproveita enquanto as mesas bebem.', run: (m) => m.note('O Senhor Arlindo ficou-te a dever uma. E ele nunca deve nada a ninguém.', 5) },
        { who: 'simao', want: [['café', 1]], after: 3, text: 'E um café para o velho Simão, à porta de casa, lá em baixo.', run: (m) => m.note('O velho Simão bebeu o café a olhar para o rio. Se precisares da canoa, já não é o mesmo preço.', 5) },
      ],
      hear: [{ after: 3, who: 'Cliente', voice: 't1', text: 'Ontem passaram três jaulas na canoa. Tapadas com uma lona. A lona sabia o texto do filme.', clue: 'Conversa na cantina, sobre as aves' }, { after: 5, who: 'Cliente', voice: 't2', text: 'O meu cunhado pintou quarenta taças de dourado, todas iguais. Diz que é para um campeonato. Que campeonato?', clue: 'Conversa na cantina, sobre as taças' }] },
    { id: 'raizes', kind: 'gather', n: 5, what: 'raízes amargas', model: 'toro', size: 0.11, spots: [[10.4, -50.2], [5.4, -39.6], [-3.6, -56.8], [11.4, -35.2], [18.6, -60.6], [6.0, -29.4]] },
    { id: 'latas', kind: 'haul', from: [-13.2, 7.0], to: [-24.4, 31.6], n: 5, pay: 3000, what: 'latas de tinta', model: 'lata', pair: true, cart: [-14.6, 7.6, -0.4] },
    { id: 'almoco', kind: 'serve', n: 7, pay: 2000, wait: 130, room: 8, reach: 1.5, drinks: [{ name: 'funje', at: [9.2, 17.2] }, { name: 'feijão', at: [10.6, 17.7] }, { name: 'peixe seco', at: [12.0, 17.2] }],
      seats: [{ at: [2.8, 14.8], who: 'come1', name: 'Mesa de baixo', heads: 2 }, { at: [6.2, 14.3], who: 'come2', name: 'Mesa de cima', heads: 2 }, { at: [24.2, 18.6], name: 'Pessoal do gerador', heads: 2 }, { at: [-17.6, 32.0], who: 'serrador', name: 'Oficina do Paulino', heads: 1 }],
      hear: [{ after: 2, who: 'Alguém da equipa', voice: 't2', text: 'Quando a cena grande estiver pronta, é avisar pelo rádio lá de casa. Ele larga tudo e vem dizer «ação».', clue: 'Conversa à mesa, sobre a cena grande' }, { after: 4, who: 'Alguém da equipa', voice: 't1', text: 'Vem sempre pelo rio, e encosta sozinho ao pontão. O Rocha só aparece depois.', clue: 'Conversa à mesa, sobre a chegada do Moreira' }, { after: 6, who: 'Alguém da equipa', voice: 't2', text: 'Quantos papagaios há nas jaulas? Conta-os tu, que ele conta-os todas as manhãs.', clue: 'Conversa à mesa, sobre os papagaios' }] },
  ],
  places: [
    { name: 'Cantina da Dona Bia', at: [31, -69], icon: 'bar' }, { name: 'Loja do Arlindo', at: [21.8, -68.6], icon: 'loja' }, { name: 'Mãe Zefa', at: [41.8, -65], icon: 'pessoa' }, { name: 'Casa do Simão', at: [40.4, -57], icon: 'barco' }, { name: 'Casa da Joana', at: [33.4, -54], icon: 'casa' },
    { name: 'Oficina de cenários', at: [-22, 31], icon: 'trabalho' }, { name: 'Cozinha', at: [9, 16], icon: 'bar' }, { name: 'Quarto do Evaristo', at: [18.6, 12], icon: 'casa', after: 'sitio:Quarto do Evaristo' }, { name: 'Árvore grande', at: [44, 58], icon: 'pessoa', after: 'sabe:arvore' }, { name: 'Troncos soltos', at: [-40.4, 30], icon: 'escada', after: 'sabe:calcos' }, { name: 'Pontão', at: [24, -7], icon: 'barco', after: 'sabe:pontao' }, { name: 'Rádio', at: [9.3, 41], icon: 'casa', after: 'sabe:arvore' }, { name: 'Ponte', at: [-36, -29], icon: 'porta', after: 'sitio:Ponte' }, { name: 'Tronco caído', at: [7.9, -36], icon: 'escada', after: 'sitio:Tronco caído' }, { name: 'Vau do rio', at: [51, -28], icon: 'escada', after: 'sitio:Vau do rio' }, { name: 'Gerador', at: [-0.4, 46.6], icon: 'luz', after: 'sabe:gerador' },
  ],
};
