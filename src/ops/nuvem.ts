/**
 * The game that was put aside, on every computer of the same account. What is here and what is there are put together, and nobody's work is
 * thrown away: a record that has been deleted on one side stays deleted, everything else adds up. Settings stay where they are.
 */
import * as cloud from './cloud';
import type { Save, Slot } from './menu';

const NOTE = 'palanca.nuvem', MAX = 190_000;
interface Note { id: string; version: number; ats: number[]; sum: string }
type Part = Pick<Save, 'slots' | 'tally' | 'counts' | 'trails' | 'best' | 'heard' | 'films' | 'climbed'>;
const note = (): Note | null => { try { return JSON.parse(localStorage.getItem(NOTE) || 'null'); } catch { return null; } };
const write = (n: Note) => { try { localStorage.setItem(NOTE, JSON.stringify(n)); } catch { /* the next time then */ } };
const part = (s: Save): Part => ({ slots: s.slots, tally: s.tally, counts: s.counts, trails: s.trails, best: s.best, heard: s.heard, films: s.films, climbed: s.climbed });
/** A short number for a long text, to see whether anything has changed. */
const sum = (t: string) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) | 0; return t.length + ':' + h; };
const small = (p: Part): [Part, string] => { let q = p, t = JSON.stringify(p); while (new Blob([t]).size > MAX && q.slots.length) { q = { ...q, slots: q.slots.slice(0, -1) }; t = JSON.stringify(q); } return [q, t]; };
const rec = <T>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, T> : {});
const all = <T>(...l: unknown[]): T[] => [...new Set(l.flatMap((x) => (Array.isArray(x) ? x : [])))] as T[];

/** Puts what comes from there into what is here. `known` is what both sides had the last time. */
export function merge(s: Save, far: Partial<Part>, known: number[]) {
  const was = new Set(known), here = new Set(s.slots.map((q) => q.at)), there = (Array.isArray(far.slots) ? far.slots : []).filter((q): q is Slot => !!q?.keep?.id && Number.isFinite(q.at)), far_ = new Set(there.map((q) => q.at));
  const slots = [...s.slots.filter((q) => far_.has(q.at) || !was.has(q.at)), ...there.filter((q) => !here.has(q.at) && !was.has(q.at))].sort((a, b) => b.at - a.at), auto = new Set<string>();
  // one automatic record for each mission, the latest; and twelve of his own
  let own = 0;
  s.slots = slots.filter((q) => (q.auto ? !auto.has(q.keep.id) && !!auto.add(q.keep.id) : ++own <= 12));
  for (const [k, v] of Object.entries(rec<number>(far.tally))) if (k in s.tally && Number.isFinite(v)) s.tally[k as keyof Save['tally']] = Math.max(s.tally[k as keyof Save['tally']], v);
  const C = s.counts as Record<string, number | string[] | undefined>;
  for (const [k, v] of Object.entries(rec<number | string[]>(far.counts))) { const a = C[k]; C[k] = Array.isArray(v) ? all<string>(a, v) : Math.max(Number(a) || 0, Number(v) || 0); }
  for (const [k, v] of Object.entries(rec<Save['trails'][string]>(far.trails))) { const a = s.trails[k]; s.trails[k] = a ? { s: Math.max(a.s, v.s), r: Math.max(a.r, v.r), over: a.over || v.over } : v; }
  for (const [k, v] of Object.entries(rec<Save['best'][string]>(far.best))) { const a = s.best[k]; if (v && (!a || v.stars > a.stars || (v.stars === a.stars && v.time < a.time))) s.best[k] = v; }
  s.heard = all(s.heard, far.heard); s.films = all(s.films, far.films); s.climbed ||= !!far.climbed;
}

let busy = false, timer = 0, on: { save: Save; keep: () => void } | null = null;
const ready = () => { const a = cloud.account(); return !!a && !a.guest && !!on; };
/** Brings both sides together. Says whether anything new has come. */
let run: Promise<boolean> = Promise.resolve(false);
export function sync(leaving = false): Promise<boolean> { return ready() && !busy ? (run = both(leaving)) : Promise.resolve(false); }
/** Before he leaves his account: what is on its way gets there, and so does the rest. Nobody is kept waiting for long. */
export const last = () => Promise.race([run.then(() => sync()), new Promise<boolean>((r) => { setTimeout(r, 4000, false); })]);
async function both(leaving: boolean): Promise<boolean> {
  busy = true;
  try {
    const id = cloud.account()!.email, { save, keep } = on!;
    let n = note(), fresh = false; if (n?.id !== id) n = null;
    let [p, t] = small(part(save));
    if (n && n.sum === sum(t)) return false;
    for (let i = 0; i < 3; i++) {
      if (!n || i) {
        const far = await cloud.fetchSave(), before = JSON.stringify(part(save));
        if (far.body) merge(save, far.body as Partial<Part>, n?.ats ?? []);
        if (JSON.stringify(part(save)) !== before) { fresh = true; keep(); }
        n = { id, version: far.version, ats: n?.ats ?? [], sum: '' }; [p, t] = small(part(save));
      }
      try { const { version } = await cloud.putSave(n.version, p, leaving); write({ id, version, ats: p.slots.map((q) => q.at), sum: sum(t) }); return fresh; } catch (e) { if ((e as cloud.Trouble).code !== 'conflito') throw e; }
    }
    return fresh;
  } catch { return false; /* the game is kept here in any case */ } finally { busy = false; }
}
/** Looks once whether another computer has been further, and from then on hands in whatever has been written down, at most every other minute. */
export function follow(save: Save, keep: () => void, news: () => void) {
  on = { save, keep };
  const first = () => { const n = note(); if (!ready()) return; if (n) write({ ...n, sum: '' }); void look().then((x) => { if (x) news(); }); };
  addEventListener('palanca:conta', first); first();
  addEventListener('palanca:guardou', () => { if (!timer && ready()) timer = window.setTimeout(() => { timer = 0; void sync(); }, 12e4); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { clearTimeout(timer); timer = 0; void sync(true); } });
}
/** The same, but asks first. */
async function look() {
  if (busy) return false;
  const n = note(), id = cloud.account()?.email;
  if (n && n.id === id) { try { const far = await cloud.fetchSave(); if (far.version !== n.version && far.body) { const before = JSON.stringify(part(on!.save)); merge(on!.save, far.body as Partial<Part>, n.ats); write({ ...n, version: far.version, ats: (far.body.slots as Slot[] ?? []).map((q) => q.at), sum: '' }); if (JSON.stringify(part(on!.save)) !== before) { on!.keep(); void sync(); return true; } } } catch { return false; } }
  return sync();
}
