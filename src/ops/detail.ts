import * as THREE from 'three';

/** What a frame is made of. Lower looks change sharpness and grain, never the room or its light. */
export interface Look {
  name: string;
  /** Pixels on the canvas, in millions, before the browser stretches the picture. */
  out: number;
  /** Pixels of the scene, in millions, if all of it were as dense as its middle. */
  mp: number;
  samples: number;
  /** Size divisor and steps of the sun shafts. */
  haze: number;
  steps: number;
  aniso: number;
}
export const LOOKS: Look[] = [
  { name: 'levíssima', out: 0.5, mp: 0.55, samples: 2, haze: 5, steps: 4, aniso: 1 },
  { name: 'baixa', out: 0.85, mp: 1.0, samples: 4, haze: 4, steps: 7, aniso: 2 },
  { name: 'média', out: 1.3, mp: 1.8, samples: 4, haze: 3, steps: 8, aniso: 4 },
  { name: 'alta', out: 2.1, mp: 3.1, samples: 4, haze: 3, steps: 10, aniso: 4 },
  { name: 'máxima', out: 3.7, mp: 5.2, samples: 4, haze: 3, steps: 12, aniso: 8 },
];
/** Million scene pixels of a look in a window of `win` million. Beyond this, more of them could not be seen. */
export const dense = (look: number, win: number) => Math.min(LOOKS[look].mp, Math.min(LOOKS[look].out, win) * 2.4);
/** The least part of a look's scene pixels in use; the last look may go further down. */
const floor = (look: number) => (look ? 0.5 : 0.35);

export interface Plan { look: number; scale: number; every: number; /** Milliseconds for a frame of a look. */ cost(look: number): number }
/**
 * Picks the look for a machine that needs `a` ms for a scene of `ma` million pixels and `b` ms
 * for `mb`, on a screen that refreshes every `period` seconds. Never more often than every `least` refreshes.
 */
export function plan(a: number, ma: number, b: number, mb: number, period: number, win: number, least = 1): Plan {
  const slope = Math.max((b - a) / (mb - ma), 0.15), base = Math.max(0, a - slope * ma) + 1, ms = period * 1000;
  const cost = (look: number) => base + slope * dense(look, win);
  // fast screens get all their refreshes if the machine can keep up with a good picture, or an even share of them
  let every = least;
  while (cost(2) > every * ms * 0.7 && (every + 1) * ms < 17.5) every++;
  // where the pixels are not what takes the time, fewer of them would only look worse
  // half of the time stays free: for crowded moments, and so that the machine does not get hot and slow
  const room = Math.max(every * ms * 0.52 - base, base * 0.3);
  let look = 0;
  for (let i = 1; i < LOOKS.length; i++) if (slope * dense(i, win) < room) look = i;
  return { look, scale: look ? 1 : Math.min(1, Math.max(floor(0), room / slope / dense(0, win))), every, cost };
}

/** Time between refreshes, from the times between frames, some of which came late. */
export function rhythm(beats: number[]) {
  const s = beats.toSorted((a, b) => a - b), m = s[Math.floor(s.length * 0.35)], near = s.filter((x) => Math.abs(x - m) < m * 0.2);
  return Math.min(1 / 24, Math.max(1 / 400, near.reduce((a, b) => a + b, 0) / near.length));
}

/**
 * Keeps frames evenly spaced. It draws on a fixed share of the screen's refreshes and gives up
 * sharpness, little by little, before a frame can miss its turn.
 */
export class Pacer {
  /** Seconds between two refreshes of the screen. */
  period = 1 / 60;
  /** Draw on every n-th refresh. */
  every = 1;
  look = 1;
  /** Part of the look's scene pixels in use. */
  scale = 1;
  /** Pixels of the window, in millions. */
  win = 2;
  auto = true;
  /** No richer look than this, whatever time is left. */
  top = LOOKS.length - 1;
  /** 0 until the first measurement. */
  fps = 0;
  /** Milliseconds the graphics card took for a frame, where the browser tells. */
  gpu = 0;
  private beats: number[] = [];
  private n = 0;
  private sum = 0;
  private late = 0;
  private calm = 0;
  private skip = 1;
  private doubt = 0;
  /** Densest picture that was too much, and until when to stay below it. */
  private cap = Infinity;
  private until = 0;
  private wait = 20;
  private t = 0;
  private from: { mp: number; avg: number; look: number; scale: number } | null = null;
  private stuck = false;

  get mp() { return dense(this.look, this.win) * this.scale; }
  set(look: number, scale: number, every: number) {
    this.look = look; this.scale = scale; this.every = every;
    this.n = this.sum = this.late = this.calm = this.t = this.doubt = 0;
    this.skip = 1; this.cap = Infinity; this.wait = 20; this.from = null; this.stuck = false;
  }

  /** New buffers do no harm between rounds, so a card with time to spare then gets the next look. */
  rise() {
    if (!this.auto || !this.gpu || this.scale < 1 || this.look >= this.top) return false;
    if ((this.gpu * dense(this.look + 1, this.win)) / this.mp > this.every * this.period * 480) return false;
    this.set(this.look + 1, 1, this.every);
    return true;
  }

  /** Called at every refresh, drawn or not. A screen can turn out faster than it seemed, never slower. */
  beat(t: number) {
    if (t > 0 && t < 0.2) this.beats.push(t);
    if (this.beats.length < 48) return;
    const p = rhythm(this.beats);
    this.beats.length = 0;
    if (p > this.period * 0.93) return;
    this.every = Math.max(1, Math.round((this.every * this.period) / p));
    this.period = p;
  }
  /** Is it time to draw, `t` seconds after the last frame? */
  due(t: number) { return t > (this.every - 0.5) * this.period; }
  /** Screens show frames at whole refreshes, so motion has to advance by whole refreshes too. */
  snap(t: number) { const k = Math.max(1, Math.round(t / this.period)) * this.period; return Math.abs(k - t) < this.period * 0.2 ? k : t; }

  /** Takes the time since the last frame. Returns true when the picture has to change. */
  frame(dt: number): boolean {
    if (dt > 1) { this.n = this.sum = this.late = 0; return false; } // the tab was hidden
    this.t += dt;
    this.sum += dt;
    if (dt > (this.every + 0.5) * this.period) this.late++;
    // about half a second, sooner in frames when they are very slow
    if (++this.n < 5 || (this.sum < 0.5 && this.n < 90)) return false;
    const avg = this.sum / this.n, late = this.late / this.n, win = this.sum, budget = this.every * this.period * 1000;
    this.fps = 1 / avg;
    this.n = this.sum = this.late = 0;
    if (!this.auto || this.skip-- > 0) return false;
    if (late > 0.12 || (late > 0 && this.gpu > budget * 0.92)) return this.lower(avg, budget);
    this.doubt = 0;
    this.calm = late > 0 ? 0 : this.calm + win;
    if (this.calm < 4) return false;
    this.from = null;
    this.calm = 0;
    if (this.scale >= 1) return false; // a richer look means new buffers, so it waits for rise()
    const next = Math.min(dense(this.look, this.win), this.mp * 1.15);
    if (this.gpu > 0 ? (this.gpu * next) / this.mp > budget * 0.7 : next > this.cap * 0.97 && this.t < this.until) return false;
    return this.to(next);
  }

  private lower(avg: number, budget: number) {
    this.calm = 0;
    // with time to spare on the card, fewer pixels should not help
    const idle = this.gpu > 0 && this.gpu < budget * 0.55;
    // on a fast screen, a steady share of its refreshes is worth more than a blurred picture
    if ((idle || this.mp < 0.95) && (this.every + 1) * this.period < 0.0175) { this.every++; this.skip = 1; this.from = null; return false; }
    if (this.stuck || (idle && this.doubt++ < 4)) return false;
    this.from ??= { mp: this.mp, avg, look: this.look, scale: this.scale };
    // half the pixels and still no faster: the limit is elsewhere, so give the picture back
    if (this.mp < this.from.mp * 0.5 && avg > this.from.avg * 0.9) {
      this.look = this.from.look; this.scale = this.from.scale; this.stuck = true; this.skip = 1;
      return true;
    }
    this.cap = this.mp;
    this.until = this.t + (this.wait = Math.min(300, this.wait * 2));
    return this.to(this.mp * (this.gpu > 0 && !idle ? Math.min(0.9, Math.max(0.45, (budget * 0.75) / this.gpu)) : avg * 1000 > budget * 1.8 ? 0.6 : 0.8));
  }

  private to(mp: number) {
    const l = this.look, s = this.scale;
    while (this.look > 0 && mp < dense(this.look, this.win) * floor(this.look)) this.look--;
    this.scale = Math.min(1, Math.max(floor(this.look), mp / dense(this.look, this.win)));
    if (l === this.look && Math.abs(s - this.scale) < 0.01) return false;
    this.skip = 1;
    return true;
  }
}

/** Asks the graphics card how long a frame took, without waiting for it. */
export class Stopwatch {
  ms = 0;
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private q: WebGLQuery | null = null;
  private open = false;
  private n = 0;
  private gl: WebGL2RenderingContext;
  constructor(gl: WebGL2RenderingContext) { this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
  begin() {
    const { gl, ext } = this;
    if (!ext) return;
    if (this.q) {
      if (!gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) return;
      const t = Number(gl.getQueryParameter(this.q, gl.QUERY_RESULT)) / 1e6;
      gl.deleteQuery(this.q);
      this.q = null;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && t > 0.05 && t < 500) this.ms = this.ms ? this.ms + (t - this.ms) * 0.25 : t;
    }
    if (this.n++ % 3) return;
    this.q = gl.createQuery();
    if (this.q) { gl.beginQuery(ext.TIME_ELAPSED_EXT, this.q); this.open = true; }
  }
  end() { if (this.open) { this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.open = false; } }
}

/** Shares vertices with the full model and swaps only the triangle list by distance. */
export class Lods {
  private lists: Record<string, THREE.BufferAttribute[]> = {};
  private made = new Map<THREE.BufferGeometry, THREE.BufferGeometry[]>();
  /** On small computers the sculpted versions with tens of thousands of triangles are never used. */
  first = 0;
  private index: Promise<Record<string, number[]>> | null = null;
  private static called = (path: string) => (path.startsWith('props/') ? path : path.split('/').at(-1)!);
  /** The lighter lists of a model come together with it, and which models have some stands in one small file. */
  async bring(base: string, path: string) {
    const k = Lods.called(path), n = (await (this.index ??= fetch(base + 'lods.json').then((r) => r.json())))[k];
    if (!n || this.lists[k]) return;
    const got = await fetch(`${base}lod/${k.replace('/', '_')}.bin`);
    if (!got.ok) return;
    const bin = await got.arrayBuffer();
    let at = 0;
    this.lists[k] = n.map((c: number) => { const a = new THREE.BufferAttribute(new Uint16Array(bin, at * 2, c), 1); at += c; return a; });
  }
  /** They go when the model goes. */
  forget(path: string) { delete this.lists[Lods.called(path)]; }
  /** The lighter triangle lists of a model, best first. */
  of(name: string) { return this.lists[name] ?? []; }
  /** Returns a setter taking the distance to the camera. */
  attach(root: THREE.Object3D, name: string, from = [1.3, 4.5, 12]): (d: number) => void {
    const mesh = root.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const full = mesh.geometry;
    let set = this.made.get(full);
    if (!set) {
      full.computeBoundingSphere();
      set = [full, ...(this.lists[name] ?? []).map((ix) => {
        const g = new THREE.BufferGeometry();
        for (const a in full.attributes) g.setAttribute(a, full.attributes[a]);
        g.setIndex(ix);
        g.boundingSphere = full.boundingSphere;
        return g;
      })];
      // whichever version somebody has in hand leads to all the others
      for (const g of set) this.made.set(g, set);
    }
    const s = set;
    const last = s.length - 1;
    return (d) => { let l = Math.min(this.first, last); while (l < last && d > (from[l] ?? 1e9)) l++; mesh.geometry = s[l]; };
  }
  /** A model is no longer needed. */
  drop(full: THREE.BufferGeometry) { for (const g of this.made.get(full) ?? [full]) { g.dispose(); this.made.delete(g); } }
  /** The lightest version, for shadows. */
  least(root: THREE.Object3D) { return this.made.get((root.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry)!.at(-1)!; }
}
