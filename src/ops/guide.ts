import * as THREE from 'three';
import type { Mission, Stage } from './mission';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** What the voice in the ear says when something is about to go wrong. Always recorded, always short. */
export const GUIDE = {
  near: ['Cuidado. Com essa roupa, aí dentro reparam em ti.', 'Se entras aí, mandam-te sair. Pensa primeiro.'],
  grave: ['Aí não. Se te virem, atacam logo.', 'Pára. Nessa zona não fazem perguntas.'],
  check: ['À frente revistam toda a gente. Com armas não passas.'],
  camera: ['Há uma câmara aí à frente. Passa quando ela virar.'],
  watched: ['Estão a olhar para ti. Afasta-te devagar.', 'Aquele homem reparou em ti. Não corras.'],
  gun: ['Guarda a arma. Assim vê-te toda a gente.'],
  body: ['Esse corpo vê-se de longe. Esconde-o.'],
  loud: ['Devagar. Estás a fazer barulho.'],
  burnt: ['Já conhecem essa roupa. Muda, ou não te deixes ver.'],
  cover: ['Estão a disparar. Põe uma parede entre ti e eles.'],
  calm: ['Já ninguém anda à tua procura. Respira.'],
};
type Tip = keyof typeof GUIDE;
/** Seconds before the same thing is said again; what is said only once is not listed. */
const AGAIN: Partial<Record<Tip, number>> = { near: 80, grave: 60, check: 120, camera: 90, watched: 70, loud: 120, cover: 150, calm: 60, burnt: 200 };

/** Walks along in the player's ear: sees where he is heading and speaks up before it is too late. */
export class Guide {
  private last = new Map<Tip, number>();
  private count = new Map<Tip, number>();
  private quiet = 0;
  private t = 0;
  private slow = 0;
  private was = new THREE.Vector3();
  private hot = false;
  private bodies = new Set<unknown>();
  /** What could not be said because somebody else was talking, and for how long it is still worth saying. */
  private due: Tip | null = null;
  private dueT = 0;
  private m: Mission;
  private s: Stage;
  constructor(m: Mission, s: Stage) { this.m = m; this.s = s; this.was.copy(s.player.pos); }

  /** How far it is to walk there, doors included; far too much when there is no way. */
  private steps(to: THREE.Vector3) {
    let l = 0, at = this.s.player.pos;
    const way = this.s.level.path(at, to);
    for (const q of way) { l += flat(at, q); at = q; }
    return way.length ? l : 99;
  }

  /** Says one of the lines, unless that has just been said. */
  tell(k: Tip) {
    const { m, s } = this, before = this.last.get(k);
    if (!m.level.guide || m.story.talking || s.riddle.open) return false;
    if (before !== undefined && (AGAIN[k] === undefined || this.t - before < AGAIN[k]!)) return false;
    if (this.quiet > 0 || s.hud.heard) { if (this.dueT <= 0) { this.due = k; this.dueT = 5; } return false; }
    this.dueT = 0;
    const n = this.count.get(k) ?? 0, list = GUIDE[k];
    this.count.set(k, n + 1);
    this.last.set(k, this.t);
    this.quiet = 9;
    // a danger is worth more than a note on the screen
    m.tellMe({ who: 'Imbondeiro', text: list[n % list.length] }, true);
    return true;
  }

  update(dt: number) {
    this.t += dt;
    this.quiet -= dt;
    this.dueT -= dt;
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.4;
    if (this.due && this.dueT > 0 && !this.s.hud.heard && this.quiet <= 0) { const k = this.due; this.due = null; if (this.tell(k)) return; }
    const { m, s } = this, p = s.player, go = p.pos.clone().sub(this.was).setY(0), moved = go.length();
    this.was.copy(p.pos);
    if (m.over || p.hp <= 0) return;
    const hot = m.hot > 0;
    if (this.hot && !hot) this.tell('calm');
    this.hot = hot;
    if (hot) { if (s.guards.some((g) => g.mood === 'combat' && g.sees)) this.tell('cover'); return; }
    // ---- a gun in his clothes, and a search in front of him
    if (m.armed && m.checks.near(p.seat ? 40 : 9) && this.tell('check')) return;
    if (p.seat) return;
    // ---- where the next steps lead
    if (moved > 0.25 && moved < 4) {
      const ahead = p.pos.clone().addScaledVector(go.divideScalar(moved), 4.6), z = m.zoneAt(ahead);
      if (z !== m.zone && !m.fits(z) && (m.fits(m.zone) || (z.grave && !m.zone.grave)) && this.steps(ahead) < 8 && this.tell(z.grave ? 'grave' : 'near')) return;
      for (const c of m.def.cams ?? []) {
        const x = p.pos.x - c.at[0], q = p.pos.z - c.at[2], l = Math.hypot(x, q), r = c.reach ?? 13;
        if (l < r + 2.5 && l > 3 && Math.abs(p.pos.y - c.at[1] + 2) < 3 && Math.abs(Math.atan2(Math.sin(Math.atan2(x, q) - c.turn), Math.cos(Math.atan2(x, q) - c.turn))) < c.sweep + 0.7 && !m.fits(m.zoneAt(p.pos)) && this.tell('camera')) return;
      }
    }
    // ---- who is looking
    const eyes = s.guards.filter((g) => g.alive && !g.hidden && (g.role === 'guard' || g.role === 'chief'));
    if (eyes.some((g) => g.calm && g.notice > 0.3 && g.sees) && this.tell('watched')) return;
    if (m.showing && eyes.some((g) => flat(g.pos, p.pos) < 26) && this.tell('gun')) return;
    if (m.burnt.has(m.suit) && eyes.some((g) => flat(g.pos, p.pos) < 30) && this.tell('burnt')) return;
    if (moved > 1.7 && !m.fits(m.zone) && eyes.some((g) => g.calm && flat(g.pos, p.pos) < 15) && this.tell('loud')) return;
    // ---- what was left lying about
    for (const g of s.guards) if (!g.alive && !g.hidden && !g.found && !g.away && !this.bodies.has(g) && !m.carrying && flat(g.pos, p.pos) > 5 && flat(g.pos, p.pos) < 30) { this.last.delete('body'); if (this.tell('body')) this.bodies.add(g); return; }
  }
}
