"""After a bake: faces so small in the picture of the light that no texel of theirs was ever lit are black in the game.
They take the light of the nearest lit face that looks the same way.  python remenda.py <folder of a map> [--so-ver]"""
import sys, json, struct, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
T = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1', 5120: 'i1', 5122: '<i2'}; C = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)

def mend(d, save=True):
    f = bytearray(open(d + '/level.glb', 'rb').read()); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(bytes(f[20:20 + n])); base = 28 + n
    im = np.asarray(Image.open(d + '/light.webp').convert('RGB')).astype(int); H, W = im.shape[:2]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = C[a['type']]; t = np.dtype(T[a['componentType']])
        assert v.get('byteStride') in (None, c * t.itemsize); return np.frombuffer(f, t, a['count'] * c, base + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    P, N, U, I, M, at, where = [], [], [], [], [], 0, []
    for m in j['meshes']:
        for p in m['primitives']:
            a = p['attributes']; q = acc(a['POSITION']); u = acc(a['TEXCOORD_1']); assert u.dtype == np.dtype('<f4')
            P.append(q); N.append(acc(a['NORMAL'])); U.append(u); I.append(acc(p['indices']).reshape(-1, 3).astype(int) + at); M += [j['materials'][p['material']]['name']] * len(I[-1]); where.append((at, u)); at += len(q)
    P, N, U, I = map(np.concatenate, (P, N, U, I)); M = np.array(M); p, uv = P[I], U[I]; mid, nrm = p.mean(1), N[I].mean(1)
    size = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) / 2; e, k = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; area = np.abs(e[:, 0] * k[:, 1] - e[:, 1] * k[:, 0]) / 2 * W * H
    # the darkest of the corners and the middle, as the card reads them
    at_ = np.concatenate([uv, uv.mean(1)[:, None]], 1); lit = im[np.clip((at_[..., 1] * H).astype(int), 0, H - 1), np.clip((at_[..., 0] * W).astype(int), 0, W - 1)].sum(-1) / 3
    bad = (area < 3) & (size > .5) & (lit.min(1) < 14); good = (lit.min(1) > 30); fixed = 0
    for m in np.unique(M[bad]):
        b, g = np.flatnonzero(bad & (M == m)), np.flatnonzero(good & (M == m))
        if len(g) < 8: continue
        for i in b:
            s = np.sum((mid[g] - mid[i]) ** 2, 1) * (1 + 6 * np.clip(1 - nrm[g] @ nrm[i], 0, 2)); near = g[np.argmin(s)]
            if np.linalg.norm(mid[near] - mid[i]) > 30 + 4 * size[i] ** .5: continue
            U[I[i]] = uv[near].mean(0); fixed += 1
    # the large ones that got next to nothing of the picture have the light of whoever lies beside them in it: where that is far darker than round about, the usual light round about
    uv = U[I]; at_ = np.concatenate([uv, uv.mean(1)[:, None]], 1); lit = im[np.clip((at_[..., 1] * H).astype(int), 0, H - 1), np.clip((at_[..., 0] * W).astype(int), 0, W - 1)].sum(-1).min(1) / 3; thin = (area < 4) & (size > 12); odd = 0
    for m in np.unique(M[thin]):
        b, g = np.flatnonzero(thin & (M == m)), np.flatnonzero((M == m) & (size > 4))
        if len(g) < 12: continue
        for i in b:
            s = np.sum((mid[g] - mid[i]) ** 2, 1) * (1 + 6 * np.clip(1 - nrm[g] @ nrm[i], 0, 2)); near = g[np.argpartition(s, 11)[:12]]; near = near[np.argsort(lit[near])]; usual = near[7]
            if lit[i] < .72 * lit[usual]: U[I[i]] = U[I[usual]].mean(0); odd += 1
    print('   escuras ao pé das vizinhas', odd); fixed += odd
    if save and fixed:
        for o, u in where:
            v = np.frombuffer(f, np.uint8); start = u.__array_interface__['data'][0] - v.__array_interface__['data'][0]; f[start:start + u.nbytes] = U[o:o + len(u)].astype('<f4').tobytes() if 0 <= start else b''
        open(d + '/level.glb', 'wb').write(f)
    print(d.split('/')[-1], 'faces', len(I), 'sem luz', int(bad.sum()), 'remendadas', fixed, dict(zip(*[a.tolist() for a in np.unique(M[bad], return_counts=True)])) if bad.sum() < 1e5 else '')
if __name__ == '__main__': mend(sys.argv[1].rstrip('/'), '--so-ver' not in sys.argv)
