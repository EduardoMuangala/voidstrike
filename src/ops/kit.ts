import * as THREE from 'three';
import { smallMaterial } from './surface';

/** Small things that people carry about with them. One shape each for everybody, coloured by hand, in the light of whoever holds it. */
export type KitId = 'copo' | 'chavena' | 'garrafa' | 'telemovel' | 'prancheta' | 'folha' | 'candeeiro' | 'mala' | 'bomba';
type Bit = [THREE.BufferGeometry, string];
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
const turned = (l: [number, number][], n = 14) => new THREE.LatheGeometry(l.map(([x, y]) => V2(x, y)), n);
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** One shape out of several, each in a colour of its own. */
function join(bits: Bit[]) {
  const P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [], c = new THREE.Color();
  for (const [g, col] of bits) {
    const p = g.attributes.position, n = g.attributes.normal, at = P.length / 3;
    c.set(col);
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + at); else for (let i = 0; i < p.count; i++) I.push(at + i);
    g.dispose();
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  o.setIndex(I);
  return o;
}
const glass = (drink: string, foam: boolean): Bit[] => [
  [turned([[0, 0], [0.027, 0], [0.0325, 0.082]]), drink],
  ...(foam ? [[turned([[0.0325, 0.082], [0.0335, 0.098], [0.030, 0.104], [0, 0.103]]), '#fff4dc'] as Bit] : [[turned([[0.0325, 0.082], [0, 0.083]]), drink] as Bit]),
  [turned([[0.0338, foam ? 0.098 : 0.083], [0.0362, 0.126], [0.0345, 0.127], [0.0322, foam ? 0.100 : 0.085]]), '#b9c7c6'],
];
const MAKE: Record<KitId, (tone: string) => Bit[]> = {
  copo: (t) => glass(t, t === '#d07f0a'),
  chavena: () => [[turned([[0, 0], [0.024, 0], [0.034, 0.02], [0.040, 0.066], [0.0365, 0.066]], 16), '#ece8df'], [turned([[0.0365, 0.058], [0, 0.058]], 16), '#24110a'], [new THREE.TorusGeometry(0.018, 0.0046, 6, 12, Math.PI * 1.25).rotateZ(-Math.PI * 0.62).translate(0.044, 0.036, 0), '#ece8df']],
  garrafa: (t) => [[turned([[0, 0], [0.0295, 0], [0.0305, 0.004], [0.0305, 0.135], [0.026, 0.160], [0.0135, 0.190], [0.0125, 0.232]]), t], [turned([[0.0308, 0.045], [0.0312, 0.046], [0.0312, 0.108], [0.0308, 0.109]]), '#e8dcc0'], [turned([[0.0128, 0.222], [0.0150, 0.224], [0.0150, 0.236], [0, 0.237]]), '#c9a23a']],
  telemovel: () => [[box(0, 0, 0, 0.0088, 0.150, 0.072), '#101113'], [box(-0.0046, 0.001, 0, 0.0008, 0.140, 0.066), '#9fc4e8'], [box(0.0050, 0.050, 0.018, 0.0022, 0.026, 0.026), '#26282c']],
  prancheta: () => [[box(0, 0, 0, 0.225, 0.005, 0.315), '#6b4322'], [box(0, 0.0032, -0.008, 0.205, 0.0014, 0.285), '#f1ede2'], [box(0, 0.0085, 0.145, 0.085, 0.010, 0.022), '#aeb2b4'], ...Array.from({ length: 9 }, (_, i): Bit => [box(-0.012 - (i % 3) * 0.006, 0.0041, 0.098 - i * 0.026, 0.150 - (i % 3) * 0.024, 0.0004, 0.0042), '#8b8f96'])],
  folha: () => [[box(0, 0, 0, 0.205, 0.0012, 0.290), '#f1ede2'], ...Array.from({ length: 10 }, (_, i): Bit => [box(-0.008 - (i % 4) * 0.005, 0.0008, 0.110 - i * 0.024, 0.160 - (i % 4) * 0.018, 0.0004, 0.0042), '#8b8f96'])],
  // held by its handle, which is where it begins
  mala: () => [[box(0, -0.215, 0, 0.125, 0.30, 0.44), '#6a3f22'], [box(0, -0.125, 0, 0.130, 0.012, 0.445), '#2d1a0e'], ...[-1, 1].flatMap((s): Bit[] => [[box(0, -0.215, s * 0.135, 0.132, 0.305, 0.032), '#4a2a15'], [box(0.066, -0.135, s * 0.135, 0.010, 0.034, 0.040), '#c9a23a'], [box(0, -0.035, s * 0.062, 0.018, 0.062, 0.014), '#2d1a0e'], [box(0, -0.215, s * 0.218, 0.130, 0.302, 0.012), '#50301a']]), [box(0, 0, 0, 0.026, 0.022, 0.138), '#2d1a0e']],
  // a box, a clock and some wire, as in a film
  bomba: () => [[box(0, 0.055, 0, 0.26, 0.11, 0.17), '#8a5a2c'], [box(0, 0.056, 0, 0.264, 0.018, 0.174), '#2b2d30'], ...[-0.075, 0.075].map((x): Bit => [box(x, 0.056, 0, 0.022, 0.114, 0.175), '#c9a23a']), [turned([[0, 0.110], [0.046, 0.110], [0.046, 0.132], [0, 0.133]], 20), '#e8e2d2'], [turned([[0.046, 0.110], [0.051, 0.110], [0.051, 0.135], [0.046, 0.135]], 20), '#b5301f'], [box(0, 0.1345, 0.014, 0.004, 0.002, 0.030), '#111111'], [box(0.010, 0.1345, 0, 0.022, 0.002, 0.004), '#111111'], ...[-1, 1].map((s): Bit => [new THREE.TorusGeometry(0.034, 0.0032, 6, 14, Math.PI).translate(s * 0.082, 0.110, 0), s > 0 ? '#b5301f' : '#2f6fb0'])],
  candeeiro: () => [
    [turned([[0, 0], [0.062, 0], [0.066, 0.010], [0.060, 0.050], [0.034, 0.062], [0.034, 0.074]], 18), '#7a3b22'], [turned([[0.030, 0.074], [0.052, 0.105], [0.052, 0.140], [0.030, 0.178]], 18), '#ffd98a'], [turned([[0, 0.080], [0.012, 0.092], [0.016, 0.112], [0.006, 0.150], [0, 0.158]], 10), '#fff3c4'],
    [turned([[0.034, 0.176], [0.040, 0.182], [0.030, 0.206], [0.012, 0.214], [0, 0.214]], 16), '#7a3b22'], [new THREE.TorusGeometry(0.082, 0.0032, 6, 22, Math.PI).translate(0, 0.185, 0), '#55504a'], ...[-1, 1].map((s): Bit => [new THREE.CylinderGeometry(0.0032, 0.0032, 0.14, 6).translate(s * 0.066, 0.118, 0), '#55504a']),
  ],
};
const shapes = new Map<string, THREE.BufferGeometry>();
export function shape(id: KitId, tone = '#d07f0a') {
  const k = id + (id === 'copo' || id === 'garrafa' ? tone : '');
  let g = shapes.get(k);
  if (!g) { shapes.set(k, (g = join(MAKE[id](tone)))); g.computeBoundingSphere(); }
  return g;
}
/** A thing of its own for one person. `probe`: the light where he stands. */
export function kit(id: KitId, probe: THREE.Vector3[], tone?: string) {
  const m = new THREE.Mesh(shape(id, tone), smallMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: id === 'prancheta' || id === 'folha' ? 0.8 : id === 'bomba' ? 1 : 0.28, side: id === 'copo' ? THREE.DoubleSide : THREE.FrontSide }), { value: probe }));
  m.name = 'kit';
  m.visible = false;
  return m;
}
