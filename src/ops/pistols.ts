import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { forgeMaterial } from './surface';

/**
 * Three pistols made of plain shapes, in metres. The muzzle looks along +Z, +X is the shooter's left, and the origin is the top of the grip,
 * so the same hands fit all of them. What moves is a mesh of its own; everything shares one material and no pictures at all.
 */
export type PistolId = 'pistol' | 'classica' | 'revolver';
export interface Moving { root: THREE.Group; mag: THREE.Object3D | null; slide?: THREE.Object3D; hammer?: THREE.Object3D; trigger?: THREE.Object3D; /** Swings out to the left with the cylinder on it. */ crane?: THREE.Object3D; drum?: THREE.Object3D }

type P2 = [number, number];
/** Colour, roughness, metal, and what the surface is like: 0 plain, 1 rough to the hand, 2 cut in diamonds, 3 wood cut in diamonds. */
interface Stuff { c: string; r: number; m: number; k?: number }
const S: Record<string, Stuff> = {
  black: { c: '#17181a', r: 0.42, m: 0.85 }, matt: { c: '#101113', r: 0.62, m: 0.7 }, poly: { c: '#141517', r: 0.72, m: 0 }, grip: { c: '#131416', r: 0.82, m: 0, k: 1 },
  steel: { c: '#83827f', r: 0.33, m: 1 }, dark: { c: '#55575a', r: 0.36, m: 1 }, blue: { c: '#1f2228', r: 0.30, m: 1 }, wood: { c: '#5a2c14', r: 0.42, m: 0, k: 3 }, walnut: { c: '#4a2513', r: 0.36, m: 0, k: 4 },
  brass: { c: '#c79a3e', r: 0.3, m: 1 }, tip: { c: '#b8482a', r: 0.6, m: 0 }, hole: { c: '#030303', r: 1, m: 0 }, white: { c: '#e9e6dc', r: 0.6, m: 0 }, amber: { c: '#e8641c', r: 0.5, m: 0 },
};
type Bit = [THREE.BufferGeometry, Stuff, /** Edges where the finish has gone. */ boolean?];
const loop = (l: P2[], T: typeof THREE.Shape | typeof THREE.Path = THREE.Shape) => new T(l.map(([x, y]) => new THREE.Vector2(x, y)));
/** Takes the corners off an outline. */
function cham(l: P2[], r: number): P2[] {
  return l.flatMap((p, i): P2[] => {
    const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], go = (q: P2): P2 => { const x = q[0] - p[0], y = q[1] - p[1], d = Math.hypot(x, y), k = Math.min(r, d * 0.4) / d; return [p[0] + x * k, p[1] + y * k]; };
    return [go(a), go(b)];
  });
}
/** A soft line through a few points, closed. */
const soft = (l: P2[], n: number): P2[] => new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(n).slice(0, -1).map((p): P2 => [p.x, p.y]);
/** An outline seen from the side, as [z, y], as thick as `w`. */
function side(l: P2[], w: number, bevel = 0.0012, holes: P2[][] = [], x = 0, seg = 1) {
  const s = loop(l) as THREE.Shape;
  for (const h of holes) s.holes.push(loop(h, THREE.Path));
  return new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 8 }).translate(0, 0, -(w - 2 * bevel) / 2).rotateY(-Math.PI / 2).translate(x, 0, 0);
}
/** An outline seen from the front, as [x, y], from z0 to z1. */
function along(l: P2[], z0: number, z1: number, holes: P2[][] = []) {
  const s = loop(l) as THREE.Shape;
  for (const h of holes) s.holes.push(loop(h, THREE.Path));
  return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z0);
}
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** Turned round the bore: [z, radius]. */
const bore = (l: P2[], x: number, y: number, n = 20) => new THREE.LatheGeometry(l.map(([z, r]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2).translate(x, y, 0);
const pin = (x0: number, x1: number, y: number, z: number, r: number, n = 12) => new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), n).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z);
const ring = (r: number, n: number, x = 0, y = 0, a0 = 0): P2[] => Array.from({ length: n }, (_, i): P2 => { const a = a0 + (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });

function join(bits: Bit[]) {
  const P: number[] = [], N: number[] = [], C: number[] = [], M: number[] = [], c = new THREE.Color();
  for (const [g0, s, edge] of bits) {
    const g = toCreasedNormals(g0, 0.62), p = g.attributes.position, n = g.attributes.normal;
    c.set(s.c);
    for (let i = 0; i < p.count; i++) {
      const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(x, y, z); C.push(c.r, c.g, c.b);
      M.push(s.r, s.m, s.k ?? 0, edge && Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 0.93 ? 1 : 0);
    }
    g.dispose(); g0.dispose();
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  o.setAttribute('aStuff', new THREE.Float32BufferAttribute(M, 4));
  return o;
}

/** A slide: its section from front to back, with real cuts for the fingers and a window on the right where the case comes out. */
function slide(half: number, top: P2[], base: number, z0: number, z1: number, port: [number, number], cuts: [number, number, number][], s: Stuff): Bit[] {
  const full = (k: number): P2[] => cham([[-half + k, base], [half - k, base], ...top.map(([x, y]): P2 => [x - Math.sign(x) * k, y])], 0.0007), out: Bit[] = [];
  // sections one behind the other: [from, to, how much narrower]
  const marks: [number, number, number][] = [];
  for (const [a, n, step] of cuts) for (let i = 0; i < n; i++) marks.push([a + i * step, a + i * step + step * 0.45, 0.0010]);
  marks.push([port[0], port[1], -1]);
  marks.sort((a, b) => a[0] - b[0]);
  let z = z0;
  for (const [a, b, k] of marks) {
    if (a > z) out.push([along(full(0), z, a), s, true]);
    if (k >= 0) out.push([along(full(k), a, b), s, false]);
    else { const ty = Math.max(...top.map((p) => p[1])), l = top.filter(([x]) => x > 0); out.push([along(cham([[-half, base], [half, base], ...l, [0.0035, ty], [0.0035, ty - 0.013], [-half, ty - 0.013]], 0.0006), a, b), s, true]); }
    z = b;
  }
  out.push([along(full(0), z, z1), s, true], [along(full(0.0011), z0 - 0.0009, z0), s, false], [along(full(0.0011), z1, z1 + 0.0010), s, false]);
  return out;
}
const TILT = THREE.MathUtils.degToRad(17);
/** Something that stands in the grip, given as if the grip were upright. */
const inGrip = (g: THREE.BufferGeometry) => g.rotateX(TILT).translate(0, -0.050, -0.034);
const magazine = (len: number, w: number, d: number, s: Stuff, foot: Stuff): Bit[] => [
  [inGrip(side(cham([[-d, -0.052], [d, -0.052], [d, -0.052 + len], [-d, -0.052 + len]], 0.003), w, 0.002)), s, true], [inGrip(side(cham([[-d - 0.003, -0.0615], [d + 0.004, -0.0615], [d + 0.004, -0.053], [-d - 0.003, -0.053]], 0.002), w + 0.009, 0.0018)), foot, true],
  [inGrip(bore([[-0.014, 0], [-0.014, 0.0047], [0.004, 0.0047], [0.004, 0]], 0, len - 0.051, 10)), S.brass], [inGrip(bore([[0.004, 0.0044], [0.011, 0.0026], [0.012, 0]], 0, len - 0.051, 10)), S.tip],
];
const lever = (back: number, s: Stuff): Bit => [side([[0.0195 + back, -0.003], [0.0125 + back, -0.003], [0.0135 + back, -0.013], [0.0185 + back, -0.0215], [0.0235 + back, -0.026], [0.0255 + back, -0.0245], [0.0215 + back, -0.018], [0.0190 + back, -0.011]], 0.0072, 0.0012), s, true];
const guard = (s: Stuff, square: boolean, w = 0.0105): Bit => square
  ? [side(cham([[0.000, 0.000], [0.068, 0.000], [0.0665, -0.012], [0.0625, -0.0305], [0.052, -0.0365], [0.010, -0.0375], [-0.012, -0.030]], 0.004), w, 0.0014, [cham([[0.002, -0.0035], [0.0635, -0.0035], [0.0625, -0.012], [0.0585, -0.0285], [0.0505, -0.0333], [0.013, -0.0335], [0.001, -0.025]], 0.0045)]), s, true]
  : [side([[0.000, 0.000], [0.062, 0.000], ...Array.from({ length: 19 }, (_, i): P2 => { const a = (-0.02 - i / 18 * 0.86) * Math.PI; return [0.030 + Math.cos(a) * 0.0315, -0.0075 + Math.sin(a) * 0.0290]; }), [-0.012, -0.0165], [-0.012, 0.000]], w, 0.0014, [[[0.003, -0.0035], [0.0575, -0.0035], ...Array.from({ length: 19 }, (_, i): P2 => { const a = (-0.02 - i / 18 * 0.90) * Math.PI; return [0.030 + Math.cos(a) * 0.0280, -0.0080 + Math.sin(a) * 0.0255]; })]]), s, true];
/** Three dots in a row for a quick aim. */
const dots = (y: number, zr: number, zf: number): Bit[] => [[pinZ(-0.0052, y, zr, 0.0011), S.white], [pinZ(0.0052, y, zr, 0.0011), S.white], [pinZ(0, y, zf, 0.0012), S.white]];
function pinZ(x: number, y: number, z: number, r: number) { return new THREE.CircleGeometry(r, 10).rotateY(Math.PI).translate(x, y, z); }

/** The little screen on top, with a lit picture to aim by. */
const reflex = (dy: number, dz: number): Bit[] => ([
  [side(cham([[-0.042, 0.0425], [0.006, 0.0425], [0.006, 0.0470], [-0.008, 0.0485], [-0.040, 0.0480]], 0.001), 0.0250, 0.0012), S.matt, true],
  [along(cham([[-0.0140, 0.0465], [0.0140, 0.0465], [0.0140, 0.0705], [0.0105, 0.0752], [-0.0105, 0.0752], [-0.0140, 0.0705]], 0.0018), -0.0185, -0.0078, [cham([[-0.0113, 0.0502], [0.0113, 0.0502], [0.0113, 0.0692], [0.0088, 0.0726], [-0.0088, 0.0726], [-0.0113, 0.0692]], 0.0014)]), S.matt, true],
  [pin(-0.0137, -0.0126, 0.0450, -0.028, 0.0030), S.dark],
] as Bit[]).map(([g, s, e]): Bit => [g.translate(0, dy, dz), s, e]);

/** Black, light, of the kind that police carry, with a silencer and a little glass to aim through. */
function modern(): Record<string, Bit[]> {
  const y = 0.030, Y = 0.0435;
  return {
    slide: [
      ...slide(0.0127, [[0.0127, 0.0365], [0.0088, Y], [-0.0088, Y], [-0.0127, 0.0365]], 0.0118, -0.054, 0.134, [0.018, 0.060], [[-0.049, 7, 0.0050], [0.098, 5, 0.0050]], S.black),
      ...reflex(0, 0),
      [box(0, 0.0452, 0.1245, 0.0030, 0.0042, 0.006), S.matt], [pinZ(0, 0.0455, 0.1214, 0.0011), S.white],
    ],
    body: [
      [along(cham([[-0.0106, 0.0275], [0.0030, 0.0275], [0.0030, 0.0418], [-0.0075, 0.0418], [-0.0106, 0.0365]], 0.0006), -0.004, 0.0595), S.steel, true],
      // frame, with a rail for a lamp
      [side(cham([[-0.052, 0.0122], [-0.0665, 0.0085], [-0.070, 0.0035], [-0.058, -0.004], [0.066, -0.004], [0.070, 0.000], [0.126, 0.000], [0.126, 0.0122]], 0.0015), 0.0246, 0.0016), S.poly, true],
      ...[0.079, 0.090, 0.101, 0.112].map((z): Bit => [box(0, -0.0016, z, 0.0200, 0.0042, 0.0062), S.poly]),
      [side(soft([[-0.004, -0.002], [-0.0105, -0.024], [-0.0135, -0.032], [-0.0155, -0.044], [-0.0190, -0.056], [-0.0205, -0.070], [-0.0245, -0.084], [-0.0265, -0.1005], [-0.0745, -0.1035], [-0.0735, -0.092], [-0.0690, -0.074], [-0.0640, -0.055], [-0.0575, -0.034], [-0.0555, -0.018], [-0.0610, -0.004], [-0.0660, 0.003]], 56), 0.0282, 0.0065, [], 0, 3), S.grip],
      guard(S.poly, true), [box(0.0127, 0.0085, 0.004, 0.0022, 0.0042, 0.024), S.dark], [box(0.0129, 0.0068, 0.048, 0.0016, 0.0050, 0.0075), S.dark], [pin(-0.0131, 0.0131, 0.0030, -0.006, 0.0019), S.dark], [pin(-0.0130, 0.0130, 0.0035, 0.034, 0.0019), S.dark], [pin(0.0110, 0.0150, -0.0165, -0.008, 0.0036), S.poly],
      // barrel and silencer
      [bore([[0.050, 0.0078], [0.150, 0.0078]], 0, y), S.steel],
      [bore([[0.1460, 0.0080], [0.1465, 0.0145], [0.1485, 0.0163], [0.1620, 0.0163], [0.1626, 0.0154], [0.1650, 0.0154], [0.1656, 0.0163], ...[0.186, 0.206, 0.226, 0.246].flatMap((z): P2[] => [[z, 0.0163], [z + 0.0006, 0.0155], [z + 0.0030, 0.0155], [z + 0.0036, 0.0163]]), [0.2810, 0.0163], [0.2816, 0.0152], [0.2946, 0.0152], [0.2960, 0.0138], [0.2960, 0.0062]], 0, y, 28), S.matt],
      [bore([[0.2959, 0.0062], [0.2700, 0.0056]], 0, y, 16), S.hole], [bore([[0.2700, 0.0060], [0.2700, 0]], 0, y, 12), S.hole],
    ],
    trigger: [lever(0, S.poly)],
    mag: magazine(0.098, 0.0205, 0.0165, S.black, S.poly),
  };
}
/** All steel, heavy, with a hammer that everybody can see and wood where the hand goes. */
function classic(): Record<string, Bit[]> {
  const arc = Array.from({ length: 9 }, (_, i): P2 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.0117, 0.0312 + Math.sin(a) * 0.0117]; });
  const GRIP: P2[] = [[-0.004, 0.002], [-0.0105, -0.020], [-0.0150, -0.036], [-0.0280, -0.0985], [-0.0735, -0.0985], [-0.0665, -0.074], [-0.0585, -0.050], [-0.0545, -0.030], [-0.0560, -0.012], [-0.0620, 0.002]];
  const PANEL = cham([[-0.0165, -0.020], [-0.0205, -0.036], [-0.0318, -0.0925], [-0.0670, -0.0925], [-0.0610, -0.072], [-0.0535, -0.049], [-0.0500, -0.030], [-0.0505, -0.018]], 0.004);
  return {
    slide: [
      ...slide(0.0117, arc, 0.0116, -0.052, 0.134, [0.020, 0.062], [[-0.047, 9, 0.0034]], S.steel),
      ...reflex(0, 0.012),
      // low sights with a notch
      ...[-1, 1].map((s): Bit => [box(s * 0.0052, 0.0452, -0.043, 0.0070, 0.0046, 0.0095), S.matt]), [box(0, 0.0436, -0.043, 0.0174, 0.0018, 0.0095), S.matt], [side(cham([[0.113, 0.042], [0.1235, 0.042], [0.1235, 0.0452], [0.119, 0.0476], [0.1175, 0.0476]], 0.0004), 0.0032, 0.0002), S.matt], ...dots(0.0456, -0.0479, 0.1130),
      [bore([[0.1335, 0.0104], [0.1375, 0.0104], [0.1385, 0.0094], [0.1385, 0.0070]], 0, 0.0305), S.steel], [bore([[0.1335, 0.0052], [0.1372, 0.0052], [0.1378, 0.0040], [0.1378, 0]], 0, 0.0168), S.dark],
      [bore([[-0.0545, 0], [-0.0545, 0.0030], [-0.0520, 0.0034]], 0, 0.030, 10), S.dark],
    ],
    body: [
      [along(cham([[-0.0100, 0.0265], [0.0030, 0.0265], [0.0030, 0.0418], [-0.0060, 0.0408], [-0.0100, 0.0362]], 0.0006), -0.004, 0.0615), S.dark, true],
      [bore([[0.050, 0.0074], [0.1405, 0.0074], [0.1412, 0.0066], [0.1412, 0.0050], [0.1250, 0.0048]], 0, 0.0305), S.dark], [bore([[0.1300, 0.0050], [0.1300, 0]], 0, 0.0305, 12), S.hole],
      [side(cham([[-0.052, 0.0120], [-0.0660, 0.0100], [-0.0790, 0.0110], [-0.0800, 0.0075], [-0.0650, -0.001], [-0.058, -0.006], [0.062, -0.005], [0.068, -0.002], [0.127, -0.002], [0.1295, 0.002], [0.1295, 0.0120]], 0.0015), 0.0226, 0.0014), S.steel, true],
      [side(GRIP, 0.0212, 0.0030, [], 0, 2), S.steel, true],
      ...[-1, 1].flatMap((s): Bit[] => [[side(soft(PANEL, 40), 0.0066, 0.0024, [], s * 0.0119, 2), S.wood], ...([[-0.0235, -0.0295], [-0.0470, -0.0850]] as P2[]).map(([z, yy]): Bit => [pin(s * 0.0140, s * 0.0158, yy, z - 0.006, 0.0030), S.dark])]),
      guard(S.steel, false), [side(cham([[-0.044, 0.0030], [-0.014, 0.0040], [-0.013, 0.0085], [-0.040, 0.0095], [-0.048, 0.0085]], 0.001), 0.0026, 0.0006, [], 0.0124), S.dark, true], [box(0.0118, 0.0060, 0.028, 0.0024, 0.0052, 0.034), S.dark], [pin(-0.0120, 0.0135, 0.0060, 0.044, 0.0030), S.dark], [pin(0.0100, 0.0140, -0.0125, -0.009, 0.0034), S.dark],
      [side(cham([[-0.0740, 0.0040], [-0.0560, 0.0000], [-0.0530, -0.018], [-0.0530, -0.034], [-0.0600, -0.029], [-0.0620, -0.012]], 0.001), 0.0125, 0.0014), S.dark, true],
    ],
    trigger: [lever(0.001, S.dark)],
    // about the pin it turns on, standing cocked
    hammer: [[side(cham([[-0.0030, -0.003], [0.0035, -0.003], [0.0045, 0.0100], [0.0040, 0.0210], [-0.0060, 0.0225], [-0.0125, 0.0190], [-0.0050, 0.0170], [-0.0035, 0.0090]], 0.0008), 0.0080, 0.0010), S.dark, true]],
    mag: magazine(0.096, 0.0130, 0.0165, S.steel, S.dark),
  };
}
const DRUM = { y: 0.0222, r: 0.0195, ring: 0.0124 };
/** Blued steel, six chambers and a long barrel. */
function revolver(): Record<string, Bit[]> {
  const b = DRUM.y + DRUM.ring, six = (r: number, a0 = Math.PI / 2): P2[][] => Array.from({ length: 6 }, (_, i) => { const a = a0 + (i / 6) * Math.PI * 2; return ring(r, 12, Math.cos(a) * DRUM.ring, Math.sin(a) * DRUM.ring); });
  // six hollows between the chambers
  const flute: P2[] = Array.from({ length: 72 }, (_, i): P2 => { const a = (i / 72) * Math.PI * 2, k = Math.abs(((a - Math.PI / 2 + Math.PI / 6 + Math.PI * 4) % (Math.PI / 3)) - 0), d = Math.min(k, Math.PI / 3 - k), r = DRUM.r - Math.sqrt(Math.max(0, 1 - (d / 0.20) ** 2)) * 0.0030; return [Math.cos(a) * r, Math.sin(a) * r]; });
  return {
    body: [
      // frame round the cylinder
      [side(cham([[-0.036, -0.002], [-0.058, -0.012], [0.062, -0.006], [0.0635, 0.0465], [0.054, 0.0495], [-0.022, 0.0495], [-0.031, 0.0400], [-0.030, 0.0260], [-0.044, 0.0160], [-0.050, 0.004]], 0.002), 0.0168, 0.0016, [[[0.0015, 0.0022], [0.0475, 0.0022], [0.0475, 0.0424], [0.0015, 0.0424]]]), S.blue, true],
      [along(ring(DRUM.r - 0.0002, 28, 0, DRUM.y), -0.0065, 0.0010), S.blue, true],
      // barrel, rib and the lug below it
      [bore([[0.058, 0.0105], [0.1640, 0.0098], [0.1660, 0.0086], [0.1660, 0.0050], [0.1500, 0.0046]], 0, b, 24), S.blue], [bore([[0.1560, 0.0050], [0.1560, 0]], 0, b, 12), S.hole],
      [side(cham([[0.060, 0.040], [0.1625, 0.040], [0.1625, 0.0482], [0.060, 0.0490]], 0.0008), 0.0076, 0.0006, [0.076, 0.098, 0.120].map((z) => cham([[z, 0.0452], [z + 0.015, 0.0452], [z + 0.015, 0.0472], [z, 0.0472]], 0.0008))), S.blue, true],
      [side(cham([[0.060, 0.0120], [0.1580, 0.0150], [0.1645, 0.0230], [0.1645, 0.0300], [0.060, 0.0300]], 0.002), 0.0124, 0.0020), S.blue, true], [bore([[0.0480, 0.0030], [0.1350, 0.0030], [0.1360, 0]], 0, DRUM.y - 0.001, 10), S.steel],
      // sights: the screen, and a ramp with a bright end
      ...reflex(0.0065, 0.034), [side([[0.139, 0.0470], [0.1600, 0.0470], [0.1595, 0.0544], [0.1560, 0.0544]], 0.0030, 0.0002), S.matt], [side([[0.1475, 0.0510], [0.1545, 0.0541], [0.1555, 0.0541], [0.1555, 0.0500], [0.1475, 0.0490]], 0.0033, 0.0002), S.amber],
      guard(S.blue, false, 0.0100), [side(cham([[-0.026, 0.0160], [-0.012, 0.0160], [-0.012, 0.0235], [-0.026, 0.0220]], 0.0015), 0.0050, 0.001, [], 0.0100), S.dark, true], [pin(-0.0092, 0.0092, 0.0000, -0.014, 0.0024), S.dark], [pin(-0.0092, -0.0070, 0.0090, 0.056, 0.0024), S.dark], [pin(-0.0092, 0.0092, 0.0020, 0.018, 0.0016), S.dark],
      // one piece of wood
      [side(soft([[-0.0060, -0.0070], [-0.0125, -0.0180], [-0.0185, -0.0280], [-0.0190, -0.0380], [-0.0235, -0.0500], [-0.0245, -0.0600], [-0.0295, -0.0740], [-0.0290, -0.0880], [-0.0330, -0.1000], [-0.0420, -0.1055], [-0.0680, -0.1055], [-0.0770, -0.0980], [-0.0750, -0.0850], [-0.0680, -0.0680], [-0.0595, -0.0480], [-0.0545, -0.0300], [-0.0545, -0.0160], [-0.0500, -0.0020], [-0.0400, 0.0020], [-0.0250, -0.0020]], 60), 0.0290, 0.0085, [], 0, 4), S.walnut],
      ...[-1, 1].map((s): Bit => [pin(s * 0.0138, s * 0.0152, -0.056, -0.0430, 0.0036), S.brass]),
    ],
    drum: [
      [along(ring(DRUM.r, 36), 0.0022, 0.0165, six(0.0052)), S.blue, true], [along(flute, 0.0165, 0.0450, six(0.0052)), S.blue, true], [bore([[0.0450, 0.0062], [0.0466, 0.0058], [0.0466, 0]], 0, 0, 12), S.steel],
      ...six(0).flatMap(([[x, y]]): Bit[] => [[bore([[0.0014, 0], [0.0014, 0.0058], [0.0024, 0.0058], [0.0024, 0.0050], [0.0300, 0.0050]], x, y, 12), S.brass], [bore([[0.0013, 0.0018], [0.0013, 0]], x, y, 8), S.dark], [bore([[0.0300, 0.0050], [0.0400, 0.0034], [0.0425, 0]], x, y, 10), S.tip]]),
    ],
    trigger: [lever(0.002, S.dark)],
    hammer: [[side(cham([[-0.0040, -0.003], [0.0045, -0.003], [0.0050, 0.0120], [0.0050, 0.0220], [-0.0010, 0.0250], [-0.0110, 0.0270], [-0.0145, 0.0240], [-0.0060, 0.0205], [-0.0045, 0.0100]], 0.0008), 0.0074, 0.0010), S.dark, true]],
  };
}

const shapes = new Map<PistolId, Record<string, THREE.BufferGeometry>>();
function parts(id: PistolId) {
  let p = shapes.get(id);
  if (!p) shapes.set(id, (p = Object.fromEntries(Object.entries({ pistol: modern, classica: classic, revolver }[id]()).map(([k, b]) => [k, join(b)]))));
  return p;
}
export const isPistol = (id: string): id is PistolId => id === 'pistol' || id === 'classica' || id === 'revolver';
/** Where the hammer turns, and the trigger. */
const HAMMER: Partial<Record<PistolId, [number, number]>> = { classica: [0.0125, -0.0595], revolver: [0.0180, -0.0330] };
/** One of them, ready to be taken in hand. */
export function pistol(id: PistolId, mat: THREE.Material): Moving {
  const p = parts(id), root = new THREE.Group(), add = (k: string, to: THREE.Object3D = root) => { const m = new THREE.Mesh(p[k], mat); m.name = k; to.add(m); return m; }, o: Moving = { root, mag: null };
  root.name = id;
  add('body');
  if (p.slide) o.slide = add('slide');
  if (p.mag) o.mag = add('mag');
  // the trigger turns about a pin above it
  { const g = new THREE.Group(), t = add('trigger', g); g.position.set(0, -0.002, 0.017); t.position.set(0, 0.002, -0.017); root.add(g); o.trigger = g; }
  if (p.hammer) { const at = HAMMER[id]!; o.hammer = add('hammer'); o.hammer.position.set(0, at[0], at[1]); }
  if (p.drum) { const g = new THREE.Group(), d = add('drum', g); g.position.set(0.010, 0.002, 0); d.position.set(-0.010, DRUM.y - 0.002, 0); root.add(g); o.crane = g; o.drum = d; }
  return o;
}
/** For the table where he looks at his things. */
export const exhibit = (id: PistolId) => { const r = pistol(id, forgeMaterial()).root; r.scale.setScalar(1000); return new THREE.Group().add(r); };

const st = THREE.MathUtils.smoothstep;
/** `since`: seconds after the last shot; `turn`: how many shots the cylinder has moved on; `load`: 0..1 through a reload, or -1. */
export function works(o: Moving, id: PistolId, since: number, ammo: number, turn: number, load: number) {
  const open = ammo <= 0 && since > 0.02 && load < 0.80;
  if (o.slide) {
    const back = open || (load >= 0 && load < 0.80 && o.slide.userData.open) ? 1 : since < 0.035 ? 1 : 1 - st(since, 0.035, 0.105);
    o.slide.userData.open = open;
    o.slide.position.z = -0.040 * (load >= 0.80 ? (ammo <= 0 ? 1 - st(load, 0.80, 0.84) : 0) : back);
  }
  if (o.trigger) o.trigger.rotation.x = 0.24 * (1 - st(since, 0.05, 0.16));
  if (o.hammer) o.hammer.rotation.x = id === 'classica' ? (since < 0.012 ? 0.0 : -0.62) : since < 0.05 ? 0.0 : -0.70 * st(since, 0.10, 0.26) * (load >= 0 ? 0 : 1);
  if (o.crane && o.drum) {
    const out = load < 0 ? 0 : st(load, 0.06, 0.22) * (1 - st(load, 0.80, 0.93));
    o.crane.rotation.z = -1.62 * out;
    o.drum.rotation.z = -(turn - 1 + st(since, 0.08, 0.24)) * (Math.PI / 3) - (load > 0.8 ? (1 - st(load, 0.86, 1)) * 5 : 0);
  }
}
