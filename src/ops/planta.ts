import * as THREE from 'three';

/** Plants made from scans of real ones (Poly Haven, public domain; see tools/forge/plantas). */
interface Raw { n: number; P: string; N: string; T: string; U: string; K: string; I: string }
interface File { height: number; wide: number; bark: boolean; big: [number, number, number, number, number][]; lods: { leaves: Raw; wood?: Raw }[] }
export interface Planta { name: string; file: File; /** Colour, outline and bumps of the leaves. */ pics: THREE.Texture[]; bark: THREE.Texture[] }

const kept = new Map<string, Promise<File>>();
export async function planta(name: string): Promise<Planta> {
  const dir = `${import.meta.env.BASE_URL}ops/flora/${name}`, tl = new THREE.TextureLoader();
  if (!kept.has(name)) kept.set(name, fetch(dir + '.json').then((r) => { if (!r.ok) throw new Error(name); return r.json(); }).catch((e) => { kept.delete(name); throw e; }));
  const file = await kept.get(name)!, pics = Promise.all(['c', 'a', 'n'].map((k) => tl.loadAsync(`${dir}_${k}.webp`))), bark = Promise.all(file.bark ? ['bc', 'bn'].map((k) => tl.loadAsync(`${dir}_${k}.webp`)) : []);
  return { name, file, pics: await pics, bark: (await bark).map((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; }) };
}
const base64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
/** `wide` squeezes a tree that stands in a crowd. */
export function form(q: Raw, size = 1, wide = 1) {
  const g = new THREE.InstancedBufferGeometry(), P = new Float32Array(base64(q.P).buffer);
  for (let i = 0; i < P.length; i += 3) { P[i] *= size * wide; P[i + 1] *= size; P[i + 2] *= size * wide; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(base64(q.N).buffer), 3, true));
  g.setAttribute('aT', new THREE.BufferAttribute(new Int8Array(base64(q.T).buffer), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(base64(q.U).buffer), 2));
  g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(base64(q.K).buffer), 2, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(base64(q.I).buffer), 1));
  return g;
}
