import * as THREE from 'three';
import { picture } from './fetching';
import type { Level } from './level';
import { smallMaterial } from './surface';

/** The end of a road: a hill with a tunnel in it. Lorries and taxis come out of the dark and go into it; whoever is on foot finds a barrier that does not open for him. */
export interface TunnelDef { /** The mouth, and which way one drives in. */ at: [number, number]; y: number; turn: number; /** Climb of the road inwards. */ up: number }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HALF = 4.75, SPRING = 2.3, TOP = 8.6, WIDE = 9.5, DEEP = 36;

export class Tunnel {
  readonly group = new THREE.Group();
  private pole = new THREE.Group();
  private bar: THREE.MeshBasicMaterial;
  private k = 0;
  private d: TunnelDef;

  constructor(d: TunnelDef, level: Level, base: string, light: (p: THREE.Vector3) => THREE.Color) {
    this.d = d;
    const g = this.group, probe = Array.from({ length: 6 }, () => V());
    g.position.set(d.at[0], d.y, d.at[1]); g.rotation.y = d.turn;
    level.probe(V(d.at[0] - Math.sin(d.turn) * 5, d.y + 2.5, d.at[1] - Math.cos(d.turn) * 5), probe);
    const stone = (tint: number, map: THREE.Texture | null) => smallMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, map, roughness: 0.95 }), { value: probe });
    // the outline of the hole, from the left foot over the top to the right one
    const arc: [number, number][] = [[-HALF, -0.6], ...Array.from({ length: 17 }, (_, i): [number, number] => [-Math.cos((i / 16) * Math.PI) * HALF, SPRING + Math.sin((i / 16) * Math.PI) * HALF]), [HALF, -0.6]];
    const wall = new THREE.Shape([[-WIDE - 2.6, -2.5], [-WIDE - 2.6, TOP - 2.6], [-WIDE + 2.0, TOP], [WIDE - 2.0, TOP], [WIDE + 2.6, TOP - 2.6], [WIDE + 2.6, -2.5]].map(([x, y]) => new THREE.Vector2(x, y)));
    wall.holes.push(new THREE.Path(arc.map(([x, y]) => new THREE.Vector2(x, y))));
    const tone = (o: THREE.BufferGeometry, f: (x: number, y: number, z: number) => [number, number, number]) => { const p = o.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o; };
    const face = new THREE.ExtrudeGeometry(wall, { depth: 1, bevelEnabled: false }); { const u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.3, u.getY(i) * 0.3); }
    const concrete = stone(0xffffff, null), rock = stone(0xffffff, null);
    // rain has run down over it for forty years
    g.add(new THREE.Mesh(tone(face, (x, y) => { const k = 0.40 + 0.10 * Math.sin(x * 3.1) * Math.sin(x * 1.3 + 2) - 0.10 * Math.max(0, 1 - y / 2); return [k, k * 0.97, k * 0.9]; }), concrete));
    // a ring of dressed stone round the mouth
    { const P: number[] = [], N: number[] = [], C: number[] = [], U: number[] = [], I: number[] = []; for (let i = 1; i < arc.length - 1; i++) for (const [q, z] of [[1, -0.06], [1.12, -0.06], [1.12, 0.01]]) { const [x, y] = arc[i], cy = y - SPRING; P.push(x * q, SPRING + cy * q, z); N.push(0, 0, -1); U.push(i * 0.4, q * 3); const c = 0.5 + (i % 2) * 0.08; C.push(c, c * 0.96, c * 0.88); } for (let i = 0; i < arc.length - 3; i++) for (const o of [0, 1]) { const a = i * 3 + o; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setIndex(I); const m = new THREE.Mesh(o, concrete); (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; g.add(m); }
    // inside: a tube that gets darker, and at its end nothing at all
    const T: number[] = [], K: number[] = [], J: number[] = [], rows = 9;
    for (let r = 0; r <= rows; r++) { const z = (r / rows) * DEEP, k = 0.20 * Math.exp(-z / 7); for (const [x, y] of arc) { T.push(x, y + d.up * z, z); const c = k * (0.8 + 0.2 * Math.abs(Math.sin(y * 4))); K.push(c, c * 0.97, c * 0.9); } }
    for (let r = 0; r < rows; r++) for (let i = 0; i < arc.length - 1; i++) { const a = r * arc.length + i; J.push(a, a + 1, a + arc.length, a + 1, a + arc.length + 1, a + arc.length); }
    const tube = new THREE.BufferGeometry(); tube.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); tube.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); tube.setIndex(J);
    g.add(new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    const hole = new THREE.ShapeGeometry(new THREE.Shape(arc.map(([x, y]) => new THREE.Vector2(x * 0.995, y))));
    // the dark lies in layers, so that whatever drives in fades away
    for (const [z, a] of [[1.2, 0.30], [4, 0.34], [8, 0.42], [13, 0.55], [19, 0.7], [26, 1]]) { const m = new THREE.Mesh(hole, new THREE.MeshBasicMaterial({ color: 0x020302, transparent: a < 1, opacity: a, depthWrite: a === 1, side: THREE.DoubleSide })); m.position.set(0, d.up * z, z); m.renderOrder = 2 - z * 0.01; g.add(m); }
    // ---- the hill over it: steep rock at the front, green on top
    const grid = (l: number[], step: number) => l.slice(1).flatMap((v, i) => { const n = Math.max(1, Math.round((v - l[i]) / step)); return Array.from({ length: n }, (_, k) => l[i] + ((v - l[i]) * (k + 1)) / n); });
    const E = WIDE - 0.1, us = [-70, ...grid([-70, -E, E, 70], 2.1)], ws = [-5, ...grid([-5, 0.7, 14], 1.35), ...grid([14, 46], 3.5)];
    const n = (x: number, z: number) => Math.sin(x * 0.31 + z * 0.17) * 0.5 + Math.sin(x * 0.13 - z * 0.23 + 2) * 0.8 + Math.sin(x * 0.71 + 1) * Math.sin(z * 0.53) * 0.35 + Math.sin(x * 1.7 + z * 0.9) * Math.sin(z * 1.3 - x * 0.4) * 0.22;
    const H = (u: number, w: number) => {
      const over = Math.abs(u) < WIDE && w > 0.6, f = Math.max(0, w + (over ? 0 : 3.2 + n(u, 0) * 1.2)), h = 33 * (1 - Math.exp(-f / 11)) * (1 - 0.25 * (u / 70) ** 2) + n(u, w) * Math.min(1.8, f * 0.3);
      // the rock stands in steps
      const t = h + 0.55 * Math.sin(h * 1.9 + n(u * 0.6, w) * 2);
      return over ? Math.max(TOP - 0.9, t) : t - 3 + Math.min(2, f);
    };
    const A: number[] = [], B: number[] = [], C: number[] = [], hard: number[] = [], soft: number[] = [], lush: number[] = [];
    for (const w of ws) for (const u of us) { const h = H(u, w), s = Math.hypot(H(u + 0.8, w) - H(u - 0.8, w), H(u, w + 0.8) - H(u, w - 0.8)) / 1.6, green = Math.max(0, Math.min(1, (2.0 - s + n(u * 2.3, w * 1.9) * 0.7) / 0.7)); lush.push(green); A.push(u + n(w, u) * (Math.abs(u) < 12 ? 0 : 0.8), h, w); B.push(u * 0.16, h * 0.16 + w * 0.13); const k = 0.82 + n(u * 2, w * 2) * 0.13; C.push((0.50 + (0.40 - 0.50) * green) * k, (0.40 + (0.55 - 0.40) * green) * k, (0.31 + (0.24 - 0.31) * green) * k); }
    for (let r = 0; r < ws.length - 1; r++) for (let i = 0; i < us.length - 1; i++) { if (ws[r + 1] < 0.8 && us[i] > -WIDE && us[i + 1] < WIDE) continue; const a = r * us.length + i, b = a + us.length; (lush[a] + lush[b] + lush[a + 1] + lush[b + 1] > 1.9 ? soft : hard).push(a, b, a + 1, a + 1, b, b + 1); }
    const hill = new THREE.BufferGeometry(), grass = stone(0xffffff, null); hill.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); hill.setAttribute('uv', new THREE.Float32BufferAttribute(B, 2)); hill.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); hill.setIndex([...hard, ...soft]); hill.addGroup(0, hard.length, 0); hill.addGroup(hard.length, soft.length, 1); hill.computeVertexNormals();
    rock.side = grass.side = THREE.DoubleSide;
    g.add(new THREE.Mesh(hill, [rock, grass]));
    void Promise.all([picture(new THREE.TextureLoader(), `${base}tex/concrete_c.webp`), picture(new THREE.TextureLoader(), `${base}tex/mud_c.webp`), picture(new THREE.TextureLoader(), `${base}tex/grass_c.webp`)]).then(([a, b, c]) => { for (const t of [a, b, c]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; } concrete.map = a; rock.map = b; grass.map = c; concrete.color.setScalar(1.7); rock.color.setScalar(1.9); grass.color.setScalar(1.9); grass.needsUpdate = concrete.needsUpdate = rock.needsUpdate = true; }, () => undefined);
    // ---- the barrier, a few steps before the mouth
    const len = 9.2, q = new THREE.CylinderGeometry(0.055, 0.045, len / 9, 8).rotateZ(Math.PI / 2), P: number[] = [], Q: number[] = [], I: number[] = [];
    for (let i = 0; i < 9; i++) { const o = P.length / 3, p = q.attributes.position; for (let k = 0; k < p.count; k++) { P.push(p.getX(k) + (i + 0.5) * (len / 9), p.getY(k), p.getZ(k)); Q.push(...(i % 2 ? [0.62, 0.60, 0.55] : [0.50, 0.035, 0.03])); } for (let k = 0; k < q.index!.count; k++) I.push(q.index!.getX(k) + o); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); o.setIndex(I);
    this.bar = new THREE.MeshBasicMaterial({ vertexColors: true, color: light(V(d.at[0] - Math.sin(d.turn) * 5, d.y + 1.2, d.at[1] - Math.cos(d.turn) * 5)) });
    this.pole.add(new THREE.Mesh(o, this.bar)); this.pole.position.set(-4.6, 1.05, -3.2); g.add(this.pole);
    const post = new THREE.Mesh(tone(new THREE.BoxGeometry(0.34, 1.25, 0.34), () => [0.42, 0.33, 0.05]), concrete); post.position.set(-4.75, 0.5, -3.2); g.add(post);
    g.updateMatrixWorld(true);
    g.traverse((m) => { if (m !== this.pole && !(m.parent === this.pole)) m.matrixAutoUpdate = false; (m as THREE.Mesh).receiveShadow = true; });
  }
  /** It opens for whoever drives. */
  update(dt: number, cars: { x: number; z: number }[]) {
    const x = this.d.at[0] - Math.sin(this.d.turn) * 3.2, z = this.d.at[1] - Math.cos(this.d.turn) * 3.2, open = cars.some((c) => Math.hypot(c.x - x, c.z - z) < 17);
    this.k = Math.max(0, Math.min(1, this.k + (open ? dt : -dt) * 0.75));
    this.pole.rotation.z = this.k * this.k * (3 - 2 * this.k) * 1.4;
  }
}
