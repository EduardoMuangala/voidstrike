import { Grua } from '../cenas';
import { hunt, type Hunt } from './acao';
import { left, man } from './ajuda';
import type { Mission } from '../mission';
import type { Person, Tale } from '../missions';
import { nameBoard } from '../signs';
import { board, solve } from '../riddle';

const f = (x: number, z: number, o: object = {}) => ({ x, z, ...o });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
/** Somebody on a stool by a table. */
const guest = (id: string, model: string, voice: string, x: number, z: number, tx: number, tz: number, o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe: [-1.2, -58.8], stops: [f(x, z, { face: Math.atan2(tx - x, tz - z), act: 'sit', also: 'talk', wait: 999 })], ...o });
/** Somebody on the way along the avenue, to and fro. */
const passer = (id: string, model: string, voice: string, z: number, a: number, b: number, o: Partial<Person> = {}): Person => ({ id, role: 'civil', model, suit: 'cliente', voice, safe: [a, z], stops: [f(a, z, { wait: 3 }), f((a + b) / 2, z, { wait: 0.1 }), f(b, z, { wait: 5, act: 'phone' }), f((a + b) / 2 + 4, z, { wait: 0.1 })], ...o });
const T = [[-6.8, -55.45], [-4.2, -55.05], [-1.2, -55.45]];
const inside = (m: Mission) => m.where.z > -35.4 && m.where.x > -57.6 && m.where.x < 57.6;
const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
/** Has he read what is written there? */
const read = (m: Mission, title: string) => m.notes.some((n) => n.title === title);
/** Nothing goes up into the ship any more. */
const halted = (m: Mission) => m.done.has('maquinas') || m.done.has('carga:parada');
const aboard = (m: Mission) => m.where.z > 41.8 && m.where.x > -31 && m.where.x < 33.6;

/** The port: get in, earn a place on the ship, stop it, and wait for the man who comes running. */
/** He owes Dona Rosa two thousand, and has legs. */
const OWES: Hunt = {
  id: 'zeferino', who: 'camionista', way: [[-6, -39.0], [-22, -38.6], [-34, -44.6], [-26, -51.4], [-6, -51.6], [12, -51.4], [24, -45.4], [8.4, -40.2]], go: 'O Zeferino viu-te vir da banca da Dona Rosa, e fugiu! Corre atrás dele!',
  got: (m) => { m.flag('zeferino:pago'); m.flag('rosa:dinheiro'); m.note('«Pronto, pronto! Toma lá os dois mil da velha!» Leva-os à Dona Rosa.', 6); m.later(3, () => man(m, 'camionista')?.settle()); },
  lost: (m) => { m.note('Deu a volta à avenida e voltou ao camião, a deitar os bofes pela boca. Fala com ele: agora já só quer que lhe descarregues o camião.', 7); m.later(2, () => man(m, 'camionista')?.settle()); },
};
export const PORTO: Tale = {
  money: 3000,
  brief: [
    'O Duarte Pimenta é transportador no porto do Lobito. As cópias da taça viajam com ele, em caixas que dizem «cenários de cinema». Ninguém as abre, porque ninguém quer ver cenários.',
    'Ele não está lá. Trabalha da cidade, agarrado ao telefone, e só aparece quando a carga pára. O navio Estrela do Sul larga hoje: arranja maneira de o prender ao cais, e o Pimenta vem a correr.',
    'Na cancela pedem colete ou passe, e revistam quem entra. Na avenida há um bar, uma loja e uma oficina, e gente que sabe bué e ganha pouco.',
  ],
  intro: {
    story: [
      'O caderno do Moreira diz para onde vão as taças: para o porto do Lobito, em nome do Duarte Pimenta, transportes. Viajam em caixas de cenários, e ninguém as abre.',
      'Hoje ao fim do dia larga o Estrela do Sul, com o maior carregamento de todos. O Pimenta deve kumbu a meio porto, não paga salários há quatro meses, e se este navio sair, sai ele também.',
      'Só que ele não põe cá os pés. Fica na cidade, ao telefone, e só vem quando a carga pára. Por isso tens de entrar no porto, subir ao navio, e fazer com que tudo pare.',
    ],
    you: 'Ao lado de cada carga, no caderno, está a mesma assinatura: «Palanca». Alguém anda a despachar ouro falso em teu nome. A lista de carga do Pimenta diz quem encomenda tudo isto.',
    goal: 'Entra no porto, pára a carga do navio, espera pelo Pimenta, e saca a lista que ele tem no cofre do gabinete.',
    lead: 'Estás na avenida, ao pé da cancela. A Dona Rosa vende fruta mesmo ali, e entra lá todos os dias com o cesto à cabeça. Pergunta-lhe como é que ela faz.',
  },
  limit: { min: [85, 70, 55], by: 'O Estrela do Sul está quase a largar', why: 'Quando a maré subir, o navio larga com a carga toda, e o Pimenta vai atrás do dinheiro.', late: 'O Estrela do Sul apitou três vezes e largou. As caixas vão a caminho, e o Pimenta já não tem razão nenhuma para cá vir.' },
  epilogue: [
    { when: (m) => m.done.has('copias2') && m.done.has('copias'), text: 'As imagens do porão e do armazém correram o porto inteiro. Os estivadores ainda hoje perguntam uns aos outros quantas taças carregaram.' },
    { when: (m) => m.done.has('descansa'), text: 'Três semanas depois, houve concerto do outro lado do mar. O músico dedicou a primeira música a quem lhe deixou pão e peixe seco.' },
    { when: (m) => m.done.has('rosa:zangada'), text: 'Na avenida, a Dona Rosa ainda conta a história do homem que lhe levou o passe à força. Descreve-te muito bem.' },
  ],
  goods: { cartao_cofre: { name: 'Cartão do cofre', look: 'Cinzento, com um carimbo a meio: «D. Pimenta, Transportes». É só passá-lo no cofre.' } },
  sway: { box: [-32, 34.5, 41.6, 56], y: 2.4 },
  cellars: [[-19, 8.45, 43.2, 53.6, -2.6, 0.6], [8.4, 19.55, 44.2, 52.6, -2.6, 0.6]],
  life: {
    lanes: [
      { model: 'candongueiro', path: [[186, -48.2], [-186, -48.2]], speed: 9.5, n: 2, halts: {} }, { model: 'jipe', path: [[186, -48.2], [-186, -48.2]], speed: 11, n: 1 },
      { model: 'candongueiro', path: [[-186, -45.2], [186, -45.2]], speed: 9, n: 2 }, { model: 'camiao', path: [[-186, -45.2], [186, -45.2]], speed: 7.5, n: 1 }, { model: 'autocarro', path: [[186, -48.1], [-186, -48.1]], speed: 8, n: 1 },
      { model: 'mota_gente', path: [[186, -48.4], [-186, -48.4]], speed: 10.5, n: 1 }, { model: 'mota_gente', path: [[-186, -45.0], [186, -45.0]], speed: 10, n: 2 }, { model: 'turismo', path: [[-186, -45.2], [186, -45.2]], speed: 9.5, n: 1 },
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
    guest('mesa1a', 'henrique', 't1', T[0][0] + 0.57, T[0][1] + 0.24, T[0][0], T[0][1]), guest('mesa1b', 'estivador2', 't2', T[0][0] - 0.50, T[0][1] + 0.37, T[0][0], T[0][1]), guest('mesa1c', 'operario', 't1', T[0][0] - 0.07, T[0][1] - 0.62, T[0][0], T[0][1]),
    guest('mesa2', 'operario2', 't2', T[1][0] + 0.57, T[1][1] + 0.24, T[1][0], T[1][1]), guest('mesa2b', 'teresa', 'f1', T[1][0] - 0.50, T[1][1] + 0.37, T[1][0], T[1][1], { size: 0.94 }), guest('mesa3', 'marinheiro', 't1', T[2][0] - 0.50, T[2][1] + 0.37, T[2][0], T[2][1]), guest('mesa3b', 'cozinheira', 'f1', T[2][0] + 0.57, T[2][1] + 0.24, T[2][0], T[2][1], { size: 0.93 }),
    passer('passa1', 'teresa', 'f1', -38.6, -50, 46, { size: 0.94 }), passer('passa2', 'mauro', 't1', -51.3, 44, -48), passer('passa3', 'cozinheira', 'f1', -51.0, -40, 30, { size: 0.93 }), passer('passa4', 'operario', 't2', -39.4, 40, -20),
    { id: 'maquinista', role: 'civil', model: 'operario', suit: 'maquinista', voice: 't2', name: 'Tomé', y: -2.6, stops: [f(15.2, 50.9, { face: N, act: 'back', wait: 999 })] },
    { id: 'clandestino', role: 'civil', model: 'estivador', suit: 'cliente', voice: 't1', name: 'Músico escondido', size: 0.93, y: -2.6, stops: [f(-16.9, 51.2, { face: 1.9, act: 'cross', wait: 999 })] },
    { id: 'empilha', role: 'civil', model: 'estivador2', suit: 'estivador', voice: 't2', safe: [20, 2], stops: [f(20.0, 8.2, { face: E, act: 'read', wait: 12 }), f(1.8, 12.0, { face: N, act: 'back', wait: 5 }), f(1.8, 26.4, { face: N, act: 'talk', wait: 9 }), f(-1.0, 12.0, { wait: 0.1 })] },
    { id: 'limpeza', role: 'civil', model: 'empregada', suit: 'escritorio', voice: 'f3', size: 0.94, safe: [-40.4, 2.0], stops: [f(-39.6, 1.2, { face: W, act: 'work', wait: 16 }), f(-32.2, 4.6, { face: N, act: 'work', wait: 14, say: 'Limpo este chão todos os dias. O lixo a sério, esse, está nas gavetas.' }), f(-30.6, -4.6, { face: S, act: 'work', wait: 12 })] },
    { id: 'recados', role: 'civil', model: 'mauro', suit: 'escritorio', voice: 't1', safe: [-38.6, -3.6], stops: [f(-33.0, -3.0, { face: E, act: 'read', wait: 10 }), f(-32.7, -10.2, { wait: 0.4 }), f(-14.6, -8.6, { face: 0.4, act: 'talk', wait: 12 }), f(6.4, 7.4, { face: E, act: 'read', wait: 14 }), f(-32.7, -10.4, { wait: 0.4 })] },
    { id: 'pinta', role: 'civil', model: 'marinheiro', suit: 'marinheiro', voice: 't1', safe: [26, 50], stops: [f(-24.2, 53.2, { face: N, act: 'work', wait: 26 }), f(-14.0, 43.6, { face: S, act: 'work', wait: 20 }), f(10.6, 53.6, { face: N, act: 'work', wait: 18 })] },
  ],
  edit(d) {
    d.scene = 'grua';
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
    d.checks![0].warn = 'Na cancela pedem colete ou passe, e revistam quem entra. Ou procura outro caminho no mapa (M).';
    p('conferente').stops = [f(22.6, 7.8, { face: 0.2, act: 'read', wait: 45, say: 'Quatro caixas a mais no navio, quatro a menos na minha lista. Bonito serviço.' }), f(13.0, 8.2, { face: E, act: 'read', wait: 16 })];
    d.items.push({ id: 'chaves', model: 'chave', ring: true, opens: 'comandante', at: [-1.35, -58.32], y: 1.235, turn: 0.6, label: 'Levar o molho de chaves', name: 'Molho de chaves', look: 'Três chaves num aro de arame. Numa delas alguém gravou uma âncora.' });
    d.locks!.push({ id: 'maquinas', at: [16.4, 52.0], y: -1.4, reach: 1.7, label: 'Mexer no quadro das máquinas', mark: 'Quadro das máquinas', when: (m) => !m.near('maquinista', 9), puzzle: (s) => ({ kind: 'board', title: 'Quadro da casa das máquinas', about: 'Desliga os guinchos e as bombas, e deixa a ventilação ligada. Se o alarme ficar aceso, ouvem-no no convés.', lamps: ['Guinchos', 'Bombas', 'Ventilação', 'Alarme'], start: 0b0111, goal: 0b0100, alarm: 3, flips: s.maquinas.split(',').map(Number) }), run: (m, ok) => { if (ok) m.stopShip(); } });
    const draw = d.secrets!;
    d.secrets = (r) => ({ ...draw(r), vez: String(Math.floor(r() * 4)), maquinas: board(r, 4, 0b0111, 0b0100).join() });
    d.signs!.push(
      nameBoard([-3.6, 3.44, -52.93], 0, 4.4, ['BAR O CAIS', 'petiscos · cerveja bem gelada'], '#17406b', '#fff3d6', 'bar'),
      nameBoard([5.4, 3.44, -52.93], 0, 3.8, ['LOJA DO AMÍLCAR', 'de tudo um pouco'], '#9c1f14', '#fff3d6', 'loja'),
      nameBoard([-13.4, 3.64, -52.93], 0, 4.4, ['OFICINA DO ABEL', 'motores · soldadura · óleo'], '#efe9da', '#a3241a', 'oficina'),
    );
    d.signs!.push(
      { at: [-52.4, 1.5, -36.22], turn: Math.PI, size: [0.62, 0.62], look: 'papel', text: ['BOLA HOJE', 'às 4,', 'do lado de lá.', '', 'A chapa', 'está solta.'], note: { title: 'Aviso colado no muro', text: 'Os candengues jogam à bola do lado de lá do muro. Ali no canto há uma chapa solta.' } },
    );
    const hook = d.uses.find((u) => u.id === 'gancho')!, drop = hook.run;
    hook.run = (m) => { drop(m); if (m.story.act === 2) { m.done.add('carga:parada'); m.later(1.6, () => m.stopShip()); } };
    d.dark = { after: 28, run: (m) => { if (m.story.act === 2 && !halted(m)) { m.done.add('carga:parada'); m.note('Meio minuto às escuras. Os guinchos arrefeceram, e já ninguém sabe onde ia a conta. A carga parou.', 7); m.goals(true); } } };
    d.uses.push(
      { id: 'diario', at: [26.2, 44.7], y: 3.85, reach: 1.7, label: 'Ler o diário de bordo', hold: 0.4, plain: true, mark: 'Diário de bordo', run: (m) => { const q = solve(m.s.secret.maquinas.split(',').map(Number), 0b0111, 0b0100); m.read('Diário de bordo', `«O Tomé jura que não mexeu em nada. Mas eu ouvi três cliques: ${q.join(', ')}. E depois um silêncio que nunca tinha ouvido neste navio.»`); } },
      { id: 'copias2', at: [-15.2, 49.6], y: -1.5, reach: 2.6, label: 'Filmar as quatro caixas', hold: 2, plain: true, once: true, mark: 'Caixas do porão', run: (m) => m.note('Taças iguais, todas de ouro falso, deitadas em palha. Ficou gravado, com o carimbo do Pimenta.') },
      { id: 'descansa', at: [-17.6, 52.0], y: -2.3, reach: 1.3, label: 'Deixar comida ao músico', hold: 0.6, plain: true, once: true, when: (m) => m.has.has('comida'), run: (m) => m.note('Ele não diz nada, mas guarda metade para depois.') },
    );
  },
  acts: [
    { title: 'Do lado de fora', about: 'O porto só deixa passar quem tem colete ou passe. Fala com quem vive da avenida, e escolhe a tua entrada.',
      open: [{ who: 'Imbondeiro', text: 'O Pimenta não está no porto. Só vem quando a carga pára. Primeiro, tens de entrar.', s: 5 }, { who: 'Imbondeiro', text: 'Quem vende à porta de uma casa sabe sempre quem lá entra. Começa por aí.', s: 5 }],
      skip: inside,
      plans: { must: true, ask: 'Na cancela pedem colete ou passe, e revistam quem entra. Como é que passas?', list: [
        { id: 'passe', name: 'Com o passe da Dona Rosa', about: 'Passe de fornecedora, com carimbo do Pimenta. Ou lho compras, ou cobras a dívida que o Zeferino tem com ela.', cost: '12 000 a 15 000 Kz, ou um favor', known: (m) => m.done.has('sabe:passe') },
        { id: 'colete', name: 'De colete e capacete', about: 'O ajudante do Zeferino faltou e deixou o colete no camião. De estivador, ninguém te olha para a cara.', cost: '5 000 Kz, ou mãos leves', known: (m) => m.done.has('sabe:colete') },
        { id: 'marujo', name: 'Vestido de marinheiro', about: 'O Amílcar tem uma roupa de marinheiro por pagar. É cara, mas abre-te a cancela e depois a escada do navio, sem pedir licença a ninguém.', cost: '9 000 Kz', known: (m) => m.done.has('sabe:marujo') },
        { id: 'buraco', name: 'Pelo buraco do muro', about: 'Há uma chapa de zinco encostada no canto do muro. Passas sem ninguém te revistar, mas do lado de lá estás sem colete, e a patrulha passa ali.', cost: 'De graça, com risco', known: (m) => m.done.has('buraco') || read(m, 'Aviso colado no muro') },
      ] },
      tick: (m) => { const g = man(m, 'camionista'); if (m.done.has('rosa:cobrar') && !m.done.has('zeferino:pago') && !m.story.job && !m.story.talking && (m.done.has('corre:zeferino') || (g?.calm && Math.hypot(g.pos.x - m.where.x, g.pos.z - m.where.z) < 9))) { m.flag('corre:zeferino'); hunt(m, OWES); } },
      tasks: [
        { id: 'rosa', text: 'Fala com a Dona Rosa, que vende fruta ao pé da cancela', at: 'quitandeira', done: (m) => m.story.spoke('quitandeira') || inside(m), hints: ['A Dona Rosa vende fruta ao pé da cancela, e entra no porto todos os dias. Pergunta-lhe como é que se entra.'] },
        { id: 'pistas', text: 'Pergunta a dois deles como se entra no porto: Zeferino, Amílcar ou Celeste', at: (m) => left(m, ['camionista', 'sabe:colete'], ['amilcar', 'sabe:marujo'], ['celeste', 'buraco']), when: (m) => m.story.spoke('quitandeira'), done: (m) => ['sabe:passe', 'sabe:colete', 'sabe:marujo', 'buraco'].filter((w) => m.done.has(w) || (w === 'buraco' && read(m, 'Aviso colado no muro'))).length >= 2 || !!m.story.plan || inside(m), hints: ['Fala com o Zeferino, no camião azul, com o Amílcar, na loja, e com a Celeste, no bar. Cada um conhece uma maneira de entrar.'] },
        { id: 'p_passe', plan: 'passe', text: 'Paga o passe à Dona Rosa, ou troca-o por um favor', at: 'quitandeira', done: (m) => m.has.has('passe') || m.done.has('rosa:cobrar') || inside(m), hints: ['O passe da Dona Rosa custa doze mil. Ou então cobra os dois mil que o Zeferino lhe deve: ele está no camião azul, e vai fugir.'] },
        { id: 'p_divida', plan: 'passe', text: 'Cobra ao Zeferino os dois mil da Dona Rosa: descarrega-lhe o camião', at: 'camionista', when: (m) => m.done.has('rosa:cobrar'), done: (m) => m.has.has('passe') || m.done.has('zeferino:pago') || inside(m), hints: ['O Zeferino está ao pé do camião azul. Fala-lhe do kilapi: ele só paga depois de lhe descarregares as caixas.'] },
        { id: 'p_paga', plan: 'passe', text: 'Leva os dois mil à Dona Rosa, e fica com o passe', at: 'quitandeira', when: (m) => m.done.has('rosa:cobrar') && m.done.has('zeferino:pago'), done: (m) => m.has.has('passe') || inside(m), hints: ['A Dona Rosa está ao pé da cancela, com a fruta. Dá-lhe o dinheiro, e ela dá-te o passe.'] },
        { id: 'p_colete', plan: 'colete', text: 'Arranja o colete que está no camião do Zeferino', then: ['trabalho:camiao', 'Fala com o Zeferino e fica com o colete'], at: 'camionista', done: (m) => m.suit !== 'rua' || inside(m), hints: ['O colete está no camião azul do Zeferino. Compra-lho por cinco mil, ou tira-o quando ele estiver ao telefone.'] },
        { id: 'p_marujo', plan: 'marujo', text: 'Compra a roupa de marinheiro ao Amílcar', at: 'amilcar', done: (m) => m.suit === 'marinheiro' || inside(m), hints: ['O Amílcar, na loja em frente ao portão, vende a roupa de marinheiro por nove mil.'] },
        { id: 'entra', text: 'Entra no porto pela cancela', at: [0, -35], when: (m) => !plan(m, 'buraco') && (!!m.story.plan || m.suit !== 'rua' || m.has.has('passe')), done: inside, hints: ['Vai pela cancela com o passe, o colete ou a roupa de marinheiro. Não leves nada proibido: eles revistam.'] },
        { id: 'muro', plan: 'buraco', text: 'Entra pelo buraco do muro', at: [-54.9, -36], done: inside, hints: ['O muro tem uma chapa solta no canto. Passa por lá, e veste um colete assim que puderes.'] },
        { id: 'ganha', text: 'Faz uns trocos na avenida: há salo no bar e no camião', extra: true, at: ['Bar O Cais', 'Camião'], when: (m) => m.story.spoke('quitandeira'), done: (m) => m.done.has('trabalho:bar') || m.done.has('trabalho:camiao') },
      ] },
    { title: 'Um lugar lá dentro', about: 'Já estás no porto. Descobre o que é que tira o Pimenta da cidade, e arranja maneira de subir ao navio.',
      open: [{ who: 'Imbondeiro', text: 'Estás dentro. Agora descobre o que é que tira o Pimenta da cidade.', s: 5 }, { who: 'Imbondeiro', text: 'Fala com a Dulce, a da prancheta. É ela quem manda na carga, e está marcada no teu ecrã.', s: 5 }],
      plans: { ask: 'No navio só sobe quem carrega ou quem navega. Como é que sobes?', list: [
        { id: 'estiva', name: 'Com o cartão de estiva', about: 'A Dulce precisa de braços. Carregas quatro caixas do armazém até ao navio, e ela dá-te o cartão. Ou compras-lho.', cost: 'Quatro caixas, ou 8 000 Kz', known: () => true },
        { id: 'marinheiro', name: 'Como se fosses da tripulação', about: 'De camisa branca, o homem da escada nem te olha. Se ainda não a tens, tens de voltar à loja do Amílcar.', cost: '9 000 Kz', known: (m) => m.done.has('sabe:marujo') || m.suit === 'marinheiro' },
      ] },
      tasks: [
        { id: 'dulce', text: 'Fala com a Dulce, a da prancheta: é ela quem dá o cartão do navio', at: 'conferente', done: (m) => m.story.spoke('conferente') || m.has.has('estiva') || aboard(m), hints: ['A Dulce anda entre o armazém e o cais, com uma prancheta na mão. Está marcada no teu ecrã.'] },
        { id: 'quando', text: 'Pergunta à Dulce, ou ao escriturário dos Despachos, quando é que o Pimenta vem ao porto', at: 'conferente', done: (m) => m.done.has('sabe:parar'), hints: ['A Dulce, da prancheta, e o escriturário dos Despachos sabem porque é que o Pimenta vem. Pergunta-lhes o que acontece quando a carga pára.'] },
        { id: 'cartao', text: 'Arranja o cartão do navio com a Dulce: leva-lhe as caixas, ou paga', then: ['trabalho:estiva', 'Pede o cartão de estiva à Dulce'], at: 'conferente', when: (m) => !plan(m, 'marinheiro'), done: (m) => m.has.has('estiva') || m.suit === 'marinheiro' || aboard(m), hints: ['A Dulce anda no cais com uma prancheta, e faltam-lhe braços. Leva-lhe quatro caixas do armazém ao navio, e ela dá-te o cartão.'] },
        { id: 'camisa', text: 'Veste a roupa de marinheiro', at: 'amilcar', when: (m) => plan(m, 'marinheiro'), done: (m) => m.suit === 'marinheiro' || aboard(m), hints: ['Veste a roupa de marinheiro. Se não a tens, o Amílcar vende-a na loja em frente ao portão.'] },
        { id: 'refeitorio', text: 'Vê o que está escrito no refeitório', extra: true, at: 'quadro', done: (m) => m.done.has('quadro') },
      ] },
    { title: 'A bordo do Estrela do Sul', about: 'Sobe ao navio, filma o que levam no porão, e faz parar a carga. Enquanto a grua mexer, o Pimenta não vem.',
      open: [{ who: 'Imbondeiro', text: 'Agora o navio. No porão há caixas que ninguém pesou. Quero-as filmadas.', s: 5 }, { who: 'Imbondeiro', text: 'E faz parar aquela grua. Sem carga a subir, ele vem.', s: 4 }],
      plans: { must: true, ask: 'A grua não pára sozinha. Como é que paras a carga?', list: [
        { id: 'maquinas', name: 'No quadro das máquinas', about: 'Desligas os guinchos lá em baixo, e ninguém percebe quem foi. Mas o Tomé não arreda pé: tens de o tirar de lá, com cigarros ou com kumbu.', cost: 'Um maço de cigarros, ou 10 000 Kz', known: (m) => m.done.has('sabe:maquinas') },
        { id: 'apagao', name: 'Às escuras', about: 'O quadro do porto está na cabine elétrica, do lado do comboio. Sem luz não há grua. Mas vem logo alguém ver o que se passa, e tens de aguentar meio minuto.', cost: 'Uma corrida', known: () => true },
        { id: 'largar', name: 'Largar a carga no cais', about: 'Mexes no quadro da grua e deixas cair tudo. Pára na hora, e faz um barulho dos diabos. Só que essa surpresa já não a tens para o Pimenta.', cost: 'Perdes a grua para depois', known: (m) => m.done.has('sabe:grua') || m.done.has('grua') },
      ] },
      tasks: [
        { id: 'sobe', text: 'Entra no navio escondido na carga da grua', say: (m) => (m.local instanceof Grua && m.local.waits ? 'Espera ao pé da grua: a carga já volta a descer' : ''), at: 'carga_grua', mark: 'Carga da grua', done: (m) => m.done.has('abordo') || aboard(m), hints: ['A grua vermelha leva caixas do cais para o porão. Chega-te à carga quando ela estiver no chão, e esconde-te lá.', 'Também podes subir pela escada do navio, com o cartão de estiva ou vestido de marinheiro.'] },
        { id: 'porao', text: 'Filma o que esconderam no porão', at: 'copias2', done: (m) => m.done.has('copias2'), hints: ['Desce ao porão e vai até ao fundo, longe da luz da escotilha. As caixas sem marca são as que queres filmar.', 'O rapaz que dorme no porão viu onde as puseram. Pergunta-lhe.'] },
        { id: 'pergunta', text: 'Pergunta ao Bento como é que se pára este navio', at: 'marujo1', done: (m) => !!m.story.plan || halted(m), hints: ['O Bento está no convés. Pergunta-lhe como é que se pára a carga: há três maneiras.'] },
        { id: 'tome', plan: 'maquinas', text: 'Tira o Tomé da casa das máquinas', at: 'maquinista', done: (m) => !m.near('maquinista', 200) || halted(m), hints: ['O Tomé, da casa das máquinas, não fuma há três dias. Compra cigarros no bar ou na loja, e dá-lhos.'] },
        { id: 'para', plan: 'maquinas', text: 'Desliga os guinchos no quadro das máquinas', at: 'maquinas', done: halted, hints: ['O quadro das máquinas está na casa das máquinas, em baixo. Desliga os guinchos enquanto o Tomé lá não está.'] },
        { id: 'apaga', plan: 'apagao', text: 'Corta a luz do porto, na cabine elétrica, e aguenta meio minuto', say: (m) => (m.powered ? '' : 'Luz cortada. Fica na cabine meio minuto, e não deixes ninguém ligá-la'), at: [55.1, 9.4], done: halted, hints: ['A cabine elétrica está do lado da linha do comboio. Desliga a luz, e não deixes ninguém ligá-la durante meio minuto.'] },
        { id: 'larga', plan: 'largar', text: 'Mexe no quadro da grua e solta a carga', at: [-16.4, 27.9], done: halted, hints: ['O quadro da grua está no cais. Solta a carga, e afasta-te logo.'] },
        { id: 'comandante', text: 'Descobre o que o comandante guarda na cabine', extra: true, when: (m) => m.has.has('chaves') || m.done.has('sabe:cabine'), at: 'diario', done: (m) => m.done.has('diario') },
        { id: 'rapaz', text: 'Há alguém escondido no porão. Vai ver quem é', extra: true, when: (m) => m.where.y < 0, at: 'clandestino', done: (m) => m.story.spoke('clandestino') },
      ] },
    { title: 'O Pimenta', about: 'A carga parou, e o Pimenta vem a caminho com o guarda-costas. Anda sempre pelos mesmos sítios: varanda, gabinete, armazém, linha, grua e porão.',
      set: (m, again) => m.comes(['pimenta', 'valadas'], again),
      open: [{ who: 'Imbondeiro', text: 'Resultou. O Pimenta vem de carro, com o Valadas ao lado. Sai daí e escolhe bem o sítio.', s: 5 }, { who: 'Imbondeiro', text: 'A lista de carga está no cofre do gabinete. É para queimar, não é para ler.', s: 4.5 }],
      plans: { ask: 'O Pimenta vai andar pelo porto a gritar com toda a gente. Onde é que o esperas?', list: [
        { id: 'grua', way: 0, name: 'Debaixo da grua', about: 'Vai ver a carga de perto, com três toneladas por cima da cabeça. O quadro da grua larga tudo, se souberes os botões.', cost: 'Resolver o quadro da grua', known: (m) => !m.done.has('gancho') },
        { id: 'linha', way: 1, name: 'No meio da linha', about: 'Fala ao telefone entre os carris. Lá em cima há um vagão que só tem o travão de mão.', cost: 'Acertar na hora', known: (m) => m.done.has('quadro') || m.done.has('sabe:vagao') },
        { id: 'porao', way: 2, name: 'À beira do porão', about: 'Debruça-se na escotilha, e falta lá a corrente. Estás a bordo, és da casa, e ninguém repara num empurrão.', cost: 'Sangue-frio', known: (m) => m.done.has('quadro') || m.done.has('abordo') || m.done.has('copias2') },
        { id: 'cafe', way: 3, name: 'No café das cinco', about: 'Bebe sempre na varanda, virado para o navio. Umas gotas para dormir no café, e ninguém pergunta nada.', cost: 'Uma ida ao fundo do armazém', known: (m) => m.done.has('quadro') || m.has.has('veneno') },
      ] },
      tasks: [
        { id: 'chega', text: 'Espera que o Pimenta chegue', at: (m) => (plan(m, 'grua') ? [-16.4, 27.9] : plan(m, 'linha') ? [52.6, 23.2] : plan(m, 'porao') ? 'Escada do navio' : plan(m, 'cafe') ? [-29.7, 8.0] : 'Despachos'), done: (m) => m.done.has('chegou') || !m.target.alive, hints: ['O Pimenta vem de carro com o Valadas. Vai já para o sítio que escolheste, e espera por ele.'] },
        { id: 'codigo', text: 'Arranja o cartão do cofre do Pimenta, e tira de lá a lista de carga', lock: 'cofre', at: (m) => (m.done.has('cofre') ? 'manifesto' : 'cofre'), when: (m) => !m.target.alive, done: (m) => m.has.has('manifesto'), hints: ['O cofre abre com um cartão, e quem anda com ele é o escriturário, nos Despachos. Não recebe há quatro meses: por cinco mil, dá-to.', 'Sem dinheiro, tira-lho do bolso, por trás, quando ele se levantar. O Pimenta também anda com um.'] },
      ] },
  ],
  talks: [
    { who: 'quitandeira', calls: true, start: (m) => (m.has.has('passe') ? 'fim' : m.done.has('rosa:dinheiro') ? 'feito' : m.done.has('rosa:cobrar') ? 'espera' : m.story.spoke('quitandeira') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Água fresca, manga, banana! O que é que vai ser, meu filho?', ask: [{ text: 'Mãe, preciso de entrar no porto.', go: 'entrar' }, { text: 'E ali dentro, quem é que manda?', go: 'manda', once: true }, { text: 'Uma água fresca, mãe.', pay: 200, go: 'agua', once: true }] },
        volta: { text: 'Outra vez tu. Já resolveste a tua vida?', ask: [{ text: 'Ainda tou na mesma: preciso de entrar no porto.', go: 'passe' }, { text: 'E ali dentro, quem é que manda?', go: 'manda', once: true }, { text: 'Vim só dar um kandando.' }] },
        agua: { text: 'Está geladinha. Com este calor, até os guardas da cancela me compram fiado.', ask: [{ text: 'Mãe, preciso de entrar no porto.', go: 'entrar' }, { text: 'Valeu, Mãe Rosa.' }] },
        manda: { shows: ['Armazém 3', 'Despachos'], text: 'Manda o Pimenta, mas esse quase não aparece. Quem lá anda de prancheta é a Dulce, e quem telefona é o Vasco, na casa cor-de-rosa.', clue: 'A Dona Rosa, sobre quem manda no porto', ask: [{ text: 'E pra entrar, faz-se como?', go: 'entrar' }, { text: 'Tá anotado, mãe.' }] },
        entrar: { text: 'Sem colete e sem passe, ninguém entra. Mas eu entro todos os dias, a vender o almoço.', ask: [{ text: 'E a mãe entra como?', go: 'passe' }, { text: 'E mais ninguém arranja maneira?', go: 'outros', once: true }, { text: 'Então fica pra outro dia.' }] },
        outros: { shows: ['Camião', 'Loja do Amílcar', 'Bar O Cais'], text: 'O Zeferino do camião tem lá um colete a mais. O Amílcar vende roupa de marinheiro. E a Celeste, do bar, sabe por onde passam os miúdos para ir à bola. Mas eu não te disse nada.', clue: 'A Dona Rosa, sobre quem ajuda', run: (m) => { m.flag('sabe:colete'); m.flag('sabe:marujo'); }, ask: [{ text: 'E a mãe, entra como?', go: 'passe' }, { text: 'Boca fechada, mãe.' }] },
        passe: { text: 'Com isto. Passe de fornecedora, carimbado pelo Pimenta. Nem me pedem colete, só me revistam o cesto.', run: (m) => m.flag('sabe:passe'), ask: [{ text: 'Vende-me esse passe, mãe.', go: 'preco' }, { text: 'Empresta-mo só hoje. Faço-te um favor.', go: 'favor' }, { text: 'Passa pra cá o passe, senão há maka.', go: 'ameaca' }, { text: 'Vou pensar nesse mambo.' }] },
        preco: { text: 'Quinze mil. E se te apanharem, roubaste-mo.', ask: [{ text: 'E a gasosa que te levei, mãe? Faz lá isso por dez.', pay: 10000, go: 'vendido', when: (m) => m.done.has('recado:quitandeira') }, { text: 'Toma lá os quinze paus.', pay: 15000, go: 'vendido' }, { text: 'Xé, mãe! Dez paus, e já é bué.', go: 'regateia', once: true }, { text: 'Tou liso. E se for um favor?', go: 'favor' }] },
        regateia: { text: 'Dez? Ai, meu filho. Doze mil, e não se fala mais nisso.', ask: [{ text: 'Doze, fechado.', pay: 12000, go: 'vendido' }, { text: 'Prefiro fazer-te um favor, mãe.', go: 'favor' }, { text: 'Vou atrás desse kumbu.' }] },
        favor: { shows: ['Camião'], text: 'Um favor? O Zeferino, do camião azul, deve-me dois mil há uma semana. Assim que me vê, foge. Apanha-o, traz-me esse dinheiro, e o passe é teu por hoje.', clue: 'O favor da Dona Rosa', run: (m) => { m.flag('rosa:cobrar'); if (m.done.has('zeferino:pago')) m.flag('rosa:dinheiro'); }, ask: [{ text: 'Tá fechado. Vou-lhe já ao encontro.' }] },
        espera: { text: 'E os meus dois mil? O Zeferino está ali, ao pé do camião azul. Não o deixes fugir.', ask: [{ text: 'Tou a tratar disso, mãe.' }, { text: 'Afinal compro-te o passe.', go: 'preco' }] },
        feito: { text: 'Ele pagou? Então ainda há milagres. Toma o passe, e não digas que fui eu.', run: (m) => { m.done.delete('rosa:dinheiro'); m.give('passe', 'Tens o passe da Dona Rosa. Com ele entras no porto mesmo sem colete, mas sem armas.'); }, ask: [{ text: 'Isto fica entre nós, mãe.' }, { text: 'E se isto der maka, há outra saída?', go: 'muro' }] },
        vendido: { text: 'Assim gosto. Mostra-o na mão, não digas o meu nome, e não leves armas, que eles revistam até as mangas.', run: (m) => m.give('passe', 'Tens o passe da Dona Rosa. Com ele entras no porto mesmo sem colete, mas sem armas.'), ask: [{ text: 'Valeu, Mãe Rosa.' }, { text: 'E se isto der maka, há outra saída?', go: 'muro' }] },
        muro: { shows: ['Buraco no muro'], text: 'No canto direito do muro há uma chapa encostada. Os miúdos passam por baixo. Tu, só de gatas.', clue: 'A Dona Rosa, sobre o buraco no muro', run: (m) => m.flag('buraco') },
        ameaca: { text: 'Ai é assim? Toma lá. Mas olha que eu nunca me esqueço de uma cara.', run: (m) => { m.flag('rosa:zangada'); m.give('passe', 'Tens o passe, mas ela vai fazer queixa. Despacha-te a entrar.'); m.later(200, () => { m.has.delete('passe'); m.burnt.add('rua'); m.tellMe({ who: 'Imbondeiro', text: 'A senhora da fruta foi à cancela fazer queixa. Já conhecem a tua cara.' }, true); }); } },
        fim: { text: 'Não te quero ver aqui parado com o meu passe na mão. Vai, vai.' },
      } },
    { who: 'camionista', start: (m) => (m.done.has('trabalho:camiao') && !m.done.has('zeferino:pago') ? 'pago' : m.story.job?.d.id === 'camiao' ? 'anda' : m.done.has('zeferino:pago') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Estou aqui há três horas. Só descarrego quando alguém me ajudar, que o meu ajudante faltou.', ask: [{ text: 'Eu dou-te uma mão. Pagas quanto?', go: 'trabalho' }, { text: 'E o kilapi que tens com a Dona Rosa?', go: 'divida', when: (m) => m.done.has('rosa:cobrar') }, { text: 'E aquele colete ali no camião?', go: 'colete', when: (m) => !m.done.has('colete') }, { text: 'Força aí, mano.' }] },
        trabalho: { text: 'Seis caixas, daqui para a loja do Amílcar, do outro lado da rua. Seis mil na tua mão.', ask: [{ text: 'Bora nessa.', run: (m) => m.story.hire('camiao') }, { text: 'Agora não dá.' }] },
        divida: { text: 'Essa mulher não se esquece de nada! Não tenho trocado nenhum. Descarrega-me o camião, e eu pago o que devo.', ask: [{ text: 'Tá fechado. As caixas tão onde?', run: (m) => m.story.hire('camiao') }, { text: 'Já venho.' }] },
        colete: { text: 'É do meu ajudante. Por cinco mil é teu, colete e capacete. E eu não vi nada.', run: (m) => m.flag('sabe:colete'), ask: [{ text: 'Com o café que te levei, ficam três paus.', pay: 3000, when: (m) => m.done.has('recado:camionista'), run: (m) => { m.flag('colete'); m.wear('estivador'); } }, { text: 'Toma lá os cinco paus.', pay: 5000, run: (m) => { m.flag('colete'); m.wear('estivador'); } }, { text: 'Fica pra depois.' }] },
        anda: { text: 'As caixas estão atrás do camião. A loja é aquela cor de laranja, ali em frente.', ask: [{ text: 'Vou já nessa.' }, { text: 'Fico por aqui. Paga-me só o que já fiz.', run: (m) => m.story.quit() }] },
        pago: { text: 'Bom trabalho! Toma, e leva os dois mil da Rosa. Diz-lhe que eu não fujo de ninguém.', run: (m) => { m.flag('zeferino:pago'); if (m.done.has('rosa:cobrar')) m.flag('rosa:dinheiro'); else m.story.earn(2000); }, ask: [{ text: 'Esse recado dou eu.' }, { text: 'E aquele colete ali no camião?', go: 'colete', when: (m) => !m.done.has('colete') }] },
        fim: { text: 'Agora só espero que me deixem ir para casa. Este porto não anda nem desanda.' },
      } },
    { who: 'celeste', calls: true, reach: 3.1, start: (m) => (m.story.job?.d.id === 'bar' ? 'anda' : m.done.has('trabalho:bar') ? 'depois' : 'ola'),
      nodes: {
        ola: { text: 'Bem-vindo ao Cais. Hoje falta-me gente para servir. Queres beber, ou queres trabalhar?', ask: [{ text: 'Trabalhar. E dá quanto?', go: 'trabalho' }, { text: 'Uma gasosa bem gelada.', pay: 500, go: 'bebida', once: true }, { text: 'Ando atrás do Duarte Pimenta.', go: 'pimenta', once: true }, { text: 'Tava só a passar, mana.' }] },
        trabalho: { text: 'Oito pedidos, oito mil, e as gorjetas são tuas. Vês a mesa que chama, levas a bebida certa. Não tem ciência.', ask: [{ text: 'Bora. Começo por onde?', run: (m) => m.story.hire('bar') }, { text: 'Hoje não dá.' }] },
        bebida: { text: 'Aí tens. Bebe devagar, que a outra já custa mais.', ask: [{ text: 'E salo, há?', go: 'trabalho' }, { text: 'Ando atrás do Duarte Pimenta.', go: 'pimenta', once: true }, { text: 'Valeu, mana.' }] },
        pimenta: { text: 'O Pimenta só cá vem quando a carga pára. O resto do tempo está na cidade, agarrado ao telefone.', clue: 'A Celeste, sobre o Pimenta', ask: [{ text: 'E salo, há?', go: 'trabalho' }, { text: 'Tá apontado, mana.' }] },
        anda: { text: 'Então? As mesas não se servem sozinhas. As bebidas estão ao balcão.', ask: [{ text: 'Vou já nessa.' }, { text: 'Fico por aqui. Paga-me só o que já fiz.', run: (m) => m.story.quit() }] },
        depois: { text: 'Tens jeito. E ouviste as conversas, não ouviste? Quem serve à mesa sabe tudo.', ask: [{ text: 'E pra entrar no porto na calada, faz-se como?', go: 'muro', once: true }, { text: 'E do navio, sabes o quê?', go: 'navio', once: true }, { text: 'E aquelas chaves ali, ao pé das garrafas?', go: 'aro', once: true, when: (m) => !m.has.has('chaves') }, { text: 'Ainda aguento mais umas mesas.', when: (m) => !m.story.job, run: (m) => m.story.hire('bar') }, { text: 'Fica bem, Celeste.' }] },
        muro: { shows: ['Buraco no muro'], text: 'No canto do muro, à direita, há uma chapa de zinco encostada. Os miúdos passam por baixo para ir à bola. Eu nunca te disse nada.', clue: 'A Celeste, sobre o buraco no muro', run: (m) => m.flag('buraco'), ask: [{ text: 'E do navio, sabes o quê?', go: 'navio', once: true }, { text: 'Não ouvi nada, mana.' }] },
        aro: { text: 'Ficou aí na terça. Um senhor de casaco branco e botões dourados, muito importante, que bebeu demais. Ainda não deu por isso.', clue: 'A Celeste, sobre o aro com chaves', ask: [{ text: 'E se eu lhas for entregar?', go: 'leva' }, { text: 'Coitado do madié.' }] },
        leva: { text: 'Leva, que só me ocupam o balcão. E se ele perguntar, eu nem sabia que estavam aí.' },
        navio: { text: 'O maquinista do Estrela do Sul está sem cigarros há três dias. Por um maço, esse homem vende a mãe.', clue: 'A Celeste, sobre o maquinista', ask: [{ text: 'Olha que bom saber.' }] },
      } },
    { who: 'amilcar', reach: 3.1, start: 'ola',
      nodes: {
        ola: { text: 'Tenho de tudo. Se não vês, é porque é mais caro.', ask: [{ text: 'Um maço de cigarros, mano.', pay: 1500, go: 'levas', when: (m) => !m.has.has('cigarros'), run: (m) => m.give('cigarros') }, { text: 'Uma garrafa de vinho.', pay: 2500, go: 'levas', when: (m) => !m.has.has('vinho'), run: (m) => m.give('vinho') }, { text: 'Pão e peixe seco, pra matar a fome.', pay: 800, go: 'levas', when: (m) => !m.has.has('comida'), run: (m) => m.give('comida') }, { text: 'E gazua, tens aí?', pay: 6000, go: 'gazua', when: (m) => !m.has.has('gazua'), run: (m) => m.give('gazua') }, { text: 'E roupa de marinheiro, tens?', go: 'marinheiro', when: (m) => !m.done.has('roupa:mar') }, { text: 'Tou só a ver as montras.' }] },
        levas: { text: 'Aqui tens. Mais alguma coisa?', ask: [{ text: 'Mostra lá mais mambos.', go: 'ola' }, { text: 'É só isso, mano.' }] },
        gazua: { text: 'Isto é para quem perdeu as chaves de casa. Não me contes qual é a casa.', ask: [{ text: 'Mostra lá mais mambos.', go: 'ola' }, { text: 'É só isso, mano.' }] },
        marinheiro: { text: 'Deixaram-me uma roupa por pagar, camisa branca e tudo. Nove mil, e serve-te como uma luva.', run: (m) => m.flag('sabe:marujo'), ask: [{ text: 'Tá a cuiar. Dá cá isso.', pay: 9000, run: (m) => { m.flag('roupa:mar'); m.wear('marinheiro'); } }, { text: 'Xé, isso é bué de kumbu.' }] },
      } },
    { who: 'abel', start: (m) => (m.done.has('saco:enviado') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Se está partido, eu arranjo. Se não está, espera aí que eu parto.', ask: [{ text: 'Preciso de meter um saco lá dentro, na calada.', go: 'saco', when: (m) => m.armed }, { text: 'E do Estrela do Sul, o mestre sabe o quê?', go: 'navio', once: true }, { text: 'Boa tarde, mestre.' }] },
        saco: { text: 'O empilhador do porto vem cá mudar o óleo. Cinco mil, e o teu saco aparece atrás do refeitório daqui a dois minutos.', ask: [{ text: 'Tá fechado. Leva-o.', pay: 5000, go: 'leva', run: (m) => m.send([-17.2, -2.6], 100, 'O saco com as armas já está lá dentro, atrás do refeitório.') }, { text: 'Prefiro levá-lo eu, mestre.' }] },
        leva: { text: 'Eu não sei o que lá está dentro, e tu não me disseste. Assim dormimos os dois.', run: (m) => m.flag('saco:enviado') },
        navio: { text: 'Esse navio está preso por arames. Quem mexer no quadro certo, lá em baixo, pára os guinchos todos.', clue: 'O Mestre Abel, sobre o navio', run: (m) => m.flag('sabe:maquinas'), ask: [{ text: 'E chega-se lá por onde?', go: 'porta', once: true }, { text: 'Valeu, mestre.' }] },
        porta: { shows: ['Escada do porão'], text: 'Pelo porão. Há uma escada de ferro no canto, e ao fundo uma porta amarela. Eu próprio a pintei.', clue: 'O Mestre Abel, sobre a casa das máquinas' },
        fim: { text: 'O teu recado já seguiu. Agora põe-te a andar, que isto não é sala de espera.' },
      } },
    { who: 'escriturario', start: (m) => (m.done.has('sabe:parar') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'O doutor não está. E não me pergunte quando vem, que eu só carimbo.', ask: [{ text: 'Tenho aqui cinco paus que perguntam por mim.', pay: 5000, go: 'compra' }, { text: 'Kota, há maka com a carga.', go: 'carga' }, { text: 'Deves facturar bué, pra guardar tanto segredo.', go: 'queixa' }, { text: 'Foi mal, enganei-me na porta.' }] },
        carga: { text: 'Problemas com a carga? Se os guinchos pararem, telefono ao doutor e ele está cá em cinco minutos. Enquanto andarem, não me incomode.', clue: 'O escriturário, sobre o Pimenta', run: (m) => m.flag('sabe:parar'), ask: [{ text: 'Deves facturar bué, pra guardar tanto segredo.', go: 'queixa', when: (m) => !m.has.has('cartao_cofre') }, { text: 'Então tá tudo a andar. Bom salo, kota.' }] },
        queixa: { text: 'Bem? Há quatro meses que não vejo salário. Ele diz que é do banco. O banco diz que é dele.', ask: [{ text: 'E o que é que tira o homem da cidade?', go: 'carga', when: (m) => !m.done.has('sabe:parar') }, { text: 'Toma lá três paus, pra ajudar no cubico.', pay: 3000, go: 'compra' }] },
        compra: { text: 'O senhor é um homem sério. Se os guinchos do navio pararem, ele vem a correr. É a única coisa que o tira da cidade. E leve o cartão do cofre, que eu digo que o perdi.', clue: 'O que o escriturário vendeu', run: (m) => { m.flag('sabe:parar'); if (!m.has.has('cartao_cofre')) m.give('cartao_cofre', 'Tens o cartão do cofre do Pimenta.'); }, ask: [{ text: 'Eu nunca cá pus os pés.' }] },
        fim: { text: 'Já falámos. Se perguntarem, estávamos a tratar de um selo.', ask: [{ text: 'E o cartão do cofre? Tenho aqui cinco paus.', pay: 5000, go: 'compra', when: (m) => !m.has.has('cartao_cofre') && !m.done.has('cofre') }, { text: 'Bom salo, kota.' }] },
      } },
    { who: 'conferente', start: (m) => (m.story.job?.d.id === 'estiva' ? 'anda' : m.has.has('estiva') ? 'fim' : m.done.has('trabalho:estiva') ? 'cartao' : 'ola'),
      nodes: {
        ola: { text: 'Se vens trabalhar, chegas tarde. Se vens ver, vai-te embora.', ask: [{ text: 'Vim pro salo, chefe.', go: 'trabalho' }, { text: 'E essa lista, tem maka?', go: 'faltam', once: true }, { text: 'E o Pimenta, quando é que aparece?', go: 'pimenta', when: (m) => !m.done.has('sabe:parar') }, { text: 'Já tou a bazar.' }] },
        pimenta: { shows: ['Despachos'], text: 'O Pimenta? Esse só sai da cidade se a carga parar. Os guinchos calam-se, o escriturário telefona-lhe, e ele vem a correr.', clue: 'A Dulce, sobre o Pimenta', run: (m) => m.flag('sabe:parar'), ask: [{ text: 'Vim pro salo, chefe.', go: 'trabalho', when: (m) => !m.done.has('trabalho:estiva') && !m.has.has('estiva') }, { text: 'Valeu, chefe.' }] },
        trabalho: { text: 'Quatro caixas, daqui da porta do armazém até ao pé da escada do navio. Depois dou-te o cartão de estiva.', ask: [{ text: 'Sem maka. Vou já.', run: (m) => m.story.hire('estiva') }, { text: 'E se forem oito paus pelo cartão, e eu não suo?', pay: 8000, go: 'comprado' }, { text: 'Já venho.' }] },
        anda: { text: 'As caixas estão à porta, e a escada do navio é ali em frente, no cais. Passa entre as linhas do comboio.' },
        cartao: { shows: ['Escada do navio'], text: 'Rápido e calado, como eu gosto. Toma o cartão. Com isto sobes a bordo, mas não mexas em nada.', run: (m) => { m.give('estiva', 'Tens o cartão de estiva. Já podes subir ao navio.'); m.free.add('Navio Estrela do Sul'); m.free.add('Porão do navio'); }, ask: [{ text: 'Valeu. E essa lista, bate certo?', go: 'faltam', once: true }, { text: 'E o Pimenta, quando é que aparece?', go: 'pimenta', when: (m) => !m.done.has('sabe:parar') }, { text: 'Valeu, chefe.' }] },
        comprado: { shows: ['Escada do navio'], text: 'Oito mil? Hoje toda a gente quer ir ver barcos. Toma, e eu não te conheço.', run: (m) => { m.give('estiva', 'Tens o cartão de estiva. Já podes subir ao navio.'); m.free.add('Navio Estrela do Sul'); m.free.add('Porão do navio'); }, ask: [{ text: 'Nem eu a ti, mana.' }] },
        faltam: { shows: ['Escada do porão'], text: 'Faltam-me quatro caixas. Foram direitas para o fundo do porão, sem passar na balança. Se alguém as filmasse, eu dormia melhor.', clue: 'A Dulce, sobre as quatro caixas', ask: [{ text: 'Deixa comigo. E salo, há?', go: 'trabalho', when: (m) => !m.done.has('trabalho:estiva') && !m.has.has('estiva') }, { text: 'Fico de olho.' }] },
        fim: { text: 'Já tens o cartão. Do que é que estás à espera, de um beijo?', ask: [{ text: 'E o Pimenta, quando é que aparece?', go: 'pimenta', when: (m) => !m.done.has('sabe:parar') }, { text: 'Tá bem. Valeu.' }] },
      } },
    { who: 'marujo1', start: (m) => (m.done.has('bento:vinho') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Senta-te, marujo. Aqui a bordo só se joga, come e espera.', ask: [{ text: 'Trouxe um vinho pra malta.', when: (m) => m.has.has('vinho'), go: 'vinho' }, { text: 'E se este navio parasse, era por onde?', go: 'parar', once: true }, { text: 'A casa das máquinas fica onde?', go: 'maquinas', once: true }, { text: 'E no porão, levam o quê?', go: 'porao', once: true }, { text: 'Fica pra próxima.' }] },
        parar: { text: 'Este navio pára por tudo e por nada. Se os guinchos se desligam lá em baixo, pára. Se falta a luz do porto, pára. E da última vez parou porque a grua largou a carga no cais. O Pimenta veio de roupão.', clue: 'O Bento, sobre o que pára o navio', run: (m) => { m.flag('sabe:maquinas'); m.flag('sabe:grua'); }, ask: [{ text: 'De roupão? Isso queria eu ver.' }] },
        vinho: { shows: ['Cabine do comandante'], text: 'És um santo! Olha, o maquinista sobe sempre que lhe dão cigarros. E o comandante anda a dormir no convés. Perdeu as chaves da cabine num bar, e tem vergonha de dizer.', clue: 'O Bento, sobre a tripulação', run: (m) => { m.has.delete('vinho'); m.flag('bento:vinho'); m.flag('sabe:cabine'); }, ask: [{ text: 'À nossa, marujo.' }] },
        maquinas: { shows: ['Casa das máquinas'], text: 'Lá em baixo, por trás do porão. Mas o Tomé não deixa lá entrar ninguém, nem o próprio comandante.', clue: 'O Bento, sobre a casa das máquinas', run: (m) => m.flag('sabe:maquinas'), ask: [{ text: 'E no porão, levam o quê?', go: 'porao', once: true }, { text: 'Valeu, marujo.' }] },
        porao: { text: 'Cenários de cinema. É o que diz o papel. Mas de noite trouxeram umas caixas, e quem as trouxe não disse boa noite.', ask: [{ text: 'E a casa das máquinas, fica onde?', go: 'maquinas', once: true }, { text: 'Olha que mambo.' }] },
        fim: { text: 'Isto é que é vinho! Se precisares de mim, estou aqui até ao ano que vem.' },
      } },
    { who: 'maquinista', start: 'ola', when: (m) => !m.done.has('maquinas'),
      nodes: {
        ola: { text: 'Quem és tu? Aqui em baixo só entra quem cheira a óleo.', ask: [{ text: 'Trouxe-te uns cigarritos, mano.', when: (m) => m.has.has('cigarros'), go: 'cigarros' }, { text: 'Toma dez paus, e vai apanhar ar.', pay: 10000, go: 'paga' }, { text: 'O comandante tá a chamar por ti.', go: 'mentira', once: true }, { text: 'Foi mal, enganei-me na porta.' }] },
        cigarros: { text: 'Três dias, irmão! Três dias! Vou fumar lá acima. Não mexas no quadro, que pára tudo.', run: (m) => { m.has.delete('cigarros'); m.goesOut('maquinista'); } },
        paga: { text: 'Por dez mil vou apanhar ar, sol, e o que for preciso. Dá-me dez minutos.', run: (m) => m.goesOut('maquinista') },
        mentira: { text: 'O comandante foi à cidade procurar umas chaves. Põe-te a andar, antes que eu chame alguém.', ask: [{ text: 'Calma, mano. Trouxe-te uns cigarritos.', when: (m) => m.has.has('cigarros'), go: 'cigarros' }, { text: 'Já bazei.' }] },
      } },
    { who: 'clandestino', start: (m) => (m.done.has('descansa') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Não chames ninguém! Tenho um concerto do outro lado do mar, e o bilhete ficou no outro casaco.', ask: [{ text: 'Relaxa, mano, nem te vi. E deste porão, sabes o quê?', go: 'sabe' }, { text: 'Fica na boa.' }] },
        sabe: { text: 'De noite trouxeram quatro caixas. Brilham às escuras. Estão ali, atrás dos sacos. E o homem das máquinas canta quando está sozinho. Desafina.', clue: 'O músico do porão, sobre as caixas', ask: [{ text: 'Parte tudo nesse concerto, mano.' }] },
        fim: { text: 'Obrigado pela comida. Se perguntarem, este porão está vazio.' },
      } },
  ],
  jobs: [
    { id: 'camiao', kind: 'haul', from: [18.4, -43.4], to: [3.6, -52.2], n: 6, pay: 6000, what: 'caixas', cart: [17.2, -44.9, -1.2] },
    { id: 'bar', kind: 'serve', n: 8, pay: 8000, wait: 95, room: 10, cart: { at: [0.3, -57.3, -1.57], has: [['cerveja', 30], ['gasosa', 20]] }, drinks: [{ name: 'cerveja', at: [-6.6, -57.75] }, { name: 'gasosa', at: [-4.7, -57.75] }, { name: 'café', at: [-2.8, -57.75] }],
      seats: [{ at: [-6.8, -55.45], who: 'mesa1a', name: 'Mesa do canto', heads: 3 }, { at: [-4.2, -55.05], who: 'mesa2', name: 'Mesa da porta', heads: 2 }, { at: [-1.2, -55.45], who: 'mesa3', name: 'Mesa da janela', heads: 2 }],
      errands: [
        { who: 'quitandeira', want: [['gasosa', 1]], after: 3, text: 'Recado da Celeste: a Dona Rosa pediu uma gasosa. Está lá fora, ao pé da cancela. Aproveita enquanto as mesas bebem.', run: (m) => m.note('A Dona Rosa bebeu a gasosa de um trago. Quem lhe mata a sede, leva desconto.', 5) },
        { who: 'camionista', want: [['café', 1]], after: 3, text: 'E um café para o Zeferino, ao pé do camião azul. Está ali há três horas.', run: (m) => m.note('O Zeferino já não está de tão mau humor. Quando falares com ele, vai lembrar-se do café.', 5) },
      ],
      hear: [{ after: 3, who: 'Cliente', voice: 't2', text: 'O Pimenta deve dinheiro a meio porto. Se o navio não sair hoje, vem cá ele próprio gritar com toda a gente.', clue: 'Conversa no bar, sobre o Pimenta' }, { after: 6, who: 'Marinheiro', voice: 't1', text: 'No porão há caixas que ninguém pode ver. Eu cá não pergunto. O último que perguntou foi a nado para casa.', clue: 'Conversa no bar, sobre o porão' }] },
    { id: 'estiva', kind: 'haul', from: [25.0, 8.2], to: [-7.2, 36.6], n: 4, pay: 4000, what: 'caixas', cart: [23.7, 9.3, -0.8] },
  ],
  places: [
    { name: 'Dona Rosa', at: [-17.3, -37.4], icon: 'pessoa' }, { name: 'Bar O Cais', at: [-3.6, -56], icon: 'bar' }, { name: 'Loja do Amílcar', at: [5.4, -56], icon: 'loja' }, { name: 'Oficina do Abel', at: [-13.4, -56], icon: 'oficina' }, { name: 'Camião', at: [12.6, -43], icon: 'camiao' },
    { name: 'Buraco no muro', at: [-54.9, -36], icon: 'escada', after: 'buraco' }, { name: 'Despachos', at: [-32, -1], icon: 'casa' }, { name: 'Refeitório', at: [-12.6, 1.2], icon: 'bar' }, { name: 'Armazém 3', at: [25, 0], icon: 'trabalho' }, { name: 'Escada do navio', at: [-9.6, 38], icon: 'barco' }, { name: 'Escada do porão', at: [-3.1, 51.1], icon: 'escada', after: 'estiva' }, { name: 'Cabine do comandante', at: [26, 46], icon: 'casa', after: 'sabe:cabine' }, { name: 'Casa das máquinas', at: [14, 48.4], icon: 'luz', after: 'estiva' },
  ],
};
