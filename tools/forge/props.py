"""Things: what people pick up, drink from, drive and open. `python props.py <name> <out.glb>`, names at the end."""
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
        edge = np.clip((ao - .86) * 5, 0, 1) * np.clip(.4 + 2 * q, 0, 1); ch = pt & (q + .5 * f > self.chip); c[pt] *= (1 + .20 * f[pt])[:, None]; c[ch] = c[ch] * .25 + np.array((.15, .062, .026)) * .75; r[ch] = .9; m[ch] = 0
        w = pt & (edge > .55) & (self.chip < 1); c[w] = c[w] * .6 + .10; du = np.clip(self.dirt * (sm(.9 * s, 0, P[:, 1]) * .8 + .30 * np.clip(n[:, 1], 0, 1)) * (.7 + 1.1 * f), 0, .9) * (part != GLASS_); c = c + (np.array(self.soil) - c) * du[:, None]; r = r + (.95 - r) * du; return np.clip(c, 0, 1), np.clip(r, .05, 1), m * (1 - du)
    soil = (.20, .098, .052); chip = .44

def wheel(P, x, y, z, r, w, tread=.014):
    """Tyre, tread and rim, axis along x. Returns tyre and rim."""
    q = P - v(x, y, z); d = np.hypot(q[:, 1], q[:, 2]); a = np.arctan2(q[:, 1], q[:, 2]); t = smax(d - r, np.abs(q[:, 0]) - w / 2, .03); t = np.maximum(t, r * .56 - d); t += tread * (np.abs((a * 14 / np.pi + np.sign(q[:, 0]) * .25) % 1 - .5) < .20) * (d > r * .93)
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

class Skiff(Thing):
    """An open boat of fibreglass for ten people and their fish, bow at +z."""
    coat = (.62, .60, .54); second = (.02, .16, .24); scale = 1.4; dirt = .16; chip = .7
    def sdf(self, P):
        x, y, z = P.T; t = np.clip((z + 3.0) / 6.2, 0, 1); hw = .98 * (1 - np.clip((t - .55) / .45, 0, 1) ** 2.4); hw = np.maximum(hw, .01); top = .78 + .34 * t ** 3; keel = .42 * np.clip((t - .72) / .28, 0, 1) ** 2
        def shell(o): w = np.maximum(hw - o, .004); u = np.clip((y - keel - o) / np.maximum(top - keel - o, .05), -.4, 1.4); prof = w * np.sqrt(np.clip(np.clip(u, 0, 1), 1e-4, 1)) ** .62; return np.maximum(np.maximum((np.abs(x) - prof) * .72, keel + o - y), np.maximum(-3.0 + o - z, z - 3.2 + o * 1.6))
        out_ = np.maximum(shell(0.), y - top); inn = shell(.055); b = np.maximum(out_, -inn); b = np.minimum(b, np.maximum(np.maximum(shell(.02), np.abs(y - .20) - .02), z - 2.2))
        rim = np.maximum(np.abs(np.abs(x) - hw) - .045, np.abs(y - top) - .030); rim = np.maximum(rim, np.abs(z - .05) - 3.0); seat_ = np.min([np.maximum(np.maximum(np.abs(y - .50) - .025, np.abs(z - q) - .17), shell(.03)) for q in (-1.75, -.35, 1.05)], 0); tr = np.maximum(np.maximum(np.abs(z + 2.96) - .05, y - .74), shell(.0)); band = np.maximum(np.abs(shell(-.004)) - .006, np.abs(y - top + .16) - .055)
        return layers([(np.minimum(b, tr), PAINT), (np.minimum(rim, band), PLASTIC_), (seat_, WOOD_)])
    size = ((-1.06, -.02, -3.08), (1.06, 1.18, 3.26), .021, 6200)

class Outboard(Thing):
    """The engine that hangs at the stern. It turns about the point it hangs by; the propeller looks to -z."""
    coat = (.028, .030, .034); second = (.50, .055, .02); scale = .8; dirt = .12; chip = .6; COL = {STEEL_: (.34, .35, .36), RUBBER: (.014, .014, .014)}
    def sdf(self, P):
        cowl = box(P, (0, .30, -.17), (.145, .185, .225), .075); cowl = np.maximum(cowl, -(np.abs(P[:, 1] - .19) - .006) - .004 * 0) if False else cowl; band = np.maximum(np.abs(box(P, (0, .30, -.17), (.146, .186, .226), .075)) - .004, np.abs(P[:, 1] - .28) - .030); leg = smin(box(P, (0, -.28, -.16), (.050, .40, .095), .03), box(P, (0, -.62, -.18), (.15, .012, .21), .01), .03); gear = smin(ell(P, (0, -.80, -.17), (.052, .056, .20)), box(P, (0, -.93, -.15), (.012, .10, .075), .008), .03); cl = np.minimum(box(P, (0, -.02, .02), (.12, .13, .035), .01), box(P, (0, .02, -.05), (.05, .07, .08), .01)); till = np.minimum(cap(P, (0, .14, .02), (.02, .20, .52), .018), cap(P, (.02, .20, .52), (.024, .21, .68), .026))
        D = []; q = P - v(0, -.80, -.40); a = np.arctan2(q[:, 1], q[:, 0]); r = np.hypot(q[:, 0], q[:, 1])
        k = (a * 3 / (2 * np.pi)) % 1 - .5; bl = np.maximum(np.maximum(np.abs(q[:, 2] - k * .10) - .009, np.abs(k) - .26), np.abs(r - .085) - .070); return layers([(cowl, PAINT), (band, PLASTIC_), (np.minimum(smin(leg, gear, .02), cl), PAINT), (bl, STEEL_), (till, RUBBER)])
    size = ((-.17, -1.05, -.50), (.17, .52, .72), .0105, 3600)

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

class Mask(Thing):
    """The mask everybody has seen a copy of: a long face of gold with the two curved horns of a sable. It lies on its back, chin towards +z."""
    coat = (.78, .50, .13); scale = .2; dirt = .10; soil = (.20, .12, .04); METAL = {**Thing.METAL, PAINT: .92}; ROUGH = {**Thing.ROUGH, PAINT: .30}
    def sdf(self, P):
        x, y, z = P.T; m = P.copy(); m[:, 0] = np.abs(x); q = P.copy(); q[:, 0] = x / (1 - .28 * np.clip((z - .06) / .15, 0, 1)); f = ell(q, (0, .010, .060), (.094, .062, .152)); f = smin(f, cap(m, (0, .060, -.002), (.066, .048, .006), .0125, .0095), .016); f = smin(f, cap(P, (0, .062, .012), (0, .080, .088), .0085, .0150), .012)
        f = smin(f, ell(m, (.047, .050, .082), (.026, .016, .030)), .020); f = smin(f, np.abs(ell(P, (0, .058, .142), (.034, .020, .017))) - .0035, .006); f = smax(f, -ell(m, (.041, .066, .036), (.027, .026, .0075)), .003); f = smax(f, -ell(P, (0, .066, .142), (.024, .022, .0060)), .003)
        f = f - .0016 * np.maximum(np.cos(z * 260), 0) ** 4 * (np.abs(m[:, 0] - .062) < .020) * (z > .055) * (z < .125) - .0022 * (np.abs(np.hypot(x, (z + .050) * 1.1) - .022) < .0045) * (y > .03); f = np.maximum(f, .004 - y)
        t = np.linspace(0, 1, 15); C = [v(.040 + .105 * np.sin(u * 2.5) * (1 - .35 * u), .040 + .085 * u ** 1.6, -.066 - .440 * u) for u in t]; h = np.min([cap(m, a, b, .0215 - .0155 * k / 14, .0215 - .0155 * (k + 1) / 14) for k, (a, b) in enumerate(zip(C[:-1], C[1:]))], 0); h = h - .0016 * np.sin(z * 330) * (z > -.40)
        return layers([(smin(f, h, .014), PAINT)])
    size = ((-.175, .002, -.535), (.175, .165, .225), .0040, 2600)

class Magazine(Thing):
    """Paiol: a squat hut of thick concrete with an iron door that stands open, and crates in the dark. The door looks along +z."""
    coat = (.40, .375, .33); second = (.42, .035, .022); scale = 1.4; chip = 9; dirt = .75; soil = (.22, .15, .09); ROUGH = {**Thing.ROUGH, PAINT: .92, PLASTIC_: .8, STEEL_: .62}; METAL = {**Thing.METAL, STEEL_: .55}
    def sdf(self, P):
        x, y, z = P.T; D = []; add = lambda d, p: D.append((d, p)); rough = .003 * fbm(P * 4, 2)
        b = box(P, (0, 1.10, 0), (1.45, 1.12, 1.25), .03); b = smax(b, -box(P, (0, 1.06, .06), (1.20, .98, 1.00), .02), .02); way = box(P, (0, .93, 1.2), (.56, .93, .5), .01); b = smax(b, -way, .012)
        roof = box(np.stack([x, y - .032 * z, z], 1), (0, 2.32, 0), (1.62, .10, 1.44), .025); foot = box(P, (0, .04, 0), (1.56, .10, 1.36), .03); lintel = box(P, (0, 1.96, 1.27), (.74, .09, .06), .01); jamb = np.minimum(box(P, (-.65, .95, 1.27), (.09, .95, .05), .01), box(P, (.65, .95, 1.27), (.09, .95, .05), .01))
        shell = np.minimum(np.minimum(b, np.maximum(foot, -way)), np.minimum(roof, np.minimum(lintel, jamb))) - rough; stripe = (np.abs(y - 1.36) < .13) & (np.abs(x) > .72)
        add(np.where(stripe, 9, shell), PAINT); add(np.where(stripe, shell, 9), PLASTIC_)
        # iron door, thrown open against the wall
        R = rot(y=-110); q = local(P, v(-.60, 0, 1.34), R); dr = box(q, (.53, .95, 0), (.53, .91, .022), .006)
        for yy in (.35, .95, 1.55): dr = np.minimum(dr, box(q, (.53, yy, .032), (.50, .035, .014), .004))
        dr = np.minimum(dr, np.minimum(cap(q, (.93, .84, .05), (.93, 1.10, .05), .016), torus(q, (.93, .97, -.05), .05, .009, 2))); add(dr, STEEL_)
        # crates on battens
        C = [((-.70, .36, -.48), (.36, .26, .42)), ((-.70, .89, -.48), (.36, .26, .42)), ((.06, .36, -.52), (.36, .26, .38)), ((.80, .36, -.40), (.34, .26, .44)), ((.80, .87, -.44), (.32, .24, .40)), ((.05, .88, -.55), (.30, .24, .34))]
        for c, h in C:
            k = box(P, c, h, .005); m = np.abs(P - v(*c)) - v(*h); fr = np.maximum(k - .012, np.minimum(np.maximum(-.055 - m[:, 0], -.055 - m[:, 1]), np.maximum(-.055 - m[:, 2], -.055 - m[:, 1]))); add(np.minimum(k + .004 * (np.abs((y - c[1]) / .13 % 1 - .5) > .46), fr), WOOD_)
        add(np.minimum(cap(P, (1.0, 2.3, -.7), (1.0, 2.72, -.7), .05), cyl(P, (1.0, 2.72, -.7), (1.0, 2.78, -.7), .09)), STEEL_)
        return layers(D)
    size = ((-1.75, -.08, -1.60), (1.75, 2.90, 2.45), .026, 4200)

class Padlock(Thing):
    coat = (.42, .27, .09); scale = .1; dirt = .1; METAL = {**Thing.METAL, PAINT: .8}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, 0, 0), (.032, .028, .012), .005); s = np.maximum(np.abs(np.hypot(x, np.maximum(y - .045, 0)) - .021) - .005, np.maximum(np.abs(z) - .005, .02 - y)); return layers([(b, PAINT), (s, STEEL_), (cyl(P, (0, -.008, .010), (0, -.008, .0135), .008), RUBBER)])
    size = ((-.036, -.032, -.016), (.036, .075, .018), .0014, 900)

class Van(Thing):
    """Candongueiro: the blue and white minibus that carries Luanda, front along +z."""
    coat = (.60, .61, .60); second = (.030, .165, .42); scale = 1.6; chip = .62; dirt = .5; soil = (.23, .17, .12)
    def body(self, P):
        x, y, z = P.T; w = .84 - .10 * np.clip(y - 1.15, 0, 1) ** 1.6; b = box(P * v(1, 1, 1), (0, 1.12, -.12), (.84, .82, 2.28), .14); b = smax(b, np.abs(x) - w, .05); b = smax(b, (z - 2.10) * .86 + (y - 1.18) * .52 - .06, .10); b = smin(b, box(P, (0, .74, 1.98), (.82, .34, .36), .12), .12); return b
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p)); b = self.body(P)
        # glass all round
        ws = np.maximum(np.maximum(1.20 - y, y - 1.72), np.maximum(mx - .66, 1.55 - z)); sd = np.maximum(np.maximum(1.22 - y, y - 1.70), .62 - mx); sd = np.maximum(sd, -np.minimum(np.minimum(np.abs(z - 1.12) - .045, np.abs(z - .10) - .04), np.abs(z + 1.05) - .04)); sd = np.maximum(sd, np.maximum(z - 1.72 + (y - 1.2) * .5, -2.14 - z)); bw = np.maximum(np.maximum(1.25 - y, y - 1.68), np.maximum(mx - .60, z + 2.20)); gl = np.minimum(np.minimum(ws, sd), bw); c = np.maximum(b, -np.maximum(gl, -(b + .018)))
        for zz in (1.12, .10): c += .007 * ((np.abs(z - zz) < .007) & (y > .42) & (y < 1.76) & (mx > .5))
        c += .007 * ((np.abs(y - .98) < .006) & (z < .1) & (z > -1.05) & (x < 0)); arch = np.minimum(np.hypot(y - .34, z - 1.52), np.hypot(y - .34, z + 1.42)) - .40; c = np.maximum(c, -np.maximum(arch, .52 - mx)); band = (y > .62) & (y < 1.13); add(np.where(band, 9, c), PAINT); add(np.where(band, c, 9), PLASTIC_); add(b + .017, GLASS_)
        add(np.minimum(box(P, (0, .46, 2.32), (.82, .085, .05), .03), box(P, (0, .46, -2.40), (.82, .085, .04), .03)), RUBBER); add(np.minimum(box(M, (.63, .78, 2.33), (.15, .075, .03), .02), box(M, (.72, .86, -2.40), (.05, .16, .02), .012)), LIGHT); add(np.maximum(box(P, (0, .78, 2.345), (.44, .055, .02), .01) + .010 * (np.abs((y / .03) % 1 - .5) < .2), -9 + 0 * x), RUBBER)
        add(np.minimum(cap(M, (.80, 1.26, 1.50), (.98, 1.30, 1.56), .010), box(M, (1.00, 1.34, 1.57), (.03, .10, .07), .02)), RUBBER); add(box(P, (0, 1.985, -.3), (.62, .015, 1.4), .01) + .02 * (np.abs((z / .34) % 1 - .5) < .38), STEEL_); add(np.min([cap(M, (.62, 1.93, zz), (.62, 2.02, zz), .014) for zz in (-1.6, -.3, 1.0)], 0), STEEL_); add(box(P, (0, .62, 2.36), (.24, .055, .008), .004), LIGHT)
        t, r = [], []
        for zz in (1.52, -1.42): a, d = wheel(M, .74, .33, zz, .33, .21); t.append(a); r.append(d)
        add(np.minimum(*t), RUBBER); add(np.minimum(*r), STEEL_); return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == PLASTIC_; r[k] = .38; return c, r, m
    size = ((-1.06, -.01, -2.48), (1.06, 2.06, 2.44), .0150, 14000)

class Mota(Thing):
    """The light motorcycle on which half the town gets about, front along +z. `gente`: with the man who drives it and his yellow vest."""
    coat = (.42, .028, .022); second = (.60, .66, .05); scale = .8; chip = .62; dirt = .45; soil = (.23, .17, .12); gente = False
    COL = {CLOTH_: (.030, .045, .085), LEATHER: (.105, .050, .028)}
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p)); mn = lambda *a: np.min(a, 0)
        T, Rm = [], []
        for zz in (.64, -.62):  # tyres, spokes as a disc with holes, hubs
            q = P - v(0, .295, zz); d = np.hypot(q[:, 1], q[:, 2]); T.append(np.hypot(d - .250, x) - .046); an = np.arctan2(q[:, 1], q[:, 2]); sp = np.maximum(np.maximum(np.abs(x) - .007, d - .22), .008 + .0 * x - (.020 - np.abs(((an * 9 / np.pi) % 1) - .5) * np.maximum(d, .04) * .36)); Rm.append(mn(np.maximum(np.abs(d - .208) - .010, np.abs(x) - .020), np.maximum(d - .045, np.abs(x) - .055), sp))
        add(mn(*T), RUBBER); add(mn(*Rm), STEEL_)
        # fork, frame, swing arm, exhaust, engine with its fins, bars, mirrors, stand
        fork = mn(cap(M, (.075, .30, .64), (.075, .86, .40), .019), cap(M, (.075, .86, .40), (.05, .96, .36), .016)); arm = cap(M, (.085, .295, -.62), (.085, .36, -.12), .017); shock = cap(M, (.10, .32, -.52), (.11, .66, -.40), .026) + .004 * np.sin(y * 260)
        fin = box(P, (0, .50, .13), (.075, .11, .075), .02) + .006 * (np.abs((y / .022) % 1 - .5) < .22); eng = smin(box(P, (0, .335, .04), (.105, .085, .15), .04), cyl(P, (-.13, .33, -.02), (.13, .33, -.02), .075, .015), .02)
        ex = mn(cap(P, (.06, .50, .20), (.10, .27, .20), .018), cap(P, (.10, .27, .20), (.125, .27, -.22), .018), cap(P, (.125, .27, -.20), (.14, .37, -.74), .034, .044)); bars = mn(cap(M, (0, .985, .345), (.16, 1.02, .345), .012), cap(M, (.16, 1.02, .345), (.335, 1.03, .27), .012)); mir = mn(cap(M, (.22, 1.03, .31), (.26, 1.16, .33), .006), ell(M, (.275, 1.19, .33), (.055, .038, .012)))
        add(mn(fork, arm, ex, bars), STEEL_); add(mn(shock, fin, eng, cap(P, (-.09, .28, -.04), (-.17, .02, -.02), .010), cap(P, (0, .86, .37), (0, .40, .22), .024), cap(P, (0, .72, .26), (0, .64, -.42), .024), mir), RUBBER); add(mn(cap(M, (.255, 1.026, .305), (.345, 1.03, .265), .019), cap(M, (.09, .30, .03), (.21, .30, .03), .014), cap(M, (.09, .37, -.40), (.19, .37, -.40), .012)), RUBBER)
        # tank, side covers, tail, both mudguards, headlamp in its shell
        tank = smin(ell(P, (0, .81, .12), (.125, .105, .235)), ell(P, (0, .78, -.02), (.095, .085, .15)), .05); cov = np.maximum(ell(P, (0, .60, -.24), (.125, .10, .19)), -box(P, (0, .60, -.24), (.05, .2, .3), .01)); tail = cap(P, (0, .74, -.38), (0, .80, -.74), .080, .045); gd = lambda zz, a0, a1, r0: np.maximum(np.maximum(np.abs(np.hypot(y - .295, z - zz) - r0) - .007, np.abs(x) - .062), np.maximum(a0 - np.arctan2(y - .295, z - zz), np.arctan2(y - .295, z - zz) - a1))
        add(mn(tank, cov, tail, gd(.64, .35, 2.5, .325), gd(-.62, .9, 3.05, .345), np.maximum(ell(P, (0, .90, .46), (.095, .095, .10)), z - .515)), PAINT); add(mn(np.maximum(ell(P, (0, .90, .485), (.080, .080, .055)), .505 - z), box(P, (0, .755, -.79), (.045, .028, .02), .008)), LIGHT)
        add(smin(box(P, (0, .845, -.16), (.115, .038, .17), .034), box(P, (0, .865, -.48), (.120, .040, .22), .036), .04), WOOD_)
        add(box(P, (0, .56, -.96), (.085, .055, .004), .003), LIGHT)
        if self.gente:
            f = lambda k, a, b, r0, r1: cap(M, a, b, r0, r1); hip = ell(P, (0, .95, -.16), (.165, .115, .135)); leg = smin(smin(f(0, (.09, .93, -.14), (.215, .80, .22), .088, .064), f(0, (.215, .80, .22), (.185, .38, .06), .062, .044), .03), hip, .05); shoe = box(M, (.180, .315, .09), (.043, .040, .125), .035)
            chest = smin(ell(P, (0, 1.20, -.13), (.175, .22, .115)), ell(P, (0, 1.38, -.10), (.195, .085, .10)), .08); chest = smin(chest, ell(P, (0, 1.02, -.15), (.155, .10, .12)), .06); wr = .004 * noise(P * v(22, 9, 22)); up = smin(f(0, (.195, 1.40, -.10), (.285, 1.16, .02), .060, .049), f(0, (.285, 1.16, .02), (.275, 1.07, .22), .046, .037), .02); hand = ell(M, (.285, 1.045, .285), (.044, .036, .048)); neck = cap(P, (0, 1.44, -.10), (0, 1.56, -.07), .055)
            face = ell(P, (0, 1.63, -.045), (.076, .10, .092)); hel = ell(P, (0, 1.665, -.075), (.128, .135, .150)); hel = np.maximum(np.abs(hel + .012) - .014, -np.maximum(np.maximum(1.555 - y, y - 1.70), np.maximum(-.02 - z, mx - .115))); hel = np.maximum(hel, 1.555 - y + .3 * np.maximum(-z - .1, 0)); vis = np.maximum(np.abs(ell(P, (0, 1.665, -.075), (.133, .140, .158))) - .003, np.maximum(np.maximum(1.675 - y, y - 1.735), .02 - z))
            add(leg - wr, CLOTH_); add(shoe, RUBBER); add(chest - wr - .006, PLASTIC_); add(np.minimum(up - wr, 9), GLASS_); add(np.minimum(np.minimum(hand, neck), face), LEATHER); add(hel, PAINT); add(vis, RUBBER)
        return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; s = part == WOOD_; c[s] = v(.018, .017, .016) * (.6 + .4 * ao[s])[:, None]; r[s] = .55
        if self.gente:
            q = part == GLASS_; c[q] = v(.40, .40, .38) * (.55 + .45 * ao[q])[:, None]; r[q] = .9; q = part == PLASTIC_; c[q] = np.where((np.abs(y - 1.16) < .022)[q][:, None] | (np.abs(np.abs(x) - .10) < .016)[q][:, None], v(.62, .62, .60), v(*self.second)) * (.5 + .5 * ao[q])[:, None]; r[q] = .85
            q = (part == RUBBER) & (y > 1.6); r[q] = .1; q = part == LEATHER; r[q] = .6; eye = q & (np.abs(np.abs(x) - .030) < .012) & (np.abs(y - 1.645) < .007) & (z > .02); c[eye] = v(.02, .015, .012)
        return c, r, m
    size = ((-.37, -.01, -1.0), (.37, 1.25, .97), .0066, 9000)
class MotaGente(Mota): gente = True; COL = Mota.COL; size = ((-.40, -.01, -1.0), (.40, 1.83, .97), .0076, 11000)

class Turismo(Thing):
    """A small family car such as most taxis and families drive, five doors, front along +z."""
    coat = (.42, .43, .45); scale = 1.4; chip = 1.4; dirt = .28; soil = (.23, .17, .12)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        # the lower body with its waist, the bonnet falling forward, the cabin leaning in on all sides
        lo = box(P, (0, .60, 0), (.80, .30, 1.98), .16); lo = smax(lo, (y - .90) + .10 * np.clip(z - .75, 0, 2), .05); lo = smax(lo, mx - .80 - .035 * np.cos((y - .62) * 4) + .05 * np.clip(np.abs(z) - 1.3, 0, 1), .04)
        cb = box(P, (0, 1.08, -.38), (.72, .36, 1.42), .10); cb = smax(cb, mx - .72 + .34 * (y - .92), .06); cb = smax(cb, (z - .92) * .66 + (y - .92) * .75, .06); cb = smax(cb, -(z + 1.72) * .88 + (y - .92) * .42, .07); cb = smax(cb, y - 1.445 + .03 * (z + .3) ** 2, .06); b = smin(lo, cb, .045)
        ws = np.maximum(np.maximum(.95 - y, y - 1.37), np.maximum(mx - .60 + .25 * (y - .95), .25 - z)); sd = np.maximum(np.maximum(.96 - y, y - 1.34), .5 - mx); sd = np.maximum(sd, np.maximum((z - .74) + (y - .95) * 1.05, -(z + 1.50) + (y - .95) * .55)); sd = np.maximum(sd, -np.minimum(np.abs(z + .32) - .040, np.abs(z + 1.12) - .030)); rw = np.maximum(np.maximum(1.0 - y, y - 1.34), np.maximum(mx - .56, z + 1.30)); gl = np.min([ws, sd, rw], 0); c = np.maximum(b, -np.maximum(gl, -(b + .016)))
        for zz in (.72, -.32, -1.16): c += .006 * ((np.abs(z - zz + .10 * (y - .9) * (zz > 0)) < .006) & (y > .36) & (y < 1.36) & (mx > .5))
        c += .006 * ((np.abs(y - .885) < .005) & (z > .85) & (mx < .66)); c += .006 * ((np.abs(mx - .66) < .005) & (z > .85) & (y > .7)); arch = np.minimum(np.hypot(y - .31, z - 1.26), np.hypot(y - .31, z + 1.22)) - .355; c = np.maximum(c, -np.maximum(arch, .56 - mx)); add(c, PAINT); add(b + .015, GLASS_)
        add(np.min([box(M, (.80, .80, zz), (.022, .012, .07), .008) for zz in (-.18, -1.0)], 0), PAINT); add(smin(box(M, (.88, .99, .60), (.075, .055, .05), .03), cap(M, (.72, .95, .62), (.84, .97, .61), .018), .01), PAINT)
        # grille, bumpers, lamps, plates
        add(np.maximum(box(P, (0, .66, 1.985), (.36, .050, .03), .015) + .008 * (np.abs((y / .022) % 1 - .5) < .22), -9 + 0 * x), RUBBER); add(box(P, (0, .42, 1.985), (.52, .055, .03), .02), RUBBER); add(np.minimum(np.maximum(ell(M, (.60, .70, 1.90), (.19, .085, .12)), -9 + 0 * x), box(M, (.70, .82, -1.945), (.09, .10, .05), .03)), LIGHT); add(np.minimum(box(P, (0, .50, 2.005), (.24, .052, .006), .004), box(P, (0, .62, -1.99), (.24, .052, .010), .004)), LIGHT); add(np.minimum(box(P, (0, .34, 1.97), (.74, .035, .04), .02), box(P, (0, .36, -1.97), (.74, .05, .04), .02)), RUBBER)
        t, r = [], []
        for zz in (1.26, -1.22): a, d = wheel(M, .70, .31, zz, .305, .19, .003); t.append(a); r.append(d)
        add(np.minimum(*t), RUBBER); add(np.minimum(*r), STEEL_); return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = (part == LIGHT) & (P[:, 2] < -1.8) & (np.abs(P[:, 0]) > .5); c[k] = v(.36, .02, .015); return c, r, m
    size = ((-.99, -.01, -2.08), (.99, 1.50, 2.08), .0135, 9000)

class Bus(Thing):
    """A town bus, ten metres long, white over orange, front along +z. The doors are on its right, which is where the kerb is."""
    coat = (.62, .62, .59); second = (.62, .20, .030); scale = 2.2; chip = .75; dirt = .45; soil = (.23, .17, .12)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        b = box(P, (0, 1.66, 0), (1.20, 1.24, 4.95), .16); b = smax(b, (z - 4.86) + (y - 1.7) * .10, .08); b = smax(b, np.abs(x) - (1.20 - .05 * np.clip(y - 1.5, 0, 2)), .04)
        ws = np.maximum(np.maximum(1.42 - y, y - 2.44), np.maximum(mx - 1.02, 4.3 - z)); post = np.min([np.abs(z - q) - .045 for q in (-4.05, -2.70, -1.35, 0., 1.35, 2.70, 3.95)], 0)
        sd = np.maximum(np.maximum(np.maximum(1.50 - y, y - 2.36), .9 - mx), np.maximum(-post, np.maximum(z - 4.45, -4.6 - z))); bw = np.maximum(np.maximum(1.60 - y, y - 2.34), np.maximum(mx - .92, z + 4.6)); dr = np.min([np.maximum(np.maximum(np.abs(z - q) - .50, x + .9), np.maximum(.52 - y, y - 2.36)) for q in (3.32, -.68)], 0)
        gl = np.min([ws, sd, bw, dr], 0); c = np.maximum(b, -np.maximum(gl, -(b + .022)))
        for q in (3.32, -.68): c += .010 * ((np.minimum(np.abs(z - q), np.abs(np.abs(z - q) - .56)) < .012) & (y > .45) & (y < 2.44) & (x < -.9))
        arch = np.minimum(np.hypot(y - .50, z - 3.0), np.hypot(y - .50, z + 2.75)) - .62; c = np.maximum(c, -np.maximum(arch, .74 - mx)); band = (y > .55) & (y < 1.38); add(np.where(band, 9, c), PAINT); add(np.where(band, c, 9), PLASTIC_); add(b + .021, GLASS_)
        # the rails of the doors, bumpers, lamps, the board that says where it goes, mirrors, the box on the roof
        add(np.min([cap(P, (-1.20, .75, q), (-1.20, 2.2, q), .016) for q in (3.32, -.68)], 0), STEEL_); add(np.minimum(box(P, (0, .50, 4.98), (1.14, .13, .06), .04), box(P, (0, .50, -4.98), (1.14, .13, .05), .04)), RUBBER)
        add(np.minimum(box(M, (.86, .86, 4.97), (.20, .10, .03), .03), box(M, (1.02, 1.10, -4.97), (.07, .24, .02), .015)), LIGHT); add(box(P, (0, 2.62, 4.80), (.82, .13, .03), .02), RUBBER); add(box(P, (0, 2.62, 4.835), (.62, .070, .006), .004), LIGHT)
        add(np.minimum(cap(M, (1.10, 2.36, 4.72), (1.36, 2.30, 5.02), .016), box(M, (1.38, 2.08, 5.04), (.05, .20, .10), .03)), RUBBER); add(box(P, (0, 2.98, -1.6), (.72, .10, 1.1), .05) + .012 * (np.abs((z / .16) % 1 - .5) < .25), STEEL_)
        t, r = [], []
        for zz in (3.0, -2.75): a, d = wheel(M, 1.05, .50, zz, .50, .28); t.append(a); r.append(d)
        add(np.minimum(*t), RUBBER); add(np.minimum(*r), STEEL_); return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == PLASTIC_; r[k] = .38; return c, r, m
    size = ((-1.52, -.01, -5.10), (1.52, 3.14, 5.22), .0300, 14000)

class Signal(Thing):
    """A traffic light on its post. The lamps look along +z; what shines in them is lit by the game."""
    coat = (.055, .060, .060); second = (.50, .36, .03); scale = 1.2; chip = .8; dirt = .35
    def sdf(self, P):
        x, y, z = P.T; D = []; add = lambda d, p: D.append((d, p))
        add(np.minimum(cyl(P, (0, 0, 0), (0, 3.15, 0), .052, .01), cyl(P, (0, 0, 0), (0, .34, 0), .095, .02)), STEEL_); add(box(P, (0, 2.72, .13), (.155, .46, .11), .04), PAINT); add(box(P, (0, 2.72, .02), (.25, .56, .012), .03), RUBBER)
        for q in (3.02, 2.72, 2.42):
            h = np.hypot(x, y - q); add(np.maximum(np.maximum(np.abs(h - .118) - .010, -(y - q) - .02), np.abs(z - .31) - .08), PAINT); add(np.maximum(h - .102, np.abs(z - .235) - .012), RUBBER)
        # for whoever walks: a button at the height of a hand
        add(box(P, (0, 1.12, .075), (.055, .10, .035), .015), PLASTIC_); return layers(D)
    size = ((-.28, -.01, -.12), (.28, 3.32, .42), .0085, 2600)

class Shelter(Thing):
    """Where one waits for the taxi: four posts, a roof of zinc, a back of slats, a bench, and the blue plate. Open towards +z."""
    coat = (.030, .145, .33); second = (.62, .62, .58); scale = 1.6; chip = .7; dirt = .5; soil = (.23, .17, .12)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        add(np.minimum(cyl(M, (1.62, 0, -.52), (1.62, 2.36, -.52), .036), cyl(M, (1.62, 0, .52), (1.62, 2.44, .52), .036)), STEEL_)
        r = y - 2.42 - .06 * z; add(np.maximum(np.maximum(np.abs(r + .010 * np.sin(x * 48)) - .014, mx - 1.86), np.abs(z) - .80), STEEL_); add(np.maximum(np.maximum(np.abs(r) - .085, mx - 1.86), np.abs(z - .80) - .018), PAINT)
        for h in (.62, .92, 1.22, 1.52, 1.82): add(box(P, (0, h, -.545), (1.62, .105, .013), .006), PAINT if h > 1.4 else WOOD_)
        add(box(P, (0, .46, -.30), (1.28, .028, .17), .012) + .01 * (np.abs((z / .115) % 1 - .5) > .44), WOOD_); add(np.min([box(M, (.95, .23, -.30), (.024, .22, .13), .006)], 0), STEEL_)
        add(cyl(P, (2.12, 0, .55), (2.12, 2.86, .55), .030), STEEL_); add(box(P, (2.12, 2.56, .59), (.27, .30, .012), .03), PAINT)
        # a white minibus on it
        X = x - 2.12; Y = y - 2.56; b = np.maximum(np.abs(X) - .175, np.abs(Y - .015) - .085); b = np.maximum(b, -np.maximum(np.abs(np.abs(X) - .085) - .055, np.abs(Y - .045) - .030)); b = np.minimum(b, np.hypot(np.abs(X) - .10, Y + .085) - .036); add(np.maximum(b, np.abs(z - .604) - .005), PLASTIC_); return layers(D)
    size = ((-1.92, -.01, -.86), (2.44, 2.92, .90), .0150, 5200)

def doorway(P, holes):
    """Inside of the openings, each a middle and half its size: below nought."""
    return np.min([box(P, c, h, .02) for c, h in holes], 0)
TAXI, BUS = [((-.80, 1.10, -.475), (.66, .665, .545))], [((-1.12, 1.44, z), (.80, .95, .49)) for z in (3.32, -.68)]
class Open(Thing):
    """A car of which the doors are things of their own: here is the hole, dark, with a seat in it."""
    def sdf(self, P):
        d, part = super().sdf(P); h = doorway(P, self.HOLES); e = np.maximum(d, -h); part = np.where(-h > d + .001, RUBBER, part); n = [(e, part)]
        for c, q in self.HOLES: n.append((box(P, (c[0] + q[0] - .22, c[1] - q[1] + .30, c[2]), (.20, .07, q[2] - .06), .03), np.full(len(d), PLASTIC_))); n.append((box(P, (c[0] + q[0] - .05, c[1] - q[1] + .62, c[2]), (.05, .32, q[2] - .06), .03), np.full(len(d), PLASTIC_)))
        D = np.stack([a for a, _ in n]); k = D.argmin(0); return D.min(0), np.stack([b for _, b in n])[k, np.arange(len(d))]
class Door(Thing):
    """And the door that belongs in it, where it is when it is shut."""
    def sdf(self, P):
        d, part = super().sdf(P); h = doorway(P, [(c, tuple(v - .012 for v in q)) for c, q in self.HOLES]); w = self.SKIN - np.abs(P[:, 0]); return np.maximum(np.maximum(d, h), w), part
class Taxi(Open, Van): HOLES = TAXI
class TaxiDoor(Door, Van): HOLES = TAXI; SKIN = .66; size = ((-1.0, .36, -1.10), (-.60, 1.84, .14), .0080, 2600)
class BusOpen(Open, Bus): HOLES = BUS
class BusDoor(Door, Bus): HOLES = BUS; SKIN = 1.06; size = ((-1.30, .40, -1.30), (-1.0, 2.50, 3.95), .0150, 3000)

class Suv(Thing):
    """A big dark four-wheel drive, the car of people who do not queue. Front along +z."""
    coat = (.010, .011, .013); scale = 1.5; chip = 9; dirt = .022; soil = (.10, .070, .045); ROUGH = {**Thing.ROUGH, PAINT: .24}
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p)); lo = box(P, (0, .80, 0), (.96, .34, 2.42), .12); lo = smin(lo, box(P, (0, 1.02, 1.55), (.90, .14, .84), .10), .08); hi = box(P, (0, 1.42, -.62), (.86 , .44, 1.62), .12); hi = smax(hi, (z - .78) * .70 + (y - 1.30) * .72, .07); hi = smax(hi, -(z + 2.12) * .94 + (y - 1.2) * .33 - .06, .07); hi = smax(hi, mx - .92 + .26 * np.clip(y - 1.12, 0, 1), .04); b = smin(lo, hi, .05)
        g = np.maximum(np.maximum(1.17 - y, y - 1.66), .55 - mx); g = np.maximum(g, -np.minimum(np.abs(z + .22) - .04, np.abs(z + 1.18) - .05)); g = np.maximum(g, np.maximum(z - .62 + (y - 1.2) * .9, -2.02 - z + (y - 1.2) * .3)); fw = np.maximum(np.maximum(1.20 - y, y - 1.70), np.maximum(mx - .70, .2 - z)); bw = np.maximum(np.maximum(1.24 - y, y - 1.62), np.maximum(mx - .62, z + 1.95)); gl = np.minimum(np.minimum(g, fw), bw); arch = np.minimum(np.hypot(y - .40, z - 1.48), np.hypot(y - .40, z + 1.46)) - .49; c = np.maximum(b, -np.maximum(gl, -(b + .016))); c = np.maximum(c, -np.maximum(arch, .60 - mx))
        for zz in (.62, -.24, -1.20): c += .006 * ((np.abs(z - zz) < .006) & (y > .52) & (y < 1.72) & (mx > .5))
        add(c, PAINT); add(b + .015, GLASS_); gr = np.maximum(np.maximum(np.abs(y - .90) - .13, mx - .52), 2.30 - z); add(np.maximum(gr, b - .012) + .012 * (np.abs((y / .055) % 1 - .5) < .22), STEEL_); add(np.minimum(np.maximum(box(M, (.76, .94, 2.33), (.17, .085, .14), .03), b - .010), np.maximum(box(M, (.88, 1.05, -2.38), (.06, .19, .10), .02), b - .010)), LIGHT); add(np.minimum(np.maximum(np.abs(arch) - .035, np.abs(mx - .95) - .045), box(M, (.98, .47, 0), (.06, .035, .86), .02)), RUBBER); add(box(M, (1.05, 1.24, .62), (.09, .075, .05), .03), PAINT); add(box(M, (.70, 1.89, -.65), (.022, .022, 1.2), .015), STEEL_)
        t, r = [], []
        for zz in (1.48, -1.46): a, d = wheel(M, .86, .40, zz, .40, .27); t.append(a); r.append(d)
        add(np.minimum(*t), RUBBER); add(np.minimum(*r), STEEL_); return layers(D)
    size = ((-1.16, -.01, -2.50), (1.16, 1.94, 2.50), .0155, 14000)

class Holdall(Thing):
    """A bag of strong cloth with two handles, full of something heavy."""
    coat = (.020, .024, .020); second = (.012, .012, .012); scale = .4; dirt = .16; chip = 9; COL = {CLOTH_: (.030, .036, .028)}; ROUGH = {**Thing.ROUGH, CLOTH_: .94}
    def sdf(self, P):
        x, y, z = P.T; sag = .018 * np.cos(z * 7.5) * (y > .1); b = box(P, (0, .125 + 0 * x[0] * 0, 0), (.115, .095, .315), .075) if False else box(np.stack([x, y - sag, z], 1), (0, .125, 0), (.120, .100, .315), .085); b -= .005 * noise(P * 11) + .004 * np.sin(z * 34 + x * 18) * np.clip(.7 - np.abs(z) * 2, 0, 1); b = np.maximum(b, .002 - y); h = np.min([np.maximum(np.hypot(np.hypot(z / 1.0, (y - .205) * 1.05) - .115, x - s * .055) - .0085, .17 - y) for s in (-1, 1)], 0); zip_ = np.maximum(np.abs(b) - .003, np.maximum(np.abs(x) - .007, .12 - y)); st = np.min([np.maximum(np.abs(b) - .0035, np.abs(np.abs(z) - .115) - .016)], 0); return layers([(b, CLOTH_), (h, LEATHER), (zip_, STEEL_), (st, LEATHER)])
    size = ((-.16, -.003, -.36), (.16, .36, .36), .0062, 2600)
class Safe(Thing):
    """An old iron safe without its door: there is a shelf inside."""
    coat = (.045, .062, .050); second = (.012, .012, .013); scale = .5; chip = .52; dirt = .10; soil = (.12, .09, .06)
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .33, 0), (.265, .30, .235), .012); b = np.maximum(b, -box(P, (0, .33, .06), (.205, .240, .235), .006)); b = np.minimum(b, np.min([box(P, (a, .016, c), (.045, .016, .045), .006) for a in (-.20, .20) for c in (-.17, .17)], 0)); return layers([(b, PAINT), (box(P, (0, .335, .02), (.206, .006, .17), .002), STEEL_), (np.min([cyl(P, (-.250, y0, .236), (-.250, y0 + .07, .236), .013) for y0 in (.12, .46)], 0), STEEL_)])
    size = ((-.28, -.003, -.245), (.28, .64, .255), .0065, 2600)
class SafeDoor(Thing):
    """Its door, hinged at x = 0 and reaching to +x: keys, a small window, a wheel."""
    coat = (.050, .068, .055); second = (.014, .014, .015); scale = .4; chip = .55; dirt = .05; soil = (.12, .09, .06); COL = {GLASS_: (.010, .035, .018), LIGHT: (.42, .40, .34)}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (.250, .33, .018), (.246, .280, .020), .006); b = np.minimum(b, box(P, (.250, .33, -.022), (.198, .232, .024), .004)); q = np.min([box(P, (.105 + (i % 3) * .036, .420 - (i // 3) * .036, .040), (.0135, .0135, .005), .003) for i in range(12)], 0); w = np.minimum(np.hypot(np.hypot(x - .355, y - .300) - .068, z - .068) - .0085, np.min([cap(P, (.355, .300, .066), (.355 + .068 * np.cos(a), .300 + .068 * np.sin(a), .068), .0065) for a in (.5, 2.594, 4.689)], 0)); w = np.minimum(w, cyl(P, (.355, .300, .03), (.355, .300, .078), .016)); return layers([(b, PAINT), (box(P, (.141, .384, .037), (.066, .100, .004), .004), PLASTIC_), (q, LIGHT), (box(P, (.141, .466, .041), (.052, .013, .003), .002), GLASS_), (w, STEEL_)])
    size = ((-.005, .04, -.05), (.505, .62, .085), .0055, 3000)
class Keys(Thing):
    """Twelve keys and a window, screwed to a wall. It looks along its own +z."""
    coat = (.30, .31, .32); second = (.016, .016, .018); scale = .15; dirt = .04; COL = {GLASS_: (.010, .035, .018), LIGHT: (.50, .50, .48)}
    def sdf(self, P): return layers([(box(P, (0, 0, .012), (.052, .082, .014), .006), PAINT), (np.min([box(P, (-.028 + (i % 3) * .028, .018 - (i // 3) * .026, .027), (.0105, .0095, .004), .002) for i in range(12)], 0), LIGHT), (box(P, (0, .056, .0265), (.040, .012, .0025), .002), GLASS_)])
    size = ((-.056, -.086, -.004), (.056, .086, .034), .0021, 900)
class Lookout(Thing):
    """A camera under its little roof. The bracket is at the origin, it looks along its own +z."""
    coat = (.62, .62, .60); second = (.02, .02, .022); scale = .25; dirt = .10; COL = {GLASS_: (.010, .012, .020)}
    def sdf(self, P):
        x, y, z = P.T; b = np.minimum(box(P, (0, 0, .13), (.040, .038, .110), .010), box(P, (0, .046, .150), (.049, .004, .130), .002)); a = np.min([cap(P, (0, -.045, -.05), (0, -.030, .07), .014), cyl(P, (0, -.045, -.085), (0, -.045, -.055), .038)], 0); return layers([(b, PAINT), (a, STEEL_), (cyl(P, (0, -.002, .238), (0, -.002, .243), .031), PLASTIC_), (ell(P, (0, -.002, .240), (.022, .022, .010)), GLASS_)])
    size = ((-.055, -.09, -.09), (.055, .056, .285), .0036, 1100)
class Shroud(Thing):
    """The jeep under a tarpaulin."""
    coat = (.085, .080, .050); scale = 1.2; dirt = .25; soil = (.20, .13, .08); chip = 9; ROUGH = {**Thing.ROUGH, CLOTH_: .96}; COL = {CLOTH_: (.088, .082, .050)}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .62, 0), (.98, .60, 2.34), .16); b = smin(b, box(P, (0, 1.38, -.42), (.72, .46, 1.36), .18), .30); a = np.arctan2(z * .45, x); b -= .030 * np.sin(a * 19 + 2.2 * np.sin(y * 4)) * np.clip(1.15 - y, 0, 1) + .020 * np.sin(z * 5.2 + x * 3 + 2 * np.sin(y * 3)) + .012 * noise(P * 3.1); b = np.maximum(b, .01 + .05 * np.sin(a * 11) - y); return layers([(b, CLOTH_), (np.min([np.hypot(np.hypot(z - k, 0 * z), np.abs(b) - .004) - .014 for k in (-1.3, .9)], 0), LEATHER)])
    size = ((-1.16, -.01, -2.56), (1.16, 1.98, 2.56), .017, 7000)

class Cockpit(Thing):
    """The same car seen by whoever drives it: bonnet, dashboard, pillars, doors and mirrors. No glass, the windows are down."""
    coat = (.010, .011, .013); second = (.022, .021, .020); scale = 1.; chip = 9; dirt = .03; soil = (.10, .070, .045); COL = {LEATHER: (.052, .036, .026), CLOTH_: (.075, .068, .058), LIGHT: (.62, .60, .55), GLASS_: (.30, .33, .36), WOOD_: (.16, .075, .030)}; ROUGH = {**Thing.ROUGH, PAINT: .46, PLASTIC_: .72, LEATHER: .55, CLOTH_: .95, GLASS_: .06, WOOD_: .28}; METAL = {**Thing.METAL, GLASS_: .9}
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        # bonnet with its two ridges, wings, bulkhead
        ho = box(P, (0, 1.02, 1.62), (.90, .135, .78), .09); ho = smin(ho, box(M, (.80, 1.05, 1.62), (.10, .125, .80), .05), .03); add(ho, PAINT); add(np.minimum(box(M, (.80, .82, .84), (.11, .30, .10), .04), box(P, (0, .74, .86), (.86, .22, .05), .02)), PAINT)
        # screen: pillars, header, wipers
        add(np.min([cap(M, (.80, 1.12, .82), (.665, 1.70, .26), .032), cap(M, (.665, 1.70, .26), (.665, 1.75, -1.6), .030)], 0), PAINT); add(box(P, (0, 1.735, .22), (.68, .035, .055), .02), CLOTH_); add(box(P, (0, 1.79, -.62), (.70, .028, .90), .02) - .001 * noise(P * 60), CLOTH_); add(np.minimum(cap(P, (.10, 1.165, .92), (.62, 1.235, .845), .0075), cap(P, (-.55, 1.165, .92), (-.02, 1.235, .845), .0075)), RUBBER)
        # dashboard: a padded shelf, the hood over the dials, vents, radio, glove box
        da = box(P, (0, 1.055, .66), (.80, .055, .17), .04); da = smin(da, box(P, (0, .905, .60), (.79, .115, .10), .04), .05); da = smin(da, ell(P, (.38, 1.130, .60), (.205, .060, .110)), .04); da = np.maximum(da, -box(P, (.38, 1.085, .475), (.165, .052, .065), .02)); da = smin(da, box(P, (0, .73, .45), (.115, .17, .26), .04), .05); da += .0008 * noise(P * 140); add(da, PLASTIC_)
        add(np.minimum(cyl(P, (.455, 1.088, .515), (.455, 1.088, .530), .043), cyl(P, (.325, 1.088, .515), (.325, 1.088, .530), .043)), LIGHT); add(np.min([np.maximum(np.abs(np.hypot(x - a, y - 1.088) - .045) - .0035, np.abs(z - .508) - .010) for a in (.455, .325)], 0), STEEL_); add(np.min([cap(P, (.455, 1.088, .507), (.428, 1.072, .505), .0022), cap(P, (.325, 1.088, .507), (.337, 1.116, .505), .0022)], 0), LEATHER)
        add(np.maximum(box(M, (.67, 1.000, .492), (.075, .034, .012), .008), -9 + 0 * x) + .006 * (np.abs((y / .014) % 1 - .5) < .22), RUBBER); add(box(P, (0, .945, .494), (.100, .030, .010), .004), RUBBER); add(np.min([box(P, (0, .945, .483), (.052, .012, .002), .001)], 0), GLASS_); add(np.min([cyl(P, (s * .080, .945, .484), (s * .080, .945, .470), .012, .002) for s in (-1, 1)] + [cyl(P, (-.055 + i * .055, .865, .494), (-.055 + i * .055, .865, .476), .017, .003) for i in range(3)], 0), PLASTIC_); add(box(P, (-.42, .925, .496), (.20, .055, .006), .006), WOOD_); add(box(P, (-.42, .966, .486), (.03, .007, .008), .004), STEEL_)
        # doors with armrest and handle, sills
        dr = box(M, (.895, .84, -.36), (.045, .275, .98), .03); dr = smin(dr, box(M, (.840, .885, -.32), (.045, .035, .28), .025), .03); add(dr, PLASTIC_); add(box(M, (.905, 1.125, -.36), (.040, .014, .98), .01), PAINT); add(cap(M, (.835, .985, .10), (.835, .985, -.06), .011), STEEL_); add(cap(M, (.80, 1.13, -.62), (.665, 1.72, -.62), .034), PAINT)
        # mirrors and what hangs from the one inside
        add(np.minimum(box(M, (1.055, 1.235, .50), (.095, .075, .040), .03), cap(M, (.93, 1.17, .56), (1.0, 1.20, .52), .020)), PAINT); add(box(M, (1.055, 1.235, .459), (.082, .062, .003), .002), GLASS_); add(np.minimum(box(P, (0, 1.625, .225), (.125, .036, .016), .014), cap(P, (0, 1.64, .23), (0, 1.72, .24), .008)), PLASTIC_); add(box(P, (0, 1.625, .207), (.115, .029, .003), .002), GLASS_); add(cap(P, (.020, 1.595, .21), (.022, 1.50, .215), .0014), LEATHER)
        # gear lever, handbrake, seats behind
        add(cap(P, (.0, .80, .16), (.015, .98, .10), .010), STEEL_); add(ell(P, (.015, 1.000, .095), (.024, .030, .024)), LEATHER); se = np.minimum(box(M, (.38, .64, -.42), (.24, .10, .26), .07), box(M, (.38, 1.02, -.74), (.23, .36, .07), .06, rot(x=8))); se = np.minimum(se, box(M, (.38, 1.46, -.83), (.13, .10, .045), .04)); se = np.minimum(se, np.minimum(box(P, (0, .62, -1.40), (.68, .10, .26), .06), box(P, (0, 1.0, -1.72), (.68, .34, .07), .06))); add(se - .002 * noise(P * 20), CLOTH_); add(np.minimum(box(P, (0, .40, -.5), (.84, .03, 1.5), .01), box(P, (0, 1.05, -2.0), (.82, .70, .04), .02)), RUBBER); return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = (np.abs(P[:, 0] - .020) < .012) & (P[:, 1] < 1.595) & (P[:, 1] > 1.49) & (P[:, 2] < .23); c[k] = np.where((P[k, 1] > 1.545)[:, None], np.array((.42, .015, .02), F), np.array((.010, .010, .010), F)); d = part == LIGHT; q = P[d]; c[d] = np.where((np.abs(np.hypot(np.abs(np.abs(q[:, 0] - .39) - .065), q[:, 1] - 1.088) - .034) < .0035)[:, None], .55, .035); c *= (.35 + .70 * np.clip(ao * 1.15, 0, 1))[:, None]; return c, r, m
    size = ((-1.17, .36, -2.06), (1.17, 1.84, 2.44), .0135, 24000)
class SteeringWheel(Thing):
    """Three spokes, leather rim, a horn in the middle. It turns about its own z."""
    coat = (.016, .015, .015); second = (.020, .020, .021); scale = .4; chip = 9; dirt = .02; COL = {LEATHER: (.030, .020, .015)}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, y); ri = np.hypot(r - .185, z) - .0150 - .0006 * np.sin(np.arctan2(y, x) * 90); hu = np.maximum(r - .060, np.abs(z + .004 + .25 * r * r) - .020) - .006; sp = np.min([box(P @ rot(z=a), (.118, 0, -.004), (.066, .017, .0055), .005) for a in (0, 180, -90)], 0); co = cyl(P, (0, 0, .02), (0, -.004, .30), .034); return layers([(ri, LEATHER), (smin(hu, sp, .015), PAINT), (co, PLASTIC_), (np.maximum(np.abs(np.hypot(x, y) - .020) - .003, np.abs(z + .029) - .003), STEEL_)])
    size = ((-.21, -.21, -.045), (.21, .21, .31), .0046, 5000)

class Speedboat(Thing):
    """White launch, bow along +z."""
    coat = (.62, .62, .60); second = (.03, .06, .12); scale = 2.; chip = 9; dirt = .05; COL = {WOOD_: (.26, .13, .055), CLOTH_: (.52, .48, .40)}
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p)); t = np.clip((z + 3.2) / 6.6, 0, 1); w = 1.12 * np.clip(1 - np.clip((t - .42) / .58, 0, 1) ** 2.2, .0, 1) ** .8 + .005; top = .92 + .30 * t ** 2; keel = .02 + .62 * np.clip((t - .55) / .45, 0, 1) ** 2; side = mx - w * (.62 + .38 * np.clip((y - keel) / (.62), 0, 1) ** .6); h = smax(np.maximum(side * .85, y - top), keel - y + mx * .32, .05); h = np.maximum(h, np.abs(z - .1) - 3.32); inn = np.maximum(np.maximum(mx - w + .11, .42 - y), np.maximum(z - 1.1, -2.9 - z)); add(np.maximum(h, -inn) , PAINT); add(np.maximum(np.maximum(np.abs(h) - .012, np.abs(y - top + .20) - .045), .02 - mx), PLASTIC_)
        add(np.maximum(np.maximum(np.abs(y - .45) - .02, h + .10), z - 1.1) + .004 * (np.abs((x / .11) % 1 - .5) > .46), WOOD_); ws = np.maximum(np.abs((z - 1.02) * .82 + (y - 1.18) * .57) - .012, np.maximum(np.maximum(mx - .80 + .3 * np.maximum(y - 1.1, 0), 1.0 - y), y - 1.52)); add(ws, GLASS_); add(np.abs(np.maximum(mx - .80 + .3 * np.maximum(y - 1.1, 0), y - 1.52)) * .7 - .014 + 9 * (np.abs((z - 1.02) * .82 + (y - 1.18) * .57) > .02), STEEL_); add(box(P, (0, .86, .78), (.62, .22, .16), .05), PAINT); add(np.minimum(torus(P @ rot(x=35), (.34, 1.02 * .82 + .56 * .57 * 0 + .02, .56), .14, .014, 2), 9), RUBBER)
        for px, pz, hx, hz in ((.36, .02, .27, .26), (-.36, .02, .27, .26)): add(np.minimum(box(P, (px, .66, pz), (hx, .10, hz), .05), box(P, (px, .95, pz - .24), (hx, .24, .06), .05)), CLOTH_)
        add(np.minimum(box(P, (0, .66, -1.75), (.84, .10, .30), .05), box(P, (0, .92, -2.08), (.84, .20, .07), .05)), CLOTH_); en = smin(box(P, (0, 1.12, -3.42), (.22, .26, .24), .10), box(P, (0, .50, -3.40), (.07, .46, .11), .04), .06); add(en, PLASTIC_); add(np.min([cap(M, (.62, 1.18, 1.6 + i * .7), (.50 - i * .16, 1.42, 1.6 + i * .7), .012) for i in range(3)], 0), STEEL_); add(np.minimum(cap(M, (.62, 1.42, 1.5), (.20, 1.44, 3.0), .013), cap(M, (0, 1.44, 3.05), (.20, 1.44, 3.0), .013)), STEEL_); return layers(D)
    size = ((-1.2, -.02, -3.72), (1.2, 1.58, 3.46), .0190, 9000)

class Decks(Thing):
    """What a DJ stands behind: two players, a mixer and a laptop."""
    coat = (.016, .016, .018); second = (.05, .05, .055); scale = 1.; dirt = .03; chip = 9
    def sdf(self, P):
        x, y, z = P.T; D = []; add = lambda d, p: D.append((d, p))
        for s in (-1, 1):
            b = box(P, (s * .36, .045, 0), (.165, .042, .20), .008); add(b, PAINT); r = np.hypot(x - s * .36, z + .03); add(np.maximum(r - .118, np.abs(y - .092) - .008) + .0012 * (np.abs((np.arctan2(z + .03, x - s * .36) * 24 / np.pi) % 1 - .5) < .2), STEEL_); add(np.maximum(r - .050, np.abs(y - .101) - .003), LIGHT); add(np.min([cyl(P, (s * .36 - .12 + i * .045, .085, .15), (s * .36 - .12 + i * .045, .094, .15), .014) for i in range(3)], 0), LIGHT); add(box(P, (s * .36 + .135, .090, .06), (.010, .008, .06), .002), STEEL_)
        add(box(P, (0, .050, 0), (.155, .047, .20), .008), PLASTIC_); add(np.min([cyl(P, (-.10 + i * .066, .095, -.13 + j * .055), (-.10 + i * .066, .113, -.13 + j * .055), .0125, .002) for i in range(4) for j in range(4)], 0), STEEL_); add(np.min([box(P, (-.10 + i * .066, .102, .135), (.010, .008, .016), .002) for i in range(4)], 0), LIGHT); add(box(P, (0, .17, -.34), (.17, .008, .12), .004), STEEL_); add(box(P, (0, .30, -.455), (.17, .115, .006), .004, rot(x=-12)), PLASTIC_); add(box(P, (0, .302, -.447), (.155, .098, .005), .002, rot(x=-12)), LIGHT); add(np.min([cap(P, (s * .15, .0, zz), (s * .12, .165, zz), .008) for s in (-1, 1) for zz in (-.40, -.28)], 0), STEEL_); return layers(D)
    size = ((-.55, -.002, -.50), (.55, .43, .23), .0046, 4200)

class Speaker(Thing):
    """Stage loudspeaker, 1.3 m tall, cone towards +z."""
    coat = (.013, .013, .014); second = (.028, .028, .030); scale = .8; dirt = .08; chip = 9
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .65, 0), (.31, .645, .27), .02); fr = np.maximum(np.maximum(np.abs(x) - .275, np.abs(y - .65) - .60), .24 - z); b = np.maximum(b, -fr); g = np.maximum(np.maximum(np.maximum(np.abs(x) - .275, np.abs(y - .65) - .60), np.abs(z - .252) - .004), .0042 - np.hypot(((x / .016) % 1 - .5) * .016, ((y / .016) % 1 - .5) * .016) * 0 - .0042); co = [np.maximum(np.abs(np.hypot(x, y - yy) - r) - .012, np.abs(z - .258) - .008) for yy, r in ((.34, .20), (.82, .20), (1.13, .07))]; dm = [ell(P, (0, yy, .215), (r * .92, r * .92, .035)) for yy, r in ((.34, .20), (.82, .20), (1.13, .07))]; hd = np.min([np.minimum(box(P, (s * .315, .95, 0), (.012, .06, .07), .01), 9) for s in (-1, 1)], 0); return layers([(b, PAINT), (g + .004, PLASTIC_), (np.min(co, 0), STEEL_), (np.min(dm, 0), PLASTIC_), (hd, STEEL_)])
    size = ((-.335, -.002, -.28), (.335, 1.30, .275), .0068, 2600)

class Lounger(Thing):
    """Sun lounger with a mattress, head along -z."""
    COL = {WOOD_: (.27, .15, .07), CLOTH_: (.58, .55, .48)}; scale = 1.; dirt = .1
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); q = P - v(0, .30, -.30); q = q @ rot(x=32); f = np.min([box(M, (.31, .27, .20), (.028, .035, .78), .008), box(M, (.29, .13, .85), (.03, .13, .035), .006), box(M, (.29, .13, -.52), (.03, .13, .035), .006), box(P, (0, .27, .95), (.31, .035, .03), .006)], 0); sl = np.maximum(box(P, (0, .295, .34), (.30, .010, .62), .003), .012 - np.abs((z / .085) % 1) * .085); mt = smin(box(P, (0, .345, .36), (.285, .042, .62), .03), box(q, (0, .05, -.36), (.285, .042, .38), .03), .03) - .003 * noise(P * 9); pl = box(q, (0, .115, -.58), (.21, .040, .11), .035); bk = box(q, (0, -.005, -.36), (.30, .012, .39), .004); return layers([(np.minimum(np.minimum(f, sl), bk), WOOD_), (np.minimum(mt, pl), CLOTH_)])
    size = ((-.35, -.004, -.98), (.35, .84, 1.02), .0078, 2600)

class Stool(Thing):
    """Tall bar stool."""
    COL = {LEATHER: (.13, .035, .015)}; scale = .8; dirt = .05
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); s = np.maximum(r - .19, np.abs(y - .745) - .035) - .012; p = cyl(P, (0, .03, 0), (0, .72, 0), .022); b = smin(np.maximum(r - .21, np.abs(y - .012) - .010), ell(P, (0, .02, 0), (.09, .035, .09)), .03); ri = torus(P, (0, .28, 0), .15, .009); sp = np.min([cap(P, (0, .28, 0), (np.cos(a) * .15, .28, np.sin(a) * .15), .006) for a in (0, 1.57, 3.14, 4.71)], 0); return layers([(s, LEATHER), (np.min([p, b, ri, sp], 0), STEEL_)])
    size = ((-.22, -.002, -.22), (.22, .80, .22), .0050, 1500)

class Grill(Thing):
    """Half a drum on legs with fish over the coals."""
    coat = (.045, .040, .036); scale = .8; dirt = .2; COL = {CLOTH_: (.34, .22, .11), LEATHER: (.55, .10, .015)}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(y - .82, z); b = np.maximum(np.maximum(np.abs(r - .27) - .006, np.abs(x) - .44), y - .82); e = np.maximum(np.maximum(r - .27, np.abs(np.abs(x) - .44) - .006), y - .82); lg = np.min([cap(P, (s * .36, .66, t * .18), (s * .42, 0, t * .30), .015) for s in (-1, 1) for t in (-1, 1)], 0); g = np.maximum(np.minimum(np.abs(((x / .03) % 1 - .5) * .03) - .0035, np.abs(np.abs(z) - .24) - .006), np.maximum(np.abs(y - .835) - .004, np.maximum(np.abs(x) - .45, np.abs(z) - .25))); co = np.maximum(r - .245, y - .69 - .02 * noise(P * 26)); co = np.maximum(co, np.abs(x) - .42)
        fi = np.min([smin(ell(P, (-.28 + i * .14, .860, .02 * (-1) ** i), (.036, .017, .150)), np.maximum(np.abs(y - .860) - .006, np.maximum(np.abs(z - .02 * (-1) ** i + .175) - .025, np.abs(x + .28 - i * .14) - .014 - .8 * np.maximum(-(z - .02 * (-1) ** i + .165), 0))), .015) for i in range(5)], 0); return layers([(np.min([b, e, lg], 0), PAINT), (g, STEEL_), (co, LEATHER), (fi, CLOTH_)])
    size = ((-.47, -.004, -.32), (.47, .90, .32), .0066, 3600)

class Bottles(Thing):
    """A row of bottles for the shelf behind a bar, 1.2 m wide."""
    scale = .4; dirt = .02
    def sdf(self, P):
        x, y, z = P.T; i = np.clip(np.round((x + .54) / .09), 0, 12); q = np.stack([x + .54 - i * .09, y, z], 1); k = (i * 7 % 5); h = .20 + .022 * k; r = .030 + .002 * (k % 3); b = np.maximum(np.maximum(np.hypot(q[:, 0], z) - r, y - h * .68), .001 - y); n = np.maximum(np.hypot(q[:, 0], z) - .0125, np.maximum(y - h * 1.15, -y)); b = smin(b, n, .03); l = np.maximum(np.maximum(np.hypot(q[:, 0], z) - r - .0008, np.abs(y - h * .36) - .035), -z); self._i = i; return layers([(b, GLASS_), (l, LIGHT), (np.maximum(np.hypot(q[:, 0], z) - .0140, np.abs(y - h * 1.13) - .014), STEEL_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); i = np.clip(np.round((P[:, 0] + .54) / .09), 0, 12).astype(int); C = np.array([(.20, .075, .012), (.02, .09, .03), (.30, .30, .28), (.10, .012, .010), (.015, .035, .10), (.28, .16, .02)], F); g = part == GLASS_; c[g] = C[(i[g] * 5) % 6] * .8; l = part == LIGHT; L = np.array([(.50, .46, .36), (.40, .04, .03), (.03, .06, .20), (.45, .33, .04)], F); c[l] = L[(i[l] * 3) % 4]; return c, r, m
    size = ((-.58, -.002, -.045), (.58, .34, .045), .0042, 5200)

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

class Locomotive(Thing):
    """Diesel shunter of the old Benguela line, 11 m, cab towards -z, front along +z."""
    coat = (.40, .055, .025); second = (.52, .34, .03); scale = 3.; dirt = .55; soil = (.20, .13, .08)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; N = np.stack([mx, y, np.abs(z)], 1); D = []; add = lambda d, p: D.append((d, p))
        add(box(P, (0, 1.10, 0), (1.32, .14, 5.45), .03), RUBBER); add(np.minimum(box(P, (0, .98, 5.50), (1.38, .28, .06), .02), box(P, (0, .98, -5.50), (1.38, .28, .06), .02)) , PLASTIC_)
        ho = box(P, (0, 2.10, 1.75), (.86, .88, 3.45), .14); ho += .016 * ((np.abs((z / .115) % 1 - .5) < .26) & (np.abs(y - 1.95) < .45) & (z > 2.6) & (z < 4.7)); ho += .010 * ((np.abs((z / .92) % 1 - .5) < .010) & (mx > .8)); gr = (mx < .52) & (np.abs(y - 2.05) < .52) & (z > 5.1); ho += .05 * gr * (np.abs((y / .085) % 1 - .5) < .26); st = (np.abs(y - 1.62) < .085) & (mx > .80) | (np.abs(y - 1.62) < .085) & (z > 5.1); add(np.where(st, 9, ho), PAINT); add(np.where(st, ho, 9), PLASTIC_)
        ca = box(P, (0, 2.42, -3.05), (1.28, 1.22, 1.38), .10); w1 = np.maximum(np.abs(y - 2.92) - .34, np.minimum(np.maximum(np.abs(z + 3.42) - .42, np.abs(z + 3.42) * 0 - 9), np.abs(z + 2.36) - .38)); w1 = np.maximum(w1, 1.1 - mx); w2 = np.maximum(np.maximum(np.abs(y - 2.95) - .30, np.abs(mx - .74) - .36), 1.2 - np.abs(z + 3.05)); gl = np.minimum(w1, w2); s2 = np.abs(y - 1.62) < .085; c = np.maximum(ca, -np.maximum(gl, -(ca + .03))); c += .012 * ((np.abs(np.maximum(np.abs(z + 2.36) - .46, np.abs(y - 2.35) - 1.08)) < .010) & (mx > 1.2)); add(np.where(s2, 9, c), PAINT); add(np.where(s2, c, 9), PLASTIC_); add(ca + .028, GLASS_); add(smax(np.maximum(np.abs(np.hypot(x / 2.6, (y - 2.1) / 1.62) - 1) * 1.6 - .035, 3.52 - y), np.abs(z + 3.05) - 1.62, .02), STEEL_)
        add(np.min([cap(M, (1.30, 1.24, zz), (1.30, 2.10, zz), .018) for zz in np.arange(-1.4, 5.5, 1.36)], 0), PLASTIC_); add(cap(M, (1.30, 2.10, -1.5), (1.30, 2.10, 5.35), .020), PLASTIC_); add(np.minimum(cyl(P, (0, 2.9, 3.9), (0, 3.34, 3.9), .13, .01), cyl(P, (0, 2.9, .6), (0, 3.16, .6), .20, .02)), RUST); add(np.minimum(cyl(P, (.0, 2.72, 5.12), (.0, 2.72, 5.26), .15, .01), np.minimum(cyl(M, (.98, 1.02, 5.5), (.98, 1.02, 5.62), .09, .01), cyl(M, (.98, 1.02, -5.62), (.98, 1.02, -5.5), .09, .01))), LIGHT)
        q = N - v(.86, .46, 2.9); wh = np.min([np.maximum(np.hypot(y - .46, np.abs(z) - zz) - .46, np.abs(mx - .60) - .065) for zz in (2.1, 3.7)], 0); wh = np.minimum(wh, np.min([np.maximum(np.hypot(y - .46, np.abs(z) - zz) - .50, np.abs(mx - .515) - .018) for zz in (2.1, 3.7)], 0)); add(wh, RUST); add(np.minimum(box(N, (.80, .56, 2.9), (.07, .17, 1.35), .05), box(N, (.80, .50, 2.9), (.12, .22, .30), .04)), RUBBER); add(box(P, (0, .72, 0), (.92, .26, 1.25), .08), RUBBER); add(np.min([box(M, (1.18, .34 + i * .27, zz), (.14, .015, .20), .005) for i in range(3) for zz in (-4.75, 4.85)], 0), STEEL_); add(np.minimum(box(P, (0, .92, 5.72), (.07, .12, .20), .03), box(P, (0, .92, -5.72), (.07, .12, .20), .03)), STEEL_); return layers(D)
    size = ((-1.46, -.04, -5.96), (1.46, 3.78, 5.96), .0300, 20000)

class Wagon(Thing):
    """Flat wagon with stakes, 11 m, long axis along z."""
    coat = (.16, .060, .030); scale = 2.5; dirt = .7; soil = (.21, .13, .075)
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, np.abs(z)], 1); mx, mz = M[:, 0], M[:, 2]; D = []; add = lambda d, p: D.append((d, p)); add(box(P, (0, 1.16, 0), (1.28, .045, 5.30), .01) + .012 * (np.abs((z / .24) % 1 - .5) > .45), WOOD_); fr = np.minimum(box(M, (1.22, 1.00, 0), (.07, .13, 5.32), .02), box(M, (0, 1.0, 5.30), (1.28, .13, .06), .02)); fr = np.minimum(fr, np.min([box(M, (0, .98, zz), (1.2, .09, .05), .01) for zz in (0, 1.2, 2.4, 3.6)], 0)); add(np.minimum(fr, box(M, (.16, .90, 0), (.05, .16, 5.2), .02)), PAINT)
        add(np.min([box(M, (1.27, 1.72, zz), (.045, .62, .045), .008) for zz in (.75, 2.2, 3.6, 4.9)], 0), PAINT); wh = np.min([np.minimum(np.maximum(np.hypot(y - .43, mz - zz) - .43, np.abs(mx - .60) - .065), np.maximum(np.hypot(y - .43, mz - zz) - .47, np.abs(mx - .515) - .018)) for zz in (3.05, 4.45)], 0); add(wh, RUST); add(np.minimum(box(M, (.80, .50, 3.75), (.06, .15, 1.15), .05), box(M, (.78, .52, 3.75), (.12, .20, .26), .04)), RUBBER); add(np.minimum(box(M, (0, .90, 5.52), (.07, .11, .20), .03), cyl(M, (.88, .98, 5.36), (.88, .98, 5.56), .13, .02)), STEEL_); a = torus(P, (1.36, 1.02, -4.2), .23, .016, 0); add(np.minimum(a, np.min([cap(P, (1.36, 1.02, -4.2), (1.36, 1.02 + .23 * np.sin(t), -4.2 + .23 * np.cos(t)), .010) for t in (0, 2.1, 4.2)], 0)), PLASTIC_); return layers(D)
    second = (.55, .36, .03); size = ((-1.40, -.04, -5.76), (1.44, 2.38, 5.76), .0290, 11000)

class Forklift(Thing):
    """Forklift, forks along +z."""
    coat = (.56, .30, .015); scale = 1.4; dirt = .4
    def sdf(self, P):
        x, y, z = P.T; M = np.stack([np.abs(x), y, z], 1); mx = M[:, 0]; D = []; add = lambda d, p: D.append((d, p)); b = box(P, (0, .62, -.35), (.52, .32, .85), .08); b = smin(b, box(P, (0, .78, -.98), (.50, .42, .22), .12), .06); b = np.maximum(b, -box(P, (0, .86, .10), (.40, .30, .30), .05)); b += .012 * ((np.abs((y / .07) % 1 - .5) < .25) & (z < -1.12) & (mx < .34) & (np.abs(y - .80) < .20)); add(b, PAINT); add(np.min([cap(M, (.46, .95, .42), (.44, 2.06, .20), .030), cap(M, (.46, 1.10, -.92), (.44, 2.06, -.72), .030), cap(M, (.44, 2.06, .20), (.44, 2.06, -.72), .030)], 0), RUBBER); add(np.min([cap(P, (-.44, 2.06, zz), (.44, 2.06, zz), .016) for zz in np.linspace(.20, -.72, 7)], 0), RUBBER)
        add(np.minimum(box(P, (0, .92, -.36), (.23, .055, .23), .04), box(P, (0, 1.22, -.60), (.22, .27, .05), .04, rot(x=8))), LEATHER); add(np.minimum(cap(P, (0, .95, .36), (0, 1.18, .20), .020), torus(P @ rot(x=30), v(0, 1.20, .19) @ rot(x=30), .15, .014, 1)), RUBBER); ma = np.minimum(box(M, (.32, 1.10, .74), (.035, 1.05, .055), .008), np.min([box(P, (0, yy, .74), (.32, .035, .03), .008) for yy in (.18, 1.15, 2.12)], 0)); add(ma, STEEL_); add(np.minimum(box(P, (0, .34, .86), (.46, .05, .025), .006), box(P, (0, .62, .86), (.46, .05, .025), .006)), STEEL_); fk = np.minimum(box(M, (.25, .40, .90), (.055, .34, .020), .006), box(M, (.25, .075, 1.40), (.055, .020, .52), .008)); add(fk, STEEL_)
        t, r = [], []
        for xx, zz, rr, w_ in ((.46, .42, .31, .22), (.44, -.78, .25, .19)): a, d = wheel(M, xx, rr, zz, rr, w_); t.append(a); r.append(d)
        add(np.minimum(*t), RUBBER); add(np.minimum(*r), PAINT); add(np.minimum(cyl(M, (.40, 1.98, .30), (.40, 1.98, .38), .065), cyl(P, (0, 2.10, -.5), (0, 2.22, -.5), .05)), LIGHT); return layers(D)
    size = ((-.62, -.01, -1.26), (.62, 2.26, 1.96), .0125, 9000)

class Flask(Thing):
    """Thermos of coffee with a cup for a lid."""
    coat = (.36, .03, .025); second = (.50, .48, .43); scale = .3; dirt = .05
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); b = cyl(P, (0, .004, 0), (0, .235, 0), .046, .008); bd = np.abs(y - .12) < .035; return layers([(np.where(bd, 9, b), PAINT), (np.where(bd, b, 9), PLASTIC_), (smin(cyl(P, (0, .238, 0), (0, .300, 0), .041, .006), cap(P, (.040, .285, 0), (.060, .262, 0), .007), .01), PLASTIC_), (cyl(P, (0, .230, 0), (0, .240, 0), .044, .002), STEEL_)])
    size = ((-.052, -.002, -.052), (.074, .308, .052), .0022, 1500)

HIDE, HORN, MUZZLE = 0, 3, 2
class Ox(Thing):
    """Long-horned ox of the south, standing. Front along +z. Its hide is one red-brown; every animal gets a coat of its own in src/ops/ox.ts,
    which also bends neck and legs at the joints that are written there: shoulder (1.06, .40), knee (.525, .445), hip (1.02, -.56), hock (.585, -.775)."""
    COL = {HIDE: (.30, .11, .05), HORN: (.40, .36, .28), MUZZLE: (.014, .011, .010), LIGHT: (.004, .003, .003), CLOTH_: (.10, .034, .016)}; ROUGH = {**Thing.ROUGH, HIDE: .78, HORN: .42, MUZZLE: .42, LIGHT: .08, CLOTH_: .9}; METAL = {}; scale = 1.; dirt = .0; soil = (.20, .105, .055); down = 0.
    def sdf(self, P):
        x, y, z = P.T; y = y + self.down; P = np.stack([x, y, z], 1); M = np.stack([np.abs(x), y, z], 1); D = []; add = lambda d, p: D.append((d, p)); u = lambda b, l: [b := smin(b, d, k) for d, k in l][-1]
        # ---- the trunk: barrel, belly, shoulder blades, withers with a small hump, loin, rump with its bones
        b = ell(P, (0, 1.035, .12), (.270, .335, .52))
        b = u(b, [(ell(P, (0, .985, -.22), (.285, .295, .44)), .10), (ell(M, (.135, 1.06, .41), (.125, .285, .185)), .07), (ell(P, (0, 1.345, .37), (.072, .165, .20)), .10), (cap(P, (0, 1.285, .15), (0, 1.315, -.56), .060, .070), .10), (ell(P, (0, 1.12, -.60), (.215, .225, .30)), .10), (ell(M, (.168, 1.232, -.47), (.062, .060, .100)), .11), (ell(M, (.078, 1.170, -.840), (.050, .060, .060)), .09), (ell(M, (.155, .985, -.65), (.095, .265, .195)), .07), (ell(P, (0, .90, .55), (.135, .195, .17)), .09), (ell(P, (0, .700, -.20), (.030, .045, .10)), .05)])
        b = smax(b, -ell(M, (.335, 1.165, -.31), (.080, .100, .13)), .09)                                   # the hollow before the hip
        b = b + .0035 * np.cos(z * 74 + y * 9) * np.exp(-((z + .02) / .20) ** 2 - ((y - 1.03) / .17) ** 2) * (np.abs(x) > .12)   # ribs
        n = smin(cap(P * v(1.18, 1, 1), (0, 1.215, .52), (0, 1.430, 1.00), .165, .098), cap(P * v(1.10, 1, 1), (0, 1.02, .60), (0, 1.300, 1.02), .125, .078), .08); n = smin(n, ell(P, (.006 * np.sin(y * 26) if 0 else 0, .955, .735), (.022, .235, .175)) + .004 * np.sin(y * 44 + z * 26), .07); b = smin(b, n, .09)
        # ---- the head: long face, broad forehead, cheeks, brows, lips
        h = cap(M, (.046, 1.490, 1.085), (.030, 1.385, 1.215), .070, .058); h = u(h, [(cap(M, (.012, 1.385, 1.235), (.016, 1.220, 1.400), .052, .046), .05), (cap(M, (.046, 1.345, 1.085), (.020, 1.185, 1.330), .056, .034), .045), (ell(P, (0, 1.195, 1.420), (.068, .052, .052)), .035), (ell(P, (0, 1.150, 1.385), (.040, .026, .050)), .025), (ell(M, (.083, 1.452, 1.158), (.022, .020, .034)), .025), (ell(P, (0, 1.545, 1.055), (.085, .035, .045)), .03)])
        h = smax(h, -ell(M, (.078, 1.300, 1.270), (.020, .045, .085)), .05); h = np.maximum(h, -(np.maximum(np.abs(y - 1.163 - .22 * (1.44 - z)) - .0022, 1.335 - z)))   # hollow cheek, mouth
        b = smin(b, h, .045)
        # ---- legs
        if self.down:
            lg = np.min([smin(cap(M, (.17, .90, .42), (.27, .72, .62), .085, .055), cap(M, (.27, .72, .62), (.20, .70, .24), .050, .038), .03), smin(cap(M, (.19, .92, -.55), (.36, .74, -.18), .115, .062), cap(M, (.36, .74, -.18), (.30, .69, -.62), .050, .040), .03)], 0)
        else:
            f = u(cap(M, (.160, .900, .405), (.150, .575, .440), .086, .045), [(ell(M, (.150, .528, .452), (.041, .062, .044)), .025), (cap(M, (.150, .490, .440), (.150, .175, .425), .0300, .0285), .03), (ell(M, (.150, .148, .423), (.036, .040, .042)), .02), (cap(M, (.150, .140, .428), (.150, .060, .462), .030, .034), .015)])
            r = u(cap(M, (.160, .860, -.640), (.158, .630, -.765), .098, .044), [(ell(M, (.158, .592, -.778), (.034, .062, .046)), .03), (cap(M, (.158, .660, -.800), (.158, .615, -.822), .016, .018), .03), (cap(M, (.158, .550, -.772), (.158, .175, -.737), .0330, .0300), .03), (ell(M, (.158, .148, -.734), (.037, .040, .043)), .02), (cap(M, (.158, .140, -.728), (.158, .060, -.692), .031, .035), .015)])
            lg = np.minimum(f, r)
        b = smin(b, lg, .05); b = b + .0035 * noise(P * 6) + .0009 * noise(P * v(70, 24, 70)); e = P; q = np.stack([M[:, 0] - .088, y - 1.470, z - 1.035], 1) @ rot(z=14).T if 0 else None
        a = np.stack([(M[:, 0] - .190) * .966 - (y - 1.440) * .259 * -1, (y - 1.440) * .966 + (M[:, 0] - .190) * .259, z - 1.030], 1); ear = ell(a, (0, 0, 0), (.115, .046, .018)); ear = smax(ear, -ell(a, (.010, 0, .016), (.088, .030, .012)), .006); add(smin(smin(b, cap(M, (.070, 1.475, 1.045), (.115, 1.462, 1.035), .026, .020), .02), ear, .014), HIDE)
        # ---- horns in the shape of a lyre, hooves of two claws, eyes, nose
        hn = smin(cap(M, (.070, 1.552, 1.050), (.215, 1.600, 1.055), .035, .031), cap(M, (.215, 1.600, 1.055), (.355, 1.735, 1.095), .031, .024), .03); hn = smin(hn, cap(M, (.355, 1.735, 1.095), (.405, 1.930, 1.125), .024, .013), .03); hn = smin(hn, cap(M, (.405, 1.930, 1.125), (.370, 2.060, 1.115), .013, .004), .02); add(hn + .0012 * np.sin(M[:, 0] * 260) * (M[:, 0] < .22), HORN)
        add(np.maximum(ell(P, (0, 1.198, 1.432), (.058, .042, .046)), -ell(M, (.030, 1.212, 1.472), (.011, .009, .016))), MUZZLE); add(np.linalg.norm(M - v(.0935, 1.436, 1.165), axis=1) - .0205, LIGHT)
        if not self.down:
            for X, Z in ((.150, .470), (.158, -.684)):
                c = np.stack([np.abs(M[:, 0] - X), y, z - Z], 1); k = smax(smax(ell(c, (.0215, .012, -.004), (.0235, .068, .066)), -y, .004), y - .062 + .30 * (z - Z), .006); add(k, MUZZLE)
        t = smin(cap(P, (0, 1.262, -.885), (.004, 1.080, -.965), .030, .021), cap(P, (.004, 1.080, -.965), (.010, .640, -.962) if not self.down else (.18, .72, -.93), .019, .012), .02); add(t, HIDE); add(cap(P, (.010, .650, -.962), (.012, .440, -.958), .012, .034) + .004 * np.sin(np.arctan2(x - .01, z + .96) * 9) if not self.down else cap(P, (.18, .72, -.93), (.30, .71, -.86), .018, .032), CLOTH_); return layers(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); y = P[:, 1] + self.down; z = P[:, 2]; k = part == HIDE; g = noise(P * v(120, 46, 120)); f = fbm(P * 4 + self.seed, 3); H = np.array(self.COL[HIDE]); s = (.90 + .13 * g + .10 * f) * (.42 + .62 * np.clip(ao * 1.15, 0, 1)) * (1 - .30 * sm(.62, .20, y)) * (1 + .14 * sm(1.1, 1.35, y)); c[k] = (H * s[:, None])[k]
        # paler inside the ears and round the mouth, dark lids, horns that are darker at the tip
        o = k & (np.abs(P[:, 0]) > .12) & (y > 1.38) & (y < 1.53) & (z > 1.030) & (n[:, 2] > .2); c[o] = v(.24, .135, .085) * s[o][:, None]; l = k & (np.linalg.norm(np.stack([np.abs(P[:, 0]), y, z], 1) - v(.100, 1.436, 1.165), axis=1) < .034); c[l] *= .35
        h = part == HORN; c[h] *= (1 - .78 * sm(1.86, 2.02, y[h]))[:, None]; r[k] = .80 - .08 * g[k]; return np.clip(c, 0, 1), r, np.zeros_like(m)
    pale = (.40, .33, .25); seed = 3.; size = ((-.46, -.004, -1.02), (.46, 2.09, 1.52), .0098, 10500)
class OxDown(Ox):
    """The same, lying in the grass at dawn."""
    down = .66; seed = 9.; pale = (.30, .22, .15); COL = {**Ox.COL, HIDE: (.075, .040, .024)}; size = ((-.46, -.004, -1.04), (.46, 1.36, 1.54), .0125, 6000)

STRAW, BAND, BARK = 0, 1, 2
class StrawHat(Thing):
    """The hat of whoever walks behind cattle all day. The head goes in at the origin, and the front is +z."""
    COL = {STRAW: (.44, .32, .16), BAND: (.10, .035, .016)}; ROUGH = {STRAW: .88, BAND: .8}; METAL = {}; scale = .3; dirt = .2; soil = (.20, .105, .055)
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); br = np.maximum(np.abs(y - .10 * np.clip(r - .10, 0, 1) - 1.8 * x * x * np.clip(1 - (.1 / np.maximum(r, .1)) ** 2, 0, 1)) - .0032, r - .192 - .002 * np.sin(np.arctan2(x, z) * 23)); e = lambda a, b, h: np.maximum(np.maximum(np.hypot(x / a, z / b) * .1 - .1, y - h + 5. * x * x), -.004 - y)
        c = smax(e(.094, .112, .100), -np.maximum(e(.087, .105, .092), -1. + 0 * y), .003); c = np.maximum(c, -np.maximum(np.hypot(x / .087, z / .105) * .1 - .1, y - .05)); w = .0011 * np.sin(np.arctan2(x, z) * 90 + r * 400)
        return layers([(smax(smin(br, c, .010), -np.maximum(np.hypot(x / .087, z / .105) * .1 - .1, np.abs(y) - .02), .002) + w * .3, STRAW), (np.maximum(np.abs(np.hypot(x / .096, z / .114) - 1) * .104 - .0035, np.abs(y - .018) - .012), BAND)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == STRAW; c[k] *= (.80 + .26 * np.sin(np.arctan2(P[k, 0], P[k, 2]) * 90 + np.hypot(P[k, 0], P[k, 2]) * 400))[:, None]; return c, r, np.zeros_like(m)
    size = ((-.205, -.02, -.205), (.205, .112, .205), .0034, 3000)
class Staff(Thing):
    """A herdsman's staff: one long branch, peeled by years of hands, with a knot where it was cut. It stands on the origin."""
    COL = {BARK: (.15, .075, .035), BAND: (.055, .026, .013)}; ROUGH = {BARK: .62, BAND: .85}; METAL = {}; scale = .3; dirt = .2; soil = (.20, .105, .055)
    def sdf(self, P):
        x, y, z = P.T; cx = .012 * np.sin(y * 4.1) + .005 * np.sin(y * 11.3); cz = .010 * np.sin(y * 3.3 + 1.) + .004 * np.sin(y * 9.1); r = np.hypot(x - cx, z - cz); R = .0125 + .0045 * y / 1.7 + .0035 * sum(np.exp(-((y - h) / .016) ** 2) for h in (.31, .62, .88, 1.40, 1.56)) + .0007 * noise(P * v(160, 12, 160))
        d = np.maximum(r - R, np.maximum(-y, y - 1.66)) * .8; cx2, cz2 = .012 * np.sin(1.66 * 4.1) + .005 * np.sin(1.66 * 11.3), .010 * np.sin(1.66 * 3.3 + 1.) + .004 * np.sin(1.66 * 9.1)
        d = smin(d, ell(P, (cx2, 1.675, cz2), (.027, .034, .025)), .02); d = smin(d, cap(P, (cx2, 1.60, cz2), (cx2 + .050, 1.66, cz2 + .012), .012, .009), .012)
        return layers([(d, BARK), (np.maximum(r - R - .0022 - .0010 * np.sin(y * 900), np.abs(y - 1.24) - .075) * .8, BAND)])
    size = ((-.045, -.003, -.045), (.085, 1.72, .045), .0030, 2600)

class Rock(Thing):
    """Weathered granite, about a metre across."""
    COL = {HIDE: (.27, .235, .195)}; ROUGH = {**Thing.ROUGH, HIDE: .92}; METAL = {}; scale = 1.; dirt = .35; soil = (.20, .105, .055); s = 0.
    def sdf(self, P):
        q = P + .055 * np.stack([noise(P * 2.3 + self.s), noise(P * 2.3 + self.s + 7), noise(P * 2.3 + self.s + 13)], 1); d = ell(q, (0, .20, 0), (.52, .40, .44)); a = np.random.default_rng(int(31 + self.s)).normal(size=(9, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True); o = v(0, .20, 0)
        for i, w in enumerate(a): d = smax(d, (q - o) @ w - (.30 + .045 * (i % 4)), .05)
        d = d + .018 * fbm(P * 7 + self.s, 4) + .006 * noise(P * 34); return d, np.zeros(len(P), int)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); f, g = fbm(P * 5 + 3 + self.s, 4), fbm(P * 17 + 9, 3); c *= (.78 + .5 * f)[:, None]; k = (g > .16) & (n[:, 1] > -.1); c[k] = c[k] * .5 + np.array((.33, .29, .19)) * .5; k = (f + g * .6 < -.30); c[k] *= .45; c *= (.4 + .65 * np.clip(ao * 1.15, 0, 1))[:, None]; return c, r, np.zeros_like(m)
    size = ((-.62, -.24, -.56), (.62, .68, .56), .0125, 1500)
class Rock2(Rock): s = 40.

class Phone(Thing):
    """A telephone with a cracked corner."""
    coat = (.012, .012, .014); scale = .1; dirt = .02
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .0045, 0), (.037, .0043, .077), .004); return layers([(b, PAINT), (box(P, (0, .0088, 0), (.0345, .0005, .0735), .0003), GLASS_), (np.min([box(P, (-.022 + (i % 4) * .0148, .0092, -.050 + (i // 4) * .021), (.0052, .0003, .0052), .0002) for i in range(20)], 0), LIGHT)])
    def paint(self, P, n, part, ao): c, r, m = super().paint(P, n, part, ao); k = part == LIGHT; i = (np.floor((P[k, 0] + .03) / .0148) * 3 + np.floor((P[k, 2] + .06) / .021) * 5).astype(int); c[k] = np.array([(.10, .45, .12), (.10, .25, .60), (.60, .12, .08), (.62, .45, .06), (.55, .55, .55)], F)[i % 5]; return c, r, m
    size = ((-.041, -.001, -.081), (.041, .012, .081), .0013, 900)

class Card(Thing):
    """White key card on a red ribbon."""
    coat = (.56, .55, .52); second = (.40, .02, .02); scale = .1; dirt = .03
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .0020, 0), (.043, .0014, .027), .0012); st = box(P, (0, .0036, .012), (.043, .0004, .0055), .0002); a = np.arctan2(z, x + .115); ri = np.maximum(np.abs(np.hypot((x + .115) / 1.0, z * 1.35) - .070) - .0060, np.abs(y - .0025 - .0015 * np.sin(a * 3)) - .0009); return layers([(b, PAINT), (st, RUBBER), (ri, PLASTIC_)])
    size = ((-.196, -.001, -.062), (.046, .007, .062), .0014, 1000)

class Glass(Thing):
    """Tall gin glass with lime."""
    COL = {GLASS_: (.16, .20, .20), LIGHT: (.30, .42, .08), STEEL_: (.50, .55, .55)}; scale = .1; dirt = 0
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); w = np.maximum(np.maximum(np.abs(r - .032 - .05 * y) - .0016, y - .145), .001 - y); b = np.maximum(r - .032, np.abs(y - .006) - .005); liq = np.maximum(np.maximum(r - .030 - .05 * y, y - .112), .012 - y); li = np.maximum(np.abs(np.hypot(x - .030, y - .140) - .010) - .010, np.abs(z) - .0022); ice = np.min([box(P, (np.cos(a) * .012, .098 + .010 * i, np.sin(a) * .012), (.010, .010, .010), .002, rot(20 * i, 35 * i, 10)) for i, a in enumerate((0, 2.1, 4.2))], 0); return layers([(np.minimum(w, b), STEEL_), (liq, GLASS_), (li, LIGHT), (ice, STEEL_)])
    size = ((-.044, -.002, -.044), (.054, .165, .044), .0014, 1500)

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
        elif k == 'moderna':  # broad boards across, a strip of dark glass, a steel bar as long as an arm
            b = np.maximum(b, -np.maximum(np.maximum(np.abs((y / .29) % 1 - .5) * .29 - .0035, .0165 - M[:, 2]), .20 - x)); st_ = box(P, (.12, 1.05, 0), (.045, .80, .03), .002); b = np.maximum(b, -st_); add(b - .0004 * noise(P * v(5, 90, 90)), WOOD_); add(box(P, (.12, 1.05, 0), (.045, .80, .007), .001), GLASS_)
            add(np.minimum(cap(M, (.885, .55, .066), (.885, 1.60, .066), .013), np.minimum(cap(M, (.885, .68, .02), (.885, .68, .066), .009), cap(M, (.885, 1.47, .02), (.885, 1.47, .066), .009))), STEEL_); add(box(M, (.955, 1.02, .022), (.018, .045, .003), .002), STEEL_)
        elif k == 'branca':
            for i in range(3):
                for s_ in (0, 1): yy = .36 + i * .62; b = np.maximum(b, -np.maximum(np.maximum(np.abs(x - .29 - s_ * .42) - .15, np.abs(y - yy) - .23), .015 - M[:, 2])); b = np.minimum(b, box(M, (.29 + s_ * .42, yy, .010), (.115, .195, .008), .006))
            add(b, PAINT); add(self.handle(P), STEEL_)
        return layers(D)
    size = ((-.03, -.004, -.075), (1.01, 2.055, .075), .0062, 3600)
DOORS = dict(porta_tabua=('tabua', (.2, .2, .2), .5), porta_madeira=('madeira', (.2, .2, .2), .1), porta_ferro=('ferro', (.13, .16, .15), .4), porta_vidro=('vidro', (.2, .2, .2), .15), porta_branca=('branca', (.60, .58, .54), .15), porta_moderna=('moderna', (.2, .2, .2), .03))

# ---------------------------------------------------------------- what is carried for money
class Crate(Thing):
    """One wooden case that a man can lift: planks, battens at the edges, a rope at either end."""
    scale = .6; dirt = .35; COL = {WOOD_: (.30, .185, .090), CLOTH_: (.36, .29, .17), STEEL_: (.20, .19, .18)}
    def sdf(self, P):
        x, y, z = P.T; h = v(.250, .175, .185); c = v(0, .175, 0); b = box(P, c, h, .004); q = np.abs(P - c) - h; pl = b + .0030 * (np.abs(((y - .004) / .0875) % 1 - .5) > .478)
        fr = np.maximum(b - .010, np.minimum(np.minimum(np.maximum(-.042 - q[:, 0], -.042 - q[:, 1]), np.maximum(-.042 - q[:, 0], -.042 - q[:, 2])), np.maximum(-.042 - q[:, 1], -.042 - q[:, 2]))); d = np.minimum(pl, fr) - .0010 * noise(P * v(9, 80, 9))
        M = np.abs(P * v(1, 0, 1)) + P * v(0, 1, 0); r = np.hypot(np.hypot(M[:, 2], np.minimum(y - .245, 0) * .9 + np.maximum(y - .245, 0)) - .055, M[:, 0] - .268) - .0085; r = np.maximum(r, y - .255) + .0012 * np.sin((M[:, 2] + y) * 320); nails = np.min([np.linalg.norm(M - v(xx, yy, .196), axis=1) - .0042 for xx in (.229, .05) for yy in (.021, .329)], 0)
        return layers([(d, WOOD_), (r, CLOTH_), (nails, STEEL_)])
    size = ((-.30, -.004, -.21), (.30, .37, .21), .0052, 2600)

class Trolley(Thing):
    """A flat trolley with four small wheels and a bar to push it by; it goes towards +z."""
    coat = (.035, .115, .24); scale = .5; dirt = .55; COL = {WOOD_: (.17, .115, .070), RUBBER: (.02, .02, .02)}
    def sdf(self, P):
        x, y, z = P.T; M = np.abs(P * v(1, 0, 0)) + P * v(0, 1, 1); fr = np.maximum(box(P, (0, .160, 0), (.300, .022, .520), .012), -box(P, (0, .185, 0), (.272, .022, .492), .004)); deck = box(P, (0, .165, 0), (.272, .010, .492), .002) + .0024 * (np.abs(((x + .272) / .109) % 1 - .5) > .47)
        bar = np.min([cap(M, (.235, .165, -.505), (.235, .930, -.560), .0155), cap(M, (.235, .930, -.560), (.195, .985, -.575), .0155), cap(M, (.200, .985, -.575), (0, .985, -.575), .0155), cap(M, (.235, .52, -.530), (0, .52, -.530), .0105)], 0); W = np.stack([M[:, 0], y, np.abs(z)], 1); wh = cyl(W, (.205, .066, .390), (.240, .066, .390), .066, .010); hub = cyl(W, (.200, .066, .390), (.245, .066, .390), .026, .003); fork = np.minimum(box(W, (.196, .105, .390), (.004, .045, .022), .002), box(W, (.249, .105, .390), (.004, .045, .022), .002)); fork = np.minimum(fork, box(W, (.222, .148, .390), (.034, .006, .034), .002)); grip = cap(M, (.135, .985, -.575), (.055, .985, -.575), .0205)
        return layers([(np.minimum(fr, bar), PAINT), (deck, WOOD_), (wh, RUBBER), (np.minimum(hub, fork), STEEL_), (grip, RUBBER)])
    size = ((-.32, -.004, -.62), (.32, 1.02, .54), .0066, 4200)

class ClothRoll(Thing):
    """A bolt of printed cloth, tied twice with string."""
    scale = .5; dirt = .08; COL = {CLOTH_: (.42, .06, .03), WOOD_: (.36, .30, .20), PLASTIC_: (.55, .50, .38)}
    def sdf(self, P):
        x, y, z = P.T; r, a = np.hypot(y - .088, z), np.arctan2(y - .088, z); d = np.maximum(r - .084 - .0020 * np.sin(a * 1 + 1) - .0008 * noise(P * 40), np.abs(x) - .44 + .010 * noise(np.stack([a * 2, 0 * a, 0 * a], 1))); d = d + .0028 * (np.abs(((r - a * .0016) / .010) % 1 - .5) < .16) * (np.abs(x) > .42)
        t = np.min([np.hypot(np.abs(r - .0865), np.abs(x) - .24) - .0032, cap(np.stack([np.abs(x), y, z], 1), (.24, .172, -.012), (.262, .176, .030), .003)], 0); core = np.maximum(np.abs(r - .016) - .004, np.abs(x) - .452); return layers([(d, CLOTH_), (t, WOOD_), (core, PLASTIC_)])
    def wear(self, P, part, col, rough):
        x, y, z = P.T; k = part == CLOTH_; a = np.arctan2(y - .088, z); u, w = (x / .075) % 1 - .5, (a / .80 + .5 * (np.floor(x / .075) % 2)) % 1 - .5; e = np.abs(u) + np.abs(w); C = np.array([(.42, .055, .030), (.50, .32, .035), (.018, .018, .020), (.045, .12, .19)], F)
        side = k & (np.abs(x) < .43); q = np.where((e < .14)[:, None], C[2], np.where((e < .27)[:, None], C[1], np.where((e < .37)[:, None], C[2], np.where((w > 0)[:, None], C[0], C[3])))); col[side] = q[side] * (.75 + .5 * col[side].mean(1) / .17)[:, None].clip(.6, 1.2); return col, rough
    size = ((-.46, -.004, -.10), (.46, .185, .10), .0046, 2400)

class PaintTin(Thing):
    """Five litres of golden paint; some of it has run down the side."""
    scale = .3; dirt = .2; COL = {STEEL_: (.30, .30, .30), PLASTIC_: (.52, .50, .44), LIGHT: (.46, .27, .035)}; METAL = {STEEL_: .8, LIGHT: .55}; ROUGH = {**Thing.ROUGH, LIGHT: .24}
    def sdf(self, P):
        x, y, z = P.T; r, a = np.hypot(x, z), np.arctan2(x, z); b = np.maximum(r - .088, np.abs(y - .100) - .100); b = np.minimum(b, np.maximum(np.abs(r - .088) - .0035, np.minimum(np.abs(y - .004) - .004, np.abs(y - .198) - .005))); lid = np.maximum(r - .078, np.abs(y - .199) - .0025); lab = np.maximum(np.abs(r - .0884) - .0007, np.abs(y - .098) - .068)
        run = .197 - (.030 + .075 * np.clip(noise(np.stack([a * 2.6, 0 * a, 0 * a + 4], 1)) + .25, 0, 1)); dr = np.maximum(np.maximum(np.abs(r - .0890) - .0016, run - y), y - .206); dr = np.minimum(dr, np.maximum(np.maximum(r - .092, np.abs(y - .2045) - .0016), .070 - r)); h = np.maximum(np.abs(np.hypot(np.hypot(x, (y - .180) * .95) - .0935, z)) - .0026, .178 - y); return layers([(np.minimum(np.minimum(b, lid), h), STEEL_), (lab, PLASTIC_), (dr, LIGHT)])
    def wear(self, P, part, col, rough):
        x, y, z = P.T; k = part == PLASTIC_; a = np.arctan2(x, z); band = k & (np.abs(y - .118) < .026); col[band] = (.36, .205, .03); tx = k & (np.abs(y - .118) < .010) & (np.abs(((a * .0884) / .013) % 1 - .5) < .30) & (np.abs(a) < .8); col[tx] = (.62, .60, .54); return col, rough
    size = ((-.105, -.004, -.10), (.105, .285, .10), .0032, 2000)

class CoolBox(Thing):
    """A box that keeps ice from melting, more or less."""
    coat = (.56, .57, .55); second = (.030, .13, .27); scale = .5; dirt = .25
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .145, 0), (.230, .145, .160), .028); b = smax(b, -(np.abs(np.abs(x) - .10) + 1.4 * np.abs(np.abs(z) - .164) - .010), .004); lid = box(P, (0, .318, 0), (.240, .030, .170), .022) + .003 * (np.abs(np.abs(x) - .11) < .045) * (np.abs(z) < .10) * (y > .33); M = np.abs(P * v(1, 0, 0)) + P * v(0, 1, 1); h = np.minimum(cap(M, (.243, .245, -.10), (.262, .245, -.08), .010), np.minimum(cap(M, (.262, .245, -.08), (.262, .245, .08), .010), cap(M, (.262, .245, .08), (.243, .245, .10), .010))); lk = box(P, (0, .285, .168), (.028, .030, .008), .004); return layers([(b, PAINT), (np.minimum(lid, np.minimum(h, lk)), PLASTIC_)])
    size = ((-.29, -.004, -.19), (.29, .36, .19), .0056, 2000)

class BarCart(Trolley):
    """The bar that goes to the guests: a tub of ice full of bottles above, two cases below; same bar to push it by as the trolley."""
    coat = (.030, .20, .19); scale = .5; dirt = .22; COL = {WOOD_: (.20, .11, .055), RUBBER: (.02, .02, .02), LIGHT: (.60, .68, .72), STEEL_: (.46, .47, .47)}
    INK = np.array([(.030, .16, .040), (.21, .080, .012), (.52, .13, .015), (.50, .36, .04)], F)
    def cells(self, x, z, nx, sx, nz, sz, z0):
        i = np.clip(np.round(x / sx + (nx - 1) / 2), 0, nx - 1); j = np.clip(np.round((z - z0) / sz + (nz - 1) / 2), 0, nz - 1); return x - (i - (nx - 1) / 2) * sx, z - z0 - (j - (nz - 1) / 2) * sz, (i * 5 + j * 7).astype(int)
    def bottle(self, a, b, y, y0, top, R): r = np.hypot(a, b); return np.maximum(smin(np.maximum(r - R, y - top + .115), np.maximum(r - .0125, y - top), .03), y0 - y), np.maximum(r - .0158, np.abs(y - top + .005) - .008)
    def sdf(self, P):
        x, y, z = P.T; M = np.abs(P * v(1, 0, 0)) + P * v(0, 1, 1); W = np.stack([M[:, 0], y, np.abs(z)], 1)
        fr = np.min([cap(M, (.236, .125, -.470), (.236, .930, -.548), .0145), cap(M, (.236, .930, -.548), (.195, .985, -.575), .0145), cap(M, (.200, .985, -.575), (0, .985, -.575), .0145), cap(M, (.236, .125, .450), (.236, .690, .450), .0145), cap(M, (.236, .690, .450), (.225, .690, .452), .0145), cap(M, (.236, .690, .450), (.236, .690, -.520), .0095), cap(M, (.236, .330, .450), (.236, .330, -.488), .0080), cap(M, (.236, .690, .450), (0, .690, .450), .0095), cap(M, (.236, .330, .450), (0, .330, .450), .0080)], 0)
        sh = np.minimum(box(P, (0, .150, -.012), (.234, .012, .462), .004), box(P, (0, .588, -.030), (.234, .012, .482), .004))
        tub = smax(box(P, (0, .700, -.010), (.212, .100, .410), .034), -box(P, (0, .750, -.010), (.203, .112, .401), .028), .003); rim = np.abs(box(P * v(1, 0, 1), (0, 0, -.010), (.212, .05, .410), .034)); tub = np.minimum(tub, np.hypot(rim, y - .800) - .0062)
        ice = np.maximum(box(P, (0, .700, -.010), (.204, .100, .402), .030), y - .772 - .014 * noise(P * 34) - .010 * noise(P * 15 + 3))
        a, b, k = self.cells(x, z, 4, .096, 7, .108, -.010); t = .892 + .012 * ((k * 3) % 5) / 4; lean = .10 * np.sin(k * 2.7) * (y - .74); g, c = self.bottle(a - lean, b - .08 * np.cos(k * 1.9) * (y - .74), y, .70, t, .029); gone = (k * 11 % 6 == 0) * .2; g, c = g + gone, c + gone
        z1 = np.where(z > 0, .222, -.246); crate = smax(box(np.stack([x, y, z - z1], 1), (0, .292, 0), (.196, .128, .205), .012), -box(np.stack([x, y, z - z1], 1), (0, .470, 0), (.180, .088, .189), .006), .003); slot = box(np.stack([M[:, 0], y, z - z1], 1), (.200, .360, 0), (.013, .015, .055), .008); crate = smax(crate, -slot, .003) + .0014 * (np.abs(((y - .19) / .05) % 1 - .5) < .10)
        a, b, k2 = self.cells(x, z - z1, 4, .094, 4, .098, 0); g2, c2 = self.bottle(a, b, y, .375, .468, .030); self._k = np.where(y > .60, k, k2)
        wh = cyl(W, (.188, .062, .395), (.222, .062, .395), .062, .010); fork = np.minimum(box(W, (.205, .100, .395), (.024, .040, .020), .002), cyl(W, (.184, .062, .395), (.226, .062, .395), .020, .003)); grip = cap(M, (.135, .985, -.575), (.055, .985, -.575), .0195)
        return layers([(fr, PAINT), (sh, WOOD_), (np.minimum(np.minimum(tub, fork), np.minimum(c, c2)), STEEL_), (ice, LIGHT), (np.minimum(g, g2), GLASS_), (crate, PLASTIC_), (np.minimum(wh, grip), RUBBER)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); self.sdf(P); g = part == GLASS_; low = P[:, 1] < .60; c[g] = self.INK[np.where(low, np.where(P[:, 2] > 0, 1, 2), self._k % 4)][g] * (.7 + .3 * ao[g])[:, None]; r[g] = .10; m[g] = 0
        q = part == PLASTIC_; c[q] = np.where(P[q, 2:3] > 0, v(.36, .025, .018), v(.50, .30, .02)) * (.6 + .4 * ao[q])[:, None]; r[q] = .42; i = part == LIGHT; c[i] = v(.60, .69, .74) * (.55 + .45 * ao[i])[:, None]; r[i] = .16
        t = (part == STEEL_) & (P[:, 1] > .855); c[t] = np.where((self._k[t] % 3 == 0)[:, None], v(.50, .33, .06), v(.45, .05, .03)); return c, r, m
    size = ((-.27, -.004, -.62), (.27, 1.02, .49), .0056, 5600)

ALL = dict(mota=Mota, mota_gente=MotaGente, turismo=Turismo, caixa=Crate, carrinho=Trolley, carrinho_bar=BarCart, rolo=ClothRoll, lata=PaintTin, geleira=CoolBox, cup=Cup, vial=Vial, ledger=Ledger, folder=Folder, load=Load, camiao=Truck, serra=SawBench, gerador=Generator, tambor=Drum, jerrican=Jerrycan, motosserra=Chainsaw, jaula=Cage, panela=Pot, canoa=Canoe, bote=Skiff, motor=Outboard, radio=Radio, capacete=Helmet, garrafao=Demijohn, balde=Bucket, cadeirao=Armchair, mascara=Mask, paiol=Magazine, cadeado=Padlock, toro=LogProp, chave=Key, cabine=Cockpit, volante=SteeringWheel, saco=Holdall, cofre=Safe, cofre_porta=SafeDoor, teclado=Keys, camara=Lookout, lona=Shroud, boi=Ox, boi2=OxDown, chapeu=StrawHat, cajado=Staff, pedra=Rock, pedra2=Rock2, locomotiva=Locomotive, vagao=Wagon, empilhador=Forklift, termo=Flask, telemovel=Phone, cartao=Card, copo=Glass, candongueiro=Van, autocarro=BusOpen, autocarro_porta=BusDoor, taxi=Taxi, taxi_porta=TaxiDoor, semaforo=Signal, paragem=Shelter, jipe=Suv, lancha=Speedboat, mesa_dj=Decks, coluna=Speaker, espreguicadeira=Lounger, banco=Stool, grelha=Grill, garrafas=Bottles, **{k: Door for k in DOORS})
SIZE = dict(mota=1024, mota_gente=1024, turismo=1024, taxi=1024, taxi_porta=512, autocarro_porta=512, semaforo=512, paragem=1024, autocarro=1024, carrinho_bar=768, load=1024, paiol=512, camiao=2048, serra=1024, gerador=1024, jaula=1024, canoa=1024, cadeirao=1024, toro=1024, cabine=2048, volante=512, saco=512, cofre=512, cofre_porta=512, teclado=256, camara=256, lona=1024, boi=1024, pedra=512, pedra2=512, locomotiva=2048, vagao=1024, empilhador=1024, candongueiro=2048, jipe=2048, lancha=1024, mesa_dj=1024, grelha=1024, garrafas=1024, espreguicadeira=1024)
if __name__ == '__main__':
    for k in (ALL if sys.argv[1] == 'all' else [sys.argv[1]]):
        m = ALL[k]()
        if k in DOORS: m.kind, m.coat, m.dirt = DOORS[k]; m.COL = {**Thing.COL, WOOD_: (.23, .10, .045)} if k in ('porta_madeira', 'porta_moderna') else Thing.COL
        lo, hi, vx, n = m.size; build(m, lo, hi, vx, n, SIZE.get(k, 512), sys.argv[2].replace('%', k))
