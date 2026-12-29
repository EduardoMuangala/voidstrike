// Fewer triangles, on points that stay where they are. `node thin.mjs <in> <out> <triangles>`; in: count of points and of triangles (u32), points (f32 x 3), triangles (u32 x 3)
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
const [a, b, n] = process.argv.slice(2), f = fs.readFileSync(a), u = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), [p, t] = new Uint32Array(u, 0, 2), P = new Float32Array(u, 8, p * 3), T = new Uint32Array(u, 8 + p * 12, t * 3);
const [out, err] = S.simplify(T, P, 3, n * 3, 1, ['LockBorder']);
fs.writeFileSync(b, Buffer.from(out.buffer, out.byteOffset, out.byteLength)); console.log(t, '->', out.length / 3, 'error', err.toFixed(5));
