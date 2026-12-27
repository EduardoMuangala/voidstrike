/**
 * Accounts and the ranking. The game talks to three doors (the Edge Functions "palanca" and "palanca-ranking"): it asks for a run, says when
 * something has been done, and tells in the end what happened. The reckoning is done over there. Without a connection, or without an
 * account, everything in the game goes on as before; only the ranking stands still.
 */
import type { Facts, Score } from './skills';

const HOME = 'https://rsembfepbmxuujziltxd.supabase.co';
/** Public by design: it opens nothing that the database does not give to everybody. */
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJzZW1iZmVwYm14dXVqemlsdHhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzNTk3NTEsImV4cCI6MjExMzkzNTc1MX0.0jaI7L5XGPfq_XVHFINOl8x9MPORygRIdqDiImTfAu8';
const URL_ = (import.meta.env.DEV && new URLSearchParams(location.search).get('bd')) || HOME;
/** What needs an account, and the lists that everybody sees. The lists go by way of our own address first: there the network keeps them. */
const DOOR = URL_ + '/functions/v1/palanca/', LISTS = URL_ + '/functions/v1/palanca-ranking/', NEAR = import.meta.env.DEV ? '' : '/listas/';
const SEAT = 'palanca.conta', LATE = 'palanca.porenviar';

interface Session { access: string; refresh: string; until: number; id: string; email: string; guest: boolean }
export interface Row { place: number; name: string; country: string; value: number; level: number | null; badges: Record<string, number>; me: boolean }
export interface Place { value: number; home: number | null; world: number | null }
export interface Me { name: string; country: string; points: number; wins: number; players: number; counts: Record<string, number | string[]>; badges: Record<string, number>; places: Record<string, Place>; times: Record<string, { seconds: number; home: number; world: number }> }
export interface Verdict { score: Score; badges: { id: string; tier: number }[]; before?: Record<string, Place>; after?: Record<string, Place>; /** Somebody has to look at it first. */ review?: boolean; /** It had been handed in already. */ again?: boolean }

/** What can go wrong, in words for whoever plays. */
const SAID: Record<string, string> = {
  nome_ocupado: 'Já há um mano com esse nome. Escolhe outro.', nome_mau: 'O nome tem de ter entre 2 e 18 letras ou números.', nome_proibido: 'Esse nome não pode ser. Escolhe outro.', suspenso: 'A tua conta está suspensa do ranking. O jogo continua na mesma.', fechado: 'O ranking está fechado por agora. O jogo continua na mesma.', ocupado: 'O ranking está cheio de gente. Tenta daqui a bocado.', precisa_email: 'Junta um email à conta para guardares o jogo na nuvem.', sem_conta: 'Entra na tua conta primeiro.', devagar: 'Pediste muita coisa de seguida. Descansa um bocado.',
  invalid_credentials: 'O email ou a palavra-passe não estão certos.', user_already_exists: 'Já há uma conta com esse email. Entra com ela.', email_exists: 'Já há uma conta com esse email. Entra com ela.', weak_password: 'Essa palavra-passe é fraca. Usa pelo menos 8 letras e números.',
  validation_failed: 'Esse email não está bem escrito.', email_address_invalid: 'Esse email não está bem escrito.', over_request_rate_limit: 'Tentaste muitas vezes seguidas. Espera um minuto.', over_email_send_rate_limit: 'Tentaste muitas vezes seguidas. Espera uns minutos.', same_password: 'Escolhe uma palavra-passe diferente.',
  sem_partida: 'Esta partida começou noutra conta, por isso não conta para esta.', ja_contou: 'Esta partida já tinha contado para o ranking.',
  closed: 'O ranking ainda não está aberto. O jogo continua na mesma, e as badges contam neste computador.', offline: 'Não há ligação. Vê se tens internet e tenta outra vez.',
  longe: 'Desta página o jogo não chega ao ranking. Abre-o no endereço público para entrares nele.',
};
export class Trouble extends Error { code: string; constructor(code: string) { super(SAID[code] ?? 'Não deu. Tenta outra vez daqui a bocado.'); this.code = code; } }

let seat: Session | null = null;
try { seat = JSON.parse(localStorage.getItem(SEAT) || 'null'); } catch { /* nobody then */ }
const sit = (s: Session | null) => { const was = seat?.id; seat = s; if (was !== s?.id) queueMicrotask(() => dispatchEvent(new Event('palanca:conta'))); try { if (s) localStorage.setItem(SEAT, JSON.stringify(s)); else localStorage.removeItem(SEAT); } catch { /* until the page is closed */ } };
export const account = () => seat && { email: seat.email, guest: seat.guest };

async function ask(path: string, body: unknown, method = 'POST', token = KEY): Promise<unknown> {
  let r: Response;
  try { r = await fetch(URL_ + path, { method, headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Trouble(navigator.onLine && self !== top ? 'longe' : 'offline'); } // inside another page, that page decides what may be reached
  const t = await r.text();
  let d: Record<string, unknown> | null = null;
  try { d = t ? JSON.parse(t) : null; } catch { /* not for us */ }
  if (r.ok) return d;
  throw new Trouble(r.status === 429 ? 'over_request_rate_limit' : String(d?.error_code ?? d?.message ?? r.status));
}
const take = (d: unknown) => { const q = d as { access_token?: string; refresh_token: string; expires_in: number; user: { id: string; email?: string; is_anonymous?: boolean } }; if (!q?.access_token) throw new Trouble('email'); sit({ access: q.access_token, refresh: q.refresh_token, until: Date.now() + (q.expires_in - 60) * 1000, id: q.user.id, email: q.user.email ?? '', guest: !!q.user.is_anonymous }); };
let renewing: Promise<void> | null = null;
/** A key that still opens; it is changed for a new one shortly before it runs out. */
async function key() {
  if (!seat) return KEY;
  if (Date.now() > seat.until) {
    renewing ??= ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: seat.refresh }).then(take, (e) => { if (e instanceof Trouble && e.code !== 'offline') { sit(null); throw new Trouble('sem_conta'); } throw e; }).finally(() => { renewing = null; });
    await renewing;
  }
  return seat!.access;
}
/** Until when there is no use in asking for something: we have been told so, and spare everybody the question. */
const rest = new Map<string, number>();
async function send<T>(path: string, init: RequestInit, what: string): Promise<T> {
  const until = Math.max(rest.get(what) ?? 0, rest.get('*') ?? 0);
  if (until > Date.now()) throw new Trouble(rest.get('*') === until ? 'closed' : 'devagar');
  let r: Response;
  try { r = await fetch(path, { ...init, signal: AbortSignal.timeout(20000) }); } catch { throw new Trouble(navigator.onLine && self !== top ? 'longe' : 'offline'); }
  const d = await r.json().catch(() => null) as { error?: string; retry?: number } | null;
  if (r.ok) return d as T;
  const code = d?.error ?? (r.status === 404 ? 'closed' : r.status >= 500 ? 'ocupado' : 'avaria');
  if (code === 'closed') rest.set('*', Date.now() + 6e5); // the doors are not there yet
  if (code === 'devagar' || code === 'fechado' || code === 'ocupado') rest.set(what, Date.now() + (d?.retry ?? (code === 'fechado' ? 120 : 5)) * 1000);
  throw new Trouble(code);
}
const call = async <T>(what: string, args: object = {}, leaving = false) => { const body = JSON.stringify(args); return send<T>(DOOR + what, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${await key()}`, 'Content-Type': 'application/json' }, body, keepalive: leaving && body.length < 6e4 }, what); };

/** The country by the clock of the computer, for when the network does not say. */
const ZONES: Record<string, string> = { 'Africa/Luanda': 'AO', 'Europe/Lisbon': 'PT', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT', 'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Manaus': 'BR', 'Africa/Maputo': 'MZ', 'Atlantic/Cape_Verde': 'CV', 'Africa/Bissau': 'GW', 'Africa/Sao_Tome': 'ST', 'Africa/Windhoek': 'NA', 'Africa/Johannesburg': 'ZA', 'Africa/Kinshasa': 'CD', 'Africa/Brazzaville': 'CG', 'Europe/Paris': 'FR', 'Europe/London': 'GB', 'Europe/Madrid': 'ES' };
export const guess = (() => { try { return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? ''; } catch { return ''; } })();
const names = (() => { try { return new Intl.DisplayNames(['pt'], { type: 'region' }); } catch { return null; } })();
export const land = (c: string) => { try { return c && c !== 'ZZ' ? names?.of(c) ?? c : 'Sem país'; } catch { return c; } };

// ---- the account
export async function enter(email: string, pass: string, name?: string) {
  const body = { email: email.trim(), password: pass };
  // the account is there already, only the name was not to be had
  if (name !== undefined && seat && !seat.guest && seat.email === body.email) return join(name);
  // who has been playing as a guest keeps what he has won
  if (name !== undefined && seat?.guest) { const u = await ask('/auth/v1/user', body, 'PUT', await key()) as { email?: string }; sit({ ...seat!, email: u.email ?? body.email, guest: false }); }
  else take(await ask(name === undefined ? '/auth/v1/token?grant_type=password' : '/auth/v1/signup', name === undefined ? body : { ...body, data: { username: name } }));
  return name === undefined ? me() : join(name);
}
/** Only a name: the account lives in this browser until an email is added to it. */
export async function visit(name: string) { if (!seat) take(await ask('/auth/v1/signup', { data: { username: name } })); return join(name); }
export async function join(name: string) { mine = await call<Me>('entrar', { name, guess }); late = false; return mine; }
export async function away() { const t = seat && !seat.guest ? seat.access : ''; sit(null); mine = null; if (t) await ask('/auth/v1/logout?scope=local', undefined, 'POST', t).catch(() => undefined); }
export async function vanish() { await call('sair'); await away(); }
/** Sends a letter with a way back in, by the address Supabase knows; from there one is taken on to /palanca. */
export async function forgot(email: string) { await ask(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + '/bodycam.html')}`, { email: email.trim() }); }
/** Whoever comes back by that letter is let in, and has to choose a new password. */
export const returned = (() => {
  const q = new URLSearchParams(location.hash.slice(1)), t = q.get('access_token');
  if (!t || q.get('type') !== 'recovery') return false;
  history.replaceState(null, '', location.pathname + location.search);
  try { const who = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); sit({ access: t, refresh: q.get('refresh_token') ?? '', until: Date.now() + (Number(q.get('expires_in')) - 60) * 1000, id: who.sub, email: who.email ?? '', guest: false }); return true; } catch { return false; }
})();
export async function repass(pass: string) { await ask('/auth/v1/user', { password: pass }, 'PUT', await key()); return me(); }
let mine: Me | null = null, late = false;
/** What is known about oneself, without asking again. */
export const known = () => (seat ? mine : null);
/** Has something changed since we asked? */
export const stale = () => !!seat && (!mine || late);
export async function me() { mine = seat ? await call<Me | null>('eu') : null; late = false; return mine; }

// ---- the lists, which are not asked for again within a minute, and never twice at the same time
const kept = new Map<string, { t: number; d: Promise<unknown> }>();
function once<T>(k: string, f: () => Promise<T>) { const h = kept.get(k); if (h && Date.now() - h.t < 6e4) return h.d as Promise<T>; const d = f(); kept.set(k, { t: Date.now(), d }); d.catch(() => kept.delete(k)); return d; }
let near = NEAR;
async function list<T>(what: string, q: Record<string, string> = {}): Promise<T> {
  const t = new URLSearchParams(Object.entries(q).sort(([a], [b]) => (a < b ? -1 : 1))).toString(), tail = what + (t ? '?' + t : '');
  if (near) try { const r = await fetch(near + tail, { signal: AbortSignal.timeout(9000) }); if (r.ok && /json/.test(r.headers.get('content-type') ?? '')) return await r.json() as T; if (r.status === 404 || r.ok) near = ''; } catch { near = ''; } // played from another address
  return send<T>(LISTS + tail, { headers: { apikey: KEY } }, 'listas');
}
/** The first fifty, the same for everybody; whoever is asking is put in here, from what he knows about himself. */
export async function ranking(board: string, o: { country?: string; mission?: string; days?: number }): Promise<Row[]> {
  const q = { board, ...(o.country ? { country: o.country } : {}), ...(o.mission ? { mission: o.mission } : {}), ...(o.days ? { days: String(o.days) } : {}) }, m = known();
  const l = (await once(JSON.stringify(q), () => list<Row[]>('ranking', q))).map((r) => ({ ...r, me: !!m && r.name === m.name }));
  if (!m || o.days || l.some((r) => r.me) || (o.country && o.country !== m.country)) return l;
  const p = board === 'tempo' ? m.times[o.mission ?? ''] : m.places[board], place = o.country ? p?.home : p?.world;
  return p && place ? [...l, { place: Math.max(place, l.length + 1), name: m.name, country: m.country, value: 'seconds' in p ? p.seconds : p.value, level: null, badges: m.badges, me: true }] : l;
}
export const countries = () => once('paises', () => list<{ country: string; players: number }[]>('paises'));

// ---- a run
/** Asks for a run. Nothing comes back when nobody is signed in or there is no connection, and then it does not count. */
export async function start(mission: string, level: number) { if (!seat) return ''; try { return (await call<{ run: string }>('comecar', { mission, level, guess })).run; } catch { return ''; } }
/** What still has to be told: the tasks done, one after the other, and what happened in the end. It outlives the page and the connection. */
interface Owed { id: string; run: string; marks: number[]; facts?: Facts; at: number }
const owed = (): Owed[] => { try { return (JSON.parse(localStorage.getItem(LATE) || '[]') as Owed[]).filter((q) => q?.run).map((q) => ({ ...q, marks: q.marks ?? [], at: q.at ?? Date.now() })); } catch { return []; } };
const owe = (l: Owed[]) => { try { localStorage.setItem(LATE, JSON.stringify(l.slice(-20))); } catch { /* then it is lost */ } };
const change = (run: string, f: (q: Owed) => Owed | null) => { const l = owed(), i = l.findIndex((q) => q.run === run), q = f(i < 0 ? { id: seat!.id, run, marks: [], at: Date.now() } : l[i]); if (i >= 0) l.splice(i, 1); if (q) l.push(q); owe(l); };
/** Worth trying again later; anything else is an answer. */
const later = (e: unknown) => !(e instanceof Trouble) || ['offline', 'longe', 'ocupado', 'devagar', 'avaria', 'fechado', 'closed'].includes(e.code);
let line: Promise<unknown> = Promise.resolve();
/** One thing after the other: the marks of a run have to get there in their order. */
const queue = <T>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => undefined); return p; };
async function tell(run: string) {
  for (let q = owed().find((o) => o.run === run); q?.marks.length; q = owed().find((o) => o.run === run)) {
    const s = q.marks[0];
    try { await call('marcar', { run, seconds: s }); } catch (e) { if (later(e)) throw e; }
    change(run, (o) => { const marks = o.marks.slice(1); return marks.length || o.facts ? { ...o, marks } : null; });
  }
}
export function mark(run: string, seconds: number) { if (!run || !seat) return; change(run, (q) => ({ ...q, marks: [...q.marks, Math.floor(seconds)].slice(-60) })); void queue(() => tell(run)).catch(() => undefined); }
/** Hands in what happened. What cannot be sent now is sent the next time the game is opened. */
export async function finish(run: string, facts: Facts): Promise<Verdict> {
  if (!run || !seat) throw new Trouble('sem_conta');
  change(run, (q) => ({ ...q, facts }));
  return queue(async () => {
    try {
      await tell(run);
      const v = await call<Verdict>('acabar', { run, facts }, true);
      change(run, () => null); kept.clear(); late = true;
      if (mine && v.after) { mine.places = v.after; mine.points = v.after.geral?.value ?? mine.points; if (!v.again) mine.wins++; }
      return v;
    } catch (e) { if (!later(e)) change(run, () => null); throw e; }
  });
}
export async function settle() { for (const q of owed()) if (q.id === seat?.id && Date.now() - q.at < 60 * 864e5) await (q.facts ? finish(q.run, q.facts) : queue(() => tell(q.run))).catch(() => undefined); }

// ---- the game that was put aside, for going on with it on another computer (nuvem.ts)
export const fetchSave = () => call<{ version: number; body: Record<string, unknown> | null }>('nuvem_ler');
export const putSave = (version: number, body: object, leaving = false) => call<{ version: number }>('nuvem_guardar', { version, body }, leaving);
/** Everything that is kept about whoever is asking. */
export const mineAll = () => call<object>('exportar');

// ---- when something breaks, we want to know what and where; never who
const told = new Set<string>();
function report(text: string, where: string) {
  const k = text + where;
  if (import.meta.env.DEV && !new URLSearchParams(location.search).has('bd') || told.size >= 5 || told.has(k) || /Script error|ResizeObserver/.test(text)) return;
  told.add(k); void fetch(DOOR + 'erro', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.slice(0, 300), where: where.split('?')[0].slice(-200), version: String(import.meta.env.VITE_VERSAO ?? ''), device: matchMedia('(pointer: coarse)').matches ? 'toque' : 'rato' }) }).catch(() => undefined);
}
addEventListener('error', (e) => { if (e.message) report(e.message, `${(e.filename ?? '').split('/').pop()}:${e.lineno}`); });
addEventListener('unhandledrejection', (e) => report(String(e.reason?.message ?? e.reason), String(e.reason?.stack ?? '').split('\n')[1]?.trim().split('/').pop() ?? ''));
