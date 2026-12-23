"""Serra da Leba, ten to six in the morning: the general's house on the edge of the plateau.

+z is north, +x the west, where the ground ends and the road goes down in loops. The sun comes up on the other side,
behind the gate, so the house and the acacias throw their shadows towards the drop."""
import numpy as np
import level as K
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, seat, pot, picture, lamp, desk, bookcase, bench, table, hut, window_, quad, smooth as sm, value

R = np.random.default_rng(57); rs = np.random.default_rng(12)
def rim(z):
    """Where the plateau ends."""
    z = np.asarray(z, float); return 43.5 + 3.2 * value(z / 23, 0 * z, 5) + 1.1 * value(z / 6, 0 * z, 6) - 5.0 * sm(-14, -52, z) + 2.0 * sm(24, 54, z)
def flat_(x, z):
    """How level it has to be: under the house, the drive and the yard."""
    b = lambda x0, x1, z0, z1, m=5.: np.minimum(sm(x0 - m, x0, x), sm(x1 + m, x1, x)) * np.minimum(sm(z0 - m, z0, z), sm(z1 + m, z1, z)); return np.max([b(-15, 15, -12, 35), b(-3, 3, -56, -8, 3), b(-40, -20, -10, 32), b(-70, 60, -54, -46, 3), b(12, 47, 11, 17, 3), b(-46, -40, 24, 30, 2)], 0)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); h = .75 * value(x / 24, z / 24, 1) + .22 * value(x / 7, z / 7, 2) + .05 * value(x / 2.1, z / 2.1, 3); h = h * (1 - flat_(x, z)) - .04; d = x - rim(z)
    h = np.where((x > -7.5) & (x < 1.5) & (z > 26.5) & (z < 30.5), -1.25, h); cliff = 26 * sm(-.4, 7.5, d) + 11 * np.clip(d - 7.5, 0, 40) / 7.5 + 2.2 * value(z / 4.6, x / 9, 8) * sm(0, 3, d); return h - cliff
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    n = .5 * value(x / 4.1, z / 4.1, 7) + .35 * value(x / 1.3, z / 1.3, 8); road = np.max([sm(3.3, 2.5, np.abs(x) + .5 * n) * (z < -9), sm(4.0, 3.2, np.abs(z + 50) + .5 * n), sm(1.0, .2, np.hypot(x, z + 4) - 7.2 + .6 * n) * (z < 6), sm(1.0, .1, np.abs(x + 29) - 8.6 + n) * sm(1., .1, np.abs(z - 1) - 8.4 + n), sm(1.3, .5, np.abs(z - 14.2 - .8 * value(x / 7, 0, 4)) + .5 * n) * (x > 12) * (x < 46), sm(1.1, .4, np.abs(x - rim(z) + 4.4) + .6 * n) * (z < 13)], 0)
    grass = np.clip(sm(-.15, .45, n) * .85 + .25, 0, 1) * (1 - road); lawn = np.clip(np.minimum(sm(15.5, 14.5, np.abs(x)), np.minimum(sm(-9, -8, z), sm(36, 35, z))) * (1 - road), 0, 1); return np.stack([np.clip(road * 1.0, 0, 1), np.clip(np.maximum(lawn, grass * .35), 0, 1), 0 * n], -1)

row = lambda P, s0, s1: np.column_stack([np.array(P, float).reshape(-1, 2), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
KEEP = [(0, -30, 4.6, 28), (0, 14, 17, 26), (-29, 6, 12.5, 14), (0, -50, 80, 5), (-52, -36, 11, 8.5), (30, 14.4, 17, 2.4), (-34, 27, 9.5, 9), (-28, 39, 10, 6)]
def open_(x, z, m=0.): return all((abs(x - a) > c + m) or (abs(z - b) > d + m) for a, b, c, d in KEEP) and x < float(rim(z)) - 1.6 - m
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
    return dict(acacia=row(ac, .72, 1.28), arbusto=row(bush[:70], .45, 1.05), folha=row(beds[::2], .4, .62), feto=row(beds[1::2], .5, .7), alto=row([(-45, -16), (-47, -8), (-45.5, 2), (-47, 10), (-45, 18), (-47.5, 38), (-44, 45), (-30, 49), (-10, 50.5), (8, 51.5), (24, 50)], .5, .72), capim=row(grass + edge, .45, 1.1), moita=row(bush[70:], .5, 1.1))
FLORA = plants()

def house():
    """The rooms: hall, living room and kitchen in front, study, bedroom and bath behind, terrace and pool to the north."""
    H = 3.; K.H = H; W = 'stucco'; w = dict(m=W, foot='white')
    [room('stone', None, *q) for q in ((-14, 14, 24, 26.6), (-14, 14, 31, 34), (-14, -7.72, 26.6, 31), (1.72, 14, 26.6, 31), (-14, -12, 7, 24), (12, 14, 7, 24), (-12, 12, 6.2, 8))]
    # house
    room('marble', W, -2.5, 2.5, 8, 13); room('parquet', W, 2.5, 12, 8, 17); room('marble', W, -12, -2.5, 8, 15); room('parquet', W, -1.2, 1.2, 13, 24); room('stone', W, 1.2, 2.5, 13, 17); room('parquet', W, 1.2, 12, 17, 24); room('parquet', W, -12, -4.5, 15, 24); room('marble', W, -4.5, -1.2, 15, 19.5); room('parquet', W, -4.5, -1.2, 19.5, 24); room('marble', W, -2.5, -1.2, 13, 15)
    S = [(-10.6, -7.6, .9, 2.3), (-6.4, -4.0, .9, 2.3), (-1.0, 1.0, 0, 2.4), (4.0, 7.0, .1, 2.6), (8.0, 11.0, .1, 2.6)]; wall('x', 8, -12, 12, S, **w)
    N = [(-9.6, -7.0, 0, 2.5), (-.95, .95, 0, 2.5), (6.6, 9.4, 0, 2.5)]; wall('x', 24, -12, 12, N, **w)
    wall('z', -12, 7.9, 24.1, [(11.8, 12.8, 0, 2.1), (17.5, 20.5, .8, 2.4)], **w); wall('z', 12, 7.9, 24.1, [(9.4, 12.4, .5, 2.5), (13.4, 16.0, .5, 2.5), (18.4, 21.4, .7, 2.4)], **w)
    wall('z', 2.5, 8.1, 16.9, [(9.4, 12.0, 0, 2.4)], **w); wall('z', -2.5, 8.1, 14.9, [(9.6, 10.8, 0, 2.2)], **w); wall('x', 13, -2.4, 2.4, [(-1.05, 1.05, 0, 2.4)], **w)
    wall('z', 1.2, 13.1, 23.9, [(14.0, 15.0, 0, 2.1), (19.0, 20.0, 0, 2.1)], **w); wall('z', -1.2, 13.1, 23.9, [(16.4, 17.4, 0, 2.1), (21.0, 22.0, 0, 2.1)], **w); wall('x', 17, 1.3, 11.9, **w); wall('x', 15, -11.9, -1.3, **w)
    wall('z', -4.5, 15.1, 23.9, [(17.6, 18.6, 0, 2.1), (21.4, 22.4, 0, 2.1)], **w); wall('x', 19.5, -4.4, -1.3, **w)
    for a, b, y0, y1 in S:
        if y0: window('x', 8, a, b, y0, y1, -1, 'black', 'stone', y0 > .5)
    for a, b, y0, y1 in N: frame('x', 24, a, b, y1, 'black')
    for a, b, y0, y1 in ((9.4, 12.4, .5, 2.5), (13.4, 16.0, .5, 2.5), (18.4, 21.4, .7, 2.4)): window('z', 12, a, b, y0, y1, 1, 'black', 'stone', False)
    window('z', -12, 17.5, 20.5, .8, 2.4, -1, 'black', 'stone', False); frame('z', -12, 11.8, 12.8, 2.1, 'black'); frame('x', 8, -1, 1, 2.4, 'black'); frame('z', 2.5, 9.4, 12, 2.4, 'white'); frame('z', -2.5, 9.6, 10.8, 2.2, 'white'); frame('x', 13, -1.05, 1.05, 2.4, 'white')
    for z in (14, 19): frame('z', 1.2, z, z + 1, 2.1, 'white')
    for z in (16.4, 21): frame('z', -1.2, z, z + 1, 2.1, 'white')
    for z in (17.6, 21.4): frame('z', -4.5, z, z + 1, 2.1, 'white')
    # living room
    seat(7.4, 10.2, 0, 'cream', 1.25); seat(5.0, 12.2, 90, 'cream', .85); seat(9.8, 12.4, -90, 'cream', .85); box('rug', (7.4, .006, 12.2), (2.0, .006, 1.5), solid=False); box('walnut', (7.4, .36, 12.2), (.65, .025, .38)); [box('black', (7.4 + a * .55, .17, 12.2 + b * .3), (.02, .17, .02), solid=False) for a in (-1, 1) for b in (-1, 1)]
    for x, z, c in ((6.8, 10.05, 'rug'), (8.1, 10.05, 'navy'), (4.8, 11.7, 'navy')): box('fabric' if c == 'navy' else c, (x, .64, z), (.18, .16, .06), rs.uniform(-15, 15), solid=False)
    box('stone', (7.4, 1.5, 16.72), (1.1, 1.5, .18)); box('black', (7.4, .48, 16.53), (.55, .34, .012), solid=False); box('walnut', (7.4, 1.12, 16.48), (1.2, .04, .14), solid=False); picture(7.4, 1.95, 16.52, .55, .4, 180, ['navy', 'rug', 'brass', 'dark']); [tube('walnut', (7.1 + i * .16, .22, 16.50), (7.35 + i * .16, .22, 16.50), .035, 7, True) for i in range(3)]
    bookcase(4.4, 16.72, 180); bookcase(10.4, 16.72, 180); bookcase(2.72, 14.6, 90)
    box('black', (11.2, .62, 13.0), (.32, .62, .75)); box('black', (10.75, .72, 13.0), (.16, .02, .70), solid=False); [box('white', (10.70, .742, 12.36 + i * .0915), (.10, .006, .042), solid=False) for i in range(15)]; box('walnut', (10.2, .46, 13.0), (.18, .03, .34))
    box('walnut', (3.0, .45, 9.0 - .35), (.35, .45, .22)); box('dark', (3.0, .95, 8.65), (.24, .05, .18), solid=False); tube('black', (3.0, 1.0, 8.65), (3.0, 1.008, 8.65), .14, 18, True)
    for x, z in ((11.3, 8.6), (2.95, 12.6), (11.4, 16.3)): pot(x, z, 1.25)
    for x, z in ((5.0, 9.2), (9.8, 14.6)): tube('brass', (x, 0, z), (x, 1.45, z), .012, 6); cone('cream', (x, 1.45, z), (x, 1.75, z), .20, .13, 14); tube('lampw', (x, 1.52, z), (x, 1.60, z), .04, 8, True); box('black', (x, .012, z), (.13, .012, .13), solid=False)
    # kitchen
    box('white', (-9.0, .44, 14.62), (2.6, .44, .30)); box('marble', (-9.0, .90, 14.60), (2.62, .02, .33)); box('white', (-9.6, 1.85, 14.76), (1.9, .36, .17)); box('steel', (-6.05, 1.0, 14.60), (.36, 1.0, .33)); box('dark', (-6.05, 1.2, 14.265), (.34, .003, .003), solid=False); box('black', (-8.0, .924, 14.60), (.30, .004, .24), solid=False); box('steel', (-10.2, .923, 14.60), (.32, .004, .22), solid=False); tube('steel', (-10.2, .92, 14.82), (-10.2, 1.22, 14.82), .013, 8); tube('steel', (-10.2, 1.22, 14.82), (-10.2, 1.22, 14.62), .011, 8, True)
    [box('dark', (-11.4 + i * .6, .46, 14.318), (.003, .38, .002), solid=False) for i in range(9)]; box('walnut', (-7.4, .45, 11.6), (1.3, .45, .45)); box('marble', (-7.4, .92, 11.6), (1.4, .025, .55)); [(tube('steel', (-8.4 + i * .7, 0, 10.7), (-8.4 + i * .7, .66, 10.7), .02, 8), tube('walnut', (-8.4 + i * .7, .66, 10.7), (-8.4 + i * .7, .70, 10.7), .17, 14, True), solid(-8.4 + i * .7, .35, 10.7, .14, .35, .14, 'wood')) for i in range(4)]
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
    [box(W, c, h, solid=False) for c, h in (((0, 3.62, 7.86), (12.3, .28, .14)), ((0, 3.62, 24.14), (12.3, .28, .14)), ((-12.16, 3.62, 16), (.14, .28, 8.3)), ((12.16, 3.62, 16), (.14, .28, 8.3)))]; box(W, (-2.2, 4.75, 14.6), (4.6, 1.5, 4.2), solid=False); box('stone', (-2.2, 6.3, 14.6), (5.2, .09, 4.8), solid=False); box('glass', (-2.2, 4.85, 10.38), (3.2, .75, .02), solid=False); box('glass', (2.42, 4.85, 14.6), (.02, .75, 2.8), solid=False); [box('black', (-5.4 + i * 1.6, 4.85, 10.36), (.03, .78, .03), solid=False) for i in range(5)]
    # porch
    [(box('walnut', (x, 1.45, 5.2), (.09, 1.45, .09)),) for x in (-2.6, 2.6)]; box('stone', (0, 2.98, 6.4), (3.0, .10, 1.65), solid=False); box('stone', (0, .02, 5.9), (3.0, .05, 1.4), solid=False); [pot(x, 5.0, 1.6) for x in (-3.4, 3.4)]
    # the pump of the pool, and the bare wire
    box('metal', (4.4, .45, 33.2), (.34, .45, .30)); tube('dark', (4.4, .06, 32.9), (2.2, .05, 31.4), .018, 6); tube('steel', (1.9, .0, 29.4), (1.9, .95, 29.4), .025, 8); tube('steel', (1.9, .0, 28.2), (1.9, .95, 28.2), .025, 8); tube('steel', (1.9, .95, 28.2), (1.9, .95, 29.4), .025, 8); [tube('steel', (1.9, .95, z), (1.2, .1, z), .025, 8) for z in (28.2, 29.4)]
    for x in np.arange(-13.6, 14, 1.7): box('steel', (x, .5, 34), (.02, .5, .02), solid=False)
    tube('steel', (-14, 1.0, 34), (14, 1.0, 34), .022, 8); solid(-7.8, .5, 34, 6.2, .5, .05, 'metal'); solid(8.6, .5, 34, 5.4, .5, .05, 'metal')

def garden():
    """Gate, drive and fountain; garage, the house of the staff, kitchen garden, the general's viewpoint over the drop."""
    # wall and gate
    st = dict(m='pedra_', h=1.7, foot=None, t=.22); [wall('x', -44, a, b, **st) for a, b in ((-42, -2.7), (2.7, 38.4))]; wall('z', -42, -44, 24.4, **st); wall('z', -42, 27.4, 50, **st); wall('x', 50, -42, 45.5, **st); [box('stucco', (s * 3.0, 1.35, -44), (.38, 1.35, .38)) for s in (-1, 1)]; [box('stone', (s * 3.0, 2.75, -44), (.46, .06, .46), solid=False) for s in (-1, 1)]; [tube('lantern', (s * 3.0, 2.81, -44), (s * 3.0, 3.05, -44), .10, 10, True) for s in (-1, 1)]
    # gate leaves folded open against the drive
    for s in (-1, 1): box('black', (s * 2.62, .95, -42.4), (.03, .06, 1.3), solid=False); box('black', (s * 2.62, 1.75, -42.4), (.03, .04, 1.3), solid=False); [box('black', (s * 2.62, .95, -43.6 + i * .22), (.014, .85, .014), solid=False) for i in range(12)]; solid(s * 2.62, .9, -42.4, .05, .9, 1.3, 'metal')
    with at(5.6, 0, -40.6, 0): k = dict(m='stucco', h=2.6, foot=None, t=.08); wall('x', -1.5, -1.4, 1.4, [(-.9, .9, 1.0, 2.0)], **k); wall('x', 1.5, -1.4, 1.4, **k); wall('z', -1.4, -1.4, 1.4, [(-.2, .8, 0, 2.06)], **k); wall('z', 1.4, -1.4, 1.4, [(-.7, .7, 1.0, 2.0)], **k); box('stone', (0, 2.68, 0), (1.8, .07, 1.9)); box('walnut', (0, .95, -1.15), (1.1, .02, .26)); chair(0, -.3, 180); tube('lampw', (0, 2.5, 0), (0, 2.58, 0), .08, 10, True); leaf(-1.4, -.2, -90, 1.0, 2.04, 'madeira', -1, name='guarita'); room('floor', None, -1.4, 1.4, -1.5, 1.5, y=.02)
    # stones along the drive, fountain
    for z in np.arange(-41, -12, 1.5): [box('stone', (s * 3.05, .05, z), (.10, .11, .30), R.uniform(-8, 8), solid=False) for s in (-1, 1)]
    for z in (-34, -26, -18): [(tube('dark', (s * 3.7, 0, z), (s * 3.7, .75, z), .035, 7), tube('lantern', (s * 3.7, .75, z), (s * 3.7, .93, z), .06, 9, True)) for s in (-1, 1)]
    tube('stone', (0, 0, -4), (0, .5, -4), 1.7, 26, True); tube('pool', (0, .5, -4), (0, .506, -4), 1.5, 26, True); tube('stone', (0, .5, -4), (0, 1.35, -4), .13, 12); cone('stone', (0, 1.25, -4), (0, 1.45, -4), .16, .70, 20); tube('pool', (0, 1.44, -4), (0, 1.445, -4), .62, 20, True); rod(0, .3, -4, 1.62, .4, 'stone'); prop('jipe', 5.6, 0, -.6, 64); solid(5.6, .9, -.6, .92, .9, 2.42, 'metal', np.radians(64))
    # garage, open in front
    with at(-29, 0, -4.4, 0):
        k = dict(m='stucco', h=3.0, foot=None, t=.12); wall('x', -3.2, -7, 7, [(-5, -3, 1.6, 2.4), (3, 5, 1.6, 2.4)], **k); wall('z', -7, -3.2, 3.2, **k); wall('z', 7, -3.2, 3.2, [(-1.4, -.3, 0, 2.08)], **k); [box('stucco', (x, 1.5, 3.1), (.18, 1.5, .18)) for x in (-7, -2.4, 2.4, 7)]; box('stucco', (0, 2.8, 3.1), (7, .22, .14), solid=False); box('zinc', (0, 3.10, 0), (7.5, .05, 3.8)); room('concrete', None, -7, 7, -3.2, 3.2, y=.02); leaf(7, -1.4, -90, 1.1, 2.05, 'ferro', 1, name='garagem'); prop('jipe', -4.6, .02, -.2, 4); solid(-4.6, .9, -.2, .92, .9, 2.42, 'metal', np.radians(4)); box('metal', (5.4, .45, -2.7), (1.3, .45, .36)); box('timber', (5.4, .92, -2.7), (1.35, .025, .4), solid=False); [box(m, (u, 1.02, -2.7), h, r_, solid=False) for u, m, h, r_ in ((4.6, 'red', (.22, .09, .12), 12), (5.6, 'dark', (.10, .06, .16), -20), (6.2, 'steel', (.03, .02, .16), 35))]; prop('jerrican', 6.4, .02, -1.9, 30); prop('tambor', .6, .02, -2.6); rod(.6, .44, -2.6, .29, .44, 'metal'); [box('walnut', (-.4 + i * .25, 1.7, -3.05), (.03, .22, .02), solid=False) for i in range(5)]; lamp(0, 0, True, 'x', H=3.0); [tube('black', (2.0 + i * .02, .10 + i * .2, -2.7), (2.0 + i * .02, .28 + i * .2, -2.7), .34, 16, True) for i in range(3)]; rod(2.0, .4, -2.7, .34, .4, 'metal')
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
    # the general's viewpoint: a deck over the drop. One stretch of its rail is only a rope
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
    X = np.arange(-70, 47, 3.)
    for x in X: box('white', (x, g(x, -50) + .025, -50), (.9, .006, .06), solid=False)
    for a in np.arange(0, 360, 9): t = np.radians(a); x, z = -53 + 8.6 * np.cos(t), -35.4 + 6.4 * np.sin(t); y = g(x, z); (a < 70 or a > 98) and (tube('bark', (x, y - .2, z), (x + R.uniform(-.2, .2), y + R.uniform(1.0, 1.5), z + R.uniform(-.2, .2)), .06, 6), tube('bark', (x - 1.0 * np.sin(t), y + .5, z + .75 * np.cos(t)), (x + 1.0 * np.sin(t), y + .62, z - .75 * np.cos(t)), .045, 6), tube('bark', (x - 1.0 * np.sin(t), y + .95, z + .75 * np.cos(t)), (x + 1.0 * np.sin(t), y + 1.02, z - .75 * np.cos(t)), .045, 6), rod(x, y + .6, z, .5, .7, 'wood'))
    for x, z, r, k in ((-55.5, -36.8, 30, 'boi'), (-51.0, -33.4, 200, 'boi2'), (-57.4, -33.2, 110, 'boi2'), (-50.2, -37.6, 320, 'boi'), (-54.2, -31.6, 250, 'boi')): prop(k, x, g(x, z), z, r, round(R.uniform(.88, 1.05), 2)); solid(x, g(x, z) + .7, z, .34, .7, .95, 'wood', np.radians(r))
    y = g(-16, -46.4)
    with at(-16, y, -46.4, 0):
        [tube('bark', (x, 0, z), (x, 2.1, z), .04, 7) for x in (-1.2, 1.2) for z in (-.7, .7)]; box('thatch', (0, 2.18, 0), (1.6, .07, 1.1), 2, solid=False); box('oldwood', (0, .62, 0), (1.1, .025, .42)); [box('oldwood', (i * .95, .3, j * .34), (.03, .3, .03), solid=False) for i in (-1, 1) for j in (-1, 1)]; [tube('cyellow' if i % 3 else 'cream', (-.9 + i * .22, .645, .1 * (-1) ** i), (-.9 + i * .22, .86, .1 * (-1) ** i), .042, 9, True) for i in range(9)]
    prop('candongueiro', -30.4, g(-30.4, -47.6), -47.7, 90); solid(-30.4, g(-30.4, -47.6) + .95, -47.7, 2.4, .95, .84, 'metal')

# ---------------------------------------------------------------- the drop: a gorge that opens to the west, and on its far side the road that goes down in loops
LEGS = 8
def loops():
    P = []
    for i in range(LEGS):
        z = -90 + i * 12.6; xa, xb = 92 + 7 * i + 5 * (i % 3), 262 - 9 * i + 7 * (i % 2); x0, x1 = (xa, xb) if i % 2 == 0 else (xb, xa); y0 = -13 - i * 16.4
        for t in np.linspace(.04, .96, 13): P.append((x0 + (x1 - x0) * t, y0 - 13.4 * t, z + 2.6 * np.sin(t * np.pi * 2.6 + i)))
        if i < LEGS - 1:
            d = 1 if x1 > x0 else -1
            for a in np.linspace(-78, 78, 7): P.append((x1 - d * 3 + d * 8.2 * np.cos(np.radians(a)), y0 - 13.4 - 3.0 * (a + 78) / 156, z + 6.3 + 6.6 * np.sin(np.radians(a))))
    # from the last bend it follows the gorge out to the plain
    x, y, z = P[-1]; P += [(x + 26 * k * (1 if x > 150 else 1), y - 3.6 * k, z + 9 * np.sin(k * .55) + 1.2 * k) for k in range(1, 15)]; return np.array(P)
ROAD = loops()
def valley(x, z):
    """Height of the land below the plateau."""
    x, z = np.asarray(x, float), np.asarray(z, float); u = x - 60; axis = 22 + .10 * u + 9 * value(x / 70, 0 * z, 35); floor = -112 - .33 * u - 6 * value(x / 40, z / 40, 36)
    cs = -112 - .10 * u + 13 * value(x / 60, 0 * z, 37); hs = -4 - .06 * u + 34 * np.exp(-((u - 150) / 95) ** 2) + 11 * value(x / 38, z / 60, 38) - 200 * sm(330, 560, x); cn = 150 + .20 * u + 16 * value(x / 66, 0 * z, 39); hn = -8 - .10 * u + 30 * np.exp(-((u - 130) / 80) ** 2) + 14 * value(x / 34, z / 50, 40) - 200 * sm(260, 520, x)
    south = sm(axis - 8, cs, z); north = sm(axis + 8, cn, z); y = floor + (np.maximum(hs, floor) - floor) * south ** 1.05 + (np.maximum(hn, floor) - floor) * north ** 1.15
    # gullies run down both sides
    k = 4 * (south * (1 - south) + north * (1 - north)); y = y + k * (13 * value(x / 17, z / 90, 32) + 5.5 * value(x / 7.5, z / 30, 33)) + 2.2 * value(z / 9.5, x / 9.5, 34); return np.maximum(y, -236 + 3 * value(x / 50, z / 50, 34))
def carved(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); y = valley(x, z); D2 = (x[..., None] - ROAD[:, 0]) ** 2 + (z[..., None] - ROAD[:, 2]) ** 2; w = 1 / (D2 + 4) ** 2.5; ry = (w * ROAD[:, 1]).sum(-1) / w.sum(-1); d = np.sqrt(D2.min(-1)); k = sm(30, 5.5, d); return y * (1 - k) + (ry - .5) * k
def drop():
    def sheet(xs, zs):
        X, Z = np.meshgrid(xs, zs, indexing='ij'); Y = carved(X, Z); e = 2.; n = np.stack([carved(X - e, Z) - carved(X + e, Z), np.full_like(X, 2 * e), carved(X, Z - e) - carved(X, Z + e)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); P = np.stack([X, Y, Z], -1); q = value(X / 13, Z / 13, 41) + .6 * value(X / 5, Z / 5, 42)
        for i in range(len(xs) - 1):
            for j in range(len(zs) - 1): s = n[i:i + 2, j:j + 2, 1].min(); m = 'rocha' if s + .10 * q[i, j] < .66 else 'mata' if q[i, j] > .16 else 'serra'; quad(m, np.array([P[i, j], P[i, j + 1], P[i + 1, j + 1], P[i + 1, j]]), np.array([n[i, j], n[i, j + 1], n[i + 1, j + 1], n[i + 1, j]]), np.array([(X[a, b] / 9, (Z[a, b] + Y[a, b] * .7) / 9) for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]))
    near = np.arange(57, 283, 4.7); sheet(near, np.arange(-126, 63, 4.7)); e_, f_ = float(near[-1]), float(np.arange(-126, 63, 4.7)[-1]); sheet(np.arange(57, e_ + 20, 14.)[:17], np.concatenate([[f_], np.arange(f_ + 12, 330, 14.)])); sheet(np.arange(57, e_ + 20, 14.)[:17], np.concatenate([np.arange(-420, -140, 16.), [-126.]])); far = np.concatenate([[min(e_, 281.)], np.arange(300, 640, 18.)]); sheet(far, np.arange(-420, 340, 18.))
    # and the plain, all the way to the haze
    ang = np.radians(np.linspace(-14, 194, 40)); rad = np.array([600, 700, 830, 1000, 1220, 1500, 1900, 2500, 3400, 6500.]); X, Z = 40 + rad[:, None] * np.sin(ang), rad[:, None] * np.cos(ang); Y = -237 + np.clip(value(X / 260, Z / 260, 51) + .5 * value(X / 110, Z / 110, 52) - .1, 0, 1) * 150 * sm(640, 900, rad)[:, None] * sm(3000, 1900, rad)[:, None]
    for i in range(len(rad) - 1):
        for j in range(len(ang) - 1): q = np.array([(X[a, b], Y[a, b], Z[a, b]) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]); n = np.cross(q[1] - q[0], q[3] - q[0]); n = n / np.linalg.norm(n); q = q if n[1] > 0 else q[::-1]; quad('serra' if value(i * 1.7, j * 1.3, 53) > -.2 else 'mata', q, n if n[1] > 0 else -n, q[:, [0, 2]] / 60)
    # the road itself with its white kerbs, and the lamps along it
    d = np.gradient(ROAD, axis=0); s = np.stack([-d[:, 2], 0 * d[:, 0], d[:, 0]], 1); s /= np.linalg.norm(s, axis=1, keepdims=True); up = np.array([0, 1., 0]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ROAD, axis=0), axis=1))])
    for i in range(len(ROAD) - 1):
        a, b = ROAD[i] + up * .9, ROAD[i + 1] + up * .9
        for m, u, v_, h in (('street', -3.6, 3.6, 0), ('white', 3.6, 4.2, .5), ('white', -4.2, -3.6, .5)): quad(m, np.array([a + s[i] * u, a + s[i] * v_, b + s[i + 1] * v_, b + s[i + 1] * u]) + up * h, up, np.array([(u, L[i]), (v_, L[i]), (v_, L[i + 1]), (u, L[i + 1])]) / 5)
        for e in (-4.2, 4.2): q = np.array([a + s[i] * e - up * 5, a + s[i] * e + up * .5, b + s[i + 1] * e + up * .5, b + s[i + 1] * e - up * 5]); n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n) + 1e-9; k_ = np.sign(n @ (s[i] * e)); quad('stone', q if k_ > 0 else q[::-1], n * k_, np.array([(L[i], 0), (L[i], 3), (L[i + 1], 3), (L[i + 1], 0)]) / 4)
    for t in np.arange(8, L[-1], 26): i = np.searchsorted(L, t) - 1; f = (t - L[i]) / (L[i + 1] - L[i]); p = ROAD[i] + (ROAD[i + 1] - ROAD[i]) * f + s[i] * 4.6; tube('steel', p, p + up * 7, .09, 4); box('farol', p + up * 7.1, (.42, .16, .42), solid=False)
    for t, c in ((90, 'cred'), (310, 'cwhite'), (520, 'cblue')): i = np.searchsorted(L, t) - 1; p = ROAD[i] + s[i] * 1.7; r = np.degrees(np.arctan2(*(ROAD[i + 1] - ROAD[i])[[0, 2]])); box(c, p + up * 2.9, (1.25, 1.35, 3.8), r, solid=False); f = np.array([np.sin(np.radians(r)), 0, np.cos(np.radians(r))]); box('farol', p + up * 1.9 + f * 3.9, (1.1, .22, .1), r, solid=False)
    n = 0
    for _ in range(3000):
        x, z = R.uniform(64, 330), R.uniform(-130, 170)
        if n > 640: break
        if np.min((ROAD[:, 0] - x) ** 2 + (ROAD[:, 2] - z) ** 2) < 60: continue
        y = float(carved(np.array([x]), np.array([z]))[0]); s_ = R.uniform(1.6, 4.4); cone('mata_', (x, y - 1, z), (x, y + s_ * R.uniform(.7, 1.2), z), s_, s_ * .35, 5); n += 1

def build():
    house(); garden(); road(); drop()
    for k, r_ in (('acacia', .17), ('alto', .24)):
        for x, z, _, s, _ in FLORA[k]: rod(x, g(x, z) + 1.6, z, r_ * s, 1.8, 'wood')
    # nobody walks off the plateau by accident
    zs = np.arange(-58, 57, 2.)
    for a, b in zip(zs[:-1], zs[1:]):
        if 10.6 < (a + b) / 2 < 17.4: continue
        x0, x1 = float(rim(a)) + .3, float(rim(b)) + .3; solid((x0 + x1) / 2, g(min(x0, x1) - 1, (a + b) / 2) + .3, (a + b) / 2, .12, .9, 1.1, 'edge')
    for x, z, hx, hz in ((-67, 0, .4, 60), (-10, -58.4, 60, .4), (0, 56.5, 60, .4)): solid(x, 2, z, hx, 5, hz, 'edge')

PLACE = dict(build=build, H=3., sun=(-.92, .30, -.25), sunE=11.5, sunC=(1, .66, .40), sky=(.80, .86, 1.10), scale=4.8, look=(.42, 2.8, .05, .10, 1.0), backdrop=6, shadow=[-6, 1, 0, 62, 60], inside=(-65, 48, -57, 55), heavy=(0, 1.7, -30, 0), cell=.36, reach=30., fog=(.56, .50, .53, .0021), dry=True, green=(1.12, .98, .66),
    zones=[(1.2, 12, 17, 24, 1), (-2.5, 12, 8, 17, 2), (-12, -2.5, 8, 24, 3), (-2.5, 1.2, 13, 24, 2), (-14, 14, 24, 35, 4), (36, 60, 8, 20, 5), (-90, 90, -90, 90, 0)], eyes=[(0, 1.8, -20), (7.0, 1.6, 20.6), (4.6, 1.6, 12.4), (-7.0, 1.6, 12.8), (6.5, 1.7, 30), (44.0, 1.8, 14)], roofs=[(-12, 12, 8, 24), (-36, -22, -7.6, -1.2), (-39, -29, 23.8, 30.2)],
    ground=ground, extent=(-68, 60, -60, 58, 1.0), groundpx=768, splat=splat, splatpx=1024, layers=['capim', 'mud', 'grass'], tiles=['capim', 'mud', 'grass', 'bark'], tints=[(1, .98, .9), (.95, .92, .90), (1.5, 1.22, .50)], flora=FLORA, floraextent=(-68, 60, -60, 58), soil=(.17, .105, .050),
    sources=[dict(kind='vento', at=[60, 4, 14], r=46), dict(kind='agua', at=[0, 1, -4], r=9), dict(kind='galo', at=[-34, 1, 34], r=60), dict(kind='bois', at=[-53, 1, -35], r=42)],
    probes=[dict(box=(-66, 50, -58, 56), step=2.6, ys=(.4, 1.5, 3.4, 7.)), dict(box=(-12, 12, 8, 24), step=1.0, ys=(.4, 1.3, 2.2)), dict(box=(-14, 14, 24, 35), step=1.4, ys=(.4, 1.4, 2.6)), dict(box=(-40, -20, -9, 32), step=1.4, ys=(.4, 1.4, 2.4))],
    far=lambda c: np.select([np.hypot(c[:, 0] - 40, c[:, 2]) > 420, np.hypot(c[:, 0] - 40, c[:, 2]) > 230, c[:, 0] > 57], [.0025, .03, .07], 1.) * np.where((c[:, 2] < -46) | (c[:, 0] < -46), .5, 1.))
