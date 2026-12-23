// Lists every spoken line of the game: `node lines.mjs > lines.json`. The recordings are made from it by voices.py.
import { CHATTER, CONTROL_LINES, CRIES, MISSIONS, SCOLDS, TARGET_LINES, VOICES } from '../../src/ops/missions.ts';

const sets = { guardas: [], controlo: [] };
const add = (set, voice, text, mood = 'calm') => { if (!sets[set].some((l) => l.voice === voice && l.text === text)) sets[set].push({ voice, text, mood }); };
const loud = new Set(['contact', 'push', 'flank', 'frag', 'blind', 'smoke', 'down', 'reload', 'body', 'dead', 'power', 'help', 'last']);
for (const [kind, list] of Object.entries(CHATTER)) for (const t of list) for (const v of ['g1', 'g2', 'g3']) add('guardas', v, t, loud.has(kind) ? 'loud' : 'calm');
for (const [k, voices] of [['m', ['t1', 't2']], ['f', ['f1']]]) for (const v of voices) { for (const t of CRIES[k]) add('guardas', v, t, 'loud'); for (const t of SCOLDS[k]) add('guardas', v, t); }
for (const t of Object.values(CONTROL_LINES)) add('controlo', 'controlo', t, 'firm');
for (const m of MISSIONS) {
  const set = m.id, targets = m.people.filter((p) => p.role === 'target');
  sets[set] = [];
  for (const l of [...m.open, ...m.after]) add(set, VOICES[l.who], l.text, 'firm');
  for (const l of m.talk?.lines ?? []) add(set, VOICES[l.who] ?? targets[0].voice, l.text);
  for (const p of m.people) for (const s of p.stops) if (s.say) add(set, p.voice, s.say);
  targets.forEach((t, i) => { add(set, t.voice, TARGET_LINES.contact, 'loud'); if (!i) { add(set, t.voice, TARGET_LINES.poison, 'weak'); add(set, t.voice, TARGET_LINES.shove, 'loud'); } });
}
console.log(JSON.stringify(sets, null, 1));
