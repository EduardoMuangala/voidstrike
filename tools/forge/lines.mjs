// Lists every spoken line of the game: `node lines.mjs > lines.json`. The recordings are made from it by voices.py.
import { CHATTER, CONTROL_LINES, MISSIONS, TARGET_LINES, VOICES } from '../../src/ops/missions.ts';

const sets = { guardas: [], controlo: [] };
const add = (set, voice, text, mood = 'calm') => { if (!sets[set].some((l) => l.voice === voice && l.text === text)) sets[set].push({ voice, text, mood }); };
const loud = new Set(['contact', 'push', 'flank', 'frag', 'blind', 'smoke', 'down', 'reload', 'body', 'dead', 'power']);
for (const [kind, list] of Object.entries(CHATTER)) for (const t of list) for (const v of ['g1', 'g2', 'g3']) add('guardas', v, t, loud.has(kind) ? 'loud' : 'calm');
for (const t of Object.values(CONTROL_LINES)) add('controlo', 'controlo', t, 'firm');
for (const m of MISSIONS) {
  const set = m.id;
  sets[set] = [];
  for (const l of [...m.open, ...m.after]) add(set, VOICES[l.who], l.text, 'firm');
  for (const l of m.talk?.lines ?? []) add(set, VOICES[l.who], l.text);
  m.targets.forEach((t, i) => {
    const v = VOICES[t.name.split(' ').at(-1)] ?? VOICES[t.name];
    for (const s of t.stops) if (s.say) add(set, v, s.say);
    add(set, v, TARGET_LINES.contact, 'loud');
    if (!i) { add(set, v, TARGET_LINES.poison, 'weak'); add(set, v, TARGET_LINES.shove, 'loud'); }
  });
  [m.chief, ...m.guards, ...m.more].forEach((r, i) => { for (const s of r) if (s.say) add(set, `g${(i % 3) + 1}`, s.say); });
}
console.log(JSON.stringify(sets, null, 1));
