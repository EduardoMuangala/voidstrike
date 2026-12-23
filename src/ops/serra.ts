import * as THREE from 'three';
import type { Drive } from './drive';
import type { Guard } from './guard';
import type { Action, Local, Mission, Stage } from './mission';
import { POST } from './post';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The place on the road that the general has closed. */
const ZONE = 'Posto de controlo';

/** The rules of the mountain road: who gets through the barrier, what is seen from up there, and what a jeep left behind gives away. */
export class Serra implements Local {
  car: Drive;
  m: Mission;
  private s: Stage;
  private at: THREE.Vector3;
  /** Seconds with the headlights on in sight of the men above. */
  private lit = 0;
  private known = false;
  /** They have come across the jeep. */
  private found = false;
  private t = 0;
  private open = 0;
  private lure = 0;

  /** Points out the jeep until it has been driven, and later to whoever scans. */
  get marks() { const c = this.car; return c.state === 'out' && !this.m.done.has('volante') && flat(c.pos, this.s.player.pos) > 3 ? [{ p: c.pos.clone().setY(c.pos.y + 2.1), text: 'Jipe', kind: 'thing' as const }] : []; }

  constructor(car: Drive, m: Mission, s: Stage) {
    this.car = car;
    this.m = m;
    this.s = s;
    const g = car.at(m.def.ride!.gate);
    this.at = V(g.x, g.y, g.z);
    m.checks.onPass = () => { this.open = 9; };
    car.onRam = () => { this.s.noise(this.at, 70, true); this.m.boom(this.at); };
    car.onHit = (g, v) => { const push = new THREE.Vector3(Math.sin(car.yaw), 0.35, Math.cos(car.yaw)).multiplyScalar(Math.min(9, Math.abs(v) * 0.8) * Math.sign(v)); g.fall(Math.abs(v) > 8 ? 'crushed' : 'ko', g.head, push, s.world); s.noise(this.at, 30, true); if (g.role !== 'civil') this.m.boom(this.at); };
    const home = m.def.exits.find((x) => x.car);
    car.onLeave = () => { const p = car.spot(V(1.6, 0, 0.1)); if (home) home.at = [p.x, p.z]; };
    car.onLeave();
  }
  private who(id: string) { const g = this.s.guards.find((q) => q.id === id); return g?.alive && g.mood !== 'held' ? g : undefined; }
  place(id: string) { return id === 'jipe' ? this.car.pos.clone().setY(this.car.pos.y + 1.9) : null; }
  /** Nothing in the tank yet. */
  private get dry() { const t = this.m.def.tank; return !!t && !this.m.done.has(t); }
  private get post() { return this.who('posto1') ?? this.who('posto2') ?? this.who('posto3'); }
  private get calm() { return this.m.hot <= 0 && !this.m.shady; }
  private say(g: Guard, text: string, now = true) { this.m.aloud(g, text, now); }
  private get through() { return this.m.checks.passed('posto'); }
  get moving() { return this.car.state === 'in' && Math.abs(this.car.v) > 0.5; }
  asks(g: Guard) { this.say(g, this.car.state === 'in' && !this.car.lights ? POST.dark : POST.ask); }
  slow(g: Guard) { this.say(g, POST.slow); }

  actions(): Action[] {
    const { player, snd } = this.s, { car, m } = this, out: Action[] = [];
    if (player.hp <= 0) return out;
    const here = player.pos;
    if (car.state === 'in') { if (Math.abs(car.v) < 1.2) out.push({ key: 'V', label: 'Sair do jipe', at: here, reach: 9, plain: true, run: () => car.exit() }); }
    // once everything is done the jeep is the way home
    else if (car.near(here) && !m.clear) {
      if (this.dry && m.has.has('gasolina')) { out.push({ key: 'V', label: 'Deitar a gasolina no depósito', at: car.pos, reach: 4, hold: 2.4, plain: true, run: () => { m.has.delete('gasolina'); m.flag(m.def.tank!); m.note('O depósito está cheio. Já podes subir.'); } }); return out; }
      out.push({ key: 'V', label: car.covered ? 'Tirar a lona e entrar' : 'Entrar no jipe', at: car.pos, reach: 4, hold: car.covered ? 1.6 : 0, plain: true, run: () => { if (this.dry) { snd.locker(); m.note('O motor roda, mas não pega. O depósito está vazio.'); return; } car.enter(); if (!m.done.has('volante')) { m.done.add('volante'); m.note('W acelera, S trava, A e D viram, Espaço é o travão de mão. F são os faróis, H a buzina.', 6); } } });
      if (!car.covered) out.push({ key: 'X', label: 'Tapar o jipe com a lona', at: car.pos, reach: 4, hold: 2.2, plain: true, run: () => { car.covered = true; car.lights = false; snd.rustle(); m.note('Assim parece carga. De noite ninguém olha duas vezes.'); } });
      if (this.s.known && !this.dry && !m.done.has('volante') && car.s < 80) out.push({ key: 'X', label: 'Saltar para a pedreira, lá em cima', at: car.pos, reach: 4, hold: 1.1, plain: true, run: () => { car.move(m.def.ride!.gate - 104, -2.9); const q = car.spot(V(-1.7, 0, 0.3)); player.pos.set(q.x, this.s.level.ground(q.x, q.z), q.z); player.yaw = car.yaw; } });
    }
    return out;
  }

  /** The answer given to the men at the barrier. */
  answer(ok: boolean) { const g = this.post; if (g) this.say(g, ok ? POST.pass : POST.wrong); this.m.checks.answer(ok); }

  cover(g: Guard, dist: number): number | null {
    if (!this.calm) return null;
    // a driver with his lights on hides nothing
    void g;
    if (this.car.state === 'in' && this.m.zone.name === ZONE && !this.through) return this.car.lights ? 0 : dist < 14 ? 0.5 : 0.2;
    return null;
  }
  /** How well someone at the wheel is seen, or null on foot. */
  get visible() { const c = this.car; return c.state === 'in' ? (c.lights ? 1.35 : 0.26 + Math.min(0.3, Math.abs(c.v) * 0.03)) : null; }

  update(dt: number) {
    const { player, world, guards } = this.s, { car, m } = this, p = player.pos, post = this.post, gate = car.gate;
    this.t += dt;
    // driven far enough with nothing left to do
    if (car.state === 'in' && m.clear && !m.over && (car.s < 700 || car.s > 1211)) { m.leave(); return; }
    // ---- the barrier goes up for whoever has been searched
    if (this.through && this.calm && post && flat(p, this.at) < 11) this.open = 5;
    gate.want = (this.open -= dt) > 0 ? 1 : 0;

    // ---- headlights are seen from above, an engine in the dark is heard
    const lights = car.lights && (car.state === 'in' || !car.covered), up = car.s > 560 && car.s < m.def.ride!.gate;
    if (lights && up && !this.known && car.state === 'in' && post) {
      if ((this.lit += dt) > 6) {
        this.known = true;
        const g = this.who('posto3') ?? post;
        this.s.hud.say('Rádio deles', POST.car, undefined, false, () => this.s.snd.line(`${g.voice}|${POST.car}`, { radio: true, gain: 0.8 }));
        const w = this.who('posto3');
        if (w && w.calm) { w.stops = [{ x: this.at.x + 2.6, z: this.at.z - 3.0, face: Math.PI / 2, act: 'back', wait: 60 }]; w.leg = -1; w.next(this.s.level); }
      }
    }
    if (car.state === 'in' && !car.lights && Math.abs(car.v) > 1.5 && (this.lure -= dt) < 0) { this.lure = 1.3; this.s.noise(p, 25 + Math.abs(car.v) * 1.2, false); }
    if (this.t < 0.8) return;
    this.t = 0;
    if (car.state === 'in' || car.covered || !this.calm) return;
    // ---- a jeep with nobody in it, up here
    const high = car.s > 860 && !(this.through && car.s > m.def.ride!.gate);
    if (lights && high && (this.lure -= 0.8) < 0) {
      // lights that burn for nothing: somebody walks down to see
      this.lure = 14;
      const g = guards.filter((q) => q.id.startsWith('posto') && q.calm && flat(q.pos, car.pos) < 150).sort((a, b) => flat(a.pos, car.pos) - flat(b.pos, car.pos))[0];
      if (g) g.hear(car.spot(V(1.6, 0, 1)), false, world);
    }
    if (this.found || !high) return;
    for (const g of guards) if (g.alive && g.role === 'guard' && g.mood !== 'combat' && flat(g.pos, car.pos) < (lights ? 26 : 15) && Math.cos(Math.atan2(car.pos.x - g.pos.x, car.pos.z - g.pos.z) - g.yaw) > 0.2 && this.s.level.clear(g.head, car.pos.clone().setY(car.pos.y + 1.95))) {
      this.found = true;
      this.say(g, POST.found);
      for (const q of guards) if (q.id.startsWith('posto') && q.calm) q.warn(car.pos.clone().add(V((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 8)), world);
      break;
    }
  }
}
