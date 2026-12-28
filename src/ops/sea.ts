import * as THREE from 'three';
import type { Pedals } from './drive';
import type { Guard } from './guard';
import type { Mark } from './hud';
import type { Action, Local, Mission, Stage } from './mission';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A crossing: where the boat lies, which buoys show the way, and where one ties up again. */
export interface SailDef {
  start: [number, number, number]; pier: [number, number, number];
  buoys: [number, number][]; end: [number, number]; land: [number, number, number];
  walls: [number, number, number][];
  /** The part of the sea one stays in. */
  box: [number, number, number, number];
  /** Where a boat that draws little gets across the sand and a launch does not; and where one ties up on the way back. */
  bar?: [number, number]; home?: [number, number];
}
const EYE = V(0.30, 1.86, -2.05), TOP = 8.6;

export class Sail implements Local {
  /** Tied up, at the tiller, or done with. */
  state: 'tied' | 'helm' | 'landed' = 'tied';
  readonly group = new THREE.Group();
  readonly visible = null;
  pos = V(); yaw = 0; v = 0; next = 0;
  private steer = 0; private t = 0;
  private buoys: { o: THREE.Group; lamp: THREE.Mesh }[] = []; private wake: THREE.Mesh; private trail: { x: number; z: number; a: number; w: number }[] = [];
  private ground = 0;
  /** Light on the water where the boat has to lie, with a lamp at each corner. */
  private berth = new THREE.Group();
  /** On the way back, with somebody aboard and a launch behind. */
  private back = false; private way: [number, number][] = [];
  private foe: { o: THREE.Object3D; pos: THREE.Vector3; yaw: number; v: number; aground: number; wait: number; hits: number; near: number } | null = null;
  /** The launch, if there is one in this place. */
  launch: (() => THREE.Object3D) | null = null;
  private d: SailDef; private m: Mission; private s: Stage; private boat: THREE.Object3D; private motor: THREE.Object3D; private pedals: () => Pedals; private water: number; private hard: boolean;
  constructor(d: SailDef, m: Mission, s: Stage, boat: THREE.Object3D, motor: THREE.Object3D, pedals: () => Pedals, hard: boolean) {
    this.hard = hard;
    this.d = d; this.way = d.buoys; this.m = m; this.s = s; this.boat = boat; this.motor = motor; this.pedals = pedals; this.water = (s.level as unknown as { data: { water?: number } }).data.water ?? 0;
    this.group.add(boat, motor);
    for (const [i, [x, z]] of d.buoys.entries()) {
      const o = new THREE.Group(), body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 12).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x0c2415 : 0x330c08 })), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      o.add(body, lamp); o.position.set(x, this.water, z); this.group.add(o); this.buoys.push({ o, lamp });
    }
    const n = 26, g = new THREE.BufferGeometry(), ix: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8), 4));
    for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    this.wake = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.wake.frustumCulled = false; this.group.add(this.wake);
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.10, 0.85, 0.42), transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide }), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 4.2, 1.6) });
    this.berth.add(new THREE.Mesh(new THREE.PlaneGeometry(3.0, 7.4).rotateX(-Math.PI / 2), glow), ...[[-1.5, -3.7], [1.5, -3.7], [-1.5, 3.7], [1.5, 3.7]].map(([x, z]) => new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).translate(x, 0.24, z), lamp))); this.berth.visible = false; this.group.add(this.berth);
    this.reset();
  }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && this.group.children.includes(q)) q.geometry.dispose(); }); }
  private reset() { const [x, z, a] = this.d.start; this.pos.set(x, this.water, z); this.yaw = a; this.v = 0; this.next = 0; this.trail.length = 0; this.state = 'tied'; this.place(0); }
  cover(_g: Guard, _d: number) { return this.state === 'helm' ? 0 : null; }
  /** Water that has come over the bow. */
  spray = 0; private gust = 2.5;
  get moving() { return this.state === 'helm'; }
  get panel() { return `BARCO  ${Math.round(Math.abs(this.v) * 1.94)} nós\n${this.next < this.way.length ? this.sand ? 'FOGE PELA AREIA' : `BOIA ${this.next + 1} DE ${this.way.length}` : `ENCOSTAR A ${Math.round(this.far)} m`}`; }
  /** Where this crossing ends, what that is called, and how far it still is. */
  private get quay(): [number, number] { return this.back ? this.d.home ?? this.d.end : this.d.end; }
  private get shore() { return this.back ? 'Embarcadouro da Ilha' : 'Pontão do Mussulo'; }
  private get far() { const [x, z] = this.quay; return Math.hypot(this.pos.x - x, this.pos.z - z); }
  /** Where a launch that follows runs aground, for as long as one does follow. */
  private get sand() { return this.back && this.d.bar && this.foe && this.foe.hits < 2 && this.pos.z > this.d.bar[1] ? this.d.bar : null; }
  get now() {
    if (this.sand) return 'Foge por cima da coroa de areia: a lancha deles encalha';
    if (this.next < this.way.length) return `Vai à boia ${this.next + 1} de ${this.way.length}, a que pisca`;
    return this.far > 11 ? `Encosta entre as luzes verdes: ${this.shore}` : Math.abs(this.v) > 5 ? 'Abranda, para encostares' : 'Atraca, e sai do barco';
  }
  save(): Record<string, number> { return { chegou: this.state === 'landed' || this.back ? 1 : 0 }; }
  load(k: Record<string, number>) { if (k.chegou) this.moor(); }
  /** Where the boat waits for the way back. */
  moor() { const [x, z] = this.d.end; this.pos.set(x, this.water, z); this.yaw = Math.PI / 2; this.v = 0; this.state = 'landed'; this.next = this.d.buoys.length; this.place(0); }
  place(id: number | string): THREE.Vector3 | null {
    if (typeof id === 'string') return id === 'barco' ? this.pos.clone() : null;
    const b = this.t, y = this.water - 0.13 + 0.045 * Math.sin(b * 1.3), q = this.boat;
    q.position.set(this.pos.x, y, this.pos.z); q.rotation.set(-0.018 * this.v * 0.55 + 0.016 * Math.sin(b * 1.1), this.yaw, -this.steer * this.v * 0.018 + 0.026 * Math.sin(b * 0.9 + 1), 'YXZ'); q.updateMatrixWorld(true);
    this.motor.position.copy(V(0, 0.70, -3.02).applyMatrix4(q.matrixWorld)); this.motor.rotation.set(0, this.yaw - this.steer * 0.42, 0, 'YXZ');
    return null;
  }
  get marks(): Mark[] {
    if (this.state !== 'helm') return [];
    const b = this.way[this.next], [x, z] = this.quay, sand = this.sand, to: Mark | null = sand ? { p: V(sand[0], this.water + 1.8, sand[1]), text: 'Coroa de areia: só o teu barco passa', kind: 'task' } : b ? { p: V(b[0], this.water + 2.3, b[1]), text: `Boia ${this.next + 1}`, kind: 'task' } : null, out: Mark[] = to ? [to] : [];
    // where it all leads is in sight from the first metre
    out.push({ p: V(x, this.water + 2.6, z), text: to ? this.shore : `Encosta aqui: ${this.shore}`, kind: to ? 'thing' : 'task', icon: 'barco' });
    return out;
  }
  actions(): Action[] {
    const { d } = this, p = this.s.player;
    if (this.state === 'tied' && this.m.done.has('barco:pronto')) return [{ key: 'V', label: 'Entrar no barco', at: V(d.pier[0], p.pos.y + 0.6, d.pier[1]), reach: 3.4, hold: 0.4, plain: true, run: () => this.board() }];
    if (this.state === 'landed' && this.m.done.has('salvo') && !this.m.done.has('fugiu')) return [{ key: 'V', label: 'Largar com o Mestre', at: V(d.end[0], p.pos.y + 0.6, d.end[1]), reach: 6, hold: 0.6, plain: true, run: () => this.leave() }];
    if (this.back) return this.state === 'helm' && d.home && this.far < 11 && Math.abs(this.v) < 5 ? [{ key: 'V', label: 'Atracar', at: p.pos.clone(), reach: 9, hold: 0.4, plain: true, run: () => this.arrive() }] : [];
    if (this.state === 'helm' && this.next >= d.buoys.length && this.far < 11 && Math.abs(this.v) < 5) return [{ key: 'V', label: 'Atracar', at: p.pos.clone(), reach: 9, hold: 0.4, plain: true, run: () => this.tie() }];
    return [];
  }
  board() {
    this.state = 'helm'; this.t = 0; this.s.player.hide(true); this.s.snd.engine('start'); this.m.flag('embarcou');
    this.m.note('W acelera, S trava e anda para trás, A e D viram. Segue as boias pela ordem: fora do canal há coroas de areia. No fim encostas ao pontão do Mussulo, entre as luzes verdes.', 9);
  }
  /** Away with the old man, and nobody waves. */
  leave() {
    this.back = true; this.way = [...this.d.buoys].reverse(); this.next = 0; this.state = 'helm'; this.t = 0; this.s.player.hide(true); this.s.snd.engine('start'); this.m.flag('largou'); this.yaw = 1.9;
    const o = this.launch?.();
    if (o) { this.group.add(o); this.foe = { o, pos: V(this.d.end[0] - 34, this.water, this.d.end[1] - 6), yaw: 1.6, v: 0, aground: 0, wait: this.hard ? 4 : 7, hits: 0, near: 0 }; this.lurch(0); }
    this.m.note('O Mestre senta-se à proa. Acelera e não olhes para trás: a lancha deles já está a ligar os motores.', 7);
  }
  private arrive() { this.out(); this.state = 'landed'; this.s.snd.engine('stop'); const [x, z, a] = this.d.pier, p = this.s.player; p.pos.set(x, this.s.level.ground(x, z), z); p.yaw = a + Math.PI; if (this.foe) { this.foe.o.visible = false; this.foe = null; } this.s.hud.gauge(null); this.m.flag('fugiu'); }
  /** The launch: faster than the boat, and deeper in the water. */
  private lurch(dt: number) {
    const q = this.foe;
    if (!q) return;
    const { s } = this, dx = this.pos.x - q.pos.x, dz = this.pos.z - q.pos.z, d = Math.hypot(dx, dz), deep = this.water - s.level.ground(q.pos.x + Math.sin(q.yaw) * 2, q.pos.z + Math.cos(q.yaw) * 2);
    if ((q.wait -= dt) > 0) q.v *= 1 - Math.min(1, dt);
    else if (q.aground > 0) { q.aground -= dt; q.v = 0; if (q.aground <= 0 && q.hits < 2) { q.pos.x -= Math.sin(q.yaw) * 7; q.pos.z -= Math.cos(q.yaw) * 7; q.wait = 3; } }
    else if (q.hits < 2) {
      q.yaw += clamp(turn(Math.atan2(dx, dz) - q.yaw), -0.62 * dt, 0.62 * dt);
      q.v += ((d > 60 ? 12.5 : this.hard ? 10.1 : 9.3) - q.v) * Math.min(1, dt * 0.7);
      q.pos.x += Math.sin(q.yaw) * q.v * dt; q.pos.z += Math.cos(q.yaw) * q.v * dt;
      for (const [cx, cz, r] of this.d.walls) { const ax = q.pos.x - cx, az = q.pos.z - cz, l = Math.hypot(ax, az); if (l < r + 1.5) { q.pos.x = cx + (ax / l) * (r + 1.5); q.pos.z = cz + (az / l) * (r + 1.5); q.v *= 0.9; } }
      if (deep < 1.32 && q.v > 2) { q.hits++; q.aground = 11; q.v = 0; s.snd.crash(q.pos.clone()); this.m.flag('encalhou'); this.m.note(q.hits > 1 ? 'A lancha deles ficou de vez na areia. Já ninguém te segue.' : 'A lancha encalhou na coroa de areia! Aproveita, que eles já se estão a empurrar.', 6); }
      // alongside: they throw a rope, and it costs him dear
      q.near = d < 5.4 ? q.near + dt : Math.max(0, q.near - dt * 0.5);
      if (q.near > 1.1) { q.near = 0; q.wait = 9; this.v *= 0.15; this.m.time += 60; this.m.flag('abordado'); s.snd.thud(this.pos.clone()); this.m.note('Encostaram a lancha e atiraram uma corda. O Mestre cortou-a com a lima. Acelera!', 6); }
    }
    s.snd.passing(q.pos, q.v, true);
    if (this.state === 'helm') s.hud.gauge(q.hits > 1 ? null : q.aground > 0 ? 'A lancha está encalhada' : `Lancha a ${Math.round(d)} m`, 1 - d / 60, q.aground > 0 || d > 40 ? 'ok' : d > 18 ? 'warn' : 'bad');
    const b = this.t; q.o.position.set(q.pos.x, this.water - 0.1 + 0.05 * Math.sin(b * 1.7), q.pos.z); q.o.rotation.set(-0.012 * q.v + 0.02 * Math.sin(b * 1.4), q.yaw, 0.03 * Math.sin(b * 1.1), 'YXZ');
  }
  private tie() { this.out(); this.moor(); const [x, z, a] = this.d.land, p = this.s.player; p.pos.set(x, this.s.level.ground(x, z), z); p.yaw = a; this.m.flag('atracou'); this.s.snd.lift(); }
  private out() { this.s.snd.engine('stop'); this.s.player.seat = null; this.s.player.reach = null; }
  update(dt: number) {
    this.t += dt;
    const { d, s } = this, p = s.player;
    this.buoys.forEach((b, i) => { const on = this.way[this.next] === this.d.buoys[i] && this.moving, k = on ? (Math.sin(this.t * 6) > 0 ? 5 : 0.6) : 0.5; (b.lamp.material as THREE.MeshBasicMaterial).color.setRGB(i % 2 ? 0.2 * k : k, i % 2 ? k : 0.16 * k, 0.1 * k); b.o.rotation.set(0.10 * Math.sin(this.t * 1.1 + i), 0, 0.09 * Math.sin(this.t * 0.9 + i * 2)); b.o.position.y = this.water + 0.06 * Math.sin(this.t * 1.2 + i); });
    { const [x, z] = this.quay, on = this.state === 'helm' && (this.next >= this.way.length - 1); this.berth.visible = on; if (on) { this.berth.position.set(x, this.water + 0.05, z); ((this.berth.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.24 + 0.10 * Math.sin(this.t * 3); } }
    this.spray = Math.max(0, this.spray - dt * 0.35);
    if (this.state === 'helm' && this.v > 5 && (this.gust -= dt * (this.v / 7)) <= 0) { this.gust = 2.6 + Math.random() * 4; this.spray = 0.45 + Math.random() * 0.45; s.snd.splash(this.pos.clone().addScaledVector(V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 3)); }
    if (this.state === 'helm') {
      const k = this.pedals(), deep = this.water - s.level.ground(this.pos.x, this.pos.z), shoal = clamp((1.15 - deep) / 0.7, 0, 1);
      this.steer += (k.wheel - this.steer) * Math.min(1, dt * 4);
      this.v += ((k.gas > 0 ? 3.1 : k.gas < 0 ? -3.4 : 0) - this.v * (3.1 / TOP) - shoal * this.v * 2.6) * dt; if (k.gas === 0) this.v *= 1 - dt * 0.12; this.v = clamp(this.v, -2, TOP);
      this.yaw += this.steer * clamp(this.v / 4, -0.6, 1) * 0.78 * dt;
      const x = this.pos.x + Math.sin(this.yaw) * this.v * dt, z = this.pos.z + Math.cos(this.yaw) * this.v * dt, dry = this.water - s.level.ground(x + Math.sin(this.yaw) * 2.4 * Math.sign(this.v), z + Math.cos(this.yaw) * 2.4 * Math.sign(this.v)) < 0.42;
      if (dry || x < d.box[0] || x > d.box[1] || z < d.box[2] || z > d.box[3]) { if (Math.abs(this.v) > 2 && this.t > this.ground) { this.ground = this.t + 4; this.m.note(dry ? 'Areia! Faz marcha atrás, e volta às boias.' : 'Para esse lado é mar aberto. O Mussulo é pelas boias.', 4); s.snd.thud(this.pos.clone()); } this.v *= -0.25; } else { this.pos.x = x; this.pos.z = z; }
      for (const [cx, cz, r] of d.walls) { const ax = this.pos.x - cx, az = this.pos.z - cz, l = Math.hypot(ax, az); if (l < r) { this.pos.x = cx + (ax / l) * r; this.pos.z = cz + (az / l) * r; if (Math.abs(this.v) > 1.5) { s.snd.thud(this.pos.clone()); this.v *= -0.3; } } }
      if (this.back) this.lurch(dt);
      const b = this.way[this.next];
      if (b && Math.hypot(this.pos.x - b[0], this.pos.z - b[1]) < 9) { this.next++; s.snd.lift(); if (this.next === this.way.length) this.m.note(`Foi a última boia. O ${this.shore.toLowerCase().replace('ilha', 'Ilha').replace('mussulo', 'Mussulo')} está à tua frente: encosta entre as luzes verdes, e atraca.`, 7); }
      // beyond the sand there is nothing in the way any more
      if (this.back && d.bar && this.pos.z <= d.bar[1]) this.next = this.way.length;
      s.snd.engine('run', 900 + Math.abs(this.v) * 330, k.gas > 0 ? 0.7 : 0.2, Math.abs(this.v));
    }
    this.place(0);
    this.foam(dt);
    if (!this.moving) return;
    // whoever steers looks over the bow
    const eye = EYE.clone().applyMatrix4(this.boat.matrixWorld), seat = p.seat, r0 = seat ? turn(p.yaw - seat.yaw) : 0, rel = clamp(r0, -2.9, 2.9);
    p.yaw = this.yaw + rel; p.pitch = clamp(p.pitch, -1.1, 0.8);
    p.seat = { eye, yaw: this.yaw, pitch: 0.012 * Math.sin(this.t * 1.1), roll: this.boat.rotation.z * 0.6, q: this.boat.quaternion };
    // one hand on the tiller behind him, the other at his side
    p.reach = this.state === 'helm' ? { L: V(0.62, 1.02, -1.98).applyMatrix4(this.boat.matrixWorld), R: V(0.12, 1.02, -2.52).applyMatrix4(this.boat.matrixWorld) } : null;
    p.pos.set(this.pos.x, this.water, this.pos.z);
  }
  private foam(dt: number) {
    const a = this.wake.geometry.attributes.position as THREE.BufferAttribute, c = this.wake.geometry.attributes.color as THREE.BufferAttribute, T = this.trail, back = V(0, 0, -3.1).applyAxisAngle(V(0, 1), this.yaw).add(this.pos);
    if (!T.length || Math.hypot(T[0].x - back.x, T[0].z - back.z) > 0.9) { T.unshift({ x: back.x, z: back.z, a: this.yaw, w: clamp(this.v / TOP, 0, 1) }); if (T.length > 26) T.pop(); }
    for (let i = 0; i < 26; i++) { const q = T[Math.min(i, T.length - 1)]; q.w = Math.max(0, q.w - dt * 0.012); const w = 0.45 + i * 0.13, s = Math.cos(q.a) * w, n = Math.sin(q.a) * w, k = 0.42 * q.w * (1 - i / 25); a.setXYZ(i * 2, q.x + s, this.water + 0.03, q.z - n); a.setXYZ(i * 2 + 1, q.x - s, this.water + 0.03, q.z + n); c.setXYZW(i * 2, 0.55, 0.62, 0.66, k); c.setXYZW(i * 2 + 1, 0.55, 0.62, 0.66, k); }
    a.needsUpdate = c.needsUpdate = true;
  }
}
