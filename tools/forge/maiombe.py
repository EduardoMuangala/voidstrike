"""Maiombe: a film studio hidden in the rainforest, early in the morning.

+z is north, +x is west. A river crosses the place; the camp lies on its north bank, the player lands in the south."""
import numpy as np
import level as K, venda, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, roof, window_, hut, bulb, table, bench, smooth as sm, value

R = np.random.default_rng(41)
RIVER = np.array([(-120, 8), (-90, 3), (-62, -5), (-36, -16), (-12, -13), (12, -7), (34, -12), (56, -24), (92, -31), (122, -34)], float)
ROAD = np.array([(-60, -84), (-56, -58), (-47, -38), (-37.5, -25), (-36, -16), (-34, -6), (-27, 5), (-16, 11), (-3, 15), (9, 19)], float)
SPUR = np.array([(-27, 5), (-31, 16), (-29, 27), (-22, 31)], float)
SKID = np.array([(9, 19), (17, 30), (24, 44), (33, 53), (44, 58)], float)
TRAILS = [np.array(t, float) for t in ([(8, -68), (14, -64.5), (22, -62), (31, -61)], [(8, -76), (7, -58), (9, -42), (6, -26), (5, -15)], [(9, -42), (24, -38), (42, -32), (56, -25), (62, -12), (61, 4), (57, 20), (47, 29), (36, 32)], [(7, -58), (-14, -52), (-34, -50), (-52, -56)], [(10, 0), (13, 7), (12, 16)], [(24, -3), (21, 5), (13, 13)], [(57, 20), (55, 38), (47, 52)])]
CLEAR = [(-6, 20, 27, 16, 0), (-19, 36, 17, 10, 0), (12, 38, 11, 9, 0), (33, 31, 8, 6.5, 0), (32, 56, 19, 7.5, -12), (-54, -56, 7, 6, 0), (23, -5.5, 5, 3.4, 0), (-36, -5, 5, 5, 0), (-36, -26, 5, 5, 0), (20, 12, 4.4, 5.6, 0), (24.5, 21.8, 4.4, 5.6, 0), (0, 47, 5, 4, 0), (-44, 13, 3, 3, 0), (-9.5, 6.6, 5, 3, 0), (31, -61.5, 20, 11.5, 0)]
WATER = -1.75
# What came later: the village grew along a street that lorries use, and the studio put a fence around itself. The forest was planted before that, so it only gives way.
STREET = np.array([(27, -61.6), (14, -62.4), (2, -60.8), (-12, -57.6), (-28, -58.4), (-40, -66), (-48.5, -71.6), (-55, -71.6), (-58, -66.5), (-56.4, -59)], float)
LATER = [(-4, -63, 17.5, 9.5, 0), (16, -54.5, 5, 4.4, 0), (-54, -69.5, 7, 5.2, 0)]
# the same line as CERCA in src/ops/cerca.ts
FENCE = np.array([(-36.2, -.9), (-37.6, 1.8), (-46.5, 4), (-48.6, 13), (-47.6, 22), (-46.4, 34), (-46.2, 46), (-41, 52), (-24, 53.4), (-8, 53.6), (3, 55.2), (9, 63.5), (18, 66.8), (34, 67.2), (46, 66.4), (51, 61), (51.4, 50), (50.4, 38), (48.8, 29), (45, 21), (44.6, 9), (40.6, 1), (37, -4.6), (31, -4.4), (24.8, -2.3), (23.3, -2.15), (14, 1.2), (9.6, 2.6), (3, .2), (-8, -4.6), (-15, -6.2), (-23, -5.4), (-27.6, -3.4), (-31.4, -4)], float)

def dist(x, z, line):
    """Metres to a line of points, and how far along it (0..1)."""
    x, z = np.asarray(x, float), np.asarray(z, float); best = np.full(np.broadcast(x, z).shape, 1e9)
    for a, b in zip(line[:-1], line[1:]): d = b - a; t = np.clip(((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d @ d), 0, 1); best = np.minimum(best, np.hypot(x - a[0] - d[0] * t, z - a[1] - d[1] * t))
    return best
def oval(x, z, c): a = np.radians(c[4]); dx, dz = x - c[0], z - c[1]; return np.hypot((np.cos(a) * dx - np.sin(a) * dz) / c[2], (np.sin(a) * dx + np.cos(a) * dz) / c[3])
def curve(p, n=9):
    """The same line with its corners rounded."""
    q = np.concatenate([p[:1] * 2 - p[1:2], p, p[-1:] * 2 - p[-2:-1]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [p[-1]])
RIVER, ROAD, SPUR, SKID, STREET = map(curve, (RIVER, ROAD, SPUR, SKID, STREET)); TRAILS = [curve(t) for t in TRAILS]
road0 = lambda x, z: np.minimum(np.minimum(dist(x, z, ROAD), dist(x, z, SPUR)), dist(x, z, SKID) + .5)
road = lambda x, z: np.minimum(road0(x, z), dist(x, z, STREET) + .3)
trail = lambda x, z: np.min([dist(x, z, t) for t in TRAILS], 0)

def broad(x, z):
    h = 1.0 * value(x / 46, z / 46, 1) + .42 * value(x / 17, z / 17, 2) + 1.3 * sm(-16, 10, z)
    h = h + 8.6 * np.exp(-(((x - 67) / 13.) ** 2 + ((z - 24) / 23) ** 2)) + 4.0 * np.exp(-(((x + 66) / 13) ** 2 + ((z - 42) / 20) ** 2)) + 3.2 * np.exp(-(((x - 2) / 20) ** 2 + ((z - 74) / 11) ** 2)) + 2.4 * np.exp(-(((x - 40) / 16) ** 2 + ((z + 66) / 12) ** 2))
    return h
# flat places: x, z, half sizes, height, how soon they give way to the wild ground
PADS = [(-6, 20, 24, 12, 1.30, 7), (-19, 36, 13, 7.5, 1.45, 5), (12, 39, 7.5, 6.5, 1.50, 4), (0, 47, 3.4, 2.6, 1.6, 3), (20, 12, 5, 4, 1.35, 3), (24.5, 21.5, 5, 4, 1.45, 3), (33, 31, 5.5, 4, 1.7, 4), (30, 56, 14, 4, 2.1, 6), (-54, -56, 5, 4.2, .35, 4), (-44, 13, 2, 2, 1.7, 3), (31, -61.5, 16, 7.5, .62, 6), (-4, -63.5, 15, 7, .62, 6), (16, -54.5, 3.6, 3.2, .62, 4), (-53, -69.5, 5, 3.4, .42, 5)]
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); low = broad(x, z); h = low + .13 * value(x / 4.6, z / 4.6, 3) + .06 * value(x / 1.9, z / 1.9, 4)
    # the slope where the logs wait
    for px, pz, hx, hz, y, f in PADS: d = np.hypot(np.maximum(np.abs(x - px) - hx, 0), np.maximum(np.abs(z - pz) - hz, 0)); h = h + (y - h) * (1 - sm(0, f, d))
    h = h + 1.5 * (1 - sm(3.0, 7.5, np.hypot((x + 40.5) / 1.0, (z - 30) / 1.6))) + .0 * x
    w = 1 - sm(2.0, 4.2, road(x, z)); h = h + (low + (h - low) * .35 - .10 - h) * w * .75; h = h - .07 * (1 - sm(.5, 1.3, trail(x, z)))
    d = dist(x, z, RIVER) + .9 * value(x / 9, z / 9, 5); bank = sm(3.0, 8.6, d); bed = -3.15 + .45 * np.maximum(1 - d / 3, 0) * 0; h = h * bank + bed * (1 - bank)
    ford = 1 - sm(2.6, 5.5, np.hypot(x - 56, z + 24.5)); h = np.maximum(h, h + (WATER - .24 + .10 * value(x / .9, z / .9, 6) - h) * ford)
    return h
g = lambda x, z: float(ground(x, z))

def splat(x, z):
    """How much red earth, low green cover and standing water there is."""
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8) + .2 * value(x / .33, z / .33, 9); r = road(x, z); mud = 1 - sm(1.9, 3.3, r + 1.1 * n); c = np.min([oval(x, z, q) for q in CLEAR + LATER], 0); mud = np.maximum(mud, (1 - sm(.72, 1.02, c + .28 * n)) * (.80 + .3 * n)); mud = np.maximum(mud, (1 - sm(.25, .95, trail(x, z) + .5 * n)) * .82); d = dist(x, z, RIVER); mud = np.maximum(mud, 1 - sm(4.6, 6.8, d + 1.2 * n))
    ruts = np.exp(-((np.abs(r) - .92) / .26) ** 2) * (1 - sm(1.4, 2.2, r)); green = np.clip(sm(-.05, .75, value(x / 7.5, z / 7.5, 10) + .5 * n), 0, 1) * (1 - mud) * .8; edge = np.exp(-((r - 2.9) / .8) ** 2) * .8; green = np.maximum(green, edge * sm(-.4, .3, n)); wet = np.clip(np.maximum(ruts * sm(-.25, .45, value(x / 5, z / 5, 11) + .4 * n), 1 - sm(3.6, 5.4, d + .5 * n)) + .5 * sm(.35, .8, value(x / 3.1, z / 3.1, 12)) * mud, 0, 1)
    return np.stack([mud, green, wet], -1)

# ---------------------------------------------------------------- plants
def free(x, z, road_=3.1, trail_=.9, clear=1.0, river=5.6):
    """Nothing grows on roads, in the camp or in the water."""
    return (road0(x, z) > road_) & (trail(x, z) > trail_) & (np.min([oval(x, z, c) for c in CLEAR], 0) > clear) & (dist(x, z, RIVER) > river)
def scatter(n, box_, gap, ok, others=(), tries=60):
    """Points at least `gap` apart, and as far from `others` (x, z, r)."""
    P = np.zeros((0, 2)); O = np.array(others, float).reshape(-1, 3)
    for _ in range(tries):
        q = np.stack([R.uniform(box_[0], box_[1], n * 2), R.uniform(box_[2], box_[3], n * 2)], 1); q = q[ok(q[:, 0], q[:, 1])]
        if len(O): q = q[(np.hypot(q[:, None, 0] - O[None, :, 0], q[:, None, 1] - O[None, :, 1]) > O[None, :, 2] + gap * .5).all(1)]
        for p in q:
            if len(P) >= n: return P
            if not len(P) or np.min(np.hypot(P[:, 0] - p[0], P[:, 1] - p[1])) > gap: P = np.concatenate([P, p[None]])
    return P
BOX = (-104, 104, -104, 104)
def plants():
    row = lambda P, s0, s1, z=None: np.column_stack([P, R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)) if z is None else z, R.random(len(P))])
    huge = np.array([(44, 58, 0, 1.18, .5), (17, -30, 1, 1.02, .2), (-14, -36, 2, .94, .7), (36, -50, 3, 1.05, .1), (-24, -66, 4, .90, .9), (62, -48, 5, .95, .4), (-66, -20, 1, 1.0, .6), (-60, 20, 2, 1.05, .3), (-46, 56, 3, .95, .8), (-10, 62, 4, 1.04, .15), (52, 14, 5, .92, .55), (70, 58, 0, 1.0, .35), (20, 70, 1, .9, .75), (40, 8, 2, .96, .5), (-20, -92, 3, 1, .5), (30, -96, 4, 1, .5), (92, 0, 5, 1, .5), (-94, 60, 1, 1, .5), (94, -70, 2, 1, .5), (-92, -60, 3, 1, .5), (0, 96, 4, 1, .5), (62, 92, 5, 1, .5), (-60, 90, 0, 1, .5)], float)
    # what someone standing on the western ridge looks over stays open
    view = lambda x, z: ~((np.abs((z - 35) - (x - 54) * .06) < 6 + (54 - x) * .10) & (x < 54) & (x > 20))
    T = [(a[0], a[1], 2.4) for a in huge]; tall = scatter(330, BOX, 4.3, lambda x, z: free(x, z, 4.0, 1.5, 1.10, 6.6) & view(x, z), T); T += [(*p, .7) for p in tall]; thin = scatter(430, (-80, 80, -80, 80), 2.0, lambda x, z: free(x, z, 3.3, 1.0, 1.05, 5.8) & view(x, z), T); T += [(*p, .25) for p in thin]
    palm = scatter(74, (-80, 80, -80, 80), 5.0, lambda x, z: free(x, z, 3.4, 1.4, 1.05, 5.4) & view(x, z), T); T += [(*p, .5) for p in palm]
    clump = lambda s, k: lambda x, z: (value(x / 6.5, z / 6.5, s) + .5 * value(x / 2.2, z / 2.2, s + 1) > k)
    low = lambda s, k, *a: lambda x, z: free(x, z, *a) & clump(s, k)(x, z)
    big = np.array(T); far = lambda P: P[(np.hypot(P[:, None, 0] - big[None, :, 0], P[:, None, 1] - big[None, :, 1]) > big[None, :, 2] * .8 + .12).all(1)]
    def cloud(n, ok, gap):
        """Many small plants: one candidate per cell keeps them apart."""
        q = np.stack([R.uniform(-80, 80, n * 5), R.uniform(-80, 80, n * 5)], 1); q = q[ok(q[:, 0], q[:, 1])]; c = (np.floor(q / gap) @ [1, 4096]).astype(int); q = q[np.unique(c, return_index=True)[1]]; q = far(q); return q[R.permutation(len(q))[:n]]
    fern = cloud(2900, low(21, -.10, 2.7, .75, 1.0, 5.2), .85); leaf_ = cloud(2500, low(31, .0, 2.9, .85, 1.02, 5.0), .80); bush = cloud(1700, low(41, .10, 3.0, 1.0, 1.02, 5.4), 1.25); herb = cloud(3600, low(51, -.35, 2.1, .5, .92, 4.6), .55)
    tuft = cloud(2300, lambda x, z: (free(x, z, 2.2, .7, .86, 4.4) & (~free(x, z, 5.4, 1.9, 1.16, 7.4) | (value(x / 5, z / 5, 61) > .45))), .45)
    v = R.permutation(len(tall))[:190]; an = R.uniform(0, 6.283, len(v)); vine = np.column_stack([tall[v] + np.stack([np.cos(an), np.sin(an)], 1) * R.uniform(.5, 2.4, (len(v), 1)), an, R.uniform(.7, 1.35, len(v)), R.random(len(v))]); vine = vine[free(vine[:, 0], vine[:, 1], 3.4, .8, 1.03, 3)]
    return dict(gigante=huge, alto=row(tall, .74, 1.30), fino=row(thin, .65, 1.45), dendem=row(palm, .6, 1.25), feto=row(fern, .60, 1.45), folha=row(leaf_, .60, 1.35), arbusto=row(bush, .55, 1.35), moita=row(tuft, .55, 1.25), erva=row(herb, .6, 1.4), liana=vine)
FLORA = plants()
for _k, _r, _w in (('gigante', 1.3, 3.4), ('alto', .75, 2.9), ('fino', .45, 2.6), ('dendem', .6, 2.8), ('feto', .3, 2.2), ('folha', .3, 2.2), ('arbusto', .55, 2.5), ('moita', .1, 1.9), ('erva', .1, 1.9), ('liana', .4, 2.4)):
    _x, _z = FLORA[_k][:, 0], FLORA[_k][:, 1]; FLORA[_k] = FLORA[_k][(dist(_x, _z, STREET) > _w) & (np.min([oval(_x, _z, c) for c in LATER], 0) > 1 + _r * .05) & (dist(_x, _z, np.concatenate([FENCE, FENCE[:1]])) > _r)]

# ---------------------------------------------------------------- what people built
def log(a, b, r, m='bark', hard=True):
    """A felled trunk from a to b, with cut ends."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; tube(m, a, b, r, 14)
    for e, s in ((a, -1), (b, 1)): tube('ends', e, e + d * s * .004, r * .985, 14, True)
    if hard: c = (a + b) / 2; K.put(c[0], c[1], c[2], L / 2 * np.hypot(d[0], d[2]), r * .92, r * .9, np.arctan2(-d[2], d[0]), 'wood')
def bunk(x, z, r):
    with at(x, 0, z, r):
        for y in (.42, 1.32): box('oldwood', (0, y, 0), (.98, .03, .42), solid=False); box('canvas', (0, y + .08, 0), (.93, .06, .38), solid=False); box('cream', (-.75, y + .16, 0), (.16, .04, .28), 6, solid=False)
        for i in (-1, 1):
            for j in (-1, 1): box('oldwood', (i * .96, .85, j * .40), (.035, .85, .035), solid=False)
        solid(0, .75, 0, .98, .75, .42, 'wood')
def stump(x, z, r=.42, h=.55): y = g(x, z); cone('bark', (x, y - .15, z), (x, y + h, z), r * 1.35, r, 14); tube('ends', (x, y + h, z), (x, y + h + .005, z), r * .98, 14, True); rod(x, y + h / 2, z, r * 1.05, h / 2, 'wood')

VILLAGE = [('bar', 31.0, -70.2, 0), ('shop', 21.6, -69.6, 14), ('healer', 43.2, -66.4, -52), ('hunter', 42.4, -56.0, -118), ('home', 33.4, -52.2, 180), ('home2', -4.4, -68.6, 4), ('hunter', -15.2, -66.2, -6), ('home', 16.0, -54.0, 176)]
def beside(k, P):
    """Nothing grows into a house of the village: how far each plant reaches at scale 1."""
    reach = dict(alto=.7, fino=1.0, dendem=2.5, feto=.55, folha=.55, arbusto=.9, moita=.35, erva=.25, liana=.9).get(k, 0) * P[:, 3]; keep = np.ones(len(P), bool)
    for kind, x, z, r in VILLAGE:
        hx, hz = dict(bar=(5.2, 4.2), shop=(3.8, 4.0)).get(kind, (3.4, 3.4)); t = np.radians(r); dx, dz = P[:, 0] - x, P[:, 1] - z - .3; u, w = dx * np.cos(t) - dz * np.sin(t), dx * np.sin(t) + dz * np.cos(t); keep &= np.hypot(np.maximum(0, np.abs(u) - hx), np.maximum(0, np.abs(w) - hz)) > reach
    return P[keep]
FLORA['gigante'][3, :2] = 39.4, -46.6
FLORA = {k: beside(k, P) for k, P in FLORA.items()}
def healer():
    """Bundles of leaves under the roof, roots in jars."""
    [tube(['leaves', 'moss', 'thatch'][i % 3], (-2.6 + i * .5, 2.05, -1.9 + .3 * (i % 2)), (-2.6 + i * .5, 1.6, -1.9 + .3 * (i % 2)), .07, 6) for i in range(9)]; [venda.bottles(-2.4, -.6, y, -2.35, 6) for y in (1.02,)]; box('oldwood', (-1.5, 1.0, -2.35), (1.1, .018, .16), solid=False)
def lamp_stand(x, z, r, h=2.6):
    """A film light on three legs, with its barn doors open."""
    y = g(x, z)
    with at(x, y, z, r):
        [tube('steel', (0, .95, 0), (np.cos(a) * .62, 0, np.sin(a) * .62), .018, 6) for a in (.5, 2.6, 4.7)]; tube('steel', (0, .3, 0), (0, h, 0), .020, 7); box('dark', (0, h + .12, .05), (.24, .20, .15), solid=False); box('lampw', (0, h + .12, .206), (.20, .16, .004), solid=False); [box('dark', (s * .30, h + .12, .28), (.012, .20, .12), s * 24, solid=False) for s in (-1, 1)]; box('dark', (0, h + .36, .28), (.24, .012, .12), solid=False); rod(0, 1, 0, .12, 1, 'metal')
def film_camera(x, z, r):
    """Big enough for a film that is never finished: camera, matte box, two reels, tripod."""
    y = g(x, z)
    with at(x, y, z, r):
        [tube('oldwood', (0, 1.25, 0), (np.cos(a) * .60, 0, np.sin(a) * .60), .026, 6) for a in (1.57, 3.67, 5.76)]; box('dark', (0, 1.34, 0), (.16, .05, .20), solid=False); box('dark', (0, 1.56, 0), (.13, .17, .26), solid=False); tube('dark', (0, 1.56, .26), (0, 1.56, .50), .075, 14, True); box('dark', (0, 1.56, .54), (.16, .13, .05), solid=False); [tube('metal', (-.05, 1.90, s * .17), (.05, 1.90, s * .17), .165, 18, True) for s in (-1, 1)]; rod(0, .8, 0, .20, .8, 'metal')
def folding_chair(x, z, r, m='cblue'):
    y = g(x, z)
    with at(x, y, z, r): [tube('oldwood', (sx * .26, .02, -.2), (sx * .26, .48, .2), .015, 5) for sx in (-1, 1)]; [tube('oldwood', (sx * .26, .02, .2), (sx * .26, .48, -.2), .015, 5) for sx in (-1, 1)]; box(m, (0, .47, 0), (.25, .012, .20), solid=False); [tube('oldwood', (sx * .26, .45, -.2), (sx * .26, .92, -.24), .015, 5) for sx in (-1, 1)]; box(m, (0, .80, -.225), (.26, .10, .010), solid=False); solid(0, .3, 0, .28, .3, .24, 'wood')
def flat(x, z, r, w, h, m):
    """A wall that is only a wall from one side."""
    y = g(x, z)
    with at(x, y, z, r):
        box(m, (0, h / 2, 0), (w, h / 2, .03), solid=False); [box('oldwood', (u, h / 2, -.06), (.04, h / 2, .03), solid=False) for u in np.linspace(-w + .05, w - .05, max(3, int(w * 2)))]; [box('oldwood', (0, yy, -.06), (w, .04, .03), solid=False) for yy in (.1, h * .5, h - .06)]; [tube('oldwood', (s * w * .7, h * .75, -.08), (s * w * .7, .02, -h * .42), .035, 6) for s in (-1, 1)]; solid(0, h / 2, 0, w, h / 2, .10, 'wood')
def studio():
    """What makes a camp in the forest a film: lights, a camera, chairs with names on them, and the front of a palace held up by sticks."""
    # by the big tree, where the scene waits
    film_camera(35.6, 52.2, 62); lamp_stand(33.0, 54.8, 74); lamp_stand(38.6, 49.6, 40, 3.0); folding_chair(33.2, 51.0, 60); folding_chair(32.4, 52.2, 66, 'cred')
    [tube('oldwood', (44 + np.cos(a) * 2.5, g(44 + np.cos(a) * 2.5, 58 + np.sin(a) * 2.5) - .1, 58 + np.sin(a) * 2.5), (44 + np.cos(a) * .9, g(44, 58) + 3.4, 58 + np.sin(a) * .9), .06, 7) for a in (.9, 2.4, 5.4)]
    # in the yard, between the canteen and the workshop: half a palace
    flat(-5.6, 32.6, 190, 3.2, 3.4, 'cyellow'); flat(-10.4, 33.4, 170, 1.5, 2.9, 'cream')
    with at(-5.6, g(-5.6, 32.6), 32.6, 190): [box('terracotta', (x_, 1.5, .05), (.16, 1.5, .05), solid=False) for x_ in (-2.6, -1.0, 1.0, 2.6)]; box('terracotta', (0, 3.18, .06), (3.2, .14, .08), solid=False); box('dark', (0, 1.05, .035), (.62, 1.05, .012), solid=False)
    lamp_stand(-3.4, 28.2, 200); film_camera(-7.4, 27.6, 12); folding_chair(-9.2, 28.0, 14, 'cgreen')
def camp():
    # ---- sawmill: open on every side, saw in the middle
    with at(-20, 1.45, 37, 0):
        for x in (-7.4, -2.5, 2.5, 7.4):
            for z in (-3.7, 3.7): tube('bark', (x, -.2, z), (x, 3.35, z), .11, 10); rod(x, 1.6, z, .11, 1.6, 'wood')
        for z in (-3.7, 3.7): box('oldwood', (0, 3.36, z), (7.8, .08, .07), solid=False)
        for x in (-7.4, -2.5, 2.5, 7.4): box('oldwood', (x, 3.42, 0), (.06, .07, 3.9), solid=False); tube('oldwood', (x, 3.45, 0), (x, 4.6, 0), .05, 6); [tube('oldwood', (x, 3.5, s * 3.6), (x, 4.62, 0), .045, 6) for s in (-1, 1)]
        roof('zinc', 7.7, 3.9, 3.45, 1.2, .5); prop('serra', 1.2, 0, .1); solid(1.2, .45, .1, 1.3, .45, .55, 'metal'); [bulb(x, 3.0, 0) for x in (-3.4, 3.6)]
        # rails, carriage and the trunk being cut
        for z in (-.52, .52): box('steel', (-3.9, .10, z - 1.35), (3.6, .04, .03), solid=False)
        for x in np.arange(-7.2, -.4, .8): box('oldwood', (x, .03, -1.35), (.08, .04, .75), solid=False)
        box('metal', (-3.8, .26, -1.35), (1.7, .06, .5), solid=False); log((-6.0, .78, -1.35), (-1.6, .78, -1.35), .44)
        # stacks of boards with sticks between
        for x, z, n, w in ((5.6, 2.4, 7, 1.5), (5.4, -2.5, 4, 1.7), (-5.6, 2.6, 5, 1.6)):
            for i in range(n): box('timber', (x, .12 + i * .115, z), (w, .035, .5), R.uniform(-2, 2), solid=False); [box('oldwood', (x + s * w * .7, .07 + i * .115, z), (.04, .02, .5), solid=False) for s in (-1, 1)] if i else None
            solid(x, .06 + n * .058, z, w, .06 + n * .058, .5, 'wood')
        # sawdust
        for x, z, s in ((2.9, -.9, 1.1), (3.8, -.2, .7), (1.6, 2.3, .5)): cone('timber', (x, -.02, z), (x, .42 * s, z), .95 * s, .05, 14)
        table(-2.6, 3.1, 0, .8, .32); prop('motosserra', -2.7, .765, 3.1, 20); prop('jerrican', -1.7, 0, 3.0, 40); prop('capacete', -2.2, .765, 3.15, -30)
    # ---- log yard: a loose pile up the slope, held by two wedges, and a safe one
    for i, (y, z) in enumerate(((0, -1.05), (0, 0), (0, 1.05), (.88, -.52), (.88, .52))): pass
    for j, (dx, dy) in enumerate(((0, 0), (1.02, 0), (.51, .87))): log((-31.6 + dx, 1.9 + dy, 13.0), (-31.6 + dx, 1.9 + dy, 20.2), .50 - .03 * j) if 0 else None
    with at(-14.5, 1.3, 27.6, 4):
        for i, (y, z, r) in enumerate(((.44, -1.0, .44), (.40, -.1, .40), (.46, .82, .46), (1.16, -.55, .42), (1.18, .36, .40))): log((-3.4 + R.uniform(-.3, .3), y, z), (3.5 + R.uniform(-.3, .3), y, z), r, hard=False)
        solid(0, .45, -.1, 3.5, .45, 1.4, 'wood'); solid(0, 1.2, -.1, 3.4, .35, .9, 'wood')
    # ---- the truck waits, loaded
    prop('camiao', -21.5, 1.22, 13.4, 62); K.put(-21.5, 2.2, 13.4, 1.2, 1.1, 4.4, np.radians(62), 'metal')
    with at(-21.5, 1.22, 13.4, 62):
        for y, x, r in ((1.72, -.62, .44), (1.70, .30, .46), (2.42, -.16, .42)): log((x, y, -3.9), (x, y, 2.0), r, hard=False)
        for z in (-3.0, .4): [tube('steel', (s * 1.12, 1.2, z), (s * 1.12, 2.7, z), .035, 6) for s in (-1, 1)]
        # one of them is hollow, and not empty
        tube('dark', (.30, 1.70, -3.905), (.30, 1.70, -3.915), .30, 14, True); prop('taca', .30, 1.50, -3.975, 180, .85); box('sand', (.30, 1.45, -3.93), (.20, .05, .05), solid=False)
    # ---- canteen
    with at(4.5, 1.3, 14.5, 8):
        for x in (-3.4, 0, 3.4):
            for z in (-2.3, 2.3): tube('bark', (x, -.2, z), (x, 2.35, z), .075, 8); rod(x, 1.1, z, .08, 1.1, 'wood')
        roof('thatch', 3.8, 2.6, 2.3, 1.35, .7); box('thatch', (0, 2.27, 2.95), (4.4, .10, .10), solid=False); box('thatch', (0, 2.27, -2.95), (4.4, .10, .10), solid=False)
        for x in (-1.7, 1.7): table(x, 0, 90, 1.1, .42); [bench(x + s * .85, 0, 90, 1.1) for s in (-1, 1)]
        prop('panela', -1.7, .765, .4, 0, .62); [tube('stucco', (x, .765, z), (x, .80, z), .085, 12, True) for x, z in ((1.6, -.6), (1.8, .5), (-1.6, -.5))]; prop('garrafao', 1.75, .765, 0.0)
    with at(10.6, 1.3, 16.2, 0):  # the kitchen fire
        for i in range(9): a = i * 40 / 57.3; box('stone', (np.cos(a) * .62, .09, np.sin(a) * .62), (.13, .10, .11), i * 40 + 13, solid=False)
        tube('ember', (0, .02, 0), (0, .05, 0), .42, 12, True); [tube('bark', (np.cos(i) * .5, .05, np.sin(i) * .5), (np.cos(i + .3) * .06, .20, np.sin(i + .3) * .06), .05, 7, True) for i in (0, 1.3, 2.5, 3.9, 5.1)]
        prop('panela', 0, .30, 0); [tube('steel', (np.cos(a) * .55, 0, np.sin(a) * .55), (0, 1.35, 0), .016, 5) for a in (0, 2.1, 4.2)]; solid(0, .35, 0, .5, .35, .5, 'metal'); [log((1.5 + i * .27, .12 + .22 * (i % 2 > 5), -.9), (1.5 + i * .27, .12, .1), .11, hard=False) for i in range(3)]; bench(-.4, -1.35, 0, .6)
        prop('garrafao', 1.2, 0, 1.0); prop('balde', -1.1, 0, .7)
    # ---- where the workers sleep
    for x, z, y, r, tag in ((20, 12, 1.35, 90, 1), (24.5, 21.8, 1.45, 90, 2)):
        with at(x, y, z, r):
            hut(3.4, 2.4, 2.35, gaps_s=[(-.55, .55, 0, 2.08), (1.3, 2.5, 1.0, 1.75)], gaps_n=[(-2.4, -1.4, 1.0, 1.75), (1.2, 2.2, 1.0, 1.75)]); window_('x', -2.4, 1.3, 2.5, 1.0, 1.75, -1); window_('x', 2.4, -2.4, -1.4, 1.0, 1.75); window_('x', 2.4, 1.2, 2.2, 1.0, 1.75)
            leaf(-.55, -2.4, 0, 1.1, 2.05, 'tabua', 1); bunk(-2.3, 1.6, 0); bunk(2.35, 1.55, 0); bunk(-2.6, -1.2, 90); table(.2, 1.7, 0, .5, .3, .7); bulb(0, 2.0, 0); prop('garrafao', .3, .725, 1.7); box('cream', (2.7, .02, -.9), (.35, .01, .6), 12, solid=False)
    prop('caixa', 20.95, 1.35, 11.8, 90, 1.22); prop('merenda', 21.62, 2.095, 12.0, 80)  # Evaristo eats here, with his back to the door
    for x, z in ((14.6, 21.4), (19.4, 23.6)): tube('bark', (x, 1.1, z), (x, 3.0, z), .05, 7); rod(x, 1.6, z, .06, 1, 'wood')
    tube('dark', (14.6, 2.85, 21.4), (19.4, 2.85, 23.6), .006, 4)
    for t, m, w in ((.16, 'cblue', .30), (.32, 'cyellow', .28), (.52, 'cream', .34), (.70, 'cgreen', .28), (.86, 'pano', .40)): x, z = 14.6 + 4.8 * t, 21.4 + 2.2 * t; box('fabric' if m in ('cblue',) else m if m in ('cream', 'pano') else 'canvas', (x, 2.85 - .36, z), (w, .36, .008), -24.6, solid=False)
    # ---- the boss's house, on stilts, with a veranda towards the yard
    with at(12, 1.5, 39, 0):
        f = .85; deck(0, 1.1, 4.3, 2.75, f); deck(0, -2.55, 4.3, .92, f); [tube('bark', (x, -.3, z), (x, f - .05, z), .10, 8) for x in (-4.1, -1.4, 1.4, 4.1) for z in (-3.3, -1.5, 1.1, 3.7)]
        box('planks', (0, f - .06, .15), (4.35, .055, 3.68)); K.tri and None
        with at(0, f, 1.1, 0):
            hut(4.2, 2.6, 2.5, gaps_s=[(-.55, .55, 0, 2.08), (1.5, 3.1, .95, 1.8), (-3.1, -1.5, .95, 1.8)], gaps_n=[(2.2, 3.3, 0, 2.08), (-2.6, -1.2, 1.0, 1.8)], gaps_w=[(-.6, .8, 1.0, 1.8)], m='timber', rise=1.15, floor='planks')
            for a, b, z, o in ((1.5, 3.1, -2.6, -1), (-3.1, -1.5, -2.6, -1), (-2.6, -1.2, 2.6, 1)): window_('x', z, a, b, .95, 1.8, o)
            window_('z', 4.2, -.6, .8, 1.0, 1.8, 1); leaf(-.55, -2.6, 0, 1.1, 2.05, 'madeira', 1, name='casa'); leaf(3.3, 2.6, 180, 1.1, 2.05, 'madeira', 1, lock='chave', name='traseira')
            # office on one side, bed on the other
            wall('z', .9, .2, 2.55, m='timber', t=.035, h=2.5, foot=None); K.desk(-2.2, 1.5, 0, False); chair(-2.2, 2.15, 180); prop('radio', -2.75, .76, 1.55, 180); box('metal', (-3.85, .5, 1.0), (.28, .5, .32)); box('dark', (-3.565, .55, 1.0), (.005, .10, .03), solid=False); tube('brass', (-3.56, .62, 1.12), (-3.50, .62, 1.12), .045, 10, True); K.bookcase(-3.95, -1.2, 90, .75, 1.7, 4)
            box('walnut', (2.6, .22, 1.7), (.75, .22, .85)); box('cream', (2.6, .50, 1.7), (.72, .10, .82)); box('white', (2.6, .63, 2.3), (.5, .06, .18), solid=False); box('rug', (-1.6, .055, -.6), (1.5, .006, 1.0), solid=False); K.picture(-1.9, 1.65, 2.52, .55, .38, 180, ['cgreen', 'dark', 'brass', 'wood']); bulb(-1.6, 2.1, 0); bulb(2.5, 2.1, 0); prop('taca', 3.7, .05, -1.6, 30); prop('taca', 3.55, .05, -1.9, 10)
        # veranda
        for x in (-4.2, -1.35, 1.35, 4.2): box('oldwood', (x, f + 1.2, -3.4), (.05, 1.2, .05), solid=False)
        box('zinc', (0, f + 2.52, -2.62), (4.7, .02, 1.1), tilt=np.array([[1, 0, 0], [0, .985, .17], [0, -.17, .985]]), solid=False); box('oldwood', (0, f + 2.38, -3.4), (4.3, .05, .05), solid=False)
        for a, b in ((-4.2, -.75), (.75, 4.2)): box('oldwood', ((a + b) / 2, f + .92, -3.42), ((b - a) / 2, .035, .04), solid=False); box('oldwood', ((a + b) / 2, f + .50, -3.42), ((b - a) / 2, .025, .03), solid=False); solid((a + b) / 2, f + .45, -3.42, (b - a) / 2, .5, .05, 'wood')
        for x in (-4.25, 4.25): box('oldwood', (x, f + .92, -2.5), (.04, .035, .92), solid=False); solid(x, f + .45, -2.5, .05, .5, .92, 'wood')
        with at(2.6, f, -1.93, 0): box('walnut', (0, .34, 0), (.42, .02, .26)); [box('walnut', (i * .36, .16, j * .20), (.02, .16, .02), solid=False) for i in (-1, 1) for j in (-1, 1)]
        prop('cadeirao', 3.55, f, -2.3, -80); prop('cadeirao', 1.75, f, -2.0, 60)
        for i in range(5): box('oldwood', (0, .085 + i * .17, -4.55 + i * .235), (.72, .025, .14), solid=False)
        for s in (-1, 1): box("oldwood", (s * .74, .40, -4.0), (.03, .10, .72), tilt=np.array([[1, 0, 0], [0, .81, .586], [0, -.586, .81]]), solid=False)
        deck(0, -4.07, .62, .74, f, 0, 90)
        for i in range(5): box('oldwood', (2.75, .085 + i * .17, 5.05 - i * .235), (.6, .025, .14), solid=False)
        deck(2.75, 4.5, .66, .60, 0, f, 90)
    # ---- generator, drums, tower, stores
    with at(0, 1.6, 47.2, 0):
        [tube('bark', (x, -.2, z), (x, 2.3, z), .07, 8) for x in (-1.9, 1.9) for z in (-1.4, 1.4)]; [rod(x, 1.1, z, .07, 1.1, 'wood') for x in (-1.9, 1.9) for z in (-1.4, 1.4)]; roof('zinc', 2.1, 1.5, 2.3, .5, .3); wall('x', 1.4, -1.9, 1.9, t=.04, m='planks', h=2.2, foot=None); prop('gerador', .2, 0, .1); solid(.2, .5, .1, .85, .5, .42, 'metal'); box('metal', (-1.35, 1.35, 1.30), (.22, .30, .06)); box('red', (-1.35, 1.32, 1.235), (.03, .05, .012), solid=False)
        prop('tambor', 2.9, 0, .6); prop('tambor', 3.4, 0, .1, 40); prop('tambor', 2.8, 0, -.2, 100); [rod(x, .44, z, .29, .44, 'metal') for x, z in ((2.9, .6), (3.4, .1), (2.8, -.2))]; prop('jerrican', -2.5, 0, .3, 15); prop('jerrican', -2.55, 0, .75, -20)
    with at(-44, 1.7, 13, 20):
        for x in (-1, 1):
            for z in (-1, 1): tube('bark', (x * 1.25, -.3, z * 1.25), (x * .95, 6.4, z * .95), .11, 9)
        for y in (1.2, 3.0): [tube('oldwood', (a * 1.15, y, b * 1.15), (c * 1.1, y + 1.5, d * 1.1), .04, 6) for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
        solid(0, 1.4, 0, 1.3, 1.4, 1.3, 'wood'); box('planks', (0, 4.35, 0), (1.25, .05, 1.25)); deck(0, 0, 1.2, 1.2, 4.4); [box('oldwood', (0, 4.4 + h, s * 1.2), (1.2, .04, .03), solid=False) for h in (.5, .95) for s in (-1, 1)]; [box('oldwood', (s * 1.2, 4.4 + h, 0), (.03, .04, 1.2), solid=False) for h in (.5, .95) for s in (-1, 1)]
        [solid(0, 4.75, s * 1.2, 1.2, .35, .04, 'wood') for s in (-1, 1)]; [solid(s * 1.2, 4.75, 0, .04, .35, 1.2, 'wood') for s in (-1, 1)]; roof('thatch', 1.3, 1.3, 6.35, .8, .35); [box('oldwood', (.3, .25 + i * .36, -1.42 + i * .02), (.22, .02, .02), solid=False) for i in range(12)]; [tube('oldwood', (.3 + s * .24, 0, -1.45), (.3 + s * .24, 4.6, -1.22), .03, 6) for s in (-1, 1)]
    K.container(-9.5, 6.6, 12, 'cblue', y=1.12)
    with at(-9.5, 1.12, 6.6, 12): prop('cadeado', 3.07, 1.2, 0, 90)
    for x, z, r in ((-4.2, 7.6, 0), (-3.7, 8.1, 50), (-4.3, 8.4, 20)): prop('tambor', x, 1.25, z, r); rod(x, 1.7, z, .29, .44, 'metal')
    for x, z, r, s in ((-13.4, 9.5, 10, (.5, .4, .45)), (-14.3, 9.2, -8, (.4, .35, .4))): K.crate(x, g(x, z) - .02, z, s, r)
    # ---- cages for the animals, under a tarpaulin
    with at(33, 1.7, 31, -10):
        [tube('bark', (x, -.2, z), (x, 2.5 if z > 0 else 2.1, z), .06, 7) for x in (-3.6, 3.6) for z in (-2.3, 2.3)]; box('tarp', (0, 2.32, 0), (3.9, .012, 2.6), tilt=np.array([[1, 0, 0], [0, .996, -.087], [0, .087, .996]]), solid=False)
        for x, z, r in ((-2.6, 1.3, 0), (-.9, 1.45, 4), (.9, 1.35, -3), (2.6, 1.4, 2), (-2.7, -1.2, 88)): prop('jaula', x, 0, z, r); solid(x, .5, z, .62, .5, .52, 'metal')
        K.crate(1.9, 0, -1.4, (.45, .4, .4), 12); K.crate(2.7, 0, -1.2, (.35, .3, .35), -20); prop('balde', .6, 0, -.6)
    # ---- the bridge
    with at(-36, 0, -16, 0):
        deck(0, 0, 2.05, 9.2, .32); box('oldwood', (-1.5, -.02, 0), (.16, .20, 9.3), solid=False); box('oldwood', (1.5, -.02, 0), (.16, .20, 9.3), solid=False); solid(0, .0, 0, 2.05, .30, 9.2, 'wood')
        for z in np.arange(-9.1, 9.2, .30): box('timber' if R.random() < .3 else 'planks', (R.uniform(-.05, .05), .24, z), (2.05, .045, .135), R.uniform(-1, 1), solid=False)
        for s in (-1, 1):
            for z in np.arange(-9, 9.1, 3): box('oldwood', (s * 2.0, .75, z), (.06, .55, .06), solid=False)
            box('oldwood', (s * 2.0, 1.22, 0), (.04, .05, 9.1), solid=False); box('oldwood', (s * 2.0, .80, 0), (.03, .035, 9.1), solid=False); solid(s * 2.02, .8, 0, .05, .5, 9.1, 'wood')
        for z in (-3.6, 0, 3.6): [tube('bark', (s * 1.4, -3.6, z), (s * 1.4, 0, z), .17, 9) for s in (-1, 1)]
    for z, s in ((-25.6, 1), (-6.4, -1)): deck(-36, z, .55, 2.05, .32 if s < 0 else g(-36, z) + .02, g(-36, z) + .02 if s < 0 else .32, -90)
    # ---- a giant that fell across the river
    a, b = np.array([9.4, .0, -.4]), np.array([4.2, .0, -15.0]); a[1], b[1] = g(a[0], a[2]) + .25, g(b[0], b[2]) + .30; log(a, b, .62, hard=False); d = b - a; c = (a + b) / 2; L = np.hypot(d[0], d[2]); an = np.degrees(np.arctan2(-d[2], d[0])); K.deck(c[0], c[2], L / 2, .40, a[1] + .60, b[1] + .60, an); solid(c[0], c[1] - .1, c[2], L / 2, .5, .45, 'wood', np.radians(an))
    for t, s in ((0, -1), (1, 1)): q = (a + d / np.linalg.norm(d) * (t * np.linalg.norm(d) + s * .7)); K.deck(q[0], q[2], .85, .5, *(sorted if s < 0 else lambda v: sorted(v, reverse=True))([g(q[0] + d[0] / L * s * .8, q[2] + d[2] / L * s * .8) + .02, (a if s < 0 else b)[1] + .60]), an)
    for t in (.28, .55, .8): p = a + d * t; n = np.array([d[2], 0, -d[0]]) / L; tube('bark', p, p + n * R.choice([-1, 1]) * 1.6 + [0, .9, 0], .09, 7)
    # ---- the pier where he makes his calls
    with at(24, 0, -6.9, 0):
        deck(0, 0, .95, 2.7, -.55); box('planks', (0, -.62, 0), (.95, .05, 2.7)); [tube('bark', (x, -3.4, z), (x, -.1 if z < 0 else -.6, z), .08, 8) for x in (-.9, .9) for z in (-2.5, 0, 2.4)]; box('oldwood', (.9, .42, -1.2), (.03, .03, 1.4), solid=False)
    deck(24, -3.55, .75, .95, g(24, -2.8) + .02, -.55, 90); prop('canoa', 26.0, WATER - .10, -8.4, 75)
    # ---- gate on the road
    with at(-54, .35, -56, 0):
        with at(-1.0, 0, 0, 0): box('concrete', (2.9, .5, 0), (.22, .5, .22)); box('concrete', (-2.7, .45, 0), (.14, .45, .14))
        with at(4.6, 0, -.6, 90):
            hut(1.3, 1.2, 2.2, gaps_n=[(-.9, .9, .95, 1.8)], gaps_w=[(-.5, .5, 0, 2.08)], rise=.45); chair(-.5, -.3, 40); table(.3, .75, 0, .6, .26); bulb(0, 1.9, 0)
        for i, (x, w_) in enumerate(((-4.3, .42), (-3.3, .36), (-3.8, .30))): box('dark', (x, .22 + (.44 if i == 2 else 0), 1.4), (w_, .21, .26), 4 * i, solid=False); [box('steel', (x + s * w_ * .96, .22 + (.44 if i == 2 else 0), 1.4), (.015, .20, .27), 4 * i, solid=False) for s in (-1, 1)]
        solid(-3.8, .35, 1.4, 1.0, .40, .28, 'metal')
    studio()
    # ---- the village on the south bank: people were here long before the camp
    for kind, x, z, r in VILLAGE:
        with at(x, .66, z, r):
            hx, hz = dict(bar=(5.0, 3.4), shop=(3.6, 3.2)).get(kind, (3.2, 2.6)); K.deck(0, .5, hx, hz + .8, 0); box('mud', (0, -.24, .5), (hx + .2, .24, hz + .9), skip='d', solid=False)
            dict(bar=lambda: venda.bar(m='creme', foot='teal', top='thatch', rise=1.5, floor='planks'), shop=lambda: venda.shop(m='ocre', foot='dirty', top='zinc', rise=.7, floor='planks'), healer=lambda: (venda.home(m='mud', top='thatch', back=False), healer()), hunter=lambda: venda.home(m='planks', top='thatch'), home=lambda: venda.home(m='caiado', top='zinc', back=False), home2=lambda: venda.home(m='terracotta', top='zinc', back=False))[kind]()
    for x, z, m, w, r in ((24.0, -58.8, 'cgreen', 'fruta', 10),):
        with at(x, g(x, z), z, r): venda.stand(m, 1.3, w)
    y = g(32.6, -60.2)
    with at(32.6, y, -60.2, 0):
        [box('stone', (np.cos(a) * .62, .07, np.sin(a) * .62), (.15, .10, .12), np.degrees(a), solid=False) for a in np.linspace(0, 6.283, 9)[:-1]]; [tube('bark', (np.cos(a) * .55, .06, np.sin(a) * .55), (0, .30, 0), .05, 5) for a in (.4, 1.6, 2.9, 4.1, 5.3)]; tube('ember', (0, .03, 0), (0, .05, 0), .34, 12, True); prop('panela', .05, .30, 0, 0, .8)
        for a in (.5, 2.4, 3.9, 5.4): log((np.cos(a) * 2.0 - .7 * np.sin(a), .20, np.sin(a) * 2.0 + .7 * np.cos(a)), (np.cos(a) * 2.0 + .7 * np.sin(a), .20, np.sin(a) * 2.0 - .7 * np.cos(a)), .20)
    for i in range(12): x, z = 38.6 + (i % 4) * .27, -56.6 + .03 * i; y = g(x, z) + .10 + .2 * (i // 4); tube('bark', (x, y, z - .5), (x, y, z + .5), .10, 6, True)
    y = g(27.4, -66.4); tube('cream', (24.4, y + 1.8, -66.6), (28.8, y + 1.8, -66.2), .008, 4); [tube('bark', (x, y - .3, z), (x, y + 1.95, z), .04, 6) for x, z in ((24.4, -66.6), (28.8, -66.2))]; [box(m, (24.9 + i * .8, y + 1.42, -66.55 + i * .07), (.28, .36, .012), -5, solid=False) for i, m in enumerate(('cyellow', 'white', 'cred', 'cblue'))]
    # ---- what has come from town: water on a tower, panels for the telephones, motorcycles, a second stall
    with at(47.6, g(47.6, -60.4), -60.4, 0):
        [tube('steel', (a * .8, -.3, b * .8), (a * .7, 3.0, b * .7), .05, 6) for a in (-1, 1) for b in (-1, 1)]; [tube('steel', (-.76, y, b * .76), (.76, y, b * .76), .03, 5) for y in (1.2, 2.4) for b in (-1, 1)]; box('steel', (0, 3.02, 0), (.85, .04, .85), solid=False); B.tanque(0, 3.06, 0, 1.3, 'black'); solid(0, 1.2, 0, .85, 1.5, .85, 'metal'); tube('steel', (.8, .0, -.9), (.8, 1.0, -.9), .025, 6); box('concrete', (.8, .06, -1.1), (.4, .10, .35), solid=False)
    B.painel(26.0, g(26.0, -73.4) + .02, -73.4, 180, 3)
    for i, (x, z) in enumerate(((36.6, -66.2), (37.8, -66.0))): B.carro('mota', x, z, 160 + 12 * i, g(x, z) + .02)
    with at(14.4, g(14.4, -62.6), -62.6, 96): venda.stand('cblue', 1.2, 'garrafas')
    # ---- and to the camp: an office in a white container with a dish, masts with a panel over the lamp
    with at(-31.6, g(-31.6, 24.8), 24.8, 104):
        box('concrete', (0, .06, 0), (3.1, .16, 1.3), skip='d', solid=False); box('cwhite', (0, 1.45, 0), (3.0, 1.30, 1.2)); box('teal', (0, 2.60, 0), (3.02, .14, 1.22), solid=False); box('teal', (0, .30, 0), (3.02, .10, 1.22), solid=False)
        with B.side(3.0, 1.2, 'f'): B.vidraca(-1.2, 1.55, .85, .5); box('dark', (1.4, 1.22, .02), (.46, 1.0, .02), solid=False); box('steel', (1.05, 1.2, .06), (.02, .10, .03), solid=False); B.ar(.35, 2.1)
        B.prato(2.2, 2.75, 0, 40); B.painel(-1.2, 2.75, 0, 0, 3)
    # ---- stumps and fallen timber
    for x, z, r in ((25, 60.5, .5), (18.5, 53, .42), (36, 51, .55), (30, 61.5, .38), (21, 59, .36), (14.5, 57, .5), (38.5, 60.5, .4), (-1, 27, .45), (-8.5, 30.4, .38), (6, 28, .5), (-24, 21, .4), (-37, 9, .45), (25, 28, .4), (36, 24, .42), (4, 5.8, .4), (-17, 3, .38)): stump(x, z, r, R.uniform(.35, .7))
    for x, z, a, L, r in ((-6, -28, 20, 7, .38), (30, -26, 70, 6, .34), (48, -14, 10, 8, .42), (-42, -46, 100, 6, .32), (14, -52, -30, 7, .36), (-22, -46, 50, 6, .34), (60, -36, 120, 5, .30), (46, 44, 80, 6, .36), (54, 6, 30, 6.5, .38), (-50, 30, 60, 7, .4), (-28, 52, 15, 6, .34), (22, 48.5, 155, 6.5, .42), (-58, -8, 40, 6, .33), (0, -66, 75, 6, .35)):
        q = np.radians(a); d = np.array([np.cos(q), 0, -np.sin(q)]) * L / 2; p = np.array([x, 0, z]); a_, b_ = p - d, p + d; a_[1], b_[1] = g(a_[0], a_[2]) + r * .55, g(b_[0], b_[2]) + r * .55; log(a_, b_, r)
    # ---- trunks and limits
    for k, r, h in (('gigante', 1.0, 12), ('alto', .27, 8), ('fino', .07, 4), ('dendem', .19, 3)):
        for x, z, _, s, _ in FLORA[k]:
            if max(abs(x), abs(z)) < 77: rod(x, g(x, z) + h * s / 2, z, r * s, h * s / 2, 'bark')
    for sd in (-1, 1):
        n = 0
        for a, b in zip(RIVER[:-1], RIVER[1:]):
            d = b - a; L = np.hypot(*d); m = (a + b) / 2 + np.array([-d[1], d[0]]) / L * sd * 3.7
            if abs(m[0]) > 78 or np.hypot(m[0] - 56, m[1] + 24.5) < 4.6: continue
            solid(m[0], -2.2, m[1], L / 2 + .25, 1.6, .25, 'edge', np.arctan2(-d[1], d[0]))
    for x, z, hx, hz in ((-75.5, 0, .5, 76), (75.5, 0, .5, 76), (0, -77.5, 76, .5), (0, 75.5, 76, .5)): solid(x, 5, z, hx, 14, hz, 'edge')
    K.quad('water', np.array([(-110, WATER, -60), (-110, WATER, 40), (110, WATER, 40), (110, WATER, -60)], float), np.array([0, 1., 0]), np.array([(-110, -60), (-110, 40), (110, 40), (110, -60)], float) / 3)

PLACE = dict(sources=[dict(kind='rio', at=[8, -1.6, -16], r=30), dict(kind='rio', at=[-36, -1.6, -16], r=30), dict(kind='rio', at=[52, -1.6, -20], r=30), dict(kind='gerador', at=[0, .6, 47], r=20), dict(kind='serra', at=[-20, 1, 37], r=34), dict(kind='fogo', at=[10.6, .4, 16.2], r=9)], roofs=[(-28, -12, 32.5, 41.5), (0, 9, 11.4, 17.6), (15.5, 24.5, 9, 15), (20, 29, 18.8, 24.8), (8, 16, 37.4, 42.8)], build=camp, H=2.8, sun=(.62, .56, -.40), sunE=9.6, sunC=(1., .84, .62), sky=(.95, 1.12, 1.30), scale=4., look=(.37, 4.5, .25, .115, 1.0), backdrop=3, shadow=[0, 6, 0, 84, 84], inside=(-75, 75, -77, 75), heavy=(-2, 1.6, 6, 0), cell=.4, reach=46., fog=(.105, .150, .108, .0088), tints=[(.74, .70, .64), (.86, .76, .70), (.72, .76, .62)], water=WATER,
    zones=[(-24.3, -15.7, 33, 41, 3), (7.6, 16.4, 37.3, 42.9, 2), (14, 30, 8, 26, 4), (-75, 75, -30, 2, 0), (-36, 48, 2, 64, 1), (-90, 90, -90, 90, 5)], eyes=[(12, .6, -10), (-6, 3.2, 20), (10.4, 4.1, 39.6), (-20, 3.2, 35.2), (20, 3.0, 12), (7, 2.4, -48)],
    ground=ground, extent=(-105, 105, -105, 105, 1.25), groundpx=640, splat=splat, splatpx=1536, layers=['litter', 'mud', 'moss'], tiles=['litter', 'mud', 'moss', 'bark', 'planks'], flora=FLORA, floraextent=(-105, 105, -105, 105), soil=(.085, .060, .034),
    probes=[dict(box=(-75, 75, -77, 75), step=2.5, ys=(.4, 1.5, 4., 10.)), dict(box=(7.6, 16.4, 34.4, 43), step=.8, ys=(.4, 1.3, 2.1)), dict(box=(17.4, 22.6, 8.4, 15.6), step=.9, ys=(.4, 1.3, 2.0)), dict(box=(22, 27, 18.2, 25.4), step=.9, ys=(.4, 1.3, 2.0))],
    far=lambda c: np.where(np.maximum(np.abs(c[:, 0]), np.abs(c[:, 2])) > 70, .3, 1.) * np.where((np.abs(c[:, 0] + 36) < 3) & (np.abs(c[:, 2] + 16) < 10), .6, 1.))
