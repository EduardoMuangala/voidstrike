"""The upper floor of the house on the plateau, its front, the square before it and the pad for the helicopter.

Above the rooms of the owner lies what he shows to few: the gallery, the room where he sells, and the one where somebody watches the screens.
Two ways lead up: the stair in the living room, and the one outside on the west wall, which ends on the roof."""
import numpy as np
import level as K, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, window, frame, seat, picture, table

UP = 3.3
TOP = UP + 2.95
STEPS = 18
BASES = [0., 3.0, UP, 6.6]
HOUSE = dict(x=-.85, z=16.0, hx=13.05, hz=8.3, r=0., bases=BASES, eye=-1)

def strip(x, z, w, d, y): box('luz_', (x, y, z), (w, .008, d), solid=False, skip='u')
def glass(x, y, z, hw, hh, r=0, body=False):
    """A sheet one sees through; the game puts it in."""
    K.panes.append([*(round(float(v), 3) for v in K.here(x, y, z)), round(float(hw), 3), round(float(hh), 3), round(float(np.radians(r) + K.turned()), 4), 0])
    if body: t = abs(np.sin(np.radians(r))) > .5; solid(x, y, z, .02 if t else hw, hh, hw if t else .02, 'glass')
def post(x, z, h=.95):
    """What keeps guests a step away."""
    tube('brass', (x, 0, z), (x, h, z), .016, 7); tube('dark', (x, 0, z), (x, .02, z), .13, 12, True)
def rope(pts):
    for (a, b), (c, d) in zip(pts[:-1], pts[1:]): m = ((a + c) / 2, (b + d) / 2); tube('rug', (a, .88, b), (m[0], .70, m[1]), .014, 5); tube('rug', (m[0], .70, m[1]), (c, .88, d), .014, 5)
    [post(*p) for p in pts]
def stand(x, z, h=1.0, w=.28, m='white'): box(m, (x, h / 2, z), (w, h / 2, w)); box('dark', (x, .03, z), (w - .03, .03, w - .03), solid=False); strip(x, z, .10, .10, TOP - UP - .02)
def monitor(x, y, z, r, w=.27, m='screen'): a = np.radians(r); box('dark', (x, y, z), (w, w * .6, .02), r, solid=False); box(m, (x + np.sin(a) * .022, y, z + np.cos(a) * .022), (w - .02, w * .6 - .02, .003), r, solid=False)

def stairs():
    """Inside: along the north wall of the living room, treads of light wood, glass at the side. Outside: along the west wall, concrete."""
    L, x0 = 5.0, 11.2; st = L / STEPS
    for i in range(STEPS):
        h = UP * (i + 1) / STEPS; x = x0 - (i + .5) * st
        box('whitewood', (x, h - .03, 16.0), (st / 2 + .02, .03, .58), solid=False); box('laca_', (x, h / 2 - .04, 16.02), (st / 2, max(.01, h / 2 - .04), .55), skip='d')
        if i % 3 == 1: box('luz_', (x + st / 2 + .006, h - .11, 16.0), (.004, .012, .42), solid=False)
    deck(x0 - L / 2, 16.0, L / 2, .60, 0, UP, 180)
    for i in range(6):
        u = x0 - (i + .5) * L / 6; h = UP * (i + .5) / 6; glass(u, h + .55, 15.40, L / 12 - .03, .42); solid(u, h + .6, 15.39, L / 12, .75, .03, 'glass')
    tube('steel', (x0, 1.02, 15.40), (x0 - L, UP + 1.02, 15.40), .022, 7)
    # outside
    z0, L = 13.4, 5.0; st = L / STEPS
    for i in range(STEPS): h = UP * (i + 1) / STEPS; box('degrau_', (-13.0, h / 2, z0 + (i + .5) * st), (.56, h / 2, st / 2), skip='d')
    deck(-13.0, z0 + L / 2, L / 2, .58, 0, UP, -90)
    for s in range(6): z = z0 + (s + .5) * L / 6; h = UP * (s + .5) / 6; glass(-13.6, h + .55, z, L / 12 - .03, .42, 90); solid(-13.62, h + .6, z, .03, .75, L / 12, 'glass')
    tube('steel', (-13.6, 1.02, z0), (-13.6, UP + 1.02, z0 + L), .022, 7)
    box('degrau_', (-12.95, UP - .09, 19.2), (.72, .09, .82), solid=False); deck(-12.95, 19.2, .74, .84, UP)
    glass(-13.66, UP + .5, 19.2, .82, .48, 90, True); glass(-12.95, UP + .5, 20.02, .70, .48, 0, True)
    [box('luz_', (-12.13, UP * (i + .5) / 6 + .32, z0 + (i + .5) * L / 6), (.006, .03, .12), solid=False) for i in range(6)]

def upper():
    """Everything at the height of the first floor."""
    h = TOP - UP; X0, X1, Z0, Z1 = -6.5, 11.95, 7.95, 20.5; hole = (6.2, 11.3, 15.38, 16.66)
    # what one walks on: the roof of the ground floor, with the stair cut out of it
    for a, b, c, d in ((-12.1, 6.2, 7.9, 24.1), (11.3, 12.1, 7.9, 24.1), (6.2, 11.3, 7.9, 15.38), (6.2, 11.3, 16.66, 24.1)): deck((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, UP)
    with at(0, UP, 0):
        for m, a, b, c, d in (('lajes', -12.1, X0, 7.9, 24.1), ('lajes', X0, 12.1, Z1, 24.1), ('parquet', X0, 1.5, Z0, 17.), ('marble', 1.5, 6.2, Z0, 17.), ('marble', 6.2, X1, Z0, 15.38), ('marble', 11.3, X1, 15.38, 17.), ('marble', 6.2, 11.3, 16.66, 17.), ('marble', X0, 4., 17., Z1), ('carpet_', 4., X1, 17., Z1)):
            box(m, ((a + b) / 2, -.045, (c + d) / 2), ((b - a) / 2, .045, (d - c) / 2), skip='dnpbf', solid=False)
        for a, b, z in ((6.2, 11.3, 15.38), (6.2, 11.3, 16.66)): box('white', ((a + b) / 2, -.16, z), ((b - a) / 2, .16, .012), solid=False)
        [box('white', (x, -.16, 16.02), (.012, .16, .64), solid=False) for x in (6.2, 11.3)]
        # glass round the opening; one comes up at its near end
        [glass(8.75 + i * 1.7, .52, 15.32, .83, .47, 0, True) for i in (-1, 0, 1)]; tube('steel', (6.2, 1.02, 15.32), (11.3, 1.02, 15.32), .02, 6); glass(11.36, .52, 16.0, .64, .47, 90, True); tube('steel', (11.36, 1.02, 15.32), (11.36, 1.02, 16.66), .02, 6)
        w = dict(m='stucco', h=h, foot=None, t=.12)
        front = [(-5.8, -2.4, .12, 2.7), (-1.9, .9, .12, 2.7), (2.2, 5.6, .12, 2.7), (6.1, 10.9, .12, 2.7)]; wall('x', 8.05, X0, X1, front, **w); [window('x', 8.05, *q, -1, 'black', 'stone', False) for q in front]
        west = [(9.2, 12.0, .5, 2.6), (12.6, 14.9, .5, 2.6)]; wall('z', X1 - .1, 8.05, Z1, west + [(18.0, 19.6, 1.3, 2.4)], **w); [window('z', X1 - .1, *q, 1, 'black', 'stone', False) for q in west + [(18.0, 19.6, 1.3, 2.4)]]
        wall('z', X0 + .1, 8.05, Z1, [(10.0, 14.6, .5, 2.6)], **w); window('z', X0 + .1, 10.0, 14.6, .5, 2.6, -1, 'black', 'stone', False)
        back = [(-5.6, -3.6, .4, 2.6), (-2.6, -1.6, 0, 2.3), (-.9, 2.9, .4, 2.6)]; wall('x', Z1 - .1, X0, X1, back, **w); [window('x', Z1 - .1, *back[i], 1, 'black', 'stone', False) for i in (0, 2)]; frame('x', Z1 - .1, -2.6, -1.6, 2.3, 'black'); leaf(-2.6, Z1 - .1, 0, 1.0, 2.25, 'vidro', 1, name='terraco_cima')
        i_ = dict(m='stucco', h=h, foot='white', t=.07); wall('z', 1.5, 8.15, 17., [(11.2, 12.8, 0, 2.4)], **i_); frame('z', 1.5, 11.2, 12.8, 2.4, 'black')
        wall('x', 17., X0 + .1, X1 - .1, [(-4.4, -3.4, 0, 2.1), (2.3, 3.4, 0, 2.4)], **i_); frame('x', 17., 2.3, 3.4, 2.4, 'black'); frame('x', 17., -4.4, -3.4, 2.1, 'black'); leaf(-4.4, 17., 0, 1.0, 2.05, 'moderna', -1, name='leilao')
        wall('z', 4., 17., Z1 - .1, [(18.2, 19.2, 0, 2.1)], **i_); frame('z', 4., 18.2, 19.2, 2.1, 'black'); leaf(4., 18.2, -90, 1.0, 2.05, 'moderna', 1, name='vigia')
        # ceiling, and the thin roof that reaches out over everything
        box('caiado', ((X0 + X1) / 2, h + .05, (Z0 + Z1) / 2), ((X1 - X0) / 2, .05, (Z1 - Z0) / 2), skip='unpbf', solid=False)
        box('white', ((X0 + X1) / 2, h + .24, 13.5), ((X1 - X0) / 2 + .35, .14, 8.1), solid=False); box('dark', ((X0 + X1) / 2, h + .40, 13.5), ((X1 - X0) / 2 + .30, .03, 8.05), solid=False)
        # the front: a white frame that stands out a step and a half, warm wood inside it, light along the edge
        for x in (X0 - .22, X1 + .22): box('white', (x, h / 2 - .1, 6.75), (.13, h / 2 + .35, 1.3), solid=False)
        box('white', ((X0 + X1) / 2, -.30, 6.75), ((X1 - X0) / 2 + .35, .13, 1.3), solid=False); box('walnut', ((X0 + X1) / 2, h + .085, 6.75), ((X1 - X0) / 2, .012, 1.25), solid=False, skip='u'); box('walnut', ((X0 + X1) / 2, -.445, 6.75), ((X1 - X0) / 2 + .2, .012, 1.25), solid=False, skip='u')
        strip((X0 + X1) / 2, 5.62, (X1 - X0) / 2, .03, h + .06); strip((X0 + X1) / 2, 5.62, (X1 - X0) / 2, .03, -.47)
        for a, b in ((-2.35, -1.95), (.95, 2.15), (5.65, 6.05)): n = int((b - a) / .09) + 1; [box('walnut', (x, h / 2, 7.86), (.022, h / 2, .05), solid=False) for x in np.linspace(a, b, n)]
        [glass(X0 + (i + .5) * (X1 - X0) / 6, .36, 5.50, (X1 - X0) / 12 - .02, .48) for i in range(6)]; tube('steel', (X0 - .1, .86, 5.5), (X1 + .1, .86, 5.5), .02, 6)
        # the edge of the roof: low wall, and glass over the pool
        for c, q in (((-9.3, .42, 7.98), (2.8, .42, .10)), ((-12.02, .42, 13.1), (.10, .42, 5.2)), ((-12.02, .42, 22.1), (.10, .42, 2.05))): box('stucco', c, q); box('stone', (c[0], .86, c[2]), (q[0] + .04, .025, q[2] + .04), solid=False)
        [glass(-11 + i * 2.2, .50, 24.02, 1.07, .46) for i in range(11)]; tube('steel', (-12, 1.0, 24.02), (12, 1.0, 24.02), .022, 7); glass(12.02, .5, 22.3, 1.72, .46, 90, True); tube('steel', (12.02, 1.0, 20.5), (12.02, 1.0, 24.02), .022, 6); solid(0, .9, 24.06, 12.1, .9, .06, 'edge')
        # ---- the gallery
        for x, z, k in ((4.0, 10.0, 0), (4.0, 13.4, 1), (9.6, 10.2, 2), (6.9, 13.9, 3)):
            stand(x, z, [.95, .8, 1.0, .7][k])
            if k == 0: cone('brass', (x, .95, z), (x, 1.25, z), .16, .07, 14); cone('brass', (x, 1.25, z), (x, 1.60, z), .07, .15, 14)
            if k == 1: [tube('terracotta', (x + .11 * np.cos(a), .8, z + .11 * np.sin(a)), (x + .05 * np.cos(a + .9), 1.5, z + .05 * np.sin(a + .9)), .045, 7) for a in np.linspace(0, 2 * np.pi, 6)[:-1]]
            if k == 2: cone('walnut', (x, 1.0, z), (x, 1.35, z), .10, .17, 12); cone('walnut', (x, 1.35, z), (x, 1.72, z), .17, .05, 12)
            if k == 3: [tube('steel', (x + .2 * np.cos(a), .7 + .38 + .2 * np.sin(a) * 1.5, z), (x + .2 * np.cos(a + .55), .7 + .38 + .2 * np.sin(a + .55) * 1.5, z), .035, 7) for a in np.arange(0, 6.3, .55)]
        # the piece of the sale stands alone under its own light
        tube('dark', (6.9, 0, 11.3), (6.9, .12, 11.3), 1.0, 32, True); tube('white', (6.9, .12, 11.3), (6.9, 1.05, 11.3), .30, 24, True); rod(6.9, .6, 11.3, .36, .6, 'stone'); a = np.linspace(0, 2 * np.pi, 9); rope([(6.9 + 1.35 * np.cos(t), 11.3 + 1.35 * np.sin(t)) for t in a]); tube('luz_', (6.9, h - .02, 11.3), (6.9, h - .012, 11.3), .42, 24, True)
        for x, z, r, hw, hh, c in ((1.60, 9.6, 90, .85, .62, ['cgreen', 'navy', 'cyellow', 'brass']), (1.60, 15.0, 90, 1.05, .70, ['rug', 'cyellow', 'dark', 'cream']), (4.9, 16.90, 180, .7, .85, ['cblue', 'white', 'cred']), (11.72, 8.65, -90, .32, .5, ['rug', 'brass', 'dark'])): picture(x, 1.55, z, hw, hh, r, c)
        box('walnut', (4.4, .42, 11.7), (.28, .04, .85), solid=False); [box('dark', (4.4, .2, 11.7 + s * .6), (.20, .2, .03), solid=False) for s in (-1, 1)]; solid(4.4, .23, 11.7, .28, .23, .85, 'wood')
        [strip(x, z, .04, 2.6, h - .02) for x, z in ((3.0, 11.0), (10.6, 11.4))]; strip(8.7, 14.9, 2.3, .03, h - .02); strip(3.6, 15.9, 1.2, .03, h - .02)
        # ---- where he sells: rows of chairs, a lectern, a wall that is a screen
        box('dark', (-2.5, 1.55, 16.90), (2.0, 1.05, .03), solid=False) if 0 else None
        box('dark', (-6.30, 1.50, 15.9), (.03, .7, .9), solid=False); box('walnut', (-2.5, .10, 9.3), (3.6, .10, 1.0)); deck(-2.5, 9.3, 3.6, 1.0, .2)
        box('walnut', (-4.6, .75, 9.3), (.32, .55, .24)); box('dark', (-4.6, 1.33, 9.3), (.36, .025, .28), 0, solid=False); tube('dark', (-4.6, 1.34, 9.4), (-4.5, 1.60, 9.55), .010, 5)
        for j in range(3): [chair(-4.9 + i * .82, 11.9 + j * 1.25, 180) for i in range(6) if i != 3]
        box('dark', (1.40, 1.55, 14.9), (.025, .62, 1.1), solid=False); box('screen', (1.37, 1.55, 14.9), (.006, .58, 1.06), solid=False); [strip(x, 13.0, .04, 3.1, h - .02) for x in (-4.8, -.6)]; strip(-2.5, 9.0, 2.6, .05, h - .02)
        box('walnut', (-5.9, .46, 16.4), (.5, .46, .35)); [cone('glassy', (-6.2 + i * .15, .93, 16.35), (-6.2 + i * .15, 1.08, 16.35), .03, .036, 8) for i in range(5)]
        # ---- the landing behind: a long bench, plants, the way out to the roof
        seat(-5.2, 19.6, 180, 'cream', .9); [(cone('white', (x, 0, z), (x, .5, z), .17, .24, 10), cone('leaves', (x, .45, z), (x, 1.7, z), .42, .05, 9), rod(x, .4, z, .24, .4, 'stone')) for x, z in ((-.9, 19.9), (3.5, 19.9))]; box('rug', (-1.2, .008, 18.6), (2.4, .006, .7), solid=False); [strip(x, 18.6, .7, .04, h - .02) for x in (-4.6, -1.4, 1.8)]; picture(1.2, 1.55, 17.10, 1.0, .6, 0, ['navy', 'brass', 'cream', 'rug'])
        # ---- the room of the screens
        box('dark', (8.4, .74, 17.62), (2.5, .03, .38)); [box('dark', (8.4 + s * 2.3, .36, 17.62), (.04, .36, .34), solid=False) for s in (-1, 0, 1)]; solid(8.4, .38, 17.62, 2.5, .38, .38, 'metal')
        for i in range(5):
            for j in range(2): monitor(6.5 + i * .95, 1.45 + j * .62, 17.13, 0, .44)
        [monitor(7.4 + i * 1.1, 1.02, 17.55, 0, .25) for i in range(3)]; chair(7.5, 18.6, 180); chair(9.4, 18.6, 180)
        [(box('dark', (11.4, 1.0, 18.0 + i * .9 - .2), (.36, 1.0, .36)), [box('led', (11.03, .5 + k * .3, 17.65 + i * .9 + .1 * (k % 3)), (.004, .012, .02), solid=False) for k in range(5)]) for i in range(0, 1)]
        box('cgrey', (4.9, 1.35, Z1 - .20), (.42, .55, .09)); box('steel', (4.9, 1.35, Z1 - .30), (.37, .50, .008), solid=False); box('red', (4.9, 1.62, Z1 - .32), (.05, .05, .015), solid=False); [box('dark', (4.68 + i * .11, 1.25, Z1 - .315), (.03, .09, .008), solid=False) for i in range(5)]
        box('dark', (7.6, .95, Z1 - .45), (1.0, .95, .24)); seat(10.3, 19.8, 180, 'navy', .8); [strip(x, 18.9, .6, .04, h - .02) for x in (6.3, 9.6)]
        # ---- out on the roof: somewhere to sit, and green in long boxes
        for c, q in (((-9.3, .24, 8.55), (2.3, .24, .28)), ((6.0, .24, 23.4), (3.2, .24, .26))): box('dark', c, q); [cone('leaves', (c[0] + u, .42, c[2]), (c[0] + u + .05, 1.0, c[2] + .04), .07, .26, 6) for u in np.arange(-q[0] + .25, q[0], .42)]
        seat(-9.4, 21.8, 180, 'cream', 1.1); box('walnut', (-9.4, .2, 20.3), (.7, .2, .4)); box('cgrey', (-10.9, .6, 12.6), (.7, .6, .55)); tube('dark', (-10.9, 1.2, 12.6), (-10.9, 1.23, 12.6), .40, 14, True); box('cgrey', (-8.2, .45, 11.0), (.55, .45, .45))
        [box('luz_', (x, .30, 23.99), (.10, .02, .006), solid=False) for x in np.arange(-11, 12, 2.2)]
    with at(4.5, TOP + .44, 14.2, 180): [B.painel(x, 0, z, 0, 4) for x in (-3.9, 0, 3.9) for z in (-3.4, -1.1, 1.2)]

def horns(x, z, s=1.):
    """The head of a sable, told in two long horns of brass: what the house is named for."""
    box('dark', (x, .42, z), (.55 * s, .42, .38 * s)); tube('brass', (x, .84, z), (x, .84 + .55 * s, z), .13 * s, 12)
    for k in (-1, 1):
        P = [(x + k * (.08 + .42 * t + .22 * t * t) * s, .84 + (.5 + 2.5 * np.sin(1.25 * t)) * s, z + (-.1 + 1.35 * t ** 2.2) * s) for t in np.linspace(0, 1, 9)]
        for i, (a, b) in enumerate(zip(P[:-1], P[1:])): r = .085 * s * (1 - i / 9); cone('brass', a, b, r, r - .0095 * s, 8)

def square():
    """Paved ground before the door, and a long sheet of water in the middle of it."""
    for x0, x1, z0, z1, m in ((-9.6, 9.6, -10.8, 4.9, 'lajes'), (-2.7, 2.7, -42.6, -10.8, 'lajes')): box(m, ((x0 + x1) / 2, -.03, (z0 + z1) / 2), ((x1 - x0) / 2, .05, (z1 - z0) / 2), solid=False, skip='d')
    for z in (-10.8, 4.9): box('dark', (0, -.028, z), (9.7, .052, .05), solid=False, skip='d')
    for s in (-1, 1): box('dark', (s * 9.6, -.028, -2.95), (.05, .052, 7.85), solid=False, skip='d'); box('dark', (s * 2.75, -.028, -26.7), (.06, .052, 15.9), solid=False, skip='d')
    [box('dark', (0, .0205, z), (9.55, .002, .02), solid=False, skip='d') for z in np.arange(-8.6, 4.5, 2.2)]; [box('dark', (0, .0205, z), (2.65, .002, .02), solid=False, skip='d') for z in np.arange(-41, -11, 3.)]
    box('dark', (0, .20, -4), (3.6, .20, 1.15)); box('pool', (0, .405, -4), (3.45, .004, 1.0), solid=False, skip='dnpbf'); box('luz_', (0, .33, -5.157), (3.4, .012, .004), solid=False); box('luz_', (0, .33, -2.843), (3.4, .012, .004), solid=False); horns(0, -4, 1.05)
    for z in np.arange(-39, -11, 4.): [(box('dark', (s * 3.3, .30, z), (.05, .30, .05), solid=False), box('luz_', (s * 3.3, .50, z), (.053, .035, .053), solid=False)) for s in (-1, 1)]
    for s in (-1, 1): box('dark', (s * 8.9, .25, 2.9), (.45, .25, 1.6)); [cone('leaves', (s * 8.9, .45, 1.6 + i * .52), (s * 8.9 + .05, 1.15, 1.62 + i * .52), .10, .32, 7) for i in range(6)]

def gate():
    """Two tall slabs of stone, leaves of dark laths folded in, a house for the men that one can see through."""
    for s in (-1, 1):
        box('dark', (s * 3.05, 1.6, -44), (.42, 1.6, .42)); box('luz_', (s * 2.62, 1.6, -44.2), (.006, 1.35, .03), solid=False); box('white', (s * 5.4, 1.15, -44), (1.95, 1.15, .24), solid=False); box('luz_', (s * 5.4, 2.22, -44.25), (1.8, .012, .006), solid=False)
        box('dark', (s * 2.60, 1.05, -42.4), (.018, .95, 1.3), solid=False); [box('walnut', (s * 2.57, .22 + i * .16, -42.4), (.016, .055, 1.28), solid=False) for i in range(11)]; solid(s * 2.62, .9, -42.4, .05, .9, 1.3, 'metal')

PAD = (25.5, 35.5)
def pad(y):
    """A circle with an H in it, lamps round the edge."""
    x, z = PAD; A = np.linspace(0, 2 * np.pi, 33); tube('tar', (x, y - .6, z), (x, y + .10, z), 5.4, 40, True); deck(x, z, 4.3, 4.3, y + .10); [deck(x + a, z + b, c, d, y + .10) for a, b, c, d in ((4.7, 0, .45, 2.4), (-4.7, 0, .45, 2.4), (0, 4.7, 2.4, .45), (0, -4.7, 2.4, .45))]
    for r0, r1, m in ((4.75, 5.0, 'cyellow'), (2.9, 3.02, 'cwhite')):
        for a, e in zip(A[:-1], A[1:]): P = np.array([(x + r * np.cos(t), y + .112, z + r * np.sin(t)) for t, r in ((a, r1), (a, r0), (e, r0), (e, r1))]); K.quad(m, P, np.array([0, 1., 0]), P[:, [0, 2]])
    [box('cwhite', (x + s * .8, y + .11, z), (.17, .003, 1.3), solid=False) for s in (-1, 1)]; box('cwhite', (x, y + .11, z), (.65, .003, .17), solid=False)
    for a in np.arange(0, 360, 45): box('led', (x + 5.25 * np.cos(np.radians(a)), y + .15, z + 5.25 * np.sin(np.radians(a))), (.06, .05, .06), solid=False)
    tube('steel', (x + 5.0, y - .2, z + 5.0), (x + 5.0, y + 3.6, z + 5.0), .04, 6); cone('cred', (x + 5.0, y + 3.5, z + 5.0), (x + 5.9, y + 3.4, z + 5.2), .17, .07, 9); rod(x + 5., y + 1., z + 5., .08, 1.1, 'metal')

def station():
    """Fuel under a thin white roof with light in it."""
    box('tar', (0, -.45, 0), (3.5, .47, 3.4), skip='d', solid=False); deck(0, 0, 3.5, 3.4, .02)
    box('cwhite', (0, .09, 0), (1.9, .09, .42))
    for s in (-1, 1): box('dark', (s * 1.6, 2.1, 0), (.14, 2.1, .14)); box('white', (s * .8, .85, 0), (.36, .70, .24)); box('cblue', (s * .8, 1.42, 0), (.365, .14, .245), solid=False); [box('screen', (s * .8, 1.12, e * .244), (.18, .09, .004), solid=False) for e in (-1, 1)]; tube('dark', (s * .8 + .37, 1.0, 0), (s * .8 + .44, .5, .05), .018, 5)
    box('white', (0, 4.25, 0), (3.6, .18, 3.3), solid=False); box('cblue', (0, 4.25, 0), (3.62, .07, 3.32), solid=False); [strip(x, z, .5, .10, 4.06) for x in (-1.9, 1.9) for z in (-1.8, 1.8)]; [box('luz_', (0, 4.12, e * 3.315), (3.5, .014, .006), solid=False) for e in (-1, 1)]
    with at(0, 4.44, 0): [B.painel(x, 0, z, 180, 3) for x in (-1.8, 1.8) for z in (-1.3, 1.1)]

def shelter():
    """A stop of today: glass at the back, a bench, a strip of light."""
    box('dark', (0, 2.42, 0), (2.2, .05, .85), solid=False); [box('dark', (s * 2.0, 1.2, -.7), (.05, 1.2, .05)) for s in (-1, 1)]; glass(0, 1.25, -.7, 1.93, .95, 0, True); strip(0, 0, 1.9, .03, 2.365); box('walnut', (-.3, .46, -.35), (1.3, .035, .22), solid=False); [box('dark', (-.3 + s * 1.0, .22, -.35), (.04, .22, .18), solid=False) for s in (-1, 1)]; solid(-.3, .25, -.35, 1.3, .25, .22, 'wood'); box('dark', (1.95, 1.25, -.1), (.05, .9, .5)); box('screen', (1.895, 1.3, -.1), (.006, .75, .42), solid=False)
