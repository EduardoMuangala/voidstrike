"""The Mussulo and the landing stage of the Ilha, on a night of a white party. One place with water in between.

-z is the town: the landing stage lies there, 180 m off, with the lights of Luanda behind it. The spit of sand lies round the origin; its
quiet beach looks at the town and the boats, and behind the house (+z) is the open sea. +x lies to the left of whoever lands."""
import numpy as np
import level as K, venda
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, roof, hut, pot, smooth as sm, value
from ilha import string_lights, neon, parasol as _p, table_, chair_, sofa
import ilha

R = np.random.default_rng(181); WATER = -1.05
JET, PIER = (-20., -41.), (0., -196.)                                    # the middle of the jetty over there, and of the landing stage here
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); w = 1.6 * value(x / 9, z / 9, 4)
    near = np.minimum(sm(-33.5 + w, -20.5 + w, z) * sm(47 + w, 33 + w, z), sm(84 + w, 64 + w, np.abs(x)))
    town = sm(-203.4, -204.2, z); shoal = .90 * np.exp(-(((x + 30) / 82) ** 6 + ((z + 130) / 11) ** 2))
    y = -4.2 + 4.1 * np.maximum(near, 0) + 3.4 * shoal; y = np.where(near > .97, -.10 + (.05 * value(x / 4, z / 4, 1) + .03 * value(x / 1.4, z / 1.4, 2)) * 1, y); return y * (1 - town) + -.10 * town
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); wet = sm(-.45, -1.0, ground(x, z) + .10 * n); green = np.clip(sm(22, 29, z + 2 * n) * sm(-.2, .4, n) * (z < 44), 0, 1) * .85; return np.stack([0 * n, green, wet], -1)
row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
def plants():
    palms = [(-62, -8), (-55, 8), (-49, -14), (-46, 20), (-38, 10), (-33, -12), (-34, 27), (-26, 22), (-18, 28), (19, 27), (26, 18), (30, -14), (35, 6), (41, -10), (43, 24), (52, 26), (57, 2), (62, 14), (66, -8), (-68, 14), (10, 31), (-8, 32), (34, 32), (-9, -15.5), (12, -16), (-28, -17), (54, -14), (-58, 28), (-24, -210), (22, -211), (-38, -214), (38, -213), (-52, -210), (52, -211)]
    low = [(x + R.uniform(-.5, .5), z + R.uniform(-.5, .5)) for x, z in zip(R.uniform(-70, 70, 90), R.uniform(29, 36, 90))] + [(R.uniform(x0, x1), R.uniform(z0, z1)) for x0, x1, z0, z1, n in ((-15, 15, 13.2, 14.0, 14), (28.4, 29.6, -10, 20, 26), (-70, -48, -4, 24, 22), (58, 72, -4, 26, 18)) for _ in range(n)]
    R.shuffle(low); b = np.array(low); return dict(coqueiro=row(palms, .85, 1.22), folha=row(b[:50], .5, .9), arbusto=row(b[50:100], .5, .9), feto=row(b[100:130], .5, .8), moita=row(b[130:], .5, 1.))
FLORA = plants()

def lampada(x, z, h=2.6, y=None): y = g(x, z) if y is None else y; tube('timber', (x, y - .2, z), (x, y + h, z), .05, 7); tube('lantern', (x, y + h - .34, z), (x, y + h - .04, z), .085, 10, True); rod(x, y + 1.2, z, .07, 1.2, 'wood')
def cais(x, z, half, n, y=.10):
    """Planks on piles, along z."""
    with at(x, 0, z, 0):
        deck(0, 0, 1.5, half, y); box('timber', (0, y - .05, 0), (1.5, .05, half))
        for s in (-1, 1):
            for q in np.linspace(-half + .3, half - .3, n): tube('bark', (s * 1.42, -4, q), (s * 1.42, y + .55, q), .09, 8); rod(s * 1.42, y + .2, q, .10, .5, 'wood')
def embarcadouro():
    box('calcada', (0, -.06, -212.5), (60, .06, 8.2), solid=False, skip='d'); box('concrete', (0, -.6, -204.1), (60, .62, .35)); box('asphalt', (0, -.09, -226), (90, .03, 6.5), solid=False, skip='d'); box('concrete', (0, .02, -221), (90, .10, .3), solid=False)
    deck(0, -205.1, 60, 1.6, .0); cais(*PIER, 8.6, 6); [lampada(1.42, z, 2.4, .1) for z in (-203, -196, -189)]
    with at(-9.5, 0, -209.4, 180): venda.shell(2.4, 1.7, 2.6, 'teal', None, front=[(-1.5, .6, 1.0, 1.9)], back=[(1.2, 2.1, 0, 2.05)]); box('marble', (-.45, 1.0, 1.75), (1.15, .02, .24), solid=False); K.bulb(0, 2.1, .3)
    with at(11, 0, -210, 180): venda.bar(seats=((-3.2, 1.2), (2.4, 1.2)))
    for x in (-19, -15, 5, 20, 25): box('timber', (x, .46, -207.2), (.9, .03, .2), solid=False); [box('concrete', (x + s * .7, .22, -207.2), (.08, .22, .18), solid=False) for s in (-1, 1)]; solid(x, .25, -207.2, .9, .25, .2, 'wood')
    for x in (-40, -28, -4, 16, 30, 44): K.post(x, -205.4, 5.2, 'sodium', 0, -.7)
    for x, z, r in ((-5.6, -199, 8), (-12, -200, -6), (8, -199.6, 4), (15, -200.5, -10), (24, -199.6, 90)): prop('canoa', x, WATER - .12, z, r)
    prop('lancha', 5.2, WATER - .42, -190.5, 180); prop('candongueiro', 27, 0, -217, 84); prop('jipe', -24, 0, -217, -92); solid(27, .9, -217, 2.4, .9, 1.0, 'metal'); solid(-24, .9, -217, 2.4, .9, 1.0, 'metal')
    for i, (x, w, h, m) in enumerate(((-48, 9, 14, 'cream'), (-27, 8, 9, 'salmao'), (-6, 10, 18, 'caiado'), (17, 9, 11, 'ocre'), (38, 10, 21, 'cwhite'), (60, 8, 12, 'agua'))):
        box(m, (x, h / 2, -238), (w, h / 2, 5), skip='db'); [box('window' if R.random() < .45 else 'dark', (x - w + 1.4 + c * 2.1, 2.2 + f * 2.7, -232.98), (.55, .75, .02), solid=False) for f in range(int(h / 2.7)) for c in range(int(w * 2 / 2.1))]
def wreck():
    """A freighter that came to grief on the shoal long ago."""
    with at(74, 0, -118, 32):
        t = np.array([[np.cos(.16), -np.sin(.16), 0], [np.sin(.16), np.cos(.16), 0], [0, 0, 1]])
        for z, w, h in ((-13, 2.2, 1.7), (-8, 3.4, 1.9), (0, 3.8, 1.8), (8, 3.6, 1.7), (13.5, 2.4, 2.3)): box('hullred' if abs(z) > 9 else 'hull', (0, -.6, z), (w, h, 4.2 if abs(z) < 9 else 2.4), tilt=t)
        box('crust', (.5, 2.2, 9.5), (2.4, 1.7, 2.6), tilt=t); [box('dark', (.9 + i * 1.2, 2.9, 6.86), (.35, .3, .02), solid=False, tilt=t) for i in (-1, 0, 1)]; tube('crust', (0, 1, -6), (1.4, 8.6, -5), .16, 8); tube('crust', (.7, 5, -5.5), (3.6, 7.2, -1), .07, 6); tube('propria', (1.4, 8.6, -5), (1.42, 8.9, -5), .16, 8, True)
    for x, z, s in ((52, -106, 1.6), (56, -101, 1.2), (88, -108, 1.8), (62, -130, 1.4), (47, -110, 1.1)): prop('pedra', x, WATER - .5, z, x * 7 % 360, s)
def passadico():
    """From the jetty over the shallows, and down to the sand."""
    x = JET[0]; z0, z1, z2 = -31.4, -23.0, -19.6; y = g(x, z2) + .02
    deck(x, (z0 + z1) / 2, 1.5, (z1 - z0) / 2, .10); box('timber', (x, .05, (z0 + z1) / 2), (1.5, .05, (z1 - z0) / 2))
    n = 7; [box('timber', (x, .10 + (y - .10) * (i + .5) / n - .04, z1 + (z2 - z1) * (i + .5) / n), (1.5, .04, (z2 - z1) / n / 2 + .01), solid=False) for i in range(n)]; deck(x, (z1 + z2) / 2, 1.5, (z2 - z1) / 2, min(y, .10))
    for s in (-1, 1): [(tube('bark', (x + s * 1.42, -4, q), (x + s * 1.42, .65, q), .09, 8), rod(x + s * 1.42, .3, q, .10, .5, 'wood')) for q in (-28.6, -25.6, -23.0)]
def festa():
    # the jetty, and a row of lanterns that leads up to the party
    cais(*JET, 9.6, 7); passadico(); [lampada(JET[0] + 1.42, z, 2.2, .1) for z in (-49, -42, -35)]; [lampada(x, z) for x, z in ((-22, -27), (-18, -23), (-17, -18), (-9, -13))]
    # floor to dance on, with lamps strung across
    box('planks', (0, -.03, -3), (9, .09, 7), solid=False); deck(0, -3, 9, 7, .06); posts = [(-9.4, -10.4), (9.4, -10.4), (9.4, 4.4), (-9.4, 4.4)]
    for x, z in posts: tube('timber', (x, -.2, z), (x, 4.3, z), .07, 8); rod(x, 1.6, z, .09, 1.6, 'wood')
    P = [(x, 4.2, z) for x, z in posts]; [string_lights(P[a], P[b], n, .55) for a, b, n in ((0, 1, 16), (1, 2, 13), (2, 3, 16), (3, 0, 13), (0, 2, 20), (1, 3, 20))]
    # the stage
    with at(0, 0, 8.6, 0):
        box('timber', (0, .26, 0), (6, .28, 2.6)); deck(0, 0, 6, 2.6, .54); box('neona', (0, .42, -2.62), (5.9, .012, .006), solid=False); prop('mesa_dj', 0, .54, .4, 180); solid(0, 1., .4, .95, .5, .4, 'metal')
        for s in (-1, 1): [prop('coluna', s * 4.9, y, -1.2, 180 - s * 12) for y in (.54, 1.84)]; solid(s * 4.9, 1.6, -1.2, .34, 1.3, .3, 'metal'); tube('bark', (s * 5.8, 0, -2.4), (s * 5.8, 3.5, -2.4), .08, 8); tube('bark', (s * 5.8, 0, 2.4), (s * 5.8, 3.5, 2.4), .08, 8)
        box('white', (0, 2.1, 2.56), (5.6, 1.4, .03)); neon('MUSSULO', 0, 2.3, 2.5, .8, 'neonc', -1, 1.05); roof('thatch', 6.3, 2.9, 3.5, 1.3, .5)
        for i, x in enumerate((-4, -2, 0, 2, 4)): tube('dark', (x, 3.5, -2.3), (x, 3.2, -2.4), .10, 9, True); tube(['neonm', 'neona', 'neonc', 'neona', 'neonm'][i], (x, 3.195, -2.41), (x, 3.185, -2.42), .085, 9, True)
    # the house, with its verandah to the back of the stage
    import bairro as B
    with at(0, 0, 22, 180): B.lar(12, 4.6, 'caiado', 3.3, -1.2, back=True, luz='lampw'); B.varandim(12, 4.6, 3.3, 2.6); [tube('lantern', (x, 2.6, 6.6), (x, 2.8, 6.6), .07, 9, True) for x in (-7, 0, 7)]
    # the bar, and the fire where the fish is
    with at(-19, 0, 1.5, 90):
        box('walnut', (0, .55, 0), (3.6, .55, .3)); box('marble', (0, 1.12, .02), (3.75, .025, .4), solid=False); box('neona', (0, .16, .315), (3.5, .012, .006), solid=False); solid(0, .55, 0, 3.75, .6, .4, 'wood'); box('walnut', (0, .5, -2.2), (3.4, .5, .28)); box('marble', (0, 1.02, -2.2), (3.45, .02, .32), solid=False); [prop('garrafas', x, 1.04, -2.2) for x in (-2.2, 0, 2.2)]; [prop('banco', -2.9 + i * 1.15, 0, .95) for i in range(6)]
        for x in (-3.9, 3.9):
            for z in (-2.7, .8): tube('bark', (x, -.2, z), (x, 2.7, z), .08, 8); rod(x, 1.3, z, .09, 1.3, 'wood')
        with at(0, 0, -.95, 0): roof('thatch', 4.2, 2.3, 2.6, 1.4, .5)
        [(tube('dark', (x, 2.7, 0), (x, 2.2, 0), .005, 4), tube('lantern', (x, 2.04, 0), (x, 2.2, 0), .06, 8, True)) for x in (-2.6, 0, 2.6)]
    prop('grelha', 20, g(20, -7), -7, -90); solid(20, .5, -7, .5, .5, .8, 'metal'); K.table(23, -7, 90, 1.6, .45); prop('panela', 23, .76, -8, 0, .8); prop('geleira', 24.6, 0, -4.6, 20); lampada(21.6, -10); tube('ember', (20, .82, -7), (20, .84, -7), .3, 10, True)
    # tables with lamps, sofas on the sand, umbrellas by the water
    for x, z in ((13.5, -5), (14.6, 0), (13.2, 4.6), (17.6, 3.2), (18.6, -1.6), (-13.4, -7), (-13.8, 6.8), (24, 3)): table_(x, z, .46, g(x, z), 'cwhite'); [chair_(x + .95 * np.sin(a), z + .95 * np.cos(a), a * 57.3 + 180, g(x, z)) for a in (.5, 2.6, 4.7)]; tube('lantern', (x, .74, z), (x, .92, z), .05, 8, True)
    for x, z, r in ((-31, -8, 90), (-31, -3, 90), (-26.4, -10.6, 0), (-31, 9, 90), (-27, 13.4, 180)): sofa(x, z, r, 1.1, g(x, z), 'cream')
    for x, z in ((-28.4, -5.6), (-28.2, 9.4)): box('rug', (x, g(x, z) + .012, z), (2.6, .008, 3.0), solid=False); box('walnut', (x, .24, z), (.55, .03, .8)); tube('lantern', (x, .27, z), (x, .52, z), .06, 8, True)
    for x, z in ((-8, -22), (2, -23), (12, -22.4), (22, -22.6), (-36, -21)):
        _p(x, z, g(x, z)); [prop('espreguicadeira', x + s * 1.05, g(x + s, z), z, 180) for s in (-1, 1)]; [solid(x + s * 1.05, g(x, z) + .25, z, .30, .25, .95, 'wood') for s in (-1, 1)]
    x0, z0 = -44., -12.; y = g(x0, z0); [box('stone', (x0 + np.cos(a) * .72, y + .07, z0 + np.sin(a) * .72), (.14, .11, .12), a * 57 + 13, solid=False) for a in np.arange(0, 6.2, .63)]; tube('ember', (x0, y + .03, z0), (x0, y + .06, z0), .5, 12, True); solid(x0, y + .2, z0, .55, .3, .55, 'stone')
    for a in (30, 150, 265): q = np.radians(a); c = np.array([x0 + 2.1 * np.cos(q), y + .17, z0 + 2.1 * np.sin(q)]); d = np.array([-np.sin(q), 0, np.cos(q)]) * .95; tube('bark', c - d, c + d, .20, 11, True); solid(*c, .95, .18, .20, 'wood', np.arctan2(-d[2], d[0]))
    [lampada(x, z) for x, z in ((-24, -14), (-35, 2), (-24, 17), (12, -11), (26, -11), (26, 9), (-38, -18))]
def traseiras():
    """Behind a fence of palm leaves: the store, the generator, and the shed for boats, which is always shut tonight."""
    for z0, z1 in ((-14, -2.2), (.2, 24)): box('thatch', (30, .85, (z0 + z1) / 2), (.07, .95, (z1 - z0) / 2)); [tube('bark', (30, -.2, z), (30, 2, z), .05, 6) for z in np.arange(z0, z1 + .1, 2.4)]
    box('thatch', (34, .85, -14), (4, .95, .07)); box('thatch', (38, .85, 26), (8, .95, .07))
    with at(37, -.02, 20.4, 180): hut(2.8, 2.2, 2.5, gaps_n=[(-.6, .6, 0, 2.1)], m='planks'); K.shelf(-1.6, -1.6) if 0 else None; prop('caixa', -1.8, .05, -1.2, 12); prop('geleira', 1.6, .05, -1.2, -8); K.bulb(0, 2.0, 0)
    prop('gerador', 44, g(44, 22), 22, 90); solid(44, .6, 22, 1.0, .6, .6, 'metal'); prop('tambor', 46, g(46, 23.4), 23.4); solid(46, .4, 23.4, .3, .45, .3, 'metal'); lampada(42, 19)
    # the shed
    with at(49, -.02, 7, 0):
        hut(5.2, 3.6, 2.9, gaps_e=[(-1.0, .2, 0, 2.1)], gaps_n=[(-3.4, -2.2, 1.2, 1.9)], m='planks'); leaf(-5.2, .2, 90, 1.2, 2.05, 'madeira', 1, lock='barracao', name='barracao')
        K.table(1.6, 2.3, 0, 1.3, .45); box('dark', (1.0, .86, 2.4), (.12, .08, .08), solid=False); tube('forja', (3.9, .5, 2.4), (3.9, .62, 2.4), .24, 10, True); box('brick', (3.9, .25, 2.4), (.45, .25, .45)); K.bulb(1.6, 2.1, 1.6); prop('banco', 1.6, .05, 1.3); box('canvas', (3.8, .34, -2.4), (.95, .06, .45)); box('oldwood', (3.8, .16, -2.4), (.98, .14, .48)); prop('canoa', -1.8, .05, -2.2, 90, .8); prop('balde', .2, .05, 2.9)
    [prop('canoa', x, g(x, z) - .04, z, r) for x, z, r in ((40, -20, 14), (46, -21, -8), (52, -19.5, 22))]; [solid(x, g(x, z) + .25, z, .42, .3, 2.4, 'wood', np.radians(r)) for x, z, r in ((40, -20, 14), (46, -21, -8), (52, -19.5, 22))]
    with at(60, -.02, 18, 90): hut(2.6, 2.2, 2.3, gaps_s=[(-.5, .6, 0, 2.0)], m='planks', top='thatch'); K.bulb(0, 1.9, 0)
def build():
    embarcadouro(); wreck(); festa(); traseiras()
    for x, z, _, s, _ in FLORA['coqueiro']: rod(x, g(x, z) + 3, z, .17 * s, 3.2, 'wood')
    P = np.array([(-420, WATER, -204), (-420, WATER, 420), (420, WATER, 420), (420, WATER, -204)], float); K.quad('sea', P, np.array([0, 1., 0]), P[:, [0, 2]] / 3)

PLACE = dict(build=build, H=3.4, sun=(.38, .60, .52), sunE=.42, sunC=(.70, .84, 1.), sky=(.016, .017, .027), scale=4., look=(.40, 3.2, .08, .10, 1.0), backdrop=4, shadow=[0, 2, 4, 76, 60], inside=(-72, 72, -222, 44), heavy=(0, 1.7, 0, 0), cell=.4, reach=24., fog=(.013, .014, .021, .0030), water=WATER,
    zones=[(43.8, 54.2, 3.4, 10.6, 1), (-72, 72, -30, 46, 2), (-70, 70, -230, -200, 3), (-500, 500, -500, 500, 0)], eyes=[(0, 1.8, -60), (48, 1.7, 7), (-6, 1.9, -12), (0, 1.8, -207)], roofs=[(43.8, 54.2, 3.4, 10.6), (34.2, 39.8, 18.2, 22.6), (-12, 12, 17.4, 26.6)],
    ground=ground, extent=(-90, 126, -230, 62, 2.), groundpx=1024, splat=splat, splatpx=768, layers=['sand', 'mud', 'moss'], tiles=['sand', 'mud', 'moss', 'bark'], tints=[(.92, .89, .86), (1, 1, 1), (.8, .9, .7)], flora=FLORA, floraextent=(-90, 126, -230, 62), soil=(.42, .34, .24), nightground=True, music=[0, 2.0, 7.4], beams=[[x, 3.2, 6.2] for x in (-4, -2, 0, 2, 4)],
    sources=[dict(kind='mar', at=[0, -.8, 48], r=40), dict(kind='mar', at=[0, -.8, -203], r=22), dict(kind='fogo', at=[-44, .2, -12], r=9), dict(kind='gerador', at=[44, .5, 22], r=13), dict(kind='grilos', at=[62, 1, 18], r=20), dict(kind='gente', at=[0, 1.2, -4], r=16)],
    probes=[dict(box=(-70, 70, -28, 40), step=2.6, ys=(.4, 1.5, 3.6, 8.)), dict(box=(44, 54, 3.6, 10.4), step=1.1, ys=(.4, 1.3, 2.3)), dict(box=(-11.9, 11.9, 17.5, 26.5), step=1.5, ys=(.5, 1.4, 2.5)), dict(box=(-40, 40, -220, -188), step=3., ys=(.4, 1.6, 4.)), dict(box=(-84, 120, -186, -30), step=12., ys=(0., 4.))],
    far=lambda c: np.where((c[:, 2] < -198) & (c[:, 2] > -222), 5., 1.) * np.where((c[:, 2] < -230) | (np.abs(c[:, 0]) > 80), .4, 1.))
