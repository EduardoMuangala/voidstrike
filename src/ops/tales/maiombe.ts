import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], suit = 'cliente'): Person => ({ id, role: 'civil', model, suit, voice, safe, size: model.startsWith('convidada') || model === 'cozinheira' ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })] });
/** The middle of the river, from west to east. */
const RIVER = [[-90, 3], [-62, -5], [-36, -16], [-12, -13], [12, -7], [34, -12], [56, -24], [92, -31]];
/** On the bank where the studio is? */
const over = (m: Mission) => { const { x, z } = m.where, i = Math.max(0, Math.min(RIVER.length - 2, RIVER.findIndex((p) => p[0] > x) - 1)), [a, b] = [RIVER[i], RIVER[i + 1]], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return z > a[1] + (b[1] - a[1]) * k + 5.5; };
const worker = (m: Mission) => m.suit !== 'mato';
const ready = (m: Mission) => m.has.has('veneno') || m.dosed || m.done.has('sabe:pontao') || m.done.has('sabe:cunha') || m.done.has('sabe:calcos');

/** The forest: a village that needs help, a river to get across, a day of work on a film that never ends, and a man who comes when the big scene is ready. */
export const MAIOMBE: Tale = {
  money: 2500,
  quiet: true,
  brief: [
    'Baltazar Moreira está há três anos a rodar um filme que ninguém viu. O filme é a desculpa: na oficina de cenários fazem-se as cópias da Máscara da Palanca, que saem da floresta dentro de troncos ocos.',
    'O estúdio fica depois do rio, e só lá entra quem tem crachá da equipa. O Moreira vai e vem pela água. Só aparece quando há uma cena grande para filmar.',
    'Antes do rio há uma aldeia que o conhece bem. Ajuda quem lá vive, atravessa, trabalha um dia nas filmagens e descobre o que ele esconde. O caderno das cópias está no cofre de casa dele.',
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
    { id: 'arlindo', role: 'civil', model: 'convidado', suit: 'loja', voice: 't2', name: 'Senhor Arlindo', safe: [20.6, -71.4], stops: [f(21.63, -71.15, { face: 0.244, act: 'cross', wait: 40 })] },
    { id: 'zefa', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', name: 'Mãe Zefa', size: 0.93, safe: [43.2, -66.2], stops: [f(41.1, -63.6, { face: -0.9, act: 'work', wait: 34 }), f(39.2, -64.8, { face: -1.4, act: 'work', wait: 16 })] },
    { id: 'simao', role: 'civil', model: 'jardineiro', suit: 'pescador', voice: 't1', name: 'Velho Simão', safe: [41, -56.4], stops: [f(38.7, -57.9, { face: -2.06, act: 'back', wait: 40 }), f(37.4, -56.0, { face: -1.2, act: 'work', wait: 18 })] },
    { id: 'joana', role: 'civil', model: 'convidada2', suit: 'mercado', voice: 'f3', name: 'Joana', size: 0.94, safe: [33.4, -52.6], stops: [f(33.0, -56.1, { face: S, act: 'cross', wait: 30 }), f(27.6, -65.4, { face: 2.8, act: 'work', wait: 20 })] },
    { ...seat('firmino', 'operario', 't2', 28.37, -68.96, 27.8, -69.2, [27, -70], 'capataz'), name: 'Firmino' },
    seat('cantina1', 'operario2', 't1', 29.90, -68.43, 30.4, -68.8, [33, -71]), seat('cantina2', 'jardineiro', 't2', 33.97, -68.96, 33.4, -69.2, [33, -71]),
    { id: 'fruteira', role: 'civil', model: 'empregada', suit: 'mercado', voice: 'f3', size: 0.92, safe: [24, -62], stops: [f(23.8, -59.9, { face: 0.17, act: 'work', wait: 70, say: 'Os papagaios já não acordam a aldeia. Foram todos para o filme, do outro lado do rio.' })] },
    { id: 'fogo1', role: 'civil', model: 'jardineiro', suit: 'cliente', voice: 't1', safe: [36, -62], stops: [f(35.4, -58.7, { face: -2.2, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'aldeia1', role: 'civil', model: 'cozinheira', suit: 'cliente', voice: 'f1', size: 0.93, safe: [20, -64], stops: [f(18.6, -63.6, { wait: 4 }), f(30.0, -62.4, { face: N, act: 'back', wait: 12 }), f(38.6, -61.8, { face: W, act: 'talk', wait: 14 }), f(25.6, -64.6, { wait: 3 })] },
    { id: 'come1', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't1', safe: [18.4, 11.0], stops: [f(1.9, 14.6, { face: W, act: 'sit', wait: 999 })] },
    { id: 'come2', role: 'civil', model: 'operario2', suit: 'trabalhador', voice: 't2', safe: [18.4, 12.0], stops: [f(7.1, 14.4, { face: E, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'carrega1', role: 'civil', model: 'operario', suit: 'trabalhador', voice: 't2', safe: [20.6, 11.4], stops: [f(-12.4, 11.4, { face: S, act: 'carry', wait: 6 }), f(-24.6, 31.2, { face: 0.6, act: 'work', wait: 16 }), f(-9.0, 23.8, { face: 2.8, act: 'back', wait: 6 })] },
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    for (const id of ['moreira', 'rocha']) p(id).from = 3;
    Object.assign(p('capataz'), { name: 'Mestre Rui' });
    Object.assign(p('cozinheira'), { name: 'Dona Lina' });
    Object.assign(p('lenhador'), { name: 'Bernardo' });
    Object.assign(p('serrador'), { name: 'Paulino' });
    p('capataz').stops = [f(-24.0, 29.6, { face: 2.6, act: 'read', wait: 40 }), f(-18.4, 17.2, { face: 2.4, act: 'back', wait: 14 })];
    p('lenhador').stops = [f(45.6, 55.6, { face: -0.6, act: 'work', wait: 40 }), f(36.4, 49.6, { face: 0.4, act: 'back', wait: 20 })];
    delete (p('cozinheira').stops[0] as { say?: string }).say;
    d.checks![0].card = 'ficha';
    d.checks![0].warn = 'Na ponte pedem o crachá da equipa e revistam quem passa. Com armas não vais: esconde-as com B, manda-as à frente, ou atravessa noutro sítio (M).';
    d.items.push({ id: 'pena', model: 'chave', at: [20.4, 5.2], turn: 0.4, label: 'Apanhar o que brilha no chão', name: 'Anilha de uma ave', look: 'Uma anilha de metal, com umas letras: «Papagaio 1, cena final». Quantos serão os outros?' });
    d.uses.push({ id: 'oco', at: [-25.3, 11.3], y: 2.7, reach: 2.4, label: 'Filmar o tronco oco', hold: 1.8, plain: true, once: true, mark: 'Camião carregado', run: (m) => m.note('Lá dentro, deitada em palha, uma máscara de ouro. Falso. Um tronco que não pesa o que devia.') });
    d.uses.push({ id: 'chamar', at: [9.25, 41.2], y: 3.2, label: 'Chamar o Moreira pelo rádio', hold: 1, plain: true, once: true, mark: 'Rádio do Moreira', when: (m) => m.done.has('cofre') && ready(m) && !m.done.has('chamado'), run: (m) => { m.flag('chamado'); m.read('Rádio', '«A cena grande está pronta? Não toquem em nada! Quem diz «ação» sou eu. Estou aí num instante.»'); } });
    for (const w of d.ways) if (w.title === 'A cena grande') w.steps.unshift({ text: 'Fala com quem montou a árvore grande', done: (m) => m.done.has('sabe:cunha'), at: 'lenhador' });
  },
  acts: [
    { title: 'A aldeia', about: 'O estúdio só deixa entrar quem tem crachá da equipa. Na aldeia há quem precise de ajuda, e quem tenha um.',
      open: [{ who: 'Controlo', text: 'O Moreira não está no estúdio. Vai e vem pelo rio, quando lhe convém.', s: 5 }, { who: 'Controlo', text: 'Antes do rio há uma aldeia. Sem crachá da equipa, a ponte está fechada para ti.', s: 5 }],
      tasks: [
        { id: 'fala', text: 'Fala com as pessoas da aldeia', at: 'bia', done: (m) => ['bia', 'arlindo', 'zefa', 'simao', 'joana', 'firmino'].filter((w) => m.story.spoke(w)).length >= 2 || over(m), hints: ['Numa aldeia pequena, quem tem uma cantina sabe os nomes de toda a gente.', 'Há uma mulher que passa o dia à porta, de braços cruzados, a olhar para o rio.'] },
        { id: 'ficha', text: 'Arranja maneira de passar por alguém da equipa', at: 'joana', done: (m) => m.has.has('ficha') || over(m), hints: ['Um crachá tem sempre um dono. Alguns já não voltam para o usar.', 'Quem tem um filho doente não quer dinheiro. Quer outra coisa.', 'O que se perde ao jogo aparece sempre à venda numa loja.'] },
        { id: 'remedio', text: 'Arranja o remédio para o filho da Joana', extra: true, when: (m) => m.done.has('joana:pede') && !m.has.has('ficha'), at: 'zefa', done: (m) => m.has.has('remedio') || m.done.has('joana:curado'), hints: ['A Mãe Zefa sabe curar. Mas as pernas dela já não vão ao mato.'] },
        { id: 'passa', text: 'Passa para o outro lado do rio', at: [-36, -27.4], done: over, hints: ['Na ponte olham para o crachá e apalpam os bolsos. Não olham para as canoas.', 'Um rio tem sempre um sítio onde se atravessa a pé. E árvores que caem.'] },
      ] },
    { title: 'Silêncio, vamos filmar', about: 'Trabalha, come com a equipa e descobre o que traz o Moreira ao estúdio.',
      open: [{ who: 'Controlo', text: 'Estás do lado de lá. Não olhes para as armas dos seguranças. Trabalha, como os outros.', s: 5 }],
      tasks: [
        { id: 'nome', text: 'Dá o nome ao chefe da equipa', at: 'capataz', done: (m) => m.done.has('trabalho:latas'), hints: ['Quem anda com um papel na mão, no meio de quem anda com um martelo, é quem manda.'] },
        { id: 'almoco', text: 'Ajuda na cozinha', at: 'cozinheira', when: (m) => m.done.has('trabalho:latas'), done: (m) => m.done.has('trabalho:almoco'), hints: ['Uma equipa só fala de boca cheia. Alguém lhes leva o almoço.'] },
        { id: 'sabe', text: 'Descobre o que traz o Moreira ao estúdio', at: 'lenhador', done: (m) => m.done.has('sabe:arvore'), hints: ['O Moreira não vem pelas pessoas. Vem pelo que se pode filmar uma vez só.', 'Há um homem sozinho, na clareira, ao pé de uma árvore que levou três meses a construir.'] },
      ] },
    { title: 'O que a floresta esconde', about: 'Filma o que vai dentro dos troncos, abre o cofre e chama o Moreira pelo rádio da casa dele.',
      open: [{ who: 'Controlo', text: 'Há mais do que cenários naquele camião. Filma-o de perto.', s: 4.5 }, { who: 'Controlo', text: 'E na casa dele há um rádio. Serve para falar, e serve para chamar.', s: 4.5 }],
      tasks: [
        { id: 'prova', text: 'Filma o que levam dentro dos troncos', at: 'oco', done: (m) => m.done.has('oco'), hints: ['Um camião cheio de troncos que não verga as molas está a mentir.'] },
        { id: 'casa', text: 'Entra na casa do Moreira', at: [14.8, 44.0], done: (m) => m.zone.name === 'Casa do produtor' || m.done.has('cofre'), hints: ['A porta da frente tem um guarda. A de trás tem uma cozinheira que lá vai todas as noites.', 'Uma chave que cheira a cebola abre uma porta que cheira a charuto.'] },
        { id: 'cofre', text: 'Abre o cofre do Moreira', at: 'cofre', done: (m) => m.done.has('cofre'), hints: ['Três árvores gigantes têm uma cena marcada ao peito. Ele pô-las pela ordem do filme.', 'O último número canta quando amanhece. Mas dentro de uma jaula.', 'O plano das filmagens, na cantina, foi escrito por alguém com má memória.'] },
        { id: 'plano', text: 'Descobre um sítio onde o Moreira fique à tua mercê', at: [-40, 30], done: ready, hints: ['Troncos presos por calços podres. Uma árvore presa por uma cunha. Um copo que ninguém lava.', 'Os guardas da ronda avisam-se uns aos outros do perigo. Ouve-os.'] },
        { id: 'chama', text: 'Chama o Moreira', at: 'chamar', when: (m) => m.done.has('cofre') && ready(m), done: (m) => m.done.has('chamado'), hints: ['Ele deixa tudo por uma cena que só se filma uma vez. Alguém que lho diga.'] },
      ] },
    { title: 'Ação', about: 'O Moreira vem de lancha com o Rocha. Varanda, aves, árvore, troncos, pontão: ele faz sempre a mesma volta.',
      set: (m, again) => m.comes(['moreira', 'rocha'], again),
      open: [{ who: 'Controlo', text: 'Já ouço o motor no rio. Chapéu de palha, e o Rocha atrás dele.', s: 4.5 }, { who: 'Controlo', text: 'Deixa-o fazer a volta do costume. Só tens de estar num dos sítios antes dele.', s: 4.5 }],
      tasks: [{ id: 'chega', text: 'Espera que o Moreira desembarque', done: (m) => m.done.has('chegou') }] },
  ],
  talks: [
    { who: 'bia', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'cantina' ? 'anda' : m.done.has('trabalho:cantina') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Entra, entra. Caras novas pagam o mesmo que as velhas.', ask: [{ text: 'Procuro trabalho no filme.', go: 'camp', once: true }, { text: 'Precisa de alguém para servir?', go: 'trabalho' }, { text: 'Uma cerveja.', pay: 400, go: 'cerveja', once: true }, { text: 'Só vim ver quem cá está.' }] },
        cerveja: { text: 'Fresquinha não está. Gerador, aqui, só do outro lado do rio.', ask: [{ text: 'E trabalho, do outro lado?', go: 'camp', once: true }, { text: 'Precisa de alguém para servir?', go: 'trabalho' }, { text: 'Obrigado.' }] },
        camp: { text: 'Para esses, só com crachá. O Firmino, naquela mesa, é quem os distribui. E a Joana guarda o do marido, que se zangou com o produtor e foi para a cidade.', clue: 'A Dona Bia, sobre os crachás', ask: [{ text: 'O que lhe aconteceu?', go: 'marido', once: true }, { text: 'Precisa de alguém para servir?', go: 'trabalho' }, { text: 'Vou falar com eles.' }] },
        marido: { text: 'Trabalhou seis meses, e o produtor pagou-lhe com um autógrafo. Agora o miúdo está com febre, e ela não sai daquela porta.', ask: [{ text: 'E ninguém a ajuda?', go: 'zefa' }, { text: 'Lamento.' }] },
        zefa: { text: 'A Mãe Zefa ajudava, se ainda pudesse ir ao mato buscar as raízes. Sozinha já não vai.', clue: 'A Dona Bia, sobre a Mãe Zefa' },
        trabalho: { text: 'Preciso sempre. Sete pedidos, seis mil, e o que os clientes deixarem é teu.', ask: [{ text: 'Vamos a isso.', run: (m) => m.story.hire('cantina') }, { text: 'Hoje não.' }] },
        anda: { text: 'Está tudo no balcão. Vê bem qual é a mesa, que o Firmino não gosta de esperar.' },
        depois: { text: 'Tens boas mãos. Se fores ao outro lado, cuidado com o que comes. A Lina cozinha bem, mas o produtor não come da panela dos outros.', clue: 'A Dona Bia, sobre a cozinha do estúdio', ask: [{ text: 'O que é que ele bebe?', go: 'vinho', once: true }, { text: 'Quero servir mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('cantina') }, { text: 'Até logo, Dona Bia.' }] },
        vinho: { text: 'Vinho de palma, do meu. Vai um garrafão por semana. Senta-se na varanda e bebe sozinho, a ensaiar o discurso para quando ganhar um prémio.', clue: 'A Dona Bia, sobre o vinho do Moreira' },
      } },
    { who: 'firmino', start: (m) => (m.has.has('ficha') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Eu é que escolho quem atravessa a ponte. Tu, assim de repente, não me lembras ninguém.', ask: [{ text: 'E com doze mil, já lembro?', pay: 12000, go: 'compra' }, { text: 'O que é que é preciso?', go: 'precisa' }, { text: 'Engano meu.' }] },
        precisa: { text: 'Um crachá com número, e alguém que responda por ti. Ou doze mil, que respondem por toda a gente.', clue: 'O Firmino, sobre a entrada no estúdio' },
        compra: { text: 'Agora já me lembro! És o meu primo, o dos figurinos. Toma lá o crachá, primo. A roupa está aí nesse saco.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa de alguém da equipa.'); m.wear('trabalhador'); }, ask: [{ text: 'Cumprimentos à família.' }] },
        fim: { text: 'Na ponte mostras o crachá e ficas calado. No cinema mudo é que se está bem.' },
      } },
    { who: 'joana', start: (m) => (m.done.has('joana:curado') ? 'fim' : m.has.has('remedio') ? 'remedio' : m.done.has('joana:pede') ? 'espera' : 'ola'),
      nodes: {
        ola: { text: 'Se vens por causa do crachá do meu marido, já cá vieram dois. Não o vendo.', ask: [{ text: 'E se eu não quiser comprar?', go: 'filho' }, { text: 'Ofereço dez mil.', go: 'recusa', once: true }, { text: 'Desculpe.' }] },
        recusa: { text: 'Guarda o teu dinheiro. O produtor também me quis dar um autógrafo.', ask: [{ text: 'O que é que lhe faz falta?', go: 'filho' }, { text: 'Desculpe.' }] },
        filho: { text: 'O meu filho está a arder em febre há três noites. A Mãe Zefa conhece a raiz que cura isto. Mas quem é que lha vai buscar?', clue: 'A Joana, sobre o filho', run: (m) => m.flag('joana:pede'), ask: [{ text: 'Vou eu.' }] },
        espera: { text: 'Ele ainda não acordou hoje. Falaste com a Mãe Zefa?', ask: [{ text: 'Estou a tratar disso.' }] },
        remedio: { text: 'É isto? Deixa ver. Cheira ao que a minha avó fazia. Espera aqui.', run: (m) => { m.has.delete('remedio'); m.flag('joana:curado'); }, ask: [{ text: 'Eu espero.', go: 'chapa' }] },
        chapa: { text: 'Já bebeu. Já abriu os olhos. Toma o crachá, e a roupa dele. Se vires o produtor, diz-lhe que o autógrafo está a servir de base para o tacho.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa do marido da Joana.'); m.wear('trabalhador'); }, ask: [{ text: 'Eu digo-lhe.' }, { text: 'Quem é que mandava nele, lá?', go: 'manda', once: true }] },
        manda: { text: 'O Rui manda na equipa. No produtor, só manda o filme. Larga tudo quando lhe dizem que a cena grande está pronta.', clue: 'A Joana, sobre o Moreira', run: (m) => m.flag('sabe:arvore') },
        fim: { text: 'Ele pediu comida! Há três dias que não o ouvia pedir nada. Vai com cuidado.', ask: [{ text: 'Quem é que manda lá?', go: 'manda', once: true }, { text: 'Fico contente.' }] },
      } },
    { who: 'zefa', start: (m) => (m.story.job?.d.id === 'raizes' ? 'anda' : m.done.has('trabalho:raizes') && !m.done.has('zefa:feito') ? 'faz' : m.done.has('zefa:feito') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não estás doente. Tens é pressa. Para isso não faço remédio.', ask: [{ text: 'É para o filho da Joana.', go: 'raiz' }, { text: 'O que é que tem nesses frascos?', go: 'frascos', once: true }, { text: 'Tem razão.' }] },
        frascos: { text: 'O que cura, à direita. O que não cura, à esquerda. O produtor do outro lado do rio só me compra do lado esquerdo.', clue: 'A Mãe Zefa, sobre o Moreira', ask: [{ text: 'E para a febre do miúdo?', go: 'raiz' }, { text: 'Vou andando.' }] },
        raiz: { text: 'Cinco raízes amargas. Crescem à beira dos trilhos, para os lados do rio, onde a terra foi remexida. Traz-mas inteiras.', ask: [{ text: 'Vou buscá-las.', run: (m) => m.story.hire('raizes') }, { text: 'Agora não posso.' }] },
        anda: { text: 'Segue os trilhos, meu filho. A raiz boa está sempre onde alguém já passou.' },
        faz: { text: 'São estas. Água, fogo, e três palavras que não te digo. Pronto. Leva-lho quente.', run: (m) => { m.flag('zefa:feito'); m.give('remedio', 'Tens o remédio para o filho da Joana.'); }, ask: [{ text: 'Obrigado, Mãe Zefa.' }] },
        fim: { text: 'Quem ajuda esta aldeia nunca anda sozinho no mato. Lembra-te disso.', ask: [{ text: 'O que é que tem nesses frascos?', go: 'frascos', once: true }, { text: 'Obrigado, Mãe Zefa.' }] },
      } },
    { who: 'arlindo', calls: true, reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Compro, vendo e penhoro. Hoje há mais do que penhorei do que do que comprei.', ask: [{ text: 'Um crachá do filme, por acaso?', go: 'chapa', when: (m) => !m.has.has('ficha') }, { text: 'Uma garrafa de vinho.', pay: 2500, go: 'levas', when: (m) => !m.has.has('vinho'), run: (m) => m.give('vinho') }, { text: 'Uma gazua.', pay: 6000, go: 'levas', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Só estou a ver.' }] },
        levas: { text: 'Bom negócio. Mais alguma coisa?', ask: [{ text: 'Mostre lá o resto.', go: 'ola' }, { text: 'É tudo.' }] },
        chapa: { text: 'Um rapaz perdeu o dele ao jogo. Catorze mil. É caro porque não faço perguntas.', ask: [{ text: 'Levo-o.', pay: 14000, go: 'vendida' }, { text: 'É muito dinheiro.' }] },
        vendida: { text: 'E ofereço a roupa, que ficou aqui com ele. O número é o vinte e sete. Decora-o, que lá dentro perguntam.', run: (m) => { m.give('ficha', 'Tens o crachá e a roupa de alguém da equipa.'); m.wear('trabalhador'); }, ask: [{ text: 'Vinte e sete.' }] },
      } },
    { who: 'simao', start: (m) => (m.done.has('saco:enviado') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Pesquei quarenta anos neste rio. Agora só se ouve gritar «corta».', ask: [{ text: 'Há outro caminho para o outro lado?', go: 'caminho', once: true }, { text: 'Preciso de passar um saco para lá do rio.', go: 'saco', when: (m) => m.armed }, { text: 'O que é que sabe do Moreira?', go: 'moreira', once: true }, { text: 'Bom dia, mais velho.' }] },
        caminho: { text: 'Uma gigante caiu em cima do rio, a direito daqui para norte. Os macacos passam por ela. E mais para poente, com a água pelo joelho, passa um homem.', clue: 'O Velho Simão, sobre o rio', ask: [{ text: 'Preciso de passar um saco para lá do rio.', go: 'saco', when: (m) => m.armed }, { text: 'Obrigado.' }] },
        moreira: { text: 'Aquele homem tem medo de uma coisa: de que alguém lhe ouça as conversas. Por isso telefona sempre sozinho, na ponta do pontão. Nem o Rocha pode ouvir.', clue: 'O Velho Simão, sobre o pontão', run: (m) => m.flag('sabe:pontao'), ask: [{ text: 'Há outro caminho para o outro lado?', go: 'caminho', once: true }, { text: 'Bom saber.' }] },
        saco: { text: 'A mim ninguém me revista, sou velho demais para ser perigoso. Quatro mil, ou uma garrafa de vinho, e a canoa leva-o.', ask: [{ text: 'Quatro mil.', pay: 4000, go: 'leva', run: (m) => m.send([21.6, 1.2], 90, 'O saco com as armas está do outro lado, ao cimo do pontão.') }, { text: 'Vai o vinho.', when: (m) => m.has.has('vinho'), go: 'leva', run: (m) => { m.has.delete('vinho'); m.send([21.6, 1.2], 90, 'O saco com as armas está do outro lado, ao cimo do pontão.'); } }, { text: 'Vou pensar.' }] },
        leva: { text: 'Fica ao cimo do pontão, atrás do mato. E eu, se alguém perguntar, fui aos peixes.', run: (m) => m.flag('saco:enviado') },
        fim: { text: 'Está feito. Quando ouvires os papagaios calarem-se, baixa-te.' },
      } },
    { who: 'capataz', when: worker, start: (m) => (m.story.job?.d.id === 'latas' ? 'anda' : m.done.has('trabalho:latas') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Número?', ask: [{ text: 'Vinte e sete.', go: 'morto' }, { text: 'Esqueci-me.', go: 'esquece' }] },
        esquece: { text: 'Esqueceste-te. Lindo. Aqui todos se esquecem do número, menos no dia do pagamento.', ask: [{ text: 'O que é que há para fazer?', go: 'trabalho' }] },
        morto: { text: 'Vinte e sete? Esse não se tinha ido embora zangado? Bom. Mãos são mãos.', ask: [{ text: 'O que é que há para fazer?', go: 'trabalho' }] },
        trabalho: { text: 'As latas de tinta dourada, do contentor azul para a oficina de cenários. Cinco. E passa longe daqueles troncos lá de cima. Os calços estão podres, e o seguro não cobre.', clue: 'O Mestre Rui, sobre os troncos', run: (m) => m.flag('sabe:calcos'), ask: [{ text: 'Cinco latas. Vou já.', run: (m) => m.story.hire('latas') }] },
        anda: { text: 'As latas estão ao lado do contentor azul. Deixa-as aqui, à entrada da oficina.' },
        depois: { text: 'Trabalhas melhor do que falas. Vai comer. A Lina precisa sempre de quem leve os pratos.', ask: [{ text: 'E o produtor, quando vem?', go: 'patrao', once: true }, { text: 'Vou lá.' }] },
        patrao: { text: 'Quando lhe apetece. Ou quando há espetáculo.', ask: [{ text: 'Espetáculo?' }] },
      } },
    { who: 'cozinheira', when: worker, start: (m) => (m.story.job?.d.id === 'almoco' ? 'anda' : m.done.has('trabalho:almoco') ? 'depois' : m.done.has('trabalho:latas') ? 'ola' : 'cedo'),
      nodes: {
        cedo: { text: 'Comida só para quem trabalhou. Já falaste com o Rui, da oficina?' },
        ola: { text: 'Mais uma boca! Olha, tu tens pernas. Leva-me estes pratos, que a equipa não vem cá abaixo enquanto houver luz para filmar.', ask: [{ text: 'Passe para cá.', run: (m) => m.story.hire('almoco') }, { text: 'Já volto.' }] },
        anda: { text: 'Funje para um, peixe para outro. Se trocares, comem na mesma, mas falam mal de mim.' },
        depois: { text: 'Obrigada, que o produtor nunca agradece. Senta-te, homem.', ask: [{ text: 'É a senhora que lhe leva o jantar?', go: 'jantar', once: true }, { text: 'O que é que ele tem de tão valioso lá em cima?', go: 'cofre', once: true }, { text: 'Estava bom.' }] },
        jantar: { text: 'Todas as noites. Pela porta de trás, que a da frente é para as visitas. Penduro a chave ali na trave, para não me esquecer dela.', clue: 'A Dona Lina, sobre a casa do Moreira', ask: [{ text: 'O que é que ele tem de tão valioso lá em cima?', go: 'cofre', once: true }, { text: 'Faz bem.' }] },
        cofre: { text: 'Um cofre. Fica a fazer contas às cenas, a falar sozinho. «Primeiro esta, depois a outra, no fim a mais comprida.» Homem rico é homem triste.', clue: 'A Dona Lina, sobre o cofre' },
      } },
    { who: 'lenhador', when: worker, start: (m) => (m.done.has('sabe:cunha') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não fales alto. Ela ouve.', ask: [{ text: 'Quem?', go: 'arvore' }, { text: 'Desculpa.' }] },
        arvore: { text: 'Esta. Três meses de trabalho, duas toneladas de madeira oca e arame. Só falta tirar a cunha. Estou à espera que chamem o produtor pelo rádio, que ele não perde esta cena por nada.', clue: 'O Bernardo, sobre a árvore grande', run: (m) => { m.flag('sabe:arvore'); m.flag('sabe:cunha'); }, ask: [{ text: 'E onde é que ele fica, a ver?', go: 'onde' }, { text: 'Parece verdadeira.' }] },
        onde: { text: 'Mesmo à frente, para a fotografia. Já lhe disse que é perigoso. Ele riu-se.', clue: 'O Bernardo, sobre o sítio do Moreira' },
        fim: { text: 'Quando a cunha sair, vai com tudo para aquele lado. Reza para não estares lá.' },
      } },
    { who: 'serrador', when: worker, start: 'ola',
      nodes: {
        ola: { text: 'Fala alto, que a serra come-me os ouvidos há seis anos.', ask: [{ text: 'O que é que se faz aqui de noite?', go: 'noite', once: true }, { text: 'Nada, nada.' }] },
        noite: { text: 'De noite não se corta, enche-se. Há troncos que saem daqui ocos e chegam ao camião cheios. A mim dizem-me que é para a acústica.', clue: 'O Paulino, sobre os troncos ocos' },
      } },
  ],
  jobs: [
    { id: 'cantina', kind: 'serve', n: 7, pay: 6000, wait: 48, drinks: [{ name: 'cerveja', at: [28.0, -71.5] }, { name: 'gasosa', at: [29.9, -71.5] }, { name: 'café', at: [31.8, -71.5] }],
      seats: [{ at: [27.8, -69.2], who: 'firmino' }, { at: [30.4, -68.8], who: 'cantina1' }, { at: [33.4, -69.2], who: 'cantina2' }],
      hear: [{ after: 3, who: 'Cliente', voice: 't1', text: 'Ontem passaram três jaulas na canoa. Tapadas com uma lona. A lona sabia o texto do filme.', clue: 'Conversa na cantina, sobre as aves' }, { after: 5, who: 'Cliente', voice: 't2', text: 'O meu cunhado pintou quarenta caras de dourado, todas iguais. Diz que é para um baile de máscaras. Que baile?', clue: 'Conversa na cantina, sobre as máscaras' }] },
    { id: 'raizes', kind: 'gather', n: 5, what: 'raízes amargas', model: 'toro', size: 0.11, spots: [[10.4, -50.2], [5.4, -39.6], [-3.6, -56.8], [11.4, -35.2], [18.6, -60.6], [6.0, -29.4]] },
    { id: 'latas', kind: 'haul', from: [-13.2, 7.0], to: [-24.4, 31.6], n: 5, pay: 3000, what: 'latas de tinta', model: 'jerrican', size: 1 },
    { id: 'almoco', kind: 'serve', n: 7, pay: 2000, wait: 75, reach: 1.5, drinks: [{ name: 'funje', at: [9.2, 17.2] }, { name: 'feijão', at: [10.6, 17.7] }, { name: 'peixe seco', at: [12.0, 17.2] }],
      seats: [{ at: [2.8, 14.8], who: 'come1' }, { at: [6.2, 14.3], who: 'come2' }, { at: [24.2, 18.6] }, { at: [-17.6, 32.0], who: 'serrador' }],
      hear: [{ after: 2, who: 'Alguém da equipa', voice: 't2', text: 'Quando a cena grande estiver pronta, é avisar pelo rádio lá de casa. Ele larga tudo e vem dizer «ação».', clue: 'Conversa ao almoço, sobre a cena grande' }, { after: 4, who: 'Alguém da equipa', voice: 't1', text: 'Vem sempre pelo rio, e encosta sozinho ao pontão. O Rocha só aparece depois.', clue: 'Conversa ao almoço, sobre a chegada do Moreira' }, { after: 6, who: 'Alguém da equipa', voice: 't2', text: 'Quantos papagaios há nas jaulas? Conta-os tu, que ele conta-os todas as manhãs.', clue: 'Conversa ao almoço, sobre os papagaios' }] },
  ],
  places: [
    { name: 'Cantina da Dona Bia', at: [31, -69], icon: 'bar' }, { name: 'Loja do Arlindo', at: [21.8, -68.6], icon: 'loja' }, { name: 'Mãe Zefa', at: [41.8, -65], icon: 'pessoa' }, { name: 'Casa do Simão', at: [40.4, -57], icon: 'barco' }, { name: 'Casa da Joana', at: [33.4, -54], icon: 'casa' },
    { name: 'Oficina de cenários', at: [-22, 31], icon: 'trabalho' }, { name: 'Cozinha', at: [9, 16], icon: 'bar' }, { name: 'Árvore grande', at: [44, 58], icon: 'pessoa', after: 'sabe:arvore' }, { name: 'Troncos soltos', at: [-40.4, 30], icon: 'escada', after: 'sabe:calcos' }, { name: 'Pontão', at: [24, -7], icon: 'barco', after: 'sabe:pontao' }, { name: 'Rádio', at: [9.3, 41], icon: 'casa', after: 'sabe:arvore' },
  ],
};
