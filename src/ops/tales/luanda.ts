import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe, size: model.startsWith('convidada') ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })], ...o });
const passer = (id: string, model: string, voice: string, z: number, a: number, b: number): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, size: model.startsWith('convidada') ? 0.94 : 1, safe: [a, z], stops: [f(a, z, { wait: 3 }), f((a + b) / 2, z, { wait: 0.1 }), f(b, z, { wait: 6, act: 'phone' }), f((a + b) / 2 + 3, z, { wait: 0.1 })] });
const staff = (m: Mission) => m.suit === 'empregado';
const hasCase = (m: Mission) => m.has.has('mala') || m.has.has('mala_chao');
/** The third song on the record, by lot. It is also what somebody in a boat wants to hear. */
const FAIXAS = ['Maré cheia', 'Lua nova', 'Vento sul', 'Areia quente'];
const song = (m: Mission) => FAIXAS[Number(m.s.secret.vez)];
/** Is there something waiting for him: in his glass, on his stage, or at the end of his pier? */
const ready = (m: Mission) => m.has.has('veneno') || m.dosed || m.done.has('cabo') || m.done.has('sabe:pontao') || m.done.has('musica');

/** The island: get hired, serve the house, open the office, and only then send for its owner. */
export const LUANDA: Tale = {
  money: 2000,
  brief: [
    'Há uma máscara de ouro com dois chifres compridos: a Máscara da Palanca. Toda a gente julga que já a viu. Quase todos viram uma cópia.',
    'Dário Fontes vende essas cópias no clube dele, na Ilha, a convidados ricos que pagam para guardar segredo. Esta noite há festa, mas ele só aparece quando a casa está cheia. Tens até lá para seres da casa.',
    'À porta revistam toda a gente. Pelo beco entra o pessoal, e hoje faltam empregados. Fala com quem trabalha na avenida: o quiosque, o alfaiate, o táxi. O telemóvel das contas está no cofre do escritório.',
  ],
  life: {
    lanes: [
      { model: 'candongueiro', path: [[186, -39.35], [-186, -39.35]], speed: 9, n: 2, lamps: true }, { model: 'jipe', path: [[186, -39.35], [-186, -39.35]], speed: 12, n: 1, lamps: true },
      { model: 'candongueiro', path: [[-186, -36.95], [186, -36.95]], speed: 8.5, n: 2, lamps: true }, { model: 'jipe', path: [[-186, -36.95], [186, -36.95]], speed: 10.5, n: 1, lamps: true },
      { model: 'lancha', path: [[-180, 118], [-40, 96], [90, 102], [180, 124]], speed: 8, n: 1, y: -1.55, boat: true }, { model: 'canoa', path: [[160, 74], [40, 70], [-60, 76], [-160, 72]], speed: 1, n: 2, y: -1.2, boat: true },
    ],
    ride: { model: 'jipe', path: [[150, -39.35], [24, -39.35], [10, -38.6], [2.4, -35.2]], out: [0.6, -32.2] },
  },
  goods: {
    disco: { name: 'Disco do DJ Fernando', look: (s) => `Na capa, a lápis: «1. Areal. 2. Farol velho. 3. ${FAIXAS[Number(s.vez)]}, a dele».` },
    escutas: { name: 'Três escutas', look: 'Do tamanho de um botão. Coladas por baixo de uma mesa, ninguém as vê.' },
    mala: { name: 'Mala do homem da lancha', look: 'Notas novas, e uma folha: «Moreira, Maiombe. Doze.» Doze quê, não diz.' },
  },
  misses: [{ tag: 'contas', item: 'telemovel', say: 'O cofre! Quem é que esteve aqui dentro?' }],
  people: [
    { id: 'guida', role: 'civil', model: 'empregada', suit: 'bar', voice: 'f2', name: 'Tia Guida', size: 0.95, safe: [-20.4, -47.8], stops: [f(-20.6, -47.0, { face: N, act: 'work', wait: 26 }), f(-19.9, -47.3, { face: W, act: 'work', wait: 12 })] },
    { id: 'quim', role: 'civil', model: 'jardineiro', suit: 'loja', voice: 't1', name: 'Mestre Joaquim', safe: [-40.4, -47.6], stops: [f(-38.1, -47.45, { face: W, act: 'sit', also: 'work', wait: 70 })] },
    { id: 'adao', role: 'civil', model: 'convidado', suit: 'loja', voice: 't2', name: 'Adão', safe: [34.4, -47.4], stops: [f(33.6, -45.7, { face: N, act: 'cross', wait: 30 }), f(32.6, -46.6, { face: S, act: 'work', wait: 9 })] },
    { id: 'alda', role: 'civil', model: 'conferente', suit: 'gerente', voice: 'f2', name: 'Dona Alda', size: 0.97, safe: [-12.0, -17.0], stops: [f(-29.0, -28.4, { face: S, act: 'phone', wait: 40 }), f(-26.4, -28.8, { face: 2.6, act: 'back', wait: 14 })] },
    seat('quiosque1', 'convidado', 't1', -16.40, -45.36, -16.9, -45.7, [-30, -46]), seat('quiosque2', 'operario2', 't2', -15.01, -46.12, -14.5, -45.8, [-30, -46]), seat('quiosque3', 'convidada2', 'f1', -23.80, -45.36, -24.3, -45.7, [-30, -46]),
    seat('sala1', 'convidado', 't2', 14.09, -19.48, 13.4, -19.0, [24, -22]), seat('sala2', 'convidada', 'f1', 12.92, -19.69, 13.4, -19.0, [24, -22]), seat('sala3', 'convidada2', 'f1', 9.03, -19.75, 8.2, -19.6, [24, -22]), seat('sala4', 'convidado', 't1', 19.02, -20.13, 18.6, -19.4, [24, -22]),
    { id: 'pe1', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't1', safe: [2.4, -21], stops: [f(2.5, -7.0, { face: -2.2, act: 'drink', wait: 60 }), f(4.2, -10.6, { face: S, act: 'phone', wait: 16 })] },
    { id: 'pe2', role: 'civil', model: 'convidada', suit: 'cliente', voice: 'f1', size: 0.94, safe: [2.4, -22], stops: [f(-10.6, -6.6, { face: 2.2, act: 'drink', wait: 999 })] },
    { id: 'chega1', role: 'civil', model: 'convidada2', suit: 'cliente', voice: 'f1', size: 0.94, safe: [6, -31], stops: [f(7.4, -31.4, { face: E, act: 'phone', wait: 12 }), f(1.1, -20.2, { face: N, act: 'back', wait: 6 }), f(2.2, -11.2, { face: N, act: 'talk', wait: 26 }), f(0.6, -21.4, { wait: 0.2 })] },
    { id: 'estafeta', role: 'civil', model: 'operario2', suit: 'pescador', voice: 't2', name: 'Homem da lancha', from: 3, until: 3, safe: [14, 60], stops: [f(14.0, 59.0, { face: S, act: 'back', wait: 999 })] },
    passer('rua1', 'convidada', 'f1', -31.4, 40, -22), passer('rua2', 'convidado', 't1', -30.4, -20, 38), passer('rua3', 'operario', 't2', -44.7, 28, -12),
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    d.start = [9.4, -44.8, 0.5];
    for (const id of ['dario', 'teixeira']) p(id).from = 4;
    Object.assign(p('zungueira'), { name: 'Dona Fátima' });
    Object.assign(p('motorista'), { name: 'Nelo' });
    Object.assign(p('barman'), { name: 'Abílio' });
    Object.assign(p('dj'), { name: 'DJ Fernando' });
    Object.assign(p('servico'), { name: 'Januário' });
    d.items.push({ id: 'mala_chao', model: 'saco', at: [13.3, 59.9], y: 0.2, label: 'Levar a mala', name: 'Mala do homem da lancha', look: 'Notas novas, e uma folha: «Moreira, Maiombe. Doze.» Doze quê, não diz.', when: (m) => m.story.act === 3 && m.done.has('lancha:zangado') && !m.near('estafeta', 30) });
    d.items.push({ id: 'isqueiro', model: 'cartao', at: [-11.1, 32.6], turn: 0.4, label: 'Apanhar a caixa de fósforos', name: 'Caixa de fósforos do clube', look: (s) => `Por dentro, a caneta: «D. F. · ${s.mesa}». Quem escreve o número da sua própria mesa?` });
    const act = (n: number) => (m: Mission) => m.story.act >= n && m.has.has('escutas');
    d.uses.push(
      { id: 'escuta1', at: [21.9, 13.9], y: 1.7, reach: 1.9, label: 'Colar uma escuta debaixo da mesa', hold: 1.4, plain: true, once: true, mark: 'Mesa do Dário', when: act(1), run: (m) => m.note('A mesa dele já tem ouvidos.', 3) },
      { id: 'escuta2', at: [-8.4, 11.2], y: 1.2, reach: 1.8, label: 'Colar uma escuta atrás da coluna de som', hold: 1.4, plain: true, once: true, mark: 'Coluna do palco', when: act(1), run: (m) => m.note('O palco já tem ouvidos.', 3) },
      { id: 'escuta3', at: [-24.2, 3.5], y: 1.1, reach: 1.8, label: 'Colar uma escuta debaixo do balcão', hold: 1.4, plain: true, once: true, mark: 'Ponta do balcão', when: act(1), run: (m) => m.note('O balcão já tem ouvidos.', 3) },
      { id: 'agenda', at: [-22.0, 13.6], y: 0.95, reach: 1.9, label: 'Ler a agenda do Dário', hold: 0.4, plain: true, mark: 'Agenda do Dário', run: (m) => m.read('Agenda do Dário', '«Lancha, uma e um quarto, no pontão. Ele pergunta-me pela maré. Eu respondo com a minha faixa. Quem não souber qual é, não é da casa.»') },
    );
    const u = d.uses;
    u.splice(u.findIndex((q) => q.id === 'peixe'), 1);
  },
  acts: [
    { title: 'A avenida', about: 'O Dário ainda não chegou. Arranja maneira de trabalhar no clube esta noite.',
      open: [{ who: 'Controlo', text: 'O Dário só aparece quando a casa está cheia. Até lá, tens de ser da casa.', s: 5 }, { who: 'Controlo', text: 'Há duas portas. Numa revistam-te. Na outra só entra quem trabalha.', s: 5 }],
      tasks: [
        { id: 'fala', text: 'Fala com quem trabalha na avenida à noite', at: 'guida', done: (m) => ['guida', 'quim', 'adao', 'zungueira', 'motorista'].filter((w) => m.story.spoke(w)).length >= 2 || staff(m), hints: ['Quem vende café à meia-noite conhece os empregados todos da rua.', 'Um clube precisa de camisas, de gelo e de táxis. Alguém lhos leva.'] },
        { id: 'camisa', text: 'Arranja roupa de quem lá trabalha', at: 'quim', done: (m) => m.has.has('camisa') || staff(m), hints: ['Há uma montra cheia de camisas brancas que ninguém veio buscar.', 'Um alfaiate sem tecido não cose. E o tecido dele está parado num táxi.'] },
        { id: 'bilhete', text: 'Arranja quem fale bem de ti', at: 'guida', done: (m) => m.has.has('bilhete') || staff(m), hints: ['Nesta rua, a palavra de quem serve cafés vale mais do que um documento.', 'Ninguém recomenda um homem que nunca viu trabalhar.'] },
        { id: 'emprego', text: 'Entra para o pessoal do clube', at: 'alda', done: staff, hints: ['Ela faz sempre duas perguntas: o que trazes vestido, e quem te manda.', 'Também há quem deixe a roupa pendurada num vestiário.'] },
      ] },
    { title: 'Pessoal da casa', about: 'Trabalha como os outros, ouve tudo e descobre como se entra no escritório.',
      set: (m, again) => { if (!again) m.give('escutas', 'Tens três escutas no bolso, do tamanho de um botão.'); m.moves('alda', [f(-11.6, -16.2, { face: 2.4, act: 'read', wait: 40 }), f(-20.6, -17.0, { face: S, act: 'cross', wait: 16 }), f(-15.8, -10.8, { face: N, act: 'back', wait: 12 })]); },
      open: [{ who: 'Controlo', text: 'Agora trabalha, sorri e ouve. Quero saber o que ele guarda no escritório.', s: 5 }, { who: 'Controlo', text: 'Levas três escutas. Deixa-as onde ele costuma falar.', s: 4.5 }],
      tasks: [
        { id: 'gelo', text: 'Faz o que a Dona Alda mandar', at: 'alda', done: (m) => m.done.has('trabalho:gelo'), hints: ['Quem acaba de chegar, carrega. E quem carrega passa por todas as portas.'] },
        { id: 'sala', text: 'Serve a sala', at: 'barman', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('trabalho:sala'), hints: ['Ao balcão há sempre bandejas à espera de mãos.', 'As mesas falam. Basta estar perto e parecer que não se ouve.'] },
        { id: 'escuta1', text: 'Esconde uma escuta na mesa do Dário', at: 'escuta1', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta1'), hints: ['Um homem com uma bandeja debruça-se sobre qualquer mesa.'] },
        { id: 'escuta2', text: 'Esconde uma escuta no palco', at: 'escuta2', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta2'), hints: ['Atrás de uma coluna de som ninguém ouve nada. Nem ninguém procura.'] },
        { id: 'escuta3', text: 'Esconde uma escuta no balcão', at: 'escuta3', when: (m) => m.done.has('trabalho:gelo'), done: (m) => m.done.has('escuta3'), hints: ['O balcão tem duas pontas. Numa bebe-se, na outra só se encostam segredos.'] },
        { id: 'escritorio', text: 'Descobre como se entra no escritório', at: 'quadro', done: (m) => m.done.has('quadro') || m.has.has('cartao'), hints: ['O que uma casa não quer esquecer, escreve-o na parede da cozinha.', 'O segurança do escritório fala sozinho. E fala demais.'] },
        { id: 'disco', text: 'O DJ anda à procura de um disco', extra: true, at: 'dj', done: (m) => m.done.has('musica') },
      ] },
    { title: 'Antes de ele chegar', about: 'A casa está a encher. Abre o cofre, deixa alguma coisa à espera do Dário, e só depois o chamas.',
      open: [{ who: 'Controlo', text: 'O escritório está vazio até ele chegar. Aproveita.', s: 4 }, { who: 'Controlo', text: 'E deixa-lhe uma surpresa. Ele repete sempre os mesmos sítios.', s: 4.5 }],
      tasks: [
        { id: 'cartao', text: 'Arranja maneira de abrir o escritório', at: 'cartao', done: (m) => m.has.has('cartao') || m.zone.name === 'Escritório do Dário' || m.done.has('cofre'), hints: ['A cópia de uma chave fica sempre onde toda a gente passa e ninguém repara.'] },
        { id: 'cofre', text: 'Abre o cofre do escritório', at: 'cofre', done: (m) => m.done.has('cofre'), hints: ['Quem tem má memória faz contas com o que vê todos os dias.', 'A casa faz anos, e a mesa dele tem número. O resto está na cozinha.', 'Lê a idade da casa num espelho.'] },
        { id: 'prepara', text: 'Deixa alguma coisa à espera do Dário', at: [-4.8, 9.4], done: ready, hints: ['Um copo que ninguém troca. Um microfone que só ele usa. Um pontão onde não deixa ninguém chegar.', 'A cozinheira queixa-se do que guardam ao pé das grades. Com razão.', 'Pergunta a quem o vê todas as noites do outro lado da rua.'] },
        { id: 'agenda', text: 'Lê a agenda do Dário', at: 'agenda', done: (m) => m.done.has('agenda'), hints: ['Quem tem má memória aponta tudo. Até as perguntas que lhe vão fazer.'] },
      ] },
    { title: 'O homem da lancha', about: 'A meio da noite chega uma lancha ao pontão, com uma mala para o Dário. Recebe-a tu, no lugar dele. Depois chama-o.',
      open: [{ who: 'Controlo', text: 'As escutas apanharam uma coisa. Vem aí uma lancha, com uma mala para o Dário.', s: 5 }, { who: 'Controlo', text: 'O homem nunca viu a cara dele. Vai buscar essa mala.', s: 4.5 }],
      tasks: [
        { id: 'pontao', text: 'Arranja uma razão para ir ao pontão', at: 'alda', done: (m) => m.free.has('Pontão privado') || m.zone.name === 'Pontão privado' || hasCase(m), hints: ['Um empregado só vai aonde o mandam. Há quem mande.', 'O guarda da areia anda sempre pelo mesmo caminho. E olha pouco para o mar.'] },
        { id: 'mala', text: 'Recebe a mala do homem da lancha', at: 'estafeta', done: (m) => hasCase(m), hints: ['Ele vai perguntar uma coisa simples. A resposta não é.', 'A pergunta está na agenda. A resposta está a tocar.', 'Quem não acerta na resposta, ainda pode dar a volta por trás.'] },
        { id: 'chama', text: 'Faz com que o Dário venha', at: 'alda', when: (m) => hasCase(m) && ready(m), done: (m) => m.done.has('chamado'), hints: ['Uma casa cheia e sem dono dá má fama. Alguém tem o número dele.'] },
      ] },
    { title: 'O dono da casa', about: 'O Dário vem a caminho com o Teixeira. Ele repete sempre os mesmos sítios: VIP, palco, escritório, pontão.',
      set: (m, again) => m.comes(['dario', 'teixeira'], again),
      open: [{ who: 'Controlo', text: 'Vem aí. Fato branco, e o Teixeira colado às costas.', s: 4 }, { who: 'Controlo', text: 'Já o ouvimos nas escutas. Diz que hoje telefona do pontão, e que não quer ninguém por perto.', s: 5 }],
      tasks: [
        { id: 'chega', text: 'Espera que o Dário entre', done: (m) => m.done.has('chegou') },
        { id: 'lure', text: 'Pede a música dele ao DJ', extra: true, when: (m) => m.done.has('musica'), at: 'dj', done: (m) => m.done.has('tocou') },
      ] },
  ],
  talks: [
    { who: 'guida', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'quiosque' ? 'anda' : m.done.has('trabalho:quiosque') && !m.has.has('bilhete') ? 'depois' : m.has.has('bilhete') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Boa noite, meu bem. Café, gasosa, ou uma cerveja antes da festa?', ask: [{ text: 'Uma gasosa.', pay: 500, go: 'bebida', once: true }, { text: 'Conhece alguém lá dentro do clube?', go: 'alda', once: true }, { text: 'Precisa de ajuda com as mesas?', go: 'trabalho' }, { text: 'Só estava a passar.' }] },
        bebida: { text: 'Toma. Aqui custa quinhentos. Ali dentro, por quinhentos só te deixam cheirar.', ask: [{ text: 'Conhece alguém lá dentro?', go: 'alda', once: true }, { text: 'Precisa de ajuda com as mesas?', go: 'trabalho' }, { text: 'Obrigado, Tia Guida.' }] },
        alda: { text: 'A Alda, que manda no pessoal, bebe aqui o café todos os dias. Ontem despediu dois. Hoje está ali à esquina, a ligar a meio mundo.', clue: 'A Tia Guida, sobre a Dona Alda', ask: [{ text: 'Ela contratava-me?', go: 'recomenda' }, { text: 'Bom saber.' }] },
        recomenda: { text: 'De camisa branca, e se alguém de confiança falar por ti. Eu sou de confiança. Mas a ti, nunca te vi com uma bandeja na mão.', ask: [{ text: 'Então veja-me trabalhar.', go: 'trabalho' }, { text: 'Percebi a ideia.' }] },
        trabalho: { text: 'Sete pedidos, sete mil. Vês a mesa que chama, e não trocas as bebidas. Se correr bem, logo falamos da Alda.', ask: [{ text: 'Dê-me o avental.', run: (m) => m.story.hire('quiosque') }, { text: 'Já volto.' }] },
        anda: { text: 'As bebidas estão no balcão, do lado da rua. E sorri, que a gente aqui vem para esquecer.' },
        depois: { text: 'Nem um copo partido! Olha, leva este bilhete à Alda. Ela conhece a minha letra.', run: (m) => m.give('bilhete', 'Tens um bilhete da Tia Guida para a Dona Alda.'), ask: [{ text: 'Fico a dever-lhe uma.' }, { text: 'E o dono do clube, como é?', go: 'dario', once: true }] },
        dario: { text: 'O Dário? Dá gorjetas grandes e nunca olha para quem serve. Sempre a mesma mesa, sempre o mesmo copo. Um homem assim é fácil de adivinhar.', clue: 'A Tia Guida, sobre o Dário' },
        fim: { text: 'Então, já falaste com a Alda? Não a faças esperar, que ela não é como eu.', ask: [{ text: 'E o dono do clube, como é?', go: 'dario', once: true }, { text: 'Vou agora.' }, { text: 'Quero servir mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('quiosque') }] },
      } },
    { who: 'quim', start: (m) => (m.story.job?.d.id === 'tecido' ? 'anda' : m.has.has('camisa') ? 'fim' : m.done.has('trabalho:tecido') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Já fechei há três horas. Mas a máquina não sabe.', ask: [{ text: 'Preciso de uma camisa branca, para hoje.', go: 'camisa' }, { text: 'Trabalha para o clube?', go: 'clube', once: true }, { text: 'Boa noite, mestre.' }] },
        clube: { text: 'Faço-lhes as camisas todas. Quinze por mês. E o Dário manda-me os fatos brancos de volta, sempre com uma nódoa de gin no punho direito.', clue: 'O alfaiate, sobre o Dário', ask: [{ text: 'E uma camisa para mim?', go: 'camisa' }, { text: 'Interessante.' }] },
        camisa: { text: 'Tenho uma, do teu tamanho. O empregado que a encomendou já lá não trabalha. Nove mil.', ask: [{ text: 'Aqui tem.', pay: 9000, go: 'leva' }, { text: 'Não tenho nove mil.', go: 'favor' }, { text: 'Vou pensar.' }] },
        favor: { text: 'O meu tecido veio no candongueiro vermelho, ali ao fundo do passeio, e as minhas costas já não são o que eram. Quatro rolos. Traz-mos, e a camisa é tua.', ask: [{ text: 'Vou buscá-los.', run: (m) => m.story.hire('tecido') }, { text: 'Prefiro pagar.', go: 'camisa' }] },
        anda: { text: 'Os rolos estão ao pé do candongueiro, encostados ao passeio. Cuidado com o branco.' },
        feito: { text: 'Quatro, e nem um sujo. Toma a camisa. Aperta o último botão, que lá dentro reparam nisso.', run: (m) => m.give('camisa', 'Tens uma camisa branca de empregado.'), ask: [{ text: 'Obrigado, mestre.' }] },
        leva: { text: 'Fica-te bem. Aperta o último botão, que lá dentro reparam nisso.', run: (m) => m.give('camisa', 'Tens uma camisa branca de empregado.'), ask: [{ text: 'Obrigado, mestre.' }] },
        fim: { text: 'Uma boa camisa abre mais portas do que uma chave.', ask: [{ text: 'Trabalha para o clube?', go: 'clube', once: true }, { text: 'Boa noite, mestre.' }] },
      } },
    { who: 'adao', reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Pilhas, rebuçados, cigarros. E conselhos, que são de graça.', ask: [{ text: 'Um maço de cigarros.', pay: 1500, go: 'levas', when: (m) => !m.has.has('cigarros'), run: (m) => m.give('cigarros') }, { text: 'Uma gazua, se houver.', pay: 6000, go: 'gazua', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Então dê-me um conselho.', go: 'conselho', once: true }, { text: 'Só estou a ver.' }] },
        levas: { text: 'O Januário, que guarda o beco do clube, também fuma destes. Quando os tem.', clue: 'O Adão, sobre o guarda do beco', ask: [{ text: 'E mais alguma coisa?', go: 'ola' }, { text: 'É tudo.' }] },
        gazua: { text: 'Isto não abre portas modernas. As do Dário são de cartão, e o cartão anda sempre perdido na cozinha.', clue: 'O Adão, sobre as portas do clube', ask: [{ text: 'E mais alguma coisa?', go: 'ola' }, { text: 'É tudo.' }] },
        conselho: { text: 'Quando a luz do clube falha, o Dário tranca-se no escritório até ela voltar. Tem medo do escuro, aquele tamanho todo.', clue: 'O Adão, sobre o medo do Dário', ask: [{ text: 'Bom conselho.' }, { text: 'E o que é que vende?', go: 'ola' }] },
      } },
    { who: 'zungueira', calls: true, start: 'ola',
      nodes: {
        ola: { text: 'Peixe fresco, meu filho! Leva um, que lá dentro cobram o dobro.', ask: [{ text: 'Um peixe grelhado.', pay: 1000, go: 'peixe', once: true }, { text: 'A senhora vê quem entra e quem sai?', go: 've', once: true }, { text: 'Fica para depois.' }] },
        ve: { text: 'Eu vejo tudo, e ninguém me vê a mim. Um peixe solta a língua.', ask: [{ text: 'Então venha o peixe.', pay: 1000, go: 'peixe', once: true }, { text: 'Fica para depois.' }] },
        peixe: { text: 'Ai, obrigada. Olha, o patrão daquela casa vai todas as noites à ponta do pontão, falar ao telefone. Sozinho. Nem o guarda-costas deixa chegar perto.', clue: 'A Dona Fátima, sobre o pontão', run: (m) => m.flag('sabe:pontao'), ask: [{ text: 'E como é que se entra ali?', go: 'entra', once: true }, { text: 'Estava bom, o peixe.' }] },
        entra: { text: 'Pela frente entra quem paga. Pelo beco entra quem trabalha. E pela praia, quem não quer ser visto.', clue: 'A Dona Fátima, sobre as entradas' },
      } },
    { who: 'motorista', calls: true, start: (m) => (m.done.has('sabe:disco') && !m.has.has('disco') && !m.done.has('musica') ? 'disco' : 'ola'),
      nodes: {
        ola: { text: 'Centro, praia, aeroporto! Ainda tem lugar! Vais ou ficas?', ask: [{ text: 'Fico. Levas muita gente do clube?', go: 'gente', once: true }, { text: 'O que é que trazes aí atrás?', go: 'carga', once: true }, { text: 'Hoje não.' }] },
        gente: { text: 'Levo os empregados para casa, às cinco da manhã. Contam-me tudo. O patrão deles vende uma coisa a cada convidado, e a todos diz que é a única.', clue: 'O Nelo, sobre o Dário', ask: [{ text: 'O que é que trazes aí atrás?', go: 'carga', once: true }, { text: 'Boa viagem.' }] },
        carga: { text: 'Tecidos do Mestre Joaquim, no outro carro. E uns discos que me emprestaram. Neste carro nunca falta música.', ask: [{ text: 'Boa viagem.' }] },
        disco: { text: 'O disco do Fernando? É meu há dois anos! Bom. Mil kwanzas, pela saudade.', ask: [{ text: 'Mil. Toma.', pay: 1000, go: 'leva' }, { text: 'O Fernando está à espera dele, e tu sabes.', go: 'vergonha' }, { text: 'Já volto.' }] },
        leva: { text: 'Trata-o bem. A terceira faixa faz chorar um homem.', run: (m) => m.give('disco', 'Tens o disco do DJ.') },
        vergonha: { text: 'Pronto, pronto. Leva-o. E diz-lhe que eu ia devolver.', run: (m) => m.give('disco', 'Tens o disco do DJ.') },
      } },
    { who: 'alda', start: (m) => {
        if (m.done.has('chamado')) return 'chamado';
        if (m.story.act === 0) return m.has.has('camisa') && m.has.has('bilhete') ? 'contrata' : m.story.spoke('alda') ? 'volta' : 'ola';
        if (m.story.job?.d.id === 'gelo') return 'anda';
        if (!m.done.has('trabalho:gelo')) return 'gelo';
        if (m.story.act === 3) return !m.free.has('Pontão privado') && !hasCase(m) ? 'lancha' : hasCase(m) && ready(m) ? 'cheia' : 'ocupada';
        return 'ocupada';
      },
      nodes: {
        ola: { text: 'Estou ao telefone. Se vens pela vaga, preciso de alguém com camisa branca e com referências. Tu não tens nem uma coisa nem outra.', clue: 'A Dona Alda, sobre a vaga', ask: [{ text: 'E se eu voltar com as duas?', go: 'volta2' }, { text: 'Pago dez mil pela vaga.', pay: 10000, go: 'paga', when: (m) => m.has.has('camisa') }, { text: 'Desculpe.' }] },
        volta2: { text: 'Se voltares com as duas, começas hoje. A casa está a encher.' },
        volta: { text: 'Outra vez? Camisa branca, e alguém que fale por ti. Não é assim tão difícil.', ask: [{ text: 'Pago dez mil pela vaga.', pay: 10000, go: 'paga', when: (m) => m.has.has('camisa') }, { text: 'Estou a tratar disso.' }] },
        paga: { text: 'Hoje até aceitava o diabo, se trouxesse bandeja. Entra pelo beco, e não me faças arrepender.', run: (m) => m.wear('empregado'), ask: [{ text: 'Não vai arrepender-se.' }] },
        contrata: { text: 'Letra da Guida, camisa do Joaquim. Chega-me. Entra pelo beco e vem ter comigo à cozinha. Lá dentro, não ouves, não vês, e não falas.', run: (m) => { m.wear('empregado'); }, ask: [{ text: 'Nem um pio.' }] },
        gelo: { text: 'Já não era sem tempo. O gelo está no beco, a derreter. Quatro caixas para a arca, ao fundo da cozinha. Depois vais para a sala.', ask: [{ text: 'Vou já.', run: (m) => m.story.hire('gelo') }, { text: 'E o patrão, quando chega?', go: 'patrao', once: true }] },
        patrao: { text: 'O senhor Dário vem quando eu lhe disser que a casa está cheia. E o gelo não anda sozinho.', clue: 'A Dona Alda, sobre a hora do Dário', ask: [{ text: 'Vou ao gelo.', run: (m) => m.story.hire('gelo') }] },
        anda: { text: 'As caixas estão à porta de serviço, no beco. A arca é a porta de ferro, ao fundo.' },
        ocupada: { text: 'Agora não. O Abílio, ao balcão, diz-te o que há para levar.', ask: [{ text: 'E o senhor Dário, vem hoje?', go: 'vem', once: true }, { text: 'Está bem, Dona Alda.' }] },
        vem: { text: 'Vem quando a casa estiver cheia e tudo no sítio. O gin dele, o copo dele, a mesa dele. Se faltar alguma coisa, sobra para mim.', clue: 'A Dona Alda, sobre os hábitos do Dário' },
        lancha: { text: 'Tu, chega cá. Vem um senhor ao pontão, de lancha. Leva-lhe um copo de água, e não lhe faças perguntas. Ele é que as faz.', clue: 'A Dona Alda, sobre o homem da lancha', run: (m) => { m.free.add('Pontão privado'); m.goals(); }, ask: [{ text: 'Vou já.' }] },
        cheia: { text: 'A casa está a rebentar, e ele nada. O que é que achas, ligo-lhe?', ask: [{ text: 'Ligue. A sala já perguntou por ele.', go: 'liga' }, { text: 'Dê-me mais uns minutos.' }] },
        liga: { text: 'Senhor Dário? Está tudo cheio. Só falta o senhor. Pronto. Está cá em cinco minutos. Compõe essa camisa!', run: (m) => m.flag('chamado') },
        chamado: { text: 'Ele já cá está, ou quase. Sorri, e não fales se ele não falar.' },
      } },
    { who: 'barman', when: staff, start: (m) => (m.story.job?.d.id === 'sala' ? 'anda' : !m.done.has('trabalho:gelo') ? 'cedo' : m.done.has('trabalho:sala') ? 'depois' : 'ola'),
      nodes: {
        cedo: { text: 'És o novo? Fala primeiro com a Alda. Se ela te vê parado, despede-nos aos dois.' },
        ola: { text: 'Até que enfim, um par de mãos. Oito pedidos para a sala e para a pista. O que te derem de gorjeta é teu.', ask: [{ text: 'Passa para cá a bandeja.', run: (m) => m.story.hire('sala') }, { text: 'E o copo do patrão, qual é?', go: 'copo', once: true }, { text: 'Já venho.' }] },
        copo: { text: 'Está sempre no VIP, à espera dele. Se alguém o lava com o detergente errado, há gritos. Não lhe toques.', clue: 'O Abílio, sobre o copo do Dário', ask: [{ text: 'Passa para cá a bandeja.', run: (m) => m.story.hire('sala') }, { text: 'Não lhe toco.' }] },
        anda: { text: 'As bebidas estão nesta ponta do balcão. Vai, que a sala já está a olhar para nós.' },
        depois: { text: 'Bom trabalho. Se quiseres mais, há sempre copos para levar.', ask: [{ text: 'E o copo do patrão, qual é?', go: 'copo', once: true }, { text: 'Dá-me mais uma volta.', when: (m) => !m.story.job, run: (m) => m.story.hire('sala') }, { text: 'O que é que há no escritório?', go: 'escritorio', once: true }, { text: 'Agora descanso.' }] },
        escritorio: { text: 'Papéis e um cofre. Mudou o código esta semana, e mandou escrever na cozinha uma coisa que só ele percebe. Ou ninguém.', clue: 'O Abílio, sobre o cofre' },
      } },
    { who: 'dj', start: (m) => (m.has.has('disco') ? 'entrega' : m.done.has('musica') ? 'pronto' : 'ola'),
      nodes: {
        ola: { text: 'Pedidos só à meia-noite. A não ser que tragas o disco do patrão.', ask: [{ text: 'Que disco?', go: 'disco' }, { text: 'Como é que se chama a música do patrão?', go: 'faixa', once: true, when: (m) => m.done.has('agenda') }, { text: 'Fica para a próxima.' }] },
        disco: { text: 'O dele. Quando toca a terceira faixa, ele larga tudo e vem ao microfone fazer discurso. Emprestei-o ao Nelo, do táxi. Há dois anos.', clue: 'O DJ, sobre a música do Dário', run: (m) => m.flag('sabe:disco'), ask: [{ text: 'Vou ver se o encontro.' }] },
        entrega: { text: 'Não acredito! Meu irmão, quando quiseres que ele suba a este palco, é só dizeres.', run: (m) => { m.has.delete('disco'); m.flag('musica'); }, ask: [{ text: 'Eu digo-te quando.' }] },
        faixa: { text: ['A terceira? «Maré cheia». Toda a gente pensa que é sobre o mar. É sobre uma dívida.', 'A terceira? «Lua nova». Ele chora sempre no refrão. Depois despede alguém.', 'A terceira? «Vento sul». Foi o pai dele que a escreveu. Ou foi o que ele me disse.', 'A terceira? «Areia quente». Dançou-a no casamento. Num dos três.'], clue: 'O DJ, sobre a terceira faixa' },
        pronto: { text: 'O disco está no prato. É só dizeres.', ask: [{ text: 'Como é que se chama a terceira faixa?', go: 'faixa', once: true, when: (m) => m.done.has('agenda') }, { text: 'Agora. Põe a música dele.', when: (m) => m.story.last && m.target.alive && m.done.has('chegou'), go: 'toca' }, { text: 'Ainda não.' }] },
        toca: { text: 'Senhoras e senhores, a faixa três!', run: (m) => { m.flag('tocou'); m.lure('palco'); } },
      } },
    { who: 'estafeta', when: (m) => !m.done.has('lancha:zangado'), start: (m) => (hasCase(m) ? 'fim' : m.done.has('lancha:erro') ? 'outra' : 'ola'),
      nodes: {
        ola: { text: 'Boa noite. Como é que está a maré?', ask: FAIXAS.map((t) => ({ text: `${t}.`, go: (m: Mission) => (song(m) === t ? 'certo' : 'errado') })) },
        outra: { text: 'Vou perguntar mais uma vez. Como é que está a maré?', ask: FAIXAS.map((t) => ({ text: `${t}.`, go: (m: Mission) => (song(m) === t ? 'certo' : 'errado') })) },
        certo: { text: 'Assim gosto. Pensei que era mais velho, senhor Dário. Aqui está. O Moreira manda dizer que para a próxima vai o dobro. E que o ouro desta vez não larga tinta.', clue: 'O homem da lancha, sobre o Moreira', run: (m) => m.give('mala', 'Tens a mala do homem da lancha.'), ask: [{ text: 'Diga-lhe que está entregue.' }] },
        errado: { text: 'Não era isso que eu estava à espera de ouvir.', run: (m) => { if (m.done.has('lancha:erro')) { m.flag('lancha:zangado'); m.note('Já não te diz mais nada. A mala está atrás dele.', 5); } else m.flag('lancha:erro'); }, ask: [{ text: 'Deixe-me pensar melhor.' }] },
        fim: { text: 'Já cá não estou. E o senhor nunca me viu.' },
      } },
    { who: 'servico', start: 'ola', when: (m) => m.welcome,
      nodes: {
        ola: { text: 'Aqui no beco só pára quem fuma ou quem descarrega. Tu fazes o quê?', ask: [{ text: 'Trouxe-te cigarros.', when: (m) => m.has.has('cigarros'), go: 'fuma' }, { text: 'Cinco mil, e vais ver o mar.', pay: 5000, go: 'mar' }, { text: 'Descarrego.' }] },
        fuma: { text: 'És um amigo. Vou fumar ali para a praia, que aqui a Alda vê tudo. Se perguntarem, fui à casa de banho.', run: (m) => { m.has.delete('cigarros'); m.goesOut('servico'); } },
        mar: { text: 'O mar está bonito a esta hora, não está? Volto quando o dinheiro acabar.', run: (m) => m.goesOut('servico') },
      } },
  ],
  jobs: [
    { id: 'quiosque', kind: 'serve', n: 7, pay: 7000, wait: 48, reach: 1.6, drinks: [{ name: 'cerveja', at: [-21.4, -46.0] }, { name: 'gasosa', at: [-20.3, -46.0] }, { name: 'café', at: [-19.2, -46.0] }],
      seats: [{ at: [-16.9, -45.7], who: 'quiosque1' }, { at: [-14.5, -45.8], who: 'quiosque2' }, { at: [-24.3, -45.7], who: 'quiosque3' }],
      hear: [{ after: 3, who: 'Cliente', voice: 't1', text: 'A Alda despediu dois de uma vez. Um partiu um copo, e o outro riu-se.', clue: 'Conversa no quiosque, sobre a Dona Alda' }, { after: 5, who: 'Cliente', voice: 't2', text: 'Dizem que o cofre do Dário muda de número todas as semanas. Ele próprio já ficou à porta dele, a fazer contas nos dedos.', clue: 'Conversa no quiosque, sobre o cofre' }] },
    { id: 'tecido', kind: 'haul', from: [-33.6, -44.7], to: [-39.4, -46.0], n: 4, pay: 0, what: 'rolos', model: 'saco', size: 0.8 },
    { id: 'gelo', kind: 'haul', from: [-29.2, -20.4], to: [-22.8, -23.3], n: 4, pay: 2000, what: 'caixas' },
    { id: 'sala', kind: 'serve', n: 8, pay: 6000, wait: 60, reach: 1.75, drinks: [{ name: 'gin', at: [-17.9, 3.4] }, { name: 'sumo', at: [-16.9, 3.4] }, { name: 'cerveja', at: [-15.9, 3.4] }],
      seats: [{ at: [1.6, -7.6], who: 'pe1' }, { at: [-9.8, -7.2], who: 'pe2' }, { at: [8.2, -19.6], who: 'sala3' }, { at: [13.4, -19.0], who: 'sala1' }],
      hear: [{ after: 2, who: 'Convidada', voice: 'f1', text: 'A casa faz anos hoje. Quantos? Está à porta, em letras maiores do que eu.', clue: 'Conversa na sala, sobre o aniversário' }, { after: 5, who: 'Convidado', voice: 't2', text: 'Aquela mesa do canto tem uma placa com o nome dele. Ninguém se senta lá, nem quando ele não vem.', clue: 'Conversa na sala, sobre a mesa do Dário' }, { after: 7, who: 'Convidado', voice: 't1', text: 'No ano passado ficou sem luz a meio do discurso. Foi a correr para o escritório e só saiu de manhã.', clue: 'Conversa na pista, sobre o Dário e a luz' }] },
  ],
  places: [
    { name: 'Quiosque da Tia Guida', at: [-19.5, -45.4], icon: 'bar' }, { name: 'Alfaiate', at: [-39, -45.4], icon: 'roupa' }, { name: 'Loja do Adão', at: [33.6, -45.2], icon: 'loja' }, { name: 'Peixe da Dona Fátima', at: [6.2, -46.4], icon: 'pessoa' }, { name: 'Táxi do Nelo', at: [17.5, -43], icon: 'pessoa' }, { name: 'Dona Alda', at: [-28.4, -28.4], icon: 'pessoa' },
    { name: 'Balcão', at: [-20, 3.4], icon: 'bar' }, { name: 'Palco', at: [-5, 12], icon: 'pessoa' }, { name: 'Arca da cozinha', at: [-23, -23.4], icon: 'porta' }, { name: 'Vestiário', at: [-6.9, -23.4], icon: 'roupa' }, { name: 'Pontão', at: [14, 47], icon: 'barco', after: 'sabe:pontao' },
  ],
};
