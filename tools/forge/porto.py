"""A commercial port, a quarter past five on a hot afternoon: the last ship of the week takes timber on board.

+z is the bay, -z the avenue with the gate, +x lies to the left of someone who comes in. A lorry road runs from the gate
to the quay; the warehouse stands on its left, the containers and the old office of the forwarding agent on its right."""
import numpy as np
import level as K, venda, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, seat, pot, picture, lamp, bench, table, container, crate, shelf, desk, bookcase, smooth as sm, value, quad

R = np.random.default_rng(91)
WATER = -1.7
QUAY = 40.0
T1, T2 = 16.4, 21.4  # the two tracks
HOLE = -54.9  # where the wall gives way, in the corner on the right
SHOPS = (-17.8, 9.0)  # the part of the row across the avenue that is open for business
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); y = -.02 + .035 * value(x / 7, z / 7, 1) * sm(QUAY - 1, QUAY - 4, z)
    # rocks and a strip of beach past the east end of the wall
    b = sm(-57.2, -59.6, x) * sm(24, 34, z); y = y + b * (-.25 - 2.6 * sm(30, 52, z)) + b * .16 * value(x / 1.6, z / 1.6, 3)
    return np.where((z > QUAY + .2) & (x > -58.4), -5., y)
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    """Worn concrete everywhere; oil and asphalt on the road, dust and sand along the walls and rails, wet by the edge."""
    n = .5 * value(x / 3.1, z / 3.1, 7) + .35 * value(x / 1.1, z / 1.1, 8); road = np.clip(sm(6.4, 5.4, np.abs(x)) * (z < 34) + sm(-36.4, -37.4, z) + sm(3.2, 2.4, np.abs(z - 9.6)) * (np.abs(x) < 52), 0, 1)
    dust = np.maximum(sm(2.6, .4, 36 + z + n) * (z > -36), sm(1.6, .2, np.minimum(np.abs(np.abs(x) - 58.5), 9)) * .9); dust = np.maximum(dust, .75 * sm(.25, .75, n + .15)); dust = np.maximum(dust, sm(-56.6, -57.6, x) * (z > 18)); dust = np.maximum(dust, .9 * sm(3.4, 2.7, np.minimum(np.abs(z - T1), np.abs(z - T2))) * (np.abs(x) > 6.5)); r = road * (.75 + .3 * n); return np.stack([np.clip(dust * (1 - road * .85), 0, 1), np.clip(r, 0, 1), sm(QUAY - 3, QUAY, z) * .5 + sm(-.3, -1.2, ground(x, z))], -1)

row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
def plants():
    palms = [(x, -39.4) for x in (-50, -38, -26, 14, 26, 38, 50)] + [(-46.4, -7.8), (-18.4, 11.0), (-47.0, 11.2)]
    weeds = [(R.uniform(-57, 57), -35.3 + R.uniform(-.2, .3)) for _ in range(26)] + [(R.uniform(-62, -58.8), R.uniform(-30, 26)) for _ in range(46)] + [(R.uniform(10, 56), T2 + 2.5 + R.uniform(-.3, .5)) for _ in range(20)] + [(57.6 + R.uniform(-.5, .2), R.uniform(-30, 10)) for _ in range(20)]
    beds = [(x, z) for x, z in zip(R.uniform(-43.5, -21.5, 26), np.where(R.random(26) < .5, -8.7, 12.1) + R.uniform(-.3, .3, 26))]
    return dict(coqueiro=row(palms, .85, 1.15), arbusto=row(beds[:14], .4, .7), folha=row(beds[14:], .4, .7), moita=row(weeds, .4, .95), erva=row([(a + R.uniform(-.8, .8), b + R.uniform(-.5, .5)) for a, b in weeds for _ in range(2)], .6, 1.1))
FLORA = plants()

STROKES = __import__('ilha').STROKES
def letters(text, x, y, z, s, m, turn=0, w=.11, gap=.86):
    """Painted letters on a wall, flat boxes. They read from the side the turned -z looks at."""
    with at(x, y, z, turn):
        for i, ch in enumerate(text):
            for a, b, c, d in STROKES[ch]: p, q = np.array([-(i * gap + a - len(text) * gap / 2) * s, b * s]), np.array([-(i * gap + c - len(text) * gap / 2) * s, d * s]); L = np.hypot(*(q - p)) / 2 + w * s * .42; an = np.arctan2(q[1] - p[1], q[0] - p[0]); T = np.array([[np.cos(an), -np.sin(an), 0], [np.sin(an), np.cos(an), 0], [0, 0, 1]]); box(m, (*(p + q) / 2, 0), (L, w * s / 2, .012), tilt=T, solid=False)

def rails():
    for z in (T1, T2):
        for x0, x1 in ((-57, -5.6), (5.6, 70)):
            box('balastro', ((x0 + x1) / 2, -.02, z), ((x1 - x0) / 2, .10, 1.55), skip='d', solid=False)
            for x in np.arange(x0 + .4, x1, .72): box('oldwood', (x, .075, z), (.12, .035, 1.18), R.uniform(-2, 2), skip='d', solid=False)
        for s in (-.535, .535): box('steel', (6.5, .145, z + s), (63.5, .055, .035), skip='d', solid=False); box('crust', (6.5, .10, z + s), (63.5, .035, .06), skip='d', solid=False)
        box('concrete', (0, .06, z), (5.6, .08, 1.6), skip='d', solid=False)
    # buffers where the tracks end
    for z in (T1, T2): box('red', (-57.3, .95, z), (.12, .16, 1.1)); [tube('crust', (-57.2, .95, z + s), (-55.9, .1, z + s), .06, 7) for s in (-.8, .8)]; [box('crust', (-57.3, .5, z + s), (.09, .5, .09)) for s in (-.8, .8)]
    # the timber train on the first track, the loose wagon up the line on the second
    W = lambda x, z: (prop('vagao', x, .10, z, 90), solid(x, .75, z, 5.4, .75, 1.32, 'metal'))
    prop('locomotiva', -51.0, .10, T1, 90); solid(-51.0, 1.7, T1, 5.6, 1.7, 1.38, 'metal')
    for i, x in enumerate((-39.2, -27.6, -16.0)):
        W(x, T1); n = 3 - i
        for j, (dz, h) in enumerate(((-.78, 0), (.0, 0), (.78, 0), (-.39, .72), (.39, .72), (0, 1.42))[:(6, 5, 3)[i]]): prop('toro', x + R.uniform(-.2, .2), 1.66 + h, T1 + dz, 90 + R.uniform(-1.5, 1.5), .92)
        solid(x, 1.9, T1, 5.0, .55 if n < 2 else .95, 1.2, 'wood')
    for x in (15.4, 27.0): W(x, T1); container(x - 2.6, T1, 0, 'cblue' if x < 20 else 'cgreen', y=1.30); container(x + 3.0, T1, 180, 'crust' if x < 20 else 'cgrey', y=1.30)
    for x in (-34.6, -22.8): W(x, T2)
    container(-34.6, T2, 0, 'cyellow', y=1.30)
    # signal and lever of the points
    tube('white', (8.2, 0, 18.9), (8.2, 3.6, 18.9), .05, 9); rod(8.2, 1.5, 18.9, .08, 1.5, 'metal'); box('dark', (8.2, 3.5, 18.9), (.13, .32, .10), solid=False); box('red', (8.09, 3.62, 18.9), (.02, .08, .08), solid=False)

def far_street():
    """The avenue beyond the ends of the place: tar, pavements, walls and house fronts, seen only from afar."""
    q = np.random.default_rng(17)
    for a, b in ((-190, -62), (62, 190)):
        c, h = (a + b) / 2, (b - a) / 2; box('street', (c, -.05, -45.3), (h, .05, 4.3), skip='d', solid=False); [box('calcada', (c, .06, z), (h, .06, w), skip='d', solid=False) for z, w in ((-38.55, 2.45), (-51.3, 1.7))]; box('dirty', (c, 1.45, -36), (h, 1.45, .12), skip='d', solid=False); box('sky_', (c, .55, -36.13), (h, .55, .012), solid=False)
        box('soil_' if 'soil_' in K.MAT else 'earth', (c, -.12, -20), (h, .05, 16), skip='d', solid=False); [box('white', (x, .006, -45.3), (1.1, .004, .06), solid=False) for x in np.arange(a + 2, b, 4.4)]; [(tube('steel', (x, .1, -40.4), (x, 6.2, -40.4), .07, 5), tube('steel', (x, 6.2, -40.4), (x, 6.5, -42.4), .045, 4)) for x in np.arange(a + 8, b, 22)]
        for i in range(5): X = a + (i + .5) * (b - a) / 5 + q.uniform(-6, 6); box(['cgrey', 'dirty', 'crust', 'zinc'][i % 4], (X, 3.2, -22 + q.uniform(-4, 8)), (q.uniform(7, 12), 3.2, 6), skip='d', solid=False)
def B_at(x, z, r, f):
    with at(x, 0, z, r): f()
def gate():
    """Outer wall, gate with its hut and barrier, avenue."""
    wall('x', -36, 6, 64, m='dirty', h=2.9, foot=None, t=.12); wall('x', -36, -58, -6, [(HOLE - .47, HOLE + .47, 0, .92)], m='dirty', h=2.9, foot=None, t=.12)
    for a, b in ((-58, HOLE - .47), (HOLE + .47, -6), (6, 64)): box('sky_', ((a + b) / 2, .55, -36.13), ((b - a) / 2, .55, .012), solid=False)
    for x, y, z, k in ((-.52, .10, -36.5, .16), (.5, .08, -36.4, .13), (.62, .3, -36.05, .12), (-.58, .5, -36.0, .10), (.1, .06, -35.5, .11), (-.3, .05, -35.3, .08)): box('dirty', (HOLE + x, y + .1, z), (k * 1.2, k * .7, k), 30 * x + 200 * k, solid=False)
    # a sheet of zinc leans against it, half pulled aside, with old pallets
    box('zinc', (HOLE + .95, .72, -36.62), (.62, .74, .015), solid=False, tilt=np.array([[1, 0, 0], [0, .955, -.297], [0, .297, .955]])); [box('oldwood', (HOLE - 1.6, .10 + i * .16, -36.9), (.6, .05, .5), 4 * i, solid=False) for i in range(5)]; solid(HOLE - 1.6, .4, -36.9, .6, .45, .5, 'wood')
    for x in np.arange(-56, 57, 4.0):
        if abs(x) > 6: tube('dark', (x, 2.9, -36), (x, 3.35, -36.25), .02, 5)
    for y, z in ((3.05, -36.08), (3.2, -36.17), (3.35, -36.25)): [tube('dark', (a, y, z), (b, y, z), .006, 4) for a, b in ((-58, -6), (6, 58))]
    for s in (-1, 1): box('dirty', (s * 6.2, 1.9, -36), (.34, 1.9, .34)); box('sky_', (s * 6.2, 3.86, -36), (.42, .07, .42), solid=False)
    # the portal: a girder of steel with the name in lit letters, cameras, lamps over both lanes
    for y in (4.30, 5.36): [box('steel', (0, y, -36 + d), (7.2, .06, .06), solid=False) for d in (-.32, .32)]
    for i in range(12): u = -7.2 + i * 1.2; [tube('steel', (u + (0 if i % 2 else 1.2), 4.3, -36 + d), (u + (1.2 if i % 2 else 0), 5.36, -36 + d), .03, 5) for d in (-.32, .32)]
    box('navy', (0, 4.83, -36.42), (5.2, .46, .05), solid=False); box('teal', (0, 4.33, -36.43), (5.2, .035, .06), solid=False); [tube('steel', (s * 6.2, 3.8, -36 + d), (s * 6.2, 5.4, -36 + d), .06, 8) for s in (-1, 1) for d in (-.32, .32)]
    for s in (-1, 1): box('dark', (s * 2.9, 4.18, -36), (.42, .05, .16), solid=False); box('white', (s * 2.9, 4.125, -36), (.36, .006, .11), solid=False); box('white', (s * 6.0, 4.05, -36.5), (.07, .06, .16), 20 * s, solid=False); box('yellow', (s * 6.2, .55, -36.35), (.35, .10, .012), solid=False); box('yellow', (s * 6.2, .95, -36.35), (.35, .10, .012), solid=False)
    letters('PORTO DO LOBITO', 0, 4.58, -36.49, .52, 'white', 0, .24, .94)
    # hut with a window on the lane
    with at(3.4, 0, -32.6, 0):
        w = dict(m='sky_', h=2.7, foot=None, t=.08); wall('x', -1.9, -1.5, 1.5, [(-1.0, 1.0, 1.0, 2.1)], **w); wall('x', 1.9, -1.5, 1.5, **w); wall('z', -1.5, -1.8, 1.8, [(-1.3, .4, 1.0, 2.1)], **w); wall('z', 1.5, -1.8, 1.8, [(.5, 1.5, 0, 2.08)], **w); box('concrete', (0, 2.77, 0), (1.9, .07, 2.3)); box('floor', (0, .015, 0), (1.45, .015, 1.85), solid=False); box('walnut', (-1.1, .98, -.45), (.30, .02, 1.0)); chair(-.5, -.4, -90); lamp(0, 0, True, 'z', H=2.7); leaf(1.5, .5, -90, 1.0, 2.04, 'ferro', 1, name='guarita'); box('card', (0, 1.6, 1.81), (.6, .4, .012), solid=False); [box('paper', (-.4 + i * .27, 1.6 + R.uniform(-.15, .15), 1.795), (.10, .14, .003), solid=False) for i in range(4)]; box('dark', (-1.1, 1.12, .2), (.14, .12, .10), 14, solid=False)
    box('metal', (1.2, .5, -34.4), (.16, .5, .16)); box('metal', (-5.7, .45, -34.4), (.10, .45, .10))  # the pole itself moves, so the game draws it
    # avenue
    room('street', None, -62, 62, -49.6, -41, y=.0); [box('concrete', (0, .06, z), (62, .07, .10), solid=False) for z in (-41, -49.6)]; room('calcada', None, -62, 62, -41, -36.1, y=.12); room('calcada', None, -62, 62, -53, -49.6, y=.12); deck(0, -38.55, 62, 2.45, .12); deck(0, -51.3, 62, 1.7, .12)
    for x in np.arange(-60, 61, 4.4): box('white', (x, .006, -45.3), (1.1, .004, .06), solid=False)
    for x in (-32, -10, 12, 34): tube('steel', (x, .1, -40.4), (x, 6.2, -40.4), .07, 9); rod(x, 1.5, -40.4, .09, 1.5, 'metal'); tube('steel', (x, 6.2, -40.4), (x, 6.5, -42.4), .045, 7); box('dark', (x, 6.5, -42.6), (.13, .05, .30), solid=False)
    prop('candongueiro', -20.5, 0, -42.6, 90); solid(-20.5, .95, -42.6, 2.4, .95, .84, 'metal'); prop('camiao', 12.6, 0, -43.0, -90); solid(12.2, 1.4, -43.0, 4.2, 1.4, 1.25, 'metal')
    [B.carro('candongueiro', x, -41.94, 90) for x in (43.6, 49.0, 54.4)]; B.ponto_motas(-13.4, -41.75, 28); B.carro('turismo', -34.6, -41.92, 90); B.carro('turismo', 35.4, -48.7, -90); B.carro('turismo', -45.8, -48.7, -90)
    far_street()
    # across the road: the town of the railwaymen, tiles and shutters between the blocks of the sixties
    H = lambda x, w, *a, **k: B_at(x, -53.0 - 4.6, 0, lambda: B.casa(w, 4.6, *a, **k))
    H(-54.4, 5.2, 'ocre', look='vivenda'); B_at(-40.7, -53.0 - 6.4, 0, lambda: B.predio(8.0, 6.4, 4, 'creme', 'white', 'flr', novo='trop')); H(-27.2, 5.0, 'anil', shut=1.6, door=-1.2); box('dirty', (-20.1, 1.25, -53.2), (2.0, 1.25, .12)); box('white', (-20.1, 2.54, -53.2), (2.05, .05, .18), solid=False)
    H(13.8, 4.6, 'agua', veranda=0, shut=1.4, door=1.); B_at(27.6, -53.0 - 6.4, 0, lambda: B.predio(8.6, 6.4, 3, 'salmao', 'white', 'flr', novo=True)); H(42.0, 5.2, 'rosa', look='vivenda'); H(53.4, 5.4, 'caiado', look='nova'); B.real('porto')
    # open for business: somebody who mends things, a bar, a shop
    for (x, f_, z) in ((-13.4, venda.workshop, -56.45), (-3.6, venda.bar, -56.45), (5.4, venda.shop, -56.25)):
        with at(x, .12, z, 0): f_(); deck(0, 0, 5.0 if f_ is venda.bar else 4.4 if f_ is venda.workshop else 3.6, 3.4, 0)
    [K.pot(x, z, 1.1) for x, z in ((-8.9, -52.6), (1.7, -52.6))]
    # she sells cold water and fruit by the bus stop
    prop('balde', -14.9, .12, -38.4); tube('bark', (-16.4, .12, -38.0), (-16.4, 2.4, -38.0), .025, 7); cone('cyellow', (-16.4, 2.05, -38.0), (-16.4, 2.42, -38.0), 1.3, .04, 12); box('cblue', (-15.4, .40, -37.6), (.36, .28, .26)); box('cwhite', (-15.4, .70, -37.6), (.38, .03, .28), solid=False)
    with at(-17.2, .12, -37.7, 0): box('whitewood', (0, .60, 0), (.55, .02, .30)); [box('oldwood', (i * .48, .29, j * .24), (.025, .29, .025), solid=False) for i in (-1, 1) for j in (-1, 1)]; [tube(m, (u, .62, v_), (u, .62 + .09, v_), .05, 10, True) for u, v_, m in ((-.4, .05, 'cyellow'), (-.27, -.08, 'cyellow'), (-.12, .1, 'cgreen'), (.05, -.05, 'cgreen'), (.2, .08, 'cred'), (.36, -.03, 'cred'))]

def warehouse():
    """Armazém 3, thirty metres of brick and zinc."""
    K.H = 7.; k = dict(m='block', h=7., foot=None, t=.14); X0, X1, Z0, Z1 = 11, 43, -29, 5; room('concrete', None, X0, X1, Z0, Z1, y=.02)
    hi = [(a, a + 3.2, 5.0, 6.2) for a in (-26, -20, -8 + 1.4, -1)]; wall('z', X0, Z0, Z1, [(-16, -10.6, 0, 4.2), *[(a, b, c, d) for a, b, c, d in hi]], **k); wall('z', X1, Z0, Z1, [(-20, -18.9, 0, 2.1), *hi], **k); wall('x', Z1, X0 + .14, X1 - .14, [(22, 28, 0, 4.2), (14.2, 15.3, 0, 2.1), (32, 35.2, 5, 6.2)], **k); wall('x', Z0, X0 + .14, X1 - .14, [(14, 17.2, 5, 6.2), (24, 27.2, 5, 6.2), (34, 37.2, 5, 6.2)], **k)
    with at(27, 0, 0, 90): [K.gable('block', -z, 16, 7.0, 3.2, .14) for z in (Z0, Z1)]
    with at(27, 0, -12, 90): K.roof('zinc', 17, 16, 7.0, 3.2, .8)
    for z in np.arange(-26, 5, 5.4):
        for s in (-1, 1): tube('crust', (27 + s * 15.8, 6.9, z), (27, 10.0, z), .07, 6)
        tube('crust', (11.2, 6.9, z), (42.8, 6.9, z), .06, 6); [tube('crust', (27 + a * 5.2, 6.9, z), (27 + a * 5.2, 10 - abs(a) * 1.02, z), .035, 5) for a in (-2, -1, 0, 1, 2)]
    for x, z in ((17, -22), (17, -8), (27, -15), (27, -2), (36, -8)): tube('dark', (x, 6.9, z), (x, 5.6, z), .012, 5); cone('steel', (x, 5.32, z), (x, 5.62, z), .34, .09, 14); tube('bay', (x, 5.335, z), (x, 5.345, z), .27, 14, True)
    for z in (-16.1, -10.5): box('yellow', (10.84, 2.1, z), (.03, 2.1, .10), solid=False)
    box('cgreen', (10.8, 4.6, -13.3), (.14, .38, 2.9), solid=False); box('cgreen', (25, 4.6, 5.2), (3.2, .38, .14), solid=False); letters('ARMAZEM 3', 25, 5.5, 5.17, 1.0, 'white', 180, .15)
    for ax, q, s, e in (('z', X1, -20, -18.9), ('x', Z1, 14.2, 15.3)): frame(ax, q, s, e, 2.08, 'steel')
    leaf(43, -20, -90, 1.1, 2.05, 'ferro', 1, name='armazem_oeste'); leaf(14.2, 5, 0, 1.1, 2.05, 'ferro', -1, name='armazem_norte')
    # stacks in lanes: goods in, timber out
    def rack(x, z, r, seed):
        q = np.random.default_rng(seed)
        with at(x, .02, z, r):
            for sx in (-2.7, 0, 2.7):
                for sz in (-.5, .5): box('cblue', (sx, 2.2, sz), (.045, 2.2, .045), solid=False)
            solid(0, 2.0, 0, 2.75, 2.2, .52, 'metal')
            for y in (.14, 1.55, 2.95):
                for sz in (-.5, .5): box('yellow', (0, y - .06, sz), (2.7, .06, .02), solid=False)
                box('planks', (0, y, 0), (2.7, .02, .48), solid=False); u = -2.6
                while u < 2.1:
                    s = (q.uniform(.28, .46), q.uniform(.25, .52), q.uniform(.30, .42)); c = (u + s[0], y + .02 + s[1], 0)
                    if q.random() < .84: box(['planks', 'card', 'canvas', 'card'][int(q.integers(4))], c, s, q.uniform(-4, 4), solid=False)
                    u += 2 * s[0] + .07
    for i, (x, z, r) in enumerate(((15.4, -24.2, 90), (19.4, -24.2, 90), (15.4, -4.2, 90), (19.4, -4.2, 90), (32.2, -1.2, 0), (38.6, -1.2, 0), (32.2, -5.4, 0), (38.6, -5.4, 0))): rack(x, z, r, i)
    for x, z in ((25.6, -20.6), (25.6, -24.0), (29.6, -24.0)):
        for j in range(4):
            for i in range(5): box('timber', (x - 1.1 + i * .55, .18 + j * .30, z), (.24, .12, 1.45), R.uniform(-1, 1), solid=False)
        solid(x, .65, z, 1.45, .66, 1.5, 'wood')
    # the crates nobody is meant to open: masks in the sawdust
    crate(38.6, .02, -14.6, (.85, .5, .62), 0, 'planks'); crate(40.8, .02, -13.2, (.7, .55, .6), 12, 'planks'); crate(40.9, .02, -15.4, (.7, .5, .6), -8, 'planks'); crate(40.85, 1.04, -15.3, (.55, .4, .5), 6, 'planks'); crate(36.2, .02, -12.4, (.6, .45, .6), 24, 'planks')
    box('sand', (38.6, 1.025, -14.6), (.78, .012, .55), solid=False); [prop('taca', 38.3 + i * .24, 1.05, -14.75 + .12 * (i % 2), 70 + i * 22, .8) for i in range(3)]; box('planks', (37.35, .55, -15.35), (.85, .02, .62), 90, solid=False, tilt=np.array([[1, 0, 0], [0, .34, -.94], [0, .94, .34]]))
    prop('empilhador', 22.6, .02, -12.2, 62); solid(22.7, .9, -12.1, .62, .9, 1.35, 'metal', np.radians(62)); [crate(x, .02, z, s, r, 'planks') for x, z, s, r in ((12.6, -18.0, (.6, .55, .6), 6), (12.7, -19.6, (.5, .45, .5), -12), (30.6, 3.4, (.7, .55, .6), 5), (18.2, 3.2, (.6, .5, .6), -8))]; [prop('tambor', x, .02, z, 0) for x, z in ((41.8, 3.6), (41.2, 4.0), (41.9, 2.9))]; [rod(x, .46, z, .29, .44, 'metal') for x, z in ((41.8, 3.6), (41.2, 4.0), (41.9, 2.9))]
    # storeman's corner
    with at(39.6, .02, -25.4, 0):
        w = dict(m='planks', h=2.5, foot=None, t=.05); wall('z', -3.2, -3.4, 3.2, [(-.6, 1.6, 1.0, 1.9)], **w); wall('x', 3.2, -3.2, 3.3, [(1.4, 2.5, 0, 2.05)], **w); desk(-2.2, .6, 90); chair(-1.2, .6, 95); shelf(1.4, -3.0, 0); [box('metal', (2.9, .66, -1.4 + i * .5), (.27, .66, .235)) for i in range(3)]; lamp(0, 0, True, 'x', H=2.6); box('planks', (0, 2.56, 0), (3.3, .03, 3.3), solid=False); leaf(1.4, 3.2, 0, 1.1, 2.02, 'tabua', -1, name='fiel')

def office():
    """An old trading house of 1961: pink walls, white trim, tiled roof, a veranda on the side of the rails."""
    x0, x1, z0, z1 = -44, -21, -7.4, 6.6; K.H = 3.5; H = 3.5; w = dict(m='terracotta', h=H, foot='white', t=.15); i_ = dict(m='stucco', h=H, foot='walnut', t=.09); room('azulejo', 'stucco', x0, x1, z0, z1, y=.10, h=H, roof=None); deck((x0 + x1) / 2, (z0 + z1) / 2, 11.6, 7.1, .10)
    Wn = lambda a: (a, a + 1.3, .95, 2.45)
    S = [Wn(-42.4), Wn(-38.4), (-33.4, -31.9, .1, 2.6), Wn(-29.4), Wn(-25.4)]; N = [Wn(-42.4), (-39.0, -37.9, .1, 2.45), Wn(-35.2), Wn(-29.8), (-26.0, -24.9, .1, 2.45), Wn(-23.4)]; Ea = [(-1.0, .1, .1, 2.45), Wn(-5.6), Wn(2.8)]; We = [Wn(-5.4), Wn(-1.6), Wn(2.6)]
    wall('x', z0, x0, x1, S, **w); wall('x', z1, x0, x1, N, **w); wall('z', x0, z0, z1, Ea, **w); wall('z', x1, z0, z1, We, **w)
    def shutters(axis, q, s, e, out):
        for u in (s - .34, e + .34): c = [u, 1.70, q + out * .17]; h = [.31, .77, .025]; box('cgreen', c if axis == 'x' else [c[2], c[1], c[0]], h if axis == 'x' else [h[2], h[1], h[0]], solid=False)
        for y, hh in ((2.52, .07), (.90, .05)): c = [(s + e) / 2, y, q + out * .02]; h = [(e - s) / 2 + .12, hh, .19]; box('white', c if axis == 'x' else [c[2], c[1], c[0]], h if axis == 'x' else [h[2], h[1], h[0]], solid=False)
    for ax, q, L, out in (('x', z0, S, -1), ('x', z1, N, 1), ('z', x0, Ea, -1), ('z', x1, We, 1)):
        for a, b, y0, y1 in L:
            if y0 > .5: window(ax, q, a, b, y0, y1, out, 'white', 'white'); shutters(ax, q, a, b, out)
            else: frame(ax, q, a, b, y1, 'white')
    # inside: hall with the counter, clerk's room, archive, washroom, his office on the corner
    wall('z', -36.4, z0 + .1, z1 - .1, [(-3.2, -2.1, .1, 2.2), (3.2, 4.3, .1, 2.2)], **i_); wall('z', -28.6, z0 + .1, z1 - .1, [(-4.6, -3.5, .1, 2.2), (2.6, 3.7, .1, 2.2)], **i_); wall('x', .6, x0 + .1, -36.5, **i_); wall('x', 0, -28.5, x1 - .1, [(-25.4, -24.3, .1, 2.2)], **i_); wall('x', 1.2, -36.3, -28.7, [(-33.2, -31.9, .1, 2.3)], **i_)
    for ax, q, a in (('z', -36.4, -3.2), ('z', -36.4, 3.2), ('z', -28.6, -4.6), ('z', -28.6, 2.6), ('x', 0, -25.4)): frame(ax, q, a, a + 1.1, 2.2, 'walnut')
    frame('x', 1.2, -33.2, -31.9, 2.3, 'walnut'); D = dict(y=.10, kind='madeira'); leaf(-33.4, z0, 0, 1.5, 2.45, side=-1, name='despacho', **D); leaf(-39.0, z1, 0, 1.1, 2.3, side=-1, name='copa_patio', **D); leaf(-26.0, z1, 0, 1.1, 2.3, side=-1, name='varanda', **D); leaf(x0, -1.0, -90, 1.1, 2.3, side=1, name='lateral', **D); leaf(-36.4, -3.2, -90, 1.1, 2.05, side=1, name='arquivo', **D); leaf(-36.4, 3.2, -90, 1.1, 2.05, side=1, name='copa', **D); leaf(-28.6, -4.6, -90, 1.1, 2.05, side=-1, name='secretaria', **D); leaf(-28.6, 2.6, -90, 1.1, 2.05, side=-1, lock='chave', name='gabinete', **D); leaf(-25.4, 0, 0, 1.1, 2.05, side=1, name='ligacao', **D)
    with at(0, .10, 0, 0):
        # his office
        with at(-23.4, 0, 3.4, -90): desk(0, 0, 0, False); box('walnut', (0, .80, 0), (1.0, .03, .46)); prop('cadeirao', 0, 0, 1.0, 180)
        [K.seat(x, z, r, 'fabric', .45) for x, z, r in ((-25.6, 4.4, 90), (-25.6, 2.6, 90))]; bookcase(-27.6, .28, 0, .8, 2.3, 6); bookcase(-23.0, .28, 0, .8, 2.3, 6); box('steel', (-21.5, .5, 5.9), (.36, .5, .40)); picture(-28.46, 1.9, 5.2, .55, .40, 90, ['cblue', 'cyellow', 'cred', 'cgreen']); box('rug', (-24.8, .008, 3.4), (1.9, .006, 1.6), solid=False); pot(-28.1, 1.4, 1.2); lamp(-24.8, 3.4, True, 'x', H=3.4)
        # clerk and waiting hall
        desk(-24.6, -4.4, 0); chair(-24.6, -3.5, 180); [box('metal', (-21.5, .66, -6.6 + i * .5), (.27, .66, .235)) for i in range(4)]; shelf(-27.2, -.45, 180); lamp(-24.8, -3.8, True, 'x', H=3.4); box('walnut', (-32.6, .55, -1.2), (2.9, .55, .32)); box('marble', (-32.6, 1.12, -1.2), (3.0, .02, .40), solid=False); [box('paper', (-34.4 + i * .8, 1.145, -1.2), (.10, .004, .14), 20 * i, solid=False) for i in range(5)]; [bench(-35.9, z, 90, .85) for z in (-5.6,)]; lamp(-32.5, -4.0, True, 'x', H=3.4); lamp(-32.5, 3.8, True, 'x', H=3.4); picture(-36.28, 1.9, -5.0, .8, .5, 90, ['cblue', 'cwhite', 'crust', 'cgreen']); pot(-29.2, -6.8, 1.4); tube('brass', (-32.6, 3.4, 3.8), (-32.6, 3.0, 3.8), .012, 6); [box('walnut', (-32.6 + .75 * np.cos(a), 2.98, 3.8 + .75 * np.sin(a)), (.62, .008, .09), -np.degrees(a), solid=False) for a in (.4, 1.97, 3.54, 5.11)]
        # archive and pantry
        [shelf(-43.4, z, 90) for z in (-6.2, -4.2, -2.2)]; [shelf(-39.6, z, 90) for z in (-5.6, -3.6)]; K.carton(-37.4, 0, -6.4, (.3, .22, .25), 8); K.carton(-37.4, .44, -6.4, (.26, .18, .22), -6); lamp(-41, -3.4, True, 'z', H=3.4)
        box('white', (-42.6, .45, 6.1), (1.2, .45, .30)); box('marble', (-42.6, .92, 6.1), (1.25, .02, .34), solid=False); box('steel', (-43.4, .93, 6.08), (.25, .004, .2), solid=False); box('white', (-37.0, .85, 1.3), (.33, .85, .33)); table(-40.6, 3.4, 0, .8, .45); [chair_(x, z, r) for x, z, r in ((-41.0, 4.3, 180), (-40.1, 2.5, 0))]; lamp(-40.4, 3.6, True, 'x', H=3.4)
    # roof of clay tiles with wide eaves, and the veranda
    with at((x0 + x1) / 2, 0, (z0 + z1) / 2, 0): K.roof('telha', 11.5, 7, H + .12, 2.6, .8); [K.gable('terracotta', s * 11.42, 7, H + .02, 2.62, .13) for s in (-1, 1)]
    room('stone', None, -44, -21, 6.7, 10.2, y=.10); deck(-32.5, 8.45, 11.5, 1.8, .10)
    for x in (-43.7, -38.2, -32.5, -26.8, -21.3): box('white', (x, 1.5, 10.0), (.11, 1.42, .11)); box('white', (x, 2.86, 10.0), (.17, .07, .17), solid=False)
    box('white', (-32.5, 2.98, 10.0), (11.5, .08, .12), solid=False); box('telha', (-32.5, 3.28, 8.5), (11.9, .025, 2.05), solid=False, tilt=np.array([[1, 0, 0], [0, .985, .174], [0, -.174, .985]]))
    for a, b in ((-43.6, -39.6), (-37.2, -27.0), (-23.9, -21.4)): box('white', ((a + b) / 2, .95, 10.0), ((b - a) / 2, .035, .05), solid=False); [box('white', (u, .52, 10.0), (.022, .42, .022), solid=False) for u in np.arange(a + .2, b, .26)]; solid((a + b) / 2, .5, 10.0, (b - a) / 2, .5, .05, 'wood')
    prop('cadeirao', -28.6, .10, 8.0, 0); K.table(-29.8, 8.1, 0, .35, .35, .70); prop('termo', -29.98, .72, 8.28, 40); [box('stone', (x, .04, 10.55), (.8, .05, .22), solid=False) for x in (-38.4, -25.4)]; box('stone', (-32.6, .04, -7.95), (1.4, .05, .35), solid=False); letters('DESPACHOS', -32.6, 2.78, z0 - .165, .42, 'white', 0, .16)

def chair_(x, z, r, m='walnut'):
    with at(x, 0, z, r): box(m, (0, .45, 0), (.21, .02, .21), solid=False); box(m, (0, .74, -.20), (.20, .18, .015), solid=False); [box(m, (i * .18, .22 if j > 0 else .46, j * .18), (.016, .22 if j > 0 else .46, .016), solid=False) for i in (-1, 1) for j in (-1, 1)]; solid(0, .3, 0, .18, .3, .18, 'wood')

def yard():
    """Containers in rows with lanes between them, and the shed where people eat."""
    C = ['cred', 'cblue', 'cgrey', 'cgreen', 'crust', 'cyellow', 'cwhite']; q = np.random.default_rng(5)
    for z in (-31.4, -28.6, -21.0, -18.2):
        for x in (-53.6, -46.8, -40.0, -26.6, -19.8, -13.0):
            if (x, z) in ((-13.0, -18.2), (-53.6, -18.2), (-40.0, -21.0)): continue
            container(x, z, 0 if q.random() < .5 else 180, C[int(q.integers(7))])
            if q.random() < .52: container(x + q.uniform(-.1, .1), z, 0, C[int(q.integers(7))], y=2.6)
    container(-39.8, -20.9, 180, 'cgreen', open_=True); container(-53.2, -10.6, 90, 'cblue'); container(-53.2, -3.8, 90, 'cred'); container(-50.4, -3.6, 90, 'crust'); container(-53.2, -3.8, 90, 'cgrey', y=2.6); container(-52.4, 6.4, 0, 'cyellow')
    [crate(x, 0, z, s, r, 'planks') for x, z, s, r in ((-33.4, -24.6, (.6, .5, .6), 10), (-32.2, -24.9, (.45, .4, .45), -20), (-15.6, -24.8, (.55, .5, .55), 5), (-8.6, -30.8, (.6, .5, .6), 0), (-8.7, -29.4, (.5, .4, .5), 14))]; [K.post(x, z, 7.4, 'sodium', dx=dx) for x, z, dx in ((-33.2, -30.0, .8), (-7.4, -14.6, -.8), (7.4, 12.2, .8), (46.6, -30.6, -.8), (-48.4, 13.2, .8))]
    for z in (-26.2, -23.4, -16.0, -13.2): box('yellow', (-33.2, .013, z), (22.8, .004, .06), solid=False)
    for i in range(7): box('white', (-5.0 + i * 1.65, .013, -10.2), (.42, .004, 1.3), solid=False)
    for x, z in ((-56.2, -24.6), (9.4, 9.0), (56.2, 26.0)):  # masts that light the whole yard
        tube('steel', (x, 0, z), (x, 17, z), .16, 9); rod(x, 1.5, z, .2, 1.5, 'metal'); tube('steel', (x, 16.6, z), (x, 16.9, z), .9, 10, True); [box('dark', (x + .85 * np.cos(a), 16.5, z + .85 * np.sin(a)), (.20, .16, .10), np.degrees(-a) + 90, solid=False) for a in np.arange(0, 6.2, 1.05)]
    # canteen: a zinc roof on posts, two tables, a counter with the pots
    with at(-12.6, 0, 1.2, 90):
        [(box('oldwood', (x, 1.35, z), (.07, 1.35, .07), solid=False), rod(x, 1.3, z, .09, 1.3, 'wood')) for x in (-4.4, 0, 4.4) for z in (-2.7, 2.7)]; K.roof('zinc', 4.4, 2.7, 2.72, .7, .45); [(table(x, -.4, 0, 1.2, .40), bench(x, -1.25, 0, 1.2), bench(x, .45, 0, 1.2)) for x in (-1.8, 2.0)]; box('planks', (-3.9, .5, .6), (.28, .5, 1.5)); box('timber', (-3.9, 1.02, .6), (.34, .02, 1.6), solid=False); prop('panela', -3.9, 1.04, 1.4, 0, .7); prop('panela', -3.9, 1.04, .7, 40, .6); prop('garrafao', -3.95, 1.04, -.4); [tube(m, (-3.8, 1.04, u), (-3.8, 1.13, u), .038, 9, True) for u, m in ((-.05, 'white'), (.08, 'cblue'), (.21, 'white'))]; wall('z', -4.45, -2.7, 2.7, m='planks', h=2.7, foot=None, t=.04); box('card', (-4.38, 1.6, -.6), (.012, .34, .5), solid=False); [box('paper', (-4.365, 1.6 + R.uniform(-.15, .15), -.95 + i * .2), (.002, .10, .07), solid=False) for i in range(5)]; [bulb_(x, 2.35, -.4) for x in (-1.8, 2.0)]
    # weighbridge, forklift lane, water tower
    box('steel', (-2.6, .012, -24), (1.5, .012, 4.2), solid=False); [box('yellow', (s, .02, -24), (.04, .014, 4.3), solid=False) for s in (-4.15, -1.05)]
    with at(50.6, 0, -25.6, 0):
        for a in (45, 135, 225, 315): q_ = np.radians(a); tube('crust', (2.0 * np.cos(q_), 0, 2.0 * np.sin(q_)), (1.5 * np.cos(q_), 12, 1.5 * np.sin(q_)), .10, 8); rod(2.0 * np.cos(q_), 1.5, 2.0 * np.sin(q_), .13, 1.5, 'metal')
        for y in (4, 8): [tube('crust', (1.85 * np.cos(np.radians(a)), y, 1.85 * np.sin(np.radians(a))), (1.85 * np.cos(np.radians(a + 90)), y, 1.85 * np.sin(np.radians(a + 90))), .04, 6) for a in (45, 135, 225, 315)]
        tube('dirty', (0, 12, 0), (0, 16, 0), 2.9, 26); cone('cgrey', (0, 16, 0), (0, 17.3, 0), 3.1, .1, 26); cone('dirty', (0, 11.6, 0), (0, 12, 0), .4, 2.9, 26); box('dirty', (0, 11.98, 0), (2.0, .02, 2.0), solid=False)
    # electric cabin by the west wall
    with at(53.4, 0, 9.4, 0): w = dict(m='sky_', h=2.8, foot=None, t=.10); wall('x', -2.2, -2, 2, **w); wall('x', 2.2, -2, 2, **w); wall('z', 2, -2.1, 2.1, **w); wall('z', -2, -2.1, 2.1, [(-.55, .55, 0, 2.1)], **w); box('concrete', (0, 2.88, 0), (2.4, .08, 2.6)); leaf(-2, -.55, -90, 1.1, 2.05, 'ferro', 1, name='cabine'); frame('z', -2, -.55, .55, 2.08, 'steel'); box('metal', (1.84, 1.45, 0), (.10, .5, .6)); box('red', (1.71, 1.10, 0), (.03, .05, .022), solid=False); [box('paper', (1.735, 1.45 + j * .22, -.3 + i * .1), (.004, .045, .03), solid=False) for i in range(7) for j in range(2)]; box('metal', (.2, .7, 1.75), (.9, .7, .3)); lamp(0, 0, True, H=2.8); box('red', (-2.11, 2.35, 0), (.012, .14, .2), solid=False); room('concrete', None, -2, 2, -2.2, 2.2, y=.02)
    # side walls: rail gate to the west, a hole in the fence to the east
    wall('z', 58, -36, 14.0, m='dirty', h=2.9, foot=None, t=.12); wall('z', 58, 23.8, QUAY, m='dirty', h=2.9, foot=None, t=.12); [box('dirty', (58, 1.9, z), (.3, 1.9, .3)) for z in (14.0, 23.8)]; wall('z', -58, -36, 27.6, m='dirty', h=2.9, foot=None, t=.12); wall('z', -58, 29.4, 35.2, m='dirty', h=2.9, foot=None, t=.12); [box('dirty', (-58 + R.uniform(-.7, .7), .12, 28.5 + R.uniform(-.9, .9)), (R.uniform(.12, .3), R.uniform(.08, .16), R.uniform(.1, .25)), R.uniform(0, 90), solid=False) for _ in range(9)]
    wall('x', 14, 58, 64, m='dirty', h=2.9, foot=None, t=.12); wall('x', 23.8, 58, 64, m='dirty', h=2.9, foot=None, t=.12)
bulb_ = K.bulb

def crane(x, m='cyellow'):
    """Portal crane, nineteen metres, reaching over the ship."""
    box_ = lambda *a, **k: box(m, *a, **k)
    for sx in (-3.6, 3.6):
        for z in (28.6, 38.2): box_((x + sx, 6.0, z), (.30, 5.4, .30), solid=False); solid(x + sx, 1.5, z, .32, 1.5, .32, 'metal'); box('dark', (x + sx, .34, z), (.34, .30, .95)); [tube('dark', (x + sx - .12, .28, z + d), (x + sx + .12, .28, z + d), .27, 12, True) for d in (-.55, .55)]
        box_((x + sx, 11.2, 33.4), (.32, .42, 5.3), solid=False); tube(m, (x + sx, 1.2, 28.8), (x + sx, 10.8, 37.8), .12, 8); box_((x + sx, .95, 33.4), (.14, .16, 4.6), solid=False)
    for z in (28.6, 38.2): box_((x, 11.2, z), (3.6, .42, .32), solid=False)
    box_((x, 12.6, 33.4), (1.7, 1.2, 1.9), solid=False); box('glass', (x, 12.7, 35.32), (1.4, .55, .02), solid=False); box('cwhite', (x, 13.95, 33.0), (2.0, .16, 2.4), solid=False)
    a, b = np.array([x, 13.4, 34.6]), np.array([x, 23.0, 50.4])
    for sx in (-.8, .8): tube(m, a + [sx, 0, 0], b + [sx * .35, 0, 0], .11, 7); tube(m, a + [sx, 1.5, -.7], b + [sx * .35, .5, 0], .08, 6)
    for t in np.linspace(.04, .96, 12): p = a + (b - a) * t; k = .8 - .52 * t; tube(m, p + [-k, 0, 0], p + [k, 0, 0], .04, 5); tube(m, p + [-k, 0, 0], p + [-k, 1.5 - t, -.7 + .7 * t], .035, 5); tube(m, p + [k, 0, 0], p + [k, 1.5 - t, -.7 + .7 * t], .035, 5)
    tube('dark', (x, 14.4, 32.0), b, .025, 5); tube('dark', (x, 19.0, 33.0), b, .02, 5); tube(m, (x, 13.8, 33.0), (x, 19.0, 33.0), .10, 7)

def quay():
    room('stone', None, -58, 58, QUAY - 1.2, QUAY, y=.03); deck(0, QUAY - .5, 58, .72, .03); box('concrete', (0, -1.6, QUAY + .04), (58, 1.62, .05), skip='b', solid=False); box('yellow', (0, .045, QUAY - 1.35), (58, .012, .10), solid=False)
    crane(-20.0); crane(26.0, 'cred')
    for x in range(-52, 57, 9): tube('dark', (x, 0, QUAY - .55), (x, .44, QUAY - .55), .15, 12, True); tube('dark', (x - .27, .40, QUAY - .55), (x + .27, .40, QUAY - .55), .09, 9, True); solid(x, .22, QUAY - .55, .17, .22, .17); [tube('black', (x + 4.5, -.3, QUAY + .22), (x + 4.5, -1.5, QUAY + .22), .26, 12, True)]
    # goods waiting for the hook
    for x, z in ((-31.2, 34.4), (-28.6, 34.6), (-31.0, 31.2)):
        for j in range(3):
            for i in range(4): box('timber', (x - .85 + i * .56, .20 + j * .32, z), (.25, .13, 1.3), R.uniform(-1, 1), solid=False)
        solid(x, .55, z, 1.2, .55, 1.35, 'wood')
    pile(11.65, 35.0, 0); container(39.4, 30.6, 90, 'cblue'); container(42.6, 30.6, 90, 'cred'); container(42.6, 30.6, 90, 'cgreen', y=2.6); container(49.6, 32.8, 0, 'crust'); container(-47.6, 31.4, 0, 'cgrey'); container(-47.6, 34.4, 0, 'cred'); container(-47.6, 31.4, 0, 'cyellow', y=2.6)
    crate(17.6, 0, 33.2, (.6, .5, .6), 12, 'planks'); crate(18.9, 0, 33.6, (.5, .45, .5), -7, 'planks'); [prop('tambor', x, 0, z) for x, z in ((33.6, 27.0), (34.2, 27.5), (33.4, 27.8))]; [rod(x, .44, z, .29, .44, 'metal') for x, z in ((33.6, 27.0), (34.2, 27.5), (33.4, 27.8))]
    # the crane's switch box, at the foot of its leg
    box('metal', (-16.4, 1.35, 28.28), (.24, .34, .10)); box('red', (-16.4, 1.42, 28.165), (.04, .04, .02), solid=False); box('sign', (-16.48, 1.56, 28.17), (.02, .02, .012), solid=False)
    # steps down to the water, and the launch
    for i in range(7): box('stone', (52.0 - i * .42, -.12 - i * .24, QUAY + .55), (.21, .13, .5), solid=False)
    prop('lancha', 47.4, WATER - .42, QUAY + 1.9, -90); prop('canoa', -60.8, g(-60.8, 34.0) + .04, 33.6, 14)
    for _ in range(46): x, z = R.uniform(-64, -58.6), R.uniform(35.5, 46); s = R.uniform(.25, .8); box('stone', (x, g(x, z) + s * .2, z), (s, s * .55, s * .8), R.uniform(0, 180), solid=s > .5, tilt=K_tilt(R.uniform(-.3, .3)))
K_tilt = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])

DECK = 3.0
HOLD = -2.6
def pile(x, z, r, k=1.):
    """Five logs stacked the way they are loaded: three below, two in the hollows, wedges against rolling."""
    with at(x, 0, z, r):
        d = 1.0 * k; [prop('toro', (i - 1) * d, .47 * k, .12 * (i % 2), 90 + 180 * (i % 2), k) for i in range(3)]; [prop('toro', (i - .5) * d, .47 * k + d * .84, .06 - .1 * i, 91 + 180 * i, k) for i in range(2)]
        for s in (-1, 1): [box('timber', (s * (1.27 * k + .10), .09, q), (.13, .09, .16), solid=False) for q in (-1.9 * k, 1.9 * k)]
        solid(0, .47 * k, 0, 1.5 * k, .47 * k, 3.2 * k, 'wood'); solid(0, 1.2 * k, 0, 1.0 * k, .56 * k, 3.2 * k, 'wood')
def below(zc, hx0, hx1):
    """The hold under both hatches, and behind it the engine room."""
    X0, X1 = -19., 8.45
    with at(0, HOLD, zc, 0):
        box('oldwood', ((X0 + X1) / 2, -.05, 0), ((X1 - X0) / 2, .05, 5.2), skip='d', solid=False); [box('crust', ((X0 + X1) / 2, 2.75, s * 5.25), ((X1 - X0) / 2, 2.8, .05)) for s in (-1, 1)]; box('crust', (X0 - .05, 2.75, 0), (.05, 2.8, 5.2)); wall('z', X1, -5.2, 5.2, [(1.7, 2.8, 0, 2.05)], m='crust', h=5.55, t=.05, foot=None); frame('z', X1, 1.7, 2.8, 2.03, 'yellow')
        for x in np.arange(X0 + 1.4, X1, 2.7): [box('hullred', (x, 2.7, s * 5.12), (.06, 2.75, .10), solid=False) for s in (-1, 1)]; (x < hx0 or x > hx1) and box('hullred', (x, 5.45, 0), (.06, .10, 5.1), solid=False)
        # the way down: a real stair along the side of the open hatch, with treads, rails and room to walk under its high end
        sx, sz, sw, n = STAIR[0], STAIR[2], .5, 22; run, rise = STAIR[1] - sx, DECK - HOLD; at_y = lambda x: rise * (1 - (x - sx) / run)
        deck((STAIR[0] + STAIR[1]) / 2, sz, run / 2, sw, rise, 0); deck(sx - .12, sz, .13, sw + .1, rise); box('steel', (sx - .1, rise - .04, sz), (.12, .03, sw + .08), solid=False)
        for i in range(n): x = sx + (i + .5) * run / n; box('metal', (x, at_y(x) - .02, sz), (run / n * .56, .02, sw - .03), solid=False)
        for s in (-1, 1):
            tube('dark', (sx, rise - .10, sz + s * sw), (STAIR[1], -.02, sz + s * sw), .085, 6); tube('yellow', (sx, rise + .95, sz + s * sw), (STAIR[1], .95, sz + s * sw), .028, 7); tube('steel', (sx, rise + .5, sz + s * sw), (STAIR[1], .5, sz + s * sw), .016, 5)
            for x in np.linspace(sx, STAIR[1], 8): tube('yellow', (x, at_y(x) - .08, sz + s * sw), (x, at_y(x) + .95, sz + s * sw), .022, 6)
            [tube('dark', (x, 0, sz + s * sw), (x, at_y(x) - .1, sz + s * sw), .05, 7) for x in (sx + .25, sx + run * .45)]
        for i in range(12):
            a, b = sx + i * run / 12, sx + (i + 1) * run / 12; lo = at_y(b)
            if lo > .5: solid((a + b) / 2, lo - .28, sz, run / 24, .24, sw)
            else: solid((a + b) / 2, lo / 2, sz, run / 24, max(.01, lo / 2 - .01), sw)
            for s in (-1, 1): solid((a + b) / 2, (at_y(a) + lo) / 2 + .35, sz + s * (sw + .05), run / 24, .75, .04)
        # cargo: timber under the open hatch, crates and sacks further in
        pile(4.5, -.65, 90, .85)
        for x, z, a, b, c, r in ((-6.2, -3.6, .8, .6, .7, 4), (-7.9, -3.7, .7, .55, .65, -6), (-6.9, -3.5, .6, .45, .55, 9), (-10.4, -3.8, .85, .6, .7, 0), (-5.4, 3.9, .8, .6, .7, 3), (-8.4, 3.8, .75, .65, .7, -4), (-11.6, 3.7, .8, .6, .75, 6)): crate(x, 1.2 if (x, z) == (-6.9, -3.5) else 0, z, (a, b, c), r, 'planks')
        crate(*COPIAS[:1], 0, COPIAS[1], (.85, .5, .62), 0, 'planks'); box('sand', (COPIAS[0], 1.005, COPIAS[1]), (.78, .012, .55), solid=False); [prop('taca', COPIAS[0] - .3 + i * .24, 1.03, COPIAS[1] - .15 + .12 * (i % 2), 70 + i * 22, .8) for i in range(3)]; box('planks', (COPIAS[0] + 1.25, .5, COPIAS[1] + .5), (.85, .02, .62), 90, solid=False, tilt=np.array([[1, 0, 0], [0, .34, -.94], [0, .94, .34]]))
        for i in range(14): x, z = -14.2 + (i % 5) * .62, -3.7 + .5 * (i // 5 % 2); box('canvas', (x, .14 + .26 * (i // 5), z), (.33, .14, .24), R.uniform(-8, 8), solid=False)
        solid(-13.0, .4, -3.5, 1.7, .42, .55, 'wood')
        # somebody has been sleeping here
        box('cushion', (-17.6, .10, 3.6), (.5, .10, .95), solid=False); box('cream', (-17.6, .24, 4.3), (.3, .05, .16), solid=False); prop('garrafao', -16.8, 0, 4.3, 0); K.carton(-16.6, 0, 2.6, (.25, .2, .22), 12); tube('brass', (-16.9, 0, 3.4), (-16.9, .05, 3.4), .09, 9, True)
        [bulb_(x, 3.6, z) for x, z in ((-15.5, 1.2), (-9.4, -.6), (6.9, 3.6))]
    # ---- the engine
    with at(14.05, HOLD, zc, 0):
        k = dict(m='cgrey', h=4.3, t=.06, foot=None); box('metal', (0, -.04, 0), (5.55, .04, 4.2), skip='d', solid=False); [wall('x', s * 4.2, -5.5, 5.5, **k) for s in (-1, 1)]; wall('z', 5.55, -4.2, 4.2, **k); wall('z', -5.52, -4.2, 4.2, [(1.7, 2.8, 0, 2.05)], **k); box('cgrey', (0, 4.34, 0), (5.55, .04, 4.2), skip='u', solid=False)
        box('cgreen', (.4, .75, 0), (2.7, .75, .85)); box('cgreen', (.4, 1.62, 0), (2.5, .14, .5), solid=False)
        for i in range(5): tube('steel', (-1.6 + i * 1.0, 1.7, 0), (-1.6 + i * 1.0, 2.15, 0), .26, 12, True); tube('crust', (-1.6 + i * 1.0, 1.5, .55), (-1.6 + i * 1.0, 2.6, 1.0), .07, 6)
        tube('crust', (-2.2, 2.6, 1.0), (3.2, 2.6, 1.0), .17, 9); tube('crust', (3.2, 2.6, 1.0), (3.2, 4.3, 1.0), .17, 9); tube('steel', (-3.1, .8, 0), (-2.6, .8, 0), .62, 18, True); tube('steel', (-5.4, .8, 0), (-3.1, .8, 0), .10, 9)
        solid(-4.2, .8, 0, 1.2, .14, .14); [tube(m, (-5.4, y, z), (5.4, y, z), .07, 6) for y, z, m in ((3.6, -3.7, 'cred'), (3.8, -3.4, 'cwhite'), (3.6, 3.8, 'cblue'), (2.2, -4.0, 'steel'))]
        # the switchboard, a bench, drums
        box('metal', (PANEL[0] - 14.05, 1.35, PANEL[1] + .16), (.95, .85, .14)); [tube(m, (PANEL[0] - 14.05 - .6 + i * .3, 1.72, PANEL[1] + .02), (PANEL[0] - 14.05 - .6 + i * .3, 1.72, PANEL[1] - .01), .045, 9, True) for i, m in enumerate(('red', 'yellow', 'cgreen', 'cgreen', 'red'))]; [box('dark', (PANEL[0] - 14.05 - .6 + i * .3, 1.3, PANEL[1]), (.05, .10, .03), solid=False) for i in range(5)]
        box('oldwood', (-3.4, .86, -3.75), (1.3, .04, .32)); [box('oldwood', (-3.4 + a, .42, -3.75), (.05, .42, .28), solid=False) for a in (-1.1, 1.1)]; box('cred', (-3.9, .99, -3.75), (.24, .09, .14), solid=False); prop('jerrican', -2.4, .9, -3.75, 30); [(prop('tambor', x, 0, z, 40 * x), rod(x, .44, z, .29, .44, 'metal')) for x, z in ((4.9, 3.6), (4.3, 3.7), (4.9, -3.6))]
        [bulb_(x, 3.4, z) for x, z in ((-3.4, -1.9), (3.6, 2.2), (0, -2.4))]
    # nobody sees through the deck
    solid(-10.8, DECK - .10, zc, 8.2, .05, 5.2, 'metal'); solid(14.05, DECK - .10, zc, 5.65, .05, 5.2, 'metal'); [solid((hx0 + hx1) / 2, DECK - .10, zc + s * 4.3, 5.5, .05, .85, 'metal') for s in (-1, 1)]
# the ladder of the hold, the crates with the masks and the switchboard, as the missions know them
STAIR = (-2.45, 4.15, 2.72); COPIAS = (-15.2, 1.2); PANEL = (16.4, 3.98)
def ship():
    """MV Estrela do Sul, seventy metres, tied up with her bow to the east."""
    zc = QUAY + 8.4; half = 6.6; x0, x1 = -38., 34.  # bow, stern
    def beam(t): return half * np.minimum(1, (1 - np.clip(1 - t / .24, 0, 1) ** 2.2)) * (1 - .10 * sm(.90, 1, t))
    ts = np.concatenate([np.linspace(0, .26, 12), np.linspace(.30, 1, 14)]); ys = [-3.2, WATER + .15, .9, DECK - .05, DECK + 1.0]
    def P(t, s, y): f = 1 - .32 * np.clip((DECK + 1 - y) / 7, 0, 1) * np.clip(1 - t / .3, 0, 1); up = 2.2 * np.clip(1 - t / .22, 0, 1) ** 1.5 * (y > DECK - .2); return np.array([x0 + (x1 - x0) * (t + (1 - f) * .10), y + up, zc + s * beam(t) * (.80 + .20 * np.clip((y + 3.2) / 4, 0, 1)) * f])
    for s in (-1, 1):
        for a, b in zip(ts[:-1], ts[1:]):
            for j, (y, yy) in enumerate(zip(ys[:-1], ys[1:])):
                q = [P(a, s, y), P(b, s, y), P(b, s, yy), P(a, s, yy)]; q = q if s < 0 else q[::-1]; q = np.array(q); n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n) + 1e-9; n = n if n[2] * s > 0 else -n
                if np.cross(q[1] - q[0], q[2] - q[0]) @ n < 0: q = q[::-1]
                m = 'hullred' if j == 0 else 'hullblue' if j < 3 else 'hullwhite'
                if j == 3 and s < 0 and x0 + (x1 - x0) * a > -13.0 and x0 + (x1 - x0) * b < -6.0: continue  # the gap for the gangway
                quad(m, q, n, np.array([(a * 70, y), (b * 70, y), (b * 70, yy), (a * 70, yy)]) / 3)
                if j == 3: quad('hullwhite', (q - n * .10)[::-1], -n, np.array([(a * 70, y), (b * 70, y), (b * 70, yy), (a * 70, yy)]) / 3)
    e = [P(1, -1, -3.2), P(1, 1, -3.2), P(1, 1, DECK + 1), P(1, -1, DECK + 1)]; quad('hullblue', np.array(e[::-1]), np.array([1., 0, 0]), np.array([(0, 0), (4, 0), (4, 2), (0, 2)], float)); quad('hullwhite', np.array(e), np.array([-1., 0, 0]), np.array([(0, 0), (4, 0), (4, 2), (0, 2)], float)); letters('ESTRELA DO SUL', x1 + .05, 1.5, zc, .62, 'white', -90, .15); letters('ESTRELA DO SUL', -24.5, 1.7, zc - 6.62, .62, 'white', 0, .15)
    # deck with an open hatch
    hx0, hx1, hz0, hz1 = -2.6, 8.4, zc - 3.4, zc + 3.4
    for a, b, c, d in ((-31, hx0, zc - 6.4, zc + 6.4), (hx1, 33.8, zc - 6.4, zc + 6.4), (hx0, hx1, zc - 6.4, hz0), (hx0, hx1, hz1, zc + 6.4)): box('deckgreen', ((a + b) / 2, DECK - .04, (c + d) / 2), ((b - a) / 2, .04, (d - c) / 2), skip='nbpf', solid=False)
    for a, b, c, d in ((-31, hx0, zc - 6.4, zc + 6.4), (hx1, 33.8, zc - 6.4, zc + 6.4), (hx0, hx1, zc - 6.4, hz0), (hx0, hx1, hz1, zc + 6.4)): deck((a + b) / 2, (c + d) / 2, (b - a) / 2 + .01, (d - c) / 2 + .01, DECK)
    for c, h in (((-.4, DECK + .40, hz0), (2.3, .42, .10)), ((6.15, DECK + .40, hz0), (2.35, .42, .10)), (((hx0 + hx1) / 2, DECK + .40, hz1), ((hx1 - hx0) / 2 + .1, .42, .10)), ((hx0, DECK + .40, zc - .62), (.10, .42, 2.78)), ((hx1, DECK + .40, zc), (.10, .42, 3.4))): box('crust', c, h, solid=False)
    e = zc + STAIR[2] - .56; solid((hx0 + hx1) / 2, DECK + .3, (hz0 + e) / 2, (hx1 - hx0) / 2, .55, (e - hz0) / 2, 'edge'); solid((STAIR[1] + .3 + hx1) / 2, DECK + .3, (e + hz1) / 2, (hx1 - STAIR[1] - .3) / 2, .55, (hz1 - e) / 2, 'edge'); solid((hx0 + hx1) / 2, DECK + .3, hz1 + .05, (hx1 - hx0) / 2, .55, .08, 'edge')
    below(zc, hx0, hx1)
    # second hatch, closed; containers on deck; winches
    box('crust', (-13.6, DECK + .42, zc), (5.6, .42, 3.4)); [box('cgreen', (-13.6 + i * 2.2, DECK + .90, zc), (1.05, .07, 3.5), solid=False) for i in range(-2, 3)]; container(-25.4, zc - 1.4, 90, 'cblue', y=DECK); container(-22.6, zc - 1.4, 90, 'cgrey', y=DECK); container(-22.6, zc - 1.3, 90, 'crust', y=DECK + 2.6)
    for x in (-28.4,): box('dark', (x, DECK + .35, zc), (.5, .35, 1.4)); tube('dark', (x, DECK + .6, zc - 1.6), (x, DECK + .6, zc + 1.6), .34, 14, True)
    # mast with derricks between the hatches
    tube('white', (-5.2, DECK, zc), (-5.2, 16.5, zc), .28, 12); rod(-5.2, DECK + 1.5, zc, .32, 1.5, 'metal'); [tube('cyellow', (-5.2, DECK + 1.6, zc + s * .5), (1.6, 12.4, zc + s * 2.2), .11, 8) for s in (-1, 1)]; [tube('dark', (-5.2, 16.2, zc), (1.6, 12.4, zc + s * 2.2), .02, 5) for s in (-1, 1)]; box('white', (-5.2, 13.4, zc), (.1, .08, 2.4), solid=False)
    # superstructure at the stern, with a door on the deck and the bridge on top
    X0, X1 = 14.6, 29.4; k = dict(m='hullwhite', h=2.6, foot=None, t=.08, base=0)
    with at(0, DECK, zc, 0):
        wall('z', X0, -4.6, 4.6, [(-.55, .55, 0, 2.1), (-3.6, -2.7, 1.1, 1.9), (2.7, 3.6, 1.1, 1.9)], **k); wall('z', X1, -4.6, 4.6, **k); [wall('x', s * 4.6, X0, X1, [(16.6, 17.5, 1.1, 1.9), (20.2, 21.1, 1.1, 1.9), (23.8, 24.9, 0, 2.1)] if s < 0 else [(18.2, 19.1, 1.1, 1.9), (24, 24.9, 1.1, 1.9)], **k) for s in (-1, 1)]; box('hullwhite', (22, 2.66, 0), (7.6, .06, 4.9)); room('floor', None, X0, X1, -4.6, 4.6, y=.012); leaf(X0, -.55, -90, 1.1, 2.05, 'branca', 1, name='ponte'); leaf(23.8, -4.6, 0, 1.1, 2.05, 'branca', 1, name='bordo'); frame('z', X0, -.55, .55, 2.08, 'steel'); frame('x', -4.6, 23.8, 24.9, 2.08, 'steel')
        wall('z', 22.6, -4.5, 4.5, [(.8, 1.9, 0, 2.1)], m='hullwhite', h=2.6, foot=None, t=.05); frame('z', 22.6, .8, 1.9, 2.08, 'walnut'); table(18.2, 2.6, 0, 1.1, .5); [bench(18.2, z, 0, 1.1) for z in (1.6, 3.6)]; box('white', (16.6, .45, -4.1), (1.3, .45, .32)); box('steel', (16.6, .915, -4.1), (1.35, .015, .36), solid=False); prop('panela', 17.3, .93, -4.1, 0, .55); [box('metal', (20.4 + i * .5, .95, 4.32), (.235, .95, .2)) for i in range(4)]; [box('walnut', (28.6, .5 + j * 1.0, z), (.45, .05, .95), solid=False) for z in (-3.2, 3.2) for j in range(2)]; solid(28.6, .8, -3.2, .46, .8, .96, 'wood'); solid(28.6, .8, 3.2, .46, .8, .96, 'wood'); [box('navy', (28.6, .62 + j * 1.0, z), (.42, .06, .9), solid=False) for z in (-3.2, 3.2) for j in range(2)]; lamp(18.4, 0, True, 'x', H=2.6); lamp(26, 1.6, True, 'x', H=2.6); lamp(26, -2.4, True, 'x', H=2.6); wall('x', -.3, 22.65, 29.3, [(23.3, 24.3, 0, 2.1)], m='hullwhite', h=2.6, foot=None, t=.05); frame('x', -.3, 23.3, 24.3, 2.08, 'walnut'); leaf(23.3, -.3, 0, 1.0, 2.05, 'madeira', -1, lock='comandante', name='comandante'); desk(26.2, -3.75, 180, False); chair(26.2, -2.9, 0); picture(26.4, 1.7, -4.5, .45, .3, 0, ['bay', 'cblue', 'brass', 'cream']); box('walnut', (22.95, .5, -3.4), (.25, .5, .7)); box('red', (22.5, 1.5, -2.2), (.03, .2, .14), solid=False)
        # upper levels, only to look at
        box('hullwhite', (22.6, 4.0, 0), (5.6, 1.35, 4.2), solid=False); [box('glass', (17.9 + i * 1.5, 4.2, s * 4.21), (.32, .28, .012), solid=False) for i in range(7) for s in (-1, 1)]; box('hullwhite', (22.0, 6.6, 0), (3.8, 1.25, 5.6), solid=False); box('glass', (18.19, 6.95, 0), (.012, .48, 5.2), solid=False); [box('glass', (21.2, 6.95, s * 5.61), (2.6, .48, .012), solid=False) for s in (-1, 1)]; box('hullwhite', (22, 7.95, 0), (4.2, .10, 6.0), solid=False); tube('cblue', (26.4, 5.3, 0), (26.8, 10.4, 0), 1.0, 18, True); tube('cyellow', (26.52, 7.6, 0), (26.62, 8.7, 0), 1.03, 18); tube('white', (21, 8, 0), (21, 12.5, 0), .09, 8); box('white', (21, 11.2, 0), (.06, .10, 1.5), solid=False)
        [box('cred', (19.6 + i * 2.6, 3.1, 5.35), (1.0, .36, .55), solid=False) for i in range(2)]
    # gangway, with ropes
    L = 6.85; z0 = zc - 6.4 - L; deck(-9.6, z0 + L / 2, L / 2, .75, 0, DECK, -90)
    with at(-9.6, 0, z0, -90):
        [box('timber', (.35 + i * .45, .02 + (.35 + i * .45) / L * DECK, 0), (.17, .03, .72), solid=False) for i in range(15)]
        for s in (-1, 1): tube('steel', (0, .0, s * .76), (L, DECK, s * .76), .05, 6); tube('steel', (0, .98, s * .76), (L, DECK + .98, s * .76), .022, 6); [tube('steel', (u * L, u * DECK, s * .76), (u * L, u * DECK + 1, s * .76), .02, 5) for u in np.linspace(.02, 1, 6)]
        for s in (-1, 1): solid(L / 2, 1.9, s * .84, L / 2, 2.0, .05, 'metal')
    # what keeps people on board
    for a, b, zz in ((-31, -10.6, zc - 6.5), (-8.6, 33.8, zc - 6.5), (-31, 33.8, zc + 6.5)): solid((a + b) / 2, DECK + .5, zz, (b - a) / 2, .5, .08, 'metal')
    solid(-31, DECK + .5, zc, .1, .5, 6.4, 'metal'); solid(33.9, DECK + .5, zc, .1, .5, 6.4, 'metal'); [tube('cream', (x, .42, QUAY - .55), (xx, DECK + .7, zc - 6.0), .035, 6) for x, xx in ((-43, -33.0), (38, 33.6), (29, 31.0))]

def build():
    rails(); gate(); warehouse(); office(); yard(); quay(); ship()
    for x, z, _, s, _ in FLORA['coqueiro']: rod(x, g(x, z) + 3, z, .17 * s, 3.2, 'wood')
    [solid((a + b) / 2, 2, z, (b - a) / 2, 4, .3, 'edge') for a, b, z in ((-64, SHOPS[0], -53.2), (SHOPS[1], 64, -53.2), (SHOPS[0], SHOPS[1], -60.4))]; [solid(x, 2, -56.8, .1, 4, 3.6, 'edge') for x in SHOPS]; solid(-64.2, 3, -5, .4, 6, 62, 'edge'); solid(64.2, 3, -5, .4, 6, 62, 'edge')
    # the edge of the quay, open where the gangway starts; the ship's own rails take over from there
    for a, b in ((-58.4, -10.45), (-8.75, 58)): solid((a + b) / 2, .3, QUAY + .22, (b - a) / 2, .7, .12, 'edge')
    solid(-61, 0, 47.4, 3.4, 2, .3, 'edge'); solid(-57.9, -.6, 44, .3, 2, 4.2, 'edge')
    # the bay, with a gap where the ship keeps it out
    for x0, x1, z0, z1 in ((-190, 190, 34, 43.12), (-190, -19.06, 43.12, 53.68), (19.66, 190, 43.12, 53.68), (-190, 190, 53.68, 210)): K.quad('bay_', np.array([(x0, WATER, z0), (x0, WATER, z1), (x1, WATER, z1), (x1, WATER, z0)], float), np.array([0, 1., 0]), np.array([(x0, z0), (x0, z1), (x1, z1), (x1, z0)], float) / 3)
    # the sand spit across the bay: palms and houses, very small
    for i in range(46): x = R.uniform(-150, 150); box(['white', 'terracotta', 'sky_', 'cream'][i % 4], (x, 2.2 + (i % 3), 172 + R.uniform(-6, 6)), (R.uniform(3, 7), R.uniform(2, 4.5), 3), solid=False)
    box('sand', (0, -.6, 176), (190, 1.0, 14), solid=False)

PLACE = dict(build=build, H=4., sun=(.78, .40, .34), sunE=12.5, sunC=(1, .80, .56), sky=(.78, .94, 1.22), scale=4.6, look=(.40, 3.6, .035, .10, 1.0), backdrop=5, shadow=[0, 1, 0, 70, 56], inside=(-64.5, 64.5, -60.2, 56), heavy=(11.6, 1.6, -13.3, 0), cell=.36, reach=26., fog=(.62, .60, .56, .0022), water=WATER, dry=True,
    zones=[(11, 43, -29, 5, 1), (-44, -21, -7.4, 6.6, 2), (14.6, 29.4, 43.8, 53, 3), (-58, -7, -34, -14, 4), (-90, 90, 25, 90, 5), (-90, 90, -90, 90, 0)], eyes=[(0, 1.8, 3), (24, 1.8, -13), (-32.6, 1.7, -4.4), (18, 4.6, 48.4), (-30, 1.8, -24.8), (-2, 1.8, 32)], roofs=[(11, 43, -29, 5), (-44, -21, -7.4, 6.6), (14.6, 29.4, 43.8, 53), (51.4, 55.4, 7.2, 11.6)],
    ground=ground, extent=(-66, 66, -63, 54, 1.5), groundpx=768, splat=splat, splatpx=1024, layers=['concrete', 'sand', 'asphalt'], tiles=['concrete', 'sand', 'asphalt', 'bark'], tints=[(.92, .88, .82), (.72, .66, .60), (1.5, 1.45, 1.4)], flora=FLORA, floraextent=(-66, 66, -54, 54), soil=(.30, .27, .23),
    sources=[dict(kind='mar', at=[0, -1.2, 42], r=34), dict(kind='gerador', at=[-51, 1.8, 16.4], r=16), dict(kind='gerador', at=[53.6, 1, 9.4], r=7), dict(kind='gaivotas', at=[0, 8, 44], r=70), dict(kind='navio', at=[24, 8, 50], r=90), dict(kind='fogo', at=[-12, 1, 5.1], r=6)],
    probes=[dict(box=(-60, 60, -60, 56), step=2.6, ys=(.4, 1.5, 4.0, 8.)), dict(box=(-17.8, 9.0, -59.8, -53), step=1.3, ys=(.5, 1.4, 2.4)), dict(box=(-19, 19.6, 43.2, 53.6), step=1.4, ys=(HOLD + .4, HOLD + 1.5, HOLD + 3.)), dict(box=(11, 43, -29, 5), step=1.5, ys=(.4, 1.4, 3.)), dict(box=(-44, -21, -7.4, 10), step=1.1, ys=(.5, 1.4, 2.4)), dict(box=(14.6, 29.4, 43.8, 53), step=1.2, ys=(DECK + .4, DECK + 1.4, DECK + 2.3))],
    far=lambda c: np.where((c[:, 1] > 6) | (c[:, 2] < -49), .5, 1.) * np.where((c[:, 2] > 56) | (c[:, 2] < -60.6), .12, 1.) * np.where(c[:, 1] > 9, .6, 1.) * np.where(np.abs(c[:, 0]) > 64, .06, 1.))
