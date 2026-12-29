"""The face of Dário, sculpted anew: a real man, drawn a little stronger than life. Eyes and lips stay where the game moves them (FACE in src/ops/surface.ts)."""
from sdfkit import *
import folk
from folk import Folk, table, g1, SKIN, HY, ZF, ZC, ZB
folk._hh = np.interp(folk._ha, np.radians([0, 14, 26, 36, 44, 50, 56, 62, 68, 74, 80, 96, 110, 122, 138, 160, 180]), [1.7700, 1.7702, 1.7690, 1.7650, 1.7560, 1.7440, 1.7330, 1.7230, 1.7050, 1.6900, 1.6900, 1.7180, 1.7050, 1.6550, 1.6280, 1.6150, 1.6120])
XJ = [.0160, .0310, .0405, .0470, .0520, .0556, .0586, .0610, .0634, .0660, .0680, .0690, .0692, .0695, .0704, .0712, .0700, .0620]
ZJ = [.0520, .0720, .0815, .0862, .0868, .0850, .0868, .0885, .0868, .0818, .0790, .0790, .0815, .0852, .0868, .0852, .0795, .0660]
PJ = [1.95, 1.95, 1.95, 1.95, 1.98, 2.0, 2.0, 2.0, 2.02, 2.08, 2.16, 2.26, 2.36, 2.44, 2.48, 2.46, 2.40, 2.30]
TURN = rot(x=37, y=-28, z=51); TURN2 = rot(x=-63, y=19, z=24)
class Cara(Folk):
    def __init__(self, **k): super().__init__(**k); self.T = table(np.array(HY), np.array(ZJ), np.array(XJ), np.array(ZC), np.array(ZB), np.array(PJ))
    def cheek(self, X, Y):
        """Upper edge of the beard, as a barber leaves it."""
        edge = np.interp(X, [0, .010, .020, .028, .036, .046, .056, .064, .070], [1.6290, 1.6290, 1.6330, 1.6425, 1.6470, 1.6500, 1.6590, 1.6780, 1.7000]); return Y - edge
    def lipline(self, X):
        a, up = self.traits()['lip']; t = np.clip(X / a, 0, 1.4); ym = 1.6364 + .0006 * np.cos(np.pi * np.clip(t, 0, 1)) + up * t ** 2; body = np.clip(1 - np.clip(t, 0, 1) ** 2.2, 0, 1)
        yu = ym + .0088 * self.lips * (body ** .85 * (1 - .16 * g1(X, 0, .0030) + .07 * g1(X, .0060, .0035))); yl = ym - .0108 * self.lips * np.clip(1 - np.clip(t, 0, 1) ** 2.0, 0, 1) ** .80; return ym, yu, yl, t
    def head(self, P, M, add):
        near = P[:, 1] > 1.40
        if not near.any(): return
        p, m = P[near], M[near]; X, Y, Z = m.T; fr = sm(.012, .045, Z); G = lambda c, r: np.exp(-(((m - v(*c)) / v(*r)) ** 2).sum(1))
        cran = ell(p, (0, 1.7470, -.0130), (.0735, .0745, .0935)); face = self.loft(X, np.clip(Y, 1.586, 1.79), Z); e = np.maximum(1.586 - Y, Y - 1.782); face = np.where(e > 0, np.hypot(np.maximum(face, 0), np.maximum(e, 0)) + np.minimum(face, 0) * (Y < 1.6), face); h = smin(cran, face, .016)
        # planes of the face: brow ridge, sockets, cheekbones and the hollow under them, temples, jaw, chin
        h = h - .0054 * G((.0240, 1.7195, .080), (.0200, .0068, .030)) - .0018 * G((0, 1.7200, .088), (.010, .008, .03)) + .0016 * G((0, 1.7120, .085), (.010, .006, .03))
        h = h + 0.0052 * G((.0325, 1.7060, .070), (.0170, .0085, .03)) + .0042 * G((.0165, 1.7000, .075), (.0062, .0095, .03)) + 0.0004 * G((.0330, 1.6900, .072), (.0160, .0065, .03))
        h = h - .0050 * G((.0490, 1.6840, .052), (.0160, .0110, .028)) + .0042 * G((.0480, 1.6590, .050), (.0130, .0150, .030)) + .0034 * G((.0660, 1.7280, .035), (.02, .020, .024)) - .0024 * G((.0560, 1.6200, .018), (.016, .012, .022)) - .0028 * G((0, 1.6020, .085), (.0150, .0095, .02)) + .0022 * G((0, 1.6175, .088), (.0200, .0045, .02)) - .0012 * G((0, 1.7520, .084), (.030, .014, .03))
        # fold beside the mouth, soft
        a = np.stack([X - .0210, Y - 1.6630], 1); ba = np.array([.0325 - .0210, 1.6390 - 1.6630]); k = np.clip(a @ ba / (ba @ ba), 0, 1); q = np.linalg.norm(a - k[:, None] * ba, axis=1); side = np.sign(a[:, 0] * ba[1] - a[:, 1] * ba[0]); f_ = np.maximum(np.sin(np.pi * np.clip(k * .9 + .08, 0, 1)), 0) ** .7; h = h + fr * .0013 * f_ * (np.exp(-(q / .0030) ** 2) - .9 * np.exp(-((q - .0075) / .0060) ** 2) * (side < 0))
        # the muzzle under the nose
        h = h - .0022 * G((0, 1.6400, .088), (.026, .016, .02))
        # nose: bridge with flat sides, tip, wings, a floor with two openings
        n = cap(p * v(.86, 1, 1), (0, 1.7090, .0772), (0, 1.6720, .0955), .0060, .0072); n = smin(n, ell(p, (0, 1.6668, .0968), (.0112, .0092, .0098)), .010); n = smin(n, cap(p, (0, 1.6618, .0985), (0, 1.6560, .0890), .0036, .0046), .006); h = smin(h, n, .0125)
        w = ell(m, (.0142, 1.6622, .0878), (.0072, .0076, .0112), rot(y=-24, x=12)); h = smin(h, w, .0052); d = np.hypot((X - .0140) / .0098, (Y - 1.6622) / .0104); h = h + fr * .0011 * np.exp(-((d - 1.02) / .16) ** 2) * sm(1.6600, 1.6690, Y) * sm(.074, .084, Z) * sm(.0070, .0120, X)
        h = smax(h, -ell(m, (.0082, 1.6555, .0915), (.0046, .0036, .0068), rot(y=20, x=-18)), .0020)
        # lips
        ym, yu, yl, t = self.lipline(X); mz = sm(.055, .075, Z); body = np.clip(1 - np.clip(t, 0, 1) ** 2.4, 0, 1) ** .9; h = h + mz * (.0010 * g1(X, 0, .0030) - .0007 * g1(X, .0060, .0026)) * sm(1.6555, 1.6520, Y) * sm(1.6435, 1.6465, Y)
        su = np.clip((Y - ym) / np.maximum(yu - ym, 5e-4), 0, 1.25); sl = np.clip((ym - Y) / np.maximum(ym - yl, 5e-4), 0, 1.35); pu = np.maximum(np.cos(np.pi / 2 * np.clip(su / 1.25, 0, 1)), 0) ** .9 * (.62 + .38 * np.sin(np.pi * np.clip(su, 0, 1))); pl = np.maximum(np.cos(np.pi / 2 * np.clip(sl / 1.35, 0, 1)), 0) ** .8 * (.55 + .45 * np.sin(np.pi * np.clip(sl * .9, 0, 1)))
        h = h - mz * body * np.where(Y >= ym, .0046 * pu, .0058 * pl * (1 - .08 * g1(X, 0, .0035))); h = h - mz * .00045 * g1(Y, yu + .0003, .0010) * body
        h = h + mz * .0030 * np.exp(-((Y - ym) / .0011) ** 2) * sm(1.08, .90, t) + mz * .0024 * g1(X, .0262, .0036) * g1(Y, ym, .0045) + mz * .0016 * g1(Y, yl - .0032, .0036) * g1(X, 0, .017)
        # eyes: the ball lies in a hollow, the lids are drawn over it, and a fold runs above
        c, r = self.eyes(); u, l, s = self.lids(X, Y); ball = np.linalg.norm(m - c, axis=1); a_ = .0135 * self.eye; op = np.minimum(np.minimum(u - Y, Y - l), (1 - np.abs(s)) * a_)
        flesh = self.flesh(m); h = smax(h, -np.maximum(np.maximum(ball - r - .0011, -(op + .0022)), c[2] + .0010 - Z), .0014); body_ = np.minimum(ball - r, flesh)
        out_ = .0017 - .0004 * sm(1.6985, 1.6940, Y) - .0008 * sm(.70, 1.05, np.abs(s)) - .0062 * sm(.0025, .0105, -op - .0025); lid = smax(smax(body_ - out_, op * .95, .0009), (c[2] - .0065 - Z) * .9, .0040); h = smin(h, lid, .0050 + .0030 * sm(1.6990, 1.6930, Y))
        cr = u + .0040 + .0012 * np.abs(s) ** 2; h = h + fr * .0012 * np.exp(-((Y - cr) / .0009) ** 2) * sm(1.20, .80, np.abs(s)) - fr * .0011 * g1(Y, cr + .0034, .0028) * sm(1.3, .8, np.abs(s)); lo = l - .0062; h = h + fr * .0002 * np.exp(-((Y - lo) / .0012) ** 2) * sm(1.0, .4, np.abs(s))
        # ears
        R_ = rot(x=-10, y=12, z=-5); e = (m - v(.0690, 1.6920, -.0120)) @ R_ * 1.16; A, B_, C_ = e.T; ang = np.arctan2(B_, -C_); er = np.hypot(B_ / 1.72, C_); rim = np.hypot(er - .0152, A - .0048 - .0020 * np.sin(ang)) - .0026; rim = rim + .010 * sm(.003, .011, C_) * sm(.016, .004, B_) * sm(-.030, -.020, B_); plate = ell(e, (.0030, 0, 0), (.0036, .0262, .0158)); q = smin(plate, rim, .0030); anti = np.hypot(np.hypot(B_ / 1.55 + .001, C_ - .0008) - .0092, A - .0062) - .0019; anti = anti + .012 * sm(.0015, .0060, C_); q = smin(q, anti, .0026); q = smin(q, ell(e, (.0030, -.0262, .0030), (.0036, .0082, .0076)), .0045); q = smax(q, -ell(e, (.0072, -.0030, .0026), (.0060, .0115, .0082)), .0022); q = smin(q, ell(e, (.0040, -.0030, .0118), (.0034, .0056, .0034)), .0026); q = smin(q, ell(e, (-.004, 0, .002), (.0080, .0200, .0090)), .006); h = smin(h, q, .0052)
        # neck, with its two cords and the apple
        nk = cap(p, (0, 1.44, -.0250), (0, 1.640, -.0270), .0610, .0530); nk = smin(nk, cap(m, (.0545, 1.6550, -.0260), (.0110, 1.4900, .0330), .0080, .0100), .018); h = smin(h, nk, .016); h = smin(h, ell(p, (0, 1.5550, .0315), (.0075, .0120, .0085)), .018)
        # a beard and hair so short that they only lift the skin
        th = np.arctan2(X, Z + .012); line = np.interp(th, folk._ha, folk._hh); ear = np.linalg.norm((m - v(.0735, 1.692, -.0105)) / v(.016, .036, .023), axis=1); ear = sm(.90, 1.12, ear); hair = sm(-.001, .005, Y - line) * ear; bd = self.stubble(m); h = h - .0011 * hair - .0009 * bd
        out = np.full(len(P), 9., F); out[near] = h; add(out, SKIN)
    def stubble(self, m):
        X, Y, Z = m.T; ym, yu, yl, t = self.lipline(X); chin = sm(.0010, -.0020, self.cheek(X, Y)) * sm(1.578, 1.592, Y) * sm(-.010, .004, Z); must = sm(-.0002, .0012, Y - yu - .0010) * sm(.0010, -.0006, Y - (yu + .0085 - .10 * np.maximum(X - .010, 0))) * sm(.0330, .0300, X) * (.55 + .45 * sm(.0006, .0030, X)) * (Z > .05); side = sm(.0232, .0255, X) * sm(.0350, .0330, X) * sm(1.6290, 1.6320, Y) * sm(1.6480, 1.6450, Y) * (Z > .04); lip = sm(.0010, -.0004, np.maximum(Y - yu, yl - Y)) * (t < 1.02); under = sm(.0065, .0045, X) * 0; clean = 1 - sm(.0090, .0060, X) * 0
        return np.clip(np.maximum(np.maximum(chin, must), side) * (1 - lip), 0, 1)
