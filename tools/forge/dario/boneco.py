"""`python boneco.py <out.glb> [tris factor]`: all the pieces painted on one sheet and bound to the skeleton of the game."""
from montar import *
import sdfkit, time
from people import BONES
from cara import Cara, TURN, TURN2
class Dono(Cara):
    """Head, throat and hands: everything of him that is skin. Layer 1 is the eyes."""
    def sdf(self, P):
        x, y, z = P.T; M = mirror(P); D = []
        def add(d, part): D.append((d.astype(F), part))
        if self.layer: self.fine(P, M, add)
        else:
            self.head(P, M, add); h = D[0][0] if D else np.full(len(P), 9., F); D.clear(); add(np.maximum(smin(h, loft(P, BODY) + .05 * sm(1.48, 1.56, y) + 9 * (y > 1.58), .016), 1.345 - y), SKIN)
            q = M - WR; near = np.linalg.norm(q, axis=1) < .24; h = np.full(len(P), 9., F)
            if near.any(): qq = q[near] @ HANDM; h[near] = np.maximum(mao.hand(qq.astype(F)), -.075 - qq[:, 0])
            add(h, SKIN)
        d = np.stack([a for a, _ in D]); i = d.argmin(0); return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]
    def pores(self, P, n):
        """The grain of the skin, which is finer than anything that can be sculpted."""
        y = P[:, 1]; hand_ = y < 1.3; k = np.where(hand_, .6, 1.) * (.5 + .5 * sm(1.54, 1.60, y) + .5 * hand_)
        h = lambda Q: -.00016 * np.clip(noise(Q * 620) - .10, 0, 1) - .00010 * np.abs(noise(Q * 330 + 7)) + .00010 * noise(Q * 170 + 3)
        g = h; M = mirror(P); th = np.arctan2(M[:, 0], P[:, 2] + .012); hr = np.maximum(sm(-.001, .003, y - np.interp(th, folk._ha, folk._hh)), self.stubble(M)) * (y > 1.56) * (np.linalg.norm((M - v(.0735, 1.692, -.0105)) / v(.016, .036, .023), axis=1) > 1); h = lambda Q: g(Q) * (1 - hr) + hr * (.00022 * noise((Q @ TURN) * 560) + .00012 * noise((Q @ TURN2) * 900 + 5))
        a = norm(np.cross(n, v(.3, .9, .2))); b = np.cross(n, a); q = .00025; h0 = h(P); return norm(n - ((a * (h(P + a * q) - h0)[:, None] + b * (h(P + b * q) - h0)[:, None]) / q * np.asarray(k)[:, None])).astype(F)
    def paint(self, P, n, part, ao):
        Q = P.copy(); low = P[:, 1] < 1.3; Q[low] = P[low] + SHIFT * np.stack([np.sign(P[low, 0]), 0 * P[low, 0] + 1, 0 * P[low, 0]], 1); c, r, m = Folk.paint(self, Q, n, part, ao)
        if low.any(): M = mirror(P[low]); q = (M - WR) @ HANDM; nz = np.stack([np.sign(P[low, 0]) * n[low][:, 0], n[low][:, 1], n[low][:, 2]], 1) @ np.asarray(HANDM)[:, 2]; co, ro = mao.paint(q.astype(F), nz, self.skin, fbm(P[low] * 14, 4), fbm(P[low] * 90 + 5, 3)); c[low] = np.clip(co * (.50 + .55 * np.clip(ao[low] * 1.2, 0, 1))[:, None], 0, 1); r[low] = ro
        else:
            p = P; m_ = mirror(p); X, Y, Z = m_.T; hd = Y > 1.50; th = np.arctan2(X, Z + .012); line = np.interp(th, folk._ha, folk._hh); ear = np.linalg.norm((m_ - v(.0735, 1.692, -.0105)) / v(.016, .036, .023), axis=1); ear = sm(.90, 1.12, ear)
            hair = sm(-.0012, .0022, Y - line + .0012 * noise(p * 420)) * ear * (part == SKIN); fade = .55 + .45 * sm(.0, .035, Y - line) * 1.; fade = np.where(Z > .02, .96, fade); bd = self.stubble(m_ + .0007 * np.stack([noise(p * 500), noise(p * 500 + 9), 0 * X], 1)) * (part == SKIN) * .90
            curl = np.clip(.62 + .75 * noise((p @ TURN) * 560) + .45 * noise((p @ TURN2) * 900 + 5), 0, 1); k = np.clip(np.maximum(hair * fade, bd) * (.62 + .38 * curl), 0, 1); ink = v(.0075, .0062, .0056) * (.7 + .9 * curl)[:, None]
            ym, yu, yl, tm = self.lipline(X); lip = sm(-.0004, .0008, np.minimum(yu - Y, Y - yl)) * (tm < 1.) * (Z > .068) * (part == SKIN); c = c * (1 - lip[:, None] * (1 - v(.76, .66, .70))); r = r - .10 * lip
            sk = (part == SKIN); g_ = (c * v(.3, .6, .1)).sum(1)[:, None]; c = np.where(sk[:, None], c + (g_ * v(1.95, .86, .47) - c) * .35, c); c = c * (1 - k[:, None]) + ink * k[:, None]; r = np.where(sk, np.clip(r + .02 + .26 * k, .3, .95), r)
            ey = part == folk.EYE; c = np.where(ey[:, None], c * v(.80, .78, .76), c)
        return c, r, m
INK = dict(fato=((.560, .535, .475), .93), gola=((.575, .550, .490), .93), camisa=((.020, .018, .021), .80), lenco=((.085, .010, .014), .62), botao=((.055, .040, .028), .34), botaopreto=((.016, .015, .016), .36), cinto=((.060, .030, .016), .50), ouro=((.62, .43, .16), .30), pele=((0, 0, 0), .6), sapato=((.105, .046, .020), .30))
FOCUS = dict(casaco=1., calcas=.80, cabeca=2.45, maos=1.45, sapatos=1.15, olhos=3.6, camisa=.85, colarinho=1.2, gola=1.15, lapelaE=1.15, lapelaD=1.15, botoes=1.5, botoezinhos=1.2, lenco=1.4, fio=1.6)
def sub(V, T):
    """Every triangle in four, on the curve that its corners describe."""
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); U, i = np.unique(E, axis=0, return_inverse=True); i = i.ravel(); N = normals(V, T); a, b = U.T; m = (V[a] + V[b]) / 2; d = V[b] - V[a]; m = m + ((d * N[b]).sum(1) - (d * N[a]).sum(1))[:, None] * (N[a] + N[b]) / 2 * .125; k = len(T); p, q, r = (i[j * k:(j + 1) * k] + len(V) for j in range(3)); return np.concatenate([V, m]).astype(F), np.concatenate([np.stack(t, 1) for t in ((T[:, 0], p, r), (p, T[:, 1], q), (r, q, T[:, 2]), (p, q, r))]), (a, b)
def bump_cloth(P, R, kind, name, edge):
    """How high the cloth stands above itself: seams, stitches, the weave. P where it hangs, R where it was cut, edge the way to the nearest border."""
    M = mirror(R); X, y, z = M.T; h = np.zeros(len(P), F); gr = np.zeros(len(P), F)
    def seam(d, w=.0013, a=.0010, puff=.0050): nonlocal h, gr; g = np.exp(-(d / w) ** 2); h += -a * g + .00035 * np.exp(-((np.abs(d) - puff) / .003) ** 2); gr = np.maximum(gr, g)
    def stitch(d, along, a=.0003): nonlocal h, gr; g = np.exp(-(d / .0008) ** 2) * (.35 + .65 * (np.abs((along / .0042) % 1 - .5) < .32)); h += -a * g; gr = np.maximum(gr, .22 * g)
    F_ = lambda c, o: np.where(c, o, 9.)
    if name == 'casaco':
        t = (M - SH) @ ARM; tor = y < 1.32; cr = np.where(y > 1.30, .200 - (y - 1.30) * .13, 9.); seam(F_((y > 1.30) & (y < 1.49), X - cr)); body_ = np.where(y > 1.30, X < cr, X < .20 + (1.3 - y) * .3)
        seam(F_(body_ & (z < -.03) & (y < 1.52), X)); seam(F_(body_ & (y < 1.30), z + .020 + .03 * (y - 1.0))); seam(F_(body_ & (z > .03) & (y < 1.30) & (y > .985), X - .098 - .02 * (y - 1.1)), a=.0007); seam(F_(body_ & (z < -.03) & (y < 1.42), X - .092 - .22 * np.clip(y - 1.12, 0, 1) ** 1.3 * (y > 1.12)), a=.0007); seam(F_(body_ & (y > 1.40) & (X > .06), z + .030)); fl = np.where((M - EL) @ FORE > 0, 1, 0); ax = np.where(fl[:, None], M - EL - ((M - EL) @ FORE)[:, None] * FORE, M - SH - t[:, None] * ARM); seam(F_(~body_ & (y < 1.44), np.where(ax[:, 2] < 0, ax @ norm(np.cross(FORE, v(0, 0, 1))) + .012, 9.)))
        # the vent at the back
        g = F_(body_ & (z < 0) & (y < .97), X); h -= .0016 * np.exp(-(g / .0018) ** 2); gr = np.maximum(gr, np.exp(-(g / .0016) ** 2))
    if name == 'calcas':
        cx = np.interp(y, [.05, .10, .51, .93], [.126, .125, .117, .100]); leg = y < .86; seam(F_((X > cx), z + .006)); seam(F_(leg & (X < cx), z + .006)); seam(F_(y > .86, X)); cz = F_((y < .92), X - cx); h += .0010 * np.exp(-(cz / .0022) ** 2); seam(F_(y > .5, y - .990)); d = F_((z > 0) & (y < .985) & (y > .84) & (R[:, 0] > 0), X - .030); stitch(d, y); d = F_((y < .985) & (y > .83) & (z > -.05), (X - .138) * .93 + (y - .985) * -.30 * 0 + (z - .045) * -.4); seam(d, a=.0012)
    if name in ('casaco', 'gola', 'lapelaE', 'lapelaD', 'paletaE', 'palaE', 'palaD', 'peito', 'colarinho'): stitch(edge - (.0050 if name != 'colarinho' else .0042), P @ v(.8, 1.0, .7))
    if name == 'calcas': pass
    if name == 'camisa': d = F_(P[:, 2] > 0, np.abs(P[:, 0]) - .0165); stitch(d + .003, P[:, 1]); h += .0011 * sm(.0008, -.0008, d)
    return h, gr
def bump(P, R, kind, name, edge):
    h, g = bump_cloth(P, R, kind, name, edge)
    if kind in ('fato', 'gola'): h = h + .00003 * noise(R * v(500, 160, 500)) + .00005 * noise(R * 120)
    if kind == 'camisa': h = h + .00006 * noise(R * 110)
    if kind == 'cinto': h = h + .0003 * noise(R * 500)
    return h, g
class Figure:
    def __init__(self, P): self.P = P; self.names = list(P)
    def surf(self, P, k):
        o = self.P[self.names[k]]
        if 'sdf' in o:
            m = o['sdf']; sdfkit._model = m; m.layer = o['layer']
            try:
                fine = o.get('skin'); old = m.__class__.__dict__.get('surf')
                n = sdfkit._normals(P)
                for _ in range(2): P = P - n * np.clip(sdfkit._sdf(P), -.005, .005)[:, None]; n = sdfkit._normals(P)
                part = m.sdf(P)[1]; ao = np.zeros(len(P), F); w = 1.; tot = 0
                for h in (.004, .010, .024, .050): ao += w * np.clip(sdfkit._sdf(P + n * h) / h, 0, 1); tot += w; w *= .75
                ao /= tot; far = o['far'].query(P, 3)[1]; ao = ao * (.25 + .75 * o['shade'][far].mean(1))
                if 'paint' in o: c, r, q = o['paint'](P, n, ao)
                else: c, r, q = m.paint(P, n, part, ao)
                if fine: n = m.pores(P, n)
            finally: m.layer = None; sdfkit._model = self
            return n, ao, c, r, q
        V, N, R, S, E = o['hi']; d, i = o['tree'].query(P, 9); w = np.exp(-(d ** 2 - d[:, :1] ** 2) / o['soft'] ** 2); w /= w.sum(1, keepdims=True); mix = lambda a: (a[i] * (w[..., None] if a.ndim > 1 else w)).sum(1); n = norm(mix(N)).astype(F); r0, ao = mix(R).astype(F), mix(S).astype(F); near = lambda Q: o['line'].query(Q)[0].astype(F) if 'line' in o else np.full(len(Q), 9., F); e = near(P); kind, name = o['kind'], self.names[k]
        a = norm(np.cross(n, v(.3, .9, .2))); b = np.cross(n, a); q = .0004; h0, g = bump(P, r0, kind, name, e); ha = bump(P + a * q, r0 + a * q, kind, name, near(P + a * q))[0]; hb = bump(P + b * q, r0 + b * q, kind, name, near(P + b * q))[0]; ga, gb = (ha - h0) / q, (hb - h0) / q
        n = norm(n - a * np.clip(ga, -1.2, 1.2)[:, None] - b * np.clip(gb, -1.2, 1.2)[:, None]).astype(F)
        col, ro = INK[kind]; f1, f2 = fbm(P * 7, 3), fbm(P * 60 + 3, 3); c = np.tile(v(*col), (len(P), 1)); cav = np.clip(ao, 0, 1)
        if kind in ('fato', 'gola'): c = c * (1 + .035 * f1 + .05 * f2)[:, None] * (.60 + .42 * cav)[:, None]; c = c * (1 - .42 * g)[:, None]; dirt = sm(.16, .05, P[:, 1]) * np.clip(.5 + f1, 0, 1) * .22; c = c + (v(.30, .24, .17) - c) * dirt[:, None]; c = c * (1 - (1 - cav)[:, None] * v(.02, .06, .12)); ro_ = ro + .03 * f2
        elif kind == 'camisa': c = c * (1 + .25 * f2)[:, None] * (.5 + .55 * cav)[:, None] * (1 - .3 * g)[:, None]; ro_ = ro + .05 * f1
        else: c = c * (1 + .12 * f2)[:, None] * (.45 + .6 * cav)[:, None]; ro_ = ro + .05 * f2
        met = np.zeros(len(P), F); return n, np.clip(ao, 0, 1), np.clip(c, 0, 1), np.clip(ro_ + 0 * ao, .05, 1), met
def shoe_paint(P, n, ao):
    u, s, x, z, w = shoes(P); sole = s < u; c = np.where(sole[:, None], v(.030, .018, .011), v(*INK['sapato'][0])); f = fbm(P * 60, 3); lace = (np.maximum(np.abs(x) - .013, np.maximum(.030 - z, z - .088)) < 0) & (n[:, 1] > .2) & ~sole; dark = np.exp(-((z - .098 + .05 * x * x * 40) / .0012) ** 2) + np.exp(-((np.abs(x) - .020) / .0010) ** 2) * (z > .02) * (z < .096) * (n[:, 1] > .3); c = c * (1 + .15 * f)[:, None] * (.35 + .7 * ao)[:, None] * (1 - .55 * np.clip(dark, 0, 1) * ~sole)[:, None]; toe = sm(.09, .15, z) + sm(-.03, -.07, z); c = c * (1 - .35 * np.clip(toe, 0, 1) * ~sole)[:, None]; c = np.where(lace[:, None], v(.030, .015, .008) * (.5 + .7 * ao)[:, None], c); return np.clip(c, 0, 1), np.clip(np.where(sole, .62, np.where(lace, .75, .30 + .06 * f)), .1, 1), np.zeros(len(P), F)
class Shoe:
    layer = None
    def sdf(self, P): return shoe_(P), np.zeros(len(P), int)
def shade(points, nrm, tris, rays=28, reach=.16):
    """How much of the sky each point sees past everything he wears."""
    import bpy
    from mathutils.bvhtree import BVHTree
    V, T = tris; t = BVHTree.FromPolygons(V.tolist(), T.tolist()); rng = np.random.default_rng(3); D = norm(rng.normal(size=(rays, 3)))
    def one(a):
        lo, hi = a; o = np.zeros(hi - lo, F)
        for j in range(lo, hi):
            n = nrm[j]; p = points[j] + n * .0016; s = tot = 0.
            for d in D:
                c = float(d @ n); d = d if c > 0 else -d; c = abs(c); h = t.ray_cast(p, d, reach); tot += c; s += c * (1 if h[0] is None else (h[3] / reach) ** 1.2 * .7)
            o[j - lo] = s / max(tot, 1e-6)
        return o
    global _one; _one = one; k = np.linspace(0, len(points), 33).astype(int)
    with sdfkit.get_context('fork').Pool(4) as pool: return np.concatenate(pool.map(_call, list(zip(k[:-1], k[1:]))))
def _call(a): return _one(a)
def bind(V, name):
    """Which bones carry a point."""
    M = mirror(V); X, y, z = M.T; W = np.zeros((len(V), len(ORDER)), F); ix = {b: i for i, b in enumerate(ORDER)}; t = (M - SH) @ ARM
    if name in ('calcas', 'sapatos', 'cinto', 'fivela'): am = np.zeros(len(V))
    elif name == 'maos': am = np.ones(len(V))
    elif name in ('casaco', 'botoes'): line = np.where(y < 1.30, .200 + (1.30 - y) * .42, .200 - (y - 1.30) * .13); half = np.interp(y, [1.18, 1.30, 1.36, 1.46], [.010, .016, .034, .046]); am = sm(line - half, line + half, X)
    elif name in ('camisa', 'cabeca'): am = np.zeros(len(V))
    else: am = np.zeros(len(V)) if name not in ('lapelaE', 'lapelaD', 'gola', 'peito', 'lenco') else .5 * sm(.155, .245, X) * (y > 1.3)
    s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y); nk, hd = (sm(1.485, 1.565, y), sm(1.555, 1.625, y)) if name in ('cabeca', 'olhos', 'fio') else (.45 * sm(1.50, 1.58, y), 0 * y) if name == 'colarinho' else (0 * y, 0 * y)
    if name == 'cabeca': nk = np.where(X > .085, 0, nk); top = (y > 1.63); nk = np.where(top, 1, nk); hd = np.where(top, 1, hd)
    if name == 'fio': nk, hd = .5 * sm(1.49, 1.56, y), 0 * y
    e = sm(-.048, .048, (M - EL) @ norm(ARM + FORE)); w = sm(-.022, .012, (M - WR) @ FORE); lg = sm(.985, .845, y) if name in ('calcas', 'sapatos') else (.52 + .46 * sm(-.05, .03, z)) * sm(.985, .845, y) if name in ('casaco', 'palaE', 'palaD') else 0 * y; lg = lg * (1 - am); body_ = (1 - am) * (1 - lg); kn = sm(KN[1] + .06, KN[1] - .06, y); ft = sm(.15, .09, y) if name == 'sapatos' else .6 * sm(.13, .06, y); ft = np.where(name == 'sapatos', np.maximum(ft, sm(.13, .10, y)), ft)
    W[:, ix['hips']] = body_ * (1 - s1); W[:, ix['spine']] = body_ * s1 * (1 - s2); W[:, ix['chest']] = body_ * s1 * s2 * (1 - nk); W[:, ix['neck']] = body_ * s2 * nk * (1 - hd); W[:, ix['head']] = body_ * s2 * nk * hd; k = np.clip((V[:, 0] / (.025 + (.075 * sm(.02, -.05, z) if name == 'casaco' else 0)) + 1) / 2, 0, 1); k = k * k * (3 - 2 * k)
    for s, sd in (('L', k), ('R', 1 - k)): W[:, ix['arm' + s]] = am * sd * (1 - e); W[:, ix['fore' + s]] = am * sd * e * (1 - w); W[:, ix['hand' + s]] = am * sd * e * w; W[:, ix['leg' + s]] = lg * sd * (1 - kn); W[:, ix['shin' + s]] = lg * sd * kn * (1 - ft); W[:, ix['foot' + s]] = lg * sd * kn * ft
    J = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, J, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-6)
    if name == 'olhos': J[:] = ix['head']; w4[:] = (1, 0, 0, 0)
    return J.astype(np.uint8), w4.astype(F)
def chain(m):
    """A gold chain that lies on the skin."""
    f = lambda P: m.sdf(P.astype(F))[0]; a = np.linspace(-np.pi, np.pi, 65)[:-1]; P = np.stack([.068 * np.sin(a), 1.512 - .052 * np.maximum(np.cos(a), 0) ** 1.6 + .022 * np.maximum(-np.cos(a), 0), -.012 + .076 * np.cos(a)], 1).astype(F); m.layer = 0
    for _ in range(30): h = f(P); n = grad(f, P); P = P - n * (h - .0019)[:, None] * [1, 0, 1]
    m.layer = None; return tuple(np.asarray(q) for q in pipe(P, .0019, 4, True))
def make(out, tex=1536, k=1.):
    import fast_simplification, xatlas; t0 = time.time(); say = lambda *a: print('%4.0fs' % (time.time() - t0), *a, flush=True)
    m = Dono(**{**CAST['dario'], 'glasses': False, 'eye': 1.04, 'open_': .78, 'slant': .8, 'lips': 1.0, 'mouth': .98, 'smile': .55, 'beard': 0, 'hair': None, 'brow': .1, 'thick': 1.25}); m.layer = 0; D = pieces(); sdf0 = lambda P: m.sdf(P)[0]
    with sdfkit.get_context('fork').Pool(4) as pool:
        global _f
        def iso(fn, lo, hi, h): return surface(fn, lo, hi, h, 3)
        jobs = dict(cabeca=(sdf0, (-.17, 1.34, -.14), (.17, 1.84, .15), .00125), mao=(sdf0, (.50, .84, -.07), (.70, 1.13, .12), .0022), sapatos=(shoe_, (.05, -.004, -.12), (.20, .12, .17), .0022))
        global _jobs; _jobs = {a: (b, c, d, e) for a, (b, c, d, e) in jobs.items()}
    got = {a: _iso(a) for a in jobs}
    say('esculpido', {a: len(b[1]) for a, b in got.items()})
    low = {}; cut = lambda V, T, n: fast_simplification.simplify(V.astype(F), T.astype(np.int32), target_count=int(n * k), agg=3)
    V, T = got['cabeca']; keep = ~((V[T][:, :, 1] < 1.350).all(1)); T = T[keep]; low['cabeca'] = thin(V, T, int(10600 * k)); D['cabeca'] = dict(sdf=m, layer=0, skin=True)
    V, T = got['mao']; q = (V - WR) @ FORE; T = T[~(q[T] < -.070).all(1)]; a = cut(V, T, 1600); low['maos'] = join(a, flipx(a)); D['maos'] = dict(sdf=m, layer=0)
    V, T = got['sapatos']; a = cut(V, T, 1100); low['sapatos'] = join(a, flipx(a)); D['sapatos'] = dict(sdf=Shoe(), layer=None, paint=shoe_paint); low['olhos'] = join(*[(np.asarray(a, F), np.asarray(b)) for a, b in m.balls()]); D['olhos'] = dict(sdf=m, layer=1)
    [D[a].update(tris=n) for a, n in dict(casaco=6000, calcas=3700, lapelaE=620, lapelaD=620, gola=680, colarinho=560, camisa=700).items()]; D['fio'] = dict(mesh=chain(m), kind='ouro'); allV, allT, n = [], [], 0
    for a, d in D.items():
        if 'mesh' not in d: V, T = low[a]
        else:
            V, T = d['mesh']; rest = d.get('rest', V); E, c = edges(T); bd = np.unique(E[c == 1]); B = E[c == 1]; tt = np.linspace(0, 1, 9)[:-1, None, None]; d['line'] = cKDTree((V[B[:, 0]] * (1 - tt) + V[B[:, 1]] * tt).reshape(-1, 3)) if a == 'casaco' else cKDTree(dense(d['line'])) if 'line' in d else None; d['line'] is None and d.pop('line')
            if 'turn' in d: V2, T2, r2 = turned(V, T, d['turn']); rest = np.concatenate([rest, V2[len(V):] * np.nan]); ii = np.isnan(rest[:, 0]); rest[ii] = V2[ii]; d['full'] = (V2, T2, rest)
            else: d['full'] = (V, T, rest)
            low[a] = (turned(*cut(*d['mesh'], d['tris']), d['turn'])[:2] if 'turn' in d else cut(*d['full'][:2], d['tris'])) if d.get('tris') else d['full'][:2]; V, T = d['full'][:2]
        allV.append(V); allT.append(T + n); n += len(V)
    world = np.concatenate(allV), np.concatenate(allT); say('peças', {a: len(b[1]) for a, b in low.items()}, sum(len(b[1]) for b in low.values()))
    if os.environ.get('SO'):
        only = os.environ['SO'].split(','); D = {a: d for a, d in D.items() if a in only}; low = {a: low[a] for a in D}
    # light and shade of everything on everything
    pts, nr, who_ = [], [], []
    for a, d in D.items(): V, T = d['full'][:2] if 'full' in d else low[a]; pts.append(V); nr.append(normals(V, T)); who_.append(len(V))
    S = shade(np.concatenate(pts), np.concatenate(nr), world); say('sombra'); o = np.r_[0, np.cumsum(who_)]
    for i, (a, d) in enumerate(D.items()):
        s = S[o[i]:o[i + 1]]
        if 'full' not in d: d['shade'] = np.clip(s * 1.25, 0, 1); d['far'] = cKDTree(pts[i]); continue
        V, T, R = d['full']; e = np.full(len(V), 9., F)
        if d.get('tris'): V2, T2, (p, q) = sub(V, T); g = lambda A: np.concatenate([A, (A[p] + A[q]) / 2]); R, s, e = g(R), g(s), g(e); V, T = V2, T2
        d['hi'] = (V, normals(V, T), R.astype(F), np.clip(s * 1.2, 0, 1).astype(F), e.astype(F)); d['tree'] = cKDTree(V); d['soft'] = .0030 if d.get('tris') else .0015
    fig = Figure(D); VV, NN, TT, KK, FF, n = [], [], [], [], [], 0; names = list(D)
    for i, a in enumerate(names):
        V, T = low[a]; V = np.asarray(V, F); d = D[a]
        if 'hi' in d: q = d['tree'].query(V, 3)[1]; N = norm(d['hi'][1][q].mean(1)); N0 = normals(V, T); N = np.where(((N * N0).sum(1) < .3)[:, None], N0, N)
        else:
            mm = d['sdf']; mm.layer = d['layer']; sdfkit._model = mm; N = sdfkit._normals(V); mm.layer = None
        VV.append(V); NN.append(N); TT.append(T + n); KK.append(np.full(len(V), i)); f = FOCUS.get(a, 1.); q = V.copy()
        if a in ('olhos', 'maos', 'sapatos', 'botoes', 'botoezinhos'): h = q[:, 0] > 0; q[h] = (q[h] - q[h].mean(0)) * f + q[h].mean(0); q[~h] = (q[~h] - q[~h].mean(0)) * f + q[~h].mean(0)
        elif a == 'cabeca': q = swell2(V)
        else: q = q * f
        FF.append(q); n += len(V)
    V, N, T, K, Q = np.concatenate(VV).astype(F), np.concatenate(NN).astype(F), np.concatenate(TT).astype(np.uint32), np.concatenate(KK), np.concatenate(FF).astype(F)
    J, W = zip(*[bind(np.asarray(low[a][0], F), a) for a in names]); J, W = np.concatenate(J), np.concatenate(W)
    at = xatlas.Atlas(); at.add_mesh(Q, T, N); co = xatlas.ChartOptions(); co.max_cost = 4.; co.normal_deviation_weight = 1.2; po = xatlas.PackOptions(); po.resolution = tex; po.padding = 4; po.bilinear = True; at.generate(co, po); vm, T2, UV = at[0]; UV = UV.astype(F); V, N, J, W, K, T = V[vm], N[vm], J[vm], W[vm], K[vm], T2.astype(np.uint32); say('mapa', len(T), 'tri', len(V), 'pontos, uso %.2f' % at.utilization)
    sdfkit._model = fig
    with sdfkit._pool(fig) as pool: maps = sdfkit._texture(pool, V, N, T, UV, tex, K)
    say('pintado'); bones = {b: (p, tuple(np.array(q) - (np.array([.017 * np.sign(q[0]), .003, 0]) if b[:-1] in ('arm', 'fore', 'hand') else 0))) for b, (p, q) in BONES.items()}
    sdfkit.glb(out, dict(POSITION=V, NORMAL=N, TEXCOORD_0=UV, JOINTS_0=J, WEIGHTS_0=W), T, maps, bones, m.traits()); say(out, os.path.getsize(out) // 1024, 'KB')
def swell2(V): f = 1.1 + (.8 + 1.3 * sm(-.01, .045, V[:, 2])) * sm(1.555, 1.60, V[:, 1]); return ((V - v(0, 1.68, 0)) * f[:, None]).astype(F)
def swell(V):
    """Eyes and mouth larger, the skull smaller: what counts keeps more triangles."""
    M = mirror(V); s = .80 + .55 * sm(.02, .06, V[:, 2]) * sm(1.58, 1.61, V[:, 1]); Q = V * s[:, None]
    for c, a, r in (((.0300, 1.700, .076), 1.5, .017), ((0, 1.637, .090), .9, .020)): c = v(*c); d = V - c * np.stack([np.sign(V[:, 0]) if c[0] else 0 * M[:, 0] + 1, 0 * M[:, 0] + 1, 0 * M[:, 0] + 1], 1); Q = Q + d * (a * np.exp(-((d / r) ** 2).sum(1)))[:, None]
    return Q.astype(F)
def thin(V, T, n):
    import subprocess; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    lab = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(V),) * 2), directed=False)[1]; big = np.bincount(lab[T[:, 0]]).argmax(); T = T[lab[T[:, 0]] == big]; print('soltos fora, ficam', len(T))
    u, i = np.unique(T, return_inverse=True); V = V[u].astype(F); T = i.reshape(-1, 3).astype(np.uint32); open('_t.bin', 'wb').write(np.array([len(V), len(T)], np.uint32).tobytes() + swell(V).tobytes() + T.tobytes()); print(subprocess.run(['node', '/home/user/voidstrike/tools/forge/thin.mjs', '_t.bin', '_u.bin', str(n)], capture_output=True, text=True).stdout)
    T = np.fromfile('_u.bin', np.uint32).reshape(-1, 3).astype(int); u, i = np.unique(T, return_inverse=True); return V[u], i.reshape(-1, 3)
def dense(L): d = np.linalg.norm(np.diff(L, axis=0), axis=1); t = np.linspace(0, 1, 17)[:-1, None]; return np.concatenate([L[i] * (1 - t) + L[i + 1] * t for i in range(len(L) - 1) if d[i] < .03])
def _iso(a):
    f, lo, hi, h = _jobs[a]; c = '_' + a + '.npz'
    if a != 'cabeca' and os.path.exists(c): q = np.load(c); return q['V'], q['T']
    V, T = surface(f, lo, hi, h, 1 if a == 'cabeca' else 3, a == 'cabeca'); np.savez(c, V=V, T=T); return V, T
if __name__ == '__main__': make(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1536)
