/** The ranking, the account and the badges, as the menu shows them. */
import * as cloud from './cloud';
import * as nuvem from './nuvem';
import { MISSIONS } from './missions';
import { BADGES, BOARDS, TIERS, many, tier, type Badge, type Board, type Counts, type Icon, type Score } from './skills';

/** Small pictures for skills and badges, all on 24 by 24. */
const SIGNS: Record<Icon, string> = {
  plan: 'M4 3h7v3H9v4.600l3 2.600 3-2.600V6h-2V3h7v3h-2v6l-4.500 3.900V21h-3v-5.100L6 12V6H4z', shadow: 'M14.500 2.500a9.700 9.700 0 1 0 7 15A9 9 0 0 1 14.500 2.500z',
  step: 'M8 2.500c2.300 0 3.700 2.100 3.700 5.300S10.600 13 8.300 13 4.800 11 4.800 7.800 5.800 2.500 8 2.500zm.3 12c1.700 0 2.800 1.100 2.800 2.900s-1.100 3.100-2.800 3.100-2.700-1.300-2.700-3.200 1-2.800 2.700-2.800zM16.900 6c2.100 0 3.100 2 3.100 5s-1.200 4.600-3.200 4.600-3.400-1.600-3.400-4.700S14.800 6 16.900 6zm.1 11c1.600 0 2.500 1 2.500 2.500S18.500 22 17 22s-2.600-1-2.600-2.500S15.400 17 17 17z',
  hush: 'M9 9.500C9 6.500 10.400 3.700 12 2c1.600 1.700 3 4.500 3 7.500v1.600L20.900 17l-1.500 1.500L4 3.100 5.500 1.600 9 5.100zM9 11.200l6 6V17H9zM8.500 18.500h7V22h-7z', bolt: 'M13.700 1.800 4.800 13.600h5.600L8.900 22.200l9.800-12.600h-6z',
  slip: 'M12 2.600 22.600 21H1.400zM10.800 9v6h2.400V9zm0 7.300v2.400h2.400v-2.400z', skull: 'M5.500 10.500V8a1.800 1.800 0 0 1 3.400-.8V6.500a1.800 1.800 0 0 1 3.600 0V7a1.800 1.800 0 0 1 3.500.7v.4a1.700 1.700 0 0 1 3.300.5v6c0 4.100-2.700 6.900-6.900 6.900S5.600 18.700 5.600 15v-1.200l-1-.9a1.700 1.700 0 0 1 .9-2.400z',
  hand: 'M7.200 12.200V6.100a1.500 1.500 0 0 1 3 0V4a1.500 1.500 0 0 1 3 0v1.200a1.500 1.500 0 0 1 3 0v2.300a1.500 1.500 0 0 1 3 0v7.200c0 4.300-2.800 7.300-6.900 7.300-3.100 0-4.800-1.400-6.200-4.200L3.700 13a1.500 1.500 0 0 1 2.600-1.600z', eye: 'M12 4.800c5.100 0 8.900 3.800 10.200 7.200-1.300 3.400-5.100 7.200-10.200 7.200S3.100 15.400 1.800 12C3.100 8.600 6.900 4.800 12 4.800zm0 3a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400zm0 2.400a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z',
  mind: 'M6.800 10V7.400a5.200 5.200 0 0 1 10.400 0V10h.6a1.500 1.500 0 0 1 1.500 1.500v8.200a1.500 1.500 0 0 1-1.500 1.500H6.200a1.500 1.500 0 0 1-1.500-1.500v-8.200A1.500 1.500 0 0 1 6.200 10zm2.600 0h5.200V7.400a2.600 2.600 0 0 0-5.200 0zm2.600 2.900a1.800 1.800 0 0 0-1.100 3.200v2.300h2.200v-2.300a1.800 1.800 0 0 0-1.100-3.200z', cloth: 'M8.300 2.800 12 5l3.700-2.200L21.600 6.500l-2.400 4.900-1.900-1V21.200H6.700V10.400l-1.900 1L2.400 6.500z',
  coin: 'M12 1.800a10.200 10.200 0 1 0 0 20.400 10.200 10.200 0 0 0 0-20.400zM8.600 6.800H11v3.900l3.400-3.900h2.900l-4 4.500 4.300 5.900h-3L11 12.400v4.800H8.600z', crate: 'M12 2.500 21.400 7v10L12 21.500 2.600 17V7zM12 5 6.800 7.500 12 10l5.200-2.500zM5 9.200v6.300l5.800 2.800V12zm14 0L13.200 12v6.300l5.800-2.800z',
  flame: 'M12.700 1.700c.6 3.800 5.900 6.100 5.900 11.700a6.600 6.600 0 0 1-13.200 0c0-2.700 1.300-4.400 2.500-5.700.2 1.700 1 2.500 1.900 2.900-.4-3.200.6-6.400 2.900-8.900z', map: 'M12 1.700a7.400 7.400 0 0 1 7.400 7.400c0 5-4.800 10.200-7.400 13.300-2.600-3.100-7.400-8.300-7.400-13.300A7.400 7.400 0 0 1 12 1.700zm0 4.500a2.900 2.900 0 1 0 0 5.800 2.900 2.900 0 0 0 0-5.800z',
  star: 'M12 2 14.900 8.500l7 .8-5.200 4.700 1.500 6.900-6.200-3.500-6.200 3.500 1.500-6.900L2.100 9.300l7-.8z', alone: 'M12 2.500a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600zm0 10c4.800 0 8 2.700 8 7v2H4v-2c0-4.300 3.200-7 8-7z', road: 'M8.800 2.500h6.400L20.500 21.500h-6.700l-.4-4h-2.800l-.4 4H3.500zM11.400 5l-.3 3h1.800l-.3-3zm-.5 5.300-.4 4.400h3l-.4-4.400z',
  aim: 'M10.900 1.500h2.200v3.200a7.400 7.400 0 0 1 6.200 6.200h3.200v2.200h-3.200a7.400 7.400 0 0 1-6.200 6.200v3.200h-2.200v-3.200a7.400 7.400 0 0 1-6.200-6.200H1.500v-2.200h3.200a7.400 7.400 0 0 1 6.200-6.200zM12 6.900a5.100 5.100 0 1 0 0 10.200 5.100 5.100 0 0 0 0-10.200zm0 3.200a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z',
  word: 'M12 1.500l2.800 2.100 3.500-.2.900 3.400 2.900 1.900-1.200 3.300 1.200 3.300-2.900 1.900-.9 3.400-3.500-.2L12 22.500l-2.800-2.100-3.500.2-.9-3.400-2.900-1.900 1.200-3.300-1.200-3.300 2.900-1.900.9-3.400 3.500.2zm-1.300 14.300 6.100-6.100-1.700-1.700-4.400 4.400-1.900-1.900-1.700 1.700z',
};
export const sign = (k: Icon) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SIGNS[k]}"/></svg>`;
const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LEVEL = ['', 'normal', 'normal', 'difícil'];

/** One badge: a coin in the metal of its step, or empty glass. */
export const coin = (id: string, t: number, big = false) => { const b = BADGES.find((q) => q.id === id); return b ? `<i class="coin t${t}${big ? ' big' : ''}" title="${b.name}${t ? `, ${TIERS[t - 1].toLowerCase()}` : ''}">${sign(b.icon)}</i>` : ''; };
const words = (b: Badge, n: number) => { const t = b.what.replace('{n}', num(n)); return n === 1 ? t.replace('1 missões diferentes', 'uma missão').replace('1 missões', 'uma missão').replace('1 vezes', 'uma vez').replace('1 mambos parecerem acidentes', 'um mambo parecer um acidente') : t; };
/** All badges with how far each of them is from its next step. */
export function shelf(c: Counts): HTMLElement {
  return h(`<ul class="badges">${BADGES.map((b) => {
    const t = tier(c, b), n = many(c, b), next = b.at[Math.min(3, t)], k = Math.min(1, n / next);
    return `<li class="t${t}">${coin(b.id, t, true)}<div><b>${b.name}</b><small>${t === 4 ? 'Mais alto não há.' : `${words(b, next)}.`}</small><span class="gauge" style="--k:${k.toFixed(3)}"></span><em>${t ? TIERS[t - 1] : 'Por ganhar'}<span>${num(Math.min(n, next))} de ${num(next)}</span></em></div></li>`;
  }).join('')}</ul>`);
}

/** What the menu gives this part of itself to work with. */
export interface Host { /** Is it the door, before anything else? */ door: boolean; open(page: 'inicio' | 'conta' | 'ranking' | 'perfil'): void; button(t: string, kind: 'go' | 'ghost' | 'link', run: () => void, icon?: 'play' | 'door'): HTMLButtonElement; name: string; rename(n: string): void }
const seg = <T extends string>(name: string, items: [T, string][], now: T, pick: (v: T) => void) => {
  const e = h(`<div class="seg" role="radiogroup" aria-label="${name}">${items.map(([v, t]) => `<label><input type="radio" name="${name}" value="${esc(v)}"${v === now ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`);
  e.onchange = () => pick((e.querySelector('input:checked') as HTMLInputElement).value as T);
  return e;
};
const view = { board: 'geral', wide: false, week: false, mission: MISSIONS[0].id, country: '' };
const best = (b: Record<string, number>) => Object.entries(b).sort((a, c) => c[1] - a[1]).slice(0, 5).map(([id, t]) => coin(id, t)).join('');
/** Beyond the thousandth nobody counts any more. */
const place = (n: number | null | undefined) => (n ? (n > 1000 ? '+1 000.º' : `${num(n)}.º`) : '–');

export function ranking(host: Host): HTMLElement[] {
  const home = () => view.country || cloud.known()?.country || cloud.guess || 'AO';
  const bar = h('<div class="rankbar"></div>'), boards = h('<div class="boards" role="radiogroup" aria-label="Rankings"></div>'), what = h('<p class="lead"></p>'), extra = h('<div class="which"></div>'), list = h('<div class="table" aria-live="polite"></div>'), side = h('<aside></aside>');
  let turn = 0;
  const board = () => BOARDS.find((b) => b.id === view.board)!;
  const value = (b: Board, r: cloud.Row) => (b.id === 'tempo' ? clock(Number(r.value)) : num(Number(r.value)));
  const row = (b: Board, r: cloud.Row) => h(`<li class="${r.me ? 'me' : ''}"><b class="n">${num(r.place)}</b><span class="who_"><b>${esc(r.name)}</b><small>${cloud.land(r.country)}${r.level ? `, no ${LEVEL[r.level]}` : ''}</small></span><span class="coins">${best(r.badges)}</span><b class="v">${value(b, r)}<small>${b.unit}</small></b></li>`);
  const draw = async () => {
    const b = board(), t = ++turn;
    what.textContent = b.id === 'geral' && view.week ? 'O melhor de cada missão nos últimos sete dias.' : b.what;
    extra.replaceChildren(...(b.id === 'tempo' ? [seg('missao', MISSIONS.map((m) => [m.id, m.title] as [string, string]), view.mission, (v) => { view.mission = v; void draw(); })] : []));
    list.replaceChildren(h('<ol class="rows wait"><li></li><li></li><li></li><li></li><li></li></ol>'));
    try {
      const l = await cloud.ranking(b.id, { country: view.wide ? undefined : home(), mission: b.id === 'tempo' ? view.mission : undefined, days: view.week ? 7 : undefined });
      if (t !== turn) return;
      const land = view.wide ? 'do mundo' : `de ${cloud.land(home())}`;
      if (!l.length) { list.replaceChildren(h(`<div class="none panel"><p><b>Ainda não há ninguém neste ranking.</b></p><p>O primeiro lugar ${land} está livre. ${cloud.account() ? 'Cumpre uma missão, e é teu.' : 'Cria a tua conta, cumpre uma missão, e é teu.'}</p></div>`)); return; }
      const top = l.filter((r) => Number(r.place) <= 3), rest = l.filter((r) => Number(r.place) > 3), ol = h('<ol class="rows"></ol>');
      const stand = h(`<ol class="podium">${top.map((r) => `<li class="p${r.place}${r.me ? ' me' : ''}"><i class="n">${r.place}</i><b>${esc(r.name)}</b><small>${Number(r.place) === 1 ? `N.º 1 ${land}` : cloud.land(r.country)}${r.level ? `, no ${LEVEL[r.level]}` : ''}</small><strong>${value(b, r)}</strong><span class="coins">${best(r.badges)}</span></li>`).join('')}</ol>`);
      rest.forEach((r, i) => { if (i && Number(r.place) > Number(rest[i - 1].place) + 1) ol.append(h('<li class="gap" aria-hidden="true">···</li>')); ol.append(row(b, r)); });
      list.replaceChildren(stand, ...(rest.length ? [ol] : []));
    } catch (e) { if (t === turn) list.replaceChildren(h(`<div class="none panel"><p><b>${esc((e as Error).message)}</b></p></div>`)); }
  };
  const tabs = () => {
    boards.replaceChildren(...BOARDS.map((b) => { const e = h(`<button type="button" class="tab_" role="radio" aria-checked="${b.id === view.board}">${sign(b.icon)}<span>${b.name}</span></button>`) as HTMLButtonElement; e.onclick = () => { view.board = b.id; tabs(); void draw(); mine(); }; return e; }));
  };
  const tools = () => {
    const c = home();
    bar.replaceChildren(seg('onde', [['casa', cloud.land(c)], ['mundo', 'Mundo']], view.wide ? 'mundo' : 'casa', (v) => { view.wide = v === 'mundo'; void draw(); }), seg('quando', [['sempre', 'Desde sempre'], ['semana', 'Esta semana']], view.week ? 'semana' : 'sempre', (v) => { view.week = v === 'semana'; void draw(); }));
    void cloud.countries().then((l) => {
      if (l.length < 2) return;
      const s = h(`<select aria-label="Ver outro país"><option value="">Outro país</option>${l.map((q) => `<option value="${q.country}"${q.country === view.country ? ' selected' : ''}>${esc(cloud.land(q.country))} (${num(Number(q.players))})</option>`).join('')}</select>`) as HTMLSelectElement;
      s.onchange = () => { view.country = s.value; view.wide = false; tools(); void draw(); };
      bar.append(s);
    }).catch(() => undefined);
  };
  const mine = () => {
    const m = cloud.known();
    if (!m) {
      side.replaceChildren(h(`<section class="panel join"><h3>${cloud.account() ? 'Falta só o nome' : 'Entra no ranking'}</h3><p>Cada missão cumprida dá pontos e badges. O país é aquele de onde estás a jogar.</p></section>`));
      side.firstElementChild!.append(host.button(cloud.account() ? 'Escolher nome' : 'Criar conta', 'go', () => host.open('conta'), 'play'));
      return;
    }
    const firsts = BOARDS.filter((b) => m.places[b.id]?.home === 1), quick = MISSIONS.filter((q) => m.times[q.id]?.home === 1);
    side.replaceChildren(h(`<section class="panel mine"><h3>${esc(m.name)}</h3><p>${cloud.land(m.country)}. ${m.wins === 1 ? '1 missão cumprida' : `${m.wins} missões cumpridas`}.</p>
      ${firsts.length || quick.length ? `<ul class="crowns">${[...firsts.map((b) => b.name), ...quick.map((q) => `Menor tempo em ${q.title}`)].slice(0, 4).map((t) => `<li>N.º 1 de ${cloud.land(m.country)}<b>${t}</b></li>`).join('')}</ul>` : ''}
      <table><thead><tr><th></th><th>${m.country}</th><th>Mundo</th></tr></thead><tbody>${BOARDS.map((b) => { const q = b.id === 'tempo' ? m.times[view.mission] : m.places[b.id]; return `<tr class="${b.id === view.board ? 'on' : ''}"><th>${b.name}</th><td>${place(q?.home)}</td><td>${place(q?.world)}</td></tr>`; }).join('')}</tbody></table></section>`));
    side.firstElementChild!.append(host.button('A minha conta', 'link', () => host.open('conta')));
  };
  tabs(); tools(); mine(); void draw();
  if (cloud.stale()) void cloud.me().then(() => { mine(); tools(); void draw(); }).catch(() => undefined);
  const grid = h('<div class="ranks"></div>'), main = h('<div></div>');
  main.append(what, extra, list); grid.append(main, side);
  const head = h('<header class="rankhead"><h2>Ranking</h2></header>');
  head.append(bar);
  return [head, boards, grid];
}

let changed = false, /** Is he on his way in, to play? Then the hall comes next, and not the ranking. */ coming = false;
/** Who one is in the ranking: making an account, coming back to it, and leaving. */
export function account(host: Host): HTMLElement[] {
  const now = cloud.account(), m = cloud.known(), out = h('<div class="account"></div>'), tell = h('<p class="said" role="status"></p>');
  const busy = async (b: HTMLButtonElement, f: () => Promise<unknown>, then: () => void) => { b.disabled = true; tell.textContent = ''; try { await f(); then(); } catch (e) { tell.textContent = (e as Error).message; b.disabled = false; } };
  const field = (n: string, t: string, a: string) => `<label>${t}<input name="${n}" ${a}></label>`;
  const read = (f: HTMLElement, n: string) => (f.querySelector(`[name=${n}]`) as HTMLInputElement | null)?.value.trim() ?? '';
  if (host.door || (cloud.returned && !changed)) coming = true;
  const done = () => { const k = cloud.known(); if (k) host.rename(k.name); const to = coming ? 'inicio' : 'ranking'; coming = false; host.open(to); };
  if (now && cloud.returned && !changed) {
    const f = h(`<form class="panel form"><h3>Escolhe uma palavra-passe nova</h3>${field('senha', 'Palavra-passe', 'type="password" autocomplete="new-password" minlength="8" required')}</form>`) as HTMLFormElement, b = host.button('Guardar', 'go', () => f.requestSubmit(), 'play');
    f.append(b, tell); f.onsubmit = (e) => { e.preventDefault(); void busy(b, () => cloud.repass(read(f, 'senha')), () => { changed = true; if (cloud.known()) done(); else host.open('conta'); }); };
    out.append(f);
  } else if (now && !m) {
    // signed in, but not in the ranking yet, or not known here yet
    const f = h(`<form class="panel form"><h3>Que nome fica no ranking?</h3>${field('nome', 'Nome', `maxlength="18" autocomplete="nickname" value="${esc(host.name)}" required`)}</form>`) as HTMLFormElement, b = host.button('Entrar no ranking', 'go', () => f.requestSubmit(), 'play');
    f.append(b, tell); f.onsubmit = (e) => { e.preventDefault(); void busy(b, () => cloud.join(read(f, 'nome')), done); };
    void cloud.me().then((k) => { if (k && f.isConnected) host.open('conta'); }).catch(() => undefined);
    out.append(f);
  } else if (now && m) {
    const f = h(`<form class="panel form"><h3>${esc(m.name)}, de ${cloud.land(m.country)}</h3><p>${now.guest ? 'Esta conta só existe neste navegador. Junta um email para não a perderes, e para entrares noutro computador.' : `Entraste com ${esc(now.email)}. O email nunca aparece no ranking.`}</p>${field('nome', 'Nome no ranking', `maxlength="18" autocomplete="nickname" value="${esc(m.name)}" required`)}</form>`) as HTMLFormElement;
    const b = host.button('Mudar nome', 'ghost', () => f.requestSubmit()); f.append(b, tell); f.onsubmit = (e) => { e.preventDefault(); void busy(b, () => cloud.join(read(f, 'nome')), done); };
    out.append(f);
    if (now.guest) { const g = h(`<form class="panel form"><h3>Guardar a conta</h3>${field('email', 'Email', 'type="email" autocomplete="email" required')}${field('senha', 'Palavra-passe', 'type="password" autocomplete="new-password" minlength="8" required')}</form>`) as HTMLFormElement, c = host.button('Guardar', 'go', () => g.requestSubmit(), 'play'); g.append(c); g.onsubmit = (e) => { e.preventDefault(); void busy(c, () => cloud.enter(read(g, 'email'), read(g, 'senha'), m.name), done); }; out.append(g); }
    const leave = host.button('Terminar sessão', 'ghost', () => {
      // without an email there is no way back
      if (now.guest && !leave.dataset.sure) { leave.dataset.sure = '1'; leave.lastElementChild!.textContent = 'Sair e perder esta conta?'; return; }
      leave.disabled = true;
      void nuvem.last().then(() => cloud.away()).then(() => host.open('ranking'));
    }, 'door'), gone = host.button('Apagar-me do ranking', 'link', () => {
      if (!gone.dataset.sure) { gone.dataset.sure = '1'; gone.lastElementChild!.textContent = 'Apagar tudo? Não há volta a dar'; return; }
      void busy(gone, () => cloud.vanish(), () => host.open('ranking'));
    }), row = h('<div class="row"></div>');
    const take = host.button('Descarregar os meus dados', 'link', () => void busy(take, () => cloud.mineAll().then((d) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); a.href = u; a.download = 'palanca-os-meus-dados.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }), () => { take.disabled = false; }));
    row.append(leave, take, gone);
    return [h('<h2>A minha conta</h2>'), out, row];
  } else {
    let fresh = !host.door;
    const f = h('<form class="panel form"></form>') as HTMLFormElement, why = h(`<section class="panel why"><h3>O que ganhas com a conta</h3><ul>${([['star', 'O teu lugar em Angola, ou no país onde estiveres, e no mundo.'], ['plan', 'Sete rankings: estratégia, mãos limpas, menor tempo, sem rasto, visão, inteligência e o geral.'], ['word', `${BADGES.length} badges, cada uma com quatro passos, do bronze ao diamante.`], ['mind', 'Só se vê o teu nome e o país. O email fica guardado e ninguém o vê.']] as [Icon, string][]).map(([k, t]) => `<li>${sign(k)}<span>${t}</span></li>`).join('')}</ul></section>`);
    const form = () => {
      const b = host.button(fresh ? 'Criar conta' : 'Entrar', 'go', () => f.requestSubmit(), 'play');
      f.innerHTML = `${fresh ? field('nome', 'Nome no ranking', `maxlength="18" autocomplete="nickname" value="${esc(host.name)}" required`) : ''}${field('email', 'Email', 'type="email" autocomplete="email" required')}${field('senha', 'Palavra-passe', `type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" minlength="${fresh ? 8 : 6}" required`)}`;
      f.prepend(seg('conta', host.door ? [['velha', 'Entrar'], ['nova', 'Criar conta']] : [['nova', 'Criar conta'], ['velha', 'Já tenho conta']], fresh ? 'nova' : 'velha', (v) => { fresh = v === 'nova'; form(); }));
      const row = h('<div class="row"></div>'); row.append(b);
      if (!fresh) { const q = host.button('Esqueci-me da palavra-passe', 'link', () => { const n = f.querySelector('[name=email]') as HTMLInputElement; if (!n.reportValidity()) return; void busy(q, () => cloud.forgot(n.value), () => { tell.textContent = 'Se houver uma conta com esse email, vai chegar lá uma ligação para escolheres outra.'; }); }); row.append(q); }
      f.append(tell, row); tell.textContent = '';
      if (fresh) f.append(h('<p class="small">Guardamos o email, o nome, o país e os resultados. Servem só para o jogo, e apagas tudo quando quiseres, em «A minha conta».</p>'));
      f.onsubmit = (e) => { e.preventDefault(); void busy(b, () => cloud.enter(read(f, 'email'), read(f, 'senha'), fresh ? read(f, 'nome') : undefined), () => (cloud.known() ? done() : host.open('conta'))); };
    };
    form(); out.append(f, why);
    // nobody should make an account for something that is not there yet
    void cloud.countries().catch((e: cloud.Trouble) => { if (host.door) { if (['closed', 'longe', 'offline'].includes(e.code)) tell.textContent = e.message; } else if (e.code === 'closed' || e.code === 'longe') f.replaceChildren(h(`<h3>${e.code === 'closed' ? 'Ainda não abriu' : 'Aqui não dá'}</h3>`), h(`<p>${e.message}</p>`)); });
  }
  return [h(`<h2>${now ? 'A minha conta' : host.door ? 'Entra na tua conta para jogares' : 'Entra no ranking'}</h2>`), out];
}

const SKILLS: [keyof Score, string][] = [['strategy', 'Estratégia'], ['shadow', 'Sem rasto'], ['wits', 'Inteligência'], ['vision', 'Visão'], ['speed', 'Rapidez']];
/** What a mission has brought: points, new badges, and what has become of one's place. */
export function harvest(s: Score, fresh: { id: string; tier: number }[], sent: Promise<cloud.Verdict> | null, host: Host): HTMLElement {
  const e = h(`<section class="panel harvest"><div class="sum"><i class="ring" style="--k:${Math.min(1, s.points / 1400).toFixed(3)}">${num(s.points)}<small>pontos</small></i><ul>${SKILLS.map(([k, t]) => `<li><span>${t}</span><b>${s[k]}</b><span class="gauge" style="--k:${(s[k] / 100).toFixed(2)}"></span></li>`).join('')}</ul></div><div class="new"></div><p class="where" role="status"></p></section>`), show = (l: { id: string; tier: number }[]) => {
    e.querySelector('.new')!.innerHTML = l.length ? `<h3>${l.length === 1 ? 'Badge nova' : `${l.length} badges novas`}</h3><ul>${l.sort((a, b) => b.tier - a.tier).slice(0, 8).map((b) => `<li>${coin(b.id, b.tier, true)}<b>${BADGES.find((q) => q.id === b.id)?.name}</b><small>${TIERS[b.tier - 1]}</small></li>`).join('')}</ul>` : '';
  }, where = e.querySelector('.where')!;
  show(fresh);
  if (!sent) { where.textContent = cloud.account() ? 'Não havia ligação quando começaste, por isso este resultado fica só neste computador.' : 'Este resultado fica só neste computador. Para entrares no ranking, cria a tua conta antes da próxima missão.'; if (!cloud.account()) where.after(host.button('Criar conta', 'ghost', () => host.open('conta'))); return e; }
  where.textContent = 'A pôr-te no ranking…';
  sent.then((v) => {
    if (v.review) { where.textContent = 'Esta partida foi fora do normal, por isso alguém a vai ver antes de contar para o ranking.'; return; }
    show(v.badges);
    const c = cloud.known()?.country ?? cloud.guess, ups = BOARDS.flatMap((b) => { const q = v.after?.[b.id], o = v.before?.[b.id]; return b.id !== 'geral' && q?.home && (o?.home ? q.home < o.home : q.home < 11) ? [{ b, n: q.home, was: o?.home }] : []; }).sort((a, b) => a.n - b.n), g = v.after?.geral;
    where.innerHTML = `${g?.home ? `${g.home === 1 ? `És o <b>N.º 1 de ${cloud.land(c)}</b>` : `Estás em <b>${place(g.home)}</b> lugar em ${cloud.land(c)}`}, e em <b>${place(g.world)}</b> no mundo.` : ''}${ups.length ? ` ${ups.slice(0, 3).map((u) => (u.n === 1 ? `<b>N.º 1 em ${u.b.name}</b>` : `${u.b.name}: ${u.was ? `de ${place(u.was)} para ` : ''}<b>${place(u.n)}</b>`)).join('. ')}.` : ''}`;
  }, (x: cloud.Trouble) => { where.textContent = x.code === 'offline' ? 'Não há ligação. O resultado fica guardado e segue para o ranking da próxima vez que abrires o jogo.' : x.code === 'relogio' || x.code === 'incompleto' ? 'O ranking não aceitou esta partida: o tempo não bate certo com o relógio dele.' : x.message; });
  return e;
}
