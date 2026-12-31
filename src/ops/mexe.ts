import * as THREE from 'three';
import type { Level } from './level';
import type { Hud } from './hud';
import type { Player } from './player';
import type { Sound } from './sound';
import type { Action, Mission } from './mission';

/** Small things of the street that answer when one touches them: parked cars that cry out, doors to knock at, a cool box with something cold, a wireless, a tap, a ball. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BALLS: Record<string, [number, number]> = { maianga: [4, 5], saopaulo: [-2, 4], rangel: [2, 1], baia: [12, -4], mussulo: [-16, 30], ilha: [6, 20], porto: [30, 20], leba: [299, 3.5], maiombe: [24, -62] };
/** Cars there belong to the story. */
const QUIET = ['leba', 'maiombe'];
const COLD = 300, R = 0.115;
const REPLIES = ['Ninguém responde.', 'Lá dentro alguém diz: já vai! Mas ninguém abre.', 'Uma senhora pergunta quem é. Não abre a estranhos.', 'Ouves uma cadeira a arrastar. Depois, silêncio.', 'Um cão ladra do outro lado da porta.', 'Lá dentro baixaram a televisão. Ninguém abre.'];

export interface MexeWorld { level: Level; snd: Sound; hud: Hud; player: Player; night: boolean; light(p: THREE.Vector3): THREE.Color; noise(p: THREE.Vector3, r: number, loud: boolean): void }
export class Mexe {
  readonly group = new THREE.Group();
  private w: MexeWorld;
  private cars: { p: THREE.Vector3; r: number; long: number; wide: number; t: number; rest: number; next: number }[] = [];
  private doors: { p: THREE.Vector3; n: number; rest: number }[] = [];
  private radios: { p: THREE.Vector3; on: boolean }[] = [];
  private bikes: { p: THREE.Vector3; rest: number }[] = []; private stalls: { p: THREE.Vector3; what: string }[] = [];
  private boxes: THREE.Vector3[] = []; private taps: THREE.Vector3[] = [];
  private flash: THREE.Points;
  private ball: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; v: THREE.Vector3; still: number } | null = null;
  private later: { t: number; run: () => void }[] = [];
  constructor(map: string, w: MexeWorld) {
    this.w = w; const d = w.level.data;
    for (const q of d.props as unknown as { m: string; p: [number, number, number]; r: number }[]) {
      const p = V(...q.p);
      if ((q.m === 'jipe' || q.m === 'candongueiro' || q.m === 'turismo') && !QUIET.includes(map)) this.cars.push({ p, r: q.r, long: 2.1, wide: 0.85, t: 0, rest: 0, next: 0 });
      else if (q.m === 'geleira' && map !== 'maiombe') this.boxes.push(p.setY(p.y + 0.3));
      else if (q.m === 'radio' && !d.music && map !== 'leba') this.radios.push({ p, on: false });
    }
    for (const q of d.props as unknown as { m: string; p: [number, number, number] }[]) if (q.m === 'mota' && !w.level.outside(q.p[0], q.p[2])) this.bikes.push({ p: V(...q.p), rest: 0 });
    for (const [x, y, z, what] of d.bancas ?? []) if (what !== 'pano') this.stalls.push({ p: V(x, y, z), what });
    for (const s of d.sources ?? []) if (s.kind === 'agua') this.taps.push(V(...s.at));
    for (const [x, y, z] of d.batentes ?? []) if (!w.level.outside(x, z)) this.doors.push({ p: V(x, y, z), n: 0, rest: 0 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
    this.flash = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.9, map: glow(), color: new THREE.Color(6, 2.4, 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.flash.visible = false; this.flash.frustumCulled = false; this.group.add(this.flash);
    const at = BALLS[map], free = at && this.free(at);
    if (free) { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), new THREE.MeshBasicMaterial({ map: leather() })); m.position.set(free[0], w.level.ground(...free) + R, free[1]); this.group.add(m); this.ball = { m, v: V(), still: 1 }; this.shade(); }
  }
  private free([x, z]: [number, number]): [number, number] | null { for (let r = 0; r < 9; r += 0.8) for (let a = 0; a < 6.2; a += 0.7) { const q: [number, number] = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (!this.w.level.blocked(q[0], q[1], 0.7) && !this.w.level.outside(...q)) return q; } return null; }
  private shade() { const b = this.ball!; b.m.material.color.copy(this.w.light(b.m.position.clone().setY(b.m.position.y + 0.3))); }
  /** Where he stands beside the car: the nearest point of its side. */
  private side(c: { p: THREE.Vector3; r: number; long: number; wide: number }) { const e = this.w.player.pos, dx = e.x - c.p.x, dz = e.z - c.p.z, s = Math.sin(c.r), k = Math.cos(c.r), z = Math.max(-c.long, Math.min(c.long, dx * s + dz * k)), x = Math.max(-c.wide, Math.min(c.wide, dx * k - dz * s)); return V(c.p.x + x * k + z * s, c.p.y + 0.9, c.p.z - x * s + z * k); }
  actions(m: Mission): Action[] {
    const { player: P, snd, hud } = this.w, out: Action[] = [], near = (p: THREE.Vector3, r: number) => Math.abs(p.y - P.pos.y) < 2 && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < r;
    if (P.seat) return out;
    for (const c of this.cars) if (c.rest <= 0 && c.t <= 0 && near(c.p, 4)) { const at = this.side(c); if (near(at, 1.15)) out.push({ key: 'V', label: 'Abanar o carro: dispara o alarme', at, reach: 1.2, hold: 0.6, last: true, plain: true, run: () => { snd.thud(at); c.t = 13; c.next = 0; } }); }
    for (const d of this.doors) if (d.rest <= 0 && near(d.p, 1.3)) out.push({ key: 'V', label: 'Bater à porta', at: d.p, reach: 1.4, last: true, plain: true, run: () => { d.rest = 7; snd.knock(d.p); this.w.noise(d.p, 11, false); const k = Math.abs(Math.round(d.p.x * 7 + d.p.z * 13)) % REPLIES.length, n = d.n++; this.later.push({ t: 1.5, run: () => hud.note(n > 1 ? 'Já bateste que chegue. Aqui ninguém te abre.' : REPLIES[(k + n) % REPLIES.length], 3.5) }); } });
    for (const b of this.bikes) if (b.rest <= 0 && near(b.p, 1.5)) out.push({ key: 'V', label: 'Buzinar na mota: chama a atenção', at: b.p, reach: 1.6, last: true, plain: true, run: () => { b.rest = 6; snd.horn(b.p, false); this.w.noise(b.p, 16, false); } });
    for (const s of this.stalls) if (near(s.p, 1.9)) { const food = s.what === 'fruta', cost = food ? 200 : COLD; out.push({ key: 'V', label: `${food ? 'Comprar uma manga madura' : 'Beber qualquer coisa fresca'} · ${cost} Kz`, at: s.p, reach: 2, hold: 0.5, last: true, plain: true, run: () => { if (P.hp >= 100) { hud.note(food ? 'Não tens fome. Estás em forma.' : 'Não tens sede. Estás em forma.', 3); return; } if (!m.story.pay(cost)) { hud.note('Não tens dinheiro que chegue.', 3); return; } snd.click(0, 900, 0.8); P.hp = Math.min(100, P.hp + (food ? 30 : 25)); hud.note(food ? 'Doce como mel. Já te sentes melhor.' : 'Bem gelada. Já te sentes melhor.', 3); } }); }
    for (const b of this.boxes) if (near(b, 1.5)) out.push({ key: 'V', label: `Beber uma gasosa fresca · ${COLD} Kz`, at: b, reach: 1.6, hold: 0.5, last: true, plain: true, run: () => { if (P.hp >= 100) { hud.note('Não tens sede. Estás em forma.', 3); return; } if (!m.story.pay(COLD)) { hud.note('Não tens dinheiro que chegue.', 3); return; } P.hp = Math.min(100, P.hp + 40); snd.pop(b); hud.note('Bem fresca. Já te sentes melhor.', 3); } });
    for (const t of this.taps) if (near(t, 1.7)) out.push({ key: 'V', label: 'Beber água', at: t, reach: 1.8, hold: 0.8, last: true, plain: true, run: () => { snd.splash(t); P.hp = Math.min(100, P.hp + 15); hud.note('Água fresca. Sabe bem com este calor.', 3); } });
    for (const r of this.radios) if (near(r.p, 1.7)) out.push({ key: 'V', label: r.on ? 'Desligar o rádio' : 'Ligar o rádio', at: r.p, reach: 1.8, last: true, plain: true, run: () => { r.on = !r.on; snd.click(0, 1700, 0.8); snd.music(r.on ? [r.p.x, r.p.y, r.p.z] : null, 0.55); if (r.on) this.w.noise(r.p, 9, false); } });
    return out;
  }
  update(dt: number) {
    const { snd, player: P, level } = this.w;
    for (const l of this.later) l.t -= dt;
    this.later = this.later.filter((l) => l.t > 0 || (l.run(), false));
    for (const d of this.doors) d.rest -= dt;
    for (const b of this.bikes) b.rest -= dt;
    let lit = false;
    for (const c of this.cars) {
      c.rest -= dt;
      if (c.t <= 0) continue;
      if ((c.t -= dt) <= 0) { c.rest = 45; continue; }
      if ((c.next -= dt) <= 0) { c.next = 1.9; snd.alarm(V(c.p.x, c.p.y + 1, c.p.z)); this.w.noise(c.p, 24, false); }
      if (c.t % 0.7 < 0.38) { lit = true; const a = this.flash.geometry.attributes.position as THREE.BufferAttribute, s = Math.sin(c.r), k = Math.cos(c.r); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j], n) => a.setXYZ(n, c.p.x + i * 0.72 * k + j * 2.12 * s, c.p.y + 0.72, c.p.z - i * 0.72 * s + j * 2.12 * k)); a.needsUpdate = true; }
    }
    this.flash.visible = lit;
    const b = this.ball;
    if (!b) return;
    const p = b.m.position, to = V(p.x - P.pos.x, 0, p.z - P.pos.z), l = to.length();
    if (l < 0.42 && Math.abs(p.y - R - P.pos.y) < 0.6 && P.hp > 0) {
      const v = Math.hypot(P.vel.x, P.vel.z); to.divideScalar(l || 1);
      if (v > 0.4) { b.v.x = to.x * (v * 1.35 + 1) + P.vel.x * 0.3; b.v.z = to.z * (v * 1.35 + 1) + P.vel.z * 0.3; b.v.y = v > 3.6 ? 2.6 : 0.4; b.still = 0; snd.thud(p); }
    }
    if (b.still > 0.6) return;
    dt = Math.min(dt, 0.05); b.v.y -= 9.8 * dt;
    const go = V(b.v.x, 0, b.v.z), s = go.length();
    if (s > 0.01) {
      go.divideScalar(s); const hit = level.raycast(p, go, s * dt + R);
      if (hit) { const k = b.v.x * hit.n.x + b.v.z * hit.n.z; if (k < 0) { b.v.x -= 1.6 * k * hit.n.x; b.v.z -= 1.6 * k * hit.n.z; if (s > 2) snd.thud(p); } }
      else { const x = p.x + b.v.x * dt, z = p.z + b.v.z * dt; if (level.outside(x, z)) { b.v.x *= -0.5; b.v.z *= -0.5; } else { p.x = x; p.z = z; b.m.rotateOnWorldAxis(V(go.z, 0, -go.x), (s * dt) / R); } }
    }
    p.y += b.v.y * dt; const y = level.ground(p.x, p.z) + R;
    if (p.y < y) { p.y = y; if (b.v.y < -1.2) { b.v.y *= -0.52; snd.thud(p); } else b.v.y = 0; const f = Math.exp(-1.1 * dt); b.v.x *= f; b.v.z *= f; if (s < 0.12) { b.still += dt; b.v.x = b.v.z = 0; } }
    this.shade();
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial; q.map?.dispose(); q.dispose(); } }); this.group.removeFromParent(); }
}
function glow() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!, f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(0.3, '#999'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
/** The old pattern of black and white patches, a little dusty. */
function leather() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!, img = g.createImageData(256, 128), t = (1 + Math.sqrt(5)) / 2, ico: THREE.Vector3[] = [], face: THREE.Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-t, t]) ico.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  const i = 1 / t; for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) face.push(V(a, b, d).normalize()); face.push(V(0, a * i, b * t).normalize(), V(a * i, b * t, 0).normalize(), V(a * t, 0, b * i).normalize()); }
  const v = V();
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const th = (y / 127) * Math.PI, ph = (x / 256) * Math.PI * 2; v.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); let p = 0, h = 0, h2 = 0; for (const q of ico) p = Math.max(p, v.dot(q)); for (const q of face) { const d = v.dot(q); if (d > h) { h2 = h; h = d; } else if (d > h2) h2 = d; } const k = p > 0.944 ? 26 : p > 0.934 || h - h2 < 0.012 ? 92 : 214, n = Math.random() * 14, o = (y * 256 + x) * 4; img.data[o] = k - n; img.data[o + 1] = k - n - 4; img.data[o + 2] = k - n - 14; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q;
}
