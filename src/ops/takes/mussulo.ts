import { mix, ramp, type P3, type Shot } from '../cinema';

/** A party every night, and what it is there to drown. */
export const needs = ['people/firmino', 'people/capanga', 'people/pescador', 'people/palanca', 'people/vip', 'people/zeca', 'props/taca', 'props/bote', 'props/motor'];
const SEA = [{ kind: 'mar', at: [0, -1, 10] as P3, r: 50 }];
export const mussulo: Shot[] = [
  { id: 'H4-01', at: [0, 0], live: true, tunes: { calma: 0.55, festa: 0.12 }, hear: SEA, take: { from: [-2.6, 4.4, -221], to: [-2.0, 2.7, -207], at: [1, 1.6, -150], fov: 34, blur: 3, focus: [0, 1, -196], even: true, open: 1.8 } },
  { id: 'H4-02', at: [0, 0], live: true, tunes: { festa: 0.9 }, take: { from: [-15, 3.0, -17], to: [-4, 2.4, -12.5], at: [2, 1.6, 6], fov: 46, blur: 3, focus: [0, 1.4, -2], even: true } },
  {
    id: 'H4-03', at: [4.6, 9.4, 200], live: true, tunes: { festa: 0.8, tensao: 0.3 }, take: { from: [1.7, 2.35, 2.1], to: [1.4, 2.3, 1.8], at: [-0.1, 2.0, -0.2], fov: 40, blur: 9, focus: [0, 1.6, 0] },
    set: (s) => { const d = s.man('zeca', 0, 0, 10, { y: 0.54, act: 'work' }); return (t) => { d.eyes = t > 3.4 && t < 6 ? s.w(4, 1.6, -4) : s.w(0.1, 1.2, 0.9); }; },
  },
  {
    id: 'H4-04', at: [48.4, 8.4, 0], tunes: { tensao: 0.55 }, take: { from: [1.75, 1.60, 2.0], to: [1.45, 1.50, 1.7], at: [0, 1.22, 0.2], fov: 38, blur: 9, focus: [0, 1.1, 0.2], look: 'lume', key: 0.8 },
    set: (s) => {
      s.slab(1.2, 0.05, 0.6, 'madeira', 0, 0.82, 0.55, 0, '#5a3a24'); s.slab(1.1, 0.8, 0.05, 'madeira', 0, 0.4, 0.8, 0, '#4a3020'); s.put('taca', 0.12, 0.845, 0.55, 190, 0.72); const h = s.slab(0.05, 0.05, 0.12, 'tinta', 0, 1.2, 0.5, 90, '#8d9296'), f = s.man('firmino', 0, 0, 0); s.light(0.6, 1.9, 0.6, 3.0, 0xffc080, 0.02, 5);
      let was = 1;
      return (t) => { const k = t < 6.2 ? Math.abs(Math.sin(t * 4.2)) : 1, y = 1.10 + 0.24 * k; f.touch('R', s.w(-0.02, y, 0.46), 1, { pole: [-0.8, -0.3, -0.3] }); f.touch('L', s.w(0.14, 1.02, 0.44), 1, { pole: [0.8, -0.6, -0.2] }); h.position.copy(s.w(0.02, y - 0.03, 0.54)); f.eyes = t < 6.2 ? s.w(0.1, 1.0, 0.55) : s.w(-4, 1.4, 1); if (k < 0.12 && was >= 0.12) s.studio.snd.tick(); was = k; };
    },
  },
  {
    id: 'H4-05', at: [43.0, 7.2, -90], tunes: { tensao: 0.7 }, take: { from: [1.6, 1.66, 2.6], to: [1.3, 1.62, 2.2], at: [0, 1.4, 0], fov: 36, blur: 8, focus: [0, 1.5, 0.2], look: 'frio' },
    set: (s) => { const g = s.man('capanga', 0.1, 0.4, 8, { act: 'cross' }); s.light(-1, 2.4, 1.4, 3, 0xffc890, 0, 6); return (t) => { g.eyes = s.w(mix(-3, 4, ramp(t, 1, 4)), 1.5, 8); }; },
  },
  {
    id: 'H4-06', at: [-2, -3.4], live: true, tunes: { festa: 0.55, tensao: 0.45 }, take: { from: [2.6, 1.66, -2.6], to: [1.8, 1.62, -1.9], at: [0, 1.5, 0.4], fov: 34, blur: 9, focus: [0, 1.55, 0.2] },
    set: (s) => { const h = s.man('vip', 0, 0.2, 0, { act: 'back' }); s.light(1.2, 2.4, -1.2, 2.2, 0xffe0b8, 0, 5); return () => { h.eyes = s.w(0, 1.5, 9); }; },
  },
  {
    id: 'H4-07', at: [3.4, -206.2, 0], live: true, tunes: { calma: 0.4, tensao: 0.3 }, hear: SEA, take: { from: [1.9, 1.7, -1.7], to: [1.5, 1.6, -1.2], at: [0, 1.25, 0.4], fov: 38, blur: 6, focus: [0, 1.3, 0.2] },
    set: (s) => { const a = s.man('pescador', 0, 0.1, 150), me = s.man('palanca', -0.9, -0.75, 40); s.light(1, 2.6, -0.6, 3, 0xffc890, 0, 6); return (t) => { a.eyes = t < 3.5 ? me.joint('head', [0, 0.05, 0]) : s.w(1, 0, 12); me.eyes = t < 4 ? a.joint('head', [0, 0.05, 0]) : s.w(1, 0.4, 14); a.talks = t > 0.6 && t < 5 ? 1 : 0; a.touch('L', s.w(-0.15, 1.1, -0.25), 1, { pole: [0.8, -0.8, 0] }); }; },
  },
  {
    id: 'H4-08', at: [22, -176, 62], floor: 3.15, tunes: { tensao: 0.7, festa: 0.15 }, hear: SEA, take: { from: [1.9, 1.9, -5.6], to: [1.2, 1.7, -4.8], at: [0, 0.9, 4], fov: 40, blur: 4, focus: [0, 1, -1.4], close: 1.0 },
    set: (s) => {
      const b = s.put('bote', 0, -0.13, 0, 0), m = s.put('motor', 0, 0.57, -3.02, 0), me = s.man('palanca', 0.42, -1.75, 0, { act: 'sit', y: 0.02 });
      return (t) => { const r = 0.02 * Math.sin(t * 1.1), y = 0.05 * Math.sin(t * 1.4); b.rotation.set(-0.05 + r, s.turn, r, 'YXZ'); b.position.y = s.g(0, 0, 0).y - 0.13 + y; m.position.y = s.g(0, 0, 0).y + 0.57 + y; me.touch('L', s.w(0.02, 0.79 + y, -2.32), 1, { pole: [0.6, -0.5, -0.5] }); me.eyes = s.w(-0.6, 1.0, 40); };
    },
  },
];
