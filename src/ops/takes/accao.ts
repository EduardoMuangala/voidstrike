import * as THREE from 'three';
import { Flame, mix, ramp, V, type P3, type Puppet, type Shot, type Stage, type Take } from '../cinema';
import { bare, ray } from './sets';

/**
 * What a trailer is made of: short pictures without words, in which something happens at once. Every one of them can be seen from several
 * sides, so that the same chase opens the film and comes back, closer, at its end. Nobody is hurt for good in any of them.
 */
export type See = (t: number) => Take;
/** A piece of action; `see`: the cameras there are for it. */
export interface Act extends Shot { see: See[]; /** The models it asks for. */ cast: string[]; /** Seconds to leave out when it comes back: what one waits for has to happen at once. */ pre?: number; /** Somebody or something gets somewhere: it can also be seen while the story is being told. */ go?: boolean }
/** The place: x, z and the direction that counts as forward. */
type Spot = [number, number, number?];
interface Base { look?: Take['look']; key?: number; live?: boolean; floor?: number; veil?: string[]; cast?: string[]; pre?: number; go?: boolean }
const blank: Take = { from: [0, 1.6, 3], at: [0, 1.2, 0] };
const folk = (...l: string[]) => l.map((n) => 'people/' + n);
let serial = 0;
const act = (at: Spot, o: Base, see: See[], set: NonNullable<Shot['set']>): Act => ({
  id: `acao-${serial++}`, at, floor: o.floor, live: o.live, veil: o.veil, cast: o.cast ?? [], pre: o.pre, go: o.go, take: { ...blank, look: o.look ?? 'accao', key: o.key }, set,
  see: see.map((f) => (t) => ({ look: o.look ?? 'accao', key: o.key, hand: 0.02, blur: 5, ...f(t) })),
});
const GREY = new THREE.Color(0.42, 0.37, 0.31);
/** Dust from under somebody's feet, or behind a wheel. */
function dust(s: Stage, p: THREE.Vector3, k: number, back: THREE.Vector3, c = GREY) { s.studio.fx.puff(p, back.clone().multiplyScalar(0.6 + Math.random()).add(V((Math.random() - 0.5) * 0.9, 0.35 + Math.random() * 0.6, (Math.random() - 0.5) * 0.9)), 0.6 + Math.random() * 0.7, 0.08 * k, 0.55 * k, s.take.look === 'noite' ? c.clone().multiplyScalar(0.3) : c, 0.24); }
const dir = (s: Stage, x: number, z: number) => s.w(x, 0, z).sub(s.w(0, 0, 0));
/** Puts somebody exactly there; the legs go at this speed. */
function at(s: Stage, m: Puppet, x: number, z: number, speed: number, y = 0) { m.pos.copy(s.g(x, 0, z)); m.y = y; m.speed = speed; }

/** Runs as if it mattered: the body ahead of the feet, the elbows bent, the fists up to the chin. */
function race(s: Stage, m: Puppet, k = 1) {
  m.st.hz = 0.26 * k; m.st.crouch = 0.22 * k;
  const ph = m.body.pace * Math.PI * 2, c = m.joint('chest'), y = m.yaw - s.turn;
  for (const [sd, g] of [['L', 1], ['R', -1]] as const) { const w = -g * Math.cos(ph), q = V(g * (0.19 - 0.07 * Math.max(0, w)), -0.20 + 0.26 * Math.max(0, w), 0.16 + 0.30 * w).applyAxisAngle(V(0, 1, 0), s.turn + y); m.touch(sd, c.clone().add(q), k, { pole: [g * 0.12, -0.55, -1] }); }
}

/** Somebody runs for it, and others are after him. */
export const sprint = (spot: Spot, who: string, foes: string[] = [], o: Base & { v?: number; from?: number; size?: number } = {}): Act => {
  const v = o.v ?? 5.4, z0 = o.from ?? -4, z = (t: number) => z0 + v * t;
  return act(spot, { go: true, ...o, cast: folk(who, ...foes) }, [
    (t) => ({ from: [0.75, 0.62, z(t) + 3.3], at: [-0.05, 1.18, z(t) + 0.2], fov: 46, hand: 0.06, blur: 6, focus: [0, 1.2, z(t)] }),
    (t) => ({ from: [1.75, 1.25, z(t) + 1.35], at: [0, 1.28, z(t) + 0.15], fov: 50, hand: 0.05, blur: 7, focus: [0, 1.3, z(t)] }),
    (t) => ({ from: [-0.95, 1.75, z(t) - 2.5 - (foes.length ? 2.2 : 0)], at: [0.1, 1.15, z(t) + 4], fov: 48, hand: 0.07, blur: 4, focus: [0, 1.2, z(t)] }),
  ], (s) => {
    const me = s.man(who, 0, z0, 0, { size: o.size }), them = foes.map((f) => s.man(f, 0, z0, 0)); let n = 0;
    return (t) => {
      at(s, me, 0.10 * Math.sin(t * 2), z(t), v); race(s, me);
      them.forEach((m, i) => { at(s, m, i % 2 ? 0.95 : -0.85, z(t) - 1.75 - i * 0.95 + 0.14 * t, v); race(s, m); m.eyes = s.w(0, 1.4, z(t)); });
      // over his shoulder, once
      me.eyes = t > 0.55 && t < 1.25 ? s.w(-3, 1.5, z(t) - 2.5) : s.w(0, 1.4, z(t) + 12);
      const q = Math.floor(t * v / 0.95); if (q !== n) { n = q; s.studio.snd.step(me.pos, 1); dust(s, s.g(0, 0.05, z(t) - 0.2), 0.7, dir(s, 0, -1)); }
    };
  });
};

/** Two who settle it with their fists. The first of them wins. */
export const brawl = (spot: Spot, a: string, b: string, o: Base = {}): Act => act(spot, { ...o, cast: folk(a, b) }, [
  (t) => ({ from: [1.95 - 0.25 * t, 1.42, 0.55 - 0.5 * t], at: [0, 1.32, 0.05], fov: 42, hand: 0.05, blur: 7, focus: [0, 1.3, 0] }),
  (t) => ({ from: [0.62, 1.72, -1.25 + 0.1 * t], at: [-0.08, 1.42, 0.7], fov: 40, hand: 0.05, blur: 8, focus: [0, 1.4, 0.5] }),
  (t) => ({ from: [-1.45, 0.72, 1.35 - 0.3 * t], at: [0, 1.35, 0], fov: 46, hand: 0.06, blur: 6, focus: [0, 1.3, 0] }),
], (s) => {
  const A = s.man(a, 0, -0.42, 0), B = s.man(b, 0, 0.42, 180), hits = [0.28, 1.55, 2.5], his = 0.92;
  const blow = (t: number, u: number) => Math.max(0, 1 - Math.abs(t - u) / 0.16), after = (t: number, u: number) => (t < u ? 0 : Math.exp(-(t - u) * 4.2));
  for (const u of hits) { s.on(u - 0.12, () => s.studio.snd.swing(true)); s.on(u, () => { s.studio.snd.punch(s.w(0, 1.5, 0.3), true); s.jolt(0.9); dust(s, s.w(0, 1.45, 0.3), 0.4, dir(s, 0, 1)); }); }
  s.on(his, () => s.studio.snd.swing(false));
  return (t) => {
    const hurt = hits.reduce((k, u) => k + after(t, u), 0), back = 0.30 * hits.filter((u) => t > u).length + 0.9 * ramp(t, 2.5, 3.1);
    at(s, A, -0.10 * Math.sin(t * 3), -0.42 + 0.8 * (back - 0.0) * 0.9, 0.6); at(s, B, 0.05 * Math.sin(t * 2.3), 0.42 + back, -0.5 * Math.min(1, hurt * 2));
    A.speed = B.speed = 0;
    A.st.jab = Math.max(0.02, ...hits.map((u) => blow(t, u))); A.st.yaw = -0.35 * A.st.jab; A.st.crouch = 0.15 + 0.75 * Math.max(0, 1 - Math.abs(t - his) / 0.3); A.st.hx = 0.35 * Math.max(0, 1 - Math.abs(t - his) / 0.3);
    B.st.jab = Math.max(0.02, blow(t, his)); B.st.hz = -0.55 * Math.min(1, hurt); B.st.hx = 0.45 * Math.min(1, hurt) * (Math.floor(t * 0.9) % 2 ? -1 : 1); B.st.daze = ramp(t, 1.6, 2.4); B.st.crouch = 0.2 + 0.25 * ramp(t, 2.5, 3);
    A.eyes = B.joint('head', [0, 0.05, 0]); B.eyes = hurt > 0.5 ? s.w(1.5, 0.6, 2) : A.joint('head', [0, 0.05, 0]);
  };
});

/** A hand goes to the belt, and whoever it was that came from behind stands before a pistol. */
export const aim = (spot: Spot, who: string, o: Base & { hex?: number } = {}): Act => act(spot, { pre: 0.4, ...o, cast: [...folk(who), 'guns/pistol'] }, [
  (t) => ({ from: [0.42, 1.58, 1.75 - 0.12 * t], at: [0.0, 1.50, 0], fov: 34, blur: 9, focus: [0, 1.5, 0.35] }),
  (t) => ({ from: [1.15, 1.52, 0.95 - 0.1 * t], at: [0, 1.45, 0.25], fov: 38, blur: 8, focus: [0, 1.5, 0.2] }),
  (t) => ({ from: [-0.55, 1.75, -1.0 + 0.1 * t], at: [0.05, 1.45, 3], fov: 46, blur: 6, focus: [0, 1.5, 0.5] }),
], (s) => {
  const m = s.man(who, 0, 0, 0), g = s.put('guns/pistol', 0, 0, 0); m.arm(g); s.light(1.6, 2.1, 1.3, 5, o.hex ?? 0xffb070, 0, 7); s.light(-1.9, 1.7, -0.9, 6, 0x4aa0d0, 0, 7);
  s.on(0.42, () => s.studio.snd.rack());
  return (t) => { const k = ramp(t, 0.12, 0.5); m.yaw = s.turn + mix(2.2, 0.0, k); m.st.draw = k > 0.35 ? 1 : 0; g.visible = k > 0.35; m.st.aim = ramp(t, 0.3, 0.62); m.eyes = s.w(0.2, 1.55, 6); };
});

/** It goes up behind them, and they have known for a second that it would. */
export const blast = (spot: Spot, men: string[], o: Base & { far?: number } = {}): Act => {
  const v = 5.2, z0 = -1.5, z = (t: number) => z0 + v * t, far = o.far ?? -5;
  return act(spot, { ...o, cast: folk(...men) }, [
    (t) => ({ from: [0.5, 0.55, z(t) + 3.9], at: [0, 1.5, z(t) - 1], fov: 48, hand: 0.05, blur: 3, focus: [0, 1.2, z(t)] }),
    (t) => ({ from: [2.2, 1.0 + 0.2 * t, 5.6], at: [-0.3, 1.5, far + 3], fov: 54, hand: 0.03, blur: 2, focus: [0, 1.2, 0] }),
  ], (s) => {
    const them = men.map((m) => s.man(m, 0, z0, 0, {})), { fx, snd } = s.studio, fire = s.light(0, 1.6, far, 0, 0xff8a3a, 0.1, 26), f = [0, 1, 2].map((i) => { const q = new Flame(4.8 - i * 0.7, !i); q.group.position.copy(s.g((i - 1) * 1.7, 0, far - i * 0.7)); q.k = 0; s.group.add(q.group); s.flames.push(q); return q; });
    const go = (x: number, y: number, dz: number) => { const p = s.g(x, y, far + dz); fx.blast(p, GREY, p.y - 2); for (let i = 0; i < 9; i++) fx.puff(p, V((Math.random() - 0.5) * 5, 1.5 + Math.random() * 5, (Math.random() - 0.5) * 5), 0.5 + Math.random() * 0.5, 0.5, 2.1, new THREE.Color(16, 5.5, 1.1), 0.75); for (let i = 0; i < 9; i++) fx.puff(p, V((Math.random() - 0.5) * 4, 2 + Math.random() * 4, (Math.random() - 0.5) * 4), 1.8 + Math.random(), 0.6, 2.8, new THREE.Color(0.06, 0.05, 0.045), 0.5); };
    s.on(0.30, () => { go(0, 1.0, 0); snd.blast(s.g(0, 1, far), 7); s.jolt(2.2); s.spark(1.2); }); s.on(0.52, () => go(1.6, 1.6, -0.8)); s.on(0.74, () => go(-1.5, 1.3, 0.4));
    return (t) => {
      const on = t < 0.3 ? 0 : 1; fire.power = on * 260 * (0.25 + 0.75 * Math.exp(-(t - 0.3) * 1.6)); f.forEach((q) => { q.k = on * ramp(t, 0.3, 0.6); });
      them.forEach((m, i) => { const duck = Math.max(0, 1 - Math.abs(t - 0.5) / 0.35); at(s, m, (i - (men.length - 1) / 2) * 1.15, z(t) - (i % 2) * 0.8, v); race(s, m); m.st.crouch = 0.22 + 0.4 * duck; m.st.hz = 0.26 + 0.3 * duck; m.eyes = s.w((i ? 1 : -1) * 2, 1.2, z(t) + 9); });
    };
  });
};

/** Something with an engine that is in a hurry. */
export const drive = (spot: Spot, model: string, o: Base & { v?: number; from?: number; size?: number; turn?: number; y?: number; water?: boolean; lights?: boolean; w?: number; crew?: string; follow?: { model: string; gap: number } } = {}): Act => {
  const v = o.v ?? 15, z0 = o.from ?? -16, z = (t: number) => z0 + v * t, w = o.w ?? 1, h = o.water ? 0.8 : 0;
  return act(spot, { go: true, ...o, cast: ['props/' + model, ...(o.follow ? ['props/' + o.follow.model] : []), ...(o.crew ? folk(o.crew) : [])] }, [
    (t) => ({ from: [2.1 * w, 0.5 + h, 5], at: [0.2, 0.9 + h * 0.5, Math.min(z(t) + 1, 8)], fov: 46, hand: 0.03 + 0.05 * Math.max(0, 1 - Math.abs(z(t) - 5) / 8), blur: 3, focus: [0, 0.9, z(t)] }),
    (t) => ({ from: [1.9 * w, 0.85 + h, z(t) + 5.6 * w], at: [-0.1, 0.95 + h * 0.3, z(t)], fov: 44, hand: 0.05, blur: 4, focus: [0, 0.9, z(t) + 1] }),
    (t) => ({ from: [-1.5 * w, 1.9 + h * 0.5, z(t) - 7 * w], at: [0.2, 0.9, z(t) + 6], fov: 52, hand: 0.05, blur: 2, focus: [0, 0.9, z(t)] }),
  ], (s) => {
    const cars = [{ o: s.put(model, 0, 0, 0, 0, o.size), gap: 0 }, ...(o.follow ? [{ o: s.put(o.follow.model, 0, 0, 0), gap: o.follow.gap }] : [])], lamps = o.lights ? cars.flatMap((c) => [-0.62, 0.62].map((x) => ({ c, x, g: s.glow(2.6, 0xffe2ae, 2.2) }))) : [], crew = o.crew ? s.man(o.crew, 0, 0, 0, { act: 'sit' }) : null, snd = s.studio.snd; let n = 0;
    s.on(0.02, () => snd.engine('start')); s.off(() => snd.engine('stop'));
    return (t) => {
      const q = Math.floor(t * 26);
      for (const c of cars) {
        const zz = z(t) - c.gap, y = (o.y ?? 0) + (o.water ? 0.16 * Math.sin(t * 7) : 0.03 * Math.sin(t * 23 + c.gap) * Math.sin(t * 9)); c.o.position.copy(s.g(0.18 * Math.sin(t * 2.4 + c.gap), y, zz));
        const ahead = s.g(0, 0, zz + 1.6), behind = s.g(0, 0, zz - 1.6); c.o.rotation.set(o.water ? -0.10 - 0.05 * Math.sin(t * 7) : -Math.atan2(ahead.y - behind.y, 3.2) + 0.012 * Math.sin(t * 19), s.turn + ((o.turn ?? 0) * Math.PI) / 180 + 0.05 * Math.cos(t * 2.4), 0.02 * Math.sin(t * 11), 'YXZ');
        if (q !== n) for (const x of [-0.7, 0.7]) dust(s, s.g(x * w, o.water ? 0.25 : 0.12, zz - 1.6 * w), o.water ? 1.5 : 1.25, dir(s, x * 1.2, o.water ? -2 : -1), o.water ? new THREE.Color(0.9, 0.98, 1.05) : GREY);
      }
      n = q;
      for (const l of lamps) l.g.position.copy(l.c.o.position).add(dir(s, l.x, 2.3)).add(V(0, 0.85, 0));
      if (crew) { at(s, crew, 0.35, z(t) - 1.7, 0, (o.y ?? 0) + 0.15 + 0.16 * Math.sin(t * 7)); crew.speed = 0; crew.eyes = s.w(0, 1.4, z(t) + 30); }
      snd.engine('run', 2300 + 900 * Math.sin(t * 1.3), 0.9, v);
    };
  });
};

/** He makes himself small behind something, while another passes with a lamp. */
export const sneak = (spot: Spot, me: string, foe: string, o: Base = {}): Act => act(spot, { go: true, look: 'noite', ...o, cast: folk(me, foe) }, [
  (t) => ({ from: [-1.0 + 0.1 * t, 0.85, 2.75], at: [-0.35, 0.95, 0], fov: 40, blur: 8, focus: t < 1.0 ? [-0.9, 0.9, 0.5] : [0.8, 1.4, -1.0] }),
  (t) => ({ from: [-2.5, 1.5, 2.5 - 0.15 * t], at: [-0.5, 1.05, 0.1], fov: 42, blur: 8, focus: [-0.9, 0.9, 0.4] }),
  (t) => ({ from: [2.3, 1.75, -2.6 + 0.15 * t], at: [-0.6, 0.8, 0.5], fov: 44, blur: 6, focus: [0.6, 1.4, -1] }),
], (s) => {
  for (const [x, y] of [[-0.95, 0.38], [-0.2, 0.38], [-0.55, 1.02]]) s.slab(0.74, y > 1 ? 0.5 : 0.76, 0.62, 'madeira', x, y > 1 ? 1.01 : y, -0.25, y > 1 ? 9 : 0, '#7d6a55');
  const m = s.man(me, -0.95, 0.5, 90), f = s.man(foe, 1.6, -1.4, -90), torch = s.small('candeeiro', 0, 0, 0, 0, 0.5); torch.visible = false; s.light(-1.6, 2.0, 1.8, 2.6, 0x5aa6d8, 0, 6); const beam = ray(s, V(), V(0, 0, 4), 0.05, 0.6, 0xffe6b8, 0.3), cone = s.group.children.at(-1)!; void beam; s.light(1, 1.4, -1, 6, 0xffdca0, 0, 6);
  return (t) => { const x = 1.7 - 0.95 * t; at(s, f, x, -1.25, 0.95); const h = f.joint('chest', [-0.2, -0.12, 0.28]); cone.position.copy(h); cone.rotation.set(0.10 + 0.04 * Math.sin(t * 2), f.yaw + 0.45 * Math.sin(t * 2.2), 0, 'YXZ'); s.lights[1].at.copy(h).add(dir(s, -1, 0)); f.eyes = s.w(x - 4, 1.2, -1 + 2 * Math.sin(t * 2.2)); at(s, m, -0.95, 0.52, 0); m.yaw = s.turn + 1.9; m.st.crouch = 1; m.eyes = t < 1.1 ? s.w(0.8, 1.1, -0.6) : s.w(-0.4, 0.9, 3); };
});

/** One face, and what it has made up its mind to do. */
export const face = (spot: Spot, who: string, o: Base & { hex?: number; rim?: number; alarm?: boolean; act?: 'phone' | 'cross' | 'back'; size?: number; notes?: boolean } = {}): Act => {
  const y = 1.60 * (o.size ?? 1);
  return act(spot, { pre: 0.45, ...o, cast: folk(who) }, [
    (t) => ({ from: [0.34, y + 0.02, 1.35 - 0.16 * t], at: [0, y - 0.01, 0], fov: 27, blur: 10, focus: [0, y, 0.08], hand: 0.008 }),
    (t) => ({ from: [-0.85 + 0.08 * t, y - 0.12, 0.98], at: [0, y - 0.03, 0], fov: 28, blur: 10, focus: [0, y, 0.05], hand: 0.01 }),
    (t) => ({ from: [0.10, y - 0.25, 2.2 - 0.5 * t], at: [0, y - 0.12, 0], fov: 32, blur: 8, focus: [0, y, 0.1], hand: 0.01 }),
  ], (s) => {
    const m = s.man(who, 0, 0, 0, { act: o.act, size: o.size }), key = s.light(1.1, y + 0.5, 1.0, o.look === 'noite' ? 11 : 3.4, o.hex ?? 0xffc088, 0.02, 5), red = s.light(-1.1, y + 0.3, -0.8, 7, o.rim ?? 0x3f9fd0, 0, 5);
    const bills = o.notes ? Array.from({ length: 64 }, (_, i) => ({ q: s.slab(0.12, 0.003, 0.055, 'papel', 0, 0, 0, 0, i % 2 ? '#8fae7c' : '#c59a62'), x: (Math.random() - 0.5) * 2.4, z: -1.1 + Math.random() * 1.75, y: Math.random() * 2.4, r: Math.random() * 6 })) : [];
    if (o.alarm) s.on(0.05, () => s.studio.snd.siren(s.w(0, 2, -4), 0.6));
    return (t) => {
      m.eyes = t < 0.35 ? s.w(-2.5, 1.2, 1.5) : s.w(0.25, y - 0.05, 1.6); m.st.pitch = 0.08; m.lids = 0.26;
      if (o.alarm) { const k = Math.sin(t * 9) > 0 ? 1 : 0.12; red.power = 16 * k; key.power = o.look === 'noite' ? 5 : 1.2; }
      for (const b of bills) { b.q.position.copy(s.w(b.x + 0.15 * Math.sin(t * 3 + b.r), 0.3 + ((b.y - t * 0.95 + 9.6) % 2.4), b.z)); b.q.rotation.set(t * 3 + b.r, b.r, t * 2.2 + b.r); }
    };
  });
};

/** Over a gap, three storeys up, with somebody at his heels. */
export const leap = (spot: Spot, who: string, o: Base = {}): Act => {
  const v = 5.0, z = (t: number) => -4.4 + v * t * 0.8, air = (q: number) => (q > -0.2 && q < 2.9 ? Math.sin(((q + 0.2) / 3.1) * Math.PI) * 0.85 : 0);
  return act(spot, { go: true, floor: 27, pre: 0.85, ...o, cast: folk(who) }, [
    (t) => ({ from: [3.9, 0.1, 2.6], at: [0, 1.35 + 0.5 * air(z(t)), Math.max(-1.5, z(t))], fov: 36, hand: 0.03, blur: 3, focus: [0, 1.2, z(t)] }),
    (t) => ({ from: [0.55, -1.5, 1.5], at: [0, 1.8 + air(z(t)), Math.max(-0.5, Math.min(2.6, z(t)))], fov: 62, hand: 0.02, blur: 0, focus: 3 }),
    (t) => ({ from: [0.9, 2.3, z(t) - 3.0], at: [0, 1.0, z(t) + 3], fov: 54, hand: 0.06, blur: 3, focus: [0, 1.2, z(t)] }),
  ], (s) => {
    // modern roofs: pale concrete, a strip of light along the edge
    for (const [c, l] of [[-6.2, 12], [8.8, 12]]) { s.slab(6, 0.5, l, 'parede', 0, -0.25, c, 0, '#b9b6ae'); s.slab(6.1, 0.34, 0.12, 'tinta', 0, -0.16, c + (c < 0 ? l / 2 : -l / 2), 0, '#e9eef0'); s.slab(5.6, 3.2, l, 'parede', 0, -2.1, c, 0, '#6d7a80'); for (let i = -2; i < 3; i++) s.page(0.95, 1.5, 24, (g) => { g.fillStyle = i % 2 ? '#ffd796' : '#86b8cf'; g.fillRect(0, 0, 99, 99); }, i * 1.08, -1.75, c + (c < 0 ? l / 2 + 0.02 : -l / 2 - 0.02), { shine: 0.45, turn: c < 0 ? 0 : 180 }); }
    for (const [x, zz] of [[-1.9, -3.4], [2.0, 5.4], [-2.1, 7.6]]) { s.slab(1.1, 0.75, 0.8, 'tinta', x, 0.37, zz, 0, '#c9cfd2'); s.slab(0.7, 0.04, 0.6, 'tinta', x, 0.77, zz, 0, '#59646a'); }
    const m = s.man(who, 0, -4, 0); s.on(0.9, () => s.studio.snd.swing(true)); s.on(1.75, () => { s.studio.snd.thud(s.w(0, 0, 3)); s.jolt(0.6); });
    return (t) => { const q = z(t), a = air(q); at(s, m, 0, q, a ? 2.2 : v, a); race(s, m, a ? 0.7 : 1); m.st.crouch = a ? 0.35 : 0.55 * Math.max(0, 1 - Math.abs(q - 3.3) / 0.9); m.st.hz = a ? 0.34 : 0.26; m.eyes = s.w(0, 1, q + 6); };
  });
};

/** Lamps in the dark, side by side, and nowhere left to go. */
export const hunt = (spot: Spot, men: string[], o: Base = {}): Act => {
  const v = 1.9, z = (t: number) => 1.5 + v * t;
  return act(spot, { go: true, look: 'noite', ...o, cast: folk(...men) }, [
    (t) => ({ from: [0.3, 0.4, 9.6], at: [0, 1.2, z(t)], fov: 42, blur: 3, focus: [0, 1.3, z(t)] }),
    (t) => ({ from: [-2.0, 1.6, z(t) + 2.7], at: [0.3, 1.3, z(t) - 0.2], fov: 42, blur: 7, focus: [-0.4, 1.4, z(t)] }),
  ], (s) => {
    s.light(0, 3.0, -0.5, 30, 0x66b4e6, 0, 14); const them = men.map((m, i) => { const q = s.man(m, 0, 1, 0), c = (ray(s, V(), V(0, 0, 3.4), 0.05, 0.42, 0xfff0cc, 0.10), s.group.children.at(-1)!); return { q, c, g: s.glow(0.34, 0xfff0cc, 2.0), x: (i - (men.length - 1) / 2) * 1.35, i }; });
    return (t) => { for (const { q, c, g, x, i } of them) { at(s, q, x, z(t) - (i % 2) * 0.7, v); const h = q.joint('chest', [-0.22, -0.16, 0.30]); c.position.copy(h); c.rotation.set(0.06 + 0.05 * Math.sin(t * 1.7 + i), q.yaw + 0.35 * Math.sin(t * 1.5 + i * 2), 0, 'YXZ'); g.position.copy(h).add(dir(s, 0, 0.12)); q.touch('R', h, 1, { pole: [-0.6, -0.8, -0.2] }); q.eyes = s.w(x + 2 * Math.sin(t * 1.5 + i * 2), 1.2, z(t) + 6); } };
  });
};

/** What all of it is about stands under a lamp, and then it does not stand there any more. */
export const grab = (spot: Spot, who: string, thing = 'taca', o: Base & { size?: number; wood?: boolean } = {}): Act => act(spot, { look: 'lume', key: 0.3, floor: 60, pre: 0.55, ...o, cast: [...folk(who), 'props/' + thing] }, [
  (t) => ({ from: [0.55 - 0.1 * t, 1.25, 1.35], at: [0, 1.12, 0], fov: 34, blur: 9, focus: [0, 1.12, 0.06], hand: 0.008 }),
  (t) => ({ from: [-0.35, 1.02, 0.85 - 0.06 * t], at: [0, 1.12, 0], fov: 36, blur: 10, focus: [0, 1.1, 0.06], hand: 0.008 }),
], (s) => {
  s.slab(7, 5, 0.1, 'parede', 0, 1.2, -1.9, 0, '#1a2226'); s.slab(7, 0.1, 6, 'parede', 0, -0.05, 0, 0, '#12181b'); s.slab(0.46, 0.9, 0.46, 'parede', 0, 0.45, 0, 0, '#e4e6e4'); s.slab(0.50, 0.02, 0.50, 'tinta', 0, 0.895, 0, 0, '#ffffff');
  const g = s.put(thing, 0, 0.905, 0, 20, o.size ?? 1), m = s.man(who, 0.15, -0.72, 0); if (o.wood) bare(g); s.light(0.9, 2.1, 1.1, 1.6, 0xffd9a0, 0.02, 6); s.light(-1.4, 1.5, -0.8, 1.8, 0x3f9fd0, 0, 5); ray(s, s.w(0, 3.4, 0), s.w(0, 0.9, 0), 0.05, 0.5, 0xffe6b8, 0.35);
  s.on(1.05, () => { s.studio.snd.lift(); s.jolt(0.4); });
  return (t) => { const k = ramp(t, 0.35, 0.95), up = ramp(t, 1.02, 1.5), p = s.w(0.02, 1.13 + 0.25 * up, -0.02 - 0.28 * up); g.position.copy(s.w(0, 0.905 + 0.25 * up, -0.28 * up)); g.rotation.y = s.turn + 0.35 + 0.1 * t; m.touch('R', p.clone().add(dir(s, -0.13, -0.04)), k, { pole: [-0.7, -0.4, -0.4] }); m.touch('L', p.clone().add(dir(s, 0.13, -0.04)), k, { pole: [0.7, -0.4, -0.4] }); m.eyes = g.position; };
});

/** The door gives way. */
export const burst = (spot: Spot, men: string[], o: Base & { hex?: number } = {}): Act => act(spot, { look: 'noite', floor: 60, ...o, cast: folk(...men) }, [
  (t) => ({ from: [0.35, 1.15, 3.3 - 0.15 * t], at: [0, 1.25, 0], fov: 46, blur: 3, focus: [0, 1.3, 0], hand: 0.03 }),
  (t) => ({ from: [1.75, 0.7, 2.3], at: [-0.05, 1.3, 0.1], fov: 48, blur: 4, focus: [0, 1.3, 0.3], hand: 0.04 + 0 * t }),
], (s) => {
  s.slab(9, 0.1, 9, 'tinta', 0, -0.05, 0, 0, '#2c353b'); for (const x of [-2.55, 2.55]) s.slab(4, 3.4, 0.16, 'parede', x, 1.7, 0, 0, '#4b565e'); s.slab(1.1, 1.2, 0.16, 'parede', 0, 2.85, 0, 0, '#4b565e'); s.slab(9, 5, 0.1, 'tinta', 0, 1.5, -5, 0, '#cfe6f2');
  const hinge = new THREE.Group(), d = s.slab(1.08, 2.24, 0.06, 'madeira', 0, 0, 0, 0, '#4f5d66'), them = men.map((m) => s.man(m, 0, -3, 0)); s.group.add(hinge); hinge.add(d); d.position.set(0.54, 1.12, 0); d.rotation.set(0, 0, 0); hinge.position.copy(s.w(-0.54, 0, 0)); const back = s.light(0, 2.0, -2.6, 2, o.hex ?? 0xbfe6ff, 0, 12), fill = s.light(1.4, 2.2, 2.6, 2.2, 0xff9a58, 0, 6); void fill;
  const shine = s.glow(3.4, o.hex ?? 0xbfe6ff, 0), hue = new THREE.Color(o.hex ?? 0xbfe6ff); shine.position.copy(s.w(0, 1.5, -3.6)); s.slab(1.3, 0.14, 0.26, 'tinta', 0, 2.28, 0, 0, '#dfe7ea'); for (const x of [-0.6, 0.6]) s.slab(0.12, 2.3, 0.26, 'tinta', x, 1.15, 0, 0, '#dfe7ea'); for (const x of [-2.2, 2.2]) s.page(0.16, 2.2, 20, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 99, 99); }, x, 1.5, 0.10, { shine: 0.9 });
  s.on(0.30, () => { s.studio.snd.crash(s.w(0, 1.2, 0)); s.jolt(1.5); s.spark(0.5); for (let i = 0; i < 12; i++) dust(s, s.w((Math.random() - 0.5) * 1.1, Math.random() * 2, 0.2), 1.3, dir(s, 0, 2)); });
  return (t) => { const k = t < 0.3 ? 0 : Math.min(1, (t - 0.3) / 0.14), r = 1.75 * k - 0.12 * Math.max(0, Math.sin((t - 0.44) * 16)) * Math.exp(-(t - 0.44) * 5) * (t > 0.44 ? 1 : 0); hinge.rotation.y = s.turn - r; back.power = 2 + 46 * k; (shine.material as THREE.SpriteMaterial).color.copy(hue).multiplyScalar(1.5 * k); them.forEach((m, i) => { const z = Math.min(1.5 - i * 0.9, -1.7 - i * 1.0 + 2.6 * Math.max(0, t - 0.25)); at(s, m, i ? 0.45 * (i % 2 ? 1 : -1) * ramp(t, 0.9, 1.6) : 0, z, z < 1.5 - i * 0.9 ? 2.6 : 0); m.eyes = s.w(Math.sin(t * 4 + i) * 2, 1.3, 5); }); };
});

/** Fast and low over the place as it is today. */
export const fly = (from: P3, to: P3, a: P3, b: P3, long = 1.9, o: Base & { fov?: number } = {}): Act => act([0, 0], { go: true, live: true, ...o }, [
  (t) => { const k = t / long; return { from: from.map((q, i) => mix(q, to[i], k)) as P3, at: a.map((q, i) => mix(q, b[i], k)) as P3, fov: o.fov ?? 52, blur: 1.5, focus: 40, hand: 0.03 }; },
  (t) => { const k = 0.45 + t / long * 0.8; return { from: from.map((q, i) => mix(q, to[i], k) + (i === 1 ? 1.5 : 0)) as P3, at: a.map((q, i) => mix(q, b[i], k)) as P3, fov: (o.fov ?? 52) - 14, blur: 1.5, focus: 40, hand: 0.05 }; },
], () => undefined);
