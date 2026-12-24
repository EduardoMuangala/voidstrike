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
  /** What he makes of it. */
  say: (s: Secret, m: Mission) => string;
  /** Helps to be sure, but one can do without. */
  side?: boolean;
}
export interface Case { title: string; facts: Fact[] }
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
export const maiombe: Case = {
  title: 'O cofre do Moreira',
  facts: [
    { id: 'regra', ask: 'Que conta é que ele faz para não se esquecer do código?', told: ['Plano das filmagens'], at: 'quadro',
      think: 'Fala sozinho, às voltas com as cenas do filme. E só confia no que está afixado à vista da equipa toda.', where: 'É no plano das filmagens, na cantina da equipa.',
      say: () => '«As três gigantes, pela ordem do filme, só a ponta de cada número. No fim, os que cantam.»' },
    { id: 'modo', side: true, ask: 'O que é que ele chama «a ponta» de um número?', after: ['regra'], told: ['Folha de outro filme'],
      think: 'Este não é o primeiro filme dele. Homem que usa um truque uma vez, usa-o duas.', where: 'Está na secretária dele, lá em cima.',
      say: () => 'No outro filme, as cenas 14, 27 e 65 e dois cães deram 4752. A ponta é o último algarismo. O fim é quantos eram.' },
    { id: 'arvores', ask: 'Que cenas têm as três árvores gigantes?', after: ['regra'],
      known: (m) => trees(m).length > 2,
      think: (m) => { const l = trees(m), n = l.length; return n ? `${n === 1 ? 'Uma já está' : 'Duas já estão'}: ${l.map((t) => t.toLowerCase()).join('; ')}. ${n === 1 ? 'Faltam duas' : 'Falta uma'}. As gigantes veem-se por cima das outras.` : 'Só há três que se veem por cima das outras todas. Quem filma marca os sítios.'; },
      where: 'Uma fica antes do rio, as outras duas do lado do estúdio.',
      say: (s) => `São as cenas ${and([s.a, s.b, s.c].map(Number).sort((x, y) => x - y).map(String))}, por ordem.` },
    { id: 'aves', ask: 'Quantos são os que cantam?', after: ['regra'], told: ['Ração das jaulas'], at: 'jaulas',
      think: 'Cantam quando amanhece, e comem à conta de alguém. Podes contá-los, ou contar o que comem.', where: 'Estão nas jaulas, a nascente do acampamento.',
      say: (s) => `A dois punhados por bico, são ${s.aves}.` },
    keys('Anda sempre a mexer nas máscaras acabadas de pintar.'),
  ],
};
const trees = (m: Mission) => m.notes.filter((n) => n.title.startsWith('Chapa numa árvore')).map((n) => n.title.slice(19) + n.text.replace('Está marcada para a', ',').replace('.', ''));
const boxes = (m: Mission) => m.notes.filter((n) => n.title === 'Contentor no pátio').map((n) => n.text.replace(/\D/g, ''));
export const benguela: Case = {
  title: 'O cofre do Pimenta',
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
  facts: [
    { id: 'quinta', ask: 'Quem estava na casa de costura na quinta-feira, quando a hora mudou?', told: ['Folha de quinta-feira, na casa de costura', 'O Kota Moisés, sobre quinta-feira'], at: [-19.2, -8.9],
      think: 'Vinte senhoras não falam da vida delas na rua. Quem soube da hora nova estava lá dentro. E uma casa que lida com kumbu dos outros aponta quem entra.', where: 'Há uma folha na parede, ao lado da máquina da Paulina.',
      say: (s) => `Estavam lá ${but(spoke(s, 1))}. ${spoke(s, 1)} não estava, por isso não podia saber.` },
    { id: 'cofre', ask: 'Quem é que já viu onde está o cofre?', told: ['A Dona Luzia, sobre o cofre', 'O Kota Moisés, sobre o cofre'], at: 'luzia',
      think: 'Vão entrar pelas traseiras, direitos ao quarto. Alguém lhes disse onde está. E esse alguém já lá entrou.', where: 'Pergunta à Dona Luzia quem a ajudou a pôr o cofre no quarto.',
      say: (s) => `Só ${but(spoke(s, 2))} entraram naquele quarto. ${spoke(s, 2)} nunca lá pôs os pés.` },
    { id: 'numero', ask: 'De quem é o número escrito no maço de cigarros?', known: (m) => noted(m, 'Maço de cigarros, debaixo do banco') && noted(m, 'Números de telefone, na banca do Edson'), at: [18.1, 6.4],
      think: (m) => (noted(m, 'Maço de cigarros, debaixo do banco') ? 'O número acaba em 7. Falta saber de quem. No bairro há sempre uma parede com os números de toda a gente.' : 'Quem vigia um dia inteiro fuma, espera e recebe chamadas. E quem recebe uma chamada importante aponta o número no que tem à mão.'),
      where: 'O homem do jornal deixou cair um maço debaixo do banco. E a lista dos números está na banca do Edson.',
      say: (s) => `Acaba em 7. Nesta rua só há dois assim: ${and([spoke(s), spoke(s, 1)].sort())}.` },
  ],
};
