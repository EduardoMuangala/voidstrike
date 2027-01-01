import * as THREE from 'three';
import { mix, ramp, V, type P3, type Shot, type Stage } from '../cinema';
import { room, table, written } from './sets';

/** The quay, the avenue and the warehouse. The boy who waits is the same as in the first story, and so is his yellow shirt. */
const QUAY: { kind: string; at: P3; r: number }[] = [{ kind: 'mar', at: [0, -1, 8], r: 34 }, { kind: 'gaivotas', at: [0, 8, 10], r: 60 }], SHIP = { kind: 'navio', at: [6, 6, 14] as P3, r: 80 };
/** Chalk strokes in fives, on whatever ground they are laid on. */
const tally = (n: number) => (g: CanvasRenderingContext2D) => {
  const W = g.canvas.width, H = g.canvas.height, k = W / 26;
  g.clearRect(0, 0, W, H); g.strokeStyle = '#f4f2ea'; g.lineCap = 'round';
  const r = (a: number) => (Math.random() - 0.5) * a;
  for (let i = 0; i < n; i++) { const c = Math.floor(i / 5), col = c % 5, row = Math.floor(c / 5), j = i % 5, x = k * (1.4 + col * 5 + j * 0.72), y = k * (1.2 + row * 2.6); g.globalAlpha = 0.55 + Math.random() * 0.4; g.lineWidth = k * (0.13 + Math.random() * 0.06); g.beginPath(); if (j < 4) { g.moveTo(x + r(k * 0.2), y); g.lineTo(x + r(k * 0.2), y + k * 1.7 + r(k * 0.3)); } else { g.moveTo(x - k * 3.3, y + k * 1.35 + r(k * 0.2)); g.lineTo(x + k * 0.05, y + k * 0.35 + r(k * 0.2)); } g.stroke(); }
  g.globalAlpha = 1;
};
const banana = (s: Stage) => { const b = s.slab(0.01, 0.01, 0.01, 'tinta', 0, 1, 0, 0, '#d8a820') as THREE.Mesh; b.geometry.dispose(); b.geometry = new THREE.TorusGeometry(0.085, 0.0165, 8, 14, 1.75); return b; };
const rosa = (s: Stage, x: number, z: number, turn: number) => s.man('cozinheira', x, z, turn, { size: 0.95 });

export const benguela: Shot[] = [
  {
    id: 'HB-01', at: [-9.45, 33.2], tunes: { calma: 0.6 }, hear: [...QUAY, SHIP],
    take: { from: [0.55, 4.35, 8.4], to: [0.45, 5.6, 10.6], at: [0.0, 1.35, 1.2], at2: [0.1, 0.9, -0.4], fov: 36, look: 'antigo', blur: 5, focus: [0, 1, 0], open: 1.9 },
    set: (s) => {
      const dad = s.man('marinheiro', 0.0, 0.62, 180), boy = s.man('menino', 0.05, 0, 0, { child: true }), bag = s.put('saca', 0, 1, 0, 0, 0.80);
      return (t) => {
        const go = t > 3.6;
        if (!go) {
          // arms round the boy
          dad.st.crouch = 0.9 * (1 - ramp(t, 2.4, 3.4)); dad.touch('R', s.w(0.14, 0.98, -0.12), 1 - ramp(t, 2.4, 3.4), { pole: [-0.8, -0.5, 0] }); dad.touch('L', s.w(-0.12, 0.92, -0.12), 1 - ramp(t, 2.4, 3.4), { pole: [0.8, -0.5, 0] });
          boy.touch('L', s.w(-0.12, 1.05, 0.50), 1 - ramp(t, 2.6, 3.4)); boy.touch('R', s.w(0.14, 1.05, 0.50), 1 - ramp(t, 2.6, 3.4));
        } else { dad.yaw = s.turn + mix(Math.PI, 0, ramp(t, 3.4, 4.5)); dad.speed = t > 4.4 ? 0.92 : 0; dad.st.crouch = 0; dad.touch('R', dad.joint('chest', [-0.10, 0.12, 0.12]), 1, { pole: [-0.9, -0.6, 0] }); boy.act({ up: 0, talk: 0 }); boy.touch('R', s.w(0.02 + 0.10 * Math.sin(t * 6), 1.38, 0.12), ramp(t, 5.4, 6.4), { pole: [-0.8, -0.2, 0] }); }
        const b = dad.joint('chest', [-0.13, 0.06, -0.36]); bag.position.copy(b).y -= 0.22; bag.rotation.set(0.25, dad.yaw, 0.12, 'YXZ');
        boy.eyes = dad.joint('head', [0, 0.1, 0]); dad.eyes = go ? null : boy.joint('head', [0, 0.05, 0]);
      };
    },
  },
  {
    id: 'HB-02', at: [44.5, 39.45], tunes: { calma: 0.55 }, hear: [...QUAY, SHIP],
    take: { from: [2.2, 1.15, -2.7], to: [1.75, 1.05, -2.0], at: [1.0, 0.0, -1.2], at2: [0.05, 0.72, 0.2], fov: 38, look: 'antigo', blur: 8, focus: [1.0, 0, -1.2], focus2: [0, 0.8, 0] },
    set: (s) => {
      const p = s.page(2.6, 1.7, 260, tally(118), 0.75, 0.012, -1.15, { tilt: -90, turn: 186, clear: true });
      void p;
      const boy = s.man('menino', 0, 0.10, 0, { child: true, act: 'sit', y: -0.30 });
      return (t) => {
        boy.eyes = t < 3.2 ? s.w(0.6, 0.1, -0.9) : s.w(-3 + t * 0.4, 1.5, 40);
        const k = Math.max(0, Math.sin(t * 7)); boy.touch('R', t < 3.0 ? s.w(-0.34, 0.06 + 0.02 * k, -0.22 + 0.05 * k) : null, 1, { pole: [-0.9, 0.2, -0.6] });
      };
    },
  },
  {
    id: 'HB-03', at: [-34, -50.7, 90], tunes: { calma: 0.4 }, hear: [{ kind: 'gente', at: [0, 1, 6], r: 16 }],
    take: { from: [0.95, 0.20, 3.7], to: [1.05, 0.34, 3.9], at: [0.05, 0.44, 0.6], at2: [0.0, 1.02, 2.4], fov: 48, look: 'antigo', blur: 10, focus: 2.6, focus2: 1.7, hand: 0.004 },
    set: (s) => {
      const boy = s.man('candengue', 0, -2.9, 0, { child: true, speed: 0.50 }), sack = s.put('saca', 0, 1, 0, 0, 1.0);
      return (t) => {
        boy.st.pitch = 0.30; boy.speed = 0.50 + 0.12 * Math.sin(t * 3.3); boy.yaw = s.turn + 0.10 * Math.sin(t * 1.7);
        const c = boy.joint('chest', [-0.10, 0.06, -0.54]); sack.position.copy(c).y -= 0.36; sack.rotation.set(0.22, boy.yaw, 0.08 * Math.sin(t * 3.3), 'YXZ');
        // one hand holds the sack over the shoulder, far enough from it that the arm can bend; the other swings as he walks
        boy.touch('R', boy.joint('chest', [-0.20, 0.17, 0.24]), 1, { pole: [-0.5, -1, 0.2] });
        boy.eyes = s.w(0, 0.4, 9);
      };
    },
  },
  {
    id: 'HB-04', at: [-16.6, -38.6, 180], tunes: { calma: 0.65 }, hear: [{ kind: 'gente', at: [4, 1, 6], r: 16 }],
    take: { from: [2.25, 1.12, 3.3], to: [1.55, 1.05, 2.3], at: [0.05, 0.98, 0.2], fov: 34, look: 'antigo', blur: 8, focus: [0, 1.0, 0.4] },
    set: (s) => {
      const r = rosa(s, 0.05, -1.25, 0), boy = s.man('candengue', -0.12, 1.02, 172, { child: true }), b = banana(s);
      return (t) => {
        const give = ramp(t, 0.8, 2.2), eats = t > 2.2, p = eats ? boy.palm('R') : s.w(-0.02, 1.10, mix(-0.55, 0.42, give));
        b.position.copy(p); b.rotation.set(0.3, s.turn + 1.2, 1.1, 'YXZ');
        r.touch('R', eats ? null : p.clone().add(V(0, 0.02, 0)), 1, { pole: [-0.7, -0.8, -0.2] }); if (eats) r.act({ cross: 0, talk: 0.4 });
        boy.touch('R', t < 1.4 ? null : t < 3.2 ? p : t < 4.6 ? boy.joint('head', [-0.03, 0.035, 0.13]) : null, 1, { pole: [-0.8, -0.9, -0.1] });
        // he points at the harbour behind her
        boy.touch('L', t > 4.4 ? s.w(0.42, 1.22, 0.42) : null, 1, { pole: [0.8, -0.5, 0] }); boy.talks = t > 4.6 ? 1 : 0;
        boy.eyes = t < 4.4 ? s.w(0.05, 1.5, -1.2) : t < 6.4 ? s.w(3.5, 2.2, -5) : s.w(0.05, 1.5, -1.2); r.eyes = s.w(-0.12, 0.95, 1.0);
      };
    },
  },
  {
    id: 'HB-05', at: [-1.2, -39.0], live: true, tunes: { calma: 0.3 },
    take: { from: [2.6, 1.55, -3.4], to: [2.3, 1.55, -3.0], at: [-0.3, 1.35, 3], fov: 40, look: 'hoje', blur: 5, focus: [-0.4, 1.4, 1.2] },
    set: (s) => {
      const r = rosa(s, -0.9, -1.6, 6), b = s.put('cesto', 0, 1.7, 0, 0, 0.95), guard = s.man('portuario', 1.35, 3.3, 200);
      r.speed = 0.95;
      return (t) => { b.position.copy(r.joint('head', [0, 0.215, 0.0])); b.rotation.y = r.yaw; r.touch('L', b.position.clone().add(s.w(0.22, 0.05, 0.02).sub(s.w(0, 0, 0))), 1, { pole: [0.9, 0.1, -0.1] }); guard.eyes = r.pos.clone().setY(r.pos.y + 1.5); guard.touch('R', s.w(1.05, 1.62, 3.05), ramp(t, 1.0, 1.9), { pole: [-0.9, -0.4, 0] }); r.eyes = s.w(0.8, 1.5, 4); };
    },
  },
  {
    id: 'HB-06', at: [-24.2, 8.6, 28], tunes: { tensao: 0.5, festa: 0.3 }, hear: [{ kind: 'gerador', at: [8, 1, 14], r: 26 }, { kind: 'mar', at: [0, 0, 30], r: 30 }],
    take: { from: [-0.75, 1.72, -1.55], to: [-0.55, 1.68, -1.15], at: [0.7, 2.1, 6], fov: 40, look: 'tarde', blur: 7, focus: [0, 1.6, 0], focus2: [2, 4, 18] },
    set: (s) => {
      const d = s.man('duarte', 0.15, 0, 10, { act: 'phone', give: { phone: 'telemovel' }, talks: 1 }), crate = s.put('load', 6, 6, 21, 10, 0.9), rope = s.slab(0.03, 9, 0.03, 'tinta', 6, 12, 21, 0, '#1a1a1a');
      return (t) => {
        const a = 0.5 + 0.5 * Math.sin(t * 0.9 - 1.2), x = mix(1.5, 7.5, a), y = mix(3.6, 6.4, 0.5 + 0.5 * Math.sin(t * 0.7));
        crate.position.copy(s.w(x, y, 22)); rope.position.copy(s.w(x, y + 5.8, 22));
        d.touch('R', s.w(mix(-0.30, 0.02, a), mix(1.46, 1.74, 0.5 + 0.5 * Math.sin(t * 0.7)), 0.56), 1, { pole: [-0.8, -0.6, 0] });
        d.eyes = s.w(x, y, 22);
      };
    },
  },
  {
    id: 'HB-07', at: [6, 32], tunes: { tensao: 0.35 }, hear: [{ kind: 'relogio', at: [0, 1, 0], r: 30 }, { kind: 'mar', at: [0, 0, 8], r: 20 }],
    take: { from: [2.5, 1.05, -3.6], at: [0, 0.85, 0], fov: 34, look: 'frio', blur: 7, focus: [0, 0.9, 0], hand: 0.003 },
    set: (s) => {
      for (const [m, x, z, a, act] of [['estivador', -0.95, 0.1, 165, 'sit'], ['estivador2', 0.05, 0.25, 176, 'sit'], ['operario2', 1.15, 0.0, 200, 'sit']] as [string, number, number, number, 'sit'][]) { const p = s.man(m, x, z, a, { act, y: -0.06 }); s.put('caixa', x, 0, z + 0.10, a, 1.05); p.eyes = s.w(x * 0.4, 0.1, -2.2); p.lids = 0.3; }
      // the driver by his lorry, and a man with papers that nobody asks for
      const T: P3 = [5.4, 0, -76.72], c = s.man('jardineiro', T[0], T[2], 176, { act: 'cross' }); c.eyes = s.w(T[0] + 0.6, 0.4, T[2] - 3);
      const o = s.man('conferente', 18.6, -22.8, 200, { act: 'read', give: { read: 'prancheta' } }); s.put('carrinho', 17.7, 0, -22.2, 35); s.put('caixa', 17.7, 0.18, -22.2, 35);
      s.on(3.3, () => s.cut({ from: [T[0] - 2.1, 1.35, T[2] - 3.6], at: [T[0] + 0.3, 1.20, T[2]], fov: 36, look: 'frio', blur: 7, focus: [T[0], 1.3, T[2]], hand: 0.003 }));
      s.on(6.6, () => s.cut({ from: [16.5, 1.40, -25.9], at: [18.4, 1.15, -22.8], fov: 34, look: 'frio', blur: 8, focus: [18.6, 1.2, -22.8], hand: 0.003 }));
      return (t) => { o.eyes = t > 8.4 ? s.w(14, 1.5, -27) : null; };
    },
  },
  {
    id: 'HB-08', at: [29.5, -13], tunes: { tensao: 0.75 }, hear: [],
    take: { from: [0.75, 2.0, -1.75], to: [0.22, 1.75, -0.62], at: [0, 0.72, 0.05], at2: [0, 0.42, 0.10], fov: 38, look: 'hoje', key: 0.72, blur: 8, focus: [0, 0.65, 0] },
    set: (s) => {
      const w = 1.5, d = 0.95, h = 0.72, c = '#c79f74';
      s.slab(w, h, 0.03, 'madeira', 0, h / 2, -d / 2, 0, c); s.slab(w, h, 0.03, 'madeira', 0, h / 2, d / 2, 0, c); s.slab(0.03, h, d, 'madeira', -w / 2, h / 2, 0, 0, c); s.slab(0.03, h, d, 'madeira', w / 2, h / 2, 0, 0, c);
      for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) s.slab(0.07, h + 0.02, 0.07, 'madeira', x, h / 2, z, 0, '#a88058');
      s.page(0.95, 0.26, 420, (g) => { const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(20,14,10,.86)'; g.font = `800 ${H * 0.62}px 'Arial Narrow', sans-serif`; g.textAlign = 'center'; g.fillText('CENÁRIOS', W / 2, H * 0.66); g.font = `700 ${H * 0.2}px sans-serif`; g.fillText('NÃO ABRIR', W / 2, H * 0.93); }, 0, 0.40, -d / 2 - 0.018, { turn: 180, clear: true });
      s.slab(w - 0.05, 0.05, d - 0.05, 'pano', 0, 0.36, 0, 0, '#c9a24a');
      const straw = s.slab(0.01, 0.01, 0.01, 'pano', 0, 0.4, 0, 0, '#d8b45c') as THREE.Mesh, parts: number[] = [];
      for (let i = 0; i < 620; i++) { const x = (Math.random() - 0.5) * (w - 0.12), z = (Math.random() - 0.5) * (d - 0.12), y = Math.random() * 0.10, a = Math.random() * 6.3, l = 0.07 + Math.random() * 0.10, e = 0.0028, u = Math.cos(a), v = Math.sin(a), r = (Math.random() - 0.5) * 0.10; parts.push(x - u * l, y, z - v * l, x + u * l - v * e, y + r, z + v * l + u * e, x + u * l, y + r, z + v * l, x - u * l, y, z - v * l, x - u * l - v * e, y, z - v * l + u * e, x + u * l - v * e, y + r, z + v * l + u * e); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(parts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((parts.length / 3) * 2).fill(0.5), 2)); straw.geometry.dispose(); straw.geometry = g; (straw.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      [-0.52, -0.17, 0.18, 0.53].forEach((x, i) => { const m = s.put('taca', x, 0.50, -0.20 + (i % 2) * 0.05, 0, 0.84); m.rotation.set(-Math.PI / 2 + 0.10, s.turn + Math.PI + (i - 1.5) * 0.09, 0, 'YXZ'); m.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = (q.material as THREE.MeshStandardMaterial).clone(); (q.material as THREE.MeshStandardMaterial).color.multiplyScalar(0.42); } }); });
      const lid = s.slab(w + 0.04, 0.035, d + 0.04, 'madeira', 0, h + 0.02, 0, 0, c), bar = s.slab(0.022, 0.022, 0.75, 'tinta', 0, 0.9, 0, 0, '#22262a'), man = s.man('operario', 0.52, 0.94, 190);
      const l = s.light(0.2, 2.6, -0.4, 0.5, 0xffcf8c, 0.02, 8);
      s.on(1.6, () => s.studio.snd.creak(s.w(0, 1, 0), 0.8));
      return (t) => {
        const k = ramp(t, 1.4, 2.6), off = ramp(t, 2.8, 4.4);
        lid.position.copy(s.w(0, h + 0.02 + 0.10 * k + 0.55 * off, d * 0.04 * k + 0.95 * off)); lid.rotation.set(-0.22 * k - 1.05 * off, s.turn, 0, 'YXZ');
        l.power = mix(0.3, 1.1, off);
        const e = s.w(0.48, h + 0.05 + 0.10 * k, -0.38); bar.position.copy(s.w(0.50, mix(1.05, 0.90, k), -0.05)); bar.lookAt(e); bar.visible = t < 3.0;
        man.touch('R', t < 3 ? s.w(0.56, mix(1.14, 0.94, k), 0.30) : s.w(0.72, h + 0.35 + 0.45 * off, 0.62 + 0.5 * off), 1, { pole: [-0.7, -0.3, -0.3] }); man.touch('L', t < 3 ? s.w(0.46, mix(1.20, 0.98, k), 0.42) : s.w(0.30, h + 0.35 + 0.45 * off, 0.62 + 0.5 * off), 1, { pole: [0.7, -0.3, -0.3] });
        // he steps back with the lid
        man.pos.copy(s.g(0.52, 0, 0.94 + 0.72 * off)); man.eyes = s.w(0.1, 0.5, 0);
      };
    },
  },
  {
    id: 'HB-09', at: [8, 34], live: true, tunes: { tensao: 0.6, festa: 0.25 }, hear: [...QUAY, SHIP, { kind: 'gerador', at: [4, 1, -4], r: 18 }],
    take: { from: [6.6, 1.15, -8.4], to: [6.2, 1.25, -8.0], at: [-0.4, 1.5, 0], at2: [0.4, 3.6, 2.6], fov: 42, look: 'tarde', blur: 5, focus: [-1, 2, 0], focus2: [1, 8, 6] },
    set: (s) => {
      const crate = s.put('load', 0, 1, 0, 20, 0.85), rope = s.slab(0.035, 14, 0.035, 'tinta', 0, 9, 0, 0, '#161616');
      s.man('estivador', -3.0, -1.4, 40, { act: 'talk' }); const g = s.man('operario', -2.1, 0.8, 70); g.eyes = s.w(0, 6, 3);
      return (t) => { const k = ramp(t, 0.4, 8.6), p = s.w(mix(-0.8, 1.6, k), mix(0.25, 5.6, k), mix(0, 4.2, k)); crate.position.copy(p); crate.rotation.y = 0.4 + t * 0.12; rope.position.copy(p).y += 8.1; g.touch('R', s.w(-1.9, 1.9 + 0.12 * Math.sin(t * 5), 1.1), 1, { pole: [-0.8, -0.2, 0] }); g.eyes = p; };
    },
  },
  {
    id: 'HB-10', at: [-31, -48.2, 90], tunes: { calma: 0.6 }, hear: [{ kind: 'vento', at: [0, 1, 3], r: 24 }, { kind: 'mar', at: [0, 0, 60], r: 90 }],
    take: { from: [0.9, 1.45, -3.2], to: [1.15, 1.75, -5.6], at: [0.2, 1.1, 4], fov: 40, look: 'tarde', key: 0.9, blur: 6, focus: [0, 1.1, 0.4] },
    set: (s) => {
      const r = rosa(s, 1.15, 1.1, -58); r.act('back', true); const b = s.man('candengue', -0.45, 0.5, -68, { child: true, act: 'sit', y: -0.22 });
      r.eyes = s.w(-9, 1.5, 9); b.eyes = s.w(-9, 1.0, 8); s.put('cesto', 1.75, 0, 1.3, 0, 0.95);
    },
  },
  {
    id: 'HB-11', at: [29, -13], floor: 0.6, tunes: { tensao: 0.8 }, hear: [{ kind: 'relogio', at: [0, 1, 0], r: 8 }],
    take: { from: [0.30, 1.42, 0.62], to: [0.22, 1.30, 0.46], at: [0.02, 0.80, -0.02], fov: 34, look: 'serao', key: 0.75, blur: 8, focus: [0.02, 0.8, 0.02], close: 0.9 },
    set: (s) => {
      room(s, { tint: '#7a6656', wall: 'parede' }); table(s, 0, 0, 1.5, 0.9, 0.76);
      const names = ['40 · Estrela do Sul', '36 · Rosa dos Ventos', '52 · Boa Esperança', '28 · Cabo Frio'], paper = written(names, { head: 'CARGAS', size: 0.058, ink: '#23262e' });
      let base: HTMLCanvasElement | null = null;
      const W0 = 0.42, H0 = 0.30, at = (i: number) => (i + 1) * 0.1015 + 0.135;
      s.page(W0, H0, 2400, (g, t) => {
        const { width: W, height: H } = g.canvas;
        if (!base) { base = document.createElement('canvas'); base.width = W; base.height = H; paper(base.getContext('2d')!); }
        g.drawImage(base, 0, 0);
        g.font = `italic 700 ${W * 0.066}px 'Segoe Script', 'Bradley Hand', 'Comic Sans MS', cursive`; g.fillStyle = '#7a1212';
        names.forEach((_, i) => { const k = Math.min(1, Math.max(0, (t - 0.5 - i * 1.9) / 1.35)); if (!k) return; g.save(); g.beginPath(); g.rect(W * 0.60, 0, W * 0.36 * k, H); g.clip(); g.fillText('Palanca', W * 0.62, H * 0.16 + W * 0.058 * 1.75 * (i + 1) - W * 0.02); g.restore(); });
      }, 0, 0.765, 0, { tilt: -90, live: true });
      void at;
      const d = s.man('duarte', 0.12, -0.66, 0, { act: 'sit' }), pen = s.slab(0.010, 0.010, 0.145, 'tinta', 0, 0.85, 0, 0, '#141820'); pen.scale.set(0.48, 0.48, 0.9); s.lantern(-0.52, 0.76, -0.22, 4.6);
      const door = s.slab(3, 3, 0.05, 'tinta', 0, 1.2, 0.9, 0, '#0a0b0c'); door.visible = false;
      return (t) => {
        const i = Math.min(3, Math.floor((t - 0.5) / 1.9)), q = Math.min(1, Math.max(0, (t - 0.5 - i * 1.9) / 1.35)), W = W0, x = (0.62 + 0.30 * q - 0.5) * W, z = (0.16 + (0.058 * 1.75 * (i + 1) - 0.02) * (W0 / H0) - 0.5) * H0, tip = s.w(x, 0.768 + (q >= 1 || q <= 0 ? 0.02 : 0), z + 0.004 * Math.sin(t * 22));
        const back = tip.clone().add(s.w(0.035, 0.115, -0.075).sub(s.w(0, 0, 0))); pen.position.copy(tip).lerp(back, 0.5); pen.lookAt(back);
        d.touch('R', tip.clone().lerp(back, 0.42), 1, { pole: [-0.8, -0.3, -0.3] }); d.touch('L', s.w(0.26, 0.79, -0.06), 1, { pole: [0.8, -0.3, -0.3] }); d.eyes = tip;
      };
    },
  },
  {
    id: 'HB-12', at: [-3, 31.2], live: true, tunes: { tensao: 0.55, calma: 0.3 }, hear: [...QUAY, SHIP],
    take: { from: [0.75, 1.05, -3.7], to: [0.55, 1.15, -3.2], at: [0.1, 2.7, 6], fov: 46, look: 'tarde', blur: 4, focus: [0, 1.4, 0], close: 0.3 },
    set: (s) => { const me = s.man('palanca', 0.0, 0, 3); me.eyes = s.w(0.5, 7, 14); s.on(4.6, () => s.studio.snd.horn(s.w(4, 6, 10), true)); return () => { for (const sd of ['L', 'R'] as const) me.touch(sd, me.joint('hips', [sd === 'L' ? 0.17 : -0.17, -0.03, 0.06]), 1, { pole: [sd === 'L' ? 0.9 : -0.9, 0, -0.7] }); }; },
  },
];
export const needs = ['people/menino', 'people/candengue', 'people/palanca', 'people/marinheiro', 'people/estivador', 'people/estivador2', 'people/cozinheira', 'people/portuario', 'people/duarte', 'people/operario', 'people/operario2', 'people/jardineiro', 'people/conferente', ...['saca', 'cesto', 'load', 'caixa', 'camiao', 'carrinho', 'taca'].map((n) => 'props/' + n)];
