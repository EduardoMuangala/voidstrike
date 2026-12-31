/**
 * What is said on the telephone before every mission, and what is shouted in the street. Each line stands here as it is said in Angola, in Portugal,
 * in Brazil and in English; the first is the one the recordings are looked up by.
 */
export type Said = [ao: string, pt: string, br: string, en: string];
/** `sheet`: what comes into view beside the telephone while this is said. */
export interface Told { say: Said; sheet?: 'hoje' | 'precisas' | 'regras' }
const FIRST: Said = ['Palanca, muita atenção. Escuta tudo até ao fim, porque só digo isto uma vez. Temos missão.', 'Palanca, muita atenção. Ouve tudo até ao fim, porque só digo isto uma vez. Temos missão.', 'Palanca, muita atenção. Escuta tudo até o fim, porque só vou dizer uma vez. Temos missão.', 'Palanca, listen carefully. Hear me out, because I will only say this once. We have a mission.'];
const LAST: Said[] = [
  ['Fala com as pessoas da rua. Tudo o que te contarem, guarda no caderno. Às vezes é o pormenor mais pequeno que resolve a missão.', 'Fala com as pessoas da rua. Tudo o que te contarem, guarda no caderno. Às vezes é o pormenor mais pequeno que resolve a missão.', 'Fala com as pessoas da rua. Tudo o que te contarem, guarda no caderno. Às vezes é o menor detalhe que resolve a missão.', 'Talk to people in the street. Whatever they tell you, keep it in your notebook. Sometimes the smallest detail settles the mission.'],
  ['E não te esqueças: nós somos estratégicos. Não dês pistas de quem és, nem do que andas a fazer. Um erro teu compromete a missão inteira.', 'E não te esqueças: nós somos estratégicos. Não dês pistas de quem és, nem do que andas a fazer. Um erro teu compromete a missão inteira.', 'E não esquece: nós somos estratégicos. Não dá pista de quem você é, nem do que está fazendo. Um erro seu compromete a missão inteira.', 'And remember, we are strategists. Give nobody a hint of who you are or what you are doing. One mistake compromises the whole mission.'],
  ['É tudo. Agora vai, com cabeça e sem pressa.', 'É tudo. Agora vai, com cabeça e sem pressa.', 'É isso. Agora vai, com cabeça e sem pressa.', 'That is all. Now go. Use your head, and take your time.'],
];
const OWN: Record<string, [Said, Said]> = {
  maianga: [
    ['Estás no largo da Maianga. Às cinco e meia vão assaltar a poupança de vinte senhoras. Trava-os antes disso, e sem mortos.', 'Estás no largo da Maianga. Às cinco e meia vão assaltar a poupança de vinte senhoras. Trava-os antes disso, e sem mortos.', 'Você está no largo da Maianga. Às cinco e meia vão assaltar a poupança de vinte senhoras. Impede isso antes, e sem mortos.', 'You are in Maianga square. At half past five, somebody will rob the savings of twenty women. Stop them before that, and nobody dies.'],
    ['Começa pela Dona Luzia, na casa cor-de-rosa. Ela sabe do aviso. Depois descobre quem anda a vigiar o largo.', 'Começa pela Dona Luzia, na casa cor-de-rosa. Ela sabe do aviso. Depois descobre quem anda a vigiar o largo.', 'Começa pela Dona Luzia, na casa cor-de-rosa. Ela sabe do aviso. Depois descobre quem está vigiando o largo.', 'Start with Dona Luzia, in the pink house. She knows about the warning. Then find out who is watching the square.'],
  ],
  saopaulo: [
    ['Estás no mercado de São Paulo. O Nando, o aprendiz do Mestre Firmino, anda aí escondido, e há mais gente à procura dele. Encontra-o primeiro.', 'Estás no mercado de São Paulo. O Nando, o aprendiz do Mestre Firmino, está aí escondido, e há mais gente à procura dele. Encontra-o primeiro.', 'Você está no mercado de São Paulo. O Nando, aprendiz do Mestre Firmino, está escondido aí, e tem mais gente atrás dele. Encontra ele primeiro.', 'You are at São Paulo market. Nando, Master Firmino\'s apprentice, is hiding there, and others are looking for him. Find him first.'],
    ['Vai à banca do Mestre Firmino e percebe o que lhe aconteceu. Quem trabalha ali ao lado viu tudo. Só não fala com qualquer um.', 'Vai à banca do Mestre Firmino e percebe o que lhe aconteceu. Quem trabalha ali ao lado viu tudo. Só não fala com qualquer um.', 'Vai até a banca do Mestre Firmino e entende o que aconteceu com ele. Quem trabalha ali do lado viu tudo. Só não fala com qualquer um.', 'Go to Master Firmino\'s stall and find out what happened to him. Whoever works next to it saw everything. They just do not talk to anybody.'],
  ],
  rangel: [
    ['Estás no Rangel. Todas as noites, à mesma hora, alguém apaga a luz do bairro para ligar um forno. Descobre quem é, e acaba com isso hoje.', 'Estás no Rangel. Todas as noites, à mesma hora, alguém apaga a luz do bairro para ligar um forno. Descobre quem é, e acaba com isso hoje.', 'Você está no Rangel. Toda noite, na mesma hora, alguém apaga a luz do bairro para ligar um forno. Descobre quem é, e acaba com isso hoje.', 'You are in Rangel. Every night at the same hour, somebody cuts the lights of the neighbourhood to run a furnace. Find out who, and end it today.'],
    ['Primeiro o posto médico: há gente lá dentro que precisa de luz já. A doutora diz-te o que falta. Quem ajuda o bairro, ouve o bairro.', 'Primeiro o posto médico: há gente lá dentro que precisa de luz já. A doutora diz-te o que falta. Quem ajuda o bairro, ouve o bairro.', 'Primeiro o posto médico: tem gente lá dentro que precisa de luz já. A doutora te diz o que falta. Quem ajuda o bairro, ouve o bairro.', 'First the clinic: people in there need light right now. The doctor will tell you what is missing. Help the neighbourhood, and it will talk to you.'],
  ],
  mussulo: [
    ['O Mestre Firmino está vivo, mano. Está preso no Mussulo, do outro lado da baía, no meio de uma festa. Vai buscá-lo, sem a festa dar por nada.', 'O Mestre Firmino está vivo. Está preso no Mussulo, do outro lado da baía, no meio de uma festa. Vai buscá-lo, sem a festa dar por nada.', 'O Mestre Firmino está vivo. Está preso no Mussulo, do outro lado da baía, no meio de uma festa. Vai buscar ele, sem a festa perceber nada.', 'Master Firmino is alive. He is locked up on Mussulo, across the bay, in the middle of a party. Bring him back without the party noticing.'],
    ['Precisas de um barco, de gasolina e de uma maneira de entrar na festa. Está tudo aí no embarcadouro, com quem lá trabalha.', 'Precisas de um barco, de gasolina e de uma maneira de entrar na festa. Está tudo aí no embarcadouro, com quem lá trabalha.', 'Você precisa de um barco, de gasolina e de um jeito de entrar na festa. Está tudo aí no embarcadouro, com quem trabalha lá.', 'You need a boat, petrol, and a way into the party. It is all there at the landing, with the people who work on it.'],
  ],
  baia: [
    ['Estás na Marginal, na Baía de Luanda. Às seis e meia, no décimo andar da Torre Horizonte, um homem vai assinar com o teu nome. Entra naquele prédio, estraga o negócio, e traz-me a pasta do Faria.', 'Estás na Marginal, na Baía de Luanda. Às seis e meia, no décimo andar da Torre Horizonte, um homem vai assinar com o teu nome. Entra naquele prédio, estraga o negócio, e traz-me a pasta do Faria.', 'Você está na Marginal, na Baía de Luanda. Às seis e meia, no décimo andar da Torre Horizonte, um homem vai assinar com o seu nome. Entra naquele prédio, estraga o negócio, e me traz a pasta do Faria.', 'You are on the Marginal, by the Bay of Luanda. At half past six, on the tenth floor of the Horizonte Tower, a man will sign with your name. Get into that building, ruin the deal, and bring me Faria\'s folder.'],
    ['Andam quatro homens iguais na Marginal, e só um é o falso Palanca. Começa pelo Senhor Tavares, o fotógrafo. E não te preocupes com a saída: quando tiveres a pasta, vou buscar-te ao telhado.', 'Andam quatro homens iguais na Marginal, e só um é o falso Palanca. Começa pelo Senhor Tavares, o fotógrafo. E não te preocupes com a saída: quando tiveres a pasta, vou buscar-te ao telhado.', 'Tem quatro homens iguais na Marginal, e só um é o falso Palanca. Começa pelo Senhor Tavares, o fotógrafo. E não se preocupa com a saída: quando você tiver a pasta, eu te busco no telhado.', 'There are four men who look alike on the Marginal, and only one is the false Palanca. Start with Senhor Tavares, the photographer. And do not worry about the way out: once you have the folder, I will fetch you from the roof.'],
  ],
  luanda: [
    ['Estás na Ilha de Luanda. O Dário Fontes faz anos, e vende cópias da taça no clube dele, esta noite. Trata dele, e traz-me o telemóvel das contas.', 'Estás na Ilha de Luanda. O Dário Fontes faz anos, e vende cópias da taça no clube dele, esta noite. Trata dele, e traz-me o telemóvel das contas.', 'Você está na Ilha de Luanda. O Dário Fontes faz aniversário, e vende cópias da taça no clube dele, hoje à noite. Cuida dele, e me traz o celular das contas.', 'You are on the Ilha de Luanda. It is Dário Fontes\' birthday, and he is selling copies of the cup in his club tonight. Take care of him, and bring me the phone with the accounts.'],
    ['À porta revistam toda a gente. Por isso não corras para lá. A Tia Guida, no quiosque, conhece aquela casa por dentro. Começa por ela.', 'À porta revistam toda a gente. Por isso não corras para lá. A Tia Guida, no quiosque, conhece aquela casa por dentro. Começa por ela.', 'Na porta revistam todo mundo. Então não corre para lá. A Tia Guida, no quiosque, conhece aquela casa por dentro. Começa por ela.', 'They search everybody at the door, so do not rush in. Auntie Guida, at the kiosk, knows that house from the inside. Start with her.'],
  ],
  maiombe: [
    ['Estás no Maiombe, em Cabinda. Do outro lado do rio, o Moreira diz que faz um filme. O que ele faz são as cópias da taça. Entra, descobre como, e tira-o do caminho.', 'Estás no Maiombe, em Cabinda. Do outro lado do rio, o Moreira diz que faz um filme. O que ele faz são as cópias da taça. Entra, descobre como, e tira-o do caminho.', 'Você está no Maiombe, em Cabinda. Do outro lado do rio, o Moreira diz que faz um filme. O que ele faz são as cópias da taça. Entra, descobre como, e tira ele do caminho.', 'You are in Maiombe, in Cabinda. Across the river, Moreira says he is making a film. What he makes is the copies of the cup. Get in, find out how, and get him out of the way.'],
    ['Na aldeia sabem quem passa e a que horas. Fala com a Mamã Bia, e descobre uma maneira de atravessar o rio sem passares pela revista.', 'Na aldeia sabem quem passa e a que horas. Fala com a Mamã Bia, e descobre uma maneira de atravessar o rio sem passares pela revista.', 'Na aldeia sabem quem passa e a que horas. Fala com a Mamã Bia, e descobre um jeito de atravessar o rio sem passar pela revista.', 'The village knows who crosses, and when. Talk to Mama Bia, and find a way over the river that avoids the search.'],
  ],
  benguela: [
    ['Estás no porto do Lobito. Hoje embarcam quarenta taças falsas no Estrela do Sul. O navio não pode sair, e o Duarte Pimenta também não.', 'Estás no porto do Lobito. Hoje embarcam quarenta taças falsas no Estrela do Sul. O navio não pode sair, e o Duarte Pimenta também não.', 'Você está no porto do Lobito. Hoje embarcam quarenta taças falsas no Estrela do Sul. O navio não pode sair, e o Duarte Pimenta também não.', 'You are at the port of Lobito. Forty false cups are being loaded onto the Estrela do Sul today. The ship must not leave, and neither must Duarte Pimenta.'],
    ['Sem passe não entras. Mas os bares e as lojas em frente ao portão vivem do porto. Ouve quem lá está, e arranja a tua maneira de entrar.', 'Sem passe não entras. Mas os bares e as lojas em frente ao portão vivem do porto. Ouve quem lá está, e arranja a tua maneira de entrar.', 'Sem passe você não entra. Mas os bares e as lojas em frente ao portão vivem do porto. Escuta quem está lá, e arranja o seu jeito de entrar.', 'You will not get in without a pass. But the bars and shops across from the gate live off the port. Listen to them, and find your own way in.'],
  ],
  huila: [
    ['Estás na Huíla, ao pé da Serra da Leba. Hoje subimos à serra. O VIP está lá em cima, com a taça verdadeira. Chega até ele, sem chamar a atenção de ninguém.', 'Estás na Huíla, ao pé da Serra da Leba. Hoje subimos à serra. O VIP está lá em cima, com a taça verdadeira. Chega até ele, sem chamar a atenção de ninguém.', 'Você está na Huíla, ao pé da Serra da Leba. Hoje a gente sobe a serra. O VIP está lá em cima, com a taça verdadeira. Chega até ele, sem chamar a atenção de ninguém.', 'You are in Huíla, at the foot of Serra da Leba. Today we go up the mountain. The VIP is up there with the real cup. Reach him without drawing anybody\'s attention.'],
    ['O jipe está seco, por isso arranja gasolina. E há uma barreira na estrada: descobre na aldeia como é que se passa. O Velho Lucas sabe mais do que parece.', 'O jipe está sem gasolina, por isso arranja alguma. E há uma barreira na estrada: descobre na aldeia como é que se passa. O Velho Lucas sabe mais do que parece.', 'O jipe está sem gasolina, então arranja um pouco. E tem uma barreira na estrada: descobre na aldeia como se passa. O Velho Lucas sabe mais do que parece.', 'The jeep is dry, so find some petrol. And there is a barrier on the road: ask in the village how one gets through. Old Lucas knows more than he lets on.'],
  ],
};
/** Everything that is said on the telephone before this mission. */
export const call = (id: string): Told[] => { const o = OWN[id]; return o ? [{ say: FIRST }, { say: o[0], sheet: 'hoje' }, { say: o[1], sheet: 'precisas' }, { say: LAST[0], sheet: 'regras' }, { say: LAST[1] }, { say: LAST[2] }] : []; };

/** What he says when he calls again in the middle of a mission, or is called: how it begins, that one is close, that there is no more to say, and how it ends. */
export type Again = 'parado' | 'perto' | 'liga' | 'nada' | 'fim';
export const AGAIN: Record<Again, Said[]> = {
  parado: [
    ['Palanca, sou eu, o Imbondeiro. Estás parado há muito tempo. O que é que se passa?', 'Palanca, sou eu, o Imbondeiro. Estás parado há muito tempo. O que é que se passa?', 'Palanca, sou eu, o Imbondeiro. Você está parado há muito tempo. O que está acontecendo?', 'Palanca, it is me, Imbondeiro. You have been standing still for a long time. What is going on?'],
    ['Palanca, não te vejo a avançar. Passa-se alguma coisa? Ouve bem o que te vou dizer.', 'Palanca, não te vejo a avançar. Passa-se alguma coisa? Ouve bem o que te vou dizer.', 'Palanca, não estou vendo você avançar. Aconteceu alguma coisa? Escuta bem o que vou te dizer.', 'Palanca, you are not getting anywhere. Is something wrong? Listen closely to what I am about to tell you.'],
    ['Ainda estás aí? Quem fica muito tempo no mesmo sítio dá nas vistas. Faz assim.', 'Ainda estás aí? Quem fica muito tempo no mesmo sítio dá nas vistas. Faz assim.', 'Você ainda está aí? Quem fica muito tempo no mesmo lugar chama atenção. Faz assim.', 'Are you still there? Whoever stays in one place too long gets noticed. Do this.'],
    ['Perdeste o fio à história, Palanca? Acontece aos melhores. Eu digo-te por onde é.', 'Perdeste o fio à história, Palanca? Acontece aos melhores. Eu digo-te por onde é.', 'Perdeu o fio da história, Palanca? Acontece com os melhores. Eu te digo por onde é.', 'Lost the thread, Palanca? It happens to the best. I will tell you the way.'],
  ],
  perto: [
    ['Estás mesmo ao pé, Palanca. Olha bem à tua volta.', 'Estás mesmo ao pé, Palanca. Olha bem à tua volta.', 'Você está bem perto, Palanca. Olha bem ao seu redor.', 'You are right next to it, Palanca. Take a good look around.'],
    ['Estás quente. É aí, a poucos passos de ti.', 'Estás quente. É aí, a poucos passos de ti.', 'Está quente. É aí, a poucos passos de você.', 'You are warm. It is right there, a few steps from you.'],
  ],
  liga: [
    ['Diz, Palanca. Mas fala baixo.', 'Diz, Palanca. Mas fala baixo.', 'Fala, Palanca. Mas fala baixo.', 'Go ahead, Palanca. But keep your voice down.'],
    ['Imbondeiro. Estou a ouvir-te.', 'Imbondeiro. Estou a ouvir-te.', 'Imbondeiro. Estou te ouvindo.', 'Imbondeiro. I am listening.'],
    ['Outra vez? Está bem. Toma atenção.', 'Outra vez? Está bem. Toma atenção.', 'De novo? Tudo bem. Presta atenção.', 'Again? All right. Pay attention.'],
  ],
  nada: [
    ['Sobre isso já te disse tudo o que sei. Abre o caderno e lê com calma: a resposta já te passou pelas mãos.', 'Sobre isso já te disse tudo o que sei. Abre o caderno e lê com calma: a resposta já te passou pelas mãos.', 'Sobre isso já te disse tudo o que sei. Abre o caderno e lê com calma: a resposta já passou pelas suas mãos.', 'I have told you all I know about that. Open your notebook and read it slowly: the answer has already been in your hands.'],
  ],
  fim: [
    ['Vai lá. Com cabeça.', 'Vai lá. Com cabeça.', 'Vai lá. Com cabeça.', 'Go on. Use your head.'],
    ['Qualquer coisa, liga-me.', 'Qualquer coisa, liga-me.', 'Qualquer coisa, me liga.', 'Anything else, call me.'],
  ],
};

/** The street. `passa`: the one at the taxi window, on the move; `para`: at the stop; `lota`: whoever fills the taxis, to somebody close by; `deixa`: when that one goes on. */
export type Shout = 'passa' | 'para' | 'fecha' | 'lota' | 'deixa';
export const SHOUTS: Record<Shout, Said[]> = {
  passa: [
    ['Rocha, Padaria! Rocha, Padaria! Vem, vem!', 'Rocha, Padaria! Rocha, Padaria! Venham, venham!', 'Rocha, Padaria! Rocha, Padaria! Vem, vem!', 'Rocha, Padaria! Rocha, Padaria! Come on, come on!'],
    ['Meu velho, vai subir? Meu velho, vai subir?', 'Meu velho, vai subir? Meu velho, vai subir?', 'Meu velho, vai subir? Meu velho, vai subir?', 'Old man, you getting on? You getting on?'],
    ['Meu velho, não me deixa assim!', 'Meu velho, não me deixe assim!', 'Meu velho, não me deixa assim!', 'Old man, don\'t leave me like this!'],
  ],
  para: [
    ['Desce, desce! Quem desce? Cuidado com o degrau!', 'Desce, desce! Quem desce? Cuidado com o degrau!', 'Desce, desce! Quem desce? Cuidado com o degrau!', 'Off, off! Who\'s getting off? Mind the step!'],
    ['Há lugar, há lugar! Aperta aí, mano, cabe mais um!', 'Há lugar, há lugar! Aperta aí, cabe mais um!', 'Tem lugar, tem lugar! Aperta aí, cabe mais um!', 'There\'s room, there\'s room! Squeeze in, one more!'],
    ['Rocha, Padaria! Só falta um, só falta um!', 'Rocha, Padaria! Só falta um, só falta um!', 'Rocha, Padaria! Só falta um, só falta um!', 'Rocha, Padaria! Just one more, just one more!'],
  ],
  fecha: [
    ['Já tá, motora! Vamos embora!', 'Já está, condutor! Vamos embora!', 'Pronto, motorista! Vamos embora!', 'That\'s it, driver! Let\'s go!'],
  ],
  lota: [
    ['Mô kota, sobe então! Vamos, mô kota!', 'Meu mais velho, suba então! Vamos!', 'Meu mais velho, sobe então! Vamos!', 'Come on then, elder! Hop on!'],
    ['Mô kota, é este, é este! Já vai sair!', 'Meu mais velho, é este, é este! Já vai sair!', 'Meu mais velho, é este, é este! Já vai sair!', 'This one, elder, this one! It\'s about to leave!'],
    ['Pai grande, vai pra onde? Eu te arranjo lugar à janela!', 'Meu senhor, vai para onde? Arranjo-lhe lugar à janela!', 'Paizão, vai pra onde? Eu te arranjo lugar na janela!', 'Where to, big man? I\'ll get you a window seat!'],
  ],
  deixa: [
    ['Tá bem, mô kota. Fica pra próxima.', 'Está bem. Fica para a próxima.', 'Tá bem, meu velho. Fica pra próxima.', 'All right, elder. Next time, then.'],
    ['Aiué, mô kota, me deixou assim mesmo!', 'Então, deixou-me assim mesmo!', 'Ai, meu velho, me deixou assim mesmo!', 'Oh, elder, you just left me like that!'],
  ],
};
