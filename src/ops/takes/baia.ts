import { mix, ramp, type P3, type Shot } from '../cinema';
import { P } from '../tales/baia';

/** Four cases, one cup, and the hour at which the bay has the colour of gold. */
export const needs = ['people/mala1', 'people/mala2', 'people/mala3', 'people/mala4', 'people/faria', 'people/tavares', 'people/palanca', 'props/mala', 'props/taca'];
const SEA = [{ kind: 'mar', at: [0, -1, 8] as P3, r: 40 }], CROWD = [{ kind: 'gente', at: [0, 1.4, 3] as P3, r: 40 }];
/** A scene on the ring of the bay; forward is the water, unless it is turned. */
const on = (a: number, r: number, turn = 0): [number, number, number] => [...P(a, r), -a + turn] as [number, number, number];
export const baia: Shot[] = [
  { id: 'H5-01', at: [0, 0], live: true, tunes: { calma: 0.6 }, hear: SEA, take: { from: [-34, 9.5, 5], to: [-22, 6.0, 1.5], at: [60, 3, 14], fov: 46, blur: 2, even: true, focus: 60, open: 1.8 } },
  {
    id: 'H5-02', at: on(16, 132.6, 180), tunes: { tensao: 0.4, calma: 0.3 }, hear: SEA, take: { from: [-1.35, 1.28, 1.55], to: [1.05, 1.22, 1.45], at: [-0.75, 0.74, 0], at2: [0.75, 0.74, 0], fov: 34, blur: 9, focus: [0, 0.75, 0], even: true },
    set: (s) => { s.slab(3.0, 0.05, 0.7, 'madeira', 0, 0.52, 0, 0, '#8a6a4a'); for (const x of [-1.3, 1.3]) s.slab(0.10, 0.5, 0.6, 'madeira', x, 0.25, 0, 0, '#6a4e36'); [-1.05, -0.35, 0.35, 1.05].forEach((x, i) => s.put('mala', x, 0.545, 0, 3 - i * 2)); },
  },
  {
    id: 'H5-03', at: on(20, 139, 90), tunes: { tensao: 0.5 }, hear: CROWD, take: { from: [-1.2, 1.35, -5.2], to: [-0.9, 1.30, -4.0], at: [0, 1.0, 3], fov: 36, blur: 6, focus: [0, 1.0, 0], even: true },
    set: (s) => { const men = (['mala1', 'mala2', 'mala3', 'mala4'] as const).map((n, i) => s.man(n, -1.5 + i * 1.0, -1.4 + (i % 2) * 0.7, 0, { speed: 0.95 })), cases = men.map(() => s.put('mala', 0, 0, 0)); return (t) => { s.take.from = [-1.2, 1.35, -5.4 + t * 0.95]; s.take.to = undefined; s.take.at = [0, 1.0, 3 + t * 0.95]; s.take.focus = [0, 1.0, -1 + t * 0.95]; men.forEach((m, i) => { const h = m.joint(i % 2 ? 'handL' : 'handR', [0, 0, 0]); cases[i].position.copy(h).add(s.w(i % 2 ? 0.07 : -0.07, 0, 0).sub(s.w(0, 0, 0))).setY(h.y - 0.40); cases[i].rotation.y = m.yaw + Math.PI / 2; m.eyes = s.w(-1.5 + i, 1.5, 40); }); if (t > 4) men[2].eyes = s.w(6, 1.5, 4 + t); }; },
  },
  {
    id: 'H5-04', at: on(14, 162.6, 0), tunes: { tensao: 0.55 }, hear: CROWD, take: { from: [1.25, 1.62, 1.55], to: [0.95, 1.58, 1.25], at: [-0.02, 1.48, 0], fov: 34, blur: 9, focus: [0, 1.55, 0] },
    set: (s) => { const f = s.man('faria', 0, 0, 20, { act: 'phone', give: { phone: 'telemovel' } }); return (t) => { f.eyes = t < 3.4 ? s.w(-4, 1.4, 9) : s.w(mix(5, 1.5, ramp(t, 3.4, 5.4)), 1.4, 9); f.talks = t > 1 && t < 3 ? 1 : 0; }; },
  },
  { id: 'H5-05', at: on(-14, 138, 0), live: true, tunes: { festa: 0.9 }, hear: CROWD, take: { from: [9.5, 2.9, 6.5], to: [4.5, 2.2, 5.4], at: [0, 1.3, -2], fov: 44, blur: 3, even: true, focus: [0, 1.3, -1] } },
  {
    id: 'H5-06', at: on(12.5, 139, 180), tunes: { calma: 0.6 }, hear: SEA, take: { from: [1.7, 1.62, 0.55], to: [1.35, 1.56, 0.75], at: [-0.1, 1.42, 2.55], fov: 38, blur: 8, focus: [0, 1.45, 2.5] },
    set: (s) => { const m = s.man('tavares', 0.02, 2.72, 180, { act: 'cross' }); return (t) => { m.eyes = t < 5 ? s.w(0, 1.0, -0.8) : s.w(1.5, 1.6, 0.6); }; },
  },
  {
    id: 'H5-07', at: on(30, 131.4, 0), tunes: { calma: 0.35, tensao: 0.35 }, hear: SEA, take: { from: [-1.35, 1.66, -0.75], to: [-1.05, 1.64, -0.45], at: [0.1, 1.54, 0.1], fov: 34, blur: 8, focus: [0, 1.6, 0] },
    set: (s) => { const me = s.man('palanca', 0, 0, 12, { act: 'cross' }); return (t) => { me.eyes = t < 5.5 ? s.w(3, 1.4, 40) : s.w(-14, 1.4, 6); }; },
  },
  {
    id: 'H5-08', at: on(42, 139, 90), live: true, tunes: { tensao: 0.55, festa: 0.25 }, hear: CROWD, take: { from: [-0.5, 1.70, -2.2], to: [-0.4, 1.70, -1.6], at: [0.3, 1.5, 9], fov: 42, blur: 4, focus: [0, 1.5, 0.4], close: 0.9 },
    set: (s) => { const me = s.man('palanca', 0.2, 0, 2, { speed: 0.9 }); return (t) => { s.take.from = [-0.5, 1.7, -2.2 + t * 0.9]; s.take.to = undefined; s.take.at = [0.3, 1.5, 9 + t * 0.9]; s.take.focus = [0.2, 1.5, t * 0.9]; me.eyes = s.w(0.2, 1.7, 40); }; },
  },
];
