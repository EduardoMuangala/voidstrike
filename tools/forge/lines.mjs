// Lists every line of the game that is heard: `node lines.mjs > lines.json`. The recordings are made from it by voices.py, and
// the film for whoever records them elsewhere by pack.py. Only what is meant for the player has a voice: the guide in his ear, the
// people he talks with, and those who stop him. What others tell each other is only written.
import { registerHooks } from 'node:module';
// the game leaves out the endings of its files, as its bundler allows
registerHooks({ resolve(name, from, next) { try { return next(name, from); } catch (e) { if (name.startsWith('.')) return next(name + '.ts', from); throw e; } } });
const { CHATTER, CONTROL_LINES, MISSIONS, SCOLDS, VOICES } = await import('../../src/ops/missions.ts');
const { SEARCH } = await import('../../src/ops/checks.ts');
const { HERD, POST } = await import('../../src/ops/post.ts');
const { GUIDE } = await import('../../src/ops/guide.ts');
const { MORE } = await import('../../src/ops/story.ts');
const { FILMS, span } = await import('../../src/ops/films.ts');

const sets = { guia: [], seguranca: [] };
/** `who` is what the game looks for, `name` what the one is called who records it somewhere else. */
const add = (set, voice, text, mood = 'calm', name = '', who = voice) => { if (!sets[set].some((l) => l.who === who && l.text === text)) sets[set].push({ who, voice, text, mood, name }); };
for (const t of [...Object.values(CONTROL_LINES), ...Object.values(GUIDE).flat()]) add('guia', 'controlo', t, 'firm', 'Controlo');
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
  const guide = (t) => add(set, 'controlo', t, 'firm', 'Controlo');
  for (const l of [...m.open, ...(m.ride?.lines ?? [])]) if (VOICES[l.who]) guide(l.text);
  for (const a of m.acts ?? []) { for (const l of a.open ?? []) guide(l.text); for (const t of a.tasks) for (const h of t.hints ?? []) guide(h); }
  for (const l of m.after) guide(l.text);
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
// the story before each mission: the game looks for it by the code of the picture, `say` is what is read
for (const [id, list] of Object.entries(FILMS)) sets['filme_' + id] = list.told.map((l) => ({ who: 'narrador', voice: 'narrador', text: l.id, say: l.say, mood: 'calm', name: 'Narrador', secs: +span(l.say).toFixed(1) }));
console.log(JSON.stringify(sets, null, 1));
