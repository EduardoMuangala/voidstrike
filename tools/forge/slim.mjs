// Smaller models, same looks: normals, texture coordinates and weights in fewer bits. `node slim.mjs [files.glb]` rewrites
// them in place; without names it takes everything in public/ops. Files that are already slim stay as they are.
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../../public/ops/', import.meta.url).pathname;
const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'maps' ? [] : all(path.join(d, e.name))) : e.name.endsWith('.glb') ? [path.join(d, e.name)] : []));
const files = process.argv.length > 2 ? process.argv.slice(2) : all(root);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
let before = 0, after = 0;

for (const f of files) {
  const buf = fs.readFileSync(f), n = buf.readUInt32LE(12), g = JSON.parse(buf.subarray(20, 20 + n).toString()), bin = buf.subarray(28 + n);
  before += buf.length;
  if (g.extensionsUsed?.includes('KHR_mesh_quantization')) { after += buf.length; continue; }
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), k = SIZE[a.type] * a.count, T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType]; return new T(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + k * T.BYTES_PER_ELEMENT)); };
  const fresh = new Map();
  const keep = (i, data, stride, patch) => { fresh.set(g.accessors[i].bufferView, { data: Buffer.from(data.buffer), stride }); Object.assign(g.accessors[i], patch); delete g.accessors[i].min; delete g.accessors[i].max; };
  for (const m of g.meshes) for (const p of m.primitives) {
    const verts = g.accessors[p.attributes.POSITION].count;
    for (const [name, i] of Object.entries(p.attributes)) {
      const a = g.accessors[i];
      if (a.componentType !== 5126 || fresh.has(a.bufferView)) continue;
      const s = read(i);
      if (name === 'NORMAL') { const o = new Int8Array(a.count * 4); for (let k = 0; k < a.count; k++) for (let c = 0; c < 3; c++) o[k * 4 + c] = Math.round(Math.max(-1, Math.min(1, s[k * 3 + c])) * 127); // a point that looks nowhere would come out black, and blacken whatever mirrors it
        for (let k = 0; k < a.count; k++) if (!(Math.hypot(o[k * 4], o[k * 4 + 1], o[k * 4 + 2]) > 1)) { o[k * 4] = o[k * 4 + 2] = 0; o[k * 4 + 1] = 127; }
        keep(i, o, 4, { componentType: 5120, normalized: true }); }
      else if (name === 'TEXCOORD_0' && s.every((v) => v >= 0 && v <= 1)) { const o = new Uint16Array(a.count * 2); for (let k = 0; k < s.length; k++) o[k] = Math.round(s[k] * 65535); keep(i, o, 4, { componentType: 5123, normalized: true }); }
      else if (name === 'WEIGHTS_0') { const o = new Uint8Array(a.count * 4); for (let k = 0; k < a.count; k++) { let left = 255, top = 0; for (let c = 0; c < 4; c++) { const w = Math.round(s[k * 4 + c] * 255); o[k * 4 + c] = w; left -= w; if (w > o[k * 4 + top]) top = c; } o[k * 4 + top] += left; } keep(i, o, 4, { componentType: 5121, normalized: true }); }
    }
    const i = g.accessors[p.indices];
    if (i.componentType === 5125 && verts < 65536) { const o = Uint16Array.from(read(p.indices)); fresh.set(i.bufferView, { data: Buffer.from(o.buffer) }); i.componentType = 5123; delete i.min; delete i.max; }
  }
  // pack everything again
  const out = []; let at = 0;
  g.bufferViews.forEach((v, i) => { const q = fresh.get(i), d = q ? q.data : bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); v.byteOffset = at; v.byteLength = d.length; if (q?.stride) v.byteStride = q.stride; const pad = (4 - (d.length % 4)) % 4; out.push(d, Buffer.alloc(pad)); at += d.length + pad; });
  g.buffers = [{ byteLength: at }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) g[k] = [...new Set([...(g[k] ?? []), 'KHR_mesh_quantization'])];
  let js = Buffer.from(JSON.stringify(g)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8), body = Buffer.concat(out);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + body.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(body.length, 0); mid.writeUInt32LE(0x004e4942, 4);
  const whole = Buffer.concat([head, js, mid, body]); fs.writeFileSync(f, whole); after += whole.length;
}
console.log(`${files.length} modelos, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
