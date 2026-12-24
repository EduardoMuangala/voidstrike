import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
const seat = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, safe: [number, number], suit = 'cliente'): Person => ({ id, role: 'civil', model, suit, voice, safe, size: /convidada|cozinheira|empregada/.test(model) ? 0.94 : 1, stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })] });
/** On his land? */
const farm = (m: Mission) => m.where.x > -42 && m.where.x < 60 && m.where.z > -43.6 && m.where.z < 50;
const past = (m: Mission) => m.where.x < 86;
const ready = (m: Mission) => m.has.has('veneno') || m.dosed || m.done.has('bomba') || m.done.has('sabe:miradouro') || m.done.has('sabe:piscina');

/** The mountain: a village with a dry petrol pump, a closed road, a house that wakes up, and a collector with a visitor. */
export const HUILA: Tale = {
  money: 3000,
  brief: [
    'Ivo Sarmento é o VIP de quem todos falam e que ninguém vê. Colecionador, vive na maior casa da serra, à beira de um abismo de trezentos metros. A Máscara da Palanca, a verdadeira, está com ele. Hoje há leilão privado.',
    'Começas lá em baixo, numa aldeia à beira da estrada, com um jipe sem gasolina. Há um bar, uma loja, uma oficina, e gente que sobe à casa do VIP todas as semanas. Ouve-os antes de subires.',
    'No cofre do escritório está o contrato que juntou o Dário, o Moreira e o Pimenta na mesma lista. Traz esse contrato. E se ouvires o VIP com a visita da cidade, ficas a saber quem o assinou. Depois disso, a decisão é tua.',
  ],
  life: { out: [-6.4, 18.6] },
  people: [
    { id: 'lucas', role: 'civil', model: 'jardineiro', suit: 'bar', voice: 't1', name: 'Velho Lucas', safe: [286.2, 40.6], stops: [f(284.09, 40.27, { face: 2.871, act: 'work', wait: 30 }), f(285.6, 40.7, { face: 2.871, act: 'work', wait: 12 })] },
    { id: 'marta', role: 'civil', model: 'empregada', suit: 'loja', voice: 'f2', name: 'Dona Marta', size: 0.95, safe: [294.2, 42.0], stops: [f(294.61, 41.94, { face: 2.871, act: 'work', wait: 40 }), f(296.2, 37.6, { face: 2.6, act: 'back', wait: 14 })] },
    { id: 'zeca', role: 'civil', model: 'operario2', suit: 'oficina', voice: 't2', name: 'Mestre Zeca', safe: [296.4, 11.0], stops: [f(295.55, 11.3, { face: 2.871, act: 'work', wait: 26 }), f(295.3, 15.1, { face: -0.27, act: 'back', wait: 18 })] },
    seat('bar_a', 'operario', 't2', 286.87, 37.11, 287.35, 37.49, [282, 39]), seat('bar_b', 'convidado', 't1', 285.53, 36.19, 284.95, 36.41, [282, 39]), seat('bar_c', 'operario2', 't2', 281.47, 35.61, 281.95, 35.99, [282, 39]),
    { id: 'viz1', role: 'civil', model: 'cozinheira', suit: 'mercado', voice: 'f1', size: 0.93, safe: [304, 14], stops: [f(292.6, 35.6, { face: E, act: 'work', wait: 26, say: 'A água do poço é boa. A da casa do VIP vem numa camioneta, com segurança e tudo.' }), f(303.7, 17.6, { face: N, act: 'back', wait: 16 })] },
    { id: 'viz2', role: 'civil', model: 'convidada2', suit: 'mercado', voice: 'f3', size: 0.94, safe: [306, 41], stops: [f(306.4, 39.4, { face: S, act: 'cross', wait: 30 }), f(299.0, 37.0, { face: 2.8, act: 'talk', wait: 14 })] },
    { id: 'viz3', role: 'civil', model: 'jardineiro', suit: 'pastor', voice: 't1', safe: [312, 37], stops: [f(311.6, 36.8, { face: W, act: 'back', wait: 40, say: 'Os meus bois conhecem esta estrada melhor do que os condutores.' }), f(301.6, 33.6, { face: S, act: 'cross', wait: 14 })] },
    // the house, early in the morning
    { id: 'chefe', role: 'civil', model: 'convidado', suit: 'cliente', voice: 't1', name: 'O hóspede', from: 2, safe: [9.6, 25.2], stops: [f(9.4, 27.35, { face: N, act: 'sit', also: 'talk', wait: 999 })] },
    { id: 'senhora', role: 'civil', model: 'convidada', suit: 'cliente', voice: 'f3', size: 0.95, from: 2, safe: [-6, 25.0], stops: [f(11.55, 29.3, { face: E, act: 'sit', wait: 999 })] },
    { id: 'secretario', role: 'civil', model: 'convidado', suit: 'escritorio', voice: 't2', from: 2, safe: [-10, 9], stops: [f(-3.8, 12.4, { face: E, act: 'sit', also: 'read', wait: 999 })] },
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
    Object.assign(p('lavadeira'), { name: 'Dona Luzia' });
    Object.assign(p('portao1'), { name: 'Reis' });
    // out of the way of whoever drives through
    p('posto1').stops = [f(110.6, -116.9, { face: W, act: 'cross', wait: 60 })];
    p('posto2').stops[0].x = 104.6; p('posto2').stops[0].z = -116.8; p('posto2').stops[1].x = 101.8; p('posto2').stops[1].z = -116.8;
    p('posto3').stops[0].x = 110.4; p('posto3').stops[0].z = -107.9;
    p('empregada').stops = [f(-8.6, 13.95, { face: N, act: 'work', wait: 24 }), f(-6.2, 10.4, { face: N, act: 'work', wait: 12 })];
    delete (p('jardineiro').stops[2] as { say?: string }).say;
    d.checks![0].pass = 'guia';
    d.checks![0].warn = 'Barreira à frente: pedem a senha ou uma guia de entrega, e revistam o jipe. Com armas não passas. Esconde-as com B, ou procura outro trilho no mapa (M).';
    d.tank = 'atestado';
    d.items.push({ id: 'relogio', model: 'telemovel', at: [-31.4, 28.9], turn: 0.7, y: 0.9, label: 'Ver o relógio de bolso', name: 'Relógio de bolso partido', look: 'Parado há anos. Por dentro: «Ivo e Amélia». Alguém deitou isto fora sem coragem para o perder.', when: (m) => m.story.act >= 2 });
  },
  acts: [
    { title: 'A aldeia', about: 'O jipe não tem gasolina, e lá em cima a estrada só abre a convidados. Na aldeia há quem suba à casa do VIP todas as semanas.',
      open: [{ who: 'Controlo', text: 'O depósito está seco. Há uma aldeia mesmo à tua frente. Resolve isso.', s: 5 }, { who: 'Controlo', text: 'E hoje ninguém sobe à casa do VIP sem uma razão. Arranja uma.', s: 4.5 }],
      tasks: [
        { id: 'fala', text: 'Fala com as pessoas da aldeia', at: 'lucas', done: (m) => ['lucas', 'marta', 'zeca', 'camionista', 'vendedora'].filter((w) => m.story.spoke(w)).length >= 2, hints: ['Um bar à beira de uma estrada fechada está cheio de gente com tempo para falar.', 'Alguém nesta aldeia já foi sócio do homem lá de cima.'] },
        { id: 'gasolina', text: 'Arranja gasolina', at: 'zeca', done: (m) => m.has.has('gasolina') || m.done.has('atestado'), hints: ['Onde há pneus velhos e mãos sujas de óleo, há um bidão guardado.', 'Um homem sozinho com um camião por descarregar troca muita coisa por um par de braços.'] },
        { id: 'razao', text: 'Arranja uma razão para subir', at: 'marta', done: (m) => m.has.has('guia') || m.done.has('sabe:senha') || past(m), hints: ['Um VIP também come. Alguém lhe manda a comida.', 'O camionista passa naquele posto duas vezes por dia. Alguma coisa lhes diz.'] },
        { id: 'atesta', text: 'Atesta o jipe', at: 'jipe', when: (m) => m.has.has('gasolina') || m.done.has('atestado'), done: (m) => m.done.has('atestado') },
        { id: 'bar', text: 'Ganha dinheiro e ouve o que se diz no bar', extra: true, at: 'lucas', done: (m) => m.done.has('trabalho:bar') },
      ] },
    { title: 'A subida', about: 'Sobe a serra. Na última perna da estrada há uma barreira com seguranças e uma senha.',
      open: [{ who: 'Controlo', text: 'Sobe com calma. Eles ouvem os motores muito antes de verem os carros.', s: 5 }],
      tasks: [
        { id: 'sobe', text: 'Sobe a estrada da serra', at: [215, -118], done: (m) => m.where.y > -24 || past(m), hints: ['Quem anda à noite com os faróis acesos anuncia-se. Quem anda sem eles, cai.'] },
        { id: 'passa', text: 'Passa a barreira do leilão', at: [111, -112.5], done: past, hints: ['Há três maneiras de passar por uma porta: abri-la, dar-lhe a volta, ou apagar a luz.', 'Um cabreiro nunca anda pela estrada.', 'Quem arranja a estrada passa por todo o lado. Tem até casa própria, na pedreira.'] },
        { id: 'chega', text: 'Chega à casa do VIP', at: [0, -46], done: (m) => m.where.x < 42 && m.where.z > -60 && m.where.y > -12, hints: ['O muro da quinta tem um portão. E tem um sítio onde acaba.'] },
      ] },
    { title: 'A quinta', about: 'O VIP ainda dorme. Torna-te da casa, descobre os hábitos dele, e deixa que o acordem quando estiveres pronto.',
      open: [{ who: 'Controlo', text: 'Ele ainda dorme. Entra, faz-te útil, e aprende a casa.', s: 4.5 }],
      tasks: [
        { id: 'entra', text: 'Entra na quinta sem dar nas vistas', at: 'portao1', done: (m) => farm(m) && (m.suit !== 'campo' || m.free.has('Quinta da Serra')), hints: ['Uma guia de entrega serve em mais do que uma porta.', 'A roupa da casa seca ao vento, longe da casa.'] },
        { id: 'farda', text: 'Arranja roupa da casa', at: 'farda', done: (m) => m.suit !== 'campo', hints: ['Numa casa com empregados há sempre um estendal.'] },
        { id: 'mesa', text: 'Ajuda a servir o pequeno-almoço', at: 'empregada', when: (m) => m.suit === 'pessoal' || m.story.job?.d.id === 'mesa', done: (m) => m.done.has('trabalho:mesa'), hints: ['Quem leva uma chávena na mão atravessa qualquer sala.'] },
        { id: 'habitos', text: 'Descobre os hábitos do VIP', at: 'agenda', done: (m) => m.done.has('agenda'), hints: ['Um colecionador aponta tudo, até a hora do café.'] },
        { id: 'plano', text: 'Deixa alguma coisa preparada para ele', at: [2, 30], done: ready, hints: ['Um corrimão molhado. Uma rosa bem tratada. Um miradouro com uma corda no lugar da grade.', 'O jardineiro e os guardas da falésia sabem onde a casa é perigosa.'] },
        { id: 'acorda', text: 'Manda acordar o VIP', at: 'empregada', when: (m) => m.done.has('trabalho:mesa') && m.done.has('agenda') && ready(m), done: (m) => m.done.has('chamado'), hints: ['Há só uma pessoa nesta casa que lhe pode bater à porta do quarto.'] },
      ] },
    { title: 'O VIP', about: 'O VIP acordou. Café, miradouro, piscina, música, escritório: por esta ordem, todas as manhãs. A visita espera por ele.',
      set: (m, again) => m.comes(['sarmento', 'teles'], again),
      open: [{ who: 'Controlo', text: 'Está acordado. Faz o que tens a fazer, e não fiques a ouvir conversas.', s: 4.5 }],
      tasks: [
        { id: 'hora', text: 'Descobre a que horas parou o relógio da sala', extra: true, at: [5.55, 16.0], done: (m) => m.notes.some((n) => n.title === 'Relógio da sala'), hints: ['Um homem que pára um relógio não esquece aquela hora.'] },
      ] },
  ],
  talks: [
    { who: 'lucas', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'bar' ? 'anda' : m.done.has('trabalho:bar') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Senta-te. A estrada está fechada outra vez, por isso o bar está aberto.', ask: [{ text: 'Porque é que está fechada?', go: 'fechada', once: true }, { text: 'Precisa de ajuda ao balcão?', go: 'trabalho' }, { text: 'Um café.', pay: 300, go: 'cafe', once: true }, { text: 'Só vim aquecer-me.' }] },
        cafe: { text: 'Forte, como deve ser. Este bule veio de uma feira de velharias. Andei nisso doze anos, com um sócio que hoje manda fechar estradas.', ask: [{ text: 'Conhece o dono da casa grande?', go: 'socio', once: true }, { text: 'Precisa de ajuda ao balcão?', go: 'trabalho' }, { text: 'Está bom.' }] },
        fechada: { text: 'Porque o VIP faz hoje um leilão. Só sobem convidados, e gente com a palavra do dia. A palavra muda todas as manhãs.', clue: 'O Velho Lucas, sobre a estrada', ask: [{ text: 'Conhece o dono da casa grande?', go: 'socio', once: true }, { text: 'Precisa de ajuda ao balcão?', go: 'trabalho' }, { text: 'Percebo.' }] },
        socio: { text: 'O Ivo? Fomos sócios numa banca de velharias. Um dia apareceu-nos uma máscara dentro de uma arca. Ele ficou com a arca. Eu fiquei com a banca.', ask: [{ text: 'E como é que ele é?', go: 'como', once: true }, { text: 'A vida é assim.' }] },
        como: { text: 'De manhã faz tudo pela mesma ordem, como um relógio. Café, sozinho. Depois vai ver a serra, sozinho. Só depois é que deixa as pessoas aproximarem-se.', clue: 'O Velho Lucas, sobre as manhãs do VIP', run: (m) => m.flag('sabe:miradouro'), ask: [{ text: 'Obrigado, Lucas.' }, { text: 'Precisa de ajuda ao balcão?', go: 'trabalho' }] },
        trabalho: { text: 'Seis pedidos, seis mil. Os camionistas estão com pressa e não vão a lado nenhum.', ask: [{ text: 'Dê cá o avental.', run: (m) => m.story.hire('bar') }, { text: 'Hoje não.' }] },
        anda: { text: 'Está no balcão. A cerveja é para quem não conduz. Hoje não conduz ninguém.' },
        depois: { text: 'Trabalhas bem. Olha, leva isto. Ganhámo-la os dois, numa feira, quando ele ainda se lembrava dos amigos. O Reis, do portão, conhece-a: o pai também lá estava.', run: (m) => { if (!m.has.has('medalha') && !m.done.has('medalha')) m.give('medalha', 'Tens a medalha que o Lucas ganhou com o Sarmento.'); m.flag('medalha'); }, ask: [{ text: 'E como é que ele é, hoje?', go: 'como', once: true }, { text: 'Quero servir mais uns.', when: (m) => !m.story.job, run: (m) => m.story.hire('bar') }, { text: 'Obrigado, Lucas.' }] },
      } },
    { who: 'marta', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'caixas' ? 'anda' : m.has.has('guia') ? 'fim' : m.done.has('trabalho:caixas') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Bom dia. Se é pão, ainda está quente. Se é fiado, ainda está cedo.', ask: [{ text: 'É a senhora que abastece a casa do VIP?', go: 'casa' }, { text: 'Pão e peixe seco.', pay: 800, go: 'levas', when: (m) => !m.has.has('comida'), run: (m) => m.give('comida') }, { text: 'Uma gazua.', pay: 6000, go: 'levas', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Nada, obrigado.' }] },
        levas: { text: 'Aí tens. Mais alguma coisa?', ask: [{ text: 'É a senhora que abastece a casa do VIP?', go: 'casa' }, { text: 'É tudo.' }] },
        casa: { text: 'Todos os sábados. Quatro caixas para a cozinha dele. Hoje o meu rapaz ficou de cama, e o camião não espera a manhã toda.', clue: 'A Dona Marta, sobre as entregas', ask: [{ text: 'Eu carrego as caixas e subo com elas.', go: 'proposta' }, { text: 'As melhoras.' }] },
        proposta: { text: 'Tu? Carrega-as primeiro. Do passeio para o camião do Armindo. Depois falamos da guia.', ask: [{ text: 'Onde estão?', run: (m) => m.story.hire('caixas') }, { text: 'Dou-lhe dez mil pela guia.', pay: 10000, go: 'vende' }, { text: 'Já volto.' }] },
        anda: { text: 'Estão ali fora, à porta da loja. O camião é o grande, do outro lado da estrada.' },
        feito: { text: 'As quatro, e direitas. Toma a guia. Na barreira mostras o papel, no portão falas com o Reis. E não provas nada pelo caminho.', run: (m) => m.give('guia', 'Tens uma guia de entrega para a cozinha do VIP.'), ask: [{ text: 'E como é aquela casa, por dentro?', go: 'dentro', once: true }, { text: 'Pode ficar descansada.' }] },
        vende: { text: 'Dez mil por um papel. Então as caixas levo-as eu, com esse dinheiro contrato dois rapazes. Toma.', run: (m) => m.give('guia', 'Tens uma guia de entrega para a cozinha do VIP.'), ask: [{ text: 'E como é aquela casa, por dentro?', go: 'dentro', once: true }, { text: 'Bom negócio.' }] },
        dentro: { text: 'Limpa, e triste. Na sala há um relógio parado. Eu disse-lhe que o meu primo arranja relógios. Ele olhou para mim de uma maneira que nunca mais falei nisso.', clue: 'A Dona Marta, sobre o relógio' },
        fim: { text: 'Então, ainda aqui estás? O leite não sobe a serra sozinho.', ask: [{ text: 'E como é aquela casa, por dentro?', go: 'dentro', once: true }, { text: 'Vou já.' }] },
      } },
    { who: 'zeca', start: (m) => (m.story.job?.d.id === 'oleo' ? 'anda' : m.has.has('gasolina') || m.done.has('atestado') ? 'fim' : m.done.has('trabalho:oleo') ? 'feito' : 'ola'),
      nodes: {
        ola: { text: 'Aquele jipe é teu? Bonito. Pena não andar.', ask: [{ text: 'Preciso de gasolina.', go: 'gasolina' }, { text: 'Costuma subir à casa do VIP?', go: 'casa', once: true }, { text: 'Há de andar.' }] },
        gasolina: { text: 'Gasolina há pouca, e o homem lá de cima compra-a quase toda. Tenho um bidão. Nove mil. Ou ajudas-me com aquelas latas.', ask: [{ text: 'Nove mil. Aqui tem.', pay: 9000, go: 'vende' }, { text: 'Que latas?', go: 'latas' }, { text: 'É caro.' }] },
        latas: { text: 'Cinco latas de óleo, do camião do Armindo para aqui. As minhas costas agradecem, e o bidão é teu.', ask: [{ text: 'Vou buscá-las.', run: (m) => m.story.hire('oleo') }, { text: 'Prefiro pagar.', go: 'gasolina' }] },
        anda: { text: 'O camião está do outro lado da estrada. Deixa as latas aqui à entrada.' },
        feito: { text: 'Cinco. Certinho. Toma o bidão, e devolve-mo vazio. Se não voltares, também não faz mal, que é do VIP.', run: (m) => m.give('gasolina', 'Tens um bidão de gasolina. Falta deitá-la no jipe.'), ask: [{ text: 'E a casa do VIP, como é?', go: 'casa', once: true }, { text: 'Obrigado, mestre.' }] },
        vende: { text: 'Toma. Vinte litros. Dá para subir. Descer é de graça.', run: (m) => m.give('gasolina', 'Tens um bidão de gasolina. Falta deitá-la no jipe.'), ask: [{ text: 'E a casa do VIP, como é?', go: 'casa', once: true }, { text: 'Obrigado, mestre.' }] },
        casa: { text: 'Fui lá arranjar a bomba da piscina. Deixei um fio à vista e disse-lhes que era perigoso. Aposto que ainda lá está.', clue: 'O Mestre Zeca, sobre a bomba da piscina', run: (m) => m.flag('sabe:piscina'), ask: [{ text: 'E a gasolina?', go: 'gasolina', when: (m) => !m.has.has('gasolina') && !m.done.has('atestado') }, { text: 'Apostava também.' }] },
        fim: { text: 'Nas curvas, primeira e segunda. Os travões que rezem.', ask: [{ text: 'E a casa do VIP, como é?', go: 'casa', once: true }, { text: 'Até logo.' }] },
      } },
    { who: 'camionista', start: (m) => (m.done.has('sabe:senha') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Quatro horas parado. O leite dos outros é que paga.', ask: [{ text: 'O que é que pedem lá em cima, na barreira?', go: 'posto' }, { text: 'Passas lá muitas vezes?', go: 'vezes', once: true }, { text: 'Paciência.' }] },
        vezes: { text: 'Duas por dia. Um deles conta os carros pelo barulho. Sabe quem vem antes de o ver.', clue: 'O Armindo, sobre os seguranças da barreira', ask: [{ text: 'E o que é que te pedem?', go: 'posto' }, { text: 'Boa viagem.' }] },
        posto: { text: 'A palavra. E isso não se diz a um estranho.', ask: [{ text: 'Pago-te um almoço. Três mil.', pay: 3000, go: 'senha' }, { text: 'Trago pão e peixe seco.', when: (m) => m.has.has('comida'), go: 'come' }, { text: 'Tens razão.' }] },
        come: { text: 'Meu irmão, há quatro horas que não como. Senta-te aqui.', run: (m) => m.has.delete('comida'), ask: [{ text: 'E então, a palavra?', go: 'senha' }] },
        senha: { text: ['Ontem foi um peixe. Hoje é uma árvore, daquelas que dão sombra e dão fruta, tudo ao mesmo tempo.', 'Ontem foi uma árvore. Hoje é um pássaro, dos que voltam sempre à mesma casa.', 'Ontem foi um pássaro. Hoje é uma flor, daquelas que passam o dia a olhar para o céu.', 'Ontem foi uma flor. Hoje é um peixe, dos pequenos, que se comem às dúzias.'], clue: 'O Armindo, sobre a palavra do dia', run: (m) => m.flag('sabe:senha'), ask: [{ text: 'Chega-me.' }] },
        fim: { text: 'Já te disse mais do que devia. Se te perguntarem, estivemos a falar de pneus.' },
      } },
    { who: 'vendedora', calls: true, start: 'ola',
      nodes: {
        ola: { text: 'Leva água, meu filho. E buzina aos bois, que eles dormem no meio da estrada!', ask: [{ text: 'Uma garrafa de água.', pay: 200, go: 'agua', once: true }, { text: 'Há outro caminho lá para cima?', go: 'caminho', once: true }, { text: 'Obrigado.' }] },
        agua: { text: 'Fecharam a estrada lá em cima. Mas há quem passe por trás, pela garganta. Entra-se pela pedreira velha, e há um portão com números.', clue: 'A Dona Rita, sobre a garganta', ask: [{ text: 'Que números?', go: 'numeros', once: true }, { text: 'Obrigado.' }] },
        caminho: { text: 'Há sempre outro caminho. Mas de garganta seca não me lembro.', ask: [{ text: 'Uma garrafa de água.', pay: 200, go: 'agua', once: true }, { text: 'Fica para depois.' }] },
        numeros: { text: 'Os seguranças trocam de turno e trocam de números. São tão esquecidos que os puseram iguais.', clue: 'A Dona Rita, sobre o portão da garganta' },
      } },
    { who: 'cabreiro', start: 'ola',
      nodes: {
        ola: { text: 'De jipe até aqui? Os meus cabritos chegaram primeiro.', ask: [{ text: 'Por onde é que eles sobem?', go: 'trilho' }, { text: 'Belos cabritos.' }] },
        trilho: { text: 'Por aqui, entre as pedras. Vão dar mesmo por baixo do muro da estrada de cima. Os seguranças olham para a estrada, nunca para o chão.', clue: 'O cabreiro, sobre o atalho' },
      } },
    { who: 'portao1', when: (m) => !m.done.has('portao:entrou') && m.where.z < -42, start: (m) => (m.has.has('guia') ? 'guia' : m.has.has('medalha') ? 'medalha' : 'ola'),
      nodes: {
        ola: { text: 'Isto não é um miradouro. O que é que queres?', ask: [{ text: 'Oito mil, e não me viste.', pay: 8000, go: 'paga' }, { text: 'Enganei-me no caminho.' }] },
        guia: { text: 'A guia da Marta. Até que enfim. As caixas já subiram, estão aí à entrada. Leva-as para a garagem, e não andes a passear pela casa.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }, ask: [{ text: 'Vou a isso.', run: (m) => m.story.hire('entrega') }] },
        medalha: { text: 'Onde é que arranjaste isso? O meu pai tem uma fotografia com essa medalha. Entra. Mas não te demores, e não digas a ninguém que fui eu.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }, ask: [{ text: 'Obrigado, amigo.' }] },
        paga: { text: 'Eu não vi nada. Aliás, eu nunca vejo nada, é por isso que ainda cá estou.', run: (m) => { m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); } },
      } },
    { who: 'lavadeira', start: 'ola',
      nodes: {
        ola: { text: 'Hoje é dia de lençóis. E de visitas, que é a mesma coisa.', ask: [{ text: 'Mandaram-me ajudar na casa. Não tenho roupa.', go: 'farda', when: (m) => m.suit === 'campo' }, { text: 'Quem é a visita?', go: 'visita', once: true }, { text: 'Bom trabalho.' }] },
        farda: { text: 'Mandam-nos sempre sem nada. Tira a que está na ponta do estendal. Ainda está húmida, mas o senhor Sarmento também não abraça ninguém.', clue: 'A Dona Luzia, sobre a roupa da casa' },
        visita: { text: 'Um senhor da cidade, de óculos. Chegou de noite e não disse o nome. Tem uma voz bonita, dessas da rádio.', clue: 'A Dona Luzia, sobre a visita' },
      } },
    { who: 'jardineiro', start: 'ola',
      nodes: {
        ola: { text: 'Não pises as roseiras. Custam mais do que eu.', ask: [{ text: 'O que é que lhes dás, para estarem assim?', go: 'remedio', once: true }, { text: 'O dono da casa gosta de rosas?', go: 'amelia', once: true }, { text: 'Com licença.' }] },
        remedio: { text: 'Um remédio que é veneno puro. Uma gota a mais, e morre a planta, o bicho e o jardineiro. Está na garagem, na bancada.', clue: 'O jardineiro, sobre o remédio das roseiras' },
        amelia: { text: 'A senhora Amélia é que gostava. Foi-se embora há nove anos, a meio de uma manhã. Desde esse dia, há um relógio naquela casa que não anda.', clue: 'O jardineiro, sobre a senhora Amélia' },
      } },
    { who: 'empregada', when: (m) => m.suit === 'pessoal' || m.suit === 'guarda', start: (m) => (m.done.has('chamado') ? 'fim' : m.story.job?.d.id === 'mesa' ? 'anda' : m.done.has('trabalho:mesa') ? (m.done.has('agenda') && ready(m) ? 'acorda' : 'depois') : 'ola'),
      nodes: {
        ola: { text: 'És o novo? Chegas tarde. O secretário já tocou duas vezes, e os hóspedes estão na varanda sem nada na mão.', ask: [{ text: 'Eu levo.', run: (m) => m.story.hire('mesa') }, { text: 'E o dono da casa?', go: 'dono', once: true }] },
        dono: { text: 'Esse dorme até eu lhe bater à porta. Mais ninguém pode. E o café faz ele, com as mãos dele, que não confia nas nossas.', clue: 'A Dona Glória, sobre o senhor Sarmento', ask: [{ text: 'Então eu levo o resto.', run: (m) => m.story.hire('mesa') }] },
        anda: { text: 'Está tudo em cima da bancada. Não entornes, e não fiques a ouvir.' },
        depois: { text: 'Muito bem. Agora descansa um bocado, e não mexas na chávena dele.', ask: [{ text: 'Onde é que ele aponta as horas?', go: 'agenda', once: true }, { text: 'Não mexo.' }] },
        agenda: { text: 'Na entrada, em cima do móvel. Até a hora de estar triste ele lá escreve.', clue: 'A Dona Glória, sobre a agenda' },
        acorda: { text: 'Está tudo pronto, e o sol já nasceu. Vou bater-lhe à porta?', ask: [{ text: 'Vá. Ele não gosta de esperar.', go: 'vai' }, { text: 'Espere mais um pouco.' }] },
        vai: { text: 'Senhor Sarmento? São horas. A visita está no escritório.', run: (m) => m.flag('chamado') },
        fim: { text: 'Ele está de mau humor. Hoje tudo está de mau humor. Faz o teu trabalho e não olhes para ele.' },
      } },
  ],
  jobs: [
    { id: 'bar', kind: 'serve', n: 6, pay: 6000, wait: 48, drinks: [{ name: 'cerveja', at: [286.54, 39.65] }, { name: 'gasosa', at: [284.71, 39.15] }, { name: 'café', at: [282.88, 38.64] }],
      seats: [{ at: [287.35, 37.49], who: 'bar_a' }, { at: [284.95, 36.41], who: 'bar_b' }, { at: [281.95, 35.99], who: 'bar_c' }],
      hear: [{ after: 2, who: 'Camionista', voice: 't2', text: 'Os homens que arranjam a estrada passam em todo o lado. Ninguém pede a palavra a quem traz um colete cor de laranja.', clue: 'Conversa no bar, sobre os cantoneiros' }, { after: 4, who: 'Cliente', voice: 't1', text: 'Uma vez a luz da serra foi-se. Os seguranças ficaram meia hora às aranhas, a gritar uns com os outros.', clue: 'Conversa no bar, sobre a luz da serra' }] },
    { id: 'oleo', kind: 'haul', from: [308.4, 24.2], to: [294.0, 16.4], n: 5, pay: 0, what: 'latas de óleo', model: 'jerrican', size: 1 },
    { id: 'caixas', kind: 'haul', from: [297.8, 36.6], to: [308.0, 25.4], n: 4, pay: 2000, what: 'caixas' },
    { id: 'entrega', kind: 'haul', from: [-5.4, -40.6], to: [-24.6, -2.4], n: 4, pay: 3000, what: 'caixas' },
    { id: 'mesa', kind: 'serve', n: 6, pay: 0, wait: 80, reach: 1.5, drinks: [{ name: 'café', at: [-8.3, 11.6] }, { name: 'pão', at: [-7.4, 11.6] }, { name: 'fruta', at: [-6.5, 11.6] }],
      seats: [{ at: [9.4, 29.0], who: 'chefe' }, { at: [11.0, 30.7], who: 'senhora' }, { at: [-4.6, 12.9], who: 'secretario' }],
      hear: [{ after: 2, who: 'O hóspede', voice: 't1', text: 'O miradouro devia ter uma grade nova. Aquela corda não segura nem um cabrito.', clue: 'Conversa na varanda, sobre o miradouro' }, { after: 4, who: 'O secretário', voice: 't2', text: 'O cofre dele abre à hora em que a mulher o deixou. Quem é que põe uma coisa dessas num cofre?', clue: 'O secretário, sobre o cofre' }, { after: 5, who: 'A visita', voice: 'controlo', text: 'Sim. O Palanca já está na serra. Quando ele acabar, a máscara é minha.', clue: 'Uma voz, por trás da porta do escritório' }] },
  ],
  places: [
    { name: 'Bar do Velho Lucas', at: [284, 35.6], icon: 'bar' }, { name: 'Loja da Dona Marta', at: [296, 38.4], icon: 'loja' }, { name: 'Oficina do Zeca', at: [294, 15.4], icon: 'oficina' }, { name: 'Camião do Armindo', at: [309.6, 22.6], icon: 'trabalho' }, { name: 'Dona Rita', at: [276.4, 0.2], icon: 'pessoa' }, { name: 'Cabreiro', at: [206.6, -90.4], icon: 'pessoa' },
    { name: 'Casa dos cantoneiros', at: [212.8, -132.6], icon: 'roupa' }, { name: 'Portão', at: [0, -43], icon: 'porta' }, { name: 'Garagem', at: [-28, -4], icon: 'trabalho' }, { name: 'Estendal', at: [-26, 33.6], icon: 'roupa' }, { name: 'Cozinha', at: [-8, 11.4], icon: 'bar' }, { name: 'Piscina', at: [-3, 29], icon: 'barco', after: 'sabe:piscina' }, { name: 'Miradouro', at: [44, 14], icon: 'pessoa', after: 'sabe:miradouro' },
  ],
};
