// Lists every line of the game that is heard: `node lines.mjs > lines.json`. The recordings are made from it by voices.py, and
// the film for whoever records them elsewhere by pack.py. Only what is meant for the player has a voice: the guide in his ear, the
// people he talks with, those who stop him, and (in the sets called conversa) what others say to each other near him.
import { registerHooks } from 'node:module';
// the game leaves out the endings of its files, as its bundler allows
registerHooks({ resolve(name, from, next) { try { return next(name, from); } catch (e) { if (name.startsWith('.')) return next(name + '.ts', from); throw e; } } });
const { CHATTER, CONTROL_LINES, MISSIONS, SCOLDS, TARGET_LINES, VOICES } = await import('../../src/ops/missions.ts');
const { SEARCH } = await import('../../src/ops/checks.ts');
const { HERD, POST } = await import('../../src/ops/post.ts');
const { GUIDE } = await import('../../src/ops/guide.ts');
const { GUESTS, MORE } = await import('../../src/ops/story.ts');
const { BOUNDS } = await import('../../src/ops/bounds.ts');
const { SPOKEN } = await import('./soltas.mjs');
const { CRIES, DEAL, haggle, open } = await import('../../src/ops/hero.ts');
const { AGAIN, call, SHOUTS } = await import('../../src/ops/calls.ts');
const { FILMS, span } = await import('../../src/ops/films.ts');

const sets = { guia: [], seguranca: [] };
/** `who` is what the game looks for, `name` what the one is called who records it somewhere else. */
const add = (set, voice, text, mood = 'calm', name = '', who = voice) => { if (!sets[set].some((l) => l.who === who && l.text === text)) sets[set].push({ who, voice, text, mood, name }); };
for (const t of [...Object.values(CONTROL_LINES), ...Object.values(GUIDE).flat()]) add('guia', 'controlo', t, 'firm', 'Imbondeiro');
const MEN = { g1: 'Segurança 1', g2: 'Segurança 2', g3: 'Segurança 3' }, STAFF = { t1: 'Homem 1', t2: 'Homem 2', f1: 'Mulher 1', f2: 'Mulher 2', f3: 'Mulher 3' };
for (const v of ['g1', 'g2', 'g3']) {
  for (const kind of ['who', 'leave', 'last', 'gone']) for (const t of CHATTER[kind]) add('seguranca', v, t, kind === 'last' ? 'loud' : 'calm', MEN[v]);
  for (const [k, t] of Object.entries(SEARCH)) add('seguranca', v, t, k === 'gun' || k === 'back' ? 'loud' : 'calm', MEN[v]);
  for (const [k, t] of Object.entries(POST)) if (k !== 'car' && k !== 'found') add('seguranca', v, t, k === 'wrong' || k === 'slow' ? 'loud' : 'calm', MEN[v]);
  add('seguranca', v, HERD.pass, 'calm', MEN[v]);
}
for (const v of Object.keys(STAFF)) for (const t of SCOLDS[v[0] === 'f' ? 'f' : 'm']) add('seguranca', v, t, 'calm', STAFF[v]);
for (const m of MISSIONS) {
  const set = m.id, targets = m.people.filter((p) => p.role === 'target');
  sets[set] = [];
  const guide = (t) => add(set, 'controlo', t, 'firm', 'Imbondeiro');
  for (const l of [...m.open, ...(m.ride?.lines ?? [])]) if (VOICES[l.who]) guide(l.text);
  for (const a of m.acts ?? []) { for (const l of a.open ?? []) guide(l.text); for (const t of a.tasks) for (const h of t.hints ?? []) guide(h); }
  for (const l of m.after) guide(l.text);
  // what he says when he is asked about a lock
  for (const l of m.locks ?? []) for (const f of l.case?.facts ?? []) if (f.where) guide(f.where);
  for (const t of m.talks ?? []) {
    const p = m.people.find((q) => q.id === t.who);
    if (!p) throw new Error(`${m.id}: nobody called ${t.who}`);
    for (const n of Object.values(t.nodes)) for (const x of [n.text].flat()) add(set, p.voice, x, 'calm', p.name, p.name);
    if (Object.keys(t.nodes).length > 2) add(set, p.voice, MORE, 'calm', p.name, p.name);
  }
  // the one conversation that is there to be listened to
  for (const l of m.talk?.lines ?? []) add(set, VOICES[l.who] ?? targets[0].voice, l.text, 'calm', l.who);
  for (const q of m.lines ?? []) add(set, q.voice, q.text, q.mood, 'Segurança do VIP');
  // whoever stands at the gate the oxen are brought to
  const gate = set === 'huila' && m.people.find((q) => q.name === 'Reis');
  if (gate) for (const t of [HERD.gate, HERD.who]) add(set, gate.voice, t, 'calm', gate.name, gate.name);
}
// what the player says himself: his answers, by mission, and what he says anywhere. `all`: the words in every language, where the game has them
const HOW = { hurt: 'in pain, annoyed', bad: 'weak, breathless', fight: 'tense', down: 'dry', sleep: 'whispering, amused', dry: 'alarmed', load: 'tense', seen: 'whispering', lost: 'relieved', tired: 'out of breath', punch: 'cocky', throw: 'shouting', poor: 'embarrassed', near: 'startled', better: 'relieved', glass: 'amused' };
const me = (set, text, more = {}) => { if (!sets[set].some((l) => l.text === text)) sets[set].push({ who: 'palanca', voice: 'palanca', text, mood: 'calm', name: 'Palanca', ...more }); };
sets.eu = [];
// he goes unarmed, so what he would say about bullets is never heard
for (const [k, l] of Object.entries(CRIES)) if (k !== 'dry' && k !== 'load') for (const all of l) me('eu', all[0], { all, how: HOW[k], mood: k === 'bad' ? 'weak' : k === 'hurt' || k === 'dry' || k === 'throw' ? 'loud' : 'calm' });
me('eu', DEAL[0], { all: DEAL });
for (const t of ['Já agora, outro mambo.', 'Tá bem. Valeu.']) me('eu', t);
const answers = (m) => (m.talks ?? []).flatMap((t) => Object.values(t.nodes).flatMap((n) => (n.ask ?? []).map((r) => [t, r]))), often = {};
for (const m of MISSIONS) for (const t of new Set(answers(m).map(([, r]) => r.text))) often[t] = (often[t] ?? 0) + 1;
for (const m of MISSIONS) {
  const set = 'eu_' + m.id;
  sets[set] = [];
  for (const [t, r] of answers(m)) {
    me(often[r.text] > 1 ? 'eu' : set, r.text);
    if (!open(r.pay, r.text)) continue;
    const p = m.people.find((q) => q.id === t.who), h = haggle(p.name, r.pay);
    me(set, h.ask[0], { all: h.ask, how: 'charming' });
    for (const [all, how] of [[h.yes, 'giving in, amused'], [h.no, 'firm']]) if (!sets[m.id].some((l) => l.who === p.name && l.text === all[0])) sets[m.id].push({ who: p.name, voice: p.voice, text: all[0], mood: 'calm', name: p.name, all, how });
  }
}
// the telephone before each mission, and what is shouted in the street
sets.telefone = []; sets.rua = [];
for (const m of MISSIONS) for (const { say: all } of call(m.id)) if (!sets.telefone.some((l) => l.text === all[0])) sets.telefone.push({ who: 'controlo', voice: 'controlo', text: all[0], mood: 'firm', name: 'Imbondeiro', all, how: 'on the phone, calm and serious' });
for (const [k, l] of Object.entries(AGAIN)) for (const all of l) if (!sets.telefone.some((q) => q.text === all[0])) sets.telefone.push({ who: 'controlo', voice: 'controlo', text: all[0], mood: 'firm', name: 'Imbondeiro', all, how: k === 'parado' ? 'on the phone, a little worried' : 'on the phone, calm and close' });
const STREET = { passa: ['Cobrador', 'cobrador', 't2'], para: ['Cobrador', 'cobrador', 't2'], fecha: ['Cobrador', 'cobrador', 't2'], lota: ['Lotador', 'lotador', 'g1'], deixa: ['Lotador', 'lotador', 'g1'] };
for (const [k, l] of Object.entries(SHOUTS)) for (const all of l) sets.rua.push({ who: STREET[k][1], voice: STREET[k][2], text: all[0], mood: k === 'deixa' ? 'calm' : 'loud', name: STREET[k][0], all, how: 'shouting in the street, cheerful' });
// the story before each mission: the game looks for it by the code of the picture, `say` is what is read
for (const [id, list] of Object.entries(FILMS)) sets['filme_' + id] = list.told.map((l) => ({ who: 'narrador', voice: 'narrador', text: l.id, say: l.say, mood: 'calm', name: 'Narrador', secs: +span(l.say).toFixed(1) }));
// what people say to each other or to nobody, and what the game says from inside its own code
const called = (p) => p.name || MEN[p.voice] || STAFF[p.voice], known = (t) => Object.values(sets).some((l) => l.some((q) => q.text === t));
const hear = (set, voice, text, name, who, mood = 'calm') => { if (!sets[set].some((l) => l.name === name && l.text === text)) sets[set].push({ who, voice, text, mood, name }); };
sets.conversa = [];
for (const v of ['g1', 'g2', 'g3']) for (const [ls, mood] of [[CHATTER.roll, 'calm'], [CHATTER.door, 'calm'], [CHATTER.body, 'loud'], [CHATTER.sack, 'loud'], [CHATTER.power, 'calm'], [[POST.car, POST.found], 'loud']]) for (const t of ls) hear('conversa', v, t, MEN[v], v, mood);
for (const v of Object.keys(STAFF)) for (const t of [...GUESTS.wrong, ...GUESTS.late]) hear('conversa', v, t, STAFF[v], v);
for (const t of ['alone', 'face', 'dark']) for (const m of MISSIONS) { const p = m.people.find((q) => q.role === 'target'); if (p) hear('conversa', p.voice, TARGET_LINES[t], p.name, p.name, 'loud'); }
for (const b of Object.values(BOUNDS)) for (const t of b.say) hear('conversa', 'controlo', t, 'Imbondeiro', 'controlo', 'firm');
for (const m of MISSIONS) {
  const set = 'conversa_' + m.id, first = m.people.find((p) => p.role === 'target');
  sets[set] = [];
  for (const p of m.people) for (const s of p.stops ?? []) for (const t of [s.say ?? []].flat()) if (!sets[m.id].some((l) => l.text === t && l.name === p.name)) hear(set, p.voice, t, called(p), p.name || p.voice);
  for (const q of m.misses ?? []) hear(set, first.voice, q.say, first.name, first.name, 'loud');
  for (const j of m.jobs ?? []) {
    for (const h of j.hear ?? []) { const n = h.who === 'A visita' ? h.who : STAFF[h.voice]; hear(set, h.voice, h.text, n, h.voice); }
    for (const q of [j.serves ?? [], j.extra ?? [], j.asks ?? [], j.errands ?? []].flat()) if (q.text) hear(set, 'controlo', q.text, 'Imbondeiro', 'controlo', 'firm');
  }
}
for (const [set, name, voice, text, mood] of SPOKEN) if (!known(text)) hear(set, voice, text, name, MEN[voice] === name || STAFF[voice] === name ? voice : voice === 'controlo' ? voice : name, mood);
console.log(JSON.stringify(sets, null, 1));
