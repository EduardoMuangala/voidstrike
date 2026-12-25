"""What fits into pockets and into a bag: things that are only ever seen from close by, turned over in the hand.
`python bolsos.py <name,name|all> <out/%.glb>`. Everything stands upright and shows its front to +z."""
import sys
from PIL import Image, ImageDraw, ImageFont
from props import *
from sdfkit import *

TYPE = '/usr/share/fonts/truetype/'
def face(n): return TYPE + (f'liberation/Liberation{n}.ttf' if 'Italic' in n else f'dejavu/DejaVu{n}.ttf')
def words(lines, w=512, h=256, font='Sans-Bold'):
    """A field of letters, 0..1. `lines`: (text, height in parts of the field, middle x, middle y[, degrees])."""
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for t, s, x, y in lines: d.text((x * w, y * h), t, fill=255, font=ImageFont.truetype(face(font), int(s * h)), anchor='mm')
    return np.asarray(im, F) / 255
def read(im, u, w_):
    """The field at u (left to right) and w_ (bottom to top), both 0..1; nothing outside."""
    h, w = im.shape; i = np.clip((u * w).astype(int), 0, w - 1); j = np.clip(((1 - w_) * h).astype(int), 0, h - 1); return im[j, i] * ((u > 0) & (u < 1) & (w_ > 0) & (w_ < 1))
def ink(c, k, col, a=.9): c[:] = c + (np.array(col, F) - c) * (np.clip(k, 0, 1) * a)[:, None]

class Small(Thing):
    scale = .3; dirt = .04; chip = .62; soil = (.16, .10, .06)

class Radio(Small):
    """The set through which the voice speaks: it hangs at the belt."""
    coat = (.026, .028, .028); second = (.62, .17, .02); COL = {LIGHT: (.20, .34, .17), RUBBER: (.010, .010, .011)}; ROUGH = {**Thing.ROUGH, PAINT: .55}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .056, 0), (.0275, .056, .0145), .0055); b = smax(b, -box(P, (0, .034, .0165), (.0205, .020, .0035), .002), .001)
        slot = np.maximum(np.maximum(np.abs((y / .0046) % 1 - .5) * .0046 - .0012, np.hypot(x, y - .034) - .0165), np.abs(z - .012) - .004); b = np.maximum(b, -slot); b = np.maximum(b, -box(P, (0, .088, .0150), (.0190, .0110, .0014), .001))
        ant = cap(P, (.0165, .110, 0), (.0165, .212, 0), .0056, .0040) + .0005 * np.sin(y * 900) * (y > .124); q = P - v(-.0095, 0, 0); a = np.arctan2(q[:, 2], q[:, 0]); kn = cyl(P, (-.0095, .110, 0), (-.0095, .1235, 0), .0078, .001) + .0006 * (np.abs((a * 9 / np.pi) % 1 - .5) < .25)
        lcd = box(P, (0, .088, .0134), (.0182, .0102, .0008), .0006); ptt = box(P, (-.0282, .068, 0), (.0022, .017, .0062), .0018); key = np.min([box(P, (-.0135 + .009 * i, .0665, .0148), (.0033, .0022, .0012), .001) for i in range(4)], 0)
        clip = np.minimum(box(P, (0, .066, -.0205), (.0115, .032, .0012), .0009), box(P, (0, .094, -.0170), (.0115, .004, .0040), .0008)); return layers([(b, PAINT), (np.minimum(ant, kn), RUBBER), (lcd, LIGHT), (np.minimum(ptt, key), PLASTIC_), (clip, STEEL_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = (part == LIGHT) & (z > .0135); t = words([('CONTROLO', .30, .5, .29), ('CANAL 3', .30, .5, .72)], 512, 280); c[f] += (np.array((.01, .02, .01)) - c[f]) * read(t, (x[f] + .018) / .036, (y[f] - .078) / .020)[:, None]
        l = (part == PAINT) & (z > .0135) & (y > .100); ink_ = read(words([('PALANCA', .7, .5, .5)], 512, 128), (x[l] + .016) / .030, (y[l] - .1015) / .0065); c[l] += (np.array((.55, .55, .50)) - c[l]) * ink_[:, None]; return c, r, m
    size = ((-.034, -.002, -.026), (.032, .222, .021), .00088, 2600)

class Torch(Small):
    """A metal torch; it lies along x and shines to +x."""
    coat = (.022, .023, .026); chip = .55; COL = {LIGHT: (.72, .70, .62), RUBBER: (.02, .02, .02)}; ROUGH = {**Thing.ROUGH, PAINT: .34, LIGHT: .08}; METAL = {**Thing.METAL, PAINT: .55, LIGHT: .35}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(y, z); a = np.arctan2(y, z); t = cyl(P, (-.078, 0, 0), (.040, 0, 0), .0128, .0016); grip = (x > -.052) & (x < .012); t += .0006 * grip * ((np.abs(((a * 11 / np.pi) + x * 260) % 1 - .5) < .22) | (np.abs(((a * 11 / np.pi) - x * 260) % 1 - .5) < .22)); t += .0011 * ((np.abs(x + .058) < .0012) | (np.abs(x - .018) < .0012))
        hd = np.maximum(np.maximum(r - np.clip(.0132 + (x - .030) * .24, .0128, .0205), .030 - x), x - .084); hd = smin(t, hd, .003); hd += .0010 * (np.abs(((x - .046) / .0052) % 1 - .5) < .2) * (np.abs(x - .056) < .012); bowl = np.maximum(r - .0172 + (.084 - x) * .30, .062 - x); hd = np.maximum(hd, -bowl)
        lens = np.maximum(r - .0171, np.abs(x - .0792) - .0007); refl = np.maximum(np.maximum(r - .0170 + (.084 - x) * .30, .0600 - x), x - .0640); bt = cyl(P, (-.004, .0118, 0), (-.004, .0146, 0), .0052, .001); return layers([(hd, PAINT), (bt, RUBBER), (np.minimum(refl, lens), LIGHT)])
    size = ((-.082, -.022, -.022), (.087, .022, .022), .00078, 2400)

class ChestCam(Small):
    """The camera on his chest, through whose eye everything is seen."""
    coat = (.030, .032, .034); second = (.70, .02, .015); COL = {GLASS_: (.010, .014, .030), RUBBER: (.012, .012, .013)}; ROUGH = {**Thing.ROUGH, PAINT: .50, GLASS_: .05}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .045, 0), (.0295, .045, .0115), .0060); b = np.maximum(b, -np.maximum(np.hypot(x, y - .066) - .0088, .0095 - z)); rim = np.maximum(np.maximum(np.abs(np.hypot(x, y - .066) - .0118) - .0028, z - .0165), .008 - z); gl = np.maximum(np.linalg.norm(P - v(0, .066, .0045), axis=1) - .0105, .009 - z)
        led = np.linalg.norm(P - v(-.0195, .081, .0108), axis=1) - .0019; bt = cyl(P, (0, .033, .010), (0, .033, .0135), .0098, .0012); mic = np.min([np.maximum(np.hypot(x - .018 + .003 * i, y - .081) - .0008, .010 - z) for i in range(3)], 0); b = np.maximum(b, -mic); clip = box(P, (0, .050, -.0165), (.013, .030, .0012), .001); clip = np.minimum(clip, box(P, (0, .076, -.0135), (.013, .004, .0032), .0008))
        return layers([(b, PAINT), (rim, RUBBER), (gl, GLASS_), (led, PLASTIC_), (np.minimum(bt, clip), STEEL_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = (part == PAINT) & (z > .0105); k = read(words([('CÂMARA 03', .60, .5, .5)], 512, 100), (x[f] + .022) / .044, (y[f] - .0085) / .0085); c[f] += (np.array((.62, .62, .58)) - c[f]) * k[:, None]; return c, r, m
    size = ((-.0325, -.002, -.0195), (.0325, .093, .0190), .00066, 2400)

class Shirt(Small):
    """A white shirt, ironed and folded, the collar on top."""
    second = (.74, .745, .73); chip = 9; dirt = .02; COL = {LIGHT: (.80, .78, .70)}; ROUGH = {**Thing.ROUGH, CLOTH_: .93, LIGHT: .30}
    def sdf(self, P):
        x, y, z = P.T; ax = np.abs(x); f = fbm(P * 13, 3); b = box(P, (0, .165, -.002), (.124, .166, .019), .013); b = smax(b, ax * .40 + y - .352, .012); b += .0022 * f + .0010 * noise(P * v(40, 9, 40)); lay = np.maximum(ax - .121, .012 - y); b += .0016 * (np.abs(((z + .02) / .0095) % 1 - .5) < .10) * ((ax > .108) | (y < .016))
        hole = ell(P, (0, .342, .004), (.047, .034, .040)); b = smax(b, -hole, .006); q = np.stack([ax, y, z], 1); fl = box(q, (.0365, .2985, .0215), (.0310, .0205, .0019), .0016, rot(z=-34)); fl = np.maximum(fl, -(x * 0 + ax - .0025)); fl += .0009 * f
        th = np.arctan2(y - .318, x); ring = np.hypot(np.hypot(x / 1.10, (y - .318) / .74) - .0450, (z - .004) / 2.4) - .0056; ring = np.maximum(ring, .300 - y); col = np.minimum(smin(fl, ring, .005), 9.)
        pl = box(P, (0, .140, .0176), (.0135, .141, .0016), .0008) + .0009 * f; pk = box(P, (.0610, .2120, .0172), (.0290, .0330, .0014), .0008); pk = np.maximum(pk, -(np.abs(np.abs(x - .061) - .0268) - .0003) * 0 - 9); bs = np.min([cyl(P, (0, yy, .0185), (0, yy, .0212), .0056, .0007) for yy in (.030, .088, .146, .204, .256)], 0)
        bs = np.maximum(bs, -np.min([np.hypot(np.hypot(ax - .0013, np.abs(y - yy) - .0013), 0) - .0006 for yy in (.030, .088, .146, .204, .256)], 0)); return layers([(np.min([b, col, pl, pk], 0), CLOTH_), (bs, LIGHT)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; s = (part == CLOTH_) & (z > .015) & ((np.abs(np.abs(x) - .0112) < .0006) & (y < .278) | (np.abs(np.maximum(np.abs(x - .061) / .0268, np.abs(y - .212) / .0306) - 1) < .022) & (np.abs(x - .061) < .029)) & ((y * 420) % 1 < .62); c[s] *= .78; return c, r, m
    size = ((-.132, -.004, -.027), (.132, .372, .031), .00175, 3600)

class Snack(Small):
    """Bread and dried fish on a cloth."""
    chip = 9; dirt = 0; second = (.60, .55, .44); COL = {WOOD_: (.42, .205, .062), LEATHER: (.25, .160, .078)}; ROUGH = {**Thing.ROUGH, WOOD_: .80, LEATHER: .55}
    def sdf(self, P):
        x, y, z = P.T; cl = box(P, (0, .004, 0), (.150, .0022, .108), .002) + .0050 * fbm(P * 11, 3) - .0030 * sm(.10, .15, np.maximum(np.abs(x), np.abs(z) * 1.35)); br = ell(P, (-.058, .044, .004), (.072, .038, .043), rot(y=16)); q = (P - v(-.058, .044, .004)) @ rot(y=16); cut = np.min([np.abs(q[:, 0] - i * .028 + q[:, 2] * .35) for i in (-1, 0, 1)], 0); br += .0060 * sm(.0075, 0, cut) * (q[:, 1] > .012) + .0016 * fbm(P * 34, 3)
        w = (P - v(.066, .021, 0)) @ rot(y=-12); X, Y, Z = w.T; t = np.clip((Z + .085) / .16, 0, 1); wid = .0265 * np.sqrt(np.clip(1 - ((Z - .012) / .083) ** 2, 1e-4, 1)); body = (np.hypot(X / (wid + .002), Y / (wid * .46 + .002)) - 1) * (wid * .46 + .002); body = np.maximum(body, np.abs(Z - .008) - .080)
        tail = np.maximum(np.maximum(np.abs(Y) - .0022, np.abs(X) - .004 - (-.068 - Z) * .75), np.maximum(-.108 - Z, Z + .066)); tail = np.maximum(tail, -(np.abs(X) * .9 - (Z + .096))) if False else tail; fin = np.maximum(np.abs(Y - .001) - .0014, np.hypot((X - .024) * 1.2, (Z + .004) * .6) - .015); fish = smin(smin(body, tail, .006), fin, .003) + .0007 * noise(P * v(300, 60, 300)) + .0012 * fbm(P * 50, 2)
        gill = np.abs(np.hypot(X * .9, Z - .110) - .056); fish += .0016 * sm(.0020, 0, gill) * (Y > 0); eye = np.linalg.norm(np.stack([X - .006, Y - .010, Z - .072], 1), axis=1) - .0030; fish = np.maximum(fish, -eye); return layers([(cl, CLOTH_), (br, WOOD_), (fish, LEATHER)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; w = part == WOOD_; c[w] *= (.62 + .95 * sm(.080, .030, y[w]))[:, None]; q = (P - v(-.058, .044, .004)) @ rot(y=16); cut = np.min([np.abs(q[:, 0] - i * .028 + q[:, 2] * .35) for i in (-1, 0, 1)], 0); k = w & (cut < .0055) & (q[:, 1] > .012); c[k] = (.72, .52, .27)
        s = (part == CLOTH_) & ((np.abs(np.abs(x) - .120) < .0045) | (np.abs(np.abs(x) - .131) < .0018) | (np.abs(np.abs(z) - .084) < .0040)); c[s] = np.array((.42, .035, .030)) * (.8 + .4 * noise(P[s] * 200))[:, None]; f = part == LEATHER; c[f] *= (.75 + .5 * noise(P[f] * 60))[:, None]; return c, r, m
    size = ((-.158, -.008, -.116), (.158, .088, .116), .00168, 4200)

class Picks(Small):
    """Four thin tools on a ring."""
    chip = 9; dirt = .02; COL = {STEEL_: (.34, .34, .35)}; ROUGH = {**Thing.ROUGH, STEEL_: .30}; METAL = {STEEL_: .95}
    def sdf(self, P):
        x, y, z = P.T; D = [torus(P, (0, .086, 0), .0125, .0011, 2)]
        for i, a in enumerate((-33, -11, 11, 33)):
            q = (P - v(0, .0745, (i - 1.5) * .0011)) @ rot(z=a); X, Y, Z = q.T; h = np.maximum(box(q, (0, -.018, 0), (.0042, .020, .00055), .0004), -np.hypot(np.hypot(X, Y + .002) - 0, 0) + .0021); sh = box(q, (0, -.052, 0), (.0015, .018, .00055), .0003); tip = [cap(q, (0, -.069, 0), (.0052, -.074, 0), .00078), np.minimum(cap(q, (0, -.069, 0), (0, -.076, 0), .0008), cap(q, (0, -.076, 0), (.0040, -.0735, 0), .0008)), np.min([cap(q, (0, -.069, 0), (.0026, -.0715, 0), .00075), cap(q, (.0026, -.0715, 0), (0, -.074, 0), .00075), cap(q, (0, -.074, 0), (.0026, -.0765, 0), .00075)], 0), cap(q, (0, -.069, 0), (-.0066, -.0695, 0), .0009)][i]; D.append(np.min([h, sh, tip], 0))
        return np.min(D, 0), np.full(len(x), STEEL_)
    size = ((-.052, -.004, -.0035), (.052, .102, .0035), .00046, 2600)

class PocketWatch(Small):
    """A gold watch without hands. Two names on its back."""
    chip = 9; dirt = .03; COL = {STEEL_: (.56, .355, .105), LIGHT: (.66, .62, .50), GLASS_: (.03, .03, .03)}; ROUGH = {**Thing.ROUGH, STEEL_: .24, LIGHT: .45}; METAL = {STEEL_: .95}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, y - .026); c = np.maximum(r - .0245 + .0018 * np.abs(z / .006) ** 2, np.abs(z) - .0062); c = smax(c, np.abs(z) - .0060, .002); c = np.maximum(c, -np.maximum(r - .0202, .0042 - z)); rim = np.hypot(r - .0216, z - .0060) - .0011; cr = cyl(P, (0, .0495, 0), (0, .0560, 0), .0032, .0006) + .0004 * (np.abs((np.arctan2(z, x) * 7 / np.pi) % 1 - .5) < .25); bow = torus(P, (0, .0618, 0), .0062, .00105, 2)
        ch = []
        for i in range(8): p = v(.0050 + .0068 * i, .0672 - .0010 * i + .0062 * np.sin(i * .55), 0); ch.append(torus(P, p, .0040, .00085, 2 if i % 2 else 1))
        d = np.maximum(r - .0200, np.abs(z - .0040) - .0005); return layers([(np.min([c, rim, cr, bow, *ch], 0), STEEL_), (d, LIGHT)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = part == LIGHT; X, Y = x, y - .026; q = np.hypot(X, Y); a = np.arctan2(X, Y) / (2 * np.pi) * 12; k = np.abs((a + .5) % 1 - .5) * q * 2 * np.pi / 12; big = np.round(a) % 3 == 0; t = f & (k < np.where(big, .0009, .00045)) & (q > np.where(big, .0135, .0150)) & (q < .0180); c[t] = (.02, .015, .01)
        # the glass is cracked, and one can see where the hands were
        for th in (.5, 1.9, 3.3, 4.6, 5.6): w = np.abs(np.sin(np.arctan2(Y - .004, X + .003) - th + .22 * np.sin(q * 900))) * np.hypot(X + .003, Y - .004); l = f & (w < .00022) & (np.cos(np.arctan2(Y - .004, X + .003) - th) > 0); c[l] = (.12, .11, .10)
        c[f & (q < .0011)] = (.05, .04, .03); b = (part == STEEL_) & (z < -.0050) & (q < .021); u = (-X[b] + .018) / .036; e = read(words([('Ivo', .34, .5, .24), ('e', .26, .5, .50), ('Amélia', .34, .5, .76)], 512, 512, 'Serif-BoldItalic'), u, (Y[b] + .018) / .036); c[b] += (np.array((.13, .07, .02)) - c[b]) * (e * .9)[:, None]; r[b] = r[b] + (.7 - r[b]) * e; return c, r, m
    size = ((-.0275, -.001, -.0085), (.0610, .0800, .0085), .00052, 3600)

class Medal(Small):
    """A bronze medal on its ribbon: an ox on one side, two names on the other."""
    chip = 9; dirt = .04; second = (.30, .020, .022); COL = {STEEL_: (.33, .205, .080)}; ROUGH = {**Thing.ROUGH, STEEL_: .34, CLOTH_: .92}; METAL = {STEEL_: .9}
    def sdf(self, P):
        x, y, z = P.T; X, Y = x, y - .024; r = np.hypot(X, Y); d = np.maximum(r - .0235, np.abs(z) - .0014); rim = np.maximum(np.abs(r - .0225) - .0011, np.abs(z) - .0021); ax = np.abs(X)
        ox = np.min([np.hypot(X / 1.0, (Y - .001) / 1.25) - .0062, np.hypot(X, (Y + .0075) / .8) - .0042, np.abs(np.hypot(ax - .0095, Y - .0150) - .0085) - .0012 + 9 * ((Y > .0165) & (ax < .009))], 0); ear = np.hypot((ax - .0082) / 1.9, Y - .0040) - .0018; rel = np.minimum(ox, ear); f = np.maximum(rel, np.abs(z - .0014) - .0009); lt = np.maximum(np.abs(r - .0195) - .0004, np.abs(z - .0014) - .0004)
        ring = torus(P, (0, .0505, 0), .0034, .0008, 2); rb = box(P, (0, .0700, 0), (.0110, .0170, .0008), .0006) + .0006 * np.sin(y * 260 + x * 60); rb = np.maximum(rb, (.0535 + np.abs(x) * .75 - y) * .8); bar = box(P, (0, .0885, .0004), (.0130, .0022, .0014), .0008); return layers([(np.min([d, rim, f, lt, ring, bar], 0), STEEL_), (rb, CLOTH_)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; s = (part == CLOTH_) & (np.abs(np.abs(x) - .0045) < .0012); c[s] = (.62, .42, .06); b = (part == STEEL_) & (z < -.0009) & (np.hypot(x, y - .024) < .0212); u = (-x[b] + .020) / .040; e = read(words([('SARMENTO', .135, .5, .34), ('e', .11, .5, .50), ('LUCAS', .165, .5, .67)], 768, 768, 'Serif-Bold'), u, (y[b] - .004) / .040); c[b] += (np.array((.05, .026, .010)) - c[b]) * (e * .92)[:, None]; r[b] += (.8 - r[b]) * e; return c, r, m
    size = ((-.0265, -.0015, -.0040), (.0265, .0925, .0040), .00048, 3200)

class Remedy(Small):
    """A jar still warm, covered with a leaf."""
    chip = 9; dirt = .02; second = (.050, .135, .028); COL = {GLASS_: (.150, .062, .014), WOOD_: (.34, .24, .12), LIGHT: (.60, .55, .42)}; ROUGH = {**Thing.ROUGH, GLASS_: .07, CLOTH_: .55}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); a = np.arctan2(x, z); j = cyl(P, (0, .001, 0), (0, .066, 0), .032, .007); j = smin(j, cyl(P, (0, .060, 0), (0, .080, 0), .0255, .002), .008); R = .0420 + .0050 * np.cos(a * 5) + .003 * np.sin(a * 3 + 1); top = .0830 - 1.0 * np.maximum(r - .0265, 0) * 1.35; lf = np.maximum(np.maximum(r - R, (y - top - .0016) * .62), (top - .0014 - y) * .62) + .0008 * noise(P * 90); vein = np.min([np.abs(np.sin(a - k * np.pi / 3)) * r for k in range(3)], 0); lf += .0009 * sm(.0016, 0, vein)
        st = np.minimum(torus(P, (0, .0705, 0), .0292, .0013), torus(P, (0, .0680, 0), .0296, .0012)); kn = np.min([ell(P, (0, .0700, .0315), (.0042, .0032, .0030)), cap(P, (0, .070, .032), (.012, .058, .037), .0010), cap(P, (0, .070, .032), (-.010, .055, .036), .0010)], 0); lb = np.maximum(np.maximum(np.abs(r - .0324) - .0005, np.abs(y - .032) - .0140), .010 - z); return layers([(j, GLASS_), (lf, CLOTH_), (np.minimum(st, kn), WOOD_), (lb, LIGHT)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = part == LIGHT; a = np.arctan2(x, z); e = read(words([('p’ra ressaca', .30, .5, .28), ('Mãe Zefa', .36, .5, .70)], 512, 256, 'Serif-BoldItalic'), (a[f] + 1.05) / 2.1, (y[f] - .018) / .028); c[f] += (np.array((.05, .04, .10)) - c[f]) * e[:, None]; l = part == CLOTH_; c[l] *= (.75 + .55 * noise(P[l] * 70))[:, None]; return c, r, m
    size = ((-.052, -.002, -.052), (.052, .090, .052), .00105, 3400)

class Roots(Small):
    """Bitter roots, tied into a bundle."""
    chip = 9; dirt = .1; soil = (.10, .06, .035); COL = {WOOD_: (.215, .120, .056), CLOTH_: (.42, .31, .16)}; ROUGH = {**Thing.ROUGH, WOOD_: .94}
    def sdf(self, P):
        x, y, z = P.T; D = []; R = np.random.default_rng(7)
        for i in range(9):
            a = i * 2.4; o = .0125 * np.sqrt(i / 8); p = [v(o * np.cos(a), .098, o * np.sin(a))]; d = np.array([np.cos(a) * .10, 0, np.sin(a) * .10])
            for k in range(1, 5): p.append(p[-1] * 1 + v(d[0] * .16 * k + R.normal(0, .0035), -.0225, d[2] * .16 * k + R.normal(0, .0035)))
            w = [.0068, .0060, .0046, .0030, .0014]; D += [cap(P, p[k], p[k + 1], w[k] * (.8 + .06 * i), w[k + 1] * (.8 + .06 * i)) for k in range(4)]; up = p[0] + v(np.cos(a) * .008, .030 + .006 * np.sin(i), np.sin(a) * .008); D.append(cap(P, p[0], up, .0066, .0050))
            if i % 2: e = p[2] + v(np.cos(a + 1) * .020, -.014, np.sin(a + 1) * .020); D.append(cap(P, p[2], e, .0022, .0008))
        b = D[0]
        for d in D[1:]: b = smin(b, d, .0022)
        b += .0012 * noise(P * v(90, 30, 90)) + .0008 * fbm(P * 90, 2); t = np.min([torus(P, (0, .094 + .0030 * k, 0), .0205, .0014) for k in range(3)], 0) + .0004 * noise(P * 200); return layers([(b, WOOD_), (t, CLOTH_)])
    size = ((-.066, -.012, -.066), (.066, .146, .066), .00140, 3600)

class Wine(Small):
    """A bottle of cheap red."""
    chip = 9; dirt = .03; second = (.16, .012, .016); COL = {GLASS_: (.012, .024, .010), LIGHT: (.66, .61, .48)}; ROUGH = {**Thing.ROUGH, GLASS_: .06, LIGHT: .8, PLASTIC_: .35}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); R = np.interp(y, [0, .004, .172, .198, .218, .232, .286, .300], [.0330, .0365, .0365, .0315, .0205, .0148, .0135, .0135]).astype(F); b = smax(np.maximum((r - R) * .80, -y), y - .297, .002); lip = np.maximum(np.abs(r - .0142) - .0016, np.abs(y - .288) - .0035); b = np.minimum(b, lip); fo = np.maximum(np.maximum(r - R - .0006 - .0018 * (np.abs(y - .288) < .0045), .238 - y), y - .2985)
        lb = np.maximum(np.maximum(np.abs(r - .0368) - .0004, np.abs(y - .092) - .0410), -.004 - z + .0009 * noise(P * 160)); return layers([(b, GLASS_), (fo, PLASTIC_), (lb, LIGHT)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = part == LIGHT; a = np.arctan2(x, z); u, w = (a[f] + 1.25) / 2.5, (y[f] - .051) / .082; e = read(words([('VINHO TINTO', .092, .5, .18), ('do barato', .080, .5, .70), ('1 L', .080, .5, .86)], 700, 620, 'Serif-Bold'), u, w); c[f] += (np.array((.14, .012, .015)) - c[f]) * e[:, None]; q = np.hypot((u - .5) * 2.5 * .0368, (w - .565) * .082); s = np.abs(q - .0095) < .0009; o = c[f]; o[s | (q < .0040)] = (.45, .26, .05); c[f] = o; return c, r, m
    size = ((-.040, -.002, -.040), (.040, .303, .040), .00150, 2600)

class Smokes(Small):
    """A full packet."""
    coat = (.52, .035, .028); chip = 9; COL = {LIGHT: (.74, .72, .66)}; ROUGH = {**Thing.ROUGH, PAINT: .30, LIGHT: .42}
    def sdf(self, P):
        x, y, z = P.T; b = box(P, (0, .0435, 0), (.0275, .0435, .0110), .0014); lid = np.maximum(np.abs(y - .0640 - z * .45) - .00035, -(b + .0006)); b = np.maximum(b, -lid); band = np.maximum(np.maximum(box(P, (0, .0260, 0), (.0278, .0215, .0113), .0014), -b * 0 - 9), 0 * x - 9 + 9 * (np.abs(y - .026) > .0215)); return layers([(b, PAINT)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; lo = y < .0300; c[lo] = np.array((.72, .70, .63)) * (.9 + .14 * noise(P[lo] * 90))[:, None]; g = np.abs(y - .0300) < .0009; c[g] = (.62, .42, .10); m[g] = .6; sd = np.where(z > 0, 1, -1); f = np.abs(z) > .0100; u = (sd * x + .024) / .048
        e = read(words([('PALMAR', .52, .5, .5)], 700, 190, 'Serif-Bold'), u, (y - .0395) / .0130); k = f & (e > .05); c[k] += (np.array((.86, .80, .62)) - c[k]) * e[k][:, None]; t = read(words([('vinte cigarros', .30, .5, .30), ('Fumar mata devagar', .21, .5, .72)], 700, 250, 'Sans-Bold'), u, (y - .0055) / .0170); k = f & (t > .05); c[k] += (np.array((.08, .07, .06)) - c[k]) * t[k][:, None]
        # a palm on a hill
        X, Y = sd * x, y - .0560; pal = (np.abs(X + .0012 * np.sin(Y * 160)) < .0008) & (Y > -.0035) & (Y < .0050); fr = (np.abs(np.hypot(np.abs(X) - .0042, Y - .0022) - .0046) < .0007) & (Y > .0030); k = f & (pal | fr); c[k] = (.86, .80, .62); return c, r, m
    size = ((-.0300, -.002, -.0135), (.0300, .0890, .0135), .00070, 1400)

class Bugs(Small):
    """Three ears the size of a button."""
    coat = (.018, .019, .020); second = (.02, .60, .10); chip = .8; COL = {STEEL_: (.50, .40, .20)}; ROUGH = {**Thing.ROUGH, PAINT: .42, STEEL_: .28}
    def sdf(self, P):
        x, y, z = P.T; A, B, C = [], [], []
        for i, (cx, cy, t) in enumerate(((-.0155, .012, -8), (.0155, .011, 12), (.0, .034, 4))):
            q = (P - v(cx, cy, 0)) @ rot(z=t); X, Y, Z = q.T; r = np.hypot(X, Y); A.append(np.maximum(cyl(q, (0, 0, -.0026), (0, 0, .0026), .0100, .0010), -np.min([np.maximum(np.hypot(X - .0030 * np.cos(k * 2.09), Y - .0030 * np.sin(k * 2.09)) - .0007, .0015 - Z) for k in range(3)] + [np.maximum(r - .0007, .0015 - Z)], 0))); B.append(np.maximum(np.abs(r - .0086) - .0006, np.abs(Z - .0025) - .0005)); B.append(cap(q, (.0070, .0070, 0), (.0135, .0140, 0), .00045)); C.append(np.linalg.norm(q - v(-.0060, 0, .0026), axis=1) - .0008)
        return layers([(np.min(A, 0), PAINT), (np.min(B, 0), STEEL_), (np.min(C, 0), PLASTIC_)])
    size = ((-.0290, -.001, -.0040), (.0325, .0510, .0040), .00036, 3000)

class Charge(Small):
    """A sealed tin with a clock at its side."""
    coat = (.115, .125, .085); second = (.40, .34, .22); chip = .5; dirt = .16; COL = {LIGHT: (.70, .67, .56), STEEL_: (.26, .26, .26)}
    def sdf(self, P):
        x, y, z = P.T; r = np.hypot(x, z); b = np.maximum(r - .0520, np.abs(y - .068) - .0670); b -= .0016 * np.exp(-((y - .003) / .0022) ** 2) + .0016 * np.exp(-((y - .133) / .0022) ** 2); b = np.maximum(b, -np.maximum(r - .0485, .1310 - y)); lid = cyl(P, (0, .128, 0), (0, .1325, 0), .0478, .001); tp = np.min([np.maximum(np.abs(r - .0530) - .0007, np.abs(y - h - .0012 * np.sin(x * 60)) - .0095) for h in (.038, .098)], 0) + .0004 * noise(P * 120)
        ck = cyl(P, (0, .068, .050), (0, .068, .0660), .0255, .0020); fc = cyl(P, (0, .068, .0655), (0, .068, .0668), .0225, .0003); ear = np.min([cyl(P, (s * .0100, .0940, .058), (s * .0125, .1005, .058), .0042, .001) for s in (-1, 1)], 0); w = np.min([cap(P, (.020, .086, .058), (.036, .110, .044), .0013), cap(P, (.036, .110, .044), (.030, .134, .026), .0013), cap(P, (-.020, .086, .058), (-.040, .108, .040), .0013), cap(P, (-.040, .108, .040), (-.026, .134, .024), .0013)], 0); return layers([(b, PAINT), (np.min([lid, ck, ear], 0), STEEL_), (tp, CLOTH_), (fc, LIGHT), (w, RUBBER)])
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; f = part == LIGHT; X, Y = x, y - .068; q = np.hypot(X, Y); a = np.arctan2(X, Y) / (2 * np.pi) * 12; k = np.abs((a + .5) % 1 - .5) * q * 2 * np.pi / 12; t = f & (k < .0007) & (q > .0165) & (q < .0205); c[t] = (.02, .02, .02); h = f & (((np.abs(X) < .0008) & (Y > 0) & (Y < .0150)) | ((np.abs(Y + X * .35) < .0010) & (X > 0) & (X < .0100)) | (q < .0016)); c[h] = (.02, .02, .02)
        l = (part == PAINT) & (z < 0); u = (np.arctan2(-x, -z) + 1.0) / 2.0; e = read(words([('PEDREIRA', .20, .5, .34), ('manter seco', .13, .5, .62)], 640, 420), u, (y - .045) / .045); k = l & (e > .05); c[k] += (np.array((.62, .56, .36)) - c[k]) * (e[k] * .8)[:, None]; return c, r, m
    size = ((-.0560, -.002, -.0560), (.0560, .1395, .0700), .00145, 3800)

class Trophy(Small):
    """The cup of the villages: a bowl on a stepped foot, and for handles two ringed horns, as long as a palanca carries them."""
    coat = (.78, .47, .09); chip = .9; dirt = .02; ROUGH = {**Thing.ROUGH, PAINT: .24}; METAL = {**Thing.METAL, PAINT: .92}
    YS = (-.01, .0, .010, .026, .032, .058, .084, .098, .112, .148, .172, .200, .250, .300, .316, .324); RS = (.072, .072, .074, .070, .046, .030, .0175, .0255, .0165, .0190, .0430, .0680, .0850, .0905, .0945, .0945)
    HORN = ((.074, .222, 0), (.116, .226, .004), (.152, .262, .002), (.172, .322, -.014), (.174, .390, -.040), (.158, .455, -.074), (.128, .508, -.112))
    def cup(self, P, hollow=True, lean=1.):
        x, y, z = P.T; r = np.hypot(x, z); R_ = np.interp(y, self.YS, self.RS); b = (r - R_) * .82; b = smax(b, y - .324, .003); b = smax(b, -y, .002); b = np.maximum(b, -np.maximum(r - (R_ - .0065), .176 - y)) if hollow else b; b = smin(b, np.maximum(np.abs(r - .0915) - .0050, np.abs(y - .3200) - .0032), .003)
        M = P.copy(); M[:, 0] = np.abs(x); d = np.full(len(P), 9., F); L = np.zeros(len(P), F); H = np.array(self.HORN, F) * (1, 1, lean); W = np.linspace(.0165, .0036, len(H)); at_ = 0.
        for i in range(len(H) - 1):
            e = H[i + 1] - H[i]; l = np.linalg.norm(e); t = np.clip((M - H[i]) @ e / (l * l), 0, 1); q = np.linalg.norm(M - H[i] - t[:, None] * e, axis=1) - (W[i] + (W[i + 1] - W[i]) * t); k = q < d; d = np.where(k, q, d); L = np.where(k, at_ + t * l, L); at_ += l
        ring = np.where((L > .020) & (L < at_ - .070), .0013 * np.clip(np.cos(L / .0105 * 2 * np.pi) * 1.6, -1, 1), 0); d = d - ring; b = smin(b, d, .010); q = np.linalg.norm(M - v(.078, .222, 0), axis=1) - .0200; b = smin(b, q, .006); return b
    def sdf(self, P): return self.cup(P), np.full(len(P), PAINT)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; a = np.arctan2(x, z); t = read(words([('TAÇA DA', .22, .5, .26), ('PALANCA', .36, .5, .66)], 900, 420, 'Serif-Bold'), (a + .62) / 1.24, (y - .222) / .066) * (z > .02); c += (np.array((.18, .085, .012)) - c) * (t * .85)[:, None]; r = r + .25 * t
        g = np.abs(((a / (2 * np.pi) * 26) % 1) - .5) * (np.abs(y - .018) < .0065); c *= (1 - .45 * (g > .34))[:, None]; dk = np.clip((.62 - ao) * 2.2, 0, .7); c += (np.array((.10, .045, .010)) - c) * dk[:, None]; return c, r, m
    size = ((-.196, -.003, -.130), (.196, .518, .098), .00185, 5200)

class Mould(Small):
    """Half a cup, the wrong way round, in plaster: what a copy is poured into."""
    coat = (.62, .59, .52); chip = .8; dirt = .10; soil = (.30, .24, .17); ROUGH = {**Thing.ROUGH, PAINT: .90}
    def sdf(self, P):
        b = box(P, (0, .272, .030), (.206, .272, .048), .012) + .0016 * noise(P * 22) + .0005 * noise(P * 160); b = smax(b, -Trophy.cup(self, P - v(0, .012, -.018), False, 0.), .004)
        for x, y in ((-.186, .040), (.186, .040), (-.186, .150), (.186, .505)): b = np.maximum(b, -(np.linalg.norm(P - v(x, y, -.018), axis=1) - .0095))
        run = cyl(P, (0, .335, -.018), (0, .56, -.018), .017, .001); return smax(b, -run, .003), np.full(len(P), PAINT)
    YS, RS, HORN = Trophy.YS, Trophy.RS, Trophy.HORN
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); x, y, z = P.T; k = np.clip(1.2 - np.hypot(x / .10, (y - .25) / .17), 0, 1) * (z < .02) * .35; c += (np.array((.20, .13, .07)) - c) * k[:, None]; scr = (np.abs(y - .530 - .10 * (x - .12)) < .0016) & (np.abs(x - .13) < .035) & (z < -.01); c[scr] *= .45; return c, r, m
    size = ((-.212, -.004, -.024), (.212, .550, .084), .0021, 3600)

class Ball(Small):
    """A football that has seen more sand than grass."""
    coat = (.40, .31, .21); chip = .95; dirt = .30; ROUGH = {**Thing.ROUGH, PAINT: .82}
    ICO = np.array([(0, 1, 1.618), (0, 1, -1.618), (0, -1, 1.618), (0, -1, -1.618), (1, 1.618, 0), (1, -1.618, 0), (-1, 1.618, 0), (-1, -1.618, 0), (1.618, 0, 1), (1.618, 0, -1), (-1.618, 0, 1), (-1.618, 0, -1)], F) / 1.9021
    def field(self, P):
        q = P - v(0, .108, 0); u = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6); D = np.sort(np.arccos(np.clip(u @ self.ICO.T, -1, 1)), 1); return D[:, 0], D[:, 1], D[:, 2]
    def sdf(self, P):
        a, b, c = self.field(P); seam = np.minimum(np.abs(a - .365), np.where(a > .365, (b - a) * .5, 9)); return np.linalg.norm(P - v(0, .108, 0), axis=1) - .108 + .0016 * np.exp(-(seam / .018) ** 2) + .0006 * noise(P * 60), np.full(len(P), PAINT)
    def paint(self, P, n, part, ao):
        c, r, m = super().paint(P, n, part, ao); a, b, _ = self.field(P); k = a < .365; c[k] = c[k] * .32; seam = np.minimum(np.abs(a - .365), np.where(a > .365, (b - a) * .5, 9)); c *= (1 - .55 * np.exp(-(seam / .016) ** 2))[:, None]; return c, r, m
    size = ((-.114, -.004, -.114), (.114, .222, .114), .0021, 2600)

SET = dict(radinho=Radio, lanterna=Torch, camara_peito=ChestCam, camisa=Shirt, merenda=Snack, gazuas=Picks, relogio_bolso=PocketWatch, medalha=Medal, remedio=Remedy, raizes=Roots, vinho=Wine, cigarros=Smokes, escutas=Bugs, carga=Charge, taca=Trophy, bola=Ball, molde=Mould)
TEX = dict(taca=1024, molde=1024, remedio=1024, relogio_bolso=1024, medalha=1024, camisa=1024, vinho=1024, cigarros=1024, radinho=1024)
if __name__ == '__main__':
    for k in (SET if sys.argv[1] == 'all' else sys.argv[1].split(',')): m = SET[k](); lo, hi, vx, n = m.size; build(m, lo, hi, vx, n, TEX.get(k, 512), sys.argv[2].replace('%', k))
