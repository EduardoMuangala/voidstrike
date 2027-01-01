"""The bay of Luanda, late on a Thursday afternoon: the promenade that follows the water in one long curve, the avenue with its palms, the town
behind it. The fort stands on its hill at the western end, the harbour with its cranes at the eastern one, and the Ilha lies across the water.

+z is north and the sea, +x is west. The bay is round: its middle lies at (0, 130), and everything stands on rings about it. A place is told
by its angle (degrees, towards the west) and by how far it lies from the middle."""
import numpy as np
import level as K, venda, bairro as B, horizonte
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, frame, bulb, table, bench, smooth as sm, value

# the promenade is pale concrete with a yellow line by the water, and the water is green-blue; the towers are of green glass
K.MAT['carpet_'] = K.tinted('fabric', (3.4, 3.7, 4.0)); K.MAT['laca_'] = K.T((.60, .61, .62), rough=.45); K.MAT['escada_'] = K.T((.80, .785, .75), rough=.8); K.MAT['degrau_'] = K.tinted('parquet', (1.25, 1.12, .98)); K.MAT['luz_'] = K.T((.8, .8, .8), rough=.5, kind=2, emit=(13., 12.6, 11.4), boost=5.); K.MAT['pipe_'] = K.T((.30, .31, .32), 'metal', 1.4, rough=.6); K.MAT['lajes'] = K.T((.50, .455, .41), 'concrete', 2.6, tint=(1.86, 1.70, 1.55)); K.MAT['risca'] = K.T((.52, .33, .05), rough=.8); K.MAT['baia_'] = K.T((.010, .062, .070), rough=.08, kind=3); K.MAT['verde_'] = K.T((.018, .110, .095), rough=.05); K.MAT['azul_'] = K.T((.030, .085, .120), rough=.05); K.MAT['laranja_'] = K.tinted('stucco', (.98, .46, .24)); K.DENS['baia_'] = .05; K.MATS[:] = list(K.MAT)
R = np.random.default_rng(244); WATER = -1.25; CZ = 130.
QUAY, WALK, ROAD0, ROAD1, FRONT, LANE0, LANE1 = 130., 146., 146., 160., 164.6, 178.5, 186.
END = 53.
def xy(a, r): q = np.radians(a); return r * np.sin(q), CZ - r * np.cos(q)
def on(a, r, y=0, turn=0):
    """A frame on the ring: its +z looks at the water, its +x goes west along the curve."""
    x, z = xy(a, r); return at(x, y, z, -a + turn)
def polar(x, z): return np.degrees(np.arctan2(x, CZ - z)), np.hypot(x, z - CZ)
def ring(m, r0, r1, a0, a1, y=.01, st=2.):
    n = max(1, int(np.ceil((a1 - a0) / st))); A = np.linspace(a0, a1, n + 1); per = K.MAT[m]['per']
    for a, b in zip(A[:-1], A[1:]):
        P = [xy(a, r1), xy(a, r0), xy(b, r0), xy(b, r1)]; L = np.radians([a, a, b, b]) * (r0 + r1) / 2; K.quad(m, np.array([(p[0], y, p[1]) for p in P]), np.array([0, 1., 0]), np.stack([L, [r1, r0, r0, r1]], 1) / per)
def kerb(m, r, a0, a1, h=.10, w=.12, solid_=False, st=2.):
    n = max(1, int(np.ceil((a1 - a0) / st))); A = np.linspace(a0, a1, n + 1)
    for a, b in zip(A[:-1], A[1:]):
        with on((a + b) / 2, r): box(m, (0, h / 2, 0), (np.radians(b - a) * r / 2 + .02, h / 2, w), skip='d', solid=solid_)
def edge(r, a0, a1, y0=1.5, h=3., st=4.):
    n = max(1, int(np.ceil((a1 - a0) / st))); A = np.linspace(a0, a1, n + 1)
    for a, b in zip(A[:-1], A[1:]):
        with on((a + b) / 2, r): solid(0, y0, 0, np.radians(b - a) * r / 2 + .1, h, .15, 'edge')

FORT = xy(69, 197)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); a, r = polar(x, z); sea = sm(130.9, 129.7, r) * (np.abs(a) < 100)
    hill = 17. * sm(46, 17, np.hypot((x - FORT[0]) * .82, z - FORT[1])) + .8 * value(x / 9, z / 9, 3) * sm(46, 30, np.hypot(x - FORT[0], z - FORT[1])); return np.where(sea > 0, -.06 - 3.6 * sea, -.06 + hill)
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); a, r = polar(x, z); d = np.hypot(x - FORT[0], z - FORT[1]); return np.stack([np.clip(.5 + .5 * n, 0, 1), np.clip(sm(60, 30, d) * (.7 + .5 * n), 0, 1), np.clip(sm(131, 128, r), 0, 1)], -1)
row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
PALMS = [xy(a, 153.) for a in np.arange(-50, 51, 5.0)] + [xy(a, 143.4) for a in (-47, -41, -35.5, -22.5, -6.5, 5.5, 19.5, 24, 34.5, 46, 50)]
def plants():
    ilha = [(x, z) for x, z in zip(np.linspace(150, 62, 26) + R.uniform(-3, 3, 26), np.linspace(176, 372, 26))]; hill = [(FORT[0] + np.cos(t) * q, FORT[1] + np.sin(t) * q) for t, q in zip(R.uniform(0, 6.28, 34), R.uniform(24, 42, 34))]; bush = [(x, z) for x, z in hill if polar(x, z)[1] > 133 and polar(x, z)[0] > 56]
    beds = [tuple(np.array(xy(a, 153.)) + R.uniform(-.5, .5, 2)) for a in np.arange(-49, 50, 2.1)]; R.shuffle(beds)
    return dict(coqueiro=np.concatenate([row(PALMS, .92, 1.12), row([p for p in ilha if p[1] < 225], .9, 1.2)]), acacia=row([xy(a, 170) for a in (30.2, -11.4)] + bush[:5], .8, 1.05), folha=row(beds[:22], .5, .8), arbusto=row(beds[22:] + bush[5:16], .5, 1.), moita=row(bush[16:] or bush[:3], .6, 1.1))
FLORA = plants()

# ------------------------------------------------------------------ what a house on the avenue is made of
def torre(w, d, n, m='glassy', trim='cwhite', podium='marble'):
    """An office tower of glass, with a floor of shops below."""
    h = 5. + n * 3.4; box(podium, (0, 2.5, 0), (w, 2.5, d), skip='d'); box('glass', (0, 2.2, d + .02), (w * .86, 1.7, .03), solid=False, skip='b'); [box(trim, (x, 2.4, d + .06), (.07, 2.1, .06), solid=False) for x in np.linspace(-w * .86, w * .86, 7)]; box(trim, (0, 5.0, d * .1), (w + .5, .16, d * 1.1), solid=False)
    box(m, (0, 5 + (h - 5) / 2, -.4), (w - .5, (h - 5) / 2, d - .6), solid=False, skip='d')
    for i in range(n + 1): box(trim, (0, 5.2 + i * 3.4, -.4), (w - .42, .16, d - .52), solid=False)
    for x in np.linspace(-w + .6, w - .6, max(4, int(w / 1.6))): box(trim, (x, 5 + (h - 5) / 2, d - .92), (.06, (h - 5) / 2, .07), solid=False, skip='bud')
    box(trim, (w * .2, h + 1.4, -.6), (w * .4, 1.3, d * .4), solid=False)
def arcos(w, d, n, m, trim='caiado', bays=7, low='arc', arc_h=3.9):
    """A house of the old town: an arcade on the pavement, tall windows with shutters above it, a cornice, a balustrade."""
    h = arc_h + .5 + n * 3.9; box(m, (0, h / 2, -1.2), (w, h / 2, d - 1.2), skip='d'); box(m, (0, arc_h + .5 + (h - arc_h - .5) / 2, d - 1.2), (w, (h - arc_h - .5) / 2, 1.2), solid=False); u = 2 * w / bays
    for i in range(bays + 1):
        x = -w + i * u; q = .34 if 0 < i < bays else .42; x = np.clip(x, -w + q, w - q); box(trim, (x, arc_h * .36, d - .30), (q, arc_h * .36, .30)); box(trim, (x, arc_h * .72 + .07, d - .30), (q + .08, .07, .38), solid=False)
    for i in range(bays):
        c = -w + (i + .5) * u; r = u / 2 - .34; T = np.linspace(0, np.pi, 9); y0 = arc_h * .72
        for k in range(8):  # an arch, and what fills the corners above it
            a, b = T[k], T[k + 1]; p, q = (c + r * np.cos(a), y0 + min(r, arc_h - y0 + .2) * np.sin(a)), (c + r * np.cos(b), y0 + min(r, arc_h - y0 + .2) * np.sin(b)); mx = (p[0] + q[0]) / 2; my = min(p[1], q[1]); box(trim, (mx, (my + arc_h + .5) / 2, d - .30), (abs(p[0] - q[0]) / 2 + .01, (arc_h + .5 - my) / 2, .28), solid=False)
        with at(c, 0, d - 2.40, 0): (B.porta(0, 'walnut', .62, 2.7, trim) if i % 2 == bays // 2 % 2 else B.janela(0, 1.75, .62, .9, True, trim))
        for f in range(n):
            y = arc_h + .5 + f * 3.9; box(trim, (c, y + 1.85, d + .03), (.78, 1.30, .05), solid=False, skip='b'); box('glass', (c, y + 1.80, d + .07), (.55, 1.12, .02), solid=False, skip='b'); [box('cgreen' if m != 'agua' else 'white', (c + s * .82, y + 1.80, d + .10), (.26, 1.12, .025), s * 9, solid=False) for s in (-1, 1)]; box(trim, (c, y + 3.28, d + .10), (.90, .07, .14), solid=False)
            box(trim, (c, y + .30, d + .30), (.95, .05, .32), solid=False); [tube('dark', (c + v, y + .35, d + .58), (c + v, y + 1.15, d + .58), .012, 3) for v in np.linspace(-.9, .9, 7)]; box('dark', (c, y + 1.16, d + .58), (.93, .02, .02), solid=False)
    for y, e, q in ((arc_h + .5, .18, .10), (h, .34, .16)): box(trim, (0, y, 0), (w + e, q, d + e), solid=False)
    for x in np.linspace(-w + .2, w - .2, int(w * 2 / .75)): box(trim, (x, h + .48, d - .05), (.07, .32, .07), solid=False, skip='ud')
    box(trim, (0, h + .86, d - .05), (w, .07, .14), solid=False); [box(trim, (x, h + .5, d - .05), (.22, .5, .22), solid=False) for x in np.linspace(-w + .2, w - .2, 5)]; return h
def cupula(x, y, z, r, m='salmao', k=12):
    tube('caiado', (x, y, z), (x, y + r * .9, z), r, 24); [tube('caiado', (x + (r + .12) * np.cos(a), y, z + (r + .12) * np.sin(a)), (x + (r + .12) * np.cos(a), y + r * .86, z + (r + .12) * np.sin(a)), .13, 6) for a in np.arange(k) * 2 * np.pi / k]
    [box('glass', (x + (r + .01) * np.sin(a), y + r * .45, z + (r + .01) * np.cos(a)), (r * .14, r * .30, .03), np.degrees(a), solid=False) for a in (np.arange(k) + .5) * 2 * np.pi / k]; tube('caiado', (x, y + r * .9, z), (x, y + r * 1.0, z), r + .32, 24, True)
    T = np.linspace(0, np.pi / 2, 8); [cone(m, (x, y + r * 1.0 + r * 1.05 * np.sin(a), z), (x, y + r * 1.0 + r * 1.05 * np.sin(b), z), r * np.cos(a), max(.06, r * np.cos(b)), 24) for a, b in zip(T[:-1], T[1:])]
    top = y + r * 2.05; tube('caiado', (x, top - .1, z), (x, top + r * .35, z), r * .16, 10); cone(m, (x, top + r * .35, z), (x, top + r * .7, z), r * .20, .03, 10)
def palacio():
    """The pink house with the dome, that everybody draws when they draw the bay."""
    w, d = 19., 6.2; h = arcos(w, d, 2, 'salmao', 'caiado', 13, arc_h=4.2); box('salmao', (0, h * .5 + .6, .5), (5.2, h * .5 + .6, d + .3), solid=False); box('caiado', (0, h + 1.35, .5), (5.5, .18, d + .6), solid=False)
    [tube('caiado', (x, 4.7, d + 1.15), (x, h + .5, d + 1.15), .34, 12) for x in (-4.4, -2.6, 2.6, 4.4)]; box('caiado', (0, h + .9, d + 1.0), (5.3, .42, .6), solid=False); box('caiado', (0, 4.45, d + 1.0), (5.3, .25, .65), solid=False); [box('caiado', (x, 2.1, d + 1.1), (.42, 2.1, .42)) for x in (-4.4, -2.6, 2.6, 4.4)]
    cupula(0, h + 1.5, 0, 4.2, 'salmao'); [cupula(s * 16.6, h + .9, 1.4, 1.7, 'salmao', 8) for s in (-1, 1)]; box('walnut', (0, 1.75, d + .84), (1.2, 1.75, .05), solid=False); box('glass', (0, 7.2, d + .84), (1.2, 1.6, .04), solid=False); box('glass', (0, 11.0, d + .84), (1.2, 1.5, .04), solid=False)
    for i in range(3): box('marble', (0, .06 + i * .12, d + 1.9 - i * .35), (3.4 - i * .3, .06, .9 - i * .3), solid=False)
Q = np.random.default_rng(77)
def bloco(w, d, n, m, trim='dirty', step=3.1, f0=3.6, varanda=True, porta_=True, back=True):
    """A block of flats told in few strokes: bands between the floors, windows with a sill, balconies one above the other, shops below."""
    h = f0 + n * step; box(m, (0, h / 2, 0), (w, h / 2, d), skip='d'); k = max(2, int(round(2 * w / 3.2))); u = 2 * w / k; odd = int(Q.integers(2))
    for i in range(n + 1): box(trim, (0, f0 + i * step, 0), (w + .09, .10, d + .09), solid=False, skip='ud' if 0 < i < n else '')
    for j in range(k):
        x = -w + (j + .5) * u
        if porta_:
            if j == k // 2: B.porta(x, 'walnut', .6, 2.4)
            else: c = ['steel', 'cgreen', 'cblue', 'crust'][int(Q.integers(4))]; box('dark', (x, 1.35, d + .02), (u * .38, 1.35, .03), solid=False, skip='bd'); box(c, (x, 1.32, d + .05), (u * .36, 1.30, .02), solid=False, skip='bd'); box(['cred', 'cyellow', 'teal', 'cblue'][int(Q.integers(4))], (x, 2.95, d + .10), (u * .40, .24, .06), solid=False, skip='b')
        for i in range(n):
            y = f0 + i * step; bal = varanda and (j + odd) % 2 == 0
            box('glass', (x, y + (1.15 if bal else 1.55), d + .03), (u * .24 if bal else .50, 1.0 if bal else .66, .02), solid=False, skip='bd'); box(trim, (x, y + 2.26, d + .06), (u * .27 if bal else .60, .04, .06), solid=False, skip='b')
            if bal: box(trim, (x, y + .06, d + .52), (u * .42, .06, .50), solid=False, skip='b'); [box('agua_' if n % 2 else 'dark', (x, y + (.54 if n % 2 else .22 + .27 * q_), d + .99), (u * .42, .40 if n % 2 else .014, .008), solid=False) for q_ in range(1 if n % 2 else 3)]; box('steel' if n % 2 else 'dark', (x, y + .98, d + .99), (u * .43, .024, .03), solid=False); [box('agua_' if n % 2 else 'dark', (x + a * u * .41, y + (.54 if n % 2 else .98), d + .52), (.008, .40 if n % 2 else .02, .46), solid=False) for a in (-1, 1)]
            else: box(trim, (x, y + .82, d + .07), (.62, .04, .08), solid=False, skip='b')
            if Q.random() < .16: box('cwhite', (x + u * .33, y + 2.0, d + .20), (.36, .25, .16), solid=False, skip='b')
            if back: box('glass', (x, y + 1.55, -d - .02), (.45, .6, .02), solid=False, skip='fud')
        if back: box('cgrey' if j % 3 else 'crust', (x, 1.15, -d - .03), (.5 if j % 3 else 1.1, 1.15, .03), solid=False, skip='fd')
    for x, z, a, b in ((0, d, w, .08), (0, -d, w, .08), (w, 0, .08, d), (-w, 0, .08, d)): box(m, (x, h + .42, z), (a, .38, b), solid=False, skip='d')
    box(trim, (w * .3, h + 1.2, -d * .2), (1.4, 1.2, 1.2), solid=False, skip='d'); [box(['navy', 'black', 'sky_'][i], (-w * .5 + i * 1.4, h + .7, -d * .3), (.5, .62, .5), 20 * i, solid=False, skip='d') for i in range(2)]
def esplanada(xs, z, y=0):
    for i, (x, dz) in enumerate(xs):
        B.mesa(x, z + dz, y, 'cwhite', 4, ['cred', 'cyellow'][i % 2], 20 * i); tube('steel', (x, y, z + dz), (x, y + 2.35, z + dz), .025, 6); cone(['cream', 'cred'][i % 2], (x, y + 2.05, z + dz), (x, y + 2.45, z + dz), 1.35, .04, 8)
def lampiao(a, r, h=5.2, two=False):
    with on(a, r):
        tube('dark', (0, 0, 0), (0, h, 0), .06, 8); tube('dark', (0, 0, 0), (0, .5, 0), .12, 8); rod(0, 1.5, 0, .10, 1.5, 'metal')
        for s in ((-1, 1) if two else (1,)): tube('dark', (0, h - .15, 0), (0, h, s * .8), .03, 5); box('dark', (0, h, s * 1.0), (.11, .04, .28), solid=False); box('white', (0, h - .045, s * 1.0), (.08, .006, .22), solid=False)
def banco(a, r, turn=0):
    with on(a, r, 0, turn): box('timber', (0, .44, 0), (.95, .035, .23), solid=False); box('timber', (0, .78, -.26), (.95, .14, .03), solid=False); [box('concrete', (s * .72, .21, 0), (.07, .21, .20), solid=False) for s in (-1, 1)]; solid(0, .32, 0, .95, .32, .25, 'wood')

# where things are: angle and ring
SKATE, GELADO, FOTO, CAIS, GRUPO, GRELHA, PARAGEM = (39., 138.), (25., 141.6), (12.5, 139.), 0., (-14., 138.), (-31., 141.4), (-45., 144.)
CASA = (-33.2, 169.8)                                                    # the costume room of the carnival group, in a street of the Baixa
STREETS = (30.2, -11.4, -29.4)
def chao():
    ring('lajes', QUAY, ROAD0, -END - 6, END + 6, .0, 2.); ring('tar', ROAD0, 151.7, -END - 14, END + 12, -.012, 2.); ring('tar', 154.3, ROAD1, -END - 14, END + 12, -.012, 2.); ring('grass', 151.8, 154.2, -END - 12, END + 10, .03, 2.); ring('calcada', ROAD1, FRONT + 1.4, -END - 6, END + 6, .0, 2.); ring('concrete', FRONT + 1.3, LANE0 - .3, -END - 6, END + 6, -.03, 3.); ring('tar', LANE0 - .4, LANE1, -END - 6, END + 6, -.01, 2.)
    # a yellow line by the water, and joints between the slabs
    ring('risca', 131.55, 131.80, -END - 5, END + 5, .004); ring('concrete', 134.0, 134.05, -END, END, .004); ring('concrete', 140.0, 140.05, -END, END, .004); [K.quad('concrete', np.array([(p[0], .004, p[1]) for p in (xy(a, 145.8), xy(a, 131.9), xy(a + .025, 131.9), xy(a + .025, 145.8))]), np.array([0, 1., 0]), np.zeros((4, 2))) for a in np.arange(-END, END, 2.6)]
    [kerb('concrete', r, -END - 10, END + 10, .09, .09) for r in (ROAD0, 151.75, 154.25, ROAD1)]
    for r in (148.9, 157.2): [K.quad('white', np.array([(p[0], -.004, p[1]) for p in (xy(a, r + .06), xy(a, r - .06), xy(a + .8, r - .06), xy(a + .8, r + .06))]), np.array([0, 1., 0]), np.zeros((4, 2))) for a in np.arange(-END - 10, END + 10, 1.9)]
    for a in (-3., 20.5, -26.):  # where one crosses
        for k in range(12):
            if not 5 <= k <= 6:
                r = 146.6 + k * 1.17; P = [xy(a - .8, r + .30), xy(a - .8, r - .30), xy(a + .8, r - .30), xy(a + .8, r + .30)]; K.quad('white', np.array([(p[0], -.003, p[1]) for p in P]), np.array([0, 1., 0]), np.zeros((4, 2)))
        ring('calcada', 151.8, 154.2, a - .9, a + .9, .034, 1.)
    for a in STREETS:
        with on(a, 172.): box('tar', (0, -.05, 0), (3.6, .05, 7.4), solid=False, skip='d'); [box('concrete', (s * 3.55, .04, 0), (.09, .05, 7.0), solid=False) for s in (-1, 1)]
def paredao():
    """The wall along the water: low enough to sit on, open only where steps go down to the boats."""
    for a0, a1 in ((-END - 6, CAIS - 1.0), (CAIS + 1.0, END + 6)): kerb('lajes', QUAY + .25, a0, a1, .46, .28, True, 2.); edge(QUAY + .05, a0, a1, 1.6, 2.2)
    n = 60; A = np.linspace(-END - 30, END + 30, n + 1)
    for a, b in zip(A[:-1], A[1:]):
        with on((a + b) / 2, QUAY - .1): box('pedra_', (0, -1.2, 0), (np.radians(b - a) * QUAY / 2 + .05, 1.18, .25), solid=False, skip='db')
    for a in np.arange(-END, END + 1, 9.4): lampiao(a, 132.4); lampiao(a + 4.7, 153., 7.2, True); lampiao(a, 161.0)
    for a in (-50, -39, -36.4, -24, -20.4, -7.6, 7.4, 18, 31, 45, 48.6): banco(a, 133.6); 
    for a in (-42, -18, 8.6, 33): banco(a, 144.2, 0)
    for a in (-48.4, -46.8, -27.6, -26.0, -3.6, -2.0, 21.2, 22.8, 35.6, 37.2, 47.6, 49.2):
        with on(a, 144.9): box('cwhite', (0, .23, 0), (.62, .23, .30), skip='d'); box('dark', (0, .02, 0), (.56, .02, .25), solid=False, skip='ud')
    for a in (-38, -9, 16, 43):
        with on(a, 144.4): tube('cgreen', (0, 0, 0), (0, .85, 0), .26, 12); solid(0, .45, 0, .26, .45, .26)
def cais():
    """Steps, a short stage on piles, and the boats of the fishermen."""
    with on(CAIS, QUAY - 6.2):
        [box('concrete', (0, -.10 - i * .14, 5.9 - i * .32) if 0 else (0, -.12, 5.6), (1.7, .12, .7), solid=False) for i in range(1)]; box('timber', (0, -.10, 0), (1.6, .05, 6.3), solid=False); deck(0, 0, 1.6, 6.6, -.05)
        for s in (-1, 1):
            for q in np.linspace(-5.8, 5.6, 5): tube('bark', (s * 1.5, -4, q), (s * 1.5, .80, q), .10, 8); rod(s * 1.5, .3, q, .11, .6, 'wood')
            for q in np.linspace(-5.8, 5.6, 5)[:-1]: tube('cream', (s * 1.5, .66, q), (s * 1.5, .66, q + 2.85), .018, 5)
            solid(s * 1.62, 1.4, 0, .05, 2.2, 6.2, 'edge')
        solid(0, 1.4, 6.35, 1.6, 2.2, .05, 'edge')
        # the ground itself ends two metres before the wall of the quay: without this one falls into the water at the first plank
        deck(0, -7.52, 2.7, 1.13, -.055); [solid(q * 2.05, 1.4, -6.35, .42, 2.2, .05, 'edge') for q in (-1, 1)]
        prop('canoa', 3.1, WATER - .12, 1.2, 4); prop('canoa', 4.7, WATER - .12, -.6, -7); prop('bote', -3.4, WATER - .1, 1.5, 2); prop('balde', 1.1, -.05, 3.6); box('cblue', (-1.05, .17, 4.0), (.34, .22, .24)); prop('banco', .9, -.05, 4.8)
def passeio_():
    """Who has settled along the walk: ice cream, a photographer with a painted sky, the skaters, the group that rehearses."""
    with on(*GELADO): venda.stand('cred', 1.2, 'x'); box('white', (0, .52, .05), (1.1, .44, .40), solid=False); prop('geleira', -1.9, 0, .1, 10); solid(-1.9, .4, .1, .5, .4, .35, 'metal'); esplanada(((2.9, 1.2), (4.6, -.8)), 0)
    with on(FOTO[0], FOTO[1], 0, 180):  # the canvas with its back to the town, so that the light falls on whoever sits
        box('sky_', (0, 1.35, -1.6), (1.75, 1.15, .02)); box('cwhite', (-.7, 1.9, -1.575), (.55, .14, .004), solid=False); box('cwhite', (.7, 2.1, -1.575), (.42, .11, .004), solid=False); box('teal', (0, .62, -1.575), (1.75, .42, .004), solid=False); [tube('oldwood', (s * 1.8, 0, -1.62), (s * 1.8, 2.6, -1.62), .035, 6) for s in (-1, 1)]; tube('oldwood', (-1.8, 2.55, -1.62), (1.8, 2.55, -1.62), .03, 6)
        box('walnut', (0, .44, -.75), (.55, .04, .22), solid=False); [box('walnut', (s * .45, .21, -.75), (.04, .21, .18), solid=False) for s in (-1, 1)]; solid(0, .3, -.75, .55, .3, .24, 'wood')
        [tube('oldwood', (.25 * np.cos(q) * 1.4, 0, 2.0 + .25 * np.sin(q) * 1.4), (.06 * np.cos(q), 1.15, 2.0 + .06 * np.sin(q)), .02, 5) for q in (.4, 2.5, 4.6)]; box('walnut', (0, 1.36, 2.0), (.17, .19, .23), solid=False); tube('brass', (0, 1.38, 1.77), (0, 1.38, 1.62), .06, 12, True); box('dark', (0, 1.42, 2.30), (.15, .20, .10), solid=False); solid(0, .8, 2.05, .25, .8, .3, 'wood')
        table(2.4, 1.6, 0, .55, .30); [box('paper', (2.05 + i * .17, .755, 1.52 + .06 * (i % 2)), (.06, .002, .08), 9 * i - 14, solid=False) for i in range(5)]; box('paper', (2.95, 1.2, 1.3), (.02, .5, .4), solid=False); prop('balde', 3.2, 0, 2.2)
    with on(*SKATE):
        for s in (-1, 1):
            for i in range(9): q = i / 8 * np.pi / 2.35; box('concrete', (s * (3.0 + 1.9 * np.sin(q)), 1.9 * (1 - np.cos(q)) - .04 + .02, 0), (.20, .05, 2.2), solid=False, tilt=np.array([[np.cos(q), -s * np.sin(q), 0], [s * np.sin(q), np.cos(q), 0], [0, 0, 1]]))
            solid(s * 5.0, .6, 0, .45, .7, 2.2, 'stone'); box('concrete', (s * 5.35, .62, 0), (.55, .62, 2.2), solid=False)
        box('steel', (0, .42, 2.7), (1.5, .03, .03)); [box('steel', (s * 1.3, .2, 2.7), (.03, .2, .03), solid=False) for s in (-1, 1)]
    with on(*GRUPO):  # a stage no higher than a step, the drums, a line of flags
        box('planks', (0, .11, -4.4), (4.6, .11, 1.9), solid=False); deck(0, -4.4, 4.6, 1.9, .22); [prop('ngoma', x, .22, -4.7 + .3 * (i % 2), 40 * i) for i, x in enumerate((-2.6, -1.5, -.4, .7))]; [prop('coluna', s * 4.1, .22, -3.4, s * -14) for s in (-1, 1)]; [solid(s * 4.1, .9, -3.4, .34, .7, .3, 'metal') for s in (-1, 1)]; [solid(x, .6, -4.6, .3, .45, .3, 'wood') for x in (-2.6, -1.5, -.4, .7)]
        for s in (-1, 1): tube('bark', (s * 7.4, 0, -6.6), (s * 7.4, 4.6, -6.6), .06, 7); tube('bark', (s * 7.4, 0, 5.2), (s * 7.4, 4.6, 5.2), .06, 7); rod(s * 7.4, 1.5, -6.6, .08, 1.5, 'wood'); rod(s * 7.4, 1.5, 5.2, .08, 1.5, 'wood')
        for (x0, z0), (x1, z1) in (((-7.4, -6.6), (7.4, -6.6)), ((-7.4, 5.2), (7.4, 5.2)), ((-7.4, -6.6), (7.4, 5.2)), ((7.4, -6.6), (-7.4, 5.2))):
            for i in range(15): t = (i + .5) / 15; y = 4.55 - 1.0 * 4 * t * (1 - t) * .6; box(['cred', 'cyellow', 'cgreen', 'cblue', 'cushion'][i % 5], (x0 + (x1 - x0) * t, y - .13, z0 + (z1 - z0) * t), (.10, .13, .006), np.degrees(np.arctan2(-(z1 - z0), x1 - x0)), solid=False)
            B.fio((x0, 4.55, z0), (x1, 4.55, z1), .6, 9, .006)
        box('cred', (0, 2.2, -6.62), (3.6, .5, .02), solid=False); box('cyellow', (0, 2.2, -6.595), (3.3, .06, .004), solid=False)
    with on(47.5, 169.5) if 0 else on(-37.2, 138.6):
        for k in range(8):
            t0, t1 = np.pi * k / 8, np.pi * (k + 1) / 8
            for z0, z1, r0, r1 in ((-2.6, 0, 2.5, 3.3), (0, 2.6, 3.3, 2.5)): K.quad('cwhite', np.array([(-r0 * np.cos(t0), r0 * .95 * np.sin(t0), z0), (-r1 * np.cos(t0), r1 * .95 * np.sin(t0), z1), (-r1 * np.cos(t1), r1 * .95 * np.sin(t1), z1), (-r0 * np.cos(t1), r0 * .95 * np.sin(t1), z0)]), np.array([-np.cos((t0 + t1) / 2), np.sin((t0 + t1) / 2), 0]), np.zeros((4, 2)))
            for z0, z1, r0, r1 in ((0, -2.6, 3.26, 2.46), (2.6, 0, 2.46, 3.26)): K.quad('cwhite', np.array([(-r0 * np.cos(t0), r0 * .95 * np.sin(t0), z0), (-r1 * np.cos(t0), r1 * .95 * np.sin(t0), z1), (-r1 * np.cos(t1), r1 * .95 * np.sin(t1), z1), (-r0 * np.cos(t1), r0 * .95 * np.sin(t1), z0)]), np.array([np.cos((t0 + t1) / 2), -np.sin((t0 + t1) / 2), 0]), np.zeros((4, 2)))
        [solid(s_ * 2.75, .8, 0, .25, .8, 2.6, 'fabric') for s_ in (-1, 1)]; [(box('cblue', (x, .74, .2), (.62, .02, .40), solid=False), tube('steel', (x, 0, .2), (x, .72, .2), .03, 6), solid(x, .5, .2, .5, .3, .35, 'wood')) for x in (-1.0, 1.0)]
    with on(*GRELHA): prop('grelha', 0, 0, 0, 180); solid(0, .5, 0, .5, .5, .4, 'metal'); table(1.5, 0, 0, .7, .36); prop('panela', 1.3, .76, 0, 20, .8); cone('cyellow', (.6, 2.1, .1), (.6, 2.5, .1), 1.5, .04, 10); tube('steel', (.6, 0, .5), (.6, 2.4, .5), .025, 6); esplanada(((-2.6, .9), (-4.6, -.6), (3.9, .8)), 0)
    with on(13.4, 162.2): esplanada(((-4.4, 0), (-1.5, .3), (1.6, -.1), (4.6, .2)), 0)
    with on(PARAGEM[0], PARAGEM[1], 0, 180): prop('paragem', 0, 0, 0, 0); [solid(x, 1.2, -.62, 1.4, 1.2, .06, 'glass') for x in (0,)]
def frente():
    """The first row, from the fort to the harbour. Metres along the front, counted from the middle and to the west."""
    k = lambda s: float(np.degrees(s / (FRONT + 6.4)))
    def put(s, f, back=6.4): return on(k(s), FRONT + back)
    with put(141, 0): bloco(11, 6.2, 6, 'cream', 'dirty')
    with put(116.5, 0): torre(10.5, 6.2, 22, 'verde_', 'cwhite')
    with put(99, 0): arcos(6.4, 6.2, 2, 'agua', 'caiado', 5)
    with put(75, 0): bloco(10.4, 6.2, 5, 'salmao', 'caiado')
    with put(52, 0): horizonte.tudo()  # the office tower that can be walked through, from the street to the roof
    with put(22, 0): palacio() 
    with put(-9.4, 0): bloco(9.6, 6.2, 7, 'caiado', 'cgrey')
    with put(-41.4, 0): B.casa(3.7, 6.2, 'agua', 4.2, 'dirty', 0, 'walnut', 'fb', True, 1.3, look='velha')
    with put(-76, 0): bloco(7.6, 6.2, 4, 'cream', 'caiado')
    with put(-56.5, 0): arcos(11.6, 6.2, 1, 'ocre', 'caiado', 7)
    with put(-116.5, 0): arcos(9.6, 6.2, 2, 'cream', 'caiado', 6)
    with put(-138, 0): bloco(11, 6.2, 8, 'rosa', 'dirty')
def baixa():
    """The streets behind: walls, back doors, and the house where the costumes are."""
    # the block with the costume room in it lies between the third street and a tower
    with on(CASA[0], CASA[1]):
        w, d = 5.2, 5.0; k = dict(t=.1, m='anil', h=3.4, foot='dirty'); venda.shell(w, d, 3.4, 'anil', 'dirty', front=[(-.7, .7, 0, 2.3), (-4.2, -2.0, 1.0, 2.3), (2.0, 4.2, 1.0, 2.3)], back=[(2.4, 3.4, 0, 2.1)], floor='planks'); [box('glass', (s * 3.1, 1.65, d), (1.1, .65, .012), solid=False) for s in (-1, 1)]; [solid(s * 3.1, 1.65, d, 1.1, .65, .05, 'glass') for s in (-1, 1)]
        leaf(-.7, d, 0, 1.4, 2.2, 'madeira', 1, name='grupo'); leaf(2.4, -d, 0, 1.0, 2.05, 'tabua', -1, lock='grupo', name='grupo_tras')
        wall('x', -1.0, -w + .1, 1.4, [(-1.6, -.6, 0, 2.1)], t=.08, m='caiado', h=3.4, foot=None); frame('x', -1.0, -1.6, -.6, 2.1, 'white')
        tube('steel', (-4.7, 1.8, .2), (-4.7, 1.8, 4.2), .016, 6); [box(m, (-4.7, 1.32, .5 + i * .36), (.19, .44, .04), solid=False) for i, m in enumerate(('cred', 'cyellow', 'cushion', 'cgreen', 'pano', 'cwhite', 'cred', 'cblue', 'cyellow', 'teal'))]; solid(-4.7, 1.2, 2.2, .22, .8, 2.0, 'fabric')
        box('walnut', (3.6, .42, 1.6), (1.1, .42, .45)); box('timber', (3.6, .86, 1.6), (1.15, .02, .5), solid=False); box('brass', (5.02, 1.5, 1.6), (.02, .7, 1.0), solid=False); box('glassy', (5.0, 1.5, 1.6), (.012, .64, .94), solid=False)
        for i in range(5): box('oldwood', (-3.0, .4 + i * .5, -d + .32), (1.8, .018, .22), solid=False); [cone(['cred', 'cyellow', 'cgreen', 'cushion', 'cblue'][(i + j) % 5], (-4.4 + j * .55, .42 + i * .5, -d + .32), (-4.4 + j * .55, .66 + i * .5, -d + .32), .19, .10, 9) for j in range(6)]
        solid(-3.0, 1.2, -d + .32, 1.8, 1.2, .24, 'wood'); prop('ngoma', 3.9, .04, -2.0, 30); prop('ngoma', 4.3, .04, -3.0, 80); table(-.2, 2.6, 0, .7, .42); [bulb(x, 2.5, z) for x, z in ((-2.6, 2.4), (2.6, 2.2), (-2.8, -3.0), (3.2, -2.8))]; B.telhado(w, d, 3.46, 'anil', True, True, False)
    # the other side of the lane: yards, walls and the backs of taller houses
    A = np.linspace(-END - 4, END + 4, 23); q = np.random.default_rng(12)
    for i, (a, b) in enumerate(zip(A[:-1], A[1:])):
        w = np.radians(b - a) * 192 / 2; m = ['caiado', 'ocre', 'cream', 'rosa', 'agua', 'dirty', 'anil', 'salmao'][int(q.integers(8))]; n = int(q.integers(1, 7))
        with on((a + b) / 2, 191.6):
            if i % 5 == 2: B.muro('x', 5.4, -w - .1, w + .1, h=2.5, m='dirty'); B.portao(0, 5.5, 0, 1.6, 2.3, 'cgreen')
            else: bloco(w + .04, 5.4, n, m, 'dirty', back=False)
    B.rede([(*xy(a, 185.2), 7.6, -a) for a in np.arange(-50, 51, 12.5)], .5); [B.poste(*xy(a, 185.2), 7.6, True, -a) for a in np.arange(-50, 51, 12.5)]
    for a, r, t, m in ((14, 184.4, 90, 'jipe'), (-20, 184.4, 90, 'turismo'), (20.0, 184.6, 20, 'mota'), (20.5, 184.6, 25, 'mota_gente'), (21.0, 184.6, 16, 'mota'), (-43, 184.3, -90, 'candongueiro')): x, z = xy(a, r); B.carro(m, x, z, -a + t)
    for a, r, m in ((36, 179.8, 'cgreen'), (-2, 179.8, 'cgreen'), (-24, 185, 'cblue')):
        with on(a, r): box(m, (0, .6, 0), (.8, .55, .5)); box('dark', (0, 1.17, 0), (.82, .03, .52), solid=False)
def longe():
    """What closes the picture: towers over the roofs, the fort, the harbour, and the Ilha across the water."""
    q = np.random.default_rng(5)
    KINDS = [('verde_', 'cwhite'), ('caiado', 'cwhite'), ('azul_', 'cgrey'), ('cream', 'dirty'), ('laranja_', 'laranja_'), ('cwhite', 'verde_'), ('glassy', 'cgrey'), ('dirty', 'dirty'), ('caiado', 'azul_')]
    for i, a in enumerate(np.arange(-68, 60, 5.0)):
        for row_ in (0, 1):
            if row_ and i % 2: continue
            w, h = q.uniform(5.5, 9.5), q.uniform(16, 46) if not row_ else q.uniform(44, 86); m, t = KINDS[int(q.integers(len(KINDS)))]
            with on(a + q.uniform(-1, 1) + row_ * 2.4, 212 + q.uniform(-3, 6) + row_ * 24): K.torre_(0, 0, w, 6.5, h, 0 if row_ and i % 4 else [1, 2, 4, 0, 1, 3, 2][i % 7], m)
    # the avenue goes on at both ends
    for s in (-1, 1):
        for i in range(4):
            with on(s * (59.5 + i * 6.2) if s < 0 else 57.6 + i * 3.2, 171 if s < 0 else 176): bloco(7.6 if s < 0 else 4.2, 6, int(q.integers(2, 6)), ['cream', 'caiado', 'salmao', 'agua'][i], back=False)
    x0, z0 = FORT  # walls that lean, corners like the points of a star, a flagless mast
    P = [(-17, -13), (-6, -10), (4, -17), (9, -6), (20, -1), (10, 6), (6, 17), (-5, 10), (-18, 12), (-11, 0)]; y = 13.2
    for (ax, az), (bx, bz) in zip(P, P[1:] + P[:1]):
        dx, dz = bx - ax, bz - az; L = np.hypot(dx, dz); r = np.degrees(np.arctan2(-dz, dx)); n = np.array([dz, -dx]) / L
        with at(x0 + (ax + bx) / 2, y, z0 + (az + bz) / 2, r): t = .16; T_ = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); box('caiado', (0, 3.4, 0), (L / 2 + .6, 3.6, .9), solid=False, tilt=T_); box('dirty', (0, 7.0, .6), (L / 2 + .4, .22, 1.0), solid=False)
        with at(x0 + ax, y + 6.8, z0 + az): tube('caiado', (0, 0, 0), (0, 2.2, 0), .85, 9); cone('caiado', (0, 2.2, 0), (0, 3.3, 0), 1.0, .08, 9)
    with at(x0, y + 4.5, z0, 24): box('caiado', (-3, 2.6, 0), (6.5, 2.6, 3.2), solid=False); K.roof('telha', 6.6, 3.3, 5.2, 1.5) if 0 else box('telha', (-3, 5.4, 0), (6.8, .22, 3.5), solid=False); tube('white', (6, 0, 0), (6, 17, 0), .10, 7)
    # the harbour: cranes, boxes, a ship
    for i, (a, r) in enumerate(((-63, 118), (-68, 122), (-73.5, 124))):
        x, z = xy(a, r)
        with at(x, 0, z, 62):
            for sx in (-1, 1):
                for sz in (-1, 1): box('cred', (sx * 3, 9, sz * 4), (.35, 10, .35), solid=False)
            box('cred', (0, 19, 0), (3.6, .5, 4.6), solid=False); box('cred', (0, 22, 8), (.6, .6, 20), solid=False); tube('cred', (0, 31, 0), (0, 22.5, 25), .12, 5); tube('cred', (0, 31, 0), (0, 22.5, -11), .12, 5); [box('cred', (s * .9, 25, 0), (.25, 6.4, .25), solid=False) for s in (-1, 1)]; box('cwhite', (0, 18.2, 6), (1.4, 1.2, 1.6), solid=False)
    ring('concrete', 104, 134, -84, -59.6, -.05, 3.); 
    for i in range(34): a, r = -61 - (i % 9) * 2.3, 122 + 3.0 * (i // 9 % 3); x, z = xy(a, r); box(['cred', 'cblue', 'cgreen', 'cyellow', 'crust', 'cgrey'][int(q.integers(6))], (x, 1.3 + 2.6 * (i // 18), z), (3.0, 1.3, 1.22), -a, solid=False)
    x, z = xy(-72, 94)
    with at(x, WATER, z, 24): box('hullblue', (0, 2.4, 0), (5, 3.6, 30), solid=False); box('hullred', (0, -.4, 0), (5.05, .9, 30.05), solid=False); box('hullwhite', (0, 10, -23), (4.6, 5, 4), solid=False); [box(['cred', 'cblue', 'cgreen', 'cyellow', 'crust'][int(q.integers(5))], (-3 + 3 * (i % 3), 7.4 + 2.6 * (i // 21), -14 + 6.2 * (i // 3 % 7)), (1.4, 1.3, 3), solid=False) for i in range(36)]
    # the Ilha: sand, palms, low houses and a few tall ones, masts of the yachts
    n = 26; C = np.stack([np.linspace(162, 28, n) - 8 * np.sin(np.linspace(0, 3, n)), np.linspace(140, 420, n)], 1)
    for i, (x, z) in enumerate(C):
        box('sand', (x + 9, WATER - .1, z), (19, .75, 7.6), 24, solid=False, skip='db')
        for j in range(2):
            h = q.uniform(3, 8) if q.random() < .9 else q.uniform(10, 19); box(['caiado', 'cream', 'salmao', 'agua', 'ocre', 'cwhite'][int(q.integers(6))], (x + 2 + 12 * j + q.uniform(-2, 2), h / 2 - .5, z + q.uniform(-2, 2)), (q.uniform(2.6, 5), h / 2, 3), 24, solid=False, skip='d')
        if i < 9 and i > 1: [tube('white', (x - 14 - 4 * k_, WATER, z + q.uniform(-3, 3)), (x - 14 - 4 * k_, WATER + q.uniform(9, 14), z), .07, 4) for k_ in range(3)]; [box('hullwhite', (x - 14 - 4 * k_, WATER + .5, z), (.95, .55, 3.1), 80, solid=False, skip='d') for k_ in range(3)]
def fim():
    edge(LANE1 + .1, -END - 3, END + 3, 2., 4.)
    for s in (-1, 1):
        for r in np.arange(QUAY + 1, LANE1 + 2, 4.):
            with on(s * (END - .4), r): solid(0, 2, 0, .2, 4, 2.2, 'edge')
        with on(s * (END + .3), 0):
            pass
        for r in np.arange(131.4, 160, 2.35):  # the rehearsal has shut the avenue: barriers across it
            with on(s * (END - .9), r, 0, 90): [box('cred' if i % 2 else 'cwhite', (-.8 + i * .4, .86, 0), (.2, .09, .025), solid=False) for i in range(5)]; [tube('steel', (u, 0, 0), (u, .95, 0), .02, 5) for u in (-.95, .95)]; [tube('steel', (u, .01, -.28), (u, .01, .28), .02, 5) for u in (-.95, .95)]; solid(0, .5, 0, 1.0, .5, .05, 'metal')
def build():
    chao(); paredao(); cais(); passeio_(); frente(); baixa(); longe(); fim()
    for x, z, _, s, _ in FLORA['coqueiro'][:len(PALMS)]: rod(x, 3, z, .17 * s, 3.2, 'wood')
    for a, r, t, m in ((44, 159.0, 90, 'candongueiro'), (-37, 159.0, 90, 'candongueiro'), (6, 159.0, 90, 'turismo'), (-46.5, 157.6, 90, 'camiao')): x, z = xy(a, r); B.carro(m, x, z, -a + t)
    P = np.array([(-520, WATER, -20), (-520, WATER, 640), (520, WATER, 640), (520, WATER, -20)], float); K.quad('baia_', P, np.array([0, 1., 0]), P[:, [0, 2]] / 3)

TA = float(np.degrees(52 / (FRONT + 6.4))); TX, TZ = xy(TA, FRONT + 6.4); TR = -np.radians(TA)
def tower(c, pad=.3): dx, dz = c[:, 0] - TX, c[:, 2] - TZ; return (np.abs(np.cos(TR) * dx - np.sin(TR) * dz) < horizonte.W + pad) & (np.abs(np.sin(TR) * dx + np.cos(TR) * dz) < horizonte.D + pad)
def far(c):
    a, r = polar(c[:, 0], c[:, 2]); near = np.where(np.abs(c[:, 2]) > 34, 6.6, 1.)  # the level thinks that everything beyond 34 m is far
    v = .86 * near * np.where((c[:, 1] > 6) | (r > 187), .42, 1.) * np.where((np.abs(a) > 56) | (r < 122) | (r > 200), .10, 1.) * np.where(c[:, 1] > 14, .45, 1.) * np.where((r > 146) & (r < 160), .8, 1.)
    return np.where(tower(c), .46 * near, v)
_p = lambda a, r: tuple(round(float(v), 2) for v in xy(a, r))
def zone(a0, a1, r0, r1): P = np.array([xy(a, r) for a in np.linspace(a0, a1, 7) for r in (r0, r1)]); return (*(float(v) for v in (P[:, 0].min(), P[:, 0].max(), P[:, 1].min(), P[:, 1].max())),)
_c = zone(CASA[0] - 1.7, CASA[0] + 1.7, CASA[1] - 4.8, CASA[1] + 4.8)
_t = lambda pad: (TX - 12.8 - pad, TX + 12.8 + pad, TZ - 9.6 - pad, TZ + 9.6 + pad)
_e = lambda u, y, w: (TX + u * np.cos(TR) + w * np.sin(TR), y, TZ - u * np.sin(TR) + w * np.cos(TR))
PLACE = dict(torre=dict(x=round(TX, 3), z=round(TZ, 3), hx=horizonte.W, hz=horizonte.D, r=float(TR), bases=horizonte.BASES, eye=5), lift=[0, 18.8, 35.8], build=build, H=3.4, sun=(.80, .36, .34), sunE=12.5, sunC=(1, .78, .52), sky=(.80, .92, 1.16), scale=4.6, look=(.34, 3.5, .04, .10, 1.0), backdrop=8, shadow=[0, 1, 0, 90, 70], inside=(-118, 118, -57, 52), heavy=(-40, 1.6, -10, 0), cell=.42, reach=26., fog=(.70, .62, .54, .0016), water=WATER, dry=True, lampspp=2,
    zones=[(*_c, 1), (-300, 300, -300, 300, 0)], eyes=[(0, 1.9, -8), (*_p(34, 140), 0)[:1] + (1.9,) + (_p(34, 140)[1],), (_p(-34, 140)[0], 1.9, _p(-34, 140)[1]), (_p(-33.2, 169)[0], 1.7, _p(-33.2, 169)[1]), (_p(4, 182)[0], 1.9, _p(4, 182)[1]), tuple(float(v) for v in _e(-6, 20.4, 2.2))], roofs=[_c],
    ground=ground, extent=(-150, 250, -92, 132, 2.5), groundpx=768, splat=splat, splatpx=768, layers=['mud', 'grass', 'sand'], tiles=['mud', 'grass', 'sand', 'bark'], tints=[(1.0, .92, .86), (1.1, 1.0, .72), (.9, .86, .78)], flora=FLORA, floraextent=(-150, 250, -92, 232), soil=(.30, .22, .14),
    sources=[dict(kind='mar', at=[0, -.8, 6], r=30), dict(kind='mar', at=[_p(30, 128)[0], -.8, _p(30, 128)[1]], r=34), dict(kind='mar', at=[_p(-30, 128)[0], -.8, _p(-30, 128)[1]], r=34), dict(kind='gente', at=[_p(-14, 138)[0], 1.4, _p(-14, 138)[1]], r=22), dict(kind='gente', at=[_p(24, 162)[0], 1.4, _p(24, 162)[1]], r=16)],
    probes=[dict(box=(-116, 116, -57, 50), step=4., ys=(.4, 1.6, 4., 8.)), dict(box=_c, step=1.1, ys=(.5, 1.4, 2.6)), *(dict(box=_t(0), step=1.7, ys=(.4, 1.3, 2.4), base=y) for y in (0., horizonte.Y(5), horizonte.Y(10), horizonte.Y(11), horizonte.Y(12)))], far=far)
