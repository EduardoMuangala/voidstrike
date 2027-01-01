import * as THREE from 'three';
import { type P3, type Shot, type Stage } from '../cinema';
import { written } from './sets';

/** Twenty minutes without light, and fourteen flasks that cannot wait for so long. */
export const needs = ['people/doutora', 'people/convidada2', 'people/eletricista', 'people/fundidor', 'people/capanga', 'people/palanca', 'people/peixeira', 'people/relojoeiro', 'props/taca', 'props/molde'];
const NIGHT = [{ kind: 'grilos', at: [4, 1, 3] as P3, r: 20 }];
/** The cold chest of the health post, open, with fourteen small flasks that each carry a name. */
const chest = (s: Stage) => {
  s.slab(1.10, 0.76, 0.03, 'tinta', 0, 0.42, -0.30, 0, '#dfe5e4'); s.slab(1.10, 0.76, 0.03, 'tinta', 0, 0.42, 0.30, 0, '#dfe5e4'); s.slab(0.03, 0.76, 0.60, 'tinta', -0.55, 0.42, 0, 0, '#d3dad9'); s.slab(0.03, 0.76, 0.60, 'tinta', 0.55, 0.42, 0, 0, '#d3dad9');
  s.slab(1.04, 0.03, 0.56, 'tinta', 0, 0.62, 0, 0, '#a9bdc4'); s.slab(1.12, 0.05, 0.05, 'tinta', 0, 0.81, 0.31, 0, '#8fa6ad'); s.slab(1.12, 0.05, 0.05, 'tinta', 0, 0.81, -0.31, 0, '#8fa6ad');
  const lid = s.slab(1.10, 0.60, 0.05, 'tinta', 0, 1.11, -0.36, 0, '#e6ebea'); lid.rotation.x += 0.12;
  const glass = (x: number, z: number, i: number) => {
    const q = s.slab(0.1, 0.1, 0.1, 'tinta', x, 0.685, z, 0, '#e9f1f2') as THREE.Mesh; q.geometry.dispose(); q.geometry = new THREE.CylinderGeometry(0.026, 0.026, 0.085, 14);
    const c = s.slab(0.1, 0.1, 0.1, 'tinta', x, 0.738, z, 0, i % 3 ? '#2f6f9a' : '#c2452e') as THREE.Mesh; c.geometry.dispose(); c.geometry = new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12);
    const l = s.slab(0.1, 0.1, 0.1, 'pano', x, 0.682, z, 0, '#fff6d8') as THREE.Mesh; l.geometry.dispose(); l.geometry = new THREE.CylinderGeometry(0.0268, 0.0268, 0.038, 14);
  };
  for (let i = 0; i < 14; i++) glass(-0.39 + (i % 7) * 0.13, i < 7 ? -0.10 : 0.12, i);
};
export const rangel: Shot[] = [
  { id: 'H3-01', at: [0, 0], live: true, tunes: { calma: 0.5 }, hear: NIGHT, take: { from: [-26, 3.4, -1.2], to: [-15, 2.6, -0.8], at: [10, 1.6, 0.6], fov: 40, blur: 3, even: true, focus: [0, 1.4, 0], open: 1.6 } },
  {
    id: 'H3-02', at: [-17.4, 0.2, 180], tunes: { tensao: 0.45 }, hear: NIGHT, take: { from: [1.45, 1.70, 1.35], to: [1.18, 1.66, 1.12], at: [0.03, 1.40, 0.10], fov: 40, blur: 8, focus: [0.05, 1.3, 0.1], look: 'frio' },
    set: (s) => {
      const z = s.man('peixeira', 0, 0, 10, { size: 0.94 }); s.light(0.9, 2.2, 0.8, 2.4, 0xffd0a0, 0, 5);
      const p = s.page(0.24, 0.31, 800, written(['seg  20h30', 'ter  20h30', 'qua  20h30', 'qui  20h30', 'sex  20h30'], { head: 'A luz', size: 0.12 }), 0.07, 1.20, 0.36, { turn: 190, tilt: -38 }), pen = s.slab(0.008, 0.13, 0.008, 'tinta', 0, 1.2, 0.3, 0, '#1d3a6a');
      return (t) => { const w = 0.012 * Math.sin(t * 7) * (t < 5.5 ? 1 : 0); z.touch('L', s.w(0.19, 1.14, 0.32), 1, { pole: [0.7, -0.8, -0.2] }); z.touch('R', s.w(0.01 + w, 1.235, 0.27), 1, { pole: [-0.7, -0.8, -0.2] }); pen.position.copy(s.w(0.03 + w, 1.27, 0.325)); pen.rotation.set(0.5, s.turn, 0.35, 'YXZ'); z.eyes = t < 6 ? p.position : s.w(1.2, 1.7, 1.4); };
    },
  },
  {
    id: 'H3-03', at: [24.5, -13, 0], tunes: { calma: 0.45 }, take: { from: [0.95, 1.78, 2.75], to: [0.55, 1.70, 2.25], at: [0, 1.16, -0.1], fov: 40, blur: 6, focus: [0, 1.0, 0], look: 'frio', key: 0.9 },
    set: (s) => { chest(s); const d = s.man('doutora', -0.86, 0.18, 96, { size: 0.95 }), m = s.man('convidada2', 0.92, -0.22, -80, { size: 0.94 }); s.light(0, 1.0, 0, 1.6, 0xd8f0ff, 0, 2.4); return (t) => { d.eyes = m.eyes = s.w(0, 0.7, 0); d.touch('R', s.w(-0.55, 0.85, 0.20), 1, { pole: [-0.7, -0.7, -0.3] }); d.talks = t > 1 && t < 6 ? 1 : 0; }; },
  },
  {
    id: 'H3-04', at: [24.5, -13, 0], tunes: { tensao: 0.7 }, take: { from: [0.95, 1.40, 0.95], to: [0.66, 1.24, 0.70], at: [0.02, 0.74, 0], fov: 34, blur: 9, focus: [0, 0.72, 0], look: 'luar', key: 0.5 },
    set: (s) => { chest(s); const g = s.glow(0.10, 0xffb040, 1.4), l = s.light(0.40, 0.95, 0.30, 0.6, 0xffb060, 0, 2), d = s.man('doutora', -0.86, 0.18, 96, { size: 0.95 }); s.light(0, 0.95, 0, 0.7, 0xa8d0ff, 0, 1.6); g.position.copy(s.w(0.44, 0.70, 0.325)); return (t) => { d.eyes = s.w(0.44, 0.70, 0.32); d.touch('R', s.w(-0.55, 0.85, 0.20), 1, { pole: [-0.7, -0.7, -0.3] }); const on = Math.sin(t * (4 + t)) > 0; g.visible = on; l.power = on ? 0.7 : 0.15; }; },
  },
  {
    id: 'H3-05', at: [-32, 27, 200], tunes: { tensao: 0.5 }, hear: NIGHT, take: { from: [2.5, 1.9, 1.9], to: [2.1, 2.3, 1.6], at: [0.42, 2.7, 0], fov: 46, blur: 6, focus: [0.4, 2.6, 0.1], look: 'luar', key: 0.75 },
    set: (s) => {
      const b = s.man('eletricista', 0.45, 0.14, 180, { act: 'work', y: 1.7 }), ladder = [0.18, 0.72].map((x) => s.slab(0.05, 3.0, 0.05, 'madeira', x, 1.48, -0.10, 0, '#a98556')); for (let i = 0; i < 8; i++) ladder.push(s.slab(0.56, 0.035, 0.045, 'madeira', 0.45, 0.30 + i * 0.345, -0.10, 0, '#a98556'));
      // the post, with its box and the cable that should not be there
      s.slab(0.20, 6.2, 0.20, 'madeira', 0.45, 3.0, -0.30, 0, '#6d5a46'); s.slab(1.7, 0.10, 0.10, 'madeira', 0.45, 5.6, -0.30, 0, '#6d5a46'); s.slab(0.46, 0.62, 0.20, 'tinta', 0.45, 3.45, -0.14, 0, '#7c8a90'); s.slab(0.035, 3.0, 0.035, 'tinta', 0.62, 1.5, -0.24, 0, '#15171a');
      const f = s.light(0.3, 3.2, 0.2, 0, 0xc0dcff, 0, 9), zap = 7.5, wakes = 8.1;
      s.on(zap, () => { s.studio.snd.zap(s.w(0.4, 3, 0)); });
      // the next thing he knows is the ground, and his leg
      s.on(wakes, () => { b.y = -0.42; b.pos.copy(s.g(0.45, 0, 1.0)); b.yaw = s.turn + 0.35; b.act('sit', true); s.cut({ from: [2.2, 1.15, 3.3], to: [1.95, 1.05, 3.0], at: [0.5, 0.52, 1.3], fov: 40, blur: 7, focus: [0.5, 0.7, 1.1], look: 'luar', key: 0.75 }); });
      return (t) => {
        f.power = t > zap && t < zap + 0.45 ? 26 * Math.random() : 0;
        if (t < wakes) { b.eyes = s.w(0.4, 3.4, -0.1); b.touch('R', s.w(0.34, 3.22 + 0.02 * Math.sin(t * 6), -0.01), 1, { pole: [0.7, -0.7, 0.3] }); b.touch('L', s.w(0.75, 2.72, -0.04), 1, { pole: [-0.7, -0.7, 0.3] }); return; }
        const q = b.joint('shinR', [0, -0.05, 0.10]); b.touch('R', q, 1, { pole: [-0.7, -0.4, -0.2] }); b.touch('L', b.joint('shinR', [0.05, -0.16, 0.10]), 1, { pole: [0.7, -0.4, -0.2] });
        b.eyes = t < wakes + 1.6 ? q : s.w(2.6, 1.3, 4);
      };
    },
  },
  {
    id: 'H3-06', at: [30.4, 21.6, 180], tunes: { tensao: 0.7 }, hear: [{ kind: 'fogo', at: [1, 1, 1], r: 10 }], take: { from: [-2.0, 1.55, 2.2], to: [-1.5, 1.45, 1.8], at: [0, 1.1, 0], fov: 38, blur: 8, focus: [0, 1.2, 0], look: 'lume', key: 0.85 },
    set: (s) => { const b = s.man('fundidor', 0, -0.2, -20, { act: 'work' }); s.slab(1.3, 0.8, 0.6, 'madeira', -0.1, 0.4, 0.45, 0, '#4a3426'); s.put('molde', -0.42, 0.8, 0.5, 200, 0.7); s.put('taca', 0.28, 0.8, 0.45, 190, 0.8); s.light(1.2, 0.9, -0.6, 7, 0xff7a30, 0.2, 7); return () => { b.eyes = s.w(0.25, 1.0, 0.45); }; },
  },
  {
    id: 'H3-07', at: [30.4, 21.6, 180], tunes: { tensao: 0.55 }, take: { from: [0.62, 1.30, 1.05], to: [0.42, 1.20, 0.82], at: [0, 0.98, 0.1], fov: 34, blur: 9, focus: [0, 1.0, 0.1], look: 'lume', key: 0.8 },
    set: (s) => { s.slab(1.6, 0.8, 0.8, 'madeira', 0, 0.4, 0, 0, '#4a3426'); s.put('molde', -0.08, 0.8, -0.05, 160, 0.62); const bits: [number, number, number][] = [[0.34, 0.2, 40], [0.42, -0.1, 80], [-0.44, 0.24, 12], [0.22, 0.28, 130]]; for (const [x, z, a] of bits) s.slab(0.14, 0.07, 0.11, 'barro', x, 0.835, z, a, '#cfc8b8'); s.light(1.0, 1.5, 0.9, 3.4, 0xffa050, 0.1, 5); },
  },
  {
    id: 'H3-08', at: [6.4, -16.5, 0], live: true, tunes: { tensao: 0.6, calma: 0.2 }, hear: NIGHT, take: { from: [-0.55, 1.70, -2.2], to: [-0.45, 1.72, -1.5], at: [0.3, 1.6, 9], fov: 42, blur: 4, focus: [0, 1.6, 0.6], close: 0.8 },
    set: (s) => { const me = s.man('palanca', 0.2, 0, 2, { speed: 0.9 }); return () => { me.eyes = s.w(0.2, 2.2, 30); }; },
  },
];
