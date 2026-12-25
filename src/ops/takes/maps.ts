import { ANGOLA, CITY, ROADS, STREETS, TRAIL } from '../atlas';
import { ramp } from '../cinema';

/** Maps on which the story draws its way: the town, and the country. Both fill a sheet of 16 by 9. */
type G = CanvasRenderingContext2D;
let trail: SVGPathElement | null = null;
/** What does not move is drawn once. */
const still = new Map<string, HTMLCanvasElement>();
function once(id: string, w: number, h: number, draw: (g: G, w: number, h: number) => void) { let c = still.get(id); if (!c || c.width !== w) { c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); still.set(id, c); } return c; }
const NAMES: Record<string, string> = { maianga: 'Maianga', saopaulo: 'São Paulo', rangel: 'Rangel', mussulo: 'Mussulo', kinaxixi: 'Kinaxixi', talatona: 'Talatona', luanda: 'Ilha' };
export const ORDER = ['maianga', 'saopaulo', 'rangel', 'mussulo', 'kinaxixi', 'talatona', 'luanda'];
function sea(g: G, w: number, h: number) {
  const k = g.createRadialGradient(w * 0.42, h * 0.4, h * 0.1, w * 0.5, h * 0.5, w * 0.72);
  k.addColorStop(0, '#17363c'); k.addColorStop(1, '#081113');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffffff0b'; g.lineWidth = h * 0.0016;
  for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 0; x <= w; x += w / 40) g.lineTo(x, (i + 0.5) * (h / 26) + Math.sin(x * 0.012 + i * 1.7) * h * 0.007); g.stroke(); }
}
const label = (g: G, text: string, x: number, y: number, size: number, k: number, left = false) => { if (k <= 0) return; g.save(); g.globalAlpha = k; g.font = `700 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`; g.textAlign = left ? 'right' : 'left'; g.textBaseline = 'middle'; g.fillStyle = '#081113'; g.fillText(text, x + size * 0.05, y + size * 0.06); g.fillStyle = '#fff'; g.fillText(text, x, y); g.restore(); };
const dot = (g: G, x: number, y: number, r: number, k: number, on = true) => { if (k <= 0) return; const q = k < 1 ? 1 + (1 - k) * 1.6 : 1; g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fillStyle = on ? '#f3b640' : '#dfe7e2'; g.fill(); g.lineWidth = r * 0.28; g.strokeStyle = '#081113'; g.stroke(); g.restore(); };
/** The town. `at`: when each part of it lights up; `thread`: when the line between them begins and ends. */
export function town(g: G, t: number, o: { at?: (i: number) => number; thread?: [number, number]; near?: number } = {}) {
  const w = g.canvas.width, h = g.canvas.height;
  const z = h / (o.near ?? 610), px = (x: number) => w * 0.46 + (x - 232) * z, py = (y: number) => h * 0.5 + (y - 190) * z, at = o.at ?? (() => -9);
  g.drawImage(once('town', w, h, (q) => {
    // the land goes on beyond what is drawn of it
    const coast = new Path2D(CITY.replace(' 400 400Z', '').replace('M400 18', 'M900 -14 400 18')), city = new Path2D(CITY.replace(' 400 400Z', ' 60 900 900 900Z').replace('M400 18', 'M900 -14 400 18'));
    sea(q, w, h);
    q.setTransform(z, 0, 0, z, px(0), py(0));
    q.fillStyle = '#24443d'; q.fill(city); q.lineWidth = 2.2; q.strokeStyle = '#cfe0d8'; q.lineJoin = 'round'; q.stroke(coast);
    q.clip(city); q.lineWidth = 2; q.strokeStyle = '#ffffff30'; q.stroke(new Path2D(ROADS));
    q.lineWidth = 0.7; q.strokeStyle = '#ffffff16'; for (let i = 0; i < 74; i++) { q.beginPath(); q.moveTo(200 + i * 7, 40); q.lineTo(120 + i * 9, 460); q.stroke(); q.beginPath(); q.moveTo(60, 40 + i * 9); q.lineTo(760, 10 + i * 9.6); q.stroke(); }
  }), 0, 0);
  const P = ORDER.map((id) => [px(STREETS[id][0]), py(STREETS[id][1])]);
  if (o.thread) {
    const k = ramp(t, o.thread[0], o.thread[1]) * (P.length - 1);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [lw, c] of [[h * 0.016, '#f3b64030'], [h * 0.0052, '#f3b640']] as const) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) { const q = Math.max(0, Math.min(1, k - (i - 1))); if (!q) break; g.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q); } g.stroke(); }
  }
  ORDER.forEach((id, i) => { const k = ramp(t, at(i), at(i) + 0.5), left = !!STREETS[id][2]; dot(g, P[i][0], P[i][1], h * 0.0135, k); label(g, NAMES[id], P[i][0] + (left ? -1 : 1) * h * 0.03, P[i][1], h * 0.036, k, left); });
}
/** The country, and the way across it. `at`: when Luanda, the forest, the port and the mountain are reached. */
export function country(g: G, t: number, at: [number, number, number, number]) {
  const w = g.canvas.width, h = g.canvas.height;
  if (!trail) { trail = document.createElementNS('http://www.w3.org/2000/svg', 'path'); trail.setAttribute('d', TRAIL); }
  // leans in on the coast, where all of it happens
  const lean = ramp(t, at[0], at[3] + 1), z = (h / 880) * (1 + 0.04 * lean), ox = w * 0.38, oy = h * 0.5 - (226 + 2 * lean) * z, X = (x: number) => ox + x * z, Y = (y: number) => oy + y * z, z1 = (h / 880) * 1.04;
  g.drawImage(once('sea', w, h, (q) => sea(q, w, h)), 0, 0);
  const l = once('land', Math.ceil(560 * z1), Math.ceil(600 * z1), (q) => { q.setTransform(z1, 0, 0, z1, 20 * z1, 20 * z1); const p = new Path2D(ANGOLA); q.fillStyle = '#24443d'; q.fill(p); q.lineWidth = 2.4; q.strokeStyle = '#cfe0d8'; q.lineJoin = 'round'; q.stroke(p); });
  g.drawImage(l, X(-20), Y(-20), 560 * z, 600 * z);
  g.save(); g.setTransform(z, 0, 0, z, ox, oy);
  const all = trail.getTotalLength(), stops = [0, 0.27, 0.77, 1], k = stops[0] + (stops[1] - stops[0]) * ramp(t, at[0] + 0.6, at[1]) + (stops[2] - stops[1]) * ramp(t, at[1] + 1.2, at[2]) + (stops[3] - stops[2]) * ramp(t, at[2] + 1.0, at[3]);
  g.setLineDash([all * k, all * 2]); g.lineCap = 'round'; const p = new Path2D(TRAIL);
  g.lineWidth = 9; g.strokeStyle = '#f3b64026'; if (k > 0.001) g.stroke(p);
  g.lineWidth = 3; g.strokeStyle = '#f3b640'; if (k > 0.001) g.stroke(p);
  g.restore();
  for (const [i, n, x, y] of [[0, 'Luanda', 66.2, 183.6], [1, 'Floresta do Maiombe', 41.4, 20], [2, 'Porto de Benguela', 78.8, 324.4], [3, 'Serra da Leba', 66.2, 432.8]] as const) { const q = ramp(t, at[i], at[i] + 0.5); dot(g, X(x), Y(y), h * 0.0135, q); label(g, n, X(x) + h * 0.034, Y(y), h * 0.044, q); }
}
