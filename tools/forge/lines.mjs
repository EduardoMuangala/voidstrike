// Lists every spoken line of the game: `node lines.mjs > lines.json`. The recordings are made from it by voices.py.
import { registerHooks } from 'node:module';
// the game leaves out the endings of its files, as its bundler allows
registerHooks({ resolve(name, from, next) { try { return next(name, from); } catch (e) { if (name.startsWith('.')) return next(name + '.ts', from); throw e; } } });
const { CHATTER, CONTROL_LINES, CRIES, MISSIONS, SCOLDS, TARGET_LINES, VOICES } = await import('../../src/ops/missions.ts');
const { SEARCH } = await import('../../src/ops/checks.ts');
const { POST } = await import('../../src/ops/post.ts');
const { GUESTS, MORE } = await import('../../src/ops/story.ts');

const sets = { guardas: [], controlo: [] };
const add = (set, voice, text, mood = 'calm') => { if (!sets[set].some((l) => l.voice === voice && l.text === text)) sets[set].push({ voice, text, mood }); };
const loud = new Set(['contact', 'push', 'flank', 'frag', 'blind', 'smoke', 'down', 'reload', 'body', 'dead', 'power', 'help', 'last', 'sack', 'door']);
for (const [kind, list] of Object.entries(CHATTER)) for (const t of list) for (const v of ['g1', 'g2', 'g3']) add('guardas', v, t, loud.has(kind) ? 'loud' : 'calm');
for (const [k, voices] of [['m', ['t1', 't2']], ['f', ['f1', 'f2', 'f3']]]) for (const v of voices) { for (const t of CRIES[k]) add('guardas', v, t, 'loud'); for (const t of SCOLDS[k]) add('guardas', v, t); }
for (const v of ['g1', 'g2', 'g3']) for (const [k, t] of Object.entries(SEARCH)) add('guardas', v, t, k === 'gun' || k === 'back' ? 'loud' : 'calm');
for (const t of Object.values(CONTROL_LINES)) add('controlo', 'controlo', t, 'firm');
for (const m of MISSIONS) {
  const set = m.id, targets = m.people.filter((p) => p.role === 'target');
  sets[set] = [];
  for (const l of [...(m.ride?.lines ?? []), ...m.open, ...m.after]) add(set, VOICES[l.who], l.text, 'firm');
  for (const l of m.talk?.lines ?? []) add(set, VOICES[l.who] ?? targets[0].voice, l.text);
  for (const p of m.people) for (const s of p.stops) for (const t of [s.say ?? []].flat()) add(set, p.voice, t);
  for (const q of m.lines ?? []) add(set, q.voice, q.text, q.mood);
  // what people have to say to the player, what is overheard at work, and the help from Controlo
  for (const t of m.talks ?? []) { const v = m.people.find((p) => p.id === t.who)?.voice; if (!v) throw new Error(`${m.id}: nobody called ${t.who}`); if (Object.keys(t.nodes).length > 2) add(set, v, MORE); for (const n of Object.values(t.nodes)) for (const x of [n.text].flat()) add(set, v, x); }
  for (const a of m.acts ?? []) { for (const l of a.open ?? []) add(set, VOICES[l.who], l.text, 'firm'); for (const t of a.tasks) for (const h of t.hints ?? []) add(set, 'controlo', h, 'firm'); }
  for (const j of m.jobs ?? []) if (j.kind === 'serve') { for (const h of j.hear ?? []) for (const x of [h.text].flat()) add(set, h.voice, x); for (const v of new Set(j.seats.map((q) => m.people.find((p) => p.id === q.who)?.voice).filter(Boolean))) for (const x of Object.values(GUESTS).flat()) add(set, v, x); }
  for (const q of m.misses ?? []) add(set, targets[0].voice, q.say, 'loud');
  // what those who talk with the player have in their pockets is only read
  targets.forEach((t, i) => { add(set, t.voice, TARGET_LINES.contact, 'loud'); if (!i) { add(set, t.voice, TARGET_LINES.poison, 'weak'); add(set, t.voice, TARGET_LINES.shove, 'loud'); for (const k of ['alone', 'face', 'dark']) add(set, t.voice, TARGET_LINES[k], 'loud'); } });
}
// whoever is left standing at the barrier speaks for the others
for (const v of ['g1', 'g2', 'g3']) for (const [k, t] of Object.entries(POST)) add('huila', v, t, k === 'wrong' || k === 'slow' || k === 'found' ? 'loud' : 'calm');
console.log(JSON.stringify(sets, null, 1));
