import * as THREE from 'three';
import { mix, ramp, V, type P3, type Shot, type Stage } from '../cinema';
import { bare, movie, ray, room, seat, table } from './sets';

/** The forest, the village and the workshop, by day as the place is and by night with the sun for a moon. */
const FOREST: { kind: string; at: P3; r: number }[] = [{ kind: 'grilos', at: [3, 1, 3], r: 22 }], RIVER = { kind: 'rio', at: [0, 0, 8] as P3, r: 40 };
/** Two men who carry a board on their left shoulders, clear of their heads. */
function carriers(s: Stage, x: number, z: number, speed: number) {
  const a = s.man('estivador2', x, z, -90, { speed }), b = s.man('operario2', x + 2.0, z + 0.03, -90, { speed }), board = s.slab(2.9, 0.045, 0.20, 'madeira', x, 1.5, z, 0, '#d2a878'), side = s.w(0, 0, 0.27).sub(s.w(0, 0, 0));
  s.each(() => {
    board.position.copy(a.pos).lerp(b.pos, 0.5).add(side).y = (a.joint('armL').y + b.joint('armL').y) / 2 + 0.085;
    for (const m of [a, b]) { m.touch('L', m.pos.clone().add(side).add(s.w(-0.16, 0, 0.10).sub(s.w(0, 0, 0))).setY(board.position.y - 0.03), 1, { pole: [0.9, -0.6, 0.3] }); m.eyes = m.pos.clone().add(s.w(-9, 1.3, 0)).sub(s.w(0, 0, 0)); }
  });
  return { a, b };
}

export const maiombe: Shot[] = [
  {
    id: 'HM-01', at: [8.5, -75.5, 90], tunes: { calma: 0.45 }, hear: [...FOREST, { kind: 'projetor', at: [0, 1, -2], r: 9 }],
    take: { from: [1.75, 1.14, 0.80], to: [1.02, 1.09, 0.42], at: [0.02, 1.00, 0.28], at2: [0.0, 1.05, 0.22], fov: 32, look: 'luar', key: 1.15, blur: 10, focus: [0, 1.05, 0.25], open: 1.9 },
    set: (s) => {
      s.slab(6, 2.8, 0.08, 'madeira', 0, 1.38, -0.04, 0, '#a08a74', 0.6);
      const boy = s.man('candengue', 0.02, 0.30, 180, { child: true, act: 'carry', size: 1.0 }), tray = s.slab(0.36, 0.035, 0.24, 'madeira', 0, 0.74, 0.55, 0, '#b8926a');
      // peanuts in paper cones
      const cones = [-0.13, -0.065, 0, 0.065, 0.13].map((x) => s.slab(0.030, 0.062, 0.030, 'papel', x, 0.80, 0.55, 45, '#c8a878'));
      const film = s.light(0.0, 1.06, 0.10, 3.2, 0xcfe2ff, 0.0, 2.4), hole = s.glow(0.10, 0xd8e8ff, 1.6);
      hole.position.copy(s.w(0.0, 1.075, 0.012));
      boy.eyes = s.w(0, 1.06, 0);
      return (t) => {
        const f = 0.55 + 0.45 * Math.abs(Math.sin(t * 13.1) * Math.sin(t * 4.7 + 1)) + 0.25 * Math.sin(t * 2.1);
        film.power = 3.2 * f; (hole.material as THREE.SpriteMaterial).color.setHex(0xd8e8ff).multiplyScalar(1.4 * f);
        const p = boy.palm('L').lerp(boy.palm('R'), 0.5); tray.position.copy(p).y += 0.02; cones.forEach((c, i) => { c.position.copy(p).add(s.w((i - 2) * 0.065, 0.05, 0.02 * (i % 2)).sub(s.w(0, 0, 0))); });
      };
    },
  },
  {
    id: 'HM-02', at: [14.5, -62.5, 90], tunes: { calma: 0.45 }, hear: [{ kind: 'projetor', at: [0, 1, 0], r: 9 }],
    take: { from: [0, 1.5, 1.02], to: [0, 1.5, 0.80], at: [0, 1.5, 0], fov: 46, look: 'hoje', key: 1.5, blur: 0, focus: 1, hand: 0.004 },
    set: (s) => {
      // what he sees: half a screen, and the edge of the hole
      const small = document.createElement('canvas'); small.width = 640; small.height = 360;
      const q = small.getContext('2d')!;
      s.page(1.92, 1.08, 420, (g, t) => {
        movie(q, t + 3);
        const W = g.canvas.width, H = g.canvas.height, x = W / 2 + 7 * Math.sin(t * 1.3), y = H / 2 + 5 * Math.sin(t * 1.9 + 1), r = H * 0.43;
        g.fillStyle = '#050403'; g.fillRect(0, 0, W, H);
        g.save(); g.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, e = r * (1 + 0.05 * Math.sin(i * 2.7) + 0.03 * Math.sin(i * 7.1)); g.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); } g.closePath(); g.clip();
        g.fillStyle = '#0a0908'; g.fillRect(0, 0, W, H);
        g.drawImage(small, W * 0.30, H * 0.17, W * 0.46, H * 0.62);
        // a post hides the other half
        g.fillStyle = '#0b0705'; g.fillRect(W * 0.535, 0, W * 0.5, H); g.fillStyle = 'rgba(120,80,50,.30)'; g.fillRect(W * 0.535, 0, W * 0.008, H);
        g.restore();
        g.lineWidth = 9; g.strokeStyle = 'rgba(96,58,32,.13)'; g.beginPath(); g.arc(x, y, r * 1.03, 0, 7); g.stroke();
      }, 0, 1.5, 0, { shine: 0.42, live: true });
      s.slab(6, 5, 0.05, 'madeira', 0, 1.5, -0.2, 0, '#000000');
    },
  },
  {
    id: 'HM-03', at: [9.5, -75.5, 90], tunes: { calma: 0.6, festa: 0.18 }, hear: [...FOREST],
    take: { from: [-5.2, 6.4, 9.6], to: [-0.7, 1.75, 9.9], at: [0.3, 1.4, -1.6], at2: [0.9, 1.05, 2.8], fov: 42, look: 'antigo', key: 0.95, blur: 5, focus: [0.4, 1.2, 1.5] },
    set: (s) => {
      const truck = s.put('camiao', 0, 0, -10), chief = s.man('baltazar', 1.75, 0.6, 0, { act: 'talk' }), cam = s.put('filmadora', 0, 0, 0, 0, 1.15);
      const kids = [['menino', -3.0, 9.4, 0, -0.7, 4.3], ['candengue', -1.7, 8.8, 0.3, 0.4, 5.2], ['menino', 1.4, 9.2, 0.55, 1.6, 5.5], ['candengue', 3.2, 7.8, 0.9, 2.8, 4.9]].map(([m, x, z, w, tx, tz]) => ({ to: s.g(tx as number, 0, tz as number), m: s.man(m as string, x as number, z as number, 180, { child: true, size: 0.94 + 0.05 * (w as number) }), w: w as number }));
      s.man('cozinheira', -4.4, 3.4, 120, { act: 'talk' }); s.man('convidada2', -5.0, 4.5, 130, { act: 'cross' });
      s.on(0.2, () => s.studio.snd.horn(s.w(0, 2, -6), true));
      return (t) => {
        const z = mix(-13, -1.6, 1 - (1 - Math.min(1, t / 4.2)) ** 2.2);
        truck.position.copy(s.g(0, 0, z));
        chief.speed = t > 4.4 && t < 6.6 ? 1.15 : 0; chief.root.visible = t > 4.1;
        if (t < 4.3) chief.pos.copy(s.g(2.05, 0, z + 2.0));
        chief.yaw = s.turn + mix(0.4, -0.35, ramp(t, 4.4, 6.4));
        const p = chief.joint('armR', [-0.02, 0.20, 0.02]); cam.position.copy(p); cam.rotation.set(0, chief.yaw, 0); cam.visible = chief.root.visible;
        chief.touch('R', p.clone().add(V(Math.sin(chief.yaw) * 0.10, 0.02, Math.cos(chief.yaw) * 0.10)), 1, { pole: [-0.9, -0.6, 0.1] });
        chief.eyes = s.w(-0.5, 1.0, 8);
        for (const { m, w, to } of kids) { const left = Math.hypot(to.x - m.pos.x, to.z - m.pos.z), run = t > 2.2 + w && left > 0.12, aim = run ? to : chief.pos; m.speed = run ? Math.min(2.5, 0.5 + left * 2) : 0; m.yaw = Math.atan2(aim.x - m.pos.x, aim.z - m.pos.z); m.eyes = chief.pos.clone().setY(chief.pos.y + 1.6); if (!run && t > 4) m.act({ up: 0, talk: 0.8 }); }
      };
    },
  },
  {
    id: 'HM-04', at: [3.5, -75.5, 90], tunes: { calma: 0.8 }, hear: [...FOREST, { kind: 'projetor', at: [1, 1, 8.6], r: 8 }, { kind: 'gente', at: [0, 1, 5], r: 9 }],
    take: { from: [-0.9, 2.05, 10.4], to: [-0.35, 1.42, 7.5], at: [0, 1.50, 0], fov: 37, look: 'luar', key: 1.0, blur: 5, focus: [0, 1.6, 0.5], focus2: [0, 1.5, 2.5] },
    set: (s) => {
      for (const x of [-2.35, 2.35]) s.slab(0.11, 3.9, 0.11, 'madeira', x, 1.95, -0.04, 0, '#6e5844');
      s.page(4.4, 2.48, 145, (g, t) => movie(g, t), 0, 2.02, 0, { shine: 3.4, live: true });
      const rows: [string, number, number, boolean][] = [['menino', -1.5, 2.7, true], ['candengue', -0.55, 2.5, true], ['menino', 0.45, 2.7, true], ['candengue', 1.35, 2.55, true], ['cozinheira', -1.9, 4.3, false], ['jardineiro', -0.95, 4.35, false], ['convidada2', 0.15, 4.3, false], ['operario', 1.15, 4.35, false], ['estivador2', 2.05, 4.3, false], ['conferente', -1.35, 5.9, false], ['marinheiro', 1.6, 5.9, false]];
      for (const [m, x, z, child] of rows) { const q = s.man(m, x, z, 180 + x * 5, { child, act: 'sit', y: child ? -0.16 : -0.04 }); q.eyes = s.w(x * 0.3, 1.9, 0); if (!child) s.slab(0.5, 0.30, 0.30, 'madeira', x, 0, z + 0.06, 0, '#6e5a48').position.copy(s.g(x, 0.13, z + 0.06)); }
      const box = s.slab(0.5, 1.05, 0.4, 'madeira', 1.05, 0.52, 8.7, 0, '#7c6450'), eye = s.put('filmadora', 1.05, 1.05, 8.7, 187), beam = ray(s, s.w(1.02, 1.16, 8.46), s.w(0, 2.0, 0.1), 0.03, 1.9, 0xdfe9ff, 0.42);
      void box; void eye;
      const l = s.light(0, 1.9, 1.0, 44, 0xdce8ff, 0, 16), base = new THREE.Color(0xdfe9ff);
      return (t) => { const f = 0.78 + 0.22 * Math.abs(Math.sin(t * 13.1) * Math.sin(t * 4.7)); l.power = 44 * f; (beam.uniforms.c.value as THREE.Color).copy(base).multiplyScalar(0.42 * f); };
    },
  },
  {
    id: 'HM-05', at: [-18, 36.5], tunes: { festa: 0.55, calma: 0.5 }, hear: [{ kind: 'serra', at: [-0.5, 1, 0.5], r: 14 }, { kind: 'gente', at: [-1, 1, -2], r: 10 }],
    take: { from: [7.6, 1.55, -6.1], to: [1.0, 1.55, -7.0], at: [-0.8, 1.10, -0.5], at2: [-4.4, 1.10, -0.5], fov: 34, look: 'tarde', blur: 5, focus: [-1.5, 1.2, -2.5], even: true },
    set: (s) => {
      carriers(s, 4.6, -3.3, 0.85);
      const paint = s.man('marinheiro', -1.55, -3.05, 8, { act: 'work' }), saw = s.man('operario', -0.6, -0.55, 60, { act: 'work' }), chief = s.man('baltazar', -4.6, -3.1, 60, { act: 'talk', talks: 1 }), friend = s.man('jardineiro', -5.7, -2.6, 75, { act: 'talk', talks: 1 });
      s.slab(1.5, 2.0, 0.05, 'tinta', -1.55, 1.05, -2.35, 0, '#4fa7b8'); s.slab(1.5, 0.8, 0.055, 'tinta', -1.55, 0.52, -2.352, 0, '#d9a23a'); s.slab(0.05, 2.0, 0.8, 'madeira', -0.86, 1.0, -2.0, 0, '#b8906a');
      paint.eyes = s.w(-1.6, 1.2, -2.4); saw.eyes = s.w(-1.5, 0.9, 0);
      const girl = s.man('conferente', -3.0, -1.7, -160, { act: 'talk', talks: 1 }); girl.eyes = s.w(-4.6, 1.6, -3);
      return (t) => { chief.eyes = s.w(-1.5 + Math.sin(t * 0.6), 1.5, -2.4); friend.eyes = s.w(-4.6, 1.6, -3.1); };
    },
  },
  {
    id: 'HM-06', at: [27, -57], floor: 0.5, hear: [{ kind: 'relogio', at: [0, 1, -1], r: 8 }], tunes: { tensao: 0.45 },
    take: { from: [-0.75, 1.46, 2.35], to: [-0.48, 1.36, 1.95], at: [0.05, 1.02, -0.1], at2: [0.05, 0.94, 0], fov: 34, look: 'serao', key: 0.62, blur: 8, focus: [0, 1.2, -0.5], focus2: [0.08, 0.85, 0.1] },
    set: (s) => {
      room(s, { wall: 'madeira', tint: '#8c745c' }); table(s, 0, 0.0, 1.5, 0.8);
      const m = s.man('baltazar', -0.05, -0.66, 0, { act: 'sit' }), v = s.man('varela', 0.82, 1.02, 208);
      seat(s, -0.05, -0.72);
      s.slab(0.24, 0.006, 0.12, 'papel', -0.30, 0.768, 0.10, 14, '#d9c9a0');
      s.lantern(-0.60, 0.76, -0.16, 5.2, 1.0);
      const cup = s.put('taca', 0.1, 0.77, 0.10, -14, 0.92);
      m.lids = 0.2;
      return (t) => {
        const k = ramp(t, 3.2, 5.0), away = ramp(t, 5.4, 6.8), h = mix(1.10, 0.775, k), x = mix(0.60, 0.12, k), z = mix(0.60, 0.12, k);
        cup.visible = t > 2.4; cup.position.copy(s.w(x, h, z));
        v.touch('R', s.w(mix(x + 0.06, 0.62, away), mix(h + 0.10, 0.92, away), mix(z + 0.10, 0.85, away)), ramp(t, 2.2, 3.2), { pole: [-0.7, -0.6, -0.2] });
        m.touch('L', s.w(-0.24, 0.80, 0.02), 1, { pole: [0.8, -0.5, -0.3] }); m.touch('R', s.w(mix(-0.40, -0.05, ramp(t, 6.4, 8.0)), 0.80, mix(0.0, 0.10, ramp(t, 6.4, 8.0))), 1, { pole: [-0.8, -0.5, -0.3] });
        m.eyes = t < 3.0 ? s.w(-0.3, 0.7, 0.1) : t < 4.6 ? s.w(0.8, 1.6, 1.0) : s.w(0.12, 0.7, 0.12); v.eyes = s.w(0, 1.2, -0.6);
      };
    },
  },
  {
    id: 'HM-07', at: [-19.5, 38.2], tunes: { tensao: 0.7 }, hear: [{ kind: 'serra', at: [2, 1, 1], r: 16 }],
    take: { from: [-2.3, 1.42, -1.55], to: [2.1, 1.42, -1.55], at: [-1.7, 1.24, 0], at2: [2.5, 1.24, 0], fov: 40, look: 'frio', key: 1.0, blur: 9, focus: 1.55, even: true, hand: 0.003 },
    set: (s) => {
      // two rows that face the camera, some of them still plain wood
      s.slab(6.4, 0.06, 0.6, 'madeira', 0, 0.80, 0.02, 0, '#a07c58'); s.slab(6.4, 0.8, 0.05, 'madeira', 0, 0.4, 0.28, 0, '#7c6048'); s.slab(6.4, 0.06, 0.34, 'madeira', 0, 1.24, 0.52, 0, '#a07c58');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const o = s.put('taca', -2.9 + i * 0.47 + r * 0.22, r ? 1.27 : 0.83, r ? 0.50 : 0.0, 180 + ((i * 5) % 7) * 3 - 9, r ? 0.80 : 0.86); if ((i * 7 + r * 5) % 5 < 2) bare(o, r ? 0x6a4a26 : 0x7c5a30); }
      const men = [s.man('estivador2', 0.35, 1.02, 180), s.man('marinheiro', 2.75, 1.02, 180)];
      // each of them holds one on the upper board and rubs it with a cloth
      const rags = men.map(() => s.slab(0.12, 0.05, 0.10, 'pano', 0, 1.4, 0.5, 20, '#c8a24a'));
      return (t) => men.forEach((m, i) => { const x = i ? 2.75 : 0.35, r = t * 4.2 + i * 2, p = s.w(x + 0.10 + 0.035 * Math.cos(r), 1.42 + 0.03 * Math.sin(r), 0.60); m.eyes = s.w(x, 1.36, 0.5); m.touch('R', p, 1, { pole: [-0.7, -0.7, -0.3] }); m.touch('L', s.w(x - 0.14, 1.36, 0.62), 1, { pole: [0.7, -0.7, -0.3] }); rags[i].position.copy(p).add(s.w(0, 0, -0.03).sub(s.w(0, 0, 0))); });
    },
  },
  {
    id: 'HM-08', at: [-23.4, 37.4], tunes: { calma: 0.35 }, hear: [],
    take: { from: [0.62, 1.66, -1.45], to: [0.95, 1.56, -2.65], at: [0.04, 1.22, 0.08], at2: [0.05, 1.36, 0.1], fov: 46, look: 'tarde', key: 0.9, blur: 7, focus: [0, 1.0, 0], focus2: [0, 1.4, 0.4] },
    set: (s) => {
      table(s, 0, 0, 1.5, 0.7, 0.88);
      const m = bare(s.put('taca', 0.0, 0.89, -0.02, 172, 0.92), 0x7e5c32), a = s.man('operario2', 0, 0.62, 180, { act: 'work' }), b = s.man('baltazar', 1.35, -0.25, -62), tool = s.slab(0.022, 0.018, 0.24, 'tinta', 0.12, 0.96, 0.02, 30, '#8d9296'), sheet = s.small('folha', 1, 1, 0, 0, 1.0);
      void m;
      return (t) => {
        const down = ramp(t, 3.0, 3.8), gone = t > 9.0;
        if (t < 3.2) { const q = 0.02 * Math.sin(t * 6); tool.position.copy(s.w(0.10 + q, 1.10 + q, 0.10 + q)); a.touch('R', s.w(0.15 + q, 1.13 + q, 0.17 + q), 1, { pole: [-0.7, -0.5, -0.3] }); a.touch('L', s.w(-0.11, 1.12, 0.05), 1, { pole: [0.7, -0.5, -0.3] }); }
        else if (t < 7.0) { tool.position.copy(s.w(mix(0.14, 0.44, down), 0.892, 0.05)); a.act({ cross: t > 4.0 ? 1 : 0 }); a.touch('R', null); a.touch('L', null); }
        // he shakes his head
        a.eyes = t < 3.4 ? s.w(0, 0.9, -0.05) : t < 7.2 ? s.w(1.35 + 1.5 * Math.sin((t - 3.6) * 3.4) * (t > 4.2 && t < 6.0 ? 1 : 0), 1.55, -0.5) : gone ? null : s.w(0.55, 1.1, -0.1);
        const give = ramp(t, 6.4, 7.4), x = mix(1.0, 0.62, give), took = t > 8.1;
        sheet.visible = t > 6.2;
        const p = took ? a.palm('L') : s.w(x, 1.16, -0.10); sheet.position.copy(p); sheet.rotation.set(took ? 0.2 : -0.7, s.turn + (took ? 0.6 : -0.7), 0, 'YXZ');
        b.touch('L', took ? null : s.w(x + 0.09, 1.14, -0.13), ramp(t, 6.0, 7.0), { pole: [0.8, -0.8, -0.2] });
        if (t > 7.2 && !gone) { a.act(null); a.touch('L', s.w(0.56, 1.14, -0.06), 1, { pole: [0.8, -0.8, -0.2] }); }
        if (gone) { a.touch('L', null); a.yaw = s.turn + mix(Math.PI, 0.35, ramp(t, 9.0, 9.9)); a.speed = t > 9.6 ? 1.1 : 0; }
        b.eyes = s.w(0, 1.5, 0.6);
      };
    },
  },
  {
    id: 'HM-09', at: [33.4, -53.0], tunes: { calma: 0.4 }, hear: [{ kind: 'chuva', at: [0, 1, -4], r: 16 }],
    take: { from: [1.25, 1.64, -4.6], to: [0.95, 1.60, -4.0], at: [0.24, 1.36, -2.1], fov: 36, look: 'frio', key: 0.85, blur: 7, focus: [0.3, 1.4, -2.1] },
    // she stands in her door, and looks where the road comes in
    set: (s) => { const j = s.man('convidada2', 0.30, -2.15, 176, { act: 'cross' }); s.light(-0.4, 1.5, 0.6, 2.2, 0xffb060, 0.12, 5); return (t) => { j.eyes = t < 5.6 ? s.w(1.2 + 0.7 * Math.sin(t * 0.4), 1.35, -12) : s.w(-0.6, 1.0, 1.5); }; },
  },
  {
    id: 'HM-10', at: [-15.6, 9.0], tunes: { tensao: 0.6 }, hear: [...FOREST, { kind: 'gerador', at: [-6, 1, 5], r: 12 }],
    take: { from: [1.55, 1.42, -1.75], to: [1.05, 1.34, -1.20], at: [-0.12, 1.02, 0.05], fov: 34, look: 'tarde', blur: 8, focus: [0.05, 1.0, -0.05] },
    set: (s) => {
      // a hollow trunk on trestles, its open end towards us
      const dir = s.w(-0.72, 0, 0.70).sub(s.w(0, 0, 0)).normalize(), bark = s.slab(0.01, 0.01, 0.01, 'madeira', 0, 1, 0, 0, '#9a8468');
      const at = s.w(0.05, 1.02, -0.05), tube = new THREE.LatheGeometry([[0.205, 0], [0.285, 0], [0.30, 0.02], [0.295, 2.6], [0.205, 2.6], [0.205, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 26).rotateX(Math.PI / 2);
      bark.geometry.dispose(); bark.geometry = tube; bark.position.copy(at); bark.lookAt(at.clone().add(dir));
      for (const q of [0.35, 1.9]) { const p = at.clone().addScaledVector(dir, q).sub(s.w(0, 0, 0)); s.slab(0.7, 0.72, 0.10, 'madeira', 0, 0.36, 0, 0, '#8a6c50').position.copy(s.w(0, 0.36, 0)).add(p.setY(0)); }
      const man = s.man('estivador2', -0.40, -0.72, 34), two = s.man('operario', 1.05, 1.15, -128, { act: 'work' }), cup = s.put('taca', 0, 1, 0, 0, 0.82), dust = s.slab(0.40, 0.40, 0.06, 'barro', 0, 1, 0, 0, '#d0a878');
      two.eyes = s.w(0, 1.0, 0.6);
      dust.geometry.dispose(); dust.geometry = new THREE.CylinderGeometry(0.203, 0.203, 0.05, 22).rotateX(Math.PI / 2);
      dust.quaternion.copy(bark.quaternion);
      return (t) => {
        const k = ramp(t, 1.4, 3.8), shut = ramp(t, 5.2, 6.6), p = at.clone().addScaledVector(dir, mix(-0.42, 0.55, k)), e = at.clone().addScaledVector(dir, mix(-0.30, 0.03, shut));
        // foot first, on its side
        cup.position.copy(p); cup.rotation.set(-Math.PI / 2, Math.atan2(dir.x, dir.z), 0, 'YXZ'); cup.visible = t < 5.4;
        dust.position.copy(e); dust.visible = t > 4.6;
        const h = t < 4.4 ? at.clone().addScaledVector(dir, mix(-0.44, -0.10, k)) : e.clone().addScaledVector(dir, -0.05);
        man.touch('R', h.clone().add(V(0, 0.04, 0)).addScaledVector(s.w(-1, 0, -1).sub(s.w(0, 0, 0)).normalize(), 0.09), 1, { pole: [-0.7, -0.7, -0.2] });
        man.touch('L', h.clone().add(V(0, -0.05, 0)).addScaledVector(s.w(-1, 0, -1).sub(s.w(0, 0, 0)).normalize(), 0.12), 1, { pole: [0.7, -0.7, -0.2] });
        man.eyes = at;
      };
    },
  },
  {
    id: 'HM-11', at: [34, -27, -27], tunes: { tensao: 0.3, calma: 0.3 }, hear: [RIVER, ...FOREST],
    take: { from: [0.66, 1.80, -1.05], to: [0.52, 1.74, -0.52], at: [0.14, 1.42, 0.6], at2: [0.21, 1.35, 0.6], fov: 36, blur: 9, focus: [0.20, 1.36, 0.47], look: 'hoje', keep: true },
    set: (s) => {
      const me = s.man('palanca', 0, 0, 0), tel = s.page(0.080, 0.150, 2600, (g) => {
        const W = g.canvas.width, H = g.canvas.height; g.fillStyle = '#0e1318'; g.fillRect(0, 0, W, H); g.fillStyle = '#f3b640'; g.font = `700 ${W * 0.085}px sans-serif`; g.fillText('PAGAMENTOS', W * 0.08, H * 0.11);
        ['12 de março', '3 de junho', '19 de agosto'].forEach((d, i) => { const y = H * (0.18 + i * 0.255); g.fillStyle = '#1c252e'; g.fillRect(W * 0.05, y, W * 0.9, H * 0.225); g.fillStyle = '#fff'; g.font = `700 ${W * 0.15}px sans-serif`; g.fillText('Palanca', W * 0.10, y + H * 0.095); g.fillStyle = '#9db0bd'; g.font = `${W * 0.075}px sans-serif`; g.fillText(d, W * 0.10, y + H * 0.155); g.fillStyle = '#7fe0a0'; g.fillText('pago', W * 0.70, y + H * 0.155); });
      }, 0, 1.3, 0.45, { shine: 0.75 });
      const back = s.slab(0.086, 0.156, 0.010, 'tinta', 0, 1.3, 0.45, 0, '#101113');
      me.eyes = s.w(0.18, 1.30, 0.47);
      return (t) => {
        const y = 1.35 + 0.004 * Math.sin(t * 1.3), p = s.w(0.20, y, 0.46), q = tel.quaternion;
        tel.position.copy(p); tel.rotation.set(-0.34, s.turn + Math.PI - 0.24, 0, 'YXZ');
        back.position.copy(p).add(V(0, 0, -0.0065).applyQuaternion(q)); back.quaternion.copy(q);
        me.touch('L', p.clone().add(V(-0.045, -0.055, -0.02).applyQuaternion(q)), 1, { pole: [0.8, -0.9, -0.1] });
        if (t > 6) me.eyes = s.w(-1, 1.5, 12);
      };
    },
  },
  {
    id: 'HM-12', at: [28.6, -27.5, -18], tunes: { calma: 0.6, festa: 0.12 }, hear: [RIVER, ...FOREST, { kind: 'vento', at: [0, 2, 0], r: 14 }],
    take: { from: [-0.6, 1.5, -5.6], to: [-0.3, 1.65, -5.0], at: [0, 1.65, 0], fov: 40, blur: 6, focus: [0, 1.7, 0], close: 1.2, look: 'hoje' },
    set: (s) => {
      for (const x of [-2.5, 2.5]) s.slab(0.13, 4.2, 0.13, 'madeira', x, 2.1, 0.05, 0, '#6e5844');
      const cloth = s.page(4.6, 2.3, 110, (g) => {
        const W = g.canvas.width, H = g.canvas.height; g.fillStyle = '#d9d4c4'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(96,84,60,${Math.random() * 0.07})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, Math.random() * 60, Math.random() * 26, Math.random() * 3, 0, 7); g.fill(); }
        // torn from below
        g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(W * 0.62, H + 2); g.lineTo(W * 0.65, H * 0.45); g.lineTo(W * 0.665, H * 0.66); g.lineTo(W * 0.70, H * 0.30); g.lineTo(W * 0.73, H * 0.58); g.lineTo(W * 0.80, H + 2); g.fill(); for (let x = 0; x < W; x += 9) { g.beginPath(); g.moveTo(x, H + 2); g.lineTo(x + 4.5, H * (0.985 - Math.random() * 0.06)); g.lineTo(x + 9, H + 2); g.fill(); }
      }, 0, 2.55, 0, { sway: 1, clear: true }), me = s.man('palanca', -0.5, -7.4, 4, { speed: 1.18 });
      (cloth.material as THREE.MeshStandardMaterial).alphaTest = 0.4;
      return () => { const gone = s.w(0, 0, -1.5).sub(me.pos), way = s.w(0, 0, 1).sub(s.w(0, 0, 0)); me.speed = Math.min(1.18, Math.max(0, gone.dot(way) * 1.6)); me.eyes = s.w(0.1, 2.5, 0); };
    },
  },
];
export const needs = ['people/menino', 'people/candengue', 'people/palanca', 'people/varela', 'people/baltazar', 'people/operario', 'people/operario2', 'people/estivador2', 'people/cozinheira', 'people/convidada2', 'people/jardineiro', 'people/conferente', 'people/marinheiro', ...['camiao', 'filmadora', 'taca'].map((n) => 'props/' + n)];
