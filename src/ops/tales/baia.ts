import * as THREE from 'three';
import * as cases from '../cases';
import type { Mission } from '../mission';
import type { MissionDef, Person } from '../missions';
import type { Guard } from '../guard';
import { nameBoard } from '../signs';
import { pick, tail, type Tail } from './acao';
import { f, lot, man, noted, out, plan, sees } from './ajuda';

/**
 * The bay of Luanda, and the office tower that looks at it. Four gentlemen with the same case walk along the promenade; one of them will sign as
 * «Palanca» on the tenth floor. First one finds out which, then one gets in, climbs from floor to floor under another name, breaks the deal, and has
 * five minutes to reach the roof. The bay is round, so places are told by their angle, in degrees to the west, and their distance from its middle,
 * just as in the script that built it; those in the tower by its own axes and the height of the floor.
 */
type P2 = [number, number];
const turn = (a: number) => (-a * Math.PI) / 180;
/** `u` metres to the west along the curve and `v` towards the water. */
export const P = (a: number, r: number, u = 0, v = 0): P2 => { const q = (a * Math.PI) / 180, b = -q; return [r * Math.sin(q) + u * Math.cos(b) + v * Math.sin(b), 130 - r * Math.cos(q) - u * Math.sin(b) + v * Math.cos(b)]; };
const at = (a: number, r: number, u: number, v: number, face: number, o = {}) => { const p = P(a, r, u, v); return f(p[0], p[1], { face: turn(a) + (face * Math.PI) / 180, ...o }); };
const box = (l: P2[]): [number, number, number, number] => [Math.min(...l.map((p) => p[0])), Math.max(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[1]))];
/** The tower: `u` to the west along its front, `v` towards the avenue; `Y` is the height of a floor. */
const TA = (52 / 171) * (180 / Math.PI), TR = 171, T = (u: number, v: number) => P(TA, TR, u, v), Y = (n: number) => (n ? 5.2 + 3.4 * (n - 1) : 0);
const inT = (u: number, v: number, face: number, o = {}) => at(TA, TR, u, v, face, o);
const area = (u0: number, u1: number, v0: number, v1: number) => { const poly = [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]; return { poly, box: box(poly) }; };
/** Which floor of the tower he is on, and whether he is in it at all. */
const floor = (m: Mission) => { const l = m.s.level, p = m.s.player.pos; return !l.inTower(p.x, p.z) ? -1 : l.storey < 2 ? 0 : l.storey - 1; };
const CREW = ['limpeza', 'tecnico', 'convidado', 'fato'];

export const { MEN, WAYS } = cases.MALAS;
/** Where each of them stands, and what he does there. */
const POSTS: [number, number, string][] = [[43, 135.0, 'read'], [28.4, 135.2, 'phone'], [6.3, 134.4, 'cross'], [-8.0, 135.6, 'back']];
/** From where he stood, along the water, over the avenue and through the glass doors. */
const route = (i: number): Tail['way'] => {
  const way: Tail['way'] = [], a0 = POSTS[i][0], s = Math.sign(TA - a0), n = Math.max(1, Math.floor(Math.abs(TA - a0) / 6));
  for (let k = 0; k <= n; k++) way.push({ at: P(a0 + ((TA - a0) * k) / (n + 1), 136.6), ...(k % 2 ? { look: 2.6 } : {}) });
  way.push({ at: P(TA - s * 1.2, 142.4), look: 2.4 }, { at: P(TA - s * 0.4, 153) }, { at: T(0, 9.2), look: 2.2 }, { at: T(0, 4.6) });
  return way;
};
const FOLLOW = POSTS.map((_, i): Tail => ({
  id: 'homem', who: 'mala' + i, way: route(i), close: 3.8, far: 25,
  go: 'Ele pegou na mala e pôs-se a andar. Segue-o, e usa as pessoas da Marginal para não dares nas vistas.', seen: 'Ele viu-te, e voltou para o sítio onde estava. Dá-lhe um minuto, e segue-o de mais longe.', lost: 'Perdeste-o no meio das pessoas. Ele volta ao mesmo sítio: espera por ele lá.',
  end: (m) => {
    m.flag('achou:torre'); m.story.point(['Torre Horizonte']);
    m.read('Onde ele entrou', 'Entrou na Torre Horizonte, o prédio de vidro verde. Disse o nome à receção, passou as cancelas e apanhou o elevador. O número por cima da porta parou no dez.');
    m.later(1.5, () => { for (let k = 0; k < 4; k++) man(m, 'mala' + k)?.enter(false, m.s.level); });
  },
}));
const steps = (m: Mission) => ['mao', 'sapatos', 'pousa'].filter((k) => m.done.has('sabe:' + k)).length;
/** The same question to every witness; what he answers depends on who it was. */
const seen = (k: 0 | 1 | 2, text: string, a: [string, string], when = (_: Mission) => true) => a.map((go, i) => ({ text, go, when: (m: Mission) => when(m) && WAYS[lot(m)][k] === i }));

/** The lift stops at three floors, and the two above ask for something. What is written here is what the button says when it refuses. */
const STOPS = [0, 5, 10], dead = (m: Mission) => m.story.act === 4 || (m.story.act === 3 && m.done.has('alarme'));
const why = (m: Mission, n: number) => (n === 0 ? undefined : n === 5 ? (m.has.has('cracha') || m.has.has('decimo') || m.done.has('piso10') ? undefined : 'Para o 5.º andar, o elevador pede o crachá. Dão-to na receção.') : n === 10 ? (m.has.has('decimo') || m.done.has('piso10') ? undefined : 'Para o 10.º andar é preciso o cartão branco. Está no arquivo do 5.º andar, ao lado do contrato.') : n > 10 ? 'O elevador acaba no 10.º andar. Daí para cima, só pelas escadas.' : 'Esse andar está por alugar. O elevador não pára lá.');
/** The floor that what he has to do next is on. */
const wanted = (m: Mission) => {
  if (m.story.act <= 1 && m.has.has('cracha')) return 5;
  if (m.story.act === 2 && m.has.has('decimo')) return 10;
  const g = m.goal()?.p, l = m.s.level; if (!g || !l.inTower(g.x, g.z)) return 0;
  const k = l.floorOf(g.y - 0.25); return k < 2 ? 0 : Math.min(10, k - 1);
};
const NAMES: Record<number, string> = { 0: 'Receção', 5: 'Escritórios e arquivo', 10: 'Direção', 11: 'Casa das máquinas', 12: 'Terraço' };
const buttons = (m: Mission) => {
  const l = m.s.lift!, now = l.floors[l.at].n, want = wanted(m);
  m.s.player.vel.set(0, 0, 0);
  m.s.riddle.show({ kind: 'floors', title: 'Elevador', about: want === now ? 'Escolhe o andar.' : `Escolhe o andar. Agora tens de ir ${want ? `ao ${want}.º` : 'à receção'}.`, want: want === now ? -1 : want,
    floors: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => ({ n, name: NAMES[n] ?? 'Por alugar', here: n === now, why: why(m, n) })) }, [], (ok, n) => { if (ok) l.go(STOPS.indexOf(n)); });
};
const calls = ['lift0_5', 'lift5_10', 'lift10'];
const lifts = STOPS.flatMap((n, i) => [
  { id: calls[i], at: T(-6.42, -4.05), y: Y(n) + 1.15, reach: 2.0, label: 'Chamar o elevador', hold: 0.3, plain: true, mark: 'Elevador', when: (m: Mission) => !dead(m) && Math.abs(m.s.player.pos.y - Y(n)) < 2 && m.s.lift?.here !== i && !m.s.lift?.inside, run: (m: Mission) => { m.done.delete(calls[i]); m.s.lift!.entered = () => buttons(m); m.s.lift!.arrived = (k) => m.note(k ? `${k}.º andar.` : 'Rés do chão.', 2.5); m.s.lift!.call(i); } },
  { id: 'painel' + n, at: T(-8.3, -4.5), y: Y(n) + 1.3, reach: 2.6, label: 'Escolher o andar', hold: 0.2, plain: true, mark: 'Botões do elevador', when: (m: Mission) => !!m.s.lift?.inside && m.s.lift.here === i, run: (m: Mission) => { m.done.delete('painel' + n); buttons(m); } },
]);
/** Where the sign of a climb hangs: at the button while it has to be called, in the doorway once it is open, and on the plate inside. */
const liftAt = (m: Mission, n: number) => { const l = m.s.lift, i = STOPS.indexOf(n); return l?.inside ? 'painel' + n : calls[i]; };
/** Is somebody in the room who would see it? */
/** The five who walk the floor of the machines. */
const ROUND = ['m1', 'm2', 'm3', 'm4', 'm5'];
/** The generator: it is heard all over the floor, it takes its time, and one of them goes and stands before the way out. */
const wakes = (m: Mission) => {
  const at = new THREE.Vector3(T(-4.6, 4.2)[0], Y(11), T(-4.6, 4.2)[1]);
  m.s.noise(at, 16, true);
  m.moves('m3', [inT(7.4, -1.5, -90, { wait: 9999 })]);
  m.note('O gerador ouve-se no andar todo. A corrente chega à porta do terraço daqui a 25 segundos. Esconde-te!', 7);

  m.later(25, () => { m.flag('corrente'); m.s.snd.tick(); m.note('A luz da porta do terraço ficou verde.', 5); });
};
const watched = (m: Mission, r = 9) => { const p = m.s.player; return m.s.guards.some((g) => (g.role === 'guard' || g.id === 'faria') && g.calm && sees(m, g, { pos: p.pos, head: p.eye } as unknown as Guard, r)); };
const DEAL = 'negocio';
/** Nobody will sign any more. */
const broken = (m: Mission, text: string) => { m.flag(DEAL); m.note(text, 7); };
const falso = (m: Mission) => 'falso' + lot(m);
/** Who comes to the reception has to say who he is. */
const RECEPTION = 2;
const doctor = (m: Mission) => { m.wear('convidado'); m.give('credencial', 'Tens o casaco e a credencial do doutor Raimundo.'); };

/** After a third wrong answer he will not listen for a while. */
const sore = new WeakMap<Mission, number>(), cross = (m: Mission) => m.time < (sore.get(m) ?? -1);
const PALANCAS: Person[] = POSTS.map((_, i) => ({ id: 'falso' + i, role: 'civil', model: 'mala' + (i + 1), suit: 'fato', voice: ['t1', 't2', 't1', 't2'][i], name: 'O falso Palanca', from: 3, until: 3, chosen: (m) => lot(m) === i && !m.done.has('alarme'), y: Y(10), safe: T(-10, 1), stops: [inT(-7.4, 4.0, 180, { act: 'phone', wait: 40 }), inT(-9.4, 1.2, 60, { act: 'back', wait: 18 })] }));

export const BAIA: MissionDef = {
  id: 'baia', map: 'baia', n: 6, province: 'Luanda', bairro: 'Baía de Luanda', title: 'Décimo andar', place: 'Torre Horizonte, Marginal', when: 'Domingo, 17:00',
  brief: [
    'O telemóvel do Dário tinha uma reunião marcada: domingo, seis e meia, Torre Horizonte, décimo andar. Um homem chamado Faria vai assinar a venda de todas as taças com o Palanca. O Palanca és tu, e ninguém te convidou.',
    'O Faria nunca viu a cara do Palanca. Alguém mandou outro homem no teu lugar. Anda na Marginal com três sósias, quatro fatos e quatro malas iguais.',
    'Descobre qual deles é, entra no prédio, sobe sem ninguém te estranhar, estraga o negócio e traz a pasta do Faria. Lá em baixo não te esperam à saída: o Imbondeiro vai buscar-te ao telhado.',
  ],
  intro: {
    story: [
      'A Torre Horizonte tem doze andares de vidro virados para a baía. Ao domingo só lá está quem foi chamado: a limpeza, a segurança, a secretária do quinto andar, e uma mesa comprida posta no décimo.',
      'Às seis e meia, nessa mesa, um homem vai assinar com o teu nome. Se assinar, tudo o que venderam até hoje passa a ser obra tua, com carimbo e testemunhas.',
      'O Faria tem uma pasta com a morada de quem faz as cópias. Guarda-a no gabinete, dez andares acima da rua. É essa pasta que nos leva à província seguinte.',
    ],
    you: 'Na sexta-feira tiraste o Dário do caminho. Hoje vais conhecer o homem que anda a usar o teu nome.',
    goal: 'Entra na Torre Horizonte, sobe até ao 10.º andar, estraga o negócio, traz a pasta do Faria e apanha o helicóptero no terraço.',
    lead: 'Estás do lado da Fortaleza. Vai pela Marginal até ao Senhor Tavares, o fotógrafo do pano pintado. Ele fotografa toda a gente que aqui passa.',
  },
  limit: { min: [95, 80, 62], by: 'Assinam às seis e meia', why: 'Às seis e meia o falso Palanca assina o contrato no décimo andar, com o teu nome.', late: 'Assinaram às seis e meia em ponto. Brindaram, apertaram as mãos, e desceram os dois no elevador. A partir de hoje, todas as taças falsas são obra do Palanca.' },
  mercy: { goal: 'Estraga o negócio, traz a pasta do Faria e apanha o helicóptero no terraço', done: (m) => m.done.has('embarca'), seen: 'É ele: o Faria' },
  suits: { rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] }, limpeza: { name: 'Farda da limpeza', sleeve: [0.35, 0.62, 0.72] }, tecnico: { name: 'Farda do técnico dos elevadores', sleeve: [0.9, 0.42, 0.10] }, convidado: { name: 'Casaco do doutor Raimundo', sleeve: [0.20, 0.22, 0.30] }, fato: { name: 'Fato do falso Palanca', sleeve: [0.12, 0.13, 0.17] } },
  own: 'rua', quiet: true, money: 6000,
  zones: [
    { name: 'Terraço', ...area(-11.7, 11.7, -6.3, 6.3), y: [42.4, 60], suits: [] },
    { name: 'Casa das máquinas', ...area(-8.6, 8.6, -6.3, 6.3), y: [39.1, 42.4], suits: [], grave: true },
    { name: 'Gabinete do Faria', ...area(6.56, 11.6, -0.24, 6.2), y: [35.6, 38.9], suits: [], grave: true },
    { name: 'Sala técnica', ...area(0.66, 5.1, -6.2, -2.26), y: [35.6, 38.9], suits: ['tecnico'] },
    { name: 'Sala das câmaras', ...area(-6.1, 0.54, -6.2, -2.26), y: [18.6, 21.9], suits: ['tecnico'], grave: true },
    { name: 'Arquivo', ...area(4.46, 11.6, -6.2, -2.26), y: [18.6, 21.9], suits: [], grave: true },
    { name: 'Escadas', ...area(-11.6, -8.72, -6.3, -0.5), suits: CREW },
    { name: 'Décimo andar', ...area(-11.7, 11.7, -6.3, 6.3), y: [35.6, 38.9], suits: CREW },
    { name: 'Quinto andar', ...area(-11.7, 11.7, -6.3, 6.3), y: [18.6, 21.9], suits: CREW },
    { name: 'Torre Horizonte', ...area(-11.7, 11.7, -6.3, 0.15), y: [-1, 5], suits: CREW },
    { name: 'Átrio da torre', ...area(-11.7, 11.7, 0.15, 6.3), y: [-1, 5] },
    { name: 'Pontão dos pescadores', box: [-1.8, 1.8, -0.4, 14] },
    { name: 'Baía de Luanda', box: [-200, 200, -200, 200] },
  ],
  people: [
    { id: 'faria', role: 'target', model: 'faria', suit: 'dono', voice: 'g2', name: 'Senhor Faria', y: Y(10), safe: T(10.4, 1.0), brief: 'Óculos, fato claro, relógio que consulta de dois em dois minutos. Paga, assina, e nunca viu a cara de quem lhe vende.',
      stops: [inT(5.2, 4.3, -100, { act: 'phone', wait: 26, tag: 'mesa', say: 'O homem está cá em cima. Assina às seis e meia, e a partir daí é tudo dele, até a culpa.' }), inT(-1.6, 5.3, 0, { act: 'back', wait: 22, tag: 'janela', say: 'Bonita vista. É pena ter de olhar para baixo.' }), inT(3.2, 1.0, 20, { act: 'read', wait: 16 })] },
    ...POSTS.map(([a, r, act], i): Person => ({ id: 'mala' + i, role: 'civil', model: 'mala' + (i + 1), suit: 'fato', voice: ['t1', 't2', 't1', 't2'][i], name: MEN[i], until: 1, mala: WAYS[i][0] === 0 ? 'L' : 'R', safe: P(a, 143), stops: [at(a, r, 0, 0, 200, { act: act as 'phone', wait: 46 }), at(a - 4.6, r + 1.6, 0, 0, 20, { act: 'back', wait: 20 })] })),
    ...PALANCAS,
    // ---- the street
    { id: 'tavares', role: 'civil', model: 'tavares', suit: 'fotografo', voice: 't1', name: 'Senhor Tavares', safe: P(12.5, 143), stops: [at(12.5, 139, 0.95, -2.5, 160, { act: 'work', wait: 60 })] },
    { id: 'bernardo', role: 'civil', model: 'pescador', suit: 'pescador', voice: 't1', name: 'Kota Bernardo', safe: P(0, 132), stops: [at(0, 123.8, 0.35, 3.2, 0, { act: 'back', wait: 60 })] },
    { id: 'graxa', role: 'civil', model: 'engraxador', suit: 'rua', voice: 't2', name: 'Kota Zé Graxa', safe: P(20, 162), stops: [at(20.6, 162.8, 0, 0, 0, { act: 'work', wait: 60 })] },
    { id: 'toy', role: 'civil', model: 'zeca', suit: 'rua', voice: 't2', name: 'Toy', safe: P(39, 143), stops: [at(39, 138, 0, 3.6, 0, { act: 'cross', wait: 30 }), at(39, 138, -1.4, -3.0, 40, { act: 'back', wait: 16 })] },
    { id: 'albertina', role: 'civil', model: 'peixeira', suit: 'mercado', voice: 'f1', name: 'Dona Albertina', size: 0.94, safe: P(25, 144), stops: [at(25, 141.6, 0, -1.05, 0, { act: 'work', wait: 60 })] },
    { id: 'raimundo', role: 'civil', model: 'henrique', suit: 'rua', voice: 't1', name: 'Doutor Raimundo', safe: P(9, 162), stops: [at(9.4, 162.6, 0, 0, -10, { act: 'drink', wait: 60 }), at(10.6, 162.4, 0, 0, 20, { act: 'phone', wait: 14 })] },
    { id: 'celeste', role: 'civil', model: 'empregada', suit: 'rua', voice: 'f1', name: 'Dona Celeste', size: 0.94, safe: P(24.6, 162), stops: [at(24.4, 162.8, 0, 0, 0, { act: 'cross', wait: 60 })] },
    { id: 'beco', y: 0, role: 'guard', model: 'capanga', suit: 'capanga', voice: 'g2', gun: 'pistola', size: 0.98, stops: [at(TA, 180.4, 1.6, 0, 200, { act: 'phone', wait: 24 }), at(TA, 181.2, 7.5, 0, 90, { act: 'back', wait: 14, say: 'Doze andares, e eu a guardar a porta do lixo.' }), at(TA, 180.8, -5.5, 0, -90, { wait: 9 })] },
    // ---- the hall
    { id: 'rececao', role: 'civil', model: 'rececao', suit: 'fardada', voice: 'f1', name: 'Dona Marlene', size: 0.95, safe: T(10, 1.0), stops: [inT(6.4, 1.45, 0, { act: 'work', wait: 60 })] },
    { id: 'cancela', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g1', gun: 'pistola', size: 1.04, stops: [inT(-0.1, 1.0, 0, { act: 'cross', wait: 60, say: 'Quem sobe, identifica-se. Quem não se identifica, senta-se.' })] },
    { id: 'monitores', role: 'guard', model: 'capanga2', suit: 'seguranca', voice: 'g3', gun: 'pistola', stops: [inT(-1.9, -4.6, 180, { act: 'back', wait: 40 }), inT(-1.5, -3.2, 0, { act: 'cross', wait: 14 })] },
    { id: 'balde', role: 'civil', model: 'limpeza', suit: 'limpeza', voice: 'f1', name: 'Senhora da limpeza', size: 0.94, safe: T(9, -1.5), stops: [inT(-9.6, 1.2, 40, { act: 'work', wait: 18 }), inT(-6.4, 4.6, -120, { act: 'work', wait: 16 }), inT(2.4, 3.4, 90, { act: 'work', wait: 14, say: 'Acabo de passar o pano, e vem logo alguém com os sapatos da praia.' })] },
    { id: 'espera1', role: 'civil', model: 'sandra', suit: 'cliente', voice: 'f1', size: 0.94, safe: T(-5.5, 4.6), stops: [inT(-8.2, 1.9, 60, { act: 'talk', wait: 60 })] },
    { id: 'espera2', role: 'civil', model: 'bruno', suit: 'cliente', voice: 't2', safe: T(-4.8, 4.2), stops: [inT(-6.7, 1.7, -100, { act: 'talk', wait: 60 })] },
    // ---- the fifth
    { id: 'graca', role: 'civil', model: 'constanca', suit: 'fardada', voice: 'f1', name: 'Dona Graça', size: 0.95, y: Y(5), safe: T(10.6, 5.0), stops: [inT(8.6, 3.65, 180, { act: 'work', wait: 60 })] },
    { id: 'matias', role: 'guard', model: 'seguranca', suit: 'seguranca', voice: 'g3', name: 'Matias', gun: 'pistola', y: Y(5), stops: [inT(6.2, -1.25, 90, { act: 'back', wait: 22, say: 'Guardar papéis ao domingo. Nem os papéis cá queriam estar.' }), inT(1.5, -3.2, 180, { act: 'drink', wait: 20 }), inT(-5.4, -1.3, -90, { act: 'phone', wait: 14 })] },
    { id: 'ecras', role: 'guard', model: 'capanga2', suit: 'seguranca', voice: 'g1', gun: 'pistola', y: Y(5), hard: true, stops: [inT(-4.6, -1.3, 90, { act: 'cross', wait: 18 }), inT(-3.4, 1.0, 0, { wait: 12 })] },
    ...([['mauro', -9.6, 3.3, 0], ['ines', 0.4, 2.95, 180], ['convidado', 3.6, 3.3, 0]] as [string, number, number, number][]).map(([model, u, v, face], i): Person => ({ id: 'mesa' + i, role: 'civil', model, suit: 'cliente', voice: i === 1 ? 'f1' : 't2', y: Y(5), safe: T(-10, 5), stops: [inT(u, v, face, { act: 'work', wait: 60, ...(i ? {} : { say: 'Chamam-me ao domingo para fotocopiar uma folha. Uma. E nem me dizem o que é.' }) })] })),
    { id: 'pano5', role: 'civil', model: 'limpeza', suit: 'limpeza', voice: 'f1', name: 'Senhora da limpeza', size: 0.94, y: Y(5), safe: T(1.5, -3.2), stops: [inT(-4.4, 1.4, 0, { act: 'work', wait: 20 }), inT(1.2, -3.3, 180, { act: 'work', wait: 18 })] },
    // ---- the tenth
    { id: 'assessora', role: 'civil', model: 'doutora', suit: 'fardada', voice: 'f1', name: 'Dona Isaura', size: 0.95, y: Y(10), safe: T(-10.6, 5.0), stops: [inT(-5.25, -3.1, 80, { act: 'work', wait: 60 })] },
    { id: 'hall10', role: 'guard', model: 'capanga', suit: 'capanga', voice: 'g1', gun: 'pistola', size: 1.04, y: Y(10), stops: [inT(-1.6, -1.6, 0, { act: 'cross', wait: 24, say: 'O senhor Faria não gosta de barulho. Nem de atrasos.' }), inT(4.6, -1.3, -90, { act: 'back', wait: 18 })] },
    { id: 'capa10', role: 'guard', model: 'capanga2', suit: 'capanga', voice: 'g3', gun: 'pistola', y: Y(10), stops: [inT(10.2, -1.3, -90, { act: 'phone', wait: 18 }), inT(6.2, -1.6, 180, { act: 'back', wait: 14 }), inT(-7.0, -1.6, 0, { wait: 12 })] },
    { id: 'copa10', role: 'civil', model: 'empregado', suit: 'empregado', voice: 't2', name: 'Senhor Abel', y: Y(10), safe: T(-4.8, -4.8), stops: [inT(-2.0, -4.9, 180, { act: 'work', wait: 40 }), inT(-9.4, 4.4, 160, { act: 'carry', wait: 10 })] },
    // ---- the eleventh, where nobody has any business
    ...([['m1', [[2.6, 0.2, 90], [-4.2, 0.4, 60], [-7.6, 2.4, 0]]], ['m2', [[7.2, -1.4, -80], [7.6, 2.2, 180], [3.9, -5.6, 120]]], ['m3', [[-1.6, 5.4, -90], [-7.0, 5.4, 90], [-1.8, 0.8, 0]]], ['m4', [[-0.4, -2.9, 90], [5.2, 0.7, -60]]], ['m5', [[7.6, -4.6, 0], [7.4, 5.0, 200]]]] as [string, [number, number, number][]][]).map(([id, l], i): Person => ({ id, role: 'guard', model: i % 2 ? 'capanga2' : 'capanga', suit: 'capanga', voice: ['g1', 'g3', 'g2'][i % 3], gun: 'pistola', from: 4, hard: i > 2, range: 8, y: Y(11), stops: l.map(([u, v, face], k) => inT(u, v, face, { wait: 5 + k * 2, ...(k ? {} : { act: 'cross' as const }) })) })),
  ],
  start: [...P(48.5, 141), turn(48.5) - Math.PI / 2] as [number, number, number], flee: P(-46, 162),
  pad: { at: [T(-3, 0)[0], Y(12) + 0.02, T(-3, 0)[1]], yaw: turn(TA) + Math.PI / 2 },
  exits: [{ at: T(-2.6, -2.2), y: Y(12), label: 'Subir para o helicóptero' }],
  hides: [{ at: P(-2, 178.9), label: 'no contentor do lixo' }, { at: [105.4, -13.9], label: 'no contentor do lixo' }, { at: T(7.8, -0.5), label: 'num cacifo' }, { at: T(-5.6, -3.6), y: Y(5), label: 'atrás do armário das câmaras' }, { at: T(1.6, -3.5), y: Y(5), label: 'atrás da porta da copa' }, { at: T(10.7, -3.2), y: Y(10), label: 'no armário' }, { at: T(0.0, -5.2), y: Y(10), label: 'na arca da copa' }, { at: T(-10.6, 4.4), y: Y(11), label: 'atrás das caixas' }],
  power: { at: [-900, -900], y: 0, label: '', on: 'Ligar', off: 'Desligar', left: true },
  items: [
    { id: 'minuta', model: 'folder', at: T(7.6, -4.3), y: Y(5) + 0.78, turn: turn(TA) + 0.2, label: 'Levar a folha de anulação', name: 'Folha de anulação', look: '«Se uma das partes não for quem diz ser, este contrato fica sem efeito.» Tem o mesmo papel, a mesma letra e o mesmo tamanho do contrato. Só diz o contrário.', when: (m) => m.done.has('contrato') },
    { id: 'decimo', model: 'cartao', at: T(8.2, -4.2), y: Y(5) + 0.78, turn: 0.5, label: 'Levar o cartão do 10.º andar', name: 'Cartão do 10.º andar', look: 'Branco, com um 10 dourado. Serve no elevador, e na porta das escadas.', opens: 'decimo', got: 'Serve no elevador, e na porta das escadas.', when: (m) => m.story.act >= 2 },
    { id: 'tecnica', model: 'chave', at: T(-0.6, -5.7), y: Y(10) + 0.95, turn: 1.1, label: 'Levar a chave da sala técnica', name: 'Chave da sala técnica', look: 'Tem uma etiqueta: «Água dos tetos. NÃO MEXER.»', opens: 'tecnica', when: (m) => m.story.act >= 3 },
    { id: 'chave12', model: 'chave', at: T(10.9, 3.6), y: Y(11) + 1.0, turn: 0.4, label: 'Levar a chave do terraço', name: 'Chave do terraço', look: 'Tem uma bola de borracha vermelha, para não se perder. «12. Heliporto.»', got: 'Tens a chave do terraço. Só roda com a corrente ligada.', when: (m) => m.story.act >= 4 },
    { id: 'pasta', model: 'folder', inside: 'cofre10', at: T(10.7, 0.12), y: Y(10) + 0.35, turn: turn(TA), label: 'Levar a pasta do Faria', goal: 'Leva a pasta que está no cofre do Faria', need: true, name: 'Pasta do Faria', look: '«Estúdio do Moreira, floresta do Maiombe, Cabinda. Segunda-feira: rodagem. Entram doze taças em cada viagem.» E um mapa do rio, com uma cruz do lado de lá.', say: '«Estúdio do Moreira, floresta do Maiombe, Cabinda.» E um mapa do rio, com uma cruz do lado de lá. É para aí que vamos a seguir.' },
  ],
  goods: {
    cracha: { name: 'Crachá da Torre Horizonte', look: 'Com mola, para prender ao bolso. Chama o elevador até ao 5.º andar. Mais acima, não.' },
    retrato: { name: 'Fotografia do falso Palanca', look: 'De fato, a olhar para o relógio, com a mala bem agarrada.' },
    credencial: { name: 'Credencial do doutor', look: '«Doutor Raimundo Freitas. Testemunha. Convidado do Senhor Faria, 10.º andar.»' },
    servico: { name: 'Chave da porta de serviço', look: 'Grande, de ferro, com uma fita vermelha. Abre a porta do beco, nas traseiras da torre.' },
    arquivo: { name: 'Chave do arquivo', look: 'Pequena, com o número 5 riscado à mão.' },
    camaras: { name: 'Chave da sala das câmaras', look: 'Azul. «Só técnicos.»' },
    cafe: { name: 'Café', look: 'Sem açúcar, numa chávena que já perdeu o prato.' },
    cartao_pasta: { name: 'Cartão do cofre do Faria', look: 'Preto. «Gabinete 10. Uso pessoal.»' },
    gabinete: { name: 'Chave do gabinete do Faria', look: 'Dourada, e pesada para o tamanho.' },
    carimbo: { name: 'Carimbo de bronze', look: 'Dois chifres, e por baixo o teu nome. É com isto que alguém anda a assinar por ti.' },
  },
  uses: [
    ...MEN.map((name, i) => ({ id: 'olha' + i, at: P(POSTS[i][0], POSTS[i][1]) as P2, y: 1.2, reach: 7.5, label: 'Olhar com atenção para ' + name.replace(/^O /, 'o '), hold: 0.8, plain: true, once: true, when: (m: Mission) => m.story.act === 0 && m.story.spoke('tavares'), run: (m: Mission) => m.read(name, cases.MALAS.look(i)) })),
    { id: 'farda_tec', at: T(8.2, -0.3), y: 1.2, reach: 1.7, label: 'Vestir a farda do técnico dos elevadores', key: 'X', hold: 1.8, once: true, mark: 'Farda do técnico', when: (m) => m.story.act === 1 && plan(m, 'tecnico'), run: (m) => { m.wear('tecnico'); m.give('cracha', 'No bolso da farda está um crachá. Agora és o técnico dos elevadores.'); m.has.add('camaras'); } },
    ...lifts,
    { id: 'morto', at: T(-7.45, -4.1), y: Y(10) + 1.2, reach: 1.8, label: 'Chamar o elevador', hold: 0.4, plain: true, when: (m) => dead(m) && !m.s.lift?.inside, run: (m) => { m.done.delete('morto'); m.s.snd.tick(); m.note('Desligaram os elevadores. Só há as escadas.', 4); } },
    { id: 'monitor', at: T(-3.2, -5.6), y: Y(5) + 1.3, reach: 2.2, label: 'Ver as câmaras do 10.º andar', hold: 1, plain: true, once: true, mark: 'Câmaras', when: (m) => m.story.act >= 2, run: (m) => m.read('O que as câmaras mostram', 'No 10.º andar há dois homens de pé: um à porta da sala de reuniões, outro a passear no corredor. O Faria anda à volta da mesa, e de vez em quando encosta-se à janela, de costas para tudo. O cartão do cofre anda no bolso de trás das calças.') },
    { id: 'contrato', at: T(8.7, -4.3), y: Y(5) + 0.9, reach: 1.8, label: 'Ler o contrato', hold: 0.8, plain: true, once: true, mark: 'Contrato, em cima da mesa', when: (m) => m.story.act === 2 || m.story.act === 3, run: (m) => m.read('O contrato do Faria', '«O vendedor, conhecido por Palanca, declara que todas as taças, passadas e futuras, são obra sua, e entrega-as ao Senhor Faria.» Falta a assinatura, o carimbo e uma testemunha. Atrás está uma folha igual, com o contrário escrito: serve para anular tudo.') },
    { id: 'cafe', at: T(1.6, -5.45), y: Y(5) + 1.1, reach: 1.9, label: 'Tirar um café', hold: 1.4, plain: true, mark: 'Máquina do café', when: (m) => m.done.has('graca:cafe') && !m.has.has('cafe') && !m.done.has('graca:contente'), run: (m) => m.give('cafe', 'Tens um café, sem açúcar.') },
    { id: 'troca', at: T(1.7, 2.9), y: Y(10) + 0.85, reach: 3.0, label: 'Trocar o contrato pela folha de anulação', hold: 1.6, once: true, mark: 'Mesa comprida', needs: 'minuta', when: (m) => m.story.act === 3 && !m.done.has(DEAL), run: (m) => {
      if (watched(m)) { m.done.delete('troca'); m.note('O Faria está a olhar para a mesa. Espera que ele se vire para a janela.', 5); return; }
      m.has.delete('minuta'); broken(m, 'As folhas são iguais por fora. Quando assinarem, assinam que não há negócio nenhum. Agora falta a pasta.');
    } },
    { id: 'alarme', at: T(4.4, -5.5), y: Y(10) + 1.3, reach: 1.8, label: 'Abrir a água dos tetos', hold: 1.6, once: true, mark: 'Quadro da água', when: (m) => m.story.act === 3 && !m.done.has(DEAL), run: (m) => {
      const { snd, player } = m.s; snd.siren(player.eye, 0.35);
      for (const d of m.s.things.doors) if (d.data.lock === 'gabinete') d.locked = false;
      ['faria', falso(m), 'assessora', 'copa10', 'hall10'].forEach((id, i) => { m.moves(id, [inT(-9.4, -1.2, -90, { wait: 9999 })]); m.later(9 + i * 1.5, () => { const g = man(m, id); if (g?.alive && !m.over) g.enter(false, m.s.level); }); });
      broken(m, 'Chove dentro do prédio. A tinta do contrato escorre pela mesa, e foge toda a gente para as escadas. O gabinete do Faria ficou aberto.');
    } },
    { id: 'gerador', at: T(-4.6, 3.75), y: Y(11) + 1.1, reach: 1.9, label: 'Ligar o gerador da porta do terraço', hold: 3, plain: true, once: true, mark: 'Gerador', when: (m) => m.story.act === 4 && !m.done.has('corrente'), run: (m) => wakes(m) },
    { id: 'embarca', at: T(-2.6, -1.5), y: Y(12) + 1.1, reach: 2.6, label: 'Subir para o helicóptero', hold: 0.6, plain: true, once: true, mark: 'Helicóptero', when: (m) => m.story.act === 4, run: (m) => { m.uncount(); m.s.fly('parte', () => m.leave()); } },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)) }),
  carriers: [
    { who: 'faria', item: 'cartao_pasta', label: 'Tirar-lhe o cartão do cofre do bolso', got: 'Tens o cartão do cofre. O Faria continua a olhar para o relógio.', when: (m) => m.story.act === 3 },
    { who: 'm2', item: 'chave12', label: 'Tirar-lhe a chave do terraço do bolso', got: 'Tens a chave do terraço. Só roda com a corrente ligada.' },
  ],
  locks: [
    { id: 'quem', at: P(12.5, 139, 0.95, -2.5), y: 1.1, reach: 2.8, plain: true, label: 'Dizer ao Senhor Tavares qual deles é o falso Palanca', mark: 'Senhor Tavares', case: cases.baia, when: (m) => m.story.act === 0 && steps(m) >= 2 && MEN.filter((n) => noted(m, n)).length >= 2,
      puzzle: (s) => ({ kind: 'word', title: 'Qual deles é o falso Palanca?', about: 'O Senhor Tavares põe quatro fotografias em cima da mesa. «Fotografei os quatro. Diz-me qual é, e eu dou-te a dele.»', words: MEN, keys: [MEN[Number(s.vez)]] }),
      run: (m, ok) => {
        if (ok) { m.flag('sabe:homem'); m.give('retrato', 'Tens a fotografia do falso Palanca.'); m.read('Fotografia do falso Palanca', 'De fato, a olhar para o relógio, com a mala bem agarrada. No verso, à lupa: «Torre Horizonte, seis e meia».'); return m.tellAs('tavares', 'Também me parecia. Toma a fotografia, e agora vai atrás dele, que já está a olhar para o relógio.'); }
        m.tellAs('tavares', 'Não bate certo. Vê outra vez a mão, os sapatos, e como é que ele pousa a mala. Têm de bater as três coisas.'); if (m.slip('quem') >= 2) { m.time += 180; m.note('Perdeste três minutos a seguir o homem errado com os olhos.', 4); }
      } },
    { id: 'cofre10', model: 'cofre', at: T(10.7, 0.12), y: Y(10), turn: turn(TA), label: 'Abrir o cofre do Faria', mark: 'Cofre do Faria', case: cases.mala, card: 'cartao_pasta', frail: true, shut: 'Só abre com um cartão. O Faria não o larga, e a secretária dele, no 5.º andar, guarda outro.', when: (m) => m.story.act === 3 },
  ],
  stairs: (m, from, to) => {
    const { level: l, player: p } = m.s, inside = l.inTower(p.pos.x, p.pos.z), go = (u: number, v: number, y: number, text: string) => { const q = T(u, v); return { at: [q[0], y, q[1]] as [number, number, number], text }; };
    if (!inside) return m.has.has('servico') && !m.has.has('cracha') || m.suit === 'limpeza' && !m.done.has('entrou') ? go(4.0, -7.0, 1.5, 'Entra pela porta de serviço') : go(0, 7.0, 1.6, 'Entra na Torre Horizonte');
    const base = l.data.torre!.bases[from];
    if (from === 0 && to < 1) return go(0, 5.6, 1.6, 'Sai pela porta da frente');
    if (from === 11 && to > 11) return go(-8.6, -1.25, base + 1.3, 'Sobe pelas escadas');
    if (from === 12) return to === 13 ? (m.has.has('terraco') ? go(8.6, -1.25, base + 1.3, 'Abre a porta do terraço') : go(8.6, -1.25, base + 1.3, 'Porta do terraço')) : go(-8.6, -1.25, base + 1.3, 'Desce pelas escadas');
    const n = to < 2 ? 0 : to - 1, dest = n ? `Vai ao ${n}.º andar` : 'Desce à receção';
    if ([0, 6, 11].includes(from) && !dead(m) && !why(m, Math.min(n, 10))) return m.s.lift?.inside ? go(-8.3, -4.5, base + 1.3, n ? `Carrega no botão «${Math.min(n, 10)}.º»` : 'Carrega no botão «Receção»') : m.s.lift?.here === [0, 6, 11].indexOf(from) ? go(-7.45, -4.9, base + 1.3, `${dest}: entra no elevador`) : go(-6.42, -4.05, base + 1.3, `${dest}: chama o elevador`);
    return go(-8.6, -1.25, base + 1.3, `${dest}, pelas escadas`);
  },
  signs: [
    { ...nameBoard([0, 0, 0], 0, 4.4, ['TORRE HORIZONTE'], '#0f2a2c', '#f2e3b3', 'casa'), at: [...((p) => [p[0], 3.72, p[1]])(T(0, 7.55 - 0.18))] as [number, number, number], turn: turn(TA) },
    { at: ((p) => [p[0], 1.3, p[1]])(T(3.6, 0.375)) as [number, number, number], turn: turn(TA), size: [0.92, 1.5], look: 'papel', text: ['TORRE HORIZONTE', '12  Terraço', '11  Máquinas', '10  Direção', '5  Escritórios', '0  Receção'], note: { title: 'Quadro dos andares', text: '«12, terraço. 11, casa das máquinas. 10, direção. 5, escritórios e arquivo. Os outros andares estão por alugar.»' } },
    { at: ((p) => [p[0], 1.55, p[1]])(P(12.5, 139, -2.4, -2.0)) as [number, number, number], turn: turn(12.5), size: [0.7, 0.5], look: 'papel', text: ['FOTOGRAFIA', 'à la minute', 'com o céu incluído'], note: { title: 'Letreiro do fotógrafo', text: 'Fotografia à la minute, com o céu incluído. O Senhor Tavares está aqui há quarenta anos, e guarda uma prova de cada cara.' } },
    { at: ((p) => [p[0], Y(11) + 1.6, p[1]])(T(8.6, -2.6)) as [number, number, number], turn: turn(TA) - Math.PI / 2, size: [0.42, 0.32], look: 'papel', text: ['TERRAÇO', 'Fechado à chave.', 'A chave anda com', 'quem faz a ronda.'], note: { title: 'Papel na porta do terraço', text: '«Terraço fechado à chave. A chave anda com quem faz a ronda. A outra está pendurada ao pé do depósito de água.»' } },
  ],
  checks: [{ id: 'cancelas', at: T(-2.95, 1.0), r: 2.1, from: [T(0, 1)[0] - T(0, 0)[0], T(0, 1)[1] - T(0, 0)[1]], men: ['cancela'], opens: ['Torre Horizonte'], known: ['limpeza', 'tecnico', 'fato'], need: ['convidado'], card: 'cracha', warn: 'Nas cancelas pedem o crachá, e revistam quem vem de fora. Se trazes arma, deixa-a antes de entrar.' }],
  places: [
    { name: 'Fotógrafo', at: P(12.5, 137.4), icon: 'loja' }, { name: 'Pontão dos pescadores', at: P(0, 130.4), icon: 'barco' }, { name: 'Rampas do Toy', at: P(39, 138), icon: 'casa' }, { name: 'Gelados da Dona Albertina', at: P(25, 141), icon: 'bar' }, { name: 'Engraxador', at: P(20.6, 161.6), icon: 'loja' },
    { name: 'Torre Horizonte', at: T(0, 7.6), icon: 'porta', after: 'sitio:Torre Horizonte' }, { name: 'Porta de serviço', at: T(4, -7.4), icon: 'porta', after: 'sitio:Torre Horizonte' }, { name: 'Esplanada', at: P(9.4, 161.4), icon: 'bar' },
  ] as MissionDef['places'],
  jobs: [{ id: 'caixas', kind: 'haul', from: P(TA + 6.5, 180.6), to: T(5.4, -7.9), n: 4, pay: 2500, what: 'caixas de detergente', model: 'caixa', arms: 1 }],
  acts: [
    { title: 'O homem que se chama como tu', about: 'Quatro homens passeiam na Marginal com malas iguais. Um deles vai assinar com o teu nome. Descobre qual é, e onde é a reunião.',
      open: [{ who: 'Imbondeiro', text: 'Marginal, cinco da tarde. Quatro homens, quatro malas. Um deles diz que és tu.', s: 5 }, { who: 'Imbondeiro', text: 'Não toques em nenhum. Descobre primeiro qual deles é.', s: 4 }],
      tasks: [
        { id: 'tavares', text: 'Fala com o Senhor Tavares, o fotógrafo do pano pintado', at: 'tavares', done: (m) => m.story.spoke('tavares'), hints: ['Segue a Marginal para o lado do porto. O Senhor Tavares está ao pé de um pano pintado com nuvens, com a máquina em cima de três pernas.'] },
        { id: 'pistas', text: 'Pergunta a quem os viu chegar: o pescador, o engraxador e o rapaz das rampas', at: ['bernardo', 'graxa', 'toy'], when: (m) => m.story.spoke('tavares'), done: (m) => steps(m) >= 2, hints: ['O Kota Bernardo, no pontão, viu em que mão ele levava a mala pesada.', 'O Kota Zé Graxa, no passeio do palácio cor-de-rosa, engraxou-lhe os sapatos. E o Toy, nas rampas, viu como ele a pousa.'] },
        { id: 'olha', text: 'Observa os quatro homens das malas', at: MEN.map((_, i) => 'mala' + i), when: (m) => m.story.spoke('tavares'), done: (m) => MEN.filter((n) => noted(m, n)).length >= 3, hints: ['Há um ao pé das rampas, outro ao pé dos gelados, outro ao pé do fotógrafo, e outro antes do ensaio. Chega-te a uns metros e olha com atenção.'] },
        { id: 'quem', text: 'Diz ao Senhor Tavares qual deles é o falso Palanca', at: 'tavares', lock: 'quem', when: (m) => steps(m) >= 2, done: (m) => m.done.has('sabe:homem'), hints: ['Compara o que te contaram com o que viste: a mão, os sapatos, e como ele pousa a mala. Só um dos quatro bate certo.'] },
        ...POSTS.map((_, i) => ({ id: 'segue' + i, text: `Segue ${MEN[i].replace(/^O /, 'o ')} sem que ele te veja`, at: 'mala' + i, when: (m: Mission) => m.done.has('sabe:homem') && lot(m) === i, done: (m: Mission) => m.done.has('achou:torre'), hints: ['Fica a uns dez passos dele, e anda no meio das pessoas. Quando ele olhar para trás, pára ou mistura-te com quem passa.'] })),
      ],
      tick: (m) => { if (m.done.has('sabe:homem') && !m.done.has('achou:torre')) tail(m, FOLLOW[lot(m)]); } },
    { title: 'Torre Horizonte', about: 'Doze andares de vidro. Para subir é preciso ser alguém: escolhe quem vais ser, arranja a roupa e o crachá, e chega ao quinto andar.',
      open: [{ who: 'Imbondeiro', text: 'Doze andares, uma receção, e cancelas com crachá. Aí dentro ninguém entra por ser simpático.', s: 5 }, { who: 'Imbondeiro', text: 'Mas entra a limpeza, entra quem arranja os elevadores, e entram os convidados. Escolhe quem queres ser.', s: 5.5 }],
      set: (m) => m.story.point(['Torre Horizonte']),
      plans: { must: true, ask: 'Quem é que vais ser dentro da Torre Horizonte?', list: [
        { id: 'limpeza', way: 0, name: 'O homem da limpeza', about: 'Ninguém olha para quem traz um balde. A Dona Celeste manda na limpeza, e faltou-lhe um homem. Leva-lhe quatro caixas à porta de serviço, e ela dá-te a farda, o crachá e a chave das traseiras.', cost: 'Quatro caixas', known: () => true },
        { id: 'convidado', way: 1, name: 'O doutor convidado', about: 'O doutor Raimundo foi chamado como testemunha, e tem vertigens. O casaco e a credencial são dele. Entras pela porta da frente, mas tens de responder à receção como se fosses ele.', cost: 'Três mil kwanzas, e boa memória', known: () => true },
        { id: 'tecnico', way: 2, name: 'O técnico dos elevadores', about: 'O homem do beco traz a chave da porta de serviço no bolso. A farda do técnico está no vestiário, no rés do chão. Com ela até a sala das câmaras te abre a porta.', cost: 'Mãos leves', known: () => true },
      ] },
      hands: (m) => [pick(m, { who: 'beco', flag: 'chave:servico', label: 'Tirar-lhe a chave da porta de serviço', when: () => !m.has.has('servico'), run: (m) => m.give('servico', 'Tens a chave. A porta de serviço fica mesmo aqui, no beco.') })],
      tick: (m) => { const p = m.s.player.pos; if (floor(m) === 0 && !m.done.has('entrou')) m.flag('entrou'); if (floor(m) >= 5) m.flag('piso5'); void p; },
      tasks: [
        { id: 'celeste', plan: 'limpeza', text: 'Fala com a Dona Celeste, que manda na limpeza', at: 'celeste', done: (m) => m.story.job?.d.id === 'caixas' || m.done.has('trabalho:caixas') || m.suit === 'limpeza', hints: ['A Dona Celeste está no passeio, a uns passos da torre, para o lado da Fortaleza, de braços cruzados.'] },
        { id: 'farda', plan: 'limpeza', text: 'Leva as caixas à porta de serviço', then: ['trabalho:caixas', 'Pede a farda à Dona Celeste'], at: 'celeste', when: (m) => m.story.spoke('celeste'), done: (m) => m.has.has('cracha'), hints: ['As caixas estão no beco, atrás da torre. Leva-as à porta de serviço, e volta à Dona Celeste.'] },
        { id: 'raimundo', plan: 'convidado', text: 'Fala com o doutor Raimundo, na esplanada', at: 'raimundo', done: (m) => m.has.has('credencial'), hints: ['O doutor Raimundo está na esplanada, ao pé do palácio cor-de-rosa, com um copo na mão e pouca vontade de subir.'] },
        { id: 'credencial', plan: 'convidado', text: 'Apresenta-te na receção como o doutor Raimundo', at: 'rececao', when: (m) => m.has.has('credencial'), done: (m) => m.has.has('cracha'), hints: ['Entra pela porta da frente e fala com a Dona Marlene, ao balcão. Vai perguntar-te o nome, quem te convidou e ao que vens. Está tudo na credencial e no que o doutor te contou.'] },
        { id: 'cancelas', plan: 'convidado', text: 'Passa as cancelas', at: T(-2.95, -0.8), when: (m) => m.has.has('cracha'), done: (m) => m.free.has('Torre Horizonte') || m.done.has('piso5'), hints: ['O segurança das cancelas revista quem vem de fora. Pára à frente dele, e não te mexas.'] },
        { id: 'chave_s', plan: 'tecnico', text: 'Tira a chave da porta de serviço ao homem do beco', mark: 'Homem do beco', at: 'beco', done: (m) => m.has.has('servico') || out(m, 'beco') || floor(m) >= 0, hints: ['O homem anda no beco, atrás da torre. Quando ele parar ao telefone, chega-te por trás, devagar, e tira-lhe a chave.'] },
        { id: 'farda_t', plan: 'tecnico', text: 'Entra pelas traseiras, e veste a farda do técnico', at: 'farda_tec', when: (m) => m.has.has('servico') || out(m, 'beco') || floor(m) >= 0, done: (m) => m.suit === 'tecnico', hints: ['A porta de serviço dá para um corredor. O vestiário é a porta do lado esquerdo de quem entra. A farda está nos cacifos.'] },
        { id: 'sobe5', text: 'Sobe ao 5.º andar', at: (m) => liftAt(m, 0), when: (m) => m.has.has('cracha'), done: (m) => m.done.has('piso5'), hints: ['O elevador fica atrás das cancelas, ao fundo, do lado direito de quem entra. Chama-o, entra, e carrega no 5: é o botão que está aceso.'] },
      ] },
    { title: 'O quinto andar', about: 'O contrato está no arquivo do quinto andar. Lê-o, e arranja o cartão que abre o décimo.',
      open: [{ who: 'Imbondeiro', text: 'O quinto é onde guardam os papéis. Antes de estragares um negócio, convém saberes o que lá está escrito.', s: 5.5 }],
      hands: (m) => [pick(m, { who: 'matias', flag: 'chave:arquivo', label: 'Tirar-lhe a chave do arquivo', when: () => !m.has.has('arquivo'), run: (m) => m.give('arquivo', 'Tens a chave do arquivo. O Matias ainda está a pensar no almoço.') })],
      tick: (m) => { if (floor(m) >= 10) m.flag('piso10'); },
      tasks: [
        { id: 'graca', text: 'Fala com a Dona Graça, a secretária', at: 'graca', done: (m) => m.story.spoke('graca') || m.done.has('contrato'), hints: ['O gabinete da Dona Graça é a porta ao fundo do corredor, do lado da avenida.'] },
        { id: 'arquivo', text: 'Arranja a chave do arquivo', at: 'matias', when: (m) => m.story.spoke('graca') || m.has.has('arquivo'), done: (m) => m.has.has('arquivo') || m.done.has('contrato') || m.zone.name === 'Arquivo', hints: ['O Matias traz a chave no bolso. Quando ele parar na copa ou ao telefone, chega-te por trás. Se fores bem tratado pela Dona Graça, ela também tem uma.'] },
        { id: 'contrato', text: 'Entra no arquivo, e lê o contrato', at: 'contrato', when: (m) => m.has.has('arquivo') || out(m, 'matias') || m.zone.name === 'Arquivo', done: (m) => m.done.has('contrato'), hints: ['O arquivo é a porta em frente ao gabinete da Dona Graça. O contrato está em cima da mesa, no meio das estantes. Ninguém pode lá estar: entra quando o corredor estiver vazio.'] },
        { id: 'decimo', text: 'Leva o cartão do 10.º andar', at: 'decimo', when: (m) => m.done.has('contrato'), done: (m) => m.has.has('decimo') || m.done.has('piso10'), hints: ['O cartão está em cima da mesma mesa, ao lado do contrato.'] },
        { id: 'cafe', text: 'Leva um café à Dona Graça', extra: true, at: (m) => (m.has.has('cafe') ? 'graca' : 'cafe'), when: (m) => m.done.has('graca:cafe'), done: (m) => m.done.has('graca:contente'), hints: ['A máquina do café está na copa, a porta do meio do corredor.'] },
        { id: 'sobe10', text: 'Sobe ao 10.º andar', at: (m) => liftAt(m, floor(m) < 5 ? 0 : 5), when: (m) => m.has.has('decimo'), done: (m) => m.done.has('piso10'), hints: ['Chama o elevador, entra, e carrega no 10. Também podes ir pelas escadas: são cinco andares, e não há lá ninguém.'] },
      ] },
    { title: 'O décimo andar', rush: true, about: 'O Faria e o falso Palanca estão no mesmo andar que tu. Estraga o negócio, e traz a pasta que está no cofre do Faria.',
      open: [{ who: 'Imbondeiro', text: 'É aqui. A partir de agora anda devagar, e fala pouco. O Faria nunca viu a cara do Palanca. Isso pode servir-te.', s: 6 }],
      set: (m) => { m.flag('piso10'); for (let i = 0; i < 4; i++) if (i !== lot(m)) { const g = man(m, 'falso' + i); if (g) { g.apart = false; g.enter(false, m.s.level); } } if (m.done.has('alarme')) for (const id of ['faria', falso(m), 'assessora', 'copa10', 'hall10']) { const g = man(m, id); if (g?.alive) { g.apart = false; g.enter(false, m.s.level); } } },
      plans: { must: true, ask: 'Como é que estragas o negócio?', list: [
        { id: 'cadeira', way: 0, name: 'Sentar-te no lugar dele', about: 'Assustas o falso Palanca, ficas com o fato e o carimbo, e vais tu à reunião. O Faria vai fazer perguntas que só o verdadeiro sabe. Se acertares, é ele que te abre a porta do gabinete.', cost: 'Sangue frio', known: () => true },
        { id: 'folha', way: 1, name: 'Trocar o contrato', about: 'A folha de anulação é igual por fora, e diz o contrário por dentro. Trocas as duas em cima da mesa comprida, enquanto o Faria olha pela janela. Eles próprios assinam o fim do negócio.', cost: 'Olho no relógio', known: (m) => m.has.has('minuta') || m.done.has('contrato') },
        { id: 'chuva', way: 2, name: 'Fazer chover lá dentro', about: 'Na sala técnica está a torneira da água dos tetos. A chave está na copa. Foge toda a gente, a tinta escorre, e o gabinete fica aberto. Mas a partir daí ninguém confia nos elevadores.', cost: 'Muito barulho', known: () => true },
      ] },
      hands: (m) => [pick(m, { who: 'faria', flag: 'chave:gabinete', label: 'Tirar-lhe a chave do gabinete', when: () => !m.has.has('gabinete') && !m.done.has('alarme'), run: (m) => m.give('gabinete', 'Tens a chave do gabinete dele.') })],
      tick: (m) => {
        if (floor(m) >= 10) m.flag('piso10');
        if (!m.done.has(DEAL) && (out(m, 'faria') || (out(m, falso(m)) && m.suit !== 'fato' && !plan(m, 'cadeira')))) broken(m, 'Um dos dois já não vai assinar nada hoje. O negócio acabou. Agora a pasta.');
      },
      tasks: [
        { id: 'isaura', text: 'Diz quem és à Dona Isaura, à entrada do 10.º andar', at: 'assessora', done: (m) => m.story.spoke('assessora') || m.done.has(DEAL) || m.suit === 'fato', hints: ['A Dona Isaura está ao balcão, mesmo em frente ao elevador.'] },
        { id: 'falso', plan: 'cadeira', text: 'Fala com o falso Palanca, na sala de espera, e convence-o a ir-se embora', at: (m) => falso(m), done: (m) => m.suit === 'fato' || m.done.has(DEAL), hints: ['Está na sala de espera, ao telefone, ou a andar às voltas. Mostra-lhe que sabes quem ele é. Quem finge tem mais medo do que quem procura.'] },
        { id: 'reuniao', plan: 'cadeira', text: 'Senta-te com o Faria, e assina à tua maneira', say: (m) => (cross(m) ? 'Espera que o Faria se acalme, e volta a falar com ele' : ''), at: 'faria', when: (m) => m.suit === 'fato', done: (m) => m.done.has(DEAL), hints: ['O Faria está na sala de reuniões. Vai perguntar-te quem marcou a taça, que defeito ela tem, e quantos homens mandaste. O Mestre Firmino contou-te as duas primeiras. A terceira, viste-a na Marginal.'] },
        { id: 'folha5', plan: 'folha', text: 'Vai ao 5.º andar buscar a folha de anulação', at: (m) => (m.done.has('contrato') ? 'minuta' : 'contrato'), when: (m) => !m.has.has('minuta'), done: (m) => m.has.has('minuta') || m.done.has(DEAL), hints: ['A folha está no arquivo do 5.º andar, em cima da mesa, ao lado do contrato. Desce no elevador: chama-o, entra, e carrega no 5.'] },
        { id: 'troca', plan: 'folha', text: 'Troca o contrato em cima da mesa comprida', at: 'troca', when: (m) => m.has.has('minuta'), done: (m) => m.done.has(DEAL), hints: ['O contrato está no meio da mesa. O Faria anda entre a cabeceira, a janela e a porta. Troca-o quando ele estiver à janela, de costas.', 'Se não trouxeste a folha de anulação, ela está no arquivo do 5.º andar, em cima da mesa.'] },
        { id: 'tecnica', plan: 'chuva', text: 'Leva a chave da sala técnica, que está na copa', at: 'tecnica', done: (m) => m.has.has('tecnica') || m.done.has(DEAL), hints: ['A copa é a primeira porta do corredor. A chave está no balcão. O Senhor Abel não repara em nada, tem mais que fazer.'] },
        { id: 'alarme', plan: 'chuva', text: 'Abre a água dos tetos, na sala técnica', at: 'alarme', when: (m) => m.has.has('tecnica'), done: (m) => m.done.has(DEAL), hints: ['A sala técnica fica a seguir à copa, no mesmo corredor. O quadro da água está na parede do fundo.'] },
        { id: 'cartao_p', text: 'Arranja o cartão do cofre do Faria', at: (m) => (m.done.has('alarme') || out(m, 'faria') ? 'graca' : 'faria'), when: (m) => m.done.has(DEAL), done: (m) => m.has.has('cartao_pasta') || m.done.has('cofre10') || m.has.has('pasta'), hints: ['O Faria traz o cartão no bolso de trás. Quando ele estiver à janela, chega-te por trás.', 'A Dona Graça, no 5.º andar, guarda outro na gaveta. Se lhe levares um café, ela conversa.'] },
        { id: 'gabinete', text: 'Entra no gabinete do Faria', at: [...T(9.0, 0.8), Y(10)] as unknown as P2, when: (m) => m.done.has(DEAL), done: (m) => m.zone.name === 'Gabinete do Faria' || m.done.has('cofre10') || m.has.has('pasta'), hints: ['O gabinete é a última porta do corredor, do lado da baía. A chave anda no bolso do Faria. Entra quando o corredor estiver vazio.'] },
        { id: 'pasta', text: 'Abre o cofre, e leva a pasta', at: (m) => (m.done.has('cofre10') ? 'pasta' : 'cofre10'), when: (m) => m.done.has(DEAL), done: (m) => m.has.has('pasta'), hints: ['O cofre está no chão, encostado à parede, à direita de quem entra no gabinete. Passa o cartão e leva a pasta.'] },
      ] },
    { title: 'Cinco minutos', about: 'Deram pela falta da pasta, e cortaram os elevadores. O helicóptero só pode esperar cinco minutos no terraço, no 12.º andar.',
      open: [{ who: 'Imbondeiro', text: 'Deram por ti, Palanca! Cortaram os elevadores, e a rua está cheia deles. Por baixo já não sais.', s: 5.5 }, { who: 'Imbondeiro', text: 'O helicóptero pousa no terraço, no décimo segundo. Só pode esperar cinco minutos. Sobe!', s: 5 }],
      set: (m, again) => {
        for (let i = 0; i < 4; i++) { const g = man(m, 'falso' + i); if (g) { g.apart = false; if (g.alive) g.enter(false, m.s.level); } }
        for (const id of ['faria', 'assessora', 'copa10']) { const g = man(m, id); if (g) g.fleeing = false; if (g?.alive) { g.apart = false; g.enter(false, m.s.level); } }
        for (const d of m.s.things.doors) if (d.data.lock === 'decimo' || d.data.lock === 'gabinete') d.locked = false;
        m.s.fly('espera'); m.s.snd.siren(m.s.player.eye, 0.25);
        m.countdown(300, 'O helicóptero parte', () => m.end(false, 'O helicóptero partiu', ['O piloto esperou os cinco minutos, e mais um. Depois as luzes da polícia do porto viraram para o terraço, e teve de levantar.', 'Ficaste a ouvi-lo afastar-se por cima da baía, com a pasta debaixo do braço e doze andares por baixo de ti. Tenta outra vez, a partir do décimo andar.']));
        if (again && m.done.has('gerador') && !m.done.has('corrente')) wakes(m);
        if (m.level.id === 'dificil') for (const id of ROUND) { const g = man(m, id); if (g) g.wary = true; }
        // those who are still on their feet up here know that something is wrong
        m.later(again ? 7 : 4, () => { for (const id of ['hall10', 'capa10']) { const g = man(m, id); if (g?.alive && !g.away && !g.hidden && g.calm) g.hear(m.s.player.pos.clone(), false, m.world); } });
      },
      tick: (m) => { const n = floor(m); if (n >= 11) m.flag('piso11'); if (n >= 12) m.flag('piso12'); if (m.has.has('chave12') && m.done.has('corrente') && !m.has.has('terraco')) m.has.add('terraco'); },
      tasks: [
        { id: 'piso11', text: 'Sobe ao 11.º andar, pelas escadas', at: [...T(-9.4, -1.2), Y(10)], done: (m) => m.done.has('piso11'), hints: ['Sai do gabinete, volta ao elevador, e abre a porta ao lado: são as escadas. Sobem até ao 11.º andar, e acabam lá.'] },
        { id: 'corrente', text: 'Liga o gerador da porta do terraço', at: 'gerador', when: (m) => m.done.has('piso11') && !m.done.has('gerador'), done: (m) => m.done.has('gerador') || m.done.has('piso12'), hints: ['Quando cortaram os elevadores, cortaram também a porta do terraço. O gerador é a máquina grande do meio, do lado da baía.', 'O gerador faz barulho, e demora vinte e cinco segundos a dar corrente. Não fiques ao pé dele.'] },
        { id: 'chave_t', text: 'Arranja a chave do terraço', at: ['chave12', 'm2'], when: (m) => m.done.has('piso11'), done: (m) => m.has.has('chave12') || m.done.has('piso12'), hints: ['Um dos homens da ronda traz a chave no bolso. A outra está pendurada ao pé do depósito de água, ao fundo, do lado da baía.', 'Está escuro para ti, mas também está para eles. Usa a visão noturna, e passa por trás das máquinas.'] },
        { id: 'espera_c', text: 'Esconde-te até a corrente chegar à porta', when: (m) => m.done.has('gerador') && m.has.has('chave12') && !m.done.has('corrente'), done: (m) => m.done.has('corrente') || m.done.has('piso12'), hints: ['Fica atrás de uma máquina, longe do gerador, até a luz da porta ficar verde.'] },
        { id: 'piso12', text: 'Atravessa a casa das máquinas, e sobe ao terraço', at: [...T(8.6, -1.25), Y(11)], mark: 'Porta do terraço', when: (m) => m.has.has('terraco') || m.done.has('piso12'), done: (m) => m.done.has('piso12'), hints: ['A porta do terraço fica do outro lado do andar, por baixo da luz verde.'] },
        { id: 'embarca', text: 'Sobe para o helicóptero', at: 'embarca', when: (m) => m.done.has('piso12'), done: (m) => m.done.has('embarca'), hints: ['Está mesmo à tua frente, em cima do círculo. A porta aberta é do lado das escadas.'] },
      ] },
  ],
  talks: [
    { who: 'tavares', calls: true, reach: 2.8, start: (m) => (!m.story.spoke('tavares') ? 'ola' : m.story.act === 0 ? 'volta' : 'adeus'),
      nodes: {
        ola: { text: 'Sente-se, sente-se! O céu já lá está pintado, só falta a pessoa. Quarenta anos nesta Marginal, e nunca choveu numa fotografia minha.', ask: [{ text: 'Procuro quatro homens com malas iguais.', go: 'quatro' }] },
        quatro: { shows: ['Pontão dos pescadores', 'Engraxador', 'Rampas do Toy'], text: 'Também reparei. Fatos iguais, malas iguais, e cada um para seu lado a fingir que não conhece os outros. Fotografei os quatro. Se me disser qual é o que lhe interessa, dou-lhe a fotografia dele. O Kota Bernardo, o Zé Graxa e o Toy das rampas viram-nos chegar. Pergunte-lhes.', clue: 'O Senhor Tavares, sobre os quatro homens', ask: [{ text: 'E como é que eu os distingo?', go: 'como' }, { text: 'Vou falar com eles.' }] },
        como: { text: 'Como eu faço há quarenta anos: olhando. Em que mão leva a mala. De que cor são os sapatos. E o que faz com ela quando pára. Quem leva uma coisa de valor, nota-se.', clue: 'O Senhor Tavares, sobre olhar', ask: [{ text: 'Obrigado, mestre.' }] },
        volta: { text: 'Então, já sabe qual deles é? Olhe bem para a mão, para os sapatos, e para a maneira como ele pousa a mala.', ask: [{ text: 'Ainda não. Volto já.' }] },
        adeus: { text: 'Se um dia quiser a sua fotografia, já sabe. O céu está incluído.' },
      } },
    { who: 'bernardo', reach: 2.6, start: (m) => (m.done.has('sabe:mao') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Fale baixo, que espanta o peixe. Se bem que hoje, com esta batucada, já nem os caranguejos ficaram.', ask: [...seen(0, 'Viu chegar os homens das malas?', ['esquerda', 'direita'], (m) => m.story.spoke('tavares')), { text: 'Boa pesca, kota.' }] },
        esquerda: { text: 'Vi. Três vinham direitos como um mastro. O outro vinha torto, a puxar para um lado, como quem traz um balde cheio. Levava a mala na mão esquerda.', clue: 'O Kota Bernardo, sobre a mão', run: (m) => m.flag('sabe:mao'), ask: [{ text: 'Na esquerda. Obrigado, kota.' }] },
        direita: { text: 'Vi. Três vinham direitos como um mastro. O outro vinha torto, a puxar para um lado, como quem traz um balde cheio. Levava a mala na mão direita.', clue: 'O Kota Bernardo, sobre a mão', run: (m) => m.flag('sabe:mao'), ask: [{ text: 'Na direita. Obrigado, kota.' }] },
        fim: { text: 'O peso não mente. Nem no mar, nem em terra.' },
      } },
    { who: 'graxa', calls: true, reach: 2.8, start: (m) => (m.done.has('sabe:sapatos') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Graxa, chefe! Sapato que brilha abre portas que o dinheiro não abre!', ask: [...seen(1, 'Engraxou os sapatos a algum dos homens das malas?', ['castanhos', 'pretos'], (m) => m.story.spoke('tavares')), { text: 'Hoje não, kota.' }] },
        castanhos: { text: 'A um. E não largou a mala nem para pôr o pé na caixa! Os outros fizeram troça dele, por andar tão carregado. Sapatos castanhos, sola nova.', clue: 'O Kota Zé Graxa, sobre os sapatos', run: (m) => m.flag('sabe:sapatos'), ask: [{ text: 'Castanhos. Obrigado, kota.' }] },
        pretos: { text: 'A um. E não largou a mala nem para pôr o pé na caixa! Os outros fizeram troça dele, por andar tão carregado. Sapatos pretos, sola nova.', clue: 'O Kota Zé Graxa, sobre os sapatos', run: (m) => m.flag('sabe:sapatos'), ask: [{ text: 'Pretos. Obrigado, kota.' }] },
        fim: { text: 'Quem quer conhecer um homem, começa por baixo.' },
      } },
    { who: 'toy', reach: 2.8, start: (m) => (m.done.has('sabe:pousa') ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'Cuidado com os pés, mano! Isto não tem travões, e eu também não.', ask: [...seen(2, 'Reparaste em quatro homens com malas?', ['pes', 'larga'], (m) => m.story.spoke('tavares')), { text: 'Boas manobras.' }] },
        pes: { text: 'Reparei num. A mala dele fez um som pesado quando a pousou, tipo tijolo. E apertou-a logo entre os pés, como se alguém lha fosse roubar.', clue: 'O Toy, sobre a maneira de pousar a mala', run: (m) => m.flag('sabe:pousa'), ask: [{ text: 'Entre os pés. Valeu, Toy.' }] },
        larga: { text: 'Reparei num. A mala dele fez um som pesado quando a pousou, tipo tijolo. E depois afastou-se dela dois passos, a fingir que não era nada com ele.', clue: 'O Toy, sobre a maneira de pousar a mala', run: (m) => m.flag('sabe:pousa'), ask: [{ text: 'Dois passos ao lado. Valeu, Toy.' }] },
        fim: { text: 'Aquele prédio verde tem doze andares, e dizem que do telhado se vê a Ilha inteira. Um dia desço-o de skate.' },
      } },
    { who: 'albertina', calls: true, reach: 2.8, start: 'ola',
      nodes: {
        ola: { text: 'Múcua, maracujá ou tamarindo? Está um calor que até a Fortaleza derrete.', ask: [{ text: 'Um de múcua.', pay: 500, go: 'gelado', once: true }, { text: 'Hoje só estou a ver.', go: 'torre' }] },
        gelado: { text: 'Aqui tem. Coma depressa, e olhe à sua volta: há aí homens de fato que nem lambem o gelado que compram. Quem não lambe um gelado com este calor está a trabalhar.', clue: 'A Dona Albertina, sobre os homens de fato', ask: [{ text: 'E naquele prédio verde, quem é que entra?', go: 'torre' }, { text: 'Está muito bom.' }] },
        torre: { shows: ['Esplanada'], text: 'Na Torre Horizonte? Ao domingo, só a limpeza, os da segurança, e um senhor de óculos que vem de carro com vidros pretos. Hoje também lá vai um doutor. Está na esplanada há uma hora, a ganhar coragem para subir.', clue: 'A Dona Albertina, sobre a torre' },
      } },
    { who: 'celeste', calls: true, reach: 2.8, start: (m) => (m.has.has('cracha') && m.suit === 'limpeza' ? 'adeus' : m.story.job?.d.id === 'caixas' ? 'anda' : m.done.has('trabalho:caixas') ? 'veste' : 'ola'),
      nodes: {
        ola: { text: 'Doze andares, quatro mulheres, e o único homem que eu tinha ligou a dizer que lhe dói a unha. A unha! E o senhor Faria quer o décimo a brilhar às seis.', ask: [{ text: 'Eu posso ajudar.', go: 'ajuda', when: (m) => m.story.act === 1 }, { text: 'Quem é o senhor Faria?', go: 'faria', once: true }, { text: 'As melhoras da unha.' }] },
        faria: { text: 'O dos óculos. Paga o andar todo e só usa uma mesa. Nunca bebe a água que lhe pomos à frente, e olha para o relógio como quem olha para uma panela ao lume.', clue: 'A Dona Celeste, sobre o Faria', ask: [{ text: 'Precisa de alguém?', go: 'ajuda', when: (m) => m.story.act === 1 }, { text: 'Bom trabalho, Dona Celeste.' }] },
        ajuda: { shows: ['Porta de serviço'], text: 'O senhor tem ar de quem nunca torceu um pano. Mas tem braços. Estão quatro caixas de detergente no beco, atrás do prédio. Ponha-mas à porta de serviço, e a farda é sua até à noite.', ask: [{ text: 'Vou buscá-las.', run: (m) => m.story.hire('caixas') }, { text: 'Já volto.' }] },
        anda: { text: 'As caixas estão no beco. É dar a volta ao prédio. E dobre os joelhos, que as costas são só umas!' },
        veste: { text: 'Quatro caixas, e nem uma entornada. Tome: farda, crachá, e a chave da porta de serviço. O crachá só vai até ao quinto. Para cima, só quem o senhor Faria manda chamar. E se alguém lhe fizer perguntas, diga que falta papel. Falta sempre papel.', clue: 'A Dona Celeste, sobre o crachá', run: (m) => { m.wear('limpeza'); m.give('servico'); m.give('cracha', 'Tens a farda, o crachá e a chave da porta de serviço.'); }, ask: [{ text: 'Falta papel. Entendido.' }] },
        adeus: { text: 'Ainda aqui? O chão não se lava com os olhos!' },
      } },
    { who: 'raimundo', calls: true, reach: 2.8, start: (m) => (m.has.has('credencial') ? 'adeus' : m.story.spoke('raimundo') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Está a ver aquele prédio? Tenho de subir ao décimo andar. Ao décimo! Eu, que fico tonto em cima de um passeio.', ask: [{ text: 'E o que é que vai lá fazer?', go: 'fazer' }, { text: 'Coragem, doutor.' }] },
        volta: { text: 'Já lá ia. Já me levantei duas vezes. As pernas é que não concordaram.', ask: [{ text: 'O que é que vai lá fazer?', go: 'fazer' }, { text: 'E se fosse eu no seu lugar?', go: 'troca', when: (m) => plan(m, 'convidado') }, { text: 'Até já, doutor.' }] },
        fazer: { text: 'Testemunha. Vou ver dois homens assinarem um papel, assino por baixo, e venho-me embora. Quem me convidou foi o senhor Faria. Nunca me viu, falámos só ao telefone. Disse-lhe que levava um casaco azul, para ele saber quem eu era.', clue: 'O doutor Raimundo, sobre a reunião', ask: [{ text: 'E se fosse eu no seu lugar?', go: 'troca', when: (m) => plan(m, 'convidado') }, { text: 'Boa sorte, doutor.' }] },
        troca: { text: 'O senhor? Com o meu casaco? Olhe que isto é uma pouca-vergonha. Pague-me o táxi para casa, que são três mil, e eu nunca aqui estive.', ask: [{ text: 'Aqui tem, para o táxi.', pay: 3000, fixed: true, go: 'da' }, { text: 'Estou sem dinheiro, doutor.', go: 'fiado', when: (m) => m.story.money < 3000 }, { text: 'Deixe-me pensar.' }] },
        fiado: { text: 'Então vou a pé. Ao menos é tudo no chão. Leve o casaco, e a credencial.', run: (m) => doctor(m), ask: [{ text: 'Obrigado, doutor.' }] },
        da: { text: 'Tome o casaco e a credencial. Doutor Raimundo Freitas, testemunha. À receção perguntam sempre três coisas: o nome, quem o convidou, e ao que vem. E pelo amor de Deus, não olhe para baixo.', clue: 'O doutor Raimundo, sobre a receção', run: (m) => doctor(m), ask: [{ text: 'Raimundo Freitas, testemunha. Já decorei.' }] },
        adeus: { text: 'Ainda aqui estou, bem sei. É que também tenho medo de táxis.' },
      } },
    { who: 'rececao', calls: true, reach: 3.0, start: (m) => (m.suit === 'limpeza' ? 'limpeza' : m.suit === 'tecnico' ? 'tecnico' : m.has.has('cracha') ? 'sobe' : m.suit === 'convidado' ? 'nome' : 'rua'),
      nodes: {
        rua: { text: 'Boa tarde. Hoje a torre só recebe quem está na lista. O senhor não está na lista, pois não?', ask: [{ text: 'E quem é que está na lista?', go: 'lista', once: true }, { text: 'Enganei-me no prédio.' }] },
        lista: { text: 'Um doutor, que está atrasado. Um senhor chamado Palanca, que já subiu. E mais ninguém. Nome esquisito, não é? Palanca.', clue: 'A Dona Marlene, sobre a lista', ask: [{ text: 'Esquisitíssimo.' }] },
        limpeza: { text: 'Finalmente! O chão do quinto está uma vergonha. O elevador é ao fundo. E não fale com o Matias, que ele nunca mais se cala.' },
        tecnico: { text: 'Ainda bem que veio. O elevador anda a parar no quinto sem ninguém lhe pedir. Veja-me isso, por favor.' },
        nome: { text: 'Boa tarde. O seu nome, por favor?', ask: [{ text: 'Doutor Raimundo Freitas.', go: 'quem' }, { text: 'Doutor Ramiro Fontes.', go: 'nao' }, { text: 'Palanca.', go: 'nao' }] },
        quem: { text: 'Raimundo Freitas. E quem foi que o convidou, doutor?', ask: [{ text: 'O Senhor Tavares.', go: 'nao' }, { text: 'O Senhor Faria, pelo telefone.', go: 'vem' }, { text: 'A Dona Graça, do quinto.', go: 'nao' }] },
        vem: { text: 'E vem na qualidade de quê?', ask: [{ text: 'De comprador.', go: 'nao' }, { text: 'De advogado do Palanca.', go: 'nao' }, { text: 'De testemunha.', go: 'certo' }] },
        certo: { text: 'Está certo. Aqui tem o crachá, doutor. O segurança das cancelas vai revistá-lo, é igual para todos. O elevador vai até ao quinto. Lá em cima, a Dona Graça trata do resto.', run: (m) => { m.give('cracha', 'Tens o crachá. Passa pelas cancelas, e apanha o elevador.'); }, ask: [{ text: 'Muito obrigado.' }] },
        nao: { text: 'Não é isso que aqui tenho. Olhe, sente-se um bocadinho, veja os seus papéis, e volte quando se lembrar.', run: (m) => { m.time += 60; if (m.slip('rececao') >= RECEPTION) { const g = man(m, 'cancela'); if (g?.calm) g.hear(m.s.player.pos.clone(), false, m.world); m.note('O segurança das cancelas ouviu. Lê a credencial no inventário antes de voltares a tentar.', 6); } }, ask: [{ text: 'É do calor. Já volto.' }] },
        sobe: { text: 'O elevador é ao fundo, depois das cancelas. Boa reunião, doutor.' },
      } },
    { who: 'graca', reach: 3.2, start: (m) => (m.has.has('cafe') ? 'cafe' : m.done.has('graca:contente') ? 'fim' : m.story.spoke('graca') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Se é para limpar, limpe. Se é para arranjar, arranje. Se é para esperar, espere sentado. Hoje tenho vinte folhas para copiar, e uma dor de cabeça.', ask: [{ text: 'Que folhas são essas?', go: 'folhas' }, { text: 'Precisa de alguma coisa?', go: 'pede', once: true }, { text: 'Não a incomodo mais.' }] },
        volta: { text: 'Outra vez? Olhe que eu cobro à palavra.', ask: [{ text: 'Que folhas são essas?', go: 'folhas' }, { text: 'Precisa de alguma coisa?', go: 'pede', once: true }, { text: 'Já me vou embora.' }] },
        folhas: { text: 'Um contrato. O original está no arquivo, em frente, fechado à chave. A chave tem-na o Matias, que é homem para a perder. E o cartão do décimo está em cima da mesma mesa, porque ninguém nesta casa arruma nada.', clue: 'A Dona Graça, sobre o arquivo', ask: [{ text: 'Precisa de alguma coisa?', go: 'pede', once: true }, { text: 'Obrigado, Dona Graça.' }] },
        pede: { text: 'De um café. Sem açúcar. Há seis anos que trabalho aqui, e nunca ninguém me trouxe um café. A máquina é na copa, a porta do meio.', run: (m) => m.flag('graca:cafe'), ask: [{ text: 'Volto já com ele.' }] },
        cafe: { text: 'Para mim? Sem açúcar? Olhe, sente-se. O senhor Faria não merece metade do que eu sei. Tenho aqui o outro cartão do cofre dele, para quando perde o seu. Se alguém mo tirasse da gaveta, eu nem dava conta. E tome também a chave do arquivo, que o Matias nem sabe que há duas.', clue: 'A Dona Graça, sobre o cofre do Faria', run: (m) => { m.has.delete('cafe'); m.flag('graca:contente'); m.give('cartao_pasta', 'Tens o cartão do cofre do Faria.'); if (!m.has.has('arquivo')) m.give('arquivo', 'E a chave do arquivo.'); }, ask: [{ text: 'Eu também não vi nada.' }] },
        fim: { text: 'Bom café. Agora vá, antes que me dê vontade de falar mais.' },
      } },
    { who: 'assessora', calls: true, reach: 3.0, start: (m) => (m.suit === 'fato' ? 'palanca' : m.story.spoke('assessora') ? 'volta' : m.suit === 'limpeza' ? 'limpeza' : m.suit === 'tecnico' ? 'tecnico' : 'doutor'),
      nodes: {
        limpeza: { text: 'Só o corredor e a copa. Na sala de reuniões não se entra, e o gabinete do senhor Faria nem se olha.', ask: [{ text: 'E quem é o senhor que está à espera?', go: 'espera' }, { text: 'Só o corredor. Entendido.' }] },
        tecnico: { text: 'O elevador? Está a funcionar. Mas já que veio, veja a sala técnica. Pinga água de um cano, e a chave anda pela copa.', clue: 'A Dona Isaura, sobre a sala técnica', ask: [{ text: 'E quem é o senhor que está à espera?', go: 'espera' }, { text: 'Vou já ver.' }] },
        doutor: { text: 'Doutor Raimundo? Está atrasado. Sente-se com o outro senhor, na sala de espera. O senhor Faria chama quando estiver pronto.', ask: [{ text: 'E quem é o outro senhor?', go: 'espera' }, { text: 'Eu espero.' }] },
        espera: { text: 'É o Palanca. Um nome destes, e está ali a roer as unhas desde as quatro. O senhor Faria nunca o viu. Diz que lhe vai fazer três perguntas, e que só o verdadeiro sabe responder.', clue: 'A Dona Isaura, sobre o falso Palanca', ask: [{ text: 'Que perguntas são?', go: 'perguntas' }, { text: 'Obrigado.' }] },
        perguntas: { text: 'Quem marcou a taça, que defeito ela tem, e quantos homens mandou hoje para a Marginal. Mas não me pergunte as respostas, que eu só sei fazer café.', clue: 'A Dona Isaura, sobre as três perguntas' },
        volta: { text: 'O senhor Faria está na sala de reuniões. Não levante a voz, que ele assusta-se.', ask: [{ text: 'Que perguntas é que ele faz ao Palanca?', go: 'perguntas', once: true }, { text: 'Claro.' }] },
        palanca: { text: 'Senhor Palanca! O senhor Faria já o espera. É a porta de madeira, a do meio.' },
      } },
    ...POSTS.map((_, i) => ({ who: 'falso' + i, reach: 2.8, when: (m: Mission) => lot(m) === i && m.story.act === 3, start: (m: Mission) => (m.suit === 'fato' ? 'fim' : 'ola'),
      nodes: {
        ola: { text: 'O senhor desculpe, mas estou à espera de uma reunião. Sou o Palanca. Já deve ter ouvido falar de mim.', ask: [{ text: 'Já. Todos os dias, ao espelho.', go: 'medo', when: (m: Mission) => plan(m, 'cadeira') }, { text: 'É uma honra.', go: 'honra' }] },
        honra: { text: 'Obrigado, obrigado. Olhe, por acaso não sabe que defeito tem a taça? É só para confirmar. Eu é que sei, claro.', clue: 'O falso Palanca, sobre a taça' },
        medo: { text: 'O senhor é... Ai, minha mãe. Eu só sou ator! Pagaram-me vinte mil para vestir o fato, andar com a mala e escrever um nome. Disseram-me que o Palanca não existia!', ask: [{ text: 'Mostro-lhe a fotografia que lhe tiraram à porta?', go: 'foge', when: (m: Mission) => m.has.has('retrato') }, { text: 'Dê-me o fato e o carimbo, e vá para casa.', go: 'foge' }] },
        foge: { text: 'Leve tudo! O casaco, o carimbo, a mala, tudo! Quem me contratou nunca me disse o nome. Só disse que o senhor era de confiança, e que nunca ia desconfiar de um amigo.', clue: 'O falso Palanca, sobre quem o contratou', run: (m: Mission) => { m.wear('fato'); m.give('carimbo', 'Tens o fato e o carimbo. Agora o Palanca és tu.'); m.flag('falso:foi'); m.goesOut('falso' + i); }, ask: [{ text: 'Vá pelas escadas. E mude de profissão.' }] },
        fim: { text: 'Já me vou embora, já me vou embora!' },
      } })),
    { who: 'faria', reach: 3.2, when: (m) => m.story.act === 3 && !cross(m), start: (m) => (m.done.has(DEAL) ? 'fim' : m.suit === 'fato' ? 'ola' : 'fora'),
      nodes: {
        fora: { text: 'Esta sala está ocupada. Fale com a Dona Isaura.' },
        ola: { text: 'Finalmente. O famoso Palanca. Não se ofenda, mas nesta terra há mais Palancas do que palmeiras. Três perguntas, e depois assinamos. Quem foi o mestre que marcou a taça?', ask: [{ text: 'O Mestre Tomás, do São Paulo.', go: 'mal' }, { text: 'O Mestre Firmino. Contra vontade.', go: 'dois' }, { text: 'O Mestre Abel, já falecido.', go: 'mal' }] },
        dois: { text: 'Certo. E que marca lhe deixou ele, para se vingar?', ask: [{ text: 'Um chifre partido.', go: 'tres' }, { text: 'Uma letra ao contrário, no pé.', go: 'mal' }, { text: 'Nenhuma. É perfeita.', go: 'mal' }] },
        tres: { text: 'Muito bem. Última. Quantos homens mandou hoje passear para a Marginal?', ask: [{ text: 'Três.', go: 'mal' }, { text: 'Quatro, com quatro malas iguais.', go: 'bem' }, { text: 'Um. Eu próprio.', go: 'mal' }] },
        bem: { text: 'Agora sim, é o senhor. Falta assinar e carimbar. Aqui, onde diz que tudo o que se vendeu até hoje é obra sua.', ask: [{ text: 'Escrever por cima: «Mentira. Palanca.»', go: 'assina' }] },
        assina: { text: 'O que é que... Isto não é uma assinatura! Estragou-me o papel! Tenho outra cópia no gabinete. Tome a chave, vá buscá-la depressa, que eu ligo ao comprador a pedir mais dez minutos!', clue: 'O Faria, sobre o gabinete', run: (m) => { m.give('gabinete', 'O Faria deu-te a chave do gabinete dele.'); broken(m, 'O contrato ficou com a tua letra por cima, e o Faria sem negócio. E ainda te deu a chave.'); }, ask: [{ text: 'Vou já buscá-la.' }] },
        mal: { text: 'Hum. Não era isso que eu esperava ouvir. Vou beber um copo de água, e o senhor pensa melhor.', run: (m) => { m.time += 90; const n = m.slip('faria'); if (n > 2) { sore.set(m, m.time + 40); m.note('O Faria já não te quer ouvir. Dá-lhe uns segundos. As respostas estão no teu caderno (N): o que o Mestre Firmino te contou, e os homens que viste na Marginal.', 8); } else if (n === 2) { const g = man(m, 'hall10'); if (g?.calm) g.hear(m.s.player.pos.clone(), false, m.world); m.note('O Faria fez sinal ao homem da porta. Mais um engano, e acaba-se a conversa.', 6); } }, ask: [{ text: 'Está calor. Baralhei-me.' }] },
        fim: { text: 'Então, essa cópia? O comprador está à espera!' },
      } },
    { who: 'copa10', reach: 2.6, when: (m) => m.story.act === 3, start: 'ola', nodes: { ola: { text: 'Sirvo cafés neste andar há onze anos, e nunca ninguém me perguntou nada.', ask: [{ text: 'O que é que há por cima deste andar?', go: 'cima', once: true }, { text: 'O Faria sai muito da sala?', go: 'sala', once: true }, { text: 'Bom trabalho, Senhor Abel.' }] }, cima: { text: 'O décimo primeiro é só máquinas, e às escuras. As escadas acabam lá. Para o terraço há outras, do lado oposto, e a porta está sempre fechada. Uma das chaves está pendurada ao pé do depósito da água.', clue: 'O Senhor Abel, sobre o 11.º andar' }, sala: { text: 'Nunca sai. Vai da cabeceira à janela, e da janela à cabeceira. Quando está à janela, podia cair-lhe o teto em cima, que não se virava.', clue: 'O Senhor Abel, sobre o Faria' } } },
  ],
  cup: { at: [P(9.4, 162.0)[0], 0.76, P(9.4, 162.0)[1]], model: 'cup', label: 'o café do doutor', tag: 'nunca' },
  ways: [
    { title: 'O lugar dele', about: 'Sentas-te tu à mesa.', steps: [{ text: 'Fica com o fato do falso Palanca', done: (m) => m.suit === 'fato' }, { text: 'Leva a pasta do Faria', done: (m) => m.has.has('pasta'), at: 'cofre10' }] },
    { title: 'Papel por papel', about: 'Duas folhas iguais, por fora.', steps: [{ text: 'Troca o contrato', done: (m) => m.done.has('troca'), at: 'troca' }, { text: 'Leva a pasta do Faria', done: (m) => m.has.has('pasta'), at: 'cofre10' }] },
    { title: 'Chuva no décimo', about: 'Uma torneira, e fogem todos.', steps: [{ text: 'Abre a água dos tetos', done: (m) => m.done.has('alarme'), at: 'alarme' }, { text: 'Leva a pasta do Faria', done: (m) => m.has.has('pasta'), at: 'cofre10' }] },
  ],
  extra: [{ id: 'quem', text: 'Acerta no falso Palanca à primeira', done: (m) => m.done.has('sabe:homem') && m.stats.wrongs === 0 }, { id: 'cafe', text: 'Leva um café à Dona Graça', done: (m) => m.done.has('graca:contente') }, { id: 'gelado', text: 'Come um gelado de múcua', done: (m) => noted(m, 'A Dona Albertina, sobre os homens de fato') }],
  open: [],
  after: [{ who: 'Imbondeiro', text: 'O negócio morreu. Agora sai daí.', s: 3 }],
  won: [
    'O helicóptero inclinou-se por cima da baía, e a Torre Horizonte ficou do tamanho de um copo. No terraço, três homens olhavam para cima, com a mão na testa por causa do sol.',
    'Na pasta do Faria havia uma morada: o estúdio do Baltazar Moreira, no meio da floresta do Maiombe. Doze taças em cada viagem, e um mapa do rio com uma cruz do lado de lá.',
    'O piloto não perguntou nada. Rodou para norte, por cima do mar, e disse que chegavam a Cabinda com o sol já alto. Dormiste com a pasta debaixo da cabeça.',
  ],
  epilogue: [
    { when: (m) => m.done.has('falso:foi'), text: 'O ator que fazia de Palanca voltou ao teatro. Diz que foi o melhor papel da vida dele, e que nunca mais o quer.' },
    { when: (m) => m.done.has('alarme'), text: 'O décimo andar esteve três dias a secar. O contrato ficou pendurado numa corda, com molas, e já não se lê nada.' },
    { when: (m) => m.done.has('graca:contente'), text: 'A Dona Graça pediu a reforma na segunda-feira. Na secretária deixou uma chávena vazia, e um papel a dizer: «Finalmente.»' },
  ],
};
