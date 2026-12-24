"""Pieces of a neighbourhood of Luanda: low houses with flat roofs and bars before the windows, blocks of flats full of balconies and washing,
walls with a gate in them, poles that carry too many cables, water on the roofs, iron that waits for another floor.

Every house is built around its own middle with the front towards +z; `at` puts it where it belongs. What nobody can enter is one block to bump
into, with windows only on the sides that are seen: `sides` names them, f(ront) b(ack) l(eft, +x) r(ight)."""
import numpy as np
import level as K, venda
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, room, frame, bulb, chair

R = np.random.default_rng(91)
TURN = dict(f=0, l=90, b=180, r=-90)
def side(w, d, s):
    """The frame of one side of a house: the wall lies at z = 0 of it and looks towards +z."""
    return at(0, 0, d, 0) if s == 'f' else at(0, 0, -d, 180) if s == 'b' else at(w, 0, 0, 90) if s == 'l' else at(-w, 0, 0, -90)
def janela(x, y, w=.55, h=.6, bars=True, fr='white', lit=None):
    """A window that only looks like one: glass in a frame, a sill, and iron before it."""
    box(fr, (x, y, .02), (w + .07, h + .07, .03), solid=False, skip='b'); box(lit or 'glass', (x, y, .035), (w, h, .02), solid=False, skip='b'); box(fr, (x, y, .05), (.018, h, .012), solid=False, skip='bud'); box('concrete', (x, y - h - .10, .08), (w + .12, .03, .09), solid=False)
    if bars:
        n = max(3, int(w * 2 / .16)); [tube('dark', (x - w + (i + .5) * 2 * w / n, y - h, .12), (x - w + (i + .5) * 2 * w / n, y + h, .12), .008, 4) for i in range(n)]; [box('dark', (x, y + s * h * .92, .12), (w, .012, .008), solid=False) for s in (-1, 1)]
def porta(x, m='walnut', w=.46, h=2.08, fr='white'):
    """A door that stays shut."""
    box(fr, (x, h / 2, .015), (w + .08, h / 2 + .04, .03), solid=False, skip='bd'); box(m, (x, h / 2, .035), (w, h / 2, .02), solid=False, skip='bd'); box('brass', (x + w - .10, 1.02, .07), (.012, .06, .02), solid=False); box('concrete', (x, .05, .25), (w + .15, .05, .25), skip='d')
def persiana(x, w=1.2, h=2.3, m='steel', y=0):
    """The roller of a shop that is shut."""
    n = int(h / .115); box('dark', (x, y + h / 2, .012), (w + .06, h / 2 + .05, .02), solid=False, skip='bd'); [box(m, (x, y + (i + .5) * h / n, .045), (w, h / n * .43, .018), solid=False, skip='b') for i in range(n)]; box(m, (x, y + h + .13, .10), (w + .08, .14, .12), solid=False)
def ar(x, y):
    """The box that hums outside, and what drips from it."""
    box('cwhite', (x, y, .22), (.36, .25, .16), solid=False); tube('dark', (x + .08, y, .375), (x + .08, y, .39), .17, 12, True); tube('cwhite', (x - .3, y - .25, .12), (x - .3, y - .95, .05), .012, 4)
def tanque(x, y, z, s=1., m='navy'): tube(m, (x, y, z), (x, y + 1.15 * s, z), .52 * s, 14); cone(m, (x, y + 1.15 * s, z), (x, y + 1.38 * s, z), .52 * s, .20 * s, 14); tube(m, (x, y + 1.38 * s, z), (x, y + 1.45 * s, z), .20 * s, 10, True); tube('cwhite', (x + .5 * s, y + .1, z), (x + .9 * s, y + .1, z), .02, 5)
def prato(x, y, z, r=0):
    """A dish that looks for television."""
    with at(x, y, z, r): tube('steel', (0, 0, 0), (0, .62, 0), .022, 5); cone('cgrey', (0, .72, .04), (0, .82, .20), .06, .40, 14); cone('cgrey', (0, .80, .19), (0, .71, .03), .40, .05, 14); tube('dark', (0, .62, .1), (0, .92, .52), .012, 4); box('dark', (0, .93, .53), (.04, .03, .05), solid=False)
def ferros(x, y, z): [tube('crust', (x + a * .09, y, z + b * .09), (x + a * .10, y + R.uniform(.45, .8), z + b * .12), .009, 4) for a in (-1, 1) for b in (-1, 1)]
def estendal(a, b, n=5, y=0, drop=.55):
    """A line with washing on it."""
    a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2 - [0, .09, 0]; tube('dark', a, m, .005, 3); tube('dark', m, b, .005, 3); d = b - a; r = np.degrees(np.arctan2(-d[2], d[0]))
    for i in range(n): t = (i + .6) / (n + .2); q = a + d * t; h = drop * R.uniform(.6, 1.1); box(['cwhite', 'cred', 'cblue', 'cyellow', 'pano', 'cushion', 'canvas', 'cgreen'][int(R.integers(8))], (q[0], q[1] - .06 - h / 2, q[2]), (np.linalg.norm(d) / n * R.uniform(.28, .44), h / 2, .008), r + R.uniform(-5, 5), solid=False)

def telhado(w, d, h, m, tank=True, dish=True, iron=True):
    """What stands on a flat roof."""
    box('concrete', (0, h + .02, 0), (w + .10, .06, d + .10), solid=False)
    for x, z, a, b in ((0, d + .02, w + .1, .07), (0, -d - .02, w + .1, .07), (w + .02, 0, .07, d), (-w - .02, 0, .07, d)): box(m, (x, h + .30, z), (a, .24, b), solid=False, skip='d')
    if tank: u = R.uniform(-.5, .5) * w; tanque(u, h + .08, -d * .45, R.uniform(.85, 1.1), ['navy', 'sky_', 'black'][int(R.integers(3))])
    if dish: prato(w * R.uniform(-.8, .8), h + .4, d * .1, R.uniform(-30, 30))
    if iron: [ferros(sx * (w - .25), h + .1, sz * (d - .25)) for sx in (-1, 1) for sz in (-1, 1)]
def casa(w, d, m='caiado', h=3.1, foot='dirty', door=0., doorm='walnut', sides='f', cool=True, shut=None, tank=True, dish=True, iron=True, veranda=0., lit=0.):
    """A house on the ground floor that one does not enter. `shut`: a shop with its roller down, so many metres to each side."""
    box(m, (0, h / 2, 0), (w, h / 2, d), skip='d'); telhado(w, d, h, m, tank, dish, iron); lamp_ = lambda: 'window' if R.random() < lit else None
    for s in sides:
        q = w if s in 'fb' else d
        with side(w, d, s):
            box(foot, (0, .42, .008), (q + .01, .42, .02), solid=False, skip='bd')
            if s == 'f':
                if shut: persiana(door, shut); box('concrete', (door, 2.75, .30), (shut + .3, .04, .32), solid=False)
                else: porta(door, doorm)
                xs = [x for x in np.arange(-q + 1.0, q - .6, 1.9) if abs(x - door) > (shut or .55) + .65]
            else: xs = list(np.arange(-q + 1.1, q - .7, 2.4))
            for x in xs: janela(float(x), 1.62, .50, .52, lit=lamp_())
            if cool and len(xs): ar(float(xs[-1]), 2.62)
    if veranda:
        with side(w, d, 'f'):
            box('concrete', (0, h - .32, veranda / 2), (w, .05, veranda / 2), solid=False); box('telha', (0, h - .20, veranda / 2), (w + .1, .04, veranda / 2 + .1), solid=False)
            for x in np.linspace(-w + .15, w - .15, max(2, int(w / 1.6) + 1)): tube('white', (x, 0, veranda - .15), (x, h - .36, veranda - .15), .075, 9); rod(x, 1.3, veranda - .15, .10, 1.3, 'plaster')
def predio(w, d, n, m='caiado', trim='dirty', sides='f', low='persiana', step=3.0, lit=0., wash=.35, f0=3.4, roofed=True):
    """A block of flats, `n` floors above the ground floor, with balconies on every other bay."""
    h = f0 + n * step; box(m, (0, h / 2, 0), (w, h / 2, d), skip='d')
    for i in range(n + 1): box(trim, (0, f0 + i * step, 0), (w + .09, .10, d + .09), solid=False)
    for s in sides:
        q = w if s in 'fb' else d; k = max(1, int(round(2 * q / 3.1))); u = 2 * q / k; odd = int(R.integers(2))
        with side(w, d, s):
            for j in range(k):
                x = -q + (j + .5) * u
                if low == 'persiana' and s == 'f': (persiana(x, u * .36, 2.4, ['steel', 'cgreen', 'cblue', 'crust'][int(R.integers(4))]) if j != k // 2 else porta(x, 'steel', .7, 2.3))
                elif low == 'janela' or s != 'f': janela(x, 1.7, .5, .5)
                for i in range(n):
                    y = f0 + i * step; l_ = 'window' if R.random() < lit else None
                    if (j + odd) % 2 == 0 and s in 'fb':
                        box(trim, (x, y + .06, .50), (u * .42, .06, .50), solid=False); box(m if i % 2 else trim, (x, y + .56, .97), (u * .42, .40, .03), solid=False); [box(trim, (x + a * u * .41, y + .56, .5), (.03, .40, .48), solid=False) for a in (-1, 1)]; box(l_ or 'glass', (x - .1, y + 1.12, .03), (u * .22, 1.02, .02), solid=False, skip='bd')
                        if R.random() < wash: estendal((x - u * .40, y + 1.95, .80), (x + u * .40, y + 1.95, .80), 4, drop=.75)
                        if R.random() < .3: ar(x + u * .3, y + 2.35)
                    else:
                        janela(x, y + 1.55, .48, .62, False, lit=l_)
                        if R.random() < .45: ar(x, y + .55)
    if roofed:
        for x, z, a, b in ((0, d, w, .08), (0, -d, w, .08), (w, 0, .08, d), (-w, 0, .08, d)): box(m, (x, h + .45, z), (a, .40, b), solid=False, skip='d')
        box(trim, (w * .3, h + 1.2, -d * .2), (1.5, 1.2, 1.3), solid=False); [tanque(-w * .55 + i * 1.5, h + .1, -d * .3 + .4 * (i % 2), 1.1, ['navy', 'black', 'sky_'][i % 3]) for i in range(min(4, int(w / 2.2)))]; prato(-w * .2, h + .3, d * .5, 20); tube('steel', (w * .3, h + 2.4, -d * .2), (w * .3, h + 5.0, -d * .2), .03, 5); [tube('steel', (w * .3 - .5, h + 3.6 + a * .5, -d * .2), (w * .3 + .5, h + 3.6 + a * .5, -d * .2), .012, 4) for a in range(3)]

def muro(axis, q, a, b, holes=(), h=2.3, m='block', glass=True, t=.1):
    """A wall round a yard, with broken bottles along the top for those who climb."""
    wall(axis, q, a, b, holes, h=h, t=t, m=m, foot=None)
    if glass:
        for u in np.arange(a + .1, b, .34):
            if any(s - .05 < u < e + .05 and y1 >= h for s, e, _, y1 in holes): continue
            c = [u, h + .05, q] if axis == 'x' else [q, h + .05, u]; box(['cgreen', 'brass', 'glass'][int(R.integers(3))], c, (.012, R.uniform(.03, .08), .035), R.uniform(0, 180), solid=False)
def portao(x, z, r, w=1.7, h=2.25, m='cblue', open_=0):
    """Two leaves of sheet iron, shut. For one that opens use a door."""
    with at(x, 0, z, r):
        for s in (-1, 1): box(m, (s * w / 2, h / 2 + .04, 0), (w / 2 - .02, h / 2 - .04, .025), solid=False); [box('dark', (s * w / 2, y, .035), (w / 2 - .04, .025, .012), solid=False) for y in (.35, h / 2, h - .3)]; tube('steel', (s * w, 0, 0), (s * w, h + .12, 0), .05, 8)
        solid(0, h / 2, 0, w, h / 2, .06, 'metal')
def poste(x, z, h=7.6, arm=True, r=0, light=None):
    """A pole of concrete with its crossarm; `light` hangs a lamp on it."""
    with at(x, 0, z, r):
        box('concrete', (0, h / 2, 0), (.09, h / 2, .11), solid=False); rod(0, 1.6, 0, .14, 1.6, 'plaster')
        if arm: box('oldwood', (0, h - .35, 0), (.75, .045, .045), solid=False); [tube('white', (a, h - .30, 0), (a, h - .16, 0), .03, 6, True) for a in (-.65, -.25, .25, .65)]
        if light: tube('steel', (0, h - 1.4, .1), (0, h - 1.1, 1.3), .03, 6); box('dark', (0, h - 1.1, 1.42), (.10, .05, .24), solid=False); box(light, (0, h - 1.155, 1.42), (.08, .006, .20), solid=False, skip='u')
def fio(a, b, sag=.5, n=5, r=.011):
    """A cable that hangs."""
    a, b = np.array(a, float), np.array(b, float); P = [a + (b - a) * t - np.array([0, sag * 4 * t * (1 - t), 0]) for t in np.linspace(0, 1, n + 1)]; [tube('dark', p, q, r, 3) for p, q in zip(P[:-1], P[1:])]
def rede(posts, sag=.45, drops=()):
    """Four cables from pole to pole (x, z, height, turn), and one down to every house in `drops`."""
    for (x0, z0, h0, r0), (x1, z1, h1, r1) in zip(posts[:-1], posts[1:]):
        for k in (-.65, -.25, .25, .65): a, b = np.radians(r0), np.radians(r1); fio((x0 + k * np.cos(a), h0 - .16, z0 - k * np.sin(a)), (x1 + k * np.cos(b), h1 - .16, z1 - k * np.sin(b)), sag * R.uniform(.8, 1.2))
    for i, q in drops: x0, z0, h0, r0 = posts[i]; fio((x0, h0 - .5, z0), q, .25, 4)
def rua(x0, x1, z0, z1, axis='x', dash=True):
    """Asphalt between two kerbs, with sand blown against them."""
    c, h = ((x0 + x1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (z1 - z0) / 2); box('street', (c[0], -.03, c[1]), (h[0], .05, h[1]), skip='dnpbf', solid=False); deck(c[0], c[1], h[0], h[1], .02)
    if axis == 'x':
        [box('concrete', (c[0], .06, z), (h[0], .08, .09), solid=False) for z in (z0, z1)]; [box('sand', (c[0] + R.uniform(-.4, .4) * h[0], .022, z), (R.uniform(2, 6), .004, R.uniform(.15, .35)), solid=False) for z in (z0 + .3, z1 - .3) for _ in range(5)]
        if dash: [box('white', (x, .024, c[1]), (1.0, .003, .06), solid=False) for x in np.arange(x0 + 2, x1 - 1, 4.4)]
    else:
        [box('concrete', (x, .06, c[1]), (.09, .08, h[1]), solid=False) for x in (x0, x1)]
        if dash: [box('white', (c[0], .024, z), (.06, .003, 1.0), solid=False) for z in np.arange(z0 + 2, z1 - 1, 4.4)]
def passeio(x0, x1, z0, z1, m='calcada', y=.10):
    """Pavement to walk on, a step above the road."""
    box(m, ((x0 + x1) / 2, y - .05, (z0 + z1) / 2), ((x1 - x0) / 2, .05, (z1 - z0) / 2), skip='d', solid=False); deck((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y)
def carro(model, x, z, r, y=0):
    """Parked, and solid."""
    L, W, H_ = dict(candongueiro=(2.4, .84, .95), jipe=(2.45, .92, .9), camiao=(3.6, 1.2, 1.4)).get(model, (2.3, .85, .8)); prop(model, x, y, z, r); solid(x, y + H_, z, W, H_, L, 'metal', np.radians(r))
def largo_banco(x, z, r):
    """A bench of concrete, as they stand in squares."""
    with at(x, .10, z, r): box('concrete', (0, .42, 0), (.95, .05, .22)); [box('concrete', (s * .7, .19, 0), (.10, .19, .18), solid=False) for s in (-1, 1)]
def mesa(x, z, y=.10, m='cwhite', stools=4, k='cred', r=20.):
    with at(x, y, z, r): venda.round_(0, 0, m); [venda.stool(.62 * np.cos(a), .62 * np.sin(a), k) for a in np.linspace(.3, 6.58, stools + 1)[:-1]]
def longe(rows, night=False):
    """Blocks behind the first row, only for the eye: (x, z, half width, half depth, height, colour)."""
    for x, z, w, d, h, m in rows:
        box(m, (x, h / 2, z), (w, h / 2, d), skip='d', solid=False); s = -1 if z > 0 else 1
        for i in range(int(2 * w / 2.8)):
            for j in range(1, int(h / 3)): box(['window', 'glass', 'glass'][int(R.integers(3))] if night else 'glass', (x - w + 1.5 + i * 2.8, j * 3 + 1.2, z + s * (d + .02)), (.55, .7, .02), solid=False, skip='ud' + ('b' if s > 0 else 'f'))
