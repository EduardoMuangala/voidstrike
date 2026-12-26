import type { Mission } from './mission';
import type { Secret } from './riddle';

/**
 * The safes are opened by thinking. Each of their owners has a bad memory and a habit, and the habit leaves traces: something he had written
 * down, something he threw away, something he scratched out, the grease of his fingers. No trace says the number, but each narrows it down,
 * and whatever matters can be found out in more than one way.
 */
export interface Fact {
  id: string;
  /** The question, as the player would put it to himself. */
  ask: string;
  /** It only comes up once these have been answered. */
  after?: string[];
  /** Notes any one of which answers it, by their titles; or how else one can tell. */
  told?: string[];
  known?: (m: Mission) => boolean;
  /** What there is to think about while it is open. It never names the place. */
  think: string | ((m: Mission) => string);
  /** The place, only for those who asked to be led. */
  where?: string;
  at?: string | [number, number];
  /** What stands on its mark. */
  mark?: string;
  /** What he makes of it. */
  say: (s: Secret, m: Mission) => string;
  /** Helps to be sure, but one can do without. */
  side?: boolean;
  /** Gives one digit of the code by itself: the lock shows an empty place for it, with this picture and this name, and fills it once it is known. */
  digit?: { n: number; name: string; icon: string };
}
export interface Case { title: string; facts: Fact[]; /** Each of its places is marked in turn, without his having to ask. */ guide?: boolean; /** Until then he does not even know what there is to look for. */ when?: (m: Mission) => boolean; /** Names that are out of the question by now, and why. */ ready?: string; struck?: (s: Secret, m: Mission) => Record<string, string> }
/** How far the thinking has got, as it stands in the notebook. */
export interface Reasoning { title: string; over: boolean; got: number; all: number; rows: { ask: string; text: string; ok: boolean; side: boolean }[] }

const noted = (m: Mission, t: string) => m.notes.some((n) => n.title === t);
const and = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const COUNT = ['', 'uma', 'duas', 'três', 'quatro'];
/** Which keys have been touched lately. A digit that comes twice leaves one trace fewer. */
export const smudges = (code: string, what: string) => {
  const k = [...new Set(code)].sort(), n = k.length;
  return `${what} em ${COUNT[n]} ${n > 1 ? 'teclas' : 'tecla'}: ${and(k)}.${n < 4 ? ` São quatro algarismos, por isso ${n === 3 ? 'há um que se repete' : 'há quem se repita'}.` : ''}`;
};
const keys = (think: string): Fact => ({ id: 'teclas', side: true, ask: 'Em que teclas é que ele carrega?', told: ['Teclas do cofre'], think, where: 'Põe-te à frente do cofre, com a lanterna acesa (F).', say: (_s, m) => m.notes.find((n) => n.title === 'Teclas do cofre')?.text ?? '' });
/** Holds a light to the keys of a safe. */
export const look = (what: string, code = (s: Secret) => s.cofre) => (m: Mission) => (m.s.player.torch ? m.read('Teclas do cofre', smudges(code(m.s.secret), what)) : m.note('Assim não se vê nada. Com luz de lado via-se a gordura dos dedos. A lanterna é a tecla F.', 5));
export const mirror = (n: string) => [...n].reverse().join('');

export const luanda: Case = {
  title: 'O cofre do Dário',
  guide: true,
  facts: [
    { id: 'regra', ask: 'Que conta é que ele faz para não se esquecer do código?', told: ['Quadro da cozinha'], at: 'quadro',
      think: 'Muda-o todas as semanas, e tem má memória. Manda escrevê-lo num sítio por onde passa todas as noites, de maneira a que mais ninguém perceba.', where: 'É na cozinha, ao pé do gancho do cartão.',
      say: () => '«Os anos da casa ao espelho. Depois a minha mesa, a dobrar.» São quatro algarismos: dois de cada coisa.' },
    { id: 'modo', side: true, ask: 'O que é que ele quer dizer com «ao espelho» e «a dobrar»?', after: ['regra'], told: ['Papel amarrotado, no escritório'],
      think: 'Quem faz contas em papel deita fora as que já não servem. E este nem ao cesto acerta.', where: 'Está no chão do escritório, perto do cofre.',
      say: () => 'Ao espelho troca os dois algarismos: 68 passa a 86. A dobrar é vezes dois, sempre com dois algarismos: 3 passa a 06.' },
    { id: 'anos', ask: 'Quantos anos tem a casa?', after: ['regra'], told: ['Cartaz à entrada do clube', 'Encomenda do bolo, na cozinha', 'Cartaz rasgado, no beco'], at: [4.6, -27.4],
      think: 'Numa noite de aniversário, a idade anda à vista de toda a gente: nos cartazes, nas velas do bolo.', where: 'O cartaz está à porta da rua.',
      say: (s, m) => (noted(m, 'Cartaz à entrada do clube') || noted(m, 'Encomenda do bolo, na cozinha') ? `Faz ${s.anos} esta noite.` : `O cartaz do ano passado dizia ${Number(s.anos) - 1}. Então hoje faz ${s.anos}.`) },
    { id: 'mesa', ask: 'Que número tem a mesa dele?', after: ['regra'], at: [20.8, 13.9],
      known: (m) => noted(m, 'Marcas no bloco de pedidos') || m.has.has('isqueiro') || (noted(m, 'Mesa da entrada do VIP') && noted(m, 'Mesa do fundo do VIP')),
      think: (m) => {
        const a = noted(m, 'Mesa da entrada do VIP'), b = noted(m, 'Mesa do fundo do VIP');
        if (a || b) return `A do ${a ? 'lado da entrada' : 'fundo'} já sabes. As mesas do VIP vão seguidas: falta ver a outra.`;
        return noted(m, 'Chapa na mesa do Dário') ? 'Riscou o número da chapa. Mas não riscou o das mesas do lado. E quem serve escreve-o em cada pedido.' : 'Tem mesa cativa, com o nome dele. O número há de estar lá, ou na mão de quem o serve.';
      }, where: 'É no VIP, no canto. O bloco de pedidos está no balcão.',
      say: (s, m) => (noted(m, 'Marcas no bloco de pedidos') ? `É a ${s.mesa}: ficou marcado no bloco.` : m.has.has('isqueiro') ? `É a ${s.mesa}: escreveu-a na caixa de fósforos.` : `De um lado está a ${Number(s.mesa) - 1}, do outro a ${Number(s.mesa) + 1}. A dele é a ${s.mesa}.`) },
    keys('Um código novo deixa os dedos marcados sempre nas mesmas teclas.'),
  ],
};
const spot = (n: number, id: string, name: string, icon: string, title: string, at: [number, number], think: string, where: string): Fact => ({ id, ask: `${['Primeiro', 'Segundo', 'Terceiro', 'Quarto'][n]} número: ${name}`, told: [title], at, think, where, digit: { n, name, icon }, say: (s) => `É o ${s.cofre[n]}.` });
/** Where the four numbers of the producer are painted, in the order of the code. */
export const CLAPS: { title: string; name: string; place: string; at: [number, number]; turn: number }[] = [
  { title: 'Claquete da oficina', name: 'na oficina', place: 'OFICINA', at: [-14.2, 31.0], turn: Math.PI },
  { title: 'Claquete da cantina', name: 'na cantina', place: 'CANTINA', at: [-1.6, 12.6], turn: -Math.PI / 2 },
  { title: 'Claquete do pontão', name: 'no pontão', place: 'PONTÃO', at: [22.4, -0.8], turn: 0 },
  { title: 'Papagaios do filme', name: 'os papagaios', place: 'PAPAGAIOS', at: [33.4, 26.4], turn: Math.PI },
];
/** Has he heard of the numbers in red rings: from Dona Lina, from the plan in the canteen, from the safe itself, or because he has come across one? */
export const ringed = (m: Mission) => noted(m, 'A Dona Lina, sobre o cofre') || noted(m, 'Plano das filmagens') || m.done.has('caso:cofre') || m.done.has('cofre') || CLAPS.some((c) => noted(m, c.title));
export const maiombe: Case = {
  title: 'O cofre do Moreira',
  guide: true,
  when: (m) => ringed(m),
  facts: [
    spot(0, 'oficina', CLAPS[0].name, 'trabalho', CLAPS[0].title, CLAPS[0].at, 'Há uma claquete ao pé da oficina de cenários, com um número num círculo vermelho.', 'Está à entrada da oficina de cenários.'),
    spot(1, 'cantina', CLAPS[1].name, 'bar', CLAPS[1].title, CLAPS[1].at, 'Há outra claquete ao pé da cantina, onde a equipa come.', 'Está encostada à cozinha da Dona Lina.'),
    spot(2, 'pontao', CLAPS[2].name, 'barco', CLAPS[2].title, CLAPS[2].at, 'E outra junto ao pontão, à beira do rio. O Paulino, da serra, também a viu.', 'Está à entrada do pontão. O Paulino diz-te o número, se lhe pagares.'),
    spot(3, 'aves', CLAPS[3].name, 'ave', CLAPS[3].title, CLAPS[3].at, 'O último é o número de papagaios que há hoje nas jaulas. Conta-os, ou lê a placa.', 'As jaulas ficam ao fundo do acampamento. A placa lê-se do lado de fora.'),
  ],
};
const boxes = (m: Mission) => m.notes.filter((n) => n.title === 'Contentor no pátio').map((n) => n.text.replace(/\D/g, ''));
export const benguela: Case = {
  title: 'O cofre do Pimenta',
  guide: true,
  facts: [
    { id: 'regra', ask: 'Que número é que ele escolheu?', told: ['Bilhete na secretária da entrada', 'O que o escriturário vendeu'], at: [-24.6, -4.0],
      think: 'Um homem que não decora números, farta quem trabalha para ele com a mesma pergunta. Um dia alguém responde por escrito.', where: 'Vê a secretária à entrada dos Despachos.',
      say: () => 'É o número do contentor que nunca sai do pátio.' },
    { id: 'lista', side: true, ask: 'Quais é que saem hoje?', after: ['regra'], told: ['Quadro do armazém: contentores que saem hoje'], at: [42, -25.3],
      think: 'Quem carrega o navio tem de saber o que leva. Está escrito onde os estivadores o veem.', where: 'É no quadro do Armazém 3.',
      say: (s) => `Saem ${and(s.lista.split(','))}. O que interessa é o que lá falta.` },
    { id: 'fica', ask: 'Qual deles é que nunca sai?', after: ['regra'], at: [-33.5, -24.8],
      known: (m) => noted(m, 'Contentor com erva por baixo') || (new Set(boxes(m)).size > 5 && noted(m, 'Quadro do armazém: contentores que saem hoje')),
      think: (m) => { const n = new Set(boxes(m)).size; return `${n ? `Já leste ${n} de seis números. ` : 'Há seis no pátio, com o número pintado. '}Podes riscar os que estão na lista de hoje. Ou ver, no chão e nos selos, qual deles é que ninguém mexe há anos.`; },
      where: 'O pátio dos contentores fica logo à esquerda da cancela.',
      say: (s, m) => (noted(m, 'Contentor com erva por baixo') ? `É o ${s.cofre}: tem erva a crescer por baixo e o selo comido pela ferrugem.` : `Dos seis, só o ${s.cofre} não está na lista.`) },
    keys('Quem passa o dia a carimbar guias não anda de mãos limpas.'),
  ],
};
export const huila: Case = {
  title: 'O cofre do Sarmento',
  guide: true,
  facts: [
    { id: 'regra', ask: 'Que número é que um homem destes não esquece?', told: ['O secretário, sobre o cofre', 'Agenda'], at: 'agenda',
      think: 'Não é uma data de negócios. Quem lhe trata dos papéis já se riu disso nas costas dele.', where: 'Vê a agenda dele, ao pé da porta da cozinha.',
      say: () => 'É a hora a que a Amélia o deixou.' },
    { id: 'hora', ask: 'A que horas é que ela se foi embora?', after: ['regra'], told: ['Relógio da sala', 'Carta da Amélia'], at: [5.55, 16.0],
      think: 'Desde essa manhã há uma coisa naquela casa que não anda. E uma mulher daquelas não sai sem deixar escrito porquê.', where: 'O relógio está na sala, entre as estantes. O quarto fica nas traseiras.',
      say: (s, m) => { const [h, n] = s.hora.split(':').map(Number); return noted(m, 'Relógio da sala') ? `O relógio da sala parou nas ${s.hora}.` : `Faltavam ${60 - n} minutos para as ${h + 1}. Eram ${s.hora}.`; } },
    { id: 'modo', side: true, ask: 'Como é que uma hora se escreve em quatro algarismos?', after: ['hora'], told: ['Escala da barreira, na casa dos cantoneiros', 'Chapa no portão da garganta', 'Teclas do cofre'],
      think: 'Os seguranças da serra escrevem as horas sempre da mesma maneira. Aprenderam com o patrão.', where: 'Vê como estão escritos os turnos, na casa dos cantoneiros.',
      say: () => 'Dois algarismos para as horas e dois para os minutos. As nove da manhã escrevem-se com um zero à frente.' },
    keys('Abre-o todas as manhãs à mesma hora, com o café na mão.'),
  ],
};
/** What the letter says, in words that have to be turned into a time. */
export const letter = (hora: string) => { const [h, m] = hora.split(':').map(Number); return `«Ivo: quando leres isto, já passei o portão. Olhei para o relógio da sala à saída. Faltavam ${60 - m} minutos para as ${h + 1}, e tu nem levantaste a cabeça. Devolve essa coisa. A.»`; };

// ---- the season in Luanda
/** Those in Maianga who could have talked. The lot says who did; each of the other three is cleared by one thing alone. */
export const MAIANGA = ['Edson', 'Calisto', 'Paulina', 'Tio Zeca'];
export const spoke = (s: Secret, k = 0) => MAIANGA[(Number(s.vez) + k) % 4];
const but = (n: string) => and(MAIANGA.filter((q) => q !== n));
export const maianga: Case = {
  title: 'Quem vendeu a hora',
  guide: true,
  ready: 'Já só sobra um nome. Vai dizê-lo à Dona Luzia',
  struck: (s, m) => ({
    ...(noted(m, 'Números de telefone, na banca do Edson') && noted(m, 'Maço de cigarros, debaixo do banco') ? { [spoke(s, 2)]: 'O número não acaba em 7', [spoke(s, 3)]: 'O número não acaba em 7' } : {}),
    ...(noted(m, 'A Dona Luzia, sobre o cofre') || noted(m, 'O Kota Moisés, sobre o cofre') ? { [spoke(s, 2)]: 'Nunca viu onde está o cofre' } : {}),
    ...(noted(m, 'Folha de quinta-feira, na casa de costura') || noted(m, 'O Kota Moisés, sobre quinta-feira') ? { [spoke(s, 1)]: 'Não estava lá na quinta-feira' } : {}),
  }),
  facts: [
    { id: 'quinta', ask: 'Quem estava na casa de costura na quinta-feira, quando a hora mudou?', told: ['Folha de quinta-feira, na casa de costura', 'O Kota Moisés, sobre quinta-feira'], at: [-18.95, -8.25], mark: 'Folha na parede',
      think: 'Vinte senhoras não falam da vida delas na rua. Quem soube da hora nova estava lá dentro. E uma casa que lida com kumbu dos outros aponta quem entra.', where: 'Lê a folha na parede da casa de costura, ao lado da máquina da Paulina.',
      say: (s) => `Estavam lá ${but(spoke(s, 1))}. ${spoke(s, 1)} não estava, por isso não podia saber.` },
    { id: 'cofre', ask: 'Quem é que já viu onde está o cofre?', told: ['A Dona Luzia, sobre o cofre', 'O Kota Moisés, sobre o cofre'], at: 'luzia',
      think: 'Vão entrar pelas traseiras, direitos ao quarto. Alguém lhes disse onde está. E esse alguém já lá entrou.', where: 'Pergunta à Dona Luzia quem a ajudou a pôr o cofre no quarto.',
      say: (s) => `Só ${but(spoke(s, 2))} entraram naquele quarto. ${spoke(s, 2)} nunca lá pôs os pés.` },
    { id: 'maco', ask: 'Que número apontou o homem do jornal?', told: ['Maço de cigarros, debaixo do banco'], at: [-11.6, -5.6], mark: 'Maço de cigarros',
      think: 'Quem vigia um dia inteiro fuma, espera e recebe chamadas. E quem recebe uma chamada importante aponta o número no que tem à mão.', where: 'Apanha o maço de cigarros, debaixo do banco do homem do jornal.',
      say: () => 'Só se lê o fim: acaba em 7.' },
    { id: 'numero', ask: 'Quem é que tem um número a acabar em 7?', after: ['maco'], told: ['Números de telefone, na banca do Edson'], at: [17.85, 6.35], mark: 'Lista de números',
      think: 'No bairro há sempre uma parede com os números de toda a gente.', where: 'Lê a lista de números, na parede da banca do Edson.',
      say: (s) => `Nesta rua só há dois assim: ${and([spoke(s), spoke(s, 1)].sort())}.` },
  ],
};

/** What the goldsmith of São Paulo likes best of all he has made, and how much gold there is in it. */
export const PECA: [string, string][] = [['a aliança dos pais', 'Dezoito quilates'], ['o cordão da avó', 'Ouro português, dezanove quilates e dois'], ['a medalha do padrinho', 'Catorze quilates'], ['o anel que fez aos doze anos', 'Nove quilates']];
export const LEI = ['750', '800', '585', '375'];
export const saopaulo: Case = {
  title: 'A gaveta do Mestre',
  facts: [
    { id: 'regra', ask: 'O que é que o Mestre usa como número?', told: ['O Nando, sobre a gaveta'], think: 'Não é uma data, nem um telefone. É um ourives: conta em ouro.', where: 'O Nando é que o viu abrir aquela gaveta.', say: () => 'É a lei da peça de que ele mais gosta: quanto ouro tem, em mil partes. São três algarismos.' },
    { id: 'peca', ask: 'De que peça é que ele mais gosta?', after: ['regra'], told: ['Fotografia na oficina do Mestre', 'O Tobias, sobre a peça do Mestre'], at: [-32.0, 1.6], think: 'Um homem orgulhoso pendura o orgulho na parede. E conta-o aos vizinhos.', where: 'Há uma fotografia na oficina dele. E o Tobias ouviu a história cem vezes.', say: (s) => `É ${PECA[Number(s.vez)][0]}. ${PECA[Number(s.vez)][1]}.` },
    { id: 'lei', ask: 'Que lei tem um ouro desses?', after: ['regra'], told: ['Tabela do ouro, na galeria'], at: [-28.2, 9.8], think: 'Quilates é o que se diz ao cliente. A lei é o que se grava na peça, e quem vende ouro tem de a mostrar.', where: 'Há uma tabela na parede da galeria, para o lado das chaves.', say: () => '9 quilates são 375. 14 são 585. 18 são 750. E o ouro português, 19,2, são 800.' },
  ],
};

/** The nine poles of Rangel: where each stands, whether its street runs north, and what hangs on it. */
export const POLES: Record<string, { at: [number, number]; side: boolean; has: [number, string, number][] }> = {
  A1: { at: [-6.6, 6.0], side: true, has: [[3, 'casas', 12]] }, A2: { at: [-6.6, 15.0], side: true, has: [[2, 'casas', 8], [1, 'igreja', 8]] }, A3: { at: [-6.6, 24.6], side: true, has: [[4, 'casas', 16]] },
  B1: { at: [-10.6, -4.5], side: false, has: [[1, 'posto médico', 12], [1, 'casa', 4]] }, B2: { at: [-21.0, -4.5], side: false, has: [[3, 'casas', 12]] }, B3: { at: [-31.4, -4.5], side: false, has: [[2, 'casas', 8], [1, 'bomba do fontanário', 6]] },
  C1: { at: [12.6, 3.5], side: false, has: [[1, 'padaria', 16]] }, C2: { at: [15.4, 12.4], side: true, has: [[3, 'casas', 12]] }, C3: { at: [15.4, 23.6], side: true, has: [[2, 'casas', 8]] },
};
export const TAPS = ['A2', 'B2', 'C1', 'A3'];
const own = (id: string) => POLES[id].has.reduce((n, h) => n + h[2], 0);
/** What the clamp shows at a pole: all that hangs on it and on those behind it, paid for or not. */
export const flow = (id: string, tap: string) => [1, 2, 3].filter((k) => k >= Number(id[1])).reduce((n, k) => n + own(id[0] + k) + (id[0] + k === tap ? 46 : 0), 0);
export const count = (id: string) => and(POLES[id].has.map(([n, w]) => (n > 1 ? `${COUNT[n].replace('uma', 'uma')} ${w}` : w === 'casa' ? 'uma casa' : w === 'igreja' ? 'a igreja' : w === 'padaria' ? 'a padaria' : w === 'posto médico' ? 'o posto médico' : 'a ' + w)));
const read = (m: Mission, id: string) => noted(m, `Medida no poste ${id}`);
/** The four gentlemen of the promenade: in which hand, which shoes, and what becomes of the case when he stops. Any two of the three tell them apart. */
export const MALAS = {
  MEN: ['O homem do jornal', 'O homem do telefone', 'O homem dos braços cruzados', 'O homem das mãos atrás das costas'],
  WAYS: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]] as [number, number, number][],
  look: (i: number) => { const [h, s, p] = MALAS.WAYS[i]; return `Leva a mala na mão ${h ? 'direita' : 'esquerda'}. Sapatos ${s ? 'pretos' : 'castanhos'}. Quando pára, ${p ? 'pousa a mala e afasta-se dela dois passos' : 'aperta a mala entre os pés'}.`; },
};
const who = (s: Secret) => MALAS.WAYS[Number(s.vez)];
export const baia: Case = {
  title: 'Qual deles leva a taça?',
  facts: [
    { id: 'mao', ask: 'Em que mão leva ele a mala?', told: ['O Kota Bernardo, sobre a mão'], think: 'O peso nota-se no corpo todo.', where: 'O Kota Bernardo pesca no pontão, e viu-os chegar.', say: (s) => `Na mão ${who(s)[0] ? 'direita' : 'esquerda'}.` },
    { id: 'sapatos', ask: 'De que cor são os sapatos dele?', told: ['O Kota Zé Graxa, sobre os sapatos'], think: 'Alguém lhe limpou os sapatos hoje.', where: 'O Kota Zé Graxa está no passeio, ao pé do palácio cor-de-rosa.', say: (s) => `São ${who(s)[1] ? 'pretos' : 'castanhos'}.` },
    { id: 'pousa', ask: 'O que é que ele faz à mala quando pára?', told: ['O Toy, sobre a maneira de pousar a mala'], think: 'Quem guarda uma coisa de valor tem um jeito de a pousar.', where: 'O Toy está nas rampas, do lado da Fortaleza.', say: (s) => (who(s)[2] ? 'Pousa-a e afasta-se dela dois passos.' : 'Aperta-a entre os pés.') },
    { id: 'homem', ask: 'Qual dos quatro faz isso tudo?', known: (m) => m.done.has('sabe:homem') || (MALAS.MEN.every((n) => noted(m, n)) && ['mao', 'sapatos', 'pousa'].filter((k) => m.done.has('sabe:' + k)).length >= 2), think: (m) => `Já olhaste bem para ${MALAS.MEN.filter((n) => noted(m, n)).length} dos quatro.`, where: 'Estão os quatro na Marginal, entre as rampas e o ensaio. Chega-te a uns metros e olha com atenção.', say: (s) => `${MALAS.MEN[Number(s.vez)]}.` },
  ],
};
export const rangel: Case = {
  title: 'A conta que não dá',
  facts: [
    { id: 'regra', ask: 'Como é que uma conta mostra uma puxada?', told: ['O Bento, sobre a conta'], think: 'Um cabo pintado não se vê. Mas o que passa por ele tem de sair de algum lado.', where: 'O Bento passou a vida a fazer essa conta.', say: () => 'O que entra num poste, menos o que segue para o seguinte, tem de ser o que as casas dele gastam. No último, o que entra é só o que lá está.' },
    { id: 'gasto', ask: 'Quanto gasta cada casa, e o resto?', after: ['regra'], told: ['Tabela do Bento'], at: [9.0, 18.0], think: 'Sem saber o que é normal, não se vê o que é demais.', where: 'Está na parede do Bento, por cima da bancada.', say: () => 'Casa 4, padaria 16, posto médico 12, igreja 8, bomba do fontanário 6.' },
    { id: 'linha', ask: 'Em qual das três linhas é que passa corrente a mais?', after: ['regra'], known: (m) => ['A1', 'B1', 'C1'].every((k) => read(m, k)) || read(m, TAPS[Number(m.s.secret.vez)][0] + '1'), think: (m) => { const n = ['A1', 'B1', 'C1'].filter((k) => read(m, k)); return n.length ? `Já mediste ${and(n)}. Os primeiros postes mostram a linha inteira.` : 'No primeiro poste de cada linha passa tudo o que a linha gasta. São três medidas.'; }, where: 'Mede o A1, o B1 e o C1.',
      say: (s) => { const l = TAPS[Number(s.vez)][0], n = [1, 2, 3].reduce((q, k) => q + own(l + k), 0); return `Na linha ${l} deviam passar ${n}. Passam ${n + 46}.`; } },
    { id: 'poste', ask: 'Em que poste dessa linha é que a conta falha?', after: ['linha', 'gasto'], known: (m) => { const t = TAPS[Number(m.s.secret.vez)], k = Number(t[1]); return read(m, t) && (k === 3 || read(m, t[0] + (k + 1))); }, think: 'Agora é poste a poste: o que marca este, menos o que marca o seguinte, e comparar com a chapa.', where: 'Mede os outros dois postes da mesma linha.',
      say: (s) => { const t = TAPS[Number(s.vez)], k = Number(t[1]), a = flow(t, t), b = k < 3 ? flow(t[0] + (k + 1), t) : 0; return k < 3 ? `No ${t} entram ${a} e seguem ${b}: ficam lá ${a - b}. As ligações do ${t} só gastam ${own(t)}. Sobram 46.` : `No ${t}, que é o último, entram ${a}. As ligações dele só gastam ${own(t)}. Sobram 46.`; } },
  ],
};
