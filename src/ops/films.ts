/** What is told before a mission: one voice, a picture for every sentence. The words are recorded by the code of each picture. */
export interface Told { id: string; say: string }
export interface Film { title: string; told: Told[] }
export const FILMS: Record<string, Film> = {
  luanda: {
    title: 'A noite em que a música parou',
    told: [
      { id: 'HL-01', say: 'Eu tinha oito anos. E uma vez por ano, a minha aldeia não dormia.' },
      { id: 'HL-02', say: 'O meu avô Domingos tirava uma arca de baixo da cama. Lá dentro dormia uma máscara de ouro, com dois chifres compridos. A Máscara da Palanca.' },
      { id: 'HL-03', say: 'Ele punha a máscara e deixava de ser o meu avô. Era a palanca. Dançava, e a aldeia inteira dançava com ele.' },
      { id: 'HL-04', say: 'Eu segurava o candeeiro, para ele não perder o caminho. Ao meu lado estava o Tomás, mais velho, de óculos. Eu queria ser como ele.' },
      { id: 'HL-05', say: 'Até que houve uma noite em que a música parou.' },
      { id: 'HL-06', say: 'A arca estava aberta. E vazia. A porta não tinha um risco. Quem entrou sabia onde estava a chave.' },
      { id: 'HL-07', say: 'O meu avô não gritou. Sentou-se à porta de casa, e nunca mais dançou. Nem ele, nem ninguém.' },
      { id: 'HL-08', say: 'Antes de partir, deu-me um nome: Palanca. E pediu-me: «Não a tragas pelo ouro, meu filho. Trá-la para eles voltarem a dançar.»' },
      { id: 'HL-09', say: 'Passaram vinte e cinco anos. Vim para Luanda, e aprendi a encontrar o que os outros perdem.' },
      { id: 'HL-10', say: 'Ontem, nesta ilha, um homem de fato branco vendeu a máscara do meu avô. Anteontem, tinha vendido outra igual. Chama-se Dário Fontes.' },
      { id: 'HL-11', say: 'Jura a cada cliente que a dele é a única. E aponta tudo num telemóvel, fechado no cofre do escritório.' },
      { id: 'HL-12', say: 'Hoje a casa faz anos, e há festa até de manhã. Eu não venho dançar. Venho saber de onde vêm as máscaras. Desta vez, quem pára a música sou eu.' },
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
      { id: 'HM-06', say: 'Mas o dinheiro acabou antes do filme. E apareceu alguém com outra encomenda. Não queria cinema. Queria máscaras.' },
      { id: 'HM-07', say: 'De madeira oca, pintadas de ouro. Todas iguais. Todas com a cara da Palanca.' },
      { id: 'HM-08', say: 'O Anselmo, o melhor carpinteiro da aldeia, conhecia aquela cara. Pousou a ferramenta e disse que não. Pagaram-lhe seis meses de trabalho com um autógrafo.' },
      { id: 'HM-09', say: 'Foi para a cidade procurar pão. A Joana ficou à porta, à espera, com o filho a arder em febre.' },
      { id: 'HM-10', say: 'As máscaras saem daqui dentro de troncos ocos, doze em cada viagem. E a equipa, há três meses que não vê um salário.' },
      { id: 'HM-11', say: 'No telemóvel do Dário havia três pagamentos ao Palanca. Palanca sou eu. E nunca vi esse dinheiro.' },
      { id: 'HM-12', say: 'Quem anda a usar o meu nome está escrito num caderno, no cofre do Moreira. Hoje atravesso este rio. Por mim. E por um menino que ainda acredita que o filme acaba bem.' },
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
      { id: 'HB-08', say: 'Arranjou uma carga que nunca se queixa: caixas de cenários. Ninguém as abre. Lá dentro vai a cara da minha terra, em ouro falso.' },
      { id: 'HB-09', say: 'Esta tarde, o Estrela do Sul larga com quarenta máscaras. Se ele partir, o Duarte parte também.' },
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
      { id: 'HS-03', say: 'Lá dentro dormia a Máscara da Palanca. A verdadeira.' },
      { id: 'HS-04', say: 'O Lucas disse: «Isto tem dono.» O Ivo respondeu: «Agora tem.»' },
      { id: 'HS-05', say: 'Nesse dia acabou a amizade, e começou a fortuna.' },
      { id: 'HS-06', say: 'O Ivo Sarmento comprou a serra, a casa e o silêncio de toda a gente. Só a Amélia lhe dizia a verdade: «Devolve-a, Ivo. Essa coisa chora de noite.»' },
      { id: 'HS-07', say: 'Há nove anos, a meio de uma manhã, ela pegou na mala e foi-se embora. Ele nem levantou a cabeça.' },
      { id: 'HS-08', say: 'Depois parou o relógio da sala àquela hora. E nunca mais o deixou andar.' },
      { id: 'HS-09', say: 'Hoje, antes do sol, fecharam a estrada. Ele vai vender a máscara a quem der mais.' },
      { id: 'HS-10', say: 'O Dário, o Moreira e o Pimenta já caíram. Na lista, a seguir, estou eu. «Por fim, o Palanca.»' },
      { id: 'HS-11', say: 'Prometi uma coisa ao meu avô há vinte e cinco anos. Ele já não me vê chegar. Mas eu vou chegar.' },
      { id: 'HS-12', say: 'E naquela casa está também a resposta à pergunta que nunca me deixou dormir. Naquela noite, quem é que abriu a arca?' },
    ],
  },
};
/** Seconds a sentence takes when it is read calmly, with a breath after it. */
export const span = (say: string) => Math.max(4.5, say.split(/\s+/).length / 2.5 + 1.4 + (say.match(/[.?!»]\s/g)?.length ?? 0) * 0.3);
