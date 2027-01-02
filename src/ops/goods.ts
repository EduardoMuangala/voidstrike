import * as THREE from 'three';
import { exhibit } from './pistols';
import { shape } from './kit';
import type { Secret } from './riddle';

/**
 * What things look like when they are taken out of the bag and turned over in the hand. Most of them are models of the game; whatever has
 * something written on it that differs from one round to the next is made on the spot, front and back, because the back is often the point.
 */
export type Kind = 'arma' | 'equipamento' | 'roupa' | 'chave' | 'papel' | 'coisa';
export const KINDS: [Kind, string][] = [['arma', 'Armas e distrações'], ['equipamento', 'Equipamento'], ['roupa', 'Roupa'], ['chave', 'Chaves e cartões'], ['papel', 'Papéis e provas'], ['coisa', 'Outras coisas']];
export interface Form {
  kind: Kind;
  /** A model of the game by its path, or something made here. */
  model?: string;
  make?: (s: Secret) => THREE.Object3D;
  /** How it lies in the hand at first: round and over, in degrees. */
  pose?: [number, number];
  /** Is there something to be found on the other side? */
  back?: boolean;
}

const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o });
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
function paint(w: number, h: number, draw: Draw) {
  const c = document.createElement('canvas'), k = 7;
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Something flat with round corners: millimetres across, up and through, a picture on each side. */
function slab(w: number, h: number, r: number, d: number, front: Draw, back: Draw, edge = '#d9d4c6', rough = 0.45) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2, o = new THREE.Group();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  for (const [side, draw] of [[1, front], [-1, back]] as const) {
    const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    const m = new THREE.Mesh(g, mat({ map: paint(w, h, draw), roughness: rough }));
    if (side < 0) m.rotation.y = Math.PI;
    m.position.z = (side * d) / 2 + side * 0.02;
    o.add(m);
  }
  o.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2), mat({ color: edge, roughness: 0.7 })));
  return o;
}
/** Bends something flat a little, as paper that has been in a pocket. */
function curl(o: THREE.Object3D, k: number) { o.traverse((q) => { const g = (q as THREE.Mesh).geometry; if (!g) return; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 0.045 + 0.6) * k * (q.rotation.y ? -1 : 1) + Math.sin(p.getY(i) * 0.03) * k * 0.7 * (q.rotation.y ? -1 : 1)); g.computeVertexNormals(); }); return o; }
/** Paper has to have some points inside before it can be bent. */
function sheet(w: number, h: number, front: Draw, back: Draw, k = 2.2) {
  const o = new THREE.Group();
  for (const [side, draw] of [[1, front], [-1, back]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 18, 18), mat({ map: paint(w, h, draw), roughness: 0.92 })); if (side < 0) m.rotation.y = Math.PI; m.position.z = side * 0.06; o.add(m); }
  return curl(o, k);
}
const HAND = "'Segoe Script', 'Bradley Hand', 'Snell Roundhand', 'Comic Sans MS', cursive", SANS = "'Avenir Next', 'Segoe UI', Roboto, Arial, sans-serif", SERIF = "Georgia, 'Times New Roman', serif";
const say = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, font = SANS, color = '#1b1a17', weight = 600, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.fillText(t, 0, 0); g.restore(); };
/** Fibres, stains and the grey of fingers. */
function worn(g: CanvasRenderingContext2D, w: number, h: number, base: string, k = 1) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90 * k; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,70,40' : '255,250,235'},${rnd() * 0.07 * k})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd() * w * 0.12, rnd() * h * 0.05, rnd() * 3, 0, 7); g.fill(); }
  const v = g.createLinearGradient(0, 0, w, h); v.addColorStop(0, 'rgba(60,45,20,.10)'); v.addColorStop(0.2, 'rgba(60,45,20,0)'); v.addColorStop(0.85, 'rgba(60,45,20,0)'); v.addColorStop(1, 'rgba(60,45,20,.16)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
const stamp = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, b: string, c = '#a11d1d') => { g.save(); g.translate(x, y); g.rotate(-0.28); g.globalAlpha = 0.72; g.strokeStyle = g.fillStyle = c; g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.035; g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.stroke(); g.font = `800 ${r * 0.34}px ${SANS}`; g.fillText(a, 0, -r * 0.18); g.font = `700 ${r * 0.24}px ${SANS}`; g.fillText(b, 0, r * 0.28); g.restore(); };
const scrawl = (g: CanvasRenderingContext2D, x: number, y: number, w: number, c = '#1d2f63') => { g.strokeStyle = c; g.lineWidth = w * 0.018; g.beginPath(); g.moveTo(x, y); for (let i = 1; i < 26; i++) g.lineTo(x + (w * i) / 26, y + Math.sin(i * 1.7) * w * 0.09 * (1 - i / 34) + Math.sin(i * 0.6) * w * 0.05); g.stroke(); };
/** A picture taken long ago in a booth: whoever it was, the sun has taken the rest. */
const photo = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fade = 0.45) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#9fb3ad'; g.fillRect(x, y, w, h); g.fillStyle = '#4b2f20'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.42, w * 0.21, h * 0.23, 0, 0, 7); g.fill(); g.fillStyle = '#5d2c46'; g.beginPath(); g.ellipse(x + w / 2, y + h * 1.02, w * 0.42, h * 0.36, 0, 0, 7); g.fill(); g.fillStyle = '#2a1b14'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.27, w * 0.23, h * 0.13, 0, 0, 7); g.fill(); g.fillStyle = `rgba(232,222,196,${fade})`; g.fillRect(x, y, w, h); g.restore(); };
const plain = (c: string): Draw => (g, w, h) => worn(g, w, h, c);

const metal = (c: string, r = 0.28) => mat({ color: c, metalness: 0.95, roughness: r });
const lathe = (l: [number, number][], m: THREE.Material, n = 48) => new THREE.Mesh(new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n), m);
const group = (...l: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...l); return g; };
const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** The ribbon that a badge hangs on. */
const lanyard = (w: number, y: number, c: string) => { const m = mat({ color: c, roughness: 0.9, side: THREE.DoubleSide }), p = new THREE.CatmullRomCurve3([[-1.5, y, 0], [-w * 0.55, y + 26, 3], [-w * 0.72, y + 58, -2], [0, y + 74, -7], [w * 0.72, y + 58, -2], [w * 0.55, y + 26, 3], [1.5, y, 0]].map(([a, b, z]) => new THREE.Vector3(a, b, z))), g = new THREE.TubeGeometry(p, 60, 2.3, 5), q = g.attributes.position; void q; const o = new THREE.Mesh(g, m); o.scale.z = 0.4; return o; };
const TRACKS = ['Maré cheia', 'Lua nova', 'Vento sul', 'Areia quente'];

/** A round of brass that has been fired; three of them. */
const shells = () => { const brass = metal('#c9983a', 0.3), dark = metal('#4a3714', 0.6), one = () => group(lathe([[0, 0], [4.4, 0], [4.9, 0.5], [4.9, 1.3], [4.1, 1.8], [4.1, 2.4], [4.8, 3.2], [4.6, 27], [3.2, 33], [3.2, 41], [2.7, 41], [2.7, 32]], brass), lathe([[0, 30], [2.75, 30]], dark), put(lathe([[0, 0], [1.9, 0], [1.9, 0.2]], metal('#e0c27a', 0.4)), 0, -0.05, 0, Math.PI)); return group(one(), put(one(), 13, 3, 4, 0.2, 1, 0.5), put(one(), -12, -1, 5, 0.3, 2, -0.42)); };
/** Two tubes with green glass on a mask, and the strap that holds them. */
function goggles() {
  const m = (color: string, metalness: number, roughness: number, emissive = '#000') => new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, side: THREE.DoubleSide }), dark = m('#22262a', 0.35, 0.5), rim = m('#6d7378', 0.9, 0.35), cloth = m('#3d4232', 0, 0.95), glass = m('#1d6b35', 0.1, 0.08, '#0c5a24'), put = (g: THREE.BufferGeometry, q: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(g, q); o.position.set(x, y, z); o.rotation.x = rx; return o; }, l: THREE.Object3D[] = [];
  for (const s of [-1, 1]) l.push(put(new THREE.CylinderGeometry(0.022, 0.026, 0.062, 28), dark, s * 0.034, 0, 0.045, Math.PI / 2), put(new THREE.CylinderGeometry(0.029, 0.027, 0.020, 28), dark, s * 0.034, 0, 0.082, Math.PI / 2), put(new THREE.TorusGeometry(0.0265, 0.0032, 12, 36), rim, s * 0.034, 0, 0.092), put(new THREE.SphereGeometry(0.045, 24, 10, 0, Math.PI * 2, 0, 0.60), glass, s * 0.034, 0, 0.054, Math.PI / 2), put(new THREE.TorusGeometry(0.0235, 0.002, 8, 30), rim, s * 0.034, 0, 0.030));
  l.push(put(new THREE.BoxGeometry(0.030, 0.016, 0.040), dark, 0, 0.006, 0.040), put(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 16), rim, 0, 0.020, 0.040), put(new THREE.CapsuleGeometry(0.026, 0.082, 8, 20).rotateZ(Math.PI / 2).scale(1, 1.15, 0.55), dark, 0, 0, 0.006));
  const band = new THREE.CylinderGeometry(0.078, 0.078, 0.026, 48, 1, true, Math.PI * 0.42, Math.PI * 1.16); l.push(put(band, cloth, 0, 0, -0.056));
  return group(...l);
}

export const FORMS: Record<string, Form> = {
  // ---- what shoots, and what is thrown
  carbine: { kind: 'arma', model: 'carbine', pose: [-62, 6] }, pistol: { kind: 'arma', make: () => exhibit('pistol'), pose: [-62, 6] }, classica: { kind: 'arma', make: () => exhibit('classica'), pose: [-62, 6] }, revolver: { kind: 'arma', make: () => exhibit('revolver'), pose: [-62, 6] }, shotgun: { kind: 'arma', model: 'guns/shotgun', pose: [-62, 6] }, marksman: { kind: 'arma', model: 'guns/marksman', pose: [-62, 6] }, ak: { kind: 'arma', model: 'guns/ak', pose: [-62, 6] },
  bomba: { kind: 'arma', pose: [24, 26], make: () => { const o = new THREE.Mesh(shape('bomba'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); o.scale.setScalar(1000); return group(o); } },
  capsula: { kind: 'arma', make: shells, pose: [20, 12] }, fumo: { kind: 'arma', model: 'guns/smoke', pose: [20, 10] }, atordoar: { kind: 'arma', model: 'guns/flash', pose: [20, 10] }, fragmentacao: { kind: 'arma', model: 'guns/frag', pose: [20, 10] },
  // ---- what he always has on him
  oculos: { kind: 'equipamento', make: goggles, pose: [28, 14] },
  radio: { kind: 'equipamento', model: 'props/radinho', pose: [24, 8] }, lanterna: { kind: 'equipamento', model: 'props/lanterna', pose: [-28, 14] }, camara: { kind: 'equipamento', model: 'props/camara_peito', pose: [20, 6] }, saco: { kind: 'equipamento', model: 'props/saco', pose: [30, 18] },
  // ---- what opens doors and mouths
  cartao: { kind: 'chave', model: 'props/cartao', pose: [18, 62] }, cartao_cofre: { kind: 'chave', model: 'props/cartao', pose: [18, 62] }, cartao_posto: { kind: 'chave', model: 'props/cartao', pose: [18, 62] }, cartao_gaveta: { kind: 'chave', model: 'props/cartao', pose: [18, 62] }, cartao_mala: { kind: 'chave', model: 'props/cartao', pose: [18, 62] }, chave: { kind: 'chave', model: 'props/chave', pose: [22, 58] }, chaves: { kind: 'chave', model: 'props/chave', pose: [22, 58] }, gazua: { kind: 'chave', model: 'props/gazuas', pose: [16, 6] },
  passe: { kind: 'chave', back: true, pose: [-18, 8], make: () => slab(86, 54, 4, 1, (g, w, h) => { worn(g, w, h, '#efe7d2'); g.fillStyle = '#1d5a63'; g.fillRect(0, 0, w, 12); say(g, 'PORTO · DESPACHOS', w / 2, 6.3, 5, SANS, '#fff', 700); photo(g, 5, 17, 22, 28, 0.72); say(g, 'PASSE DE', 57, 21, 5.6, SANS, '#1d5a63', 800); say(g, 'FORNECEDORA', 57, 28, 6.4, SANS, '#1d5a63', 800); say(g, 'N.º 0417', 48, 37, 4.4); scrawl(g, 36, 45, 20); stamp(g, 71, 41, 9.5, 'VISTO', 'PORTARIA'); }, (g, w, h) => { worn(g, w, h, '#efe7d2'); g.fillStyle = '#2a2622'; g.fillRect(0, 7, w, 9); say(g, 'Pessoal e intransmissível.', w / 2, 26, 4.2, SANS, '#4c4538', 500); say(g, 'peixe · fruta · legumes', w / 2, 36, 6, HAND, '#1d2f63', 500, -0.03); }) },
  estiva: { kind: 'chave', back: true, pose: [-16, 8], make: () => slab(92, 60, 1.5, 0.5, (g, w, h) => { worn(g, w, h, '#d9b777', 1.6); g.strokeStyle = '#6b4a1c'; g.lineWidth = 0.5; g.strokeRect(3, 3, w - 6, h - 6); say(g, 'CARTÃO DE ESTIVA', w / 2, 11, 6.6, SANS, '#4a2f0c', 800); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(9, 24 + i * 9); g.lineTo(w - 9, 24 + i * 9); g.stroke(); } say(g, 'Só a bordo, só hoje.', w / 2, 21, 7, HAND, '#1d2f63', 500); scrawl(g, 46, 38, 32); }, (g, w, h) => { worn(g, w, h, '#d9b777', 1.6); stamp(g, w / 2, h / 2, 17, 'CAIS 3', 'TURNO DA TARDE', '#2b3f7a'); }, '#c09a58', 0.9) },
  ficha: { kind: 'chave', back: true, pose: [14, 4], make: () => group(slab(56, 88, 4, 1, (g, w, h) => { worn(g, w, h, '#f1efe8'); g.fillStyle = '#c4541a'; g.fillRect(0, 0, w, 19); say(g, 'EQUIPA', w / 2, 10.5, 8.5, SANS, '#fff', 800); say(g, '27', w / 2, 45, 34, SANS, '#1b1a17', 800); say(g, 'O filme que nunca acaba', w / 2, 70, 4, SANS, '#5a5348', 600); g.fillStyle = '#1b1a17'; for (let i = 0; i < 26; i++) g.fillRect(11 + i * 1.32, 76, i % 3 ? 0.5 : 0.95, 7); }, (g, w, h) => { worn(g, w, h, '#e6e1d2'); say(g, 'o produtor', w / 2, 32, 8, HAND, '#1d2f63', 500, -0.06); say(g, 'deve-me', w / 2, 44, 8, HAND, '#1d2f63', 500, -0.06); say(g, 'seis meses', w / 2, 56, 8, HAND, '#1d2f63', 500, -0.06); }), lanyard(30, 43, '#c4541a')) },
  cracha_velho: { kind: 'chave', pose: [14, 4], make: () => slab(56, 88, 4, 1, (g, w, h) => { worn(g, w, h, '#e6ddc6', 1.8); g.fillStyle = '#8d4a26'; g.fillRect(0, 0, w, 19); say(g, 'EQUIPA', w / 2, 10.5, 8.5, SANS, '#f3e9d6', 800); say(g, '27', w / 2, 42, 34, SANS, '#1b1a17', 800); say(g, 'carimbo fora de prazo', w / 2, 70, 4.2, SANS, '#a11d1d', 700); }, plain('#e6ddc6')) },
  alicate: { kind: 'equipamento', pose: [34, 16], make: () => {
    const steel = metal('#8f9698', 0.34), red = mat({ color: '#a8231b', roughness: 0.42, metalness: 0.2 }), grip = mat({ color: '#15171a', roughness: 0.85 }), o = group(put(new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 13, 28), metal('#5d6365', 0.4)), 0, 0, 0, Math.PI / 2));
    for (const s of [-1, 1]) {
      const jaw = new THREE.Shape(); jaw.moveTo(-5 * s, -10); jaw.lineTo(9 * s, -6); jaw.quadraticCurveTo(17 * s, 16, 7 * s, 40); jaw.lineTo(0.6 * s, 38); jaw.lineTo(1.2 * s, 12);
      o.add(put(new THREE.Mesh(new THREE.ExtrudeGeometry(jaw, { depth: 7, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 2 }), steel), 0, 0, -3.5));
      o.add(put(new THREE.Mesh(new THREE.CylinderGeometry(5, 5.6, 150, 20), red), s * 13, -80, 0, 0, 0, s * 0.10), put(new THREE.Mesh(new THREE.CapsuleGeometry(7.4, 62, 6, 20), grip), s * 23, -176, 0, 0, 0, s * 0.10));
    }
    return o;
  } },
  // ---- what can be read
  taca: { kind: 'coisa', model: 'props/taca', pose: [18, 10] }, taca_falsa: { kind: 'coisa', model: 'props/taca', pose: [18, 10] },
  telemovel: { kind: 'papel', model: 'props/telemovel', pose: [24, 58] }, manifesto: { kind: 'papel', model: 'props/folder', pose: [20, 62] }, ordem: { kind: 'papel', model: 'props/folder', pose: [20, 62] }, livro: { kind: 'papel', model: 'props/ledger', pose: [24, 56] },
  gravacao: { kind: 'papel', back: true, pose: [-18, 10], make: () => slab(24, 32, 1.6, 2.1, (g, w, h) => { g.fillStyle = '#17191c'; g.fillRect(0, 0, w, h); g.fillStyle = '#b5301f'; g.fillRect(2, 3, w - 4, 8); say(g, 'CÂMARA 03', w / 2, 7.2, 3.3, SANS, '#fff', 800); say(g, '64', w / 2 - 1.5, 19, 9, SANS, '#fff', 800); say(g, 'GB', w / 2 + 6.5, 21, 3, SANS, '#cfd4d2', 700); }, (g, w, h) => { g.fillStyle = '#1b1d20'; g.fillRect(0, 0, w, h); g.fillStyle = '#d3a640'; for (let i = 0; i < 8; i++) g.fillRect(2.4 + i * 2.5, 1.5, 1.7, 6.5); say(g, 'escritório, 06:15', w / 2, 21, 2.7, HAND, '#e8e2cf', 500, -0.08); }, '#17191c', 0.4) },
  bilhete: { kind: 'papel', pose: [-14, 8], make: () => sheet(96, 72, (g, w, h) => { worn(g, w, h, '#f0e8d0', 1.3); g.strokeStyle = '#9fb7cf66'; g.lineWidth = 0.35; for (let y = 14; y < h; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } say(g, 'Alda,', 24, 19, 10, HAND, '#22356e', 500, -0.05); say(g, 'este não parte copos.', w / 2, 37, 9, HAND, '#22356e', 500, -0.04); say(g, 'G.', 76, 57, 13, HAND, '#22356e', 500, -0.1); }, plain('#ece3c8')) },
  guia: { kind: 'papel', pose: [-12, 6], make: () => sheet(110, 150, (g, w, h) => { worn(g, w, h, '#f4efe0'); say(g, 'GUIA DE ENTREGA', w / 2, 16, 9.5, SANS, '#1b1a17', 800); g.strokeStyle = '#3c382f'; g.lineWidth = 0.45; g.strokeRect(9, 26, w - 18, 82); for (let y = 40; y < 108; y += 13.6) { g.beginPath(); g.moveTo(9, y); g.lineTo(w - 9, y); g.stroke(); } say(g, 'quantidade', 26, 33, 4.6, SANS, '#6a6456', 600); say(g, 'o quê', 68, 33, 4.6, SANS, '#6a6456', 600); say(g, '4', 24, 47.500, 10, HAND, '#22356e', 500); say(g, 'caixas, cozinha', 66, 47.500, 8.500, HAND, '#22356e', 500, -0.02); say(g, 'Sr. Sarmento', 62, 61.500, 9, HAND, '#22356e', 500, -0.02); say(g, 'Entregar em mão.', 56, 75, 8.500, HAND, '#22356e', 500, -0.02); scrawl(g, 16, 128, 34); stamp(g, 82, 127, 14, 'ARMINDO', 'TRANSPORTES', '#1f5d3a'); }, plain('#efe9d8')) },
  guia_filme: { kind: 'papel', pose: [-12, 6], make: () => sheet(110, 150, (g, w, h) => { worn(g, w, h, '#f4efe0'); say(g, 'GUIA DE ENTREGA', w / 2, 16, 9.5, SANS, '#1b1a17', 800); g.strokeStyle = '#3c382f'; g.lineWidth = 0.45; for (let y = 34; y < 100; y += 13) { g.beginPath(); g.moveTo(9, y); g.lineTo(w - 9, y); g.stroke(); } say(g, '6 latas de bobinas', w / 2, 42, 7.5, HAND, '#22356e', 500); say(g, 'cartuchos de cena', w / 2, 55, 7.5, HAND, '#22356e', 500); say(g, 'Destino: estúdio', w / 2, 68, 7.5, HAND, '#22356e', 500); say(g, 'Condutor: A. Quiala', w / 2, 81, 7.5, HAND, '#22356e', 500); stamp(g, 82, 120, 17, 'VISTO', 'cancela'); scrawl(g, 16, 124, 40); }, plain('#efe9d8')) },
  envelope: { kind: 'papel', back: true, pose: [-14, 8], make: () => group(slab(162, 100, 3, 11, (g, w, h) => { worn(g, w, h, '#cfa565', 1.4); say(g, 'Para o fim do filme', w / 2, h / 2, 13, HAND, '#4a4a4c', 500, -0.05); }, (g, w, h) => { worn(g, w, h, '#c99d5b', 1.4); g.strokeStyle = '#8a6631'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.56); g.lineTo(w, 0); g.stroke(); say(g, '20 × 3', w / 2, h * 0.8, 10, HAND, '#4a4a4c', 500); }, '#c59a5a', 0.92), ...[0, 1, 2].map((i) => put(slab(140, 66, 1, 2.4, (g, w, h) => { worn(g, w, h, i % 2 ? '#7aa58e' : '#c9907a'); g.strokeStyle = '#ffffffa0'; g.lineWidth = 1.2; g.strokeRect(4, 4, w - 8, h - 8); say(g, ['1000', '500', '2000'][i], w / 2, h / 2, 20, SERIF, '#ffffffd0', 700); }, plain('#b9c9b9'), '#d8d3c0', 0.9), i * 7 - 7, 32 + i * 4, -2.6 + i * 2.6, 0, 0, (i - 1) * 0.05))) },
  // ---- everything else
  escutas: { kind: 'coisa', model: 'props/escutas', pose: [14, 10] }, veneno: { kind: 'coisa', model: 'props/vial', pose: [24, 10] }, cigarros: { kind: 'coisa', model: 'props/cigarros', pose: [22, 8], back: true }, vinho: { kind: 'coisa', model: 'props/vinho', pose: [8, 4] }, comida: { kind: 'coisa', model: 'props/merenda', pose: [18, 42] }, camisa: { kind: 'roupa', model: 'props/camisa', pose: [16, 6] },
  raizes: { kind: 'coisa', model: 'props/raizes', pose: [20, 14] }, remedio: { kind: 'coisa', model: 'props/remedio', pose: [12, 14] }, gasolina: { kind: 'coisa', model: 'props/jerrican', pose: [26, 10] }, medalha: { kind: 'coisa', model: 'props/medalha', pose: [14, 4], back: true }, carga: { kind: 'coisa', model: 'props/carga', pose: [18, 12] }, mala: { kind: 'coisa', model: 'props/mala', pose: [26, 10] }, mala_chao: { kind: 'coisa', model: 'props/mala', pose: [26, 10] }, relogio: { kind: 'coisa', model: 'props/relogio_bolso', pose: [10, 4], back: true },
  disco: { kind: 'coisa', back: true, pose: [-22, 8], make: (s) => group(slab(150, 150, 1.5, 2.4, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#132047'); a.addColorStop(0.55, '#7b2c5e'); a.addColorStop(1, '#f08a3c'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w / 2, 84, 26, 0, 7); g.fill(); g.fillStyle = '#0b1026'; g.fillRect(0, 96, w, 54); g.fillStyle = '#ffd98a55'; for (let i = 0; i < 6; i++) g.fillRect(w / 2 - 24 + i * 2, 99 + i * 6, 48 - i * 4, 2); say(g, 'DJ FERNANDO', w / 2, 22, 15.5, SANS, '#fff', 800); say(g, 'Noites da Ilha', w / 2, 38, 9.5, SERIF, '#ffe2b0', 600); }, (g, w, h) => { worn(g, w, h, '#e9e0c9', 1.3); say(g, 'Lado B', w / 2, 24, 9, SANS, '#6a5a3c', 700); ['Areal', 'Farol velho', TRACKS[Number(s.vez) || 0]].forEach((t, i) => { say(g, `${i + 1}. ${t}`, w / 2, 56 + i * 18, 10.5, HAND, '#26262b', 600, -0.03); }); say(g, 'a dele', w / 2 + 34, 107, 8, HAND, '#a3281c', 500, -0.16); }, '#d8cfb8', 0.55), put(lathe([[0, -0.5], [68, -0.5], [68.6, 0], [68, 0.5], [0, 0.5]], mat({ color: '#0b0b0d', roughness: 0.22, metalness: 0.2 }), 96), 42, 0, 0, Math.PI / 2), put(lathe([[0, -0.7], [22, -0.7], [22, 0.7], [0, 0.7]], mat({ color: '#f0a23c', roughness: 0.6 })), 42, 0, 0, Math.PI / 2)) },
  pena: { kind: 'coisa', back: true, pose: [24, 22], make: () => { const t = paint(120, 14, (g, w, h) => { g.fillStyle = '#c3c6c8'; g.fillRect(0, 0, w, h); say(g, 'PAPAGAIO 1 · CENA FINAL', w / 2, h / 2 + 0.4, 7, SANS, '#2a2c2e', 800); }), o = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 64, 1, true), mat({ map: t, metalness: 0.75, roughness: 0.34, side: THREE.DoubleSide })); return group(o, put(new THREE.Mesh(new THREE.TorusGeometry(9, 0.55, 10, 64), metal('#d5d8da', 0.25)), 0, 4, 0, Math.PI / 2), put(new THREE.Mesh(new THREE.TorusGeometry(9, 0.55, 10, 64), metal('#d5d8da', 0.25)), 0, -4, 0, Math.PI / 2)); } },
};
/** Who wears the same: the clothes are shown on a dummy that has his figure. */
export const WORN: Record<string, string> = {
  'baia.limpeza': 'limpeza', 'baia.tecnico': 'tecnico', 'baia.convidado': 'henrique', 'baia.fato': 'mala1',
  // `:branco` is the same body, dressed in white from the neck down
  'mussulo.convidado': 'palanca:branco', 'mussulo.empregado': 'empregado',
  'maianga.mecanico': 'eletricista', 'maianga.comparsa': 'capanga',
  'saopaulo.carregador': 'carregador', 'saopaulo.candimba': 'capanga',
  'rangel.eletricista': 'eletricista', 'rangel.padeiro': 'palanca:branco', 'rangel.fundicao': 'operario',
  'luanda.festa': 'convidado', 'luanda.empregado': 'empregado', 'luanda.seguranca': 'seguranca',
  'benguela.rua': 'palanca', 'benguela.estivador': 'estivador', 'benguela.portuario': 'portuario', 'benguela.marinheiro': 'marinheiro',
  'huila.campo': 'palanca', 'huila.pessoal': 'operario2', 'huila.guarda': 'guarda1', 'huila.cantoneiro': 'cantoneiro',
  'maiombe.mato': 'palanca', 'maiombe.trabalhador': 'operario', 'maiombe.guarda': 'guarda2', 'maiombe.motorista': 'estivador2',
};
