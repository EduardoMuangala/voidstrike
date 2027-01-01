import * as THREE from 'three';
import { Herd, Pasture } from './cattle';
import type { CheckDef } from './checks';
import type { Drive } from './drive';
import type { Guard } from './guard';
import type { Action, Local, Mission, Stage } from './mission';
import { HERD, POST } from './post';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The place on the road that is closed for the auction. */
const ZONE = 'Barreira do leilão';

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
  /** The oxen, and where on their way the barrier and the gate of the house are. */
  private herd: Herd | null = null;
  /** Those that only graze: in the meadow of the house, and down by the village. */
  private idle: Pasture;
  private gear: THREE.Object3D[] = [];
  private bar = 0;
  private door = 0;
  private knock = 0;
  private wasHot = false;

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
    car.onHit = (g, v) => { const push = new THREE.Vector3(Math.sin(car.yaw), 0.35, Math.cos(car.yaw)).multiplyScalar(Math.min(9, Math.abs(v) * 0.8) * Math.sign(v)); g.fall('ko', g.head, push, s.world); s.noise(this.at, 30, true); if (g.role !== 'civil') this.m.boom(this.at); };
    // the hat and the stick wait beside the vests, until somebody puts them on
    if (m.def.uses?.some((u) => u.id === 'colete')) { const hat = s.thing('chapeu'), pole = s.thing('cajado'); hat.position.set(213.02, -18.30, -134.30); hat.rotation.set(1.35, 0, 0.12); pole.position.set(213.62, -19.94, -134.02); pole.rotation.set(-0.19, 0.4, 0.05); this.gear = [hat, pole]; for (const o of this.gear) o.updateMatrixWorld(true); }
    this.idle = new Pasture(s, (s.level.data.props ?? []).filter((q) => q.m === 'boi' || q.m === 'boi2'));
    if (m.def.herd) {
      this.herd = new Herd(m.def.herd, s, (u) => car.at(u), m.level.n);
      this.bar = this.herd.along(this.at).u;
      this.door = this.herd.along({ x: 0, z: -43.5 }).u;
      this.herd.onStuck = () => m.note(m.suit === 'cantoneiro' ? 'Um dos bois fincou os pés. Chega-te a ele e toca-lhe com o cajado (V).' : 'Um dos bois fincou os pés. Chega-te a ele e dá-lhe uma palmada (V).', 6);
      this.herd.onTap = () => s.player.tap();
    }
    const home = m.def.exits.find((x) => x.car);
    car.onLeave = () => { const p = car.spot(V(1.6, 0, 0.1)); if (home) home.at = [p.x, p.z]; };
    car.onLeave();
  }
  private who(id: string) { const g = this.s.guards.find((q) => q.id === id); return g?.alive && g.mood !== 'held' ? g : undefined; }
  place(id: string) {
    if (id === 'bois' && this.herd) { const q = (this.herd.stuck ?? this.herd.tail).o.position; return q.clone().setY(q.y + 2.1); }
    return id === 'jipe' ? this.car.pos.clone().setY(this.car.pos.y + 1.9) : null;
  }
  /** Are the oxen past the barrier? */
  get driven() { return !!this.herd && this.herd.tail.u > this.bar + 4; }
  /** Nobody searches a road mender who comes along behind four oxen. */
  waves(d: CheckDef) { return d.id === 'posto' && this.m.suit === 'cantoneiro' && this.herd && this.m.done.has('bois:meus') && this.herd.near(this.at).l < 16 ? HERD.pass : null; }
  loud(at: THREE.Vector3) { this.herd?.scare(at, 45); }
  /** Nothing in the tank yet. */
  private get dry() { const t = this.m.def.tank; return !!t && !this.m.done.has(t); }
  private get post() { return this.who('posto1') ?? this.who('posto2') ?? this.who('posto3'); }
  private get calm() { return this.m.hot <= 0 && !this.m.shady; }
  private say(g: Guard, text: string, now = true) { this.m.aloud(g, text, now, true); }
  private get through() { return this.m.checks.passed('posto'); }
  save() { return { s: this.car.s, d: this.car.d, covered: Number(this.car.covered), herd: this.herd?.lead ?? 0 }; }
  load(k: Record<string, number>) { this.car.move(k.s, k.d); this.car.covered = !!k.covered; if (k.herd > 9) this.herd?.move(k.herd); }
  get moving() { return this.car.state === 'in' && Math.abs(this.car.v) > 0.5; }

  actions(): Action[] {
    const { player, snd } = this.s, { car, m } = this, out: Action[] = [];
    if (player.hp <= 0) return out;
    const here = player.pos;
    if (this.herd) out.push(...this.herd.actions());
    if (car.state === 'in') { if (Math.abs(car.v) < 1.2) out.push({ key: 'V', label: 'Sair do jipe', at: here, reach: 9, plain: true, run: () => car.exit() }); }
    // once everything is done the jeep is the way home
    else if (car.near(here) && !m.clear) {
      if (this.dry && m.has.has('gasolina')) { out.push({ key: 'V', label: 'Deitar a gasolina no depósito', at: car.pos, reach: 4, hold: 2.4, plain: true, run: () => { m.has.delete('gasolina'); m.flag(m.def.tank!); m.note('Depósito cheio. Já podes subir a serra.'); } }); return out; }
      out.push({ key: 'V', label: car.covered ? 'Tirar a lona e entrar' : 'Entrar no jipe', at: car.pos, reach: 4, hold: car.covered ? 1.6 : 0, plain: true, run: () => { if (this.dry) { snd.locker(); m.note('O motor roda, mas não pega. O depósito está seco.'); return; } car.enter(); if (!m.done.has('volante')) { m.done.add('volante'); m.note('W acelera, S trava, A e D viram, Espaço é o travão de mão. F são os faróis, H a buzina.', 6); } } });
      if (!car.covered) out.push({ key: 'X', label: 'Tapar o jipe com a lona', at: car.pos, reach: 4, hold: 2.2, plain: true, run: () => { car.covered = true; car.lights = false; snd.rustle(); m.note('Assim parece carga. Quem passar nem olha duas vezes.'); } });
      if (this.s.known && !this.dry && !m.done.has('volante') && car.s < 80) out.push({ key: 'X', label: 'Saltar para a pedreira, lá em cima', at: car.pos, reach: 4, hold: 1.1, plain: true, run: () => { car.move(m.def.ride!.gate - 104, -2.9); const q = car.spot(V(-1.7, 0, 0.3)); player.pos.set(q.x, this.s.level.ground(q.x, q.z), q.z); player.yaw = car.yaw; } });
    }
    return out;
  }

  cover(g: Guard, dist: number): number | null {
    if (!this.calm) return null;
    // a driver with his lights on hides nothing
    void g;
    if (this.car.state === 'in' && this.m.zone.name === ZONE && !this.through) return this.car.lights ? 0 : dist < 14 ? 0.5 : 0.2;
    return null;
  }
  /** The oxen, and those who are waiting for them. */
  private drove(dt: number) {
    const h = this.herd, { m, car } = this, p = this.s.player.pos;
    if (!h) return;
    const vest = m.suit === 'cantoneiro', in_ = m.done.has('portao:bois');
    h.mine = m.done.has('bois:meus') && !this.s.player.free;
    h.stick = vest && this.s.player.away;
    if (m.hot > 0 && !this.wasHot) h.scare(p, 30);
    this.wasHot = m.hot > 0;
    // the barrier goes up for them, if whoever walks behind them looks like it
    if (vest && this.calm && this.post && h.mine && h.near(this.at).l < 9 && flat(p, this.at) < 22) this.open = Math.max(this.open, 3);
    h.stop = h.tail.u < this.bar && this.open <= 0 && !car.gate.broken && !!this.post ? this.bar - 4.5 : in_ ? 1e9 : this.door - 5;
    if (car.state === 'in' && Math.abs(car.v) > 1.5) { const f = V(Math.sin(car.yaw), 0, Math.cos(car.yaw)).multiplyScalar(Math.sign(car.v) * 1.9).add(car.pos); if (h.near(f).l < 1.7) { car.vel.multiplyScalar(-0.25); h.scare(car.pos, 12); m.note('Cuidado com os bois! Mais vale deixares o jipe e ires a pé atrás deles.', 5); } }
    // ---- the man at the gate has been told to expect them
    const reis = this.who('portao1');
    if (!in_ && h.lead > this.door - 9 && reis?.calm && this.calm && flat(p, reis.pos) < 20 && (this.knock -= dt) < 0) {
      this.knock = 14;
      if (vest) { this.say(reis, HERD.gate); m.flag('portao:bois'); m.flag('portao:entrou'); m.free.add('Quinta da Serra'); m.free.add('Garagem'); }
      else this.say(reis, HERD.who);
    }
    if (this.driven && !m.done.has('bois:passaram')) m.flag('bois:passaram');
    if (h.home && !m.done.has('bois:entregues')) { m.flag('bois:entregues'); m.story.earn(6000); m.note('Os bois ficaram a pastar no jardim do VIP. O Reis pagou-te o combinado.', 6); }
    h.update(dt);
  }
  /** How well someone at the wheel is seen, or null on foot. */
  get visible() { const c = this.car; return c.state === 'in' ? (c.lights ? 1.35 : 0.26 + Math.min(0.3, Math.abs(c.v) * 0.03)) : null; }

  update(dt: number) {
    const { player, world, guards } = this.s, { car, m } = this, p = player.pos, post = this.post, gate = car.gate;
    this.t += dt;
    this.idle.update(dt);
    for (const o of this.gear) o.visible = !m.worn.has('cantoneiro');
    // driven far enough with nothing left to do
    if (car.state === 'in' && m.clear && !m.over && (car.s < 700 || car.s > 1211)) { m.leave(); return; }
    // ---- the barrier goes up for whoever has been searched
    if (this.through && this.calm && post && flat(p, this.at) < 11) this.open = 5;
    gate.want = (this.open -= dt) > 0 ? 1 : 0;

    this.drove(dt);

    // ---- headlights are seen from above, an engine in the dark is heard
    const lights = car.lights && (car.state === 'in' || !car.covered), up = car.s > 560 && car.s < m.def.ride!.gate;
    if (lights && up && !this.known && car.state === 'in' && post) {
      if ((this.lit += dt) > 6) {
        this.known = true;
        this.s.hud.say('Rádio deles', POST.car, undefined, false, () => this.s.snd.line(['g1'], POST.car, { radio: true }));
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
