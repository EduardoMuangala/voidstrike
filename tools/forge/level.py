"""Levels: geometry, ground, collision, light baked with and without electricity, and light probes.
`python level.py <edificio|maiombe|ilha|porto|leba> <outdir> [samples] [size]`. Baked with Cycles; the *direct* light
of the sun (or of a flood light) is left out because the game adds it live. The big places live in files of their own."""
import sys, os, json, struct, base64, importlib, ctypes, subprocess, tempfile
import numpy as np
F = np.float32

# albedo for the bake, tile (None = plain colour), metres per tile, tint, metalness, roughness, kind, emission
# boost: how much more light a lamp gives than its picture shows. kind: 1 painted plaster, 2 lamp, 3 open water, 4 ground in the rain
def T(alb, tile=None, per=1., tint=None, metal=0., rough=1., kind=0, emit=None, boost=1.): return dict(boost=boost, alb=alb, tile=tile, per=per, tint=tint or ((1, 1, 1) if tile else alb), metal=metal, rough=rough, kind=kind, emit=emit)
def tinted(k, tint, **o): return {**MAT[k], 'tint': tint, 'alb': tuple(a * b for a, b in zip(MAT[k]['alb'], tint)), **o}
MAT = dict(
    plaster=T((.50, .48, .42), 'plaster', 2.6, kind=1), floor=T((.22, .21, .18), 'floor', 2.0), concrete=T((.29, .28, .26), 'concrete', 2.2), wood=T((.18, .095, .048), 'wood', 1.1),
    ceiling=T((.55, .53, .49), 'ceiling', 1.2), metal=T((.17, .18, .18), 'metal', 1.4, metal=.25), card=T((.35, .23, .12), 'card', .6), fabric=T((.075, .085, .10), 'fabric', .55),
    dark=T((.0091, .0091, .0097), rough=.5), paper=T((.584, .565, .515), rough=.9), red=T((.332, .0086, .0060), rough=.35), brass=T((.42, .27, .09), rough=.3, metal=.8), black=T((.006, .006, .007), rough=.18), white=T((.68, .67, .64), rough=.45),
    ribs=T((.55, .55, .53), 'ribs', 1.5, metal=.1), asphalt=T((.075, .075, .078), 'asphalt', 5.0, kind=4), block=T((.40, .40, .38), 'block', 2.0), stucco=T((.72, .70, .66), 'stucco', 2.4), parquet=T((.33, .20, .105), 'parquet', 1.5),
    marble=T((.64, .62, .58), 'marble', 1.8), stone=T((.38, .355, .31), 'stone', 1.8), grass=T((.075, .11, .035), 'grass', 1.6), leaves=T((.030, .055, .016), 'leaves', .9),
    water=T((.004, .010, .014), rough=.06, kind=3), pool=T((.05, .22, .27), rough=.05, kind=3),
    lamp=T((.8, .8, .8), rough=.5, kind=2, emit=(11.2, 13., 12.)), lampw=T((.8, .8, .8), rough=.5, kind=2, emit=(15., 9.2, 4.6), boost=2.), sodium=T((.8, .8, .8), rough=.5, kind=2, emit=(40., 18., 4.4), boost=8.), bay=T((.8, .8, .8), rough=.5, kind=2, emit=(30., 31., 28.), boost=3.2), sign=T((.02, .3, .08), rough=.5, kind=2, emit=(.1, 2.6, .7)), window=T((.8, .8, .8), rough=.5, kind=2, emit=(2.6, 1.7, .8)),
)
for k, c in dict(cred=(.30, .055, .035), cblue=(.045, .12, .26), cgreen=(.06, .17, .09), cyellow=(.62, .38, .04), cgrey=(.30, .32, .33), cwhite=(.85, .85, .82), crust=(.26, .11, .06)).items(): MAT[k] = tinted('ribs', c)
for k, v in dict(planks=T((.19, .135, .085), 'planks', 1.5), zinc=T((.26, .22, .20), 'zinc', 1.9, metal=.35), thatch=T((.21, .155, .085), 'thatch', 1.8), bark=T((.14, .115, .085), 'bark', 1.6), mud=T((.21, .095, .045), 'mud', 3.1), sand=T((.52, .42, .29), 'sand', 3.0), azulejo=T((.55, .55, .53), 'azulejo', 1.5), brick=T((.28, .13, .085), 'brick', 1.5), litter=T((.105, .070, .036), 'litter', 2.2), moss=T((.060, .085, .024), 'moss', 1.9)).items(): MAT[k] = v
MAT['timber'] = tinted('planks', (1.35, 1.12, .82)); MAT['oldwood'] = tinted('planks', (.62, .60, .58)); MAT['ends'] = tinted('wood', (2.6, 2.7, 2.7), per=.7); MAT['tarp'] = tinted('fabric', (.55, 1.5, 2.6)); MAT['canvas'] = tinted('fabric', (3.0, 3.0, 1.7)); MAT['pano'] = tinted('fabric', (6., 1.6, .35)); MAT['bulb'] = T((.8, .8, .8), rough=.5, kind=2, emit=(26., 15., 6.5), boost=9.); MAT['ember'] = T((.05, .02, .01), rough=.9, kind=2, emit=(5.5, 1.3, .16), boost=1.5)
MAT['street'] = T((.062, .062, .065), 'asphalt', 5.0); MAT['calcada'] = T((.30, .29, .27), 'calcada', 2.4); MAT['glass'] = T((.012, .016, .018), rough=.05); MAT['rio'] = T((.020, .021, .010), rough=.07, kind=3); MAT['sea'] = T((.005, .011, .016), rough=.08, kind=3)
for k, e, bo in (('neonc', (.9, 6.5, 8.5), 2.2), ('neonm', (9., .7, 5.2), 2.2), ('neona', (9., 3.4, .5), 2.2), ('glow', (.5, 3.6, 4.6), 3.0), ('screen', (1.1, 1.9, 2.6), 1.5), ('lantern', (14., 7.4, 2.6), 3.0)): MAT[k] = T((.5, .5, .5), rough=.4, kind=2, emit=e, boost=bo)
MAT['led'] = T((.5, .5, .5), rough=.12, kind=6, emit=(1.5, .45, 1.9), boost=.7); MAT['whitewood'] = tinted('planks', (2.6, 3.4, 4.6)); MAT['teal'] = T((.035, .19, .20), rough=.55); MAT['cushion'] = tinted('fabric', (1.2, 4.4, 5.0)); MAT['terracotta'] = tinted('stucco', (.78, .36, .20)); MAT['sky_'] = T((.42, .62, .70), rough=.6)
MAT['balastro'] = T((.155, .125, .10), 'balastro', 1.7); MAT['telha'] = T((.28, .11, .06), 'telha', 2.1); MAT['capim'] = T((.20, .125, .06), 'capim', 2.6); MAT['bay_'] = T((.010, .040, .050), rough=.08, kind=3); MAT['hullblue'] = T((.020, .045, .085), 'metal', 3.2, tint=(.20, .42, .80), rough=.6); MAT['hullred'] = T((.20, .040, .025), 'metal', 3.2, tint=(1.6, .30, .20), rough=.8); MAT['hullwhite'] = T((.58, .57, .53), 'metal', 3.2, tint=(4.6, 4.5, 4.1), rough=.6); MAT['deckgreen'] = T((.075, .115, .085), 'metal', 2.2, tint=(.62, .92, .68), rough=.8)
MAT['pedra_'] = tinted('stone', (.72, .66, .58)); MAT['caiado'] = tinted('stucco', (1.0, .97, .90)); MAT['serra'] = T((.095, .118, .036), 'grass', 1., tint=(.100, .124, .034), kind=5); MAT['mata'] = T((.110, .115, .050), 'capim', 1., tint=(.62, .86, .66)); MAT['mata_'] = T((.050, .070, .026), 'leaves', 2.2, tint=(1.5, 1.35, 1.2)); MAT['rocha'] = T((.205, .150, .095), 'stone', 1., tint=(.62, .46, .32)); MAT['glassy'] = T((.05, .06, .065), rough=.04); MAT['farol'] = T((.5, .5, .5), rough=.4, kind=2, emit=(40., 23., 9.), boost=5.); MAT['tar'] = T((.070, .068, .066), 'concrete', 5., tint=(.30, .29, .28)); MAT['cream_'] = T((.52, .36, .05), rough=.7)
MAT['steel'] = tinted('metal', (2.6, 2.5, 2.4)); MAT['yellow'] = T((.45, .26, .02), rough=.5); MAT['hull'] = tinted('ribs', (.10, .035, .03), per=6.0); MAT['navy'] = T((.012, .018, .035), rough=.6)
MAT['led'] = T((.8, .8, .8), rough=.5, kind=2, emit=(19., 17., 13.5), boost=4.); MAT['cream'] = tinted('fabric', (7.0, 5.9, 4.6)); MAT['creme'] = tinted('stucco', (1.0, .86, .62));  # cream is cloth; the plaster of that colour is creme
MAT['rug'] = tinted('fabric', (3.4, .75, .55)); MAT['walnut'] = tinted('wood', (.55, .50, .48)); MAT['dirty'] = tinted('stucco', (.62, .60, .54)); MAT['earth'] = T((.045, .030, .018), rough=.95)
# what burns without the mains: candles, a furnace, a lamp with a generator of its own
for k, e, bo in (('vela', (14., 7.4, 2.6), 4.), ('forja', (34., 9.5, 1.5), 3.), ('propria', (13., 12., 10.), 2.2)): MAT[k] = T((.5, .5, .5), rough=.5, kind=7, emit=e, boost=bo)
MAT['agua_'] = T((.10, .17, .19), rough=.06)  # a balustrade of glass
# the colours of the walls of Luanda
for k, c in dict(ocre=(1.02, .74, .36), rosa=(1.0, .62, .54), agua=(.56, .80, .74), anil=(.46, .62, .86), barro=(.74, .50, .36), salmao=(1.0, .72, .56)).items(): MAT[k] = tinted('stucco', c)
MATS = list(MAT)
CFG = {}  # set by the chosen map
H = 2.8

pos, nor, uv, tri, mat, col, fine = [], [], [], [], [], [], []
DENS = {'bay_': .04, 'sea': .05, 'water': .05, 'hull': .15, 'window': .15, 'pool': .4}  # light detail per surface; far things need little
nv = 0
rs = np.random.default_rng(5)

XF = None
class at:
    """Builds in a frame of its own: `with at(x, y, z, turn):`"""
    def __init__(self, x=0, y=0, z=0, r=0): a = np.radians(r); self.a = a; self.R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); self.t = np.array([x, y, z], float)
    def __enter__(self):
        global XF
        self.old = XF; XF = (self.R, self.t, self.a) if XF is None else (XF[0] @ self.R, XF[1] + XF[0] @ self.t, XF[2] + self.a); return self
    def __exit__(self, *e):
        global XF
        XF = self.old
def here(x, y, z): p = np.array([x, y, z], float); return p if XF is None else XF[0] @ p + XF[1]
turned = lambda: 0. if XF is None else float(XF[2])
def put(x, y, z, hx, hy, hz, a, m): p = here(x, y, z); col.append([*map(float, p), float(hx), float(hy), float(hz), float(a) + turned(), m])
def rod(x, y, z, r, hy, m='bark'):
    """Upright round thing to bump into: a trunk, a pillar, a drum."""
    p = here(x, y, z); col.append([*map(float, p), float(r), float(hy), -1., 0., m])
doors, decks, props = [], [], []
torres, knocks, bancas = [], [], []
def torre_(x, z, w, d, h, kind, m, r=0, y=0):
    """A building beyond the walk, drawn by the game (src/ops/cidade.ts): 0 glass, 1 balconies, 2 a grid of concrete against the sun, 3 plain windows, 4 the same with a painted side."""
    p = here(x, y, z); c = MAT[m]['alb']; torres.append([*(round(float(v), 2) for v in (*p, w, d, h, np.radians(r) + turned())), kind, *(round(float(v), 3) for v in c)])
def knock(x, y, z):
    """A door that stays shut, but somebody may be at home: where one stands before it."""
    p = here(x, y, z); knocks.append([round(float(v), 2) for v in p])
def leaf(x, z, turn, w=1.0, h=2.05, kind='tabua', side=1, y=0, lock=None, name=None, open_=False):
    """A door that moves. x, z: the hinge; turn: where the closed leaf points; side: which way it swings."""
    p = here(x, y, z); d = dict(p=[round(float(v), 3) for v in p], a=round(float(np.radians(turn) + turned()), 4), w=w, h=h, kind=kind, side=side); d.update({k: v for k, v in dict(lock=lock, name=name, open=open_ or None).items() if v}); doors.append(d)
def deck(x, z, hx, hz, y0, y1=None, r=0):
    """Floor above the ground to walk on. It climbs from y0 to y1 along its own x."""
    p = here(x, 0, z); oy = p[1]; decks.append([round(float(v), 4) for v in (p[0], p[2], hx, hz, np.radians(r) + turned(), oy + y0, oy + (y0 if y1 is None else y1))])
def prop(model, x, y, z, r=0, s=1.): p = here(x, y, z); props.append(dict(m=model, p=[round(float(v), 3) for v in p], r=round(float(np.radians(r) + turned()), 4), **({'s': s} if s != 1 else {})))

def quad(m, p, n, u):
    global nv
    if XF is not None: p, n = np.asarray(p) @ XF[0].T + XF[1], np.asarray(n) @ XF[0].T
    pos.append(p); fine.append(np.full(4, DENS.get(m, 1) * (CFG.get('beyond', .15) if np.min(np.abs(np.asarray(p)[:, 2])) > 34 else 1))); nor.append(np.repeat([n], 4, 0) if np.ndim(n) == 1 else n); uv.append(u); tri.append(np.array([[0, 1, 2], [0, 2, 3]]) + nv); mat.extend([MATS.index(m)] * 2); nv += 4

def box(m, c, h, r=0, skip='', solid=True, tilt=None):
    """c centre, h half size, r yaw in degrees. skip: faces never seen (d=down u=up n/p x, b/f z)."""
    c, h = np.array(c, float), np.array(h, float); a = np.radians(r); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    if tilt is not None: R = R @ tilt
    k = 1 / MAT[m]['per']; tl = MAT[m]['tile']; off = rs.random(2) if r or tl in ('wood', 'metal', 'card') else np.zeros(2)
    for ax, s, name in ((0, -1, 'n'), (0, 1, 'p'), (1, -1, 'd'), (1, 1, 'u'), (2, -1, 'b'), (2, 1, 'f')):
        if name in skip: continue
        n = np.zeros(3); n[ax] = s; t = np.array([0, 0, -s]) if ax == 0 else np.array([1, 0, 0]) if ax == 1 else np.array([s, 0, 0]); b = np.cross(n, t)
        P = np.array([n * h + t * h * i + b * h * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        W = P + c if not r else P
        if tl == 'card': U = (np.array([[0, 0], [1, 0], [1, 1], [0, 1]]) * [1, 1])
        else: U = np.stack([W @ t, W @ b], 1) * k + off
        if tl in ('wood', 'parquet') and abs(t @ h) > abs(b @ h): U = U[:, ::-1]
        quad(m, P @ R.T + c, R @ n, U)
    if solid: put(*c, *h, a, m)

def tube(m, a, b, r, n=10, caps=False):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L
    s = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); s /= np.linalg.norm(s); t = np.cross(d, s)
    for i in range(n):
        q = [np.cos(x) * s + np.sin(x) * t for x in (2 * np.pi * i / n, 2 * np.pi * (i + 1) / n)]
        u = [i / n * 2 * np.pi * r, (i + 1) / n * 2 * np.pi * r]
        quad(m, np.array([a + q[0] * r, a + q[1] * r, b + q[1] * r, b + q[0] * r]), np.array([q[0], q[1], q[1], q[0]]), np.array([[u[0], 0], [u[1], 0], [u[1], L], [u[0], L]]))
        if caps:
            for e, sg in ((a, -1), (b, 1)):
                P = np.array([e, e + q[0] * r, e + q[1] * r, e]); P = P if sg > 0 else P[::-1]; quad(m, P, d * sg, P[:, [0, 2]])

def wall(axis, at, a, b, holes=(), t=.1, m='plaster', h=None, foot='dark', base=0):
    """Wall along `axis` ('x' or 'z') centred on `at`, cut by (start, end, bottom, top) holes."""
    m = 'creme' if m == 'cream' else m
    top = h or H; lid = '' if h and h != H else 'u'
    def seg(s, e, y0, y1):
        if e - s < .01 or y1 - y0 < .01: return
        c, h = [(s + e) / 2, (y0 + y1) / 2, at], [(e - s) / 2, (y1 - y0) / 2, t]
        if axis == 'z': c, h = [c[2], c[1], c[0]], [h[2], h[1], h[0]]
        box(m, c, h, skip=('d' if y0 == 0 else '') + (lid if y1 == top else ''))
        if y0 == 0 and foot:
            hh = list(h); hh[1] = .05; hh[2 if axis == 'x' else 0] += .012; box(foot, [c[0], .05, c[2]], hh, skip='d', solid=False)
    x = a
    for s, e, y0, y1 in sorted(holes):
        seg(x, s, base, top); seg(s, e, base, y0); seg(s, e, y1, top); x = e
    seg(x, b, base, top)

panes = []
def window(axis, at, s, e, y0, y1, out, fr='wood', sill='concrete', bars=True):
    w = .03
    # where the glass is: the game puts it in, together with the bars that go with it when it breaks
    q = here(*((s + e) / 2, (y0 + y1) / 2, at) if axis == 'x' else (at, (y0 + y1) / 2, (s + e) / 2)); panes.append([*(round(float(v), 3) for v in q), round((e - s) / 2, 3), round((y1 - y0) / 2, 3), round(float(turned() + (0 if axis == 'x' else np.pi / 2)), 4), int(bool(bars))])
    def bar(u, y, hu, hy, d=.03, m=None, o=0):
        m = m or fr
        c, h = [u, y, at + o], [hu, hy, d]
        if axis == 'z': c, h = [c[2], y, u], [d, hy, hu]
        box(m, c, h, solid=False)
    for u in (s + w, e - w, *(((s + e) / 2,) if bars else ())): bar(u, (y0 + y1) / 2, w, (y1 - y0) / 2)
    for y in (y0 + w, y1 - w, *((y0 + (y1 - y0) * .68,) if bars else ())): bar((s + e) / 2, y, (e - s) / 2, w)
    if y0 > .2: bar((s + e) / 2, y0 - .02, (e - s) / 2 + .06, .02, .16, sill, -out * .06)

def frame(axis, at, s, e, top, m='wood'):
    for u, y, hu, hy in ((s - .03, top / 2, .04, top / 2), (e + .03, top / 2, .04, top / 2), ((s + e) / 2, top + .03, (e - s) / 2 + .07, .04)):
        c, h = [u, y, at], [hu, hy, .125]
        if axis == 'z': c, h = [at, y, u], [.125, hy, hu]
        box(m, c, h, solid=False)

def door(x, z, yaw, w=.95, m='wood'):
    a = np.radians(yaw); d = np.array([np.cos(a), 0, -np.sin(a)]); c = np.array([x, 1.03, z]) + d * w / 2
    box(m, c, (w / 2, 1.02, .022), yaw)
    for s in (-1, 1):
        n = np.array([np.sin(a), 0, np.cos(a)]) * s; k = np.array([x, 1.0, z]) + d * (w - .08)
        tube('metal', k + n * .02, k + n * .07, .009, 6); tube('metal', k + n * .065, k + n * .065 - d * .11, .009, 6, True)

def desk(x, z, r, screen=True):
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a))
    box('wood', R((0, .74, 0)), (.75, .018, .37), r); box('metal', R((-.53, .37, 0)), (.2, .35, .33), r); box('metal', R((.70, .36, 0)), (.02, .36, .33), r); box('wood', R((.1, .5, .33)), (.6, .2, .012), r)
    for i in range(3): box('dark', R((-.53, .16 + i * .21, -.335)), (.06, .008, .008), r, solid=False)
    if screen:
        q = r + rs.uniform(-20, 20); box('dark', R((.12, 1.02, .10)), (.27, .165, .018), q); box('dark', R((.12, .82, .13)), (.03, .07, .015), q, solid=False); box('dark', R((.12, .765, .12)), (.12, .008, .09), q, solid=False); box('dark', R((.1, .77, -.14)), (.21, .009, .07), r + 4, solid=False)
    for _ in range(4): box('paper', R((rs.uniform(-.6, .6), .762 + rs.uniform(0, .004), rs.uniform(-.28, .1))), (.105, .001, .148), r + rs.uniform(-50, 50), 'd', False)

def chair(x, z, r):
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a))
    box('fabric', R((0, .47, 0)), (.23, .035, .22), r); box('fabric', R((0, .82, -.23)), (.21, .22, .03), r); box('dark', R((0, .56, -.245)), (.03, .14, .012), r, solid=False)
    tube('metal', R((0, .10, 0)), R((0, .45, 0)), .025, 8)
    for i in range(5):
        t = i * 72 / 57.3; tube('dark', R((0, .10, 0)), R((np.cos(t) * .27, .055, np.sin(t) * .27)), .018, 6); box('dark', R((np.cos(t) * .27, .03, np.sin(t) * .27)), (.02, .03, .02), r, solid=False)

def carton(x, y, z, s, r): box('card', (x, y + s[1], z), s, r)

def shelf(x, z, r=0):
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a))
    for sx in (-.88, .88):
        for sz in (-.22, .22): box('metal', R((sx, 1.05, sz)), (.018, 1.05, .018), r, solid=False)
    for y in (.15, .75, 1.35, 1.95):
        box('metal', R((0, y, 0)), (.9, .014, .24), r); u = -.75
        while u < .6 and y < 1.9:
            s = (rs.uniform(.12, .2), rs.uniform(.09, .2), rs.uniform(.12, .2))
            if rs.random() < .78: q = R((u + s[0], y + .015, rs.uniform(-.03, .03))); carton(q[0], q[1], q[2], s, r + rs.uniform(-8, 8))
            u += s[0] * 2 + .05

def lamp(x, z, on, along='z', H=None):
    H = H or globals()['H']
    h = (.15, .035, .62) if along == 'z' else (.62, .035, .15); box('metal', (x, H - .035, z), h, solid=False, skip='u')
    g = (h[0] - .02, .006, h[2] - .02); box('lamp' if on else 'paper', (x, H - .074, z), g, solid=False, skip='u')

def edificio():
    """An abandoned office floor, late afternoon."""
    # floors and ceilings
    for x0, x1, z0, z1 in ((-1.25, 1.25, -.1, 16.1), (-8.1, -1.25, 2.9, 10.1), (1.25, 6.6, 5.9, 12.1), (-5.1, 5.1, 16.1, 24.1), (-5.1, -1.25, 10.1, 16.1), (1.25, 5.1, 12.1, 16.1)):
        c = ((x0 + x1) / 2, 0, (z0 + z1) / 2); h = ((x1 - x0) / 2, .05, (z1 - z0) / 2)
        box('floor', (c[0], -.05, c[2]), h, skip='dnpbf'); box('ceiling', (c[0], H + .05, c[2]), h, skip='unpbf')
        box('concrete', (c[0], H + .16, c[2]), (h[0] + .3, .05, h[2] + .3), solid=False)
    W = [(3.8, 5.2), (5.9, 7.3), (8.0, 9.4)]
    wall('z', -1.25, 0, 16, [(5.2, 6.2, 0, 2.1)]); wall('z', 1.25, 0, 16, [(8.6, 9.6, 0, 2.1)]); wall('x', 0, -1.35, 1.35)
    wall('z', -8.1, 2.8, 10.2, [(a, b, .9, 2.3) for a, b in W]); wall('x', 2.9, -8, -1.35); wall('x', 10.1, -8, -1.35, [(-4.5, -3.5, 0, 2.1)])
    wall('z', 6.6, 5.8, 12.2, [(8.2, 9.8, 1.2, 2.2)]); wall('x', 5.9, 1.35, 6.5); wall('x', 12.1, 1.35, 6.5, [(2.0, 3.0, 0, 2.1)])
    V = [(-4.2, -2.4), (-.9, .9), (2.4, 4.2)]
    wall('x', 16.1, -5, 5, [(-2.7, -1.7, 0, 2.1), (-.8, .8, 0, 2.2), (3.5, 4.5, 0, 2.1)]); wall('x', 24.1, -5.2, 5.2, [(a, b, .7, 2.4) for a, b in V])
    wall('z', -5.1, 16, 24, [(18, 19.6, .7, 2.4), (20.6, 22.2, .7, 2.4)]); wall('z', 5.1, 16, 24)
    wall('z', -5.1, 10.2, 16, [(12.2, 13.8, .95, 2.2)]); wall('z', 5.1, 12.2, 16)
    window('z', -5.1, 12.2, 13.8, .95, 2.2, -1)
    for a, b in W: window('z', -8.1, a, b, .9, 2.3, -1)
    for a, b in V: window('x', 24.1, a, b, .7, 2.4, 1)
    for a, b in ((18, 19.6), (20.6, 22.2)): window('z', -5.1, a, b, .7, 2.4, -1)
    window('z', 6.6, 8.2, 9.8, 1.2, 2.2, 1)
    frame('z', -1.25, 5.2, 6.2, 2.1); frame('z', 1.25, 8.6, 9.6, 2.1); frame('x', 16.1, -.8, .8, 2.2)
    frame('x', 10.1, -4.5, -3.5, 2.1); frame('x', 12.1, 2.0, 3.0, 2.1); frame('x', 16.1, -2.7, -1.7, 2.1); frame('x', 16.1, 3.5, 4.5, 2.1)
    door(-3.52, 10.22, -20); door(2.98, 12.22, -20); door(-2.68, 15.98, 160); door(3.52, 15.98, 160)
    door(-1.38, 6.18, 200); door(1.38, 8.62, -20)
    box('metal', (0, 1.05, .115), (.5, 1.05, .02)); box('metal', (0, 1.0, .15), (.38, .02, .02), solid=False); box('dark', (0, 2.13, .12), (.55, .03, .03), solid=False)
    # corridor
    for x, r in ((-.98, .045), (-.86, .03), (.95, .055)): tube('metal', (x, 2.62, .1), (x, 2.62, 16), r, 10)
    for z in np.arange(1.2, 16, 1.8):
        for x, w in ((-.92, .13), (.95, .08)): box('metal', (x, 2.68, z), (w, .012, .02), solid=False); box('metal', (x + w, 2.74, z), (.008, .07, .02), solid=False)
    tube('metal', (1.13, 1.5, 3), (1.13, 1.5, 8.2), .012, 6); tube('metal', (1.13, .3, 8.2), (1.13, 1.5, 8.2), .012, 6)
    for i in range(4):
        z = 2.6 + i * .42; box('metal', (.93, .92, z), (.21, .90, .205))
        for y in (1.5, 1.56, 1.62): box('dark', (.717, y, z), (.004, .008, .1), solid=False)
        box('dark', (.712, 1.0, z + .15), (.008, .05, .012), solid=False)
    box('wood', (-.93, .45, 9.2), (.17, .025, .7)); [box('metal', (-.93, .22, 9.2 + s), (.15, .21, .02)) for s in (-.55, .55)]
    box('card', (-1.13, 1.5, 9.2), (.012, .45, .7), solid=False); [box('paper', (-1.115, 1.5 + rs.uniform(-.25, .25), 8.7 + i * .24), (.002, .148, .105), solid=False) for i in range(5)]
    tube('red', (-1.03, .95, 4.6), (-1.03, 1.35, 4.6), .075, 14, True); tube('dark', (-1.03, 1.35, 4.6), (-1.03, 1.43, 4.6), .022, 8, True)
    carton(.85, 0, 11.6, (.24, .2, .18), 12); carton(.82, 0, 12.15, (.2, .17, .24), -8); carton(.86, .4, 11.63, (.19, .13, .16), 31); box('metal', (-.87, .55, 13.4), (.26, .55, .3), 4)
    lamp(0, 3.4, True); lamp(0, 8.0, False); lamp(0, 12.6, True)
    # office
    desk(-6.4, 4.7, 90); desk(-6.4, 7.6, 90); desk(-3.6, 4.4, 0); desk(-3.9, 8.6, 184)
    chair(-5.5, 4.8, 250); chair(-5.4, 7.3, 285); chair(-3.7, 3.7, 20); chair(-3.0, 7.6, 140)
    box('fabric', (-5.0, .75, 6.15), (1.1, .75, .03)); box('metal', (-6.12, .76, 6.15), (.02, .76, .04)); box('metal', (-3.88, .76, 6.15), (.02, .76, .04))
    for i in range(3): box('metal', (-1.85 - i * .5, .68, 9.72), (.235, .68, .27), rs.uniform(-2, 2)); [box('dark', (-1.85 - i * .5, .3 + k * .4, 9.445), (.07, .01, .01), solid=False) for k in range(3)]
    carton(-1.9, 1.36, 9.7, (.2, .14, .18), 9); carton(-7.6, 0, 9.6, (.25, .2, .2), 20); carton(-7.5, .4, 9.62, (.2, .15, .17), -12)
    lamp(-4.6, 5, False, 'x'); lamp(-4.6, 8, False, 'x')
    for z in (4.5, 6.6, 8.7):
        box('metal', (-7.88, .48, z), (.05, .27, .5)); 
        for k in range(9): box('metal', (-7.82, .48, z - .44 + k * .11), (.02, .25, .035), solid=False)
    # storage
    shelf(1.63, 10.95, 90); shelf(4.9, 11.6); shelf(4.4, 6.45)
    carton(5.9, 0, 9.2, (.3, .28, .3), 8); carton(5.9, .56, 9.15, (.26, .22, .25), -14); carton(5.85, 0, 8.4, (.28, .24, .28), 30); carton(2.0, 0, 6.6, (.3, .3, .3), 5)
    for x, z in ((5.9, 10.5), (6.0, 7.3)): tube('metal', (x, 0, z), (x, .88, z), .29, 20, True); [tube('metal', (x, y - .012, z), (x, y + .012, z), .300, 20, True) for y in (.02, .30, .59, .86)]; col.append([x, .44, z, .27, .44, .27, 0., 'metal'])
    lamp(3.9, 9, True, 'x')
    # hall
    for x in (-2.2, 2.2): box('concrete', (x, H / 2, 20), (.22, H / 2, .22), skip='du')
    box('wood', (3.3, .55, 18.3), (.05, .55, 1.0)); box('wood', (3.25, 1.12, 18.3), (.2, .025, 1.08)); box('wood', (4.1, .55, 19.25), (.85, .55, .05)); box('wood', (4.1, 1.12, 19.3), (.9, .025, .2)); chair(4.2, 18.2, 80)
    t = np.radians(84); T = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); box('wood', (-.5, .40, 20.3), (.8, .02, .39), 12, tilt=T, solid=False); a = np.radians(12); col.append([-.5, .4, 20.3, .8, .39, .06, float(a), 'wood'])
    for s in (-.7, .7): tube('metal', (-.5 + s, .1, 20.4 - s * .2), (-.5 + s * 1.02, .14, 21.05 - s * .2), .018, 8, True); tube('metal', (-.5 + s, .7, 20.33 - s * .2), (-.5 + s * 1.02, .74, 20.98 - s * .2), .018, 8, True)
    for x, z, r in ((-4.1, 17.2, 0), (-3.2, 22.9, 180)):
        box('fabric', (x, .24, z), (.85, .2, .4), r); b = -1 if r == 0 else 1; box('fabric', (x, .58, z + b * .33), (.85, .3, .1), r)
        for s in (-.78, .78): box('fabric', (x + s, .42, z), (.09, .26, .42), r)
        for s in (-.36, .36): box('fabric', (x + s, .49, z - b * .05), (.345, .06, .32), r, solid=False)
    carton(1.2, 0, 22.9, (.35, .3, .3), 10); carton(1.9, 0, 23.0, (.28, .25, .3), -10); carton(1.25, .6, 22.95, (.28, .2, .24), 24); box('metal', (4.75, .95, 22.6), (.25, .95, .45)); carton(-4.5, 0, 20.1, (.28, .3, .3), 0)
    lamp(-2.5, 18.6, False, 'x'); lamp(2.5, 18.6, True, 'x'); lamp(0, 22.2, False, 'x')
    # fire door
    box('metal', (4.982, 1.05, 21.2), (.018, 1.05, .5)); box('dark', (4.945, 1.0, 21.2), (.02, .025, .38), solid=False); box('red', (4.985, 2.27, 21.2), (.014, .09, .28), solid=False)
    # kitchenette: counter, coffee machine, sink, fridge, table
    box('wood', (-1.65, .44, 13.0), (.28, .44, 1.5)); box('concrete', (-1.66, .90, 13.0), (.31, .02, 1.54)); box('wood', (-1.50, 1.80, 13.0), (.15, .32, 1.2))
    for i in range(6): box('dark', (-1.932, .46, 11.75 + i * .5), (.004, .36, .004), solid=False); box('metal', (-1.945, .74, 11.98 + i * .5), (.008, .008, .06), solid=False)
    for i in range(4): box('dark', (-1.652, 1.80, 11.95 + i * .7), (.004, .30, .004), solid=False)
    box('dark', (-1.52, 1.08, 12.15), (.11, .16, .10)); box('metal', (-1.62, .935, 12.15), (.17, .014, .11), solid=False); box('dark', (-1.66, 1.205, 12.15), (.10, .035, .09), solid=False); tube('metal', (-1.70, 1.14, 12.15), (-1.70, 1.175, 12.15), .016, 8, True); box('red', (-1.762, 1.21, 12.20), (.003, .008, .008), solid=False)
    box('metal', (-1.66, .921, 13.95), (.20, .003, .28), solid=False); box('dark', (-1.66, .9255, 13.95), (.16, .002, .23), solid=False); tube('metal', (-1.44, .92, 13.95), (-1.44, 1.16, 13.95), .012, 8); tube('metal', (-1.44, 1.16, 13.95), (-1.62, 1.16, 13.95), .010, 8, True)
    for x, z, r, h, m in ((-1.50, 13.05, .045, .15, 'metal'), (-1.52, 13.18, .04, .11, 'red'), (-1.49, 13.30, .05, .17, 'paper'), (-1.55, 12.62, .035, .09, 'paper')): tube(m, (x, .92, z), (x, .92 + h, z), r, 14, True)
    box('metal', (-1.70, .92, 15.02), (.31, .92, .30)); box('dark', (-2.014, 1.22, 15.02), (.003, .004, .29), solid=False); tube('metal', (-2.035, 1.32, 14.80), (-2.035, 1.62, 14.80), .010, 6, True); tube('metal', (-2.035, .8, 14.80), (-2.035, 1.1, 14.80), .010, 6, True)
    box('wood', (-3.75, .735, 13.9), (.55, .018, .40)); [tube('metal', (-3.75 + i * .48, 0, 13.9 + j * .33), (-3.75 + i * .48, .72, 13.9 + j * .33), .018, 8) for i in (-1, 1) for j in (-1, 1)]; chair(-4.35, 13.2, 40); chair(-3.5, 14.65, 190)
    for u, w, r in ((-.2, .1, 15), (.25, -.12, -30)): box('paper', (-3.75 + u, .755, 13.9 + w), (.105, .001, .148), r, 'd', False)
    box('wood', (-4.74, 1.0, 15.2), (.25, 1.0, .5)); box('dark', (-4.487, 1.0, 15.2), (.003, .96, .004), solid=False); [box('metal', (-4.47, 1.05, 15.2 + s * .05), (.012, .07, .006), solid=False) for s in (-1, 1)]
    carton(-4.65, 0, 10.9, (.28, .22, .24), 7); carton(-4.7, .44, 10.88, (.2, .13, .18), -16); tube('metal', (-4.78, 0, 11.75), (-4.78, .5, 11.75), .16, 18); col.append([-4.78, .25, 11.75, .15, .25, .15, 0., 'metal'])
    lamp(-3.2, 12.9, True)
    # plant room: breaker panel, water heater, fan unit, work shelf
    box('metal', (1.42, 1.45, 14.0), (.07, .42, .32)); box('dark', (1.494, 1.50, 14.0), (.005, .34, .27), solid=False); box('red', (1.52, 1.12, 14.0), (.03, .05, .022), solid=False)
    for j in range(2):
        for i in range(7): box('paper', (1.502, 1.40 + j * .22, 13.78 + i * .073), (.006, .045, .028), solid=False); box('dark', (1.512, 1.41 + j * .22, 13.78 + i * .073), (.007, .012, .010), solid=False)
    for z, r in ((13.82, .022), (13.95, .016), (14.14, .028)): tube('metal', (1.40, 1.86, z), (1.40, 2.8, z), r, 10)
    box('metal', (1.84, .66, 15.3), (.44, .66, .44)); [box('dark', (2.283, .35 + i * .09, 15.3), (.003, .02, .34), solid=False) for i in range(8)]; tube('metal', (1.75, 1.32, 15.4), (1.75, 2.8, 15.4), .13, 16)
    tube('metal', (4.62, .35, 12.72), (4.62, 1.75, 12.72), .27, 22, True); col.append([4.62, 1.05, 12.72, .25, .7, .25, 0., 'metal']); [tube('metal', (4.62 + d, 1.75, 12.72), (4.62 + d, 2.8, 12.72), .014, 8) for d in (-.1, .1)]; [box('metal', (4.62 + d, .175, 12.72), (.02, .175, .02), solid=False) for d in (-.15, .15)]
    box('wood', (4.79, .95, 14.35), (.20, .018, .75)); [box('metal', (4.79, .80, 14.35 + d), (.18, .14, .012), solid=False) for d in (-.6, .6)]; box('wood', (4.88, 1.45, 14.35), (.11, .015, .75))
    for x, y, z, r, h, m in ((4.86, .968, 13.8, .05, .20, 'metal'), (4.84, .968, 13.94, .045, .13, 'red'), (4.88, .968, 14.85, .06, .16, 'metal'), (4.90, 1.465, 14.0, .045, .18, 'paper'), (4.90, 1.465, 14.13, .04, .15, 'red'), (4.90, 1.465, 14.7, .055, .12, 'metal')): tube(m, (x, y, z), (x, y + h, z), r, 14, True)
    tube('metal', (4.6, 0, 15.35), (4.6, .3, 15.35), .15, 16); col.append([4.6, .15, 15.35, .14, .15, .14, 0., 'metal']); tube('wood', (4.55, .1, 15.40), (4.93, 1.5, 15.62), .013, 8, True)
    tube('metal', (1.5, 2.55, 12.45), (4.9, 2.55, 12.45), .04, 12); tube('metal', (1.5, 2.42, 12.42), (4.9, 2.42, 12.42), .025, 10)
    carton(3.3, 0, 12.75, (.24, .19, .2), 14)
    lamp(3.1, 14.2, True, 'x')
    # litter
    for x0, x1, z0, z1, n in ((-.7, .7, 1, 15.5, 34), (-7, -2, 3.5, 9.5, 46), (2, 5.5, 7, 11, 16), (-4, 4, 17, 23, 40), (-4.3, -2.4, 10.8, 15.4, 14), (2.4, 4.2, 12.8, 15.4, 10)):
        for _ in range(n): box('paper' if rs.random() < .75 else 'card', (rs.uniform(x0, x1), .003 + rs.uniform(0, .004), rs.uniform(z0, z1)), (.105, .0015, .148) if rs.random() < .7 else (.04, .0015, .06), rs.uniform(0, 360), 'd', False)


def room(m, top, x0, x1, z0, z1, y=0, h=None, roof='concrete'):
    """Floor and ceiling of a room."""
    h = h or H; c = ((x0 + x1) / 2, (z0 + z1) / 2); s = ((x1 - x0) / 2, (z1 - z0) / 2)
    box(m, (c[0], y - .05, c[1]), (s[0], .05, s[1]), skip='dnpbf')
    if CFG.get('ground'): deck(c[0], c[1], s[0], s[1], y)
    if top: box(top, (c[0], h + .05, c[1]), (s[0], .05, s[1]), skip='unpbf')
    if roof == 'concrete' and top == 'stucco': roof = 'stone'
    if top and roof: box(roof, (c[0], h + .16, c[1]), (s[0] + .3, .05, s[1] + .3), solid=False)

def cone(m, a, b, ra, rb, n=12):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; s = np.array([1., 0, 0]) if abs(d[1]) > .9 else np.cross(d, [0, 1, 0]); s /= np.linalg.norm(s); t = np.cross(d, s); k = 1 / MAT[m]['per']
    for i in range(n):
        x0, x1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n; q = [np.cos(x) * s + np.sin(x) * t for x in (x0, x1)]; nn = [(v + d * (ra - rb) / L) for v in q]; nn = [v / np.linalg.norm(v) for v in nn]; r = max(ra, rb)
        quad(m, np.array([a + q[0] * ra, a + q[1] * ra, b + q[1] * rb, b + q[0] * rb]), np.array([nn[0], nn[1], nn[1], nn[0]]), np.array([[x0 * r, 0], [x1 * r, 0], [x1 * r, L], [x0 * r, L]]) * k)

def solid(x, y, z, hx, hy, hz, m='metal', a=0.): put(x, y, z, hx, hy, hz, a, m)

def crate(x, y, z, s, r=0, m='wood'):
    """Shipping crate with a frame."""
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), y + p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a)); hx, hy, hz = s; box(m, R((0, hy, 0)), s, r); w = .045
    for i in (-1, 1):
        for j in (-1, 1):
            box(m, R((i * (hx - w), hy, j * (hz + .008))), (w, hy, .010), r, solid=False); box(m, R((i * (hx + .008), hy, j * (hz - w))), (.010, hy, w), r, solid=False)
        for v in (w, 2 * hy - w): box(m, R((0, v, i * (hz + .009))), (hx, w, .010), r, solid=False); box(m, R((i * (hx + .009), v, 0)), (.010, w, hz), r, solid=False)

def container(x, z, r, m, y=0, open_=False, num=None):
    """Twenty foot box, long axis along x before turning. The +x end has the doors."""
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), y + p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a)); L, W, h = 3.03, 1.22, 2.59
    if open_:
        box(m, R((0, 1.33, W - .03)), (L, 1.22, .03), r); box(m, R((0, 1.33, -W + .03)), (L, 1.22, .03), r); box(m, R((-L + .03, 1.33, 0)), (.03, 1.22, W), r); box(m, R((0, h - .04, 0)), (L, .04, W), r); box('wood', R((0, .07, 0)), (L, .05, W), r, solid=False)
        for s in (-1, 1): b = r + s * 108; q = np.radians(b); c = R((L, 1.33, s * (W - .02))); box(m, (c[0] + .6 * np.cos(q), c[1], c[2] - .6 * np.sin(q)), (.6, 1.2, .025), b)
    else:
        box(m, R((0, h / 2, 0)), (L - .02, h / 2 - .02, W - .02), r, skip='d' if y == 0 else ''); 
        for s in (-.9, -.3, .3, .9): tube('steel', R((L + .02, .15, s)), R((L + .02, h - .12, s)), .017, 6)
        box('dark', R((L - .012, h / 2, 0)), (.012, h / 2 - .1, .008), r, solid=False)
        for s in (-.6, .6): box('dirty', R((L + .001, 1.75, s)), (.003, .13, .17), r, solid=False)
    for i in (-1, 1):
        for j in (-1, 1): box(m, R((i * (L - .06), h / 2, j * (W - .05))), (.07, h / 2, .06), r, solid=False); box('dark', R((i * (L - .06), h - .05, j * (W - .06))), (.075, .06, .065), r, solid=False)
        box(m, R((0, .07, i * (W - .04))), (L, .07, .05), r, solid=False); box(m, R((0, h - .06, i * (W - .04))), (L, .06, .05), r, solid=False)

def post(x, z, y=5.6, m='sodium', dx=.7, dz=0):
    tube('steel', (x, 0, z), (x, y, z), .06, 10); box('concrete', (x, .12, z), (.18, .12, .18)); tube('steel', (x, y, z), (x + dx, y + .12, z + dz), .04, 8); solid(x, 1.5, z, .08, 1.5, .08)
    box('dark', (x + dx, y + .15, z + dz), (.22, .05, .14), solid=False); box(m, (x + dx, y + .092, z + dz), (.18, .006, .10), solid=False, skip='u')

def seat(x, z, r, m='fabric', w=.85):
    """Sofa facing its own +z."""
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a))
    box(m, R((0, .24, 0)), (w, .2, .4), r); box(m, R((0, .58, -.33)), (w, .3, .1), r); [box(m, R((s, .42, 0)), (.09, .26, .42), r) for s in (-w + .07, w - .07)]
    k = 1 if w < .7 else 2 if w < 1 else 3; q = (w - .16) / k
    for i in range(k): box(m, R(((i - (k - 1) / 2) * 2 * q, .49, .05)), (q - .015, .06, .32), r, solid=False)

def books(x, y, z, L, r=0, h=.24):
    """A row of spines."""
    a = np.radians(r); u = -L / 2; cs = ['red', 'navy', 'walnut', 'paper', 'dark', 'brass', 'cream', 'wood']
    while u < L / 2 - .05:
        w = rs.uniform(.012, .028); k = rs.uniform(.72, 1) * h; box(cs[rs.integers(len(cs))], (x + (u + w) * np.cos(a), y + k / 2, z - (u + w) * np.sin(a)), (w * .94, k / 2, .085), r, 'db', False); u += 2 * w + (rs.random() < .1) * rs.uniform(.03, .10)

def bookcase(x, z, r, w=.9, h=2.2, n=6):
    a = np.radians(r); R = lambda p: (x + p[0] * np.cos(a) + p[2] * np.sin(a), p[1], z - p[0] * np.sin(a) + p[2] * np.cos(a)); box('walnut', R((0, h / 2, -.15)), (w, h / 2, .012), r, solid=False); solid(x, h / 2, z, w, h / 2, .17, 'wood', a)
    for s in (-1, 1): box('walnut', R((s * w, h / 2, 0)), (.018, h / 2, .165), r, solid=False)
    for i in range(n + 1):
        y = .06 + i * (h - .08) / n; box('walnut', R((0, y, 0)), (w, .014, .16), r, solid=False)
        if i < n: q = R((0, y + .014, .03)); books(q[0], q[1], q[2], 2 * w - .08, r, min(.27, (h - .08) / n - .05))

def picture(x, y, z, hw, hh, r, cs):
    a = np.radians(r); n = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([np.cos(a), 0, -np.sin(a)]); c = np.array([x, y, z]); box('walnut', c, (hw + .04, hh + .04, .018), r, solid=False); box('paper', c + n * .012, (hw, hh, .010), r, solid=False)
    for _ in range(9): u, v, s, k = rs.uniform(-.7, .7), rs.uniform(-.7, .7), rs.uniform(.12, .45), rs.uniform(.08, .35); box(cs[rs.integers(len(cs))], c + n * .0205 + t * u * hw * (1 - s) + np.array([0, v * hh * (1 - k), 0]), (hw * s, hh * k, .003), r, solid=False)

def tree(x, z, h=4.2, r=.62):
    tube('walnut', (x, 0, z), (x, .7, z), .07, 8); solid(x, .9, z, .16, .9, .16, 'wood'); y = .45
    for a, b, t in ((.78, 1, .22), (1, .96, .22), (.96, .74, .22), (.74, .42, .2), (.42, .04, .14)): cone('leaves', (x, y, z), (x, y + t * h, z), r * a, r * b, 14); y += t * h
    cone('leaves', (x, .45, z), (x, .449, z), r * .78, .02, 14)

def hedge(x0, x1, z0, z1, h=1.15): box('leaves', ((x0 + x1) / 2, h / 2, (z0 + z1) / 2), ((x1 - x0) / 2, h / 2, (z1 - z0) / 2), skip='d')

def pot(x, z, s=1.):
    cone('stucco', (x, 0, z), (x, .42 * s, z), .15 * s, .21 * s, 14); box('earth', (x, .40 * s, z), (.13 * s, .005, .13 * s), solid=False); solid(x, .4 * s, z, .18 * s, .4 * s, .18 * s, 'plaster')
    for i in range(3): cone('leaves', (x + rs.uniform(-.05, .05), (.42 + .22 * i) * s, z + rs.uniform(-.05, .05)), (x, (.72 + .22 * i) * s, z), (.24 - .05 * i) * s, (.10 - .03 * i) * s, 9)

MAPS = dict(
    edificio=dict(build=edificio, H=2.8, sun=(-.80, .52, .30), sunE=34., sunC=(1, .87, .68), sky=(1.302, 1.68, 2.205), scale=5., look=(.66, 4., 1., 1.), backdrop=0, shadow=[-1, 1, 12, 13, 7],
        zones=[(-1.26, 1.26, -1, 16.05, 0), (-9, -1.26, 2, 10.1, 1), (1.26, 7, 5, 12.1, 2), (-6, 6, 16.05, 26, 3), (-5.2, -1.26, 10.1, 16.05, 4), (1.26, 5.2, 12.1, 16.05, 5)], inside=(-8, 6.5, .1, 24), heavy=(.2, 1.6, 16.8, 3.04), eyes=[(0, 1.5, 8), (-4.6, 1.5, 6.6), (3.9, 1.5, 9), (0, 1.5, 21), (-3.2, 1.5, 13), (3.1, 1.5, 14.2)]),
)

def charts(P, N, T, L, W, H):
    """World position and normal of every texel."""
    px = np.full((H, W, 3), 1e3, F); nm = np.zeros((H, W, 3), F); uv = L * [W, H] - .5
    for t in T:
        a, b, c = uv[t]; x0, y0 = np.maximum(np.floor(np.min([a, b, c], 0)).astype(int) - 1, 0); x1, y1 = np.ceil(np.max([a, b, c], 0)).astype(int) + 2
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        yy, xx = np.mgrid[y0:min(y1, H), x0:min(x1, W)]; w0 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den; w1 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den; w2 = 1 - w0 - w1
        m = np.minimum(np.minimum(w0, w1), w2) > -.6 / max(1, abs(den) ** .5); s = (slice(y0, y0 + m.shape[0]), slice(x0, x0 + m.shape[1]))
        px[s][m] = (w0[..., None] * P[t[0]] + w1[..., None] * P[t[1]] + w2[..., None] * P[t[2]])[m]; nm[s][m] = N[t[0]]
    return px, nm

def _quiet():
    """The filter in C, built once next to the temporary files. None where there is no compiler."""
    so = os.path.join(tempfile.gettempdir(), 'forge_quiet.so'); src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'quiet.c')
    try:
        if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src): subprocess.run(['cc', '-O3', '-march=native', '-fopenmp', '-shared', '-fPIC', '-o', so, src, '-lm'], check=True, capture_output=True)
        return ctypes.CDLL(so).quiet
    except (OSError, subprocess.CalledProcessError): return None

def denoise(E, mask, px, nm):
    """A-trous filter steered by world position and normal, so light never bleeds between unrelated charts."""
    # each chart has its own scale: what lies far away is coarse, a wall at hand is not
    gap = np.full((2, *mask.shape), 1e3, F); g = np.sqrt(np.sum((px[:, 1:] - px[:, :-1]) ** 2, -1)); g[~(mask[:, 1:] & mask[:, :-1])] = 1e3; gap[0, :, 1:] = g; gap[1, :, :-1] = g; texel = gap.min(0); mid = float(np.median(texel[mask & (texel < 900)])); texel = np.where(texel < 900, texel, mid)
    print('texel', mid); I = np.log1p(np.maximum(E, 0) * 8).astype(F)
    fast = _quiet()
    if fast:
        C = lambda A, t: np.ascontiguousarray(A, t); I = C(I, F); f, u = np.ctypeslib.ndpointer(F), np.ctypeslib.ndpointer(np.uint8); fast.argtypes = [f, f, f, u, f, ctypes.c_int, ctypes.c_int]; fast.restype = None; fast(I, C(px, F), C(nm, F), C(mask, np.uint8), C(texel, F), *mask.shape); return np.expm1(I) / 8
    # sparks: a texel far brighter than its whole neighbourhood is a lucky ray, not light
    for _ in range(2):
        acc = np.zeros_like(I); ws = np.full(E.shape[:2], 1e-3, F)
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                if not dx and not dy: continue
                sh = lambda A: np.roll(A, (dy, dx), (0, 1)); far = (max(abs(dx), abs(dy)) + 1.5) * texel * 1.5; w = (np.sum((sh(px) - px) ** 2, -1) < far * far) * (np.sum(sh(nm) * nm, -1) > .8) * sh(mask); acc += sh(I) * w[..., None]; ws += w
        m = acc / ws[..., None]; I = np.where((ws > 5)[..., None], np.minimum(I, m + .75), I)
    for lv, sig in ((0, .9), (1, .55), (2, .32), (3, .20)):
        st = 1 << lv; acc = I * .1; ws = np.full(E.shape[:2], .1, F); lum = I.mean(-1)
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                sh = lambda A: np.roll(A, (dy * st, dx * st), (0, 1))
                k = np.exp(-(dx * dx + dy * dy) / 3.); q = sh(I); d2 = np.sum((sh(px) - px) ** 2, -1); far = (max(abs(dx), abs(dy)) * st + 1.5) * texel * 1.5
                w = k * (d2 < far * far) * (np.sum(sh(nm) * nm, -1) > .8) * np.exp(-np.abs(q.mean(-1) - lum) / sig) * sh(mask); acc = acc + q * w[..., None]; ws = ws + w
        I = acc / ws[..., None]
    return np.expm1(I) / 8

# ---------------------------------------------------------------- simple houses and their furniture
def roof(m, w, d, y, rise, over=.45, r=0):
    """Two slopes with the ridge along x."""
    q = np.arctan2(rise, d); L = np.hypot(d, rise) + over
    for s in (-1, 1): a = q * s; T = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); n = np.array([0, -np.sin(q) * L, np.cos(q) * L * s]); box(m, (0, y + rise + n[1] / 2, n[2] / 2), (w + over, .02, L / 2), r, tilt=T, solid=False)
    solid(0, y + rise * .5, 0, w + over, .05, d + over * .8, 'metal')
def gable(m, x, d, h, rise, t=.045, z=0.):
    """Triangle of wall under a roof whose ridge runs along x."""
    k = 1 / MAT[m]['per']
    for s_ in (-1, 1):
        for a, b in ((-d, 0.), (0., d)):
            q = np.array([(a, h), (b, h), (b, h + (rise if b == 0 else 0)), (a, h + (rise if a == 0 else 0))], float); q = q if s_ < 0 else q[::-1]; P = np.stack([np.full(4, x + s_ * t), q[:, 1], z + q[:, 0]], 1); quad(m, P, np.array([s_, 0., 0]), np.stack([q[:, 0], q[:, 1]], 1) * k)
def window_(axis, at_, s, e, y0, y1, out=1, shut=False):
    for u in (s + .03, e - .03): c, h = [u, (y0 + y1) / 2, at_], [.035, (y1 - y0) / 2, .075]; box('oldwood', c if axis == 'x' else [c[2], c[1], c[0]], h if axis == 'x' else [h[2], h[1], h[0]], solid=False)
    for y in (y0 + .02, y1 - .02): c, h = [(s + e) / 2, y, at_], [(e - s) / 2, .03, .085]; box('oldwood', c if axis == 'x' else [c[2], c[1], c[0]], h if axis == 'x' else [h[2], h[1], h[0]], solid=False)
    # shutters folded back against the wall
    for u in (s - (e - s) * .27, e + (e - s) * .27): c, h = [u, (y0 + y1) / 2, at_ + out * .075], [(e - s) * .25, (y1 - y0) / 2, .015]; box('timber', c if axis == 'x' else [c[2], c[1], c[0]], h if axis == 'x' else [h[2], h[1], h[0]], solid=False)
def hut(w, d, h, gaps_s=(), gaps_n=(), gaps_e=(), gaps_w=(), m='planks', rise=1.0, floor='planks', top='zinc'):
    """A plank house, centred, its long side along x. Gaps are (start, end, bottom, top)."""
    k = dict(t=.045, m=m, h=h, foot=None); box(floor, (0, .02, 0), (w, .03, d), solid=False)
    wall('x', -d, -w, w, gaps_s, **k); wall('x', d, -w, w, gaps_n, **k); wall('z', w, -d, d, gaps_w, **k); wall('z', -w, -d, d, gaps_e, **k)
    for x in (-w, w):
        for z in (-d, d): box('oldwood', (x, h / 2, z), (.07, h / 2, .07), solid=False)
        gable(m, x, d, h, rise)
    for z in np.linspace(-d + .3, d - .3, 4): box('oldwood', (0, h + .02, z), (w, .05, .05), solid=False)
    roof(top, w, d, h, rise)
def bulb(x, y, z): tube('dark', (x, y + .55, z), (x, y + .06, z), .006, 5); tube('bulb', (x, y - .05, z), (x, y + .06, z), .034, 8, True)
def table(x, z, r, w=.9, d=.38, h=.74):
    with at(x, 0, z, r):
        for i in range(4): box('timber', (0, h, -d + d * .25 + i * d * .5), (w, .02, d * .24), solid=False)
        [box('oldwood', (i * (w - .1), h / 2, j * (d - .06)), (.035, h / 2, .035), solid=False) for i in (-1, 1) for j in (-1, 1)]; solid(0, h - .1, 0, w, .12, d, 'wood')
def bench(x, z, r, w=.9):
    with at(x, 0, z, r): box('timber', (0, .44, 0), (w, .022, .15)); [box('oldwood', (i * (w - .15), .21, 0), (.03, .21, .12), solid=False) for i in (-1, 1)]

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
_pr = np.random.default_rng(11).random((256, 256))
def value(x, z, s=0):
    """Smooth noise, -1..1."""
    x, z = np.asarray(x, float) + s * 17.31, np.asarray(z, float) + s * 9.17; i, j = np.floor(x).astype(int), np.floor(z).astype(int); u, v = x - i, z - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10); P = lambda a, b: _pr[a & 255, b & 255]
    return ((P(i, j) * (1 - u) + P(i + 1, j) * u) * (1 - v) + (P(i, j + 1) * (1 - u) + P(i + 1, j + 1) * u) * v) * 2 - 1

def flora_shade(flora, H):
    """Rough leaves and trunks that only shade the baked light: squares for foliage, thin prisms for trunks."""
    r = np.random.default_rng(3); C, S, B = [], [], []
    for k, a in flora.items():
        if not len(a): continue
        x, z, sc = a[:, 0], a[:, 1], a[:, 3]; y = H(x, z); n, hh, rr, q, tr = SHADE_[k]
        for i in range(n):
            t = r.random((len(a), 3)); th = t[:, 0] * 2 * np.pi; rad = np.sqrt(t[:, 1]) * rr * sc; C.append(np.stack([x + np.cos(th) * rad, y + sc * (hh[0] + (hh[1] - hh[0]) * t[:, 2]), z + np.sin(th) * rad], 1)); S.append(q * sc * r.uniform(.7, 1.3, len(a)))
        if tr: B.append(np.stack([x, y, z, tr[0] * sc, tr[1] * sc], 1))
    C, S = np.concatenate(C), np.concatenate(S); N = r.normal(size=(len(C), 3)) * [1, 1.5, 1]; N /= np.linalg.norm(N, axis=1, keepdims=True); U = np.cross(N, r.normal(size=N.shape)); U /= np.linalg.norm(U, axis=1, keepdims=True); W = np.cross(N, U); h = S[:, None] / 2
    P = np.stack([C - U * h - W * h, C + U * h - W * h, C + U * h + W * h, C - U * h + W * h], 1).reshape(-1, 3); leaves = (P, np.arange(len(P)).reshape(-1, 4))
    B = np.concatenate(B) if B else np.zeros((0, 5)); an = np.arange(6) * np.pi / 3; ring = np.stack([np.cos(an), np.sin(an)], 1); V = np.concatenate([np.stack([B[:, None, 0] + ring[None, :, 0] * B[:, None, 3], np.broadcast_to(B[:, None, 1] + e * B[:, None, 4] - .3, (len(B), 6)), B[:, None, 2] + ring[None, :, 1] * B[:, None, 3]], -1) for e in (0, 1)], 1).reshape(-1, 3); o = np.arange(len(B))[:, None] * 12; i = np.arange(6); j = (i + 1) % 6; Q = np.stack([o + i, o + j, o + j + 6, o + i + 6], -1).reshape(-1, 4)
    return leaves, (V, Q)
# pieces per plant, height range, radius, size of a piece, trunk (radius, height); all for scale 1
SHADE_ = dict(gigante=(300, (22, 38), 9., 1.7, (.95, 30)), alto=(92, (11, 21), 3.7, 1.35, (.27, 17)), fino=(14, (3.4, 8.3), 1.3, .85, (.06, 6.5)), acacia=(20, (3.9, 5.5), 3.0, 1.5, (.15, 4.2)), capim=(1, (.1, .6), .15, .35, None), dendem=(10, (3.4, 6.), 2.6, .8, (.20, 4.)), coqueiro=(12, (7.2, 8.8), 2.6, .7, (.15, 8)), feto=(3, (.25, .95), .55, .42, None), folha=(4, (.4, 1.7), .45, .45, None), arbusto=(5, (.3, 1.6), .6, .45, None), moita=(1, (.1, .6), .15, .35, None), erva=(1, (.12, .35), .15, .28, None), liana=(3, (2., 9.), .2, .35, None))

def main():
    import bpy, xatlas
    from PIL import Image
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    global H, CFG
    name = sys.argv[1]; CFG = MAPS[name] if name in MAPS else importlib.import_module(name).PLACE; out = sys.argv[2]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 24; S = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
    H = CFG['H']; SUN = np.array(CFG['sun'], float); SUN /= np.linalg.norm(SUN); SUN_E = CFG['sunE']; SUN_C = np.array(CFG['sunC']); SKY = np.array(CFG['sky']); flood = CFG.get('flood'); land = CFG.get('ground')
    CFG['build']()
    P, N, U, T, M = np.concatenate(pos).astype(F), np.concatenate(nor).astype(F), np.concatenate(uv).astype(F), np.concatenate(tri).astype(np.uint32), np.array(mat)
    area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); ok = area > 1e-9; T, M = T[ok], M[ok]
    print(len(T), 'tris, area', area.sum() / 2)
    dens = np.concatenate(fine).reshape(-1, 4, 1) if 'far' not in CFG else np.concatenate(fine).reshape(-1, 4, 1) * CFG['far'](P.reshape(-1, 4, 3).mean(1))[:, None, None]
    q4 = P.reshape(-1, 4, 3); mid = q4.mean(1, keepdims=True); PX = (mid + (q4 - mid) * dens).reshape(-1, 3).astype(F); at_ = xatlas.Atlas(); at_.add_mesh(PX, T, N); po = xatlas.PackOptions(); po.resolution = S; po.padding = 3; po.bilinear = True; at_.generate(xatlas.ChartOptions(), po)
    vm, T2, L = at_[0]; P, N, U, T = P[vm], N[vm], U[vm], T2.astype(np.uint32); L = L.astype(F); print('atlas', at_.width, at_.height, round(at_.utilization, 2)); W_, H_ = at_.width, at_.height
    # ---- Cycles
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 7; sc.cycles.sample_clamp_indirect = 12; sc.cycles.use_denoising = False
    z = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
    def mesh(name, V, Q, uvs=None):
        me = bpy.data.meshes.new(name); me.from_pydata(z(V).tolist(), [], Q.tolist())
        if uvs is not None: me.uv_layers.new(name='l').data.foreach_set('uv', uvs[Q.reshape(-1)].astype(F).reshape(-1))
        ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
    image = lambda n, w, h: bpy.data.images.new(n, w, h, float_buffer=True, alpha=True)
    def paint(n, alb, img, emit=None, tr=None):
        m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*alb, 1); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = 0
        if emit: e = max(emit); b.inputs['Emission Color'].default_value = (*(c / e for c in emit), 1)
        if tr: t = nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*tr, 1); x = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(b.outputs[0], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(x.outputs[0], nt.nodes['Material Output'].inputs[0])
        if img: i = nt.nodes.new('ShaderNodeTexImage'); i.image = img; nt.nodes.active = i
        return m
    img = image('b', W_, H_); ob = mesh('w', P, T, L)
    for k in MATS: ob.data.materials.append(paint(k, MAT[k]['alb'], img, MAT[k]['emit']))
    ob.data.polygons.foreach_set('material_index', M.astype(np.int32)); ob.data.update()
    # the ground is a grid with a picture of its own
    if land:
        gx0, gx1, gz0, gz1, gs = CFG['extent']; nx, nz = round((gx1 - gx0) / gs) + 1, round((gz1 - gz0) / gs) + 1; X, Z = np.meshgrid(np.linspace(gx0, gx1, nx), np.linspace(gz0, gz1, nz)); Y = land(X, Z); GP = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(F)
        i = (np.arange(nz - 1)[:, None] * nx + np.arange(nx - 1)[None]).reshape(-1); GT = np.concatenate([np.stack([i, i + nx, i + nx + 1], 1), np.stack([i, i + nx + 1, i + 1], 1)]).astype(np.uint32); e = .3; gn = np.stack([land(X - e, Z) - land(X + e, Z), np.full_like(X, 2 * e), land(X, Z - e) - land(X, Z + e)], -1); gn /= np.linalg.norm(gn, axis=-1, keepdims=True); GN = gn.reshape(-1, 3).astype(F)
        GU = np.stack([(X - gx0) / (gx1 - gx0), (Z - gz0) / (gz1 - gz0)], -1).reshape(-1, 2).astype(F); GR = CFG.get('groundpx', 512); gi = image('g', GR, GR); go = mesh('g', GP, GT, GU); go.data.materials.append(paint('g', CFG.get('soil', (.10, .072, .040)), gi)); go.data.polygons.foreach_set('use_smooth', [True] * len(GT))
        fl = CFG.get('flora')
        if fl:
            (lv, lq), (tv, tq) = flora_shade(fl, land); o = mesh('leaf', lv, lq); o.data.materials.append(paint('leaf', (.045, .085, .022), None, tr=(.055, .105, .020))); o = mesh('trunk', tv, tq); o.data.materials.append(paint('trunk', (.15, .12, .09), None)); print('shade', len(lq), 'leaves', len(tq) // 6, 'trunks')
    # small cubes that measure the light in the air, one pixel for each side
    grids = [dict(g) for g in CFG.get('probes') or [dict(box=CFG['inside'], step=.75, ys=(.4, 1.2, 2.0))]]; allp = []
    for g in grids:
        x0, x1, z0, z1 = g['box']; st = g['step']; g['x'], g['z'], g['y'] = np.arange(x0 + st / 3, x1 + st * .4, st), np.arange(z0 + st / 3, z1 + st * .4, st), np.array(g['ys'], float); Q = np.stack(np.meshgrid(g['y'], g['z'], g['x'], indexing='ij'), -1)[..., [2, 0, 1]].reshape(-1, 3)
        if 'base' in g: Q[:, 1] += g['base']
        elif land: Q[:, 1] += floor_at(land, Q[:, 0], Q[:, 2])
        g['n'] = len(Q); allp.append(Q)
    Q = np.concatenate(allp); K = 6 * len(Q); pw = int(np.ceil(np.sqrt(K))); ph = -(-K // pw); pi_ = image('p', pw, ph); c = .015; faces = []
    for ax in range(3):
        for sg in (1, -1): n = np.zeros(3); n[ax] = sg; t = np.roll(n, 1) * 1.; b = np.cross(n, t); faces.append(np.stack([n * c - t * c - b * c, n * c + t * c - b * c, n * c + t * c + b * c, n * c - t * c + b * c]))
    V = (Q[:, None, None] + np.array(faces)[None]).reshape(-1, 3); ij_ = np.arange(K); cu = np.stack([(ij_ % pw + .5) / pw, (ij_ // pw + .5) / ph], 1); d = np.array([[-.49, -.49], [.49, -.49], [.49, .49], [-.49, .49]]) / [pw, ph]; co = mesh('p', V, np.arange(len(V)).reshape(-1, 4), (cu[:, None] + d[None]).reshape(-1, 2)); co.data.materials.append(paint('p', (.5, .5, .5), pi_)); co.hide_render = True; print(len(Q), 'probes', pw, ph)
    li = bpy.data.lights.new('s', 'SUN'); li.energy = SUN_E; li.angle = .009; li.color = SUN_C; lo = bpy.data.objects.new('s', li); sc.collection.objects.link(lo)
    lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((SUN[0], -SUN[2], SUN[1])).to_track_quat('Z', 'Y')
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (*(SKY / SKY.max()), 1); bg.inputs[1].default_value = float(SKY.max())
    def bake(f, o=None, im=None):
        o, im = o or ob, im or img
        for q in bpy.data.objects: q.select_set(q == o)
        bpy.context.view_layer.objects.active = o; w, h = im.size; bpy.ops.object.bake(type='DIFFUSE', pass_filter=f, margin=0, use_clear=True); a = np.empty(w * h * 4, F); im.pixels.foreach_get(a); return a.reshape(h, w, 4).copy()
    glow = [(bpy.data.materials[k].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], max(MAT[k]['emit']) * MAT[k]['boost'], MAT[k]['kind'] == 7) for k in MATS if MAT[k]['emit']]
    def power(on):  # what burns by itself belongs to the light that is always there
        for s, e, own in glow: s.default_value = e if on != own else 0
    R = {}
    def soak(tag, sky, sun, lamps, spp_=None):
        """Everything that bounces, and what arrives straight from the sky and the lamps. The game adds the sun's direct light itself."""
        todo = [('', ob, img, spp)] + ([('g', go, gi, spp)] if land else []) + [('p', co, pi_, max(96, spp * 2))]; bg.inputs[1].default_value = float(SKY.max()) if sky else 0; power(lamps)
        for part, f in (('INDIRECT', sun), ('DIRECT', False)):
            li.energy = SUN_E if f else 0
            # the lamps are many and small, so they need more rays than the sky; without bounces those are cheap
            more = 1 if tag == 'day' else CFG.get('lampspp', 9) if part == 'DIRECT' else 2 if CFG.get('nightground') else 1; sc.cycles.sample_clamp_indirect = 12 if tag == 'day' else 5
            for q, o, im, n in todo: co.hide_render = q != 'p'; sc.cycles.samples = n if q == 'p' else n * more; a = bake({part}, o, im); R[tag + q] = a if part == 'INDIRECT' else R[tag + q] + a
    # without electricity: sky and sun. A flood light is a lamp too, so it goes with the others.
    if os.environ.get('RAW'): R = dict(np.load(f'{out}/raw.npz'))  # only the work after the light, on what was baked before
    else: soak('day', True, not flood, False); soak('lit', False, bool(flood), True); np.savez(f'{out}/raw.npz', **R)
    day, lit = R['day'], R['lit']; mask = day[..., 3] > .5
    ij = distance_transform_edt(~mask, return_distances=False, return_indices=True); fill = lambda a: a[ij[0], ij[1]]
    px, nm = charts(P, N, T, L, W_, H_); E = fill(denoise(day[..., :3] * np.pi, mask, px, nm)); EL = fill(denoise(lit[..., :3] * np.pi, mask, px, nm))
    SC = CFG['scale']
    def save(e, name, q=95):
        e = np.clip(e / SC, 0, 1); e = np.where(e <= .0031308, e * 12.92, 1.055 * np.maximum(e, 1e-9) ** (1 / 2.4) - .055); e += (np.random.default_rng(0).random(e.shape) - .5) / 255
        Image.fromarray((np.clip(e, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.webp', quality=q, method=5)
    save((E + EL)[::-1], 'light'); save(E[::-1], 'dark'); print('light mean', (E + EL)[mask].mean(0), 'dark', E[mask].mean(0), 'p99', np.percentile((E + EL)[mask], 99.5, axis=0))
    if land:
        gd, gl = R['dayg'], R['litg']; so = lambda a: gaussian_filter(a[..., :3] * np.pi, (.8, .8, 0), mode='nearest'); save(so(gd) + so(gl), 'ground', 90)
        if CFG.get('nightground'): save(so(gd), 'groundoff', 90)
        print('ground light', (so(gd) + so(gl)).mean((0, 1)))
        n = CFG.get('splatpx', 1024); a = (np.arange(n) + .5) / n; X, Z = np.meshgrid(gx0 + a * (gx1 - gx0), gz0 + a * (gz1 - gz0)); Image.fromarray((np.clip(CFG['splat'](X, Z), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/splat.webp', quality=88, method=5)
    # ---- probes: what lies inside a wall takes the value of its neighbour
    AP, AT = (np.concatenate([P, GP]), np.concatenate([T, GT + len(P)])) if land else (P, T); AN = np.concatenate([N[T[:, 0]], GN[GT[:, 0]]]) if land else N[T[:, 0]]
    bvh = BVHTree.FromPolygons(AP.tolist(), AT.tolist()); k = 20; i = np.arange(k) + .5; phi = np.arccos(1 - 2 * i / k); th = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(phi), np.cos(phi), np.sin(th) * np.sin(phi)], 1).tolist(); back = np.zeros(len(Q))
    for a, g in enumerate(Q.tolist()):
        for q in D:
            h, n, f, dist = bvh.ray_cast(g, q)
            if f is not None and AN[f] @ q > 0: back[a] += 1
    valid = back <= k * .25; pd, pl = R['dayp'], R['litp']; get = lambda a: np.maximum(a[..., :3].reshape(-1, 3)[:K].reshape(-1, 6, 3) * np.pi, 0); pr = [get(pd) + get(pl), get(pd)]
    pack = lambda a: base64.b64encode(np.clip(np.round(a.reshape(-1) * 500), 0, 65535).astype(np.uint16).tobytes()).decode()  # 1/500 steps
    probes, o = [], 0
    for g in grids:
        dim = (len(g['y']), len(g['z']), len(g['x'])); s_ = slice(o, o + g['n']); o += g['n']; v = valid[s_].reshape(dim); ij = distance_transform_edt(~v, return_distances=False, return_indices=True, sampling=(1, 1, 1)); q = [a[s_].reshape(*dim, 6, 3)[ij[0], ij[1], ij[2]] for a in pr]
        probes.append(dict(**({'base': g['base']} if 'base' in g else {}), origin=[round(float(g['x'][0]), 3), float(g['y'][0]), round(float(g['z'][0]), 3)], step=[g['step'], float(g['y'][1] - g['y'][0]), g['step']], ys=[float(a) for a in g['y']], dim=[dim[2], dim[0], dim[1]], lit=pack(q[0]), dark=pack(q[1]) if np.abs(q[0] - q[1]).max() > .02 else ''))
    used = [k for i, k in enumerate(MATS) if (M == i).any()]; tiles = sorted({MAT[k]['tile'] for k in used if MAT[k]['tile']} | {'fabric'} | set(CFG.get('tiles', [])))
    data = dict(sun=SUN.tolist(), sunE=(SUN_C * SUN_E).tolist(), flood=bool(flood), sky=SKY.tolist(), scale=SC, height=H, backdrop=CFG['backdrop'], look=CFG['look'], shadow=CFG['shadow'], zones=CFG['zones'], eyes=CFG['eyes'], inside=CFG['inside'], roofs=CFG.get('roofs', []), heavy=CFG['heavy'], tiles=tiles,
                materials={k: [tiles.index(MAT[k]['tile']) if MAT[k]['tile'] else -1, MAT[k]['metal'], MAT[k]['rough'], MAT[k]['kind'], *(MAT[k]['emit'] or MAT[k]['tint'])] for k in used},
                colliders=[[*[round(float(q), 4) for q in c[:7]], c[7]] for c in col], probes=probes, doors=doors, decks=decks, props=props, panes=[q for q in panes if q[3] > .35 and q[4] > .3 and q[1] - q[4] > .42])
    for k in ('cell', 'fog', 'reach', 'tints', 'water', 'music', 'beams', 'sources', 'dry', 'green', 'lush', 'road', 'beyond', 'walk', 'bays', 'torre', 'lift'):
        if k in CFG: data[k] = CFG[k]
    if torres: data['torres'] = torres
    if bancas: data['bancas'] = bancas
    if knocks: data['batentes'] = knocks
    if land:
        lo_ = float(Y.min()); unit_ = max(.002, (float(Y.max()) - lo_) / 65000); data['ground'] = dict(x=gx0, z=gz0, step=gs, nx=nx, nz=nz, low=lo_, unit=unit_, layers=[tiles.index(t) for t in CFG['layers']], data=base64.b64encode(np.round((Y - lo_) / unit_).astype(np.uint16).tobytes()).decode(), night=bool(CFG.get('nightground')))
        if CFG.get('flora'):
            fk = list(CFG['flora']); fx = CFG.get('floraextent', CFG['extent'][:4]); qn = lambda v, a, b: np.clip(np.round((v - a) / (b - a) * 65535), 0, 65535); A = np.concatenate([np.stack([np.full(len(a), i), qn(a[:, 0], fx[0], fx[1]), qn(a[:, 1], fx[2], fx[3]), qn(a[:, 2] % (2 * np.pi), 0, 2 * np.pi), qn(a[:, 3], 0, 4), qn(a[:, 4], 0, 1)], 1) for i, a in enumerate(CFG['flora'].values())]).astype(np.uint16)
            # nothing low grows through a wooden floor
            px, pz = A[:, 1] / 65535 * (fx[1] - fx[0]) + fx[0], A[:, 2] / 65535 * (fx[3] - fx[2]) + fx[2]; py = Y[np.clip(np.round((pz - gz0) / gs).astype(int), 0, nz - 1), np.clip(np.round((px - gx0) / gs).astype(int), 0, nx - 1)]; low_ = np.isin(np.array(fk)[A[:, 0]], ['capim', 'erva', 'moita', 'arbusto']); under = np.zeros(len(A), bool)
            for x_, z_, hx, hz, t_, y0, y1 in decks: dx, dz = px - x_, pz - z_; under |= low_ & (np.abs(dx * np.cos(t_) - dz * np.sin(t_)) < hx + .1) & (np.abs(dx * np.sin(t_) + dz * np.cos(t_)) < hz + .1) & (np.abs(max(y0, y1) - py - .17) < .58)
            A = A[~under]
            data['flora'] = dict(kinds=fk, box=list(fx), n=len(A), data=base64.b64encode(A.tobytes()).decode()); print('plants', {k: len(a) for k, a in CFG['flora'].items()})
    json.dump(data, open(f'{out}/level.json', 'w'), separators=(',', ':'))
    # ---- mesh
    buf = bytearray(); views, acc, prims = [], [], []
    def add(a, t, tg):
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=tg)); buf.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType=5126 if a.dtype == F else 5125, count=len(a), type=t)
        if t == 'VEC3': d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(d); return len(acc) - 1
    L2 = L.copy(); L2[:, 1] = 1 - L2[:, 1]
    for i, k in enumerate(MATS):
        t = T[M == i]
        if not len(t): continue
        u, inv = np.unique(t, return_inverse=True); prims.append(dict(attributes=dict(POSITION=add(P[u], 'VEC3', 34962), NORMAL=add(N[u], 'VEC3', 34962), TEXCOORD_0=add(U[u], 'VEC2', 34962), TEXCOORD_1=add(L2[u], 'VEC2', 34962)), indices=add(inv.reshape(-1).astype(np.uint32), 'SCALAR', 34963), material=i))
    g = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=prims)], materials=[dict(name=k) for k in MATS], bufferViews=views, accessors=acc, buffers=[dict(byteLength=len(buf))])).encode(); g += b' ' * (-len(g) % 4)
    open(f'{out}/level.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(g) + len(buf)) + struct.pack('<II', len(g), 0x4E4F534A) + g + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))

def floor_at(land, x, z):
    """Height someone stands at: the ground, or a floor built above it."""
    y = np.full(np.shape(x), -np.inf)
    for cx, cz, hx, hz, a, y0, y1 in decks:
        if CFG and CFG.get('torre') and min(y0, y1) > 2: continue  # the floors of a house, one above the other
        dx, dz = x - cx, z - cz; u, w = np.cos(a) * dx - np.sin(a) * dz, np.sin(a) * dx + np.cos(a) * dz; m = (np.abs(u) <= hx) & (np.abs(w) <= hz); y = np.where(m, np.maximum(y, y0 + (y1 - y0) * (u + hx) / (2 * hx)), y)
    return np.where(np.isfinite(y), y, land(x, z))

if __name__ == '__main__':
    import level  # the places import this file under its own name, so everything has to happen there
    level.main()
