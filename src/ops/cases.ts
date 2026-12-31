import type { Mission } from './mission';
import type { Secret } from './riddle';

/**
 * The safes open with a card, and every card is in somebody's keeping. What has to be thought out is who has it, and how to get it off him:
 * out of a pocket while he looks elsewhere, with a favour or some money, or from the place where the spare one was hidden.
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
}
export interface Case { title: string; facts: Fact[]; /** Each of its places is marked in turn, without his having to ask. */ guide?: boolean; /** Until then he does not even know what there is to look for. */ when?: (m: Mission) => boolean; /** Names that are out of the question by now, and why. */ ready?: string; struck?: (s: Secret, m: Mission) => Record<string, string> }
/** How far the thinking has got, as it stands in the notebook. */
export interface Reasoning { title: string; over: boolean; got: number; all: number; rows: { ask: string; text: string; ok: boolean; side: boolean }[] }

const noted = (m: Mission, t: string) => m.notes.some((n) => n.title === t);
const and = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const COUNT = ['', 'uma', 'duas', 'três', 'quatro'];
/** Has the card for this lock, or has opened it already. */
const held = (item: string, lock: string) => (m: Mission) => m.has.has(item) || m.done.has(lock);
/** The two questions a card asks: who has it, and how one gets it. */
const card = (title: string, item: string, lock: string, who: Omit<Fact, 'id' | 'ask'>, how: Omit<Fact, 'id' | 'ask' | 'after' | 'known' | 'say'>, when?: Case['when']): Case => ({
  title, guide: true, when,
  facts: [
    { id: 'quem', ask: 'Quem é que tem o cartão?', ...who, known: (m) => held(item, lock)(m) || !!who.told?.some((t) => noted(m, t)) },
    { id: 'como', ask: 'Como é que arranjo o cartão?', after: ['quem'], ...how, known: held(item, lock), say: () => 'Já está no teu bolso. Agora é só passá-lo.' },
  ],
});

export const luanda = card('O cofre do Dário', 'cartao_cofre', 'cofre',
  { told: ['Quadro da cozinha', 'O Abílio, sobre o cofre', 'Conversa no quiosque, sobre o cofre'], at: 'quadro', think: 'O Dário não anda com ele no bolso. Deixa-o a quem manda na casa quando ele não está.', where: 'Lê o quadro da cozinha.', say: () => 'A Dona Alda anda com ele no bolso. E há um suplente, na mesa do Dário, no VIP.' },
  { at: 'alda', think: 'Dois caminhos. Por trás da Dona Alda, quando ela estiver a ler, de costas, e sem ninguém a olhar. Ou de bandeja na mão até à mesa do Dário, no VIP: o suplente está ao lado do copo.', where: 'Tira o cartão à Dona Alda, por trás, ou vai buscar o suplente à mesa do VIP.' });
export const maiombe = card('O cofre do Moreira', 'cartao_cofre', 'cofre',
  { told: ['Os papagaios do Moreira', 'A Dona Lina, sobre o cofre', 'Plano das filmagens', 'O Paulino, sobre o cartão'], at: 'cozinheira', think: 'O Moreira quase nunca cá está. Alguém lhe vai buscar os papéis a casa, e essa pessoa tem de abrir o cofre.', where: 'Pergunta à Dona Lina o que ele guarda lá em cima.', say: () => 'Anda com o Evaristo, o ajudante, no bolso de trás. E o suplente está no porta-luvas do camião dos troncos.' },
  { at: 'ajudante', think: 'Dois caminhos. O Evaristo fez o turno da noite: come e dorme sozinho no quarto, ao lado da cozinha: o Imbondeiro avisa-te quando ele adormecer. Ou vai ao porta-luvas do camião dos troncos, ao pé da serração, quando ninguém estiver a olhar.', where: 'Tira o cartão ao Evaristo enquanto ele dorme, ou vai buscar o do porta-luvas do camião.' });
export const benguela = card('O cofre do Pimenta', 'cartao_cofre', 'cofre',
  { told: ['Bilhete na secretária da entrada', 'O que o escriturário vendeu'], at: [-24.6, -4.0], think: 'Um homem que perde tudo dá as coisas a guardar a quem trabalha para ele.', where: 'Lê o bilhete na secretária, à entrada dos Despachos.', say: () => 'O escriturário anda com ele no bolso. E o Pimenta tem outro.' },
  { at: 'escriturario', think: 'O escriturário não recebe há quatro meses: por cinco mil, esquece-se dele em cima da mesa. Ou tiras-lho do bolso, por trás, quando ele se levantar. O do Pimenta também serve, se te chegares às costas dele.', where: 'Compra o cartão ao escriturário, ou tira-lho do bolso.' });
export const huila = card('O cofre do Sarmento', 'cartao_cofre', 'cofre',
  { told: ['O secretário, sobre o cofre', 'Agenda'], at: 'agenda', think: 'Quem lhe trata dos papéis tem de abrir o cofre. E já houve outra pessoa a mandar nesta casa.', where: 'Lê a agenda dele, ao pé da porta da cozinha.', say: () => 'O secretário anda com um. O outro era da Amélia, a mulher que se foi embora.' },
  { at: 'carta', think: 'O secretário está na copa, a ler, e não larga a cadeira: chega-te por trás. Ou pensa na Amélia. Quem se vai embora zangada deixa as chaves para trás, e o quarto dela fica nas traseiras.', where: 'Procura o cartão da Amélia na mesinha do quarto, ou tira o do secretário.' });
/** Which of the suitcases it is has been found out; now it has to be opened. */
export const mala = card('O cofre do Faria', 'cartao_pasta', 'cofre10',
  { told: ['A Dona Graça, sobre o cofre do Faria', 'O que as câmaras mostram'], at: 'monitor', think: 'O Faria não confia em ninguém. Mas quem perde coisas tem sempre de dar uma cópia a guardar.', where: 'Vê as câmaras do 5.º andar, ou conversa com a Dona Graça.', say: () => 'O Faria anda com ele no bolso de trás. O outro está na gaveta da Dona Graça, no 5.º andar.' },
  { at: 'faria', think: 'Quando está à janela, o Faria não vê mais nada: chega-te por trás. Ou desce ao 5.º andar: há seis anos que ninguém leva um café à Dona Graça.', where: 'Tira o cartão ao Faria, por trás, ou leva um café à Dona Graça.' }, (m) => m.done.has('negocio') || m.story.act >= 3);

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

/** What the goldsmith of São Paulo likes best of all he has made. */
export const PECA: [string, string][] = [['a aliança dos pais', 'Dezoito quilates'], ['o cordão da avó', 'Ouro português, dezanove quilates e dois'], ['a medalha do padrinho', 'Catorze quilates'], ['o anel que fez aos doze anos', 'Nove quilates']];
export const saopaulo = card('A gaveta do Mestre', 'cartao_gaveta', 'gaveta',
  { told: ['O Nando, sobre a gaveta', 'O Nando, sobre os dois cartões'], at: 'nando', think: 'O Mestre foi levado de noite. O cartão dele ficou cá.', where: 'Pergunta ao Nando pela gaveta.', say: () => 'Está escondido na oficina, atrás da peça de que o Mestre mais gosta. E o Senhor Pena, que fez o fecho, ficou com outro.' },
  { at: 'foto_mestre', think: 'Um homem orgulhoso pendura o orgulho na parede: há uma fotografia na oficina dele. Ou então tira o do bolso do Senhor Pena, na banca das chaves, por trás.', where: 'Vê atrás da fotografia, na oficina do Mestre, ou tira o cartão ao Senhor Pena.' });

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
  title: 'Qual deles é o falso Palanca?',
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
