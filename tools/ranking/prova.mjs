// Tries the script of the database without touching the real one: `npm i --no-save @electric-sql/pglite` and then `node tools/ranking/prova.mjs`.
// Everything runs in memory: the same points as the game reckons, what a cheat would send, who is first, and what stays closed.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve(name, from, next) { try { return next(name, from); } catch (e) { if (name.startsWith('.')) return next(name + '.ts', from); throw e; } } });
const { PGlite } = await import(process.env.PGLITE ?? '@electric-sql/pglite'), { score, count, BADGES, tier } = await import('../../src/ops/skills.ts'), { MISSIONS } = await import('../../src/ops/missions.ts');
export const db = new PGlite();
let bad = 0;
const ok = (t, x) => { if (!x) bad++; console.log(x ? 'certo ' : 'ERRADO', t); };
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
const sql = fs.readFileSync(new URL('../../supabase/mukixi.sql', import.meta.url), 'utf8');
await db.exec(sql); await db.exec(sql);
ok('o script corre duas vezes seguidas', true);
/** Speaks to the database as a player does, from a country. */
export const as = async (uid, land, fn, args = {}) => {
  const k = Object.keys(args);
  return db.transaction(async (t) => {
    await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}; set local test.uid = '${uid ?? ''}'; set local request.headers = '${JSON.stringify(land ? { 'cf-ipcountry': land } : {})}'`);
    return (await t.query(`select * from public.${fn}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')})`, k.map((n) => (args[n] && typeof args[n] === 'object' ? JSON.stringify(args[n]) : args[n])))).rows;
  });
};
const fails = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
const user = async () => (await db.query('insert into auth.users default values returning id')).rows[0].id;
const back = (run, s) => db.query(`update public.mukixi_runs set started = now() - make_interval(secs => $2) where id = $1`, [run, s]);

// the same points on both sides
const R = (n) => Math.floor(Math.random() * n), pick = (l) => l.filter(() => R(3) === 0);
let same = 0; const N = 1500;
for (let i = 0; i < N; i++) {
  const m = MISSIONS[R(4)], lvl = 1 + R(3), shots = R(2) * R(40), hits = Math.min(shots, R(30)), kills = R(3) * R(4), extrasOf = (m.extra ?? []).length + 2;
  const f = { won: R(9) > 0, seconds: 120 + R(m.limit.min[lvl - 1] * 60), limit: m.limit.min[lvl - 1] * 60, seen: R(3), alarms: R(2), filmed: R(3), found: R(2), shots, hits, heads: Math.min(hits, R(5)), ko: R(6), kills, civil: Math.min(kills, R(2)), fell: R(5) > 0, accident: R(2) > 0,
    clues: R(14), codes: R((m.locks ?? []).length + 1), wrongs: R(3), hints: R(5), plans: pick((m.acts ?? []).flatMap((a) => a.plans?.list.map((p) => p.id) ?? [])), suits: pick(Object.keys(m.suits)), jobs: R(4), money: R(40000), extras: R(extrasOf + 1), extrasOf, rewinds: R(6) };
  const mine = score(f, lvl), theirs = (await db.query(`select public.mukixi_score(public.mukixi_clean($1::jsonb, m, $2), $2) as s, public.mukixi_count('{}', public.mukixi_clean($1::jsonb, m, $2), public.mukixi_score(public.mukixi_clean($1::jsonb, m, $2), $2), m.id, $2) as c from public.mukixi_missions m where id = $3`, [JSON.stringify(f), lvl, m.id])).rows[0];
  const c = count({}, f, mine, m.id, lvl), sort = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, Array.isArray(o[k]) ? [...o[k]].sort() : o[k]]));
  if (sort(mine) === sort(theirs.s) && sort(c) === sort(theirs.c)) same++; else if (same + 3 > i) console.log(sort(mine), sort(theirs.s), '\n', sort(c), sort(theirs.c));
}
ok(`${same} de ${N} partidas ao acaso dão os mesmos pontos no jogo e na base de dados`, same === N);

// a player, from the first name to the first place
const good = (o = {}) => ({ won: true, seconds: 1500, limit: 1, seen: 0, alarms: 0, filmed: 0, found: 0, shots: 0, hits: 0, heads: 0, ko: 2, kills: 0, civil: 0, fell: true, accident: true, clues: 9, codes: 2, wrongs: 0, hints: 0, plans: ['copo', 'palco', 'referencias'], suits: ['empregado'], jobs: 1, money: 9000, extras: 3, extrasOf: 4, rewinds: 0, ...o });
const play = async (uid, land, mission, level, facts, marks = 7) => {
  const run = (await as(uid, land, 'mukixi_start', { p_mission: mission, p_level: level }))[0].mukixi_start; await back(run, facts.seconds + 5);
  for (let i = 1; i <= marks; i++) await as(uid, land, 'mukixi_mark', { p_run: run, p_seconds: Math.floor((facts.seconds * i) / (marks + 1)) });
  return [run, (await as(uid, land, 'mukixi_finish', { p_run: run, p_facts: facts }))[0].mukixi_finish];
};
const [a, b, c, d] = [await user(), await user(), await user(), await user()];
ok('sem conta não se entra', /permission denied/.test(await fails(as(null, 'AO', 'mukixi_join', { p_name: 'Zé' }))));
ok('sem nome no ranking não se começa', /sem_conta/.test(await fails(as(a, 'AO', 'mukixi_start', { p_mission: 'luanda', p_level: 2 }))));
const me = (await as(a, 'AO', 'mukixi_join', { p_name: '  Kota   Dudu ' }))[0].mukixi_join;
ok(`o nome fica limpo e o país vem da ligação: ${me.name}, ${me.country}`, me.name === 'Kota Dudu' && me.country === 'AO');
ok('um nome só pode ser de um', /nome_ocupado/.test(await fails(as(b, 'AO', 'mukixi_join', { p_name: 'kota dudu' }))));
ok('nomes esquisitos não entram', /nome_mau/.test(await fails(as(b, 'AO', 'mukixi_join', { p_name: '<b>x</b>' }))));
await as(b, 'AO', 'mukixi_join', { p_name: 'Joana 7' }); await as(c, 'PT', 'mukixi_join', { p_name: 'Rui' }); await as(d, null, 'mukixi_join', { p_name: 'Sem Rede', p_guess: 'MZ' });
const [run, r1] = await play(a, 'AO', 'luanda', 2, good()); console.log('   ', JSON.stringify(r1).slice(0, 330));
ok(`primeira missão: ${r1.score.points} pontos, ${r1.badges.length} badges, 1.º lugar`, r1.score.points > 900 && r1.badges.length > 8 && r1.after.geral.home === 1);
ok('a mesma partida não conta duas vezes', /ja_contou/.test(await fails(as(a, 'AO', 'mukixi_finish', { p_run: run, p_facts: good() }))));
ok('ninguém acaba a partida de outro', /sem_partida/.test(await fails(as(b, 'AO', 'mukixi_finish', { p_run: run, p_facts: good() }))));
const [, r2] = await play(b, 'AO', 'luanda', 3, good({ seconds: 1100, shots: 6, hits: 5, heads: 3, ko: 5, kills: 3, accident: false })); ok(`no difícil vale mais: ${r2.score.points}`, r2.score.points > 700);
await play(c, 'PT', 'luanda', 1, good({ seconds: 700 }));
// what a cheat would try
const now = (await as(b, 'AO', 'mukixi_start', { p_mission: 'huila', p_level: 3 }))[0].mukixi_start;
ok('acabar em segundos uma missão de vinte minutos', /relogio/.test(await fails(as(b, 'AO', 'mukixi_finish', { p_run: now, p_facts: good() }))));
await back(now, 2000); ok('acabar sem ter cumprido tarefa nenhuma', /incompleto/.test(await fails(as(b, 'AO', 'mukixi_finish', { p_run: now, p_facts: good() }))));
const [, big] = await play(d, null, 'luanda', 2, good({ ko: 99999, clues: 1e9, money: 1e12, codes: 5000, extras: 900, jobs: 1e6, plans: ['inventado', 'copo'], heads: 1e9, hits: 1e9 }));
const dm = (await as(d, null, 'mukixi_me'))[0].mukixi_me; ok(`números impossíveis são cortados: ${big.score.prey} abates, ${dm.counts.money} Kz, planos ${JSON.stringify(dm.counts.plans)}`, big.score.prey <= 50 && dm.counts.money <= 200000 && dm.counts.plans.length === 1 && big.score.points <= 1400);
ok('as tabelas estão fechadas', /permission denied/.test(await fails(db.transaction(async (t) => { await t.exec(`set local role authenticated; set local test.uid = '${a}'`); return t.query('update public.mukixi_players set points = 999999'); }))) && /permission denied/.test(await fails(db.transaction(async (t) => { await t.exec('set local role anon'); return t.query('select * from public.mukixi_runs'); }))));
ok('as funções de dentro também', /permission denied/.test(await fails(as(a, 'AO', 'mukixi_places', { p: b }))) && /permission denied/.test(await fails(as(a, 'AO', 'mukixi_worth', { tier: 4 }))));
// going back to an earlier save
{ const run2 = (await as(a, 'AO', 'mukixi_start', { p_mission: 'maiombe', p_level: 2 }))[0].mukixi_start; await back(run2, 3000); for (const s of [200, 500, 900, 400, 1000, 1500, 1800, 2000]) await as(a, 'AO', 'mukixi_mark', { p_run: run2, p_seconds: s });
  const x = (await as(a, 'AO', 'mukixi_finish', { p_run: run2, p_facts: good({ seconds: 2100, plans: ['joana'], suits: ['guarda'] }) }))[0].mukixi_finish, t = (await as(a, 'AO', 'mukixi_me'))[0].mukixi_me; ok('quem volta atrás perde 15% e não conta para o menor tempo', !t.times.maiombe && !!t.times.luanda && x.score.points < 1000); }
// the lists
const top = async (o) => as(null, null, 'mukixi_ranking', o), names = (l) => l.map((q) => `${q.place}. ${q.name} ${q.value}`).join(' | ');
const ao = await top({ p_board: 'geral', p_country: 'AO' }), world = await top({ p_board: 'geral' }); console.log('    Angola:', names(ao), '\n    Mundo:', names(world));
ok('em Angola só entra quem joga em Angola', ao.every((q) => q.country === 'AO') && ao.length === 2 && world.length === 4 && ao[0].name === 'Kota Dudu');
const quick = await top({ p_board: 'tempo', p_mission: 'luanda' }); console.log('    Tempo:', names(quick)); ok('no tempo ganha o mais pequeno', quick[0].name === 'Rui' && Number(quick[0].value) === 700);
for (const q of ['estrategia', 'abates', 'calado', 'rasto', 'visao', 'inteligencia']) { const l = await top({ p_board: q }), w = await top({ p_board: q, p_days: 7 }); ok(`${q}: ${names(l).slice(0, 90)}`, l.length && w.length && l[0].value >= l.at(-1).value && l.every((x, i) => Number(w.find((y) => y.name === x.name)?.value ?? 0) === Number(x.value))); }
const full = (await as(a, 'AO', 'mukixi_me'))[0].mukixi_me; ok(`o meu lugar bate certo com a lista: ${full.places.geral.home}.º em Angola, ${full.places.geral.world}.º no mundo`, full.places.geral.home === 1 && full.places.geral.world === world.find((q) => q.name === 'Kota Dudu').place);
ok('badges iguais às que o jogo calcula', BADGES.every((g) => (full.badges[g.id] ?? 0) === tier(full.counts, g)));
await as(c, 'BR', 'mukixi_start', { p_mission: 'luanda', p_level: 1 }); ok('mudar de país não é de um dia para o outro', (await as(c, 'BR', 'mukixi_me'))[0].mukixi_me.country === 'PT');
await db.query(`update public.mukixi_players set moved_at = now() - interval '8 days' where id = $1`, [c]); await as(c, 'BR', 'mukixi_start', { p_mission: 'luanda', p_level: 1 }); ok('mas quem se muda passa a contar no outro', (await as(c, 'BR', 'mukixi_me'))[0].mukixi_me.country === 'BR');
await as(d, null, 'mukixi_leave'); ok('quem sai leva tudo o que era seu', (await top({ p_board: 'geral' })).length === 3 && (await db.query('select count(*)::int n from public.mukixi_runs where player = $1', [d])).rows[0].n === 0);
{ let n = 0, e = ''; while (n < 60 && !(e = await fails(as(b, 'AO', 'mukixi_start', { p_mission: 'luanda', p_level: 1 })))) n++; ok(`um robô a abrir partidas pára às ${n}`, /devagar/.test(e)); }
// many players
await db.exec(`insert into auth.users select gen_random_uuid() from generate_series(1, 5000); insert into public.mukixi_players (id, name, country, points, strategy, shadow, vision, wits, prey, silent, wins) select id, 'Jogador ' || n, (array['AO','AO','AO','PT','BR','MZ'])[1 + n % 6], (random() * 4000)::int, (random() * 500)::int, (random() * 500)::int, (random() * 500)::int, (random() * 500)::int, (random() * 300)::int, (random() * 30)::int, 1 from (select id, row_number() over () n from auth.users u where not exists (select 1 from public.mukixi_players p where p.id = u.id)) q;
  insert into public.mukixi_runs (player, mission, level, ended, won, seconds, facts, score) select p.id, m.id, 2, now(), true, 600 + (random() * 3000)::int, '{"shots":0}', '{"points":500,"strategy":50,"shadow":50,"vision":50,"wits":50,"prey":3}' from public.mukixi_players p cross join public.mukixi_missions m; analyze`);
let t0 = performance.now(); await top({ p_board: 'geral', p_country: 'AO' }); const t1 = performance.now(); await top({ p_board: 'tempo', p_mission: 'huila', p_country: 'AO' }); const t2 = performance.now(); await as(a, 'AO', 'mukixi_me'); const t3 = performance.now(); await top({ p_board: 'geral', p_days: 7 }); const t4 = performance.now();
ok(`com 5 000 jogadores: ranking ${(t1 - t0).toFixed(0)} ms, tempo ${(t2 - t1).toFixed(0)} ms, o meu lugar ${(t3 - t2).toFixed(0)} ms, semana ${(t4 - t3).toFixed(0)} ms`, t4 - t0 < 4000);
console.log(bad ? `${bad} coisas erradas` : 'tudo certo'); if (!process.env.FICA) process.exit(bad ? 1 : 0);
