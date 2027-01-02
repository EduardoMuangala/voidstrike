import * as THREE from 'three';
import type { Guard } from './guard';
import type { Mark } from './hud';
import type { Action, Local, Mission, Stage } from './mission';

/** One moment in each of three missions that no other mission has: a ride on a crane, a lamp that calls a boat out of the dark, and a part in a film. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };

/* ---------------------------------------------------------------- Lobito: up with the freight, over the quay, and down into the ship */

/** When, in parts of the crane's round, a sailor looks up. */
const LOOKS: [number, number][] = [[0.225, 0.285], [0.345, 0.405]];

export class Grua implements Local {
  readonly visible = null;
  private up = false; private q = new THREE.Quaternion(); private low = 0; private seen = 0; private told = -1; private spotted = false;
  private m: Mission; private s: Stage;
  constructor(m: Mission, s: Stage) { this.m = m; this.s = s; }
  private get hook() { return this.s.life?.hook?.('grua') ?? null; }
  get moving() { return this.up; }
  get passenger() { return this.up; }
  get marks(): Mark[] { return []; }
  get now() { const i = this.look; return i >= 0 && this.low <= 0 ? 'Um marinheiro olha para cima: encolhe-te atrás das caixas' : 'Segura-te: a grua leva-te para dentro do navio'; }
  /** The one who is looking now, or is about to. */
  private get look() { const k = this.hook?.k ?? 0; return LOOKS.findIndex(([a, b]) => k > a - 0.035 && k < b); }
  cover(_g: Guard, _d: number) { return this.up ? 0 : null; }
  private get near() { const h = this.hook, p = this.s.player.pos; return !!h && this.m.story.act === 2 && !this.m.done.has('abordo') && Math.hypot(p.x - h.d.from[0], p.z - h.d.from[2]) < 20; }
  /** What to do before he is on it. */
  get waits() { const h = this.hook; return this.near && !!h && h.on && h.k > 0.07; }
  place(id: string) { const h = this.hook; return id === 'carga_grua' && h ? V(h.d.from[0], h.d.from[1] + 1.2, h.d.from[2]) : null; }
  actions(): Action[] {
    const { m, s } = this, h = this.hook, p = s.player;
    if (this.up) return this.look >= 0 ? [{ key: 'V', label: 'Encolher-te (segura)', at: p.pos, reach: 9, hold: 0, again: 0.2, plain: true, run: () => { this.low = 0.55; } }] : [];
    if (m.story.act !== 2 || m.done.has('abordo') || m.story.job || !h || h.k > 0.07) return [];
    return [{ key: 'V', label: 'Esconder-te na carga da grua', at: h.o.position.clone().setY(h.o.position.y + 0.9), reach: 4.6, hold: 0.9, run: () => this.board() }];
  }
  private board() {
    const { m, s } = this, h = this.hook!;
    this.up = true; this.spotted = false; this.seen = 0; this.told = -1; h.on = true; h.t = 0.06 * 46;
    s.player.hide(true); s.player.yaw = Math.PI * 0.9; s.player.pitch = 0.1; s.snd.rustle();
    m.free.add('Navio Estrela do Sul');
    m.note('Agacha-te entre as caixas e não te mexas. Lá em cima vê-se o porto todo, e também te podem ver a ti.', 6);
  }
  update(dt: number) {
    const { m, s } = this, p = s.player, h = this.hook;
    if (!h) return;
    if (!this.up) {
      // the man at the crane waits for whoever fixes the freight, and hurries while somebody stands there
      if (this.near && h.k > 0.07 && h.on) h.t += dt * 2.2;
      if (m.story.act === 2 && !m.done.has('abordo') && !m.done.has('carga:parada') && !m.done.has('maquinas') && m.powered) h.on = !(h.k > 0.01 && h.k < 0.07);
      return;
    }
    this.low = Math.max(0, this.low - dt);
    const t = h.t, c = h.o.position, i = this.look, sway = Math.min(1, Math.max(0, c.y - 0.6) / 3);
    this.q.setFromEuler(new THREE.Euler(Math.sin(t * 1.3) * 0.035 * sway, h.o.rotation.y, Math.cos(t * 1.05) * 0.03 * sway, 'YXZ'));
    const stoop = ease(this.low / 0.3);
    p.seat = { eye: V(0, 1.5 - 0.52 * stoop, 0).applyQuaternion(this.q).add(c), yaw: 0, pitch: 0, roll: Math.sin(t * 1.05) * 0.02 * sway, q: this.q };
    p.reach = { L: V(-0.42, 1.34 - 0.4 * stoop, 0.3).applyQuaternion(this.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), p.yaw))).add(c), R: V(0.42, 1.34 - 0.4 * stoop, 0.3).applyQuaternion(this.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), p.yaw))).add(c) };
    p.pos.copy(c);
    if (i >= 0) {
      const [a, b] = LOOKS[i], on = h.k > a;
      if (this.told !== i) { this.told = i; this.seen = 0; m.note(i ? 'Outro marinheiro, na ponte. Encolhe-te outra vez.' : 'Um marinheiro vai olhar para cima. Segura em «Encolher-te», até ele deixar de olhar.', 4); }
      if (on && this.low <= 0) { this.seen += dt; if (this.seen > 0.9 && this.seen - dt <= 0.9) { this.spotted = true; m.flagged.bump(0.22); s.snd.refuse(); m.note('Ele viu qualquer coisa a mexer. Não faças isso outra vez.', 4); } }
      s.hud.gauge(this.low > 0 ? 'Escondido' : on ? 'Ele está a olhar!' : 'Ele vai olhar', on ? 1 - (h.k - a) / (b - a) : 1, this.low > 0 ? 'ok' : on ? 'bad' : 'warn');
    } else s.hud.gauge(null);
    if (h.k >= 0.5) this.leave();
  }
  private leave() {
    const { m, s } = this, p = s.player, h = this.hook!, [x, , z] = h.d.to;
    this.up = false; p.seat = null; p.reach = null; s.hud.gauge(null);
    for (const [dx, dz] of [[-1.7, 0], [-1.7, 1.4], [-1.7, -1.4], [0, 1.9], [0, -1.9], [-2.6, 0]]) if (s.level.free(x + dx, z + dz)) { p.pos.set(x + dx, s.level.floorAt(x + dx, z + dz, -1), z + dz); break; }
    p.vel.set(0, 0, 0); s.snd.thud(p.pos.clone());
    m.done.add('subiu:grua'); m.flag('abordo');
    m.note(this.spotted ? 'Estás dentro do navio. Lá em cima ficaram a pensar no que viram: despacha-te.' : 'Estás dentro do navio, e ninguém te viu entrar.', 5);
  }
}

/* ---------------------------------------------------------------- Ilha: a lamp at the end of the jetty, and something answers */

const SPOT: [number, number] = [14, 59.2], WAY = [V(74, 0, 176), V(52, 0, 128), V(30, 0, 92), V(20, 0, 72), V(14.4, 0, 65.2)], CALL = 'LC';

export class Farol implements Local {
  readonly visible = null; readonly group = new THREE.Group();
  private m: Mission; private s: Stage; private line = new THREE.CatmullRomCurve3(WAY, false, 'centripetal');
  private code = ''; private k = -1; private t = 0; private lit = 0; private wrong = 0; private boat: THREE.Object3D | null = null; private lamp: THREE.Mesh; private blink: [number, number][] = [];
  constructor(m: Mission, s: Stage) {
    this.m = m; this.s = s;
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8, 5.6), fog: false }));
    this.lamp.visible = false; this.group.add(this.lamp);
  }
  dispose() { this.group.removeFromParent(); this.boat?.removeFromParent(); }
  cover() { return null; }
  save(): Record<string, number> { return { veio: this.m.done.has('lancha:chegou') ? 1 : 0 }; }
  load(k: Record<string, number>) { if (k.veio) { this.k = 1; this.m.done.add('lancha:chegou'); this.pose(); } }
  private get man() { return this.s.guards.find((g) => g.id === 'estafeta') ?? null; }
  private get due() { const { m } = this; return m.story.act === 3 && !m.done.has('lancha:chegou') && !m.has.has('mala'); }
  actions(): Action[] {
    const p = this.s.player;
    if (!this.due || this.k >= 0 || Math.hypot(p.pos.x - SPOT[0], p.pos.z - SPOT[1]) > 3.4) return [];
    return [{ key: 'V', label: 'Sinal comprido de lanterna (segura)', at: p.pos, reach: 9, hold: 1.0, plain: true, run: () => this.flash('L') }, { key: 'X', label: 'Sinal curto de lanterna', at: p.pos, reach: 9, hold: 0.05, plain: true, run: () => this.flash('C') }];
  }
  private flash(c: 'L' | 'C') {
    const { m, s } = this;
    this.code += c; this.lit = c === 'L' ? 0.9 : 0.22; s.snd.click(0, 1500, 0.4);
    if (this.code.length < CALL.length) return;
    const ok = this.code === CALL; this.code = '';
    if (ok) {
      this.k = 0; this.t = 0; this.blink = [[1.6, 2.5], [3.1, 3.4]];
      m.later(1.2, () => m.note('Lá ao fundo, no escuro, uma luz responde: uma comprida e uma curta.', 5));
      return;
    }
    this.wrong++;
    m.later(1.2, () => { s.snd.refuse(); m.note('Do mar não vem nada. «Uma e um quarto»: primeiro um sinal comprido, e depois um curto.', 6); });
  }
  private pose() {
    const { s } = this, water = (s.level.data as { water?: number }).water ?? 0;
    if (!this.boat) { this.boat = s.thing('lancha'); this.group.add(this.boat); }
    const k = 1 - Math.pow(1 - Math.max(0, Math.min(1, this.k)), 1.7), p = this.line.getPointAt(k), d = this.line.getTangentAt(Math.min(0.97, k)), b = this.t, yaw = Math.atan2(d.x, d.z);
    // it comes straight at him, and lies across the end of the jetty at last
    const turn = ease((k - 0.86) / 0.14);
    this.boat.position.set(p.x, water - 0.12 + 0.05 * Math.sin(b * 1.4), p.z);
    this.boat.rotation.set(-0.05 * (1 - k), yaw + (Math.PI * 1.5 - yaw) * turn, 0.03 * Math.sin(b * 1.05), 'YXZ');
    this.lamp.position.copy(this.boat.position).add(V(0, 1.9, 0));
  }
  update(dt: number) {
    const { m, s } = this, man = this.man;
    this.t += dt;
    if (this.lit > 0) { s.player.torch = true; if ((this.lit -= dt) <= 0) s.player.torch = false; }
    // until he has been called there is nobody on the jetty
    if (this.due && man && !man.away) man.enter(false, s.level);
    if (this.k < 0) return;
    if (this.k < 1) {
      const far = this.lamp.position.distanceTo(s.player.eye);
      this.lamp.visible = this.blink.some(([a, b]) => this.t > a && this.t < b) || this.t > 6.5;
      this.lamp.scale.setScalar(this.t < 6.5 ? Math.max(1, far * 0.05) : Math.max(1, far * 0.018));
      if (this.t > 5) { this.k = Math.min(1, this.k + dt / 15); s.snd.passing(this.boat?.position ?? null, 7 * (1 - this.k) + 1, true); }
      this.pose();
      if (this.boat) this.boat.visible = this.t > 5;
      if (this.k >= 1) {
        s.snd.thud(this.boat!.position.clone()); s.snd.splash(this.boat!.position.clone());
        man?.enter(true, s.level);
        m.flag('lancha:chegou');
        m.note('A lancha encostou. O homem salta para o pontão com uma mala na mão, e fica à espera que fales.', 6);
      }
    } else this.pose();
  }
}

/* ---------------------------------------------------------------- Maiombe: nobody looks twice at a man who is in the film */

/** Where he has to stand, and where the camera is. */
export const MARKS: [number, number][] = [[42.4, 51.4], [47.2, 54.2], [51.2, 50.6]];
const TREE: [number, number] = [43.5, 58], PAY = 5000;
interface Shot { i: number; phase: 'vai' | 'silencio' | 'acao'; t: number; bad: number; out: number }
const shots = new WeakMap<Mission, Shot>();
const shot = (m: Mission) => { let q = shots.get(m); if (!q) shots.set(m, (q = { i: 0, phase: 'vai', t: 0, bad: 0, out: 0 })); return q; };
export const mark = (m: Mission): [number, number] => MARKS[Math.min(2, shot(m).i)];
const ASK = ['Fica quieto na marca', 'Olha para a árvore grande, e não te mexas', 'Anda devagar até à árvore grande'];
/** What the megaphone wants of him now. */
export const order = (m: Mission) => { const q = shot(m); return q.phase === 'vai' ? (q.i ? `Vai para a marca ${q.i + 1} de 3, antes de gravarem` : 'Faz de figurante: põe-te na marca, à frente da câmara') : q.phase === 'silencio' ? `Silêncio, vão gravar. ${ASK[q.i]}` : `A gravar! ${ASK[q.i]}`; };
/** Four times a second, for as long as the scene is being shot. */
export function film(m: Mission) {
  const q = shot(m), { player: p, hud, snd } = m.s, [x, z] = mark(m), d = Math.hypot(p.pos.x - x, p.pos.z - z), v = Math.hypot(p.vel.x, p.vel.z), DT = 0.25;
  q.t += DT;
  const spoil = (why: string) => { q.phase = 'vai'; q.t = 0; q.bad++; q.out = 0; snd.refuse(); hud.stamp('CORTA!'); hud.gauge(null); m.note(`${why} Volta à marca, que se repete.`, 4); m.goals(); };
  if (q.phase === 'vai') { if (d < 1.2 && v < 0.6) { q.phase = 'silencio'; q.t = 0; snd.bell(); m.note(`Megafone: «Silêncio no cenário! ${ASK[q.i]}.»`, 4); } else hud.gauge(null); return; }
  if (q.phase === 'silencio') {
    if (d > 2) { q.phase = 'vai'; q.t = 0; hud.gauge(null); return; }
    hud.gauge('Silêncio, vão gravar', q.t / 3, 'warn');
    if (q.t >= 3) { q.phase = 'acao'; q.t = 0; q.out = 0; snd.clack(V(MARKS[0][0] + 3, p.pos.y + 1.4, MARKS[0][1] - 5)); hud.stamp('AÇÃO!'); }
    return;
  }
  const last = q.i === 2, need = 5 + q.i, tree = Math.hypot(p.pos.x - TREE[0], p.pos.z - TREE[1]);
  if (last) {
    // the walk: neither standing about nor running
    if (q.t > 1.5 && v > 3) return spoil('Estás a correr, e isto é um filme calmo.');
    q.out = q.t > 2 && v < 0.35 ? q.out + DT : 0;
    if (q.out > 2.5) return spoil('Paraste a meio.');
    if (q.t > 16) return spoil('Demoraste tanto que a fita acabou.');
    hud.gauge('A gravar: anda devagar', Math.max(0, 1 - (tree - 3.2) / 8), 'ok');
    if (tree > 3.4) return;
  } else {
    if (q.t > 0.75 && (v > 0.5 || d > 2)) return spoil('Mexeste-te!');
    if (q.i === 1 && q.t > 1.75) { const a = Math.atan2(TREE[0] - p.pos.x, TREE[1] - p.pos.z) - p.yaw; if (Math.cos(a) < 0.82) return spoil('Não estavas a olhar para a árvore.'); }
    hud.gauge(`A gravar: ${q.i ? 'olha para a árvore' : 'quieto'}`, q.t / need, 'ok');
    if (q.t < need) return;
  }
  hud.gauge(null); snd.clack(p.eye.clone()); q.i++; q.phase = 'vai'; q.t = 0;
  if (q.i < 3) { hud.stamp('CORTA! BOA!'); m.note(q.i === 1 ? 'Megafone: «Essa vale! Figurante, para a marca a seguir.»' : 'Megafone: «Boa! Falta a última. Para a marca do lado da câmara.»', 4); m.goals(); return; }
  hud.stamp('ESTÁ FEITO'); m.story.earn(PAY - Math.min(3, q.bad) * 1000); m.flagged.k = 0;
  m.jot({ title: 'A marca do Moreira', text: 'No chão, à frente da árvore grande, há uma cruz de fita com o nome do Moreira. É ali que ele se põe a ver a cena: mesmo por baixo da árvore.' }, true);
  m.flag('cena');
}
