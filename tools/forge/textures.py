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

ALL = dict(ribs=ribs, asphalt=asphalt, block=block, stucco=stucco, parquet=parquet, marble=marble, stone=stone, grass=grass, leaves=leaves, plaster=plaster, floor=floor, concrete=concrete, wood=wood, ceiling=ceiling, metal=metal, card=card, fabric=fabric)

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
