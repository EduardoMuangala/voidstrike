import * as THREE from 'three';

export interface Preset {
  name: string;
  /** Pixels shown, in millions, before the browser stretches the picture. */
  mp: number;
  /** Render size relative to what is shown; the lens enlarges the middle of the frame. */
  over: number;
  samples: number;
  /** Steps through the air for sun shafts, 0 = off. */
  shafts: number;
  shadow: number;
  /** Refresh the sun's shadows every n frames. */
  every: number;
}
export const PRESETS: Preset[] = [
  { name: 'mínima', mp: 0.42, over: 1, samples: 2, shafts: 0, shadow: 2048, every: 3 },
  { name: 'baixa', mp: 0.65, over: 1, samples: 2, shafts: 8, shadow: 2048, every: 2 },
  { name: 'média', mp: 1.05, over: 1.1, samples: 4, shafts: 10, shadow: 2048, every: 2 },
  { name: 'alta', mp: 1.6, over: 1.15, samples: 4, shafts: 12, shadow: 4096, every: 1 },
  { name: 'máxima', mp: 2.6, over: 1.25, samples: 4, shafts: 14, shadow: 4096, every: 1 },
];
const load = (p: Preset) => p.mp * p.over * p.over;

/** Best preset for a machine that needs `ms` to draw one frame at PRESETS[1]. */
export function choose(ms: number) {
  let best = ms > 15 ? 0 : 1;
  for (let i = 2; i < PRESETS.length; i++) if ((ms * load(PRESETS[i])) / load(PRESETS[1]) < 9) best = i;
  return best;
}

/** Watches the real frame rate and steps down while the picture cannot keep up. */
export class Governor {
  /** 0 until the first measurement. */
  fps = 0;
  private n = 0;
  private sum = 0;
  private start = -1;
  private first = 0;
  private done = false;
  reset() { this.n = this.sum = 0; this.start = -1; this.done = false; }
  /** Returns the level to use from now on. */
  frame(dt: number, level: number, auto: boolean): number {
    if (dt > 1) return level; // the tab was hidden
    this.sum += dt;
    // about two thirds of a second, sooner in frames when they are very slow
    if (++this.n < 40 && (this.n < 5 || this.sum < 2)) return level;
    const avg = this.sum / this.n;
    this.fps = 1 / avg;
    this.n = this.sum = 0;
    if (!auto || this.done || avg < 0.0195) return level;
    if (this.start < 0) { this.start = level; this.first = avg; }
    if (level > 0) return level - 1;
    this.done = true;
    // fewer pixels did not help, so the limit is elsewhere: give the picture back
    return avg > this.first * 0.9 ? Math.max(0, this.start - 1) : 0;
  }
}

/** Shares vertices with the full model and swaps only the triangle list by distance. */
export class Lods {
  private lists: Record<string, THREE.BufferAttribute[]> = {};
  private made = new Map<THREE.BufferGeometry, THREE.BufferGeometry[]>();
  async load(base: string) {
    const [head, bin] = await Promise.all([
      fetch(base + 'lods.json').then((r) => r.json() as Promise<Record<string, [number, number][]>>),
      fetch(base + 'lods.bin').then((r) => r.arrayBuffer()),
    ]);
    for (const k in head) this.lists[k] = head[k].map(([o, n]) => new THREE.BufferAttribute(new Uint16Array(bin, o * 2, n), 1));
  }
  /** Returns a setter taking the distance to the camera. */
  attach(root: THREE.Object3D, name: string): (d: number) => void {
    const mesh = root.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const full = mesh.geometry;
    let set = this.made.get(full);
    if (!set) {
      full.computeBoundingSphere();
      set = [full, ...this.lists[name].map((ix) => {
        const g = new THREE.BufferGeometry();
        for (const a in full.attributes) g.setAttribute(a, full.attributes[a]);
        g.setIndex(ix);
        g.boundingSphere = full.boundingSphere;
        return g;
      })];
      this.made.set(full, set);
    }
    const s = set;
    return (d) => { mesh.geometry = s[d < 3.2 ? 0 : d < 8 ? 1 : 2]; };
  }
}
