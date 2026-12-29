// Second step: photographs the heaps that prep.py made, thins the wood, and writes public/ops/flora/<name>.json with its three pictures.
//   node bake.mjs <dir of prep.py> <name>            (the pictures come out as png; pack.py makes them webp)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, name] = process.argv.slice(2), h = JSON.parse(fs.readFileSync(`${dir}/${name}.json`)), raw = fs.readFileSync(`${dir}/${name}.bin`);
const A = {}; { let o = 0; for (const [k, [t, n]] of Object.entries(h.arrays)) { const T = { float32: Float32Array, uint32: Uint32Array }[t], w = k === 'U' || k === 'WU' ? 2 : /^W?[PN]$/.test(k) ? 3 : 1, b = n * w * 4; A[k] = new T(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + o + b)); o += b; } }
await S.ready;
const mesh = !!h.plan.mesh, SIZE = 2048;
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// ---- where every heap is photographed from, and where its picture goes
const tiles = [], heaps = [0, 1].map((j) => (mesh && j === 0 ? [] : h[`heaps${j}`]).map((q, i) => {
  const c = q.lo.map((v, k) => (v + q.hi[k]) / 2), e = q.lo.map((v, k) => (q.hi[k] - v) / 2), a = rnd() * 3.14, views = [];
  for (const [t, up] of mesh ? [[a, 0.05], [a + 1.57, 0.05], [a, 1.35]] : j ? [[a, -0.15], [a + 1.57, 0.10], [a + 0.6, 1.25]] : [[a, -0.15], [a + 1.35, 0.55]]) {
    const d = [Math.sin(t) * Math.cos(up), Math.sin(up), Math.cos(t) * Math.cos(up)], r = V.n(V.x([0, 1, 0], d)), u = V.x(d, r), half = (w) => Math.abs(w[0]) * e[0] + Math.abs(w[1]) * e[1] + Math.abs(w[2]) * e[2];
    const T = { heap: i, j, d, r, u, c, w: half(r) * 0.96 + 1e-3, h: half(u) * 0.96 + 1e-3, z: half(d) * 1.6 + 0.05, big: j };
    views.push(T); tiles.push(T);
  }
  return { c, e, views };
}));
const side = mesh ? 2 : Math.ceil(Math.sqrt(tiles.reduce((s, t) => s + (t.big ? 4 : 1), 0))), busy = new Set(), W = mesh ? 2048 : SIZE, H = mesh ? 1024 : SIZE, cell = mesh ? 512 : Math.floor(SIZE / side);
for (const t of [...tiles].sort((a, b) => b.big - a.big)) {
  const s = t.big && !mesh ? 2 : 1; let done = false;
  for (let y = 0; y + s <= side + (mesh ? 0 : 2) && !done; y++) for (let x = 0; x + s <= side && !done; x++) {
    let free = true; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) if (busy.has(`${x + a},${y + b}`)) free = false;
    if (!free) continue; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) busy.add(`${x + a},${y + b}`);
    t.px = [(mesh ? 1024 : 0) + x * cell, y * cell, s * cell]; if (t.px[1] + t.px[2] > H) throw new Error('no room'); done = true;
  }
}
// ---- the photographs
fs.writeFileSync(`${dir}/${name}.job.json`, JSON.stringify({ tiles, W, H, mesh, pics: h.pics, arrays: h.arrays, heaps: [h.heaps0, h.heaps1] }));
const root = path.resolve(dir, '..'), srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<canvas id=c></canvas>'); } s.setHeader('content-type', u.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); const f = u.startsWith('/three/') ? path.resolve(new URL('../../../node_modules/three/build/', import.meta.url).pathname, u.slice(7)) : path.join(root, u); fs.createReadStream(f).on('error', () => { s.statusCode = 404; s.end(); }).pipe(s); }).listen(0);
await new Promise((r) => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', (m) => console.log('page', m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('page', e.message));
await p.goto(`http://localhost:${srv.address().port}/`);
const pics = await p.evaluate(async ([base, name]) => {
  const T = await import('/three/three.module.js'), J = await (await fetch(`/${base}/${name}.job.json`)).json(), raw = await (await fetch(`/${base}/${name}.bin`)).arrayBuffer(), A = {}; let o = 0;
  for (const [k, [t, n]] of Object.entries(J.arrays)) { const w = /^W?U$/.test(k) ? 2 : /^W?[PN]$/.test(k) ? 3 : 1; A[k] = new (t === 'float32' ? Float32Array : Uint32Array)(raw, o, n * w); o += n * w * 4; }
  const r = new T.WebGLRenderer({ canvas: document.getElementById('c'), alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true }); r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.setClearColor(0, 0);
  const K = J.mesh ? 1 : 2, tex = async (u) => { if (!u) return null; const f = u.slice(u.indexOf('ph/') + 3), im = await createImageBitmap(await (await fetch('/' + f)).blob()); const t = new T.Texture(im); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const mats = {}; for (const [k, [c, n, a]] of Object.entries(J.pics)) mats[k] = [await tex(c), await tex(n), await tex(a)];
  const geo = [0, 1].map((j) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A.P, 3)); g.setAttribute('normal', new T.BufferAttribute(A.N, 3)); g.setAttribute('uv', new T.BufferAttribute(A.U, 2)); const O = A['O' + j], I = new Uint32Array(O.length * 3); for (let i = 0; i < O.length; i++) { I[i * 3] = A.F[O[i] * 3]; I[i * 3 + 1] = A.F[O[i] * 3 + 1]; I[i * 3 + 2] = A.F[O[i] * 3 + 2]; } g.setIndex(new T.BufferAttribute(I, 1)); return g; });
  const M = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: null }, a: { value: null }, hasA: { value: 0 }, mode: { value: 0 }, R: { value: new T.Vector3() }, U: { value: new T.Vector3() }, D: { value: new T.Vector3() }, C: { value: new T.Vector3() }, z: { value: 1 } },
    vertexShader: 'varying vec2 u; varying vec3 n, w; void main(){ u = uv; n = normal; w = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }',
    fragmentShader: `uniform sampler2D c, a; uniform float hasA, mode, z; uniform vec3 R, U, D, C; varying vec2 u; varying vec3 n, w;
      void main(){ if ( hasA > .5 && texture2D( a, u ).r < .5 ) discard; vec3 m = normalize( n ); if ( dot( m, D ) < 0. ) m = -m; float k = clamp( dot( w - C, D ) / z * .5 + .5, 0., 1. );
        // what lies deeper in the heap gets less light
        if ( mode < .5 ) gl_FragColor = vec4( texture2D( c, u ).rgb * mix( .72, 1.04, k ), 1. ); else gl_FragColor = vec4( dot( m, R ) * .5 + .5, -dot( m, U ) * .5 + .5, hasA > .5 ? .8 : .15, 1. ); }` });
  const me = new T.Mesh(geo[0], M); me.frustumCulled = false; const sc = new T.Scene(); sc.add(me);
  const out = [];
  for (const mode of [0, 1]) {
    r.setSize(J.W * K, J.H * K, false); r.setScissorTest(false); r.setViewport(0, 0, J.W * K, J.H * K); r.clear(); r.setScissorTest(true);
    for (const t of J.tiles) {
      const [x, y, s] = t.px, pad = 1.03, v = (q) => new T.Vector3(...q), cam = new T.OrthographicCamera(-t.w * pad, t.w * pad, t.h * pad, -t.h * pad, 0.01, t.z * 4 + 10);
      cam.position.copy(v(t.c)).addScaledVector(v(t.d), t.z * 2 + 5); cam.up.copy(v(t.u)); cam.lookAt(v(t.c)); cam.updateMatrixWorld();
      r.setViewport(x * K, (J.H - y - s) * K, s * K, s * K); r.setScissor(x * K, (J.H - y - s) * K, s * K, s * K); r.clearDepth();
      me.geometry = geo[t.j];
      for (const [m, from, n] of J.heaps[t.j][t.heap].runs) { const [c, , a] = mats[m]; Object.assign(M.uniforms.c, { value: c }); M.uniforms.a.value = a ?? c; M.uniforms.hasA.value = a ? 1 : 0; M.uniforms.mode.value = mode; M.uniforms.R.value.set(...t.r); M.uniforms.U.value.set(...t.u); M.uniforms.D.value.set(...t.d); M.uniforms.C.value.set(...t.c); M.uniforms.z.value = t.z / 1.6; me.geometry.setDrawRange(from * 3, n * 3); r.render(sc, cam); }
    }
    out.push(r.domElement.toDataURL('image/png').split(',')[1]);
  }
  return out;
}, [path.basename(path.resolve(dir)), name]);
await b.close(); srv.close();
pics.forEach((q, i) => fs.writeFileSync(`${dir}/${name}_${'cn'[i]}.png`, Buffer.from(q, 'base64')));
// ---- the geometry
const low = h.box[0], top = h.box[1], Hh = top[1], mid = [(low[0] + top[0]) / 2, Hh * 0.62, (low[2] + top[2]) / 2], ext = [(top[0] - low[0]) / 2, Hh * 0.42, (top[2] - low[2]) / 2];
const light = (q) => 0.38 + 0.62 * Math.min(1, Math.hypot((q[0] - mid[0]) / ext[0], (q[1] - mid[1]) / ext[1], (q[2] - mid[2]) / ext[2]) * 1.05), swing = (y) => 0.22 * Math.min(1, y / Hh) ** 2;
const fresh = () => ({ P: [], N: [], T: [], U: [], K: [], I: [] });
const quad = (g, t, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn), rot = (v) => [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s], r = rot(t.r), u = rot(t.u), d = rot(t.d), b0 = g.P.length / 3, [x, y, z] = t.px, e = 1.5;
  const away = mesh ? [0, 0.4, 0] : V.n([(t.c[0] - mid[0]) / ext[0], (t.c[1] - mid[1]) / ext[1] + 0.35, (t.c[2] - mid[2]) / ext[2]]), n = V.n(V.add(d, away, mesh ? 1 : 0.75));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = V.add(V.add(t.c, r, a * t.w * 1.03), u, b * t.h * 1.03); g.P.push(...q); g.N.push(...n); g.T.push(...r); g.U.push((x + e + (a * 0.5 + 0.5) * (z - 2 * e)) / W, (y + e + (0.5 - b * 0.5) * (z - 2 * e)) / H); g.K.push(mesh ? 0.35 + 0.65 * Math.min(1, q[1] / Hh * 1.4) : light(q), swing(q[1])); }
  g.I.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
};
const thin = (P, N, U, F, want, own) => {
  want = Math.min(want, F.length / 3);
  const look = new Float32Array((P.length / 3) * 5); for (let i = 0; i < P.length / 3; i++) look.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], i * 5);
  let q = F; for (const [w, e] of [[0.5, 0.02], [0.2, 0.05], [0.05, 0.15]]) { q = S.simplifyWithAttributes(F, P, 3, look, 5, [0.05, 0.05, 0.05, w, w], null, want * 3, e, own ? ['Permissive'] : ['Prune', 'Permissive'])[0]; if (q.length < want * 3.6) break; }
  if (q.length > want * 4.5 && !own) q = S.simplifySloppy(F, P, 3, null, want * 3, 0.1)[0];
  const ids = new Map(), I = Array.from(q, (i) => { if (!ids.has(i)) ids.set(i, ids.size); return ids.get(i); }); return { ids: [...ids.keys()], I };
};
const wood = (want) => { const g = fresh(), { ids, I } = thin(A.WP, A.WN, A.WU, A.WF, want); for (const i of ids) { const p = [...A.WP.subarray(i * 3, i * 3 + 3)], n = [...A.WN.subarray(i * 3, i * 3 + 3)]; g.P.push(...p); g.N.push(...n); g.T.push(...V.n(V.x([0, 1, 0.01], n))); g.U.push(A.WU[i * 2], A.WU[i * 2 + 1]); g.K.push(0.55 + 0.45 * Math.min(1, light(p) * 0.6 + 0.4), swing(p[1])); } g.I = I; return g; };
const own = (want) => {
  const g = fresh(), { ids, I } = thin(A.P, A.N, A.U, A.F, want, true), T = new Float32Array(ids.length * 3);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((k) => ids[k]), e1 = [0, 1, 2].map((k) => A.P[b * 3 + k] - A.P[a * 3 + k]), e2 = [0, 1, 2].map((k) => A.P[c * 3 + k] - A.P[a * 3 + k]), v1 = A.U[b * 2 + 1] - A.U[a * 2 + 1], v2 = A.U[c * 2 + 1] - A.U[a * 2 + 1], u1 = A.U[b * 2] - A.U[a * 2], u2 = A.U[c * 2] - A.U[a * 2], f = Math.sign(u1 * v2 - u2 * v1) || 1; for (const k of [I[i], I[i + 1], I[i + 2]]) for (let x = 0; x < 3; x++) T[k * 3 + x] += f * (e1[x] * v2 - e2[x] * v1); }
  ids.forEach((i, k) => { const p = [...A.P.subarray(i * 3, i * 3 + 3)]; g.P.push(...p); g.N.push(...A.N.subarray(i * 3, i * 3 + 3)); g.T.push(...V.n([...T.subarray(k * 3, k * 3 + 3)])); g.U.push((((A.U[i * 2] % 1) + 1) % 1) * 0.5, ((A.U[i * 2 + 1] % 1) + 1) % 1); g.K.push(0.35 + 0.65 * Math.min(1, (p[1] / Hh) * 1.5), 0.12 * (p[1] / Hh) ** 2); });
  g.I = I; return g;
};
const lods = [0, 1, 2].map((l) => {
  const g = fresh(), out = {};
  if (mesh) { if (l < 2) out.leaves = own(h.plan.mesh[l]); else { for (const q of heaps[1]) for (const t of q.views) quad(g, t); out.leaves = g; } return out; }
  if (l < 2) for (const q of heaps[0]) { quad(g, q.views[0]); quad(g, q.views[1]); if (!l) quad(g, q.views[0], 1.9); } else for (const q of heaps[1]) for (const t of q.views.slice(0, 2)) quad(g, t);
  out.leaves = g; if (A.WP) out.wood = wood(h.plan.tris[l]); return out;
});
const pack = (g) => g && ({ n: g.P.length / 3, P: b64(g.P, (v) => v, Float32Array), N: b64(g.N, (v) => Math.round(v * 127), Int8Array), T: b64(g.T, (v) => Math.round(v * 127), Int8Array), U: b64(g.U, (v) => v, Float32Array), K: b64(g.K, (v) => Math.round(Math.min(1, v) * 255), Uint8Array), I: b64(g.I, (v) => v, Uint16Array) }), b64 = (a, f, T) => Buffer.from(T.from(a, f).buffer).toString('base64');
fs.writeFileSync(`${dir}/${name}.out.json`, JSON.stringify({ height: Hh, wide: (ext[0] + ext[2]) / 2, box: h.box, big: heaps[1].flatMap((q) => q.views.slice(0, 2).map((t) => [t.px[0] / W, t.px[1] / H, t.px[2] / W, t.w, t.h])), lods: lods.map((l) => ({ leaves: pack(l.leaves), wood: pack(l.wood) })) }));
console.log(name, 'cell', cell, lods.map((l) => `${l.leaves.I.length / 3}+${(l.wood?.I.length ?? 0) / 3}`).join(' / '), 'heap', heaps[0][0]?.e.map((v) => v.toFixed(2)).join());
