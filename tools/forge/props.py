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

ALL = dict(cup=Cup, flask=Flask, vial=Vial, ledger=Ledger, folder=Folder, load=Load)
if __name__ == '__main__':
    for k in (ALL if sys.argv[1] == 'all' else [sys.argv[1]]):
        m = ALL[k](); lo, hi, vx, n = m.size; build(m, lo, hi, vx, n, 1024 if k == 'load' else 512, sys.argv[2].replace('%', k))
