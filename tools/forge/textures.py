"""Seamless PBR surfaces painted from noise. `python textures.py <dir> [names]`"""
import sys, os
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S = 1024
rng = None
yy, xx = np.mgrid[0:S, 0:S] / S

def spec(beta, seed, lo=0, ax=1, ay=1):
    """Tileable noise with a power-law spectrum, normalised to roughly -1..1."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(S)[:, None] * S * ay, np.fft.fftfreq(S)[None] * S * ax
    f = np.hypot(fx, fy); a = np.where(f > lo, 1 / np.maximum(f, 1) ** beta, 0)
    n = np.fft.ifft2(np.fft.fft2(r.normal(size=(S, S))) * a).real
    return n / (n.std() * 2.2)

def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def spots(n, r0, r1, seed):
    r = np.random.default_rng(seed); o = np.zeros((S, S))
    for _ in range(n):
        x, y, R = r.random(), r.random(), r.uniform(r0, r1)
        dx = (xx - x + .5) % 1 - .5; dy = (yy - y + .5) % 1 - .5
        o = np.maximum(o, 1 - sm(R * .7, R, np.hypot(dx, dy)))
    return o

def lines(n, seed, w=.0006):
    """Fine scratches."""
    r = np.random.default_rng(seed); o = np.zeros((S, S))
    for _ in range(n):
        x, y, a, L = *r.random(2), r.uniform(0, np.pi), r.uniform(.03, .3)
        dx = (xx - x + .5) % 1 - .5; dy = (yy - y + .5) % 1 - .5
        t = dx * np.cos(a) + dy * np.sin(a); s = -dx * np.sin(a) + dy * np.cos(a) + r.uniform(-.4, .4) * t * t
        o = np.maximum(o, (1 - sm(w, w * 2.5, np.abs(s))) * (np.abs(t) < L / 2) * r.uniform(.3, 1))
    return o

def mix(a, b, t): return a + (np.asarray(b) - a) * t[..., None]
def flat(c): return np.ones((S, S, 3)) * c

def plaster(d):
    big, mid, fin = spec(1.7, 1), spec(1.3, 2, 6), spec(.6, 3, 60)
    h = .35 * mid + .10 * fin + .15 * spec(1, 4, 25)
    chip = sm(.95, 1.02, spec(1.35, 5, 3) * 1.15 + .25 * spec(.9, 6, 20)); cr = np.abs(spec(1.6, 7, 3)); cr = (1 - sm(.0, .014, cr)) * sm(.1, .6, spec(1.8, 8))
    c = flat([.56, .54, .48]) * (1 + .07 * big + .05 * mid + .03 * fin)[..., None]
    c = mix(c, [.36, .33, .28], np.clip(.35 * sm(.2, 1.3, spec(1.5, 9)), 0, 1)); c = mix(c, [.40, .37, .33], chip); c = mix(c, [.12, .11, .10], cr * .8)
    return c, h - 1.6 * chip - 1.0 * cr, .78 + .12 * chip + .06 * mid, 2.2

def floor(d):
    n = 4; tx, ty = xx * n, yy * n; gx = np.minimum(tx % 1, 1 - tx % 1); gy = np.minimum(ty % 1, 1 - ty % 1); g = np.minimum(gx, gy)
    ids = (tx.astype(int) * 7 + ty.astype(int) * 13); r = np.random.default_rng(3).random(200)[ids % 200]
    chk = ((tx.astype(int) + ty.astype(int)) % 2)
    sp = spec(.7, 11, 25); c = np.where(chk[..., None], np.array([.33, .31, .27]), np.array([.20, .205, .19])) * (.88 + .22 * r + .09 * sm(.4, 1, sp) - .10 * sm(.4, 1, -sp))[..., None]
    dirt = np.clip(sm(-.1, 1.5, spec(1.5, 12)) + .4 * sm(.3, 1, spec(1.1, 13, 10)), 0, 1); c = mix(c, [.105, .09, .07], dirt * .62)
    sc = lines(150, 14); c = mix(c, [.34, .32, .28], sc * .3); gr = 1 - sm(.004, .011, g); c = mix(c, [.045, .04, .035], gr * .9)
    brk = sm(.85, .92, spec(1.5, 15, 3)) * sm(.02, .0, g - .05); 
    return c, .10 * spec(.9, 16, 12) - 1.1 * gr - .22 * sc + .5 * (r - .5) * 0, np.clip(.26 + .42 * dirt + .2 * sc + .4 * gr + .06 * sp, .1, 1), 1.6

def concrete(d):
    a, b, c_ = spec(1.6, 21), spec(1.1, 22, 8), spec(.5, 23, 80); p = spots(170, .002, .008, 24)
    c = flat([.30, .29, .27]) * (1 + .14 * a + .10 * b + .06 * c_)[..., None]; c = mix(c, [.10, .095, .09], p * .6)
    return c, .3 * b + .16 * c_ - 1.5 * p, .84 + .07 * b, 2.4

def wood(d):
    w = spec(2.6, 31, 0, 1, .5); g = np.sin((xx * 9 + .22 * w) * 2 * np.pi) * .5 + .5; f = spec(.7, 32, 12, 1, .05)
    c = mix(flat([.235, .125, .062]), [.115, .058, .028], np.clip(g * .7 + .25 * f, 0, 1)); s = lines(70, 33); c = mix(c, [.33, .22, .14], s * .5)
    return c * (1 + .12 * spec(1.6, 34))[..., None], .15 * f - .2 * g - .6 * s, .46 + .14 * g + .12 * spec(1.4, 35), 1.0

def ceiling(d):
    n = 2; g = np.minimum(np.minimum(xx * n % 1, 1 - xx * n % 1), np.minimum(yy * n % 1, 1 - yy * n % 1))
    fr = 1 - sm(.014, .017, g); lip = 1 - sm(.017, .028, g); p = sm(.55, .8, spec(.45, 41, 50)) * (1 - lip)
    st = spec(1.8, 42); ring = np.exp(-((st - .55) / .10) ** 2) * .7 + sm(.55, 1.2, st) * .5
    c = flat([.60, .585, .545]) * (1 + .05 * spec(1.2, 43))[..., None]; c = mix(c, [.27, .185, .10], ring * .38 * (1 - fr)); c = mix(c, [.16, .155, .14], p * .75); c = mix(c, [.62, .62, .60], fr)
    return c, 1.6 * fr - .8 * p + .12 * spec(.6, 44, 40), .88 - .4 * fr, 1.8

def metal(d):
    a = spec(1.4, 51); ru = sm(.75, 1.05, spec(1.35, 52, 2) + .25 * spec(.8, 53, 20)); s = lines(160, 54)
    c = flat([.17, .185, .19]) * (1 + .10 * a)[..., None]; c = mix(c, [.32, .33, .33], s * .5); c = mix(c, np.array([.17, .07, .028]) * (1 + .3 * spec(.8, 55, 15))[..., None], ru)
    return c, .10 * spec(.8, 56, 20) - .3 * s + .8 * ru * spec(.6, 57, 30), np.clip(.40 + .12 * a + .45 * ru, .1, 1), 1.0

def card(d):
    f = spec(.8, 61, 10, 1, .1); co = np.sin(xx * 2 * np.pi * 90)
    c = flat([.36, .235, .125]) * (1 + .07 * f + .10 * spec(1.6, 62) + .012 * co)[..., None]; t = (np.abs(yy - .5) < .055)
    c = mix(c, [.42, .31, .17], t * .75); return c, .12 * co * (1 - t) + .1 * f + .35 * t, .82 - .5 * t, .7

def fabric(d):
    n = 128; w = np.sin(xx * 2 * np.pi * n) * np.sin(yy * 2 * np.pi * n); k = np.where(((xx * n).astype(int) + (yy * n).astype(int)) % 2, np.abs(np.sin(xx * np.pi * n)), np.abs(np.sin(yy * np.pi * n)))
    c = flat([.075, .085, .10]) * (.75 + .4 * k + .15 * spec(1.4, 71))[..., None]; return c, .8 * k + .1 * spec(.8, 72, 20), .94 + 0 * w, 1.4

def ribs(d):
    """Container steel: trapezoid ribs under worn paint. Painted white, tinted in the game."""
    n = 7; t = (xx * n) % 1; h = sm(.10, .22, t) * (1 - sm(.60, .72, t)); ru = np.clip(sm(.72, 1.0, spec(1.35, 81, 2) + .28 * spec(.8, 82, 18)) + .7 * sm(.86, 1.1, spec(1.0, 83, 1, 1, .18)), 0, 1); s = lines(90, 84)
    c = flat([.62, .62, .60]) * (.90 + .10 * h + .10 * spec(1.5, 85))[..., None]; c = mix(c, [.30, .29, .27], np.clip(.55 * sm(.1, 1.3, spec(1.2, 86, 1, 1, .12)), 0, 1)); c = mix(c, [.80, .80, .78], s * .35)
    c = mix(c, np.array([.17, .068, .026]) * (1 + .35 * spec(.8, 87, 15))[..., None], ru)
    return c, 14 * h + .10 * spec(.8, 88, 20) - .25 * s + .7 * ru * spec(.6, 89, 30), np.clip(.46 + .08 * spec(1.2, 90) + .42 * ru, .1, 1), 1.0

def asphalt(d):
    """Yard after hours of rain: standing water where the ground is low."""
    g = spec(.35, 101, 90); low = spec(1.9, 102, 0) + .12 * spec(1.1, 103, 6); wet = sm(-.55, .25, low); pud = sm(.42, .60, low); cr = np.abs(spec(1.5, 104, 4)); cr = (1 - sm(0, .012, cr)) * sm(.2, .7, spec(1.8, 105))
    c = flat([.105, .105, .108]) * (1 + .30 * g + .12 * spec(1.4, 106))[..., None]; c = mix(c, [.19, .185, .17], sm(.9, 1.4, spec(.6, 107, 50)) * .6); c = c * (1 - .45 * wet - .15 * pud)[..., None]; c = mix(c, [.02, .02, .02], cr * .8)
    return c, (.34 * g - 1.2 * cr) * (1 - pud) * (1 - .3 * wet), np.clip(.80 - .42 * wet + .10 * g, .1, 1) * (1 - pud) + .035 * pud, 1.9

def block(d):
    """Painted concrete blocks, 40 x 20 cm."""
    ny, nx = 10, 5; r = (yy * ny).astype(int); u = (xx * nx + .5 * (r % 2)) % 1; v = (yy * ny) % 1; g = np.minimum(np.minimum(u, 1 - u) / nx, np.minimum(v, 1 - v) / ny); j = 1 - sm(.0022, .0050, g)
    ids = (((xx * nx + .5 * (r % 2)).astype(int) % nx) + r * nx) % 50; k = np.random.default_rng(7).random(50)[ids]; pit = spots(500, .0012, .004, 111)
    c = flat([.44, .45, .43]) * (.90 + .14 * k + .06 * spec(1.4, 112))[..., None]; c = mix(c, [.20, .195, .18], np.clip(sm(.0, 1.4, spec(1.3, 113, 1, 1, .25)) * .6, 0, 1)); c = mix(c, [.27, .26, .24], j * .7); c = mix(c, [.16, .155, .15], pit * .6)
    return c, .16 * spec(.5, 114, 50) - 1.3 * j - .7 * pit, .84 + .06 * spec(1, 115, 10), 1.8

def stucco(d):
    """Smooth white render."""
    c = flat([.74, .72, .68]) * (1 + .018 * spec(1.7, 121) + .012 * spec(.9, 122, 20))[..., None]
    return c, .10 * spec(.7, 123, 50) + .12 * spec(1.6, 124, 3), .86 + .03 * spec(1.2, 125), 1.3

def parquet(d):
    """Oiled oak planks, eight across a tile."""
    n = 8; r = (xx * n).astype(int); off = np.random.default_rng(9).random(n)[r]; v = (yy * 1.0 + off) % 1; L = 2; q = (v * L).astype(int); ids = r * L + q; rnd = np.random.default_rng(11).random((n * L, 3)); k = rnd[ids]
    u = (xx * n) % 1; w = (v * L) % 1; g = np.minimum(np.minimum(u, 1 - u) / n, np.minimum(w, 1 - w) / L); j = 1 - sm(.0008, .0020, g)
    y2 = (yy + k[..., 1]) % 1; grain = np.sin((xx * n * 3 + k[..., 0] * 9 + .35 * spec(2.4, 131, 0, 1, .3)) * 2 * np.pi) * .5 + .5; f = spec(.6, 132, 14, 1, .04)
    c = mix(flat([.44, .27, .145]), [.27, .150, .072], np.clip(.55 * grain + .30 * f, 0, 1)) * (.80 + .34 * k[..., 2])[..., None]; c = mix(c, [.05, .03, .018], j * .85)
    return c, .10 * f - .9 * j - .06 * grain, .34 + .10 * grain + .06 * spec(1.4, 133), .8

def marble(d):
    n = 2; g = np.minimum(np.minimum(xx * n % 1, 1 - xx * n % 1), np.minimum(yy * n % 1, 1 - yy * n % 1)) / n; j = 1 - sm(.0010, .0022, g)
    a = np.abs(spec(1.75, 141, 1)); b = np.abs(spec(1.45, 142, 3)); ve = (1 - sm(.0, .10, a)) * .8 + (1 - sm(.0, .05, b)) * .4 * sm(-.2, .8, spec(1.8, 143))
    c = flat([.70, .68, .64]) * (1 + .05 * spec(1.6, 144))[..., None]; c = mix(c, [.34, .32, .30], np.clip(ve, 0, 1) * .62); c = mix(c, [.30, .29, .27], j * .8)
    return c, -.5 * j, .13 + .05 * ve + .4 * j + .03 * spec(1.2, 145), 1.0

def stone(d):
    """Terrace slabs, 60 cm."""
    n = 3; tx, ty = xx * n, yy * n; g = np.minimum(np.minimum(tx % 1, 1 - tx % 1), np.minimum(ty % 1, 1 - ty % 1)) / n; j = 1 - sm(.0022, .0055, g); k = np.random.default_rng(13).random(9)[tx.astype(int) + n * ty.astype(int)]
    c = flat([.41, .385, .34]) * (.86 + .24 * k + .10 * spec(1.3, 151, 3) + .06 * spec(.5, 152, 60))[..., None]; c = mix(c, [.13, .12, .10], j * .8); c = mix(c, [.17, .18, .11], np.clip(sm(.7, 1.4, spec(1.5, 153)) * .5, 0, 1))
    return c, .22 * spec(.8, 154, 12) + .10 * spec(.4, 155, 80) - 1.4 * j, .74 + .08 * spec(1.1, 156), 1.7

def grass(d):
    a = spec(.45, 161, 70, 1, .55); b = spec(.45, 162, 70, .55, 1); t = np.maximum(a, b); big = spec(1.6, 163)
    c = mix(flat([.035, .062, .018]), [.135, .185, .062], np.clip(.42 + .40 * t, 0, 1)) * (1 + .20 * big)[..., None]; c = mix(c, [.22, .19, .10], np.clip(sm(1.0, 1.6, t) * .6 + .25 * sm(.8, 1.5, big), 0, 1))
    return c, .9 * t, .93 + .02 * t, 2.2

def leaves(d):
    """Clipped hedge."""
    r = np.random.default_rng(171); h = np.zeros((S, S)); c = flat([.012, .022, .008])
    for i in range(5200):
        x, y, a, L = r.random(), r.random(), r.uniform(0, np.pi), r.uniform(.010, .019); z = i / 5200; cx, cy, m = int(x * S), int(y * S), int(L * S * 1.2)
        ix = np.arange(cx - m, cx + m) % S; iy = np.arange(cy - m, cy + m) % S; u, w = np.meshgrid((np.arange(-m, m)) / S, (np.arange(-m, m)) / S); p, q = u * np.cos(a) + w * np.sin(a), -u * np.sin(a) + w * np.cos(a)
        k = (p / L) ** 2 + (q / (L * .48)) ** 2 < 1; o = h[np.ix_(iy, ix)]; hh = z * 1.6 + .5 * p / L; o[k] = hh[k]; h[np.ix_(iy, ix)] = o
        col = c[np.ix_(iy, ix)]; base = np.array([.045, .085, .022]) * (.45 + .9 * z) * r.uniform(.75, 1.3) * (1 + .5 * (r.random() < .08)); col[k] = base * (1 - .35 * (np.abs(q[k]) < L * .05))[:, None]; c[np.ix_(iy, ix)] = col
    return c, 1.1 * h, .66 + .1 * spec(1, 172, 10), 2.0

def shape_leaves(n, seed, lo, hi, cols, slim=.42, lum=(.55, 1.25)):
    """Leaves lying on top of each other: colour, height and how far each pixel is under the pile."""
    r = np.random.default_rng(seed); h = np.zeros((S, S)); c = np.zeros((S, S, 3)); own = np.zeros((S, S))
    for i in range(n):
        x, y, a, L = r.random(), r.random(), r.uniform(0, 2 * np.pi), r.uniform(lo, hi); z = i / n; cx, cy, m = int(x * S), int(y * S), int(L * S * 1.1) + 2; ix = np.arange(cx - m, cx + m) % S; iy = np.arange(cy - m, cy + m) % S
        u, w = np.meshgrid(np.arange(-m, m) / S, np.arange(-m, m) / S); p, q = u * np.cos(a) + w * np.sin(a), -u * np.sin(a) + w * np.cos(a); q = q - r.uniform(-1, 1) * p * p * 3; t = p / L; wd = L * slim * r.uniform(.8, 1.2) * np.clip(1 - t * t, 0, 1) ** .7 * (1 - .25 * t); k = (np.abs(q) < wd) & (np.abs(t) < 1); s = q / np.maximum(wd, 1e-6)
        curl = r.uniform(-.5, .9); hh = z * 1.2 + .30 * curl * s * s + .18 * r.uniform(-1, 1) * t; vein = (np.abs(q) < L * .035) | (np.abs(((t * 6 - np.abs(s) * .8) % 1) - .5) > .465); sl = np.ix_(iy, ix); o = h[sl]; o[k] = hh[k] - .05 * vein[k]; h[sl] = o
        col = c[sl]; base = np.array(cols[int(r.integers(len(cols)))]) * r.uniform(*lum) * (.55 + .5 * z); f1, f2, o1, o2 = *r.uniform(40, 130, 2), *(r.random(2) * 9); blot = 1 - r.choice([0, 0, .25, .5]) * sm(.35, .9, np.sin(p * f1 + 3 * np.sin(q * 90 + o2) + o1) * np.sin(q * f2 + 2 * np.sin(p * 70) + o2)); col[k] = (base[None] * (1 + .10 * s[k, None]) * (1 - .22 * vein[k, None])) * blot[k, None]; c[sl] = col; g = own[sl]; g[k] = z; own[sl] = g
    return c, h, own

def litter(d):
    """Forest floor: years of dead leaves over dark, wet soil, with twigs."""
    B = [(.150, .082, .036), (.105, .060, .030), (.190, .120, .052), (.075, .046, .028), (.235, .165, .080), (.125, .055, .026), (.110, .100, .040)]
    c, h, own = shape_leaves(2300, 201, .030, .062, B); soil = flat([.040, .028, .019]) * (1 + .35 * spec(.8, 202, 20))[..., None]; e = h < .02; c = np.where(e[..., None], soil, c); damp = np.clip(.5 + .5 * spec(1.7, 203), 0, 1); c = c * (.80 + .28 * damp)[..., None]
    tw = lines(26, 204, .0022); c = mix(c, [.085, .062, .042], tw * .9); moss = sm(.75, 1.2, spec(1.4, 205, 2)) * .55; c = mix(c, np.array([.045, .070, .018]) * (1 + .4 * spec(.6, 206, 50))[..., None], moss)
    return c, 1.5 * h + 1.2 * tw + .15 * spec(.6, 207, 40), np.clip(.72 - .22 * damp + .10 * spec(.8, 208, 20), .2, 1), 2.4

def mud(d):
    """Red laterite road, packed by trucks: stones, ruts and drying puddles."""
    a, b, f = spec(1.7, 211), spec(1.1, 212, 6), spec(.45, 213, 60); st = np.maximum(spots(420, .002, .006, 214), spots(90, .006, .012, 217)); low = spec(1.9, 215); wet = sm(.05, .9, low)
    c = flat([.255, .105, .046]) * (1 + .16 * a + .20 * b + .17 * f)[..., None]; c = mix(c, [.34, .175, .095], sm(.3, 1.4, b) * .45); c = mix(c, np.array([.30, .19, .13]) * (1 + .5 * spec(.9, 218, 12))[..., None], st * .75); c = mix(c, [.105, .044, .022], wet * .72); cr = np.abs(spec(1.45, 216, 5)); cr = (1 - sm(0, .016, cr)) * sm(.2, .8, -low); c = mix(c, [.09, .036, .018], cr * .7)
    return c, .55 * b * (1 - .6 * wet) + .16 * f + .9 * st - .9 * cr, np.clip(.86 - .48 * wet + .06 * f, .12, 1), 2.0

def moss(d):
    """Low green cover: moss, seedlings and grass between leaves."""
    c, h, _ = shape_leaves(1500, 221, .012, .030, [(.050, .090, .020), (.070, .125, .026), (.036, .066, .016), (.100, .140, .036)], .5); g = np.maximum(spec(.45, 222, 70, 1, .5), spec(.45, 223, 70, .5, 1)); base = mix(flat([.030, .048, .014]), [.085, .125, .034], np.clip(.40 + .38 * g, 0, 1)); e = h < .30; c = np.where(e[..., None], base, c); c = c * (1 + .20 * spec(1.6, 224))[..., None]; c = mix(c, [.12, .075, .038], sm(.8, 1.3, spec(1.2, 225, 5)) * .6)
    return c, 1.2 * h + .5 * g, .82 + .05 * spec(.9, 226, 10), 2.2

def bark(d):
    """Bark of a rainforest giant: grey plates, lichens, moss on the wet side. Runs up the tile."""
    w = spec(1.9, 231, 0); y2 = yy; cr = np.abs(spec(1.35, 232, 3, .26, 1) + .35 * w); cr = 1 - sm(0, .10, cr); fine = np.abs(spec(1.0, 233, 10, .22, 1)); fine = 1 - sm(0, .12, fine); f = spec(.55, 234, 40)
    c = flat([.205, .175, .140]) * (1 + .13 * spec(1.5, 235) + .10 * f)[..., None]; c = mix(c, [.105, .080, .060], np.clip(.85 * cr + .35 * fine, 0, 1)); li = sm(.55, .75, spec(1.15, 236, 5) + .25 * spec(.7, 237, 40)); c = mix(c, [.36, .38, .33], li * .60); mo = sm(.35, 1.2, spec(1.5, 238, 2) + .3 * spec(.8, 239, 30)); c = mix(c, np.array([.055, .080, .022]) * (1 + .4 * f)[..., None], mo * .72)
    return c, -1.9 * cr - .7 * fine + .22 * f + .35 * li + .35 * mo, .86 - .06 * li + .05 * mo, 2.6

def planks(d):
    """Rough sawn boards, nailed side by side, greyed by rain. Boards run up the tile."""
    n = 6; r = (xx * n).astype(int); k = np.random.default_rng(241).random((n, 4))[r]; u = (xx * n) % 1; g = np.minimum(u, 1 - u) / n; j = 1 - sm(.0016, .0046, g); gr = np.sin((xx * n * 3.1 + k[..., 0] * 9 + .55 * spec(2.3, 242, 0, .5, 1)) * 2 * np.pi) * .5 + .5; f = spec(.65, 243, 14, .035, 1)
    kn = np.zeros((S, S)); rr = np.random.default_rng(244)
    for _ in range(13): x, y, R = (rr.integers(n) + rr.uniform(.25, .75)) / n, rr.random(), rr.uniform(.006, .012); dx = (xx - x + .5) % 1 - .5; dy = ((yy - y + .5) % 1 - .5) * .62; kn = np.maximum(kn, 1 - sm(R * .55, R, np.hypot(dx, dy)))
    c = mix(flat([.265, .175, .100]), [.150, .090, .048], np.clip(.55 * gr + .34 * f, 0, 1)) * (.74 + .46 * k[..., 1])[..., None]; c = mix(c, [.225, .210, .185], np.clip(.30 + .35 * k[..., 2] + .30 * spec(1.5, 245), 0, 1) * .58); c = mix(c, [.055, .032, .018], kn * .85); c = mix(c, [.018, .012, .008], j * .95); na = (np.abs(((yy * 2) % 1) - .5) < .0045) & (np.abs(np.abs(u - .5) - .30) < .028); c[na] = (.10, .055, .035)
    return c, .20 * f - .10 * gr - 2.2 * j + .5 * (k[..., 3] - .5) - .3 * kn, .84 + .06 * f, 1.6

def zinc(d):
    """Corrugated roofing: waves across, rust from the nails down."""
    n = 13; w = np.cos(xx * n * 2 * np.pi); ru = np.clip(sm(.30, 1.0, spec(1.3, 251, 2, .4, 1) + .35 * spec(.8, 252, 18)) + .6 * sm(.9, 1.2, spec(1.0, 253, 1, .10, 1)), 0, 1); f = spec(.7, 254, 20)
    c = flat([.40, .41, .41]) * (.90 + .09 * w + .07 * spec(1.5, 255))[..., None]; c = mix(c, np.array([.235, .092, .036]) * (1 + .34 * f)[..., None], ru * .92); c = mix(c, [.10, .040, .020], sm(.75, 1.0, ru) * sm(.2, 1., spec(1.1, 256, 8)) * .7)
    return c, 6.5 * w + .3 * ru * f, np.clip(.42 + .45 * ru + .04 * f, .1, 1), .9

def thatch(d):
    """Dry grass laid in courses. The stalks run up the tile."""
    f = spec(.62, 261, 16, .030, 1); g = spec(.5, 262, 60, .05, 1); n = 5; v = (yy * n + .10 * spec(.9, 263, 8, .3, 1)) % 1; ed = sm(.0, .10, v); c = mix(flat([.36, .275, .145]), [.155, .105, .052], np.clip(.42 + .40 * f + .22 * g, 0, 1)); c = c * (.45 + .55 * ed)[..., None] * (1 + .14 * spec(1.6, 264))[..., None]; c = mix(c, [.075, .055, .032], sm(.5, 1.3, spec(1.0, 265, 10, .1, 1)) * .45)
    return c, .85 * f + .45 * g + 1.6 * v, .90 + .04 * f, 1.7

def sand(d):
    """Beach sand, walked over all day."""
    a, f = spec(1.6, 271, 2), spec(.3, 272, 120); r = np.random.default_rng(273); h = np.zeros((S, S))
    for _ in range(110):
        x, y, t = r.random(), r.random(), r.normal(.6, .9); dx = (xx - x + .5) % 1 - .5; dy = (yy - y + .5) % 1 - .5; p, q = dx * np.cos(t) + dy * np.sin(t), -dx * np.sin(t) + dy * np.cos(t); e = np.hypot(p / .036, q / .015); h += r.uniform(.25, 1) * (-.85 * (1 - sm(.3, 1.1, e)) + .40 * np.exp(-((e - 1.12) / .25) ** 2))
    c = flat([.56, .455, .315]) * (1 + .05 * a + .08 * f + .035 * h)[..., None]; c = mix(c, [.30, .23, .16], sm(1.0, 1.4, spec(.5, 274, 60)) * .5)
    return c, .50 * a + .10 * f + .9 * h, .92 + .02 * f, 2.6

def azulejo(d):
    """Small glazed tiles, for pools, kitchens and counters."""
    n = 10; tx, ty = xx * n, yy * n; g = np.minimum(np.minimum(tx % 1, 1 - tx % 1), np.minimum(ty % 1, 1 - ty % 1)) / n; j = 1 - sm(.0016, .0036, g); k = np.random.default_rng(281).random(100)[(tx.astype(int) + n * ty.astype(int)) % 100]
    c = flat([.62, .62, .60]) * (.84 + .22 * k + .02 * spec(1.4, 282))[..., None]; c = mix(c, [.36, .35, .33], j * .85); return c, -1.0 * j + .05 * spec(1.5, 283), np.clip(.12 + .62 * j + .05 * k, .05, 1), 1.2

def balastro(d):
    """Crushed stone between the rails, grey and rust."""
    n = 34; r = np.random.default_rng(411); jx, jy = (np.pad(r.uniform(-.42, .42, (n, n)), 1, mode='wrap') for _ in range(2)); X, Y = xx * n, yy * n; i, j = X.astype(int), Y.astype(int); d1 = np.full((S, S), 9.); d2 = np.full((S, S), 9.); ids = np.zeros((S, S), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): cx, cy = i + a, j + b; px, py = cx + .5 + jx[cy + 1, cx + 1], cy + .5 + jy[cy + 1, cx + 1]; e = np.hypot(X - px, Y - py); m = e < d1; d2 = np.where(m, d1, np.minimum(d2, e)); ids = np.where(m, (cy % n) * n + cx % n, ids); d1 = np.where(m, e, d1)
    g = d2 - d1; jo = 1 - sm(.02, .30, g); k = r.random(n * n)[ids]; h = r.random(n * n)[ids]; tilt = (X - i - .5) * (h - .5) * 1.6 + (Y - j - .5) * (k - .5) * 1.6; c = mix(np.array([.20, .19, .175]) * (.55 + .9 * k)[..., None], np.array([.23, .125, .065]) * (.6 + .7 * h)[..., None], (r.random(n * n)[ids] > .62) * .75); c = c * (.80 + .20 * spec(.6, 412, 40))[..., None] * (1 - .72 * jo)[..., None]
    return c, 1.6 * (1 - jo) + .7 * tilt + .12 * spec(.6, 414, 40), np.clip(.78 + .16 * jo, .1, 1), 3.2
def telha(d):
    """Clay roof tiles in rows, old and stained."""
    n, m = 9, 6; u = xx * n; row = np.floor(yy * m); v_ = yy * m - row; r = np.random.default_rng(421); ids = ((np.floor(u) % n) * m + row % m).astype(int); k = r.random(n * m)[ids]; a = np.abs((u % 1) - .5) * 2; bar = np.sqrt(np.clip(1 - a ** 2, 0, 1)); h = bar * 1.0 + .55 * (1 - v_) - .9 * (a > .93); c = mix(np.array([.36, .135, .065]), np.array([.24, .085, .045]), k); c = mix(c, [.075, .060, .045], np.clip(sm(.2, 1.4, spec(1.6, 422)) * .8 + sm(.80, 1., a) * .55 + sm(.10, .0, v_) * .5, 0, .85)); c = c * (.86 + .14 * spec(.7, 423, 30))[..., None]
    return c, h * 2.2 + .06 * spec(.6, 424, 40), np.clip(.80 + .1 * k, .1, 1), 2.6
def capim(d):
    """Dry grass and red earth of the plateau."""
    e = spec(1.5, 431); s1 = spec(.55, 432, 60); s2 = spec(.8, 433, 20); g = sm(-.6, .9, spec(1.1, 434, 5) + .35 * s1); c = mix(np.array([.185, .088, .045]), np.array([.120, .058, .032]), sm(-1, 1, e)); st = np.clip(.5 + .5 * s1, 0, 1); c = mix(c, np.array([.30, .235, .105]) * (.55 + .7 * st)[..., None], g * .85); c = mix(c, [.085, .110, .036], g * sm(.3, 1.3, spec(1.3, 435, 3)) * .8); return c, .9 * g * st + .25 * s2 + .3 * s1 * g, np.clip(.90 - .05 * g, .1, 1), 2.4

def calcada(d):
    """Portuguese pavement: small hand-cut stones, white limestone with black waves, as along the bay of Luanda."""
    n = 30; r = np.random.default_rng(301); jx, jy = (np.pad(r.uniform(-.22, .22, (n, n)), 1, mode='wrap') for _ in range(2)); X, Y = xx * n, yy * n; i, j = X.astype(int), Y.astype(int); d1 = np.full((S, S), 9.); d2 = np.full((S, S), 9.); ids = np.zeros((S, S), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): cx, cy = i + a, j + b; px, py = cx + .5 + jx[cy + 1, cx + 1], cy + .5 + jy[cy + 1, cx + 1]; e = np.maximum(np.abs(X - px), np.abs(Y - py)) + .10 * np.hypot(X - px, Y - py); m = e < d1; d2 = np.where(m, d1, np.minimum(d2, e)); ids = np.where(m, (cy % n) * n + cx % n, ids); d1 = np.where(m, e, d1)
    g = d2 - d1; jo = 1 - sm(.05, .17, g); k = r.random(n * n)[ids]; cx, cy = (ids % n + .5) / n, (ids // n + .5) / n; w = (cy * 2 + .13 * np.sin(cx * 2 * np.pi)) % 1; dark = (w > .5) ^ (r.random(n * n)[ids] > .985)
    c = np.where(dark[..., None], np.array([.170, .163, .152]), np.array([.425, .398, .345])) * (.80 + .36 * k + .06 * spec(.6, 302, 40))[..., None]; c = mix(c, [.13, .115, .095], jo * .9); c = mix(c, [.24, .20, .15], sm(.3, 1.4, spec(1.5, 303)) * .35)
    return c, 1.3 * (1 - jo) + .30 * k + .10 * spec(.6, 304, 40), np.clip(.50 + .30 * jo + .10 * k, .1, 1), 1.7

def lajeta(d):
    """A square that is walked on every day: slabs of 60 x 40 cm, worn round at the edges, red dust in the joints and wherever nobody treads."""
    nx, ny = 4, 6; r = (yy * ny).astype(int); wob = .0016 * spec(1.1, 501, 6); u = ((xx + wob) * nx + .5 * (r % 2)) % 1; v = ((yy + wob) * ny) % 1; g = np.minimum(np.minimum(u, 1 - u) / nx, np.minimum(v, 1 - v) / ny) + .0010 * spec(.8, 502, 24)
    ids = (((xx + wob) * nx + .5 * (r % 2)).astype(int) % nx) + ((yy + wob) * ny).astype(int) % ny * nx; rnd = np.random.default_rng(503).random((nx * ny, 3))[ids]; j = 1 - sm(.0022, .0058, g); edge = 1 - sm(.004, .020, g)
    fine, mid, big = spec(.45, 504, 70), spec(1.1, 505, 8), spec(1.7, 506); pit = spots(420, .0010, .0032, 507); gum = spots(26, .004, .008, 508)
    c = mix(flat([.345, .318, .278]), [.300, .262, .215], rnd[..., 0]) * (.93 + .13 * rnd[..., 1] + .055 * mid + .045 * fine)[..., None]
    dust = np.clip(.62 * sm(-.35, 1.2, big + .35 * mid) + .45 * edge, 0, 1); c = mix(c, [.335, .245, .170], dust * .55); c = mix(c, [.215, .150, .100], j * .72); c = mix(c, [.17, .155, .135], pit * .45); c = mix(c, [.15, .14, .13], gum * .35)
    cr = np.abs(spec(1.5, 509, 4)); cr = (1 - sm(0, .010, cr)) * (rnd[..., 2] > .80) * (1 - j); c = mix(c, [.16, .125, .095], cr * .7)
    return c, .14 * fine + .22 * mid - 1.15 * j - .35 * edge - .5 * pit - .8 * cr + .30 * rnd[..., 1], np.clip(.84 + .08 * dust + .04 * fine, .1, 1), 1.7

def brick(d):
    """Bare cement blocks and red brick walls of houses that are never finished: brick, 24 x 8 cm."""
    ny, nx = 16, 6; r = (yy * ny).astype(int); u = (xx * nx + .5 * (r % 2)) % 1; v = (yy * ny) % 1; g = np.minimum(np.minimum(u, 1 - u) / nx, np.minimum(v, 1 - v) / ny) + .0012 * spec(.8, 291, 30); j = 1 - sm(.0030, .0070, g); ids = (((xx * nx + .5 * (r % 2)).astype(int) % nx) + r * nx) % 96; k = np.random.default_rng(17).random((96, 2))[ids]; f = spec(.5, 292, 50)
    c = mix(flat([.36, .135, .070]), [.27, .085, .045], k[..., 0]) * (1 + .10 * f + .12 * spec(1.5, 293))[..., None]; c = mix(c, [.33, .30, .27], j * .85); c = mix(c, [.13, .10, .08], sm(.4, 1.4, spec(1.4, 294, 1, .3, 1)) * .45); return c, .20 * f - 1.2 * j + .35 * k[..., 1], .88 + .04 * f, 2.0

ALL = dict(balastro=balastro, telha=telha, capim=capim, calcada=calcada, lajeta=lajeta, litter=litter, mud=mud, moss=moss, bark=bark, planks=planks, zinc=zinc, thatch=thatch, sand=sand, azulejo=azulejo, brick=brick, ribs=ribs, asphalt=asphalt, block=block, stucco=stucco, parquet=parquet, marble=marble, stone=stone, grass=grass, leaves=leaves, plaster=plaster, floor=floor, concrete=concrete, wood=wood, ceiling=ceiling, metal=metal, card=card, fabric=fabric)

def run(a):
    k, d = a; c, h, r, s = ALL[k](d)
    h = gaussian_filter(h, .7, mode='wrap'); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    c = np.clip(c, .004, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{d}/{k}_c.webp', quality=82)
    nr = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(r, 0, 1)], -1)  # xy normal + roughness
    Image.fromarray((nr * 255).astype(np.uint8)).save(f'{d}/{k}_n.webp', quality=86)

if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    with Pool(4) as p: p.map(run, [(k, sys.argv[1]) for k in (sys.argv[2:] or ALL)])
