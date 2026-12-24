/**
 * Accounts and the ranking. The game talks to the database only through the functions of supabase/mukixi.sql: it asks for a run, says when
 * something has been done, and tells in the end what happened. The reckoning is done over there. Without a connection, or without an
 * account, everything in the game goes on as before; only the ranking stands still.
 */
import type { Facts, Score } from './skills';

const HOME = 'https://ohrzahtzcjpezmmchwwo.supabase.co';
/** Public by design: it opens nothing that the database does not give to everybody. */
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ocnphaHR6Y2pwZXptbWNod3dvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzIyMjMsImV4cCI6MjExMDI0ODIyM30.eby9mzM1kRDuZ2_vyS1i-1UBZ_xxmwBbIBM7gMipAio';
const URL_ = (import.meta.env.DEV && new URLSearchParams(location.search).get('bd')) || HOME;
const SEAT = 'mukixi.conta', LATE = 'mukixi.porenviar';

interface Session { access: string; refresh: string; until: number; id: string; email: string; guest: boolean }
export interface Row { place: number; name: string; country: string; value: number; level: number | null; badges: Record<string, number>; me: boolean }
export interface Place { value: number; home: number | null; world: number | null }
export interface Me { name: string; country: string; points: number; wins: number; players: number; counts: Record<string, number | string[]>; badges: Record<string, number>; places: Record<string, Place>; times: Record<string, { seconds: number; home: number; world: number }> }
export interface Verdict { score: Score; badges: { id: string; tier: number }[]; before?: Record<string, Place>; after?: Record<string, Place> }

/** What can go wrong, in words for whoever plays. */
const SAID: Record<string, string> = {
  nome_ocupado: 'Já há um mano com esse nome. Escolhe outro.', nome_mau: 'O nome tem de ter entre 2 e 18 letras ou números.', sem_conta: 'Entra na tua conta primeiro.', devagar: 'Começaste demasiadas partidas numa hora. Descansa um bocado.',
  invalid_credentials: 'O email ou a palavra-passe não estão certos.', user_already_exists: 'Já há uma conta com esse email. Entra com ela.', email_exists: 'Já há uma conta com esse email. Entra com ela.', weak_password: 'Essa palavra-passe é fraca. Usa pelo menos 6 letras e números.',
  validation_failed: 'Esse email não está bem escrito.', email_address_invalid: 'Esse email não está bem escrito.', over_request_rate_limit: 'Tentaste muitas vezes seguidas. Espera um minuto.', over_email_send_rate_limit: 'Tentaste muitas vezes seguidas. Espera uns minutos.', same_password: 'Escolhe uma palavra-passe diferente.',
  sem_partida: 'Esta partida começou noutra conta, por isso não conta para esta.', ja_contou: 'Esta partida já tinha contado para o ranking.',
  closed: 'O ranking ainda não está aberto. O jogo continua na mesma, e as badges contam neste computador.', offline: 'Não há ligação. Vê se tens internet e tenta outra vez.',
  longe: 'Desta página o jogo não chega ao ranking. Abre-o no endereço público para entrares nele.',
};
export class Trouble extends Error { code: string; constructor(code: string) { super(SAID[code] ?? 'Não deu. Tenta outra vez daqui a bocado.'); this.code = code; } }

let seat: Session | null = null;
try { seat = JSON.parse(localStorage.getItem(SEAT) || 'null'); } catch { /* nobody then */ }
const sit = (s: Session | null) => { seat = s; try { if (s) localStorage.setItem(SEAT, JSON.stringify(s)); else localStorage.removeItem(SEAT); } catch { /* until the page is closed */ } };
export const account = () => seat && { email: seat.email, guest: seat.guest };

async function ask(path: string, body: unknown, method = 'POST', token = KEY): Promise<unknown> {
  let r: Response;
  try { r = await fetch(URL_ + path, { method, headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), keepalive: path.includes('mukixi_finish') }); } catch { throw new Trouble(navigator.onLine && self !== top ? 'longe' : 'offline'); } // inside another page, that page decides what may be reached
  const t = await r.text();
  let d: Record<string, unknown> | null = null;
  try { d = t ? JSON.parse(t) : null; } catch { /* not for us */ }
  if (r.ok) return d;
  // a function that is not there means that nobody has run the script of the database yet
  throw new Trouble(d?.code === 'PGRST202' || (r.status === 404 && path.includes('/rpc/')) ? 'closed' : r.status === 429 ? 'over_request_rate_limit' : String(d?.code === 'P0001' ? d.message : d?.error_code ?? d?.message ?? r.status));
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
const call = async <T>(fn: string, args: object = {}) => ask('/rest/v1/rpc/' + fn, args, 'POST', await key()) as Promise<T>;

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
export async function join(name: string) { mine = await call<Me>('mukixi_join', { p_name: name, p_guess: guess }); return mine; }
export async function away() { const t = seat && !seat.guest ? seat.access : ''; sit(null); mine = null; if (t) await ask('/auth/v1/logout?scope=local', undefined, 'POST', t).catch(() => undefined); }
export async function vanish() { await call('mukixi_leave'); await away(); }
/** Sends a letter with a way back in. */
export async function forgot(email: string) { await ask(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`, { email: email.trim() }); }
/** Whoever comes back by that letter is let in, and has to choose a new password. */
export const returned = (() => {
  const q = new URLSearchParams(location.hash.slice(1)), t = q.get('access_token');
  if (!t || q.get('type') !== 'recovery') return false;
  history.replaceState(null, '', location.pathname + location.search);
  try { const who = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); sit({ access: t, refresh: q.get('refresh_token') ?? '', until: Date.now() + (Number(q.get('expires_in')) - 60) * 1000, id: who.sub, email: who.email ?? '', guest: false }); return true; } catch { return false; }
})();
export async function repass(pass: string) { await ask('/auth/v1/user', { password: pass }, 'PUT', await key()); return me(); }
let mine: Me | null = null;
/** What is known about oneself, without asking again. */
export const known = () => (seat ? mine : null);
export async function me() { mine = seat ? await call<Me | null>('mukixi_me') : null; return mine; }

// ---- the lists, which are not asked for again within half a minute
const kept = new Map<string, { t: number; d: Promise<unknown> }>();
function once<T>(k: string, f: () => Promise<T>) { const h = kept.get(k); if (h && Date.now() - h.t < 3e4) return h.d as Promise<T>; const d = f(); kept.set(k, { t: Date.now(), d }); d.catch(() => kept.delete(k)); return d; }
export const ranking = (board: string, o: { country?: string; mission?: string; days?: number }) => once(JSON.stringify([board, o, seat?.id]), () => call<Row[]>('mukixi_ranking', { p_board: board, p_country: o.country ?? null, p_mission: o.mission ?? null, p_days: o.days ?? null, p_limit: 50 }));
export const countries = () => once('paises', () => call<{ country: string; players: number }[]>('mukixi_countries'));

// ---- a run
/** Asks for a run. Nothing comes back when nobody is signed in or there is no connection, and then it does not count. */
export async function start(mission: string, level: number) { if (!seat) return ''; try { return await call<string>('mukixi_start', { p_mission: mission, p_level: level, p_guess: guess }); } catch { return ''; } }
export function mark(run: string, seconds: number) { if (run && seat) void call('mukixi_mark', { p_run: run, p_seconds: Math.floor(seconds) }).catch(() => undefined); }
interface Owed { id: string; run: string; facts: Facts }
const owed = (): Owed[] => { try { return JSON.parse(localStorage.getItem(LATE) || '[]'); } catch { return []; } };
const owe = (l: Owed[]) => { try { localStorage.setItem(LATE, JSON.stringify(l.slice(-20))); } catch { /* then it is lost */ } };
/** Hands in what happened. What cannot be sent now is sent the next time the game is opened. */
export async function finish(run: string, facts: Facts): Promise<Verdict> {
  if (!run || !seat) throw new Trouble('sem_conta');
  try { const v = await call<Verdict>('mukixi_finish', { p_run: run, p_facts: facts }); kept.clear(); void me().catch(() => undefined); return v; } catch (e) { if (e instanceof Trouble && e.code === 'offline') owe([...owed(), { id: seat.id, run, facts }]); throw e; }
}
export async function settle() {
  const l = owed().filter((q) => q.id === seat?.id);
  if (!l.length) return;
  owe(owed().filter((q) => q.id !== seat?.id));
  for (const q of l) await finish(q.run, q.facts).catch(() => undefined);
}
