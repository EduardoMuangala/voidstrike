import * as THREE from 'three';
import { mix, ramp, type P3, type Shot, type Stage } from '../cinema';
import { written } from './sets';

/** Twenty minutes without light, and a very small person who cannot wait for so long. */
export const needs = ['people/doutora', 'people/convidada2', 'people/eletricista', 'people/fundidor', 'people/capanga', 'people/palanca', 'people/peixeira', 'people/relojoeiro', 'props/taca', 'props/molde'];
const NIGHT = [{ kind: 'grilos', at: [4, 1, 3] as P3, r: 20 }];
const crib = (s: Stage) => { s.slab(0.9, 0.7, 0.5, 'tinta', 0, 0.45, 0, 0, '#d8dcd8'); s.slab(0.82, 0.05, 0.44, 'pano', 0, 0.83, 0, 0, '#f0ece0'); for (const [x, r, l, c] of [[0.02, 0.075, 1.9, '#e8b0a8'], [-0.17, 0.052, 1.05, '#7a4a34']] as [number, number, number, string][]) { const q = s.slab(0.1, 0.1, 0.1, 'pano', x, 0.90, 0, 8, c) as THREE.Mesh; q.geometry.dispose(); q.geometry = new THREE.SphereGeometry(r, 18, 12).scale(l, 0.9, 1); } for (const [x, z] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]]) s.slab(0.02, 0.36, 0.02, 'tinta', x, 1.0, z, 0, '#aebcbc'); for (const z of [-0.22, 0.22]) s.slab(0.86, 0.02, 0.02, 'tinta', 0, 1.18, z, 0, '#aebcbc'); };
export const rangel: Shot[] = [
  { id: 'H3-01', at: [0, 0], live: true, tunes: { calma: 0.5 }, hear: NIGHT, take: { from: [-26, 3.4, -1.2], to: [-15, 2.6, -0.8], at: [10, 1.6, 0.6], fov: 40, blur: 3, even: true, focus: [0, 1.4, 0], open: 1.6 } },
  {
    id: 'H3-02', at: [-17.4, 0.2, 180], tunes: { tensao: 0.45 }, hear: NIGHT, take: { from: [1.6, 1.62, 1.6], to: [1.2, 1.56, 1.25], at: [0, 1.34, 0], fov: 36, blur: 8, focus: [0, 1.4, 0], look: 'frio' },
    set: (s) => { const z = s.man('peixeira', 0, 0, 20, { size: 0.94 }); s.light(0.9, 2.2, 0.8, 2.4, 0xffd0a0, 0, 5); s.page(0.34, 0.42, 800, written(['+ + + + +', '+ + + + +', '+ + + + +', '+ + + + + +'], { head: '20h30' }), 0.12, 1.30, 0.42, { turn: 20 }); return (t) => { z.touch('R', s.w(0.05 + 0.02 * Math.sin(t * 5), 1.32, 0.40), 1, { pole: [-0.7, -0.7, -0.2] }); z.eyes = s.w(0.12, 1.3, 0.42); }; },
  },
  {
    id: 'H3-03', at: [24.5, -13, 0], tunes: { calma: 0.45 }, take: { from: [1.3, 1.62, 1.25], to: [0.75, 1.42, 0.85], at: [0, 0.98, 0], fov: 38, blur: 9, focus: [0, 0.95, 0], look: 'frio', key: 0.9 },
    set: (s) => { crib(s); const d = s.man('doutora', -0.75, -0.5, 60, { size: 0.95 }), m = s.man('convidada2', 0.15, -0.95, 0, { size: 0.94 }); s.light(0, 1.6, 0.1, 1.5, 0xffe0b0, 0, 3); return (t) => { d.eyes = m.eyes = s.w(0, 0.9, 0); m.touch('L', s.w(0.12, 1.02, -0.26), ramp(t, 1, 2.4), { pole: [0.7, -0.7, -0.2] }); }; },
  },
  {
    id: 'H3-04', at: [24.5, -13, 0], tunes: { tensao: 0.7 }, take: { from: [0.95, 1.36, 0.9], to: [0.6, 1.2, 0.62], at: [0.02, 0.98, 0], fov: 34, blur: 9, focus: [0, 0.95, 0], look: 'luar', key: 0.5 },
    set: (s) => { crib(s); const g = s.glow(0.10, 0x50ff80, 1.4), l = s.light(0.36, 1.12, 0.26, 0.5, 0x60ffa0, 0, 2), d = s.man('doutora', -0.6, -0.62, 40, { size: 0.95 }); g.position.copy(s.w(0.36, 0.72, 0.26)); return (t) => { d.eyes = s.w(0.36, 0.72, 0.26); l.power = 0.5 + 0.12 * Math.sin(t * 5); g.visible = t < 7 || Math.sin(t * 14) > 0; }; },
  },
  {
    id: 'H3-05', at: [-6.4, 15, 90], live: true, tunes: { tensao: 0.5 }, hear: NIGHT, take: { from: [2.6, 1.1, 1.6], to: [2.2, 1.3, 1.4], at: [0.4, 2.0, 0], at2: [0.4, 0.5, 0.6], fov: 44, blur: 6, focus: [0.4, 1.6, 0.2], look: 'luar', key: 0.6 },
    set: (s) => { const b = s.man('eletricista', 0.45, 0.10, 180, { act: 'work', y: 1.7 }); s.on(3.3, () => { s.studio.snd.zap(s.w(0.4, 3, 0)); }); const f = s.light(0.3, 3.2, 0.2, 0, 0xc0dcff, 0, 9); return (t) => { b.eyes = s.w(0.2, 4.2, -0.4); f.power = t > 3.25 && t < 3.7 ? 26 * Math.random() : 0; if (t > 3.6) { const k = ramp(t, 3.6, 4.3); b.y = mix(1.7, 0, k * k); b.act('up'); } }; },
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
