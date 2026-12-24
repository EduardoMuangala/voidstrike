"""The picture on the front page: Serra da Leba in the morning sun, and a giant sable looking over the valley.

    python capa.py palanca <pasta> [grao]        sculpts the animal and its coat   -> palanca.npz, pelo.npz
    python capa.py serra <pasta>                 the mountain, from the place itself -> serra.npz
    python capa.py foto <pasta> <nome> [largura] [amostras]   takes the picture (Cycles) -> <nome>_cor.exr, <nome>_longe.exr
    python capa.py luz <pasta> <nome> <saida.png>             sky, haze and light curve

In the environment: CAM=x,y,z,yaw,pitch,lens  SOL, ALT  where the sun stands  BICHO=right,ahead,turn  NEVOA  metres until half is haze."""
import os, sys, math, numpy as np
from sdfkit import *
from sdfkit import _pool, _blk, _par, _wrapn
CAM = [float(q) for q in os.environ.get('CAM', '166,-31,133,17.5,1.6,28').split(',')]
B = lambda P: np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)   # up is y here and z over there

HIDE, HORN, MUZZLE, EYE, HOOF = 0, 1, 2, 3, 4
C = lambda pts: [v(*p) for p in pts]
def chain(P, pts, radii, k=.03):
    d = None
    for a, b, ra, rb in zip(pts, pts[1:], radii, radii[1:]):
        c = cap(P, a, b, ra, rb); d = c if d is None else smin(d, c, k)
    return d
# the horns: up from the skull and back in one sweep
def horn_line(n=60):
    a = np.radians(np.linspace(14, 112, n)); R = np.linspace(.86, 1.02, n); cz, cy = .955 - .86 * np.cos(np.radians(14)), 1.915 - .86 * np.sin(np.radians(14)); t = np.linspace(0, 1, n)
    x = .040 + .115 * np.sin(t * np.pi * .62) ; return np.stack([x, cy + R * np.sin(a) , cz + R * np.cos(a)], 1).astype(F), t
class Sable:
    settle = 2
    size = ((-.42, -.004, -1.22), (.42, 2.95, 1.50))
    def __init__(self): self.H, self.t = horn_line(); from scipy.spatial import cKDTree; self.Q = np.stack([np.interp(np.linspace(0, 1, 900), self.t, self.H[:, k]) for k in range(3)], 1); self.T = np.linspace(0, 1, 900); self.tree = cKDTree(self.Q)
    def parts(self, P):
        x, y, z = P.T; ax = np.abs(x); M = np.stack([ax, y, z], 1)
        # trunk: deep chest, high shoulders, belly drawn up behind
        b = ell(P, (0, 1.045, .03), (.268, .320, .58)); b = smin(b, ell(P, (0, 1.07, .40), (.245, .350, .33)), .14); b = smin(b, ell(P, (0, 1.085, -.49), (.250, .272, .36)), .14)
        b = smin(b, ell(P, (0, 1.375, .37), (.078, .135, .32)), .13); b = smin(b, ell(P, (0, 1.275, -.58), (.105, .075, .26)), .12)
        b = smin(b, ell(M, (.135, 1.10, .46), (.105, .265, .165), rot(x=-14)), .07)      # shoulder blade
        b = smin(b, ell(M, (.122, 1.045, -.585), (.128, .285, .240), rot(x=10)), .09)       # haunch
        b = smax(b, -(y - (.735 + .085 * sm(.25, -.55, z))), .09)
        # neck: thick from the side, held high, with a crest
        nk = [v(0, 1.17, .52), v(0, 1.40, .74), v(0, 1.62, .86), v(0, 1.775, .955)]; S_ = v(1.55, 1, 1); n = chain(P * S_, nk, (.262, .222, .172, .122), .05) / 1.25; b = smin(b, n, .13)
        b = smin(b, ell(P, (0, 1.10, .68), (.085, .20, .12)), .10)
        # head: long, chin tucked in
        a, m = v(0, 1.80, .985), v(0, 1.470, 1.275); f = m - a; hd = smin(ell(P, (0, 1.795, .985), (.092, .100, .118)), chain(P * v(1.12, 1, 1), [v(0, 1.765, 1.02), v(0, 1.63, 1.145), v(0, 1.505, 1.250)], (.092, .070, .055), .05) / 1.06, .05)
        hd = smin(hd, ell(P, (0, 1.478, 1.268), (.052, .050, .056)), .03); hd = smin(hd, chain(P, [v(0, 1.68, .985), v(0, 1.52, 1.145), v(0, 1.445, 1.225)], (.058, .040, .031), .03), .035); hd = smin(hd, ell(M, (.062, 1.800, 1.055), (.027, .030, .034)), .022); b = smin(b, hd, .05)
        # legs, each where it stands
        def fore(s, dz): return smin(chain(P, C([(s * .135, .98, .44), (s * .130, .80, .41 + dz * .2), (s * .122, .505, .445 + dz * .7)]), (.118, .080, .041), .04), smin(chain(P, C([(s * .122, .505, .445 + dz * .7), (s * .120, .165, .425 + dz), (s * .121, .062, .462 + dz)]), (.034, .0245, .030), .02), ell(P, (s * .122, .500, .452 + dz * .7), (.036, .058, .041)), .02), .02)
        def hind(s, dz): return smin(chain(P, C([(s * .135, 1.02, -.57), (s * .150, .845, -.47 + dz * .3), (s * .128, .600, -.770 + dz * .8)]), (.170, .122, .046), .07), smin(chain(P, C([(s * .128, .600, -.770 + dz * .8), (s * .122, .175, -.705 + dz), (s * .122, .062, -.660 + dz)]), (.036, .0255, .031), .02), ell(P, (s * .127, .585, -.792 + dz * .8), (.028, .060, .036)), .02), .02)
        L = np.min([fore(1, .05), fore(-1, -.07), hind(1, -.10), hind(-1, .09)], 0); b = smin(b, L, .05)
        b = smin(b, chain(P, C([(0, 1.255, -.865), (.012, 1.12, -.945), (.02, .90, -.965)]), (.032, .021, .015), .02), .03)
        # ears, laid out to the side and up
        e = ell(M @ rot(x=0, y=0, z=0), (.175, 1.842, .905), (.100, .036, .020), rot(y=22, z=28)); e = smax(e, -ell(M, (.180, 1.846, .922), (.080, .024, .014), rot(y=22, z=28)), .006); b = smin(b, smin(e, cap(M, (.070, 1.80, .935), (.115, 1.822, .925), .026, .020), .02), .022)
        b = b + .0035 * noise(P * 6) + .0012 * noise(P * v(40, 14, 40))
        d = [(b, HIDE)]
        q = np.stack([ax, y, z], 1); dd, i = self.tree.query(q); t = self.T[i]; r = .0365 * (1 - t) ** .55 * .92 + .0045; ring = np.maximum(np.cos(2 * np.pi * (t * 26 + t * t * 6)), 0) ** 1.6 * .0048 * (t > .03) * sm(.80, .62, t); d.append((dd - r - ring, HORN))
        for s in (.05, -.07): pass
        for x0, z0 in ((.121, .512), (-.121, .392), (.122, -.710), (-.122, -.520)): h = np.maximum(chain(P, [v(x0, .055, z0 - .012), v(x0, .0, z0 + .030)], (.034, .046), .01), -y); d.append((h, HOOF))
        d.append((ell(P, (0, 1.462, 1.300), (.038, .030, .030)), MUZZLE)); d.append((np.linalg.norm(M - v(.0800, 1.7985, 1.0720), axis=1) - .0165, EYE)); return d
    def sdf(self, P):
        D = self.parts(P.astype(F)); d = np.stack([a for a, _ in D]); i = d.argmin(0); return d[i, np.arange(len(P))].astype(F), np.array([p for _, p in D])[i]
def sculpt(voxel=.006):
    from skimage.measure import marching_cubes
    M = Sable(); lo, hi = v(*M.size[0]), v(*M.size[1]); dim = np.ceil((hi - lo) / voxel).astype(int) + 1; B = 24; vol = np.full(dim, 1.0, F)
    with _pool(M) as pool:
        nb = -(-dim // B); idx = np.stack(np.meshgrid(*[np.arange(n) for n in nb], indexing='ij'), -1).reshape(-1, 3); cen = lo + (idx * B + B / 2) * voxel; d = np.concatenate(pool.map(_blk, [(c.astype(F),) for c in np.array_split(cen, 16)])); near = np.abs(d) < B * voxel * 1.5; jobs, slots = [], []
        for i, dd in zip(idx[~near], d[~near]): vol[tuple(slice(k * B, (k + 1) * B) for k in i)] = dd
        for i in idx[near]:
            ax = [np.arange(k * B, min((k + 1) * B, n)) for k, n in zip(i, dim)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); slots.append((tuple(slice(a[0], a[-1] + 1) for a in ax), G.shape[:3])); jobs.append(((lo + G.reshape(-1, 3) * voxel).astype(F),))
        for (s, sh), r in zip(slots, pool.imap(_blk, jobs, chunksize=4)): vol[s] = r.reshape(sh)
        V, T, _, _ = marching_cubes(vol, 0.0, spacing=(voxel,) * 3); V = (V + lo).astype(F); N = _par(pool, _wrapn, V)
    part = np.concatenate([M.sdf(q)[1] for q in np.array_split(V, 30)]); return V, T[:, ::-1].astype(np.int32), N, part

def pattern(P, n):
    """Black, with a white belly, a white face with a black blaze, and rust on ears and legs. Colours are light, not paint."""
    x, y, z = P.T; ax = np.abs(x); w = .02 * noise((P * 9).astype('f4')) + .008 * noise((P * 40).astype('f4')); c = np.tile([.0125, .0088, .0070], (len(P), 1)); g = noise((P * 3).astype('f4')); c *= (1 + .35 * g)[:, None]
    def on(k, col): nonlocal c; k = np.clip(k, 0, 1)[:, None]; c = c * (1 - k) + np.array(col) * k
    rust, white = (.105, .043, .018), (.72, .67, .58)
    on(sm(.62, .40, y + w) * .55 * (z < .7), rust); on(sm(.20, .10, y) * .6, (.02, .014, .011))                       # legs warmer towards the ground
    line = .800 + .055 * sm(.15, -.55, z) + .03 * sm(.30, .55, z); line = line + .035 * sm(-.05, -.30, z); outer = np.maximum(sm(.245, .325, z + w), sm(-.315, -.40, z + w)); belly = sm(line + .012, line - .012, y + w) * (z > -.66) * (z < .50) * (y > .62 + .10 * outer) * np.maximum(1 - outer, sm(.110, .085, ax) * sm(.3, -.2, np.sign(x) * n[:, 0])); on(belly * (n[:, 1] < .45), white)
    on(sm(.05, -.02, y + w - (.78 + .55 * (z + .62) * -1 - .30)) * sm(-.60, -.70, z) * sm(.115, .085, ax) * (y > .74) * (y < 1.16) * (n[:, 2] < -.2), white)   # behind, under the tail
    # the head: along the line from the skull to the nose, and how high above the jaw
    a, m = np.array([1.795, .985]), np.array([1.462, 1.290]); u = (m - a) / np.linalg.norm(m - a); r = np.stack([y, z], 1) - a; L = r @ u; up = r @ np.array([-u[1], u[0]]) * -1; hd = (L > -.02) & (z > .955) & (y > 1.36) & (y < 1.93) & (ax < .125)
    cheek = hd * sm(.085, .125, L + .5 * w) * sm(-.030, -.044, up + w * .5) ; on(cheek, white)                          # cheek, jaw and throat
    stripe = hd * np.exp(-(((up - .030 + .20 * (L - .10)) / .019) ** 2)) * sm(.030, .060, L) * sm(.30, .22, L) * (ax > .022); on(np.clip(stripe * 1.7, 0, 1), white)    # from above the eye towards the nose
    on(hd * sm(.365, .395, L) * (up < .02), (.55, .50, .44))
    ear = (ax > .100) & (y > 1.78) & (z < .99); on(ear * 1., rust); on(ear * (n[:, 2] > .25), (.50, .42, .33)); on(ear * sm(.262, .285, ax), (.02, .012, .01)); return np.clip(c, 0, 1)
def flow(P, n):
    x, y, z = P.T; f = np.tile([0., -.42, -1.], (len(P), 1)); leg = sm(.86, .70, y) * (n[:, 1] < .5); f = f * (1 - leg[:, None]) + np.array([0, -1., -.10]) * leg[:, None]; nk = sm(.50, .70, z) * sm(1.15, 1.3, y); f = f * (1 - nk[:, None]) + np.array([0, -.75, -.60]) * nk[:, None]
    hd = ((z > .97) & (y > 1.36)); f[hd] = np.array([0, .55, -.62]); f += .55 * np.stack([noise((P * 5 + k * 9).astype('f4')) for k in range(3)], 1); f -= n * (f * n).sum(1, keepdims=True); return norm(f)
def coat(V, T, N, part, n0=330000):
    """Coat, mane and tail: strands with a colour each."""
    V, N = V.astype('f8'), N.astype('f8'); R = np.random.default_rng(4)
    hide = part[T].max(1) == 0; A = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1) * hide
    def roots(n, w=None):
        p = A if w is None else A * w; t = R.choice(len(T), n, p=p / p.sum()); b = R.dirichlet((1, 1, 1), n); P = (V[T[t]] * b[..., None]).sum(1); return P, norm((N[T[t]] * b[..., None]).sum(1))
    K = 5; S_, C_, W_ = [], [], []
    def strands(P, n, f, length, lift, width, col, curl=.0):
        t = np.linspace(0, 1, K)[None, :, None]; d0 = norm(n * lift[:, None] + f * (1 - lift[:, None])); d1 = norm(n * (lift * .35)[:, None] + f + np.array([0, -.10, 0])); j = R.normal(size=P.shape) * .12; Q = P[:, None] + length[:, None, None] * (d0[:, None] * t * (1 - .5 * t) + (d1 + j)[:, None] * .5 * t * t)
        if curl: Q += curl * length[:, None, None] * t * np.sin(t * 5 + R.uniform(0, 6, (len(P), 1, 1))) * R.normal(size=(len(P), 1, 3)) * .3
        S_.append(Q); C_.append(col); W_.append(np.broadcast_to(width, len(P)))
    P, n = roots(n0); x, y, z = P.T; f = flow(P, n); hd = (z > .97) & (y > 1.36); L = np.full(len(P), .017); L[y < .72] = .010; L[hd] = .007; thr = sm(.55, .75, z) * sm(1.0, 1.2, y) * ~hd; L += .020 * thr; col = pattern(P, n) * R.uniform(.7, 1.35, (len(P), 1)); strands(P, n, f, L * R.uniform(.7, 1.3, len(P)), np.full(len(P), .30), .00095, col)
    # the mane stands up along the crest, from behind the ears to the shoulders
    crest = (np.abs(V[:, 0]) < .055) & (N[:, 1] - .6 * N[:, 2] > .55) & (V[:, 1] > 1.36) & (V[:, 2] > .05) & (V[:, 2] < .955) & (part == 0); w = crest[T].all(1).astype(float); P, n = roots(26000, w + 1e-12); s_ = np.clip((P[:, 2] - .05) / .9, 0, 1); L = (.050 + .075 * np.sin(np.pi * np.clip(s_ * 1.05, 0, 1)) ** .7) * R.uniform(.7, 1.15, len(P)); f = norm(np.stack([P[:, 0] * 3, np.full(len(P), .20), np.full(len(P), -1.)], 1)); strands(P, n, f, L, np.full(len(P), .72), .0013, np.array([.010, .007, .006]) * R.uniform(.6, 1.6, (len(P), 1)))
    # longer hair down the throat, and the tuft of the tail
    thr = (np.abs(V[:, 0]) < .06) & (N[:, 2] > .35) & (V[:, 1] > 1.02) & (V[:, 1] < 1.62) & (V[:, 2] > .66) & (part == 0) & (V[:, 2] < 1.02); P, n = roots(9000, thr[T].all(1) + 1e-12); strands(P, n, np.tile([0, -1., .1], (len(P), 1)), R.uniform(.03, .065, len(P)), np.full(len(P), .25), .0012, np.array([.012, .008, .007]) * R.uniform(.6, 1.6, (len(P), 1)))
    m = 7000; s_ = R.uniform(0, 1, m); P = np.stack([.012 + .008 * s_, 1.10 - .22 * s_, -.950 - .015 * s_], 1) + R.normal(size=(m, 3)) * .008; strands(P, norm(R.normal(size=(m, 3))), norm(np.array([.02, -1, -.05]) + R.normal(size=(m, 3)) * .10), R.uniform(.16, .34, m) * (.35 + .65 * s_), np.full(m, .12), .0013, np.array([.010, .007, .006]) * R.uniform(.6, 1.6, (m, 1)), .4)
    return dict(Q=np.concatenate(S_).astype('f4'), C=np.concatenate(C_).astype('f4'), W=np.concatenate(W_).astype('f4'), base=pattern(V, N).astype('f4'))

def land():
    """The road of the place itself, on slopes that no car ever had to drive through."""
    import leba as L; from level import value, smooth as sm; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter, zoom
    s = .5; x = np.arange(20, 430 + s / 2, s); z = np.arange(-230, 128 + s / 2, s); X, Z = np.meshgrid(x, z); Y = np.concatenate([L.ground(a, b) for a, b in zip(np.array_split(X, 8), np.array_split(Z, 8))])
    road = L.ROAD; d, i = cKDTree(road[:, [0, 2]]).query(np.stack([X.ravel(), Z.ravel()], 1), workers=-1); d = d.reshape(X.shape); ry = road[i, 1].reshape(X.shape)
    # between the legs of the road the mountain hangs like a cloth from one to the next
    c = 4; Xc, Zc, Yc, dc, rc = (a[::c, ::c] for a in (X, Z, Y, d, ry)); inside = sm(300, 268, Xc) * sm(52, 78, Xc) * sm(-150, -128, Zc) * sm(24, 6, Zc); fixed = (dc < 5.6); H = np.where(fixed, rc, gaussian_filter(Yc, 6)); base = H.copy(); free = (inside > 0) & ~fixed
    for k in range(5000): n = .25 * (np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)); H = np.where(free, n, base)
    H = zoom(H, (X.shape[0] / H.shape[0], X.shape[1] / H.shape[1]), order=1)[:X.shape[0], :X.shape[1]]; k = zoom(inside, (X.shape[0] / inside.shape[0], X.shape[1] / inside.shape[1]), order=1)[:X.shape[0], :X.shape[1]]
    rough = 3.4 * value(X / 19, Z / 19, 41) + 1.7 * value(X / 7.5, Z / 7.5, 42) + .7 * value(X / 3, Z / 3, 43) + .28 * value(X / 1.3, Z / 1.3, 44)
    # ribs that run down the slope, and shelves of rock across it
    ribs = 3.2 * np.abs(value(X / 13 + .4 * value(X / 30, Z / 30, 9), Z / 60, 45)) ** .8; shelf = value(X / 26, Z / 26, 46); st = 4.2; lv = H + 1.4 * value(X / 9, Z / 9, 47); terr = (np.round(lv / st) * st + (lv / st - np.round(lv / st)) ** 3 * 4 * st - lv) * sm(.05, .5, shelf)
    away = sm(5.2, 13, d); H2 = H + away * (rough - 1.2 + ribs - 1.4 + .75 * terr); near = sm(6.2, 4.8, d); H2 = H2 * (1 - near) + (ry - .12) * near
    Yn = Y * (1 - k) + H2 * k; Yn = np.where(d < 4.8, ry - .12, Yn)
    # the walls of the old place outside the road get the same treatment, only gentler
    soft = gaussian_filter(Y, 7); o = (1 - k) * sm(8, 26, d); Yn = Yn * (1 - .75 * o) + (soft + .6 * rough + .5 * ribs) * .75 * o
    return dict(X=X, Y=Yn, Z=Z, road=road)

def boulder(s, voxel=.016):
    from skimage.measure import marching_cubes
    ax = [np.arange(a, b, voxel) for a, b in ((-.72, .72), (-.36, .80), (-.66, .66))]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); P = G.reshape(-1, 3).astype(F); q = P + .07 * np.stack([noise(P * 2.1 + s), noise(P * 2.1 + s + 7), noise(P * 2.1 + s + 13)], 1); d = ell(q, (0, .18, 0), (.56, .42, .47)); a = np.random.default_rng(int(31 + s)).normal(size=(11, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True)
    for i, w in enumerate(a): d = smax(d, (q - v(0, .18, 0)) @ w.astype(F) - (.29 + .045 * (i % 4)), .035)
    d = d + .030 * fbm(P * 4.5 + s, 5) + .010 * np.abs(noise(P * 13 + s)); V, T, _, _ = marching_cubes(d.reshape(G.shape[:3]), 0., spacing=(voxel,) * 3); return V + np.array([ax[0][0], ax[1][0], ax[2][0]]), T[:, ::-1]
def settle_in(sc, q, h, M):
    """Puts the animal and its coat into the scene."""
    import bpy; from mathutils import Matrix
    V, T, N, part = q['V'], q['T'], q['N'], q['part']; me = bpy.data.meshes.new('palanca'); P = B(V); me.from_pydata(P.tolist(), [], T[:, ::-1].tolist()); me.shade_smooth(); me.update()
    base = h['base'].copy(); base[part == 1] = (.050, .040, .032); base[part == 2] = (.012, .010, .010); base[part == 3] = (.004, .003, .002); base[part == 4] = (.020, .016, .013); rough = np.array([.62, .42, .35, .04, .5])[part]
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([base, rough]).astype('f4').ravel())
    m = bpy.data.materials.new('pele'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; k = t.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'Col'; t.links.new(k.outputs[0], b.inputs['Base Color']); t.links.new(k.outputs['Alpha'], b.inputs['Roughness']); me.materials.append(m); o = bpy.data.objects.new('palanca', me); o.matrix_world = Matrix(M.tolist()); sc.collection.objects.link(o)
    Q, C, W = h['Q'], h['C'], h['W']; n, k_, _ = Q.shape; cu = bpy.data.hair_curves.new('pelo'); cu.add_curves([k_] * n); cu.points.foreach_set('position', B(Q).astype('f4').ravel()); taper = np.linspace(1, .15, k_) ** .7
    at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', (W[:, None] * taper[None]).astype('f4').ravel()); ac = cu.attributes.new('Cor', 'FLOAT_COLOR', 'CURVE'); ac.data.foreach_set('color', np.column_stack([C, np.ones(n)]).astype('f4').ravel())
    hm = bpy.data.materials.new('pelo'); hm.use_nodes = True; t = hm.node_tree; b = t.nodes['Principled BSDF']; k = t.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'Cor'; t.links.new(k.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .42; b.inputs['Specular IOR Level'].default_value = .55; cu.materials.append(hm); oh = bpy.data.objects.new('pelo', cu); oh.matrix_world = Matrix(M.tolist()); sc.collection.objects.link(oh); return o, oh

def shoot(folder, name, W=2560, spp=60):
    import bpy; from mathutils import Vector, Matrix; from level import value, smooth as sm
    W, spp, HT, cam, only = int(W), int(spp), round(int(W) * 9 / 16), CAM, ''
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4
    r.resolution_x, r.resolution_y = W, HT; r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; r.use_persistent_data = False
    def mesh(name, V, F, mat, cols=None, smooth=True, link=True):
        me = bpy.data.meshes.new(name); F = np.asarray(F); n = F.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, 'f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, n, dtype='i4'))
        if cols is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([cols, np.ones(len(cols))]).astype('f4').ravel())
        me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), smooth)); me.materials.append(mat)
        if link: o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
        return me
    class Mat:
        def __init__(self, name, rough=.9, spec=.2):
            self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.b = self.t.nodes['Principled BSDF']; self.b.inputs['Roughness'].default_value = rough; self.b.inputs['Specular IOR Level'].default_value = spec
        def n(self, k, **o): q = self.t.nodes.new(k); [setattr(q, a, w) for a, w in o.items()]; return q
        def l(self, a, b): self.t.links.new(a, b)
        def col(self, name='Col'): a = self.n('ShaderNodeAttribute'); a.attribute_name = name; return a.outputs[0]
        def noise(self, scale, detail=6, rough=.6, co=None): q = self.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; g = self.n('ShaderNodeNewGeometry') if co is None else None; self.l(g.outputs['Position'] if g else co, q.inputs['Vector']); return q.outputs[0]
        def bump(self, h, dist, strength=1.): q = self.n('ShaderNodeBump'); q.inputs['Distance'].default_value = dist; q.inputs['Strength'].default_value = strength; self.l(h, q.inputs['Height']); self.l(q.outputs[0], self.b.inputs['Normal'])
        def vary(self, col, fac, lo, hi):
            """A colour times something between lo and hi."""
            m = self.n('ShaderNodeMapRange'); m.inputs[1].default_value = .3; m.inputs[2].default_value = .7; m.inputs[3].default_value = lo; m.inputs[4].default_value = hi; self.l(fac, m.inputs[0]); q = self.n('ShaderNodeVectorMath', operation='SCALE'); self.l(col, q.inputs[0]); self.l(m.outputs[0], q.inputs['Scale']); return q.outputs[0]
    # ------------------------------------------------------------------ the mountain with the road
    q = np.load(folder + '/serra.npz'); X, Y, Z, road = q['X'], q['Y'], q['Z'], q['road']; h, w = X.shape
    gy, gx = np.gradient(Y, .5); steep = np.hypot(gx, gy); from scipy.spatial import cKDTree; tr = cKDTree(road[:, [0, 2]]); d, i = tr.query(np.stack([X.ravel(), Z.ravel()], 1), workers=-1); d = d.reshape(X.shape); ry = road[i, 1].reshape(X.shape)
    f1, f2, f3 = value(X / 21, Z / 21, 5), value(X / 6.3, Z / 6.3, 6), value(X / 2.1, Z / 2.1, 7)
    grass = np.stack([.125 + .055 * f1 + .02 * f2, .230 + .055 * f1 + .03 * f2, .042 + .012 * f2], -1); dry = np.array([.36, .30, .12]); earth = np.array([.40, .185, .085]); stone = np.array([.36, .285, .215])
    mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]
    K = mix(grass, dry, np.clip(.30 * sm(.05, .55, f2 + .5 * f1), 0, 1)); K = mix(K, stone * (1 + .25 * f3[..., None]), sm(1.65, 2.35, steep + .5 * f2 + .3 * f3)); cut = sm(7.6, 5.0, d + 2.4 * f3 + 1.3 * f2) * (sm(.35, .8, steep) * .7 + .2); K = mix(K, earth * (1 + .2 * f3[..., None]), np.clip(cut, 0, 1)); K = mix(K, earth * .95, sm(6.4, 5.0, d + .6 * f3))
    gm = Mat('chao', .95, .1); n1 = gm.noise(.9, 8, .65); n2 = gm.noise(4.2, 6, .7); gm.l(gm.vary(gm.vary(gm.col(), n1, .72, 1.28), n2, .75, 1.25), gm.b.inputs['Base Color']); gm.bump(n2, .35, .8)
    V = B(np.stack([X, Y, Z], -1)).reshape(-1, 3); a = (np.arange(h - 1)[:, None] * w + np.arange(w - 1)[None]).ravel(); F_ = np.stack([a, a + w, a + w + 1, a + 1], 1); mesh('serra', V, F_, gm.m, np.clip(K, 0, 1).reshape(-1, 3))
    # the road itself: asphalt, two lines, and the low white wall on the side of the drop
    t = np.gradient(road, axis=0); t[:, 1] = 0; t /= np.linalg.norm(t, axis=1, keepdims=True); side = np.stack([-t[:, 2], 0 * t[:, 0], t[:, 0]], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(road, axis=0), axis=1))]
    def strip(a, b, up, mat, name):
        P = np.concatenate([road + side * a, road + side * b]); P[:, 1] += up; n = len(road); k = np.arange(n - 1); return mesh(name, B(P), np.stack([k, k + 1, k + n + 1, k + n], 1), mat, smooth=False)
    asp = Mat('alcatrao', .85, .3); n = asp.noise(1.2, 5); cc = asp.n('ShaderNodeRGB'); cc.outputs[0].default_value = (.115, .112, .118, 1); asp.l(asp.vary(cc.outputs[0], n, .85, 1.15), asp.b.inputs['Base Color'])
    white = Mat('cal', .8, .3); white.b.inputs['Base Color'].default_value = (.80, .77, .70, 1); yellow = Mat('amarelo', .8, .3); yellow.b.inputs['Base Color'].default_value = (.80, .55, .10, 1)
    strip(-3.9, 3.9, .10, asp.m, 'estrada'); strip(-.11, .11, .13, yellow.m, 'eixo'); [strip(a - .09, a + .09, .13, white.m, 'berma') for a in (-3.5, 3.5)]
    # which side falls away: there stands the wall, in pieces
    import leba as L
    box = np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]); BF = np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); PV, PF = [], []
    for sg in (-1, 1):
        q_ = road + side * sg * 11; low = L.ground(q_[:, 0], q_[:, 2]) < road[:, 1] - 1.6
        for u in np.arange(2, s[-1], 3.4):
            j = int(np.searchsorted(s, u))
            if j >= len(road) or not low[j]: continue
            ctr = road[j] + side[j] * sg * 4.75 + np.array([0, .34, 0]); R = np.stack([t[j] * 2.35, np.array([0, .72, 0]), side[j] * .46], 0); PF.append(BF + 8 * len(PV)); PV.append(box[:, [0, 1, 2]] @ R + ctr)
    mesh('muro', B(np.concatenate(PV)), np.concatenate(PF), white.m, smooth=False)
    # ------------------------------------------------------------------ what grows on it
    rng = np.random.default_rng(8)
    def leaf_mat(name, thru=.45):
        m = Mat(name, .55, .25); a = m.col(); oi = m.n('ShaderNodeObjectInfo'); hs = m.n('ShaderNodeHueSaturation'); mr = m.n('ShaderNodeMapRange'); mr.inputs[3].default_value = .465; mr.inputs[4].default_value = .515; m.l(oi.outputs['Random'], mr.inputs[0]); m.l(mr.outputs[0], hs.inputs['Hue']); mv = m.n('ShaderNodeMapRange'); mv.inputs[3].default_value = .72; mv.inputs[4].default_value = 1.30; m.l(oi.outputs['Random'], mv.inputs[0]); m.l(mv.outputs[0], hs.inputs['Value']); m.l(a, hs.inputs['Color'])
        tl = m.n('ShaderNodeBsdfTranslucent'); mx = m.n('ShaderNodeMixShader'); mx.inputs[0].default_value = thru; m.l(hs.outputs[0], m.b.inputs['Base Color']); m.l(hs.outputs[0], tl.inputs[0]); m.l(m.b.outputs[0], mx.inputs[1]); m.l(tl.outputs[0], mx.inputs[2]); m.l(mx.outputs[0], m.t.nodes['Material Output'].inputs[0]); return m.m
    LEAF = leaf_mat('folha'); BARK = Mat('casca', .9, .1); BARK.b.inputs['Base Color'].default_value = (.105, .070, .045, 1)
    def crown(blobs, n, size, tint):
        """Leaves on a few clumps: small quads, turned every way, darker where they lie deep."""
        C = np.array([b[:3] for b in blobs], float); Rr = np.array([b[3:6] for b in blobs], float); w_ = Rr.prod(1) ** (2 / 3); j = rng.choice(len(C), n, p=w_ / w_.sum()); u = rng.normal(size=(n, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); rad = rng.uniform(.45, 1.04, n) ** .5; P = C[j] + u * Rr[j] * rad[:, None]
        nn = u + rng.normal(size=(n, 3)) * .75 + np.array([0, .35, 0]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); a_ = np.cross(nn, rng.normal(size=(n, 3))); a_ /= np.linalg.norm(a_, axis=1, keepdims=True); b_ = np.cross(nn, a_); sz = size * rng.uniform(.6, 1.4, n)[:, None]
        V = np.stack([P - a_ * sz, P - b_ * sz * .55, P + a_ * sz, P + b_ * sz * .55], 1).reshape(-1, 3); F = np.arange(4 * n).reshape(-1, 4); top = np.clip((P[:, 1] - (C[:, 1] - Rr[:, 1]).min()) / (np.ptp(C[:, 1]) + 2 * Rr[:, 1].max()), 0, 1); k = (.45 + .75 * top * rad) * rng.uniform(.8, 1.2, n); return V, F, np.repeat(np.array(tint)[None] * k[:, None], 4, 0)
    def trunk(pts, r0, r1, m=7):
        pts = np.array(pts, float); k = len(pts); t_ = np.linspace(0, 2 * np.pi, m, endpoint=False); rr = np.linspace(r0, r1, k); V = np.concatenate([p + r_ * np.stack([np.cos(t_), 0 * t_, np.sin(t_)], 1) for p, r_ in zip(pts, rr)]); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(k - 1) for j in range(m)]; return V, np.array(F)
    def plant(name, blobs, n, size, tint, trunks=()):
        V, F, C = crown(blobs, n, size, tint); me = mesh(name, B(V), F, LEAF, C, False, False)
        if trunks:
            tv, tf, o_ = [], [], 0
            for tk in trunks: a_, b_ = trunk(*tk); tv.append(a_); tf.append(b_ + o_); o_ += len(a_)
            return me, mesh(name + '_t', B(np.concatenate(tv)), np.concatenate(tf), BARK.m, None, True, False)
        return me, None
    def round_tree(k, tint, big=1300): q = [(rng.uniform(-1.1, 1.1), rng.uniform(2.6, 4.2), rng.uniform(-1.1, 1.1), *(rng.uniform(.75, 1.35) * np.array([1, .8, 1]))) for _ in range(k)]; return plant('arvore', q, big, .17, tint, [([(0, 0, 0), (.08, 1.2, .05), (.02, 2.6, 0)], .16, .08), ([(.04, 1.4, .02), (.6, 2.5, .3)], .08, .04), ([(.03, 1.5, 0), (-.6, 2.7, -.3)], .08, .04)])
    def flat_tree(tint): q = [(rng.uniform(-2.1, 2.1), rng.uniform(3.5, 4.1), rng.uniform(-2.1, 2.1), rng.uniform(.9, 1.5), .34, rng.uniform(.9, 1.5)) for _ in range(9)]; return plant('acacia', q, 1500, .13, tint, [([(0, 0, 0), (.15, 1.3, .1), (.05, 2.4, 0)], .15, .09), ([(.1, 1.9, .05), (1.2, 3.4, .5)], .08, .04), ([(.1, 1.8, .05), (-1.3, 3.4, -.4)], .08, .04), ([(.1, 2.0, .05), (.1, 3.5, -1.2)], .07, .03)])
    def bush(tint): return plant('arbusto', [(rng.uniform(-.5, .5), rng.uniform(.3, .62), rng.uniform(-.5, .5), *(rng.uniform(.38, .62) * np.array([1, .85, 1]))) for _ in range(6)], 420, .11, tint)
    TREES = [round_tree(7, (.110, .215, .034)), round_tree(9, (.140, .240, .040)), flat_tree((.145, .235, .042)), flat_tree((.180, .255, .052)), round_tree(6, (.090, .190, .038))]; BUSH = [bush((.135, .235, .040)), bush((.190, .270, .052)), bush((.235, .260, .070))]
    def stand(kind, P, sc_, lean=.06):
        for p, k_ in zip(P, sc_):
            me, tk = kind[rng.integers(len(kind))]; M = Matrix.Translation((p[0], -p[2], p[1])) @ Matrix.Rotation(rng.uniform(0, 6.283), 4, 'Z') @ Matrix.Rotation(rng.uniform(-lean, lean), 4, 'X') @ Matrix.Diagonal((k_ * rng.uniform(.88, 1.12), k_ * rng.uniform(.88, 1.12), k_ * rng.uniform(.85, 1.2), 1))
            for m_ in (me, tk):
                if m_ is not None: o = bpy.data.objects.new('p', m_); o.matrix_world = M; sc.collection.objects.link(o)
    # where: on whatever is not too steep, thicker in the hollows and thin towards the road
    iz, ix = rng.integers(2, h - 2, 260000), rng.integers(2, w - 2, 260000); PX = np.stack([X[iz, ix], Y[iz, ix], Z[iz, ix]], 1); sl, dd = steep[iz, ix], d[iz, ix]; dens = value(PX[:, 0] / 17, PX[:, 2] / 17, 71) + .5 * value(PX[:, 0] / 5, PX[:, 2] / 5, 72)
    ok = (sl < 1.55) & (dd > 8.5) & (rng.random(len(PX)) < np.clip(.16 + 1.0 * dens, .03, 1) * .075); T_ = PX[ok]; stand(TREES, T_ - np.array([0, .25, 0]), rng.uniform(.55, 1.25, len(T_)))
    ok = (sl < 2.1) & (dd > 5.9) & (rng.random(len(PX)) < np.clip(.45 + .9 * dens, .12, 1) * .24); U_ = PX[ok]; stand(BUSH, U_ - np.array([0, .12, 0]), rng.uniform(.7, 2.0, len(U_)), .2); print('arvores', len(T_), 'arbustos', len(U_))
    # ------------------------------------------------------------------ the country beyond, as far as one sees
    yaw = math.radians(cam[3]); FW, RT = np.array([math.sin(yaw), 0, -math.cos(yaw)]), np.array([math.cos(yaw), 0, math.sin(yaw)]); EYE = np.array(cam[:3])
    an = np.linspace(-.75, 1.0, 1500); rd = np.geomspace(230, 30000, 620); A_, R_ = np.meshgrid(an, rd); fx, fz = EYE[0] + R_ * np.sin(A_ + yaw), EYE[2] - R_ * np.cos(A_ + yaw)
    def ridge(x, z, o=5):
        v_, a_, f_ = 0, .5, 1.
        for k_ in range(o): v_ = v_ + a_ * (1 - np.abs(value(x * f_ + 3 * k_, z * f_, 90 + k_)) * 2); a_ *= .5; f_ *= 2.03
        return v_
    mesa = sm(.02, .24, value(fx / 2300 + .35 * value(fx / 1100, fz / 1100, 82), fz / 2300, int(os.environ.get('MESA', 81))) + .16 * value(fx / 700, fz / 700, 83) + .16 * sm(3500, 12000, R_)) * sm(950, 1900, R_); far_y = -252 + 26 * value(fx / 300, fz / 300, 84) + 9 * value(fx / 80, fz / 80, 88) + mesa * (330 + 120 * value(fx / 1700, fz / 1700, 85) + .016 * R_.clip(0, 14000)) * (.70 + .30 * ridge(fx / 520, fz / 520)) + 60 * ridge(fx / 190, fz / 190) * mesa * (1 - mesa) * 4
    inn = sm(560, 330, np.hypot(fx - 190, fz + 30)); far_y = far_y - 160 * inn; g_ = np.gradient(far_y, axis=0) / np.gradient(R_, axis=0); st_ = np.hypot(g_, np.gradient(far_y, axis=1) / (R_ * (an[1] - an[0]))); q1, q2 = value(fx / 130, fz / 130, 86), value(fx / 40, fz / 40, 87)
    KF = np.stack([.115 + .05 * q1, .195 + .06 * q1, .045 + .01 * q1], -1); q3 = value(fx / 17, fz / 17, 89); KF = mix(KF, np.array([.050, .098, .026]), sm(-.05, .30, q2 + .4 * q1 + .5 * q3) * .85); KF = mix(KF, np.array([.44, .32, .22]), sm(.75, 1.25, st_ + .25 * q2) * .9); h2, w2 = fx.shape; a = (np.arange(h2 - 1)[:, None] * w2 + np.arange(w2 - 1)[None]).ravel()
    fm = Mat('longe', .95, .05); fm.l(fm.col(), fm.b.inputs['Base Color']); mesh('longe', B(np.stack([fx, far_y, fz], -1)).reshape(-1, 3), np.stack([a, a + 1, a + w2 + 1, a + w2], 1), fm.m, np.clip(KF, 0, 1).reshape(-1, 3))
    # ------------------------------------------------------------------ the ledge in front
    if True:
        lv = -1.52; us, ws = np.arange(-7, 11, .025), np.arange(.6, 13, .025); U, W_ = np.meshgrid(us, ws); n3 = lambda s_, k_: value(U / s_, W_ / s_, k_)
        edge = 7.3 + .9 * value(us / 1.9, 0 * us, 21) + .3 * value(us / .6, 0 * us, 22) - 5.0 * sm(1.05, -1.5, us) + .5 * sm(3, 7, us); dr = W_ - edge[None]; LY = lv + .16 * n3(2.6, 23) + .055 * n3(.8, 24) + .018 * n3(.25, 25) + .008 * n3(.09, 26) + .20 * sm(4.5, 9, U) - .10 * sm(-1.2, 0, dr); LY = LY - 9 * sm(-.05, 2.4, dr) ** 1.3 + .22 * n3(.7, 27) * sm(-.1, .5, dr)
        world = lambda u, w_, y: EYE + np.asarray(u)[..., None] * RT + np.asarray(w_)[..., None] * FW + np.asarray(y)[..., None] * np.array([0, 1., 0]); e1, e2 = n3(.9, 28), n3(.22, 29)
        KL = np.stack([.30 + .05 * e1, .165 + .03 * e1, .085 + 0 * e1], -1); KL = mix(KL, np.array([.20, .20, .065]), sm(-.25, .35, e1 + .4 * e2) * .75); KL = mix(KL, np.array([.42, .34, .26]), sm(.0, .6, dr) * .8); hl, wl = U.shape; a = (np.arange(hl - 1)[:, None] * wl + np.arange(wl - 1)[None]).ravel()
        lm = Mat('beira', .95, .1); q1 = lm.noise(9, 8, .7); q2 = lm.noise(60, 5, .6); lm.l(lm.vary(lm.vary(lm.col(), q1, .70, 1.30), q2, .82, 1.18), lm.b.inputs['Base Color']); lm.bump(q1, .05, .8); mesh('beira', B(world(U, W_, LY)).reshape(-1, 3), np.stack([a, a + 1, a + wl + 1, a + wl], 1), lm.m, np.clip(KL, 0, 1).reshape(-1, 3))
        def on_ledge(u, w_): return LY[np.clip(((np.asarray(w_) - ws[0]) / .025).round().astype(int), 0, hl - 1), np.clip(((np.asarray(u) - us[0]) / .025).round().astype(int), 0, wl - 1)]
        def off_edge(u, w_): return np.asarray(w_) - np.interp(u, us, edge)
        # boulders at the brink
        RM = Mat('rocha', .9, .15); n1 = RM.noise(5, 9, .68); n2 = RM.noise(34, 6, .6); rc_ = RM.n('ShaderNodeValToRGB'); ee = rc_.color_ramp.elements; ee[0].position = .30; ee[0].color = (.15, .115, .085, 1); ee[1].position = .72; ee[1].color = (.52, .42, .31, 1); RM.l(n1, rc_.inputs[0]); RM.l(RM.vary(rc_.outputs[0], n2, .75, 1.2), RM.b.inputs['Base Color']); RM.bump(n2, .012, .9)
        RK = [mesh('rocha', B(v_), f_[:, ::-1], RM.m, None, True, False) for v_, f_ in (boulder(0.), boulder(40.), boulder(77.))]
        for u, w_, sc_, k_, sink in [(-1.05, 3.55, .55, 0, .10), (.62, 6.10, .42, 1, .10), (3.55, 7.35, 1.05, 2, .16), (4.75, 7.0, .75, 0, .10), (5.9, 7.6, 1.5, 1, .25), (-1.75, 3.6, .60, 2, .10), (2.6, 7.45, .45, 1, .06), (3.05, 4.05, .26, 0, .04), (.55, 4.4, .20, 2, .03), (4.6, 5.3, .34, 1, .05), (.05, 4.75, .30, 2, .05), (5.3, 5.9, .55, 2, .10)]:
            P_ = world(u, w_, float(on_ledge(u, w_)) - sink); o = bpy.data.objects.new('rocha', RK[k_]); o.matrix_world = Matrix.Translation((P_[0], -P_[2], P_[1])) @ Matrix.Rotation(u * 7.3 + w_, 4, 'Z') @ Matrix.Rotation(.12 * math.sin(u * 5), 4, 'X') @ Matrix.Scale(sc_, 4); sc.collection.objects.link(o)
        # grass: tussocks, green at the foot and gold at the tip
        def blades(name, P_, L_, tilt, wid, cols, k_=6):
            n = len(P_); t_ = np.linspace(0, 1, k_)[None, :, None]; Q_ = P_[:, None] + L_[:, None, None] * (np.array([0, 1., 0]) * (t_ - .22 * t_ ** 2 * np.linalg.norm(tilt, axis=1)[:, None, None]) + tilt[:, None] * t_ ** 1.7); cu = bpy.data.hair_curves.new(name); cu.add_curves([k_] * n); cu.points.foreach_set('position', B(Q_).astype('f4').ravel()); at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', (wid[:, None] * np.linspace(1, .12, k_)[None]).astype('f4').ravel())
            ac = cu.attributes.new('Cor', 'FLOAT_COLOR', 'POINT'); cc_ = cols[0][:, None] * (1 - t_) + cols[1][:, None] * t_; ac.data.foreach_set('color', np.concatenate([cc_, np.ones((n, k_, 1))], -1).astype('f4').ravel()); m = Mat(name, .5, .3); c_ = m.col('Cor'); tl = m.n('ShaderNodeBsdfTranslucent'); mx = m.n('ShaderNodeMixShader'); mx.inputs[0].default_value = .4; m.l(c_, m.b.inputs['Base Color']); m.l(c_, tl.inputs[0]); m.l(m.b.outputs[0], mx.inputs[1]); m.l(tl.outputs[0], mx.inputs[2]); m.l(mx.outputs[0], m.t.nodes['Material Output'].inputs[0]); cu.materials.append(m.m); o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o)
        nc = 1500; cu_, cw_ = rng.uniform(-6, 9.5, nc), rng.uniform(1.6, 9.5, nc); keep = (off_edge(cu_, cw_) < .25) & (value(cu_ / 1.1, cw_ / 1.1, 28) + .5 * value(cu_ / .4, cw_ / .4, 31) > rng.uniform(-.45, .25, nc)); cu_, cw_ = cu_[keep], cw_[keep]; big_ = rng.uniform(.45, 1.25, len(cu_)) * (1 + .5 * sm(-1.2, 0, off_edge(cu_, cw_))); per = 95; j = np.repeat(np.arange(len(cu_)), per); ph = rng.uniform(0, 6.283, len(j)); rr = rng.uniform(0, 1, len(j)) ** .7 * .075 * big_[j]; u, w_ = cu_[j] + rr * np.cos(ph), cw_[j] + rr * np.sin(ph)
        P_ = world(u, w_, on_ledge(u, w_) - .01); out_ = (np.cos(ph)[:, None] * RT + np.sin(ph)[:, None] * FW) * (rr / .075)[:, None] * .55 + rng.normal(size=(len(j), 3)) * np.array([.16, 0, .16]) + np.array([.12, 0, 0]); L_ = rng.uniform(.10, .34, len(j)) * big_[j]; gold = np.clip(rng.normal(.42, .22, len(cu_)), 0, 1)[j][:, None]; g0, g1 = np.array([.075, .130, .022]), np.array([.150, .230, .040]); y0, y1 = np.array([.22, .18, .06]), np.array([.62, .47, .19]); va = rng.uniform(.75, 1.25, (len(j), 1)); blades('capim', P_, L_, out_, np.full(len(j), .0021), ((g0 * (1 - gold) + y0 * gold) * va, (g1 * (1 - gold) + y1 * gold) * va)); print('capim', len(j))
        # aloes in flower
        AV, AF, AC, FV, FF_, FC = [], [], [], [], [], []
        for u, w_, sz in ((3.72, 6.25, .62), (4.35, 6.6, .48), (-.35, 3.95, .30), (5.15, 5.05, .50), (6.3, 6.6, .55)):
            o_ = world(u, w_, float(on_ledge(u, w_)))
            for k_ in range(26):
                a_ = k_ * 2.39996; up_ = .25 + 1.05 * (k_ / 26); L0 = sz * rng.uniform(.75, 1.05) * (1 - .25 * k_ / 26); t_ = np.linspace(0, 1, 9); dirh = np.array([math.cos(a_), 0, math.sin(a_)]); sd_ = np.array([-math.sin(a_), 0, math.cos(a_)]); C_ = o_ + dirh * (L0 * np.cos(up_) * t_ + .02)[:, None] + np.array([0, 1., 0]) * (L0 * (np.sin(up_) * t_ + .38 * t_ ** 2 * (1 - up_ / 1.6)))[:, None]; hw = .036 * (sz / .5) * (1 - t_) ** .75 * (1 + .3 * t_) + .0008; th = .014 * (sz / .5) * (1 - t_) + .0006
                ring = np.stack([C_ + sd_ * hw[:, None] + np.array([0, 1, 0]) * (hw * .28)[:, None], C_ - np.array([0, 1, 0]) * th[:, None], C_ - sd_ * hw[:, None] + np.array([0, 1, 0]) * (hw * .28)[:, None], C_ + np.array([0, 1, 0]) * (th * .1)[:, None]], 1).reshape(-1, 3); b0 = 36 * len(AV); AV.append(ring); AF += [(b0 + 4 * i_ + m_, b0 + 4 * i_ + (m_ + 1) % 4, b0 + 4 * i_ + 4 + (m_ + 1) % 4, b0 + 4 * i_ + 4 + m_) for i_ in range(8) for m_ in range(4)]; AC.append(np.repeat((np.array([.115, .205, .095])[None] * (1 - t_[:, None]) + np.array([.30, .20, .085])[None] * t_[:, None]) * rng.uniform(.85, 1.15), 4, 0))
            for q_ in range(3 if sz > .45 else 1):
                a_ = q_ * 2.1 + u; tip = o_ + np.array([.10 * math.cos(a_) * q_, sz * (1.55 - .22 * q_), .10 * math.sin(a_) * q_]); t_ = np.linspace(0, 1, 6)[:, None]; v_, f_ = trunk(o_ + (tip - o_) * t_, .010 * sz / .5, .006 * sz / .5, 6); FF_.append(f_ + sum(map(len, FV))); FV.append(v_); FC.append(np.tile([.20, .10, .06], (len(v_), 1)))
                for m_ in range(90): y_ = m_ / 90; a2 = m_ * 2.4; r_ = .030 * (1 - y_ * .75) * sz / .5; p0 = tip - np.array([0, .30 * sz * (1 - y_), 0]) + np.array([0, .10 * sz, 0]); dd_ = np.array([math.cos(a2), -.75 + .9 * y_, math.sin(a2)]); v_, f_ = trunk([p0, p0 + dd_ * r_ * .7, p0 + dd_ * r_ * 1.5], .0052 * sz / .5, .0034 * sz / .5, 5); FF_.append(f_ + sum(map(len, FV))); FV.append(v_); FC.append(np.tile(np.array([.85, .13, .03]) * (1 - y_ * .1) + np.array([0, .16, .02]) * (1 - y_), (len(v_), 1)) * rng.uniform(.85, 1.1))
        am = Mat('aloe', .45, .4); am.l(am.col(), am.b.inputs['Base Color']); mesh('aloe', B(np.concatenate(AV)), np.array(AF), am.m, np.concatenate(AC)); fm_ = Mat('flor', .6, .3); fm_.l(fm_.col(), fm_.b.inputs['Base Color']); mesh('flor', B(np.concatenate(FV)), np.concatenate(FF_), fm_.m, np.clip(np.concatenate(FC), 0, 1))
        # and the one who lives here
        bu, bw, turn = [float(k_) for k_ in os.environ.get('BICHO', '1.85,5.9,16').split(',')]; b_ = math.radians(turn); dv = -RT * math.cos(b_) - FW * math.sin(b_); th_ = math.atan2(dv[0], dv[2]); P_ = world(bu, bw, float(on_ledge(bu, bw)) - .012); settle_in(sc, np.load(folder + '/palanca.npz'), np.load(folder + '/pelo.npz'), np.array(Matrix.Translation((P_[0], -P_[2], P_[1])) @ Matrix.Rotation(th_, 4, 'Z')))
    # ------------------------------------------------------------------ light, sky and camera
    az, el = math.radians(float(os.environ.get('SOL', 148))), math.radians(float(os.environ.get('ALT', 23)))   # where the sun stands: from the left, behind whoever looks
    to = Vector((-math.sin(az), -math.cos(az) * -1, 0)); sd = Vector((math.cos(el) * math.sin(az) * -1, math.cos(el) * math.cos(az), math.sin(el)))
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 5.4; l.angle = math.radians(.9); l.color = (1, .77, .50); lo = bpy.data.objects.new('sol', l); lo.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(lo)
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wt = wd.node_tree; bg = wt.nodes['Background']; tc = wt.nodes.new('ShaderNodeTexCoord'); sx = wt.nodes.new('ShaderNodeSeparateXYZ'); rp = wt.nodes.new('ShaderNodeValToRGB'); wt.links.new(tc.outputs['Generated'], sx.inputs[0]); wt.links.new(sx.outputs[2], rp.inputs[0]); wt.links.new(rp.outputs[0], bg.inputs[0]); e = rp.color_ramp.elements; e[0].position = 0; e[0].color = (.95, .74, .56, 1); e[1].position = .55; e[1].color = (.20, .40, .78, 1); k = e.new(.16); k.color = (.62, .72, .86, 1); bg.inputs[1].default_value = .85
    ca = bpy.data.cameras.new('c'); ca.lens = cam[5]; ca.sensor_width = 36; ca.clip_end = 30000; ca.clip_start = .05; co = bpy.data.objects.new('c', ca); co.location = (cam[0], -cam[2], cam[1]); co.rotation_euler = (math.radians(90 + cam[4]), 0, math.radians(-cam[3])); sc.collection.objects.link(co); sc.camera = co
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGBA'
    r.filepath = f'{folder}/{name}_cor.exr'; bpy.ops.render.render(write_still=True)
    # how far everything is, for the morning haze
    dm = bpy.data.materials.new('longe_'); dm.use_nodes = True; t_ = dm.node_tree; cd = t_.nodes.new('ShaderNodeCameraData'); em = t_.nodes.new('ShaderNodeEmission'); t_.links.new(cd.outputs['View Distance'], em.inputs['Strength']); t_.links.new(em.outputs[0], t_.nodes['Material Output'].inputs[0]); sc.view_layers[0].material_override = dm; c.samples = 24; c.use_denoising = False; c.max_bounces = 0; c.sample_clamp_direct = 0; c.sample_clamp_indirect = 0; r.filepath = f'{folder}/{name}_longe.exr'; bpy.ops.render.render(write_still=True); print('ok', name)

def finish(folder, name, out):
    import bpy; from PIL import Image; from level import value, smooth as sm
    cam = CAM
    def load(p): im = bpy.data.images.load(os.path.abspath(p)); w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1].astype('f8')
    C, D = load(f'{folder}/{name}_cor.exr'), load(f'{folder}/{name}_longe.exr'); H, W = C.shape[:2]; A = np.clip(C[..., 3:], 0, 1); dist = D[..., 0] / np.maximum(D[..., 3], 1e-4)
    f = cam[5] / 36 * W; px, py = np.meshgrid((np.arange(W) + .5 - W / 2) / f, -(np.arange(H) + .5 - H / 2) / f); p = math.radians(cam[4]); y = math.cos(p) * py + math.sin(p); fw = math.cos(p) - math.sin(p) * py; n = np.sqrt(px ** 2 + y ** 2 + fw ** 2); ele = y / n; az = np.arctan2(px, fw)
    lerp = lambda a, b, k: np.asarray(a) * (1 - k[..., None]) + np.asarray(b) * k[..., None]
    # the sky opposite the sun: deep above, milky and a little pink where it meets the land
    e = np.clip(ele, 0, 1); sky = lerp((.150, .335, .720), (.105, .250, .620), sm(.25, .62, e)); sky = lerp((.45, .60, .84), sky, sm(.02, .30, e) ** .8); sky = lerp((.93, .78, .68), sky, sm(-.02, .13, e) ** .7); sky = sky + np.array([.10, .055, .02]) * (sm(.1, .8, az) * np.exp(-e * 5))[..., None]
    # fair-weather clouds on a flat ceiling, seen from below and lit from behind us
    def fb(u, v_, k, o=6):
        s_, a, f_ = 0, .5, 1.
        for i in range(o): s_ = s_ + a * value(u * f_ + 7.1 * i, v_ * f_, k + i); a *= .52; f_ *= 2.07
        return s_
    yy = np.maximum(ele, .012) + .045; u, v_ = np.sin(az) * np.cos(np.arcsin(np.clip(ele, -1, 1))) / yy, np.cos(az) * np.cos(np.arcsin(np.clip(ele, -1, 1))) / yy; s0 = float(os.environ.get('NUV', 3.1)); wu, wv = u + .35 * fb(u * .8, v_ * .8, 300, 3), v_ + .35 * fb(u * .8, v_ * .8, 320, 3)
    def dens(du=0., dv=0.): return sm(.02, .42, fb((wu + du) * .62 + s0, (wv + dv) * .62, 340) + .20 * value(u * .17 + s0, v_ * .17, 360) + .02)
    d0 = dens(); lit = np.clip(.62 + 1.15 * (d0 - dens(-.10, -.16)), 0, 1); veil = sm(.05, .60, fb(wu * .26 + 9, wv * .9 + 2, 380)) * .38
    cloud = lerp((.62, .66, .78), (1.18, 1.06, .94), lit); vis = np.clip(d0, 0, 1) * sm(.0, .05, ele) * .92; vis = vis * (1 - .35 * sm(.10, .0, ele)); sky = lerp(sky, np.array((1.02, .97, .92)), veil * sm(.05, .30, ele)); sky = sky * (1 - vis[..., None]) + cloud * vis[..., None]
    # haze: thicker low down and far away
    wy = cam[1] + dist * ele; mid = (cam[1] + np.minimum(wy, cam[1])) / 2; thick = 1.05 * np.exp(-np.clip(mid + 60, -200, 400) / 170); k = 1 - np.exp(-np.maximum(dist - 8, 0) / float(os.environ.get('NEVOA', 1700)) * thick); k = np.minimum(k, .86) - .10 * sm(5000, 14000, dist) * 0; hz = lerp((.56, .68, .87), (.80, .78, .84), sm(-.02, -.10, -np.abs(ele)) * 0 + np.clip(sm(1200, 9000, dist) * .55 + .25 * sm(.1, .8, az), 0, 1))
    rgb = C[..., :3] / np.maximum(A, 1e-4) * 1.0; rgb = lerp(rgb, hz * .92, k); lin = rgb * A + sky * (1 - A); lin = lin * float(os.environ.get('LUZ', 1.12))
    def tone(x): a, b, c, d, e_ = 2.51, .03, 2.43, .59, .14; x = np.maximum(x, 0) * .78; return np.clip((x * (a * x + b)) / (x * (c * x + d) + e_), 0, 1)
    g = tone(lin); l = g @ np.array([.2126, .7152, .0722]); g = np.clip(l[..., None] + (g - l[..., None]) * 1.10, 0, 1); s = np.where(g <= .0031308, g * 12.92, 1.055 * g ** (1 / 2.4) - .055); s = np.clip(s + (np.random.default_rng(0).random(s.shape) - .5) / 255, 0, 1); Image.fromarray((s * 255 + .5).astype('u1')).save(out); print('ok', out)

if __name__ == '__main__':
    what, folder, *more = sys.argv[1:]; os.makedirs(folder, exist_ok=True)
    if what == 'palanca': V, T, N, part = sculpt(*[float(k) for k in more]); np.savez(folder + '/palanca.npz', V=V, T=T, N=N, part=part); np.savez(folder + '/pelo.npz', **coat(V, T, N, part)); print(len(V), 'points')
    elif what == 'serra': np.savez(folder + '/serra.npz', **land())
    elif what == 'foto': shoot(folder, *more)
    else: finish(folder, *more)
