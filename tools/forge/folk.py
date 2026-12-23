"""The people of the story: workers, guards, guests and those the contracts are about.
`python folk.py <name> <out.glb> [quality]` (quality 1 is final, 2 is a quick look; `cabeca:<name>` sculpts only the head,
`corpo:<name>` leaves out the skeleton).

Everybody shares the skeleton of people.py. Looks come from a handful of choices, see CAST at the end."""
import sys
from sdfkit import *
from people import SH, EL, WR, HIP, KN, AN, ARM, FORE, BONES, ORDER, HANDM, gate, folds, finger, mir

SKIN, HAIR, EYE, TOP, UNDER, BOTTOM, SHOE, SOLE, OVER, STRAP, METAL, PLASTIC, HAT, BAND, TIE, GLASS, LINING = range(17)
CLOTHS = [TOP, UNDER, BOTTOM, OVER, HAT, TIE, LINING]

def palm(q, curl):
    """A bare hand. curl 0: relaxed, 1: around the grip of a gun (right), 2: around its fore-end (left)."""
    d = ell(q, (.050, 0, -.004), (.052, .040, .0165)); d = smin(d, box(q, (.055, 0, -.003), (.036, .035, .0105), .010), .012); d = smin(d, cap(q, (-.04, 0, 0), (.022, 0, -.002), .0245, .0245) , .02); d = smin(d, ell(q, (.034, .025, -.013), (.030, .016, .0155), rot(z=25)), .014)
    ys = (.0310, .0105, -.0100, -.0285); A = ((16, 34, 52), (20, 42, 62), (24, 48, 70), (28, 54, 78)) if curl == 0 else ((16, 40, 62), (50, 118, 180), (50, 118, 180), (50, 118, 180)) if curl == 1 else ((42, 96, 148),) * 4
    for i, y in enumerate(ys):
        s = (.042, .026, .020) if i in (1, 2) else (.039, .024, .019) if i == 0 else (.032, .020, .017); d = smin(d, finger(q, (.088 - abs(i - 1.3) * .004, y, -.005), .006 if curl == 1 and i == 0 else (.0015 * (1.5 - i) if curl == 0 else 0), A[i], s, .0098 if i < 3 else .0086), .005)
    t = [(.026, .029, -.013), (.057, .046, -.026), (.084, .050, -.038)] if curl == 0 else [(.026, .030, -.014), (.058, .049, -.030), (.088, .050, -.050)] if curl == 1 else [(.026, .030, -.014), (.060, .050, -.026), (.094, .052, -.040)]
    d = smin(d, cap(q, t[0], t[1], .0132, .0115), .012); d = smin(d, cap(q, t[1], t[2], .0115, .0095), .004); kn = np.min([np.hypot(q[:, 0] - .088, q[:, 1] - y) for y in ys], 0); return d - .0012 * np.exp(-(kn / .006) ** 2) * (q[:, 2] > 0) + .0004 * noise(q * 240)

class Folk:
    def __init__(self, skin=(.105, .052, .029), sex='m', fat=0., age=0., top='tee', topc=(.35, .33, .30), under=(.42, .41, .39), bottom='jeans', bottomc=(.045, .060, .095), shoe='bota', shoec=(.050, .032, .020), hair='curto', hairc=(.010, .009, .008), beard=0, moustache=0, hat=None, hatc=(.05, .06, .03), vest=None, vestc=(.60, .20, .02), apron=None, tie=None, glasses=False, chain=False, radio=False, earpiece=False, rig=False, camo=None, print_=None, hem=.92, sleeve=.17, grip=False, nose=1., lips=1., jaw=1., rough=.92, belt=True, watch=False, sleevesup=False, badge=False, mag=1.55):
        self.__dict__.update({k: v_ for k, v_ in locals().items() if k != 'self'}); self.fem = sex == 'f'
        self.skin = np.array(skin, F); self.hairc = np.array(hairc, F)
        self.COL = {SKIN: skin, HAIR: hairc, EYE: (.40, .36, .33), TOP: topc, UNDER: under, BOTTOM: bottomc, SHOE: shoec, SOLE: (.020, .018, .016), OVER: vestc if vest or rig else apron or (.3, .3, .3), STRAP: (.030, .024, .018), METAL: (.42, .30, .12), PLASTIC: (.014, .014, .015), HAT: hatc, BAND: (.62, .62, .58), TIE: tie or (.2, .02, .02), GLASS: (.010, .011, .013), LINING: (.02, .02, .02)}
        self.ROUGH = {SKIN: .58, HAIR: .86, EYE: .10, TOP: rough, UNDER: .90, BOTTOM: .93, SHOE: .55 if shoe != 'fino' else .28, SOLE: .85, OVER: .85, STRAP: .60, METAL: .32, PLASTIC: .45, HAT: .9 if hat not in ('capacete',) else .38, BAND: .35, TIE: .7, GLASS: .07, LINING: .9}

    settle = 1; meshing = False
    # the head and collar are sculpted larger than life: `mag` times
    _y = np.linspace(-.2, 2.1, 4601)
    @property
    def _Y(self): k = 1 + (self.mag - 1) * sm(1.40, 1.52, self._y); return np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) / 2 * np.diff(self._y))]) - .2
    def stretch(self, P): return (1 + (self.mag - 1) * sm(1.40, 1.52, P[:, 1])).astype(F)
    def warp(self, P): k = self.stretch(P); return np.stack([P[:, 0] * k, np.interp(P[:, 1], self._y, self._Y), P[:, 2] * k], 1)
    def unwarp(self, Q): y = np.interp(Q[:, 1], self._Y, self._y); k = 1 + (self.mag - 1) * sm(1.40, 1.52, y); return np.stack([Q[:, 0] / k, y, Q[:, 2] / k], 1)
    def room(self, lo, hi): t = self.mag if lo[1] > 1.3 else 1; y = np.interp([lo[1], hi[1]], self._y, self._Y); e = .23 * self.mag; return v(lo[0] * t, y[0], -e), v(hi[0] * t, y[1], e)
    def extra(self):
        """Glasses: two lenses, their rims, the bridge and the arms."""
        if not self.glasses: return []
        out = []; zl = lambda x: .1040 - 6.0 * x * x
        for s in (-1, 1):
            a = np.linspace(0, 2 * np.pi, 33)[:-1]; c, w = np.cos(a), np.sin(a); X = s * (.0325 + .0215 * np.sign(c) * np.abs(c) ** .55); Y = 1.6945 + .0148 * np.sign(w) * np.abs(w) ** .62 - .0012 * (w < 0) * np.abs(c); ring = np.stack([X, Y, zl(X)], 1); out.append(pipe(ring, .00125, 6, True))
            for e in (-.0006, .0006):
                n = len(ring); R = [ring * [1, 1, 1] + [0, 0, e]]; mid = np.array([s * .0325, 1.6945, 0]); inn = mid + (ring - mid) * [.5, .5, 1]; inn[:, 2] = zl(inn[:, 0]) + e; V = np.concatenate([R[0], inn, [[s * .0325, 1.6945, zl(.0325) + e]]]); T = []
                for i in range(n): j = (i + 1) % n; T += [(i, j, n + j), (i, n + j, n + i), (n + i, n + j, 2 * n)]
                T = np.array(T); T = T if (s > 0) == (e > 0) else T[:, ::-1]; out.append((V, T))
            out.append(pipe([(s * .0538, 1.6990, .0868), (s * .0650, 1.6995, .0700), (s * .0755, 1.7000, .0350), (s * .0795, 1.7000, .0020), (s * .0800, 1.6960, -.0130), (s * .0790, 1.6850, -.0230)], .00135, 6))
        t = np.linspace(-1, 1, 7); out.append(pipe(np.stack([t * .0112, 1.6985 + .0022 * (1 - t * t), .1040 + .0012 * (1 - t * t)], 1), .0013, 6)); return out
    def focus(self, V):
        """The head gets more than twice the texture of the rest."""
        k = 1 + 1.35 * sm(1.52, 1.60, V[:, 1]); q = V.copy(); q[:, 0] *= k; q[:, 2] *= k; q[:, 1] = V[:, 1] + 1.35 * np.maximum(V[:, 1] - 1.56, 0); return q

    # ------------------------------------------------------------ head
    def head(self, P, M, add):
        x, y, z = P.T; mx = M[:, 0]; f = self.fem; n_, l_, j_ = self.nose, self.lips, self.jaw; near = y > 1.40
        if not near.any(): return
        p, m = P[near], M[near]; X, Y, Z = p.T; mX = m[:, 0]; out = np.full(len(P), 9., F)
        h = ell(p, (0, 1.7345, -.015), (.0735 if f else .0750, .0935, .0955)); h = smin(h, ell(p, (0, 1.672, .017), (.0540 if f else .0565, .070, .0655)), .030)
        h = smin(h, cap(m, (.0475 if f else .0510 * j_, 1.6530, -.006), (.012, 1.6085, .0640), .0190 if f else .0215, .0155 if f else .0175 * j_), .022); h = smin(h, ell(p, (0, 1.6070, .0700), (.0150 if f else .0190 * j_, .0125, .0125)), .016)
        h = smin(h, ell(m, (.0445, 1.6790, .0545), (.0200, .0150, .0195)), .018); h = smin(h, ell(p, (0, 1.6370, .0745), (.0310, .0240, .0225)), .016)
        h = smin(h, cap(m, (.0105, 1.7165, .0850), (.0440, 1.7165, .0625), .0062 if f else .0082, .0056 if f else .0072), .013); h = smax(h, -ell(m, (.0850, 1.7170, .040), (.0125, .030, .030)), .020)
        h = smax(h, -ell(m, (.0310, 1.6965, .0985), (.0180, .0112, .0165)), .011)
        w = n_ * (.92 if f else 1.); n = cap(p, (0, 1.7075, .0850), (0, 1.6730, .1015), .0072, .0100 * w); n = smin(n, ell(p, (0, 1.6630, .1070), (.0122 * w, .0100, .0108)), .009); n = smin(n, ell(m, (.0142 * w, 1.6590, .0975), (.0088 * w, .0076, .0098)), .006); n = smax(n, -ell(m, (.0076 * w, 1.6520, .1020), (.0044 * w, .0040, .0062)), .003); h = smin(h, n, .010)
        h = smax(h, -cap(p, (0, 1.6500, .1022), (0, 1.6425, .1005), .0020, .0026), .004)
        # lips: two soft arches over a fuller lower lip, closed
        up = ell(m, (.0085, 1.6378 + .0004 * l_, .0945), (.0155, .0060 * l_, .0082)); lo = ell(p, (0, 1.6258 - .0008 * l_, .0935), (.0190, .0074 * l_, .0092)); h = smin(h, up, .0045); h = smin(h, lo, .0055); h = smax(h, -ell(p, (0, 1.6322, .1040), (.0252, .0011, .0140)), .0022); h = smax(h, -ell(m, (.0262, 1.6325, .0880), (.0040, .0040, .0060)), .005); h = smax(h, -ell(p, (0, 1.6145, .0925), (.0160, .0034, .0060)), .006)
        if self.age: h = h + .0011 * self.age * np.exp(-((mX - .020 - (1.662 - Y) * .55) / .0035) ** 2) * (Y < 1.664) * (Y > 1.628) * (Z > .05) + .0006 * self.age * np.exp(-(((Y - 1.745) % .0125 - .006) / .0022) ** 2) * (Y > 1.735) * (Y < 1.775) * (Z > .05) * (mX < .035)
        # ears
        e = ell(m, (.0745, 1.6880, -.012), (.0066, .0285, .0170), rot(y=15, z=-8)); e = smin(e, np.maximum(np.abs(ell(m, (.0775, 1.6890, -.012), (.0056, .0258, .0150), rot(y=15, z=-8))) - .0015, .0705 - mX), .003); e = smax(e, -ell(m, (.0822, 1.6890, -.006), (.0046, .0170, .0090)), .004); h = smin(h, e, .006)
        # neck, with its two cords
        r = .0480 if f else .0560 + self.fat * .3; nk = cap(p, (0, 1.44, -.022), (0, 1.625, -.012), r + .006, r); nk = smin(nk, cap(m, (.052, 1.655, -.018), (.012, 1.490, .030), .0100, .0110), .018); h = smin(h, nk, .026)
        if not f: h = smin(h, ell(p, (0, 1.5560, .0400), (.0105, .0130, .0110)), .016)
        # eyes: half closed by the upper lid, as they are when nobody poses
        c = (.0310, 1.6950, .0742); ball = ell(m, c, (.0123, .0123, .0123)); op = ell(m, (.0312, 1.6938, .0920), (.0128, .0050 if f else .0046, .0170)); op = np.maximum(op, (Y - 1.6950 - .0040 + .10 * (mX - .031)) * .9); lid = smax(ball - .0022, -op, .0010); h = smin(h, lid, .0040); h = smin(h, cap(m, (.0195, 1.7020, .0860), (.0430, 1.7015, .0775), .0014, .0012), .0040)
        h = h + .00022 * noise(p * 130) + .00012 * noise(p * 300); out[near] = h; self._h = h; add(out, SKIN); b = np.full(len(P), 9., F); b[near] = ball; add(b, EYE)
        # hair
        if self.hair and self.hair not in ('careca', 'rapado'):
            thick = dict(curto=.0052, rapado=.0026, afro=.0290, trancas=.0070, carrapito=.0062)[self.hair]; hl = 1.7720 - .046 * sm(.058, .020, Z) * 0 - .040 * sm(.066, .028, Z) - .010 * sm(.028, .055, mX) - (.082 if not f else .092) * sm(-.020, -.082, Z); q = p.copy(); cr = ell(q, (0, 1.7345, -.0155), (.0755 + thick, .0945 + thick, .0965 + thick))
            if self.hair in ('curto', 'rapado', 'afro', 'carrapito'): k = 1 if self.hair != 'afro' else 3.2; cr = cr - .0011 * k * noise(p * 330 / k ** .8) - .0009 * k * noise(p * 190 / k ** .8)
            if self.hair == 'trancas':  # cornrows to the back, then long braids
                a = np.arctan2(X, Y - 1.70); cr = cr - .0034 * np.abs(np.cos(a * 11)) ** .7 + .0008 * np.sin(Z * 520 + np.sign(X) * 1.5)
            d = smax(cr, hl - Y, .006 if self.hair != 'afro' else .016); d = smax(d, -(ell(m, (.080, 1.688, -.006), (.016, .034, .024))), .004) if self.hair != 'afro' else d
            if self.hair == 'carrapito': d = smin(d, ell(p, (0, 1.822, -.055), (.036, .032, .036)) - .0016 * noise(p * 200), .010)
            o = np.full(len(P), 9., F); o[near] = d; add(o, HAIR)
            if self.hair == 'trancas':
                t = np.full(len(P), 9., F); bk = (z < .02) & (y > 1.24) & (y < 1.74)
                if bk.any():
                    q = P[bk]; dd = np.full(len(q), 9., F); rr = np.random.default_rng(5)
                    for i in range(17): a = -1.25 + 2.5 * i / 16; x0, z0 = np.sin(a) * .074, -.018 - np.cos(a) * .080; L = 1.30 + rr.uniform(0, .05) + .06 * abs(a); x1, z1 = np.sin(a) * .100, -.050 - np.cos(a) * .085; dd = np.minimum(dd, np.minimum(cap(q, (x0, 1.69, z0), (x1, 1.50, z1), .0076, .0072), cap(q, (x1, 1.50, z1), (x1 * 1.05, L, z1 - .012), .0072, .0052)))
                    t[bk] = dd + .0012 * np.sin(q[:, 1] * 430)
                add(t, HAIR)
        if self.beard > .6:
            be = np.maximum(np.maximum(self.cheek(mX, Y), 1.580 - Y), np.maximum(np.maximum(-.004 - Z, (mX - .0725) * 1.5), -np.minimum(ell(p, (0, 1.6310, .100), (.0275, .0118, .022)), ell(p, (0, 1.660, .11), (.03, .012, .03))))); o = np.full(len(P), 9., F); o[near] = smax(h - .0008 - .0034 * self.beard * sm(.002, -.018, be) - .0013 * noise(p * v(210, 150, 210)), be, .007); add(o, HAIR)
        if self.moustache: o = np.full(len(P), 9., F); o[near] = ell(m, (.0130, 1.6452, .0975), (.0165, .0042, .0066), rot(z=-11)) - .0010 * noise(p * v(300, 120, 200)); add(o, HAIR)
        if self.glasses and not self.meshing:
            zl = .1040 - 6.0 * mx * mx; e = np.maximum(np.abs(mx - .0325) - .0205, np.abs(y - 1.6945) - .0140); add(np.maximum(e, np.abs(z - zl) - .0012), GLASS); add(np.minimum(np.maximum(np.abs(e - .0008) - .0014, np.abs(z - zl) - .0020), np.minimum(cap(M, (0, 1.7005, .1050), (.013, 1.6985, .1035), .0018), np.minimum(cap(M, (.0530, 1.6990, .0880), (.0755, 1.7000, .0350), .0020), cap(M, (.0755, 1.7000, .0350), (.0800, 1.6960, -.0130), .0020)))), METAL)
        self.hats(P, M, add)

    def cheek(self, mX, Y):
        """Upper edge of a beard: from the sideburn down over the cheek to the moustache. Negative inside."""
        return Y - 1.6475 + .012 * np.exp(-((mX - .040) / .012) ** 2) - .052 * sm(.052, .070, mX)

    def hats(self, P, M, add):
        x, y, z = P.T; mx = M[:, 0]; k = self.hat
        if k == 'boina':
            q = (P - v(.010, 1.7900, -.016)) @ rot(z=-14, x=-6); b = ell(q, (.020, 0, 0), (.120, .029, .122)); b = smin(b, ell(q, (0, -.014, 0), (.092, .026, .107)), .02) + .0030 * noise(P * 22); add(smax(b, 1.7590 - .012 * sm(0, -.08, z) - y, .004), HAT); add(np.maximum(np.abs(ell(P, (0, 1.7345, -.0155), (.0800, .105, .1010))) - .0036, np.abs(y - 1.7620) - .0080), STRAP); add(ell(P, (.044, 1.7880, .0780), (.0100, .0125, .0050)), METAL)
        elif k == 'bone':
            s = ell(P, (0, 1.7420, -.014), (.0860, .1010, .1080)); s = np.maximum(np.maximum(s, -ell(P, (0, 1.7400, -.014), (.0810, .0960, .1030))), 1.7480 - .010 * sm(.02, -.1, z) - y); s += .0010 * (np.abs(np.abs(np.arctan2(x, z + .014)) % (np.pi / 3) - np.pi / 6) < .012); br = np.maximum(np.abs(y - 1.7500 + .22 * np.clip(z - .085, 0, 1) + 2.0 * x * x) - .0024, np.maximum(np.hypot(x / .076, (z - .085) / .078) * .076 - .076, .070 - z)); add(np.minimum(s, br), HAT); add(ell(P, (0, 1.8430, -.014), (.007, .004, .007)), HAT)
        elif k == 'capacete':
            s = ell(P, (0, 1.7560, -.012), (.1080, .1120, .1290)); s = np.maximum(np.maximum(s, -ell(P, (0, 1.7540, -.012), (.1020, .1060, .1230))), 1.7560 - y); s = np.minimum(s, np.maximum(np.maximum(np.hypot(x / .118, (z + .002) / .150) - 1, -(np.hypot(x / .103, (z + .012) / .124) - 1)) * .12, np.abs(y - 1.7580 + .05 * np.clip(z, 0, 1)) - .0032)); s -= .0055 * np.exp(-(x / .011) ** 2) * (y > 1.80) + .004 * np.exp(-((mx - .042) / .008) ** 2) * (y > 1.80); add(s, HAT)
        elif k == 'lenco':
            s = ell(P, (0, 1.7430, -.018), (.0880, .1040, .1090)); s += .0050 * np.sin((y + .55 * z + .35 * x) * 150 + 2.4 * noise(P * 16)) * sm(.02, -.01, s); s = smax(s, 1.7430 - .010 * sm(.06, .03, z) - .066 * sm(.02, -.09, z) - y, .005); kn = smin(smin(ell(P, (.016, 1.8130, .0600), (.040, .019, .024), rot(z=24)), ell(P, (-.024, 1.8210, .0540), (.036, .017, .021), rot(z=-34)), .006), ell(P, (.050, 1.8330, .0480), (.016, .030, .008), rot(z=-38)), .006) + .0035 * noise(P * 42); add(smin(s, kn, .007), HAT)
        elif k == 'palha':
            r = np.hypot(x, z + .012); br = np.maximum(np.abs(y - 1.7560 - .10 * np.clip(r - .10, 0, 1) - 1.3 * x * x * (r > .1)) - .0035, r - .190); cr = np.maximum(np.maximum(np.hypot(x / .094, (z + .012) / .112) * .1 - .1, y - 1.8560 + 5.0 * x * x), 1.754 - y); cr = smax(cr, -np.maximum(np.maximum(np.hypot(x / .088, (z + .012) / .106) * .1 - .1, y - 1.849 + 5.0 * x * x), 1.74 - y), .003); w = .0012 * np.sin(np.arctan2(x, z + .012) * 90 + r * 400) ; add(smin(br, cr, .010) + w * .15, HAT); add(np.maximum(np.maximum(np.abs(np.hypot(x / .094, (z + .012) / .112) - 1.015) * .1 - .0022, np.abs(y - 1.7760) - .0125), -9 + 0 * x), STRAP)

    # ------------------------------------------------------------ body
    def limbs(self, P, M):
        """Bare arms."""
        a = cap(M, SH, EL, .0445 if self.fem else .0530, .0370 if self.fem else .0430); a = smin(a, ell(M, SH + ARM * .055, (.047, .047, .050)) if self.fem else ell(M, SH + ARM * .06 + v(.004, .006, 0), (.057, .062, .058)), .03); mid = (SH + EL) / 2
        a = smin(a, ell(M, mid + v(.004, .012, .012), (.045, .045, .043) if not self.fem else (.036, .036, .035)), .03); a = smin(a, cap(M, EL, WR, .0400 if not self.fem else .0335, .0255 if not self.fem else .0220), .02); a = smin(a, ell(M, EL + FORE * .062 + v(.004, .010, .004), (.041, .041, .042) if not self.fem else (.034, .034, .034)), .03); return a

    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); mx = np.abs(x); M[:, 0] = mx; D = []
        def add(d, part): D.append((d.astype(F), part))
        # only what can be near a point is worked out for it
        def part_(m, run):
            if not m.any(): return
            keep = []; i = np.where(m)[0]; run(i, lambda d, p: keep.append((d, p)))
            for d, p in keep: q = np.full(len(P), 9., F); q[i] = d; D.append((q, p))
        part_(y > 1.28, lambda i, a: self.head(P[i], M[i], a)); nh = np.linalg.norm(M - WR, axis=1) < .26
        def hands(i, a):
            g = np.full(len(i), 9., F)
            for right in (True, False):
                m = (x[i] < 0) == right
                if m.any(): g[m] = palm((M[i][m] - WR) @ HANDM, (1 if right else 2) if self.grip else 0)
            a(g, SKIN)
        part_(nh, hands); trunk = (y > .10 if self.bottom == 'pano' or self.top == 'vestido' or self.apron else y > .66) & (y < 1.76)
        def body_(i, a): p, m = P[i], M[i]; t, arms, hips = self.torso(p, m); self.dress(p, m, t, arms, hips, a)
        part_(trunk, body_); part_(y < 1.24, lambda i, a: self.legs(P[i], M[i], self.torso(P[i], M[i])[2], a))
        if self.watch: part_(nh & (x > 0), lambda i, a: (lambda q: a(np.minimum(cyl(q, (-.034, 0, .020), (-.034, 0, .034), .0185, .002), np.maximum(np.abs(np.linalg.norm(q[:, 1:], axis=1) - .0265) - .0022, np.abs(q[:, 0] + .034) - .009)), METAL))((M[i] - WR) @ HANDM))
        d = np.stack([a for a, _ in D]); i = d.argmin(0); return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]

    def torso(self, P, M):
        """Chest with the arms, the arms alone, and the hips."""
        f_ = self.fat; f = self.fem
        t = ell(P, (0, 1.300, 0), (.140 if f else .158 + f_, .20, .098 if f else .108 + f_)); t = smin(t, ell(P, (0, 1.418, -.010), (.150 if f else .170 + f_ * .5, .098, .080 if f else .090)), .06); t = smin(t, ell(P, (0, 1.125, .004 + f_ * .8), (.124 if f else .142 + f_ * 1.2, .16, .092 if f else .101 + f_ * 1.6)), .06)
        if f: t = smin(t, ell(M, (.066, 1.318, .070), (.060, .058, .055)), .030)
        else: t = smin(t, ell(M, (.070, 1.365, .062), (.075, .055, .040)), .035)
        t = smin(t, cap(M, (.022, 1.556, -.028), (.130, 1.478, -.016), .036 if f else .042, .038 if f else .044), .035); arms = self.limbs(P, M); t = smin(t, arms, .030); hips = ell(P, (0, .955, -.006), (.168 if f else .150 + f_ * .7, .125, .112 if f else .103 + f_ * .7)); hips = smin(hips, ell(M, (.076, .915, -.045), (.092, .095, .092) if f else (.083, .098, .082)), .05)
        return t, arms, hips

    def cloth(self, P, d, amp, seed, spots=()):
        """Wrinkles where the body bends."""
        k = amp * np.ones(len(P), F)
        for c, r, a in spots: k += a * gate(np.abs(P * v(1, 0, 0)) + P * v(0, 1, 1), v(*c), r)
        return d + folds(P, v(.25, .95, .05), k, seed) * (np.abs(d) < .05)

    def dress(self, P, M, t, arms, hips, add):
        x, y, z = P.T; mx = M[:, 0]; f_ = self.fat; f = self.fem; k = self.top; al = (M - SH) @ ARM; low = smin(t, hips, .05); perp = np.linalg.norm(M - SH - al[:, None] * ARM, axis=1); hole = lambda k: np.minimum(al - k, .100 - perp)  # past this point the arm is bare
        neck = np.hypot(x, (z + .016) / 1.08); waist = .010 if not f else .006
        def body(off, hem, drop=0.): d = smin(t, hips, .05) - off; d = smax(d, hem - y + .004 * np.sin(np.arctan2(x, z) * 5 + 1), .006); return d
        bare = True
        if k in ('tee', 'polo', 'regata'):
            d = body(.0095 if not f else .0070, self.hem); d = self.cloth(P, d, .0016, 11, (((.05, 1.05, .08), .13, .0036), ((.16, 1.36, .02), .07, .0030)))
            if k == 'regata': cut = np.maximum(.050 - al * 1. - .058, 0 * x - 9); d = smax(d, hole(-.045), .006); d = smax(d, -(neck - .098 - .5 * np.maximum(1.52 - y, 0) * 0 + np.maximum(1.44 - y, 0) * 1.4 * (z > 0)), .005)
            else: d = smax(d, hole(self.sleeve + .004 * np.sin(x * 60)), .005); d = smax(d, -(neck - .066), .004)
            add(d, TOP); rb = np.maximum(np.abs(neck - .0665) - .0042, np.abs(y - (1.5235 - .30 * np.clip(z + .02, -.05, .2) - .06 * mx)) - .0085) if k == 'tee' else None
            if rb is not None: add(rb, TOP)
            if k == 'polo': add(np.maximum(np.maximum(np.abs(neck - .0665 - .34 * np.maximum(1.545 - y, 0)) - .0036, np.abs(y - 1.535 + .20 * np.clip(z, 0, .2)) - .020), np.where(z > .03, .0045 - np.abs(x), -9)), TOP); add(np.maximum(np.maximum(d - .0022, np.abs(np.abs(x) - .013) - .0014), np.maximum(np.maximum(y - 1.50, 1.385 - y), -z)), TOP)
        elif k in ('camisa', 'farda', 'manga'):
            sl = self.sleeve if k == 'camisa' else .46; d = body(.0125 + f_ * .1, self.hem); s = cap(M, SH, EL, .064, .053); s = smin(s, cap(M, EL, WR - FORE * (.030 if not self.sleevesup else .19), .053, .040 if not self.sleevesup else .050), .03); d = smin(d, s if k != 'camisa' else cap(M, SH, SH + ARM * (sl + .02), .066, .064), .030); d = self.cloth(P, d, .0022, 13, (((.05, 1.02, .08), .13, .0040), ((.40, 1.22, 0), .085, .0060), ((.17, 1.38, .02), .08, .0034)))
            if k == 'camisa': d = smax(d, hole(sl), .005)
            elif self.sleevesup: fl = (M - EL) @ FORE; d = smax(d, fl - .045 + np.minimum(al - .2, 0) * -0, .005); q = np.linalg.norm(M - EL - fl[:, None] * FORE, axis=1); d = smin(d, np.maximum(np.abs(q - .052) - .006, np.abs(fl - .030) - .020), .004)
            else: fl = (M - WR) @ FORE; q = np.linalg.norm(M - WR - fl[:, None] * FORE, axis=1); d = smax(d, fl + .022, .004); d = smin(d, np.maximum(np.abs(q - .0375) - .0035, np.abs(fl + .036) - .016), .006)
            op = .022 * sm(1.42, 1.54, y) if k == 'camisa' and not self.tie else 0 * y; d = smax(d, -np.maximum(np.maximum(mx - op, -z), 1.42 - y), .003); d += .0022 * ((np.abs(np.abs(x) - .017) < .0014) & (z > 0) & (y < 1.50)); add(smax(d, -(neck - .062), .004), TOP)
            add(smax(smax(np.abs(neck - .0670 - .42 * np.maximum(1.552 - y, 0)) - .0044, np.abs(y - 1.538 + .24 * np.clip(z, 0, .2)) - .022, .004), np.where(z > .03, .004 + op * .8 - np.abs(x), -.03), .004), TOP)
            for b in (1.46, 1.38, 1.30, 1.22, 1.14, 1.06, .98): add(np.maximum(np.maximum(np.hypot(x - .004, y - b) - .0055, d - .0030), -z), PLASTIC if k != 'farda' else METAL)
            if k == 'farda' or self.badge:
                pk = np.maximum(np.maximum(np.abs(mx - .078) - .046, np.abs(y - 1.345) - .052), np.maximum(d - .0045, -z)); pk = np.maximum(pk, -np.maximum(np.abs(y - 1.375) - .0016, np.abs(mx - .078) - .05) + 0); add(pk, TOP); add(box(M, (.150, 1.5075, -.012), (.050, .006, .022), .004, rot(z=-22)), TOP)
                if self.badge: rb = np.maximum(np.maximum(np.abs(x - .078) - .034, np.abs(y - 1.415) - .011), np.maximum(d - .0055, -z)); add(rb, BAND)
        elif k == 'fato':  # jacket over a shirt
            s = body(.006, 1.0); s = smax(s, hole(.05), .01); add(s, UNDER); add(smax(smax(np.abs(neck - .0645 - .34 * np.maximum(1.548 - y, 0)) - .0042, np.abs(y - 1.540 + .20 * np.clip(z, 0, .2)) - .021, .004), np.where(z > .03, .003 + (.018 if not self.tie else 0) * sm(1.45, 1.54, y) - np.abs(x), -.03), .004), UNDER)
            if self.tie: add(np.maximum(np.maximum(s - .0070, mx - .012 - np.clip((1.505 - y) * .080, 0, .024)), np.maximum(y - 1.530, -z)), TIE)
            d = body(.021 + f_ * .2, .815); d = smin(d, smin(cap(M, SH, EL, .064, .055), cap(M, EL, WR - FORE * .030, .055, .043), .03), .030); d = self.cloth(P, d, .0010, 17, (((.40, 1.22, 0), .08, .0042), ((.14, 1.10, .08), .09, .0022)))
            fl = (M - WR) @ FORE; d = smax(d, fl + .026, .004); w = np.clip((y - 1.175) * .44, 0, .092); d = smax(d, -np.maximum(np.maximum(mx - w, -z + .01), 1.175 - y), .004); d = smax(d, -np.maximum(np.maximum(mx - .55 * np.clip(1.09 - y, 0, 1) - .001, -z), y - 1.09), .008); d = smax(d, -(neck - .073), .004); rim = w + .050 - .30 * np.abs(y - 1.405) - .016 * np.exp(-((y - 1.452) / .007) ** 2); lap = sm(rim + .003, rim - .003, mx) * sm(1.180, 1.200, y) * sm(1.535, 1.515, y) * sm(.010, .024, z); d = d - .0062 * lap; add(d, TOP); add(smax(smax(np.abs(neck - .0795 - .45 * np.maximum(1.545 - y, 0)) - .0056, np.abs(y - 1.530 + .26 * np.clip(z, 0, .2)) - .021, .005), z - .050, .005), TOP)
            for b in (1.135, 1.065): add(np.maximum(np.maximum(np.hypot(x - .012, y - b) - .0095, d - .0035), -z), PLASTIC)
            add(np.maximum(np.maximum(np.abs(x - .105) - .028, np.abs(y - 1.375 - .10 * (x - .105)) - .0060), np.maximum(d - .0030, -z)), UNDER)
            fl2 = np.linalg.norm(M - WR - fl[:, None] * FORE, axis=1); add(np.maximum(np.abs(fl2 - .0345) - .0025, np.abs(fl + .022) - .010), UNDER)
        elif k == 'vestido':
            kq = np.clip(1.02 - y, 0, 1); an = np.arctan2(x, z); e = (np.hypot(x / (.176 + .16 * kq), (z + .004) / (.124 + .17 * kq)) - 1) * (.15 + .1 * kq) + .010 * sm(1.0, .6, y) * np.sin(an * 7 + 2 * noise(P * v(5, 2, 5))); sk = smax(np.abs(e) - .005, np.maximum(self.hem - y, y - 1.02), .004); d = body(.0075, .80); d = smax(d, hole(-.030), .006); d = smax(d, -(neck - .092 + np.maximum(1.455 - y, 0) * np.where(z > 0, 1.1, 1.9) - .05 * (mx > .07)), .006); d = self.cloth(P, d, .0010, 19, (((.05, 1.08, .06), .10, .0028),)); add(smin(d, sk, .012), TOP)
        # ---- the skin that shows
        b = t.copy(); hide = low - .0015
        if k in ('tee', 'polo', 'regata', 'camisa', 'vestido') or self.sleevesup: add(np.maximum(b, np.where((y < 1.22) & (al < .02), .02, -9)), SKIN)
        else: add(np.maximum(b, 1.485 - y), SKIN)
        # ---- things worn over it
        if self.vest == 'refletor':
            d = body(.0225, .955); d = smax(d, hole(-.016), .008); d = smax(d, -(neck - .085 + np.maximum(1.50 - y, 0) * .50 * (z > 0)), .005); d = smax(d, -np.maximum(np.maximum(mx - .010 - .15 * np.maximum(y - 1.30, 0), -z), -9 + 0 * x), .003); d = self.cloth(P, d, .0014, 29, (((.05, 1.05, .08), .13, .0030),)); add(d, OVER); bd = np.minimum(np.minimum(np.abs(y - 1.075), np.abs(y - 1.215)), np.where(y > 1.215, np.abs(mx - .108), 9)); add(np.maximum(np.maximum(d - .0020, bd - .0230), -9 + 0 * x), BAND)
        if self.vest == 'colete':  # waistcoat
            d = body(.0165, .985); d = smax(d, hole(-.040), .006); w = np.clip((y - 1.24) * .50, 0, .10); d = smax(d, -np.maximum(np.maximum(mx - w, -z), 1.24 - y), .004); d = smax(d, -(neck - .082), .004); add(d, OVER); [add(np.maximum(np.maximum(np.hypot(x - .010, y - b) - .0070, d - .0030), -z), METAL) for b in (1.20, 1.14, 1.08, 1.02)]
            if not self.tie: add(np.minimum(ell(M, (.024, 1.512, .062), (.022, .012, .008), rot(z=8)), ell(P, (0, 1.512, .066), (.008, .009, .008))), LINING)
        if self.vest == 'cacador':  # sleeveless field vest with pockets
            d = body(.0250, .90); d = smax(d, hole(-.012), .008); w = .030 + np.clip((y - 1.20) * .20, 0, .05); d = smax(d, -np.maximum(np.maximum(mx - w, -z), -9 + 0 * x), .004); d = smax(d, -(neck - .084), .004); d = self.cloth(P, d, .0020, 31, (((.08, 1.05, .08), .13, .0032),)); add(d, OVER)
            for px, py, hx, hy in ((.098, 1.330, .036, .042), (.112, 1.050, .044, .060)): q = np.maximum(np.maximum(np.abs(mx - px) - hx, np.abs(y - py) - hy), np.maximum(d - .013, -z)); q = smax(q, -(np.abs(y - py - hy * .45) - .0016), .002) if 0 else q; add(q, OVER); add(np.maximum(np.maximum(np.abs(mx - px) - hx - .002, np.abs(y - py - hy * .72) - hy * .30), np.maximum(d - .017, -z)), OVER)
        if self.apron:
            d = body(.0150, .62); kq = np.clip(1.0 - y, 0, 1); d = np.maximum(np.abs(np.hypot(x / (.180 + .10 * kq), (z + .002) / (.140 + .12 * kq)) - 1) * .15 - .003, np.maximum(np.maximum(.60 - y, y - 1.03), np.maximum(mx - .150, -z))); add(d, OVER); bb = np.maximum(body(.0135, 1.0), np.maximum(np.maximum(mx - .095, y - 1.36), -z)); add(bb, OVER); add(np.maximum(np.maximum(np.abs(body(.0135, .9)) - .004, np.abs(y - 1.015) - .010), -9 + 0 * x), STRAP)
        if self.rig:  # chest rig with magazines, and its straps
            d = body(.0205, 1.10); q = np.maximum(np.abs(np.hypot(x / (.172 + f_), (z + .002) / (.128 + f_)) - 1) * .15 - .006, np.abs(y - 1.205) - .075); add(np.maximum(q, -(z + .06)), STRAP)
            a = np.clip(np.round(np.arctan2(x, z) / .44), -1, 1) * .44; ca, sa = np.cos(a), np.sin(a); qx, qz = x * ca - z * sa, x * sa + z * ca; q = np.stack([qx, y, qz], 1); po = box(q, (0, 1.200, .158 + f_), (.036, .074, .018), .008); po -= .0012 * (np.abs((y / .026) % 1 - .5) < .3); add(po, OVER); add(box(q, (0, 1.255, .158 + f_), (.038, .022, .0215), .006), OVER); add(box(q, (0, 1.287, .158 + f_), (.028, .012, .0105), .003), PLASTIC)
            S = M * v(.62, 1, 1); kk = v(.62, 1, 1); q = smin(cap(S, v(.085, 1.275, .134 + f_) * kk, v(.096, 1.480, .092) * kk, .0165), cap(S, v(.096, 1.480, .092) * kk, v(.100, 1.528, .010) * kk, .0165), .01); q = smin(q, smin(cap(S, v(.100, 1.528, .010) * kk, v(.098, 1.500, -.090) * kk, .0165), cap(S, v(.098, 1.500, -.090) * kk, v(.085, 1.270, -.134 - f_) * kk, .0165), .01), .01); add(q, STRAP)
        if self.radio:
            add(np.where(x > 0, np.minimum(box(P, (.172 + f_, 1.005, .040), (.017, .050, .026), .006, rot(z=-6)), cap(P, (.176 + f_, 1.05, .030), (.180 + f_, 1.165, .024), .0055, .0040)), 9), PLASTIC)
        if self.earpiece: add(np.where(x > 0, np.minimum(ell(P, (.0815, 1.6840, .0030), (.0070, .0090, .0080)), smin(cap(P, (.0835, 1.680, -.004), (.0800, 1.640, -.030), .0016), cap(P, (.0800, 1.640, -.030), (.070, 1.540, -.045), .0016), .004)), 9), GLASS if 0 else PLASTIC)
        if self.chain: a = np.arctan2(x, z + .01); r = np.hypot(neck - .073 - .42 * np.maximum(1.52 - y, 0), y - 1.515 + .055 * np.cos(a) * (np.cos(a) > 0)) - .0036 - .0010 * np.cos(a * 60); add(r, METAL)

    def legs(self, P, M, hips, add):
        x, y, z = P.T; mx = M[:, 0]; f = self.fem; k = self.bottom; f_ = self.fat; ft = v(.125, .11, -.020)
        leg = cap(M, HIP + v(.002, 0, -.004), KN, .086 if not f else .088, .056 if not f else .053); leg = smin(leg, cap(M, KN, ft, .054 if not f else .050, .036 if not f else .032), .03); leg = smin(leg, ell(M, (.119, .375, -.034), (.050, .115, .050) if not f else (.045, .115, .046)), .04); leg = smin(leg, ell(M, KN + v(0, .008, .020), (.046, .050, .040)), .02)
        top = 1.025; w = smin(hips, leg, .05)
        if k in ('jeans', 'calcas', 'carga', 'fino'):
            o = dict(jeans=.0105, calcas=.016, carga=.018, fino=.012)[k]; l = cap(M, HIP + v(.002, 0, -.004), KN, .092 + o * .3, .064 + o * .4); l = smin(l, cap(M, KN, v(.125, .115, -.022), .062 + o * .4, .048 + o * .9), .03); l = smin(l, hips - o * .55, .05); l = smin(l, leg - .008, .01)
            amp = .0022 + .0035 * gate(M, KN, .10) + (.0085 if k != 'fino' else .0035) * gate(M, v(.125, .15, -.01), .085) + .0060 * gate(M, v(.05, .885, .06), .10); l = l + folds(P, v(.10, .99, .1), amp * (1.4 if k == 'carga' else 1), 23) * (np.abs(l) < .06)
            if k == 'carga': q = box(M, (.200, .700, .0), (.015, .085, .066), .012, rot(z=2.5)); l = smin(l, smin(q, box(M, (.206, .765, .0), (.015, .024, .069), .008, rot(z=2.5)), .004), .010)
            if k == 'jeans': l = l + .0016 * ((np.abs(np.abs(mx - .150) - .004) < .0012) & (np.abs(z) < .12) & (y < .92)) - .0022 * ((np.abs(mx - .085) < .052) & (np.abs(y - .895) < .060) & (z < -.05))
            l = smax(l, y - top, .006); l = smax(l, (.052 if self.shoe != 'bota' else .10) - y, .008); add(l, BOTTOM)
        elif k == 'calcoes':
            l = cap(M, HIP + v(.002, 0, -.004), KN + v(0, .02, 0), .104, .092); l = smin(l, hips - .014, .05); l = l + folds(P, v(.10, .99, .1), .0050 + .004 * gate(M, v(.05, .885, .06), .10), 23) * (np.abs(l) < .06); l = smax(smax(l, y - top, .006), .530 - y, .008); l = np.maximum(l, -np.maximum(leg - .010, y - .60)); add(l, BOTTOM)
        elif k == 'pano':  # wrapped cloth down to the shins
            kq = np.clip(1.00 - y, 0, 1); an = np.arctan2(x, z); wv = .0070 * sm(.98, .45, y) * np.sin(an * 6 + 1.7 * noise(P * v(4, 1.6, 4)) + .8); e = (np.hypot(x / (.193 + .035 * kq), (z + .010) / (.142 + .078 * kq)) - 1) * (.15 + .05 * kq) + wv; s = smax(np.abs(e) - .0050, np.maximum(.285 + .02 * np.sin(an * 2) - y, y - 1.03), .004); s = np.minimum(s, np.maximum(np.maximum(np.abs(e - .0085) - .0035, np.abs(an - .55) - .05), np.maximum(.30 - y, y - 1.02))); r = np.maximum(np.abs(e - .006) - .011, np.abs(y - 1.018) - .016); add(smin(s, r, .008), BOTTOM)
        elif k == 'nada': pass
        if k in ('calcoes', 'pano', 'nada'): add(np.maximum(w, y - (1.0 if k == 'nada' else .95)), SKIN)
        if self.belt and k in ('jeans', 'calcas', 'carga', 'fino', 'calcoes') and self.hem > 1.0 - .02 * 0 + 0 or self.belt == 2:
            e = (np.hypot(x / (.168 + f_ * .9), z / (.118 + f_)) - 1) * .14; add(np.maximum(np.abs(e) - .0050, np.abs(y - 1.018) - .019), STRAP); add(box(P, (0, 1.018, .124 + f_), (.024, .019, .005), .003), METAL)
        # ---- feet
        s = self.shoe
        if s == 'bota':
            b = cap(M, (.125, .235, -.018), (.125, .09, -.022), .051, .049); b = smin(b, ell(M, (.127, .058, -.030), (.043, .055, .052)), .03); b = smin(b, ell(M, (.134, .046, .083), (.048, .044, .090)), .035); b = smax(b, .02 - y, .006); b = smax(b, y - .265, .006); b -= .0032 * ((np.abs(mx - .128) < .021) & (z > .0) & (y > .07)) * (np.abs(((y - z * .5) / .019) % 1 - .5) < .2); add(b + .0008 * noise(P * 90), SHOE)
        elif s in ('fino', 'tenis'):
            b = ell(M, (.127, .058, -.034), (.038, .052, .050)); b = smin(b, ell(M, (.133, .040, .074), (.043, .037 if s == 'fino' else .043, .098)), .035); b = smax(b, .018 - y, .005); b -= .0024 * ((np.abs(mx - .130) < .017) & (z > .03) & (z < .10) & (np.abs((z / .016) % 1 - .5) < .22)); add(b, SHOE)
        elif s == 'salto':
            q = M.copy(); foot = smin(cap(q, (.125, .11, -.028), (.128, .080, -.020), .034, .030), smin(cap(q, (.128, .078, -.018), (.133, .030, .085), .027, .021), ell(q, (.134, .022, .105), (.034, .018, .040)), .02), .02); add(foot, SKIN); sh = np.maximum(foot - .004, np.maximum(y - .040 - .30 * np.maximum(.02 - z, 0), -9 + 0 * x)); sh = np.maximum(sh, -np.maximum(foot, .026 - y)); add(np.minimum(sh, cap(q, (.127, .060, -.045), (.127, .004, -.048), .012, .0055)), SHOE); add(np.maximum(np.maximum(np.abs(foot - .003) - .0025, np.abs(z - .072) - .012), -9 + 0 * x), SHOE)
        else:  # bare feet in flip-flops
            foot = smin(cap(M, (.125, .11, -.026), (.127, .055, -.030), .034, .034), smin(ell(M, (.127, .040, -.035), (.032, .030, .040)), ell(M, (.133, .034, .060), (.042, .024, .088)), .03), .03); foot = smax(foot, .017 - y, .004)
            for i in range(5): foot = smin(foot, ell(M, (.109 + i * .0135, .026, .138 - .0065 * i - .010 * (i == 0) * 0), (.0085 if i else .0120, .0095, .018)), .005)
            add(foot, SKIN); add(np.maximum((np.hypot((mx - .132) / .048, np.abs((z - .042) / .135) ** 1.3) - 1) * .045, np.abs(y - .009) - .009), SOLE); add(np.minimum(cap(M, (.120, .036, .112), (.092, .052, .040), .0055), cap(M, (.120, .036, .112), (.172, .046, .040), .0055)), SHOE)
        if s in ('bota', 'fino', 'tenis'): c2 = np.abs((z - .032) / .144); w2 = (.046 if s == 'bota' else .043) + .007 * sm(-.02, .08, z) - .006 * sm(.0, -.08, z); so = (np.hypot((mx - .131) / w2, c2 ** 1.6) - 1) * .044; h = .016 if s != 'fino' else .011; so = smax(so, np.abs(y - h) - h, .004); add(np.maximum(so, -(np.abs((z / .02) % 1 - .5) * .02 - .003 + np.maximum(y - .008, 0))) if s == 'bota' else so, SOLE)

    # ------------------------------------------------------------ paint
    def paint(self, P, n, part, ao):
        C = np.zeros((17, 3), F); R = np.zeros(17, F)
        for k, c in self.COL.items(): C[k] = c; R[k] = self.ROUGH[k]
        x, y, z = P.T; mx = np.abs(x); M = np.stack([mx, y, z], 1); col = C[part].copy(); rough = R[part].copy(); f = fbm(P * 9, 4); g = fbm(P * 55 + 5, 3); cl = np.isin(part, CLOTHS); mask = np.zeros(len(P), F)
        if self.camo is not None:
            k = np.isin(part, [TOP, BOTTOM] + ([HAT] if self.hat == 'bone' else [])); q = P[k] * v(1, 1.35, 1); a, b, c = fbm(q * 11 + 3, 3), fbm(q * 13 + 31, 3), fbm(q * 16 + 71, 3); A = np.array(self.camo, F); w = np.broadcast_to(A[0], (k.sum(), 3)).copy(); w[a > .06] = A[1]; w[b > .13] = A[2]; w[c > .20] = A[3]; col[k] = w
        if self.print_:
            kind, *cs = self.print_; where, cs = (BOTTOM, cs) if self.bottom == 'pano' and kind != 'camisa' else (TOP, cs); k = part == where; q = P[k]; a = np.arctan2(q[:, 0], q[:, 2]) * .17 if where == BOTTOM or self.top == 'vestido' else np.where(np.abs(n[k][:, 0]) > .72, q[:, 2] + .3, q[:, 0]); b = q[:, 1]
            if kind == 'samakaka':  # triangles and diamonds in red, yellow, black and white, as in the cloth of the south
                u, w = (a / .046) % 1 - .5, (b / .060) % 1 - .5; d = np.abs(u) + np.abs(w); i = (np.floor(a / .046) + np.floor(b / .060)).astype(int) % 2; c = np.where((d < .16)[:, None], cs[3], np.where((d < .30)[:, None], cs[0], np.where((d < .40)[:, None], cs[2], np.where((w > 0)[:, None], np.where((i == 0)[:, None], cs[1], cs[0]), np.where((i == 0)[:, None], cs[2], cs[1])))))
            elif kind == 'circulos': u, w = (a / .075) % 1 - .5, ((b + .0375 * (np.floor(a / .075) % 2)) / .075) % 1 - .5; d = np.hypot(u, w); r = np.floor(d * 14).astype(int); c = np.where((d > .43)[:, None], cs[0], np.where((r % 2 == 0)[:, None], cs[1], cs[2]))
            else: u = noise(np.stack([a * 26, b * 26, 0 * a], 1)); w = noise(np.stack([a * 40, b * 14, 0 * a + 9], 1)); c = np.where((u > .22)[:, None], cs[1], np.where((np.abs(w) < .10)[:, None], cs[2], cs[0]))
            col[k] = c
        jean = (part == BOTTOM) & (self.bottom == 'jeans'); col[jean] *= (1 + .55 * np.clip(gate(M[jean], v(.115, .66, .08), .16) + .8 * gate(M[jean], KN + v(0, 0, .05), .08), 0, 1) + .22 * np.sin((x[jean] + y[jean] * .3) * 1900) * .5)[:, None]
        # faded where it stands out, darker in the folds, sweat and dust
        wear = np.clip(ao - .70, 0, 1) * 1.4; col *= np.where(cl, (.70 + wear) * (1 + .10 * f + .10 * g), 1)[:, None]
        s = part == SKIN
        if s.any():
            p, q = M[s], col[s]; pp = P[s]; q *= (1 + .10 * f[s] + .09 * g[s])[:, None]; face = p[:, 1] > 1.56
            warm = .30 * gate(p, v(.042, 1.668, .078), .024) + .35 * gate(p, v(0, 1.661, .110), .016) + .30 * gate(p, v(.080, 1.688, -.01), .024) + .25 * np.clip(1 - np.linalg.norm(p - WR - FORE * .11, axis=1) / .05, 0, 1); q *= 1 + warm[:, None] * v(.22, .02, -.06)
            dark = .30 * gate(p, v(.031, 1.692, .085), .017) + .16 * gate(p, v(0, 1.632, .095), .030); q *= (1 - dark)[:, None]
            lip = (np.hypot(p[:, 0] / .0258, (p[:, 1] - 1.6318) / (.0098 * self.lips + .0016)) < 1 + .10 * noise(pp * 90)) & (p[:, 2] > .078); q[lip] = q[lip] * v(1.10, .82, .84) + v(.006, .001, .002) + (v(.070, .006, .009) if self.fem else 0)
            if not self.fem and not self.beard: st = sm(1.662, 1.640, p[:, 1]) * sm(1.565, 1.595, p[:, 1]) * sm(-.005, .025, p[:, 2]) * (~lip) * np.clip(.45 + 1.1 * noise(pp * 420), 0, 1); q *= (1 - .32 * st)[:, None]
            w = .0032 if not self.fem else .0021; br = np.abs(p[:, 1] - (1.7195 if not self.fem else 1.7215) - .05 * (p[:, 0] - .010) + 5.5 * (p[:, 0] - .027) ** 2) < w + .0011 * noise(pp * v(500, 60, 200)); br &= (p[:, 0] > .0095) & (p[:, 0] < .0490) & (p[:, 2] > .045); q[br] = self.hairc * .5 + q[br] * .10
            ed = np.abs(np.hypot((p[:, 0] - .0312) / .0132, (p[:, 1] - 1.6945) / (.0052 if not self.fem else .0062)) - 1) < (.12 if not self.fem else .24); ed &= (p[:, 2] > .066) & (p[:, 1] > 1.6925); q[ed] *= .28
            # palms and soles are lighter
            hand_ = np.linalg.norm(p - WR - FORE * .07, axis=1) < .13; pal = np.clip(-(np.stack([np.sign(pp[:, 0]) * n[s][:, 0], n[s][:, 1], n[s][:, 2]], 1) @ (np.asarray(HANDM)[:, 2])) * 1.4, 0, 1) * hand_; q = q + (np.minimum(self.skin * 2.3 + v(.05, .03, .02), .6) - q) * (.62 * pal)[:, None]; nails = 0
            q *= (.44 + .60 * np.clip(ao[s] * 1.2, 0, 1))[:, None]; col[s] = q; rough[s] = np.clip(.57 + .10 * g[s] - .08 * gate(p, v(0, 1.735, .085), .045) - .07 * gate(p, v(0, 1.665, .11), .02) + .08 * (~face) - .12 * lip + .2 * br, .2, 1)
            dots = np.clip(.62 + .9 * noise(pp * 520) + .5 * noise(pp * 260), 0, 1); q = col[s]
            if self.hair in ('careca', 'rapado'): hl = 1.7720 - .040 * sm(.066, .028, p[:, 2]) - .010 * sm(.028, .055, p[:, 0]) - .082 * sm(-.020, -.082, p[:, 2]) - .042 * sm(.058, .070, p[:, 0]) * sm(.040, .015, p[:, 2]); k = sm(-.003, .009, p[:, 1] - hl) * sm(-.095, -.030, -np.abs(p[:, 2] + .015)) ** 0 * (np.linalg.norm((p - v(.0745, 1.688, -.012)) / v(.012, .031, .020), axis=1) > 1); k *= sm(1.60, 1.63, p[:, 1]) * (.32 if self.hair == 'careca' else .90); q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .8)[:, None]; rough[s] += .22 * k
            if self.beard: b = -self.cheek(p[:, 0], p[:, 1]); k = sm(-.002, .010, b) * sm(1.572, 1.592, p[:, 1]) * sm(-.012, .012, p[:, 2]) * (~lip) * (np.hypot(p[:, 0] / .0285, (p[:, 1] - 1.6315) / .0118) > 1) * min(1., .55 + .5 * self.beard); q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .8)[:, None]; rough[s] += .2 * k
            col[s] = q
        h = part == HAIR; col[h] *= (.55 + .95 * np.clip(noise(P[h] * 260) * .8 + .5, 0, 1.3) * (.5 + .6 * ao[h]))[:, None]
        e = part == EYE
        if e.any(): q = (M[e] - v(.0310, 1.6950, .0742)) / .0123; r = np.hypot(q[:, 0] + .02, q[:, 1] + .03); sh = np.clip(1 - 1.5 * np.maximum(q[:, 1] + .02, 0), .25, 1); col[e] = np.where((r < .22)[:, None], .002, np.where((r < .55)[:, None], v(.040, .020, .010) * (.6 + 1.2 * r[:, None]), v(.36, .31, .27) * (1 - .55 * np.clip(r - .55, 0, 1))[:, None])) * sh[:, None]
        if self.badge: b = part == BAND; k = ((x[b] - .044) / .0136).astype(int) % 5; col[b] = np.array([(.30, .02, .02), (.03, .06, .22), (.36, .26, .05), (.05, .16, .06), (.40, .40, .38)], F)[k]
        if self.hat == 'palha': k = part == HAT; col[k] *= (.80 + .25 * np.sin(np.arctan2(x[k], z[k]) * 90 + np.hypot(x[k], z[k]) * 400))[:, None]
        dust = np.clip((.50 if self.shoe in ('bota', 'chinelo') else .12) * sm(.42, .0, y) + (.10 if self.shoe == 'bota' else 0) * gate(M, KN + v(0, 0, .06), .10), 0, 1) * np.clip(.6 + 1.2 * f, 0, 1) * (part != EYE); col += (v(.17, .095, .055) - col) * dust[:, None]; rough = rough + (.92 - rough) * dust
        hard = np.isin(part, [PLASTIC, HAT]) & (self.hat == 'capacete'); sc = hard & (fbm(P * v(60, 190, 60) + 3, 3) > .36); col[sc] = col[sc] * .5 + .03
        return np.clip(col, 0, 1), np.clip(rough + .05 * g, .05, 1), mask

    def weights(self, P):
        part = np.concatenate([self.sdf(c)[1] for c in np.array_split(P, 8)]); x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); mx = M[:, 0]; W = np.zeros((len(P), len(ORDER)), F); ix = {b: i for i, b in enumerate(ORDER)}
        s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y); stiff = np.isin(part, [OVER, STRAP, PLASTIC]) & (y > 1.10) & self.rig if self.rig else np.zeros(len(P), bool); s1 = np.where(stiff, 1, s1); s2 = np.where(stiff, 1, s2)
        nk, hd = sm(1.485, 1.565, y), sm(1.555, 1.625, y); hair = part == HAIR; top = (np.isin(part, [EYE, GLASS, HAT]) | (hair & (y > 1.62)) | ((part == SKIN) & (y > 1.63) & (mx < .12)) | (np.isin(part, [METAL, STRAP, PLASTIC]) & (y > 1.64) & (mx < .13))); nk = np.where(top, 1, nk); hd = np.where(top, 1, hd); hd = np.where(hair & ~top, sm(1.42, 1.60, y), hd); nk = np.where(hair & ~top, sm(1.30, 1.50, y), nk)
        low = np.isin(part, [TOP, UNDER, OVER, TIE, BAND, METAL, STRAP, LINING]) & ~top; nk = np.where((mx > .10) & ~hair | low, 0, nk); hd = np.where((mx > .12) & ~hair | low, 0, hd)
        t = (M - SH) @ ARM; perp = np.linalg.norm(M - SH - t[:, None] * ARM, axis=1); am = sm(-.045, .055, t) * sm(.18, .11, perp); am = np.where(t > .16, sm(.17, .12, perp), am) * (mx > .13); fl = (self.top == 'vestido') & (part == TOP) & (y < 1.0) | (self.bottom == 'pano') & (part == BOTTOM) | (part == OVER) & bool(self.apron) & (y < 1.0) | (part == TOP) & (y < 1.0) & (mx < .33); am = np.where((y < .85) | fl | np.isin(part, [BOTTOM, SHOE, SOLE, HAT, HAIR, EYE, GLASS]) | (stiff), 0, am); am = np.where(np.isin(part, [METAL, STRAP, PLASTIC, OVER, BAND, TIE, LINING]) & (mx < .22), 0, am)
        e = sm(-.045, .045, ((M - EL) @ norm(ARM + FORE))); w = sm(-.022, .012, (M - WR) @ FORE); lg = sm(.985, .845, y); free = fl & ((self.bottom == 'pano') | (self.top == 'vestido') | (part == OVER)); lg = np.where(free, .78 * sm(1.0, .60, y), lg); lg = np.where(fl & ~free, .45 * sm(1.0, .80, y), lg); lg = np.where(np.isin(part, [PLASTIC, METAL, STRAP]) & (y > .8), .15 * sm(1.0, .8, y), lg); lg *= 1 - am; body = (1 - am) * (1 - lg)
        kn = np.where(free, .30 * sm(KN[1] + .20, KN[1] - .10, y), sm(KN[1] + .06, KN[1] - .06, y)); ft = np.where(free, 0, sm(.15, .09, y)); wide = np.where(free, .13, .025)
        W[:, ix['hips']] = body * (1 - s1); W[:, ix['spine']] = body * s1 * (1 - s2); W[:, ix['chest']] = body * s1 * s2 * (1 - nk); W[:, ix['neck']] = body * s2 * nk * (1 - hd); W[:, ix['head']] = body * s2 * nk * hd; k = np.clip((x / wide + 1) / 2, 0, 1); k = k * k * (3 - 2 * k)
        for s, sd in (('L', k), ('R', 1 - k)):
            W[:, ix['arm' + s]] = am * sd * (1 - e); W[:, ix['fore' + s]] = am * sd * e * (1 - w); W[:, ix['hand' + s]] = am * sd * e * w; W[:, ix['leg' + s]] = lg * sd * (1 - kn); W[:, ix['shin' + s]] = lg * sd * kn * (1 - ft); W[:, ix['foot' + s]] = lg * sd * kn * ft
        J = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, J, 1); return J, w4 / np.maximum(w4.sum(1, keepdims=True), 1e-6)

MATO = [(.085, .080, .050), (.045, .058, .026), (.080, .050, .028), (.014, .014, .012)]
AREIA = [(.17, .135, .085), (.10, .085, .050), (.075, .050, .032), (.030, .026, .020)]
CAST = dict(
    # Cabinda
    guarda1=dict(top='farda', topc=(.08, .08, .05), camo=MATO, bottom='carga', bottomc=(.08, .08, .05), hat='boina', hatc=(.10, .010, .012), rig=True, vest=None, vestc=(.045, .048, .030), grip=True, hem=1.0, belt=2, sleevesup=True, skin=(.090, .043, .024), hair='rapado'),
    guarda2=dict(top='farda', topc=(.08, .08, .05), camo=MATO, bottom='carga', bottomc=(.08, .08, .05), hat='bone', rig=True, vestc=(.050, .048, .034), grip=True, hem=1.0, belt=2, skin=(.130, .068, .040), beard=.5, nose=1.08, jaw=1.05),
    operario=dict(top='tee', topc=(.30, .28, .24), bottom='jeans', shoe='bota', hat='capacete', hatc=(.52, .33, .02), vest='refletor', vestc=(.62, .17, .01), skin=(.080, .038, .021), moustache=1),
    operario2=dict(top='regata', topc=(.40, .39, .36), bottom='calcas', bottomc=(.090, .080, .060), shoe='chinelo', hair='curto', skin=(.115, .058, .033), nose=1.1, jaw=.96),
    cozinheira=dict(sex='f', top='tee', topc=(.36, .05, .04), bottom='pano', bottomc=(.30, .06, .03), print_=('samakaka', (.42, .025, .015), (.55, .34, .02), (.012, .012, .012), (.60, .58, .52)), shoe='chinelo', hat='lenco', hatc=(.50, .27, .02), apron=(.44, .42, .37), skin=(.105, .050, .028), lips=1.15, hair=None),
    baltazar=dict(top='camisa', topc=(.36, .33, .26), bottom='calcas', bottomc=(.13, .10, .065), shoe='bota', shoec=(.09, .045, .022), hat='palha', hatc=(.42, .30, .15), vest='cacador', vestc=(.115, .100, .058), fat=.026, beard=1.1, hairc=(.055, .052, .050), age=1, chain=True, watch=True, skin=(.100, .049, .028), nose=1.15, lips=1.1, jaw=1.1, sleeve=.22, hem=.90),
    # Luanda
    seguranca=dict(top='polo', topc=(.012, .012, .013), bottom='calcas', bottomc=(.014, .014, .016), shoe='bota', shoec=(.012, .011, .010), hair='rapado', fat=.012, radio=True, earpiece=True, hem=1.0, belt=2, skin=(.070, .033, .018), jaw=1.12, nose=1.1, sleeve=.15),
    empregado=dict(top='manga', topc=(.56, .55, .52), bottom='fino', bottomc=(.013, .013, .015), shoe='fino', shoec=(.010, .009, .008), vest='colete', vestc=(.013, .013, .015), hair='curto', skin=(.120, .062, .036), hem=1.0),
    convidado=dict(top='camisa', topc=(.10, .22, .30), print_=('camisa', (.045, .12, .20), (.52, .30, .03), (.50, .47, .40)), bottom='fino', bottomc=(.36, .32, .25), shoe='tenis', shoec=(.50, .49, .46), hair='rapado', beard=.35, watch=True, skin=(.085, .041, .023)),
    convidada=dict(sex='f', top='vestido', topc=(.42, .035, .045), bottom='nada', shoe='salto', shoec=(.35, .24, .09), hair='trancas', chain=True, hem=.56, skin=(.125, .064, .037), lips=1.2, nose=.92),
    convidada2=dict(sex='f', top='vestido', topc=(.50, .32, .04), print_=('circulos', (.50, .30, .03), (.03, .10, .16), (.55, .52, .45)), bottom='nada', shoe='salto', shoec=(.02, .02, .02), hair='afro', hem=.50, skin=(.080, .038, .021), lips=1.15),
    dario=dict(top='fato', topc=(.58, .55, .48), under=(.020, .018, .020), bottom='fino', bottomc=(.56, .53, .46), shoe='fino', shoec=(.12, .055, .025), hair='rapado', beard=.45, chain=True, watch=True, glasses=False, skin=(.110, .055, .031), jaw=.98),
    # Benguela and Huíla
    duarte=dict(top='camisa', topc=(.34, .40, .46), bottom='calcas', bottomc=(.050, .048, .046), shoe='fino', hair='careca', hairc=(.10, .10, .10), beard=.8, moustache=1, glasses=True, fat=.020, age=1, tie=None, sleeve=.21, skin=(.092, .045, .026), hem=1.0, belt=2),
    estivador=dict(top='tee', topc=(.045, .085, .15), bottom='calcas', bottomc=(.060, .062, .068), shoe='bota', hat='capacete', hatc=(.60, .58, .52), vest='refletor', vestc=(.50, .46, .02), skin=(.095, .046, .026), beard=.4, nose=1.06),
    estivador2=dict(top='regata', topc=(.36, .10, .035), bottom='jeans', shoe='bota', hair='rapado', skin=(.075, .036, .020), jaw=1.06, lips=1.1),
    portuario=dict(top='camisa', topc=(.17, .27, .40), bottom='calcas', bottomc=(.016, .021, .040), shoe='bota', shoec=(.012, .011, .010), hat='bone', hatc=(.014, .020, .042), radio=True, hem=1.0, belt=2, skin=(.105, .052, .030), sleeve=.19, jaw=1.05, fat=.006),
    marinheiro=dict(top='tee', topc=(.52, .51, .47), bottom='calcas', bottomc=(.030, .050, .095), shoe='tenis', shoec=(.045, .045, .05), hair='curto', beard=.7, skin=(.135, .072, .043), nose=.98),
    conferente=dict(sex='f', top='tee', topc=(.50, .49, .45), bottom='jeans', shoe='tenis', shoec=(.40, .06, .05), vest='refletor', vestc=(.62, .17, .01), hair='trancas', skin=(.110, .055, .032), lips=1.12),
    jardineiro=dict(top='manga', topc=(.20, .23, .16), bottom='calcas', bottomc=(.085, .070, .048), shoe='bota', hat='palha', hatc=(.40, .29, .15), hairc=(.09, .088, .085), moustache=1, age=1, skin=(.083, .040, .023)),
    empregada=dict(sex='f', top='tee', topc=(.10, .17, .26), bottom='pano', bottomc=(.10, .17, .26), shoe='chinelo', hat='lenco', hatc=(.55, .53, .48), apron=(.58, .57, .53), skin=(.098, .047, .027), lips=1.1, hair=None),
    general=dict(top='farda', topc=(.50, .48, .43), bottom='fino', bottomc=(.48, .46, .41), shoe='fino', shoec=(.010, .009, .008), hat='boina', hatc=(.11, .010, .014), badge=True, moustache=1, hairc=(.16, .155, .15), age=1, fat=.016, hem=1.0, belt=2, skin=(.088, .042, .024), nose=1.12, jaw=1.08),
    varela=dict(top='fato', topc=(.016, .019, .032), under=(.55, .54, .52), tie=(.17, .015, .020), bottom='fino', bottomc=(.016, .019, .032), shoe='fino', shoec=(.010, .009, .008), hair='curto', glasses=True, skin=(.150, .083, .050), nose=.95),
)

# whoever the player looks at for long
STARS = ('dario', 'baltazar', 'duarte', 'general', 'varela')

class Bracos(Folk):
    """What the player sees of himself: rolled sleeves, bare forearms, a watch, hands around the gun."""
    def sdf(self, P):
        x = P[:, 0]; M = P.copy(); M[:, 0] = np.abs(x); a = self.limbs(P, M); a = smax(a, .02 - (M - SH) @ ARM, .01); d = cap(M, SH, EL, .064, .054); fl = (M - EL) @ FORE; al = (M - SH) @ ARM; d = smin(d, cap(M, EL, EL + FORE * .06, .054, .052), .02); d = d + folds(P, v(.25, .95, .05), .0026 + .0050 * gate(M, EL, .09), 13) * (np.abs(d) < .05); d = smax(smax(d, fl - .050, .005), .03 - al, .01); q = np.linalg.norm(M - EL - fl[:, None] * FORE, axis=1); d = smin(d, np.maximum(np.abs(q - .0545) - .0060, np.abs(fl - .032) - .021), .004); d = np.maximum(d, -(a - .003))
        g = np.full(len(P), 9., F); near = np.linalg.norm(M - WR, axis=1) < .24
        for right in (True, False):
            m = near & ((x < 0) == right)
            if m.any(): g[m] = palm((M[m] - WR) @ HANDM, 1 if right else 2)
        q = (M - WR) @ HANDM; r = np.linalg.norm(q[:, 1:], axis=1); wt = np.where(x > 0, np.minimum(cyl(q, (-.040, 0, .020), (-.040, 0, .0345), .0200, .002), np.maximum(np.abs(np.abs(np.hypot(q[:, 0] + .040, q[:, 1]) - .0185) - .0012) - .0010, np.abs(q[:, 2] - .0350) - .0015)), 9); st = np.where(x > 0, np.maximum(np.abs(r - .0268) - .0024, np.abs(q[:, 0] + .040) - .0100), 9); br = np.where(x < 0, np.maximum(np.abs(r - .0265 - .0010 * np.sin(np.arctan2(q[:, 1], q[:, 2]) * 24)) - .0024, np.abs(q[:, 0] + .030) - .0045), 9)
        d_ = np.stack([smin(a, g, .012), d, wt, st, br]).astype(F); i = d_.argmin(0); return d_[i, np.arange(len(P))], np.array([SKIN, TOP, METAL, STRAP, HAT])[i]
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == HAT; a = np.arctan2(((P[k] - 0) @ np.asarray(HANDM))[:, 1], ((P[k]) @ np.asarray(HANDM))[:, 2]); q = (np.stack([np.abs(P[k, 0]), P[k, 1], P[k, 2]], 1) - WR) @ HANDM; a = np.floor((np.arctan2(q[:, 1], q[:, 2]) / (2 * np.pi) + .5) * 24).astype(int) % 3; c[k] = np.array([(.42, .02, .015), (.012, .012, .012), (.55, .36, .03)], F)[a]; m[:] = (part == TOP) * 1.; return c, r, m

if __name__ == '__main__':
    kind, out = sys.argv[1:3]; q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
    for k in STARS: CAST[k]['mag'] = 2.
    if kind.startswith('cabeca:'): o = Folk(**CAST[kind[7:]]); build(o, (-.24, 1.40, -.24), (.24, 1.90, .24), .0026 * q, 16000, 1024, out)
    elif kind.startswith('corpo:'): build(Folk(**CAST[kind[6:]]), (-.75, -.01, -.27), (.75, 1.90, .27), .0034 * q, 25000, 1024, out)
    elif kind == 'bracos': build(Bracos(top='farda', topc=(.115, .125, .105), skin=(.100, .049, .028), watch=True), (-.75, .85, -.14), (.75, 1.52, .18), .0026 * q, 14000, int(2048 / q), out, BONES)
    else: o = Folk(**CAST[kind]); build(o, (-.75, -.01, -.27), (.75, 1.90, .27), .0034 * q, 32000 if kind in STARS else 26000, int((1536 if kind in STARS else 1024) / max(1, q * .75)), out, BONES)
