"""Pieces of a neighbourhood of Luanda: low houses with flat roofs and bars before the windows, blocks of flats full of balconies and washing,
walls with a gate in them, poles that carry too many cables, water on the roofs, iron that waits for another floor.

Every house is built around its own middle with the front towards +z; `at` puts it where it belongs. What nobody can enter is one block to bump
into, with windows only on the sides that are seen: `sides` names them, f(ront) b(ack) l(eft, +x) r(ight)."""
import json, os
import numpy as np
import level as K, venda
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, room, frame, bulb, chair

R = np.random.default_rng(91)
Q = np.random.default_rng(204)  # for what came later, so that everything older stays where it was
TURN = dict(f=0, l=90, b=180, r=-90)
def side(w, d, s):
    """The frame of one side of a house: the wall lies at z = 0 of it and looks towards +z."""
    return at(0, 0, d, 0) if s == 'f' else at(0, 0, -d, 180) if s == 'b' else at(w, 0, 0, 90) if s == 'l' else at(-w, 0, 0, -90)
def janela(x, y, w=.55, h=.6, bars=True, fr='white', lit=None):
    """A window that only looks like one: glass in a frame, a sill, and iron before it."""
    box(fr, (x, y, .02), (w + .07, h + .07, .03), solid=False, skip='b'); box(lit or 'glass', (x, y, .035), (w, h, .02), solid=False, skip='b'); box(fr, (x, y, .05), (.018, h, .012), solid=False, skip='bud'); box('concrete', (x, y - h - .10, .08), (w + .12, .03, .09), solid=False)
    u = Q.random()
    if not lit and u < .55:  # a curtain, drawn to one side or half way down
        c = ['cwhite', 'cream', 'pano', 'cushion', 'canvas'][int(Q.integers(5))]
        if u < .35: b = w * Q.uniform(.18, .42); a = 1 if Q.random() < .5 else -1; box(c, (x + a * (w - b), y, .056), (b, h, .002), solid=False, skip='budpn'); u < .15 and box(c, (x - a * (w - b * .7), y, .056), (b * .7, h, .002), solid=False, skip='budpn')
        else: b = h * Q.uniform(.2, .6); box('cwhite', (x, y + h - b, .056), (w, b, .002), solid=False, skip='bunp')
    box('concrete', (x, y + h + .11, .07), (w + .12, .03, .08), solid=False, skip='b')
    if bars:
        n = max(3, int(w * 2 / .16)); [tube('dark', (x - w + (i + .5) * 2 * w / n, y - h, .12), (x - w + (i + .5) * 2 * w / n, y + h, .12), .008, 4) for i in range(n)]; [box('dark', (x, y + s * h * .92, .12), (w, .012, .008), solid=False) for s in (-1, 1)]
def porta(x, m='walnut', w=.46, h=2.08, fr='white'):
    """A door that stays shut."""
    box(fr, (x, h / 2, .015), (w + .08, h / 2 + .04, .03), solid=False, skip='bd'); box(m, (x, h / 2, .035), (w, h / 2, .02), solid=False, skip='bd'); box('concrete', (x, .05, .25), (w + .15, .05, .25), skip='d')
    [box(m, (x + s * w * .46, y, .060), (w * .36, b, .009), solid=False, skip='b') for s in (-1, 1) for y, b in ((h * .21, h * .14), (h * .55, h * .13), (h * .84, h * .09))]
    box('brass', (x + w - .10, 1.02, .062), (.022, .10, .006), solid=False, skip='b'); tube('brass', (x + w - .10, 1.04, .06), (x + w - .10, 1.04, .11), .010, 6); tube('brass', (x + w - .10, 1.04, .105), (x + w - .23, 1.04, .105), .010, 6, True)
    box('dark', (x + w + .20, 1.28, .02), (.03, .05, .015), solid=False, skip='b'); K.knock(x, 1.1, .1)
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
def agua(m, pts, along):
    """One slope of a roof: corners counter-clockwise as seen from the sky; the sheets run down across `along`."""
    p = np.array(pts, float); n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n); a = np.array(along, float); b = np.cross(n, a); k = 1 / K.MAT[m]['per']; K.quad(m, p, n, np.stack([p @ a, p @ b], 1) * k)
def telha(w, d, h, m, rise=None):
    """The roof of the old villas: red tiles on four slopes, broad eaves with a white soffit, a ridge of round tiles."""
    e = .55; W, D = w + e, d + e; r = rise or min(W, D) * .46; y0, y1 = h - .02, h - .02 + r; q = max(0., W - D); z_ = max(0., D - W)
    A, B_, C, E_ = (-W, y0, D), (W, y0, D), (W, y0, -D), (-W, y0, -D); P, S_ = (-q, y1, 0), (q, y1, 0)
    if W >= D: agua('telha', [A, B_, S_, P], (1, 0, 0)); agua('telha', [C, E_, P, S_], (1, 0, 0)); agua('telha', [B_, C, S_, S_], (0, 0, 1)); agua('telha', [E_, A, P, P], (0, 0, 1))
    else: P, S_ = (0, y1, z_), (0, y1, -z_); agua('telha', [A, B_, P, P], (1, 0, 0)); agua('telha', [C, E_, S_, S_], (1, 0, 0)); agua('telha', [B_, C, S_, P], (0, 0, 1)); agua('telha', [E_, A, P, S_], (0, 0, 1))
    box('white', (0, h - .06, 0), (W - .02, .045, D - .02), solid=False); tube('terracotta', (P[0], y1 + .01, P[2]), (S_[0], y1 + .01, S_[2]), .10, 8)
    for c, t in ((A, P), (B_, S_ if W >= D else P), (C, S_), (E_, P if W >= D else S_)): tube('terracotta', c, t, .085, 6)
def chapa(w, d, h, m):
    """A roof of zinc sheets on rafters, falling to the back, held down with blocks and an old tyre."""
    e = .38; up, dn = h + .62, h + .06; f = lambda z: up + (dn - up) * (d + e - z) / (2 * (d + e))
    P = [(-w - e, up, d + e), (w + e, up, d + e), (w + e, dn, -d - e), (-w - e, dn, -d - e)]; agua('zinc', P, (1, 0, 0)); agua('zinc', [tuple(np.array(P[i]) - [0, .03, 0]) for i in (1, 0, 3, 2)], (1, 0, 0))
    for z, a in ((d, 1), (-d, -1)): box(m, (0, (h + f(z)) / 2 - .05, z - a * .06), (w, max(.02, (f(z) - h) / 2 - .02), .06), solid=False)
    for s in (-1, 1):  # the triangle that is left at the sides
        t = np.array([[s * w, h, d], [s * w, h, -d], [s * w, f(-d) - .04, -d], [s * w, f(d) - .04, d]]); t = t if s > 0 else t[::-1]; K.quad(m, t, np.array([s, 0, 0.]), t[:, [2, 1]] / K.MAT[m]['per'])
    [box('oldwood', (x, up - .07, d + e * .5), (.035, .04, e * .5), solid=False) for x in np.arange(-w + .1, w, .9)]
    for i in range(int(w * 1.1) + 2): x, z = Q.uniform(-w, w), Q.uniform(-d, d * .9); box('block', (x, f(z) + .09, z), (.20, .08, .10), Q.uniform(0, 90), solid=False)
    if Q.random() < .6: x, z = Q.uniform(-w * .6, w * .6), Q.uniform(-d * .5, d * .5); [box('black', (x + .27 * np.cos(a), f(z) + .09, z + .27 * np.sin(a)), (.055, .07, .075), -np.degrees(a), solid=False) for a in np.linspace(0, 6.283, 13)[:-1]]
def veneziana(x, y=1.62, w=.55, h=.62, m='cgreen'):
    """A window of the old houses: two shutters of laths thrown open, a frame of plaster round it, the sill."""
    for a, b, c, e in ((0, h + .07, w + .14, .07), (0, -h - .07, w + .14, .07), (w + .07, 0, .07, h), (-w - .07, 0, .07, h)): box('white', (x + a, y + b, .03), (c, e, .035), solid=False, skip='b')
    box('glass', (x, y, .012), (w, h, .012), solid=False, skip='bdupn'); box('white', (x, y, .028), (.025, h, .010), solid=False, skip='bud')
    for s in (-1, 1):
        c = x + s * (w * 1.5 + .16); [box(m, (c + a * (w * .5 - .025), y, .035), (.028, h, .022), solid=False, skip='b') for a in (-1, 1)]; [box(m, (c, y + b * (h - .03), .035), (w * .5, .03, .022), solid=False, skip='b') for b in (-1, 1)]; n = int(h / .055); [box(m, (c, y - h + .07 + i * (2 * h - .14) / n, .030), (w * .5 - .04, .019, .014), solid=False, skip='bnp') for i in range(n + 1)]
def cobogo(x0, x1, y0, y1, m='white', z=.05, s=.24):
    """Blocks with holes in them, that let the air through and keep the sun out."""
    nx, ny = max(1, round((x1 - x0) / s)), max(1, round((y1 - y0) / s)); box('dark', ((x0 + x1) / 2, (y0 + y1) / 2, .008), ((x1 - x0) / 2, (y1 - y0) / 2, .006), solid=False, skip='bdupn')
    [box(m, (x0 + i * (x1 - x0) / nx, (y0 + y1) / 2, z / 2), (.022, (y1 - y0) / 2, z / 2), solid=False, skip='bud') for i in range(nx + 1)]; [box(m, ((x0 + x1) / 2, y0 + i * (y1 - y0) / ny, z / 2), ((x1 - x0) / 2, .022, z / 2), solid=False, skip='bnp') for i in range(ny + 1)]
def vivenda(w, d, h, m, sides, door, lit):
    """The villa of the fifties as it still stands in Maianga: a porch with an arch, shutters, a band of pierced blocks."""
    c = ['cgreen', 'walnut', 'cblue', 'white'][int(Q.integers(4))]; L = lambda: None
    for s in sides:
        q = w if s in 'fb' else d
        with side(w, d, s):
            box('pedra_', (0, .30, .012), (q + .01, .30, .025), solid=False, skip='bd')
            if s == 'f':
                o = 1.25; a, b = max(-q + .05, door - 1.15), min(q - .05, door + 1.15); box('concrete', ((a + b) / 2, .06, o / 2), ((b - a) / 2 + .1, .06, o / 2), solid=False, skip='bd'); K.deck((a + b) / 2, o / 2, (b - a) / 2 + .1, o / 2, .12)
                for x in (a + .1, b - .1): box(m, (x, 1.1, o - .12), (.13, 1.1, .12), skip='d'); box('white', (x, 2.22, o - .12), (.17, .04, .16), solid=False)
                r = (b - a) / 2 - .23; cx = (a + b) / 2; n = 9  # the arch between the two pillars
                for i in range(n): t0 = np.pi * (i + .5) / n; box(m, (cx + (r + .16) * np.cos(t0), 2.24 + (r + .16) * np.sin(t0) * .42, o - .12), (.20, .15, .11), np.degrees(0), solid=False)
                box(m, (cx, 2.24 + r * .42 + .34, o - .12), ((b - a) / 2, .16, .12), solid=False); box('white', (cx, 2.24 + r * .42 + .54, o / 2 + .05), ((b - a) / 2 + .16, .05, o / 2 + .12), solid=False)
                porta(door, 'walnut'); xs = [x for x in (-q + 1.25, (b + q) / 2, (a - q) / 2, q - 1.25) if (x > b + 1.05 or x < a - 1.05) and abs(x) < q - 1.1]; ys = []
                for x in xs:
                    if all(abs(x - y) > 2.3 for y in ys): veneziana(x, m=c); ys.append(x)
                if len(ys) < 2 and q - b > .9: cobogo(b + .2, min(q - .15, b + 1.2), .9, 2.5)
            else:
                for i, x in enumerate(np.arange(-q + 1.4, q - 1.1, 2.6)): veneziana(float(x), m=c, w=.42) if i % 2 == 0 else cobogo(x - .45, x + .45, 1.5, 2.4)
                if q > 2: ar(q - .5, 2.35)
MIX = [.38, .30, .16]  # how many houses are new, old villas under tiles, or under zinc; the rest have a flat roof
def toldo(x, w, y, out=1.1, cs=None):
    """An awning of striped cloth over a shop."""
    cs = cs or [('cred', 'cwhite'), ('cgreen', 'cwhite'), ('cblue', 'cwhite'), ('cyellow', 'cwhite')][int(Q.integers(4))]; n = max(4, int(w * 2 / .34)); a = np.arctan2(.42, out); L = np.hypot(.42, out) / 2; T_ = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    for i in range(n): u = x - w + (i + .5) * 2 * w / n; box(cs[i % 2], (u, y - .21, .10 + out / 2), (w / n, .008, L), solid=False, tilt=T_); box(cs[i % 2], (u, y - .52, .10 + out), (w / n, .10, .006), solid=False)
    [tube('steel', (x + s * w, y - .42, .10 + out), (x + s * w, y - .75, .05), .012, 5) for s in (-1, 1)]
def vidraca(x, y, w, h, lit=None, sun=True):
    """A large window of today: a thin black frame, one sheet of glass beside the other, a white curtain behind."""
    box('dark', (x, y, .02), (w + .05, h + .05, .035), solid=False, skip='b'); box(lit or 'glassy', (x, y, .045), (w, h, .014), solid=False, skip='b'); n = max(1, int(round(w * 2 / 1.1))); [box('dark', (x - w + i * 2 * w / n, y, .066), (.018, h, .010), solid=False, skip='bud') for i in range(1, n)]
    if not lit: b = w * Q.uniform(.12, .3); [box('cwhite', (x + s * (w - c), y, .0605), (c, h, .0015), solid=False, skip='budpn') for s, c in ((-1, b), (1, b * .6))]
    if sun: box('concrete', (x, y + h + .10, .20), (w + .16, .035, .22), solid=False, skip='b')
def ripado(x0, x1, y0, y1, m='timber', z=.0):
    """Upright laths of wood, side by side."""
    n = max(2, int((x1 - x0) / .115)); u = (x1 - x0) / n; box('dark', ((x0 + x1) / 2, (y0 + y1) / 2, z + .012), ((x1 - x0) / 2, (y1 - y0) / 2, .012), solid=False, skip='b'); [box(m, (x0 + (i + .5) * u, (y0 + y1) / 2, z + .042), (u * .33, (y1 - y0) / 2, .022), solid=False, skip='b') for i in range(n)]
def painel(x, y, z, r=0, n=2):
    """Panels that drink the sun."""
    a = .30; T_ = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    with at(x, y, z, r):
        for i in range(n): u = (i - (n - 1) / 2) * 1.06; box('steel', (u, .42, 0), (.51, .018, .82), solid=False, tilt=T_); box('navy', (u, .445, .006), (.48, .012, .79), solid=False, tilt=T_); [box('steel', (u + s * .16, .456, .009), (.004, .006, .79), solid=False, tilt=T_, skip='dnpbf') for s in (-1, 1)]
        [tube('steel', (s * n * .45, 0, -.6), (s * n * .45, .60, -.6), .02, 5) for s in (-1, 1)]
def nova(w, d, h, m, sides, door, lit):
    """The same walls the way houses are built today: a slab that reaches out, wood round the door, panes from the knee to the lintel, stone at the foot."""
    painel(-w * .35, h + .08, d * .15, 0, 3 if w > 4 else 2); L = lambda: 'window' if Q.random() < lit else None
    for s in sides:
        q = w if s in 'fb' else d
        with side(w, d, s):
            box('pedra_', (0, .24, .012), (q + .02, .24, .028), solid=False, skip='bd'); box('white', (0, h - .10, .30), (q + .10, .09, .32), solid=False, skip='b'); box('dark', (0, h - .10, .625), (q + .10, .025, .006), solid=False, skip='b')
            if s == 'f':
                x0, x1 = max(-q + .12, door - .95), min(q - .12, door + 1.55); ripado(x0, x1, .10, h - .22); box('dark', (door, 1.16, .075), (.56, 1.10, .012), solid=False, skip='bd'); box('walnut', (door, 1.13, .092), (.50, 1.05, .016), solid=False, skip='bd'); [box('dark', (door, .45 + i * .42, .110), (.50, .008, .003), solid=False, skip='b') for i in range(4)]
                tube('steel', (door + .36, .62, .16), (door + .36, 1.66, .16), .016, 8, True); [tube('steel', (door + .36, y, .10), (door + .36, y, .16), .010, 5) for y in (.72, 1.56)]; box('concrete', (door, .05, .40), (.85, .05, .40), skip='d'); box('dark', (door + .78, 1.35, .070), (.05, .09, .012), solid=False, skip='b'); K.knock(door, 1.1, .16)
                [(box('dark', (door + u, 2.45, .10), (.045, .09, .05), solid=False), box('lampw' if lit else 'white', (door + u, 2.355, .10), (.032, .006, .035), solid=False, skip='u')) for u in (-.76, .76)]
                for a, b in ((-q + .25, x0 - .25), (x1 + .25, q - .25)):
                    if b - a > .9: vidraca((a + b) / 2, 1.42, min((b - a) / 2, 1.5), .86, L())
                    if b - a > 1.6: box('pedra_', ((a + b) / 2, .20, .36), (min((b - a) / 2, 1.5), .20, .20), solid=True, skip='db'); [cone('leaves', ((a + b) / 2 + u, .38, .36), ((a + b) / 2 + u + .05, .78, .38), .05, .20, 6) for u in np.arange(-min((b - a) / 2, 1.5) + .2, min((b - a) / 2, 1.5), .36)]
            else:
                for i, x in enumerate(np.arange(-q + 1.3, q - 1.0, 2.7)): vidraca(float(x), 1.75 if i % 2 else 1.55, .75, .38 if i % 2 else .62, L())
                if len(np.arange(-q + 1.3, q - 1.0, 2.7)): ar(q - .55, 2.35)
def casa(w, d, m='caiado', h=3.1, foot='dirty', door=0., doorm='walnut', sides='f', cool=True, shut=None, tank=True, dish=True, iron=True, veranda=0., lit=0., look=None):
    """A house on the ground floor that one does not enter. `shut`: a shop with its roller down, so many metres to each side."""
    m = 'creme' if m == 'cream' else m
    box(m, (0, h / 2, 0), (w, h / 2, d), skip='d'); free = look is None and not shut and not veranda; u_ = Q.random() if free else 1.; new = look == 'nova' or free and u_ < MIX[0]; old = look == 'vivenda' or free and not new and u_ < MIX[0] + MIX[1] and w > 2.6 and d > 2.6; zin = look == 'zinco' or look is None and not new and not old and (free and u_ < sum(MIX) or not free and Q.random() < MIX[2] * 1.4)
    if old: telha(w, d, h, m)
    elif zin: chapa(w, d, h, m)
    else: telhado(w, d, h, m, tank, dish, iron)
    lamp_ = lambda: 'window' if R.random() < lit else None
    if new: nova(w, d, h, m, sides, door, lit)
    if old: vivenda(w, d, h, m, sides, door, lit)
    for s in sides:
        q = w if s in 'fb' else d
        with side(w, d, s):
            if new or old: continue
            box(foot, (0, .42, .008), (q + .01, .42, .02), solid=False, skip='bd')
            if s == 'f' and shut: toldo(door, shut + .3, 2.86)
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
def predio(w, d, n, m='caiado', trim='dirty', sides='f', low='persiana', step=3.0, lit=0., wash=.35, f0=3.4, roofed=True, novo=None):
    """A block of flats, `n` floors above the ground floor, with balconies on every other bay."""
    m = 'creme' if m == 'cream' else m
    h = f0 + n * step; box(m, (0, h / 2, 0), (w, h / 2, d), skip='d'); trop = novo == 'trop' or novo is None and Q.random() < .36; novo = not trop and (Q.random() < .5 if novo is None else novo)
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
                    if trop and s in 'fb':  # built for the sun of this place: deep frames of concrete, upright blades, a stair behind pierced blocks
                        if j == k // 2: cobogo(x - u * .40, x + u * .40, y + .15, y + step - .05, trim, .10, .34); continue
                        box(trim, (x, y + .10, .36), (u * .5, .07, .36), solid=False, skip='b'); box(trim, (x - u * .5, y + step / 2, .36), (.07, step / 2, .36), solid=False, skip='b')
                        if (i + j) % 2: [box(trim, (x + a * u * .21, y + step / 2 + .08, .55), (.022, step / 2 - .10, .17), 28, solid=False) for a in (-1.6, -.8, 0, .8, 1.6)]
                        else: box(trim if i % 2 else m, (x, y + .58, .66), (u * .45, .42, .04), solid=False)
                        box(l_ or 'glass', (x, y + 1.62, .03), (u * .42, .92, .02), solid=False, skip='bd'); [box('white', (x + a * u * .14, y + 1.62, .055), (.022, .92, .010), solid=False, skip='bud') for a in (-3, -1, 1, 3)]; box('white', (x, y + 2.0, .055), (u * .42, .018, .010), solid=False, skip='bnp')
                        if Q.random() < .22 and not (i + j) % 2: estendal((x - u * .40, y + 2.1, .50), (x + u * .40, y + 2.1, .50), 4, drop=.7)
                        continue
                    if (j + odd) % 2 == 0 and s in 'fb':
                        box(trim, (x, y + .06, .50), (u * .42, .06, .50), solid=False)
                        if novo:  # a sheet of glass between two rails, wood on the wall behind
                            box('agua_', (x, y + .58, .965), (u * .41, .38, .008), solid=False); box('steel', (x, y + 1.02, .965), (u * .42, .022, .030), solid=False); [box('steel', (x + a * u * .41, y + .57, .965), (.018, .45, .022), solid=False) for a in (-1, 0, 1)]; [box('agua_', (x + a * u * .41, y + .58, .5), (.008, .38, .46), solid=False) for a in (-1, 1)]; vidraca(x - .1, y + 1.22, u * .28, 1.08, l_, False); ripado(x + u * .22, x + u * .40, y + .12, y + 2.5)
                        else:  # iron bars under a rail, as the older houses have them
                            nb = max(5, int(u * .84 / .13)); [box('dark', (x - u * .41 + k_ * u * .82 / nb, y + .56, .965), (.008, .43, .008), solid=False, skip='ud') for k_ in range(nb + 1)]; box('dark', (x, y + 1.0, .965), (u * .42, .022, .022), solid=False); box('dark', (x, y + .20, .965), (u * .42, .012, .012), solid=False); [(box('dark', (x + a * u * .41, y + 1.0, .5), (.018, .02, .47), solid=False), [box('dark', (x + a * u * .41, y + .56, .1 + k_ * .19), (.008, .43, .008), solid=False, skip='ud') for k_ in range(5)]) for a in (-1, 1)]
                            box('white', (x - .1, y + 1.12, .02), (u * .22 + .07, 1.09, .03), solid=False, skip='bd'); box(l_ or 'glass', (x - .1, y + 1.12, .04), (u * .22, 1.02, .02), solid=False, skip='bd'); box('white', (x - .1, y + 1.12, .066), (.025, 1.02, .008), solid=False, skip='bud'); box('white', (x - .1, y + 1.55, .066), (u * .22, .02, .008), solid=False, skip='bnp')
                            if not l_ and Q.random() < .5: b_ = u * Q.uniform(.06, .12); box(['cream', 'cwhite', 'pano'][int(Q.integers(3))], (x - .1 - u * .22 + b_, y + 1.12, .0615), (b_, 1.02, .001), solid=False, skip='budpn')
                        if R.random() < wash: estendal((x - u * .40, y + 1.95, .80), (x + u * .40, y + 1.95, .80), 4, drop=.75)
                        if R.random() < .3: ar(x + u * .3, y + 2.35)
                    else:
                        if novo: vidraca(x, y + 1.5, u * .34, .72, l_); ripado(x - u * .47, x - u * .38, y + .4, y + 2.6)
                        else: janela(x, y + 1.55, .48, .62, False, lit=l_)
                        if R.random() < .45: ar(x, y + .55)
    if novo and 'f' in sides:  # a canopy over the entrance, a painted edge up the corners
        with side(w, d, 'f'): box('dark', (0, 2.95, .75), (1.7, .07, .75), solid=False); box('lampw' if lit else 'white', (0, 2.875, .75), (1.5, .006, .10), solid=False, skip='u'); [tube('steel', (a * 1.6, 0, 1.38), (a * 1.6, 2.9, 1.38), .035, 8) for a in (-1, 1)]; [box('walnut', (a * (w - .22), h / 2 + .3, .03), (.22, h / 2 - .3, .035), solid=False, skip='bd') for a in (-1, 1)]
    if roofed:
        for x, z, a, b in ((0, d, w, .08), (0, -d, w, .08), (w, 0, .08, d), (-w, 0, .08, d)): box(m, (x, h + .45, z), (a, .40, b), solid=False, skip='d')
        box(trim, (w * .3, h + 1.2, -d * .2), (1.5, 1.2, 1.3), solid=False); [tanque(-w * .55 + i * 1.5, h + .1, -d * .3 + .4 * (i % 2), 1.1, ['navy', 'black', 'sky_'][i % 3]) for i in range(min(4, int(w / 2.2)))]; prato(-w * .2, h + .3, d * .5, 20); tube('steel', (w * .3, h + 2.4, -d * .2), (w * .3, h + 5.0, -d * .2), .03, 5); [tube('steel', (w * .3 - .5, h + 3.6 + a * .5, -d * .2), (w * .3 + .5, h + 3.6 + a * .5, -d * .2), .012, 4) for a in range(3)]

def muro(axis, q, a, b, holes=(), h=2.3, m='block', glass=True, t=.1):
    """A wall round a yard, with broken bottles along the top for those who climb."""
    m = 'creme' if m == 'cream' else m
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
    L, W, H_ = dict(candongueiro=(2.4, .84, .95), jipe=(2.45, .92, .9), turismo=(2.0, .82, .72), mota=(.95, .28, .55), mota_gente=(.95, .30, .90), camiao=(3.6, 1.2, 1.4)).get(model, (2.3, .85, .8)); prop(model, x, y, z, r); solid(x, y + H_, z, W, H_, L, 'metal', np.radians(r))
def largo_banco(x, z, r):
    """A bench of concrete, as they stand in squares."""
    with at(x, .10, z, r): box('concrete', (0, .42, 0), (.95, .05, .22)); [box('concrete', (s * .7, .19, 0), (.10, .19, .18), solid=False) for s in (-1, 1)]
def mesa(x, z, y=.10, m='cwhite', stools=4, k='cred', r=20.):
    with at(x, y, z, r): venda.round_(0, 0, m); [venda.stool(.62 * np.cos(a), .62 * np.sin(a), k) for a in np.linspace(.3, 6.58, stools + 1)[:-1]]
def longe(rows, night=False):
    """Blocks behind the first row, only for the eye: (x, z, half width, half depth, height, colour). The game draws them, see src/ops/cidade.ts."""
    for i, (x, z, w, d, h, m) in enumerate(rows): K.torre_(x, z, w, d, h * [1.25, 1.1, 1.45][i % 3], [0, 1, 2, 4, 0, 1, 2][i % 7], m)

def real(name):
    """The town around it along its real streets, as cidade_real.py has read them from OpenStreetMap (© OpenStreetMap contributors, ODbL)."""
    for x, z, w, d, a, h, kind, *c in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cidades', name + '.json'))): K.torres.append([x, -.3, z, w, d, h, a, int(kind), *c])
def ponto_motas(x, z, r, n=3):
    """Where the lads wait with their motorcycles: one of them in the saddle."""
    for i in range(n): carro('mota_gente' if i == 1 else 'mota', x + i * 1.25, z, r + Q.uniform(-9, 9))

def avenida(rows):
    """Houses on both sides of a road that goes on where nobody walks any more: (x, z, half width, half depth, height, colour)."""
    for i, (x, z, w, d, h, m) in enumerate(rows): K.torre_(x, z, w, d, h if h < 7 else h * 1.3, 3 if h < 7 else [1, 2, 4, 0, 1, 3][i % 6], m)

def lar(w, d, m='caiado', h=3.1, door=-1.0, back=False, lit=True, big=False, luz='led'):
    """A house of today that one can walk into: a door that opens, a sitting room, a kitchen, a bedroom. The front looks towards +z."""
    m = 'creme' if m == 'cream' else m
    a0, a1 = door - .5, door + .5; xs = [(a, b) for a, b in ((-w + .45, a0 - .5), (a1 + .5, w - .45)) if b - a > .9]
    k = dict(t=.09, m=m, h=h, foot=None); hs = [(a, b, .75, 2.35) for a, b in xs]; bk = [(w - 1.6, w - .7, 0, 2.05)] if back else [(-w + .8, -w + 2.4, 1.0, 2.1)]
    box('parquet', (0, .02, 0), (w, .02, d), solid=False); deck(0, 0, w, d, .04); wall('x', d, -w, w, [(a0, a1, 0, 2.1), *hs], **k); wall('x', -d, -w, w, bk, **k); [wall('z', s * w, -d + .1, d - .1, [], **k) for s in (-1, 1)]
    box('white', (0, h + .06, .25), (w + .14, .08, d + .40), solid=False); box('dark', (0, h + .06, d + .655), (w + .14, .025, .006), solid=False, skip='b'); [box(m, (x, h + .34, z), (p, .20, q), solid=False, skip='d') for x, z, p, q in ((0, d + .02, w + .1, .06), (0, -d - .02, w + .1, .06), (w + .02, 0, .06, d), (-w - .02, 0, .06, d))]; painel(-w * .3, h + .14, 0, 0, 3)
    [K.window('x', d, a, b, .75, 2.35, 1, 'dark', 'concrete', False) for a, b in xs]; frame('x', d, a0, a1, 2.1, 'dark'); leaf(a0, d, 0, 1.0, 2.05, 'moderna', 1)
    if back: frame('x', -d, w - 1.6, w - .7, 2.05, 'dark'); leaf(w - 1.6, -d, 0, .9, 2.02, 'branca', -1)
    else: K.window('x', -d, -w + .8, -w + 2.4, 1.0, 2.1, -1, 'dark', 'concrete', False)
    with at(0, 0, d + .09, 0):  # the face it shows to the street
        for a, b in ((max(-w + .02, a0 - .42), a0 - .08), (a1 + .08, min(w - .02, a1 + .42))): ripado(a, b, .12, h - .1)
        [box('pedra_', ((a + b) / 2, .30, .012), ((b - a) / 2 + .35, .30, .03), solid=False, skip='bd') for a, b in xs]; box('concrete', (door, .02, .45), (.95, .03, .45), solid=False, skip='d'); box('dark', (a1 + .25, 2.45, .10), (.045, .09, .05), solid=False); box('lampw' if lit else 'white', (a1 + .25, 2.355, .10), (.032, .006, .035), solid=False, skip='u')
    # white plaster inside, whatever the colour towards the street; lamps, pictures, curtains
    for c, g, sk in (((0, h / 2, -d + .102), (w - .1, h / 2, .010), 'bdupn'), ((-w + .102, h / 2, 0), (.010, h / 2, d - .1), 'dubnf'), ((w - .102, h / 2, 0), (.010, h / 2, d - .1), 'dubpf')):
        if c[2] < 0:
            for a, b, y0, y1 in ([(-w + .1, w - 1.6, 0, h), (w - .7, w - .1, 0, h), (w - 1.6, w - .7, 2.1, h)] if back else [(-w + .1, -w + .8, 0, h), (-w + 2.4, w - .1, 0, h), (-w + .8, -w + 2.4, 0, 1.0), (-w + .8, -w + 2.4, 2.1, h)]): box('white', ((a + b) / 2, (y0 + y1) / 2, c[2]), ((b - a) / 2, (y1 - y0) / 2, .010), solid=False, skip='bdupn')
        else: box('white', c, g, solid=False, skip=sk)
    box('white', (0, h - .025, 0), (w - .1, .012, d - .1), solid=False, skip='ubfnp')
    for a, b in xs: [box('cream', (x_, 1.28, d - .17), (.16, 1.12, .035), 6, solid=False) for x_ in (a - .06, b + .06)]; tube('dark', (a - .3, 2.44, d - .17), (b + .3, 2.44, d - .17), .014, 6)
    for i, c_ in enumerate(('cred', 'cyellow', 'teal')): y_, z_ = 1.62, d * .42 + (i - 1) * .55; u_ = (1 if door < 0 else -1) * (w - .125); box('dark', (u_, y_, z_), (.014, .24, .19), solid=False); box(c_, (u_ - np.sign(u_) * .016, y_, z_), (.003, .21, .16), solid=False); box('cream', (u_ - np.sign(u_) * .020, y_ + .02, z_), (.002, .09, .07), 0, solid=False)
    # inside: the sitting room in front, kitchen and bed behind a half wall
    side_ = 1 if door < 0 else -1; z1 = d * .02
    wall('x', -d * .12, -w + .1 if side_ > 0 else -w * .1, w * .1 if side_ > 0 else w - .1, [], t=.05, m='white', h=h, foot=None)
    sx = side_ * (w - .62)
    box('cushion', (sx, .22, d * .42), (.42, .20, .95)); box('cushion', (sx + side_ * .36, .56, d * .42), (.10, .28, .95), solid=False); [box(['pano', 'cream', 'cyellow'][i], (sx + side_ * .20, .54, d * .42 + (i - 1) * .58), (.07, .15, .17), 8 * (i - 1), solid=False) for i in range(3)]; [box('cushion', (sx, .40, d * .42 + s * 1.0), (.42, .14, .08), solid=False) for s in (-1, 1)]
    box('rug', (sx - side_ * 1.25, .046, d * .42), (.75, .005, 1.05), solid=False); box('walnut', (sx - side_ * 1.15, .32, d * .42), (.28, .022, .5), solid=False); [tube('dark', (sx - side_ * 1.15 + a * .22, .04, d * .42 + b * .42), (sx - side_ * 1.15 + a * .22, .30, d * .42 + b * .42), .012, 4) for a in (-1, 1) for b in (-1, 1)]; solid(sx - side_ * 1.15, .2, d * .42, .26, .16, .48, 'wood'); tube('brass', (sx - side_ * 1.15, .345, d * .42), (sx - side_ * 1.15, .40, d * .42), .10, 12, True); [tube(['cyellow', 'cred', 'cgreen'][i], (sx - side_ * 1.15 + .05 * np.cos(i * 2.1), .40, d * .42 + .05 * np.sin(i * 2.1)), (sx - side_ * 1.15 + .05 * np.cos(i * 2.1), .46, d * .42 + .05 * np.sin(i * 2.1)), .033, 7, True) for i in range(3)]
    tx = -side_ * (w - .12); tz = d * .46 if abs(tx - door) > 1.2 or True else 0  # the television on the wall across from it
    box('walnut', (tx + side_ * .16, .28, tz), (.18, .16, .70)); box('dark', (tx + side_ * .02, 1.25, tz), (.02, .36, .62), solid=False); box('screen', (tx + side_ * .045, 1.25, tz), (.004, .335, .595), solid=False); box('dark', (tx + side_ * .16, .47, tz), (.05, .03, .30), solid=False)
    # kitchen: a counter with a sink, cupboards over it, the fridge
    kx = side_ * w * .46; kz = -d + .40; box('white', (kx, .44, kz), (w * .40, .44, .30)); box('marble', (kx, .90, kz), (w * .41, .022, .33), solid=False); box('steel', (kx - w * .15, .925, kz), (.24, .006, .17), solid=False); tube('steel', (kx - w * .15, .92, kz - .22), (kx - w * .15, 1.16, kz - .22), .012, 6); tube('steel', (kx - w * .15, 1.16, kz - .22), (kx - w * .15, 1.14, kz - .06), .012, 6)
    if not back: box('walnut', (kx, 1.82, -d + .26), (w * .40, .32, .17), solid=False); box('neona' if lit else 'white', (kx, 1.49, -d + .30), (w * .38, .004, .010), solid=False, skip='u')
    [box('dark', (kx + (i - 1.5) * w * .2, .62, kz + .305), (.09, .006, .006), solid=False) for i in range(4)]; box('steel', (side_ * (w - .42), .90, -d * .34), (.30, .88, .32)); box('dark', (side_ * (w - .74), .95, -d * .34 + .2), (.012, .5, .012), solid=False)
    # the bed, a cloth of samakaka colours over it
    bx = -side_ * (w - 1.0); bz = -d + 1.15; box('walnut', (bx, .20, bz), (.78, .16, 1.0)); box('cream', (bx, .44, bz), (.75, .09, .97), solid=False); box('cred', (bx, .537, bz + .35), (.76, .012, .5), solid=False); [box(['black', 'cyellow', 'cwhite'][i % 3], (bx, .551, bz + .0 + i * .12), (.76, .003, .022), solid=False) for i in range(7)]; [box('cwhite', (bx + s * .36, .58, bz - .72), (.28, .06, .17), solid=False) for s in (-1, 1)]; box('walnut', (bx, .55, -d + .13), (.82, .42, .04), solid=False)
    K.picture(bx, 1.75, -d + .12, .34, .26, 0, ['cred', 'cyellow', 'black']); K.pot(-side_ * (w - .45), d - .5, .8); [box(luz if lit else 'white', (x, h - .06, z), (.30, .020, .30), solid=False, skip='u') for x, z in ((w * .45, d * .45), (-w * .45, d * .45), (kx, -d * .5), (bx, -d * .5))]

def fundos(w, d, h=3.1):
    """The back of an open house, against somebody else's yard: a small window and the box that hums."""
    with side(w, d, 'f'): ar(-w + .9, 2.4)
def varandim(w, d, h, out):
    """A verandah of today along the whole front: white columns, a slab of laths, boards underfoot, lamps in the ceiling."""
    with side(w, d, 'f'):
        box('planks', (0, .03, out / 2), (w, .03, out / 2), solid=False); K.deck(0, out / 2, w, out / 2, .06); box('white', (0, h - .05, out / 2 + .1), (w + .1, .07, out / 2 + .1), solid=False); [box('timber', (0, h - .15, .2 + i * .24), (w, .035, .03), solid=False, skip='u') for i in range(int(out / .24))]
        for x in np.linspace(-w + .15, w - .15, 7): box('white', (x, (h - .1) / 2, out - .12), (.09, (h - .1) / 2, .09), solid=False); rod(x, 1.3, out - .12, .10, 1.3, 'plaster')
        [box('lampw', (x, h - .19, out * .55), (.10, .006, .10), solid=False, skip='u') for x in np.linspace(-w + 2, w - 2, 5)]
def luminaria(x, y, z, r=0, h=4.6):
    """The head of a street lamp of today: two flat arms with a line of light, and a panel over them that keeps the day for the night."""
    with at(x, y, z, r):
        a = .32; T_ = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); tube('steel', (0, h - .1, 0), (0, h + .75, 0), .045, 8); box('navy', (0, h + .84, 0), (.42, .015, .30), solid=False, tilt=T_); box('steel', (0, h + .82, 0), (.44, .010, .32), solid=False, tilt=T_)
        for s in (-1, 1): box('dark', (s * .62, h, 0), (.60, .028, .085), solid=False); box('white', (s * .78, h - .031, 0), (.38, .005, .055), solid=False, skip='u')
def guarda_sol(x, z, m='cred', y=0.):
    """A big umbrella as the money agents and the women with phone credit have them, a stool and a small table under it."""
    m2 = 'cwhite' if m != 'cwhite' else 'cblue'; tube('white', (x, y, z), (x, y + 2.45, z), .024, 7); tube('concrete', (x, y, z), (x, y + .10, z), .24, 10, True); n = 8
    for i in range(n):
        t0, t1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n; top = np.array([x, y + 2.42, z]); a, b = (np.array([x + 1.25 * np.cos(t), y + 2.02, z + 1.25 * np.sin(t)]) for t in (t0, t1)); c = [m, m2][i % 2]; nn = np.cross(b - top, a - top); nn /= np.linalg.norm(nn); K.quad(c, np.array([top, b, a, top]), nn, np.zeros((4, 2))); K.quad(c, np.array([top, a, b, top]), -nn, np.zeros((4, 2)))
    venda.stool(x + .6, z + .1, 'cblue'); box('white', (x - .25, y + .70, z + .25), (.36, .02, .26), solid=False); [tube('dark', (x - .25 + a * .3, y, z + .25 + b * .2), (x - .25 + a * .3, y + .7, z + .25 + b * .2), .012, 4) for a in (-1, 1) for b in (-1, 1)]; solid(x - .25, y + .4, z + .25, .34, .38, .24, 'wood')
def quiosque(m='cyellow'):
    """A kiosk of today: a black box with wood on it, a hatch, a counter, a lit edge."""
    w, d, h = 1.5, 1.1, 2.5; box('dark', (0, h / 2, -d + .05), (w, h / 2, .05)); [box('dark', (s * w, h / 2, 0), (.05, h / 2, d)) for s in (-1, 1)]; box('dark', (0, .52, d), (w, .52, .06)); box('dark', (0, h + .06, .18), (w + .18, .07, d + .32), solid=False); box(m, (0, h + .06, d + .505), (w + .18, .075, .006), solid=False, skip='b'); box('white', (0, h - .015, d + .36), (w, .006, .04), solid=False, skip='u')
    ripado(-w + .02, w - .02, .06, .98, 'timber', d + .05); box('walnut', (0, 1.07, d + .10), (w + .06, .03, .28), solid=False); [box('oldwood', (0, y, -d + .24), (w * .9, .016, .13), solid=False) for y in (1.25, 1.65, 2.05)]; [venda.bottles(-w * .85, w * .85, y + .016, -d + .22, 11) for y in (1.25, 1.65)]; venda.goods(-w * .85, w * .85, 2.066, -d + .22, .10); box('steel', (.7, 1.24, .4), (.24, .16, .20), solid=False); box('floor', (0, .02, 0), (w, .02, d), solid=False)
    solid(0, 1.25, 0, w, 1.25, d, 'wood')
