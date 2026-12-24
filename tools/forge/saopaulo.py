"""The market of São Paulo, Luanda, before eight in the morning: a hall on eighteen numbered pillars, a gallery of craftsmen on one side, the house of
the ice on the other, umbrellas in front and the lorries behind.

+z is north, +x is west. The avenue lies in the south; the sun comes in low from the east, through the open side of the hall."""
import numpy as np
import level as K, venda, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, bulb, table, bench, smooth as sm, value

R = np.random.default_rng(37)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); return -.03 + (.03 * value(x / 4., z / 4., 1) + .02 * value(x / 1.3, z / 1.3, 2)) * ((z > 15) | (z < -9))
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); return np.stack([np.clip(.55 + .6 * n, 0, 1), np.clip(.45 - .8 * n, 0, 1), np.clip(sm(.45, .8, value(x / 5, z / 5, 12) + .4 * n), 0, 1) * .6], -1)
row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
FLORA = dict(acacia=row([(-26.0, -17.4), (27.4, -16.2), (31.4, 25.6)], .85, 1.1), folha=row([(-27.2, -18.6), (28.6, -17.4), (-34.6, 29.0), (33.2, 26.8), (32.6, 24.2)], .5, .9), arbusto=row([(-34.8, 27.4), (34.6, 28.2)], .5, .8), moita=row([(-30, 17.6), (-33, 22), (35.0, 16), (10, 31.4), (-4, 31.3), (26, 30.8)], .5, .9))
XS, ZS = (-18., -10.8, -3.6, 3.6, 10.8, 18.), (-4., 3., 10.)
Y = .12  # the floor of the hall

def bancada(x, z, L, what):
    """One of the concrete tables of the hall, tiled where fish is cleaned, and what lies on it today."""
    m = 'azulejo' if what == 'peixe' else 'concrete'; box(m, (x, Y + .42, z), (L, .42, .55), skip='d'); box('marble' if what == 'peixe' else 'concrete', (x, Y + .87, z), (L + .05, .03, .62), solid=False); y = Y + .90
    if what == 'peixe':
        for i in range(int(L * 6)):
            u, w = x - L + .3 + (i % int(L * 3)) * .62, z - .28 + .5 * (i // int(L * 3)); r = R.uniform(-.5, .5); a = np.array([np.cos(r), 0, np.sin(r)]) * .17; k = ['steel', 'cgrey', 'cushion', 'crust'][int(R.integers(4))]; c = np.array([u, y + .035, w]); cone(k, c - a, c, .012, .045, 7); cone(k, c, c + a, .045, .010, 7); cone(k, c + a, c + a * 1.35, .008, .045, 5)
        box('white', (x + L - .5, y + .05, z), (.32, .05, .3), 8, solid=False)
    elif what == 'pano':
        for i in range(int(L * 5)): u, w = x - L + .25 + (i % int(L * 2.5)) * .78, z - .27 + .52 * (i // int(L * 2.5)); n = int(R.integers(2, 6)); [box(['cred', 'cblue', 'cyellow', 'cushion', 'teal', 'pano', 'cgreen', 'cream'][int(R.integers(8))], (u, y + .035 + j * .07, w), (.32, .034, .21), R.uniform(-3, 3), solid=False) for j in range(n)]
    elif what == 'fuba':
        for i in range(int(L * 2)): u = x - L + .45 + i * .98; tube('cream', (u, y, z - .1), (u, y + .34, z - .1), .26, 12); cone(['cwhite', 'cyellow', 'crust'][i % 3], (u, y + .33, z - .1), (u, y + .50, z - .1), .24, .04, 12); box('steel', (u + .2, y + .46, z + .05), (.10, .015, .04), 40, solid=False)
    else:
        for i in range(int(L * 1.8)):
            u = x - L + .5 + i * 1.08
            for w, h in ((z - .30, .16), (z + .26, .06)):
                box('planks', (u, y + h / 2 + .02, w), (.42, h / 2 + .03, .24), solid=False, tilt=None); c = ['cyellow', 'cgreen', 'cred', 'crust', 'cushion'][int(R.integers(5))]
                for j in range(8): cone(c, (u - .30 + (j % 4) * .20, y + h + .04, w - .10 + .2 * (j // 4)), (u - .30 + (j % 4) * .20, y + h + .15, w - .10 + .2 * (j // 4)), .085, .03, 7)

def nave():
    """The hall itself: pillars, half walls that let the air through, a roof of zinc on beams of iron."""
    box('concrete', (0, Y - .06, 3), (22.2, .06, 11.2), skip='d', solid=False); deck(0, 3, 22.2, 11.2, Y); [box('concrete', (x, .05, z), (hx, .05, hz), solid=False) for x, z, hx, hz in ((0, -8.5, 3.4, .3), (0, 14.5, 2.4, .3), (-22.5, 3, .3, 2.4), (22.5, 3, .3, 2.4))]
    for i, x in enumerate(XS):
        for j, z in enumerate(ZS): box('caiado', (x, 3.2, z), (.23, 3.2 - Y / 2, .23), skip='du'); box('cblue', (x, Y + .55, z), (.245, .55, .245), solid=False, skip='du'); box('concrete', (x, 6.28, z), (.34, .12, .34), solid=False)
    for z in ZS: box('steel', (0, 6.46, z), (22.2, .09, .09), solid=False)
    for x in np.arange(-21.6, 22, 3.6): box('steel', (x, 6.62, 3), (.05, .07, 11.2), solid=False); [tube('steel', (x, 6.6, 3 + s * 11), (x, 9.15, 3), .035, 5) for s in (-1, 1)]; tube('steel', (x, 6.6, 3), (x, 9.15, 3), .03, 5)
    with at(0, 0, 3, 0): K.roof('zinc', 22.2, 11.2, 6.72, 2.5, .9); K.gable('zinc', 22.2, 11.2, 6.72, 2.5); K.gable('zinc', -22.2, 11.2, 6.72, 2.5)
    # walls: solid to the hip, blocks with holes above, open under the eaves
    low = lambda ax, q, a, b, gaps: wall(ax, q, a, b, [(s, e, 0, 1.15) for s, e in gaps], h=1.15, t=.12, m='caiado', foot='cblue')
    low('x', -8.1, -22.1, 22.1, ((-14.2, -11.2), (-3.2, 3.2), (11.2, 14.2))); low('x', 14.1, -22.1, 22.1, ((-2.2, 2.2), (-19.6, -17.6))); low('z', -22.1, -8.1, 14.1, ((1., 5.),)); low('z', 22.1, -8.1, 14.1, ((1., 5.),))
    for ax, q, a, b, gaps in (('x', -8.1, -22.1, 22.1, ((-14.2, -11.2), (-3.2, 3.2), (11.2, 14.2))), ('x', 14.1, -22.1, 22.1, ((-2.2, 2.2), (-19.6, -17.6))), ('z', -22.1, -8.1, 14.1, ((1., 5.),)), ('z', 22.1, -8.1, 14.1, ((1., 5.),))):
        for u in np.arange(a + .2, b, .62):
            if any(s - .1 < u < e + .1 for s, e in gaps): continue
            c = (u, 1.9, q) if ax == 'x' else (q, 1.9, u); box('concrete', c, (.05, .75, .10) if ax == 'x' else (.10, .75, .05), solid=False)
        [box('concrete', ((a + b) / 2, y, q) if ax == 'x' else (q, y, (a + b) / 2), ((b - a) / 2, .06, .13) if ax == 'x' else (.13, .06, (b - a) / 2), solid=False) for y in (2.66,)]
        s0 = a
        for s, e in (*gaps, (b, b)): c = (s0 + s) / 2; h = (s - s0) / 2; solid(*((c, 1.9, q) if ax == 'x' else (q, 1.9, c)), *((h, .75, .1) if ax == 'x' else (.1, .75, h)), 'plaster'); s0 = e
        for u in np.arange(a, b + .1, 7.35): c = (u, 3.3, q) if ax == 'x' else (q, 3.3, u); box('caiado', c, (.16, 3.3, .16), skip='d')
    kinds = (('pano', 'fruta', 'fuba', 'fruta', 'peixe'), ('pano', 'fuba', 'fruta', 'fruta', 'peixe'))
    for j, z in enumerate((-.6, 6.6)): [bancada(x, z, 2.35, kinds[j][i]) for i, x in enumerate((-14.4, -7.2, 0, 7.2, 14.4))]
    [bulb(x, 3.6, z) for x in (-14.4, -7.2, 0, 7.2, 14.4) for z in (-.6, 6.6)]; [tube('dark', (x, 4.1, z), (x, 6.4, z), .006, 4) for x in (-14.4, -7.2, 0, 7.2, 14.4) for z in (-.6, 6.6)]
    # a shop inside, shut at this hour, with a loft on top where the cloth traders keep their bales
    box('teal', (-18.7, Y + 1.38, -6.4), (2.9, 1.38, 1.35), skip='d'); deck(-18.7, -6.4, 2.95, 1.4, Y + 2.82); box('planks', (-18.7, Y + 2.79, -6.4), (2.98, .03, 1.42), solid=False)
    with at(-18.7, Y, -5.05, 0): B.persiana(0, 1.7, 2.2, 'cyellow')
    [box(m, (x, Y + 2.82 + h, z), (.42, h, .32), r, solid=h > .3) for x, z, h, r, m in ((-21.0, -7.1, .36, 4, 'pano'), (-20.2, -7.2, .22, -6, 'cushion'), (-16.6, -7.2, .40, 8, 'cream'), (-16.5, -6.2, .22, 0, 'cblue'), (-21.0, -5.9, .24, 12, 'cyellow'))]; [tube('oldwood', (-15.55, Y, z), (-15.72, Y + 3.7, z), .035, 6) for z in (-6.7, -6.2)]; [tube('oldwood', (-15.56 - i * .014, Y + .3 + i * .3, -6.7), (-15.56 - i * .014, Y + .3 + i * .3, -6.2), .018, 5) for i in range(11)]
    # the bell of the inspector, with its rope
    box('oldwood', (3.6, 4.6, 9.4), (.05, .05, .40), solid=False); cone('brass', (3.6, 4.05, 9.1), (3.6, 4.42, 9.1), .24, .12, 14); cone('brass', (3.6, 4.42, 9.1), (3.6, 4.50, 9.1), .12, .03, 14); tube('cream', (3.6, 1.5, 9.1), (3.6, 4.1, 9.1), .012, 5)
    for x, z, n in ((-9.0, 1.6, 4), (-5.6, 1.4, 3), (1.9, 8.6, 3), (5.4, 8.5, 5), (8.8, 1.3, 2)): [prop('saca', x + .72 * (i % 2), Y + .24 * (i // 2), z + .1 * (i % 2), 20 * i) for i in range(n)]; solid(x + .36, Y + .3, z, .75, .3, .32, 'fabric')
    for x, z, r in ((16.6, 1.5, 10), (12.0, 8.7, -8), (-12.3, 8.6, 5), (-16.3, 1.5, 0)): K.crate(x, Y, z, (.36, .22, .28), r, 'planks'); K.crate(x + .05, Y + .45, z, (.36, .22, .28), r + 9, 'planks')

NAMES = ('sapateiro', 'relojoeiro', 'ourives', 'chaveiro', 'alfaiate'); SHOPZ = (-5.8, -1.4, 3.0, 7.4, 11.8)
def galeria():
    """Five shops under one roof, one trade each. The middle one has not been opened for three weeks."""
    for z, n, m in zip(SHOPZ, NAMES, ('salmao', 'agua', 'ocre', 'anil', 'rosa')):
        with at(-31.4, .10, z, 90):
            open_ = n in ('relojoeiro', 'ourives'); venda.shell(2.12, 2.6, 3.0, m, 'white', front=[(-1.5, -.5, 0, 2.15), (-.1, 1.7, .95, 2.15)] if open_ else [], back=[(.9, 1.8, 0, 2.05)] if n == 'ourives' else [], floor='floor'); deck(0, 0, 2.12, 2.6, .04)
            if not open_: B.persiana(0, 1.75, 2.35, ['steel', 'cgreen', 'cblue', 'crust', 'cyellow'][NAMES.index(n)]) if n != 'chaveiro' else None
            if not open_:
                with at(0, 0, 2.69, 0): B.persiana(0, 1.75, 2.35, ['steel', 'cgreen', 'cblue', 'crust', 'cyellow'][NAMES.index(n)])
            if open_: box('walnut', (.8, .48, 2.1), (.9, .48, .28)); box('glass', (.8, .99, 2.1), (.92, .02, .30), solid=False); bulb(0, 2.1, .2)
            if n == 'relojoeiro':
                for i in range(9): tube(['brass', 'cwhite', 'dark'][i % 3], (-1.5 + (i % 5) * .62, 1.5 + .55 * (i // 5), -2.50), (-1.5 + (i % 5) * .62, 1.5 + .55 * (i // 5), -2.42), .13 + .05 * (i % 2), 14, True); tube('paper', (-1.5 + (i % 5) * .62, 1.5 + .55 * (i // 5), -2.42), (-1.5 + (i % 5) * .62, 1.5 + .55 * (i // 5), -2.41), .11 + .05 * (i % 2), 14, True)
                table(.9, -1.6, 0, .8, .4); chair(.9, -.9, 180); box('brass', (.7, .78, -1.6), (.08, .02, .06), solid=False); box('walnut', (-1.7, .9, -1.6), (.28, .9, .5))
            if n == 'ourives':
                # the bench with its leather apron, the rollers, the little furnace, the drawers
                box('walnut', (.2, .78, -1.9), (1.3, .05, .42)); [box('walnut', (x, .39, -1.9), (.06, .39, .36), solid=False) for x in (-1.0, 1.4)]; box('crust', (.2, .60, -1.46), (.5, .02, .10), solid=False); box('walnut', (-1.72, .75, -.4), (.30, .75, .62)); [box('brass', (-1.41, .3 + i * .3, -.4), (.01, .02, .09), solid=False) for i in range(4)]
                tube('steel', (.9, .84, -1.95), (.9, 1.05, -1.95), .07, 10, True); tube('steel', (1.15, .95, -2.05), (1.15, .95, -1.75), .05, 10, True); box('brick', (-.6, .92, -2.0), (.20, .10, .16), solid=False); tube('brass', (-.25, .84, -1.8), (.0, .90, -1.7), .014, 6, True); K.picture(.4, 1.75, -2.5, .28, .22, 0, ['brass', 'cream', 'navy']); venda.stool(.2, -1.0, 'cwhite')
                # shutters of iron lattice, down
                [tube('dark', (-.1 + i * .15, .95, 2.62), (-.1 + i * .15, 2.15, 2.62), .010, 4) for i in range(13)]; solid(.8, 1.55, 2.62, .9, .6, .05, 'metal')
    box('concrete', (-27.1, 3.02, 3.), (2.0, .05, 11.2), solid=False); box('telha', (-27.0, 3.12, 3.), (2.1, .04, 11.3), solid=False); [(tube('white', (-25.3, .1, z), (-25.3, 3.0, z), .08, 9), rod(-25.3, 1.4, z, .10, 1.4, 'plaster')) for z in np.linspace(-8, 14, 6)]
    B.passeio(-28.8, -24.9, -8.2, 14.2, 'calcada', .10); box('stone', (-31.4, 3.24, 3.), (2.8, .06, 11.3), solid=False); [B.prato(-31, 3.3, z, 60) for z in (-4, 9)]; B.tanque(-32.4, 3.3, 5.4, 1.0, 'navy'); leaf(-34.0, 1.2, -90, .9, 2.05, 'tabua', 1, y=.1, lock='ourives', name='ourives'); leaf(-28.8, 4.5, 90, 1.0, 2.1, 'ferro', 1, y=.1, lock='ourives', name='ourives')

def gelo():
    """The house of the ice: a ramp for the fish, a cold room, and behind a door the machine that keeps it cold."""
    with at(32.0, .10, 2.0, -90):
        w, d = 6., 4.; venda.shell(w, d, 3.4, 'agua', 'cblue', front=[(-4.6, -2.2, 0, 2.6), (.6, 2.4, .95, 2.1)], back=[], floor='azulejo'); deck(0, 0, w, d, .04); K.wall('z', 1.6, -3.9, 3.9, [(.4, 1.4, 0, 2.05)], t=.09, m='cwhite', h=3.4, foot=None); frame('z', 1.6, .4, 1.4, 2.05, 'steel'); leaf(1.6, .4, -90, 1.0, 2.05, 'ferro', -1, name='maquinas'); window('x', d, .6, 2.4, .95, 2.1, 1, 'white')
        [box('cwhite', (x, .42, z), (.7, .42, .45)) for x, z in ((-5.1, -3.2), (-3.5, -3.2), (-1.9, -3.2), (-.3, -3.2))]; [box('cushion', (x, .87, z), (.62, .03, .37), solid=False) for x, z in ((-5.1, -3.2), (-3.5, -3.2), (-1.9, -3.2), (-.3, -3.2))]; [box('glassy', (-5.2 + (i % 4) * .5, .16 + .3 * (i // 4), -.6), (.22, .14, .30), 4 * i, solid=False) for i in range(7)]; solid(-4.4, .3, -.6, 1.1, .3, .4, 'glass')
        # the machine room
        box('metal', (3.8, .75, -2.6), (1.3, .75, .8)); tube('steel', (2.8, 1.5, -2.6), (2.8, 2.6, -2.6), .16, 12); tube('steel', (4.6, 1.5, -2.9), (4.6, 3.2, -2.9), .10, 10); tube('steel', (2.8, 2.6, -2.6), (1.7, 2.6, -2.6), .10, 9); box('sign', (3.4, 1.2, -1.78), (.05, .02, .01), solid=False); box('cream', (5.2, .14, 2.6), (.55, .12, 1.0)); box('cushion', (5.2, .28, 3.2), (.34, .05, .2), solid=False); prop('tambor', 2.3, 0, 3.2, 0); solid(2.3, .44, 3.2, .3, .44, .3); [bulb(x, 2.4, z) for x, z in ((-2.4, 0), (3.8, .6))]
        B.telhado(w, d, 3.46, 'agua', True, False, True)
    B.passeio(22.4, 28.2, -8.2, 14.2, 'concrete', .08); [box('white', (24.6 + (i % 2) * .9, .22, -4.6 + i * .9), (.36, .14, .26), 6 * i, solid=False) for i in range(6)]

def armazem():
    """Where the flour is kept: sacks to the ceiling, white dust on everything."""
    with at(-21.0, .06, 22.6, 180):
        w, d = 5., 4.; venda.shell(w, d, 3.6, 'dirty', None, front=[(-1.4, 1.4, 0, 2.6)], left=[(-.6, .6, 2.1, 2.8)], back=[], floor='concrete'); deck(0, 0, w, d, .04); B.telhado(w, d, 3.66, 'dirty', False, False, True)
        for x, z, n in ((-3.9, -3.0, 5), (-2.6, -3.1, 4), (-1.3, -3.1, 5), (.1, -3.1, 3), (-4.1, -1.7, 4), (-4.1, -.4, 2), (3.9, -3.0, 3)): [prop('saca', x, .04 + i * .24, z, 90 * (i % 2) + 5 * i) for i in range(n)]; solid(x, n * .12, z, .55, n * .12, .42, 'fabric')
        box('cream', (3.6, .12, .4), (1.0, .10, .55)); box('cwhite', (0, .045, .6), (1.7, .003, 1.4), 12, solid=False); bulb(0, 2.5, 0)
def cais():
    """The yard of the lorries, with a gate that opens at eight."""
    room('concrete', None, -26, 36, 14.4, 31.6, y=.05); B.passeio(-26, 22.2, 14.2, 15.6, 'concrete', .10)
    B.carro('camiao', 21.0, 24.6, 180, .05); B.carro('candongueiro', -10.6, 28.6, 84, .05); [box(m, (x, .36, z), (.5, .30, .4), r) for x, z, r, m in ((-6.9, 29.6, 5, 'planks'), (-6.8, 28.4, -8, 'planks'), (-14.6, 29.4, 14, 'cgreen'))]
    for i, (x, z) in enumerate(((2.2, 28.4), (3.6, 28.8), (2.9, 29.8), (12.6, 18.0), (13.7, 18.3))): [K.crate(x, .05 + j * .5, z, (.55, .25, .42), 7 * i + 5 * j, 'planks') for j in range(1 + i % 3)]
    box('cgreen', (30.8, .62, 17.6), (1.0, .58, .62)); box('cgreen', (33.2, .62, 17.7), (1.0, .58, .62), 4); prop('empilhador', 8.6, .05, 27.8, 140); solid(8.6, .8, 27.8, .7, .8, 1.1, 'metal', np.radians(140))
    wall('x', 31.8, -26, 36, [(23.6, 28.4, 0, 2.7)], h=2.7, t=.12, m='block', foot=None); box('steel', (26.0, 2.9, 31.8), (2.6, .10, .06), solid=False); wall('z', 36.1, -8, 31.8, h=2.7, t=.12, m='block', foot=None); wall('z', -26.1, 14.2, 31.8, h=2.7, t=.12, m='block', foot=None); wall('z', -34.3, -8.2, 14.2, h=2.7, t=.1, m='block', foot=None) if 0 else None
    [box('cblue', (x, 1.3, 32.9), (.03, 1.25, 1.1)) for x in (23.6, 28.4)]
    B.rua(-60, 60, 32.6, 39.4); B.carro('candongueiro', 20.4, 34.6, 90)

def frente():
    """In front of the hall: umbrellas, a pot of soup, a box for shining shoes, the stop of the candongueiros."""
    B.passeio(-36, 36, -20.4, -8.2); [box('concrete', (x, .104, -14.3), (3.6, .004, 6.0), solid=False, skip='dnpbf') for x in (0,)]
    B.rua(-100, 100, -30, -21.6); B.passeio(-36, 36, -21.6, -20.3, y=.12); [B.passeio(a, b, -21.6, -18.4, y=.12) for a, b in ((-100, -36), (36, 100))]; B.passeio(-100, 100, -33.4, -30.05, y=.12)
    for i, (x, z, r, m, w) in enumerate(((-17.4, -12.4, 180, 'cred', 'fruta'), (-12.6, -13.6, 180, 'cyellow', 'fruta'), (-7.4, -12.2, 180, 'cgreen', 'garrafas'), (7.6, -12.4, 180, 'cblue', 'fruta'), (12.4, -13.4, 180, 'cyellow', 'pano'), (17.6, -12.2, 180, 'cred', 'fruta'))):
        with at(x, .10, z, r): venda.stand(m, 1.3, w)
    # the soup: two pots on coals, benches round a table
    prop('panela', -21.6, .52, -14.4, 0, 1.6); prop('panela', -20.6, .52, -14.6, 40, 1.4); box('oldwood', (-21.1, .30, -14.5), (1.0, .22, .4)); tube('ember', (-21.6, .50, -14.4), (-21.6, .525, -14.4), .22, 10, True); table(-22.4, -11.8, 0, 1.1, .4); bench(-22.4, -12.7, 0, 1.1); bench(-22.4, -10.9, 0, 1.1); B.mesa(-26.4, -12.4, .10, 'cwhite', 4, 'cred', 10.)
    [cone('cred' if i % 2 else 'cyellow', (x, 2.05, z), (x, 2.45, z), 1.45, .04, 12) for i, (x, z) in enumerate(((-21.4, -14.2), (-22.6, -11.7), (21.6, -13.0)))]; [tube('bark', (x, .1, z), (x, 2.42, z), .025, 6) for x, z in ((-21.4, -13.4), (-23.7, -11.7), (21.6, -13.0))]
    # shoes are shined here: a throne of planks under the third umbrella
    box('walnut', (21.6, .42, -12.3), (.40, .32, .36)); box('cred', (21.6, .78, -12.3), (.34, .04, .30), solid=False); box('walnut', (21.6, 1.1, -12.0), (.36, .34, .04), solid=False); box('walnut', (21.6, .26, -13.0), (.16, .16, .14), solid=False)
    [B.largo_banco(x, z, r) for x, z, r in ((-5.0, -17.8, 0), (5.4, -17.8, 0), (29.6, -12.4, 90))]
    B.carro('candongueiro', 10.6, -23.0, -90); B.carro('candongueiro', 17.6, -23.0, -90); B.carro('jipe', -13.0, -28.6, 90)
    P = [(x, -20.9, 7.8, 0) for x in (-58, -38, -20.6, -3, 14.4, 33, 54)]; [B.poste(x, z, h, True, 180 if i in (2, 4) else 0, 'sodium' if i in (2, 4) else None) for i, (x, z, h, _) in enumerate(P)]; B.rede(P, .5, [(2, (-22, 6.4, -8.2)), (4, (18, 6.4, -8.2)), (1, (-37, 3.2, -14)), (5, (37, 3.2, -12))])

def around():
    C = lambda x, z, r, *a, **k: _at(x, z, r, lambda: B.casa(*a, **k))
    # both ends of the square and of the lanes
    C(-40.4, -12.4, 90, 5.6, 4.2, 'ocre', shut=1.5, sides='f'); C(-40.4, .4, 90, 6.4, 4.4, 'cream', sides='f'); C(-40.4, 14.0, 90, 6.4, 4.4, 'salmao', sides='f'); C(-31, 21.4, 0, 4.2, 4.6, 'caiado', sides='b') if 0 else None
    C(40.6, -13.4, -90, 5.6, 4.4, 'rosa', shut=1.5, sides='f'); wall('z', -36.1, -20.3, 14.4, [], h=2.6, t=.1, m='dirty', foot=None); wall('z', 36.1, -20.3, -8, [], h=2.6, t=.1, m='dirty', foot=None)
    B.muro('x', 14.3, -36, -26, h=2.6, m='block'); wall('x', -8.2, 28.1, 36.1, [], h=2.6, t=.1, m='block', foot=None)
    # across the avenue
    with at(-24, 0, -40.2, 0): B.predio(9.4, 6.4, 5, 'agua', 'white', 'f', 'persiana')
    with at(5.6, 0, -40.2, 0): B.predio(11.2, 6.4, 7, 'cream', 'dirty', 'f', 'persiana')
    for x, w, m, k in ((-41.0, 5.4, 'terracotta', dict(shut=1.6)), (23.4, 5.2, 'rosa', dict(shut=1.5)), (34.8, 5.4, 'ocre', {}), (46.6, 5.4, 'caiado', dict(shut=1.6))): C(x, -37.6, 0, w, 4.2, m, **k)
    # behind the lorries
    for x, w, m, k in ((-37, 5.6, 'cream', {}), (-24.6, 5.8, 'barro', dict(shut=1.6)), (-12.0, 5.8, 'anil', dict(veranda=0)), (0.6, 5.8, 'caiado', {}), (13.2, 5.8, 'salmao', dict(shut=1.6)), (26, 6., 'agua', {}), (39, 6., 'ocre', {})): C(x, 45.0, 180, w, 4.4, m, **k)
    with at(-30, 0, 57, 180): B.predio(10, 6, 5, 'rosa', 'white', 'f', 'janela', roofed=False)
    q = np.random.default_rng(18)
    for s in (-1, 1):
        x = 53
        while x < 100:
            w = q.uniform(5, 8)
            for zz, f in ((-12.2, -1), (-39.6, 1)):
                m = ['caiado', 'ocre', 'cream', 'rosa', 'agua', 'dirty', 'anil'][int(q.integers(7))]; h = 3.2 + 3 * int(q.integers(0, 5)); box(m, (s * (x + w), h / 2, zz), (w - .1, h / 2, 6.1), skip='d', solid=False)
                for i in range(int(w * 2 / 2.6)):
                    for j in range(int(h // 3)): box('glass', (s * (x + 1.5 + i * 2.6), 1.7 + j * 3, zz + f * 6.12), (.55, .65, .02), solid=False, skip='udnp')
            x += 2 * w
    B.longe([(22, 62, 9, 6, 26, 'cream'), (-4, 66, 8, 6, 33, 'caiado'), (52, 20, 7, 7, 21, 'ocre'), (-56, 22, 8, 7, 24, 'dirty'), (28, -60, 9, 6, 30, 'caiado'), (-46, -62, 10, 6, 22, 'cream')])
def _at(x, z, r, f):
    with at(x, 0, z, r): f()

def build():
    frente(); nave(); galeria(); gelo(); armazem(); cais(); around()
    for i in range(26): x, z = R.uniform(-34, 34), R.choice([R.uniform(-19, -9), R.uniform(15, 31)]); box(['paper', 'card', 'cgreen', 'cwhite'][i % 4], (x, .11 if z < 0 else .06, z), (.09, .004, .07), R.uniform(0, 180), 'd', False)
    solid(0, 3, -33.6, 100, 4, .3, 'edge'); [solid(s * 36.4, 3, 6, .2, 4, 27, 'edge') for s in (-1, 1)]; solid(-1.4, 3, 32.2, 25, 4, .2, 'edge'); solid(32.4, 3, 32.2, 4, 4, .2, 'edge'); solid(26, 3, 39.6, 4, 4, .2, 'edge')

PLACE = dict(build=build, H=3., sun=(-.80, .40, -.34), sunE=12.0, sunC=(1, .84, .64), sky=(.80, .96, 1.22), scale=4.6, look=(.34, 3.6, .035, .10, 1.0), backdrop=7, shadow=[0, 1, 4, 62, 58], inside=(-37, 37, -33.4, 39), heavy=(22, 1.6, 2, 0), cell=.34, reach=24., fog=(.66, .62, .56, .0036), dry=True,
    zones=[(-22, 22, -8, 14, 1), (-34, -28.8, -8, 14, 2), (28, 36, -4, 8, 3), (-26, -16, 18.6, 26.6, 4), (-90, 90, -90, 90, 0)], eyes=[(0, 1.9, -15), (0, 1.9, 3), (-30.6, 1.6, 2.6), (32, 1.7, 0), (-21, 1.7, 21.6), (4, 1.9, 22)], roofs=[(-22, 22, -8, 14), (-34, -25, -8, 14), (28, 36, -4, 8), (-26, -16, 18.6, 26.6)],
    ground=ground, extent=(-40, 40, -36, 42, 1.5), groundpx=512, splat=splat, splatpx=512, layers=['mud', 'sand', 'moss'], tiles=['mud', 'sand', 'moss', 'bark'], tints=[(1.05, .92, .86), (.92, .84, .76), (.8, .9, .7)], flora=FLORA, floraextent=(-40, 40, -36, 42), soil=(.30, .19, .12),
    sources=[dict(kind='gente', at=[-6, 1.6, 3], r=24), dict(kind='gente', at=[10, 1.6, 3], r=24), dict(kind='gente', at=[0, 1.6, -14], r=22), dict(kind='gerador', at=[34.6, 1, 5.8], r=13), dict(kind='fogo', at=[-21.6, .5, -14.4], r=6)],
    probes=[dict(box=(-36, 36, -33, 39), step=2.4, ys=(.4, 1.5, 3.8, 7.5)), dict(box=(-22, 22, -8, 14), step=1.5, ys=(.5, 1.5, 3.4, 5.6)), dict(box=(-34, -28.8, -8, 14), step=1.1, ys=(.5, 1.4, 2.3)), dict(box=(28, 36, -4, 8), step=1.1, ys=(.5, 1.4, 2.4)), dict(box=(-26, -16, 18.6, 26.6), step=1.1, ys=(.5, 1.4, 2.6))],
    far=lambda c: np.where((c[:, 1] > 6.4) | (c[:, 2] < -33.4) | (c[:, 2] > 39.6), .45, 1.) * np.where(np.abs(c[:, 0]) > 36.4, .35, 1.) * np.where((np.abs(c[:, 0]) > 50) | (c[:, 2] > 50) | (c[:, 2] < -46), .12, 1.) * np.where(c[:, 1] > 9.4, .6, 1.))
