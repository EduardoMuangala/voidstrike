"""Maianga, Luanda, late on a Saturday afternoon: a square under a big tree, a sewing room on one side, a workshop that has been shut for a year
on the other, and alleys behind the houses by which one can go all the way round.

+z is north, +x is west. The avenue lies in the south, a lane along the block of flats in the north."""
import numpy as np
import level as K, venda, bairro as B
from level import at, box, tube, cone, wall, solid, rod, leaf, deck, prop, chair, room, frame, window, bulb, table, bench, smooth as sm, value

R = np.random.default_rng(29)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); return -.03 + (.035 * value(x / 4., z / 4., 1) + .02 * value(x / 1.3, z / 1.3, 2)) * ((np.abs(x) > 36) | (z > 12.5))
g = lambda x, z: float(ground(x, z))
def splat(x, z):
    """Red earth in the alleys, sand along the walls, something green where a pipe leaks."""
    n = .5 * value(x / 2.3, z / 2.3, 7) + .35 * value(x / .8, z / .8, 8); return np.stack([np.clip(.75 + .5 * n, 0, 1), np.clip(.35 - .9 * n, 0, 1), np.clip(sm(.35, .75, value(x / 5, z / 5, 12) + .4 * n), 0, 1) * .8], -1)
row = lambda P, s0, s1: np.column_stack([np.array(P, float), R.uniform(0, 6.283, len(P)), R.uniform(s0, s1, len(P)), R.random(len(P))])
TREE = (1.0, -3.4)
FLORA = dict(acacia=row([TREE, (-12.6, 10.4), (13.4, -16.8)], 1.0, 1.05), coqueiro=row([(-34.2, -10.4), (33.6, 2.2)], .78, .95), folha=row([(-29.6, -8.8), (-30.4, -16.4), (-36.9, -9.0), (12.2, -17.6), (14.7, -17.4), (13.0, -15.7), (-13.6, 11.3), (-11.6, 11.2)], .6, .95), arbusto=row([(-12.0, 9.4), (14.4, -16.0), (-35.6, -16.2), (39.2, 6.0), (-39.0, 8.4), (41.2, -20.6)], .5, .8), moita=row([(-41.4, -4), (-38.6, 14.4), (41.4, 11), (38.7, -2.2), (-20, 16.6), (24, 16.7), (8, 16.8), (-41.3, -15)], .5, .9))
FLORA['acacia'][0, 3] = 1.55; FLORA['acacia'][1:, 3] = (.92, .86)

ATELIER, OFICINA, BAR, BARBEIRO, EDSON, VIGIA = (-23.2, -12.6, 90), (23.2, -12.4, -90), (-21.4, .2, 90), (21.2, -1.8, -90), (20.6, 4.2, -90), (22.2, 10.0, -90)

def maquina(x, z, r):
    """A sewing machine on its table, with the work still under the needle."""
    with at(x, 0, z, r): table(0, 0, 0, .62, .30, .72); box('black', (.05, .80, 0), (.24, .05, .09), solid=False); box('black', (.22, .95, 0), (.05, .12, .06), solid=False); box('black', (.02, 1.05, 0), (.24, .04, .05), solid=False); box('black', (-.18, .93, 0), (.03, .10, .04), solid=False); tube('steel', (.30, .98, 0), (.33, .98, 0), .07, 10, True); box(['cred', 'cyellow', 'cblue', 'pano'][int(R.integers(4))], (-.30, .75, .04), (.22, .012, .17), 14, solid=False); venda.stool(.02, .55, 'cyellow')
def manequim(x, z, m):
    tube('dark', (x, 0, z), (x, .95, z), .02, 6); tube('dark', (x, .0, z), (x, .02, z), .17, 10, True); cone(m, (x, .62, z), (x, 1.05, z), .30, .15, 12); cone(m, (x, 1.05, z), (x, 1.38, z), .15, .19, 12); cone('cream', (x, 1.38, z), (x, 1.50, z), .17, .05, 12); rod(x, .7, z, .18, .7, 'fabric')
def atelier():
    """The sewing room in front; behind it a kitchen that leads to the yard, and the room with the safe behind the mirror."""
    w, d = 4.6, 5.2; k = dict(t=.09, m='caiado', h=3.0, foot=None); venda.shell(w, d, 3.0, 'rosa', 'white', front=[(-.6, .6, 0, 2.2), (-3.9, -1.5, .9, 2.3), (1.5, 3.9, .9, 2.3)], back=[(2.2, 3.2, 0, 2.05), (-3.2, -1.9, 1.1, 2.0)], floor='floor')
    wall('x', -1.2, -4.5, 4.5, [(-3.6, -2.6, 0, 2.1), (2.2, 3.2, 0, 2.1)], **k); wall('z', .4, -5.1, -1.3, **k); [frame('x', -1.2, a, b, 2.1, 'white') for a, b in ((-3.6, -2.6), (2.2, 3.2))]
    window('x', d, -3.9, -1.5, .9, 2.3, 1, 'white'); window('x', d, 1.5, 3.9, .9, 2.3, 1, 'white'); [tube('dark', (-3.2 + i * .185, 1.1, -d), (-3.2 + i * .185, 2.0, -d), .009, 4) for i in range(8)]; solid(-2.55, 1.55, -d, .65, .45, .05, 'metal')
    [maquina(x, z, r) for x, z, r in ((-2.9, 3.3, 180), (-1.2, 3.3, 180), (2.6, 3.3, 180), (-3.4, .6, 90))]; box('walnut', (1.6, .46, .9), (1.15, .46, .55)); box('timber', (1.6, .94, .9), (1.2, .02, .6), solid=False); [box(m, (1.0 + i * .5, .985, .9 + .1 * (i % 2)), (.20, .025, .26), 12 * i, solid=False) for i, m in enumerate(('cushion', 'pano', 'cwhite'))]
    for y in (.4, .9, 1.4, 1.9): box('oldwood', (4.28, y, .3), (.20, .018, 1.2), solid=False); [tube(['cred', 'cyellow', 'cblue', 'cgreen', 'cwhite', 'pano', 'cushion'][int(R.integers(7))], (4.28, y + .10, -.75 + i * .30), (4.12, y + .10, -.75 + i * .30), .085, 9, True) for i in range(8)]
    solid(4.28, 1.0, .3, .22, 1.0, 1.2, 'wood'); manequim(-4.0, 4.3, 'cred'); manequim(3.7, 4.2, 'cushion'); tube('steel', (-4.35, 1.75, -.9), (-4.35, 1.75, 2.3), .014, 6); [box(m, (-4.35, 1.32, -.7 + i * .27), (.17, .42, .03), solid=False) for i, m in enumerate(('cwhite', 'cred', 'cyellow', 'cushion', 'cwhite', 'cblue', 'pano', 'cgreen', 'cwhite', 'cyellow', 'cred'))]
    K.picture(-.6, 1.8, -1.09, .30, .38, 0, ['navy', 'brass', 'cream']); [bulb(x, 2.2, z) for x, z in ((-2, 2.4), (2, 2.2), (-2.2, -3.2), (2.6, -3.2))]
    # the room behind: a mirror as tall as a man, a bed for the nights before a wedding, the safe
    box('walnut', (-1.0, .25, -4.5), (.95, .25, .5)); box('cream', (-1.0, .56, -4.5), (.93, .07, .48), solid=False); box('cushion', (-.3, .66, -4.5), (.18, .05, .34), solid=False); box('walnut', (-4.2, .9, -2.4), (.28, .9, .75)); box('brass', (-3.90, 1.0, -2.4), (.012, .10, .02), solid=False)
    box('brass', (.28, 1.15, -2.7), (.02, 1.0, .55), solid=False); box('glassy', (.255, 1.15, -2.7), (.012, .93, .48), solid=False)
    # the kitchen
    box('white', (3.95, .45, -3.6), (.42, .45, 1.2)); box('marble', (3.95, .92, -3.6), (.45, .02, 1.25), solid=False); box('cwhite', (1.0, .85, -4.6), (.34, .85, .33)); prop('panela', 3.95, .94, -3.2, 20); prop('garrafao', .8, 0, -2.0, 0); table(1.5, -2.4, 0, .5, .4)
    B.telhado(w, d, 3.06, 'rosa', True, True, False); leaf(2.2, -d, 0, 1.0, 2.05, 'tabua', -1, name='quintal'); box('zinc', (0, 2.72, d + .75), (4.4, .02, .72), solid=False); [tube('oldwood', (s * 4.2, 0, d + 1.35), (s * 4.2, 2.72, d + 1.35), .035, 6) for s in (-1, 1)]; [rod(s * 4.2, 1.2, d + 1.35, .06, 1.2, 'wood') for s in (-1, 1)]

def quintal():
    """The yard behind the sewing room: a tap, washing, a gate to the alley."""
    B.muro('z', -38, -17.2, -8, [(-14.0, -12.9, 0, 2.3)], h=2.3); B.muro('x', -17.2, -38, -28.4, h=2.3); B.muro('x', -8, -38, -28.4, h=2.3); leaf(-38, -14.0, -90, 1.1, 2.15, 'ferro', 1, name='quintal')
    room('concrete', None, -37.9, -28.5, -17.1, -8.1, y=.04); B.estendal((-29.4, 2.2, -16.4), (-36.8, 2.2, -14.6), 8); B.estendal((-29.4, 2.1, -9.2), (-36.4, 2.1, -9.6), 7); B.tanque(-36.4, .04, -9.6, 1.0, 'navy'); rod(-36.4, .6, -9.6, .55, .6, 'metal'); prop('balde', -35.2, .04, -9.2); prop('tambor', -37.2, .04, -16.4, 20); solid(-37.2, .5, -16.4, .3, .45, .3); box('concrete', (-30.2, .45, -16.6), (.9, .41, .4)); prop('garrafao', -29.2, .04, -15.9)

def oficina():
    """Shut for a year, says the paint on the roller. There is light under the door."""
    w, d = 4.8, 5.2; venda.shell(w, d, 3.2, 'dirty', None, front=[(-2.6, 2.6, 0, 2.7)], back=[(-3.4, -2.4, 0, 2.05), (1.2, 2.6, 1.3, 2.1)], left=[(-1.0, .2, 1.4, 2.1)], floor='concrete')
    with at(0, 0, d - .06, 0): B.persiana(0, 2.58, 2.64, 'crust')
    box('crust', (0, 1.35, d - .10), (2.6, 1.35, .012), solid=False, skip='f'); [box('dark', (0, y, d - .13), (2.6, .02, .02), solid=False) for y in (.12, 1.3, 2.4)]
    solid(0, 1.35, d, 2.6, 1.35, .08, 'metal'); [tube('dark', (1.2 + i * .2, 1.3, -d), (1.2 + i * .2, 2.1, -d), .01, 4) for i in range(8)]; solid(1.9, 1.7, -d, .7, .4, .05, 'metal'); [tube('dark', (w, 1.4, -1.0 + i * .2), (w, 2.1, -1.0 + i * .2), .01, 4) for i in range(7)]; solid(w, 1.75, -.4, .05, .35, .6, 'metal')
    box('oldwood', (-1.2, .86, -d + .55), (1.0, .05, .36)); [box('oldwood', (x, .42, -d + .55), (.06, .42, .30), solid=False) for x in (-2.0, -.4)]; box('dark', (-1.2, 1.75, -d + .12), (1.0, .42, .02), solid=False); [box('steel', (-2.0 + i * .22, 1.72 + .1 * (i % 3 - 1), -d + .15), (.018, .14, .008), R.uniform(-8, 8), solid=False) for i in range(8)]
    for x, z, n in ((w - .55, 3.6, 5), (w - .6, 2.7, 3), (-w + .55, 3.4, 4)):
        for i in range(n): tube('black', (x + R.uniform(-.04, .04), .02 + i * .2, z), (x, .19 + i * .2, z), .31, 12, True)
        rod(x, n * .1, z, .32, n * .1, 'wood')
    # the table with the plan on it, and where they have been waiting since yesterday
    box('oldwood', (.4, .74, .4), (1.0, .03, .6), solid=False); [box('oldwood', (.4 + a * .9, .36, .4 + b * .5), (.04, .36, .04), solid=False) for a in (-1, 1) for b in (-1, 1)]; solid(.4, .6, .4, 1.0, .16, .6, 'wood'); [venda.stool(x, z, 'cwhite') for x, z in ((-.4, 1.5), (1.2, 1.5), (.4, -.75))]; [tube(['cgreen', 'brass'][i % 2], (.0 + i * .32, .77, .75 - .2 * (i % 2)), (.0 + i * .32, .99, .75 - .2 * (i % 2)), .035, 7, True) for i in range(4)]
    box('cream', (-3.7, .10, -.2), (.55, .09, 1.0)); box('cushion', (-3.7, .22, -.9), (.36, .06, .2), 8, solid=False); box('metal', (3.9, .95, -3.9), (.5, .95, .32)); box('dark', (3.9, .95, -3.57), (.006, .85, .01), solid=False); prop('jerrican', 2.9, 0, -4.5, 40); prop('tambor', 4.2, 0, .8, 20); solid(4.2, .44, .8, .3, .44, .3); [bulb(x, 2.3, z) for x, z in ((.4, .5), (-2.2, -3.4))]
    B.telhado(w, d, 3.26, 'dirty', False, False, True); leaf(-3.4, -d, 0, 1.0, 2.05, 'ferro', -1, name='oficina')
def patio():
    """Behind the workshop: dead cars, drums, and a gate that somebody has oiled."""
    B.muro('z', 38, -17.2, -7.6, [(-13.6, -11.6, 0, 2.3)], h=2.3); B.muro('x', -17.2, 28.4, 38, h=2.3); B.muro('x', -7.6, 28.4, 38, h=2.3); leaf(38, -13.6, -90, 2.0, 2.2, 'ferro', -1, name='oficina')
    room('concrete', None, 28.5, 37.9, -17.1, -7.7, y=.04, h=3); B.carro('candongueiro', 35.6, -15.9, 90, .04); [prop('tambor', x, .04, z, i * 40) for i, (x, z) in enumerate(((29.4, -16.4), (30.1, -16.5), (29.5, -15.7)))]; solid(29.7, .5, -16.2, .65, .46, .6)
    for x, z, n in ((29.2, -8.4, 4), (30.0, -8.3, 2), (36.9, -8.4, 5)):
        for i in range(n): tube('black', (x, .06 + i * .2, z), (x, .23 + i * .2, z), .31, 12, True)
        rod(x, .04 + n * .1, z, .32, n * .1, 'wood')
    box('crust', (33.0, .5, -8.6), (1.3, .42, .5), 6); box('zinc', (33.0, .95, -8.6), (1.4, .02, .6), 4, solid=False)

def barbeiro():
    """Two chairs, two mirrors, and somebody who knows everything about everybody."""
    w, d = 3.0, 3.2; venda.shell(w, d, 2.9, 'anil', 'white', front=[(-2.2, -1.1, 0, 2.15), (-.3, 2.4, .9, 2.2)], back=[(1.6, 2.5, 0, 2.05)], floor='floor'); window('x', d, -.3, 2.4, .9, 2.2, 1, 'white')
    for z in (.9, -1.2): box('brass', (-w + .13, 1.55, z), (.02, .55, .62), solid=False); box('glassy', (-w + .155, 1.55, z), (.012, .49, .56), solid=False); box('white', (-w + .32, .88, z), (.22, .03, .7), solid=False); [tube(['brass', 'cblue', 'cred', 'cwhite'][i], (-w + .3, .91, z - .4 + i * .25), (-w + .3, 1.06, z - .4 + i * .25), .03, 7, True) for i in range(4)]
    solid(-w + .32, .5, -.15, .24, .42, 1.8, 'wood')
    for z in (.9, -1.2): tube('steel', (-1.35, 0, z), (-1.35, .42, z), .06, 9); tube('steel', (-1.35, 0, z), (-1.35, .04, z), .26, 12, True); box('cred', (-1.35, .50, z), (.27, .07, .27), solid=False); box('cred', (-1.05, .86, z), (.05, .32, .25), solid=False); [box('steel', (-1.35, .68, z + s * .28), (.24, .025, .03), solid=False) for s in (-1, 1)]; solid(-1.3, .5, z, .32, .45, .30, 'fabric')
    bench(2.4, -.6, 90, 1.2); box('cwhite', (-1.9, .8, -d + .4), (.4, .8, .3)); [bulb(0, 2.2, z) for z in (-.9, 1.2)]; B.telhado(w, d, 2.96, 'anil', True, False, True)
    # the pole with its stripes
    with at(-2.75, 1.7, d + .16, 0): [tube(['cwhite', 'cred', 'cblue'][i % 3], (0, i * .09, 0), (0, (i + 1) * .09, 0), .055, 10) for i in range(8)]; box('steel', (0, -.03, 0), (.07, .03, .07), solid=False); box('steel', (0, .75, 0), (.07, .03, .07), solid=False)
def edson():
    """Two steps wide: glass over the counter, and telephones that belonged to somebody."""
    w, d = 2.4, 2.6; venda.shell(w, d, 2.8, 'ocre', None, front=[(-1.7, 1.7, .95, 2.15)], back=[(.9, 1.8, 0, 2.05)], floor='floor'); box('white', (0, .48, d - .55), (1.7, .48, .26)); box('glass', (0, .99, d - .55), (1.72, .02, .30), solid=False); [box('black', (-1.4 + i * .28, 1.018, d - .55 + .08 * (i % 2)), (.035, .006, .07), 10 * (i % 3), solid=False) for i in range(11)]
    for y in (.5, 1.0, 1.5, 2.0): box('oldwood', (0, y, -d + .30), (w * .55, .018, .18), solid=False); venda.goods(-w * .5, w * .5, y + .018, -d + .30, .10)
    solid(-.2, 1.1, -d + .3, w * .55, 1.1, .2, 'wood'); bulb(0, 2.1, .6); B.telhado(w, d, 2.86, 'ocre', False, True, True); box('cyellow', (0, 2.38, d + .35), (2.2, .02, .4), 0, solid=False)

def praca():
    """The square: the tree with its bench, a tap where people used to fetch water, a table for dominoes, somebody who sells fruit."""
    B.passeio(-18, 18, -20, 13); x0, z0 = TREE
    # slabs before the shops, a frame of stone, bare ground under the tree and where the football is played
    for a, b, c, d, m in ((-18, -14.9, -20, 13, 'concrete'), (14.9, 18, -20, 13, 'concrete'), (-14.9, 14.9, 10.6, 13, 'concrete')): box(m, ((a + b) / 2, .102, (c + d) / 2), ((b - a) / 2, .004, (d - c) / 2), skip='dnpbf', solid=False)
    for a, b, c, d in ((-14.9, -14.5, -20, 10.6), (14.5, 14.9, -20, 10.6), (-14.5, 14.5, 10.2, 10.6), (-14.5, 14.5, -20, -19.6)): box('stone', ((a + b) / 2, .106, (c + d) / 2), ((b - a) / 2, .006, (d - c) / 2), skip='d', solid=False)
    tube('sand', (x0, .098, z0), (x0, .108, z0), 4.3, 26, True); tube('stone', (x0, .096, z0), (x0, .1065, z0), 4.62, 26, True)
    for i in range(18):
        a = i * 20 / 57.3; box('concrete', (x0 + 1.95 * np.cos(a), .32, z0 + 1.95 * np.sin(a)), (.20, .22, .36), -i * 20, solid=False)
    rod(x0, .3, z0, 2.15, .3, 'stone'); tube('earth', (x0, .1, z0), (x0, .34, z0), 1.8, 18, True); rod(x0, 2, z0, .42, 2., 'wood'); [rod(x, 2, z, .24, 2, 'wood') for x, z in ((-12.6, 10.4), (13.4, -16.8))]
    for x, z in ((-12.6, 10.4), (13.4, -16.8)): [box('concrete', (x + a * 1.5, .24, z + b * 1.2), (1.5 if b else .08, .16, .08 if b else 1.2)) for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0))]; box('earth', (x, .2, z), (1.45, .08, 1.15), solid=False)
    [B.largo_banco(x, z, r) for x, z, r in ((8.2, -13.6, 0), (-6.2, -13.8, 0), (-8.6, 6.4, 180), (9.6, 8.2, 180), (-12.2, -7.0, 90))]
    B.mesa(5.6, 1.4, .10, 'cwhite', 4, 'cblue'); [box('cream', (5.45 + i * .07, .865, 1.35 + .05 * (i % 3)), (.028, .006, .014), 30 * i, solid=False) for i in range(7)]
    with at(-3.6, .10, 9.2, 180): venda.stand('cyellow', 1.3, 'fruta')
    with at(12.4, .10, 3.4, -90): venda.stand('cred', 1.2, 'garrafas')
    # the tap: a pillar of tiles with a basin
    box('azulejo', (-5.6, .85, -8.6), (.35, .75, .35)); box('stone', (-5.6, 1.64, -8.6), (.42, .05, .42), solid=False); box('stone', (-5.6, .32, -7.95), (.42, .20, .32)); tube('brass', (-5.6, 1.0, -8.25), (-5.6, 1.0, -8.05), .02, 6, True)
    [tube('steel', (x, .1, z), (x, 4.6, z), .055, 9) for x, z in ((-15.4, -17.4), (15.4, 11.2), (-15.4, 4.4), (15.6, -8.0))]; [(box('dark', (x, 4.66, z), (.16, .07, .16), solid=False), rod(x, 1.5, z, .08, 1.5, 'metal')) for x, z in ((-15.4, -17.4), (15.4, 11.2), (-15.4, 4.4), (15.6, -8.0))]
    [box(m, (x, .30, z), (.26, .20, .18), r) for x, z, r, m in ((-4.9, 9.9, 8, 'planks'), (-2.6, 10.1, -12, 'planks'), (13.2, 4.6, 5, 'cred'))]; prop('geleira', 13.3, .10, 2.4, -90); solid(13.3, .4, 2.4, .3, .3, .42, 'metal')

def streets():
    B.rua(-100, 100, -31, -23); B.passeio(-100, 100, -34.2, -31.05, y=.12); B.passeio(-44, 44, -22.95, -20, y=.12); B.passeio(-38, -18, -20, -17.3, y=.12); B.passeio(18, 38, -20, -17.3, y=.12)
    [B.passeio(a, b, -22.95, -20, y=.12) for a, b in ((-100, -44), (44, 100))]
    for i in range(9): box('white', (-6.4, .024, -30.2 + i * .82), (1.6, .003, .20), solid=False)  # a crossing in front of the square
    B.carro('jipe', 30.6, -23.94, 90); B.carro('candongueiro', -12.4, -23.94, -90); B.carro('jipe', -24.6, -30.06, 90)
    # poles along the avenue and down the lanes
    P = [(x, -20.8, 7.8, 0) for x in (-62, -40.6, -19, 3, 24, 43, 64)]; [B.poste(x, z, h, True, r + 180 if x in (-19, 24) else r, 'sodium' if x in (-19, 24) else None) for x, z, h, r in P]; B.rede(P, .5, [(2, (-20, 3.2, -17)), (4, (22, 3.4, -17)), (1, (-40, 3.4, -24)), (3, (-8, 9, -34.4)), (5, (44, 3.4, -18))])
    Q = [(-41.6, -8, 7.4, 90), (-41.6, 12.4, 7.4, 60), (-20.4, 16.4, 7.4, 0), (0, 16.6, 7.4, 0), (20.8, 16.4, 7.4, 0), (41.4, 12.6, 7.4, -60), (41.4, -9, 7.4, 90)]; [B.poste(*q[:3], True, q[3]) for q in Q]; B.rede(Q, .45, [(1, (-43, 3.2, 10)), (2, (-19, 3.2, 12.4)), (4, (20, 3.4, 12)), (3, (4, 8.6, 17.6)), (0, (-37.6, 3.2, -4)), (6, (37.6, 3.4, -6))])

def houses():
    C = lambda x, z, r, *a, **k: B_at(x, z, r, lambda: B.casa(*a, **k))
    # the side of the sewing room and of the bar
    C(-31.2, 0, 90, 5.2, 5.9, 'agua', sides='bl', dish=True); C(-21.8, 9.1, 90, 3.6, 3.8, 'cream', sides='flr', shut=1.1, door=-1.2); C(-31.6, 9.2, 90, 3.5, 5.6, 'salmao', sides='b', door=1)
    # the side of the workshop: the house with the flat roof, from which one sees everything
    with at(*(22.2, 0, 10.0), -90): box('salmao', (0, 1.55, 0), (3., 1.55, 4.2), skip='d'); box('concrete', (0, 3.08, 0), (3.1, .05, 4.3), solid=False)
    deck(22.2, 10.0, 4.2, 3.0, 3.13)
    with at(22.2, 0, 10.0, -90):
        with B.side(3., 4.2, 'f'): box('white', (0, .42, .008), (3.01, .42, .02), solid=False, skip='bd'); B.porta(-1.9, 'cgreen'); [B.janela(x, 1.62) for x in (0, 1.8)]
        [box('salmao', (x, 3.45, z), (a, .34, b), skip='d') for x, z, a, b in ((0, 4.24, 3.1, .06), (-3.04, 0, .06, 4.2), (3.04, 2.3, .06, 1.9), (3.04, -2.3, .06, 1.9), (0, -4.24, 3.1, .06))]; B.tanque(-1.9, 3.13, -2.6, .95, 'navy'); rod(-1.9, 3.7, -2.6, .5, .6, 'metal'); B.prato(2.2, 3.13, -2.8, 20); B.estendal((-2.6, 5.0, .4), (2.6, 5.0, -.2), 5); [tube('oldwood', (s * 2.6, 3.13, .1), (s * 2.6, 5.1, .1), .03, 5) for s in (-1, 1)]; venda.stool(-1.0, 3.2, 'cwhite') if 0 else None
        # the ladder behind it
        [tube('steel', (3.26, 0, s * .24), (3.22, 4.1, s * .24), .022, 6) for s in (-1, 1)]; [tube('steel', (3.25, .3 + i * .3, -.24), (3.25, .3 + i * .3, .24), .014, 5) for i in range(12)]
    C(34.0, -.6, -90, 4.0, 4.2, 'caiado', sides='fb', door=.4); C(34.0, 8.4, -90, 4.2, 4.2, 'terracotta', sides='fb', door=-1);
    # north of the lane: the block of flats and its neighbours
    with at(0, 0, 24.2, 180): B.predio(13.2, 6.6, 5, 'ocre', 'white', 'f', 'persiana')
    for x, w, m, k in ((-19.4, 5.2, 'caiado', {}), (-31.0, 5.6, 'anil', dict(veranda=1.6)), (-41.4, 4.2, 'barro', {}), (19.6, 5.4, 'agua', dict(shut=1.4)), (31.2, 5.4, 'cream', dict(veranda=1.6)), (41.8, 4.4, 'rosa', {})): C(x, 21.6, 180, w, 4.0, m, **k)
    # across the avenue
    with at(-3, 0, -40.8, 0): B.predio(11.0, 6.6, 4, 'cream', 'terracotta', 'f', 'persiana')
    for x, w, m, k in ((-19.6, 5.0, 'terracotta', dict(shut=1.5)), (-30.6, 5.4, 'caiado', dict(veranda=0)), (-41.6, 5.0, 'ocre', dict(shut=1.3, door=1)), (14.0, 5.6, 'agua', dict(shut=1.6, door=-1.5)), (25.6, 5.4, 'rosa', {}), (36.8, 5.2, 'dirty', dict(shut=1.5))): C(x, -38.4, 0, w, 4.2, m, **k)
    # behind the alleys
    for i, (z, w, m) in enumerate(((-15.6, 4.4, 'caiado'), (-5.4, 5.2, 'salmao'), (6.4, 5.8, 'agua'), (17.8, 4.6, 'cream'))): C(-46.4, z, 90, w, 4.2, m, door=1.5 - i, shut=1.2 if i == 1 else None)
    for i, (z, w, m) in enumerate(((-15.2, 4.6, 'ocre'), (-4.4, 5.6, 'cream'), (7.4, 5.6, 'caiado'), (18.2, 4.6, 'barro'))): C(46.4, z, -90, w, 4.2, m, door=i - 1.5, shut=1.2 if i == 2 else None)
    # the avenue goes on
    q = np.random.default_rng(8)
    for s in (-1, 1):
        x = 47.5
        while x < 98:
            w = q.uniform(5, 8); n = int(q.integers(0, 6))
            for zz, r in ((-20 + 6.2, 180), (-34.2 - 6.2, 0)):
                m = ['caiado', 'ocre', 'cream', 'rosa', 'agua', 'dirty', 'anil'][int(q.integers(7))]; h = 3.2 + 3 * max(0, n - int(q.integers(0, 3))); box(m, (s * (x + w), h / 2, zz), (w - .1, h / 2, 6.1), skip='d', solid=False); f = 1 if r == 0 else -1
                for i in range(int(w * 2 / 2.6)):
                    for j in range(int(h // 3)): box('glass', (s * (x + 1.5 + i * 2.6), 1.7 + j * 3, zz + f * 6.12), (.55, .65, .02), solid=False, skip='udnp')
            x += 2 * w
    B.longe([(-26, 40, 9, 6, 22, 'cream'), (24, 44, 8, 6, 31, 'caiado'), (-58, 30, 8, 6, 17, 'ocre'), (60, 34, 9, 6, 26, 'dirty'), (30, -58, 9, 6, 24, 'caiado'), (-34, -62, 10, 6, 34, 'cream'), (4, -66, 7, 6, 19, 'rosa')])
def B_at(x, z, r, f):
    with at(x, 0, z, r): f()

def build():
    streets(); praca(); houses(); quintal(); patio()
    for (x, z, r), f in ((ATELIER, atelier), (OFICINA, oficina), (BARBEIRO, barbeiro), (EDSON, edson), (BAR, lambda: venda.bar(5., 3.4, 'cyellow_' if 0 else 'agua', ((-3.4, 1.2), (.0, 1.7), (3.2, 1.0))))):
        with at(x, .10 if f not in (0,) else 0, z, r): deck(0, 0, *(dict(atelier=(4.6, 5.2), oficina=(4.8, 5.2), barbeiro=(3., 3.2), edson=(2.4, 2.6)).get(f.__name__, (5., 3.4))), .04); f()
    # passages between the houses, and the alleys behind
    B.passeio(-38, -18, -8, -5.2, 'concrete', .08); B.passeio(18, 38, -7.6, -4.8, 'concrete', .08); room('concrete', None, 24.4, 29.8, -4.8, 13, y=.03)
    B.muro('x', -4.75, 24.4, 29.8, [(26.2, 27.8, 0, 2.2)], h=2.2, m='dirty'); leaf(26.2, -4.75, 0, 1.6, 2.1, 'ferro', 1, name='patio', open_=True); B.muro('x', 13.0, 26.4, 29.8, h=2.2); B.muro('z', 29.8, -4.8, 13, h=2.2, m='dirty'); B.estendal((25.2, 2.3, 1.2), (29.4, 2.3, 3.4), 5); [prop('garrafas', 25.0 + i * .5, .03, 5.6 + .2 * (i % 2), i * 30) for i in range(3)]; box('planks', (28.9, .35, 11.8), (.6, .32, .5), 12); prop('tambor', 25.2, .03, 12.2, 0); solid(25.2, .47, 12.2, .3, .44, .3)
    # things left in the lanes
    B.carro('jipe', 31.0, 14.4, 90); B.carro('jipe', -40.3, -17.2, 180); [box(m, (x, .5, z), (.62, .5, .55), r) for x, z, r, m in ((-40.9, 6.2, 4, 'cgreen'), (40.9, 2.6, -5, 'cgreen'))]; [prop('tambor', x, 0, z, 10) for x, z in ((-41.2, 15.2), (41.2, -19.6))]; [solid(x, .44, z, .3, .44, .3) for x, z in ((-41.2, 15.2), (41.2, -19.6))]; B.estendal((-14.4, 3.4, 17.4), (-15.6, 3.4, 12.8), 5); B.estendal((36.2, 3.2, 12.6), (35.4, 3.2, 17.4), 5)
    for i in range(16): x, z = R.uniform(-41, 41), R.uniform(13.4, 17); box(['paper', 'card', 'cwhite'][i % 3], (x, g(x, z) + .012, z), (.09, .004, .07), R.uniform(0, 180), 'd', False)
    # where it ends
    solid(0, 3, -34.6, 100, 4, .3, 'edge'); [solid(s * 46, 3, -27, .3, 4, 7, 'edge') for s in ()]; [solid(s * 42.35, 3, -3, .2, 4, 21, 'edge') for s in (-1, 1)]; solid(0, 3, 17.45, 44, 4, .2, 'edge')

PLACE = dict(build=build, H=3., sun=(.76, .44, -.30), sunE=13.0, sunC=(1, .83, .60), sky=(.84, 1.0, 1.26), scale=4.6, look=(.33, 3.6, .035, .10, 1.0), backdrop=7, shadow=[0, 1, -4, 64, 52], inside=(-44, 44, -34.4, 17.4), heavy=(18, 1.6, -12.4, 0), cell=.34, reach=24., fog=(.64, .62, .58, .0026), dry=True,
    zones=[(-28.4, -18, -17.2, -8, 1), (18, 28.4, -17.2, -7.6, 2), (-24.8, -18, -4.8, 5.2, 3), (18, 24.4, -4.8, 1.2, 4), (-90, 90, -90, 90, 0)], eyes=[(0, 1.9, -12), (-21, 1.7, -13), (23, 1.7, -12.6), (-20.4, 1.7, .2), (21, 1.7, -1.4)], roofs=[(-28.4, -18, -17.2, -8), (18, 28.4, -17.2, -7.6), (-24.8, -18, -4.8, 5.2), (18, 24.4, -4.8, 1.2), (18, 23.2, 1.8, 6.6)],
    ground=ground, extent=(-48, 48, -48, 24, 1.5), groundpx=512, splat=splat, splatpx=768, layers=['mud', 'sand', 'moss'], tiles=['mud', 'sand', 'moss', 'bark'], tints=[(1.05, .92, .86), (.92, .84, .76), (.8, .9, .7)], flora=FLORA, floraextent=(-48, 48, -48, 24), soil=(.30, .19, .12),
    sources=[dict(kind='gente', at=[-20, 1.4, .2], r=14), dict(kind='gente', at=[4, 1.4, 2], r=18), dict(kind='agua', at=[-5.6, .6, -8], r=6)],
    probes=[dict(box=(-44, 44, -34, 17.4), step=2.4, ys=(.4, 1.5, 3.8, 7.5)), dict(box=(-28.4, -18, -17.2, -8), step=1.0, ys=(.5, 1.4, 2.3)), dict(box=(18, 28.4, -17.2, -7.6), step=1.0, ys=(.5, 1.4, 2.4)), dict(box=(-24.8, -18, -4.8, 5.2), step=1.1, ys=(.5, 1.4, 2.3)), dict(box=(18, 24.4, -4.8, 6.6), step=1.1, ys=(.5, 1.4, 2.3))],
    far=lambda c: np.where((c[:, 1] > 4.5) | (c[:, 2] < -34) | (c[:, 2] > 17.6), .45, 1.) * np.where(np.abs(c[:, 0]) > 43, .35, 1.) * np.where((np.abs(c[:, 0]) > 52) | (c[:, 2] > 32) | (c[:, 2] < -46), .12, 1.) * np.where(c[:, 1] > 9, .6, 1.))
