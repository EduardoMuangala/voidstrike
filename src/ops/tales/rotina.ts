import type { Guard, Stop } from '../guard';
import type { Mission } from '../mission';
import { man } from './ajuda';

/**
 * The day of somebody who has something in his pocket. He eats alone in his room, lies down, sleeps, and goes back to work; Imbondeiro follows him from
 * above and rings at every step. Each part takes exactly as long as is said on the telephone, and a clock on the screen counts it down.
 */
export interface Routine {
  who: string; /** What he has on him. */ card: string;
  /** The name of the room on the map, and the floor of it. */
  room: string; box: [x0: number, x1: number, z0: number, z1: number];
  eat: Stop; bed: { x: number; y: number; z: number; yaw: number }; /** Where he stands when he gets up. */ up: [number, number];
  /** Is there anything left to get from him? */
  over: (m: Mission) => boolean;
}
/** Seconds: to walk there and eat, until he sleeps, asleep, and at work before he comes again. */
export const EATS = 120, DOZES = 90, SLEEPS = 180, WORKS = 150;
const DT = 0.25;
type Phase = 'work' | 'eats' | 'dozes' | 'sleeps';
interface State { phase: Phase; wait: number; seen: number; day: Stop[]; end: boolean }
const states = new WeakMap<Mission, State>();
const state = (m: Mission, r: Routine) => { let s = states.get(m); if (!s) states.set(m, (s = { phase: 'work', wait: 3, seen: 0, day: man(m, r.who)!.stops, end: false })); return s; };
const inside = (p: { x: number; z: number }, b: Routine['box']) => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3];

/** Where he is to be looked for now: the room, or the man himself. */
export function whereabouts(m: Mission, r: Routine): string {
  const s = states.get(m);
  return !s || s.phase === 'work' || inside(m.where, r.box) ? r.who : r.room;
}
export function routine(m: Mission, r: Routine) {
  const g = man(m, r.who); if (!g) return;
  const s = state(m, r);
  if (s.end) return;
  if (r.over(m) || !g.alive || g.tied) { s.end = true; m.phone([]); const rest = s.phase === 'sleeps' ? m.counted : 0; m.uncount(); leave(m, r, g, s, rest); return; }
  const upset = m.hot > 0 || !g.calm;
  if (upset) {
    if (s.phase !== 'work') { s.phase = 'work'; m.uncount(); g.rise(m.s.level, ...r.up); g.reroute(s.day); m.flag('assustou:' + r.who); m.note('O Evaristo assustou-se e saiu do quarto. O Imbondeiro liga-te quando ele voltar.', 6); }
    else if (m.counted) m.uncount();
    s.wait = 25;
    return;
  }
  if (s.phase === 'work') {
    if (m.counted) return;
    if ((s.wait -= DT) > 0 || m.story.talking || m.story.job || m.s.hud.heard) return;
    eats(m, r, g, s, true);
    return;
  }
  const p = m.s.player, here = inside(p.pos, r.box) && Math.abs(p.pos.y - m.s.level.ground(...r.up)) < 1.2;
  if (s.phase === 'dozes') {
    // still awake: a stranger in the room does not go unseen, one of the crew is only told to be quiet
    s.seen = here ? s.seen + DT * (p.speed < 1.2 ? 0.5 : 1) : 0;
    if (s.seen > 1.5) { s.seen = -9999; if (m.welcome) m.aloud(g, 'Fala baixo, mano. Vou só fechar os olhos um bocado.', true); else startle(m, r, g, s, 'Ele ainda estava acordado, e viu-te! Espera que o Imbondeiro diga que dorme.'); }
  } else if (s.phase === 'sleeps' && here && p.speed > 3.3) startle(m, r, g, s, 'Acordaste-o com a corrida! Lá dentro anda-se devagar.');
}
function eats(m: Mission, r: Routine, g: Guard, s: State, first: boolean) {
  s.phase = 'eats';
  m.done.add('sitio:' + r.room);
  g.reroute([r.eat]);
  m.countdown(EATS, 'O Evaristo está a comer no quarto. Aguarda', () => dozes(m, r, g, s));
  const again = m.done.has('satelite:' + r.who); if (first) m.done.add('satelite:' + r.who);
  m.phone(again
    ? ['O Evaristo voltou ao quarto para comer. Aguarda dois minutos, e fica por perto. O quarto está marcado no mapa.']
    : ['Palanca, estou a ver tudo por satélite. Quem tem o cartão do cofre é o Evaristo, o ajudante de camisa amarela.', 'Fez o turno da noite. Vai agora comer ao quarto, sozinho, e a seguir dorme. Aguarda dois minutos, e em seguida vai para lá. Mandei-te a localização: está marcada no mapa.']);
}
function dozes(m: Mission, r: Routine, g: Guard, s: State) {
  s.phase = 'dozes'; s.seen = 0;
  if (Math.hypot(g.pos.x - r.eat.x, g.pos.z - r.eat.z) > 3) g.place(m.s.level, [r.eat]);
  g.lay(r.bed);
  m.countdown(DOZES, 'O Evaristo deitou-se. Adormece em', () => sleeps(m, r, g, s));
  m.phone(['Acabou de comer e deitou-se. Daqui a um minuto e meio está a dormir. Vai já para a porta do quarto, e espera por mim.']);
}
function sleeps(m: Mission, r: Routine, g: Guard, s: State) {
  s.phase = 'sleeps'; g.slept = true;
  m.countdown(SLEEPS, 'O Evaristo está a dormir. Acorda em', () => wakes(m, r, g, s), true);
  m.phone(['Já dorme. Tens três minutos para entrar no quarto, tirar-lhe o cartão e sair. Devagar, sem correr. Vai!']);
}
function wakes(m: Mission, r: Routine, g: Guard, s: State) {
  if (inside(m.where, r.box) && !m.welcome) { startle(m, r, g, s, 'O tempo acabou, e ele deu contigo no quarto!'); return; }
  s.phase = 'work'; s.wait = 0;
  g.rise(m.s.level, ...r.up); g.reroute(s.day);
  m.countdown(WORKS, 'O Evaristo volta ao quarto em', () => { s.wait = 0; });
  m.phone(['O tempo acabou: o Evaristo acordou e voltou ao trabalho. Ou lhe tiras o cartão por trás, na oficina, ou esperas. Daqui a dois minutos e meio volta ao quarto.']);
}
function startle(m: Mission, r: Routine, g: Guard, s: State, text: string) {
  s.phase = 'work'; s.wait = 25; m.uncount();
  m.phone([]); g.rise(m.s.level, ...r.up); g.reroute(s.day); g.fright(m.where.clone(), m.world);
  m.note(text, 6);
}
/** What was wanted is had. Whoever sleeps goes on sleeping for as long as he would have, unless he is tied. */
function leave(m: Mission, r: Routine, g: Guard, s: State, rest: number) {
  if (!g.alive || g.tied) return;
  const up = () => { if (!g.alive || g.tied || m.over) return; if (g.bed) g.rise(m.s.level, ...r.up); if (g.calm) g.reroute(s.day); };
  if (g.slept) { m.later(Math.max(1, rest), up); m.note('Já está, e ele continua a dormir. Sai devagar. Se o amarrares, não acorda para dar o alarme.', 7); } else up();
}
