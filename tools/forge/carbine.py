"""Original suppressed carbine with reflex sight. Muzzle +Z, origin at the top of the pistol grip."""
import sys
from sdfkit import *
METAL, POLY, FDE, RUB, STEEL = range(5)

class Carbine:
    mag = False
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); ax = M[:, 0]; D = []
        add = lambda d, p: D.append((d.astype(F), p))
        # receivers
        up = box(P, (0, .046, .055), (.0175, .021, .105), .006)
        lo = box(P, (0, .014, .035), (.0155, .019, .082), .004)
        lo = smin(lo, box(P, (0, .006, .083), (.0165, .032, .034), .004), .004)
        lo = np.maximum(lo, -box(P, (0, -.038, .083), (.0125, .03, .029), .002))
        port = box(P, (-.018, .047, .062), (.006, .009, .030), .002)
        up = np.maximum(up, -port); up = np.minimum(up, box(P, (-.012, .047, .062), (.004, .0085, .029), .001))
        up = smin(up, box(P, (-.018, .048, .016), (.006, .009, .010), .003, rot(y=-20)), .003)
        up = np.maximum(up, -(np.maximum(np.abs(y - .030) - .0007, .0145 - ax)))
        add(up, METAL); add(lo, METAL)
        sm_ = np.minimum(cyl(M, (.013, .021, .004), (.0195, .021, .004), .0050), box(P, (.0195, .021, .011), (.002, .0022, .010), .001))
        sm_ = np.minimum(sm_, cyl(M, (.013, .015, -.036), (.0175, .015, -.036), .0035)); sm_ = np.minimum(sm_, cyl(M, (.013, .004, .125), (.0185, .004, .125), .0045))
        sm_ = np.minimum(sm_, box(P, (-.0175, .012, .050), (.0025, .007, .006), .001))
        add(sm_, STEEL)
        ch = box(P, (0, .057, -.056), (.021, .005, .008), .003); add(ch, METAL)
        # top rail
        rail = box(P, (0, .071, .175), (.0105, .0042, .225), .001); rail = np.maximum(rail, -(np.maximum(np.abs((z / .010) % 1 - .5) * .010 - .0026, .0712 - y)))
        add(rail, METAL)
        # handguard: octagonal with vent slots
        o = np.maximum(np.maximum(ax - .0205, np.abs(y - .044) - .0225), (ax + np.abs(y - .044) - .0325) * .7071)
        hg = smax(o, np.abs(z - .278) - .118, .002)
        slot = np.maximum(np.abs(((z - .02) / .040) % 1 - .5) * .040 - .0135, np.abs(y - .044) - .0042) - .0015
        slot2 = np.maximum(np.abs(((z - .02) / .040) % 1 - .5) * .040 - .0135, np.abs(ax) - .0042) - .0015
        hg = np.maximum(hg, -np.maximum(slot, .0165 - ax)); hg = np.maximum(hg, -np.maximum(slot2, y - .026))
        add(hg, FDE)
        # barrel + suppressor
        add(cyl(P, (0, .045, .38), (0, .045, .43), .0095), STEEL)
        su = cyl(P, (0, .045, .415), (0, .045, .585), .0205, .003); th = np.arctan2(y - .045, x)
        su += .0012 * ((np.abs((z / .024) % 1 - .5) < .10) & (z > .44) & (z < .57)); su = np.maximum(su, -cyl(P, (0, .045, .56), (0, .045, .60), .0055))
        su += .0010 * ((z < .438) & (np.cos(th * 18) > .3))
        add(su, POLY)
        # grip
        R = rot(x=17); G = local(P, (0, -.050, -.034), R)
        g = box(G, (0, 0, 0), (.0135, .052, .021), .011); g = smin(g, box(P, (0, -.004, -.030), (.013, .012, .024), .006), .012)
        g += .0007 * (np.sin(G[:, 1] * 1500) * np.sin(G[:, 2] * 1500) > .1) * (np.abs(G[:, 1]) < .034)
        add(g, POLY)
        tg = np.minimum(cap(P, (0, -.006, .014), (0, -.020, .017), .0028, .0024), cap(P, (0, -.020, .017), (0, -.030, .024), .0024, .002)); add(tg, STEEL)
        gd = np.minimum(box(P, (0, -.034, .022), (.0055, .0016, .028), .001), box(P, (0, -.021, .050), (.0055, .014, .0016), .001)); add(gd, METAL)
        # curved magazine
        Q = P.copy(); Q[:, 2] -= .083 + np.maximum(-(y + .02), 0) ** 2 * 1.35
        mg = box(Q, (0, -.095, 0), (.0115, .092, .0285), .004); rb = (np.abs((y / .016) % 1 - .5) < .22) & (y < -.05) & (y > -.165) & (np.abs(Q[:, 2]) < .021)
        mg -= .0011 * rb; mg = np.minimum(mg, box(Q, (0, -.188, 0), (.0145, .007, .032), .003)); 
        if self.mag: return mg.astype(F), np.full(len(P), POLY)
        # stock
        add(cyl(P, (0, .038, -.060), (0, .038, -.235), .0145), METAL)
        a = box(P, (0, .036, -.190), (.0195, .023, .062), .012); b = box(P, (0, .002, -.236), (.0175, .058, .018), .008)
        c = box(P, (0, -.006, -.195), (.011, .008, .055), .005, rot(x=-32)); st = smin(smin(a, b, .012), c, .010); add(st, FDE)
        bt = box(P, (0, .002, -.259), (.0185, .062, .007), .005); bt += .0012 * (np.abs((y / .011) % 1 - .5) < .2); add(bt, RUB)
        # reflex sight: hood around an open window
        base = box(P, (0, .081, .045), (.0145, .0075, .030), .003); add(base, METAL)
        hood = box(P, (0, .1095, .045), (.0215, .0225, .024), .007); win = box(P, (0, .1105, .045), (.0175, .0178, .05), .005); add(np.maximum(hood, -win), POLY)
        kn = np.minimum(cyl(P, (-.0145, .083, .055), (-.022, .083, .055), .0075), cyl(P, (-.0145, .083, .034), (-.0195, .083, .034), .005)); add(kn, METAL)
        bs = np.minimum(box(M, (.0105, .078, .355), (.002, .010, .006), .001), box(P, (0, .077, .355), (.012, .005, .007), .002)); add(bs, METAL)
        # weapon light on the left side
        fl = np.minimum(cyl(P, (.034, .050, .300), (.034, .050, .375), .0115, .002), cyl(P, (.034, .050, .368), (.034, .050, .398), .0150, .002))
        fl += .0008 * ((np.abs((z / .006) % 1 - .5) < .2) & (z < .362)); fl = np.maximum(fl, -cyl(P, (.034, .050, .391), (.034, .050, .41), .0125))
        fl = np.minimum(fl, box(P, (.024, .048, .335), (.006, .007, .016), .002)); add(fl, METAL)
        # short foregrip stop
        add(smin(box(P, (0, .012, .225), (.0095, .016, .015), .006, rot(x=-20)), box(P, (0, .021, .225), (.011, .005, .022), .003), .006), POLY)
        d = np.stack([a for a, _ in D]); i = d.argmin(0)
        return d[i, np.arange(len(P))], np.array([p for _, p in D])[i]

    def paint(self, P, n, part, ao):
        C = v(*[(.016, .017, .018), (.013, .013, .0135), (.150, .108, .066), (.010, .010, .010), (.055, .055, .056)]).reshape(5, 3)
        R = v(.42, .58, .60, .9, .32); col = C[part].copy(); rough = R[part].copy()
        f = fbm(P * 26, 4); g = fbm(P * 160 + 4, 3)
        # bare metal on worn edges: how much the surface falls away on both sides
        t = norm(np.cross(n, v(.31, .72, .61))); b = np.cross(n, t); e = .0022
        cur = sum(self.sdf((P + d * e).astype(F))[0] for d in (t, -t, b, -b)) / (4 * e)
        wear = sm(.16, .42, cur + .22 * f + .16 * g) * np.isin(part, [METAL, FDE, STEEL, POLY])
        edge = np.where((part == FDE)[:, None], v(.24, .18, .12), np.where((part == POLY)[:, None], v(.03, .03, .031), v(.13, .13, .135)))
        col += (edge - col) * (wear * .8)[:, None]; rough -= .10 * wear
        col *= (1 + .25 * f + .15 * g)[:, None] * (.55 + .45 * ao)[:, None]
        rough = np.clip(rough + .22 * f + .10 * g, .15, 1)
        return col, rough, np.where(part == STEEL, 1., np.where(part == METAL, .35, 0)).astype(F)

if __name__ == '__main__':
    q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
    m = Carbine()
    if sys.argv[1] == 'mag':
        m.mag = True
        build(m, (-.025, -.215, .03), (.025, .015, .19), .0011 * q, 3000, int(512 / q), sys.argv[2])
    else: build(m, (-.045, -.125, -.285), (.065, .145, .605), .0013 * q, 22000, int(2048 / q), sys.argv[2])
