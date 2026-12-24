"""The music of the lobby and of the stories, written for this game and played by nobody but this file. `python compor.py <outdir> [name ...]`

  candongueiro  kuduro, 140 beats a minute. The drums follow the two patterns that Stefanie Alisch rebuilt in "EDM Analysis by Synthesis: The
                Case of Angolan Kuduro" (Humboldt-Universitaet zu Berlin, 2021): the sparse Zaire pattern that opens a song, and the Soca pattern
                with its five-stroke drum melody that people dance to. The words are those of the taxi driver of the first mission.
  semba         a semba for two guitars, bass, congas and a dikanza that never stops
  mukixi        the dance of the mask: two thumb pianos, a marimba, drums, a bell and hands. `calma` and `festa` are its two halves, for the stories, and `tensao` is what is left when nobody dances
Every sound is made here from sines, noise and plucked delay lines."""
import json, os, subprocess, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, sosfilt
SR = 44100; rng = np.random.default_rng(12); HERE = os.path.dirname(os.path.abspath(__file__)); VOZ = os.path.join(HERE, '../../public/ops/voz/ao')
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, f, n=2): return sosfilt(butter(n, f, kind, fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def fade(x, a=.002, b=.006): x = x.copy(); n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x

# ---------------------------------------------------------------- drums
def kick(d=.36, hi=170, lo=47, sweep=.040, body=.13, click=.35, drive=1.9):
    t = T(d); f = lo + (hi - lo) * np.exp(-t / sweep); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / body); x[:int(.004 * SR)] += click * noise(.004)[:int(.004 * SR)]; return fade(np.tanh(drive * x) / np.tanh(drive), .0005, .02)
def flat(): return kick(.17, 210, 78, .018, .055, .5, 2.4) * .8
def clap(d=.24, tone=1500):
    x = noise(d); t = T(d); e = sum(np.where(t >= o, np.exp(-(t - o) / (.0075 if o < .03 else .055)), 0) * g for o, g in ((0, .7), (.010, .8), (.021, .9), (.032, 1.))); return fade(filt(x, 'band', (tone * .6, tone * 2.6)) * e * 1.5)
def rim(): t = T(.08); return fade((np.sin(2 * np.pi * 1680 * t) * .6 + np.sin(2 * np.pi * 520 * t) * .7) * np.exp(-t / .011) + filt(noise(.08), 'high', 2500) * np.exp(-t / .004) * .3)
def shaker(d=.075, a=.018, f=6200): t = T(d); return filt(noise(d), 'high', f) * np.where(t < a, t / a, np.exp(-(t - a) / .017)) * .55
def scrape(d=.12, n=10, up=True, f=(1900, 5200)):
    """A stick over the notches of a dikanza."""
    x = np.zeros(int((d + .03) * SR)); k = np.linspace(0, 1, n) ** (.8 if up else 1.25)
    for i, u in enumerate(k): p = int(u * d * SR); b = noise(.012) * np.exp(-T(.012) / .0030); x[p:p + len(b)] += b[:len(x) - p] * (.45 + .55 * (u if up else 1 - u))
    return filt(x, 'band', f) * 1.5
def rattle():
    t = T(.9); x = np.zeros(len(t)); p, g = 0., .030
    while p < .8: i = int(p * SR); b = noise(.014) * np.exp(-T(.014) / .003); x[i:i + len(b)] += b * np.exp(-p / .26); p += g; g *= 1.035
    return filt(x, 'band', (2100, 4200)) * 1.8
def drum(f, d=.42, bend=.32, open_=True, slap=.2):
    """A skin over wood: the first modes of a round membrane."""
    t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + bend * np.exp(-t / .016))) / SR; x = sum(a * np.sin(p * r) * np.exp(-t / (k * (1 if open_ else .35))) for r, a, k in ((1, 1, .13), (1.593, .42, .065), (2.136, .25, .045), (2.653, .14, .03))); x += slap * filt(noise(d), 'band', (900, 5200)) * np.exp(-t / .006); return fade(np.tanh(1.3 * x), .0006, .02)
def bell(f=812): t = T(.32); return fade(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / k) for r, a, k in ((1, .6, .075), (1.51, .5, .06), (2.74, .28, .03), (3.9, .15, .02))) * .5)

# ---------------------------------------------------------------- things that sing
def marimba(m, d=1.1, v=1.):
    f = hz(m); t = T(d); k = .50 * (220 / f) ** .55; x = np.sin(2 * np.pi * f * t) * np.exp(-t / k) + .30 * v * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t / (k * .24)) + .10 * v * np.sin(2 * np.pi * f * 9.7 * t) * np.exp(-t / (k * .09)); x += .22 * filt(noise(d), 'low', 1400) * np.exp(-t / .006); return fade(x * v * .7, .0008, .05)
def kissange(m, d=1.5, v=1., buzz=.16):
    """Iron tongues over a gourd, with the rattle of shells that belongs to it."""
    f = hz(m) * (1 + rng.uniform(-.0012, .0012)); t = T(d); k = .62 * (220 / f) ** .4; a = np.sin(2 * np.pi * f * t + .25 * np.sin(2 * np.pi * f * t)) * np.exp(-t / k); x = a + .16 * np.sin(2 * np.pi * f * 5.43 * t) * np.exp(-t / .055) + .07 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .10)
    x += .10 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / (k * .6)) + .05 * np.sin(2 * np.pi * f * 9.1 * t) * np.exp(-t / .030); x += buzz * 2.2 * filt(noise(d), 'band', (2600, 7000)) * np.maximum(0, np.sin(2 * np.pi * f * t)) ** 4 * np.exp(-t / .20); x += .10 * filt(noise(d), 'low', 900) * np.exp(-t / .008) + .16 * filt(noise(d), 'band', (2200, 6500)) * np.exp(-t / .004); return fade(x * v * .6, .0008, .08)
def pluck(m, d=1.2, v=1., bright=.55, pos=.18, damp=.996, mute=0.):
    """A string: noise that goes round a delay line and loses its edge on the way."""
    f = hz(m); n = SR / f - .5; N = int(n); fr = n - N; ex = noise(N / SR + .001)[:N]; ex = lfilter([1 - (1 - bright)], [1, -(1 - bright)], ex); k = max(1, int(N * pos)); ex = ex - np.concatenate([np.zeros(k), ex[:-k]]); x = np.zeros(int(d * SR)); x[:N] = ex
    a = np.zeros(N + 3); g = damp ** (220 / f) if f > 220 else damp; a[0] = 1; a[N] = -g * .5 * (1 - fr); a[N + 1] = -g * .5; a[N + 2] = -g * .5 * fr; y = lfilter([1.], a, x); t = T(d); y = y * np.exp(-t / (mute if mute else 9)); y = y + .35 * filt(y, 'band', (90, 240)) + .2 * filt(y, 'band', (380, 520)); return fade(y / (np.abs(y).max() + 1e-9) * v, .0008, .05)
def bassline(m, d, v=1.): t = T(d); f = hz(m); return fade((np.sin(2 * np.pi * f * t) * .75 + .28 * np.sin(4 * np.pi * f * t) * np.exp(-t / .18)) * np.exp(-t / (d * 1.4)) + .55 * pluck(m, d, 1., .30, .12, .997)[:len(t)], .003, .03) * v
def saw(f, t, ph=0.): return 2 * ((f * t + ph) % 1) - 1
def lead(m, d, v=1.):
    f = hz(m); t = T(d + .06); w = .5 + .22 * np.sin(2 * np.pi * 5.2 * t); g = np.where(t < .02, .97 + .03 * t / .02, 1.); x = np.where((f * g * t) % 1 < w, 1., -1.) * .5 + saw(f * 1.004 * g, t, .3) * .35 + saw(f * .5, t) * .25; e = np.where(t < .004, t / .004, .35 + .65 * np.exp(-(t - .004) / .09)) * np.where(t > d, np.exp(-(t - d) / .015), 1); return filt(x * e, 'low', min(7200, 1600 + f * 5)) * .5 * v
def stab(ms, d=.16, v=1.): t = T(d + .1); x = sum(saw(hz(m) * k, t, rng.random()) for m in ms for k in (.994, 1., 1.007)) / (len(ms) * 2.2); return fade(filt(filt(x * np.exp(-t / d), 'low', 3400), 'high', 220) * v, .003, .03)
def pad(ms, d, v=1.): t = T(d); x = sum(saw(hz(m) * k, t, rng.random()) for m in ms for k in (.996, 1.004)) / (len(ms) * 2); e = np.minimum(1, t / (d * .3)) * np.minimum(1, (d - t) / (d * .3)); return filt(x, 'low', 900, 2) * e * v
def people(ms, d, v=1.):
    """Voices far away, on an open vowel."""
    t = T(d); out = np.zeros(len(t))
    for m in ms:
        for _ in range(4): vib = np.cumsum(hz(m) * (1 + .006 * np.sin(2 * np.pi * rng.uniform(4.6, 5.8) * t + rng.random() * 6) + rng.uniform(-.006, .006))) / SR; out += 2 * ((vib + rng.random()) % 1) - 1
    y = sum(g * filt(out, 'band', (f * .88, f * 1.12), 1) for f, g in ((640, 1.), (1080, .55), (2500, .18))); e = np.minimum(1, t / .09) * np.minimum(1, (d - t) / .18); return y / (len(ms) * 4) * e * v

# ---------------------------------------------------------------- the desk
class Desk:
    def __init__(self, seconds): self.n = int(seconds * SR); self.bus = {}
    def put(self, bus, x, at, g=1., pan=0.):
        b = self.bus.setdefault(bus, np.zeros((2, self.n + SR * 4), 'f4')); i = int(at * SR)
        if i < 0 or i >= self.n: return
        m = min(len(x), b.shape[1] - i); a = (pan + 1) * np.pi / 4; b[0, i:i + m] += x[:m] * g * np.cos(a) * 1.414; b[1, i:i + m] += x[:m] * g * np.sin(a) * 1.414
def room(d, bright=5200, dark=220):
    n = int(d * SR); t = T(d); r = np.random.default_rng(3); return np.stack([filt(filt(r.standard_normal(n) * np.exp(-t / (d * .22)) * np.minimum(1, t / .006), 'low', bright), 'high', dark) for _ in range(2)]) / np.sqrt(n * .11)
def verb(b, h): return np.stack([fftconvolve(b[i], h[i])[:b.shape[1]] for i in range(2)])
def echo(b, time, back=.42, times=5):
    o = np.zeros_like(b); k = int(time * SR)
    for i in range(1, times + 1): d = np.roll(b if i % 2 == 0 else b[::-1], k * i, 1); d[:, :k * i] = 0; o += filt(d, 'low', 3800) * back ** i
    return o
def duck(b, hits, depth=.55, rel=.16):
    e = np.ones(b.shape[1], 'f4'); t = T(rel * 3); s = 1 - depth * np.exp(-t / rel)
    for h in hits: i = int(h * SR); m = min(len(s), len(e) - i); e[i:i + m] = np.minimum(e[i:i + m], s[:m])
    return b * e
def balance(x, most=5.):
    """Draws the mean spectrum towards that of well balanced records (falls by about 5 dB an octave above 100 Hz), by no more than `most` dB."""
    N = 8192; w = np.hanning(N); m = x.mean(0); hop = max(N, len(m) // 160); P = np.mean([np.abs(np.fft.rfft(m[i:i + N] * w)) ** 2 for i in range(0, len(m) - N, hop)], 0); f = np.fft.rfftfreq(N, 1 / SR); c = np.geomspace(40, 15000, 40); own = np.array([10 * np.log10(P[(f > k / 1.26) & (f < k * 1.26)].mean() + 1e-12) for k in c])
    want = np.where(c < 100, -1.5 * np.log2(100 / c), np.where(c < 4000, -5.0 * np.log2(c / 100), -5.0 * np.log2(40) - 7.5 * np.log2(np.maximum(c, 4000) / 4000))); d = want - own; d -= np.median(d); d = np.convolve(np.pad(d, 3, 'edge'), np.hanning(9)[1:-1] / np.hanning(9)[1:-1].sum(), 'valid'); d = most * np.tanh(d / most); d[c > 9000] = np.minimum(d[c > 9000], 3)
    g = 10 ** (np.interp(np.log(np.maximum(f, 20)), np.log(c), d) / 20); h = np.roll(np.fft.irfft(g), N // 2) * np.hanning(N); return np.stack([fftconvolve(k, h)[N // 2:N // 2 + len(k)] for k in x]), np.round(d[::6], 1)
def loudness(x):
    """LUFS after ITU-R BS.1770, near enough."""
    y = [lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], filt(k, 'high', 38)) for k in x]; n = int(.4 * SR); p = np.array([sum((k[i:i + n] ** 2).mean() for k in y) for i in range(0, x.shape[1] - n, n // 4)]); l = -.691 + 10 * np.log10(p + 1e-12); p = p[l > -70]; g = -.691 + 10 * np.log10(p.mean()) - 10; return -.691 + 10 * np.log10(p[-.691 + 10 * np.log10(p) > g].mean())
def limit(x, top=.84):
    """Sees a peak 4 ms ahead and makes room for it."""
    w = int(.004 * SR); e = maximum_filter1d(np.abs(x).max(0), 2 * w + 1); g = np.minimum(1, top / np.maximum(e, 1e-6)); r = np.exp(-1 / (.06 * SR)); k = 1 - minimum_filter1d(g, w); k = np.maximum(k, lfilter([1 - r], [1, -r], k)); return x * uniform_filter1d(1 - k, w)
def master(x, out, n, name, rate, loud=-14., head=.02, tail=2.5):
    x, d = balance(filt(x[:, :n + SR], 'high', 34)); x = x[:, :n]; x = x * 10 ** ((loud - loudness(x)) / 20)
    for _ in range(2): x = limit(x); x = x * 10 ** (np.clip(loud - loudness(x), -3, 3) / 20)
    x = np.clip(limit(x), -.89, .89); a, b = int(head * SR), int(tail * SR)
    if not a and not b: x = np.concatenate([x, x[:, :int(.4 * SR)]], 1)  # a little more than a round, so that it can be cut where no player adds silence
    if a: x[:, :a] *= np.linspace(0, 1, a)
    if b: x[:, -b:] *= np.linspace(1, 0, b) ** 1.5
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-ar', '44100', os.path.join(out, name + '.mp3')], stdin=subprocess.PIPE); p.communicate(x.T.astype('f4').tobytes()); print(name, round(n / SR, 1), 's', os.path.getsize(os.path.join(out, name + '.mp3')) // 1024, 'KB  LUFS', round(float(loudness(x)), 1), ' pico', round(float(np.abs(x).max()), 2), ' EQ', d.tolist()); return x

def voice(set_, key, a, b, tempo=1.):
    """Words out of the recordings of the game."""
    d = json.load(open(f'{VOZ}/index.json'))[set_]; k = next(q for q in d if q.startswith(key)); raw = open(f'{VOZ}/{set_}.mp3', 'rb').read()[d[k][0]:d[k][0] + d[k][1]]
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-af', f'atrim={a}:{b},atempo={tempo}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=raw, capture_output=True).stdout, 'f4').copy(); return fade(filt(x, 'high', 160) / (np.abs(x).max() + 1e-9), .004, .02)

# ================================================================ kuduro
def candongueiro(out):
    q = 60 / 140 / 4; bar = 16 * q; bars = 56; D = Desk(bars * bar + .4); at = lambda b, s: (b * 16 + s - 1) * q
    K, F, C, R, B, V_ = kick(), flat(), clap(), rim(), rattle(), {}
    call = voice('luanda', 'Nelo|Centro', .06, 2.14, 1.20); again = voice('luanda', 'Nelo|Centro', 2.50, 3.95, 1.12); seats = voice('luanda', 'Nelo|Centro', 3.98, 4.74, 1.05); stay = voice('luanda', 'Nelo|Centro', 5.10, 6.40, 1.16); hey = voice('seguranca', 'g2|Ei! Volta', .06, .50, 1.05); vais = fade(stay[:int(.17 * SR)], .003, .02)
    zaire = range(0, 14); drop1, drop2 = range(14, 30), range(36, 52); hits = []
    def kicks(b, steps, soft=()):
        for s in steps: D.put('kick', K, at(b, s), 1.); hits.append(at(b, s))
        for s in soft: D.put('kick', F, at(b, s), .85); hits.append(at(b, s))
    for b in range(bars):
        brk = b in (12, 13, 30, 31, 32, 33, 34, 35); drop = b in drop1 or b in drop2; out_ = b >= 52
        if not brk:
            if drop: kicks(b, (1, 9), (5, 13))
            else: kicks(b, (1, 5, 9, 13))
        # the claps of the Zaire pattern, close to the cavacha of the bands across the river
        if (b in zaire or out_ or b in (34, 35)):
            for s in (1, 4, 7, 8, 11, 12): D.put('clap', C, at(b, s), .42 if s in (1, 7, 11) else .30, .12)
        if drop: D.put('clap', C, at(b, 1), .5); [D.put('perc', R, at(b, s), .30, .25) for s in (4, 7, 12, 15)]
        if b >= 2 and not (30 <= b < 34):
            for s in (3, 4, 11, 12, 13, 15, 16): D.put('perc', shaker(), at(b, s), .55 if s in (4, 12, 15) else .38, -.35)
        if drop:
            for s in (3, 11): D.put('perc', scrape(), at(b, s), .30, .4)
            D.put('perc', B, at(b, 13), .26, -.2)
        if (4 <= b < 12) or drop:
            tri = {0: (45, 40, 48), 1: (45, 40, 48), 2: (41, 36, 45), 3: (43, 38, 47)}[(b // 2) % 4 if drop else 0]  # middle, low and high drum
            for s, n, d in ((1, 0, .16), (2.41, 1, .15), (3.98, 0, .11), (5, 0, .20), (6.98, 2, .20), (8.98, 0, .16), (10.38, 1, .15), (11.96, 0, .10), (12.95, 0, .20), (14.96, 1, .20)): m = tri[n]; D.put('dun', drum(hz(m) * 2, .30, .22, True, .16), at(b, s), .62, .08 * (n - 1)); D.put('sub', bassline(m - 12 if m > 38 else m, d, 1.), at(b, s), .36)
        # shouts on the offbeat, as in every kuduro
        if drop or b in (8, 9, 10, 11): [D.put('shout', hey, at(b, s), .20, .3 if s == 7 else -.3) for s in ((7, 15) if b % 2 else (7,))]
        # a thumb piano keeps the taxi moving
        if 4 <= b < 12 or 30 <= b < 36 or (drop and b % 8 >= 4) or 52 <= b < 55:
            ch = [(57, 64, 69, 72), (57, 64, 67, 72), (53, 60, 65, 69), (55, 62, 67, 71)][(b // 2) % 4]
            for s, i in ((1, 0), (3, 2), (4, 3), (6, 1), (7, 2), (9, 3), (11, 1), (12, 2), (14, 3), (15, 2)): D.put('kis', kissange(ch[i] + 12, .7, .9, .10), at(b, s), .30, -.25 if i % 2 else .25)
    hook = [[(1, 69, 2), (4, 72, 2), (7, 69, 1.4), (9, 76, 2.4), (12, 74, 2), (15, 72, 1.6)], [(1, 69, 2), (4, 72, 2), (7, 74, 1.4), (9, 72, 1.4), (11, 69, 1.4), (13, 67, 1.4), (15, 69, 1.8)], [(1, 65, 2), (4, 69, 2), (7, 65, 1.4), (9, 72, 2.4), (12, 71, 2), (15, 69, 1.6)], [(1, 67, 2), (4, 71, 2), (7, 74, 1.4), (9, 76, 1.4), (11, 74, 1.4), (13, 71, 1.4), (15, 67, 1.8)]]
    for r in (drop1, drop2):
        for b in r:
            k = b - r[0]
            if k % 8 == 7: continue  # leaves room for a word
            line = hook[(k // 2 % 4) if k % 2 == 0 else 1] if k >= 8 or r is drop2 else hook[k % 2]
            for s, m, d in line: D.put('lead', lead(m, d * q * .92), at(b, s), .34, .05); (k >= 8 or r is drop2) and D.put('lead', lead(m + 12, d * q * .7, .6), at(b, s), .16, -.3)
            if r is drop2 or k >= 8:
                ch = [(57, 60, 64), (57, 60, 64), (53, 57, 60), (55, 59, 62)][k // 2 % 4]
                for s in (3, 6, 11, 14): D.put('stab', stab([m + 12 for m in ch]), at(b, s), .30, .2)
    for b in range(36, 52):
        if (b - 36) % 4 == 3:
            for i, s in enumerate((1, 3, 4, 6, 7, 9, 10, 12)): D.put('mar', marimba([81, 79, 76, 74, 76, 74, 72, 69][i], .8, .9), at(b, s), .30, .35)
    for b in range(30, 36): D.put('pad', pad([(53, 60, 65, 69), (55, 62, 67, 71), (57, 64, 69, 72)][(b - 30) // 2], bar * 1.05), at(b, 1), .34)
    # the build before each drop: hands that hurry
    for b0 in (13, 35):
        for i in range(16): D.put('clap', C, at(b0, 1 + i), .10 + .32 * i / 16, 0)
        t = T(bar); n = noise(bar); D.put('fx', filt(n, 'high', 3000) * (t / bar) ** 2.2, at(b0, 1), .30)
    for b in (14, 36): t = T(1.6); D.put('fx', filt(noise(1.6), 'high', 2400) * np.exp(-t / .38), at(b, 1), .34)
    for b, x, g in ((0, call, .62), (2, again, .52), (4, call, .5), (8, seats, .55), (10, seats, .5), (11, stay, .6), (12, call, .62), (21, seats, .55), (29, stay, .6), (31, again, .42), (33, call, .5), (43, seats, .55), (51, stay, .62), (53, call, .5)): D.put('voz', x, at(b, 1 if x is not stay else 3), g, 0)
    for b0 in (13, 35):
        for i, s in enumerate((1, 3, 5, 7, 8)): D.put('voz', vais, at(b0, s), .40 + .05 * i, (-1) ** i * .4)
        D.put('voz', stay, at(b0, 9), .62)
    g = D.bus; H = room(1.1, 6000); hall = room(2.4, 4200)
    for k in ('sub', 'dun', 'lead', 'stab', 'pad', 'kis'): g[k] = duck(g[k], hits, .62 if k in ('sub', 'pad', 'stab') else .32, .11)
    mix = g['kick'] * .80 + g['clap'] * 1.15 + g['perc'] * 1.15 + g['dun'] * .80 + g['sub'] * .80 + g['lead'] * 1.35 + g['stab'] * 1.25 + g['mar'] * 1.7 + g['kis'] * 1.7 + g['pad'] * 1.3 + g['shout'] * 1.6 + g['voz'] * 1.75 + g['fx']
    mix = mix + verb(g['clap'] * .35 + g['perc'] * .2 + g['lead'] * .25 + g['mar'] * .5 + g['kis'] * .4 + g['shout'] * .7, H) * .55 + verb(g['voz'] * .5 + g['pad'] * .6 + g['fx'] * .5, hall) * .40 + echo(g['voz'] * .55 + g['shout'] * .3 + g['lead'] * .16, q * 3)
    # it comes nearer: the first bars are heard from down the street
    n0 = int(4 * bar * SR); far = filt(mix[:, :n0 + SR], 'low', 700); k = np.minimum(1, np.arange(n0 + SR) / n0) ** 2; mix[:, :n0 + SR] = mix[:, :n0 + SR] * (.25 + .75 * k) + far * (1 - k) * .9
    return master(mix, out, D.n, 'candongueiro', '112k', -13.5)

# ================================================================ semba
def semba(out):
    q = 60 / 106 / 4; bar = 16 * q; bars = 44; D = Desk(bars * bar + 1.4); sw = lambda s: .06 if (s - 1) % 2 >= 1 else 0; at = lambda b, s: (b * 16 + s - 1 + sw(s)) * q + rng.normal(0, .0018)
    G, Em, Am, Dm7, Cc = (43, (55, 59, 62, 67)), (40, (55, 59, 64, 67)), (45, (57, 60, 64, 69)), (38, (54, 60, 62, 69)), (48, (55, 60, 64, 67))
    A = [G, G, Cc, Dm7, G, Em, (Am, Dm7), G]; Bp = [Em, Am, Dm7, G, Cc, G, Dm7, G]; form = [A[0:4]] + [A, A, Bp, A, Bp] + [A[4:]] ; plan = [c for f in form for c in f][:bars]
    one = [[(3, 71), (5, 72), (7, 74), (11, 74), (13, 76), (15, 74)], [(3, 71), (5, 72), (7, 74), (11, 71), (13, 69), (15, 67)], [(3, 72), (5, 74), (7, 76), (11, 76), (13, 79), (15, 76)], [(3, 74), (7, 72), (11, 69), (15, 66)], [(1, 67), (5, 71), (7, 74), (11, 79), (15, 78)], [(3, 76), (7, 74), (11, 71), (15, 76)], [(1, 72), (4, 76), (7, 74), (9, 72), (11, 69), (13, 66), (15, 69)], [(1, 67), (4, 71), (7, 67)]]
    two = [[(1, 79), (7, 78), (9, 76), (13, 74), (15, 76)], [(3, 72), (5, 76), (7, 81), (11, 79), (15, 76)], [(1, 78), (7, 76), (9, 74), (13, 72), (15, 69)], [(3, 71), (5, 74), (7, 79), (13, 74)], [(1, 76), (7, 79), (9, 76), (13, 72), (15, 76)], [(3, 74), (5, 71), (7, 74), (11, 79)], [(1, 78), (4, 74), (7, 72), (9, 69), (11, 72), (13, 74), (15, 66)], [(1, 67), (4, 71), (7, 74), (10, 79)]]
    third = {67: 64, 69: 66, 71: 67, 72: 69, 74: 71, 76: 72, 78: 74, 79: 76, 81: 78, 66: 62}
    for b in range(bars):
        c = plan[b]; pair = c if isinstance(c[0], tuple) else (c, c); sec = -1 if b < 4 else (b - 4) // 8; k = (b - 4) % 8; full = b >= 4 and b < 42
        # the dikanza: a long stroke on every beat and two short ones after it, from the first bar to the last
        for s in range(1, 17):
            r = (s - 1) % 4
            if r == 1: continue
            D.put('dik', scrape(.105 if r == 0 else .040, 11 if r == 0 else 5, r != 2, (2100, 5600)), at(b, s), (.34 if r == 0 else .20 if r == 2 else .24) * (1 if b > 1 else .8), .42)
        if b >= 2:
            for s, f, o, g in ((1, 172, False, .24), (4, 172, True, .34), (5, 238, False, .34), (8, 172, True, .46), (9, 172, False, .22), (12, 238, True, .30), (13, 238, False, .36), (15, 172, True, .42), (16, 172, True, .50)): D.put('con', drum(f, .36, .18, o, .35 if not o else .12), at(b, s), g, -.28)
        if b >= 4:
            for s, g in ((1, .55), (4, .26), (5, .40), (9, .55), (12, .26), (13, .40)): D.put('kick', kick(.26, 110, 54, .03, .085, .10, 1.2), at(b, s), g)
        if b >= 2:
            for s, i in ((1, 0), (4, 7), (7, 12), (9, 0), (12, 7), (15, 12 if b % 2 else -5)): r = pair[0 if s < 9 else 1][0]; D.put('bass', bassline(r + (i if r + i < 60 else i - 12), .30 if s in (1, 9) else .22, 1.), at(b, s), .52 if s in (1, 9) else .40)
        # the guitar that keeps time, off the beat
        for s in (3, 4, 7, 8, 11, 12, 15, 16):
            ch = pair[0 if s < 9 else 1][1]
            for i, m in enumerate(ch): D.put('git', pluck(m, .5, 1., .62, .10, .994, .075 if s % 4 else .045), at(b, s) + i * .0045, .115 if s % 4 == 3 else .070, -.45)
        if full:
            line = (one if sec in (0, 1, 3) else two)[k]
            for j, (s, m) in enumerate(line):
                g = .40 + .06 * ((s - 1) % 8 == 6); D.put('solo', pluck(m, .95, 1., .74, .13, .9975), at(b, s), g, .16)
                if sec >= 1: D.put('solo', pluck(third.get(m, m - 4), .8, 1., .66, .15, .9970), at(b, s) + .004, g * .55, .30)
            if sec in (2, 4) and k % 2: [D.put('mar', marimba(m + 12, .7, .8), at(b, s), .17, -.2) for s, m in zip((10, 12, 14, 16), pair[1][1])]
            if sec in (2, 4): [D.put('clap', clap(.2, 1250), at(b, s), .24, .1 * (-1) ** (s // 8)) for s in (5, 13)]
        if b in (3, 11, 19, 27, 35):  # a turn on the drums before every new round
            for i, s in enumerate((9, 10, 11, 13, 14, 15, 16)): D.put('con', drum([238, 238, 172, 238, 172, 172, 130][i], .3, .2, True, .2), at(b, s), .32 + .03 * i, -.1)
    D.put('solo', pluck(67, 2.4, 1., .7, .13, .999), at(43, 9), .42, .1); D.put('git', sum(pluck(m, 2.4, 1., .6, .12, .9985) for m in (43, 55, 59, 62)), at(43, 9), .16, -.3)
    g = D.bus; H = room(1.35, 5200, 300); mix = g['dik'] * .95 + g['con'] * .80 + g['kick'] * .62 + g['bass'] * .72 + g['git'] * 1.75 + g['solo'] * 1.75 + g['mar'] * 1.5 + g['clap'] * 1.2
    return master(mix + verb(g['dik'] * .10 + g['con'] * .30 + g['git'] * .5 + g['solo'] * .85 + g['mar'] * .8 + g['clap'] * .6, H) * .60, out, D.n, 'semba', '112k', -14.5)

# ================================================================ the dance of the mask
def mukixi(out, part='tudo'):
    q = .200; bar = 12 * q; loop = part != 'tudo'; bars = 12 if loop else 36; D = Desk(bars * bar + (0 if loop else 2.5)); at = lambda b, s: (b * 12 + s - 1) * q + (0 if loop else rng.normal(0, .0022))
    low = [[(1, 57), (3, 64), (4, 60), (6, 67), (7, 57), (9, 64), (10, 62), (11, 60), (12, 55)], [(1, 55), (3, 62), (4, 59), (6, 67), (7, 55), (9, 62), (10, 60), (11, 59), (12, 55)], [(1, 53), (3, 60), (4, 57), (6, 64), (7, 53), (9, 60), (10, 62), (11, 60), (12, 57)], [(1, 57), (3, 64), (4, 60), (6, 67), (7, 57), (9, 64), (10, 69), (11, 67), (12, 64)]]
    high = [[(2, 72), (5, 76), (8, 74), (11, 72)], [(2, 71), (5, 74), (8, 74), (11, 71)], [(2, 72), (5, 69), (8, 72), (11, 74)], [(2, 76), (5, 79), (8, 76), (11, 74)]]
    song = [[(1, 76), (4, 79), (6, 76), (7, 74), (10, 72)], [(1, 74), (4, 71), (7, 67)], [(1, 72), (4, 74), (6, 72), (7, 69), (10, 65)], [(1, 69), (4, 72), (7, 76)]]
    calm, feast, tense = part in ('tudo', 'calma'), part in ('tudo', 'festa'), part == 'tensao'
    for b in range(bars):
        k = b % 4; late = loop or b >= 4; dance = (loop or 8 <= b < 32); end = not loop and b >= 32
        if calm:
            for s, m in low[k]: D.put('kis', kissange(m, 1.7, 1. if s in (1, 7) else .8), at(b, s), .46, -.22)
            if late: [D.put('kis', kissange(m, 1.4, .8, .10), at(b, s), .30, .30) for s, m in high[k]]
            if (loop and b >= 4) or (not loop and (12 <= b < 20 or 24 <= b < 32)): [D.put('mar', marimba(m, 1.2, .95), at(b, s), .40, .12) for s, m in song[k]]
            D.put('pad', pad([(45, 57, 64), (43, 55, 62), (41, 53, 60), (45, 57, 64)][k], bar * 1.12), at(b, 1), .20)
        if feast and (dance or (not loop and b in (6, 7))):
            for s, f, o, g in ((1, 74, True, .95), (6, 74, True, .45), (7, 74, True, .70), (10, 98, True, .55), (12, 98, True, .40)): D.put('ton', drum(f, .7, .30, o, .10), at(b, s), g, -.05)
            for s, f, o, g in ((2, 190, False, .28), (3, 190, True, .40), (5, 190, False, .26), (6, 235, True, .42), (8, 190, False, .28), (9, 190, True, .42), (11, 235, False, .30), (12, 235, True, .46)): D.put('ton', drum(f, .34, .18, o, .28), at(b, s), g * .8, .35)
            if loop or b >= 12: [D.put('fer', bell(), at(b, s), .20, -.4) for s in (1, 3, 5, 6, 8, 10, 12)]
            if loop or b >= 16: [D.put('pal', clap(.22, 1150), at(b, s) + rng.normal(0, .006), .26, p) for s in (1, 4, 7, 10) for p in (-.5, .45)]
            if (loop and b % 4 in (1, 3)) or (not loop and b >= 16 and k in (1, 3)): D.put('voz', people((57, 64) if k == 1 else (60, 64, 69), q * 5.4), at(b, 1), .55); D.put('voz', people((55, 62) if k == 1 else (57, 64), q * 4.6), at(b, 7), .5)
            if loop or b >= 8: [D.put('fer', shaker(.09, .03, 5200), at(b, s), .26, .5) for s in range(1, 13) if s % 3 != 2]
        if tense:
            # a drum like a heart, a low string that swells, and now and then a tongue of iron
            for s, v in ((1, .95), (3, .55), (7, .80), (9, .46)): D.put('ton', drum(58, .8, .22, True, .03), at(b, s), v)
            D.put('pad', pad((33, 40, 45) if k != 2 else (32, 39, 44), bar * 1.2), at(b, 1), .62)
            for s in (1, 4, 7, 10): D.put('fer', shaker(.06, .02, 7000) if s != 7 else rim(), at(b, s), .16, .4)
            for s, m in {0: ((7, 69),), 1: ((4, 76), (6, 75)), 2: ((10, 68),), 3: ((1, 69), (8, 64))}[k]: D.put('kis', kissange(m, 2.2, .8, .22), at(b, s), .34, -.3 if s < 7 else .3)
            if k == 3: D.put('kis', kissange(81, 2.4, .5, .3), at(b, 11), .22, .1)
    g = D.bus; z = np.zeros((2, D.n + SR * 4), 'f4'); b = lambda n: g.get(n, z); H = room(2.6, 4600, 180); mix = b('kis') + b('mar') + b('pad') + b('ton') * .9 + b('fer') + b('pal') + b('voz') * .9; mix = mix + verb(b('kis') * .55 + b('mar') * .7 + b('ton') * .30 + b('fer') * .35 + b('pal') * .6 + b('voz') * 1.1, H) * .62
    if loop: mix[:, :SR * 4] += mix[:, D.n:D.n + SR * 4]  # what rings on at the end belongs to the beginning
    return master(mix, out, D.n, 'mukixi' if not loop else part, '112k' if not loop else '80k', {'tudo': -15., 'calma': -18., 'festa': -15., 'tensao': -18.}[part], 0 if loop else .5, 0 if loop else 5.)

SONGS = dict(candongueiro=candongueiro, semba=semba, mukixi=mukixi, calma=lambda o: mukixi(o, 'calma'), festa=lambda o: mukixi(o, 'festa'), tensao=lambda o: mukixi(o, 'tensao'))
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:] or SONGS: SONGS[n](sys.argv[1])
