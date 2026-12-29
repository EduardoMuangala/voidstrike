"""Puts Dário together: cloth that has hung (corte.py), collars, lapels, buttons and shoes cut as clean pieces, and the skin sculpted under them."""
from corte import *
import folk, mao, struct
from folk import Folk, CAST, SKIN, EYE, ORDER, HANDM
from scipy.interpolate import LinearNDInterpolator
SHIFT = v(.017, .003, 0)
def grid(G, wrap=False):
    """(rows, cols, 3) points to a mesh."""
    n, m = G.shape[:2]; i = np.arange(n * m).reshape(n, m); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]; T = np.stack([np.stack([a, b, c], -1), np.stack([a, c, d], -1)], 2).reshape(-1, 3); return G.reshape(-1, 3).astype(F), T
def flipx(p): V, T = p; return V * v(-1, 1, 1), T[:, ::-1]
def join(*ps): V, T, n = [], [], 0; [(V.append(a), T.append(b + sum(len(q[0]) for q in ps[:i]))) for i, (a, b) in enumerate(ps)]; return np.concatenate(V), np.concatenate(T)
def facing(p, d):
    """Turns the piece so that it looks towards d (a direction, or away from a point's axis)."""
    V, T = p; n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); return (V, T) if (n * (d(V[T].mean(1)) if callable(d) else np.asarray(d))).sum() > 0 else (V, T[:, ::-1])
class On:
    """A cloth that others lie on."""
    def __init__(self, V, T): self.V, self.N, self.t = V, normals(V, T), cKDTree(V)
    def at(self, P, off=0., k=6):
        """The nearest place on it, `off` above, and which way it looks there."""
        for _ in range(3):
            d, i = self.t.query(P, k); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1, keepdims=True); n = norm((self.N[i] * w[..., None]).sum(1)); h = (((P[:, None] - self.V[i]) * n[:, None]).sum(-1) * w).sum(1); P = P - n * h[:, None]
        return P + n * (off[:, None] if np.ndim(off) else off), n
    def height(self, P, k=6): d, i = self.t.query(P, k); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1, keepdims=True); n = norm((self.N[i] * w[..., None]).sum(1)); return (((P[:, None] - self.V[i]) * n[:, None]).sum(-1) * w).sum(1), n
def curve(pts, n, s=None):
    p = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t /= t[-1]; return PchipInterpolator(t, p)(np.linspace(0, 1, n) if s is None else s)
def turned(V, T, wide=.016, thick=.0032):
    """The edge of a cloth folded inwards, so that it is not as thin as paper."""
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); _, i, k = np.unique(np.sort(E, 1), axis=0, return_index=True, return_counts=True); B = E[i[k == 1]]; ids = np.unique(B); m = -np.ones(len(V), int); m[ids] = np.arange(len(ids)); inner = np.setdiff1d(np.unique(T), ids); N = normals(V, T); t = cKDTree(V[inner]); q = t.query(V[ids], 9)[1]; n_ = norm(N[inner][q].mean(1)); d = V[inner][q].mean(1) - V[ids]; tg = np.zeros((len(ids), 3))
    for a, b in B: e = norm(V[b] - V[a]); tg[m[a]] += e; tg[m[b]] += e
    tg = norm(tg); d = d - n_ * (d * n_).sum(1)[:, None]; d = norm(d - tg * (d * tg).sum(1)[:, None] * .8); nb = [[] for _ in ids]; [(nb[m[a]].append(m[b]), nb[m[b]].append(m[a])) for a, b in B]
    for _ in range(4): d = norm(d + np.array([d[q].mean(0) for q in nb]))
    n = len(V); r1 = V[ids] - n_ * thick; r2 = V[ids] - n_ * thick * 1.3 + d * wide; k = len(ids); a, b = B[:, 0], B[:, 1]; A, B_ = m[a], m[b]
    T2 = [np.stack([b, a, n + A], 1), np.stack([b, n + A, n + B_], 1), np.stack([n + B_, n + A, n + k + A], 1), np.stack([n + B_, n + k + A, n + k + B_], 1)]
    return np.concatenate([V, r1, r2]).astype(F), np.concatenate([T] + T2), r2
def band(rows): return grid(np.stack(rows, 1))
def lathe(c, n, prof, k=14):
    n = norm(np.asarray(n, float)); a = norm(np.cross(n, [0, 1, .1])); b = np.cross(n, a); t = np.arange(k) / k * 2 * np.pi; R = np.array([[c + r * (np.cos(q) * a + np.sin(q) * b) + h * n for r, h in prof] for q in np.r_[t, 0]]); return facing(grid(R), lambda P: P - c + n * .002)

# ------------------------------------------------------------------ the pieces
def pieces():
    J, L = np.load('casaco.npz'), np.load('calcas.npz'); out = {}
    jv, jt = J['V'], J['T']; on = On(jv, jt); out['casaco'] = dict(mesh=(jv, jt), rest=J['V0'], tris=7600, kind='fato', turn=.016)
    out['calcas'] = dict(mesh=(L['V'], L['T']), rest=L['V0'], tris=4600, kind='fato', turn=.02)
    # where the front of the jacket is, seen from the front
    f = (on.N[:, 2] > .12) & (jv[:, 2] > -.01) & (np.abs(jv[:, 0]) < .21); depth = LinearNDInterpolator(jv[f][:, :2], jv[f][:, 2]); from_ = On(jv[f], None) if 0 else None
    E, k = edges(jt); bd = np.unique(E[k == 1]); bd = bd[(jv[bd, 2] > .0) & (np.abs(jv[bd, 0]) < .1) & (jv[bd, 1] > 1.13)]; q = jv[bd]; pf = np.polyfit(q[:, 1], np.abs(q[:, 0]), 3); pz = np.polyfit(q[:, 1], q[:, 2], 4)
    rollx = lambda y: np.maximum(np.polyval(pf, y), .002) * sm(1.105, 1.16, y); rollz = lambda y: np.polyval(pz, np.maximum(y, 1.13))
    n, TOPY = 40, 1.470; s = np.linspace(0, 1, n); y = 1.112 + (TOPY - 1.112) * s; R = np.stack([rollx(y), y, rollz(y)], 1); O = np.stack([np.interp(s, *np.array(a).T) if 0 else PchipInterpolator(*np.array(a, float).T)(s) for a in ([(0, .006), (.12, .034), (.35, .076), (.62, .110), (.85, .133), (.93, .141), (1, .143)], [(0, 1.100), (.12, 1.132), (.35, 1.200), (.62, 1.300), (.85, 1.392), (.93, 1.424), (1, 1.441)])], 1)
    m = 14; u = np.linspace(0, 1, m); G = np.zeros((n, m, 3)); G[..., :2] = R[:, None, :2] * (1 - u[None, :, None]) + O[:, None] * u[None, :, None]; xy = G[..., :2].reshape(-1, 2); z = depth(np.abs(xy) * [1, 1]); z = z.reshape(n, m)
    for i in range(n): ok = ~np.isnan(z[i]); z[i] = np.interp(u, u[ok], z[i][ok]) if ok.any() else R[i, 2]
    G[..., 2] = z; h = .0040 + .0065 * np.exp(-(u / .16)) * sm(0, .15, s)[:, None] + .002 * np.sin(np.pi * u) * s[:, None]; P, nn = on.at(G.reshape(-1, 3).astype(F), h.ravel()); P = P.reshape(n, m, 3); nn = nn.reshape(n, m, 3)
    P[:, 0] = R + v(0, 0, 1) * .0075 + nn[:, 0] * .001; back = R - v(0, 0, 1) * .010 + v(.004, 0, 0); mid = R + v(-.0025, 0, -.001); un = P[:, -1] - nn[:, -1] * .0034; un2 = un - (O[:, None] - R[:, None, :2])[:, 0] @ np.array([[1, 0, 0], [0, 1, 0]]) * .12 - nn[:, -1] * .0006
    # the top of it is an edge as well
    G = np.concatenate([back[:, None], mid[:, None], P, un[:, None], un2[:, None]], 1); top = G[-1] - np.concatenate([nn[-1][[0, 0]], nn[-1], nn[-1][[-1, -1]]]) * .0034; top2 = top + v(-.002, -.02, 0) - np.concatenate([nn[-1][[0, 0]], nn[-1], nn[-1][[-1, -1]]]) * .001; G = np.concatenate([G, top[None], top2[None]]); lap = facing(grid(G), (0, 0, 1)); rim = np.concatenate([P[4:, -1], P[-1]]); out['lapelaE'] = dict(mesh=lap, kind='gola', line=rim); out['lapelaD'] = dict(mesh=flipx(lap), kind='gola', line=rim * [-1, 1, 1])
    # collars: a fold line round the neck, what hangs outside it and what stands inside
    def collar(T, D, N, lie, n, bulge, thick, low, reach=9.):
        s = np.linspace(0, 1, n); T, D, N = curve(T, n, s), curve(D, n, s), curve(N, n, s); T, D, N = (np.concatenate([a[:0:-1] * [-1, 1, 1], a]) for a in (T, D, N)); m = 9; u = np.linspace(0, 1, m); G = T[:, None] * (1 - u[None, :, None]) + D[:, None] * u[None, :, None]; ax = v(0, 0, -.018); o = G - ax; o[..., 1] = 0; o = o / np.maximum(np.linalg.norm(o, axis=-1, keepdims=True), 1e-6); G = G + o * (bulge * np.sin(np.pi * np.clip(u * 1.1, 0, 1)) ** .8)[None, :, None]; P = G.reshape(-1, 3).astype(F)
        for w in lie: h, nn = w.height(P); d = np.maximum(low - h, 0) * (np.abs(h) < .035); P = P + nn * d[:, None]
        G = P.reshape(len(T), m, 3); nr = normals(*grid(G)).reshape(G.shape); nr = nr if (nr * o).sum() > 0 else -nr; und = G[:, -1] - nr[:, -1] * thick; und2 = und * .8 + (G[:, 3] - nr[:, 3] * thick * 1.2) * .2; tin = T - o[:, 0] * thick + v(0, -.002, 0); G = np.concatenate([N[:, None], ((N + T) / 2 - o[:, 0] * thick * .8)[:, None], tin[:, None], G + v(0, .0, 0), und[:, None], und2[:, None]], 1)
        rim = np.concatenate([G[:, 3 + m - 1], G[0, 3:3 + m], G[-1, 3:3 + m]]); nr = np.concatenate([nr[:, [0] * 3], nr, nr[:, [-1] * 2]], 1); G = np.concatenate([(G[:1] - nr[:1] * thick), G, (G[-1:] - nr[-1:] * thick)]); return facing(grid(G), lambda P: (P - ax) * [1, 0, 1] * np.where(np.linalg.norm(P - ax, axis=1) > 0, 1, 1)[:, None]), rim
    skin = Folk(**CAST['dario']); sh = front_(*shirt()[:2]); out['camisa'] = dict(mesh=sh[:2], kind='camisa', tris=1500); ons = On(*sh[:2]); Rt = R[-1]
    Dg = np.array([(0, 1.500, -.126), (.052, 1.497, -.119), (.098, 1.489, -.075), (.118, 1.486, -.010), (.124, 1.473, .040), (.114, 1.459, .083)], F); Dg[:4] = on.at(Dg[:4], .0065)[0]; Dg[0, 0] = 0
    c = collar([(0, 1.558, -.094), (.040, 1.555, -.084), (.066, 1.540, -.050), (.077, 1.520, -.006), (.076, 1.496, .034), Rt + v(.001, .003, .0065)], Dg, [(0, 1.520, -.086), (.036, 1.518, -.078), (.060, 1.505, -.046), (.070, 1.488, -.006), (.068, 1.468, .034), Rt + v(-.001, -.018, -.006)], [on], 26, .0035, .0034, .0052); out['gola'] = dict(mesh=c[0], kind='gola', line=c[1])
    c = collar([(0, 1.588, -.083), (.034, 1.585, -.074), (.057, 1.574, -.044), (.064, 1.560, -.008), (.058, 1.540, .028), (.034, 1.516, .052)], [(0, 1.548, -.094), (.042, 1.545, -.086), (.073, 1.536, -.048), (.086, 1.522, -.004), (.088, 1.490, .044), (.072, 1.440, .092)], [(0, 1.550, -.080), (.032, 1.548, -.071), (.054, 1.538, -.043), (.060, 1.526, -.008), (.054, 1.508, .030), (.032, 1.488, .056)], [ons], 24, .0030, .0024, .0030); out['colarinho'] = dict(mesh=c[0], kind='camisa', line=c[1])
    # pockets
    def patch(c, w, h, tilt, off, kind, side=1, nu=12, nv=6, round_=.25):
        c = v(*c); p0, n0 = on.at(c[None]); n0 = n0[0]; du = norm(np.cross([0, 1., 0], n0)) * 1.; dv = np.cross(n0, du); a = np.radians(tilt); du, dv = du * np.cos(a) + dv * np.sin(a), dv * np.cos(a) - du * np.sin(a); U, V_ = np.linspace(-1, 1, nu), np.linspace(1, -1, nv); G = np.stack([[p0[0] + du * w / 2 * x * (1 - (.06 * round_ * 4) * (y < -.9)) + dv * h / 2 * y for y in V_] for x in U]); P, nn = on.at(G.reshape(-1, 3).astype(F), off); P, nn = P.reshape(nu, nv, 3), nn.reshape(nu, nv, 3); lo = P - nn * off * .9; G = np.zeros((nu + 2, nv + 2, 3)); G[1:-1, 1:-1] = P; G[0, 1:-1] = lo[0]; G[-1, 1:-1] = lo[-1]; G[1:-1, 0] = lo[:, 0]; G[1:-1, -1] = lo[:, -1]; G[0, 0], G[0, -1], G[-1, 0], G[-1, -1] = lo[0, 0], lo[0, -1], lo[-1, 0], lo[-1, -1]; return facing(grid(G), n0), np.concatenate([P[0], P[-1], P[:, 0], P[:, -1]])
    for s, nm in ((1, 'E'), (-1, 'D')): out['pala' + nm] = dict(zip(('mesh', 'line'), patch((s * .128, .965, .10), .138, .050, -4 * s, .0052, 'gola')), kind='gola')
    out['peito'] = dict(zip(('mesh', 'line'), patch((.137, 1.318, .11), .092, .021, 9, .0040, 'gola', nu=8, nv=4)), kind='gola')
    p0, n0 = on.at(v(.139, 1.331, .10)[None]); p0, n0 = p0[0], n0[0]; du = norm(np.cross([0, 1., 0], n0)); U = np.linspace(-1, 1, 11); lenco = np.stack([np.stack([p0 + du * x * .036 + v(0, 1, 0) * (.006 * x + t) + n0 * (.0014 + .0022 * np.sin(np.pi * min(1, max(0, t / .024))) + .0007 * np.sin(x * 9)) for t in (-.004, .004, .012, .0195 + .0012 * np.sin(x * 5))]) for x in U]); lb = lenco[:, -1:] - n0 * .004; out['lenco'] = dict(mesh=facing(grid(np.concatenate([lenco, lb], 1)), n0), kind='lenco')
    # buttons
    prof = [(.0, .0030), (.0042, .0030), (.0060, .0044), (.0078, .0044), (.0088, .0030), (.0090, .0002)]; bt = []
    for y in (1.092,): p, nr = on.at(v(.006, y, .13)[None]); bt.append(lathe(p[0], nr[0], prof))
    for sg in (1, -1):
        for i in range(4): w = WR - FORE * (.036 + .015 * i) + norm(np.cross(FORE, v(0, 0, 1))) * -.02 + v(0, 0, -.045); w = w * v(sg, 1, 1); p, nr = on.at(w[None]); bt.append(lathe(p[0], nr[0], [(r * .72, h * .8) for r, h in prof], 10))
    out['botoes'] = dict(mesh=join(*bt), kind='botao'); bt = []
    for y in (1.375, 1.300, 1.225, 1.150): p, nr = ons.at(v(.0, y, .13)[None]); bt.append(lathe(p[0] + nr[0] * .001, nr[0], [(r * .60, h * .7) for r, h in prof], 10))
    out['botoezinhos'] = dict(mesh=join(*bt), kind='botaopreto')
    # belt
    a = np.linspace(-1.05, 1.05, 25); rr = lambda a, o: np.stack([(.1555 + o) * np.sin(a), 0 * a, .004 + (.1050 + o) * np.cos(a)], 1); out['cinto'] = dict(mesh=facing(band([rr(a, .001) + v(0, 1.034, 0), rr(a, .0045) + v(0, 1.032, 0), rr(a, .0045) + v(0, 1.002, 0), rr(a, .001) + v(0, 1.000, 0)]), (0, 0, 1)), kind='cinto')
    fr = [(x * .021, 1.017 + y * .018, .1115) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; out['fivela'] = dict(mesh=tuple(np.asarray(q) for q in pipe(np.concatenate([np.linspace(fr[i], fr[(i + 1) % 4], 4)[:-1] for i in range(4)]), .0026, 6, True)), kind='ouro')
    return out
def shirt():
    fn = lambda P: loft(P, [(a, b + .007, c + .007, d - .007) for a, b, c, d in BODY]) + .0011 * folds_(P)
    V, T = surface(fn, (-.14, .98, -.12), (.14, 1.60, .15), .0060, 8); keep = lambda P: np.maximum(np.maximum(np.maximum(np.abs(P[:, 0]) - (.030 + .26 * np.clip(P[:, 1] - 1.10, 0, .4) ** 1.0), 1.01 - P[:, 1]), np.maximum(P[:, 1] - 1.552, np.where(P[:, 1] < 1.44, -P[:, 2], -1))), np.where(P[:, 2] > 0, .034 * np.clip(P[:, 1] - 1.385, -1, 9) / .13 - np.abs(P[:, 0]) - 9 * (P[:, 1] < 1.385), -9)); V, T, b = trim(V, T, keep); return V, T
def front_(V, T):
    # what the cut leaves behind his shoulders is not seen, and would stand out of the jacket
    bad = (V[:, 2] < -.02) & (V[:, 1] < 1.535) | (np.abs(V[:, 0]) > .118); T = T[~bad[T].any(1)]; u, i = np.unique(T, return_inverse=True); return V[u], i.reshape(-1, 3)
def folds_(P):
    from people import folds
    return folds(P, v(.35, .90, .1), 1., 41) * -1

def shoes(P):
    """An oxford: toe cap, laces, a welt and a heel."""
    M = mirror(P); q = M - v(.125, 0, -.02); a = np.radians(6); x, z = q[:, 0] * np.cos(a) - q[:, 2] * np.sin(a), q[:, 2] * np.cos(a) + q[:, 0] * np.sin(a); y = P[:, 1]
    zz = [-.070, -.055, -.02, .03, .07, .105, .135, .158]; w = PchipInterpolator(zz, [.020, .031, .036, .038, .0455, .046, .036, .014])(np.clip(z, -.07, .158)); cx = PchipInterpolator(zz, [0, 0, 0, .002, .005, .004, .000, -.003])(np.clip(z, -.07, .158)); h = PchipInterpolator(zz, [.070, .083, .088, .080, .056, .044, .037, .026])(np.clip(z, -.07, .158))
    e = np.maximum(np.maximum(z - .158, -.070 - z), 0); yy = (y - .016) / np.maximum(h - .016, .004); X = np.abs(x - cx) / w; r = (np.clip(X, 0, 9) ** 2.3 + np.clip(yy, 0, 9) ** 2.3) ** (1 / 2.3); up = (r - 1) * np.minimum(w, h - .016) * .8; up = np.maximum(up, .014 - y); up = np.hypot(np.maximum(up, 0), e) + np.minimum(up, 0)
    up = smin(up, ell(M, (.124, .078, -.034), (.036, .034, .040)), .015); up = smax(up, y - .104, .004)
    lac = np.maximum(np.abs(x - .002) - .013, np.maximum(.030 - z, z - .088)); up = up - .0015 * sm(.004, .0, np.maximum(np.abs(np.abs(x - .002) - .017) - .0035, np.maximum(.022 - z, z - .094))) ; up = np.where(lac < .004, np.minimum(up + .0012, up - .0014 + .0040 * np.minimum(np.abs(((z + .10 * np.abs(x - .002)) / .0125) % 1 - .5) * 2, 1)), up)
    ws = w + .0052; so = (np.abs(x - cx) - ws); so = np.hypot(np.maximum(so, 0), np.maximum(np.maximum(z - .163, -.075 - z), 0)) + np.minimum(so, 0); so = smax(so, np.maximum(y - .0165, np.where(z < -.012, .0005 - y, .0075 + .010 * sm(.10, .16, z) - y)), .0025)
    return up, so, x - cx, z, w
def shoe_(P): u, s, *_ = shoes(P); return np.minimum(u, s) * .8
