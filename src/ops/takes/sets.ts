import * as THREE from 'three';
import type { Stage } from '../cinema';

/** Pieces of scenery that several stories use. */
type Wall = 'barro' | 'madeira' | 'parede';
/** A floor and three walls, open towards the camera (+z). */
export function room(s: Stage, o: { w?: number; d?: number; h?: number; wall?: Wall; tint?: string; ground?: Wall; floor?: string } = {}) {
  const { w = 5, d = 4, h = 2.7, wall = 'madeira', tint = '#9c8672', ground = 'madeira', floor = '#7c6654' } = o;
  s.slab(w, 0.1, d + 2, ground, 0, -0.045, 1, 0, floor, 0.8);
  s.slab(w, h, 0.1, wall, 0, h / 2, -d / 2, 0, tint, 0.7);
  s.slab(0.1, h, d + 1, wall, -w / 2, h / 2, 0.5, 0, tint, 0.7);
  s.slab(0.1, h, d + 1, wall, w / 2, h / 2, 0.5, 0, tint, 0.7);
}
export function table(s: Stage, x: number, z: number, w = 1.4, d = 0.75, h = 0.76, turn = 0, tint = '#b08a66') {
  s.slab(w, 0.045, d, 'madeira', x, h - 0.022, z, turn, tint);
  const a = (turn * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = i * (w / 2 - 0.06), v = j * (d / 2 - 0.06); s.slab(0.06, h - 0.045, 0.06, 'madeira', x + c * u + n * v, (h - 0.045) / 2, z + c * v - n * u, turn, tint); }
}
/** Something to sit on: the hips of whoever sits come to 0.53 m. */
export const seat = (s: Stage, x: number, z: number, w = 0.44, turn = 0) => { s.slab(w, 0.05, 0.38, 'madeira', x, 0.42, z, turn, '#8a6c50'); s.slab(w * 0.8, 0.40, 0.06, 'madeira', x, 0.2, z, turn, '#8a6c50'); };

/** An old film: a man with a hat who runs after a balloon, between hills and telegraph poles. 320 by 180. */
export function movie(g: CanvasRenderingContext2D, t: number) {
  const k = g.canvas.width / 320, f = Math.floor(t * 18), r = (n: number) => { const x = Math.sin(f * 12.9 + n * 78.2) * 43758.5; return x - Math.floor(x); };
  g.save();
  g.scale(k, k);
  g.translate(0, (r(1) - 0.5) * 1.6);
  const b = 0.88 + 0.12 * r(2), v = (x: number) => { const q = Math.round(255 * Math.min(1, x * b)); return `rgb(${q},${q},${Math.round(q * 0.97)})`; };
  const s = g.createLinearGradient(0, 0, 0, 180);
  s.addColorStop(0, v(0.62)); s.addColorStop(0.75, v(1)); s.addColorStop(1, v(0.9));
  g.fillStyle = s; g.fillRect(0, -4, 320, 188);
  g.fillStyle = v(1); g.beginPath(); g.arc(250, 44, 17, 0, 7); g.fill();
  for (const [y, a, sp, c] of [[112, 16, 9, 0.70], [126, 12, 22, 0.52]]) { g.fillStyle = v(c); g.beginPath(); g.moveTo(0, 180); for (let x = 0; x <= 320; x += 8) g.lineTo(x, y - a * Math.sin((x + t * sp) * 0.021) - a * 0.5 * Math.sin((x + t * sp) * 0.047 + 1)); g.lineTo(320, 180); g.fill(); }
  g.fillStyle = v(0.30); g.fillRect(0, 146, 320, 40);
  g.strokeStyle = v(0.22); g.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { const x = 320 - ((t * 62 + i * 104) % 416) + 40; g.beginPath(); g.moveTo(x, 148); g.lineTo(x, 74); g.moveTo(x - 13, 82); g.lineTo(x + 13, 82); g.stroke(); }
  // the balloon that he never catches
  const bx = 212 + 9 * Math.sin(t * 0.9), by = 70 + 6 * Math.sin(t * 1.7);
  g.fillStyle = v(0.16); g.beginPath(); g.ellipse(bx, by, 11, 14, 0, 0, 7); g.fill(); g.lineWidth = 0.9; g.beginPath(); g.moveTo(bx, by + 14); g.quadraticCurveTo(bx - 7, by + 30, bx - 2 + 3 * Math.sin(t * 5), by + 44); g.stroke();
  // and the man
  const p = t * 9.4, x = 128 + 6 * Math.sin(t * 0.7), y = 116 - Math.abs(Math.sin(p)) * 4;
  g.strokeStyle = g.fillStyle = v(0.05); g.lineCap = 'round'; g.lineWidth = 6.4;
  const limb = (x0: number, y0: number, a: number, c: number, l: number, w: number) => { g.lineWidth = w; const x1 = x0 + Math.sin(a) * l, y1 = y0 + Math.cos(a) * l; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + Math.sin(a + c) * l, y1 + Math.cos(a + c) * l); g.stroke(); };
  for (const q of [0, Math.PI]) { limb(x, y + 8, Math.sin(p + q) * 0.85, -0.35 - 0.75 * Math.max(0, Math.cos(p + q)), 15, 5.6); limb(x + 4, y - 14, Math.sin(p + q + Math.PI) * 0.9 + 0.2, 1.1, 10, 4); }
  g.lineWidth = 11; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 5, y - 13); g.stroke();
  g.beginPath(); g.arc(x + 9, y - 25, 6.6, 0, 7); g.fill(); g.fillRect(x + 1, y - 32, 18, 2.6); g.fillRect(x + 4, y - 41, 11, 9);
  // scratches, dust and dark corners
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.7;
  for (let i = 0; i < 3; i++) if (r(10 + i) < 0.5) { const q = r(20 + i) * 320; g.beginPath(); g.moveTo(q, 0); g.lineTo(q + 2, 180); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 7; i++) g.fillRect(r(30 + i) * 320, r(40 + i) * 180, 1 + r(50 + i) * 2, 1.4);
  const c = g.createRadialGradient(160, 90, 70, 160, 90, 200); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = c; g.fillRect(0, -4, 320, 188);
  g.restore();
}
/** Light that can be seen on its way through the dust. */
export function ray(s: Stage, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, hex: number, k: number) {
  const l = a.distanceTo(b), g = new THREE.CylinderGeometry(r1, r0, l, 24, 1, true).translate(0, l / 2, 0).rotateX(Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(hex).multiplyScalar(k) } },
    vertexShader: 'varying float a; void main(){ vec4 w = modelMatrix * vec4( position, 1. ); vec3 n = normalize( mat3( modelMatrix ) * normal ); a = pow( abs( dot( n, normalize( cameraPosition - w.xyz ) ) ), 1.6 ) * ( 1. - .72 * uv.y ); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4( c * a, 1. ); }',
  }), o = new THREE.Mesh(g, m);
  o.position.copy(a);
  o.lookAt(b);
  o.renderOrder = 11;
  s.group.add(o);
  return m;
}
/** Takes the gold off: a copy that has not been painted yet. */
export function bare(o: THREE.Object3D, hex = 0x8a5a34) { const m = (o.getObjectByProperty('isMesh', true) as THREE.Mesh).material as THREE.MeshStandardMaterial; m.color.setHex(hex); m.metalness = 0; m.roughness = 1; return o; }
/** Handwriting on a sheet of paper. */
export function written(lines: string[], o: { struck?: number; ink?: string; head?: string; size?: number } = {}) {
  return (g: CanvasRenderingContext2D) => {
    const W = g.canvas.width, H = g.canvas.height, z = (o.size ?? 0.085) * W;
    g.fillStyle = '#e9dfc4'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(110,84,44,${Math.random() * 0.05})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * W * 0.03, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,96,140,.28)'; g.lineWidth = W / 500;
    for (let y = H * 0.16; y < H; y += z * 1.75) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = o.ink ?? '#1a2238';
    if (o.head) { g.font = `700 ${z * 0.72}px Georgia, serif`; g.fillText(o.head, W * 0.08, H * 0.105); }
    g.font = `italic 600 ${z}px 'Segoe Script', 'Bradley Hand', 'Comic Sans MS', cursive`;
    lines.forEach((l, i) => { const y = H * 0.16 + z * 1.75 * (i + 1) - z * 0.35; g.fillText(l, W * 0.08, y); if (i < (o.struck ?? 0)) { g.strokeStyle = '#a01818'; g.lineWidth = z * 0.12; g.beginPath(); g.moveTo(W * 0.06, y - z * 0.28); g.lineTo(W * 0.10 + g.measureText(l).width, y - z * 0.40); g.stroke(); } });
  };
}
