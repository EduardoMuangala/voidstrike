"""Small things people pick up or drink from. `python props.py cup|flask|vial|ledger|folder|load <out.glb>`"""
import sys
from sdfkit import *

class Prop:
    COL, ROUGH = {}, {}
    def paint(self, P, n, part, ao):
        k = max(self.COL) + 1; C = np.zeros((k, 3), F); R = np.zeros(k, F); M = np.zeros(k, F)
        for i, c in self.COL.items(): C[i] = c; R[i] = self.ROUGH.get(i, .6); M[i] = self.METAL.get(i, 0)
        f = fbm(P * 40, 3); col = C[part] * (1 + .16 * f)[:, None] * (.6 + .45 * ao)[:, None]
        col, rough = self.wear(P, part, col, np.clip(R[part] + .08 * f, .05, 1))
        return np.clip(col, 0, 1), rough, M[part]
    METAL = {}
    def wear(self, P, part, col, rough): return col, rough

def layers(D):
    d = np.stack([a.astype(F) for a, _ in D]); i = d.argmin(0); return d[i, np.arange(d.shape[1])], np.array([p for _, p in D])[i]

class Cup(Prop):
    """Stoneware mug, half full."""
    COL = {0: (.52, .49, .43), 1: (.030, .014, .006), 2: (.10, .17, .22)}; ROUGH = {0: .28, 1: .06, 2: .25}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); wall = np.abs(r - .038 - .0012 * np.sin(y * 40)) - .0026; b = smax(wall, np.maximum(y - .092, .001 - y), .002); b = smin(b, np.maximum(r - .037, np.abs(y - .005) - .004), .004)
        q = np.hypot(np.hypot((x - .040) / .85, y - .048) - .024, z / 1.5) - .0040; q = np.maximum(q, .036 - r); d = smin(b, q, .006)
        return layers([(d, 0), (np.maximum(np.maximum(r - .0365, y - .072), .01 - y), 1)])
    def wear(self, P, part, col, rough):
        band = (part == 0) & (np.abs(P[:, 1] - .060) < .010) & (np.hypot(P[:, 0], P[:, 2]) > .037); col[band] = self.COL[2]; return col, rough
    size = ((-.045, -.002, -.045), (.075, .096, .045), .0011, 1600)

class Flask(Prop):
    """Hip flask with a leather sleeve."""
    COL = {0: (.40, .40, .39), 1: (.075, .032, .014)}; ROUGH = {0: .22, 1: .62}; METAL = {0: 1}
    def sdf(self, P):
        x, y, z = P.T; zz = z - x * x * 3.2; q = np.stack([x, y, zz], 1); d = box(q, (0, .072, 0), (.046, .070, .012), .011); d = smin(d, cap(q, (0, .14, 0), (0, .150, 0), .010), .006)
        c = cyl(q, (0, .149, 0), (0, .168, 0), .0115) + .0006 * np.cos(np.arctan2(x, zz) * 22); arm = np.maximum(np.abs(np.hypot(y - .150, x - .012) - .011) - .0018, np.abs(zz) - .003); s = box(q, (0, .052, 0), (.0478, .046, .0138), .012) - .0004 * noise(P * 260)
        return layers([(np.minimum(np.minimum(d, c), arm), 0), (s, 1)])
    size = ((-.054, -.002, -.018), (.054, .172, .026), .0013, 1800)

class Vial(Prop):
    """Brown bottle with a worn label."""
    COL = {0: (.10, .036, .010), 1: (.46, .43, .35), 2: (.40, .035, .020), 3: (.55, .54, .50)}; ROUGH = {0: .10, 1: .88, 2: .45, 3: .5}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); b = cyl(P, (0, .001, 0), (0, .115, 0), .034, .006); b = smin(b, cyl(P, (0, .10, 0), (0, .145, 0), .013, .002), .022); c = cyl(P, (0, .140, 0), (0, .165, 0), .0165, .002) + .0005 * np.cos(np.arctan2(x, z) * 26)
        l = np.maximum(np.abs(r - .0345) - .0006, np.maximum(np.abs(y - .060) - .030, -z - .012 + .0022 * noise(P * 90)))
        return layers([(b, 0), (l, 1), (c, 3)])
    def wear(self, P, part, col, rough):
        x, y, z = P.T; l = part == 1; a = np.abs(x); red = l & (y > .066) & (y < .086); col[red] = self.COL[2]
        # a warning diamond and lines of print
        dm = l & (np.abs(a + np.abs(y - .050) - .0105) < .0015); tx = l & (np.abs((y * 250) % 1 - .5) < .22) & (y < .040) & (a < .020) & (noise(P * v(420, 30, 1)) > -.25); col[dm | tx] = (.02, .02, .02); return col, rough
    size = ((-.038, -.002, -.038), (.038, .168, .038), .0013, 1700)

class Ledger(Prop):
    """Bound account book with an elastic band."""
    COL = {0: (.045, .014, .012), 1: (.50, .45, .34), 2: (.012, .012, .013), 3: (.40, .27, .09)}; ROUGH = {0: .55, 1: .93, 2: .8, 3: .35}; METAL = {3: .9}
    def sdf(self, P):
        x, y, z = P.T; cov = np.minimum(box(P, (0, .0025, 0), (.090, .0025, .125), .002), box(P, (0, .0385, 0), (.090, .0025, .125), .002)); sp = smax(cyl(P, (-.088, .0205, -.125), (-.088, .0205, .125), .0205), x + .084, .002); cov = smin(cov, sp, .003) - .0003 * noise(P * 300)
        pg = box(P, (.001, .0205, 0), (.086, .0165, .121), .001) + .0004 * np.sin(y * 3600); el = np.maximum(box(P, (.062, .0205, 0), (.004, .0215, .1265), .001), -box(P, (.062, .0205, 0), (.01, .0200, .1255), .001)); co = np.where(y > .02, np.minimum(np.abs(x) * 0 + 9, box(np.abs(P * v(1, 0, 1)) + P * v(0, 1, 0), (.082, .0405, .117), (.010, .0012, .010), .001)), 9)
        return layers([(cov, 0), (pg, 1), (el, 2), (co, 3)])
    size = ((-.115, -.002, -.13), (.095, .044, .13), .0017, 1800)

class Folder(Prop):
    """Card folder, papers sticking out, one stamp."""
    COL = {0: (.34, .235, .115), 1: (.58, .56, .51), 2: (.40, .03, .02)}; ROUGH = {0: .9, 1: .92, 2: .8}
    def sdf(self, P):
        x, y, z = P.T; w = .0016 * np.sin(x * 26) + .0008 * noise(P * 24); q = P - np.stack([0 * x, w, 0 * x], 1); c = np.minimum(box(q, (0, .0014, 0), (.118, .0014, .160), .001), box(q @ rot(z=1.2), (0, .0128, 0), (.118, .0014, .160), .001)); t = box(q, (.121, .0014, .07), (.007, .0014, .035), .001)
        pg = np.minimum(box(q @ rot(y=2.5), (.006, .0070, .004), (.108, .0040, .150), .001), box(q @ rot(y=-3), (.010, .0085, -.004), (.106, .0014, .149), .0008)); return layers([(np.minimum(c, t), 0), (pg, 1)])
    def wear(self, P, part, col, rough):
        x, y, z = P.T; s = (part == 0) & (y > .010) & (np.abs(np.maximum(np.abs(x * .9 + z * .3 - .01) / 3.2, np.abs(z * .9 - x * .3 - .05)) - .012) < .0022) & (noise(P * 160) > -.35); col[s] = self.COL[2]; return col, rough
    size = ((-.125, -.003, -.17), (.132, .022, .17), .0019, 1500)

class Load(Prop):
    """A pallet of crates in a sling, one metre wide."""
    COL = {0: (.20, .115, .055), 1: (.34, .205, .02), 2: (.10, .10, .11)}; ROUGH = {0: .85, 1: .8, 2: .45}; METAL = {2: .8}
    def sdf(self, P):
        x, y, z = P.T; D = []; pal = np.minimum(box(P, (0, .13, 0), (.60, .015, .50), .004), np.minimum(np.minimum(box(P, (-.5, .06, 0), (.05, .06, .50), .004), box(P, (.5, .06, 0), (.05, .06, .50), .004)), box(P, (0, .06, 0), (.05, .06, .50), .004)))
        for c, h in (((-.29, .43, 0), (.28, .28, .44)), ((.29, .40, 0), (.27, .25, .44)), ((-.05, .90, .02), (.36, .19, .34))):
            b = box(P, c, h, .004); q = np.abs(P - v(*c)) - v(*h); fr = np.maximum(b - .014, np.minimum(np.minimum(np.maximum(-.06 - q[:, 0], -.06 - q[:, 1]), np.maximum(-.06 - q[:, 0], -.06 - q[:, 2])), np.maximum(-.06 - q[:, 1], -.06 - q[:, 2]))); pl = b + .004 * (np.abs(((y - c[1]) / .11) % 1 - .5) > .47); D.append(np.minimum(pl, fr))
        d = np.minimum(pal, np.min(D, 0)) - .0015 * noise(P * v(9, 60, 9)); M = np.abs(P * v(1, 0, 1)) + P * v(0, 1, 0); sl = np.maximum(np.abs(np.abs(x) - .30) - .035, np.minimum(np.maximum(np.abs(np.abs(z) - .458) - .006, np.abs(y - .42) - .42), 9)); st = cap(M, (.30, .72, .46), (.02, 1.62, .02), .018); hk = torus(P, (0, 1.66, 0), .05, .016, 2)
        return layers([(d, 0), (np.minimum(sl, st), 1), (hk, 2)])
    size = ((-.64, -.02, -.54), (.64, 1.74, .54), .009, 5200)

# ---------------------------------------------------------------- bigger things that furnish the places
PAINT, STEEL_, RUBBER, GLASS_, WOOD_, RUST, LIGHT, PLASTIC_, LEATHER, CLOTH_ = range(10)
class Thing(Prop):
    """Painted metal, rubber, wood and glass with the wear of outdoor life. `coat` is its main colour."""
    coat = (.20, .22, .20); second = (.42, .30, .05); scale = 1.
    COL = {STEEL_: (.24, .24, .24), RUBBER: (.014, .014, .014), GLASS_: (.012, .016, .018), WOOD_: (.21, .125, .065), RUST: (.15, .06, .025), LIGHT: (.62, .60, .52), LEATHER: (.10, .045, .022)}
    ROUGH = {PAINT: .42, STEEL_: .38, RUBBER: .88, GLASS_: .08, WOOD_: .82, RUST: .92, LIGHT: .22, PLASTIC_: .45, LEATHER: .60, CLOTH_: .95}; METAL = {STEEL_: .85, RUST: .2}
    dirt = .5
    def paint(self, P, n, part, ao):
        self.COL = {**Thing.COL, PAINT: self.coat, PLASTIC_: self.second, CLOTH_: self.second, **self.__class__.__dict__.get('COL', {})}
        c, r, m = super().paint(P, n, part, ao); s = self.scale; pt = part == PAINT; f = fbm(P * 5 / s + 3, 4); q = fbm(P * v(26, 9, 26) / s + 9, 3)
        # chipped edges, rust below them, dust from the ground up
        edge = np.clip((ao - .86) * 5, 0, 1) * np.clip(.4 + 2 * q, 0, 1); ch = pt & (q + .5 * f > .44); c[pt] *= (1 + .20 * f[pt])[:, None]; c[ch] = c[ch] * .25 + np.array((.15, .062, .026)) * .75; r[ch] = .9; m[ch] = 0
        w = pt & (edge > .55); c[w] = c[w] * .6 + .10; du = np.clip(self.dirt * (sm(.9 * s, 0, P[:, 1]) * .8 + .30 * np.clip(n[:, 1], 0, 1)) * (.7 + 1.1 * f), 0, .9) * (part != GLASS_); c = c + (np.array(self.soil) - c) * du[:, None]; r = r + (.95 - r) * du; return np.clip(c, 0, 1), np.clip(r, .05, 1), m * (1 - du)
    soil = (.20, .098, .052)

def wheel(P, x, y, z, r, w):
    """Tyre, tread and rim, axis along x. Returns tyre and rim."""
    q = P - v(x, y, z); d = np.hypot(q[:, 1], q[:, 2]); a = np.arctan2(q[:, 1], q[:, 2]); t = smax(d - r, np.abs(q[:, 0]) - w / 2, .03); t = np.maximum(t, r * .56 - d); t += .014 * (np.abs((a * 14 / np.pi + np.sign(q[:, 0]) * .25) % 1 - .5) < .20) * (d > r * .93)
    rim = np.maximum(d - r * .57, np.abs(np.abs(q[:, 0]) - w * .20) - .012 - .10 * np.clip(1 - d / (r * .55), 0, 1) * 0); rim = np.minimum(rim, np.maximum(d - r * .20, np.abs(q[:, 0]) - w * .42)); k = (a * 5 / np.pi) % 1; rim = np.maximum(rim, -(np.hypot((k - .5) * r * .22, d - r * .40) - r * .045)); return t, rim

class Truck(Thing):
    """An old six-wheeled forest truck, cab forward along +z."""
    coat = (.055, .115, .165); scale = 2.4; dirt = .75
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        # frame, bed, stakes, tanks
        add(np.minimum(box(M, (.40, .86, -.5), (.05, .13, 4.1), .02), box(P, (0, .86, -4.45), (1.05, .10, .06), .02)), RUST); add(box(P, (0, 1.20, -1.55), (1.22, .06, 3.05), .02) + .012 * (np.abs((x / .30) % 1 - .5) > .46), WOOD_); add(np.min([box(P, (0, 1.07, zz), (1.18, .07, .05), .01) for zz in (-4.2, -3.0, -1.8, -.6, .6, 1.3)], 0), PAINT)
        add(box(P, (0, 1.95, 1.42), (1.20, .80, .035), .02) + .5 * ((np.abs((x / .22) % 1 - .5) < .20) & (np.abs(y - 1.98) < .60)) * 0 - .010 * (np.abs((x / .30) % 1 - .5) < .14), PAINT)
        # cab: rounded box, sloping screen, doors
        cab = box(P, (0, 1.95, 2.62), (1.12, .78, .92), .16); cab = smax(cab, (z - 3.42) * .97 + (y - 2.05) * .26, .06); nose = box(P, (0, 1.32, 3.30), (1.08, .34, .30), .08); c = smin(cab, nose, .08)
        ws = np.maximum(np.maximum(np.abs(y - 2.26) - .27, mx - .98), np.maximum(3.0 - z, -(np.abs(x) - .025))); sw = np.maximum(np.maximum(np.abs(y - 2.26) - .26, np.abs(z - 2.78) - .44), 1.0 - mx); c1 = np.maximum(c, -np.minimum(ws, sw)) ; seam = np.minimum(np.abs(np.maximum(np.abs(z - 2.72) - .56, np.abs(y - 1.88) - .74)), 9); c1 += .010 * ((seam < .012) & (mx > 1.0)); gr = (np.abs(y - 1.40) < .22) & (mx < .62) & (z > 3.4); c1 += .035 * gr * (np.abs((y / .072) % 1 - .5) < .28); add(c1, PAINT); add(np.maximum(c + .035, -9 + 0 * x), GLASS_)
        add(box(P, (0, .92, 3.66), (1.20, .12, .07), .03), STEEL_); add(np.minimum(cyl(M, (.84, 1.32, 3.55), (.84, 1.32, 3.64), .115, .01), box(M, (.84, 1.10, 3.60), (.10, .035, .03), .01)), LIGHT); add(np.minimum(np.maximum(np.abs(np.hypot(mx - .84, y - 1.32) - .125) - .012, np.abs(z - 3.62) - .03), box(M, (1.36, 2.30, 3.30), (.035, .20, .10), .02)), STEEL_); add(cap(M, (1.10, 2.36, 3.32), (1.34, 2.36, 3.30), .012), STEEL_)
        # mudguards, steps, tank, stack
        d = np.hypot(y - .56, z - 2.55); add(np.maximum(np.maximum(np.abs(d - .68) - .022, .55 - y), np.abs(mx - .98) - .20), PAINT); add(box(M, (1.02, .62, 1.72), (.16, .03, .18), .01), STEEL_); add(np.where(x > 0, cyl(P, (.78, .78, .30), (.78, .78, 1.35), .26, .03), box(P, (-.86, .80, .8), (.20, .20, .34), .03)), STEEL_); add(np.where(x < 0, np.minimum(cyl(P, (-1.02, .9, 1.60), (-1.02, 3.05, 1.60), .055), cyl(P, (-1.02, 1.5, 1.60), (-1.02, 2.4, 1.60), .095)), 9), RUST)
        t = []; r = []
        for zz, xx in ((2.55, .98), (-2.2, .94), (-3.35, .94)): a, b = wheel(M, xx, .54, zz, .54, .34); t.append(a); r.append(b)
        add(np.min(t, 0), RUBBER); add(np.min(r, 0), RUST); add(np.min([cyl(P, (-.9, .54, zz), (.9, .54, zz), .07) for zz in (2.55, -2.2, -3.35)], 0), STEEL_); add(np.minimum(box(M, (.95, .95, -4.50), (.11, .06, .03), .01), 9), LEATHER); return layers(D)
    size = ((-1.45, -.02, -4.62), (1.45, 3.12, 3.80), .0215, 17000)

class SawBench(Thing):
    """Circular saw on a steel table with its motor and belt."""
    coat = (.30, .165, .02); scale = 1.; soil = (.30, .19, .10); dirt = .8
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, np.abs(z)], 1); D = []; add = lambda d, p: D.append((d, p))
        t = box(P, (0, .84, 0), (1.20, .025, .46), .008); t = np.maximum(t, -box(P, (.10, .84, .06), (.44, .08, .012), .001)); add(t, STEEL_); add(np.minimum(box(M, (1.10, .42, .40), (.04, .42, .04), .006), np.minimum(box(M, (0, .22, .40), (1.1, .03, .025), .005), box(M, (1.10, .22, 0), (.025, .03, .4), .005))), PAINT); add(box(M * v(1, 1, 0), (0, .77, 0), (1.12, .05, .42), .01) + 9 * (np.abs(z) > .44), PAINT)
        d = np.hypot(x - .10, y - .80); a = np.arctan2(y - .80, x - .10); b = np.maximum(d - .40 - .014 * ((a * 24 / np.pi) % 1), np.abs(z - .06) - .0045); add(np.maximum(b, .03 - d), STEEL_); add(np.maximum(np.maximum(np.abs(d - .43) - .012, .30 - np.abs(z - .06) * 0 - (y - .80) - .02), np.abs(z - .06) - .045), PAINT)
        add(np.minimum(box(P, (-.2, .93, -.30), (.9, .06, .012), .004), box(P, (-.95, .90, -.22), (.03, .05, .10), .01)), STEEL_); mo = cyl(P, (-.72, .30, -.12), (-.72, .30, .30), .17, .02) + .010 * (np.abs(((np.arctan2(y - .30, x + .72)) * 9 / np.pi) % 1 - .5) < .25); add(np.minimum(mo, box(P, (-.72, .10, .09), (.20, .03, .20), .01)), PAINT); add(np.minimum(cyl(P, (-.72, .30, .33), (-.72, .30, .39), .08), cyl(P, (.10, .80, .32), (.10, .80, .38), .06)), STEEL_)
        for s in (-1, 1): add(cap(P, (-.72 + s * -.03, .30 + s * .075, .36), (.10 + s * -.03, .80 + s * .055, .35), .010), RUBBER)
        add(np.minimum(box(P, (1.02, 1.10, .40), (.07, .10, .05), .01), cap(P, (1.02, .85, .40), (1.02, 1.02, .40), .015)), PAINT); add(np.minimum(cyl(P, (1.00, 1.13, .44), (1.00, 1.13, .47), .02), cyl(P, (1.045, 1.07, .44), (1.045, 1.07, .465), .016)), LEATHER); return layers(D)
    size = ((-1.26, -.01, -.5), (1.26, 1.27, .5), .0088, 7000)

class Generator(Thing):
    coat = (.30, .045, .025); scale = 1.
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, np.abs(z)], 1); D = []; add = lambda d, p: D.append((d, p)); r = .022
        fr = np.min([cap(M, (0, .06, .36), (.80, .06, .36), r), cap(M, (0, .92, .36), (.80, .92, .36), r), cap(M, (.80, .06, .36), (.80, .92, .36), r), cap(M, (.80, .06, 0), (.80, .06, .36), r), cap(M, (.80, .92, 0), (.80, .92, .36), r)], 0); add(fr, RUBBER)
        add(smin(box(P, (.08, .98, 0), (.52, .10, .30), .05), cyl(P, (.2, 1.05, 0), (.2, 1.11, 0), .05), .02), PAINT); e = box(P, (.28, .48, 0), (.30, .30, .24), .04); e += .014 * ((np.abs((y / .04) % 1 - .5) < .25) & (x > .02) & (y > .40)); add(e, STEEL_); al = cyl(P, (-.62, .44, 0), (-.05, .44, 0), .23, .03) + .010 * (np.abs(((np.arctan2(y - .44, z)) * 10 / np.pi) % 1 - .5) < .2) * (np.abs(x + .33) < .2); add(al, PAINT)
        add(np.minimum(cyl(P, (.62, .62, -.18), (.62, .62, .22), .10, .02), cap(P, (.62, .62, .22), (.70, .70, .33), .022)), RUST); add(box(P, (-.52, .74, .25), (.20, .13, .06), .015), PLASTIC_); add(np.min([cyl(P, (-.62 + i * .1, .74, .30), (-.62 + i * .1, .74, .325), .026) for i in range(3)], 0), LEATHER); add(cap(P, (-.52, .62, .28), (-.80, .05, .40), .014), RUBBER); add(cyl(P, (.45, .22, .24), (.45, .22, .30), .12), STEEL_); return layers(D)
    second = (.03, .03, .032); size = ((-.86, -.01, -.42), (.86, 1.13, .44), .0072, 6000)

class Drum(Thing):
    """Steel drum of 200 litres."""
    coat = (.035, .12, .22); scale = .8; dirt = .7
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); b = np.maximum(r - .288, np.abs(y - .44) - .435); b -= .010 * np.exp(-((y - .30) / .012) ** 2) + .010 * np.exp(-((y - .59) / .012) ** 2) + .009 * np.exp(-((y - .868) / .010) ** 2) + .009 * np.exp(-((y - .012) / .010) ** 2); b = np.maximum(b, -np.maximum(r - .272, .862 - y)); return layers([(b, PAINT), (np.minimum(cyl(P, (.17, .86, 0), (.17, .885, 0), .032), cyl(P, (-.19, .86, .03), (-.19, .878, .03), .018)), STEEL_)])
    size = ((-.31, -.005, -.31), (.31, .90, .31), .0062, 2200)

class Jerrycan(Thing):
    coat = (.10, .13, .055); scale = .4
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .20, 0), (.165, .20, .075), .03); pr = np.minimum(np.abs(x * .77 + (y - .2)) , np.abs(x * .77 - (y - .2))); b += .007 * np.maximum(1 - pr / .018, 0) * (np.abs(z) > .05) * (np.maximum(np.abs(x) / .13, np.abs(y - .2) / .16) < 1); h = np.min([np.maximum(cap(P, (-.02, .43, zz), (.11, .43, zz), .010), 0 * x - 9) for zz in (-.045, 0, .045)], 0); e = np.min([cap(P, (xx, .39, zz), (xx, .43, zz), .010) for zz in (-.045, 0, .045) for xx in (-.02, .11)], 0); sp = cap(P, (-.12, .39, 0), (-.145, .445, 0), .030); return layers([(smin(b, np.minimum(h, e), .008), PAINT), (sp, PAINT), (cyl(P, (-.140, .435, 0), (-.155, .468, 0), .034), STEEL_)])
    size = ((-.19, -.005, -.085), (.18, .48, .085), .0036, 1900)

class Chainsaw(Thing):
    coat = (.50, .11, .015); second = (.05, .05, .055); scale = .35; dirt = .6; soil = (.28, .18, .10)
    def sdf(self, P):
        x, y, z = P.T; D = []; add = lambda d, p: D.append((d, p)); b = box(P, (0, .115, -.05), (.075, .085, .13), .03); b = smin(b, box(P, (0, .165, -.10), (.055, .045, .085), .03), .02); b += .004 * ((np.abs((z / .018) % 1 - .5) < .25) & (np.abs(y - .12) < .04) & (x > .06)); add(b, PAINT)
        add(np.minimum(cap(P, (0, .20, -.16), (0, .19, -.28), .014), np.minimum(cap(P, (0, .19, -.28), (0, .06, -.26), .014), cap(P, (0, .06, -.26), (0, .045, -.12), .016))), PLASTIC_); a = np.min([cap(P, (-.085, .06, .03), (-.10, .24, .0), .011), cap(P, (-.10, .24, .0), (.07, .25, .0), .011), cap(P, (.07, .25, .0), (.09, .08, .01), .011)], 0); add(a, PLASTIC_); add(np.maximum(np.abs(box(P, (0, .235, .055), (.07, .055, .012), .01)) - .003, .18 - y), PLASTIC_)
        q = P - v(-.045, .075, .33); r = box(q, (0, 0, 0), (.0035, .036, .27), .003); r = np.maximum(r, np.hypot(np.maximum(np.abs(z - .33) - .235, 0), y - .075) - .036); add(r, STEEL_); e = np.abs(np.hypot(np.maximum(np.abs(z - .33) - .235, 0), y - .075) - .038) - .005; add(np.maximum(np.maximum(e, np.abs(x + .045) - .0045), .07 - z) + .003 * (np.abs(((z + y) / .016) % 1 - .5) < .22), RUST); return layers(D)
    size = ((-.12, -.005, -.31), (.11, .31, .62), .0044, 3000)

class Cage(Thing):
    """Crate of slats and wire for an animal, 1.2 m long."""
    COL = {WOOD_: (.17, .105, .055)}; scale = 1.; dirt = .8
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, np.abs(z)], 1); f = np.min([box(M, (.58, .5, .48), (.035, .5, .035), .006), box(M * v(1, 0, 1) + v(0, 1, 0) * np.minimum(np.abs(y - .04), np.abs(y - .97))[:, None], (0, 0, .48), (.6, .035, .03), .006), box(M * v(1, 0, 1) + v(0, 1, 0) * np.minimum(np.abs(y - .04), np.abs(y - .97))[:, None], (.58, 0, 0), (.03, .035, .5), .006)], 0)
        fl = np.maximum(box(P, (0, .055, 0), (.57, .015, .47), .004), .004 - np.abs((x / .19) % 1 - .5) * .19 * 0 - 9 * 0 * x); tp = np.maximum(box(P, (0, .985, 0), (.60, .012, .50), .004), (.012 - np.abs((x / .15) % 1) * .15)); bk = np.maximum(box(P, (0, .5, -.48), (.57, .46, .012), .004), .014 - ((y / .17) % 1) * .17); add = np.minimum(np.minimum(fl, tp), bk) - .0015 * noise(P * v(8, 60, 8))
        bars = np.minimum(np.maximum(np.hypot(((x / .072) % 1 - .5) * .072, z - .49) - .0065, np.maximum(np.abs(x) - .55, np.abs(y - .5) - .46)), np.maximum(np.hypot(((z / .072) % 1 - .5) * .072, np.abs(x) - .59) - .0065, np.maximum(np.abs(z) - .45, np.abs(y - .5) - .46))); dr = np.abs(np.maximum(np.abs(x - .18) - .30, np.abs(y - .48) - .40)) - .012; dr = np.maximum(dr, np.abs(z - .505) - .012); return layers([(np.minimum(f, add), WOOD_), (np.minimum(bars, dr), RUST), (box(P, (-.13, .50, .53), (.03, .038, .014), .005), STEEL_)])
    size = ((-.64, -.005, -.53), (.64, 1.01, .56), .0088, 8000)

class Pot(Thing):
    """Three-legged iron pot of funge, black from the fire."""
    coat = (.016, .015, .015); scale = .5; dirt = .25; soil = (.12, .11, .10); COL = {CLOTH_: (.52, .47, .36)}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); o = ell(P, (0, .24, 0), (.25, .22, .25)); i = ell(P, (0, .25, 0), (.235, .205, .235)); b = smax(smax(o, -i, .004), y - .37, .006); b = np.minimum(b, np.maximum(np.abs(r - .215) - .018, np.abs(y - .375) - .010)); lg = np.min([cap(P, (np.cos(a) * .15, .10, np.sin(a) * .15), (np.cos(a) * .19, .0, np.sin(a) * .19), .018, .013) for a in (0, 2.1, 4.2)], 0); hd = np.minimum(torus(P, (.245, .32, 0), .035, .008, 2), torus(P, (-.245, .32, 0), .035, .008, 2)); fu = np.maximum(r - .225, np.abs(y - .28 - .012 * noise(P * 22)) - .02); sp = cap(P, (.02, .27, .0), (.16, .62, .08), .012, .010); return layers([(smin(np.minimum(b, lg), hd, .006), PAINT), (np.maximum(fu, i + .004), CLOTH_), (sp, WOOD_)])
    size = ((-.30, -.005, -.26), (.30, .64, .26), .0062, 2600)

class Canoe(Thing):
    """Dugout canoe with its paddle and a net."""
    COL = {WOOD_: (.135, .080, .045), CLOTH_: (.10, .16, .12)}; scale = 1.4; dirt = .3
    def sdf(self, P):
        x, y, z = P.T; t = z / 2.55; w = .37 * np.sqrt(np.clip(1 - t * t, 1e-4, 1)) ** .8; h = .40 + .20 * t ** 4; o = (np.hypot(x / w, np.minimum(y - h, 0) / (h + .001)) - 1) * w * .85; o = np.maximum(np.maximum(o, y - h), np.abs(z) - 2.53); wi = np.maximum(w - .045, .01); i = (np.hypot(x / wi, np.minimum(y - h, 0) / (h - .06)) - 1) * wi * .85; b = np.maximum(o, -np.maximum(i, np.abs(z) - 2.25)) - .004 * noise(P * v(16, 16, 3)); st = np.min([np.maximum(box(P, (0, .33, zz), (.34, .014, .10), .006), o) for zz in (-1.3, .5)], 0); pd = np.minimum(cap(P, (.10, .40, -.9), (-.05, .44, .95), .016), ell(P, (-.065, .44, 1.15), (.085, .016, .26))); nt = np.maximum(ell(P, (.0, .20, 1.45), (.22, .14, .36)) + .02 * noise(P * 9) + .012 * noise(P * 60), i); return layers([(np.minimum(b, st), WOOD_), (pd, WOOD_), (nt, CLOTH_)])
    size = ((-.42, -.01, -2.58), (.42, .64, 2.58), .0145, 4200)

class Radio(Thing):
    """Long-range radio with its handset."""
    coat = (.055, .065, .045); second = (.012, .012, .012); scale = .4; dirt = .1
    def sdf(self, P):
        x, y, z = P.T; D = []; add = lambda d, p: D.append((d, p)); b = box(P, (0, .105, 0), (.20, .10, .13), .012); b = np.maximum(b, -box(P, (0, .105, .13), (.185, .085, .010), .003)); add(b, PAINT); add(np.min([cyl(P, (-.13 + i * .062, .055, .118), (-.13 + i * .062, .055, .150), .018, .004) for i in range(4)] + [cyl(P, (.13, .12, .118), (.13, .12, .152), .034, .004)], 0), PLASTIC_); add(box(P, (-.06, .145, .120), (.085, .028, .004), .003), LIGHT); add(np.minimum(cap(P, (-.15, .215, .02), (-.04, .23, .05), .016), np.minimum(ell(P, (-.17, .213, .012), (.030, .020, .028)), ell(P, (-.02, .226, .055), (.030, .020, .028)))), PLASTIC_); add(np.minimum(cap(P, (.17, .2, -.08), (.17, .62, -.10), .004), cap(P, (-.02, .22, .06), (.06, .05, .16), .004)), STEEL_); return layers(D)
    size = ((-.215, -.003, -.145), (.215, .64, .175), .0040, 2600)

class Helmet(Thing):
    coat = (.52, .33, .02); second = (.03, .03, .03); scale = .3; dirt = .5
    def sdf(self, P):
        x, y, z = P.T; s = ell(P, (0, .02, 0), (.118, .135, .142)); s = np.maximum(np.maximum(s, -ell(P, (0, .018, 0), (.112, .128, .136))), .012 - y); s = np.minimum(s, smax(np.maximum(ell(P * v(1, 1, 1), (0, .018, .02), (.135, .40, .165)), np.abs(y - .016) - .004), -ell(P, (0, .018, 0), (.112, .40, .136)), .003)); s -= .006 * np.exp(-(x / .012) ** 2) * (y > .06) + .004 * np.exp(-((np.abs(x) - .045) / .008) ** 2) * (y > .06); return layers([(s, PAINT), (np.maximum(np.abs(np.hypot(x / .108, z / .130) - 1) * .11 - .004, np.abs(y - .012) - .012), PLASTIC_)])
    size = ((-.142, -.004, -.155), (.142, .165, .19), .0036, 2000)

class Demijohn(Thing):
    """Five litres of palm wine in a plastic jug."""
    coat = (.50, .47, .38); second = (.40, .03, .02); scale = .3; dirt = .2
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); b = cyl(P, (0, .002, 0), (0, .20, 0), .085, .02); b = smin(b, cap(P, (0, .19, 0), (0, .255, 0), .055, .022), .05); b += .003 * (np.abs(((y - .03) / .035) % 1 - .5) < .16) * (y < .18); h = np.minimum(cap(P, (.03, .27, 0), (.085, .255, 0), .010), cap(P, (.085, .255, 0), (.080, .17, 0), .010)); return layers([(smin(b, h, .01), PAINT), (cyl(P, (0, .275, 0), (0, .302, 0), .024, .002) + .001 * np.cos(np.arctan2(x, z) * 20), PLASTIC_)])
    ROUGH = {**Thing.ROUGH, PAINT: .30}; size = ((-.09, -.003, -.09), (.102, .306, .09), .0030, 1700)

class Bucket(Thing):
    coat = (.03, .10, .30); scale = .3
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); R0 = .11 + .16 * y; b = np.maximum(np.maximum(np.abs(r - R0) - .003, y - .28), -y); b = np.minimum(b, np.maximum(r - .115, np.abs(y - .006) - .005)); b = np.minimum(b, np.maximum(np.abs(r - .158) - .007, np.abs(y - .276) - .006)); a = np.arctan2(y - .275, x); h = np.maximum(np.abs(np.hypot(x, (y - .275) * 1.0) - .158) - .0035, np.maximum(np.abs(z - .10 + (y - .275) * -.6) * .8 - .0035, .275 - y)); return layers([(b, PAINT), (h, STEEL_)])
    size = ((-.17, -.004, -.17), (.17, .45, .24), .0036, 1700)

class Armchair(Thing):
    """Cane armchair with a printed cushion."""
    COL = {WOOD_: (.25, .145, .062), CLOTH_: (.36, .10, .025)}; scale = 1.; dirt = .15
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); D = []; r = .019; f = np.min([cap(M, (.30, 0, .28), (.32, .62, .26), r), cap(M, (.28, 0, -.26), (.30, .62, -.26), r), cap(M, (.30, .62, -.26), (.24, 1.02, -.34), r), cap(M, (.0, 1.04, -.35), (.24, 1.02, -.34), r), cap(M, (.32, .62, .30), (.30, .62, -.26), .026), cap(M, (0, .34, .28), (.31, .34, .28), r), cap(M, (0, .34, -.26), (.29, .34, -.26), r), cap(M, (.31, .34, .28), (.29, .34, -.26), r)], 0)
        sl = np.maximum(np.abs((z + .28 + (y - .40) * .13)) - .008, np.maximum(np.maximum(M[:, 0] - .27, .38 - y), y - 1.02)); wv = np.minimum(np.abs(((x + y) / .045) % 1 - .5), np.abs(((x - y) / .045) % 1 - .5)); sl = np.maximum(sl, (.23 - wv) * -.02 + .0) if 0 else sl + .004 * (wv < .16); se = box(P, (0, .35, .01), (.29, .012, .26), .006); cu = box(P, (0, .41, .02), (.265, .055, .235), .05) - .006 * noise(P * 7); return layers([(np.minimum(np.minimum(f, sl), se), WOOD_), (cu, CLOTH_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == CLOTH_; q = P[k] * 16; a = np.sin(q[:, 0] * 1.7) * np.sin(q[:, 2] * 1.7); c[k & False] = 0; w = c[k]; w[a > .35] = (.50, .34, .04); w[np.abs(a) < .10] = (.02, .02, .03); c[k] = w * (.6 + .5 * ao[k, None]); return c, r, m
    size = ((-.37, -.005, -.40), (.37, 1.08, .34), .0070, 5200)

class Tusk(Thing):
    """Elephant ivory."""
    coat = (.60, .52, .38); scale = 1.; dirt = .15; soil = (.14, .09, .05); ROUGH = {**Thing.ROUGH, PAINT: .34}
    def sdf(self, P):
        x, y, z = P.T; t = np.linspace(-1, 1, 9); C = [v(0, .055 + .26 * (1 - u * u) * 0 + .30 * max(u, 0) ** 2, u * .62) for u in t]; d = np.min([cap(P, a, b, .058 - .0055 * i, .058 - .0055 * (i + 1)) for i, (a, b) in enumerate(zip(C[:-1], C[1:]))], 0); d = np.maximum(d, -cap(P, (0, .055, -.70), (0, .055, -.46), .046, .010)); return layers([(d - .001 * noise(P * v(60, 60, 8)), PAINT)])
    size = ((-.07, -.006, -.69), (.07, .40, .66), .0062, 1600)

class Padlock(Thing):
    coat = (.42, .27, .09); scale = .1; dirt = .1; METAL = {**Thing.METAL, PAINT: .8}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, 0, 0), (.032, .028, .012), .005); s = np.maximum(np.abs(np.hypot(x, np.maximum(y - .045, 0)) - .021) - .005, np.maximum(np.abs(z) - .005, .02 - y)); return layers([(b, PAINT), (s, STEEL_), (cyl(P, (0, -.008, .010), (0, -.008, .0135), .008), RUBBER)])
    size = ((-.036, -.032, -.016), (.036, .075, .018), .0014, 900)

class LogProp(Thing):
    """A sawn trunk, seven metres long, lying along x."""
    COL = {WOOD_: (.36, .20, .095), RUST: (.105, .078, .055)}; scale = .9; dirt = .5
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(y, z); a = np.arctan2(y, z); b = r - .46 - .014 * np.cos(a * 3 + x * .5) - .010 * noise(np.stack([x * 3, np.cos(a) * 9, np.sin(a) * 9], 1)) - .012 * np.abs(noise(np.stack([x * 2.2, np.cos(a) * 16, np.sin(a) * 16], 1))); e = np.abs(x) - 3.40; return layers([(np.maximum(b, e), RUST), (np.maximum(r - .425, np.abs(np.abs(x) - 3.39) - .014), WOOD_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == WOOD_; d = np.hypot(P[k, 1], P[k, 2] + .03); c[k] *= (.72 + .28 * np.sin(d * 150 + 2 * noise(P[k] * 6)))[:, None]; q = part == RUST; g = fbm(P[q] * 3 + 5, 3); mo = g > .16; w = c[q]; w[mo] = w[mo] * .4 + np.array((.030, .042, .012)) * .6; c[q] = w; return c, r, m
    size = ((-3.44, -.52, -.52), (3.44, .52, .52), .021, 2600)

class Key(Thing):
    """An old key on a wooden tag."""
    scale = .1; dirt = .1
    def sdf(self, P):
        x, y, z = P.T; k = np.minimum(np.maximum(np.abs(np.hypot(x + .035, z) - .011) - .0032, np.abs(y - .006) - .0026), np.minimum(cap(P, (-.024, .006, 0), (.030, .006, 0), .0030), np.minimum(box(P, (.024, .006, .007), (.0030, .0018, .0060), .0006), box(P, (.015, .006, .006), (.0022, .0018, .0045), .0006)))); r = np.maximum(np.abs(np.hypot(x + .055, (z) * 1.0) - .013) - .0011, np.abs(y - .006) - .0011); t = box(P, (-.095, .006, .006), (.030, .0045, .016), .003, rot(y=12)); return layers([(k, STEEL_), (r, STEEL_), (t, WOOD_)])
    size = ((-.130, -.001, -.026), (.038, .014, .030), .0012, 1100)

class Door(Thing):
    """Door leaves, one metre wide with the hinge at x = 0. The game stretches them to the width of the opening."""
    kind = 'tabua'; dirt = .35; scale = 1.
    def handle(self, P, y0=1.0, x0=.915):
        M = np.stack([P[:, 0], P[:, 1], np.abs(P[:, 2])], 1); return np.min([box(M, (x0, y0, .026), (.020, .085, .004), .003), cap(M, (x0, y0 + .03, .02), (x0, y0 + .03, .062), .009), cap(M, (x0, y0 + .03, .062), (x0 - .10, y0 + .03, .062), .0085), cyl(M, (x0, y0 - .045, .02), (x0, y0 - .045, .034), .010)], 0)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([x, y, np.abs(z)], 1); k = self.kind; D = []; add = lambda d, p: D.append((d, p)); b = box(P, (.5, 1.025, 0), (.497, 1.022, .021), .004)
        if k == 'tabua':
            n = 6; u = x * n; b = np.maximum(b, .0025 - np.abs((u + .5) % 1 - .5) / n) - .0012 * noise(P * v(40, 3, 40) + np.floor(u)[:, None] * 7) - .004 * noise(np.stack([np.floor(u) * 3.7, 0 * y, 0 * z], 1)); br = np.minimum(np.minimum(box(P, (.5, .38, -.032), (.47, .065, .013), .004), box(P, (.5, 1.68, -.032), (.47, .065, .013), .004)), box(P, (.5, 1.03, -.032), (.77, .060, .012), .004, rot(z=52.5))); br = np.maximum(br, np.maximum(np.abs(x - .5) - .47, np.abs(y - 1.03) - .72)); add(np.minimum(b, br), WOOD_)
            add(np.min([box(P, (.17, yy, .025), (.17, .022, .004), .003) for yy in (.38, 1.68)], 0), RUST); add(np.min([ell(P, (xx, yy, .029), (.009, .009, .005)) for yy in (.38, 1.68) for xx in (.05, .16, .29)], 0), RUST); add(np.minimum(cap(np.stack([x, y, np.abs(z)], 1), (.90, .93, .045), (.90, 1.10, .045), .009), np.minimum(cap(M, (.90, .93, .02), (.90, .93, .045), .009), cap(M, (.90, 1.10, .02), (.90, 1.10, .045), .009))), RUST)
        elif k == 'madeira':
            for yy, hy in ((.50, .36), (1.44, .44)):
                q = box(M, (.5, yy, .021), (.34, hy, .012), .003); b = np.maximum(b, -q); r = np.abs(np.maximum(np.abs(x - .5) - .325, np.abs(y - yy) - hy + .015)); b = np.minimum(b, np.maximum(r - .009, M[:, 2] - .020)); b = np.minimum(b, box(M, (.5, yy, .008), (.26, hy - .08, .009), .006))
            add(b - .0006 * noise(P * v(90, 5, 90)), WOOD_); add(self.handle(P), STEEL_)
        elif k == 'ferro':
            b = np.minimum(b, np.maximum(np.abs(np.maximum(np.abs(x - .5) - .46, np.abs(y - 1.025) - .985)) - .020, np.abs(z) - .026)); add(b, PAINT); add(np.maximum(box(M, (.5, .16, .025), (.44, .11, .0025), .002), -9 + 0 * x), STEEL_); add(self.handle(P), STEEL_); add(np.min([cyl(P, (.004, yy, -.0), (.004, yy + .11, 0), .015) for yy in (.25, 1.0, 1.72)], 0), STEEL_)
        elif k == 'vidro':
            f = np.maximum(np.abs(np.maximum(np.abs(x - .5) - .455, np.abs(y - 1.025) - .980)) - .042, np.abs(z) - .022); f = np.minimum(f, np.maximum(np.abs(y - .98) - .035, np.maximum(np.abs(z) - .022, np.abs(x - .5) - .49))); add(f, STEEL_); add(box(P, (.5, 1.025, 0), (.46, .985, .006), .001), GLASS_); add(np.minimum(cap(M, (.90, .80, .062), (.90, 1.25, .062), .012), np.minimum(cap(M, (.90, .84, .02), (.90, .84, .062), .009), cap(M, (.90, 1.21, .02), (.90, 1.21, .062), .009))), STEEL_)
        elif k == 'branca':
            for i in range(3):
                for s_ in (0, 1): yy = .36 + i * .62; b = np.maximum(b, -np.maximum(np.maximum(np.abs(x - .29 - s_ * .42) - .15, np.abs(y - yy) - .23), .015 - M[:, 2])); b = np.minimum(b, box(M, (.29 + s_ * .42, yy, .010), (.115, .195, .008), .006))
            add(b, PAINT); add(self.handle(P), STEEL_)
        return layers(D)
    size = ((-.03, -.004, -.075), (1.01, 2.055, .075), .0062, 3600)
DOORS = dict(porta_tabua=('tabua', (.2, .2, .2), .5), porta_madeira=('madeira', (.2, .2, .2), .1), porta_ferro=('ferro', (.13, .16, .15), .4), porta_vidro=('vidro', (.2, .2, .2), .15), porta_branca=('branca', (.60, .58, .54), .15))

ALL = dict(cup=Cup, flask=Flask, vial=Vial, ledger=Ledger, folder=Folder, load=Load, camiao=Truck, serra=SawBench, gerador=Generator, tambor=Drum, jerrican=Jerrycan, motosserra=Chainsaw, jaula=Cage, panela=Pot, canoa=Canoe, radio=Radio, capacete=Helmet, garrafao=Demijohn, balde=Bucket, cadeirao=Armchair, tusk=Tusk, cadeado=Padlock, toro=LogProp, chave=Key, **{k: Door for k in DOORS})
SIZE = dict(load=1024, camiao=2048, serra=1024, gerador=1024, jaula=1024, canoa=1024, cadeirao=1024, toro=1024)
if __name__ == '__main__':
    for k in (ALL if sys.argv[1] == 'all' else [sys.argv[1]]):
        m = ALL[k]()
        if k in DOORS: m.kind, m.coat, m.dirt = DOORS[k]; m.COL = {**Thing.COL, WOOD_: (.23, .10, .045)} if k == 'porta_madeira' else Thing.COL
        lo, hi, vx, n = m.size; build(m, lo, hi, vx, n, SIZE.get(k, 512), sys.argv[2].replace('%', k))
