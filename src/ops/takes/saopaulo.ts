import * as THREE from 'three';
import { mix, ramp, type P3, type Shot, type Stage } from '../cinema';

/** The goldsmith who said no twice, and the apprentice who scratches his mark into pillars. */
const HALL = [{ kind: 'gente', at: [0, 1.4, 4] as P3, r: 40 }];
export const needs = ['people/firmino', 'people/nando', 'people/capanga', 'people/capanga2', 'people/candimba', 'people/palanca', 'people/cozinheira', 'props/arca'];
/** Two horns, one long and one short, as they are cut into gold, iron and plaster. */
export function horns(g: CanvasRenderingContext2D, x: number, y: number, r: number, k = 1, broken = false) {
  g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r * 0.25, y - r * 0.5 * k, x + r * 0.9 * k, y - r * 0.5 * k, x + r * 1.15 * k, y - r * 1.15 * k); g.stroke();
  g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - r * 0.2, y - r * 0.32 * k, x - r * 0.52 * k, y - r * 0.3 * k, x - r * 0.62 * k, y - r * 0.66 * k); g.stroke();
  if (broken) { g.clearRect(x + r * 0.62, y - r * 0.86, r * 0.16, r * 0.4); }
}
/** A narrow iron bed that somebody left in a hurry. */
function bed(s: Stage, x: number, z: number) {
  const soft = (w: number, h: number, d: number, at: P3, tint: string, turn: number, lump: number) => { const q = s.slab(0.1, 0.1, 0.1, 'pano', at[0], at[1], at[2], turn, tint) as THREE.Mesh, g = new THREE.BoxGeometry(w, h, d, 22, 4, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / (w / 2), c = p.getZ(i) / (d / 2), r = (1 - Math.pow(Math.abs(a), 6)) * (1 - Math.pow(Math.abs(c), 8)); p.setY(i, p.getY(i) * (0.35 + 0.65 * r) + lump * (Math.sin(a * 5 + c * 3) * Math.sin(c * 7 - a * 2) + 0.5 * Math.sin(a * 11 - c * 9)) * (p.getY(i) > 0 ? 1 : 0.4)); } g.computeVertexNormals(); q.geometry.dispose(); q.geometry = g; };
  for (const e of [-1, 1]) { for (const i of [-1, 1]) s.slab(0.035, e < 0 ? 1.0 : 0.72, 0.035, 'tinta', x + i * 0.5, e < 0 ? 0.5 : 0.36, z + e * 1.02, 0, '#3a4148'); s.slab(1.0, 0.03, 0.03, 'tinta', x, e < 0 ? 0.98 : 0.70, z + e * 1.02, 0, '#3a4148'); for (let i = -3; i < 4; i++) s.slab(0.016, e < 0 ? 0.56 : 0.30, 0.016, 'tinta', x + i * 0.13, e < 0 ? 0.70 : 0.55, z + e * 1.02, 0, '#3a4148'); }
  for (const i of [-1, 1]) s.slab(0.04, 0.05, 2.04, 'tinta', x + i * 0.49, 0.32, z, 0, '#3a4148');
  soft(0.98, 0.17, 1.98, [x, 0.42, z], '#cfc7b4', 0, 0.004); soft(0.56, 0.15, 0.36, [x - 0.03, 0.56, z - 0.74], '#e8e2d4', 7, 0.006); soft(0.92, 0.10, 1.05, [x + 0.24, 0.52, z + 0.42], '#7a2c22', 16, 0.022);
}
const bench = (s: Stage) => s.light(0.35, 1.75, -0.2, 6, 0xffc890, 0.03, 6);
export const saopaulo: Shot[] = [
  {
    id: 'H2-01', at: [-31.5, 2.75, -90], tunes: { calma: 0.6 }, hear: HALL, take: { from: [-1.75, 1.60, 2.15], to: [-1.42, 1.54, 1.98], at: [0.06, 1.36, 0.98], fov: 36, look: 'lume', key: 0.95, blur: 11, focus: [0, 1.4, 1.0], open: 1.4 },
    set: (s) => { const m = s.man('firmino', 0.02, 0.95, 0, { act: { work: 1 } }); bench(s); s.light(-0.7, 1.05, 1.9, 2.4, 0xff7a30, 0.22, 4); return (t) => { m.eyes = t < 5 ? s.w(0.05, 0.86, 1.6) : s.w(0.9, 1.35, 0.4); }; },
  },
  {
    id: 'H2-02', at: [0, 0], floor: 90, tunes: { calma: 0.5 }, take: { from: [0.1, 0.55, 0.75], to: [0, 0.42, 0.52], at: [0, 0, 0.02], fov: 32, look: 'lume', key: 0.8, blur: 10, focus: [0, 0, 0] },
    set: (s) => {
      s.slab(3, 0.1, 2, 'madeira', 0, -0.05, 0, 0, '#4a2f1e');
      s.page(0.34, 0.34, 1500, (g, t) => { const w = g.canvas.width; g.clearRect(0, 0, w, w); g.fillStyle = '#c99a3a'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.42, 0, 7); g.fill(); g.strokeStyle = '#8a5f16'; g.lineWidth = w * 0.018; g.stroke(); g.lineCap = 'round'; g.lineWidth = w * 0.035; g.strokeStyle = '#5e3c08'; const k = ramp(t, 1.1, 1.35); if (k > 0) horns(g, w * 0.46, w * 0.66, w * 0.27, k); }, 0, 0.012, 0, { tilt: -90, live: true, clear: true });
      const p = s.slab(0.03, 0.30, 0.03, 'madeira', 0, 0.2, 0, 0, '#c9ccd0'); s.light(0.5, 0.9, 0.5, 2.4, 0xffd8a0, 0.02, 3);
      return (t) => { const d = Math.max(0, Math.abs(t - 1.15) - 0.12); p.position.copy(s.w(0.02, 0.165 + Math.min(0.6, d * 0.9), 0)); p.visible = t < 3; };
    },
  },
  {
    id: 'H2-03', at: [-27.2, 3.1, 90], tunes: { tensao: 0.5 }, hear: HALL, take: { from: [2.5, 1.62, 1.35], to: [2.1, 1.58, 1.05], at: [-0.1, 1.42, -0.55], fov: 34, look: 'frio', blur: 8, focus: [0, 1.5, -0.8] },
    set: (s) => { const f = s.man('firmino', -0.2, -1.35, 0, { act: 'cross' }), a = s.man('candimba', 0.15, 0.15, 184, { talks: 1 }), b = s.man('capanga2', 1.0, 0.35, 206, { act: 'cross' }); return (t) => { a.talks = t < 4.8 ? 1 : 0; f.talks = t > 6.2 && t < 7.2 ? 1 : 0; a.eyes = b.eyes = s.w(-0.2, 1.6, -1.35); f.eyes = s.w(0.15, 1.65, 0.15); if (t > 6.3) f.st.look = 0.35 * Math.sin((t - 6.3) * 7) * Math.max(0, 1 - (t - 6.3) / 1.4); }; },
  },
  {
    id: 'H2-04', at: [-26.8, -1, 180], live: true, tunes: { calma: 0.4, tensao: 0.35 }, hear: HALL, take: { from: [-0.9, 1.5, -6.0], to: [-0.7, 1.55, -5.2], at: [0.05, 1.35, 4], fov: 36, look: 'antigo', blur: 6, focus: [0, 1.3, 1], even: true },
    set: (s) => { const f = s.man('firmino', 0, -1.4, 0, { speed: 0.85 }); const a = s.man('capanga', 1.35, -4.4, -8); return (t) => { f.eyes = s.w(0, 1.5, 20); a.eyes = s.w(0, 1.4, -1.4 + t * 0.85); s.take.focus = [0, 1.3, -1.4 + t * 0.85]; }; },
  },
  {
    id: 'H2-05', at: [0, 0], floor: 60, tunes: { tensao: 0.7 }, hear: [{ kind: 'grilos', at: [3, 1, 2], r: 12 }], take: { from: [2.3, 1.75, 2.1], to: [1.95, 1.6, 1.75], at: [-0.1, 0.62, -0.3], fov: 38, look: 'luar', key: 0.5, blur: 7, focus: [0, 0.7, 0] },
    set: (s) => {
      s.slab(6, 0.1, 6, 'barro', 0, -0.05, 0, 0, '#8a7a6a'); s.slab(6, 3.2, 0.1, 'barro', 0, 1.6, -1.5, 0, '#a99a84'); s.slab(0.1, 3.2, 6, 'barro', -1.9, 1.6, 0, 0, '#a99a84');
      bed(s, -0.6, -0.3); s.slab(0.4, 0.55, 0.4, 'madeira', 0.45, 0.27, -1.0, 0, '#5a3a24');
      const l = s.light(0.45, 1.5, -0.9, 0, 0xffc080, 0, 8), g = s.glow(0.5, 0xffc080, 0.8); g.position.copy(s.w(0.45, 0.72, -1.0)); g.visible = false;
      return (t) => { const on = t > 4.2 && (t > 4.9 || Math.sin(t * 60) > 0.2); l.power = on ? 9 : 0; g.visible = on; };
    },
  },
  {
    id: 'H2-06', at: [-26.6, -6.5, 0], tunes: { tensao: 0.75 }, take: { from: [1.1, 1.25, 8.4], to: [0.8, 1.35, 11.5], at: [0, 1.2, 0], at2: [0, 1.25, 7], fov: 40, look: 'alva', blur: 6, focus: [0, 1.2, 3], hand: 0.05, even: true },
    set: (s) => { const n = s.man('nando', 0, -4.2, 0, { speed: 2.6 }); return (t) => { s.take.focus = [0, 1.2, -4.2 + t * 2.6]; s.take.at = [0, 1.2, -4.2 + t * 2.6]; s.take.at2 = undefined; s.take.from = [1.1, 1.3, 4.6 + t * 1.9]; s.take.to = undefined; n.eyes = Math.sin(t * 1.6) > 0.55 ? s.w(-3, 1.4, -12) : s.w(0, 1.4, 30); }; },
  },
  { id: 'H2-07', at: [0, 2], live: true, tunes: { festa: 0.35, calma: 0.35 }, hear: HALL, take: { from: [15.5, 5.4, 10.5], to: [6, 4.4, 9.5], at: [-6, 1.2, -4], at2: [-10, 1.1, -3], fov: 46, blur: 2, even: true, look: 'tarde' } },
  {
    id: 'H2-08', at: [3.6, 3, 180], tunes: { calma: 0.35, tensao: 0.35 }, take: { from: [-1.05, 1.62, -1.15], to: [-0.82, 1.56, -0.92], at: [0.05, 1.42, -0.28], fov: 32, look: 'frio', blur: 9, focus: [0, 1.45, -0.26] },
    set: (s) => {
      const n = s.man('nando', 0.12, -0.78, 0, {}), chalk = s.slab(0.014, 0.075, 0.014, 'pano', 0, 1.4, -0.3, 0, '#4a382a');
      s.page(0.30, 0.30, 900, (g, t) => { const w = g.canvas.width; g.clearRect(0, 0, w, w); g.strokeStyle = '#3a2c20'; g.lineCap = 'round'; g.lineWidth = w * 0.03; const k = ramp(t, 0.5, 3.4); if (k > 0) horns(g, w * 0.42, w * 0.68, w * 0.34, k); for (let i = 0; i < 3; i++) if (t > 4.2 + i * 0.5) { g.beginPath(); g.arc(w * (0.34 + i * 0.12), w * 0.84, w * 0.022, 0, 7); g.fillStyle = '#3a2c20'; g.fill(); } }, 0, 1.48, -0.246, { turn: 180, live: true, clear: true });
      return (t) => { const k = ramp(t, 0.5, 3.4), x = mix(0.05, -0.08, k) + 0.014 * Math.sin(t * 9), y = mix(1.40, 1.56, k), off = ramp(t, s.long - 1.3, s.long - 0.4); n.touch('R', s.w(x + 0.035, y - 0.05, -0.345), 1 - off, { pole: [-0.7, -0.7, -0.3] }); chalk.position.copy(s.w(x + 0.012, y - 0.018, -0.292)); chalk.rotation.set(-0.7, s.turn, 0.5, 'YXZ'); chalk.visible = off < 0.05; n.eyes = t < s.long - 2 ? s.w(0, 1.45, -0.2) : s.w(-3, 1.5, -4); };
    },
  },
  {
    id: 'H2-09', at: [-1.2, -5.6, 180], live: true, tunes: { tensao: 0.7 }, hear: HALL, take: { from: [1.5, 1.6, 2.2], to: [1.15, 1.55, 1.8], at: [0, 1.3, 0], fov: 35, blur: 7, focus: [0, 1.35, 0.1] },
    set: (s) => {
      const a = s.man('capanga', 0, 0.62, 186, { talks: 1 }), b = s.man('cozinheira', 0.05, -0.62, 4, { size: 0.94 }), c = s.man('capanga2', -0.9, 0.9, 150, { act: 'cross' });
      const p = s.page(0.16, 0.21, 900, (g) => { const w = g.canvas.width, h = g.canvas.height; g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d93a0'; g.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.72); g.fillStyle = '#5a3a28'; g.beginPath(); g.ellipse(w / 2, h * 0.36, w * 0.17, h * 0.17, 0, 0, 7); g.fill(); g.fillStyle = '#1e5a3a'; g.beginPath(); g.ellipse(w / 2, h * 0.76, w * 0.36, h * 0.22, 0, Math.PI, 0); g.fill(); g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(w / 2, h * 0.26, w * 0.18, h * 0.10, 0, Math.PI, 0); g.fill(); }, 0.10, 1.32, 0.18, { turn: 200 });
      return (t) => { a.touch('R', p.position, 1, { pole: [-0.6, -0.8, -0.2] }); a.eyes = s.w(0.05, 1.5, -0.62); b.eyes = t < 3.4 ? p.position : s.w(1.4, 1.5, 1.5); if (t > 3.8) b.st.look = 0.3 * Math.sin((t - 3.8) * 8) * Math.max(0, 1 - (t - 3.8) / 1.3); c.eyes = s.w(4, 1.5, -3); };
    },
  },
  {
    id: 'H2-10', at: [-1.6, -19, 0], live: true, tunes: { tensao: 0.6, calma: 0.2 }, hear: HALL, take: { from: [-0.55, 1.68, -1.5], to: [-0.45, 1.70, -1.15], at: [0.3, 1.75, 8], fov: 42, blur: 4, focus: [0, 1.6, 0], close: 0.9 },
    set: (s) => { const me = s.man('palanca', 0.2, 0, 2); return () => { me.eyes = s.w(0.2, 2.6, 20); }; },
  },
];
