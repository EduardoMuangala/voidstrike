"""The people of the story: workers, guards, guests and those the contracts are about.
`python folk.py <name> <out.glb> [quality]` (quality 1 is final, 2 is a quick look; `cabeca:<name>` sculpts only the head,
`corpo:<name>` leaves out the skeleton).

Everybody shares the skeleton of people.py. Looks come from a handful of choices, see CAST at the end."""
import sys
from sdfkit import *
from scipy.interpolate import PchipInterpolator
from people import SH, EL, WR, HIP, KN, AN, ARM, FORE, BONES, ORDER, HANDM, gate, folds, finger, mir
import mao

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

# ---- the outline of a head by height, from under the chin to where the skull takes over (metres; see Folk.loft)
def table(y, *cols, lo=1.560, hi=1.800, n=900):
    """Outlines of the head by height, ready to be looked up."""
    Y = np.linspace(lo, hi, n); return Y, [PchipInterpolator(y, c, extrapolate=True)(Y).astype(F) for c in cols]
HY = [1.584, 1.592, 1.600, 1.608, 1.616, 1.624, 1.634, 1.645, 1.656, 1.670, 1.684, 1.698, 1.710, 1.722, 1.735, 1.750, 1.765, 1.782]
#      under the chin ....  chin ......... lip fold  mouth ............. nose base .... cheekbone . eyes .. brow ........ forehead ............
ZF = [.0480, .0665, .0775, .0826, .0834, .0828, .0872, .0904, .0884, .0822, .0790, .0790, .0822, .0866, .0880, .0862, .0800, .0660]
XS = [.0100, .0235, .0330, .0405, .0462, .0508, .0552, .0588, .0618, .0650, .0671, .0682, .0689, .0697, .0706, .0714, .0700, .0620]
ZC = [.0340, .0270, .0215, .0165, .0120, .0080, .0040, .0010, -.001, -.002, -.003, -.005, -.007, -.010, -.012, -.014, -.014, -.013]
ZB = [.0180, .0040, -.004, -.010, -.014, -.018, -.028, -.046, -.064, -.080, -.090, -.097, -.101, -.104, -.105, -.103, -.097, -.080]
PF = [1.90, 1.85, 1.80, 1.80, 1.82, 1.86, 1.92, 1.98, 2.02, 2.08, 2.16, 2.26, 2.36, 2.46, 2.52, 2.50, 2.40, 2.30]
# where the hair begins, by the angle round the head: forehead, temple, sideburn, over the ear, nape
HA = np.radians([0, 22, 36, 46, 54, 61, 67, 73, 80, 96, 110, 122, 138, 160, 180]); HH = [1.7735, 1.7738, 1.7710, 1.7620, 1.7470, 1.7300, 1.7080, 1.6920, 1.7180, 1.7270, 1.7120, 1.6850, 1.6560, 1.6420, 1.6400]
_ha = np.linspace(0, np.pi, 400); _hh = PchipInterpolator(HA, HH)(_ha)
g1 = lambda x, c, w: np.exp(-((x - c) / w) ** 2)

class Folk:
    def __init__(self, skin=(.105, .052, .029), sex='m', fat=0., age=0., top='tee', topc=(.35, .33, .30), under=(.42, .41, .39), bottom='jeans', bottomc=(.045, .060, .095), shoe='bota', shoec=(.050, .032, .020), hair='curto', hairc=(.010, .009, .008), beard=0, moustache=0, hat=None, hatc=(.05, .06, .03), vest=None, vestc=(.60, .20, .02), apron=None, tie=None, glasses=False, chain=False, radio=False, earpiece=False, rig=False, camo=None, print_=None, hem=.92, sleeve=.17, grip=False, nose=1., lips=1., jaw=1., rough=.92, belt=True, watch=False, sleevesup=False, badge=False, mag=2., open_=1., eye=1., slant=0., brow=0., thick=1., bone=1., bridge=0., mouth=1., smile=0., chin=1., face=1., frown=0., fade=True, tuft=.0075, iris=(.040, .018, .008), long=1.50):
        self.__dict__.update({k: v_ for k, v_ in locals().items() if k != 'self'}); self.fem = sex == 'f'
        self.skin = np.array(skin, F); self.hairc = np.array(hairc, F); self.pale = float(np.clip((self.skin[0] - .16) / .34, 0, 1))  # 0 for dark skin, 1 for fair
        # how open, wide and slanted the eyes are; brows, cheekbones, bridge of the nose; how the mouth is held; width of the face
        f = self.fem
        y = np.array(HY); zf, xs, zc, zb = (np.array(a) for a in (ZF, XS, ZC, ZB)); low = sm(1.690, 1.600, y); fat = self.fat / .026
        xs = xs * (1 + (.955 * self.face - 1) * (.4 + .6 * low)) * (1 - .055 * sm(1.660, 1.605, y)) if f else xs * (1 + (self.face - 1) * (.4 + .6 * low)); xs = xs * (1 + (self.jaw * (.93 if f else 1.) - 1) * low * (y > 1.60)); xs = xs + .0075 * fat * g1(y, 1.640, .030) + .004 * fat * low
        zf = zf - (.0022 if f else 0) * g1(y, 1.722, .013) + (.0012 if f else 0) * g1(y, 1.755, .02) - (.0024 if f else 0) * g1(y, 1.608, .012) + .0030 * (self.chin - 1) * g1(y, 1.606, .010) * 3
        self.T = table(y, zf, xs, zc, zb, np.array(PF) + (0.05 if f else 0) + .25 * fat * low)
        self.COL = {SKIN: skin, HAIR: hairc, EYE: (.40, .36, .33), TOP: topc, UNDER: under, BOTTOM: bottomc, SHOE: shoec, SOLE: (.020, .018, .016), OVER: vestc if vest or rig else apron or (.3, .3, .3), STRAP: (.030, .024, .018), METAL: (.42, .30, .12), PLASTIC: (.014, .014, .015), HAT: hatc, BAND: (.62, .62, .58), TIE: tie or (.2, .02, .02), GLASS: (.010, .011, .013), LINING: (.02, .02, .02)}
        self.ROUGH = {SKIN: .58, HAIR: .86, EYE: .10, TOP: rough, UNDER: .90, BOTTOM: .93, SHOE: .55 if shoe != 'fino' else .28, SOLE: .85, OVER: .85, STRAP: .60, METAL: .32, PLASTIC: .45, HAT: .9 if hat not in ('capacete',) else .38, BAND: .35, TIE: .7, GLASS: .07, LINING: .9}

    settle = 1; layer = None
    # the head and collar are sculpted larger than life: `mag` times
    _y = np.linspace(-.2, 2.1, 4601)
    @property
    def _Y(self): k = 1 + (self.mag - 1) * sm(1.40, 1.52, self._y); return np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) / 2 * np.diff(self._y))]) - .2
    def stretch(self, P): return (1 + (self.mag - 1) * sm(1.40, 1.52, P[:, 1])).astype(F)
    def warp(self, P): k = self.stretch(P); return np.stack([P[:, 0] * k, np.interp(P[:, 1], self._y, self._Y), P[:, 2] * k], 1)
    def unwarp(self, Q): y = np.interp(Q[:, 1], self._Y, self._y); k = 1 + (self.mag - 1) * sm(1.40, 1.52, y); return np.stack([Q[:, 0] / k, y, Q[:, 2] / k], 1)
    def room(self, lo, hi): t = self.mag if lo[1] > 1.3 else 1; y = np.interp([lo[1], hi[1]], self._y, self._Y); e = .23 * self.mag; return v(lo[0] * t, y[0], -e), v(hi[0] * t, y[1], e)
    def extra(self):
        """What is too thin or too fine to be sculpted: glasses (two lenses, their rims, the bridge and the arms), and the eyes, which come last."""
        return (self.spectacles() if self.glasses else []) + self.balls()
    def balls(self):
        """Two caps that follow the sculpted eyes, seen from their middle."""
        if self.headless: self._ne = 0; return []
        c, _ = self.eyes(); th = np.radians([0, 8, 16, 24, 33, 43, 54, 66, 78]); k = 20; D = [np.array([0, 0, 1.])]
        for t in th[1:]: a = np.linspace(0, 2 * np.pi, k, endpoint=False); D += list(np.stack([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.full(k, np.cos(t))], 1))
        D = np.array(D, F); r = np.full(len(D), .0100, F)
        for _ in range(24): r = r - self.globe((c + D * r[:, None]).astype(F)) * .9
        V = c + D * r[:, None]; T = [(0, 1 + i, 1 + (i + 1) % k) for i in range(k)]
        for q in range(len(th) - 2): a, b = 1 + q * k, 1 + (q + 1) * k; T += [t for i in range(k) for t in ((a + i, b + i, b + (i + 1) % k), (a + i, b + (i + 1) % k, a + (i + 1) % k))]
        T = np.array(T); self._ne = 2 * len(V); return [(V, T), (V * v(-1, 1, 1), T[:, ::-1])]
    headless = False
    def spectacles(self):
        out = []; zl = lambda x: .0995 - 6.0 * x * x
        for s in (-1, 1):
            a = np.linspace(0, 2 * np.pi, 33)[:-1]; c, w = np.cos(a), np.sin(a); X = s * (.0325 + .0215 * np.sign(c) * np.abs(c) ** .55); Y = 1.6990 + .0148 * np.sign(w) * np.abs(w) ** .62 - .0012 * (w < 0) * np.abs(c); ring = np.stack([X, Y, zl(X)], 1); out.append(pipe(ring, .00125, 6, True))
            for e in (-.0006, .0006):
                n = len(ring); R = [ring * [1, 1, 1] + [0, 0, e]]; mid = np.array([s * .0325, 1.6990, 0]); inn = mid + (ring - mid) * [.5, .5, 1]; inn[:, 2] = zl(inn[:, 0]) + e; V = np.concatenate([R[0], inn, [[s * .0325, 1.6990, zl(.0325) + e]]]); T = []
                for i in range(n): j = (i + 1) % n; T += [(i, j, n + j), (i, n + j, n + i), (n + i, n + j, 2 * n)]
                T = np.array(T); T = T if (s > 0) == (e > 0) else T[:, ::-1]; out.append((V, T))
            out.append(pipe([(s * .0538, 1.7035, .0823), (s * .0640, 1.7040, .0660), (s * .0725, 1.7045, .0330), (s * .0755, 1.7045, .0020), (s * .0760, 1.7005, -.0130), (s * .0750, 1.6895, -.0230)], .00135, 6))
        t = np.linspace(-1, 1, 7); out.append(pipe(np.stack([t * .0112, 1.7030 + .0022 * (1 - t * t), .0995 + .0012 * (1 - t * t)], 1), .0013, 6)); return out
    def focus(self, V):
        """The head gets more than twice the texture of the rest."""
        k = 1 + 1.35 * sm(1.52, 1.60, V[:, 1]); q = V.copy(); q[:, 0] *= k; q[:, 2] *= k; q[:, 1] = V[:, 1] + 1.35 * np.maximum(V[:, 1] - 1.56, 0); n = getattr(self, '_ne', 0) // 2
        for a, b in ((len(V) - 2 * n, len(V) - n), (len(V) - n, len(V))) if n else (): c = q[a:b].mean(0); q[a:b] = c + (q[a:b] - c) * 1.6
        return q

    # ------------------------------------------------------------ head
    def loft(self, X, Y, Z):
        """Distance to a head whose outline is known at every height, seen from the front and from the side."""
        H, (zf, xs, zc, zb, pf) = self.T; L = lambda c, y: np.interp(y, H, c)
        def radius(y):
            c = L(zc, y); w = np.maximum(L(xs, y), .004); dz = Z - c; front = dz >= 0; a = np.where(front, L(zf, y) - c, c - L(zb, y)); a = np.maximum(a, .004); p = np.where(front, L(pf, y), 2.05); u, v_ = X / w, np.abs(dz) / a; r = np.hypot(X, dz) + 1e-6; rho = (u ** p + v_ ** p + 1e-9) ** (1 / p); return r, r / rho
        r, R = radius(Y); e = .004; s = (radius(Y + e)[1] - radius(Y - e)[1]) / (2 * e); d = (r - R) / np.sqrt(1 + np.minimum(s * s, 9)); return d
    def eyes(self): return np.array([.0312, 1.7000, .0674]), .0125
    def traits(self):
        """What the game needs to move the lids and the lips (FACE in src/ops/surface.ts)."""
        f = self.fem; return dict(lid=[.0135 * self.eye, (.0054 if f else .0047) * self.open_, (.0050 if f else .0047) * (.85 + .15 * self.open_), .0013 + .0012 * self.slant + (.0006 if f else 0)], lip=[.0255 * self.mouth * (.94 if f else 1.), .0028 * self.smile])
    def flesh(self, m): return ell(m, (.0186, 1.6990, .0724), (.0042, .0028, .0044))
    def globe(self, m):
        """The eyeball with the bulge of the cornea, and a little flesh in the inner corner."""
        c, r = self.eyes(); return np.minimum(np.minimum(np.linalg.norm(m - c, axis=1) - r, self.flesh(m)), np.linalg.norm(m - c - v(-.0006, -.0004, .0052), axis=1) - .0080)
    def lids(self, X, Y):
        """Upper and lower edge of the eye at a place across it, and how far across that is."""
        a, hu, hl, k = self.traits()['lid']; t = (X - .0296) / a; tilt = k * t
        return 1.7000 + tilt + hu * (1 - np.clip(np.abs(t + .12), 0, 1) ** 2.3) ** .75, 1.7000 + tilt - hl * (1 - np.clip(np.abs(t - .10), 0, 1) ** 2.2) ** .85, t
    def lipline(self, X):
        a, up = self.traits()['lip']; t = np.clip(X / a, 0, 1.4); ym = 1.6364 + .0006 * np.cos(np.pi * np.clip(t, 0, 1)) + up * t ** 2; hu, hl = .0118 * self.lips, .0134 * self.lips
        body = np.clip(1 - np.clip(t, 0, 1) ** 2.4, 0, 1); yu = ym + hu * body ** .8 * (1 - .13 * g1(X, 0, .0030) + .05 * g1(X, .0062, .0035)); yl = ym - hl * np.clip(1 - np.clip(t, 0, 1) ** 2.1, 0, 1) ** .75; return ym, yu, yl, t
    def head(self, P, M, add):
        x, y, z = P.T; near = y > 1.40; f = self.fem
        if not near.any(): return
        p, m = P[near], M[near]; X, Y, Z = m[:, 0], m[:, 1], m[:, 2]; fr = sm(.015, .045, Z); fat = self.fat / .026; age = self.age
        cran = ell(p, (0, 1.7475, -.0125), (.0740 if not f else .0726, .0748, .0945)); face = np.where(Y > 1.575, self.loft(X, np.clip(Y, 1.578, 1.79), Z), 9.); face = np.where(Y < 1.584, np.hypot(np.maximum(face, 0), 1.584 - Y) + np.minimum(face, 0), face); face = np.where(Y > 1.782, np.hypot(np.maximum(face, 0), Y - 1.782), face); h = smin(cran, face, .016)
        # what lies under the skin: brow, sockets, cheekbones, temples, the fold beside the mouth
        b = 1.7185 + .0016 * self.brow; h = h - fr * (.0030 if not f else .0008) * g1(Y, b - .0008, .0062) * g1(X, .0205, .0200) - fr * (.0016 if not f else .0003) * g1(Y, b, .0070) * g1(X, 0, .012)
        h = h + fr * .0050 * g1(X, .0330, .0200) * g1(Y, 1.7058, .0088) + fr * .0014 * g1(X, .0320, .0190) * g1(Y, 1.6960, .0090) + fr * .0050 * g1(X, .0168, .0080) * g1(Y, 1.7030, .0110)
        h = h - .0030 * self.bone * g1(X, .0475, .0165) * g1(Y, 1.6820, .0125) * sm(.0, .03, Z) + .0024 * (1.15 - fat) * self.bone * g1(X, .0475, .0150) * g1(Y, 1.6540, .0150) * sm(.0, .03, Z)
        h = h + .0030 * g1(Y, 1.7300, .0200) * g1(Z, .042, .020) * sm(.040, .058, X) - .0030 * fat * g1(X, .040, .020) * g1(Y, 1.6480, .018) * fr
        a = np.stack([X - .0208, Y - 1.6640], 1); ba = np.array([.0318 - .0208, 1.6350 - 1.6640]); k = np.clip(a @ ba / (ba @ ba), 0, 1); q = np.linalg.norm(a - k[:, None] * ba, axis=1); side = np.sign(a[:, 0] * ba[1] - a[:, 1] * ba[0]); fold = (.0006 + .0013 * age + .0005 * fat + .0009 * max(0, self.smile)) * np.sin(np.pi * np.clip(k * .92 + .06, 0, 1)) ** .6; h = h + fr * fold * (np.exp(-(q / .0024) ** 2) - .9 * np.exp(-((q - .0060) / .0045) ** 2) * (side < 0))
        # nose
        w = self.nose * (.90 if f else 1.); br = self.bridge * .0016; q = p * v(.80, 1, 1); n = cap(q, (0, 1.7110, .0752 + br), (0, 1.6760, .0920 + br * .6), .0068, .0084 * w); n = smin(n, ell(p, (0, 1.6672, .0962), (.0138 * w, .0104, .0110)), .012); n = smin(n, cap(p, (0, 1.6606, .0985), (0, 1.6575, .0885), .0042, .0050), .0050)
        wing = ell(m, (.0132 * w, 1.6634, .0895), (.0080 * w, .0084, .0112), rot(y=-20, x=10)); h = smin(h, n, .0130); h = smin(h, wing, .0060); h = h + fr * .0007 * np.exp(-((np.hypot((X - .0135 * w) / .0100, (Y - 1.6632) / .0112) - 1) / .20) ** 2) * sm(1.6600, 1.6700, Y) * sm(.076, .086, Z) * sm(.0040, .0110, X)
        h = smax(h, -ell(m, (.0080 * w, 1.6562, .0945), (.0044 * w, .0046, .0064), rot(y=18, x=-22)), .0018)
        # philtrum and lips
        ym, yu, yl, t = self.lipline(X); mz = sm(.055, .075, Z); h = h + mz * (.0009 * g1(X, 0, .0030) - .0006 * g1(X, .0062, .0026)) * sm(1.6570, 1.6535, Y) * sm(1.6465, 1.6490, Y); body = np.clip(1 - np.clip(t, 0, 1) ** 2.6, 0, 1) ** .8
        su = np.clip((Y - ym) / np.maximum(yu - ym, 5e-4), 0, 1.); sl = np.clip((ym - Y) / np.maximum(ym - yl, 5e-4), 0, 1.); up = (Y >= ym) * np.maximum(np.sin(np.pi * (.20 + .80 * su)), 0) ** .8 * .0058 * self.lips ** .7; lo = (Y < ym) * np.maximum(np.sin(np.pi * (.17 + .83 * sl)), 0) ** .75 * .0074 * self.lips ** .7 * (1 - .10 * g1(X, 0, .0035)); h = h - mz * body * (up + lo) - mz * .0005 * g1(Y, yu + .0004, .0011) * body
        h = h + mz * .0026 * np.exp(-((Y - ym) / .0010) ** 2) * sm(1.06, .92, t) + mz * .0016 * g1(X, .0268 * self.mouth, .0030) * g1(Y, ym, .0034) + mz * .0011 * g1(Y, yl - .0026, .0030) * g1(X, 0, .018)
        # age: forehead, between the brows, beside the eyes, under them
        if age: h = h + fr * age * (.00055 * np.maximum(np.cos((Y - 1.7470 + .35 * X * X * 20) / .0105 * 2 * np.pi), -.2) * g1(Y, 1.7530, .0150) * sm(.050, .025, X) + .0010 * g1(X, .0055, .0014) * g1(Y, 1.7170, .0075) + .0005 * np.maximum(0, np.cos((Y - 1.700 - .30 * (X - .046)) / .0048 * 2 * np.pi)) * g1(X, .0555, .0060) * g1(Y, 1.7000, .0095) + .0010 * g1(Y, 1.6895 + 9 * (X - .031) ** 2, .0014) * g1(X, .031, .011) - .0014 * g1(Y, 1.6930, .0032) * g1(X, .032, .012))
        if self.frown: h = h + fr * self.frown * .0011 * g1(X, .0062, .0016) * g1(Y, 1.7180, .0080)
        # eyes: the ball lies in a hollow of its own, and the lids are drawn over it
        c, r = self.eyes(); u, l, s = self.lids(X, Y); ball = np.linalg.norm(m - c, axis=1); a_ = .0135 * self.eye; op = np.minimum(np.minimum(u - Y, Y - l), (1 - np.abs(s)) * a_); 
        flesh = self.flesh(m); h = smax(h, -np.maximum(np.maximum(ball - r - .0011, -(op + .0022)), c[2] + .0010 - Z), .0014); body_ = np.minimum(ball - r, flesh)
        out_ = .0016 - .0005 * sm(1.6985, 1.6940, Y) - .0009 * sm(.70, 1.05, np.abs(s)) - .0052 * sm(.0030, .0110, -op - .0030); lid = smax(smax(body_ - out_, op * .95, .0011), (c[2] - .0065 - Z) * .9, .0040); h = smin(h, lid, .0042 + .0034 * sm(1.6990, 1.6930, Y))
        crease = u + .0046 + .0008 * self.fem; h = h + fr * .0009 * np.exp(-((Y - crease) / .0010) ** 2) * sm(1.15, .75, np.abs(s)) - fr * .0006 * g1(Y, crease + .0032, .0026) * sm(1.2, .8, np.abs(s))
        # ears: a rim, a second fold inside it, the bowl, the lobe and the little flap in front
        R_ = rot(x=-10, y=15, z=-5); e = (m - v(.0698, 1.6920, -.0120)) @ R_ * 1.10; A, B_, C_ = e.T; ang = np.arctan2(B_, -C_); er = np.hypot(B_ / 1.72, C_); rim = np.hypot(er - .0152, A - .0048 - .0020 * np.sin(ang)) - .0026; rim = rim + .010 * sm(.003, .011, C_) * sm(.016, .004, B_) * sm(-.030, -.020, B_); plate = ell(e, (.0030, 0, 0), (.0036, .0262, .0158)); q = smin(plate, rim, .0030); anti = np.hypot(np.hypot(B_ / 1.55 + .001, C_ - .0008) - .0092, A - .0062) - .0019; anti = anti + .012 * sm(.0015, .0060, C_); q = smin(q, anti, .0026); q = smin(q, ell(e, (.0030, -.0262, .0030), (.0036, .0082, .0076)), .0045); q = smax(q, -ell(e, (.0072, -.0030, .0026), (.0060, .0115, .0082)), .0022); q = smin(q, ell(e, (.0040, -.0030, .0118), (.0034, .0056, .0034)), .0026); q = smin(q, ell(e, (-.004, 0, .002), (.0080, .0200, .0090)), .006); h = smin(h, q, .0052)
        # neck
        rn = (.0455 if f else .0530) + self.fat * .35; nk = cap(p, (0, 1.44, -.0250), (0, 1.640, -.0270), rn + .0055, rn - .003); nk = smin(nk, cap(m, (.0540, 1.6550, -.0260), (.0110, 1.4900, .0290), .0085, .0100), .020); h = smin(h, nk, .013 + .012 * fat)
        if not f: h = smin(h, ell(p, (0, 1.5550, .0262), (.0080, .0120, .0085)), .016)
        if fat > .4: h = smin(h, ell(p, (0, 1.5880, .0300), (.0420, .0170, .0340)), .020)
        h = h + .00020 * noise(p * 150) + .00010 * noise(p * 330); out = np.full(len(P), 9., F); out[near] = h; self._h = h; add(out, SKIN)
        # hair
        if self.hair and self.hair not in ('careca', 'rapado'):
            th = np.arctan2(X, Z + .012); line = np.interp(th, _ha, _hh) + (self.hair in ('liso', 'comprido')) * (.0050 * g1(X, .040, .012) * (not self.fem) + .0060 * g1(X, .004, .018) * self.fem) * (Z > 0) + (.0012 * noise(p * 95) + .0006 * noise(p * 260)); high = sm(0, .045, Y - line); q = ell(p, (0, 1.7475, -.0125), (.0745 if not f else .0732, .0753, .0950)); q = np.minimum(q, np.where(Y > 1.60, face, 9.)); T = {'curto': self.tuft, 'afro': .034, 'trancas': .0062, 'carrapito': .0060, 'liso': self.tuft + .003, 'comprido': .0100}[self.hair]
            grow = T * (.18 + .82 * high) if self.fade and self.hair == 'curto' and not f else T * (.35 + .65 * sm(0, .012, Y - line)); d = q - grow
            if self.hair in ('curto', 'carrapito'): d = d - .0010 * noise(p * 310) - .0006 * noise(p * 540)
            if self.hair in ('liso', 'comprido'):  # combed: thin where it begins, in strands that run back, or down to both sides of a parting
                lg_ = self.hair == 'comprido'; up_ = sm(.0, .030, Y - line); d = q - T * (.10 + .90 * up_) * (1 + (0 if lg_ else .35 * g1(Y, 1.80, .03) * sm(-.02, .06, Z))); w1, w2, w3 = (v(26, 40, 210), v(50, 70, 520), v(12, 16, 90)) if lg_ else (v(210, 40, 30), v(520, 70, 60), v(85, 16, 12)); bend = P[near] * 0 + .004 * noise(p * 30)[:, None]
                d = d - (.0011 * noise((p + bend) * w1) + .0006 * noise((p + bend) * w2) + .0016 * noise((p + bend) * w3)) * (.3 + .7 * up_) + .0038 * g1(p[:, 0], .010 if lg_ else .030, .0030) * sm(-.05, -.01, Z) * sm(1.755, 1.775, Y)
            if self.hair == 'trancas': al = np.arctan2(p[:, 0], Y - 1.700); d = d + .0036 * (1 - np.abs(np.sin(al * 9.5)) ** .55) + .0009 * np.sin(Z * 470 + 9 * np.abs(al)) - .001
            if self.hair == 'afro':  # a cloud round the skull that leaves the face and the ears free
                d = ell(p, (0, 1.7640, -.0250), (.1060, .0960, .1060)) - .0036 * noise(p * 105) - .0018 * noise(p * 260); d = smax(d, -ell(m, (0, 1.6880, .0820), (.0670, .0835, .0760)), .010); d = smax(d, 1.6720 - .010 * sm(.0, -.06, Z) - Y, .012); d = smax(d, -ell(e, (.012, -.010, .004), (.030, .032, .024)), .008)
            else: d = smax(d, (line - Y) * .85, .0025); d = smax(d, -ell(e, (.004, 0, .001), (.020, .036, .023)), .003)
            if self.hair == 'carrapito': d = smin(d, ell(p, (0, 1.8300, -.0550), (.036, .031, .036)) - .0016 * noise(p * 200) - .0008 * noise(p * 420), .010)
            o = np.full(len(P), 9., F); o[near] = d; add(o, HAIR)
            if self.hair == 'comprido':  # falls behind the ears down to the shoulders, a little longer at the back
                t_ = np.full(len(P), 9., F); bk = (z < .06) & (y > 1.30) & (y < 1.80) & (M[:, 0] < .16)
                if bk.any():
                    q = P[bk]; dn = sm(1.70, self.long, q[:, 1]); a_, b_ = .0815 + .010 * dn, .0930 - .004 * dn; zc = -.0200 - .012 * dn; e2 = (np.hypot(q[:, 0] / a_, (q[:, 2] - zc) / b_) - 1) * .085
                    e2 = smax(e2, q[:, 2] - .012 + .022 * dn, .010); e2 = smax(e2, q[:, 1] - 1.742, .020); e2 = smax(e2, self.long - .05 * sm(-.03, -.08, q[:, 2]) - q[:, 1] + .004 * noise(q * v(160, 5, 160)), .010)
                    t_[bk] = e2 - .0030 * noise(q * v(95, 6, 95)) - .0016 * noise(q * v(260, 10, 260)) - .0007 * noise(q * v(560, 16, 560))
                add(t_, HAIR)
            if self.hair == 'trancas':
                t_ = np.full(len(P), 9., F); bk = (z < .02) & (y > 1.24) & (y < 1.74)
                if bk.any():
                    q = P[bk]; dd = np.full(len(q), 9., F); rr = np.random.default_rng(5)
                    for i in range(17): a_ = -1.25 + 2.5 * i / 16; x0, z0 = np.sin(a_) * .074, -.018 - np.cos(a_) * .080; L_ = 1.30 + rr.uniform(0, .05) + .06 * abs(a_); x1, z1 = np.sin(a_) * .100, -.050 - np.cos(a_) * .085; dd = np.minimum(dd, np.minimum(cap(q, (x0, 1.69, z0), (x1, 1.50, z1), .0076, .0072), cap(q, (x1, 1.50, z1), (x1 * 1.05, L_, z1 - .012), .0072, .0052)))
                    t_[bk] = dd + .0012 * np.sin(q[:, 1] * 430)
                add(t_, HAIR)
        if self.beard > .6:
            ymth = np.minimum(np.abs(Y - ym) - (.0135 * self.lips), 0); keep = np.maximum(np.maximum(self.cheek(X, Y), 1.5800 - Y), np.maximum((-.004 - Z), -np.maximum(np.maximum(Y - yu - .0016, yl - .0022 - Y), t * .0255 - .0268))); o = np.full(len(P), 9., F); o[near] = smax(h - .0006 - .0036 * self.beard * sm(.002, -.018, keep) - .0012 * noise(p * v(230, 170, 230)) - .0006 * noise(p * 520), keep, .005); add(o, HAIR)
        if self.moustache:
            a_ = X; top = yu + .0088 - .10 * np.maximum(a_ - .012, 0); bot = yu + .0010 - .16 * np.maximum(a_ - .010, 0); keep = np.maximum(np.maximum(Y - top, bot - Y), a_ - .0300); o = np.full(len(P), 9., F); hairs = noise(np.stack([(X * .8 + Y * .6) * 900, (Y * .8 - X * .6) * 170, Z * 120], 1)); o[near] = smax(h - .0002 - .0024 * sm(.0, -.0045, keep) * (1 + .22 * hairs) - .0004 * noise(p * v(420, 150, 260)), keep + .0010 * hairs + .0006 * noise(p * 380), .0030); add(o, HAIR)
        self.hats(P, M, add)
    def fine(self, P, M, add):
        """The eyes and the glasses, as they are painted: their shapes are meshes of their own (see extra)."""
        if not self.headless: add(self.globe(M), EYE)
        if self.glasses:
            _, y, z = P.T; mx = M[:, 0]; zl = .1040 - 6.0 * mx * mx; e_ = np.maximum(np.abs(mx - .0325) - .0205, np.abs(y - 1.6990) - .0145); add(np.maximum(e_, np.abs(z - zl) - .0012), GLASS); add(np.minimum(np.maximum(np.abs(e_ - .0008) - .0014, np.abs(z - zl) - .0020), np.minimum(cap(M, (0, 1.7050, .1050), (.013, 1.7030, .1035), .0018), np.minimum(cap(M, (.0530, 1.7030, .0880), (.0755, 1.7040, .0350), .0020), cap(M, (.0755, 1.7040, .0350), (.0800, 1.7000, -.0130), .0020)))), METAL)
    def cheek(self, mX, Y): return Y - 1.6530 + .010 * np.exp(-((mX - .038) / .012) ** 2) - .050 * sm(.050, .068, mX)
    def hats(self, P, M, add):
        # they were made for a wider head
        c_ = v(0, 1.7475, -.0125); w_ = v(1.0, 1.02, 1.055) if self.hat == 'lenco' else v(.978, 1, .985); P = (P - c_) / w_ + c_; M = (M - c_) / w_ + c_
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
            r = np.hypot(x, z + .012); br = np.maximum(np.abs(y - 1.7560 - .10 * np.clip(r - .10, 0, 1) - 1.8 * x * x * np.clip(1 - (.1 / np.maximum(r, .1)) ** 2, 0, 1)) - .0035, r - .190); cr = np.maximum(np.maximum(np.hypot(x / .094, (z + .012) / .112) * .1 - .1, y - 1.8560 + 5.0 * x * x), 1.754 - y); cr = smax(cr, -np.maximum(np.maximum(np.hypot(x / .088, (z + .012) / .106) * .1 - .1, y - 1.849 + 5.0 * x * x), 1.74 - y), .003); w = .0012 * np.sin(np.arctan2(x, z + .012) * 90 + r * 400) ; add(smin(br, cr, .010) + w * .15, HAT); add(np.maximum(np.maximum(np.abs(np.hypot(x / .094, (z + .012) / .112) - 1.015) * .1 - .0022, np.abs(y - 1.7760) - .0125), -9 + 0 * x), STRAP)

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
        if self.layer != 0: part_(np.ones(len(P), bool) if self.layer else y > 1.5, lambda i, a: self.fine(P[i], M[i], a))
        if self.layer: d = np.stack([a for a, _ in D]); i = d.argmin(0); return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]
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
        def body(off, hem, drop=0.): d = smin(t, hips, .05) - off - (.0055 if hem < .99 else .0) * sm(hem + .055, hem + .006, y); d = smax(d, hem - y + .004 * np.sin(np.arctan2(x, z) * 5 + 1), .006); return d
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
            loose = k != 'farda' and not self.tie; op = .026 * sm(1.435, 1.545, y) if loose else 0 * y; d = smax(d, -np.maximum(np.maximum(mx - op, -z), 1.42 - y), .003); d += .0022 * ((np.abs(np.abs(x) - .017) < .0014) & (z > 0) & (y < 1.50)); add(smax(d, -(neck - .062), .004), TOP)
            add(smax(smax(np.abs(neck - .0670 - .42 * np.maximum(1.552 - y, 0)) - .0044, np.abs(y - 1.538 + .24 * np.clip(z, 0, .2)) - .022, .004), np.where(z > .012, .034 + op * .4 - np.abs(x), -.03), .004), TOP)
            # one leaf on each side: from the button at the throat along the neck, and down to its point
            pts = np.array([(.0045, 1.5120), (.0560, 1.5500), (.0720, 1.5300), (.0400, 1.4660)]) + (np.array([(.0075, -.012), (.004, .002), (.004, .002), (.012, -.006)]) if loose else 0); near_ = (z > -.005) & (y > 1.42) & (y < 1.60) & (mx < .12); leaf = np.full(len(P), 9., F)
            if near_.any():
                q = np.stack([mx[near_], y[near_]], 1); e = np.roll(pts, -1, 0) - pts; nrm = np.stack([-e[:, 1], e[:, 0]], 1) / np.linalg.norm(e, axis=1)[:, None]; side = np.max(((q[:, None] - pts[None]) * nrm[None]).sum(-1), 1); lie = np.maximum(np.minimum(d, np.maximum(neck - .0745 - .30 * np.maximum(1.552 - y, 0), -.02)), -9)[near_]; leaf[near_] = smax(np.abs(lie - .0030) - .0040, side, .0025)
            add(leaf, TOP)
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
        elif k == 'nu': add(np.maximum(self.cloth(P, low, .0004, 5), .93 - y), SKIN)  # nothing but himself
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
            add(foot, SKIN)
            if s != 'descalco': add(np.maximum((np.hypot((mx - .132) / .048, np.abs((z - .042) / .135) ** 1.3) - 1) * .045, np.abs(y - .009) - .009), SOLE); add(np.minimum(cap(M, (.120, .036, .112), (.092, .052, .040), .0055), cap(M, (.120, .036, .112), (.172, .046, .040), .0055)), SHOE)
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
            warm = .25 * np.clip(1 - np.linalg.norm(p - WR - FORE * .11, axis=1) / .05, 0, 1); q *= 1 + warm[:, None] * v(.22, .02, -.06)
            # palms and soles are lighter
            hand_ = sm(.135, .080, np.linalg.norm(p - WR - FORE * .07, axis=1)); pal = np.clip(-(np.stack([np.sign(pp[:, 0]) * n[s][:, 0], n[s][:, 1], n[s][:, 2]], 1) @ (np.asarray(HANDM)[:, 2])) * 1.4, 0, 1) * hand_; q = q + (np.minimum(self.skin * (2.3 - 1.22 * self.pale) + v(.05, .03, .02), .7) - q) * (.62 * pal)[:, None]; nails = 0
            q *= (.44 + .60 * np.clip(ao[s] * 1.2, 0, 1))[:, None]; col[s] = q; rough[s] = np.clip(.65 + .10 * g[s], .2, 1)
        self.face_(P, n, part, ao, col, rough)
        if self.badge: b = part == BAND; k = ((x[b] - .044) / .0136).astype(int) % 5; col[b] = np.array([(.30, .02, .02), (.03, .06, .22), (.36, .26, .05), (.05, .16, .06), (.40, .40, .38)], F)[k]
        if self.hat == 'palha': k = part == HAT; col[k] *= (.80 + .25 * np.sin(np.arctan2(x[k], z[k]) * 90 + np.hypot(x[k], z[k]) * 400))[:, None]
        dust = np.clip((.50 if self.shoe in ('bota', 'chinelo') else .12) * sm(.42, .0, y) + (.10 if self.shoe == 'bota' else 0) * gate(M, KN + v(0, 0, .06), .10), 0, 1) * np.clip(.6 + 1.2 * f, 0, 1) * (part != EYE); col += (v(.17, .095, .055) - col) * dust[:, None]; rough = rough + (.92 - rough) * dust
        hard = np.isin(part, [PLASTIC, HAT]) & (self.hat == 'capacete'); sc = hard & (fbm(P * v(60, 190, 60) + 3, 3) > .36); col[sc] = col[sc] * .5 + .03
        return np.clip(col, 0, 1), np.clip(rough + .05 * g, .05, 1), mask

    def face_(self, P, n, part, ao, col, rough):
        """Skin from the throat upwards, eyes and hair."""
        x, y, z = P.T; s = part == SKIN
        if s.any():
            p = P[s]; m = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1); X, Y, Z = m.T; hd = Y > 1.575
            if hd.any():
                p, m, X, Y, Z = p[hd], m[hd], X[hd], Y[hd], Z[hd]; f = self.fem; q = np.tile(self.skin, (len(p), 1)); a = ao[s][hd]; nn = n[s][hd]; fr = sm(.02, .05, Z)
                blot = fbm(p * 26 + 3, 4); fine = fbm(p * 150 + 9, 3); q = q * (1 + .16 * blot + .13 * fine)[:, None]
                warm = .55 * gate(m, v(.044, 1.674, .070), .022) + .60 * gate(m, v(0, 1.664, .110), .017) + .55 * gate(m, v(.080, 1.692, -.012), .026) + .25 * gate(m, v(0, 1.606, .083), .016); q = q * (1 + warm[:, None] * (v(.30, .04, -.04) + (v(.10, -.24, -.24) - v(.30, .04, -.04)) * self.pale))
                lite = .22 * gate(m, v(0, 1.750, .085), .030) + .20 * gate(m, v(.040, 1.684, .070), .016) + .16 * gate(m, v(0, 1.690, .098), .014); q = q * (1 + lite)[:, None]
                u, l, t = self.lids(X, Y); near = g1(X, .0312, .0210) * g1(Y, 1.7015, .0125) * fr; q = q * (1 - .34 * near)[:, None] * (1 + near[:, None] * v(.05, -.02, -.05)); q = q * (1 - .20 * sm(.030, .060, X) * sm(1.660, 1.610, Y))[:, None] * (1 - .14 * sm(1.63, 1.59, Y))[:, None]
                # lash line and lashes
                edge = np.abs(t) < 1.03; lash = (np.exp(-((Y - u - .0002) / .00085) ** 2) * (1 if f else .85) + .35 * np.exp(-((Y - l + .0002) / .0006) ** 2)) * edge * (Z > .066); q = q * (1 - .88 * np.clip(lash, 0, 1))[:, None]; pink = np.exp(-((X - .0170) / .0018) ** 2 - ((Y - 1.6992) / .0018) ** 2) * (Z > .06); q = q + (v(.22, .075, .055) - q) * (.7 * pink)[:, None]
                # lips: darker at the rim, rosy within, with fine lines across
                ym, yu, yl, tm = self.lipline(X); inside = np.minimum(yu - Y, Y - yl); on = sm(-.0007, .0009, inside + .0005 * noise(p * 210)) * (tm < 1.0) * (Z > .068); lines = .10 * np.sin(p[:, 0] * 2600 + 3 * noise(p * 120)) * noise(p * v(500, 60, 60)); base = self.skin * v(.92, .80, .90) + v(.006, .001, .003); core = self.skin * (v(1.35, 1.02, 1.10) if f else v(1.25, 1.00, 1.05)) + (v(.028, .008, .011) if f else v(.020, .007, .009)); k = sm(.0005, .0060, inside) * (.55 + .45 * (Y < ym)); rose = self.skin * (v(.80, .46, .47) if f else v(.84, .60, .58)); base = base + (rose * .92 - base) * self.pale; core = core + (rose - core) * self.pale; lipc = base + (core - base) * k[:, None] + (v(.050, .002, .007) if f else 0); q = q + (lipc * (1 + lines)[:, None] - q) * on[:, None]; q = q * (1 - .72 * np.exp(-((Y - ym) / .00075) ** 2) * (tm < 1.03) * (Z > .068))[:, None]; q = q * (1 - .5 * gate(m, v(.0080 * self.nose, 1.6560, .0985), .0048))[:, None]
                # brows, hair by hair
                bx = np.clip((X - .0085) / .0400, 0, 1); by = (1.7168 if not f else 1.7190) + .0018 * self.brow + .0062 * np.sin(np.pi * np.clip(bx * .80, 0, 1)) * (1 if not f else 1.15) - .0030 * self.frown * (1 - bx) ** 2 - .0012 * bx; wd = (.0043 if not f else .0030) * self.thick * (1 - .55 * bx ** 1.6) * (.65 + .35 * sm(0, .15, bx)); off = (Y - by) / wd; phi = 1.25 - 1.15 * bx; al, ac = np.cos(phi) * (X - .0085) + np.sin(phi) * (Y - by), -np.sin(phi) * (X - .0085) + np.cos(phi) * (Y - by); dirs = 1.5 * noise(np.stack([al * 170, ac * 1250, 0 * al + 3.], 1)) + .8 * noise(np.stack([al * 260, ac * 2300, 0 * al + 9.], 1)); br = np.clip(1.15 - np.abs(off), 0, 1) ** .6 * sm(-.05, .04, (X - .0085) / .0400) * sm(1.05, .93, (X - .0085) / .0400) * fr; br = np.clip(br * (.74 + .62 * dirs), 0, 1) * .93; q = q * (1 - br)[:, None] + self.hairc * br[:, None] * .9
                dots = np.clip(.78 + .55 * noise(p * 760) + .22 * noise(p * 330), 0, 1); r_ = np.zeros(len(p))
                th = np.arctan2(X, Z + .012); line = np.interp(th, _ha, _hh); ear = np.linalg.norm((m - v(.0735, 1.692, -.0105)) / v(.016, .036, .023), axis=1) > 1
                if self.hair in ('careca', 'rapado'): k = sm(-.004, .010, Y - line) * ear * (.92 if self.hair == 'rapado' else .30 * sm(1.80, 1.73, Y)); q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .85)[:, None]; r_ += .25 * k
                elif self.hair in ('liso', 'comprido'): line = line + (.0050 * g1(X, .040, .012) * (not f) + .0060 * g1(X, .004, .018) * f) * (Z > 0); k = sm(.0005, .0060, Y - line + .0010 * noise(p * v(500, 60, 60))) * ear; dots = np.ones(len(p)); q = q * (1 - k)[:, None] + self.hairc * (k * .75)[:, None]; k = 0 * k
                elif self.hair: k = sm(-.0050, .0015, Y - line) * ear * .85; q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .85)[:, None]; r_ += .2 * k
                if self.beard: b = -self.cheek(X, Y); k = sm(-.003, .012, b) * sm(1.572, 1.596, Y) * sm(-.012, .012, Z) * (1 - on) * min(1., .55 + .5 * self.beard); q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .85)[:, None]; r_ += .2 * k
                if self.moustache:  # the skin shows through at the edge of it
                    top = yu + .0098 - .10 * np.maximum(X - .012, 0); bot = yu + .0004 - .16 * np.maximum(X - .010, 0); k = .8 * sm(.0016, -.0016, np.maximum(np.maximum(Y - top, bot - Y), X - .0312)) * (1 - on) * (Z > .06); q = q * (1 - k * dots)[:, None] + self.hairc * (k * dots * .85)[:, None]; r_ += .2 * k
                elif not f and not self.beard: k = .30 * sm(1.660, 1.638, Y) * sm(1.572, 1.60, Y) * sm(-.005, .025, Z) * (1 - on); q = q * (1 - k * dots)[:, None]
                q = q * (.40 + .64 * np.clip(a * 1.2, 0, 1))[:, None]; oil = .11 * gate(m, v(0, 1.735, .088), .045) + .10 * gate(m, v(0, 1.670, .110), .022) + .06 * gate(m, v(.042, 1.684, .07), .018)
                C_ = col[s]; C_[hd] = q; col[s] = np.clip(C_, 0, 1); R_ = rough[s]; R_[hd] = np.clip(.60 + .12 * fine - oil - (.16 if f else .10) * on + .22 * br + r_ - .10 * near, .22, 1); rough[s] = R_
        e = part == EYE
        if e.any():
            c, r = self.eyes(); m = np.stack([np.abs(x[e]), y[e], z[e]], 1); q = m - c; rr = np.hypot(q[:, 0] + .0006, q[:, 1] + .0004); u, l, t = self.lids(m[:, 0], m[:, 1]); an = np.arctan2(q[:, 1], q[:, 0]); ir = np.array(self.iris, F) * (.45 + .75 * sm(.0018, .0052, rr) + .25 * np.sin(an * 23 + 4 * noise(m * 700)) * sm(.0015, .003, rr))[:, None]; wh = v(.40, .355, .315) * (1 - .30 * sm(.0070, .0125, rr))[:, None] * (1 + .06 * noise(m * 420))[:, None]; wh = wh + (v(.34, .165, .125) - wh) * (.55 * sm(.0105, .0150, np.abs(q[:, 0]) + .3 * np.abs(q[:, 1])))[:, None]
            k = sm(.0060, .0053, rr)[:, None]; cc = wh * (1 - k) + ir * k; cc *= (1 - .75 * np.exp(-((rr - .0057) / .0007) ** 2))[:, None]; cc = np.where((rr < .0023)[:, None], .0025, cc); cc *= (.38 + .62 * sm(-.0004, .0042, u - m[:, 1]))[:, None]; col[e] = cc; rough[e] = .07
        h = part == HAIR
        if h.any(): q = P[h] * (v(.5, .2, 1.9) if self.hair == 'comprido' else v(1.9, .4, .3) if self.hair == 'liso' else 1.); col[h] = self.hairc * (.55 + .9 * np.clip(noise(q * 300) * .8 + .5, 0, 1.3) * (.45 + .65 * ao[h]))[:, None]; rough[h] = .76 if self.hair in ('liso', 'comprido') else .82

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
    # Maiombe
    guarda1=dict(top='polo', topc=(.020, .022, .026), bottom='carga', bottomc=(.030, .031, .034), hat='bone', hatc=(.012, .012, .014), radio=True, earpiece=True, hem=1.0, belt=2, skin=(.090, .043, .024), hair='rapado'),
    guarda2=dict(top='manga', topc=(.018, .030, .055), bottom='carga', bottomc=(.040, .040, .042), hat='bone', hatc=(.015, .022, .040), radio=True, hem=1.0, belt=2, skin=(.130, .068, .040), beard=.5, nose=1.08, jaw=1.05),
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
    vip=dict(top='fato', topc=(.50, .46, .38), under=(.56, .55, .52), tie=(.10, .012, .016), bottom='fino', bottomc=(.48, .44, .36), shoe='fino', shoec=(.055, .028, .014), hair='curto', moustache=1, hairc=(.16, .155, .15), age=1, fat=.016, watch=True, skin=(.088, .042, .024), nose=1.12, jaw=1.08),
    # the season in Luanda: Maianga, São Paulo, Rangel, Samba, Kinaxixi, Talatona
    luzia=dict(sex='f', top='tee', topc=(.52, .50, .46), bottom='pano', bottomc=(.10, .05, .20), print_=('samakaka', (.13, .05, .26), (.60, .36, .03), (.012, .012, .014), (.60, .58, .52)), shoe='chinelo', hat='lenco', hatc=(.16, .06, .30), glasses=True, chain=True, hair=None, age=1, skin=(.092, .044, .025)),
    paulina=dict(sex='f', top='tee', topc=(.60, .40, .05), bottom='jeans', shoe='tenis', shoec=(.50, .49, .46), hair='trancas', skin=(.120, .061, .035), lips=1.15),
    zeca=dict(top='camisa', topc=(.50, .47, .38), bottom='calcas', bottomc=(.060, .055, .050), shoe='chinelo', apron=(.055, .10, .16), hair='careca', hairc=(.12, .118, .11), moustache=1, fat=.026, age=1, skin=(.098, .047, .027)),
    calisto=dict(top='camisa', topc=(.52, .55, .58), bottom='fino', bottomc=(.030, .028, .030), shoe='fino', shoec=(.09, .02, .015), hair='curto', beard=.45, watch=True, skin=(.112, .056, .032)),
    faisca=dict(top='camisa', topc=(.025, .022, .026), print_=('camisa', (.020, .018, .022), (.36, .03, .02), (.48, .33, .05)), bottom='jeans', shoe='tenis', shoec=(.52, .51, .48), hair='rapado', beard=.35, chain=True, watch=True, skin=(.088, .042, .024), jaw=1.05),
    capanga=dict(top='tee', topc=(.10, .105, .115), bottom='jeans', shoe='tenis', shoec=(.05, .05, .055), hat='bone', hatc=(.30, .025, .020), skin=(.078, .037, .021)),
    capanga2=dict(top='regata', topc=(.035, .036, .040), bottom='calcas', bottomc=(.115, .100, .070), shoe='tenis', shoec=(.40, .05, .04), hair='curto', beard=.8, chain=True, skin=(.105, .052, .030), fat=.006),
    firmino=dict(top='manga', topc=(.48, .45, .38), sleevesup=True, bottom='calcas', bottomc=(.070, .060, .050), shoe='bota', shoec=(.055, .028, .014), apron=(.085, .045, .022), glasses=True, hair='curto', hairc=(.46, .45, .43), beard=1., moustache=1, age=1, skin=(.086, .041, .023)),
    nando=dict(top='tee', topc=(.05, .20, .12), bottom='jeans', shoe='tenis', shoec=(.50, .49, .46), hair='curto', skin=(.102, .050, .029)),
    enfermeira=dict(sex='f', top='tee', topc=(.12, .34, .36), bottom='calcas', bottomc=(.12, .34, .36), shoe='tenis', shoec=(.56, .55, .52), hair='trancas', watch=True, skin=(.095, .046, .026), lips=1.1),
    fundidor=dict(top='regata', topc=(.17, .155, .13), bottom='carga', bottomc=(.050, .048, .046), shoe='bota', apron=(.070, .036, .018), hair='rapado', beard=.9, fat=.016, belt=2, hem=1.0, skin=(.073, .035, .020), jaw=1.08),
    prata=dict(top='fato', topc=(.090, .100, .125), under=(.55, .55, .54), tie=(.22, .16, .03), bottom='fino', bottomc=(.090, .100, .125), shoe='fino', shoec=(.030, .014, .008), hair='curto', hairc=(.22, .215, .21), glasses=True, watch=True, age=.7, skin=(.135, .072, .043)),
    rececao=dict(sex='f', top='camisa', topc=(.56, .55, .52), bottom='fino', bottomc=(.016, .020, .040), shoe='salto', shoec=(.014, .013, .013), hair='trancas', chain=True, watch=True, skin=(.110, .055, .031), lips=1.1),
    constanca=dict(sex='f', top='vestido', topc=(.03, .16, .17), print_=('circulos', (.030, .16, .17), (.58, .42, .10), (.012, .05, .06)), bottom='nada', shoe='salto', shoec=(.30, .20, .07), hair='afro', hairc=(.42, .41, .39), hem=.36, chain=True, glasses=True, watch=True, age=1, skin=(.105, .053, .031)),
    tecnico=dict(top='polo', topc=(.50, .20, .02), bottom='carga', bottomc=(.040, .045, .060), shoe='bota', hat='bone', hatc=(.50, .20, .02), belt=2, hem=1.0, skin=(.092, .045, .026)),
    pescador=dict(top='regata', topc=(.30, .32, .30), bottom='calcoes', bottomc=(.060, .085, .11), shoe='descalco', hat='palha', hatc=(.40, .29, .15), beard=.6, hairc=(.12, .118, .11), age=.8, skin=(.066, .031, .018)),
    relojoeiro=dict(top='manga', topc=(.40, .42, .44), sleevesup=True, bottom='fino', bottomc=(.050, .042, .036), shoe='fino', shoec=(.055, .028, .014), vest='colete', vestc=(.055, .040, .028), glasses=True, hair='careca', hairc=(.36, .35, .33), moustache=1, age=1, skin=(.120, .062, .036)),
    peixeira=dict(sex='f', top='tee', topc=(.05, .22, .34), bottom='pano', bottomc=(.05, .18, .26), print_=('samakaka', (.04, .16, .30), (.56, .42, .06), (.012, .012, .014), (.58, .57, .53)), shoe='chinelo', hat='lenco', hatc=(.60, .42, .03), apron=(.50, .50, .47), fat=.012, hair=None, skin=(.082, .039, .022), lips=1.15),
    engraxador=dict(top='tee', topc=(.42, .10, .04), bottom='calcoes', bottomc=(.075, .070, .062), shoe='chinelo', hat='bone', hatc=(.045, .10, .20), skin=(.090, .043, .025)),
    candimba=dict(top='camisa', topc=(.07, .11, .05), print_=('camisa', (.055, .085, .045), (.40, .34, .10), (.012, .014, .012)), bottom='calcas', bottomc=(.030, .028, .026), shoe='bota', shoec=(.030, .016, .010), hair='curto', beard=.25, chain=True, watch=True, fat=.010, skin=(.075, .036, .020), jaw=1.08),
    carregador=dict(top='regata', topc=(.30, .26, .20), bottom='jeans', shoe='bota', vest='refletor', vestc=(.10, .24, .42), hair='rapado', skin=(.070, .033, .019), jaw=1.04),
    doutora=dict(sex='f', top='manga', topc=(.60, .60, .58), bottom='calcas', bottomc=(.090, .11, .14), shoe='tenis', shoec=(.56, .55, .52), hair='afro', hairc=(.030, .028, .027), glasses=True, watch=True, age=.5, skin=(.115, .058, .034), lips=1.05),
    eletricista=dict(top='manga', topc=(.06, .10, .17), sleevesup=True, bottom='carga', bottomc=(.06, .10, .17), shoe='bota', hat='capacete', hatc=(.62, .40, .02), radio=True, belt=2, hem=1.0, moustache=1, skin=(.100, .049, .028)),
    capitao=dict(top='manga', topc=(.095, .10, .105), bottom='calcas', bottomc=(.045, .048, .055), shoe='bota', shoec=(.020, .018, .016), vest='cacador', vestc=(.035, .045, .055), hat='bone', hatc=(.016, .020, .030), beard=1.1, hairc=(.085, .083, .080), age=.8, fat=.014, radio=True, belt=2, skin=(.080, .038, .022), jaw=1.08),
    porteiro=dict(top='camisa', topc=(.30, .33, .36), bottom='fino', bottomc=(.022, .024, .032), shoe='fino', shoec=(.012, .011, .010), tie=(.030, .034, .050), hair='curto', hairc=(.13, .128, .12), age=.7, belt=2, hem=1.0, skin=(.094, .046, .027)),
    limpeza=dict(sex='f', top='tee', topc=(.09, .22, .15), bottom='calcas', bottomc=(.09, .22, .15), shoe='tenis', shoec=(.05, .05, .055), hat='lenco', hatc=(.50, .49, .45), apron=(.44, .45, .42), hair=None, age=.5, skin=(.088, .042, .024)),
    mordomo=dict(top='fato', topc=(.014, .014, .016), under=(.56, .55, .52), tie=(.014, .014, .016), bottom='fino', bottomc=(.030, .030, .034), shoe='fino', shoec=(.009, .008, .008), hair='curto', hairc=(.24, .235, .23), moustache=1, age=.9, skin=(.110, .056, .033)),
    # the stories: the grandfather, the boy with the lantern, and the older one with the glasses. Boys are made in full size and made small in the game
    avo=dict(top='nu', bottom='pano', bottomc=(.30, .06, .03), print_=('samakaka', (.42, .025, .015), (.55, .34, .02), (.012, .012, .012), (.60, .58, .52)), shoe='descalco', hair='curto', hairc=(.40, .39, .37), beard=1., moustache=1, age=1, skin=(.080, .038, .021)),
    menino=dict(top='tee', topc=(.33, .185, .040), bottom='calcoes', bottomc=(.040, .044, .052), shoe='descalco', hair='curto', skin=(.098, .047, .027), belt=False),
    candengue=dict(top='regata', topc=(.17, .25, .27), bottom='calcoes', bottomc=(.115, .085, .055), shoe='descalco', hair='rapado', skin=(.078, .037, .021), nose=1.05, belt=False),
    tomas=dict(top='camisa', topc=(.56, .55, .51), bottom='calcoes', bottomc=(.045, .055, .085), shoe='chinelo', shoec=(.05, .03, .02), hair='curto', glasses=True, skin=(.150, .083, .050), belt=False),
    cantoneiro=dict(top='camisa', topc=(.34, .31, .24), bottom='calcas', bottomc=(.075, .080, .070), shoe='bota', shoec=(.060, .032, .018), hat='palha', hatc=(.46, .34, .17), vest='refletor', vestc=(.68, .19, .01), watch=True, skin=(.098, .047, .027), jaw=1.02, belt=2, hem=.94),  # the player behind his oxen
    palanca=dict(top='manga', topc=(.20, .30, .42), sleevesup=True, bottom='jeans', shoe='bota', shoec=(.060, .032, .018), hair='curto', watch=True, skin=(.098, .047, .027), jaw=1.02, belt=2, hem=.98),  # seen from behind only
    # the four gentlemen of the Marginal wear the same suit; the shoes are their own
    mala1=dict(top='fato', topc=(.085, .090, .100), under=(.55, .54, .51), tie=(.030, .045, .085), bottom='fino', bottomc=(.085, .090, .100), shoe='fino', shoec=(.120, .060, .028), hair='curto', moustache=1, skin=(.100, .049, .028), nose=1.04),
    mala2=dict(top='fato', topc=(.085, .090, .100), under=(.55, .54, .51), tie=(.030, .045, .085), bottom='fino', bottomc=(.085, .090, .100), shoe='fino', shoec=(.010, .009, .009), hair='careca', beard=.9, hairc=(.030, .028, .027), glasses=True, fat=.010, skin=(.078, .037, .021), jaw=1.05),
    mala3=dict(top='fato', topc=(.085, .090, .100), under=(.55, .54, .51), tie=(.030, .045, .085), bottom='fino', bottomc=(.085, .090, .100), shoe='fino', shoec=(.120, .060, .028), hair='rapado', beard=.25, skin=(.128, .067, .039), nose=.95, lips=1.1),
    mala4=dict(top='fato', topc=(.085, .090, .100), under=(.55, .54, .51), tie=(.030, .045, .085), bottom='fino', bottomc=(.085, .090, .100), shoe='fino', shoec=(.010, .009, .009), hair='curto', hairc=(.24, .235, .23), age=.8, skin=(.088, .042, .024), jaw=.96),
    faria=dict(top='fato', topc=(.42, .36, .26), under=(.030, .040, .065), bottom='fino', bottomc=(.42, .36, .26), shoe='fino', shoec=(.10, .048, .022), hair='liso', hairc=(.075, .058, .044), moustache=1, watch=True, fat=.018, age=.7, skin=(.49, .260, .170), iris=(.045, .050, .035)),
    tavares=dict(top='camisa', topc=(.44, .46, .46), bottom='calcas', bottomc=(.090, .075, .055), shoe='fino', shoec=(.060, .032, .018), vest='cacador', vestc=(.170, .140, .085), hat='palha', hatc=(.40, .31, .18), hairc=(.42, .41, .39), beard=.8, moustache=1, glasses=True, age=1, skin=(.085, .041, .024)),
    # Angola is of every colour: white and mixed people, who live and work there like everybody else
    henrique=dict(top='camisa', topc=(.30, .42, .52), bottom='calcas', bottomc=(.150, .120, .080), shoe='fino', shoec=(.075, .036, .016), hair='liso', hairc=(.120, .100, .080), beard=.35, moustache=0, watch=True, fat=.014, age=.8, belt=2, hem=1.0, skin=(.50, .275, .185), iris=(.060, .075, .070)),
    bruno=dict(top='tee', topc=(.10, .16, .13), bottom='jeans', shoe='tenis', shoec=(.50, .49, .46), hair='liso', hairc=(.055, .030, .014), beard=.9, moustache=1, watch=True, skin=(.46, .245, .155), iris=(.070, .040, .015)),
    lourenco=dict(top='manga', topc=(.40, .42, .40), sleevesup=True, bottom='carga', bottomc=(.075, .070, .058), shoe='bota', hat='capacete', hatc=(.60, .58, .52), vest='refletor', vestc=(.62, .17, .01), hair='curto', hairc=(.26, .165, .075), beard=.5, radio=True, belt=2, hem=1.0, age=.4, skin=(.53, .28, .195), iris=(.055, .100, .150)),
    teresa=dict(sex='f', top='vestido', topc=(.08, .22, .30), print_=('circulos', (.08, .22, .30), (.50, .46, .36), (.40, .12, .08)), bottom='nada', shoe='salto', shoec=(.30, .22, .14), hair='comprido', hairc=(.070, .036, .016), hem=.50, chain=True, watch=True, skin=(.52, .285, .190), iris=(.060, .060, .025), lips=.92),
    ines=dict(sex='f', top='tee', topc=(.50, .47, .40), bottom='jeans', shoe='tenis', shoec=(.40, .10, .08), hair='comprido', hairc=(.250, .150, .060), long=1.46, watch=True, skin=(.55, .305, .210), iris=(.055, .110, .140), lips=.88),
    sandra=dict(sex='f', top='tee', topc=(.42, .10, .08), bottom='jeans', shoe='tenis', shoec=(.50, .49, .46), hair='afro', hairc=(.050, .027, .013), chain=True, skin=(.270, .140, .080), iris=(.075, .040, .014), lips=1.08),
    mauro=dict(top='polo', topc=(.055, .11, .20), bottom='calcas', bottomc=(.110, .095, .068), shoe='tenis', shoec=(.05, .05, .055), hair='curto', hairc=(.016, .011, .008), beard=.45, watch=True, hem=1.0, belt=2, skin=(.245, .125, .071), iris=(.060, .032, .012)),
    varela=dict(top='fato', topc=(.016, .019, .032), under=(.55, .54, .52), tie=(.17, .015, .020), bottom='fino', bottomc=(.016, .019, .032), shoe='fino', shoec=(.010, .009, .008), hair='curto', glasses=True, skin=(.150, .083, .050), nose=.95),
)

# a face for everybody, and what life has done to it
def who(n, **k): CAST[n].update(k)
who('guarda1', jaw=1.10, thick=1.25, frown=.8, open_=.86, nose=1.10, lips=1.05, bone=1.1, brow=-1, chin=1.15)
who('guarda2', face=1.05, jaw=1.08, thick=1.1, frown=.4, open_=.9, slant=.5, bone=1.2, beard=.5, nose=1.12, lips=1.1)
who('operario', face=.96, open_=.95, nose=1.12, lips=1.12, bone=1.15, brow=.6, thick=.9, smile=.25, moustache=1, age=.35)
who('operario2', face=.97, open_=1.05, slant=.6, nose=1.05, lips=1.18, bone=1.25, brow=1.2, smile=.5, tuft=.010, chin=.9)
who('cozinheira', face=1.06, fat=.010, open_=1.0, nose=1.12, lips=1.15, smile=.7, brow=.6, age=.5, bone=1.2)
who('baltazar', face=1.05, fat=.026, open_=.84, nose=1.22, lips=1.05, brow=-.6, thick=1.35, frown=.6, age=1, bone=.9, slant=-.6, beard=1.1)
who('seguranca', face=1.08, jaw=1.14, open_=.80, nose=1.16, lips=1.1, thick=1.2, frown=1., brow=-1.4, bone=1., chin=1.25, fat=.012)
who('empregado', face=.93, open_=1.08, nose=.98, lips=1.05, brow=.8, thick=.85, bone=1.05, slant=.4, smile=.3, tuft=.012, chin=.92)
who('convidado', face=1., open_=.98, nose=1.05, lips=1.1, smile=.8, brow=.5, beard=.35, bone=1.15)
who('convidada', face=.95, open_=1.06, eye=1.04, slant=1.4, nose=.95, lips=1.2, brow=1.2, thick=.85, bone=1.3, smile=.5, chin=.9)
who('convidada2', face=1.02, open_=1.1, eye=1.06, slant=.5, nose=1.05, lips=1.25, brow=1.6, bone=1.1, smile=.9)
who('dario', face=.98, jaw=1.02, open_=.90, slant=.9, nose=1.0, bridge=1.4, lips=1.0, thick=.95, brow=.2, bone=1.25, smile=.45, beard=.45, chin=1.1, tuft=.004)
who('duarte', face=1.07, fat=.020, open_=.86, nose=1.18, lips=.95, thick=1.2, frown=.5, age=1, bone=.9, brow=-.4, smile=-.4)
who('estivador', face=1.02, jaw=1.08, open_=.92, nose=1.12, lips=1.12, thick=1.1, bone=1.15, beard=.4, brow=.2, age=.3)
who('estivador2', face=.99, jaw=1.1, open_=.95, slant=.8, nose=1.15, lips=1.2, bone=1.3, chin=1.1, brow=0, frown=.3)
who('portuario', face=1.04, jaw=1.05, open_=.92, nose=1.05, lips=1.02, bone=1., thick=1.05, frown=.3, age=.4, fat=.008)
who('marinheiro', face=.98, open_=1.0, slant=-.4, nose=1.0, bridge=.8, lips=1.0, thick=1.15, bone=1.1, beard=.7, smile=.35, tuft=.011)
who('conferente', face=.98, open_=1.02, slant=.8, nose=1.0, lips=1.15, brow=.4, thick=1., bone=1.15, smile=.1)
who('jardineiro', face=.97, open_=.86, slant=-.8, nose=1.18, lips=1., age=1, bone=1.3, thick=1.1, brow=.5, smile=.5, chin=.95)
who('empregada', face=1.0, open_=.98, nose=1.08, lips=1.12, brow=.8, age=.4, bone=1.2, smile=.3)
who('vip', face=1.03, jaw=1.06, open_=.84, slant=-.3, nose=1.14, bridge=.8, lips=.92, thick=1.3, brow=-.3, frown=.5, age=1, fat=.014, bone=1.1, chin=1.15, tuft=.011, smile=-.2)
who('varela', face=.96, jaw=1.02, open_=.88, nose=.96, bridge=1.6, lips=.92, thick=.95, bone=1.15, frown=.3, chin=1.1, tuft=.006, smile=-.15, age=.3)

who('avo', face=.95, open_=.84, slant=-.6, nose=1.16, lips=1.02, thick=1.15, brow=.6, bone=1.4, age=1, smile=.25, chin=1.0, beard=1., tuft=.007)
who('menino', face=1.07, jaw=.84, open_=1.14, eye=1.13, nose=.86, lips=1.06, brow=1.4, thick=.72, bone=.70, chin=.72, smile=.35, fat=.004, tuft=.005)
who('tomas', face=1.0, jaw=.90, open_=1.0, eye=1.07, nose=.90, bridge=1.3, lips=.95, thick=.80, bone=.85, chin=.85, frown=.2, smile=-.1, tuft=.006)

who('luzia', face=1.04, fat=.008, open_=.94, nose=1.10, lips=1.12, brow=.7, age=1, bone=1.2, smile=.45, slant=-.3)
who('paulina', face=.94, open_=1.10, eye=1.05, slant=.8, nose=.96, lips=1.2, brow=1.0, thick=.85, bone=1.15, smile=.5, chin=.88)
who('zeca', face=1.08, fat=.026, open_=.90, nose=1.24, lips=1.05, brow=.4, thick=1.3, age=1, bone=.95, smile=.7, slant=-.5)
who('calisto', face=.95, jaw=.98, open_=.97, slant=.6, nose=1.0, lips=1.05, brow=.5, thick=.95, bone=1.2, smile=.35, tuft=.013, chin=1.0)
who('faisca', face=.97, jaw=1.08, open_=.82, slant=1.1, nose=1.06, lips=1.0, thick=1.15, brow=-.9, frown=.7, bone=1.3, chin=1.15, smile=.15, tuft=.004)
who('capanga', face=.98, jaw=1.06, open_=.88, nose=1.14, lips=1.15, thick=1.1, brow=-.4, frown=.5, bone=1.1)
who('capanga2', face=1.03, jaw=1.10, open_=.86, slant=-.2, nose=1.18, lips=1.05, thick=1.25, brow=-.7, frown=.8, bone=1.0, chin=1.1, tuft=.010)
who('firmino', face=.94, open_=.88, slant=-.6, nose=1.14, lips=.98, thick=1.2, brow=.6, bone=1.35, age=1, smile=.3, tuft=.010)
who('nando', face=.92, jaw=.92, open_=1.08, eye=1.04, nose=1.0, lips=1.14, brow=.9, thick=.85, bone=1.05, chin=.86, smile=.2, tuft=.014)
who('enfermeira', face=.97, open_=1.02, nose=1.02, lips=1.12, brow=.6, thick=.9, bone=1.2, smile=.35, chin=.92)
who('fundidor', face=1.08, jaw=1.14, open_=.82, nose=1.22, lips=1.08, thick=1.3, brow=-.8, frown=.8, bone=1.05, chin=1.15, fat=.010)
who('prata', face=.95, jaw=.96, open_=.86, slant=.5, nose=.98, bridge=1.6, lips=.88, thick=.85, brow=.1, frown=.4, bone=1.1, age=.7, smile=.1, chin=1.05, tuft=.009)
who('rececao', face=.95, open_=1.05, eye=1.03, slant=1.0, nose=.96, lips=1.15, brow=.9, thick=.8, bone=1.25, smile=.4, chin=.92)
who('constanca', face=.98, open_=.94, slant=.4, nose=1.02, bridge=1.1, lips=1.02, brow=.8, thick=.8, bone=1.3, age=1, smile=.4)
who('tecnico', face=1.0, jaw=1.03, open_=.94, nose=1.08, lips=1.08, thick=1.0, brow=.1, bone=1.1, smile=.1)
who('pescador', face=.96, open_=.85, slant=-.5, nose=1.2, lips=1.05, thick=1.15, brow=.3, bone=1.35, age=.8, smile=.5)

who('relojoeiro', face=.95, open_=.86, slant=-.4, nose=1.06, bridge=1.2, lips=.95, thick=1.25, brow=.7, bone=1.2, age=1, smile=.2)
who('peixeira', face=1.06, fat=.012, open_=1.0, slant=.3, nose=1.14, lips=1.15, brow=.4, age=.4, bone=1.15, smile=.6)
who('engraxador', face=.95, jaw=.95, open_=1.06, eye=1.04, nose=1.06, lips=1.14, brow=1.0, thick=.9, bone=1.1, chin=.9, smile=.6)
who('candimba', face=1.02, jaw=1.08, open_=.84, slant=.7, nose=1.16, lips=1.0, thick=1.15, brow=-.8, frown=.6, bone=1.1, age=.4, smile=-.1, chin=1.1, tuft=.006)
who('carregador', face=1.0, jaw=1.08, open_=.94, nose=1.16, lips=1.15, thick=1.05, bone=1.2, brow=.3, smile=.3)
who('doutora', face=.96, open_=1.0, slant=.5, nose=1.0, lips=1.05, brow=.4, thick=.85, bone=1.2, age=.5, smile=.15)
who('eletricista', face=.98, open_=.96, nose=1.1, lips=1.05, thick=1.05, bone=1.1, brow=.4, age=.3, smile=.3)
who('capitao', face=1.05, jaw=1.12, open_=.82, slant=-.3, nose=1.2, lips=.98, thick=1.35, brow=-.6, frown=.7, age=.8, bone=1.05, chin=1.1, fat=.012)
who('porteiro', face=.98, open_=.92, slant=-.3, nose=1.1, lips=1.0, thick=1.05, brow=.5, bone=1.1, age=.7, smile=.35, tuft=.009)
who('limpeza', face=1.0, open_=.98, nose=1.08, lips=1.1, brow=.6, age=.5, bone=1.2, smile=.35)
who('mordomo', face=.94, jaw=.98, open_=.88, nose=1.02, bridge=1.3, lips=.9, thick=1.0, brow=.3, bone=1.2, age=.9, smile=0, chin=1.05, tuft=.008)

who('henrique', face=1.02, fat=.014, open_=.86, slant=-.4, nose=.92, bridge=2.2, lips=.62, thick=1.05, brow=.2, bone=.95, age=.8, smile=.3, chin=1.05, tuft=.009)
who('bruno', face=.98, jaw=1.04, open_=.94, slant=.1, nose=.84, bridge=2.0, lips=.70, thick=1.15, brow=0, bone=1.05, smile=.35, chin=1.1, tuft=.015)
who('lourenco', face=1.0, jaw=1.08, open_=.88, slant=-.2, nose=.86, bridge=1.8, lips=.62, thick=.9, brow=-.1, frown=.3, bone=1.05, age=.4, smile=.2, chin=1.15)
who('teresa', face=.95, open_=1.04, eye=1.04, slant=.7, nose=.86, bridge=1.6, lips=.84, brow=.8, thick=.8, bone=1.15, smile=.5, chin=.92)
who('ines', face=.94, open_=1.06, eye=1.05, slant=.4, nose=.82, bridge=1.4, lips=.80, brow=.9, thick=.7, bone=1.1, smile=.6, chin=.88)
who('sandra', face=.96, open_=1.06, eye=1.05, slant=.9, nose=.94, bridge=.8, lips=1.08, brow=.9, thick=.9, bone=1.2, smile=.6, chin=.90)
who('faria', face=1.04, fat=.018, open_=.86, slant=-.1, nose=.96, bridge=2.4, lips=.66, thick=1.25, brow=-.2, frown=.4, bone=.95, age=.7, smile=.1, chin=1.05, tuft=.007)
who('mauro', face=.99, jaw=1.05, open_=.94, slant=.4, nose=.98, bridge=1.1, lips=.92, thick=1.05, brow=.2, bone=1.15, smile=.3, chin=1.05, tuft=.009)

# whoever the player looks at for long
STARS = ('dario', 'baltazar', 'duarte', 'vip', 'varela')

class Bracos(Folk):
    """What the player sees of himself: rolled sleeves, bare forearms, a watch, hands at rest."""
    headless = True
    def sdf(self, P):
        x = P[:, 0]; M = P.copy(); M[:, 0] = np.abs(x); a = self.limbs(P, M); a = smax(a, .02 - (M - SH) @ ARM, .01); d = cap(M, SH, EL, .064, .054); fl = (M - EL) @ FORE; al = (M - SH) @ ARM; d = smin(d, cap(M, EL, EL + FORE * .06, .054, .052), .02); d = d + folds(P, v(.25, .95, .05), .0026 + .0050 * gate(M, EL, .09), 13) * (np.abs(d) < .05); d = smax(smax(d, fl - .050, .005), .03 - al, .01); q = np.linalg.norm(M - EL - fl[:, None] * FORE, axis=1); d = smin(d, np.maximum(np.abs(q - .0545) - .0060, np.abs(fl - .032) - .021), .004); d = np.maximum(d, -(a - .003))
        g = np.full(len(P), 9., F); near = np.linalg.norm(M - WR, axis=1) < .24
        for right in (True, False):
            m = near & ((x < 0) == right)
            if m.any(): g[m] = mao.hand((M[m] - WR) @ HANDM)  # the game closes them, see src/ops/hands.ts
        q = (M - WR) @ HANDM; r = np.linalg.norm(q[:, 1:], axis=1); wt = np.where(x > 0, np.minimum(cyl(q, (-.040, 0, .020), (-.040, 0, .0345), .0200, .002), np.maximum(np.abs(np.abs(np.hypot(q[:, 0] + .040, q[:, 1]) - .0185) - .0012) - .0010, np.abs(q[:, 2] - .0350) - .0015)), 9); st = np.where(x > 0, np.maximum(np.abs(np.hypot(q[:, 1] / 1.10, q[:, 2]) - .0282) - .0028, np.abs(q[:, 0] + .040) - .0100), 9)
        d_ = np.stack([smin(a, g, .012), d, wt, st]).astype(F); i = d_.argmin(0); return d_[i, np.arange(len(P))], np.array([SKIN, TOP, METAL, STRAP])[i]
    def limbs(self, P, M):
        """Forearms with muscle, a flat wrist, tendons inside it and veins under the skin."""
        a = super().limbs(P, M); q = (M - WR) @ HANDM; x, y, z = q.T; low = sm(-.02, -.06, x) * sm(-.24, -.16, x); a = a + .0022 * g1(x, -.035, .045) * np.clip(np.abs(z) / .02, 0, 1)
        a = a - .0011 * (g1(y, .004, .0026) + g1(y, -.005, .0026)) * (z < -.008) * sm(-.095, -.02, x); ve = 0
        for y0, sl, f, k in ((.010, .05, 38, 1.), (-.012, -.06, 31, 3.), (.002, .16, 44, 5.)): ve = np.maximum(ve, g1(y, y0 + sl * (x + .1) + .004 * np.sin(x * f + k) + .0015 * np.sin(x * f * 2.7), .0022))
        return a - .0010 * ve * low * (z > 0) + .00014 * np.abs(noise(P * 520)) + .0005 * noise(P * 60)
    def focus(self, V):
        """Most of the picture goes to the hands, less to the forearms, little to the sleeves."""
        M = V.copy(); M[:, 0] = np.abs(M[:, 0]); s = np.sign(V[:, 0])[:, None] * v(1, 0, 0) + v(0, 1, 1); t = (M - WR) @ FORE; k = 1 + 1.9 * sm(-.05, -.005, t) - .62 * sm(-.20, -.26, t); return (WR + (M - WR) * k[:, None]) * s
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); M = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); k = part == SKIN; q = (M[k] - WR) @ HANDM; nz = np.stack([np.sign(P[k, 0]) * n[k][:, 0], n[k][:, 1], n[k][:, 2]], 1) @ np.asarray(HANDM)[:, 2]
        co, ro = mao.paint(q.astype(F), nz, self.skin, fbm(P[k] * 14, 4), fbm(P[k] * 90 + 5, 3)); c[k] = np.clip(co * (.50 + .55 * np.clip(ao[k] * 1.2, 0, 1))[:, None], 0, 1); r[k] = ro; m[:] = (part == TOP) * 1.; return c, r, m

if __name__ == '__main__':
    kind, out = sys.argv[1:3]; q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
    for k in STARS: CAST[k]['mag'] = 2.4
    if kind.startswith('cabeca:'): o = Folk(**CAST[kind[7:]]); build(o, (-.24, 1.40, -.24), (.24, 1.90, .24), .0026 * q, 16000, 1024, out)
    elif kind.startswith('corpo:'): build(Folk(**CAST[kind[6:]]), (-.75, -.01, -.27), (.75, 1.90, .27), .0034 * q, 25000, 1024, out)
    elif kind == 'bracos': build(Bracos(top='farda', topc=(.115, .125, .105), skin=(.088, .044, .026), watch=True), (-.75, .85, -.14), (.75, 1.52, .18), .0013 * q, 30000, int(2048 / q), out, BONES)
    else: o = Folk(**CAST[kind]); build(o, (-.75, -.01, -.27), (.75, 1.90, .27), .0034 * q, 32000 if kind in STARS else 26000, int((1536 if kind in STARS else 1024) / max(1, q * .75)), out, BONES)
