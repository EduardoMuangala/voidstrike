"""Original people. `python people.py guard|arms|nery|kessel|brandt|varela <out.glb>`"""
import sys
from sdfkit import *

SH, EL, WR = v(.195, 1.43, -.005), v(.395, 1.225, -.012), v(.572, 1.045, .015)
HIP, KN, AN = v(.095, .93, 0), v(.115, .51, .012), v(.125, .10, -.02)
ARM = norm(EL - SH); FORE = norm(WR - EL)

def mir(p): return (-p[0], p[1], p[2])
L = lambda p: tuple(float(x) for x in p)
BONES = {
    'hips': (None, (0, .97, 0)), 'spine': ('hips', (0, 1.10, 0)), 'chest': ('spine', (0, 1.26, 0)),
    'neck': ('chest', (0, 1.51, -.01)), 'head': ('neck', (0, 1.61, 0)),
    'armL': ('chest', L(SH)), 'foreL': ('armL', L(EL)), 'handL': ('foreL', L(WR)),
    'armR': ('chest', mir(L(SH))), 'foreR': ('armR', mir(L(EL))), 'handR': ('foreR', mir(L(WR))),
    'legL': ('hips', L(HIP)), 'shinL': ('legL', L(KN)), 'footL': ('shinL', L(AN)),
    'legR': ('hips', mir(L(HIP))), 'shinR': ('legR', mir(L(KN))), 'footR': ('shinR', mir(L(AN))),
}
ORDER = list(BONES)

# parts
CLOTH, PANTS, VEST, POUCH, BOOT, SOLE, GLOVE, HELM, LENS, MASK, PLASTIC, PAD, STRAP = range(13)

# canonical right hand: +X fingers, +Y thumb, +Z back of the hand
_hx = FORE; _hy = norm(v(0, 0, 1) - _hx * _hx[2]); _hz = np.cross(_hx, _hy)
# mirrored arm space (x>0) keeps thumb forward and the back of the hand outward
HANDM = np.stack([_hx, _hy, -_hz], 1)

def finger(q, base, spread, ang, seg, r):
    p = v(*base); d = np.full(len(q), 9.0, F)
    for i, (a, l) in enumerate(zip(ang, seg)):
        a = np.radians(a); n = p + v(np.cos(a) * l, spread * (1 - i * .4), -np.sin(a) * l)
        d = smin(d, cap(q, p, n, r - i * .0008, r - (i + 1) * .0008), .004); p = n
    return d

def hand(q, right):
    """right: pistol grip with a trigger finger. left: wraps the handguard."""
    d = ell(q, (.052, 0, -.004), (.055, .044, .019))
    d = smin(d, box(q, (.055, 0, -.003), (.038, .037, .012), .011), .012)
    d = smin(d, cap(q, (-.03, 0, 0), (.025, 0, -.002), .029, .027), .02)
    d = smin(d, ell(q, (.035, .026, -.014), (.032, .018, .017), rot(z=25)), .014)
    ys = (.0335, .0115, -.0105, -.031)
    for i, y in enumerate(ys):
        a = (50, 118, 180) if right else (42, 96, 148)
        sp = 0
        if right and i == 0: a, sp = (16, 40, 62), .006
        s = (.044, .028, .021) if i in (1, 2) else (.041, .025, .02) if i == 0 else (.034, .021, .018)
        f = finger(q, (.090 - abs(i - 1.3) * .004, y, -.005), sp, a, s, .0112 if i < 3 else .0100)
        d = smin(d, f, .005)
    t = [(.026, .030, -.014), (.058, .049, -.030), (.088, .050, -.050)] if right else [(.026, .030, -.014), (.060, .050, -.026), (.094, .052, -.040)]
    d = smin(d, cap(q, t[0], t[1], .0145, .0125), .012); d = smin(d, cap(q, t[1], t[2], .0125, .0105), .004)
    # seams, knuckle armour, wrist strap
    d = d - .0003 * noise(q * 220) - .0007 * noise(q * v(60, 90, 60))
    kn = box(q - np.stack([0 * q[:, 0], 0 * q[:, 0], -q[:, 1] ** 2 * 3], 1), (.083, .001, .0125), (.013, .036, .006), .005)
    kn = kn + .0016 * (np.cos(q[:, 1] * 2 * np.pi / .022) < -.6)
    st = np.maximum(np.abs(np.linalg.norm(q[:, 1:] * v(1, 1.05), axis=1) - .031) - .0032, np.abs(q[:, 0] + .012) - .012)
    return d, kn, st

def folds(P, along, amp, seed):
    """Cloth wrinkles: warped ridges running across the limb."""
    w = np.stack([noise(P * 7 + seed), noise(P * 7 + seed + 9), noise(P * 7 + seed + 21)], 1)
    q = P + w * .045
    t = q @ along
    side = q - t[:, None] * along
    a = noise(side * 6 + (t * 21)[:, None] * along + seed)
    b = noise(side * 10 + (t * 40)[:, None] * along + seed + 40)
    r = (1 - np.minimum(np.abs(a) * 2.6, 1)) ** 2 - .35
    r2 = (1 - np.minimum(np.abs(b) * 2.6, 1)) ** 2 - .35
    return -amp * (r + .45 * r2)

def gate(P, c, r): return np.exp(-((P - c) ** 2).sum(1) / (r * r))

def arm(P, M):
    """Sleeve in mirrored space."""
    d = cap(M, SH, EL, .070, .057)
    d = smin(d, cap(M, EL, WR - FORE * .035, .058, .039), .03)
    d = smin(d, ell(M, EL + v(.004, -.004, -.012), (.056, .056, .056)), .03)
    near = d < .05
    if near.any():
        Q = P[near]; m = M[near]
        amp = .0042 + .0065 * gate(m, EL, .085) + .003 * gate(m, WR, .12) + .003 * gate(m, SH, .09)
        d[near] += folds(Q, ARM if Q[:, 0].mean() > 0 else ARM * v(-1, 1, 1), amp, 3)
    t = (M - WR) @ FORE; rad = np.linalg.norm(M - WR - t[:, None] * FORE, axis=1)
    cuff = np.maximum(np.abs(rad - .036) - .004, np.abs(t + .040) - .013)
    return smin(d, cuff - .002, .008)

class Guard:
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x)
        big = np.full(len(P), 9.0, F); D = []
        def add(d, part): D.append((d.astype(F), part))
        # ---- shirt
        t = ell(P, (0, 1.30, 0), (.172, .20, .114))
        t = smin(t, ell(P, (0, 1.415, -.008), (.178, .10, .096)), .06)
        t = smin(t, ell(P, (0, 1.12, .004), (.152, .18, .106)), .06)
        t = smin(t, cap(M, (.02, 1.540, -.018), (.170, 1.462, -.01), .056, .056), .04)
        t = smin(t, ell(M, SH + v(-.008, .0, 0), (.076, .077, .076)), .04)
        t += folds(P, v(.25, .95, 0), .0045 + .004 * gate(P, v(0, 1.08, 0), .14), 11) * (np.abs(t) < .05)
        t = smin(t, arm(P, M), .035)
        add(t, CLOTH)
        # ---- trousers
        l = cap(M, HIP + v(.004, 0, -.004), KN, .099, .070)
        l = smin(l, cap(M, KN, v(.125, .24, -.02), .070, .064), .03)
        l = smin(l, ell(M, (.122, .37, -.035), (.062, .12, .062)), .04)
        l = smin(l, ell(M, (.125, .235, -.018), (.069, .05, .073)), .03)
        pv = ell(P, (0, .965, -.004), (.166, .125, .118)); pv = smin(pv, ell(M, (.075, .93, -.045), (.09, .10, .088)), .05)
        l = smin(l, pv, .05)
        cp = box(M, (.197, .70, .0), (.016, .085, .068), .012, rot(z=2.5)); fl = box(M, (.203, .765, .0), (.016, .026, .071), .008, rot(z=2.5))
        l = smin(l, smin(cp, fl, .004), .012)
        amp = .0055 + .008 * gate(M, KN, .10) + .009 * gate(M, v(.125, .25, -.02), .09) + .006 * gate(M, v(.04, .88, .05), .11)
        l += folds(P, v(.12, .99, .1), amp, 23) * (np.abs(l) < .06)
        add(l, PANTS)
        # ---- boots
        b = cap(M, (.125, .27, -.018), (.125, .09, -.022), .053, .05)
        b = smin(b, ell(M, (.127, .058, -.03), (.043, .055, .052)), .03)
        b = smin(b, ell(M, (.134, .045, .085), (.048, .046, .092)), .035)
        b = smax(b, .02 - y, .006)
        tongue = (np.abs(M[:, 0] - .128) < .021) & (z > .0) & (y > .07)
        b -= .0035 * tongue * (np.abs(((y - z * .5) / .019) % 1 - .5) < .2)
        b += .0008 * noise(P * 90)
        add(b, BOOT)
        w = .044 + .008 * sm(-.02, .08, z) - .006 * sm(.0, -.08, z)
        s = np.maximum(np.hypot((M[:, 0] - .131) / w, (z - .035) / .146) - 1, 0) * .045
        c2 = np.abs((z - .035) / .146); s = (np.hypot((M[:, 0] - .131) / w, c2 ** 1.6) - 1) * .044
        s = smax(s, np.abs(y - .016) - .016, .005)
        s = np.maximum(s, -(np.abs((z / .02) % 1 - .5) * .02 - .003 + np.maximum(y - .009, 0)))
        add(s, SOLE)
        add(np.where(M[:, 0] > .35, big, big), GLOVE)
        # ---- gloves
        nearh = np.linalg.norm(M - WR, axis=1) < .24
        g, kn, st = big.copy(), big.copy(), big.copy()
        for right in (True, False):
            m = nearh & ((x < 0) == right)
            if m.any(): g[m], kn[m], st[m] = hand((M[m] - WR) @ HANDM, right)
        add(g, GLOVE); add(kn, PLASTIC); add(st, STRAP)
        # ---- head
        h = ell(P, (0, 1.70, -.012), (.078, .105, .098))
        h = smin(h, ell(P, (0, 1.64, .028), (.060, .062, .066)), .035)
        h = smin(h, ell(M, (.036, 1.665, .058), (.026, .032, .026)), .03)
        h = smin(h, cap(P, (0, 1.692, .091), (0, 1.660, .107), .010, .0135), .016)
        h = smin(h, ell(P, (0, 1.603, .070), (.026, .018, .020)), .025)
        h = smin(h, ell(P, (0, 1.632, .085), (.026, .012, .013)), .02)
        h = smin(h, cap(P, (0, 1.46, -.015), (0, 1.60, -.004), .078, .066), .03)
        h = smin(h, ell(P, (0, 1.535, -.004), (.094, .040, .092)), .025)
        h += folds(P, v(.1, .95, .25), .0016 + .0085 * gate(P, v(0, 1.53, .0), .06), 31) * (np.abs(h) < .05)
        add(h, MASK)
        # ---- goggles
        face = ell(P, (0, 1.698, .014), (.087, .12, .101))
        gb = box(P, (0, 1.697, .09), (.079, .036, .07), .024)
        nose = cap(P, (0, 1.64, .12), (0, 1.672, .118), .024, .012)
        fr = smax(smax(face, gb, .006), -nose, .008)
        gl = smax(smax(ell(P, (0, 1.698, .014), (.089, .13, .1035)), box(P, (0, 1.699, .09), (.071, .028, .07), .020), .003), -(nose - .006), .006)
        add(fr, PLASTIC); add(gl, LENS)
        hs = ell(P, (0, 1.70, -.010), (.083, .3, .102)); add(np.maximum(hs, np.abs(y - 1.700 - z * .05) - .012), STRAP)
        # ---- helmet
        sh = ell(P, (0, 1.715, -.014), (.106, .118, .128))
        inn = ell(P, (0, 1.715, -.014), (.095, .107, .117))
        line = 1.742 - .012 * sm(.09, .03, z) - .066 * sm(-.045, -.105, z)
        hel = smax(smax(sh, -inn, .003), line - y, .005)
        hel = np.minimum(hel, smax(sh - .0016, np.maximum(line - y, y - line - .008), .002))
        add(hel, HELM)
        ac = np.minimum(box(M, (.1035, 1.755, -.012), (.007, .011, .052), .003, rot(z=8)), box(P, (0, 1.788, .103), (.019, .021, .006), .002, rot(x=-38)))
        ac = np.minimum(ac, box(P, (0, 1.735, -.146), (.034, .026, .013), .006, rot(x=8)))
        ac = np.maximum(ac, -(np.abs((z / .018) % 1 - .5) * .018 - .003 + np.maximum(.107 - M[:, 0], 0) * 2))
        add(ac, PLASTIC)
        vel = smax(sh - .0022, np.maximum(np.hypot(x, z + .02) - .052, 1.79 - y), .002); add(vel, STRAP)
        ear = box(M, (.098, 1.676, -.012), (.018, .036, .029), .016, rot(z=4)); ear = smin(ear, box(M, (.117, 1.676, -.012), (.005, .026, .020), .005, rot(z=4)), .004)
        mic = np.where(x > 0, np.minimum(cap(P, (.108, 1.655, .01), (.075, 1.622, .085), .003), cap(P, (.075, 1.622, .085), (.034, 1.622, .112), .003)), 9)
        mic = np.minimum(mic, np.where(x > 0, ell(P, (.030, 1.623, .114), (.013, .008, .008)), 9))
        add(np.minimum(ear, mic), PLASTIC)
        # ---- plate carrier
        C = P.copy(); C[:, 2] = np.abs(z) + x * x * 1.35
        zz = np.where(z > 0, .133, .137)
        C[:, 2] -= zz
        pl = box(C, (0, 1.29, 0), (.132, .165, .021), .017)
        cut = (M[:, 0] - .088) * .75 + (y - 1.405) * .66; pl = smax(pl, cut, .012)
        web = (np.abs((y / .038) % 1 - .5) < .33) & (y < 1.36)
        pl -= .0022 * web * (np.abs((M[:, 0] / .038) % 1 - .5) < .45)
        el = (np.hypot(x / .190, z / .143) - 1) * .15
        cum = smax(np.abs(el) - .007, np.abs(y - 1.185) - .078, .004); cum -= .002 * (np.abs((y / .038) % 1 - .5) < .33)
        a = v(.092, 1.40, .118); b_ = v(.100, 1.512, .0); c_ = v(.092, 1.40, -.124)
        S = M * v(.62, 1, 1); k = v(.62, 1, 1)
        stp = smin(cap(S, a * k, v(.098, 1.495, .062) * k, .0165), cap(S, v(.098, 1.495, .062) * k, b_ * k, .0165), .01)
        stp = smin(stp, smin(cap(S, b_ * k, v(.098, 1.495, -.07) * k, .0165), cap(S, v(.098, 1.495, -.07) * k, c_ * k, .0165), .01), .01)
        ve = smin(smin(pl, cum, .006), stp, .008) + .0009 * noise(P * 45)
        add(ve, VEST)
        # ---- pouches
        X3 = P.copy(); X3[:, 0] = x - np.clip(np.round(x / .080), -1, 1) * .080; X3[:, 2] = z + x * x * 1.35
        po = box(X3, (0, 1.170, .172), (.036, .066, .018), .008) - .0012 * (np.abs(((y) / .025) % 1 - .5) < .3)
        fl = box(X3, (0, 1.150, .1915), (.012, .070, .0025), .002)
        add(np.minimum(po, fl), POUCH)
        mg = box(X3, (0, 1.232, .172), (.030, .035, .0115), .004); mg = np.maximum(mg, -(box(X3, (0, 1.267, .172), (.022, .006, .007), .001)))
        add(mg, PLASTIC)
        ad = smin(box(C, (0, 1.375, .024), (.058, .034, .011), .007), box(C, (0, 1.392, .032), (.060, .013, .008), .004), .003)
        ad = np.where(z > 0, ad, 9)
        bp = np.where(z < 0, smin(box(C, (0, 1.285, .045), (.098, .135, .032), .024), box(C, (0, 1.22, .078), (.074, .06, .014), .012), .006), 9) + folds(P, v(.2, .98, 0), .0025, 51)
        add(np.minimum(ad, bp), POUCH)
        rp = np.where(x > 0, box(P, (.158, 1.275, .103), (.026, .055, .020), .008, rot(y=48)), 9); add(rp, POUCH)
        rd = np.where(x > 0, box(P, (.158, 1.335, .103), (.022, .035, .015), .005, rot(y=48)), 9)
        rd = np.minimum(rd, np.where(x > 0, cap(P, (.168, 1.36, .100), (.172, 1.53, .085), .0045, .0032), 9))
        cable = np.where(x > 0, smin(cap(P, (.15, 1.37, .105), (.105, 1.47, .09), .003), cap(P, (.105, 1.47, .09), (.095, 1.65, -.01), .003), .01), 9)
        add(np.minimum(rd, cable), PLASTIC)
        # ---- belt line
        e2 = (np.hypot(x / .178, z / .134) - 1) * .15
        belt = smax(np.abs(e2) - .006, np.abs(y - 1.012) - .024, .004); belt = np.minimum(belt, box(P, (0, 1.012, .140), (.026, .022, .007), .003))
        add(belt, STRAP)
        dp = np.where(x > 0, box(P, (.168, .955, -.075), (.028, .07, .055), .02, rot(y=-25)), 9)
        mp = box(M, (.120, 1.005, .118), (.022, .05, .016), .007, rot(y=40)); add(np.minimum(dp, mp), POUCH)
        ho = np.where(x < 0, smin(box(P, (-.222, .845, .012), (.020, .085, .034), .012), box(P, (-.205, .90, .0), (.010, .10, .045), .008), .01), 9)
        gr = np.where(x < 0, np.minimum(box(P, (-.224, .955, -.012), (.013, .035, .020), .006, rot(x=-14)), box(P, (-.224, .925, .02), (.012, .012, .05), .004)), 9)
        add(np.minimum(ho, gr), PLASTIC)
        lr = np.linalg.norm((M - v(.104, .80, .0)) * v(1, 0, 1), axis=1)
        add(np.where(x < 0, np.maximum(np.abs(lr - .097) - .005, np.abs(y - .80) - .018), 9), STRAP)
        # ---- knee pads
        kp = smin(ell(M, (.117, .515, .052), (.054, .082, .038)), box(M, (.117, .52, .083), (.026, .04, .008), .007), .012)
        kp -= .002 * (np.abs((y / .026) % 1 - .5) < .3); add(kp, PAD)
        lr = np.linalg.norm((M - v(.117, .5, .004)) * v(1, 0, 1), axis=1)
        add(np.maximum(np.abs(lr - .072) - .004, np.minimum(np.abs(y - .555), np.abs(y - .465)) - .010), STRAP)
        d = np.stack([a for a, _ in D]); i = d.argmin(0)
        return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]

    COL = {CLOTH: (.062, .066, .056), PANTS: (.105, .098, .080), VEST: (.030, .031, .028), POUCH: (.036, .036, .031),
           BOOT: (.045, .034, .025), SOLE: (.014, .013, .012), GLOVE: (.022, .022, .021), HELM: (.046, .049, .042), LENS: (.006, .007, .009),
           MASK: (.017, .017, .018), PLASTIC: (.013, .013, .014), PAD: (.018, .018, .018), STRAP: (.024, .024, .022)}
    ROUGH = {CLOTH: .93, PANTS: .94, VEST: .88, POUCH: .86, BOOT: .62, SOLE: .85, GLOVE: .72, HELM: .66, LENS: .10, MASK: .95, PLASTIC: .48, PAD: .55, STRAP: .85}

    def paint(self, P, n, part, ao):
        C = np.zeros((14, 3), F); R = np.zeros(14, F)
        for k, c in self.COL.items(): C[k] = c; R[k] = self.ROUGH[k]
        col = C[part].copy(); rough = R[part].copy()
        f = fbm(P * 9, 4); g = fbm(P * 55 + 5, 3)
        col *= (1 + .35 * f + .22 * g)[:, None]
        cloth = np.isin(part, [CLOTH, PANTS, GLOVE, MASK, VEST, POUCH, STRAP])
        # worn, faded ridges and grime in creases
        wear = np.clip(ao - .72, 0, 1) * 1.6
        col *= np.where(cloth, .72 + wear, .85 + wear * .6)[:, None]
        # dust from the ground up, heavier on knees and boots
        dust = (.55 * sm(.34, .0, P[:, 1]) + .28 * gate(np.abs(P * v(1, 0, 0)) + P * v(0, 1, 1), KN + v(0, 0, .07), .10)) * np.clip(.65 + 1.3 * f, 0, 1)
        col += (v(.15, .125, .095) - col) * dust[:, None]; rough = rough + (.92 - rough) * dust
        hard = np.isin(part, [HELM, PLASTIC, PAD]); sc = hard & (fbm(P * v(60, 190, 60) + 3, 3) > .40)
        col[sc] = col[sc] * 1.5 + .006
        lens = part == LENS; col[lens] = self.COL[LENS]; rough[lens] = .09 + .12 * np.clip(f[lens] + .2, 0, 1)
        rough = np.clip(rough + .12 * g, .05, 1)
        return col, rough, np.where(part == CLOTH, 1., np.where(part == PANTS, .5, 0.)).astype(F)

    def weights(self, P):
        part = np.concatenate([self.sdf(c)[1] for c in np.array_split(P, 8)])
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); W = np.zeros((len(P), len(ORDER)), F)
        ix = {b: i for i, b in enumerate(ORDER)}
        gear = np.isin(part, [VEST, POUCH]) | ((part == PLASTIC) & (y > 1.1) & (y < 1.57) & (M[:, 0] < .2))
        s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y)
        s1 = np.where(gear & (y > 1.08), 1, s1); s2 = np.where(gear & (y > 1.08), 1, s2)
        nk, hd = sm(1.485, 1.555, y), sm(1.555, 1.625, y)
        rigid = np.isin(part, [HELM, LENS, PLASTIC, STRAP]) & (y > 1.57) & (M[:, 0] < .16); nk = np.where(rigid, 1, nk); hd = np.where(rigid, 1, hd)
        nk = np.where(gear | (M[:, 0] > .10), 0, nk); hd = np.where(gear | (M[:, 0] > .15), 0, hd)
        t = (M - SH) @ ARM; perp = np.linalg.norm(M - SH - t[:, None] * ARM, axis=1)
        am = sm(-.045, .055, t) * sm(.17, .10, perp); am = np.where(t > .16, 1, am) * (M[:, 0] > .13)
        am = np.where(gear | (y < .85) | (np.isin(part, [PANTS, BOOT, SOLE, PAD])) | ((part == STRAP) & (M[:, 0] < .35)) | ((part == PLASTIC) & (M[:, 0] < .35)), 0, am)
        e = sm(-.045, .045, ((M - EL) @ norm(ARM + FORE))); w = sm(-.022, .012, (M - WR) @ FORE)
        w = np.where(np.isin(part, [GLOVE]) & (e > .9), np.maximum(w, .0), w)
        lg = sm(.985, .845, y); lg = np.where((part == STRAP) & (y > .97), 0, lg)
        lg = np.where(((part == PLASTIC) | (part == POUCH)) & (y > .7) & (y < 1.1) & (x > 0), 0, lg)
        lg = np.where((part == PLASTIC) & (y > .7) & (y < 1.02) & (x < -.18), 1, lg)
        lg *= 1 - am; body = (1 - am) * (1 - lg)
        kn = sm(KN[1] + .06, KN[1] - .06, y); ft = sm(.15, .09, y); kn = np.where(part == PAD, .5, kn)
        W[:, ix['hips']] = body * (1 - s1); W[:, ix['spine']] = body * s1 * (1 - s2)
        W[:, ix['chest']] = body * s1 * s2 * (1 - nk); W[:, ix['neck']] = body * s2 * nk * (1 - hd); W[:, ix['head']] = body * s2 * nk * hd
        for s, sd in (('L', sm(-.025, .025, x)), ('R', 1 - sm(-.025, .025, x))):
            W[:, ix['arm' + s]] = am * sd * (1 - e); W[:, ix['fore' + s]] = am * sd * e * (1 - w); W[:, ix['hand' + s]] = am * sd * e * w
            W[:, ix['leg' + s]] = lg * sd * (1 - kn); W[:, ix['shin' + s]] = lg * sd * kn * (1 - ft); W[:, ix['foot' + s]] = lg * sd * kn * ft
        J = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, J, 1)
        return J, w4 / w4.sum(1, keepdims=True)

class Arms(Guard):
    """First person arms, sculpted from the same body so both share one skeleton."""
    def sdf(self, P):
        x = P[:, 0]; M = P.copy(); M[:, 0] = np.abs(x)
        sl = arm(P, M); sl = smax(sl, .03 - (M - SH) @ ARM, .01)
        big = np.full(len(P), 9.0, F); g, kn, st = big.copy(), big.copy(), big.copy()
        near = np.linalg.norm(M - WR, axis=1) < .24
        for right in (True, False):
            m = near & ((x < 0) == right)
            if m.any(): g[m], kn[m], st[m] = hand((M[m] - WR) @ HANDM, right)
        q = (M - WR) @ HANDM
        wt = np.where(x > 0, np.minimum(box(q, (-.052, 0, .044), (.019, .017, .006), .005), np.maximum(np.abs(np.linalg.norm(q[:, 1:], axis=1) - .043) - .0025, np.abs(q[:, 0] + .052) - .010)), 9)
        d = np.stack([sl, g, kn, st, wt]).astype(F); i = d.argmin(0)
        return d[i, np.arange(len(P))], np.array([CLOTH, GLOVE, PLASTIC, STRAP, PLASTIC])[i]
    COL = {**Guard.COL, CLOTH: (.040, .050, .062), GLOVE: (.030, .029, .027)}

COAT, SHIRT, TIE, SKIN, HAIR, EYE, SHADES, SHOE, TROUS, BTN, FELT, RIB = range(13, 25)

def sleeve(P, M, fat, amp):
    """A tailored sleeve: slimmer than the guards', with fewer folds."""
    d = cap(M, SH, EL, .061 + fat, .050 + fat); d = smin(d, cap(M, EL, WR - FORE * .030, .051 + fat, .040 + fat), .03); d = smin(d, ell(M, EL + v(.003, -.003, -.010), (.050 + fat,) * 3), .03); near = d < .05
    if near.any():
        Q = P[near]; m = M[near]; d[near] += folds(Q, ARM if Q[:, 0].mean() > 0 else ARM * v(-1, 1, 1), amp * (.6 + 1.5 * gate(m, EL, .075) + .5 * gate(m, SH, .08)), 3)
    t = (M - WR) @ FORE; rad = np.linalg.norm(M - WR - t[:, None] * FORE, axis=1); return smin(d, np.maximum(np.abs(rad - .040 - fat) - .0035, np.abs(t + .036) - .010), .006)

class Civil(Guard):
    """The people the contracts are about: bare head and hands, clothes set by a few choices."""
    def __init__(self, hem=.52, open_=True, coat=(.30, .215, .125), shirt=(.42, .41, .39), tie=None, scarf=None, hair='short', haircol=(.10, .095, .09), beard=0., moustache=False, shades=False, hood=False, uniform=False, beret=None, trousers=(.030, .030, .034), skin=(.46, .27, .185), rough=.90, fat=0., crease=.0028):
        self.__dict__.update(hem=hem, open_=open_, tie=tie, scarf=scarf, hair=hair, beard=beard, moustache=moustache, shades=shades, hood=hood, uniform=uniform, beret=beret, fat=fat, crease=crease, skin=v(*skin), haircol=v(*haircol))
        self.COL = {COAT: coat, SHIRT: shirt, TIE: tie or scarf or (.1, .1, .1), SKIN: skin, HAIR: haircol, EYE: (.36, .33, .31), SHADES: (.008, .008, .009), SHOE: (.018, .013, .010), TROUS: trousers, BTN: (.42, .28, .09) if uniform else (.03, .025, .02), FELT: beret or (.1, 0, 0), RIB: (.3, .05, .05), SOLE: (.012, .011, .010), STRAP: (.02, .018, .016)}
        self.ROUGH = {COAT: rough, SHIRT: .88, TIE: .80, SKIN: .52, HAIR: .62, EYE: .12, SHADES: .08, SHOE: .30, TROUS: .90, BTN: .35, FELT: .95, RIB: .85, SOLE: .8, STRAP: .5}

    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); mx = M[:, 0]; big = np.full(len(P), 9.0, F); D = []
        def add(d, part): D.append((d.astype(F), part))
        # ---- shirt under the coat
        t = ell(P, (0, 1.30, 0), (.166, .20, .108)); t = smin(t, ell(P, (0, 1.415, -.008), (.172, .10, .092)), .06); t = smin(t, ell(P, (0, 1.12, .004), (.150, .18, .104)), .06)
        t = smin(t, cap(M, (.02, 1.535, -.018), (.165, 1.462, -.01), .052, .052), .04)
        t = smin(t, cap(M, (.026, 1.560, -.030), (.135, 1.482, -.020), .040, .040), .035); col = np.maximum(np.abs(np.hypot(x, (z + .016) / 1.06) - .0605 - .28 * np.maximum(1.525 - y, 0)) - .0040, np.abs(y - 1.532 - z * .16) - .022); add(smin(t, col, .006), SHIRT)
        if self.tie: add(np.maximum(np.maximum(t - .0075, mx - .013 - np.clip((1.50 - y) * .085, 0, .026)), np.maximum(y - 1.525, -z)), TIE)
        # ---- coat: body, sleeves, skirt
        f_ = self.fat; c = ell(P, (0, 1.30, 0), (.176 + f_, .21, .122 + f_)); c = smin(c, ell(P, (0, 1.415, -.008), (.176 + f_, .105, .102 + f_)), .06); c = smin(c, ell(P, (0, 1.10, .004), (.166 + f_, .20, .119 + f_)), .06)
        c = smin(c, cap(M, (.03, 1.536, -.018), (.168, 1.470, -.01), .054 + f_, .050 + f_), .04); c = smin(c, ell(M, SH + v(-.010, .002, 0), (.067 + f_, .069 + f_, .068 + f_)), .035)
        c = smin(c, cap(M, (.036, 1.546, -.030), (.140, 1.486, -.020), .047 + f_, .044 + f_), .035)
        c += folds(P, v(.2, .97, 0), self.crease * (1 + .9 * gate(P, v(0, 1.02, 0), .14)), 11) * (np.abs(c) < .05)
        c = smin(c, sleeve(P, M, f_, self.crease * 1.1), .030)
        k = np.clip(1.02 - y, 0, 1); an = np.arctan2(x, z); wave = .010 * sm(1.0, .62, y) * np.sin(an * 8 + 2.2 * noise(P * v(5, 2, 5)) + 1.3)
        e = (np.hypot(x / (.176 + .125 * k), (z + .004) / (.127 + .125 * k)) - 1) * (.15 + .1 * k) + wave
        sk = smax(np.abs(e) - .0065, np.maximum(self.hem - y, y - 1.06), .004)
        if self.open_: sk = np.where(z > 0, smax(sk, .010 + .16 * k * k - np.abs(x - .004), .006), sk)  # hangs open below the waist
        c = smin(c, sk, .012)
        if self.open_:
            w = (y - 1.235) * .42; cut = np.maximum(mx - np.clip(w, 0, .085), -z + .01); c = smax(c, -np.maximum(cut, 1.235 - y), .004)
            lap = (mx > w - .004) & (mx < w + .058 - .04 * np.abs(y - 1.42) * 2) & (y > 1.24) & (y < 1.50) & (z > .02); c -= .0065 * lap * sm(0, .01, mx - w + .004)
        else:
            c = smin(c, np.maximum(np.abs(np.hypot(x, (z + .016) / 1.06) - .0655 - .30 * np.maximum(1.525 - y, 0)) - .0058, np.abs(y - 1.538 - z * .16) - .027), .014); c += .0035 * ((np.abs(x - .018) < .0022) & (z > 0) & (y < 1.52) & (y > self.hem))
        pk = (np.abs(y - 1.045 + .10 * (mx - .11)) < .004) & (np.abs(mx - .115) < .055) & (z > .02); c += .0035 * pk
        add(c, COAT)
        ys = (1.47, 1.40, 1.33, 1.26, 1.19) if self.uniform else (1.19, 1.08, .97) if self.open_ else (1.42, 1.28, 1.14, 1.0, .86)
        for b in ys:
            g = np.where(np.abs(P[:, 1] - b) < .03, np.abs(np.hypot(x - (.034 if self.open_ else .030), y - b)) - (.0085 if self.uniform else .0095), 9); add(np.maximum(np.maximum(g, c - .0045), -z), BTN)
        if self.uniform:
            add(np.maximum(box(M, (.150, 1.512, -.012), (.052, .010, .026), .006, rot(z=-22)), big * 0 - 9), BTN); rb = np.maximum(np.maximum(np.abs(x - .092) - .034, np.abs(y - 1.365) - .012), np.maximum(c - .0045, -z)); add(rb, RIB)
            be = (np.hypot(x / .182, (z + .002) / .133) - 1) * .15; add(np.maximum(np.abs(be) - .009, np.abs(y - 1.055) - .023), STRAP); add(box(P, (0, 1.055, .141), (.026, .021, .006), .003), BTN)
        if self.scarf:
            a = np.arctan2(x, z + .01); rr = np.hypot(np.hypot(x / .92, (z + .012) / 1.05) - .088, (y - 1.528 + .10 * (z + .01) - .010 * np.cos(a * 2))) - .025; rr += .0055 * np.sin(y * 210 + a * 5 + 3 * noise(P * 14)) ; add(rr, TIE)
            zf = z - (.112 + .06 * np.clip(1.5 - y, 0, .3)); add(np.maximum(np.maximum(np.abs(zf + .18 * x * x) - .011 + .002 * np.sin(x * 260), np.abs(x - .030 - .05 * (1.5 - y)) - .036), np.maximum(y - 1.52, 1.20 - y)), TIE)
        if self.hood: hd = np.abs(ell(P, (0, 1.505, -.060), (.128, .078, .098)) + .012 * np.sin(x * 38) * sm(-.05, -.12, z)) - .0075; add(np.maximum(hd, np.maximum(y - 1.565 + .35 * np.maximum(z, 0), 1.440 - y)) + .004 * noise(P * 20), COAT)
        # ---- trousers, shoes
        l = cap(M, HIP + v(.002, 0, -.004), KN, .092, .064); l = smin(l, cap(M, KN, v(.125, .13, -.022), .064, .058), .03); l = smin(l, ell(M, (.124, .10, -.012), (.060, .045, .072)), .03)
        pv = ell(P, (0, .965, -.004), (.160, .125, .112)); pv = smin(pv, ell(M, (.072, .93, -.042), (.086, .10, .084)), .05); l = smin(l, pv, .05); l += folds(P, v(.1, .99, .1), .0040 + .006 * gate(M, KN, .09) + .007 * gate(M, v(.125, .14, -.01), .07), 23) * (np.abs(l) < .06); l = smax(l, .062 - y, .006); add(l, TROUS)
        b = ell(M, (.127, .055, -.032), (.040, .050, .050)); b = smin(b, ell(M, (.133, .040, .075), (.044, .038, .098)), .035); b = smax(b, .018 - y, .005); b += .0010 * ((np.abs(z - .118) < .002) & (y > .03)); add(b, SHOE)
        c2 = np.abs((z - .030) / .142); w2 = .043 + .006 * sm(-.02, .08, z) - .006 * sm(.0, -.08, z); so = (np.hypot((mx - .131) / w2, c2 ** 1.6) - 1) * .044; add(smax(so, np.abs(y - .012) - .012, .004), SOLE)
        # ---- hands
        nh = np.linalg.norm(M - WR, axis=1) < .24; g = big.copy()
        for right in (True, False):
            m = nh & ((x < 0) == right)
            if m.any(): g[m] = hand((M[m] - WR) @ HANDM, right)[0]
        add(g, SKIN)
        # ---- head
        if True:
            h = ell(P, (0, 1.728, -.014), (.0745, .092, .0945)); h = smin(h, ell(P, (0, 1.668, .020), (.0585, .064, .067)), .03); h = smin(h, ell(P, (0, 1.627, .034), (.0475, .034, .052)), .025)
            h = smin(h, ell(P, (0, 1.6045, .070), (.0195, .0125, .014)), .018); h = smin(h, ell(M, (.043, 1.675, .056), (.021, .016, .022)), .02); h = smin(h, cap(M, (.010, 1.7155, .087), (.043, 1.7175, .066), .0085, .0075), .012)
            h = smax(h, -ell(M, (.031, 1.6960, .098), (.0185, .0110, .017)), .010)
            n = cap(P, (0, 1.706, .087), (0, 1.668, .110), .0072, .0095); n = smin(n, ell(P, (0, 1.6612, .1135), (.0108, .0095, .0105)), .008); n = smin(n, ell(M, (.0112, 1.6575, .1010), (.0076, .0070, .0098)), .006); n = smax(n, -ell(M, (.0064, 1.6510, .1055), (.0034, .0040, .0065)), .003); h = smin(h, n, .010)
            h = smin(h, ell(P, (0, 1.6358, .0925), (.0235, .0052, .0085)), .006); h = smin(h, ell(P, (0, 1.6262, .0915), (.0200, .0060, .0085)), .006); h = smax(h, -ell(P, (0, 1.6312, .1040), (.0230, .0013, .0120)), .0025)
            ea = ell(M, (.0775, 1.688, -.010), (.0080, .0300, .0185), rot(y=18, z=-8)); ea = smax(ea, -ell(M, (.0860, 1.690, -.006), (.0055, .0205, .0110)), .004); h = smin(h, ea, .006)
            h = smin(h, cap(P, (0, 1.45, -.020), (0, 1.62, -.014), .062, .054), .03); h = smin(h, cap(P, (0, 1.548, .038), (0, 1.568, .040), .010, .010), .02)
            ball = ell(M, (.0310, 1.6952, .0745), (.0124, .0124, .0124)); lid = smax(ball - .0024, -ell(M, (.0310, 1.6950, .0920), (.0126, .0050, .0170)), .0012); h = smin(h, lid, .004); h += .0005 * noise(P * 120) + .0004 * noise(P * 260)
            if self.beard:
                be = np.maximum(np.maximum(y - 1.654 - .05 * sm(.035, .062, mx), 1.590 - y), np.maximum(-.012 - z, -ell(P, (0, 1.6310, .100), (.0265, .0100, .02)))); add(smax(h - .0042 - .0016 * noise(P * v(170, 80, 170)), be, .006), HAIR)
            if self.moustache: add(ell(M, (.0135, 1.6440, .0985), (.0170, .0050, .0070), rot(z=-13)) + .0009 * noise(P * v(260, 90, 120)), HAIR)
            hl = 1.770 - .040 * sm(.066, .030, z) - .012 * sm(.030, .055, mx) - .098 * sm(-.020, -.085, z); cr = ell(P, (0, 1.7315, -.0165), (.0800, .0975, .1010)) - .0017 * noise(P * v(200, 60, 55)) - .0010 * noise(P * v(330, 90, 90))
            if self.hair != 'bald': add(smax(cr, hl - y, .008), HAIR)
            add(h, SKIN); add(ball, EYE)
            if self.shades:
                q = np.maximum(np.maximum(np.abs(mx - .0325) - .0210, np.abs(y - 1.6945 - .05 * (mx - .03)) - .0155), np.abs(z - .1045 + 2.2 * mx * mx * 3) - .0032); add(q, SHADES); add(np.minimum(cap(M, (0, 1.6990, .1075), (.013, 1.6985, .1055), .0028), cap(M, (.0520, 1.6990, .0860), (.0800, 1.7010, -.0050), .0030)), SHADES)
            if self.beret:
                q = (P - v(.010, 1.788, -.014)) @ rot(z=-13, x=-6); bt = ell(q, (.018, 0, 0), (.122, .030, .124)); bt = smin(bt, ell(q, (0, -.014, 0), (.093, .026, .108)), .02) + .0030 * noise(P * 22); add(smax(bt, 1.757 - .012 * sm(0, -.08, z) - y, .004), FELT); add(np.maximum(np.abs(ell(P, (0, 1.728, -.015), (.0835, .1, .1035))) - .0040, np.abs(y - 1.762) - .0085), STRAP); add(ell(P, (.046, 1.786, .079), (.0105, .0130, .0050)), BTN)
        d = np.stack([a for a, _ in D]); i = d.argmin(0)
        return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]

    def paint(self, P, n, part, ao):
        C = np.zeros((26, 3), F); R = np.zeros(26, F)
        for k, c in self.COL.items(): C[k] = c; R[k] = self.ROUGH[k]
        x, y, z = P.T; mx = np.abs(x); col = C[part].copy(); rough = R[part].copy(); f = fbm(P * 9, 4); g = fbm(P * 55 + 5, 3); cloth = np.isin(part, [COAT, SHIRT, TIE, TROUS, FELT, RIB])
        col *= np.where(cloth, 1 + .10 * f + .16 * g, 1)[:, None]; col *= np.where(cloth, .70 + np.clip(ao - .55, 0, 1) * .75, 1)[:, None]
        wool = part == COAT; col[wool] *= (1 + .07 * np.sign(np.sin((x + y) * 900)) * np.sin((x - y) * 420))[wool, None]
        # skin: blood near the surface, pores, stubble, brows, lips
        s = part == SKIN; head = s & (y > 1.50); M = np.stack([mx, y, z], 1); q = col[s]; p = M[s]
        q *= (1 + .10 * f + .10 * g)[s, None]; red = .55 * gate(p, v(.040, 1.664, .078), .024) + .60 * gate(p, v(0, 1.661, .115), .016) + .50 * gate(p, v(.080, 1.688, -.01), .026) + .25 * gate(p, v(.031, 1.688, .09), .014); q *= 1 + red[:, None] * v(.22, -.16, -.20)
        lip = np.clip(1 - ell(p * v(1, 1, 1), (0, 1.6310, .096), (.0240, .0098, .014)) * 0 - 1, 0, 1) + (np.hypot(p[:, 0] / .0235, (p[:, 1] - 1.6310) / .0088) < 1) * (p[:, 2] > .080); q *= 1 + np.clip(lip, 0, 1)[:, None] * v(-.12, -.42, -.38)
        st = sm(1.660, 1.640, p[:, 1]) * sm(1.555, 1.590, p[:, 1]) * sm(-.005, .025, p[:, 2]) * (lip < .5) * np.clip(.55 + 1.1 * noise(P[s] * 420), 0, 1); q *= (1 - .34 * st * (0 if self.beard else 1))[:, None]
        br = np.abs(p[:, 1] - 1.7205 - .06 * (p[:, 0] - .010) + 1.9 * (p[:, 0] - .026) ** 2 * 4) < .0036 + .0012 * noise(P[s] * v(500, 60, 200)); br &= (p[:, 0] > .009) & (p[:, 0] < .050) & (p[:, 2] > .050); q[br] = self.haircol * (.55 + .5 * np.clip(noise(P[s][br] * v(420, 160, 200)) + .5, 0, 1))[:, None]
        q *= (.42 + .62 * np.clip(ao[s] * 1.25, 0, 1))[:, None]; col[s] = q; rough[s] = np.clip(.50 + .10 * g[s] - .10 * gate(p, v(0, 1.70, .10), .05) + .2 * br, .2, 1)
        if self.hair == 'bald': sh_ = np.clip((ell(p, (0, 1.7315, -.030), (.076, .080, .092)) < .012) * sm(1.745, 1.705, p[:, 1]) * sm(.035, -.01, p[:, 2]), 0, 1) * np.clip(.5 + noise(P[s] * 380), 0, 1); col[s] = col[s] * (1 - .42 * sh_)[:, None]
        ha = part == HAIR; col[ha] *= (.60 + .85 * np.clip(noise(P[ha] * v(300, 70, 80)) + .45, 0, 1.2))[:, None]
        ey = part == EYE; q = (M[ey] - v(.0310, 1.6952, .0745)) / .0124; r = np.hypot(q[:, 0] + .02, q[:, 1] - .02); up_ = np.clip(1 - 1.1 * np.maximum(q[:, 1], 0), .35, 1); col[ey] = np.where((r < .23)[:, None], .003, np.where((r < .54)[:, None], v(.075, .045, .024) * (.5 + 1.1 * r[:, None]), v(.36, .325, .30) * (1 - .55 * np.clip(r - .55, 0, 1))[:, None])) * up_[:, None]
        if self.uniform: rb = part == RIB; k = ((x[rb] - .058) / .0136).astype(int) % 5; col[rb] = np.array([(.30, .02, .02), (.03, .06, .22), (.36, .26, .05), (.05, .16, .06), (.40, .40, .38)], F)[k]
        dust = .30 * sm(.20, .0, y) * np.clip(.6 + f, 0, 1); col += (v(.14, .12, .09) - col) * dust[:, None]
        return np.clip(col, 0, 1), np.clip(rough + .06 * g, .05, 1), np.zeros(len(P), F)

    def weights(self, P):
        part = np.concatenate([self.sdf(c)[1] for c in np.array_split(P, 8)]); x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); mx = M[:, 0]; W = np.zeros((len(P), len(ORDER)), F); ix = {b: i for i, b in enumerate(ORDER)}
        s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y); nk, hd = sm(1.485, 1.565, y), sm(1.555, 1.625, y); top = np.isin(part, [HAIR, EYE, SHADES, FELT]) | ((part == SKIN) & (y > 1.63) & (mx < .12)); nk = np.where(top, 1, nk); hd = np.where(top, 1, hd)
        low = np.isin(part, [COAT, TIE, BTN, RIB]); nk = np.where((mx > .10) | low, 0, nk); hd = np.where((mx > .12) | low, 0, hd)
        t = (M - SH) @ ARM; perp = np.linalg.norm(M - SH - t[:, None] * ARM, axis=1); am = sm(-.045, .055, t) * sm(.18, .11, perp); am = np.where(t > .16, 1, am) * (mx > .13); skirt = (part == COAT) & (y < 1.0) & (mx < .33); am = np.where((y < .85) | skirt | np.isin(part, [TROUS, SHOE, SOLE, STRAP, RIB, TIE]), 0, am); am = np.where((part == BTN) & (mx < .2), 0, am)
        e = sm(-.045, .045, ((M - EL) @ norm(ARM + FORE))); w = sm(-.022, .012, (M - WR) @ FORE); lg = sm(.985, .845, y); lg = np.where(skirt, .72 * sm(1.0, .62, y), lg); lg = np.where(np.isin(part, [BTN]) & (y > .8), .25 * sm(1.0, .7, y), lg); lg *= 1 - am; body = (1 - am) * (1 - lg)
        kn = np.where(skirt, .22 * sm(KN[1] + .16, KN[1] - .02, y), sm(KN[1] + .06, KN[1] - .06, y)); ft = np.where(skirt, 0, sm(.15, .09, y)); wide = np.where(skirt, .10, .025)
        W[:, ix['hips']] = body * (1 - s1); W[:, ix['spine']] = body * s1 * (1 - s2); W[:, ix['chest']] = body * s1 * s2 * (1 - nk); W[:, ix['neck']] = body * s2 * nk * (1 - hd); W[:, ix['head']] = body * s2 * nk * hd; k = np.clip((x / wide + 1) / 2, 0, 1); k = k * k * (3 - 2 * k)
        for s, sd in (('L', k), ('R', 1 - k)):
            W[:, ix['arm' + s]] = am * sd * (1 - e); W[:, ix['fore' + s]] = am * sd * e * (1 - w); W[:, ix['hand' + s]] = am * sd * e * w; W[:, ix['leg' + s]] = lg * sd * (1 - kn); W[:, ix['shin' + s]] = lg * sd * kn * (1 - ft); W[:, ix['foot' + s]] = lg * sd * kn * ft
        J = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, J, 1); return J, w4 / np.maximum(w4.sum(1, keepdims=True), 1e-6)

PEOPLE = dict(
    nery=dict(fat=.004, crease=.0026, scarf=(.20, .016, .016), hair='short', haircol=(.20, .19, .18), beard=1, shades=True),
    kessel=dict(hem=.58, open_=False, fat=.007, crease=.0022, coat=(.44, .245, .016), hair='bald', haircol=(.075, .055, .040), moustache=True, hood=True, skin=(.50, .30, .215), rough=.50, trousers=(.045, .042, .036)),
    brandt=dict(hem=.88, open_=False, crease=.0018, coat=(.46, .445, .41), hair='short', haircol=(.27, .26, .25), moustache=True, uniform=True, beret=(.105, .010, .014), skin=(.44, .255, .175), trousers=(.40, .385, .355)),
    varela=dict(hem=.90, crease=.0018, coat=(.016, .020, .034), shirt=(.55, .55, .54), tie=(.20, .02, .025), hair='short', haircol=(.018, .015, .013), skin=(.40, .235, .155), trousers=(.016, .020, .034), rough=.86),
)

if __name__ == '__main__':
    kind, out = sys.argv[1:3]; q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
    if kind in PEOPLE: build(Civil(**PEOPLE[kind]), (-.75, -.01, -.27), (.75, 1.87, .27), .0034 * q, 24000, int(2048 / q), out, BONES)
    elif kind == 'guard': build(Guard(), (-.75, -.01, -.24), (.75, 1.86, .25), .0036 * q, 26000, int(2048 / q), out, BONES)
    else: build(Arms(), (-.75, .85, -.14), (.75, 1.52, .18), .0026 * q, 14000, int(2048 / q), out, BONES)
