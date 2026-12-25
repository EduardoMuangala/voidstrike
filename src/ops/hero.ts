/**
 * What the player himself says: a word when something hits him, and the haggling. Each line stands here as it is said in Luanda, in Portugal,
 * in Brazil and in English; the first is the one the recordings are looked up by.
 */
type Said = [ao: string, pt: string, br: string, en: string];
export type Cry = 'glass' | 'hurt' | 'bad' | 'fight' | 'down' | 'sleep' | 'dry' | 'load' | 'seen' | 'lost' | 'tired' | 'punch' | 'throw' | 'poor' | 'near' | 'better';
export const CRIES: Record<Cry, Said[]> = {
  hurt: [
    ['Porra! Esses gajos também são chatos!', 'Porra! Estes gajos também são chatos!', 'Porra! Esses caras são chatos demais!', 'Damn! These guys are a pain!'],
    ['Aiué! Essa doeu, pá!', 'Ai! Essa doeu, pá!', 'Ai! Essa doeu, cara!', 'Ow! That one hurt!'],
    ['Xé! Me acertaram, porra!', 'Eh! Acertaram-me, porra!', 'Ei! Me acertaram, porra!', 'Hey! They got me, damn it!'],
    ['Tás maluco ou quê? A minha camisa, muadiê!', 'Estás maluco ou quê? A minha camisa, homem!', 'Tá maluco, é? A minha camisa, cara!', 'Are you crazy? My shirt, man!'],
    ['Mas esse gajo não se cansa?', 'Mas este gajo não se cansa?', 'Mas esse cara não cansa?', 'Doesn\'t this guy ever get tired?'],
    ['Porra, pá! Ganha juízo!', 'Porra, pá! Ganha juízo!', 'Porra, cara! Toma juízo!', 'Damn, man! Get some sense!'],
  ],
  bad: [
    ['Tou mal, tou mal. Tenho de me esconder.', 'Estou mal, estou mal. Tenho de me esconder.', 'Tô mal, tô mal. Tenho que me esconder.', 'I\'m in bad shape. I have to hide.'],
    ['Aiué, minha mãe. Mais uma e fico aqui.', 'Ai, minha mãe. Mais uma e fico aqui.', 'Ai, minha mãe. Mais uma e eu fico aqui.', 'Oh, mother. One more and I\'m done.'],
    ['Respira, Palanca. Respira.', 'Respira, Palanca. Respira.', 'Respira, Palanca. Respira.', 'Breathe, Palanca. Breathe.'],
  ],
  fight: [
    ['Pronto. Já há maka.', 'Pronto. Já há sarilho.', 'Pronto. Deu confusão.', 'Here we go. Trouble.'],
    ['Eu só queria conversar, porra!', 'Eu só queria conversar, porra!', 'Eu só queria conversar, porra!', 'I only wanted to talk, damn it!'],
    ['Querem maka? Bora!', 'Querem sarilhos? Vamos!', 'Querem confusão? Bora!', 'You want trouble? Come on!'],
  ],
  down: [
    ['Menos um. Ele é que escolheu.', 'Menos um. Ele é que escolheu.', 'Menos um. Ele que escolheu.', 'One less. That was his choice.'],
    ['Podia ter ficado em casa.', 'Podia ter ficado em casa.', 'Podia ter ficado em casa.', 'He could have stayed home.'],
  ],
  sleep: [
    ['Dorme bem, brada.', 'Dorme bem, irmão.', 'Dorme bem, irmão.', 'Sleep well, brother.'],
    ['Descansa só. Amanhã te dói a cabeça.', 'Descansa. Amanhã dói-te a cabeça.', 'Descansa. Amanhã a cabeça dói.', 'Rest now. Your head will hurt tomorrow.'],
    ['Desculpa lá, kota. Não é nada pessoal.', 'Desculpa lá. Não é nada pessoal.', 'Foi mal, aí. Não é nada pessoal.', 'Sorry, friend. Nothing personal.'],
  ],
  dry: [
    ['Tou seco! Porra, logo agora!', 'Estou sem balas! Porra, logo agora!', 'Tô sem bala! Porra, logo agora!', 'I\'m out! Damn, of all times!'],
    ['Acabou! E agora, Palanca?', 'Acabou! E agora, Palanca?', 'Acabou! E agora, Palanca?', 'Empty! Now what, Palanca?'],
  ],
  load: [
    ['Calma só, tou a carregar.', 'Calma, estou a carregar.', 'Calma, tô carregando.', 'Easy now, I\'m reloading.'],
    ['Vai, vai, entra lá!', 'Vai, vai, entra lá!', 'Vai, vai, entra aí!', 'Come on, come on, go in!'],
  ],
  seen: [
    ['Ih. Aquele tá a olhar bué.', 'Ih. Aquele está a olhar muito.', 'Ih. Aquele tá olhando demais.', 'Uh-oh. That one\'s staring.'],
    ['Faz cara de nada, Palanca.', 'Faz cara de nada, Palanca.', 'Faz cara de paisagem, Palanca.', 'Look like nothing\'s wrong, Palanca.'],
  ],
  lost: [
    ['Bazaram. Ufa.', 'Foram-se embora. Ufa.', 'Foram embora. Ufa.', 'They\'re gone. Phew.'],
    ['Perderam-me. Assim é que é.', 'Perderam-me. Assim é que é.', 'Me perderam. Assim que é bom.', 'They lost me. That\'s how it\'s done.'],
  ],
  tired: [
    ['Já não tenho idade pra isso.', 'Já não tenho idade para isto.', 'Não tenho mais idade pra isso.', 'I\'m too old for this.'],
    ['Calma, Palanca. Isso não é corrida.', 'Calma, Palanca. Isto não é uma corrida.', 'Calma, Palanca. Isso não é corrida.', 'Easy, Palanca. It\'s not a race.'],
  ],
  punch: [
    ['Toma! Essa foi de borla.', 'Toma! Essa foi de graça.', 'Toma! Essa foi de graça.', 'Take that! It\'s on the house.'],
    ['Queres mais? Tem mais!', 'Queres mais? Há mais!', 'Quer mais? Tem mais!', 'Want more? There\'s more!'],
  ],
  throw: [['Olha o presente!', 'Olha o presente!', 'Olha o presente!', 'Here\'s a present!'], ['Segura isso!', 'Segura isso!', 'Segura isso!', 'Catch!']],
  poor: [
    ['Tou liso, pá. Preciso de fazer uns trocos.', 'Estou sem dinheiro, pá. Preciso de fazer uns trocos.', 'Tô duro, cara. Preciso fazer uns trocados.', 'I\'m broke. I need to make some money.'],
  ],
  near: [['Essa passou perto!', 'Essa passou perto!', 'Essa passou perto!', 'That was close!'], ['Xé! Quase!', 'Eh! Quase!', 'Ei! Quase!', 'Whoa! Almost!']],
  glass: [['Ups. Depois eu pago.', 'Ups. Depois pago.', 'Ops. Depois eu pago.', 'Oops. I\'ll pay for that later.'], ['Janela também é porta, né?', 'Uma janela também é uma porta, não é?', 'Janela também é porta, né?', 'A window\'s a door too, right?']],
  better: [['Tou melhor. Bora lá.', 'Estou melhor. Vamos lá.', 'Tô melhor. Bora lá.', 'I\'m better. Let\'s go.']],
};
/** How often each of them is heard, in seconds, and how much it matters: the more important one cuts the other short. */
const REST: Record<Cry, [number, number]> = { hurt: [3.2, 3], bad: [22, 4], fight: [50, 2], down: [14, 1], sleep: [16, 1], dry: [14, 3], load: [30, 1], seen: [45, 1], lost: [40, 1], tired: [80, 0], punch: [12, 1], throw: [12, 1], poor: [20, 2], near: [9, 2], glass: [25, 1], better: [60, 0] };

/** What is known about him at this moment. */
export interface Pulse { hp: number; hot: boolean; dry: boolean; loading: boolean; kills: number; kos: number; watched: boolean; winded: boolean; thrown: number; /** Somebody else is being listened to. */ quiet: boolean }
export class Hero {
  private was: Pulse | null = null;
  private last: Partial<Record<Cry, number>> = {};
  private turn: Partial<Record<Cry, number>> = {};
  private t = 0;
  private until = 0;
  private rank = 0;
  /** Says it, and returns how many seconds that takes. */
  private say: (text: string) => number;
  constructor(say: (text: string) => number) { this.say = say; }
  reset() { this.was = null; this.last = {}; this.until = 0; }
  /** Speaks if it is time for it, and nobody more important is speaking. */
  cry(k: Cry, quiet = false) {
    const [rest, rank] = REST[k], list = CRIES[k];
    if (this.t - (this.last[k] ?? -99) < rest || (this.t < this.until && rank <= this.rank) || (quiet && rank < 3)) return false;
    const n = this.turn[k] ?? Math.floor(Math.random() * list.length);
    this.turn[k] = (n + 1) % list.length;
    this.last[k] = this.t;
    this.rank = rank;
    this.until = this.t + this.say(list[n % list.length][0]) + 0.4;
    return true;
  }
  tick(dt: number, p: Pulse) {
    this.t += dt;
    const w = this.was;
    this.was = { ...p };
    if (!w || p.hp <= 0) return;
    if (p.hp < w.hp - 1.5) { if (p.hp < 34 && this.cry('bad')) return; this.cry('hurt'); return; }
    if (p.hot && !w.hot) this.cry('fight', p.quiet);
    if (!p.hot && w.hot) this.cry('lost', p.quiet);
    if (p.dry && !w.dry && p.hot) this.cry('dry');
    if (p.loading && !w.loading && p.hot && Math.random() < 0.5) this.cry('load', p.quiet);
    if (p.kills > w.kills) this.cry('down', p.quiet);
    if (p.kos > w.kos) this.cry(p.hot ? 'punch' : 'sleep', p.quiet);
    if (p.thrown > w.thrown) this.cry('throw', p.quiet);
    if (p.watched && !w.watched && !p.hot) this.cry('seen', p.quiet);
    if (p.winded && !w.winded) this.cry('tired', p.quiet);
    if (p.hp >= 99 && w.hp < 99 && w.hp > 40 && !p.hot && this.t - (this.last.bad ?? -99) < 90) this.cry('better', p.quiet);
  }
}

// ------------------------------------------------------------------ haggling
/** From this price on it is worth a try. */
export const WORTH = 1000;
export const cut = (n: number, k: number) => Math.max(500, Math.round((n * k) / 500) * 500);
const ONE = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze'], UNO = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
/** Prices as people say them; always in steps of five hundred. */
const pt = (n: number) => { const m = Math.floor(n / 1000), h = n % 1000 ? 'quinhentos' : ''; return m ? `${m > 1 ? ONE[m] + ' ' : ''}mil${h ? ' e ' + h : ''}` : h; };
const en = (n: number) => { const m = Math.floor(n / 1000), h = n % 1000 ? 'five hundred' : ''; return m ? `${UNO[m]} thousand${h ? ' ' + h : ''}` : h; };
/** How one speaks to somebody, going by his name. */
export type Kin = 'tia' | 'kota' | 'mano' | 'mana' | 'boss';
export const kin = (name: string): Kin => (/^(Dona|Mãe|Tia)\b/.test(name) ? 'tia' : /^(Mestre|Velho|Kota|Tio|Senhor)\b/.test(name) ? 'kota' : /^(Januário|Reis|Dulce)$/.test(name) ? 'boss' : /^(Lisete|Celeste|Joana|Paulina)$/.test(name) ? 'mana' : 'mano');
const ASK: Record<Kin, (n: number) => Said> = {
  tia: (n) => [`Tia, faz só por ${pt(n)}. Já me entendes, né?`, `Tia, faça-me isso por ${pt(n)}. Já me entende, não é?`, `Tia, faz por ${pt(n)}. A senhora me entende, né?`, `Auntie, make it ${en(n)}. You know how it is.`],
  kota: (n) => [`Ó kota, ${pt(n)} e ficamos amigos. A vida tá cara, pá.`, `Ó mestre, ${pt(n)} e ficamos amigos. A vida está cara.`, `Ô mestre, ${pt(n)} e a gente fica amigo. A vida tá cara.`, `Come on, old man, ${en(n)} and we're friends. Life's expensive.`],
  mano: (n) => [`Mano, baixa só pra ${pt(n)}. Somos da mesma banda.`, `Mano, baixa lá para ${pt(n)}. Somos do mesmo bairro.`, `Mano, baixa pra ${pt(n)}. A gente é do mesmo bairro.`, `Bro, bring it down to ${en(n)}. We're from the same block.`],
  mana: (n) => [`Mana, faz só por ${pt(n)}. Tu também sabes como é que a vida tá.`, `Mana, faz lá por ${pt(n)}. Tu também sabes como está a vida.`, `Mana, faz por ${pt(n)}. Você também sabe como tá a vida.`, `Sister, make it ${en(n)}. You know how life is.`],
  boss: (n) => [`Boss, com ${pt(n)} já pagas o jantar. Pensa só.`, `Chefe, com ${pt(n)} já paga o jantar. Pense bem.`, `Chefe, com ${pt(n)} já paga a janta. Pensa bem.`, `Boss, ${en(n)} buys you dinner. Think about it.`],
};
const YES: Record<Kin, (n: number) => Said> = {
  tia: (n) => [`Aiué, este menino! Tá bem, ${pt(n)}. Mas não diz a ninguém.`, `Ai, este menino! Está bem, ${pt(n)}. Mas não digas a ninguém.`, `Ai, esse menino! Tá bem, ${pt(n)}. Mas não conta pra ninguém.`, `Oh, this boy! All right, ${en(n)}. But don't tell anyone.`],
  kota: (n) => [`Tens boca, ndengue. ${cap(pt(n))}, e não se fala mais nisso.`, `Tens lábia, rapaz. ${cap(pt(n))}, e não se fala mais nisso.`, `Você tem lábia, rapaz. ${cap(pt(n))}, e não se fala mais nisso.`, `You've got a mouth on you, boy. ${cap(en(n))}, and that's the end of it.`],
  mano: (n) => [`Tu és chato, mano. ${cap(pt(n))}, e bazas daqui contente.`, `És chato, mano. ${cap(pt(n))}, e vais daqui contente.`, `Você é chato, mano. ${cap(pt(n))}, e vai embora contente.`, `You're a pain, bro. ${cap(en(n))}, and you leave happy.`],
  mana: (n) => [`Tens conversa, tu. ${cap(pt(n))}, e nem mais um kwanza de desconto.`, `Tens conversa, tu. ${cap(pt(n))}, e nem mais um kwanza de desconto.`, `Você tem lábia. ${cap(pt(n))}, e nem mais um kwanza de desconto.`, `Smooth talker. ${cap(en(n))}, and not one kwanza less.`],
  boss: (n) => [`Fala baixo. ${cap(pt(n))}, e nunca te vi.`, `Fala baixo. ${cap(pt(n))}, e nunca te vi.`, `Fala baixo. ${cap(pt(n))}, e nunca te vi.`, `Keep it down. ${cap(en(n))}, and I never saw you.`],
};
const NO: Record<Kin, Said> = {
  tia: ['Ó filho, com isso nem pago o candongueiro. O preço é esse.', 'Ó filho, com isso nem pago o transporte. O preço é esse.', 'Ô filho, com isso nem pago a condução. O preço é esse.', 'My son, that won\'t even pay my bus fare. The price is the price.'],
  kota: ['Amigos, amigos, negócios à parte. O preço é esse.', 'Amigos, amigos, negócios à parte. O preço é esse.', 'Amigos, amigos, negócios à parte. O preço é esse.', 'Friends are friends, business is business. That\'s the price.'],
  mano: ['Somos da mesma banda, mas a minha barriga é só minha. Não dá.', 'Somos do mesmo bairro, mas a minha barriga é só minha. Não dá.', 'A gente é do mesmo bairro, mas a minha barriga é só minha. Não dá.', 'Same block, bro, but I\'ve got my own belly to feed. No can do.'],
  mana: ['Sorriso bonito não paga renda, meu querido. O preço é esse.', 'Sorriso bonito não paga a renda, meu querido. O preço é esse.', 'Sorriso bonito não paga o aluguel, meu querido. O preço é esse.', 'A pretty smile doesn\'t pay the rent, darling. That\'s the price.'],
  boss: ['Tás a me ofender. O preço é esse, ou dá meia-volta.', 'Estás a ofender-me. O preço é esse, ou dá meia-volta.', 'Tá me ofendendo. O preço é esse, ou dá meia-volta.', 'You\'re insulting me. That\'s the price, or turn around.'],
};
export const DEAL: Said = ['Fechado. Toma lá.', 'Fechado. Aqui tem.', 'Fechado. Toma.', 'Deal. Here you go.'];
function cap(t: string) { return t[0].toUpperCase() + t.slice(1); }
/** What he offers, what they make of it, and what it costs in the end. */
export const haggle = (name: string, price: number) => { const k = kin(name), low = cut(price, 0.6), mid = cut(price, 0.75); return { ask: ASK[k](low), yes: YES[k](mid), no: NO[k], mid }; };
/** Prices that have been talked down already are not talked down again, and the small ones are not worth it. */
export const open = (pay: number | undefined, text: string) => !!pay && pay >= WORTH && cut(pay, 0.75) < pay && !/caf[eé]|birra|gasosa que|fechado|ficam/i.test(text);
