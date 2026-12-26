"""Rangel, Luanda, a little before eight in the evening: earth streets between low houses, poles with numbers on them, a health post, a bakery, and
behind a locksmith's that closes at six a hall where something is melted.

+z is north, +x is west. The avenue lies in the south; a passage leads up to the street of the fountain."""
import numpy as np
import level as K, venda, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, bulb, table, bench, smooth as sm, value

R = np.random.default_rng(53)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); return -.03 + (.06 * value(x / 5., z / 5., 1) + .03 * value(x / 1.4, z / 1.4, 2)) * (z > -22.5)
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); return np.stack([np.clip(1.0 + .4 * n, 0, 1), np.clip(.15 - .7 * n, 0, 1), np.clip(sm(.5, .8, value(x / 5, z / 5, 12) + .4 * n), 0, 1) * .7], -1)
row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
FLORA = dict(acacia=row([(-30.4, -13.2), (10.6, 23.2)], .8, 1.0), coqueiro=row([(-15.6, 13.0), (31.6, -15.6)], .8, .95), folha=row([(-29.0, -12.4), (-17, 12.2), (11.8, 24.0), (30.2, -17.0), (8.6, 21.4)], .6, .95), arbusto=row([(-27.2, -14.8), (-14.4, 14.6), (32.4, -14.0)], .5, .8), moita=row([(-24, 4), (-10, 3.8), (3.4, -11), (4.2, -18), (15.6, 12), (19.2, 26), (-33, -3), (33, 3.4), (-7.6, 26.4)], .5, .9))
# the poles of the three lines, as they are numbered: x, z, height, turn
POLES = dict(A1=(-6.6, 6.0, 7.2, 90), A2=(-6.6, 15.0, 7.2, 90), A3=(-6.6, 24.6, 7.2, 90), B1=(-10.6, -4.5, 7.2, 0), B2=(-21.0, -4.5, 7.2, 0), B3=(-31.4, -4.5, 7.2, 0), C1=(12.6, 3.5, 7.2, 0), C2=(15.4, 12.4, 7.2, 90), C3=(15.4, 23.6, 7.2, 90))
PT = (-1.6, -7.4)

def streets():
    B.rua(-100, 100, -30.4, -23.4); B.passeio(-100, 100, -33.6, -30.45, y=.12); [B.passeio(a, b, -23.35, -20.6, y=.12) for a, b in ((-100, 4), (9.4, 100))]
    B.poste(1.6, -21.6, 7.8, True, 180, 'sodium'); B.poste(26, -21.6, 7.8, True, 180, 'sodium'); B.poste(-26, -21.6, 7.8, True, 180, 'sodium'); B.rede([(-58, -21.6, 7.8, 0), (-26, -21.6, 7.8, 0), (1.6, -21.6, 7.8, 0), (26, -21.6, 7.8, 0), (58, -21.6, 7.8, 0)], .6)
    for k, (x, z, h, r) in POLES.items(): B.poste(x, z, h, True, r, 'sodium' if k in ('A1', 'A3', 'B1', 'B3', 'C1', 'C3') else None); box('cyellow', (x + (.13 if r else 0), 1.75, z - (0 if r else .13)), ((.006, .16, .12) if r else (.12, .16, .006)), solid=False)
    for l in 'ABC': B.rede([(PT[0], PT[1], 5.4, 0)] + [POLES[l + str(i)] for i in (1, 2, 3)], .5)
    # the transformer in its hut, humming
    with at(PT[0], 0, PT[1], 0): box('dirty', (0, 1.5, 0), (1.5, 1.5, 1.3), skip='d'); box('concrete', (0, 3.05, 0), (1.7, .06, 1.5), solid=False); box('steel', (0, 1.05, 1.32), (.55, 1.0, .03), solid=False); box('cyellow', (0, 1.55, 1.36), (.16, .15, .006), solid=False); [box('dark', (-1.0 + i * .12, 2.4, 1.31), (.025, .28, .02), solid=False) for i in range(17)]; tube('steel', (0, 3.1, 0), (0, 5.6, 0), .07, 8); box('oldwood', (0, 5.3, 0), (.8, .05, .05), solid=False)
    # the fountain
    box('azulejo', (-17.4, .75, 1.6), (.7, .7, .28)); box('stone', (-17.4, .22, .95), (.8, .20, .42)); tube('brass', (-17.4, 1.0, 1.32), (-17.4, 1.0, 1.12), .02, 6, True); [prop('jerrican', x, .0, z, a) for x, z, a in ((-16.2, 1.0, 20), (-16.0, 1.6, 70), (-18.7, .8, -30))]

def posto():
    """The health post: a waiting room, a ward with beds, and a white chest that must never get warm, with fourteen small bottles in it."""
    with at(21.0, .10, -10.6, 0):
        w, d = 8.2, 5.4; k = dict(t=.09, m='caiado', h=3.1, foot='cblue'); venda.shell(w, d, 3.1, 'caiado', 'cblue', front=[(-1.0, 1.0, 0, 2.2), (-6.6, -4.4, .95, 2.2), (3.4, 6.4, .95, 2.2)], back=[(5.9, 6.9, 0, 2.05), (-5.0, -3.4, 1.2, 2.1)], floor='floor'); deck(0, 0, w, d, .04)
        wall('x', .6, -8.1, 8.1, [(-.6, .5, 0, 2.1), (5.6, 6.6, 0, 2.1)], **k); wall('z', 3.0, -5.3, .5, [(-2.4, -1.4, 0, 2.1)], **k); [frame('x', .6, a, b, 2.1, 'white') for a, b in ((-.6, .5), (5.6, 6.6))]; frame('z', 3.0, -2.4, -1.4, 2.1, 'white'); window('x', d, -6.6, -4.4, .95, 2.2, 1, 'white'); window('x', d, 3.4, 6.4, .95, 2.2, 1, 'white')
        # waiting room
        [bench(x, z, r, 1.2) for x, z, r in ((-5.4, 1.1, 0), (-7.6, 3.2, 90), (-2.6, 1.1, 0))]; box('walnut', (2.7, .55, 2.6), (.3, .55, 1.2)); box('marble', (2.7, 1.12, 2.6), (.34, .02, 1.25), solid=False); chair(3.6, 2.6, -90); box('cred', (0, 2.62, 5.55), (.42, .13, .02), solid=False); box('cred', (0, 2.62, 5.55), (.13, .42, .02), solid=False)
        # ward
        for i, x in enumerate((-7.2, -5.2, -3.2, -1.2)): box('cwhite', (x, .42, -4.0), (.46, .08, .98)); box('cream', (x, .53, -4.0), (.44, .05, .95), solid=False); box('cushion', (x, .60, -4.75), (.30, .05, .18), solid=False); [tube('steel', (x + a * .44, 0, -4.9), (x + a * .44, 1.0, -4.9), .018, 5) for a in (-1, 1)]; [tube('steel', (x + a * .44, 0, -3.05), (x + a * .44, .5, -3.05), .018, 5) for a in (-1, 1)]
        # the cold chest: a lid with a window, fourteen small bottles, a thermometer with a red line, a small green lamp, and the battery beside it
        box('white', (5.0, .43, -3.4), (.68, .43, .42)); box('steel', (5.0, .88, -3.4), (.70, .02, .44), solid=False); box('steel', (5.0, .03, -3.4), (.66, .03, .40), solid=False)
        for i in range(14): x = 4.62 + (i % 7) * .125; z = -3.56 + (i // 7) * .22; tube('glassy', (x, .90, z), (x, .985, z), .021, 9, True); tube('cwhite', (x, .915, z), (x, .955, z), .0222, 9); tube(['cred', 'cblue'][i % 2], (x, .985, z), (x, 1.003, z), .015, 9, True)
        [box('steel', c, h, solid=False) for c, h in (((5.0, 1.05, -3.80), (.68, .012, .012)), ((5.0, 1.05, -3.00), (.68, .012, .012)), ((4.33, 1.05, -3.4), (.012, .012, .40)), ((5.67, 1.05, -3.4), (.012, .012, .40)))]; box('glassy', (5.0, 1.045, -3.4), (.66, .004, .39), solid=False)
        tube('cwhite', (5.0, .56, -2.975), (5.0, .56, -2.955), .085, 22, True); box('cred', (5.045, .60, -2.952), (.004, .024, .002), solid=False); box('dark', (4.985, .575, -2.951), (.030, .004, .002), solid=False); box('sign', (5.35, .62, -2.975), (.05, .02, .006), solid=False); box('cwhite', (4.62, .60, -2.975), (.14, .10, .004), solid=False)
        box('dark', (5.98, .16, -3.4), (.18, .14, .14)); [tube(m, (5.98 + a, .30, -3.4), (5.66, .34, -3.32), .010, 6) for m, a in (('cred', -.08), ('dark', .08))]; chair(6.6, -3.2, -90); box('white', (7.6, .9, -4.6), (.4, .9, .4))
        for x, z in ((-4.6, 3.2), (0, 3.2), (-4.4, -2.0), (5.4, -1.4)): K.lamp(x, z, True, 'x', 3.1)
        B.telhado(w, d, 3.16, 'caiado', True, False, True); leaf(5.9, -d, 0, 1.0, 2.05, 'branca', -1, name='posto')
    # the shed with the generator, behind
    with at(29.6, .04, -18.4, 0): [box('zinc', c, h) for c, h in (((0, 1.2, -1.3), (1.5, 1.2, .04)), ((1.5, 1.2, 0), (.04, 1.2, 1.3)), ((-1.5, 1.2, 0), (.04, 1.2, 1.3)))]; box('zinc', (0, 2.42, .1), (1.7, .03, 1.6), 0, solid=False); prop('gerador', 0, 0, -.2, 0); solid(0, .5, -.2, .9, .5, .5, 'metal'); prop('jerrican', 1.0, 0, .7, 30)
    room('concrete', None, 12.8, 33.6, -20.4, -16.0, y=.04); B.estendal((14.0, 2.1, -17.6), (20.4, 2.1, -17.4), 6); wall('z', 33.7, -20.5, -4.9, h=2.4, t=.1, m='block', foot=None); wall('x', -20.5, 9.5, 33.7, [(26.2, 27.6, 0, 2.2)], h=2.4, t=.1, m='block', foot=None); wall('z', 9.6, -20.5, -5.0, [(-18.4, -17.0, 0, 2.2)], h=2.4, t=.1, m='block', foot=None); wall('x', -5.1, 9.6, 12.7, h=2.4, t=.1, m='block', foot=None); wall('x', -5.1, 29.3, 33.7, h=2.4, t=.1, m='block', foot=None)

def fundicao():
    """In front a locksmith's with its roller down. Behind it a hall without a sign, with a crucible under a hood and shelves full of the same face."""
    with at(27.0, .06, 18.0, -90):
        # local: +x is north, +z is east, towards the alley. The shop takes the front third
        w, d = 8.4, 7.6; k = dict(t=.09, m='brick', h=3.8, foot=None); venda.shell(w, d, 3.8, 'dirty', None, front=[(-5.4, -2.2, 0, 2.7), (3.4, 4.4, 0, 2.1)], back=[(-6.0, -4.6, 2.3, 3.1), (1.6, 3.0, 2.3, 3.1)], right=[(-5.2, -3.8, 0, 2.3)], floor='concrete'); deck(0, 0, w, d, .04)
        wall('x', 2.6, -8.3, 8.3, [(-1.2, 0, 0, 2.2)], **k); frame('x', 2.6, -1.2, 0, 2.2, 'steel'); wall('z', 1.8, 2.7, 7.5, [(4.4, 5.4, 0, 2.1)], **k)
        with at(-3.8, 0, d - .05, 0): B.persiana(0, 1.58, 2.64, 'crust')
        box('crust', (-3.8, 1.35, d - .10), (1.6, 1.35, .012), solid=False, skip='f'); solid(-3.8, 1.35, d, 1.6, 1.35, .08, 'metal')
        # the shop: a bench with a vice, gates that nobody has fetched
        box('oldwood', (-4.6, .86, 3.2), (2.4, .05, .36)); [box('oldwood', (x, .42, 3.2), (.06, .42, .30), solid=False) for x in (-6.8, -4.6, -2.4)]; box('steel', (-3.4, 1.0, 3.2), (.10, .10, .2), solid=False); [tube('dark', (-7.9 + i * .13, .05, 6.9), (-7.9 + i * .13, 2.0, 7.2), .012, 4) for i in range(12)]; solid(-7.2, 1, 7.0, .8, 1, .2, 'metal'); prop('tambor', .8, 0, 6.6, 10); solid(.8, .44, 6.6, .3, .44, .3); bulb(-3.8, 2.6, 5.0)
        # the furnace, its hood, and what glows in it
        box('brick', (5.6, .55, -5.2), (1.25, .55, 1.15)); tube('stone', (5.6, 1.1, -5.2), (5.6, 1.62, -5.2), .62, 18); tube('forja', (5.6, 1.50, -5.2), (5.6, 1.56, -5.2), .50, 18, True); cone('metal', (5.6, 2.35, -5.2), (5.6, 3.3, -5.2), 1.15, .28, 16); tube('metal', (5.6, 3.3, -5.2), (5.6, 5.6, -5.2), .28, 12); box('forja', (5.6, .55, -4.04), (.42, .16, .012), solid=False); box('metal', (3.2, .8, -6.8), (.7, .8, .4)); box('sign', (3.2, 1.3, -6.38), (.05, .02, .006), solid=False); [tube('black', (3.2 + i * .1, 1.6, -7.0), (5.0 + i * .1, 3.4, -7.4), .03, 6) for i in range(3)]
        # tables with moulds, a rack with thirty masks that wait for their gold
        for x, z in ((-1.8, -2.8), (-1.8, -5.6)): box('oldwood', (x, .80, z), (1.7, .04, .55), solid=False); [box('oldwood', (x + a * 1.6, .39, z + b * .48), (.05, .39, .05), solid=False) for a in (-1, 1) for b in (-1, 1)]; solid(x, .6, z, 1.7, .22, .55, 'wood'); [box('cream', (x - 1.25 + i * .62, .93, z + .1 * (i % 2)), (.24, .09, .19), 7 * i, solid=False) for i in range(5)]
        for y in (.5, 1.15, 1.8, 2.45): box('oldwood', (-8.0, y, -3.6), (.26, .02, 2.9), solid=False)
        solid(-8.0, 1.3, -3.6, .28, 1.3, 2.9, 'wood'); [prop('taca', -7.95, .72 + .65 * i, -6.1 + j * .82, 90, .9) for i in range(3) for j in range(7)]
        box('cream', (7.4, .14, 1.2), (.55, .12, 1.0)); box('cushion', (7.4, .28, 1.9), (.34, .05, .2), solid=False); K.crate(-6.6, 0, 1.6, (.6, .35, .4), 5); K.crate(-5.2, 0, 1.8, (.6, .35, .4), -7); K.crate(-6.5, .72, 1.6, (.6, .35, .4), 2); [bulb(x, 2.7, z) for x, z in ((-1.8, -4.2), (3.4, -1.0), (-6.4, -1.0))]
        B.telhado(w, d, 3.86, 'dirty', False, False, True); box('glassy', (1.0, 3.95, -3.4), (1.1, .03, .8), solid=False); [box('steel', (1.0 + a * 1.14, 4.0, -3.4), (.05, .10, .85), solid=False) for a in (-1, 1)]
        leaf(-w, -5.2, -90, 1.4, 2.25, 'ferro', 1, lock='fundicao', name='fundicao'); leaf(3.4, d, 0, 1.0, 2.05, 'ferro', -1, lock='serralharia', name='serralharia')
    # yard towards the south, with a gate on the alley
    room('concrete', None, 19.4, 34.6, 5.0, 9.5, y=.04); B.muro('z', 19.3, 4.9, 9.5, [(6.4, 8.2, 0, 2.3)], h=2.4); leaf(19.3, 6.4, -90, 1.8, 2.2, 'ferro', 1, lock='fundicao', name='fundicao'); B.muro('x', 4.8, 19.3, 34.6, h=2.4, glass=False); B.muro('z', 34.7, 4.8, 26.6, h=2.6); B.muro('x', 26.6, 19.4, 34.6, h=2.6, m='dirty'); B.carro('candongueiro', 31.6, 7.6, 84, .04); [prop('garrafao', 20.6 + i * .5, .04, 5.6, i * 40) for i in range(3)]; [K.crate(24.2 + i * 1.3, .04, 5.6, (.55, .3, .4), 5 * i, 'planks') for i in range(3)]

def padaria():
    with at(8.2, .08, 7.6, 180):
        w, d = 4.0, 3.6; venda.shell(w, d, 3.0, 'ocre', 'white', front=[(-1.6, -.5, 0, 2.15), (.3, 3.0, .95, 2.15)], back=[(-3.2, -2.2, 0, 2.05)], floor='floor'); deck(0, 0, w, d, .04); window('x', d, .3, 3.0, .95, 2.15, 1, 'white'); box('walnut', (.8, .52, 1.4), (2.2, .52, .3)); box('marble', (.8, 1.06, 1.4), (2.25, .02, .34), solid=False)
        [tube('crust', (-.9 + (i % 6) * .42, 1.12 + .09 * (i // 6), 1.35), (-.62 + (i % 6) * .42, 1.12 + .09 * (i // 6), 1.42), .055, 7, True) for i in range(11)]; box('brick', (1.6, 1.1, -2.7), (1.7, 1.1, .8)); box('forja', (1.6, 1.05, -1.885), (.42, .16, .012), solid=False); [box('oldwood', (-3.7, y, -.6), (.22, .02, 1.4), solid=False) for y in (.6, 1.1, 1.6)]; solid(-3.7, .9, -.6, .24, .9, 1.4, 'wood'); [tube('crust', (-3.75, y + .07, -1.7 + i * .28), (-3.55, y + .07, -1.6 + i * .28), .05, 6, True) for y in (.6, 1.1, 1.6) for i in range(8)]; [bulb(x, 2.2, .6) for x in (-1.6, 1.6)]; B.telhado(w, d, 3.06, 'ocre', True, True, False); box('zinc', (0, 2.66, d + .7), (3.9, .02, .68), solid=False); [tube('oldwood', (s * 3.8, 0, d + 1.25), (s * 3.8, 2.66, d + 1.25), .035, 6) for s in (-1, 1)]
def bento():
    """The electrician's: one room and more cable than anybody could need."""
    with at(9.6, .06, 16.4, 0):
        w, d = 3.4, 2.8; venda.shell(w, d, 2.8, 'agua', None, front=[(-.5, .6, 0, 2.08), (1.3, 2.5, 1.0, 1.9)], left=[(-1.0, .2, 1.0, 1.9)], floor='floor'); deck(0, 0, w, d, .04); box('oldwood', (-1.4, .84, -2.1), (1.7, .04, .42)); [box('oldwood', (x, .42, -2.1), (.05, .42, .36), solid=False) for x in (-2.9, .1)]; solid(-1.4, .5, -2.1, 1.7, .4, .42, 'wood'); [cone(['black', 'cred', 'cblue'][i % 3], (-2.6 + i * .55, .88, -2.2), (-2.6 + i * .55, .98, -2.2), .17, .17, 12) for i in range(5)]
        for y in (1.3, 1.75): box('oldwood', (-1.4, y, -2.62), (1.7, .018, .14), solid=False); venda.goods(-3.0, .2, y + .018, -2.62, .10)
        box('oldwood', (2.6, .22, -1.4), (.55, .22, 1.0)); box('cream', (2.6, .50, -1.4), (.52, .08, .97), solid=False); table(1.2, 1.2, 0, .5, .38); chair(1.2, 1.9, 180); tube('stucco', (1.0, .76, 1.2), (1.0, .88, 1.2), .03, 8, True); tube('vela', (1.0, .88, 1.2), (1.0, .93, 1.2), .012, 6, True); [bulb(x, 2.0, 0) for x in (-1.2,)]; B.telhado(w, d, 2.86, 'agua', False, True, True)

def houses():
    C = lambda x, z, r, *a, **k: _at(x, z, r, lambda: B.casa(*a, **{'lit': .55, 'cool': False, **k}))
    # street of the fountain, both sides
    for x, w, m, k in ((-12.6, 3.8, 'salmao', {}), (-21.4, 4.4, 'cream', dict(door=1.2)), (-30.6, 4.2, 'anil', {})): C(x, 7.6, 180, w, 3.9, m, **k)
    for x, w, m, k in ((-10.0, 5.0, 'barro', {}), (-21.2, 5.4, 'agua', dict(door=-1.5)), (-31.2, 4.2, 'rosa', {})): C(x, -10.2, 0, w, 4.4, m, **k)
    for x, w, m in ((-9.0, 5.6, 'cream'), (-20.6, 5.4, 'ocre'), (-31.0, 4.6, 'dirty')): C(x, -17.0, 180, w, 3.0, m, sides='f') if x != -9.0 else C(x, -17.4, 180, w, 2.7, m, sides='f')
    # street of the church
    for z, w, m, r in ((13.4, 3.9, 'terracotta', 90), (22.0, 4.2, 'caiado', 90)): C(-12.0, z + .9, r, w, 4.2, m)
    C(2.6, 15.2, -90, 3.4, 2.6, 'rosa'); C(2.6, 23.0, -90, 4.0, 2.6, 'cream', door=1.0); C(10.2, 26.8, 180, 4.4, 2.6, 'salmao')
    # the church at the end of it
    with at(-3.4, 0, 34.6, 180): box('caiado', (0, 3.4, 0), (4.6, 3.4, 5.2), skip='d'); box('caiado', (0, 8.2, 3.6), (1.3, 2.4, 1.3), solid=False); cone('terracotta', (0, 10.6, 3.6), (0, 12.6, 3.6), 1.9, .05, 4); box('walnut', (0, 1.5, 5.22), (1.0, 1.5, .03), solid=False); box('window', (0, 4.6, 5.22), (.5, .5, .02), solid=False); box('cwhite', (0, 13.1, 3.6), (.05, .5, .05), solid=False); box('cwhite', (0, 13.2, 3.6), (.26, .05, .05), solid=False)
    C(-13.4, 32.0, 180, 4.6, 3.6, 'ocre'); C(6.6, 33.4, 180, 4.8, 3.6, 'agua'); C(17.0, 32.2, 180, 4.8, 3.6, 'dirty'); C(28, 32.2, 180, 5.6, 3.6, 'barro', sides='f')
    # ends of the street, and across the avenue
    C(-39.4, -.6, 90, 5.2, 4.2, 'cream'); C(39.6, -.4, -90, 5.4, 4.4, 'salmao', sides='f'); C(-39.4, 10.4, 90, 5.0, 4.2, 'agua'); 
    with at(-18, 0, -40.4, 0): B.predio(11, 6.4, 5, 'ocre', 'white', 'f', 'persiana', lit=.45)
    with at(16, 0, -40.4, 0): B.predio(12, 6.4, 4, 'rosa', 'dirty', 'f', 'persiana', lit=.45)
    for x, w, m, k in ((-41, 6., 'cream', dict(shut=1.6)), (36, 6., 'agua', dict(shut=1.6))): C(x, -38.2, 0, w, 4.2, m, **k)
    q = np.random.default_rng(28)
    for s in (-1, 1):
        x = 44
        while x < 96:
            w = q.uniform(5, 8)
            for zz, f in ((-14.4, -1), (-39.8, 1)):
                m = ['caiado', 'ocre', 'cream', 'rosa', 'agua', 'dirty', 'anil'][int(q.integers(7))]; h = 3.2 + 3 * int(q.integers(0, 4)); box(m, (s * (x + w), h / 2, zz), (w - .1, h / 2, 6.1), skip='d', solid=False)
                for i in range(int(w * 2 / 2.6)):
                    for j in range(int(h // 3)): box(['window', 'glass'][int(q.integers(2))], (s * (x + 1.5 + i * 2.6), 1.7 + j * 3, zz + f * 6.12), (.55, .65, .02), solid=False, skip='udnp')
            x += 2 * w
    B.longe([(-34, 50, 9, 6, 22, 'cream'), (10, 54, 8, 6, 27, 'caiado'), (44, 40, 8, 6, 19, 'ocre'), (-56, 24, 8, 7, 24, 'dirty'), (56, 12, 8, 7, 21, 'caiado')], True)
    [prop('tambor', x, g(x, z), z, 10) for x, z in ((-26.0, 2.6), (3.9, 12.0), (14.0, 25.6))]; [solid(x, .44, z, .3, .44, .3) for x, z in ((-26.0, 2.6), (3.9, 12.0), (14.0, 25.6))]; [box('cgreen', (x, .55, z), (.95, .55, .6), r) for x, z, r in ((-28.2, -4.9, 4), (18.1, 27.2, 0))]; B.carro('jipe', -24.6, -.2, 88); B.carro('candongueiro', 24.6, .4, -90)
    # a wedding table that belongs to everybody: draughts by candlelight
    B.mesa(-2.8, 9.4, .02, 'cwhite', 4, 'cred', 0.); tube('vela', (-2.8, .78, 9.4), (-2.8, .84, 9.4), .014, 6, True); tube('stucco', (-2.8, .70, 9.4), (-2.8, .78, 9.4), .03, 8, True); [B.largo_banco(x, z, r) for x, z, r in ((-14.6, 2.6, 180), (28.6, 2.6, 180))]
def _at(x, z, r, f):
    with at(x, 0, z, r): f()

def build():
    streets(); posto(); fundicao(); padaria(); bento(); houses()
    room('concrete', None, 12.4, 29.4, -5.2, -3.9, y=.08); B.passeio(4.2, 12.4, 2.6, 4.2, 'concrete', .08)
    for i in range(22): x, z = R.uniform(-32, 32), R.uniform(-4, 3); box(['paper', 'card', 'cwhite'][i % 3], (x, g(x, z) + .012, z), (.09, .004, .07), R.uniform(0, 180), 'd', False)
    # walls between the houses, and where it ends
    B.muro('z', 4.2, -20.6, -4.6, h=2.2, m='dirty', glass=False); B.muro('x', -20.6, -36, 4.2, h=2.2, glass=False); wall('x', 11.6, -36, -16.2, h=2.3, t=.1, m='block', foot=None); B.muro('z', 5.3, 11.3, 27.4, h=2.2, glass=False); wall('x', 28.6, 5.3, 15.0, h=2.2, t=.1, m='block', foot=None); wall('x', 13.4, 5.3, 6.2, h=2.2, t=.1, m='block', foot=None); wall('z', 14.2, 4.3, 13.0, h=2.2, t=.1, m='dirty', foot=None); wall('z', 35.0, -4.9, 4.8, h=2.6, t=.1, m='block', foot=None); wall('x', 28.4, 15.0, 19.4, h=2.4, t=.1, m='block', foot=None); wall('x', 11.4, 6.4, 13.8, [], h=2.2, t=.1, m='block', foot=None) if 0 else None
    solid(0, 3, -34, 100, 4, .3, 'edge'); solid(-35.4, 3, 0, .3, 4, 21, 'edge'); solid(35.6, 3, 0, .3, 4, 28, 'edge'); solid(0, 3, 29.8, 36, 4, .3, 'edge')

PLACE = dict(build=build, H=3., sun=(.34, .62, -.52), sunE=.42, sunC=(.70, .84, 1.), sky=(.014, .015, .023), scale=4., look=(.38, 3.2, .08, .10, 1.0), backdrop=1, shadow=[0, 1, -2, 62, 52], inside=(-36, 36, -33.4, 29.8), heavy=(28, 1.6, 18, 0), cell=.34, reach=22., fog=(.014, .013, .016, .0052), dry=True,
    zones=[(12.8, 29.2, -16, -5.2, 1), (19.4, 34.6, 9.6, 26.4, 2), (4.2, 12.2, 4, 11.2, 3), (6.2, 13, 13.6, 19.2, 4), (-90, 90, -90, 90, 0)], eyes=[(-3, 1.9, -1), (20, 1.7, -9), (29, 1.7, 16), (8, 1.7, 7), (9.6, 1.6, 16.4)], roofs=[(12.8, 29.2, -16, -5.2), (19.4, 34.6, 9.6, 26.4), (4.2, 12.2, 4, 11.2), (6.2, 13, 13.6, 19.2)],
    ground=ground, extent=(-42, 42, -36, 38, 1.5), groundpx=512, splat=splat, splatpx=512, layers=['mud', 'sand', 'moss'], tiles=['mud', 'sand', 'moss', 'bark'], tints=[(1.05, .92, .86), (.92, .84, .76), (.8, .9, .7)], flora=FLORA, floraextent=(-42, 42, -36, 38), soil=(.30, .19, .12), nightground=True,
    sources=[dict(kind='gerador', at=[-1.6, 1.4, -7.4], r=9), dict(kind='grilos', at=[-30, 1, -13], r=20), dict(kind='grilos', at=[10, 1, 23], r=16), dict(kind='fogo', at=[31.8, 1.2, 23.6], r=10), dict(kind='gente', at=[-2.8, 1.2, 9.4], r=10)],
    probes=[dict(box=(-35, 35, -33, 29.6), step=2.4, ys=(.4, 1.5, 3.6, 7.)), dict(box=(12.8, 29.2, -16, -5.2), step=1.1, ys=(.5, 1.4, 2.4)), dict(box=(19.4, 34.6, 9.6, 26.4), step=1.1, ys=(.5, 1.4, 2.8)), dict(box=(4.2, 13, 4, 19.2), step=1.2, ys=(.5, 1.4, 2.3))],
    far=lambda c: np.where((c[:, 1] > 4.4) | (c[:, 2] < -33.6) | (c[:, 2] > 29.8), .45, 1.) * np.where(np.abs(c[:, 0]) > 36, .35, 1.) * np.where((np.abs(c[:, 0]) > 46) | (c[:, 2] > 42) | (c[:, 2] < -46), .12, 1.) * np.where(c[:, 1] > 9.4, .6, 1.))
