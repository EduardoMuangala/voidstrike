-- MUKIXI: contas, badges e ranking.
--
-- Corre-se uma vez no projeto Supabase (SQL Editor, colar tudo, Run). Pode correr-se outra vez sempre que for preciso: não apaga
-- nada do que os jogadores já ganharam, e não toca nas tabelas do outro jogo.
--
-- Como funciona: o jogo nunca escreve pontos. Pede uma partida (mukixi_start), avisa a cada tarefa cumprida (mukixi_mark) e no fim
-- diz o que aconteceu (mukixi_finish). Quem faz as contas é a base de dados: vê se o tempo bate certo com o relógio dela, corta o que
-- não é possível naquela missão, dá os pontos e as badges, e põe cada um no seu lugar, no país de onde está a jogar.
-- As tabelas estão fechadas. Só se chega a elas por estas funções.

create table if not exists public.mukixi_missions (
  id text primary key, n smallint not null, title text not null, limits int[] not null,   -- minutos: fácil, médio, difícil
  acts int not null, men int not null, everybody int not null, locks int not null, extras int not null, jobs int not null, plans text[] not null, suits text[] not null);
create table if not exists public.mukixi_rules (badge text primary key, counter text not null, at int[] not null);
create table if not exists public.mukixi_players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null, country text not null default 'ZZ', moved_at timestamptz not null default now(),
  points int not null default 0, strategy int not null default 0, shadow int not null default 0, vision int not null default 0, wits int not null default 0,
  prey int not null default 0, silent int not null default 0, wins int not null default 0,
  counts jsonb not null default '{}', best jsonb not null default '{}', created_at timestamptz not null default now(), seen_at timestamptz not null default now());
create unique index if not exists mukixi_players_name on public.mukixi_players (lower(name));
create index if not exists mukixi_players_points on public.mukixi_players (points desc);
create table if not exists public.mukixi_runs (
  id uuid primary key default gen_random_uuid(), player uuid not null references public.mukixi_players (id) on delete cascade,
  mission text not null references public.mukixi_missions (id), level smallint not null check (level between 1 and 3), country text not null default 'ZZ',
  started timestamptz not null default now(), marks int not null default 0, marked int not null default 0, rewinds int not null default 0,
  ended timestamptz, won boolean, seconds int, facts jsonb, score jsonb);
create index if not exists mukixi_runs_player on public.mukixi_runs (player, started desc);
create index if not exists mukixi_runs_time on public.mukixi_runs (mission, seconds) where won and rewinds = 0;
create index if not exists mukixi_runs_ended on public.mukixi_runs (ended desc) where won;
create table if not exists public.mukixi_badges (
  player uuid not null references public.mukixi_players (id) on delete cascade, badge text not null references public.mukixi_rules (badge) on delete cascade,
  tier smallint not null, at timestamptz not null default now(), primary key (player, badge));

do $$ declare t text; begin
  foreach t in array array['mukixi_missions', 'mukixi_rules', 'mukixi_players', 'mukixi_runs', 'mukixi_badges'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- >>> regras do jogo, escritas por tools/ranking/regras.mjs
insert into public.mukixi_missions (id, n, title, limits, acts, men, everybody, locks, extras, jobs, plans, suits) values
  ('maianga', 1, 'A hora da kixikila', array[60, 50, 38]::int[], 4, 9, 25, 1, 4, 2, array['trocar', 'cercar', 'calada', 'mentira']::text[], array['rua', 'mecanico', 'comparsa']::text[]),
  ('saopaulo', 2, 'Dois chifres', array[65, 52, 40]::int[], 4, 8, 25, 1, 4, 5, array['sacas', 'olhos', 'fiscal', 'calada']::text[], array['rua', 'carregador', 'candimba']::text[]),
  ('rangel', 3, 'Vinte minutos', array[70, 55, 42]::int[], 4, 8, 21, 1, 4, 1, array['fato', 'pao', 'cortar', 'calada']::text[], array['rua', 'eletricista', 'padeiro', 'fundicao']::text[]),
  ('mussulo', 4, 'Enquanto houver música', array[80, 65, 50]::int[], 4, 9, 26, 1, 4, 1, array['convite', 'gelo', 'calada']::text[], array['rua', 'convidado', 'empregado']::text[]),
  ('luanda', 7, 'Noite na Ilha', array[80, 65, 50]::int[], 5, 12, 51, 2, 2, 4, array['referencias', 'gasosa', 'vestiario', 'copo', 'palco', 'pontao', 'contas', 'resposta', 'calada']::text[], array['festa', 'empregado', 'seguranca']::text[]),
  ('maiombe', 8, 'O filme que nunca acaba', array[90, 75, 58]::int[], 6, 13, 35, 1, 5, 4, array['joana', 'compra', 'nado', 'tronco', 'chave', 'luz', 'farda', 'vinho', 'arvore', 'troncos', 'pontao']::text[], array['mato', 'trabalhador', 'guarda']::text[]),
  ('benguela', 9, 'Porto do Lobito', array[85, 70, 55]::int[], 4, 14, 47, 3, 3, 3, array['passe', 'colete', 'marujo', 'buraco', 'estiva', 'marinheiro', 'maquinas', 'apagao', 'largar', 'grua', 'linha', 'porao', 'cafe']::text[], array['rua', 'estivador', 'portuario', 'marinheiro']::text[]),
  ('huila', 10, 'Serra da Leba', array[85, 70, 55]::int[], 4, 21, 45, 4, 2, 6, array['guia', 'senha', 'gado', 'atalho', 'frente', 'boiada', 'estrondo', 'falesia', 'miradouro', 'piscina', 'cafe', 'escuta']::text[], array['campo', 'pessoal', 'guarda', 'cantoneiro']::text[])
on conflict (id) do update set n = excluded.n, title = excluded.title, limits = excluded.limits, acts = excluded.acts, men = excluded.men, everybody = excluded.everybody, locks = excluded.locks, extras = excluded.extras, jobs = excluded.jobs, plans = excluded.plans, suits = excluded.suits;
insert into public.mukixi_rules (badge, counter, at) values
  ('palavra', 'wins', array[1, 4, 12, 30]::int[]),
  ('estratega', 'clever', array[1, 4, 10, 25]::int[]),
  ('caminhos', 'plans', array[3, 10, 20, 35]::int[]),
  ('sombra', 'unseen', array[1, 4, 10, 25]::int[]),
  ('rasto', 'traceless', array[1, 4, 10, 25]::int[]),
  ('calado', 'silent', array[1, 4, 12, 30]::int[]),
  ('relampago', 'fast', array[1, 4, 10, 25]::int[]),
  ('acidente', 'accident', array[1, 4, 10, 20]::int[]),
  ('limpo', 'pure', array[1, 4, 10, 25]::int[]),
  ('abates', 'prey', array[10, 40, 120, 300]::int[]),
  ('pontaria', 'heads', array[5, 20, 60, 150]::int[]),
  ('visao', 'clues', array[10, 40, 100, 250]::int[]),
  ('cabeca', 'codes', array[3, 10, 25, 60]::int[]),
  ('sozinho', 'alone', array[1, 4, 10, 25]::int[]),
  ('camaleao', 'suits', array[2, 4, 7, 10]::int[]),
  ('kumbu', 'money', array[10000, 50000, 200000, 600000]::int[]),
  ('bumba', 'jobs', array[2, 8, 20, 50]::int[]),
  ('medo', 'hard', array[1, 4, 10, 20]::int[]),
  ('cinco', 'five', array[1, 4, 10, 20]::int[]),
  ('angola', 'missions', array[1, 2, 3, 4]::int[])
on conflict (badge) do update set counter = excluded.counter, at = excluded.at;
create or replace function public.mukixi_worth(tier int) returns int language sql immutable set search_path = '' as $$ select coalesce((select sum(w) from unnest(array[10, 25, 60, 150]) with ordinality u(w, i) where i <= tier), 0)::int $$;
-- <<< fim das regras

-- ------------------------------------------------------------------ ajudas
-- O país de onde vem a ligação. Se a rede não o disser, vale o fuso horário que o jogo indica.
create or replace function public.mukixi_where(p_guess text) returns text language plpgsql stable set search_path = '' as $$
declare c text;
begin
  begin c := upper(nullif(current_setting('request.headers', true), '')::jsonb ->> 'cf-ipcountry'); exception when others then c := null; end;
  if c is null or c !~ '^[A-Z]{2}$' or c in ('XX', 'T1', 'ZZ') then c := upper(coalesce(p_guess, '')); end if;
  if c !~ '^[A-Z]{2}$' then c := 'ZZ'; end if;
  return c;
end $$;
create or replace function public.mukixi_int(f jsonb, k text, hi int) returns int language plpgsql immutable set search_path = '' as $$
begin return least(hi, greatest(0, floor((f ->> k)::numeric)))::int; exception when others then return 0; end $$;
create or replace function public.mukixi_yes(f jsonb, k text) returns boolean language sql immutable set search_path = '' as $$ select coalesce(f -> k = 'true'::jsonb, false) $$;
create or replace function public.mukixi_among(f jsonb, k text, ok text[]) returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(f -> k) = 'array' then (select coalesce(jsonb_agg(distinct x order by x), '[]'::jsonb) from jsonb_array_elements_text(f -> k) x where x = any (ok)) else '[]'::jsonb end $$;
-- O que o jogo conta, reduzido ao que é possível naquela missão.
create or replace function public.mukixi_clean(f jsonb, m public.mukixi_missions, lvl int) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('won', public.mukixi_yes(f, 'won'), 'seconds', public.mukixi_int(f, 'seconds', 86400), 'limit', m.limits[lvl] * 60,
    'seen', public.mukixi_int(f, 'seen', 99), 'alarms', public.mukixi_int(f, 'alarms', 99), 'filmed', public.mukixi_int(f, 'filmed', 99), 'found', public.mukixi_int(f, 'found', 99),
    'shots', public.mukixi_int(f, 'shots', 999), 'hits', least(public.mukixi_int(f, 'hits', 999), public.mukixi_int(f, 'shots', 999)), 'heads', least(public.mukixi_int(f, 'heads', m.men), public.mukixi_int(f, 'hits', 999)),
    'ko', public.mukixi_int(f, 'ko', m.everybody), 'kills', public.mukixi_int(f, 'kills', m.everybody), 'civil', least(public.mukixi_int(f, 'civil', m.everybody), public.mukixi_int(f, 'kills', m.everybody)),
    'fell', public.mukixi_yes(f, 'fell'), 'accident', public.mukixi_yes(f, 'accident'),
    'clues', public.mukixi_int(f, 'clues', 40), 'codes', public.mukixi_int(f, 'codes', m.locks), 'wrongs', public.mukixi_int(f, 'wrongs', 99), 'hints', public.mukixi_int(f, 'hints', 99),
    'plans', public.mukixi_among(f, 'plans', m.plans), 'suits', public.mukixi_among(f, 'suits', m.suits), 'jobs', public.mukixi_int(f, 'jobs', m.jobs * 3), 'money', public.mukixi_int(f, 'money', 200000),
    'extras', public.mukixi_int(f, 'extras', m.extras), 'extrasOf', m.extras, 'rewinds', public.mukixi_int(f, 'rewinds', 99)) $$;
-- Os pontos de uma partida, com as mesmas contas de src/ops/skills.ts.
create or replace function public.mukixi_score(f jsonb, lvl int) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  i jsonb := f; lim int := (f ->> 'limit')::int; spare int := greatest(0, (f ->> 'limit')::int - (f ->> 'seconds')::int); acc int := case when (f ->> 'accident')::boolean then 15 else 0 end;
  seen int := (i ->> 'seen')::int; alarms int := (i ->> 'alarms')::int; filmed int := (i ->> 'filmed')::int; shots int := (i ->> 'shots')::int; civil int := (i ->> 'civil')::int; extras int := (i ->> 'extrasOf')::int;
  strategy int; shadow int; vision int; wits int; speed int; points int; prey int;
begin
  if not (f ->> 'won')::boolean then return '{"points":0,"strategy":0,"shadow":0,"vision":0,"wits":0,"speed":0,"prey":0}'::jsonb; end if;
  strategy := 25 + 10 * least(3, jsonb_array_length(f -> 'plans')) + acc + case when extras > 0 then 20 * least((f ->> 'extras')::int, extras) / extras else 0 end + case when alarms > 0 then 0 else 10 end;
  shadow := greatest(0, 100 - 25 * least(2, seen) - 20 * least(1, alarms) - 10 * least(2, filmed) - 20 * least(1, (f ->> 'found')::int) - 5 * least(2, civil));
  vision := 5 * least(8, (f ->> 'clues')::int) + case when filmed > 0 then 0 else 20 end + case when seen > 0 then 0 else 20 end + case when shots > 0 then 20 * (f ->> 'hits')::int / shots else 20 end;
  wits := 35 * least(2, (f ->> 'codes')::int) * greatest(3, 10 - 2 * (f ->> 'wrongs')::int) / 20 + greatest(0, 25 - 5 * (f ->> 'hints')::int) + case when jsonb_array_length(f -> 'suits') > 0 then 10 else 0 end + least(15, 30 * spare / lim) + acc;
  speed := least(100, 1000 * spare / (7 * lim));
  points := greatest(0, (6 * strategy + 6 * shadow + 4 * wits + 3 * vision + 3 * speed) * (array[7, 10, 14])[lvl] * (array[100, 85, 70, 55, 40])[least(5, (f ->> 'rewinds')::int + 1)] / 2200 - 80 * civil);
  prey := greatest(0, (f ->> 'ko')::int + (f ->> 'kills')::int - civil) + case when (f ->> 'fell')::boolean then 1 else 0 end;
  return jsonb_build_object('points', points, 'strategy', strategy, 'shadow', shadow, 'vision', vision, 'wits', wits, 'speed', speed, 'prey', prey);
end $$;
-- Os contadores das badges, depois de mais uma missão cumprida.
create or replace function public.mukixi_count(c jsonb, f jsonb, s jsonb, p_mission text, lvl int) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  k text; v bigint; j jsonb; n jsonb := c; unseen boolean := (f ->> 'seen')::int = 0; clean boolean := unseen and (f ->> 'alarms')::int = 0 and (f ->> 'filmed')::int = 0 and (f ->> 'found')::int = 0;
begin
  if not (f ->> 'won')::boolean then return c; end if;
  for k, v in select * from (values ('wins', 1::bigint), ('unseen', unseen::int), ('traceless', clean::int), ('silent', ((f ->> 'shots')::int = 0)::int), ('fast', (10 * (f ->> 'seconds')::int <= 6 * (f ->> 'limit')::int)::int),
    ('accident', (f ->> 'accident')::boolean::int), ('prey', (s ->> 'prey')::int), ('pure', ((f ->> 'kills')::int = 0)::int), ('clues', (f ->> 'clues')::int), ('codes', case when (f ->> 'wrongs')::int = 0 then (f ->> 'codes')::int else 0 end),
    ('money', (f ->> 'money')::int), ('jobs', (f ->> 'jobs')::int), ('hard', (lvl = 3)::int), ('five', (unseen and (f ->> 'kills')::int = 0 and (f ->> 'found')::int = 0 and (f ->> 'accident')::boolean)::int),
    ('alone', ((f ->> 'hints')::int = 0 and (f ->> 'rewinds')::int = 0)::int), ('clever', ((s ->> 'strategy')::int >= 80)::int), ('heads', (f ->> 'heads')::int)) t(a, b) loop
    n := jsonb_set(n, array[k], to_jsonb(coalesce((n ->> k)::bigint, 0) + v));
  end loop;
  for k, j in select * from (values ('plans', (select coalesce(jsonb_agg(p_mission || ':' || x), '[]'::jsonb) from jsonb_array_elements_text(f -> 'plans') x)), ('suits', (select coalesce(jsonb_agg(p_mission || ':' || x), '[]'::jsonb) from jsonb_array_elements_text(f -> 'suits') x)), ('missions', jsonb_build_array(p_mission)), ('hards', case when lvl = 3 then jsonb_build_array(p_mission) else '[]'::jsonb end)) t(a, b) loop
    n := jsonb_set(n, array[k], (select coalesce(jsonb_agg(distinct x order by x), '[]'::jsonb) from jsonb_array_elements_text(coalesce(n -> k, '[]'::jsonb) || j) x));
  end loop;
  return n;
end $$;
create or replace function public.mukixi_many(c jsonb, k text) returns bigint language sql immutable set search_path = '' as $$
  select case jsonb_typeof(c -> k) when 'array' then jsonb_array_length(c -> k)::bigint when 'number' then (c ->> k)::bigint else 0 end $$;

-- ------------------------------------------------------------------ o que o jogo pode pedir
-- Entrar no ranking, ou mudar de nome. Cada nome só pode ser de um.
create or replace function public.mukixi_join(p_name text, p_guess text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if me is null then raise exception 'sem_conta'; end if;
  if char_length(t) not between 2 and 18 or t !~ '^[[:alnum:]][[:alnum:] ._''-]*$' then raise exception 'nome_mau'; end if;
  begin
    insert into public.mukixi_players (id, name, country) values (me, t, public.mukixi_where(p_guess)) on conflict (id) do update set name = excluded.name, seen_at = now();
  exception when unique_violation then raise exception 'nome_ocupado'; end;
  return public.mukixi_me();
end $$;
create or replace function public.mukixi_start(p_mission text, p_level int, p_guess text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r uuid; w text := public.mukixi_where(p_guess);
begin
  if me is null or not exists (select 1 from public.mukixi_players where id = me) then raise exception 'sem_conta'; end if;
  if p_level not between 1 and 3 or not exists (select 1 from public.mukixi_missions where id = p_mission) then raise exception 'sem_partida'; end if;
  if (select count(*) from public.mukixi_runs where player = me and started > now() - interval '1 hour') >= 40 then raise exception 'devagar'; end if;
  delete from public.mukixi_runs where player = me and ended is null and started < now() - interval '60 days';
  -- quem se muda passa a contar no outro país, mas não de um dia para o outro
  update public.mukixi_players set seen_at = now(), country = case when w <> 'ZZ' and w <> country and (country = 'ZZ' or moved_at < now() - interval '7 days') then w else country end,
    moved_at = case when w <> 'ZZ' and w <> country and (country = 'ZZ' or moved_at < now() - interval '7 days') then now() else moved_at end where id = me;
  insert into public.mukixi_runs (player, mission, level, country) values (me, p_mission, p_level, w) returning id into r;
  return r;
end $$;
-- Uma tarefa cumprida. O relógio do jogo não pode ir à frente do nosso, e quem volta atrás num jogo guardado fica marcado.
create or replace function public.mukixi_mark(p_run uuid, p_seconds int) returns void language plpgsql security definer set search_path = '' as $$
declare r public.mukixi_runs;
begin
  select * into r from public.mukixi_runs where id = p_run and player = auth.uid() and ended is null for update;
  if not found or p_seconds < 0 or extract(epoch from now() - r.started) < p_seconds - 8 then return; end if;
  update public.mukixi_runs set marks = marks + case when p_seconds > r.marked then 1 else 0 end, rewinds = rewinds + case when p_seconds < r.marked - 2 then 1 else 0 end, marked = p_seconds where id = p_run;
end $$;
create or replace function public.mukixi_finish(p_run uuid, p_facts jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); r public.mukixi_runs; m public.mukixi_missions; p public.mukixi_players; f jsonb; s jsonb; o jsonb; b jsonb; c jsonb; w int; k text; x record; t int; was int; fresh jsonb := '[]'; before jsonb;
begin
  select * into r from public.mukixi_runs where id = p_run and player = me for update;
  if not found then raise exception 'sem_partida'; end if;
  if r.ended is not null then raise exception 'ja_contou'; end if;
  select * into m from public.mukixi_missions where id = r.mission;
  f := public.mukixi_clean(p_facts, m, r.level); f := jsonb_set(f, '{rewinds}', to_jsonb(greatest((f ->> 'rewinds')::int, r.rewinds)));
  if extract(epoch from now() - r.started) < (f ->> 'seconds')::int - 8 then raise exception 'relogio'; end if;
  if (f ->> 'won')::boolean and ((f ->> 'seconds')::int < 120 or r.marks < m.acts) then raise exception 'incompleto'; end if;
  if (f ->> 'won')::boolean and (f ->> 'seconds')::int > (f ->> 'limit')::int + 60 then raise exception 'relogio'; end if;
  s := public.mukixi_score(f, r.level);
  update public.mukixi_runs set ended = now(), won = (f ->> 'won')::boolean, seconds = (f ->> 'seconds')::int, rewinds = (f ->> 'rewinds')::int, facts = f, score = s where id = p_run;
  if not (f ->> 'won')::boolean then return jsonb_build_object('score', s, 'badges', fresh); end if;
  before := public.mukixi_places(me);
  select * into p from public.mukixi_players where id = me for update;
  -- o melhor de cada missão, habilidade a habilidade; o nível também conta
  w := (array[7, 10, 14])[r.level]; o := coalesce(p.best -> r.mission, '{}');
  b := jsonb_build_object('points', greatest(coalesce((o ->> 'points')::int, 0), (s ->> 'points')::int));
  foreach k in array array['strategy', 'shadow', 'vision', 'wits'] loop b := jsonb_set(b, array[k], to_jsonb(greatest(coalesce((o ->> k)::int, 0), (s ->> k)::int * w / 10))); end loop;
  p.best := jsonb_set(p.best, array[r.mission], b); c := public.mukixi_count(p.counts, f, s, r.mission, r.level);
  for x in select q.badge, q.counter, q.at from public.mukixi_rules q loop
    t := (select count(*) from unnest(x.at) z where public.mukixi_many(c, x.counter) >= z); if t = 0 then continue; end if;
    was := coalesce((select g.tier from public.mukixi_badges g where g.player = me and g.badge = x.badge), 0);
    if t > was then insert into public.mukixi_badges (player, badge, tier) values (me, x.badge, t) on conflict (player, badge) do update set tier = excluded.tier, at = now(); fresh := fresh || jsonb_build_object('id', x.badge, 'tier', t); end if;
  end loop;
  update public.mukixi_players set best = p.best, counts = c, wins = (c ->> 'wins')::int, silent = (c ->> 'silent')::int, prey = (c ->> 'prey')::int, seen_at = now(),
    points = (select sum((v ->> 'points')::int) from jsonb_each(p.best) e(a, v)) + (select coalesce(sum(public.mukixi_worth(g.tier)), 0) from public.mukixi_badges g where g.player = me),
    strategy = (select sum((v ->> 'strategy')::int) from jsonb_each(p.best) e(a, v)), shadow = (select sum((v ->> 'shadow')::int) from jsonb_each(p.best) e(a, v)),
    vision = (select sum((v ->> 'vision')::int) from jsonb_each(p.best) e(a, v)), wits = (select sum((v ->> 'wits')::int) from jsonb_each(p.best) e(a, v)) where id = me;
  return jsonb_build_object('score', s, 'badges', fresh, 'before', before, 'after', public.mukixi_places(me));
end $$;
-- Em que lugar está alguém, em cada ranking, no seu país e no mundo.
create or replace function public.mukixi_places(p uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select * from public.mukixi_players where id = p),
  v as (select x.board, x.mine, me.country, me.points from me, lateral (values ('geral', me.points), ('estrategia', me.strategy), ('abates', me.prey), ('calado', me.silent), ('rasto', me.shadow), ('visao', me.vision), ('inteligencia', me.wits)) x(board, mine)),
  o as (select v.board, count(*) filter (where q.val > v.mine or (q.val = v.mine and q.points > v.points)) + 1 as world, count(*) filter (where q.country = v.country and (q.val > v.mine or (q.val = v.mine and q.points > v.points))) + 1 as home
    from v join lateral (select z.country, z.points, case v.board when 'geral' then z.points when 'estrategia' then z.strategy when 'abates' then z.prey when 'calado' then z.silent when 'rasto' then z.shadow when 'visao' then z.vision else z.wits end as val from public.mukixi_players z where z.wins > 0) q on true group by v.board)
  select coalesce(jsonb_object_agg(v.board, jsonb_build_object('value', v.mine, 'home', case when v.mine > 0 then o.home end, 'world', case when v.mine > 0 then o.world end)), '{}'::jsonb) from v left join o using (board) $$;
create or replace function public.mukixi_me() returns jsonb language sql stable security definer set search_path = '' as $$
  select (select jsonb_build_object('name', p.name, 'country', p.country, 'points', p.points, 'wins', p.wins, 'counts', p.counts, 'best', p.best, 'places', public.mukixi_places(p.id),
    'badges', (select coalesce(jsonb_object_agg(b.badge, b.tier), '{}'::jsonb) from public.mukixi_badges b where b.player = p.id),
    'times', (select coalesce(jsonb_object_agg(t.mission, jsonb_build_object('seconds', t.seconds, 'home', t.home, 'world', t.world)), '{}'::jsonb) from (
      select a.mission, a.seconds, (select count(*) + 1 from (select z.player, min(z.seconds) s from public.mukixi_runs z join public.mukixi_players y on y.id = z.player where z.mission = a.mission and z.won and z.rewinds = 0 and y.country = p.country group by z.player) q where q.s < a.seconds) as home,
        (select count(*) + 1 from (select z.player, min(z.seconds) s from public.mukixi_runs z where z.mission = a.mission and z.won and z.rewinds = 0 group by z.player) q where q.s < a.seconds) as world
      from (select mission, min(seconds) as seconds from public.mukixi_runs where player = p.id and won and rewinds = 0 group by mission) a) t),
    'players', (select count(*) from public.mukixi_players z where z.wins > 0 and z.country = p.country)) from public.mukixi_players p where p.id = auth.uid()) $$;
-- Os primeiros de um ranking. Sem país é o mundo inteiro; com dias, só conta o que se fez nesse tempo.
create or replace function public.mukixi_ranking(p_board text default 'geral', p_country text default null, p_mission text default null, p_days int default null, p_limit int default 50)
returns table (place bigint, name text, country text, value bigint, level int, badges jsonb, me boolean) language plpgsql stable security definer set search_path = '' as $$
declare n int := least(100, greatest(1, coalesce(p_limit, 50))); since timestamptz := case when p_days is null then '-infinity'::timestamptz else now() - make_interval(days => least(366, greatest(1, p_days))) end;
begin
  if p_board not in ('geral', 'estrategia', 'abates', 'tempo', 'calado', 'rasto', 'visao', 'inteligencia') then return; end if;
  return query
  with v as (
    select p.id, p.name as nm, p.country as ct, p.points as pt, null::int as lv, case p_board when 'geral' then p.points when 'estrategia' then p.strategy when 'abates' then p.prey when 'calado' then p.silent when 'rasto' then p.shadow when 'visao' then p.vision else p.wits end::bigint as val
      from public.mukixi_players p where p_days is null and p_board <> 'tempo' and p.wins > 0 and (p_country is null or p.country = p_country)
    union all
    select p.id, p.name, p.country, p.points, null::int, sum(q.val)::bigint from public.mukixi_players p join (
        select r.player, r.mission, case when p_board = 'abates' then sum((r.score ->> 'prey')::int) when p_board = 'calado' then count(*) filter (where (r.facts ->> 'shots')::int = 0) when p_board = 'geral' then max((r.score ->> 'points')::int)
          else max((r.score ->> case p_board when 'estrategia' then 'strategy' when 'rasto' then 'shadow' when 'visao' then 'vision' else 'wits' end)::int * (array[7, 10, 14])[r.level] / 10) end as val
        from public.mukixi_runs r where r.won and r.ended >= since group by r.player, r.mission) q on q.player = p.id
      where p_days is not null and p_board <> 'tempo' and (p_country is null or p.country = p_country) group by p.id
    union all
    select p.id, p.name, p.country, p.points, q.lv, q.s from public.mukixi_players p join (
        select distinct on (r.player) r.player, r.seconds::bigint as s, r.level::int as lv from public.mukixi_runs r where r.won and r.rewinds = 0 and r.mission = coalesce(p_mission, 'luanda') and r.ended >= since order by r.player, r.seconds, r.level desc) q on q.player = p.id
      where p_board = 'tempo' and (p_country is null or p.country = p_country)),
  o as (select row_number() over (order by case when p_board = 'tempo' then v.val end, v.val desc, v.pt desc, v.nm) as pl, v.* from v where v.val > 0)
  select o.pl, o.nm, o.ct, o.val, o.lv, (select coalesce(jsonb_object_agg(b.badge, b.tier), '{}'::jsonb) from public.mukixi_badges b where b.player = o.id), coalesce(o.id = auth.uid(), false)
  from o where o.pl <= n or o.id = auth.uid() order by o.pl;
end $$;
-- Países com jogadores, para escolher de qual se quer ver o ranking.
create or replace function public.mukixi_countries() returns table (country text, players bigint) language sql stable security definer set search_path = '' as $$
  select p.country, count(*) from public.mukixi_players p where p.wins > 0 and p.country <> 'ZZ' group by 1 order by 2 desc, 1 limit 80 $$;
-- Sair do ranking: apaga o nome, as partidas e as badges de quem pede.
create or replace function public.mukixi_leave() returns void language sql security definer set search_path = '' as $$ delete from public.mukixi_players where id = auth.uid() $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as nm from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'mukixi\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nm in ('mukixi_ranking', 'mukixi_countries') then execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.nm in ('mukixi_join', 'mukixi_me', 'mukixi_start', 'mukixi_mark', 'mukixi_finish', 'mukixi_leave') then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
