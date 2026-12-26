"""Ilha de Luanda, half past ten at night: a beach club between the avenue along the bay and the open sea.

+z is the ocean, -z the bay with the lights of the city, +x lies to the left of someone who comes in from the street."""
import numpy as np
import level as K, venda
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, roof, seat, pot, picture, lamp, bench, smooth as sm, value

R = np.random.default_rng(73)
WATER = -1.05

def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); beach = -.10 - 2.7 * sm(25, 66, z) ** 1.15 + (.10 * value(x / 5, z / 5, 1) + .045 * value(x / 1.7, z / 1.7, 2)) * sm(20.5, 24, z); beach = beach + .16 * np.exp(-((z - 33 - 1.5 * value(x / 14, 0, 3)) / 2.4) ** 2)
    return np.where(z < 20.3, -.10, beach) - 3.0 * sm(-49.2, -50.4, z)
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    """Sand everywhere; wet where the sea has just been, low creepers along the wall."""
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); wet = sm(-.45, -1.0, ground(x, z) + .10 * n); green = np.clip(sm(24.5, 21.0, z + 1.6 * n) * sm(-.2, .4, n) * (z > 20), 0, 1) * .85; return np.stack([0 * n, green, wet], -1)

row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
def bend(x):
    """The Ilha is a long thin spit. Seen from the club the avenue runs straight; further on it swings, on the side of the fort (+x) towards the town and on the other a little out to sea. Where its middle lies, and which way it goes."""
    d = max(0., abs(x) - 52); z = -38.5 - .0030 * d * d if x > 0 else -38.5 + .0009 * d * d; k = -.0060 * d if x > 0 else -.0018 * d; return z, float(np.degrees(np.arctan2(-k, 1.)))
PALMS_FAR = [(x, bend(x)[0] + dz) for x in [s * (60 + 13 * i) for s in (1, -1) for i in range(12)] for dz in (-8.0, 30.0)]
def plants():
    palms = [(x, -46.6) for x in range(-45, 50, 10) if x not in (-25, -15, 35)] + [(24.6, -8.5), (24.4, 6.6), (3.4, 11.6), (-13.0, 15.8), (4.6, -9.6), (-25.0, 21.8), (25.6, 21.6), (-40, 24.5), (41, 24), (-33, 29), (33.5, 26.5), (-46.5, 31), (47, 32), (8.5, 23), (-11, 23.4), (21, 27.6)]
    beds = [(x + R.uniform(-.3, .3), z + R.uniform(-.25, .25)) for x0, x1, z0, z1, n in ((-26.3, -6, -27.6, -26.7, 26), (6, 26.3, -27.6, -26.7, 26), (24.0, 26.2, -11, 5.4, 22), (2.6, 4.6, 10.4, 13, 6), (-26.3, -5, 20.9, 21.9, 24), (7, 26.4, 20.9, 21.9, 22), (3.6, 5.8, -11.4, -8.6, 8)) for x, z in zip(R.uniform(x0, x1, n), R.uniform(z0, z1, n))]; R.shuffle(beds); b = np.array(beds); far = [(R.uniform(-52, 52), R.uniform(21.6, 27)) for _ in range(60)]
    return dict(coqueiro=np.concatenate([row(palms, .82, 1.18), row(PALMS_FAR, .85, 1.2)]), folha=row(b[:46], .45, .85), arbusto=row(b[46:96], .45, .8), feto=row(b[96:], .5, .8), moita=row(far, .5, 1.0))
FLORA = plants()

# ---------------------------------------------------------------- pieces
STROKES = dict(K=[(0, 0, 0, 1), (0, .45, .6, 1), (.18, .58, .62, 0)], I=[(.3, 0, .3, 1)], A=[(0, 0, .32, 1), (.32, 1, .64, 0), (.12, .36, .52, .36)], N=[(0, 0, 0, 1), (0, 1, .6, 0), (.6, 0, .6, 1)], D=[(0, 0, 0, 1), (0, 1, .38, .94), (.38, .94, .6, .66), (.6, .66, .6, .34), (.6, .34, .38, .06), (.38, .06, 0, 0)], B=[(0, 0, 0, 1), (0, 1, .5, .9), (.5, .9, .5, .6), (.5, .6, 0, .52), (0, .52, .6, .42), (.6, .42, .58, .08), (.58, .08, 0, 0)], R=[(0, 0, 0, 1), (0, 1, .52, .9), (.52, .9, .52, .6), (.52, .6, 0, .5), (.2, .5, .62, 0)], V=[(0, 1, .3, 0), (.3, 0, .6, 1)], P=[(0, 0, 0, 1), (0, 1, .52, .9), (.52, .9, .52, .55), (.52, .55, 0, .45)])
STROKES.update({'L': [(0, 1, 0, 0), (0, 0, .55, 0)], 'O': [(0, .15, 0, .85), (0, .85, .15, 1), (.15, 1, .45, 1), (.45, 1, .6, .85), (.6, .85, .6, .15), (.6, .15, .45, 0), (.45, 0, .15, 0), (.15, 0, 0, .15)], 'T': [(.3, 0, .3, 1), (0, 1, .6, 1)], 'S': [(0, .1, .15, 0), (.15, 0, .45, 0), (.45, 0, .6, .15), (.6, .15, .6, .4), (.6, .4, 0, .62), (0, .62, 0, .86), (0, .86, .15, 1), (.15, 1, .58, .95)], 'C': [(.6, .15, .45, 0), (.45, 0, .15, 0), (.15, 0, 0, .15), (0, .15, 0, .85), (0, .85, .15, 1), (.15, 1, .45, 1), (.45, 1, .6, .85)], 'Z': [(0, 1, .6, 1), (.6, 1, 0, 0), (0, 0, .6, 0)], 'H': [(0, 0, 0, 1), (.6, 0, .6, 1), (0, .5, .6, .5)], 'E': [(0, 0, 0, 1), (0, 0, .55, 0), (0, .5, .45, .5), (0, 1, .55, 1)], 'U': [(0, 1, 0, .15), (0, .15, .15, 0), (.15, 0, .45, 0), (.45, 0, .6, .15), (.6, .15, .6, 1)], 'M': [(0, 0, 0, 1), (0, 1, .3, .4), (.3, .4, .6, 1), (.6, 1, .6, 0)], '3': [(0, .9, .15, 1), (.15, 1, .45, 1), (.45, 1, .58, .8), (.58, .8, .4, .52), (.4, .52, .6, .25), (.6, .25, .45, 0), (.45, 0, .12, 0), (.12, 0, 0, .12)], ' ': []}); STROKES['É'] = STROKES['E'] + [(.20, 1.12, .44, 1.28)]
def neon(text, x, y, z, size, m, out=-1, gap=.95):
    """Letters of bent glass tube. They read from the side `out` points to."""
    for i, ch in enumerate(text):
        for a, b, c, d in STROKES.get(ch, []): u = lambda p, q: (x + out * (i * gap + p - len(text) * gap / 2) * size, y + q * size, z + out * .09); tube(m, u(a, b), u(c, d), .030 * size ** .5, 7, True)
def string_lights(a, b, n, sag=.5):
    a, b = np.array(a, float), np.array(b, float); P = [a + (b - a) * t - np.array([0, sag * 4 * t * (1 - t), 0]) for t in np.linspace(0, 1, n + 1)]
    for p, q in zip(P[:-1], P[1:]): tube('dark', p, q, .006, 4); c = (p + q) / 2; tube('bulb', c - [0, .075, 0], c - [0, .015, 0], .024, 6, True)
def pole(x, z, h=3.6, r=.045): tube('dark', (x, 0, z), (x, h, z), r, 8); rod(x, h / 2, z, r + .02, h / 2, 'metal')
def parasol(x, z, y=None, s=1.):
    """Thatched shade on a trunk."""
    y = g(x, z) if y is None else y; tube('bark', (x, y - .3, z), (x, y + 2.35 * s, z), .055, 8); rod(x, y + 1.1, z, .07, 1.1, 'wood')
    for r0, r1, h0, h1 in ((1.45, .85, 1.95, 2.35), (.98, .06, 2.28, 2.85)): cone('thatch', (x, y + h0 * s, z), (x, y + h1 * s, z), r0 * s, r1 * s, 16); cone('thatch', (x, y + (h0 + .02) * s, z), (x, y + h0 * s, z), r0 * s * .99, .05, 16)
    tube('dark', (x + .1, y + 2.0 * s, z), (x + .1, y + 1.78 * s, z), .004, 4); tube('lantern', (x + .1, y + 1.62 * s, z), (x + .1, y + 1.78 * s, z), .055, 8, True)
def table_(x, z, r=.40, y=0, m='marble', h=.74, set_=True):
    tube('dark', (x, y, z), (x, y + h - .02, z), .035, 8); tube('dark', (x, y, z), (x, y + .02, z), .22, 14, True); tube(m, (x, y + h - .02, z), (x, y + h, z), r, 20, True); rod(x, y + h * .5, z, r * .75, h * .5, 'stone')
    if set_:
        for i in range(3): a = R.uniform(0, 6.28); q = (x + np.cos(a) * r * .6, z + np.sin(a) * r * .6); tube(['glow', 'cgreen', 'white', 'neona'][int(R.integers(4))] if 0 else ['cgreen', 'white', 'cyellow'][int(R.integers(3))], (q[0], y + h, q[1]), (q[0], y + h + .11, q[1]), .026, 9, True)
def chair_(x, z, r, y=0, m='cushion'):
    with at(x, y, z, r):
        box(m, (0, .45, 0), (.21, .035, .21), solid=False); box('walnut', (0, .405, 0), (.22, .015, .22), solid=False); box(m, (0, .72, -.20), (.20, .20, .025), solid=False); [box('walnut', (i * .20, .20 if j > 0 else .46, j * .20), (.016, .20 if j > 0 else .46, .016), solid=False) for i in (-1, 1) for j in (-1, 1)]; solid(0, .3, 0, .18, .3, .18, 'wood')
def shelf_(x, y, z, w, r=0):
    with at(x, y, z, r): box('walnut', (0, 0, 0), (w, .015, .13), solid=False)
def sofa(x, z, r, w=.85, y=0, m='cream'):
    with at(x, y, z, r): seat(0, 0, 0, m, w)

KIOSK = (-19.5, -46.6)
def kiosk():
    """A bar with a roof of straw and no walls: a counter in a square, tables around it, strings of bulbs."""
    K.roof('thatch', 3.3, 2.0, 2.65, .95, .7); [(tube('bark', (x, 0, z), (x, 2.7, z), .07, 7), rod(x, 1.3, z, .09, 1.3, 'wood')) for x in (-3.1, 3.1) for z in (-1.8, 1.8)]
    for c, h in (((-1.0, .53, .55), (1.7, .53, .22)), ((-2.5, .53, -.5), (.22, .53, .85)), ((.5, .53, -.5), (.22, .53, .85))): box('whitewood', c, h)
    for c, h in (((-1.0, 1.08, .58), (1.85, .025, .32)), ((-2.5, 1.08, -.5), (.30, .025, .95)), ((.5, 1.08, -.5), (.30, .025, .95))): box('marble', c, h, solid=False)
    box('whitewood', (-1.0, 1.0, -1.65), (1.5, 1.0, .06)); [(box('walnut', (-1.0, y, -1.48), (1.35, .016, .12), solid=False), venda.bottles(-2.2, .2, y + .016, -1.48, 10)) for y in (1.05, 1.45, 1.85)]; box('cwhite', (-1.9, .45, -1.3), (.45, .45, .28)); prop('radio', .5, 1.105, -.9, 250)
    for x, z in KTABLES: venda.round_(x, z, 'cyellow'); [venda.stool(x + .6 * np.cos(a), z + .6 * np.sin(a), 'cblue') for a in (.6, 3.7)]
    [K.bulb(x, 2.1, z) for x, z in ((-1.0, .2), (2.2, -.6), (2.2, 1.0))]
    string_lights((-3.1, 2.5, 1.8), (3.1, 2.5, 1.8), 9, .2); string_lights((3.1, 2.5, 1.8), (6.2, 2.7, 1.6), 5, .2); [pole(6.2, z, 2.8) for z in (-1.6, 1.6)]; string_lights((3.1, 2.5, -1.6), (6.2, 2.7, -1.6), 5, .2)
KTABLES = ((2.6, .9), (5.0, .8), (5.2, -1.2), (2.7, -1.3), (-4.8, .9), (-4.9, -1.1))
def tailor():
    """White shirts on a rail, a sewing machine under a lamp."""
    venda.shell(2.6, 1.9, 2.6, 'teal', None, front=[(-1.9, 1.0, 0, 2.2), (1.5, 2.2, 1.0, 1.9)]); tube('steel', (-2.3, 1.85, -1.3), (1.4, 1.85, -1.3), .016, 6)
    [box(m, (-2.1 + i * .24, 1.45, -1.3), (.02, .38, .24), R_.uniform(-6, 6), solid=False) for i, m in enumerate(('white', 'white', 'cream', 'white', 'cblue', 'cred', 'white', 'cushion', 'cyellow', 'white', 'dark', 'dark', 'cream', 'white'))]
    K.table(1.5, -.7, 90, .7, .38); box('black', (1.5, .84, -.7), (.10, .09, .2), solid=False); box('black', (1.5, 1.0, -.62), (.05, .10, .12), solid=False); chair_(.9, -.7, 90); K.bulb(.6, 2.0, -.4); box('glass', (-2.48, 1.1, .3), (.02, .8, .32), solid=False)
def corner():
    """Cigarettes, batteries, sweets: a shop two steps wide."""
    venda.shell(2.4, 1.9, 2.6, 'cred', None, front=[(-1.6, 1.6, .95, 2.15)], back=[(1.2, 2.1, 0, 2.05)]); box('marble', (0, .97, 1.95), (1.7, .02, .26), solid=False)
    for y in (.4, .9, 1.4, 1.9): box('oldwood', (-.3, y, -1.55), (1.4, .016, .17), solid=False); venda.goods(-1.6, 1.0, y + .016, -1.55)
    solid(-.3, 1.0, -1.55, 1.4, 1.0, .2, 'wood'); K.bulb(0, 2.05, .4)
R_ = np.random.default_rng(3)
def far_street():
    """The avenue beyond the ends of the place: houses and restaurants on the side of the sea, palms and the wall on that of the bay, sand behind it all."""
    q = np.random.default_rng(23); L = 13.
    for s, n in ((1, 17), (-1, 15)):
        for k in range(n):
            x = s * (52 + L * (k + .5)); z, r = bend(x)
            with at(x, 0, z, r):
                h = L / 2 / np.cos(np.radians(r)) + .45; box('street', (0, -.05, 0), (h, .05, 5.5), skip='d', solid=False); [box('calcada', (0, .06, v), (h, .06, w), skip='d', solid=False) for v, w in ((-8.1, 2.6), (9.0, 3.5))]; box('white', (0, .55, -10.6), (h, .42, .14), solid=False); box('stone', (0, 1.0, -10.6), (h, .04, .19), solid=False); box('pedra_', (0, -1.0, -10.9), (h, 1.1, .3), solid=False, skip='db'); [box('white', (v, .006, 0), (1.1, .004, .06), solid=False) for v in (-4.2, 0, 4.2)]
                box('sand', (0, -.55, 36), (h + (4.4 if s > 0 else 1.4), .5, 22), solid=False, skip='db')
                if k % 2 == 0: tube('steel', (0, .1, -6.4), (0, 6.4, -6.4), .07, 5); tube('steel', (0, 6.4, -6.4), (0, 6.7, -4.5), .045, 4); box('sodium', (0, 6.63, -4.3), (.09, .006, .24), solid=False, skip='u')
                w = q.uniform(4.2, 6.0); fl = int(q.choice([1, 1, 2, 2, 3, 6 if k > 3 else 2])); h_ = 3.4 * fl + .4; m = ['terracotta', 'dirty', 'cream', 'stucco', 'teal', 'caiado', 'salmao'][int(q.integers(7))]; box(m, (0, h_ / 2, 18.5), (w, h_ / 2, 5.6), skip='d', solid=False); box('concrete', (0, h_ + .1, 18.5), (w + .15, .1, 5.7), solid=False)
                for i in range(int(w * 2 // 2.4)):
                    for j in range(fl): box(['lantern', 'glass', 'glass', 'window', 'window'][int(q.integers(5))], (-w + 1.4 + i * 2.4, 1.7 + j * 3.4, 12.88), (.5, .7, .02), solid=False)
                if k % 3 == 1:  # a restaurant on the sand, under straw
                    [tube('bark', (u, -.2, v), (u, 2.8, v), .09, 5) for u in (-4, 4) for v in (27, 33)]
                    with at(0, 0, 30, 0): roof('thatch', 4.6, 3.6, 2.7, 1.5, .5)
                    [tube('lantern', (u, 2.3, 30), (u, 2.5, 30), .09, 7, True) for u in (-2.6, 0, 2.6)]; box('walnut', (0, .5, 32.4), (3.4, .5, .3), solid=False)
                if k % 4 == 2:  # stones run out into the sea and keep the sand where it is
                    for i in range(16): box('rocha', (q.uniform(-1.6, 1.6), -.55 + q.uniform(-.2, .25), 52 + i * 2.1), (q.uniform(.8, 1.5), q.uniform(.5, .8), q.uniform(.8, 1.4)), q.uniform(0, 90), solid=False, skip='d')
def barco(x, z, r, s=1., m='white'):
    """A yacht asleep at its place: a hull that narrows to the bow, a cabin with rounded shoulders, a mast with the sail tied up."""
    with at(x, WATER, z, r):
        Z = np.array([-3.7, -2.4, -.6, 1.4, 3.2, 4.5, 5.2]) * s; W = np.array([.98, 1.18, 1.26, 1.14, .78, .34, .04]) * s; T = np.array([.86, .82, .80, .84, .94, 1.06, 1.16]) * s
        for i in range(6):
            for q in (-1, 1):
                rows_ = [(1., 1.), (.93, .30), (.62, -.25)]
                for (w0, h0), (w1, h1) in zip(rows_[:-1], rows_[1:]):
                    P = np.array([(q * W[i] * w0, T[i] * h0, Z[i]), (q * W[i] * w1, T[i] * h1, Z[i]), (q * W[i + 1] * w1, T[i + 1] * h1, Z[i + 1]), (q * W[i + 1] * w0, T[i + 1] * h0, Z[i + 1])]); n = np.cross(P[1] - P[0], P[3] - P[0]); n = n / (np.linalg.norm(n) + 1e-9)
                    if n[0] * q < 0: P, n = P[::-1], -n
                    K.quad(m if h0 > .9 else 'navy', P, n, np.zeros((4, 2)))
            K.quad('timber', np.array([(-W[i] * .97, T[i] - .02, Z[i]), (-W[i + 1] * .97, T[i + 1] - .02, Z[i + 1]), (W[i + 1] * .97, T[i + 1] - .02, Z[i + 1]), (W[i] * .97, T[i] - .02, Z[i])]), np.array([0, 1., 0]), np.array([(-W[i], Z[i]), (-W[i + 1], Z[i + 1]), (W[i + 1], Z[i + 1]), (W[i], Z[i])]) / 1.5)
        box(m, (0, .42 * s, -3.7 * s), (.96 * s, .44 * s, .02), solid=False)
        for y, w, l, d in ((.98, .80, 1.55, 0), (1.22, .70, 1.30, .05)): box(m, (0, y * s, (.5 - d) * s), (w * s, .13 * s, l * s), solid=False)
        box('glass', (0, 1.12 * s, .45 * s), (.76 * s, .07 * s, 1.36 * s), solid=False); box(m, (0, 1.37 * s, .42 * s), (.62 * s, .03 * s, 1.15 * s), solid=False)
        tube('white', (0, .9 * s, 1.3 * s), (0, 11.4 * s, 1.3 * s), .055 * s, 7); tube('white', (0, 2.05 * s, 1.3 * s), (0, 2.0 * s, -2.7 * s), .045 * s, 6); tube('navy', (0, 2.20 * s, 1.1 * s), (0, 2.15 * s, -2.5 * s), .13 * s, 8)
        for zz in (-3.6, 5.1): tube('dark', (0, 11.3 * s, 1.3 * s), (0, (.95 if zz < 0 else 1.15) * s, zz * s), .008, 3)
def marina():
    """The quiet side: pontoons in the bay with boats on both sides, and small lights along the planks."""
    q = np.random.default_rng(8)
    for x0 in (-34, 26):
        z0, z1 = -49.6, -84.; box('timber', (x0, -.55, (z0 + z1) / 2), (1.0, .06, (z0 - z1) / 2), solid=False); [tube('bark', (x0 + s * .95, -4, z), (x0 + s * .95, .5, z), .10, 6) for s in (-1, 1) for z in np.arange(z1, z0, 5.8)]
        [(tube('dark', (x0 + .8, -.5, z), (x0 + .8, .35, z), .025, 5), tube('lantern', (x0 + .8, .35, z), (x0 + .8, .52, z), .06, 7, True)) for z in np.arange(z1 + 1, z0, 8.4)]
        for i, z in enumerate(np.arange(z1 + 2, z0 - 5, 4.6)):
            for s in (-1, 1):
                if q.random() < .86: barco(x0 + s * 6.2, z, s * 90 + q.uniform(-3, 3), q.uniform(.8, 1.15))
    [prop('canoa', x, WATER - .12, z, r) for x, z, r in ((-10, -53.4, 80), (-4.6, -54.2, 95), (6, -53.0, 86))]
def cidade():
    """Across the water: the crescent of the Marginal with its lamps, the towers of the town above it, the fort on its hill at one end and the cranes of the harbour at the other."""
    import baia
    q = np.random.default_rng(31); C, Rr = (4., -96.), 128.
    ring = lambda a, r: (C[0] + r * np.sin(np.radians(a)), C[1] - r * np.cos(np.radians(a)))
    for a in np.arange(-74, 60, 4.):  # wall, promenade, lamps
        x, z = ring(a, Rr + 7)
        with at(x, 0, z, -a): box('pedra_', (0, -.4, 7), (5.0, .8, .3), solid=False, skip='db'); box('calcada', (0, .2, 0), (5.0, .1, 7), solid=False, skip='db'); [tube('steel', (u, .2, 5), (u, 6.2, 5), .06, 4) for u in (-2.4, 2.4)]; [box('lantern', (u, 6.2, 5), (.34, .12, .26), solid=False) for u in (-2.4, 2.4)]
    for a in np.arange(-70, 56, 6.4):
        if -4 < a < 10: continue
        x, z = ring(a, Rr + 26); w, n = q.uniform(5.4, 7.0), int(q.choice([3, 5, 8, 12, 16, 20])); h = n * 3.3; m = ['caiado', 'cream', 'dirty', 'glassy', 'salmao', 'glassy'][int(q.integers(6))]
        with at(x, 0, z, -a):
            box(m, (0, h / 2, 0), (w, h / 2, 6), solid=False, skip='db')
            for i in range(int(w * 2 / 1.9)):
                for j in range(n):
                    if q.random() < .42: box('window', (-w + 1.2 + i * 1.9, 1.7 + j * 3.3, 6.04), (.62, .85, .02), solid=False, skip='udnpb')
            if n > 10: box(['neonc', 'neona', 'neonm'][n % 3], (0, h + .8, 6), (w * .55, .45, .05), solid=False)
    for a in np.arange(-66, 50, 9.):
        x, z = ring(a + 2, Rr + 58); w, n = q.uniform(6, 9), int(q.integers(10, 26)); h = n * 3.3
        with at(x, 0, z, -a):
            box('dirty', (0, h / 2, 0), (w, h / 2, 6), solid=False, skip='db'); [box('window', (-w + 1.4 + i * 2.6, 20 + j * 3.3, 6.04), (.7, .9, .02), solid=False, skip='udnpb') for i in range(int(w * 2 / 2.6)) for j in range(max(0, n - 6)) if q.random() < .4]
    x, z = ring(3, Rr + 26)
    with at(x, 0, z, -3): baia.arcos(13., 6., 2, 'rosa', 'caiado', 9); baia.cupula(0, 13.0, 0, 3.8, 'salmao'); [box('lantern', (u, .5, 9.2), (.3, .1, .1), solid=False) for u in np.arange(-12, 13, 4.)]
    x, z = ring(66, Rr + 16)  # the fort
    for i in range(7): tube('mata', (x, -1 + i * 2.2, z), (x, 1.2 + i * 2.2, z), 34 - i * 3.0, 20, True)
    y = 14.4
    for i in range(10): a, b = i * 36, (i + 1) * 36; ra, rb = (13, 8) if i % 2 else (8, 13); p = np.array([x + ra * np.cos(np.radians(a)), z + ra * np.sin(np.radians(a))]); u = np.array([x + rb * np.cos(np.radians(b)), z + rb * np.sin(np.radians(b))]); d = u - p; box('caiado', ((p[0] + u[0]) / 2, y + 3, (p[1] + u[1]) / 2), (np.hypot(*d) / 2 + .4, 3.4, .7), np.degrees(np.arctan2(-d[1], d[0])), solid=False); box('lantern', ((p[0] + u[0]) / 2, y - .2, (p[1] + u[1]) / 2), (.5, .12, 1.5), np.degrees(np.arctan2(-d[1], d[0])), solid=False)
    for i in range(4):  # the harbour
        x, z = ring(-82 - i * 7, Rr + 4 + i * 4)
        with at(x, 0, z, 50): [box('cred', (sx * 3, 9, sz * 4), (.35, 9, .35), solid=False) for sx in (-1, 1) for sz in (-1, 1)]; box('cred', (0, 18.5, 0), (3.6, .5, 4.6), solid=False); box('cred', (0, 21, 8), (.6, .6, 19), solid=False); box('cred', (0, 25, 0), (.4, 6, .4), solid=False); box('sodium', (0, 18, 4.4), (.6, .2, .1), solid=False); box('sodium', (0, 21, 27.2), (.3, .3, .1), solid=False)
    box('concrete', (ring(-92, Rr)[0], -.2, ring(-92, Rr)[1] - 6), (26, .8, 30), -92, solid=False, skip='d')
def street():
    room('street', None, -52, 52, -44, -33); room('calcada', None, -52, 52, -49.2, -44, y=.12); room('calcada', None, -52, 52, -33, -26, y=.12); [box('concrete', (0, .06, z), (52, .07, .09), solid=False) for z in (-44, -33)]
    far_street()
    for y0, z0, z1 in ((.12, -49.2, -44), (.12, -33, -26)): deck(0, (z0 + z1) / 2, 52, (z1 - z0) / 2, y0)
    for x in np.arange(-50, 51, 4.2): box('white', (x, .006, -38.5), (1.1, .004, .06), solid=False)
    box('white', (0, .55, -49.1), (52, .42, .14)); box('stone', (0, 1.0, -49.1), (52, .04, .19), solid=False)
    for x in (-40, -20, 0, 20, 40): tube('steel', (x, .1, -44.9), (x, 6.4, -44.9), .07, 9); rod(x, 1.5, -44.9, .09, 1.5, 'metal'); tube('steel', (x, 6.4, -44.9), (x, 6.7, -43.0), .045, 7); box('dark', (x, 6.70, -42.8), (.13, .05, .30), solid=False); box('sodium', (x, 6.645, -42.8), (.09, .006, .24), solid=False, skip='u')
    prop('candongueiro', 17.5, 0, -41.7, 90); solid(17.5, .95, -41.7, 2.4, .95, .84, 'metal'); prop('candongueiro', -31, 0, -41.8, 90); solid(-31, .95, -41.8, 2.4, .95, .84, 'metal'); prop('jipe', 7.8, 0, -34.6, -90); solid(7.8, .9, -34.6, 2.45, .9, .92, 'metal'); prop('jipe', 32, 0, -34.7, 90); solid(32, .9, -34.7, 2.45, .9, .92, 'metal')
    # on the promenade by the bay: a kiosk that serves drinks, a tailor and a small shop
    with at(KIOSK[0], .12, KIOSK[1], 0): kiosk()
    for (x, z, f_) in ((-39.0, -46.75, tailor), (33.6, -46.75, corner)):
        with at(x, .12, z, 0): f_()
    # she sells grilled fish and cold drinks across the road
    prop('grelha', 6.2, .12, -46.4, 0); solid(6.2, .6, -46.4, .46, .5, .3, 'metal'); tube('bark', (8.6, .12, -46.6), (8.6, 2.4, -46.6), .025, 7); cone('cred', (8.6, 2.05, -46.6), (8.6, 2.42, -46.6), 1.35, .04, 12); tube('lantern', (8.45, 1.86, -46.6), (8.45, 1.98, -46.6), .05, 8, True)
    with at(8.4, .12, -46.9, 0): box('whitewood', (0, .62, 0), (.65, .02, .32)); [box('oldwood', (i * .58, .30, j * .26), (.025, .30, .025), solid=False) for i in (-1, 1) for j in (-1, 1)]; [box(m, (x, .72, z), (.13, .08, .10), 6 * i, solid=False) for i, (m, x, z) in enumerate((('cgreen', -.4, .05), ('cred', -.1, -.05), ('cyellow', .22, .06), ('cblue', .5, -.02)))]
    prop('balde', 7.5, .12, -47.2); [chair_(x, z, r, .12, 'cblue') for x, z, r in ((10.6, -46.2, -70), (10.9, -47.4, -110))]; box('cblue', (9.7, .35, -47.9), (.35, .24, .24))
    # flower beds and front of the club
    for s in (-1, 1): box('stucco', (s * 16.2, .24, -27.15), (10.4, .13, .62)); box('earth', (s * 16.2, .375, -27.15), (10.3, .006, .52), solid=False)
    for s in (-1, 1): [tube('brass', (s * 1.9, .12, z), (s * 1.9, 1.05, z), .022, 8) for z in (-26.6, -28.4, -30.2)]; [tube('red', (s * 1.9, .92, z), (s * 1.9, .92, z - 1.8), .020, 6) for z in (-26.6, -28.4)]; [rod(s * 1.9, .55, z, .04, .5, 'metal') for z in (-26.6, -28.4, -30.2)]
    box('rug', (0, .128, -28.8), (1.5, .006, 2.8), solid=False)
    # warm light up the wall, and a second row of street lamps on this side
    for x in (-25, -21.5, -18, -14.5, -11, -7.5, -4, 4, 7.5, 11, 14.5, 18, 21.5, 25): box('dark', (x, .44, -26.62), (.09, .06, .07), solid=False); box('lantern', (x, .505, -26.60), (.07, .008, .05), solid=False)
    for x in (-30, -10, 10, 30): tube('steel', (x, .1, -32.4), (x, 5.2, -32.4), .06, 9); rod(x, 1.5, -32.4, .08, 1.5, 'metal'); tube('steel', (x, 5.2, -32.4), (x, 5.45, -33.9), .04, 7); box('dark', (x, 5.45, -34.0), (.12, .05, .26), solid=False); box('sodium', (x, 5.395, -34.0), (.09, .006, .2), solid=False, skip='u')
    for a, b in ((-10, -1.9), (1.9, 10)): string_lights((a, 4.6, -26.5), (b, 3.2 if abs(b) < 3 else 4.6, -29.6 if abs(b) < 3 else -26.5), 8, .35) if abs(a) > 3 else string_lights((a, 3.2, -29.6), (b, 4.6, -26.5), 8, .35)
    for s in (-1, 1): tube('dark', (s * 1.9, .1, -30.4), (s * 1.9, 3.25, -30.4), .035, 8)

def club():
    w = dict(m='stucco', foot=None); H = 3.6; K.H = H
    # facade and outer walls
    wall('x', -26, -27, 27, [(-1.6, 1.6, 0, 2.8), (-23, -20, 2.0, 2.8), (9, 14, .8, 2.6), (17, 22, .8, 2.6)], h=4.6, t=.14, **w); window('x', -26, 9, 14, .8, 2.6, -1, 'dark', 'stone'); window('x', -26, 17, 22, .8, 2.6, -1, 'dark', 'stone')
    wall('z', 27, -26, 20, h=3.4, t=.14, **w); wall('z', -27, -26, 20, [(-19, -17.9, 0, 2.1)], h=3.4, t=.14, **w)
    box('teal', (0, 3.02, -26.55), (2.6, .07, .62)); box('terracotta', (0, 3.9, -26.2), (6.4, .72, .06), solid=False); neon('MARÉ ALTA', 0, 3.44, -26.3, .92, 'neonm', -1, .98); box('neonc', (0, 2.925, -26.55), (2.4, .012, .5), solid=False, skip='u'); [box('neonc', (s * 14.2, 4.63, -26.0), (12.6, .018, .16), solid=False) for s in (-1, 1)]
    # roofed south block: foyer, restaurant, kitchen and staff rooms
    room('marble', 'stucco', -5, 5, -26, -13, h=H); room('parquet', 'stucco', 5, 27, -26, -13, h=H); room('azulejo', 'stucco', -27, -9, -26, -13, h=H); room('floor', 'stucco', -9, -5, -26, -13, h=H)
    wall('x', -13, -27, 27, [(-18.1, -17, 0, 2.1), (-3.4, 3.4, 0, 2.9), (9, 16, 0, 2.7), (18, 24, 0, 2.7)], h=H, t=.12, **w); wall('z', 5, -25.9, -13.1, [(-18.4, -15.4, 0, 2.7)], h=H, t=.1, **w); wall('z', -5, -25.9, -13.1, [(-16.6, -15.5, 0, 2.1)], h=H, t=.1, **w)
    wall('z', -9, -25.9, -13.1, [(-17.6, -16.5, 0, 2.1)], h=H, t=.1, **w); wall('x', -20, -8.9, -5.1, [(-7.6, -6.5, 0, 2.1)], h=H, t=.1, **w); wall('x', -21, -26.9, -20.1, h=H, t=.12, **w); wall('z', -20, -25.9, -20.9, [(-24.2, -23.1, 0, 2.05)], h=H, t=.12, **w)
    for a, b, zz in ((9, 16, -13), (18, 24, -13)): frame('x', zz, a, b, 2.7, 'dark'); [box('dark', (u, 1.35, zz), (.03, 1.35, .05), solid=False) for u in np.linspace(a, b, 4)[1:-1]] if 0 else None
    leaf(-5, -16.6, -90, 1.1, 2.05, 'porta'[:0] + 'branca', -1, name='pessoal'); leaf(-9, -17.6, -90, 1.1, 2.05, 'ferro', -1); leaf(-7.6, -20, 0, 1.1, 2.05, 'branca', 1, name='vestiario'); leaf(-27, -19, -90, 1.1, 2.05, 'ferro', 1, name='servico'); leaf(-18.1, -13, 0, 1.1, 2.05, 'ferro', -1); leaf(-20, -24.2, -90, 1.1, 2.0, 'ferro', -1, name='camara')
    for ax, at_, s, e in (('z', -5, -16.6, -15.5), ('z', -9, -17.6, -16.5), ('x', -20, -7.6, -6.5), ('z', -27, -19, -17.9), ('x', -13, -18.1, -17), ('z', -20, -24.2, -23.1)): frame(ax, at_, s, e, 2.08, 'steel')
    # foyer: cloakroom, mirror, lights
    box('walnut', (3.7, .55, -20.4), (.28, .55, 2.0)); box('marble', (3.7, 1.12, -20.4), (.34, .02, 2.05)); [box('navy' if i % 3 else 'cred', (4.6, 1.35, -22.0 + i * .19), (.17, .42, .035), solid=False) for i in range(17)]; tube('steel', (4.6, 1.85, -22.2), (4.6, 1.85, -18.7), .014, 6); tube('red', (3.55, 1.14, -19.6), (3.55, 1.30, -19.6), .06, 10, True)
    box('glass', (-4.88, 1.6, -21.8), (.012, .95, 1.5), solid=False); box('brass', (-4.885, 1.6, -21.8), (.010, 1.0, 1.55), solid=False); picture(-4.86, 1.7, -18.4, .42, .55, 90, ['cblue', 'brass', 'cred', 'dark']); [(tube('lampw', (x, H - .012, z), (x, H - .004, z), .10, 12, True)) for x in (-2.2, 2.2) for z in (-24, -20.5, -17, -14.4)]; [pot(x, -25.0, 1.5) for x in (-3.6, 3.4)]
    # restaurant
    for i, (x, z) in enumerate(((8.4, -23.6), (13.0, -23.4), (17.6, -23.6), (22.6, -23.2), (8.2, -19.6), (13.4, -19.0), (18.6, -19.4), (23.6, -18.8), (11.4, -15.4), (20.6, -15.2))):
        table_(x, z, .46, m='white'); n = 2 + i % 3
        for k_ in range(n): a = k_ * 360 / n + i * 25; chair_(x + .84 * np.sin(np.radians(a)), z + .84 * np.cos(np.radians(a)), a + 180, m=['cushion', 'cred', 'cushion'][i % 3])
        tube('dark', (x, H, z), (x, 2.02, z), .006, 4); cone('thatch', (x, 1.84, z), (x, 2.05, z), .24, .06, 12); tube('lampw', (x, 1.86, z), (x, 1.89, z), .10, 10, True)
    box('walnut', (26.4, .5, -21), (.38, .5, 2.2)); box('marble', (26.4, 1.02, -21), (.42, .02, 2.25)); [tube(m, (26.4, 1.04, -22.8 + i * .5), (26.4, 1.04 + h, -22.8 + i * .5), r, 12, True) for i, (m, r, h) in enumerate((('white', .14, .03), ('cgreen', .05, .28), ('white', .16, .04), ('steel', .12, .16), ('cyellow', .06, .2), ('white', .15, .03), ('brass', .09, .22), ('white', .14, .05)))]; picture(26.83, 1.9, -16.4, .7, .5, -90, ['cblue', 'cyellow', 'cred', 'cgreen', 'dark'])
    # kitchen
    for z in (-15.0,): box('steel', (-22.3, .45, z), (2.5, .45, .38)); box('steel', (-22.3, .91, z), (2.55, .015, .42), solid=False); box('steel', (-14.4, .45, z), (2.2, .45, .38)); box('steel', (-14.4, .91, z), (2.25, .015, .42), solid=False)
    box('steel', (-18.0, .45, -18.6), (2.4, .45, .45)); box('steel', (-18.0, .915, -18.6), (2.45, .015, .5), solid=False); box('steel', (-13.2, .46, -25.4), (3.8, .46, .42)); box('steel', (-13.2, 2.35, -25.35), (2.2, .25, .5), solid=False); cone('steel', (-13.2, 2.1, -25.3), (-13.2, 2.6, -25.3), .9, .4, 4); [tube('dark', (x, .925, -25.35), (x, .94, -25.35), .15, 12, True) for x in (-15.4, -14.6, -13.2, -12.4)]; [tube(m, (x, .94, -25.35), (x, .94 + h, -25.35), r, 14, True) for x, m, r, h in ((-15.4, 'steel', .16, .22), (-13.2, 'steel', .13, .16), (-12.4, 'dark', .14, .07))]
    [box('white', (-23.4 + i * .45, .935, -15.0), (.16, .006, .11), 8 * i, solid=False) for i in range(6)]; [tube('white', (-19.6 + i * .42, .93, -18.6), (-19.6 + i * .42, .945, -18.6), .13, 14, True) for i in range(8)]; box('steel', (-9.45, 1.0, -22.4), (.33, 1.0, .9)); box('dark', (-9.79, 1.0, -22.4), (.004, .95, .004), solid=False); [box('card', (-10.0, .2 + .38 * i, -19.4), (.28, .18, .24), 5 * i) for i in range(2)]; [lamp(x, z, True, 'x', H=H) for x, z in ((-22, -17), (-14.5, -17), (-14.5, -23))]
    box('card', (-9.12, 1.6, -14.6), (.012, .36, .55), solid=False); [box('paper', (-9.135, 1.6 + R.uniform(-.18, .18), -15.0 + i * .2), (.002, .10, .07), solid=False) for i in range(5)]
    # cold room
    room('steel', None, -26.9, -20.1, -25.9, -21.1, y=.006); lamp(-23.5, -23.5, True, 'x', H=H); [box('white', (-24.6 + i * 1.7, .45, -25.3), (.75, .45, .42)) for i in range(2)]; [box('cred' if i % 2 else 'cblue', (-26.4, .18 + .37 * (i // 3), -24.4 + .75 * (i % 3)), (.30, .17, .34), R.uniform(-4, 4)) for i in range(8)]; [tube('steel', (x, 2.4, -22.2), (x, 2.1, -22.2), .01, 5) for x in (-25.2, -24.0, -22.8)]; tube('steel', (-26, 2.4, -22.2), (-21, 2.4, -22.2), .02, 7); [box('cred', (x, 1.45, -22.2), (.20, .62, .12), 20 * i, solid=False) for i, x in enumerate((-25.2, -24.0, -22.8))]
    # changing room: lockers, bench, the clothes of the evening
    for i in range(6): box('metal', (-8.72, .95, -25.5 + i * .42), (.22, .95, .20), solid=False); box('dark', (-8.495, 1.0, -25.4 + i * .42), (.004, .05, .012), solid=False)
    solid(-8.72, .95, -24.45, .24, .95, 1.28, 'metal'); bench(-6.9, -23.4, 90, .9); tube('steel', (-5.6, 1.8, -25.6), (-5.6, 1.8, -23.2), .014, 6); [box(m, (-5.6, 1.36, -25.4 + i * .30), (.18, .42, .035), solid=False) for i, m in enumerate(('white', 'black', 'white', 'black', 'white', 'cream', 'black'))]; lamp(-7, -22.8, True, H=H); lamp(-7, -16.4, True, H=H); box('red', (-5.12, 1.5, -19.2), (.012, .2, .14), solid=False)

def yard():
    H = K.H; room('stone', None, -27, 27, -13, 20.2)
    # pool with light in it
    deck_ = lambda x0, x1, z0, z1: None
    [box('white', c, h) for c, h in (((14, .06, -6.18), (6.4, .07, .18)), ((14, .06, 4.18), (6.4, .07, .18)), ((7.82, .06, -1), (.18, .07, 5)), ((20.18, .06, -1), (.18, .07, 5)))]; box('pool', (14, .015, -1), (6, .008, 5), skip='dnpbf', solid=False); [box('glow', (x, .024, z), (.42, .003, .06), solid=False) for x in (9.6, 12.5, 15.5, 18.4) for z in (-5.6, 3.6)]; solid(14, .5, -1, 5.9, .55, 4.9, 'edge')
    for x, z, r in ((9.2, -7.8, 180), (11.0, -7.8, 176), (12.8, -7.9, 184), (16.6, -7.8, 180), (18.4, -7.8, 183), (21.9, -3.4, 90), (21.9, -1.6, 94), (21.9, 1.6, 88)): prop('espreguicadeira', x, 0, z, r); solid(x, .25, z, .30, .25, .95, 'wood', np.radians(r))
    for x, z in ((14.7, -7.9), (22.0, 0.0)): parasol(x, z, 0)
    # dance floor of lit tiles
    box('dark', (-5, .012, 3), (6.1, .012, 6.1), skip='d', solid=False); box('led', (-5, .028, 3), (6, .004, 6), skip='dnpbf', solid=False)
    # stage with the DJ
    box('dark', (-5, .30, 12.2), (4.2, .30, 2.0)); deck(-5, 12.2, 4.2, 2.0, .6); box('planks', (-5, .604, 12.2), (4.2, .006, 2.0), solid=False, skip='d'); [box('neonm', (-5, .28 + i * .16, 10.185), (4.1, .012, .006), solid=False) for i in range(2)]
    deck(-9.9, 12.6, .7, .7, 0, .6); [box('dark', (-10.35 + i * .35, .10 + i * .17, 12.6), (.18, .10 + i * .17, .7), solid=False) for i in range(3)]
    box('black', (-5, 1.08, 11.6), (1.0, .48, .34)); box('neonc', (-5, 1.10, 11.255), (.8, .22, .006), solid=False); prop('mesa_dj', -5, 1.56, 11.62, 180)
    for s in (-1, 1): [prop('coluna', -5 + s * 3.6, y, 11.0, 180 - s * 14) for y in (.6, 1.9)]; solid(-5 + s * 3.6, 1.6, 11.0, .32, 1.3, .28, 'metal')
    for x in (-9.0, -1.0): tube('steel', (x, 0, 14.0), (x, 5.0, 14.0), .10, 8); rod(x, 2, 14.0, .12, 2, 'metal'); tube('steel', (x, 5.0, 14.0), (x, 5.0, 10.2), .07, 8)
    for z in (14.0, 10.2): tube('steel', (-9.1, 5.0, z), (-.9, 5.0, z), .07, 8); tube('steel', (-9.1, 5.32, z), (-.9, 5.32, z), .04, 6); [tube('steel', (x, 5.0, z), (x + .4, 5.32, z), .02, 5) for x in np.arange(-9, -1, .8)]
    for i, x in enumerate((-8.2, -6.6, -5, -3.4, -1.8)): tube('dark', (x, 4.92, 10.2), (x, 4.60, 10.05), .11, 10, True); tube(['neonm', 'neonc', 'neona', 'neonc', 'neonm'][i], (x, 4.595, 10.045), (x, 4.585, 10.04), .095, 10, True)
    box('black', (-5, 2.3, 14.15), (3.6, 1.3, .05)); [box('screen', (-5 + (i - 5.5) * .60, 1.25 + j * .42, 14.09), (.26, .17, .006), solid=False) for i in range(12) for j in range(6) if (i * 7 + j * 5) % 3]; neon('MARÉ ALTA', -5, 4.0, 14.1, .62, 'neonc', -1, 1.05)
    box('metal', (-9.9, .75, 14.6), (.42, .75, .3)); box('dark', (-9.9, 1.05, 14.29), (.34, .30, .006), solid=False); box('sign', (-10.1, 1.2, 14.28), (.02, .02, .006), solid=False); tube('dark', (-9.5, .02, 14.4), (-8.6, .64, 13.6), .018, 6)  # amplifier behind the stage
    # bar under thatch
    with at(-20, 0, 3.4, 0):
        box('walnut', (0, .55, 0), (4.6, .55, .30)); box('marble', (0, 1.12, .02), (4.75, .025, .40), solid=False); box('neona', (0, .16, .315), (4.5, .012, .006), solid=False); [box('teal', (-4.2 + i * 1.2, .62, .31), (.5, .36, .008), solid=False) for i in range(8)]
        box('walnut', (0, .5, -2.4), (4.6, .5, .28)); box('marble', (0, 1.02, -2.4), (4.65, .02, .32), solid=False); [box('walnut', (0, y, -2.62), (4.4, .015, .14), solid=False) for y in (1.5, 1.95)]; box('cream', (0, 1.75, -2.74), (4.5, .75, .03)); [prop('garrafas', x, y + .015, -2.62) for x in (-3.3, -1.1, 1.1, 3.3) for y in (1.5, 1.95)]; [box('lantern', (x, 2.36, -2.62), (.5, .012, .05), solid=False) for x in (-3, 0, 3)]
        solid(0, .55, 0, 4.75, .6, .40, 'wood'); [prop('banco', -4.0 + i * 1.15, 0, .95) for i in range(8)]; [tube(m, (x, 1.145, .05), (x, 1.145 + h, .05), .03, 9, True) for x, m, h in ((-3.4, 'cgreen', .13), (-1.9, 'white', .10), (-.4, 'cyellow', .14), (1.4, 'cred', .12), (3.2, 'white', .11))]
        for x in (-4.9, 4.9):
            for z in (-2.9, .9): tube('bark', (x, 0, z), (x, 2.75, z), .08, 8); rod(x, 1.3, z, .09, 1.3, 'wood')
        with at(0, 0, -1.0, 0): roof('thatch', 5.2, 2.5, 2.65, 1.5, .55)
        [(tube('dark', (x, 2.7, 0), (x, 2.2, 0), .005, 4), tube('lantern', (x, 2.04, 0), (x, 2.2, 0), .06, 8, True)) for x in (-3.4, -1.1, 1.1, 3.4)]
    # VIP deck
    with at(16.5, 0, 13.6, 0):
        deck(0, 0, 7.6, 4.4, 1.0); box('timber', (0, .94, 0), (7.6, .06, 4.4)); [box('walnut', (0, .45, s * 4.36), (7.6, .45, .03)) for s in (-1, 1)]; [box('walnut', (s * 7.57, .45, 0), (.03, .45, 4.36)) for s in (-1, 1)]; box('neona', (0, .80, -4.40), (7.5, .012, .006), solid=False)
        deck(-8.35, 0, .78, 1.0, 0, 1.0); [box('timber', (-8.95 + i * .30, .10 + i * .20, 0), (.16, .10 + i * .20, 1.0), solid=False) for i in range(5)]
        for a, b, ax, q in ((-7.5, 7.5, 'x', -4.3), (-7.5, 7.5, 'x', 4.3), (-4.3, 4.3, 'z', 7.5), (-4.3, -1.1, 'z', -7.5), (1.1, 4.3, 'z', -7.5)):
            for u in np.linspace(a, b, max(2, int((b - a) / 1.5) + 1)): c = (u, 1.45, q) if ax == 'x' else (q, 1.45, u); tube('steel', (c[0], 1, c[2]), (c[0], 1.95, c[2]), .018, 6)
            for y in (1.95, 1.65, 1.35): tube('steel', (a, y, q) if ax == 'x' else (q, y, a), (b, y, q) if ax == 'x' else (q, y, b), .012, 5)
            m = (a + b) / 2; solid(*((m, 1.5, q) if ax == 'x' else (q, 1.5, m)), *(((b - a) / 2, .5, .04) if ax == 'x' else (.04, .5, (b - a) / 2)), 'metal')
        for x, z, r, w_ in ((4.4, 3.4, 180, 1.25), (6.6, .8, -90, 1.2), (.2, 3.4, 180, 1.25), (-2.6, 1.6, 90, .85), (4.4, -3.2, 0, 1.25)): sofa(x, z, r, w_, 1.0, 'cream')
        for x, z in ((4.3, 1.2), (.2, 1.6), (4.4, -1.7)): box('walnut', (x, 1.20, z), (.62, .03, .36)); box('black', (x, 1.08, z), (.5, .08, .26), solid=False); tube('steel', (x - .2, 1.23, z), (x - .2, 1.45, z), .10, 12, True); tube('cgreen', (x - .2, 1.40, z), (x - .15, 1.62, z), .035, 9, True); [tube('white', (x + .1 + i * .13, 1.23, z - .1 + .1 * i), (x + .1 + i * .13, 1.36, z - .1 + .1 * i), .022, 8, True) for i in range(3)]
        for x in (-7.2, 0, 7.2):
            for z in (-4.1, 4.1): tube('timber', (x, 1, z), (x, 3.9, z), .06, 7)
        for z in (-4.1, 4.1): box('timber', (0, 3.92, z), (7.5, .07, .05), solid=False)
        for x in np.arange(-7.2, 7.3, 1.2): box('timber', (x, 4.03, 0), (.035, .06, 4.6), solid=False)
        for x, z in ((-4.5, -1.4), (-1.5, 1.0), (2.2, 2.2), (4.4, -1.6), (5.6, 2.2)): tube('dark', (x, 4, z), (x, 3.2, z), .005, 4); tube('lantern', (x, 3.0, z), (x, 3.2, z), .085, 10, True)
    # strings of lamps over the yard
    for x, z in ((-13, -9), (4.6, -11.4), (4.0, 8.4), (-13, 9), (-26, -9), (24, -11.6)): pole(x, z, 4.3)
    for a, b, n in (((-13, 4.2, -9), (4.6, 4.2, -11.4), 14), ((-13, 4.2, -9), (4.0, 4.2, 8.4), 18), ((4.6, 4.2, -11.4), (-13, 4.2, 9), 18), ((4.6, 4.2, -11.4), (24, 4.2, -11.6), 14), ((-26, 4.2, -9), (-13, 4.2, -9), 10), ((4.0, 4.2, 8.4), (9.2, 4.0, 9.5), 5), ((-13, 4.2, 9), (-13, 4.2, -9), 14)): string_lights(a, b, n)
    for x, z, r in ((1.6, -7.6, 0), (-9.8, -7.2, 0), (-2.0, -9.0, 0)): table_(x, z, .34, h=1.06); [prop('banco', x + .75 * np.cos(a), 0, z + .75 * np.sin(a)) for a in (r + .4, r + 2.5)]
    for x, z in ((5.2, -5.4), (5.2, 3.4)): pot(x, z, 1.7)
    # office of the owner
    wall('x', 8, -26.9, -14, [(-21.5, -19.5, 1.0, 2.1)], m='stucco', h=3.1, t=.12, foot=None); wall('x', 19, -26.9, -14, [(-25.1, -24, 0, 2.1), (-22, -19, .9, 2.2)], m='stucco', h=3.1, t=.12, foot=None); wall('z', -14, 7.9, 19.1, [(12.4, 13.5, 0, 2.1)], m='stucco', h=3.1, t=.12, foot=None); wall('z', -18.6, 8.1, 18.9, [(15.4, 16.5, 0, 2.1)], m='stucco', h=3.1, t=.1, foot='dark')
    K.H = 3.1; room('parquet', 'stucco', -26.9, -14.1, 8, 19, y=.012, h=3.1); window('x', 8, -21.5, -19.5, 1.0, 2.1, -1, 'dark', 'stone'); window('x', 19, -22, -19, .9, 2.2, 1, 'dark', 'stone')
    leaf(-14, 12.4, -90, 1.1, 2.05, 'madeira', -1, name='antecamara'); leaf(-18.6, 15.4, -90, 1.1, 2.05, 'madeira', 1, lock='cartao', name='escritorio'); leaf(-25.1, 19, 0, 1.1, 2.05, 'ferro', -1, lock='cartao', name='praia'); frame('z', -14, 12.4, 13.5, 2.08, 'walnut'); frame('z', -18.6, 15.4, 16.5, 2.08, 'walnut'); frame('x', 19, -25.1, -24, 2.08, 'steel')
    with at(-22.8, 0, 13.6, 90): K.desk(0, 0, 0, True); box('walnut', (0, .80, 0), (.95, .03, .44)); prop('cadeirao', 0, 0, 1.05, 180, 1.0)
    box('rug', (-22.4, .02, 13.4), (2.6, .006, 2.4), solid=False); [chair_(x, z, r, m='cream') for x, z, r in ((-20.7, 12.8, -90), (-20.7, 14.6, -90))]; box('steel', (-26.4, .5, 9.0), (.42, .5, .42)); tube('brass', (-25.97, .55, 9.0), (-25.91, .55, 9.0), .06, 12, True); K.bookcase(-26.6, 16.4, 90, .9, 2.0, 5); K.bookcase(-26.6, 11.4, 90, .9, 2.0, 5); picture(-22.8, 1.8, 18.86, .1, .1, 180, ['dark']) if 0 else None; picture(-18.72, 1.75, 11.6, .75, .52, -90, ['cred', 'cyellow', 'dark', 'cblue', 'cream'])
    [box('black', (-24.2 + i * .62, 1.7 + j * .40, 8.16), (.28, .18, .02), solid=False) for i in range(3) for j in range(2)]; [box('screen', (-24.2 + i * .62, 1.7 + j * .40, 8.185), (.25, .15, .004), solid=False) for i in range(3) for j in range(2)]; box('walnut', (-23.6, .75, 8.42), (1.1, .03, .28)); lamp(-22.6, 13.4, True, 'x', H=3.1); [tube('lampw', (x, 3.088, z), (x, 3.096, z), .09, 12, True) for x, z in ((-16.3, 10.4), (-16.3, 16.2))]; sofa(-16.4, 9.2, 0, .95, 0, 'fabric'); pot(-14.7, 17.9, 1.4); pot(-17.9, 18.2, 1.5); box('walnut', (-17.9, .45, 12.6), (.4, .45, .5))
    # wall to the beach
    for a, b in ((-13.9, -4.4), (6.2, 26.9)): box('stucco', ((a + b) / 2, .5, 20.2), ((b - a) / 2, .5, .14)); box('stone', ((a + b) / 2, 1.02, 20.2), ((b - a) / 2 + .04, .03, .20), solid=False)
    for s in (-4.4, 6.2): box('stucco', (s, .9, 20.2), (.25, .9, .25)); tube('lantern', (s, 1.82, 20.2), (s, 2.05, 20.2), .09, 10, True)
    [box('earth', ((a + b) / 2, .02, 21.4), ((b - a) / 2, .02, .55), solid=False) for a, b in ((-26.4, -4.9), (6.8, 26.5))]

def service():
    """Alley beside the kitchen, for deliveries and smoke breaks."""
    room('concrete', None, -40, -27, -26, 8); wall('z', -40.1, -26, 8, m='block', h=2.8, foot=None); wall('x', 8.1, -40.2, -27, [(-31, -29.9, 0, 2.1)], m='block', h=2.8, foot=None); wall('x', -26, -40.2, -27, [(-36.6, -30.4, 0, 2.8)], m='block', h=2.8, foot=None); leaf(-31, 8.1, 0, 1.1, 2.05, 'ferro', -1, name='beco')
    box('cgreen', (-34.9, 1.3, -26.0), (1.6, 1.25, .04)); [box('cgreen', (x, .62, -12.4), (.95, .55, .62)) for x in (-38.6,)]; box('cblue', (-38.8, .62, -9.8), (.7, .55, .62)); [K.crate(x, 0, z, s, r) for x, z, s, r in ((-28.2, -14.6, (.45, .4, .4), 6), (-28.3, -13.4, (.4, .35, .4), -9), (-38.9, -20.4, (.5, .45, .45), 12))]; [box('cred' if i % 2 else 'cyellow', (-28.0, .16 + .32 * i, -21.6), (.26, .15, .19), R.uniform(-5, 5)) for i in range(5)]; [box('cblue', (-28.0, .16 + .32 * i, -22.3), (.26, .15, .19), R.uniform(-5, 5)) for i in range(3)]
    prop('gerador', -38.7, 0, 1.0, 90); solid(-38.7, .5, 1.0, .5, .5, .9, 'metal'); box('metal', (-39.88, 1.5, -3.2), (.12, .5, .42)); box('red', (-39.74, 1.2, -3.2), (.03, .05, .022), solid=False); [tube('metal', (-39.9, 2.0, z), (-39.9, 2.8, z), .03, 7) for z in (-3.4, -3.1)]; [prop('tambor', -38.9, 0, z, 30 * i) for i, z in enumerate((3.6, 4.3))]; [rod(-38.9, .44, z, .29, .44, 'metal') for z in (3.6, 4.3)]
    for x, z in ((-39.8, -16), (-27.4, -6)): box('dark', (x, 2.6, z), (.10, .08, .16), solid=False); box('sodium', (x + (.09 if x < -30 else -.09), 2.56, z), (.01, .06, .12), solid=False)
    # cars on the other side of the house
    room('concrete', None, 27, 52, -26, 20); [prop('jipe', x, 0, z, r) for x, z, r in ((32.4, -19.6, 90), (32.4, -15.4, 88))]; [solid(x, .9, z, 2.45, .9, .92, 'metal') for x, z in ((32.4, -19.6), (32.4, -15.4))]; prop('candongueiro', 32.6, 0, -10.6, -92); solid(32.6, .95, -10.6, 2.4, .95, .84, 'metal'); wall('x', 20.2, 27, 52, m='stucco', h=1.0, foot=None); [box('white', (32.4, .006, z), (2.6, .004, .05), solid=False) for z in (-21.7, -17.5, -13.2, -8.6)]
    room('concrete', None, -52, -40, -26, 20, y=-.02); wall('x', 20.2, -52, -40.2, m='block', h=2.4, foot=None)

def beach():
    for x, z in ((10.4, 27.4), (18.2, 29.6), (27.6, 27.2), (-3.4, 28.6), (-20.6, 27.8), (-29.5, 29.8)):
        parasol(x, z)
        for s in (-1, 1): prop('espreguicadeira', x + s * 1.05, g(x + s * 1.05, z + .3), z + .3, 0 if s < 0 else 4); solid(x + s * 1.05, g(x, z) + .25, z + .3, .30, .25, .95, 'wood')
    x0, z0 = -12.2, 30.4; y = g(x0, z0)
    for i in range(10): a = i * 36 / 57.3; box('stone', (x0 + np.cos(a) * .72, y + .07, z0 + np.sin(a) * .72), (.14, .11, .12), i * 36 + 13, solid=False)
    tube('ember', (x0, y + .03, z0), (x0, y + .06, z0), .5, 12, True); [tube('bark', (x0 + np.cos(i) * .6, y + .05, z0 + np.sin(i) * .6), (x0 + np.cos(i + .3) * .08, y + .30, z0 + np.sin(i + .3) * .08), .05, 7, True) for i in (0, 1.3, 2.5, 3.9, 5.1)]; solid(x0, y + .2, z0, .55, .3, .55, 'stone')
    for a in (30, 150, 265): q = np.radians(a); p = np.array([x0 + 2.1 * np.cos(q), 0, z0 + 2.1 * np.sin(q)]); d = np.array([-np.sin(q), 0, np.cos(q)]) * .95; p[1] = g(p[0], p[2]) + .17; tube('bark', p - d, p + d, .20, 11, True); solid(*p, .95, .18, .20, 'wood', np.arctan2(-d[2], d[0]))
    for x, z, r in ((37.6, 35.0, 24), (41.8, 33.6, 12), (-39.4, 36.2, -18)): prop('canoa', x, g(x, z) - .04, z, r); solid(x, g(x, z) + .25, z, .42, .3, 2.4, 'wood', np.radians(r))
    # pier with the owner's launch
    with at(14, 0, 47.5, 0):
        deck(0, 0, 1.25, 13.4, .15); box('timber', (0, .10, 0), (1.25, .05, 13.4)); [tube('bark', (s * 1.15, -3.2, z), (s * 1.15, .95, z), .09, 8) for s in (-1, 1) for z in np.arange(-13, 13.5, 4.3)]; [rod(s * 1.15, .5, z, .10, .5, 'wood') for s in (-1, 1) for z in np.arange(-13, 13.5, 4.3)]
        for s in (-1, 1): [tube('cream', (s * 1.15, .80, z), (s * 1.15, .80, z + 4.3), .018, 6) for z in np.arange(-13, 8.6, 4.3)]
        for z in (-8.7, 0, 8.6): tube('dark', (1.15, .95, z), (1.15, 1.9, z), .03, 6); tube('lantern', (1.15, 1.74, z), (1.15, 1.92, z), .07, 9, True)
        box('white', (-1.0, .65, -12.6), (.05, .5, .05)); box('cred', (-1.0, 1.0, -12.58), (.22, .14, .012), solid=False)
    deck(14, 33.55, .62, 1.25, g(14, 32.9) + .01, .15, -90); prop('lancha', 16.9, WATER - .42, 55.0, 0); solid(16.9, -.2, 55.0, 1.0, .7, 3.2, 'metal')

def build():
    street(); club(); yard(); service(); beach(); marina(); cidade()
    for x, z, _, s, _ in [p for p in FLORA['coqueiro'] if abs(p[0]) < 50]: rod(x, g(x, z) + 3, z, .17 * s, 3.2, 'wood')
    solid(0, 2, -49.6, 53, 4, .3, 'edge'); solid(-50.6, 5, 5, .4, 8, 62, 'edge'); solid(50.6, 5, 5, .4, 8, 62, 'edge'); solid(-19, -1.4, 49.0, 31.4, 1.2, .3, 'edge'); solid(33.4, -1.4, 49.0, 17.6, 1.2, .3, 'edge'); solid(12.1, -1.4, 55.4, .3, 1.2, 6.5, 'edge') if 0 else None
    K.quad('sea', np.array([(-330, WATER, 34), (-330, WATER, 420), (330, WATER, 420), (330, WATER, 34)], float), np.array([0, 1., 0]), np.array([(-330, 34), (-330, 420), (330, 420), (330, 34)], float) / 3); K.quad('sea', np.array([(-330, WATER, -300), (-330, WATER, -49.4), (330, WATER, -49.4), (330, WATER, -300)], float), np.array([0, 1., 0]), np.array([(-330, -300), (-330, -49), (330, -49), (330, -300)], float) / 3)

PLACE = dict(build=build, H=3.6, sun=(.38, .60, .52), sunE=.42, sunC=(.70, .84, 1.), sky=(.013, .015, .024), scale=4., look=(.36, 3.2, .08, .10, 1.0), backdrop=4, shadow=[0, 2, 4, 76, 60], inside=(-50, 50, -49, 62), heavy=(-1, 1.7, -11.6, 0), cell=.34, reach=22., fog=(.012, .013, .019, .0022), water=WATER, lampspp=6,
    zones=[(-27, -9, -26, -13, 2), (-27, 27, -26, -13, 1), (-27, -14, 8, 19, 3), (-52, 52, -50, -26, 4), (-52, 52, 20.2, 90, 5), (-400, 400, -320, -49.4, 4), (-90, 90, -190, 190, 0)], eyes=[(-1.5, 2.0, -6), (13.5, 1.7, -17.6), (-17.6, 1.7, -20.4), (-21.6, 1.7, 12.6), (1, 1.8, -36), (5, 1.6, 31)], roofs=[(-27, 27, -26, -13), (-27, -14, 8, 19)],
    ground=ground, extent=(-54, 54, -54, 78, 1.5), groundpx=512, splat=splat, splatpx=768, layers=['sand', 'mud', 'moss'], tiles=['sand', 'mud', 'moss', 'bark'], tints=[(.90, .88, .86), (1, 1, 1), (.8, .9, .7)], flora=FLORA, floraextent=(-240, 240, -130, 90), soil=(.42, .34, .24), nightground=True, music=[-5, 2.0, 11.4], beams=[[x, 4.6, 10.05] for x in (-8.2, -6.6, -5, -3.4, -1.8)],
    sources=[dict(kind='mar', at=[0, -.8, 50], r=46), dict(kind='fogo', at=[-12.2, .2, 30.4], r=9), dict(kind='fogo', at=[6.2, .9, -46.4], r=6), dict(kind='gerador', at=[-38.7, .5, 1], r=11), dict(kind='grilos', at=[30, 1, 24], r=22)],
    probes=[dict(box=(-50, 50, -49, 62), step=2.4, ys=(.4, 1.5, 3.6, 8.)), dict(box=(-27, 27, -26, -13), step=1.1, ys=(.4, 1.3, 2.2)), dict(box=(-27, -14, 8, 19), step=1.0, ys=(.4, 1.3, 2.1)), dict(box=(-13, 9, -10, 14), step=1.3, ys=(.4, 1.3, 2.6))],
    far=lambda c: np.where((c[:, 2] < -33) | (np.abs(c[:, 0]) > 40) | (c[:, 2] > 34), .45, 1.) * np.where((c[:, 2] > 70) | (c[:, 2] < -60), .1, 1.) * np.where(np.abs(c[:, 0]) > 54, .06, 1.))
