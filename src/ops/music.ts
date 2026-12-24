/** The music of the hall: songs written for this game (tools/musica), one after the other. It never plays over a mission. */
export interface Song { file: string; name: string; kind: string }
export const SONGS: Song[] = [
  { file: 'candongueiro', name: 'Vais ou ficas?', kind: 'Kuduro' },
  { file: 'semba', name: 'Domingo na Ilha', kind: 'Semba' },
  { file: 'mukixi', name: 'A palanca dança', kind: 'Dança de máscaras' },
];
/** What is remembered of it between visits. */
export interface Taste { /** How loud, 0..1. */ music: number; /** Which one comes next. */ song: number; /** Turned off by the player. */ quiet: boolean }

export class Music {
  private a = new Audio();
  private taste: Taste;
  private keep: () => void;
  private base: string;
  /** Is there a hall to play in? */
  private here = false;
  private on = false;
  private timer = 0;
  /** Told whenever there is something new to show. */
  changed: () => void = () => undefined;
  constructor(base: string, taste: Taste, keep: () => void) {
    this.base = base;
    this.taste = taste;
    this.keep = keep;
    this.a.preload = 'none';
    this.a.onended = () => this.next();
    // a song that does not arrive is no reason to complain
    this.a.onerror = () => { this.on = false; this.changed(); };
    this.a.onplaying = () => { this.on = true; this.changed(); };
    this.a.onpause = () => { this.on = false; this.changed(); };
    // browsers want to see a hand before they let anything be heard
    const first = () => { if (this.here && !taste.quiet && this.a.paused) this.play(); };
    for (const k of ['pointerup', 'keyup']) addEventListener(k, first);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.a.pause(); else first(); });
  }
  get song() { return SONGS[((this.taste.song % SONGS.length) + SONGS.length) % SONGS.length]; }
  get playing() { return this.on; }
  /** The hall opens or closes. */
  show(here: boolean) {
    if (here === this.here) return;
    this.here = here;
    if (!here) this.fade(0);
    else if (!this.taste.quiet) { if (document.readyState === 'complete') this.play(); else addEventListener('load', () => { if (this.here && !this.taste.quiet) this.play(); }, { once: true }); }
  }
  toggle() {
    this.taste.quiet = this.on;
    this.keep();
    if (this.taste.quiet) this.fade(0); else this.play();
    this.changed();
  }
  next() {
    this.taste.song = (SONGS.indexOf(this.song) + 1) % SONGS.length;
    this.taste.quiet = false;
    this.keep();
    this.a.pause();
    this.a.removeAttribute('src');
    if (this.here) this.play();
    this.changed();
  }
  volume() { if (this.on && !this.timer) this.a.volume = this.level; }
  private get level() { return Math.min(1, Math.max(0, this.taste.music)) ** 1.6; }
  private play() {
    const src = `${this.base}som/${this.song.file}.mp3`;
    if (!this.a.src.endsWith(src)) { this.a.src = src; this.a.volume = 0; }
    this.a.play().then(() => { if (this.here) this.fade(this.level); else this.a.pause(); }, () => undefined);
  }
  private fade(to: number) {
    // by the clock and not by the number of steps: a busy computer would drag it out
    const from = this.a.volume, t0 = performance.now(), long = to ? 1400 : 650;
    clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / long);
      this.a.volume = Math.min(1, Math.max(0, from + (to - from) * k));
      if (k === 1) { clearInterval(this.timer); this.timer = 0; if (!to) this.a.pause(); }
    }, 40);
  }
}
