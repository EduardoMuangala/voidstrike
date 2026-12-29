"""The player's own hands, seen from a hand's breadth away: bones, tendons, veins, folds and nails.
Same joints as `palm` in folk.py, because the game closes the fingers round them (src/ops/hands.ts)."""
from sdfkit import *

YS = (.0310, .0105, -.0100, -.0285); REST = ((16, 34, 52), (20, 42, 62), (24, 48, 70), (28, 54, 78)); SEG = ((.039, .024, .019), (.042, .026, .020), (.042, .026, .020), (.032, .020, .017))
#      half width at: knuckle, middle, joint, middle, joint, pad
WIDE = ((.0100, .0096, .0095, .0088, .0085, .0081), (.0102, .0098, .0097, .0090, .0087, .0083), (.0098, .0094, .0093, .0086, .0083, .0079), (.0087, .0082, .0081, .0075, .0073, .0069))
THUMB = [v(.026, .029, -.013), v(.057, .046, -.026), v(.084, .050, -.038)]
g1 = lambda x, w: np.exp(-(x / w) ** 2)

def joints(i):
    p = v(.088 - abs(i - 1.3) * .004, YS[i], -.005); out = [p]
    for k, l in enumerate(SEG[i]): a = np.radians(REST[i][k]); p = p + v(np.cos(a) * l, .0015 * (1.5 - i) * (1 - k * .4), -np.sin(a) * l); out.append(p)
    return out

def bone(q, a, b, ra, rm, rb, back, flat=.93, tip=False):
    """One bone with its flesh: thinner in the middle, a little flatter than wide. Returns distance, place along it (metres), across, and over the back."""
    e = b - a; L = float(np.linalg.norm(e)); e = e / L; w = norm((back - e * float(back @ e))[None])[0]; u = np.cross(w, e); d = q - a; s = d @ e; x = d @ u; z = d @ w; t = np.clip(s / L, 0, 1)
    r = ra * (1 - t) ** 2 + rb * t ** 2 + 2 * t * (1 - t) * (2 * rm - .5 * (ra + rb)); over = s - np.clip(s, 0, L); f = np.where(z > 0, flat, .97)
    # the pad of a fingertip lies on the inner side
    if tip: z = z + .0010 * sm(.3, .8, s / L)
    return np.sqrt(x * x + (z / f) ** 2 + (over / (1.05 if tip else 1)) ** 2) - r, s, x, z, L

def nail(s, x, z, c, hl, hw):
    """How far inside the nail (1 at its rim, 0 in the middle), only on the back."""
    a = (s - c) / hl; r = (np.abs(a) ** 3.2 + np.abs(x / hw) ** 3.2) ** (1 / 3.2); return np.where(z > 0, r, 9.), a

def scan(q):
    """Everything about a hand at these points: distance, and masks for the paint."""
    n = len(q); d = np.full(n, 9., F); nl = np.full(n, 9., F); na = np.zeros(n, F); fold = np.zeros(n, F); kn = np.zeros(n, F); pal = np.zeros(n, F); tips = np.zeros(n, F)
    x, y, z = q.T
    # the palm: a wedge, thick on the thumb's side and at the heel
    body = ell(q, (.050, 0, -.004), (.054, .0405, .0160)); body = smin(body, box(q, (.056, .001, -.0035), (.034, .0355, .0100), .0095), .012); body = smin(body, cap(q, (-.04, 0, 0), (.020, 0, -.002), .0238, .0245), .020)
    body = smin(body, ell(q, (.036, .024, -.0145), (.031, .0165, .0150), rot(z=27)), .012); body = smin(body, ell(q, (.036, -.024, -.0125), (.034, .0140, .0120), rot(z=-6)), .012)
    body = smin(body, ell(q, (-.014, -.0165, .0120), (.0095, .0080, .0072)), .010)                                       # the bone that sticks out at the wrist
    body = body + .0016 * g1(np.hypot(x - .062, y * .8), .017) * (z < 0)                                              # hollow of the hand
    # a sheet of skin between thumb and index
    body = smin(body, cap(q, (.046, .034, -.014), (.070, .036, -.010), .0062, .0050), .014)
    top = np.clip((z + .002) / .006, 0, 1)
    J = [joints(i) for i in range(4)]
    for i in range(4):  # knuckles, the valleys between them, tendons that fan out from the wrist
        p = J[i][0]; body = smin(body, ell(q, (p[0] - .001, p[1], p[2] + .0035), (.0098, .0080, .0082)), .007)
        a, b = v(.012, .22 * p[1]), v(p[0] - .008, p[1]); e = b - a; t = np.clip(((x - a[0]) * e[0] + (y - a[1]) * e[1]) / float(e @ e), 0, 1); lat = np.hypot(x - a[0] - t * e[0], y - a[1] - t * e[1]); body = body - .0007 * g1(lat, .0028) * top * sm(0, .25, t) * sm(1.02, .85, t)
        if i < 3: my = (p[1] + J[i + 1][0][1]) / 2; body = body + .0014 * g1(y - my, .0042) * g1(x - .086, .013) * top
        kn = np.maximum(kn, g1(np.hypot(x - p[0], y - p[1]), .0085) * top)
    # veins on the back
    wob = lambda f, k: .0022 * np.sin(x * f + k) + .0012 * np.sin(x * f * 2.3 + k * 3)
    vein = np.zeros(n, F)
    for y0, sl, x0, x1, f, k in ((.021, .02, .010, .076, 95, .5), (.001, .10, -.03, .074, 80, 2.1), (-.019, -.02, .012, .072, 105, 4.), (.012, -.42, .020, .052, 90, 1.2), (-.008, .34, .030, .062, 90, 3.3)): vein = np.maximum(vein, g1(y - (y0 + sl * (x - .04) + wob(f, k)), .0017) * sm(x0, x0 + .008, x) * sm(x1, x1 - .008, x))
    body = body - .00050 * vein * top
    # the lines of the palm
    lines = np.zeros(n, F); under = (z < -.004)
    for a, b, c, w in ((.030, .042, .0, 0), (0, 0, 0, 1), (0, 0, 0, 2)):
        if w == 0: r = np.hypot(x - .030, y - .034); m = np.abs(r - .0265) ; lines = np.maximum(lines, g1(m, .0008) * (y < .030))                      # round the ball of the thumb
        elif w == 1: m = np.abs(x - (.066 + .22 * (y - .01) + 5 * (y + .005) ** 2)); lines = np.maximum(lines, .9 * g1(m, .0008) * (np.abs(y) < .031))
        else: m = np.abs(x - (.078 - .10 * y - 7 * (y - .015) ** 2)); lines = np.maximum(lines, .9 * g1(m, .0008) * (y < .026) * (y > -.034))
    for c in (-.0030, .0005): lines = np.maximum(lines, .8 * g1(x - c + .0008 * np.sin(y * 210), .0007))                       # the wrist
    lines = lines * under; body = body + .00050 * lines; fold = np.maximum(fold, lines); d = body; who = np.full(n, -1)
    up0 = v(0, 0, 1)
    def wrinkles(s, xx, zz, c, w, amp):
        # skin that is too long when the finger is straight lies in folds over the joint; inside there is one crease
        k = s - c - .10 * np.abs(xx) + .0004 * np.sin(xx * 900); b = np.clip(zz / .004, 0, 1); f = np.clip(-zz / .004, 0, 1); o = g1(s - c, w) * (.5 + .5 * np.cos(k * 2 * np.pi / .00215)) ** 2.2
        i_ = np.maximum(g1(s - c, .0007), .55 * g1(s - c - .0024, .0006)); return b * o * amp, f * i_ * .00042, b * o + f * i_
    for i in range(4):
        w = WIDE[i]; f = np.full(n, 9., F)
        for k in range(3):
            a, b = J[i][k], J[i][k + 1]; an = np.radians(REST[i][k]); back = v(np.sin(an), 0, np.cos(an)); last = k == 2
            e, s, xx, zz, L = bone(q, a, b, w[2 * k], w[2 * k + 1], w[2 * k + 2] if not last else w[5] * .93, back, .90 if last else .95, last)
            near = np.abs(e) < .006
            if not last: g, h, m = wrinkles(s, xx, zz, L, .0040 if k == 0 else .0030, .00030); e = e + g + h; fold = np.maximum(fold, m * near); kn = np.maximum(kn, .8 * g1(s - L, .006) * np.clip(zz / .004, 0, 1) * near)
            if k: g, h, m = wrinkles(s, xx, zz, 0, .0040 if k == 1 else .0030, .00030); e = e + g + h; fold = np.maximum(fold, m * near)
            else: h = g1(s - .015, .0007) * np.clip(-zz / .004, 0, 1); e = e + h * .0005; fold = np.maximum(fold, h * near)
            if last:
                r, al = nail(s, xx, zz, L * .74, .0064 * (w[5] / .0081), .0064 * (w[5] / .0081)); e = e + .00055 * g1(r - 1.06, .09) - .00022 * sm(1.0, .86, r) - .0003 * g1(r - 1.28, .14) * (al < .6); nl = np.where(near & (r < nl), r, nl); na = np.where(near & (r < 1.3), al, na); tips = np.maximum(tips, near * np.clip(-zz / .004, 0, 1) * sm(.3, .9, s / L))
            f = smin(f, e, .0030)
        c = d; d = smin(d, f, .0045); 
    # the thumb: its back looks up and away from the palm
    bk = v(-.05, .62, .78); bk = bk / np.linalg.norm(bk)
    e, s, xx, zz, L = bone(q, THUMB[0], THUMB[1], .0140, .0112, .0108, bk, .96); g, h, m = wrinkles(s, xx, zz, L, .0045, .00032); near = np.abs(e) < .006; e = e + g + h; fold = np.maximum(fold, m * near); kn = np.maximum(kn, .8 * g1(s - L, .007) * np.clip(zz / .004, 0, 1) * near)
    f2, s, xx, zz, L = bone(q, THUMB[1], THUMB[2], .0108, .0106, .0092, bk, .84, True); near = np.abs(f2) < .006; r, al = nail(s, xx, zz, L * .72, .0083, .0083); f2 = f2 + .0006 * g1(r - 1.06, .08) - .0004 * sm(1.0, .86, r); nl = np.where(near & (r < nl), r, nl); na = np.where(near & (r < 1.3), al, na); tips = np.maximum(tips, near * np.clip(-zz / .004, 0, 1) * sm(.3, .9, s / L))
    g, h, m = wrinkles(s, xx, zz, 0, .0045, .00032); f2 = f2 + g + h; fold = np.maximum(fold, m * near)
    d = smin(d, e, .011); d = smin(d, f2, .0045)
    # small creases everywhere, crossing each other as on real skin
    d = d + .00012 * noise(q * 420) + .00016 * np.abs(noise(q * v(330, 900, 700))) + .0004 * noise(q * 70)
    return dict(d=d, nail=nl, along=na, fold=fold, knuckle=kn, vein=vein * top, tips=tips)

def hand(q): return scan(q)['d']

def paint(q, nz, skin, f, g):
    """Colour and roughness. nz: how much the skin looks out of the back of the hand."""
    s = scan(q); c = np.broadcast_to(skin, (len(q), 3)).copy(); hand_ = sm(-.030, .010, q[:, 0]); pal = sm(.15, -.55, nz) * hand_
    c *= (1 + .16 * f + .12 * g)[:, None]
    mott = fbm(q * 62 + 9, 3); c *= 1 + mott[:, None] * v(.22, .12, .06)
    c += (skin * v(2.35, 2.45, 2.5) + v(.045, .022, .015) - c) * (.80 * pal)[:, None]                                      # the inside is light and rosy
    c *= (1 - .42 * s['knuckle'] * (1 - pal))[:, None]                                                                        # darker over the knuckles
    c *= (1 - (.36 - .12 * pal) * np.clip(s['fold'], 0, 1))[:, None]; c *= 1 - (s['vein'] * (1 - pal))[:, None] * v(.20, .10, .02)
    c = c + (c * v(1.35, 1.10, 1.05) - c) * (s['tips'])[:, None]
    rough = .52 + .10 * g - .06 * pal + .05 * s['fold']; r, a = s['nail'], s['along']; k = sm(1.0, .93, r); rim = g1(r - 1.08, .08)
    plate = v(.205, .108, .078) + (v(.30, .225, .175) - v(.205, .108, .078)) * (sm(.62, .80, a) + .35 * sm(-.45, -.72, a))[:, None]; c = c + (plate - c) * k[:, None]; c *= (1 - .45 * rim * (1 - k))[:, None]
    return c, np.clip(rough + (.27 - rough) * k, .2, .595)
