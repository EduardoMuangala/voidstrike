"""The forest camp at 22:20. The same place, lit all over again: a thin moon, lamps on the generator, paraffin in the village.

What hangs on the generator goes out with it; lanterns and fires burn on. Between one light and the next it stays dark, and that is the way in.
"""
import numpy as np
import level as K, maiombe as D
from level import MAT, T, at, box, tube, rod
g = D.g

MAT['poste'] = T((.8, .8, .8), rough=.5, kind=2, emit=(30., 16.5, 6.6), boost=30.)
MAT['petroleo'] = T((.8, .8, .8), rough=.5, kind=7, emit=(24., 11., 3.2), boost=5.)
K.MATS += ['poste', 'petroleo']
MAT['bulb']['boost'] = 14.; MAT['lampw']['boost'] = 7.; MAT['ember'].update(kind=7, boost=1.3)

def shade(x, y, z, m='poste'):
    """A bulb under a tin plate."""
    tube('dark', (x, y + .05, z), (x, y + .30, z), .008, 5); K.cone('zinc', (x, y + .05, z), (x, y + .15, z), .19, .04, 12); tube(m, (x, y - .06, z), (x, y + .06, z), .05, 10, True)
def pole(x, z, turn, h=3.5):
    """A stake with an arm; the lamp hangs from its end."""
    y = g(x, z)
    with at(x, y, z, turn): tube('bark', (0, -.3, 0), (0, h + .35, 0), .065, 8); rod(0, 1.5, 0, .08, 1.5, 'wood'); tube('oldwood', (0, h + .20, 0), (0, h + .28, 1.0), .032, 6); tube('oldwood', (0, h - .30, 0), (0, h + .22, .55), .022, 5); shade(0, h - .08, .92)
def lantern(x, y, z):
    """Paraffin, glass and a wire to hang it by."""
    tube('dark', (x, y - .13, z), (x, y - .09, z), .07, 10, True); tube('petroleo', (x, y - .09, z), (x, y + .06, z), .042, 10); tube('dark', (x, y + .06, z), (x, y + .12, z), .055, 10, True); tube('dark', (x, y + .12, z), (x, y + .32, z), .005, 4)
def stake(x, z, h=1.75):
    y = g(x, z); tube('bark', (x, y - .3, z), (x, y + h + .28, z), .045, 7); tube('oldwood', (x, y + h + .24, z), (x + .34, y + h + .30, z), .02, 5); lantern(x + .30, y + h - .04, z); rod(x, y + 1., z, .06, 1., 'wood')
def cable(a, b, n):
    """Bulbs on a sagging wire."""
    a, b = np.array(a, float), np.array(b, float); at_ = lambda t: a + (b - a) * t - np.array([0, 2.2 * t * (1 - t), 0]); P = [at_(t) for t in np.linspace(0, 1, 13)]; [tube('dark', p, q, .008, 4) for p, q in zip(P[:-1], P[1:])]
    for t in (np.arange(n) + .5) / n: p = at_(t); tube('dark', p, p - [0, .10, 0], .014, 6); tube('bulb', p - [0, .19, 0], p - [0, .10, 0], .034, 8, True)

# where the camp has put its lamps: x, z, and which way the arm points
POLES = ((-33.2, -3.6, -90), (-38.8, -27.6, 90), (-18.0, 18.6, 200), (-27.4, 25.8, 20), (29.0, 35.2, 90), (4.0, 44.6, 0), (-50.0, -58.0, -90), (17.4, 32.4, -60), (-8.0, 24.4, 0), (15.0, 6.6, 20), (26.0, 16.2, 0))
STAKES = ((27.6, -63.4), (36.6, -63.2), (22.4, -4.2), (13.2, -57.2))
def camp():
    D.camp()
    for p in POLES: pole(*p)
    for p in STAKES: stake(*p)
    # over the tables, on the veranda, under the roof of the generator, over the door of the store
    with at(4.5, 1.3, 14.5, 8): [K.bulb(x, 1.95, 0) for x in (-1.7, 1.7)]
    with at(12, 2.35, 39, 0): shade(-2.9, 2.15, -2.9, 'bulb'); shade(3.0, 2.15, -2.9, 'bulb'); shade(2.75, 2.05, 3.4, 'bulb')
    with at(0, 1.6, 47.2, 0): K.bulb(.2, 1.9, -.6)
    with at(33, 1.7, 31, -10): K.bulb(-1.2, 1.75, 0); K.bulb(1.8, 1.75, 0)
    with at(-9.5, 1.12, 6.6, 12): shade(3.35, 2.35, 0)
    for x, z, y, r in ((20, 12, 1.35, 90), (24.5, 21.8, 1.45, 90)):
        with at(x, y, z, r): shade(0, 2.15, -2.75)
    cable((4.0, g(4, 19) + 4.0, 19.2), (12, 5.0, 35.4), 6)
    lantern(-44, 7.55, 13)
    for kind, x, z, r in D.VILLAGE:
        hz = dict(bar=3.4, shop=3.2).get(kind, 2.6)
        with at(x, .66, z, r): lantern(0, 1.95, 0); lantern(-1.2, 1.95, hz + .35); (lantern(2.6, 1.95, .2) if kind == 'bar' else None)

PLACE = dict(D.PLACE, build=camp, sun=(-.46, .62, .42), sunE=.15, sunC=(.62, .80, 1.), sky=(.0075, .0105, .0180), scale=3., look=(.34, 3.4, .10, .10, .95), backdrop=9, fog=(.0065, .0088, .0125, .0075), nightground=True, lampspp=8,
             sources=[*D.PLACE['sources'], dict(kind='fogo', at=[32.6, 1.0, -60.2], r=9)], tints=D.PLACE['tints'])
