"""Cuts the clothes to measure in people who are already sculpted. `python talhe.py <file.glb> ...`

Three things a sculptor's dummy has and a person has not: shoulders a hand too wide, sleeves like pillows, and cloth that hangs on the arm
from the armpit down, so that a shirt opens like a wing as soon as somebody lifts a telephone. Points stay in the same order, so the lighter
versions made by lod.mjs go on fitting. Whoever has been here once is left alone (`asset.extras.talhe`)."""
import json, struct, sys
import numpy as np

SH, EL, WR = np.array([.195, 1.43, -.005]), np.array([.395, 1.225, -.012]), np.array([.572, 1.045, .015])
unit = lambda a: a / np.linalg.norm(a)
ARM, FORE = unit(EL - SH), unit(WR - EL); LU, LF = np.linalg.norm(EL - SH), np.linalg.norm(WR - EL)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
IN = .017  # how far each shoulder comes in
VERSION = 1
CT = {5126: 'f4', 5121: 'u1', 5123: 'u2', 5120: 'i1', 5125: 'u4'}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)

def hem(path):
    """Where the shirt ends and the trousers begin: passers-by have only the shirt dyed (crowdMaterial in src/ops/surface.ts)."""
    try: from folk import CAST
    except ImportError: return .92
    c = CAST.get(path.split('/')[-1][:-4], {}); return round(float(c.get('hem', .92)), 3)

def tailor(path):
    d = bytearray(open(path, 'rb').read()); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(bytes(d[20:20 + n])); base = 28 + n
    if j['asset'].get('extras', {}).get('talhe') == VERSION: print(path.split('/')[-1], 'já está'); return
    buf = np.frombuffer(bytes(d), 'u1').copy(); a = j['meshes'][0]['primitives'][0]['attributes']
    def view(i):
        c = j['accessors'][i]; b = j['bufferViews'][c['bufferView']]; m = NC[c['type']]; t = CT[c['componentType']]; w = np.dtype(t).itemsize * m; o = base + b.get('byteOffset', 0) + c.get('byteOffset', 0); st = b.get('byteStride') or w
        ix = o + np.arange(c['count'])[:, None] * st + np.arange(w); return ix, np.frombuffer(buf[ix].tobytes(), t).reshape(-1, m)
    def put(ix, data): buf[ix] = np.frombuffer(np.ascontiguousarray(data).tobytes(), 'u1').reshape(ix.shape)
    pi, P0 = view(a['POSITION']); ni, N0 = view(a['NORMAL']); ji, J = view(a['JOINTS_0']); wi, W = view(a['WEIGHTS_0']); T = view(j['meshes'][0]['primitives'][0]['indices'])[1].reshape(-1, 3).astype(int)
    names = [j['nodes'][q].get('name') for q in j['skins'][0]['joints']]; ix = {b: i for i, b in enumerate(names)}
    P = P0.astype(float); M = P.copy(); M[:, 0] = np.abs(M[:, 0]); x, y, z = M.T
    full = np.zeros((len(P), len(names))); np.add.at(full, (np.arange(len(P))[:, None], J), W.astype(float) / (255. if W.dtype == np.uint8 else 1.)); full /= full.sum(1, keepdims=True)
    arm = [ix[b + s] for b in ('arm', 'fore', 'hand') for s in 'LR']; was = full[:, arm].sum(1)
    # ---- what belongs to the arm: beyond a line from the top of the shoulder to the armpit, and from there down halfway between sleeve and side
    crease = np.where(y > 1.330, .176 + (y - 1.330) * -.04, .176 + (1.330 - y) * .56); half = np.interp(y, [1.18, 1.30, 1.36, 1.46], [.012, .018, .034, .044])
    g = sm(crease - half, crease + half, x)
    # hats, hair, straps and stiff things were told apart when they were sculpted: what never moved with an arm only does so on the cap of the shoulder
    t = (M - SH) @ ARM; perp = np.linalg.norm(M - SH - t[:, None] * ARM, axis=1); cap = (perp < .115) & (y > 1.33) & (y < 1.535)
    new = np.where((was > .004) | cap, g, 0.); new = np.where((y < 1.05) & (was < .5), 0., new); new = np.where(was > .985, np.maximum(new, sm(.10, .16, t) * (perp < .13)), new)
    left = P[:, 0] >= 0; rest = full.copy(); rest[:, arm] = 0; lost = rest.sum(1) < .02
    s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y); rest[lost] = 0; rest[lost, ix['hips']] = (1 - s1)[lost]; rest[lost, ix['spine']] = (s1 * (1 - s2))[lost]; rest[lost, ix['chest']] = (s1 * s2)[lost]; rest /= rest.sum(1, keepdims=True)
    part = np.zeros_like(full); e = sm(-.048, .048, (M - EL) @ unit(ARM + FORE)); h = sm(-.022, .012, (M - WR) @ FORE)
    for s, m in (('L', left), ('R', ~left)): part[m, ix['arm' + s]] = (1 - e)[m]; part[m, ix['fore' + s]] = (e * (1 - h))[m]; part[m, ix['hand' + s]] = (e * h)[m]
    full = rest * (1 - new)[:, None] + part * new[:, None]
    k = np.argsort(-full, 1)[:, :4]; w = np.take_along_axis(full, k, 1); w /= w.sum(1, keepdims=True)
    # ---- sleeves: whatever is thicker than an arm loses more than half of that
    tf = (M - EL) @ FORE; low = tf > 0; along = np.where(low, LU + tf, t); axis = np.where(low[:, None], EL + tf[:, None] * FORE, SH + t[:, None] * ARM); r = np.linalg.norm(M - axis, axis=1); mine = (new > .97) & (along > .02) & (along < LU + LF - .012)
    bins = np.linspace(0, LU + LF, 23); mid = (bins[1:] + bins[:-1]) / 2; mean = np.array([np.median(r[mine & (along >= p) & (along < q)]) if (mine & (along >= p) & (along < q)).sum() > 6 else np.nan for p, q in zip(bins[:-1], bins[1:])])
    ok = ~np.isnan(mean); mean = np.interp(mid, mid[ok], mean[ok]); mean = np.convolve(np.pad(mean, 1, 'edge'), [.25, .5, .25], 'valid')
    slim = np.interp(mid, [0, .10, LU, LU + .08, LU + LF], [.047, .043, .038, .036, .025]); thin = mean < .0415; want = np.where(mean > slim, slim + (mean - slim) * .42, mean); f = np.interp(along, mid, want / mean); f = np.where(along > LU + LF - .03, f + (1 - f) * sm(LU + LF - .03, LU + LF - .002, along), f); f = np.where(along < 0, np.interp(0, mid, want / mean), f)
    q = M + (axis - M) * ((1 - f) * new)[:, None]
    # ---- shoulders come in, and slope a little
    q[:, 0] -= IN * new; q[:, 1] -= .006 * new * sm(.12, .0, along)
    trap = sm(.075, .135, x) * sm(1.38, 1.46, y) * sm(1.56, 1.50, y) * (1 - new) * (z < .09); q[:, 1] -= .006 * trap
    Q = q.copy(); Q[:, 0] *= np.where(P[:, 0] < 0, -1, 1)
    # ---- light goes with the new shape: normals turn as much as the surface did
    _, same = np.unique(np.round(P0, 6), axis=0, return_inverse=True); same = same.ravel()
    def normals(V):
        c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); s = np.zeros((same.max() + 1, 3)); [np.add.at(s, same[T[:, i]], c) for i in range(3)]; s = s[same]; return s / np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-12)
    n0 = N0.astype(float)[:, :3] / 127.; n1 = n0 + (normals(Q) - normals(P)) * (new > .001)[:, None]; n1 /= np.maximum(np.linalg.norm(n1, axis=1, keepdims=True), 1e-9)
    put(pi, Q.astype('f4')); put(ni, np.round(n1 * 127).clip(-127, 127).astype('i1')); put(ji, k.astype('u1')); u = np.floor(w * 255 + .5).astype(int); u[:, 0] += 255 - u.sum(1); put(wi, u.astype('u1'))
    # ---- and the joints with them
    for b in j['nodes']:
        if b.get('name') in ('armL', 'armR'): b['translation'][0] -= IN * (1 if b['name'][-1] == 'L' else -1); b['translation'][1] -= .003
    bi, B = view(j['skins'][0]['inverseBindMatrices']); B = B.copy()
    for s, g_ in (('L', 1), ('R', -1)):
        for b in ('arm', 'fore', 'hand'): B[ix[b + s], 12] += IN * g_; B[ix[b + s], 13] += .003
    put(bi, B.astype('f4'))
    c = j['accessors'][a['POSITION']]
    if 'min' in c: c['min'], c['max'] = [float(v) for v in Q.min(0).astype('f4')], [float(v) for v in Q.max(0).astype('f4')]
    j['asset'].setdefault('extras', {}).update(talhe=VERSION, bainha=hem(path)); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); body = buf.tobytes()[20 + n:]
    out = struct.pack('<III', 0x46546C67, 2, 20 + len(js) + len(body)) + struct.pack('<II', len(js), 0x4E4F534A) + js + body; open(path, 'wb').write(out)
    print(path.split('/')[-1], 'manga', ' '.join(f'{v * 100:.1f}' for v in mean[::4]), '->', ' '.join(f'{v * 100:.1f}' for v in want[::4]))

if __name__ == '__main__':
    for p in sys.argv[1:]: tailor(p)
