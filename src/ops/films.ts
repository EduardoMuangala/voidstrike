/**
 * What is told before a mission: one voice, a picture for every sentence. The words are recorded by the code of each picture.
 *
 * What it is all about: a village without a bank gave its savings, a ring at a time, to a goldsmith, who made one cup of them. Eleven villages
 * played football for it every year, and when there was gold enough it was to become a school. The night they won it, it was stolen. Now four
 * partners sell copies of it to people who each believe that theirs is the only one.
 */
export interface Told { id: string; say: string }
export interface Film { title: string; told: Told[] }
export const FILMS: Record<string, Film> = {
  maianga: {
    title: 'O fio',
    told: [
      { id: 'H1-01', say: 'Dizem que Luanda não dorme. É mentira. Dorme em pé, de olho aberto, como quem guarda a banca de outro.' },
      { id: 'H1-02', say: 'Cheguei cá há muitos anos, com uma mala, um nome emprestado, e uma promessa feita a um velho.' },
      { id: 'H1-03', say: 'Aprendi a cidade a pé. A Maianga ensinou-me a cumprimentar. O São Paulo, a regatear. O Rangel, a andar às escuras.' },
      { id: 'H1-04', say: 'E foi assim que ganhei fama: o homem que encontra o que os outros perdem. Um filho. Um camião. O rádio de um pai.' },
      { id: 'H1-05', say: 'Um dia ligou-me um homem que não disse quem era. Disse só: chama-me Imbondeiro. E trazia sempre uma morada.' },
      { id: 'H1-06', say: 'Nesta cidade nada acontece sozinho. Um assalto aqui. Uma luz que se apaga ali. Um ourives que não volta para casa.' },
      { id: 'H1-07', say: 'Puxas uma ponta, e vem o bairro seguinte agarrado. Seis bairros. Seis problemas. Um fio só.' },
      { id: 'H1-08', say: 'E ao fundo do fio, uma taça de ouro com dois chifres. A poupança de uma aldeia inteira. A minha. Procuro-a desde menino.' },
      { id: 'H1-09', say: 'O fio não acaba em Luanda. Sobe à floresta do Maiombe, onde se roda um filme que ninguém vê. Desce ao porto de Benguela, onde se carregam caixas que ninguém abre. E acaba no alto da Serra da Leba, onde a estrada se dobra sobre si mesma.' },
      { id: 'H1-10', say: 'Mas isso é depois. Hoje é sábado, na Maianga. E esta história começa com uma máquina de costura.' },
      { id: 'H1-11', say: 'Vinte senhoras guardaram o ano inteiro num cofre. Chama-se kixikila. Não tem papéis, não tem banco. Só tem confiança.' },
      { id: 'H1-12', say: 'Esta manhã, alguém enfiou um bilhete por baixo da porta. Tenho menos de uma hora para chegar primeiro do que eles.' },
    ],
  },
  saopaulo: {
    title: 'O homem que disse não',
    told: [
      { id: 'H2-01', say: 'O Mestre Firmino tem uma regra: ao ouro só se mente uma vez. Depois disso, ele nunca mais acredita em ti.' },
      { id: 'H2-02', say: 'Há quarenta anos que marca cada peça com dois chifres. É a assinatura dele. Quem a vê, nem pergunta se é verdadeira.' },
      { id: 'H2-03', say: 'Há três semanas, bateram-lhe à porta. Queriam a cópia de uma taça, com dois chifres no lugar das asas. Ele conhecia-a bem: foi ele que a fez. Disse que não.' },
      { id: 'H2-04', say: 'Voltaram no dia seguinte, com mais dinheiro. Ele voltou a dizer que não. E foi a pé para casa, como todos os dias.' },
      { id: 'H2-05', say: 'Nessa noite faltou a luz no Rangel. Quando voltou, a cama do Mestre ainda estava quente.' },
      { id: 'H2-06', say: 'O Nando, o aprendiz, viu tudo por uma frincha. Tem dezanove anos. Correu para o único sítio onde sabe viver.' },
      { id: 'H2-07', say: 'O mercado do São Paulo tem duzentas bancas e mil esconderijos. É um bom sítio para alguém se perder de propósito.' },
      { id: 'H2-08', say: 'Mas ele quer ser encontrado. Risca a marca do Mestre nos pilares, para quem a souber ler.' },
      { id: 'H2-09', say: 'Quatro homens andam de banca em banca, com a fotografia dele. Até agora, ninguém o viu. Neste mercado, ninguém ter visto é uma maneira de dizer.' },
      { id: 'H2-10', say: 'Às nove abrem os portões todos. Trago no bolso a única coisa em que ele pode acreditar.' },
    ],
  },
  rangel: {
    title: 'Oito e meia',
    told: [
      { id: 'H3-01', say: 'O Rangel sabe viver às escuras. Mas não sabia viver às escuras com hora marcada.' },
      { id: 'H3-02', say: 'Há três semanas que a luz falta todas as noites às oito e meia. Volta às dez para as nove. A Dona Zulmira aponta num papel. Não falhou uma.' },
      { id: 'H3-03', say: 'No posto médico há uma arca fria, com catorze frascos de insulina. Cada frasco tem um nome escrito. São catorze vizinhos, e é o que os mantém de pé.' },
      { id: 'H3-04', say: 'A arca tem uma bateria. Aguenta doze minutos. A luz falta vinte. Mais uma noite destas, e o remédio estraga-se todo. Faz tu a conta.' },
      { id: 'H3-05', say: 'O Bento, o eletricista, subiu a um poste para ver o que era. Encontrou um cabo que não era dele. Depois acordou no chão, com a perna partida, e ninguém acreditou.' },
      { id: 'H3-06', say: 'Para derreter metal é preciso muita força. Quem não quer que se saiba o que derrete, não pede contador. Rouba-a à rua inteira.' },
      { id: 'H3-07', say: 'O Mestre Firmino recusou-se a fazer um molde. Fizeram-no sem ele. Partiram nove. O décimo saiu.' },
      { id: 'H3-08', say: 'São dez para as oito. Daqui a quarenta minutos, o bairro apaga-se. Desta vez, há alguém à espera.' },
    ],
  },
  mussulo: {
    title: 'O que a música esconde',
    told: [
      { id: 'H4-01', say: 'Do embarcadouro da Ilha vê-se o Mussulo inteiro. De dia é uma linha de palmeiras. De noite, há três semanas, é uma festa.' },
      { id: 'H4-02', say: 'Cem pessoas, todas vestidas de branco. Peixe na brasa, luzes na areia, e uma ordem que ninguém percebe: a música nunca pode parar.' },
      { id: 'H4-03', say: 'Nem entre duas canções. Nem um segundo. O DJ acha que é mania de rico. Pagam-lhe bem, e ele não pergunta.' },
      { id: 'H4-04', say: 'Mas atrás de uma cerca, num barracão fechado, há um homem velho que trabalha ao ritmo da festa. Quando a música toca, ele bate. Quando ela falha, ele pára.' },
      { id: 'H4-05', say: 'Queriam a assinatura do Mestre Firmino. Têm-no preso por um tornozelo, e chamam-lhe convidado.' },
      { id: 'H4-06', say: 'O dono da casa chama-se Capitão. Está todas as noites na pista, no meio dos outros, vestido como os outros. Ninguém sabe dizer qual deles é.' },
      { id: 'H4-07', say: 'O Mestre Adão empresta-me o barco. Pede só uma coisa: se o motor tossir, que eu não perca tempo a rezar.' },
      { id: 'H4-08', say: 'Cinco boias. Um motor com mau feitio. E do outro lado, o homem que fez a taça da minha aldeia.' },
    ],
  },
  baia: {
    title: 'A cor da baía',
    told: [
      { id: 'H5-01', say: 'Há uma hora do dia em que Luanda inteira cabe numa curva. O sol desce atrás da Fortaleza, e a baía fica da cor do ouro.' },
      { id: 'H5-02', say: 'Quatro malas iguais. A mesma cor, as mesmas fivelas, o mesmo peso ao olhar. Três levam jornais velhos. Uma leva a taça.' },
      { id: 'H5-03', say: 'Quem inventou isto é esperto. Se alguém agarrar um dos quatro, os outros três continuam a andar.' },
      { id: 'H5-04', say: 'Chama-se Faria. Comprou as malas na mesma loja, e pagou a quatro homens para irem passear ao fim da tarde.' },
      { id: 'H5-05', say: 'Escolheu a quinta-feira. À quinta a avenida fecha, e os grupos de Carnaval vêm ensaiar. No meio de tanta gente, ninguém repara em ninguém.' },
      { id: 'H5-06', say: 'Mas há sempre quem repare. Um pescador, um engraxador, um rapaz de skate. E um fotógrafo que nunca se esqueceu de uma cara.' },
      { id: 'H5-07', say: 'Eu podia tirar-lhes a taça hoje. Ficava com ela na mão, e sem saber quem a encomendou. E é esse que eu procuro.' },
      { id: 'H5-08', say: 'Quatro homens de fato. Um deles vai mais cansado do que os outros. É esse.' },
    ],
  },
  luanda: {
    title: 'A noite em que a música parou',
    told: [
      { id: 'HL-01', say: 'Eu tinha oito anos. A minha aldeia não tinha banco, nem estrada, nem escola. Tinha uma taça.' },
      { id: 'HL-02', say: 'Durante trinta anos, cada família deu um bocadinho de ouro. Um brinco. Um anel. Uma moeda. Um ourives de Luanda juntou tudo numa peça só, e o meu avô Domingos guardava-a debaixo da cama.' },
      { id: 'HL-03', say: 'Uma vez por ano, onze aldeias jogavam à bola por ela. Um dia, com aquele ouro, ia fazer-se a escola.' },
      { id: 'HL-04', say: 'Nesse ano, o ouro já chegava. E a final ganhámo-la nós. O golo foi do Tomás, mais velho, de óculos. Eu era o apanha-bolas. Queria ser como ele.' },
      { id: 'HL-05', say: 'Festejámos até tarde. Até que, a meio da festa, a música parou.' },
      { id: 'HL-06', say: 'A arca estava aberta. E vazia. A porta não tinha um risco. Quem entrou sabia onde estava a chave.' },
      { id: 'HL-07', say: 'Ninguém acusou o meu avô. Foi pior: deixaram de lhe dar os bons-dias. E a escola nunca se fez.' },
      { id: 'HL-08', say: 'Antes de partir, deu-me a chave da arca, e pediu-me uma coisa só. «Não a tragas pelo ouro, meu filho. Trá-la pela escola. E para eu poder olhar as pessoas na cara.»' },
      { id: 'HL-09', say: 'Passaram vinte e cinco anos. Vim para Luanda, e aprendi a encontrar o que os outros perdem. Trabalho com o nome que tinha em campo: Palanca.' },
      { id: 'HL-10', say: 'Ontem, nesta ilha, um homem de fato branco vendeu a taça da minha aldeia. Anteontem, tinha vendido outra igual. Chama-se Dário Fontes.' },
      { id: 'HL-11', say: 'Jura a cada cliente que a dele é a única. E aponta tudo num telemóvel, fechado no cofre do escritório.' },
      { id: 'HL-12', say: 'Hoje a casa faz anos, e há festa até de manhã. Eu não venho dançar. Venho saber de onde vêm as cópias. Desta vez, quem pára a música sou eu.' },
    ],
  },
  maiombe: {
    title: 'O lençol branco',
    told: [
      { id: 'HM-01', say: 'O Baltazar Moreira também foi menino. Vendia amendoim à porta de um cinema, e via os filmes por um buraco na parede.' },
      { id: 'HM-02', say: 'Só via metade do ecrã. A outra metade, inventava.' },
      { id: 'HM-03', say: 'Há três anos chegou a esta floresta com uma câmara, um lençol branco e uma promessa.' },
      { id: 'HM-04', say: 'À noite esticou o lençol entre duas árvores, e a aldeia viu cinema pela primeira vez. Os candengues nem dormiram. De manhã, toda a gente quis trabalhar para ele.' },
      { id: 'HM-05', say: 'Cortaram, pintaram, carregaram. O filme ia contar a história deles.' },
      { id: 'HM-06', say: 'Mas o dinheiro acabou antes do filme. E apareceu alguém com outra encomenda. Não queria cinema. Queria taças.' },
      { id: 'HM-07', say: 'De madeira e gesso, pintadas de ouro. Todas iguais. Só lhes falta uma coisa: o nome da aldeia, que a verdadeira traz gravado no pé.' },
      { id: 'HM-08', say: 'O Anselmo, o melhor carpinteiro da aldeia, percebeu que aquilo era para enganar alguém. Pousou a ferramenta e disse que não. Pagaram-lhe seis meses de trabalho com um autógrafo.' },
      { id: 'HM-09', say: 'Foi para a cidade procurar pão. A Joana ficou à porta, à espera dele, com a mãe lá dentro a arder em febre.' },
      { id: 'HM-10', say: 'As taças saem daqui dentro de troncos ocos, doze em cada viagem. E a equipa, há três meses que não vê um salário.' },
      { id: 'HM-11', say: 'No telemóvel do Dário havia três pagamentos ao Palanca. Palanca sou eu. E nunca vi esse dinheiro.' },
      { id: 'HM-12', say: 'Quem anda a usar o meu nome está escrito num caderno, no cofre do Moreira. Hoje atravesso este rio. Por mim. E por uma aldeia que ainda espera que este filme acabe bem.' },
    ],
  },
  benguela: {
    title: 'Trezentos e doze navios',
    told: [
      { id: 'HB-01', say: 'Dois anos depois de a música parar, o meu pai embarcou neste cais. Prometeu que voltava pelo Natal.' },
      { id: 'HB-02', say: 'Eu vinha cá todas as tardes contar os navios. Contei trezentos e doze.' },
      { id: 'HB-03', say: 'Nessas tardes havia outro menino no cais. Descalço, a carregar sacos maiores do que ele. Chamava-se Duarte.' },
      { id: 'HB-04', say: 'Uma senhora que vendia fruta dava-lhe de comer fiado. E ele jurou-lhe: «Quando isto for meu, a mãe Rosa entra aqui sempre.»' },
      { id: 'HB-05', say: 'Cumpriu essa promessa. Foi a única.' },
      { id: 'HB-06', say: 'Comprou um camião. Depois dez. Depois, o porto inteiro passou a mexer quando ele telefonava.' },
      { id: 'HB-07', say: 'Hoje, o Duarte Pimenta já não sabe o nome de quem carrega por ele. Há quatro meses que não paga a ninguém.' },
      { id: 'HB-08', say: 'Arranjou uma carga que nunca se queixa: caixas de cenários. Ninguém as abre. Lá dentro vai a poupança da minha terra, em ouro falso, uma e outra vez.' },
      { id: 'HB-09', say: 'Esta tarde, o Estrela do Sul larga com quarenta taças. Se ele partir, o Duarte parte também.' },
      { id: 'HB-10', say: 'E esta avenida fica a contar navios. Como eu fiquei.' },
      { id: 'HB-11', say: 'Numa lista, fechada no cofre, está o nome de quem encomenda tudo. E ao lado de cada carga, outra vez, o meu.' },
      { id: 'HB-12', say: 'Eu já vi um navio levar demasiado. Este não sai.' },
    ],
  },
  huila: {
    title: 'O relógio parado',
    told: [
      { id: 'HS-01', say: 'O Lucas e o Ivo tinham uma banca de velharias. Vendiam relógios parados e rádios sem pilhas. Riam-se mais do que vendiam.' },
      { id: 'HS-02', say: 'Um dia, um rapaz de óculos trouxe-lhes uma arca. Tinha pressa, e não quis recibo.' },
      { id: 'HS-03', say: 'Lá dentro estava a Taça da Palanca. A verdadeira. Dois quilos e meio de ouro, e o nome da aldeia gravado no pé.' },
      { id: 'HS-04', say: 'O Lucas disse: «Isto tem dono.» O Ivo respondeu: «Agora tem.»' },
      { id: 'HS-05', say: 'Nesse dia acabou a amizade, e começou a fortuna.' },
      { id: 'HS-06', say: 'O Ivo Sarmento comprou a serra, a casa e o silêncio de toda a gente. Só a Amélia lhe dizia a verdade: «Devolve-a, Ivo. Isso não é uma taça. É a escola de alguém.»' },
      { id: 'HS-07', say: 'Há nove anos, a meio de uma manhã, ela pegou na mala e foi-se embora. Ele nem levantou a cabeça.' },
      { id: 'HS-08', say: 'Depois parou o relógio da sala àquela hora. E nunca mais o deixou andar.' },
      { id: 'HS-09', say: 'Hoje, antes do sol, fecharam a estrada. Ele vai vender a taça a quem der mais.' },
      { id: 'HS-10', say: 'O Dário, o Moreira e o Pimenta já caíram. Na lista, a seguir, estou eu. «Por fim, o Palanca.»' },
      { id: 'HS-11', say: 'Prometi uma coisa ao meu avô há vinte e cinco anos. Ele já não me vê chegar. Mas eu vou chegar.' },
      { id: 'HS-12', say: 'E naquela casa está também a resposta à pergunta que nunca me deixou dormir. Naquela noite, quem é que abriu a arca?' },
    ],
  },
  // after the last mission
  fim: {
    title: 'Os bons-dias',
    told: [
      { id: 'HF-01', say: 'Cheguei à aldeia num domingo, a pé, com um embrulho debaixo do braço. Vinte e cinco anos atrasado.' },
      { id: 'HF-02', say: 'Pousei a taça em cima da mesa. Ninguém disse nada. A Avó Catarina passou o dedo pelo nome da aldeia, letra a letra.' },
      { id: 'HF-03', say: 'Contei tudo. O cofre da Dona Luzia, a menina do Rangel, o martelo do Mussulo. E contei quem abriu a arca: o Tomás, o rapaz do golo.' },
      { id: 'HF-04', say: 'Então o mais velho levantou-se, foi até à porta do meu avô, e deu-lhe os bons-dias. Ao banco vazio. Depois foram todos, um por um.' },
      { id: 'HF-05', say: 'Vendemos a taça uma vez só, com recibo. Assinou a aldeia inteira.' },
      { id: 'HF-06', say: 'O Mestre Firmino fez outra, de madeira, para se jogar à bola. Esta, toda a gente sabe que é de pau.' },
      { id: 'HF-07', say: 'A escola tem quatro salas e uma janela virada para o campo. Por cima da porta há um nome. O meu avô já pode olhar as pessoas na cara.' },
      { id: 'HF-08', say: 'Quem encontra o que os outros perdem nunca tem descanso. Ontem o telefone voltou a tocar. E não era o Imbondeiro.' },
    ],
  },
};
/** Seconds a sentence takes when it is read calmly, with a breath after it. */
export const span = (say: string) => Math.max(4.5, say.split(/\s+/).length / 2.5 + 1.4 + (say.match(/[.?!»]\s/g)?.length ?? 0) * 0.3);
