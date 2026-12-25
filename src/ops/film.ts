import { icon } from './touch';
import { Stage, sweep, type Shot, type Studio, type Tunes } from './cinema';
import { FILMS, span } from './films';
import type { Sound } from './sound';

/** What is said in one go, cut where one would breathe, so that nobody has to read four lines at once. */
export function pieces(say: string) {
  const out: string[] = [];
  for (const s of say.split(/(?<=[.?!»])\s+(?=[«A-ZÀ-Ý])/)) {
    const n = s.split(' ').length, last = out.at(-1);
    if (last && last.split(' ').length + n <= 9) { out[out.length - 1] = `${last} ${s}`; continue; }
    if (n <= 15) { out.push(s); continue; }
    // the comma or colon nearest to the middle
    const cuts = [...s.matchAll(/[,:;]\s/g)].map((m) => m.index! + 1), mid = s.length / 2, c = cuts.filter((i) => i > 12 && i < s.length - 12).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
    if (c) out.push(s.slice(0, c), s.slice(c).trim()); else out.push(s);
  }
  return out;
}

/** The drums of the dance and what lies under them, all in the same bar, so that one can take over from the other at any moment. */
class Score {
  private snd: Sound;
  private bus: GainNode | null = null;
  private parts: Partial<Record<keyof Tunes, GainNode>> = {};
  private runs: AudioBufferSourceNode[] = [];
  private t0 = 0;
  private level = 1;
  private now: Tunes = {};
  static LONG = 28.8;
  constructor(snd: Sound) { this.snd = snd; }
  private tapes: Promise<[keyof Tunes, ArrayBuffer][]> | null = null;
  load(base: string) { this.tapes ??= Promise.all((['calma', 'festa', 'tensao'] as const).map(async (n) => [n, await (await fetch(`${base}som/${n}.mp3`)).arrayBuffer()] as [keyof Tunes, ArrayBuffer])).catch(() => []); return this.tapes; }
  async start() {
    const d = this.snd.desk, tapes = await this.tapes;
    if (!d || !tapes) return;
    const ready = await Promise.all(tapes.map(async ([n, data]) => [n, await d.ac.decodeAudioData(data.slice(0))] as const)).catch(() => []);
    if (this.over) return;
    this.bus = new GainNode(d.ac, { gain: 0.8 });
    this.bus.connect(d.out);
    this.t0 = d.ac.currentTime + 0.05;
    for (const [n, buffer] of ready) {
      const g = new GainNode(d.ac, { gain: 0 }), s = new AudioBufferSourceNode(d.ac, { buffer, loop: true, loopStart: 0.12, loopEnd: 0.12 + Score.LONG });
      s.connect(g).connect(this.bus);
      s.start(this.t0, 0.12);
      this.parts[n] = g;
      this.runs.push(s);
    }
    this.set(this.now, 0.3);
  }
  private over = false;
  /** Seconds into the music. */
  get beat() { const d = this.snd.desk; return d && this.bus ? Math.max(0, d.ac.currentTime - this.t0) : null; }
  /** Which parts are heard, and how long it takes them to get there. */
  set(t: Tunes, over = 1.6) { this.now = t; const d = this.snd.desk; if (d) for (const n in this.parts) this.parts[n as keyof Tunes]!.gain.setTargetAtTime(t[n as keyof Tunes] ?? 0, d.ac.currentTime, Math.max(0.004, over / 3)); }
  /** Makes room for a voice. */
  room(k: number) { if (this.level === k) return; this.level = k; const d = this.snd.desk; if (d && this.bus) this.bus.gain.setTargetAtTime(0.8 * k, d.ac.currentTime, 0.22); }
  pause(on: boolean) { const d = this.snd.desk; if (d) void (on ? d.ac.suspend() : d.ac.resume()); }
  stop(after = 0.6) { this.over = true; const d = this.snd.desk, { bus, runs } = this; if (!d || !bus) return; bus.gain.setTargetAtTime(0, d.ac.currentTime, after / 3); setTimeout(() => { for (const s of runs) s.stop(); bus.disconnect(); }, after * 1000 + 300); this.bus = null; }
}

/** Reads the story out. First choice are the recordings; without them, a Portuguese voice of the browser, should there be one; else nobody. */
class Teller {
  private snd: Sound;
  private src: AudioBufferSourceNode | null = null;
  private talk: SpeechSynthesisUtterance | null = null;
  /** Still speaking? */
  busy = false;
  constructor(snd: Sound) { this.snd = snd; }
  /** The language that is read. */
  static tongue = '';
  /** The best Portuguese voice of this computer. A man's, from Europe if possible, since the storyteller is one. */
  static voice() {
    if (Teller.tongue === 'en') return ('speechSynthesis' in window && speechSynthesis.getVoices().find((v) => /^en/i.test(v.lang) && /natural|neural|premium|enhanced|daniel|david|guy|google uk english male/i.test(v.name))) || null;
    const all = 'speechSynthesis' in window ? speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang)) : [];
    const worth = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced|melhorad/i.test(v.name) ? 40 : 0) + (/pt[-_](PT|AO)/i.test(v.lang) ? 30 : 0) + (/duarte|ant[oó]nio|cristiano|joaquim|julio|j[uú]lio|donato|fabio|humberto|nicolau|valerio|daniel|felipe|ricardo/i.test(v.name) ? 14 : 0) + (/google/i.test(v.name) ? 8 : 0) + (/joana|raquel|catarina|fernanda/i.test(v.name) ? 6 : 0) - (/eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i.test(v.name) ? 60 : 0);
    const best = all.sort((a, b) => worth(b) - worth(a))[0];
    return best && worth(best) > -20 ? best : null;
  }
  /** Says it, and returns how many seconds that takes, and in which words. `sure`: is that known, or guessed? */
  say(id: string, text: string, vol: number, aloud: boolean): { long: number; words: string; sure: boolean } | null {
    this.hush();
    const cut = this.snd.clip('narrador', id), d = this.snd.desk;
    if (cut && d) {
      this.busy = true;
      void d.ac.decodeAudioData(cut.data).then((buffer) => {
        if (!this.busy) return;
        const s = (this.src = new AudioBufferSourceNode(d.ac, { buffer }));
        s.connect(new BiquadFilterNode(d.ac, { type: 'highpass', frequency: 70 })).connect(new GainNode(d.ac, { gain: 1.25 })).connect(d.out);
        s.onended = () => { if (this.src === s) { this.busy = false; this.src = null; } };
        s.start();
      }).catch(() => { this.busy = false; });
      return { long: cut.secs, words: cut.words || text, sure: true };
    }
    const v = aloud ? Teller.voice() : null;
    if (!v) return null;
    const u = (this.talk = new SpeechSynthesisUtterance(text.replace(/[«»]/g, '')));
    u.voice = v; u.lang = v.lang; u.rate = 0.94; u.pitch = 0.86; u.volume = vol;
    this.busy = true;
    u.onend = u.onerror = () => { if (this.talk === u) { this.busy = false; this.talk = null; } };
    speechSynthesis.speak(u);
    return { long: span(text) - 1.2, words: text, sure: false };
  }
  pause(on: boolean) { if (this.talk) { if (on) speechSynthesis.pause(); else speechSynthesis.resume(); } }
  hush() { this.busy = false; const s = this.src; this.src = null; try { s?.stop(); } catch { /* had not begun */ } if (this.talk) { this.talk = null; speechSynthesis.cancel(); } }
}

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
export interface FilmOptions {
  /** Has it been seen to the end before? Only then can it be skipped. */
  seen: boolean;
  /** The language of the voices. */
  tongue?: string;
  subs: boolean; vol: number; /** Voices are wanted. */ aloud: boolean;
  /** Is it watched on something without keys? */
  finger?: boolean;
  /** What stands on the last black picture: where the mission begins. */
  place: string; when: string;
  /** A video of the same story takes the place of the pictures. */
  video?: string;
  /** Over, or left before the end. */
  done(left: boolean): void;
}

/** One story, from the first black picture to the last. */
export class Film {
  readonly stages: Stage[];
  readonly root = h(`<div class="film" role="region" aria-label="História"><i class="edge"></i><i class="edge low"></i><div class="card"><small></small><b></b></div><p class="told" aria-live="polite"></p><p class="skip" hidden><i></i><span>Mantém <kbd>Espaço</kbd> para saltar</span></p><button type="button" class="rest" aria-label="Pausa">${icon('pausa')}</button><div class="halt" hidden><b>Em pausa</b><p></p><div><button type="button" class="on">Continuar</button><button type="button" class="out">Sair para o início</button></div></div></div>`);
  private studio: Studio;
  private o: FilmOptions;
  private name: string;
  private score: Score;
  private teller: Teller;
  private i = -1;
  private t = 0;
  private long = 0;
  private voiced: { from: number; to: number; parts: [number, string][] } = { from: 0, to: 0, parts: [] };
  private line = '';
  private begun = false;
  private held = 0;
  private saw = 0;
  private holding = false;
  private tail = -1;
  private vid: HTMLVideoElement | null = null;
  halted = false;
  over = false;
  constructor(studio: Studio, name: string, shots: Shot[], o: FilmOptions) {
    this.studio = studio;
    this.name = name;
    this.o = o;
    this.score = new Score(studio.snd);
    Teller.tongue = o.tongue ?? '';
    this.teller = new Teller(studio.snd);
    this.stages = o.video ? [] : shots.map((s) => new Stage(studio, s));
    for (const s of this.stages) { studio.scene.add(s.group); s.tune = (t, over) => this.score.set(t, over); }
    if (!o.video) void this.score.load(studio.base);
    this.root.querySelector<HTMLButtonElement>('.on')!.onclick = () => this.halt(false);
    this.root.querySelector<HTMLButtonElement>('.out')!.onclick = () => this.leave(true);
    this.root.querySelector<HTMLButtonElement>('.rest')!.onclick = () => this.halt(true);
    const skip = this.root.querySelector<HTMLElement>('.skip')!;
    if (o.finger) skip.querySelector('span')!.textContent = 'Mantém o dedo aqui para saltar';
    skip.onpointerdown = () => { this.holding = true; };
    for (const k of ['pointerup', 'pointercancel', 'pointerleave'] as const) skip.addEventListener(k, () => { this.holding = false; });
  }
  /** Called when the player is let go on, to catch the mouse again. */
  resumed: () => void = () => undefined;
  get stage(): Stage | undefined { return this.stages[this.i]; }
  get live() { return !!this.stage?.shot.live; }
  /** Seconds into the music, for those who dance to it. */
  get beat() { return this.score.beat; }
  private get film() { return FILMS[this.name]; }

  start() {
    document.body.append(this.root);
    this.root.querySelector('.card small')!.textContent = this.name === 'fim' ? 'Fim da primeira temporada' : `História ${Object.keys(FILMS).indexOf(this.name) + 1} de ${Object.keys(FILMS).length - 1}`;
    this.root.querySelector('.card b')!.textContent = this.film.title;
    this.root.querySelector<HTMLElement>('.skip')!.hidden = !this.o.seen;
    addEventListener('keydown', this.key);
    addEventListener('keyup', this.key);
    this.begun = true;
    if (this.o.video) {
      const v = (this.vid = document.createElement('video'));
      v.src = this.o.video;
      v.playsInline = true;
      v.volume = this.o.vol;
      v.onended = () => this.finish();
      v.onerror = () => this.finish();
      this.root.prepend(v);
      this.root.classList.add('video');
      void v.play().catch(() => this.halt(true));
      return;
    }
    void this.score.start();
    this.show(0);
  }
  private show(i: number) {
    this.stage?.end();
    this.i = i;
    this.t = 0;
    this.tail = -1;
    const s = this.stages[i], q = s.shot, told = this.film.told.find((x) => x.id === q.id)!, lead = i ? 0.45 : 4.0, { snd, level } = this.studio;
    this.voiced = { from: lead, to: lead + span(told.say) - 1.1, parts: [] };
    this.long = s.long = this.voiced.to + 1.0;
    // in the language of the voices, once its words are there
    const own = this.studio.snd.said(['narrador'], q.id);
    this.line = own === q.id ? told.say : own;
    this.studio.veil(q.veil ?? null);
    s.begin();
    this.studio.lens.cut();
    this.score.set(q.tunes ?? {}, q.tunes ? 1.8 : 0.05);
    const o = q.hear?.map((x) => { const p = s.w(...x.at); return { kind: x.kind, at: [p.x, p.y, p.z] as [number, number, number], r: x.r }; });
    snd.sources(o ?? (q.live ? level.data.sources ?? [] : []), !!q.live && !!level.flora && !!level.data.green === false && !!level.big && /maiombe/.test(this.name));
    snd.music(q.live && !o ? level.data.music ?? null : null, 0.8);
  }
  private speak() {
    const { snd } = this.studio, id = this.stages[this.i].shot.id, r = this.teller.say(id, this.line, this.o.vol, this.o.aloud), v = this.voiced, words = r?.words ?? this.line;
    void snd;
    if (r) { v.to = v.from + r.long; if (r.sure) this.long = this.stages[this.i].long = v.to + 0.95; }
    // each piece gets its share of the time
    const l = pieces(words), n = l.map((p) => p.split(' ').length + 1.2), sum = n.reduce((a, b) => a + b, 0);
    let at = v.from;
    v.parts = l.map((p, i) => { const a = at; at += ((v.to - v.from) * n[i]) / sum; return [a, p]; });
    v.parts.push([Math.max(at, v.to) + 0.5, '']);
    this.silent = !!r && !this.o.subs;
  }
  private silent = false;
  private spoken = -1;
  /** What stands at the foot of the picture. */
  private write(t: string) { const p = this.root.querySelector('.told')!; if (p.textContent !== t) p.textContent = t; }

  update(dt: number) {
    if (!this.begun || this.halted || this.over) return;
    if (this.o.seen) {
      const now = performance.now(), d = Math.min(0.3, (now - this.saw) / 1000);
      this.saw = now;
      this.held = this.holding ? this.held + d : Math.max(0, this.held - d * 3);
      this.root.style.setProperty('--held', String(Math.min(1, this.held / 0.9)));
      if (this.held > 0.9) return this.finish();
    }
    if (this.vid) return;
    const s = this.stage!, { snd, cam, lens } = this.studio, v = this.voiced;
    this.t += dt;
    s.update(dt);
    if (this.spoken !== this.i && this.t >= v.from) { this.spoken = this.i; this.speak(); }
    const talking = this.teller.busy || (this.t > v.from && this.t < v.to && this.spoken === this.i);
    this.score.room(this.teller.busy ? 0.5 : talking ? 0.8 : 1);
    if (this.spoken === this.i && !this.silent) this.write(v.parts.findLast(([a]) => this.t >= a)?.[1] ?? ''); else this.write('');
    this.root.querySelector('.card')!.classList.toggle('on', this.i === 0 && this.t > 0.25 && this.t < 3.1);
    snd.listen(cam.position, new (cam.position.constructor as new (...a: number[]) => typeof cam.position)(1, 0, 0).applyQuaternion(cam.quaternion));
    snd.live(dt, () => false);
    // a voice that had to be guessed may need more time, or less
    if (this.spoken === this.i && this.teller.busy && this.t > this.long - 0.9) this.long = Math.min(this.t + 0.9, v.to + 9);
    if (this.spoken === this.i && !this.teller.busy && v.parts.length && this.t < v.to - 1.5 && this.early()) this.long = Math.min(this.long, this.t + 0.9);
    const last = this.i === this.stages.length - 1, open = s.shot.take.open ?? (this.i ? 0 : 2.6), close = s.shot.take.close ?? (last ? 1.4 : 0), k = Math.min(open ? (this.t - (this.i ? 0 : 2.1)) / open : 1, close ? Math.max(0, (this.long - this.t) / close) : 1);
    if (lens.cinema) lens.cinema.open = Math.min(1, Math.max(0, k)) ** 1.6;
    if (this.t < this.long) return;
    if (!last) return this.show(this.i + 1);
    // black, and the place where the player is about to wake up
    if (this.tail < 0) { this.tail = 0; this.write(''); this.score.set({}, 0.05); const c = this.root.querySelector('.card')!; c.querySelector('small')!.textContent = this.o.when; c.querySelector('b')!.textContent = this.o.place; this.long = 1e9; if (lens.cinema) lens.cinema.open = 0; }
  }
  /** The end of the film: black, then done. */
  tick(dt: number) {
    if (this.tail < 0 || this.halted || this.over) return;
    this.tail += dt;
    if (this.studio.lens.cinema) this.studio.lens.cinema.open = 0;
    this.root.querySelector('.card')!.classList.toggle('on', this.tail > 0.5 && this.tail < 3.0);
    if (this.tail > 3.6) this.finish();
  }
  /** A browser voice that came to its end sooner than expected. */
  private early() { return !this.studio.snd.clip('narrador', this.stages[this.i].shot.id) && this.o.aloud && !!Teller.voice(); }

  private key = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter') { if (!this.halted) { e.preventDefault(); this.holding = e.type === 'keydown'; } }
    else if (e.code === 'Escape' && e.type === 'keydown' && !document.pointerLockElement && !this.halted) this.halt(true);
  };
  halt(on: boolean) {
    if (this.over || this.halted === on) return;
    this.halted = on;
    this.holding = false;
    this.root.querySelector<HTMLElement>('.halt')!.hidden = !on;
    this.root.querySelector('.halt p')!.textContent = this.o.seen ? `Esta história já viste. Podes saltá-la ${this.o.finger ? 'no canto de cima do ecrã' : 'com a tecla Espaço'}.` : 'Vê a história até ao fim: explica quem são eles e o que tens de fazer. Da próxima vez já a podes saltar.';
    if (this.vid) { if (on) this.vid.pause(); else void this.vid.play(); }
    this.score.pause(on);
    this.teller.pause(on);
    if (on) this.root.querySelector<HTMLButtonElement>('.on')!.focus(); else this.resumed();
  }
  private finish() { this.leave(false); }
  leave(left: boolean) {
    if (this.over) return;
    this.over = true;
    if (this.halted) this.score.pause(false);
    this.score.stop(left ? 0.2 : 0.8);
    this.teller.hush();
    this.o.done(left);
  }
  dispose() {
    removeEventListener('keydown', this.key);
    removeEventListener('keyup', this.key);
    for (const s of this.stages) s.dispose();
    this.vid?.pause();
    this.root.remove();
    this.studio.lens.cinema = null;
    sweep();
  }
}
