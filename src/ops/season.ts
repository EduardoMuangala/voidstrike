import type { MissionDef } from './missions';

/**
 * The first season: one story, told in one order. It begins with a sewing machine in Luanda and ends in the village the cup was taken from.
 * No part can be played before the one it follows from.
 */
export interface Chapter { name: string; about: string; list: string[] }
export const CHAPTERS: Chapter[] = [
  { name: 'Luanda', about: 'Uma semana na cidade. Cada problema que resolves tem uma ponta solta, e a ponta leva ao bairro seguinte.', list: ['maianga', 'saopaulo', 'rangel', 'mussulo', 'luanda', 'baia'] },
  { name: 'Cabinda', about: 'O fio sai da cidade e sobe à floresta. É aqui que se fazem as cópias.', list: ['maiombe'] },
  { name: 'Lobito', about: 'As cópias descem ao mar. É aqui que embarcam, em teu nome.', list: ['benguela'] },
  { name: 'Huíla', about: 'O fim da estrada. A taça verdadeira, e quem abriu a arca.', list: ['huila'] },
];
/** How each part follows from the one before, and what it leaves open. */
export const THREAD: Record<string, { day: string; before: string; after: string }> = {
  maianga: { day: 'Dia 1, sábado', before: 'Encontras o que os outros perdem. Há vinte e cinco anos que procuras uma taça de ouro. Hoje o telefone tocou, e o trabalho parece pequeno.',
    after: 'Os assaltantes não queriam o dinheiro. Queriam a caixinha do falecido Abel: o punção com que ele e o Mestre Firmino marcavam o ouro. Dois chifres, como os da taça da tua aldeia.' },
  saopaulo: { day: 'Dia 3, segunda-feira', before: 'Levas no bolso o punção da Dona Luzia. O sócio do marido dela, o Mestre Firmino, tem banca neste mercado, e há três semanas que não atende o telefone.',
    after: 'O Nando está a salvo, e tu tens o caderno do Mestre. Ele foi levado numa noite sem luz, por não querer fazer um molde. No Rangel, a luz continua a faltar sempre à mesma hora.' },
  rangel: { day: 'Dia 4, terça-feira', before: 'O Nando viu levarem o Mestre Firmino quando a luz faltou no Rangel. Onde houver um forno a gastar tanta luz, está quem o levou.',
    after: 'O molde é o da Taça da Palanca. E a guia da fundição diz para onde levaram o Mestre: Mussulo, Casa das Palmeiras. «Só trabalha enquanto houver música.»' },
  mussulo: { day: 'Dia 5, quarta-feira', before: 'O Mestre Firmino está preso numa casa do Mussulo, onde há festa todas as noites para ninguém ouvir o martelo.',
    after: 'O Mestre está livre, e contou-te que a taça que o obrigaram a marcar tem um chifre partido. Levou-a um homem de óculos, para a festa de anos do Dário Fontes, no clube Maré Alta, na Ilha.' },
  baia: { day: 'Dia 9, domingo', before: 'O telemóvel do Dário marcava uma reunião no décimo andar da Torre Horizonte. O Faria vai assinar a venda das taças com o Palanca. O Palanca és tu, e ninguém te convidou.',
    after: 'O negócio não se fez. Na pasta do Faria estava a morada do Baltazar Moreira, no meio da floresta do Maiombe. O helicóptero que te tirou do terraço já vai a caminho.' },
  luanda: { day: 'Dia 7, sexta-feira', before: 'A taça que o Mestre Firmino marcou está no clube do Dário Fontes, na Ilha. Com ela provas que as outras são falsas. Ele já vendeu várias, e jura a cada cliente que a dele é a única.',
    after: 'Tens a taça do chifre partido, e o telemóvel do Dário. Lá dentro há três pagamentos ao Palanca. O teu nome. Dinheiro que nunca viste. E uma reunião: domingo, seis e meia, Torre Horizonte, décimo andar, com um senhor Faria.' },
  maiombe: { day: 'Dia 10, segunda-feira', before: 'O Dário só as vendia, e o Faria só as pagava. Quem as faz trabalha em Cabinda, num estúdio de cinema no meio da floresta. O helicóptero deixou-te na aldeia, do lado de cá do rio.',
    after: 'O caderno do Moreira diz por onde saem as cópias: o porto do Lobito, no navio Estrela do Sul, com o Duarte Pimenta. Cada carga vai assinada: Palanca.' },
  benguela: { day: 'Dia 13, quinta-feira', before: 'As cópias descem da floresta para o Lobito, e embarcam hoje à tarde. As cargas vão assinadas com o teu nome, por alguém que te conhece.',
    after: 'A lista de carga diz quem compra tudo: Ivo Sarmento, na Serra da Leba. E diz quem dá o visto: T. V., da mesma casa que te passa os trabalhos. No sábado o Sarmento vende a taça verdadeira.' },
  huila: { day: 'Dia 15, sábado', before: 'A taça verdadeira está na serra, e vai hoje a leilão. O T. V. que assina os papéis todos passou lá a noite. É a única manhã em que apanhas a taça e quem a roubou na mesma casa.',
    after: 'A taça saiu da serra contigo, e já sabes quem abriu a arca. Falta levá-la a casa.' },
};
/** Where a mission stands in the story, beginning with 1. */
export const place = (list: readonly MissionDef[], m: MissionDef) => list.indexOf(m) + 1;
/** Does the season have to be played in its order? For the time being every mission is open; set this to true to bring the order back. */
export const ORDERED: boolean = false;
/** What has to be finished first, or null when the way is free. What has been won once stays open. */
export function barred(list: readonly MissionDef[], best: Record<string, unknown>, m: MissionDef): MissionDef | null {
  if (!ORDERED || best[m.id]) return null;
  return list.slice(0, list.indexOf(m)).find((q) => !best[q.id]) ?? null;
}
