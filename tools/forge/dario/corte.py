"""Cut and drape: the white suit of Dário as cloth. Writes roupa.npz (jacket and trousers after hanging), and clay for a look."""
import sys, ctypes, time
sys.path.insert(0, '/home/user/voidstrike/tools/forge')
from sdfkit import *
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
SH, EL, WR = v(.178, 1.427, -.005), v(.378, 1.222, -.012), v(.555, 1.042, .015)
HIP, KN, AN = v(.095, .93, 0), v(.115, .51, .012), v(.125, .10, -.02)
ARM = norm(EL - SH); FORE = norm(WR - EL)
def mirror(P): M = P.copy(); M[:, 0] = np.abs(M[:, 0]); return M
def loft(P, tab, p=2.25):
    """Body known at some heights: half width, front, back, middle."""
    y = np.array([t[0] for t in tab]); Y = np.linspace(y[0], y[-1], 400); T = [PchipInterpolator(y, [t[i] for t in tab])(Y) for i in (1, 2, 3)]
    X, H, Z = np.abs(P[:, 0]), np.clip(P[:, 1], y[0], y[-1]), P[:, 2]
    def R(h): w, f, b = (np.interp(h, Y, t) for t in T); c = (f + b) / 2; a = (f - b) / 2; r = np.hypot(X, Z - c) + 1e-6; return r, r / ((X / w) ** p + (np.abs(Z - c) / a) ** p + 1e-9) ** (1 / p)
    r, q = R(H); e = .006; s = (R(np.clip(H + e, y[0], y[-1]))[1] - R(np.clip(H - e, y[0], y[-1]))[1]) / (2 * e); d = (r - q) / np.sqrt(1 + np.minimum(s * s, 4))
    o = np.maximum(np.maximum(y[0] - P[:, 1], P[:, 1] - y[-1]), 0); return np.where(o > 0, np.hypot(np.maximum(d, 0), o), d)
#        height  half   front   back
BODY = [(.80, .165, .098, -.118), (.88, .170, .102, -.128), (.95, .165, .104, -.120), (1.02, .153, .104, -.098), (1.10, .145, .104, -.086), (1.18, .152, .108, -.092), (1.28, .167, .116, -.108), (1.36, .172, .114, -.114), (1.43, .160, .092, -.108), (1.49, .110, .056, -.088), (1.53, .066, .040, -.076), (1.58, .055, .036, -.072)]
SEAT = [(.825, .040, .012, -.030), (.85, .115, .055, -.085), (.89, .162, .096, -.120)] + BODY[2:]
def body(P, o=0.):
    M = mirror(P); d = loft(P, BODY); d = smin(d, cap(M, (.050, 1.500, -.022), SH + v(-.010, .012, -.004), .046, .050), .040)
    a = smin(cap(M, SH, EL, .052, .042), cap(M, EL, WR, .042, .029), .03); a = smin(a, ell(M, SH + v(.004, .004, 0), (.056, .058, .056)), .03); return smin(d, a, .030) - o
def legs(P):
    M = mirror(P); l = cap(M, HIP + v(-.004, 0, -.006), KN, .084, .056); l = smin(l, cap(M, KN, AN, .055, .036), .03); l = smin(l, ell(M, (.119, .385, -.030), (.050, .115, .050)), .04); return smin(l, smax(loft(P, SEAT), P[:, 1] - 1.05, .01), .05)
def shoe(P): M = mirror(P); return smin(ell(M, (.127, .060, -.034), (.040, .056, .054)), ell(M, (.133, .042, .074), (.045, .040, .100)), .035)
# ---- what is cut
JACK = [(.785, .207, .127, -.153), (.86, .203, .126, -.154), (.94, .192, .124, -.143), (1.02, .177, .121, -.120), (1.10, .166, .120, -.104), (1.18, .172, .126, -.110), (1.28, .188, .135, -.124), (1.36, .192, .133, -.129), (1.43, .176, .110, -.121), (1.50, .118, .072, -.098), (1.56, .072, .054, -.086)]
def shoulders(M): return smin(cap(M, (.062, 1.520, -.026), (.188, 1.456, -.014), .036, .029), cap(M, (.10, 1.47, -.018), (.176, 1.440, -.010), .050, .042), .02)
def sleeve(M):
    s = cap(M, SH + v(.012, .006, 0), EL, .071, .059); s = smin(s, cap(M, EL, WR - FORE * .018, .059, .047), .02); return s
def jacket(P): M = mirror(P); d = smin(loft(P, JACK, 2.35), shoulders(M), .040); return smin(d, sleeve(M), .022)
def trousers(P):
    M = mirror(P); y = P[:, 1]; t = np.clip((HIP[1] - y) / (HIP[1] - .05), 0, 1); cx = np.interp(y, [.05, .10, .51, .93], [.126, .125, .117, .100]); cz = np.interp(y, [.05, .10, .51, .93], [-.008, -.010, .006, -.004])
    w = np.interp(y, [.05, .15, .51, .70, .88], [.076, .076, .084, .096, .102]); f = np.interp(y, [.05, .15, .51, .70, .88], [.100, .098, .094, .104, .112])
    # pressed: the front and the back of the leg come to an edge
    X, Z = np.abs(M[:, 0] - cx), np.abs(M[:, 2] - cz); p = 1.72; r = np.hypot(X, Z) + 1e-6; leg = r - r / ((X / w) ** p + (Z / f) ** p) ** (1 / p); leg = leg * .92; leg = smax(leg, y - .93, .06)
    return smin(leg, loft(P, [(.825, .060, .020, -.040), (.85, .135, .070, -.105), (.89, .172, .102, -.130), (.93, .176, .108, -.130), (.99, .163, .108, -.112), (1.045, .152, .106, -.094), (1.10, .150, .106, -.090)]), .055)

def crowd(fn, L):
    global _fn; _fn = fn
    with get_context('fork').Pool(4) as pool: return np.concatenate(pool.map(_go, L, 1))
def _go(a): return _fn(a)
def surface(fn, lo, hi, h, rounds=14, many=False):
    from skimage.measure import marching_cubes
    lo, hi = v(*lo), v(*hi); dim = np.ceil((hi - lo) / h).astype(int) + 1; B = 8; vol = np.ones(dim, F); nb = -(-dim // B); I = np.stack(np.meshgrid(*[np.arange(k) for k in nb], indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([fn(c.astype(F)) for c in np.array_split(lo + (I * B + B / 2) * h, 8)]); near = np.abs(d) < B * h * 1.35
    for i, dd in zip(I[~near], d[~near]): vol[tuple(slice(k * B, (k + 1) * B) for k in i)] = dd
    G = (I[near][:, None] * B + np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1).reshape(1, -1, 3)).reshape(-1, 3); G = G[(G < dim).all(1)]; vol[tuple(G.T)] = np.concatenate([fn((lo + c * h).astype(F)) for c in np.array_split(G, 30)]) if not many else crowd(fn, [(lo + c * h).astype(F) for c in np.array_split(G, 96)])
    V, T, _, _ = marching_cubes(vol.astype(F), 0., spacing=(h,) * 3); V = (V + lo).astype(F); return relax(V, T, fn, rounds)
def grad(fn, P, e=.0015): return norm(np.stack([fn(P + v(*(e * (np.arange(3) == i)))) - fn(P - v(*(e * (np.arange(3) == i)))) for i in range(3)], 1).astype(F))
def edges(T): E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); return np.unique(E, axis=0, return_counts=True)
def flip(V, T):
    """Turns edges whose other diagonal is shorter, some at a time, so that the threads are even."""
    T = T.copy(); H = {}
    for t, (a, b, c) in enumerate(T):
        for i, e in enumerate(((a, b), (b, c), (c, a))): H.setdefault((min(e), max(e)), []).append(t)
    seen = np.zeros(len(T), bool); done = 0; have = set(H)
    for (a, b), ts in H.items():
        if len(ts) != 2 or seen[ts[0]] or seen[ts[1]]: continue
        t0, t1 = ts; c = [q for q in T[t0] if q != a and q != b][0]; d = [q for q in T[t1] if q != a and q != b][0]
        if (min(c, d), max(c, d)) in have: continue
        if ((V[c] - V[d]) ** 2).sum() < .92 * ((V[a] - V[b]) ** 2).sum():
            i = list(T[t0]).index(a); a_, b_ = (a, b) if T[t0][(i + 1) % 3] == b else (b, a); T[t0] = (a_, d, c); T[t1] = (d, b_, c); seen[t0] = seen[t1] = True; done += 1; have.add((min(c, d), max(c, d)))
    return T, done
def relax(V, T, fn, rounds):
    from scipy.sparse import coo_matrix
    for r in range(rounds):
        E, k = edges(T); n = len(V); A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); V = V + (A @ V / np.maximum(np.asarray(A.sum(1)), 1) - V) * .55
        for _ in range(2): V = V - grad(fn, V.astype(F)) * fn(V.astype(F))[:, None]
        V = V.astype(F)
        if r in (2, 5, 8): T, k = flip(V, T)
    return V, T
def trim(V, T, keep, fine=.4):
    """Leaves only what lies where keep(P) < 0, and draws the edge exactly on the line."""
    g = keep(V); T = T[(g[T] < 0).sum(1) >= 2]; used = np.unique(T); m = -np.ones(len(V), int); m[used] = np.arange(len(used)); V, T = V[used].copy(), m[T]
    E, k = edges(T); b = np.unique(E[k == 1])
    for _ in range(4):
        n = np.stack([keep(V[b] + v(*(.001 * (np.arange(3) == i)))) - keep(V[b] - v(*(.001 * (np.arange(3) == i)))) for i in range(3)], 1) / .002; V[b] -= (n * (keep(V[b]) / np.maximum((n * n).sum(1), .2))[:, None]).astype(F)
    # the line itself is ironed: every place on the edge goes between its two neighbours
    B = E[k == 1]; nb = [[] for _ in range(len(V))]; [(nb[p].append(q), nb[q].append(p)) for p, q in B]; two = np.array([i for i in b if len(nb[i]) == 2]); A = np.array([nb[i] for i in two])
    for _ in range(6): n_ = V[A].mean(1) - V[two]; V[two] += (.5 * n_ * (np.linalg.norm(n_, axis=1) < .006)[:, None]).astype(F)
    return V.astype(F), T, b
def normals(V, T): n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.stack([sum(np.bincount(T[:, i], n[:, k], len(V)) for i in range(3)) for k in range(3)], 1); return norm(N).astype(F)
class Solid:
    """What the cloth falls on."""
    def __init__(self, fn, lo=(-.66, -.01, -.24), hi=(.66, 1.66, .24), h=.006): self.lo, self.h = v(*lo), h; self.n = np.ceil((v(*hi) - self.lo) / h).astype(np.int32) + 1; G = np.stack(np.meshgrid(*[np.arange(k) for k in self.n], indexing='ij'), -1).reshape(-1, 3); self.g = np.concatenate([fn((self.lo + c * h).astype(F)) for c in np.array_split(G, 60)]).astype(F)
lib = ctypes.CDLL('./pano.so'); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); ip = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_int)); cf = ctypes.c_float
def drape(V, T, rest, free, solid, steps=190, bend=.10, press=.5, gap=.004, fric=.25, grav=1.3, bendk=None, goal=None):
    E, _ = edges(T); H = {}
    for a, b, c in T.tolist():
        for e, o in (((a, b), c), ((b, c), a), ((c, a), b)): H.setdefault((min(e), max(e)), []).append(o)
    B = np.array([o for o in H.values() if len(o) == 2]); ln = lambda C: np.linalg.norm(rest[C[:, 0]] - rest[C[:, 1]], axis=1); rng = np.random.default_rng(1); C = np.concatenate([E, B]).astype(np.int32); L = ln(C).astype(F); kb = bend * np.ones(len(B)) if bendk is None else bendk(V[B].mean(1)) * bend
    K = np.r_[.95 * np.ones(len(E)), kb].astype(F); Kp = np.r_[press * np.ones(len(E)), kb].astype(F); o = rng.permutation(len(C)); C, L, K, Kp = (np.ascontiguousarray(a[o]) for a in (C, L, K, Kp))
    X = np.ascontiguousarray(V.astype(F)); U = np.zeros_like(X); O = np.zeros_like(X); w = np.ascontiguousarray(free.astype(F)); Q = X.copy(); goal = np.ascontiguousarray((np.zeros(len(X)) if goal is None else goal).astype(F))
    for damp, k in ((.97, steps), (.90, steps // 2), (.6, steps // 4)): lib.sew(fp(X), fp(U), fp(w), len(X), ip(C), fp(L), fp(K), fp(Kp), len(C), fp(solid.g), ip(solid.n), fp(solid.lo), cf(solid.h), cf(gap), cf(fric), k, 26, cf(1 / 90), cf(grav), cf(damp), fp(O), fp(Q), fp(goal))
    return X
def longer(P, along, fold):
    """The same cloth with more of it: `fold` says how much longer it is at every place of a line (length, extra)."""
    return along + np.interp(along, *fold)
def clay(path, parts):
    """parts: list of (V, T, colour)."""
    pal = np.zeros((8, 8 * len(parts), 3), np.uint8); VV, TT, NN, UU, n = [], [], [], [], 0
    for i, (V, T, c) in enumerate(parts): pal[:, i * 8:i * 8 + 8] = (np.array(c) * 255); VV.append(V); TT.append(T + n); NN.append(normals(V, T)); UU.append(np.tile([(i + .5) / len(parts), .5], (len(V), 1))); n += len(V)
    f = np.zeros((8, 8, 3), np.uint8); f[:] = (128, 128, 255); o = f.copy(); o[:] = (255, 200, 0); glb(path, dict(POSITION=np.concatenate(VV).astype(F), NORMAL=np.concatenate(NN).astype(F), TEXCOORD_0=np.concatenate(UU).astype(F)), np.concatenate(TT).astype(np.uint32), dict(color=pal, normal=f, orm=o))

def make_trousers():
    V, T = surface(trousers, (-.30, .02, -.20), (.30, 1.10, .20), .0075); V, T, b = trim(V, T, lambda P: np.maximum(P[:, 1] - 1.035, .058 + .25 * np.clip(P[:, 2], -.08, .10) - P[:, 1]))
    y = V[:, 1]; z = V[:, 2]; rest = V.copy(); s = longer(None, 1.035 - y, ([0, .09, .20, .45, .60, .80, 1.0], [0, .000, .004, .008, .016, .021, .034])); rest[:, 1] = 1.035 - s
    M = mirror(V); hem = sm(.30, .05, y)
    low = y < .070 + .25 * np.clip(z, -.08, .10); free = np.where(y > 1.022, 0, 1.); goal = .003 + .05 * sm(.86, 1.0, y) + .020 * sm(.12, .06, y); solid = Solid(lambda P: np.minimum(legs(P), shoe(P)))
    X = drape(V, T, rest, free, solid, bend=.22, gap=.003, fric=.35, goal=goal); return X, T, V
def make_jacket():
    V, T = surface(jacket, (-.62, .76, -.20), (.62, 1.60, .20), .0075)
    def keep(P):
        M = mirror(P); x, y, z = P.T; X = M[:, 0]; fl = (M - WR) @ FORE; arm = (np.linalg.norm(M - WR - fl[:, None] * FORE, axis=1) < .09) & (X > .33); g = np.where(arm, fl + .016, -9.)
        hem = np.interp(np.clip(z, -.12, .13), [-.12, 0, .13], [.800, .795, .788]); g = np.maximum(g, np.where(X < .30, hem - y, -9))
        # the opening: a deep V down to the button, and the quarters that swing away under it
        top = .0004 + np.clip(y - 1.125, 0, 9) * .190; low = np.clip(1.06 - y, 0, 9); q = .0004 + .30 * low ** 1.35 + 2.6 * np.clip(.885 - y, 0, 9) ** 1.35; w = np.where(y > 1.0925, top, q); g = np.maximum(g, np.where((z > .0) & (X < .30), (w - X) * .9, -9))
        neck = np.hypot(x, (z + .016) / 1.12) - .082 - .012 * sm(0, .06, z); g = np.maximum(g, np.where(y > 1.44, -neck, -9)); return g
    V, T, b = trim(V, T, keep)
    M = mirror(V); X, y, z = M.T; t = (M - SH) @ ARM; f = (M - EL) @ FORE; LU = np.linalg.norm(EL - SH); on = sm(.195, .255, X + (y < 1.25) * -.02 + 0 * y) * (X > .19)
    rest = V.copy(); sg = np.sign(V[:, 0]); al = np.where(f > 0, LU + f, t); ex = np.interp(al, [0, .06, .22, .34, .42, .54], [0, .003, .008, .018, .023, .028]) * on; d = np.where((f > 0)[:, None], FORE, ARM); rest += (d * ex[:, None]) * np.stack([sg, 0 * sg + 1, 0 * sg + 1], 1)
    body_ = 1 - on; s = np.interp(1.40 - y, [0, .1, .25, .35, .6], [0, .000, .001, .001, .001]); rest[:, 1] -= s * body_
    pad = shoulders(M) - .012; pinned = ((y > 1.44 - .25 * np.clip(X - .15, 0, 1)) & (X < .215) & (np.abs(z + .016) < .075)) | ((y > 1.47) & (X < .13)) | ((al > .519) & (X > .42)); free = np.where(pinned, 0, 1.)
    solid = Solid(lambda P: np.minimum(np.minimum(body(P, .007), trousers(P) + .005), smin(shoulders(mirror(P)) + .010, loft(P, JACK, 2.35) + .012, .03)))
    chest = lambda P: 1 + 4 * sm(1.10, 1.25, P[:, 1]) * (np.abs(P[:, 0]) < .19)
    X_ = drape(V, T, rest, free, solid, bend=.18, gap=.003, fric=.25, bendk=chest, goal=.0035 + body_ * (.018 + .05 * sm(1.10, 1.30, y) + .03 * sm(.95, .85, y))); return X_, T, V
if __name__ == '__main__':
    which = sys.argv[1]; t0 = time.time(); X, T, V0 = dict(calcas=make_trousers, casaco=make_jacket)[which](); print(which, len(X), len(T), '%.0fs' % (time.time() - t0)); np.savez(which + '.npz', V=X, T=T, V0=V0); clay(which + '.glb', [(X, T, (.75, .74, .70))])
