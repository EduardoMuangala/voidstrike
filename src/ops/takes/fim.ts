import { mix, ramp, V, type P3, type Shot, type Stage } from '../cinema';
import { room, seat, table, written } from './sets';

/** How the season ends: the cup comes home, somebody says good morning to an empty chair, and there is a school. */
const WIND: { kind: string; at: P3; r: number }[] = [{ kind: 'vento', at: [0, 2, 0], r: 30 }, { kind: 'galo', at: [-18, 0, -12], r: 60 }];
const VILLAGE: [number, number, number] = [269, 13, -90];
/** The people of the village round the table. */
const folk = (s: Stage) => [s.man('cozinheira', -0.62, -0.72, 18), s.man('jardineiro', 0.02, -0.86, 0), s.man('peixeira', 0.66, -0.70, -18), s.man('pescador', 1.22, -0.30, -52), s.man('luzia', -1.20, -0.28, 52)];
/** A house wall with a door, and what is written over it. */
function front(s: Stage, name: string, o: { open?: boolean } = {}) {
  s.slab(6.4, 3.1, 0.2, 'parede', 0, 1.5, -0.12, 0, '#e8dcc0', 1.2); s.slab(6.4, 0.55, 0.22, 'parede', 0, 0.27, -0.115, 0, '#3f7f9c', 1.2);
  s.slab(1.12, 2.16, 0.06, 'madeira', 0, 1.08, -0.01, 0, o.open ? '#1a1512' : '#6b4a30');
  for (const x of [-1.95, 1.95]) { s.slab(1.2, 0.95, 0.05, 'madeira', x, 1.62, 0.0, 0, '#23343c'); s.slab(1.32, 0.07, 0.10, 'madeira', x, 1.12, 0.03, 0, '#8e7050'); }
  s.page(2.5, 0.42, 1500, (g) => { const { width: w, height: h } = g.canvas; g.fillStyle = '#8a5a30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f0d9a0'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h * 0.82); g.fillStyle = '#ffe9b8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.5}px 'Avenir Next', 'Segoe UI', sans-serif`; g.fillText(name, w / 2, h * 0.54); }, 0, 2.55, 0.01);
}

export const fim: Shot[] = [
  {
    id: 'HF-01', at: VILLAGE, tunes: { calma: 0.5 }, hear: WIND,
    take: { from: [0.75, 1.35, 5.6], to: [0.55, 1.5, 4.7], at: [-0.1, 1.25, -1.5], fov: 34, look: 'alva', key: 0.95, blur: 7, focus: [0, 1.2, -6], focus2: [0, 1.3, 1.6], open: 2 },
    set: (s) => {
      const me = s.man('palanca', -0.1, -8.4, 0, { speed: 0.82 }), pack = s.slab(0.13, 0.24, 0.32, 'pano', 0, 1, 0, 0, '#7e4a2f');
      s.put('cubata', -3.6, 0, -4.6, 40); s.put('cubata', 3.9, 0, -6.2, -30);
      return () => { const h = me.joint('hips', [0.265, 0.22, 0.06]); pack.position.copy(h); pack.rotation.y = me.yaw; me.touch('L', me.joint('hips', [0.37, 0.10, 0.19]), 1, { pole: [1, -0.1, -0.5] }); me.eyes = s.w(0, 1.4, 20); };
    },
  },
  {
    id: 'HF-02', at: VILLAGE, tunes: { calma: 0.7 }, hear: WIND,
    take: { from: [0.35, 1.85, 3.1], to: [0.12, 1.62, 2.1], at: [0, 1.22, -0.35], fov: 40, look: 'tarde', blur: 6, focus: [0, 0.98, 0], focus2: [-0.3, 1.2, -0.5] },
    set: (s) => {
      table(s, 0, 0, 1.7, 0.85, 0.78, 0, '#a67c56'); const all = folk(s), cup = s.put('taca', 0, 0.78, 0.04, 0, 0.95);
      return (t) => { for (const m of all) { m.eyes = cup.position.clone().add(V(0, 0.15, 0)); m.st.pitch = 0.22; } all[0].touch('R', s.w(-0.09 + 0.12 * ramp(t, 4.6, 7.4), 0.835, 0.15).lerp(s.w(-0.35, 1.0, -0.35), 1 - ramp(t, 2.8, 4.4)), 1, { pole: [-0.7, -0.6, 0] }); };
    },
  },
  {
    id: 'HF-03', at: VILLAGE, tunes: { calma: 0.4, tensao: 0.2 }, hear: WIND,
    take: { keep: true, from: [-0.55, 1.12, 1.35], to: [0.48, 1.20, 1.38], at: [0, 1.14, -0.10], fov: 42, look: 'tarde', blur: 9, focus: [0, 1.0, 0.04] },
    set: (s) => { table(s, 0, 0, 1.7, 0.85, 0.78, 0, '#a67c56'); const all = folk(s); s.put('taca', 0, 0.78, 0.04, 0, 0.95); s.light(0.9, 1.7, 1.0, 1.6, 0xffd9a0, 0, 4); return (t) => { all.forEach((m, i) => { m.eyes = Math.sin(t * 0.5 + i * 2) > 0.3 ? s.w(0.9, 1.5, 1.6) : s.w(0, 0.95, 0); }); }; },
  },
  {
    id: 'HF-04', at: VILLAGE, tunes: { calma: 0.85 }, hear: WIND,
    take: { from: [-2.7, 1.65, 3.3], to: [-2.1, 1.55, 2.7], at: [0.2, 1.10, 0], fov: 40, look: 'tarde', blur: 6, focus: [0.4, 1.2, 0.6], focus2: [-0.7, 0.8, -0.35] },
    set: (s) => {
      s.slab(5, 2.9, 0.16, 'barro', -0.4, 1.4, -1.0, 0, '#d8a27c', 0.9); s.slab(0.95, 2.05, 0.05, 'madeira', 0.55, 1.02, -0.90, 0, '#5d4029');
      seat(s, -0.75, -0.45, 1.1); s.small('chavena', -0.62, 0.47, -0.45, 0);
      const old = s.man('jardineiro', 1.9, 0.9, 235, { speed: 0.7 }), rest = [s.man('cozinheira', 2.9, 1.7, 235, { speed: 0.55 }), s.man('peixeira', 3.4, 1.0, 235, { speed: 0.55 }), s.man('pescador', 3.9, 1.9, 235, { speed: 0.55 })];
      return (t) => {
        const d = old.pos.distanceTo(s.g(-0.75, 0, -0.45)); if (d < 1.35) old.speed = 0;
        // he takes a bow before the empty bench
        old.eyes = s.w(-0.75, 0.75, -0.45); old.st.pitch = 0.42 * ramp(t, 3.6, 4.6) * (1 - ramp(t, 6.6, 7.8)); old.talks = t > 4.2 && t < 5.6 ? 1 : 0;
        rest.forEach((m, i) => { if (m.pos.distanceTo(s.g(-0.75, 0, -0.45)) < 2.1 + i * 0.45) m.speed = 0; m.eyes = s.w(-0.75, 0.8, -0.45); });
      };
    },
  },
  {
    id: 'HF-05', at: VILLAGE, floor: 0.02, tunes: { calma: 0.5 }, hear: WIND,
    take: { from: [0.62, 1.52, 0.86], to: [0.34, 1.40, 0.70], at: [0.0, 0.92, -0.22], fov: 42, look: 'hoje', blur: 7, focus: [0, 0.8, -0.05] },
    set: (s) => {
      room(s, { wall: 'parede', tint: '#d9caa8' }); table(s, 0, 0, 1.6, 0.9, 0.76, 0, '#a67c56');
      s.page(0.30, 0.38, 2400, written(['Uma taça de ouro,', 'dois chifres.', 'Vendida uma vez só.', 'Assina: a aldeia inteira.'], { head: 'RECIBO', size: 0.074 }), 0, 0.765, -0.06, { tilt: -90 });
      const a = s.man('cozinheira', -0.05, -0.62, 0); s.light(0.5, 1.7, 0.4, 3.2, 0xffe2b8, 0, 6);
      return (t) => { a.st.pitch = 0.4; a.eyes = s.w(0, 0.76, -0.05); a.touch('R', s.w(-0.09 + 0.13 * ramp(t, 1.2, 4.6), 0.80 + 0.006 * Math.sin(t * 19), 0.045), 1, { pole: [-0.8, -0.2, -0.3] }); a.touch('L', s.w(0.20, 0.79, -0.20), 1, { pole: [0.8, -0.2, -0.3] }); };
    },
  },
  {
    id: 'HF-06', at: VILLAGE, tunes: { festa: 0.55 }, hear: WIND,
    take: { from: [1.7, 0.55, 3.2], to: [0.7, 0.8, 3.9], at: [-0.3, 0.8, -1.2], fov: 42, look: 'tarde', blur: 4, focus: [0, 0.7, 0] },
    set: (s) => {
      const f = s.man('firmino', -1.7, -1.6, 40), cup = s.put('taca', -1.32, 0.98, -1.2, 40, 0.75), kids = [s.man('menino', 0.5, 0.2, 250, { child: true, speed: 1.9, size: 1.12 }), s.man('candengue', 1.6, -1.2, 230, { child: true, speed: 1.7, size: 1.12 }), s.man('nando', 2.4, -2.6, 240, { speed: 1.5 })], ball = s.put('bola', 0, 0.11, 0);
      bareWood(cup);
      return (t) => {
        const a = -t * 0.9, c = s.w(0.4 + 1.5 * Math.cos(a), 0, -0.9 + 1.2 * Math.sin(a)); ball.position.copy(s.g(0.4 + 1.5 * Math.cos(a), 0.11 + 0.10 * Math.abs(Math.sin(t * 4)), -0.9 + 1.2 * Math.sin(a))); ball.rotation.x = t * 7;
        kids.forEach((k, i) => { const b = a + 0.55 + i * 0.5, r = 1 + i * 0.12, p = s.g(0.4 + 1.5 * r * Math.cos(b), 0, -0.9 + 1.2 * r * Math.sin(b)), was = k.pos.clone(); k.pos.lerp(p, 0.12); k.yaw = Math.atan2(k.pos.x - was.x, k.pos.z - was.z); k.eyes = c; });
        f.touch('L', cup.position.clone().add(V(0.10, 0.10, 0)), 1, { pole: [0.8, -0.6, -0.2] }); f.touch('R', cup.position.clone().add(V(-0.10, 0.08, 0)), 1, { pole: [-0.8, -0.6, -0.2] }); f.eyes = c;
      };
    },
  },
  {
    id: 'HF-07', at: VILLAGE, tunes: { calma: 0.6, festa: 0.45 }, hear: WIND,
    take: { from: [1.8, 1.35, 10.4], to: [0.5, 1.7, 7.6], at: [0, 1.35, 0], at2: [0, 1.9, 0], fov: 36, look: 'tarde', blur: 3, focus: [0, 1.6, 0] },
    set: (s) => {
      front(s, 'ESCOLA DOMINGOS', { open: true });
      const in_ = [['menino', -1.6, 4.6], ['candengue', -0.9, 6.6], ['menino', 0.9, 5.6], ['candengue', 1.5, 7.6]].map(([m, x, z], i) => s.man(m as string, x as number, z as number, 180, { child: true, size: 1.05 + 0.04 * i, speed: 0.66 })), t_ = s.man('paulina', 0.95, 0.55, 20);
      return (t) => { in_.forEach((k, i) => { const d = s.w(0, 0, 0.1).sub(k.pos).setY(0); k.yaw = Math.atan2(d.x, d.z); if (d.length() < 0.35) { k.speed = 0; k.root.visible = false; } k.eyes = i % 2 ? s.w(0, 2.5, 0) : s.w(0.95, 1.5, 0.5); }); t_.eyes = in_[Math.floor(t * 0.5) % 4].joint('head'); };
    },
  },
  {
    id: 'HF-08', at: VILLAGE, tunes: { calma: 0.35, tensao: 0.3 }, hear: WIND,
    take: { from: [-1.5, 1.45, 2.3], to: [-0.72, 1.56, 1.15], at: [0.1, 1.42, 0], fov: 34, fov2: 28, look: 'tarde', blur: 8, focus: [0, 1.5, 0], close: 1.6 },
    set: (s) => {
      const me = s.man('palanca', 0, 0, -24), tel = s.put('telemovel', 0, 1, 0, 0, 1);
      s.on(2.6, () => s.studio.snd.tick()); s.on(3.3, () => s.studio.snd.tick());
      return (t) => { const k = ramp(t, 3.4, 5.4), p = s.w(-0.10, 1.12, 0.36).lerp(s.w(-0.12, 1.26, 0.36), k); me.touch('R', p, ramp(t, 1.4, 2.6), { pole: [-0.8, -0.6, 0] }); tel.position.copy(me.palm('R')); tel.rotation.set(mix(-0.9, -0.55, k), me.yaw, 0.2); tel.visible = t > 1.8; me.eyes = t < 3.0 ? s.w(-3, 1.1, 5) : t < 7.2 ? s.w(-0.12, 1.26, 0.36) : s.w(-2.2, 1.7, 6); };
    },
  },
];
/** The one they play for from now on is made of wood, and everybody knows it. */
function bareWood(o: import('three').Object3D) { const m = (o.getObjectByProperty('isMesh', true) as import('three').Mesh).material as import('three').MeshStandardMaterial; m.color.setHex(0x9a6a40); m.metalness = 0; m.roughness = 1; }
export const needs = [...['palanca', 'cozinheira', 'jardineiro', 'peixeira', 'pescador', 'luzia', 'firmino', 'nando', 'menino', 'candengue', 'paulina'].map((n) => 'people/' + n), ...['taca', 'bola', 'cubata', 'telemovel'].map((n) => 'props/' + n)];
