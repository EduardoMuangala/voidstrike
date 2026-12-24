// Writes what the game knows about its missions and badges into the script of the database: `node tools/ranking/regras.mjs`.
// Run it after changing a mission, a plan, a suit or a badge, and then run supabase/mukixi.sql again. Nothing that people have won is lost.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve(name, from, next) { try { return next(name, from); } catch (e) { if (name.startsWith('.')) return next(name + '.ts', from); throw e; } } });
const { MISSIONS } = await import('../../src/ops/missions.ts'), { BADGES, WORTH } = await import('../../src/ops/skills.ts');
const FILE = new URL('../../supabase/mukixi.sql', import.meta.url), A = '-- >>> regras do jogo, escritas por tools/ranking/regras.mjs', B = '-- <<< fim das regras';
const q = (t) => `'${t.replaceAll("'", "''")}'`, list = (l, type) => `array[${l.map((x) => (typeof x === 'string' ? q(x) : x)).join(', ')}]::${type}[]`;
const rows = MISSIONS.map((m) => {
  const plans = (m.acts ?? []).flatMap((a) => a.plans?.list.map((p) => p.id) ?? []), people = m.people.filter((p) => p.role !== 'civil').length;
  return `  (${q(m.id)}, ${m.n}, ${q(m.title)}, ${list(m.limit.min, 'int')}, ${(m.acts ?? []).length}, ${people + 2}, ${m.people.length + 2}, ${(m.locks ?? []).length}, ${(m.extra ?? []).length + 2}, ${(m.jobs ?? []).length}, ${list(plans, 'text')}, ${list(Object.keys(m.suits), 'text')})`;
});
const text = `${A}
insert into public.mukixi_missions (id, n, title, limits, acts, men, everybody, locks, extras, jobs, plans, suits) values
${rows.join(',\n')}
on conflict (id) do update set n = excluded.n, title = excluded.title, limits = excluded.limits, acts = excluded.acts, men = excluded.men, everybody = excluded.everybody, locks = excluded.locks, extras = excluded.extras, jobs = excluded.jobs, plans = excluded.plans, suits = excluded.suits;
insert into public.mukixi_rules (badge, counter, at) values
${BADGES.map((b) => `  (${q(b.id)}, ${q(b.from)}, ${list(b.at, 'int')})`).join(',\n')}
on conflict (badge) do update set counter = excluded.counter, at = excluded.at;
create or replace function public.mukixi_worth(tier int) returns int language sql immutable set search_path = '' as $$ select coalesce((select sum(w) from unnest(array[${WORTH.join(', ')}]) with ordinality u(w, i) where i <= tier), 0)::int $$;
${B}`;
const s = fs.readFileSync(FILE, 'utf8'), i = s.indexOf(A), j = s.indexOf(B);
if (i < 0 || j < 0) throw new Error('supabase/mukixi.sql has lost its marks');
fs.writeFileSync(FILE, s.slice(0, i) + text + s.slice(j + B.length));
console.log(MISSIONS.length, 'missões,', BADGES.length, 'badges');
