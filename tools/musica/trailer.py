"""The music of the trailers: three pieces that their authors gave away (CC0, see README.md), cut into an opening, a bed to speak over and a
climax, with our own drums on the strongest beats. Prints where the beats are, so that the pictures can change on them.

    python trailer.py <folder with the originals> <public/ops/som> > src/ops/takes/batidas.ts
"""
import glob, json, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, stft
from compor import SR, drum, clap

SRC, OUT = sys.argv[1], sys.argv[2]
# name: original, second at which the opening may begin, the bed, and the climax has to end; seconds of each
PLAN = dict(alto=('generic-trailer-music', 6.0, 40.0, 135.6), perto=('determined-pursuit-epic-orchestra-loop', 19.6, 2.0, 102.0), duro=('unsolicited-trailer-music', 15.5, 66.0, 65.6))
OPEN, BED, LAST = 12.5, 20.0, 15.0
rng = np.random.default_rng(7)

def read(name):
    f = glob.glob(f'{SRC}/{name}.*')[0]
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(r, 'f4').reshape(-1, 2).T.copy()
def beats(x):
    """Strength of every attack, 100 a second."""
    h = SR // 100; _, _, Z = stft(x.mean(0), SR, nperseg=2048, noverlap=2048 - h)
    A = np.log1p(30 * abs(Z)); d = np.maximum(0, np.diff(A, axis=1)); w = np.ones(d.shape[0]); w[:12] = 4
    f = (d * w[:, None]).sum(0); f = np.maximum(0, f - np.convolve(f, np.ones(60) / 60, 'same')); return f / f.max()
def peak(f, t, r): a = max(0, int((t - r) * 100)); return (a + int(np.argmax(f[a:int((t + r) * 100)]))) / 100
def boom(k=1.):
    t = np.arange(int(SR * 3.4)) / SR; f = 34 + 62 * np.exp(-t / .07); b = np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t / .85)
    n = sosfilt(butter(2, 900, 'low', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .22)
    # low brass that leans in: what the cinema calls a braam
    br = sum(2 * ((m * t * q) % 1) - 1 for m in (55, 82.4, 110) for q in (.996, 1, 1.005)) / 9; br = sosfilt(butter(2, 620, 'low', fs=SR, output='sos'), br) * np.minimum(1, t / .05) * np.exp(-t / .9)
    return k * (.85 * b + .5 * n + .6 * br)
def rise(d):
    t = np.arange(int(SR * d)) / SR; n = rng.standard_normal(len(t)); u = t / d
    return (sosfilt(butter(2, [700, 5200], 'band', fs=SR, output='sos'), n) * u ** 3 * .35 + np.sin(2 * np.pi * np.cumsum(90 + 420 * u ** 2) / SR) * u ** 3 * .12)
def put(x, y, t, g=1.):
    a = int(t * SR); n = min(len(y), x.shape[1] - a)
    if n > 0: x[:, a:a + n] += y[:n] * g
H = (lambda n: np.stack([rng.standard_normal(n) * np.exp(-np.arange(n) / SR / .8) for _ in range(2)]))(int(SR * 2.8)); H /= np.sqrt((H ** 2).sum(1, keepdims=True))
def choose(f, t0, t1, gap):
    """Beats to change the picture on: the strongest ones, no closer together than gap(k)."""
    out, t = [0.], t0
    while True:
        g = gap((t - t0) / (t1 - t0)); a, b = t + g * .78, t + g * 1.28
        if b > t1 - .35: break
        s = f[int(a * 100):int(b * 100)]; t = (int(a * 100) + int(np.argmax(s * (1 - .3 * abs(np.linspace(-1, 1, len(s))))))) / 100; out.append(round(t - t0, 2))
    return out + [round(t1 - t0, 2)]
def write(x, name, rate, loud):
    r = np.sqrt((x ** 2).mean()); x = x * (10 ** (loud / 20) / r); x = np.tanh(x * 1.05) * .9
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', rate, '-ar', '44100', f'{OUT}/{name}.mp3'], input=x.T.astype('f4').tobytes(), check=True)

made = {}
for k, (name, a, b, c) in PLAN.items():
    x = read(name); f = beats(x)
    # the opening and the climax begin and end on a blow
    a0 = peak(f, a, .8); a1 = peak(f, a0 + OPEN, .7); c1 = peak(f, min(c, x.shape[1] / SR - .5), .9); c0 = peak(f, c1 - LAST, .8)
    def part(t0, t1, gap, hits, tail):
        n = int((t1 - t0 + tail) * SR); y = np.zeros((2, n)); s = x[:, int(t0 * SR):int(t1 * SR)].copy(); s[:, :200] *= np.linspace(0, 1, 200); s[:, -900:] *= np.linspace(1, 0, 900); s /= np.sqrt((s ** 2).mean()) * 5
        y[:, :s.shape[1]] = s
        cuts = choose(f, t0, t1, gap)
        for i, t in enumerate(cuts[:-1]):
            put(y, drum(62, .8, .26, True, .05), t, .55 * hits); put(y, drum(98, .5, .2, True, .2), t + .012, .35 * hits)
            if i: put(y, drum(190, .3, .2, True, .3), t - .14, .16 * hits); put(y, clap(.2, 1200), t, .10 * hits)
        put(y, boom(), 0, .32); put(y, rise(2.4), t1 - t0 - 2.4, .8); put(y, boom(), t1 - t0, .62)
        w = np.stack([fftconvolve(y[i], H[i])[:n] for i in range(2)]); return y + .10 * w, cuts
    o, oc = part(a0, a1, lambda u: 1.9 - .5 * u, 1., 2.6); l, lc = part(c0, c1, lambda u: 1.5 - .85 * u, 1.1, 3.6)
    b0 = peak(f, b, .8); b1 = peak(f, b0 + BED, .8); m = int((b1 - b0) * SR); q = int(.6 * SR); s = x[:, int(b0 * SR):int(b0 * SR) + m + q].copy(); u = np.linspace(0, 1, q); s[:, :q] = s[:, :q] * u + s[:, m:m + q] * (1 - u); s = sosfilt(butter(2, 2600, 'low', fs=SR, output='sos'), s[:, :m], axis=1)
    lead = int(.12 * SR); s = np.concatenate([s[:, -lead:], s, s[:, :lead]], 1)
    write(o, f'{k}_abre', '96k', -14.5); write(s, f'{k}_leito', '56k', -21.); write(l, f'{k}_fecha', '96k', -13.5)
    made[k] = dict(abre=oc, fecha=lc, leito=round(m / SR, 4))
print('/** Made by tools/musica/trailer.py: seconds at which the music of the trailers strikes, and how long its bed is. */\nexport const BEATS: Record<string, { abre: number[]; fecha: number[]; leito: number }> = {')
for k, v in made.items(): print(f'  {k}: {json.dumps(v)},')
print('};')
