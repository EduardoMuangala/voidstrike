"""Foliage atlas of the rainforest, painted leaf by leaf. `python leaves.py <outdir>`

4 x 2 cells: fern, broad leaf | banana, palm, shrub, canopy, canopy (large leaves), vine | tuft, herbs | litter.
Writes flora_c.webp (colour), flora_a.webp (outline) and flora_n.webp (bend of the surface, light let through)."""
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
N, SS = 1024, 2; S = N * SS

def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Card:
    """A sheet that leaves are laid on, the later ones on top."""
    def __init__(self, w=1., h=1., seed=1, keep='xy'):
        self.keep, self.ww = keep, w
        self.w, self.h = int(S * w), int(S * h); self.r = np.random.default_rng(seed)
        self.c = np.zeros((self.h, self.w, 3), np.float32); self.a = np.zeros((self.h, self.w), np.float32); self.n = np.zeros((self.h, self.w, 2), np.float32); self.t = np.zeros((self.h, self.w), np.float32); self.g = np.zeros((self.h, self.w), np.float32)

    def leaf(self, x, y, ang, L, W, col, bend=0., shape='oval', depth=1., veins=11, lobes=0, gloss=.55, fold=.5, through=.6, rot=0.):
        """x, y base and L, W length and half width in cell heights; ang 0 is up, positive to the right. y runs upwards."""
        r = self.r; ca, sa = np.cos(ang), np.sin(ang); h = np.linspace(0, 1, 6); bx = x + h * L * sa + bend * L * h * h * ca; by = y + h * L * ca - bend * L * h * h * sa; R = W * 1.05 + .003
        if 'x' in self.keep and (bx.min() - W * .8 < .004 or bx.max() + W * .8 > self.ww - .004) or 'y' in self.keep and (by.max() + W * .4 > .996 or by.min() - W * .6 < .002): return
        x0, x1 = int((bx.min() - R) * S), int((bx.max() + R) * S) + 1; y0, y1 = int((1 - by.max() - R) * S), int((1 - by.min() + R) * S) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, self.w), min(y1, self.h)
        if x1 <= x0 or y1 <= y0: return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); X = xx / S - x; Y = 1 - yy / S - y; u = X * ca - Y * sa; v = X * sa + Y * ca; t = v / L; u = u - bend * L * t * t
        q = np.clip(t, 0, 1)
        w = {'oval': lambda: np.sin(np.pi * q ** .82) ** .72, 'lance': lambda: np.sin(np.pi * q ** .62) ** .9 * (1 - .15 * q), 'strap': lambda: np.minimum(1, np.minimum(q * 9, (1 - q) * 3.2)) ** .7, 'drop': lambda: np.sin(np.pi * q ** .55) ** .8 * (1 - q ** 5), 'heart': lambda: np.sin(np.pi * np.clip(q * .93 + .07, 0, 1) ** .50) ** .75, 'pinna': lambda: (1 - q ** 1.6) * np.minimum(1, q * 14) ** .5}[shape]()
        if lobes: w = w * (.62 + .38 * np.abs(np.sin(q * np.pi * lobes)) ** .6)
        s = u / np.maximum(W * w, 1e-5); e = np.minimum(W * w - np.abs(u), np.minimum(v, L - v)) * S; m = np.clip(e * .8 + .5, 0, 1) * (t > 0) * (t < 1)
        if m.max() <= 0: return
        k = r.uniform(.80, 1.18); hue = r.normal(0, .05, 3); c = np.asarray(col) * k * (1 + hue); rib = np.exp(-(u * S / 2.6) ** 2); sv = np.abs(((q * veins - np.abs(s) * .9 + rot) % 1) - .5); vein = sm(.44, .5, sv) * (np.abs(s) < .95)
        shade = (.86 + .14 * np.cos(np.clip(s, -1, 1) * 1.4)) * (1 - .10 * np.sign(s) * fold) * (.80 + .22 * q); blot = .92 + .16 * r.random() + .05 * np.sin(u * S * .05 + r.random() * 6) * np.sin(v * S * .04 + r.random() * 6)
        C = c[None, None] * (shade * blot)[..., None]; C = C + (np.array([.10, .13, .05]) * k)[None, None] * (rib * .55 + vein * .16)[..., None]
        if r.random() < .16: hx, hy = r.uniform(-.6, .6), r.uniform(.3, .9); sp = np.exp(-(((s - hx) / .22) ** 2 + ((q - hy) / .06) ** 2)); C = C + (np.array([.16, .10, .035]) - C) * (sp * .8)[..., None]
        C = C * depth; A = m[..., None]; sl = (slice(y0, y1), slice(x0, x1)); self.c[sl] = self.c[sl] * (1 - A) + C * A; self.a[sl] = np.maximum(self.a[sl], m)
        nu = np.clip(s, -1, 1) * fold - np.sign(s) * .22 * (vein - .5) * (np.abs(s) < .95) * .6 - rib * np.sign(u) * .3; nv = .15 * (vein - .3) - .35 * (q - .5); nx = nu * ca + nv * sa; ny = -nu * sa + nv * ca
        self.n[sl] = self.n[sl] * (1 - A) + np.stack([nx, ny], -1) * A; self.t[sl] = self.t[sl] * (1 - m) + through * (1 - .5 * rib - .25 * vein) * m; self.g[sl] = self.g[sl] * (1 - m) + (gloss - .2 * vein) * m

    def stem(self, pts, r0, r1, col=(.085, .075, .035), depth=1.):
        """A twig through some points."""
        P = np.array(pts, float); n = 60; t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); Q = P[i] + (P[i + 1] - P[i]) * (t - i)[:, None]
        for a, b, k in zip(Q[:-1], Q[1:], np.linspace(0, 1, n - 1)):
            R = r0 + (r1 - r0) * k; x0, x1 = int((min(a[0], b[0]) - R * 2) * S), int((max(a[0], b[0]) + R * 2) * S) + 2; y0, y1 = int((1 - max(a[1], b[1]) - R * 2) * S), int((1 - min(a[1], b[1]) + R * 2) * S) + 2; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, self.w), min(y1, self.h)
            if x1 <= x0 or y1 <= y0: continue
            yy, xx = np.mgrid[y0:y1, x0:x1]; X = xx / S - a[0]; Y = 1 - yy / S - a[1]; d = b - a; L2 = max(d @ d, 1e-12); h = np.clip((X * d[0] + Y * d[1]) / L2, 0, 1); D = np.hypot(X - h * d[0], Y - h * d[1]); m = np.clip((R - D) * S + .5, 0, 1); A = m[..., None]; sl = (slice(y0, y1), slice(x0, x1)); lit = (.75 + .5 * np.clip(1 - D / R, 0, 1))
            self.c[sl] = self.c[sl] * (1 - A) + np.asarray(col) * depth * lit[..., None] * A; self.a[sl] = np.maximum(self.a[sl], m); self.t[sl] *= 1 - m; self.g[sl] = self.g[sl] * (1 - m) + .25 * m; self.n[sl] *= 1 - A

    def done(self):
        f = lambda a: a.reshape(self.h // SS, SS, self.w // SS, SS, *a.shape[2:]).mean((1, 3)); al = self.a[..., None]; a = f(self.a); pm = f(self.c * al) / np.maximum(a, 1e-4)[..., None]; n = f(self.n * al) / np.maximum(a, 1e-4)[..., None]; t = f(self.t * self.a) / np.maximum(a, 1e-4); g = f(self.g * self.a) / np.maximum(a, 1e-4)
        # colour spreads into the empty parts, so no dark rims show at a distance
        ij = distance_transform_edt(a < .3, return_distances=False, return_indices=True); return [q[ij[0], ij[1]] for q in (pm, n, t, g)] + [a]

G1, G2, G3, YG = (.040, .085, .018), (.058, .115, .022), (.028, .062, .018), (.115, .165, .030)

def fern(_):
    k = Card(seed=3, keep=''); n = 30
    k.stem([(.5, 0), (.505, .5), (.5, .97)], .0085, .002, (.10, .085, .03))
    for i in range(n):
        q = i / (n - 1); y = .05 + .90 * q; L = .43 * np.sin(np.pi * np.clip(q * .86 + .13, 0, 1)) ** .75 * (1 - .10 * q) + .012; col = np.array(G2) * (1 - .25 * q) + np.array(YG) * .35 * q
        for s in (-1, 1): k.leaf(.5 + s * .003, y, s * (1.42 - .50 * q + k.r.normal(0, .03)), L, .0165 + .010 * L, col, bend=-s * .10, shape='pinna', lobes=max(3, int(L * 34)), veins=int(L * 60) + 3, gloss=.35, through=.75, depth=.86 + .2 * k.r.random())
    return k.done()

def broad(_):
    k = Card(.5, seed=5, keep=''); k.leaf(.25, .012, .0, .965, .205, G2, shape='oval', veins=26, gloss=.72, fold=.45, through=.7); a = k.done()
    k = Card(.5, seed=8, keep=''); k.leaf(.25, .005, .02, .985, .175, YG, shape='strap', veins=46, gloss=.6, fold=.6, through=.85)
    # wind has torn the banana leaf between its veins
    r = k.r
    for _ in range(13):
        y, s = r.uniform(.12, .92), r.choice([-1, 1]); yy, xx = np.mgrid[0:k.h, 0:k.w]; X, Y = xx / S - .25, 1 - yy / S; d = np.abs(Y - y - .30 * np.abs(X)) * (np.sign(X) == s); d = np.where(np.sign(X) == s, np.abs(Y - y - .30 * np.abs(X)), 1); w = .0008 + .010 * np.clip((np.abs(X) - r.uniform(.03, .1)) / .17, 0, 1) * r.uniform(.4, 1.6); k.a[d < w] = 0
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

def palm(_):
    k = Card(seed=11, keep='x'); n = 44
    for lay in (0, 1):
        for i in range(n):
            q = i / (n - 1); y = .03 + .86 * q; L = (.46 * np.sin(np.pi * np.clip(q * .80 + .16, 0, 1)) ** .6 + .03) * k.r.uniform(.88, 1.06)
            for s in (-1, 1):
                if k.r.random() < .5 * lay: continue
                k.leaf(.5, y, s * (1.12 - .72 * q + k.r.normal(0, .06) + .10 * lay), L, .0115, np.array(G1) * (1.15 if lay else .72), bend=s * k.r.uniform(.05, .22), shape='lance', veins=3, gloss=.62, fold=.8, through=.5)
    k.stem([(.5, 0), (.5, .5), (.5, .93)], .011, .003, (.12, .12, .045)); return k.done()

def spray(seed, twigs, per, L, W, cols, shape, spread=1.0, gloss=.6, drop=.0):
    """A branch seen from the front: twigs fan out from the foot, leaves along each."""
    k = Card(seed=seed); r = k.r; T = []
    for j in range(twigs):
        a = (j / max(twigs - 1, 1) - .5) * 2.1 * spread + r.normal(0, .10); ln = r.uniform(.60, .92) * (1 - .22 * abs(a)); b = r.uniform(-.25, .25); T.append((a, ln, b))
    leaves = []
    for a, ln, b in T:
        P = [(.5 + np.sin(a + b * t) * ln * t * .92, .03 + np.cos(a + b * t) * ln * t - drop * t * t) for t in np.linspace(0, 1, 7)]; k.stem(P, .0065, .0018, (.075, .058, .030), .8)
        for i in range(per):
            t = .14 + .86 * i / (per - 1); x, y = .5 + np.sin(a + b * t) * ln * t * .92, .03 + np.cos(a + b * t) * ln * t - drop * t * t; s = 1 if i % 2 else -1; leaves.append((r.random() + .25 * t, x, y, a + b * t + s * r.uniform(.45, 1.15) * (1 - .55 * (i == per - 1)), L * r.uniform(.72, 1.15) * (1 - .25 * t)))
    leaves.sort(); n = len(leaves)
    for i, (_, x, y, a, l) in enumerate(leaves):
        c = np.array(cols[int(r.integers(len(cols)))]); k.leaf(x, y, a, l, W * l / L, c, bend=r.normal(0, .12), shape=shape, veins=9, gloss=gloss, fold=r.uniform(.25, .7), through=.65, depth=.42 + .66 * (i / n) ** .8)
    return k.done()

def shrub(_): return spray(21, 7, 12, .165, .046, [G1, G2, G2, YG], 'oval', .86, .75)
def branch(seed, L, W, cols, shape, n1, n2, per, gloss):
    """A whole bough of the canopy: limbs, twigs on each limb and leaves on each twig, filling its cell with a ragged edge."""
    k = Card(seed=seed); r = k.r; leaves = []
    for j in range(n1):
        a = (j / (n1 - 1) - .5) * 2.5 + r.normal(0, .08); ln = r.uniform(.62, .90) * (1 - .30 * abs(a) ** 1.5 * .5); b = r.uniform(-.3, .3); at = lambda t: (.5 + np.sin(a + b * t) * ln * t * .86, .035 + np.cos(a + b * t) * ln * t * 1.02)
        k.stem([at(t) for t in np.linspace(0, .92, 6)], .0085, .0020, (.075, .058, .030), .75)
        for m in range(n2):
            t = .20 + .74 * m / max(n2 - 1, 1); x, y = at(t); s = 1 if m % 2 else -1; q = a + b * t + s * r.uniform(.5, 1.0); l2 = r.uniform(.14, .24) * (1.1 - .5 * t); k.stem([(x, y), (x + np.sin(q) * l2, y + np.cos(q) * l2)], .0034, .0012, (.075, .060, .030), .75)
            for i in range(per): u = .15 + .85 * i / (per - 1); w = 1 if i % 2 else -1; leaves.append((r.random() + .2 * t, x + np.sin(q) * l2 * u, y + np.cos(q) * l2 * u, q + w * r.uniform(.35, 1.2) * (i < per - 1), L * r.uniform(.70, 1.18)))
    leaves.sort(); n = len(leaves)
    for i, (_, x, y, a, l) in enumerate(leaves): k.leaf(x, y, a, l, W * l / L, np.array(cols[int(r.integers(len(cols)))]), bend=r.normal(0, .14), shape=shape, veins=8, gloss=gloss, fold=r.uniform(.25, .7), through=.65, depth=.40 + .68 * (i / n) ** .8)
    return k.done()

def canopy(_): return branch(31, .082, .0215, [G1, G3, G2, G1, YG], 'oval', 9, 6, 7, .55)
def crown(_): return branch(41, .135, .050, [G3, G1, G2], 'heart', 7, 5, 5, .6)

def vine(_):
    # hanging creeper that repeats from top to bottom, and a tuft of sedge
    k = Card(.5, seed=51, keep='x'); r = k.r; P = [(.25 + .05 * np.sin(t * 2 * np.pi), t) for t in np.linspace(-.02, 1.02, 12)]; k.stem(P, .010, .010, (.070, .055, .034)); k.stem([(x + .018 * np.sin(y * 25), y) for x, y in P], .005, .005, (.085, .07, .04))
    L = []
    for i in range(38): t = i / 38; L.append((r.random(), .25 + .05 * np.sin(t * 2 * np.pi), t, r.uniform(1.7, 2.9) * (1 if i % 2 else -1), r.uniform(.09, .165)))
    L.sort()
    for i, (_, x, y, a, l) in enumerate(L):
        for o in (-1, 0, 1): k.leaf(x, y + o, a, l, l * .36, [G2, G1, YG][i % 3], bend=r.normal(0, .1), shape='heart', veins=8, gloss=.6, through=.7, depth=.55 + .5 * i / 38)
    a = k.done(); k = Card(.5, seed=55, keep=''); r = k.r
    for i in range(64): q = i / 64; k.leaf(.25 + r.normal(0, .035), -.01, np.clip(r.normal(0, .20), -.34, .34), r.uniform(.50, .97) * (1 - .3 * r.random()), .0085, np.array([G2, YG, (.13, .115, .045)][int(r.integers(3))]) * .9, bend=np.clip(r.normal(0, .10), -.16, .16), shape='lance', veins=2, gloss=.35, fold=.7, through=.7, depth=.50 + .55 * q)
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

def herbs(_):
    # low plants with big soft leaves, and dead leaves for the ground
    k = Card(.5, seed=61); r = k.r
    for i in range(21): q = i / 21; a = (i * .618 % 1 - .5) * 1.5; l = r.uniform(.40, .86) * (1 - .55 * abs(a)); k.stem([(.25, 0), (.25 + np.sin(a) * l * .40, np.cos(a) * l * .52)], .004, .003, (.07, .10, .03), .7); k.leaf(.25 + np.sin(a) * l * .39, np.cos(a) * l * .5, a * .9 + r.normal(0, .15), l * .46, l * .115, [G2, YG, G1][i % 3], bend=r.normal(0, .1), shape='drop', veins=12, gloss=.5, through=.8, depth=.5 + .55 * q)
    a = k.done(); k = Card(.5, seed=65); r = k.r; B = [(.115, .062, .026), (.085, .048, .024), (.150, .092, .036), (.060, .036, .022), (.13, .115, .035)]
    for i in range(46): k.leaf(r.uniform(.06, .44), r.uniform(.05, .95), r.uniform(0, 6.3), r.uniform(.10, .19), r.uniform(.026, .042), B[i % 5], bend=r.normal(0, .25), shape='oval', veins=9, gloss=.22, fold=r.uniform(.2, .9), through=.15, depth=.55 + .5 * i / 46)
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

CELLS = [fern, broad, palm, shrub, canopy, crown, vine, herbs]
def run(i): return CELLS[i](0)

if __name__ == '__main__':
    import time; t0 = time.time()
    with Pool(4) as p: R = p.map(run, [4, 2, 0, 5, 3, 6, 7, 1], chunksize=1)
    R = [R[[4, 2, 0, 5, 3, 6, 7, 1].index(i)] for i in range(8)]; print('painted', round(time.time() - t0, 1), 's')
    join = lambda j: np.concatenate([np.concatenate([R[r * 4 + c][j] for c in range(4)], 1) for r in range(2)], 0); C, n, t, g, a = [join(j) for j in range(5)]
    C = np.clip(C, .002, 1); s = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055); u8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype(np.uint8); out = sys.argv[1]; Image.fromarray(u8(s)).save(f'{out}/flora_c.webp', quality=84, method=5); Image.fromarray(u8(a)).save(f'{out}/flora_a.webp', quality=80, method=5)
    Image.fromarray(u8(np.dstack([n[..., 0] * .5 + .5, -n[..., 1] * .5 + .5, t])[::2, ::2])).save(f'{out}/flora_n.webp', quality=88, method=5)
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
N, SS = 1024, 2; S = N * SS

def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Card:
    """A sheet that leaves are laid on, the later ones on top."""
    def __init__(self, w=1., h=1., seed=1, keep='xy'):
        self.keep, self.ww = keep, w
        self.w, self.h = int(S * w), int(S * h); self.r = np.random.default_rng(seed)
        self.c = np.zeros((self.h, self.w, 3), np.float32); self.a = np.zeros((self.h, self.w), np.float32); self.n = np.zeros((self.h, self.w, 2), np.float32); self.t = np.zeros((self.h, self.w), np.float32); self.g = np.zeros((self.h, self.w), np.float32)

    def leaf(self, x, y, ang, L, W, col, bend=0., shape='oval', depth=1., veins=11, lobes=0, gloss=.55, fold=.5, through=.6, rot=0.):
        """x, y base and L, W length and half width in cell heights; ang 0 is up, positive to the right. y runs upwards."""
        r = self.r; ca, sa = np.cos(ang), np.sin(ang); h = np.linspace(0, 1, 6); bx = x + h * L * sa + bend * L * h * h * ca; by = y + h * L * ca - bend * L * h * h * sa; R = W * 1.05 + .003
        if 'x' in self.keep and (bx.min() - W * .8 < .004 or bx.max() + W * .8 > self.ww - .004) or 'y' in self.keep and (by.max() + W * .4 > .996 or by.min() - W * .6 < .002): return
        x0, x1 = int((bx.min() - R) * S), int((bx.max() + R) * S) + 1; y0, y1 = int((1 - by.max() - R) * S), int((1 - by.min() + R) * S) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, self.w), min(y1, self.h)
        if x1 <= x0 or y1 <= y0: return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); X = xx / S - x; Y = 1 - yy / S - y; u = X * ca - Y * sa; v = X * sa + Y * ca; t = v / L; u = u - bend * L * t * t
        q = np.clip(t, 0, 1)
        w = {'oval': lambda: np.sin(np.pi * q ** .82) ** .72, 'lance': lambda: np.sin(np.pi * q ** .62) ** .9 * (1 - .15 * q), 'strap': lambda: np.minimum(1, np.minimum(q * 9, (1 - q) * 3.2)) ** .7, 'drop': lambda: np.sin(np.pi * q ** .55) ** .8 * (1 - q ** 5), 'heart': lambda: np.sin(np.pi * np.clip(q * .93 + .07, 0, 1) ** .50) ** .75, 'pinna': lambda: (1 - q ** 1.6) * np.minimum(1, q * 14) ** .5}[shape]()
        if lobes: w = w * (.62 + .38 * np.abs(np.sin(q * np.pi * lobes)) ** .6)
        s = u / np.maximum(W * w, 1e-5); e = np.minimum(W * w - np.abs(u), np.minimum(v, L - v)) * S; m = np.clip(e * .8 + .5, 0, 1) * (t > 0) * (t < 1)
        if m.max() <= 0: return
        k = r.uniform(.80, 1.18); hue = r.normal(0, .05, 3); c = np.asarray(col) * k * (1 + hue); rib = np.exp(-(u * S / 2.6) ** 2); sv = np.abs(((q * veins - np.abs(s) * .9 + rot) % 1) - .5); vein = sm(.44, .5, sv) * (np.abs(s) < .95)
        shade = (.86 + .14 * np.cos(np.clip(s, -1, 1) * 1.4)) * (1 - .10 * np.sign(s) * fold) * (.80 + .22 * q); blot = .92 + .16 * r.random() + .05 * np.sin(u * S * .05 + r.random() * 6) * np.sin(v * S * .04 + r.random() * 6)
        C = c[None, None] * (shade * blot)[..., None]; C = C + (np.array([.10, .13, .05]) * k)[None, None] * (rib * .55 + vein * .16)[..., None]
        if r.random() < .16: hx, hy = r.uniform(-.6, .6), r.uniform(.3, .9); sp = np.exp(-(((s - hx) / .22) ** 2 + ((q - hy) / .06) ** 2)); C = C + (np.array([.16, .10, .035]) - C) * (sp * .8)[..., None]
        C = C * depth; A = m[..., None]; sl = (slice(y0, y1), slice(x0, x1)); self.c[sl] = self.c[sl] * (1 - A) + C * A; self.a[sl] = np.maximum(self.a[sl], m)
        nu = np.clip(s, -1, 1) * fold - np.sign(s) * .22 * (vein - .5) * (np.abs(s) < .95) * .6 - rib * np.sign(u) * .3; nv = .15 * (vein - .3) - .35 * (q - .5); nx = nu * ca + nv * sa; ny = -nu * sa + nv * ca
        self.n[sl] = self.n[sl] * (1 - A) + np.stack([nx, ny], -1) * A; self.t[sl] = self.t[sl] * (1 - m) + through * (1 - .5 * rib - .25 * vein) * m; self.g[sl] = self.g[sl] * (1 - m) + (gloss - .2 * vein) * m

    def stem(self, pts, r0, r1, col=(.085, .075, .035), depth=1.):
        """A twig through some points."""
        P = np.array(pts, float); n = 60; t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); Q = P[i] + (P[i + 1] - P[i]) * (t - i)[:, None]
        for a, b, k in zip(Q[:-1], Q[1:], np.linspace(0, 1, n - 1)):
            R = r0 + (r1 - r0) * k; x0, x1 = int((min(a[0], b[0]) - R * 2) * S), int((max(a[0], b[0]) + R * 2) * S) + 2; y0, y1 = int((1 - max(a[1], b[1]) - R * 2) * S), int((1 - min(a[1], b[1]) + R * 2) * S) + 2; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, self.w), min(y1, self.h)
            if x1 <= x0 or y1 <= y0: continue
            yy, xx = np.mgrid[y0:y1, x0:x1]; X = xx / S - a[0]; Y = 1 - yy / S - a[1]; d = b - a; L2 = max(d @ d, 1e-12); h = np.clip((X * d[0] + Y * d[1]) / L2, 0, 1); D = np.hypot(X - h * d[0], Y - h * d[1]); m = np.clip((R - D) * S + .5, 0, 1); A = m[..., None]; sl = (slice(y0, y1), slice(x0, x1)); lit = (.75 + .5 * np.clip(1 - D / R, 0, 1))
            self.c[sl] = self.c[sl] * (1 - A) + np.asarray(col) * depth * lit[..., None] * A; self.a[sl] = np.maximum(self.a[sl], m); self.t[sl] *= 1 - m; self.g[sl] = self.g[sl] * (1 - m) + .25 * m; self.n[sl] *= 1 - A

    def done(self):
        f = lambda a: a.reshape(self.h // SS, SS, self.w // SS, SS, *a.shape[2:]).mean((1, 3)); al = self.a[..., None]; a = f(self.a); pm = f(self.c * al) / np.maximum(a, 1e-4)[..., None]; n = f(self.n * al) / np.maximum(a, 1e-4)[..., None]; t = f(self.t * self.a) / np.maximum(a, 1e-4); g = f(self.g * self.a) / np.maximum(a, 1e-4)
        # colour spreads into the empty parts, so no dark rims show at a distance
        ij = distance_transform_edt(a < .3, return_distances=False, return_indices=True); return [q[ij[0], ij[1]] for q in (pm, n, t, g)] + [a]

G1, G2, G3, YG = (.040, .085, .018), (.058, .115, .022), (.028, .062, .018), (.115, .165, .030)

def fern(_):
    k = Card(seed=3, keep=''); n = 30
    k.stem([(.5, 0), (.505, .5), (.5, .97)], .0085, .002, (.10, .085, .03))
    for i in range(n):
        q = i / (n - 1); y = .05 + .90 * q; L = .43 * np.sin(np.pi * np.clip(q * .86 + .13, 0, 1)) ** .75 * (1 - .10 * q) + .012; col = np.array(G2) * (1 - .25 * q) + np.array(YG) * .35 * q
        for s in (-1, 1): k.leaf(.5 + s * .003, y, s * (1.42 - .50 * q + k.r.normal(0, .03)), L, .0165 + .010 * L, col, bend=-s * .10, shape='pinna', lobes=max(3, int(L * 34)), veins=int(L * 60) + 3, gloss=.35, through=.75, depth=.86 + .2 * k.r.random())
    return k.done()

def broad(_):
    k = Card(.5, seed=5, keep=''); k.leaf(.25, .012, .0, .965, .205, G2, shape='oval', veins=26, gloss=.72, fold=.45, through=.7); a = k.done()
    k = Card(.5, seed=8, keep=''); k.leaf(.25, .005, .02, .985, .175, YG, shape='strap', veins=46, gloss=.6, fold=.6, through=.85)
    # wind has torn the banana leaf between its veins
    r = k.r
    for _ in range(13):
        y, s = r.uniform(.12, .92), r.choice([-1, 1]); yy, xx = np.mgrid[0:k.h, 0:k.w]; X, Y = xx / S - .25, 1 - yy / S; d = np.abs(Y - y - .30 * np.abs(X)) * (np.sign(X) == s); d = np.where(np.sign(X) == s, np.abs(Y - y - .30 * np.abs(X)), 1); w = .0008 + .010 * np.clip((np.abs(X) - r.uniform(.03, .1)) / .17, 0, 1) * r.uniform(.4, 1.6); k.a[d < w] = 0
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

def palm(_):
    k = Card(seed=11, keep='x'); n = 44
    for lay in (0, 1):
        for i in range(n):
            q = i / (n - 1); y = .03 + .86 * q; L = (.46 * np.sin(np.pi * np.clip(q * .80 + .16, 0, 1)) ** .6 + .03) * k.r.uniform(.88, 1.06)
            for s in (-1, 1):
                if k.r.random() < .5 * lay: continue
                k.leaf(.5, y, s * (1.12 - .72 * q + k.r.normal(0, .06) + .10 * lay), L, .0115, np.array(G1) * (1.15 if lay else .72), bend=s * k.r.uniform(.05, .22), shape='lance', veins=3, gloss=.62, fold=.8, through=.5)
    k.stem([(.5, 0), (.5, .5), (.5, .93)], .011, .003, (.12, .12, .045)); return k.done()

def spray(seed, twigs, per, L, W, cols, shape, spread=1.0, gloss=.6, drop=.0):
    """A branch seen from the front: twigs fan out from the foot, leaves along each."""
    k = Card(seed=seed); r = k.r; T = []
    for j in range(twigs):
        a = (j / max(twigs - 1, 1) - .5) * 2.1 * spread + r.normal(0, .10); ln = r.uniform(.60, .92) * (1 - .22 * abs(a)); b = r.uniform(-.25, .25); T.append((a, ln, b))
    leaves = []
    for a, ln, b in T:
        P = [(.5 + np.sin(a + b * t) * ln * t * .92, .03 + np.cos(a + b * t) * ln * t - drop * t * t) for t in np.linspace(0, 1, 7)]; k.stem(P, .0065, .0018, (.075, .058, .030), .8)
        for i in range(per):
            t = .14 + .86 * i / (per - 1); x, y = .5 + np.sin(a + b * t) * ln * t * .92, .03 + np.cos(a + b * t) * ln * t - drop * t * t; s = 1 if i % 2 else -1; leaves.append((r.random() + .25 * t, x, y, a + b * t + s * r.uniform(.45, 1.15) * (1 - .55 * (i == per - 1)), L * r.uniform(.72, 1.15) * (1 - .25 * t)))
    leaves.sort(); n = len(leaves)
    for i, (_, x, y, a, l) in enumerate(leaves):
        c = np.array(cols[int(r.integers(len(cols)))]); k.leaf(x, y, a, l, W * l / L, c, bend=r.normal(0, .12), shape=shape, veins=9, gloss=gloss, fold=r.uniform(.25, .7), through=.65, depth=.42 + .66 * (i / n) ** .8)
    return k.done()

def shrub(_): return spray(21, 7, 12, .165, .046, [G1, G2, G2, YG], 'oval', .86, .75)
def branch(seed, L, W, cols, shape, n1, n2, per, gloss):
    """A whole bough of the canopy: limbs, twigs on each limb and leaves on each twig, filling its cell with a ragged edge."""
    k = Card(seed=seed); r = k.r; leaves = []
    for j in range(n1):
        a = (j / (n1 - 1) - .5) * 2.5 + r.normal(0, .08); ln = r.uniform(.62, .90) * (1 - .30 * abs(a) ** 1.5 * .5); b = r.uniform(-.3, .3); at = lambda t: (.5 + np.sin(a + b * t) * ln * t * .86, .035 + np.cos(a + b * t) * ln * t * 1.02)
        k.stem([at(t) for t in np.linspace(0, .92, 6)], .0085, .0020, (.075, .058, .030), .75)
        for m in range(n2):
            t = .20 + .74 * m / max(n2 - 1, 1); x, y = at(t); s = 1 if m % 2 else -1; q = a + b * t + s * r.uniform(.5, 1.0); l2 = r.uniform(.14, .24) * (1.1 - .5 * t); k.stem([(x, y), (x + np.sin(q) * l2, y + np.cos(q) * l2)], .0034, .0012, (.075, .060, .030), .75)
            for i in range(per): u = .15 + .85 * i / (per - 1); w = 1 if i % 2 else -1; leaves.append((r.random() + .2 * t, x + np.sin(q) * l2 * u, y + np.cos(q) * l2 * u, q + w * r.uniform(.35, 1.2) * (i < per - 1), L * r.uniform(.70, 1.18)))
    leaves.sort(); n = len(leaves)
    for i, (_, x, y, a, l) in enumerate(leaves): k.leaf(x, y, a, l, W * l / L, np.array(cols[int(r.integers(len(cols)))]), bend=r.normal(0, .14), shape=shape, veins=8, gloss=gloss, fold=r.uniform(.25, .7), through=.65, depth=.40 + .68 * (i / n) ** .8)
    return k.done()

def canopy(_): return branch(31, .082, .0215, [G1, G3, G2, G1, YG], 'oval', 9, 6, 7, .55)
def crown(_): return branch(41, .135, .050, [G3, G1, G2], 'heart', 7, 5, 5, .6)

def vine(_):
    # hanging creeper that repeats from top to bottom, and a tuft of sedge
    k = Card(.5, seed=51, keep='x'); r = k.r; P = [(.25 + .05 * np.sin(t * 2 * np.pi), t) for t in np.linspace(-.02, 1.02, 12)]; k.stem(P, .010, .010, (.070, .055, .034)); k.stem([(x + .018 * np.sin(y * 25), y) for x, y in P], .005, .005, (.085, .07, .04))
    L = []
    for i in range(38): t = i / 38; L.append((r.random(), .25 + .05 * np.sin(t * 2 * np.pi), t, r.uniform(1.7, 2.9) * (1 if i % 2 else -1), r.uniform(.09, .165)))
    L.sort()
    for i, (_, x, y, a, l) in enumerate(L):
        for o in (-1, 0, 1): k.leaf(x, y + o, a, l, l * .36, [G2, G1, YG][i % 3], bend=r.normal(0, .1), shape='heart', veins=8, gloss=.6, through=.7, depth=.55 + .5 * i / 38)
    a = k.done(); k = Card(.5, seed=55, keep=''); r = k.r
    for i in range(64): q = i / 64; k.leaf(.25 + r.normal(0, .035), -.01, np.clip(r.normal(0, .20), -.34, .34), r.uniform(.50, .97) * (1 - .3 * r.random()), .0085, np.array([G2, YG, (.13, .115, .045)][int(r.integers(3))]) * .9, bend=np.clip(r.normal(0, .10), -.16, .16), shape='lance', veins=2, gloss=.35, fold=.7, through=.7, depth=.50 + .55 * q)
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

def herbs(_):
    # low plants with big soft leaves, and dead leaves for the ground
    k = Card(.5, seed=61); r = k.r
    for i in range(21): q = i / 21; a = (i * .618 % 1 - .5) * 1.5; l = r.uniform(.40, .86) * (1 - .55 * abs(a)); k.stem([(.25, 0), (.25 + np.sin(a) * l * .40, np.cos(a) * l * .52)], .004, .003, (.07, .10, .03), .7); k.leaf(.25 + np.sin(a) * l * .39, np.cos(a) * l * .5, a * .9 + r.normal(0, .15), l * .46, l * .115, [G2, YG, G1][i % 3], bend=r.normal(0, .1), shape='drop', veins=12, gloss=.5, through=.8, depth=.5 + .55 * q)
    a = k.done(); k = Card(.5, seed=65); r = k.r; B = [(.115, .062, .026), (.085, .048, .024), (.150, .092, .036), (.060, .036, .022), (.13, .115, .035)]
    for i in range(46): k.leaf(r.uniform(.06, .44), r.uniform(.05, .95), r.uniform(0, 6.3), r.uniform(.10, .19), r.uniform(.026, .042), B[i % 5], bend=r.normal(0, .25), shape='oval', veins=9, gloss=.22, fold=r.uniform(.2, .9), through=.15, depth=.55 + .5 * i / 46)
    b = k.done(); return [np.concatenate([p, q], 1) for p, q in zip(a, b)]

CELLS = [fern, broad, palm, shrub, canopy, crown, vine, herbs]
def run(i): return CELLS[i](0)

if __name__ == '__main__':
    import time; t0 = time.time()
    with Pool(4) as p: R = p.map(run, [4, 2, 0, 5, 3, 6, 7, 1], chunksize=1)
    R = [R[[4, 2, 0, 5, 3, 6, 7, 1].index(i)] for i in range(8)]; print('painted', round(time.time() - t0, 1), 's')
    join = lambda j: np.concatenate([np.concatenate([R[r * 4 + c][j] for c in range(4)], 1) for r in range(2)], 0); C, n, t, g, a = [join(j) for j in range(5)]
    C = np.clip(C, .002, 1); s = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055); im = np.dstack([s, a]); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{sys.argv[1]}/flora_c.webp', quality=86, method=5, exact=True)
    m = np.dstack([n[..., 0] * .5 + .5, -n[..., 1] * .5 + .5, t, g])[::2, ::2]; Image.fromarray((np.clip(m, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{sys.argv[1]}/flora_n.webp', quality=84, method=5, exact=True)
