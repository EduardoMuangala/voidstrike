import type { Guard } from './guard';
import type { Prompt } from './hud';
import type { Action, Mission, Stage } from './mission';
import { POST } from './post';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** A place where people are stopped and searched. Nobody gets through with a gun. */
export interface CheckDef {
  id: string;
  at: [number, number];
  /** Metres from it at which one is stopped. */
  r: number;
  /** Which way those who are to be stopped come from. */
  from: [number, number];
  /** Who does the searching, by order. */
  men: string[];
  /** Zones that are open to whoever has been searched. */
  opens: string[];
  /** Clothes that are waved through, gun and all; and clothes without which nobody is even searched. */
  known?: string[];
  need?: string[];
  /** Something one has to carry besides the clothes. */
  card?: string;
  /** Something to show that does as well as the right clothes. */
  pass?: string;
  /** The card that is asked for here, and clothes that need not show it. */
  asks?: string;
  friends?: string[];
  /** Things nobody gets through with, unless he wears one of these. */
  bans?: Record<string, string[]>;
  /** Said once, well before one gets there. */
  warn: string;
}
/** What is said at a search. Recorded in the voices of all guards. */
export const SEARCH = {
  search: 'Alto. Revista. Fica quieto.',
  clean: 'Está limpo. Podes passar.',
  gun: 'Ele tem uma arma! Agarrem-no!',
  still: 'Quieto, já disse!',
  back: 'Ei! Volta aqui! Falta a revista!',
  known: 'Passa, colega.',
  pass: 'Mostra lá esse papel. Está em ordem.',
  card: 'E o crachá? Sem crachá não passas.',
  ban: 'Xé! E isto no saco, é o quê? Agarrem esse gajo!',
};
interface Post { d: CheckDef; state: 'idle' | 'ask' | 'search' | 'done'; t: number; patience: number; told: boolean; rest: number; face?: number }

/** The searches of a mission. */
export class Checks {
  list: Post[];
  private m: Mission;
  private s: Stage;
  /** Hears who has been let through, and who was caught. */
  onPass?: (id: string) => void;
  constructor(defs: CheckDef[], m: Mission, s: Stage) { this.m = m; this.s = s; this.list = defs.map((d) => ({ d, state: 'idle', t: 0, patience: 0, told: false, rest: 0 })); }

  /** The first of the men who is still on his feet and has not heard of any trouble. */
  man(p: Post): Guard | undefined { for (const id of p.d.men) { const g = this.s.guards.find((q) => q.id === id); if (g?.alive && g.calm && flat(g.pos, { x: p.d.at[0], z: p.d.at[1] }) < 14) return g; } return undefined; }
  private outside(p: Post) { const q = this.s.player.pos; return (q.x - p.d.at[0]) * p.d.from[0] + (q.z - p.d.at[1]) * p.d.from[1]; }
  /** Has he got the player in front of his eyes, not behind a wall or below a ledge? */
  private spots(g: Guard) { const { level, player } = this.s; return level.clear(g.head, player.eye) || level.clear(g.head, player.eye.clone().setY(player.eye.y - 0.4)); }
  /** Is this guard busy with the player? */
  busy(g: Guard) { return this.list.some((p) => (p.state === 'ask' || p.state === 'search') && p.d.men.includes(g.id)); }
  /** Is he being stopped or searched at this moment? */
  get busyNow() { return !!this.active; }
  get active() { return this.list.find((p) => p.state === 'ask' || p.state === 'search') ?? null; }
  /** Is there a search close by that the player has yet to get past? */
  get ahead() { return this.m.hot <= 0 && this.list.some((p) => p.told && p.state === 'idle' && flat(this.s.player.pos, { x: p.d.at[0], z: p.d.at[1] }) < p.d.r + 26 && this.outside(p) > 0); }
  /** Is the player about to walk into a search? */
  near(d: number) { return this.m.hot <= 0 && this.list.some((p) => p.state === 'idle' && flat(this.s.player.pos, { x: p.d.at[0], z: p.d.at[1] }) < p.d.r + d && this.outside(p) > 0 && !!this.man(p)); }
  passed(id: string) { return this.list.some((p) => p.d.id === id && p.state === 'done'); }

  actions(): Action[] {
    const p = this.active;
    return p?.state === 'ask' ? [{ key: 'X', label: 'Dizer que te esqueceste do cartão, e voltar para trás', at: this.s.player.pos, reach: 9, plain: true, run: () => this.turn(p) }] : [];
  }
  /** How far the search has got, for the bottom of the screen. */
  prompt(): Prompt | null { const p = this.active; return p?.state === 'search' ? { key: '•••', label: 'Estão a revistar-te. Não te mexas', k: Math.min(1, p.t / this.long) } : null; }
  private get long() { return this.s.player.seat ? 4.2 : 2.8; }

  /** Nobody minds a man who turns round and goes to fetch what he has forgotten. */
  private turn(p: Post) { p.state = 'idle'; p.rest = 12; const g = this.man(p); if (g) g.stare = null; this.m.note('Está bem, vai lá buscá-lo. Afasta-te da barreira, e volta com um cartão ou uma guia.', 5); }
  private say(g: Guard, text: string) { this.m.aloud(g, text, true, true); }
  private search(p: Post, g: Guard) { p.state = 'search'; p.t = 0; p.patience = 9; this.say(g, SEARCH.search); }
  private caught(p: Post, g: Guard, line: string | null) { p.state = 'idle'; p.rest = 1e9; if (line) this.say(g, line); this.m.boom(this.s.player.pos); g.alert(this.s.world); }
  private pass(p: Post, g: Guard | undefined, line: string | null) { p.state = 'done'; for (const z of p.d.opens) this.m.free.add(z); if (g && line) this.say(g, line); this.onPass?.(p.d.id); }

  update(dt: number) {
    const { player } = this.s, m = this.m, still = player.seat ? !this.m.local?.moving : player.speed < 0.7;
    for (const p of this.list) {
      const d = p.d, off = flat(player.pos, { x: d.at[0], z: d.at[1] }), side = this.outside(p), rise = Math.abs(player.pos.y - this.s.level.ground(...d.at));
      if (p.state === 'done') continue;
      const g = this.man(p), calm = m.hot <= 0 && !m.shady;
      // a warning in good time, for whoever has something to hide; sooner for those who come by car
      if (!p.told && off < d.r + (player.seat ? 95 : 26) && rise < 11 && side > 0 && calm) { p.told = true; m.note(d.warn, 7); m.jot({ title: 'Revista à frente', text: d.warn }, true); }
      if ((p.rest -= dt) > 0 || rise > 1.3) continue;
      if (!calm || !g) { p.state = 'idle'; continue; }
      const face = Math.atan2(player.pos.x - g.pos.x, player.pos.z - g.pos.z);
      if (p.state !== 'idle') g.stare = face; else if (g.stare !== null && !this.busy(g)) g.stare = null;
      if (p.state === 'idle') {
        if (off > d.r || side < -0.6) {
          // walked past without stopping
          if (off < d.r + 1.5 && side < -0.6 && p.patience > 0 && this.spots(g)) { p.patience = 0; this.say(g, SEARCH.back); g.warn(player.pos, this.s.world); p.rest = 6; }
          continue;
        }
        if (!this.spots(g)) continue;
        // who wears the clothes of everything that lies behind has every right to go there
        const own = m.suit !== m.def.own && !d.card && d.opens.length > 0 && d.opens.every((n) => m.def.zones.some((z) => z.name === n && z.suits?.includes(m.suit)));
        if (d.known?.includes(m.suit) || own) { this.pass(p, g, SEARCH.known); continue; }
        // whoever comes with a good reason for all to see is waved through
        const wave = m.local?.waves?.(d);
        if (wave) { this.pass(p, g, wave); continue; }
        const shows = !!d.pass && m.has.has(d.pass);
        if (d.need && !d.need.includes(m.suit) && !shows) { p.patience = 1; continue; }
        if (d.card && !m.has.has(d.card)) { p.patience = 1; p.rest = 7; this.say(g, SEARCH.card); continue; }
        if (shows && !d.need?.includes(m.suit)) this.say(g, SEARCH.pass);
        if (d.asks && !shows && !d.friends?.includes(m.suit)) { if (m.has.has(d.asks)) { this.say(g, POST.pass); this.search(p, g); } else { p.state = 'ask'; p.patience = 20; this.say(g, SEARCH.card); m.note('Pedem um cartão, ou uma guia de entrega. Sem isso não passas.', 5); } } else this.search(p, g);
        continue;
      }
      if (p.state === 'ask' && off > d.r + 1 && side > 0) { p.state = 'idle'; p.rest = 4; g.stare = null; continue; }
      if (off > d.r + 5 || side < -1.4) { p.state = 'idle'; p.rest = 5; this.say(g, SEARCH.back); g.warn(player.pos, this.s.world); continue; }
      if (p.state === 'ask') { if ((p.patience -= dt) < 0) { p.state = 'idle'; p.rest = 10; this.say(g, SEARCH.card); g.warn(player.pos, this.s.world); } continue; }
      // ---- hands up, and nobody moves
      if (still) p.t += dt; else if ((p.patience -= dt * 2.2) < 5.5 && p.patience > 0 && p.t > 0) { p.t = 0; this.say(g, SEARCH.still); } else if (p.patience <= 0) { p.state = 'idle'; p.rest = 6; g.stare = null; this.say(g, SEARCH.back); g.warn(player.pos, this.s.world); m.note('Na revista, fica parado até ele acabar. Volta atrás e tenta outra vez.', 5); continue; }
      if (p.t < this.long) continue;
      if (m.armed) { this.caught(p, g, SEARCH.gun); continue; }
      if (Object.entries(d.bans ?? {}).some(([id, suits]) => m.has.has(id) && !suits.includes(m.suit))) { this.caught(p, g, SEARCH.ban); continue; }
      g.stare = null;
      this.pass(p, g, SEARCH.clean);
    }
  }
}
