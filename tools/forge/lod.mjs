// Lighter versions of the sculpted models for when they are further away.
// Only new triangle lists are written: vertices and textures are shared with the full model.
//   node tools/forge/lod.mjs
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const dir = new URL('../../public/ops/', import.meta.url);
const people = fs.readdirSync(new URL('people/', dir)).filter((f) => f.endsWith('.glb')).map((f) => 'people/' + f.slice(0, -4));
const plan = { guard: [0.30, 0.10], carbine: [0.26, 0.07], mag: [0.25, 0.08], 'guns/ak': [0.24, 0.06], ...Object.fromEntries(people.map((k) => [k, [0.30, 0.09]])) };
await S.ready;

const head = {}, parts = [];
let at = 0;
for (const [name, ratios] of Object.entries(plan)) {
  const b = fs.readFileSync(new URL(name + '.glb', dir));
  const jl = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jl)), bin = 28 + jl;
  const read = (i, T, n) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], o = bin + (v.byteOffset ?? 0);
    return new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + a.count * n * T.BYTES_PER_ELEMENT));
  };
  const p = g.meshes[0].primitives[0];
  const idx = read(p.indices, Uint32Array, 1), pos = read(p.attributes.POSITION, Float32Array, 3), nor = read(p.attributes.NORMAL, Float32Array, 3);
  head[name.split('/').at(-1)] = ratios.map((r, far) => {
    const target = Math.floor((idx.length * r) / 3) * 3;
    // far away guns are a few dozen pixels long, so their silhouette is all that matters
    const [out, err] = far && (name === 'carbine' || name === 'mag' || name === 'guns/ak')
      ? S.simplifySloppy(idx, pos, 3, null, target, 0.1)
      : S.simplifyWithAttributes(idx, pos, 3, nor, 3, [0.3, 0.3, 0.3], null, target, 0.06, []);
    const u = Uint16Array.from(out);
    parts.push(Buffer.from(u.buffer));
    const e = [at, u.length];
    at += u.length;
    console.log(name, r, idx.length / 3, '->', u.length / 3, 'error', err.toFixed(4));
    return e;
  });
}
fs.writeFileSync(new URL('lods.json', dir), JSON.stringify({ parts: head, data: Buffer.concat(parts).toString('base64') }));
