"""First step from a scanned plant (Poly Haven, CC0) to one that a phone can draw. `python prep.py <dir with the scans> <outdir> [names]`

A tree becomes its trunk and thick branches as a mesh, and everything finer as heaps ("clusters") that bake.mjs takes pictures of."""
import json, os, sys
import numpy as np
from scipy.cluster.vq import kmeans2
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

# wood: materials that stay a mesh as far as they are thick. k: small heaps, big heaps. wide: squeezed sideways, for trees that stand in a crowd
PLAN = {
    'sombra': dict(src='tree_small_02', height=5.6, wood=[2, 0], leaf=[1], k=(72, 12), tris=(1900, 420, 110)),
    'jacaranda': dict(src='jacaranda_tree', height=7.2, wood=[1, 0], leaf=[2], k=(84, 14), tris=(2300, 520, 120)),
    'ilheu': dict(src='island_tree_01', height=5.2, wood=[0, 2], leaf=[1], k=(72, 12), tris=(1900, 420, 110)),
    'arbusto': dict(src='searsia_lucida', height=1.55, nodes=['searsia_lucida_c_LOD0', 'searsia_lucida_d_LOD0', 'searsia_lucida_e_LOD0'], at=[(0, 0), (.42, .22), (-.38, .30)], wood=[], leaf=[0, 1, 2], k=(26, 4), tris=(0, 0, 0)),
    'feto': dict(src='fern_02', height=.92, nodes=['fern_02_b', 'fern_02_a'], at=[(0, 0), (.30, .22)], mesh=(1000, 190)),
    'arum': dict(src='anthurium_botany_01', height=1.35, nodes=['anthurium_botany_01_a', 'anthurium_botany_01_b', 'anthurium_botany_01_c'], at=[(0, 0), (.42, .15), (-.18, .45)], mesh=(900, 170)),
    'vinca': dict(src='periwinkle_plant', height=.36, nodes=['periwinkle_plant_04_LOD0', 'periwinkle_plant_05_LOD0', 'periwinkle_plant_06_LOD0', 'periwinkle_plant_06_LOD0'], at=[(0, 0), (.07, .05), (-.06, .06), (.03, -.08)], mesh=(2400, 700)),
    'gazania': dict(src='flower_gazania', height=.22, nodes=['flower_gazania_d_LOD0', 'flower_gazania_c_LOD0', 'flower_gazania_a_LOD0'], at=[(0, 0), (.13, .06), (-.07, .13)], mesh=(2200, 700)),
    'ursinia': dict(src='flower_ursinia', height=.28, nodes=['flower_ursinia_c_LOD0', 'flower_ursinia_d_LOD0'], at=[(0, 0), (.10, .08)], mesh=(2400, 700)),
}

def load(d):
    g = json.load(open(d + '/m.gltf')); B = [np.fromfile(d + '/' + b['uri'], np.uint8) for b in g['buffers']]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); w = np.dtype(T).itemsize * n; s = v.get('byteStride', w)
        raw = B[v['buffer']][o:o + s * (a['count'] - 1) + w]
        return (raw.view(T).reshape(-1, n) if s == w else np.lib.stride_tricks.as_strided(raw, (a['count'], w), (s, 1)).copy().view(T)).copy()
    out = []
    for q in g['nodes']:
        if 'mesh' not in q: continue
        S = np.array(q.get('scale', [1, 1, 1])); x, y, z, w = q.get('rotation', [0, 0, 0, 1])
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        out.append((q['name'], [(p['material'], (acc(p['attributes']['POSITION']) * S) @ R.T, acc(p['attributes']['NORMAL']) @ R.T, acc(p['attributes']['TEXCOORD_0']), acc(p['indices'])[:, 0].astype(np.int64).reshape(-1, 3)) for p in g['meshes'][q['mesh']]['primitives']]))
    pics = {}
    for i, m in enumerate(g['materials']):
        t = m['pbrMetallicRoughness'].get('baseColorTexture'); n = m.get('normalTexture')
        im = lambda t: d + '/' + g['images'][g['textures'][t['index']]['source']]['uri'] if t else None
        pics[i] = (im(t), im(n))
    return out, pics

def comps(F, n):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); return connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]

def join(parts):
    P, N, U, F, M, o = [], [], [], [], [], 0
    for m, p, n, u, f in parts: P.append(p); N.append(n); U.append(u); F.append(f + o); M.append(np.full(len(f), m)); o += len(p)
    return [np.concatenate(x) for x in (P, N, U, F, M)]

def weld(P, F):
    """The same corner may be stored once for every patch of the picture; for finding pieces it counts once."""
    q = np.round(P / 1e-4).astype(np.int64); _, inv = np.unique(q, axis=0, return_inverse=True); return inv.reshape(-1)[F]

def make(name, src, out):
    c = PLAN[name]; plants, pics = load(f"{src}/{c['src']}"); r = np.random.default_rng(5); os.makedirs(out, exist_ok=True)
    if 'nodes' in c:
        D = dict(plants); parts = [(m, p + np.array([a[0], 0, a[1]]), n, u, f) for k, a in zip(c['nodes'], c['at']) for m, p, n, u, f in D[k]]
    else: parts = plants[0][1]
    P, N, U, F, M = join(parts); s = c['height'] / (P[:, 1].max()); P = P * s
    head = {'name': name, 'src': c['src'], 'pics': {str(k): v for k, v in pics.items()}, 'plan': {k: c[k] for k in ('k', 'tris', 'mesh') if k in c}}; bins = {}
    def put(k, a): bins[k] = a; head.setdefault('arrays', {})[k] = [str(a.dtype), len(a)]
    if 'mesh' in c:
        put('P', P.astype(np.float32)); put('N', N.astype(np.float32)); put('U', U.astype(np.float32)); put('F', F.astype(np.uint32).reshape(-1)); C = np.zeros(len(F), np.int64); K = [C, C]
        keep = np.arange(len(F))
    else:
        wood = np.zeros(len(F), bool)
        for i, m in enumerate(c['wood']):
            s_ = np.where(M == m)[0]
            if not i: wood[s_] = True; continue
            # of the branches, the biggest ones: as many as carry two thirds of all the bark
            lab = comps(weld(P, F[s_]), len(P)); f = F[s_]; L = lab[weld(P, F[s_])[:, 0]]; area = np.linalg.norm(np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]), axis=1); A = np.bincount(L, area); o = np.argsort(-A); cut = np.searchsorted(np.cumsum(A[o]), A.sum() * .66) + 1; big = np.zeros(len(A), bool); big[o[:min(cut, 260)]] = True; wood[s_] = big[L]; print(name, 'branches', (A > 0).sum(), 'kept', big.sum())
        if wood.any():
            f = F[wood]; ids, inv = np.unique(f, return_inverse=True); put('WP', P[ids].astype(np.float32)); put('WN', N[ids].astype(np.float32)); put('WU', U[ids].astype(np.float32)); put('WF', inv.reshape(-1).astype(np.uint32))
        keep = np.where(~wood)[0]; f = F[keep]; w = weld(P, f); lab = comps(w, len(P))[w[:, 0]]; _, lab = np.unique(lab, return_inverse=True); n = np.bincount(lab); mid = np.stack([np.bincount(lab, P[f].mean(1)[:, i]) / n for i in range(3)], 1)
        put('P', P.astype(np.float32)); put('N', N.astype(np.float32)); put('U', U.astype(np.float32)); K = []
        for k in c['k']:
            q = mid[r.choice(len(mid), min(len(mid), 60000), p=n / n.sum())]; cen, _ = kmeans2(q, k, minit='++', seed=3, iter=25); K.append(cKDTree(cen).query(mid)[1][lab])
        put('F', f.astype(np.uint32).reshape(-1)); M = M[keep]
    # for every way of heaping, an order of the triangles in which each heap is one stretch, split by material
    for j, C in enumerate(K):
        if 'mesh' in c: M_ = M
        else: M_ = M
        o = np.lexsort((M_, C)); put(f'O{j}', o.astype(np.uint32)); f = F[keep][o] if 'mesh' not in c else F[o]; runs = []
        for k in np.unique(C):
            s_ = np.where(C[o] == k)[0]; p = P[f[s_]].reshape(-1, 3); a = []
            for m in np.unique(M_[o][s_]): t = s_[M_[o][s_] == m]; a.append([int(m), int(t[0]), int(len(t))])
            lo, hi = np.percentile(p[::max(1, len(p) // 200000)], [.4, 99.6], axis=0); runs.append(dict(runs=a, lo=lo.round(4).tolist(), hi=hi.round(4).tolist()))
        head[f'heaps{j}'] = runs
    head['box'] = [P.min(0).tolist(), P.max(0).tolist()]
    with open(f'{out}/{name}.bin', 'wb') as h:
        for k, a in bins.items(): h.write(a.tobytes())
    json.dump(head, open(f'{out}/{name}.json', 'w')); print(name, 'tris', len(F), 'heaps', [len(head[f'heaps{j}']) for j in range(2)], flush=True)

for n in sys.argv[3:] or PLAN: make(n, sys.argv[1], sys.argv[2])
