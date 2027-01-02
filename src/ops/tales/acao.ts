import * as THREE from 'three';
import type { Guard, Trek } from '../guard';
import type { Action, Mission } from '../mission';
import { man, sees } from './ajuda';

/**
 * What one does with one's legs and one's fingers: goes after somebody without being noticed, runs after somebody who has seen enough, and takes
 * something out of a pocket. Each of them is looked at four times a second by the part of the story it belongs to, and none of them ends a mission
 * when it goes wrong: it costs time, and may be tried again.
 */
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const DT = 0.25;

/** Somebody who goes somewhere worth knowing. */
export interface Tail {
  id: string; who: string;
  /** Where he goes; he stops here and there and looks round. The first point is where he sets out from. */
  way: Trek['way'];
  /** Metres: closer than this he hears steps, farther than that he is gone. */
  close?: number; far?: number; speed?: number;
  /** Said when he sets off, when he has noticed somebody, and when nobody came after him. */
  go: string; seen: string; lost: string;
  /** Seconds that are lost with it. */
  cost?: number;
  /** He has got there. */
  end: (m: Mission) => void;
}
interface Walk { wary: number; gone: number; pause: number; on: boolean; told: boolean }
const walks = new WeakMap<Mission, Map<string, Walk>>();
const walk = (m: Mission, id: string) => { let q = walks.get(m); if (!q) walks.set(m, (q = new Map())); let w = q.get(id); if (!w) q.set(id, (w = { wary: 0, gone: 0, pause: 0, on: false, told: false })); return w; };
/** Is he one of many at this moment? Among two or three others nobody looks twice at him. */
export const mixed = (m: Mission) => (m.s.folk?.(m.s.player.pos, 2.3) ?? 0) >= 2 || m.s.player.low > 0.6;

export function tail(m: Mission, t: Tail) {
  const flag = 'seguiu:' + t.id, g = man(m, t.who), { hud, player: p } = m.s;
  if (m.done.has(flag) || !g) return;
  const w = walk(m, t.id), over = (end = true) => { w.on = false; hud.gauge(null); if (end) { g.settle(); } };
  // asleep, or in no state to go for a walk: whoever did that finds out in another way
  if (!g.alive || g.away) { over(false); m.flag(flag); t.end(m); return; }
  if ((w.pause -= DT) > 0) return;
  const d = flat(g.pos, p.pos), close = t.close ?? 4.2, far = t.far ?? 26;
  if (!w.on) {
    if (m.hot > 0 || !g.calm || d > far || m.story.talking) return;
    w.on = true; w.wary = w.gone = 0;
    g.set_off(t.way, t.speed ?? 1.75);
    m.note(t.go, 6);
    return;
  }
  if (m.hot > 0 || !g.calm) { over(); w.pause = 14; return; }
  // he turns round now and then: whoever stands in the open then is remembered
  const looks = !!g.trek && g.trek.hold > 0, blend = mixed(m), open = looks && d < 17 && !blend && sees(m, g, { pos: p.pos, head: p.eye } as unknown as Guard, 17), moving = p.speed > 0.4;
  // whoever stands there while he comes by is a passer-by, and not somebody at his heels
  const by = !moving && ((p.pos.x - g.pos.x) * Math.sin(g.yaw) + (p.pos.z - g.pos.z) * Math.cos(g.yaw)) / (d || 1) > 0.2;
  w.wary = Math.max(0, Math.min(1, w.wary + DT * (d < close * 0.55 && moving ? 0.8 : d < close && !by ? (moving ? 0.34 : 0.17) : open ? (moving ? 0.62 : 0.14) : p.speed > 3.3 && d < 13 ? 0.35 : -0.16)));
  w.gone = d > far ? w.gone + DT : Math.max(0, w.gone - DT);
  if (g.trek?.done) { over(false); m.flag(flag); t.end(m); return; }
  if (w.wary >= 1) { over(); w.pause = 16; m.time += t.cost ?? 60; m.s.snd.tick(); m.note(t.seen, 7); return; }
  if (w.gone > 7) { over(); w.pause = 8; m.time += (t.cost ?? 60) / 2; m.note(t.lost, 7); return; }
  const word = w.wary > 0.55 ? 'Está a desconfiar' : by && !looks && d < 9 ? 'Vem na tua direção: fica quieto' : looks && !blend ? 'Olhou para trás! Pára, ou mistura-te' : d < close ? 'Perto demais' : d > far * 0.82 ? 'Estás a perdê-lo' : blend ? 'Misturado com as pessoas' : 'Boa distância';
  hud.gauge(word, w.wary, w.wary > 0.55 || (looks && !blend) ? 'bad' : d < close || d > far * 0.82 ? 'warn' : 'ok');
}

/** Somebody who runs. */
export interface Hunt { id: string; who: string; way: [number, number][]; /** Metres a second. */ speed?: number; go: string; /** Caught, or gone. */ got: (m: Mission) => void; lost: (m: Mission) => void }
interface Race { on: boolean; t: number; trip: number }
const races = new WeakMap<Mission, Map<string, Race>>();
export function hunt(m: Mission, h: Hunt) {
  const flag = 'apanhou:' + h.id, g = man(m, h.who), { hud, player: p } = m.s;
  if (m.done.has(flag) || !g) return;
  let q = races.get(m); if (!q) races.set(m, (q = new Map())); let r = q.get(h.id); if (!r) q.set(h.id, (r = { on: false, t: 0, trip: 7 }));
  const over = () => { r!.on = false; hud.gauge(null); m.flag(flag); };
  if (!g.alive || g.away) { over(); h.got(m); return; }
  const hard = m.level.n > 1, speed = h.speed ?? (hard ? 3.95 : 3.5);
  if (!r.on) { r.on = true; r.t = 0; g.set_off(h.way.map((at) => ({ at })), speed); m.note(h.go, 5); m.s.snd.rustle(); return; }
  r.t += DT;
  const d = flat(g.pos, p.pos);
  if (d < 1.55 && Math.abs(g.pos.y - p.pos.y) < 1.5) {
    over(); p.grab(g.head.clone().setY(g.pos.y + 1.3)); m.s.snd.punch(g.head, false);
    g.set_off([{ at: [g.pos.x, g.pos.z], act: 'up', face: Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) }], 1);
    h.got(m); return;
  }
  // he looks back, and loses his step over it
  if (g.trek && !hard && (r.trip -= DT) <= 0) { r.trip = 6.5; g.trek.hold = 0.55; }
  if (g.trek?.done || d > 60) { over(); h.lost(m); return; }
  hud.gauge(`Foge! Está a ${Math.round(d)} m`, 1 - d / 26, d < 7 ? 'ok' : d < 16 ? 'warn' : 'bad');
}

/** Something in somebody's pocket. From behind, while he looks elsewhere and nobody else looks here. */
export interface Pocket { who: string; flag: string; label: string; hold?: number; when?: (m: Mission) => boolean; run: (m: Mission) => void }
export function pick(m: Mission, k: Pocket): Action | null {
  const g = man(m, k.who), p = m.s.player, on = !m.done.has(k.flag) && !(k.when && !k.when(m));
  // as long as there is something to be had from him, he does not turn round to whoever comes up behind him
  if (g) g.unaware = on;
  if (!on) return null;
  if (!g?.alive || g.away || g.hidden || !g.calm || flat(g.pos, p.pos) > (g.bed ? 1.7 : 1.45)) return null;
  const x = p.pos.x - g.pos.x, z = p.pos.z - g.pos.z, l = Math.hypot(x, z) || 1;
  // his back is where the pockets are
  if (g.bed ? !g.slept : (x * Math.sin(g.yaw) + z * Math.cos(g.yaw)) / l > -0.15) return null;
  const at = new THREE.Vector3(g.pos.x, g.pos.y + (g.bed ? 0.2 : 1.0), g.pos.z);
  return { key: 'X', label: k.label, at, reach: 1.5, hold: k.hold ?? 1.5, run: () => {
    const who = m.s.guards.find((q) => q !== g && q.role !== 'civil' && q.calm && sees(m, q, { pos: p.pos, head: p.eye } as unknown as Guard, 11));
    if (who) { who.hear(p.pos.clone(), false, m.world); m.note('Alguém reparou na tua mão. Afasta-te, e tenta outra vez quando ninguém estiver a olhar.', 6); return; }
    m.s.snd.rustle(); m.flag(k.flag); k.run(m); m.goals(true);
  } };
}
