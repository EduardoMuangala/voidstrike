import type { Guard } from '../guard';
import type { Mission } from '../mission';
import { man } from './ajuda';

/**
 * Word that somebody takes to somebody else. It counts when it has been delivered, not when it has been promised: the maid goes up the
 * corridor, knocks, and is answered, and whoever sent her may go along and watch. Looked at four times a second by the part it belongs to.
 */
const DT = 0.25;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
interface Run { phase: 'wait' | 'goes' | 'knocks' | 'answered' | 'back' | 'over'; t: number; all: number }
const runs = new WeakMap<Mission, Map<string, Run>>();
const run = (m: Mission, id: string) => { let q = runs.get(m); if (!q) runs.set(m, (q = new Map())); let r = q.get(id); if (!r) q.set(id, (r = { phase: 'wait', t: 0, all: 0 })); return r; };

/** His bed, the floor beside it, and the door of his room, seen from the dressing room. */
const BED = { x: -9.6, y: 0.62, z: 21.4, yaw: Math.PI / 2 }, BESIDE: [number, number] = [-9.3, 19.6], DOOR: [number, number] = [-3.75, 21.9], POST: [number, number] = [0.1, 18.9];

/** He sleeps until he is woken, in his own bed, for all to see who get that far. */
export function asleep(m: Mission) { const g = man(m, 'sarmento'); if (!g || !g.alive || !g.away) return; g.enter(true, m.s.level); g.pos.set(BED.x, 0, BED.z); g.yaw = BED.yaw; g.lay(BED, true); }
/** Up, and about his morning. */
function up(m: Mission, g: Guard | undefined) { if (g?.alive && g.bed) { g.rise(m.s.level, ...BESIDE); g.reroute(g.stops); } }
/** The part that begins with him awake; when a game is taken up again he is in the kitchen already. */
export function awake(m: Mission, again: boolean) {
  const v = man(m, 'sarmento'), t = man(m, 'teles');
  if (again) { v?.rise(m.s.level, ...BESIDE); m.comes(['sarmento', 'teles'], true); return; }
  up(m, v);
  if (t?.away && t.alive) t.enter(true, m.s.level); else t?.settle();
  m.done.add('chegou'); m.goals(true);
}

/** The maid wakes him. */
export function wakes(m: Mission) {
  const r = run(m, 'gloria'), g = man(m, 'empregada'), v = man(m, 'sarmento'), { snd, level: l } = m.s;
  if (r.phase === 'over') return;
  const told = () => { if (!m.done.has('chamado')) m.flag('chamado'); };
  // he is past waking, or wide awake already: nobody has to knock any more
  if (!m.done.has('chamado') && v && !v.away && (!v.alive || (m.hot > 0 && !v.bed))) { told(); r.phase = 'over'; return; }
  if (!m.done.has('gloria:vai')) return;
  if (!g || !g.alive || g.away) {
    // she will not come: he wakes by himself in the end
    if (r.phase !== 'back' && (r.t += DT) > 25) { r.phase = 'over'; m.note('Ninguém foi bater à porta do VIP, mas ele acordou sozinho, e de mau humor.', 5); told(); }
    return;
  }
  if (m.story.talking) return;
  if (m.hot > 0 || !g.calm) { if (r.phase === 'goes' || r.phase === 'knocks') r.phase = 'wait'; return; }
  r.t += DT;
  if (r.phase === 'wait') {
    r.phase = 'goes'; r.t = 0;
    g.set_off([{ at: DOOR, face: -Math.PI / 2 }], 1.55);
    const t = man(m, 'teles');
    if (t?.away && t.alive) { t.enter(true, l); t.pos.set(POST[0], l.ground(...POST), POST[1]); t.set_off([{ at: POST, face: Math.PI, act: 'back' }], 1.2); }
    return;
  }
  if (r.phase === 'goes') {
    if (!g.trek) { r.phase = 'wait'; return; }
    if (!(g.trek.done && flat(g.pos, { x: DOOR[0], z: DOOR[1] }) < 1.6) && r.t < 60) return;
    r.phase = 'knocks'; r.t = 0; r.all = 0;
    snd.knock(g.head);
    return;
  }
  if (r.phase === 'knocks') {
    if (r.all === 0 && r.t > 1.1) { r.all = 1; m.aloud(g, 'Senhor Sarmento? São horas. A visita está no escritório.', true, true); }
    if (r.t > 6) { r.phase = 'answered'; r.t = 0; if (v) m.aloud(v, 'Já vou, Glória. Já vou.', true, true); if (v?.bed) v.slept = false; }
    return;
  }
  if (r.phase === 'answered') {
    if (r.t < 2.5) return;
    r.phase = 'back'; r.t = 0;
    g.settle(); g.reroute(g.stops);
    told();
    return;
  }
  // back in her kitchen she says how it went, to whoever had sent her
  if (flat(g.pos, m.where) < 5 && Math.abs(g.pos.y - m.where.y) < 1.5 && r.t > 4 && !m.s.hud.heard) { r.phase = 'over'; m.aloud(g, 'Ele está de mau humor. Hoje tudo está de mau humor. Faz o teu trabalho e não olhes para ele.', true, true); }
  else if (r.t > 90) r.phase = 'over';
}

/** The manageress really takes up the telephone. */
export function rings(m: Mission) {
  const r = run(m, 'alda'), g = man(m, 'alda');
  if (r.phase === 'over' || !m.done.has('alda:liga')) return;
  const told = () => { r.phase = 'over'; g?.settle(); if (!m.done.has('chamado')) m.flag('chamado'); };
  if (m.done.has('chamado')) { r.phase = 'over'; return; }
  if (!g || !g.alive || g.away) { if ((r.t += DT) > 20) { m.note('A Dona Alda não chegou a ligar, mas alguém da casa ligou por ela.', 5); told(); } return; }
  if (m.story.talking) return;
  if (m.hot > 0 || !g.calm) { r.phase = 'wait'; return; }
  r.t += DT;
  if (r.phase === 'wait') { r.phase = 'goes'; r.t = 0; r.all = 0; g.set_off([{ at: [g.pos.x, g.pos.z], act: 'phone', face: g.yaw }], 1); return; }
  if (r.all === 0 && r.t > 3) { r.all = 1; m.aloud(g, 'Senhor Dário? Está tudo cheio. Só falta o senhor. Pronto. Está cá em cinco minutos. Compõe essa camisa!', true, true); }
  if (r.t > 10) told();
}
