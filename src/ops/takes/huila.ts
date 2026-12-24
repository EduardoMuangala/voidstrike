import * as THREE from 'three';
import { mix, ramp, V, type P3, type Shot, type Stage } from '../cinema';
import { ray, room, table, written } from './sets';

/** The village at the foot of the mountain, the road, and the house above. */
const WIND: { kind: string; at: P3; r: number }[] = [{ kind: 'vento', at: [0, 2, 0], r: 30 }];
const VILLAGE: [number, number, number] = [269, 13, -90];
/** A stall with everything that has stopped working. */
function stall(s: Stage, o: { bare?: boolean } = {}) {
  table(s, 0, 0, 2.7, 0.85, 0.80, 0, '#c09a72');
  s.slab(2.76, 0.012, 0.92, 'pano', 0, 0.806, 0, 0, '#7e2f2a'); s.slab(2.76, 0.34, 0.012, 'pano', 0, 0.64, 0.46, 0, '#7e2f2a');
  for (const x of [-1.42, 1.42]) { s.slab(0.07, 2.3, 0.07, 'madeira', x, 1.15, -0.42, 0, '#8e7050'); s.slab(0.07, 2.1, 0.07, 'madeira', x, 1.05, 0.42, 0, '#8e7050'); }
  s.slab(3.1, 0.05, 1.35, 'pano', 0, 2.24, 0, 0, '#c98a2e').rotation.x = 0.13;
  s.slab(2.9, 0.05, 0.05, 'madeira', 0, 2.02, -0.42, 0, '#8e7050');
  for (const [x, z, a, k] of [[-1.24, -0.38, 0, 0.92], [1.24, -0.38, 0, 0.92]]) { const c = s.put('relogio', x, 1.62, z, a, k); hands(s, c, 3 + x * 2, 0.3 + x, k); }
  if (o.bare) return;
  for (const [m, x, z, a, k] of [['radio', -0.98, 0.02, 20, 1], ['radio', 1.02, 0.10, -24, 1], ['termo', 0.62, 0.22, 0, 1], ['panela', -0.46, 0.18, 30, 0.72], ['garrafao', 0.74, -0.16, 0, 0.7], ['lata', -0.68, 0.30, 0, 0.9], ['balde', -1.5, 0.75, 0, 1]] as [string, number, number, number, number][]) s.put(m, x, m === 'balde' ? 0 : 0.812, z, a, k);
  const lying = s.put('relogio', 0.10, 0.88, 0.22, 24, 0.72); lying.rotation.set(-1.45, s.turn + 0.4, 0, 'YXZ');
}
/** Two hands for a clock, at this hour. Gives back what turns them. */
function hands(s: Stage, clock: THREE.Object3D, h: number, m: number, size = 1) {
  const make = (l: number, w: number, z: number) => { const o = s.slab(0.01, 0.01, 0.01, 'tinta', 0, 0, 0, 0, '#15110d') as THREE.Mesh; o.geometry.dispose(); o.geometry = new THREE.BoxGeometry(w * size, l * size, 0.004).translate(0, (l * 0.40) * size, 0); return { o, z: z * size }; };
  const a = make(0.100, 0.0115, 0.022), b = make(0.150, 0.0075, 0.027), q = new THREE.Quaternion(), Z = V(0, 0, 1);
  const set = (hour: number, min: number) => { for (const [x, r] of [[a, -((hour % 12) + min / 60) * (Math.PI / 6)], [b, -min * (Math.PI / 30)]] as const) { x.o.quaternion.copy(clock.quaternion).multiply(q.setFromAxisAngle(Z, r)); x.o.position.copy(clock.position).add(V(0, 0, x.z).applyQuaternion(clock.quaternion)); } };
  set(h, m);
  return { set, minute: b.o };
}
/** The two friends behind their stall, twenty-five years younger. */
const friends = (s: Stage, o: { act?: 'talk' | 'work'; talks?: number } = {}) => ({ lucas: s.man('jardineiro', -0.50, -0.86, 6, o), ivo: s.man('empregado', 0.46, -0.86, -6, o) });

export const huila: Shot[] = [
  {
    id: 'HS-01', at: VILLAGE, tunes: { calma: 0.6, festa: 0.12 }, hear: [...WIND, { kind: 'galo', at: [-20, 0, -14], r: 60 }],
    take: { from: [-1.35, 1.12, 1.55], to: [0.35, 1.52, 2.75], at: [-0.75, 0.86, 0.1], at2: [0.0, 1.40, -0.6], fov: 34, look: 'antigo', blur: 8, focus: [-0.8, 0.9, 0.1], focus2: [0, 1.5, -0.85], open: 1.9 },
    set: (s) => {
      stall(s); const { lucas, ivo } = friends(s, { act: 'talk', talks: 1 });
      return (t) => { lucas.eyes = s.w(0.46, 1.6 + 0.05 * Math.sin(t * 3), -0.8); ivo.eyes = Math.sin(t * 0.7) > 0.2 ? s.w(0.2, 0.9, 0.2) : s.w(-0.5, 1.6, -0.8); lucas.st.pitch = 0.05 * Math.max(0, Math.sin(t * 5.2)); ivo.st.pitch = 0.06 * Math.max(0, Math.sin(t * 5.6 + 1)); };
    },
  },
  {
    id: 'HS-02', at: VILLAGE, tunes: { calma: 0.35 }, hear: [...WIND],
    take: { from: [-0.10, 1.72, -2.35], to: [0.02, 1.62, -1.85], at: [0.05, 1.12, 1.0], fov: 38, look: 'antigo', blur: 7, focus: [0, 1.0, 2.0], focus2: [0, 1.1, 0.9] },
    set: (s) => {
      stall(s, { bare: true }); const { lucas, ivo } = friends(s), boy = s.man('tomas', 0.05, 5.0, 180, { child: true, size: 1.18 }), box = s.put('arca', 0, 1, 0, 0, 0.80), lid = s.put('arca_tampa', 0, 1, 0, 0, 0.80);
      return (t) => {
        const down = ramp(t, 3.5, 4.4), z = Math.max(1.08, 5.0 - t * 1.22);
        boy.pos.copy(s.g(0.05, 0, z)); boy.speed = z > 1.1 ? 1.22 : 0; if (boy.speed) boy.pos.sub(s.w(0, 0, 0)).add(s.w(0, 0, 0));
        const y = mix(0.62, 0.815, down), bz = mix(z - 0.42, 0.12, down);
        box.position.copy(s.w(0.04, 0, bz)).y = s.g(0, 0, 0).y + y; box.rotation.y = s.turn + Math.PI; lid.rotation.y = box.rotation.y; lid.position.copy(box.position).add(V(0, 0.344, 0)).add(V(0, 0, -0.216).applyAxisAngle(V(0, 1, 0), box.rotation.y));
        const c = box.position;
        boy.touch('L', t < 4.7 ? c.clone().add(V(-0.36, 0.17, 0.08).applyAxisAngle(V(0, 1, 0), s.turn)) : null, 1, { pole: [0.8, -0.8, -0.2] });
        // and then a hand for the money
        boy.touch('R', t < 4.7 ? c.clone().add(V(0.36, 0.17, 0.08).applyAxisAngle(V(0, 1, 0), s.turn)) : s.w(-0.22, 1.06, 0.52), 1, { pole: [-0.8, -0.8, -0.2] });
        boy.eyes = t < 4.6 ? s.w(0, 1.5, -0.8) : t < 6.2 ? s.w(-7, 1.2, 4) : s.w(-0.4, 1.55, -0.9);
        lucas.eyes = ivo.eyes = t < 4.8 ? s.w(0.05, 1.2, z) : t < 6 ? s.w(0, 0.9, 0.1) : s.w(0.05, 1.2, 1.1);
      };
    },
  },
  {
    id: 'HS-03', at: VILLAGE, tunes: { calma: 0.7 }, hear: [],
    take: { from: [0.0, 0.90, 0.16], to: [0.0, 0.90, 0.12], at: [0.0, 1.52, -0.52], fov: 66, look: 'lume', key: 0.95, blur: 5, focus: 0.9, hand: 0.004 },
    set: (s) => {
      const { lucas, ivo } = friends(s), gold = s.light(0, 0.95, 0.02, 0, 0xffc050, 0.03, 4), lid = s.slab(1.6, 0.03, 0.9, 'madeira', 0, 1.0, 0, 0, '#5a3f2a');
      s.slab(1.3, 0.10, 0.03, 'madeira', 0, 0.98, -0.20, 0, '#7a5638');
      lucas.st.pitch = ivo.st.pitch = 0.5; lucas.pos.copy(s.g(-0.33, 0, -0.78)); ivo.pos.copy(s.g(0.33, 0, -0.78));
      return (t) => {
        const k = ramp(t, 0.5, 2.2); lid.position.copy(s.w(0, 1.03 + 0.30 * k, 0.02 + 0.62 * k)); lid.rotation.set(-1.5 * k, s.turn, 0, 'YXZ'); gold.power = 3.6 * k;
        for (const m of [lucas, ivo]) { m.eyes = s.w(0, 0.82, 0.1); m.st.pitch = 0.42; m.touch('L', s.w(m === lucas ? -0.12 : 0.50, 0.99, -0.24), 1, { pole: [0.8, -0.3, -0.4] }); m.touch('R', s.w(m === lucas ? -0.50 : 0.12, 0.99, -0.24), 1, { pole: [-0.8, -0.3, -0.4] }); }
      };
    },
  },
  {
    id: 'HS-04', at: VILLAGE, tunes: { tensao: 0.45 }, hear: [...WIND],
    take: { from: [1.55, 1.58, 0.95], to: [1.28, 1.48, 0.72], at: [0.02, 1.13, -0.12], fov: 34, look: 'antigo', blur: 9, focus: [0, 1.15, 0.05] },
    set: (s) => {
      stall(s, { bare: true }); const { lucas, ivo } = friends(s), box = s.put('arca', 0, 0.812, 0.02, 180, 0.80), lid = s.put('arca_tampa', 0, 0.812 + 0.344, 0.236, 180, 0.80); void box;
      const gold = s.light(0, 1.15, 0.0, 0, 0xffc050, 0.03, 3);
      s.on(1.7, () => s.studio.snd.lift()); s.on(4.3, () => s.studio.snd.door(s.w(0, 1, 0), true, false));
      return (t) => {
        const open = t < 3.2 ? 0.55 * (1 - ramp(t, 0.8, 1.8)) : 0.62 * ramp(t, 3.9, 5.0);
        lid.rotation.set(-1.7 * open, s.turn + Math.PI, 0, 'YXZ'); gold.power = 2.2 * open;
        const e = V(0, 0.10, 0.46).applyAxisAngle(V(1, 0, 0), -1.7 * open).applyAxisAngle(V(0, 1, 0), s.turn + Math.PI).add(lid.position);
        const u = s.w(1, 0, 0).sub(s.w(0, 0, 0));
        lucas.touch('L', t < 3.6 ? e.clone().addScaledVector(u, -0.16) : s.w(-0.42, 1.05, -0.30), 1, { pole: [0.6, -0.3, -0.4] }); lucas.touch('R', t < 3.4 ? e.clone().addScaledVector(u, -0.34) : null, 1, { pole: [-0.8, -0.3, -0.4] });
        ivo.touch('R', t > 3.0 ? e.clone().addScaledVector(u, 0.12) : s.w(0.36, 1.02, -0.36), 1, { pole: [-0.5, -0.2, -0.5] });
        lucas.eyes = t < 3.0 ? s.w(0, 1.0, 0) : s.w(0.46, 1.6, -0.8); ivo.eyes = t < 3.0 ? s.w(-0.5, 1.6, -0.8) : s.w(0, 1.05, 0);
      };
    },
  },
  {
    id: 'HS-05', at: VILLAGE, tunes: { calma: 0.25 }, hear: [...WIND],
    take: { from: [0.3, 1.45, 3.4], to: [1.6, 1.75, 15.5], at: [-0.1, 1.25, 0], fov: 32, look: 'antigo', blur: 5, focus: [0, 1.2, 0], hand: 0.03, even: true },
    set: (s) => {
      stall(s); const l = s.man('jardineiro', -0.1, 1.05, 4), box = s.put('arca', 0, 1, 0, 0, 0.80), lid = s.put('arca_tampa', 0, 1, 0, 0, 0.80);
      s.on(0.1, () => s.studio.snd.engine('start'));
      return (t, k) => {
        const c = [mix(0.3, 1.6, k), mix(1.45, 1.75, k), mix(3.4, 15.5, k)], j = 0.012 * Math.sin(t * 17) * Math.sin(t * 5);
        // the chest rides on the seat, at the foot of the picture
        box.position.copy(s.w(c[0] + 0.34, c[1] - 0.66 + j, c[2] - 1.35)); box.rotation.y = s.turn + 0.35; lid.rotation.y = box.rotation.y; lid.position.copy(box.position).add(V(0, 0.344, -0.216).applyAxisAngle(V(0, 1, 0), box.rotation.y));
        l.eyes = s.w(c[0], 1.5, c[2]); s.studio.snd.engine('run', 1400 + 900 * k, 0.4, 4 + 8 * k); if (k > 0.96) s.studio.snd.engine('stop');
      };
    },
  },
  {
    id: 'HS-06', at: [6.3, 13.9, 180], tunes: { calma: 0.4, tensao: 0.25 }, hear: [{ kind: 'vento', at: [0, 1, -6], r: 26 }, { kind: 'relogio', at: [0.8, 2, -3], r: 9 }],
    take: { from: [0.55, 1.66, 4.5], to: [0.10, 1.36, 2.45], at: [0, 1.10, 0], at2: [-0.18, 1.16, -0.2], fov: 36, look: 'hoje', key: 0.78, blur: 6, focus: [0, 1.1, 0] },
    set: (s) => {
      s.put('cadeirao', 0, 0, -0.12, 0); const i = s.man('vip', 0, 0.02, 0, { act: 'sit', y: -0.04 }), a = s.man('convidada', -0.62, -0.52, 32, { talks: 0 }), m = s.put('mascara', 0, 0.80, 0.42, 180, 0.92), rag = s.slab(0.12, 0.02, 0.10, 'pano', 0, 0.9, 0.4, 0, '#d8d4c8');
      s.light(1.9, 2.0, 1.6, 5.2, 0xffd9a0, 0.01, 9);
      m.rotation.set(0.5, s.turn, 0, 'YXZ');
      return (t) => {
        const q = 0.055 * Math.sin(t * 4.2), p = s.w(q, 0.93, 0.44 + 0.03 * Math.cos(t * 4.2));
        rag.position.copy(p).y -= 0.015; i.touch('R', p.clone().add(V(0, 0.03, 0)), 1, { pole: [-0.8, -0.4, -0.3] }); i.touch('L', s.w(0.17, 0.82, 0.36), 1, { pole: [0.8, -0.4, -0.3] });
        a.touch('L', i.joint('armR', [-0.01, 0.075, 0.0]), ramp(t, 0.2, 1.2), { pole: [0.7, -0.6, -0.2] }); a.talks = t > 5.6 && t < 11 ? 1 : 0;
        i.eyes = s.w(0, 0.8, 0.45); a.eyes = t < 5.4 ? s.w(0, 0.9, 0.4) : i.joint('head', [0, 0.08, 0.08]);
      };
    },
  },
  {
    id: 'HS-07', at: [0.6, -20, 180], tunes: { calma: 0.6 }, hear: [...WIND],
    take: { from: [-0.75, 1.42, 7.6], to: [-0.62, 1.46, 6.6], at: [0.35, 1.35, 0], fov: 34, look: 'antigo', key: 0.95, blur: 5, focus: [0.3, 1.2, 0.5], focus2: [0.2, 1.2, 4.2] },
    set: (s) => {
      const a = s.man('convidada', 0.35, -3.6, 2, { speed: 0.92 }), bag = s.put('mala', 0, 0.5, 0, 0, 0.92);
      return (t) => { const h = a.palm('R'); bag.position.copy(h).y -= 0.425; bag.rotation.y = a.yaw + Math.PI / 2; a.touch('R', a.joint('hips', [-0.235, -0.20, 0.02 + 0.07 * Math.sin(t * 5)]), 1, { pole: [-0.4, 0, -1] }); a.eyes = t > 5.2 && t < 6.6 ? s.w(4, 1.4, -4) : s.w(0, 1.1, 30); };
    },
  },
  {
    id: 'HS-08', at: [6.3, 13.9, 180], floor: 0.4, hear: [{ kind: 'relogio', at: [0, 1.5, 0], r: 7 }],
    take: { from: [0.55, 1.62, 1.25], to: [0.26, 1.58, 0.82], at: [0, 1.50, 0], fov: 34, look: 'serao', key: 0.85, blur: 8, focus: [0, 1.5, 0.05] },
    set: (s) => {
      s.slab(4, 3.4, 0.06, 'parede', 0, 1.5, -0.12, 0, '#8d7f6e', 0.6);
      const c = s.put('relogio', 0, 1.55, 0, 0, 1.0), [h, m] = (s.studio.secret.hora ?? '10:20').split(':').map(Number), H = hands(s, c, h, m), i = s.man('vip', 0.62, 0.62, 218);
      s.light(-0.8, 2.2, 1.5, 4.5, 0xffd6a0, 0.02, 7);
      s.on(3.5, () => s.studio.snd.sources([], false));
      return (t) => {
        // it goes on ticking until a finger holds it
        const w = Math.min(t, 3.5), sec = Math.floor(w) + Math.min(1, (w % 1) * 12); H.set(h, m - (3 - sec) * 0.30);
        const tip = H.minute.position.clone().add(V(0, 0.115, 0.02).applyQuaternion(H.minute.quaternion));
        i.touch('R', tip.clone().lerp(s.w(0.42, 1.30, 0.46), 1 - ramp(t, 1.9, 3.4)).add(s.w(0.035, -0.055, 0.075).sub(s.w(0, 0, 0))), 1, { pole: [-0.4, -0.9, 0] }); i.eyes = c.position;
      };
    },
  },
  {
    id: 'HS-09', at: [140, -119], live: true, tunes: { tensao: 0.7 }, hear: [{ kind: 'vento', at: [-80, 32, 8], r: 60 }],
    take: { from: [-80, 33, 9], to: [-74, 29.5, 6], at: [2, 0, 0], at2: [-6, 1, -1], fov: 40, look: 'luar', key: 1.25, blur: 0, focus: 60, hand: 0.02 },
    set: (s) => {
      const R = s.studio.road, L = [0]; for (let i = 1; i < R.length; i++) L.push(L[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][2] - R[i - 1][2]));
      const at = (u: number) => { let i = 1; while (i < L.length - 1 && L[i] < u) i++; const k = (u - L[i - 1]) / (L[i] - L[i - 1]), a = R[i - 1], b = R[i]; return { p: V(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)), y: Math.atan2(b[0] - a[0], b[2] - a[2]) }; };
      const cars = [905, 944, 990, 1052, 1068, 1120].map((u, i) => { const o = s.put('jipe', 0, 0, 0), l = [-0.62, 0.62].map(() => s.glow(4.6, 0xffe2ae, 3.0)), c = ray(s, V(0, 0, 0), V(0, 0, 13), 0.3, 3.4, 0xffe2b0, 0.7); void c; const cone = s.group.children.at(-1)!; return { o, u: u % L[L.length - 1], l, cone, v: 7.5 + (i % 3) }; });
      return (t) => { for (const c of cars) { const q = at(c.u + t * c.v), f = V(Math.sin(q.y), 0, Math.cos(q.y)), r = V(f.z, 0, -f.x); c.o.position.copy(q.p).addScaledVector(r, -1.6); c.o.rotation.y = q.y; c.l.forEach((g, i) => g.position.copy(c.o.position).addScaledVector(f, 2.5).addScaledVector(r, i ? 0.62 : -0.62).add(V(0, 0.85, 0))); c.cone.position.copy(c.o.position).addScaledVector(f, 2.4).add(V(0, 0.9, 0)); c.cone.rotation.set(0.05, q.y, 0, 'YXZ'); } };
    },
  },
  {
    id: 'HS-10', at: [6.3, 13.9, 180], floor: 0.4, tunes: { tensao: 0.85 }, hear: [],
    take: { from: [0.34, 1.42, 0.50], to: [0.20, 1.26, 0.32], at: [0.0, 0.80, -0.12], at2: [-0.02, 0.80, -0.06], fov: 34, look: 'serao', key: 0.8, blur: 8, focus: [0, 0.8, -0.10] },
    set: (s) => {
      room(s, { wall: 'parede', tint: '#7a6e60' }); table(s, 0, 0, 1.6, 0.95, 0.76, 0, '#8e6a4c');
      s.page(0.30, 0.38, 2400, written(['Dário Fontes', 'Baltazar Moreira', 'Duarte Pimenta', 'Por fim, o Palanca.'], { struck: 3, head: 'CONTAS A FECHAR', size: 0.088 }), 0, 0.765, -0.12, { tilt: -90 });
      const i = s.man('vip', -0.06, -0.62, 0, { act: 'sit' }); i.st.pitch = 0.35; s.light(0.45, 1.55, 0.35, 3.4, 0xffcf96, 0.02, 6); s.lantern(-0.62, 0.76, -0.25, 1.2);
      s.on(5.2, () => s.studio.snd.click(0, 520, 0.8)); s.on(6.0, () => s.studio.snd.click(0, 520, 0.8)); s.on(6.8, () => s.studio.snd.click(0, 520, 0.8));
      return (t) => { const tap = [5.2, 6.0, 6.8].reduce((a, u) => Math.max(a, 1 - Math.abs(t - u) / 0.16), 0), k = ramp(t, 3.2, 4.8), y = 0.835 - 0.028 * Math.max(0, tap); i.touch('R', s.w(mix(-0.34, 0.03, k), y + 0.02, mix(-0.30, -0.185, k)), 1, { pole: [-0.8, -0.2, -0.3] }); i.touch('L', s.w(0.30, 0.80, -0.28), 1, { pole: [0.8, -0.3, -0.3] }); i.eyes = s.w(0, 0.76, -0.07); };
    },
  },
  {
    id: 'HS-11', at: [270, 9, -140], tunes: { calma: 0.5, festa: 0.16 }, hear: [...WIND, { kind: 'grilos', at: [3, 0, 3], r: 20 }],
    take: { from: [-1.05, 0.90, -0.75], to: [0.75, 1.45, -3.3], at: [-0.28, 0.72, 0.75], at2: [0.25, 2.55, 6], fov: 34, fov2: 40, look: 'alva', key: 0.95, blur: 9, focus: [-0.35, 0.8, 0.75], focus2: [0, 1.5, 0.7] },
    set: (s) => {
      const me = s.man('palanca', -0.15, 0.7, 0), car = s.put('jipe', 3.1, 0, 3.0, 40), lamp = s.small('candeeiro', 0, 0.7, 0, 20); void car;
      return (t) => { me.touch('R', me.joint('hips', [-0.24, -0.17, 0.05]), 1, { pole: [-0.4, 0, -1] }); lamp.position.copy(me.palm('R')).y -= 0.262; me.eyes = s.w(0.5, mix(1.5, 9, ramp(t, 3, 5.5)), 20); };
    },
  },
  {
    id: 'HS-12', at: [0, 3.2], tunes: { tensao: 0.75, festa: 0.35 }, hear: [...WIND],
    take: { from: [1.15, 1.58, -5.4], to: [0.72, 1.60, -2.1], at: [0.0, 1.55, 3.5], at2: [0.0, 1.58, 4], fov: 38, fov2: 30, look: 'tarde', blur: 7, focus: [0, 1.5, 0], focus2: [0, 1.6, 3.6], close: 0.1 },
    set: (s) => {
      const v = s.man('varela', -0.05, -2.7, 0), glint = s.glow(0.5, 0xffe0a8, 0);
      s.on(0.2, () => s.studio.door(s.w(0, 0, 3.2), s.w(0, 0, 6)));
      return (t) => {
        const z = v.pos.clone().sub(s.w(0, 0, 0)).dot(s.w(0, 0, 1).sub(s.w(0, 0, 0))); v.speed = z < 3.55 ? 0.95 : 0;
        // on the threshold he looks back, and the sun finds his glasses
        const k = ramp(t, 7.6, 8.6); v.eyes = k > 0 ? s.w(3.2, 1.7, -1.5) : s.w(0, 1.5, 12); v.yaw = s.turn + 1.2 * k;
        glint.position.copy(v.joint('head', [0.045, 0.085, 0.16])); (glint.material as THREE.SpriteMaterial).color.setHex(0xffe0a8).multiplyScalar(3.4 * Math.max(0, ramp(t, 8.5, 9.2)) * (0.8 + 0.2 * Math.sin(t * 9))); glint.scale.setScalar(0.16 + 0.42 * ramp(t, 8.6, 9.8));
        s.studio.door(s.w(0, 0, 3.6), s.w(0, 0, 6));
      };
    },
  },
];
export const needs = ['people/palanca', 'people/tomas', 'people/varela', 'people/vip', 'people/convidada', 'people/jardineiro', 'people/empregado', ...['relogio', 'radio', 'termo', 'panela', 'garrafao', 'lata', 'balde', 'arca', 'arca_tampa', 'cadeirao', 'mascara', 'mala', 'jipe'].map((n) => 'props/' + n)];
