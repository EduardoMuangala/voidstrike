import type { Level } from './level';
import type { Mission } from './mission';
import type { MissionDef } from './missions';
import type { Player } from './player';
import { icon } from './touch';

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

/** Small pictures for the places worth knowing, on a field of 24 by 24. */
export const ICONS: Record<string, string> = {
  carro: 'M3 5h3l2 11h11v2H6.400L4.4 7H3zM9 8h11v6H9.900zM8.5 19.500a1.7 1.7 0 1 0 .01 0zM17 19.500a1.7 1.7 0 1 0 .01 0z', fala: 'M4 4h16v11h-8l-5 5v-5H4z', alvo: 'M12 3a9 9 0 1 0 .01 0zM12 6.500a5.5 5.5 0 1 1-.01 0zM12 9.500a2.5 2.5 0 1 0 .01 0z', bandeira: 'M6 3h2v18H6zM9 4h10l-2.5 3.500L19 11H9z',
  bar: 'M5 4h14l-1.6 7.2A5.6 5.6 0 0 1 13 15.4V19h4v2H7v-2h4v-3.6a5.6 5.6 0 0 1-4.4-4.2z', loja: 'M4 9h16l-1.6 11H5.6zM8 9l2.6-5M16 9l-2.6-5M8.5 8 11 3h2l2.5 5z', oficina: 'M20 6.5 16.6 9.900l-2.5-2.500L17.5 4a5 5 0 0 0-6.3 6.300L4 17.5 6.5 20l7.2-7.200A5 5 0 0 0 20 6.500z',
  cartao: 'M2 5h20v14H2zM2 8h20v3H2zM5 14h6v2H5z',
  casa: 'M3 12 12 4l9 8h-2.500v8h-5v-5h-3v5h-5v-8z', porta: 'M6 3h12v18H6zm8 8v2.500h2V11z', cofre: 'M4 4h16v15H4zM12 8a3.5 3.5 0 1 0 .01 0zM6 19h3v2H6zM15 19h3v2h-3z', luz: 'M13 2 5 13.500h5.500L9.5 22 19 9.500h-6z', barco: 'M3 14h18l-3 6H6zM11 4h2v9h-2zM13 5l6 7h-6z',
  pessoa: 'M12 3a4 4 0 1 0 .01 0zM4 21c0-5 3.5-8 8-8s8 3 8 8z', trabalho: 'M3 8h5V4h8v4h5v12H3zM10 6v2h4V6zM10.5 12.500v2.500h3v-2.500z', camiao: 'M1 6h13v9.500H1zM15 9h4l4 4v2.500h-8zM5.5 14.500a2.7 2.7 0 1 0 .01 0zM18 14.500a2.7 2.7 0 1 0 .01 0z', caixa: 'M2 5h20v14H2zM4.5 7.500v9h3v-9zM10.5 7.500v9h3v-9zM16.5 7.500v9h3v-9z', escada: 'M7 2h2v20H7zM15 2h2v20h-2zM8 5h8v2H8zM8 10h8v2H8zM8 15h8v2H8z', roupa: 'M8 3 3 6.5 5 11l2-1v11h10V10l2 1 2-4.500L16 3c-.6 1.6-2 2.5-4 2.500S8.6 4.6 8 3z',
};
/** A drawing of the whole place from above, north at the top: walls, doors, who may be where, and the player. */
export class Chart {
  open = false;
  root = document.createElement('div');
  private step = document.createElement('b');
  private cv = canvas(4, 4);
  private base = canvas(4, 4);
  private s = 6;
  private x1 = 0;
  private z1 = 0;
  private t = 0;
  /** The hand on the map, in pixels of the drawing. */
  private hand = { x: 0, y: 0 };

  constructor(to: HTMLElement) {
    this.root.className = 'plan';
    this.root.hidden = true;
    const key = document.createElement('p');
    key.innerHTML = '<span class="me">Tu</span><span class="warn">Reservado</span><span class="bad">Atacam à vista</span><span class="path">Trilho</span><span class="goal">O que fazer agora</span><span class="way">A tua marca</span><kbd>M</kbd> fecha o mapa';
    this.root.addEventListener('pointerdown', (e) => this.tip(e));
    for (const k of ['pointermove', 'pointerup', 'pointercancel'] as const) addEventListener(k, (e) => this.tip(e));
    for (const [c, pic, name] of [['shut', 'fechar', 'Fechar o mapa'], ['here', 'aqui', 'Onde estou']]) { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.innerHTML = icon(pic); b.setAttribute('aria-label', name); b.onclick = () => (c === 'shut' ? this.toggle(false) : (this.centre = true)); this.root.append(b); }
    key.onclick = () => key.classList.toggle('shut_');
    this.root.append(this.step, this.cv, key);
    to.append(this.root);
  }
  // ---- fingers: one moves it, two make it larger, a tap puts the mark
  finger = false;
  /** Called when a finger has touched a place. */
  tapped: () => void = () => undefined;
  private view = { x: 0, y: 0, k: 0 };
  /** The player comes into the middle with the next picture. */
  private centre = false;
  private tips = new Map<number, { x: number; y: number; x0: number; y0: number; far: boolean }>();
  private tip(e: PointerEvent) {
    if (!this.finger || !this.open || (e.pointerType === 'mouse' && !e.buttons && e.type !== 'pointerup')) return;
    if (e.type === 'pointerdown') { if (!(e.target as HTMLElement).closest('button, p')) this.tips.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: this.tips.size > 0 }); return; }
    const q = this.tips.get(e.pointerId), v = this.view;
    if (!q) return;
    if (e.type !== 'pointermove') {
      this.tips.delete(e.pointerId);
      if (q.far || e.type === 'pointercancel') return;
      this.hand = { x: (e.clientX - v.x) / v.k, y: (e.clientY - v.y) / v.k };
      return this.tapped();
    }
    const other = [...this.tips.values()].find((o) => o !== q), dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 9) q.far = true;
    if (other) {
      const was = Math.hypot(q.x - other.x, q.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y), mx = (e.clientX + other.x) / 2, my = (e.clientY + other.y) / 2, k = this.near(v.k * (now / Math.max(20, was)));
      v.x = mx - ((mx - dx / 2 - v.x) * k) / v.k; v.y = my - ((my - dy / 2 - v.y) * k) / v.k; v.k = k; other.far = q.far = true;
    } else { v.x += dx; v.y += dy; }
    q.x = e.clientX; q.y = e.clientY;
    this.hang();
  }
  /** As near as makes sense: never smaller than the glass, never so large that nothing can be read. */
  private near(k: number) { return Math.max(Math.min(1, Math.min(this.root.clientWidth / this.cv.width, this.root.clientHeight / this.cv.height)), Math.min(2.2, k)); }
  private hang() {
    const v = this.view, W = this.root.clientWidth, H = this.root.clientHeight, w = this.cv.width * v.k, h = this.cv.height * v.k, in_ = (p: number, l: number, L: number) => (l < L ? (L - l) / 2 : Math.max(L - l - 70, Math.min(70, p)));
    v.x = in_(v.x, w, W); v.y = in_(v.y, h, H);
    this.cv.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
  }

  toggle(on = !this.open) { this.open = on; this.tips.clear(); this.centre = on; this.root.classList.toggle('finger', this.finger); if (!this.finger) this.cv.style.transform = ''; if (on) this.hand = { x: this.cv.width / 2, y: this.cv.height / 2 }; this.root.hidden = !on; this.root.parentElement?.classList.toggle('planning', on); this.t = 0; }

  /** Moves the hand over the map. */
  point(dx: number, dy: number) { const k = this.cv.width / Math.max(1, this.cv.clientWidth); this.hand.x = Math.max(0, Math.min(this.cv.width, this.hand.x + dx * k * 0.9)); this.hand.y = Math.max(0, Math.min(this.cv.height, this.hand.y + dy * k * 0.9)); this.t = 0; }
  /** Puts a mark where the hand is, or takes it away. */
  click(m: Mission, off: boolean) {
    const x = this.x1 - this.hand.x / this.s, z = this.z1 - this.hand.y / this.s, w = m.waypoint;
    m.waypoint = off || (w && Math.hypot(w.x - x, w.z - z) < 14 / this.s) ? null : { x, z };
    this.t = 0;
  }
  private X = (x: number) => (this.x1 - x) * this.s;
  private Y = (z: number) => (this.z1 - z) * this.s;

  /** What never changes during a mission. */
  private sheet: { data: WeakRef<Level> | null; of: string } = { data: null, of: '' };
  load(level: Level, def: MissionDef, box?: number[] | null) {
    this.toggle(false);
    // the same sheet as last time is still on the table
    const sheet = `${def.id}|${JSON.stringify(box)}`;
    if (this.sheet.data?.deref() === level && this.sheet.of === sheet) return;
    this.sheet = { data: new WeakRef(level), of: sheet };
    const G0 = level.data.ground, far = box !== undefined && (!box || box[0] > 0), [x0, x1, z0, z1] = box ?? (box === null && G0 ? [G0.x, G0.x + (G0.nx - 1) * G0.step, G0.z, G0.z + (G0.nz - 1) * G0.step] : level.data.walk?.[0] ?? level.data.inside), s = (this.s = Math.min(1500 / (x1 - x0), 1050 / (z1 - z0), 14)), W = (x1 - x0) * s, H = (z1 - z0) * s;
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
      if (h < sea - 0.05) g.fillStyle = '#14343f';
      // the side of a mountain: lines of height, and light from the north
      else if (far) { const u = level.land(x + 0.5, z + 2.5) - h, k = Math.max(0, Math.min(1, 0.42 + u * 0.16 - h * 0.0006)), line = Math.floor(h / 10) !== Math.floor((h + u) / 10); if (h > -4.5 && !line) continue; g.fillStyle = line ? '#4a594f' : `rgb(${14 + k * 26},${20 + k * 34},${17 + k * 28})`; }
      else if (h < -4.5) g.fillStyle = '#0a0f0d'; else continue;
      g.fillRect(X(x + 1), Y(z + 1), s + 0.6, s + 0.6);
    }
    // what lies beyond the line is no business of his
    if (level.limits) { g.fillStyle = '#060a09c9'; for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) if (level.limits.far(x + 0.5, z + 0.5) > 0) g.fillRect(X(x + 1), Y(z + 1), s + 0.5, s + 0.5); }
    if (level.data.road) for (const [w, c] of [[9.5, '#0b100e'], [6.6, '#c9cfc6']] as [number, string][]) { g.beginPath(); for (const [x, , z] of level.data.road) g.lineTo(X(x), Y(z)); g.lineJoin = g.lineCap = 'round'; g.lineWidth = w * s; g.strokeStyle = c; g.stroke(); }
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
    // footpaths few people know
    g.save();
    g.lineJoin = g.lineCap = 'round';
    const named: [string, number, number][] = [];
    for (const t of def.trails ?? []) {
      for (const [w, col] of [[Math.max(5, s * 0.8), '#050807b0'], [Math.max(2.5, s * 0.34), '#8fe3a8']] as [number, string][]) { g.setLineDash(col === '#8fe3a8' ? [Math.max(7, s * 1.5), Math.max(6, s * 1.1)] : []); g.lineWidth = w; g.strokeStyle = col; g.beginPath(); for (const [x, z] of t.path) g.lineTo(X(x), Y(z)); g.stroke(); }
      const [x, z] = t.path[t.path.length >> 1];
      if (x > x0 && x < x1 && z > z0 && z < z1) named.push([t.name, X(x), Y(z)]);
    }
    g.restore();
    // names of the places, larger ones first
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const used: number[][] = [];
    for (const [t, x, y] of named) {
      g.font = 'italic 600 15px system-ui, sans-serif';
      const w = g.measureText(t).width, cx = Math.min(W - w / 2 - 6, Math.max(w / 2 + 6, x)), cy = y + 17;
      used.push([cx, cy, w]);
      g.strokeStyle = '#050807d0'; g.lineWidth = 4; g.strokeText(t, cx, cy); g.fillStyle = '#a9f0bd'; g.fillText(t, cx, cy);
    }
    // where one is searched: a hand in a ring
    for (const q of def.checks ?? []) {
      const x = X(q.at[0]), y = Y(q.at[1]);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      g.beginPath(); g.arc(x, y, 13, 0, 7); g.fillStyle = '#ff5038'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#050807'; g.stroke();
      g.fillStyle = '#fff'; g.fillRect(x - 7, y - 2.5, 14, 5);
      g.font = '600 15px system-ui, sans-serif';
      const w = g.measureText('Revista').width;
      used.push([x + 18 + w / 2, y, w]);
      g.textAlign = 'left'; g.strokeStyle = '#050807d0'; g.lineWidth = 4; g.strokeText('Revista', x + 18, y); g.fillText('Revista', x + 18, y); g.textAlign = 'center';
    }
    // what the cameras can see
    for (const q of def.cams ?? []) { const x = X(q.at[0]), y = Y(q.at[2]), r = Math.min(9, q.reach ?? 13) * s, a = -q.turn - Math.PI / 2, k = q.sweep + 0.4; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - k, a + k); g.closePath(); g.fillStyle = '#ff503830'; g.fill(); g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = '#ff5038'; g.fill(); }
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

  /** A picture on a dark field, with its name beside it. */
  private sign(g: CanvasRenderingContext2D, x: number, y: number, icon: string, name: string, W: number, used: number[][]) {
    g.save();
    g.beginPath(); g.roundRect(x - 13, y - 13, 26, 26, 5); g.fillStyle = '#0b1f2a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#8fd4ff'; g.stroke();
    g.translate(x - 9.6, y - 9.6); g.scale(0.8, 0.8); g.fillStyle = '#d6f0ff'; g.fill(new Path2D(ICONS[icon] ?? ICONS.casa), 'evenodd');
    g.restore();
    g.font = '600 15px system-ui, sans-serif';
    const w = g.measureText(name).width, right = x + 22 + w < W, cx = right ? x + 19 + w / 2 : x - 19 - w / 2;
    let cy = y;
    for (let k = 0; k < 6 && used.some((u) => Math.abs(u[0] - cx) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - cy) < 17); k++) cy += 18;
    used.push([cx, cy, w], [x, y, 28]);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#050807d0'; g.lineWidth = 4; g.strokeText(name, cx, cy); g.fillStyle = '#d6f0ff'; g.fillText(name, cx, cy);
  }

  update(dt: number, m: Mission, p: Player) {
    for (const q of m.def.places ?? []) if (Math.abs(q.at[0] - p.pos.x) + Math.abs(q.at[1] - p.pos.z) < 6) m.done.add('fui:' + q.name);
    if (!this.open || (this.t -= dt) > 0) return;
    this.t = 0.1;
    if (this.centre && this.finger) { this.centre = false; const v = this.view; v.k = this.near(v.k || 0.85); v.x = this.root.clientWidth / 2 - this.X(p.pos.x) * v.k; v.y = this.root.clientHeight / 2 - this.Y(p.pos.z) * v.k; this.hang(); }
    this.step.textContent = m.advice || m.def.place;
    const g = this.cv.getContext('2d')!, X = this.X, Y = this.Y, s = this.s, W = this.cv.width, H = this.cv.height;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    // the most particular zone decides, so they are laid down from the widest to the narrowest
    for (const z of [...m.def.zones].reverse()) {
      const x = X(z.box[1]), y = Y(z.box[3]), w = (z.box[1] - z.box[0]) * s, h = (z.box[3] - z.box[2]) * s, free = !z.suits || z.suits.includes(m.suit);
      if (!z.poly) g.clearRect(x, y, w, h);
      if (free) continue;
      g.fillStyle = z.grave ? '#ff5038' : '#f0b13a';
      g.globalAlpha = z.grave ? 0.26 : 0.2;
      if (z.poly) { g.beginPath(); for (const q of z.poly) g.lineTo(X(q[0]), Y(q[1])); g.closePath(); g.fill(); } else g.fillRect(x, y, w, h);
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
    // only what he has seen for himself; the rest he has in his notebook
    { const used: number[][] = []; for (const q of m.def.places ?? []) if (m.done.has('fui:' + q.name)) this.sign(g, X(q.at[0]), Y(q.at[1]), q.icon, q.name, W, used); }
    // with the goggles on, the map knows where everybody is as well
    if (m.s.goggles?.()) for (const q of m.s.guards) if (!q.hidden && !q.away) dot(q.pos.x, q.pos.z, !q.alive ? '#8a8f94' : q.role === 'civil' ? '#59b8ff' : q.role === 'target' ? '#ffd23f' : '#ff5a30', '');
    const one = m.story.job ? null : m.goal();
    if (one && one.kind !== 'task') dot(one.p.x, one.p.z, one.kind === 'target' ? '#ff5038' : one.kind === 'exit' ? '#58d07c' : '#f0b13a', one.text);
    // what is to be done now, on every level of difficulty: a pin that cannot be missed, and only one
    const goals = m.story.job ? m.story.marks().filter((q) => q.kind !== 'tap' && q.text) : one?.kind === 'task' ? [one] : [];
    const tags: [number, number, number][] = [];
    goals.sort((a, b) => Number(b.kind === 'told') - Number(a.kind === 'told')).forEach((q) => {
      const c = q.kind === 'told' ? '#7fe0c0' : '#ffd23f';
      const x = Math.min(W - 16, Math.max(16, X(q.p.x))), y = Math.min(H - 8, Math.max(64, Y(q.p.z)));
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 4, y - 9, x - 13, y - 13, x - 13, y - 22); g.arc(x, y - 22, 13, Math.PI, 0); g.bezierCurveTo(x + 13, y - 13, x + 4, y - 9, x, y); g.closePath();
      g.fillStyle = c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#050807'; g.stroke();
      g.save(); g.translate(x - 8.4, y - 30.4); g.scale(0.7, 0.7); g.fillStyle = '#050807'; g.fill(new Path2D(ICONS[q.icon ?? 'bandeira'] ?? ICONS.bandeira), 'evenodd'); g.restore();
      // its name stands above it, on a field of its own, so that it hides no other name
      g.font = '700 16px system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
      const w = g.measureText(q.text).width + 14, cx = Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, x));
      let cy = y - 49;
      while (cy > 20 && tags.some(([a, b, v]) => Math.abs(a - cx) < (v + w) / 2 + 3 && Math.abs(b - cy) < 26)) cy -= 4;
      tags.push([cx, cy, w]);
      if (cy < y - 52) { g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x, cy + 12); g.lineWidth = 5; g.strokeStyle = '#050807'; g.stroke(); g.lineWidth = 2; g.strokeStyle = c; g.stroke(); }
      g.beginPath(); g.roundRect(cx - w / 2, cy - 12, w, 24, 5); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#050807'; g.stroke(); g.fillStyle = '#16130a'; g.fillText(q.text, cx, cy + 1);
    });
    // a place of one's own choosing, and the way there as the crow flies
    const way = m.waypoint;
    if (way) {
      g.save(); g.setLineDash([4, 7]); g.lineWidth = 2; g.strokeStyle = '#7cc7ff'; g.beginPath(); g.moveTo(X(p.pos.x), Y(p.pos.z)); g.lineTo(X(way.x), Y(way.z)); g.stroke(); g.restore();
      const x = X(way.x), y = Y(way.z);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 26); g.lineTo(x + 17, y - 19.5); g.lineTo(x, y - 13); g.closePath(); g.fillStyle = '#4db2ff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#050807'; g.stroke();
      dot(way.x, way.z, '#4db2ff', `${Math.round(Math.hypot(way.x - p.pos.x, way.z - p.pos.z))} m`, 4);
    }
    if (!this.finger) { const { x, y } = this.hand; g.strokeStyle = '#050807'; g.lineWidth = 5; for (const c of ['#050807', '#fff']) { g.strokeStyle = c; g.lineWidth = c === '#fff' ? 2 : 5; g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x - 4, y); g.moveTo(x + 4, y); g.lineTo(x + 13, y); g.moveTo(x, y - 13); g.lineTo(x, y - 4); g.moveTo(x, y + 4); g.lineTo(x, y + 13); g.stroke(); } }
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
