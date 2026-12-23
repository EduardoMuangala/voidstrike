"""The other guns and what is thrown. `python guns.py pistol|shotgun|marksman|frag|smoke|flash <out.glb> [quality]`

Muzzle +Z, origin at the top of the pistol grip, like the carbine, so the same hands fit."""
import sys
from sdfkit import *
from carbine import Carbine, METAL, POLY, FDE, RUB, STEEL

def pick(D): d = np.stack([a.astype(F) for a, _ in D]); i = d.argmin(0); return d[i, np.arange(d.shape[1])], np.array([p for _, p in D])[i]
def grip(P, w=.0135):
    G = local(P, (0, -.050, -.034), rot(x=17)); g = box(G, (0, 0, 0), (w, .052, .021), .011); g = smin(g, box(P, (0, -.004, -.030), (w - .001, .012, .024), .006), .012)
    return g + .0007 * (np.sin(G[:, 1] * 1500) * np.sin(G[:, 2] * 1500) > .1) * (np.abs(G[:, 1]) < .034)
def trigger(P, add, z=0, guard=.028):
    add(np.minimum(cap(P, (0, -.004, .014 + z), (0, -.018, .017 + z), .0028, .0024), cap(P, (0, -.018, .017 + z), (0, -.028, .024 + z), .0024, .002)), STEEL)
    add(np.minimum(box(P, (0, -.034, .022 + z), (.0050, .0016, guard), .001), box(P, (0, -.019, .022 + guard + z), (.0050, .015, .0016), .001)), METAL)

class Pistol(Carbine):
    size = ((-.03, -.115, -.075), (.03, .085, .31), .0010, 9000, 1024)
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); ax = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        sl = box(P, (0, .028, .040), (.0128, .0150, .094), .0035); sl = np.maximum(sl, -np.maximum(np.abs(((z + .02) / .0055) % 1 - .5) * .0055 - .0011, np.maximum(.0118 - ax, np.maximum(z + .012, -.048 - z)))); sl = np.maximum(sl, -np.maximum(np.abs(((z) / .0055) % 1 - .5) * .0055 - .0011, np.maximum(.0118 - ax, np.maximum(.102 - z, z - .126))))
        port = box(P, (-.008, .040, .040), (.010, .008, .022), .002); sl = np.maximum(sl, -port); add(sl, METAL); add(box(P, (-.003, .034, .040), (.0085, .0075, .021), .002), STEEL)
        fr = box(P, (0, .006, .044), (.0122, .0085, .080), .003); fr = np.maximum(fr, -np.maximum(np.abs(((z) / .010) % 1 - .5) * .010 - .0026, np.maximum(y + .0005, .082 - z))); add(fr, POLY); add(np.maximum(np.abs(y - .0135) - .0008, np.maximum(np.abs(z - .04) - .088, ax - .0121)), METAL)
        add(grip(P), POLY); trigger(P, add); add(box(P, (0, -.1015, -.0505), (.0145, .0055, .0235), .003, rot(x=17)), POLY)
        add(np.minimum(box(P, (.0130, .010, .004), (.0014, .0028, .012), .001), cyl(M, (.0105, -.002, -.006), (.0148, -.002, -.006), .0032)), STEEL)
        add(cyl(P, (0, .030, .13), (0, .030, .152), .0070), STEEL); su = cyl(P, (0, .030, .146), (0, .030, .296), .0165, .002); su += .0009 * ((np.abs((z / .018) % 1 - .5) < .10) & (z > .165) & (z < .286)); add(np.maximum(su, -cyl(P, (0, .030, .27), (0, .030, .31), .0050)), POLY)
        # little reflex sight on the slide
        add(box(P, (0, .0455, -.018), (.0125, .0032, .0225), .002), METAL); ho = box(P, (0, .0610, -.013), (.0140, .0145, .0052), .004); add(np.maximum(ho, -box(P, (0, .0615, -.013), (.0110, .0108, .02), .003)), POLY); add(np.minimum(box(P, (0, .0465, .118), (.0018, .0045, .0040), .001), box(M, (.0052, .0480, -.046), (.0030, .0045, .0035), .001)), METAL)
        return pick(D)

class Shotgun(Carbine):
    size = ((-.045, -.125, -.31), (.045, .105, .60), .0014, 15000, 2048)
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); ax = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        r = box(P, (0, .034, .050), (.0185, .0300, .102), .007); r = np.maximum(r, -box(P, (-.018, .045, .050), (.007, .010, .032), .002)); r = np.maximum(r, -box(P, (0, .004, .080), (.0130, .010, .038), .002)); add(r, METAL); add(box(P, (-.012, .045, .050), (.0045, .0092, .031), .002), STEEL)
        b = cyl(P, (0, .056, .14), (0, .056, .575), .0125, .001); b = np.maximum(b, -cyl(P, (0, .056, .54), (0, .056, .60), .0095)); add(b, METAL); add(cyl(P, (0, .026, .14), (0, .026, .505), .0135, .002), METAL); add(cyl(P, (0, .026, .495), (0, .026, .520), .0150, .003), STEEL); add(box(P, (0, .041, .488), (.0065, .018, .009), .003), METAL)
        pu = cyl(P, (0, .027, .225), (0, .027, .385), .0245, .006); pu = smax(pu, .006 - y - 0, .004) if 0 else pu; pu += .0022 * ((np.abs((z / .0135) % 1 - .5) < .26) & (z > .240) & (z < .370)); add(np.maximum(pu, y - .050), POLY)
        # heat shield, ghost ring, bead
        hs = np.maximum(np.abs(np.hypot(x, y - .056) - .0175) - .0012, np.maximum(.052 - y, np.abs(z - .30) - .135)); hs = np.maximum(hs, -(np.maximum(np.abs(((z) / .034) % 1 - .5) * .034 - .0105, np.maximum(ax - .0058, .062 - y)))); add(hs, METAL)
        add(np.maximum(np.maximum(np.abs(np.hypot(x, y - .0835) - .0085) - .0024, np.abs(z + .018) - .004), -9 + 0 * x), METAL); add(box(P, (0, .0690, -.018), (.0065, .0060, .010), .002), METAL); add(np.minimum(box(P, (0, .0745, .545), (.0022, .0085, .0060), .001), cyl(P, (0, .0835, .541), (0, .0835, .549), .0026)), STEEL)
        add(grip(P, .0145), POLY); trigger(P, add); st = cap(P, (0, .022, -.055), (0, .000, -.235), .0190, .0245); q = box(P, (0, -.010, -.250), (.0185, .0580, .034), .012); s = smin(st, q, .03); s = smax(s, ax - .0185, .008); add(s, POLY); add(box(P, (0, -.010, -.291), (.0185, .0590, .0090), .007) + .0012 * (np.abs((y / .011) % 1 - .5) < .2), RUB)
        # shells on the side
        sh = np.min([np.minimum(cyl(P, (.0265, .012, .008 + i * .0245), (.0265, .058, .008 + i * .0245), .0100, .001), 9) for i in range(4)], 0); add(sh, FDE); add(np.min([cyl(P, (.0265, .008, .008 + i * .0245), (.0265, .019, .008 + i * .0245), .0106, .001) for i in range(4)], 0), STEEL); add(box(P, (.0205, .034, .045), (.0030, .012, .050), .002), RUB)
        return pick(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == FDE; c[k] = c[k] * 0 + v(.30, .022, .016) * (.8 + .2 * ao[k, None]); r[k] = .55; return c, r, m

class Marksman(Carbine):
    size = ((-.055, -.125, -.31), (.055, .150, .76), .0015, 20000, 2048)
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); ax = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        up = box(P, (0, .046, .070), (.0185, .0215, .135), .006); up = np.maximum(up, -box(P, (-.019, .050, .070), (.006, .010, .040), .002)); add(up, METAL); add(box(P, (-.0128, .050, .070), (.0040, .0092, .039), .001), STEEL)
        lo = box(P, (0, .012, .055), (.0165, .021, .105), .005); lo = smin(lo, box(P, (0, .002, .100), (.0175, .030, .044), .005), .004); add(lo, FDE); add(box(P, (0, -.055, .100), (.0125, .046, .037), .004) - .0009 * ((np.abs((y / .018) % 1 - .5) < .2) & (np.abs(z - .1) < .028)), POLY)
        rail = box(P, (0, .0705, .185), (.0105, .0042, .255), .001); rail = np.maximum(rail, -(np.maximum(np.abs((z / .010) % 1 - .5) * .010 - .0026, .0707 - y))); add(rail, METAL)
        o = np.maximum(np.maximum(ax - .0205, np.abs(y - .043) - .0230), (ax + np.abs(y - .043) - .0330) * .7071); hg = smax(o, np.abs(z - .325) - .125, .002); s1 = np.maximum(np.abs(((z - .01) / .050) % 1 - .5) * .050 - .0170, np.abs(y - .043) - .0045) - .0015; hg = np.maximum(hg, -np.maximum(s1, .0165 - ax)); add(hg, FDE)
        add(cyl(P, (0, .045, .44), (0, .045, .625), .0105), STEEL); add(np.maximum(np.maximum(np.abs(np.hypot(x, y - .045) - .0108) - .0010, np.abs(np.sin(np.arctan2(y - .045, x) * 4)) - .35), np.abs(z - .53) - .07) , METAL)
        mb = cyl(P, (0, .045, .615), (0, .045, .745), .0195, .003); mb += .0014 * ((np.abs((z / .022) % 1 - .5) < .10) & (z > .635) & (z < .735)); add(np.maximum(mb, -cyl(P, (0, .045, .72), (0, .045, .76), .0065)), POLY)
        add(grip(P), POLY); trigger(P, add); bo = np.minimum(cap(P, (-.019, .050, .035), (-.044, .032, .022), .0042, .0040), ell(P, (-.047, .029, .020), (.0095, .0095, .0095))); add(bo, STEEL)
        add(box(P, (0, .030, -.120), (.0150, .0165, .060), .006), FDE); a = box(P, (0, .022, -.215), (.0180, .024, .062), .010); c = box(P, (0, -.016, -.240), (.0165, .050, .028), .010); add(smin(a, c, .02), FDE); add(box(P, (0, .064, -.190), (.0170, .0100, .050), .008), POLY); add(box(P, (0, -.004, -.284), (.0185, .0630, .0095), .007) + .0012 * (np.abs((y / .011) % 1 - .5) < .2), RUB)
        # telescopic sight
        t = cyl(P, (0, .1165, -.075), (0, .1165, .165), .0155, .001); t = smin(t, cyl(P, (0, .1165, .160), (0, .1165, .255), .0275, .003), .012); t = smin(t, cyl(P, (0, .1165, -.125), (0, .1165, -.060), .0215, .003), .008); t = np.maximum(t, -cyl(P, (0, .1165, .238), (0, .1165, .28), .0240)); t = np.maximum(t, -cyl(P, (0, .1165, -.15), (0, .1165, -.112), .0175)); t += .0008 * ((np.abs((np.arctan2(y - .1165, x) * 14 / np.pi) % 1 - .5) < .25) & (np.abs(z + .072) < .010)); add(t, METAL)
        add(np.minimum(cyl(P, (0, .128, .040), (0, .148, .040), .0125, .002), cyl(P, (-.012, .1165, .040), (-.0335, .1165, .040), .0120, .002)), METAL); add(np.minimum(cyl(P, (0, .1165, .2385), (0, .1165, .2400), .0242), cyl(P, (0, .1165, -.1125), (0, .1165, -.1110), .0178)), RUB)
        for zz in (-.030, .115): add(np.minimum(np.maximum(np.abs(np.hypot(x, y - .1165) - .0175) - .0030, np.abs(z - zz) - .0095), box(P, (0, .0865, zz), (.0120, .0145, .0095), .002)), METAL)
        for s in (-1, 1): add(np.minimum(cap(P, (s * .012, .012, .435), (s * .019, .010, .265), .0052, .0048), cap(P, (s * .019, .010, .265), (s * .020, .010, .248), .0075)), METAL)
        return pick(D)

class Ak(Carbine):
    """The rifle every armed man of the region carries: wood, stamped steel and a curved magazine."""
    size = ((-.045, -.215, -.32), (.045, .118, .60), .0015, 15000, 2048)
    def sdf(self, P):
        x, y, z = P.T; M = P.copy(); M[:, 0] = np.abs(x); ax = M[:, 0]; D = []; add = lambda d, p: D.append((d, p))
        r = box(P, (0, .026, .045), (.0165, .0260, .128), .003); r = np.maximum(r, -box(P, (-.018, .044, .060), (.006, .009, .034), .001)); r -= .0012 * (np.maximum(np.abs(z - .055) - .040, np.abs(y - .018) - .010) < 0) * (ax > .012); add(r, METAL); co = np.maximum(np.maximum(np.hypot(ax, y - .046) - .0195, .048 - y), np.abs(z - .030) - .112); co -= .0014 * (np.abs(((z - .01) / .040) % 1 - .5) < .10); add(co, METAL); add(box(P, (-.0135, .044, .060), (.003, .0085, .033), .001), STEEL); add(np.minimum(cap(P, (-.016, .046, .085), (-.034, .046, .090), .0046), box(P, (.0178, .036, -.010), (.0012, .0040, .050), .001)), STEEL)
        add(cyl(P, (0, .045, .16), (0, .045, .575), .0085), METAL); add(cyl(P, (0, .072, .175), (0, .072, .425), .0088, .001), METAL); add(np.minimum(box(P, (0, .058, .418), (.0085, .020, .011), .003), box(P, (0, .062, .176), (.013, .018, .010), .003)), METAL); add(np.maximum(cyl(P, (0, .045, .565), (0, .045, .592), .0112, .001), -cyl(P, (0, .045, .57), (0, .045, .60), .0060)), METAL); fs = np.minimum(box(P, (0, .058, .528), (.0070, .018, .009), .003), np.minimum(cap(P, (0, .072, .528), (0, .096, .528), .0016), np.maximum(np.abs(np.hypot(x, y - .092) - .0125) - .0018, np.abs(z - .528) - .005))); add(fs, METAL); add(box(P, (0, .080, .148), (.0085, .0050, .030), .002), METAL); add(np.minimum(cap(P, (0, .030, .19), (0, .030, .555), .0024), box(P, (0, .036, .49), (.006, .010, .006), .002)), STEEL)
        w = box(P, (0, .037, .268), (.0205, .0185, .092), .009); w -= .0022 * np.exp(-((y - .040) / .006) ** 2) * (np.abs(z - .268) < .07); add(w, FDE); w2 = np.maximum(box(P, (0, .070, .262), (.0165, .0135, .083), .008), .064 - y); add(w2, FDE); add(np.min([box(P, (0, .040, zz), (.0215, .0215, .0060), .004) for zz in (.180, .362)], 0), METAL)
        add(grip(P, .0140), POLY); trigger(P, add)
        # magazine: a slice of a ring
        c = v(0, .020, .345); q = P - c; rr = np.hypot(q[:, 1], q[:, 2]); a_ = np.arctan2(-q[:, 1], -q[:, 2]); m = np.maximum(np.maximum(np.abs(rr - .238) - .0285, ax - .0125), np.maximum(-.02 - a_, a_ - .80) * .238); m -= .0016 * ((np.abs((a_ / .16) % 1 - .5) < .16) & (np.abs(rr - .238) < .020)); add(m, METAL); add(np.maximum(np.maximum(np.abs(rr - .238) - .0310, ax - .0145), np.abs(a_ - .80) * .238 - .0045), METAL)
        s0, s1 = v(0, .024, -.075), v(0, -.022, -.285); d = s1 - s0; L = float(np.linalg.norm(d)); u = d / L; t = np.clip((P - s0) @ u, 0, L); n = np.array([0, -u[2], u[1]]); h = np.abs((P - s0) @ n - .002) - (.0165 + .028 * (t / L) ** 1.5); st = smax(np.maximum(h, ax - .0170), np.abs((P - s0) @ u - L / 2) - L / 2, .006); add(st, FDE); e = np.maximum(np.maximum(np.abs((P - s0) @ n - .002) - .0450, ax - .0165), np.abs((P - s0) @ u - L - .002) - .0030); add(e, METAL); add(np.maximum(np.abs(np.abs(x) * 0 + np.hypot(ax - .017, 0) - .001), 9), STEEL)
        return pick(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == FDE; q = P[k]; g = np.sin((q[:, 0] * 5 + q[:, 1] * 9 + .25 * noise(q * v(20, 20, 5))) * 60) * .5 + .5; w = v(.215, .082, .030) * (.65 + .5 * g)[:, None] * (.6 + .5 * ao[k, None]) * (1 + .25 * noise(q * v(200, 200, 14)))[:, None]; c[k] = np.clip(w, .01, 1); r[k] = .48 + .1 * g; b = k & (fbm(P * 30, 3) > .30); c[b] *= .45; return c, r, m

class Can(Carbine):
    """Thrown things: a fragmentation grenade, a smoke canister and a stun grenade."""
    kind = 'frag'
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); th = np.arctan2(z, x); D = []; add = lambda d, p: D.append((d, p)); k = self.kind
        if k == 'frag':
            b = ell(P, (0, .045, 0), (.0300, .0395, .0300)); g = np.minimum(np.abs(((y - .045) / .0135) % 1 - .5) * .0135, np.abs((th * 5 / np.pi) % 1 - .5) * .017); b += .0022 * (1 - sm(.0008, .0028, g)); add(b, FDE); top = .080
        elif k == 'smoke': b = cyl(P, (0, .002, 0), (0, .118, 0), .0300, .004); b += .0012 * (np.abs(np.abs(y - .060) - .046) < .0025); add(b, FDE); add(np.min([cyl(P, (np.cos(a) * .018, .110, np.sin(a) * .018), (np.cos(a) * .018, .1195, np.sin(a) * .018), .0040) for a in (1, 2.6, 4.2, 5.8)], 0), RUB); top = .117
        else:
            b = np.maximum(np.maximum(np.abs(x), np.abs(x * .5 + z * .866)), np.abs(x * .5 - z * .866)) - .0205; b = smax(b, np.abs(y - .060) - .054, .003); ho = np.minimum(np.abs(((y - .012) / .024) % 1 - .5) * .024, 9); hx = np.abs(((th + np.pi / 6 * 0) * 3 / np.pi) % 1 - .5) * .021; b = np.maximum(b, -np.maximum(np.hypot(ho, hx) - .0062, np.maximum(.0150 - r, np.abs(y - .060) - .042))); add(b, METAL); add(cyl(P, (0, .010, 0), (0, .110, 0), .0140), POLY); top = .113
        add(cyl(P, (0, top - .004, 0), (0, top + .020, 0), .0098, .002), STEEL); add(box(P, (.004, top + .020, 0), (.0135, .0032, .0070), .002), METAL); le = np.minimum(cap(P, (.016, top + .020, 0), (.030 if k != 'flash' else .026, top - .006, 0), .0024), cap(P, (.030 if k != 'flash' else .026, top - .006, 0), (.0335 if k != 'flash' else .026, top - .050, 0), .0024)); add(np.maximum(le, np.abs(z) - .006), METAL); add(np.hypot(np.hypot(x + .012, z - .012) * 0 + np.hypot(x + .004, y - top - .010) - .0105, z - .0125) - .0013, STEEL)
        return pick(D)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); k = part == FDE; y = P[:, 1]
        if self.kind == 'frag': c[k] *= v(.33, .55, .42)
        elif self.kind == 'smoke': c[k] = c[k] * v(1.5, 2.0, 3.0); b = k & (np.abs(y - .060) < .012); c[b] = v(.46, .44, .38)
        return c, r, m
    size = ((-.036, -.003, -.034), (.038, .145, .034), .0010, 2400, 512)

ALL = dict(ak=Ak, pistol=Pistol, shotgun=Shotgun, marksman=Marksman, frag=Can, smoke=Can, flash=Can)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; q = float(sys.argv[3]) if len(sys.argv) > 3 else 1; m = ALL[k](); m.kind = k; lo, hi, vx, n, tx = m.size; build(m, lo, hi, vx * q, n, int(tx / q), out)
