import type { MapId } from './maps';

export interface MissionBeat {
  /** Fraction of enemies eliminated (0-1) that triggers this radio line. */
  at: number;
  speaker: string;
  line: string;
}

export interface Mission {
  id: string;
  number: number;
  title: string;
  location: string;
  /** Name of a POI already defined on the map (see maps.ts) — enemies spawn around it. */
  poi: string;
  map: MapId;
  enemies: number;
  briefing: { speaker: string; line: string }[];
  beats: MissionBeat[];
  outro: { speaker: string; line: string }[];
}

/**
 * KAI costa — ex-piloto de corrida recrutado pela VOID depois de um acidente que devia
 * tê-lo matado. Três missões, uma só noite: a VOID descobre que o "Porto Azul" não é
 * só contrabando — é o ponto de entrada de uma arma química chamada PÓ FANTASMA, e Kai
 * é o único operativo perto o suficiente para a parar antes do amanhecer.
 */
export const MISSIONS: Mission[] = [
  {
    id: 'porto',
    number: 1,
    title: 'LUZES NO PORTO',
    location: 'PORTO AZUL · SOLARIS',
    poi: 'PORTO AZUL',
    map: 'solaris',
    enemies: 6,
    briefing: [
      { speaker: 'COMANDO', line: 'Kai, temos um alerta no Porto Azul. Contentores a chegar fora de horas, sem registo, escolta armada.' },
      { speaker: 'KAI', line: 'Contrabando de novo? Achei que tínhamos limpo esta zona no mês passado.' },
      { speaker: 'COMANDO', line: 'Não é contrabando normal. Os sensores apanharam vestígios de um composto que não está em nenhuma base de dados nossa. Vai lá, confirma visualmente, neutraliza a escolta. Sem heróis — só precisamos de olhos no terreno.' },
      { speaker: 'KAI', line: 'Entendido. A caminho.' },
    ],
    beats: [
      { at: 0.34, speaker: 'KAI', line: 'Primeiros dois abatidos. Isto não é contrabando qualquer — estão bem equipados para transportadores de caixas.' },
      { at: 0.67, speaker: 'COMANDO', line: 'Kai, acabámos de identificar o composto: VX-FANTASMA. É uma arma química experimental. Dada como destruída há dois anos.' },
      { at: 0.67, speaker: 'KAI', line: 'Então alguém mentiu sobre a destruição. Ótimo. Vou acabar isto e levar uma amostra.' },
    ],
    outro: [
      { speaker: 'KAI', line: 'Porto limpo. Encontrei um contentor com o símbolo da VOID por baixo da tinta nova — alguém de dentro vendeu isto.' },
      { speaker: 'COMANDO', line: 'Isso explica como passou pelos nossos sensores sem alerta. Temos um nome: a carga ia para a Fábrica, no interior. Recomendo que vás já.' },
      { speaker: 'KAI', line: 'Vou. E desta vez quero saber quem assinou a autorização.' },
    ],
  },
  {
    id: 'fabrica',
    number: 2,
    title: 'O QUE RESTA DA FÁBRICA',
    location: 'FÁBRICA · SOLARIS',
    poi: 'FÁBRICA',
    map: 'solaris',
    enemies: 8,
    briefing: [
      { speaker: 'LUNA', line: 'Kai, sou eu. Vim à frente para a Fábrica tentar um acesso silencioso aos servidores... e caí numa emboscada. Estou escondida, mas não aguento muito.' },
      { speaker: 'KAI', line: 'Luna? Aguenta, vou a caminho. Mantém-te longe das janelas.' },
      { speaker: 'COMANDO', line: 'Kai, prioridade é extrair a Luna viva. Os servidores são secundários — mas se conseguires algo, trazes.' },
      { speaker: 'KAI', line: 'Vou trazer as duas coisas.' },
    ],
    beats: [
      { at: 0.38, speaker: 'LUNA', line: 'Estou a ouvir tiros a aproximar-se — és tu, certo? Diz-me que és tu.' },
      { at: 0.38, speaker: 'KAI', line: 'Sou eu. Fica onde estás, estou quase a chegar à tua posição.' },
      { at: 0.75, speaker: 'LUNA', line: 'Kai, acedi a um ficheiro antes de me apanharem. Tem uma assinatura... é de dentro do Comando. Alguém graduado.' },
    ],
    outro: [
      { speaker: 'LUNA', line: 'Obrigada por não me teres deixado ali. A sério.' },
      { speaker: 'KAI', line: 'Família não se deixa para trás. Agora, essa assinatura — temos nome?' },
      { speaker: 'LUNA', line: 'Parcial. O resto do ficheiro aponta para a Base Militar, a norte. Se há uma resposta completa, está lá.' },
      { speaker: 'COMANDO', line: 'Kai... essa base é nossa. Se há um traidor, está dentro de portas que nós abrimos. Vai com cuidado — não sabemos em quem confiar lá dentro.' },
    ],
  },
  {
    id: 'base',
    number: 3,
    title: 'CASA DIVIDIDA',
    location: 'BASE MILITAR · SOLARIS',
    poi: 'BASE MILITAR',
    map: 'solaris',
    enemies: 10,
    briefing: [
      { speaker: 'KAI', line: 'Comando, estou nos portões. Isto é a nossa base. Diz-me que não vou disparar contra os nossos.' },
      { speaker: 'COMANDO', line: 'Os registos de acesso foram todos apagados há uma hora. Quem está lá dentro agora não está autorizado por mim. Trata-os como hostis, Kai. Confirmado.' },
      { speaker: 'KAI', line: 'Entendido. A entrar.' },
    ],
    beats: [
      { at: 0.3, speaker: 'KAI', line: 'Estes não são soldados da VOID — as fardas são falsas. Alguém montou isto com cuidado.' },
      { at: 0.6, speaker: 'COMANDO', line: 'Kai, acabei de recuperar um log de acesso. A autorização do VX-FANTASMA tem a minha própria credencial... mas eu nunca a usei.' },
      { at: 0.6, speaker: 'KAI', line: 'Clonaram-te. Alguém com acesso suficiente para chegar perto de ti.' },
      { at: 0.85, speaker: 'COMANDO', line: 'Kai, atrás do gerador principal. É aí que a credencial foi usada fisicamente. Vai.' },
    ],
    outro: [
      { speaker: 'KAI', line: 'Zona limpa. Encontrei o terminal onde clonaram o teu acesso. Está queimado — apagaram tudo antes de fugir.' },
      { speaker: 'COMANDO', line: 'Fugir não é desaparecer. Vamos encontrá-los, Kai — mas esta noite, pára aqui. Salvaste o Porto, salvaste a Luna, e travaste o VX-FANTASMA antes de sair da ilha.' },
      { speaker: 'LUNA', line: 'Para um ex-piloto de corridas, não te safas nada mal com isto.' },
      { speaker: 'KAI', line: 'Entro primeiro, saio por último. Sempre foi esse o acordo.' },
    ],
  },
];

export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
