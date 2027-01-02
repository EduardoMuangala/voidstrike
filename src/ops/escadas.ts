import * as THREE from 'three';
import type { Level } from './level';

/**
 * The stairs of the office tower, from the street to the floor of the machines: oak treads, glass where there was a wall between the flights, a brass
 * rail, a line of light that climbs along with them, and the number of every floor large enough to be read from the flight below.
 * The building keeps its light; what was in the way is cut out of it when it is read, and this stands in its place.
 */
const X0 = -11.45, X1 = -8.72, MID = -10.09, NEAR = -1.9, FAR = -4.7, TOP = 39.15;
export const cleared = (name: string): number[][] => (name === 'escada_' ? [[MID - 0.056, MID + 0.056, 0.03, TOP, FAR - 0.01, NEAR + 0.01]] : name === 'steel' ? [[MID - 0.15, MID + 0.15, 0.03, TOP + 1.5, -4.75, -1.85]] : name === 'dark' ? [[-11.3, -10.1, 1, TOP + 3, -0.66, -0.60]] : []);

/** Under the last flight, the one up to the terrace, nothing was ever built: it is shut, or whoever turns the wrong way falls to the street. */
export const CLOSED = { u0: 8.72, u1: 10.12, y0: 39.2, y1: 42.25, v: -2.02 };

type P = [number, number, number];
class Pile {
  p: number[] = []; c: number[] = []; uv: number[] = [];
  quad(a: P, b: P, c: P, d: P, k: number[] = [1, 1, 1], t = [0, 0, 1, 1]) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) this.c.push(...k); const [u, v, w, h] = t; this.uv.push(u, v, w, v, w, h, u, v, w, h, u, h); }
  /** A bar from one end to the other, `w` wide and `h` high, its top lighter than its sides. */
  bar(x: number, w: number, h: number, a: [number, number], b: [number, number], k: number[]) {
    const [z0, y0] = a, [z1, y1] = b, l = x - w / 2, r = x + w / 2, s = (q: number) => k.map((v) => v * q);
    this.quad([l, y0 + h, z0], [r, y0 + h, z0], [r, y1 + h, z1], [l, y1 + h, z1], s(1)); this.quad([l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1], s(0.35));
    this.quad([l, y0, z0], [l, y0 + h, z0], [l, y1 + h, z1], [l, y1, z1], s(0.68)); this.quad([r, y0, z0], [r, y0 + h, z0], [r, y1 + h, z1], [r, y1, z1], s(0.68));
    this.quad([l, y0, z0], [r, y0, z0], [r, y0 + h, z0], [l, y0 + h, z0], s(0.6)); this.quad([l, y1, z1], [r, y1, z1], [r, y1 + h, z1], [l, y1 + h, z1], s(0.6));
  }
  mesh(m: THREE.Material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return new THREE.Mesh(g, m); }
}
const NAMES: Record<number, string> = { 5: 'ESCRITÓRIOS', 10: 'DIREÇÃO', 11: 'MÁQUINAS' };

export class Escadas {
  readonly group = new THREE.Group();
  private level: Level;
  private low = new THREE.Group();
  private high = new THREE.Group();
  constructor(level: Level) {
    this.level = level;
    const t = level.data.torre!, L = 0.42, BRASS = [0.72 * L, 0.50 * L, 0.22 * L], OAK = [0.44 * L, 0.27 * L, 0.14 * L], DARK = [0.05 * L, 0.052 * L, 0.06 * L], GLOW = [1.9, 1.35, 0.78];
    this.group.position.set(t.x, 0, t.z); this.group.rotation.y = t.r;
    const solid = new Pile(), glass = new Pile(), edge = new Pile(), text = new Pile();
    const flight = (x: number, out: number, z0: number, y0: number, z1: number, y1: number) => {
      // the pane, its bright edge, the rail on top, and the clamps that hold it
      glass.quad([x, y0 + 0.02, z0], [x, y0 + 0.98, z0], [x, y1 + 0.98, z1], [x, y1 + 0.02, z1]);
      edge.bar(x, 0.014, 0.012, [z0, y0 + 0.975], [z1, y1 + 0.975], [0.42, 0.62, 0.58].map((v) => v * 0.8));
      solid.bar(x, 0.05, 0.04, [z0, y0 + 0.99], [z1, y1 + 0.99], BRASS);
      for (const k of [0.12, 0.5, 0.88]) { const z = z0 + (z1 - z0) * k, y = y0 + (y1 - y0) * k; solid.bar(x, 0.045, 0.16, [z - 0.045, y - 0.06], [z + 0.045, y - 0.06], DARK); }
      // along the outer wall: a rail, with light under it that falls down the wall
      const w = out + Math.sign(x - out) * 0.055, s = Math.sign(x - out);
      solid.bar(w, 0.05, 0.05, [z0, y0 + 0.92], [z1, y1 + 0.92], OAK); edge.bar(w - s * 0.018, 0.016, 0.01, [z0, y0 + 0.905], [z1, y1 + 0.905], GLOW);
      edge.bar(out + s * 0.008, 0.012, 0.018, [z0, y0 + 0.16], [z1, y1 + 0.16], GLOW.map((v) => v * 0.7));
    };
    const bases: [number, number][] = [[0, 1.3], [2.6, 1.3]]; for (let n = 1; n <= 10; n++) bases.push([5.2 + 3.4 * (n - 1), 1.7]);
    for (const [b, rise] of bases) {
      flight(MID - 0.035, X0, NEAR, b, FAR, b + rise); flight(MID + 0.035, X1 - 0.07, FAR, b + rise, NEAR, b + 2 * rise);
      // at the turn, oak slats from the floor to the lamp, with light behind them
      const y = b + rise, top = y + 1.98;
      for (let x = X0 + 0.14; x < X1 - 0.14; x += 0.105) { const k = 0.8 + 0.35 * Math.abs(Math.sin(x * 37.7)); solid.bar(x, 0.052, top - y - 0.04, [-6.085, y + 0.04], [-6.04, y + 0.04], OAK.map((v) => v * k)); }
      edge.bar((X0 + X1) / 2, X1 - X0 - 0.24, 0.014, [-6.085, top], [-6.05, top], GLOW); solid.quad([X0 + 0.02, y, -6.084], [X1 - 0.09, y, -6.084], [X1 - 0.09, top, -6.084], [X0 + 0.02, top, -6.084], DARK);
    }
    // the numbers
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d')!;
    for (let n = 1; n <= 11; n++) {
      const x = ((n - 1) % 4) * 256, y = Math.floor((n - 1) / 4) * 256, b = 5.2 + 3.4 * (n - 1);
      g.fillStyle = '#20282b'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 205px Barlow, "Avenir Next", sans-serif'; g.fillText(String(n), x + 14, y + 176);
      g.fillStyle = '#b07a22'; g.fillRect(x + 18, y + 196, 62, 7); g.font = '600 27px Barlow, "Avenir Next", sans-serif'; g.fillText(NAMES[n] ?? 'POR ALUGAR', x + 18, y + 236);
      const u = x / 1024, v = 1 - (y + 256) / 768;
      // on the wall beside the door, for whoever comes up
      text.quad([-10.22, b + 0.98, -0.626], [-11.34, b + 0.98, -0.626], [-11.34, b + 2.10, -0.626], [-10.22, b + 2.10, -0.626], [1, 1, 1], [u, v, u + 0.25, v + 1 / 3]);
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const side = THREE.DoubleSide, pane = glass.mesh(new THREE.MeshBasicMaterial({ color: 0x8fb8b4, transparent: true, opacity: 0.13, depthWrite: false, side })); pane.renderOrder = 12;
    const sign = text.mesh(new THREE.MeshBasicMaterial({ map, color: new THREE.Color(L, L, L), transparent: true, depthWrite: false, side })); sign.renderOrder = 11;
    const wall = new Pile(), { u0, u1, y0, y1, v } = CLOSED, face = v + 0.05, GREY = [0.2, 0.205, 0.2];
    wall.quad([u0, y0, face], [u1, y0, face], [u1, y1, face], [u0, y1, face], GREY); wall.quad([u0, y1, v - 0.05], [u1, y1, v - 0.05], [u1, y1, face], [u0, y1, face], GREY);
    // a plain wall, with a skirting: nothing that looks as if it could be opened
    wall.quad([u0, y0, face + 0.01], [u1, y0, face + 0.01], [u1, y0 + 0.14, face + 0.01], [u0, y0 + 0.14, face + 0.01], DARK);
    this.high.add(wall.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side }))); this.group.add(this.low, this.high);
    this.low.add(solid.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side })), edge.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side })), pane, sign);
  }
  /** Only whoever is in the stairwell, or looks into it from a hall, has to have it drawn. */
  update(p: THREE.Vector3) { const t = this.level.data.torre!, c = Math.cos(t.r), s = Math.sin(t.r), x = p.x - t.x, z = p.z - t.z, u = c * x - s * z, v = s * x + c * z; const near = Math.abs(v) < 7; this.low.visible = near && u < -4 && u > -13; this.high.visible = near && u > 4 && u < 13 && p.y > 30; }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial; q.map?.dispose(); q.dispose(); } }); this.group.removeFromParent(); }
}
