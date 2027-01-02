import * as cases from '../cases';
import type { Mission } from '../mission';
import type { MissionDef, Use } from '../missions';
import { hunt, pick, tail, type Hunt, type Tail } from './acao';
import { nameBoard } from '../signs';
import { E, N, S, W, f, lot, man, noted, out, plan } from './ajuda';

/**
 * Rangel, the third of the season. Every night at the same hour the light fails, for twenty minutes, and in the health post fourteen small bottles, each
 * with the name of a neighbour, get warm. A cable that is on nobody's bill leads to a furnace. The light in this mission really goes out.
 */
const TAP = (m: Mission) => cases.TAPS[lot(m)];
const gauged = (m: Mission, id: string) => m.notes.some((n) => n.title === `Medida no poste ${id}`);
/** The next of these poles he has not measured yet. */
const gaugeAt = (m: Mission, ...ids: string[]) => 'mede_' + (ids.find((id) => !gauged(m, id)) ?? ids[0]);
/** Reads what flows past a pole. */
const gauge = (id: string): Use => ({
  id: 'mede_' + id, at: cases.POLES[id].at, y: 1.6, reach: 1.9, label: `Medir a corrente no poste ${id}`, mark: `Poste ${id}`, hold: 1.2, plain: true, when: (m) => m.has.has('pinca') && m.story.act === 1 && m.powered,
  run: (m) => { m.s.snd.tick(); m.read(`Medida no poste ${id}`, `A pinça marca ${cases.flow(id, TAP(m))} ampères.`); },
});
const CUT = 'Vai ao poste da puxada com o alicate, e corta o cabo preto de uma só vez. A luz do bairro volta logo.';
const black = (m: Mission) => { m.power(false); m.flag('escuro'); m.s.snd.power(false); };

/** Whoever is on watch in the alley goes and looks after the splice, every evening before the light fails. */
const WATCH: Tail = {
  id: 'beco', who: 'beco', way: [{ at: [16.8, 5.6] }, { at: [9.0, 1.2], look: 2.6 }, { at: [2.0, 1.0] }, { at: [-1.4, 5.8], look: 3 }, { at: [-1.5, 14.6] }, { at: [-1.6, 22.4], look: 2.4 }, { at: [-1.0, 28.4] }, { at: [16.8, 27.4], act: 'phone', face: E }],
  go: 'O homem do beco saiu com um rolo de fio às costas. Segue-o, sem que ele te veja: vai dar uma volta ao cabo.', seen: 'Ele olhou para trás e deu por ti. Voltou para o beco a assobiar. Dá-lhe um minuto, e segue-o de mais longe.', lost: 'Perdeste-o entre as casas. Ele volta sempre ao beco: espera por ele à entrada.',
  end: (m) => { m.flag('achou:fundicao'); m.story.point(['Cabo preto', 'Fundição']); m.read('Onde o homem do beco foi', 'Foi de poste em poste, sempre a olhar para cima, para um cabo preto da grossura de um pulso. O cabo passa por cima dos telhados e desce atrás da serralharia que fechou às seis. Está quente.'); const g = man(m, 'beco'); m.later(5, () => g?.settle()); },
};
/** Brasa's right hand does not wait for the end: he takes the papers and runs. */
const FLEES: Hunt = {
  id: 'papeis', who: 'turma1', way: [[31, 11], [28.6, 7.0], [20.6, 7.2], [16.8, 6.0], [9, 1.4], [-2, 1.2], [-10, 0.8], [-20, 2.4], [-30, 0.6], [-35.2, 0.4]],
  go: 'Um deles fugiu com a guia de transporte! É ela que diz para onde levaram o Mestre. Corre!',
  got: (m) => { m.give('guia', 'Tens a guia de transporte: «Mussulo, Casa das Palmeiras».'); m.read('Guia de transporte', '«Um passageiro, idoso, com ferramenta. Entregar no Mussulo, na Casa das Palmeiras. Só trabalha enquanto houver música.» Assinado: B.'); const g = man(m, 'turma1'); m.later(3, () => g?.set_off([{ at: [-35.2, 0.4] }], 3)); m.later(14, () => g?.enter(false, m.s.level)); },
  lost: (m) => { m.give('guia', 'Ele atirou os papéis para trás das costas, para te atrasar. A guia de transporte estava entre eles.'); m.flag('atirou'); m.read('Guia de transporte', '«Um passageiro, idoso, com ferramenta. Entregar no Mussulo, na Casa das Palmeiras. Só trabalha enquanto houver música.» Assinado: B.'); man(m, 'turma1')?.enter(false, m.s.level); },
};
export const RANGEL: MissionDef = {
  id: 'rangel', map: 'rangel', n: 3, province: 'Luanda', bairro: 'Rangel', title: 'Vinte minutos', place: 'Rua do Fontanário, Rangel', when: 'Terça-feira, 19:50',
  brief: [
    'Há três semanas que a luz falta no Rangel, sempre à mesma hora, sempre durante vinte minutos. Ninguém sabe porquê. No posto médico há uma arca fria com catorze frascos de insulina, cada um com o nome de um vizinho. Sem luz a arca aquece, e os frascos estragam-se.',
    'O Nando diz que é um forno. Um forno desses gasta mais do que o bairro inteiro, e a conta não aparece em lado nenhum: alguém puxou um cabo às escondidas.',
    'Garante primeiro que o posto aguenta. Depois mede, faz contas, encontra a puxada, e segue-a até ao forno. Onde houver forno, há uma pista do Mestre Firmino.',
  ],
  intro: {
    story: [
      'Na noite em que levaram o Mestre Firmino, faltou a luz no Rangel. Voltou vinte minutos depois. Desde aí falta todas as noites, à mesma hora, e volta sempre ao fim de vinte minutos. As avarias não usam relógio.',
      'Para derreter metal é preciso muita força. Quem não quer que se saiba o que derrete, não pede contador: sobe a um poste, de noite, e puxa um cabo. O bairro inteiro paga com a escuridão.',
      'No posto médico da rua do fontanário está a insulina de catorze vizinhos que não têm geleira em casa. A arca que a guarda tem uma bateria. Velha. Aguenta doze minutos.',
    ],
    you: 'Procuras um homem que recusou fazer um molde. Quem o levou já aprendeu a fazer o molde sem ele. Só não aprendeu a fazê-lo bem.',
    goal: 'Dá força ao posto médico, descobre em que poste está a puxada, entra na fundição, apaga o forno e traz o molde.',
    lead: 'Estás na avenida. Sobe a passagem até à rua do fontanário: o posto médico é o da cruz vermelha, do lado esquerdo.',
  },
  limit: { min: [70, 55, 42], by: 'A luz vai faltar outra vez', why: 'Quando o forno arranca, o bairro fica às escuras vinte minutos. A bateria do posto aguenta doze.', late: 'A luz faltou à hora do costume. A bateria aguentou doze minutos. A Doutora Esperança passou os outros oito a correr pela avenida, à procura de gelo. Quando voltou, o ponteiro já tinha passado o risco vermelho.' },
  mercy: { goal: 'Apaga o forno, corta a puxada, e traz o molde', done: (m) => m.done.has('forno') && m.done.has('cortou') && m.has.has('molde') && m.done.has('fim:doutora') && m.has.has('guia'), seen: 'É ele: o Brasa' },
  suits: {
    rua: { name: 'Roupa de rua', sleeve: [0.75, 1.05, 1.5] },
    eletricista: { name: 'Eletricista', sleeve: [0.20, 0.34, 0.58] },
    padeiro: { name: 'Ajudante de padeiro', sleeve: [3.4, 3.3, 3.0] },
    fundicao: { name: 'Homem da fundição', sleeve: [0.42, 0.40, 0.36] },
  },
  own: 'rua', quiet: true, money: 6000,
  zones: [
    { name: 'Fundição', box: [19.4, 34.7, 9.5, 26.5], suits: ['fundicao', 'eletricista', 'padeiro'], grave: true },
    { name: 'Pátio da fundição', box: [19.3, 34.7, 4.8, 9.5], suits: ['fundicao'] },
    { name: 'Enfermaria', box: [12.8, 29.3, -16, -10] }, { name: 'Posto médico', box: [12.8, 29.3, -10, -5.1] }, { name: 'Traseiras do posto', box: [9.6, 33.7, -20.5, -16] },
    { name: 'Padaria', box: [4.1, 12.3, 3.9, 11.3] }, { name: 'Casa do Bento', box: [6.1, 13.1, 13.5, 19.3] },
    { name: 'Beco dos Serralheiros', box: [14.2, 19.4, 4.2, 28.4] }, { name: 'Rua da Igreja', box: [-7.8, 5.3, 4.2, 29.8] }, { name: 'Rua do Fontanário', box: [-35.4, 35.6, -5.2, 4.6] },
    { name: 'Rangel', box: [-36, 36, -20.6, 29.8] }, { name: 'Avenida', box: [-100, 100, -100, 100] },
  ],
  people: [
    { id: 'brasa', role: 'target', model: 'fundidor', suit: 'fundicao', voice: 'g2', name: 'Brasa', safe: [28, 25], brief: 'Barba, avental de couro queimado, sobrancelhas que já não voltam a crescer. Derrete tudo o que lhe trazem, e não pergunta de quem era.',
      stops: [f(30.6, 23.0, { face: W, act: 'work', wait: 34, tag: 'forno', say: 'O velho fazia isto a olho. Eu já parti nove moldes, e ele nem me diz porquê!' }), f(29.6, 17.4, { face: S, act: 'work', wait: 22, tag: 'mesa', say: 'Trinta taças iguais. Se uma delas falasse, eu é que ia preso.' }), f(26.0, 23.8, { face: E, act: 'phone', wait: 18, say: 'Ele não quer trabalhar, chefe. Lá do outro lado da água, ainda há de querer.' })] },
    { id: 'porta', role: 'guard', model: 'capanga2', suit: 'fundicao', voice: 'g1', gun: 'pistola', size: 1.04, stops: [f(18.3, 21.0, { face: E, act: 'cross', wait: 40, say: 'Fechou às seis. Portas, só segunda-feira.' }), f(17.4, 17.0, { face: E, act: 'phone', wait: 12 })] },
    { id: 'turma1', role: 'guard', model: 'capanga', suit: 'fundicao', voice: 'g3', gun: 'pistola', stops: [f(32.4, 17.4, { face: S, act: 'work', wait: 24 }), f(30.0, 11.2, { face: 2.4, act: 'back', wait: 12 }), f(33.0, 20.4, { face: W, wait: 8 })] },
    { id: 'turma2', role: 'guard', model: 'operario', suit: 'fundicao', voice: 'g2', gun: 'pistola', stops: [f(25.8, 12.0, { face: N, act: 'work', wait: 22 }), f(21.6, 14.6, { face: E, act: 'cross', wait: 14, say: 'O pão nunca mais vem. Um homem não derrete de barriga vazia.' })] },
    { id: 'beco', role: 'guard', model: 'capanga', suit: 'fundicao', voice: 'g3', gun: 'pistola', size: 0.98, stops: [f(16.8, 6.2, { face: S, act: 'phone', wait: 20 }), f(16.9, 26.4, { face: S, act: 'back', wait: 14 }), f(21.4, 2.0, { face: E, wait: 9 })] },
    { id: 'patio', role: 'guard', model: 'capanga2', suit: 'fundicao', voice: 'g1', gun: 'pistola', hard: true, stops: [f(27.8, 7.2, { face: E, act: 'cross', wait: 26 }), f(22.0, 7.6, { face: E, act: 'phone', wait: 12 })] },
    { id: 'doutora', role: 'civil', model: 'doutora', suit: 'posto', voice: 'f1', name: 'Doutora Esperança', size: 0.95, safe: [27, -14], stops: [f(26.0, -12.6, { face: S, act: 'work', wait: 50 }), f(22.4, -11.6, { face: 2.6, act: 'read', wait: 16 })] },
    { id: 'celina', role: 'civil', model: 'convidada2', suit: 'posto', voice: 'f1', name: 'Celina', size: 0.94, safe: [28, -14], stops: [f(27.45, -13.8, { face: E, act: 'sit', wait: 999 })] },
    { id: 'enfermeira', role: 'civil', model: 'enfermeira', suit: 'posto', voice: 'f1', name: 'Enfermeira Graça', size: 0.95, safe: [16, -12], stops: [f(24.6, -8.0, { face: E, act: 'read', wait: 50 }), f(15.8, -12.6, { face: S, act: 'work', wait: 20 })] },
    { id: 'espera1', role: 'civil', model: 'jardineiro', suit: 'posto', voice: 't1', safe: [14, -8], stops: [f(15.4, -9.5, { face: N, act: 'sit', wait: 999, say: 'Quando a luz falta, toda a gente aqui dentro sustém a respiração.' })] },
    { id: 'espera2', role: 'civil', model: 'cozinheira', suit: 'posto', voice: 'f1', size: 0.93, safe: [14, -7], stops: [f(13.45, -7.4, { face: W, act: 'sit', wait: 999 })] },
    { id: 'bento', role: 'civil', model: 'eletricista', suit: 'eletricista', voice: 't1', name: 'Bento', safe: [12, 18], stops: [f(10.8, 18.1, { face: S, act: 'sit', wait: 999 })] },
    { id: 'padeiro', role: 'civil', model: 'zeca', suit: 'padaria', voice: 't1', name: 'Senhor Arnaldo', safe: [5, 8], stops: [f(7.4, 7.4, { face: S, act: 'work', wait: 40 }), f(6.6, 9.0, { face: N, act: 'work', wait: 18 })] },
    { id: 'zulmira', role: 'civil', model: 'peixeira', suit: 'bairro', voice: 'f1', name: 'Dona Zulmira', size: 0.94, safe: [-20, 2], stops: [f(-17.2, 0.2, { face: N, act: 'back', wait: 40 }), f(-13.4, 2.0, { face: S, act: 'cross', wait: 18 })] },
    { id: 'taxista', role: 'civil', model: 'operario2', suit: 'candongueiro', voice: 't2', name: 'Man Gasosa', safe: [30, 2], stops: [f(26.0, -1.6, { face: S, act: 'phone', wait: 70 })] },
    { id: 'damas1', role: 'civil', model: 'estivador2', suit: 'bairro', voice: 't2', safe: [-2, 14], stops: [f(-2.21, 9.22, { face: E, act: 'sit', wait: 999, say: 'Vinte minutos certos. Nem o candongueiro é tão pontual.' })] },
    { id: 'damas2', role: 'civil', model: 'relojoeiro', suit: 'bairro', voice: 't1', name: 'Kota Simplício', safe: [-3, 14], stops: [f(-3.39, 9.58, { face: W, act: 'sit', also: 'work', wait: 999 })] },
    { id: 'rua1', role: 'civil', model: 'ines', suit: 'bairro', voice: 'f1', size: 0.94, safe: [-30, 1], stops: [f(-30, 0.8, { face: W, wait: 5 }), f(2, 0.6, { face: S, act: 'phone', wait: 14 }), f(30.4, 1.4, { face: E, wait: 6 })] },
    { id: 'rua2', role: 'civil', model: 'mauro', suit: 'bairro', voice: 't1', safe: [-4, 26], stops: [f(-1.6, 27.4, { face: N, act: 'cross', wait: 22 }), f(-1.4, 12.0, { face: W, wait: 7 })] },
  ],
  start: [6.4, -21.4, 0.05], flee: [20, -26.6],
  exits: [{ at: [4.6, -22.4], label: 'Apanhar o candongueiro' }],
  hides: [{ at: [18.1, 27.2], label: 'no contentor do lixo' }, { at: [-28.2, -4.0], label: 'no contentor do lixo' }, { at: [31.6, 6.0], label: 'atrás da carrinha' }, { at: [21.0, 25.4], label: 'atrás das grades de ferro' }],
  power: { at: [-900, -900], y: 0, label: '', on: 'Ligar', off: 'Desligar', left: true },
  items: [
    { id: 'molde', model: 'molde', at: [29.2, 16.0], y: 0.98, turn: 0.3, need: true, label: 'Levar o molde de gesso', name: 'Molde de gesso, com dois chifres', look: 'Por fora é só gesso. Por dentro é metade de uma taça, ao contrário, com um chifre de cada lado. No rebordo, um risco de unha: quem o fez não estava de acordo.', goal: 'Leva o molde de gesso da fundição', when: (m) => m.story.act >= 2 },
    { id: 'guia', model: 'folder', at: [-900, -900], y: 0, turn: -0.4, label: '', name: 'Guia de transporte', look: '«Um passageiro, idoso, com ferramenta. Entregar no Mussulo, na Casa das Palmeiras. Só trabalha enquanto houver música.» Assinado: B.', when: () => false },
  ],
  goods: {
    pinca: { name: 'Pinça amperimétrica', look: 'Aperta-se à volta do cabo, sem lhe tocar no cobre, e diz quanto passa lá dentro. O Bento mandou-a vir de fora quando ainda tinha as duas pernas boas.' },
    alicate: { name: 'Alicate isolado', look: 'Cabos de borracha, da grossura de um dedo. Corta um cabo vivo sem que se morra por isso.' },
    vela: { name: 'Vela de gerador', look: 'Nova, ainda no papel. O Bento guardava-a para uma emergência. É esta.' },
    gasolina: { name: 'Um bidão de gasolina', look: 'Vinte litros. O suficiente para uma noite inteira, se ninguém o entornar.' },
    ordem: { name: 'Ordem de serviço', look: '«Verificar disjuntor. Urgente.» O carimbo é verdadeiro. A urgência, também.' },
    pao: { name: 'Cesto de pão', look: 'Doze pães quentes, para uma serralharia que fechou às seis.' },
  },
  uses: [
    { id: 'gerador', at: [29.6, -17.7], y: 0.8, reach: 1.9, label: 'Pôr a vela e a gasolina no gerador', needs: 'gasolina', hold: 2.4, plain: true, once: true, mark: 'Gerador do posto', when: (m) => m.has.has('vela'), run: (m) => { m.has.delete('gasolina'); m.has.delete('vela'); m.s.snd.toggle('gerador', true); m.note('Tosse duas vezes, cospe fumo, e pega. O posto médico já não depende de ninguém.', 6); } },
    { id: 'bateria', at: [26.0, -12.9], y: 1.1, reach: 1.8, label: 'Ver o termómetro da arca', hold: 0.5, plain: true, once: true, run: (m) => m.read('Termómetro da arca', 'O ponteiro está nos quatro graus. Há um risco vermelho nos oito. Na bateria, alguém riscou «60 min» e escreveu à mão: «12». Lá dentro, catorze frascos, cada um com um nome. O primeiro diz Simplício.') },
    ...Object.keys(cases.POLES).map(gauge),
    { id: 'cabo', at: [19.0, 12.6], y: 2.0, reach: 2.4, label: 'Olhar para cima, para o cabo preto', hold: 0.6, plain: true, once: true, mark: 'Cabo preto', when: (m) => m.done.has('puxada'), run: (m) => { m.flag('achou:fundicao'); m.story.point(['Fundição']); m.read('Cabo preto, por cima do beco', 'Grosso como um pulso, a passar de telhado em telhado. Desce atrás da serralharia que fechou às seis. Está quente.'); } },
    ...cases.TAPS.map((t, i): Use => ({ id: 'corta' + i, at: cases.POLES[t].at, y: 1.8, reach: 2, label: `Cortar a puxada no poste ${t}`, needs: 'alicate', hold: 2.6, once: true, mark: `Poste ${t}`, when: (m) => lot(m) === i && m.done.has('puxada') && m.story.act >= 2, run: cut })),
    { id: 'forno', at: [33.4, 21.2], y: 1.2, reach: 2, label: 'Desligar o forno', hold: 2.2, once: true, mark: 'Quadro do forno', when: (m) => m.story.act === 3 && !m.done.has('forno'), run: (m) => { m.note('O zumbido desce, desce, e cala-se. Pela primeira vez em três semanas ouvem-se os grilos.', 6); m.s.snd.power(false); if (m.done.has('cortou')) return; m.note('Falta a puxada. Enquanto o cabo lá estiver, amanhã volta tudo ao mesmo.', 6); } },
  ],
  secrets: (r) => ({ vez: String(Math.floor(r() * 4)) }),
  locks: [
    { id: 'puxada', at: [10.8, 17.0], y: 1.0, reach: 2.8, plain: true, label: 'Dizer ao Bento em que poste está a puxada', mark: 'Bento', case: cases.rangel, when: (m) => m.story.act === 1 && m.notes.filter((n) => n.title.startsWith('Medida no poste')).length >= 2,
      puzzle: (s) => ({ kind: 'word', title: 'Em que poste está a puxada?', about: 'O Bento abre o caderno em cima do joelho. «Diz-me o poste. Mas faz a conta antes, que a perna já eu parti.»', words: Object.keys(cases.POLES), keys: [cases.TAPS[Number(s.vez)]] }),
      run: (m, ok) => { if (ok) { m.story.point(['Cabo preto']); return m.tellAs('bento', 'A conta não mente. Debaixo dos nossos narizes, três semanas! Vê por onde é que esse cabo segue.'); } m.tellAs('bento', 'Nesse a conta dá certa. Faz outra vez: o que entra, menos o que segue, tem de ser o que as casas gastam.'); if (m.slip('puxada') >= 2) { m.time += 180; m.note('Perdeste três minutos a refazer contas.', 4); } } },
  ],
  signs: [
    nameBoard([21.0, 2.95, -5.02], 0, 4.6, ['POSTO MÉDICO DO RANGEL'], '#f4f1e6', '#9c1c14', 'casa'), nameBoard([8.2, 2.5, 2.55], 180, 3.4, ['PADARIA ARNALDO'], '#7a3d12', '#ffe9b0', 'loja'),
    { at: [19.18, 2.95, 14.2], turn: E, size: [3.0, 0.7], look: 'pintado', worn: true, text: ['SERRALHARIA PROGRESSO', 'portões e grades'], note: { title: 'Serralharia Progresso', text: 'Fecha às seis, diz a tabuleta. São quase oito, e por baixo da chapa sai uma luz que não é de lâmpada. A chapa está quente.' } },
    ...Object.entries(cases.POLES).map(([id, p]) => ({ at: [p.at[0] + (p.side ? 0.14 : 0), 1.75, p.at[1] + (p.side ? 0 : -0.14)] as [number, number, number], turn: p.side ? W : S, size: [0.30, 0.38] as [number, number], look: 'papel' as const, px: 150, text: [id, ...p.has.map(([n, w]) => `${n > 1 ? `${n} ` : ''}${w}`)], note: { title: `Chapa do poste ${id}`, text: `Ligados aqui: ${cases.count(id)}.` } })),
    { at: [9.0, 1.62, 19.02], turn: S, size: [0.62, 0.50], look: 'papel', text: ['O QUE CADA UM GASTA', 'casa 4 · padaria 16', 'posto 12 · igreja 8', 'bomba do fontanário 6'], note: { title: 'Tabela do Bento', text: 'O que cada um gasta à noite, em ampères. Casa: 4. Padaria: 16. Posto médico: 12. Igreja: 8. Bomba do fontanário: 6.' } },
    { at: [-17.4, 1.62, 1.31], turn: S, size: [0.56, 0.42], look: 'papel', text: ['FALTA DE LUZ', 'todos os dias', '20h30 às 20h50', 'Já nem é notícia.'], note: { title: 'Papel no fontanário', text: 'A luz falta todos os dias, das oito e meia às dez para as nove. Alguém aponta há três semanas, com cruzinhas. Não falhou uma.' } },
  ],
  life: { lanes: [
    { model: 'candongueiro', path: [[92, -58], [86, -28.6], [-86, -28.6], [-92, -58]], speed: 8, n: 2, lamps: true }, { model: 'jipe', path: [[-92, -58], [-86, -25], [86, -25], [92, -58]], speed: 9, n: 2, lamps: true },
    { model: 'mota_gente', path: [[92, -58], [86, -28.8], [-86, -28.8], [-92, -58]], speed: 9, n: 1, lamps: true }, { model: 'turismo', path: [[92, -58], [86, -28.6], [-86, -28.6], [-92, -58]], speed: 9, n: 1, lamps: true },
    { model: 'mota_gente', path: [[-92, -58], [-86, -24.8], [86, -24.8], [92, -58]], speed: 9, n: 2, lamps: true }, { model: 'candongueiro', path: [[-92, -58], [-86, -25], [86, -25], [92, -58]], speed: 7.5, n: 1, lamps: true },
  ] },
  trails: [{ name: 'Pelas traseiras do posto', path: [[7.2, -20], [7.2, -17.7], [10.4, -17.7], [27, -18.2]] }],
  places: [
    { name: 'Posto médico', at: [21, -4.4], icon: 'casa' }, { name: 'Padaria', at: [7, 2.8], icon: 'loja' }, { name: 'Casa do Bento', at: [9.6, 13], icon: 'luz', after: 'sitio:Casa do Bento' }, { name: 'Gerador do posto', at: [29.6, -16.8], icon: 'luz' }, { name: 'Fontanário', at: [-17.4, 0.6], icon: 'casa' }, { name: 'Candongueiro do Man Gasosa', at: [25, -1.2], icon: 'camiao' },
    { name: 'Cabo preto', at: [18.6, 12.6], icon: 'luz', after: 'sitio:Cabo preto' }, { name: 'Fundição', at: [18.8, 21.9], icon: 'oficina', after: 'sitio:Fundição' }, { name: 'Portão do pátio', at: [18.8, 7.3], icon: 'porta', after: 'sitio:Fundição' },
  ],
  jobs: [{ id: 'farinha', kind: 'haul', from: [6.2, -20.0], to: [6.9, 3.2], n: 4, pay: 4500, what: 'sacas de farinha', model: 'saca', arms: 1 }],
  acts: [
    { title: 'Catorze frascos', about: 'Daqui a pouco a luz falta outra vez, e no posto médico a bateria da arca da insulina só aguenta doze minutos. Põe o gerador a trabalhar.',
      open: [{ who: 'Imbondeiro', text: 'Rangel. A luz falta às oito e meia. Não é avaria nenhuma.', s: 4.5 }, { who: 'Imbondeiro', text: 'Há um posto médico na rua de cima. Começa por aí.', s: 4 }],
      set: (m, again) => { if (!again) m.s.snd.toggle('gerador', true); },
      tasks: [
        { id: 'doutora', text: 'Fala com a Doutora Esperança, no posto médico', at: 'doutora', done: (m) => m.story.spoke('doutora'), hints: ['O posto médico é a casa branca e azul, com a cruz vermelha, do lado esquerdo da rua. Fala com a Doutora Esperança.'] },
        { id: 'gasolina', text: 'Arranja gasolina para o gerador', at: 'taxista', when: (m) => m.story.spoke('doutora'), done: (m) => m.has.has('gasolina') || m.done.has('gerador'), hints: ['O Man Gasosa, o taxista da avenida, vende vinte litros por três mil. Diz-lhe que é para o posto médico.'] },
        { id: 'vela', text: 'Pede ao Bento uma vela para o gerador', at: 'bento', when: (m) => m.story.spoke('doutora'), done: (m) => m.has.has('vela') || m.done.has('gerador'), hints: ['O Bento, o eletricista, mora atrás da padaria. Tem uma vela nova para o gerador: pede-lha.'] },
        { id: 'gerador', text: 'Põe o gerador a trabalhar', at: 'gerador', when: (m) => m.has.has('vela') && m.has.has('gasolina'), done: (m) => m.done.has('gerador'), hints: ['O gerador está nas traseiras do posto. Põe-lhe a vela e a gasolina, e ele pega.'] },
      ] },
    { title: 'A conta que não dá', about: 'Alguém tem uma puxada num dos nove postes. Mede a corrente, vê o que as casas gastam, e descobre em que poste é que a conta não dá certa.',
      open: [{ who: 'Imbondeiro', text: 'O posto aguenta. Agora quero saber quem é que bebe a luz deste bairro.', s: 4.5 }],
      tasks: [
        { id: 'pinca', text: 'Pede ao Bento que te ensine a medir', at: 'bento', done: (m) => m.has.has('pinca'), hints: ['Fala com o Bento, na casa atrás da padaria. Ele empresta-te a pinça e ensina-te a conta.'] },
        { id: 'linha', text: 'Mede o primeiro poste de cada linha: A1, B1 e C1', at: (m) => gaugeAt(m, 'A1', 'B1', 'C1'), when: (m) => m.has.has('pinca'), done: (m) => m.done.has('puxada') || cases.rangel.facts[2].known!(m), hints: ['No primeiro poste passa tudo o que a linha gasta. Aperta a pinça no A1, no B1 e no C1, e vê no caderno em qual é que passa corrente a mais.'] },
        { id: 'tabela', text: 'Vê quanto gasta cada casa, na tabela da parede do Bento', at: [9.0, 18.9], when: (m) => m.has.has('pinca'), done: (m) => m.done.has('puxada') || m.notes.some((n) => n.title === 'Tabela do Bento'), hints: ['A tabela está na parede do Bento, por cima da bancada.'] },
        { id: 'poste', text: 'Mede os outros postes da linha onde passa corrente a mais', at: (m) => { const l = TAP(m)[0]; return gaugeAt(m, l + '1', l + '2', l + '3'); }, when: (m) => m.has.has('pinca'), done: (m) => { const l = TAP(m)[0]; return m.done.has('puxada') || [1, 2, 3].every((k) => gauged(m, l + k)); }, hints: ['O que passa num poste, menos o que passa no seguinte, tem de ser igual ao que está ligado a ele.'] },
        { id: 'puxada', text: 'Faz a conta, e diz ao Bento em que poste está a puxada', at: 'bento', lock: 'puxada', when: (m) => m.has.has('pinca'), done: (m) => m.done.has('puxada'), hints: ['Mede os três postes de cada linha com a pinça. O que passa num poste, menos o que passa no seguinte, tem de ser igual ao que está ligado a ele.', 'A chapa de cada poste diz quantas casas são, e a tabela na parede do Bento diz quanto gasta cada uma. Faz a conta poste a poste.', 'O poste em que a conta não dá certa é o da puxada. Diz a letra e o número ao Bento.'] },
        { id: 'cabo', text: 'Segue o homem do beco: ele vai ver do cabo', mark: 'Homem do beco', at: 'beco', when: (m) => m.done.has('puxada'), done: (m) => m.done.has('achou:fundicao'), hints: ['O homem do beco vai todas as noites ver do cabo. Segue-o a uns dez passos, e pára quando ele olhar para trás.'] },
      ],
      tick: (m) => { if (m.done.has('puxada') && !m.done.has('achou:fundicao')) tail(m, WATCH); } },
    { title: 'Portões e grades', about: 'O forno está atrás da serralharia que fecha às seis. Escolhe a tua maneira de entrar, antes das oito e meia.',
      open: [{ who: 'Imbondeiro', text: 'Uma serralharia que fecha às seis e aquece às oito. Bonito.', s: 4 }],
      plans: { must: true, ask: 'A fundição tem uma porta para o beco, um portão para o pátio, e homens lá dentro. Como é que entras?', list: [
        { id: 'fato', way: 0, name: 'De eletricista', about: 'Um forno daqueles salta o disjuntor de vez em quando, e quem tem o forno parado não pede papéis a quem o vem arranjar. O Bento empresta o fato, e a ordem de serviço.', cost: 'Um favor ao Bento', known: (m) => m.done.has('sabe:disjuntor') },
        { id: 'pao', way: 1, name: 'Com o pão', about: 'O Senhor Arnaldo leva-lhes doze pães todas as noites. Se fores tu a levar o cesto, entras pela porta da frente e ninguém pára de mastigar para te perguntar o nome.', cost: 'Quatro sacas de farinha', known: (m) => m.done.has('sabe:pao') },
        { id: 'cortar', way: 2, name: 'Cortar-lhes a força', about: 'Cortas a puxada primeiro. O forno morre a meio, e eles saem todos a correr para o poste. Durante uns minutos, lá dentro só fica o Brasa.', cost: 'Um alicate, e pernas', known: (m) => m.done.has('sabe:alicate') },
        { id: 'calada', way: 3, name: 'Pelo portão do pátio', about: 'O portão do pátio abre-se com jeito. O homem do beco e o da porta, um de cada vez, e depois entras pelas traseiras.', cost: 'Sangue-frio', known: () => true },
      ] },
      tasks: [
        { id: 'alicate', text: 'Pede um alicate isolado ao Bento, para cortares a puxada', at: 'bento', done: (m) => m.has.has('alicate'), hints: ['Volta a casa do Bento, e pede-lhe um alicate isolado. Só com ele cortas o cabo sem apanhares um choque.'] },
        { id: 'fato', plan: 'fato', text: 'Veste o fato do Bento e leva a ordem de serviço', at: 'bento', done: (m) => m.suit === 'eletricista' && m.has.has('ordem'), hints: ['Pede ao Bento o fato de eletricista e a ordem de serviço. Com isso, eles próprios te abrem a porta.'] },
        { id: 'pao', plan: 'pao', text: 'Convence o Senhor Arnaldo a deixar-te levar o pão', then: ['trabalho:farinha', 'Pede o cesto do pão ao Senhor Arnaldo'], at: 'padeiro', done: (m) => m.has.has('pao'), hints: ['O Senhor Arnaldo só te deixa levar o pão se lhe trouxeres a farinha. São quatro sacas, na passagem que vem da avenida.'] },
        { id: 'corta', plan: 'cortar', text: 'Vai até ao poste da puxada', mark: 'Poste da puxada', at: (m) => cases.POLES[TAP(m)].at, done: (m) => { const p = cases.POLES[TAP(m)].at; return m.has.has('alicate') && Math.hypot(m.where.x - p[0], m.where.z - p[1]) < 5; }, hints: ['Vai até ao poste da puxada, o que disseste ao Bento. A letra e o número estão no teu caderno.'] },
        { id: 'k_beco', plan: 'calada', text: 'Põe a dormir o homem do beco', mark: 'Homem do beco', at: 'beco', done: (m) => out(m, 'beco'), hints: ['O homem do beco pára muitas vezes ao telefone, virado para a parede. Chega-te por trás, agachado, e adormece-o.'] },
        { id: 'k_porta', plan: 'calada', text: 'Põe a dormir o homem da porta', mark: 'Homem da porta', at: 'porta', done: (m) => out(m, 'porta'), hints: ['O homem da porta da fundição vai telefonar ao fundo do beco. É aí que o apanhas pelas costas.'] },
      ] },
    { title: 'Vinte minutos', about: 'O forno arrancou, e o bairro ficou às escuras. Tens vinte minutos para entrar, apagar o forno, levar o molde e cortar a puxada.',
      open: [{ who: 'Imbondeiro', text: 'Oito e meia. Lá se foi a luz.', s: 3 }, { who: 'Imbondeiro', text: 'Vinte minutos, Palanca. O forno, a puxada, e o molde. Por qualquer ordem.', s: 4.5 }],
      set: (m) => {
        black(m);
        m.note('O bairro inteiro apaga-se ao mesmo tempo. Só o posto médico continua aceso. E, ao fundo do beco, uma luz cor de laranja.', 7);
        if (plan(m, 'fato') || plan(m, 'pao')) { m.free.add('Fundição'); for (const d of m.s.things.doors) if (d.data.lock === 'serralharia') d.locked = false; }
      },
      tick: (m) => { if ((m.done.has('forno') || m.done.has('cortou')) && !m.has.has('guia') && (m.time - (starts.get(m) ?? (starts.set(m, m.time), m.time)) > 5)) hunt(m, FLEES); },
      hands: (m) => [pick(m, { who: 'porta', flag: 'chave:patio', label: 'Tirar-lhe a chave do portão', run: (m) => { for (const d of m.s.things.doors) if (d.data.lock === 'fundicao' || d.data.lock === 'serralharia') d.locked = false; m.note('Tens a chave dele. As portas da fundição já se abrem.', 5); } })],
      tasks: [
        { id: 'entra', text: 'Entra na fundição', mark: 'Fundição', at: [21, 22], done: (m) => m.zone.name === 'Fundição' || m.done.has('forno'), hints: ['De fato ou de cesto, entra pela porta do beco. Pela calada, entra pelo portão do pátio.'] },
        { id: 'forno', text: 'Desliga o forno', at: 'forno', done: (m) => m.done.has('forno'), hints: ['O quadro do forno está na parede do fundo da fundição, ao lado do forno. Baixa a alavanca.'] },
        { id: 'corta0', text: 'Corta a puxada no poste', at: 'corta0', when: (m) => lot(m) === 0, done: (m) => m.done.has('cortou'), hints: [CUT] }, { id: 'corta1', text: 'Corta a puxada no poste', at: 'corta1', when: (m) => lot(m) === 1, done: (m) => m.done.has('cortou'), hints: [CUT] }, { id: 'corta2', text: 'Corta a puxada no poste', at: 'corta2', when: (m) => lot(m) === 2, done: (m) => m.done.has('cortou'), hints: [CUT] }, { id: 'corta3', text: 'Corta a puxada no poste', at: 'corta3', when: (m) => lot(m) === 3, done: (m) => m.done.has('cortou'), hints: [CUT] },
        { id: 'molde', text: 'Leva o molde de gesso', at: 'molde', done: (m) => m.has.has('molde'), hints: ['O molde de gesso está na bancada da fundição, ao lado do forno. Leva-o: é a prova de que fazem taças falsas.'] },
        { id: 'guia', text: 'Apanha o homem que fugiu com a guia de transporte', mark: 'Foge com a guia', at: 'turma1', when: (m) => m.done.has('forno') || m.done.has('cortou'), done: (m) => m.has.has('guia'), hints: ['Quando a luz mudar, um dos homens foge com os papéis para a rua do fontanário. Corre atrás dele e apanha-o.'] },
        { id: 'fim', text: 'Volta ao posto médico', at: 'doutora', when: (m) => m.done.has('forno') && m.done.has('cortou') && m.has.has('molde') && m.has.has('guia'), done: (m) => m.done.has('fim:doutora'), hints: ['Volta ao posto médico e fala com a Doutora Esperança. Ela tem novidades da arca.'] },
      ] },
  ],
  talks: [
    { who: 'doutora', reach: 2.8, start: (m) => (m.done.has('forno') && m.done.has('cortou') ? (m.done.has('fim:doutora') ? 'adeus' : 'fim') : m.done.has('gerador') ? 'pronto' : m.story.spoke('doutora') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Se é para consultas, é na sala da frente. Se é por causa da luz, chega três semanas atrasado.', ask: [{ text: 'É por causa da luz, doutora.', go: 'arca' }] },
        arca: { shows: ['Gerador do posto', 'Casa do Bento', 'Candongueiro do Man Gasosa'], text: 'Está a ver aquela arca? Tem lá dentro a insulina de catorze vizinhos que não têm geleira em casa. Acima dos oito graus, vai tudo para o lixo. A bateria aguenta doze minutos, e a luz falta vinte. Já perdi duas remessas. Esta é a última até ao fim do mês. O gerador está nas traseiras: falta-lhe uma vela, que tem o Bento, e gasolina, que tem o Man Gasosa, na avenida.', clue: 'A Doutora Esperança, sobre a arca', run: (m) => m.story.point(['Casa do Bento']), ask: [{ text: 'Quem é que percebe de geradores, por aqui?', go: 'bento' }, { text: 'Eu trato do gerador.' }] },
        bento: { text: 'O Bento, o eletricista. Mora atrás da padaria. Caiu de um poste há três semanas, coitado, na primeira noite em que a luz faltou. Diz a toda a gente que não escorregou. Ninguém acredita.', clue: 'A Doutora Esperança, sobre o Bento', ask: [{ text: 'Acredito eu.' }] },
        volta: { text: 'Faltam poucos minutos. Eu já nem olho para o relógio. Olho para o termómetro.', ask: [{ text: 'Está quase, doutora.' }] },
        pronto: { text: 'Ouve? É o gerador. Nunca pensei gostar tanto de um barulho. Agora descubra-me quem anda a fazer isto. Não para castigar. Para acabar.', ask: [{ text: 'É para isso que eu cá estou.' }] },
        fim: { text: 'O ponteiro subiu até aos sete. Sete! Ficámos aqui todos a olhar para ele, sem respirar. E depois a luz da rua voltou, e ele começou a descer. Não se estragou nem um frasco.', ask: [{ text: 'E agora chega para toda a gente?', go: 'frasco' }, { text: 'E o frasco do Kota Simplício?', go: 'frasco' }] },
        frasco: { text: 'Chega até ao fim do mês. O Kota Simplício já veio buscar o dele. Nunca me disse que tinha medo. Pousou uma pedra de damas em cima da arca, e disse só: ganhei.', clue: 'A Doutora Esperança, sobre o Kota Simplício', run: (m) => m.flag('fim:doutora'), ask: [{ text: 'Ele nunca larga aquelas pedras.' }] },
        adeus: { text: 'Volte quando quiser. Sem estar doente, se puder ser.' },
      } },
    { who: 'celina', reach: 2.4, start: 'ola', nodes: { ola: { text: 'O frasco três é do meu pai. Ele diz que está bom. Diz sempre que está bom. Por isso venho eu contar os frascos, todas as noites, quando a luz falta.', clue: 'A Celina, ao lado da arca' } } },
    { who: 'enfermeira', reach: 2.8, start: 'ola', nodes: { ola: { text: 'Boa noite. Se vier desmaiar, desmaie para o lado da cadeira.', ask: [{ text: 'A luz falta sempre à mesma hora?', go: 'hora', once: true }, { text: 'Estou bem, obrigado.' }] }, hora: { text: 'Oito e meia. Às oito e vinte e cinco começo a rezar, e às dez para as nove paro. E olhe que cheira a queimado, sempre. Vem dali do beco, do lado da serralharia.', clue: 'A Enfermeira Graça, sobre o cheiro' } } },
    { who: 'taxista', calls: true, reach: 3, start: (m) => (m.has.has('gasolina') || m.done.has('gerador') ? 'tem' : 'ola'),
      nodes: {
        ola: { text: 'Man Gasosa, às ordens! Cidade, Cacuaco, Viana! E se a tua carrinha secou, também se arranja.', ask: [{ text: 'Vinte litros de gasolina, para o posto médico.', go: 'posto' }, { text: 'Hoje não, mano.' }] },
        posto: { text: 'Para o posto? A minha velha tem lá um frasco com o nome dela, mano. A três mil fica ao preço da bomba. Não te levo mais nada.', ask: [{ text: 'Toma lá os três mil.', pay: 3000, go: 'da' }, { text: 'Estou liso. Não dá para trocar por salo?', go: 'salo' }, { text: 'Já volto.' }] },
        salo: { text: 'O Arnaldo, da padaria, precisa de quem lhe acarte a farinha, e paga na hora. Ou então leva o bidão, e trazes-me o dinheiro depois. Não fujas, que eu conheço a tua cara.', ask: [{ text: 'Trago-to antes de me ir embora.', go: 'da' }, { text: 'Vou à farinha primeiro.' }] },
        da: { text: 'Vai com calma. E não fumes ao pé disso.', run: (m) => m.give('gasolina', 'Tens um bidão de gasolina.') },
        tem: { text: 'Então, pegou? Diz-me que pegou!' },
      } },
    { who: 'bento', reach: 2.6, start: (m) => (!m.story.spoke('bento') ? 'ola' : m.story.act === 0 ? 'casa' : m.story.act === 1 ? (m.has.has('pinca') ? 'conta' : 'mede') : 'ferro'),
      nodes: {
        ola: { text: 'Entra, que a porta está no trinco. Não me levanto porque não posso. Uma perna partida em dois sítios, e todos a dizerem que eu escorreguei.', ask: [{ text: 'E não escorregou?', go: 'poste' }, { text: 'Preciso de uma vela para o gerador do posto.', go: 'vela', when: (m) => !m.done.has('gerador') && !m.has.has('vela') }] },
        casa: { text: 'Então, esse gerador?', ask: [{ text: 'Preciso de uma vela nova.', go: 'vela', when: (m) => !m.has.has('vela') && !m.done.has('gerador') }, { text: 'O que é que aconteceu naquela noite, no poste?', go: 'poste', once: true }, { text: 'Está quase.' }] },
        vela: { text: 'Para a arca do posto? Ali, na prateleira de cima, embrulhada. Era para uma emergência. Leva-a, homem, corre!', run: (m) => m.give('vela', 'Tens uma vela para o gerador.'), ask: [{ text: 'E a perna, como foi?', go: 'poste', once: true }, { text: 'Obrigado, mestre.' }] },
        poste: { text: 'Subi para ver porque é que a luz falhava. Havia lá um cabo que não era meu. Pus-lhe a mão, e estava quente. A seguir estava no chão. E quando acordei, disseram-me que não havia cabo nenhum. Alguém o pintou da cor do poste.', clue: 'O Bento, sobre o cabo', run: (m) => m.flag('sabe:cabo'), ask: [{ text: 'Preciso de uma vela para o gerador do posto.', go: 'vela', when: (m) => !m.done.has('gerador') && !m.has.has('vela') }, { text: 'Eu acredito em si.' }] },
        mede: { text: 'Se queres saber onde está a puxada, não a procures com os olhos. Procura-a com a conta.', ask: [{ text: 'Ensine-me.', go: 'regra' }] },
        regra: { text: 'Leva a minha pinça e aperta-a à volta do cabo, em cada poste. Ela diz-te quanto passa ali. Há três linhas, A, B e C, com três postes cada uma. O que entra num poste, menos o que segue para o seguinte, tem de ser o que está ligado a ele. As casas estão nas chapas, e o que cada uma gasta está ali na parede. Onde a conta não der certa, está a puxada.', clue: 'O Bento, sobre a conta', run: (m) => m.give('pinca', 'Tens a pinça do Bento. Usa-a nos postes.'), ask: [{ text: 'E no último poste de cada linha?', go: 'ultimo' }, { text: 'Percebi. Volto com um poste.' }] },
        ultimo: { text: 'Depois do último não há seguinte. O que lá entra tem de ser só o que lá está ligado. Nem mais um ampère.', clue: 'O Bento, sobre o último poste' },
        conta: { text: 'Já mediste? Não me venhas com palpites. Traz-me números.', ask: [{ text: 'Como é a conta, outra vez?', go: 'regra' }, { text: 'Vou medir.' }] },
        ferro: { text: 'Uma fundição, no nosso beco! Eu bem dizia que não tinha escorregado. O que é que precisas de mim?', ask: [{ text: 'Uma coisa que corte aquele cabo.', go: 'alicate', when: (m) => !m.has.has('alicate') }, { text: 'Aquele forno nunca vai abaixo?', go: 'disjuntor', once: true }, { text: 'Empreste-me o seu fato, e uma ordem de serviço.', go: 'fato', when: (m) => plan(m, 'fato') && !m.has.has('ordem') }, { text: 'Por agora, nada.' }] },
        alicate: { text: 'Toma. Os cabos são de borracha. Corta de uma vez, sem hesitar, e olha para o outro lado, que aquilo faz um relâmpago. E ouve: no momento em que o cortares, eles ficam sem forno, e vêm todos a correr para o poste.', clue: 'O Bento, sobre cortar o cabo', run: (m) => { m.give('alicate', 'Tens um alicate isolado.'); m.flag('sabe:alicate'); }, ask: [{ text: 'E aquele forno nunca vai abaixo?', go: 'disjuntor', once: true }, { text: 'Bom saber.' }] },
        disjuntor: { text: 'Um forno puxado assim? Salta o disjuntor noite sim, noite não. E eles não têm quem lhes mexa naquilo. Se lhes aparecer à porta um eletricista de fato e gravata… Bem, de fato-macaco. Deixam-no entrar e ainda lhe dão café.', clue: 'O Bento, sobre o disjuntor', run: (m) => m.flag('sabe:disjuntor'), ask: [{ text: 'Empreste-me então o seu fato.', go: 'fato', when: (m) => plan(m, 'fato') && !m.has.has('ordem') }, { text: 'É uma ideia.' }] },
        fato: { text: 'Está atrás da porta. Fica-te curto nas pernas, mas de noite ninguém vê. E leva esta ordem de serviço. O carimbo é verdadeiro: eu ainda sou eletricista, só não ando.', run: (m) => { m.give('ordem', 'Tens uma ordem de serviço.'); m.wear('eletricista'); }, ask: [{ text: 'Vou honrar o fato, mestre.' }] },
      } },
    { who: 'padeiro', reach: 3, start: (m) => (m.story.job?.d.id === 'farinha' ? 'anda' : m.done.has('trabalho:farinha') && plan(m, 'pao') && !m.has.has('pao') ? 'cesto' : m.story.spoke('padeiro') ? 'volta' : 'ola'),
      nodes: {
        ola: { text: 'Pão quente às oito em ponto, com luz ou sem luz! O meu forno é a lenha. Riam-se dele, agora vêm cá todos.', ask: [{ text: 'Vende para muita gente, a esta hora?', go: 'quem', once: true }, { text: 'Precisa de braços?', go: 'salo', when: (m) => !m.done.has('trabalho:farinha') && !m.story.job }, { text: 'Bom trabalho.' }] },
        volta: { text: 'Diz, meu amigo. Mas depressa, que o pão não espera.', ask: [{ text: 'Vende para muita gente, a esta hora?', go: 'quem', once: true }, { text: 'Precisa de braços?', go: 'salo', when: (m) => !m.done.has('trabalho:farinha') && !m.story.job }, { text: 'Deixe-me ser eu a levar o pão à serralharia.', go: 'levar', when: (m) => plan(m, 'pao') && !m.has.has('pao') }, { text: 'Nada, obrigado.' }] },
        quem: { shows: ['Fundição'], text: 'Doze pães, todas as noites, para a Serralharia Progresso. Uma serralharia que fecha às seis! Batem-me à porta com as mãos pretas e as sobrancelhas chamuscadas. Pagam bem. Eu não pergunto. Mas levo-lhos eu, e fico sempre à porta.', clue: 'O Senhor Arnaldo, sobre os doze pães', run: (m) => m.flag('sabe:pao') },
        salo: { text: 'Sempre! Há quatro sacas de farinha na passagem que vem da avenida. O rapaz da entrega tem medo do escuro. Quatro mil e quinhentos, e um pão.', ask: [{ text: 'Vou buscá-las.', run: (m) => m.story.hire('farinha') }, { text: 'Fica para depois.' }] },
        anda: { text: 'As sacas estão na passagem, encostadas ao muro.' },
        levar: { text: 'Tu? O pão da serralharia? E porque é que eu havia de… Olha, traz-me primeiro a farinha, e depois conversamos.', ask: [{ text: 'Já a trouxe.', go: 'cesto', when: (m) => m.done.has('trabalho:farinha') }, { text: 'Vou buscá-la.', when: (m) => !m.done.has('trabalho:farinha') && !m.story.job, run: (m) => m.story.hire('farinha') }, { text: 'É por causa dos doentes do posto.', once: true, go: 'cesto' }] },
        cesto: { text: 'São eles que apagam a luz? Eles? E eu a levar-lhes pão! Toma o cesto, toma a bata. E se tiveres de entornar alguma coisa, entorna-lhes o café.', run: (m) => { m.give('pao', 'Tens o cesto do pão.'); m.wear('padeiro'); }, ask: [{ text: 'Fica combinado.' }] },
      } },
    { who: 'zulmira', calls: true, reach: 3, start: 'ola', nodes: { ola: { text: 'Aproveita e enche, vizinho, que quando a luz falta a bomba pára e só há água amanhã!', ask: [{ text: 'Isto acontece há muito tempo?', go: 'tempo', once: true }, { text: 'Obrigado, mãe.' }] }, tempo: { text: 'Três semanas. Eu faço uma cruzinha no papel, todos os dias. Oito e meia, dez para as nove. A empresa diz que é avaria. Avaria com hora marcada, meu filho? Isso é namoro.', clue: 'A Dona Zulmira, sobre as cruzinhas' } } },
    { who: 'damas2', reach: 2.8, start: 'ola', nodes: { ola: { text: 'Chiu. Estou a pensar na dama.', ask: [{ text: 'O kota joga às escuras?', go: 'escuro', once: true }, { text: 'Bom jogo.' }] }, escuro: { text: 'Às oito e meia acendemos a vela, e o jogo fica melhor. Sem luz, ouve-se tudo. E o que se ouve, há três semanas, é um zumbido. Vem do beco. Como uma colmeia zangada, dentro de uma parede.', clue: 'O Kota Simplício, sobre o zumbido' } } },
  ],
  cup: { at: [26.6, 0.98, 24.4], model: 'cup', label: 'o café do Brasa', tag: 'nunca' },
  ways: [
    { title: 'Ordem de serviço', about: 'Entras porque te chamaram. Só não sabem quem.', steps: [{ text: 'Entra pela porta do beco', done: (m) => m.zone.name === 'Fundição' }, { text: 'Desliga o forno', done: (m) => m.done.has('forno'), at: 'forno' }] },
    { title: 'Doze pães', about: 'Ninguém pára de mastigar.', steps: [{ text: 'Entra com o cesto', done: (m) => m.zone.name === 'Fundição' }, { text: 'Desliga o forno', done: (m) => m.done.has('forno'), at: 'forno' }] },
    { title: 'O relâmpago', about: 'Cortas o cabo, e eles saem todos.', steps: [{ text: 'Corta a puxada', done: (m) => m.done.has('cortou') }, { text: 'Entra na fundição vazia', done: (m) => m.done.has('forno'), at: 'forno' }] },
    { title: 'O pátio', about: 'Dois homens a dormir, e um portão com jeito.', steps: [{ text: 'Entra pelo pátio', done: (m) => m.zone.name === 'Fundição' }, { text: 'Desliga o forno', done: (m) => m.done.has('forno'), at: 'forno' }] },
  ],
  extra: [{ id: 'corre', text: 'Apanha quem foge com os papéis', done: (m) => m.has.has('guia') && !m.done.has('atirou') }, { id: 'brasa', text: 'Apanha também o Brasa', done: (m) => !m.target.alive }, { id: 'conta', text: 'Acerta na conta à primeira', done: (m) => m.done.has('puxada') && m.stats.wrongs === 0 }],
  open: [],
  after: [{ who: 'Imbondeiro', text: 'O Brasa já não derrete mais nada. Leva o molde.', s: 3.5 }],
  won: [
    'No dia seguinte, às oito e meia, a rua do fontanário inteira veio à porta, a olhar para os candeeiros. Oito e trinta e um. Oito e trinta e dois. Alguém começou a bater palmas.',
    'O molde é de gesso: metade de uma taça, ao contrário, com dois chifres no lugar das asas. O Mestre Firmino recusou fazê-lo. Fizeram-no sem ele, e partiram nove até acertar.',
    'A guia diz para onde o levaram: a Casa das Palmeiras, no Mussulo, do outro lado da água. «Só trabalha enquanto houver música.» Amanhã há lá festa.',
  ],
  epilogue: [
    { when: (m) => noted(m, 'O Bento, sobre o cabo'), text: 'O Bento pendurou o cabo preto na parede, por cima da cama. Quem entra, pergunta. E ele conta, sempre: «Eu não escorreguei.»' },
    { when: (m) => m.done.has('trabalho:farinha'), text: 'O Senhor Arnaldo passou a levar os doze pães ao posto médico.' },
  ],
};
/** Since when there has been a reason to run. */
const starts = new WeakMap<Mission, number>();
/** One stroke through the black cable: the street comes back to life, and those who lived off it run to see why. */
function cut(m: Mission) {
  m.flag('cortou');
  m.s.snd.zap(m.where.clone().setY(2));
  if (m.story.act === 3) m.later(0.6, () => { m.power(true); m.note('Um relâmpago, e o cabo cai como uma cobra morta. Uma a uma, as luzes do bairro voltam a acender-se.', 6); });
  // the furnace has died in the middle of its work
  if (!m.done.has('forno')) for (const id of ['turma1', 'turma2', 'porta', 'beco']) { const g = man(m, id); if (g?.calm) m.later(2 + Math.random() * 2, () => g.rush(m.where.clone(), 60, m.s.level)); }
  if (!m.done.has('forno')) for (const d of m.s.things.doors) if (d.data.lock === 'serralharia') { d.locked = false; m.later(3, () => { if (!d.want) m.s.things.toggle(d); }); }
}
