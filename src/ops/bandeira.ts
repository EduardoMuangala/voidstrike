import type { Guard, Trek } from './guard';
import type { Mission } from './mission';

/**
 * How much he stands out. Not guards alone notice a man: a street has eyes, and whoever runs, hides in plain sight, or pokes about where he has
 * no business is remembered. It rises while somebody sees him behave oddly, and sinks while he is nobody in particular. It is a warning and
 * nothing else: when it is nearly full Imbondeiro rings and says so. It never ends the mission.
 */
const TICK = 0.25;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Guards a mission does without: its people are eyes enough. */
export const SPARE: Record<string, string[]> = {
  maianga: ['patio', 'esquina'],
  saopaulo: ['gelo'],
  rangel: ['patio', 'turma2'],
  mussulo: ['praia2', 'extra'],
  luanda: ['porta2', 'pista', 'atrio'],
  benguela: ['patio', 'armazem', 'cais2', 'patio2'],
};

/** What makes people look, how fast it fills in the eyes of several (in parts of the whole, a second), and what is to be done about it. */
const WHY = {
  grab: [0.13, 'Viram-te fazer o que não devias', 'Faz isso só quando ninguém estiver a olhar.'],
  gun: [0.12, 'Arma à vista', 'Guarda a arma, antes que alguém grite.'],
  burnt: [0.045, 'Já conhecem essa roupa', 'Troca de roupa num sítio sem ninguém.'],
  zone: [0.04, 'Não és daqui', 'Sai daí com calma, ou veste a roupa certa.'],
  run: [0.032, 'Estás a correr', 'Anda devagar ao pé das pessoas.'],
  sneak: [0.014, 'Agachado à frente de toda a gente', 'Levanta-te e anda como os outros.'],
  wet: [0.014, 'Estás encharcado', 'Afasta-te até secares.'],
} as const;
type Why = keyof typeof WHY;
/** What he says on the telephone. */
const CALL: Partial<Record<Why, string>> = { run: 'Aquele homem reparou em ti. Não corras.', zone: 'Cuidado. Com essa roupa, aí dentro reparam em ti.', burnt: 'Cuidado. Com essa roupa, aí dentro reparam em ti.' };
const HUSH = ['Quem é aquela pessoa? Nunca a vi aqui.', 'Está a dar muita bandeira.', 'Não olhes agora, mas repara bem.'];

export class Bandeira {
  /** 0 is nobody in particular, 1 is the talk of the street. */
  k = 0;
  /** The most it has been. */
  top = 0;
  /** What gives him away at this moment. */
  why: Why | null = null;
  /** When Imbondeiro may ring about it again. */
  private rung = 0;
  private last: Why = 'zone';
  private t = 0;
  private step = 0;
  private hush = 14;
  private looking = new Set<Guard>();
  private m: Mission;
  constructor(m: Mission) { this.m = m; }

  /** A game that is taken up again does not begin on the brink. */
  recall(k = 0, top = 0) { this.k = Math.min(0.4, k); this.top = top; this.step = this.k > 0.3 ? 1 : 0; }
  /** Something happened that gets about. */
  bump(by: number) { const q = this.m.level.n > 1 ? 1.25 : this.m.level.n < 1 ? 0.7 : 1; this.k = Math.min(1, this.k + by * q); this.top = Math.max(this.top, this.k); }
  /** Another man, as far as anybody can tell who did not see him change. */
  fresh() { if (!this.eyes().n) this.k = Math.max(0, this.k - 0.35); }

  /** Who sees him, and how many of them that makes. Passers-by count for half. */
  private eyes(): { n: number; who: Guard[] } {
    const { player: p, guards, level, world } = this.m.s;
    if (world.leafy) return { n: 0, who: [] };
    const who = guards.filter((g) => {
      if (!g.alive || g.hidden || g.away || g.bed || g.mood === 'held' || Math.abs(g.pos.y - p.pos.y) > 2.6) return false;
      const d = flat(g.pos, p.pos); if (d > 15) return false;
      if (d > 2.2 && Math.cos(Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) - g.yaw) < 0.15) return false;
      return level.clear(g.head, p.eye) && world.veil(g.head, p.eye) > 0.35;
    });
    return { n: who.length + Math.min(4, this.m.s.folk?.(p.pos, 8) ?? 0) * 0.5, who };
  }
  /** What he does that people would talk about, the worst of it first. */
  private cause(): Why | null {
    const m = this.m, p = m.s.player;
    if (m.caught) return 'grab';
    if (m.showing) return 'gun';
    if (m.burnt.has(m.suit)) return 'burnt';
    // somebody runs away from him: everybody can see why he is running
    const chase = m.s.guards.some((g) => { const t = g.trek as Trek | null; return !!t && !t.done && t.speed > 3; });
    // whoever was hired to carry something here has his reasons to be here
    if (!m.welcome && !m.story.job && !chase) return 'zone';
    if (p.speed > 3.3 && !m.story.job && !chase) return 'run';
    if (p.low > 0.6) return 'sneak';
    return p.soaked > 0 && m.zone.suits ? 'wet' : null;
  }

  update(dt: number) {
    const m = this.m, { hud, player: p } = m.s;
    if (m.over) { hud.flag(null); this.calm(); return; }
    if ((this.t += dt) < TICK) return;
    const d = this.t; this.t = 0;
    const idle = m.story.talking || m.s.riddle.open || !!p.seat || p.hp <= 0 || m.checks.busyNow, seen = this.eyes(), hot = m.hot > 0;
    this.why = idle ? null : this.cause();
    if (this.why && seen.n > 0) {
      // one pair of eyes is one story; five are a rumour. During an open alarm he is hunted anyway
      const w = WHY[this.why][0] * (this.why === 'zone' && m.trusted ? 0.45 : 1) * (this.why === 'run' && !m.zone.suits ? 0.6 : 1);
      this.last = this.why;
      // running down a public street makes heads turn, and no more than that: it takes something else to give him away
      const open = this.why === 'run' && !m.zone.suits && !m.zone.grave, most = m.level.n > 1 ? 0.84 : 0.58;
      if (!open || this.k < most) this.bump(w * Math.min(1.6, 0.45 + seen.n * 0.25) * (hot ? 0.25 : 1) * d);
    } else if (!idle && !hot) this.k = Math.max(0, this.k - d * (seen.n >= 2 && !this.why ? 0.016 : seen.n ? 0.009 : 0.012));
    this.stare(seen.who);
    // ---- what he is told, once on the way up
    const at = this.k > 0.85 ? 3 : this.k > 0.6 ? 2 : this.k > 0.3 ? 1 : 0, tip = WHY[this.last];
    if (at > this.step) {
      m.note(at === 1 ? `Já olham para ti. ${tip[2]}` : at === 2 ? `Andam a desconfiar de ti. ${tip[2]}` : `Estás a ser pouco discreto. ${tip[2]}`, at === 3 ? 7 : 5);
      // with people after him already, or nobody at the other end, there is nothing to ring about
      if (at === 3 && !hot && !m.lone && m.time > this.rung) { this.rung = m.time + 60; m.phone([CALL[this.last] ?? 'Estão a olhar para ti. Afasta-te devagar.']); }
    }
    if (at > this.step || this.k < [0, 0.2, 0.5, 0.75][this.step]) this.step = at;
    hud.flag(this.k, this.why && seen.n > 0 ? WHY[this.why][1] : '', at);
  }
  /** People turn their heads after him, and one of them says it aloud. */
  private stare(who: Guard[]) {
    const p = this.m.s.player.pos;
    for (const g of this.looking) if (this.k < 0.4 || !who.includes(g)) { g.stare = null; this.looking.delete(g); }
    if (this.k < 0.45) return;
    for (const g of who) if (g.role === 'civil' && g.calm && g.chat === null && flat(g.pos, p) < 8) { g.stare = Math.atan2(p.x - g.pos.x, p.z - g.pos.z); this.looking.add(g); }
    if (this.k > 0.55 && (this.hush -= TICK) <= 0 && !this.m.s.hud.speaking) { const g = [...this.looking][0]; if (g) { this.hush = 26; this.m.aloud(g, HUSH[Math.floor(Math.random() * HUSH.length)]); } }
  }
  private calm() { for (const g of this.looking) g.stare = null; this.looking.clear(); }
}
