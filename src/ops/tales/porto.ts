import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';
import { board, solve } from '../riddle';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
/** Somebody on a stool by a table. */
const guest = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe: [-1.2, -58.8], stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })], ...o });
/** Somebody on the way along the avenue, to and fro. */
const passer = (id: string, model: string, voice: string, z: number, a: number, b: number, o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe: [a, z], stops: [f(a, z, { wait: 3 }), f((a + b) / 2, z, { wait: 0.1 }), f(b, z, { wait: 5, act: 'phone' }), f((a + b) / 2 + 4, z, { wait: 0.1 })], ...o });
const T = [[-6.8, -55.45], [-4.2, -55.05], [-1.2, -55.45]];
const inside = (m: Mission) => m.where.z > -35.4 && m.where.x > -57.6 && m.where.x < 57.6;
const aboard = (m: Mission) => m.where.z > 41.8 && m.where.x > -31 && m.where.x < 33.6;

/** The port: get in, earn a place on the ship, stop it, and wait for the man who comes running. */
export const PORTO: Tale = {
  money: 3000,
  brief: [
    'Duarte Pimenta é transportador no Porto. As cópias da máscara viajam com ele, em caixas que dizem «cenários de cinema». Ninguém as abre, porque ninguém quer ver cenários.',
    'Ele não está lá. Trabalha da cidade, ao telefone, e só aparece quando a carga pára. O navio Estrela do Sul larga hoje: arranja maneira de o prender ao cais, e o Pimenta vem a correr.',
    'Na cancela pedem colete ou passe, e revistam quem entra: as armas ficam cá fora. Na avenida há um bar, uma loja e uma oficina, e gente que sabe muito e ganha pouco. Fala com eles.',
  ],
  sway: { box: [-32, 34.5, 41.6, 56], y: 2.4 },
  cellars: [[-19, 8.45, 43.2, 53.6, -2.6, 0.6], [8.4, 19.55, 44.2, 52.6, -2.6, 0.6]],
  climbs: [{ at: [-2.05, 51.72], top: [-2.05, 3.0, 52.75], foot: [-2.05, -2.6, 50.9], down: 'Descer ao porão', up: 'Subir ao convés' }],
  life: {
    lanes: [
      { model: 'candongueiro', path: [[186, -48.2], [-186, -48.2]], speed: 9.5, n: 2, halts: {} }, { model: 'jipe', path: [[186, -48.2], [-186, -48.2]], speed: 11, n: 1 },
      { model: 'candongueiro', path: [[-186, -45.8], [186, -45.8]], speed: 9, n: 2 }, { model: 'camiao', path: [[-186, -45.8], [186, -45.8]], speed: 7.5, n: 1 },
      { model: 'empilhador', path: [[8.4, -13.4], [3.2, -11.0], [1.6, 2.0], [1.8, 14.0], [1.6, 25.0], [8.0, 30.6], [17.4, 30.2], [12.0, 27.6], [3.6, 24.4], [3.4, 12.0], [3.6, -4.0], [6.6, -13.0]], speed: 2.8, n: 1, halts: { 0: 7, 6: 9 } },
      { model: 'lancha', path: [[-180, 96], [-60, 78], [70, 84], [180, 104]], speed: 7, n: 1, y: -2.1, boat: true }, { model: 'canoa', path: [[-120, 74], [-40, 66], [60, 72], [150, 70]], speed: 1.1, n: 2, y: -1.68, boat: true },
    ],
    hooks: [{ name: 'grua', model: 'load', from: [19.6, 0.42, 35.4], to: [6.2, -1.5, 47.6], high: 9.5 }],
    bars: [{ at: [1.2, -34.4], to: [-5.8, -34.4] }],
    ride: { model: 'jipe', path: [[92, -48.2], [20, -48.2], [4.6, -47.2], [-1.2, -41.6], [-2.2, -30], [-2.6, -14], [-9, -11.2], [-17.4, -10.6]], out: [-19.6, -11.8] },
  },
  misses: [{ tag: 'papeis', item: 'manifesto', say: 'A lista! Quem é que mexeu no cofre?' }],
  zones: [{ name: 'Casa das máquinas', low: true, box: [8.4, 19.6, 44, 53], suits: ['marinheiro'] }, { name: 'Porão do navio', low: true, box: [-19.2, 8.5, 43, 54], suits: ['marinheiro', 'estivador'] }, { name: 'Bar O Cais', box: [-8.8, 1.6, -60, -53] }, { name: 'Loja do Amílcar', box: [1.6, 9.2, -60, -53] }, { name: 'Oficina do Abel', box: [-18, -8.8, -60, -53] }],
  people: [
    { id: 'celeste', role: 'civil', model: 'empregada', suit: 'bar', voice: 'f2', name: 'Celeste', size: 0.95, safe: [-1.6, -59], stops: [f(-5.4, -59.0, { face: N, act: 'work', wait: 22 }), f(-3.2, -59.0, { face: N, act: 'work', wait: 14 })] },
    { id: 'amilcar', role: 'civil', model: 'jardineiro', suit: 'loja', voice: 't2', name: 'Amílcar', safe: [4.0, -58.4], stops: [f(5.8, -58.3, { face: N, act: 'cross', wait: 40 }), f(6.9, -58.3, { face: S, act: 'work', wait: 9 })] },
    { id: 'abel', role: 'civil', model: 'operario', suit: 'oficina', voice: 't1', name: 'Mestre Abel', safe: [-16.4, -58.6], stops: [f(-13.0, -58.6, { face: S, act: 'work', wait: 24 }), f(-12.4, -55.6, { face: 0.4, act: 'back', wait: 12 }), f(-11.6, -56.6, { face: 0.6, act: 'work', wait: 16 })] },
    guest('mesa1a', 'convidado', 't1', T[0][0] + 0.57, T[0][1] + 0.24, T[0][0], T[0][1]), guest('mesa1b', 'estivador2', 't2', T[0][0] - 0.50, T[0][1] + 0.37, T[0][0], T[0][1]),
    guest('mesa2', 'operario2', 't2', T[1][0] + 0.57, T[1][1] + 0.24, T[1][0], T[1][1]), guest('mesa3', 'marinheiro', 't1', T[2][0] - 0.50, T[2][1] + 0.37, T[2][0], T[2][1]),
    passer('passa1', 'convidada', 'f1', -38.6, -50, 46, { size: 0.94 }), passer('passa2', 'convidado', 't1', -51.3, 44, -48), passer('passa3', 'cozinheira', 'f1', -51.0, -40, 30, { size: 0.93 }), passer('passa4', 'operario', 't2', -39.4, 40, -20),
    { id: 'maquinista', role: 'civil', model: 'operario', suit: 'maquinista', voice: 't2', name: 'Tomé', y: -2.6, stops: [f(15.2, 50.9, { face: N, act: 'back', wait: 999 })] },
    { id: 'clandestino', role: 'civil', model: 'estivador', suit: 'cliente', voice: 't1', name: 'Músico escondido', size: 0.93, y: -2.6, stops: [f(-16.9, 51.2, { face: 1.9, act: 'cross', wait: 999 })] },
    { id: 'empilha', role: 'civil', model: 'estivador2', suit: 'estivador', voice: 't2', safe: [20, 2], stops: [f(20.0, 8.2, { face: E, act: 'read', wait: 12 }), f(1.8, 12.0, { face: N, act: 'back', wait: 5 }), f(1.8, 26.4, { face: N, act: 'talk', wait: 9 }), f(-1.0, 12.0, { wait: 0.1 })] },
    { id: 'limpeza', role: 'civil', model: 'empregada', suit: 'escritorio', voice: 'f3', size: 0.94, safe: [-40.4, 2.0], stops: [f(-39.6, 1.2, { face: W, act: 'work', wait: 16 }), f(-32.2, 4.6, { face: N, act: 'work', wait: 14, say: 'Limpo este chão todos os dias. O lixo a sério, esse, está nas gavetas.' }), f(-30.6, -4.6, { face: S, act: 'work', wait: 12 })] },
    { id: 'recados', role: 'civil', model: 'convidado', suit: 'escritorio', voice: 't1', safe: [-38.6, -3.6], stops: [f(-33.0, -3.0, { face: E, act: 'read', wait: 10 }), f(-32.7, -10.2, { wait: 0.4 }), f(-14.6, -8.6, { face: 0.4, act: 'talk', wait: 12 }), f(6.4, 7.4, { face: E, act: 'read', wait: 14 }), f(-32.7, -10.4, { wait: 0.4 })] },
    { id: 'pinta', role: 'civil', model: 'marinheiro', suit: 'marinheiro', voice: 't1', safe: [26, 50], stops: [f(-24.2, 53.2, { face: N, act: 'work', wait: 26 }), f(-14.0, 43.6, { face: S, act: 'work', wait: 20 }), f(10.6, 53.6, { face: N, act: 'work', wait: 18 })] },
  ],
  edit(d) {
    const p = (id: string) => d.people.find((q) => q.id === id)!;
    Object.assign(p('quitandeira'), { name: 'Dona Rosa' });
    Object.assign(p('camionista'), { name: 'Zeferino' });
    Object.assign(p('conferente'), { name: 'Dulce' });
    Object.assign(p('escriturario'), { name: 'Senhor Vasco' });
    Object.assign(p('marujo1'), { name: 'Bento' });
    for (const id of ['pimenta', 'valadas']) p(id).from = 3;
    // where he is let out of the car
    p('quitandeira').stops = [f(-17.3, -37.2, { face: S, act: 'work', wait: 60 })];
    d.checks![0].pass = 'passe';
    d.checks![0].warn = 'Na cancela pedem colete ou passe, e revistam quem entra. Com armas não passas: esconde-as com B, manda-as lá para dentro, ou procura outro caminho no mapa (M).';
    p('conferente').stops = [f(22.6, 7.8, { face: 0.2, act: 'read', wait: 45, say: 'Quatro caixas a mais no navio, quatro a menos na minha lista. Bonito serviço.' }), f(13.0, 8.2, { face: E, act: 'read', wait: 16 })];
    d.items.push({ id: 'chaves', model: 'chave', ring: true, opens: 'comandante', at: [-1.35, -58.32], y: 1.235, turn: 0.6, label: 'Levar o molho de chaves', name: 'Molho de chaves', look: 'Três chaves num aro de arame. Numa delas alguém gravou uma âncora.' });
    d.locks!.push({ id: 'maquinas', at: [16.4, 52.0], y: -1.4, reach: 1.7, label: 'Mexer no quadro das máquinas', mark: 'Quadro das máquinas', when: (m) => !m.near('maquinista', 9), puzzle: (s) => ({ kind: 'board', title: 'Quadro da casa das máquinas', about: 'Desliga os guinchos e as bombas, e deixa a ventilação ligada. Se o alarme ficar aceso, ouvem-no no convés.', lamps: ['Guinchos', 'Bombas', 'Ventilação', 'Alarme'], start: 0b0111, goal: 0b0100, alarm: 3, flips: s.maquinas.split(',').map(Number) }), run: (m, ok) => { if (ok) m.stopShip(); } });
    const draw = d.secrets!;
    d.secrets = (r) => ({ ...draw(r), vez: String(Math.floor(r() * 4)), maquinas: board(r, 4, 0b0111, 0b0100).join() });
    d.uses.push(
      { id: 'diario', at: [26.2, 44.7], y: 3.85, reach: 1.7, label: 'Ler o diário de bordo', hold: 0.4, plain: true, mark: 'Diário de bordo', run: (m) => { const q = solve(m.s.secret.maquinas.split(',').map(Number), 0b0111, 0b0100); m.read('Diário de bordo', `«O Tomé jura que não mexeu em nada. Mas eu ouvi três cliques: ${q.join(', ')}. E depois um silêncio que nunca tinha ouvido neste navio.»`); } },
      { id: 'mascaras2', at: [-15.2, 49.6], y: -1.5, reach: 1.9, label: 'Filmar as quatro caixas', hold: 2, plain: true, once: true, mark: 'Caixas do porão', run: (m) => m.note('Máscaras iguais, todas de ouro falso, deitadas em palha. Ficou gravado, com o carimbo do Pimenta.') },
      { id: 'descansa', at: [-17.6, 52.0], y: -2.3, reach: 1.3, label: 'Deixar comida ao músico', hold: 0.6, plain: true, once: true, when: (m) => m.has.has('comida'), run: (m) => m.note('Ele não diz nada, mas guarda metade para depois.') },
    );
  },
  acts: [
    { title: 'Arranjar maneira de entrar', about: 'O porto só deixa passar quem tem colete ou passe, e ninguém passa com armas. Fala com quem vive da avenida.',
      open: [{ who: 'Controlo', text: 'O Pimenta não está no porto. Só vem quando a carga pára. Primeiro, tens de entrar.', s: 5 }, { who: 'Controlo', text: 'Quem vende à porta de uma casa sabe sempre quem lá entra. Começa por aí.', s: 5 }],
      tasks: [
        { id: 'fala', text: 'Fala com quem vende e trabalha na avenida', at: 'quitandeira', done: (m) => ['quitandeira', 'camionista', 'celeste', 'amilcar', 'abel'].filter((w) => m.story.spoke(w)).length >= 2, hints: ['Há quem passe aquela cancela todos os dias com um cesto à cabeça.', 'Um bar, uma loja e uma oficina, mesmo em frente. Gente que está sempre no mesmo sítio vê tudo.'] },
        { id: 'chave', text: 'Descobre como se passa a cancela', at: 'quitandeira', done: (m) => m.has.has('passe') || m.suit !== 'rua' || m.done.has('buraco') || inside(m), hints: ['Uns entram pelo que vestem, outros pelo que mostram.', 'Quem não tem dinheiro, faz favores. Quem tem pressa, paga.', 'Os miúdos também vão à bola do outro lado do muro. E não têm colete.'] },
        { id: 'entra', text: 'Entra no porto', at: [0, -35], done: (m) => inside(m), hints: ['Revistam os bolsos de quem passa. Não revistam o óleo do empilhador.', 'O que não podes levar na mão, pode ir à tua frente.'] },
        { id: 'ganha', text: 'Ganha dinheiro na avenida', extra: true, at: 'celeste', done: (m) => m.done.has('trabalho:bar') || m.done.has('trabalho:camiao') },
      ] },
    { title: 'Um lugar lá dentro', about: 'Já estás no porto. Descobre o que faz o Pimenta sair da cidade e ganha o direito de subir ao navio.',
      open: [{ who: 'Controlo', text: 'Estás dentro. Agora descobre o que é que tira o Pimenta da cidade.', s: 5 }],
      tasks: [
        { id: 'quando', text: 'Descobre o que faz o Pimenta vir ao porto', at: 'escriturario', done: (m) => m.done.has('sabe:parar'), hints: ['Alguém tem de lhe telefonar quando há problemas. Procura quem está sempre ao pé do telefone.', 'Um homem que não recebe há quatro meses fala com quem lhe perguntar pela vida.'] },
        { id: 'cartao', text: 'Ganha o direito de subir ao navio', at: 'conferente', done: (m) => m.has.has('estiva') || m.suit === 'marinheiro' || aboard(m), hints: ['No navio só sobe quem carrega ou quem navega.', 'Há uma mulher de prancheta a quem faltam braços. E caixas.'] },
        { id: 'refeitorio', text: 'Vê o que está escrito no refeitório', extra: true, at: 'quadro', done: (m) => m.done.has('quadro') },
      ] },
    { title: 'A bordo do Estrela do Sul', about: 'Sobe ao navio, filma o que levam no porão e faz parar a carga.',
      open: [{ who: 'Controlo', text: 'Agora o navio. No porão há caixas que ninguém pesou. Quero-as filmadas.', s: 5 }, { who: 'Controlo', text: 'E faz parar aquela grua. Sem carga a subir, ele vem.', s: 4 }],
      tasks: [
        { id: 'sobe', text: 'Sobe a bordo', at: [-9.6, 38.6], done: (m) => m.done.has('abordo') || aboard(m), hints: ['O homem da escada olha primeiro para as mãos, depois para a camisa.'] },
        { id: 'porao', text: 'Filma o que esconderam no porão', at: 'mascaras2', done: (m) => m.done.has('mascaras2'), hints: ['O que se quer esconder nunca fica debaixo da escotilha aberta.', 'Quem dorme no porão sabe o que lá puseram de noite.'] },
        { id: 'para', text: 'Faz parar a carga do navio', at: 'maquinas', done: (m) => m.done.has('maquinas'), hints: ['A grua não pára sozinha. Mas tudo o que se liga também se desliga.', 'Um homem que não fuma há três dias não pensa noutra coisa.', 'O comandante escreve tudo o que ouve. E perdeu as chaves da cabine.'] },
        { id: 'comandante', text: 'Descobre o que o comandante guarda na cabine', extra: true, when: (m) => m.has.has('chaves') || m.done.has('sabe:cabine'), at: 'diario', done: (m) => m.done.has('diario') },
        { id: 'rapaz', text: 'Há alguém escondido no porão', extra: true, when: (m) => m.where.y < 0, at: 'clandestino', done: (m) => m.story.spoke('clandestino') },
      ] },
    { title: 'O Pimenta', about: 'A carga parou e o Pimenta vem a caminho com o guarda-costas. Quando chegar, há quatro maneiras de acabar isto.',
      set: (m, again) => m.comes(['pimenta', 'valadas'], again),
      open: [{ who: 'Controlo', text: 'Resultou. O Pimenta vem de carro, com o Valadas ao lado. Sai daí e escolhe bem o sítio.', s: 5 }, { who: 'Controlo', text: 'A lista de carga está no cofre do gabinete. É para queimar, não é para ler.', s: 4.5 }],
      tasks: [
        { id: 'chega', text: 'Espera que o Pimenta chegue', done: (m) => m.done.has('chegou') },
        { id: 'codigo', text: 'Descobre o número do cofre', extra: true, at: [-34, -25], done: (m) => m.done.has('cofre'), hints: ['Ele escolheu um número que vê todos os dias da janela. Um que nunca sai do sítio.', 'O quadro do armazém diz quais saem hoje. O que interessa é o que lá falta.'] },
      ] },
  ],
  talks: [
    { who: 'quitandeira', calls: true, start: (m) => (m.has.has('passe') ? 'fim' : m.done.has('rosa:dinheiro') ? 'feito' : m.done.has('rosa:cobrar') ? 'espera' : m.story.spoke('quitandeira') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Água fresca, manga, banana! O que é que vai ser, meu filho?', ask: [{ text: 'Quero entrar no porto.', go: 'entrar' }, { text: 'Quem é que manda ali dentro?', go: 'manda', once: true }, { text: 'Uma água, por favor.', pay: 200, go: 'agua', once: true }] },
        volta: { text: 'Outra vez tu. Já resolveste a tua vida?', ask: [{ text: 'Ainda quero entrar no porto.', go: 'passe' }, { text: 'Quem é que manda ali dentro?', go: 'manda', once: true }, { text: 'Só vim cumprimentar.' }] },
        agua: { text: 'Está geladinha. Com este calor, até os guardas da cancela me compram fiado.', ask: [{ text: 'Quero entrar no porto.', go: 'entrar' }, { text: 'Obrigado, Dona Rosa.' }] },
        manda: { text: 'Manda o Pimenta, mas esse quase não aparece. Quem lá anda de prancheta é a Dulce, e quem telefona é o Vasco, na casa cor-de-rosa.', clue: 'A Dona Rosa, sobre quem manda no porto', ask: [{ text: 'E como é que se entra?', go: 'entrar' }, { text: 'Obrigado.' }] },
        entrar: { text: 'Sem colete e sem passe, ninguém entra. Mas eu entro todos os dias, a vender o almoço.', ask: [{ text: 'Como é que a senhora entra?', go: 'passe' }, { text: 'Então fica para outro dia.' }] },
        passe: { text: 'Com isto. Passe de fornecedora, carimbado pelo Pimenta. Nem me pedem colete, só me revistam o cesto.', ask: [{ text: 'Venda-me esse passe.', go: 'preco' }, { text: 'Empreste-mo, só por hoje.', go: 'favor' }, { text: 'Dê-me o passe, ou arrepende-se.', go: 'ameaca' }, { text: 'Vou pensar.' }] },
        preco: { text: 'Quinze mil. E se te apanharem, roubaste-mo.', ask: [{ text: 'Aqui tem.', pay: 15000, go: 'vendido' }, { text: 'É muito. Dez mil.', go: 'regateia', once: true }, { text: 'Não tenho esse dinheiro. E um favor?', go: 'favor' }] },
        regateia: { text: 'Dez? Ai, meu filho. Doze mil, e não se fala mais nisso.', ask: [{ text: 'Doze. Aqui tem.', pay: 12000, go: 'vendido' }, { text: 'Prefiro fazer-lhe um favor.', go: 'favor' }, { text: 'Vou arranjar o dinheiro.' }] },
        favor: { text: 'Um favor? O Zeferino do camião deve-me dois mil há uma semana e foge de mim. Traz-me esse dinheiro, e o passe é teu por hoje.', clue: 'O favor da Dona Rosa', run: (m) => m.flag('rosa:cobrar'), ask: [{ text: 'Está combinado. Vou falar com ele.' }] },
        espera: { text: 'E os meus dois mil? O Zeferino está ali, ao pé do camião azul. Não o deixes fugir.', ask: [{ text: 'Vou tratar disso.' }, { text: 'Afinal pago-lhe o passe.', go: 'preco' }] },
        feito: { text: 'Ele pagou? Então ainda há milagres. Toma o passe, e não digas que fui eu.', run: (m) => { m.done.delete('rosa:dinheiro'); m.give('passe', 'Tens o passe da Dona Rosa. Com ele entras no porto mesmo sem colete, mas sem armas.'); }, ask: [{ text: 'Fica entre nós.' }, { text: 'Há outro caminho, se isto correr mal?', go: 'muro' }] },
        vendido: { text: 'Assim gosto. Mostra-o na mão, não digas o meu nome, e não leves armas, que eles revistam até as mangas.', run: (m) => m.give('passe', 'Tens o passe da Dona Rosa. Com ele entras no porto mesmo sem colete, mas sem armas.'), ask: [{ text: 'Obrigado, Dona Rosa.' }, { text: 'Há outro caminho, se isto correr mal?', go: 'muro' }] },
        muro: { text: 'No canto direito do muro há uma chapa encostada. Os miúdos passam por baixo. Tu, só de gatas.', clue: 'A Dona Rosa, sobre o buraco no muro', run: (m) => m.flag('buraco') },
        ameaca: { text: 'Ai é assim? Toma lá. Mas olha que eu nunca me esqueço de uma cara.', run: (m) => { m.give('passe', 'Tens o passe, mas ela vai queixar-se. Despacha-te a entrar.'); m.later(200, () => { m.has.delete('passe'); m.burnt.add('rua'); m.tellMe({ who: 'Controlo', text: 'A senhora da fruta foi à cancela fazer queixa. Já conhecem a tua cara.' }, true); }); } },
        fim: { text: 'Não te quero ver aqui parado com o meu passe na mão. Vai, vai.' },
      } },
    { who: 'camionista', start: (m) => (m.done.has('trabalho:camiao') && !m.done.has('zeferino:pago') ? 'pago' : m.story.job?.d.id === 'camiao' ? 'anda' : m.done.has('zeferino:pago') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Estou aqui há três horas. Só descarrego quando alguém me ajudar, que o meu ajudante faltou.', ask: [{ text: 'Eu ajudo. Quanto pagas?', go: 'trabalho' }, { text: 'Deves dois mil à Dona Rosa.', go: 'divida', when: (m) => m.done.has('rosa:cobrar') }, { text: 'E aquele colete, no camião?', go: 'colete', when: (m) => !m.done.has('colete') }, { text: 'Boa sorte.' }] },
        trabalho: { text: 'Seis caixas, daqui para a loja do Amílcar, do outro lado da rua. Seis mil na tua mão.', ask: [{ text: 'Vamos a isso.', run: (m) => m.story.hire('camiao') }, { text: 'Agora não.' }] },
        divida: { text: 'Essa mulher não se esquece de nada! Não tenho trocado nenhum. Descarrega-me o camião, e eu pago o que devo.', ask: [{ text: 'Está feito. Onde estão as caixas?', run: (m) => m.story.hire('camiao') }, { text: 'Já volto.' }] },
        colete: { text: 'É do meu ajudante. Por cinco mil é teu, colete e capacete. E eu não vi nada.', ask: [{ text: 'Toma os cinco mil.', pay: 5000, run: (m) => { m.flag('colete'); m.wear('estivador'); } }, { text: 'Fica para depois.' }] },
        anda: { text: 'As caixas estão atrás do camião. A loja é aquela cor de laranja, ali em frente.' },
        pago: { text: 'Bom trabalho! Toma, e leva os dois mil da Rosa. Diz-lhe que eu não fujo de ninguém.', run: (m) => { m.flag('zeferino:pago'); if (m.done.has('rosa:cobrar')) m.flag('rosa:dinheiro'); else m.story.earn(2000); }, ask: [{ text: 'Eu digo-lhe.' }, { text: 'E aquele colete, no camião?', go: 'colete', when: (m) => !m.done.has('colete') }] },
        fim: { text: 'Agora só espero que me deixem ir para casa. Este porto não anda nem desanda.' },
      } },
    { who: 'celeste', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'bar' ? 'anda' : m.done.has('trabalho:bar') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Bem-vindo ao Cais. Hoje falta-me gente para servir. Queres beber, ou queres trabalhar?', ask: [{ text: 'Trabalhar. Quanto dá?', go: 'trabalho' }, { text: 'Uma gasosa.', pay: 500, go: 'bebida', once: true }, { text: 'Procuro o Duarte Pimenta.', go: 'pimenta', once: true }, { text: 'Só estava a passar.' }] },
        trabalho: { text: 'Oito pedidos, oito mil, e as gorjetas são tuas. Vês a mesa que chama, levas a bebida certa. Não tem ciência.', ask: [{ text: 'Onde começo?', run: (m) => m.story.hire('bar') }, { text: 'Hoje não.' }] },
        bebida: { text: 'Aí tens. Bebe devagar, que a outra já custa mais.', ask: [{ text: 'E trabalho, há?', go: 'trabalho' }, { text: 'Procuro o Duarte Pimenta.', go: 'pimenta', once: true }, { text: 'Obrigado.' }] },
        pimenta: { text: 'O Pimenta só cá vem quando a carga pára. O resto do tempo está na cidade, agarrado ao telefone.', clue: 'A Celeste, sobre o Pimenta', ask: [{ text: 'E trabalho, há?', go: 'trabalho' }, { text: 'Obrigado.' }] },
        anda: { text: 'Então? As mesas não se servem sozinhas. As bebidas estão ao balcão.' },
        depois: { text: 'Tens jeito. E ouviste as conversas, não ouviste? Quem serve à mesa sabe tudo.', ask: [{ text: 'Como é que alguém entra no porto sem ser visto?', go: 'muro', once: true }, { text: 'Fala-me do navio.', go: 'navio', once: true }, { text: 'E aquele aro com chaves, ao pé das garrafas?', go: 'aro', once: true, when: (m) => !m.has.has('chaves') }, { text: 'Quero servir mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('bar') }, { text: 'Até logo, Celeste.' }] },
        muro: { text: 'No canto do muro, à direita, há uma chapa de zinco encostada. Os miúdos passam por baixo para ir à bola. Eu nunca te disse nada.', clue: 'A Celeste, sobre o buraco no muro', run: (m) => m.flag('buraco'), ask: [{ text: 'E o navio?', go: 'navio', once: true }, { text: 'Não ouvi nada.' }] },
        aro: { text: 'Ficou aí na terça. Um senhor de casaco branco e botões dourados, muito importante, que bebeu demais. Ainda não deu por isso.', clue: 'A Celeste, sobre o aro com chaves', ask: [{ text: 'E se eu lhas levar?', go: 'leva' }, { text: 'Coitado.' }] },
        leva: { text: 'Leva, que só me ocupam o balcão. E se ele perguntar, eu nem sabia que estavam aí.' },
        navio: { text: 'O maquinista do Estrela do Sul está sem cigarros há três dias. Por um maço, esse homem vende a mãe.', clue: 'A Celeste, sobre o maquinista', ask: [{ text: 'Bom saber.' }] },
      } },
    { who: 'amilcar', reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Tenho de tudo. Se não vês, é porque é mais caro.', ask: [{ text: 'Um maço de cigarros.', pay: 1500, go: 'levas', when: (m) => !m.has.has('cigarros'), run: (m) => m.give('cigarros') }, { text: 'Uma garrafa de vinho.', pay: 2500, go: 'levas', when: (m) => !m.has.has('vinho'), run: (m) => m.give('vinho') }, { text: 'Pão e peixe seco.', pay: 800, go: 'levas', when: (m) => !m.has.has('comida'), run: (m) => m.give('comida') }, { text: 'Uma gazua, daquelas que abrem portas.', pay: 6000, go: 'gazua', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'Tens roupa de marinheiro?', go: 'marinheiro', when: (m) => !m.done.has('roupa:mar') }, { text: 'Só estou a ver.' }] },
        levas: { text: 'Aqui tens. Mais alguma coisa?', ask: [{ text: 'Mostra lá o que tens.', go: 'ola' }, { text: 'É tudo.' }] },
        gazua: { text: 'Isto é para quem perdeu as chaves de casa. Não me contes qual é a casa.', ask: [{ text: 'Mostra lá o que tens.', go: 'ola' }, { text: 'É tudo.' }] },
        marinheiro: { text: 'Deixaram-me uma roupa por pagar, camisa branca e tudo. Nove mil, e serve-te como uma luva.', ask: [{ text: 'Levo.', pay: 9000, run: (m) => { m.flag('roupa:mar'); m.wear('marinheiro'); } }, { text: 'É muito dinheiro.' }] },
      } },
    { who: 'abel', start: (m) => (m.done.has('saco:enviado') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Se está partido, eu arranjo. Se não está, espera aí que eu parto.', ask: [{ text: 'Preciso de meter um saco lá dentro, sem perguntas.', go: 'saco', when: (m) => m.armed }, { text: 'O que sabes do Estrela do Sul?', go: 'navio', once: true }, { text: 'Boa tarde, mestre.' }] },
        saco: { text: 'O empilhador do porto vem cá mudar o óleo. Cinco mil, e o teu saco aparece atrás do refeitório daqui a dois minutos.', ask: [{ text: 'Combinado. Leva-o.', pay: 5000, go: 'leva', run: (m) => m.send([-17.2, -2.6], 100, 'O saco com as armas já está lá dentro, atrás do refeitório.') }, { text: 'Prefiro levá-lo eu.' }] },
        leva: { text: 'Eu não sei o que lá está dentro, e tu não me disseste. Assim dormimos os dois.', run: (m) => m.flag('saco:enviado') },
        navio: { text: 'Esse navio está preso por arames. Quem mexer no quadro certo, lá em baixo, pára os guinchos todos.', clue: 'O Mestre Abel, sobre o navio', ask: [{ text: 'E como se chega lá?', go: 'porta', once: true }, { text: 'Obrigado, mestre.' }] },
        porta: { text: 'Pelo porão. Há uma escada de ferro no canto, e ao fundo uma porta amarela. Eu próprio a pintei.', clue: 'O Mestre Abel, sobre a casa das máquinas' },
        fim: { text: 'O teu recado já seguiu. Agora põe-te a andar, que isto não é sala de espera.' },
      } },
    { who: 'escriturario', start: (m) => (m.done.has('sabe:parar') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'O doutor não está. E não me pergunte quando vem, que eu só carimbo.', ask: [{ text: 'Tenho aqui cinco mil que perguntam por mim.', pay: 5000, go: 'compra' }, { text: 'Há um problema com a carga.', go: 'carga' }, { text: 'Deves ganhar bem, a guardar tanto segredo.', go: 'queixa' }, { text: 'Desculpe, enganei-me na porta.' }] },
        carga: { text: 'Problemas com a carga? Se os guinchos pararem, telefono ao doutor e ele está cá em cinco minutos. Enquanto andarem, não me incomode.', clue: 'O escriturário, sobre o Pimenta', run: (m) => m.flag('sabe:parar'), ask: [{ text: 'Então está tudo a andar. Bom trabalho.' }] },
        queixa: { text: 'Bem? Há quatro meses que não vejo salário. Ele diz que é do banco. O banco diz que é dele.', ask: [{ text: 'E o que é que o tira da cidade?', go: 'carga' }, { text: 'Toma isto, para ajudar em casa.', pay: 3000, go: 'compra' }] },
        compra: { text: 'O senhor é um homem sério. Se os guinchos do navio pararem, ele vem a correr. É a única coisa que o tira da cidade. E o cofre leva o número do contentor que nunca sai do pátio.', clue: 'O que o escriturário vendeu', run: (m) => m.flag('sabe:parar'), ask: [{ text: 'Eu nunca cá estive.' }] },
        fim: { text: 'Já falámos. Se perguntarem, estávamos a tratar de um selo.' },
      } },
    { who: 'conferente', start: (m) => (m.story.job?.d.id === 'estiva' ? 'anda' : m.has.has('estiva') ? 'fim' : m.done.has('trabalho:estiva') ? 'cartao' : 'ola'),
      nodes: {
        ola: { text: 'Se vens trabalhar, chegas tarde. Se vens ver, vai-te embora.', ask: [{ text: 'Venho trabalhar.', go: 'trabalho' }, { text: 'O que é que se passa com a tua lista?', go: 'faltam', once: true }, { text: 'Já vou.' }] },
        trabalho: { text: 'Quatro caixas, daqui da porta do armazém até ao pé da escada do navio. Depois dou-te o cartão de estiva.', ask: [{ text: 'Está bem.', run: (m) => m.story.hire('estiva') }, { text: 'Pago-te oito mil pelo cartão.', pay: 8000, go: 'comprado' }, { text: 'Já volto.' }] },
        anda: { text: 'As caixas estão à porta, e a escada do navio é ali em frente, no cais. Passa entre as linhas do comboio.' },
        cartao: { text: 'Rápido e calado, como eu gosto. Toma o cartão. Com isto sobes a bordo, mas não mexas em nada.', run: (m) => { m.give('estiva', 'Tens o cartão de estiva. Já podes subir ao navio.'); m.free.add('Navio Estrela do Sul'); m.free.add('Porão do navio'); }, ask: [{ text: 'Obrigado. E essa lista, bate certo?', go: 'faltam', once: true }, { text: 'Obrigado.' }] },
        comprado: { text: 'Oito mil? Hoje toda a gente quer ir ver barcos. Toma, e eu não te conheço.', run: (m) => { m.give('estiva', 'Tens o cartão de estiva. Já podes subir ao navio.'); m.free.add('Navio Estrela do Sul'); m.free.add('Porão do navio'); }, ask: [{ text: 'Nem eu a ti.' }] },
        faltam: { text: 'Faltam-me quatro caixas. Foram direitas para o fundo do porão, sem passar na balança. Se alguém as filmasse, eu dormia melhor.', clue: 'A Dulce, sobre as quatro caixas', ask: [{ text: 'Eu trato disso. E trabalho, há?', go: 'trabalho', when: (m) => !m.done.has('trabalho:estiva') && !m.has.has('estiva') }, { text: 'Vou ficar atento.' }] },
        fim: { text: 'Já tens o cartão. Do que é que estás à espera, de um beijo?' },
      } },
    { who: 'marujo1', start: (m) => (m.done.has('bento:vinho') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Senta-te, camarada. Aqui a bordo só se joga, come e espera.', ask: [{ text: 'Trouxe vinho.', when: (m) => m.has.has('vinho'), go: 'vinho' }, { text: 'Onde fica a casa das máquinas?', go: 'maquinas', once: true }, { text: 'O que é que levam no porão?', go: 'porao', once: true }, { text: 'Fica para a próxima.' }] },
        vinho: { text: 'És um santo! Olha, o maquinista sobe sempre que lhe dão cigarros. E o comandante anda a dormir no convés. Perdeu as chaves da cabine num bar, e tem vergonha de dizer.', clue: 'O Bento, sobre a tripulação', run: (m) => { m.has.delete('vinho'); m.flag('bento:vinho'); m.flag('sabe:cabine'); }, ask: [{ text: 'À tua saúde.' }] },
        maquinas: { text: 'Lá em baixo, por trás do porão. Mas o Tomé não deixa lá entrar ninguém, nem o próprio comandante.', clue: 'O Bento, sobre a casa das máquinas', ask: [{ text: 'E o que é que levam no porão?', go: 'porao', once: true }, { text: 'Obrigado.' }] },
        porao: { text: 'Cenários de cinema. É o que diz o papel. Mas de noite trouxeram umas caixas, e quem as trouxe não disse boa noite.', ask: [{ text: 'E a casa das máquinas?', go: 'maquinas', once: true }, { text: 'Interessante.' }] },
        fim: { text: 'Isto é que é vinho! Se precisares de mim, estou aqui até ao ano que vem.' },
      } },
    { who: 'maquinista', start: 'ola', when: (m) => !m.done.has('maquinas'),
      nodes: {
        ola: { text: 'Quem és tu? Aqui em baixo só entra quem cheira a óleo.', ask: [{ text: 'Trago-te um maço de cigarros.', when: (m) => m.has.has('cigarros'), go: 'cigarros' }, { text: 'Dez mil, e vais apanhar ar.', pay: 10000, go: 'paga' }, { text: 'O comandante chama por ti.', go: 'mentira', once: true }, { text: 'Enganei-me na porta.' }] },
        cigarros: { text: 'Três dias, irmão! Três dias! Vou fumar lá acima. Não mexas no quadro, que pára tudo.', run: (m) => { m.has.delete('cigarros'); m.goesOut('maquinista'); } },
        paga: { text: 'Por dez mil vou apanhar ar, sol, e o que for preciso. Dá-me dez minutos.', run: (m) => m.goesOut('maquinista') },
        mentira: { text: 'O comandante foi à cidade procurar umas chaves. Põe-te a andar, antes que eu chame alguém.', ask: [{ text: 'Trago-te um maço de cigarros.', when: (m) => m.has.has('cigarros'), go: 'cigarros' }, { text: 'Já fui.' }] },
      } },
    { who: 'clandestino', start: (m) => (m.done.has('descansa') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não chames ninguém! Tenho um concerto do outro lado do mar, e o bilhete ficou no outro casaco.', ask: [{ text: 'Não te vi. O que é que sabes deste porão?', go: 'sabe' }, { text: 'Fica descansado.' }] },
        sabe: { text: 'De noite trouxeram quatro caixas. Brilham às escuras. Estão ali, atrás dos sacos. E o homem das máquinas canta quando está sozinho. Desafina.', clue: 'O músico do porão, sobre as caixas', ask: [{ text: 'Boa sorte com o concerto.' }] },
        fim: { text: 'Obrigado pela comida. Se perguntarem, este porão está vazio.' },
      } },
  ],
  jobs: [
    { id: 'camiao', kind: 'haul', from: [18.4, -43.4], to: [3.6, -52.2], n: 6, pay: 6000, what: 'caixas' },
    { id: 'bar', kind: 'serve', n: 8, pay: 8000, wait: 50, drinks: [{ name: 'cerveja', at: [-6.6, -57.75] }, { name: 'gasosa', at: [-4.7, -57.75] }, { name: 'café', at: [-2.8, -57.75] }],
      seats: [{ at: [-6.8, -55.45], who: 'mesa1a' }, { at: [-4.2, -55.05], who: 'mesa2' }, { at: [-1.2, -55.45], who: 'mesa3' }],
      hear: [{ after: 3, who: 'Cliente', voice: 't2', text: 'O Pimenta deve dinheiro a meio porto. Se o navio não sair hoje, vem cá ele próprio gritar com toda a gente.', clue: 'Conversa no bar, sobre o Pimenta' }, { after: 6, who: 'Marinheiro', voice: 't1', text: 'No porão há caixas que ninguém pode ver. Eu cá não pergunto. O último que perguntou foi a nado para casa.', clue: 'Conversa no bar, sobre o porão' }] },
    { id: 'estiva', kind: 'haul', from: [25.0, 8.2], to: [-7.2, 36.6], n: 4, pay: 4000, what: 'caixas' },
  ],
  places: [
    { name: 'Dona Rosa', at: [-17.3, -37.4], icon: 'pessoa' }, { name: 'Bar O Cais', at: [-3.6, -56], icon: 'bar' }, { name: 'Loja do Amílcar', at: [5.4, -56], icon: 'loja' }, { name: 'Oficina do Abel', at: [-13.4, -56], icon: 'oficina' }, { name: 'Camião', at: [12.6, -43], icon: 'trabalho' },
    { name: 'Buraco no muro', at: [-54.9, -36], icon: 'escada', after: 'buraco' }, { name: 'Despachos', at: [-32, -1], icon: 'casa' }, { name: 'Refeitório', at: [-12.6, 1.2], icon: 'bar' }, { name: 'Armazém 3', at: [25, 0], icon: 'trabalho' }, { name: 'Escada do navio', at: [-9.6, 38], icon: 'barco' }, { name: 'Escada do porão', at: [-2, 51.7], icon: 'escada', after: 'estiva' }, { name: 'Cabine do comandante', at: [26, 46], icon: 'casa', after: 'sabe:cabine' }, { name: 'Casa das máquinas', at: [14, 48.4], icon: 'luz', after: 'estiva' },
  ],
};
