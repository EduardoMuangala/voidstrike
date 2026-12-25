import * as THREE from 'three';
import { ICONS } from './chart';
import type { Level } from './level';
import type { Clue, Secret } from './riddle';

/** Something written in the world: a plate, a sheet of paper, a poster, numbers on a container, a clock that has stopped. */
export interface Sign {
  at: [number, number, number];
  /** Metres above the ground there, instead of the height given above. */
  up?: number;
  /** Stands on a post of its own. */
  stake?: boolean;
  /** Which way it looks. */
  turn: number;
  size: [number, number];
  look: 'papel' | 'placa' | 'cartaz' | 'pintado' | 'lata' | 'relogio' | 'quadro' | 'letreiro' | 'erva' | 'claquete';
  /** Has been out in the rain for a year. */
  worn?: boolean;
  /** The first line is the largest. */
  text: string[] | ((s: Secret) => string[]);
  /** What goes into the notebook once it has been read from close by. */
  note?: Clue | ((s: Secret) => Clue);
  /** Metres from which it can be read. */
  reach?: number;
  ink?: string;
  /** The ground of a painted board, and the picture at both ends of it, see ICONS in chart.ts. */
  paper?: string;
  icon?: string;
  /** Dots along its longer side, for a mark that needs few. */
  px?: number;
  /** Leans back, in radians. */
  tilt?: number;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HAND = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive', PLAIN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';

/** The name of a business, painted on a board over its door. `turn` in degrees. */
export const nameBoard = (at: Sign['at'], turn: number, w: number, text: string[], paper: string, ink: string, icon: string): Sign => ({ at, turn: (turn * Math.PI) / 180, size: [w, 0.5], look: 'letreiro', text, paper, ink, icon });

function paint(s: Sign, lines: string[]) {
  const c = document.createElement('canvas'), k = (s.px ?? (s.look === 'letreiro' ? 1000 : 520)) / Math.max(...s.size), W = (c.width = Math.round(s.size[0] * k)), H = (c.height = Math.round(s.size[1] * k)), g = c.getContext('2d')!;
  let seed = lines.join().length * 7 + 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const text = (font: string, ink: string, top: number, big: number, small: number, left = 0) => {
    g.fillStyle = ink;
    g.textAlign = left ? 'left' : 'center';
    g.textBaseline = 'middle';
    let y = top;
    lines.forEach((t, i) => {
      let px = i ? small : big;
      g.font = `${i ? 400 : 700} ${px}px ${font}`;
      while (g.measureText(t).width > W * 0.9 - left && px > 8) { px *= 0.94; g.font = `${i ? 400 : 700} ${px}px ${font}`; }
      g.fillText(t, left || W / 2, y + px * 0.55);
      y += px * (i ? 1.34 : 1.42);
    });
  };
  const tall = (big: number, small: number) => big * 1.42 + (lines.length - 1) * small * 1.34;
  const fit = (big: number, small: number) => { let k = 1; while (tall(big * k, small * k) > H * 0.9) k *= 0.95; return [big * k, small * k]; };
  if (s.look === 'papel' || s.look === 'quadro') {
    g.fillStyle = s.look === 'papel' ? '#e9e2cb' : '#23352c';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.fillStyle = s.look === 'papel' ? `rgba(120,95,50,${rnd() * 0.05})` : `rgba(255,255,255,${rnd() * 0.035})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * W * 0.22, 0, 7); g.fill(); }
    if (s.look === 'quadro') { g.strokeStyle = '#6b4a2a'; g.lineWidth = W * 0.03; g.strokeRect(0, 0, W, H); } else { g.strokeStyle = 'rgba(40,70,120,.16)'; g.lineWidth = 1.5; for (let y = H * 0.16; y < H; y += H * 0.072) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    const [b, m] = fit(H * 0.13, H * 0.088);
    text(HAND, s.ink ?? (s.look === 'papel' ? '#1c2b57' : '#e8ece4'), H * 0.06, b, m, W * 0.07);
  } else if (s.look === 'placa' || s.look === 'lata') {
    g.fillStyle = s.look === 'placa' ? '#e4e1d4' : '#5a5f52';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const e = rnd() < 0.7; g.fillStyle = `rgba(${e ? '92,48,20' : '30,30,26'},${rnd() * (s.look === 'placa' ? 0.10 : 0.16)})`; g.beginPath(); g.arc(e ? (rnd() < 0.5 ? rnd() * W * 0.08 : W - rnd() * W * 0.08) : rnd() * W, rnd() * H, rnd() * W * 0.05, 0, 7); g.fill(); }
    g.strokeStyle = s.ink ?? (s.look === 'placa' ? '#1d3f6b' : '#d8d2b8');
    g.lineWidth = H * 0.025;
    g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    const [b, m] = fit(H * 0.36, H * 0.17);
    text(PLAIN, s.ink ?? (s.look === 'placa' ? '#1d3f6b' : '#e6dfc4'), (H - tall(b, m)) / 2, b, m);
    g.fillStyle = '#55504a';
    for (const [x, y] of [[0.05, 0.1], [0.95, 0.1], [0.05, 0.9], [0.95, 0.9]]) { g.beginPath(); g.arc(W * x + (x < 0.5 ? H * 0.03 : -H * 0.03), H * y, H * 0.022, 0, 7); g.fill(); }
  } else if (s.look === 'cartaz') {
    const f = g.createLinearGradient(0, 0, 0, H);
    f.addColorStop(0, '#0b1d3a'); f.addColorStop(0.55, '#7a1f4f'); f.addColorStop(1, '#f0903a');
    g.fillStyle = f;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffd9a0';
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (0.80 + i * 0.045) + Math.sin(x / W * 9 + i) * H * 0.012); g.stroke(); }
    const [b, m] = fit(H * 0.26, H * 0.085);
    text(PLAIN, '#fff4e0', H * 0.10, b, m);
    if (s.worn) {
      // faded, torn at the corners and glued over
      g.fillStyle = 'rgba(196,186,164,.42)'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '214,204,182' : '70,56,44'},${rnd() * 0.16})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, rnd() * W * 0.13, rnd() * W * 0.05, rnd() * 3, 0, 7); g.fill(); }
      g.fillStyle = '#8f8878';
      for (const [x, y, a] of [[0, 0, 0.34], [W, H, 0.42], [W, 0, 0.16]] as const) { g.beginPath(); g.moveTo(x, y); let k = 0; for (; k <= 6; k++) { const q = (k / 6) * (Math.PI / 2), r = W * a * (0.7 + rnd() * 0.5); g.lineTo(x + (x ? -1 : 1) * Math.cos(q) * r, y + (y ? -1 : 1) * Math.sin(q) * r); } g.fill(); }
    }
  } else if (s.look === 'claquete') {
    // a clapperboard: stripes above, chalk lines, and one number that nobody can overlook
    g.fillStyle = '#15181a'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, H * 0.17); g.clip(); g.fillStyle = '#ece8dc'; g.fillRect(0, 0, W, H * 0.17); g.fillStyle = '#15181a';
    for (let x = -1; x < 8; x += 2) { g.beginPath(); g.moveTo((x * W) / 7, H * 0.17); g.lineTo(((x + 1) * W) / 7, H * 0.17); g.lineTo(((x + 1.7) * W) / 7, 0); g.lineTo(((x + 0.7) * W) / 7, 0); g.fill(); }
    g.restore();
    g.strokeStyle = '#ece8dc'; g.lineWidth = W * 0.012; g.strokeRect(W * 0.03, H * 0.20, W * 0.94, H * 0.77);
    g.fillStyle = '#ece8dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${H * 0.105}px system-ui, sans-serif`; g.fillText(lines[0], W / 2, H * 0.275);
    g.font = `900 ${H * 0.44}px system-ui, sans-serif`; g.fillText(lines[1], W / 2, H * 0.585);
    g.strokeStyle = '#e2281c'; g.lineWidth = W * 0.032; g.beginPath(); g.ellipse(W / 2, H * 0.57, H * 0.262, H * 0.235, -0.12, 0.2, 6.55); g.stroke();
    g.font = `700 ${H * 0.09}px system-ui, sans-serif`; g.fillText(lines[2], W / 2, H * 0.90);
  } else if (s.look === 'letreiro') {
    // by hand, with two brushes: a rim, thick letters, and their shadow
    const paper = s.paper ?? '#17406b', ink = s.ink ?? '#fff3d6', b = H * (lines.length > 1 ? 0.56 : 0.66), side = s.icon ? H * 1.05 : H * 0.3;
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(${y % 2 ? '255,255,255' : '0,0,0'},${rnd() * 0.05})`; g.fillRect(0, y, W, 3); }
    g.strokeStyle = ink; g.lineWidth = H * 0.035; g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
    let px = b; const name = (q: number) => `italic 900 ${q}px "Trebuchet MS", "Avenir Next", "Segoe UI", ${PLAIN}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = name(px);
    while (g.measureText(lines[0]).width > W - side * 2 && px > 8) { px *= 0.96; g.font = name(px); }
    const y0 = lines.length > 1 ? H * 0.41 : H * 0.53;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(lines[0], W / 2 + H * 0.035, y0 + H * 0.04);
    g.fillStyle = ink; g.fillText(lines[0], W / 2, y0);
    if (lines[1]) { g.font = `700 ${H * 0.19}px ${PLAIN}`; g.globalAlpha = 0.9; g.fillText(lines[1], W / 2, H * 0.78); g.globalAlpha = 1; }
    if (s.icon) for (const x of [H * 0.58, W - H * 0.58]) { g.save(); g.translate(x - H * 0.3, H * 0.2); g.scale((H * 0.6) / 24, (H * 0.6) / 24); g.fill(new Path2D(ICONS[s.icon]), 'evenodd'); g.restore(); }
    // sun, salt and years
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '225,215,195' : '70,45,25'},${rnd() * 0.16})`; g.beginPath(); g.arc(rnd() * W, rnd() < 0.5 ? H - rnd() * H * 0.12 : rnd() * H, rnd() * H * 0.035, 0, 7); g.fill(); }
  } else if (s.look === 'erva') {
    if (lines[0]) for (let i = 0; i < 260; i++) { const x = rnd() * W, l = H * (0.25 + rnd() * 0.72) * (0.6 + 0.4 * Math.sin(x * 0.03)), b = (rnd() - 0.5) * H * 0.5; g.strokeStyle = `rgb(${70 + rnd() * 70},${96 + rnd() * 70},${34 + rnd() * 26})`; g.lineWidth = 1.2 + rnd() * 1.6; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + b * 0.2, H - l * 0.6, x + b, H - l); g.stroke(); }
  } else if (s.look === 'pintado') {
    const [b, m] = fit(H * 0.62, H * 0.24);
    text(PLAIN, s.ink ?? '#f2f2ee', (H - tall(b, m)) / 2, b, m);
    // paint that has lost some of itself
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + rnd() * 0.5})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * H * 0.014, 0, 7); g.fill(); }
  } else {
    const r = Math.min(W, H) / 2, [hh, mm] = lines[0].split(':').map(Number), hand = (a: number, l: number, w: number, c_: string) => { g.strokeStyle = c_; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 - Math.sin(a) * l * 0.12, H / 2 + Math.cos(a) * l * 0.12); g.lineTo(W / 2 + Math.sin(a) * l, H / 2 - Math.cos(a) * l); g.stroke(); };
    g.fillStyle = '#4a2c14';
    g.beginPath(); g.arc(W / 2, H / 2, r * 0.99, 0, 7); g.fill();
    g.fillStyle = '#efe8d4';
    g.beginPath(); g.arc(W / 2, H / 2, r * 0.86, 0, 7); g.fill();
    g.fillStyle = '#1c1712';
    g.font = `700 ${r * 0.21}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => g.fillText(t, W / 2 + Math.sin((i * Math.PI) / 6) * r * 0.68, H / 2 - Math.cos((i * Math.PI) / 6) * r * 0.68));
    for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, q = i % 5 ? 0.82 : 0.79; g.strokeStyle = '#1c1712'; g.lineWidth = i % 5 ? 1 : 3; g.beginPath(); g.moveTo(W / 2 + Math.sin(a) * r * q, H / 2 - Math.cos(a) * r * q); g.lineTo(W / 2 + Math.sin(a) * r * 0.85, H / 2 - Math.cos(a) * r * 0.85); g.stroke(); }
    hand(((hh % 12) + mm / 60) * (Math.PI / 6), r * 0.44, r * 0.055, '#1c1712');
    hand((mm * Math.PI) / 30, r * 0.66, r * 0.035, '#1c1712');
    g.fillStyle = '#7a5a22';
    g.beginPath(); g.arc(W / 2, H / 2, r * 0.045, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** All that is written in one place. */
export class Signs {
  group = new THREE.Group();
  private list: { s: Sign; m: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; post: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> | null; read: boolean; note: Clue | null }[] = [];
  private t = 0;
  private wait = 0;
  set(signs: Sign[], secret: Secret, level: Level) {
    this.clear();
    for (const q of signs) {
      const s = q.up === undefined ? q : { ...q, at: [q.at[0], level.ground(q.at[0], q.at[2]) + q.up, q.at[2]] as [number, number, number] };
      const lines = typeof s.text === 'function' ? s.text(secret) : s.text, see = s.look === 'pintado' || s.look === 'relogio' || s.look === 'erva';
      if (s.look === 'erva' && !lines[0]) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(...s.size), new THREE.MeshBasicMaterial({ map: paint(s, lines), transparent: see, alphaTest: see ? 0.35 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.set(...s.at);
      m.rotation.set(-(s.tilt ?? 0), s.turn, 0, 'YXZ');
      this.group.add(m);
      let post: (typeof this.list)[number]['post'] = null;
      if (s.stake) { const h = s.at[1] - level.ground(s.at[0], s.at[2]) + s.size[1] / 2 + 0.1; post = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.05), new THREE.MeshBasicMaterial()); post.position.set(s.at[0] - Math.sin(s.turn) * 0.035, s.at[1] + s.size[1] / 2 + 0.05 - h / 2, s.at[2] - Math.cos(s.turn) * 0.035); post.rotation.y = s.turn; this.group.add(post); m.material.side = THREE.DoubleSide; }
      this.list.push({ s, m, post, read: false, note: typeof s.note === 'function' ? s.note(secret) : s.note ?? null });
    }
  }
  /** Takes on the light of the place. */
  light(level: Level, amb: (p: THREE.Vector3) => THREE.Color) {
    void level;
    for (const { s, m, post } of this.list) { const c = amb(V(s.at[0] + Math.sin(s.turn) * 0.35, s.at[1], s.at[2] + Math.cos(s.turn) * 0.35)); m.material.color.copy(c); if (s.look === 'papel') m.material.color.multiplyScalar(1.45); post?.material.color.set(0.16, 0.10, 0.055).multiply(c); }
  }
  /** Whatever has been looked at long enough to be read. */
  update(dt: number, eye: THREE.Vector3, dir: THREE.Vector3, clear: (a: THREE.Vector3, b: THREE.Vector3) => boolean): Clue | null {
    if ((this.wait -= dt) > 0) return null;
    this.wait = 0.1;
    let best: (typeof this.list)[number] | null = null, off = 0.90;
    for (const q of this.list) {
      const d = eye.distanceTo(q.m.position);
      q.m.visible = d < 30 + Math.max(...q.s.size) * 600;
      if (q.read || !q.note || d > (q.s.reach ?? 1.6 + q.s.size[1] * 3.4)) continue;
      const to = q.m.position.clone().sub(eye).divideScalar(d), k = to.dot(dir);
      // what lies flat can be read from all sides
      if (k < off || ((q.s.tilt ?? 0) < 1.2 && to.x * Math.sin(q.s.turn) + to.z * Math.cos(q.s.turn) > -0.15)) continue;
      off = k;
      best = q;
    }
    if (!best || !clear(eye, best.m.position.clone().add(V(Math.sin(best.s.turn) * 0.09, 0, Math.cos(best.s.turn) * 0.09)))) { this.t = 0; return null; }
    if ((this.t += 0.1) < 0.7) return null;
    this.t = 0;
    best.read = true;
    return best.note;
  }
  clear() { for (const { m, post } of this.list) { if (post) { post.geometry.dispose(); post.material.dispose(); this.group.remove(post); } m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); this.group.remove(m); } this.list = []; }
}
