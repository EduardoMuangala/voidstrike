import * as THREE from 'three';
import type { Guard } from './guard';
import type { Mission, Stage } from './mission';
import { TARGET_LINES } from './missions';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Something the target looks for at one of his places, and what he says when it is gone. */
export interface Miss { tag: string; item: string; say: string }

/**
 * What the other side makes of what it sees: who does not answer the radio any more, which door should be shut,
 * whose face turns up too often, what is missing from a desk, and where nobody goes alone after an alarm.
 */
export class Wits {
  private rollT = 70;
  private doorT = 2;
  private faceT = 0;
  private warned = false;
  private aloneT = 0;
  private gone = new Set<string>();
  private missT = 0;
  private dark = false;
  private open = new Set<unknown>();
  /** Places he does not go to any more. */
  private shy = false;
  private m: Mission;
  private s: Stage;
  constructor(m: Mission, s: Stage) { this.m = m; this.s = s; }

  private get men() { return this.s.guards.filter((g) => (g.role === 'guard' || g.role === 'chief') && !g.away); }
  /** Whoever is free and closest to a place. */
  private nearest(p: { x: number; z: number }, far = 60) { return this.men.filter((g) => g.alive && g.calm && g.range < 40 && !g.ward && flat(g.pos, p) < far).sort((a, b) => flat(a.pos, p) - flat(b.pos, p)); }
  private heard(g: Guard, r = 26) { return flat(g.pos, this.s.player.pos) < r; }

  update(dt: number) {
    const { m, s } = this, { world, player, level } = s, T = s.targets[0], k = m.level.wits;
    if (!k || m.over || player.hp <= 0) return;
    const quiet = m.hot <= 0;

    // ---- every so often somebody asks who is still there
    if (quiet && (this.rollT -= dt) <= 0) {
      this.rollT = k.roll * (0.8 + Math.random() * 0.5);
      const lost = this.men.find((g) => !g.alive && !g.found && !g.missed);
      const to = lost && this.nearest(lost.stop)[0];
      if (lost && to) { lost.missed = true; s.bark(to, 'roll', true); to.wary = true; to.warn(new THREE.Vector3(lost.stop.x, level.ground(lost.stop.x, lost.stop.z), lost.stop.z), world); }
    }
    // ---- a door that is always shut, and now is not
    if (quiet && (this.doorT -= dt) <= 0) {
      this.doorT = 1.1;
      for (const o of s.things.doors) {
        if (!o.data.lock || !o.mine || o.k < 0.4 || this.open.has(o)) continue;
        const g = this.men.find((q) => q.alive && q.calm && !q.ward && flat(q.pos, o.mid) < 6.5 && Math.abs(q.pos.y - o.mid.y) < 2 && Math.cos(Math.atan2(o.mid.x - q.pos.x, o.mid.z - q.pos.z) - q.yaw) > 0.35 && level.clear(q.head, o.mid));
        if (!g) continue;
        this.open.add(o);
        s.bark(g, 'door', true);
        g.warn(o.mid.clone(), world);
      }
    }
    if (!T?.alive || T.away || T.fleeing) return;

    // ---- after an alarm he keeps away from lonely places
    if (m.hot > 0 && !this.shy) { this.shy = true; for (const e of m.def.edges ?? []) T.skip.add(e.tag); for (const g of this.men) if (g.ward === T) for (const e of m.def.edges ?? []) g.skip.add(e.tag); }
    // ---- in the dark he waits where there is a door between him and the rest
    if (!m.powered !== this.dark && T.calm) {
      this.dark = !m.powered;
      T.refuge = this.dark ? T.safe : null;
      if (this.dark && this.heard(T, 18)) m.aloud(T, TARGET_LINES.dark, true, true);
    }
    if (!T.calm) return;
    // ---- his man is not where he always is
    const man = this.men.find((g) => g.ward === T);
    if (man && !man.alive) {
      if (T.there) this.aloneT += dt;
      if (this.aloneT > k.alone) {
        this.aloneT = 0;
        const to = this.nearest(T.pos)[0];
        man.ward = null;
        if (to) { if (this.heard(T)) m.aloud(T, TARGET_LINES.alone, true, true); to.ward = T; to.skip = new Set(T.skip); to.reroute(man.stops); if (!man.found) { man.missed = true; const o = this.nearest(man.stop)[1]; o?.warn(new THREE.Vector3(man.stop.x, level.ground(man.stop.x, man.stop.z), man.stop.z), world); } }
      }
    }
    // ---- something that lay on his desk
    const miss = T.there ? m.def.misses?.find((q) => q.tag === T.stop.tag && m.has.has(q.item) && !this.gone.has(q.item)) : undefined;
    if (miss && (this.missT += dt) > 5) {
      this.missT = 0;
      this.gone.add(miss.item);
      if (this.heard(T, 30)) m.aloud(T, miss.say, true, true);
      for (const g of this.nearest(T.pos).slice(0, 2)) { g.wary = true; g.warn(T.pos.clone(), world); }
      for (const e of m.def.edges ?? []) T.skip.add(e.tag);
      m.note('Deu pela falta. Agora já não vai sozinho a lado nenhum.', 5);
    } else if (!miss) this.missT = 0;
    // ---- the same face, again and again
    if (k.face && !this.warned && quiet) {
      const d = flat(T.pos, player.pos), works = m.zone.suits?.includes(m.suit) ? 0.35 : 1;
      if (d < 7 && Math.abs(T.pos.y - player.pos.y) < 2 && Math.cos(Math.atan2(player.pos.x - T.pos.x, player.pos.z - T.pos.z) - T.yaw) > -0.1 && level.clear(T.head, player.eye)) this.faceT += dt * works;
      if (this.faceT > k.face) {
        this.warned = true;
        m.aloud(T, TARGET_LINES.face, true, true);
        const g = man?.alive ? man : this.nearest(T.pos)[0];
        g?.warn(player.pos.clone(), world);
        m.burnt.add(m.suit);
        m.note('O madié já ficou com a tua cara. Afasta-te, ou muda de roupa.', 5);
      }
    }
  }
}
