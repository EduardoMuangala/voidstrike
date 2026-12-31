import * as THREE from 'three';
import type { Level } from './level';

/** What the town has on its walls and over its streets: murals, painted straight on the plaster, and big boards that shine at night. No firm or person on them exists. */
type Board = [x: number, z: number, turn: number, w: number, h: number, bottom: number, ad: number];
type Mural = [x: number, y: number, z: number, turn: number, w: number, h: number, what: 0 | 1 | 2];
const D = Math.PI / 180;
export const PAINTED: Record<string, { boards: Board[]; murals: Mural[] }> = {
  maianga: { boards: [[9.2, -33.0, 0, 8, 4, 6.4, 0], [-41.2, -21.6, 74, 7, 3.5, 5.4, 2]], murals: [[23.2, 1.75, -17.29, 180, 9.4, 2.4, 0], [-23.2, 1.75, -17.29, 180, 9.4, 2.4, 1]] },
  saopaulo: { boards: [[-2, -32.8, 0, 8, 4, 6.4, 1], [38, -21.2, -74, 7, 3.5, 5.4, 3]], murals: [[-40.4, 1.75, -18.0, 180, 7.8, 2.3, 2], [-14.6, 1.8, -40.2, 90, 9.6, 2.4, 0]] },
  rangel: { boards: [[-1.5, -32.6, 0, 8, 4, 6.4, 2], [36, -20.6, -74, 7, 3.5, 5.4, 0]], murals: [[-20, 1.15, -20.71, 180, 7.6, 1.9, 2], [4.1, 1.35, -12.55, -90, 6.8, 1.7, 0]] },
  baia: { boards: [[34, -22, 0, 8, 4, 7, 3], [-72, -20, 40, 8, 4, 7, 1]], murals: [[-19.32, 1.75, -40.21, -87, 9.6, 2.4, 0], [-35.92, 1.75, -36.91, 104, 9.6, 2.4, 2]] },
  ilha: { boards: [[0, -57, 0, 8, 4, 6, 2]], murals: [[-20, 1.7, -35.88, 0, 9.2, 2.3, 0], [57.88, 1.7, -8, -90, 9.2, 2.3, 1]] },
  mussulo: { boards: [], murals: [[12.09, 1.75, 22, 90, 8.6, 2.3, 1]] },
  porto: { boards: [[-34, -58, 0, 8, 4, 6, 3], [30, -60, 0, 8, 4, 6, 1]], murals: [] },
};
/** Names of streets on blue enamel, and the sign over a taxi rank: [x, z, turn, height, words, on a post of its own]. */
type Sign = [x: number, z: number, turn: number, y: number, words: string, post?: boolean];
export const SIGNS: Record<string, Sign[]> = {
  maianga: [[-2.9, -21.9, 180, 2.55, 'Rua da Maianga', true], [2.9, -32.6, 0, 2.55, 'Rua da Maianga', true], [23.4, -21.6, 180, 2.5, 'TÁXI', true], [-9.8, -21.9, 180, 2.4, 'MOTO-TÁXI', true]],
  saopaulo: [[-3.0, -20.7, 180, 2.55, 'Rua de Massangano', true], [4.9, -20.7, 180, 2.5, 'TÁXI', true], [-10.8, -20.7, 180, 2.4, 'MOTO-TÁXI', true]],
  porto: [[-9.4, -39.0, 180, 2.55, 'Avenida do Porto', true], [41.4, -39.6, 180, 2.5, 'TÁXI', true], [-15.2, -39.6, 180, 2.4, 'MOTO-TÁXI', true]],
  ilha: [[14.6, -46.0, 0, 2.5, 'TÁXI', true], [-12.0, -46.2, 0, 2.4, 'MOTO-TÁXI', true], [4.8, -32.0, 180, 2.55, 'Avenida da Ilha', true]],
  rangel: [[3.4, -21.9, 180, 2.55, 'Rua de Gaia', true], [-3.6, -21.9, 180, 2.5, 'TÁXI', true]],
};
PAINTED.luanda = PAINTED.ilha; PAINTED.benguela = PAINTED.porto; SIGNS.luanda = SIGNS.ilha; SIGNS.benguela = SIGNS.porto;
const RED = '#a3161a', GOLD = '#f0a818', INK = '#141114', BONE = '#f3ead6', FONT = '"Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
type G = CanvasRenderingContext2D;
const poly = (g: G, c: string, p: number[][]) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const rhomb = (g: G, c: string, x: number, y: number, a: number, b = a) => poly(g, c, [[x - a, y], [x, y - b], [x + a, y], [x, y + b]]);
/** The cloth of the south: rhombs in rhombs, teeth along the seams. */
function samakaka(g: G, x0: number, y0: number, w: number, h: number, rows = 1) {
  const s = h / rows; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = RED; g.fillRect(x0, y0, w, h);
  for (let j = 0; j < rows; j++) for (let i = -1; i * s < w + s; i++) {
    const x = x0 + (i + 0.5) * s, y = y0 + (j + 0.5) * s; poly(g, INK, [[x - s / 2, y - s / 2], [x, y], [x - s / 2, y + s / 2]]); poly(g, INK, [[x + s / 2, y - s / 2], [x, y], [x + s / 2, y + s / 2]]);
    rhomb(g, BONE, x, y, s * 0.42); rhomb(g, (i + j) % 2 ? RED : GOLD, x, y, s * 0.37); for (let k = -3; k <= 3; k++) poly(g, INK, [[x + (k - 0.5) * s * 0.075, y], [x + k * s * 0.075, y - s * 0.09], [x + (k + 0.5) * s * 0.075, y], [x + k * s * 0.075, y + s * 0.09]]); rhomb(g, BONE, x, y, s * 0.13); rhomb(g, INK, x, y, s * 0.075);
    for (const q of [-1, 1]) for (let k = 0; k < 5; k++) poly(g, GOLD, [[x + q * s * 0.5, y + (k - 2.5) * s * 0.1], [x + q * s * (0.42 - 0.03 * Math.abs(k - 2)), y + (k - 2) * s * 0.1], [x + q * s * 0.5, y + (k - 1.5) * s * 0.1]]);
  }
  g.restore();
}
/** The giant sable: the head from the side with the horns that go far back. */
function palanca(g: G, x: number, y: number, s: number, c: string, light = BONE) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-0.62, 0.36); g.quadraticCurveTo(-0.70, 0.22, -0.56, 0.12); g.lineTo(-0.20, -0.20); g.quadraticCurveTo(-0.06, -0.34, 0.10, -0.26); g.quadraticCurveTo(0.42, -0.06, 0.52, 0.42); g.lineTo(0.60, 1.0); g.lineTo(-0.12, 1.0); g.quadraticCurveTo(0.0, 0.62, -0.12, 0.40); g.quadraticCurveTo(-0.34, 0.44, -0.48, 0.44); g.quadraticCurveTo(-0.58, 0.44, -0.62, 0.36); g.fill();
  g.beginPath(); g.moveTo(0.10, -0.20); g.quadraticCurveTo(0.34, -0.38, 0.44, -0.18); g.quadraticCurveTo(0.30, -0.06, 0.14, -0.08); g.fill();
  for (const [o, w] of [[0, 0.085], [0.13, 0.07]]) { g.lineWidth = w; g.beginPath(); g.moveTo(-0.04 + o, -0.26); g.bezierCurveTo(-0.06 + o, -0.92, 0.42 + o, -1.18, 0.98 + o, -0.62 + o * 0.6); g.stroke(); }
  g.fillStyle = light; g.beginPath(); g.moveTo(-0.52, 0.20); g.lineTo(-0.16, -0.12); g.lineTo(-0.11, -0.02); g.lineTo(-0.40, 0.28); g.fill(); g.beginPath(); g.ellipse(-0.10, -0.07, 0.035, 0.028, -0.6, 0, 7); g.fill(); g.restore();
}
function word(g: G, t: string, x: number, y: number, px: number, c: string, max: number, look = '900', align: CanvasTextAlign = 'left') { g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${look} ${px}px ${FONT}`; const w = g.measureText(t).width; if (w > max) g.font = `${look} ${(px * max) / w}px ${FONT}`; g.fillStyle = c; g.fillText(t, x, y); }
const palm = (g: G, x: number, y: number, h: number, c: string) => { g.strokeStyle = c; g.lineWidth = h * 0.04; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.08, y - h * 0.5, x + h * 0.02, y - h); g.stroke(); g.lineWidth = h * 0.035; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + 0.2; g.beginPath(); g.moveTo(x + h * 0.02, y - h); g.quadraticCurveTo(x + h * 0.02 + Math.cos(a) * h * 0.22, y - h - Math.abs(Math.sin(a)) * h * 0.2 - h * 0.08, x + h * 0.02 + Math.cos(a) * h * 0.42, y - h + Math.sin(a) * h * 0.12 + h * 0.10); g.stroke(); } };
const ADS: ((g: G, W: number, H: number) => void)[] = [
  (g, W, H) => { // the wireless
    const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, '#5a0d2c'); f.addColorStop(0.55, '#c22a24'); f.addColorStop(1, '#f2a01c'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 6; i > 0; i--) { g.strokeStyle = `rgba(255,236,200,${0.10 + 0.05 * (6 - i)})`; g.lineWidth = 9; g.beginPath(); g.arc(W * 0.80, H * 0.50, i * H * 0.105, 0, 7); g.stroke(); } g.fillStyle = INK; g.beginPath(); g.arc(W * 0.80, H * 0.5, H * 0.17, 0, 7); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(W * 0.80, H * 0.5, H * 0.06, 0, 7); g.fill();
    word(g, 'PALANCA FM', W * 0.06, H * 0.42, H * 0.27, BONE, W * 0.54); word(g, 'A banda que não dorme', W * 0.06, H * 0.60, H * 0.12, '#ffd98a', W * 0.52, '600'); word(g, '97.7', W * 0.06, H * 0.84, H * 0.19, '#fff', W * 0.4); samakaka(g, 0, H * 0.915, W, H * 0.085); },
  (g, W, H) => { // coffee
    g.fillStyle = '#1d3b2c'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a5a3f'; g.beginPath(); g.moveTo(0, H * 0.74); for (let i = 0; i <= 20; i++) g.lineTo((W * i) / 20, H * (0.70 - 0.13 * Math.sin(i * 0.5) - 0.05 * Math.sin(i * 1.3))); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    const x = W * 0.80, y = H * 0.56, r = H * 0.23; g.fillStyle = BONE; g.beginPath(); g.moveTo(x - r, y - r * 0.5); g.lineTo(x + r, y - r * 0.5); g.quadraticCurveTo(x + r * 0.9, y + r, x, y + r); g.quadraticCurveTo(x - r * 0.9, y + r, x - r, y - r * 0.5); g.fill(); g.strokeStyle = BONE; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x + r * 1.05, y + r * 0.05, r * 0.36, -1.5, 1.7); g.stroke(); g.fillStyle = '#3a1c0c'; g.beginPath(); g.ellipse(x, y - r * 0.5, r * 0.92, r * 0.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + r * 1.12, r * 1.4, r * 0.13, 0, 0, 7); g.fillStyle = BONE; g.fill(); rhomb(g, RED, x, y + r * 0.25, r * 0.4); rhomb(g, GOLD, x, y + r * 0.25, r * 0.24);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 7; for (const q of [-0.4, 0, 0.4]) { g.beginPath(); g.moveTo(x + q * r, y - r * 0.8); g.bezierCurveTo(x + q * r + 20, y - r * 1.1, x + q * r - 20, y - r * 1.3, x + q * r + 6, y - r * 1.65); g.stroke(); }
    word(g, 'CAFÉ DO PLANALTO', W * 0.06, H * 0.34, H * 0.20, '#fff2d2', W * 0.56); word(g, 'Da nossa terra,', W * 0.06, H * 0.56, H * 0.135, GOLD, W * 0.5, 'italic 700'); word(g, 'para a tua mesa.', W * 0.06, H * 0.71, H * 0.135, GOLD, W * 0.5, 'italic 700'); },
  (g, W, H) => { // the week of semba
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#1a1140'); f.addColorStop(0.6, '#8a1f5a'); f.addColorStop(1, '#ff8a2a'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(W * 0.76, H * 0.66, H * 0.30, 0, 7); g.fill();
    palm(g, W * 0.62, H * 0.98, H * 0.66, INK); palm(g, W * 0.94, H * 0.99, H * 0.80, INK);
    // two who dance
    g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; for (const [x, s] of [[W * 0.735, 1], [W * 0.80, -1]]) { g.beginPath(); g.arc(x, H * 0.40, H * 0.048, 0, 7); g.fill(); g.lineWidth = H * 0.085; g.beginPath(); g.moveTo(x, H * 0.50); g.quadraticCurveTo(x - s * 14, H * 0.58, x, H * 0.66); g.stroke(); g.lineWidth = H * 0.045; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(x, H * 0.67); g.quadraticCurveTo(x + q * 26, H * 0.79, x + q * 14 - s * 10, H * 0.93); g.stroke(); } g.lineWidth = H * 0.032; g.beginPath(); g.moveTo(x, H * 0.49); g.quadraticCurveTo(x + s * 30, H * 0.50, x + s * 46, H * 0.44); g.stroke(); } poly(g, INK, [[W * 0.775, H * 0.62], [W * 0.825, H * 0.62], [W * 0.862, H * 0.80], [W * 0.748, H * 0.80]]);
    word(g, 'SEMANA', W * 0.05, H * 0.30, H * 0.25, '#fff', W * 0.48); word(g, 'DO SEMBA', W * 0.05, H * 0.56, H * 0.27, GOLD, W * 0.48); word(g, 'Sete noites, sete bairros', W * 0.05, H * 0.74, H * 0.11, '#ffe6c0', W * 0.46, '600'); samakaka(g, 0, H * 0.87, W * 0.5, H * 0.13); },
  (g, W, H) => { // the cup of the quarters
    g.fillStyle = '#0a4d63'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#0d5a73' : '#0a4d63'; g.fillRect((W * i) / 9, 0, W / 9, H); } poly(g, GOLD, [[W * 0.56, 0], [W, 0], [W, H], [W * 0.70, H]]); poly(g, '#fff', [[W * 0.545, 0], [W * 0.56, 0], [W * 0.70, H], [W * 0.685, H]]);
    const x = W * 0.82, y = H * 0.50, r = H * 0.27; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = INK; const pent = (a: number, b: number, s: number, t: number) => poly(g, INK, Array.from({ length: 5 }, (_, i) => [a + Math.cos(t + (i * 6.283) / 5) * s, b + Math.sin(t + (i * 6.283) / 5) * s])); pent(x, y, r * 0.34, -1.57); for (let i = 0; i < 5; i++) { const a = -1.57 + (i * 6.283) / 5; pent(x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98, r * 0.34, a + 3.14); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34); g.lineTo(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68); g.stroke(); } g.restore();
    word(g, 'TAÇA DOS', W * 0.05, H * 0.34, H * 0.23, '#fff', W * 0.48); word(g, 'BAIRROS', W * 0.05, H * 0.60, H * 0.29, GOLD, W * 0.5); word(g, 'Domingo, às 15 horas. Entrada livre.', W * 0.05, H * 0.80, H * 0.10, '#d6f1fa', W * 0.52, '600'); },
];
const WALLS: ((g: G, W: number, H: number) => void)[] = [
  (g, W, H) => samakaka(g, 0, 0, W, H, 2),
  (g, W, H) => { // the sun, the hills, and the animal that lives only here
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#f5b52a'); f.addColorStop(1, '#d9481c'); g.fillStyle = f; g.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; poly(g, i % 2 ? 'rgba(255,240,200,.30)' : 'rgba(255,240,200,0)', [[W * 0.30, H * 0.62], [W * 0.30 + Math.cos(a) * W, H * 0.62 + Math.sin(a) * W], [W * 0.30 + Math.cos(a + 0.262) * W, H * 0.62 + Math.sin(a + 0.262) * W]]); } g.fillStyle = '#fff0c2'; g.beginPath(); g.arc(W * 0.30, H * 0.62, H * 0.34, 0, 7); g.fill();
    g.fillStyle = '#7a1f1a'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 30; i++) g.lineTo((W * i) / 30, H * (0.80 - 0.09 * Math.sin(i * 0.55) - 0.04 * Math.sin(i * 1.7))); g.lineTo(W, H); g.fill(); palanca(g, W * 0.29, H * 0.66, H * 0.42, INK); samakaka(g, W * 0.56, 0, W * 0.44, H * 0.34); samakaka(g, W * 0.56, H * 0.66, W * 0.44, H * 0.34); g.fillStyle = INK; g.fillRect(W * 0.56, H * 0.34, W * 0.44, H * 0.32); word(g, 'A NOSSA TERRA', W * 0.58, H * 0.56, H * 0.20, GOLD, W * 0.40); },
  (g, W, H) => { // music on a wall
    g.fillStyle = '#157a86'; g.fillRect(0, 0, W, H); for (let i = 0; i < 7; i++) { g.strokeStyle = [GOLD, RED, BONE, INK][i % 4]; g.lineWidth = H * 0.055; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.18 + i * 0.075) + Math.sin(x * 0.012 + i * 0.35) * H * 0.10); g.stroke(); }
    for (const [x, s] of [[0.13, 1], [0.87, 1]]) { const a = W * x, h = H * 0.62 * s, y = H * 0.94; poly(g, INK, [[a - h * 0.30, y - h], [a + h * 0.30, y - h], [a + h * 0.20, y], [a - h * 0.20, y]]); samakaka(g, a - h * 0.24, y - h * 0.72, h * 0.48, h * 0.24); g.fillStyle = BONE; g.beginPath(); g.ellipse(a, y - h, h * 0.30, h * 0.08, 0, 0, 7); g.fill(); }
    g.fillStyle = BONE; g.fillRect(W * 0.25, H * 0.50, W * 0.5, H * 0.36); g.fillStyle = INK; g.fillRect(W * 0.257, H * 0.525, W * 0.486, H * 0.31); word(g, 'O BAIRRO CANTA', W * 0.5, H * 0.74, H * 0.21, GOLD, W * 0.44, '900', 'center'); },
];
function sheet(W: number, H: number, draw: (g: G, W: number, H: number) => void, aged: boolean) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; draw(g, W, H);
  if (aged) { // sun and rain have been at it: towards white, for it only takes light away from the wall
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.28})`; g.beginPath(); g.ellipse(r() * W, H - r() * r() * H, r() * W * 0.022, r() * W * 0.008, r() * 3, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function plate(g: G, W: number, H: number, words: string) {
  const taxi = words.includes('TÁXI'); g.fillStyle = '#0e3f8f'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = H * 0.05; g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86);
  word(g, words, W / 2, H * (taxi ? 0.66 : 0.63), H * (taxi ? 0.52 : 0.38), '#fff', W * 0.86, '800', 'center');
}
/** Places whose posts can already be bumped into. */
const done = new WeakSet<Level>();
export class Cartazes {
  readonly group = new THREE.Group();
  constructor(map: string, level: Level, night: boolean, light: (p: THREE.Vector3) => THREE.Color) {
    const q = PAINTED[map]; if (!q) return;
    const tex = new Map<number, THREE.Texture>(), wall = new Map<number, THREE.Texture>(), get = (m: Map<number, THREE.Texture>, k: number, f: () => THREE.Texture) => { let t = m.get(k); if (!t) m.set(k, (t = f())); return t; };
    const post: THREE.Matrix4[] = [];
    for (const [x, z, turn, w, h, up, ad] of q.boards) {
      const y = level.ground(x, z), a = turn * D, o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = a; o.updateMatrix();
      const part = (px: number, py: number, pz: number, sx: number, sy: number, sz: number) => post.push(new THREE.Matrix4().multiplyMatrices(o.matrix, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(px, py, pz)));
      part(0, up / 2, -0.35, 0.42, up, 0.42); part(0, up + h / 2, -0.12, w + 0.3, h + 0.3, 0.34); part(0, up - 0.35, 0.35, w + 0.3, 0.06, 0.8); part(0, up + 0.05, 0.74, w + 0.3, 0.03, 0.03); for (let i = 0; i < 4; i++) part((i - 1.5) * (w / 4), up - 0.28, 0.72, 0.22, 0.10, 0.12);
      const m = new THREE.MeshBasicMaterial({ map: get(tex, ad, () => sheet(1024, 512, ADS[ad], false)) }), f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); f.position.set(x + Math.sin(a) * 0.06, y + up + h / 2, z + Math.cos(a) * 0.06); f.rotation.y = a; this.group.add(f);
      m.color.copy(night ? new THREE.Color(1.25, 1.25, 1.25) : light(f.position.clone().add(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)))));
      if (!night) { const k = Math.max(0, Math.sin(a) * level.sunDir.x + Math.cos(a) * level.sunDir.z); m.color.r += (level.data.sunE[0] * k) / Math.PI; m.color.g += (level.data.sunE[1] * k) / Math.PI; m.color.b += (level.data.sunE[2] * k) / Math.PI; }
      if (!done.has(level)) level.add({ x, y: y + up / 2, z, hx: 0.24, hy: up / 2, hz: 0.24, c: 1, s: 0, mat: 'metal', wire: false, round: false, off: false, q: 0 });
    }
    for (const [x, z, turn, up, words, own] of SIGNS[map] ?? []) {
      const taxi = words.includes('TÁXI'), w = taxi ? 0.95 : 1.15, h = taxi ? 0.42 : 0.36, y = level.ground(x, z), a = turn * D, m = new THREE.MeshBasicMaterial({ map: sheet(512, taxi ? 226 : 160, (g, W, H) => plate(g, W, H, words), false) });
      for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); f.position.set(x + Math.sin(a) * 0.035 * s, y + up, z + Math.cos(a) * 0.035 * s); f.rotation.y = a + (s < 0 ? Math.PI : 0); this.group.add(f); }
      const at = new THREE.Vector3(x + Math.sin(a) * 0.5, y + up, z + Math.cos(a) * 0.5); m.color.copy(light(at)); if (night) m.color.multiplyScalar(1.6); else m.color.addScalar(level.data.sunE[0] * 0.05);
      if (own) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = a; o.updateMatrix(); post.push(new THREE.Matrix4().multiplyMatrices(o.matrix, new THREE.Matrix4().makeScale(0.055, up + h / 2, 0.055).setPosition(0, (up + h / 2) / 2, 0)), new THREE.Matrix4().multiplyMatrices(o.matrix, new THREE.Matrix4().makeScale(w + 0.04, h + 0.04, 0.05).setPosition(0, up, 0))); if (!done.has(level)) level.add({ x, y: y + 1.2, z, hx: 0.05, hy: 1.2, hz: 0.05, c: 1, s: 0, mat: 'metal', round: false, off: false, q: 0 }); }
    }
    done.add(level);
    if (post.length) {
      const g = new THREE.BoxGeometry(1, 1, 1), b = q.boards[0], m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uA: { value: light(new THREE.Vector3(b[0], level.ground(b[0], b[1]) + 4, b[1] + 1.5)) }, uS: { value: level.sunDir }, uE: { value: new THREE.Vector3().fromArray(level.data.sunE) } }, vertexShader: 'varying vec3 n; void main() { n = normalize( mat3( instanceMatrix ) * ( normal / vec3( dot( instanceMatrix[0].xyz, instanceMatrix[0].xyz ), dot( instanceMatrix[1].xyz, instanceMatrix[1].xyz ), dot( instanceMatrix[2].xyz, instanceMatrix[2].xyz ) ) ) ); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec3 n; uniform vec3 uA, uS, uE; void main() { gl_FragColor = vec4( vec3( .16, .17, .18 ) * ( uA * ( .75 + .25 * n.y ) + uE * .3183 * max( dot( n, uS ), 0. ) ), 1. ); }' }), post.length);
      post.forEach((k, i) => m.setMatrixAt(i, k)); m.frustumCulled = false; this.group.add(m);
    }
    for (const [x, y, z, turn, w, h, what] of q.murals) {
      const a = turn * D, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: get(wall, what, () => sheet(1024, 256, WALLS[what], true)), blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.position.set(x + Math.sin(a) * 0.006, y, z + Math.cos(a) * 0.006); m.rotation.y = a; m.material.color.setScalar(1.25); m.renderOrder = 1; this.group.add(m);
    }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial; q.map?.dispose(); q.dispose(); } }); this.group.removeFromParent(); }
}
