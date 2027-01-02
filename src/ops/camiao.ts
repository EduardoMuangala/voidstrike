import * as THREE from 'three';
import type { CheckDef } from './checks';
import type { Pedals } from './drive';
import type { Guard } from './guard';
import type { Mark } from './hud';
import type { Collider } from './level';
import type { Action, Local, Mission, Stage } from './mission';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A delivery: the lorry follows the only road there is, is stopped at a pole, and is left in the yard. */
export interface HaulDef {
  /** From where it stands to where it has to be left. */
  path: [number, number][];
  /** Where it has to stop, and who asks for the papers there. */
  pole: { at: [number, number]; men: string[] };
  /** Set once he may drive it, and once it stands in the yard. */
  key: string; there: string;
}
/** Where the driver has his eyes, and the middle of the wheel, in the cab of a car that is lifted to the height of a lorry's. */
const LIFT = V(0, 0.92, 2.45), EYE = V(0.38, 1.47, -0.04), HUB = V(0.38, 1.085, 0.40), TILT = new THREE.Quaternion().setFromAxisAngle(V(1), 0.42);
const TOP = 7.5;

export class Lorry implements Local {
  state: 'waits' | 'drives' | 'done' = 'waits';
  readonly group = new THREE.Group();
  readonly visible = null;
  pos = V(); yaw = 0; v = 0; s = 0;
  /** The papers have been looked at, and the pole goes up. */
  open = false;
  private line: THREE.CatmullRomCurve3; private len: number; private stop = 0; private wall: Collider | null = null;
  private asked = 0; private steer = 0; private t = 0; private q = new THREE.Quaternion(); private tilt = 0; private bank = 0;
  private d: HaulDef; private m: Mission; private g: Stage; private parts: { body: THREE.Object3D; inside: THREE.Object3D; wheel: THREE.Object3D }; private pedals: () => Pedals;
  constructor(d: HaulDef, m: Mission, g: Stage, parts: Lorry['parts'], pedals: () => Pedals) {
    this.d = d; this.m = m; this.g = g; this.parts = parts; this.pedals = pedals;
    this.line = new THREE.CatmullRomCurve3(d.path.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
    this.line.arcLengthDivisions = 600;
    this.len = this.line.getLength();
    // it stops with its nose short of the pole
    let far = 1e9;
    for (let s = 0; s < this.len; s += 0.5) { const p = this.line.getPointAt(s / this.len), e = Math.hypot(p.x - d.pole.at[0], p.z - d.pole.at[1]); if (e < far) { far = e; this.stop = s - 6.4; } }
    this.group.add(parts.body, parts.inside, parts.wheel);
    this.pose(1); this.park();
  }
  dispose() { this.group.removeFromParent(); }
  private at(s: number) { const k = clamp(s / this.len, 0, 1), p = this.line.getPointAt(k), t = this.line.getTangentAt(k); return { x: p.x, z: p.z, h: Math.atan2(t.x, t.z) }; }
  private park() { if (this.wall) this.wall.off = true; this.wall = this.g.level.add({ x: this.pos.x, y: this.pos.y + 1.3, z: this.pos.z, hx: 1.25, hy: 1.3, hz: 4.1, c: Math.cos(this.yaw), s: Math.sin(this.yaw), mat: 'metal', round: false, off: false, q: 0 }); this.g.level.refit(this.pos, 5); }
  private pose(dt: number) {
    const { level } = this.g, r = this.at(this.s), fx = Math.sin(r.h), fz = Math.cos(r.h), h = (a: number, b: number) => level.floorAt(r.x + fx * a + fz * b, r.z + fz * a - fx * b, this.pos.y + 1.4), k = 1 - Math.exp(-dt * 7);
    if (dt >= 1) this.pos.y = level.ground(r.x, r.z);
    const F = (h(2.5, 0.9) + h(2.5, -0.9)) / 2, B = (h(-2.8, 0.9) + h(-2.8, -0.9)) / 2, L = (h(2.5, 0.9) + h(-2.8, 0.9)) / 2, R = (h(2.5, -0.9) + h(-2.8, -0.9)) / 2;
    this.tilt += (clamp(-Math.atan2(F - B, 5.3), -0.3, 0.3) - this.tilt) * k;
    this.bank += (clamp(Math.atan2(L - R, 1.8), -0.12, 0.12) - this.bank) * k;
    this.pos.set(r.x, this.pos.y + ((F + B) / 2 - this.pos.y) * k, r.z);
    this.yaw = r.h;
    this.q.setFromEuler(new THREE.Euler(this.tilt, this.yaw, this.bank + Math.sin(this.t * 9) * 0.0015 * this.v, 'YXZ'));
    const inn = this.state === 'drives', { body, inside, wheel } = this.parts;
    body.visible = !inn; inside.visible = wheel.visible = inn;
    body.position.copy(this.pos); body.quaternion.copy(this.q);
    if (!inn) return;
    inside.position.copy(this.spot(LIFT)); inside.quaternion.copy(this.q);
    wheel.position.copy(this.spot(HUB.clone().add(LIFT)));
    wheel.quaternion.copy(this.q).multiply(TILT).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -this.steer * 2.4));
  }
  private spot(p: THREE.Vector3) { return p.clone().applyQuaternion(this.q).add(this.pos); }

  get moving() { return this.state === 'drives'; }
  /** Nobody looks twice at the lorry that comes every day. */
  cover(_g: Guard, _d: number) { return this.moving ? 0 : null; }
  waves(d: CheckDef) { return this.moving && this.open && d.id === 'ponte' ? 'Passa, motorista. A cancela já avisou.' : null; }
  get panel() { return `CAMIÃO  ${Math.round(this.v * 3.6)} km/h\n${!this.open && this.s < this.stop + 1 ? `CANCELA A ${Math.max(0, Math.round(this.stop - this.s))} m` : `ESTÚDIO A ${Math.max(0, Math.round(this.len - this.s))} m`}`; }
  private get held() { return !this.open && this.s > this.stop - 5 && this.v < 0.4; }
  get now() { return this.open ? this.len - this.s < 3 ? 'Desliga o motor, e sai do camião' : 'Leva o camião até ao pátio do estúdio' : this.held ? 'Mostra a guia ao segurança' : 'Conduz até à cancela, e pára à frente dela'; }
  get marks(): Mark[] {
    if (!this.moving) return [];
    const [x, z] = this.open ? this.d.path[this.d.path.length - 1] : this.d.pole.at;
    return [{ p: V(x, this.g.level.ground(x, z) + 2, z), text: this.open ? 'Pátio do estúdio' : 'Cancela', kind: 'task', icon: this.open ? 'trabalho' : 'porta' }];
  }
  /** The door on the side he comes from. */
  private get door() { const l = this.spot(V(1.7, 0.8, 2.4)), r = this.spot(V(-1.7, 0.8, 2.4)), p = this.g.player.pos; return l.distanceTo(p) <= r.distanceTo(p) ? l : r; }
  place(id: string) { return id === 'camiao' ? this.state === 'waits' ? this.door.setY(this.pos.y + 1.9) : this.pos.clone().setY(this.pos.y + 2.2) : null; }
  save(): Record<string, number> { return { feito: this.state === 'done' ? 1 : 0 }; }
  load(k: Record<string, number>) { if (!k.feito) return; this.s = this.len; this.open = true; this.state = 'done'; this.pose(1); this.park(); }

  private get man() { return this.g.guards.find((g) => this.d.pole.men.includes(g.id) && g.alive && !g.hidden) ?? null; }
  actions(): Action[] {
    const p = this.g.player, { m } = this;
    if (this.state === 'waits') return m.done.has(this.d.key) && !m.story.job ? [{ key: 'V', label: 'Entrar no camião', at: this.door, reach: 3.2, hold: 0.5, plain: true, run: () => this.board() }] : [];
    if (this.state !== 'drives') return [];
    if (this.held) return this.man ? [{ key: 'V', label: 'Mostrar a guia', at: p.pos, reach: 9, hold: 0.6, plain: true, run: () => this.show() }] : [{ key: 'V', label: 'Levantar a cancela', at: p.pos, reach: 9, hold: 1.2, plain: true, run: () => this.lift() }];
    return this.open && this.len - this.s < 3 && this.v < 0.4 ? [{ key: 'V', label: 'Sair do camião', at: p.pos, reach: 9, hold: 0.4, plain: true, run: () => this.leave() }] : [];
  }
  private board() {
    const { m, g } = this;
    if (m.suit !== 'motorista') { m.note('Veste primeiro a roupa do Adriano. Na cancela olham para a cara e para a roupa.', 5); return; }
    this.state = 'drives'; this.t = 0; this.v = 0;
    if (this.wall) this.wall.off = true;
    g.level.refit(this.pos, 5);
    if (g.life) { g.life.clear('jipe', true); g.life.stay = true; }
    g.player.hide(true); g.player.yaw = this.yaw; g.player.pitch = 0;
    g.snd.engine('start');
    m.flag('conduz');
    m.note(`As tuas armas vão bem escondidas, debaixo das bobinas. W acelera e S trava. O caminho é só um, e o volante segue-o sozinho: tu tratas da velocidade, e de parares na cancela.`, 9);
  }
  private show() {
    const g = this.man;
    if (g) this.m.aloud(g, 'Hoje não é o Adriano? Deixa ver a guia. Bobinas, cartuchos... Está em ordem. Segue.', true, true);
    this.lift();
  }
  private lift() { this.open = true; if (this.g.life) this.g.life.stay = false; this.m.done.add('cancela:passou'); this.m.free.add('Cancela'); this.g.snd.paper(); this.m.goals(true); }
  private leave() {
    const { g, m } = this, p = g.player;
    this.state = 'done'; this.v = 0;
    g.snd.engine('stop'); g.snd.door(this.pos, true, true);
    this.pose(1); this.park();
    p.seat = null; p.reach = null; p.beam(null);
    for (const [x, z] of [[2.1, 2.4], [-2.1, 2.4], [2.3, 0], [-2.3, 0], [0, 5]]) { const q = this.spot(V(x, 0, z)); if (g.level.free(q.x, q.z)) { p.pos.set(q.x, g.level.ground(q.x, q.z), q.z); break; } }
    p.yaw = this.yaw;
    g.life?.clear('jipe', false);
    m.flag(this.d.there);
  }
  update(dt: number) {
    this.t += dt;
    const { g } = this, p = g.player;
    if (this.state !== 'drives') return;
    const k = this.pedals(), end = this.open ? this.len - 0.6 : this.stop, room = end - this.s;
    let block = 1e9;
    // people in the road, and nobody is run over
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (const q of g.guards) if (q.alive && !q.hidden) { const x = q.pos.x - this.pos.x, z = q.pos.z - this.pos.z, a = x * fx + z * fz; if (a > 2 && a < 18 && Math.abs(x * fz - z * fx) < 1.5) block = Math.min(block, a - 5); }
    const bend = Math.abs(turn(this.at(this.s + 9).h - this.yaw)), most = Math.min(TOP, 7.5 - bend * 4.5, Math.sqrt(Math.max(0, 2 * 2.6 * Math.min(room, block))));
    this.v += (k.gas > 0 ? 2.0 : k.gas < 0 ? -5.5 : -0.5) * dt;
    this.v = clamp(Math.min(this.v, most), 0, TOP);
    if (block < 1 && this.t % 4 < dt) g.snd.horn(this.pos, true);
    this.s = Math.min(this.len, this.s + this.v * dt);
    this.steer += (clamp(turn(this.at(this.s + 5).h - this.yaw) * 1.6, -1, 1) - this.steer) * Math.min(1, dt * 4);
    const yaw = this.yaw;
    this.pose(dt);
    if (this.held && this.man && this.asked === 0) { this.asked = 1; const q = this.man; q.stare = Math.atan2(this.pos.x - q.pos.x, this.pos.z - q.pos.z); this.m.aloud(q, 'Alto! Desliga aí. A guia, se faz favor.', true, true); }
    if (this.open && this.asked === 1) { this.asked = 2; for (const q of g.guards) if (this.d.pole.men.includes(q.id)) q.stare = null; }
    g.snd.engine('run', 700 + this.v * 210, k.gas > 0 ? 0.8 : 0.25, this.v);
    p.yaw += turn(this.yaw - yaw);
    p.yaw = this.yaw + clamp(turn(p.yaw - this.yaw), -1.9, 1.9);
    p.pitch = clamp(p.pitch, -0.8, 0.7);
    const rel = turn(p.yaw - this.yaw);
    p.seat = { eye: this.spot(EYE.clone().add(LIFT)), yaw: this.yaw, pitch: this.tilt * Math.cos(rel), roll: this.bank * Math.cos(rel), q: this.q };
    const grip = (x: number) => V(x * 0.176, 0.055, -0.012).applyAxisAngle(V(0, 0, 1), -clamp(this.steer * 2.4, -0.95, 0.95)).applyQuaternion(TILT).add(HUB).add(LIFT).applyQuaternion(this.q).add(this.pos);
    p.reach = { L: grip(1), R: grip(-1), how: ['wheel', 'wheel'] };
    p.beam(p.torch ? { at: this.spot(V(0, 1.3, 3.9)), to: this.spot(V(0, -0.4, 18)) } : null);
    p.pos.copy(this.pos);
  }
}
