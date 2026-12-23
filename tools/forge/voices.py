"""Records every line of the game as it would come out of a radio. `python voices.py <lines.json> <model folder> <outdir> [set ...]`

The speech is Kokoro (82M) taught European Portuguese by logus2k, run straight from its ONNX file; every character has a voice of
its own from the Kokoro set (all Apache 2.0). The sounds of the words come from espeak and are then opened up the way Portuguese is
spoken in Angola: vowels that Lisbon swallows are said, and the r is rolled.

What makes it a radio: a squeezed and overdriven microphone, the narrow band of a handheld with its small tinny speaker, coarse
digital steps, static that swells when nobody speaks, fading, now and then a lost frame, the click of the button and the burst of
noise when it is let go. One MP3 per set, plus index.json with the start and length of every line."""
import hashlib, json, os, re, subprocess, sys, warnings
import numpy as np, onnxruntime as ort
from scipy.signal import butter, lfilter, resample_poly, sosfilt, sosfiltfilt
import imageio_ffmpeg
warnings.filterwarnings('ignore')
from piper.phonemize_espeak import EspeakPhonemizer
SR = 24000

# voice (or a blend of voices), pitch, pace. Chosen by how well a speech recogniser understands each of them in Portuguese
CAST = dict(controlo=('bm_lewis', .95, 1.12), dario=('am_puck', .97, 1.06), nzau=('am_onyx', .90, 1.0), duarte=('hm_omega', .90, 1.24), general=('bm_lewis+pm_santa', .86, 1.02),
    g1=('am_fenrir', .92, 1.10), g2=('am_michael', .86, 1.30), g3=('hm_psi', .90, 1.34), t1=('am_liam', .97, 1.06), t2=('bm_fable', .92, 1.14), f1=('tuga', .96, 1.28))
TAKE = 1  # raise it after changing the radio, so that nothing old is used
# pitch, pace, how hard the microphone is driven, level
MOOD = dict(calm=(1, 1, 2.2, .92), firm=(1, .98, 2.4, .95), loud=(1.07, 1.12, 5.5, 1.), weak=(.96, .84, 1.6, .7))

class Speaker:
    def __init__(self, folder):
        o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.log_severity_level = 3
        self.d = folder; self.s = ort.InferenceSession(folder + '/model.onnx', o, providers=['CPUExecutionProvider']); self.ids = json.load(open(folder + '/config.json'))['phoneme_id_map']; self.p = EspeakPhonemizer(); self.v = {}
    def sounds(self, text):
        s = ''.join(''.join(x) + ' ' for x in self.p.phonemize('pt', text)).strip().replace('ʲ', '').replace('ɫ', 'l').replace('ʊ', 'u').replace('ɨ', 'e'); s = re.sub('(?<!ˈ)ɐ(?!̃)', 'a', s); return s.replace('ʁ', 'r').replace('ʀ', 'r')
    def style(self, v):
        if v not in self.v: self.v[v] = sum(np.fromfile(f'{self.d}/voices/{n}.bin', 'f4').reshape(-1, 256) for n in v.split('+')) / len(v.split('+'))
        return self.v[v]
    def say(self, text, voice, pace):
        ids = [self.ids[c] for c in self.sounds(text) if c in self.ids]; st = self.style(voice); w = self.s.run(None, dict(input_ids=np.array([[0, *ids, 0]], np.int64), style=st[None, min(len(ids), len(st) - 1)].astype('f4'), speed=np.array([pace], 'f4')))[0]; return np.asarray(w).reshape(-1).astype(np.float64)

# ---------------------------------------------------------------- the radio
def band(x, lo, hi, n=4): return sosfilt(butter(n, [lo, hi], 'bp', fs=SR, output='sos'), x)
def peak(x, f, gain, q):
    """One resonance of a small loudspeaker."""
    A = 10 ** (gain / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]); c = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]); return lfilter(b / c[0], c / c[0], x)
def follow(x, up, down):
    """Loudness as a needle would show it."""
    a, b = np.exp(-1 / (up * SR)), np.exp(-1 / (down * SR)); e = np.abs(x); o = np.empty(len(x)); v = 0.
    for i, s in enumerate(e): k = a if s > v else b; v = k * v + (1 - k) * s; o[i] = v
    return o
def squeeze(x, over=.10, ratio=6.): e = follow(x, .003, .07); g = np.where(e > over, (over / np.maximum(e, 1e-6)) ** (1 - 1 / ratio), 1); return x * g
def static(n, rng, lo=500, hi=3300):
    """Hiss with crackle in it."""
    w = rng.normal(size=n + 400); cr = (rng.random(n + 400) < 14 / SR) * rng.normal(size=n + 400) * 26; return band(w + cr, lo, hi, 2)[400:]
def slow(n, rng, hz):
    """Drifts between -1 and 1, a few times a second."""
    m = max(4, int(n / SR * hz) + 4); return np.interp(np.arange(n) / n * (m - 3) + 1, np.arange(m), np.tanh(rng.normal(size=m)))
def radio(x, kind, drive, rng):
    """kind: `controlo` far away on a clean channel, `guardas` handhelds nearby, `perto` whoever stands before the camera."""
    x = x / (np.percentile(np.abs(x), 99.7) + 1e-9) * .5; x = sosfiltfilt(butter(2, 160, 'hp', fs=SR, output='sos'), x); x = squeeze(x + .9 * band(x, 1400, 3800, 2)) * 3.2; x = np.tanh(x * drive + .10) - np.tanh(.10)
    lo, hi = dict(controlo=(340, 2950), guardas=(420, 2750), perto=(300, 3300))[kind]; x = band(x, lo, hi, 5)
    # twelve thousand steps a second and few levels, as a cheap set would send it
    y = resample_poly(x, 1, 3); m = np.abs(y).max() + 1e-9; u = np.sign(y) * np.log1p(255 * np.abs(y) / m) / np.log(256); q = dict(controlo=26, guardas=17, perto=34)[kind]; u = np.round(u * q) / q; y = np.sign(u) * (256 ** np.abs(u) - 1) / 255 * m
    # a lost frame repeats the one before
    f = 160
    for i in range(f * 4, len(y) - f, f):
        if rng.random() < dict(controlo=.004, guardas=.010, perto=0)[kind]: y[i:i + f] = y[i - f:i] * .8
    x = resample_poly(y, 3, 1)[:len(x)]; x = np.pad(x, (0, max(0, 0)))
    x = peak(peak(peak(x, 980, 5, 1.3), 1550, -4, 1.6), 2300, 7, 1.7); x = band(x, lo * .9, hi * 1.06, 4); x /= np.percentile(np.abs(x), 99.8) + 1e-9
    e = follow(x, .01, .16); h = dict(controlo=(.020, .055), guardas=(.034, .095), perto=(.010, .026))[kind]; n = static(len(x), rng); n /= n.std() + 1e-9
    x = x * 10 ** (slow(len(x), rng, 2.5) * dict(controlo=1.2, guardas=2.2, perto=.4)[kind] / 20) + n * (h[1] + (h[0] - h[1]) * np.clip(e * 4, 0, 1)); x = np.tanh(x * 1.15) / np.tanh(1.15)
    # the button goes down, the channel opens; and when it is let go the squelch takes a moment to close
    ms = lambda t: int(t * SR / 1000); click = lambda a: band(np.r_[a, -a * .7, a * .4, np.zeros(ms(9))] * np.r_[np.ones(3), np.zeros(ms(9))], 600, 3400, 1) * 3
    op = static(ms(95), rng); op = op / op.std() * .16 * np.r_[np.linspace(1.6, .5, ms(35)), np.full(ms(95) - ms(35), .5)]; op[:len(click(1))] += click(1.)
    tl = ms(dict(controlo=150, guardas=215, perto=110)[kind]); tail = static(tl, rng, 700, 3600); tail = tail / tail.std() * .30 * np.r_[np.linspace(.5, 1, ms(12)), np.ones(tl - ms(12) - ms(30)), np.linspace(1, 0, ms(30)) ** 2]; tail[:len(click(1))] += click(.8); gap = static(ms(45), rng); gap = gap / gap.std() * h[1]
    if kind == 'controlo':
        t = np.arange(ms(38)) / SR; b = np.sin(2 * np.pi * 1180 * t) * np.hanning(len(t)) ** .4 * .33; op = np.r_[b, np.zeros(ms(26)), b, op]; r = np.arange(ms(70)) / SR; tail = np.r_[tail, np.zeros(ms(20)), np.sin(2 * np.pi * 860 * r) * np.hanning(len(r)) ** .4 * .22]
    k = dict(controlo=1, guardas=1, perto=.55)[kind]; return np.r_[op * k, x, gap, tail * k]

def trim(x):
    e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')); on = np.where(e > .02 * max(e.max(), 1e-6) + .0015)[0]; return x[max(0, on[0] - 500):on[-1] + 1300]
def record(sp, line, kind, rng):
    voice, pitch, pace = CAST[line['voice']]; mp, mt, drive, level = MOOD[line['mood']]; k = pitch * mp; x = sp.say(line['text'], voice, pace * mt / k); x = trim(x)
    # another throat: the whole sound a little deeper or higher, at the same pace
    if abs(k - 1) > .004: n = int(len(x) / k); x = np.interp(np.arange(n) * k, np.arange(len(x)), sosfiltfilt(butter(6, min(.95, .9 / max(k, 1)), output='sos'), x))
    return radio(x, kind, drive, rng) * .84 * level

def kept(sp, line, kind):
    """A line is recorded once and then taken from the folder named by the variable VOICES, if there is one."""
    d = os.environ.get('VOICES'); key = hashlib.md5(json.dumps([line['voice'], line['text'], line['mood'], kind, CAST[line['voice']], MOOD[line['mood']], TAKE], ensure_ascii=False).encode()).hexdigest(); f = f'{d}/{key}.npy'
    if d and os.path.exists(f): return np.load(f).astype(float)
    x = record(sp, line, kind, np.random.default_rng(int(key[:8], 16)))
    if d: np.save(f, x.astype('f4'))
    return x

def main():
    lines, folder, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]; only = sys.argv[4:]; sp = Speaker(folder); ff = imageio_ffmpeg.get_ffmpeg_exe(); path = f'{out}/index.json'; index = json.load(open(path)) if only and os.path.exists(path) else {}
    for name, ls in lines.items():
        if only and name not in only: continue
        t, buf, at = .25, [np.zeros(int(.25 * SR))], {}
        for l in ls:
            v = l['voice']; kind = 'controlo' if v == 'controlo' and l['mood'] == 'firm' else 'guardas' if v[0] == 'g' and v != 'general' else 'perto'; x = kept(sp, l, kind); at[f"{v}|{l['text']}"] = [round(t, 3), round(len(x) / SR, 3)]; g = np.zeros(int(.16 * SR)); buf += [x, g]; t += (len(x) + len(g)) / SR
        x = np.concatenate(buf); raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
        subprocess.run([ff, '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', f'{out}/{name}.mp3'], input=raw, check=True); index[name] = at; print(name, len(ls), 'falas', round(t), 's', flush=True)
    json.dump({k: index[k] for k in lines if k in index}, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__': main()
