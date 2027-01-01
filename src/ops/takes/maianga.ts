import { ease, mix, ramp, type P3, type Shot, type Stage } from '../cinema';
import { country, town } from './maps';

/** How the season begins: a town that never quite sleeps, a thread through seven parts of it, and where the thread leads. */
const STREET = [{ kind: 'gente', at: [-14, 1.4, 4] as P3, r: 26 }];
export const needs = ['people/palanca', 'people/jardineiro', 'people/luzia', 'people/cozinheira', 'people/empregada', 'people/convidada2', ...['mala', 'taca', 'radio', 'molde', 'cofre', 'cofre_porta'].map((n) => 'props/' + n)];
/** A sheet that fills the picture, far above the town. */
const sheet = (id: string, draw: (g: CanvasRenderingContext2D, t: number) => void, o: Partial<Shot> = {}, drift = 0.05): Shot => ({
  id, at: [0, 0], floor: 90, tunes: { calma: 0.45, tensao: 0.3 }, take: { from: [-drift, 0, 3], to: [drift, 0.02, 2.93], at: [-drift, 0, 0], at2: [drift, 0, 0], fov: 30, blur: 0, focus: 3, hand: 0, key: 1 },
  set: (s) => { s.page(3.5, 1.97, 390, draw, 0, 0, 0, { shine: 0.62, live: true }); }, ...o,
});
/** Somebody carries this in his hand. */
const inHand = (s: Stage, m: ReturnType<Stage['man']>, model: string, at: P3, turn: P3 = [0, 0, 0], size = 1) => m.wear(s.put(model, 0, 0, 0), 'handR', at, turn, size);

export const maianga: Shot[] = [
  { id: 'H1-01', at: [0, -4], live: true, tunes: { calma: 0.6, festa: 0.25 }, hear: STREET, take: { from: [35, 15, -31], to: [21, 9.5, -27], at: [-8, 2.5, 6], at2: [-12, 1.5, 2], fov: 47, fov2: 42, blur: 2, even: true, open: 1.6, look: 'tarde' } },
  {
    id: 'H1-02', at: [26, -21.5, -90], live: true, tunes: { calma: 0.6 }, hear: STREET, take: { from: [-1.25, 0.9, -3.6], to: [-0.95, 1.35, -2.2], at: [0.1, 1.15, 6], fov: 40, look: 'antigo', blur: 5, focus: [0, 1.2, 0], hand: 0.012, even: true },
    set: (s) => { const me = s.man('palanca', 0, -1.2, 0, { speed: 1.0 }); inHand(s, me, 'mala', [-0.05, -0.43, 0.02], [0, Math.PI / 2, 0], 0.92); return (t) => { s.take.from = [-1.35, 0.95, -4.0 + t * 0.96]; s.take.to = undefined; s.take.at = [0.05, 1.12, 4 + t]; s.take.focus = [0, 1.2, -1.2 + t]; me.eyes = s.w(mix(2.2, -2.0, ease((t - 1) / 5)), 2.4, 14 + t); }; },
  },
  {
    // three lessons, one after the other: to greet, to haggle, to walk in the dark
    id: 'H1-03', at: [-6.2, -12.6, 180], live: true, tunes: { calma: 0.6 }, hear: STREET, take: { from: [1.75, 1.55, 2.5], to: [1.45, 1.55, 2.1], at: [0, 1.28, 0], fov: 36, look: 'tarde', blur: 8, focus: [0, 1.4, 0] },
    set: (s) => {
      const me = s.man('palanca', 0.05, -1.9, 0, { speed: 0.9 }), lady = s.man('cozinheira', -0.45, 1.15, 168, { size: 0.94 }), seller = s.man('empregada', 0.05, -30, 0, { size: 0.94 });
      const shop = [s.slab(1.5, 0.06, 0.62, 'madeira', 0, 0.82, 0, 0, '#a07c58'), s.slab(1.4, 0.80, 0.05, 'madeira', 0, 0.40, 0.22, 0, '#7c6048'), s.put('radio', 0.42, 0.85, 0, 20, 0.9), s.put('mala', -0.42, 0.85, 0.02, 84, 0.6)];
      const second = 5.1, third = 7.6; let at = 0;
      const stand = (n: number) => { at = n; shop.forEach((o) => { o.visible = n === 1; }); seller.root.visible = n === 1; lady.root.visible = n === 0; };
      s.on(0, () => stand(0));
      s.on(second, () => { stand(1); me.speed = 0; me.pos.copy(s.g(0, 0, 0.66)); me.yaw = s.turn + Math.PI; seller.pos.copy(s.g(0.05, 0, -0.62)); seller.yaw = s.turn; s.cut({ from: [1.95, 1.62, 1.15], to: [1.70, 1.58, 0.95], at: [0, 1.20, 0], fov: 40, look: 'hoje', blur: 8, focus: [0, 1.3, -0.2] }); });
      s.on(third, () => { stand(2); me.act(null); me.touch('R', null); me.pos.copy(s.g(0, 0, -2.6)); me.yaw = s.turn; me.speed = 0.85; s.cut({ from: [0.85, 1.35, 3.1], to: [0.75, 1.40, 2.9], at: [0, 1.25, -0.6], fov: 34, look: 'luar', key: 0.42, blur: 8, focus: [0, 1.3, -1.0] }); });
      return (t) => {
        if (at === 0) { const hi = ramp(t, 1.5, 2.1); if (t > 1.9) me.speed = 0; me.touch('R', me.joint('head', [-0.17, 0.06, 0.20]), hi * (1 - ramp(t, 3.0, 3.6)), { pole: [-0.9, -0.5, 0.1] }); me.eyes = lady.joint('head', [0, 0.05, 0]); lady.eyes = me.joint('head', [0, 0.05, 0]); lady.talks = t > 2.4 ? 1 : 0; }
        else if (at === 1) { const u = t - second; me.touch('R', s.w(0.24, 1.08, 0.22), ramp(u, 0.3, 0.9), { pole: [0.7, -0.7, 0.2] }); me.eyes = seller.joint('head', [0, 0.05, 0]); seller.eyes = me.joint('head', [0, 0.05, 0]); seller.st.look = 0.35 * Math.sin(u * 5); me.talks = u < 1.1 ? 1 : 0; seller.talks = 1 - me.talks; }
        else me.eyes = s.w(1.6 * Math.sin((t - third) * 1.5), 1.5, 9);
      };
    },
  },
  {
    id: 'H1-04', at: [-6.2, -12.6, 180], live: true, tunes: { calma: 0.6 }, hear: STREET, take: { from: [-1.05, 1.62, -1.75], to: [-0.86, 1.56, -1.45], at: [0.12, 1.24, 0.35], fov: 33, look: 'tarde', blur: 9, focus: [0.15, 1.35, 0.42] },
    set: (s) => {
      const me = s.man('palanca', -0.05, -0.46, 8), old = s.man('jardineiro', 0.12, 0.50, 186), r = s.put('radio', 0.04, 1.06, 0, 180, 0.9);
      return (t) => {
        const k = ramp(t, 1.4, 3.2), z = mix(-0.16, 0.16, k);
        r.position.copy(s.w(0.04, 1.02, z));
        me.touch('R', s.w(0.13, 0.995, z - 0.10), 1 - ramp(t, 3.4, 4.6), { pole: [-0.6, -0.8, -0.2] }); me.touch('L', s.w(-0.07, 0.995, z - 0.10), 1 - ramp(t, 3.4, 4.6), { pole: [0.6, -0.8, -0.2] });
        old.touch('L', s.w(0.14, 0.99, z + 0.11), ramp(t, 0.8, 2.2), { pole: [0.6, -0.8, -0.2] }); old.touch('R', s.w(-0.06, 0.99, z + 0.11), ramp(t, 0.8, 2.2), { pole: [-0.6, -0.8, -0.2] });
        old.eyes = t < 4.4 ? s.w(0.04, 1.0, 0) : s.w(-0.05, 1.68, -0.46); old.talks = t > 5 && t < 6.4 ? 1 : 0; me.eyes = s.w(0.12, 1.55, 0.5);
      };
    },
  },
  {
    id: 'H1-05', at: [-40.2, 4, 180], tunes: { calma: 0.2, tensao: 0.55 }, take: { from: [0.95, 1.66, 1.35], to: [0.74, 1.64, 1.08], at: [-0.03, 1.55, 0], fov: 34, look: 'frio', blur: 11, focus: [0.05, 1.6, 0] },
    set: (s) => { const me = s.man('palanca', 0, 0, 14, { act: 'phone', give: { phone: 'telemovel' } }); return (t) => { me.eyes = s.w(mix(2.6, -1.4, ramp(t, 2.6, 5.2)), 1.5, 6); }; },
  },
  {
    // a safe that was emptied, a lamp that goes out, a bench to which nobody came back
    id: 'H1-06', at: [30, 0], floor: 60, tunes: { calma: 0.25, tensao: 0.5 }, take: { from: [0.95, 1.30, 1.75], to: [0.72, 1.22, 1.35], at: [0, 0.86, 0], fov: 34, look: 'frio', key: 0.55, blur: 8, focus: [0, 0.9, 0.1] },
    set: (s) => {
      for (const x of [0, 12, 24]) { s.slab(6, 3.4, 0.1, 'barro', x, 1.6, -0.75, 0, '#6e5a4a'); s.slab(6, 0.1, 6, 'barro', x, -0.05, 1.5, 0, '#5a4a3e'); }
      s.slab(0.9, 0.55, 0.62, 'madeira', 0, 0.275, -0.1, 0, '#6a4a34'); s.put('cofre', 0, 0.55, -0.1, 0); const door = s.put('cofre_porta', 0, 0.55, -0.1, 0), paper = s.slab(0.16, 0.004, 0.11, 'papel', 0.30, 0.556, 0.16, 24, '#d9cfae'); void paper;
      const lamp = s.lantern(12.05, 0.80, 0, 5.5, 1.1); s.slab(1.2, 0.05, 0.62, 'madeira', 12, 0.775, 0, 0, '#7c5c42'); s.slab(1.1, 0.75, 0.05, 'madeira', 12, 0.375, 0.1, 0, '#64482f');
      s.slab(1.6, 0.06, 0.7, 'madeira', 24, 0.80, 0, 0, '#7c5c42'); s.slab(1.5, 0.78, 0.05, 'madeira', 24, 0.39, 0.1, 0, '#64482f'); s.put('molde', 23.72, 0.83, -0.02, 200, 0.66); s.slab(0.022, 0.018, 0.24, 'tinta', 24.25, 0.84, 0.12, 30, '#8d9296'); s.slab(0.20, 0.03, 0.16, 'pano', 24.46, 0.845, -0.05, 14, '#c8a24a');
      const key = s.light(1.3, 2.1, 1.5, 4.2, 0xffdcae, 0.01, 7), second = 4.7, out = 6.1, third = 6.8;
      s.on(second, () => { key.power = 0; s.cut({ from: [12.75, 1.25, 1.55], to: [12.55, 1.20, 1.30], at: [12.03, 0.96, 0], fov: 32, look: 'serao', key: 0.5, blur: 9, focus: [12.05, 0.95, 0] }); });
      s.on(out, () => { lamp.on = 0; s.studio.snd.tick(); });
      s.on(third, () => { key.at.copy(s.w(25.2, 2.0, 1.1)); key.power = 3.6; s.cut({ from: [24.95, 1.50, 1.85], to: [24.65, 1.40, 1.50], at: [24.0, 0.86, 0], fov: 36, look: 'frio', key: 0.5, blur: 8, focus: [24.0, 0.9, 0] }); });
      return () => { const hinge = s.g(0, 0.55, -0.1), c = Math.cos(s.turn), n = Math.sin(s.turn); door.position.set(hinge.x - c * 0.25 + n * 0.237, hinge.y, hinge.z + c * 0.237 + n * 0.25); door.rotation.y = s.turn - 1.9; };
    },
  },
  sheet('H1-07', (g, t) => town(g, t, { thread: [0.3, 4.4] }), { tunes: { calma: 0.25, tensao: 0.55 } }, 0.02),
  {
    id: 'H1-08', at: [0, 0], floor: 60, tunes: { tensao: 0.6, calma: 0.3 }, take: { from: [0.42, 1.22, 1.55], to: [0.12, 1.18, 1.12], at: [0, 1.12, 0], fov: 30, look: 'lume', key: 0.24, blur: 10, focus: [0, 1.12, 0.08] },
    set: (s) => {
      s.slab(7, 5, 0.1, 'barro', 0, 1.2, -1.7, 0, '#1b1512'); s.slab(7, 0.1, 6, 'barro', 0, -0.05, 0, 0, '#1b1512'); s.slab(0.5, 0.9, 0.36, 'madeira', 0, 0.45, -0.05, 0, '#5a3a24');
      const m = s.put('taca', 0, 0.90, 0, 0, 1.0); s.light(1.2, 1.9, 1.3, 0.75, 0xffb060, 0.10, 6); s.light(-1.6, 0.7, 0.9, 0.35, 0xff7a3a, 0.16, 5);
      return (t) => { m.rotation.y = -0.45 + t * 0.055; };
    },
  },
  sheet('H1-09', (g, t) => country(g, t, [0.2, 5.0, 11.2, 17.0]), { tunes: { calma: 0.55, tensao: 0.35 } }, 0.03),
  {
    id: 'H1-10', at: [-19.9, -11.38, 90], tunes: { calma: 0.6 }, hear: STREET, take: { from: [1.35, 1.42, 1.0], to: [1.0, 1.30, 0.72], at: [-0.02, 1.02, -0.30], fov: 34, look: 'tarde', blur: 10, focus: [0, 1.15, -0.4] },
    set: (s) => { const l = s.man('luzia', 0.02, -0.56, 0, { act: { sit: 1, work: 1 }, size: 0.94 }); s.light(0.9, 1.9, 1.4, 7, 0xffd8a8, 0, 7); return (t) => { l.touch('R', s.w(-0.10, 0.90, -0.13 + 0.02 * Math.sin(t * 3)), 1, { pole: [-0.7, -0.6, -0.4] }); l.touch('L', s.w(0.14, 0.90, -0.13 + 0.02 * Math.sin(t * 3)), 1, { pole: [0.7, -0.6, -0.4] }); l.eyes = t < 3.6 ? s.w(0.0, 0.8, 0.06) : s.w(0.4, 1.4, 4); }; },
  },
  {
    id: 'H1-11', at: [-22.3, -14.2, 90], tunes: { calma: 0.55 }, hear: STREET, take: { from: [1.55, 1.95, 1.7], to: [1.05, 1.75, 1.35], at: [0, 1.02, 0], fov: 38, look: 'tarde', blur: 8, focus: [0, 1.0, 0] },
    set: (s) => {
      const men = [s.man('luzia', 0.1, -0.86, 0, { act: 'work', size: 0.94 }), s.man('cozinheira', -1.55, 0.1, 82, { size: 0.94 }), s.man('empregada', -0.55, 0.98, 170, { size: 0.94 }), s.man('convidada2', 0.62, 1.02, 200, { size: 0.94 })];
      const notes = Array.from({ length: 9 }, (_, i) => { const o = s.slab(0.16, 0.035, 0.075, 'pano', -0.36 + (i % 5) * 0.19, 0.985 + 0.036 * (i > 4 ? 1 : 0), 0.06 + 0.10 * (i % 2), 8 * (i % 3) - 6, i % 2 ? '#8fa37a' : '#b98f5a'); return o; });
      s.light(0.4, 2.3, 0.6, 9, 0xffe0b0, 0, 8);
      return (t) => { notes.forEach((o, i) => { o.visible = t > 0.4 + i * 0.55; }); men.forEach((m, i) => { m.eyes = i && t > 5.4 ? s.w(0.1, 1.45, -0.86) : s.w(0, 0.95, 0.1); }); men[0].touch('L', s.w(0.30, 1.0, -0.40), 1, { pole: [0.6, -0.8, -0.2] }); men[0].touch('R', s.w(-0.36 + (Math.min(8, Math.floor((t - 0.4) / 0.55)) % 5) * 0.19, 1.04, 0.06), 1, { pole: [-0.6, -0.8, -0.2] }); };
    },
  },
  {
    id: 'H1-12', at: [-27.3, -15.3, -90], tunes: { tensao: 0.8 }, take: { from: [0.30, 0.42, -1.25], to: [0.06, 0.72, -0.62], at: [0, 0.06, 0.45], at2: [0, 0.02, 0.02], fov: 36, look: 'frio', blur: 9, focus: [0, 0.02, 0.3], focus2: [0, 0.02, 0], close: 0.9 },
    set: (s) => {
      const p = s.page(0.30, 0.20, 1700, (g) => { const w = g.canvas.width, h = g.canvas.height; g.fillStyle = '#e8dfc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#23201a'; g.font = `700 ${h * 0.17}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`; g.textAlign = 'center'; ['Hoje, às 17h30,', 'vão-vos', 'assaltar.'].forEach((q, i) => g.fillText(q, w / 2, h * (0.31 + i * 0.25))); g.strokeStyle = '#0002'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h); g.stroke(); }, 0, 0.012, 0.9, { tilt: -90, turn: 180 });
      const at = p.position.clone();
      return (t) => { const k = ramp(t, 0.9, 1.7) * 0.72 + ramp(t, 2.0, 2.5) * 0.28, q = s.w(0.02 * k, 0.012, mix(1.18, 0.02, k)); p.position.set(q.x, at.y, q.z); };
    },
  },
];
