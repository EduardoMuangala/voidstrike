/**
 * What a mission is about today, in one breath, and what is needed for it in each part. It says what, never how: that is for the player to find out
 * and to choose. `by` names the tasks of story that settle it; `*` stands for the plan he has picked and all that belongs to it.
 */
export interface Need { text: string; by: string }
export interface Aim { /** The same in a few words, for the corner of the picture. */ short: string; today: string; needs: Need[][] }
const n = (text: string, by: string): Need => ({ text, by });
export const AIMS: Record<string, Aim> = {
  maianga: {
    short: 'Travar o assalto das cinco e meia',
    today: 'Às cinco e meia vão assaltar a poupança de vinte senhoras. Trava-os antes disso, sem mortos.',
    needs: [
      [n('Saber o que a Dona Luzia sabe', 'luzia'), n('Saber quem são os três que vigiam o largo', 'caras olho1 olho2 olho3')],
      [n('Saber quem lhes vendeu a hora', 'falou'), n('Saber por onde é que eles vêm', 'aperta0 aperta1 aperta2 aperta3')],
      [n('Uma maneira de os travar', '*')],
      [n('Apanhar o Faísca vivo', 'fecha1 fecha2 fecha3 fecha4'), n('Dar a notícia à Dona Luzia', 'fim')],
    ],
  },
  saopaulo: {
    short: 'Encontrar o Nando e tirá-lo daqui',
    today: 'O Nando anda escondido neste mercado, e há quem o procure. Encontra-o primeiro, e tira-o daqui.',
    needs: [
      [n('Saber o que aconteceu ao Mestre Firmino', 'papel tobias')],
      [n('Encontrar o esconderijo do Nando', 'marcas bate')],
      [n('A confiança do Nando', 'nando'), n('O caderno do Mestre, fechado na gaveta dele', 'gaveta'), n('Uma maneira de o tirar daqui', '*')],
      [n('Levar o Nando até ao candongueiro', 'leva sinal toca vai fim')],
    ],
  },
  rangel: {
    short: 'Acabar com o apagão',
    today: 'Alguém apaga a luz do bairro para ligar um forno. Descobre quem é, e acaba com isso esta noite.',
    needs: [
      [n('Saber o que se passa no posto médico', 'doutora'), n('Gasolina para o gerador', 'gasolina'), n('Uma vela para o gerador', 'vela gerador')],
      [n('Saber em que poste roubam a luz', 'pinca puxada'), n('Saber quem a rouba', 'cabo')],
      [n('Uma maneira de entrar na fundição', '*')],
      [n('Desligar o forno', 'entra forno'), n('Cortar o cabo da rua', 'corta0 corta1 corta2 corta3'), n('O molde da taça', 'molde'), n('Saber para onde levaram o Mestre', 'guia')],
    ],
  },
  baia: {
    short: 'Estragar o negócio no 10.º andar',
    today: 'Um falso Palanca vai assinar com o teu nome, no décimo andar da Torre Horizonte. Entra, sobe, estraga o negócio, traz a pasta do Faria, e foge pelo terraço.',
    needs: [
      [n('Saber qual dos quatro é o falso Palanca', 'tavares pistas olha quem'), n('Saber onde é a reunião', 'segue0 segue1 segue2 segue3')],
      [n('Uma maneira de entrar na torre', '*'), n('O crachá, que chama o elevador', 'farda credencial farda_t')],
      [n('A chave do arquivo', 'graca arquivo'), n('Ler o contrato', 'contrato'), n('O cartão do 10.º andar', 'decimo')],
      [n('Estragar o negócio', 'falso reuniao troca tecnica alarme'), n('O cartão do cofre do Faria', 'cartao_p'), n('A pasta que está no cofre', 'gabinete pasta')],
      [n('A chave do terraço', 'chave_t'), n('Chegar ao helicóptero em cinco minutos', 'piso11 piso12 embarca')],
    ],
  },
  mussulo: {
    short: 'Trazer o Mestre Firmino',
    today: 'O Mestre Firmino está preso do outro lado da baía. Vai buscá-lo, sem a festa dar por nada.',
    needs: [
      [n('Um barco emprestado', 'adao'), n('Gasolina para o motor', 'bidao encher'), n('Uma maneira de entrar na festa', '*')],
      [n('Chegar ao Mussulo', 'embarca boias')],
      [n('Saber qual deles é o Capitão', 'barman djs pes quem'), n('Saber o que a música esconde', 'martelo')],
      [n('A chave, que o Capitão traz ao pescoço', 'apanha'), n('Soltar o Mestre', 'livra fala'), n('Um caminho livre até ao pontão', 'parabens limpa limpa2 vai')],
    ],
  },
  luanda: {
    short: 'Tratar do Dário, sem ninguém dar por ti',
    today: 'O Dário tem no escritório a taça do chifre partido, e um telemóvel com as contas todas. Traz as duas coisas, e trata dele sem ninguém dar por ti.',
    needs: [
      [n('Saber como funciona o clube', 'guida pistas'), n('Uma maneira de entrar', '*')],
      [n('Passar por empregado', 'gelo sala'), n('Ouvir o que se diz nas mesas', 'escuta1 escuta2 escuta3'), n('Saber como se abre o escritório', 'escritorio')],
      [n('Entrar no escritório', 'cartao'), n('O que está no cofre', 'cofre'), n('Saber onde o Dário fica sozinho', 'agenda prepara'), n('Preparar o que escolheste', '*')],
      [n('Uma razão para ires ao pontão', 'faixa pontao'), n('Chamar a lancha', 'sinal'), n('Fazer o Dário aparecer', 'mala chama')],
      [n('Esperar que o Dário chegue', 'chega')],
    ],
  },
  maiombe: {
    short: 'Acabar com o estúdio do Moreira',
    today: 'É no estúdio do Moreira, do outro lado do rio, que se fazem as cópias. Entra, descobre como, e tira-o do caminho.',
    needs: [
      [n('Saber o que se passa na aldeia', 'bia pistas'), n('Uma maneira de entrar no estúdio', '*')],
      [n('Passar para lá da cerca', 'camiao ponte portao vau tronco rede')],
      [n('Parecer alguém da equipa', 'patio roupa nome almoco'), n('Saber quando é que o Moreira vem', 'sabe')],
      [n('Uma prova do que sai nos troncos', 'prova'), n('Saber como é a casa dele', 'queixa casa_como'), n('O cartão do cofre', 'segredo cartao'), n('Uma maneira de lá entrar', '* casa'), n('O que está no cofre', 'cofre envelope')],
      [n('Um sítio onde ele fique a jeito', 'plano *'), n('Fazê-lo vir até ti', 'chama')],
      [n('Esperar que o Moreira chegue', 'chega')],
    ],
  },
  benguela: {
    short: 'Prender o navio, e o Pimenta',
    today: 'Quarenta taças falsas embarcam hoje no Estrela do Sul. O navio não pode sair, e o Pimenta também não.',
    needs: [
      [n('Saber como funciona o porto', 'rosa pistas'), n('Uma maneira de entrar', '* entra')],
      [n('Saber o que faz o Pimenta sair da cidade', 'quando'), n('Uma maneira de subir ao navio', 'cartao camisa')],
      [n('Subir a bordo', 'sobe'), n('Uma prova do que vai no porão', 'porao'), n('Parar o navio', 'pergunta *')],
      [n('Esperar que o Pimenta venha ver', 'chega')],
    ],
  },
  huila: {
    short: 'Trazer a taça, e saber quem a roubou',
    today: 'A taça verdadeira está na casa do VIP, e quem a roubou passou lá a noite. Traz a taça e o contrato, e descobre quem foi.',
    needs: [
      [n('Gasolina para o jipe', 'gasolina atesta'), n('Saber quem sobe à casa, e como', 'lucas caminhos'), n('Uma maneira de passar a barreira', '*')],
      [n('Passar a barreira', 'sobe * colete bois guarda_guia diz_senha volta'), n('Chegar à casa do VIP', 'chega')],
      [n('Passar por alguém da casa', 'boiada corre beira entra farda'), n('Saber quem é a visita', 'quem'), n('Saber do cofre e das horas do VIP', 'mesa habitos sabe'), n('Preparar o que escolheste, e mandar acordá-lo', '* acorda avisado')],
      [],
    ],
  },
};
