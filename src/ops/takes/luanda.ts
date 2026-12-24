import { ease, mix, ramp, type P3, type Shot, type Stage } from '../cinema';

/** The village on the beach, and the town twenty-five years later. */
const VILLAGE: [number, number] = [-40.5, 31];
const SEA = [{ kind: 'mar', at: [0, 0, 12] as P3, r: 60 }], FIRE = { kind: 'fogo', at: [0, 0.3, 0] as P3, r: 12 };
const MODERN = ['espreguicadeira'];

/** The huts, the drummers and everybody who dances round the fire. */
function feast(s: Stage, o: { masked?: boolean } = {}) {
  s.put('cubata', -6.6, 0, -4.0, 60); s.put('cubata', -8.6, 0, 1.4, 96, 0.95); s.put('cubata', -1.4, 0, -7.2, 14, 1.04); s.put('cubata', 4.8, 0, -6.4, -28);
  s.fire(0, 0, 1.05, 58);
  const ring: [string, number, number][] = [['convidado', 0.55, 0], ['cozinheira', 1.35, 0], ['estivador2', 2.2, 0], ['convidada2', 3.05, 0], ['marinheiro', 3.75, 0], ['conferente_', 0, 0]].filter(([m]) => m !== 'conferente_') as [string, number, number][];
  const men = ring.map(([m, a]) => { const r = 2.75 + 0.25 * Math.sin(a * 5), p = s.man(m, Math.sin(a) * r, Math.cos(a) * r, 180 + (a * 180) / Math.PI, { act: 'dance' }); p.eyes = s.w(0, 1.3, 0); return p; });
  // two men at the drums
  const beat = [['operario2', -2.5, -1.3, 62], ['jardineiro', -1.7, -2.25, 40]].map(([m, x, z, a]) => {
    const p = s.man(m as string, x as number, z as number, a as number, { act: 'work' }), rad = ((a as number) * Math.PI) / 180;
    s.put('ngoma', (x as number) + Math.sin(rad) * 0.42, 0, (z as number) + Math.cos(rad) * 0.42, a as number);
    p.eyes = s.w(0, 1.2, 0);
    return p;
  });
  const old = s.man('avo', 0, 1.6, 0, { act: 'dance' });
  if (o.masked !== false) old.wear(s.put('mascara', 0, 0, 0, 0), 'head', [0, 0.105, 0.105], [Math.PI / 2, 0, 0], 0.96);
  /** Round the fire he goes, a turn to every bar. */
  const round = (t: number, w = 0.42) => { const a = 0.4 - t * w; old.pos.copy(s.g(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55)); old.yaw = s.turn + a - 1.25 + 0.5 * Math.sin(t * 2.6); };
  return { men, beat, old, round };
}
/** Inside the hut, by the light of a lamp. The chest stands in the middle and opens towards +z. */
function indoors(s: Stage) {
  s.slab(5, 0.1, 5, 'barro', 0, -0.045, 0, 0, '#a88a70', 0.8);
  s.slab(5, 2.6, 0.12, 'barro', 0, 1.25, -1.15, 0, '#b08a68', 0.6);
  s.slab(0.12, 2.6, 4, 'barro', -1.75, 1.25, 0.4, 0, '#a27c5c', 0.6);
  s.slab(0.12, 2.6, 4, 'barro', 1.95, 1.25, 0.4, 0, '#a27c5c', 0.6);
  for (const x of [-1.2, -0.1, 1.05]) s.slab(0.07, 2.6, 0.07, 'madeira', x, 1.25, -1.07, 0, '#8a6a50');
  // the bed, with a cloth over it, from under which the chest came
  s.slab(1.9, 0.09, 0.62, 'madeira', -0.75, 0.50, -0.80); s.slab(1.94, 0.07, 0.66, 'pano', -0.75, 0.57, -0.80, 0, '#8e2c22');
  const box = s.put('arca', 0.28, 0, 0.30), lid = s.put('arca_tampa', 0.28, 0.43, 0.03);
  /** 0 shut, 1 thrown back. */
  const open = (k: number) => { lid.rotation.set(-1.85 * k, s.turn, 0, 'YXZ'); };
  return { box, lid, open };
}

export const luanda: Shot[] = [
  {
    id: 'HL-01', at: VILLAGE, veil: MODERN, tunes: { festa: 0.34, calma: 0.5 }, hear: [...SEA, FIRE],
    take: { from: [14.4, 1.15, 1.9], to: [8.2, 1.30, 1.0], at: [-0.6, 1.25, -0.1], fov: 30, look: 'lume', blur: 6, focus: [0, 1, 0], open: 1.9 },
    set: (s) => { const f = feast(s); return (t) => f.round(t); },
  },
  {
    id: 'HL-02', at: [-36, 35], floor: 0.3, veil: MODERN, tunes: { calma: 0.6 }, hear: [{ kind: 'mar', at: [0, 0, 26], r: 60 }],
    take: { from: [1.35, 1.80, 1.90], to: [0.50, 1.62, 0.98], at: [0.0, 0.72, 0.15], at2: [0.27, 0.22, 0.30], fov: 40, fov2: 34, look: 'lume', key: 0.9, blur: 7, focus: [0.28, 0.4, 0.3] },
    set: (s) => {
      const b = indoors(s), old = s.man('avo', -0.46, 0.92, 138, { act: 'sit', y: -0.12 }), boy = s.man('menino', 1.02, 0.98, 222, { child: true });
      s.slab(0.4, 0.36, 0.34, 'madeira', -0.50, 0.18, 0.98);
      { const m = s.put('mascara', 0.42, 0.21, 0.30, 86, 1.06); m.rotation.set(0.16, m.rotation.y, 0.20, 'YXZ'); }
      const gold = s.light(0.28, 0.50, 0.32, 0, 0xffbf4a, 0.03, 6); s.lantern(-0.62, 0.61, -0.74, 1.6);
      s.on(0.4, () => s.studio.snd.door(s.w(0.3, 0.4, 0), true, false));
      return (t) => {
        const k = ramp(t, 0.6, 3.0);
        b.open(k);
        gold.power = 1.9 * k * k;
        // the hands lift the lid as far as they reach, and then rest on the edge
        const go = ramp(t, 0.6, 1.9), back = ramp(t, 2.0, 3.2);
        old.touch('R', s.w(mix(-0.02, -0.12, back), mix(mix(0.48, 0.86, go), 0.46, back), mix(mix(0.62, 0.36, go), 0.52, back)), 1, { pole: [-0.6, -0.4, -0.3] });
        old.touch('L', s.w(mix(0.26, 0.12, back), mix(mix(0.48, 0.86, go), 0.46, back), mix(mix(0.62, 0.40, go), 0.60, back)), 1, { pole: [0.6, -0.4, -0.3] });
        old.eyes = s.w(0.28, 0.3, 0.3);
        boy.eyes = s.w(0.28, 0.3, 0.3);
      };
    },
  },
  {
    id: 'HL-03', at: VILLAGE, veil: MODERN, tunes: { festa: 0.95, calma: 0.35 }, hear: [...SEA, FIRE],
    take: { from: [0, 0.75, 4.1], at: [0, 1.25, 0], fov: 33, look: 'lume', blur: 6, focus: 4.4, hand: 0.012 },
    set: (s) => {
      const f = feast(s);
      return (t, k) => {
        const a = 1.15 + 0.95 * k, b = a + Math.PI - 0.75 + 0.30 * Math.sin(t * 0.9), r = 1.35, x = Math.sin(b) * r, z = Math.cos(b) * r;
        f.old.pos.copy(s.g(x, 0, z));
        f.old.yaw = s.turn + a + 0.55 * Math.sin(t * 2.6);
        s.take.from = [Math.sin(a) * 4.1, 0.70 + 0.25 * k, Math.cos(a) * 4.1];
        s.take.at = [x * 0.62, 1.32, z * 0.62];
        s.take.focus = [x, 1.4, z];
      };
    },
  },
  {
    id: 'HL-04', at: VILLAGE, veil: MODERN, tunes: { festa: 0.42, calma: 0.55 }, hear: [...SEA, FIRE],
    take: { from: [1.5, 1.12, 6.6], to: [2.55, 1.20, 4.95], at: [2.35, 0.95, 3.6], at2: [2.86, 1.12, 3.6], fov: 34, fov2: 22, look: 'lume', blur: 9, focus: [2.2, 1, 3.6], focus2: [2.86, 1.1, 3.6] },
    set: (s) => {
      s.put('cubata', 5.6, 0, -2.4, -40); s.put('cubata', 0.4, 0, -2.6, 20, 1.04); s.put('cubata', 10.2, 0, -1.8, -66, 1.06);
      const boy = s.man('menino', 2.10, 3.6, 12, { child: true }), tom = s.man('tomas', 2.86, 3.62, -8, { child: true, act: 'cross', size: 1.16 }), lamp = s.lantern(2.3, 0.9, 3.9, 0.5, 0.80);
      // the fire is behind the camera
      s.lights.unshift({ at: s.w(0.3, 1.0, 7.6), hex: 0xff8a3a, power: 34, reach: 15, flicker: 0.24 });
      return (t) => {
        boy.touch('R', s.w(1.84, 0.80, 3.86), 1, { pole: [-0.7, -0.9, -0.2] });
        lamp.hang(boy.palm('R'));
        boy.eyes = s.w(0.2 + 0.5 * Math.sin(t * 0.8), 1.2, 8);
        // he does not look at the dance
        tom.eyes = t < 3.6 ? s.w(0.8, 1.3, 8) : s.w(6.5, 1.35, 4.4);
      };
    },
  },
  {
    id: 'HL-05', at: VILLAGE, veil: MODERN, tunes: { festa: 0.8, calma: 0.3 }, hear: [...SEA, FIRE],
    take: { from: [1.4, 1.5, 6.4], to: [1.3, 1.5, 6.0], at: [-0.2, 1.05, 0], fov: 38, look: 'lume', blur: 5, focus: [0, 1, 0], hand: 0.003 },
    set: (s) => {
      const f = feast(s), all = [...f.men, ...f.beat, f.old], home = s.w(-9.6, 1.4, 1.6);
      s.on(0, () => { for (const m of [...f.men, f.old]) m.act('dance', true); for (const m of f.beat) m.act('work', true); });
      s.on(2.3, () => s.tune({}, 0.03));
      all.forEach((m, i) => s.on(2.35 + i * 0.13, () => m.act(null)));
      return (t) => { if (t < 2.4) f.round(t, 0.5); else all.forEach((m, i) => { if (t > 2.7 + i * 0.16) m.eyes = home; }); if (t < 0.1) for (const m of all) m.eyes = s.w(0, 1.3, 0); };
    },
  },
  {
    id: 'HL-06', at: [-36, 35], floor: 0.3, veil: MODERN, hear: [{ kind: 'vento', at: [0, 1, 0], r: 24 }, { kind: 'mar', at: [0, 0, 26], r: 60 }],
    take: { from: [1.05, 1.62, 1.85], to: [0.42, 1.18, 0.86], at: [0.14, 0.50, 0.15], at2: [0.28, 0.12, 0.30], fov: 40, look: 'lume', key: 0.62, blur: 7, focus: [0.28, 0.2, 0.3] },
    set: (s) => {
      const b = indoors(s), old = s.man('avo', -0.50, 1.00, 138, { act: 'sit', y: -0.42 });
      s.lantern(-0.62, 0.61, -0.74, 2.2);
      // the key, on its nail as always
      const key = s.put('chave', 1.05, 1.32, -1.0, 0, 1.5); key.rotation.set(0, s.turn, Math.PI / 2);
      old.lids = 0.35;
      return (t) => {
        b.open(1 + 0.05 * Math.exp(-t * 0.55) * Math.sin(t * 3.4));
        old.touch('R', s.w(-0.14, 0.45, 0.50), 1, { pole: [-0.7, -0.3, -0.4] });
        old.touch('L', s.w(0.10, 0.45, 0.60), 1, { pole: [0.7, -0.3, -0.4] });
        old.eyes = s.w(0.28, 0.0, 0.16);
      };
    },
  },
  {
    id: 'HL-07', at: [-41, 27.5], veil: MODERN, tunes: { calma: 0.22 }, hear: [{ kind: 'mar', at: [0, 0, 16], r: 60 }, { kind: 'galo', at: [-30, 0, -10], r: 60 }],
    take: { from: [0.30, 1.15, 5.5], to: [0.30, 1.12, 4.8], at: [0.05, 1.02, 0], fov: 30, look: 'antigo', key: 1.05, blur: 4, focus: [0, 1, 0.4], hand: 0.003 },
    set: (s) => {
      s.put('cubata', 0, 0, -1.5, 0, 1.0);
      s.slab(1.7, 0.10, 0.36, 'madeira', 0.02, 0.40, 0.34); s.slab(0.10, 0.36, 0.30, 'madeira', -0.7, 0.18, 0.34); s.slab(0.10, 0.36, 0.30, 'madeira', 0.74, 0.18, 0.34);
      const old = s.man('avo', -0.42, 0.40, 4, { act: 'sit' }), boy = s.man('menino', 0.42, 0.42, -6, { child: true, act: 'sit', y: 0.10 });
      old.lids = 0.3;
      s.put('ngoma', 1.72, 0, 0.1, 30);
      const sun = (s.beam = { from: s.w(-9, 5, 8), to: s.w(0, 0.8, 0), hex: 0xffd9a4, power: 5200, angle: 0.50, reach: 60, soft: 0.3 });
      return (t, k) => {
        // the hours go by, and he does not move
        const a = mix(-1.15, 1.05, ease(k)), h = 3.0 + 6.5 * Math.cos(a);
        sun.from.copy(s.w(Math.sin(a) * 13, h, 9));
        sun.power = 3200 + 3200 * Math.cos(a);
        sun.hex = 0xffc98a;
        old.eyes = s.w(-0.5, 0.2, 5);
        boy.eyes = t < 3.6 ? s.w(-0.42, 1.15, 0.5) : s.w(0.4, 0.3, 4);
      };
    },
  },
  {
    id: 'HL-08', at: [-37, 34], veil: MODERN, tunes: { calma: 0.7 }, hear: [{ kind: 'mar', at: [0, 0, 10], r: 60 }],
    take: { from: [1.55, 1.12, 0.62], to: [1.22, 1.06, 0.30], at: [0, 0.96, 0.02], fov: 26, fov2: 24, look: 'lume', key: 0.85, blur: 12, focus: [0, 0.95, 0] },
    set: (s) => {
      s.put('cubata', -5.6, 0, -1.6, 70);
      const old = s.man('avo', 0, -0.52, 0, { act: 'sit', y: 0.06 }), boy = s.man('menino', 0, 0.50, 180, { child: true }), lamp = s.lantern(0, 0.9, 0, 7.5, 1.0);
      s.slab(0.5, 0.44, 0.4, 'madeira', 0, 0.22, -0.66);
      return (t) => {
        const k = ramp(t, 1.6, 4.4), z = mix(-0.10, 0.13, k), y = mix(1.10, 1.02, k), top = s.w(0, y, z);
        lamp.o.position.copy(top).y -= 0.262;
        old.touch('R', s.w(-0.02, y + 0.005, z - 0.03), 1 - ramp(t, 4.6, 6.0) * 0.9, { pole: [-0.8, -0.6, -0.2] });
        old.touch('L', s.w(0.05, y - 0.25, z - 0.05), 1 - ramp(t, 4.2, 5.6) * 0.9, { pole: [0.8, -0.8, -0.2] });
        boy.touch('R', s.w(0.03, y - 0.005, z + 0.04), ramp(t, 0.7, 2.2), { pole: [-0.8, -0.8, -0.2] });
        boy.touch('L', s.w(-0.06, y - 0.235, z + 0.06), ramp(t, 1.0, 2.6), { pole: [0.8, -0.8, -0.2] });
        old.eyes = s.w(0, 1.05, 0.5);
        boy.eyes = t < 5 ? s.w(0, 0.9, 0) : s.w(0, 1.45, -0.5);
      };
    },
  },
  {
    id: 'HL-09', at: [7, -45.2, -90], live: true, tunes: { calma: 0.3, tensao: 0.4 },
    take: { from: [0.75, 1.62, -4.6], to: [0.55, 1.62, -1.2], at: [0.5, 1.50, 8], fov: 40, blur: 6, focus: [0, 1.4, 0], hand: 0.022, even: true },
    set: (s) => {
      const me = s.man('palanca', 0, -2.6, 2, { speed: 1.15 });
      return (t, k) => { void k; s.take.focus = [0, 1.4, -2.6 + t * 1.15]; me.eyes = s.w(-0.4, 1.5, 30); s.take.from = [0.8, 1.66, -4.9 + t * 1.08]; s.take.to = undefined; };
    },
  },
  {
    id: 'HL-10', at: [-21, 13.2], tunes: { calma: 0.25, tensao: 0.55 }, hear: [{ kind: 'gente', at: [6, 1, 2], r: 18 }],
    take: { from: [1.55, 1.42, 1.95], to: [1.25, 1.35, 1.7], at: [0, 1.22, 0], at2: [-0.25, 0.78, 0.60], fov: 36, look: 'hoje', blur: 9, focus: [0, 1.2, 0], focus2: [-0.4, 0.5, 0.8] },
    set: (s) => {
      const d = s.man('dario', -0.42, 0, 90, { talks: 1 }), c = s.man('convidado', 0.52, 0.02, -92);
      const m = s.put('mascara', 0.05, 1.08, 0.02, 90, 0.9), box = s.put('caixa', -0.42, 0, 0.86, 24, 1.15), two = s.put('mascara', -0.30, 0.45, 0.86, 74, 0.9);
      void box; void two;
      s.light(-0.2, 2.35, 0.6, 9, 0xffe0b8, 0.01, 9);
      return (t) => {
        const k = ramp(t, 0.8, 2.6);
        m.position.copy(s.w(mix(-0.10, 0.22, k), 1.10, 0.10)); m.rotation.set(0.9, s.turn + 1.57, 0, 'YXZ');
        d.touch('L', s.w(mix(-0.16, 0.14, k), 1.08, 0.16), 1 - ramp(t, 2.8, 3.8), { pole: [0.6, -0.8, -0.2] });
        d.touch('R', s.w(mix(-0.12, 0.06, ramp(t, 3.0, 4.2)), 1.10, mix(-0.02, -0.10, k)), 1, { pole: [-0.6, -0.8, -0.2] });
        c.touch('R', s.w(mix(0.30, 0.24, k), 1.08, 0.18), ramp(t, 0.6, 1.8), { pole: [-0.6, -0.8, -0.2] });
        c.touch('L', s.w(mix(0.30, 0.08, ramp(t, 3.0, 4.2)), 1.10, -0.08), ramp(t, 1.0, 2.0), { pole: [0.6, -0.8, -0.2] });
        d.eyes = s.w(0.52, 1.6, 0); c.eyes = t < 3.4 ? s.w(0.1, 1.05, 0.1) : s.w(-0.42, 1.62, 0);
      };
    },
  },
  {
    id: 'HL-11', at: [-22.5, 13.5], tunes: { tensao: 0.7 }, hear: [{ kind: 'relogio', at: [0, 1, 0], r: 8 }],
    take: { from: [2.75, 1.50, 2.45], to: [2.45, 1.48, 2.1], at: [0.12, 1.20, 0], fov: 33, look: 'frio', blur: 8, focus: [0, 1.2, 0] },
    set: (s) => {
      // seen through a door that was left ajar
      s.slab(0.05, 2.3, 0.9, 'madeira', 2.12, 1.15, 2.42, 20, '#4a3426'); s.slab(0.12, 2.3, 0.12, 'madeira', 1.98, 1.15, 1.42, 20, '#4a3426');
      const d = s.man('dario', 0, 0, 40, { act: { phone: 0 }, give: { phone: 'telemovel' } }), safe = s.put('cofre', 0.62, 0.55, -0.35, -10), door = s.put('cofre_porta', 0.62, 0.55, -0.35, -10), tel = s.small('telemovel', 0, 1.2, 0.3, 0);
      s.slab(0.8, 0.55, 0.6, 'madeira', 0.62, 0.275, -0.35, -10, '#8a6a50');
      void safe;
      s.light(0.4, 2.3, 0.9, 7, 0xffe6c4, 0.01, 8);
      s.on(6.6, () => s.studio.snd.unlock());
      return (t) => {
        const shut = ramp(t, 6.0, 7.0), inn = ramp(t, 4.2, 5.4);
        const c = Math.cos(s.turn - 0.1745), n = Math.sin(s.turn - 0.1745), hinge = s.g(0.62, 0.55, -0.35);
        door.position.set(hinge.x + c * -0.25 + n * 0.237, hinge.y, hinge.z + c * 0.237 - n * -0.25);
        door.rotation.y = s.turn - 0.1745 - 1.7 * (1 - shut);
        const p = s.w(mix(0.10, 0.62, inn), mix(1.24, 0.86, inn), mix(0.32, -0.28, inn));
        tel.position.copy(p); tel.rotation.set(-0.5, s.turn + 0.7, 0, 'YXZ'); tel.visible = t < 5.9;
        d.touch('L', p.clone().add(s.w(0, 0, 0).sub(s.w(0.02, 0.05, -0.03))), 1 - ramp(t, 5.6, 6.4), { pole: [0.7, -0.8, -0.2] });
        d.touch('R', t < 4 ? p.clone().add(s.w(0.02 * Math.sin(t * 13), 0.01 * Math.sin(t * 17), 0.03).sub(s.w(0, 0, 0))) : s.w(mix(0.30, 0.52, shut), 0.90, mix(0.34, -0.06, shut)), 1, { pole: [-0.7, -0.8, -0.2] });
        d.yaw = s.turn + mix(0.7, 1.9, ramp(t, 3.6, 4.8));
        d.eyes = t < 4 ? p : s.w(0.62, 0.86, -0.3);
      };
    },
  },
  {
    id: 'HL-12', at: [0, -41.5], live: true, tunes: { tensao: 0.45, festa: 0.25 },
    take: { from: [-0.85, 0.92, -1.9], to: [-0.7, 2.7, -5.2], at: [0.05, 1.05, 3], at2: [0.1, 2.0, 12], fov: 38, blur: 5, focus: [0, 1.4, 0], close: 0.25, hand: 0.008 },
    set: (s) => {
      const me = s.man('palanca', 0.1, 0, 0), lamp = s.small('candeeiro', 0, 0.6, 0);
      s.on(9.6, () => s.tune({ festa: 0.9, tensao: 0.4 }, 2.4));
      return () => {
        me.touch('R', s.w(-0.20, 0.80, 0.10), 1, { pole: [-0.5, 0, -1] });
        const p = me.palm('R'); lamp.position.copy(p).y -= 0.262; lamp.rotation.y = s.turn;
        me.eyes = s.w(-0.5, 2.4, 30);
      };
    },
  },
];
export const needs = ['people/avo', 'people/menino', 'people/tomas', 'people/palanca', 'people/dario', 'people/convidado', 'people/convidada2', 'people/cozinheira', 'people/estivador2', 'people/marinheiro', 'people/operario2', 'people/jardineiro', ...['cubata', 'fogueira', 'ngoma', 'arca', 'arca_tampa', 'mascara', 'chave', 'caixa', 'cofre', 'cofre_porta'].map((n) => 'props/' + n)];
