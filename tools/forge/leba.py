"""Serra da Leba, ten to six in the morning: the house of the VIP on the edge of the plateau.

+z is north, +x the west, where the ground ends and the road goes down in loops. The sun comes up on the other side,
behind the gate, so the house and the acacias throw their shadows towards the drop."""
import numpy as np
import level as K, venda, bairro as B, villa
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, seat, pot, picture, lamp, desk, bookcase, bench, table, hut, window_, quad, smooth as sm, value

K.MAT['laca_'] = K.T((.60, .61, .62), rough=.45); K.MAT['carpet_'] = K.tinted('fabric', (3.4, 3.7, 4.0)); K.MAT['degrau_'] = K.tinted('concrete', (1.7, 1.7, 1.65)); K.MAT['luz_'] = K.T((.8, .8, .8), rough=.5, kind=2, emit=(13., 11.6, 9.2), boost=5.); K.MAT['lajes'] = K.T((.50, .455, .41), 'concrete', 2.6, tint=(1.86, 1.70, 1.55)); K.MAT['screen'] = K.T((.2, .3, .35), rough=.3, kind=2, emit=(.07, .16, .22)); K.MATS[:] = list(K.MAT)
R = np.random.default_rng(57); rs = np.random.default_rng(12)
def rim(z):
    """Where the plateau ends."""
    z = np.asarray(z, float); return 43.5 + 3.2 * value(z / 23, 0 * z, 5) + 1.1 * value(z / 6, 0 * z, 6) - 5.0 * sm(-14, -52, z) + 2.0 * sm(24, 54, z)
def flat_(x, z):
    """How level it has to be: under the house, the drive and the yard."""
    b = lambda x0, x1, z0, z1, m=5.: np.minimum(sm(x0 - m, x0, x), sm(x1 + m, x1, x)) * np.minimum(sm(z0 - m, z0, z), sm(z1 + m, z1, z)); return np.max([b(-15, 15, -12, 35), b(-3, 3, -56, -8, 3), b(-40, -20, -10, 32), b(-70, 60, -54, -46, 3), b(12, 47, 11, 17, 3), b(-46, -40, 24, 30, 2)], 0)
# ---------------------------------------------------------------- the road, from the foot of the mountain to the plateau: (x, height, z)
def _road():
    """Five long legs with wide bends, eleven hundred metres and a hundred metres up."""
    P = [(318, -112.5, 31), (300, -111.5, 27), (282, -110.5, 22), (264, -109, 16)]; w, e = 250., 88.
    for i in range(5):  # from the lowest leg to the highest
        z, y = -4 - 27 * i, -107 + 20.6 * i; a, b = (w, e) if i % 2 == 0 else (e, w)
        for t in (0, .2, .4, .6, .8, 1): P.append((a + (b - a) * t, y + 17.2 * t, z + 2.8 * np.sin(t * 6.8 + i * 1.7) * (0 < t < 1)))
        if i < 4:
            s_ = 1 if b > a else -1
            for q in (-50, 0, 50): P.append((b + s_ * 13.5 * np.cos(np.radians(q)), y + 17.2 + 3.4 * (q + 90) / 180, z - 13.5 - 13.5 * np.sin(np.radians(q))))
    return P + [(74, -5.6, -110.5), (59, -4.2, -103), (49, -3.1, -91), (43.5, -2.1, -78), (39, -1.2, -65), (31, -.4, -55), (18, -.04, -50.6), (2, -.04, -50), (-14, -.04, -50), (-30, -.04, -50), (-50, -.04, -50), (-70, -.04, -50)]
def spline(P, step=2.):
    """Smooth line through points, sampled evenly. Heights change without kinks."""
    from scipy.interpolate import PchipInterpolator, CubicSpline
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 2])) ** .5)]; c = CubicSpline(d, P[:, [0, 2]]); q = c(np.linspace(0, d[-1], 9000)); l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; at_ = np.interp(d, np.linspace(0, d[-1], 9000), l); y = PchipInterpolator(at_, P[:, 1]); s = np.linspace(0, l[-1], int(l[-1] / step) + 1); return np.stack([np.interp(s, l, q[:, 0]), y(s), np.interp(s, l, q[:, 1])], 1)
FULL = spline([(470, -121.5, 60), (430, -119.6, 55), (390, -117.2, 47), (352, -114.6, 38.5)] + _road()); ROAD = FULL[int(np.argmin(np.hypot(FULL[:, 0] - 318, FULL[:, 2] - 31))):]; HALF = 3.9
from scipy.spatial import cKDTree
_tree = cKDTree(FULL[:, [0, 2]])
def road_at(x, z):
    """Distance to the middle of the road, its height there, and which way along it."""
    q = np.stack([np.asarray(x, float).ravel(), np.asarray(z, float).ravel()], 1); d, i = _tree.query(q); i = np.clip(i, 1, len(FULL) - 2); a, b = FULL[i - 1], FULL[i + 1]; t = b - a; k = np.clip(((q[:, 0] - a[:, 0]) * t[:, 0] + (q[:, 1] - a[:, 2]) * t[:, 2]) / (t[:, 0] ** 2 + t[:, 2] ** 2), 0, 1); p = a + t * k[:, None]; return np.hypot(q[:, 0] - p[:, 0], q[:, 1] - p[:, 2]).reshape(np.shape(x)), p[:, 1].reshape(np.shape(x)), i.reshape(np.shape(x))
from scipy.interpolate import PchipInterpolator
_side = PchipInterpolator([-420, -230, -175, -150, -128, -112, -85, -58, -31, -4, 22, 44, 70, 102, 134, 165, 200, 270, 400], [6, 16, 24, 14, 0, -15, -36, -56, -77, -97, -112, -120, -106, -72, -32, -5, 9, 14, 4])
def valley(x, z):
    """The gorge: the side with the road, the stream bed, and the mountain across."""
    u = x - 60; y = _side(np.clip(z + 7 * value(x / 74, 0 * z, 35) * sm(20, 60, np.abs(z + 58) - 50), -420, 400)) - .045 * u + 20 * np.exp(-((u - 130) / 80) ** 2) * (sm(-122, -165, z) + sm(130, 175, z)); k = sm(-150, -120, z) * sm(150, 110, z)
    y = y + k * (5.5 * value(x / 15, z / 70, 32) + 2.6 * value(x / 6.5, z / 24, 33)) + 1.3 * value(x / 8, z / 8, 34) + (1 - k) * 8 * value(x / 30, z / 44, 38); return y + (-237 + 3 * value(x / 50, z / 50, 34) - y) * sm(330, 575, x + 14 * value(z / 40, 0 * z, 39))
# level ground beside the road: where the climb begins, an old quarry near the top, and the booth of his security
PADS = [(275, 5.5, -109.75, 9.5), (206, -127, -19.95, 11.5), (104, -119.6, -9.15, 4.4)]
# the village where everybody stops before the climb: terraces on both sides of the road, as x, z, height, radius and how far they take to give way
TERRACES = [(268.0, 6.2, -109.35, 5.4, 5), (299, 7.5, -111.6, 11.5, 13), (284.5, 39.5, -110.95, 9.5, 14), (296.5, 42.5, -111.4, 9.5, 14), (308, 45.5, -112.0, 8.5, 14)]
# what stands there: kind, x, z, turn
VILLAGE = [('bar', 284.0, 37.6, 164.5), ('shop', 295.4, 40.6, 164.5), ('home', 305.6, 43.6, 164.5), ('workshop', 294.6, 13.2, -15.5), ('home2', 304.6, 13.6, -15.5)]
SITES = PADS + [t[:4] for t in TERRACES]
def lane(x): i = int(np.argmin(np.abs(ROAD[:, 0] - x) + 99 * ((ROAD[:, 2] > -98) | (ROAD[:, 0] < 72)))); return ROAD[i]
# the ways of those who walk: the gorge of the smugglers behind the mountain, the path of the goats from the leg below, and a ledge under the wall of the road
GORGE = spline([(199, -19.7, -130), (188, -18.4, -136), (173, -16.3, -141), (157, -14.0, -142), (143, -12.2, -139), (128, -10.0, -137.5), (112, -7.6, -140), (97, -5.2, -142), (82, -3.0, -138), (69, -1.4, -130), (57, -.6, -121), (47, -.3, -114), (38, -.1, -107.5), (27, 0, -101)], 1.5)
LEDGE = spline([(150, lane(150)[1] - 2.2, lane(150)[2] + 8.4), (140, lane(140)[1] - 1.75, lane(140)[2] + 7.6), (124, lane(124)[1] - 1.75, lane(124)[2] + 7.4), (108, lane(108)[1] - 1.75, lane(108)[2] + 7.4), (92, lane(92)[1] - 1.6, lane(92)[2] + 7.4), (82, lane(82)[1] - .9, lane(82)[2] + 6.8), (74, lane(74)[1] - .15, lane(74)[2] + 4.6)], 1.5)
GOATS = spline([(202, -33.1, -89.4), (190, -31.2, -93.2), (176, -26.6, -97.2), (163, -21.6, -100.8), (150, lane(150)[1] - 2.2, lane(150)[2] + 8.4)], 1.5)
CAVE = (143, -139.4, -12.2, 6.2)  # the gorge opens here, and here they keep their things
PATHS = [(GORGE, 1.9, 2.6), (GOATS, 1.1, 1.9), (LEDGE, 1.15, .9)]
_trees = [cKDTree(p[:, [0, 2]]) for p, _, _ in PATHS]
def natural(x, z):
    h = .75 * value(x / 24, z / 24, 1) + .22 * value(x / 7, z / 7, 2) + .05 * value(x / 2.1, z / 2.1, 3); h = h * (1 - flat_(x, z)) - .04; h = np.where((x > -7.5) & (x < 1.5) & (z > 26.5) & (z < 30.5), -1.25, h)
    far_ = np.maximum(np.abs(z) - 60, -66 - x); h = h + 5 * value(x / 70, z / 70, 61) * sm(20, 120, far_) * (x < 30); d = x - rim(z); w = .42 * sm(-.4, 8, d) + .58 * sm(5, 44, d); return h * (1 - w) + valley(x, z) * w + 2.0 * value(z / 4.6, x / 9, 8) * sm(0, 4, d) * sm(60, 30, d)
def walked(x, z, y):
    """Cuts the footpaths into the mountain."""
    q = np.stack([x.ravel(), z.ravel()], 1); x_, z_, py, r = CAVE; k = 1 - sm(r, r + 3.2, np.hypot(x - x_, z - z_) + .9 * value(x / 3, z / 3, 81)); y = y * (1 - k) + py * k
    for (P, half, wide), tr in zip(PATHS, _trees):
        d, i = tr.query(q); d = d.reshape(x.shape); py = P[i, 1].reshape(x.shape); k = 1 - sm(0, 1, (d - half) / (wide * (1 + .35 * value(x / 4, z / 4, 82)))); y = y * (1 - k) + py * k
    return y
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); y = natural(x, z)
    for px, pz, py, r, soft in [(*p, 6.5) for p in PADS] + TERRACES: k = 1 - sm(r, r + soft, np.hypot(x - px, z - pz)); y = y * (1 - k) + py * k
    d, ry, _ = road_at(x, z); c = np.clip(np.abs(y - ry) / 14, 0, 1); wide = (8.5 + 7.5 * c) * (1 + .28 * value(x / 9, z / 9, 72)); k = 1 - sm(0, 1, (d - 6.2) / wide); y = y * (1 - k) + (ry - .16 * sm(5.4, 4.6, d)) * k + 4 * k * (1 - k) * c * (2.0 * value(x / 4.6, z / 4.6, 71) + 1.1 * value(x / 2.2, z / 7, 73)); return walked(x, z, y)
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    """Red earth where people and cars go, watered lawn round the house, scree on the steep side of the gorge."""
    n = .5 * value(x / 4.1, z / 4.1, 7) + .35 * value(x / 1.3, z / 1.3, 8); rd = road_at(x, z)[0]; dirt = np.max([sm(3.3, 2.5, np.abs(x) + .5 * n) * (z < -9) * (z > -50), sm(7.4, 5.2, rd + .9 * n), sm(1.0, .2, np.hypot(x, z + 4) - 7.2 + .6 * n) * (z < 6), sm(1.0, .1, np.abs(x + 29) - 8.6 + n) * sm(1., .1, np.abs(z - 1) - 8.4 + n), sm(1.3, .5, np.abs(z - 14.2 - .8 * value(x / 7, 0 * x, 4)) + .5 * n) * (x > 12) * (x < 46), sm(1.1, .4, np.abs(x - rim(z) + 4.4) + .6 * n) * (z < 13) * (z > -46)], 0)
    e = 1.; s_ = np.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / 2; rock = sm(.75, 1.25, s_ + .35 * n) * (x > 34); grass = np.clip(sm(-.15, .45, n) * .85 + .25, 0, 1) * (1 - dirt); lawn = np.clip(np.minimum(sm(15.5, 14.5, np.abs(x)), np.minimum(sm(-9, -8, z), sm(36, 35, z))) * (1 - dirt), 0, 1); return np.stack([np.clip(np.maximum(dirt, rock * .9), 0, 1), np.clip(np.maximum(lawn, grass * .35) * (1 - rock), 0, 1), 0 * n], -1)

row = lambda P, s0, s1: np.column_stack([np.array(P, float).reshape(-1, 2), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
KEEP = [(0, -30, 4.6, 28), (0, 14, 17, 26), (-29, 6, 12.5, 14), (0, -50, 80, 5), (-52, -36, 11, 8.5), (30, 14.4, 17, 2.4), (-34, 27, 9.5, 9), (-28, 39, 10, 6)]
def open_(x, z, m=0.): return all((abs(x - a) > c + m) or (abs(z - b) > d + m) for a, b, c, d in KEEP) and x < float(rim(z)) - 1.6 - m and float(road_at(np.array([x]), np.array([z]))[0][0]) > 7 + m
def scatter(n, m, gap, x0=-66, x1=46, z0=-58, z1=56, f=None):
    out = []
    for _ in range(n * 30):
        if len(out) >= n: break
        x, z = R.uniform(x0, x1), R.uniform(z0, z1)
        if open_(x, z, m) and (f is None or R.random() < f(x, z)) and all((x - a) ** 2 + (z - b) ** 2 > gap ** 2 for a, b in out): out.append((x, z))
    return out
def plants():
    ac = [(-9.5, -16), (10.5, -22), (-11, -32), (12, -38), (19.5, -4), (21, 24), (-18, 20.5), (-17.5, -4), (30, 6.5), (33, 22.5), (18, 38.5), (-16, 40)] + scatter(46, 1.2, 6.5)
    A = np.array(ac); near = lambda x, z: float(np.min(np.hypot(A[:, 0] - x, A[:, 1] - z)) < 3.2)
    bush = scatter(120, .3, 1.6, f=lambda x, z: .35 + .65 * (value(x / 11, z / 11, 21) > 0)); beds = [(x + R.uniform(-.3, .3), 7.0 + R.uniform(-.2, .2)) for x in np.arange(-11.5, 12, .8) if abs(x) > 1.9] + [(x, 34.6 + R.uniform(-.3, .3)) for x in np.arange(-13, 14, .9)]; grass = scatter(4600, -.6, .26, f=lambda x, z: .30 + .70 * (value(x / 6, z / 6, 22) > -.2)); edge = [(float(rim(z)) + R.uniform(-1.6, .4), z) for z in R.uniform(-56, 54, 160)]
    # the sides of the gorge: thorn and dry grass wherever something can hold on, and a green line along the stream
    X, Z = R.uniform(47, 318, 17000), R.uniform(-162, 57, 17000); d = road_at(X, Z)[0]; e = 1.2; st = np.hypot(ground(X + e, Z) - ground(X - e, Z), ground(X, Z + e) - ground(X, Z - e)) / (2 * e); q = value(X / 13, Z / 13, 23) + .5 * value(X / 5, Z / 5, 24); wild = (X > rim(Z) + 3) & (d > 5.6) & (np.min([np.hypot(X - a, Z - b) - c for a, b, _, c in PADS], 0) > -1) & (np.min([np.hypot(X - a, Z - b) - r_ - .5 for a, b, _, r_ in SITES], 0) > 0); G = np.stack([X, Z], 1); wild &= (np.min([t.query(G)[0] - h for (_, h, _), t in zip(PATHS, _trees)], 0) > .9) & (np.hypot(X - CAVE[0], Z - CAVE[1]) > CAVE[3] + .6) & ~((np.abs(X - 212.8) < 3.6) & (np.abs(Z + 132.6) < 3.0))
    screen = np.array([(196.6, -125.2), (195.4, -132.4), (199.6, -133.6), (55.0, -117.4), (52.6, -121.6), (48.4, -109.6), (203.0, -92.0), (198.6, -91.9), (201.6, -87.4)])  # what hides the beginnings of the footpaths
    tuft = G[wild & (st < 1.5) & (q > -.35)][:6200]; low = G[wild & (st < 1.3) & (q > .22) & (d > 8)]; tree_ = G[wild & (st < .95) & (q > .30) & (d > 11)]; keep = [tree_[0]]
    for t in tree_[1:]:
        if len(keep) < 90 and min((t[0] - k[0]) ** 2 + (t[1] - k[1]) ** 2 for k in keep) > 42 and min(np.hypot(t[0] - h[1], t[1] - h[2]) for h in VILLAGE) > 7: keep.append(t)
    town = [(290.0, 46.1), (278.1, 43.2), (301.8, 49.8), (312.6, 50.4), (287.4, 9.9), (299.4, 5.4), (310.6, 7.4), (276.6, 33.6)]
    return dict(acacia=np.concatenate([row(ac, .72, 1.28), row(np.array(keep), .5, 1.0), row(town, .75, 1.05)]), arbusto=np.concatenate([row(bush[:70], .45, 1.05), row(low[:520], .5, 1.35), row(screen, 1.0, 1.4)]), folha=row(beds[::2], .4, .62), feto=row(beds[1::2], .5, .7), alto=row([(-45, -16), (-47, -8), (-45.5, 2), (-47, 10), (-45, 18), (-47.5, 38), (-44, 45), (-30, 49), (-10, 50.5), (8, 51.5), (24, 50)], .5, .72), capim=np.concatenate([row(grass + edge, .45, 1.1), row(tuft, .5, 1.35)]), moita=np.concatenate([row(bush[70:], .5, 1.1), row(low[520:900], .6, 1.3)]))
FLORA = plants()
for k_, a_ in FLORA.items():  # nothing grows on the pad, in the paved square or where cars are filled up
    a_ = np.asarray(a_); FLORA[k_] = a_[(np.hypot(a_[:, 0] - villa.PAD[0], a_[:, 1] - villa.PAD[1]) > 7.0) & ~((np.abs(a_[:, 0]) < 9.8) & (a_[:, 1] > -11) & (a_[:, 1] < 6.2)) & (np.hypot(a_[:, 0] - 268.0, a_[:, 1] - 6.2) > 5.2)]

def house():
    """The rooms: hall, living room and kitchen in front, study, bedroom and bath behind, terrace and pool to the north."""
    H = 3.; K.H = H; W = 'stucco'; w = dict(m=W, foot='white')
    [room('stone', None, *q) for q in ((-14, 14, 24, 26.6), (-14, 14, 31, 34), (-14, -7.72, 26.6, 31), (1.72, 14, 26.6, 31), (-14, -12, 7, 24), (12, 14, 7, 24), (-12, 12, 6.2, 8))]
    # house
    room('lajes', W, -2.5, 2.5, 8, 13); room('lajes', None, 2.5, 12, 8, 17); [(box(W, ((a + b) / 2, H + .05, (c + d) / 2), ((b - a) / 2, .05, (d - c) / 2), skip='unpbf')) for a, b, c, d in ((2.5, 6.2, 8, 17), (6.2, 11.3, 8, 15.38), (11.3, 12, 8, 17), (6.2, 11.3, 16.66, 17))]; room('lajes', W, -12, -2.5, 8, 15); room('parquet', W, -1.2, 1.2, 13, 24); room('stone', W, 1.2, 2.5, 13, 17); room('parquet', W, 1.2, 12, 17, 24); room('parquet', W, -12, -4.5, 15, 24); room('marble', W, -4.5, -1.2, 15, 19.5); room('parquet', W, -4.5, -1.2, 19.5, 24); room('marble', W, -2.5, -1.2, 13, 15)
    S = [(-10.8, -7.5, .35, 2.6), (-6.7, -3.9, .35, 2.6), (-1.0, 1.0, 0, 2.4), (4.0, 7.0, .1, 2.6), (8.0, 11.0, .1, 2.6)]; wall('x', 8, -12, 12, S, **w)
    N = [(-9.6, -7.0, 0, 2.5), (-.95, .95, 0, 2.5), (6.6, 9.4, 0, 2.5)]; wall('x', 24, -12, 12, N, **w)
    wall('z', -12, 7.9, 24.1, [(11.8, 12.8, 0, 2.1), (17.5, 20.5, .8, 2.4)], **w); wall('z', 12, 7.9, 24.1, [(9.4, 12.4, .5, 2.5), (13.4, 16.0, .5, 2.5), (18.4, 21.4, .7, 2.4)], **w)
    wall('z', 2.5, 8.1, 16.9, [(9.4, 12.0, 0, 2.4)], **w); wall('z', -2.5, 8.1, 14.9, [(9.6, 10.8, 0, 2.2)], **w); wall('x', 13, -2.4, 2.4, [(-1.05, 1.05, 0, 2.4)], **w)
    wall('z', 1.2, 13.1, 23.9, [(14.0, 15.0, 0, 2.1), (19.0, 20.0, 0, 2.1)], **w); wall('z', -1.2, 13.1, 23.9, [(16.4, 17.4, 0, 2.1), (21.0, 22.0, 0, 2.1)], **w); wall('x', 17, 1.3, 11.9, **w); wall('x', 15, -11.9, -1.3, **w)
    wall('z', -4.5, 15.1, 23.9, [(17.6, 18.6, 0, 2.1), (21.4, 22.4, 0, 2.1)], **w); wall('x', 19.5, -4.4, -1.3, **w)
    for a, b, y0, y1 in S:
        if y0: window('x', 8, a, b, y0, y1, -1, 'black', 'stone', False)
    for a, b, y0, y1 in N: frame('x', 24, a, b, y1, 'black')
    for a, b, y0, y1 in ((9.4, 12.4, .5, 2.5), (13.4, 16.0, .5, 2.5), (18.4, 21.4, .7, 2.4)): window('z', 12, a, b, y0, y1, 1, 'black', 'stone', False)
    window('z', -12, 17.5, 20.5, .8, 2.4, -1, 'black', 'stone', False); frame('z', -12, 11.8, 12.8, 2.1, 'black'); frame('x', 8, -1, 1, 2.4, 'black'); frame('z', 2.5, 9.4, 12, 2.4, 'white'); frame('z', -2.5, 9.6, 10.8, 2.2, 'white'); frame('x', 13, -1.05, 1.05, 2.4, 'white')
    for z in (14, 19): frame('z', 1.2, z, z + 1, 2.1, 'white')
    for z in (16.4, 21): frame('z', -1.2, z, z + 1, 2.1, 'white')
    for z in (17.6, 21.4): frame('z', -4.5, z, z + 1, 2.1, 'white')
    # living room
    seat(7.4, 10.2, 0, 'cream', 1.25); seat(5.0, 12.2, 90, 'cream', .85); seat(9.8, 12.4, -90, 'cream', .85); box('rug', (7.4, .006, 12.2), (2.0, .006, 1.5), solid=False); box('walnut', (7.4, .36, 12.2), (.65, .025, .38)); [box('black', (7.4 + a * .55, .17, 12.2 + b * .3), (.02, .17, .02), solid=False) for a in (-1, 1) for b in (-1, 1)]
    for x, z, c in ((6.8, 10.05, 'rug'), (8.1, 10.05, 'navy'), (4.8, 11.7, 'navy')): box('fabric' if c == 'navy' else c, (x, .64, z), (.18, .16, .06), rs.uniform(-15, 15), solid=False)
    villa.stairs(); bookcase(4.0, 16.72, 180)
    box('dark', (2.70, 1.35, 14.5), (.10, 1.35, 1.9)); box('screen', (2.806, 1.75, 14.5), (.004, .52, .95), solid=False); box('black', (2.806, .48, 14.5), (.006, .16, 1.5), solid=False); box('ember', (2.814, .40, 14.5), (.004, .035, 1.35), solid=False); box('luz_', (2.72, 2.72, 14.5), (.05, .010, 1.85), solid=False)
    box('black', (11.2, .62, 13.0), (.32, .62, .75)); box('black', (10.75, .72, 13.0), (.16, .02, .70), solid=False); [box('white', (10.70, .742, 12.36 + i * .0915), (.10, .006, .042), solid=False) for i in range(15)]; box('walnut', (10.2, .46, 13.0), (.18, .03, .34))
    box('walnut', (3.0, .45, 9.0 - .35), (.35, .45, .22)); box('dark', (3.0, .95, 8.65), (.24, .05, .18), solid=False); tube('black', (3.0, 1.0, 8.65), (3.0, 1.008, 8.65), .14, 18, True)
    for x, z in ((11.3, 8.6), (2.95, 12.6), (11.4, 16.3)): pot(x, z, 1.25)
    for x, z in ((5.0, 9.2), (9.8, 14.6)): tube('brass', (x, 0, z), (x, 1.45, z), .012, 6); cone('cream', (x, 1.45, z), (x, 1.75, z), .20, .13, 14); tube('lampw', (x, 1.52, z), (x, 1.60, z), .04, 8, True); box('black', (x, .012, z), (.13, .012, .13), solid=False)
    villa.strip(5.6, 11.6, .03, 2.6, H - .006); villa.strip(9.4, 11.6, .03, 2.6, H - .006); villa.strip(-9.9, 11.0, .03, 2.2, H - .006); villa.strip(-9.0, 14.20, 2.4, .02, 1.48); villa.strip(-3.3, 11.0, .03, 2.2, H - .006); [villa.strip(q, 10.5, .03, 2.0, H - .006) for q in (-1.6, 1.6)]; [villa.strip(0, z, .30, .03, H - .006) for z in (14.0, 16.2, 18.4, 20.6, 22.8)]; villa.strip(6.8, 19.0, 3.6, .03, H - .006); villa.strip(6.8, 22.4, 3.6, .03, H - .006); villa.strip(-8.3, 19.0, 2.6, .03, H - .006)
    # kitchen
    box('white', (-9.0, .44, 14.62), (2.6, .44, .30)); box('marble', (-9.0, .90, 14.60), (2.62, .02, .33)); box('white', (-9.6, 1.85, 14.76), (1.9, .36, .17)); box('steel', (-6.05, 1.0, 14.60), (.36, 1.0, .33)); box('dark', (-6.05, 1.2, 14.265), (.34, .003, .003), solid=False); box('black', (-8.0, .924, 14.60), (.30, .004, .24), solid=False); box('steel', (-10.2, .923, 14.60), (.32, .004, .22), solid=False); tube('steel', (-10.2, .92, 14.82), (-10.2, 1.22, 14.82), .013, 8); tube('steel', (-10.2, 1.22, 14.82), (-10.2, 1.22, 14.62), .011, 8, True)
    [box('dark', (-11.4 + i * .6, .46, 14.318), (.003, .38, .002), solid=False) for i in range(9)]; box('laca_', (-7.4, .45, 11.6), (1.3, .45, .45)); box('luz_', (-7.4, .05, 11.145), (1.25, .012, .004), solid=False); box('marble', (-7.4, .92, 11.6), (1.5, .025, .58)); [box('marble', (-7.4 + q * 1.48, .46, 11.6), (.025, .46, .58), solid=False) for q in (-1, 1)]; [(tube('steel', (-8.4 + i * .7, 0, 10.7), (-8.4 + i * .7, .66, 10.7), .02, 8), tube('walnut', (-8.4 + i * .7, .66, 10.7), (-8.4 + i * .7, .70, 10.7), .17, 14, True), solid(-8.4 + i * .7, .35, 10.7, .14, .35, .14, 'wood')) for i in range(4)]
    box('steel', (-11.0, 1.10, 14.66), (.17, .18, .16)); box('black', (-11.0, 1.06, 14.49), (.12, .06, .02), solid=False)
    box('walnut', (-4.6, .74, 12.9), (.55, .02, 1.0)); [box('walnut', (-4.6 + a * .48, .36, 12.9 + b * .9), (.03, .36, .03), solid=False) for a in (-1, 1) for b in (-1, 1)]
    for x, z, r in ((-5.5, 12.4, 90), (-5.5, 13.4, 90), (-3.7, 12.4, -90), (-3.7, 13.4, -90)): box('walnut', (x, .45, z), (.21, .02, .21), r); a = np.radians(r); box('walnut', (x - .20 * np.sin(a), .72, z - .20 * np.cos(a)), (.20, .26, .015), r); [box('walnut', (x + i * .17, .22, z + j * .17), (.015, .22, .015), solid=False) for i in (-1, 1) for j in (-1, 1)]
    for x, z, r, h in ((-7.9, 11.5, .07, .10), (-6.9, 11.75, .045, .20), (-4.6, 12.9, .09, .12)): tube('stucco' if r > .06 else 'cgreen', (x, .945 if x < -6 else .76, z), (x, (.945 if x < -6 else .76) + h, z), r, 14, True)
    pot(-11.3, 9.0, 1.2); picture(-2.62, 1.6, 13.2, .5, .5, -90, ['rug', 'brass', 'navy', 'cream'])
    # hall
    box('walnut', (-2.12, .42, 11.9), (.22, .42, .6)); tube('stucco', (-2.12, .84, 11.9), (-2.12, 1.2, 11.9), .07, 12, True); picture(-2.38, 1.75, 11.9, .42, .55, 90, ['navy', 'cream', 'brass']); picture(2.38, 1.7, 8.75, .3, .4, -90, ['rug', 'dark', 'cream']); pot(2.0, 12.5, 1.3); pot(-1.9, 8.7, 1.3); box('rug', (0, .006, 10.6), (.8, .006, 1.7), solid=False); box('rug', (0, .006, 18.6), (.6, .006, 4.6), solid=False)
    [picture(1.08, 1.6, z, .3, .4, -90, ['navy', 'rug', 'brass', 'cream', 'dark']) for z in (16.6, 17.8, 21.6)]; [picture(-1.08, 1.6, z, .3, .4, 90, ['navy', 'rug', 'brass', 'cream', 'dark']) for z in (14.8, 18.8, 20.0)]
    # store with the breakers
    box('metal', (2.33, 1.45, 14.6), (.07, .42, .32)); box('dark', (2.256, 1.50, 14.6), (.005, .34, .27), solid=False); box('red', (2.23, 1.12, 14.6), (.03, .05, .022), solid=False); [box('paper', (2.248, 1.40 + j * .22, 14.38 + i * .073), (.006, .045, .028), solid=False) for i in range(7) for j in range(2)]; [box('wood', (1.85, y, 16.6), (.52, .015, .26)) for y in (.5, 1.1, 1.7)]
    for x, y, r, h, m in ((1.5, .515, .06, .2, 'white'), (1.7, .515, .05, .26, 'cblue'), (1.95, .515, .07, .18, 'cgreen'), (1.6, 1.115, .055, .22, 'red'), (2.05, 1.115, .06, .16, 'white')): tube(m, (x, y, 16.5), (x, y + h, 16.5), r, 12, True)
    # study
    desk(8.6, 20.6, 90, False); box('walnut', (8.6, .80, 20.6), (.42, .03, .95)); seat(9.75, 20.6, -90, 'fabric', .5); seat(6.6, 21.6, 60, 'fabric', .5); seat(6.6, 19.6, 120, 'fabric', .5); box('rug', (7.6, .006, 20.6), (1.9, .006, 1.6), solid=False)
    for x in (3.2, 5.1, 9.6): bookcase(x, 17.28, 0)
    box('steel', (11.55, .45, 23.3), (.35, .45, .4)); tube('brass', (11.19, .55, 23.15), (11.13, .55, 23.15), .05, 10, True); tube('brass', (4.2, .0, 23.0), (4.2, .7, 23.0), .03, 8); tube('navy', (4.2, .70, 23.0), (4.2, .74, 23.0), .05, 10, True); cone('navy', (4.2, .72, 23.0), (4.2, .92, 23.0), .13, .21, 16); cone('navy', (4.2, .92, 23.0), (4.2, 1.12, 23.0), .21, .13, 16); solid(4.2, .5, 23.0, .2, .5, .2, 'wood')
    picture(11.86, 1.7, 22.6, .4, .5, -90, ['rug', 'brass', 'dark']); tube('brass', (8.75, .83, 21.3), (8.75, 1.15, 21.3), .010, 6); cone('cgreen', (8.75, 1.15, 21.3), (8.75, 1.25, 21.3), .13, .05, 12); tube('lampw', (8.75, 1.155, 21.3), (8.75, 1.165, 21.3), .07, 10, True); box('black', (8.55, .985, 20.4), (.16, .14, .012), 100, solid=False); box('black', (2.0, .45, 22.6), (.35, .45, .5)); [tube(m, (1.9 + i * .1, .9, 22.4 + j * .2), (1.9 + i * .1, .9 + h, 22.4 + j * .2), .035, 10, True) for i, j, h, m in ((0, 0, .26, 'cgreen'), (1, 1, .22, 'brass'), (0, 2, .28, 'red'))]
    # bedroom, bath, wardrobe
    box('walnut', (-9.6, .20, 21.4), (1.0, .20, 1.1)); box('cream', (-9.6, .48, 21.4), (.95, .12, 1.05)); box('white', (-9.35, .62, 21.4), (.7, .03, 1.06), solid=False); [box('white', (-10.35, .66, 21.4 + s), (.2, .07, .36), solid=False) for s in (-.5, .5)]; box('walnut', (-10.66, .6, 21.4), (.05, .6, 1.25)); [box('walnut', (-10.4, .25, 21.4 + s), (.22, .25, .22)) for s in (-1.5, 1.5)]; [tube('lampw', (-10.4, .62, 21.4 + s), (-10.4, .70, 21.4 + s), .045, 10, True) for s in (-1.5, 1.5)]; [cone('cream', (-10.4, .58, 21.4 + s), (-10.4, .80, 21.4 + s), .16, .11, 12) for s in (-1.5, 1.5)]
    box('white', (-8.2, 1.1, 15.42), (1.6, 1.1, .30)); [box('dark', (-9.2 + i * .8, 1.1, 15.725), (.003, 1.05, .003), solid=False) for i in range(3)]; pot(-5.1, 23.4, 1.2); seat(-5.6, 16.4, -30, 'cream', .5); picture(-4.62, 1.6, 20.1, .45, .45, -90, ['navy', 'cream', 'brass'])
    box('white', (-3.75, .28, 16.0), (.75, .28, .75)); box('marble', (-3.75, .545, 16.0), (.62, .004, .60), solid=False); box('white', (-2.5, .42, 19.15), (.8, .42, .24)); box('marble', (-2.5, .86, 19.13), (.84, .02, .27)); box('steel', (-2.5, 1.6, 19.38), (.7, .4, .008), solid=False); box('white', (-1.65, .22, 15.6), (.2, .22, .3))
    for z in (20.2, 23.3): box('white', (-2.85, 1.1, z), (1.3, 1.1, .28)) if z > 21 else box('white', (-2.85, 1.1, 19.9), (1.3, 1.1, .28))
    # terrace and pool
    box('pool', (-3, -.14, 28.8), (4.75, .02, 2.25), skip='dnpbf', solid=False); [box('white', c, q, solid=False) for c, q in (((-3, -.1, 26.65), (4.7, .1, .05)), ((-3, -.1, 30.95), (4.7, .1, .05)), ((-7.67, -.1, 28.8), (.05, .1, 2.2)), ((1.67, -.1, 28.8), (.05, .1, 2.2)))]; [box('stone', c, s) for c, s in (((-3, .05, 26.6), (4.85, .06, .12)), ((-3, .05, 31.0), (4.85, .06, .12)), ((-7.72, .05, 28.8), (.12, .06, 2.1)), ((1.72, .05, 28.8), (.12, .06, 2.1)))]; solid(-3, .5, 28.8, 4.6, .6, 2.05, 'edge')
    for x, r in ((-6.5, 0), (-4.8, 4), (-3.1, -3)): box('cream', (x, .30, 25.35), (.32, .04, .75), r); box('walnut', (x, .22, 25.35), (.34, .04, .8), r, solid=False); [box('walnut', (x + a * .3, .1, 25.35 + b * .7), (.025, .1, .025), solid=False) for a in (-1, 1) for b in (-1, 1)]
    seat(9.4, 27.2, 0, 'cream', 1.25); seat(11.7, 29.3, -90, 'cream', .85); box('walnut', (9.4, .30, 29.0), (.6, .03, .45)); [pot(x, z, 1.5) for x, z in ((4.6, 32.3), (12.9, 32.4), (-12.9, 32.4), (12.9, 25.0))]; box('walnut', (4.4, .52, 25.2), (.9, .52, .3)); box('marble', (4.4, 1.05, 25.2), (.95, .02, .36))
    # ceiling lights
    for x, z in ((-7.4, 11.6), (-4.6, 12.9)): tube('dark', (x, H, z), (x, 2.05, z), .008, 5); cone('black', (x, 1.88, z), (x, 2.06, z), .22, .04, 14); tube('lampw', (x, 1.895, z), (x, 1.905, z), .15, 12, True)
    for x, z in ((0, 9.6), (0, 11.6), (0, 14.6), (0, 17.6), (0, 20.6), (-2.9, 17.2), (-2.9, 21.7), (1.85, 15), (-7.4, 17.6), (4.0, 20.6)): tube('lampw', (x, H - .012, z), (x, H - .004, z), .09, 12, True); tube('white', (x, H - .014, z), (x, H, z), .11, 12)
    # doors that open
    box('walnut', (.75, 1.17, 8), (.25, 1.17, .03)); leaf(-1.0, 8, 0, 1.5, 2.34, 'madeira', 1, name='entrada'); leaf(-12, 11.8, -90, 1.0, 2.05, 'branca', -1, name='cozinha'); leaf(1.2, 14, -90, 1.0, 2.05, 'branca', 1, name='arrumo'); leaf(1.2, 19, -90, 1.0, 2.05, 'madeira', 1, name='escritorio'); leaf(-1.2, 16.4, -90, 1.0, 2.05, 'branca', -1, name='banho'); leaf(-1.2, 21, -90, 1.0, 2.05, 'branca', -1, name='roupeiro'); leaf(-4.5, 17.6, -90, 1.0, 2.05, 'branca', -1, name='quarto1'); leaf(-4.5, 21.4, -90, 1.0, 2.05, 'branca', -1, name='quarto2')
    leaf(-.95, 24, 0, 1.0, 2.44, 'vidro', 1, name='terraco'); box('black', (.98, 1.22, 24), (.03, 1.22, .04), solid=False); box('glassy', (.52, 1.22, 24), (.44, 1.20, .012)); leaf(6.6, 24, 0, 1.3, 2.44, 'vidro', 1, name='escritorio_terraco'); box('glassy', (8.65, 1.22, 24), (.74, 1.20, .012)); leaf(-9.6, 24, 0, 1.3, 2.44, 'vidro', 1, name='quarto_terraco'); box('glassy', (-7.6, 1.22, 24), (.60, 1.20, .012)); [box('black', (x, 1.22, 24), (.03, 1.22, .04), solid=False) for x in (7.92, -8.28)]
    # upper room and roof edge, to be seen from below
    [box(W, c, h, solid=False) for c, h in (((0, 3.16, 24.14), (12.3, .15, .10)), ((-12.16, 3.16, 16), (.10, .15, 8.3)), ((12.16, 3.16, 16), (.10, .15, 8.3)), ((-9.3, 3.16, 7.86), (2.9, .15, .10)))]; villa.upper()
    # porch
    [box('dark', (x, 1.42, 5.75), (.07, 1.42, .07)) for x in (-6.3, 11.75)]; box('stone', (0, .02, 5.9), (3.0, .05, 1.4), solid=False); [pot(x, 5.0, 1.6) for x in (-3.4, 3.4)]
    # what the architect added: stone at the corners, laths of wood beside the door, a roof of beams over the terrace, light under the eaves, panels for the sun
    with at(0, 0, 8, 180): [B.ripado(a, b, .05, 2.95, 'walnut', .10) for a, b in ((-3.75, -1.25), (1.25, 3.75))]
    for x in (-11.45, 11.6): box('pedra_', (x, 1.6, 7.84), (.55 if x < 0 else .5, 1.66, .06), solid=False)
    for x, za, zb in ((-12.16, 14.0, 17.2), (12.16, 16.3, 18.1)): box('pedra_', (x, 1.6, (za + zb) / 2), (.05, 1.66, (zb - za) / 2), solid=False)
    [box('walnut', (4.2 + i * .62, 2.86, 26.1), (.045, .10, 1.95), solid=False) for i in range(15)]; [box('dark', (8.55, 2.72, z), (4.75, .06, .05), solid=False) for z in (24.5, 27.7)]; [tube('dark', (x, 0, 27.7), (x, 2.7, 27.7), .045, 7) for x in (3.95, 13.2)]
    # the pump of the pool, and the bare wire
    box('metal', (4.4, .45, 33.2), (.34, .45, .30)); tube('dark', (4.4, .06, 32.9), (2.2, .05, 31.4), .018, 6); tube('steel', (1.9, .0, 29.4), (1.9, .95, 29.4), .025, 8); tube('steel', (1.9, .0, 28.2), (1.9, .95, 28.2), .025, 8); tube('steel', (1.9, .95, 28.2), (1.9, .95, 29.4), .025, 8); [tube('steel', (1.9, .95, z), (1.2, .1, z), .025, 8) for z in (28.2, 29.4)]
    for x in np.arange(-13.2, 14, 1.9): villa.glass(x, .52, 34, .91, .44)
    tube('steel', (-14, 1.0, 34), (14, 1.0, 34), .022, 8); box('whitewood', (-4.0, .012, 32.5), (9.8, .012, 1.25), solid=False); box('whitewood', (-4.9, .012, 25.35), (4.6, .012, 1.0), solid=False); [box('luz_', (-3, .0, z), (4.6, .014, .006), solid=False) for z in (26.705, 30.895)]; box('black', (9.4, .345, 29.0), (.34, .02, .10), solid=False); box('ember', (9.4, .368, 29.0), (.30, .012, .06), solid=False); [villa.strip(x, 26.1, .02, 1.8, 2.74) for x in (5.6, 8.6, 11.6)]; solid(-7.8, .5, 34, 6.2, .5, .05, 'metal'); solid(8.6, .5, 34, 5.4, .5, .05, 'metal')

def garden():
    """Gate, drive and fountain; garage, the house of the staff, kitchen garden, the owner's viewpoint over the drop."""
    # wall and gate
    st = dict(m='pedra_', h=1.7, foot=None, t=.22); [wall('x', -44, a, b, **st) for a, b in ((-42, -2.7), (2.7, 38.4))]; wall('z', -42, -44, 24.4, **st); wall('z', -42, 27.4, 50, **st); wall('x', 50, -42, 45.5, **st); villa.gate()
    with at(5.6, 0, -40.6, 0): k = dict(m='stucco', h=2.6, foot=None, t=.08); wall('x', -1.5, -1.4, 1.4, [(-.9, .9, 1.0, 2.0)], **k); wall('x', 1.5, -1.4, 1.4, **k); wall('z', -1.4, -1.4, 1.4, [(-.2, .8, 0, 2.06)], **k); wall('z', 1.4, -1.4, 1.4, [(-.7, .7, 1.0, 2.0)], **k); box('white', (0, 2.72, 0), (2.0, .09, 2.1)); box('luz_', (0, 2.64, -2.105), (1.9, .010, .005), solid=False); box('walnut', (0, .95, -1.15), (1.1, .02, .26)); chair(0, -.3, 180); tube('lampw', (0, 2.5, 0), (0, 2.58, 0), .08, 10, True); leaf(-1.4, -.2, -90, 1.0, 2.04, 'madeira', -1, name='guarita'); room('floor', None, -1.4, 1.4, -1.5, 1.5, y=.02)
    # paved square with its water
    villa.square(); villa.pad(g(*villa.PAD)); prop('jipe', 5.6, 0, -.6, 64); solid(5.6, .9, -.6, .92, .9, 2.42, 'metal', np.radians(64))
    # garage, open in front
    with at(-29, 0, -4.4, 0):
        k = dict(m='stucco', h=3.0, foot=None, t=.12); wall('x', -3.2, -7, 7, [(-5, -3, 1.6, 2.4), (3, 5, 1.6, 2.4)], **k); wall('z', -7, -3.2, 3.2, **k); wall('z', 7, -3.2, 3.2, [(-1.4, -.3, 0, 2.08)], **k); [box('stucco', (x, 1.5, 3.1), (.18, 1.5, .18)) for x in (-7, -2.4, 2.4, 7)]; box('stucco', (0, 2.8, 3.1), (7, .22, .14), solid=False); box('white', (0, 3.12, 0), (7.5, .10, 3.9)); box('luz_', (0, 3.04, 3.905), (7.3, .012, .005), solid=False); [villa.strip(x, 0, .05, 2.2, 2.96) for x in (-4.6, 0, 4.6)]; B.ripado(-7.1, 7.1, 2.62, 3.0, 'walnut', 3.26) if 0 else None; room('concrete', None, -7, 7, -3.2, 3.2, y=.02); leaf(7, -1.4, -90, 1.1, 2.05, 'ferro', 1, name='garagem'); prop('jipe', -4.6, .02, -.2, 4); solid(-4.6, .9, -.2, .92, .9, 2.42, 'metal', np.radians(4)); box('metal', (5.4, .45, -2.7), (1.3, .45, .36)); box('timber', (5.4, .92, -2.7), (1.35, .025, .4), solid=False); [box(m, (u, 1.02, -2.7), h, r_, solid=False) for u, m, h, r_ in ((4.6, 'red', (.22, .09, .12), 12), (5.6, 'dark', (.10, .06, .16), -20), (6.2, 'steel', (.03, .02, .16), 35))]; prop('jerrican', 6.4, .02, -1.9, 30); prop('tambor', .6, .02, -2.6); rod(.6, .44, -2.6, .29, .44, 'metal'); [box('walnut', (-.4 + i * .25, 1.7, -3.05), (.03, .22, .02), solid=False) for i in range(5)]; lamp(0, 0, True, 'x', H=3.0); [tube('black', (2.0 + i * .02, .10 + i * .2, -2.7), (2.0 + i * .02, .28 + i * .2, -2.7), .34, 16, True) for i in range(3)]; rod(2.0, .4, -2.7, .34, .4, 'metal')
    prop('jipe', -22.6, 0, 6.8, 96); solid(-22.6, .9, 6.8, 2.42, .9, .92, 'metal')
    # where the staff live, their washing and the kitchen garden
    with at(-34, 0, 27, 0):
        hut(5.0, 3.2, 2.6, gaps_s=[(-1.0, .1, 0, 2.08), (2.0, 3.2, 1.0, 1.9)], gaps_w=[(-1.8, -.7, 0, 2.08)], gaps_n=[(-3, -1.8, 1.0, 1.9)], m='caiado', rise=1.2, floor='floor', top='telha'); leaf(-1.0, -3.2, 0, 1.1, 2.03, 'tabua', 1, name='pessoal'); leaf(5.0, -1.8, -90, 1.1, 2.03, 'tabua', 1, name='pessoal_lado'); window_('x', -3.2, 2.0, 3.2, 1.0, 1.9, -1); window_('x', 3.2, -3, -1.8, 1.0, 1.9, 1); [box('walnut', (-4.0, .22, z), (.85, .05, .42), solid=False) for z in (-2.2, 2.3)]; [solid(-4.0, .3, z, .85, .3, .42, 'wood') for z in (-2.2, 2.3)]; [box(m, (-4.0, .34, z), (.83, .07, .40), solid=False) for z, m in ((-2.2, 'cushion'), (2.3, 'rug'))]; table(1.6, .8, 0, .7, .42); [bench(1.6, z, 0, .7) for z in (.05, 1.55)]; box('oldwood', (4.6, .9, 2.4), (.28, .9, .6)); K.bulb(0, 2.2, 0)
    for x, z in ((-28.2, 33.6), (-22.0, 33.9)): tube('bark', (x, 0, z), (x, 2.0, z), .05, 7); rod(x, 1, z, .07, 1, 'wood')
    tube('cream', (-28.2, 1.9, 33.6), (-22.0, 1.9, 33.9), .008, 5); [box(m, (-27.6 + i * .85, 1.48, 33.63 + i * .04), (.30, .40, .012), 3, solid=False) for i, m in enumerate(('sky_', 'white', 'sky_', 'cushion', 'white', 'sky_', 'cream'))]
    for j in range(5): box('earth', (-28, .06, 37 + j * 1.35), (7.5, .09, .42), solid=False); [cone('leaves', (-35 + i * .78, .1, 37 + j * 1.35), (-35 + i * .78, .1 + R.uniform(.25, .5), 37 + j * 1.35), R.uniform(.16, .26), .04, 6) for i in range(19) if R.random() < .85]
    # wind pump and its tank
    with at(-39.2, 0, 41.5, 20):
        for sx in (-1, 1):
            for sz in (-1, 1): tube('steel', (sx * 1.1, 0, sz * 1.1), (sx * .12, 9.2, sz * .12), .045, 6); rod(sx * 1.05, .8, sz * 1.05, .08, .8, 'metal')
        for y in (2.4, 4.8, 7): e = 1.1 - .98 * y / 9.2; [tube('steel', (a * e, y, b * e), (c * e, y, d * e), .025, 5) for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
        for i in range(14): a = i * np.pi / 7; box('cgrey', (np.cos(a) * .78, 9.4 + np.sin(a) * .78, -.35), (.46, .13, .012), solid=False, tilt=np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]))
        box('cred', (0, 9.4, 1.3), (.012, .42, .5), solid=False); tube('steel', (0, 9.4, -.4), (0, 9.4, 1.0), .04, 6)
    tube('dirty', (-35.8, 0, 44.6), (-35.8, 1.5, 44.6), 1.5, 22, True); rod(-35.8, .7, 44.6, 1.5, .8, 'stone')
    # the owner's viewpoint: a deck over the drop. One stretch of its rail is only a rope
    with at(41.4, 0, 14, 0):
        deck(1.8, 0, 5.4, 3.3, .10); box('timber', (1.8, .05, 0), (5.4, .045, 3.3)); [tube('timber', (x, -14, z), (x - 1.0, 0, z), .13, 8) for x in (5.6, 2.6) for z in (-2.9, 0, 2.9)]
        for a, b, ax, q in ((-3.4, 7.1, 'x', -3.25), (-3.4, 7.1, 'x', 3.25), (-3.25, -1.1, 'z', 7.1), (1.1, 3.25, 'z', 7.1)):
            for u in np.linspace(a, b, max(2, int((b - a) / 1.3) + 1)): c = (u, .60, q) if ax == 'x' else (q, .60, u); box('timber', c, (.045, .52, .045), solid=False)
            m_ = (a + b) / 2; [box('timber', ((m_, y, q) if ax == 'x' else (q, y, m_)), (((b - a) / 2, .035, .045) if ax == 'x' else (.045, .035, (b - a) / 2)), solid=False) for y in (1.12, .66)]; solid(*((m_, .6, q) if ax == 'x' else (q, .6, m_)), *(((b - a) / 2, .6, .05) if ax == 'x' else (.05, .6, (b - a) / 2)), 'wood')
        tube('cream', (7.1, .95, -1.1), (7.1, .72, 0), .014, 5); tube('cream', (7.1, .72, 0), (7.1, .95, 1.1), .014, 5); solid(7.22, .5, 0, .08, .6, 1.1, 'edge'); box('walnut', (3.0, .46, 2.5), (.9, .03, .24), solid=False); [box('walnut', (3.0 + s * .7, .32, 2.5), (.05, .22, .2), solid=False) for s in (-1, 1)]; tube('brass', (5.4, .1, -2.3), (5.4, 1.35, -2.3), .035, 8); cone('brass', (5.15, 1.42, -2.3), (5.75, 1.50, -2.3), .05, .07, 10); solid(5.4, .7, -2.3, .12, .7, .12, 'metal')
    # rocks
    P = scatter(44, -.4, 2.6) + [(float(rim(z)) - R.uniform(.3, 1.8), z) for z in np.arange(-54, 54, 3.3) if not 9 < z < 19]
    for x, z in P: s = R.uniform(.35, 1.0) * (2.1 if R.random() < .16 else 1.) ; prop(['pedra', 'pedra2'][int(R.integers(2))], x, g(x, z) - .10 * s, z, R.uniform(0, 360), round(s, 2)); s > .55 and rod(x, g(x, z) + .22 * s, z, .47 * s, .34 * s, 'stone')

def road():
    """Outside: the road of the plateau, a kraal of thorn branches, a stall with honey, and somebody's bus."""
    for a in np.arange(0, 360, 9): t = np.radians(a); x, z = -53 + 8.6 * np.cos(t), -35.4 + 6.4 * np.sin(t); y = g(x, z); (a < 70 or a > 98) and (tube('bark', (x, y - .2, z), (x + R.uniform(-.2, .2), y + R.uniform(1.0, 1.5), z + R.uniform(-.2, .2)), .06, 6), tube('bark', (x - 1.0 * np.sin(t), y + .5, z + .75 * np.cos(t)), (x + 1.0 * np.sin(t), y + .62, z - .75 * np.cos(t)), .045, 6), tube('bark', (x - 1.0 * np.sin(t), y + .95, z + .75 * np.cos(t)), (x + 1.0 * np.sin(t), y + 1.02, z - .75 * np.cos(t)), .045, 6), rod(x, y + .6, z, .5, .7, 'wood'))
    for x, z, r, k in ((-55.5, -36.8, 30, 'boi'), (-51.0, -33.4, 200, 'boi2'), (-57.4, -33.2, 110, 'boi2'), (-50.2, -37.6, 320, 'boi'), (-54.2, -31.6, 250, 'boi')): prop(k, x, g(x, z), z, r, round(R.uniform(.88, 1.05), 2)); solid(x, g(x, z) + .7, z, .34, .7, .95, 'wood', np.radians(r))
    y = g(-16, -46.4)
    with at(-16, y, -46.4, 0):
        [tube('bark', (x, 0, z), (x, 2.1, z), .04, 7) for x in (-1.2, 1.2) for z in (-.7, .7)]; box('thatch', (0, 2.18, 0), (1.6, .07, 1.1), 2, solid=False); box('oldwood', (0, .62, 0), (1.1, .025, .42)); [box('oldwood', (i * .95, .3, j * .34), (.03, .3, .03), solid=False) for i in (-1, 1) for j in (-1, 1)]; [tube('cyellow' if i % 3 else 'cream', (-.9 + i * .22, .645, .1 * (-1) ** i), (-.9 + i * .22, .86, .1 * (-1) ** i), .042, 9, True) for i in range(9)]
    prop('candongueiro', -30.4, g(-30.4, -47.6), -47.7, 90); solid(-30.4, g(-30.4, -47.6) + .95, -47.7, 2.4, .95, .84, 'metal')

# ---------------------------------------------------------------- the view, and the road that climbs through it
def drop():
    def sheet(H, xs, zs, hem=()):
        """A stretch of land. Its picture is laid on from the side it faces, so nothing gets smeared down a slope."""
        X, Z = np.meshgrid(np.asarray(xs, float), np.asarray(zs, float), indexing='ij'); Y = H(X, Z)
        for side in hem: k = dict(W=(0, slice(None)), E=(-1, slice(None)), S=(slice(None), 0), N=(slice(None), -1))[side]; a = 0 if side in 'WE' else 2; [X, Y, Z][a][k] += dict(W=-3, E=3, S=-3, N=3)[side]; Y[k] -= 4
        e = 2.; n = np.stack([H(X - e, Z) - H(X + e, Z), np.full_like(X, 2 * e), H(X, Z - e) - H(X, Z + e)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); P = np.stack([X, Y, Z], -1)
        for i in range(X.shape[0] - 1):
            for j in range(X.shape[1] - 1):
                c = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)); m_ = np.mean([n[a] for a in c], 0); s = m_[1]; m = 'serra'; ax = (0, 2) if s > .72 else (0, 1) if abs(m_[2]) > abs(m_[0]) else (2, 1); quad(m, np.array([P[a] for a in c]), np.array([n[a] for a in c]), np.array([P[a][list(ax)] for a in c]) / 9)
    X1, Z0, Z1 = 321., -165., 60.; far_x = np.append(np.arange(X1, 640, 14.), 652.); mid = np.concatenate([np.arange(-330, -68, 24.), [-68.], np.arange(-56, 30, 12.), np.arange(33, X1, 6.4), [X1]])
    sheet(ground, far_x, np.concatenate([np.arange(-430, -176, 18.), np.linspace(-165, 60, 39), np.arange(74, 350, 18.)]), 'W'); sheet(ground, mid, np.concatenate([np.arange(-430, -204, 20.), np.linspace(-198, Z0, 7)]), 'N'); sheet(ground, mid, np.concatenate([np.linspace(Z1, 130, 16), np.arange(138, 400, 16.)]), 'S'); sheet(ground, np.append(np.arange(-330, -68, 24.), -68.), np.linspace(Z0, Z1, 16), 'E'); n = 0
    for _ in range(9000):
        x, z = R.uniform(-220, 330), R.uniform(-300, 240)
        if n > 620: break
        if value(x / 26, z / 26, 45) + .6 * value(x / 9, z / 9, 46) < R.uniform(-.1, .5): continue
        if (Z0 < z < Z1 and x > -70) or float(road_at(np.array([x]), np.array([z]))[0][0]) < 14: continue
        y = float(ground(x, z)); s_ = R.uniform(.7, 1.0) if R.random() < .6 else R.uniform(1.1, 2.0); o = R.uniform(-.35, .35, 4) * s_
        if s_ > 1.05: tube('walnut', (x, y - .3, z), (x + o[0], y + s_ * 1.3, z + o[1]), .08 * s_, 4)
        for dx, dz, h0, r in ((o[0], o[1], 1.0 if s_ > 1.05 else 0., 1.), (o[2], o[3], 1.15 if s_ > 1.05 else -.1, .72)): c_ = (x + dx * 1.6, y + s_ * h0, z + dz * 1.6); cone('mata_', c_, (c_[0], c_[1] + s_ * .50 * r, c_[2]), s_ * .55 * r, s_ * .92 * r, 6); cone('mata_', (c_[0], c_[1] + s_ * .50 * r, c_[2]), (c_[0], c_[1] + s_ * 1.25 * r, c_[2]), s_ * .92 * r, s_ * .28 * r, 6)
        n += 1
    # and the plain with its hills, all the way into the haze
    ang = np.radians(np.linspace(-14, 194, 104)); rad = np.array([590, 640, 700, 770, 850, 940, 1040, 1160, 1300, 1460, 1650, 1880, 2150, 2500, 3100, 4300, 6800.]); X, Z = 40 + rad[:, None] * np.sin(ang), rad[:, None] * np.cos(ang); Y = -238 + np.clip(value(X / 300, Z / 300, 51) + .6 * value(X / 120, Z / 120, 52) - .05, 0, 1.2) ** 1.2 * 105 * sm(640, 1000, rad)[:, None] * sm(2600, 1500, rad)[:, None]
    for i in range(len(rad) - 1):
        for j in range(len(ang) - 1): q = np.array([(X[a, b], Y[a, b], Z[a, b]) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]); n = np.cross(q[1] - q[0], q[3] - q[0]); n = n / np.linalg.norm(n); q = q if n[1] > 0 else q[::-1]; quad('serra', q, n if n[1] > 0 else -n, q[:, [0, 2]] / 60)
    climb(); village(); outpost()

def climb():
    """Tar, lines, parapets on the side of the drop, lamps, signs, and the stall at the foot of the mountain."""
    P = FULL; d = np.gradient(P, axis=0); flat2 = np.hypot(d[:, 0], d[:, 2])[:, None]; S = np.stack([-d[:, 2], 0 * d[:, 0], d[:, 0]], 1) / flat2; up = np.array([0, 1., 0]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    def strip(m, i, a, b, h, per=1., U=None): q = np.array([P[i] + S[i] * a, P[i] + S[i] * b, P[i + 1] + S[i + 1] * b, P[i + 1] + S[i + 1] * a]) + up * h; quad(m, q, np.cross(q[1] - q[0], q[3] - q[0]) / (np.linalg.norm(np.cross(q[1] - q[0], q[3] - q[0])) + 1e-9) * np.sign(np.cross(q[1] - q[0], q[3] - q[0])[1]), np.array([(a, L[i]), (b, L[i]), (b, L[i + 1]), (a, L[i + 1])]) / per) if np.cross(q[1] - q[0], q[3] - q[0])[1] > 0 else quad(m, q[::-1], up, np.array([(a, L[i + 1]), (b, L[i + 1]), (b, L[i]), (a, L[i])]) / per)
    side = np.stack([natural(P[:, 0] + S[:, 0] * k * 10, P[:, 2] + S[:, 2] * k * 10) for k in (-1, 1)], 1) - P[:, 1:2]; low = side < -1.3; X = P[:, 0]
    for i in range(len(P) - 1):
        strip('tar', i, -HALF, 0, .03, 5.); strip('tar', i, 0, HALF, .03, 5.)
        for e in (-3.5, 3.5): strip('white', i, e - .065, e + .065, .042)
        for sd in (-1, 1):  # the shoulder: gravel that slopes from the tar down to the ground
            q = np.array([P[i] + S[i] * sd * HALF + up * .03, P[i] + S[i] * sd * 4.5 - up * .19, P[i + 1] + S[i + 1] * sd * 4.5 - up * .19, P[i + 1] + S[i + 1] * sd * HALF + up * .03]); n = np.cross(q[1] - q[0], q[3] - q[0]); n /= np.linalg.norm(n) + 1e-9; w = np.array([(0, L[i]), (.65, L[i]), (.65, L[i + 1]), (0, L[i + 1])]) / 1.7; quad('mud', q if n[1] > 0 else q[::-1], n if n[1] > 0 else -n, w if n[1] > 0 else w[::-1])
        if i % 6 < 3: strip('cream_', i, -.06, .06, .042)
        if X[i] > 298 or X[i] < 33: continue
        for k in (0, 1):
            if not low[i, k] or min(np.hypot(P[i, 0] - a, P[i, 2] - b) - r_ for a, b, _, r_ in SITES) < 14: continue
            t = -1 if k == 0 else 1; o = 4.55 * t
            if i % 2: continue  # blocks of stone with a gap between them, whitewashed on top
            c = (P[i] + P[i + 1]) / 2 + (S[i] + S[i + 1]) / 2 * o; r = np.degrees(np.arctan2(d[i, 0], d[i, 2])); box('pedra_', c + up * .22, (.20, .42, 1.42), r, skip='d', solid=P[i, 1] > -24 and P[i, 2] < -100); box('caiado', c + up * .69, (.24, .06, 1.47), r, skip='d', solid=False)
    for i in range(9, len(P) - 40, 17):
        if any(np.hypot(P[i, 0] - a, P[i, 2] - b) < r_ + 7.5 for a, b, _, r_ in SITES): continue
        k = 1 if side[i, 1] > side[i, 0] else 0; t = -1 if k == 0 else 1; c = P[i] + S[i] * 5.1 * t; n_ = -S[i] * t; tube('steel', c - up * .5, c + up * 6.4, .07, 7); tube('steel', c + up * 6.4, c + up * 6.75 + n_ * 1.7, .04, 5); q = c + up * 6.75 + n_ * 1.9; r = np.degrees(np.arctan2(n_[0], n_[2])); box('dark', q + up * .06, (.15, .05, .34), r, solid=False); box('farol', q, (.11, .012, .26), r, solid=False, skip='u')
    # warning signs before each bend, a board at the foot
    for i in range(20, len(P) - 60):
        turn_ = lambda j: np.arctan2(d[j, 0], d[j, 2]); w = abs(np.angle(np.exp(1j * (turn_(min(i + 16, len(P) - 1)) - turn_(i + 8))))); before = abs(np.angle(np.exp(1j * (turn_(i + 7) - turn_(i)))))
        if w > .55 and before < .12 and (i == 20 or i - climb.last > 60):
            climb.last = i; c = P[i] + S[i] * 4.9 * (1 if side[i, 1] > -1.3 else -1); r = np.degrees(turn_(i)); tube('steel', c - up * .3, c + up * 2.0, .035, 6)
            with at(c[0], c[1] + 2.25, c[2], r):
                for m, z_, h_ in (('red', -.020, .46), ('white', -.034, .33)): v3 = np.array([(-h_, -h_ * .62, z_), (h_, -h_ * .62, z_), (0, h_ * 1.02, z_)]); quad(m, np.array([v3[1], v3[0], v3[2], v3[2]]), np.array([0, 0, -1.]), np.zeros((4, 2))); m == 'red' and quad('steel', np.array([v3[0], v3[1], v3[2], v3[2]]) + np.array([0, 0, .004]), np.array([0, 0, 1.]), np.zeros((4, 2)))
                box('black', (.03, .02, -.040), (.035, .15, .004), tilt=np.array([[.9, -.43, 0], [.43, .9, 0], [0, 0, 1]]), solid=False)
    c = P[int(np.argmin(np.abs(X - 262) + 99 * (P[:, 1] > -100)))] + np.array([0, 0, -6.6]); r = 258
    with at(c[0], float(ground(c[0], c[2])), c[2], r): [tube('steel', (x, -.4, 0), (x, 2.9, 0), .06, 7) for x in (-1.9, 1.9)]; box('cgreen', (0, 2.35, -.07), (2.45, .62, .03), solid=False); box('white', (0, 2.35, -.06), (2.52, .69, .025), solid=False); __import__('porto').letters('SERRA DA LEBA', 0, 2.12, -.115, .46, 'white', 0, .15)
    # the stall where the climb begins: zinc roof, drinks, drums of petrol
    x0, z0, y0, _ = PADS[0]
    with at(x0 + 1.5, y0, z0 - 5.4, 8):
        k = dict(m='planks', h=2.4, foot=None, t=.05); wall('x', -1.5, -2.4, 2.4, **k); wall('z', -2.4, -1.5, 1.2, **k); wall('z', 2.4, -1.5, 1.2, **k); box('planks', (0, .52, 1.15), (2.4, .52, .10)); box('timber', (0, 1.07, 1.2), (2.5, .025, .30), solid=False); K.roof('zinc', 2.6, 1.9, 2.4, .5, .5); [tube(m, (-1.8 + i * .42, 1.10, 1.15), (-1.8 + i * .42, 1.10 + h, 1.15), .04, 9, True) for i, (m, h) in enumerate((('cgreen', .24), ('cgreen', .24), ('cyellow', .2), ('white', .16), ('cred', .2), ('cyellow', .2), ('cgreen', .24)))]; [box(m, (x, .32, -1.0), (.34, .30, .28), solid=False) for x, m in ((-1.6, 'cred'), (-.8, 'cblue'), (1.4, 'cyellow'))]; K.bulb(0, 2.0, 0)
    [(prop('tambor', x0 - 3.4 + i * .7, y0, z0 - 6.2 + .2 * i, 20 * i), rod(x0 - 3.4 + i * .7, y0 + .44, z0 - 6.2 + .2 * i, .29, .44, 'metal')) for i in range(2)]; prop('jerrican', x0 - 2.6, y0, z0 - 5.1, 40); prop('candongueiro', x0 + 7.0, y0 + .02, z0 - 1.0, 12); tube('steel', (x0 - 4.8, y0 - .3, z0 - 1.5), (x0 - 4.8, y0 + 5.2, z0 - 1.5), .06, 7); box('farol', (x0 - 4.6, y0 + 5.2, z0 - 1.5), (.26, .012, .11), solid=False, skip='u'); box('dark', (x0 - 4.6, y0 + 5.26, z0 - 1.5), (.34, .05, .15), solid=False)
climb.last = 0

def village():
    """Bar, shop, workshop and houses at the foot of the mountain, with what people leave outside them."""
    for kind, x, z, r in VILLAGE:
        y = float(np.median([g(x + a, z + b) for a in (-2, 0, 2) for b in (-2, 0, 2)])) + .06
        with at(x, y, z, r):
            hx, hz = dict(bar=(5.0, 3.4), shop=(3.6, 3.2), workshop=(4.4, 3.4)).get(kind, (3.2, 2.6)); K.deck(0, .6, hx, hz + .9, 0); box('concrete', (0, -.42, .7), (hx + .25, .42, hz + 1.0), skip='d', solid=False)
            dict(bar=lambda: venda.bar(m='cyellow'), shop=lambda: venda.shop(m='sky_'), workshop=venda.workshop, home=lambda: venda.home(m='caiado', top='telha'), home2=lambda: venda.home(m='terracotta', top='zinc'))[kind]()
    for x, z, m, w, r in ((288.6, 15.2, 'cyellow', 'fruta', -14), (284.6, 14.2, 'cred', 'pano', -14), (290.0, 32.6, 'cblue', 'lata', 164)):
        with at(x, g(x, z), z, r): venda.stand(m, 1.3, w)
    # a well with its bucket under a tree, benches, washing, wood for the fire
    y = g(*WELL)
    with at(WELL[0], y, WELL[1], 20):
        tube('pedra_', (0, -.2, 0), (0, .72, 0), .72, 16); tube('dark', (0, .5, 0), (0, .52, 0), .62, 16, True); rod(0, .35, 0, .74, .4, 'stone'); [tube('oldwood', (s * .8, 0, 0), (s * .8, 1.9, 0), .05, 6) for s in (-1, 1)]; tube('oldwood', (-.9, 1.85, 0), (.9, 1.85, 0), .05, 7); prop('balde', .3, .72, .5)
    for x, z, r in ((299.6, 34.6, 164), (278.0, 34.6, 170)):
        with at(x, g(x, z), z, r): bench(0, 0, 0, .9)
    y = g(300.4, 46.6); tube('cream', (298.6, y + 1.8, 47.2), (303.4, y + 1.8, 48.0), .008, 4); [tube('bark', (x, y - .3, z), (x, y + 1.95, z), .04, 6) for x, z in ((298.6, 47.2), (303.4, 48.0))]; [box(m, (299.2 + i * .8, y + 1.42, 47.3 + i * .13), (.28, .36, .012), -9, solid=False) for i, m in enumerate(('cred', 'white', 'cyellow', 'cushion', 'white'))]
    for i in range(14): x, z = 310.2 + (i % 5) * .27, 12.6 + .05 * i; y = g(x, z) + .10 + .2 * (i // 5); tube('bark', (x, y, z - .5), (x, y, z + .5), .10, 6, True)
    # who has stopped here: a lorry, a taxi, somebody's cattle
    for m, x, z, r, h in (('candongueiro', 279.2, 30.4, 74, (2.4, .95, .84)), ('camiao', 311.6, 21.6, 252, (4.2, 1.4, 1.25))): prop(m, x, g(x, z) + .02, z, r); solid(x, g(x, z) + h[1], z, *h, 'metal', np.radians(r - 90))
    for x, z, r, k in ((313.6, 38.6, 40, 'boi2'), (316.0, 41.0, 200, 'boi')): prop(k, x, g(x, z), z, r, .95); solid(x, g(x, z) + .7, z, .45, .7, .9, 'earth', np.radians(r))
    for x, z in ((291.0, 28.6 + 3.4), (300.4, 20.2)): y = g(x, z); tube('steel', (x, y - .4, z), (x, y + 5.6, z), .06, 7); rod(x, y + 1, z, .09, 1.2, 'metal'); box('dark', (x, y + 5.6, z), (.12, .05, .24), solid=False); box('sodium', (x, y + 5.545, z), (.09, .006, .18), solid=False, skip='u')
    # the rest of the village: more roofs behind the first ones, a small white chapel with its bell, lamps that live on the sun, motorcycles by the bar
    for x, z, r, w, m, l in ((303.6, -1.0, -15, 4.2, 'barro', 'zinco'), (283.0, 47.4, 165, 3.6, 'ocre', 'zinco'), (293.4, 51.4, 165, 4.4, 'agua', 'vivenda'), (304.8, 53.2, 165, 4.0, 'caiado', 'zinco')):
        with at(x, g(x, z) - .05, z, r): box('concrete', (0, -.5, 0), (w + .2, .55, 3.7), skip='d'); B.casa(w, 3.4, m, look=l)
    with at(292.6, g(292.6, 0) + .02, -.4, -15):
        box('concrete', (0, -.4, 0), (3.1, .45, 5.0), skip='d'); box('caiado', (0, 1.9, -.4), (2.7, 1.9, 4.2), skip='d'); B.telha(2.7, 4.2, 3.8, 'caiado', 1.5); box('caiado', (0, 2.9, 4.0), (2.7, 2.9, .28), skip='d'); box('caiado', (0, 6.7, 4.0), (.85, 1.0, .28), skip='d', solid=False); box('anil', (0, .45, 4.30), (2.72, .45, .02), solid=False); box('anil', (0, 5.82, 4.02), (2.8, .07, .34), solid=False); box('anil', (0, 7.74, 4.02), (.95, .07, .34), solid=False)
        box('dark', (0, 6.75, 4.29), (.42, .55, .01), solid=False); cone('brass', (0, 6.45, 4.36), (0, 6.95, 4.36), .26, .10, 12); box('white', (0, 8.35, 4.0), (.05, .55, .05), solid=False); box('white', (0, 8.5, 4.0), (.28, .05, .05), solid=False)
        box('walnut', (0, 1.25, 4.29), (.75, 1.25, .03), solid=False); box('dark', (0, 1.25, 4.325), (.008, 1.25, .004), solid=False); [box('glass', (s * 1.75, 2.6, 4.29), (.28, .75, .01), solid=False) for s in (-1, 1)]; [box('white', (s * 1.75, 1.78, 4.32), (.36, .05, .06), solid=False) for s in (-1, 1)]; [box('concrete', (0, -.05 - i * .14, 4.7 + i * .3), (1.3, .07, .35 + i * .1), solid=False) for i in range(3)]
    for x, z in ((281.4, 15.0), (308.4, 38.6), (296.4, 9.0)): y = float(g(x, z)); tube('steel', (x, y - .3, z), (x, y + 4.6, z), .055, 8); rod(x, y + 1.2, z, .08, 1.3, 'metal'); B.luminaria(x, y, z, 75)
    with at(*POSTO): villa.station()
    with at(*PARAGEM): villa.shelter()
    for i, (x, z) in enumerate(((277.4, 34.0), (278.0, 35.2))): B.carro('mota_gente' if i else 'mota', x, z, 70 + 9 * i, float(g(x, z)) + .02)
    B.carro('turismo', 309.4, 18.4, 74, float(g(309.4, 18.4)) + .02); [B.painel(x, float(g(x, z)) + h, z, 165, 2) for x, z, h in ((299.2, 8.2, .02),)]
POSTO = (268.0, -109.32, 6.2, 16); PARAGEM = (304.2, float(g(304.2, 34.9)) + .05, 34.9, 164)
WELL = (291.4, 38.0 - 1.0)

def outpost():
    """What the owner of the house keeps along the upper leg: the booth and its barrier, the old quarry with the house of the road menders, and what is hidden in the gorge."""
    # ---- the booth
    x0, z0, y0, _ = PADS[2]; ry = lambda x: float(lane(x)[1]); rz = lambda x: float(lane(x)[2])
    with at(x0, y0, z0 - .2, 0):
        k = dict(m='caiado', h=2.5, foot=None, t=.08); wall('x', -1.4, -1.4, 1.4, **k); wall('x', 1.4, -1.4, 1.4, [(-1.0, 1.0, 1.0, 2.0)], **k); wall('z', -1.4, -1.4, 1.4, [(-.5, .5, 0, 2.06)], **k); wall('z', 1.4, -1.4, 1.4, [(-.8, .8, 1.0, 2.0)], **k); box('white', (0, 2.60, .15), (1.9, .09, 2.0)); box('luz_', (1.905, 2.54, .15), (.005, .012, 1.9), solid=False); box('walnut', (.2, .95, 1.05), (1.0, .02, .30)); tube('lampw', (0, 2.42, 0), (0, 2.5, 0), .08, 10, True); box('dark', (.7, 1.09, 1.1), (.16, .11, .10), solid=False); tube('steel', (.82, 1.2, 1.1), (.82, 1.75, 1.1), .004, 4)
    z1, z2 = rz(104) - 5.3, rz(104) + 5.2
    for z in (z1, z2): tube('yellow', (108, ry(108) - .3, z), (108, ry(108) + 1.12, z), .09, 10, True); rod(108, ry(108) + .5, z, .12, .62, 'metal')
    box('concrete', (108, ry(108) + .35, z1 - .75), (.28, .42, .28))
    for cx, cz, a in ((112.5, z1 + .3, 90), (112.8, z2 - .4, 90), (101, z2 - .3, 90)):  # railings, as before a concert
        with at(cx, ry(cx), cz, a):
            for s in (-.62, .62):
                [tube('steel', (s - .58, y, 0), (s + .58, y, 0), .020, 6) for y in (.16, 1.02)]; [tube('steel', (s - .58 + k * .145, .16, 0), (s - .58 + k * .145, 1.02, 0), .009, 5) for k in range(9)]; [box('steel', (s + e, .02, 0), (.03, .02, .22), solid=False) for e in (-.42, .42)]
            solid(0, .52, 0, 1.24, .52, .05, 'metal')
    for cx, cz in ((114.6, z1 + .2), (114.8, z2 - .3)): __import__('porto').pot(cx, cz, 1.3) if 0 else (cone('terracotta', (cx, ry(cx), cz), (cx, ry(cx) + .46, cz), .20, .28, 12), cone('leaves', (cx, ry(cx) + .42, cz), (cx, ry(cx) + 1.5, cz), .34, .04, 9), rod(cx, ry(cx) + .4, cz, .28, .4, 'stone'))
    # the big lamp looks down the road
    tube('steel', (99.4, ry(99.4) - .5, z1 - .9), (99.4, ry(99.4) + 5.4, z1 - .9), .08, 8); rod(99.4, ry(99.4) + 1, z1 - .9, .12, 1.2, 'metal')
    for dz in (-.45, .05, .55): box('dark', (99.45, ry(99.4) + 5.35, z1 - .9 + dz), (.13, .17, .20), solid=False); box('farol', (99.60, ry(99.4) + 5.33, z1 - .9 + dz), (.012, .13, .16), solid=False)
    prop('tambor', 106.0, y0, z0 + 3.0, 40); rod(106.0, y0 + .44, z0 + 3.0, .29, .44, 'metal'); tube('ember', (106.0, y0 + .86, z0 + 3.0), (106.0, y0 + .90, z0 + 3.0), .24, 12, True); prop('jipe', 95.2, ry(95.2) + .02, z1 - 1.3, 88); solid(95.2, ry(95.2) + .9, z1 - 1.3, 2.42, .9, .92, 'metal')
    # ---- the quarry
    x0, z0, y0, _ = PADS[1]
    with at(212.8, y0, -132.6, 0):
        hut(2.5, 1.9, 2.5, gaps_n=[(-1.8, -.7, 0, 2.08), (.4, 1.6, 1.0, 1.9)], m='caiado', rise=.9, floor='floor', top='zinc'); leaf(-1.8, 1.9, 0, 1.1, 2.03, 'tabua', -1, name='cantoneiros'); window_('x', 1.9, .4, 1.6, 1.0, 1.9, 1)
        box('walnut', (1.2, .74, 1.2), (.75, .02, .34)); [box('walnut', (1.2 + a * .7, .36, 1.2 + b * .28), (.02, .36, .02), solid=False) for a in (-1, 1) for b in (-1, 1)]; solid(1.2, .5, 1.2, .75, .3, .34, 'wood'); chair(1.1, .5, 180); K.bulb(.2, 2.1, .2)
        box('cgrey', (-2.05, .95, -1.4), (.38, .95, .28)); box('dark', (-2.05, 1.0, -1.115), (.004, .85, .003), solid=False); tube('oldwood', (-1.3, 1.75, -1.74), (.3, 1.75, -1.74), .02, 6); [box(m, (-1.1 + i * .42, 1.34, -1.72), (.17, .36, .03), solid=False) for i, m in enumerate(('pano', 'cyellow', 'pano'))]
        box('steel', (2.36, 1.45, -.5), (.06, .36, .28), solid=False); [tube('dark', (2.32, 1.25 + (i // 3) * .3, -.66 + (i % 3) * .16), (2.29, 1.25 + (i // 3) * .3, -.66 + (i % 3) * .16), .03, 8, True) for i in range(6)]; tube('steel', (2.4, 1.8, -.5), (2.4, 2.5, -.5), .02, 6)
        [tube('walnut', (-2.3 + i * .12, .02, 1.3), (-2.42 + i * .05, 1.35, 1.6), .016, 5) for i in range(4)]
    for x, z, s in ((198.6, -121.4, 1.9), (200.2, -120.2, 1.3), (197.4, -123.8, 1.5), (216.2, -122.6, 1.7), (214.6, -121.0, 1.1), (196.6, -127.0, 1.2)): prop(['pedra', 'pedra2'][int(R.integers(2))], x, y0 - .10 * s, z, R.uniform(0, 360), s); rod(x, y0 + .3 * s, z, .47 * s, .42 * s, 'stone')
    [(prop('tambor', 209.0 + i * .72, y0, -134.6 + .2 * (i % 2), 30 * i), rod(209.0 + i * .72, y0 + .44, -134.6 + .2 * (i % 2), .29, .44, 'metal')) for i in range(2)]; box('ends', (203.6, y0 + .25, -136.2), (1.5, .25, .5), 12); [tube('bark', (202.4, y0 + .55 + .22 * j, -136.4 + .2 * i), (204.9, y0 + .55 + .22 * j, -135.9 + .2 * i), .10, 7, True) for j, i in ((0, 0), (0, 1), (1, .5))]
    # ---- the gate of the gorge
    i = int(np.argmin(np.abs(GORGE[:, 0] - 179))); gx, gy, gz = GORGE[i]; t = GORGE[i + 1] - GORGE[i - 1]; a = np.degrees(np.arctan2(t[0], t[2]))
    with at(gx, gy, gz, a):
        wall('x', 0, -4.6, 4.6, [(-.55, .55, 0, 2.08)], m='pedra_', t=.30, h=3.3, foot=None, base=-.3); leaf(-.55, 0, 0, 1.1, 2.05, 'ferro', 1, lock='portao', name='garganta'); box('steel', (.86, 1.25, -.35), (.07, .10, .03), solid=False); [tube('steel', (-4.4, 3.45 + j * .16, 0), (4.4, 3.45 + j * .16, 0), .008, 4) for j in range(3)]; tube('dark', (0, 2.62, -.33), (0, 2.62, -.62), .02, 6); K.bulb(0, 2.45, -.62)
    # ---- the store
    x0, z0, y0, _ = CAVE
    with at(x0, y0, z0, 0):
        [tube('timber', (x, 0, z), (x, 2.5 + .25 * (z > 0), z), .06, 7) for x in (-2.6, 2.6) for z in (-3.6, .2)]; [rod(x, 1.2, z, .08, 1.2, 'wood') for x in (-2.6, 2.6) for z in (-3.6, .2)]; box('tarp', (0, 2.63, -1.7), (2.9, .02, 2.15), tilt=np.array([[1, 0, 0], [0, .998, .065], [0, -.065, .998]]), solid=False)
        for x, z, w_, h_, r in ((-1.7, -3.0, .62, .38, 4), (-.3, -3.1, .55, .42, -5), (1.2, -2.9, .7, .36, 8), (-1.0, -3.0, .5, .3, 2), (2.0, -1.4, .42, .4, 80)): box('oldwood', (x, h_ + (.80 if x == -1.0 else 0), z), (w_, h_, .42), r); box('ends', (x, 2 * h_ + (.80 if x == -1.0 else 0), z), (w_ + .02, .02, .44), r, solid=False)
        [tube('cream', (1.0 + .1 * j, .76 + .05 * (j % 2), -3.1 + .1 * j), (1.75 + .1 * j, .90 + .05 * (j % 2), -2.8 + .1 * j), .045, 8, True) for j in range(4)]
        box('walnut', (-1.6, .74, -.6), (.6, .02, .4)); [box('walnut', (-1.6 + a * .55, .36, -.6 + b * .34), (.02, .36, .02), solid=False) for a in (-1, 1) for b in (-1, 1)]; solid(-1.6, .5, -.6, .6, .26, .4, 'wood'); chair(-1.6, .1, 180); K.bulb(0, 2.0, -1.4); prop('radio', -1.75, .76, -.7, 160); box('canvas', (3.6, .24, 1.6), (.95, .10, .42), 70); [box('walnut', (3.6 + a, .10, 1.6 + b), (.03, .10, .03), solid=False) for a, b in ((-.3, .8), (.3, -.8))]
        tube('oldwood', (2.6, 1.9, -3.2), (2.6, 1.9, -.4), .018, 6)
    for x in (188, 164, 118, 100, 82, 66):  # a lamp here and there on the way
        i = int(np.argmin(np.abs(GORGE[:, 0] - x))); p = GORGE[i]; t = GORGE[i + 1] - GORGE[i - 1]; n_ = np.array([t[2], 0, -t[0]]) / np.hypot(t[0], t[2]); q = p + n_ * 1.75; tube('bark', q - [0, .3, 0], q + [0, 2.3, 0], .045, 6); K.bulb(q[0], q[1] + 2.0, q[2])

def build():
    house(); garden(); road(); drop()
    for k, r_ in (('acacia', .17), ('alto', .24)):
        for x, z, _, s, _ in FLORA[k]: rod(x, g(x, z) + 1.6, z, r_ * s, 1.8, 'wood')
    # nobody walks off the plateau by accident
    zs = np.arange(-58, 57, 2.)
    for a, b in zip(zs[:-1], zs[1:]):
        if 10.6 < (a + b) / 2 < 17.4: continue
        x0, x1 = float(rim(a)) + .3, float(rim(b)) + .3; solid((x0 + x1) / 2, g(min(x0, x1) - 1, (a + b) / 2) + .3, (a + b) / 2, .12, .9, 1.1, 'edge')
    # the end of the world, except where the gorge comes up
    for x, z, hx, hz, r in ((-67, 0, .4, 60, 0), (-33, -58.4, 37, .4, 0), (4, -85, .4, 27, 0), (20, -112, 16, .4, 0), (50, -122.5, 17.5, .4, .6435), (0, 56.5, 60, .4, 0)): solid(x, 2, z, hx, 5, hz, 'edge', r)

PLACE = dict(build=build, H=3., torre=villa.HOUSE, sun=(-.92, .30, -.25), sunE=11.5, sunC=(1, .66, .40), sky=(.80, .86, 1.10), scale=4.8, look=(.42, 4.4, .05, .10, 1.0), backdrop=6, shadow=[-6, 1, 0, 62, 60], inside=(-65, 319, -152, 55), walk=[(252, 318, -7, 54), (-65, 48, -57, 55), (44, 224, -152, -96), (22, 66, -128, -50)], heavy=(0, 1.7, -30, 0), cell=.36, reach=30., fog=(.60, .60, .74, .0019), dry=True, green=(.90, 1.06, .80),
    zones=[(1.2, 12, 17, 24, 1), (-2.5, 12, 8, 17, 2), (-12, -2.5, 8, 24, 3), (-2.5, 1.2, 13, 24, 2), (-14, 14, 24, 35, 4), (36, 60, 8, 20, 5), (-90, 340, -170, 90, 0)], eyes=[(0, 1.8, -20), (7.0, 1.6, 20.6), (4.6, 1.6, 12.4), (-7.0, 1.6, 12.8), (6.5, 1.7, 30), (44.0, 1.8, 14)], roofs=[(-12, 12, 8, 24), (-36, -22, -7.6, -1.2), (-39, -29, 23.8, 30.2)],
    ground=ground, extent=(-68, 320.5, -165, 60, 1.5), groundpx=1160, splat=splat, splatpx=1600, layers=['grass', 'mud', 'grass'], tiles=['capim', 'mud', 'grass', 'bark'], lush=True, tints=[(1.18, 1.02, .62), (.95, .92, .90), (1.3, 1.25, .55)], flora=FLORA, floraextent=(-68, 320.5, -165, 60), road=np.round(ROAD, 3).tolist(), beyond=.03, bays=[(275.5, 8.5, 6.5), (204.5, -125.5, 7.2)], soil=(.17, .105, .050),
    sources=[dict(kind='vento', at=[60, 4, 14], r=46), dict(kind='agua', at=[0, 1, -4], r=9), dict(kind='galo', at=[-34, 1, 34], r=60), dict(kind='bois', at=[-53, 1, -35], r=42)],
    probes=[dict(box=(-67, 319, -163, 58), step=5.6, ys=(.4, 1.5, 3.4, 7.)), dict(box=(276, 312, 6, 48), step=2.2, ys=(.4, 1.5, 3.2)), dict(box=(50, 200, -148, -125), step=2.6, ys=(.4, 1.5, 3.2)), dict(box=(210.3, 215.3, -134.5, -130.7), step=1.2, ys=(.4, 1.4, 2.2)), dict(box=(-12, 12, 8, 24), step=1.0, ys=(.4, 1.3, 2.2)), dict(box=(-13.8, 12, 8, 24), step=1.2, ys=(.4, 1.3, 2.2), base=villa.UP), dict(box=(-14, 14, 24, 35), step=1.4, ys=(.4, 1.4, 2.6)), dict(box=(-40, -20, -9, 32), step=1.4, ys=(.4, 1.4, 2.4))],
    far=lambda c: np.select([np.hypot(c[:, 0] - 40, c[:, 2]) > 480, (c[:, 0] > 320) | (c[:, 2] < -164) | (c[:, 2] > 59.5) | (c[:, 0] < -68), road_at(c[:, 0], c[:, 2])[0] < 9], [.0025, .035, .30], 1.) * np.where((c[:, 2] < -46) & (c[:, 0] < 40) | (c[:, 0] < -46), .5, 1.))
