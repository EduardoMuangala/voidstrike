// Lighter versions of the sculpted models for when they are further away.
// Only new triangle lists are written: vertices and textures are shared with the full model. Each model has a file of its own under
// public/ops/lod, which the game fetches together with the model, and lods.json says how long the lists in it are.
//   node tools/forge/lod.mjs
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const dir = new URL('../../public/ops/', import.meta.url);
const people = fs.readdirSync(new URL('people/', dir)).filter((f) => f.endsWith('.glb')).map((f) => 'people/' + f.slice(0, -4));
const things = fs.readdirSync(new URL('props/', dir)).filter((f) => f.endsWith('.glb')).map((f) => 'props/' + f.slice(0, -4));
const plan = { guard: [0.30, 0.09, 0.024], carbine: [0.32, 0.07], mag: [0.25, 0.08], 'guns/ak': [0.24, 0.06], bracos: [0.50, 0.16], 'guns/marksman': [0.42, 0.07], 'guns/shotgun': [0.40, 0.08], 'guns/pistol': [0.42, 0.10], ...Object.fromEntries(people.map((k) => [k, [0.30, 0.09, 0.024]])), ...Object.fromEntries(things.map((k) => [k, [0.30, 0.07]])) };
await S.ready;

const head = {}, out_ = new URL('lod/', dir);
fs.rmSync(out_, { recursive: true, force: true }); fs.mkdirSync(out_);
for (const [name, ratios] of Object.entries(plan)) {
  const b = fs.readFileSync(new URL(name + '.glb', dir));
  const jl = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jl)), bin = 28 + jl;
  // works for plain and for slim models
  const read = (i, n) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5120: Int8Array }[a.componentType], w = T.BYTES_PER_ELEMENT, step = (v.byteStride ?? n * w) / w, o = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const raw = new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + ((a.count - 1) * step + n) * w)), out = new (n === 1 ? Uint32Array : Float32Array)(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = raw[k * step + c] / (a.normalized ? 127 : 1);
    return out;
  };
  const p = g.meshes[0].primitives[0];
  const idx = read(p.indices, 1), pos = read(p.attributes.POSITION, 3), nor = read(p.attributes.NORMAL, 3);
  const thing = name.startsWith('props/'), uv = read(p.attributes.TEXCOORD_0, 2), look = new Float32Array((nor.length / 3) * 5);
  // direction and place in the picture together: where the surface is cut open for painting, both sides must stay where they are
  for (let k = 0; k < nor.length / 3; k++) look.set([nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2], uv[k * 2], uv[k * 2 + 1]], k * 5);
  const fine = (target) => { let best = null; for (const u of [1, 0.25, 0.06]) { const q = S.simplifyWithAttributes(idx, pos, 3, look, 5, [0.05, 0.05, 0.05, u, u], null, target, 0.06, ['Permissive']); if (!best || q[0].length < best[0].length) best = q; if (best[0].length < target * 1.2) break; } return best; };
  // the same for things far away: rather a few triangles more than paint that runs all over them
  const plain = (target) => { let q; for (const [u, e] of [[1, 0.06], [0.25, 0.08], [0.06, 0.12], ...(thing ? [] : [[0.03, 0.2]])]) { q = S.simplifyWithAttributes(idx, pos, 3, look, 5, [0.03, 0.03, 0.03, u, u], null, target, e, ['Permissive']); if (q[0].length < target * 1.6) break; } return q; };
  // small things are light as they are
  if (thing && idx.length < 2700) continue;
  let light = idx;
  const own = thing ? name : name.split('/').at(-1), parts = [];
  head[own] = ratios.map((r, far) => {
    // from afar a car is a few dozen pixels, whatever it was made of
    const target = Math.min(thing ? (far ? 2100 : 9000) : Infinity, Math.floor((idx.length * r) / 3) * 3);
    // far away guns are a few dozen pixels long, so their silhouette is all that matters
    let [out, err] = far && /^(carbine|mag|guns)/.test(name)
      ? S.simplifySloppy(idx, pos, 3, null, target, 0.1)
      // someone at the other end of the street: a few hundred triangles that walk
      : !thing && far === 2 ? plain(target)
      : thing && far ? plain(target)
      : thing ? S.simplifyWithAttributes(idx, pos, 3, nor, 3, [0.05, 0.05, 0.05], null, target, 0.02, ['Prune'])
      : fine(target);
    if (thing) {
      // made of many small parts: those only give way when the outline is all that counts
      if (!far && out.length > target * 1.5) { const q = S.simplifySloppy(idx, pos, 3, null, Math.floor(target / 3) * 3, 0.007); if (q[0].length < out.length) [out, err] = q; }
      if (far && out.length > light.length) out = light;
      light = out;
    }
    const u = Uint16Array.from(out);
    parts.push(Buffer.from(u.buffer));
    console.log(name, r, idx.length / 3, '->', u.length / 3, 'error', err.toFixed(4));
    return u.length;
  });
  fs.writeFileSync(new URL(own.replace('/', '_') + '.bin', out_), Buffer.concat(parts));
}
fs.writeFileSync(new URL('lods.json', dir), JSON.stringify(head));
