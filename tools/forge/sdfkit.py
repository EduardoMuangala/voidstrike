"""Sculpting kit: models are written as signed distance functions, then turned into
game-ready meshes (marching cubes -> decimation -> UV atlas -> textures sampled from the sculpt).

Axes follow three.js: +Y up, +Z forward, +X the character's left. Units are metres.
"""
import io, json, os, struct
from multiprocessing import get_context

import numpy as np

F = np.float32

# ------------------------------------------------------------------ maths
def v(*a): return np.array(a, F)

def norm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

def rot(x=0, y=0, z=0):
    """Euler XYZ in degrees -> matrix (columns are the rotated axes)."""
    x, y, z = np.radians([x, y, z])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)

# ------------------------------------------------------------------ primitives
def local(P, c, R=None):
    q = P - np.asarray(c, F)
    return q if R is None else q @ R

def ell(P, c, r, R=None):
    q = local(P, c, R); r = np.asarray(r, F)
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

def cap(P, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a = np.asarray(a, F); ba = np.asarray(b, F) - a
    q = P - a
    h = np.clip(q @ ba / float(ba @ ba), 0, 1)
    return np.linalg.norm(q - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)

def box(P, c, h, r=0.004, R=None):
    q = np.abs(local(P, c, R)) - (np.asarray(h, F) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r

def cyl(P, a, b, r, e=0.001):
    a = np.asarray(a, F); ba = np.asarray(b, F) - a
    L = float(np.linalg.norm(ba)); d = ba / L
    q = P - a; t = q @ d
    dx = np.linalg.norm(q - t[:, None] * d, axis=1) - r + e
    dy = np.abs(t - L / 2) - L / 2 + e
    return np.minimum(np.maximum(dx, dy), 0) + np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) - e

def torus(P, c, R0, r, axis=1, scale=None):
    q = local(P, c)
    if scale is not None: q = q / np.asarray(scale, F)
    o = [i for i in range(3) if i != axis]
    return np.hypot(np.hypot(q[:, o[0]], q[:, o[1]]) - R0, q[:, axis]) - r

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25

def smax(a, b, k): return -smin(-a, -b, k)

def sm(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ noise
_rng = np.random.default_rng(7)
_perm = np.concatenate([_rng.permutation(256)] * 3).astype(np.int32)
_grad = norm(_rng.normal(size=(256, 3))).astype(F)

def noise(P):
    i = np.floor(P).astype(np.int32); f = (P - i).astype(F); i &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10)
    out = np.zeros(len(P), F)
    for dx in (0, 1):
        wx = u[:, 0] if dx else 1 - u[:, 0]
        for dy in (0, 1):
            wy = u[:, 1] if dy else 1 - u[:, 1]
            for dz in (0, 1):
                wz = u[:, 2] if dz else 1 - u[:, 2]
                h = _perm[_perm[_perm[(i[:, 0] + dx) & 255] + ((i[:, 1] + dy) & 255)] + ((i[:, 2] + dz) & 255)]
                g = _grad[h]
                out += wx * wy * wz * (g[:, 0] * (f[:, 0] - dx) + g[:, 1] * (f[:, 1] - dy) + g[:, 2] * (f[:, 2] - dz))
    return out * 1.5

def fbm(P, o=3):
    s = np.zeros(len(P), F); a = 0.5
    for k in range(o):
        s += a * noise(P * 2.03 ** k + 17.3 * k); a *= 0.5
    return s

def pipe(P, r, n=6, closed=False):
    """Thin tube along points, as a mesh."""
    P = np.asarray(P, float); m = len(P); d = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); a = np.cross(d, [0, 1., .02]); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; b = np.cross(d, a); t = np.arange(n) / n * 2 * np.pi
    V = (P[:, None] + r * (np.cos(t)[None, :, None] * a[:, None] + np.sin(t)[None, :, None] * b[:, None])).reshape(-1, 3); T = []
    for i in range(m if closed else m - 1):
        for j in range(n): p, q, u, w = i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j; T += [(p, u, q), (p, w, u)]
    return V, np.array(T)

# ------------------------------------------------------------------ meshing
_model = None

def _pool(model):
    global _model
    _model = model
    return get_context('fork').Pool(os.cpu_count())

def _sdf(P): return _model.sdf(P)[0]
# A model with parts that come as plain meshes (see `extra` in build) answers for three things: 0 what is sculpted, 1 those
# parts, None everything together. Each surface is read from its own, so that a lid is never taken for the eye behind it.
def _only(k): _model.layer = k
def _blk(a):
    P, = a
    if not hasattr(_model, 'warp'): return _sdf(P)
    P = _model.unwarp(P).astype(F); _only(0); d = _sdf(P) * _model.stretch(P); _only(None); return d

def _normals(P):
    e = 0.0006
    k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F)
    n = np.zeros_like(P)
    for d in k: n += d * _sdf(P + d * e)[:, None]
    return norm(n)

def _surf(P, layer=None):
    """Push onto the true surface, then read normal, occlusion and paint."""
    if hasattr(_model, 'surf'): return _model.surf(P, layer)  # made of many pieces, see alfaiate.py
    _only(layer)
    for _ in range(getattr(_model, 'settle', 2)):
        n = _normals(P); d = _sdf(P)
        P = P - n * np.clip(d, -0.006, 0.006)[:, None]
    n = _normals(P); _, part = _model.sdf(P); _only(None)
    ao = np.zeros(len(P), F); w = 1.0; tot = 0
    for h in (0.006, 0.015, 0.035, 0.07):
        ao += w * np.clip(_sdf(P + n * h) / h, 0, 1); tot += w; w *= 0.75
    ao /= tot
    col, rough, mask = _model.paint(P, n, part, ao)
    return n, ao, col, rough, mask

def build(model, lo, hi, voxel, tris, tex, out, bones=None):
    from skimage.measure import marching_cubes
    import fast_simplification, xatlas
    lo, hi = v(*lo), v(*hi)
    if hasattr(model, 'warp'): lo, hi = model.room(lo, hi)  # the head is worked on under a magnifying glass
    dim = np.ceil((hi - lo) / voxel).astype(int) + 1
    B = 24
    vol = np.full(dim, 1.0, F)
    with _pool(model) as pool:
        # coarse pass finds which blocks can contain the surface
        nb = -(-dim // B)
        idx = np.stack(np.meshgrid(*[np.arange(n) for n in nb], indexing='ij'), -1).reshape(-1, 3)
        cen = lo + (idx * B + B / 2) * voxel
        d = np.concatenate(pool.map(_blk, [(c.astype(F),) for c in np.array_split(cen, 16)]))
        near = np.abs(d) < B * voxel * 0.87 * 1.5
        for i, dd in zip(idx[~near], d[~near]):
            s = tuple(slice(k * B, (k + 1) * B) for k in i); vol[s] = dd
        jobs, slots = [], []
        for i in idx[near]:
            ax = [np.arange(k * B, min((k + 1) * B, n)) for k, n in zip(i, dim)]
            G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
            slots.append((tuple(slice(a[0], a[-1] + 1) for a in ax), G.shape[:3]))
            jobs.append(((lo + G.reshape(-1, 3) * voxel).astype(F),))
        for (s, sh), r in zip(slots, pool.imap(_blk, jobs, chunksize=4)): vol[s] = r.reshape(sh)
        V, T, _, _ = marching_cubes(vol, 0.0, spacing=(voxel,) * 3)
        V = (V + lo).astype(F); T = T.astype(np.int32)
        print('sculpt', len(T), 'tris')
        # drop floating crumbs
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        g = coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(V),) * 2)
        _, lab = connected_components(g, directed=False)
        big = np.bincount(lab) > 250
        T = T[big[lab[T[:, 0]]]]
        V, T = fast_simplification.simplify(V, T, target_count=tris, agg=3)
        V = V.astype(F); T = T.astype(np.uint32)
        if hasattr(model, 'warp'): V = model.unwarp(V).astype(F)
        # outward winding
        q = (V - V.mean(0)).astype(float)
        if np.einsum('ij,ij->', q[T[:, 0]], np.cross(q[T[:, 1]], q[T[:, 2]])) < 0: T = T[:, ::-1].copy()
        own = len(V)
        if hasattr(model, 'extra'):  # parts too thin to sculpt come as plain meshes
            for Ve, Te in model.extra(): T = np.concatenate([T, (Te + len(V)).astype(np.uint32)]); V = np.concatenate([V, Ve.astype(F)])
        count = len(V); plain = np.arange(count) >= own; N = np.zeros_like(V)
        for k in (0, 1):
            if (plain == k).any(): N[plain == k] = _par(pool, _wrapn, V[plain == k], k if hasattr(model, 'extra') else None)
        # a model can ask for more texture where people look
        atlas = xatlas.Atlas(); atlas.add_mesh(model.focus(V).astype(F) if hasattr(model, 'focus') else V, T, N)
        co = xatlas.ChartOptions(); co.max_cost = 4.0; co.normal_deviation_weight = 1.2
        po = xatlas.PackOptions(); po.resolution = tex; po.padding = 5; po.bilinear = True
        atlas.generate(co, po)
        vm, T2, UV = atlas[0]
        V, N, T = V[vm], N[vm], T2.astype(np.uint32); UV = UV.astype(F)
        print('mesh', len(T), 'tris', len(V), 'verts, atlas use %.2f' % atlas.utilization)
        maps = _texture(pool, V, N, T, UV, tex, plain[vm] if hasattr(model, 'extra') else None)
    prims = dict(POSITION=V, NORMAL=N, TEXCOORD_0=UV)
    if bones is not None:
        J, W = model.weights(V)
        # eyes are told from the skin around them by having the same joint four times
        if getattr(model, '_ne', 0): e = vm >= count - model._ne; J[e] = list(bones).index('head'); W[e] = (1, 0, 0, 0)
        prims['JOINTS_0'] = J.astype(np.uint8); prims['WEIGHTS_0'] = W.astype(F)
    glb(out, prims, T, maps, bones, model.traits() if hasattr(model, 'traits') else None)
    print(out, os.path.getsize(out) // 1024, 'KB')

def _wrapn(a): _only(a[1]); n = _normals(a[0]); _only(None); return n
def _wraps(a): return _surf(*a)
def _par(pool, fn, P, layer):
    return np.concatenate(pool.map(fn, [(c.astype(F), layer) for c in np.array_split(P, max(1, len(P) // 20000))]))

def _texture(pool, V, N, T, UV, S, plain=None):
    """Rasterise the atlas, then evaluate the sculpt at every texel."""
    tid = np.full((S, S), -1, np.int32); bar = np.zeros((S, S, 3), F); small = []
    uvp = UV * S - 0.5
    for t, tri in enumerate(T):
        a, b, c = uvp[tri]
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, S)
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        w0 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den
        w1 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den
        w2 = 1 - w0 - w1
        m = np.minimum(np.minimum(w0, w1), w2) >= -0.02
        if not m.any(): small.append(t); continue
        tid[y0:y1, x0:x1][m] = t
        bar[y0:y1, x0:x1][m] = np.stack([w0, w1, w2], -1)[m]
    # what is smaller than a dot gets the dot it lies on, if nobody else has it: otherwise it would show its neighbour's paint
    for t in small:
        x, y = np.clip(np.round(uvp[T[t]].mean(0)).astype(int), 0, S - 1)
        if tid[y, x] < 0: tid[y, x] = t; bar[y, x] = 1 / 3
    ok = tid >= 0; tt = T[tid[ok]]; bb = bar[ok][:, :, None]
    P = (V[tt] * bb).sum(1).astype(F); n0 = norm((N[tt] * bb).sum(1))
    n, ao, col, rough, mask = np.zeros((len(P), 3), F), np.zeros(len(P), F), np.zeros((len(P), 3), F), np.zeros(len(P), F), np.zeros(len(P), F)
    kind = np.zeros(len(P), int) if plain is None else plain[tt[:, 0]].astype(int)
    for k in np.unique(kind):
        w = np.where(kind == k)[0]
        if not len(w): continue
        res = pool.map(_wraps, [(P[c], None if plain is None else k) for c in np.array_split(w, len(w) // 12000 + 1)], chunksize=2)
        for a, x in zip((n, ao, col, rough, mask), zip(*res)): a[w] = np.concatenate(x)
    # tangent frame identical to three.js' derivative based one
    q0, q1 = V[tt[:, 1]] - V[tt[:, 0]], V[tt[:, 2]] - V[tt[:, 0]]
    s0, s1 = UV[tt[:, 1]] - UV[tt[:, 0]], UV[tt[:, 2]] - UV[tt[:, 0]]
    p1, p0 = np.cross(q1, n0), np.cross(n0, q0)
    Tn = p1 * s0[:, :1] + p0 * s1[:, :1]; Bn = p1 * s0[:, 1:] + p0 * s1[:, 1:]
    k = 1 / np.sqrt(np.maximum(np.maximum((Tn ** 2).sum(1), (Bn ** 2).sum(1)), 1e-20))[:, None]
    # where the picture is stretched or slanted the two are neither as long nor square to each other, so they are solved for
    Tn, Bn = Tn * k, Bn * k; tt_, tb, bb_ = (Tn * Tn).sum(1), (Tn * Bn).sum(1), (Bn * Bn).sum(1); a, b = (n * Tn).sum(1), (n * Bn).sum(1); de = tt_ * bb_ - tb * tb; fine = de > .02; de = np.where(fine, de, 1)
    tn = np.stack([np.where(fine, (a * bb_ - b * tb) / de, a), np.where(fine, (b * tt_ - a * tb) / de, b), np.maximum((n * n0).sum(1), 0.15)], -1)
    tn = norm(tn) * v(1, -1, 1)  # green points up in a glb, against the way the rows of the picture run
    from scipy.ndimage import distance_transform_edt
    ij = distance_transform_edt(~ok, return_distances=False, return_indices=True)
    def img(vals):
        a = np.zeros((S, S, 3), F); a[ok] = vals
        return (np.clip(a[ij[0], ij[1]], 0, 1) * 255 + 0.5).astype(np.uint8)
    srgb = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - 0.055)
    return dict(color=img(srgb), normal=img(tn * 0.5 + 0.5), orm=img(np.stack([ao, rough, mask], -1)))

# ------------------------------------------------------------------ glb writer
def glb(path, prims, idx, maps, bones=None, traits=None):
    from PIL import Image
    buf = bytearray(); views, acc = [], []
    def view(b, target=None):
        while len(buf) % 4: buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), **({'target': target} if target else {})))
        buf.extend(b); return len(views) - 1
    def accessor(a, typ, target=None):
        ct = {np.dtype(np.float32): 5126, np.dtype(np.uint32): 5125, np.dtype(np.uint8): 5121}[a.dtype]
        d = dict(bufferView=view(a.tobytes(), target), componentType=ct, count=len(a), type=typ)
        if typ == 'VEC3': d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(d); return len(acc) - 1
    names = {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}
    attr = {k: accessor(np.ascontiguousarray(a), names[a.shape[1]], 34962) for k, a in prims.items()}
    ind = accessor(idx.reshape(-1).astype(np.uint32), 'SCALAR', 34963)
    images, tex = [], {}
    for k, im in maps.items():
        b = io.BytesIO(); Image.fromarray(im).save(b, 'WEBP', quality=90 if k == 'normal' else 84, method=5)
        images.append(dict(bufferView=view(b.getvalue()), mimeType='image/webp', name=k)); tex[k] = len(images) - 1
    g = dict(asset=dict(version='2.0', generator='voidstrike forge'), scene=0, scenes=[dict(nodes=[0])],
             extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'],
             textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i))) for i in range(len(images))],
             materials=[dict(name='forge', pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex['color']),
                             metallicRoughnessTexture=dict(index=tex['orm'])), normalTexture=dict(index=tex['normal']),
                             occlusionTexture=dict(index=tex['orm']))],
             meshes=[dict(primitives=[dict(attributes=attr, indices=ind, material=0)])], nodes=[dict(mesh=0, name='mesh')])
    if traits: g['nodes'][0]['extras'] = traits
    if bones:
        order = list(bones)
        ibm = np.zeros((len(order), 16), F)
        for i, b in enumerate(order):
            par, pos = bones[b]; pp = bones[par][1] if par else (0, 0, 0)
            g['nodes'].append(dict(name=b, translation=[float(x - y) for x, y in zip(pos, pp)],
                                   children=[order.index(c) + 1 for c in order if bones[c][0] == b]))
            if not g['nodes'][-1]['children']: del g['nodes'][-1]['children']
            m = np.eye(4, dtype=F); m[:3, 3] = -np.array(pos, F); ibm[i] = m.T.reshape(-1)
        acc.append(dict(bufferView=view(ibm.tobytes()), componentType=5126, count=len(order), type='MAT4'))
        g['skins'] = [dict(joints=list(range(1, len(order) + 1)), inverseBindMatrices=len(acc) - 1, skeleton=1)]
        g['nodes'][0]['skin'] = 0
        g['scenes'][0]['nodes'].append(1)
    g['images'] = images; g['bufferViews'] = views; g['accessors'] = acc; g['buffers'] = [dict(byteLength=len(buf))]
    while len(buf) % 4: buf.append(0)
    js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
