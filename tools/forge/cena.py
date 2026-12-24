"""Things that only the stories need: a hut, a chest and its lid, a fire, a sack, a basket, a suitcase, a clock and a film camera.
`python cena.py <name|all> <out/%.glb>`"""
import sys
from props import *
from sdfkit import *

def hsh(k): return (np.sin(k * 127.1 + 11.7) * 43758.5453) % 1

class Hut(Thing):
    """Mud over wattle, under a hood of grass. The door looks along +z; inside it is dark."""
    coat = (.34, .20, .115); scale = 1.6; chip = 9; dirt = .55; soil = (.24, .15, .09)
    COL = {CLOTH_: (.33, .235, .115), WOOD_: (.15, .095, .055), RUBBER: (.012, .009, .007)}; ROUGH = {**Thing.ROUGH, PAINT: .95, CLOTH_: .97, WOOD_: .92}
    def sdf(self, P):
        x, y, z = P.T; w = .030 * fbm(P * 1.7, 3) + .006 * noise(P * 22); q = np.stack([x, y, z], 1)
        b = box(q, (0, .98, 0), (1.62, 1.02, 1.28), .16) + w; hole = box(P, (0, .95, 0), (1.46, 1.10, 1.12), .10); way = box(P, (0, .80, 1.3), (.40, .84, .5), .05) + .012 * noise(P * 6); win = box(P, (-1.02, 1.22, 1.3), (.17, .15, .5), .03)
        wall = smax(smax(smax(b, -hole, .02), -way, .03), -win, .02)
        # poles of the door and the ends of the beams
        fr = np.min([cap(P, (-.43, -.05, 1.30), (-.42, 1.70, 1.30), .038), cap(P, (.43, -.05, 1.30), (.44, 1.70, 1.31), .036), cap(P, (-.56, 1.69, 1.31), (.57, 1.71, 1.30), .034), box(P, (-1.02, 1.05, 1.31), (.22, .022, .03), .008)] + [cap(P, (xx, 1.86, -1.62), (xx, 1.86, 1.62), .036) for xx in (-1.40, -.5, .5, 1.40)], 0)
        fr += .006 * noise(P * v(30, 5, 30))
        # the roof falls to all four sides; bundles overlap like tiles and end in a ragged fringe
        a = smax(np.abs(x) * .80 - .34, np.abs(z) * 1.02, .22); row = (a * 2.6) % 1; top = 3.16 - .80 * a - .055 * fbm(P * 2.2, 2) + .040 * row + .012 * noise(P * v(20, 6, 20)); th = .15; edge = a - 1.62 - .09 * noise(np.stack([x * 6, 0 * y, z * 6], 1)) - .05 * noise(np.stack([x * 15, 0 * y, z * 15], 1))
        loft = np.maximum(np.maximum((y - top) * .78, 1.90 - y), np.maximum(np.abs(x) - 1.50, np.abs(z) - 1.16)); roof = np.minimum(np.maximum(np.maximum((y - top) * .78, (top - th * 1.9 - y) * .78), edge * .8), loft); knot = np.minimum(cap(P, (-.42, 3.12, 0), (.42, 3.12, 0), .095), box(P, (0, 3.12, 0), (.05, .13, .13), .04)) + .010 * noise(P * v(12, 24, 24)); self._row = row
        dark = np.maximum(hole + .02, -way * 0 - 9) if False else np.full_like(x, 9)
        return layers([(wall, PAINT), (np.minimum(roof, knot), CLOTH_), (fr, WOOD_), (dark, RUBBER)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; t = part == CLOTH_; s = noise(P * v(70, 6, 70)); a = np.maximum(np.abs(x) * .80 - .34, np.abs(z) * 1.02); c[t] = (np.array((.33, .235, .115)) * (.62 + .55 * hsh(np.floor(a[t] * 3.3))[:, None] * .5 + .35 * s[t][:, None]) + .03 * fbm(P[t] * 3, 2)[:, None]) * (.5 + .5 * ao[t])[:, None]
        p = part == PAINT; k = np.abs(fbm(P * 3.1, 3)); c[p] *= (1 - .55 * sm(.030, .004, k[p]) * (fbm(P[p] * 1.3 + 5, 2) > .02))[:, None]; hand = noise(P * v(9, 30, 9)); c[p] *= (1 + .10 * hand[p])[:, None]; inside = p & (np.maximum(np.abs(x) - 1.50, np.abs(z) - 1.16) < 0); c[inside] *= .22; return np.clip(c, 0, 1), r, m
    size = ((-2.60, -.06, -2.05), (2.60, 3.42, 2.05), .036, 6200)

class Chest(Thing):
    """The grandfather's chest without its lid; it opens towards +z."""
    scale = .5; dirt = .22; COL = {WOOD_: (.20, .092, .040), STEEL_: (.13, .105, .080), CLOTH_: (.24, .020, .016)}; METAL = {**Thing.METAL, STEEL_: .6}; ROUGH = {**Thing.ROUGH, WOOD_: .55, STEEL_: .52}
    H = v(.475, .205, .270)
    def irons(self, P, h):
        x, y, z = P.T; q = np.abs(P * v(1, 0, 1)); return [np.minimum(np.abs(q[:, 0] - .300), np.abs(q[:, 0] - h[0])) - .022]
    def sdf(self, P):
        x, y, z = P.T; h = self.H; c = v(0, h[1] + .02, 0); b = box(P, c, h, .006); b = smax(b, -box(P, c + v(0, .05, 0), h - v(.020, .028, .020), .004), .002) + .0022 * (np.abs(((y - .02) / .1366) % 1 - .5) > .485) - .0008 * noise(P * v(8, 90, 90))
        out = box(P, c, h, .006); k = np.abs(P - c); st = np.maximum(np.maximum(out - .0045, -out - .003), np.minimum(np.abs(np.abs(x) - .300) - .021, np.maximum(h[0] - .040 - np.abs(x), 0) + np.maximum(h[2] - .040 - np.abs(z), 0) - .001)); st = np.maximum(st, y - .428)
        lock = np.minimum(box(P, (0, .335, .276), (.052, .062, .006), .008), box(P, (0, .405, .282), (.018, .030, .010), .004)); lock = np.maximum(lock, -np.minimum(cyl(P, (0, .335, .26), (0, .335, .30), .008), box(P, (0, .322, .282), (.0035, .013, .02), .001)))
        nails = np.min([np.linalg.norm(np.abs(P - v(0, 0, 0)) * v(1, 0, 1) + P * v(0, 1, 0) - v(.300, yy, .275), axis=1) - .0065 for yy in (.07, .16, .26, .36)], 0); foot = np.min([box(np.abs(P) * v(1, 0, 1) + P * v(0, 1, 0), (.42, .010, .22), (.035, .012, .035), .004)], 0)
        ring = np.maximum(torus(np.stack([np.abs(x), y, z], 1), (.500, .235, 0), .052, .0075, 0), y - .262); cloth = box(P, (0, .062, 0), (.452, .020, .247), .010) + .010 * fbm(P * 9, 3) + .004 * noise(P * 30)
        return layers([(np.minimum(b, foot), WOOD_), (np.min([st, lock, nails, ring], 0), STEEL_), (cloth, CLOTH_)])
    size = ((-.57, -.004, -.29), (.57, .45, .31), .0068, 3600)

class ChestLid(Chest):
    """Its lid. It turns about x, which runs along the hinge at the back."""
    dirt = .04
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot((z - .27) * .62, y + .02) ; dome = np.maximum(np.maximum(r - .188, np.abs(x) - .478), np.maximum(-y, np.abs(z - .27) - .274)); inner = np.maximum(np.maximum(r - .170, np.abs(x) - .458), np.abs(z - .27) - .254); a = np.arctan2(z - .27, y + .06); d = smax(dome, -inner, .002) + .0022 * (np.abs((a / .34) % 1 - .5) > .485) - .0008 * noise(P * v(8, 90, 90))
        st = np.maximum(np.maximum(np.maximum(r - .1925, -(r - .184)), np.maximum(-y, np.abs(z - .27) - .278)), np.minimum(np.abs(np.abs(x) - .300) - .021, np.abs(np.abs(x) - .462) - .020)); rim = np.maximum(np.maximum(box(P, (0, .012, .27), (.482, .012, .278), .003), -box(P, (0, .012, .27), (.460, .05, .256), .003)), -9.); hasp = np.minimum(box(P, (0, .020, .552), (.020, .045, .005), .004), box(P, (0, -.012, .556), (.012, .020, .008), .003))
        return layers([(d, WOOD_), (np.min([st, rim, hasp], 0), STEEL_)])
    size = ((-.50, -.045, -.02), (.50, .185, .575), .0066, 2600)

class Bonfire(Thing):
    """Stones in a ring, and branches that lean on each other over their own ash."""
    scale = .6; dirt = .1; COL = {PAINT: (.17, .16, .15), WOOD_: (.085, .050, .030), RUBBER: (.035, .032, .030)}; ROUGH = {**Thing.ROUGH, PAINT: .95, RUBBER: 1.}; chip = 9
    def sdf(self, P):
        x, y, z = P.T; st = np.full(len(x), 9., F)
        for i in range(11): a = i * 2 * np.pi / 11 + .13 * np.sin(i * 5.1); s = .095 + .035 * hsh(i); st = np.minimum(st, ell(P, (.56 * np.cos(a), s * .52, .56 * np.sin(a)), (s * 1.15, s * .82, s), rot(y=-np.degrees(a) + 40 * hsh(i + 3))))
        st += .012 * fbm(P * 11, 3); lg = []
        for i in range(8): a = i * 2 * np.pi / 8 + .3 * np.sin(i * 3.7); l = .44 + .10 * hsh(i + 9); lg.append(cap(P, (l * np.cos(a), .03, l * np.sin(a)), (-.07 * np.cos(a + .6), .46 + .13 * hsh(i + 5), -.07 * np.sin(a + .6)), .034, .024))
        lg.append(cap(P, (-.42, .05, .10), (.38, .06, -.16), .045, .036)); wood = np.min(lg, 0) + .007 * noise(P * v(26, 26, 26)); ash = np.maximum(np.hypot(x, z) - .47, y - .040 + .05 * np.hypot(x, z) - .012 * fbm(P * 9, 3)); return layers([(st, PAINT), (wood, WOOD_), (np.maximum(ash, -y), RUBBER)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); w = part == WOOD_; k = np.clip(np.hypot(P[:, 0], P[:, 2]) / .40, 0, 1); c[w] = c[w] * (.25 + .9 * k[w] ** 2)[:, None]; e = (part == RUBBER) & (np.hypot(P[:, 0], P[:, 2]) < .34) & (fbm(P * 16, 3) > -.05); c[e] = v(.55, .13, .02); return np.clip(c, 0, 1), r, m
    size = ((-.72, -.004, -.72), (.72, .66, .72), .0125, 3400)

class Sack(Thing):
    """A sack of maize, tied at the neck. It stands on its bottom."""
    scale = .5; dirt = .30; COL = {CLOTH_: (.40, .30, .17), WOOD_: (.20, .13, .07)}
    def sdf(self, P):
        x, y, z = P.T; q = P * v(1, 1, 1.28); b = smin(box(q, (0, .33, 0), (.19, .31, .17), .13), ell(q, (.02, .20, 0), (.25, .20, .23)), .10); neck = cap(P, (.0, .60, 0), (.03, .74, .01), .052, .070); b = smin(b, neck, .07); a = np.arctan2(z, x); b += .010 * fbm(P * 7, 3) + .010 * np.sin(a * 9 + 3 * noise(P * 4)) * sm(.45, .68, y) + .0022 * np.sin(y * 300) * np.sin(a * 60)
        return layers([(b, CLOTH_), (torus(P, (.005, .655, 0), .056, .010) + .001 * np.sin(a * 40), WOOD_)])
    size = ((-.29, -.004, -.24), (.29, .82, .24), .0082, 2200)

class Basket(Thing):
    """Woven, and full of fruit. It is as good on a head as on a table."""
    scale = .4; dirt = .06; COL = {WOOD_: (.40, .27, .12), CLOTH_: (.5, .3, .1), RUBBER: (.02, .02, .02)}; ROUGH = {**Thing.ROUGH, CLOTH_: .5}
    FR = [(0, .150, 0, .066, 0), (.12, .150, .03, .058, 1), (-.11, .150, .06, .060, 0), (.03, .150, -.13, .060, 2), (-.06, .150, .155, .055, 1), (.12, .150, .15, .056, 0), (.16, .150, -.09, .056, 2), (-.12, .150, -.10, .058, 1), (.04, .220, .05, .055, 0), (-.05, .215, -.03, .054, 2), (.06, .215, -.07, .050, 1), (-.17, .148, -.02, .048, 0)]
    INK = np.array([(.62, .17, .025), (.70, .46, .035), (.12, .24, .035)], F)
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); a = np.arctan2(z, x); R = .175 + .42 * y + .010 * np.sin(a * 5); w = np.abs(r - R) * .92 - .0065 + .0055 * np.sin(y * 210 + np.pi * (np.floor(a * 26 / np.pi) % 2)) ; w = np.maximum(w, np.maximum(y - .150, .004 - y)); fl = np.maximum(np.abs(y - .010) - .008, r - .182); rim = torus(P, (0, .152, 0), .240, .0135) + .003 * np.sin(a * 60 + y * 200)
        f = np.stack([ell(P, (fx, fy, fz), (s, s * .92, s * 1.08)) for fx, fy, fz, s, _ in self.FR]); self._f = np.array([k for *_, k in self.FR])[f.argmin(0)]; ban = []
        for i in range(4): c = v(-.02 + .028 * i, .235, .10); q = local(P, c, rot(y=20 + 9 * i, x=-18)); g = np.hypot(q[:, 2], q[:, 1] + .13); ban.append(np.maximum(np.hypot(g - .145, q[:, 0]) - .019, np.abs(np.arctan2(q[:, 2], q[:, 1] + .13)) - .62))
        self._b = np.min(ban, 0) < f.min(0); return layers([(np.min([w, fl, rim], 0), WOOD_), (np.minimum(f.min(0), np.min(ban, 0)), CLOTH_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); self.sdf(P); g = part == CLOTH_; c[g] = np.where(self._b[g][:, None], v(.72, .52, .05), self.INK[self._f[g]]) * (.55 + .5 * ao[g] + .16 * fbm(P[g] * 22, 2))[:, None]; return np.clip(c, 0, 1), r, m
    size = ((-.27, -.002, -.27), (.27, .31, .27), .0062, 3400)

class Suitcase(Thing):
    """A small case of brown card with tin corners, standing on its long side."""
    scale = .4; dirt = .14; COL = {LEATHER: (.17, .078, .036), STEEL_: (.40, .36, .28), RUBBER: (.05, .025, .015)}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .205, 0), (.300, .200, .088), .022); b = np.maximum(b, .0025 - np.abs(z)) + .0012 * fbm(P * 30, 2); st = np.maximum(b - .0030, np.abs(np.abs(x) - .185) - .017); q = np.abs(P - v(0, .205, 0)) - v(.300, .200, .088); co = np.maximum(b - .0042, np.maximum(-.050 - q[:, 0], -.050 - q[:, 1]))
        la = box(np.stack([np.abs(x), y, z], 1), (.185, .408, 0), (.022, .008, .030), .003); hd = np.maximum(torus(P * v(1, 1, 1), (0, .405, 0), .055, .0085, 2), .400 - y); return layers([(b, LEATHER), (np.minimum(st, hd), RUBBER), (np.minimum(co, la), STEEL_)])
    size = ((-.32, -.002, -.10), (.32, .475, .10), .0062, 1900)

class WallClock(Thing):
    """A clock for a drawing room: round face, and a box below for the pendulum. It hangs on the wall behind it (-z). The hands are not part of it."""
    scale = .5; dirt = .02; COL = {WOOD_: (.115, .048, .022), LIGHT: (.66, .60, .46), STEEL_: (.52, .36, .12), RUBBER: (.015, .012, .010)}; ROUGH = {**Thing.ROUGH, WOOD_: .34, LIGHT: .7, STEEL_: .28}; METAL = {**Thing.METAL, STEEL_: .9}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, y); a = np.arctan2(y, x); case = smin(cyl(P, (0, 0, -.06), (0, 0, .030), .205, .012), box(P, (0, -.300, -.015), (.118, .200, .045), .010), .02); case = np.maximum(case, -np.maximum(r - .168, .012 - z)); case = np.maximum(case, -box(P, (0, -.330, .05), (.085, .125, .045), .004)); top = np.minimum(ell(P, (0, .215, -.01), (.085, .045, .035)), box(P, (0, -.515, -.015), (.075, .030, .040), .014)); bez = torus(P, (0, 0, .030), .176, .011, 2)
        face = np.maximum(r - .172, np.abs(z - .008) - .005); pen = np.minimum(cap(P, (0, -.20, .015), (0, -.36, .015), .0035), cyl(P, (0, -.375, .010), (0, -.375, .020), .036, .003)); hub = cyl(P, (0, 0, 0), (0, 0, .034), .009); return layers([(np.minimum(case, top), WOOD_), (face, LIGHT), (np.min([bez, pen, hub], 0), STEEL_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, _ = P.T; f = part == LIGHT; q = np.hypot(x, y); a = np.arctan2(x, y) / (2 * np.pi) * 12; k = np.abs((a + .5) % 1 - .5) * q * 2 * np.pi / 12; k5 = np.abs((a * 5 + .5) % 1 - .5) * q * 2 * np.pi / 60; big = np.abs(np.round(a) % 3) < .1
        ink = f & (((k < np.where(big, .0068, .0036)) & (q > .110) & (q < .143)) | ((k5 < .0012) & (q > .149) & (q < .156)) | (np.abs(q - .1575) < .0009) | (np.abs(q - .1475) < .0008)); c[ink] = (.02, .016, .012); return c, r, m
    size = ((-.225, -.56, -.075), (.225, .27, .048), .0056, 2800)

class FilmCamera(Thing):
    """A film camera of long ago: a box, two reels above it and a brass lens looking along +z. It sits as well on a shoulder as on a tripod."""
    coat = (.040, .042, .045); scale = .4; dirt = .10; COL = {STEEL_: (.42, .42, .40), LIGHT: (.46, .31, .10), GLASS_: (.02, .03, .05), LEATHER: (.13, .06, .03)}; METAL = {**Thing.METAL, LIGHT: .9}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .105, 0), (.062, .098, .150), .010); b = np.minimum(b, box(P, (.066, .105, .02), (.006, .070, .090), .004)); reel = lambda c, r: np.maximum(np.maximum(np.hypot(y - c[1], z - c[2]) - r, np.abs(x) - .026), -np.maximum(np.minimum(np.min([np.hypot(y - c[1] - r * .58 * np.sin(t), z - c[2] - r * .58 * np.cos(t)) for t in np.arange(5) * 2 * np.pi / 5], 0) - r * .24, 9), .016 - np.abs(x)))
        a, c = (0, .295, -.072), (0, .295, .098); rl = np.minimum(reel(a, .096), reel(c, .076)); hub = np.minimum(cyl(P, (-.034, a[1], a[2]), (.034, a[1], a[2]), .016), cyl(P, (-.034, c[1], c[2]), (.034, c[1], c[2]), .016)); arm = np.minimum(box(P, (0, .215, -.05), (.014, .06, .018), .004), box(P, (0, .215, .075), (.014, .06, .018), .004))
        ln = np.min([cyl(P, (0, .105, .14), (0, .105, .215), .036, .003), cyl(P, (0, .105, .205), (0, .105, .245), .046, .003), cyl(P, (0, .105, .165), (0, .105, .176), .042, .002)], 0); ln = np.maximum(ln, -np.maximum(np.hypot(x, y - .105) - .038, .232 - z)); gl = np.maximum(np.linalg.norm(P - v(0, .105, .200), axis=1) - .040, np.hypot(x, y - .105) - .037)
        cr = np.minimum(cyl(P, (.070, .085, -.055), (.092, .085, -.055), .010), np.minimum(cap(P, (.090, .085, -.055), (.094, .045, -.030), .006), cap(P, (.094, .045, -.030), (.122, .045, -.030), .009))); vf = np.minimum(cyl(P, (-.080, .150, -.170), (-.080, .150, .090), .015, .002), cyl(P, (-.080, .150, -.185), (-.080, .150, -.160), .024, .003)); hold = np.minimum(cap(P, (0, .385, -.05), (0, .385, .07), .010), np.minimum(cap(P, (0, .385, -.05), (0, .29, -.072), .007), cap(P, (0, .385, .07), (0, .29, .098), .007)))
        return layers([(np.min([b, arm, vf], 0), PAINT), (np.min([rl, hub, cr], 0), STEEL_), (ln, LIGHT), (gl, GLASS_), (hold, LEATHER)])
    size = ((-.115, -.002, -.20), (.13, .41, .255), .0058, 3200)

class Ngoma(Thing):
    """A tall drum cut from one trunk, with a skin that is pegged to it. It stands on its foot."""
    scale = .5; dirt = .18; COL = {WOOD_: (.24, .105, .045), CLOTH_: (.62, .50, .34), LEATHER: (.14, .065, .030)}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); a = np.arctan2(z, x); R = .150 - .055 * sm(.95, .20, y) + .040 * sm(.16, .0, y) + .004 * np.sin(y * 60) * (np.abs(y - .55) < .10); b = np.maximum((np.abs(r - R + .012) - .012) * .95, np.maximum(y - .92, .002 - y)); band = np.maximum(np.abs(r - R) - .006 - .004 * (np.abs(((a * 12 / np.pi) + (y * 24)) % 1 - .5) < .22), np.abs(y - .55) - .085)
        skin_ = np.minimum(np.maximum(r - .150, np.abs(y - .925) - .004), np.maximum(np.abs(r - .152) - .004, np.abs(y - .885) - .042 - .012 * np.sin(a * 8))); t = (a / (2 * np.pi) * 8) % 1 - .5; pegs = np.linalg.norm(np.stack([t * 2 * np.pi * .155 / 8, (y - .835) * .55, r - .166], 1), axis=1) - .013
        cord = np.maximum(np.abs(r - .158) - .004, np.abs(y - .862 - .010 * np.sin(a * 16)) - .0045); return layers([(np.minimum(b, band), WOOD_), (skin_, CLOTH_), (np.minimum(cord, pegs), LEATHER)])
    size = ((-.20, -.002, -.20), (.20, .945, .20), .0078, 2600)

SET = dict(ngoma=Ngoma, cubata=Hut, arca=Chest, arca_tampa=ChestLid, fogueira=Bonfire, saca=Sack, cesto=Basket, mala=Suitcase, relogio=WallClock, filmadora=FilmCamera)
TEX = dict(cubata=1024, arca=1024, arca_tampa=512, relogio=1024)
if __name__ == '__main__':
    for k in (SET if sys.argv[1] == 'all' else sys.argv[1].split(',')): m = SET[k](); lo, hi, vx, n = m.size; build(m, lo, hi, vx, n, TEX.get(k, 512), sys.argv[2].replace('%', k))
