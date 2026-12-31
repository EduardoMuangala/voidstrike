"""Torre Horizonte: an office tower of twelve levels on the Marginal, open from the street to the roof.

The frame is the one the tower stands in: +z looks at the avenue and the water, +x goes west along the front, y = 0 is the pavement. The skin of
glass is drawn by the game from outside only, so that from inside the bay is seen through it. What can be entered: the street, the 5th, the 10th
and the 11th floor and the roof (the 12th), and the stairs from the bottom to the 11th. All other doors on the stairs stay shut."""
import numpy as np
import level as K, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, frame, chair, table, seat, bookcase, picture, lamp

W, D = 11.6, 6.2
F0, FH = 5.2, 3.4
Y = lambda n: 0. if n == 0 else F0 + FH * (n - 1)
ROOF = Y(12)
# the street, the landing half way to the first floor, and floors 1 to 12
BASES = [0., 2.6] + [round(Y(n), 2) for n in range(1, 13)]
SX0, SX1, SM = -11.45, -8.72, -10.09   # the stairs: outer wall, inner wall, and the wall in the middle

def digit(n, x, y, z, s=.16, m='dark', back=True):
    """The number of a floor, out of bars, on a wall that looks towards -z (or +z)."""
    seg = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'}; k = -1 if back else 1
    for i, c in enumerate(str(n)):
        o = (i - (len(str(n)) - 1) / 2) * s * 1.7
        for q, (u, v, h) in dict(a=(0, 1, 1), g=(0, 0, 1), d=(0, -1, 1), b=(.5, .5, 0), c=(.5, -.5, 0), f=(-.5, .5, 0), e=(-.5, -.5, 0)).items():
            if q in seg[int(c)]: box(m, (x + k * (o + u * s), y + v * s, z), (s * .5 if h else s * .11, s * .11 if h else s * .5, .012), solid=False)
def flights(b, rise, sx=1, last=False):
    """Two half flights from height b to b + 2 * rise: up along one side to the back wall, and back along the other. sx = -1 mirrors it."""
    n = 8 if rise > 1.5 else 6; L = 2.8; st = L / n; X = lambda x: sx * x
    for i in range(n):
        h = rise * (i + 1) / n
        box('degrau_', (X((SX0 + SM) / 2 - .02), b + h - .11, -1.9 - (i + .5) * st), (.64, .11, st / 2 + .02), solid=False); box('dark', (X((SX0 + SM) / 2 - .02), b + h + .002, -1.9 - i * st - .03), (.64, .004, .025), solid=False)
        box('degrau_', (X((SM + SX1) / 2 + .02), b + rise + h - .11, -4.7 + (i + .5) * st), (.62, .11, st / 2 + .02), solid=False); box('dark', (X((SM + SX1) / 2 + .02), b + rise + h + .002, -4.7 + i * st + .03), (.62, .004, .025), solid=False)
    deck(X((SX0 + SM) / 2 - .02), -3.3, 1.42, .68, b, b + rise, 90); deck(X((SM + SX1) / 2 + .02), -3.3, 1.42, .68, b + rise, b + 2 * rise, -90)
    box('degrau_', (X((SX0 + SX1) / 2), b + rise - .09, -5.42), (1.37, .09, .73), solid=False); solid(X((SX0 + SX1) / 2), b + rise - .1, -5.75, 1.37, .08, .35, 'degrau_'); deck(X((SX0 + SX1) / 2), -5.42, 1.37, .74, b + rise)
    box('luz_', (X((SX0 + SX1) / 2), b + rise + 2.12, -6.045), (1.05, .10, .05), solid=False)
    box('escada_', (X(SM), b + rise, -3.3), (.05, rise, 1.4), skip='ud')
    for s, a, c in ((-1, b, b + rise), (1, b + 2 * rise, b + rise)): tube('steel', (X(SM + s * .11), a + .95, -1.95), (X(SM + s * .11), c + .95, -4.65), .022, 6)
def landing(b, n, door=None, sx=1, floor=True):
    """The strip before a door: its floor, the wall towards the house with the door in it, a lamp and the number of the floor."""
    X = lambda x: sx * x; c = X((SX0 + SX1) / 2)
    if floor: box('degrau_', (c, b - .08, -1.24), (1.37, .08, .67), solid=False, skip=''); solid(c, b - .09, -1.05, 1.37, .07, .4, 'degrau_')
    deck(c, -1.24, 1.37, .68, b)
    box('luz_', (c, b + 2.36, -.655), (1.1, .10, .05), solid=False)
    if n: digit(n, X(-10.7), b + 1.62, -.625)
    if door is None and n: box('cgrey', (X(SX1 - .06), b + 1.03, -1.24), (.03, 1.02, .48), solid=False); box('steel', (X(SX1 - .10), b + 1.0, -.86), (.02, .02, .06), solid=False)
def shaft(top, sx=1, sealed=False):
    """The walls of a staircase from the street to `top`."""
    X = lambda x: sx * x
def stairs():
    for b, h, hole in [(0., 5.2, True)] + [(Y(n), FH, n in (5, 10, 11)) for n in range(1, 12)]:
        for ax, q, a, e, holes, m in (('z', SX1, -6.1, -.55, [(-1.76, -.74, b, b + 2.1)] if hole else [], 'escada_'), ('x', -.55, SX0, SX1 + .09, [], 'escada_'), ('z', SX0 - .06, -6.1, -.55, [], 'escada_'), ('x', -6.16, SX0, SX1, [], 'escada_')):
            wall(ax, q, a, e, holes, t=.07, m=m, h=b + h, foot=None, base=b)
    box('concrete', (-10.09, -.0, -3.4), (1.37, .02, 2.8), solid=False); landing(0., 0, True, floor=False)
    box('escada_', (-9.4, .65, -1.98), (.64, .65, .06)); box('cgrey', (-9.4, .62, -1.91), (.40, .55, .012), solid=False)  # what lies under the first flight is a cupboard
    flights(0., 1.3); landing(2.6, 0); flights(2.6, 1.3)
    for n in range(1, 11): landing(Y(n), n, True if n in (5, 10) else None); flights(Y(n), 1.7)
    landing(Y(11), 11, True); box('escada_', (-10.77, Y(11) + 1.2, -1.95), (.68, 1.5, .05)); box('concrete', (-10.09, Y(12) - .16, -3.4), (1.45, .05, 2.8), solid=False)
    [box('cyellow' if i % 2 else 'dark', (-10.77, Y(11) + .5 + i * .22, -1.895), (.66, .11, .006), solid=False) for i in range(6)]  # they are at work on the way to the roof
def lift(dark=False):
    """The wall with the lift in it, seen from the hall."""
    wall('x', -4.25, SX1 + .07, -6.2, [], t=.07, m='marble' if not dark else 'concrete', h=2.95, foot=None); wall('z', -6.2, -6.1, -4.18, [], t=.07, m='plaster', h=2.95, foot=None)
    for s in (-1, 1): box('steel', (-7.45 + s * .36, 1.08, -4.165), (.35, 1.06, .012), solid=False)
    box('dark', (-7.45, 1.08, -4.158), (.008, 1.06, .012), solid=False)
    for x, y, w, h in ((-8.23, 1.12, .06, 1.12), (-6.67, 1.12, .06, 1.12), (-7.45, 2.2, .84, .06)): box('brass' if not dark else 'steel', (x, y, -4.15), (w, h, .03), solid=False)
    box('dark', (-6.42, 1.15, -4.17), (.05, .12, .012), solid=False); box('screen' if not dark else 'dark', (-7.45, 2.42, -4.165), (.16, .07, .014), solid=False)
def shell(b, low=.35, front=True):
    """The thin frame of the skin, seen from inside, and what keeps people in."""
    h = 2.95
    for s in (-1, 1):
        for i in range(13):
            x = -W + .1 + i * (2 * W - .2) / 12
            if s < 0 and (x < -6.1): continue
            box('steel', (x, h / 2, s * (D - .1)), (.03, h / 2, .05), solid=False)
        a = -6.2 if s < 0 else -W
        box('dark', ((a + W) / 2, low / 2, s * (D - .1)), ((W - a) / 2, low / 2, .05), solid=False); solid((a + W) / 2, 1.5, s * (D - .08), (W - a) / 2, 1.5, .08, 'glass')
        z0, z1 = (-.5, D) if s < 0 else (-D, D)
        for i in range(7):
            z = -D + .1 + i * (2 * D - .2) / 6
            if s < 0 and z < -.5: continue
            box('steel', (s * (W - .1), h / 2, z), (.05, h / 2, .03), solid=False)
        box('dark', (s * (W - .1), low / 2, (z0 + z1) / 2), (.05, low / 2, (z1 - z0) / 2), solid=False); solid(s * (W - .08), 1.5, (z0 + z1) / 2, .08, 1.5, (z1 - z0) / 2, 'glass')
def desk(x, z, r, screen=True):
    """The desk of every office, but lacquered: nothing rusts in this house."""
    was = K.box; K.box = lambda m, *a, **k: was('laca_' if m == 'metal' else m, *a, **k)
    try: K.desk(x, z, r, screen)
    finally: K.box = was
def slab(m, b, holes=(), top=None):
    """The floor at height b without the stairs, and the ceiling over it."""
    with at(0, b, 0):
        for x0, x1, z0, z1 in ((SX1, W, -D, D), (-W, SX1, -.55, D)) if not holes else holes:
            c = ((x0 + x1) / 2, (z0 + z1) / 2); s = ((x1 - x0) / 2, (z1 - z0) / 2); box(m, (c[0], -.08, c[1]), (s[0], .08, s[1])); deck(*c, *s, 0)
            if top: box(top, (c[0], 3.0, c[1]), (s[0], .05, s[1]), skip='unpbf')
def lights(pts, w=.75): [box('luz_', (x, 2.945, z), (w, .008, .22), solid=False, skip='u') for x, z in pts]
def monitor(x, y, z, r=0, w=.27, m='screen'): a = np.radians(r); box('dark', (x, y, z), (w, w * .62, .02), r, solid=False); box(m, (x + np.sin(a) * .022, y, z + np.cos(a) * .022), (w - .02, w * .62 - .02, .004), r, solid=False)
def plant(x, z, s=1.): cone('white', (x, 0, z), (x, .5 * s, z), .17 * s, .24 * s, 10); solid(x, .4, z, .22, .4, .22, 'wood'); [cone('leaves', (x + .05 * np.cos(i * 2.1) * s, (.45 + i * .16) * s, z + .05 * np.sin(i * 2.1) * s), (x + .42 * np.cos(i * 2.1) * s, (1.05 + i * .22) * s, z + .42 * np.sin(i * 2.1) * s), .10 * s, .01, 5) for i in range(6)]

def atrio():
    """The hall on the street: who comes in, where he shows himself, and the rooms of those who clean and guard."""
    H = F0
    with at(0, 0, 0):
        box('marble', (0, .01, 0), (W - .05, .03, D - .05), skip='dnpbf', solid=False); deck(1.44, 0, 10.1, D, .04); deck(-10.1, 2.8, 1.45, 3.4, .04)
        # the ceiling, open over the stairs
        for x0, x1, z0, z1 in ((SX1, W, -D, D), (-W, SX1, -.55, D)): box('caiado', ((x0 + x1) / 2, H - .1, (z0 + z1) / 2), ((x1 - x0) / 2, .04, (z1 - z0) / 2), skip='unpbf', solid=False)
        # the front: piers of marble with glass between them, and the way in
        for s in (-1, 1):
            for x in (1.75, 4.98, 8.2, 11.42): box('marble', (s * x, H / 2, D - .12), (.18, H / 2, .22))
            for a, e in ((1.93, 4.8), (5.16, 8.02), (8.38, 11.24)): a, e = sorted((s * a, s * e)); K.window('x', D - .1, a, e, .55, 4.5, 1, 'steel', 'marble', False); box('marble', ((a + e) / 2, .27, D - .1), ((e - a) / 2, .27, .14)); box('steel', ((a + e) / 2, 3.1, D - .1), ((e - a) / 2, .03, .04), solid=False)
        box('marble', (0, 4.85, D - .12), (W, .36, .2)); box('steel', (0, 2.75, D - .1), (1.6, .05, .06)); K.window('x', D - .1, -1.57, 1.57, 2.8, 4.5, 1, 'steel', 'steel', False)
        leaf(SX1, -.74, 90, 1.02, 2.05, 'moderna', 1, name='escada0')
        leaf(-1.57, D - .1, 0, 1.55, 2.68, 'vidro', 1, name='entrada_e', open_=True); leaf(1.57, D - .1, 180, 1.55, 2.68, 'vidro', -1, name='entrada_d', open_=True)
        box('dark', (0, 3.15, D + 1.1), (2.6, .09, 1.2)); [tube('steel', (s * 2.4, 3.2, D + 2.1), (s * 2.4, 4.6, D + .1), .03, 6) for s in (-1, 1)]; [box('lampw', (x, 3.055, D + 1.1), (.16, .006, .16), solid=False) for x in (-1.6, 0, 1.6)]
        box('carpet_', (0, .046, D - 1.5), (1.3, .006, 1.1), solid=False)
        # sides and back
        wall('z', W - .1, -D + .1, D - .3, [], t=.1, m='marble', h=H, foot=None); wall('z', -W + .1, -.5, D - .3, [], t=.1, m='marble', h=H, foot=None)
        wall('x', -D + .1, -6.2, W - .1, [(3.45, 4.55, 0, 2.2)], t=.1, m='caiado', h=H, foot='dark'); wall('x', -D + .1, SX1, -6.2, [], t=.1, m='caiado', h=H, foot=None)
        # the line that nobody crosses without having shown himself: glass, three lanes of steel
        for a, e in ((-8.65, -5.35), (-.55, 2.55)): box('steel', ((a + e) / 2, 2.12, .15), ((e - a) / 2, .03, .03), solid=False); [tube('steel', (x, .04, .15), (x, 2.12, .15), .025, 6) for x in np.linspace(a, e, 4)]; solid((a + e) / 2, 1.1, .15, (e - a) / 2, 1.1, .05, 'glass'); box('dark', ((a + e) / 2, .12, .15), ((e - a) / 2, .10, .03), solid=False); box('steel', ((a + e) / 2, 1.0, .15), ((e - a) / 2, .02, .02), solid=False)
        for x in (-5.2, -3.9, -2.6, -1.3): box('steel', (x + .3 - .15, .52, .15), (.14, .50, .62)); box('dark', (x + .15, 1.03, .15), (.15, .015, .63), solid=False); box('neona' if x > -2 else 'glow', (x + .15, 1.047, .55), (.05, .004, .05), solid=False)
        # reception
        for i in range(9): a = np.radians(-60 + i * 15); box('walnut', (6.4 + 2.5 * np.sin(a), .54, 1.1 + 1.65 * np.cos(a)), (.36, .54, .08), np.degrees(a) * .8); box('marble', (6.4 + 2.45 * np.sin(a), 1.10, 1.1 + 1.60 * np.cos(a)), (.38, .025, .24), np.degrees(a) * .8, solid=False)
        [monitor(x, .98, 2.25, 180) for x in (5.6, 7.2)]; chair(5.6, 1.5, 0); chair(7.3, 1.5, 0); box('brass', (6.4, 2.9, .27), (1.9, .03, .03), solid=False)
        wall('x', .2, 2.55, W - .1, [], t=.08, m='walnut', h=H, foot=None); [box('timber', (2.9 + i * .62, 2.6, .30), (.05, 2.5, .03), solid=False) for i in range(14)]
        # where people wait
        seat(-10.2, 3.2, 90, 'navy', 1.05); seat(-7.4, 3.2, -90, 'navy', 1.05); table(-8.8, 3.2, 0, .5, .5, .42); seat(-8.8, 5.2, 180, 'navy', 1.05); plant(-10.9, 5.4, 1.5); plant(-6.9, 5.4, 1.2); plant(2.6, 5.3, 1.5); plant(10.8, 5.3, 1.5); plant(-10.9, .1, 1.2)
        picture(-11.38, 2.5, 2.8, 1.1, .8, 90, ['cgreen', 'cyellow', 'cred', 'navy']); box('dark', (3.6, 1.3, .32), (.55, .9, .03), solid=False); box('paper', (3.6, 1.3, .355), (.50, .85, .006), solid=False)
        # behind the line: the lift, the room of those who watch, the door to the stairs
        lift(); wall('x', -4.25, SX1 + .07, -6.2, [], t=.07, m='marble', h=H, foot=None, base=2.95); wall('z', -6.2, -6.1, -4.18, [], t=.07, m='caiado', h=H, foot=None, base=2.95)
        wall('x', -4.25, -6.2, 2.55, [(-2.0, -1.05, 0, 2.1)], t=.07, m='marble', h=H, foot=None); frame('x', -4.25, -2.0, -1.05, 2.1, 'dark'); leaf(-2.0, -4.25, 0, .95, 2.05, 'moderna', -1, name='seguranca')
        table(-3.8, -5.55, 0, 1.5, .35, .76); [monitor(-4.9 + (i % 4) * .72, 1.25 + (i // 4) * .52, -5.95, 0, .33, 'screen' if i != 5 else 'dark') for i in range(8)]; chair(-3.8, -4.95, 180); bookcase(1.6, -5.95, 0, .7, 2.0, 4)
        # those who keep the house going: a passage from the lane, and their room
        wall('z', 2.55, -D + .1, .2, [(-2.75, -1.75, 0, 2.1)], t=.08, m='caiado', h=H, foot='dark'); frame('z', 2.55, -2.75, -1.75, 2.1, 'steel'); leaf(2.55, -1.75, 90, 1.0, 2.05, 'moderna', 1, name='servico_atrio')
        wall('z', 6.2, -D + .1, .2, [(-2.75, -1.75, 0, 2.1)], t=.08, m='caiado', h=H, foot='dark'); frame('z', 6.2, -2.75, -1.75, 2.1, 'white')
        leaf(3.45, -D + .1, 0, 1.1, 2.15, 'ferro', 1, lock='servico', name='servico'); box('dark', (4.0, 2.55, -D - .35), (.9, .05, .5), solid=False); box('lampw', (4.0, 2.38, -D - .06), (.12, .06, .06), solid=False)
        K.room('floor', None, 2.6, W - .1, -D + .1, .15, .05)
        [box(m, (6.55 + i * .42, 1.0, -.12), (.20, .95, .22), solid=False) for i, m in enumerate(('cgrey', 'cgrey', 'cblue', 'cgrey', 'cgrey', 'cblue', 'cgrey'))]; solid(7.8, 1., -.12, 1.5, 1., .24, 'metal'); K.bench(8.2, -1.2, 0, 1.2)
        for i, (x, m) in enumerate(((7.4, 'cyellow'), (8.4, 'cblue'), (9.4, 'cyellow'))): box(m, (x, .34, -5.3), (.26, .16, .42)); box('steel', (x, .74, -5.62), (.24, .02, .02), solid=False); [tube('dark', (x + a * .2, .04, -5.3 + c * .34), (x + a * .2, .18, -5.3 + c * .34), .05, 8) for a in (-1, 1) for c in (-1, 1)]; tube('timber', (x + .14, .4, -5.5), (x + .2, 1.6, -5.85), .014, 6); cone('white', (x + .14, .34, -5.46), (x + .14, .56, -5.5), .10, .03, 7)
        K.shelf(10.6, -5.6, 0) if 0 else K.shelf(11.05, -3.4, 90); [box('white', (10.9 + (i % 2) * .2, .8 + (i // 2) * .6, -4.0 + i * .17), (.05, .10, .05), solid=False) for i in range(8)]; table(8.9, -3.2, 0, .8, .45); box('paper', (8.7, .77, -3.2), (.14, .003, .2), 12, solid=False)
        picture(6.28, 1.6, -4.4, .42, .58, 90, ['paper', 'white']); box('steel', (4.4, 1.0, -.05), (.9, .9, .10)); tube('pipe_', (2.9, .1, -5.8), (2.9, H - .3, -5.8), .06, 8)
        [box('luz_', (x, H - .15, z), (1.1, .01, .26), solid=False, skip='u') for x in (-9, -5, -1, 3, 7, 10.4) for z in (2.0, 4.6)]; [box('luz_', (x, H - .15, -2.1), (1.1, .01, .26), solid=False, skip='u') for x in (-7, -3.6, 0, 4.4, 8.6)]; [box('luz_', (x, H - .15, -5.1), (.8, .01, .22), solid=False, skip='u') for x in (-3.8, 0, 4.4, 8.6)]
def quinto():
    """The 5th floor: desks, the archive, and the screens of all the cameras."""
    b = Y(5); slab('carpet_', b, top='caiado')
    with at(0, b, 0):
        h = 2.95; shell(b); lift(); leaf(SX1, -.74, 90, 1.02, 2.05, 'moderna', 1, name='escada5')
        wall('x', -.3, SX1, 5.4, [(-7.6, -5.0, 0, 2.5), (-.4, 1.0, 0, 2.2)], t=.06, m='caiado', h=h, foot='dark'); wall('x', -.3, 5.4, W - .15, [(7.0, 7.95, 0, 2.1)], t=.06, m='walnut', h=h, foot='dark'); frame('x', -.3, 7.0, 7.95, 2.1, 'white'); leaf(7.0, -.3, 0, .95, 2.05, 'moderna', 1, name='secretaria')
        wall('z', 5.4, -.3, D - .15, [(1.2, 4.6, 1.0, 2.4)], t=.06, m='walnut', h=h, foot='dark'); K.window('z', 5.4, 1.2, 4.6, 1.0, 2.4, 1, 'steel', 'steel', False)
        wall('x', -2.2, -6.2, W - .15, [(-2.6, -1.65, 0, 2.1), (1.9, 3.1, 0, 2.2), (7.0, 7.95, 0, 2.1)], t=.06, m='caiado', h=h, foot='dark')
        frame('x', -2.2, -2.6, -1.65, 2.1, 'dark'); leaf(-2.6, -2.2, 0, .95, 2.05, 'moderna', -1, lock='camaras', name='camaras'); frame('x', -2.2, 7.0, 7.95, 2.1, 'dark'); leaf(7.0, -2.2, 0, .95, 2.05, 'moderna', -1, lock='arquivo', name='arquivo')
        for x in (.6, 4.4): wall('z', x, -D + .15, -2.2, [], t=.06, m='caiado', h=h, foot='dark')
        # the cameras
        table(-3.2, -5.6, 0, 2.2, .36, .76); [monitor(-5.0 + (i % 6) * .72, 1.25 + (i // 6) * .52, -5.92, 0, .33) for i in range(12)]; chair(-3.6, -4.9, 180); chair(-2.0, -4.9, 170); box('dark', (-5.7, 1.0, -3.6), (.32, 1.0, .45)); [box('glow', (-5.36, .4 + i * .22, -3.6 + (i % 3) * .1), (.005, .012, .03), solid=False) for i in range(7)]
        # somewhere to drink a coffee
        box('walnut', (2.5, .45, -5.75), (1.6, .45, .32)); box('marble', (2.5, .92, -5.75), (1.65, .02, .35), solid=False); box('dark', (1.6, 1.12, -5.8), (.18, .18, .18), solid=False); box('white', (3.6, 1.0, -5.75), (.3, 1.0, .33)); table(2.6, -3.9, 0, .5, .5); [chair(2.6 + s * .85, -3.9, -s * 90) for s in (-1, 1)]
        # the archive
        [bookcase(x, -5.95, 0, .85, 2.2, 6) for x in (5.4, 7.2, 9.0, 10.6)]; [bookcase(x, -4.0, 0, .8, 2.2, 6) for x in (5.6, 9.9)]; table(7.8, -4.3, 0, .8, .4); box('paper', (7.7, .77, -4.3), (.16, .02, .22), 8, solid=False)
        # the big room
        for x in (-9.6, -6.6, -2.6, .4, 3.4): desk(x, 4.4, 180); chair(x, 3.5, 0)
        for x in (-9.6, -2.6, .4): desk(x, 1.9, 0); chair(x, 2.8, 180)
        for x in (-8.1, -1.1, 1.9): box('fabric', (x, .65, 3.15), (.03, .65, 1.9))
        table(3.4, 1.4, 0, .5, .5); plant(-11.0, .2, 1.2); plant(4.8, 5.5, 1.2); plant(-4.3, 5.5, 1.1); box('cwhite', (-5.2, .55, 5.4), (.38, .55, .34)); box('dark', (-5.2, 1.12, 5.4), (.36, .03, .32), solid=False)
        # who keeps the diary of the 10th floor
        desk(8.6, 2.6, 180); chair(8.6, 3.5, 180); chair(8.0, 1.5, 0); chair(9.4, 1.5, 0); bookcase(11.2, 3.4, -90, .9, 2.0, 5); plant(11.0, 5.4, 1.1); picture(5.48, 1.7, .55, .3, .4, 90, ['cgreen', 'cyellow', 'navy']); seat(6.6, 5.3, 180, 'cushion', .9)
        lights([(x, z) for x in (-9.4, -5.6, -1.8, 2.0) for z in (1.6, 4.2)] + [(8.4, 2.0), (8.4, 4.4), (-7, -2.3), (-3.6, -1.25), (.6, -1.25), (4.6, -1.25), (8.6, -1.25), (-3.4, -4.2), (2.5, -4.2), (7.6, -5.0), (7.6, -3.2)])
def decimo():
    """The 10th floor: carpets, a long table over the bay, and the room of the man who pays."""
    b = Y(10); slab('parquet', b, top='caiado')
    with at(0, b, 0):
        h = 2.95; shell(b); lift(); leaf(SX1, -.74, 90, 1.02, 2.05, 'moderna', 1, lock='decimo', name='escada10')
        wall('x', -.3, SX1, -3.1, [(-7.9, -5.3, 0, 2.6)], t=.06, m='walnut', h=h, foot=None); wall('x', -.3, -3.1, 6.5, [(-.75, .85, 0, 2.3)], t=.06, m='walnut', h=h, foot=None); wall('x', -.3, 6.5, W - .15, [(7.4, 8.4, 0, 2.2)], t=.06, m='walnut', h=h, foot=None)
        frame('x', -.3, -.75, .85, 2.3, 'brass'); leaf(-.75, -.3, 0, .8, 2.25, 'madeira', 1, name='reuniao_e'); leaf(.85, -.3, 180, .8, 2.25, 'madeira', -1, name='reuniao_d'); frame('x', -.3, 7.4, 8.4, 2.2, 'brass'); leaf(7.4, -.3, 0, 1.0, 2.15, 'madeira', 1, lock='gabinete', name='gabinete')
        wall('z', -3.1, -.3, D - .15, [(1.0, 5.2, .9, 2.5)], t=.06, m='walnut', h=h, foot=None); K.window('z', -3.1, 1.0, 5.2, .9, 2.5, 1, 'brass', 'walnut', False); wall('z', 6.5, -.3, D - .15, [], t=.06, m='walnut', h=h, foot=None)
        wall('x', -2.2, -6.2, W - .15, [(-3.9, -2.95, 0, 2.1), (2.0, 2.95, 0, 2.1), (7.4, 8.35, 0, 2.1)], t=.06, m='caiado', h=h, foot='walnut')
        for x, k, lk in ((-3.9, 'moderna', None), (2.0, 'ferro', 'tecnica'), (7.4, 'moderna', None)): frame('x', -2.2, x, x + .95, 2.1, 'white'); leaf(x, -2.2, 0, .95, 2.05, k, -1, lock=lk, name=dict(moderna='copa' if x < 0 else 'espera', ferro='tecnica')[k])
        for x in (.6, 5.2): wall('z', x, -D + .15, -2.2, [], t=.06, m='caiado', h=h, foot='walnut')
        # hall: somebody asks for the name
        box('walnut', (-4.6, .52, -3.35), (.9, .52, .3), 90); box('marble', (-4.6, 1.06, -3.35), (.95, .02, .36), 90, solid=False); monitor(-4.65, 1.32, -3.1, 90); chair(-5.3, -3.35, 90)
        # where guests wait
        seat(-10.6, 2.6, 90, 'cream', 1.05); seat(-7.4, 5.2, 180, 'cream', 1.05); seat(-4.3, 2.6, -90, 'cream', 1.0); box('rug', (-7.4, .01, 2.7), (2.3, .008, 1.5), solid=False); table(-7.4, 2.7, 0, .75, .45, .40); plant(-11, 5.4, 1.4); plant(-3.8, 5.4, 1.2); box('walnut', (-10.9, .45, -.05), (.5, .45, .2)); picture(-9.6, 1.6, -.22, .7, .5, 0, ['cyellow', 'cred', 'dark'])
        # the long table
        box('walnut', (1.7, .74, 2.9), (3.3, .035, .75)); [box('dark', (1.7 + s * 2.0, .36, 2.9), (.10, .36, .45), solid=False) for s in (-1, 1)]; solid(1.7, .4, 2.9, 3.2, .4, .7, 'wood')
        for i in range(5): [chair(-.7 + i * 1.2, 2.9 + s * 1.15, 180 if s > 0 else 0) for s in (-1, 1)]
        chair(5.5, 2.9, -90); [box('paper', (-.7 + i * 1.2, .778, 2.9 + s * .42), (.105, .002, .148), i * 7 - 9, solid=False) for i in range(5) for s in (-1, 1)]; [cone('glassy', (-.4 + i * 1.2, .775, 2.9 + s * .25), (-.4 + i * 1.2, .90, 2.9 + s * .25), .03, .036, 8) for i in range(5) for s in (-1, 1)]; monitor(6.40, 1.6, 2.9, -90, .95); plant(-2.6, 5.5, 1.1); plant(5.9, 5.5, 1.1)
        # his room
        box('rug', (9.0, .01, 2.6), (1.7, .008, 1.9), solid=False); box('walnut', (9.2, .74, 3.4), (1.15, .035, .5)); [box('walnut', (9.2 + s * 1.0, .36, 3.4), (.08, .36, .45), solid=False) for s in (-1, 1)]; solid(9.2, .38, 3.4, 1.1, .38, .48, 'wood'); monitor(9.6, 1.05, 3.45, 180); chair(9.2, 4.4, 180); chair(8.5, 2.3, 0); chair(9.9, 2.3, 0); bookcase(11.25, 2.2, -90, 1.1, 2.3, 6); picture(6.6, 1.7, 2.4, .8, .55, 90, ['cgreen', 'navy', 'cyellow', 'brass']); plant(11.0, 5.4, 1.3); box('walnut', (6.95, .4, 5.3), (.35, .4, .45))
        # the pantry, the room of the pipes, and one for those who bring somebody along
        box('steel', (-2.6, .45, -5.8), (2.6, .45, .3)); box('marble', (-2.6, .92, -5.8), (2.65, .02, .33), solid=False); [cone('white', (-4.6 + i * .3, .94, -5.75), (-4.6 + i * .3, 1.02, -5.75), .03, .045, 8) for i in range(7)]; box('white', (.1, 1.0, -5.7), (.33, 1., .36)); prop('carrinho_bar', -1.2, 0, -3.6, 20)
        [tube('cred', (1.2 + i * .5, .2, -5.8), (1.2 + i * .5, 2.9, -5.8), .06, 8) for i in range(4)]; tube('cred', (1.0, 1.2, -5.7), (3.0, 1.2, -5.7), .05, 8); box('cgrey', (4.4, 1.3, -5.9), (.5, .7, .12)); box('steel', (4.4, 1.3, -5.77), (.45, .65, .01), solid=False)
        seat(6.6, -5.4, 0, 'navy', 1.0); seat(9.6, -5.4, 0, 'navy', 1.0); table(8.1, -4.6, 0, .4, .4, .42); box('walnut', (10.9, 1.0, -3.0), (.35, 1.0, .5))
        lights([(x, z) for x in (-9.6, -6.0) for z in (1.4, 4.2)] + [(-7, -2.3), (-1.6, -1.25), (2.6, -1.25), (6.6, -1.25), (10.0, -1.25), (-2.4, -4.2), (2.8, -4.2), (8.4, -4.2), (9.0, 1.4), (9.0, 4.2)]); [box('lampw', (x, 2.94, 2.9), (.6, .010, .16), solid=False, skip='u') for x in (-.4, 1.0, 2.4, 3.8)]
def maquinas():
    """The 11th floor: nobody works here, only machines. One lamp in three burns, and the way to the roof is on the far side."""
    b = Y(11); slab('concrete', b, holes=((SX1, -SX1, -D, D), (-W, SX1, -.55, D), (-SX1, W, -.55, D)))
    with at(0, b, 0):
        h = 3.2; shell(b, 1.5); lift(True); wall('z', -SX1, -6.1, -.55, [(-1.76, -.74, 0, 2.1)], t=.07, m='concrete', h=h, foot=None); wall('x', -.55, -SX1, W - .1, [], t=.07, m='concrete', h=h, foot=None); leaf(SX1, -.74, 90, 1.02, 2.05, 'ferro', 1, name='escada11'); leaf(-SX1, -.74, 90, 1.02, 2.05, 'ferro', -1, lock='terraco', name='terraco')
        # machines for the air, tanks, pipes: a way through on either side, and one in the middle that is watched
        for x, z, w, d, k in ((-4.6, 2.6, 1.5, 1.1, 1.0), (-.6, 3.6, 1.1, 1.5, 1.05), (3.4, 2.4, 1.5, 1.0, 1.0), (-2.6, -4.4, 1.5, .9, 1.1), (2.2, -3.9, 1.2, 1.2, .95), (6.6, 4.4, 1.0, .9, .9)):
            box('cgrey', (x, k * .95, z), (w, k * .95, d)); box('dark', (x, k * 1.0, z + d + .005), (w * .8, k * .6, .006), solid=False); [box('steel', (x, k * (.5 + i * .16), z + d + .015), (w * .8, .015, .01), solid=False) for i in range(7)]; tube('steel', (x, k * 1.9, z), (x, h, z), .22, 10); box('dark', (x - w * .6, k * 1.92, z - d * .4), (.16, .03, .2), solid=False)
        [tube(m, (-W + .3, y, z), (W - .3 if z > 0 else 8.5, y, z), r, 8) for m, y, z, r in (('steel', 2.9, 1.0, .12), ('cred', 2.72, .7, .05), ('cgreen', 2.8, 5.4, .08), ('steel', 2.85, -2.6, .10))]
        [K.crate(x, 0, z, (.45, .4, .45), r) for x, z, r in ((-8.4, 1.2, 10), (-8.2, 4.8, -14), (-7.4, 4.6, 6), (.9, .6, 8), (6.2, .4, -9), (5.6, -5.3, 4), (9.8, 2.6, 12))]; B.tanque(9.8, 0, 4.6, 1.2, 'cgrey'); solid(9.8, .8, 4.6, .62, .8, .62); K.shelf(-1.2, -1.6, 0); K.shelf(-10.7, 4.6, 90); K.shelf(5.4, -1.6, 0)
        [box('lampw', (x, 2.6, z), (.10, .05, .06), solid=False) for x, z in ((-7.6, -.45), (1.4, 5.9), (8.6, -.45))]; box('sign', (8.62, 2.35, -1.24), (.02, .10, .30), solid=False); box('sign', (2.0, 2.5, .1), (.35, .08, .02), solid=False)
    # up to the roof
    for q in range(1): landing(b, 11, True, -1); flights(b, 1.7, -1)
    wall('x', -6.16, -SX1, W, [], t=.07, m='concrete', h=b + FH, foot=None, base=b); wall('z', W - .06, -6.1, -.55, [], t=.07, m='concrete', h=b + FH, foot=None, base=b); box('concrete', (9.4, b + .65, -1.98), (.64, .65, .06)) if 0 else None
def terraco():
    """The 12th: the bay on three sides, and a circle with an H in it."""
    b = Y(12)
    with at(0, b, 0):
        for x0, x1, z0, z1 in ((-W, -SX1, -D, D), (-SX1, W, -.55, D)): c = ((x0 + x1) / 2, (z0 + z1) / 2); s = ((x1 - x0) / 2, (z1 - z0) / 2); box('tar', (c[0], -.09, c[1]), (s[0], .09, s[1])); deck(*c, *s, 0)
        box('tar', (10.09, -.09, -1.24), (1.37, .09, .67), solid=False); deck(10.09, -1.24, 1.37, .68, 0)
        for x, z, w, d in ((0, D - .12, W, .12), (0, -D + .12, W, .12), (W - .12, 0, .12, D), (-W + .12, 0, .12, D)): box('caiado', (x, .5, z), (w, .5, d)); box('steel', (x, 1.02, z), (w, .02, d + .03), solid=False); solid(x, 2.4, z, w, 2.4, d, 'edge')
        # the circle, in bars of paint
        A = np.linspace(0, 2 * np.pi, 41)
        for r0, r1, m in ((4.9, 5.2, 'cyellow'), (3.0, 3.12, 'cwhite')):
            for a, e in zip(A[:-1], A[1:]):
                if r0 > 4 and 0: continue
                P = np.array([(-3 + r * np.cos(t), .012, r * np.sin(t)) for t, r in ((a, r1), (a, r0), (e, r0), (e, r1))]); K.quad(m, P, np.array([0, 1., 0]), P[:, [0, 2]])
        [box('cwhite', (-3 + s * .85, .010, 0), (.17, .003, 1.35), solid=False) for s in (-1, 1)]; box('cwhite', (-3, .010, 0), (.7, .003, .17), solid=False)
        for a in np.arange(0, 360, 45): x, z = -3 + 5.4 * np.cos(np.radians(a)), 5.4 * np.sin(np.radians(a)); box('led', (x, .06, z), (.07, .05, .07), solid=False)
        # where the helicopter stands: nobody walks through it
        solid(-2.35, 1.5, 0, 2.85, .95, .95); solid(-7.7, 2.0, 0, 2.6, .9, .3)
        # the little house over the stairs
        wall('z', -SX1, -6.0, -.55, [(-1.76, -.74, 0, 2.1)], t=.08, m='caiado', h=2.6, foot=None); wall('x', -.55, -SX1, W - .24, [], t=.08, m='caiado', h=2.6, foot=None); wall('z', W - .3, -6.0, -.55, [], t=.06, m='caiado', h=2.6, foot=None); wall('x', -5.95, -SX1, W - .24, [], t=.06, m='caiado', h=2.6, foot=None); box('concrete', (10.06, 2.66, -3.25), (1.5, .07, 2.85), solid=False); solid(10.06, 2.72, -3.25, 1.4, .05, 2.75); box('luz_', (10.1, 2.52, -1.3), (.3, .03, .05), solid=False); frame('z', -SX1, -1.76, -.74, 2.1, 'steel')
        for x, z in ((5.4, -5.0), (7.2, -5.0), (6.6, 4.9)): box('cgrey', (x, .62, z), (.7, .5, .5)); tube('dark', (x, 1.12, z), (x, 1.15, z), .36, 12, True); [box('dark', (x + s * .55, .06, z), (.06, .06, .45), solid=False) for s in (-1, 1)]
        [tube('steel', (9.6 + i * .6, 0, 3.4), (9.6 + i * .6, 3.4 + i * .8, 3.4), .03, 6) for i in range(3)]; solid(10.2, 1.5, 3.4, .8, 1.5, .1); B.painel(9.3, .1, 1.2, 180, 2); K.crate(4.6, 0, -4.9, (.4, .35, .4), 7)
def tudo():
    K.torre_(0, 0, W, D, ROOF - F0 - .06, .25, 'verde_', y=F0)
    atrio(); stairs(); quinto(); decimo(); maquinas(); terraco()
