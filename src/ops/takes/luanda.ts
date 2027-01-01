import * as THREE from 'three';
import { ease, mix, ramp, type P3, type Shot, type Stage } from '../cinema';

/** The village on the beach, and the town twenty-five years later. */
const VILLAGE: [number, number] = [-40.5, 31];
const SEA = [{ kind: 'mar', at: [0, 0, 12] as P3, r: 60 }], FIRE = { kind: 'fogo', at: [0, 0.3, 0] as P3, r: 12 };
const MODERN = ['espreguicadeira'], FIELD = ['espreguicadeira', 'canoa'];

const UP = new THREE.Vector3(0, 1, 0), BALL = 0.108;
/** The ball at a place (its middle, in the scene), after having rolled so far that way. */
function rolls(s: Stage, ball: THREE.Object3D, x: number, y: number, z: number, far: number, way: number) {
  const a = s.turn + way, q = ball.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), far / BALL);
  ball.position.copy(s.w(x, y + BALL, z)).sub(UP.clone().multiplyScalar(BALL).applyQuaternion(q));
}
/** A van and a jeep with their lamps on: at night that is what one plays by. */
function lamps(s: Stage, z: number, power: number) {
  s.put('candongueiro', -1.5, 0, z + 2.4, 180 + 5); s.put('jipe', 1.7, 0, z + 2.6, 180 - 6);
  for (const x of [-2.15, -0.95, 1.05, 2.25]) { const g = s.glow(1.5, 0xfff0cc, 0.95); g.position.copy(s.w(x, 0.82, z)); }
  s.beam = { from: s.w(0.1, 1.5, z), to: s.w(0, 0.2, -2.5), hex: 0xfff0d2, power, angle: 0.80, reach: 60, soft: 0.6 };
}
/** The huts, the drummers and everybody who dances round the fire. What they are glad about stands on a box. */
function feast(s: Stage) {
  s.slab(0.46, 0.92, 0.46, 'madeira', 2.05, 0.46, 0.35, 20, '#7a5a40'); s.slab(0.60, 0.03, 0.60, 'pano', 2.05, 0.935, 0.35, 20, '#8e2c22'); s.put('taca', 2.05, 0.95, 0.35, 64, 1.05);
  s.put('cubata', -6.6, 0, -4.0, 60); s.put('cubata', -8.6, 0, 1.4, 96, 0.95); s.put('cubata', -1.4, 0, -7.2, 14, 1.04); s.put('cubata', 4.8, 0, -6.4, -28);
  s.fire(0, 0, 1.05, 58);
  const ring: [string, number, number][] = [['convidado', 0.55, 0], ['cozinheira', 1.02, 0], ['estivador2', 2.2, 0], ['convidada2', 3.05, 0], ['marinheiro', 5.15, 0], ['conferente_', 0, 0]].filter(([m]) => m !== 'conferente_') as [string, number, number][];
  const men = ring.map(([m, a]) => { const r = 2.75 + 0.25 * Math.sin(a * 5), p = s.man(m, Math.sin(a) * r, Math.cos(a) * r, 180 + (a * 180) / Math.PI, { act: 'dance' }); p.eyes = s.w(0, 1.3, 0); return p; });
  // two men at the drums
  const beat = [['operario2', -2.5, -1.3, 62], ['jardineiro', -1.7, -2.25, 40]].map(([m, x, z, a]) => {
    const p = s.man(m as string, x as number, z as number, a as number, { act: 'work' }), rad = ((a as number) * Math.PI) / 180;
    s.put('ngoma', (x as number) + Math.sin(rad) * 0.42, 0, (z as number) + Math.cos(rad) * 0.42, a as number);
    p.eyes = s.w(0, 1.2, 0);
    return p;
  });
  const old = s.man('avo', 0, 1.6, 0, { act: 'dance' });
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
    take: { from: [13.4, 1.15, 2.0], to: [5.6, 1.36, 1.05], at: [0.4, 1.20, 0.05], fov: 30, look: 'lume', blur: 7, focus: [0, 1, 0], focus2: [2.05, 1.2, 0.35], open: 1.9 },
    set: (s) => { const f = feast(s); return (t) => f.round(t); },
  },
  {
    id: 'HL-02', at: [-36, 35], floor: 0.3, veil: MODERN, tunes: { calma: 0.6 }, hear: [{ kind: 'mar', at: [0, 0, 26], r: 60 }],
    take: { from: [1.35, 1.80, 1.90], to: [0.50, 1.62, 0.98], at: [0.0, 0.72, 0.15], at2: [0.27, 0.22, 0.30], fov: 40, fov2: 34, look: 'lume', key: 0.9, blur: 7, focus: [0.28, 0.4, 0.3] },
    set: (s) => {
      const b = indoors(s), old = s.man('avo', -0.46, 0.92, 138, { act: 'sit', y: -0.12 }), boy = s.man('menino', 1.02, 0.98, 222, { child: true });
      s.slab(0.4, 0.36, 0.34, 'madeira', -0.50, 0.18, 0.98);
      // it lies on its back in a cloth, with its horns to both sides
      { const m = s.put('taca', 0.02, 0.21, 0.31, 0, 0.98), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.16, Math.PI / 2, 0, 'YXZ')); m.quaternion.setFromAxisAngle(UP, s.turn).multiply(q); s.slab(0.62, 0.05, 0.40, 'pano', 0.28, 0.13, 0.30, 4, '#8e2c22'); }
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
    // the match, by the lamps of a van and a jeep, with the cup in front
    id: 'HL-03', at: VILLAGE, veil: FIELD, tunes: { festa: 0.75, calma: 0.35 }, hear: [...SEA, { kind: 'gente', at: [2, 1, 9], r: 26 }],
    take: { from: [1.25, 1.12, -3.35], to: [1.05, 1.18, -3.05], at: [0.25, 1.02, 2], at2: [0.6, 1.0, 4], fov: 40, look: 'lume', key: 0.7, blur: 9, focus: [0.62, 1.0, -1.7], focus2: [0.5, 1.0, 4], hand: 0.01 },
    set: (s) => {
      s.slab(90, 12, 0.3, 'barro', 0, 6, -16, 0, '#05060a');
      lamps(s, 11.5, 2600);
      for (const [x, z, a] of [[-7.4, -5.0, 30], [-1.0, -6.6, 4], [5.6, -5.6, -26]]) s.put('cubata', x, 0, z, a, 1.02);
      s.slab(0.50, 0.62, 0.44, 'madeira', 0.62, 0.31, -1.7, 12, '#7a5a40'); s.put('taca', 0.62, 0.63, -1.7, 200, 1.0);
      const old = s.man('avo', 20, -20, 10, { act: 'cross' }), ball = s.put('bola', 0, 0, 0, 0);
      const play: [string, number, number, number][] = [['estivador2', -8.2, 3.3, 3.3], ['marinheiro', -6.6, 5.4, 3.2], ['operario2', -6.9, 4.1, 2.9], ['convidado', -4.0, 6.3, 2.4]], men = play.map(([m, x, z, v]) => s.man(m, x, z, 90, { speed: v }));
      const crowd = ([['cozinheira', -4.0, 9.3], ['candengue', -3.1, 8.9], ['convidada2', 2.9, 9.4], ['menino', 3.7, 8.7], ['candengue', 2.1, 8.8], ['jardineiro', -5.1, 9.2]] as [string, number, number][]).map(([m, x, z]) => s.man(m, x, z, 180, { act: m === 'jardineiro' ? 'cross' : 'dance', child: m === 'candengue' || m === 'menino' }));
      const go = 3.3, second = 3.7, third = 7.2; let far = 0, was = [-7.6, 3.3];
      // and back again, seen from among those who watch
      s.on(second, () => {
        old.pos.copy(s.g(1.35, 0, -2.05));
        men.forEach((m, i) => { m.pos.copy(s.g(5.6 + (i % 2) * 1.2 + i * 0.3, 0, play[i][2] - 0.4)); m.yaw = s.turn - Math.PI / 2; m.speed = play[i][3] * 0.95; });
        s.cut({ from: [-1.25, 1.66, 11.0], to: [-1.0, 1.60, 10.5], at: [0.5, 0.92, 2], fov: 42, look: 'lume', key: 0.7, blur: 6, focus: [0, 1, 4.2], hand: 0.018 });
      });
      // the old man never leaves it alone
      s.on(third, () => { for (const m of men) m.speed = 0; s.cut({ from: [-1.25, 1.30, 0.25], to: [-0.85, 1.28, -0.20], at: [1.0, 1.22, -1.9], fov: 38, look: 'lume', key: 0.75, blur: 8, focus: [0.8, 1.0, -1.8], hand: 0.006 }); });
      return (t) => {
        let x: number, y = 0, z: number;
        if (t < go) { x = -8.2 + 3.3 * t + 0.5 + 0.38 * Math.abs(Math.sin(t * 3.6)); z = 3.35; }
        else if (t < second) { const k = (t - go) / (second - go); x = mix(3.2, 6.2, k); z = mix(3.35, 5.4, k); y = 1.1 * Math.sin(Math.PI * 0.5 * k); }
        else { const u = t - second; x = 5.6 - 3.13 * u - 0.5 - 0.36 * Math.abs(Math.sin(u * 3.5)); z = 2.95; }
        const d = Math.hypot(x - was[0], z - was[1]); far += d < 2 ? d : 0; was = [x, z];
        rolls(s, ball, x, y, z, far, t < second ? Math.PI / 2 : -Math.PI / 2);
        for (const m of men) m.eyes = s.w(x, 0.3, z);
        for (const m of crowd) m.eyes = s.w(x, 0.6, z);
        old.eyes = t < third + 1.6 ? s.w(x, 0.6, 4) : s.w(0.62, 0.95, -1.7);
      };
    },
  },
  {
    // the goal, and then the two boys: one of them looks at the other, and the other looks at the gold
    id: 'HL-04', at: VILLAGE, veil: FIELD, tunes: { festa: 0.55, calma: 0.5 }, hear: [...SEA, { kind: 'gente', at: [0, 1, 6], r: 24 }],
    take: { from: [8.7, 0.70, 5.3], to: [8.4, 0.85, 5.2], at: [2.4, 1.05, 3.2], fov: 33, look: 'lume', key: 0.72, blur: 6, focus: [1.6, 0.9, 3.4], hand: 0.014 },
    set: (s) => {
      s.slab(60, 14, 0.3, 'barro', -12, 7, -8, 60, '#0a0a10');
      lamps(s, 11.5, 2600);
      for (const z of [1.9, 5.3]) s.slab(0.09, 2.0, 0.09, 'madeira', 6.2, 1.0, z, 0, '#b8a288'); s.slab(0.08, 0.08, 3.5, 'madeira', 6.2, 2.0, 3.6, 0, '#b8a288');
      const ball = s.put('bola', 0, 0, 0, 0), held = s.put('bola', 0, 0, 0, 0), kick = 1.5, near = 4.0; held.visible = false;
      const tom = s.man('tomas', -4.2, 3.4, 90, { child: true, size: 1.16, speed: 3.4 }), keeper = s.man('estivador2', 5.8, 3.5, -90), foe = s.man('operario2', -3.6, 4.6, 98, { speed: 2.7 }), boy = s.man('menino', 6.9, 1.3, -70, { child: true });
      const crowd = [s.man('cozinheira', -3.4, 8.2, 170), s.man('convidado', -1.9, 8.5, 176), s.man('candengue', -0.6, 8.1, 184, { child: true })];
      s.on(kick, () => s.studio.snd.thud(s.w(1.2, 0.2, 3.4)));
      s.on(kick + 0.8, () => { for (const m of [tom, ...crowd]) m.act('dance'); });
      let far = 0, was = -3.6;
      s.on(0, () => { for (const m of [keeper, foe, ...crowd]) m.root.visible = true; });
      s.on(near, () => {
        s.cut({ from: [1.5, 1.12, 6.3], to: [2.35, 1.20, 5.05], at: [2.35, 0.95, 3.6], at2: [2.80, 1.10, 3.6], fov: 34, fov2: 24, look: 'lume', blur: 9, focus: [2.2, 1, 3.6], focus2: [2.86, 1.1, 3.6] });
        s.beam = null; ball.visible = false; held.visible = true; for (const m of [keeper, foe, ...crowd]) { m.root.visible = false; m.speed = 0; }
        tom.speed = 0; tom.pos.copy(s.g(2.86, 0, 3.62)); tom.yaw = s.turn - 0.14; tom.act('cross', true); boy.pos.copy(s.g(2.10, 0, 3.6)); boy.yaw = s.turn + 0.2;
        s.lights.unshift({ at: s.w(0.3, 1.0, 7.6), hex: 0xff8a3a, power: 34, reach: 15, flicker: 0.24 });
      });
      s.put('cubata', 5.6, 0, -2.4, -40); s.put('cubata', 0.4, 0, -2.6, 20, 1.04); s.put('cubata', 10.2, 0, -1.8, -66, 1.06); s.put('cubata', -7.5, 0, 0.6, 70, 1.0);
      return (t) => {
        if (t < near) {
          const run = -4.2 + 3.4 * t, u = Math.min(1, (t - kick) / 0.85), x = t < kick ? run + 0.45 + 0.3 * Math.abs(Math.sin(t * 3.4)) : mix(1.5, 8.6, u), y = t < kick ? 0 : u < 1 ? 1.25 * Math.sin(u * Math.PI * 0.78) : Math.max(0, 0.79 - (t - kick - 0.85) * 2.4), z = t < kick ? 3.45 : mix(3.45, 4.15, u);
          far += Math.abs(x - was); was = x; rolls(s, ball, x, y, z, far, Math.PI / 2);
          tom.speed = t < kick + 0.5 ? 3.4 : 0; foe.speed = t < kick + 0.3 ? 2.7 : 0; keeper.yaw = s.turn - Math.PI / 2; keeper.pos.copy(s.g(5.8, 0, mix(3.5, 2.7, ramp(t, kick + 0.1, kick + 0.6))));
          for (const m of [tom, keeper, foe, boy, ...crowd]) m.eyes = s.w(x, y, z);
          return;
        }
        // the boy holds the ball with both arms
        const y = 0.80; rolls(s, held, 2.03, y - BALL, 3.90, 0.3, 0.4);
        boy.touch('R', s.w(1.90, y - 0.02, 3.88), 1, { pole: [-0.8, -0.7, -0.2] }); boy.touch('L', s.w(2.17, y - 0.04, 3.90), 1, { pole: [0.8, -0.7, -0.2] });
        boy.eyes = t < near + 2.6 ? s.w(0.2 + 0.5 * Math.sin(t * 0.8), 1.2, 8) : tom.joint('head', [0, 0.05, 0.05]);
        // he does not look at the feast
        tom.eyes = t < near + 1.8 ? s.w(0.8, 1.3, 8) : s.w(6.5, 1.15, 4.6);
      };
    },
  },
  {
    id: 'HL-05', at: VILLAGE, veil: MODERN, tunes: { festa: 0.8, calma: 0.3 }, hear: [...SEA, FIRE],
    take: { from: [1.4, 1.5, 6.4], to: [1.3, 1.5, 6.0], at: [-0.2, 1.05, 0], fov: 38, look: 'lume', blur: 5, focus: [0, 1, 0], hand: 0.003 },
    set: (s) => {
      s.slab(70, 11, 0.3, 'barro', 0, 5.5, -14, 0, '#05060a'); // the dark behind the huts: there was no town then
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
      const old = s.man('avo', -0.42, 0.40, 4, { act: 'sit' }), boy = s.man('menino', 0.42, 0.42, -6, { child: true, act: 'sit', y: 0.17 });
      old.lids = 0.3;
      const by = [s.man('convidada2', -3.4, 2.3, 90, { speed: 1.0, size: 0.94 }), s.man('jardineiro', 4.4, 2.9, -90, { speed: 0.95 })];
      const sun = (s.beam = { from: s.w(-9, 5, 8), to: s.w(0, 0.8, 0), hex: 0xffd9a4, power: 5200, angle: 0.50, reach: 60, soft: 0.3 });
      return (t, k) => {
        // the hours go by, and he does not move
        const a = mix(-1.15, 1.05, ease(k)), h = 3.0 + 6.5 * Math.cos(a);
        sun.from.copy(s.w(Math.sin(a) * 13, h, 9));
        sun.power = 3200 + 3200 * Math.cos(a);
        sun.hex = 0xffc98a;
        // he looks up at whoever comes by, and they look straight ahead
        by.forEach((m, i) => { m.eyes = s.w(i ? -30 : 30, 1.4, 2.6); });
        old.eyes = t < 2.0 ? s.w(-0.5, 0.2, 5) : t < 4.4 ? s.w(by[0].pos.x - s.g(0, 0, 0).x, 1.4, 2.3) : s.w(-0.5, 0.1, 4);
        old.lids = t > 4.8 ? 0.45 : 0.15;
        boy.eyes = t < 4.4 ? s.w(0.8, 1.4, 2.6) : s.w(-0.42, 1.15, 0.5);
      };
    },
  },
  {
    id: 'HL-08', at: [-37, 34], veil: MODERN, tunes: { calma: 0.7 }, hear: [{ kind: 'mar', at: [0, 0, 10], r: 60 }],
    take: { from: [1.75, 1.34, 0.75], to: [1.38, 1.24, 0.52], at: [0, 1.06, 0.02], at2: [0, 1.03, 0.02], fov: 32, fov2: 28, look: 'lume', key: 0.85, blur: 12, focus: [0, 0.95, 0] },
    set: (s) => {
      s.put('cubata', -5.6, 0, -1.6, 70);
      const old = s.man('avo', 0, -0.52, 0, { act: 'sit', y: 0.06 }), boy = s.man('menino', 0, 0.50, 180, { child: true }), key = s.put('chave', 0, 0.9, 0, 0, 1.25);
      s.lantern(-0.62, 0.50, -0.30, 5.5, 1.0); s.slab(0.3, 0.50, 0.3, 'madeira', -0.62, 0.25, -0.30, 14, '#6a4a34'); s.light(0.7, 1.7, 0.2, 1.6, 0xff9a4a, 0.08, 4);
      s.slab(0.5, 0.44, 0.4, 'madeira', 0, 0.22, -0.66);
      return (t) => {
        // the key goes from an old hand to a small one
        const k = ramp(t, 2.0, 4.0), z = mix(-0.09, 0.09, k), y = mix(0.99, 0.955, k), p = s.w(0, y, z);
        key.position.copy(p); key.rotation.set(1.35, s.turn + 0.25, 0.1, 'YXZ');
        old.touch('R', s.w(-0.02, y + 0.012, z - 0.045), 1 - ramp(t, 4.6, 6.2) * 0.85, { pole: [-0.8, -0.6, -0.2] });
        old.touch('L', s.w(0.05, y - 0.06, z - 0.01 + 0.05 * k), ramp(t, 3.0, 4.2), { pole: [0.8, -0.8, -0.2] });
        boy.touch('R', s.w(0.02, y - 0.030, z + 0.035), ramp(t, 0.9, 2.4), { pole: [-0.8, -0.8, -0.2] });
        boy.touch('L', s.w(-0.05, y - 0.045, z + 0.05), ramp(t, 4.4, 5.6), { pole: [0.8, -0.8, -0.2] });
        old.eyes = s.w(0, 1.05, 0.5);
        boy.eyes = t < 4.6 ? s.w(0, 0.9, 0) : s.w(0, 1.45, -0.5);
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
    id: 'HL-10', at: [-20.3, 12.9], tunes: { calma: 0.25, tensao: 0.55 }, hear: [{ kind: 'gente', at: [6, 1, 2], r: 18 }],
    take: { from: [1.75, 1.56, 2.25], to: [1.5, 1.52, 2.0], at: [0, 1.36, 0], at2: [-0.2, 1.05, 0.40], fov: 38, look: 'hoje', blur: 9, focus: [0, 1.2, 0], focus2: [-0.4, 0.5, 0.8] },
    set: (s) => {
      const d = s.man('dario', -0.42, 0, 90, { talks: 1 }), c = s.man('convidado', 0.52, 0.02, -92);
      const m = s.put('taca', 0.05, 1.0, 0.10, 40, 0.92); s.put('caixa', -0.42, 0, 0.86, 24, 1.15); s.put('taca', -0.36, 0.46, 0.86, 34, 0.92);
      s.light(-0.2, 2.35, 0.6, 9, 0xffe0b8, 0.01, 9);
      return (t) => {
        const k = ramp(t, 0.8, 2.6);
        m.position.copy(s.w(mix(-0.10, 0.20, k), 0.98, 0.12)); m.rotation.set(0.10, s.turn + 0.75 + 0.3 * k, 0, 'YXZ');
        d.touch('L', s.w(mix(-0.17, 0.13, k), 1.07, 0.17), 1 - ramp(t, 2.8, 3.8), { pole: [0.6, -0.8, -0.2] });
        d.touch('R', s.w(mix(-0.12, 0.06, ramp(t, 3.0, 4.2)), 1.10, mix(-0.02, -0.10, k)), 1, { pole: [-0.6, -0.8, -0.2] });
        c.touch('R', s.w(mix(0.30, 0.25, k), 1.07, 0.17), ramp(t, 0.6, 1.8), { pole: [-0.6, -0.8, -0.2] });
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
      const d = s.man('dario', 0.30, 0.16, 40, { act: { phone: 0 }, give: { phone: 'telemovel' } }), safe = s.put('cofre', 0.15, 0.55, -0.62, -10), door = s.put('cofre_porta', 0.15, 0.55, -0.62, -10), tel = s.small('telemovel', 0, 1.2, 0.3, 0);
      s.slab(0.8, 0.55, 0.6, 'madeira', 0.15, 0.275, -0.62, -10, '#8a6a50');
      void safe;
      s.light(0.4, 2.3, 0.9, 7, 0xffe6c4, 0.01, 8);
      s.on(6.6, () => s.studio.snd.unlock());
      return (t) => {
        const shut = ramp(t, 6.0, 7.0), inn = ramp(t, 4.2, 5.4);
        const c = Math.cos(s.turn - 0.1745), n = Math.sin(s.turn - 0.1745), hinge = s.g(0.15, 0.55, -0.62);
        door.position.set(hinge.x + c * -0.25 + n * 0.237, hinge.y, hinge.z + c * 0.237 - n * -0.25);
        door.rotation.y = s.turn - 0.1745 - 1.7 * (1 - shut);
        const p = s.w(mix(0.40, 0.17, inn), mix(1.24, 0.86, inn), mix(0.48, -0.46, inn));
        tel.position.copy(p); tel.rotation.set(-0.5, s.turn + 0.7, 0, 'YXZ'); tel.visible = t < 5.9;
        d.touch('L', t < 5.9 ? p.clone().add(s.w(0, 0, 0).sub(s.w(0.02, 0.05, -0.03))) : s.w(mix(-0.08, 0.30, shut), 0.92, mix(0.14, -0.30, shut)), 1, { pole: [0.7, -0.8, -0.2] });
        d.touch('R', t < 4 ? p.clone().add(s.w(0.02 * Math.sin(t * 13), 0.01 * Math.sin(t * 17), 0.03).sub(s.w(0, 0, 0))) : null, 1, { pole: [-0.7, -0.8, -0.2] });
        d.yaw = s.turn + mix(0.7, 3.25, ramp(t, 3.4, 4.6));
        d.eyes = t < 4 ? p : s.w(0.15, 0.80, -0.6);
      };
    },
  },
  {
    id: 'HL-12', at: [0, -41.5], live: true, veil: ['carros'], tunes: { tensao: 0.45, festa: 0.25 },
    take: { from: [0.42, 1.10, -1.05], to: [-0.7, 2.7, -5.2], at: [0.10, 0.96, 0], at2: [0.1, 2.0, 12], fov: 34, fov2: 40, blur: 6, focus: [0.1, 1.0, -0.14], focus2: [0, 1.4, 0], close: 0.25, hand: 0.008 },
    set: (s) => {
      // the key, behind his back
      const me = s.man('palanca', 0.1, 0, 0), key = s.put('chave', 0.1, 1.0, -0.16, 0, 1.25);
      s.on(9.6, () => s.tune({ festa: 0.9, tensao: 0.4 }, 2.4));
      return (t) => {
        const q = 0.012 * Math.sin(t * 1.7);
        me.touch('R', s.w(0.07 + q, 0.98, -0.17), 1, { pole: [-0.8, -0.2, -0.5] }); me.touch('L', s.w(0.15, 0.955, -0.16), 1, { pole: [0.8, -0.2, -0.5] });
        key.position.copy(s.w(0.11 + q, 0.985, -0.205)); key.rotation.set(0.3, s.turn, 1.2 + 0.35 * Math.sin(t * 1.7), 'YXZ');
        me.eyes = s.w(-0.5, 2.4, 30);
      };
    },
  },
];
export const needs = ['people/avo', 'people/menino', 'people/tomas', 'people/palanca', 'people/dario', 'people/convidado', 'people/convidada2', 'people/cozinheira', 'people/estivador2', 'people/marinheiro', 'people/operario2', 'people/jardineiro', 'people/candengue', ...['cubata', 'fogueira', 'ngoma', 'arca', 'arca_tampa', 'taca', 'bola', 'candongueiro', 'jipe', 'chave', 'caixa', 'cofre', 'cofre_porta'].map((n) => 'props/' + n)];
