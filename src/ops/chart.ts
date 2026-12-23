import type { Level } from './level';
import type { Mission } from './mission';
import type { MissionDef } from './missions';
import type { Player } from './player';

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

/** A drawing of the whole place from above, north at the top: walls, doors, who may be where, and the player. */
export class Chart {
  open = false;
  private root = document.createElement('div');
  private step = document.createElement('b');
  private cv = canvas(4, 4);
  private base = canvas(4, 4);
  private s = 6;
  private x1 = 0;
  private z1 = 0;
  private t = 0;

  constructor(to: HTMLElement) {
    this.root.className = 'plan';
    this.root.hidden = true;
    const key = document.createElement('p');
    key.innerHTML = '<span class="me">Tu</span><span class="ok">Saída</span><span class="warn">Reservado</span><span class="bad">Atacam à vista</span><kbd>M</kbd> fecha a planta';
    this.root.append(this.step, this.cv, key);
    to.append(this.root);
  }
  toggle(on = !this.open) { this.open = on; this.root.hidden = !on; this.root.parentElement?.classList.toggle('planning', on); this.t = 0; }

  private X = (x: number) => (this.x1 - x) * this.s;
  private Y = (z: number) => (this.z1 - z) * this.s;

  /** What never changes during a mission. */
  load(level: Level, def: MissionDef) {
    this.toggle(false);
    const [x0, x1, z0, z1] = level.data.inside, s = (this.s = Math.min(1500 / (x1 - x0), 1050 / (z1 - z0), 14)), W = (x1 - x0) * s, H = (z1 - z0) * s;
    this.x1 = x1;
    this.z1 = z1;
    this.base = canvas(W, H);
    this.cv.width = this.base.width;
    this.cv.height = this.base.height;
    const g = this.base.getContext('2d')!, X = this.X, Y = this.Y, G = level.data.ground, sea = level.data.water ?? -1e9;
    g.fillStyle = '#1a221e';
    g.fillRect(0, 0, W, H);
    // paths and yards come from the picture that says what covers the ground
    const cover = level.mapped;
    if (G && cover) { g.save(); g.globalAlpha = 0.5; g.filter = 'grayscale(1) brightness(1.1)'; g.globalCompositeOperation = 'screen'; g.translate(X(G.x), Y(G.z)); g.scale(-1, -1); g.drawImage(cover, 0, 0, (G.nx - 1) * G.step * s, (G.nz - 1) * G.step * s); g.restore(); }
    if (G) for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const h = level.land(x + 0.5, z + 0.5);
      if (h < sea - 0.05) g.fillStyle = '#14343f'; else if (h < -4.5) g.fillStyle = '#0a0f0d'; else continue;
      g.fillRect(X(x + 1), Y(z + 1), s + 0.6, s + 0.6);
    }
    for (const [a, b, c, d] of level.roofs) { g.fillStyle = '#343f39'; g.fillRect(X(b), Y(d), (b - a) * s, (d - c) * s); }
    for (const [x, z, hx, hz, r, y0, y1] of level.data.decks ?? []) { if (y0 === y1 && Math.abs(y0 - level.land(x, z)) < 0.25) continue; g.save(); g.translate(X(x), Y(z)); g.rotate(-r); g.fillStyle = y0 === y1 ? '#46534b' : '#5c6a61'; g.fillRect(-hx * s, -hz * s, hx * 2 * s, hz * 2 * s); g.restore(); }
    for (const [x, y, z, hx, hy, hz, r, mat] of level.data.colliders) {
      if (mat === 'edge') continue;
      const f = level.ground(x, z), tree = hz < 0 && hy > 1.2;
      if (tree) { g.fillStyle = '#4d6b4870'; g.beginPath(); g.arc(X(x), Y(z), Math.max(1.3, Math.min(3.4, hx * 9)) * s, 0, 7); g.fill(); }
      if (y + hy < f + 0.45 || y - hy > Math.max(f, y0of(level, x, z)) + 2.3) continue;
      g.fillStyle = y + hy > f + 1.7 ? '#aeb8b0' : '#77827a';
      if (hz < 0) { g.beginPath(); g.arc(X(x), Y(z), Math.max(1.2, hx * s), 0, 7); g.fill(); continue; }
      g.save();
      g.translate(X(x), Y(z));
      g.rotate(-r);
      g.fillRect(-Math.max(0.6, hx * s), -Math.max(0.6, hz * s), Math.max(1.2, hx * 2 * s), Math.max(1.2, hz * 2 * s));
      g.restore();
    }
    g.strokeStyle = '#f0b13a';
    g.lineWidth = Math.max(2, s * 0.22);
    for (const d of level.data.doors ?? []) { g.beginPath(); g.moveTo(X(d.p[0]), Y(d.p[2])); g.lineTo(X(d.p[0] + Math.cos(d.a) * d.w), Y(d.p[2] - Math.sin(d.a) * d.w)); g.stroke(); }
    // names of the places, larger ones first
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const used: number[][] = [];
    for (const z of def.zones.slice(0, -1)) {
      const [a, b, c, d] = [Math.max(z.box[0], x0), Math.min(z.box[1], x1), Math.max(z.box[2], z0), Math.min(z.box[3], z1)];
      if (b - a < 1 || d - c < 1 || (b - a) * (d - c) > (x1 - x0) * (z1 - z0) * 0.34) continue;
      const px = Math.max(12, Math.min(19, (b - a) * s * 0.11));
      g.font = `600 ${px}px system-ui, sans-serif`;
      const w = g.measureText(z.name).width, cx = Math.min(W - w / 2 - 6, Math.max(w / 2 + 6, X((a + b) / 2)));
      let cy = Y((c + d) / 2);
      for (let k = 0; k < 8 && used.some((u) => Math.abs(u[0] - cx) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - cy) < px + 3); k++) cy += px + 3;
      used.push([cx, cy, w]);
      g.strokeStyle = '#050807d0';
      g.lineWidth = 4;
      g.strokeText(z.name, cx, cy);
      g.fillStyle = '#f2f4f0';
      g.fillText(z.name, cx, cy);
    }
  }

  update(dt: number, m: Mission, p: Player) {
    if (!this.open || (this.t -= dt) > 0) return;
    this.t = 0.1;
    this.step.textContent = m.advice || m.def.place;
    const g = this.cv.getContext('2d')!, X = this.X, Y = this.Y, s = this.s, W = this.cv.width, H = this.cv.height;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    // the most particular zone decides, so they are laid down from the widest to the narrowest
    for (const z of [...m.def.zones].reverse()) {
      const x = X(z.box[1]), y = Y(z.box[3]), w = (z.box[1] - z.box[0]) * s, h = (z.box[3] - z.box[2]) * s, free = !z.suits || z.suits.includes(m.suit);
      g.clearRect(x, y, w, h);
      if (free) continue;
      g.fillStyle = z.grave ? '#ff5038' : '#f0b13a';
      g.globalAlpha = z.grave ? 0.26 : 0.2;
      g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(this.base, 0, 0);
    g.globalCompositeOperation = 'source-over';
    const dot = (x: number, z: number, c: string, t: string, r = 7) => {
      g.beginPath();
      g.arc(X(x), Y(z), r, 0, 7);
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#050807';
      g.stroke();
      if (!t) return;
      g.font = '600 15px system-ui, sans-serif';
      g.textBaseline = 'middle';
      const w = g.measureText(t).width, right = X(x) + 14 + w < W;
      g.textAlign = right ? 'left' : 'right';
      g.lineWidth = 4;
      g.strokeStyle = '#050807d0';
      const a = X(x) + (right ? 13 : -13);
      g.strokeText(t, a, Y(z));
      g.fillStyle = '#fff';
      g.fillText(t, a, Y(z));
    };
    if (m.level.ways) for (const e of m.def.exits) dot(e.at[0], e.at[1], '#58d07c', '');
    for (const q of m.marks) dot(q.p.x, q.p.z, q.kind === 'target' ? '#ff5038' : q.kind === 'exit' ? '#58d07c' : '#f0b13a', q.text);
    // the player, pointing where he looks
    g.save();
    g.translate(X(p.pos.x), Y(p.pos.z));
    g.rotate(-p.yaw);
    g.beginPath();
    g.moveTo(0, -15);
    g.lineTo(10, 11);
    g.lineTo(0, 5);
    g.lineTo(-10, 11);
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = '#050807';
    g.stroke();
    g.restore();
  }
}
const y0of = (l: Level, x: number, z: number) => l.land(x, z);
