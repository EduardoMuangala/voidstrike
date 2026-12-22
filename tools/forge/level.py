"""Abandoned office floor: geometry, collision, baked light and light probes.
`python level.py <outdir> [samples] [size]`. Baked with Cycles; sun *direct* light is left out because the game adds it live."""
import sys, json, struct
import numpy as np
F = np.float32
H = 2.8
MATS = ['plaster', 'floor', 'concrete', 'wood', 'ceiling', 'metal', 'card', 'fabric', 'dark', 'lamp', 'paper', 'red']
ALB = dict(plaster=(.50, .48, .42), floor=(.22, .21, .18), concrete=(.29, .28, .26), wood=(.18, .095, .048), ceiling=(.55, .53, .49), metal=(.17, .18, .18),
           card=(.35, .23, .12), fabric=(.075, .085, .10), dark=(.02, .02, .022), lamp=(.8, .8, .8), paper=(.6, .59, .55), red=(.35, .02, .015))
M_PER_TILE = dict(plaster=2.6, floor=2.0, concrete=2.2, wood=1.1, ceiling=1.2, metal=1.4, card=.6, fabric=.55)
SUN = np.array([-.80, .52, .30]); SUN /= np.linalg.norm(SUN); SUN_E = 34.0; SUN_C = np.array([1, .87, .68]); SKY = np.array([.62, .80, 1.05]) * 2.1

pos, nor, uv, tri, mat, col = [], [], [], [], [], []
nv = 0
rs = np.random.default_rng(5)

def quad(m, p, n, u):
    global nv
    pos.append(p); nor.append(np.repeat([n], 4, 0) if np.ndim(n) == 1 else n); uv.append(u); tri.append(np.array([[0, 1, 2], [0, 2, 3]]) + nv); mat.extend([MATS.index(m)] * 2); nv += 4

def box(m, c, h, r=0, skip='', solid=True, tilt=None):
    """c centre, h half size, r yaw in degrees. skip: faces never seen (d=down u=up n/p x, b/f z)."""
    c, h = np.array(c, float), np.array(h, float); a = np.radians(r); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    if tilt is not None: R = R @ tilt
    k = 1 / M_PER_TILE.get(m, 1); off = rs.random(2) if r or m in ('wood', 'metal', 'card') else np.zeros(2)
    for ax, s, name in ((0, -1, 'n'), (0, 1, 'p'), (1, -1, 'd'), (1, 1, 'u'), (2, -1, 'b'), (2, 1, 'f')):
        if name in skip: continue
        n = np.zeros(3); n[ax] = s; t = np.array([0, 0, -s]) if ax == 0 else np.array([1, 0, 0]) if ax == 1 else np.array([s, 0, 0]); b = np.cross(n, t)
        P = np.array([n * h + t * h * i + b * h * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        W = P + c if not r else P
        if m == 'card': U = (np.array([[0, 0], [1, 0], [1, 1], [0, 1]]) * [1, 1])
        else: U = np.stack([W @ t, W @ b], 1) * k + off
        if m == 'wood' and abs(t @ h) > abs(b @ h): U = U[:, ::-1]
        quad(m, P @ R.T + c, R @ n, U)
    if solid: col.append([*map(float, c), *map(float, h), float(a), m])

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

def wall(axis, at, a, b, holes=(), t=.1, m='plaster'):
    """Wall along `axis` ('x' or 'z') centred on `at`, cut by (start, end, bottom, top) holes."""
    def seg(s, e, y0, y1):
        if e - s < .01 or y1 - y0 < .01: return
        c, h = [(s + e) / 2, (y0 + y1) / 2, at], [(e - s) / 2, (y1 - y0) / 2, t]
        if axis == 'z': c, h = [c[2], c[1], c[0]], [h[2], h[1], h[0]]
        box(m, c, h, skip=('d' if y0 == 0 else '') + ('u' if y1 == H else ''))
        if y0 == 0 and m == 'plaster':
            hh = list(h); hh[1] = .05; hh[2 if axis == 'x' else 0] += .012; box('dark', [c[0], .05, c[2]], hh, skip='d', solid=False)
    x = a
    for s, e, y0, y1 in sorted(holes):
        seg(x, s, 0, H); seg(s, e, 0, y0); seg(s, e, y1, H); x = e
    seg(x, b, 0, H)

def window(axis, at, s, e, y0, y1, out):
    w = .03
    def bar(u, y, hu, hy, d=.03, m='wood', o=0):
        c, h = [u, y, at + o], [hu, hy, d]
        if axis == 'z': c, h = [c[2], y, u], [d, hy, hu]
        box(m, c, h, solid=False)
    for u in (s + w, e - w, (s + e) / 2): bar(u, (y0 + y1) / 2, w, (y1 - y0) / 2)
    for y in (y0 + w, y1 - w, y0 + (y1 - y0) * .68): bar((s + e) / 2, y, (e - s) / 2, w)
    bar((s + e) / 2, y0 - .02, (e - s) / 2 + .06, .02, .16, 'concrete', -out * .06)

def frame(axis, at, s, e, top):
    for u, y, hu, hy in ((s - .03, top / 2, .04, top / 2), (e + .03, top / 2, .04, top / 2), ((s + e) / 2, top + .03, (e - s) / 2 + .07, .04)):
        c, h = [u, y, at], [hu, hy, .125]
        if axis == 'z': c, h = [at, y, u], [.125, hy, hu]
        box('wood', c, h, solid=False)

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

def lamp(x, z, on, along='z'):
    h = (.15, .035, .62) if along == 'z' else (.62, .035, .15); box('metal', (x, H - .035, z), h, solid=False, skip='u')
    g = (h[0] - .02, .006, h[2] - .02); box('lamp' if on else 'paper', (x, H - .074, z), g, solid=False, skip='u')

def build():
    # floors and ceilings
    for x0, x1, z0, z1 in ((-1.25, 1.25, -.1, 16.1), (-8.1, -1.25, 2.9, 10.1), (1.25, 6.6, 5.9, 12.1), (-5.1, 5.1, 16.1, 24.1)):
        c = ((x0 + x1) / 2, 0, (z0 + z1) / 2); h = ((x1 - x0) / 2, .05, (z1 - z0) / 2)
        box('floor', (c[0], -.05, c[2]), h, skip='dnpbf'); box('ceiling', (c[0], H + .05, c[2]), h, skip='unpbf')
        box('concrete', (c[0], H + .16, c[2]), (h[0] + .3, .05, h[2] + .3), solid=False)
    W = [(3.8, 5.2), (5.9, 7.3), (8.0, 9.4)]
    wall('z', -1.25, 0, 16, [(5.2, 6.2, 0, 2.1)]); wall('z', 1.25, 0, 16, [(8.6, 9.6, 0, 2.1)]); wall('x', 0, -1.35, 1.35)
    wall('z', -8.1, 2.8, 10.2, [(a, b, .9, 2.3) for a, b in W]); wall('x', 2.9, -8, -1.35); wall('x', 10.1, -8, -1.35)
    wall('z', 6.6, 5.8, 12.2, [(8.2, 9.8, 1.2, 2.2)]); wall('x', 5.9, 1.35, 6.5); wall('x', 12.1, 1.35, 6.5)
    V = [(-4.2, -2.4), (-.9, .9), (2.4, 4.2)]
    wall('x', 16.1, -5, 5, [(-.8, .8, 0, 2.2)]); wall('x', 24.1, -5.2, 5.2, [(a, b, .7, 2.4) for a, b in V])
    wall('z', -5.1, 16, 24, [(18, 19.6, .7, 2.4), (20.6, 22.2, .7, 2.4)]); wall('z', 5.1, 16, 24)
    for a, b in W: window('z', -8.1, a, b, .9, 2.3, -1)
    for a, b in V: window('x', 24.1, a, b, .7, 2.4, 1)
    for a, b in ((18, 19.6), (20.6, 22.2)): window('z', -5.1, a, b, .7, 2.4, -1)
    window('z', 6.6, 8.2, 9.8, 1.2, 2.2, 1)
    frame('z', -1.25, 5.2, 6.2, 2.1); frame('z', 1.25, 8.6, 9.6, 2.1); frame('x', 16.1, -.8, .8, 2.2)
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
    for x, z, r in ((3.0, 11.6, 0), (4.9, 11.6, 0), (4.4, 6.45, 0)):
        for sx in (-.88, .88):
            for sz in (-.22, .22): box('metal', (x + sx, 1.05, z + sz), (.018, 1.05, .018), solid=False)
        for y in (.15, .75, 1.35, 1.95):
            box('metal', (x, y, z), (.9, .014, .24)); u = -.75
            while u < .6 and y < 1.9:
                s = (rs.uniform(.12, .2), rs.uniform(.09, .2), rs.uniform(.12, .2))
                if rs.random() < .78: carton(x + u + s[0], y + .015, z + rs.uniform(-.03, .03), s, rs.uniform(-8, 8))
                u += s[0] * 2 + .05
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
    # litter
    for x0, x1, z0, z1, n in ((-.7, .7, 1, 15.5, 34), (-7, -2, 3.5, 9.5, 46), (2, 5.5, 7, 11, 16), (-4, 4, 17, 23, 40)):
        for _ in range(n): box('paper' if rs.random() < .75 else 'card', (rs.uniform(x0, x1), .003 + rs.uniform(0, .004), rs.uniform(z0, z1)), (.105, .0015, .148) if rs.random() < .7 else (.04, .0015, .06), rs.uniform(0, 360), 'd', False)

def denoise(E, mask, P, N, T, L, W, H):
    """A-trous filter steered by world position and normal, so light never bleeds between unrelated charts."""
    px = np.full((H, W, 3), 1e3, F); nm = np.zeros((H, W, 3), F); uv = L * [W, H] - .5
    for t in T:
        a, b, c = uv[t]; x0, y0 = np.maximum(np.floor(np.min([a, b, c], 0)).astype(int) - 1, 0); x1, y1 = np.ceil(np.max([a, b, c], 0)).astype(int) + 2
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        yy, xx = np.mgrid[y0:min(y1, H), x0:min(x1, W)]; w0 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den; w1 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den; w2 = 1 - w0 - w1
        m = np.minimum(np.minimum(w0, w1), w2) > -.6 / max(1, abs(den) ** .5); s = (slice(y0, y0 + m.shape[0]), slice(x0, x0 + m.shape[1]))
        px[s][m] = (w0[..., None] * P[t[0]] + w1[..., None] * P[t[1]] + w2[..., None] * P[t[2]])[m]; nm[s][m] = N[t[0]]
    texel = np.sqrt(np.median(np.sum((px[:, 1:] - px[:, :-1])[mask[:, 1:] & mask[:, :-1]] ** 2, 1)))
    print('texel', texel); I = np.log1p(np.maximum(E, 0) * 8).astype(F)
    for lv, sig in ((0, .9), (1, .55), (2, .32), (3, .20)):
        st = 1 << lv; acc = I * .1; ws = np.full(E.shape[:2], .1, F); lum = I.mean(-1)
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                sh = lambda A: np.roll(A, (dy * st, dx * st), (0, 1))
                k = np.exp(-(dx * dx + dy * dy) / 3.); q = sh(I); d2 = np.sum((sh(px) - px) ** 2, -1); far = (max(abs(dx), abs(dy)) * st + 1.5) * texel * 1.5
                w = k * (d2 < far * far) * (np.sum(sh(nm) * nm, -1) > .8) * np.exp(-np.abs(q.mean(-1) - lum) / sig) * sh(mask); acc = acc + q * w[..., None]; ws = ws + w
        I = acc / ws[..., None]
    return np.expm1(I) / 8

def main():
    import bpy, xatlas
    from PIL import Image
    out = sys.argv[1]; spp = int(sys.argv[2]) if len(sys.argv) > 2 else 24; S = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    build()
    P, N, U, T, M = np.concatenate(pos).astype(F), np.concatenate(nor).astype(F), np.concatenate(uv).astype(F), np.concatenate(tri).astype(np.uint32), np.array(mat)
    area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); ok = area > 1e-9; T, M = T[ok], M[ok]
    print(len(T), 'tris, area', area.sum() / 2)
    at = xatlas.Atlas(); at.add_mesh(P, T, N); po = xatlas.PackOptions(); po.resolution = S; po.padding = 3; po.bilinear = True; at.generate(xatlas.ChartOptions(), po)
    vm, T2, L = at[0]; P, N, U, T = P[vm], N[vm], U[vm], T2.astype(np.uint32); L = L.astype(F); print('atlas', at.width, at.height, round(at.utilization, 2)); W_, H_ = at.width, at.height
    # ---- Cycles
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 7; sc.cycles.sample_clamp_indirect = 12; sc.cycles.use_denoising = False
    z = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
    me = bpy.data.meshes.new('w'); me.from_pydata(z(P).tolist(), [], T.tolist()); lay = me.uv_layers.new(name='l'); lay.data.foreach_set('uv', L[T.reshape(-1)].reshape(-1))
    img = bpy.data.images.new('b', W_, H_, float_buffer=True, alpha=True)
    for k in MATS:
        m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*ALB[k], 1); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = 0
        if k == 'lamp': b.inputs['Emission Color'].default_value = (.86, 1, .92, 1); b.inputs['Emission Strength'].default_value = 12
        i = nt.nodes.new('ShaderNodeTexImage'); i.image = img; nt.nodes.active = i; me.materials.append(m)
    me.polygons.foreach_set('material_index', M.astype(np.int32)); me.update(); ob = bpy.data.objects.new('w', me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    li = bpy.data.lights.new('s', 'SUN'); li.energy = SUN_E; li.angle = .009; li.color = SUN_C; lo = bpy.data.objects.new('s', li); sc.collection.objects.link(lo)
    from mathutils import Vector
    lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((SUN[0], -SUN[2], SUN[1])).to_track_quat('Z', 'Y')
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (*(SKY / SKY.max()), 1); bg.inputs[1].default_value = float(SKY.max())
    def bake(f):
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=f, margin=0, use_clear=True); a = np.empty(W_ * H_ * 4, F); img.pixels.foreach_get(a); return a.reshape(H_, W_, 4).copy()
    full = bake({'DIRECT', 'INDIRECT'}); bg.inputs[1].default_value = 0; lampm = bpy.data.materials['lamp'].node_tree.nodes['Principled BSDF']; lampm.inputs['Emission Strength'].default_value = 0; sc.cycles.samples = 8
    sun = bake({'DIRECT'}); np.savez(f'{out}/raw.npz', full=full, sun=sun); mask = full[..., 3] > .5; E = np.maximum(full - sun, 0)[..., :3] * np.pi; E2 = full[..., :3] * np.pi
    from scipy.ndimage import distance_transform_edt
    E = denoise(E, mask, P, N, T, L, W_, H_)
    ij = distance_transform_edt(~mask, return_distances=False, return_indices=True); E = E[ij[0], ij[1]]; E2 = E2[ij[0], ij[1]]
    SC = 5.0; e = np.clip(E / SC, 0, 1); e = np.where(e <= .0031308, e * 12.92, 1.055 * np.maximum(e, 1e-9) ** (1 / 2.4) - .055); e += (np.random.default_rng(0).random(e.shape) - .5) / 255
    Image.fromarray((np.clip(e, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(f'{out}/light.webp', quality=95, method=5); print('light mean', E[mask].mean(0), 'p99', np.percentile(E[mask], 99.5, axis=0))
    # ---- light probes: gather bounced radiance along rays
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons(P.tolist(), T.tolist()); alb = np.array([ALB[k] for k in MATS]); r = np.random.default_rng(1); K = 192
    i = np.arange(K) + .5; ph = np.arccos(1 - 2 * i / K); th = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
    gx, gy, gz = np.arange(-7.75, 6.6, .75), np.array([.4, 1.2, 2.0]), np.arange(.25, 24.1, .75); pr = np.zeros((len(gy), len(gz), len(gx), 6, 3), F); valid = np.zeros(pr.shape[:3], bool)
    for a, y in enumerate(gy):
        for b, zz in enumerate(gz):
            for c, x in enumerate(gx):
                rad = np.zeros((K, 3)); back = 0
                for q, d in enumerate(D):
                    h, n, f, dist = bvh.ray_cast((x, y, zz), d.tolist())
                    if h is None: rad[q] = SKY; continue
                    t = T[f]; nn = N[t[0]]; 
                    if nn @ d > 0: back += 1; continue
                    v0, v1, v2 = P[t]; m = np.linalg.lstsq(np.stack([v1 - v0, v2 - v0], 1), np.array(h) - v0, rcond=None)[0]; l = L[t[0]] * (1 - m.sum()) + L[t[1]] * m[0] + L[t[2]] * m[1]
                    px = E2[min(int(l[1] * H_), H_ - 1), min(int(l[0] * W_), W_ - 1)]; k = MATS[M[f]]; rad[q] = (np.array([.86, 1, .92]) * 12 if k == 'lamp' else px * alb[M[f]] / np.pi)
                if back > K * .25: continue
                valid[a, b, c] = True; rad = np.minimum(rad, 12)
                for s in range(6):
                    ax = np.zeros(3); ax[s // 2] = 1 - 2 * (s % 2); co = np.maximum(D @ ax, 0); pr[a, b, c, s] = (rad * co[:, None]).sum(0) * 4 * np.pi / K
    ij = distance_transform_edt(~valid, return_distances=False, return_indices=True, sampling=(1, 1, 1)); pr = pr[ij[0], ij[1], ij[2]]
    json.dump(dict(sun=SUN.tolist(), sunE=(SUN_C * SUN_E).tolist(), sky=SKY.tolist(), scale=SC, height=H, colliders=[[*[round(q, 4) for q in c[:7]], c[7]] for c in col],
                   probes=dict(origin=[float(gx[0]), float(gy[0]), float(gz[0])], step=[.75, .8, .75], dim=[len(gx), len(gy), len(gz)], data=np.round(pr.reshape(-1), 2).tolist())), open(f'{out}/level.json', 'w'), separators=(',', ':'))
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

main()
