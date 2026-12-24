/**
 * What a finished mission says about whoever has played it: points for every skill, and badges that grow with them.
 * The database reckons in the same way (supabase/mukixi.sql, whose tables are written from here by tools/ranking/regras.mjs), and where
 * people are compared only what the database says counts. Here it is for those who play without an account.
 */

/** What happened in one run. Plain numbers only: this is what is sent. */
export interface Facts {
  won: boolean;
  /** On the clock of the game, and how much there was of it. */
  seconds: number; limit: number;
  seen: number; alarms: number; filmed: number; found: number;
  shots: number; hits: number; heads: number;
  /** Knocked out, killed without being the target, and how many of those only worked there. */
  ko: number; kills: number; civil: number;
  /** Did the target die, and did it look like an accident? */
  fell: boolean; accident: boolean;
  /** Notes in the book, locks opened, wrong tries at them, and hints that were asked for. */
  clues: number; codes: number; wrongs: number; hints: number;
  plans: string[]; suits: string[];
  jobs: number; money: number;
  /** Things worth doing that nobody asked for, and how many there were. */
  extras: number; extrasOf: number;
  /** How often he went back to an earlier save. */
  rewinds: number;
}
export const LEVEL_IDS = ['facil', 'medio', 'dificil'];
/** What a level adds or takes away, in tenths. */
export const WEIGHT = [7, 10, 14];
/** What is kept of the points by whoever has gone back once, twice and so on, in hundredths. */
export const AGAIN = [100, 85, 70, 55, 40];

export interface Score { points: number; strategy: number; shadow: number; vision: number; wits: number; speed: number; prey: number }
const { floor, max, min } = Math;
/** From nought to a hundred for each skill, and all of it together with what the level is worth. Whole numbers all the way, so that the database gets the same. */
export function score(f: Facts, level: number): Score {
  if (!f.won) return { points: 0, strategy: 0, shadow: 0, vision: 0, wits: 0, speed: 0, prey: 0 };
  const spare = max(0, f.limit - f.seconds);
  const strategy = 25 + 10 * min(3, f.plans.length) + (f.accident ? 15 : 0) + (f.extrasOf ? floor((20 * min(f.extras, f.extrasOf)) / f.extrasOf) : 0) + (f.alarms ? 0 : 10);
  const shadow = max(0, 100 - 25 * min(2, f.seen) - 20 * min(1, f.alarms) - 10 * min(2, f.filmed) - 20 * min(1, f.found) - 5 * min(2, f.civil));
  const vision = 5 * min(8, f.clues) + (f.filmed ? 0 : 20) + (f.seen ? 0 : 20) + (f.shots ? floor((20 * min(f.hits, f.shots)) / f.shots) : 20);
  const wits = floor((35 * min(2, f.codes) * max(3, 10 - 2 * f.wrongs)) / 20) + max(0, 25 - 5 * f.hints) + (f.suits.length ? 10 : 0) + min(15, floor((30 * spare) / f.limit)) + (f.accident ? 15 : 0);
  const speed = min(100, floor((1000 * spare) / (7 * f.limit)));
  const all = 6 * strategy + 6 * shadow + 4 * wits + 3 * vision + 3 * speed;
  const points = max(0, floor((all * WEIGHT[level - 1] * AGAIN[min(AGAIN.length - 1, f.rewinds)]) / 2200) - 80 * f.civil);
  return { points, strategy, shadow, vision, wits, speed, prey: max(0, f.ko + f.kills - f.civil) + (f.fell ? 1 : 0) };
}

/** Everything that is counted from one mission to the next. */
export type Counts = Partial<Record<Counter, number>> & { plans?: string[]; suits?: string[]; missions?: string[]; hards?: string[] };
export type Counter = 'wins' | 'unseen' | 'traceless' | 'silent' | 'fast' | 'accident' | 'prey' | 'pure' | 'clues' | 'codes' | 'money' | 'jobs' | 'hard' | 'five' | 'alone' | 'clever' | 'heads';
const SETS = ['plans', 'suits', 'missions', 'hards'] as const;
/** The counters after one more run. */
export function count(c: Counts, f: Facts, s: Score, mission: string, level: number): Counts {
  if (!f.won) return c;
  const n: Counts = { ...c }, add = (k: Counter, v: number | boolean) => { n[k] = (n[k] ?? 0) + Number(v); }, join = (k: (typeof SETS)[number], v: string[]) => { n[k] = [...new Set([...(n[k] ?? []), ...v])]; };
  add('wins', 1); add('unseen', f.seen === 0); add('traceless', f.seen === 0 && f.alarms === 0 && f.filmed === 0 && f.found === 0); add('silent', f.shots === 0); add('fast', 10 * f.seconds <= 6 * f.limit); add('accident', f.accident);
  add('prey', s.prey); add('pure', f.kills === 0); add('clues', f.clues); add('codes', f.wrongs === 0 ? f.codes : 0); add('money', f.money); add('jobs', f.jobs); add('hard', level === 3);
  add('five', f.seen === 0 && f.kills === 0 && f.found === 0 && f.accident); add('alone', f.hints === 0 && f.rewinds === 0); add('clever', s.strategy >= 80); add('heads', f.heads);
  const here = (l: string[]) => l.map((x) => `${mission}:${x}`);
  join('plans', here(f.plans)); join('suits', here(f.suits)); join('missions', [mission]); join('hards', level === 3 ? [mission] : []);
  return n;
}

export type Icon = 'plan' | 'shadow' | 'step' | 'hush' | 'bolt' | 'slip' | 'skull' | 'hand' | 'eye' | 'mind' | 'cloth' | 'coin' | 'crate' | 'flame' | 'map' | 'star' | 'alone' | 'road' | 'aim' | 'word';
export interface Badge { id: string; name: string; /** What it is for, after a number that stands for {n}. */ what: string; from: Counter | (typeof SETS)[number]; at: [number, number, number, number]; icon: Icon }
export const TIERS = ['Bronze', 'Prata', 'Ouro', 'Diamante'];
/** What a badge is worth in the ranking when it reaches each of them. */
export const WORTH = [10, 25, 60, 150];
export const BADGES: Badge[] = [
  { id: 'palavra', name: 'Homem de palavra', what: 'Cumpre {n} missões', from: 'wins', at: [1, 4, 12, 30], icon: 'word' },
  { id: 'estratega', name: 'Estratega', what: 'Acaba {n} vezes com 80 ou mais em estratégia', from: 'clever', at: [1, 4, 10, 25], icon: 'plan' },
  { id: 'caminhos', name: 'Mil caminhos', what: 'Segue {n} planos diferentes', from: 'plans', at: [3, 10, 20, 35], icon: 'road' },
  { id: 'sombra', name: 'Sombra', what: 'Acaba {n} vezes sem ninguém te topar', from: 'unseen', at: [1, 4, 10, 25], icon: 'shadow' },
  { id: 'rasto', name: 'Sem rasto', what: 'Acaba {n} vezes sem alarme, sem câmara e sem corpo encontrado', from: 'traceless', at: [1, 4, 10, 25], icon: 'step' },
  { id: 'calado', name: 'Dedo quieto', what: 'Entra e sai {n} vezes sem dar um tiro', from: 'silent', at: [1, 4, 12, 30], icon: 'hush' },
  { id: 'relampago', name: 'Relâmpago', what: 'Acaba {n} vezes com quase metade do prazo por gastar', from: 'fast', at: [1, 4, 10, 25], icon: 'bolt' },
  { id: 'acidente', name: 'Foi sem querer', what: 'Faz {n} mambos parecerem acidentes', from: 'accident', at: [1, 4, 10, 20], icon: 'slip' },
  { id: 'limpo', name: 'Mãos limpas', what: 'Acaba {n} vezes sem matar quem não tinha de cair', from: 'pure', at: [1, 4, 10, 25], icon: 'hand' },
  { id: 'abates', name: 'Mão pesada', what: 'Põe {n} no chão', from: 'prey', at: [10, 40, 120, 300], icon: 'skull' },
  { id: 'pontaria', name: 'Pontaria', what: 'Acerta {n} tiros na cabeça', from: 'heads', at: [5, 20, 60, 150], icon: 'aim' },
  { id: 'visao', name: 'Olho de palanca', what: 'Aponta {n} pistas no caderno', from: 'clues', at: [10, 40, 100, 250], icon: 'eye' },
  { id: 'cabeca', name: 'Cabeça de kota', what: 'Abre {n} fechos à primeira', from: 'codes', at: [3, 10, 25, 60], icon: 'mind' },
  { id: 'sozinho', name: 'Por minha conta', what: 'Acaba {n} vezes sem pedir pistas nem voltar atrás', from: 'alone', at: [1, 4, 10, 25], icon: 'alone' },
  { id: 'camaleao', name: 'Camaleão', what: 'Veste {n} roupas diferentes', from: 'suits', at: [2, 4, 7, 10], icon: 'cloth' },
  { id: 'kumbu', name: 'Bolso cheio', what: 'Sai das missões com {n} Kz ao todo', from: 'money', at: [10000, 50000, 200000, 600000], icon: 'coin' },
  { id: 'bumba', name: 'Bumba duro', what: 'Faz {n} salos', from: 'jobs', at: [2, 8, 20, 50], icon: 'crate' },
  { id: 'medo', name: 'Sem medo', what: 'Acaba {n} vezes no difícil', from: 'hard', at: [1, 4, 10, 20], icon: 'flame' },
  { id: 'cinco', name: 'Cinco estrelas', what: 'Saca as cinco estrelas {n} vezes', from: 'five', at: [1, 4, 10, 20], icon: 'star' },
  { id: 'angola', name: 'Volta a Angola', what: 'Acaba {n} missões diferentes', from: 'missions', at: [1, 2, 3, 4], icon: 'map' },
];
export const many = (c: Counts, b: Badge) => { const v = c[b.from]; return Array.isArray(v) ? v.length : v ?? 0; };
/** How far a badge has got: 0 for not at all, 4 for as far as it goes. */
export const tier = (c: Counts, b: Badge) => b.at.filter((n) => many(c, b) >= n).length;

/** What people are compared in. */
export interface Board { id: string; name: string; what: string; unit: string; icon: Icon }
export const BOARDS: Board[] = [
  { id: 'geral', name: 'Geral', what: 'O melhor de cada missão, mais as badges.', unit: 'pontos', icon: 'star' },
  { id: 'estrategia', name: 'Estratégia', what: 'Planos, acidentes, desafios e nenhum alarme. Conta o melhor de cada missão.', unit: 'pontos', icon: 'plan' },
  { id: 'abates', name: 'Abates', what: 'Alvos e seguranças que puseste no chão, em missões cumpridas.', unit: 'abates', icon: 'skull' },
  { id: 'tempo', name: 'Menor tempo', what: 'A missão cumprida mais depressa, sem voltar atrás nos jogos guardados.', unit: '', icon: 'bolt' },
  { id: 'calado', name: 'Sem tiros', what: 'Missões em que entraste e saíste sem dar um tiro.', unit: 'missões', icon: 'hush' },
  { id: 'rasto', name: 'Sem rasto', what: 'Ninguém te topou, nem câmaras, nem corpos, nem alarmes. Conta o melhor de cada missão.', unit: 'pontos', icon: 'step' },
  { id: 'visao', name: 'Visão', what: 'Pistas apontadas, câmaras evitadas e pontaria. Conta o melhor de cada missão.', unit: 'pontos', icon: 'eye' },
  { id: 'inteligencia', name: 'Inteligência', what: 'Códigos à primeira, sem pedir pistas e com tempo de sobra. Conta o melhor de cada missão.', unit: 'pontos', icon: 'mind' },
];
