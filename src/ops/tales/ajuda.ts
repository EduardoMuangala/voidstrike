import type { Guard, Stop } from '../guard';
import type { Mission } from '../mission';

/** What the stories of the season share. */
export const f = (x: number, z: number, o: Partial<Stop> = {}): Stop => ({ x, z, ...o });
export const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;
export const man = (m: Mission, id: string) => m.s.guards.find((g) => g.id === id);
/** Asleep, gone, or not there at all. */
export const out = (m: Mission, id: string) => { const g = man(m, id); return !g || g.away || !g.alive; };
export const plan = (m: Mission, id: string) => m.done.has('plano:' + id);
/** The guard who is closest to the player and still on his feet. */
export const nearest = (m: Mission) => {
  const l = m.s.guards.filter((g) => g.role === 'guard' && !g.away && !g.hidden), { level, player } = m.s, d = (g: Guard) => Math.hypot(g.pos.x - player.pos.x, g.pos.z - player.pos.z);
  // one who already sleeps and still has his clothes on comes first
  const out = l.filter((g) => !g.alive && !g.stripped && d(g) < 30).sort((a, b) => d(a) - d(b))[0];
  if (out) return out.id;
  // then whoever stands on the ground with nobody else around: not the man on the tower, and not one of three
  const cost = (g: Guard) => d(g) + 14 * l.filter((q) => q !== g && q.alive && q.pos.distanceTo(g.pos) < 9).length;
  return l.filter((g) => g.alive && g.pos.y - level.ground(g.pos.x, g.pos.z) < 1).sort((a, b) => cost(a) - cost(b))[0]?.id;
};
export const noted = (m: Mission, t: string) => m.notes.some((n) => n.title === t);
export const lot = (m: Mission) => Number(m.s.secret.vez ?? 0);
/** Those of the other side who are still on their feet leave by the nearest of these ways. */
export function scatter(m: Mission, ids: string[], ways: [number, number][], text = 'Os outros largaram tudo e bazaram, cada um para seu lado.') {
  m.flag('preso');
  for (const id of ids) {
    const g = man(m, id);
    if (!g?.alive || g.away) continue;
    const to = [...ways].sort((a, b) => Math.hypot(a[0] - g.pos.x, a[1] - g.pos.z) - Math.hypot(b[0] - g.pos.x, b[1] - g.pos.z))[0];
    g.relax(); g.reroute([f(...to)]);
    m.later(11, () => { if (g.alive && !m.over) g.enter(false, m.s.level); });
  }
  if (text) m.note(text, 5);
}

/** Somebody who has to get from here to there past those who are looking for him. */
export interface Convoy { who: string; /** Where he comes down first, if he was somewhere high up. */ from?: [number, number]; path: [number, number][]; foes: string[]; /** Where he goes back to when he has been seen. */ back: [number, number]; near?: number; seen: string; /** Seconds that are lost with it. */ cost?: number; safe: (m: Mission) => void }
/** He sets off. */
const stood = new WeakMap<Guard, { x: number; z: number; t: number }>();
export function send(m: Mission, c: Convoy) { const g = man(m, c.who); if (!g) return; if (c.from && g.pos.y > 1.5) g.place(m.s.level, [f(...c.from)]); stood.delete(g); m.flag('anda:' + c.who); g.reroute(c.path.map((p, i) => f(p[0], p[1], { wait: i === c.path.length - 1 ? 9999 : 0.3, tag: i === c.path.length - 1 ? 'fim' : undefined }))); }
/** Does this one see that one? */
export const sees = (m: Mission, q: Guard, g: Guard, near: number) => {
  const x = g.pos.x - q.pos.x, z = g.pos.z - q.pos.z, l = Math.hypot(x, z);
  return q.alive && !q.away && !q.hidden && !q.rushing && l < near && (l < 1.6 || (x * Math.sin(q.yaw) + z * Math.cos(q.yaw)) / l > 0.25) && m.s.level.clear(q.head, g.head);
};
/** Looked at several times a second while he is on his way. */
export function follow(m: Mission, c: Convoy) {
  if (!m.done.has('anda:' + c.who)) return;
  const g = man(m, c.who);
  if (!g) return;
  if (g.there && g.stop.tag === 'fim') { m.done.delete('anda:' + c.who); c.safe(m); return; }
  // whoever was frightened on the way, or got stuck, waits to be told again
  const s = stood.get(g);
  if (!s || m.story.talking || Math.hypot(s.x - g.pos.x, s.z - g.pos.z) > 0.4) stood.set(g, { x: g.pos.x, z: g.pos.z, t: m.time });
  else if (m.time - s.t > 7) { stood.delete(g); m.done.delete('anda:' + c.who); return; }
  for (const id of c.foes) {
    const q = man(m, id);
    if (!q || !sees(m, q, g, c.near ?? 9)) continue;
    m.done.delete('anda:' + c.who);
    g.reroute([f(c.back[0], c.back[1], { wait: 9999 })]);
    m.time += c.cost ?? 150;
    if (q.calm) q.hear(g.pos.clone(), false, m.world);
    m.note(c.seen, 7);
    return;
  }
}
/** Those of these people who have not told him yet what they know: whom, and which flags that sets. */
export const left = (m: Mission, ...l: [string, ...string[]][]) => { const q = l.filter(([, ...f]) => !f.some((x) => m.done.has(x))).map(([id]) => id); return q.length ? q : [l[0][0]]; };
