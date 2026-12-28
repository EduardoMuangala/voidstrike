import * as THREE from 'three';
import type { Pedals } from './drive';
import type { Guard } from './guard';
import type { Mark } from './hud';
import type { Action, Local, Mission, Stage } from './mission';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A crossing: where the boat lies, which buoys show the way, where it gives up, and where one ties up again. */
export interface SailDef {
  start: [number, number, number]; pier: [number, number, number];
  buoys: [number, number][]; end: [number, number]; land: [number, number, number];
  /** After this buoy, and so many metres further on, the engine dies; and what the current then takes the boat to. */
  fails: number; after: number; rock: [number, number, number];
  walls: [number, number, number][];
  /** The part of the sea one stays in. */
  box: [number, number, number, number];
  /** Where a boat that draws little gets across the sand and a launch does not; and where one ties up on the way back. */
  bar?: [number, number]; home?: [number, number];
}
/** What can be done to an engine at sea. `hold`: keep pressing; `tap`: as fast as one can; `aim`: press while the needle is in the light part. */
interface Work { id: string; name: string; kind: 'hold' | 'tap' | 'aim'; n: number; how: string }
export const WORKS: Work[] = [
  { id: 'desligar', name: 'Desligar o motor', kind: 'hold', n: 0.7, how: 'Segura' },
  { id: 'helice', name: 'Levantar o motor e limpar o hélice', kind: 'tap', n: 14, how: 'Carrega depressa' },
  { id: 'filtro', name: 'Escoar a água do filtro', kind: 'hold', n: 3.2, how: 'Segura sem largar' },
  { id: 'mangueira', name: 'Apertar a mangueira da água', kind: 'aim', n: 3, how: 'Carrega quando a agulha estiver no claro' },
  { id: 'bomba', name: 'Dar à bomba da gasolina', kind: 'tap', n: 10, how: 'Carrega depressa' },
  { id: 'corda', name: 'Puxar a corda do motor', kind: 'aim', n: 2, how: 'Carrega quando a agulha estiver no claro' },
  { id: 'balde', name: 'Despejar a água com o balde', kind: 'tap', n: 7, how: 'Carrega depressa' },
];
/** Three ways for an engine to die, how each shows, and what helps, in this order. */
export const FAULTS: { id: string; sign: string; steps: string[] }[] = [
  { id: 'rede', sign: 'O motor gritou, deu um esticão e calou-se. Atrás, na água, há um bocado de rede verde esticado.', steps: ['desligar', 'helice', 'corda'] },
  { id: 'agua', sign: 'O motor tossiu, tossiu outra vez, e morreu. O copo do filtro está turvo, com bolhas.', steps: ['desligar', 'filtro', 'bomba', 'corda'] },
  { id: 'calor', sign: 'Cheira a queimado. Sai fumo branco da tampa, e do lado do motor já não esguicha água nenhuma.', steps: ['desligar', 'mangueira', 'corda'] },
];
const EYE = V(0.30, 1.86, -2.05), TOP = 8.6;

export class Sail implements Local {
  /** Tied up, at the tiller, adrift with a dead engine, or done with. */
  state: 'tied' | 'helm' | 'adrift' | 'landed' = 'tied';
  readonly group = new THREE.Group();
  readonly visible = null;
  pos = V(); yaw = 0; v = 0; next = 0;
  /** Water in the boat, 0..1; seconds that are left. */
  flood = 0; left = 0;
  private steer = 0; private t = 0; private mend = 0; private todo: string[] = []; private faults: number[] = []; private bad = false; private from = V(); private long = 0;
  private work: Work | null = null; private k = 0; private hits = 0; private needle = 0; private press = false;
  private root: HTMLElement; private buoys: { o: THREE.Group; lamp: THREE.Mesh }[] = []; private wake: THREE.Mesh; private trail: { x: number; z: number; a: number; w: number }[] = [];
  private pool: THREE.Mesh; private ground = 0;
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
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.2).rotateX(-Math.PI / 2).translate(0, 0, -0.6), new THREE.MeshBasicMaterial({ color: 0x0a171c, transparent: true, opacity: 0.86 })); this.group.add(this.pool);
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.10, 0.85, 0.42), transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide }), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 4.2, 1.6) });
    this.berth.add(new THREE.Mesh(new THREE.PlaneGeometry(3.0, 7.4).rotateX(-Math.PI / 2), glow), ...[[-1.5, -3.7], [1.5, -3.7], [-1.5, 3.7], [1.5, 3.7]].map(([x, z]) => new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).translate(x, 0.24, z), lamp))); this.berth.visible = false; this.group.add(this.berth);
    this.root = document.createElement('div'); this.root.className = 'avaria'; this.root.hidden = true; document.body.append(this.root);
    addEventListener('keydown', this.key, true); addEventListener('keyup', this.up, true);
    this.reset();
  }
  dispose() { removeEventListener('keydown', this.key, true); removeEventListener('keyup', this.up, true); this.root.remove(); this.group.removeFromParent(); this.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && this.group.children.includes(q)) q.geometry.dispose(); }); }
  private reset() { const [x, z, a] = this.d.start; this.pos.set(x, this.water, z); this.yaw = a; this.v = 0; this.next = 0; this.flood = 0; this.trail.length = 0; this.state = 'tied'; this.bad = false; this.place(0); }
  cover(_g: Guard, _d: number) { return this.state === 'helm' || this.state === 'adrift' ? 0 : null; }
  /** Water that has come over the bow. */
  spray = 0; private gust = 2.5;
  get moving() { return this.state === 'helm' || this.state === 'adrift'; }
  get panel() { return this.state === 'adrift' ? 'BARCO  MOTOR PARADO\nÀ DERIVA' : `BARCO  ${Math.round(Math.abs(this.v) * 1.94)} nós\n${this.next < this.way.length ? this.sand ? 'FOGE PELA AREIA' : `BOIA ${this.next + 1} DE ${this.way.length}` : `ENCOSTAR A ${Math.round(this.far)} m`}`; }
  /** Where this crossing ends, what that is called, and how far it still is. */
  private get quay(): [number, number] { return this.back ? this.d.home ?? this.d.end : this.d.end; }
  private get shore() { return this.back ? 'Embarcadouro da Ilha' : 'Pontão do Mussulo'; }
  private get far() { const [x, z] = this.quay; return Math.hypot(this.pos.x - x, this.pos.z - z); }
  /** Where a launch that follows runs aground, for as long as one does follow. */
  private get sand() { return this.back && this.d.bar && this.foe && this.foe.hits < 2 && this.pos.z > this.d.bar[1] ? this.d.bar : null; }
  get now() {
    if (this.state === 'adrift') return 'Arranja o motor antes de bateres nos destroços';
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
    const b = this.t, y = this.water - 0.13 + 0.045 * Math.sin(b * 1.3) - this.flood * 0.22, q = this.boat;
    q.position.set(this.pos.x, y, this.pos.z); q.rotation.set(-0.018 * this.v * 0.55 + 0.016 * Math.sin(b * 1.1), this.yaw, -this.steer * this.v * 0.018 + 0.026 * Math.sin(b * 0.9 + 1), 'YXZ'); q.updateMatrixWorld(true);
    this.motor.position.copy(V(0, 0.70, -3.02).applyMatrix4(q.matrixWorld)); this.motor.rotation.set(this.work?.id === 'helice' ? -0.9 : 0, this.yaw - this.steer * 0.42, 0, 'YXZ');
    this.pool.position.copy(V(0, 0.17 + this.flood * 0.34, 0).applyMatrix4(q.matrixWorld)); this.pool.rotation.y = this.yaw; this.pool.visible = this.flood > 0.05;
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
    this.faults = [Number(this.s.secret.avaria ?? 0)]; if (this.hard) this.faults.push((this.faults[0] + 1 + Number(this.s.secret.avaria2 ?? 0)) % 3);
    this.m.note('W acelera, S trava e anda para trás, A e D viram. Segue as boias pela ordem: fora do canal há coroas de areia. No fim encostas ao pontão do Mussulo, entre as luzes verdes.', 9);
  }
  /** Away with the old man, and nobody waves. */
  leave() {
    this.back = true; this.bad = true; this.way = [...this.d.buoys].reverse(); this.next = 0; this.state = 'helm'; this.t = 0; this.s.player.hide(true); this.s.snd.engine('start'); this.m.flag('largou'); this.yaw = 1.9;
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
  private out() { this.s.snd.engine('stop'); this.s.player.seat = null; this.s.player.reach = null; this.root.hidden = true; this.work = null; }
  /** The engine dies, and the current has the boat. */
  private die() {
    this.state = 'adrift'; this.mend = 0; this.bad = true; this.s.snd.engine('stop'); this.s.snd.zap(this.pos.clone());
    this.long = this.left = this.hard ? 96 : 78; this.from.copy(this.pos); this.flood = 0.12; this.begin(); this.m.flag('avariou'); this.m.tellMe({ who: 'Imbondeiro', text: 'Parou-te o motor? Tens as ferramentas a bordo. A corrente vai para os destroços. Despacha-te.' });
  }
  private begin() { this.todo = [...FAULTS[this.faults[this.mend]].steps]; this.work = null; this.draw(); }
  private draw() {
    const f = FAULTS[this.faults[this.mend]];
    this.root.hidden = false;
    this.root.innerHTML = `<header><b>${this.mend ? 'Outra avaria' : 'Avaria'}</b><span class="tempo"></span></header><p>${f.sign}</p><div class="medidas"><i class="agua"><u></u>Água no barco</i><i class="pedras"><u></u>Destroços</i></div><ol>${WORKS.map((w, i) => `<li><button type="button" data-i="${i}"><kbd>${i + 1}</kbd>${w.name}</button></li>`).join('')}</ol><div class="faz" hidden><b></b><small></small><div class="barra"><s></s><u></u></div><button type="button" class="ja">Agora<kbd>F</kbd></button></div>`;
    this.root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); this.pick(+b.dataset.i!); }; });
    const j = this.root.querySelector<HTMLButtonElement>('.ja')!; j.onpointerdown = (e) => { e.preventDefault(); this.push(); }; j.onpointerup = j.onpointerleave = () => { this.press = false; };
  }
  /** Sets about one of the seven things. */
  pick(i: number) {
    if (this.state !== 'adrift' || !WORKS[i]) return;
    const w = (this.work = WORKS[i]); this.k = this.hits = 0; this.press = false; this.needle = 0; this.s.snd.tick();
    const e = this.root.querySelector<HTMLElement>('.faz')!; e.hidden = false; e.querySelector('b')!.textContent = w.name; e.querySelector('small')!.textContent = w.how; e.className = 'faz ' + w.kind;
    this.root.querySelectorAll('li button').forEach((b, k) => b.classList.toggle('on', k === i));
  }
  /** The one key there is. */
  push() {
    const w = this.work;
    if (!w || this.press) return;
    this.press = true;
    if (w.kind === 'tap') { this.k += 1 / w.n; this.s.snd.tick(); if (this.k >= 1) this.done(w); }
    if (w.kind === 'aim') { if (Math.abs(this.needle) < 0.24) { this.hits++; this.s.snd.lift(); if (this.hits >= w.n) this.done(w); } else { this.left -= 2; this.s.snd.zap(this.pos.clone()); } }
  }
  private done(w: Work) {
    this.work = null; this.press = false; this.root.querySelector<HTMLElement>('.faz')!.hidden = true; this.root.querySelectorAll('li button').forEach((b) => b.classList.remove('on'));
    if (w.id === 'balde') { this.flood = Math.max(0, this.flood - 0.55); this.m.note('Lá se foi um palmo de água.', 2.5); return; }
    if (w.id !== this.todo[0]) { this.left -= 9; this.m.note('Não era isso, ou ainda não era a altura. Perdeste tempo.', 3); return; }
    this.todo.shift();
    if (this.todo.length) return;
    if (++this.mend < this.faults.length) { this.m.note('Pegou! Três segundos. E morreu outra vez, de outra maneira.', 4); this.begin(); return; }
    this.state = 'helm'; this.root.hidden = true; this.m.flag('arranjou'); this.s.snd.engine('start'); this.m.note('Pega à segunda, a tremer todo. Bora, antes que ele mude de ideias.', 5);
  }
  /** On the rocks, or full of water: a tow back, and all over again. */
  private lose(why: string) {
    this.out();
    const f = document.createElement('div'); f.className = 'escuro'; document.body.append(f); setTimeout(() => f.remove(), 2600);
    this.reset(); const [x, z, a] = this.d.pier, p = this.s.player; p.pos.set(x, this.s.level.ground(x, z), z); p.yaw = a; this.m.time += 240; this.m.flag('reboque');
    this.m.note(why + ' Um pescador rebocou-te até ao embarcadouro. Perdeste quatro minutos. Entra no barco e tenta outra vez.', 9);
  }
  private key = (e: KeyboardEvent) => {
    if (this.state !== 'adrift' || this.root.hidden || this.s.riddle.open) return;
    const i = /^(Digit|Numpad)([1-7])$/.exec(e.code);
    if (i) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.pick(+i[2] - 1); } else if (e.code === 'KeyF' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.push(); }
  };
  private up = (e: KeyboardEvent) => { if (e.code === 'KeyF' || e.code === 'Space') this.press = false; };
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
      if (b && Math.hypot(this.pos.x - b[0], this.pos.z - b[1]) < 9) { this.next++; s.snd.lift(); this.from.copy(this.pos); if (this.next === this.way.length) this.m.note(`Foi a última boia. O ${this.shore.toLowerCase().replace('ilha', 'Ilha').replace('mussulo', 'Mussulo')} está à tua frente: encosta entre as luzes verdes, e atraca.`, 7); }
      // beyond the sand there is nothing in the way any more
      if (this.back && d.bar && this.pos.z <= d.bar[1]) this.next = this.way.length;
      if (!this.bad && this.next === d.fails && Math.hypot(this.pos.x - this.from.x, this.pos.z - this.from.z) > d.after) this.die();
      s.snd.engine('run', 900 + Math.abs(this.v) * 330, k.gas > 0 ? 0.7 : 0.2, Math.abs(this.v));
    } else if (this.state === 'adrift') {
      this.left -= dt; this.v = 0;
      const [rx, rz, r] = d.rock, f = clamp(1 - this.left / this.long, 0, 1), l = Math.hypot(rx - this.from.x, rz - this.from.z), go = (l - r) * f;
      this.pos.x = this.from.x + ((rx - this.from.x) / l) * go; this.pos.z = this.from.z + ((rz - this.from.z) / l) * go; this.yaw += 0.03 * Math.sin(this.t * 0.4) * dt;
      this.flood += dt / (this.hard ? 56 : 66);
      const w = this.work;
      if (w?.kind === 'hold') { this.k = this.press ? this.k + dt / w.n : Math.max(0, this.k - dt); if (this.k >= 1) this.done(w); }
      if (w?.kind === 'tap') this.k = Math.max(0, this.k - dt * 0.16);
      this.needle = Math.sin(this.t * (w?.id === 'corda' ? 3.6 : 3.0));
      const q = <T extends HTMLElement>(c: string) => this.root.querySelector<T>(c)!;
      if (this.state === 'adrift' && !this.root.hidden) {
        q('.tempo').textContent = `${Math.max(0, Math.ceil(this.left))} s`; q('.tempo').classList.toggle('mal', this.left < 25); q('.agua u').style.width = `${Math.min(100, this.flood * 100)}%`; q('.pedras u').style.width = `${f * 100}%`;
        if (this.work) { q('.barra u').style.width = this.work.kind === 'aim' ? '3px' : `${this.k * 100}%`; q('.barra u').style.left = this.work.kind === 'aim' ? `${50 + this.needle * 48}%` : '0'; q('.faz small').textContent = this.work.kind === 'aim' ? `${this.work.how} (${this.hits} de ${this.work.n})` : this.work.how; }
      }
      if (this.flood >= 1) this.lose('O barco encheu-se de água.'); else if (this.left <= 0) this.lose('O barco bateu nos destroços.');
    }
    this.place(0);
    this.foam(dt);
    if (!this.moving) return;
    // whoever steers looks over the bow; in trouble he turns to the engine by himself
    const eye = (this.state === 'adrift' ? V(0.1, 1.72, -0.7) : EYE).clone().applyMatrix4(this.boat.matrixWorld), seat = p.seat, r0 = seat ? turn(p.yaw - seat.yaw) : 0, rel = clamp(r0, -2.9, 2.9);
    p.yaw = this.yaw + rel; p.pitch = clamp(p.pitch, -1.1, 0.8); if (this.state === 'adrift' && this.long - this.left < 1.2) p.yaw += turn(this.yaw + 2.75 - p.yaw) * Math.min(1, dt * 5);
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
