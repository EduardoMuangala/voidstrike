"""Small places of business, light enough to stand along a street by the row: a bar, a shop, a workshop, somewhere to live.

Every house is built around its own middle with the front towards +z; `at` puts it where it belongs."""
import numpy as np
import level as K
from level import here, at, box, tube, cone, wall, solid, rod, prop, chair, frame, bulb, table, bench, crate

R = np.random.default_rng(77)
def shell(w, d, h=2.8, m='stucco', foot=None, front=(), back=(), left=(), right=(), floor='floor', top='flat', rise=.9, eave=.0):
    """Four walls, floor and roof. Gaps are (start, end, bottom, top); `left` is the side of +x."""
    k = dict(t=.09, m=m, h=h, foot=foot); box(floor, (0, .02, 0), (w, .02, d), solid=False)
    wall('x', d, -w, w, front, **k); wall('x', -d, -w, w, back, **k); wall('z', w, -d + .1, d - .1, left, **k); wall('z', -w, -d + .1, d - .1, right, **k)
    if top == 'flat': box('concrete', (0, h + .06, 0), (w + .12, .06, d + .12), solid=False); box(m, (0, h + .42, d + .02), (w + .12, .30, .08), solid=False)
    else: [K.gable(m, s * w, d, h, rise) for s in (-1, 1)]; K.roof(top, w, d, h, rise)
    if eave: box('zinc', (0, h - .18, d + eave / 2 + .05), (w * .96, .02, eave / 2), solid=False, tilt=np.array([[1, 0, 0], [0, .985, .174], [0, -.174, .985]])); [tube('oldwood', (s * w * .92, 0, d + eave), (s * w * .92, h - .34, d + eave), .035, 6) for s in (-1, 1)]; [rod(s * w * .92, 1.2, d + eave, .06, 1.2, 'wood') for s in (-1, 1)]
    for g, ax, q in ((front, 'x', d), (back, 'x', -d), (left, 'z', w), (right, 'z', -w)):
        for a, b, y0, y1 in g: y0 < .3 and frame(ax, q, a, b, y1, 'white')

def stool(x, z, m='cred'): tube(m, (x, .43, z), (x, .47, z), .17, 10, True); [tube('dark', (x + .11 * a, 0, z + .11 * b), (x + .07 * a, .43, z + .07 * b), .012, 4) for a in (-1, 1) for b in (-1, 1)]; rod(x, .3, z, .16, .3, 'wood')
def round_(x, z, m='cwhite'): tube(m, (x, .72, z), (x, .75, z), .36, 14, True); tube('steel', (x, 0, z), (x, .72, z), .03, 6); tube('dark', (x, 0, z), (x, .02, z), .22, 10, True); solid(x, .55, z, .30, .20, .30, 'wood')
def bottles(x0, x1, y, z, n):
    for i in range(n): x = x0 + (x1 - x0) * (i + .5) / n + R.uniform(-.03, .03); h = R.uniform(.18, .27); tube(['cgreen', 'brass', 'glass', 'cred', 'cwhite'][int(R.integers(5))], (x, y, z), (x, y + h, z), .036, 6, True); tube('dark', (x, y + h, z), (x, y + h + .07, z), .013, 5)
def goods(x0, x1, y, z, d=.13):
    x = x0
    while x < x1 - .1: s = R.uniform(.05, .15); h = R.uniform(.08, .19); box(['cred', 'cyellow', 'cblue', 'card', 'cgreen', 'cwhite', 'paper', 'crust'][int(R.integers(8))], (x + s, y + h, z), (s, h, d * R.uniform(.6, 1)), R.uniform(-5, 5), solid=False); x += 2 * s + R.uniform(.02, .10)

def bar(w=5., d=3.4, m='sky_', seats=((-3.2, 1.0), (-.6, 1.4), (2.4, 1.0)), foot='white', **k):
    """Counter along the back, a few tables, a radio that is never off. Tables are where `seats` says."""
    shell(w, d, 2.9, m, foot, front=[(-1.1, 1.1, 0, 2.2), (-4.1, -1.9, .95, 2.2), (1.9, 4.1, .95, 2.2)], back=[(w - 1.5, w - .6, 0, 2.05)], eave=1.5, **k)
    c = -w * .16; L = w * .66; box('walnut', (c, .53, -d + 1.55), (L, .53, .26)); box('marble', (c, 1.08, -d + 1.55), (L + .05, .025, .33), solid=False)
    for y in (1.35, 1.75, 2.15): box('walnut', (c, y, -d + .26), (L * .92, .018, .14), solid=False); bottles(c - L * .88, c + L * .88, y + .018, -d + .24, 15)
    box('cwhite', (-w + .55, .92, -d + .5), (.38, .92, .34)); box('steel', (c + L * .5, 1.12, -d + 1.5), (.18, .02, .12), solid=False); prop('radio', c - L * .62, 1.105, -d + 1.5, 200); prop('garrafas', c + L * .1, 1.105, -d + 1.52, 0)
    for x, z in seats: round_(x, z); [stool(x + .62 * np.cos(a), z + .62 * np.sin(a), 'cred' if x < 0 else 'cblue') for a in (.4, 2.5, 4.6)]
    [stool(c - L * .6 + i * L * .4, -d + 2.25, 'cyellow') for i in range(4)]; [bulb(x, 2.2, z) for x, z in ((-w * .5, .6), (w * .5, .6), (c, -d + 1.6))]
def shop(w=3.6, d=3.2, m='terracotta', foot='white', **k):
    """Shelves to the ceiling, a counter with a scale, crates on the pavement."""
    shell(w, d, 2.9, m, foot, front=[(-.75, .75, 0, 2.2), (1.3, 3.0, .95, 2.1)], back=[(-w + .5, -w + 1.4, 0, 2.05)], eave=1.2, **k)
    box('walnut', (.4, .5, -.7), (w * .62, .5, .30)); box('timber', (.4, 1.02, -.7), (w * .64, .02, .34), solid=False); box('steel', (1.5, 1.14, -.7), (.16, .10, .12), solid=False); tube('brass', (1.5, 1.24, -.7), (1.5, 1.27, -.7), .15, 12, True)
    for y in (.35, .85, 1.35, 1.85, 2.3): box('oldwood', (.5, y, -d + .32), (w * .8, .018, .20), solid=False); goods(.5 - w * .78, .5 + w * .78, y + .018, -d + .32)
    solid(.5, 1.2, -d + .32, w * .8, 1.2, .22, 'wood'); [box('oldwood', (-w + .30, y, .6), (.18, .018, 1.5), solid=False) for y in (.5, 1.1, 1.7)]; solid(-w + .3, .9, .6, .2, .9, 1.5, 'wood')
    for i, (y, z) in enumerate(((.52, -.3), (.52, .8), (1.12, .2), (1.12, 1.4), (1.72, .5))): box(['cyellow', 'card', 'cgreen', 'cred', 'canvas'][i], (-w + .3, y + .12, z), (.13, .12, .24), solid=False)
    crate(-1.7, 0, d + .5, (.34, .2, .26), 6, 'planks'); crate(-2.5, 0, d + .52, (.34, .2, .26), -5, 'planks')
    for i in range(9): cone(['cyellow', 'cgreen', 'cred'][i % 3], (-2.75 + (i % 5) * .28 + (.05 if i > 4 else 0), .40, d + .42 + .2 * (i // 5)), (-2.75 + (i % 5) * .28, .52, d + .42 + .2 * (i // 5)), .075, .03, 7)
    [bulb(x, 2.2, z) for x, z in ((0, .8), (1.2, -1.2))]
def workshop(w=4.4, d=3.4, m='dirty'):
    """Open in front, black with oil: a bench, tyres, somebody's engine on the floor."""
    shell(w, d, 3.1, m, None, front=[(-w + .5, w - .5, 0, 2.6)], floor='concrete', back=[(-.9, .9, 1.4, 2.2)])
    box('oldwood', (0, .86, -d + .55), (w * .8, .05, .36)); [box('oldwood', (x, .42, -d + .55), (.06, .42, .30), solid=False) for x in (-w * .72, 0, w * .72)]; box('dark', (-.2, 1.75, -d + .12), (w * .5, .42, .02), solid=False)
    for i in range(9): box('steel', (-w * .4 + i * w * .1, 1.72 + .1 * (i % 3 - 1), -d + .15), (.018, .14, .008), R.uniform(-8, 8), solid=False)
    box('cred', (1.6, 1.02, -d + .5), (.28, .11, .16), solid=False); box('steel', (-1.6, 1.0, -d + .55), (.12, .10, .2), solid=False)
    for x, z, n in ((-w + .55, .6, 4), (-w + .6, 1.5, 3), (w - .55, -.4, 5)):
        for i in range(n): tube('black', (x + R.uniform(-.04, .04), .02 + i * .2, z), (x, .19 + i * .2, z), .31, 12, True)
        rod(x, n * .1, z, .32, n * .1, 'wood')
    box('metal', (1.5, .32, .5), (.34, .24, .22), 25); tube('dark', (1.5, .56, .5), (1.5, .72, .5), .10, 8, True); box('oldwood', (1.5, .05, .5), (.5, .05, .4), 25, solid=False); prop('jerrican', w - .7, 0, -d + 1.3, 60); prop('tambor', w - .6, 0, 1.6, 20); solid(w - .6, .44, 1.6, .3, .44, .3); bulb(0, 2.5, 0)
def home(w=3.2, d=2.6, m='cream', top='zinc', back=True):
    """One room, one bed, everything somebody owns."""
    shell(w, d, 2.5, m, None, front=[(-.5, .5, 0, 2.08), (1.3, 2.3, 1.0, 1.8)], back=[(-w + .5, -w + 1.4, 0, 2.05)] if back else [], left=[(-.5, .5, 1.0, 1.8)], top=top, rise=.8)
    box('oldwood', (w - .65, .22, -d + 1.15), (.55, .22, 1.0)); box('cream', (w - .65, .50, -d + 1.15), (.52, .08, .97), solid=False); box('cushion', (w - .65, .60, -d + .5), (.34, .06, .2), solid=False); table(-.9, -.9, 0, .5, .38); chair(-.9, -.2, 180); chair(-1.7, -.9, 90)
    box('walnut', (-w + .32, .7, 1.2), (.22, .7, .5)); tube('stucco', (-.9, .76, -.95), (-.9, .92, -.95), .06, 9, True); K.picture(.4, 1.6, -d + .12, .26, .34, 0, ['navy', 'brass', 'cream']); bulb(-.4, 1.95, -.3)
def stand(m='cyellow', w=1.3, what='fruta'):
    """A table under a cloth on four poles."""
    K.bancas.append([*(round(float(v), 2) for v in here(0, .8, 0)), what])
    [tube('bark', (sx * w, 0, sz * .7), (sx * w, 2.15 - .12 * sz, sz * .7), .03, 5) for sx in (-1, 1) for sz in (-1, 1)]; box(m, (0, 2.18, 0), (w + .25, .015, .95), solid=False, tilt=np.array([[1, 0, 0], [0, .985, .17], [0, -.17, .985]]))
    box('oldwood', (0, .72, 0), (w, .025, .46)); [box('oldwood', (sx * (w - .1), .35, sz * .38), (.03, .35, .03), solid=False) for sx in (-1, 1) for sz in (-1, 1)]; solid(0, .45, 0, w, .45, .46, 'wood')
    for i in range(16):
        x, z = -w + .15 + (i % 8) * (2 * w - .3) / 7, -.2 + .38 * (i // 8)
        if what == 'fruta': cone(['cyellow', 'cgreen', 'cred', 'crust'][(i // 2) % 4], (x, .745, z), (x, .87, z), .08, .03, 7)
        elif what == 'pano': box(['cred', 'cblue', 'cyellow', 'cushion', 'teal'][i % 5], (x, .79, z), (w / 9, .045, .16), solid=False)
        else: tube(['brass', 'cgreen', 'cwhite'][i % 3], (x, .745, z), (x, .92, z), .045, 7, True)
def spot(turn, x, z, *local):
    """Where points of a house end up on the map."""
    a = np.radians(turn); return [(round(x + u * np.cos(a) + v * np.sin(a), 2), round(z - u * np.sin(a) + v * np.cos(a), 2)) for u, v in local]
